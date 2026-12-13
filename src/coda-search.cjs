const fs=require("node:fs"),{Track,Rider,makeLine,step}=require(require("node:path").resolve(process.argv[3])),tr=require("../examples/merry-go-round-of-life/before-coda.json")
function line(l){let q=makeLine(l);q.ax*=l.multiplier??1;q.ay*=l.multiplier??1;return q}
let seed=+process.argv[2]||190,R=()=> (seed=seed*16807%2147483647)/2147483647
const base=tr.lines.filter(l=>l.type===2||!(l.id>=910864&&l.id<920000||l.id>=334224&&l.id<340000||l.id>=510000&&l.id<610000))
const world=new Track(base.filter(l=>l.type!==2).map(line))
const run=(j)=>{
let r=tr.riders[j],u=new Rider(r.startPosition,r.startVelocity,{scarf:false})
while(u.frame<10594)step(world,u)
console.log('start',j,u.s[0],u.s[1])
const goals=[[10598,91126,1855],[10628,91465,1970],[10688,92210,2075],[10714,92460,1880],[10733,92655,1975],[10778,93130,1650],[10868,93865,1899],[10898,94220,2118],[10958,94970,2280]]
let beam=[{u,ls:[],cost:0}]
for(let i=0;i<goals.length-1;i++){
let [f,x0,y0]=goals[i],[end,tx,ty]=goals[i+1],dt=end-f,all=[]
for(let retry=0;retry<4&&!all.length;retry++)for(let p of beam){
 let z=p.u.clone();while(z.frame<f)step(world,z)
 for(let k=0;k<[350,950,1800,4500][retry];k++){
 let len=Math.max(5,dt*(dt>70?.22:.32)+(R()-.5)*(retry?16:7))
 let ceiling=f===10714, cap=ceiling
 let x=z.s[6]-R()*18,y=z.s[7]+R()*14-5,w=len*Math.max(3,z.s[10]),b=(z.s[11]/z.s[10])*(.12+R()*.68),m=R()*3.8-2.4,c=-1.35+R()*2.25,h=(R()-.5)*.25
 if(cap){y=Math.min(...Array.from({length:10},(_,i)=>z.s[i*6+1]))+R()*7-2;x=z.s[0]-R()*19;b=-.18-R()*.65;c=R()*.9+.12;w=(8+R()*5)*z.s[10];m=R()*2-1}
 if(f===10688||f===10733){c=-.35-R()*1.45;m=R()*4-1.8}
 let ls=[],point=t=>y+w*(b*t+(c-b)*t*t*.5+h*t*t*(1-t))
 for(let a=0;a<12;a++)ls.push({id:3100000+1000*j+24*i+a,x1:x+a*w/12,x2:x+(a+1)*w/12,y1:point(a/12),y2:point((a+1)/12),type:1,multiplier:m,flipped:cap,leftExtended:false,rightExtended:false})
 for(let l of ls)world.add(line(l))
 let v=p.u.clone(),first=0,last=0,ok=true,top=1e6,ct=[]
 while(v.frame<end-2){
 ct.length=0;step(world,v,ct)
 if(ct.length){first||=v.frame;if(v.frame-last>5&&last)ok=false;last=v.frame}
 if(first&&first<f||v.frame>=f&&first!=f||v.mounted>=0||v.sledIntact>=0||!ok){ok=false;break}
 if(v.frame>=f)top=Math.min(top,v.s[7])
 }
 for(let l of ls)world.remove(l.id)
 if(first!=f||!ok||last>end-4||Math.abs(last+1-f-len)>(retry?11:5)||(v.s[11]<-3&&end!=10714&&end!=10778)||v.s[10]<3.8||v.s[10]>18)continue
 let Y=v.s[7]+2*v.s[11],X=v.s[6]+2*v.s[10]
 let cost=p.cost*.42+Math.abs(Y-ty)*1.15+Math.abs(X-tx)+6*Math.abs(v.s[10]-(tx-x0)/dt)+Math.abs(v.s[11]-dt*.075)*2
 if(end===10958)cost+=15*Math.abs(v.s[10]-11)+8*Math.abs(v.s[11]-5)
 if(end===10733)cost+=Math.max(0,y+65-Y)*6
 if(end===10714)cost+=Math.max(0,Y-y+135)*4+Math.abs(v.s[11]+5)*12
 if(end===10778)cost+=Math.max(0,Y-y+235)*4
 if(!j&&end===10868)cost+=Math.max(0,top-y+45)*5
 all.push({cost,u:v,ls:p.ls.concat(ls),evt:[...(p.evt||[]),[f,last+1,Math.round(x),Math.round(y),Math.round(top),Math.round(X),Math.round(Y)]]})
 }}
 if(!all.length)throw Error('empty '+f)
 beam=all.sort((a,b)=>a.cost-b.cost).slice(0,24);console.log(j,f,beam[0].evt.at(-1).join(','))
}
return beam
}
let a=run(0),b=[]
fs.writeFileSync('beam'+process.argv[2]+'.json',JSON.stringify([a,b].map(arr=>arr.map(p=>({ls:p.ls,evt:p.evt,cost:p.cost,s:Array.from(p.u.s)})))))
