import assert from 'node:assert/strict'
import {check,drawPlan} from '../venue.js'
const s={venue:{w:14,d:16,h:6},items:[],grid:true}
const item={id:'a',x:5,y:0,z:6,w:2,h:2,d:2,type:'box',name:'板',rot:0}
const q={...item,id:'b',type:'pillar',fixed:true,name:'柱',x:7}
const test=(p={},o={})=>check({...s,items:[{...item,...p},{...q,...o}]})
const ok=(p,o)=>assert.deepEqual(test(p,o),[])
const issue=(p,o,level='error',str='重疊')=>{const issues=test(p,o);assert.equal(issues[0].level,level);assert(issues[0].message.includes(str),JSON.stringify(issues))}
ok()
issue({x:5.1})
ok({y:2,x:5.1})
ok({x:5.1,fixed:true})
issue({rot:45})
ok({w:4,d:.1,rot:45},{w:4,d:.1,rot:45})
issue({w:4,d:.1,rot:45},{w:4,d:.1,rot:-45})
ok({type:'column'},{x:6.85,z:7.85})
issue({type:'column'},{x:6.65,z:7.65})
ok({type:'column'},{type:'column',x:6.5,z:7.5})
issue({type:'column'},{type:'column',x:6.4,z:7.4})
issue({},{buffer:.2},'warn','間距')
ok({},{x:7.2,buffer:.2})
ok({},{x:7.15,z:8.15,buffer:.2})
issue({},{x:7.15,z:8.15,buffer:.22},'warn','間距')
issue({x:6.5},{type:'exit'},'warn','占用')
issue({x:6.5},{type:'noGo'},'warn','占用')
issue({x:1,rot:45},{},'error','左側')
issue({y:4.01},{},'error','天花板')
issue({y:-.01},{},'error','地面')
const light={type:'exitLight',x:5,y:2,z:2,sight:5,sightWidth:1.2,d:.2,h:.3}
ok({},light)
issue({h:2.5},light,'warn','同高視域')
issue({h:2.5,fixed:true},light,'warn','同高視域')
ok({h:2.5,x:7},light)
issue({x:8,z:2,h:2.5},{...light,rot:90},'warn','同高視域')
ok({x:5,z:6,h:2.5},{...light,rot:90})
ok({type:'booth',w:4,h:3,d:4},{x:5})
issue({type:'booth',w:4,h:3,d:4},{x:4})
ok({type:'arch',w:4,h:3,d:1},{x:5})
issue({type:'arch',w:4,h:3,d:1},{x:5,h:2.5})
const g=new Proxy({measureText:s=>({width:s.length*9})},{get:(t,k)=>t[k]??(()=>{})})
const canvas={width:1600,height:1400,clientWidth:800,getContext:()=>g}
for(const width of [320,800]){
  const c={...canvas,width:width*2,clientWidth:width}
  const test=drawPlan(c,{...s,items:[item,q,{...light,id:'led',buffer:1}, {...q,id:'test',x:7,z:8}]},null,new Set())
  assert.deepEqual(test.ground(c.width/2,c.height/2),{x:7,z:8})
  assert.equal(test.pick(c.width/2,c.height/2),'test')
  assert.equal(test.pick(0,0),null)
}
const shifted=drawPlan(canvas,{...s,items:[item]},'a',new Set(['a']),false,{zoom:2,panX:-2,panZ:-2})
assert.deepEqual(shifted.ground(canvas.width/2,canvas.height/2),{x:5,z:6})
assert.equal(shifted.pick(canvas.width/2,canvas.height/2),'a')
console.log('All venue checks passed')

import {blank,make,restore,seating,clone,compact} from '../project.js'
import {summarize} from '../business.js'
const project=blank('場地整合測試')
seating(project)
assert.equal(project.items.length,54)
project.items.push(make('pillar',1.7,6,{price:1000}),make('exitLight',14.5,.22))
assert.equal(check(project).length,0)
const sign=make('rollup',1.7,6,{price:1500})
project.items.push(sign)
assert.match(check(project)[0].message,/重疊/)
Object.assign(sign,{x:14.5,z:2.5,y:.6})
assert.match(check(project)[0].message,/同高視域/)
const loaded=await restore(JSON.parse(JSON.stringify(compact(clone(project)))))
assert.equal(summarize(loaded).total,1500)
assert.equal(summarize(loaded).count,55)
assert.deepEqual(check(project),check(loaded))
assert(loaded.items.find(o=>o.type==='pillar').fixed)
assert(!(loaded.items.find(o=>o.type==='rollup').fixed))
console.log('Scene, seating, fixtures and quotation roundtrip passed')
import {groups} from '../catalog.js'
import {fixedTypes,catalog} from '../project.js'
const types=groups.flatMap(g=>g[1])
assert.equal(new Set(types).size,44)
assert.equal(fixedTypes.length,11)
assert.deepEqual(types.sort(),Object.keys(catalog).filter(t=>!fixedTypes.includes(t)&&t!=='model').sort())
const old=blank('舊版')
delete old.sunAngle;delete old.sunHeight
assert.equal((await restore(old)).sunAngle,-51)
old.items=[make('tent',5,5),make('chair',5,5)]
assert.equal(check(old).length,0)
old.items[1].h=3
assert.equal(check(old).length,1)
console.log('4.1 catalog, compatibility and tent tests passed')
