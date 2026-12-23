/* M.I.A. · CEREBRO PEQUEÑO EN EL APARATO (v181; siempre puesto desde la v198).
   Qwen3.5-0.8B + LoRA propia (v3), formato GGUF Q4_K_M (~535 MB), ejecutado con wllama (llama.cpp en WebAssembly).
   · Es parte de Pony: la app lo baja sola una vez (con wifi y sitio; si no lo sabe, pregunta) y queda en el aparato. Se puede quitar en Ajustes.
   · Va DESPUÉS de todo lo fijo (crisis, salud, órdenes de memoria, respuestas fijas). Contesta primero lo ligero (encargos, búsquedas,
     acciones del móvil y charla corta) y hace de respaldo cuando no hay cerebros de la nube. Lo grave y lo triste nunca le tocan.
   · Habla según escribe: en cuanto tiene la primera frase la da (alPrimera) y sigue. Al cargarse lee ya sus instrucciones («calentar»),
     así la primera respuesta no espera a leerlas (medido: 13 s → 2 s en un ordenador sin tarjeta gráfica).
   · Si no está listo, en 8 s no tiene nada que decir o la respuesta no pasa los filtros, no pasa nada: sigue el camino de siempre.
   · Si el aparato se cuelga al cargarlo dos veces, deja de intentarlo solo (se puede reintentar desde Ajustes).
   · Modelo nuevo (otra «version» y otra «url»): se sigue usando el viejo mientras baja el nuevo; al abrir la vez siguiente carga el nuevo y borra el viejo.
   · El texto «sistema» es el FORMATO CORTO v2.2 (cerebros/prueba_entrenamiento/formato_corto.py): el mismo con el que se entrenó.
   API: CEREBRO_LOCAL.estado() · .arrancar() · .bajar(progreso, op) · .quitar() · .vale(texto) · .valeRespaldo(texto)
        · .contestar(texto, turnos, capas, op) → Promise<{reply,emotion}|null> · .medir(texto, tokens)
   Avisa de lo que hace con el evento «mia-cerebro» en window (detail: {fase, f}). */
(function () {
  'use strict';
  var MODELO = {
    url: 'https://mia-app.akale-razzattori.workers.dev/api/modelo/mia-v3-q4_k_m.gguf',   // R2 (bucket mia-modelos) servido por el Worker con Range y CORS; no pasa por el portero
    bytes: 534707168,
    etag: '0b981ebbb8b3ecbfa71c6879b61cc964-16',   // ETag del objeto en R2 (cambia si cambia un solo byte): se comprueba ANTES de bajarlo (auditoría 22/12)
    sha256: '63291484fce35180e4f3cfcb058b5369f3409fc34a6acf401e0395ee7ba50409',
    version: 'v3'
  };
  // v214 · iPhone y iPad (EN PRUEBAS, solo si la persona lo enciende en Ajustes). Safari mata la página con el motor normal (WebKit bug 304810:
  // los módulos hechos con Asyncify disparan la memoria de su compilador OMG). Probado el 22/12 en un iPhone 13 mini: con el motor «acolchado»
  // (ver acolchar) y este modelo, que es el mismo con el diccionario recortado a escritura latina y emojis (tools/cerebro/podar.py), carga, lee sus
  // instrucciones (unos 2 minutos la primera vez) y contesta (primera palabra a los 2,5 s). No hay ETag apuntado: se comprueba el tamaño exacto.
  var MODELO_IOS = { url: 'https://mia-app.akale-razzattori.workers.dev/api/modelo/mia-v3-poda.gguf', bytes: 440396640, etag: '', version: 'v3-poda' };
  var CLAVE = 'cerebro_local', CARPETA = 'cache';   // CARPETA: donde wllama guarda los modelos dentro del almacén privado del navegador
  var LIMITE_MS = 8000, TOTAL_MS = 20000;   // 8 s para tener algo que decir; con la primera frase ya dicha, hasta 20 s para acabar
  var W = null, cargando = null, listo = false, error = '', lentos = 0, dichas = 0, recuperado = false;   // dichas: respuestas suyas desde que se abrió la app (v216: para poder verlo)   // lentos: veces seguidas que pasó de 8 s sin decir nada; con 2 se aparta por esta sesión
  var fase = '', avance = 0, ocupado = false, ancla = '', sisCaliente = '', reloj = 0, IOS_F = null;

  function M() { return ios() ? MODELO_IOS : MODELO; }
  function ajuste() { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch (e) { return {}; } }
  function guardar(o) { try { localStorage.setItem(CLAVE, JSON.stringify(o)); } catch (e) {} }

  // ---------- formato corto v2.2 (copia exacta de formato_corto.py) ----------
  var NUCLEO = 'Eres Mía, una IA que vive en el móvil de esta persona. Hablas de tú, en 1 a 3 frases cortas, con cariño, humor y un poquito de descaro: vacilas sin herir. ' +
    'Si te hacen una broma, la sigues; con tristeza o algo serio, nada de bromas. ' +
    'No inventas datos, recuerdos ni cosas que no puedes hacer: si no lo sabes, lo dices. ' +
    'Si hay internet, lo que no sabes lo buscas, y cuando lo cuentas dices dónde lo has encontrado. ' +
    'Si te pide abrir algo en el móvil (YouTube, Spotify, Google, mapa, ruta, una app, llamar, WhatsApp, SMS, correo), contestas en una frase, sin decir que ya está hecho, y acabas con una marca [[accion:TIPO|datos]]; no inventas números. ' +
    'Te interesas de verdad por la persona. De los encargos largos (redactar, programar, traducir, resumir) das lo básico y dices que el cerebro grande lo completa. ' +
    'Contestas en el idioma de la persona.';
  var ESTADOS = {
    grande: 'Ahora: hay internet y el cerebro grande está disponible.',
    sin_grande: 'Ahora: hay internet, pero el cerebro grande no está disponible.',
    sin_internet: 'Ahora: sin internet y sin cerebro grande.',
    privado: 'Ahora: modo privado. Nada sale del móvil: sin internet y sin cerebro grande.',
    privado_busca: 'Ahora: modo privado con búsqueda encendida: puedes buscar en internet; lo demás no sale del móvil. Sin cerebro grande.'
  };
  function lim(s, n) { return String(s == null ? '' : s).replace(/\s+/g, ' ').replace(/^[ .;]+|[ .;]+$/g, '').slice(0, n); }
  function sistema(c) {
    c = c || {}; var L = [NUCLEO], nom = lim(c.nombre, 40);
    var hs = (c.hechos || []).map(function (h) { return lim(h, 80); }).filter(function (h) { return h.length > 2; }).slice(-5);
    L.push((nom ? 'Persona: ' + nom + '.' : 'Persona: aún no sabes su nombre.') + (hs.length ? ' Sabes esto: ' + hs.join('; ') + '.' : ' Aún no sabes nada más.'));
    if (lim(c.prefiere, 80)) L.push('Prefiere que le hables: ' + lim(c.prefiere, 80) + '.');
    L.push(ESTADOS[c.estado] || ESTADOS.sin_grande);
    if (lim(c.saber, 240)) L.push((lim(c.fuente, 40) ? 'Saber (fuente: ' + lim(c.fuente, 40) + '): ' : 'Saber: ') + lim(c.saber, 240) + '.');
    return L.join('\n');
  }
  // Los últimos turnos (como mucho 7, acabando en la persona). La ventana no se corre a cada frase: empieza donde empezó la vez anterior
  // mientras quepa, y cuando no cabe salta a los 3 últimos. Así el motor reaprovecha lo ya leído en vez de releer la charla entera cada vez.
  function ventana(turnos) {
    var n = turnos.length, i = -1;
    if (ancla) for (var k = Math.max(0, n - 7); k < n - 1; k += 1) if ((n - k) % 2 === 1 && String(turnos[k]) === ancla) { i = k; break; }
    if (i < 0) { i = Math.max(0, n - 3); if ((n - i) % 2 === 0) i += 1; }
    ancla = n - i > 1 ? String(turnos[i]) : '';
    return turnos.slice(i);
  }
  function mensajes(turnos, capas) {
    var ms = [{ role: 'system', content: sistema(capas) }], ult = ventana(turnos || []);
    ult.forEach(function (t, i) { ms.push({ role: i % 2 === 0 ? 'user' : 'assistant', content: String(t) }); });
    return ms;
  }

  // ---------- qué mensajes le tocan ----------
  var GRAVE = /\b(?:muert[oa]s?|muerte|morir|morirme|suicid\w*|funeral|entierro|fallec\w*|hospital|urgencias|enferm[oa]\w*|cancer|diagnostic\w*|medico|doctor|medicin\w*|pastillas?|dolor|ansiedad|deprim\w*|triste\w*|llorar|lloro|miedo|panico|angustia|solo|sola|soledad|agobi\w*|abus\w*|maltrat\w*|violen\w*|pega\w*|amenaz\w*|polic\w*|denunci\w*|abogad\w*|divorci\w*|embaraz\w*|aborto|droga\w*|alcohol\w*|banco|tarjeta|contrasen\w*|clave|pin|iban|dni|dinero|prestamo|hipoteca|invertir|bitcoin|vot\w+|elecciones|partido|politic\w*|religion|dios)\b/;
  var IDENTIDAD = /\b(?:quien (?:eres|te (?:ha|hizo|creo|programo))|que eres|como te llamas|quien es (?:tu|el) (?:creador|dueno)|eres (?:un[ao]? )?(?:ia|robot|humano|persona|chatgpt|gemini|pony)|cuantos anos tienes|donde vives|eres (?:chico|chica|hombre|mujer))\b/;
  var ENCARGO = /\b(?:escrib\w+|redact\w+|traduc\w+|resum\w+|program\w+|codigo|poema|cuento|carta|correo|mensaje|lista|recet\w+|busca\w*|investiga|averigua|dime (?:quien|que|cuando|donde|cuanto)|pon(?:me)?|abre|abrir|llama\w*|manda\w*|ruta|mapa|youtube|spotify|whatsapp|sms)\b/;
  function sn(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function apta(texto) {   // la frase limpia si le puede tocar; '' si es grave, pregunta quién es Mía o lleva algo tapado
    var t = sn(texto).replace(/[¿?¡!.,;:]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t || GRAVE.test(t) || IDENTIDAD.test(t) || /\[\.\.tapada\]/.test(texto)) return '';
    return t;
  }
  function vale(texto) {   // lo que contesta ANTES que la nube: encargos, búsquedas, acciones y charla corta
    var t = apta(texto);
    if (!t || t.length > 220) return false;
    if (ENCARGO.test(t)) return true;
    return t.length <= 90;    // charla ligera: frases cortas
  }
  function valeRespaldo(texto) {   // lo que contesta cuando NO hay nube (sin cupo, sin claves, modo privado): todo lo que no sea grave
    var t = apta(texto);
    return !!t && t.length <= 400;
  }

  // ---------- estado ----------
  function movil() { var u = navigator.userAgent || ''; return /Android|iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1); }
  // v201: en iPhone y iPad NO se usa (22/12: en un iPhone real, la app se reinició a los 3 s de empezar a bajarlo y Safari avisó de «problemas
  // repetidos»: no hay memoria para él en el navegador de iOS). Ahí ni se ofrece, ni se baja, ni se carga el motor; Pony sigue con sus reglas y la nube.
  function ios() { if (IOS_F != null) return IOS_F; var u = navigator.userAgent || ''; return /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1); }
  // ¿se puede bajar sin preguntar? Solo si se sabe que es wifi o cable, o es un ordenador. En un móvil sin ese dato (iPhone), se pregunta.
  function redBuena() {
    var c = navigator.connection;
    if (c && c.saveData) return false;
    if (c && c.type) return c.type === 'wifi' || c.type === 'ethernet';
    return !movil();
  }
  function haySitio() {
    if (!navigator.storage || !navigator.storage.estimate) return Promise.resolve(true);
    return navigator.storage.estimate().then(function (e) { return !e || !e.quota || (e.quota - (e.usage || 0)) > M().bytes * 1.3; }).catch(function () { return true; });
  }
  function emitir(f, extra) {
    fase = f; var d = { fase: f, f: avance }; for (var k in (extra || {})) d[k] = extra[k];
    try { window.dispatchEvent(new CustomEvent('mia-cerebro', { detail: d })); } catch (e) {}
  }
  function estado() {
    var a = ajuste();
    return { instalado: !!a.instalado, version: a.version || '', listo: listo, cargando: !!cargando, error: error, bytes: M().bytes, fase: fase, avance: avance,
      quitado: !!a.quitado, apartado: (a.fallos || 0) >= 2 || (a.cortes || 0) >= 3, lento: lentos >= 2, movil: movil(),
      ios: ios(), encendido_ios: !!a.ios_ok, caliente: !!sisCaliente, contestadas: dichas, recuperado: recuperado, soporta: typeof WebAssembly === 'object' && (navigator.deviceMemory == null || navigator.deviceMemory >= 4), wifi: !(navigator.connection && navigator.connection.type === 'cellular') };
  }
  /* Acolchado (iPhone/iPad): las funciones del motor «compat» de más de UMB bytes se rellenan hasta DEST bytes con un bloque que salta por encima de
     «nops» (no se ejecuta nada nuevo). Así el compilador OMG de Safari se las salta y no revienta la memoria. Es la receta del propio bug 304810.
     Mismo método que tools/cerebro/acolchar.py. Con UMB 5000 son unas 520 funciones y el motor pasa de 17 a 91 MB (solo en la memoria del aparato). */
  function acolchar(b, UMB, DEST) {
    function leb(i) { var r = 0, sh = 0, x; do { x = b[i++]; r += (x & 0x7f) * Math.pow(2, sh); sh += 7; } while (x >= 0x80); return [r, i]; }
    function enc(n) { var o = []; for (;;) { var x = n % 128; n = Math.floor(n / 128); if (n) o.push(x | 0x80); else { o.push(x); break; } } return new Uint8Array(o); }
    var i = 8, si = -1, sj = 0, sk = 0, t;
    while (i < b.length) { var id = b[i]; t = leb(i + 1); if (id === 10) { si = i; sj = t[1]; sk = t[1] + t[0]; break; } i = t[1] + t[0]; }
    if (si < 0) throw new Error('motor sin código');
    var nops = new Uint8Array(DEST); nops.fill(1);
    t = leb(sj); var n = t[0], p = t[1], trozos = [], largo = 0, ini = p;
    function echa(x) { trozos.push(x); largo += x.length; }
    for (var f = 0; f < n; f++) {
      t = leb(p); var tam = t[0], q = t[1], e = q + tam;
      if (tam > UMB && tam < DEST) {
        if (p > ini) echa(b.subarray(ini, p));
        var j = q, nl; t = leb(j); nl = t[0]; j = t[1];
        for (var k = 0; k < nl; k++) { t = leb(j); j = t[1] + 1; }
        echa(enc(DEST)); echa(b.subarray(q, j)); echa(new Uint8Array([2, 0x40, 0x0c, 0])); echa(nops.subarray(0, DEST - tam - 5)); echa(new Uint8Array([0x0b])); echa(b.subarray(j, e));
        ini = e;
      }
      p = e;
    }
    if (p > ini) echa(b.subarray(ini, p));
    var cab = enc(n);
    return new Blob([b.subarray(0, si), new Uint8Array([10]), enc(cab.length + largo), cab].concat(trozos, [b.subarray(sk)]), { type: 'application/wasm' });
  }
  // El motor pide «wllama-compat-ios.wasm»: no existe en el servidor; se le entrega el acolchado desde la memoria (no sale a la red). El desvío de
  // fetch solo mira esa dirección y se quita en cuanto el modelo está cargado (soltarMotorIos).
  var NOMBRE_IOS = 'wllama-compat-ios.wasm', padIos = null, fetch0 = null;
  function prepararMotorIos() {
    if (padIos) return Promise.resolve();
    return fetch('motores/wllama/wllama-compat.wasm').then(function (r) { if (!r.ok) throw new Error('No he podido bajar el motor.'); return r.arrayBuffer(); }).then(function (a) {
      padIos = acolchar(new Uint8Array(a), 5000, 160000);
      if (!fetch0) {
        fetch0 = window.fetch;
        window.fetch = function (u) {
          if (padIos && String((u && u.url) || u).indexOf(NOMBRE_IOS) >= 0) return Promise.resolve(new Response(padIos, { status: 200, headers: { 'Content-Type': 'application/wasm' } }));
          return fetch0.apply(this, arguments);
        };
      }
    });
  }
  function soltarMotorIos() { padIos = null; if (fetch0) { window.fetch = fetch0; fetch0 = null; } }
  function motor() {
    if (W) return Promise.resolve(W);
    return import('./motores/wllama/wllama.min.js').then(function (m) {
      if (W) return W;
      W = new m.Wllama({ default: 'motores/wllama/wllama.wasm' }, { suppressNativeLog: true, allowOffline: true });
      W.setCompat({ wasm: 'motores/wllama/' + (ios() ? NOMBRE_IOS : 'wllama-compat.wasm') });   // navegadores sin JSPI o sin SIMD relajado (Safari, Chrome antiguo): versión «compat» alojada aquí, sin CDN
      return W;
    });
  }
  // marca «calculando» (solo iPhone/iPad): si la página muere a media cuenta, al abrir se cuenta como fallo, igual que al cargar
  function marcaCalc(on) { if (!ios()) return; calculando = !!on; if (on && typeof document !== 'undefined' && document.hidden) return; var a = ajuste(); if (on) a.calc = Date.now(); else delete a.calc; guardar(a); }
  // v217 (iPhone/iPad): si la persona cierra la app o la deja en segundo plano mientras carga o lee (son minutos), el iPhone puede cerrarla sin que
  // falte memoria. Eso no es un fallo del cerebro: al esconderse la página se quitan las marcas, y al volver se reponen si sigue trabajando.
  var calculando = false;
  try {
    document.addEventListener('visibilitychange', function () {
      if (!ios()) return; var a = ajuste();
      if (document.hidden) { if (a.calc || a.intento) { if (a.intento) a.intento_pausa = 1; delete a.calc; delete a.intento; guardar(a); } }
      else { if (calculando) a.calc = Date.now(); if (a.intento_pausa && cargando && !listo) a.intento = Date.now(); delete a.intento_pausa; guardar(a); }
    });
  } catch (e) {}
  function enCache(url) {   // ¿está ese modelo entero guardado en el aparato?
    return motor().then(function (w) { return w.cacheManager.list(); }).then(function (l) {
      return (l || []).some(function (e) { return e && e.metadata && e.metadata.originalURL === url && e.size === e.metadata.originalSize; });
    }).catch(function () { return false; });
  }
  // Antes de la primera descarga: el servidor tiene que servir EXACTAMENTE el modelo esperado (mismo tamaño y mismo ETag). Si alguien cambiara el fichero en R2, no se baja.
  function comprobar(url) {
    var m = M(); if (url !== m.url || typeof fetch !== 'function') return Promise.resolve(true);
    return enCache(url).then(function (esta) {
      if (esta) return true;   // ya está en el aparato: no hace falta red
      return fetch(url, { method: 'HEAD', cache: 'no-store' }).then(function (r) {
        if (!r.ok) throw new Error('No he podido comprobar el modelo (' + r.status + ').');
        var et = String(r.headers.get('ETag') || '').replace(/^W\//, '').replace(/"/g, ''), n = parseInt(r.headers.get('Content-Length') || '0', 10);
        if ((m.etag && et !== m.etag) || n !== m.bytes) throw new Error('El modelo del servidor no es el esperado: no lo bajo.');
        return true;
      });
    });
  }
  function soloBajar(url, progreso) {   // lo deja guardado en el aparato sin cargarlo en la memoria (si se corta, sigue donde iba)
    // «bajando» marca que hay una descarga en marcha: si la app se cierra de golpe ahí, al abrir se cuenta un corte; con 3 seguidos ya no se baja sola
    function marca(on) { var a = ajuste(); if (on) a.bajando = Date.now(); else delete a.bajando; guardar(a); }
    return comprobar(url).then(function () { return motor(); }).then(function (w) {
      // v217: antes de bajar o cargar, fuera cualquier cerebro guardado que no sea el vigente ni el que se está usando (pruebas, versiones viejas)
      return limpiarOtros(w, url).then(function () { return w; });
    }).then(function (w) {
      marca(true);
      return w.modelManager.downloadModel(url, { progressCallback: function (p) { if (p && p.total) { avance = p.loaded / p.total; if (progreso) progreso(avance); emitir('bajando'); } } });
    }).then(function () { var a = ajuste(); delete a.bajando; a.cortes = 0; guardar(a); return true; }, function (e) { marca(false); throw e; });
  }
  // Se queda solo lo que hace falta: el modelo vigente, el que se pide ahora y el que está puesto (mientras el nuevo baja). Si la persona lo quitó
  // (o en iPhone no lo ha encendido), no se queda ninguno. Vale para iPhone, Android y ordenador.
  function limpiarOtros(w, url) {
    if (!w || !w.cacheManager) return Promise.resolve();
    var a = ajuste(), nada = a.quitado || (ios() && (!a.ios_ok || (a.fallos || 0) >= 2)), deja   /* iPhone apartado: no se queda ocupando 440 MB; «Volver a probar» lo baja otra vez */ = nada ? [] : [M().url, url, a.instalado ? a.url : ''];
    return w.cacheManager.deleteMany(function (e) { var u = e && e.metadata && e.metadata.originalURL; return !(u && deja.indexOf(u) >= 0); }).catch(function () {});
  }
  // al abrir la app, cuando no toca cargar nada (quitado, apartado, apagado): una vez por versión del modelo, se limpia lo que sobre
  function limpiarAlAbrir() {
    var a = ajuste(), fuera = ios() && (a.fallos || 0) >= 2, marca = M().version + (a.quitado ? ':q' : '') + (fuera ? ':f' : '');
    if (fuera && a.instalado) { a.instalado = false; delete a.url; guardar(a); }
    if (a.limpio === marca) return; a.limpio = marca; guardar(a);
    if (a.quitado || fuera || (ios() && !a.ios_ok)) borrarLeido();
    motor().then(function (m) { return limpiarOtros(m, ''); }).catch(function () {});
  }
  function borrarViejos() {   // con el nuevo ya cargado: fuera los modelos anteriores (y sus trozos a medias)
    if (!W || !W.cacheManager) return;
    W.cacheManager.deleteMany(function (e) { return !(e && e.metadata && e.metadata.originalURL === M().url); }).catch(function () {});
  }
  // lee ya las instrucciones (y lo que sabe de la persona) para que la primera respuesta no tenga que esperarlas
  function capasAhora() { try { if (window.PONY && PONY.capasLocal) return PONY.capasLocal(); } catch (e) {} return { estado: 'sin_grande' }; }
  // Ojo: este modelo solo reaprovecha lo leído si las instrucciones son IGUALES letra a letra (medido). Si cambian (nombre, algo nuevo que sabe,
  // modo privado, internet), hay que volver a leerlas: alDia() lo hace por detrás en cuanto lo nota, para que no le toque a una respuesta.
  /* v216 (iPhone/iPad): leer las instrucciones son unos 2 minutos. Lo ya leído se guarda en el aparato (Cache Storage, una sola copia) y al abrir
     se recupera en vez de releerlo. Vale solo para las mismas instrucciones letra a letra y el mismo modelo; si no, se relee como antes. */
  var LEIDO = 'mia-cerebro-leido', LEIDO_URL = '/_cerebro_leido';
  function huella(sis) { var h = 5381, i; for (i = 0; i < sis.length; i++) h = ((h << 5) + h + sis.charCodeAt(i)) | 0; return M().version + ':' + sis.length + ':' + (h >>> 0); }
  function guardarLeido(sis) {
    if (!ios() || !W || !W.saveSlotState || typeof caches === 'undefined') return Promise.resolve(false);
    return W.saveSlotState(0).then(function (d) {
      if (!d || !d.byteLength) return false;
      return caches.open(LEIDO).then(function (c) { return c.put(LEIDO_URL, new Response(d, { headers: { 'X-Huella': huella(sis), 'Content-Type': 'application/octet-stream' } })); }).then(function () { return true; });
    }).catch(function () { return false; });
  }
  function recuperarLeido(sis) {
    if (!ios() || !W || !W.restoreSlotState || typeof caches === 'undefined') return Promise.resolve(false);
    return caches.open(LEIDO).then(function (c) { return c.match(LEIDO_URL); }).then(function (r) {
      if (!r || r.headers.get('X-Huella') !== huella(sis)) return false;
      return r.arrayBuffer().then(function (b) { return W.restoreSlotState(new Uint8Array(b), 0); }).then(function (n) { return n > 0; });
    }).catch(function () { return false; });
  }
  function borrarLeido() { try { if (typeof caches !== 'undefined') caches.delete(LEIDO).catch(function () {}); } catch (e) {} }
  function calentar(capas) {
    var sis = sistema(capas || capasAhora());
    marcaCalc(true);
    return W.createChatCompletion({ messages: [{ role: 'system', content: sis }, { role: 'user', content: 'hola' }], max_tokens: 1, temperature: 0, stream: false, chat_template_kwargs: { enable_thinking: false } })
      .then(function () { sisCaliente = sis; marcaCalc(false); return guardarLeido(sis); }, function () { marcaCalc(false); return null; });
  }
  // al cargar: si lo leído la última vez sirve para las instrucciones de ahora, se recupera; si no, se lee
  function calentarOrecuperar() {
    var c = capasAhora(), sis = sistema(c);
    marcaCalc(true);
    return recuperarLeido(sis).then(function (ok) { marcaCalc(false); if (ok) { sisCaliente = sis; recuperado = true; return; } return calentar(c); });
  }
  function alDia() {
    if (!listo || !W || ocupado || (typeof document !== 'undefined' && document.hidden)) return;
    var c = capasAhora(); if (sistema(c) === sisCaliente) return;
    ocupado = true; calentar(c).then(function () { ocupado = false; });
  }
  // baja (si falta), carga en la memoria y calienta. «intento» marca que se está cargando: si la app se cierra de golpe ahí (aparato sin memoria),
  // al abrir la vez siguiente se cuenta como fallo, y con dos seguidos no se vuelve a intentar sola.
  function cargarDe(url, progreso) {
    if (listo) return Promise.resolve(true);
    if (cargando) return cargando;
    avance = 0;
    cargando = soloBajar(url, progreso).then(function () {
      var a = ajuste(); a.intento = Date.now(); guardar(a); emitir('cargando');
      if (!ios()) return W.loadModelFromUrl(url, { n_ctx: 1024, useCache: true });
      // iPhone/iPad: motor acolchado y la configuración probada en el aparato (una conversación, lotes de 32, sin tarjeta gráfica)
      return prepararMotorIos().then(function () { return W.loadModelFromUrl(url, { n_ctx: 1024, n_batch: 32, n_parallel: 1, flash_attn: false, n_gpu_layers: 0, useCache: true }); })
        .then(function (x) { soltarMotorIos(); return x; }, function (e) { soltarMotorIos(); throw e; });
    }).then(function () { emitir('calentando'); return calentarOrecuperar(); }).then(function () {
      listo = true; error = ''; lentos = 0;
      if (!reloj && window.PONY && PONY.capasLocal) reloj = setInterval(alDia, 12000);
      var a = ajuste(); a.instalado = true; a.activo = true; a.url = url; a.fallos = 0; delete a.intento;
      if (url === M().url) { a.version = M().version; delete a.nueva; }
      guardar(a);
      if (url === M().url) borrarViejos();
      return true;
    }).catch(function (e) {
      error = String((e && e.message) || e).slice(0, 160); listo = false;
      var a = ajuste(); delete a.intento; guardar(a);   // un fallo normal (sin red, descarga cortada) no cuenta como cuelgue: se reintenta al abrir otra vez
      return false;
    }).then(function (ok) { cargando = null; emitir(ok ? 'listo' : 'error'); return ok; });
    return cargando;
  }
  // a mano (botón de Ajustes o «sí» en la tarjeta). op.sinCargar: solo lo deja bajado (Ajustes abierto en otra pestaña: lo cargará la app al abrirse)
  function bajar(progreso, op) {
    if (!estado().soporta) return Promise.resolve(false);
    var a = ajuste(); a.activo = true; a.fallos = 0; a.cortes = 0; delete a.quitado; delete a.calc; if (ios()) a.ios_ok = 1; guardar(a);
    if (op && op.sinCargar) {
      return soloBajar(M().url, progreso).then(function () { var b = ajuste(); b.instalado = true; b.url = M().url; b.version = M().version; guardar(b); emitir('bajado'); return true; })
        .catch(function (e) { error = String((e && e.message) || e).slice(0, 160); emitir('error'); return false; });
    }
    return cargarDe(M().url, progreso);
  }
  function quitar() {
    var a = ajuste(); a.activo = false; a.instalado = false; a.quitado = true; delete a.url; delete a.version; delete a.nueva; delete a.intento; delete a.calc; delete a.ios_ok; guardar(a);
    listo = false; ancla = ''; sisCaliente = ''; clearInterval(reloj); reloj = 0; borrarLeido();
    var w = W; W = null;
    return (w ? Promise.resolve().then(function () { return w.exit(); }).catch(function () {}).then(function () { return w.cacheManager.clear(); }) : motor().then(function (m) { return m.cacheManager.clear(); }))
      .catch(function () {}).then(function () { emitir('quitado'); });
  }
  // Al abrir la app (lo llama mia_web.js; Ajustes no, para no cargarlo dos veces). Devuelve qué ha decidido:
  // 'cargar' (ya estaba), 'bajar' (lo baja sola), 'preguntar' (móvil sin saber si hay wifi: que decida la persona), 'no'.
  function arrancar() {
    var a = ajuste(), MO = M();
    if (ios() && !a.ios_ok) { limpiarAlAbrir(); return Promise.resolve('no'); }   // en iPhone/iPad solo si la persona lo encendió en Ajustes (en pruebas)
  // en iPhone/iPad solo si la persona lo encendió en Ajustes (en pruebas): ni se baja solo ni se pregunta
    if (a.intento_pausa) { delete a.intento_pausa; guardar(a); }
    if (a.calc) { a.fallos = (a.fallos || 0) + 1; delete a.calc; guardar(a); }
    if (a.intento) { a.fallos = (a.fallos || 0) + 1; delete a.intento; guardar(a); }
    if (a.bajando) { a.cortes = (a.cortes || 0) + 1; delete a.bajando; guardar(a); }
    if (a.quitado || (a.fallos || 0) >= 2 || (a.cortes || 0) >= 3 || !estado().soporta || listo || cargando) { if (!listo && !cargando) limpiarAlAbrir(); return Promise.resolve('no'); }
    if (a.instalado && a.activo === false) { limpiarAlAbrir(); return Promise.resolve('no'); }
    var viejo = a.instalado && a.url && a.url !== MO.url && a.nueva !== MO.version ? a.url : '';
    return enCache(viejo || MO.url).then(function (esta) {
      if (esta && !viejo) { cargarDe(MO.url); return 'cargar'; }
      if (esta && viejo) {   // hay modelo nuevo: se usa el que hay y el nuevo baja por detrás; se estrena al abrir la app la próxima vez
        cargarDe(viejo).then(function () {
          if (!redBuena()) return;
          haySitio().then(function (si) { if (si) soloBajar(MO.url).then(function () { var b = ajuste(); b.nueva = MO.version; guardar(b); emitir('nueva'); }).catch(function () {}); });
        });
        return 'cargar';
      }
      if (a.instalado) { a.instalado = false; delete a.url; delete a.nueva; guardar(a); }   // el aparato borró lo guardado: como si no estuviera
      return haySitio().then(function (si) {
        if (!si) return 'no';
        if (ios()) { cargarDe(MO.url); return 'bajar'; }   // la persona ya dijo que sí en Ajustes
        if (!redBuena()) { emitir('preguntar'); return 'preguntar'; }
        var b = ajuste(); b.activo = true; guardar(b);
        emitir('bajando', { empieza: 1 }); cargarDe(MO.url); return 'bajar';
      });
    }).catch(function () { return 'no'; });
  }

  // ---------- contestar ----------
  function sinPensar(r) { return String(r || '').replace(/<think>[\s\S]*?<\/think>/g, '').replace(/<think>[\s\S]*$/, ''); }
  function mala(r) {   // lo que nunca se da por bueno, ni en la primera frase ni en la respuesta entera
    if (/^\s*lo busco\b/i.test(r)) return true;                     // «lo busco»: lo hace el camino de siempre (cerebro grande + búsqueda)
    if (/(.{12,})\1{2,}/.test(r)) return true;                        // se repite en bucle
    if (/\b(?:ya (?:lo )?he (?:abierto|llamado|mandado|enviado)|hecho[.!])/i.test(r)) return true;   // no dice «hecho»: la app pregunta antes
    if (/\b(?:me dijiste|me contaste|recuerdo que)\b/i.test(r)) return true;   // no inventa recuerdos
    return false;
  }
  function filtrar(r) {
    r = sinPensar(r).trim();
    if (r.length < 2 || r.length > 600 || mala(r)) return null;
    return r;
  }
  // si se quedó a medias (tope de trozos o de tiempo), se corta en la última frase entera
  function enteras(r) {
    r = sinPensar(r).trim();
    if (/(?:[.!?…»"”)]|\]\])$/.test(r)) return r;
    var m = r.match(/^[\s\S]*[.!?…](?=\s)/);
    return m && m[0].trim().length >= 12 ? m[0].trim() : r;
  }
  // primera frase entera (para decirla ya): al menos 18 letras, acabada en punto y con algo detrás, y sin marcas a medias
  function primeraFrase(acum) {
    var r = sinPensar(acum).replace(/^\s+/, '');
    if (r.length < 3 || /^lo\s*(?:b(?:u(?:s(?:c(?:o)?)?)?)?)?$/i.test(r)) return '';
    var m = r.match(/^[\s\S]{18,}?[.!?…](?=\s)/); if (!m) return '';
    var f = m[0].trim();
    return /\[\[|\]\]/.test(f) || mala(f) ? '' : f;
  }
  // op.alPrimera(frase): se llama una vez, en cuanto hay una primera frase buena; desde ahí la respuesta ya no se retira.
  // op.respaldo: no hay nube; le toca todo lo que no sea grave.
  function contestar(texto, turnos, capas, op) {
    op = op || {};
    var a = ajuste();
    if (!a.activo || !listo || !W || ocupado || lentos >= 2 || !(op.respaldo ? valeRespaldo(texto) : vale(texto))) return Promise.resolve(null);
    var sis = sistema(capas), frio = sis !== sisCaliente;   // frío: le toca releer las instrucciones; si no llega a tiempo no cuenta como aparato lento
    // iPhone/iPad: releer las instrucciones son unos 2 minutos; en frío no le toca (contesta el camino de siempre) y se pone a releerlas por detrás
    if (frio && ios()) { setTimeout(alDia, 50); return Promise.resolve(null); }
    ocupado = true; marcaCalc(true);
    var ctl = typeof AbortController === 'function' ? new AbortController() : null, fin = false, acum = '', dicha = '', t1, t2;
    function resultado(cortada) {
      var r = filtrar(cortada ? enteras(acum) : acum);
      if (r) r = enteras(r);
      if (!r && dicha) r = dicha;                                    // lo ya dicho no se retira
      if (r && dicha && r.indexOf(dicha) !== 0) r = dicha;
      if (r) { dichas++; try { window.dispatchEvent(new CustomEvent('mia-cerebro', { detail: { fase: fase, f: avance, contestadas: dichas } })); } catch (e) {} }   // v219: Ajustes refresca el contador al contestar
      return r ? { reply: r, emotion: 'hablando' } : null;
    }
    return new Promise(function (res) {
      function acabar(x) { if (fin) return; fin = true; clearTimeout(t1); clearTimeout(t2); res(x); }
      t1 = setTimeout(function () { if (fin || dicha) return; if (!frio) lentos++; if (ctl) ctl.abort(); acabar(null); }, LIMITE_MS);
      t2 = setTimeout(function () { if (fin) return; if (ctl) ctl.abort(); acabar(resultado(true)); }, TOTAL_MS);
      W.createChatCompletion({
        messages: mensajes((turnos || []).concat([texto]), capas), max_tokens: 80, temperature: 0.6, top_p: 0.9, stream: true,
        chat_template_kwargs: { enable_thinking: false }, abortSignal: ctl ? ctl.signal : undefined,
        onData: function (ch) {
          var c = ch && ch.choices && ch.choices[0], d = c && (c.delta || c.message), t = d && d.content;
          if (!t || fin) return;
          acum += t;
          if (!dicha && op.alPrimera) { var p = primeraFrase(acum); if (p) { dicha = p; try { op.alPrimera(p); } catch (e) {} } }
        }
      }).then(function () { ocupado = false; sisCaliente = sis; marcaCalc(false); if (!fin) { lentos = 0; acabar(resultado(false)); } },
              function () { ocupado = false; sisCaliente = ''; marcaCalc(false); acabar(dicha ? resultado(true) : null); });
    });
  }

  // medida de velocidad (diagnóstico para probar en un móvil): una respuesta sin tope de tiempo; devuelve ms, ms hasta el primer trozo, caracteres y la respuesta cruda
  function medir(texto, tokens) {
    if (!listo || !W) return Promise.resolve({ error: 'no está cargado' });
    var t0 = Date.now(), t1 = 0, r = '';
    return W.createChatCompletion({ messages: mensajes([texto || 'hola mía, qué tal estás'], capasAhora()), max_tokens: tokens || 40, temperature: 0.6, stream: true, chat_template_kwargs: { enable_thinking: false },
      onData: function (ch) { var c = ch && ch.choices && ch.choices[0], d = c && (c.delta || c.message); if (d && d.content) { if (!t1) t1 = Date.now() - t0; r += d.content; } } })
      .then(function () { return { ms: Date.now() - t0, primer_ms: t1, chars: r.length, respuesta: r, hilos: W.getNumThreads ? W.getNumThreads() : 1, aislado: !!self.crossOriginIsolated, nucleos: navigator.hardwareConcurrency }; })
      .catch(function (e) { return { ms: Date.now() - t0, error: String((e && e.message) || e) }; });
  }

  window.CEREBRO_LOCAL = { estado: estado, arrancar: arrancar, bajar: bajar, quitar: quitar, vale: vale, valeRespaldo: valeRespaldo, contestar: contestar, medir: medir, sistema: sistema, mensajes: mensajes, modelo: MODELO,
    _t: { acolchar: acolchar, forzarIos: function (v) { IOS_F = v; }, primeraFrase: primeraFrase, enteras: enteras, filtrar: filtrar, ventana: ventana, redBuena: redBuena, ajuste: ajuste } };
})();
