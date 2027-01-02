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
 // k nulo: un texto cualquiera, sin ley propia (lo que llega de otra app).
 while(m=R.exec(T)){const i=m.index,f=i+m[0].length;if(k!==null&&(i===0||T[i-1]==='\n')||/^\s*(bis|ter|quater)\b|^\s*[°º]|^[a-z\d]|^\s*\.?\s*-/.test(T.slice(f))||/[»"“]\s*$/.test(T.slice(Math.max(0,i-2),i)))continue;
  const cola=T.slice(f,f+140).split(/;|\.\s|\n/)[0],q=NORMA.exec(T.slice(f,f+140).split(/;|\.\s(?=\S{3})|\n/)[0].slice(0,100)),antes=T.slice(Math.max(0,i-110),i).split(/;|\.\s|\n/).pop();let d='';const g=k===null&&/^\s*,?\s*(?:del?\s+)?([A-Z][A-Z0-9]{1,7})\b/.exec(texto.slice(f));
  if(g&&N[g[1]])d=g[1];else if(q){const p=T.slice(f,f+q.index),r=T.slice(f+q.index);
   if(/\b(este|esta|presente|estas)\s+(mism[oa]\s+)?$/.test(p)){if(/^(ley|codigo|constitucion)\b/.test(q[0]))d=k}
   else if(/\b(del?|de la|en la|en el|la|el|con la|con el)\s+$/.test(p)){const s=nombres.find(([x])=>r.startsWith(x)&&!/^[a-z0-9]/.test(r.slice(x.length)));
    if(s&&!/^\s+(de|del|para|en|sobre|contra|militar|anterior|derogad[oa]|y\s+(de|del|su))\b/.test(r.slice(s[0].length))){const a=dia(N[s[1]].emision),b=k&&dia(N[k].emision);if(s[1]===k||k===null||a&&b&&a<=b)d=s[1]}
    else if(/^constitucion(\s+de la republica)?(?!\s+(de|del|politica|anterior))\b/.test(r)&&N.CN&&(k==='CN'||k===null||dia(N[k].emision)>='19831216'))d='CN'}
  }else if(!/\b(mism[oa]s?|citad[oa]s?|referid[oa]s?|mencionad[oa]s?|dich[oa]s?|expresad[oa]s?|ibidem)\b/.test(cola.slice(0,60))&&!NORMA.test(antes.replace(/\b(este|esta|presente)\s+(ley|codigo|constitucion)\b/g,'')))d=k;
  // Si deroga o reforma otra ley, habla de un texto que ya no es el que muestra la biblioteca.
  if(!d||k!==null&&d!==k&&/derog|reform|modific|sustit|adicion|incorpor|suprim/.test(T.slice(Math.max(0,i-500),i).split(/\.\s(?=\S{3})|\n/).pop()+cola))continue;for(const x of m[1].matchAll(/\d+(?:\s?-\s?[a-z]{1,2}\b)?/g)){const n=existe(d,x[0].replace(/\s/g,'').toUpperCase());if(n)L.push({i:f-m[1].length+x.index,f:f-m[1].length+x.index+x[0].length,k:d,n})}}
 return L}
// ── Prestaciones del Código de Trabajo ──
// Frases literales en que se apoya cada cálculo; si una deja de estar en el texto oficial, la app retira la calculadora.
export const PRESTA={
 indemnizacion:[['58','con una cantidad equivalente al salario básico de treinta días por cada año de servicios y proporcionalmente por fracciones de año. En ningún caso la indemnización será menor del equivalente al salario básico de quince días.'],['58','NINGÚN SALARIO PODRÁ SER SUPERIOR A CUATRO VECES EL SALARIO MÍNIMO DIARIO LEGAL VIGENTE.']],
 plazo:[['59','con una cantidad equivalente al salario básico que hubiere devengado en el tiempo que faltare para que venza el plazo, pero en ningún caso la indemnización podrá exceder de la que le correspondería si hubiere sido contratado por tiempo indefinido.']],
 vacacion:[['177','un período de vacaciones cuya duración será de quince días, los cuales serán remunerados con una prestación equivalente al salario ordinario correspondiente a dicho lapso más un 30% del mismo.']],
 doscientos:[['180','deberá acreditar un mínimo de doscientos días trabajados en el año']],
 extra:[['184','deberá aumentarse la remuneración de las vacaciones en un 25% por cada una de ellas, siempre que durante éstas se interrumpan aquéllas.']],
 vacacionProporcional:[['187','tendrá derecho a que se le pague la remuneración de los días que, de manera proporcional al tiempo trabajado, le correspondan en concepto de vacaciones.']],
 vacacionDebida:[['187','Pero si ya hubiere terminado el año continuo de servicio, aunque el contrato terminare sin responsabilidad para el patrono, éste deberá pagar al trabajador la retribución a que tiene derecho en concepto de vacaciones.']],
 aguinaldo:[['198','1º PARA QUIEN TUVIERE UN AÑO Y MENOS DE TRES AÑOS DE SERVICIO, LA PRESTACIÓN EQUIVALENTE AL SALARIO DE QUINCE DÍAS; 2º PARA QUIEN TUVIERE TRES AÑOS O MÁS Y MENOS DE DIEZ AÑOS DE SERVICIO, LA PRESTACIÓN EQUIVALENTE AL SALARIO DE DIECINUEVE DÍAS; y, 3º PARA QUIEN TUVIERE DIEZ O MÁS AÑOS DE SERVICIO, UNA PRESTACIÓN EQUIVALENTE AL SALARIO DE VEINTIÚN DÍAS.'],['200','SE TOMARÁ COMO FECHA DE REFERENCIA EL DOCE DE DICIEMBRE DE CADA AÑO.']],
 aguinaldoMenos:[['197','TENDRÁN DERECHO A QUE SE LES PAGUE LA PARTE PROPORCIONAL AL TIEMPO LABORADO DE LA CANTIDAD QUE LES HABRÍA CORRESPONDIDO SI HUBIEREN COMPLETADO UN AÑO DE SERVICIO A LA FECHA INDICADA.']],
 aguinaldoProporcional:[['202','EL TRABAJADOR TENDRÁ DERECHO A QUE SE LE PAGUE LA REMUNERACIÓN DE LOS DÍAS QUE, DE MANERA PROPORCIONAL AL TIEMPO TRABAJADO, LE CORRESPONDA EN CONCEPTO DE AGUINALDO.']],
 diario:[['142','La cantidad que resulte de dividir la suma estipulada por semana, quincena, mes u otra unidad de tiempo, entre el número total de días contenidos en el período de que se trate;']],
 reclamo:[['610','Prescriben en sesenta días las acciones de terminación de contrato de trabajo por causas legales, reclamo de indemnización por despido de hecho'],['613','prescribirán en ciento ochenta días, contados a partir de la fecha en que debió efectuarse dicho pago.']]
};
export const PERIODO={mes:30,quincena:15,semana:7,dia:1};
const masAnios=(d,n)=>{const y=d.getUTCFullYear()+n,m=d.getUTCMonth();return new Date(Date.UTC(y,m,Math.min(d.getUTCDate(),new Date(Date.UTC(y,m+1,0)).getUTCDate())))},centavos=x=>Math.round((x+1e-9)*100)/100;
// Años cumplidos de fecha a fecha y la parte del año que corre. «hasta» no se incluye.
export function servicio(desde,hasta){let a=hasta.getUTCFullYear()-desde.getUTCFullYear();if(masAnios(desde,a)>hasta)a--;const i=masAnios(desde,a),s=masAnios(desde,a+1);return {anios:a,dias:Math.round((hasta-i)/DIA),de:Math.round((s-i)/DIA),parte:(hasta-i)/(s-i)}}
const escala=a=>a>=10?21:a>=3?19:15;
function aguinaldoDe(ini,anio,d){const c=new Date(Date.UTC(anio,11,12));if(ini>=c)return null;const s=servicio(ini,c);return s.anios>=1?{dias:escala(s.anios),parte:1,anios:s.anios,monto:centavos(d*escala(s.anios))}:{dias:15,parte:s.parte,corridos:s.dias,de:s.de,anios:0,monto:centavos(d*15*s.parte)}}
// x = {que:'despido'|'vacacion'|'aguinaldo', salario, periodo, minimo, inicio, fin (último día trabajado), vence (contrato a plazo), debeVacacion, debeAguinaldo, techo, comida, anio}
export function calcular(x){const s=Number(x.salario),q=PERIODO[x.periodo];if(!q||!(s>0)||s>1e7)throw Error('salario');const d=s/q,R={diario:d,filas:[],total:0},fila=(clave,monto,mas)=>{R.filas.push({clave,monto,...mas});R.total=centavos(R.total+monto)};
 if(x.que==='vacacion'){const n=(x.techo?1:0)+(x.comida?1:0),b=centavos(d*15*1.3);fila('vacacion',b);if(n)fila('extra',centavos(d*15*1.3*.25*n),{n});return R}
 const ini=de(x.inicio);
 if(x.que==='aguinaldo'){const a=aguinaldoDe(ini,Number(x.anio),d);if(!a)throw Error('inicio');fila(a.parte===1?'aguinaldo':'aguinaldoMenos',a.monto,a);return R}
 const hasta=new Date(+de(x.fin)+DIA);if(ini>=hasta||hasta-ini>70*366*DIA)throw Error('fechas');const t=servicio(ini,hasta);R.servicio=t;
 const m=Number(x.minimo);if(x.minimo!==''&&x.minimo!==undefined&&!(m>0&&m<1e6))throw Error('minimo');const tope=m>0?4*m/30:0,b=tope&&d>tope?tope:d;R.tope=tope?(d>tope?'aplica':'no'):'falta';R.topeDiario=tope;
 const calc=b*30*(t.anios+t.parte),piso=b*15,ind=Math.max(calc,piso);
 if(x.vence){const v=de(x.vence),r=Math.round((v-hasta)/DIA)+1;if(r<1)throw Error('vence');const y=d*r;fila('plazo',centavos(Math.min(y,ind)),{faltan:r,limite:y>ind,indefinido:centavos(ind)})}
 else fila('indemnizacion',centavos(ind),{base:b,piso:calc<piso});
 if(x.debeVacacion&&t.anios>=1)fila('vacacionDebida',centavos(d*15*1.3));
 if(t.dias)fila('vacacionProporcional',centavos(d*15*1.3*t.parte),{corridos:t.dias,de:t.de});
 // El año del aguinaldo corre de un 12 de diciembre al siguiente, o desde que entró si fue después.
 let y=hasta.getUTCFullYear();if(Date.UTC(y,11,12)>=+hasta)y--;const c=new Date(Date.UTC(y,11,12)),p=ini>c?ini:c,an=(hasta-p)/DIA,ty=(Date.UTC(y+1,11,12)-c)/DIA,e=escala(t.anios);
 if(x.debeAguinaldo){const a=aguinaldoDe(ini,y,d);if(a)fila(a.parte===1?'aguinaldo':'aguinaldoMenos',a.monto,{...a,anio:y})}
 fila('aguinaldoProporcional',centavos(d*e*an/ty),{dias:e,corridos:an,de:ty,desde:iso(p)});return R}
