import {groups} from './catalog.js'
import {make,uid,round,clone,compact,seating,baseCam,blank,demo,catalog,fixedTypes,storeDB,restore,artwork} from './project.js'
import {icon,tilePic} from './icons.js'
import {createRenderer} from './render.js'
import {check,drawPlan} from './venue.js'
import {importAsset,validateAsset} from './assets.js'
import {openBusiness,summarize} from './business.js'

const $=id=>document.getElementById(id),all=el=>[...document.querySelectorAll(el)]
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const money=n=>'NT$ '+n.toLocaleString('zh-TW',{maximumFractionDigits:2})
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),fmt=v=>round(v).toString()
const cv=$('view'),renderer=createRenderer(cv),modal=$('modal'),small=matchMedia('(max-width:940px)')
let s=demo(),project=uid(),selected='',tab='items',survey=false,changed=false,mode='3d',face=4,issues=[],problem=new Set(),bill
let planCam={zoom:1,panX:0,panZ:0},surface=renderer,raf,timeout,snap=true
const get=id=>s.items.find(o=>o.id===id),sel=()=>get(selected),canEdit=o=>!!o&&(o.fixed?survey:!survey&&!o.locked)
const undo=[],redo=[]
function toast(msg){$('toast').textContent=msg;clearTimeout(timeout);timeout=setTimeout(()=>$('toast').textContent='',3300)}
function fail(e){console.error(e);alert(e.message||'操作未完成，請重試')}
function dialog(title,body,large=false){
 modal.className=large?'large':''
 modal.innerHTML=`<div class="row"><h2>${esc(title)}</h2><button aria-label="關閉" id="dismiss">${icon('close')}</button></div>`+body
 $('dismiss').onclick=()=>modal.close()
 if(!modal.open)modal.showModal()
}
function applyIcons(){all('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.i)))}
const act=(k,t,c='ghost',i='')=>`<button class="${c}" data-do="${k}">${i?icon(i,16):''}${t}</button>`

let category=-1,search='',trial=null
function suggestions(){
 const q=search.trim().toLowerCase()
 return groups.map(([name,types],index)=>{
 if(!q&&category>=0&&index!==category)return ''
 const hits=types.filter(k=>!q||[name,k,catalog[k][0]].join(' ').toLowerCase().includes(q))
 return hits.length?`<h3>${esc(name)} <small>${hits.length}</small></h3>${tiles(hits)}`:''
 }).join('')||'<p>沒有符合的素材，請換個關鍵字。</p>'
}
function library(){
 return `<div class="find"><input id="findAsset" type="search" aria-label="搜尋素材" placeholder="搜尋素材" value="${esc(search)}"><select id="group" aria-label="素材分類">${[['全部分類',groups.flatMap(g=>g[1])],...groups].map(([name,t],i)=>`<option value="${i-1}" ${category===i-1?'selected':''}>${esc(name)}（${t.length}）</option>`).join('')}</select></div>
 <div id="matches">${suggestions()}</div>`
}
function number(title,k,val,min=0,max=500,step=.01){
 const field=k.split('.').pop()
 const entry=`<input type="number" inputmode="${min<0?'text':'decimal'}" data-k="${k}" min="${min}" max="${max}" step="any" value="${fmt(val)}" aria-label="${title}">`
 if(/price$/i.test(k))return `<label>${title}${entry}</label>`
 const W=s.venue.w,D=s.venue.d,H=s.venue.h
 const caps={w:W,d:D,h:H,x:W,z:D,y:H,rot:180,sight:D,sightWidth:W,buffer:5,gap:6,pitch:2,step:3}
 const cap=k.startsWith('venue.')?(field==='h'?15:60):caps[field]??max
 const low=Math.min(val,k==='item.rot'?-180:min<0?0:min)
 const high=Math.max(val,cap,low+step)
 return `<div class="parameter"><div class="row"><label for="n-${k}">${title}</label>${entry.replace('type="number"',`type="number" id="n-${k}"`)}</div><input aria-label="${title}滑桿" data-k="${k}" type="range" min="${low}" max="${high}" value="${val}" step="${low%step===0?step:.001}"></div>`
}

const range=(title,k,val,min,max,step)=>`<label><span class="row">${title}<small>${fmt(val)}</small></span><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`
const toggle=(t,k,v)=>`<label class="row">${t}<input type="checkbox" data-k="${k}" ${v?'checked':''}></label>`
const names={items:'素材',survey:'場勘',seating:'排座',photo:'場景',layers:'圖層',props:'屬性'}
const grid=body=>`<div class="grid">${body}</div>`
const dims=(o,k)=>`<div class="grid ${o.type==='column'?'':'three'}">${number(o.type==='column'?'直徑':'寬',k+'w',o.w,k==='venue.' ? .1 : .001)}${o.type==='column'?'':number('深',k+'d',o.d,k==='venue.' ? .1 : .001)}${number('高',k+'h',o.h,k==='venue.' ? .1 : .001)}</div>`
const tiles=types=>grid(types.map(t=>`<button class="tile" data-add="${t}">${tilePic(t,fixedTypes.includes(t))}${catalog[t][0]}</button>`).join(''))
const layer=o=>`<button data-id="${o.id}" class="listitem ${o.id===selected?'active':''}"><i style="background:${o.color}"></i>${esc(o.name)}<small>${problem.has(o.id)?icon('warn',15):''} ${o.fixed&&!survey||o.locked?icon('lock',14):''}</small></button>`
function alerts(list,limit=60){
 return list.slice(0,limit).map(a=>`<button class="listitem issue" data-alert="${issues.indexOf(a)}">${icon('warn',16)}${esc(a.message)}</button>`).join('')+(list.length>limit?`<p>另有 ${list.length-limit} 項，請見施工清單。</p>`:'')
}
const surveyControl=()=>act('survey',survey?'完成場勘並鎖定':'編輯場地與固定設施','wide primary',survey?'lock':'unlock')
function palette(){
 if(tab==='props')return inspector()
 if(tab==='survey')return `<div class="row"><h2>場地勘查</h2><span class="chip">${survey?'編輯中':'已鎖定'}</span></div>
 <p>先按實測尺寸定位。完成後，佈置時無法移動固定設施。</p>${surveyControl()}<hr><h3>室內淨尺寸（m）</h3>
 <fieldset ${survey?'':'disabled'}>${dims(s.venue,'venue.')}</fieldset>
 ${survey?`<h3>新增固定設施</h3>${tiles(fixedTypes)}`:''}
 <h3>現場設施 · ${s.items.filter(o=>o.fixed).length}</h3>${s.items.filter(o=>o.fixed).map(layer).join('')||'<p>場地尚未加入設施</p>'}
 <hr>${act('template','另存場地範本','ghost wide','save')}<p>只保留空間尺寸與固定設施，不含現場照、活動物件及單價。</p>`
 if(survey)return `<h2>正在場勘</h2><p>先完成設施定位，即可回到活動佈置。</p>${surveyControl()}<br><br>${act('returnSurvey','回到場勘','ghost wide')}`
 if(tab==='items')return library()+act('import','匯入圖稿或模型','ghost wide','add')+'<p>PNG、JPG、WebP、SVG、GLB、glTF</p>'
 if(tab==='layers')return `<h2>圖層 · ${s.items.length}</h2><p>點選物件即可調整數值。鎖頭代表已鎖定。</p><input placeholder="搜尋名稱" type="search" id="filter" aria-label="搜尋圖層"><div id="layerlist">${s.items.map(layer).join('')}</div>`
 if(tab==='seating'){
 const l=s.layout
 return `<h2>自動排座</h2><p>拖曳時試排，點「套用」才會更新場地。長度以公尺計。</p>
 ${grid(number('排數','layout.rows',l.rows,0,30,1)+number('每排（偶數）','layout.n',l.n,2,40,2)+number('走道寬度','layout.gap',l.gap,0)+number('前後排距','layout.step',l.step,.5)+number('中心 X','layout.x',l.x)+number('首排 Z','layout.z',l.z)+number('座位間距','layout.pitch',l.pitch,.49))}
 <div class="column">${toggle('前排長桌','layout.tables',l.tables)}
 ${toggle('避開場地限制','layout.avoid',l.avoid)}</div>
 ${grid(number('座椅單價','layout.chairPrice',l.chairPrice,0,1e8)+number('長桌單價','layout.tablePrice',l.tablePrice,0,1e8))}
 ${act('seats',`套用 ${l.rows*l.n} 席配置`,'primary wide')}
 <p>啟用避讓會略過越界或碰到固定設施、保留區的桌椅。只替換上次自動生成且未鎖定的桌椅。移動、改價後要保留的個別座椅，請先鎖定。</p>`
 }
 const p=s.photo
 return `<h2>場景與光影</h2><div class="column"><p>在 3D 畫面拖曳空白處旋轉，雙指或滑鼠滾輪縮放。</p>
 ${range('主燈強度','light',s.light,0,2.5,.05)}
 ${range('光源方向（°）','sunAngle',s.sunAngle,-180,180,1)}
 ${range('光源仰角（°）','sunHeight',s.sunHeight,5,90,1)}
 ${range('鏡頭視角（°）','cam.fov',s.cam.fov,15,85,1)}
 ${range('水平位移','cam.panX',s.cam.panX,-s.venue.w,s.venue.w,.1)}
 ${range('縱深位移','cam.panZ',s.cam.panZ,-s.venue.d,s.venue.d,.1)}
 ${toggle('顯示格線','grid',s.grid)}</div><hr>
 <h3>現場照片合成</h3>
 ${p.src?`<img alt="現場照片" src="${esc(s.assets[p.src])}">`:''}
 ${act('photo',p.src?'更換現場照':'加入現場照','ghost wide','photo')}
 <p>手動比對地面與柱位，微調鏡頭與照片的位置。合成照會出現在 3D 輸出中。</p>
 ${p.src?`<div class="column">${range('照片透明度','photo.opacity',p.opacity,0,1,.05)}${range('比例','photo.scale',p.scale,.3,4,.01)}${range('左右','photo.x',p.x,-1,1,.005)}${range('上下','photo.y',p.y,-1,1,.005)}${act('clearPhoto','移除現場照','ghost danger')}</div>`:''}
 <hr><small>繪圖模式　${renderer.engine}</small>`
}
function inspector(){
 const o=sel()
 if(!o){
 const fixtures=s.items.filter(o=>o.fixed),chairs=s.items.filter(o=>o.type==='chair').length
 return `<div class="row"><h2>場地概況</h2><span class="chip">${survey?'場勘中':'佈置中'}</span></div>
 <div style="margin:17px 0"><div class="summary">${s.venue.w} × ${s.venue.d} m</div><small>淨高 ${s.venue.h} m　·　面積 ${round(s.venue.w*s.venue.d)} m²</small></div>
 <div class="column"><div class="row"><small>現場座位</small><h4>${chairs} 席</h4></div>
 <div class="row"><small>佈置物件</small><h4>${bill.count} 件</h4></div>
 <div class="row"><small>固定設施與保留區</small><h4>${fixtures.length} 項</h4></div>
 ${act('returnSurvey','查看場地限制','wide ghost','survey')}</div><hr>
 <div class="row"><h3>位置檢查</h3><button class="link" data-do="issues">詳細結果</button></div>
 ${issues.length?alerts(issues,3):'<div class="info">目前未偵測到重疊或越界。</div>'}
 <p>檢查依輸入尺寸推估，消防指示燈僅檢查同高範圍。現場仍須確認視線與通道。</p>
 <hr><h3>操作方式</h3><p>點選物件可改尺寸、套圖與設定單價。拖曳物件移動，拖曳空白處調整鏡頭。</p>
 <div class="column">${toggle('吸附 5 cm 格點','snap',snap)}${toggle('顯示格線','grid',s.grid)}</div>
 <hr><a href="./v1.html" target="_blank" rel="noopener" class="sub">開啟原版 V1</a>`
 }
 const m=canEdit(o),a=issues.filter(v=>v.ids.includes(o.id))
 const art=o.type==='box'?(o.faces?.[face]||(face===4&&o.art)):o.art
 const artAllowed=!o.fixed&&!['plant','truss','spotlight','steps','model'].includes(o.type)
 return `<div class="row"><h2>${catalog[o.type][0]}</h2><button data-do="deselect" aria-label="取消選取">${icon('close')}</button></div>
 ${o.fixed?`<div class="info">${icon('lock',15)} 場地設施，不列入估價。${survey?'場勘中可編輯。':'已鎖定位置與尺寸。'}</div>${surveyControl()}`:survey?`<p>場勘期間，佈置物件已鎖定。</p>${surveyControl()}`:`<div class="grid">${act('toggleLock',o.locked?'解鎖':'鎖定','ghost',o.locked?'unlock':'lock')}${act('copy','複製','ghost','copy')}</div>`}
 ${a.length?alerts(a,2):''}
 <fieldset ${m?'':'disabled'}><label style="margin-top:11px">物件名稱<input maxlength="80" value="${esc(o.name)}" data-k="item.name"></label>
 <hr><h3>尺寸（m）</h3>${dims(o,'item.')}
 <h3>定位（m）</h3><small>左後角為原點，X 向右，Z 向前。以物件底面中央定位。</small>
 ${grid(number('左右 X','item.x',o.x,-500)+number('前後 Z','item.z',o.z,-500)+number('離地高','item.y',o.y)+number('旋轉角度 °','item.rot',o.rot,-360,360,1))}
 ${m?grid(act('rotate','轉 90°','ghost','rotate')+act('align','對齊排列')):''}
 ${o.fixed?number('額外水平留空（m）','item.buffer',o.buffer):''}
 ${o.type==='exitLight'?`${grid(number('視域長度','item.sight',o.sight)+number('視域寬度','item.sightWidth',o.sightWidth,.01))}<p>沿燈面前方檢查同高矩形，0° 朝 +Z，90° 朝 +X。設為 0 m 長度即停用。請依現場調整。</p>`:''}
 ${!o.fixed?`<hr>${number('單價（新台幣）','item.price',o.price,0,1e8)}
 ${o.type!=='model'?grid(`<label>顏色<input type="color" value="${o.color}" data-k="item.color"></label><label>材質<select data-k="item.material">${['matte','metal','gloss','fabric'].map((v,i)=>`<option value="${v}" ${o.material===v?'selected':''}>${['霧面','金屬','亮面','布料'][i]}</option>`).join('')}</select></label>`):''}
 ${artAllowed?`<hr><h3>設計稿</h3>${o.type==='box'?`<select data-k="face" aria-label="貼圖面">${['右面','左面','頂面','底面','正面','背面'].map((t,i)=>`<option value="${i}" ${face===i?'selected':''}>${t}</option>`).join('')}</select>`:''}
 ${art?`<img alt="設計稿" src="${esc(s.assets[art])}">`:''}
 <div class="column" style="margin-top:8px">${act('art',art?'更換設計稿':'套用設計稿','ghost wide','photo')}${art?act('removeArt','移除貼圖','ghost wide'):''}</div>`:''}`:''}
 <hr><label>施工備註<textarea rows="2" data-k="item.note" maxlength="240">${esc(o.note)}</textarea></label></fieldset>
 ${m?act('delete','刪除物件','danger wide','trash'):''}`
}



function redraw(){
 if(exporting)return
 const scene=trial??s, warnings=trial?new Set(check(trial).flatMap(i=>i.ids)):problem
 if(mode==='plan'){renderer.pause?.();surface=drawPlan(cv,scene,selected,warnings,false,planCam)}
 else {surface=renderer;renderer.draw(scene,s.cam,selected,warnings,false,!!liveBefore)}
}
function schedule(){if(raf)return;raf=requestAnimationFrame(()=>{raf=null;redraw()})}
function size(){
 if(exporting)return
 const dpr=Math.min(devicePixelRatio||1,renderer.engine==='CPU'?1.4:2,2100/Math.max(cv.clientWidth,cv.clientHeight))
 cv.width=Math.max(1,Math.round(cv.clientWidth*dpr));cv.height=Math.max(1,Math.round(cv.clientHeight*dpr));redraw()
}
const camera=()=>mode==='plan'?planCam:s.cam
function buttons(){
 $('workspace').classList.toggle('plan',mode==='plan')
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length
 $('home').textContent=Math.round(camera().zoom*100)+'%'
 all('[data-view]').forEach(b=>b.classList.toggle('active',mode===b.dataset.view))
 $('alerts').classList.toggle('warn',!!issues.length)
 $('alerts').innerHTML=issues.length?icon('warn')+issues.length+' 項待確認':icon('check')+'未見衝突'
 $('hint').textContent=survey?'場勘中 · 可移動固定設施':sel()&&problem.has(selected)?issues.find(i=>i.ids.includes(selected)).message:''
 $('save').classList.toggle('active',changed)
}
function audit(){
 issues=check(s);problem=new Set(issues.flatMap(a=>a.ids));bill=summarize(s)
 $('counts').textContent=s.items.filter(o=>o.type==='chair').length+' 席 · '+bill.count+' 件'
 $('venue').textContent=s.venue.w+' × '+s.venue.d+' m'
 $('budget').textContent=money(bill.total)
 $('lock').className=survey?'survey':''
 $('lock').innerHTML=survey?icon('unlock',15)+' 場勘編輯中':icon('lock',15)+' 固定設施已鎖定'
}
function refresh(top=false){
 if(selected&&!sel())selected=''
 if(tab==='props'&&!small.matches)tab=survey?'survey':'items'
 audit();buttons()
 $('title').value=s.name
 $('tabs').innerHTML=Object.entries(names).map(([k,t])=>`<button data-tab="${k}" class="${tab===k?'active':''}">${icon(k,19)}${t}</button>`).join('')
 const p=$('palette'),r=$('right'),prev=p.scrollTop,ry=r.scrollTop
 p.innerHTML=palette();r.innerHTML=small.matches?'':inspector()
 p.scrollTop=top?0:prev;r.scrollTop=top?0:ry
 if($('findAsset')){
 $('findAsset').oninput=e=>{search=e.target.value;category=-1;$('group').value='-1';$('matches').innerHTML=suggestions();p.scrollTop=0}
 $('group').onchange=e=>{category=+e.target.value;search='';$('findAsset').value='';$('matches').innerHTML=suggestions();p.scrollTop=0}
 }
 if($('filter'))$('filter').oninput=e=>{$('layerlist').innerHTML=s.items.filter(o=>o.name.includes(e.target.value)).map(layer).join('')}
 redraw()
}
function choose(id){
 selected=id||'';face=4
 if(id&&small.matches)tab='props'
 refresh(true)
}
function locationCheck(o){return o&&!o.fixed&&issues.find(i=>i.ids.includes(o.id)&&i.ids.some(id=>get(id)?.fixed))}
function commit(before,top=false){
 if(before){undo.push(before);if(undo.length>35)undo.shift();redo.length=0;changed=true}
 compact(s);refresh(top)
}
function change(fn,top=false){
 const before=clone(s);fn();commit(before,top)
}
function timeTravel(source,dest){
 if(!source.length)return
 const layoutKey=v=>JSON.stringify([v.venue,v.items.filter(o=>o.fixed)])
 if(layoutKey(s)!==layoutKey(source.at(-1))&&!survey)return toast('這一步會變更已鎖定的場地，請先進入場勘編輯')
 dest.push(clone(s));s=source.pop();changed=true;selected='';refresh()
}
function setView(v){
 mode=v
 if(mode==='plan')planCam={zoom:1,panX:0,panZ:0}
 else s.cam={...baseCam(),...({front:{az:0,tilt:.12,zoom:1.25},side:{az:1.29,tilt:.36,zoom:1.05}}[v]||{})}
 buttons();redraw()
 if(tab==='photo')refresh()
}
function zoom(f){const c=camera();c.zoom=clamp(c.zoom*f,.35,6);buttons();schedule()}
function place(o,x,z){
 const candidates=[]
 for(let i=0;i<=Math.min(20,s.venue.w/.4);i++)for(let j=0;j<=Math.min(20,s.venue.d/.4);j++){
 let X=o.w/2+(s.venue.w-o.w)*i/Math.max(1,Math.floor(Math.min(20,s.venue.w/.4))),Z=o.d/2+(s.venue.d-o.d)*j/Math.max(1,Math.floor(Math.min(20,s.venue.d/.4)))
 candidates.push({x:round(X),z:round(Z),l:Math.hypot(x-X,z-Z)})
 }
 const temp={...s,items:[...s.items,o]}
 let n=0
 for(const q of [{x,z},...candidates.sort((a,b)=>a.l-b.l)]){
  o.x=q.x;o.z=q.z
  if(!check(temp).some(i=>i.ids.includes(o.id)))return
  if(++n>Math.min(220,Math.ceil(22000/(s.items.length+1))))break
 }
 o.x=x;o.z=z
}
function add(type,custom={},asset=null){
 if(fixedTypes.includes(type)!==survey)return toast(survey?'請先完成場勘':'請先進入場勘')
 if(s.items.length>=800)return toast('專案最多容納 800 件物件')
 let o=make(type,round(s.venue.w*.18),round(s.venue.d*.6),custom)
 if(['wall','pillar','column'].includes(type))o.h=s.venue.h
 if(type==='backdrop'&&!o.art){o.art=uid();asset=[o.art,artwork()]}
 place(o,o.x,o.z)
 change(()=>{
 if(asset)s.assets[asset[0]]=asset[1];s.items.push(o);selected=o.id;face=4
 if(small.matches)tab='props'
 },true)
 if(problem.has(o.id))toast('沒有足夠空位，請調整位置或尺寸')
}
function copy(){
 const o=sel();if(!o||survey||o.fixed)return
 const props={...o,faces:[...o.faces],x:round(o.x+o.w+.2),id:uid(),locked:false,generated:false}
 add(o.type,props)
}
function remove(){
 const o=sel();if(!canEdit(o))return
 if(o.fixed&&!confirm('從場勘紀錄移除「'+o.name+'」？'))return
 change(()=>{s.items=s.items.filter(v=>v!==o);selected='';if(tab==='props')tab=survey?'survey':'items'},true)
}
function syncPrices(){
 for(const type of ['chair','table']){
 const prices=new Set(s.items.filter(o=>o.type===type&&o.generated&&!o.locked).map(o=>o.price))
 if(prices.size===1)s.layout[type+'Price']=[...prices][0]
 }
}
function editProp(el,live=false){
 const [section,k]=el.dataset.k.split('.')
 let v=el.type==='checkbox'?el.checked:el.value
 if(['number','range'].includes(el.type)){
  if(v===''||!Number.isFinite(+v))return refresh()
  v=round(clamp(+v,+el.min,+el.max))
  if(k==='rows')v=Math.round(v)
  if(k==='n')v=Math.round(v/2)*2
  if(k==='price'||k?.endsWith('Price'))v=Math.round(v*100)/100
 }
 if(section==='face'){face=+v;return refresh()}
 if(section==='snap'){snap=v;return refresh()}
 const target=section==='item'?sel():k?s[section]:s,field=k||section
 if(section==='item'&&!canEdit(target)||section==='venue'&&!survey)return
 if(!target||!Object.hasOwn(target,field))return
 if(!live&&!liveBefore&&target[field]===v){if(el.type!=='checkbox')el.value=target[field];return}
 let before=liveBefore||clone(s)
 if(field==='name')v=v.trim()||target.name
 target[field]=v
 if(target.type==='column')target.d=target.w
 if(section==='venue'&&k==='w'&&s.layout.x===before.venue.w/2)s.layout.x=round(s.venue.w/2)
 if(section==='venue'&&k==='h')for(const o of s.items)if(['pillar','column','wall'].includes(o.type)&&o.h===before.venue.h)o.h=s.venue.h
 if(k==='price')syncPrices()
 if(live){
 liveBefore=before
 const row=el.closest('.parameter')
 if(row)row.querySelector('input[type=number]').value=fmt(v)
 else el.parentElement.querySelector('small').textContent=fmt(v)
 if(section==='layout'){
 trial=clone(s)
 if(!generate(trial))trial=null
 $('counts').textContent=trial?'試排 '+trial.items.filter(o=>o.type==='chair').length+' 席':'超過 800 件'
 const apply=document.querySelector('[data-do=seats]')
 if(apply)apply.textContent='套用 '+s.layout.rows*s.layout.n+' 席配置'
 }else if(section==='item'||section==='venue'){audit();buttons()}
 schedule();return
 }
 trial=null;liveBefore=null;commit(before)
}
let liveBefore=null
document.querySelector('main').oninput=e=>{if(e.target.type==='range'&&e.target.dataset.k)editProp(e.target,true)}
document.querySelector('main').onchange=e=>{if(e.target.dataset.k)editProp(e.target)}
$('title').onchange=e=>change(()=>{s.name=e.target.value.trim()||s.name})
function align(){
 const o=sel();if(!canEdit(o))return
 const group=s.items.filter(v=>v!==o&&canEdit(v))
 dialog('對齊與等距複製',`<p>選取「${esc(o.name)}」。對齊以底面中心為準，複製不改動原物件。</p>
 ${grid('<label>方向<select id="axis"><option value="x">向右 X</option><option value="z">向前 Z</option></select></label>'+`<label>中心間距（m）<input id="distance" type="number" step=".01" value="${round(o.w+.2)}"></label>`)}
 <label>新增數量<input id="amount" type="number" value="3" min="1" max="50"></label><input aria-label="新增數量滑桿" type="range" min="1" max="50" value="3" id="quantitySlide"><br>
 ${act('array','等距複製','primary wide')}
 <hr><div class="column">${act('center','置於場地水平中央')}
 ${group.length?`<label>對齊參考<select id="peer">${group.map(v=>`<option value="${v.id}">${esc(v.name)}（${v.x}, ${v.z}）</option>`).join('')}</select></label>${grid(act('alignX','對齊 X')+act('alignZ','對齊 Z'))}`:''}</div>`)
 const link=(slide,input)=>{
  slide.oninput=()=>input.value=slide.value
  input.oninput=()=>slide.value=input.value
 }
 link($('quantitySlide'),$('amount'))
 $('distance').insertAdjacentHTML('afterend','<input aria-label="中心間距滑桿" type="range" step=".01" min="-10" max="10" id="spacingSlide">')
 $('spacingSlide').value=$('distance').value;link($('spacingSlide'),$('distance'))
}
function array(){
 const o=sel();if(!canEdit(o))return
 const n=clamp(Math.floor(+$('amount').value),1,50),key=$('axis').value,d=+$('distance').value
 if(!d||Math.abs(d)>500||s.items.length+n>800||Math.abs(o[key]+n*d)>500)return alert('請確認間距與數量，專案最多 800 件')
 modal.close()
 change(()=>{for(let i=1;i<=n;i++)s.items.push({...o,id:uid(),[key]:round(o[key]+i*d),generated:false,faces:[...o.faces]})})
 if(issues.length)toast('配置有待確認項目，請查看位置檢查')
}
function toggleSurvey(){
 survey=!survey;tab=survey?'survey':'items';selected=''
 setView(survey?'plan':'3d');refresh(true);toast(survey?'已進入場勘，請依現況定位':'固定設施已鎖定，佈置模式已開啟')
}
function issueList(){
 dialog('位置檢查',`<p>依場地邊界、物件高度、旋轉外框與自訂留空檢查。保留區及消防燈同高視域用於提示，異形物件以外框估算，須另行現場複核。</p>
 ${issues.length?alerts(issues,150):'<div class="info">依目前輸入條件，未偵測到衝突。</div>'}<hr>${act('toPlan','在平面圖查看','primary wide')}`)
}



function files(accept,handler,multiple=false){
 const el=$('upload');el.accept=accept;el.value='';el.multiple=multiple
 el.onchange=async()=>{const list=Array.from(el.files);if(list.length)try{await handler(list)}catch(e){fail(e)}}
 el.click()
}
function upload(type){
 if((type==='art'&&!canEdit(sel()))||survey)return
 const o=sel(),doc=s,side=face
 files(type==='import'?'.png,.jpg,.jpeg,.webp,.svg,.glb,.gltf,.bin,.bmp':'image/png,image/jpeg,image/webp',async fs=>{
 const {kind,data,w,h,d}=await importAsset(fs)
 if(s!==doc||survey||type==='art'&&(!canEdit(o)||sel()!==o||face!==side))throw Error('選取目標已改變，請重新選擇素材')
 const id=uid()
 if(type==='import'){
 const image=kind==='image',scale=image?Math.min(2.0/h,3/w):Math.min(1,s.venue.w/w,s.venue.h/h,s.venue.d/d)
 const name=(fs.find(f=>/\.(gltf|glb)$/i.test(f.name))||fs[0]).name.replace(/\.[^.]+$/,'').slice(0,78)
 const size=n=>clamp(round(n*scale),.001,500)
 add(image?'cutout':'model',{name,w:size(w),h:size(h),d:image ? .04 : size(d||.03),[image?'art':'model']:id},[id,data])
 }else{
 if(kind!=='image')throw Error('請使用 JPG、PNG 或 WebP 圖片')
 change(()=>{s.assets[id]=data
 if(type==='photo'){s.photo={src:id,x:0,y:0,opacity:1,scale:1};if(mode==='plan')mode='3d'}
 else setArt(o,id)})
 }
 },type==='import')
}
function setArt(o,k){
 if(o.type==='box'){o.faces[face]=k;if(face===4)o.art=''}
 else o.art=k
}
async function saveAs(kind='save'){
 const doc=compact(clone(s)),template=kind==='template'
 if(template){
 const fixed=doc.items.filter(o=>o.fixed)
 Object.assign(doc,blank(doc.name+'｜場地'),{venue:{...s.venue},items:fixed})
 doc.layout.x=doc.venue.w/2;doc.layout.z=round(doc.venue.d*.45)
 }
 if(kind!=='save'){
 const n=prompt(template?'場地範本名稱':'另存專案名稱',template?doc.name:doc.name+' 副本')
 if(!n?.trim())return
 doc.name=n.trim().slice(0,65)
 }
 const target=kind==='save'?project:uid()
 await storeDB('put',target,doc)
 modal.close()
 if(!template){project=target;s.name=doc.name;changed=false;$('title').value=s.name;buttons()}
 toast(template?'場地範本已儲存，可從「專案」開啟':'已儲存到此瀏覽器')
}
function switchProject(doc,id=uid(),isSaved=false){
 if(changed&&!confirm('目前修改尚未儲存，確定切換專案？'))return
 modal.close();renderCache=null;s=doc;project=id;survey=false;selected='';undo.length=0;redo.length=0;tab='items';mode='3d';changed=!isSaved
 refresh(true)
}
function downloadJSON(){
 const data=JSON.stringify(compact(clone(s))),a=document.createElement('a')
 const url=URL.createObjectURL(new Blob([data],{type:'application/json'}))
 a.href=url;a.download=s.name.replace(/[\\/:*?"<>|]/g,'_')+'.event.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function openFile(){
 files('.json,application/json',async ([f])=>{
 if(f.size>180*1024*1024)throw Error('此裝置單檔匯入上限為 180 MB')
 switchProject(await restore(JSON.parse(await f.text()),validateAsset))
 })
}
async function projects(){
 dialog('專案管理',`${grid(act('blank','新建空場地','ghost','add')+act('demo','開啟示範')+act('saveAs','另存專案','ghost','copy')+act('template','另存場地範本','ghost','survey')+act('json','下載專案檔')+act('open','匯入專案檔'))}
 <p>儲存位置為目前裝置的瀏覽器，每案保留最近 10 次手動存檔。換裝置或清除瀏覽資料前，請下載專案檔備份。檔案內含素材及單價。</p><hr><h3>已儲存專案與版本</h3><div id="saved">讀取中…</div>`)
 try{
 let records=await storeDB('list')
 if(!$('saved'))return
 $('saved').innerHTML=records.sort((a,b)=>b.at-a.at).map(o=>`<div class="saved"><div>${esc(o.name)}<br><small>${new Date(o.at).toLocaleString('zh-TW')}</small></div><button class="ghost" data-open="${o.id}">開啟</button></div>`).join('')||'<p>此瀏覽器尚無儲存紀錄。</p>'
 }catch{if($('saved'))$('saved').textContent='瀏覽器儲存空間無法使用，請使用下載與匯入。'}
}
let exporting=false
async function images(planOnly=false,both=false){
 const out={},mobile=small.matches||/iPhone|iPad/.test(navigator.userAgent)
 if(planOnly||both){
 const c=document.createElement('canvas')
 c.width=mobile?2048:3000;c.height=Math.round(c.width*clamp((s.venue.d+2)/(s.venue.w+2),.63,1.25))
 drawPlan(c,s,null,problem,true)
 out.plan=c.toDataURL('image/png')
 c.width=0
 }
 if(planOnly)return out
 exporting=true
 const w=cv.width,h=cv.height,scale=(mobile?2048:3000)/Math.max(w,h)
 try{
 const doc={...s,grid:false}
 renderer.draw(doc,s.cam,null,new Set(),true);await renderer.ready()
 cv.width=Math.round(w*scale);cv.height=Math.round(h*scale)
 renderer.draw(doc,s.cam,null,new Set(),true)
 out.scene=cv.toDataURL('image/png')
 if(out.scene.length<60)throw Error('裝置記憶體不足，請縮小顯示範圍後重試')
 }finally{cv.width=w;cv.height=h;exporting=false;redraw()}
 return out
}
async function output(plan){
 dialog('正在製作圖片','<p>正在整理場地配置…</p>')
 const a=await images(plan)
 if(!modal.open)return
 const data=plan?a.plan:a.scene
 const file=esc(s.name)+(plan?'_配置圖':'_示意圖')+'.png'
 dialog(plan?'平面配置圖':'3D 場地示意圖',`<p>${plan?'全場含固定設施及位置檢查標示。':'使用目前鏡頭，隱藏編輯框、格線與保留區。'}手機也可長按圖片儲存。</p>
 <img alt="場地輸出預覽" src="${data}"><div class="row">${act(plan?'png':'planPNG',plan?'改看 3D':'改看平面圖')}<a class="btn primary" href="${data}" download="${file}">下載 PNG</a></div>`,true)
}
async function quote(){
 dialog('整理估價與提案','<p>產生 3D 示意圖及全場平面圖…</p>')
 const pics=renderCache?.key===renderKey()?{...await images(true),scene:renderCache.data}:await images(false,true)
 if(!modal.open)return
 modal.close()
 const diff=await openBusiness(s,issues.slice(),pics)
 if(diff?.length)change(()=>{for(const {id,price} of diff){let o=get(id);if(o&&!o.fixed)o.price=price}syncPrices()})
}
function generate(scene){
 const l=scene.layout,n=l.rows*l.n+(l.tables&&l.rows?2*Math.ceil(l.n/6):0)
 if(scene.items.filter(o=>!o.generated||o.locked).length+n>800)return null
 seating(scene)
 let skipped=0
 if(l.avoid){
   const fixed=new Set(scene.items.filter(o=>o.fixed).map(o=>o.id))
   const blocked=new Set(check(scene).filter(i=>i.ids.length===1||i.ids.some(id=>fixed.has(id))).flatMap(i=>i.ids))
   scene.items=scene.items.filter(o=>{
    if(o.generated&&!o.locked&&blocked.has(o.id)){skipped++;return false}
    return true
   })
 }
 return {skipped,seats:scene.items.filter(o=>o.type==='chair').length}
}
function batch(){
 if(survey)return
 const before=clone(s), result=generate(s)
 if(!result)return alert('最多 800 件，請減少排數或每排座位')
 selected='';commit(before)
 const {skipped,seats}=result
 toast('目前共 '+seats+' 席'+(skipped?'，已略過 '+skipped+' 件受限桌椅':'')+(issues.length?'，另有 '+issues.length+' 項提醒':''))
}
let activeRender,renderCache=null
function renderMenu(){
 if(mode==='plan')mode='3d'
 buttons();redraw()
 dialog('3D 光線追蹤',`<p>以目前 3D 視角計算遮蔽、投影和材質反射。解析度越高，需要的時間和記憶體越多。</p>
 <div class="column"><label>輸出尺寸<select id="res"><option value="900">試算 · 長邊 900 px</option><option value="1400" selected>標準 · 長邊 1400 px</option><option value="2400">精細 · 長邊 2400 px</option></select></label>
 ${act('rayStart','開始渲染','primary wide')}</div>`)
}
async function rayStart(){
 if(activeRender)return
 const n=+$('res').value,canvas=document.createElement('canvas'),ratio=n/Math.max(cv.width,cv.height)
 canvas.width=Math.max(1,Math.round(cv.width*ratio));canvas.height=Math.max(1,Math.round(cv.height*ratio))
 const ctrl=new AbortController()
 activeRender=ctrl;exporting=true
 dialog('光線追蹤運算中',`<p id="progressText">準備場景與貼圖…</p><progress class="wide" max="1" id="rayProgress"></progress><p>請保持此頁開啟。關閉視窗可取消。</p>`)
 const abort=()=>ctrl.abort()
 modal.addEventListener('close',abort)
 try{
 await renderer.rayImage(s,s.cam,canvas,p=>{
 if(!ctrl.signal.aborted&&$('rayProgress')){
 $('rayProgress').value=p;$('progressText').textContent=`計算中　${Math.round(100*p)}%`
 }
 },ctrl.signal)
 if(!modal.open||ctrl.signal.aborted)return
 const data=canvas.toDataURL()
 if(data.length<100)throw Error('影像過大，請選用較低的輸出尺寸')
 renderCache={data,key:renderKey()}
 dialog('光線追蹤完成',`<p>${canvas.width} × ${canvas.height} px　·　提案將使用此圖，修改場景或鏡頭後請重新渲染。</p><img src="${data}" alt="光線追蹤成圖"><div class="row">${act('render','調整畫質')}<a class="btn primary" download="${esc(s.name)}_渲染.png" href="${data}">下載 PNG</a></div>`,true)
 }catch(e){if(!ctrl.signal.aborted)throw e}
 finally{
 modal.removeEventListener('close',abort);canvas.width=0;exporting=false;activeRender=null;size()
 }
}
function renderKey(){return JSON.stringify({...s,assets:Object.keys(s.assets),items:s.items.map(({price,note,locked,...o})=>o),layout:null,name:null,grid:null})}

const actions={render:renderMenu,rayStart,
 seats:batch,copy,align,array,delete:remove,issues:issueList,survey:toggleSurvey,
 toPlan(){modal.close();setView('plan')},
 returnSurvey(){tab='survey';refresh(true)},
 deselect(){choose('')},
 template:()=>saveAs('template'),saveAs:()=>saveAs('copy'),json:downloadJSON,open:openFile,
 blank:()=>switchProject(blank('未命名場地')),demo:()=>switchProject(demo()),
 png:()=>output(false),planPNG:()=>output(true),art:()=>upload('art'),photo:()=>upload('photo'),import:()=>upload('import'),
 clearPhoto(){change(()=>{s.photo.src=''})},
 removeArt(){if(canEdit(sel()))change(()=>setArt(sel(),''))},
 toggleLock(){const o=sel();if(o&&!o.fixed&&!survey)change(()=>{o.locked=!o.locked})},
 rotate(){if(canEdit(sel()))change(()=>{sel().rot=(sel().rot+90)%360})},
 center(){if(canEdit(sel())){modal.close();change(()=>{sel().x=s.venue.w/2})}},
 alignX(){matchAxis('x')},alignZ(){matchAxis('z')}
}
function matchAxis(k){const peer=get($('peer').value);modal.close();if(peer&&canEdit(sel()))change(()=>{sel()[k]=peer[k]})}
const topButtons={
 save:()=>saveAs(),projects,quote,budget:quote,undo:()=>timeTravel(undo,redo),redo:()=>timeTravel(redo,undo),
 export:()=>dialog('匯出成果',`<div class="column">${act('render','3D 光線追蹤','primary wide','photo')}${act('png','3D 示意圖 PNG','ghost wide','photo')}${act('planPNG','平面配置圖 PNG','ghost wide','survey')}${act('proposal','估價、施工清單與提案','ghost wide','quote')}${act('json','可編輯專案檔（含單價）','ghost wide','file')}</div><p>分享給客戶前，請先確認照片、成本及場地資訊。</p>`),
 alerts:issueList,minus:()=>zoom(1/1.18),plus:()=>zoom(1.18),home:()=>setView(mode),
 expand(){document.body.classList.toggle('max');$('expand').title=document.body.classList.contains('max')?'回到編輯':'展開畫面';$('expand').setAttribute('aria-label',$('expand').title)}
}
actions.proposal=quote
for(const [id,fn] of Object.entries(topButtons))$(id).onclick=()=>Promise.resolve().then(fn).catch(e=>{modal.close();fail(e)})
document.addEventListener('click',async e=>{
 const btn=e.target.closest('button')
 if(!btn||btn.closest("#eventQuote"))return
 const d=btn.dataset
 try{
 if(d.view)setView(d.view)
 else if(d.tab){tab=d.tab;if(tab==='photo'&&mode==='plan')mode='3d';refresh(true)}
 else if(d.add)add(d.add)
 else if(d.open){
 const r=await storeDB('get',d.open)
 switchProject(await restore(r.s,validateAsset),r.project,true)
 }
 else if(d.id)choose(d.id)
 else if(d.alert!=null){
 const ids=issues[+d.alert].ids
 modal.close();setView('plan');choose(ids.find(i=>!get(i)?.fixed)||ids[0])
 }
 else if(d.do)await actions[d.do]()
 }catch(e){modal.close();fail(e)}
})



// Canvas gestures use the same projection as the render and plan modules.
const points=new Map()
let drag=null
function point(e){
 const r=cv.getBoundingClientRect()
 return {x:(e.clientX-r.left)*cv.width/r.width,y:(e.clientY-r.top)*cv.height/r.height}
}
function dist(){const [a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y)||1}
function finishDrag(cancel=false){
 if(!drag)return
 const {item,moved,before,id}=drag;drag=null
 if(cancel){if(before)s=before;refresh();return}
 if(!moved){choose(id);return}
 if(item){
 audit()
 const hit=locationCheck(item)
 if(hit){
 s=before;toast('已退回原位。'+hit.message);refresh()
 }else commit(before,true)
 }else if(tab==='photo')refresh()
}
cv.onpointerdown=e=>{
 if(exporting)return
 cv.setPointerCapture(e.pointerId)
 const p=point(e);points.set(e.pointerId,p)
 if(points.size>1){finishDrag(true);return}
 const id=surface.pick(p.x,p.y),o=get(id),item=canEdit(o)&&!e.shiftKey?o:null
 const y=item?.y||0
 drag={id,item,p,y,base:surface.ground(p.x,p.y,y),x:item?.x,z:item?.z,view:{...camera()},before:item?clone(s):null,moved:false,pan:e.shiftKey||mode==='plan'}
}
cv.onpointermove=e=>{
 if(!points.has(e.pointerId)||exporting)return
 const prev=points.size===2?dist():0,p=point(e);points.set(e.pointerId,p)
 if(prev)return zoom(dist()/prev)
 if(!drag||points.size!==1)return
 const {view,item,base,y}=drag,dx=(p.x-drag.p.x)*cv.clientWidth/cv.width,dy=(p.y-drag.p.y)*cv.clientHeight/cv.height
 if(!drag.moved&&Math.hypot(dx,dy)<5)return
 drag.moved=true
 let c=camera()
 if(item&&base){
 const q=surface.ground(p.x,p.y,y)
 if(!q)return
 const step=n=>clamp(snap?round(Math.round(n*20)/20):round(n),-500,500)
 item.x=step(drag.x+q.x-base.x);item.z=step(drag.z+q.z-base.z)
 selected=item.id
 if(small.matches)tab='props'
 audit();buttons()
 }else if(drag.pan){
 const a=surface.ground(drag.p.x,drag.p.y),b=surface.ground(p.x,p.y)
 if(a&&b){c.panX=clamp(view.panX+a.x-b.x,-s.venue.w,s.venue.w);c.panZ=clamp(view.panZ+a.z-b.z,-s.venue.d,s.venue.d)}
 }else{
 c.az=(view.az-dx*.009)%(2*Math.PI);c.tilt=clamp(view.tilt+dy*.008,.03,1.56);mode='3d';buttons()
 }
 schedule()
}
cv.onpointerup=e=>{points.delete(e.pointerId);if(!points.size)finishDrag()}
cv.onpointercancel=e=>{points.delete(e.pointerId);finishDrag(true)}
cv.onlostpointercapture=e=>{if(points.has(e.pointerId)){points.delete(e.pointerId);finishDrag(true)}}
cv.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-250,250)*.0015))}
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.target.matches('input,textarea,select')||drag)return
 let cmd=e.ctrlKey||e.metaKey
 if(cmd&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
 if(cmd&&e.key.toLowerCase()==='s'){e.preventDefault();$('save').click()}
 if(cmd&&e.key.toLowerCase()==='d'){e.preventDefault();copy()}
 if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove()}
 if(e.key==='Escape'){document.body.classList.remove('max');choose('')}
})
small.onchange=()=>refresh()
window.onbeforeunload=e=>{if(changed){e.preventDefault();e.returnValue=''}}
applyIcons();refresh();size();$('loading').hidden=true
new ResizeObserver(size).observe(cv)
