// 報價、施工清單與提案共用一份場地資料。固定設施只列入現勘與提醒。
import {fixedTypes} from './project.js'
const lockedTypes = new Set(fixedTypes)
const fixed = o => o.fixed || lockedTypes.has(o.type)
const money = n => Math.max(0, Math.round((+n || 0) * 100) / 100)
const fmt = n => n.toLocaleString('zh-TW', {maximumFractionDigits:2})
const esc = v => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;')
const dims = o => [o.w,o.d,o.h].map(n=>+Number(n).toFixed(3)).join(' × ')
const pos = o => [o.x,o.z,o.y].map(n=>+Number(n??0).toFixed(3)).join(' / ')
const material = o => ({matte:'霧面',gloss:'亮面',metal:'金屬',fabric:'布面'})[o.material] || ''
const now = () => new Date().toLocaleDateString('zh-TW',{timeZone:'Asia/Taipei'})
const code = (prefix,i) => prefix+String(i+1).padStart(2,'0')
function rollup(rows) {
  let cents=0
  for(const r of rows) {
    const amount = Math.round(r.price*100)*r.qty
    r.subtotal=amount/100
    cents+=amount
  }
  return cents/100
}
export function summarize(s) {
  const groups=new Map(), assets=new Map()
  let count=0
  for(const o of s.items) {
    if(fixed(o)) continue
    count++
    const price=money(o.price)
    const faces = o.faces?.some(Boolean) ? Array.from({length:6},(_,i)=>o.faces[i] || '') : null
    const key=JSON.stringify([o.type,o.name,o.w,o.d,o.h,o.material,o.color,o.art||'',faces,o.model||'',price])
    if(!groups.has(key)){
      const art=o.model || o.art || o.faces?.find(Boolean)
      if(art&&!assets.has(art)) assets.set(art,assets.size+1)
      const spec=[material(o),o.color,art?'稿件 '+assets.get(art):''].filter(Boolean).join(' · ')
      groups.set(key,{ref:code('A',groups.size),name:o.name || '未命名',size:dims(o),spec,price,qty:0,ids:[]})
    }
    const row=groups.get(key)
    row.ids.push(o.id)
    row.qty++
  }
  const rows=[...groups.values()]
  return {rows,count,total:rollup(rows)}
}
function details(s,issues,rows) {
  const refs=new Map(),fixtures=[],tasks=[]
  for(const r of rows) r.ids.forEach((id,i)=>refs.set(id,r.ref+(r.qty>1?'-'+String(i+1).padStart(2,'0'):'')))
  for(const o of s.items) {
    if(fixed(o)) refs.set(o.id,code('F',fixtures.length))
    const data=[refs.get(o.id),o.name,dims(o),pos(o),(o.rot||0)+'°']
    if(fixed(o)) {
      const view=o.type==='exitLight' && o.sight > 0 ? '前方視線 '+o.sight+' m，寬 '+(o.sightWidth||o.w)+' m' : ''
      fixtures.push([...data,(o.buffer||0)+' m',[view,o.note].filter(Boolean).join('。')])
    }
    else tasks.push([...data,material(o),o.note||'','□'])
  }
  const conflicts=issues.map(i=>[i.level==='error'?'衝突':'提醒',(i.ids||[]).map(id=>refs.get(id)).filter(Boolean).join('、'),i.message])
  return {tasks,fixtures,conflicts}
}

// OOXML uses inline strings, so names and notes are never interpreted as spreadsheet formulas.
const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const col=n=>String.fromCharCode(65+n)
function sheet(widths,lines,repeat=3){
  let merge=''
  const data=lines.map(({values,style=0,height=28,wide=false},i)=>{
    const n=i+1
    if(wide)merge+='<mergeCell ref="A'+n+':'+col(widths.length-1)+n+'"/>'
    return '<row r="'+n+'" ht="'+height+'" customHeight="1">'+values.map((v,j)=>{
      const head='<c r="'+col(j)+n+'" s="'+(Array.isArray(style)?style[j]??0:style)+'"'
      if(typeof v==='number')return head+'><v>'+v+'</v></c>'
      if(v && typeof v==='object' && v.formula)return head+'><f>'+v.formula+'</f><v>'+v.value+'</v></c>'
      return head+' t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>'
    }).join('')+'</row>'
  }).join('')
  return xml+'<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="'+repeat+'" topLeftCell="A'+(repeat+1)+'" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+
    widths.map((v,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+v+'" customWidth="1"/>').join('')+
    '</cols><sheetData>'+data+'</sheetData>'+(merge?'<mergeCells>'+merge+'</mergeCells>':'')+
    '<pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" scale="75"/></worksheet>'
}
function styles(){
  const palette=['096959','E1F2ED','F5F7F7','FFF2E9']
  const fonts=[['23323A',11],['FFFFFF',15],['096959',11],['A54324',11]]
  const xfs=[[0,0],[1,2],[2,3],[0,4],[0,0,4],[2,3,4],[3,5],[3,5,4]]
  return xml+'<styleSheet xmlns="'+ns+'"><fonts count="4">'+
    fonts.map(([color,size],i)=>'<font>'+(i?'<b/>':'')+'<sz val="'+size+'"/><color rgb="FF'+color+'"/><name val="Microsoft JhengHei"/></font>').join('')+
    '</fonts><fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+
    palette.map(c=>'<fill><patternFill patternType="solid"><fgColor rgb="FF'+c+'"/><bgColor indexed="64"/></patternFill></fill>').join('')+
    '</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="'+xfs.length+'">'+
    xfs.map(([font,fill,num=0])=>'<xf numFmtId="'+num+'" fontId="'+font+'" fillId="'+fill+'" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1" applyNumberFormat="1"><alignment wrapText="1" vertical="center"/></xf>').join('')+
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'
}
function packageSheets(sheets){
  const packageRel='http://schemas.openxmlformats.org/package/2006/relationships'
  const links=items=>xml+'<Relationships xmlns="'+packageRel+'">'+items.map(([type,path],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+type+'" Target="'+path+'"/>').join('')+'</Relationships>'
  const types=[['workbook.xml','sheet.main'],['styles.xml','styles'],...sheets.map((_,i)=>['worksheets/sheet'+(i+1)+'.xml','worksheet'])]
  const files={
    '[Content_Types].xml':xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+types.map(([file,type])=>'<Override PartName="/xl/'+file+'" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+type+'+xml"/>').join('')+'</Types>',
    '_rels/.rels':links([['officeDocument','xl/workbook.xml']]),
    'xl/_rels/workbook.xml.rels':links([...sheets.map((_,i)=>['worksheet','worksheets/sheet'+(i+1)+'.xml']),['styles','styles.xml']]),
    'xl/workbook.xml':xml+'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets>'+sheets.map(([name],i)=>'<sheet name="'+esc(name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>',
    'xl/styles.xml':styles()
  }
  sheets.forEach(([,content],i)=>files['xl/worksheets/sheet'+(i+1)+'.xml']=content)
  return zip(files)
}
function zip(files) {
  const encoder=new TextEncoder(),parts=[],directory=[]
  let offset=0,cdLen=0
  const le=(value,n=4)=>Array.from({length:n},(_,i)=>(value>>>(8*i))&255)
  const u16=n=>le(n,2)
  for(const [file,content] of Object.entries(files)){
    const name=encoder.encode(file),data=encoder.encode(content)
    let crc=-1
    for(const byte of data){
      crc^=byte
      for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
    }
    const meta=[...u16(20),...u16(2048),...u16(0),...u16(0),...u16(33),...le(~crc),...le(data.length),...le(data.length),...u16(name.length),...u16(0)]
    const head=new Uint8Array([...le(0x04034b50),...meta,...name])
    const cd=new Uint8Array([...le(0x02014b50),...u16(20),...meta,...u16(0),...u16(0),...u16(0),...le(0),...le(offset),...name])
    parts.push(head,data);directory.push(cd)
    offset+=head.length+data.length;cdLen+=cd.length
  }
  return new Blob([...parts,...directory,new Uint8Array([...le(0x06054b50),...le(0),...u16(directory.length),...u16(directory.length),...le(cdLen),...le(offset),...u16(0)])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
const headers={
 quote:['編號','品項','寬 × 深 × 高（m）','材質與稿件','數量','單價（元）','小計（元）'],
 tasks:['編號','品項','寬 × 深 × 高（m）','X / Z / 底高（m）','角度','材質','備註','完成'],
 fixtures:['編號','固定設施','寬 × 深 × 高（m）','X / Z / 底高（m）','角度','預留','備註'],
 conflicts:['狀態','相關編號','待確認事項']
}
function estimate(s,rows,lists,withPrices){
  const sheets=[]
  const heading=(title,note,head)=>[
    {values:[s.name+'　/　'+title],style:1,height:34,wide:true},
    {values:[now()+'　　'+note],style:3,wide:true},
    {values:head,style:2}
  ]
  if(withPrices){
    const lines=heading('估價單','新臺幣，未稅。橘色為 0 元項目，請確認是否漏填。固定設施不計價。',headers.quote)
    rows.forEach((r,i)=>lines.push({values:[r.ref,r.name,r.size,r.spec,r.qty,r.price,{formula:'ROUND(E'+(i+4)+'*F'+(i+4)+',2)',value:r.subtotal}],style:[0,0,0,3,0,r.price?4:7,4],height:38}))
    lines.push({values:['','未稅合計','','','','',rows.length?{formula:'SUM(G4:G'+(rows.length+3)+')',value:rollup(rows)}:0],style:[2,2,2,2,2,2,5]})
    sheets.push(['估價單',sheet([11,23,25,30,10,16,17],lines)])
  }
  const {tasks,fixtures,conflicts}=lists
  const lines=heading('施工清單','以場地左後方為原點，X 向右、Z 向前。位置採物件底部中心。請同時檢查固定設施與配置提醒。',headers.tasks)
  tasks.forEach((values,i)=>lines.push({values,style:i%2?3:0,height:Math.max(36,Math.min(400,18*Math.ceil(values[6].length/11)))}))
  sheets.push(['施工清單',sheet([13,19,23,24,10,10,26,9],lines)])
  const field=heading('固定設施','僅供現勘核對，不搬移、不計價。預留距離依專案設定。',headers.fixtures)
  fixtures.forEach((values,i)=>field.push({values,style:i%2?3:0,height:Math.max(36,Math.min(400,18*Math.ceil(values[6].length/14)))}))
  if(!fixtures.length)field.push({values:['尚未登錄固定設施'],wide:true})
  sheets.push(['固定設施',sheet([11,22,24,25,10,11,32],field)])
  const alerts=heading('配置提醒','依專案登錄資料檢查，施作前仍須核對現場。',headers.conflicts)
  conflicts.forEach(values=>alerts.push({values,style:6,height:45}))
  if(!conflicts.length)alerts.push({values:['目前未偵測到衝突'],wide:true})
  sheets.push(['配置提醒',sheet([13,30,86],alerts)])
  return packageSheets(sheets)
}

const presentationCss=`
#eventQuote,#eventPrint{color:#23323a;background:#fff;font:14px/1.55 system-ui,sans-serif}
#eventQuote{width:min(920px,96vw);max-width:96vw;max-height:92dvh;overflow:hidden;border:0;border-radius:16px;padding:0;box-shadow:0 24px 110px #122a3944;margin:auto}
#eventQuote[open]{display:flex;flex-direction:column}
#eventQuote::backdrop{background:#17292f77}
#eventQuote *{box-sizing:border-box}
#eventQuote .qhead,#eventQuote .qfoot,#eventQuote .qstats,#eventQuote .qbar{display:flex;align-items:center;gap:10px;padding:15px 22px;flex-wrap:wrap}
#eventQuote .qhead{justify-content:space-between}
#eventQuote .qhead div{min-width:0;flex:1}
#eventQuote .qhead h2{font-size:20px;line-height:1.4;margin:0;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
#eventQuote .qhead small{font-size:13px;color:#566767}
#eventQuote .qstats{background:#edf6f3;color:#096959;padding-block:12px;justify-content:space-between}
#eventQuote .qstats strong{font-size:22px;font-variant-numeric:tabular-nums}
#eventQuote .qbar{border-bottom:1px solid #e4e8e7;padding-block:8px;gap:4px}
#eventQuote .qmain{padding:0 22px 16px;overflow:auto;min-height:80px;overscroll-behavior:contain;flex:1 1 auto}
#eventQuote .qfoot{border-top:1px solid #dee7e6;gap:6px}
#eventQuote button{display:inline-flex;align-items:center;justify-content:center;font:600 14px/1.45 system-ui;border:1px solid #d2ddda;background:#fff;border-radius:8px;min-height:38px;padding:7px 12px;color:#254441;cursor:pointer;white-space:nowrap;width:auto}
#eventQuote button:hover{background:#edf6f3}
#eventQuote button[data-go=apply]{margin-left:auto;color:white;background:#096959;border-color:#096959}
#eventQuote .qbar button{border:0}
#eventQuote button[aria-pressed=true]{background:#ddefe9;color:#075d50}
#eventQuote p{font-size:13px;color:#526666;margin:12px 0}
#eventQuote .qalert{color:#aa452b}
#eventQuote table,#eventPrint table{width:100%;font-size:14px;text-align:left;border-collapse:collapse;line-height:1.5}
#eventQuote th,#eventQuote td,#eventPrint th,#eventPrint td{padding:10px 8px;border-bottom:1px solid #e0e6e4;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
#eventQuote th,#eventPrint th{background:#f3f6f5;font-weight:600;color:#345350;white-space:nowrap}
#eventQuote th{position:sticky;top:0;z-index:1}
#eventQuote .qbill :is(td,th):not(:first-child){text-align:right;white-space:nowrap}
#eventQuote .qbill small{display:block;color:#60706f;font-size:13px}
#eventQuote input{border-radius:6px;background:#fff;border:1px solid #bacdc8;text-align:right;padding:7px 6px;font:16px system-ui;color:#23323a;width:116px}
#eventQuote input:invalid{border-color:#b34230}
#eventQuote input::-webkit-inner-spin-button{appearance:none}
#eventQuote [hidden]{display:none!important}
#eventQuote .qwide{min-width:680px}
#eventQuote .qwide th{position:static}
#eventQuote h3{font-size:16px;margin:16px 0 8px}
#eventPrint{display:none}
@media(max-width:630px){
 #eventQuote .qhead,#eventQuote .qfoot,#eventQuote .qstats,#eventQuote .qbar,#eventQuote .qmain{padding-inline:12px}
 #eventQuote .qhead,#eventQuote .qfoot{padding-block:10px}
 #eventQuote .qhead h2{font-size:17px}
 #eventQuote .qstats{gap:2px;padding-block:8px}
 #eventQuote .qstats strong{font-size:18px}
 #eventQuote button{padding:7px 8px}
 #eventQuote .qfoot{display:grid;grid-template-columns:1fr 1fr}
 #eventQuote .qfoot button{width:100%}
 #eventQuote input{width:84px}
 #eventQuote .qbill th,#eventQuote .qbill td{padding:9px 4px;font-size:13px}
 #eventQuote .qbill small{font-size:12px}
 #eventQuote .qbill .qspec{display:none}
}
@media print{
 html:has(#eventPrint),body:has(>#eventPrint){display:block!important;background:white!important;height:auto!important;overflow:visible!important;padding:0!important;margin:0!important}
 body:has(>#eventPrint)>*:not(#eventPrint){display:none!important}
 #eventPrint{display:block!important;position:static;width:100%;font-size:11pt}
 #eventPrint h1{font-size:23pt;color:#096959;margin:0 0 6mm}
 #eventPrint h2{font-size:16pt;color:#096959;padding-top:5mm}
 #eventPrint figure{margin:0 0 7mm;break-inside:avoid}
 #eventPrint figcaption{font-size:12pt;font-weight:600;margin:3mm 0}
 #eventPrint img{display:block;max-width:100%;max-height:92mm;margin:auto;object-fit:contain}
 #eventPrint table,#eventPrint td,#eventPrint th{font-size:9pt;padding:5px}
 #eventPrint tr{break-inside:avoid}
 #eventPrint .qbreak{break-before:page}
}
`
function readonlyTable(head,lines,cls=''){
  const row=(values,tag)=>'<tr>'+values.map(v=>'<'+tag+'>'+esc(v)+'</'+tag+'>').join('')+'</tr>'
  return '<table class="'+cls+'"><thead>'+row(head,'th')+'</thead><tbody>'+lines.map(v=>row(v,'td')).join('')+'</tbody></table>'
}
const section=(title,head,lines,empty,cls='')=>'<h3>'+title+'</h3>'+(lines.length?readonlyTable(head,lines,cls):'<p>'+empty+'</p>')
function report(s,rows,lists,images){
  const {fixtures,conflicts}=lists
  const summary=rows.map(r=>[r.ref,r.name,r.size,r.spec,r.qty,fmt(r.price),fmt(r.subtotal)])
  const art=(name,url)=>typeof url==='string' && /^data:image\/(png|jpeg|webp);base64,/i.test(url)?'<figure><figcaption>'+name+'</figcaption><img alt="'+name+'" src="'+esc(url)+'"></figure>':''
  return '<h1>'+esc(s.name)+'</h1>場地配置提案　／　'+now()+'　／　場地 '+dims(s.venue)+' m（寬 × 深 × 高）'+
    art('現場示意',images.scene)+art('平面配置',images.plan)+
    '<h2 class="qbreak">估價明細</h2>'+readonlyTable(headers.quote,summary)+
    '<h3>未稅合計　NT$ '+fmt(rollup(rows))+'</h3>'+
    (rows.some(r=>!r.price)?'<p>本提案包含 0 元項目，請確認各項成本。</p>':'')+
    '<p>固定設施不計價。位置以場地左後方為原點，X 向右、Z 向前，請以現場丈量結果為準。</p>'+
    section('固定設施與預留空間',headers.fixtures,fixtures,'尚未登錄固定設施')+
    section('配置提醒',headers.conflicts,conflicts,'目前未偵測到衝突')
}
function saveBook(blob,name){
  const a=document.createElement('a')
  a.download=name.replace(/[\\/:*?"<>|]/g,'_')+'.xlsx'
  a.href=URL.createObjectURL(blob)
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
export function openBusiness(s,issues=[],images={}){
  const {rows,count}=summarize(s),lists=details(s,issues,rows)
  const original=rows.map(r=>r.price)
  const dialog=document.createElement('dialog')
  dialog.id='eventQuote'
  dialog.setAttribute('aria-labelledby','eventQuoteTitle')
  const prices=rows.map((r,i)=>'<tr><td><b>'+r.ref+'　'+esc(r.name)+'</b><small>'+esc(r.size)+' m</small><small class="qspec">'+esc(r.spec)+'</small></td>'+
     '<td>'+r.qty+'</td><td><input inputmode="decimal" type="number" step="0.01" min="0" max="100000000" required value="'+r.price+'" aria-label="'+esc(r.name)+'單價" data-row="'+i+'"></td><td data-sub="'+i+'"></td></tr>').join('')
  dialog.innerHTML='<style>'+presentationCss+'</style>'+
    '<div class="qhead"><div><small>估價與施工　／　新臺幣</small><h2 id="eventQuoteTitle">'+esc(s.name)+'</h2></div><button data-go="close">關閉</button></div>'+
    '<div class="qstats"><div>未稅合計　<strong></strong></div><span>'+count+' 件計價　·　固定設施 '+lists.fixtures.length+' 項不計價</span></div>'+
    '<div class="qbar"><button data-tab="prices" aria-pressed="true">估價</button><button data-tab="tasks" aria-pressed="false">施工清單</button><button data-tab="check" aria-pressed="false">場地提醒 '+issues.length+'</button></div>'+
    '<div class="qmain"><div data-panel="prices"><p>同規格與單價的物件合併計算。匯出採用畫面上的單價，按「套用單價」才會更新專案。</p>'+
    (rows.length?'<table class="qbill"><thead><tr><th>品項與尺寸</th><th>數量</th><th>單價</th><th>小計</th></tr></thead><tbody>'+prices+'</tbody></table><p class="qalert"></p>':'<p>尚無計價物件。請先在場地加入設備或宣傳品。</p>')+
    '</div><div data-panel="tasks" hidden><p>位置採物件底部中心，以場地左後方為原點。X 向右、Z 向前。施工單不含單價。</p>'+
    section('逐件定位',headers.tasks,lists.tasks,'尚無需安裝的項目','qwide')+'</div>'+
    '<div data-panel="check" hidden><p>預留距離依專案設定，施作前請核對現場。</p>'+
    section('配置提醒',headers.conflicts,lists.conflicts,'目前未偵測到衝突')+
    section('固定設施與預留空間',headers.fixtures,lists.fixtures,'尚未登錄固定設施','qwide')+'</div></div>'+
    '<div class="qfoot"><button data-go="quote">估價 Excel</button><button data-go="install">施工 Excel</button><button data-go="print">列印提案 / PDF</button><button data-go="apply">套用單價</button></div>'
  document.body.append(dialog)
  const $=sel=>dialog.querySelector(sel)
  const inputs=[...dialog.querySelectorAll('input')]
  const refresh=()=>{
    $('.qstats strong').textContent='NT$ '+fmt(rollup(rows))
    rows.forEach((r,i)=>$('[data-sub="'+i+'"]').textContent=fmt(r.subtotal))
    const zero=rows.filter(r=>!r.price).length
    if($('.qalert')) $('.qalert').textContent=zero?zero+' 項單價為 0 元，請確認是否漏填。':''
  }
  const switchTab=name=>{
    dialog.querySelectorAll('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==name)
    dialog.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===name)))
    $('.qmain').scrollTo(0,0)
  }
  dialog.oninput=e=>{
    const el=e.target
    if(el.dataset.row===undefined)return
    rows[+el.dataset.row].price=el.validity.valid?money(el.value):0
    refresh()
  }
  refresh()
  return new Promise(resolve=>{
    let result=null,printArea
    dialog.onclose=()=>{printArea?.remove();dialog.remove();resolve(result)}
    dialog.onclick=async e=>{
      const {tab,go}=e.target.dataset
      if(tab)return switchTab(tab)
      if(!go)return
      if(go==='close')return dialog.close()
      const invalid=inputs.find(el=>!el.validity.valid)
      if(invalid){switchTab('prices');invalid.reportValidity();return}
      if(go==='apply'){
        result=rows.flatMap((r,i)=>original[i]===r.price?[]:r.ids.map(id=>({id,price:r.price})))
        dialog.close()
      }else if(go==='print'){
        printArea?.remove()
        const page=printArea=document.createElement('article')
        page.id='eventPrint'
        page.innerHTML=report(s,rows,lists,images)
        document.body.append(page)
        await Promise.all([...page.querySelectorAll('img')].map(img=>img.decode().catch(()=>{})))
        if(!page.isConnected)return
        window.addEventListener('afterprint',()=>page.remove(),{once:true})
        window.print()
      }else{
        const withPrices=go==='quote'
        saveBook(estimate(s,rows,lists,withPrices),s.name+(withPrices?'_估價與施工':'_施工清單'))
      }
    }
    dialog.showModal()
  })
}
