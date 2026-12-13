const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {execFileSync:run}=require('node:child_process');
const {track}=require('../src/timeline.cjs');
const sample=require('../examples/opening.json');
const {capture}=require('../src/capture.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lr-preview-'));
const out=path.join(dir,'opening.mp4');
run(process.execPath,[require.resolve('../src/render.cjs'),require.resolve('../examples/opening.json'),out]);
const info=JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',out]));
assert.equal(info.streams[0].nb_frames,'80');
assert.equal(info.streams[0].r_frame_rate,'40/1');
assert.throws(()=>capture(track,-1,80),RangeError);
console.log('80 frames at 40 fps',out);
if (process.env.LR_ENGINE){
  const {load}=require('../src/adapter.cjs');
  assert.deepEqual(JSON.parse(JSON.stringify(capture(track,8,80).frames)),sample.frames);
  for (const shift of [-2,0,2]){
    const demo=structuredClone(track);
    demo.riders.length=1;
    demo.lines.length=10;
    const l=demo.lines.find(l=>l.id===10);
    l.y1+=shift;l.y2+=shift;
    const engine=load(demo);
    let i=0;
    while(i<60 && !Array.from(engine.getFrame(i).involvedLineIds).includes(10))i++;
    assert.equal(i,48+shift/2);
  }
  console.log('Opening poses match. First contacts at 47, 48, 49.');
}else console.log('Live physics skipped. Set LR_ENGINE to run it.');
