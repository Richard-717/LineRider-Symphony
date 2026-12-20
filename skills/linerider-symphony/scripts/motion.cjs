'use strict';

// Optional, deterministic replacement for a duet worksheet's horizontal steps.
// The engine supplied by the caller handles every collision and all free flight.
const bound = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const tail = r => r.points[1].pos;
const midX = r => {
  let x=0;
  for(let i=0;i<10;i++) x+=r.points[i].pos.x;
  return x/10;
};
const bottom = r => Math.max(tail(r).y, r.points[2].pos.y);
const healthy = r => r.riderMounted && r.sledIntact && Number.isFinite(tail(r).x + tail(r).y);
const line = (layer, id, x1, y1, x2, y2, multiplier) => ({
  id, layer, x1, y1, x2, y2, flipped:false, leftExtended:false, rightExtended:false,
  ...(multiplier == null ? {type:0} : {type:1, multiplier})
});
const touch = (engine, frame, id) => {
  for (const hit of engine.getFrame(frame).involvedLineIds) if (hit === id) return true;
  return false;
};

// The adapter exposes an immutable editor. Use real line constructors to test
// short continuations without restarting the physics from frame zero each time.
// These two lines are removed immediately and never exported.
function editor(track, layer, load) {
  const lines = [line(layer, 1, -64, 0, -48, 0), line(layer, 2, -48, 0, -32, 0, 1)];
  const e = load({...track, riders:[track.riders[layer]], lines});
  const template = lines.map(l => e.getLine(l.id));
  const constructors = template.map(l => l.constructor);
  return {
    empty:e.removeLines(template),
    add:(state, parts) => state.addLines(parts.map(l => new constructors[l.type](l)))
  };
}

// Fit the launch to a lane, independently of the other rider. Only the current
// runway, ramp and landing are varied. A committed prefix is never rescaled.
function build(track, layer, events, load, passes) {
  const {empty, add} = editor(track, layer, load);
  const ref = track.riders[layer].startPosition.y + 5;
  const pitches = events.map(e => e.pitch).filter(Number.isFinite);
  const center = pitches.length ? pitches.reduce((s,x) => s+x, 0)/pitches.length : 0;
  const rail = (...args) => line(layer, track.lines.length + 1, ...args);
  const lines = [];
  let state=empty, frame=0, x=-24, y=ref;
  for (const [i,e] of events.entries()) {
    const end=e.frame, gap=end-frame, next=events[i+1]?.frame ?? track.duration;
    const extra=Math.min(1,(gap-40)/32);
    const air=[0,14,19,24][e.size] + Math.round(extra*[0,3,6,10][e.size]);
    const roll=gap<46 ? 6 : gap<56 ? 8 : 10;
    const start=end-air-roll;
    const flat=rail(x,y,x+12*gap+64,y);
    const straight=add(state,[flat]);
    const before=straight.getRawRider(start-1), here=straight.getRawRider(start);
    const speed=bound(midX(here)-midX(before),6,10);
    const x0=tail(here).x+speed*.40, span=roll*speed;
    const horizon=air+next-end-10;
    const desired=8-bound((tail(here).x-8*start+3)/horizon,-.45,.45);
    const runway={...flat,x2:x0};
    const base=add(state,[runway]);
    const target=ref-(Number.isFinite(e.pitch) ? bound((e.pitch-center)*1.25,-7,7) : 0);
    const derivative=1+1.6*air/roll;
    let lift=(.0875*air*(air+1.2) + y-target)/derivative;
    let accel=(desired-speed+.00082*air*air)/(roll*.31);
    let best=null;
    for (let attempt=0; attempt<passes; attempt++) {
      accel=bound(accel,-.25,1.3);
      lift=bound(lift,2,roll*2.05);
      const ramp=[];
      let px=x0, py=y;
      for (let k=2; k<=roll; k+=2) {
        const nx=x0+span*k/roll, ny=y-lift*(k/roll)**2;
        ramp.push(line(layer, runway.id+k/2, px,py,nx,ny,accel));
        px=nx; py=ny;
      }
      const flight=add(base,ramp);
      const a=flight.getRawRider(end-1), b=flight.getRawRider(end);
      const speedY=bottom(b)-bottom(a);
      // Place the next platform between successive free-fall samples. It can
      // be reached at 'end' but the same sled was still above it at 'end-1'.
      const ny=(bottom(a)+bottom(b))*.5, nx=tail(b).x-10;
      const pad=line(layer, runway.id+ramp.length+1, nx,ny,nx+200,ny);
      const landed=add(flight,[pad]);
      const test=landed.getRawRider(end+6);
      const v=midX(test)-midX(landed.getRawRider(end+5));
      const dy=ny-target;
      const cost=Math.abs(dy)+Math.abs(v-desired)*Math.max(20,horizon*.38);
      if (speedY>.65 && healthy(test) && touch(landed,end,pad.id) &&
          !touch(landed,end-1,pad.id) && (!best || cost<best.cost)) {
        best={cost, state:flight, ramp, x:nx, y:ny, id:pad.id};
        if (cost<1.6) break;
      }
      lift+=.72*dy/derivative;
      accel+=(desired-v+.065*dy/derivative)/(.34*roll);
    }
    if (!best || Math.abs(best.y-ref)>22) throw Error('No clean ramp for frame '+end);
    state=best.state; x=best.x; y=best.y; frame=end;
    track.lines.push(runway,...best.ramp);
    e.id=best.id;
  }
  const last=rail(x,y,x+12*(track.duration-frame)+64,y);
  track.lines.push(last);
  state=add(state,[last]);
  // Capture only the contact references, not the entire physics object.
  for(let f=0;f<=track.duration;f++) {
    const r=state.getRawRider(f);
    lines.push([tail(r).x,tail(r).y]);
  }
  return lines;
}

function verify(track, entries, load, reference) {
  const engine=load(track), seen=new Set(), ids=new Map(track.lines.map(l=>[l.id,l.layer]));
  const expected=new Map(entries.map(e=>[e.id,e]));
  const last=[0,0], flights=new Array(entries.length);
  if (expected.size!==entries.length || ids.size!==track.lines.length) throw Error('Duplicate line IDs');
  for(let f=0;f<=track.duration;f++) {
    const riders=engine.getRawRiders(f);
    if (riders.length!==2 || !riders.every(healthy)) throw Error('Unsafe duet at frame '+f);
    if (reference) for (let j=0;j<2;j++) {
      const p=tail(riders[j]), [x,y]=reference[j][f];
      if (p.x!==x || p.y!==y) throw Error('Duet diverged from solo run at '+f);
    }
    for (const id of engine.getFrame(f).involvedLineIds) {
      const layer=ids.get(id), e=expected.get(id);
      if (e && !seen.has(id)) {
        if (f!==e.frame || layer!==e.layer || last[layer]>=f-1) throw Error('Wrong landing at '+f);
        const launch=last[layer];
        let peak=launch, low=tail(engine.getRawRiders(launch)[layer]).y;
        const y0=low;
        for(let n=launch+1;n<f;n++) {
          const y=tail(engine.getRawRiders(n)[layer]).y;
          if(y<low){low=y; peak=n;}
        }
        flights[e.index]={rider:e.rider, frame:f, launch, peak, air:f-launch-1, rise:y0-low};
      }
      seen.add(id);
      last[layer]=f;
    }
  }
  if (seen.size!==track.lines.length || flights.includes(undefined)) throw Error('Untouched line or cue');
  return flights;
}

function shape(track, plan, load, options={}) {
  if (!Array.isArray(plan.entries) || !plan.entries.length || track.duration!==plan.end ||
      track.riders.length!==2 || track.lines.length!==plan.entries.length+2)
    throw Error('Expected a duet worksheet track and its cue plan');
  const entries=plan.entries.map((e,index)=>({...e,index,layer:e.rider==='A'?0:1}));
  const routes=[0,1].map(j=>entries.filter(e=>e.layer===j));
  for (const route of routes) for(const [i,e] of route.entries()) {
    if (!['A','B'].includes(e.rider) || ![1,2,3].includes(e.size) ||
        !Number.isSafeInteger(e.frame) || e.frame-(route[i-1]?.frame??0)<40 || e.frame+40>plan.end)
      throw Error('Invalid worksheet cue');
  }
  const passes=bound(Math.round(options.passes??4),1,8);
  try {
    const candidate={...track, lines:[], riders:structuredClone(track.riders)};
    candidate.riders[1].startPosition.y=88;
    const reference=routes.map((route,j)=>build(candidate,j,route,load,passes));
    const flights=verify(candidate,entries,load,reference);
    return {track:candidate, landings:entries.map(e=>e.id), flights, shaped:true};
  } catch (error) {
    if (options.strict) throw error;
    for(const [j,route] of routes.entries()) {
      const lane=track.lines.filter(l=>l.layer===j);
      route.forEach((e,i)=>e.id=lane[i+1].id);
    }
    const flights=verify(track,entries,load);
    return {track, landings:entries.map(e=>e.id), flights, shaped:false, reason:error.message};
  }
}
module.exports={shape};
