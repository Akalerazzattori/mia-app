/* M.I.A. · GUÍA DE LA APP (v167+, 18/12/2026, pedido por Marc: «que Mía sepa muy a conciencia cómo es su propia app»).
   Lo que Mía sabe CONTESTAR sobre su propia app («¿cómo borro un mensaje?», «¿dónde cambio mis temas vetados?», «¿qué es Mía Plus?»…).
   Es la versión en código de docs/MAPA_APP.md §2 (la fuente única): si cambia la app, cambia el mapa Y esta lista (MAPA_APP §5).
   - GUIA.responde(texto, lg) → texto o '' (Pony contesta con esto, sin gastar cerebro). `texto` ya viene sin tildes y en minúsculas.
   - GUIA.resumen() → el mapa en 1.500 caracteres para los cerebros de la nube (va en MIA_ESTADO().la_app).
   - Solo lo de la PERSONA. Nada del Creador (panel, claves, regalos…): línea roja 1 de docs/LINEAS_ROJAS.md.
   - Solo contesta cuando hay pregunta de «cómo/dónde/qué es…» sobre la app; una frase de charla normal no entra. */
(function () {
'use strict';
function N(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,;:«»"]/g, ' ').replace(/\s+/g, ' ').trim(); }
// marco de pregunta: «cómo…», «dónde…», «qué es…», «puedo…», «se puede…», «quiero…»
var FR = /\b(como|donde|que es|que son|que significa|para que (sirve|son|es)|puedo|podria|se puede|puedes|quiero|necesito|quisiera|hay forma|hay manera|ensename|explicame|dime|cual es|por donde|que boton|que hay)\b/;
var VERBO_CAMBIO = /\b(cambi\w*|pon\w*|quit\w*|activ\w*|desactiv\w*|apag\w*|encend\w*|ver|veo|mir\w*|abr\w*|entr\w*|encuentr\w*|busc\w*|hago|hacer|crear|creo|tener|conect\w*|desconect\w*|configur\w*|ajust\w*|gestion\w*|borr\w*|elimin\w*|descarg\w*|cargar|subir|usar|uso)\b/;

function K(re, cond) { return { re: re, cond: cond || null }; }
// Cada entrada: id, cuándo (palabra clave y, si hace falta, otra condición) y la respuesta en es / ca / en.
var E = [
 { id: 'ajustes', k: /\bajustes\b|\bconfiguracion\b|\bmenu\b/, c: /\b(que hay|que puedo|que tiene|donde (esta|estan)|como (abro|entro|llego|accedo|se abre)|para que sirve|que apartados|que secciones|que opciones|abrir)\b/,
   es: 'En Ajustes ⚙ (arriba a la derecha) hay: Tu cuenta, Mía Plus, Cerebros y energía, Conectores, Personalización (voz, idioma, apariencia, modo privado, avisos, lo que sé de ti), Memoria y datos (nube, salud, importar, copia, borrar) y Ayuda y denuncias. Dime qué quieres hacer y te digo en cuál está.',
   ca: 'A Ajustos ⚙ (a dalt a la dreta) hi ha: El teu compte, Mía Plus, Cervells i energia, Connectors, Personalització (veu, idioma, aparença, mode privat, avisos, el que sé de tu), Memòria i dades (núvol, salut, importar, còpia, esborrar) i Ajuda i denúncies. Digues-me què vols fer i et dic a quin és.',
   en: 'In Settings ⚙ (top right) there is: Your account, Mía Plus, Brains and energy, Connectors, Personalisation (voice, language, look, private mode, alerts, what I know about you), Memory and data (cloud, health, import, backup, delete) and Help and reports. Tell me what you want to do and I\'ll say where it is.' },
 { id: 'pantalla', k: /\b(botones?|iconos?|partes? de (la )?(app|pantalla)|que hay en (la )?(pantalla|app)|para que sirve cada)\b/, c: /\b(que|cuales|para que|explic\w*|ensen\w*|significa\w*)\b/,
   es: 'Arriba: «MIA» con la versión, la barra ⚡ de energía (cuando se acaba sale 🐴) y ⚙ Ajustes; tocar ⚡ o 🐴 te explica qué pasa con mi energía. En el centro estoy yo y debajo nuestra conversación. Abajo: 🔒 candado (modo privado), el 🎤 grande y ⌨ para escribirme; mientras hablo sale ⏸ pausa. Si quieres un recorrido, dime «enséñame cómo funciona la app».',
   ca: 'A dalt: «MIA» amb la versió, la barra ⚡ d\'energia (quan s\'acaba surt 🐴) i ⚙ Ajustos; tocar ⚡ o 🐴 t\'explica què passa amb la meva energia. Al centre sóc jo i a sota la conversa. A baix: 🔒 cadenat (mode privat), el 🎤 gran i ⌨ per escriure\'m; mentre parlo surt ⏸ pausa. Si vols un recorregut, digues «ensenya\'m com funciona l\'app».',
   en: 'Top: «MIA» with the version, the ⚡ energy bar (🐴 shows when it runs out) and ⚙ Settings; tapping ⚡ or 🐴 explains my energy. In the middle is me, and below our conversation. Bottom: 🔒 padlock (private mode), the big 🎤 and ⌨ to type to me; ⏸ pause shows while I speak. For a tour, say «show me how the app works».' },
 { id: 'teclado', k: /\b(teclado|escribirte|escribirle|escribir(te)? a mia|escribo|escribir)\b/, c: /\b(como|donde|puedo|se puede|quiero|boton|abro|activo|pongo|cierro|quito)\b/, no: /\b(se escribe|se dice|carta|correo|mail|poema|cancion|nota|mensaje a|whatsapp|libro|historia)\b/,
   es: 'Toca ⌨ (abajo, junto al micro) y sale la barra para escribirme. ➤ o Intro envía, el 🎤 de la barra dicta, y la ✕ cierra el teclado y vuelve al modo voz.',
   ca: 'Toca ⌨ (a baix, al costat del micro) i surt la barra per escriure\'m. ➤ o Intro envia, el 🎤 de la barra dicta, i la ✕ tanca el teclat.',
   en: 'Tap ⌨ (bottom, next to the mic) and the typing bar appears. ➤ or Enter sends, the 🎤 in the bar dictates, and ✕ closes the keyboard.' },
 { id: 'hablar', k: /\b(despiert\w*|dormid\w*|duerm\w*|dormirte|hablar contigo|hablarte|hablo contigo|activo (el )?micro\w*|activar (el )?micro\w*|empiezo a hablar|como te hablo|no me escuchas|no me oyes)\b/, c: /\b(como|donde|puedo|se puede|quiero|necesito|que hago|cuanto tardas|cuando te duermes|por que te duermes|hay que)\b/, no: /\b(frustrante|fatal|mal|bien|nutrias?)\b/,
   es: 'Toca el 🎤 grande y te escucho: cuando me hablas salen ondas azules del micro. Si llevo un par de minutos sin que me hables, me duermo sola y suelto el micro; vuelve a tocar 🎤. Si prefieres escribir, toca ⌨. Si tocas el 🎤 mientras hablo, me callo.',
   ca: 'Toca el 🎤 gran i t\'escolto: quan em parles surten ones blaves del micro. Si porto un parell de minuts sense que em parlis, m\'adormo sola i deixo anar el micro; torna a tocar 🎤. Si prefereixes escriure, toca ⌨. Si toques el 🎤 mentre parlo, calo.',
   en: 'Tap the big 🎤 and I listen: blue waves come out of the mic when you talk. If you don\'t talk for a couple of minutes I fall asleep and let go of the mic; tap 🎤 again. To type instead, tap ⌨. If you tap the 🎤 while I\'m speaking, I go quiet.' },
 { id: 'pausa', k: /\b(pausa|pausar|poner en pausa|parar de hablar|que te calles|callarte|callarla|interrumpirte|interrumpir)\b/, c: /\b(como|donde|puedo|se puede|boton|quiero)\b/,
   es: 'Mientras hablo sale ⏸ junto al micro: lo tocas y me quedo en pausa (▶ para seguir). También vale decir «espera, Mía» y luego «continúa». Y si tocas el 🎤 mientras hablo, me callo.',
   ca: 'Mentre parlo surt ⏸ al costat del micro: el toques i em quedo en pausa (▶ per seguir). També val dir «espera, Mía» i després «continua». I si toques el 🎤 mentre parlo, calo.',
   en: 'While I speak a ⏸ shows next to the mic: tap it and I pause (▶ to go on). You can also say «wait, Mía» and then «go on». And if you tap the 🎤 while I speak, I go quiet.' },
 { id: 'borrar_mensaje', k: /\b(borr\w*|elimin\w*|quit\w*|deshac\w*|retir\w*)\b.*\b(mensaje|frase|lo que (he )?(dicho|dije)|transcripcion|lo que (me )?(has )?(entendido|oido))\b|\b(mensaje|frase) (mal|equivocad\w*|erroneo)\b/, c: null, no: /\b(todo|toda|memoria|cuenta|conversaciones)\b/,
   es: 'Toca tu mensaje en la conversación y sale una papelera 🗑 a su lado: lo quito (con mi respuesta) y dejo de tenerlo en cuenta, también en mis recuerdos y en el diario. Para borrar toda tu memoria: Ajustes ▸ Memoria y datos.',
   ca: 'Toca el teu missatge a la conversa i surt una paperera 🗑 al costat: el trec (amb la meva resposta) i deixo de tenir-lo en compte, també als records i al diari. Per esborrar tota la memòria: Ajustos ▸ Memòria i dades.',
   en: 'Tap your message in the conversation and a bin 🗑 appears beside it: I remove it (with my answer) and stop taking it into account, in my memories and diary too. To wipe all your memory: Settings ▸ Memory and data.' },
 { id: 'corregir_dictado', k: /\b(corregir|corrij\w*|arregl\w*|edit\w*|cambi\w*|modific\w*|retoc\w*)\b.*\b(dict\w*|lo que (digo|dices|dicto|estoy diciendo|voy diciendo)|lo que me oyes|lo que has (entendido|oido))\b|\bdict\w*\b.*\b(corregir|corrij\w*|arregl\w*|mal|error\w*)\b/, c: null,
   es: 'Mientras hablas, toca el texto que va saliendo: se abre el teclado con tu frase y el cursor donde tocaste. Yo espero y sigo escuchando (lo que digas se añade al final); ➤ o Intro la envía corregida y la ✕ cierra sin enviar. Si ya se envió mal, toca tu mensaje y bórralo con la papelera 🗑.',
   ca: 'Mentre parles, toca el text que va sortint: s\'obre el teclat amb la teva frase i el cursor on has tocat. Jo espero i segueixo escoltant; ➤ o Intro l\'envia corregida i la ✕ tanca sense enviar. Si ja s\'ha enviat malament, toca el missatge i esborra\'l amb la paperera 🗑.',
   en: 'While you speak, tap the text as it appears: the keyboard opens with your sentence and the cursor where you tapped. I wait and keep listening (what you say is added at the end); ➤ or Enter sends it corrected and ✕ closes without sending. If it was already sent wrong, tap your message and delete it with the bin 🗑.' },
 { id: 'historial', k: /\b(dias anteriores|conversaciones? (anteriores|antiguas|pasadas|guardadas)|historial|charlas? (anteriores|de ayer|antiguas)|mensajes? (antiguos|de ayer|anteriores))\b/, c: /\b(como|donde|puedo|se puede|ver|veo|mirar|miro|recuperar)\b/,
   es: 'Arriba de la conversación sale «Ver días anteriores» cuando hay charlas guardadas: tócalo y las ves. Borrar todo lo guardado: Ajustes ▸ Memoria y datos ▸ «Borrar toda mi memoria».',
   ca: 'A dalt de la conversa surt «Veure dies anteriors» quan hi ha converses guardades: toca\'l i les veus. Esborrar-ho tot: Ajustos ▸ Memòria i dades.',
   en: 'At the top of the conversation there is «See earlier days» when there are saved chats: tap it. To delete everything saved: Settings ▸ Memory and data.' },
 { id: 'tutorial', k: /\btutorial\b|\bguia de (la )?(app|aplicacion)\b|\bvisita guiada\b/, c: FR,
   es: 'Ajustes ▸ Ayuda y denuncias ▸ «Ver el tutorial otra vez». O pídemelo: «enséñame cómo funciona la app» y Maui te lo enseña.',
   ca: 'Ajustos ▸ Ajuda i denúncies ▸ «Veure el tutorial un altre cop». O demana-m\'ho: «ensenya\'m com funciona l\'app».',
   en: 'Settings ▸ Help and reports ▸ «See the tutorial again». Or just ask me: «show me how the app works» and Maui shows you.' },
 { id: 'conocerte', k: /\bpreguntas?\b.*\b(conozca|conocerte|conocer(me)?|conozcas)\b|\bque me conozcas\b|\bconoceme\b|\bpreguntas? (para|de) conocer\w*\b/, c: null,
   es: 'En Ajustes ▸ Personalización ▸ «Responder unas preguntas para que Mía te conozca»: 4 rápidas y 8 más si quieres (nombre, cómo prefieres que te hable, para qué me usarás…). Se salta cada una o se sale con ✕, y lo que contestes se guarda al momento.',
   ca: 'A Ajustos ▸ Personalització ▸ «Respondre unes preguntes perquè la Mía et conegui»: 4 ràpides i 8 més si vols. Es pot saltar cada una o sortir amb ✕.',
   en: 'In Settings ▸ Personalisation ▸ «Answer a few questions so Mía gets to know you»: 4 quick ones and 8 more if you like. You can skip any or leave with ✕.' },
 { id: 'avisos', k: /\bavisos?\b|\bnotificaci\w*|\b(recordatorios?|avisar\w*|avisame|alarmas?)\b.*\b(app|aplicacion) cerrad\w*|\bcierro la (app|aplicacion)\b/, c: /\b(como|donde|puedo|se puede|quiero|activ\w*|desactiv\w*|quit\w*|llegan?|suenan?|funcion\w*|que son)\b/, no: /\b(de aqui|dentro de|en \d+|a las|manana|esta noche|esta tarde)\b/,
   es: 'Con la app cerrada, los recordatorios llegan como notificación del móvil («⏰ Recordatorio de Mía»), pero solo si tú lo permites: te lo pregunto al poner un recordatorio, o lo activas en Ajustes ▸ Personalización ▸ 🔔 Avisos de recordatorios. Solo avisan de lo que me pidas, nada de publicidad. En iPhone hace falta tener Mía en la pantalla de inicio. Llegan con hasta un minuto de retraso.',
   ca: 'Amb l\'app tancada, els recordatoris arriben com a notificació del mòbil, però només si tu ho permets: te\'n pregunto en posar un recordatori, o ho actives a Ajustos ▸ Personalització ▸ 🔔 Avisos de recordatoris. Només avisen del que em demanis. A l\'iPhone cal tenir la Mía a la pantalla d\'inici.',
   en: 'With the app closed, reminders arrive as a phone notification, but only if you allow it: I ask when you set a reminder, or you turn it on in Settings ▸ Personalisation ▸ 🔔 Reminder alerts. They only cover what you asked for, no ads. On iPhone Mía must be on the home screen.' },
 { id: 'saber_de_ti', k: /\b(lo que sabes de mi|lo que sabe de mi|lo que (has )?(apuntado|guardado|aprendido) de mi|mis recuerdos|mi memoria|mi ficha)\b/, c: /\b(donde|como) (lo )?(veo|miro|consulto|encuentro|corrijo|cambio|edito|se ve|puedo ver|puedo mirar)\b|\bpuedo (ver|mirar|corregir|cambiar)\b/,
   es: 'En Ajustes ▸ Personalización ▸ «Lo que sé de ti» lo ves todo y puedes quitar lo que no quieras. Ahí mismo están tu nombre, «Lo que quieres que Mía sepa siempre de ti» (tu ficha) y «Diario y costumbres». Por voz puedes decirme «recuerda que…» y «¿qué has aprendido de mí?».',
   ca: 'A Ajustos ▸ Personalització ▸ «El que sé de tu» ho veus tot i pots treure el que no vulguis. Allà també hi ha el teu nom, la fitxa i «Diari i costums». Per veu pots dir-me «recorda que…».',
   en: 'In Settings ▸ Personalisation ▸ «What I know about you» you can see it all and remove what you don\'t want. Your name, your own note for me and «Diary and habits» are there too. By voice you can say «remember that…».' },
 { id: 'vetos', k: /\bvet(ar|ad\w*|o)\b|\btemas? (vetad\w*|prohibid\w*|que no quier\w*)\b|\bque no (saques|menciones|toques|hables)\b.*\b(tema|cosa)\b|\bno (me )?hables? de\b/, c: /\b(como|donde|puedo|se puede|quiero|ver|veo|quitar|quito|lista)\b/, no: /\bno me hables de (tu|ti|usted)\b/,
   es: 'Dímelo y lo apunto: «no me hables de…» o «no te acuerdes de…», y no vuelvo a sacar ese tema. Para verlos o quitarlos: Ajustes ▸ Personalización ▸ «Temas que no quieres que saque», o dime «ya puedes hablar de…».',
   ca: 'Digues-m\'ho i ho apunto: «no em parlis de…» o «no et recordis de…». Per veure\'ls o treure\'ls: Ajustos ▸ Personalització ▸ «Temes que no vols que tregui».',
   en: 'Just tell me: «don\'t talk to me about…» and I won\'t bring it up again. To see or remove them: Settings ▸ Personalisation ▸ «Topics you don\'t want me to bring up», or say «you can talk about … again».' },
 { id: 'trato', k: /\b(hables? de usted|hables? de tu|tutear\w*|tuteo|que (te|me) hable\w* (mas )?(corto|breve|largo|despacio|serio)|como (prefiero|prefieres|quiero|quieres) que (te|me) hable\w*|trato)\b/, c: /\b(como|donde|puedo|se puede|quiero|cambiar|cambio|ver|veo|quitar|quito)\b/,
   es: 'Dímelo con tus palabras: «háblame de usted», «sé más breve», «háblame más despacio»… y lo apunto. Lo ves, y lo quitas si cambias de idea, en Ajustes ▸ Personalización ▸ «Cómo prefieres que te hable».',
   ca: 'Digues-m\'ho amb les teves paraules: «parla\'m de vostè», «sigues més breu»… i ho apunto. Ho veus i ho treus a Ajustos ▸ Personalització ▸ «Com prefereixes que et parli».',
   en: 'Tell me in your own words: «speak to me formally», «be shorter»… and I note it. You can see or remove it in Settings ▸ Personalisation ▸ «How you prefer me to talk».' },
 { id: 'diario', k: /\bdiario\b|\bcostumbres\b|\breflexionar\b|\bhabitos\b/, c: /\b(donde|que es|que son|para que sirve|como (funciona|veo|miro|encuentro))\b/, no: /\bdiario del? (?!mia\b)/,
   es: 'En Ajustes ▸ Personalización ▸ «Diario y costumbres» ves lo que he ido anotando de lo que hablamos y las costumbres que he notado en ti. El botón «Reflexionar ahora» hace que lo repase en ese momento. Es de tu cuenta y se borra con «Borrar toda mi memoria».',
   ca: 'A Ajustos ▸ Personalització ▸ «Diari i costums» veus el que he anat anotant de les nostres converses i els costums que he notat en tu. «Reflexionar ara» fa que ho repassi en aquell moment.',
   en: 'In Settings ▸ Personalisation ▸ «Diary and habits» you see what I\'ve noted from our chats and the habits I\'ve noticed in you. «Reflect now» makes me go over it right away.' },
 { id: 'cuenta', k: /\b(cuenta|registr\w*|apuntarme|sesion|login)\b/, c: /\b(como|donde|puedo|se puede|quiero|necesito|hace falta|obligatori\w*)\b/, no: /\b(borr\w*|elimin\w*|cancel\w*|anul\w*|baja|bancari\w*|banco|tarjeta|google calendar|calendario|plus|premium)\b/, need: /\b(crear|crearme|hacerme|hago|hacer|abrir|abro|registr\w*|apuntarme|entro|entrar|inicio|iniciar|cerrar|cierro|sesion|login|sin cuenta|necesito cuenta|hace falta)\b/,
   es: 'Puedes usarme sin cuenta, pero con cuenta tu memoria y tus conversaciones te siguen a otros aparatos. Para crearla o entrar (con tu correo o «Continuar con Google»): la tarjeta de bienvenida, o Ajustes ▸ Tu cuenta ▸ «Crear cuenta o entrar». Hay que tener 14 años o más. Para cerrar sesión o borrar la cuenta: también en Ajustes ▸ Tu cuenta.',
   ca: 'Pots fer-me servir sense compte, però amb compte la teva memòria i converses et segueixen a altres aparells. Per crear-lo o entrar (amb el correu o «Continuar amb Google»): la targeta de benvinguda, o Ajustos ▸ El teu compte. Cal tenir 14 anys o més.',
   en: 'You can use me without an account, but with one your memory and chats follow you to other devices. To create it or sign in (with your email or «Continue with Google»): the welcome card, or Settings ▸ Your account. You must be 14 or older.' },
 { id: 'contrasena', k: /\bcontrasena\b|\bpassword\b/, c: /\b(como|donde|puedo|se puede|quiero|cambiar|cambio|poner|pongo|olvide|recuperar|recupero)\b/, no: /\b(es|mi contrasena es|tu contrasena|dame|dime)\b.*\b(es|son)\b\s*\S+$/,
   es: 'Eso va en Ajustes ▸ Tu cuenta («Ponerle contraseña a mi cuenta» si entraste con Google). Yo nunca veo ni pido contraseñas: no me la escribas aquí.',
   ca: 'Això va a Ajustos ▸ El teu compte. Jo mai veig ni demano contrasenyes: no me l\'escriguis aquí.',
   en: 'That goes in Settings ▸ Your account. I never see or ask for passwords: don\'t type it to me here.' },
 { id: 'plus', k: /\b(mia plus|plan plus|plus|suscripcion|plan de pago|de pago|premium)\b/, c: /\b(que|como|cuanto|cuando|para que|donde|puedo|quiero|se puede|hay)\b/, no: /\b(voz|rocio|cobertura|plus de|mas o menos)\b/,
   es: 'Mía Plus (Ajustes ▸ Mía Plus) es el plan con 150 respuestas avanzadas al día en vez de 10, también los días en que estoy muy solicitada. Aún no está a la venta: allí hay un botón «Avisarme cuando salga», sabrás el precio antes y no se cobra nada sin que lo aceptes. Gratis tienes 10 avanzadas al día y las básicas (las mías, en tu aparato) sin límite.',
   ca: 'Mía Plus (Ajustos ▸ Mía Plus) és el pla amb 150 respostes avançades al dia en comptes de 10. Encara no és a la venda: hi ha un botó «Avisa\'m quan surti», sabràs el preu abans i no es cobra res sense que ho acceptis.',
   en: 'Mía Plus (Settings ▸ Mía Plus) is the plan with 150 advanced answers a day instead of 10. It\'s not on sale yet: there\'s an «Notify me when it\'s out» button, you\'ll know the price first and nothing is charged without your OK.' },
 { id: 'cerebros', k: /\b(gemini|groq|openrouter|pollinations)\b|\bcerebros? propios?\b|\bmis cerebros\b|\b(conect\w*|poner|pongo|anadir|anado|usar) (un |mi |tu |el |otro |otros )?(propio )?cerebro\b|\bapi ?key\b|\bclave de (la )?api\b/, c: FR, no: /\b(dame|dime|cual es) (tu|la) clave\b/,
   es: 'En Ajustes ▸ Cerebros y energía conectas tu propia cuenta gratis de Gemini (Google), Groq u OpenRouter, o activas Pollinations (no pide cuenta), y entonces aguanto mucho más: Pony reparte entre todos. Tus claves se guardan cifradas con tu contraseña y nadie de M.I.A. las puede leer; cuando contesta uno de esos cerebros, tu pregunta va a esa empresa. «Probar todos» comprueba que funcionan.',
   ca: 'A Ajustos ▸ Cervells i energia connectes el teu propi compte gratuït de Gemini (Google), Groq o OpenRouter, o actives Pollinations (no demana compte), i aguanto molt més. Les claus es guarden xifrades amb la teva contrasenya; quan contesta un d\'aquests cervells, la teva pregunta va a aquella empresa.',
   en: 'In Settings ▸ Brains and energy you connect your own free Gemini (Google), Groq or OpenRouter account, or switch on Pollinations (no account), and I last much longer. Your keys are stored encrypted with your password; when one of those brains answers, your question goes to that company.' },
 { id: 'energia', k: /\b(barra|rayo|energia|modo basico|caballito|pony de arriba|rayit\w*)\b/, c: /\b(que (es|significa|son)|para que sirve|por que|explic\w*|como funciona|se recarga|se renueva)\b/, no: /\b(cuanta|cuanto|queda|quedan)\b/,
   es: 'La barra ⚡ de arriba es la energía de mi cerebro grande de hoy: lo que me queda de respuestas avanzadas gratis. Cuando se agota sale 🐴 «Modo básico» y sigo contigo con lo que sé hacer en tu aparato (hora, cuentas, recordatorios, charla…), sin gastar nada. Se renueva cada día; el detalle está en Ajustes ▸ Cerebros y energía.',
   ca: 'La barra ⚡ de dalt és l\'energia del meu cervell gran d\'avui. Quan s\'acaba surt 🐴 «Mode bàsic» i segueixo amb el que sé fer al teu aparell, sense gastar res. Es renova cada dia; el detall és a Ajustos ▸ Cervells i energia.',
   en: 'The ⚡ bar at the top is my big brain\'s energy for today. When it runs out 🐴 «Basic mode» shows and I carry on with what I can do on your device, spending nothing. It renews every day; details in Settings ▸ Brains and energy.' },
 { id: 'conectores', k: /\bconectores?\b|\bgoogle calendar\b|\bmi calendario\b|\bel calendario\b|\bmi agenda\b/, c: /\b(que (son|es|hay)|para que sirve\w*|como (los |lo )?(activ\w*|desactiv\w*|apag\w*|quit\w*|conect\w*|desconect\w*)|donde (estan|esta|los|lo)|desactiv\w*|apag\w*|desconect\w*|conectar|quitar)\b/, no: /\b(que tengo|tengo algo|proxima cita|siguiente cita|mis citas)\b/,
   es: 'Ajustes ▸ Conectores. Son cosas que miro por mi cuenta, gratis y solo de lectura: el tiempo, Wikipedia, buscar en internet, música, mapas, monedas, medidas, hora en el mundo, sol, luna, aire y polen, festivos, cuenta atrás, azar, traductor, países, efemérides, noticias, edades, números romanos, diccionario y Google Calendar (este te pide permiso con un botón). Debajo de cada uno ves qué datos salen y a quién; apaga los que no quieras.',
   ca: 'Ajustos ▸ Connectors. Són coses que miro pel meu compte, gratis i només de lectura (el temps, Viquipèdia, buscar a internet, música, mapes, monedes, notícies, traductor, diccionari, Google Calendar…). A sota de cada un veus quines dades surten i a qui; apaga els que no vulguis.',
   en: 'Settings ▸ Connectors. Things I look up on my own, free and read-only (weather, Wikipedia, web search, music, maps, currency, news, translator, dictionary, Google Calendar…). Under each one you see what data leaves and to whom; switch off what you don\'t want.' },
 { id: 'nube', k: /\b(la nube|nube|cerebros? de fuera|preguntar a (la )?nube|usar la nube)\b/, c: /\b(como|donde|puedo|se puede|quiero|permiso|permitir|activ\w*|desactiv\w*|apag\w*|quit\w*|que es|que significa)\b/,
   es: 'Ajustes ▸ Memoria y datos ▸ «Dejar que Mía pregunte a la nube» (la primera vez te lo pregunto con una tarjeta). Apagado, contesto solo yo, en tu aparato: es lo mismo que el candado 🔒. Encendido, lo que no sé contestar sola va a cerebros de IA de otras empresas (el de M.I.A. en Cloudflare y los que conectes).',
   ca: 'Ajustos ▸ Memòria i dades ▸ «Deixar que la Mía pregunti al núvol» (la primera vegada te\'n pregunto amb una targeta). Apagat, contesto només jo, al teu aparell: és el mateix que el cadenat 🔒.',
   en: 'Settings ▸ Memory and data ▸ «Let Mía ask the cloud» (the first time I ask you with a card). Off, only I answer, on your device: same as the 🔒 padlock. On, what I can\'t answer alone goes to AI brains of other companies.' },
 { id: 'salud', k: /\bsalud\b/, c: /\b(guard\w*|apunt\w*|se guarda|donde (se )?(guarda|apunta)|activ\w*|desactiv\w*|apag\w*|enciend\w*|permiso)\b/, no: /\b(me duele|tengo (un|una)|estoy enfermo|enferma)\b/,
   es: 'Ajustes ▸ Memoria y datos ▸ «Guardar lo que le cuento de mi salud». Por defecto está apagado: lo que me cuentes de salud (física o mental) se queda solo en tu aparato, no va a ningún cerebro de fuera y no lo apunto en tu memoria. Si lo enciendes, lo guardo en tu cuenta y puedo consultarlo con la nube para acompañarte mejor. Lo cambias cuando quieras.',
   ca: 'Ajustos ▸ Memòria i dades ▸ «Guardar el que et conto de la meva salut». Per defecte està apagat: el que em diguis de salut es queda només al teu aparell. Si ho actives, ho guardo al teu compte i ho puc consultar amb el núvol.',
   en: 'Settings ▸ Memory and data ▸ «Save what I tell you about my health». Off by default: what you tell me about health stays on your device only. If you turn it on, I save it in your account and can use the cloud to support you better. Change it any time.' },
 { id: 'recuerdos_nube', k: /\brecuerdos al contestar\b|\busar (mis )?recuerdos\b|\bconversaciones pasadas\b/, c: null,
   es: 'Ajustes ▸ Memoria y datos ▸ «Usar mis recuerdos al contestar». Encendido (recomendado): al cerebro que conteste le paso 2–4 trozos de tus charlas pasadas que vengan a cuento, con claves y contraseñas tapadas. Apagado: no envío ninguna charla pasada, y si me preguntas «¿te acuerdas de…?», te leo lo que encuentro.',
   ca: 'Ajustos ▸ Memòria i dades ▸ «Fer servir els meus records en contestar». Encès (recomanat): passo 2–4 trossos de converses passades amb claus tapades. Apagat: no envio cap conversa passada.',
   en: 'Settings ▸ Memory and data ▸ «Use my memories when answering». On (recommended): I pass 2–4 relevant bits of past chats, with keys and passwords hidden. Off: no past chat is sent.' },
 { id: 'sin_memoria', k: /\b(que no (se )?guarde\w*|no (me )?guardes?|no (te )?acuerdes|sin memoria|que no (recuerdes|apuntes)|no quiero que (me )?(guardes|recuerdes|apuntes))\b/, c: /\b(como|donde|puedo|se puede|quiero|hay forma|hay manera|manera)\b/, no: /\b(de eso|lo que (te )?(acabo|he))\b/,
   es: 'Hay dos formas. El candado 🔒 (modo privado: contesto solo yo, en tu aparato, y nada se sube a tu cuenta) y, dentro del modo privado, «Sin memoria»: entonces ni en tu aparato guardo lo que hablamos. Para lo ya guardado: Ajustes ▸ Memoria y datos ▸ «Borrar toda mi memoria». Y de un tema concreto, dime «no me hables de…».',
   ca: 'Hi ha dues maneres. El cadenat 🔒 (mode privat: contesto jo sola, al teu aparell) i, dins del mode privat, «Sense memòria»: ni al teu aparell guardo el que parlem. Per al que ja és guardat: Ajustos ▸ Memòria i dades.',
   en: 'Two ways. The 🔒 padlock (private mode: only I answer, on your device, nothing goes to your account) and, inside private mode, «No memory»: I don\'t even keep what we say on your device. For what\'s already saved: Settings ▸ Memory and data.' },
 { id: 'copia', k: /\b(copia de seguridad|copia de (mis )?datos|exportar|bajar mis datos|descargar mis datos|descargo mis datos|cargar (una )?copia|restaurar)\b/, c: /\b(como|donde|puedo|se puede|quiero)\b/,
   es: 'Ajustes ▸ Memoria y datos ▸ «Descargar mis datos o cargar una copia»: te bajas un archivo con tu memoria (es tu derecho) y puedes volver a cargarlo. Las claves de tus cerebros solo van si marcas «Incluir mis conexiones»: ojo, quien tenga el archivo podrá usarlas.',
   ca: 'Ajustos ▸ Memòria i dades ▸ «Descarregar les meves dades o carregar una còpia». Les claus només hi van si marques «Incloure les meves connexions».',
   en: 'Settings ▸ Memory and data ▸ «Download my data or load a backup». Your brain keys are only included if you tick «Include my connections».' },
 { id: 'legal', k: /\b(terminos|condiciones de uso|privacidad|politica de privacidad|cookies|creditos|aviso legal|como cuida mia|normas)\b/, c: /\b(donde|como|puedo|se puede|quiero|ver|leer|veo|leo)\b/,
   es: 'Abajo del todo en Ajustes están Privacidad, Términos, «Cómo cuida Mía» (qué hago si lo pasas mal, qué no hago nunca y para qué no sirvo), Cookies y Créditos. Ahí también pone que soy una IA y que mi voz es sintética.',
   ca: 'A baix de tot d\'Ajustos hi ha Privacitat, Termes, «Com cuida la Mía», Cookies i Crèdits.',
   en: 'At the bottom of Settings: Privacy, Terms, «How Mía cares», Cookies and Credits.' },
 { id: 'contacto', k: /\b(contactar|contacto|ponerme en contacto|soporte|atencion al (cliente|usuario)|reportar (un )?(fallo|error)|avisar de un (fallo|error)|hablar con (una |un )?(persona|humano)|correo de (contacto|soporte))\b/, c: /\b(como|donde|puedo|se puede|quiero|necesito|hay)\b/,
   es: 'En Ajustes ▸ Ayuda y denuncias, al final, está el correo de contacto para fallos, dudas o tus datos. Si lo que falló fue algo que te dije, mejor toca mi respuesta y pulsa «⚑ Denunciar».',
   ca: 'A Ajustos ▸ Ajuda i denúncies, al final, hi ha el correu de contacte. Si el que ha fallat és una resposta meva, toca-la i prem «⚑ Denunciar».',
   en: 'In Settings ▸ Help and reports, at the bottom, there\'s a contact email. If it was an answer of mine, tap it and press «⚑ Report».' },
 { id: 'version', k: /\b(que version|version de (la )?(app|aplicacion)|en que version|numero de version)\b/, c: null, dyn: 'version' }
];

function gente(e, t) {
  if (e.no && e.no.test(t)) return false;
  if (!e.k.test(t)) return false;
  if (e.need && !e.need.test(t)) return false;
  if (e.c && !e.c.test(t)) return false;
  return true;
}
function responde(texto, lg) {
  var t = N(texto);
  if (!t || t.length > 120 || t.split(' ').length > 18) return '';
  for (var i = 0; i < E.length; i++) {
    if (!gente(E[i], t)) continue;
    var e = E[i];
    if (e.dyn === 'version') { var v = ''; try { v = ((document.getElementById('ver') || {}).textContent || '').replace('M.I.A. · ', ''); } catch (x) {}
      return lg === 'ca' ? 'Aquesta app és la ' + (v || 'darrera versió') + '; la veus a dalt, al costat de MIA.' : lg === 'en' ? 'This app is ' + (v || 'the latest version') + '; you can see it at the top, next to MIA.' : 'Esta app es la ' + (v || 'última versión') + '; la ves arriba, junto a MIA.'; }
    return (lg === 'ca' && e.ca) || (lg === 'en' && e.en) || e.es;
  }
  return '';
}
function id(texto) { var t = N(texto); for (var i = 0; i < E.length; i++) if (gente(E[i], t)) return E[i].id; return ''; }

// El mapa para los cerebros de la nube (en MIA_ESTADO().la_app). Corto a propósito.
var RESUMEN = 'PANTALLA: arriba «MIA» + versión, barra ⚡ de energía (sin energía sale 🐴 modo básico; tocarla explica qué pasa) y ⚙ Ajustes (el texto de estado está oculto: Mía se ve despierta o dormida en la cara y el micro); en el centro la cara (Maui o la de ojos) y la conversación; abajo 🔒 candado (modo privado), 🎤 micro grande y ⌨ teclado; ⏸ pausa solo mientras habla. Se despierta tocando 🎤 y se duerme sola a los 2 min. ' +
 'EN LA CONVERSACIÓN: tocar tu mensaje → 🗑 papelera (lo quita con mi respuesta); tocar mi respuesta → «⚑ Denunciar»; tocar el texto que se dicta → se abre el teclado para corregirlo; arriba «Ver días anteriores». ' +
 'AJUSTES: Tu cuenta (sincronizar, cerrar sesión, contraseña, borrar cuenta) · Mía Plus (gratis 10 respuestas avanzadas/día, Plus 150, aún no a la venta) · Cerebros y energía (Pony siempre; cerebro de M.I.A.; tus cerebros: Gemini, Groq, OpenRouter, Pollinations) · Conectores (tiempo, Wikipedia, búsqueda, música, mapas, monedas, noticias, traductor, diccionario, Google Calendar…) · Personalización (voz, idioma, apariencia Maui o de ojos, 🔒 modo privado, 🔔 avisos de recordatorios, nombre, «lo que quieres que sepa de ti», preguntas para conocerte, lo que sé de ti, temas vetados, cómo prefieres que te hable, diario) · Memoria y datos (permiso de nube, guardar salud, usar recuerdos, importar de ChatGPT/Claude, descargar/cargar copia, borrar memoria) · Ayuda y denuncias (tutorial, denunciar, 024/112, contacto). Pie: Privacidad, Términos, Cómo cuida Mía, Cookies, Créditos. ' +
 'CUIDADOS: antes de borrar algo o poner un recordatorio, Mía pregunta «¿Lo hago?» y espera un sí; contraseñas, claves y tarjetas que se escriban se tapan antes de ir a la nube. '+
 'Si no sabes dónde está algo, di que no lo tienes claro y nombra la sección más probable; no inventes botones.';
function resumen() { return RESUMEN; }

var API = { responde: responde, id: id, resumen: resumen, entradas: function () { return E.map(function (e) { return e.id; }); } };
if (typeof window !== 'undefined') window.GUIA = API;
if (typeof module !== 'undefined') module.exports = API;
})();
