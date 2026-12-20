// Adapted from LineRider Symphony docs/duet.html (MIT). Also embedded in the offline editor.
'use strict';
// A cue uses the clock of the original recording. Frame zero starts the silent run-in.
const FPS = 40, LEAD = 40, SPEED = 8;
const LEVELS = [null, [6, 5.85], [8, 8.95], [10, 12.25]];
const frameAt = seconds => LEAD + Math.round(seconds * FPS);
function parseCues(text, duration) {
  const entries = [];
  const rows = text.replace(/^\uFEFF/, '').split(/\r\n?|\n/);
  for (const [index, raw] of rows.entries()) {
    const row = index + 1;
    if (!raw.trim()) continue;
    if (!entries.length && /^seconds\s*,\s*rider\s*,\s*size$/i.test(raw.trim())) continue;
    const cells = raw.split(',').map(c => c.trim().toUpperCase());
    if (cells.length !== 3 || !/^(?:\d+\.?\d*|\.\d+)$/.test(cells[0]) ||
        !/^[AB]$/.test(cells[1]) || !/^[123]$/.test(cells[2])) return {error:'syntax', row};
    const t = Number(cells[0]);
    if (t >= duration) return {error:'outside', row};
    entries.push({t, rider:cells[1], size:Number(cells[2]), row, frame:frameAt(t)});
  }
  if (!entries.length) return {error:'empty'};
  entries.sort((a,b) => a.t-b.t || a.rider.localeCompare(b.rider));
  const last = {}, depth = {A:0, B:0};
  let high = 0, low = 0;
  for (const e of entries) {
    const prev = last[e.rider];
    if (prev && e.frame - prev.frame < FPS)
      return {error:'close', row:e.row, prev:prev.row, rider:e.rider, gap:e.frame-prev.frame};
    last[e.rider] = e;
    depth[e.rider] += LEVELS[e.size][1];
    high = Math.max(high, depth.A-depth.B);
    low = Math.min(low, depth.A-depth.B);
  }
  const end = Math.max(Math.ceil(duration * FPS - 1e-9) + LEAD, entries.at(-1).frame + FPS);
  return {entries, end, separation:56 + Math.ceil(high), spread:56 + Math.ceil(high-low)};
}
function makeTrack(plan) {
  if (plan.error) throw Error(plan.error);
  const track = {label:'Duet', creator:'', description:'40 fps / 1 s lead-in', duration:plan.end,
    version:'6.2', audio:null, startPosition:{x:0,y:0}, riders:[], layers:[], script:'', lines:[]};
  for (const [layer, rider] of ['A','B'].entries()) {
    const startPosition = {x:0, y:layer * plan.separation};
    track.riders.push({startPosition, startVelocity:{x:SPEED, y:0}, remountable:1});
    track.layers.push({id:layer, type:0, name:rider, visible:true, editable:true, folderId:-1});
    let x = -24, y = startPosition.y + 5;
    function rail(end) {
      track.lines.push({id:track.lines.length + 1, type:0, x1:x, y1:y, x2:end, y2:y,
        flipped:false, leftExtended:false, rightExtended:false, layer});
    }
    for (const e of plan.entries) {
      if (e.rider !== rider) continue;
      // Calibrated on flat rails at this speed. A different slope needs a fresh run.
      const [air, drop] = LEVELS[e.size];
      const lip = SPEED * (e.frame - air + 0.5);
      rail(lip);
      x = lip + 20;
      y += drop;
    }
    rail(SPEED * (plan.end + 10));
  }
  return track;
}

if (typeof module !== "undefined") module.exports = {FPS, LEAD, LEVELS, frameAt, parseCues, makeTrack};
