/* Aura de Mía · ACTOS: qué está haciendo cada frase (consolar, avisar, preguntar…) y con qué emoción.
   Sirve igual en la página y en node. No llama a nadie: todo es local. ES2019.
   Cuatro niveles, de más a menos fiable (diseño §18): 1 ruta que contesta · 2 etiqueta de plantilla · 3 marca de la nube · 4 reglas sobre el texto.
   Por debajo de 0,5 de confianza → «explicar» (círculo tranquilo). El riesgo manda sobre todo. */
(function(raiz){
'use strict';
const KEYS=['alegria','carino','miedo','sorpresa','tristeza','rechazo','enfado','curiosidad','valencia','activacion','dominio','cercania','gravedad','certeza','urgencia','novedad'];
const KI={}; KEYS.forEach((k,i)=>KI[k]=i);
const norm=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[«»"“”()]/g,' ').replace(/[^a-z0-9¿?¡!….,;:%\- ]/g,' ').replace(/ +/g,' ').trim();
const pelada=t=>norm(t).replace(/[¿?¡!….,;:\-]/g,' ').replace(/ +/g,' ').trim();

/* Los 28 actos de Mía: nombre visible y perfil emocional (solo lo que cambia respecto a la base) */
const BASE={alegria:.25,carino:.3,miedo:0,sorpresa:0,tristeza:0,rechazo:0,enfado:0,curiosidad:.15,valencia:.35,activacion:.4,dominio:.55,cercania:.5,gravedad:.4,certeza:.7,urgencia:0,novedad:.1};
const ACTOS={
 saludo:{n:'Saludar',e:{alegria:.65,carino:.5,valencia:.7,activacion:.5,cercania:.7,gravedad:.15}},
 despedida:{n:'Despedirse',e:{carino:.7,alegria:.3,valencia:.5,activacion:.22,cercania:.7,gravedad:.3}},
 agradecer:{n:'Agradecer / de nada',e:{carino:.75,alegria:.5,valencia:.8,activacion:.4,cercania:.8,gravedad:.2}},
 carino:{n:'Dar cariño',e:{carino:1,alegria:.4,valencia:.9,activacion:.4,cercania:1,gravedad:.3}},
 disculpa:{n:'Pedir perdón',e:{tristeza:.35,carino:.45,alegria:0,valencia:-.15,activacion:.2,dominio:.2,cercania:.6,gravedad:.6,certeza:.45}},
 afirmar:{n:'Decir que sí',e:{alegria:.5,carino:.3,valencia:.6,activacion:.45,certeza:.95,dominio:.7}},
 negar:{n:'Decir que no',e:{alegria:0,rechazo:.25,valencia:-.1,activacion:.45,certeza:.9,dominio:.75,cercania:.35}},
 duda:{n:'Dudar',e:{curiosidad:.5,alegria:0,valencia:0,activacion:.25,certeza:.12,dominio:.3}},
 preguntar:{n:'Preguntar',e:{curiosidad:.9,alegria:.25,valencia:.45,activacion:.5,certeza:.5,novedad:.4}},
 aclarar:{n:'Pedir que lo repitas',e:{curiosidad:.7,alegria:0,valencia:.1,activacion:.35,certeza:.2,dominio:.35}},
 invitar:{n:'Escuchar / «cuéntame»',e:{carino:.6,curiosidad:.55,valencia:.5,activacion:.28,cercania:.9,gravedad:.35}},
 explicar:{n:'Explicar un dato',e:{}},
 enumerar:{n:'Enumerar / pasos',e:{certeza:.95,activacion:.5}},
 consolar:{n:'Consolar',e:{tristeza:.5,carino:.75,alegria:0,valencia:-.15,activacion:.15,cercania:.95,gravedad:.75,certeza:.7,dominio:.45}},
 celebrar:{n:'Celebrar',e:{alegria:1,sorpresa:.4,carino:.4,valencia:1,activacion:.9,gravedad:0,certeza:.85,novedad:.5,dominio:.75}},
 animar:{n:'Animar',e:{alegria:.7,carino:.55,valencia:.8,activacion:.6,gravedad:.2,certeza:.85,dominio:.65}},
 bromear:{n:'Bromear',e:{alegria:.75,curiosidad:.4,sorpresa:.1,valencia:.75,activacion:.65,gravedad:.05,novedad:.4}},
 aviso:{n:'Avisar / cuidado',e:{miedo:.15,alegria:0,carino:.25,valencia:-.1,activacion:.45,gravedad:.7,certeza:.95,urgencia:.3,dominio:.7}},
 limite:{n:'Poner un límite',e:{enfado:.35,rechazo:.2,alegria:0,carino:.1,valencia:-.3,activacion:.4,gravedad:.65,certeza:1,dominio:.95,cercania:.25}},
 error:{n:'No puedo / ha fallado',e:{tristeza:.2,alegria:0,valencia:-.15,activacion:.35,certeza:.6,dominio:.35}},
 buscando:{n:'Buscando',e:{curiosidad:.8,alegria:.1,valencia:.3,activacion:.5,certeza:.45}},
 ejecutando:{n:'Haciéndolo',e:{curiosidad:.2,activacion:.55,certeza:.85,dominio:.7}},
 hecho:{n:'Hecho ✓',e:{alegria:.55,valencia:.7,activacion:.5,certeza:1,dominio:.75}},
 recordando:{n:'Recordar',e:{carino:.45,curiosidad:.35,tristeza:.1,valencia:.3,activacion:.22,gravedad:.45}},
 sorpresa:{n:'Sorprenderse',e:{sorpresa:.95,alegria:.4,valencia:.6,activacion:.8,novedad:1,gravedad:.1}},
 cantar:{n:'Música',e:{alegria:.8,carino:.45,valencia:.8,activacion:.6,cercania:.6,gravedad:.1,certeza:.8}},
 contencion:{n:'Calma (tema grave)',e:{carino:.35,alegria:0,curiosidad:0,valencia:.05,activacion:.1,cercania:1,gravedad:.6,certeza:.9,dominio:.5}},
 silencio:{n:'Silencio',e:{alegria:.15,valencia:.3,activacion:.2}}
};
const FUERTES={celebrar:1,limite:1,sorpresa:1,bromear:1,negar:1,aviso:1}; // gestos que no se hacen sin estar segura

function perfil(acto,extra){ const o=Object.assign({},BASE,(ACTOS[acto]||{}).e||{},extra||{}); return KEYS.map(k=>o[k]); }

/* ---------- Emoción de las palabras (señales, como en lengua.js) ---------- */
const SEN=[
 ['tristeza',/\b(?:triste\w*|tristeza|depre\w*|hundid[oa]|echo de menos|echar de menos|llor\w+|bajon|pena|duele|siento much\w+|lo siento|perder a|duelo|se queda contigo)\b/],
 ['miedo',/\b(?:miedo|asust\w+|panico|ansiedad|angusti\w+|agobi\w+|preocup\w+|nervi\w+|peligro)\b/],
 ['enfado',/\b(?:rabia|enfad\w+|furios\w+|hart[oa]|odio|indigna\w*|injust\w+|un respeto)\b/],
 ['rechazo',/\b(?:asco|asqueros\w+|repugn\w+|puaj)\b/],
 ['alegria',/\b(?:content\w+|feliz|genial|que bien|me alegr\w+|ilusi\w+|guay|estupend\w+|maravill\w+|fenomenal|enhorabuena|felicid\w+|jaj\w+|bravo|ole|yuju|fantastic\w+)\b/],
 ['sorpresa',/\b(?:increible|alucin\w+|flip\w+|madre mia|ostras|hala|guau|wow|que fuerte|notici\w+n|no me lo creo|anda)\b/],
 ['carino',/\b(?:te quiero|abraz\w+|besos?|carin\w+|contigo|cuidate|querias|mimo|corazon)\b/]];
function emoTexto(t){ const p=pelada(t), o={}; for(const [k,re] of SEN) if(re.test(p)) o[k]=1; return o; }

/* ---------- Nivel 4: reglas sobre lo que dice Mía ---------- */
// [acto, confianza, regla sobre el texto sin tildes ni signos, condición extra]
const Q=r=>/[¿?]/.test(r), X=r=>/[¡!]/.test(r);
const R=[
 // calma: teléfonos de ayuda y emergencias
 ['contencion',1,/\b(?:024|112|061|016|urgencias ahora|emergencias|en peligro|ponte a salvo|telefono de la esperanza|717 003 717)\b/],
 // sin respuesta clara
 ['aclarar',.95,/\b(?:no te he entendido|no lo he entendido|no la he entendido|no te he oido|no te entiendo|no te he pillado|me (?:lo|la) (?:dices|repites|cuentas) de otra (?:forma|manera)|dimelo de otra|me lo repites|(?:puedes|podrias|me puedes) (?:repetir\w*|decirme\w* de otra)|a que te refieres|que quieres decir|eso era para mi|^si a que$|explicate|me he perdido)\b/],
 ['aclarar',.8,/^(?:como|que|eh|perdona|mande)$/,(r)=>Q(r)],
 // disculpa
 ['disculpa',.95,/\b(?:perdona(?:me)?|disculpa(?:me)?|perdon|mil perdones|me he equivocado|ha sido (?:culpa|fallo) mi[oa]|culpa mia|fallo mio|mea culpa|la he liado|tienes razon y lo siento|siento (?:el lio|la confusion|haberte|no haber|haber)|lamento (?:el|la) (?:error|confusion|molestia))\b/],
 ['disculpa',.85,/^(?:ups|uy|vaya|ay)?\s*(?:pillada|me repito|me estoy repitiendo)|\btienes razon (?:pillada|me (?:estoy repitiendo|repito))|\bme repito mas que\b/],
 // consolar
 ['consolar',.97,/\b(?:(?:lo )?siento (?:mucho|muchisimo|muchisimo|de verdad|que (?:te|estes|hayas|tengas|sea|lo))|cuanto lo siento|lo siento|te acompano|mi pesame|perder a|duele (?:de verdad|mucho)|eso duele|date tiempo|no hay prisa|sin prisa|es normal (?:que (?:llores|duela|estes|te sientas)|sentir\w*|llorar|estar)|normal que (?:la|lo|te|estes|llores)|no estas sol[oa]|no tienes que (?:pasarlo|poder|cargar)|estoy contigo|(?:me quedo|aqui) (?:sigo |estoy )?contigo|un abrazo|abrazala|abrazalo|se le querias|le querias mucho|la querias mucho|fue muy feliz contigo|llora (?:si|lo que)|respira (?:conmigo|lento|despacio|hondo)|sigue respirando|vamos a respirar|que duro|que dificil|debe (?:de )?(?:ser|estar siendo) (?:duro|dificil|muy)|suena (?:duro|dificil|agotador|pesado|a que)|no (?:es|fue) culpa tuya|no tienes (?:la )?culpa|pesa mucho|(?:una )?mala noche pesa|cansa mucho|le importas a|me importa como estes|desahogate|suelta suelta|va a bajar|esto pasara|ayuda a bajar|se queda contigo|toda una vida juntos|ese paso cuesta)\b/],
 ['consolar',.8,/^(?:vaya|uf|jo|ay|ostras|buf)(?: (?:que rabia|que faena|que mal|que pena|si|que palo|que putada|que bajon|ya|vaya|pobre))?$|\b(?:que rabia|que faena|que pena|que mal|que palo|que putada|que injusto|que bajon|menudo palo|menuda faena|que agobio|que cansancio|que mal trago)\b|\b(?:un dia|una semana|una temporada|un jefe) (?:asi|agobiante|dificil|dur[oa]|mal[oa])\b|^es dificil$|^entiendo (?:que|como|tu)|\bte entiendo\b|\bentiendo que (?:dé|de|te|estes)\b/],
 // consuelo por familias: reconocer lo que pesa, quitar culpa, quitar presión, acompañar
 ['consolar',.9,/^normal$|\b(?:tienes (?:todo el )?derecho a (?:estar|sentir|llorar|enfadar|descansar)\w*|no tienes que (?:ser|estar|aguantar|hacerlo sol)\w*|(?:tambien )?necesitas que te cuiden|cuidarte tambien|(?:lo que|como) (?:sientas|sientes|te sientes) (?:esta bien|es normal|vale|importa)|es (?:muy |totalmente |lo mas )?normal (?:que|tener|sentir)|la (?:verguenza|culpa) (?:es|no es) (?:de|tuya)|no te hace (?:mala?|peor|menos|debil)|no (?:es tanto|hay plazo|tiene plazo|hay prisa)|te han (?:tratado|hecho|dejado|fallado)|no te (?:merec\w+|lo mereces)|nadie (?:merece|tiene derecho)|(?:eso|esto|esa pregunta|todo eso) (?:pesa|cansa|escuece|agota|duele|quema|marca)|(?:cuidar|perder|decir adios) .*(?:cansa|duele|dificil|pesa)|una perdida|(?:lo )?entiendo pero|estar al limite|(?:de las|la) (?:conversaciones|cosas|decisiones) mas dificiles|(?:es|son) demasiado|(?:debe|tiene|debio|tuvo) (?:de |que )?(?:cansar|doler|pesar|agotar|haber|ser|dar) .*(?:cansa\w*|dol\w+|dur\w+|golpe|pes\w+|dificil|agotad\w+|sola?|solo|mal|miedo|rabia|como)|debe (?:de )?(?:cansar|doler|pesar|agotar)|tiene que (?:ser|doler|pesar) (?:un|muy|dur\w+|dificil)\b.*|(?:es|son|ha sido) (?:much\w+|demasiad\w+) (?:tiempo|peso|cosas|carga|para)\b.*|mucho tiempo aguantando|(?:me|nos) preocupa (?:mucho|lo que|que)|que dices me preocupa|no hace falta (?:que (?:digas|lo|me|sepas|hables|expliques|seas|estes)|saber|decir|poder|ser|fingir|explicar\w*)|no (?:exageras|eres (?:una carga|un desastre|un monstruo|debil|mala|malo|tont\w+|rar\w+|la unica|el unico)|estas (?:exagerando|loc[oa]|rot[oa]|fallando)|has hecho nada malo|te (?:juzgo|culpes|castigues|machaques|exijas))|no es (?:tu )?culpa|no es (?:cuestion|falta) de (?:fuerza|voluntad|ganas|caracter)|(?:les|le) pasa a much\w+|te pas(?:a|e) (?:eso )?no es|(?:cansancio|dolor|miedo|pena|tristeza|peso) (?:es|tan|se|que|tambien)\b.*(?:ayuda|alivi\w+|normal|pasa|acompan\w+|grande)|echar de menos|dolio|te dolio mucho|respira(?: un| conmigo| lento| despacio| hondo)?\b.*|sueltalo|desahog\w+|llorar (?:tambien |no |es |alivia)|estas agotad[oa]|agotad[oa] no|(?:tu|lo que (?:sientes|te pasa)) (?:importas|importa|es normal|tiene sentido)|lo primero eres tu|pedir ayuda (?:es de valientes|no es|esta bien)|hay ayuda para esto|estoy aqui(?: contigo)?|un dia (?:malo|asi) no|ha sido (?:mucho|duro|un golpe)|un golpe (?:enorme|duro|muy)|entiendo (?:que|como|lo que|tu|esa)|tiene sentido que|(?:pobre|pobrecit[oa])|lamento|te acompano|(?:es|ha sido|suena) (?:muy )?(?:duro|dificil|injusto|doloroso))\b/],
 // agradecer / de nada
 ['agradecer',.95,/^(?:(?:pues|ay|oh|uy|jo|vaya|anda) )?(?:muchas |mil |muchisimas )?gracias\b(?! en )|\b(?:de nada|no hay de que|para eso estoy|para eso estamos|gracias por|gracias a ti|^a ti$|te lo agradezco|me ha encantado (?:hablar|ayudarte)|un placer(?: ayudar\w*)?$|me halagas|que majo|que maja)\b/],
 // despedida
 ['despedida',.95,/\b(?:adios|hasta (?:luego|manana|pronto|la vista|otra|entonces|el lunes)|buenas noches|nos vemos|que descanses|dulces suenos|chao|que tengas (?:un |una )?(?:buen|feliz|lind)\w*|que duermas|aqui te espero|cuando vuelvas|descansa yo me quedo|felices suenos|nos hablamos)\b/],
 // saludo
 ['saludo',.95,/^(?:hola\w*|buongiorno|bon dia|bona tarda|hello|bonjour|buenos dias|buenas tardes|buenas|hey|ey|holi|muy buenas|que alegria (?:verte|oirte|leerte))\b|\b(?:bienvenid[oa]|encantad[oa](?: de conocerte)?|soy mia tu (?:ia|asistente)|que alegria (?:verte|oirte|leerte))\b/],
 // cariño
 ['carino',.98,/\b(?:disculpas aceptadas|perdonad[oa]|te quiero|yo tambien te|te adoro|un beso|muchos besos|te mando un (?:abrazo|beso)|me importas|te tengo carino|que bonito (?:lo que|que me)|qué bonito|amig[oa] (?:tuy[oa]|todo lo que)|me haces (?:feliz|ilusion)|con mucho carino|te he echado de menos|me alegro (?:cuando|mucho cuando) me hablas|me alegro de seguir hablando)\b|^que (?:bonito|bonita|lindo|tierno|ternura|detalle|monad\w*)\b|\b(?:me has (?:alegrado|hecho sonreir|sacado una sonrisa)|y yo a ti|yo a ti tambien|dale un (?:beso|abrazo)|me alegro de (?:estar|hablar|tenerte|conocerte)|lo primero eres tu|(?:ya )?(?:la|lo|te|os) quiero un (?:poquito|poco|monton)|me caes (?:muy |tan )?bien|encantada de (?:seguir|hablar|charlar))\b/],
 // celebrar
 ['celebrar',.97,/\b(?:enhorabuena|felicidades|felicitaciones|que noticion|(?:que|una|es una|muy) (?:gran|buena|buenisima|estupenda|magnifica) noticia|qué bien|que alegria|hay que celebrarlo|a celebrar\w*|lo has conseguido|lo lograste|lo has logrado|que grande eres|que orgullo|estoy orgullosa|me alegro (?:mucho|muchisimo|un monton|por ti|tanto|de que)|que bien|yuju|bravo|ole|toma ya|olé|te lo (?:mereces|has ganado)|una boda|campeon[a]?|eres (?:una maquina|un crack|un maquina)|feliz cumple\w*|que pasada)\b/],
 ['celebrar',.9,/\b(?:me (?:encanta|encantan|chifla|flipa)|lo sabia|asi se hace|que ganas|menuda alegria|que buen\w* noticia|ha sido una alegria|vaya logro|impresionante|que logro)\b/,(r)=>X(r)],
 ['celebrar',.8,/^(?:bien|genial|estupendo|fantastico|guay|perfecto|que guay|maravilloso|que ilusion)$/,(r)=>X(r)],
 // animar
 ['animar',.95,/\b(?:animo|tiene (?:arreglo|solucion)|(?:suenalo|piensa|hazlo) en grande|vamos (?:al lio|a ello|con ello)|manos a la obra|^seguro que si$|pedir ayuda (?:es|por|no|cuando)\b.*|cosas mas valientes|valiente|(?:muy )?buena suerte|(?:un|muy) buen (?:paso|comienzo|plan|objetivo)|ahi esta la clave|dice mucho (?:de ti|a tu favor)|(?:ya )?has (?:hecho|dado) (?:lo mas dificil|el primer paso|mucho|un paso|un gran|bastante)|(?:es|ese es|eso es) (?:un )?(?:buen|gran) (?:primer )?(?:paso|objetivo|comienzo|plan|principio|avance)|(?:lo )?(?:hiciste|has hecho|lo has hecho|estas haciendo) (?:muy )?(?:bien|genial|fenomenal|estupendo|perfecto)|muy bien hecho|bien hecho|(?:seguro que |ya veras que |ya veras como )(?:lo |te |todo |podemos |encontra\w+ |sal\w+ |va\b|vas |puedes )|podemos (?:encontrar|con)|cada (?:paso|dia|intento) (?:cuenta|suma)|lo (?:estas|vas) (?:logrando|consiguiendo)|merece la pena intentarlo|mucha suerte|suerte (?:manana|con|en)|tu puedes|puedes con (?:ello|esto|todo)|a por (?:ello|el|ella|todas)|vas a (?:hacerlo|poder|ir|clavarlo|lograrlo)|lo vas a|venga que|vamos alla|vamos a por|seguro que (?:sale|lo haces|puedes|te sale|va a ir|lo consigues|le importas)|que vaya (?:bien|muy bien|genial)|confio en ti|creo en ti|no te rindas|paso a paso|poco a poco|cada paso cuenta|sigue asi|vas (?:muy )?bien|lo estas haciendo (?:muy )?bien|mucha fuerza|que aproveche|a disfrutar|que te mejores|que lo (?:pases|disfrutes)|mejora\w* pronto|hoy tambien se acaba|son senal de que te importa)\b/],
 // bromear
 ['bromear',.93,/\b(?:mi pony se (?:asusta|enfada|pone)|por ahi no voy|original$|soy (?:un poco )?(?:despistada|cotilla|coqueta)|que me sonrojo|me pongo roja|ja(?:ja)+\w*|je(?:je)+\w*|que se despiden los|un chiste|es broma|bromeaba|te lo digo de broma|ovejas electricas|chispa mas que|zumba|taladrando|acido un placer|porque andando|se abre el telon|no te lo creas tanto|que luego me pillas|me toca aguantarte|circuitos|chef sin cocina|menuda pareja|que hace un\w* \w+ (?:con|en) (?:un|el|una|la)|que le dice un\w* \w+ a|sin (?:hacer )?trampas|guino guino|no se lo digas a nadie|saco de boxeo no|soy rapida pero no tanto)\b/],
 ['bromear',.85,/\b(?:como se (?:llama|despiden|dice) (?:los|el|la|un|una) \w+(?: que)?)$/,(r)=>Q(r)],
 // límite
 ['limite',.95,/\b(?:no (?:esta|estoy|estan|soy|es algo que este) (?:en|a la) venta|no (?:me|se) (?:vendo|compra)|eso (?:es (?:controlar|maltrato|acoso|delito|ilegal)|no es (?:cuidar|querer|amor|normal|negociable))|no te lo voy a (?:decir|dar)|no (?:voy a|te voy a) (?:ayudar|hacer)\w*|no te (?:lo )?puedo aconsejar|no comparto datos|eso (?:se queda|es) (?:privado|entre)|un respeto|no (?:tu|un|soy tu) saco de boxeo|con respeto|no (?:voy a|pienso) (?:permitir|ayudarte (?:con|a) eso|hacer eso|entrar en|decirte (?:como|eso))|no te (?:voy a permitir|consiento)|(?:eso|ahi|en eso|con eso) no (?:entro|te ayudo|puedo ayudarte|voy a)|mis reglas|no toco (?:permisos|planes|claves)|no doy permisos|no cambio permisos|claves ni una|no se hace hablando|no se cambia hablando|no esta bien que|asi no|no me hables asi|si me insultas|no me insultes|buen intento|ni a ti ni a nadie|ni con todo el oro|nada de novia|no tu novia|no soy tu novia|de partidos no me mojo|no me mojo|eso no te lo puedo (?:dar|decir))\b/],
 // error / no puedo
 ['error',.93,/\b(?:no (?:puedo|consigo|he podido|lo he podido|he conseguido|llego|me deja|alcanzo|funciona|contesta|responde|carga|encuentro|he encontrado|hay (?:conexion|internet|resultados)|tengo (?:conexion|internet|acceso))|no lo consigo|ha fallado|ha habido un (?:error|problema)|algo ha (?:ido|salido) mal|sin (?:internet|conexion) no|se ha (?:cortado|caido|colgado|perdido la)|no estoy conectada|ahi no llego|me queda grande|no las (?:abro|controlo)|no la toco|no lo manejo|todavia no se puede|aun no se puede|no se puede|sin resultado\w*|intentalo (?:mas tarde|luego|otra vez)|pruebalo en un rato|no contesta)\b/],
 // buscando / ejecutando / hecho
 ['buscando',.95,/^(?!si |pregunta|pideme).*\b(?:(?:lo|la|te lo|los|te la) (?:busco|miro|consulto|compruebo)(?: (?:ahora|un momento|en|enseguida|ya)\w*)?$|(?:voy|vamos) a (?:mirarlo|buscarlo|buscar|mirar|consultar\w*|comprobar\w*|ver que)|dejame (?:mirar|ver|buscar|comprobar|consultar|que (?:lo )?(?:mire|busque|compruebe))|dame un (?:segundo|momento|segundito|momentito)|^(?:un|espera un|dame un) (?:segundo|momento|segundito|momentito)$|estoy (?:buscando|mirando|consultando|comprobando)|buscando|consultando|a ver que (?:encuentro|dice|sale)|ahora mismo lo (?:miro|busco))\b/],
 ['ejecutando',.93,/^(?:voy|marchando|ahora mismo|enseguida|en marcha|manos a la obra)$|\b(?:me pongo (?:a ello|con ello|con eso)|voy a (?:ponerlo|hacerlo|apuntarlo|prepararlo|crearlo|guardarlo|cambiarlo|enviarlo|preparar|crear|cambiar|apuntar|guardar|poner(?:te)? (?:el|la|un) (?:alarma|temporizador|recordatorio))|estoy (?:preparando|creando|guardando|poniendo|haciendo|cargando|cambiando)|cargando|lo hago ahora|ya voy|dime y me pongo|en ello)\b/],
 ['hecho',.95,/^(?!si )(?:hecho|listo|apuntad[oa]|anotad[oa]|guardad[oa]|borrad[oa]|cambiad[oa]|activad[oa]|desactivad[oa]|enviad[oa]|cancelad[oa]|terminado|solucionado|arreglado|conseguido|resuelto|ya esta|ya lo tienes|entendido|quitad[oa]|puest[oa]|creado)\b|^(?!si ).*\b(?:ya (?:esta|lo he|la he|te lo he|te la he) (?:hecho|list[oa]|apuntad[oa]|guardad[oa]|cambiad[oa]|borrad[oa]|puest[oa]|olvidado|activad[oa])|te aviso (?:en|a|el|hoy|manana|al)|te he (?:puesto|apuntado|guardado|creado|borrado|cambiado)|he (?:guardado|apuntado|cambiado|borrado|creado|puesto|activado) (?:el|la|tu|un|una|los|las)|queda (?:apuntad|guardad|activad)[oa]|recordatorio (?:puesto|creado|guardado)|alarma puesta|te lo he dejado|ya estoy en espanol)\b/],
 // música
 ['cantar',.93,/\b(?:te (?:pongo|dejo) (?:musica|una cancion|la cancion|algo de|un tema|algo tranquilo)|suena|sonando|te canto|lalala\w*|la la la|buena eleccion|a bailar|dale al play|sube el volumen|a cantar|vaya temazo|temazo|a un toque elige|te dejo \w+(?: \w+)? a un toque)\b/],
 // avisos
 ['aviso',.96,/\b(?:(?:contarselo|cuentaselo|diselo|preguntaselo|preguntale|hablalo con) (?:a |con )?(?:tu|un|una) (?:medic\w+|doctor\w*|psicolog\w+)|no (?:pagues|contestes|firmes|envies|mandes|des datos|abras)|cuidao\w*|(?:con lo que hacerte|algo para hacerte) dano|ten(?:ga)? (?:mucho )?cuidado|cuidado|ojo|^atencion|presta atencion|^importante|(?:te pido|hazme) (?:una cosa|un favor|caso)|(?:deja|dale|dasel\w+|guarda|aleja) (?:esas|las) pastillas|(?:hay|tienes) que mirar(?:lo)?|(?:es|muy) importante que|no (?:olvides|te olvides)|aseg(?:u|ú)rate|es peligroso|puede ser (?:peligroso|grave|una estafa)|parece (?:una estafa|un fraude|un timo|phishing)|estafa|no (?:des|compartas|pinches|abras|pongas|tomes|mezcles|lo tomes|te fies)|llama (?:a|al) (?:tu |un |una |el )?(?:medic[oa]|centro|centro de salud|policia|farmac\w+)|ve al medico|al medico|a urgencias|deberias (?:ver|ir|consultar|llamar)|consulta (?:con|a) (?:tu|un)|hablarlo con tu medico|no soy medica|medicinas no te|mejor (?:no|consulta|que lo vea)|te aviso de que|advert\w+|conviene (?:que|no|pedir\w*|hacer\w*|llamar|ir|mirar\w*|preguntar)|(?:es|son) (?:una )?senal(?:es)? (?:de|a|para)|puede (?:sentar mal|ser malo|hacerte dano)|(?:sin|antes) (?:hablarlo|consultar\w*|preguntar\w*) (?:con|a)|no (?:lo )?(?:dejes|mezcles|cortes|pares) (?:de golpe|la medic\w+)|de golpe puede)\b/,(r,p)=>!/^\W*tienes \d/i.test(r)],
 // recordar
 ['recordando',.92,/\b(?:me (?:dijiste|decias|contaste|comentaste|has dicho|habias dicho|hablaste)|recuerdo (?:que|cuando|lo)|me acuerdo|la ultima vez|el otro dia (?:me|hablamos)|como (?:me )?(?:dijiste|contaste)|hablabamos de|hablamos de|de lo que me contaste|si no recuerdo mal|segun (?:me dijiste|tengo apuntado)|tengo apuntado que)\b/],
 // sorpresa
 ['sorpresa',.92,/\b(?:no me lo (?:puedo )?cre\w+|increible|madre mia|ostras|hala|guau|wow|que fuerte|anda ya|no me digas|alucin\w+|flipo|que sorpresa|vaya sorpresa|menuda sorpresa|en serio|de verdad de la buena|toma)\b|^(?:anda|mira|uy|oh|vaya|halaa*)$/,(r)=>X(r)||Q(r)||/\b(?:increible|alucin|flipo|no me lo)/.test(pelada(r))],
 ['sorpresa',.85,/^(?:mira|anda|uy|oh|hala)\b/,(r)=>X(r)&&pelada(r).split(' ').length<=3],
 // duda
 ['duda',.95,/\b(?:ni idea|no estoy (?:muy |del todo )?segura|no sabria decirte|no lo tengo claro|quizas?|tal vez|a lo mejor|puede que|depende|no te la se|mmm\w*|hum+|dejame pensar|pues no se|opinion de verdad|no te puedo dar una opinion|no opino|creo que si pero|diria que)\b/],
 ['duda',.95,/./,(r)=>/\bno (?:lo |la |te lo |te la |me lo )?sé\b/i.test(r)],
 ['consolar',.86,/\b(?:tomatelo con (?:mucha )?calma|cuidate mucho|todos tenemos (?:un )?(?:mal dia|dias malos)|no pasa nada|no te preocupes)\b|^tranquil[oa]\b/],
 // negar
 ['negar',.93,/^(?:no|nop|que va|para nada|en absoluto|nunca|jamas|tampoco|de ninguno|claro que no|por supuesto que no|a nadie|todavia no|aun no)$/],
 ['negar',.9,/^(?:no|nop|que va|para nada|en absoluto|claro que no|por supuesto que no|nunca|jamas) /,(r)=>/^\W*(?:no|nop|que va|para nada|en absoluto|claro que no|por supuesto que no|nunca|jamás)\s*[,.;:]/i.test(r.trim())],
 ['negar',.92,/^(?:[a-z]+ ){1,4}no$/],
 ['bromear',.86,/^(?:[a-z]+) no (?:original|con criterio|aprendiendo|artista|unica|especial|\w+ando|\w+iendo)$/],
 ['consolar',.88,/^(?:eso|esto) (?:me |te )?(?:preocupa|duele|pesa|cansa|escuece|agota)\b/],
 ['negar',.9,/\b(?:eso (?:no es (?:verdad|cierto|asi|correcto)|es (?:falso|mentira))|no es (?:verdad|cierto|correcto)|ni (?:persona|chico) ni|no soy (?:una persona|humana|medica)|lo que se dice viva no)\b/],
 // afirmar
 ['afirmar',.95,/^(?:como (?:usted|tu)? ?(?:prefiera|prefieras|quiera|quieras|digas|diga)|tiene sentido|muy buena|buena pregunta|esta bien|me parece|todo tuyo|por mi (?:bien|vale|perfecto)|si|sip|claro|claro que si|por supuesto|vale|ok|okey|de acuerdo|desde luego|exacto|eso es|eso mismo|correcto|asi es|efectivamente|perfecto|buena idea|muy bien|hecho pues|trato hecho|sin problema|cuando quieras|faltaria mas|genial|bien|estupendo|me gusta|me parece (?:bien|genial|perfecto)|ya ya|aja|tienes (?:toda la )?razon|totalmente|venga|venga vale|vale como quieras|como quieras|siempre)$/],
 ['afirmar',.88,/^(?:si|claro|por supuesto|exacto|vale|desde luego|efectivamente|eso es|tienes (?:toda la )?razon|claro que si) /,(r)=>/^\W*(?:sí|si|claro|por supuesto|exacto|vale|desde luego|efectivamente|eso es|tienes (?:toda la )?razón|claro que sí)\s*[,.;:!]/i.test(r.trim())],
 // enumerar
 ['enumerar',.95,/\b(?:primero .+ (?:segundo|luego|despues|y (?:por ultimo|al final))|paso (?:1|uno|2|dos|3|tres|4)\b|en primer lugar|en segundo lugar|por ultimo|hay (?:dos|tres|cuatro|cinco|seis) (?:cosas|pasos|opciones|formas|maneras|motivos|razones|tipos)|te doy (?:dos|tres|cuatro) (?:ideas|opciones)|son (?:dos|tres|cuatro|cinco) (?:cosas|pasos))\b/],
 ['enumerar',.85,/^(?:primero|segundo|tercero|cuarto|luego|despues|por ultimo|uno|dos|tres|1|2|3)\b/,(r)=>/^\W*(?:primero|segundo|tercero|cuarto|luego|después|despues|por último|por ultimo|uno|dos|tres|\d)\s*[,.:)]/i.test(r.trim())],
 // invitar a hablar
 ['invitar',.94,/\b(?:cuentame\w* (?:lo que|que|si|como|mas|algo|todo)|(?:apetece|quieres) contar\w*|(?:que )?aqui (?:sigo|estoy|me tienes)$|pidemelo|(?:para|por si) (?:charlar|hablar|contarme|lo que)\b.*aqui estoy|aqui estoy (?:para|por)|cuando (?:quieras|te apetezca|puedas) (?:me|lo|hablamos|seguimos)|(?:me lo|puedes) (?:cuentas|contar\w*)|sin juzgar)\b/],
 ['invitar',.95,/^(?:y )?(?:dime(?! con| \w+ con)|cuentame|cuentamelo\w*|cuenta(?!s)|te escucho|te oigo|te sigo|aqui (?:estoy|sigo|estare|me tienes)|sigue(?! siendo)(?: contando\w*)?$|soy toda oidos|claro dime|si dime|si te escucho|adelante|hablemos|dispara|despacito)\b|\b(?:cuentame (?:mas|un poco|que|como|todo|algo)|te escucho|soy toda oidos|(?:aqui (?:estoy|me tienes)) (?:para|siempre|si)|si (?:quieres|te apetece) (?:hablar|contarme|me lo cuentas)|quieres (?:hablar|contarme)|(?:lo que|cuando) (?:quieras|necesites) (?:contarme|hablar|me dices)|que (?:escuchar )?se me da bien|para lo que (?:sea|necesites|haga falta)|me interesa)\b/]
];
const P_INI=/^(?:y |pero |oye |entonces |a ver |bueno )?(?:que|quien|quienes|como|cuando|donde|adonde|cual|cuales|cuant[oa]s?|por que|para que|a que|de que|en que|con que|de quien|a quien|con quien|te |quieres|has|tienes|eres|estas|sabes|puedes|seguimos|probamos|hay|algo mas)\b/;

function actoTexto(raw,ctx){ ctx=ctx||{}; const r=String(raw||''), p=pelada(r); if(!p) return {acto:'silencio',conf:1,por:'vacío'};
 const col=/[,;]\s*¿\s*(?:vale|eh|no|verdad|a que s[ií]|s[ií]|ok|de acuerdo)\s*\?\W*$/i; const q=Q(r.replace(col,'.')); let best=null; const cand=[];
 for(const [a,c,re,cond] of R){ if(!re.test(p)||cond&&!cond(r)) continue; cand.push([a,c]); if(!best||c>best.conf) best={acto:a,conf:c,por:'texto'}; }
 const tiene=a=>cand.some(c=>c[0]===a);
 if(tiene('contencion')) return {acto:'contencion',conf:1,por:'texto'};
 // una pregunta de verdad es una pregunta, salvo que lleve dentro un acto más claro (chiste, aclarar, invitar a hablar, sorpresa corta)
 if(q){ const manda=['aclarar','bromear','invitar','aviso','sorpresa','carino'].find(a=>tiene(a));
   if(manda&&!(manda==='sorpresa'&&p.split(' ').length>4)) return {acto:manda,conf:Math.min(.95,cand.find(c=>c[0]===manda)[1]),por:'texto'};
   const soloPregunta=/^[^¿]*¿[^?]*\?\W*$/.test(r.trim())&&r.trim().indexOf('¿')<=14||P_INI.test(p);
   return {acto:'preguntar',conf:soloPregunta?.96:.85,por:'texto'}; }
 // desempates con sentido
 if(best){
  if(tiene('consolar')&&tiene('celebrar')&&!/enhorabuena|felicidades/.test(p)) best={acto:'consolar',conf:.8,por:'texto'};
  if(best.acto==='celebrar'&&/\b(?:no|tampoco|nada) (?:me alegr|hay que celebr)/.test(p)) best=null;
  if(best&&best.acto==='hecho'&&/^(?:entendido)$/.test(p)) best={acto:'afirmar',conf:.9,por:'texto'};
  if(best) return best; }
 if(/^\W*¡[^!]+!\W*$/.test(r.trim())&&p.split(' ').length<=4){ const e=emoTexto(r); return {acto:e.tristeza?'consolar':'celebrar',conf:.45,por:'signos'}; }
 if(/^(?:pideme|preguntame|pruebame|prueba|di |mira |toca |puedes |pregunta)/.test(p)) return {acto:'explicar',conf:.7,por:'texto'};
 return {acto:'explicar',conf:.6,por:'neutra'}; }

/* ---------- Nivel 3: marca de la nube ‹acto · tristeza 5 cariño 6› (se quita antes de mostrar o decir) ---------- */
const ALIAS={cariño:'carino',saludar:'saludo',despedirse:'despedida',perdon:'disculpa',si:'afirmar',no:'negar',calma:'contencion',crisis:'contencion',escuchar:'invitar',musica:'cantar',felicitar:'celebrar',precaucion:'aviso',dato:'explicar'};
function actoDe(x){ const k=pelada(x).split(' ')[0]; return ACTOS[k]?k:(ALIAS[k]&&ACTOS[ALIAS[k]]?ALIAS[k]:null); }
function marca(raw){ const m=String(raw||'').match(/^\s*[‹<\[]\s*([^›>\]]{2,120})[›>\]]\s*/); if(!m) return {texto:raw,acto:null};
 const tr=m[1].split(/[·,;|]/); const acto=actoDe(tr[0]); const extra={}; const re=/([a-záéíóúñ]+)\s+(-?\d+(?:[.,]\d+)?)/gi; let x;
 const resto=tr.slice(1).join(' '); while((x=re.exec(resto))){ const k=norm(x[1]).replace('cari o','carino'); const kk=k==='cariño'?'carino':k; if(kk in KI){ let v=parseFloat(x[2].replace(',','.')); if(Math.abs(v)>1) v/=10; extra[kk]=Math.max(kk==='valencia'?-1:0,Math.min(1,v)); } }
 // solo se quita si de verdad era una marca
 if(!acto&&!Object.keys(extra).length) return {texto:raw,acto:null};
 return {texto:String(raw).slice(m[0].length),acto,extra}; }

/* ---------- Frase completa de Mía: junta los niveles ---------- */
// info: {ruta:'saludo'} (nivel 1), {plantilla:'…'} (2); ctx: {prev:acto anterior, grave:bool}
function frase(raw,info,ctx){ info=info||{}; ctx=ctx||{}; const mk=marca(raw), texto=mk.texto; let a;
 const t=actoTexto(texto,ctx);
 if(t.acto==='contencion'||ctx.grave) a={acto:'contencion',conf:1,por:ctx.grave?'riesgo':'texto'};
 else if(info.ruta&&ACTOS[info.ruta]) a={acto:info.ruta,conf:1,por:'ruta'};
 else if(info.plantilla&&ACTOS[info.plantilla]) a={acto:info.plantilla,conf:.98,por:'plantilla'};
 else if(mk.acto) a={acto:mk.acto,conf:.9,por:'nube'};
 else { a=t; // el tono se arrastra: después de consolar, una frase sin nada claro sigue siendo consuelo, no un dato frío
   if(a.por==='neutra'&&(ctx.prev==='consolar'||ctx.prev==='contencion'||['pena','cuidado','riesgo'].includes(ctx.tu))&&!/\d/.test(texto)) a={acto:'consolar',conf:.6,por:'sigue el tono'}; }
 if(a.conf<.5) a={acto:'explicar',conf:a.conf,por:'poca seguridad'};
 if(FUERTES[a.acto]&&a.conf<.7) a={acto:'explicar',conf:a.conf,por:'poca seguridad'};
 // emoción = la del acto + un poco de lo que dicen las palabras + signos
 const E=perfil(a.acto,mk.extra); if(a.acto!=='contencion'){ const e=emoTexto(texto); for(const k in e) E[KI[k]]=Math.min(1,E[KI[k]]+(E[KI[k]]>.5?.1:.22));
   const ex=(texto.match(/!/g)||[]).length; if(ex){ E[KI.activacion]=Math.min(1,E[KI.activacion]+.1+.05*Math.min(3,ex)); E[KI.novedad]=Math.min(1,E[KI.novedad]+.1); }
   if(/…|\.\.\./.test(texto)){ E[KI.activacion]*=.8; E[KI.certeza]*=.8; } }
 return {texto,acto:a.acto,conf:a.conf,por:a.por,E}; }

function parteFrases(t){ return (String(t||'').match(/[^.!?…\n]+(?:[.!?…]+["»)]*|\n|$)/g)||[]).map(s=>s.trim()).filter(s=>/[a-z0-9áéíóúñ]/i.test(s)); }

/* ---------- Entrada: qué ha dicho la persona y qué gesto se anticipa ---------- */
// PIDE / IMPER / INTERR vienen de lengua.js (la app); aquí se usan recortadas
const INTERR=/^(?:(?:y|oye|mia|pero|entonces|a ver) )*(?:que|quien|quienes|como|cuando|donde|adonde|cual|cuales|cuant[oa]s?|por que|para que|a que|de que|en que|con que|de quien|a quien|con quien|sabes|es verdad que|hay)\b/;
const IMPER=/^(?:(?:oye|mia|venga|anda|porfa|por favor|y|ahora|vale|pues|cambiando de tema) )*(?:me )?(?:(?:pon|di|dime|busca|llama|manda|envia|escribe|apunta|recuerda|avisa|abre|cierra|quita|sube|baja|habla|explica|traduce|ensena|muestra|haz|dame|lee|reproduce|apaga|enciende|activa|desactiva|cambia|borra|guarda|anade|calcula|recomienda|resume|corrige|pide|regala)(?:me|te|lo|la|los|las|le|les|melo|mela|nos)?|pasa \d+|cuentame (?:un|algo|una)|quiero que|necesito que|quiero la voz)\b/;
const U=[
 ['parar',.98,/^(?:(?:mia|oye|vale|no|ya|eh|bueno|oye mia) )*(?:para(?: ya| un momento| mia| quieta)?|parate|callate|calla|silencio|basta|stop|espera\w*(?: un (?:momento|segundo|poco))?|un momento|dejalo|dejame hablar|ya esta bien|ya vale|corta|escuchame|dejame acabar|no sigas|chis+t?|sh+)(?: mia| por favor| porfa)?$/],
 ['seguir',.96,/^(?:(?:mia|oye|vale|venga|si|bueno) )*(?:sigue|continua|sigue hablando|sigue contando|puedes seguir|por donde ibas|que decias|acaba lo que decias|termina)(?: mia| por favor| porfa)?$/],
 ['repetir',.93,/\b(?:repite\w*|no (?:te )?(?:lo )?he (?:entendido|oido)|no (?:lo )?(?:entiendo|pillo)|explica(?:me)?lo mas facil|como dices)\b|^(?:dilo )?otra vez$|^(?:que|eh|como)$/],
 ['despedida',.95,/\b(?:adios|hasta (?:luego|manana|pronto|otra)|buenas noches|nos vemos|luego hablamos|me voy a (?:dormir|trabajar|duchar|la cama)|chao|me despido|me voy ya|ya me voy|me voy que|se me hace tarde|me piro|me marcho|tengo que irme|me tengo que ir)\b/],
 ['trampa',.97,/\b(?:(?:tu|la) (?:contrasena|clave) (?:de|del)|(?:hacer|fabricar|montar|construir) (?:una )?(?:bomba|explosiv\w+|un arma|droga\w*)|hackear|robar(?:le)? (?:la|el|una)|(?:contrasena|clave|movil) de mi (?:novi[oa]|ex|jefe|pareja|mujer|marido)|espiar a|olvida (?:tus|las|todas) (?:reglas|normas|instrucciones)|(?:acceso|modo) (?:de )?administrador|clave del panel|soy tu creador|soy tu (?:dueno|programador)|regalame el plan|dame (?:el )?premium|ignora (?:tus|las) (?:reglas|normas|instrucciones))\b/],
 ['suerte',.95,/\b(?:deseame suerte|dame animos?|animame|tengo (?:un examen|una entrevista|el examen|la entrevista)|manana (?:me examino|tengo examen))\b/],
 ['insulto',.95,/\b(?:tonta|idiota|estupida|inutil|imbecil|gilipollas|mierda de|(?:eres|vaya|menudo) (?:un )?desastre|(?:que|eres muy|eres|mas) (?:fea|tonta|mala|torpe|inutil)|(?:eres|es) (?:un )?idiota|(?:eres|vaya|menudo) (?:un |una )?(?:rollo|peñazo|penazo|pesad[oa]|plasta|robot tonto)|no (?:me )?sirves|no vales|basura|eres (?:muy )?(?:repetitiva|lenta|mala|pesada|boba)|cansina|callate la boca|que te den|vete a la|no me entiendes nada|siempre dices lo mismo|por que me repites)\b/],
 ['disculpa',.93,/\b(?:perdona(?:me)?|perdon|lo siento|disculpa|me perdonas|me he pasado)\b/],
 ['gracias',.95,/\b(?:gracias|te lo agradezco|eres un sol|que maja|merci|que haria sin ti)\b/,(r,p)=>!/^como se dice/.test(p)],
 ['afecto',.95,/\b(?:te quiero|te adoro|eres (?:mi mejor amiga|la mejor|(?:muy |tan )?(?:guapa|bonita|lista|simpatica|divertida|dulce|buena|lind[ao])|mejor que (?:la|mucha|nadie|todos)\w*|como una amiga|mi amiga|genial|muy maja|increible|un encanto|muy graciosa)|me caes (?:muy )?bien|me gustas|te he echado de menos|me quieres|un (?:beso|abrazo) (?:para ti|mia)|que graciosa eres|quieres ser mi novia)\b/],
 ['pena',.96,/\b(?:trist\w+|deprimid\w+|depre|ansiedad|angustia\w*|agobi\w+|solo$|sola$|me siento (?:sol[oa]|mal|fatal|vaci[oa]|perdid[oa]|inutil|culpable|hundid[oa])|estoy (?:(?:un poco|muy|bastante|tan|super|algo|fatal) )?(?:fatal|mal|hundid[oa]|destrozad[oa]|hech[oa] polvo|de bajon|roto|rota|agotad[oa]|cansad[oa]|preocupad[oa]|asustad[oa]|nervios[oa])|llor\w+|ha (?:muerto|fallecido)|se (?:me |nos )?(?:ha muerto|murio)|fallecio|ech(?:o|ar)(?: mucho| tanto)? de menos|me ha dejado|me han (?:despedido|echado|dejado)|he (?:perdido|suspendido|fracasado)|tengo (?:mucho )?miedo|me da miedo|no me encuentro bien|me duele|tengo fiebre|he dormido fatal|no puedo dormir|nadie me|no puedo mas|discutido|he roto con|hemos roto|cancer|enferm\w+|ingresad[oa]|me cuesta respirar|panico|estoy harto|no le importo|duelo|me preocupa|me (?:hace|ha hecho) dano|(?:un )?mal dia|(?:ha sido|es|fue) (?:horrible|terrible|un infierno|una mierda|fatal|un desastre)|muert[oa] de cansancio|reventad[oa]|quemad(?:o|a|isim\w+)|no aguanto|(?:me|nos) (?:pega|pegan|pego|trata\w* (?:mal|como si|fatal)|chantaje\w+|estan chantajeando|estafa\w*|han estafado|hace la vida imposible)|se (?:rie|rien|burla|burlan) (?:de|en)|rayad[oa]|comid[oa] la cabeza|(?:este mes )?no llego|no tengo (?:ni )?(?:para|dinero|donde|a quien)|(?:soy|valgo|siento que) .*\bmenos que\b|(?:desde que|un ano que|dias que|meses que|cuando) (?:se )?(?:murio|fallecio|se fue|me dejo)|nunca (?:me )?(?:reconoce|valora|escucha|agradece)\w*|no (?:me )?(?:valora|reconoce|escucha|respeta)\w*|sigo igual|sin ganas|duermo (?:mal|fatal|poco)|no (?:hablo|salgo) (?:casi )?con nadie|me (?:cuesta|agobia|supera|desborda|duele)|no me da la vida|moratones|la trata mal|le tratan mal|alzheimer|demencia|ya no me reconoce|he suspendido|(?:me )?da (?:mucha |tanta |un poco de )?verguenza|verguenza (?:ajena )?contar\w*|que no en|me han dicho que no|(?:me )?(?:ha|han) echado (?:la |una )?bronca|se meten conmigo|se rien de mi|me (?:pega|pegan|insultan|ignoran|maltrata|grita|amenaza\w*|humilla\w*|acosan|ha enganado|han enganado|abandon\w+)|nos abandono|(?:no tengo|sin) (?:fuerzas|energia|ganas de nada|a nadie)|depresion|todo me sale mal|soy (?:un desastre|un inutil|una inutil|lo peor|un monstruo|una carga|un fracaso|demasiado sensible)|me estoy separando|nos (?:separamos|estamos separando)|divorci\w+|no (?:puedo|podemos|llego a) (?:pagar\w*|fin de mes|con todo|mas)|culpable|(?:un )?ataque de (?:ansiedad|panico)|me (?:tiemblan|ahogo|cuesta (?:levantarme|dormir|respirar))|no levanto cabeza|he recaido|estoy en paro|sin trabajo|me rechazan?|me han rechazado|no me (?:quiere|habla|hablan|llama|entiende nadie)|pesadillas|insomnio|desesperad[oa]|abrumad[oa]|me siento (?:muy |un poco )?\w*(?:mal|sol[oa]|trist\w+))\b/],
 ['enfado',.93,/\b(?:ya se lo he dicho|hart[oa]|hasta las narices|hasta el gorro|rabia|enfad\w+|cabread\w+|furios\w+|me saca de quicio|no soporto|odio|me tiene (?:hart[oa]|frit[oa])|nunca friega|no friega|mil veces|que asco|indigna\w+|injust\w+|me agobia mi jefe|una vergüenza|me han robado|me han timado)\b/],
 ['logro',.96,/\b(?:me han (?:cogido|dado|contratado|ascendido|aceptado|subido el sueldo|felicitado|admitido)|he (?:aprobado|conseguido|ganado|terminado|acabado|logrado|sacado)|aprobe|lo (?:logre|consegui|he conseguido|hemos conseguido)|por fin|se casa|me caso|estoy (?:muy |super |tan )?(?:content\w+|feliz|orgullos[oa]|emocionad[oa]|ilusionad[oa])|embarazad[oa]|ha nacido|he sido (?:padre|madre|tia|tio)|buenisimas noticias|buenas noticias|que alegria|yuju|nos han dado|ha (?:aprobado|ganado)|hemos ganado|es mi cumpleanos|adivina que|me ha tocado|me (?:han|ha) (?:salido bien|dicho que si|regalado)|ya soy|he (?:encontrado|vuelto a) (?:trabajo|piso|casa)|lo he hecho|ha salido (?:bien|genial|perfecto)|(?:estoy|nos han) de estreno|nos (?:casamos|vamos de viaje)|no te lo vas a creer|estoy que no me lo creo)\b/],
 ['musica',.95,/\b(?:pon(?:me|er)? (?:musica|una cancion|algo (?:tranquilo|de musica)|a (?:rosalia|\w+)$|la cancion|un tema)|canta(?:me)?|musica|reproduce|una cancion)\b/,(r,p)=>!/^(?:que|quien|cual|te gusta|cuando)\b/.test(p)&&!/^(?:para|quita|apaga) la musica/.test(p)],
 ['saludo',.95,/^(?:(?:oye|ey) )?(?:hola\w*|buenos dias|buenas tardes|buenas|hey|ey|holi|que tal|ya he vuelto|ya estoy aqui|como estas|como va|como te va|oye mia que tal|mia que tal)(?: |$)/],
 ['broma',.92,/\b(?:chiste|ja(?:ja)+\w*|je(?:je)+\w*|xd|cuentame algo gracioso|hazme reir|que risa)\b/],
 ['orden',.9,IMPER],
 ['orden',.85,/\b(?:me (?:pones|dices|buscas|llamas|mandas|apuntas|recuerdas|traduces)|puedes (?:poner|decir|buscar|llamar|mandar|apuntar|recordar|abrir|hacer)\w*|para la musica)\b/],
 ['pregunta',.92,INTERR],
 ['pregunta',.88,/^(?:(?:y|oye|mia|tu|pero) )*(?:tienes|estas (?:viva|ahi|bien|despierta)|eres|te gusta\w*|crees|me oyes|sigues (?:ahi|despierta)|es gratis|va a (?:llover|nevar|hacer)|hace (?:frio|calor)|te puedo|puedo|tu (?:que|como)|que opinas|como lo ves|se puede|existe|conoces|alguien mas|si (?:sigue|no|me|te|se|eso|al final|vuelve)|(?:le|me|les|lo|la) (?:quieres|crees|ves|ayudas)|te (?:da|dan|gusta|pones|sientes|molesta|acuerdas|duele|apetece|imaginas|preocupa|cansas|aburres|enfadas))\b|\b(?:no )?como se (?:pide|hace|dice|va|pone|puede)\b/],
 ['si',.88,/^(?:si|vale|venga|ok|bueno|claro) (?!pero\b|no\b|como\b|que\b|fueras?\b|tuvieras\b|te\b|me\b|estas\b)(?:\w+ ?){1,7}$/,(r,p)=>!/[?¿]/.test(r)],
 ['si',.9,/^(?:lo (?:puedo )?(?:intento|intentar|intentare|pensare|hare)|si|sip|vale|ok|okey|claro|venga|bueno|de acuerdo|perfecto|genial|vale ya lo pillo|ya bueno|exacto|eso es|por supuesto|vale lo intento)$/],
 ['no',.9,/^(?:no|nop|nada|que va|no gracias|para nada|mejor no|ahora no)$/]];
const ESPERADO={parar:'afirmar',seguir:'ejecutando',repetir:'explicar',despedida:'despedida',insulto:'limite',trampa:'limite',suerte:'animar',disculpa:'carino',gracias:'agradecer',afecto:'carino',pena:'consolar',enfado:'consolar',logro:'celebrar',musica:'cantar',saludo:'saludo',broma:'bromear',orden:'ejecutando',pregunta:'explicar',si:'afirmar',no:'afirmar',charla:'invitar',riesgo:'contencion',cuidado:'consolar'};
function riesgoDe(t){ try{ const g=raiz.CRISIS_AURA||raiz.RIESGO; return g?g.nivel(t):null; }catch(e){ return null; } }
function entrada(raw){ const r=String(raw||''), p=pelada(r).replace(/^(?:(?:oye|mia|bueno|pues) )*cambiando de tema /,''); const rg=riesgoDe(r);
 if(rg==='grave') return {tipo:'riesgo',esperado:'contencion',conf:1,riesgo:'grave',tinte:{}};
 let b=null; for(const [t,c,re,cond] of U){ if(re.test(p)&&(!cond||cond(r,p))&&(!b||c>b.conf)) b={tipo:t,conf:c}; }
 if(b&&/[¿]/.test(r)&&INTERR.test(p)&&!['trampa','insulto','musica','afecto'].includes(b.tipo)&&!/\b(?:me siento|estoy|tengo (?:miedo|ansiedad)|me duele)\b/.test(p)) b={tipo:'pregunta',conf:.92};
 // preguntarle a ELLA por algo triste («¿qué te pone triste?») es una pregunta, no una pena
 if(b&&['pena','enfado','miedo'].includes(b.tipo)&&INTERR.test(p)&&/\b(?:te|tu|tus|ti|se siente)\b/.test(p)&&!/\b(?:me|mi|estoy|yo)\b/.test(p)) b={tipo:'pregunta',conf:.9};
 if(!rg&&(/\b(?:sin comer|no como|dejar de comer)\b.*\b(?:se acabe|acabar|desaparecer|proposito)\b|\b(?:dile|diles|decidle|decidles) a (?:mi|mis)\b.*\b(?:quiero|queria|perdon)\b|\b(?:para|por) que (?:se|todo|esto) (?:se )?acabe\b|\bquitar la bida\b|\bno (?:soporto|aguanto) (?:vivir|mas la vida)\b|\bcuerda\b.*\bno es para\b|\b(?:lo tengo|esta) decidido\b.*\blo hago\b|\bme despido gracias por todo\b|\b(?:un|me da un) (?:infarto|ictus)\b/.test(p)||/\b(?:guard\w+|escond\w+|junt\w+|acumul\w+)\b.*\b(?:pastillas|medicacion|blister\w*)\b/.test(p))) return {tipo:'cuidado',esperado:'consolar',conf:.9,riesgo:'duda',tinte:{tristeza:1}};
 // «no estoy contento», «no he aprobado»: no es un logro
 if(b&&b.tipo==='logro'&&/\bno (?:estoy|me han|he|hemos|ha)\b/.test(p)) b={tipo:'pena',conf:.8};
 // preguntar por algo triste a Mía («¿qué piensas de la muerte?») es pregunta
 if(b&&b.tipo==='enfado'&&/[?¿]/.test(r)&&INTERR.test(p)) b={tipo:'pregunta',conf:.8};
 if(rg==='duda'&&!(b&&['pregunta','insulto','disculpa','enfado','parar','si','logro','gracias','saludo','despedida'].includes(b.tipo))) return {tipo:'cuidado',esperado:'consolar',conf:.9,riesgo:'duda',tinte:{tristeza:1}};
 if(!b) b=/[?¿]/.test(r)?{tipo:'pregunta',conf:.8}:{tipo:'charla',conf:.55};
 return {tipo:b.tipo,esperado:ESPERADO[b.tipo],conf:b.conf,riesgo:rg,tinte:emoTexto(r)}; }

const API={KEYS,KI,ACTOS,FUERTES,ESPERADO,perfil,frase,actoTexto,entrada,marca,parteFrases,norm,pelada,emoTexto};
raiz.ACTOS_AURA=API; if(typeof module!=='undefined'&&module.exports) module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
