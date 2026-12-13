// Draw both riders on a shared clock, with gaps for time on the ground.
const {flights,film} = require('./timeline.cjs');
const rows = 10, width = 1120, span = 28;
let svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1240 650"><rect width="100%" height="100%" fill="#0b1126"/>';
for(let i=0;i<rows;i++){
  const start=i*span, y=38+i*63;
  svg += `<text x="14" y="${y}" font-family="monospace" font-size="16" fill="white">${start}s</text>`;
  for(let k=0;k<=span;k++)
    svg += `<path d="M${80+k*40} ${y-23}v44" stroke="${k%4?'#182137':'#33405b'}"/>`;
  for(const [j,a,b] of flights){
    const left=Math.max(start,film(a)), right=Math.min(start+span,film(b));
    if(right<=left)continue;
    svg += `<rect x="${80+(left-start)*width/span}" y="${y-16+j*19}" width="${(right-left)*40}" height="12" rx="3" fill="${j?'#67e0e3':'#ffda87'}"><title>Rider ${j}: ${film(a)}–${film(b)} s</title></rect>`;
  }
}
console.log(svg+'</svg>');
