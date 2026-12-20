'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {readMidi, synthesize} = require('./midi.cjs');
const {detect} = require('./onsets.cjs');
const {FPS, LEAD} = require('./geometry.cjs');
const rate = 48000;

// All locally written audio is PCM16. The source for a revision has no preroll.
function wav(pcm, channels, frames) {
  const lead = frames == null ? 0 : LEAD * rate / FPS;
  const len = frames == null ? pcm.length : frames * rate / FPS * channels * 2;
  if (lead * channels * 2 + pcm.length > len) throw Error('Audio would be truncated');
  const w = Buffer.alloc(44 + len);
  w.write('RIFF'); w.writeUInt32LE(36+len,4); w.write('WAVEfmt ',8);
  w.writeUInt32LE(16,16); w.writeUInt16LE(1,20); w.writeUInt16LE(channels,22);
  w.writeUInt32LE(rate,24); w.writeUInt32LE(rate*channels*2,28);
  w.writeUInt16LE(2*channels,32); w.writeUInt16LE(16,34);
  w.write('data',36); w.writeUInt32LE(len,40);
  pcm.copy(w,44+lead*channels*2);
  return w;
}

function decode(file, from, length) {
  // Decode locally. Do not let a media playlist fetch remote material.
  let data;
  try {
    data = execFileSync('ffmpeg',['-v','error','-nostdin','-protocol_whitelist','file,pipe',
      '-i',path.resolve(file),'-ss',String(from),'-t',String(length),
      '-map','0:a:0','-ar',String(rate),'-ac','2','-f','s16le','pipe:1'],
      {maxBuffer:(length+2)*rate*4,stdio:['ignore','pipe','pipe']});
  } catch(e) {
    if(e.code==='ENOENT') throw Error('FFmpeg is required to read audio. MIDI files work without FFmpeg.');
    throw Error('Unable to decode local audio. '+String(e.stderr||'').slice(0,400));
  }
  if (!data.length) throw Error('No audio here. Check --from and the file duration.');
  return data;
}

function readSource(file, from, length, score, offset=0, until) {
  const midiOnly = /\.(mid|midi)$/i.test(file);
  if (midiOnly && score) throw Error('Use --score only when the first input is a recording.');
  let pcm, notes=[], candidates=[], tempo=[], meter=[], warnings=[];
  if (!midiOnly) pcm = decode(file,from,length);
  let duration = pcm ? pcm.length / (4*rate) : length;
  if (midiOnly || score) {
    const sheet=readMidi(fs.readFileSync(midiOnly ? file : score));
    if (midiOnly) {
      duration=Math.round(Math.min(length, sheet.duration-from)*rate)/rate;
      if (duration<=0) throw Error('No MIDI here. Check --from and the file duration.');
    }
    // An excerpt may end with recorded resonance after the score stops.
    const scoreEnd=until==null ? duration : Math.min(duration,until-from);
    const local = t => +(t + offset - from).toFixed(9);
    notes=sheet.notes.filter(n=>local(n.t)<scoreEnd && local(n.end)>0 && n.end>n.t)
      .map(n=>({...n,t:local(n.t),end:until==null?local(n.end):Math.min(local(n.end),scoreEnd)}));
    const changes = a => a.filter((p,i)=>local(p.t)<scoreEnd && (!a[i+1] || local(a[i+1].t)>0))
      .map(p=>({...p,t:local(p.t)}));
    tempo=changes(sheet.tempos); meter=changes(sheet.meters);
    warnings=sheet.warnings.slice();
    if(!notes.length) throw Error('No notes in this window. Check --from, --length and the MIDI offset.');
    if(midiOnly) pcm=synthesize(notes,duration).subarray(44);
    else warnings.push('MIDI alignment is supplied, not verified. Compare attacks at the start, middle and end.');
  }
  const channels = midiOnly ? 1 : 2;
  if (!midiOnly) {
    // Mix channel pairs to a 24 kHz analysis copy. Keep the stereo PCM for playback.
    const x = new Float32Array(Math.floor(pcm.length/8));
    for(let i=0,j=0;i<x.length;i++,j+=8)
      x[i]=(pcm.readInt16LE(j)+pcm.readInt16LE(j+2)+pcm.readInt16LE(j+4)+pcm.readInt16LE(j+6))/131072;
    candidates=detect(x,rate/2);
  }
  const groups=[];
  for (const n of notes) {
    if (n.t<0) continue; // a held note entering a cut is not a new attack
    if (groups.at(-1)?.tick!==n.tick) groups.push({tick:n.tick,t:n.t,pitches:[],velocity:0});
    const g=groups.at(-1);
    g.pitches.push(n.pitch);
    g.velocity=Math.max(g.velocity,n.velocity);
  }
  const peak=groups.reduce((p,g)=>Math.max(p,g.velocity),1);
  for(const g of groups) {
    g.pitches.sort((a,b)=>a-b);
    g.strength=g.velocity/peak;
  }
  const meta={name:path.basename(file),kind:midiOnly?'midi':score?'audio+midi':'audio',
    from,duration,rate,channels,...(score?{score:path.basename(score),offset,until}:{}),
    tempo,meter,notes,groups,candidates,warnings};
  return {meta,pcm};
}

// A deliberately sparse suggestion. One action per onset, with room for a
// lighter answer. This is a listening aid, not a beat tracker or part split.
function suggest(meta,together=false) {
  const pulses=meta.groups.length ? meta.groups : meta.candidates;
  if(!pulses.length) throw Error('No clear attacks. Choose another window or give clip-relative seconds in --cues.');
  const key=p=>Math.round(p.t*FPS);
  const selected=[],skipped=new Map();
  const levels=pulses.map(p=>p.strength).sort((a,b)=>a-b);
  const strong=levels[Math.floor((levels.length-1)*.7)];
  const light=levels[Math.floor((levels.length-1)*.3)];
  let i=0;
  while(i<pulses.length) {
    let first=pulses[i];
    let best=first;
    // Keep the opening as played. Later, favor a strong nearby note over a passing one.
    if(selected.length) {
      for (let j=i+1;j<pulses.length && key(pulses[j])-key(first)<=11;j++)
        if(pulses[j].strength>best.strength*1.16) best=pulses[j];
    }
    const strength=best.strength;
    selected.push({t:best.t,rider:selected.length%2?'B':'A',
      size:strength>=strong?3:strength<=light?1:2});
    while(i<pulses.length && key(pulses[i])-key(best)<20) {
      const item=pulses[i++];
      if(item!==best) skipped.set(item.t,item.t<best.t?'accent':'spacing');
    }
  }
  if (together) {
    // Reserve the final attack for both riders. Only automatic cues may move.
    const last=pulses.at(-1);
    while(selected.length && key(last)-key(selected.at(-1))<FPS) {
      const prior=selected.pop();
      skipped.set(prior.t,'together');
    }
    skipped.delete(last.t);
    for(const rider of ['A','B']) selected.push({t:last.t,rider,size:3});
  }
  // Keep the table readable without rounding a cue into a different frame.
  function clock(e) {
    for(let n=3;n<=14;n++) {
      const v=e.t.toFixed(n);
      if (+v<meta.duration && key(e)===Math.round(+v*FPS)) return v;
    }
    return e.t.toFixed(16);
  }
  const csv=selected.map(e=>[clock(e),e.rider,e.size].join(',')).join('\n')+'\n';
  const omitted=pulses.filter(p=>skipped.has(p.t)).map(p=>({t:p.t,reason:skipped.get(p.t)}));
  return {csv,choices:{source:meta.groups.length?'groups':'candidates',attacks:pulses.length,
    together,omitted}};
}

module.exports={readSource,wav,suggest,rate};
