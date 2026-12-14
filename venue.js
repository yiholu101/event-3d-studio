// Meters. Each solid is a vertical extrusion of its oriented footprint.
// The local +Z axis points to the front of a sign. X goes right, Z goes down on the plan.
const EPS = 1e-6
const zone = o => o.type === 'noGo' || o.type === 'exit'
const clearance = o => Math.max(0, Number(o.buffer) || 0)
const label = o => o.name || '未命名物件'
function shape(o) {
  const angle = (o.rot || 0) * Math.PI / 180
  const c = Math.cos(angle), s = Math.sin(angle), round = o.type === 'column'
  const w = o.w / 2, d = round ? w : o.d / 2
  return {
    o, x: o.x, z: o.z, bottom: o.y || 0, top: (o.y || 0) + o.h,
    angle, c, s, round, w, d,
    ex: round ? w : Math.abs(c) * w + Math.abs(s) * d,
    ez: round ? w : Math.abs(c) * d + Math.abs(s) * w
  }
}
function field(a) {
  const o = a.o
  if (o.type !== 'exitLight' || !(o.sight > 0)) return null
  const shift = a.d + o.sight / 2
  return shape({...o, type: 'field', x: a.x + shift * a.s, z: a.z + shift * a.c,
    w: o.sightWidth > 0 ? o.sightWidth : o.w, d: o.sight})
}
function pointDistance(a, x, z) {
  const dx = x - a.x, dz = z - a.z
  if (a.round) return Math.hypot(dx, dz) - a.w
  const u = Math.abs(a.c * dx - a.s * dz) - a.w
  const v = Math.abs(a.s * dx + a.c * dz) - a.d
  return u > 0 && v > 0 ? Math.hypot(u,v) : Math.max(u,v)
}
function cornersDistance(a,b) {
  let min = Infinity
  for (const x of [-a.w,a.w]) for (const z of [-a.d,a.d]) {
    min = Math.min(min, pointDistance(b, a.x + x*a.c + z*a.s, a.z - x*a.s + z*a.c))
  }
  return min
}
// SAT detects overlap even if no vertex is inside the opposite box.
// A positive clearance requires the actual shortest distance at diagonal corners.
function distance(a,b,measure) {
  if (a.round) return pointDistance(b,a.x,a.z) - a.w
  if (b.round) return pointDistance(a,b.x,b.z) - b.w
  const dx = b.x-a.x, dz = b.z-a.z
  const c = Math.abs(a.c*b.c+a.s*b.s), s = Math.abs(a.c*b.s-a.s*b.c)
  const gap = Math.max(
    Math.abs(a.c*dx-a.s*dz) - (a.w+b.w*c+b.d*s),
    Math.abs(a.s*dx+a.c*dz) - (a.d+b.w*s+b.d*c),
    Math.abs(b.c*dx-b.s*dz) - (b.w+a.w*c+a.d*s),
    Math.abs(b.s*dx+b.c*dz) - (b.d+a.w*s+a.d*c)
  )
  return gap > 0 && measure ? Math.min(cornersDistance(a,b),cornersDistance(b,a)) : gap
}
const separate = (a,b,pad=0) =>
  a.bottom >= b.top-EPS || a.top <= b.bottom+EPS ||
  Math.abs(a.x-b.x) >= a.ex+b.ex+pad-EPS || Math.abs(a.z-b.z) >= a.ez+b.ez+pad-EPS

// Keep useable space beneath an arch and inside the open-front booth.
// Proportions match the 3D assets. A full outer box still bounds the venue.
function pieces(a) {
  if (a.parts) return a.parts
  function part(x,y,z,w,h,d) {
    return shape({...a.o, type:'part',
      x:a.x + x*a.o.w*a.c + z*a.o.d*a.s, z:a.z - x*a.o.w*a.s + z*a.o.d*a.c,
      y:a.bottom + y*a.o.h, w:w*a.o.w, h:h*a.o.h, d:d*a.o.d})
  }
  if (a.o.type==='arch') a.parts = [
    part(-.421,0,0,.158,1,1),part(.421,0,0,.158,1,1),part(0,.814,0,1,.186,1)]
  else if (a.o.type==='booth') a.parts = [
    part(-.481,0,0,.038,1,1),part(.481,0,0,.038,1,1),
    part(0,0,-.478,1,1,.044),part(0,.844,.47,1,.156,.06)]
  else if(a.o.type==='tent') a.parts = [
   ...[-.481,.481].flatMap(x=>[-.481,.481].map(z=>part(x,0,z,.038,.74,.038))),
   part(0,.74,0,1,.26,1)]
  else a.parts = [a]
  return a.parts
}
function solidDistance(a,b,gap=0) {
  let result = Infinity
  for (const p of pieces(a)) for (const q of pieces(b)) {
    if (!separate(p,q,gap)) result = Math.min(result, distance(p,q,gap>0))
  }
  return result
}

export function check(s) {
  const list = s.items.map(shape), issues = []
  const report = (level, message, ...items) => issues.push({ids:items.map(o=>o.id),message,level})
  for (const a of list) {
    const o = a.o
    const edges = []
    if (a.x-a.ex < -EPS) edges.push('左側')
    if (a.x+a.ex > s.venue.w+EPS) edges.push('右側')
    if (a.z-a.ez < -EPS) edges.push('後方')
    if (a.z+a.ez > s.venue.d+EPS) edges.push('前方')
    if (a.top > s.venue.h+EPS) edges.push('天花板')
    if (a.bottom < -EPS) edges.push('地面')
    if (edges.length) report('error',label(o)+'超出場地（'+edges.join('、')+'）',o)
    const ray = field(a)
    if (ray) for (const b of list) {
      if (a === b || zone(b.o) || separate(ray,b)) continue
      if (solidDistance(ray,b) < -EPS) report('warn',label(b.o)+'可能遮擋'+label(o)+'的同高視域，請現場確認',o,b.o)
    }
  }
  // Reject distant pairs first. Buffers specify a shared minimum empty gap.
  list.forEach(a=>{a.pad=clearance(a.o);a.left=a.x-a.ex-a.pad})
  list.sort((a,b)=>a.left-b.left)
  for (let i=0;i<list.length;i++) {
    const a = list[i], p = a.o
    for (let j=i+1;j<list.length;j++) {
      const b = list[j], q = b.o
      if (b.left >= a.x+a.ex+a.pad-EPS) break
      const gap = Math.max(a.pad,b.pad)
      if (separate(a,b,gap) || zone(p) && zone(q)) continue
      const floorCover=o=>['floorSticker','carpet'].includes(o.type)&&o.y===0&&o.h<=.02
      if(!p.fixed&&!q.fixed&&floorCover(p)!==floorCover(q))continue
      const fixedPair = p.fixed && q.fixed
      if (fixedPair && !gap && !zone(p) && !zone(q)) continue
      const dist = solidDistance(a,b,gap)
      if (dist < -EPS && (zone(p) || zone(q))) {
        const [z,m] = zone(p) ? [p,q] : [q,p]
        report('warn',label(m)+'占用'+label(z)+'的保留範圍',z,m)
      } else if (dist < -EPS && !fixedPair) {
        report('error',label(p)+'與'+label(q)+'重疊',p,q)
      } else if (gap && dist < gap-EPS) {
        report('warn',label(p)+'與'+label(q)+'間距不足設定的 '+gap+' m',p,q)
      }
    }
  }
  return issues.sort((a,b)=>Number(a.level==='warn')-Number(b.level==='warn'))
}

const TEAL='#096959', INK='#31424b', RUST='#b34230', BLUE='#27748d', AMBER='#b47419'
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
function rank(a) {
  return zone(a.o) ? -2 : a.o.type==='stage' ? -1 : a.top
}

// Drawing and pointer conversion share the same transform. The API uses canvas pixels,
// regardless of CSS size, mobile DPR, or export resolution.
export function drawPlan(canvas,s,selectedId,problemIds=new Set(),clean=false,cam={}) {
  const g=canvas.getContext('2d'), {w,d}=s.venue
  const ratio = !clean && canvas.clientWidth ? canvas.width/canvas.clientWidth :
    Math.max(1,Math.min(canvas.width/900,canvas.height/620))
  const W=canvas.width/ratio,H=canvas.height/ratio,compact=W<490||H<390
  const padding=compact?27:48
  const reserved=clean?0:(compact?95:91)
  const scale=Math.max(.1,Math.min((W-padding*2)/w,(H-padding*2-reserved)/d))*(cam.zoom||1)
  const l=(W-w*scale)/2-(cam.panX||0)*scale,t=(H-d*scale)/2-(cam.panZ||0)*scale
  const X=x=>l+x*scale,Z=z=>t+z*scale
  const list=s.items.map(shape).sort((a,b)=>rank(a)-rank(b))
  const bad=a=>!!problemIds?.has(a.o.id)
  const active=a=>!clean&&a.o.id===selectedId
  const ground=(px,py)=>({x:(px/ratio-l)/scale,z:(py/ratio-t)/scale})
  const badges=[]
  function pick(px,py) {
    const {x,z}=ground(px,py)
    for(const b of badges) if(Math.abs(b.x-px/ratio)<=b.w/2&&Math.abs(b.y-py/ratio)<=b.h/2)return b.id
    // Prioritize solid footprints; a broadly visible keep-clear zone must not
    // prevent picking the small prop that triggered its warning.
    let hit=null
    for (let i=list.length-1;i>=0;i--) {
      const a=list[i],dist=pointDistance(a,x,z)
      if(dist<=0&&!zone(a.o)&&a.o.type!=='stage'&&a.o.type!=='booth'&&a.o.type!=='arch'&&a.o.type!=='tent')return a.o.id
      if(hit===null&&(dist<=0||dist*scale<4)) hit=a.o.id
    }
    return hit
  }
  g.save();g.setTransform(ratio,0,0,ratio,0,0)
  g.fillStyle=clean?'#ffffff':'#f1f4f3';g.fillRect(0,0,W,H)
  g.lineJoin='round';g.textAlign='center';g.textBaseline='middle'
  function path(x,y,r,b,color,width=1) {
    g.beginPath();g.moveTo(x,y);g.lineTo(r,b);g.strokeStyle=color;g.lineWidth=width;g.stroke()
  }
  function type(size=12,weight=600) {
    g.font=weight+' '+size+'px system-ui, "PingFang TC", sans-serif'
  }
  function text(str,x,y,color,size=12) {
    type(size);g.fillStyle=color;g.fillText(str,x,y)
  }
  function block(x,y,width,height,radius=0) {
    g.beginPath()
    if(radius&&g.roundRect)g.roundRect(x,y,width,height,radius)
    else g.rect(x,y,width,height)
  }
  function outline(a,extra=0) {
    const A=a.w*scale+extra,B=a.d*scale+extra
    if(a.round){g.beginPath();g.arc(0,0,A,0,2*Math.PI)}
    else block(-A,-B,2*A,2*B,extra)
  }
  function local(a,fn) {
    g.save();g.translate(X(a.x),Z(a.z));g.rotate(-a.angle)
    fn(a.w*scale,a.d*scale);g.restore()
  }
  function dimension(start,end,y,value) {
    const mid=(start+end)/2, gap=g.measureText(value).width/2+7
    if(end-start>gap*2+16){
      path(start,y,mid-gap,y,'#70858b');path(mid+gap,y,end,y,'#70858b')
      for(const x of [start,end]) {
        path(x,y-5,x,y+5,'#70858b');path(x-3,y+3,x+3,y-3,'#70858b')
      }
    }
    text(value,mid,y,INK,compact?11:13)
  }
  g.fillStyle='#fffefa';g.fillRect(l,t,w*scale,d*scale)
  g.save();g.beginPath();g.rect(l,t,w*scale,d*scale);g.clip()
  let step=1
  while(step*scale<10) step*=2
  if(s.grid) {
    for(let i=step;i<w;i+=step)path(X(i),t,X(i),Z(d),i%(step*5)?'#e6ece9':'#c7d5d0')
    for(let i=step;i<d;i+=step)path(l,Z(i),X(w),Z(i),i%(step*5)?'#e6ece9':'#c7d5d0')
  }
  let hasGap=false,hasSight=false
  for(const a of list) {
    const dist=clearance(a.o)*scale
    if(dist>0) local(a,()=>{
      hasGap=true;outline(a,dist);g.fillStyle='#ecae3523';g.fill()
      g.strokeStyle=AMBER;g.setLineDash([4,3]);g.stroke()
    })
    const f=field(a)
    if(f) local(f,(A,B)=>{
      hasSight=true;outline(f);g.fillStyle='#3199b722';g.fill()
      g.strokeStyle=BLUE;g.setLineDash([4,3]);g.stroke();g.setLineDash([])
      path(0,-B,0,B,BLUE)
      const arrow=Math.min(5,A,B)
      path(-arrow,B-arrow,0,B,BLUE);path(arrow,B-arrow,0,B,BLUE)
    })
  }
  g.restore()
  g.strokeStyle=INK;g.lineWidth=1.5;g.strokeRect(l,t,w*scale,d*scale)
  type(compact?11:13)
  const pad=compact?14:21
  dimension(l,X(w),t-pad,w+' m')
  g.save();g.rotate(-Math.PI/2);dimension(-Z(d),-t,l-pad,d+' m');g.restore()

  for(const a of list) local(a,(A,B)=>{
    const o=a.o,reserved=zone(o),selected=active(a),alert=bad(a)
    const c=alert?RUST:selected?TEAL:reserved?AMBER:o.fixed?INK:'#5e7f7b'
    outline(a)
    g.fillStyle=alert?'#fbe0d9':reserved?'#ffe6ac6b':o.type==='exitLight'?TEAL:
      o.type==='extinguisher'?'#cb583e':o.fixed?'#bfcac9':o.type==='stage'?'#d8e8e2':
      o.type==='chair'?'#edf3f0':o.type==='booth'||o.type==='arch'?'#c4d6d533':o.color||'#cadcd7'
    g.fill()
    if(reserved) g.setLineDash([5,3])
    g.strokeStyle=c;g.lineWidth=alert?2:selected?2:o.fixed?1.5:.9;g.stroke();g.setLineDash([])
    if(o.fixed&&!['exitLight','extinguisher'].includes(o.type)){
      g.save();g.clip()
      const space=Math.max(7,(A+B)/90)
      for(let i=-A-B;i<A+B;i+=space)path(i-B,B,i+B,-B,c+'59')
      g.restore()
    }
    if(o.type==='chair')path(-A,B-1,A,B-1,c,Math.min(3,B*.7))
    if(o.type==='steps')for(const q of [-.33,.33])path(-A,B*q,A,B*q,'#ffffffaa')
    if(o.type==='booth'||o.type==='arch'){
      for(const dir of [-1,1])path(A*dir,-B,A*dir,B,c,2)
      if(o.type==='booth')path(-A,-B,A,-B,c,2)
    }
    if(selected) {
      outline(a,3);g.strokeStyle='#fff';g.lineWidth=4;g.stroke()
      g.strokeStyle=TEAL;g.lineWidth=2;g.stroke()
      g.beginPath();g.moveTo(-4,B+4);g.lineTo(4,B+4);g.lineTo(0,B+10);g.fillStyle=TEAL;g.fill()
    }
  })

  // Place short callouts after all solids, favoring the current selection and fixed constraints.
  const priority=a=>active(a)?4:a.o.fixed?3:bad(a)?2:a.o.type==='stage'?1:0
  const callouts=list.filter(priority).sort((a,b)=>priority(b)-priority(a))
  for(const a of callouts) {
    const o=a.o,x=X(a.x),y=Z(a.z),size=compact?11:12
    if(x<0||y<0||x>W||y>H)continue
    let title=label(o)
    if(title.length>10)title=title.slice(0,9)+'…'
    type(size)
    const bw=g.measureText(title).width+12,bh=size+8,dx=bw/2,dy=bh/2
    const ink=bad(a)?RUST:active(a)?TEAL:zone(o)?'#995b12':o.type==='exitLight'?TEAL:INK
    const fits=bw+5<2*a.ex*scale&&bh+5<2*a.ez*scale
    const cx=clamp(x,dx+3,W-dx-3),cy=clamp(y,dy+2,H-dy-2)
    const offX=a.ex*scale+dx+8,offY=a.ez*scale+dy+8
    const candidates=[[cx,cy-offY],[cx,cy+offY],[cx+offX,cy],[cx-offX,cy]]
    if(fits)candidates.unshift([cx,cy]);else if(active(a))candidates.push([cx,cy])
    for (const [u,v] of candidates) {
      if (u-dx<1||u+dx>=W||v-dy<1||v+dy>=H)continue
      if (badges.some(b=>Math.abs(u-b.x)<dx+b.w/2+3&&Math.abs(v-b.y)<dy+b.h/2+3))continue
      if(u!==cx||v!==cy)path(x,y,u,v,ink)
      block(u-dx,v-dy,bw,bh,4);g.fillStyle=ink;g.fill();text(title,u,v,'#fff',size)
      badges.push({id:o.id,x:u,y:v,w:bw,h:bh})
      break
    }
  }
  if(Z(d)+padding*.7<H) {
    const legend=[]
    if(s.grid)legend.push([INK,'每格 '+step+' m'])
    if(hasSight)legend.push([BLUE,'同高視域'])
    if(hasGap||list.some(a=>zone(a.o)))legend.push([AMBER,'預留區'])
    if(list.some(bad))legend.push([RUST,'待確認'])
    type(compact?11:12)
    const widths=legend.map(([,v])=>g.measureText(v).width+24)
    let px=(W-widths.reduce((a,b)=>a+b,0))/2
    legend.forEach(([c,v],i)=>{
      const py=Z(d)+pad
      g.fillStyle=c;g.fillRect(px+4,py-3,6,6)
      text(v,px+widths[i]/2+6,py,c,compact?11:12)
      px+=widths[i]
    })
  }
  g.restore()
  return {ground,pick}
}
