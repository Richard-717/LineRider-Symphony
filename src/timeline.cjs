const fs = require('node:fs');
const base = '../examples/merry-go-round-of-life/';
const track = require(base + 'track.json');
const flights = fs.readFileSync(require.resolve(base + 'flights.txt'), 'utf8')
  .trim().split(/\r?\n/).map(row => row.split(/\s+/).map(Number));

// Match the final edit, including the one-second pre-roll and eased finish.
function physics(frame) {
  if (!Number.isInteger(frame) || frame < 0 || frame >= 11093) throw RangeError('film frame');
  const out = frame - 40;
  if (out <= 10934) return out + 48;
  const u = Math.min(1, (out - 10934) / 79);
  return 10982 + 79*u + 32*u*u*(3-2*u);
}
function film(target) {
  if (target < 8 || target > track.duration) throw RangeError('physics frame');
  let lo = 0, hi = 11092;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (physics(mid) < target) lo = mid + 1;
    else hi = mid;
  }
  return lo / 40;
}
if (require.main === module) {
  const time = Number(process.argv[2] ?? 60);
  const frame = Math.floor(time * 40);
  const focus = physics(frame);
  console.log({frame, physics:focus, music:frame / 40 - 1});
  console.table(flights.filter(([,a,b]) => film(b)>=time-1 && film(a)<=time+1)
    .map(([r,a,b])=>({rider:r, start:film(a), landing:film(b), landingFrame:b})));
}
module.exports = {physics, film, flights, track};
