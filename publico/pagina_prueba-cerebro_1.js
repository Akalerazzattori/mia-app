
/* v201: prueba del cerebro propio a solas (diagnóstico; no forma parte de la app). Cada paso se apunta en el aparato ANTES de darlo,
   para que, si el navegador mata la página por memoria, al volver se sepa en cuál fue. No envía nada a ningún sitio. */
(function () {
  var CL = 'prueba_cerebro', M = window.CEREBRO_LOCAL.modelo, W = null;
  function $(i) { return document.getElementById(i); }
  function lee() { try { return JSON.parse(localStorage.getItem(CL) || '{}') || {}; } catch (e) { return {}; } }
  function pon(o) { try { localStorage.setItem(CL, JSON.stringify(o)); } catch (e) {} }
  function hora() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2); }
  function apunta(t) { var o = lee(); o.log = (o.log || []).concat([hora() + ' ' + t]).slice(-160); pon(o); pinta(); }
  function paso(n) { var o = lee(); o.paso = n; pon(o); }
  function pinta() { $('log').textContent = (lee().log || []).join('\n'); }
  function mb(n) { return Math.round(n / 1048576) + ' MB'; }
  // v212: acolchado hecho en el propio aparato (mismo método que tools/cerebro/acolchar.py): así se pueden probar umbrales más bajos sin
  // subir motores de 40-100 MB. El motor pide «wllama-compat-cNNNN.wasm» y se le entrega el acolchado desde la memoria (no sale a la red).
  var PADS = {}, fetch0 = window.fetch;
  window.fetch = function (u) { var m = /wllama-compat-(c\d+)\.wasm/.exec(String((u && u.url) || u)); if (m && PADS[m[1]]) return Promise.resolve(new Response(PADS[m[1]], { status: 200, headers: { 'Content-Type': 'application/wasm' } })); return fetch0.apply(this, arguments); };
  function acolchar(b, UMB, DEST) {
    function leb(i) { var r = 0, sh = 0, x; do { x = b[i++]; r += (x & 0x7f) * Math.pow(2, sh); sh += 7; } while (x >= 0x80); return [r, i]; }
    function enc(n) { var o = []; for (;;) { var x = n % 128; n = Math.floor(n / 128); if (n) o.push(x | 0x80); else { o.push(x); break; } } return new Uint8Array(o); }
    var i = 8, si = -1, sj = 0, sk = 0, t;
    while (i < b.length) { var id = b[i]; t = leb(i + 1); if (id === 10) { si = i; sj = t[1]; sk = t[1] + t[0]; break; } i = t[1] + t[0]; }
    if (si < 0) throw new Error('wasm sin código');
    var nops = new Uint8Array(DEST); nops.fill(1);
    t = leb(sj); var n = t[0], p = t[1], trozos = [], largo = 0, hechas = 0, ini = p;
    function echa(x) { trozos.push(x); largo += x.length; }
    for (var f = 0; f < n; f++) {
      t = leb(p); var tam = t[0], q = t[1], e = q + tam;
      if (tam > UMB && tam < DEST) {
        if (p > ini) echa(b.subarray(ini, p));
        var j = q, nl; t = leb(j); nl = t[0]; j = t[1];
        for (var k = 0; k < nl; k++) { t = leb(j); j = t[1] + 1; }
        var rel = DEST - tam - 5;
        echa(enc(DEST)); echa(b.subarray(q, j)); echa(new Uint8Array([2, 0x40, 0x0c, 0])); echa(nops.subarray(0, rel)); echa(new Uint8Array([0x0b])); echa(b.subarray(j, e));
        hechas++; ini = e;
      }
      p = e;
    }
    if (p > ini) echa(b.subarray(ini, p));
    var cab = enc(n);
    return { n: hechas, blob: new Blob([b.subarray(0, si), new Uint8Array([10]), enc(cab.length + largo), cab].concat(trozos, [b.subarray(sk)]), { type: 'application/wasm' }) };
  }
  function preparaMotor() {
    var m = /wllama-compat-(c(\d+))\.wasm/.exec(COMPAT || ''); if (!m || PADS[m[1]]) return Promise.resolve();
    return fetch0('motores/wllama/wllama-compat.wasm').then(function (r) { return r.arrayBuffer(); }).then(function (a) {
      var r = acolchar(new Uint8Array(a), +m[2], 160000); PADS[m[1]] = r.blob; apunta('   Motor retocado en el aparato: ' + r.n + ' funciones, ' + mb(r.blob.size));
    });
  }
  function motor() { return W ? Promise.resolve(W) : preparaMotor().then(motor0); }
  function motor0() {
    if (W) return Promise.resolve(W);
    return import('./motores/wllama/wllama.min.js').then(function (m) {
      // v204: lo que va diciendo el motor por dentro se apunta en el aparato línea a línea: si la página muere, al volver se ve lo último que hizo
      var reg = function () { var t = Array.prototype.slice.call(arguments).map(function (x) { if (x && typeof x === 'object') { try { return (x.message ? x.message + ' ' : '') + JSON.stringify(x); } catch (e) { return String(x); } } return String(x); }).join(' ').replace(/\s+/g, ' ').slice(0, 170); if (!t) return; var o = lee(); o.motor = (o.motor || []).concat([t]).slice(-30); pon(o); };
      W = new m.Wllama({ default: 'motores/wllama/wllama.wasm' }, { suppressNativeLog: false, allowOffline: true, logger: { debug: reg, log: reg, warn: reg, error: reg } });
      W.setCompat({ wasm: 'motores/wllama/' + (COMPAT || 'wllama-compat.wasm') });
      return W;
    });
  }
  function aparato() {
    var n = navigator, l = ['Aparato: ' + n.userAgent, 'Núcleos: ' + (n.hardwareConcurrency || '?') + ' · memoria que dice tener: ' + (n.deviceMemory ? n.deviceMemory + ' GB' : 'no lo dice') +
      ' · tarjeta gráfica web: ' + (n.gpu ? 'sí' : 'no') + ' · JSPI: ' + (WebAssembly.Suspending ? 'sí' : 'no') + ' · aislada: ' + (self.crossOriginIsolated ? 'sí' : 'no')];
    apunta(l[0]); apunta(l[1]);
    if (n.storage && n.storage.estimate) return n.storage.estimate().then(function (e) { apunta('Sitio: usado ' + mb(e.usage || 0) + ' de ' + mb(e.quota || 0)); }).catch(function () {});
    return Promise.resolve();
  }
  var CTX = 1024, SOLO_MEM = 0, COMPAT = '';
  // v207: modelos de prueba, en el mismo almacén que el de verdad. «mini»: diccionario recortado y solo 4 de las 24 capas (181 MB): contesta
  // tonterías, solo sirve para ver si el motor calcula en este aparato cuando sobra memoria. «poda»: el modelo entero con el diccionario
  // recortado a escritura latina y emojis (440 MB): contesta igual que el de verdad.
  var OTROS = { mini: { f: 'mia-v3-mini.gguf', mb: 181, n: 'modelo PEQUEÑO de prueba (contesta tonterías, es normal)' }, poda: { f: 'mia-v3-poda.gguf', mb: 440, n: 'modelo RECORTADO (el de verdad con menos diccionario)' } }, CUAL = '';
  function urlM() { return CUAL ? M.url.replace(/[^\/]+$/, OTROS[CUAL].f) : M.url; }
  function prueba() {
    botones(true); var t0 = Date.now(), ult = -1;
    apunta('— Empieza la prueba' + (CTX === 64 ? ' (MÍNIMA: solo procesador, 1 conversación, contexto 512, lotes de 32, sin atención rápida)' : CTX === 256 ? ' (SOLO PROCESADOR, sin tarjeta gráfica)' : ' (normal, con tarjeta gráfica si la hay)') + (CUAL ? ' · ' + OTROS[CUAL].n : '') + ' —');
    aparato().then(function () { paso('motor'); apunta('1/5 Cargando el motor…'); return motor(); })
    .then(function (w) {
      paso('bajar'); apunta('2/5 Bajando el modelo (' + (CUAL ? OTROS[CUAL].mb : 535) + ' MB)…'); t0 = Date.now();
      return w.modelManager.downloadModel(urlM(), { progressCallback: function (p) {
        if (!p || !p.total) return; var d = Math.floor(p.loaded / p.total * 10);
        if (d !== ult) { ult = d; apunta('   bajado ' + d * 10 + ' %'); }
      } });
    }).then(function () {
      apunta('   ✓ bajado en ' + Math.round((Date.now() - t0) / 1000) + ' s');
      paso('cargar'); apunta('3/5 Cargándolo en la memoria (aquí es donde puede faltar memoria)…'); t0 = Date.now();
      var o = lee(); o.motor = []; pon(o);
      // v205: «solo procesador» = n_gpu_layers 0 (el motor no toca la tarjeta gráfica). En el iPhone 13 mini el modelo cargaba bien y la página
      // moría en el primer cálculo, justo tras reservar la memoria de la tarjeta gráfica (WebGPU).
      // v206: en el iPhone también moría sin tarjeta gráfica, en el primer cálculo. La «mínima» quita todo lo que gasta memoria de más: una sola
      // conversación a la vez (el motor reserva 4 por defecto: 77 MB de memoria recurrente), contexto 512, lotes de 32 y sin «flash attention».
      return W.loadModelFromUrl(urlM(), CTX === 64 ? { n_ctx: 512, n_batch: 32, n_parallel: 1, flash_attn: false, n_gpu_layers: 0, useCache: true } : CTX === 256 ? { n_ctx: 1024, n_gpu_layers: 0, useCache: true } : { n_ctx: 1024, useCache: true });
    }).then(function () {
      apunta('   ✓ cargado en ' + Math.round((Date.now() - t0) / 1000) + ' s · hilos: ' + (W.getNumThreads ? W.getNumThreads() : 1) + ' · tarjeta gráfica: ' + ((lee().motor || []).join(' ').indexOf('WebGPU') >= 0 ? 'sí la usa' : 'no la usa'));
      if (SOLO_MEM) { paso('memcar'); medir(1); return new Promise(function () {}); }
      paso('uno'); apunta('4/5 Primer cálculo, el más pequeño (una sola palabra)…'); t0 = Date.now();
      return W.createChatCompletion({ messages: [{ role: 'user', content: 'hola' }], max_tokens: 1, temperature: 0, stream: false, chat_template_kwargs: { enable_thinking: false } });
    }).then(function () {
      apunta('   ✓ hecho en ' + Math.round((Date.now() - t0) / 100) / 10 + ' s');
      paso('leer'); apunta('     Leyendo sus instrucciones…'); t0 = Date.now();
      return W.createChatCompletion({ messages: CEREBRO_LOCAL.mensajes(['hola'], { estado: 'sin_grande' }), max_tokens: 1, temperature: 0, stream: false, chat_template_kwargs: { enable_thinking: false } });
    }).then(function () {
      apunta('   ✓ leídas en ' + Math.round((Date.now() - t0) / 100) / 10 + ' s');
      paso('hablar'); apunta('5/5 Le pregunto «hola mía, qué tal estás»…'); t0 = Date.now(); var t1 = 0, r = '';
      return W.createChatCompletion({ messages: CEREBRO_LOCAL.mensajes(['hola mía, qué tal estás'], { estado: 'sin_grande' }), max_tokens: 40, temperature: 0.6, stream: true, chat_template_kwargs: { enable_thinking: false },
        onData: function (ch) { var c = ch && ch.choices && ch.choices[0], d = c && (c.delta || c.message); if (d && d.content) { if (!t1) t1 = Date.now() - t0; r += d.content; } } })
        .then(function () { apunta('   ✓ contesta: «' + r.trim() + '»'); apunta('   primera palabra a los ' + t1 + ' ms · respuesta entera a los ' + (Date.now() - t0) + ' ms'); });
    }).then(function () { paso('fin'); apunta(CUAL === 'mini' ? '✓✓ PRUEBA SUPERADA con el modelo pequeño: el motor SÍ calcula en este aparato cuando sobra memoria.' : '✓✓ PRUEBA SUPERADA: este aparato puede con el cerebro a solas.'); botones(false); })
    .catch(function (e) { apunta('✗ FALLO en el paso «' + (lee().paso || '?') + '»: ' + String((e && e.message) || e).slice(0, 300)); var m = lee().motor || []; if (m.length) apunta('Lo último del motor:\n   ' + m.slice(-8).join('\n   ')); paso('error'); botones(false); });
  }
  // v208: «escalera». En el iPhone el modelo pequeño calculó una palabra y murió al leer las instrucciones (276 trozos). Aquí se sube poco a
  // poco y se apunta cada escalón ANTES de darlo y con su tiempo: escribir 40 trozos de uno en uno, y leer textos de 8, 30, 100 y 276 trozos.
  // El lote (cuántos trozos calcula de golpe) se elige con el botón: 2, 8 o 32 (con 1 el motor se niega a cargar).
  function escalera(cual, lote) {
    CUAL = cual; botones(true); var t0 = 0, ult = -1;
    function esc(n, t) { paso('esc:' + n); apunta(t); t0 = Date.now(); }
    function seg() { return Math.round((Date.now() - t0) / 100) / 10 + ' s'; }
    function hecho(corto, mas) { var x = seg(); apunta('      ✓ ' + (mas || '') + x); var o = lee(); if (o.plan) { o.plan.t = (o.plan.t || []).concat([corto + ' ' + x]); pon(o); } }
    function leer(pal) {
      return function () {
        esc('leer ' + pal + ' palabras', '   Leo un texto de ' + pal + ' palabras…'); var tx = []; for (var i = 0; i < pal; i++) tx.push(['casa', 'mesa', 'gato', 'sol', 'pan'][i % 5]);
        return W.createChatCompletion({ messages: [{ role: 'user', content: tx.join(' ') }], max_tokens: 1, temperature: 0, stream: false, chat_template_kwargs: { enable_thinking: false } }).then(function () { hecho('leer ' + pal); });
      };
    }
    apunta('— Escalera · ' + OTROS[cual].n + ' · lote ' + lote + ' —');
    return aparato().then(function () { paso('esc:arrancar el motor'); return motor(); })
    .then(function (w) { paso('esc:bajar el modelo'); apunta('   Bajando (' + OTROS[cual].mb + ' MB)…'); return w.modelManager.downloadModel(urlM(), { progressCallback: function (p) { if (!p || !p.total) return; var d = Math.floor(p.loaded / p.total * 4); if (d !== ult) { ult = d; apunta('   bajado ' + d * 25 + ' %'); } } }); })
    .then(function () { esc('cargar el modelo', '   Cargando…'); var o = lee(); o.motor = []; pon(o); return W.loadModelFromUrl(urlM(), { n_ctx: 512, n_batch: lote, n_parallel: 1, flash_attn: false, n_gpu_layers: 0, useCache: true }); })
    .then(function () { hecho('cargar'); esc('calcular una palabra', '   Una palabra…');
      return W.createChatCompletion({ messages: [{ role: 'user', content: 'hola' }], max_tokens: 1, temperature: 0, stream: false, chat_template_kwargs: { enable_thinking: false } }); })
    .then(function () { hecho('1 palabra'); esc('escribir 40 trozos', '   Escribo 40 trozos de uno en uno…'); var n = 0;
      return W.createChatCompletion({ messages: [{ role: 'user', content: 'cuenta del uno al cien' }], max_tokens: 40, temperature: 0.8, stream: true, chat_template_kwargs: { enable_thinking: false },
        onData: function () { n++; if (n % 5 === 0) { apunta('      ' + n + ' trozos · ' + seg()); paso('esc:escribir (iba por el trozo ' + n + ', ' + seg() + ')'); } } }).then(function () { hecho('escribir ' + n, n + ' trozos en '); }); })
    .then(leer(8)).then(leer(30)).then(leer(100))
    .then(function () { esc('leer sus instrucciones', '   Leo sus instrucciones (276 trozos)…');
      return W.createChatCompletion({ messages: CEREBRO_LOCAL.mensajes(['hola'], { estado: 'sin_grande' }), max_tokens: 1, temperature: 0, stream: false, chat_template_kwargs: { enable_thinking: false } }); })
    .then(function () { hecho('instrucciones'); esc('contestar de verdad', '   Contesto a «hola mía, qué tal estás»…'); var n = 0, t1 = 0;
      return W.createChatCompletion({ messages: CEREBRO_LOCAL.mensajes(['hola mía, qué tal estás'], { estado: 'sin_grande' }), max_tokens: 30, temperature: 0.6, stream: true, chat_template_kwargs: { enable_thinking: false },
        onData: function () { n++; if (!t1) t1 = Date.now() - t0; if (n % 5 === 0) paso('esc:contestar (iba por el trozo ' + n + ', ' + seg() + ')'); } }).then(function () { hecho('contestar ' + n + ' (1ª a los ' + Math.round(t1 / 100) / 10 + ' s)', n + ' trozos en '); }); })
    .then(function () { paso('fin'); apunta('✓✓ ESCALERA SUPERADA (' + cual + ', lote ' + lote + ').'); botones(false); return ''; })
    .catch(function (e) { var er = String((e && e.message) || e).slice(0, 120); apunta('✗ FALLO en «' + String(lee().paso || '?').replace('esc:', '') + '»: ' + er); var m = lee().motor || []; if (m.length) apunta('Lo último del motor:\n   ' + m.slice(-8).join('\n   ')); var d = String(lee().paso || '?').replace('esc:', ''); paso('error'); botones(false); return 'error en «' + d + '»: ' + er; });
  }
  [['e1', 'mini', 2], ['e2', 'mini', 8], ['e3', 'mini', 32], ['e4', 'poda', 2]].forEach(function (x) { $(x[0]).addEventListener('click', function () { var o = lee(); delete o.plan; pon(o); COMPAT = ''; escalera(x[1], x[2]); }); });
  // v208: UN solo botón. Hace las cuatro escaleras seguidas y, si la página se reinicia a media prueba, al volver a cargarse lo apunta y sigue
  // sola con la siguiente. Si la primera (modelo pequeño, de 2 en 2) no pasa, las demás no aportan nada y se acaba ahí (menos reinicios).
  // v209: el fallo encaja con el WebKit bug 304810 (abierto, reproducido en Safari 26.6.1 / iOS 26.6.2): en los módulos hechos con «Asyncify»
  // (nuestro motor «compat», el que usa Safari porque no tiene JSPI) el compilador rápido de Safari (OMG) gasta gigas al compilar funciones
  // grandes y iOS mata la página unos segundos después de empezar a calcular. Arreglo que dan allí: rellenar esas funciones hasta 160 000
  // bytes para que OMG se las salte. Dos motores así: a40 (las de más de 40 KB, 8 funciones) y a20 (las de más de 20 KB, 46 funciones).
  // Plan: modelo pequeño con a40; si no pasa, con a20; y con el que pase, el modelo recortado. PLAN: [modelo, lote, etiqueta, motor].
  // v212: en el iPhone el modelo pequeño pasó entero con el motor B (a20) y el recortado aguantó más pero cayó al leer 100 palabras y
  // escribía a 1,6 s por trozo. Se prueba el recortado con el motor más acolchado: C (funciones de más de 10 KB) y, si cae, D (más de 5 KB).
  // v213: en el iPhone el motor C (10 KB) cayó al leer 100 palabras y el D (5 KB) llegó más lejos que ninguno (leyó 100 palabras en 12 s);
  // su último reinicio lo provocó Marc sin querer porque la página parecía parada. Se prueba solo el D y se enseña un contador vivo.
  var PLAN = [['poda', 32, 'Recortado · motor D', 'wllama-compat-c5000.wasm']];
  function toca(pl) { return true; }
  var T_PASO = Date.now(), P_ULT = '';
  setInterval(function () {
    var o = lee(); if (!o.plan || !o.plan.curso) return;
    var ps = String(o.paso || '').replace('esc:', '').replace(/ \(iba.*$/, ''); if (ps !== P_ULT) { P_ULT = ps; T_PASO = Date.now(); }
    $('aviso').textContent = '⏳ Trabajando: «' + ps + '» · ' + Math.round((Date.now() - T_PASO) / 1000) + ' s. Es normal que un paso tarde hasta un minuto. No toques nada ni recargues. Si la página se reinicia sola, vuelve a abrir este enlace y sigue sola.';
  }, 1000);
  function resumen() { var r = (lee().plan || {}).res || []; $('resumen').textContent = r.join('\n'); $('caja').className = r.length ? '' : 'oculto'; }
  function liberar() { var w = W; W = null; try { return w && w.exit ? Promise.resolve(w.exit()).catch(function () {}) : Promise.resolve(); } catch (e) { return Promise.resolve(); } }
  function sigue() {
    var o = lee(), pl = o.plan; if (!pl) return;
    while (pl.i < PLAN.length && !toca(pl)) pl.i++;
    if (pl.i >= PLAN.length) {
      pl.fin = 1; delete pl.curso; pon(o); resumen(); botones(false);
      $('aviso').textContent = 'Prueba terminada. Pulsa «Copiar el resultado» y pégaselo a Claude.'; return;
    }
    var v = PLAN[pl.i]; COMPAT = v[3];
    pl.curso = 1; pl.t = []; pl.motor = COMPAT; pon(o); botones(true);
    $('aviso').textContent = 'Probando… No toques nada. Si la página se reinicia o sale un aviso de error, vuelve a abrir este enlace: sigue sola.';
    escalera(v[0], v[1]).then(function (mal) { cierra(mal ? '✗ ' + mal : '✓ superada', 800); });
  }
  function cierra(txt, espera) {
    var o = lee(), pl = o.plan; if (!pl || pl.i >= PLAN.length) return;
    pl.res.push(PLAN[pl.i][2] + ': ' + (pl.t || []).join(' · ') + ' → ' + txt);
    pl.ok = pl.ok || []; pl.ok[pl.i] = txt.indexOf('✓') === 0 ? 1 : 0;
    pl.i++; delete pl.curso; pl.t = []; pon(o); resumen();
    liberar().then(function () { setTimeout(sigue, espera); });
  }
  $('todo').addEventListener('click', function () {
    var o = lee(); o.log = []; o.motor = []; delete o.mem; o.paso = '';
    o.plan = { i: 0, ok: [], res: [((navigator.userAgent.match(/(iPhone|iPad|Android|Macintosh|Windows|Linux)[^;)]*/) || ['?'])[0] + ' · ' + ((navigator.userAgent.match(/Version\/[\d.]+|Chrome\/[\d.]+/) || [''])[0]) + (window.WebAssembly && WebAssembly.Suspending ? ' · OJO: este navegador no usa el motor de iPhone' : ''))], t: [] };
    pon(o); pinta(); resumen(); sigue();
  });
  $('copiar2').addEventListener('click', function () {
    var t = ((lee().plan || {}).res || []).join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { $('copiar2').textContent = 'Copiado ✓'; }, function () { $('copiar2').textContent = 'No he podido copiar: haz una captura'; });
    else $('copiar2').textContent = 'No he podido copiar: haz una captura';
  });
  function botones(q) { ['todo', 'ir', 'ir2', 'ir3', 'mem2', 'medir', 'ir4', 'ir5', 'e1', 'e2', 'e3', 'e4'].forEach(function (i) { $(i).disabled = q; }); }
  $('ir4').addEventListener('click', function () { CUAL = 'mini'; CTX = 64; SOLO_MEM = 0; prueba(); });
  $('ir5').addEventListener('click', function () { CUAL = 'poda'; CTX = 64; SOLO_MEM = 0; prueba(); });
  $('ir').addEventListener('click', function () { CUAL = ''; CTX = 1024; SOLO_MEM = 0; prueba(); });
  $('ir2').addEventListener('click', function () { CUAL = ''; CTX = 256; SOLO_MEM = 0; prueba(); });
  $('ir3').addEventListener('click', function () { CUAL = ''; CTX = 64; SOLO_MEM = 0; prueba(); });
  // v206: cuánta memoria queda libre CON el modelo ya cargado (sin calcular nada). Si queda mucha, el fallo no es de memoria.
  $('mem2').addEventListener('click', function () { CUAL = ''; CTX = 64; SOLO_MEM = 1; prueba(); });
  // v204: cuánta memoria deja el navegador de verdad. Se mide dentro de un «trabajador» (como el motor) y con datos al azar: en la v203 se
  // rellenaba con un dato repetido y el iPhone lo comprime sin gastar memoria, así que salían 3000 MB falsos. Va de 50 en 50 MB y se apunta
  // cada escalón ANTES de pedir el siguiente; si la página muere, al volver se sabe hasta dónde llegó.
  function medir(conModelo) {
    botones(true);
    apunta(conModelo === 1 ? '— Mido cuánta memoria queda libre con el modelo ya cargado —' : '— Mido la memoria de verdad (datos que no se comprimen, dentro de un trabajador) —');
    var cod = 'var mem=null,P=65536,E=800,x=88172645;onmessage=function(){try{if(!mem)mem=new WebAssembly.Memory({initial:1,maximum:65536});var a=mem.grow(E)*P,u=new Uint32Array(mem.buffer,a,E*P/4);' +
      'for(var i=0;i<u.length;i++){x^=x<<13;x^=x>>>17;x^=x<<5;u[i]=x}postMessage({ok:1})}catch(e){postMessage({ok:0,m:String(e&&e.message||e)})}}';
    var w, mbs = 0, reloj = 0;
    try { w = new Worker(URL.createObjectURL(new Blob([cod], { type: 'text/javascript' }))); } catch (e) { apunta('✗ No puedo crear el trabajador: ' + e.message); botones(false); return; }
    function fin(t) { clearTimeout(reloj); try { w.terminate(); } catch (e) {} var o = lee(); delete o.mem; pon(o); apunta(t); botones(false); }
    function pide() {
      if (mbs >= 3000) return fin('✓ Memoria: llega a ' + mbs + ' MB sin problema (no sigo midiendo).');
      var o = lee(); o.mem = mbs + 50; pon(o);
      clearTimeout(reloj); reloj = setTimeout(function () { fin('✓ Memoria: el trabajador dejó de contestar al pasar de ' + mbs + ' MB (la página sigue viva).'); }, 15000);
      w.postMessage(1);
    }
    w.onmessage = function (ev) {
      if (!ev.data || !ev.data.ok) return fin('✓ Memoria: el navegador se niega a dar más de ' + mbs + ' MB (sin reiniciarse): ' + String((ev.data && ev.data.m) || '').slice(0, 80));
      mbs += 50; if (mbs % 100 === 0) apunta('   ' + mbs + ' MB ✓');
      setTimeout(pide, 60);
    };
    w.onerror = function (e) { fin('✓ Memoria: el trabajador falló al pasar de ' + mbs + ' MB: ' + String((e && e.message) || '').slice(0, 80)); };
    pide();
  }
  $('medir').addEventListener('click', medir);
  $('copiar').addEventListener('click', function () {
    var t = (lee().log || []).join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { $('copiar').textContent = 'Copiado ✓'; }, function () { $('copiar').textContent = 'No he podido copiar: haz una captura'; });
    else $('copiar').textContent = 'No he podido copiar: haz una captura';
  });
  $('borrar').addEventListener('click', function () {
    var fin = function () { apunta('Modelo borrado de este aparato.'); };
    if (navigator.storage && navigator.storage.getDirectory) navigator.storage.getDirectory().then(function (d) { return d.removeEntry('cache', { recursive: true }); }).then(fin, fin); else fin();
  });
  // si la vez anterior se quedó a medias (la página se reinició), se dice dónde
  var o = lee(), N = { motor: 'al cargar el motor', bajar: 'mientras bajaba el modelo', cargar: 'al cargar el modelo en la memoria', leer: 'al leer sus instrucciones', uno: 'en el primer cálculo, el más pequeño', memcar: 'al medir la memoria con el modelo cargado', hablar: 'al contestar' };
  var PASO0 = String(o.paso || ''), ENPLAN = !!(o.plan && o.plan.curso);
  if (o.mem) { apunta('⚠ Memoria: la página se reinició al pasar de ' + (o.mem - 50) + ' MB (iba a por ' + o.mem + ' MB).'); $('aviso').textContent = 'La página se reinició midiendo la memoria: aguantó ' + (o.mem - 50) + ' MB. Ya está apuntado abajo: copia el resultado.'; delete o.mem; pon(o); }
  if (o.paso && String(o.paso).indexOf('esc:') === 0) N[o.paso] = 'en el escalón «' + o.paso.slice(4) + '»';
  if (o.paso && N[o.paso] && o.motor && o.motor.length) apunta('Lo último que hizo el motor antes de reiniciarse:\n   ' + o.motor.slice(String(o.paso).indexOf('esc:') === 0 ? -3 : -12).join('\n   '));
  if (o.paso && N[o.paso]) { apunta('⚠ La página se reinició ' + N[o.paso] + '.'); $('aviso').textContent = 'La vez anterior la página se reinició ' + N[o.paso] + '. Puedes volver a probar: la descarga sigue donde iba.'; paso('reinicio'); }
  pinta(); resumen();
  if (ENPLAN) { $('aviso').textContent = 'La página se reinició. Sigo sola con la prueba en un momento…'; cierra('✗ LA PÁGINA SE REINICIÓ en «' + PASO0.replace('esc:', '') + '»', 2500); }
  else if ((o.plan || {}).fin) $('aviso').textContent = 'Prueba terminada. Pulsa «Copiar el resultado» y pégaselo a Claude.';
})();
