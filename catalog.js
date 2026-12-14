// Dimensions are illustrative outer bounds [width, depth, height] in metres.
export const extraCatalog = {
  lightbox:['立式燈箱',.85,.35,2,'#1e7681'],
  poster:['海報架',.62,.42,1.52,'#3f8492'],
  floorSticker:['地貼',1.2,.6,.003,'#ed9c46'],
  photoWall:['拍照牆',4,.45,2.4,'#25756b'],
  reception:['報到櫃檯',1.5,.62,1.02,'#185d62'],
  queue:['伸縮圍欄',2.1,.32,.95,'#b24e3f'],
  directory:['樓層索引',.8,.4,1.8,'#21576a'],
  rack:['型錄架',.36,.42,1.44,'#327c84'],
  roundTable:['宴會圓桌',1.6,1.6,.76,'#efe5d9'],
  cocktail:['高腳桌',.68,.68,1.05,'#ad8259'],
  stool:['高腳椅',.46,.46,.78,'#2d6971'],
  sofa:['雙人沙發',1.68,.8,.82,'#818f92'],
  tableCard:['桌牌',.25,.08,.13,'#1c6275'],
  display:['商品展示櫃',1,.5,1.8,'#307579'],
  posterBoard:['學術海報板',1,.5,2.1,'#37678a'],
  kiosk:['互動資訊機',.64,.5,1.66,'#285f67'],
  microphone:['桌上麥克風',.18,.21,.38,'#2e3d47'],
  camera:['攝影機腳架',.9,.9,1.65,'#293c45'],
  console:['音控台',1.48,.75,1.04,'#20343b'],
  tent:['活動帳篷',3,3,3.1,'#177e84'],
  fence:['活動護欄',1.9,.42,1.05,'#8e9fa4'],
  ballast:['配重塊',.38,.38,.23,'#83898a'],
  carpet:['走道地毯',1.6,5,.012,'#b13a39'],
  flowers:['花藝柱',.78,.6,1.52,'#ee886e'],
  launch:['啟動球',.78,.78,1.18,'#16747b']
}

export const extraFixed = {
  hydrant:['消防栓箱',.82,.24,1.28,'#be3d37'],
  windowPanel:['窗戶',1.8,.12,1.45,'#9cc8d3'],
  aircon:['壁掛冷氣',1.06,.25,.32,'#eeefea']
}

export const groups = [
  ['宣傳品',['rollup','banner','flag','poster','lightbox','cutout','floorSticker','photoWall']],
  ['報到與導視',['reception','sign','directory','queue','rack','tableCard']],
  ['舞台與記者會',['stage','backdrop','steps','podium','launch','microphone']],
  ['桌椅與接待',['chair','table','roundTable','cocktail','stool','sofa']],
  ['展場與學術會議',['booth','posterBoard','display','kiosk','box']],
  ['影音設備',['speaker','screen','camera','console']],
  ['燈光與結構',['truss','spotlight','arch']],
  ['戶外活動',['tent','fence','ballast']],
  ['花藝與布置',['plant','flowers','carpet']]
]

export const extraPics = {
  lightbox:'M16 7h23v31H16zM39 7l4 3v28h-4M19 10h17v25H19zM13 38h32v3H13zM22 25l8-10-3 7h6l-9 10 3-7z',
  poster:'M16 5h26v27H16zM19 23l7-9 5 5 3-4 5 8M20 27h13M29 32v8M18 40h22',
  floorSticker:'M5 29l18-16 30 5-18 16zM18 26l15-7-2 3 10 2-4 4-11-2-1 3z',
  photoWall:'M4 9h50v25H4zM9 34v6m-5 0h10m35-6v6m-5 0h10M11 16h6m8 0h6m8 0h6m-28 6h6m8 0h6M11 28h6m8 0h6m8 0h6',
  reception:'M8 16h38v23H8zM8 16l6-5h38l-6 5M52 11v22l-6 6M8 20h38M15 28h24m-20 4h16',
  queue:'M8 9h5v29H8zM45 9h5v29h-5zM13 12h32v5H13zM4 38h13v2H4zM41 38h13v2H41z',
  directory:'M17 6h24v34H17zM17 14h24M21 19h13l-3-2m3 2-3 2M21 26h15m-12-2-3 2 3 2m-3 5h13l-3-2m3 2-3 2',
  rack:'M21 6h16v33H21zM16 12h18l3 6H19zM16 22h18l3 6H19zM16 32h18l3 6H19zM17 40h24',
  roundTable:'M7 16c0-9 44-9 44 0v20c-4 6-40 6-44 0zM7 16c0 9 44 9 44 0M15 21v18m14-16v17m14-19v18',
  cocktail:'M11 11c0-7 36-7 36 0s-36 7-36 0zM27 16h4v19H27zM18 37c0-4 22-4 22 0s-22 4-22 0z',
  stool:'M19 12c0-7 20-7 20 0v4c0 7-20 7-20 0zM19 12c0 7 20 7 20 0M22 18l-4 22m17-22 4 22M20 31h17M29 22v15',
  sofa:'M8 25V15q0-4 5-4h32q5 0 5 4v10M29 11v14M5 22h7v8h34v-8h7v15H5zM12 25h34M10 37v4m38-4v4',
  tableCard:'M8 15h37l6 18H14zM8 15L4 33h10M18 22h17m-16 5h21',
  display:'M14 5h30v35H14zM14 14h30M14 23h30M14 32h30M19 23v-5h6v5m6 9v-5h7v5',
  posterBoard:'M16 4h26v31H16zM18 35v5m22-5v5M20 8h18M20 12h8v8h-8zM32 13h6m-6 5h6M20 24h18m-18 5h11',
  kiosk:'M19 5h20v33H19zM22 8h14v17H22zM26 30h6M16 38h26v3H16z',
  microphone:'M20 35h18l5 5H15zM28 35V20l8-6M30 13l11-8 4 5-11 8zM39 7l4 5',
  camera:'M17 6h21v13H17zM38 11l9-4v11l-9-4M22 6V3h9v3M28 19v21m0-19-13 19m13-19 13 19',
  console:'M8 13h42l4 22H4zM4 35v4h50v-4M13 18v12m8-12v12m8-12v12m8-12v12m8-12v12M10 23h6m2 4h6m2-6h6m2 5h6m2-3h6',
  tent:'M4 17L29 4l25 13v6H4zM4 17h50M6 23v17m46-17v17M14 23v11m30-11v11',
  fence:'M7 12h44v22H7zM13 12v22m8-22v22m8-22v22m8-22v22m8-22v22M9 34v6m-4 0h8m36-6v6m-4 0h8',
  ballast:'M11 19h29v19H11zM40 19l8-6v19l-8 6M11 19l8-6h29M24 16V8h9v8',
  carpet:'M5 37l23-27h25L30 37zM10 37l23-27M25 37l23-27',
  flowers:'M22 21h14l-2 19H24zM21 24a6 6 0 1 1-3-11 7 7 0 0 1 13-3 6 6 0 0 1 10 6 5 5 0 0 1-5 8zM23 15q6-9 10 2-5 8-10-2z',
  launch:'M20 22h18v18H20zM39 14a10 10 0 1 1-20 0 10 10 0 1 1 20 0M24 13q1-5 6-5M17 40h24',
  hydrant:'M15 4h28v36H15zM15 14h28M23 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0M36 26a7 7 0 1 1-14 0 7 7 0 1 1 14 0M25 27q3-9 7 0l2 8',
  windowPanel:'M7 8h44v30H7zM10 11h38v24H10zM29 11v24M15 25l6-7m-3 12 6-7m10 2 6-7',
  aircon:'M6 11h46v18H6zM10 24h38v5H10zM42 16h5M16 32q4 5-2 8m15-8q4 5-2 8m15-8q4 5-2 8'
}

// Local axes are centered in X/Z. The floor is Y=0. Use the shared geometry cache.
let roof
export function buildExtra(o,part,metal,materials){
 const {type,color:base,art,w,d,h}=o
 const {cyl,ball}=materials
 const ink='#243742',silver='#b1bdc2',ivory='#f9f7f1',dark='#435460',oak='#bf966d'
 const sides=[-1,1]
 const drum=(x,y,z,a,b,c,col=base)=>part(x,y,z,a,b,c,col,null,cyl)
 const orb=(x,y,z,a,b,c,col=base)=>part(x,y,z,a,b,c,col,null,ball)
 const front=(x,y,z,a,b,c,col=base)=>part(x,y,z,a,b,c,col,art)
 const top=(x,y,z,a,b,c,col=base)=>part(x,y,z,a,b,c,col,art?[null,null,art]:null)
 const plinth=()=>metal(0,.023,0,1,.046,1,ink)
 switch(type){
 case 'lightbox':
   plinth();part(0,.52,0,.98,.96,.43,ink);front(0,.52,.22,.935,.93,.02)
   for(const k of sides)metal(k*.48,.52,.22,.015,.944,.038,silver)
   break
 case 'poster':case 'posterBoard':{
   const large=type==='posterBoard'
   for(const k of (large?sides:[0])){
     const x=k*.427
     metal(x,.012,0,large?.14:.78,.024,1,ink)
     metal(x,.48,-.046,.052,.94,.093,silver)
   }
   const low=large?.18:.395
   part(0,(1+low)/2,.03,1,1-low,.118,silver)
   front(0,(1+low)/2,.094,.951,.97-low,.012)
   break
 }
 case 'floorSticker': top(0,.5,0,1,1,1);break
 case 'photoWall':
   for(const k of sides)metal(k*.408,.012,0,.104,.024,1,dark)
   front(0,.512,0,1,.976,.24)
   for(const x of [-.475,0,.475])metal(x,.5,-.17,.014,.945,.10,silver)
   break
 case 'reception':
   metal(0,.043,0,.926,.086,.83,ink);part(0,.51,0,.946,.86,.905,base)
   front(0,.508,.46,.92,.83,.02)
   part(0,.966,0,1,.068,1,ivory)
   if(!art)metal(0,.79,.478,.82,.018,.012,silver)
   break
 case 'queue':
   for(const k of sides){
     drum(k*.423,.026,0,.154,.052,1,ink)
     drum(k*.423,.476,0,.026,.918,.17,silver)
     drum(k*.423,.92,0,.044,.16,.28,ink)
   }
   front(0,.92,0,.819,.071,.025)
   break
 case 'directory':
   plinth();front(0,.523,0,.954,.954,.33)
   if(!art) for(let j=0;j<4;j++){
     part(0,.77-j*.156,.172,.735,.012,.013,ivory)
     part(-.192,.711-j*.156,.172,.35,.018,.013,ivory)
     part(.302,.711-j*.156,.172,.104,.033,.013,'#eab15d')
   }
   break
 case 'rack':
   metal(0,.017,0,1,.034,1);metal(0,.5,-.375,.94,1,.096,silver)
   for(let j=0;j<3;j++){
     const y=.066+j*.303
     metal(0,y,0,.96,.021,.88)
     front(0,y+.136,.083,.765,.25,.198,j%2?oak:base)
     metal(0,y+.049,.418,.96,.084,.052,silver)
   }
   break
 case 'roundTable':
   drum(0,.466,0,.968,.932,.968);drum(0,.961,0,1,.078,1,ivory)
   if(art)top(0,.999,0,.41,.002,.76)
   break
 case 'cocktail':case 'stool':{
   const seat=type==='stool'
   drum(0,.024,0,seat?.924:.701,.048,seat?.924:.701,ink)
   drum(0,.465,0,.116,.891,.116,silver)
   if(seat)drum(0,.281,0,.732,.033,.732,silver)
   drum(0,.884,0,.685,.102,.685,ink)
   drum(0,seat?.935:.96,0,1,seat?.13:.08,1)
   if(art)top(0,.999,0,.66,.002,.66)
   break
 }
 case 'sofa':
   for(const k of sides){
     for(const j of sides)metal(.421*k,.075,.39*j,.048,.15,.096,ink)
     part(.449*k,.407,0,.102,.56,1)
     part(.198*k,.426,.08,.39,.199,.79,ivory)
     front(.198*k,.68,-.393,.392,.64,.214)
   }
   part(0,.236,0,.798,.215,.988)
   break
 case 'tableCard':
   metal(0,.043,0,1,.086,1,silver);front(0,.543,0,.994,.914,.11)
   break
 case 'display':
   front(0,.13,0,1,.26,1)
   for(const k of sides)for(const j of sides)metal(k*.48,.62,j*.455,.04,.72,.09,silver)
   part(0,.617,-.464,.93,.716,.058,ivory)
   for(const y of [.478,.716,.98])part(0,y,0,1,.04,1,y>.9?base:silver)
   break
 case 'kiosk':
   plinth();part(0,.523,0,.892,.954,.558)
   part(0,.653,.302,.827,.631,.058,ink)
   front(0,.653,.338,.751,.591,.018,'#4d8591')
   metal(0,.212,.29,.286,.016,.061,ink)
   break
 case 'microphone':
   drum(0,.075,0,1,.15,1,ink)
   drum(0,.51,-.2,.082,.743,.074,silver)
   orb(0,.853,-.118,.352,.197,.337)
   front(0,.675,-.131,.464,.189,.303)
   break
 case 'camera':{
   const T=globalThis.THREE
   for(const [x,z] of [[-.46,.405],[.46,.405],[0,-.465]]){
     const axis=new T.Vector3(-x*w,.733*h,-z*d)
     const m=drum(x/2,.3815,z/2,.043,axis.length()/h,.043,silver)
     m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize())
     drum(x,.016,z,.069,.032,.069,ink)
   }
   drum(0,.762,0,.175,.085,.175,dark)
   part(0,.873,-.06,.35,.144,.461)
   front(0,.882,.294,.262,.11,.251,ink)
   part(0,.968,-.11,.10,.064,.289)
   break
 }
 case 'console':
   for(const k of sides)for(const j of sides)metal(k*.449,.418,j*.413,.051,.836,.092,dark)
   front(0,.409,.452,.936,.79,.048)
   part(0,.872,0,1,.106,1)
   part(0,.962,-.323,.937,.076,.226,ink)
   for(let j=-4;j<=4;j++){
     metal(j*.099,.931,.11,.011,.012,.409,silver)
     part(j*.099,.946,.053+Math.sin(j)*.122,.052,.024,.061,j===4?'#e27e4e':ivory)
   }
   break
 case 'tent':{
   for(const x of sides)for(const z of sides)metal(x*.481,.39,z*.481,.038,.78,.038,silver)
   front(0,.78,0,1,.08,1)
   if(!roof){
     roof=new globalThis.THREE.CylinderGeometry(0,Math.SQRT1_2,1,4,1,false,Math.PI/4)
   }
   part(0,.91,0,1,.18,1,ivory,null,roof,'fabric')
   break
 }
 case 'fence':
   for(const k of sides){
     metal(k*.482,.024,0,.036,.048,1,ink)
     metal(k*.482,.51,0,.036,.98,.12,base)
   }
   for(const y of [.182,.976])metal(0,y,0,1,.048,.12,base)
   for(let j=-4;j<=4;j++)metal(j*.095,.58,0,.014,.77,.071,base)
   if(art)front(0,.581,.082,.944,.739,.028)
   break
 case 'ballast':
   front(0,.384,0,1,.768,1)
   for(const k of sides)metal(k*.132,.842,0,.048,.236,.056)
   metal(0,.965,0,.31,.07,.056)
   break
 case 'carpet':
   top(0,.462,0,1,.924,1)
   for(const k of sides)part(.46*k,.962,0,.009,.076,1,'#d8b770')
   break
 case 'flowers':
   metal(0,.026,0,.648,.052,.69,ink)
   front(0,.366,0,.434,.644,.521,ivory)
   drum(0,.693,0,.678,.126,.729,'#447660')
   for(let i=0;i<9;i++){
     const a=i*Math.PI*2/9
     orb(.344*Math.cos(a),.811+.026*Math.sin(a*3),.338*Math.sin(a),.304,.153,.317,[base,'#ffeed8','#e3b046'][i%3])
   }
   orb(0,.899,0,.448,.202,.518)
   break
 case 'launch':
   drum(0,.033,0,1,.066,1,ink)
   front(0,.266,0,.637,.42,.637)
   drum(0,.484,0,.823,.068,.823,silver)
   orb(0,.747,0,.768,.506,.768,'#c4eff1')
   break
 case 'hydrant':
   metal(0,.5,-.04,1,1,.92,base)
   front(0,.389,.453,.934,.715,.066,'#e7d9c7')
   if(!art){part(0,.39,.49,.745,.406,.02,base);metal(.412,.42,.49,.025,.097,.017)}
   for(const k of sides)orb(k*.256,.873,.428,.141,.097,.14,k>0?ivory:'#fc8364')
   break
 case 'windowPanel':
   front(0,.5,0,1,1,.398)
   for(const k of [-1,0,1])metal(k*.481,.5,0,.038,1,1,ivory)
   for(const k of sides)metal(0,.5+k*.477,0,1,.046,1,ivory)
   break
 case 'aircon':
   part(0,.5,-.04,1,1,.92)
   front(0,.625,.46,.983,.732,.08)
   metal(0,.128,.458,.897,.174,.076,dark)
   metal(0,.106,.497,.877,.033,.006,silver)
   break
 default:return false
 }
 return true
}
