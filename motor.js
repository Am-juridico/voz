// Reconocimiento de voz en el propio teléfono, con TinyASR (WebAssembly). Este hilo solo recibe audio y devuelve texto.
let x,M;
const mem=()=>new Uint8Array(x.memory.buffer);
const str=p=>{if(!p)return null;const m=mem();let e=p;while(m[e])e++;return new TextDecoder().decode(m.slice(p,e))};
const put=b=>{const p=x.tinyasr_alloc(b.length);mem().set(b,p);return[p,b.length]};
const free=([p,n])=>x.tinyasr_dealloc(p,n);
function error(p,n){const t=str(p);x.tinyasr_dealloc(p,n);return t}
onmessage=async({data:m})=>{
 try{
  if(m.tipo==='cargar'){
   x=(await WebAssembly.instantiate(m.wasm,{env:{now:()=>performance.now()/1000}})).instance.exports;
   const a=put(new Uint8Array(m.modelo)),v=put(new Uint8Array(m.vad)),e=x.tinyasr_alloc(256);mem()[e]=0;
   M=x.tinyasr_load(a[0],a[1],v[0],v[1],e,256);free(a);free(v);const t=error(e,256);if(!M)throw Error(t||'modelo');
   return postMessage({tipo:'listo'})
  }
  const l=put(new TextEncoder().encode('es\0')),e=x.tinyasr_alloc(512);mem()[e]=0;
  const f=x.tinyasr_file_new(M,l[0],1,e,512);free(l);const t=error(e,512);if(!f)throw Error(t||'audio');
  const W=[],sacar=()=>{for(let r;(r=x.tinyasr_file_next(f));)W.push(...JSON.parse(str(r)))};
  for(let o=0;o<m.audio.length;o+=80000){
   const c=m.audio.subarray(o,o+80000),p=x.tinyasr_alloc(c.length*4);new Float32Array(x.memory.buffer,p,c.length).set(c);
   x.tinyasr_file_push(f,p,c.length);x.tinyasr_dealloc(p,c.length*4);sacar()
  }
  x.tinyasr_file_finish(f);sacar();x.tinyasr_file_free(f);
  postMessage({tipo:'texto',texto:W.map(w=>w.text).join(' ').replace(/\s+/g,' ').trim()})
 }catch(e){postMessage({tipo:'error',de:m.tipo,texto:String(e&&e.message||e)})}
};
