'use strict';
const {createHash} = require('node:crypto');
const {FPS, LEAD, frameAt} = require('./geometry.cjs');
const sha = data => createHash('sha256').update(data).digest('hex');
const trackHash = t => sha(JSON.stringify(t));

function structure(t) {
  if (!Array.isArray(t?.riders) || !t.riders.length || !Array.isArray(t.lines) || !t.lines.length)
    throw Error('Expected a Line Rider JSON track with riders and lines');
  if (!Number.isSafeInteger(t.duration) || t.duration<1) throw Error('Missing or invalid last physics frame');
  const ids=new Set();
  for(const l of t.lines) {
    if (!Number.isSafeInteger(l.id) || ids.has(l.id)) throw Error('Invalid or duplicate line ID '+l.id);
    ids.add(l.id);
    if (![0,1,2].includes(l.type) || ![l.x1,l.x2,l.y1,l.y2].every(Number.isFinite))
      throw Error('Unsupported type or non-finite coordinates on line '+l.id);
  }
  return {riders:t.riders.length,frames:t.duration+1,physical:t.lines.filter(l=>l.type!==2).length,
    scenery:t.lines.filter(l=>l.type===2).length};
}

// Same endpoint convention as the project audit. Unused branches within an
// active component are listed separately and require inspection.
function components(t,used) {
  const endpoints=new Map(), parent=new Map(), physical=t.lines.filter(l=>l.type!==2);
  function find(id) {
    while (parent.get(id)!==id) {
      parent.set(id,parent.get(parent.get(id)));
      id=parent.get(id);
    }
    return id;
  }
  for(const l of physical) {
    parent.set(l.id,l.id);
    for(const [x,y] of [[l.x1,l.y1],[l.x2,l.y2]]) {
      const k=x.toFixed(3)+','+y.toFixed(3);
      if(endpoints.has(k)) parent.set(find(l.id),find(endpoints.get(k)));
      else endpoints.set(k,l.id);
    }
  }
  const groups=new Map();
  for(const l of physical) {
    const id=find(l.id);
    if(!groups.has(id)) groups.set(id,[]);
    groups.get(id).push(l.id);
  }
  return {unusedComponents:[...groups.values()].filter(g=>!g.some(id=>used.has(id))),
          untouchedLines:physical.filter(l=>!used.has(l.id)).map(l=>l.id)};
}

function audit(t,plan,load,record=0) {
  const trackSha256=trackHash(t), stats=structure(t);
  if(plan && (plan.trackSha256!==trackSha256 || plan.frames!==t.duration ||
      plan.fps!==FPS || plan.leadFrames!==LEAD)) throw Error('The cue plan does not match this track. Rebuild or audit without --plan.');
  if(plan) {
    if (t.riders.length!==2 || !Array.isArray(plan.targets) || !plan.targets.length ||
        !Number.isFinite(plan.clipSeconds) || plan.clipSeconds<=0 || !Number.isFinite(plan.from))
      throw Error('Expected a duet plan with a clip and landing targets.');
    const ids=new Set(t.lines.filter(l=>l.type!==2).map(l=>l.id));
    const seen=new Set();
    for (const e of plan.targets) {
      if(!['A','B'].includes(e.rider) || !Number.isFinite(e.t) || e.t<0 || e.t>=plan.clipSeconds ||
         e.frame>=t.duration || e.videoSeconds!==e.frame/FPS || ![1,2,3].includes(e.size) ||
         e.frame!==frameAt(e.t) || !ids.has(e.line) || seen.has(e.line))
        throw Error('Inconsistent landing in plan at '+e.t);
      seen.add(e.line);
    }
  }
  if(!load) return {report:{physics:'not run',trackSha256,...stats}};
  const engine=load(t);
  const frames=[], used=new Set(), first=new Map();
  // Per-rider collision traces establish who hit each line. Recheck the
  // trajectories against the combined run before using those contacts.
  const solos=plan ? t.riders.map(r=>load({...t,startPosition:r.startPosition,riders:[r]})) : [];
  const last=solos.map(()=>null);
  const tracks=solos.map(()=>new Map());
  for(let f=0;f<=t.duration;f++) {
    const riders=engine.getRawRiders(f);
    if (riders.length!==t.riders.length) throw Error('Missing rider at frame '+f);
    for(const id of engine.getFrame(f).involvedLineIds) {
      used.add(id);
      if(!first.has(id)) first.set(id,f);
    }
    riders.forEach((r,j)=>{
      if(!r.riderMounted || !r.sledIntact || r.points.some(p=>!Number.isFinite(p.pos.x+p.pos.y)))
        throw Error('Crash or invalid pose, rider '+j+', frame '+f);
      if(!plan) return;
      const solo=solos[j].getRawRider(f);
      if(r.points.slice(0,10).some((p,i)=>p.pos.x!==solo.points[i].pos.x || p.pos.y!==solo.points[i].pos.y))
        throw Error('Solo trace diverges from the duet at frame '+f);
      const hit=Array.from(solos[j].getFrame(f).involvedLineIds);
      for(const id of hit) if(!tracks[j].has(id)) tracks[j].set(id,{frame:f,last:last[j]});
      if(hit.length) last[j]=f;
    });
    if(f<record) frames.push(riders.map(r=>r.points.slice(0,10).map(p=>[
      Math.round(p.pos.x*1000)/1000,Math.round(p.pos.y*1000)/1000])));
  }
  const report={physics:'live',trackSha256,...stats,...components(t,used)};
  if (plan) {
    report.landings=plan.targets.map(e=>{
      const contact=tracks[e.rider==='A'?0:1].get(e.line);
      const actual=contact?.frame??null;
      const air=contact?.last==null ? null : actual-contact.last-1;
      const ok=actual===e.frame && actual===first.get(e.line) && air>0;
      return {rider:e.rider,t:e.t,line:e.line,target:e.frame,actual,air,
        errorMs:actual==null?null:+(1000*((actual-LEAD)/FPS-e.t)).toFixed(4),ok};
    });
    report.hits=report.landings.filter(l=>l.ok).length;
  }
  report.passed=!report.unusedComponents.length && (!plan || report.hits===plan.targets.length);
  return {report,frames};
}
module.exports={sha,trackHash,audit};
