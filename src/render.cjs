// Dependency-free RGB drawing. FFmpeg only handles encoding and optional audio.
const fs = require('node:fs');
const {spawnSync} = require('node:child_process');
const [file, output, audio, offset='1'] = process.argv.slice(2);
if (!file || !output) throw Error('Usage: node src/render.cjs poses.json out.mp4 [music.wav] [delaySeconds]');
const {frames,lines} = JSON.parse(fs.readFileSync(file,'utf8'));
const W=960, H=540, scale=4, lanes=frames[0].length;
if (lanes<1 || lanes>4 || frames.length>1200 || !(+offset>=0 && +offset<60))
  throw Error('Expected 1–4 riders, up to 1200 frames and delay under 60 s');
const args=['-v','error','-n','-f','rawvideo','-pix_fmt','rgb24','-s','960x540','-r','40','-i','pipe:0'];
if (audio) args.push('-i',audio,'-map','0:v','-map','1:a','-af','adelay='+Math.round(offset*1000)+':all=1,apad','-shortest','-c:a','aac');
args.push('-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',output);
const buf=Buffer.alloc(W*H*3);
let top,bottom;
function dot([x,y],r,color) {
  for(let v=Math.max(top,Math.floor(y-r));v<=Math.min(bottom,Math.ceil(y+r));v++)
    for(let u=Math.max(0,Math.floor(x-r));u<=Math.min(W-1,Math.ceil(x+r));u++)
      if ((u-x)**2+(v-y)**2<=r*r) buf.writeUIntBE(color,3*(v*W+u),3);
}
function line([x,y],[u,v],r,c) {
  const n=Math.max(1,Math.ceil(Math.hypot(x-u,y-v)));
  for(let i=0;i<=n;i++) dot([x+(u-x)*i/n,y+(v-y)*i/n],r,c);
}
function draw(riders) {
  buf.fill(Buffer.from([13,26,49]));
  riders.forEach((r,j)=>{
    top=Math.floor(H*j/lanes); bottom=Math.floor(H*(j+1)/lanes)-1;
    const c=[0xffcf76,0x73eada,0xf99caf,0xbfaaff][j];
    const map=([x,y])=>[340+(x-r[1][0])*scale,top+(bottom-top)*.58+(y-r[1][1])*scale];
    for(let x=(340-r[1][0]*scale)%80;x<W;x+=80) line([x,top],[x,bottom],.8,0x1c304a);
    for(const [x,y,u,v] of lines){
      const a=map([x,y]), b=map([u,v]);
      if(Math.max(a[0],b[0])<0||Math.min(a[0],b[0])>W)continue;
      line(a,b,1.6,0xe4e2da);
    }
    const p=r.map(map);
    for(const [a,b] of [[0,1],[1,2],[2,3],[0,4],[4,5],[4,6],[0,8]])
      line(p[a],p[b],2.4,c);
    dot(p[5],7,c);
    line([0,bottom],[W,bottom],1,0x42536b);
  });
}
const {spawn}=require('node:child_process');
const {once}=require('node:events');
async function run(){
  if(spawnSync('ffmpeg',['-version']).status!==0)throw Error('FFmpeg is required');
  const proc=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit']});
  const done=once(proc,'close');
  proc.stdin.on('error',()=>{});
  for(const riders of frames){
    draw(riders);
    await new Promise((resolve,reject)=>proc.stdin.write(buf,e=>e?reject(e):resolve()));
  }
  proc.stdin.end();
  if((await done)[0]!==0)throw Error('FFmpeg failed');
}
run().catch(e=>{console.error(e.message);process.exitCode=1});
