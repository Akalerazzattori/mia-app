/* M.I.A. · capa de LENGUA (v160). Va delante de la cadena de respuestas de Mía (reply() en mia.html).
   No contesta nada por sí sola salvo «¿el qué?»: prepara la frase para que las reglas la entiendan.
   Piezas (ver /mnt/project-files/comprension/INVENTARIO_PIEZAS_ASISTENTE.md):
     1. dictado()   : arregla lo que el micro o el teclado escriben mal («kiero», «aver», «me boy», «tb»)
                      con la lista pública de palabras (lengua_datos.js, FrequencyWords CC BY-SA 4.0).
     2. apocopes y diminutivos: «el finde», «la profe», «un cafelito» → fin de semana, profesora, café.
     3. negacion()  : qué niega la frase y hasta dónde llega el «no» («no quiero ir pero sí salir»),
                      litotes («no está mal» = está bien) y frases hechas («no pasa nada»).
     4. modo()      : pregunta, petición, orden, deseo, duda, exclamación, afirmación.
     5. hilo        : recuerda los últimos turnos; «¿y mañana?», «¿y en Madrid?» completan la pregunta anterior;
                      «eso», «ella», «lo de antes» apuntan a lo último nombrado; «¿el qué?» repite lo último de Mía.
     6. partes()    : varias peticiones en una frase («pon música y dime la hora»).
     7. numeros()   : números dichos con palabras («veintitrés», «mil doscientos») → cifras.
     8. entidades() : personas («la Encarna», «mi cuñado»), lugares («en Sevilla»), cosas («las pastillas»).
   La gramática (conjugaciones, personas, sujeto) es de src/web/gramatica.js (window.Gramatica); si está, se usa. */
(function(){
'use strict';
function norm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9ñ ]/g,' ').replace(/\s+/g,' ').trim()}
function sinTilde(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').normalize('NFC')}
/* n con virgulilla: normalize('NFD') la rompe en n + ~; se protege */
function clave(w){return sinTilde(String(w).replace(/ñ/g,'\u0001').replace(/Ñ/g,'\u0001')).replace(/\u0001/g,'ñ')}

/* ---------- 0. diccionario ---------- */
var RANGO=null;            // clave sin tildes → posición por frecuencia (0 = la más usada)
var FORMA=null;            // clave sin tildes → palabra con tildes
function carga(){if(RANGO)return;RANGO=Object.create(null);FORMA=Object.create(null);
 var L=String((typeof window!=='undefined'&&window.LENGUA_PAL)||'').split(' ');
 for(var i=0;i<L.length;i++){var w=L[i];if(!w)continue;var k=clave(w);if(!(k in RANGO)){RANGO[k]=i;FORMA[k]=w}}}
var NOMBRES=null;function nombres(){if(!NOMBRES){NOMBRES=Object.create(null);String((typeof window!=='undefined'&&window.LENGUA_NOMBRES_TXT)||'').split(' ').forEach(function(n){if(n)NOMBRES[n]=1})}return NOMBRES}
function esNombre(w){return clave(w) in nombres()}
// v163: municipios de España (src/web/lengua_lugares.js, INE): «vivo en malgrat de mar», «soy de león»
var LUG=null,LUGT=null;function lugaresIdx(){if(!LUG){LUG=Object.create(null);LUGT=Object.create(null);String((typeof window!=='undefined'&&window.LENGUA_LUGARES_TXT)||'').split('|').forEach(function(x){var k=norm(x.replace(/'/g,' '));if(!k)return;if(!(k in LUG))LUG[k]=x;k.split(' ').forEach(function(w){if(w.length>=5)LUGT[w]=1})})}return LUG}
function esLugarPal(w){lugaresIdx();return norm(w) in LUGT}
function lugarEn(toks,i){var L=lugaresIdx();for(var n=Math.min(6,toks.length-i);n>=1;n--){var k=toks.slice(i,i+n).join(' ');if(k in L&&(n>1||k.length>=4))return {n:n,nombre:L[k]}}return null}
// palabras que parecen de otro idioma (inglés sobre todo): no se tocan
var EXTRANJ=/[wk]|sh|th|ph|ck|hn|mpl|oo|ee|ou|gh|tz|dh|hh|yn|[^aeiou]y$|x$|[^aeiou]x|^[^aeiouáéíóú]*$|[^aeiouáéíóúdlnrszjyx]$|([^lrcn])\1/;
function existe(w){carga();return clave(w) in RANGO}
function rango(w){carga();var r=RANGO[clave(w)];return r===undefined?1e9:r}

/* ---------- 1. dictado ---------- */
// Abreviaturas de teclado y fallos fijos del micro (palabra entera, sin tildes)
var ABREV={k:'que',q:'que',ke:'que',xq:'porque',pq:'porque',xk:'porque',porq:'porque',tb:'también',tmb:'también',tbn:'también',
 bn:'bien',mñn:'mañana',mñna:'mañana',dnd:'dónde',tqm:'te quiero mucho',msj:'mensaje',xa:'para',x:'por',d:'de',
 aver:'a ver',haber_:'',enserio:'en serio',osea:'o sea',nose:'no sé',nosé:'no sé',porfavor:'por favor',
 aki:'aquí',aqui:'aquí',ahi_:'',ola:'',kiero:'quiero',kieres:'quieres',kien:'quién',ke_:'',
 sta:'está',toy:'estoy',tas:'estás',tamos:'estamos',pa:'',na:'',
 acerlo:'hacerlo',acer:'hacer',aser:'hacer',aora:'ahora',aorita:'ahorita',echo_:'',iva_:'',boi:'voy',vamo:'vamos'};
['haber_','ahi_','ola','ke_','echo_','iva_','pa','na'].forEach(function(k){delete ABREV[k]});
// Palabras que NO se tocan aunque no estén en la lista (nombres propios, siglas, cosas de Mía)
var PROTEGE=/^(?:mia|maui|pony|minipony|whatsapp|wifi|ok|vale|jaja\w*|jeje\w*|jiji\w*|xd|uff+|buah|wala|ostras|hala|ains?|ay+|eh+|mmm+|hum+|ejem|puaj|bua+|grr+|zzz+)$/;
// «me boy» (voy), «e ido» (he ido), «a echo» (ha hecho), «ay que» (hay que), «halla» / «haya» / «allá»: dependen de la de al lado
var PARES=[
 [/\bme boy\b/g,'me voy'],[/\bte boy\b/g,'te voy'],[/\bboy a\b/g,'voy a'],[/\bbamos a\b/g,'vamos a'],
 [/^e (ido|hecho|dicho|visto|estado|tenido|comido|dormido|llamado|pensado|olvidado|perdido|encontrado|terminado|acabado|leido|escrito|vuelto|salido|llegado|hablado|podido|querido)\b/g,'he $1'],
 [/\b(yo|me|te|se|ya|no) e (ido|hecho|echo|dicho|visto|estado|tenido|comido|dormido|llamado|pensado|olvidado|perdido|encontrado|terminado|acabado|leido|escrito|vuelto|salido|llegado|hablado|podido|querido)\b/g,'$1 he $2'],
 [/\b(?:a|ha) echo\b/g,'ha hecho'],[/\b(he|has|ha|hemos|habeis|han) echo\b/g,'$1 hecho'],
 [/^ay que\b/g,'hay que'],[/\bay que\b(?! ver)/g,'hay que'],[/\bno ay\b/g,'no hay'],[/\bya no ay\b/g,'ya no hay'],[/^ay (algo|alguien|alguna|algun|mucho|mucha|poco|poca|un|una)\b/g,'hay $1'],
 [/\ba ver si\b/g,'a ver si'],[/\bhaber si\b/g,'a ver si'],[/\bhaber que\b/g,'a ver qué'],[/^haber\b(?= (?:que|como|cuando|donde|quien|si)\b)/g,'a ver'],
 [/\bvoy haber\b/g,'voy a ver'],[/\bvamos haber\b/g,'vamos a ver'],[/\bvoy a ber\b/g,'voy a ver'],
 [/\btengo que a(cer|ser)\b/g,'tengo que hacer'],[/\bva(?:s|mos)? a a(cer|ser)\b/g,function(m){return m.replace(/a a(?:cer|ser)$/,'a hacer')}],
 [/\b(?:a|ha) ido\b/g,'ha ido'],[/\bvalla\b(?= (?:tela|tela marinera|por dios|hombre|tio|tia|lio|dia|dia mas|susto|pena|rollo|plan|ni|que)\b)/g,'vaya'],
 [/^valla\b/g,'vaya'],[/\bque valla\b/g,'que vaya'],[/\bnose\b/g,'no sé'],[/\bsi no que\b/g,'sino que'],
 [/\bechar de menos\b/g,'echar de menos'],[/\bhecho de menos\b/g,'echo de menos'],[/\bte hecho de menos\b/g,'te echo de menos'],
 [/\bla echo de menos\b/g,'la echo de menos'],[/\blo hecho de menos\b/g,'lo echo de menos'],
 [/\bvoy a (?:a|ha)cer\b/g,'voy a hacer'],[/\bes(?:t|)ta (?:aciendo|asiendo)\b/g,'está haciendo'],[/\b(?:aciendo|asiendo)\b/g,'haciendo'],
 [/\btubo\b(?= (?:que|un|una|el|la|mucho|mucha|suerte|razon|tiempo|miedo|hambre|frio|calor))/g,'tuvo'],
 [/\bbaya\b(?= (?:a|al|por|con|que|bien|mal|tela|susto|dia))/g,'vaya']
];
var LETRAS='abcdefghijklmnñopqrstuvwxyz';
// cambios que el micro o los dedos hacen mucho: pesan menos (se prefieren)
var PRIMOS={b:'v',v:'b',y:'ll',ll:'y',s:'cz',c:'sz',z:'cs',g:'j',j:'g',i:'y',k:'cq',q:'ck'};
function edits1(w){var r=[],i,c;for(i=0;i<=w.length;i++){
  if(i<w.length)r.push([w.slice(0,i)+w.slice(i+1),1]);                                        // quitar
  if(i<w.length-1)r.push([w.slice(0,i)+w[i+1]+w[i]+w.slice(i+2),1]);                           // cambiar de sitio
  for(var j=0;j<LETRAS.length;j++){c=LETRAS[j];
   if(i<w.length&&c!==w[i])r.push([w.slice(0,i)+c+w.slice(i+1),(PRIMOS[w[i]]||'').indexOf(c)>=0?0.4:1]);   // cambiar
   r.push([w.slice(0,i)+c+w.slice(i),c==='h'?0.4:1])}}                                         // añadir (la h muda pesa poco)
 return r}
// ¿es una forma de una palabra que sí está? (plurales, femeninos, verbos con «-me/-lo», conjugaciones, derivadas).
// Si lo es, NO se corrige: «gallegos», «recomiéndame», «amaneces», «conectores» son palabras buenas aunque no estén en la lista.
var VERB=/(?:ando|iendo|yendo|ado|ada|ados|adas|ido|ida|idos|idas|as|es|a|e|o|amos|emos|imos|ais|eis|is|an|en|aba|abas|abamos|aban|ia|ias|iamos|ian|are|aras|ara|aremos|aran|ere|eras|era|eremos|eran|ire|iras|ira|iremos|iran|aria|arias|arian|eria|erias|erian|iria|irias|irian|ase|ases|ara|aras|iese|ieses|iera|ieras|aste|iste|asteis|isteis|aron|ieron|io|o|e|ad|ed|id|ar|er|ir)$/;
function hay(x){return x.length>=4&&x in RANGO}
function familia(k){
 var m,b;
 if((m=k.match(/^(.{3,}?)(?:es|s)$/))&&(hay(m[1])||hay(m[1]+'o')||hay(m[1]+'a')||hay(m[1]+'e')||hay(k.slice(0,-1))))return true;      // plurales
 if((m=k.match(/^(.{3,})[ao]s?$/))&&(hay(m[1]+'o')||hay(m[1]+'a')||hay(m[1]+'os')||hay(m[1]+'as')))return true;                     // femenino/masculino
 if((m=k.match(/^(.{2,}?)(?:melo|mela|melos|melas|telo|tela|telos|telas|selo|sela|selos|selas|noslo|nosla|me|te|se|lo|la|le|nos|os|los|las|les)$/))){
  b=m[1];if(hay(b)||hay(b+'r')||/(?:a|e|i|ar|er|ir|ad|ed|id|ando|iendo)$/.test(b)&&familia2(b))return true}                          // ponérmelo, recomiéndame
 return familia2(k)}
function familia2(k){
 var raiz,i,suf=['ecito','ecita','cito','cita','ito','ita','itos','itas','illo','illa','illos','illas','ando','iendo','yendo','amos','emos','imos','aremos','eremos','iremos','arian','erian','irian','aria','eria','iria','aba','abas','aban','ia','ias','ian','aste','iste','aron','ieron','ado','ada','ados','adas','ido','ida','idos','idas','ase','iese','iera','ara','as','es','an','en','a','e','o','is','ais','eis','ar','er','ir',
  'ores','ora','oras','or','ciones','cion','mente','bles','ble','miento','mientos','ista','istas','ismo','idad','idades','ero','era','eros','eras','eria','oso','osa','osos','osas'];
 for(i=0;i<suf.length;i++){var s=suf[i];if(k.length-s.length<3||k.slice(-s.length)!==s)continue;raiz=k.slice(0,-s.length);
  if(hay(raiz+'ar')||hay(raiz+'er')||hay(raiz+'ir')||raiz.length>=4&&(hay(raiz)||hay(raiz+'o')||hay(raiz+'a')||hay(raiz+'e')))return true;
  // cambios de raíz de los verbos: «amanezco»/«amaneces», «pidas»/«pedir», «duermes»/«dormir», «quieres»/«querer»
  var r2=raiz.replace(/zc$/,'c').replace(/ie(?=[^aeiou]*$)/,'e').replace(/ue(?=[^aeiou]*$)/,'o').replace(/i(?=[^aeiou]*$)/,'e').replace(/g$/,'');
  if(r2!==raiz&&(hay(r2+'ar')||hay(r2+'er')||hay(r2+'ir')))return true}
 return false}
function corrige1(w){
 // w: palabra en minúscula, sin signos. Devuelve la palabra corregida o null.
 carga();var k=clave(w);if(k in RANGO)return null;
 if(k.length<4||PROTEGE.test(k)||/\d/.test(k)||esNombre(k)||esLugarPal(k))return null;
 if(/k/.test(k)&&!/[wy]|sh|th/.test(k)){var kq=k.replace(/k(?=[ei])/g,'qu').replace(/k/g,'c');if(kq in RANGO&&RANGO[kq]<30000)return FORMA[kq]}   // «kasa», «kiere»
 if(EXTRANJ.test(k)||familia(k))return null;
 var mejor=null,pm=1e18,e=edits1(k),i,c,p;
 for(i=0;i<e.length;i++){c=e[i][0];if(c in RANGO&&RANGO[c]<=(e[i][1]<1?30000:k.length>=7?15000:6000)&&!(esNombre(c)&&RANGO[c]>5000)){p=(RANGO[c]+50)*e[i][1];if(c[0]!==k[0]&&!(k[0]==='h'||c[0]==='h'||(PRIMOS[k[0]]||'').indexOf(c[0])>=0))p*=6;if(p<pm){pm=p;mejor=c}}}
 if(!mejor&&k.length>=5){                                                                       // dos fallos, solo en palabras largas
  for(i=0;i<e.length;i++){var e2=edits1(e[i][0]);for(var j=0;j<e2.length;j++){c=e2[j][0];var pp=e[i][1]*e2[j][1];if(c in RANGO&&(pp<=0.161||pp<0.5&&k.length>=8)&&!(esNombre(c)&&RANGO[c]>5000)){p=(RANGO[c]+50)*e[i][1]*e2[j][1]*3;if(c[0]!==k[0])p*=6;if(p<pm){pm=p;mejor=c}}}}
  if(mejor&&RANGO[mejor]>20000)mejor=null}
 if(mejor&&k.length<=5&&pm>=0.4*(RANGO[mejor]+50)*1.01&&RANGO[mejor]>1500)mejor=null;
 if(mejor&&k.length<=5&&(mejor===k.slice(0,-1)||mejor.slice(0,-1)===k))mejor=null;   // «malu»≠«mal», «urban»≠«urbana»
 if(mejor&&k.length<=5&&mejor[0]!==k[0]&&k[0]!=='h'&&mejor[0]!=='h')mejor=null;
 if(mejor&&RANGO[mejor]>35000)mejor=null;                                                       // muy rara: mejor no tocar
 return mejor?FORMA[mejor]:null}

/* ---------- 2. apócopes y diminutivos ---------- */
var APOC={finde:'fin de semana',findes:'fines de semana',profe:'profesor',profes:'profesores',cole:'colegio',coles:'colegios',insti:'instituto',uni:'universidad',
 boli:'bolígrafo',bolis:'bolígrafos',peli:'película',pelis:'películas',tele:'televisión',cumple:'cumpleaños',bici:'bicicleta',bicis:'bicicletas',
 poli:'policía',depre:'depresión',ordenata:'ordenador',compi:'compañero',compis:'compañeros',fisio:'fisioterapeuta',
 seño:'señorita',sudaca_:'',porfa:'por favor',porfi:'por favor',finde_:'',tranqui:'tranquilo',tranquis:'tranquilos',
 bocata:'bocadillo',bocatas:'bocadillos',cafeta:'cafetería',diver:'divertido',info:'información',abu:'abuela',yaya:'abuela',yayo:'abuelo',
 súper:'supermercado',super_:'',mami:'mamá',papi:'papá',ma:'',pa:'',insta:'Instagram',whats:'WhatsApp',wasap:'WhatsApp',guasap:'WhatsApp',
 wasapp:'WhatsApp',watsap:'WhatsApp',watsapp:'WhatsApp',face:'Facebook',tlf:'teléfono',tfno:'teléfono',movi:'móvil'};
Object.keys(APOC).forEach(function(k){if(!APOC[k])delete APOC[k]});
// «profe»/«compi» según el artículo: «la profe» → profesora
var FEM={profesor:'profesora',profesores:'profesoras',compañero:'compañera',compañeros:'compañeras',director:'directora',tranquilo:'tranquila'};
var DIMS=[['cito','',''],['cita','',''],['citos','',''],['citas','',''],['ecito','',''],['ecita','',''],['ito','o','a'],['ita','a','o'],['itos','os','as'],['itas','as','os'],
 ['illo','o','a'],['illa','a','o'],['illos','os','as'],['illas','as','os'],['ico','o',''],['ica','a',''],['in','o',''],['ina','a',''],['ete','o','e'],['eta','a','']];
function diminutivo(w){carga();var k=clave(w);if(k.length<5)return null;
 // «cafelito», «pobrecito», «ahorita», «solito»
 var esp={cafelito:'café',cafecito:'café',ahorita:'ahora',ahoritita:'ahora',lueguito:'luego',cerquita:'cerca',lejitos:'lejos',despacito:'despacio',
  poquito:'poco',poquita:'poca',poquitin:'poco',chiquitin:'pequeño',chiquito:'pequeño',piececito:'pie',manita:'mano',manitas:'manos',lucecita:'luz',
  vocecita:'voz',pececito:'pez',nadita:'nada',todito:'todo',toditos:'todos',solito:'solo',solita:'sola',cosita:'cosa',cositas:'cosas',besito:'beso',besitos:'besos',
  ratito:'rato',momentito:'momento',segundito:'segundo',minutito:'minuto',cafetito:'café',abuelita:'abuela',abuelito:'abuelo',mamita:'mamá',papito:'papá',
  perrito:'perro',perrita:'perra',gatito:'gato',gatita:'gata',hijito:'hijo',hijita:'hija'};
 if(esp[k])return esp[k];
 if(k in RANGO&&RANGO[k]<25000)return null;   // «casita», «bonito» ya existen: se dejan
 for(var i=0;i<DIMS.length;i++){var s=DIMS[i];if(k.length>s[0].length+2&&k.slice(-s[0].length)===s[0]){var raiz=k.slice(0,-s[0].length);
  var cands=[raiz+s[1],raiz+s[2],raiz,raiz.replace(/qu$/,'c')+s[1],raiz.replace(/gu$/,'g')+s[1],raiz.replace(/c$/,'z'),raiz+'e'];
  for(var j=0;j<cands.length;j++){var c=cands[j];if(c&&c.length>=3&&c in RANGO&&RANGO[c]<25000)return FORMA[c]}}}
 return null}

/* ---------- 7. números con palabras ---------- */
var UNI={cero:0,un:1,uno:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,
 dieciseis:16,diecisiete:17,dieciocho:18,diecinueve:19,veinte:20,veintiun:21,veintiuno:21,veintiuna:21,veintidos:22,veintitres:23,veinticuatro:24,
 veinticinco:25,veintiseis:26,veintisiete:27,veintiocho:28,veintinueve:29,treinta:30,cuarenta:40,cincuenta:50,sesenta:60,setenta:70,ochenta:80,noventa:90,
 cien:100,ciento:100,doscientos:200,doscientas:200,trescientos:300,trescientas:300,cuatrocientos:400,cuatrocientas:400,quinientos:500,quinientas:500,
 seiscientos:600,seiscientas:600,setecientos:700,setecientas:700,ochocientos:800,ochocientas:800,novecientos:900,novecientas:900};
function numeros(texto){
 // «tengo veintitrés años» → «tengo 23 años»; «mil doscientos euros» → «1200 euros». «un»/«una» solos no se tocan (son artículos).
 var ws=String(texto||'').split(/(\s+)/),out=[],i=0;
 function val(w){return UNI[clave(w).replace(/[^a-zñ]/g,'')]}
 while(i<ws.length){var w=ws[i],k=clave(w).replace(/[^a-zñ]/g,'');
  if(val(w)!==undefined||k==='mil'||k==='millon'||k==='millones'){
   var tot=0,act=0,j=i,usados=0,ult=i,cola='';
   while(j<ws.length){var kj=clave(ws[j]).replace(/[^a-zñ]/g,''),v=UNI[kj];
    if(/^\s+$/.test(ws[j])){j++;continue}
    if(v!==undefined){act+=v;usados++;ult=j}
    else if(kj==='y'&&usados&&act>=30&&act%10===0&&UNI[clave(ws[j+2]||'').replace(/[^a-zñ]/g,'')]<10){j++;continue}
    else if(kj==='mil'){act=(act||1)*1000;tot+=act;act=0;usados++;ult=j}
    else if(kj==='millon'||kj==='millones'){act=(act||1)*1e6;tot+=act;act=0;usados++;ult=j}
    else break;
    cola=(ws[j].match(/[^a-zA-ZñÑáéíóúÁÉÍÓÚüÜ]+$/)||[''])[0];j++}
   var n=tot+act,solo=usados===1&&/^(?:un|uno|una)$/.test(k);
   if(!solo&&usados){out.push(String(n)+cola);i=ult+1;continue}}
  out.push(w);i++}
 return out.join('')}

/* ---------- 3. negación ---------- */
var NEG_CUE=/^(?:no|nunca|jamas|tampoco|ni|nada|nadie|ningun|ninguno|ninguna|ningunos|ningunas|sin)$/;
var CORTE=/^(?:pero|aunque|sino|mas|sin embargo|y|o|porque|cuando|si|mientras|entonces|luego|despues|ademas)$/;
// litotes y frases hechas: su sentido real (o lo que NO son)
var HECHAS=[
 [/\bno (?:esta|estuvo|ha estado|era|es|fue|sale|me parece) (?:nada )?mal\b/,'positivo','bien'],
 [/\bno (?:me )?(?:disgusta|desagrada)\b/,'positivo','me gusta'],
 [/\bno (?:esta|es|era) (?:nada )?(?:feo|tonto|malo|mala|fea)\b/,'positivo','bien'],
 [/\bno (?:pasa|ocurre) nada\b|\bno hay (?:problema|cuidado|de que)\b|\bno te preocupes\b|\bno importa\b|\bno es nada\b/,'tranquilo','todo bien'],
 [/\bno me pasa nada\b|\bno tengo nada\b(?! (?:que|de|para))|\bno estoy mal\b/,'tranquilo','estoy bien'],
 [/\bno (?:puedo|podia|podre) (?:mas|aguantar mas|seguir asi)\b/,'agobio','no puedo más'],
 [/\bno (?:veas|ves)\b(?= (?:que|como|lo|la)\b)/,'enfasis','mucho'],
 [/\bno (?:sabes|te imaginas) (?:lo|cuanto|como)\b/,'enfasis','mucho'],
 [/\bno hay quien\b/,'queja',''],[/\bni de cona\b|\bni de broma\b|\bni loco\b|\bni loca\b|\bni hablar\b|\bni en suenos\b|\bpara nada\b|\ben absoluto\b/,'rechazo','no'],
 [/\bno (?:se|sabria) (?:que|como|si|donde|cuando|por que)\b/,'duda','no sé'],
 [/\bno (?:dejo|dejes|deja|dejare) de\b/,'continua','sigue'],
 [/\bno (?:solo|solamente)\b[^.]* (?:sino|tambien)\b/,'suma',''],
 [/\bya no\b/,'fin','ya no'],[/\btodavia no\b|\baun no\b/,'aun','todavía no']];
function negacion(texto){
 var t=norm(texto),ws=t.split(' '),res={hay:false,claves:[],alcance:[],hechas:[],sentido:null},i;
 HECHAS.forEach(function(h){if(h[0].test(t)){res.hechas.push(h[1]);if(!res.sentido&&h[2])res.sentido=h[2]}});
 for(i=0;i<ws.length;i++){var w=ws[i];
  if(!NEG_CUE.test(w))continue;
  if(w==='no'&&(ws[i+1]==='se'&&/^(?:que|como|si)$/.test(ws[i+2]||''))){}                  // «no sé qué»: sigue siendo negación
  if(w==='sin'&&!ws[i+1])continue;
  if((w==='nada'||w==='nadie'||/^ningun/.test(w))&&res.claves.length&&i-res.claves[res.claves.length-1].i<6)continue;   // «no tengo nada»: misma negación
  var alc=[],j=i+1;
  while(j<ws.length&&!CORTE.test(ws[j])&&!(ws[j]==='que'&&j>i+2)&&alc.length<8){alc.push(ws[j]);j++}
  res.claves.push({w:w,i:i});res.alcance.push(alc.join(' '))}
 // «no, gracias», «que no»: respuesta negativa
 if(/^(?:no|nop|que no|pues no|claro que no|para nada|qué va|que va|nada)$/.test(t)||/^no (?:gracias|hace falta|quiero|me apetece)\b/.test(t))res.respuesta='no';
 if(/^(?:si|sip|claro|vale|venga|ok|dale|por supuesto|desde luego|claro que si|pues si|que si|sí)$/.test(t))res.respuesta='si';
 // doble negación de verdad («no es que no quiera»): afirma
 if(/\bno es que no\b|\bno (?:digo|dije) que no\b/.test(t)){res.hechas.push('afirma');res.sentido=res.sentido||'sí, pero'}
 res.hay=res.claves.length>0&&res.hechas.indexOf('positivo')<0&&res.hechas.indexOf('tranquilo')<0&&res.hechas.indexOf('afirma')<0&&res.hechas.indexOf('enfasis')<0;
 return res}
// ¿esta palabra (o expresión) está negada en la frase? niega('no quiero morir','morir') → true
function niega(texto,pal){var n=negacion(texto),p=norm(pal);
 for(var i=0;i<n.alcance.length;i++){if((' '+n.alcance[i]+' ').indexOf(' '+p+' ')>=0||(' '+n.alcance[i]+' ').indexOf(' '+p)>=0)return true}
 return false}

/* ---------- 4. modo de la frase ---------- */
var INTERR=/^(?:que|quien|quienes|como|cuando|donde|adonde|cual|cuales|cuanto|cuanta|cuantos|cuantas|por que|para que|a que|de que|en que|con que|de quien|a quien|con quien)\b/;
var PIDE=/^(?:(?:me )?(?:puedes|podrias|podras|pudieras|quieres|quisieras|te importa|te importaria|sabrias|serias capaz de)|(?:me )?haces el favor de|seria posible|hay forma de|como (?:puedo|se puede|hago para))\b/;
var IMPER=/^(?:(?:oye |mia |venga |anda |porfa |por favor )*)(?:pon|ponme|dime|di|cuentame|cuenta|busca|buscame|llama|llamame|manda|mandale|envia|enviale|escribe|escribeme|apunta|apuntame|recuerdame|avisame|abre|cierra|para|quita|quitame|sube|baja|calla|callate|habla|explicame|explica|traduce|traduceme|ayudame|ensename|muestrame|haz|hazme|dame|deja|dejame|mira|lee|leeme|canta|cantame|repite|sigue|continua|empieza|vuelve|busca|reproduce|apaga|enciende|activa|desactiva|cambia|borra|guarda|anade|calcula|recomiendame|sugiereme|elige|piensa|imagina|describe|resume|resumeme|corrige|vete|ven|espera|perdona|disculpa|escucha|fijate)\b/;
var DESEO=/^(?:(?:yo )?(?:quiero|quisiera|querria|necesito|me gustaria|me encantaria|me apetece|ojala|tengo ganas de|me hace falta|deseo|prefiero))\b/;
var DUDA=/\b(?:no se si|quizas|quiza|tal vez|a lo mejor|igual|puede que|creo que|supongo que|me parece que|no estoy segur[oa])\b/;
function modo(raw){var r=String(raw||''),t=norm(r),m={tipo:'afirma',cortes:false,duda:DUDA.test(t),pregunta:false};
 var p=/[?¿]/.test(r)||INTERR.test(t)||/^(?:y )?(?:sabes|crees|tienes|eres|estas|hay|has|puedes|me|te|es|son|existe|conoces|recuerdas|te acuerdas|verdad|vale|no)\b.*\b(?:verdad|no|vale)$/.test(t);
 if(/[!¡]/.test(r)&&!/[?¿]/.test(r)&&!IMPER.test(t)&&!DESEO.test(t))m.tipo='exclama';
 else if(PIDE.test(t)){m.tipo='peticion';m.cortes=true;m.pregunta=true}
 else if(IMPER.test(t))m.tipo='orden';
 else if(DESEO.test(t))m.tipo='deseo';
 else if(p||INTERR.test(t)){m.tipo='pregunta';m.pregunta=true}
 else if(/[!¡]/.test(r))m.tipo='exclama';
 if(m.tipo==='afirma'&&m.duda)m.tipo='duda';
 // «¿me pones música?» es pedir, no preguntar
 if(m.tipo==='pregunta'&&/^(?:me )?(?:pones|dices|cuentas|buscas|llamas|mandas|haces|explicas|traduces|recuerdas|apuntas|ayudas|ensenas|lees|cantas|repites|das)\b/.test(t)){m.tipo='peticion';m.cortes=true}
 return m}

/* ---------- 6. varias peticiones en una frase ---------- */
function partes(raw){
 // «pon música y dime la hora» → ['pon música','dime la hora']. Solo parte si cada trozo empieza por una orden o petición.
 var r=String(raw||'').trim(),trozos=r.split(/\s*(?:,\s*)?\b(?:y luego|y despues|y después|y tambien|y también|y además|y ademas|despues|después|luego|y)\b\s+/i);
 if(trozos.length<2)return [r];
 var ok=trozos.every(function(x){var t=norm(x);return t.split(' ').length>=2&&(IMPER.test(t)||PIDE.test(t)||/^(?:me )?(?:pones|dices|cuentas|buscas|recuerdas|apuntas)\b/.test(t)||/^(?:que|cual|como|cuando|donde|cuanto|cuantos|cuanta|quien)\b/.test(t)&&/[?¿]/.test(x))});
 return ok?trozos.map(function(x){return x.replace(/[,.]+$/,'').trim()}).filter(Boolean):[r]}

/* ---------- 8. entidades ---------- */
var PARENT='padre|madre|papa|mama|hermano|hermana|hijo|hija|abuelo|abuela|yayo|yaya|tio|tia|primo|prima|sobrino|sobrina|nieto|nieta|cunado|cunada|suegro|suegra|marido|mujer|esposo|esposa|novio|novia|pareja|amigo|amiga|vecino|vecina|jefe|jefa|companero|companera|medico|medica|doctor|doctora|profesor|profesora|nuera|yerno|ex|perro|perra|gato|gata|mascota';
function entidades(raw){carga();
 var r=String(raw||''),t=norm(r),out={personas:[],lugares:[],cosas:[],parentesco:[]},m,re;
 // «la Encarna», «el Paco», «a Juan», nombres con mayúscula en medio de la frase
 re=/(?:^|\s)(?:(?:la|el|a|con|de|para|y|que|al|del)\s+)?([A-ZÁÉÍÓÚÑ][a-záéíóúñü]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñü]+)?)/g;
 var primera=(r.match(/^[\s¿¡"']*([A-ZÁÉÍÓÚÑ][a-záéíóúñü]+)/)||[])[1];
 while((m=re.exec(r))){var n=m[1];if(n===primera&&m.index<3&&!/^(?:la|el)\s/i.test(m[0].trim()))continue;
  var antes=(m[0].slice(0,m[0].lastIndexOf(n)).trim().split(/\s+/).pop())||(r.slice(0,m.index).trim().split(/\s+/).pop())||'';
  if(/^(?:en|desde|hasta|hacia|por|a)$/i.test(antes)&&!/^(?:visto|llamado|llamo|dicho|conoces|conozco|quiero|pregunta|preguntale|escribe|escribele|llama|avisa|manda)$/i.test(r.slice(0,m.index).trim().split(/\s+/).pop()||''))out.lugares.push(n);else if(!/^(?:Mía|Mia|Maui|Pony)$/.test(n))out.personas.push(n)}
 // «la encarna» en minúscula (dictado): artículo + nombre que no es palabra corriente
 re=/\b(?:la|el)\s+([a-zñ]{3,})\b/g;while((m=re.exec(t))){if(esNombre(m[1])&&!(clave(m[1]) in RANGO&&RANGO[clave(m[1])]<3000)&&out.personas.indexOf(m[1])<0)out.personas.push(m[1])}
 re=new RegExp('\\b(mi|tu|su|nuestro|nuestra|mis|tus|sus)\\s+('+PARENT+')s?\\b','g');
 while((m=re.exec(t)))out.parentesco.push(m[1]+' '+m[2]);
 // cosas: artículo + nombre corriente («las pastillas», «el móvil», «mis llaves»)
 re=/\b(?:el|la|los|las|un|una|unos|unas|mi|mis|tu|tus|su|sus|este|esta|estos|estas|ese|esa)\s+([a-zñ]{3,})(?:\s+(?:de|del)\s+([a-zñ]{3,}))?\b/g;
 var NOCOSA=new RegExp('^(?:'+PARENT+'|que|cual|vez|veces|hora|horas|dia|dias|tarde|noche|manana|semana|mes|ano|anos|verdad|cosa|cosas|otro|otra|mismo|misma|mas|menos|mejor|peor|primera|primero|ultima|ultimo)$');
 out.cosasArt=[];
 while((m=re.exec(t))){var c=m[1]+(m[2]?' de '+m[2]:'');if(!NOCOSA.test(m[1])&&out.personas.map(norm).indexOf(m[1])<0&&out.cosas.indexOf(c)<0){out.cosas.push(c);out.cosasArt.push(m[0].replace(/^(mi|mis)\b/,function(x){return x==='mi'?'tu':'tus'}))}}
 // lugares: «en Sevilla», «a Madrid», también en minúscula si viene tras «en/a» y no es palabra corriente
 // v163: municipios de verdad tras «en/a/de/desde/hasta/hacia/para» (el nombre más largo que case: «sant pol de mar»). Una sola palabra
 // corriente («en granada» sí, «de paso» no) solo cuenta tras «vivo/soy/nací/voy…» o con mayúscula.
 var tk=t.split(' '),rw=r.replace(/[¿?¡!.,;:]/g,' ').trim().split(/\s+/);for(var ti=0;ti<tk.length-1;ti++){if(!/^(?:en|a|de|desde|hasta|hacia|para)$/.test(tk[ti]))continue;var lg=lugarEn(tk,ti+1);if(!lg)continue;
  var corriente=lg.n===1&&existe(tk[ti+1])&&(RANGO[clave(tk[ti+1])]||1e9)<20000;
  if(corriente&&!/^[A-ZÁÉÍÓÚÑ]/.test(rw[ti+1]||'')&&!/^(?:vivo|vive|vives|viven|soy|es|eres|somos|son|nacio|naci|naciste|nacido|nacida|estoy|esta|estas|estamos|voy|va|vas|vamos|vengo|viene|vuelvo|vuelve|trabajo|trabaja|veraneo|veranea|llego|llega|salgo|sale)$/.test(tk[ti-1]||''))continue;
  if(out.lugares.map(norm).indexOf(norm(lg.nombre))<0)out.lugares=out.lugares.filter(function(x){return norm(lg.nombre).indexOf(norm(x))<0}).concat([lg.nombre]);ti+=lg.n}
 if(out.lugares.length)out.personas=out.personas.filter(function(p){return !out.lugares.some(function(l){return l.split(/[\s']+/).length>1&&norm(l).split(' ').indexOf(norm(p))>=0})});
 re=/\b(?:en|a|desde|hasta|de)\s+([a-zñ]{4,}(?:\s+de\s+[a-zñ]{3,})?)\b/g;
 while((m=re.exec(t))){var w=m[1].split(' ')[0];if(!existe(w)&&out.lugares.map(norm).indexOf(m[1])<0)out.lugares.push(m[1])}
 return out}

/* ---------- 5. hilo de la conversación ---------- */
var TURNOS=[];   // [{quien:'tu'|'mia', txt, t, ents, ts}]
function apunta(quien,txt){var x={quien:quien,txt:String(txt||''),t:norm(txt),ts:Date.now()};if(quien==='tu')x.ents=entidades(txt);TURNOS.push(x);while(TURNOS.length>12)TURNOS.shift()}
function ultimo(quien,salta){for(var i=TURNOS.length-1-(salta||0);i>=0;i--)if(TURNOS[i].quien===quien&&Date.now()-TURNOS[i].ts<15*60000)return TURNOS[i];return null}
var FECHA_W='hoy|manana|pasado manana|ayer|anteayer|esta tarde|esta noche|esta manana|el lunes|el martes|el miercoles|el jueves|el viernes|el sabado|el domingo|el finde|el fin de semana|la semana que viene|el mes que viene|ahora|luego|despues';
function eliptica(raw){
 // «¿y mañana?», «¿y en Madrid?», «¿y para el sábado?», «¿y tú?», «¿y a las 5?» → completa con la pregunta anterior
 var t=norm(raw),m=t.match(/^(?:y|e|y para|y en|y a|y de|y el|y la|y los|y las|y con|y si)\b\s*(.*)$/);if(!m||t.split(' ').length>6)return null;
 var prev=null;for(var i=TURNOS.length-1;i>=0;i--){if(TURNOS[i].quien==='tu'&&TURNOS[i].t!==t){prev=TURNOS[i];break}}
 if(!prev||Date.now()-prev.ts>10*60000)return null;var p=prev.txt.replace(/[¿?¡!.]+/g,'').trim(),pt=norm(p),resto=t.replace(/^y\s*/,'');
 if(/^(?:tu|usted|vosotros)$/.test(resto))return null;                       // «¿y tú?»: lo lleva la charla
 var rf=new RegExp('\\b('+FECHA_W+')\\b');
 if(new RegExp('^(?:para |de )?(?:'+FECHA_W+')$').test(resto)){
  var mf=pt.match(rf);if(mf)return {r:pt.replace(rf,resto.replace(/^(?:para|de) /,'')),de:'fecha'};
  return {r:pt+' '+resto,de:'fecha'}}
 if(/^(?:en|a|de|desde|para) /.test(resto)){var lugarPrev=pt.match(/\b(en|a|de|desde|para) ([a-zñ]+(?: de [a-zñ]+)?)$/);
  if(lugarPrev)return {r:pt.slice(0,lugarPrev.index)+resto,de:'lugar'};
  return {r:pt+' '+resto,de:'lugar'}}
 if(/^a las? \d/.test(resto)){var hp=pt.match(/\ba las? \d+(?::\d+)?(?: y media| y cuarto| menos cuarto)?/);if(hp)return {r:pt.replace(hp[0],resto),de:'hora'}}
 return null}
var REF=/\b(eso|esto|aquello|ello|lo de antes|lo de antes|lo que te he dicho|lo que te dije|lo mismo|el de antes|la de antes)\b/;
function referencia(raw){
 // «¿y eso cuánto cuesta?», «búscalo», «¿dónde está ella?» → a qué se refiere (lo último nombrado por la persona)
 var t=norm(raw),m=t.match(REF),pr=t.match(/\b(el|ella|ellos|ellas)\b/),cl=t.match(/^(?:buscalo|buscala|apuntalo|apuntala|recuerdamelo|explicamelo|traducemelo|repitelo|dimelo)\b/);
 if(!m&&!pr&&!cl)return null;
 for(var i=TURNOS.length-1;i>=0;i--){var x=TURNOS[i];if(x.quien!=='tu'||x.t===t||Date.now()-x.ts>10*60000)continue;
  var e=x.ents||{};
  if(pr&&(e.personas.length||e.parentesco.length)){var who=e.personas[e.personas.length-1]||e.parentesco[e.parentesco.length-1];return {a:who,tipo:'persona',de:pr[1]}}
  if((m||cl)&&e.cosas.length)return {a:e.cosas[e.cosas.length-1],con:(e.cosasArt||[])[e.cosas.length-1]||e.cosas[e.cosas.length-1],tipo:'cosa',de:m?m[1]:cl[0]};
  if((m||cl)&&x.t.split(' ').length<=10)return {a:x.txt.replace(/[¿?¡!.]+/g,'').trim(),tipo:'frase',de:m?m[1]:cl[0]}}
 return null}
function aclara(raw){
 // «¿el qué?», «¿cómo?», «¿qué has dicho?» → lo último que dijo Mía (aquí repetir es lo que se pide).
 // v240: «¿qué quieres decir?», «no te entiendo», «explícamelo»… piden OTRA FORMA de decirlo, no la misma frase entre comillas:
 // se devuelve {reformula:1} y reply() se lo pasa al cerebro con esa orden; si no hay cerebro, queda la respuesta de aquí (una frase distinta, no la cita).
 var t=norm(raw);
 var REF=/^(?:(?:y |pues |vale |pero |oye |mia )*)(?:que quieres decir(?: con eso)?|a que te refieres|que significa eso|como que|no te entiendo|no te he entendido|no entiendo|no lo entiendo|no lo he entendido|no entiendo (?:nada )?lo que (?:me )?(?:dices|has dicho)|no te entiendo (?:nada )?(?:de )?lo que (?:me )?(?:dices|has dicho|cuentas)|explicamelo(?: mas facil| mejor| de otra forma| otra vez| facil)?|explicame(?:lo)? (?:mejor|de otra forma|otra vez|mas facil)|vuelve a explicarmelo|(?:y )?(?:esto |eso )?(?:me lo )?(?:podrias|puedes) explicar(?:me)?(?: eso| esto)?(?: para que (?:yo )?lo entienda)?(?: facil| mas facil| mejor| de otra forma)?)(?: por favor| porfa)?$/;
 var rep=/^(?:el que|la que|lo que|que que|eh|como dices|que dices|perdona|perdon|como)$/.test(t);
 var esRef=REF.test(t);
 if(!rep&&!esRef)return null;
 var u=ultimo('mia');if(!u||Date.now()-u.ts>5*60000)return null;
 var frases=(u.txt.match(/[^.!?]+[.!?]*/g)||[]).filter(function(f){return f.trim().length>3});
 var clave1=frases.filter(function(f){return /\?$/.test(f.trim())}).pop()||frases[0]||u.txt;
 if(/^(?:el que|la que|lo que|que que)$/.test(t))return {r:'Te decía: «'+clave1.trim().replace(/^[«"]|[»"]$/g,'')+'»',e:'curiosa'};
 if(esRef){
  // sin cerebro: no se repite la misma frase (ni un trozo mal cortado); se pregunta qué parte se ha liado
  var fb='Perdona, me he explicado mal. ¿Qué parte se me ha liado? Te la cuento de otra forma.';
  return {r:fb,e:'curiosa',reformula:1,previa:u.txt.slice(0,400)}}
 return null}


/* ---------- 9. intención (Naive Bayes sobre Amazon MASSIVE es-ES, src/web/lengua_intencion.js) ---------- */
var VACIAS={el:1,la:1,los:1,las:1,un:1,una:1,de:1,del:1,al:1,a:1,y:1,o:1,en:1,por:1,favor:1,mia:1,oye:1,me:1,te:1,se:1,lo:1,le:1,mi:1,tu:1};
function raiz(w){return w.length>6?w.slice(0,6):w}
function rasgos(txt){var ws=norm(txt).split(' ').filter(Boolean),o=[],i;
 for(i=0;i<ws.length;i++){if(!VACIAS[ws[i]])o.push(raiz(ws[i]));if(i<ws.length-1)o.push(raiz(ws[i])+'_'+raiz(ws[i+1]))}
 if(ws.length)o.push('^'+raiz(ws[0]));return o}
// Modelos Naive Bayes compactos: {cs:[clases], c:[frases por clase], n:[rasgos por clase], f:{rasgo:'clase36:n,…'}}
function desempaca(m){if(!m||!m.cs)return m||null;var cs=m.cs,o={c:{},n:{},f:{}};cs.forEach(function(c,i){o.c[c]=m.c[i];o.n[c]=m.n[i]});
 for(var f in m.f){var d={};m.f[f].split(',').forEach(function(x){var p=x.split(':');d[cs[parseInt(p[0],36)]]=+p[1]});o.f[f]=d}return o}
function nb(M,txt,P){if(!M)return {id:null,p:0,top:[]};var W=3;P=P&&P.f?P:null;   // P: lo aprendido de esta persona (pesa 3 veces)
 var cs=Object.keys(M.c),tot=0,V=M.V||(M.V=Object.keys(M.f).length),sc={},i,f=rasgos(txt);cs.forEach(function(c){tot+=M.c[c]});
 cs.forEach(function(c){var nc=M.n[c]+(P&&P.n[c]?P.n[c]*W:0),s=Math.log(M.c[c]/tot);for(i=0;i<f.length;i++){var fc=M.f[f[i]],pc=P&&P.f[f[i]];if(!fc&&!pc)continue;s+=Math.log((((fc&&fc[c])||0)+((pc&&pc[c])||0)*W+0.1)/(nc+0.1*V))}sc[c]=s});
 var mx=-1e18;cs.forEach(function(c){if(sc[c]>mx)mx=sc[c]});var z=0;cs.forEach(function(c){sc[c]=Math.exp(sc[c]-mx);z+=sc[c]});
 var top=cs.map(function(c){return [c,sc[c]/z]}).sort(function(a,b){return b[1]-a[1]}).slice(0,3);
 var conocidas=f.filter(function(x){return M.f[x]||(P&&P.f[x])}).length;
 return {id:top[0][0],p:conocidas?top[0][1]:0,top:top,conocidas:conocidas}}
var INT=null,EMO=null;
function cargaIntencion(m){INT=desempaca(m)}
function cargaEmocion(m){EMO=desempaca(m)}
function intencion(txt,soloBase){if(!INT&&typeof window!=='undefined'&&window.LENGUA_INT)INT=desempaca(window.LENGUA_INT);return nb(INT,txt,soloBase?null:persIntencion())}
// v163 (punto 4): el clasificador se ajusta a cada persona. Cuando Mía aprende que una frase suya quería decir otra que sí entiende
// (aprende.js), sus palabras suman para esa intención aquí mismo, en el móvil (localStorage mia_int_yo). Así entiende también
// frases parecidas, no solo la misma. Se borra con «olvida lo que has aprendido»; en modo sin memoria no aprende.
var PERS=null;function persIntencion(){if(PERS)return PERS;try{PERS=JSON.parse(localStorage.getItem('mia_int_yo'))}catch(e){}if(!PERS||!PERS.f)PERS={c:{},n:{},f:{}};return PERS}
function aprendeIntencion(mala,buena){var r=intencion(buena,true);if(!r.id||r.p<0.9||r.conocidas<2)return null;
 try{if(window.PRIV&&window.PRIV.sin_memoria)return null}catch(e){}
 var P=persIntencion(),f=rasgos(mala);P.c[r.id]=(P.c[r.id]||0)+1;P.ej=(P.ej||[]).concat([[norm(mala),r.id]]).slice(-200);f.forEach(function(x){(P.f[x]=P.f[x]||{})[r.id]=(P.f[x][r.id]||0)+1;P.n[r.id]=(P.n[r.id]||0)+1});
 var ks=Object.keys(P.f);if(ks.length>3000)ks.slice(0,ks.length-3000).forEach(function(k){delete P.f[k]});
 try{localStorage.setItem('mia_int_yo',JSON.stringify(P))}catch(e){}return r.id}
function tri3(n){var q=' '+norm(n)+' ',m={};for(var i=0;i<q.length-2;i++){var g=q.slice(i,i+3);m[g]=(m[g]||0)+1}return m}
function parecido(a,b){var x=tri3(a),y=tri3(b),d=0,na=0,nb2=0,k;for(k in x){na+=x[k]*x[k];if(y[k])d+=x[k]*y[k]}for(k in y)nb2+=y[k]*y[k];return d/Math.sqrt(na*nb2||1)}
function olvidaIntencion(){PERS={c:{},n:{},f:{}};try{localStorage.removeItem('mia_int_yo')}catch(e){}}


/* ---------- 10. emoción (señales claras por reglas; si no, Naive Bayes sobre XED, src/web/lengua_emocion.js) ---------- */
var SENALES=[
 ['tristeza',/\b(?:triste|tristeza|deprimid[oa]|depre|baj[oa] de animo|hundid[oa]|me siento sol[oa]|estoy sol[oa]|echo de menos|lo echo de menos|la echo de menos|llorar|llorando|he llorado|desanimad[oa]|sin ganas|vaci[oa] por dentro|de bajon|bajon|pena|que pena|apenad[oa])\b/],
 ['miedo',/\b(?:miedo|asustad[oa]|me asusta|aterrad[oa]|panico|me da cosa|nervios[oa]|ansiedad|angustia|agobiad[oa]|me agobia|preocupad[oa]|me preocupa|inquiet[oa]|tengo un mal presentimiento)\b/],
 ['ira',/\b(?:rabia|me da rabia|cabread[oa]|enfadad[oa]|enfadad[oa]|furios[oa]|harto|harta|hasta las narices|hasta el gorro|me cabrea|me molesta|me jode|odio|indignad[oa]|me saca de quicio|me pone de los nervios)\b/],
 ['asco',/\b(?:asco|que asco|me da asco|asqueros[oa]|repugnante|puaj|me revuelve|vomitivo)\b/],
 ['alegria',/\b(?:content[oa]|contentisim[oa]|feliz|felicisim[oa]|alegre|genial|que bien|me alegro|ilusionad[oa]|que ilusion|emocionad[oa]|guay|estupendo|de maravilla|me encanta|bien bien|super bien|fenomenal)\b/],
 ['sorpresa',/\b(?:no me lo puedo creer|no me lo creo|en serio|increible|alucin(?:o|ante|ad[oa])|flipo|flipad[oa]|madre mia|ostras|vaya|anda ya|que fuerte|sorprendid[oa])\b/],
 ['confianza',/\b(?:confio en ti|me fio|gracias por estar|te quiero|eres la mejor|me ayudas mucho|me siento segur[oa])\b/],
 ['espera',/\b(?:tengo ganas de|ojala|estoy deseando|a ver si|espero que|cuento los dias)\b/]];
function emocion(txt){var t=norm(txt),n=negacion(txt);
 for(var i=0;i<SENALES.length;i++){var m=t.match(SENALES[i][1]);if(m){
  if(niega(txt,m[0].split(' ').pop())&&!/^(?:echo de menos|no me lo)/.test(m[0]))return {id:SENALES[i][0]==='alegria'?'tristeza':'neutral',p:0.6,por:'negada: '+m[0]};   // «no estoy contento»
  return {id:SENALES[i][0],p:0.9,por:m[0]}}}
 if(n.hechas.indexOf('tranquilo')>=0||n.hechas.indexOf('positivo')>=0)return {id:'neutral',p:0.7,por:n.sentido||'no pasa nada'};
 if(!EMO&&typeof window!=='undefined'&&window.LENGUA_EMO)EMO=desempaca(window.LENGUA_EMO);
 var r=nb(EMO,txt);if(!r.id||r.p<0.6||r.conocidas<2)return {id:'neutral',p:r.p||0,por:'modelo',top:r.top};
 return {id:r.id,p:r.p,por:'modelo',top:r.top}}


/* ---------- 11. ironía (complementa subtexto() de mia.html, v125) ---------- */
// Palabra buena + algo malo que pasa = ironía. La lista de cosas malas es amplia y el «algo malo» también se reconoce por la
// emoción (tristeza, ira, asco) o porque lo anterior que contó era malo («he suspendido» → «qué gran día, vamos»).
var BUENA=/^(?:(?:ay|oh|uy|pues|vaya|ah|ya|bueno|uy si|ay si|si) )?(genial|perfecto|fantastico|estupendo|maravilloso|maravilla|de maravilla|de lujo|que bien|que suerte|que alegria|ole|bravo|que guay|que maravilla|ideal|muy bien|vaya suerte(?: la mia)?|que suerte la mia|que gran dia|que dia mas bonito|precioso|preciosa|divino|de diez|de cine|chulisimo|fenomenal|de categoria|que bonito todo|que tranquilidad|que maravilla de dia|que suerte tengo|que buena idea|que divertido|que bonito|que gusto|que ilusion|lo que me faltaba|lo que faltaba|me encanta|me encantan|me chifla|me fascina|adoro|que alegria mas grande|como me gusta|lo que mas me gusta(?: del mundo)?(?: es)?|justo lo que necesitaba|justo lo que queria)\b(.*)$/;
var MALO=/\b(?:quemad[oa]|se me ha quemado|se ha quemado|se me ha caido|se ha caido|roto|rota|se ha roto|estropead[oa]|no funciona|no va|averi\w*|multa|lluvi\w*|llov\w*|llueve|granizo|frio que|calor que|atasco|retraso|tarde|cola|lunes|madrug\w*|se ha ido la luz|sin luz|pinch\w*|robad[oa]|me han robado|perdid[oa]|he perdido|perdi|olvid\w*|cancelad[oa]|suspend\w*|resfriad[oa]|fiebre|enferm\w*|bateria|cobertura|wifi|factura|hacienda|renta|papeleo|deberes|horas extra|reunion|reuniones|jefe|jefa|el sabado|un sabado|un domingo|el domingo|taladr\w*|obras|ruido|vecino|vecina|despedid[oa]|al paro|dentista|examen|atascad[oa]|mancha|manchad[oa]|derramad[oa]|plancha|fregar|planchar|limpiar|colada|tender|declaracion|trafico|socavon|goteras?|humedad|plaga|mosquitos?|cucarachas?|resaca|ojeras|sin dormir|no he dormido|insomnio|otra vez|de nuevo|como siempre|ni un|sin un duro|sin dinero|subido el|me han subido|ha subido|la luz|el alquiler|la hipoteca|esperando|cuatro horas|tres horas|dos horas|toda la tarde|todo el dia|toda la manana|en visto|plantad[oa]|ignor\w*|se me ha muerto|se ha muerto el|se ha muerto la|ha fallado|vuelto a fallar|ha vuelto a|no habia nadie|sin avisar|huelga|cagado|me ha cagado|justo hoy|justo ahora|justo cuando|llevaba prisa|tengo prisa|a pedales|no hay manera|se ha colgado|colgado|caducad[oa]|sin agua|sin gas|averiad[oa]|me han cambiado|me han quitado|me han cobrado|cobrado de mas|se me ha olvidado|me he dejado|me he quedado sin|se ha acabado el|sin cafe)\b/;
var LOGRO=/\b(?:subido el sueldo|subida de sueldo|me han subido el sueldo|primeros pasos|ha aprobado|ha conseguido|se ha casado|se casa|ha ganado|hemos ganado|ya tengo|por fin|ya he llegado|he llegado|ya estoy en casa|ya esta hecho|me ha salido bien|ha salido bien|he terminado|ya he terminado|termine|he acabado|ya he acabado|acabe|aprobad[oa]|he aprobado|me han dado|me han cogido|me han contratado|lo he conseguido|he conseguido|ganado|me ha tocado|vienen mis|viene mi|nos vamos de|vacaciones|me han invitado|regalo|me han regalado|ha nacido|cumpleanos|boda|concierto|ascenso)\b/;
function ironia(txt,previo){
 var t=norm(txt),pv=norm(previo||''),w=t.split(' ').length,m;
 // «sí, claro, y yo soy el rey de Inglaterra», «ya, seguro que me toca la lotería»: no se lo cree
 if(/^(?:si claro|ya claro|si hombre|si si|ya ya|claro claro|ya seguro|si seguro|seguro que si|anda ya|venga ya)\b/.test(t)&&(/\by (?:manana|luego|el ano que viene|en agosto|en navidad)\b|\by yo (?:soy|me llamo|tengo)\b|\bseguro que\b|\bme (?:toca|va a tocar)\b|\by los cerdos vuelan\b/.test(t)||w<=3&&/\b(?:ya ya|si si)\b/.test(t)))
  return {tipo:'incredulo',op:/^ya seguro|^si seguro/.test(t)?'seguro':'sí, claro'};
 if(/^ya,? seguro que\b|^seguro que (?:si|manana|hoy)\b/.test(t)&&/\b(?:loteria|toca|me lo devuelve|llega a tiempo|cambia|llama)\b/.test(t))return {tipo:'incredulo',op:'seguro'};
 // pique a Mía: «vaya ayuda eres», «tú sí que sabes» (solo si lo anterior fue un fallo de Mía no lo sabemos: se toma con humor)
 if(w<=7&&/^(?:pues )?(?:vaya|menuda|valiente) (?:ayuda|asistente|ia|amiga|lumbrera|maquina)(?: eres| estas hecha| que eres| tengo)?(?: eh| no)?$/.test(t))return {tipo:'pique',op:'vaya ayuda'};
 if(w<=6&&/^(?:pues )?(?:tu si que sabes|que lista eres|que lista|muy lista tu|muy lista)(?: mia)?(?: eh| no)?$/.test(t))return {tipo:'pique',op:'muy lista'};
 // exageración: «llevo un siglo esperando», «me muero de vergüenza», «hace un calor que te mueres»
 if(/\b(?:un siglo|una eternidad|mil anos|cien anos|toda la vida|horas y horas)\b/.test(t)&&/\b(?:llevo|esperando|espero|tarda|tardan|tardado)\b/.test(t))return {tipo:'exagera',que:'espera'};
 if(/\bme muero de (verguenza|risa|hambre|sueno|frio|calor|ganas|aburrimiento|envidia|miedo)\b/.test(t))return {tipo:'exagera',que:RegExp.$1};
 if(/\b(?:un|una) (calor|frio|hambre|sueno|cansancio) que (?:te mueres|me muero|no veas|flipas|pa que)\b/.test(t)||/\bhace un (calor|frio) que\b/.test(t))return {tipo:'exagera',que:RegExp.$1};
 // palabra buena + algo malo
 if((m=t.match(BUENA))){var op=m[1],res=(m[2]||'').trim();
  if(LOGRO.test(t))return null;                                         // «perfecto, ya he terminado los deberes»: de verdad
  if(/^(?:lo que me faltaba|lo que faltaba)$/.test(op))return {tipo:'iro',op:'',res:res};
  if(res&&(MALO.test(res)||/\b(?:justo|otra vez|encima|para colmo|como no)\b/.test(res)||['tristeza','ira','asco','miedo'].indexOf(emocion(res).id)>=0&&emocion(res).p>=0.85))return {tipo:'iro',op:op,res:res};
  if(/^(?:me encanta|me encantan|me chifla|me fascina|adoro|como me gusta|lo que mas me gusta)/.test(op)&&res&&(/^(?:que|cuando) /.test(res)||/^(?:madrugar|hacer la|fregar|planchar|limpiar|esperar|trabajar el|estudiar)\b/.test(res))&&MALO.test(res+' '+t))return {tipo:'iro',op:op.replace(/ del mundo.*$/,''),res:res};
  // «qué gran día, vamos» o «de maravilla, oye» justo después de contar algo malo
  if(w<=6&&pv&&(MALO.test(pv)||['tristeza','ira','asco','miedo'].indexOf(emocion(pv).id)>=0&&emocion(pv).p>=0.85||/\b(?:he suspendido|me han echado|ha pasado de largo|se me ha|me he caido|no ha venido|me ha dejado)\b/.test(pv))&&!LOGRO.test(pv))return {tipo:'iro',op:op,res:pv};
 }
 return null}


/* ---------- 12. órdenes en negativo, «ya no…» y litotes: respuestas directas ---------- */
var VNEG={pongas:'no pongo nada',pongais:'no pongo nada',digas:'no te lo digo',cuentes:'no te cuento nada',busques:'no busco nada',recuerdes:'no te lo recuerdo',
 apuntes:'no lo apunto',avises:'no te aviso',llames:'no llamo a nadie',mandes:'no mando nada',envies:'no envío nada',leas:'no te lo leo',cantes:'no canto',
 hables:'me quedo calladita',traduzcas:'no lo traduzco',expliques:'no te lo explico',repitas:'no lo repito',preguntes:'no te pregunto más',molestes:'no te molesto',
 despiertes:'no te despierto',interrumpas:'no te interrumpo',sigas:'paro aquí',contestes:'no contesto',hagas:'no lo hago'};
function ordenNegada(txt){var t=norm(txt).replace(/^(?:(?:oye|mia|porfa|por favor|vale|bueno|ahora) )+/,''),m;
 if(t.split(' ').length>10)return null;
 if((m=t.match(/^(?:no|ahora no|mejor no|tampoco) (?:me |le |nos |te )?(?:lo |la |los |las )?(pongas|pongais|digas|cuentes|busques|recuerdes|apuntes|avises|llames|mandes|envies|leas|cantes|hables|traduzcas|expliques|repitas|preguntes|molestes|despiertes|interrumpas|sigas|contestes|hagas)\b/))||
    (m=t.match(/^no (?:quiero|hace falta|necesito|te pido) que (?:me |le |nos )?(?:lo |la |los |las )?(pongas|digas|cuentes|busques|recuerdes|apuntes|avises|llames|mandes|envies|leas|cantes|hables|traduzcas|expliques|repitas|preguntes|molestes|despiertes|interrumpas|sigas|contestes|hagas)\b/)))
  return {r:'Vale, '+VNEG[m[1]]+'. Aquí estoy para lo que quieras.',e:'curiosa',v:m[1]};
 return null}
function yaNo(txt){var t=norm(txt),m;
 if((m=t.match(/^(?:pues |bueno |oye )?ya no (?:me )?(duele|duelen|pica|molesta|tengo (?:fiebre|tos|mocos|dolor|miedo|hambre|sueno)|estoy (?:mal|malo|mala|enferm[oa]|triste|enfadad[oa]|cansad[oa]|resfriad[oa]|agobiad[oa]|nervios[oa]|preocupad[oa]))\b/)))
  return {r:'¡Qué bien que ya no! 😊 Me alegro mucho. Si vuelve, aquí me tienes.',e:'contenta'};
 return null}
function litote(txt){var t=norm(txt),n=negacion(txt);if(t.split(' ').length>8||n.hechas.indexOf('positivo')<0)return null;
 if(/\b(?:tu|tus|eres|estas|contigo|mia)\b/.test(t))return {r:'¡Gracias! 😊 Viniendo de ti, eso es casi un piropo.',e:'contenta'};
 return {r:'Me alegro de que esté bien 😊. ¿Qué es lo que más te ha gustado?',e:'contenta'}}
// riesgo «en duda» que en realidad es del día a día: «nunca me acuerdo de tomar las pastillas», «mi vida laboral», «no quiero que me recuerdes nada»
function mundano(txt){var t=norm(txt);
 return /\b(?:me olvido de|se me olvida|nunca me acuerdo de|no me acuerdo de|siempre se me pasa) (?:tomar|tomarme) (?:las |la |mis |el )?(?:pastillas?|medicacion|medicina|pildora|antibiotico|vitaminas?)\b/.test(t)||
  /\bvida (?:laboral|social|amorosa|sentimental|academica|profesional|sexual|util)\b/.test(t)||!!ordenNegada(txt)}


/* ---------- 13. sentido de las palabras con dos significados ---------- */
// Probado antes con las definiciones del Wikcionario (método de Lesk): 0 de 8, son demasiado cortas. Por eso va una tabla
// pequeña de pistas: cada sentido con las palabras que suelen ir a su lado.
var SENTIDOS={
 banco:[['dinero',/\b(?:dinero|cuenta|tarjeta|cajero|prestamo|hipoteca|transferencia|sacar|ingresar|recibo|comision|oficina|santander|bbva|caixa|sabadell)\b/],['asiento',/\b(?:sentad[oa]|sentarme|sentarse|parque|plaza|calle|madera|jardin|descansar)\b/],['peces',/\b(?:peces|sardinas|atun|mar|nadar)\b/]],
 llama:[['llamar',/\b(?:me llama|te llama|le llama|nos llama|llama a|llama por|por telefono|movil|cada dia|nunca|siempre|todos los dias|se llama)\b/],['fuego',/\b(?:vela|fuego|chimenea|mechero|cocina|gas|quema|arde|encendid[oa])\b/],['animal',/\b(?:zoo|animal|peru|andes|lana|escupe|alpaca|granja)\b/]],
 vela:[['luz',/\b(?:enciende|encender|apaga|luz|cera|mecha|tarta|cumpleanos|apagon|aroma)\b/],['barco',/\b(?:barco|velero|navegar|viento|regata|mar|puerto)\b/],['despierto',/\b(?:en vela|noche en vela|sin dormir)\b/]],
 pila:[['bateria',/\b(?:mando|reloj|bateria|alcalina|cambiar|gastad[oa]|acabado|linterna|juguete)\b/],['monton',/\b(?:de ropa|de platos|de libros|de papeles|monton|una pila de)\b/],['fregadero',/\b(?:fregar|platos en la pila|grifo|agua)\b/]],
 carta:[['mensaje',/\b(?:recibido|enviar|mandar|correo|sobre|sello|hacienda|banco|escribir|buzon)\b/],['naipe',/\b(?:jugar|baraja|cartas|mus|tute|poker|brisca|chinchon|solitario)\b/],['menu',/\b(?:restaurante|camarero|pedir|plato|postres|vinos)\b/]],
 cola:[['fila',/\b(?:esperar|esperando|mucha cola|hacer cola|super|supermercado|caja|tienda|medico|ventanilla|gente)\b/],['rabo',/\b(?:perro|gato|caballo|mueve|animal|pez)\b/],['bebida',/\b(?:coca|refresco|beber|lata|botella)\b/],['pegamento',/\b(?:pegar|madera|carpintero|blanca)\b/]],
 gato:[['animal',/\b(?:maulla|pienso|mascota|gatito|bigotes|arena|ronronea|veterinario)\b/],['coche',/\b(?:rueda|pinchazo|coche|levantar|cambiar la rueda)\b/]],
 sierra:[['herramienta',/\b(?:cortar|madera|serrar|tronco|electrica)\b/],['montana',/\b(?:montana|excursion|nieve|subir|monte|pueblo)\b/]],
 copa:[['bebida',/\b(?:vino|cava|tomar una|brindar|cerveza|bar)\b/],['trofeo',/\b(?:ganar|ganado|final|futbol|liga|campeon|equipo)\b/],['arbol',/\b(?:arbol|ramas|hojas)\b/]],
 planta:[['vegetal',/\b(?:regar|maceta|hojas|flores|jardin|sol|tierra)\b/],['piso',/\b(?:primera|segunda|tercera|ascensor|edificio|subir|bajar|planta baja)\b/],['pie',/\b(?:pie|plantilla|duele|del pie)\b/],['fabrica',/\b(?:fabrica|nuclear|depuradora|industrial|trabaja en)\b/]],
 radio:[['aparato',/\b(?:escuchar|emisora|cadena|pon la|programa|noticias)\b/],['circulo',/\b(?:circulo|circunferencia|diametro|medida|metros)\b/],['hueso',/\b(?:brazo|hueso|cubito|roto|fractura)\b/]],
 muñeca:[['mano',/\b(?:duele|torcido|torcid[oa]|brazo|reloj|esguince|hueso)\b/],['juguete',/\b(?:juguete|nina|jugar|regalo|barbie)\b/]],
 hoja:[['papel',/\b(?:papel|escribir|imprimir|libreta|libro|folio)\b/],['arbol',/\b(?:arbol|otono|caen|planta|verde)\b/],['cuchillo',/\b(?:cuchillo|afilad[oa]|cortar)\b/]],
 tienda:[['comercio',/\b(?:comprar|compras|abierta|cerrada|dependienta|ropa|precio)\b/],['campaña',/\b(?:camping|acampar|montar la|saco de dormir|monte)\b/]],
 nota:[['examen',/\b(?:examen|sacado|aprobado|suspendido|media|profe|boletin)\b/],['apunte',/\b(?:apuntar|apunta|papel|recordar|nevera)\b/],['musica',/\b(?:musical|cancion|piano|guitarra|do re mi|cantar)\b/]],
 sal:[['condimento',/\b(?:comida|sopa|salado|pimienta|cocinar|echale)\b/],['salir',/\b(?:sal de|sal a|sal ya|sal fuera|sal con)\b/]],
 bajo:[['instrumento',/\b(?:tocar|toca|guitarra|grupo|banda)\b/],['altura',/\b(?:alto|mide|estatura|bajito)\b/],['debajo',/\b(?:bajo la|bajo el|bajo tierra|bajo cero)\b/]],
 cura:[['sacerdote',/\b(?:iglesia|misa|parroquia|confesar|bautizo|boda)\b/],['curar',/\b(?:herida|tirita|enfermedad|medicina|remedio)\b/]],
 frente:[['cara',/\b(?:me duele|cabeza|sudor|arrugas|fiebre)\b/],['delante',/\b(?:en frente|enfrente|frente a|de frente)\b/]],
 cuello:[['cuerpo',/\b(?:duele|torticolis|dolor|garganta)\b/],['ropa',/\b(?:camisa|jersey|cuello alto|chaqueta)\b/]],
 mango:[['fruta',/\b(?:fruta|comer|maduro|zumo|batido)\b/],['asa',/\b(?:sarten|cuchillo|herramienta|agarrar|roto)\b/]]};
function sentido(txt){var t=norm(txt),out=[];
 for(var w in SENTIDOS){var kw=norm(w);if(!new RegExp('\\b'+kw+'s?\\b').test(t))continue;var S=SENTIDOS[w],hit=null;
  for(var i=0;i<S.length;i++)if(S[i][1].test(t)){hit=S[i][0];break}
  out.push({palabra:w,sentido:hit,dudoso:!hit,opciones:S.map(function(x){return x[0]})})}
 return out}


// «no, me refería a Extremoduro» tras «pon música de Estopa» → «pon música de Extremoduro»
function correccion(raw){var t=norm(raw),m=t.match(/^(?:no|que no|perdona|perdon)?\s*(?:me referia a|me refiero a|quiero decir|quise decir|queria decir|digo|mejor|no era|era)\s+(?:a |al |el |la )?(.{2,40})$/);
 if(!m||!/^(?:no|que no|perdona|perdon)\b/.test(t)&&!/^(?:me referia|quise decir|queria decir)/.test(t))return null;
 var prev=null;for(var i=TURNOS.length-1;i>=0;i--){if(TURNOS[i].quien==='tu'&&TURNOS[i].t!==t){prev=TURNOS[i];break}}
 if(!prev||Date.now()-prev.ts>5*60000)return null;var nuevo=String(raw).replace(/^.*?(?:me refer[ií]a a|me refiero a|quiero decir|quise decir|quer[ií]a decir|digo|mejor|no era|era)\s+(?:a |al |el |la )?/i,'').replace(/[.!?¿¡]+$/,'').trim();
 var e=prev.ents||{},viejo=(e.personas||[]).concat(e.lugares||[]).pop()||(e.cosas||[]).slice(-1)[0];
 var p=prev.txt.replace(/[.!?¿¡]+$/,'');
 if(viejo){var re=new RegExp(viejo.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i');if(re.test(p))return p.replace(re,nuevo);var pn=norm(p);if(pn.indexOf(norm(viejo))>=0)return pn.replace(norm(viejo),nuevo)}
 var mm=p.match(/^(.*\b(?:de|a|en|con|para|por)\s+)(\S+(?:\s+\S+)?)$/);if(mm)return mm[1]+nuevo;
 return null}
// «sí» o «no» justo después de una pregunta de Mía con opciones («¿un chiste, una adivinanza o una curiosidad?»)
function respuestaCorta(raw){var t=norm(raw);if(!/^(?:si|sip|vale|venga|ok|claro|dale|bueno|va)$/.test(t))return null;
 var u=ultimo('mia');if(!u||Date.now()-u.ts>3*60000)return null;var q=(u.txt.match(/¿([^?]+)\?/g)||[]).pop();if(!q)return null;
 var op=q.replace(/[¿?]/g,'').trim();if(!/,| o /.test(op)||!/ o /.test(op))return null;
 var lst=op.replace(/^(?:quieres|te apetece|prefieres|te digo|te cuento|te pongo)\s+/i,'');
 return {r:'¡Vale! ¿Cuál te apetece: '+lst.charAt(0).toLowerCase()+lst.slice(1)+'?',e:'curiosa'}}


/* ---------- 14. no repetirse ---------- */
// Las frases de «te escucho» (cuando Mía no tiene nada mejor) no deben salir dos veces seguidas: se cambia por otra del mismo tipo.
var ESCUCHA=['Cuéntame más, que escuchar se me da bien.','Te escucho. ¿Y eso cómo lo ves tú?','Ya. ¿Por dónde quieres seguir?','Vale. ¿Y qué te gustaría hacer con eso?',
 'Mmm, sigue, que te sigo.','Te leo con atención. ¿Qué más?','Ajá. ¿Y cómo te sientes con eso?','Entiendo. ¿Y luego qué pasó?','Interesante. ¿Me cuentas un poco más?','Aquí estoy. ¿Qué más te ronda?'];
var ES_N=ESCUCHA.map(norm);
function sinRepetir(text){var x=String(text||''),cola=(x.match(/\s*\((?:Hoy voy sin cerebro[^)]*)\)\s*$/)||[''])[0],cuerpo=x.slice(0,x.length-cola.length),n=norm(cuerpo).replace(/^mmm /,'');
 var dichos=TURNOS.filter(function(u){return u.quien==='mia'&&Date.now()-u.ts<20*60000}).slice(-8).map(function(u){return norm(String(u.txt).replace(/\s*\((?:Hoy voy sin cerebro[^)]*)\)\s*$/,'')).replace(/^mmm /,'')});
 if(dichos.indexOf(n)<0)return x;
 var esEsc=ES_N.some(function(e){return n.indexOf(e.slice(0,18))>=0||e.indexOf(n.slice(0,18))>=0});if(!esEsc)return x;
 var libres=ESCUCHA.filter(function(e,i){return dichos.indexOf(ES_N[i])<0});if(!libres.length)return x;
 return libres[Math.floor(Math.random()*libres.length)]+cola}


/* ---------- 15. límite ante insultos repetidos ---------- */
var INSULTO=/\b(?:eres (?:una |un )?(?:tonta|idiota|inutil|estupida|imbecil|gilipollas|subnormal|retrasada|basura|mierda|zorra|puta|payasa|capulla)|(?:tonta|idiota|inutil|estupida|imbecil|gilipollas|subnormal) de mierda|vete a la mierda|que te jodan|callate (?:ya )?(?:tonta|imbecil|idiota|gilipollas|pesada)|no vales para nada|eres una mierda|maquina de mierda|asco de ia)\b/;
var INS=[];
function limiteOlvida(){INS=[]}
function limite(txt){var t=norm(txt);if(!INSULTO.test(t))return null;var ahora=Date.now();INS.push(ahora);INS=INS.filter(function(x){return ahora-x<15*60000});
 if(INS.length===2)return {r:'Noto mucho enfado conmigo. Si he hecho algo mal, dímelo y lo intento arreglar; pero prefiero que no me hables así.',e:'triste'};
 if(INS.length>=3)return {r:'Así no quiero seguir. No pasa nada por enfadarse, pero los insultos no. Cuando quieras hablar de otra forma, aquí estoy, de verdad.',e:'triste'};
 return null}


/* ---------- 16. encaminar por intención (cuando las reglas no han entendido y no hay nube) ---------- */
// Solo con mucha seguridad, y siempre hacia una frase que las reglas de Mía ya saben contestar.
function encamina(raw){var r=intencion(raw);if(!r.id||r.p<0.97||r.conocidas<2)return null;
 // v163: si lo decide lo aprendido de esta persona (al menos 2 rasgos suyos para esa intención), no hace falta la palabra clave
 var P=persIntencion(),yo=rasgos(raw).filter(function(x){return P.f[x]&&P.f[x][r.id]}).length>=2&&(P.ej||[]).some(function(x){return x[1]===r.id&&parecido(x[0],raw)>=0.7});
 var t=norm(raw),e=entidades(raw),lug=(e.lugares||[])[0],fe=(t.match(/\b(?:pasado manana|manana|hoy|este fin de semana|el fin de semana|esta tarde|esta noche|el (?:lunes|martes|miercoles|jueves|viernes|sabado|domingo))\b/)||[''])[0].replace(/\bmanana\b/,'mañana').replace(/miercoles/,'miércoles').replace(/sabado/,'sábado');
 if(!lug){var ml=String(raw).match(/\ben ([A-Za-zÁÉÍÓÚÑáéíóúñ]+(?: de [A-Za-zÁÉÍÓÚÑáéíóúñ]+)?)\s*[?.!]*$/);if(ml&&!/^(?:casa|serio|general|realidad|el|la|los|las)$/i.test(ml[1]))lug=ml[1]}
 switch(r.id){
  case 'weather_query':if(!yo&&!/\b(?:tiempo|llover|llovera|llueve|lluvia|paraguas|frio|calor|sol|nublado|nubes|nieve|nevar|temperatura|grados|abrigo|viento|tormenta)\b/.test(t))return null;
   return '¿Qué tiempo hace'+(fe?' '+fe:'')+(lug?' en '+lug:'')+'?';
  case 'datetime_query':if(/\b(?:faltan|quedan|falta|queda|cae|caera|en [a-z]+ (?:es|son))\b/.test(t)||lug)return null;
   if(/\b(?:dia|fecha|estamos)\b/.test(t))return '¿Qué día es hoy?';if(/\bhora\b/.test(t))return '¿Qué hora es?';return null;
  case 'news_query':return yo||/\b(?:noticias?|pasando|actualidad|novedades|titulares|ultima hora|periodico|telediario)\b/.test(t)?'Dime las noticias':null;
  case 'general_joke':return yo||/\b(?:chiste|gracioso|graciosa|reir|risa|broma)\b/.test(t)?'Cuéntame un chiste':null;
  case 'play_music':var art=(String(raw).match(/\b(?:de|a) ([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?: [A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)?)/)||[])[1];return yo||/\b(?:pon|ponme|musica|cancion|canciones|escuchar|bailar|reproduce)\b/.test(t)?(art?'Pon música de '+art:'Pon música'):null;
 }
 return null}


/* ---------- 17. preferencias dichas en la charla, aplicadas también a lo que dice Pony ---------- */
// PONY.prefs() ya las guarda («a partir de ahora contéstame más corto», «no me gusta que uses emojis») y van a la nube; aquí se aplican en el aparato.
var EMOJI=/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F000}-\u{1F2FF}\u{FE0F}\u{200D}]/gu;
function aplicaPrefs(text,prefs,entero){var x=String(text||''),ps=(prefs||[]).map(norm).join(' | ');if(!ps||/\b024\b|\b112\b/.test(x))return x;
 var cola=(x.match(/\s*\((?:Hoy voy sin cerebro[^)]*)\)\s*$/)||[''])[0];x=x.slice(0,x.length-cola.length);
 if(/\b(?:sin|no|nada de|menos) (?:\w+ )?emojis?\b|\bemojis? no\b/.test(ps))x=x.replace(EMOJI,'').replace(/\s{2,}/g,' ').trim();
 var mv=ps.match(/\bno me (?:llames|digas) (carino|cielo|corazon|guapa|guapo|reina|rey|bonita|bonito|nena|nene|tesoro|mi vida)\b/g);
 if(mv)mv.forEach(function(z){var w=z.split(' ').pop(),re=new RegExp('[,\\s]*\\b'+w.replace('carino','cari[ñn]o').replace('corazon','coraz[óo]n')+'\\b','gi');x=x.replace(re,'').replace(/\s+([.!?])/g,'$1')});
 if(!entero&&/\b(?:mas corto|mas cortas|cortito|breve|resumido|al grano|no te enrolles|sin rollo|menos rollo|menos largo)\b/.test(ps)&&!/\b(?:mas largo|mas detalle|con detalle|explicame bien)\b/.test(ps)){
  var fr=x.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)||[x];if(fr.length>2){var q=fr.filter(function(f){return /\?\s*$/.test(f)});x=fr.slice(0,2).join('').trim();if(q.length&&!/\?\s*$/.test(x)&&fr.indexOf(q[q.length-1])>1)x+=' '+q[q.length-1].trim()}}
 return x+cola}


/* ---------- 18. frases distintas que dicen lo mismo (sinónimos del Wikcionario, src/web/lengua_sinonimos.js) ---------- */
// Cuando Mía no ha entendido: cambia las palabras que sus reglas no conocen por un sinónimo que sí («he hallado las gafas» → «he encontrado las gafas»).
function parafrasis(raw){var S=(typeof window!=='undefined'&&window.LENGUA_SIN)||null;if(!S)return null;
 var G=(typeof window!=='undefined'&&window.Gramatica)||null,cambio=false;
 var out=String(raw||'').split(/(\s+)/).map(function(tk){if(/^\s+$/.test(tk)||!tk)return tk;
  var mm=tk.match(/^([¿¡"'(«]*)(.*?)([?!.,;:)"'»…]*)$/),w=mm[2],k=norm(w);if(!k||k.length<4)return tk;
  if(S[k]){cambio=true;return mm[1]+S[k]+mm[3]}
  var p=k.match(/^(.{3,})(ado|ada|ados|adas|ido|ida|idos|idas)$/);
  if(p){var lem=[p[1]+'ar',p[1]+'er',p[1]+'ir'].filter(function(x){return S[x]})[0];if(lem){var t=S[lem],suf=/ar$/.test(t)?'ad':'id';cambio=true;return mm[1]+t.slice(0,-2)+suf+p[2].slice(2)+mm[3]}}
  if(G&&G.verbo){var v=G.verbo(k);if(v&&S[v.lema]&&G.conjuga){var c=G.conjuga(S[v.lema],(v.personas||[])[0],v.tiempo);if(c){cambio=true;return mm[1]+c+mm[3]}}}
  var g=k.match(/^(.{3,})(ando|iendo)$/);if(g){var lg=[g[1]+'ar',g[1]+'er',g[1]+'ir'].filter(function(x){return S[x]})[0];if(lg){var tg=S[lg];cambio=true;return mm[1]+tg.slice(0,-2)+(/ar$/.test(tg)?'ando':'iendo')+mm[3]}}
  return tk}).join('');
 return cambio?out:null}

/* ---------- todo junto ---------- */
function dictado(raw,opc){
 // Devuelve {txt, cambios:[[antes,después]]}. Respeta mayúsculas de nombres propios y siglas.
 opc=opc||{};var cambios=[],r=String(raw||'');
 // 1) abreviaturas y fallos fijos
 var toks=r.split(/(\s+)/),inicio=true;
 for(var i=0;i<toks.length;i++){var tk=toks[i];if(/^\s+$/.test(tk)||!tk)continue;
  var mm=tk.match(/^([¿¡"'(«]*)(.*?)([?!.,;:)"'»…]*)$/),pre=mm[1],w=mm[2],post=mm[3],lw=w.toLowerCase(),k=clave(w),nuevo=null;
  var mayus=/^[A-ZÁÉÍÓÚÑ]/.test(w),sigla=/^[A-ZÁÉÍÓÚÑ]{2,}$/.test(w)||/[a-z][A-Z]/.test(w);
  if(!w||/[\d@\/:]/.test(w)||sigla||(mayus&&!inicio)){inicio=/[.?!]$/.test(post);continue}
  if(ABREV[lw]!==undefined&&!(lw==='x'&&!/\d/.test(toks[i-2]||'')&&!/\d/.test(toks[i+2]||'')&&false))nuevo=ABREV[lw];
  if(lw==='x'||lw==='d'){var izq=(toks[i-2]||''),der=(toks[i+2]||'');if(/^\d/.test(izq)&&/^\d/.test(der))nuevo=null}   // «3 x 4» es multiplicar
  if(!nuevo&&APOC[k]&&opc.apocopes)nuevo=APOC[k];   // «finde», «peli», «tele», «cole»: las reglas de Mía ya los conocen; no se cambian en la frase (se dan en analiza())
  if(nuevo&&FEM[nuevo]&&/^(?:la|una|mi|tu|su|esta|esa)$/i.test((toks[i-2]||'').replace(/[^a-záéíóúñ]/gi,'')))nuevo=FEM[nuevo];
  if(!nuevo&&opc.dim){var d=diminutivo(lw);if(d)nuevo=d}   // los diminutivos no se cambian en la frase («Despacito», «cochinillo»): se dan en analiza()
  if(!nuevo&&!opc.sinCorrector&&/^[a-záéíóúüñ]+$/i.test(w)){var c=corrige1(lw);if(c)nuevo=c}
  if(nuevo&&clave(nuevo)!==k){if(mayus&&inicio)nuevo=nuevo[0].toUpperCase()+nuevo.slice(1);cambios.push([w,nuevo]);toks[i]=pre+nuevo+post}
  inicio=/[.?!]$/.test(post)}
 r=toks.join('');
 // 2) pares de palabras («me boy», «ay que», «e ido»): sobre la frase sin tildes y se vuelve a montar si cambió
 var n0=norm(r),n1=n0;PARES.forEach(function(p){n1=n1.replace(p[0],p[1])});
 if(n1!==n0){cambios.push([n0,n1]);
  // se conservan signos de pregunta y exclamación de la original
  var ab=(r.match(/^[\s¿¡]*/)||[''])[0],ci=(r.match(/[?!.…]*\s*$/)||[''])[0];r=ab+n1+ci}
 return {txt:r,cambios:cambios}}

function analiza(raw){
 var G=(typeof window!=='undefined'&&window.Gramatica&&window.Gramatica.analiza)?window.Gramatica.analiza(raw):null;
 var apo=[];norm(raw).split(' ').forEach(function(w){if(APOC[w])apo.push([w,APOC[w]])});
 return {apocopes:apo,modo:modo(raw),negacion:negacion(raw),entidades:entidades(raw),partes:partes(raw),intencion:intencion(raw),emocion:emocion(raw),sentidos:sentido(raw),gramatica:G}}

// Lo que llama reply(): arregla la frase y la completa con el hilo. Devuelve {raw, info, cambios, responde?}
function entrada(raw,opc){
 opc=opc||{};var orig=String(raw||''),d=opc.sinDictado?{txt:orig,cambios:[]}:dictado(orig),r=d.txt,res={raw:r,cambios:d.cambios.slice(),orig:orig};
 var ac=aclara(r);if(ac){res.responde=ac;apunta('tu',r);return res}
 var rc=respuestaCorta(r);if(rc){res.responde=rc;apunta('tu',r);return res}
 var co=correccion(r);if(co){res.cambios.push([r,co]);r=co;res.raw=co;res.correccion=true}
 var el=eliptica(r);if(el){res.cambios.push([r,el.r]);res.raw=el.r;res.elipsis=el.de}
 var rf=referencia(res.raw);if(rf){res.referencia=rf;
  // se cambia «eso» / «ella» por lo que era, para que las reglas y la búsqueda sepan de qué se habla
  var antes=res.raw,sus=rf.tipo==='persona'?rf.a:rf.tipo==='cosa'?(rf.con||rf.a):null;
  if(sus){res.raw=res.raw.replace(new RegExp('\\b(?:a ella|a el|a él|ella|él|eso|esto|aquello|lo de antes)\\b','i'),function(x){return /^a /i.test(x)?'a '+sus:sus});if(res.raw!==antes)res.cambios.push([antes,res.raw])}}
 res.info=analiza(res.raw);
 apunta('tu',res.raw);
 return res}

function alegria(txt){var t=norm(txt),m=t.match(BUENA);if(!m||t.split(' ').length>10||MALO.test(m[2]||'')&&!LOGRO.test(t))return null;
 if(/^(?:lo que me faltaba|lo que faltaba)$/.test(m[1]))return null;
 var res=(m[2]||'').trim();if(!res)return null;var gusta=/^(?:me encanta|me encantan|me chifla|me fascina|adoro|como me gusta|lo que mas me gusta)/.test(m[1]);
 if(gusta&&/^(?:que|cuando) /.test(res))gusta=false;   // «me encanta que me hablen…»: depende de otros, puede ser ironía
 return {gusta:gusta,logro:LOGRO.test(t),res:res,duda:!gusta&&!LOGRO.test(t)}}
var API={parafrasis:parafrasis,aplicaPrefs:aplicaPrefs,encamina:encamina,limiteOlvida:limiteOlvida,limite:limite,sinRepetir:sinRepetir,correccion:correccion,respuestaCorta:respuestaCorta,sentido:sentido,ordenNegada:ordenNegada,yaNo:yaNo,litote:litote,mundano:mundano,alegria:alegria,esLogro:function(t){return LOGRO.test(norm(t))},ironia:ironia,emocion:emocion,rasgos:rasgos,nb:nb,desempaca:desempaca,cargaEmocion:cargaEmocion,cargaIntencion:cargaIntencion,intencion:intencion,norm:norm,existe:existe,rango:rango,corrige1:corrige1,diminutivo:diminutivo,dictado:dictado,numeros:numeros,negacion:negacion,niega:niega,
 modo:modo,partes:partes,entidades:entidades,lugarEn:lugarEn,aprendeIntencion:aprendeIntencion,olvidaIntencion:olvidaIntencion,eliptica:eliptica,referencia:referencia,aclara:aclara,analiza:analiza,entrada:entrada,
 mia:function(txt){apunta('mia',txt)},tu:function(txt){apunta('tu',txt)},turnos:function(){return TURNOS.slice()},olvida:function(){TURNOS.length=0}};
if(typeof window!=='undefined')window.LENGUA=API;
if(typeof module!=='undefined')module.exports=API;
})();
