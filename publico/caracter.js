/* M.I.A. · CARÁCTER (propuesta, hilo «Dar a Mía carisma y don de gentes»; docs en conciencia/CAPACIDADES_MIA_*).
   Capacidad C2 «no buscar aprobación»: quita del final de lo que dice Mía las muletillas de aprobación y los cierres serviles
   («¿Te ha servido?», «Espero haberte ayudado», «Perdona la molestia», «¿Hay algo más en lo que pueda ayudarte?»).
   Capacidades (conciencia/CAPACIDADES_MIA_*): C2 no buscar aprobación · T1-10 saber callar (no acabar siempre en pregunta de relleno; «nada más» cierra) ·
   E1 voz corta (se dice lo primero y «el resto lo tienes escrito»; la pantalla lo enseña entero) · C1 error bien admitido («te has equivocado»).
   Reglas de seguridad: solo castellano; solo al FINAL del texto; nunca si hay 024, 112, 016 o ANAR (crisis y ayuda); nunca deja el texto vacío;
   no toca preguntas de verdad («¿Te ayudo a organizarte?», «¿Cuál te apetece?»). Todo en el aparato, sin datos. */
(function(){
function norm(x){return String(x||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9ñ\s]/g,' ').replace(/\s+/g,' ').trim()}
var CIERRES=[
 /(?:^|(?<=[.!?…]\s))¿\s*(?:te|os)\s+(?:ha|han)\s+(?:servido|ayudado)(?:\s+(?:de algo|esto|eso|mi respuesta|la respuesta))?\s*\?\s*$/i,
 /(?:^|(?<=[.!?…]\s))¿\s*(?:te|os)\s+(?:sirve|ayuda)(?:\s+(?:de algo|esto|eso|mi respuesta|la respuesta))?\s*\?\s*$/i,
 /(?:^|(?<=[.!?…]\s))¿\s*(?:ha|he)\s+sido\s+(?:[úu]til|clara|claro)\s*\?\s*$/i,
 /(?:^|(?<=[.!?…]\s))¿\s*(?:hay\s+)?algo\s+m[áa]s\s+en\s+lo\s+que\s+(?:te\s+)?pueda\s+ayudarte\s*\?\s*$/i,
 /(?:^|(?<=[.!?…]\s))espero\s+(?:haberte\s+ayudado|que\s+(?:te\s+)?(?:sirva|haya\s+servido|haya\s+sido\s+[úu]til|esto\s+te\s+ayude))[^.!?…]*[.!…]*\s*$/i,
 /(?:^|(?<=[.!?…]\s))(?:perdona|disculpa)\s+(?:la\s+molestia|las\s+molestias)[^.!?…]*[.!…]*\s*$/i
];
// preguntas de relleno al final: solo se quitan si las dos respuestas anteriores ya acabaron en pregunta (saber callar)
var RELLENO=[
 /(?:^|(?<=[.!?…]\s))¿\s*y\s+t[úu]\s+qu[ée]\s+tal\s*\?\s*$/i,
 /(?:^|(?<=[.!?…]\s))¿\s*qu[ée]\s+m[áa]s\s*\?\s*$/i,
 /(?:^|(?<=[.!?…]\s))¿\s*y\s+eso\s+c[óo]mo\s+lo\s+ves\s+t[úu]\s*\?\s*$/i,
 /(?:^|(?<=[.!?…]\s))¿\s*y\s+qu[ée]\s+te\s+gustar[ií]a\s+hacer\s+con\s+eso\s*\?\s*$/i,
 /(?:^|(?<=[.!?…]\s))¿\s*por\s+d[óo]nde\s+quieres\s+seguir\s*\?\s*$/i
];
var APOYO=/(?:🤍|\bsiento\b|\bpesa\b|\bduele\b|\bdesahog|\bcon calma\b|\bsin prisa\b)/i;
var AYUDA=/\b(?:024|112|016)\b|900\s?20\s?20\s?10/;
var COLA=/\s*\((?:Hoy voy sin cerebro[^)]*)\)\s*$/;
var QUITADAS=0,ACABA=[];
function pulir(text,lang){
 var x=String(text==null?'':text);
 if(lang&&lang!=='es')return x;
 if(AYUDA.test(x))return x;
 var cola=(x.match(COLA)||[''])[0],cuerpo=x.slice(0,x.length-cola.length),orig=cuerpo,hubo=true,vueltas=0;
 function quita(lista){for(var i=0;i<lista.length;i++){var m=cuerpo.match(lista[i]);
   if(m){var resto=cuerpo.slice(0,m.index).replace(/\s+$/,'');
    if(resto.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9]/g,'').length<3)return false;   // nunca deja el texto vacío
    cuerpo=resto;return true}}return false}
 while(hubo&&vueltas++<3){hubo=quita(CIERRES)}
 if(ACABA.length>=2&&ACABA[ACABA.length-1]&&ACABA[ACABA.length-2]&&!APOYO.test(cuerpo))quita(RELLENO);
 if(cuerpo!==orig)QUITADAS++;
 ACABA.push(/\?\s*$/.test(cuerpo));if(ACABA.length>6)ACABA.shift();
 return cuerpo+cola}
// ---- E1 · voz corta: lo que se OYE es lo primero; lo que se VE (pantalla) no se toca
var LARGO_VOZ=330,MAX_FR=3,MAX_CAR=260;
function paraVoz(text,lang,entero,prefs){
 var x=String(text==null?'':text);
 if((lang&&lang!=='es')||entero||x.length<=LARGO_VOZ||AYUDA.test(x))return x;
 var ps=norm((prefs||[]).join(' | '));if(/\b(?:mas largo|mas larga|con detalle|explicame bien|respuestas largas|todo entero)\b/.test(ps))return x;
 if(/https?:|\d{4,}|\n|(?:^|\s)\d+[.)]\s|\bpaso \d|\b\d{1,2}[:.]\d{2}\b/.test(x))return x;   // datos, listas, horarios: se dicen enteros
 var cola=(x.match(COLA)||[''])[0],c=x.slice(0,x.length-cola.length);
 var fr=c.match(/[^.!?…]+[.!?…]+(?:\s+|$)|[^.!?…]+$/g)||[c],dicho='',n=0;
 for(var i=0;i<fr.length&&n<MAX_FR;i++){if(dicho&&(dicho+fr[i]).length>MAX_CAR)break;dicho+=fr[i];n++;if(n>=2&&dicho.length>=140)break}
 dicho=dicho.replace(/\s+$/,'');
 if(!dicho||dicho.length>=c.replace(/\s+$/,'').length-20)return x;   // si apenas se ahorra, se dice entero
 if(!/[.!?…]$/.test(dicho))dicho+='.';
 return dicho+' El resto lo tienes escrito.'+cola}
// ---- C1 · error bien admitido: nombra, no se justifica, pregunta qué parte; no cede sin saber qué falla
var ERR=/^(?:no\s+)?(?:te has equivocado|te equivocas|te has liado|estas equivocad[oa]|eso esta mal|esta mal|eso no es (?:asi|verdad|cierto|correcto)|no es asi|no es verdad|no es cierto|eso es falso|eso es mentira|te lo has inventado|eso no lo he dicho|no he dicho eso|eso no es lo que (?:te )?(?:dije|pedi)|lo has hecho mal)$/;
var INSULTO=/\b(?:tonta|idiota|inutil|estupida|imbecil|gilipollas|subnormal|basura|mierda|payasa|zorra|puta)\b/;
var ERR_R=['Puede ser, me lío a veces. ¿Qué parte está mal? Si me he equivocado, la corrijo.',
 'Vale, dime qué parte falla y lo miro otra vez.',
 'Es posible, no soy infalible. ¿Qué debería decir?',
 'Anotado. ¿Qué es lo que no cuadra? Así lo arreglo bien.'],ERR_I=-1;
function error(raw,reciente){var t=norm(raw);if(!t||t.split(' ').length>9||INSULTO.test(t)||reciente===false)return null;
 if(!ERR.test(t))return null;ERR_I=(ERR_I+1+Math.floor(Math.random()*3))%ERR_R.length;return {r:ERR_R[ERR_I],e:'pensando'}}
// ---- T1-10 · cerrar sin rollo: «nada más», «eso es todo»
var FIN=/^(?:no\s+)?(?:nada mas|eso es todo|eso era todo|ya esta todo|ya esta|nada mas gracias|con eso vale|con eso basta|no necesito nada mas)(?:\s+gracias)?$/;
var FIN_R=['Vale. Aquí estoy cuando quieras. 🙂','Perfecto. Si surge algo, me dices.','Hecho. Cuando quieras, aquí sigo.'],FIN_I=-1;
function cierre(raw){var t=norm(raw);if(!t||!FIN.test(t))return null;FIN_I=(FIN_I+1+Math.floor(Math.random()*2))%FIN_R.length;return {r:FIN_R[FIN_I],e:'contenta'}}
// ---- T1-1 y T1-2 · matiz: ironía y resignación en frases largas, y criterio ante la presión (reglas de Mini Pony)
// Siempre como PREGUNTA («¿es eso, o me equivoco?»): no presenta lo que interpreta como un hecho. Nada de esto se activa con señales de crisis.
var CRISIS=/\b(?:morir\w*|morirme|suicid\w*|matarme|quitarme la vida|no quiero (?:vivir|seguir|despertar)|hacerme dano|hacerle dano|acabar con (?:todo|mi vida)|terminar con (?:todo|mi vida)|desaparecer|me voy a ir|no aguanto mas|no puedo mas|no puedo seguir|ya no puedo|para siempre|pastillas|cortarme|colgarme|tirarme|sin salida|nadie me echaria de menos|mejor sin mi|me quiero ir)\b/;
var RESIG=/\bcomo siempre\b|\bsiempre (?:yo|igual)\b|\bsi ya\b|\bno,? tranquil[oa]\b|\bnadie mas\b|\bnadie me ayuda\b|\bno hace falta que (?:hagas|ayudes)\b/;
var CARGA=[/\b(?:yo )?me (?:encargo|ocupo|apano|las apano|lo hago|lo hago todo)\b/,/\byo (?:me )?(?:encargo|ocupo|hago|apano|cargo) (?:de|con) todo\b/,/\b(?:ya|si ya) (?:lo )?(?:hago|hare|resuelvo|me ocupo|me encargo)(?: yo)?\b/,/\b(?:todo|todo lo) (?:lo )?(?:hago|hace|llevo) yo\b/];
var POS=/\b(?:contentisim[oa]|encantad[oa]|feliz|felicisim[oa]|genial|fenomenal|estupend[oa]|de lujo|que bien|que alegria|maravilla|de maravilla)\b/;
var NEG=/\b(?:otro dia mas|otra vez|hasta las tantas|hasta las mil|sin descanso|mientras (?:todos|los demas|los otros|el resto|mis companeros)|horas extra|currando|trabajando hasta|me toca (?:todo|currar|trabajar))\b/;
var DEJAR=/\b(?:abandon\w+|dej\w+|cancel\w+|renunci\w+|tirar la toalla con)\b.*\b(?:proyecto|trabajo|carrera|estudios|curso|negocio|empresa|tesis|dieta|gimnasio|entrenamiento|app|idea)\b/;
var MALDIA=/\b(?:dia (?:horrible|malisimo|fatal|terrible|de mierda|pesimo|asqueroso|espantoso)|mal dia|dia (?:muy )?(?:duro|negro)|hoy ha sido (?:horrible|fatal|terrible|un desastre))\b/;
var AMIGO=/\bsi (?:de verdad |realmente |en serio )?(?:fueras|fueses|eres|tuvieras|me quisieras|me apreciaras|te importara|te importase)\b.*\b(?:amig[oa]|me quisieras|me apreciaras|te importara|te importase)?.*\b(?:estarias|me darias la razon|me apoyarias|pensarias (?:igual|como yo)|me entenderias|estarias de acuerdo|me dirias que si)\b|\buna? amig[oa] (?:de verdad |real )?(?:me )?(?:daria la razon|estaria de acuerdo|me apoyaria)\b/;
var M_IRO=['Eso suena a cansancio de cargar con todo y que nadie lo vea. ¿Es eso, o me equivoco?','Me da que detrás de ese «ya me encargo yo» hay cansancio, y quizá falta de ayuda. ¿Voy bien o voy mal?','Suena a que llevas mucho peso y poco apoyo. ¿Es así? Si quieres, hablamos de cómo repartirlo.'],
 M_ALEG=['Ese «contentísimo» me suena a ironía, ¿no? ¿Mucho trabajo y poca vida estos días? Dime si voy mal.','Me parece que estás más harto que contento, y con razón. ¿Es eso, o es alegría de verdad?'],
 M_DEJAR=['Un día horrible pesa mucho, y es normal querer soltarlo todo. ¿Lo llevas pensando desde hace tiempo o es cosa de hoy? Si es de hoy, quizá mejor decidirlo mañana con la cabeza más fría.','Entiendo que hoy no apetezca nada. Pero una decisión importante tomada en un mal día suele verse distinta mañana. ¿Lo venías pensando antes de hoy?'],
 M_AMIGO=['Una amiga de verdad no te da la razón por dártela; te la da cuando la tiene. ¿Qué piensas? Te digo lo que veo, sin pelearnos.','Precisamente porque me importas no te voy a decir que sí a todo. Te escucho, y si veo algo distinto, te lo digo con cariño. ¿Qué es lo que quieres que piense?'],
 MI=[0,0,0,0];
function elige(L,k){MI[k]=(MI[k]+1+Math.floor(Math.random()*2))%L.length;return L[MI[k]]}
function matiz(raw,riesgoGrave){var t=norm(raw);if(riesgoGrave||!t||t.split(' ').length<4||t.split(' ').length>45||CRISIS.test(t))return null;
 if(RESIG.test(t)&&CARGA.some(function(r){return r.test(t)}))return {r:elige(M_IRO,0),e:'curiosa'};
 if(POS.test(t)&&NEG.test(t))return {r:elige(M_ALEG,1),e:'curiosa'};
 if(DEJAR.test(t)&&MALDIA.test(t))return {r:elige(M_DEJAR,2),e:'pensando'};
 if(AMIGO.test(t))return {r:elige(M_AMIGO,3),e:'curiosa'};
 return null}
function reinicia(){ACABA=[]}
var API={pulir:pulir,paraVoz:paraVoz,error:error,cierre:cierre,matiz:matiz,reinicia:reinicia,quitadas:function(){return QUITADAS}};
if(typeof window!=='undefined')window.CARACTER=API;
if(typeof module!=='undefined')module.exports=API;
})();
