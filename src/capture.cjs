// Capture a short interval with the current track, never the historical flight table.
const fs = require('node:fs');
const {load} = require('./adapter.cjs');
function capture(track, start, count) {
  if (![start,count].every(Number.isSafeInteger) || start<0 || count<1 ||
      count>1200 || start+count>track.duration+1) throw RangeError('Invalid frame range (maximum 1200 frames)');
  const e = load(track);
  const frames = [];
  for (let i=start; i<start+count; i++) {
    const riders = e.getRawRiders(i);
    if (riders.length!==track.riders.length || riders.some(r=>!r.riderMounted || !r.sledIntact))
      throw Error('Crash or missing rider at frame '+i);
    frames.push(riders.map(r=>r.points.slice(0,10).map(p=>[p.pos.x,p.pos.y])));
  }
  // The diagnostic view follows each rider in its own lane.
  const lines = track.lines.filter(l=>l.type!==2).map(l=>[l.x1,l.y1,l.x2,l.y2]);
  return {start,frames,lines};
}
if (require.main===module) {
  const [file,out,start='8',count='80'] = process.argv.slice(2);
  if (!file || !out) throw Error('Usage: node src/capture.cjs track.json output.json [start] [count]');
  const data = capture(JSON.parse(fs.readFileSync(file,'utf8')),Number(start),Number(count));
  fs.writeFileSync(out,JSON.stringify(data),{flag:'wx'});
}
module.exports={capture};
