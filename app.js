// El audio nunca sale de esta página: la política de seguridad de index.html solo permite conexiones a este mismo sitio.
const $=i=>document.getElementById(i),tg=window.Telegram&&Telegram.WebApp,MAX=60,ALMACEN='voz-1';
const decir=t=>$('estado').textContent=t;
let motor,rec,flujo,partes=[],reloj,listo=false;
try{tg.ready();tg.expand()}catch(e){}
async function traer(url,avance){
 let c=null;try{c=await caches.open(ALMACEN);const g=await c.match(url);if(g)return g.arrayBuffer()}catch(e){}
 const r=await fetch(url);if(!r.ok)throw Error('descarga '+r.status);
 const total=Number(r.headers.get('content-length'))||0,L=r.body.getReader(),P=[];let n=0;
 for(;;){const{done,value}=await L.read();if(done)break;P.push(value);n+=value.length;if(avance&&total)avance(Math.min(1,n/total))}
 const b=new Blob(P);if(c)try{await c.put(url,new Response(b))}catch(e){}
 return b.arrayBuffer()
}
async function abrir(b){
 const h=new Uint8Array(b,0,2);if(h[0]!==31||h[1]!==139)return b;
 return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
async function preparar(){
 if(!navigator.mediaDevices||!window.MediaRecorder||!window.DecompressionStream||!window.WebAssembly)return decir('Este teléfono o esta versión de Telegram no permite usar la voz aquí. Escribí tu pregunta en el bot.');
 try{
  decir('Descargando el reconocimiento de voz (unos 35 MB, normalmente solo la primera vez). Mejor con wifi.');$('barra').hidden=false;
  const [wasm,vad,modelo]=await Promise.all([traer('tinyasr.wasm'),traer('vad.onnx.gz').then(abrir),traer('es.tzf.gz',p=>$('barra').firstElementChild.style.width=Math.round(p*100)+'%').then(abrir)]);
  $('barra').hidden=true;decir('Abriendo…');
  motor=new Worker('motor.js');motor.onmessage=recibir;motor.onerror=()=>decir('No pude abrir el reconocimiento de voz. Escribí tu pregunta en el bot.');
  motor.postMessage({tipo:'cargar',wasm,vad,modelo},[wasm,vad,modelo])
 }catch(e){$('barra').hidden=true;decir('No pude completar la descarga. Revisá tu conexión y volvé a abrir esta ventana.')}
}
function recibir({data:m}){
 if(m.tipo==='listo'){listo=true;$('grabar').disabled=false;return decir('Tocá «Hablar» y hacé tu pregunta. Hasta un minuto.')}
 $('grabar').disabled=!listo;
 if(m.tipo==='error')return decir(m.de==='cargar'?'Este teléfono no pudo abrir el reconocimiento de voz. Escribí tu pregunta en el bot.':'No pude convertir ese audio. Probá de nuevo.');
 if(!m.texto)return decir('No entendí nada. Acercate al micrófono y probá de nuevo.');
 $('texto').value=m.texto.slice(0,900);$('revision').hidden=false;$('grabar').textContent='Hablar de nuevo';decir('Esto entendí. Fijate sobre todo en la primera palabra y en los números.')
}
async function empezar(){
 $('grabar').disabled=true;
 try{flujo=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){$('grabar').disabled=false;return decir('No tengo permiso para usar el micrófono. Permitilo a Telegram en los ajustes del teléfono.')}
 partes=[];rec=new MediaRecorder(flujo);rec.ondataavailable=e=>{if(e.data.size)partes.push(e.data)};rec.onstop=terminar;rec.start();
 $('grabar').disabled=false;$('grabar').textContent='Terminar';$('grabar').classList.add('activo');$('revision').hidden=true;
 let s=0;decir('Escuchando… 0 s');reloj=setInterval(()=>{decir('Escuchando… '+(++s)+' s');if(s>=MAX)rec.stop()},1000)
}
async function terminar(){
 clearInterval(reloj);flujo.getTracks().forEach(t=>t.stop());$('grabar').classList.remove('activo');$('grabar').textContent='Hablar';$('grabar').disabled=true;decir('Convirtiendo a texto…');
 try{
  const C=window.AudioContext||window.webkitAudioContext,c=new C(),b=await c.decodeAudioData(await new Blob(partes,{type:rec.mimeType}).arrayBuffer());c.close();partes=[];
  // Medio segundo de silencio antes y después: ayuda a no perder la primera palabra.
  const n=Math.ceil(b.duration*16000),o=new OfflineAudioContext(1,n+16000,16000),f=o.createBufferSource();f.buffer=b;f.connect(o.destination);f.start(.5);
  const a=(await o.startRendering()).getChannelData(0).slice();motor.postMessage({tipo:'audio',audio:a},[a.buffer])
 }catch(e){recibir({data:{tipo:'error',de:'audio'}})}
}
$('grabar').onclick=()=>rec&&rec.state==='recording'?rec.stop():empezar();
$('enviar').onclick=()=>{const t=$('texto').value.replace(/\s+/g,' ').trim();if(!t)return decir('El texto está vacío.');try{tg.sendData(t)}catch(e){decir('Abrí esta ventana desde el botón del bot para poder enviar.')}};
// Fuera de Telegram no se descarga nada. Es una barrera sencilla, no un candado: en esta página no hay nada reservado.
if(tg&&tg.platform&&tg.platform!=='unknown')preparar();else{$('grabar').hidden=true;decir('Esta ventana solo funciona desde el bot de AM en Telegram.')}
