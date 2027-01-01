const $=s=>document.querySelector(s),V=$('#vista');
const el=(t,p={},...h)=>{const e=document.createElement(t);for(const k in p)k==='on'?e.addEventListener('click',p.on):k in e&&k!=='list'?e[k]=p[k]:e.setAttribute(k,p[k]);e.append(...h.flat().filter(x=>x!==null&&x!==undefined&&x!==''));return e};
const G={leer(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},poner(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{avisar('No se pudo guardar en este teléfono.')}}};
// ── Entrada: el índice y los textos están cifrados; los abre el código personal ──
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),AES='AES-GCM',SIN='Necesitás internet para leer las leyes. Revisá tu conexión y probá de nuevo.';
let llave,copia=0;
const abrir=(k,b)=>crypto.subtle.decrypt({name:AES,iv:b.slice(0,12)},k,b.slice(12));
const traer=async u=>{const r=await fetch(u);if(!r.ok)throw Error('red');const b=await abrir(llave,new Uint8Array(await r.arrayBuffer()));return new Response(new Response(b).body.pipeThrough(new DecompressionStream('gzip'))).json()};
async function entrar(){
 const A=await fetch('acceso.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw 0;return r.json()}).catch(()=>{V.textContent=SIN;throw Error('sin conexión')});
 const usar=async x=>{llave=await crypto.subtle.importKey('raw',b64(x.k),AES,false,['decrypt']);copia=x.n};
 const y=G.leer('acceso',null);if(y&&y.id===A.id){await usar(y);return}
 const probar=async c=>{const m=await crypto.subtle.importKey('raw',new TextEncoder().encode(c),'PBKDF2',false,['deriveKey']),k=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(A.sal),iterations:A.vueltas,hash:'SHA-256'},m,{name:AES,length:256},false,['decrypt']);
  for(const l of A.llaves)try{return JSON.parse(new TextDecoder().decode(await abrir(k,b64(l))))}catch{}return null};
 await new Promise(ok=>{const c=el('input',{id:'codigo',autocomplete:'off',autocapitalize:'characters',spellcheck:false,placeholder:'ABCD-EFGH-JKMN'}),e=el('p',{role:'alert'}),b=el('button',{type:'button',className:'p'},'Entrar'),va=async()=>{const t=(c.value.toUpperCase().match(/[A-Z0-9]/g)||[]).join('').replace(/(.{4})(?=.)/g,'$1-');if(t.length!==14){e.textContent='El código tiene 12 letras y números.';c.focus();return}b.disabled=true;b.textContent='Comprobando…';e.textContent='';const x=await probar(t).catch(()=>null);if(!x){b.disabled=false;b.textContent='Entrar';e.textContent='Ese código no abre la biblioteca. Revisalo.';c.focus();return}G.poner('acceso',{...x,id:A.id});await usar(x);document.body.classList.remove('cerrada');ok()};
  b.addEventListener('click',va);c.addEventListener('keydown',x=>x.key==='Enter'&&va());document.body.classList.add('cerrada');$('#titulo').textContent='AM · Biblioteca Jurídica';
  V.replaceChildren(el('h2',{},el('label',{htmlFor:'codigo'},'Escribí tu código')),c,b,e,el('p',{className:'n'},'Es una versión de prueba, solo por invitación. Tu código es personal: no lo compartás.'))})}
await entrar();
const D=await traer('indice.bin').catch(()=>{V.textContent=SIN;throw Error('índice')}),N=D.normas;
let reloj;function avisar(t){$('#aviso').textContent=t;clearTimeout(reloj);reloj=setTimeout(()=>$('#aviso').textContent='',3500)}
const fecha=s=>s.split('-').reverse().join('/'),pdfDe=k=>`pdf/${k}-${N[k].sha}.pdf`;
document.documentElement.style.setProperty('--letra',G.leer('letra',18)+'px');
// ── Textos: se piden por internet al abrir cada ley ──
const LEY=new Map();
const ley=k=>{if(!LEY.has(k))LEY.set(k,traer(N[k].texto).catch(e=>{LEY.delete(k);throw e}));return LEY.get(k)};
let todo;const todas=()=>todo||(todo=traer(D.textos).catch(e=>{todo=null;throw e}));
const limpio=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),palabras=q=>limpio(q).split(/[^a-z0-9ñ]+/).filter(w=>w.length>1),cumple=(W,s)=>{const t=limpio(s);return W.every(w=>t.includes(w))};
const leyDe=s=>{const m=s.match(/^([A-Z0-9]+) (\S+)$/);return m&&N[m[1]]?[m[1],m[2]]:null};
// Reformas que el PDF oficial todavía no anota. Si tocan el artículo que se lee, se avisa con más fuerza.
function reformas(k,a){const S=N[k].sin,L=[],de=x=>'▪️ '+x[0],u=String(a||'').toUpperCase();if(N[k].sha!==N[k].texto_sha)L.push('⚠️ La Asamblea ya publica un PDF más reciente que este texto. Leé el PDF.');
 const si=a?S.filter(x=>Array.isArray(x[2])&&x[2].some(y=>String(y).toUpperCase()===u)):[],duda=S.filter(x=>!Array.isArray(x[2])),resto=S.filter(x=>!si.includes(x)&&!duda.includes(x));
 if(si.length)L.push('⚠️ ESTE ARTÍCULO TIENE UNA REFORMA que el texto todavía no incluye:\n'+si.map(de).join('\n'));
 if(duda.length)L.push('⚠️ El texto no incluye estos decretos, y no se pudo determinar qué artículos cambian:\n'+duda.map(de).join('\n'));
 if(resto.length)L.push((a?'Otros decretos sobre esta ley que el texto no incluye':'⚠️ Decretos sobre esta ley que el texto no incluye')+':\n'+resto.map(de).join('\n'));return L}
// «CP 128», «artículo 58 del Código de Trabajo»: ofrece ir directo al artículo.
function directo(q){let m=q.trim().match(/^([A-Za-z0-9]+)\s+(\d+(?:-?[A-Za-z]{1,2})?)$/);if(m&&N[m[1].toUpperCase()])return [m[1].toUpperCase(),m[2].toUpperCase()];
 m=q.trim().match(/^art(?:[íi]culo|\.)?\s*(\d+(?:-[A-Za-z]{1,2})?)\s*(?:de\s+la|del?|,)?\s+(.+)$/i);if(!m)return null;const k=Object.keys(N).find(x=>limpio(N[x].nombre)===limpio(m[2])||x===m[2].toUpperCase());return k?[k,m[1].toUpperCase()]:null}
// ── Libros: el color distingue la obra; el grueso del lomo sale de cuántos artículos tiene ──
const TELA={CN:'#17408f',CC:'#7a2331',CCOM:'#1f5a46',CP:'#2b2d33',CPP:'#54575f',CT:'#a8481c',CTRIB:'#6b5410',CF:'#6d3a73',CPCM:'#1d5f73',CS:'#2c6e3f',CE:'#8a2b55',CM:'#31459c'},OTRAS=['#3d5a73','#6e4a3a','#43604a','#5b4a78','#7a4f1d','#2f5d62'];
const tela=k=>TELA[k]||OTRAS[[...k].reduce((a,c)=>a+c.charCodeAt(0),0)%OTRAS.length],quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;
const corto=k=>N[k].nombre.replace(' de la República de El Salvador','');
const obras=()=>Object.keys(N).filter(k=>/^(Constitución|Código)/.test(N[k].nombre)).sort((a,b)=>(b==='CN')-(a==='CN')||N[a].nombre.localeCompare(N[b].nombre,'es'));
// ── Pantallas ──
let ultima='';
const boton=(t,on,c)=>el('button',{type:'button',className:c||'',on},t),enlace=(k,n)=>`#/a/${k}/${encodeURIComponent(n)}`;
// Dentro de la app de Android el portapapeles moderno puede estar negado; este camino funciona en ambos.
function copiar(t){const c=el('textarea',{value:t,readOnly:true,style:'position:fixed;top:0;opacity:0'});document.body.append(c);c.select();let ok=false;try{ok=document.execCommand('copy')}catch{}c.remove();return ok}
async function citar(k,n){try{const x=(await ley(k)).a.find(y=>y[0]===n);copiar(`${N[k].nombre}, artículo ${n}:\n«${x[2]}»`)||await navigator.clipboard.writeText(`${N[k].nombre}, artículo ${n}:\n«${x[2]}»`);avisar('Cita copiada.')}catch{avisar('No se pudo copiar.')}}
// Pasar de artículo con el dedo, como una página. La hoja sigue al dedo; si el gesto es corto, vuelve a su lugar.
let giro=0;
function deslizar(h,antes,sigue){let x=0,y=0,dx=0,va=false;
 h.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY;dx=0;va=false;h.style.transition='none'},{passive:true});
 h.addEventListener('touchmove',e=>{const a=e.touches[0].clientX-x,b=e.touches[0].clientY-y;if(e.touches.length>1||String(getSelection()))return;if(!va&&!(Math.abs(a)>14&&Math.abs(a)>Math.abs(b)*1.6))return;va=true;dx=a;const libre=a<0?sigue:antes;if(!quieto)h.style.transform=`translateX(${a*(libre?.75:.15)}px)`},{passive:true});
 const fin=()=>{h.style.transition='transform .2s ease-out';const d=va&&(dx<-70&&sigue||dx>70&&antes);if(d){giro=dx<0?1:-1;location.hash=d}else h.style.transform=''};h.addEventListener('touchend',fin);h.addEventListener('touchcancel',()=>{dx=0;fin()})}
const PR=()=>el('section',{className:'preambulo'},el('h3',{},'Preámbulo'),el('p',{},'Esta biblioteca se creó con el fin de ayudar a la búsqueda de las leyes de El Salvador. Está pensada sobre todo para estudiantes, y también para los profesionales de todas las ramas.'));
const P={
 ''(){
  const dia=new Date(Date.now()-216e5),num=Math.floor(dia/864e5),hoy=new Intl.DateTimeFormat('es-SV',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(dia),X=el('section',{className:'dato'});let i=num%D.sabias.length;
  const pon=()=>{const [id,d]=D.sabias[i],[k,n]=leyDe(id);X.style.setProperty('--tela',tela(k));X.replaceChildren(el('h2',{},'¿Sabías que '+d),el('a',{href:enlace(k,n)},`${N[k].nombre}, artículo ${n}`),boton('Otro dato',()=>{i=(i+1)%D.sabias.length;pon();if(!quieto)X.firstChild.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.8,.3,1)'})}))};pon();
  const nota=(u,t,f,c)=>el('a',{href:'https://www.asamblea.gob.sv/'+u,target:'_blank',rel:'noopener noreferrer',className:c||'nota'},el('span',{},t),el('small',{},fecha(f))),[p,...r]=D.prensa.noticias;
  V.replaceChildren(el('p',{className:'fecha'},hoy[0].toUpperCase()+hoy.slice(1)),X,el('a',{className:'busca',href:'#/leyes'},'Buscar una ley o un artículo'),
   el('h3',{className:'sec'},'Noticias de la Asamblea'),D.prensa.falla?el('p',{className:'o'},`Desde el ${fecha(D.prensa.falla)} no se ha podido leer la sala de prensa. Pueden faltar noticias.`):'',p?nota('node/'+p.id,p.titulo,p.fecha,'nota grande'):'',...r.slice(0,7).map(x=>nota('node/'+x.id,x.titulo,x.fecha)),
   el('h3',{className:'sec'},'Decretos recientes'),...D.decretos.slice(0,5).map(x=>nota('leyes-y-decretos/view/'+x.ficha,`Decreto ${x.decreto}. ${x.titulo}`,x.fecha,'nota decreto')),
   el('p',{className:'n'},'Títulos tal como los publica la Asamblea Legislativa. Al tocarlos se abre su sitio.'),PR());
  return 'AM · Biblioteca Jurídica'},
 leyes(){
  const b=el('input',{id:'q',type:'search',placeholder:'Notariado, CP 128…'}),U=el('ul'),R=el('div',{'aria-live':'polite'}),E=el('div',{className:'pila'},obras().map((k,i)=>el('a',{className:'lomo',href:'#/ley/'+k,style:`--tela:${tela(k)};min-height:${Math.round(44+Math.sqrt(N[k].articulos)*.75)}px;margin-inline:${[0,10,4,16,6][i%5]}px ${[8,0,14,2,10][i%5]}px`},el('span',{},corto(k)),el('small',{},k)))),K=Object.keys(N).sort((x,y)=>N[x].nombre.localeCompare(N[y].nombre,'es')),T=boton('',()=>dentro());b.value=ultima;
  const pon=()=>{ultima=b.value;const W=palabras(b.value),L=K.filter(k=>cumple(W,N[k].nombre+' '+k)),d=directo(b.value);R.replaceChildren();E.hidden=!!b.value.trim();T.hidden=!W.some(w=>w.length>2);T.textContent=`Buscar «${b.value.trim()}» dentro de todas las leyes`;T.disabled=false;
   U.replaceChildren(...(d?[el('li',{},el('a',{href:enlace(...d)},`Ir al artículo ${d[1]}`,el('small',{},N[d[0]].nombre)))]:[]),...L.map(k=>el('li',{style:`--tela:${tela(k)}`},el('a',{href:'#/ley/'+k,className:'canto'},N[k].nombre,el('small',{},`${k} · ${N[k].articulos} artículos`)))));if(!L.length&&!d)U.append(el('li',{className:'n'},'Ninguna ley tiene ese nombre.'))};
  const dentro=async()=>{const q=b.value,W=palabras(q);T.disabled=true;T.textContent='Buscando en las '+K.length+' leyes…';try{const X=await todas();if(b.value!==q)return;let n=0;const H=[];for(const k of K){const A=X[k].filter(([a,t])=>cumple(W,t));n+=A.length;if(A.length)H.push([k,A])}H.sort((x,y)=>y[1].length-x[1].length);
    R.replaceChildren(el('h3',{},n?`${n} artículos en ${H.length} leyes`:'Ningún artículo trae esas palabras juntas'),...H.slice(0,40).map(([k,A])=>el('details',{},el('summary',{},`${N[k].nombre} (${A.length})`),el('ul',{},A.slice(0,60).map(([a])=>el('li',{},el('a',{href:enlace(k,a)},'Artículo '+a)))),A.length>60?el('a',{className:'b',href:'#/ley/'+k},'Ver los demás en la ley'):'')),H.length>40?el('p',{className:'n'},'Se muestran las 40 leyes con más resultados. Escribí más palabras para afinar.'):'');U.replaceChildren();T.hidden=true}catch{if(b.value===q){T.disabled=false;T.textContent='Buscar de nuevo';avisar(SIN)}}};
  b.addEventListener('input',pon);pon();V.replaceChildren(el('h2',{},el('label',{htmlFor:'q'},'¿Qué ley buscás?')),b,el('div',{className:'f'},T),E,R,U);return K.length+' leyes'},
 async ley(k){
  const X=await ley(k),n=N[k],d={a:X.a,aviso:[...reformas(k),X.ojo].filter(Boolean).join('\n\n')},b=el('input',{type:'search',placeholder:'Número o palabra','aria-label':'Buscar en esta ley'}),U=el('ul'),fila=([a,t])=>el('li',{},el('a',{href:enlace(k,a)},'Artículo '+a,el('small',{},t)));
  const pon=()=>{const q=b.value.trim(),W=palabras(q),L=!q?d.a:/^\d+(-\w+)?$/.test(q)?d.a.filter(x=>x[0].toUpperCase().startsWith(q.toUpperCase())):d.a.filter(x=>cumple(W,x[2]));U.replaceChildren(...L.map(fila));if(!L.length)U.append(el('li',{},'Ningún artículo trae eso.'))};
  b.addEventListener('input',pon);V.replaceChildren(el('section',{className:'tapa',style:`--tela:${tela(k)}`},el('h2',{},n.nombre),el('p',{},[n.decreto&&`Decreto ${n.decreto}`,n.emision&&`emitido el ${n.emision}`,n.reciente&&`última reforma anotada en el PDF: ${n.reciente}`].filter(Boolean).join(' · ')),el('div',{className:'f'},el('a',{className:'b',href:'#/pdf/'+k},'Ver el PDF oficial'),bajar(k))),d.aviso?el('p',{className:'o',style:'white-space:pre-wrap'},d.aviso):'',b,U);pon();return k},
 async a(k,n){
  const X=await ley(k),i=X.a.findIndex(y=>y[0].toUpperCase()===String(n).toUpperCase());if(i<0){V.replaceChildren(el('p',{className:'o'},`El texto que tengo no trae el artículo ${n}. Revisalo en el PDF oficial.`),el('a',{className:'b',href:'#/pdf/'+k},'Ver el PDF oficial'));return k}n=X.a[i][0];const a={t:X.a[i][2],antes:i?X.a[i-1][0]:'',sigue:X.a[i+1]?X.a[i+1][0]:'',ojo:[...X.a[i][3],X.ojo,...reformas(k,n)].filter(Boolean)},id=k+' '+n,g=boton('',()=>{let S=G.leer('guardados',[]);S=S.includes(id)?S.filter(x=>x!==id):[id,...S];G.poner('guardados',S);pon()}),pon=()=>{g.textContent=G.leer('guardados',[]).includes(id)?'Quitar de guardados':'Guardar'};pon();
  const letra=d=>{const v=Math.min(28,Math.max(15,G.leer('letra',18)+d));G.poner('letra',v);document.documentElement.style.setProperty('--letra',v+'px')};
  const hoja=el('article',{className:'hoja'+(quieto||!giro?'':giro>0?' sigue':' antes'),style:`--tela:${tela(k)}`},el('a',{href:'#/ley/'+k,className:'de'},N[k].nombre),el('h2',{},'Artículo '+n),...a.ojo.map(t=>el('p',{className:'o',style:'white-space:pre-wrap'},t)),el('div',{className:'t'},a.t));giro=0;deslizar(hoja,a.antes&&enlace(k,a.antes),a.sigue&&enlace(k,a.sigue));V.replaceChildren(hoja,
   el('div',{className:'f'},boton('Copiar cita',()=>citar(k,n)),g,el('a',{className:'b',href:'#/pdf/'+k},'Ver el PDF oficial'),el('button',{type:'button','aria-label':'Letra más pequeña',on:()=>letra(-1)},'A−'),el('button',{type:'button','aria-label':'Letra más grande',on:()=>letra(1)},'A+')),
   el('div',{className:'f'},a.antes&&el('a',{className:'b',href:enlace(k,a.antes),on:()=>giro=-1},'‹ Artículo '+a.antes),a.sigue&&el('a',{className:'b',href:enlace(k,a.sigue),on:()=>giro=1},`Artículo ${a.sigue} ›`)),
   el('p',{className:'n'},`Texto tomado del PDF oficial de la Asamblea Legislativa descargado el ${fecha(N[k].texto_fecha)}. Antes de citar, comprobá el PDF y la vigencia. Copia de prueba n.º ${copia}.`));return id},
 async pdf(k){
  const C=el('div'),info=el('p',{className:'n'},'Abriendo el PDF…');V.replaceChildren(el('h2',{},N[k].nombre),el('div',{className:'f'},bajar(k),el('a',{className:'b',href:N[k].url,target:'_blank',rel:'noopener noreferrer'},'Abrir en asamblea.gob.sv')),info,C);
  pdfTraer(k).then(async b=>{const L=await import('./pdf.min.mjs');L.GlobalWorkerOptions.workerSrc='pdf.worker.min.mjs';const d=await L.getDocument({data:await b.arrayBuffer(),isEvalSupported:false}).promise;if(!C.isConnected)return;info.textContent=`${d.numPages} páginas · copia idéntica al archivo de la Asamblea del ${fecha(N[k].fecha)}`;
   const p1=(await d.getPage(1)).getViewport({scale:1}),O=new IntersectionObserver(E=>E.forEach(async e=>{const c=e.target;if(!e.isIntersecting){c.replaceChildren();c.hecho=0;return}if(c.hecho)return;c.hecho=1;const p=await d.getPage(+c.dataset.p),v=p.getViewport({scale:Math.min(2.2,C.clientWidth*devicePixelRatio/p1.width)}),x=el('canvas',{width:v.width,height:v.height});await p.render({canvasContext:x.getContext('2d'),viewport:v}).promise;if(c.hecho)c.replaceChildren(x)}),{rootMargin:'900px'});
   for(let i=1;i<=d.numPages;i++){const c=el('div',{className:'pg',style:`aspect-ratio:${p1.width}/${p1.height};margin-bottom:10px`,'aria-label':'Página '+i});c.dataset.p=i;C.append(c);O.observe(c)}}).catch(e=>{info.className='o';info.textContent=e.message==='huella'?'El PDF llegó dañado y no lo muestro. Probá de nuevo.':SIN});return k+' · PDF'},
 guardados(){const S=G.leer('guardados',[]).map(leyDe).filter(Boolean);V.replaceChildren(S.length?el('ul',{},S.map(([k,n])=>el('li',{},el('a',{href:`#/a/${k}/${encodeURIComponent(n)}`},'Artículo '+n,el('small',{},N[k].nombre))))):el('p',{},'Todavía no guardaste ningún artículo. Abrí uno y tocá «Guardar».'));return 'Guardados'},
 mas(){
  const K=Object.keys(N);V.replaceChildren(el('h3',{},'De dónde sale'),el('p',{},'Las leyes son los archivos publicados por la Asamblea Legislativa de El Salvador en ',el('a',{href:'https://www.asamblea.gob.sv',target:'_blank',rel:'noopener noreferrer',style:'color:inherit'},'asamblea.gob.sv'),'. En cada ley está el enlace a su PDF.'),
   el('p',{className:'o'},'AM es una herramienta independiente. No representa a la Asamblea Legislativa ni a ninguna entidad del Estado. Da información; no sustituye la asesoría de un abogado. Verificá siempre la vigencia antes de citar.'),
   el('h3',{},'Privacidad'),el('p',{},'La app no pide cuenta, no lleva publicidad y no envía lo que buscás. Los guardados quedan solo en este teléfono. Al abrir una ley, el servidor (GitHub Pages) recibe tu dirección de internet y qué archivo se pidió, como en cualquier página.'),
   el('p',{className:'n'},`Biblioteca del ${fecha(D.fecha)} · ${K.length} leyes · versión ${D.version} · copia de prueba n.º ${copia}. Lector de PDF: PDF.js (Apache 2.0).`));return 'Acerca'}
};
// ── PDF: se comprueba la huella antes de mostrarlo ──
async function pdfTraer(k){const r=await fetch(pdfDe(k));if(!r.ok)throw Error('red');const b=await r.blob(),h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await b.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('');if(!h.startsWith(N[k].sha))throw Error('huella');return b}
// ── Navegación ──
// Descargar: el mismo archivo ya comprobado. En Android lo guarda la app (Principal.Puente); en el navegador, el navegador.
const nombrePdf=k=>N[k].nombre.replace(/[\\/:*?"<>|]+/g,' ').slice(0,90).trim()+` (${k}).pdf`;
const bajar=k=>boton('Descargar PDF',async e=>{const B=e.currentTarget;B.disabled=true;B.textContent='Descargando…';
 try{const b=await pdfTraer(k),f=nombrePdf(k);
  if(window.AMApp){const d=await new Promise((si,no)=>{const r=new FileReader();r.onload=()=>si(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(b)});avisar(AMApp.guardarPdf(f,d)?'Guardado en Descargas, carpeta AM Juridico.':'No se pudo guardar. Revisá si hay espacio en el teléfono.')}
  else if(/; wv\)/.test(navigator.userAgent))avisar('Para descargar, instalá la versión nueva de la app.');
  else{const u=URL.createObjectURL(b);el('a',{href:u,download:f}).click();setTimeout(()=>URL.revokeObjectURL(u),6e4);avisar('PDF descargado.')}
 }catch(x){avisar(x.message==='huella'?'El PDF llegó dañado y no lo guardé. Probá de nuevo.':'No se pudo descargar. Revisá tu conexión.')}
 B.disabled=false;B.textContent='Descargar PDF'},'b');
let vez=0;async function ir(){const y=++vez,[r='',...x]=location.hash.replace(/^#\/?/,'').split('/').map(decodeURIComponent),f=Object.hasOwn(P,r)&&(!['ley','a','pdf'].includes(r)||N[x[0]])?P[r]:P[''];$('#atras').hidden=!['ley','a','pdf'].includes(r);
 document.querySelectorAll('nav a').forEach(a=>{const h=a.getAttribute('href').slice(2),s=h===(['ley','a','pdf'].includes(r)?'leyes':r);s?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});scrollTo(0,0);
 try{const t=await f(...x);if(y===vez){$('#titulo').textContent=t;document.title=t+' · AM'}}catch(e){console.error(e);if(y===vez)V.replaceChildren(el('p',{className:'o'},SIN))}}
$('#atras').addEventListener('click',()=>history.length>1?history.back():location.hash='#/leyes');let tocado=null;V.addEventListener('click',e=>{tocado=e.target.closest('.lomo')});
addEventListener('hashchange',()=>{const l=tocado;tocado=null;if(!l||quieto||!document.startViewTransition)return ir();l.style.viewTransitionName='libro';const v=document.startViewTransition(async()=>{await ir();const t=$('.tapa');if(t)t.style.viewTransitionName='libro'});v.ready.catch(()=>{});v.finished.catch(()=>{})});ir();
