/* M.I.A. · SEGUIMIENTO (v160): lo que más valoran los mayores de las IA de compañía (estudios de ElliQ).
   1. «Mañana tengo médico» → al hablar después de ese día: «Por cierto, ¿qué tal el médico?».
   2. Fechas de tu gente: «el cumpleaños de mi nieta es el 3 de mayo» → ese día: «¡Hoy es el cumpleaños de tu nieta! 🎂».
   Todo se queda en el aparato (localStorage «mia_seguir»). En modo sin memoria no apunta nada.
   «¿qué tengo pendiente de contarte?» no hace falta: Mía pregunta una sola vez y lo olvida. «olvida lo de…» lo borra. */
(function(){
'use strict';
var K='mia_seguir';
function norm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9ñ ]/g,' ').replace(/\s+/g,' ').trim()}
function lee(){try{var d=JSON.parse(localStorage.getItem(K)||'{}');d.ev=d.ev||[];d.fe=d.fe||[];return d}catch(e){return {ev:[],fe:[]}}}
function guarda(){try{localStorage.setItem(K,JSON.stringify(D))}catch(e){}}
var D=lee();
function puede(){try{return !(window.PRIV&&window.PRIV.sin_memoria)}catch(e){return true}}
function dia0(d){var x=new Date(d);x.setHours(0,0,0,0);return x.getTime()}
var DIAS=['domingo','lunes','martes','miercoles','jueves','viernes','sabado'];
var MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
// ¿cuándo? → fecha (ms, a las 0:00) o null
function cuando(t,ahora){ahora=ahora||new Date();var h=dia0(ahora),m;
 if(/\bpasado manana\b/.test(t))return h+2*864e5;
 if(/\bmanana\b/.test(t.replace(/\b(?:por|de) la manana\b/g,'')))return h+864e5;
 if(/\b(?:hoy|esta tarde|esta noche|esta manana|ahora luego|luego)\b/.test(t))return h;
 if((m=t.match(/\b(?:el|este|el proximo|el que viene)? ?(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b/))){var w=DIAS.indexOf(m[1]),d=(w-ahora.getDay()+7)%7||7;return h+d*864e5}
 if((m=t.match(/\bel (\d{1,2}) de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\b/))){var x=new Date(ahora.getFullYear(),MESES.indexOf(m[2]),+m[1]);if(x.getTime()<h)x.setFullYear(x.getFullYear()+1);return x.getTime()}
 if(/\bla semana que viene\b/.test(t))return h+7*864e5;
 return null}
var COSAS='medico|medica|dentista|cita|cita medica|examen|entrevista|entrevista de trabajo|operacion|revision|analisis|reunion|juicio|boda|bautizo|comunion|funeral|entierro|viaje|vuelo|partido|concierto|cena|comida|fiesta|cumpleanos|clase|clases|oposiciones|oposicion|prueba|resultados|ecografia|radiografia|resonancia|vacuna|rehabilitacion|fisio|psicologo|psicologa|terapia|mudanza|primer dia|evaluacion|exposicion|presentacion|carnet|examen de conducir|recuperacion|selectividad|consulta|quimio|quimioterapia|cirugia';
var RE_EV=new RegExp('\\b(?:tengo|tendre|hay|me toca|me espera)\\s+(?:que ir (?:al|a la|a) )?(?:(el|la|los|las|un|una|mi) )?((?:'+COSAS+')(?: (?:de|con|del|en) [a-zñ]+(?: [a-zñ]+)?)?)\\b');
var RE_VOY=new RegExp('\\b(?:voy|vamos|me voy|iremos|ire) (?:al|a la|a ver al|a ver a la|de) ((?:'+COSAS+')(?: (?:de|con|del) [a-zñ]+)?)\\b');
function articulo(art,cosa){if(art==='mi')return 'tu '+cosa;if(art==='el'||art==='la'||art==='los'||art==='las')return art+' '+cosa;
 if(art==='un')return 'el '+cosa;if(art==='una')return 'la '+cosa;
 var f=/^(?:cita|entrevista|operacion|revision|reunion|boda|comunion|fiesta|cena|comida|clase|oposicion|prueba|ecografia|radiografia|resonancia|vacuna|rehabilitacion|consulta|quimio|quimioterapia|cirugia|mudanza|evaluacion|exposicion|presentacion|recuperacion|selectividad|psicologa|terapia|medica)\b/.test(cosa);
 if(/^(?:clases|oposiciones|analisis|resultados)\b/.test(cosa))return (/^(?:clases|oposiciones)/.test(cosa)?'las ':'los ')+cosa;
 return (f?'la ':'el ')+cosa}
var TILDE={medico:'médico',medica:'médica',examen:'examen',operacion:'operación',revision:'revisión',reunion:'reunión',analisis:'análisis',cumpleanos:'cumpleaños',
 comunion:'comunión',oposicion:'oposición',ecografia:'ecografía',radiografia:'radiografía',rehabilitacion:'rehabilitación',psicologo:'psicólogo',psicologa:'psicóloga',
 evaluacion:'evaluación',exposicion:'exposición',presentacion:'presentación',recuperacion:'recuperación',cirugia:'cirugía',quimio:'quimio',dia:'día',manana:'mañana',
 conducir:'conducir',matematicas:'matemáticas',ingles:'inglés',educacion:'educación',fisica:'física',quimica:'química',informatica:'informática',espanol:'español',musica:'música'};
function tildes(s){return s.split(' ').map(function(w){return TILDE[w]||w}).join(' ')}
// Lo llama reply(): apunta lo que contará después
function oye(raw,ahora){if(!puede())return null;var t=norm(raw),m,ev=null,cu=cuando(t,ahora);
 if(/\?/.test(raw)||/^(?:que|cuando|donde|como) /.test(t))return null;
 if(cu!==null){
  if((m=t.match(RE_EV)))ev=articulo(m[1],m[2]);
  else if((m=t.match(RE_VOY)))ev=articulo('',m[1]);
  else if(/\bme (?:operan|intervienen)\b/.test(t))ev='la operación';
  else if(/\bempiezo (?:a trabajar|en el trabajo nuevo|el trabajo nuevo|las clases|el cole|el instituto|la universidad)\b/.test(t))ev='el primer día';
  else if(/\bme examino\b/.test(t))ev='el examen'}
 var hecho=null;
 if(ev){ev=tildes(ev);var dup=D.ev.filter(function(x){return x.ev===ev&&x.cu===cu}).length;if(!dup){D.ev.push({ev:ev,cu:cu,ts:(ahora||new Date()).getTime(),hoy:cu===dia0(ahora||new Date())});while(D.ev.length>20)D.ev.shift();guarda()}hecho={tipo:'evento',ev:ev,cu:cu}}
 // fechas de su gente: «el cumpleaños de mi nieta es el 3 de mayo», «mi hija cumple años el 12 de julio», «el aniversario de boda es el 8 de junio»
 var p=null,f=null;
 if((m=t.match(/\bel (cumpleanos|santo|aniversario(?: de boda)?) de (mi|mis|nuestro|nuestra) ([a-zñ]+(?: [a-zñ]+)?) es el (\d{1,2}) de ([a-z]+)\b/)))p={que:m[1],quien:'tu '+m[3],d:+m[4],mes:m[5]};
 else if((m=t.match(/\b(mi|nuestro|nuestra) ([a-zñ]+(?: [a-zñ]+)?) cumple (?:anos )?el (\d{1,2}) de ([a-z]+)\b/)))p={que:'cumpleanos',quien:'tu '+m[2],d:+m[3],mes:m[4]};
 else if((m=t.match(/\bnuestro aniversario(?: de boda)? es el (\d{1,2}) de ([a-z]+)\b/)))p={que:'aniversario',quien:'',d:+m[1],mes:m[2]};
 if(p&&MESES.indexOf(p.mes)>=0){var k=p.que+'|'+p.quien;D.fe=D.fe.filter(function(x){return x.k!==k});D.fe.push({k:k,que:p.que,quien:tildes(p.quien),d:p.d,m:MESES.indexOf(p.mes)});guarda();
  hecho={tipo:'fecha',r:'Apuntado: '+(p.que==='cumpleanos'?'el cumpleaños':p.que==='santo'?'el santo':'el aniversario')+(p.quien?' de '+tildes(p.quien):'')+' es el '+p.d+' de '+p.mes+'. Ese día te lo recuerdo 🎂.'}}
 return hecho}
// Lo llama reply() al principio de cada turno: ¿hay algo que preguntar? (una vez y se olvida)
function pendiente(ahora){if(!puede())return null;ahora=ahora||new Date();var h=dia0(ahora),out=null;
 for(var i=0;i<D.ev.length;i++){var x=D.ev[i];
  var listo=x.hoy?(ahora.getTime()-x.ts>4*3600e3&&ahora.getTime()-x.cu<3*864e5):(h>x.cu&&h-x.cu<=3*864e5);   // del día de hoy: a las 4 h; de otro día: al día siguiente (hasta 3 días)
  if(listo){out={r:'Por cierto, ¿qué tal '+(/^(?:el|la|los|las|tu) /.test(x.ev)?x.ev.replace(/^el /,'el ').replace(/^tu /,'tu '):x.ev)+'?',ev:x.ev};D.ev.splice(i,1);guarda();break}
  if(h-x.cu>3*864e5){D.ev.splice(i,1);i--;guarda()}}
 if(out){out.r=out.r.replace(/\bqué tal el /,'qué tal el ').replace(/\bqué tal a el\b/,'qué tal el');return out}
 var bw=bienestar(ahora);if(bw)return bw;
 var hoy=ahora.getDate(),mes=ahora.getMonth(),clave=ahora.getFullYear()+'-'+mes+'-'+hoy;
 for(var j=0;j<D.fe.length;j++){var f=D.fe[j];if(f.d===hoy&&f.m===mes&&f.dicho!==clave){f.dicho=clave;guarda();
  return {r:f.que==='cumpleanos'?'¡Hoy es el cumpleaños de '+f.quien+'! 🎂 ¿Le vas a felicitar?':f.que==='santo'?'Hoy es el santo de '+f.quien+' 😊.':'¡Hoy es vuestro aniversario! 💕 ¿Lo celebráis?'}}}
 return null}

/* ---------- bienestar, solo si la persona lo pide (a algunos mayores les molestaban las preguntas de ElliQ) ---------- */
function bienestarOrden(t){
 if(/^(?:(?:mia )?(?:preguntame|pregunta) (?:cada (?:dia|manana) )?(?:como he dormido|que tal he dormido)(?: cada (?:dia|manana))?|cuidame cada dia|preguntame cada dia como estoy|activa (?:el )?bienestar)$/.test(t)){D.bien=1;guarda();return {r:'¡Hecho! Cada mañana, la primera vez que me hables, te preguntaré qué tal has dormido, y alguna tarde si has hablado con alguien. Para quitarlo, di «no me preguntes cada día».',e:'contenta'}}
 if(/^(?:no me preguntes (?:cada dia|como he dormido|como estoy cada dia)|quita (?:el )?bienestar|desactiva (?:el )?bienestar)$/.test(t)){D.bien=0;guarda();return {r:'Vale, ya no te pregunto cada día. Si algún día quieres, di «pregúntame cada día cómo he dormido».',e:'curiosa'}}
 return null}
function bienestar(ahora){if(!D.bien)return null;var h=ahora.getHours(),k=ahora.getFullYear()+'-'+ahora.getMonth()+'-'+ahora.getDate();
 if(h>=6&&h<12&&D.bienM!==k){D.bienM=k;guarda();return {r:'Por cierto, ¿qué tal has dormido?'}}
 if(h>=18&&h<22&&D.bienT!==k&&ahora.getDay()%2===0){D.bienT=k;guarda();return {r:'Por cierto, ¿has hablado hoy con alguien? Si te apetece, podemos llamar a alguien de tu gente.'}}
 return null}

/* ---------- proponer hablar con su gente (Mía no puede llamar: anima a hacerlo) ---------- */
// Solo con frases claras de distancia («hace mucho que no hablo con mi hermano», «mi hija no me llama nunca»), nunca con «echo de menos»
// (a menudo es alguien que ha muerto) ni si en la charla reciente sale una muerte.
var MUERTE=/\b(?:murio|ha muerto|fallecio|ha fallecido|fallecid[oa]|ya no esta|en el cielo|entierro|funeral|tanatorio|viud[oa]|perdi a|he perdido a|se fue para siempre)\b/;
function gente(raw,recientes){if(!puede())return null;var t=norm(raw),m,q=null;
 if(MUERTE.test(t)||(recientes||[]).some(function(x){return MUERTE.test(norm(x))}))return null;
 if((m=t.match(/\bhace (?:mucho|tiempo|siglos|meses|anos|semanas) que no (?:hablo|he hablado|veo|he visto|se nada) (?:con |a |de )?(mi|mis) ([a-zñ]+)\b/)))q=m[2];
 else if((m=t.match(/\b(?:mi|mis) ([a-zñ]+) (?:no me (?:llama|llaman|escribe|escriben|visita|visitan|coge el telefono)|ya no me (?:llama|llaman|escribe|visita))\b/)))q=m[1];
 else if((m=t.match(/\bno (?:se|he sabido) nada de (mi|mis) ([a-zñ]+)\b/)))q=m[2];
 if(!q||!/^(?:hij[oa]s?|herman[oa]s?|madre|padre|mama|papa|abuel[oa]s?|niet[oa]s?|sobrin[oa]s?|prim[oa]s?|ti[oa]s?|amig[oa]s?|cunad[oa]s?|suegr[oa]s?|novi[oa]|pareja|nuera|yerno|vecin[oa]s?)$/.test(q))return null;
 var k='g-'+q+'-'+new Date().toDateString();if(D[k])return null;D[k]=1;guarda();
 var pl=/s$/.test(q),tu=(pl?'tus ':'tu ')+q.replace('mama','mamá').replace('papa','papá').replace(/n(?=[oa]s?$)/,'n').replace('cunad','cuñad');
 return 'Por cierto, ¿y si '+(pl?'les':'le')+' das tú un toque hoy a '+tu+'? A veces la otra persona también está esperando a que llamen. Si quieres, te ayudo a pensar qué '+(pl?'decirles':'decirle')+'.'}
function orden(raw){var t=norm(raw),m;var bo=bienestarOrden(t);if(bo)return bo;
 if(/^(?:que tienes apuntado de mi|que cosas me vas a preguntar|que fechas tienes apuntadas|que cumpleanos tienes apuntados)$/.test(t)){
  if(!D.ev.length&&!D.fe.length)return {r:'No tengo nada pendiente. Si me cuentas «mañana tengo médico», luego te pregunto qué tal; y si me dices cumpleaños de tu gente, te los recuerdo.',e:'curiosa'};
  var p=D.ev.map(function(x){return x.ev}).concat(D.fe.map(function(x){return (x.que==='cumpleanos'?'el cumpleaños de ':'el '+x.que+' de ')+x.quien+' ('+x.d+' de '+MESES[x.m]+')'}));
  return {r:'Tengo apuntado: '+p.join(', ')+'. Para borrarlo, di «olvida lo que tienes apuntado».',e:'curiosa'}}
 if(/^(?:olvida|borra) (?:todo )?lo que tienes apuntado(?: de mi)?$/.test(t)){D={ev:[],fe:[]};guarda();return {r:'Hecho, lo he borrado todo.',e:'curiosa'}}
 if((m=t.match(/^(?:no me preguntes|no hace falta que me preguntes) (?:por |por el |por la |por lo de )?(.+)$/))){var n0=D.ev.length;D.ev=D.ev.filter(function(x){return norm(x.ev).indexOf(m[1])<0});guarda();if(D.ev.length<n0)return {r:'Vale, no te pregunto por eso.',e:'curiosa'}}
 return null}
var API={gente:gente,oye:oye,pendiente:pendiente,orden:orden,cuando:cuando,datos:function(){return JSON.parse(JSON.stringify(D))},olvida:function(){D={ev:[],fe:[]};guarda()}};
if(typeof window!=='undefined')window.SEGUIR=API;
if(typeof module!=='undefined')module.exports=API;
})();
