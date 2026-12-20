'use strict';
// The optional pointer is local to one installed copy. It never contains code.
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const {verifiedBytes,load}=require('./adapter.cjs');
const python=process.platform==='win32'?'python':'python3';

function resolveEngine(options) {
  if(options['no-engine']) {
    if(options.engine!=null) throw Error('Pick --engine FILE or --no-engine, not both.');
    return {kind:'disabled'};
  }
  let name=options.engine??process.env.LR_ENGINE;
  let kind=options.engine!=null?'--engine':'LR_ENGINE';
  const pointer=path.join(__dirname,'../assets/engine.local');
  if(!name && fs.existsSync(pointer)) {
    name=fs.readFileSync(pointer,'utf8').trim();
    kind='local pointer';
    if(!path.isAbsolute(name) || !fs.existsSync(name)) {
      console.warn('Local Line Rider file moved. Use --engine FILE or continue without simulation.');
      return {kind:'missing local file'};
    }
  }
  if(!name) return {kind:'unconfigured'};
  process.env.LR_ENGINE=path.resolve(name);
  // Verify this exact build before running the shim. No code is executed by doctor.
  verifiedBytes(process.env.LR_ENGINE);
  return {kind,load};
}
function doctor(engine) {
  function check(program,args) {
    const r=spawnSync(program,args,{encoding:'utf8',timeout:10000,windowsHide:true});
    return r.status===0?r.stdout.trim():'';
  }
  const codecs=check('ffmpeg',['-v','error','-encoders']);
  const video=!!(codecs.match(/\blibx264\b/) && codecs.match(/\baac\b/));
  const v=check(python,['-B','-c','import sys, PIL; print(sys.version.split()[0], PIL.__version__)']);
  const [py, pil]=v.split(' ');
  const ok=(s,m,n)=>{const [a,b]=String(s).split('.').map(Number);return a>m || a===m && b>=n};
  const canRender=ok(py,3,9) && ok(pil,9,2) && video;
  return {node:process.version,ffmpeg:!!codecs,h264AndAac:video,python:py||null,pillow:pil||null,
    engine:engine.kind,buildVerified:!!engine.load,
    exampleVideo:canRender,recordingInput:!!codecs,newMusicSimulation:!!engine.load,
    newMusicVideo:canRender && !!engine.load};
}
module.exports={resolveEngine,doctor,python};
