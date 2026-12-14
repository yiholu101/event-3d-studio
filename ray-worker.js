// CPU ray tracing. Split a bounded-volume hierarchy on triangle centroids.
// Keep triangles in a shared flat buffer and partition an index instead.
function hierarchy(t,n){
  const order=new Uint32Array(n);
  const centers=new Float32Array(n*3);
  for(let i=0;i<n;i++){
    order[i]=i*25;
    for(let k=0;k<3;k++){
      const j=i*25+k;
      centers[i*3+k]=t[j]+(t[j+3]+t[j+6])/3;
    }
  }
  const nodes=[];
  function build(lo,hi,level) {
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
    let a=Infinity,b=Infinity,c=Infinity,d=-Infinity,e=-Infinity,f=-Infinity;
    for(let i=lo;i<hi;i++){
      const j=order[i], m=j/25*3;
      const x=t[j],y=t[j+1],z=t[j+2];
      x0=Math.min(x0,x,x+t[j+3],x+t[j+6]);x1=Math.max(x1,x,x+t[j+3],x+t[j+6]);
      y0=Math.min(y0,y,y+t[j+4],y+t[j+7]);y1=Math.max(y1,y,y+t[j+4],y+t[j+7]);
      z0=Math.min(z0,z,z+t[j+5],z+t[j+8]);z1=Math.max(z1,z,z+t[j+5],z+t[j+8]);
      a=Math.min(a,centers[m]);d=Math.max(d,centers[m]);
      b=Math.min(b,centers[m+1]);e=Math.max(e,centers[m+1]);
      c=Math.min(c,centers[m+2]);f=Math.max(f,centers[m+2]);
    }
    const index=nodes.length;
    const node={x0:x0-1e-6,y0:y0-1e-6,z0:z0-1e-6,x1:x1+1e-6,y1:y1+1e-6,z1:z1+1e-6,lo,hi,axis:-1,left:0,right:0};
    nodes.push(node);
    if(hi-lo<=5||level>=38)return index;
    const axis=d-a>e-b?(d-a>f-c?0:2):(e-b>f-c?1:2);
    const cut=axis===0?(a+d)*.5:axis===1?(b+e)*.5:(c+f)*.5;
    let mid=lo;
    for(let i=lo;i<hi;i++){
      if(centers[order[i]/25*3+axis]<cut){
        const u=order[mid];order[mid++]=order[i];order[i]=u;
      }
    }
    if(mid===lo||mid===hi)mid=(lo+hi)>>1;
    node.axis=axis;
    node.left=build(lo,mid,level+1);
    node.right=build(mid,hi,level+1);
    return index;
  }
  build(0,n,0);
  return {nodes,order};
}
const clamp=x=>x<0?0:x>1?1:x;
const wrap=(x,mode)=>mode===1000 ? x-Math.floor(x) : mode===1002 ? 1-Math.abs(x-Math.floor(x/2)*2-1) : clamp(x);
const linear=new Float32Array(256);
for(let i=0;i<256;i++)linear[i]=i<=10?i/3294.6:Math.pow((i/255+.055)/1.055,2.4);
function srgb(x){
  if(x>.86)x=.86+.14*(1-Math.exp(-7.142857*(x-.86)));
  return x<=.0031308?3294.6*x:269.025*Math.pow(x,1/2.4)-14.025;
}
function kernel({data,width,height}){
  const {tris:t,n,materials,images,cam}=data;
  const {nodes,order}=hierarchy(t,n);
  const stack=new Int32Array(50);
  const sun=data.sun||{dir:[-.48,.8,.36],color:[1,.96,.91],power:2.08};
  const sky=data.sky||{top:[1,1,1],bottom:[.72,.8,.9],power:1.85};
  const [sx,sy,sz]=sun.dir;
  const [lr,lg,lb]=sun.color;
  const power=sun.power*.343, fill=sky.power*.289;
  const M=cam.matrix, P=cam.projection;
  const near=cam.near||.01,far=cam.far||1e5;
  const dx=2/(P[0]*width),dy=2/(P[5]*height);
  const vx=cam.ortho?P[12]:-P[8],vy=cam.ortho?P[13]:-P[9];
  const ul=(-1-vx)/P[0],vt=(1-vy)/P[5];
  let hitU,hitV,dist;
  // Möller–Trumbore, two-sided. Transparent pixels do not cast solid shadows.
  function ray(ox,oy,oz,x,y,z,min,max,any,exclude){
    let sp=1,id=-1,closest=max;
    const rx=x?1/x:1e30,ry=y?1/y:1e30,rz=z?1/z:1e30;
    stack[0]=0;
    while(sp){
      const node=nodes[stack[--sp]];
      const l1=(node.x0-ox)*rx,h1=(node.x1-ox)*rx;
      let enter=Math.max(min,Math.min(l1,h1)),exit=Math.min(closest,Math.max(l1,h1));
      if(exit<enter)continue;
      const l2=(node.y0-oy)*ry,h2=(node.y1-oy)*ry;
      enter=Math.max(enter,Math.min(l2,h2));exit=Math.min(exit,Math.max(l2,h2));
      if(exit<enter)continue;
      const l3=(node.z0-oz)*rz,h3=(node.z1-oz)*rz;
      if(Math.min(exit,Math.max(l3,h3))<Math.max(enter,Math.min(l3,h3)))continue;
      if(node.axis>=0){
        const forward=(node.axis===0?x:node.axis===1?y:z)>0;
        stack[sp++]=forward?node.right:node.left;
        stack[sp++]=forward?node.left:node.right;
        continue;
      }
      for(let i=node.lo;i<node.hi;i++){
        const j=order[i];
        if(j===exclude)continue;
        const ax=t[j+3],ay=t[j+4],az=t[j+5],bx=t[j+6],by=t[j+7],bz=t[j+8];
        const px=y*bz-z*by,py=z*bx-x*bz,pz=x*by-y*bx;
        const det=ax*px+ay*py+az*pz;
        if(Math.abs(det)<1e-11)continue;
        const tx=ox-t[j],ty=oy-t[j+1],tz=oz-t[j+2],inv=1/det;
        const u=(tx*px+ty*py+tz*pz)*inv;
        if(u<0||u>1)continue;
        const qx=ty*az-tz*ay,qy=tz*ax-tx*az,qz=tx*ay-ty*ax;
        const v=(x*qx+y*qy+z*qz)*inv;
        if(v<0||u+v>1)continue;
        const w=(bx*qx+by*qy+bz*qz)*inv;
        if(w<min||w>=closest)continue;
        const mat=materials[t[j+24]];
        if(mat.map>=0){
          const img=images[mat.map];
          const ix=wrap(t[j+18]+u*t[j+20]+v*t[j+22],img.wrapS);
          const iy=wrap(t[j+19]+u*t[j+21]+v*t[j+23],img.wrapT);
          const p=(Math.min(img.h-1,iy*img.h|0)*img.w+Math.min(img.w-1,ix*img.w|0))*4;
          if(img.data[p+3]<255*mat.alpha)continue;
        }
        if(any)return j;
        id=j;closest=w;hitU=u;hitV=v;
      }
    }
    dist=closest;return id;
  }
  const rgb=new Float64Array(3),temp=new Float64Array(3);
  function sampleTexture(img,u,v,out){
    const x=wrap(u,img.wrapS)*(img.w-1), y=wrap(v,img.wrapT)*(img.h-1);
    const a=x|0,b=y|0,fx=x-a,fy=y-b;
    const p=4*(a+b*img.w), q=p+4*(a+1<img.w?1:0),off=b+1<img.h?4*img.w:0;
    const D=img.data;
    for(let i=0;i<3;i++){
      const s=p+i,j=q+i;
      out[i]*=(linear[D[s]]*(1-fx)+linear[D[j]]*fx)*(1-fy)+(linear[D[s+off]]*(1-fx)+linear[D[j+off]]*fx)*fy;
    }
  }
  // Deterministic per-sample low discrepancy directions.
  const dirs=new Float32Array(3*256);
  for(let k=0;k<256;k++){
    const z=(k+.5)/128-1,r=Math.sqrt(1-z*z),angle=k*2.39996322973;
    dirs[3*k]=Math.cos(angle)*r;dirs[3*k+1]=Math.sin(angle)*r;dirs[3*k+2]=z;
  }
  const epsilon=.00008;
  function shade(id,ox,oy,oz,x,y,z,seed,secondary,out){
    const tHit=dist,u=hitU,v=hitV,w=1-u-v;
    const mat=materials[t[id+24]];
    out[0]=mat.color[0];out[1]=mat.color[1];out[2]=mat.color[2];
    if(mat.map>=0)sampleTexture(images[mat.map],t[id+18]+u*t[id+20]+v*t[id+22],t[id+19]+u*t[id+21]+v*t[id+23],out);
    if(mat.unlit)return;
    let nx=t[id+9]*w+t[id+12]*u+t[id+15]*v;
    let ny=t[id+10]*w+t[id+13]*u+t[id+16]*v;
    let nz=t[id+11]*w+t[id+14]*u+t[id+17]*v;
    if(nx*nx+ny*ny+nz*nz<1e-10){
      nx=t[id+4]*t[id+8]-t[id+5]*t[id+7];
      ny=t[id+5]*t[id+6]-t[id+3]*t[id+8];
      nz=t[id+3]*t[id+7]-t[id+4]*t[id+6];
    }
    const inverse=(nx*x+ny*y+nz*z>0?-1:1)/Math.sqrt(nx*nx+ny*ny+nz*nz||1);
    nx*=inverse;ny*=inverse;nz*=inverse;
    const px=ox+tHit*x+nx*epsilon,py=oy+tHit*y+ny*epsilon,pz=oz+tHit*z+nz*epsilon;
    const cos=clamp(-nx*x-ny*y-nz*z);
    const nDotL=Math.max(0,sx*nx+sy*ny+sz*nz);
    let diffuse=0,specular=0;
    const metal=mat.metal, rough=mat.rough;
    const mx=x+2*cos*nx,my=y+2*cos*ny,mz=z+2*cos*nz;
    let rand=3*(seed&255);
    if(nDotL>0&&power>0){
      const lx=sx+.042*dirs[rand],ly=sy+.042*dirs[rand+1],lz=sz+.042*dirs[rand+2];
      if(ray(px,py,pz,lx,ly,lz,epsilon,far,true,id)<0){
        diffuse=nDotL*power;
        const shine=clamp(mx*lx+my*ly+mz*lz);
        specular=power*(.028+metal*.27+(1-rough)*.11)*Math.pow(shine,4+58*(1-rough));
      }
    }
    let occlusion=1;
    if(!secondary){
      rand=3*((seed*119+43)&255);
      const ax=nx+dirs[rand],ay=ny+dirs[rand+1],az=nz+dirs[rand+2];
      const length=Math.sqrt(ax*ax+ay*ay+az*az);
      if(length>.02&&ray(px,py,pz,ax,ay,az,epsilon,.66/length,false,id)>=0)occlusion-=.49*(1-dist*length/.66);
    }
    const ambient=fill*occlusion;
    const above=.5+.5*ny;
    const rr=out[0],gg=out[1],bb=out[2];
    const kd=1-metal*.42;
    out[0]=rr*kd*(ambient*(sky.top[0]*above+sky.bottom[0]*(1-above))+diffuse*lr)+specular*lr+mat.emission[0];
    out[1]=gg*kd*(ambient*(sky.top[1]*above+sky.bottom[1]*(1-above))+diffuse*lg)+specular*lg+mat.emission[1];
    out[2]=bb*kd*(ambient*(sky.top[2]*above+sky.bottom[2]*(1-above))+diffuse*lb)+specular*lb+mat.emission[2];
    if(secondary)return;
    // One physically intersected reflection bounce for polished or metal surfaces.
    if((rough<.65||metal>.12)&&cos>0){
      const amount=Math.min(.9,(.08+metal*.63+(1-cos)**5*.52)*(1-.55*rough));
      const spread=rough*rough*.26;
      const rx=mx+dirs[rand]*spread,ry=my+dirs[rand+1]*spread,rz=mz+dirs[rand+2]*spread;
      const inv=1/Math.sqrt(rx*rx+ry*ry+rz*rz);
      const q=ray(px,py,pz,rx*inv,ry*inv,rz*inv,epsilon,far,false,id);
      if(q>=0)shade(q,px,py,pz,rx*inv,ry*inv,rz*inv,seed+23,true,temp);
      else {temp[0]=.48+.25*ry;temp[1]=.54+.24*ry;temp[2]=.59+.24*ry}
      out[0]=out[0]*(1-amount)+temp[0]*amount*(1-metal+metal*rr);
      out[1]=out[1]*(1-amount)+temp[1]*amount*(1-metal+metal*gg);
      out[2]=out[2]*(1-amount)+temp[2]*amount*(1-metal+metal*bb);
    }
    if(mat.trans<1){
      const q=ray(px,py,pz,x,y,z,epsilon*2,far,false,id);
      if(q>=0){
        shade(q,px,py,pz,x,y,z,seed+71,true,temp);
        for(let i=0;i<3;i++)out[i]=out[i]*mat.trans+temp[i]*(1-mat.trans);
      }
    }
  }
  const jitterX=[.125,.625,.375,.875],jitterY=[.375,.125,.875,.625];
  return function stripe(start,rows){
    const rgba=new Uint8ClampedArray(width*rows*4);
    for(let j=start;j<start+rows;j++)for(let i=0;i<width;i++){
      let r=0,g=0,b=0,hits=0;
      const base=((i&3)+4*(j&3))*4+((i>>2)*229+(j>>2)*127);
      for(let k=0;k<4;k++){
        const u=ul+(i+jitterX[k])*dx,v=vt-(j+jitterY[k])*dy;
        let ox=M[12],oy=M[13],oz=M[14],x=-M[8],y=-M[9],z=-M[10];
        const xx=M[0]*u+M[4]*v, yy=M[1]*u+M[5]*v, zz=M[2]*u+M[6]*v;
        if(cam.ortho){ox+=xx;oy+=yy;oz+=zz}
        else {x+=xx;y+=yy;z+=zz}
        const iv=1/Math.sqrt(x*x+y*y+z*z);
        x*=iv;y*=iv;z*=iv;
        const id=ray(ox,oy,oz,x,y,z,near/iv,far/iv,false,-1);
        if(id<0)continue;
        shade(id,ox,oy,oz,x,y,z,base+67*k,false,rgb);
        hits++;r+=rgb[0];g+=rgb[1];b+=rgb[2];
      }
      if(hits){
        const l=4*((j-start)*width+i);
        rgba[l]=srgb(r/hits);rgba[l+1]=srgb(g/hits);rgba[l+2]=srgb(b/hits);rgba[l+3]=255*hits/4;
      }
    }
    return rgba;
  };
}

export async function renderRows(options,send,cooperative=false){
  const {index,workers,height}=options;
  const stripe=kernel(options),size=cooperative?3:12;
  for(let y=index*size;y<height;y+=workers*size){
    const rows=Math.min(height-y,size);
    send({y,rows,rgba:stripe(y,rows)});
    if(cooperative)await new Promise(resolve=>setTimeout(resolve,0));
  }
}
if(typeof document==='undefined' && typeof self!=='undefined')self.onmessage=async e=>{
  try{
    await renderRows(e.data,block=>self.postMessage(block,[block.rgba.buffer]));
    self.postMessage({done:true});
  }catch(error){self.postMessage({error:error.message||'無法完成算圖'})}
};
