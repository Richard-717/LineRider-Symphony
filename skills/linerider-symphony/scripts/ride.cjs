#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {parseArgs}=require('node:util');
const {execFileSync}=require('node:child_process');
const {gunzipSync}=require('node:zlib');
const {readSource,wav,suggest,rate}=require('./source.cjs');
const {FPS,LEAD,parseCues,makeTrack}=require('./geometry.cjs');
const {shape}=require('./motion.cjs');
const {resolveEngine,doctor,python}=require('./setup.cjs');
const {audit,sha,trackHash}=require('./audit.cjs');
const asset=name=>path.join(__dirname,'../assets',name);
const read=file=>fs.readFileSync(file,'utf8');
const json=file=>JSON.parse(read(file));
const pretty=obj=>JSON.stringify(obj,null,2)+'\n';
const help=[
  'node ride.cjs doctor [--engine FILE | --no-engine]',
  'node ride.cjs demo OUT [--engine FILE] [--video] [--flat]',
  'node ride.cjs make MUSIC OUT [--title TITLE] [--from 0] [--length 12] [--score MIDI --offset 0 --score-until SECONDS] [--cues CSV | --together]',
  'node ride.cjs revise TAKE OUT --cues CSV',
  'node ride.cjs audit TRACK [--plan PLAN] [--engine FILE]',
  'All creation modes accept --cues, --flat, --engine FILE (or --no-engine) and --video. OUT must be new.',
  'The CSV clock starts at the beginning of the chosen clip. Do not include the 1 s lead.',
  'Optional LR_ENGINE supplies a trusted 2262.0 build for physics. Audio decoding needs FFmpeg.'
].join('\n');

function parse(text,duration) {
  const p=parseCues(text,duration);
  if(p.error==='close') throw Error('Cue rows '+p.prev+' and '+p.row+' give '+p.rider+' only '+p.gap+' frames. Allow 40, swap riders, or omit a cue.');
  if(p.error==='outside') throw Error('Row '+p.row+' lies outside this clip. Use 0 <= seconds < '+duration+'.');
  if(p.error) throw Error('Expected seconds,rider,size such as 0.600,B,1 at row '+(p.row??1));
  return p;
}

function editor(meta,pcm,csv,track,frames,physics) {
  const trace=frames?.length ? [0,1].map(j=>frames.map(f=>Math.round(f[j][1][1]*100)/100)) : null;
  // Escape the JSON before embedding it. A filename need not be safe HTML.
  const value=JSON.stringify({name:meta.title||meta.name,from:meta.from,rate:meta.rate,channels:meta.channels,
    pcm:pcm.toString('base64'),csv,track,trace,physics}).replaceAll('<','\\u003c');
  return read(asset('editor.html'))
    .replace('/* INSERT_GEOMETRY */',()=>read(path.join(__dirname,'geometry.cjs')))
    .replace('/* INSERT_TAKE */ null',()=>value);
}

function previous(folder) {
  const plan=json(path.join(folder,'plan.json'));
  const content=fs.readFileSync(path.join(folder,'clip.wav'));
  const source=fs.readFileSync(path.join(folder,'music.json'));
  if(plan.clipSha256!==sha(content) || plan.musicSha256!==sha(source))
    throw Error('Changed source. Use make with the new music instead of revising stale cues.');
  const meta=JSON.parse(source);
  if(![1,2].includes(meta.channels) || meta.rate!==rate || !Number.isFinite(meta.duration) ||
     content.length!==44+2*meta.channels*Math.round(meta.duration*rate)) throw Error('Invalid take audio');
  return {meta,pcm:content.subarray(44)};
}

function flat(p) {
  const track=makeTrack(p);
  const ids=track.riders.map((_,i)=>track.lines.filter(l=>l.layer===i).slice(1).map(l=>l.id));
  return {track,landings:p.entries.map(e=>ids[e.rider==='A'?0:1].shift()),shaped:false};
}
function planRoute(p,load,options,example) {
  // The saved run belongs only to the bundled example, never to a custom CSV.
  if(example && !load && !options.flat) {
    const ref=JSON.parse(gunzipSync(fs.readFileSync(asset('swallows.json.gz'))));
    if(ref.midi!==sha(fs.readFileSync(asset('swallows.mid'))) ||
       ref.cues!==sha(fs.readFileSync(asset('swallows.csv'))) ||
       ref.report.trackSha256!==trackHash(ref.track) || ref.track.duration!==p.end ||
       ref.report.landings.length!==p.entries.length ||
       ref.report.landings.some((l,i)=>l.rider!==p.entries[i].rider || l.target!==p.entries[i].frame))
      throw Error('The bundled example changed. Rerun it with a local engine or --flat.');
    ref.report.physics='recorded';
    return {track:ref.track,shaped:true,landings:ref.report.landings.map(l=>l.line),cached:ref};
  }
  if(load && !options.flat) return shape(makeTrack(p),p,load);
  return flat(p);
}

function makeTake(out,source,manual,load,options,example=false) {
  const {meta,pcm}=source;
  const draft=manual==null ? suggest(meta,!!options.together) : null;
  const cues=manual ?? draft.csv;
  const p=parse(cues,meta.duration);
  // The upper note of a simultaneous chord is only a cue for the slope.
  let i=0;
  for(const e of p.entries) {
    while(i+1<meta.groups.length && Math.abs(meta.groups[i+1].t-e.t)<Math.abs(meta.groups[i].t-e.t)) i++;
    const chord=meta.groups[i];
    if(chord && Math.abs(chord.t-e.t)<=.013) e.pitch=chord.pitches.at(-1);
  }
  const route=planRoute(p,load,options,example);
  const t=route.track;
  if(meta.title) t.label=meta.title;
  const csv=cues.trim()+'\n';
  const audio=wav(pcm,meta.channels);
  const soundtrack=wav(pcm,meta.channels,p.end);
  const music=pretty(meta);
  const plan={fps:FPS,leadFrames:LEAD,frames:p.end,from:meta.from,clipSeconds:meta.duration,
    cueSource:example?'example':manual==null?'suggested':'provided',
    ...(draft?{choices:draft.choices}:{}),
    layout:route.shaped?'ramps':'steps',...(route.reason?{fallback:route.reason}:{}),
    trackSha256:trackHash(t),cuesSha256:sha(csv),clipSha256:sha(audio),musicSha256:sha(music),soundtrackSha256:sha(soundtrack),
    targets:p.entries.map(({t,rider,size,pitch,frame},i)=>({
      t,sourceSeconds:+(t+meta.from).toFixed(9),rider,size,pitch,frame,videoSeconds:frame/FPS,line:route.landings[i]}))};
  const checked=route.cached || audit(t,plan,load,p.end);
  const {report,frames}=checked;
  if(report.passed===false || report.untouchedLines?.length) {
    const misses=report.landings.filter(l=>!l.ok).slice(0,6);
    throw Error('New route failed inspection. Check contacts or try --flat. '+JSON.stringify(misses));
  }
  const poses=frames?.length ? JSON.stringify({trackSha256:plan.trackSha256,frames}) : null;
  if(poses) plan.posesSha256=sha(poses);
  const save=(name,data)=>fs.writeFileSync(path.join(out,name),data,{flag:'wx'});
  const page=editor(meta,pcm,csv,t,frames,report.physics);
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.mkdirSync(out);
  save('track.json',JSON.stringify(t)); save('cues.csv',csv);
  save('clip.wav',audio); save('soundtrack.wav',soundtrack);
  save('music.json',music); save('plan.json',pretty(plan));
  save('audit.json',pretty(report)); save('edit.html',page);
  if(poses) save('poses.json',poses);
  const summary={out,mode:plan.cueSource,layout:plan.layout,seconds:p.end/FPS,
    physics:report.physics,hits:report.hits,targets:p.entries.length,warning:route.reason};
  if(draft) {
    summary.attacks=draft.choices.attacks;
    summary.omitted=draft.choices.omitted.length;
    summary.omittedSeconds=draft.choices.omitted.slice(0,12).map(e=>+e.t.toFixed(5));
    if(summary.omitted>12) summary.see='plan.json -> choices.omitted';
  }
  process.stdout.write(pretty(summary));
  for(const w of meta.warnings) console.warn(w);
  if(!poses) console.warn('Unverified practice track. Use edit.html for cue review and try track.json in Line Rider.');
  if(options.video) {
    if(!poses) throw Error('No measured poses. The editable take was saved. To get a physics video, use a trusted engine or export in Line Rider.');
    execFileSync(python,[path.join(__dirname,'render.py'),out],{stdio:'inherit'});
  }
}

function main() {
  const opts={};
  for(const k of ['from','length','score','offset','score-until','title','cues','plan','engine']) opts[k]={type:'string'};
  for(const k of ['flat','video','together','help','no-engine']) opts[k]={type:'boolean'};
  const {values:o,positionals:args}=parseArgs({options:opts,allowPositionals:true});
  const [action,input]=args;
  if(!args.length || o.help) return console.log(help);
  const arity={doctor:1,demo:2,make:3,revise:3,audit:2};
  if(!Object.hasOwn(arity,action) || args.length!==arity[action]) throw Error(help);
  const allowed=['engine','no-engine',...(action==='doctor'?[]:action==='audit'?['plan']:['flat','video','cues']),
    ...(action==='make'?['from','length','score','offset','score-until','title','together']:[])];
  for(const k of Object.keys(o)) if(!allowed.includes(k)) throw Error('--'+k+' is not used by '+action);
  if(o.together && o.cues!=null) throw Error('--together is for automatic drafts. With --cues, give both riders an explicit final row.');
  const engine=resolveEngine(o);
  if(action==='doctor') return process.stdout.write(pretty(doctor(engine)));
  const load=engine.load;
  if(action==='audit') {
    const {report}=audit(json(input),o.plan?json(o.plan):null,load);
    process.stdout.write(pretty(report));
    if(report.passed===false) process.exitCode=1;
    return;
  }
  const out=path.resolve(args.at(-1));
  if(fs.existsSync(out)) throw Error('Output already exists. Choose a new directory: '+out);
  let cues=o.cues==null?null:read(o.cues);
  let source;
  if(action==='revise') {
    if(cues==null) throw Error('revise needs --cues amended.csv');
    source=previous(input);
  } else if(action==='demo') {
    source=readSource(asset('swallows.mid'),0,30);
    source.meta.name='归燕 · Swallows';
    if(cues==null) cues=read(asset('swallows.csv'));
  } else {
    const from=Number(o.from??0),length=Number(o.length??12),offset=Number(o.offset??0);
    if(![from,length,offset].every(Number.isFinite) || from<0 || length<=0 || length>600)
      throw Error('Use --from >= 0, --length in (0,600] seconds and a finite --offset');
    if(o.offset!=null && !o.score) throw Error('Use --offset with --score only.');
    const until=o['score-until']==null ? undefined : Number(o['score-until']);
    if(until!=null && (!o.score || !Number.isFinite(until) || until<=from))
      throw Error('--score-until needs --score and an end time after --from on the recording clock.');
    source=readSource(input,from,length,o.score,offset,until);
    if(o.title!=null) {
      const title=o.title.trim();
      if(!title || title.length>96 || /[\u0000-\u001f]/.test(title)) throw Error('Use a short, single-line --title.');
      source.meta.title=title;
    }
  }
  makeTake(out,source,cues,load,o,action==='demo' && o.cues==null);
}
try {main()} catch(e) {console.error(e.message); process.exitCode=1}
