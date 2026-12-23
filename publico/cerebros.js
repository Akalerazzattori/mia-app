/* M.I.A. · CÓMO EXPLICA MÍA SUS CEREBROS (v219, 23/12/2026, pedido por Marc tras una charla en la que Mía soltaba «tengo tres capas…» mezclado).
   Lo que Mía sabe CONTESTAR sobre sus cerebros, corto y en tres niveles, y las preguntas de seguimiento (¿qué es Pony? ¿qué es una API?
   ¿qué es conectar un cerebro externo? ¿por qué uno es más potente?…) sin soltar un chorro.
   - Los tres niveles: 1) Pony (dentro del aparato, gratis) · 2) cerebro más potente (servidor externo, plan gratis, premium más adelante)
     · 3) cerebros externos de la persona (conecta su API a cualquiera). «El cerebro de Mía» es el conjunto de los tres, no solo el 2.
   - CEREBROS.responde(texto, datos) → {r, k} o null. `texto` ya viene sin tildes y en minúsculas (se normaliza otra vez por si acaso).
     `datos` = { lg, quien (quién contestó lo último), propio (frase del cerebro propio, Qwen), plan (frase del nivel 2 con el cupo real) }.
   - Solo texto escrito por Claude para la app: NO es material para entrenar a los modelos de charla (Gemma/Qwen). */
(function () {
'use strict';
function N(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,;:«»"()]/g, ' ').replace(/\s+/g, ' ').trim(); }
var ULT = { tema: '', ts: 0, oferta: false };   // de qué se estaba hablando (para «¿y la 2?», «sí, guíame»)
var VENTANA = 240000;   // 4 minutos: pasado ese rato, «la 2» ya no se entiende como «el nivel 2»
function reciente() { return ULT.tema && Date.now() - ULT.ts < VENTANA; }
function marca(tema, oferta, r) { ULT = { tema: tema, ts: Date.now(), oferta: !!oferta, last: String(r || '') }; }
// «sí» / «guíame» solo valen si lo último que dijo Mía sigue siendo su oferta (si no, el «sí» es de otra cosa)
function ofertaViva(d) { return ULT.oferta && (!d || d.ultima === undefined || (ULT.last && String(d.ultima).indexOf(ULT.last.slice(-30)) >= 0)); }
function T(d, es, ca, en) { return d && d.lg === 'ca' ? ca : d && d.lg === 'en' ? en : es; }

// ---- las explicaciones (cortas) ----
function niveles(d) {
  var c = d && d.quien ? T(d, 'Lo último me lo contestó: ' + d.quien + '.\n', 'L\'última resposta me la va donar: ' + d.quien + '.\n', 'My last answer came from: ' + d.quien + '.\n') : '';
  return c + T(d,
    'Mi cerebro es el conjunto de tres niveles:\n1) Pony: funciono dentro de tu aparato, gratis y sin gastar nada de nadie.\n2) Cerebro más potente: me conecto a un servidor externo. Tienes un plan gratis y más adelante podrás mejorarlo con premium.\n3) Tus cerebros externos: puedes conectar tu API a cualquiera de ellos.\n¿Quieres que te dé más información o te guíe con alguno de los tres?',
    'El meu cervell és el conjunt de tres nivells:\n1) Pony: funciono dins del teu aparell, gratis i sense gastar res de ningú.\n2) Cervell més potent: em connecto a un servidor extern. Tens un pla gratuït i més endavant podràs millorar-lo amb premium.\n3) Els teus cervells externs: pots connectar la teva API a qualsevol d\'ells.\nVols que et doni més informació o et guiï amb algun dels tres?',
    'My brain is the sum of three levels:\n1) Pony: I run inside your device, free, spending nothing from anyone.\n2) A more powerful brain: I connect to an external server. There is a free plan and later you will be able to upgrade it with premium.\n3) Your own external brains: you can plug your API into any of them.\nWant more information, or shall I guide you through one of the three?');
}
function nivel(n, d) {
  if (n === 1) return T(d,
    'Pony soy yo dentro de tu aparato: contesto la hora, cuentas, recordatorios, tu memoria y charla sencilla. No envío nada fuera, es gratis y funciona aunque no haya internet. Cuando va con Qwen, mi cerebro pequeño propio entrenado por M.I.A., se llama Pony; sin él, Mini Pony (mis reglas). Ordenador y Android llevan Qwen; el iPhone, de momento no.',
    'Pony sóc jo dins del teu aparell: contesto l\'hora, comptes, recordatoris, la teva memòria i xerrada senzilla. No envio res enfora, és gratis i funciona sense internet. Va amb un cervell petit propi, entrenat per M.I.A. (Qwen), quan el teu aparell el pot portar.',
    'Pony is me inside your device: I answer the time, sums, reminders, your memory and simple chat. Nothing leaves your device, it is free and works without internet. It uses a small brain of its own, trained by M.I.A. (Qwen), when your device can carry it.');
  if (n === 2) return T(d,
    'Es un cerebro más grande que vive en un servidor externo (el de M.I.A., en la nube). Entiende mejor, razona más y sabe más cosas. ' + (d && d.plan ? d.plan + ' ' : 'Tiene un plan gratis. ') + 'Más adelante habrá premium para tener más. Ojo: al usarlo, tu pregunta sale de tu aparato.',
    'És un cervell més gran que viu en un servidor extern (el de M.I.A., al núvol). Entén millor i sap més coses. ' + (d && d.plan ? d.plan + ' ' : 'Té un pla gratuït. ') + 'Més endavant hi haurà premium. Compte: en usar-lo, la teva pregunta surt del teu aparell.',
    'It is a bigger brain that lives on an external server (M.I.A.\'s, in the cloud). It understands better, reasons more and knows more. ' + (d && d.plan ? d.plan + ' ' : 'It has a free plan. ') + 'Premium will come later. Note: when it answers, your question leaves your device.');
  return T(d,
    'Son cerebros de otras empresas (Gemini, Groq, OpenRouter…) que conectas tú con tu propia cuenta: pegas tu clave (API) en Ajustes ▸ Cerebros y energía y yo les paso las preguntas. Así aguanto mucho más. Tu pregunta va a esa empresa.',
    'Són cervells d\'altres empreses (Gemini, Groq, OpenRouter…) que connectes tu amb el teu propi compte: enganxes la teva clau (API) a Ajustos ▸ Cervells i energia i jo els passo les preguntes. La teva pregunta va a aquella empresa.',
    'These are brains from other companies (Gemini, Groq, OpenRouter…) that you connect with your own account: you paste your key (API) in Settings ▸ Brains and energy and I pass them the questions. Your question goes to that company.');
}
function api(d) { return T(d,
  'Una API es una puerta por la que un programa habla con otro. La «clave de API» es tu llave personal para entrar por esa puerta: la pides gratis en la web de Gemini, Groq u OpenRouter, la pegas aquí y yo puedo usar tu cuenta de ese cerebro. Se guarda cifrada y es tuya.',
  'Una API és una porta per la qual un programa parla amb un altre. La «clau d\'API» és la teva clau personal per entrar-hi: la demanes gratis a la web de Gemini, Groq o OpenRouter, l\'enganxes aquí i puc fer servir el teu compte. Es guarda xifrada i és teva.',
  'An API is a door a program uses to talk to another one. The «API key» is your personal key for that door: you get it free on the Gemini, Groq or OpenRouter website, paste it here and I can use your account on that brain. It is stored encrypted and it is yours.'); }
function conectar(d) { return T(d,
  'Conectar un cerebro externo es darme la llave de tu cuenta en otro servicio para que yo le pase las preguntas difíciles. Pasos: 1) en Ajustes ▸ Cerebros y energía eliges el cerebro (Gemini, Groq, OpenRouter; Pollinations no pide cuenta), 2) pegas tu clave de API, 3) tocas «Probar todos». Si quieres, te guío paso a paso.',
  'Connectar un cervell extern és donar-me la clau del teu compte en un altre servei perquè li passi les preguntes difícils. Passos: 1) a Ajustos ▸ Cervells i energia tries el cervell (Gemini, Groq, OpenRouter; Pollinations no demana compte), 2) enganxes la clau d\'API, 3) prems «Provar tots». Si vols, et guio pas a pas.',
  'Connecting an external brain means giving me the key to your account on another service so I can pass it the hard questions. Steps: 1) in Settings ▸ Brains and energy pick the brain (Gemini, Groq, OpenRouter; Pollinations needs no account), 2) paste your API key, 3) tap «Test all». I can guide you step by step if you like.'); }
function potente(d) { return T(d,
  'Un cerebro es más potente cuanto más grande es: tiene más «neuronas» y se ha entrenado con más cosas. Pony es pequeño para caber en tu aparato; los de servidor son enormes y viven en ordenadores potentes. Por eso entienden mejor, razonan y escriben textos largos. A cambio necesitan internet y tu pregunta sale de tu aparato; Pony no.',
  'Un cervell és més potent com més gran és: té més «neurones» i s\'ha entrenat amb més coses. Pony és petit per cabre al teu aparell; els de servidor són enormes. Per això entenen millor i raonen més. A canvi necessiten internet i la teva pregunta surt del teu aparell; Pony no.',
  'A brain is more powerful the bigger it is: more «neurons» and more training. Pony is small so it fits on your device; server brains are huge and run on powerful computers. So they understand better and reason more. In exchange they need internet and your question leaves your device; Pony does not.'); }
function guiaUno(n, d) {   // «guíame con el 3»
  if (n === 1) return T(d, 'El 1 no necesita nada: ya está puesto, dentro de tu aparato. Si quieres que se quede solo con él y no salga nada, enciende el candado 🔒 de modo privado (Ajustes ▸ Memoria y datos).', 'L\'1 no necessita res: ja està posat. Si vols que no surti res, encén el cadenat 🔒 de mode privat (Ajustos ▸ Memòria i dades).', 'Level 1 needs nothing: it is already on, inside your device. To keep everything here, switch on the 🔒 private mode (Settings ▸ Memory and data).');
  if (n === 2) return T(d, 'El 2 también va solo: si el modo privado está apagado y hay internet, lo uso cuando hace falta. Para tener más respuestas del plan gratis, mira la barra ⚡ de arriba: es lo que te queda hoy.', 'El 2 també va sol: si el mode privat és apagat i hi ha internet, el faig servir quan cal. La barra ⚡ de dalt mostra el que et queda avui.', 'Level 2 works by itself: if private mode is off and there is internet, I use it when needed. The ⚡ bar at the top shows what you have left today.');
  return pasos(d);
}
function pasos(d) { return T(d,
  'Vamos paso a paso: 1) abre Ajustes ⚙ (arriba a la derecha) ▸ Cerebros y energía. 2) Elige un cerebro: Gemini (clave gratis en aistudio.google.com), Groq (console.groq.com) u OpenRouter (openrouter.ai). 3) Crea tu clave de API en su web y pégala en el hueco. 4) Toca «Probar todos». Si algo no sale, dime en qué paso estás.',
  'Anem pas a pas: 1) obre Ajustos ⚙ (a dalt a la dreta) ▸ Cervells i energia. 2) Tria un cervell: Gemini (clau gratis a aistudio.google.com), Groq (console.groq.com) o OpenRouter (openrouter.ai). 3) Crea la teva clau d\'API a la seva web i enganxa-la. 4) Prem «Provar tots». Si alguna cosa no surt, digues-me en quin pas ets.',
  'Step by step: 1) open Settings ⚙ (top right) ▸ Brains and energy. 2) Pick a brain: Gemini (free key at aistudio.google.com), Groq (console.groq.com) or OpenRouter (openrouter.ai). 3) Create your API key on their site and paste it in the box. 4) Tap «Test all». If something fails, tell me which step you are on.'); }

// ---- reconocer la pregunta ----
var NUM = { 1: /\b(1|uno|primer[oa]|primera capa|nivel 1|nivel uno)\b/, 2: /\b(2|dos|segund[oa])\b/, 3: /\b(3|tres|tercer[oa])\b/ };
function cualNivel(t) {
  if (/\b(el|la|lo|del|de la|con el|con la|nivel|capa|numero|el numero|opcion)\s*(1|uno|primer[oa]|1 de|primera capa)\b|\b(nivel|capa|numero) (1|uno)\b/.test(t)) return 1;
  if (/\b(el|la|lo|del|de la|con el|con la|nivel|capa|numero|el numero|opcion)\s*(2|dos|segund[oa])\b|\b(nivel|capa|numero) (2|dos)\b/.test(t)) return 2;
  if (/\b(el|la|lo|del|de la|con el|con la|nivel|capa|numero|el numero|opcion)\s*(3|tres|tercer[oa])\b|\b(nivel|capa|numero) (3|tres)\b/.test(t)) return 3;
  return 0;
}
var CEREBRO_PAL = /\b(cerebros?|cervell\w*|brain\w*|capas|niveles)\b/;
// quién contesta de verdad: «¿funcionas con qwen?», «¿con qué cerebro me has contestado?», «¿vas con mini pony o con pony y qwen?»
var QWEN = /\b(qwen|quen|kwen|cuen|queen|kuen)\b/;
function esQuien(t) {
  if (t.length > 110) return false;
  if (QWEN.test(t) && /\b(usas|usando|utilizas|funcionas|funciona|vas|vais|contestas|respondes|piensas|llevas|tienes|tiene|estas|esta|eres|hablo|hablas|me contesta|me responde|ha contestado|has contestado|has respondido|me has|hay|puesto|activado|encendido|ahora)\b/.test(t)) return true;
  if (/\b(mini ?pony|pony)\b.*\b(o|y)\b.*\b(nube|gemini|gemma|cloudflare|groq|qwen|quen)\b|\b(nube|gemini|gemma|cloudflare|groq)\b.*\b(o|y)\b.*\b(mini ?pony|pony)\b/.test(t) && /\b(vas|usas|funcionas|contestas|respondes|estas|con)\b/.test(t)) return true;
  if (/\b(con que|que|cual|quien)\b.*\b(cerebro|cervell)\b.*\b(me )?(has|ha|me ha|contestado|respondido|hablo|hablas)\b.*\b(ahora|ultim\w*|esta vez|de verdad|realmente|hace un momento|antes)\b/.test(t)) return true;
  if (/\b(quien|que cerebro|con que cerebro|que modelo)\b.*\b(me )?(contest\w*|respond\w*)\b.*\b(ahora|ultim\w*|de verdad|realmente|antes)?\b/.test(t) && /\b(me contesta|me responde|me ha contestado|me ha respondido|me has contestado|me has respondido|me esta contestando|me esta respondiendo|ha contestado|ha respondido|contesta ahora|responde ahora)\b/.test(t)) return true;
  if (/\b(tienes|llevas|traes|tienes puesto|has puesto|estas usando) (ya |ahora )?(el|tu) (cerebro|cervell)( propio| de pony)?( ya| puesto| ahora)?\b/.test(t)) return true;
  if (/\b(ya )?(hablo|estoy hablando|hablamos) (con|contigo con)\b.*\b(pony|nube|gemini|cerebro)\b/.test(t)) return true;
  return false;
}
function esNiveles(t) {
  if (t.length > 120) return false;
  if (/\b(cuantos|cuantas) (cerebros|niveles|capas)\b|\b(que|cuales|como) (son |es )?(tus |los |vuestros )?(niveles|capas)\b|\b(explicame|cuentame|dime|hablame de) (tus |los |como funcionan tus )?(cerebros|niveles|capas)\b|\bcomo funcionan tus (cerebros|niveles|capas)\b|\bque (cerebros|niveles|capas) (tienes|usas|hay|llevas|utilizas)\b/.test(t)) return true;
  if (CEREBRO_PAL.test(t) && /\b(usas|utilizas|llevas|tienes|funcionas|piensas|eres|usando|tu|tus|contigo|tuyo|tuyos)\b/.test(t) && /\b(que|cual|cuales|como|cuanto|cuantos|con que|de que)\b/.test(t) && !/\b(humano|animal|perro|gato|cuerpo|persona|neuronas?|chiste|ciencia)\b/.test(t)) return true;
  return false;
}
var Q_API = /\b(que|como|para que)\b.*\b(es|son|significa|sirve)\b.*\b(api|apis|api ?key|clave de (la )?api|clave api)\b|\b(api|apis)\b.*\b(que es|que significa|para que sirve)\b|\bque es (una |la |eso de (una |la )?)?(api|api ?key)\b/;
var Q_CONECTAR = /\b(que es|que significa|como (se )?(hace|hago|puedo|conecto|conectar|conecta|pongo|poner|anado|anadir|uso|usar)|en que consiste|como va|explicame|para que sirve)\b.*\b(conectar|conecto|conecta|conexion|anadir|poner|usar|tener)\b.*\b(cerebros? (externos?|propios?|de fuera|ajenos?)|mi cerebro|un cerebro|otro cerebro|mis cerebros|tus cerebros|mi api|mi clave)\b|\bque (es|son|significa) (conectar|eso de conectar|los )?(un |mi |mis |otro )?cerebros? (externos?|propios?|de fuera)\b|\b(cerebros? (externos?|propios?|de fuera)) (que son|que es|para que|como)\b|\bconectar (la |mi |tu )?api (a|con)\b|\bcomo (conecto|conectar|pongo|poner|anado|anadir|enchufo) (mi|un|otro|mis|tu) (propio |propia )?(cerebro|cerebros|api|clave)\b/;
var Q_POTENTE = /\bpor ?que\b.*\b(un |el |este |ese )?(cerebro|cervell|modelo)\b.*\b(mas |es mas |son mas )?(potente|listo|inteligente|grande|bueno|mejor|rapido|rinde)\b|\b(potente|potentes)\b.*\b(cerebro|cerebros|cervell|modelo)\b|\b(cerebro|cerebros)\b.*\b(mas potente|potentes|mejor que|diferencia)\b|\b(diferencia|diferencias) (hay )?(entre|de) (los |tus )?(cerebros|niveles|capas|pony)\b|\bpor que (hay|tienes|usas) (varios|tantos|tres|3) (cerebros|niveles)\b|\bque (cerebro|nivel) es (mejor|el mejor|mas potente|el mas potente)\b|\bcual (es )?(mejor|el mejor|el mas potente)\b.*\b(cerebro|nivel)\b/;
var Q_PONY = /\b(que|quien) (es|son|significa) (eso de |lo de |el |la |tu |un )?(mini ?pony|pony)\b|\bque es eso de (mini ?pony|pony)\b|\bpony que es\b/;
var Q_SERVIDOR = /\b(que|como)\b.*\b(servidor (externo)?|plan gratis|plan gratuito|premium|cerebro (mas )?potente|cerebro de (la )?nube|cerebro grande|nube)\b/;
var SI = /^(si|sii+|vale|venga|claro|porfa|por favor|dale|ok|okey|adelante|de acuerdo)( (por favor|porfa|guiame|dime|cuentame|vamos|claro|gracias|me gustaria|quiero|mas))*$/;
var MAS = /^(si |vale |venga |claro |pues )?(dame |quiero |quisiera |necesito )?(mas |algo mas de )?(info|informacion|detalles?|explicacion)( por favor)?$|^(si |vale |venga |claro |pues )?(guiame|guia(me)? (por favor|paso a paso)|quiero que me guies|que me guies|me guias|ayudame|explicame mas|cuentame mas|dime mas|cuentamelo|cuentamelas)( por favor| paso a paso)?$/;

// ---- la puerta única ----
function responde(texto, d) {
  var t = N(texto);
  if (!t || t.length > 140) return null;
  d = d || {};
  var n, rec = reciente();
  // «qué es una API», «qué es conectar un cerebro externo», «por qué un cerebro es más potente»: valen siempre
  if (t.length <= 70 && Q_API.test(t)) { var _r = api(d); marca('api', false, _r); return { r: _r, k: 'api' }; }
  if (Q_CONECTAR.test(t)) { var _r = conectar(d); marca('conectar', true, _r); return { r: _r, k: 'conectar' }; }
  if (Q_POTENTE.test(t) && (CEREBRO_PAL.test(t) || rec)) { var _r = potente(d); marca('potente', false, _r); return { r: _r, k: 'potente' }; }
  if (t.length <= 90 && /\bmini ?pony\b/.test(t) && /\b(diferencia|diferencias|que es|que significa|por que (pone|sale|dice|me pone))\b/.test(t) && /\bpony\b.*\bpony\b|diferencia|por que/.test(t)) { var _e = etiquetas(d); marca('etiquetas', false, _e); return { r: _e, k: 'etiquetas' }; }
  if (t.length <= 90 && /\b(que (significa|pone|es)|para que sirve|por que (pone|sale))\b.*\b(linea|letrero|texto|letra)\b.*\b(debajo|abajo|pequena)\b/.test(t)) { var _e2 = etiquetas(d); marca('etiquetas', false, _e2); return { r: _e2, k: 'etiquetas' }; }
  // quién contesta de verdad (Pony, Qwen, la nube; iPhone)
  if (esQuien(t)) { var _r = quien(d); marca('quien', true, _r); return { r: _r, k: 'quien' }; }
  // la pregunta principal: qué cerebro usas / cuántos tienes / cómo funcionan
  if (esNiveles(t)) { var _r = niveles(d); marca('niveles', true, _r); return { r: _r, k: 'niveles' }; }
  // seguimiento: solo si hace un momento hablábamos de los cerebros
  if (rec) {
    if (Q_PONY.test(t)) { var _r = nivel(1, d); marca('n1', false, _r); return { r: _r, k: 'n1' }; }
    if (Q_SERVIDOR.test(t) && t.split(' ').length <= 9) { var _r = nivel(2, d); marca('n2', false, _r); return { r: _r, k: 'n2' }; }
    if (/\b(plan gratis|plan gratuito|premium|servidor externo|cerebro (mas )?potente|cerebro grande)\b/.test(t) && t.split(' ').length <= 9) { var _r = nivel(2, d); marca('n2', false, _r); return { r: _r, k: 'n2' }; }
    n = t.split(' ').length <= 9 ? cualNivel(t) : 0;
    if (n && /\b(guia\w*|ayuda\w*|como (lo |la )?(hago|pongo|uso|activo|conecto)|paso a paso|quiero (usar|activar|conectar|probar))\b/.test(t)) { var _r = guiaUno(n, d); marca('n' + n, false, _r); return { r: _r, k: 'guia' + n }; }
    if (n && /^(y |pero |a ver |vale |pues |oye |entonces |mira |dime |cuentame |explicame |quiero saber )*(lo de |que es |que significa |en que consiste |como es |como va |de que va |que hay (en|con) |sobre |cuentame |explicame |dime |el de |lo del |lo de la |la de |el |la |nivel |capa |numero |opcion )*(el |la |lo )?(1|uno|primer[oa]|2|dos|segund[oa]|3|tres|tercer[oa])( ?(primer[oa]|segund[oa]|tercer[oa]|nivel|capa|por favor|porfa))?$/.test(t)) { var _r = nivel(n, d); marca('n' + n, n === 3, _r); return { r: _r, k: 'n' + n }; }
    if (n && /\b(que es|que significa|en que consiste|de que va|explica\w*|cuentame|dime|saber mas|mas (info\w*|detalles) (de|del|sobre)|hablame)\b/.test(t)) { var _r = nivel(n, d); marca('n' + n, n === 3, _r); return { r: _r, k: 'n' + n }; }
    if (/\b(el|la) de (dentro|fuera)\b|\bel (de|del) aparato\b/.test(t) && t.split(' ').length <= 8) { n = /fuera/.test(t) ? 2 : 1; var _r = nivel(n, d); marca('n' + n, n === 3, _r); return { r: _r, k: 'n' + n }; }
    if (ofertaViva(d) && (ULT.tema === 'conectar' || ULT.tema === 'n3') && (SI.test(t) || MAS.test(t))) { var _p = pasos(d); marca('pasos', false, _p); return { r: _p, k: 'pasos' }; }
    if (ofertaViva(d) && (SI.test(t) || MAS.test(t))) { var _r = T(d, 'Vale. ¿Sobre cuál? El 1 (Pony, dentro de tu aparato), el 2 (el cerebro más potente, en un servidor externo) o el 3 (tus propios cerebros, con tu API). Dime el número o pregúntame lo que quieras, como «¿qué es una API?».', 'Vale. Sobre quin? L\'1 (Pony, dins l\'aparell), el 2 (el cervell més potent, en un servidor extern) o el 3 (els teus cervells, amb la teva API).', 'Okay. About which one? 1 (Pony, inside your device), 2 (the more powerful brain, on an external server) or 3 (your own brains, with your API).'); marca('niveles', false, _r); return { r: _r, k: 'cual' }; }
  }
  return null;
}
function etiquetas(d) { return T(d,
  'Debajo de cada respuesta ves quién la dio: 🐴 Mini Pony (mis reglas, sin entrenar), 🐴 Pony (el que va con Qwen, mi cerebro propio entrenado por M.I.A.) o 🧠 y el nombre de la nube (Gemini, Gemma 4, Groq…). En ordenador y Android voy con Pony y Qwen; en iPhone y iPad me quedo en Mini Pony porque no hay memoria para Qwen junto con mi voz.',
  'A sota de cada resposta veus qui l\'ha donada: 🐴 Mini Pony (les meves regles, sense entrenar), 🐴 Pony (el que va amb Qwen, el meu cervell propi) o 🧠 i el nom del núvol (Gemini, Gemma 4, Groq…). A ordinador i Android vaig amb Pony i Qwen; a iPhone i iPad em quedo en Mini Pony per falta de memòria.',
  'Under each answer you see who gave it: 🐴 Mini Pony (my rules, untrained), 🐴 Pony (the one running Qwen, my own brain trained by M.I.A.) or 🧠 and the cloud name (Gemini, Gemma 4, Groq…). On computers and Android I run Pony with Qwen; on iPhone and iPad I stay on Mini Pony because there is not enough memory for Qwen with my voice.'); }
function quien(d) {
  var q = d && d.quien ? d.quien : '';
  return T(d,
    (q ? 'La última respuesta me la dio: ' + q + '. ' : 'Todavía no ha contestado ningún cerebro en esta sesión. ') + (d && d.propio ? d.propio + ' ' : '') + etiquetas(d),
    (q ? 'L\'última resposta me la va donar: ' + q + '. ' : 'Encara no ha contestat cap cervell en aquesta sessió. ') + (d && d.propio ? d.propio + ' ' : '') + etiquetas(d),
    (q ? 'My last answer came from: ' + q + '. ' : 'No brain has answered yet in this session. ') + (d && d.propio ? d.propio + ' ' : '') + etiquetas(d));
}
var API = { responde: responde, _ult: function () { return ULT; }, _reset: function () { ULT = { tema: '', ts: 0, oferta: false }; }, niveles: niveles, nivel: nivel };
if (typeof window !== 'undefined') window.CEREBROS = API;
if (typeof module !== 'undefined') module.exports = API;
})();
