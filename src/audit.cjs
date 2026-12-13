const fs=require("node:fs"),{load}=require(require("node:path").resolve(process.argv[3])),t=JSON.parse(fs.readFileSync(process.argv[2])),e=load(t),p=process.argv[4]?JSON.parse(fs.readFileSync(process.argv[4])):null,used=new Set()
if(new Set(t.lines.map(l=>l.id)).size!==t.lines.length)throw Error('duplicate id')
for(let i=0;i<=t.duration;i++){
 for(let id of e.getFrame(i).involvedLineIds)used.add(id)
 if(e.getRawRiders(i).length!==t.riders.length)throw Error("missing rider at "+i)
 e.getRawRiders(i).forEach((r,j)=>{if(!r.riderMounted||!r.sledIntact||p&&r.points.some((q,k)=>q.pos.x!==p[i][j][k][0]||q.pos.y!==p[i][j][k][1]))throw Error(i)})
}
const ends=new Map(),groups=new Map(),lines=t.lines.filter(l=>l.type!==2)
function root(l){while(l.parent)l=l.parent;return l}
for(let l of lines)for(let k of [1,2]){
 let s=l['x'+k].toFixed(3)+','+l['y'+k].toFixed(3)
 if(ends.has(s)&&root(ends.get(s))!==root(l))root(l).parent=root(ends.get(s))
 ends.set(s,l)
}
for(let l of lines){let a=root(l);if(!groups.has(a))groups.set(a,[]);groups.get(a).push(l)}
let empty=[...groups.values()].filter(a=>!a.some(l=>used.has(l.id)))
console.log('frames',t.duration+1,'unused components',empty.length,empty.slice(0,10).map(a=>[a[0].id,a.length]))
if(empty.length)process.exitCode=1
