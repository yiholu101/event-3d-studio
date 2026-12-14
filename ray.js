// Take an immutable, world-space snapshot. No image or mesh leaves this device.
const abortError=()=>new DOMException('已取消光線追蹤','AbortError');

function snapshot(scene,camera){
  const T=globalThis.THREE;
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  const meshes=[],materials=[],images=[],slots=new Map(),texSlots=new Map();
  let size=0, count=0, sun=null, sky=null;
  scene.traverseVisible(o=>{
    if(o.isDirectionalLight && !sun) {
      o.target.updateMatrixWorld(true);
      sun={dir:o.getWorldPosition(new T.Vector3()).sub(o.target.getWorldPosition(new T.Vector3())).normalize().toArray(),
        color:o.color.toArray(),power:o.intensity};
    }else if(o.isHemisphereLight && !sky){
      sky={top:o.color.toArray(),bottom:o.groundColor.toArray(),power:o.intensity};
    }else if(o.isMesh && o.geometry?.attributes?.position){
      const geometry=o.geometry;
      const faces=Math.floor((geometry.index||geometry.attributes.position).count/3);
      count+=faces*(o.isInstancedMesh?o.count:1);meshes.push(o);
    }
  });
  // Fail explicitly before large allocations on mobile devices.
  if(count>650000)throw Error('精細渲染的三角面超過 65 萬，請先簡化模型');
  const tris=new Float32Array(count*25);
  function texture(map){
    if(!map?.image?.width)return -1;
    if(texSlots.has(map))return texSlots.get(map);
    const img=map.image, scale=Math.min(1,2048/Math.max(img.width,img.height));
    const w=Math.max(1,Math.round(img.width*scale)),h=Math.max(1,Math.round(img.height*scale));
    size+=w*h*4;
    if(size>96*1024*1024)throw Error('貼圖暫存超過 96 MB，請縮小或減少貼圖');
    const scratch=document.createElement('canvas');
    scratch.width=w;scratch.height=h;
    const ctx=scratch.getContext('2d',{willReadFrequently:true});
    if(ArrayBuffer.isView(img.data)){
      const raw=document.createElement('canvas');raw.width=img.width;raw.height=img.height;
      const rc=raw.getContext('2d'), rgba=rc.createImageData(raw.width,raw.height);
      if(img.data.length!==rgba.data.length)throw Error('貼圖須為 RGBA 格式');
      rgba.data.set(img.data);rc.putImageData(rgba,0,0);
      ctx.drawImage(raw,0,0,w,h);
      raw.width=raw.height=1;
    }else ctx.drawImage(img,0,0,w,h);
    const i=images.length;
    images.push({w,h,data:ctx.getImageData(0,0,w,h).data,wrapS:map.wrapS,wrapT:map.wrapT});
    scratch.width=scratch.height=1;
    texSlots.set(map,i);return i;
  }
  function material(m){
    if(!slots.has(m)){
      const map=texture(m.map);
      slots.set(m,materials.length);
      materials.push({color:m.color?.toArray()||[1,1,1],map,
        rough:m.roughness??.84,metal:m.metalness??0,alpha:m.alphaTest||.15,unlit:!!m.isMeshBasicMaterial,
        trans:m.transparent?m.opacity:1, emission:m.emissive?.clone().multiplyScalar(m.emissiveIntensity||0).toArray()||[0,0,0]});
    }
    return slots.get(m);
  }
  const v=new T.Vector3(),uv=new T.Vector2(),normal=new T.Matrix3(),matrix=new T.Matrix4();
  let n=0;
  for(const mesh of meshes) {
    const g=mesh.geometry,attr=g.attributes,idx=g.index, total=(idx||attr.position).count;
    const groups=Array.isArray(mesh.material)?g.groups:[{start:0,count:total}];
    for(let k=0;k<(mesh.isInstancedMesh?mesh.count:1);k++){
      if(mesh.isInstancedMesh){mesh.getMatrixAt(k,matrix);matrix.premultiply(mesh.matrixWorld)}
      else matrix.copy(mesh.matrixWorld);
      normal.getNormalMatrix(matrix);
      for(const group of groups){
        const mat=Array.isArray(mesh.material)?mesh.material[group.materialIndex]:mesh.material;
        if(!mat?.visible||mat.opacity<=0)continue;
        const mi=material(mat),map=mat.map;
        if(map?.matrixAutoUpdate)map.updateMatrix();
        const stop=Math.min(total,group.start+group.count,g.drawRange.start+g.drawRange.count);
        for(let j=Math.max(group.start,g.drawRange.start);j+2<stop;j+=3) {
          const base=n*25;
          if(base>=tris.length)throw Error('模型網格分組不完整');
          for(let t=0;t<3;t++){
            const i=idx?idx.getX(j+t):j+t;
            v.fromBufferAttribute(attr.position,i).applyMatrix4(matrix).toArray(tris,base+t*3);
            if(attr.normal)v.fromBufferAttribute(attr.normal,i).applyMatrix3(normal).normalize().toArray(tris,base+9+t*3);
            if(attr.uv&&map){
              uv.fromBufferAttribute(attr.uv,i).applyMatrix3(map.matrix);
              tris[base+18+t*2]=uv.x;tris[base+19+t*2]=map.flipY?1-uv.y:uv.y;
            }
          }
          tris[base+24]=mi;
          // Edge vectors and UV gradients for barycentric intersections.
          for(let i=0;i<3;i++){tris[base+3+i]-=tris[base+i];tris[base+6+i]-=tris[base+i]}
          for(let i=0;i<2;i++){tris[base+20+i]-=tris[base+18+i];tris[base+22+i]-=tris[base+18+i]}
          n++;
        }
      }
    }
  }
  const cam={matrix:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),ortho:!!camera.isOrthographicCamera,
    near:camera.near,far:camera.far};
  return {tris,n,materials,images,sun,sky,cam,size:size+tris.byteLength};
}

export async function trace(scene,camera,canvas,onProgress=()=>{},signal){
  if(signal?.aborted)throw abortError();
  onProgress(0);
  const width=canvas.width,height=canvas.height,ctx=canvas.getContext('2d');
  if(!(width>0&&height>0))throw Error('輸出尺寸錯誤');
  const data=snapshot(scene,camera);
  if(!data.n){onProgress(1);return canvas}
  const result=ctx.getImageData(0,0,width,height), pixels=result.data;
  const parallel=Math.min(4,Math.max(1,(globalThis.navigator?.hardwareConcurrency||3)-1),
      Math.max(1,Math.floor(62000000/(data.size*1.4+data.n*64+1000000))));
  let finished=0;
  const report=rows=>{finished+=rows;onProgress(Math.min(.995,finished/height))};
  const write=({y,rgba})=>{
    const offset=4*y*width;
    for(let i=0;i<rgba.length;i+=4){
      const a=rgba[i+3]/255;
      if(!a)continue;
      const j=offset+i, b=(1-a)*pixels[j+3]/255, weight=1/(a+b);
      for(let k=0;k<3;k++)pixels[j+k]=(a*rgba[i+k]+b*pixels[j+k])*weight;
      pixels[j+3]=(a+b)*255;
    }
  };
  const config={data,width,height};
  async function runLocal(){
    const {renderRows}=await import('./ray-worker.js');
    await renderRows({...config,index:0,workers:1},block=>{
      if(signal?.aborted)throw abortError();
      write(block);report(block.rows);
    },true);
  }
  if(typeof Worker==='undefined')await runLocal();
  else{
    const active=[];
    let fallback=false;
    try{
      await new Promise((resolve,reject)=>{
        let done=0;
        const abort=()=>reject(abortError());
        signal?.addEventListener('abort',abort,{once:true});
        active.cleanup=()=>signal?.removeEventListener('abort',abort);
        for(let index=0;index<parallel;index++){
          const worker=new Worker(new URL('./ray-worker.js',import.meta.url),{type:'module'});
          active.push(worker);
          worker.onerror=e=>{e.preventDefault();reject(Error(e.message||'背景算圖無法啟動'))};
          worker.onmessage=e=>{
            const msg=e.data;
            if(msg.error)return reject(Error(msg.error));
            if(msg.done){if(++done===parallel)resolve();return}
            try{write(msg);report(msg.rows)}catch(err){reject(err)}
          };
          worker.postMessage({...config,index,workers:parallel});
        }
      });
    }catch(e){
      if(signal?.aborted||finished)throw e;
      fallback=true;
    }finally{
      active.cleanup?.();for(const worker of active)worker.terminate();
    }
    if(fallback)await runLocal();
  }
  if(signal?.aborted)throw abortError();
  ctx.putImageData(result,0,0);
  onProgress(1);return canvas;
}
