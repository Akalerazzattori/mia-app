/* M.I.A. · Mía APRENDE sola, dentro del aparato (v160). Nada sale del móvil: se guarda en localStorage («mia_aprende»).
   Técnicas públicas y sencillas (ver /mnt/project-files/comprension/LO_QUE_NO_HEMOS_TENIDO_EN_CUENTA.md):
   1. Diccionario personal del dictado: si corriges lo que escribió el micro («en carna» → «Encarna»), lo apunta
      y la próxima vez lo arregla sola (como los teclados del móvil).
   2. Reformulaciones (autoaprendizaje tipo Alexa): si una frase no la entiende (cae en charla libre o sin cerebro) y en menos
      de un minuto la dices de otra forma que SÍ entiende, apunta que la primera quería decir lo mismo.
   3. «No, me refería a…»: la frase corregida se guarda igual que una reformulación.
   Se ve y se borra hablando: «¿qué has aprendido?», «olvida lo que has aprendido». En modo sin memoria no aprende. */
(function(){
'use strict';
var K='mia_aprende',MAX_DIC=300,MAX_REF=300;
function norm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9ñ ]/g,' ').replace(/\s+/g,' ').trim()}
function lee(){try{var d=JSON.parse(localStorage.getItem(K)||'{}');d.dic=d.dic||{};d.ref=d.ref||{};return d}catch(e){return {dic:{},ref:{}}}}
function guarda(d){try{localStorage.setItem(K,JSON.stringify(d))}catch(e){}}
var D=lee();
function puede(){try{return !(window.PRIV&&window.PRIV.sin_memoria)&&localStorage.getItem('mia_aprende_no')!=='1'}catch(e){return true}}
function poda(o,max){var ks=Object.keys(o);if(ks.length<=max)return;ks.sort(function(a,b){return (o[a].ts||0)-(o[b].ts||0)});ks.slice(0,ks.length-max).forEach(function(k){delete o[k]})}

/* ---------- 1. dictado personal ---------- */
function toks(s){return String(s||'').replace(/[.,;:!?¿¡«»"]/g,' ').split(/\s+/).filter(Boolean)}
// Alinea las dos frases (subsecuencia común más larga) y saca los trozos cambiados de 1 a 3 palabras
function cambios(a,b){var A=toks(a),B=toks(b),n=A.length,m=B.length,i,j,L=[];
 for(i=0;i<=n;i++){L.push(new Array(m+1).fill(0))}
 for(i=n-1;i>=0;i--)for(j=m-1;j>=0;j--)L[i][j]=norm(A[i])===norm(B[j])?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
 var out=[],ia=[],ib=[];i=0;j=0;
 function cierra(){if((ia.length||ib.length)&&ia.length&&ib.length&&ia.length<=3&&ib.length<=3)out.push([ia.join(' '),ib.join(' ')]);ia=[];ib=[]}
 while(i<n&&j<m){if(norm(A[i])===norm(B[j])){cierra();i++;j++}else if(L[i+1][j]>=L[i][j+1]){ia.push(A[i]);i++}else{ib.push(B[j]);j++}}
 ia=ia.concat(A.slice(i));ib=ib.concat(B.slice(j));cierra();   // si solo sobra por un lado es que lo has añadido: no es una corrección
 return out}
function dictadoCorregido(orig,corregido){if(!puede()||!orig||!corregido)return [];var cs=cambios(orig,corregido),hechos=[];
 cs.forEach(function(c){var k=norm(c[0]);if(!k||k===norm(c[1])||k.length<2)return;
  var x=D.dic[k]||{a:c[1],n:0};if(norm(x.a)!==norm(c[1]))x={a:c[1],n:0};x.n++;x.ts=Date.now();D.dic[k]=x;hechos.push(c)});
 if(hechos.length){poda(D.dic,MAX_DIC);guarda(D)}return hechos}
// Se aplica con 1 corrección si es de 2-3 palabras («en carna» → «Encarna») y con 2 si es una sola palabra (más riesgo)
function aplicaDictado(raw){var r=String(raw||''),cambio=[];if(!Object.keys(D.dic).length)return {txt:r,cambios:cambio};
 Object.keys(D.dic).sort(function(a,b){return b.length-a.length}).forEach(function(k){var x=D.dic[k];if(x.n<(k.indexOf(' ')>0?1:2))return;
  var pal=k.split(' ').map(function(w){return w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}).join('[\\s,]+');
  var re=new RegExp('(^|[^\\wáéíóúñü])('+pal.replace(/a/g,'[aá]').replace(/e/g,'[eé]').replace(/i/g,'[ií]').replace(/o/g,'[oó]').replace(/u/g,'[uúü]')+')(?=$|[^\\wáéíóúñü])','i');
  if(re.test(r)){r=r.replace(re,function(m0,p,q){cambio.push([q,x.a]);return p+x.a})}});
 return {txt:r,cambios:cambio}}

/* ---------- 2 y 3. reformulaciones ---------- */
var FALLO=/^(?:charla-libre|libre|sin-cerebro|sin-cerebro-frase|relleno|no-entiendo|pide-datos-vacio)$/;
var BUENO=/^(?:regla|regla-|herramienta|conector|charla$|tema|temas|contexto|refran|expresion|cuerpo|diccionario|profunda|recordatorio|subtexto|lengua-negacion|nucleo|cuidado|delicado|crisis)/;
var ULT=null;   // último turno: {raw, n, via, ts}
function tri(n){var s=' '+n+' ',m={};for(var i=0;i<s.length-2;i++){var g=s.slice(i,i+3);m[g]=(m[g]||0)+1}return m}
function cos(a,b){var d=0,na=0,nb=0,k;for(k in a){na+=a[k]*a[k];if(b[k])d+=a[k]*b[k]}for(k in b)nb+=b[k]*b[k];return d/Math.sqrt(na*nb||1)}
function apuntaRef(mala,buena,por){var k=norm(mala);if(!k||k===norm(buena)||k.split(' ').length>14)return;
 var prev=D.ref[k]&&norm(D.ref[k].a)===norm(buena)?D.ref[k]:null;if(prev&&prev.por!=='duda')por=prev.por;
 D.ref[k]={a:buena,ts:Date.now(),por:por,n:(prev?prev.n:0)+1};poda(D.ref,MAX_REF);guarda(D);
 if(vale(D.ref[k]))try{if(window.LENGUA&&window.LENGUA.aprendeIntencion)window.LENGUA.aprendeIntencion(mala,buena)}catch(e){}}   // v163: también ajusta su clasificador
// Lo llama traza(raw, via) en mia.html: así sabe si cada frase se entendió o no
function via(raw,v){if(!raw||!v||/^lengua: |^lengua$|^gramatica|^aprend/.test(v))return;var n=norm(raw),ahora=Date.now();
 if(!puede()){ULT={raw:raw,n:n,via:v,ts:ahora};return}
 var esBueno=BUENO.test(v)&&!FALLO.test(v),corrige=window.MIA_LENGUA&&MIA_LENGUA.correccion;
 if(ULT&&ULT.n!==n&&ahora-ULT.ts<60000&&esBueno){
  if(corrige&&window.MIA_LENGUA.orig)apuntaRef(ULT.raw,raw,'corregida');                       // «no, me refería a…»
  else if(FALLO.test(ULT.via)){var c=cos(tri(ULT.n),tri(n));
   // se parece algo (habla de lo mismo) pero no es la misma frase; y no es otra cosa sin relación
   var comun=ULT.n.split(' ').filter(function(w){return w.length>3&&(' '+n+' ').indexOf(' '+w+' ')>=0}).length;
   if(c>=0.25&&c<0.95||comun>=1&&c>=0.15)apuntaRef(ULT.raw,raw,'dicha de otra forma');
   // palabras del todo distintas («mover el esqueleto» → «pon música para bailar»): puede ser un cambio de tema, así que
   // solo cuenta si pasa dos veces (se guarda como duda hasta entonces)
   else if(ahora-ULT.ts<30000&&c<0.95){apuntaRef(ULT.raw,raw,'duda');}}}
 ULT={raw:raw,n:n,via:v,ts:ahora}}
// Antes de entender: si la frase es una de las que no entendía, se cambia por la que sí
function vale(x){return x&&(x.por!=='duda'||x.n>=2)}
function reescribe(raw){var n=norm(raw),x=D.ref[n];if(vale(x))return {txt:x.a,de:'igual'};
 var best=null,bc=0,tn=tri(n);for(var k in D.ref){if(!vale(D.ref[k]))continue;var c=cos(tn,tri(k));if(c>bc){bc=c;best=k}}
 if(best&&bc>=0.88&&Math.abs(best.split(' ').length-n.split(' ').length)<=2)return {txt:D.ref[best].a,de:'parecida'};
 return null}

/* ---------- 4. verlo y borrarlo hablando ---------- */
function orden(raw){var t=norm(raw);
 if(/^(?:(?:oye |mia )*)(?:que has aprendido|que has aprendido de mi|que cosas has aprendido|ensename lo que has aprendido|que te he ensenado|que me has aprendido)$/.test(t)){
  var dic=Object.keys(D.dic).filter(function(k){return D.dic[k].n>=1}),ref=Object.keys(D.ref).filter(function(k){return vale(D.ref[k])});
  if(!dic.length&&!ref.length)return {r:'Todavía nada. Cuando corriges lo que escribe el micro, o me dices algo de otra forma después de no entenderte, lo apunto aquí en tu móvil para la próxima.',e:'curiosa'};
  var p=[];if(dic.length)p.push('del dictado: '+dic.slice(-5).map(function(k){return '«'+k+'» es «'+D.dic[k].a+'»'}).join(', '));
  if(ref.length)p.push('frases: '+ref.slice(-5).map(function(k){return '«'+k+'» quiere decir «'+D.ref[k].a+'»'}).join(', '));
  return {r:'He aprendido de ti '+(dic.length+ref.length)+' cosas, y se quedan en tu móvil. Las últimas, '+p.join('; ')+'. Si quieres, di «olvida lo que has aprendido».',e:'contenta'}}
 if(/^(?:(?:oye |mia )*)(?:olvida|borra|olvidate de) (?:todo )?lo que has aprendido(?: de mi)?$/.test(t)){D={dic:{},ref:{}};guarda(D);ULT=null;try{window.LENGUA&&window.LENGUA.olvidaIntencion&&window.LENGUA.olvidaIntencion()}catch(e){}return {r:'Hecho: he borrado todo lo que había aprendido de ti. Empiezo de cero.',e:'curiosa'}}
 if(/^(?:(?:oye |mia )*)(?:no aprendas (?:nada )?de mi|deja de aprender(?: de mi)?|no quiero que aprendas)$/.test(t)){try{localStorage.setItem('mia_aprende_no','1')}catch(e){}return {r:'Vale, ya no aprendo nada de lo que digas. Si cambias de idea, di «puedes aprender de mí».',e:'curiosa'}}
 if(/^(?:(?:oye |mia )*)(?:puedes aprender de mi|vuelve a aprender|aprende de mi)$/.test(t)){try{localStorage.removeItem('mia_aprende_no')}catch(e){}return {r:'¡Genial! Vuelvo a aprender de cómo me hablas, y todo se queda en tu móvil.',e:'contenta'}}
 return null}

var API={dictadoCorregido:dictadoCorregido,aplicaDictado:aplicaDictado,via:via,reescribe:reescribe,orden:orden,cambios:cambios,
 datos:function(){return JSON.parse(JSON.stringify(D))},olvida:function(){D={dic:{},ref:{}};guarda(D);ULT=null;try{window.LENGUA&&window.LENGUA.olvidaIntencion&&window.LENGUA.olvidaIntencion()}catch(e){}},_ult:function(){return ULT}};
if(typeof window!=='undefined')window.APRENDE=API;
if(typeof module!=='undefined')module.exports=API;
})();
