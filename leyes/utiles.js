// Cálculos puros, sin pantalla: plazos y menciones entre artículos. Se prueban con node app/probar-utiles.js
// ── Plazos ──
// Cada regla lleva la frase literal en que se apoya; extraer.js la compara con el texto oficial y, si cambió, la app retira esa regla.
export const REGLAS={
 CPCM:{nombre:'Proceso civil o mercantil',ley:'CPCM',art:'145',habiles:true,meses:true,citas:[['145','En los plazos fijados en días sólo se contarán los hábiles.'],['145','Los plazos fijados en meses o años se computarán de fecha a fecha; pero si en el mes de vencimiento no existiera el día equivalente, se entenderá que el plazo expira el último día del mes.'],['145','En todo caso, cuando el último día del plazo sea inhábil se entenderá éste prorrogado hasta el siguiente día hábil.'],['145','Los plazos vencen en el último momento hábil del horario de oficina del día respectivo.']],fin:'Vence al cerrar el horario de oficina de ese día.'},
 LPA:{nombre:'Procedimiento administrativo',ley:'LPA',art:'82',habiles:true,meses:true,citas:[['82','Si los plazos se señalan por días u horas, se computarán únicamente los días y horas hábiles.'],['82','Si el plazo se fija en días, se contará a partir del día siguiente a aquel en que tenga lugar la notificación o publicación del acto de que se trate'],['82','Cuando el último día del plazo sea inhábil, se entenderá prorrogado al primer día hábil siguiente.']],fin:''},
 CPP:{nombre:'Proceso penal',ley:'CPP',art:'168',habiles:true,meses:false,citas:[['167','Estos correrán desde que comienza el día siguiente a aquél en que se efectuó la notificación y vencerán a las veinticuatro horas del día final.'],['168','en los términos por día no se contarán los de asueto, descanso semanal ni los días inhábiles.']],fin:'Vence a las veinticuatro horas de ese día. Fuera del horario hábil, el escrito se presenta al juzgado de turno (art. 167).',ojo:'No sirve para los términos sobre la libertad del imputado: esos se cuentan en días continuos (art. 169).'},
 CTRIB:{nombre:'Trámite tributario',ley:'CTRIB',art:'10',habiles:true,meses:false,citas:[['10','Si se señalan por días, se entenderá que son hábiles y se computarán desde el día siguiente al de la notificación del correspondiente acto administrativo'],['10','se prorrogarán hasta el día hábil siguiente']],fin:''},
 CC:{nombre:'Plazo civil o de contrato, en días corridos',ley:'CC',art:'46',habiles:false,meses:true,citas:[['46','se entenderá que han de ser completos; y correrán además hasta la medianoche del último día del plazo.'],['46','El primero y último día de un plazo de meses o años deberán tener un mismo número en los respectivos meses.'],['48','se comprenderán aun los días feriados']],fin:'Vence a la medianoche en que termina ese día.',ojo:'Revisá el contrato o la ley: pueden fijar otra forma de contar (art. 46).'}
};
// Ley de Asuetos, Vacaciones y Licencias de los Empleados Públicos, art. 1, según el PDF oficial con esta huella. Si la Asamblea publica otro, construir.py retira los plazos.
export const ASUETOS={ficha:'2147',sha:'32e263628483',textos:['TODOS LOS DOMINGOS Y SÁBADOS DEL AÑO; EL 1 DE MAYO, "DÍA DEL TRABAJO"; EL 10 DE MAYO, "DÍA DE LA MADRE"; EL 15 DE SEPTIEMBRE, "DÍA DE LA INDEPENDENCIA PATRIA" […] Y, EL 2 DE NOVIEMBRE, "DÍA DE LOS DIFUNTOS"','Gozarán de licencia a título de vacaciones durante tres períodos en el año: uno de ocho días, durante Semana Santa; uno de seis días del 1° al 6 de agosto, y uno de diez días del 24 de diciembre al 2 de enero inclusive.']};
const DIA=864e5,iso=d=>d.toISOString().slice(0,10),de=s=>{const d=new Date(s+'T00:00:00Z');if(isNaN(d)||iso(d)!==s)throw Error('fecha');return d};
export function pascua(a){const b=a%19,c=Math.floor(a/100),d=a%100,e=Math.floor(c/4),f=c%4,g=Math.floor((c+8)/25),h=Math.floor((c-g+1)/3),i=(19*b+c-e-h+15)%30,k=Math.floor(d/4),l=d%4,m=(32+2*f+2*k-i-l)%7,n=Math.floor((b+11*i+22*m)/451),o=i+m-7*n+114;return new Date(Date.UTC(a,Math.floor(o/31)-1,o%31+1))}
// Por qué no se cuenta un día; '' si es hábil. Ante la duda no se descuenta, para que la fecha salga antes y no después.
export function inhabil(d){const s=d.getUTCDay();if(s===0)return 'domingo';if(s===6)return 'sábado';const m=d.getUTCMonth()+1,x=d.getUTCDate(),q=m*100+x;
 if(q===501)return 'Día del Trabajo';if(q===510)return 'Día de la Madre';if(q===915)return 'Día de la Independencia';if(q===1102)return 'Día de los Difuntos';
 if(q>=801&&q<=806)return 'vacación de agosto';if(q>=1224||q<=102)return 'vacación de fin de año';
 const r=(pascua(d.getUTCFullYear())-d)/DIA;return r>=2&&r<=6?'vacación de Semana Santa':''}
// contar(fecha de notificación, cantidad, 'dias'|'meses'|'anios', regla, {quitar: días que sí trabajaron, poner: días que no trabajaron})
export function contar(desde,n,unidad,regla,{si=[],no=[]}={}){const R=REGLAS[regla],a=de(desde);n=Number(n);if(!R||!Number.isInteger(n)||n<1||n>(unidad==='dias'?1000:unidad==='meses'?240:50)||unidad!=='dias'&&!R.meses)throw Error('plazo');
 const por=d=>{const t=iso(d);return no.includes(t)?'agregado por vos':si.includes(t)?'':inhabil(d)},saltos=[],ojo=new Set();let d=a;
 const mira=()=>{const p=por(d),r=(pascua(d.getUTCFullYear())-d)/DIA;if(R.habiles){if(p&&!/^(sábado|domingo)$/.test(p))saltos.push([iso(d),p]);if(p==='vacación de agosto')ojo.add('agosto');if(r===-1)ojo.add('pascua')}return p};
 if(unidad==='dias'){let c=0;while(c<n){d=new Date(+d+DIA);if(!R.habiles||!mira())c++}}
 else{const t=a.getUTCMonth()+(unidad==='meses'?n:12*n),y=a.getUTCFullYear()+Math.floor(t/12),m=t%12,u=new Date(Date.UTC(y,m+1,0)).getUTCDate();d=new Date(Date.UTC(y,m,Math.min(a.getUTCDate(),u)));ojo.add('meses');if(R.habiles)while(mira())d=new Date(+d+DIA)}
 return {vence:iso(d),saltos,ojo:[...ojo]}}
// ── Menciones a otros artículos ──
// Solo enlaza cuando no hay duda de qué ley se menciona. Si la hay, el texto queda como está.
const llano=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),dia=s=>{const m=/^(\d\d)\/(\d\d)\/(\d{4})$/.exec(s||'');return m?m[3]+m[2]+m[1]:''};
const NORMA=/\b(ley(?:es)?|codigos?|reglamentos?|constitucion|decretos?|convencion(?:es)?|convenios?|tratados?|acuerdos?|ordenanzas?|estatutos?|pacto|protocolo|normas?|instructivo|disposiciones|procesal)\b|\b(?:pr|pn|cn|com|c|tr|f|l)\./;
export function enlaces(texto,k,N,existe){const L=[],T=llano(texto);if(T.length!==texto.length)return L;
 const nombres=Object.keys(N).filter(x=>x!=='CN').map(x=>[llano(N[x].nombre),x]).sort((a,b)=>b[0].length-a[0].length),R=/\b(?:articulos?|arts?\.)\s+(\d+(?:\s?-\s?[a-z]{1,2}\b)?(?:\s*(?:,|\by\b|\be\b|\bo\b|\bu\b)\s*\d+(?:\s?-\s?[a-z]{1,2}\b)?)*)/g;let m;
 while(m=R.exec(T)){const i=m.index,f=i+m[0].length;if(i===0||T[i-1]==='\n'||/^\s*(bis|ter|quater)\b|^\s*[°º]|^[a-z\d]|^\s*\.?\s*-/.test(T.slice(f))||/[»"“]\s*$/.test(T.slice(Math.max(0,i-2),i)))continue;
  const cola=T.slice(f,f+140).split(/;|\.\s|\n/)[0],q=NORMA.exec(T.slice(f,f+140).split(/;|\.\s(?=\S{3})|\n/)[0].slice(0,100)),antes=T.slice(Math.max(0,i-110),i).split(/;|\.\s|\n/).pop();let d='';
  if(q){const p=T.slice(f,f+q.index),r=T.slice(f+q.index);
   if(/\b(este|esta|presente|estas)\s+(mism[oa]\s+)?$/.test(p)){if(/^(ley|codigo|constitucion)\b/.test(q[0]))d=k}
   else if(/\b(del?|de la|en la|en el|la|el|con la|con el)\s+$/.test(p)){const s=nombres.find(([x])=>r.startsWith(x)&&!/^[a-z0-9]/.test(r.slice(x.length)));
    if(s&&!/^\s+(de|del|para|en|sobre|contra|militar|anterior|derogad[oa]|y\s+(de|del|su))\b/.test(r.slice(s[0].length))){const a=dia(N[s[1]].emision),b=dia(N[k].emision);if(s[1]===k||a&&b&&a<=b)d=s[1]}
    else if(/^constitucion(\s+de la republica)?(?!\s+(de|del|politica|anterior))\b/.test(r)&&N.CN&&(k==='CN'||dia(N[k].emision)>='19831216'))d='CN'}
  }else if(!/\b(mism[oa]s?|citad[oa]s?|referid[oa]s?|mencionad[oa]s?|dich[oa]s?|expresad[oa]s?|ibidem)\b/.test(cola.slice(0,60))&&!NORMA.test(antes.replace(/\b(este|esta|presente)\s+(ley|codigo|constitucion)\b/g,'')))d=k;
  // Si deroga o reforma otra ley, habla de un texto que ya no es el que muestra la biblioteca.
  if(!d||d!==k&&/derog|reform|modific|sustit|adicion|incorpor|suprim/.test(T.slice(Math.max(0,i-500),i).split(/\.\s(?=\S{3})|\n/).pop()+cola))continue;for(const x of m[1].matchAll(/\d+(?:\s?-\s?[a-z]{1,2}\b)?/g)){const n=existe(d,x[0].replace(/\s/g,'').toUpperCase());if(n)L.push({i:f-m[1].length+x.index,f:f-m[1].length+x.index+x[0].length,k:d,n})}}
 return L}
