import {buildExtra} from './catalog.js'
// One Three.js scene for both GPU and software drawing. Units are metres.
import {loadModel} from './assets.js';

const T = globalThis.THREE;
const deg = Math.PI / 180;
function surface(width, height) {
  const c = document.createElement('canvas');
  c.width=width; c.height=height;
  return c;
}

function cameraFor(camera, s, view, aspect) {
  const {w,d,h}=s.venue;
  const {az=.52,tilt=.58,zoom=1,panX=0,panZ=0,fov=39}=view;
  const a=Math.cos(az), b=Math.sin(az), c=Math.cos(tilt), f=Math.sin(tilt);
  const centerY=Math.min(h*.23,1.25)*c;
  const eye=new T.Vector3(b*c,f,a*c);
  const right=new T.Vector3(a,0,-b);
  const up=new T.Vector3().crossVectors(eye,right);
  // Fit the perspective frustum to the floor before applying user zoom and pan.
  const tangent=Math.tan(39*deg*.5);
  let distance=.1;
  for (const x of [-w/2,w/2]) for (const z of [-d/2,d/2]) {
    for (const y of [-centerY,Math.min(h,3.5)*.82-centerY]) {
      const p=new T.Vector3(x,y,z);
      distance=Math.max(distance, p.dot(eye)+1.095*Math.max(Math.abs(p.dot(right))/aspect,Math.abs(p.dot(up)))/tangent);
    }
  }
  const target=new T.Vector3(w/2+panX,centerY,d/2+panZ);
  camera.position.copy(target).addScaledVector(eye,distance/zoom);
  camera.up.copy(up);
  camera.lookAt(target);
  camera.fov=fov; camera.aspect=aspect; camera.far=Math.max(2000,distance*8);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}

function plaque(label, base='#168164', ink='#ffffff') {
  const c=surface(512,160), g=c.getContext('2d');
  g.fillStyle=base; g.fillRect(0,0,512,160);
  g.strokeStyle=ink; g.lineWidth=5; g.strokeRect(10,10,492,140);
  g.font='bold 86px system-ui,sans-serif'; g.fillStyle=ink;
  g.textAlign='center';g.textBaseline='middle';g.fillText(label,256,76,445);
  return c;
}

function zoneTexture(entrance,ratio) {
  const c=surface(512,512),g=c.getContext('2d');
  g.fillStyle=entrance?'#c4e3d7':'#f3e8cf';g.fillRect(0,0,512,512);
  g.strokeStyle=entrance?'#478570':'#cc964c';g.lineWidth=6;
  g.strokeRect(4,4,504,504);
  g.globalAlpha=.45;
  g.save();g.scale(1,ratio);
  for(let x=-512/ratio;x<512;x+=Math.max(32,64/ratio**.4)){g.beginPath();g.moveTo(x,0);g.lineTo(x+512/ratio,512/ratio);g.stroke()}
  g.restore();
  g.globalAlpha=1;
  const ww=Math.min(345,1100/ratio), hh=ww*.36*ratio;
  g.drawImage(plaque(entrance?'出入口':'留空',entrance?'#33745f':'#9f6838'),(512-ww)/2,(512-hh)/2,ww,hh);
  return c;
}

function buildItem(o, materials, model) {
  const root=new T.Group(), {w,h,d,type}=o, base=o.color||'#738f94', style=o.material;
  const steel='#61717b', silver='#b1b7ba', charcoal='#26363e', ivory='#f6f4ea';
  const {paint,cube,cyl,ball}=materials;
  const art=o.art;
  function part(x,y,z,a,b,c,color=base,front=null,geo=cube,material=style) {
    let m=paint(color,null,material);
    if (Array.isArray(front)) m=Array.from({length:6},(_,i)=>front[i]?paint('#ffffff',front[i],material):m);
    else if(front) {
      const decal=paint('#ffffff',front,material);
      m=[m,m,m,m,decal,type==='flag'?decal:m];
    }
    const mesh=new T.Mesh(geo,m);
    mesh.position.set(x*w,y*h,z*d);
    mesh.scale.set(a*w,b*h,c*d);
    mesh.castShadow=mesh.receiveShadow=true;
    root.add(mesh);
    return mesh;
  }
  const metal=(x,y,z,a,b,c,color=steel)=>part(x,y,z,a,b,c,color,null,cube,'metal');
  const plaqueFront=(caption)=>part(0,.5,0,1,1,1,base,art||caption);
  if (o.faces?.some(Boolean) && type==='box') {
    const faces=[...o.faces]; faces[4] ||= art;
    part(0,.5,0,1,1,1,base,faces);
    return root;
  }
  if(buildExtra(o,part,metal,materials))return root;
  switch(type) {
    case 'model': {
      if(!model){part(0,.5,0,1,1,1,base,art);break}
      const obj=model.clone(true), bounds=new T.Box3().setFromObject(obj,true);
      if(bounds.isEmpty()) break;
      const size=bounds.getSize(new T.Vector3()),mid=bounds.getCenter(new T.Vector3());
      obj.position.sub(new T.Vector3(mid.x,bounds.min.y,mid.z));
      const normalized=new T.Group();
      normalized.scale.set(w/(size.x||1),h/(size.y||1),d/(size.z||1));
      obj.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});
      normalized.add(obj);root.add(normalized);
      break;
    }
    case 'chair':
      for(const x of [-.39,.39]) for(const z of [-.38,.38]) metal(x,.245,z,.066,.49,.066);
      part(0,.5,0,1,.112,1,base);
      part(0,.775,-.433,.99,.45,.134,base,art);
      break;
    case 'table':
      for(const x of [-.44,.44]) for(const z of [-.38,.38])metal(x,.48,z,.034,.96,.064);
      part(0,.49,-.45,.992,.92,.055,base,art);
      part(0,.49,.45,.992,.92,.055,base,art);
      part(0,.965,0,1,.07,1,ivory);
      break;
    case 'stage':
      part(0,.45,0,.998,.90,.998,base,art);
      part(0,.95,0,1,.10,1,'#64747d');
      part(0,.91,.498,.997,.032,.004,silver);
      break;
    case 'steps':
      for(let i=0;i<3;i++){
        part(0,(3-i)/6,(i-1)/3,1,(3-i)/3,1/3);
        metal(0,(3-i)/3-.02,(i-1)/3+.16,1,.04,.014,silver);
      } break;
    case 'podium':
      part(0,.48,0,.79,.91,.74,base,art);
      metal(0,.03,0,.91,.06,.92);
      part(0,.963,0,1,.074,1,ivory);
      break;
    case 'speaker':
      metal(0,.025,0,.94,.05,.94);
      part(0,.285,0,.102,.57,.102,steel,null,cyl);
      part(0,.773,0,1,.454,.93,base,art);
      if(!art) {
        part(0,.715,.478,.71,.044*d/h,Math.min(.33*h/d,.71*w/d),'#17242d',null,cyl).rotation.x=Math.PI/2;
        part(0,.912,.48,.51,.041,.04,'#0b1a22');
      } break;
    case 'rollup':
      metal(0,.022,0,1,.044,1,silver);
      part(0,.519,0,.977,.95,.089,base,art);
      metal(0,.994,0,1,.012,.111);
      break;
    case 'flag':
      part(-.27,.025,0,.46,.05,1,steel,null,cyl);
      metal(-.27,.51,0,.031,.98,.07);
      part(.125,.66,0,.75,.65,.038,base,art);
      break;
    case 'sign':
      metal(0,.026,0,.80,.052,1);
      metal(0,.32,0,.058,.64,.09);
      part(0,.77,0,1,.46,.25,base,art);
      break;
    case 'arch':
      for(const x of [-.421,.421])part(x,.407,0,.158,.814,1);
      part(0,.907,0,1,.186,1,base,art); break;
    case 'booth':
      for(const x of [-.481,.481])part(x,.5,0,.038,1,1,ivory);
      part(0,.5,-.478,.924,1,.044,base,art);
      part(0,.922,.47,1,.156,.06);
      break;
    case 'screen':
      part(0,.5,0,1,1,.86,charcoal);
      part(0,.50,.46,.971,.946,.08,base,art);
      break;
    case 'truss': {
      const horiz=w>=h;
      for(const z of [-.427,.427]) for(const v of [-.427,.427]) {
        if(horiz)metal(0,.5+v,z,1,.146,.146,base);
        else metal(v,.5,z,.146,1,.146,base);
      }
      const count=Math.min(24,Math.max(3,Math.round(horiz?w/h:h/w)));
      for(let i=0;i<=count;i++) for(const z of [-.427,.427]){
        if(horiz)metal((i/count-.5)*.984,.5,z,.016,1,.146,base);
        else metal(0,.5+(i/count-.5)*.984,z,1,.016,.146,base);
      } break;
    }
    case 'spotlight':
      part(0,.12,0,1,.24,.9,steel,null,cyl);
      part(0,.58,0,.87,.79,.8,base,null,cyl);
      part(0,.97,0,.76,.06,.69,'#fff4b7',null,cyl);break;
    case 'plant':
      part(0,.155,0,.57,.31,.57,'#997461',null,cyl);
      part(0,.63,0,1,.74,1,base,null,ball);
      part(.15,.59,.16,.66,.58,.68,'#558269',null,ball);
      break;
    case 'pillar':case 'column': {
      const shape=type==='pillar'?cube:cyl;
      part(0,.5,0,.97,1,.97,base,null,shape);
      part(0,.029,0,1,.058,1,'#828f92',null,shape);
      part(0,.989,0,1,.022,1,'#849196',null,shape);
      break;
    }
    case 'extinguisher':
      part(0,.39,0,.95,.78,.96,base,null,cyl);
      part(0,.782,0,.91,.221,.92,base,null,ball);
      metal(0,.934,0,.20,.132,.21);
      metal(.115,.964,0,.72,.063,.26);
      part(0,.45,.458,.62,.27,.061,ivory,art);
      break;
    case 'exitLight':
      plaqueFront('@light'); break;
    case 'exit':case 'noGo': {
      const zone=paint('#ffffff',(type==='exit'?'@door:':'@zone:')+Math.max(.06,Math.min(16,w/d)).toFixed(2));
      const plane=new T.Mesh(materials.flat,zone);
      plane.rotation.x=-Math.PI*.5;plane.scale.set(w,d,1);plane.position.y=.009;
      root.add(plane);
      break;
    }
    case 'cutout': {
      const panel=new T.Mesh(materials.flat,paint(base,art,style));
      panel.position.y=h/2;panel.scale.set(w,h,1);
      panel.castShadow=panel.receiveShadow=true;
      root.add(panel);break;
    }
    default:
      part(0,.5,0,1,1,1,base,art);
  }
  return root;
}

// Perspective-correct software rasterizer. No painter's sort: walls, artwork,
// seat legs and objects on the stage share a pixel depth buffer.
function cpuRenderer() {
  let buffers=null;
  const textures=new WeakMap();
  function readTexture(tex) {
    const img=tex?.image;
    if(!img?.width||!img.height)return null;
    const cached=textures.get(tex);
    if(cached?.version===tex.version)return cached;
    const k=Math.min(1,2048/Math.max(img.width,img.height));
    const w=Math.max(1,Math.round(img.width*k)),h=Math.max(1,Math.round(img.height*k));
    let pixels;
    if(ArrayBuffer.isView(img.data)) {
      if(!(img.data instanceof Uint8Array)||img.data.length!==img.width*img.height*4)return null;
      pixels=img.data;
    } else {
      const g=surface(w,h).getContext('2d',{willReadFrequently:true});
      try {g.drawImage(img,0,0,w,h);pixels=g.getImageData(0,0,w,h).data}catch{return null}
    }
    const result={w:ArrayBuffer.isView(img.data)?img.width:w,h:ArrayBuffer.isView(img.data)?img.height:h,pixels,version:tex.version};
    if(!ArrayBuffer.isView(img.data))result.image=img;
    textures.set(tex,result);return result;
  }
  function triangle(buf, a,b,c, color, light, tex) {
    const {width,height,zbuf,output}=buf;
    const minX=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x)-.5));
    const maxX=Math.min(width-1,Math.floor(Math.max(a.x,b.x,c.x)-.5));
    const minY=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y)-.5));
    const maxY=Math.min(height-1,Math.floor(Math.max(a.y,b.y,c.y)-.5));
    if(maxX<minX||maxY<minY)return;
    const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y;
    const area=dx*ey-ex*dy;
    if(Math.abs(area)<.00001)return;
    const bu=ey/area,bv=-dy/area,cu=-ex/area,cv=dx/area;
    if(tex?.image){
      // Choose a low-pass texture level for text/signs at a distance.
      const scaledArea=tex.w*tex.h*Math.abs((b.s-a.s)*(c.t-a.t)-(c.s-a.s)*(b.t-a.t));
      const reduction=scaledArea/Math.abs(area);
      for(let q=5;q<reduction&&tex.w>32&&tex.h>32;q*=4){
        if(!tex.half){
          const w=tex.w>>1,h=tex.h>>1;
          const image=surface(w,h),g=image.getContext('2d',{willReadFrequently:true});
          g.drawImage(tex.image,0,0,w,h);
          tex.half={w,h,image,pixels:g.getImageData(0,0,w,h).data};
        }
        tex=tex.half;
      }
    }
    const red=light*color.r,green=light*color.g,blue=light*color.b;
    for(let y=minY;y<=maxY;y++) {
      let u=(minX+.5-a.x)*bu+(y+.5-a.y)*cu;
      let v=(minX+.5-a.x)*bv+(y+.5-a.y)*cv;
      for(let x=minX,i=y*width+x;x<=maxX;x++,i++,u+=bu,v+=bv){
        if(u<-.000001||v<-.000001||u+v>1.000001)continue;
        const aw=(1-u-v)*a.w,bw=u*b.w,cw=v*c.w,iz=aw+bw+cw;
        if(iz<=zbuf[i])continue;
        const k=i*4;
        if(tex){
          const s=(aw*a.s+bw*b.s+cw*c.s)/iz,t=(aw*a.t+bw*b.t+cw*c.t)/iz;
          const j=(Math.min(tex.h-1,Math.max(0,Math.floor(t*tex.h)))*tex.w+Math.min(tex.w-1,Math.max(0,Math.floor(s*tex.w))))*4;
          if(tex.pixels[j+3]<82)continue;
          output[k]=tex.pixels[j]*red;
          output[k+1]=tex.pixels[j+1]*green;
          output[k+2]=tex.pixels[j+2]*blue;
        } else {
          output[k]=red*255;output[k+1]=green*255;output[k+2]=blue*255;
        }
        output[k+3]=255;
        zbuf[i]=iz;
      }
    }
  }
  const near=.045;
  const crossNear=(p,q)=>{
    const k=(near-p.depth)/(q.depth-p.depth);
    return {x:p.x+(q.x-p.x)*k,y:p.y+(q.y-p.y)*k,depth:near,s:p.s+(q.s-p.s)*k,t:p.t+(q.t-p.t)*k}
  };
  function drawMesh(obj,cam,light,dot) {
    const geo=obj.geometry, pos=geo.attributes.position, uv=geo.attributes.uv;
    const index=geo.index, count=index?index.count:pos.count;
    const {width,height}=buffers;
    const view=new T.Matrix4().multiplyMatrices(cam.matrixWorldInverse,obj.matrixWorld);
    const coeff=view.elements, pm=cam.projectionMatrix.elements;
    const px=pm[0]*width/2,py=-pm[5]*height/2;
    const normalMatrix=new T.Matrix3().getNormalMatrix(obj.matrixWorld);
    const va=new T.Vector3(),vb=new T.Vector3(),vc=new T.Vector3();
    const texUV=new T.Vector2();

    const groups=Array.isArray(obj.material)?geo.groups:[{start:0,count,materialIndex:0}];
    const color=new T.Color();
    const corner={x:0,y:0,depth:0,s:0,t:0,w:0};
    const a={...corner},b={...corner},c={...corner};
    function vertex(to,v,i,map){
      v.fromBufferAttribute(pos,i);
      to.x=v.x*coeff[0]+v.y*coeff[4]+v.z*coeff[8]+coeff[12];
      to.y=v.x*coeff[1]+v.y*coeff[5]+v.z*coeff[9]+coeff[13];
      to.depth=-(v.x*coeff[2]+v.y*coeff[6]+v.z*coeff[10]+coeff[14]);
      if(map&&uv){
        texUV.fromBufferAttribute(uv,i).applyMatrix3(map.matrix);
        to.s=texUV.x;to.t=map.flipY?1-texUV.y:texUV.y;
      }
    }
    function project(p) {
      p.w=1/p.depth;p.x=width*.5+p.x*p.w*px;p.y=height*.5+p.y*p.w*py;
    }
    for(const group of groups){
      const mat=Array.isArray(obj.material)?obj.material[group.materialIndex]:obj.material;
      if(!mat || mat.visible===false || mat.opacity<.05)continue;
      color.copy(mat.color||new T.Color(0xffffff)).convertLinearToSRGB();
      const map=mat.map, tex=readTexture(map);
      if(map?.matrixAutoUpdate)map.updateMatrix();
      const end=Math.min(count,group.start+group.count);
      for(let k=group.start;k+2<end;k+=3) {
        vertex(a,va,index?index.getX(k):k,map);
        vertex(b,vb,index?index.getX(k+1):k+1,map);
        vertex(c,vc,index?index.getX(k+2):k+2,map);
        if(a.depth<near&&b.depth<near&&c.depth<near)continue;
        let poly;
        if(a.depth<near||b.depth<near||c.depth<near){
          poly=[];
          const points=[a,b,c];
          for(let j=0;j<3;j++){
            const p=points[j],q=points[(j+1)%3];
            if(p.depth>=near)poly.push(p);
            if((q.depth<near)!==(p.depth<near))poly.push(crossNear(p,q));
          }
          for(const v of poly)project(v);
        }else{project(a);project(b);project(c)}
        const p=poly?poly[0]:a,q=poly?poly[1]:b,r=poly?poly[2]:c;
        const back=(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x)>0;
        if((back&&mat.side===T.FrontSide)||(!back&&mat.side===T.BackSide))continue;
        let brightness=1;
        if(!mat.isMeshBasicMaterial) {
          const normal=vb.sub(va).cross(vc.sub(va)).applyMatrix3(normalMatrix).normalize();
          if(back)normal.negate();
          const ndotl=Math.max(0,dot.dot(normal));
          brightness=(.70+.09*normal.y+(.095+.21*ndotl)*light);
          if(mat.metalness>.4)brightness+=.08*ndotl;
        }
        triangle(buffers,p,q,r,color,brightness,tex);
        if(poly?.length===4)triangle(buffers,p,r,poly[3],color,brightness,tex);
      }
    }
  }
  return {
    draw(scene,camera,w,h,light){
      if(buffers?.width!==w||buffers?.height!==h) {
        const canvas=surface(w,h),g=canvas.getContext('2d'),image=g.createImageData(w,h);
        buffers={width:w,height:h,zbuf:new Float32Array(w*h),output:image.data,image,canvas,g};
      }else{buffers.zbuf.fill(0);buffers.output.fill(0)}
      const keyLight=scene.children.find(o=>o.isDirectionalLight);
      const direction=keyLight.position.clone().sub(keyLight.target.position).normalize();
      scene.traverseVisible(obj=>{if(obj.isMesh)drawMesh(obj,camera,light,direction)});
      buffers.g.putImageData(buffers.image,0,0);
      return buffers.canvas;
    },
    dispose(){buffers=null}
  };
}

function angles(s){
  const a=(s.sunAngle??-51)*deg,b=(s.sunHeight??56)*deg;
  return new T.Vector3(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b));
}
function groundPaint(g,s,w,h,soft,hideZones) {
  const dir=angles(s);
  const W=s.venue.w,D=s.venue.d;
  const gradient=g.createLinearGradient(0,0,w,h);
  gradient.addColorStop(0,'#f1f2ef');gradient.addColorStop(1,'#d5dcd9');
  g.fillStyle=gradient;g.fillRect(0,0,w,h);
  g.save();g.scale(w/W,h/D);
  if(s.grid) {
    g.beginPath();
    for(let i=1;i<W;i++){g.moveTo(i,0);g.lineTo(i,D)}
    for(let i=1;i<D;i++){g.moveTo(0,i);g.lineTo(W,i)}
    g.strokeStyle='#becac6';g.lineWidth=Math.max(.016,1.1*W/w);g.stroke();
  }
  for(const o of s.items) {
    if(o.y>.05||o.type==='noGo'||o.type==='exit')continue;
    const x=o.x,z=o.z;
    const len=Math.min(o.h/dir.y,4);
    const dx=soft?-dir.x*len:.015,dz=soft?dir.z*len:.02;
    g.save();g.translate(x,z);g.rotate(-o.rot*deg);
    g.fillStyle='rgba(43,58,59,.075)';g.shadowColor='rgba(36,50,57,.26)';
    g.shadowBlur= Math.min(27,.14*w/W);
    g.fillRect(-o.w*.50,-o.d*.50,o.w,o.d);
    g.restore();
    if(soft&&o.type!=='arch'&&o.type!=='booth') {
      g.save();g.translate(x+dx,z-dz);g.rotate(-o.rot*deg);
      g.fillStyle='rgba(36,50,57,'+Math.min(.22,.14*s.light)+')';
      const u=dx*Math.cos(o.rot*deg)+dz*Math.sin(o.rot*deg);
      const v=dx*Math.sin(o.rot*deg)-dz*Math.cos(o.rot*deg);
      const points=[];
      for(const shift of [0,-1])for(const sx of [-.5,.5])for(const sz of [-.5,.5])points.push([sx*o.w+shift*u,sz*o.d+shift*v]);
      // Convex hull of the footprint and projected top keeps columns grounded.
      points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
      function rim(list) {
        const hull=[];
        for(const pt of list){
          while(hull.length>1){
            const [a,b]=hull.slice(-2);
            if((b[0]-a[0])*(pt[1]-a[1])>(b[1]-a[1])*(pt[0]-a[0]))break;
            hull.pop();
          }
          hull.push(pt);
        }
        return hull.slice(0,-1);
      }
      g.beginPath();for(const pt of rim(points).concat(rim(points.reverse())))g.lineTo(...pt);
      g.closePath();g.fill();
      g.restore();
    }
    if(o.buffer>0&&!hideZones) {
      g.save();g.translate(x,z);g.rotate(-o.rot*deg);
      g.setLineDash([.11,.08]);g.lineWidth=.027;g.strokeStyle='#c98832';
      const gap=o.buffer;
      g.beginPath();
      if(o.type==='column')g.arc(0,0,o.w/2+gap,0,Math.PI*2);
      else if(g.roundRect)g.roundRect(-o.w/2-gap,-o.d/2-gap,o.w+2*gap,o.d+2*gap,gap);
      else g.rect(-o.w/2-gap,-o.d/2-gap,o.w+2*gap,o.d+2*gap);
      g.stroke();g.restore();
    }
  }
  g.lineWidth=.039;g.strokeStyle='#aebfbb';g.strokeRect(0,0,W,D);
  g.restore();
}

function overlay(ctx,camera,s,w,h,selected,problems){
  const pixelScale=Math.min(2,w/750+.35);
  const v=new T.Vector3();
  const point=(x,y,z)=>{
    v.set(x,y,z).project(camera);
    return [(1+v.x)*w*.5,(1-v.y)*h*.5,v.z];
  };
  for(const o of s.items){
    const active=o.id===selected, danger=problems?.has(o.id);
    if(!active&&!danger)continue;
    const cos=Math.cos(o.rot*deg),sin=Math.sin(o.rot*deg);
    const local=(dx,y,dz)=>point(o.x+cos*dx+sin*dz,o.y+y,o.z-sin*dx+cos*dz);
    const ring=(y,z=0,ww=o.w,dd=o.d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>local(u*ww/2,y,z+v*dd/2));
    const color=danger?'#da4632':'#008478';
    function line(points,close){
      if(points.some(p=>p[2]>1||p[2]<-1))return;
      ctx.beginPath();for(const p of points)ctx.lineTo(p[0],p[1]);if(close)ctx.closePath();ctx.stroke();
    }
    ctx.save();ctx.strokeStyle=color;ctx.lineWidth=pixelScale*1.75;
    const low=ring(0),high=ring(o.h);
    ctx.shadowColor='white';ctx.shadowBlur=2*pixelScale;
    line(high,true);line(low,true);
    for(let i=0;i<4;i++)line([low[i],high[i]],false);
    if(o.type==='exitLight'&&o.sight>0){
      ctx.setLineDash([6*pixelScale,4*pixelScale]);
      line(ring(o.h/2,o.d/2+o.sight/2,o.sightWidth||o.w,o.sight),true);
    }
    const [x,y,depth]=local(0,o.h,0);
    if(depth<1&&depth>-1&&y>-h*.2) {
      ctx.font='600 '+Math.max(12,13*pixelScale)+'px system-ui,sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      const title=(danger?'!  ':'')+(active?String(o.name).slice(0,18):'');
      const width=Math.max(24*pixelScale,ctx.measureText(title).width+14*pixelScale);
      ctx.fillStyle=color;
      const bottom=Math.max(27*pixelScale,y-8*pixelScale);
      ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(x-width/2,bottom-23*pixelScale,width,23*pixelScale,5*pixelScale);
      else ctx.rect(x-width/2,bottom-23*pixelScale,width,23*pixelScale);
      ctx.fill();
      ctx.shadowBlur=0;ctx.fillStyle='white';ctx.fillText(title.trim(),x,bottom-11*pixelScale);
    }
    ctx.restore();
  }
}

function destroyObject(root) {
  root?.traverse(obj=>{
    obj.geometry?.dispose();
    for(const m of [].concat(obj.material||[])){
      for(const t of Object.values(m))if(t?.isTexture)t.dispose();
      m.dispose();
    }
  });
}

export function createRenderer(canvas){
  const ctx=canvas.getContext('2d');
  let gpu, cpu, last, stopped=false, settle, finalPass=false;
  try {
    const glCanvas=surface(1,1), options={alpha:true,antialias:true,preserveDrawingBuffer:true};
    const context=glCanvas.getContext('webgl2',options);
    if(context) {
      gpu=new T.WebGLRenderer({...options,context,canvas:glCanvas});
      gpu.shadowMap.enabled=true;gpu.shadowMap.type=T.PCFSoftShadowMap;
    }
  }catch{gpu=null}
  if(!gpu)cpu=cpuRenderer();
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(39,1,.045,2000);
  const ray=new T.Raycaster(), ndc=new T.Vector2();
  const sun=new T.DirectionalLight(0xfff0da,2.1);
  const ambient=new T.HemisphereLight(0xffffff,0xd7e1ea,1.8);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.008;
  scene.add(sun,sun.target,ambient);
  const geometries={cube:new T.BoxGeometry(),cyl:new T.CylinderGeometry(.5,.5,1,20),ball:new T.SphereGeometry(.5,14,10),flat:new T.PlaneGeometry()};
  const floorTextureCanvas=surface(1400,1400);
  function mapFor(image){
    const t=new T.CanvasTexture(image); t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
    return t;
  }
  const floorMap=mapFor(floorTextureCanvas);
  const floor=new T.Mesh(geometries.flat,new T.MeshStandardMaterial({map:floorMap,roughness:.99,metalness:0,color:gpu?0xe5e9e6:0xffffff}));
  floor.rotation.x=-Math.PI*.5;floor.receiveShadow=true;
  scene.add(floor);
  let floorKey='';
  const meshes=new Map(), media=new Map(),paints=new Map();
  const pending=new Set();
  let sceneRevision=0, frames=0;
  const sign=plaque('EXIT ➜');
  media.set('@light',{image:sign,map:mapFor(sign)});
  function queue(path,src,model) {
    if(!src || !/^data:(image|model)\//.test(src))return;
    const rec={src};
    media.set(path,rec);
    const load=async()=>{
      let obj,img;
      try{
        if(model)obj=await loadModel(src);
        else { img=new Image();img.src=src;await img.decode() }
      }catch{rec.failed=true;return}
      if(stopped||media.get(path)!==rec){destroyObject(obj);return}
      if(model)rec.model=obj;
      else {rec.image=img;rec.map=mapFor(img)}
      sceneRevision++;
      if(last&&!frames)frames=requestAnimationFrame(()=>{
        frames=0;if(!stopped&&last)draw(...last)
      });
    };
    const task=load();pending.add(task);task.finally(()=>pending.delete(task));
  }
  async function ready(){
    while(pending.size)await Promise.all([...pending]);
    if(frames&&last&&!stopped){cancelAnimationFrame(frames);frames=0;draw(...last)}
  }
  
  function paint(color,key,style){
    if(key?.startsWith('@')&&!media.has(key)){
      const image=zoneTexture(key.startsWith('@door'),Number(key.split(':')[1]));
      media.set(key,{image,map:mapFor(image)});
    }
    const map=media.get(key)?.map;
    const token=[color,map?.uuid,style].join('|');
    let record=paints.get(token);
    if(!record) {
      const metallic=style==='metal';
      const m=map ? new T.MeshBasicMaterial({map,alphaTest:.30,side:T.DoubleSide})
          :new T.MeshStandardMaterial({color,metalness:metallic ? .5 : .04,roughness:style==='gloss' ? .21 : metallic ? .43 : style==='fabric' ? .99 : .78});
      record={m};paints.set(token,record);
    }
    return record.m;
  }
  function sync(s,hideZones) {
    const used=new Set();
    const keep=(key,isModel=false)=>{
      const data=s.assets[key];
      if(!key||typeof data!=='string'||key.startsWith('@'))return;
      used.add(key);
      const rec=media.get(key);
      if(rec?.src===data)return;
      if(rec){rec.map?.dispose();destroyObject(rec.model);sceneRevision++}
      queue(key,data,isModel);
    };
    keep(s.photo?.src);
    for(const o of s.items){
      keep(o.art);keep(o.model,true);
      if(o.faces)for(const key of o.faces)keep(key);
    }
    for(const [k,rec] of media)if(!used.has(k)&&!k.startsWith('@')){
      rec.map?.dispose();destroyObject(rec.model);media.delete(k);sceneRevision++;
    }
    const {w,d}=s.venue, size=Math.max(w,d,s.venue.h);
    const key=[w,d,s.grid,s.light,s.sunAngle,s.sunHeight,hideZones,...s.items.filter(o=>o.y<.06).map(o=>[o.type,o.x,o.z,o.w,o.d,o.h,o.rot,o.buffer].join(','))].join('|');
    if(key!==floorKey){
      groundPaint(floorTextureCanvas.getContext('2d'),s,floorTextureCanvas.width,floorTextureCanvas.height,!!cpu,hideZones);
      floorMap.needsUpdate=true;floorKey=key;
    }
    floor.visible=!media.get(s.photo?.src)?.image;
    floor.scale.set(w,d,1);floor.position.set(w/2,-.002,d/2);
    sun.position.set(w/2,0,d/2).addScaledVector(angles(s),size*1.5);
    sun.target.position.set(w/2,0,d/2);sun.intensity=s.light*2.08;
    Object.assign(sun.shadow.camera,{left:-size,right:size,top:size,bottom:-size,near:.1,far:4*size});
    sun.shadow.camera.updateProjectionMatrix();
    const ids=new Set();
    for(const o of s.items) {
      ids.add(o.id);
      const signature=[sceneRevision,o.w,o.d,o.h,o.type,o.color,o.material,o.art,o.model,...(o.faces||[])].join(':');
      let node=meshes.get(o.id);
      if(!node||node.userData.signature!==signature) {
        if(node)scene.remove(node);
        node=buildItem(o,{...geometries,paint},media.get(o.model)?.model);
        node.userData={signature,id:o.id};
        meshes.set(o.id,node);scene.add(node);
      }
      node.visible=!(hideZones&&(o.type==='noGo'||o.type==='exit'));
      node.position.set(o.x,o.y||0,o.z);
      node.rotation.y=(o.rot||0)*deg;
    }
    for(const [id,obj] of meshes)if(!ids.has(id)){scene.remove(obj);meshes.delete(id)}
    if(paints.size>40) {
      const visible=new Set();
      scene.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material))visible.add(m)});
      const visibleMaps=new Set([...visible].map(m=>m.map));
      for(const [k,rec] of media)if(k.startsWith('@')&&k!=='@light'&&!visibleMaps.has(rec.map)){
        rec.map.dispose();media.delete(k)
      }
      for(const [k,r] of paints)if(!visible.has(r.m)){r.m.dispose();paints.delete(k)}
    }
    scene.updateMatrixWorld(true);
  }
  function draw(s,view,selected,problems,clean=false,dragging=false){
    if(stopped)return;
    last=[s,view,selected,problems,clean];
    const width=canvas.width,height=canvas.height;
    if(!width||!height)return;
    sync(s,clean&&!s.grid);
    cameraFor(camera,s,view||{},width/height);
    const bg=ctx.createLinearGradient(0,0,width,height);
    bg.addColorStop(0,'#f5f7f6');bg.addColorStop(1,'#dce6e5');
    ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
    const photo=s.photo,img=media.get(photo?.src)?.image;
    if(img) {
      const scale=Math.max(width/img.width,height/img.height)*(photo.scale||1),w=img.width*scale,h=img.height*scale;
      ctx.save();ctx.globalAlpha=photo.opacity??1;
      ctx.drawImage(img,(width-w)/2+width*(photo.x||0),(height-h)/2+height*(photo.y||0),w,h);
      ctx.restore();
    }
    if(gpu) {
      try {
        if(gpu.getContext().isContextLost())throw Error('WebGL lost');
        if(gpu.domElement.width!==width||gpu.domElement.height!==height)gpu.setSize(width,height,false);
        gpu.render(scene,camera);
        ctx.drawImage(gpu.domElement,0,0);
      }catch{
        gpu.dispose();gpu=null;cpu=cpuRenderer();floor.material.color.set(0xffffff);floorKey='';
      }
    }
    if(cpu) {
      clearTimeout(settle);
      const aa=width*height<850000;
      const scale=dragging?Math.min(1,540/Math.max(width,height)):aa&&(finalPass||clean)?2:1;
      ctx.drawImage(cpu.draw(scene,camera,Math.round(width*scale),Math.round(height*scale),s.light??1),0,0,width,height);
      if(aa&&!dragging&&!clean&&!finalPass)settle=setTimeout(()=>{
        if(!stopped&&last){finalPass=true;try{draw(...last)}finally{finalPass=false}}
      },180);
    }
    if(!clean)overlay(ctx,camera,s,width,height,selected,problems);
  }
  function cast(x,y){
    ndc.set(2*x/canvas.width-1,1-2*y/canvas.height);
    ray.setFromCamera(ndc,camera);
  }
  function pick(x,y){
    cast(x,y);
    const hit=ray.intersectObjects([...meshes.values()].filter(node=>node.visible),true)[0];
    if(!hit)return null;
    let obj=hit.object;
    while(obj.parent&&obj.parent!==scene)obj=obj.parent;
    return obj.userData.id||null;
  }
  function ground(x,y,planeY=0){
    cast(x,y);
    const p=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-planeY),new T.Vector3());
    return p?{x:p.x,z:p.z}:null;
  }
  function pause() {
    last=null;
    clearTimeout(settle);
    if(frames)cancelAnimationFrame(frames);
    frames=0;
  }
  async function rayImage(s,view,out,progress,signal){
    pause();
    const clean={...s,grid:false};
    sync(clean,true);await ready();sync(clean,true);
    if(signal.aborted)return;
    if([...media.values()].some(r=>r.failed))throw Error('素材載入失敗，請檢查圖稿或模型');
    cameraFor(camera,clean,view,out.width/out.height);
    const g=out.getContext('2d'),W=out.width,H=out.height;
    const bg=g.createLinearGradient(0,0,W,H);
    bg.addColorStop(0,'#f5f7f6');bg.addColorStop(1,'#dce6e5');g.fillStyle=bg;g.fillRect(0,0,W,H);
    const p=s.photo,img=media.get(p?.src)?.image;
    if(img){
      const scale=Math.max(W/img.width,H/img.height)*p.scale,w=img.width*scale,h=img.height*scale;
      g.save();g.globalAlpha=p.opacity;g.drawImage(img,(W-w)/2+W*p.x,(H-h)/2+H*p.y,w,h);g.restore()
    }
    const {trace}=await import('./ray.js');
    if(signal.aborted)return;
    const old=floor.material;
    floor.material=new T.MeshStandardMaterial({color:0xe5e9e6,roughness:.84});
    try{await trace(scene,camera,out,progress,signal)}
    finally{floor.material.dispose();floor.material=old;floorKey=''}
  }
  function dispose(){
    pause();stopped=true;
    for(const rec of media.values()){rec.map?.dispose();destroyObject(rec.model)}
    for(const {m} of paints.values())m.dispose();
    for(const geo of Object.values(geometries))geo.dispose();
    floorMap.dispose();floor.material.dispose();scene.clear();
    media.clear();meshes.clear();paints.clear();sun.shadow.dispose();
    gpu?.dispose();cpu?.dispose();
  }
  return {draw,pick,ground,dispose,ready,rayImage,pause,get engine(){return gpu?'WebGL':'CPU'}};
}
