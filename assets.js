// Everything in the project travels as self-contained, base64 data URLs.
// SVG is interpreted as path geometry. It is never inserted into the page.
const T = globalThis.THREE;
const GLTF = 'model/gltf+json', SVG = 'image/svg+xml', MAX = 32 * 1024 ** 2;
const formats = ['image/png', 'image/jpeg', 'image/webp'];
const text = bytes => new TextDecoder().decode(bytes);
const fail = message => { throw new Error(message) };
function toURI(data, mime) {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  let binary = '';
  for (let i=0; i<bytes.length; i+=16384)
    binary += String.fromCharCode(...bytes.subarray(i,i+16384));
  return 'data:' + mime + ';base64,' + btoa(binary);
}
function fromURI(data) {
  if (typeof data !== 'string' || data.length > MAX * 2.5) fail('素材過大或格式錯誤');
  const match = /^data:([\w.+-]+\/[\w.+-]+);base64,/i.exec(data);
  if (!match) fail('請使用內嵌的本機素材');
  const base64 = data.slice(match[0].length);
  let bytes;
  if (Uint8Array.fromBase64) bytes = Uint8Array.fromBase64(base64);
  else {
    const binary = atob(base64);
    bytes = new Uint8Array(binary.length);
    for (let i=0; i<binary.length; i++) bytes[i] = binary.charCodeAt(i);
  }
  return {mime:match[1].toLowerCase(), bytes};
}
function imageMime(a){
  const header = String.fromCharCode(...a.subarray(0,12));
  if (header.startsWith('\x89PNG\r\n\x1a\n')) return formats[0];
  if (header.startsWith('\xff\xd8\xff')) return formats[1];
  if (header.startsWith('RIFF') && header.slice(8)==='WEBP') return formats[2];
  fail('圖片請使用 PNG、JPG 或 WebP 格式');
}

// Illustrator's default .st0, .st1 … classes otherwise lose their colour
// when an SVG is parsed as a detached XML document on some browsers.
function inlinePaint(doc) {
  const rules = new Map();
  const paint = /^(fill(-opacity|-rule)?|stroke(-opacity|-width|-linecap|-linejoin|-miterlimit)?|opacity|visibility|display)$/i;
  for (const style of doc.querySelectorAll('style')) {
    const css = style.textContent.replace(/\/\*[\s\S]*?\*\//g,'');
    for(const block of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      for(const selector of block[1].split(',').map(s=>s.trim())) {
        if(!/^[.#]?[\w-]+$/.test(selector)) continue;
        const props = rules.get(selector) || new Map();
        for(const item of block[2].split(';')) {
          const [key,value] = item.split(':').map(t=>t.trim());
          if(paint.test(key)&&value) props.set(key.toLowerCase(),value);
        }
        rules.set(selector,props);
      }
    }
    style.remove();
  }
  for(const node of doc.querySelectorAll('*')) {
    for(const key of [node.localName,...Array.from(node.classList,c=>'.'+c),'#'+node.id])
      for(const [name,value] of rules.get(key)||[]) node.setAttribute(name,value);
    if(node.getAttribute('display')==='none' || node.style?.display==='none') node.remove();
  }
}

function readSVG(bytes) {
  if (bytes.length > 2*1024**2) fail('SVG 超過 2 MB，請先簡化向量節點');
  const src = text(bytes).replace(/<\?xml\s+[^?]*\?>/i,'')
    .replace(/<!DOCTYPE\s+svg\s+PUBLIC\s+"-\/\/W3C\/\/DTD SVG [0-9.]+\/\/EN"\s+"https?:\/\/www\.w3\.org\/[^"]+">/i,'');
  if (/<!DOCTYPE|<!ENTITY|<\?|@import|url\s*\(|javascript:|expression\s*\(/i.test(src))
    fail('SVG 不支援外部參照、漸層或特效，請展開外觀後另存純 SVG');
  const doc = new DOMParser().parseFromString(src, 'image/svg+xml');
  if (doc.documentElement.localName !== 'svg' || doc.querySelector('parsererror')) fail('SVG 結構錯誤');
  const nodes = doc.querySelectorAll('*');
  if (nodes.length > 3000) fail('向量物件過多，請簡化為 3000 個以下');
  for (const node of nodes) {
    if (!/^(svg|g|path|rect|circle|ellipse|line|polygon|polyline|defs|style|title|desc)$/.test(node.localName) ||
        (node.namespaceURI && node.namespaceURI!=='http://www.w3.org/2000/svg'))
      fail('請將文字轉外框、移除圖片與特效，另存純路徑 SVG');
    if (node.localName === 'style' && /[\\@]/.test(node.textContent)) fail('SVG 樣式含不支援的參照');
    for (const attr of node.attributes)
      if (/^(on|href$|src$|base$)/i.test(attr.localName) || /\\/.test(attr.value)) fail('SVG 含不支援的動作或參照');
  }
  inlinePaint(doc);
  return new XMLSerializer().serializeToString(doc.documentElement);
}

// A stroke-only sign needs a back surface and edges even when no path is filled.
function solidStroke(surface) {
  if (!surface || !surface.attributes.position?.count) return;
  const rim = new T.EdgesGeometry(surface,1);
  const a = surface.attributes.position.array;
  const e = rim.attributes.position.array;
  const out = new Float32Array(2*a.length + 3*e.length);
  out.set(a); out.set(a,a.length);
  for(let j=a.length+2; j<2*a.length; j+=3) out[j] = 1;
  for(let i=0; i<e.length; i+=6) {
    const [x,y,,u,v] = e.subarray(i,i+6);
    out.set([x,y,0,u,v,0,u,v,1, x,y,0,u,v,1,x,y,1],a.length*2+i*3);
  }
  rim.dispose(); surface.dispose();
  const result = new T.BufferGeometry();
  result.setAttribute('position',new T.BufferAttribute(out,3));
  result.computeVertexNormals();
  return result;
}
async function extrude(xml) {
  const {SVGLoader} = await import('./three-loaders.js');
  const group = new T.Group();
  group.scale.y = -1;
  const {paths} = new SVGLoader().parse(xml);
  let segments = 0;
  function add(geometry, color, opacity, z) {
    if (!geometry || !geometry.attributes.position?.count || opacity <= 0) return;
    const mat = new T.MeshStandardMaterial({color, side:T.DoubleSide, opacity, transparent:opacity < 1, roughness:.6});
    const mesh = new T.Mesh(geometry, mat);
    mesh.position.z = z; group.add(mesh);
  }
  for (const path of paths) {
    const s = path.userData.style;
    if (s.visibility === 'hidden') continue;
    const z = .02*group.children.length/Math.max(1,paths.length);
    const opacity = s.opacity ?? 1;
    for (const sub of path.subPaths) segments += sub.curves.length;
    if (segments > 20000 || path.subPaths.length > 500) fail('SVG 路徑過於複雜，請先簡化節點');
    if (s.fill && s.fill !== 'none') {
      const shapes = SVGLoader.createShapes(path);
      if (shapes.length) add(new T.ExtrudeGeometry(shapes,{depth:1,bevelEnabled:false,curveSegments:8}),
                             path.color, opacity*(s.fillOpacity??1), z);
    }
    if (s.stroke && s.stroke !== 'none' && s.strokeWidth > 0)
      for (const sub of path.subPaths)
        add(solidStroke(SVGLoader.pointsToStroke(sub.getPoints(8),s)), s.stroke, opacity*(s.strokeOpacity??1), z+.0001);
  }
  const size = bounds(group);
  const scale = 1 / Math.max(size.x,size.y);
  group.scale.set(scale,-scale,.03/(size.z||1));
  return group;
}
function json(bytes) {
  return JSON.parse(text(bytes), (key,value) =>
    ['__proto__','constructor','prototype'].includes(key) ? undefined : value);
}
function readGLB(bytes) {
  const view = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const word = offset => view.getUint32(offset,true);
  if (bytes.length<20 || word(0)!==0x46546c67 || word(4)!==2 || word(8)!==bytes.length || word(16)!==0x4E4F534A)
    fail('請選擇 GLB 2.0 檔');
  const split = 20 + word(12);
  const doc = json(bytes.subarray(20,split));
  if (split < bytes.length && doc.buffers?.[0] && doc.buffers[0].uri == null) {
    if (split+8>bytes.length || word(split+4)!==0x004E4942 || split+8+word(split)>bytes.length) fail('GLB 二進位資料不完整');
    doc.buffers[0].uri = toURI(bytes.subarray(split+8,split+8+word(split)), 'application/octet-stream');
  }
  return doc;
}
async function embed(doc, files) {
  let total = 0;
  for (const part of [...(doc.buffers||[]),...(doc.images||[])]) {
    if (!part.uri || /^data:/i.test(part.uri)) continue;
    const path = decodeURIComponent(part.uri);
    if (/^([a-z][\w+.-]*:|\/|\\)/i.test(path)) fail('模型含外部網址，請改用本機材質');
    const name = path.split(/[\\/]/).pop();
    const matches = files.filter(f => f.name === name);
    if (matches.length !== 1) fail('請同時選取模型及所需檔案「'+name.slice(0,100)+'」');
    total += matches[0].size;
    if (total>MAX) fail('模型附件總計超過 32 MB');
    const bytes = new Uint8Array(await matches[0].arrayBuffer());
    part.uri = toURI(bytes, doc.images?.includes(part) ? imageMime(bytes) : 'application/octet-stream');
  }
  return doc;
}
function checkGLTF(doc) {
  if (doc?.asset?.version !== '2.0') fail('僅支援 glTF 2.0');
  if (doc.extensionsRequired?.some(e=>['KHR_draco_mesh_compression','EXT_meshopt_compression','KHR_texture_basisu'].includes(e)))
    fail('請匯出未壓縮的 GLB 或 glTF');
  const validInt = (n,limit)=>Number.isSafeInteger(n) && n>=0 && n<=limit;
  let total=0;
  const buffers=[];
  for (const b of doc.buffers || []) {
    const {mime,bytes} = fromURI(b.uri);
    buffers.push(bytes);
    total += bytes.length;
    if (!['application/octet-stream','application/gltf-buffer'].includes(mime) || !validInt(b.byteLength,bytes.length) || total>MAX)
      fail('模型資料不完整或超過 32 MB');
  }
  for (const image of doc.images||[]) {
    if (image.uri != null) {
      const {bytes,mime} = fromURI(image.uri);
      if (mime!==imageMime(bytes)) fail('模型貼圖格式錯誤');
    } else {
      const view=doc.bufferViews?.[image.bufferView];
      if(!view || !buffers[view.buffer] || imageMime(buffers[view.buffer].subarray(view.byteOffset||0))!==image.mimeType)
        fail('模型內嵌貼圖格式錯誤');
    }
  }
  let count=0;
  for (const a of doc.accessors || []) {
    if (!validInt(a.count,5000000) || (count+=a.count)>16000000) fail('模型頂點過多，請先減面');
  }
  const visiting = new Set(), visited = new Set(), nodes = doc.nodes || [];
  function checkNode(id,depth) {
    if (visited.has(id)) return;
    if (visiting.has(id) || depth>128 || !validInt(id,nodes.length-1)) fail('模型節點結構錯誤');
    visiting.add(id);
    for (const child of nodes[id].children||[]) checkNode(child,depth+1);
    visiting.delete(id); visited.add(id);
  }
  nodes.forEach((_,i)=>checkNode(i,0));
  return doc;
}

function bounds(group) {
  const size = new T.Box3().setFromObject(group,true).getSize(new T.Vector3());
  if (!size.toArray().every(Number.isFinite) || size.length()===0) fail('素材沒有可顯示的立體或向量圖形');
  return size;
}
async function buildModel(doc) {
  const {GLTFLoader} = await import('./three-loaders.js');
  const manager = new T.LoadingManager();
  manager.setURLModifier(url=>{
    // The only blob URLs here are generated by GLTFLoader from validated buffer views.
    if (!/^(data:|blob:)/.test(url)) fail('模型只接受內嵌資源');
    return url;
  });
  const {scene} = await new GLTFLoader(manager).parseAsync(doc,'');
  const remove=[];
  scene.traverse(m=>{if(m.isLight||m.isCamera)remove.push(m)});
  remove.forEach(m=>m.removeFromParent());
  bounds(scene);
  return scene;
}
export async function loadModel(dataURL) {
  const {bytes,mime}=fromURI(dataURL);
  if (mime===SVG) return extrude(readSVG(bytes));
  if (mime===GLTF) return buildModel(checkGLTF(json(bytes)));
  fail('無法讀取模型格式');
}
export async function validateAsset(dataURL) {
  const {bytes,mime}=fromURI(dataURL);
  if (mime===SVG) { readSVG(bytes); return 'svg' }
  if (mime===GLTF) { checkGLTF(json(bytes)); return 'model' }
  if (formats.includes(mime) && imageMime(bytes)===mime) return 'image';
  fail('專案含不支援的素材');
}
export async function importAsset(files) {
  const list=Array.from(files);
  const models=list.filter(f=>/\.(gltf|glb)$/i.test(f.name));
  if (models.length>1 || (!models.length && list.length!==1)) fail('請一次選擇一份設計稿或模型，可包含模型附件');
  const f=models[0]||list[0];
  if (!f || list.reduce((sum,item)=>sum+item.size,0)>MAX) fail('一組素材請控制在 32 MB 內');
  const bytes=new Uint8Array(await f.arrayBuffer());
  let obj, data, kind;
  if (/\.svg$/i.test(f.name) || f.type===SVG) {
    kind='svg';
    const xml=readSVG(bytes);
    data=toURI(xml,SVG);
    obj=await extrude(xml);
  } else if (models.length) {
    kind='model';
    try {
      const doc=/\.glb$/i.test(f.name)?readGLB(bytes):json(bytes);
      checkGLTF(await embed(doc,list));
      data=toURI(JSON.stringify(doc),GLTF);
      obj=await buildModel(doc);
    } catch(e) {
      if (/[\u4e00-\u9fff]/.test(e.message)) throw e;
      fail('無法讀取模型，請匯出未壓縮 glTF 2.0 並一併選取材質與二進位附件');
    }
  } else {
    data=toURI(bytes,imageMime(bytes));
    const img=new Image(); img.src=data;
    try { await img.decode() } catch { fail('圖片損毀或無法解碼') }
    return {kind:'image',data,w:img.naturalWidth,h:img.naturalHeight};
  }
  const size=bounds(obj);
  obj.traverse(o=>{
    o.geometry?.dispose();
    for (const m of [].concat(o.material||[])) {
      for (const v of Object.values(m)) if(v?.isTexture) v.dispose();
      m.dispose();
    }
  });
  return {kind,data,w:size.x||.01,h:size.y||.01,d:size.z||.01};
}
