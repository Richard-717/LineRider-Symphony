const assert = require('node:assert/strict');
const {physics,film,flights,track} = require('../src/timeline.cjs');
assert.equal(track.riders.length,2);
assert.equal(track.script,'');
assert.equal(track.audio,null);
assert.equal(new Set(track.lines.map(l=>l.id)).size,11984);
for(const l of track.lines) {
  assert([0,1,2].includes(l.type));
  assert([l.x1,l.x2,l.y1,l.y2].every(Number.isFinite));
}
assert.equal(physics(0),8);
assert.equal(physics(40),48);
assert.equal(physics(11053),11093);
assert.equal(physics(11092),11093);
assert.throws(()=>physics(11093), RangeError);
assert.equal(film(10688),267);
assert.equal(flights.length,548);
for(const [j,a,b] of flights){
  assert([0,1].includes(j) && b-a>=5);
  for(const f of [a,b]){
    const n=Math.round(film(f)*40);
    assert(physics(n)>=f && physics(n-1)<f);
  }
}
console.log('Geometry, 548 flight intervals and edit timing OK');
