import {extraCatalog,extraFixed} from './catalog.js'
// One scene schema for surveying, editing, pricing and export. Units are metres.
export const catalog={
  pillar:['方柱',.65,.65,4.5,'#a5aba9'],column:['圓柱',.7,.7,4.5,'#a5aba9'],
  exitLight:['消防指示燈',.68,.12,.25,'#139766'],extinguisher:['滅火器',.3,.28,.7,'#c44733'],
  exit:['出入口',1.6,1.25,2.2,'#46b8a1'],noGo:['保留區',1.6,2.4,2.2,'#eeaf4b'],wall:['牆面',4,.16,4.5,'#c4c9c7'],fixed:['固定設施',1,.6,1,'#8e9aa4'],
  stage:['舞台',8,3,.6,'#3c5364'],backdrop:['主背板',8,.12,3,'#007572'],steps:['階梯',1.8,.9,.6,'#566473'],
  chair:['座椅',.49,.5,.85,'#fafafa'],table:['長桌',1.8,.55,.75,'#136762'],podium:['講台',.66,.55,1.1,'#117970'],speaker:['音響',.62,.64,1.9,'#25323c'],
  rollup:['易拉展',.8,.34,2,'#2b9b93'],banner:['布條',3,.04,.8,'#e19c4e'],flag:['關東旗',.6,.45,2.2,'#128b9c'],sign:['指引牌',.64,.4,1.55,'#087369'],
  arch:['入口拱門',3.6,.6,3.2,'#da9144'],cutout:['人形立牌',.9,.04,1.8,'#0f776a'],box:['自訂展台',1,1,.9,'#e2a654'],screen:['LED 螢幕',3,.18,1.69,'#243643'],
  truss:['桁架',3,.25,.25,'#9cabb5'],spotlight:['投射燈',.34,.42,.49,'#344455'],booth:['展示攤位',3,3,2.5,'#479493'],plant:['植栽',.58,.58,1.2,'#377054'],model:['自訂模型',1,1,1,'#147f77']
};
export const fixedTypes=[...Object.keys(catalog).slice(0,8),...Object.keys(extraFixed)];
Object.assign(catalog,extraCatalog,extraFixed);
export const uid=()=>crypto.randomUUID();
export const round=v=>Math.round(v*1000)/1000;
export const clone=s=>({...s,venue:{...s.venue},items:s.items.map(o=>({...o,faces:[...(o.faces||[])]})),assets:{...s.assets},photo:{...s.photo},cam:{...s.cam},layout:{...s.layout}});
export function compact(s){
 const refs=new Set([s.photo.src]);for(let o of s.items){refs.add(o.art);refs.add(o.model);o.faces?.forEach(k=>refs.add(k))}
 for(let k in s.assets)if(!refs.has(k))delete s.assets[k];return s
}
export function make(type,x,z,props={}){
 const [name,w,d,h,color]=catalog[type];
 return {id:uid(),type,name,w,d,h,color,x:round(x),z:round(z),y:type==='exitLight'?2.35:type==='windowPanel'?.9:type==='aircon'?2.2:0,rot:0,fixed:fixedTypes.includes(type),locked:false,material:'matte',price:0,buffer:0,note:'',faces:[],...(type==='exitLight'?{sight:3,sightWidth:1.5}:{}),...props}
}
export function artwork(){
 const c=document.createElement('canvas');c.width=2048;c.height=768
 const g=c.getContext('2d');g.fillStyle='#083d55';g.fillRect(0,0,2048,768)
 g.fillStyle='#ffa655';g.beginPath();g.arc(1625,389,237,0,7);g.fill()
 ;['#106984','#0c918e','#75d4bc','#167379'].forEach((color,i)=>{
 g.fillStyle=color;g.beginPath();g.moveTo(0,768);for(let x=0;x<=2048;x+=2)g.lineTo(x,639+55*i-.09*x+65*Math.sin(x*.004+i*1.1));g.lineTo(2048,768);g.fill()})
 g.fillStyle='white';g.font='600 45px sans-serif';g.fillText('P E N G H U    /    2 0 2 6',130,142);g.font='700 202px sans-serif';g.fillText('島嶼之聲',120,380)
 g.font='58px sans-serif';g.fillText('澎湖文化季    ｜    啟動記者會',130,505)
 return c.toDataURL()
}
export function seating(s){
 const l=s.layout;
 s.items=s.items.filter(o=>!o.generated||o.locked||o.fixed)
 for(let side of [-1,1]){
  for(let j=0;j<l.rows;j++)for(let i=0;i<l.n/2;i++){
   const x=l.x+side*(l.gap/2+(i+.5)*l.pitch)
   s.items.push(make('chair',x,l.z+j*l.step,{rot:180,generated:true,price:l.chairPrice}))
  }
  if(l.rows&&l.tables)for(let i=0;i<Math.ceil(l.n/6);i++){
   let w=l.n/2*l.pitch/Math.ceil(l.n/6)
   s.items.push(make('table',l.x+side*(l.gap/2+(i+.5)*w),l.z-.66,{w:round(w-.02),generated:true,price:l.tablePrice}))
  }
 }
}
export function baseCam(){return {az:.49,tilt:.55,panX:0,panZ:0,fov:39,zoom:1}}
export function blank(name){
 return {version:4,name,venue:{w:16,d:14,h:4.5},assets:{},items:[],light:1,sunAngle:-51,sunHeight:56,grid:true,cam:baseCam(),photo:{src:'',opacity:.85,x:0,y:0,scale:1},layout:{rows:5,n:10,gap:1.8,x:8,z:6.4,pitch:.68,step:1.1,tables:true,avoid:true,chairPrice:0,tablePrice:0}}
}
export function demo(){
 const s=blank('島嶼之聲｜記者會示範');s.assets.sample=artwork()
 s.items.push(make('stage',8,2.5),make('backdrop',8,1.08,{art:'sample',y:.6}),make('podium',5.5,3.1,{y:.6}),make('steps',8,4.45),
 make('speaker',3.32,3.4),make('speaker',12.68,3.4),make('pillar',1.7,6,{name:'方柱 A',buffer:.35}),make('pillar',14.3,6,{name:'方柱 B',buffer:.35}),
 make('exitLight',14.5,.22),make('exit',14.5,.77),make('extinguisher',1.55,.7,{buffer:.45}),make('noGo',8,9.1,{name:'中央走道',w:1.6,d:8.2}))
 seating(s);return s
}
function num(n,min=0,max=500){if(!Number.isFinite(n)||n<min||n>max)throw Error('專案數值超出可讀取範圍');return n}
const token=k=>typeof k==='string'&&/^[a-z0-9_-]{1,80}$/i.test(k)&&!Object.hasOwn(Object.prototype,k)
export async function restore(a,validate){
 if(a?.version!==4||!Array.isArray(a.items)||a.items.length>800||!a.assets||!a.photo||!a.venue)throw Error('請選擇本系統 4.0 匯出的專案檔，最多 800 件物件')
 const s=blank(String(a.name||'未命名場地').slice(0,65))
 for(let k of ['w','h','d'])s.venue[k]=num(a.venue[k],.1,500)
 s.grid=!!a.grid;s.light=num(a.light,0,3);s.sunAngle=num(a.sunAngle??-51,-180,180);s.sunHeight=num(a.sunHeight??56,5,90)
 for(const k in s.cam)s.cam[k]=num(a.cam[k],-10000,10000)
 num(s.cam.zoom,.1,20);num(s.cam.fov,5,120)
 for(const k in s.layout)s.layout[k]=['tables','avoid'].includes(k)?a.layout[k]!==false:num(a.layout[k],0,k.endsWith('Price')?1e8:500)
 num(s.layout.rows,0,30);num(s.layout.n,2,40)
 if(!Number.isInteger(s.layout.rows)||s.layout.n%2)throw Error('排座設定無效')
 for(const k of ['x','y','scale','opacity'])s.photo[k]=num(a.photo[k],-5,5)
 const kinds={}
 for(const [k,data] of Object.entries(a.assets)){
 if(!token(k)||typeof data!=='string')throw Error('圖檔索引異常')
 kinds[k]=await validate(data);s.assets[k]=data
 }
 function ref(k,model=false){
 if(!k)return ''
 if(!token(k)||!s.assets[k]||(model?kinds[k]==='image':kinds[k]!=='image'))throw Error('素材種類或專案連結異常')
 return k
 }
 s.photo.src=ref(a.photo.src)
 const ids=new Set()
 for(const v of a.items){
 if(typeof v.type!=='string'||!Object.hasOwn(catalog,v.type)||!token(v.id)||ids.has(v.id))throw Error('物件類型或編號異常')
 ids.add(v.id)
 const o=make(v.type,num(v.x,-20000,20000),num(v.z,-20000,20000))
 o.name=String(v.name||o.name).slice(0,80);o.note=String(v.note||'').slice(0,240);o.id=v.id
 for(let k of ['w','d','h'])o[k]=num(v[k],.001,500)
 if(o.type==='column')o.d=o.w
 o.y=num(v.y,0,500);o.rot=num(v.rot,-3600,3600)
 o.price=o.fixed?0:num(v.price,0,1e8);o.buffer=num(v.buffer);o.locked=!!v.locked
 if(v.generated&&['table','chair'].includes(v.type))o.generated=true
 if(typeof v.color==='string'&&/^#[a-f0-9]{6}$/i.test(v.color))o.color=v.color
 if(['gloss','metal','fabric'].includes(v.material))o.material=v.material
 if(o.type==='exitLight'){o.sight=num(v.sight);o.sightWidth=num(v.sightWidth)}
 o.art=ref(v.art);o.model=ref(v.model,true);o.faces=Array.from({length:6},(_,i)=>ref(v.faces?.[i]))
 s.items.push(o)
 }
 return s
}
// Local saves are explicit snapshots. Keep the last ten versions of each project.
export async function storeDB(action,id,s){
 const db=await new Promise((resolve,reject)=>{
 const req=indexedDB.open('event-studio-v4',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('projects',{keyPath:'id'})
 req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
 })
 try{return await new Promise((resolve,reject)=>{
 const tx=db.transaction('projects',action==='put'?'readwrite':'readonly'),st=tx.objectStore('projects')
 let result=[]
 tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error||Error('無法儲存，請下載專案檔'))
 if(action==='list'){
 const r=st.openCursor();r.onsuccess=()=>{let c=r.result;if(c){const {name,id,at,project}=c.value;result.push({name,id,at,project});c.continue()}}
 }else if(action==='get'){const r=st.get(id);r.onsuccess=()=>{result=r.result}}
 else {
 const at=Date.now();st.put({name:s.name,at,project:id,id:uid(),s:compact(clone(s))})
 const r=st.openCursor();r.onsuccess=()=>{let c=r.result;if(c){if(c.value.project===id)result.push({id:c.value.id,at:c.value.at});c.continue()}
 else result.sort((a,b)=>b.at-a.at).slice(10).forEach(o=>st.delete(o.id))}
 }
 })}finally{db.close()}
}
