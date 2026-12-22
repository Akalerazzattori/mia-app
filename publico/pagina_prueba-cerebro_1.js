
/* v201: prueba del cerebro propio a solas (diagnóstico; no forma parte de la app). Cada paso se apunta en el aparato ANTES de darlo,
   para que, si el navegador mata la página por memoria, al volver se sepa en cuál fue. No envía nada a ningún sitio. */
(function () {
  var CL = 'prueba_cerebro', M = window.CEREBRO_LOCAL.modelo, W = null;
  function $(i) { return document.getElementById(i); }
  function lee() { try { return JSON.parse(localStorage.getItem(CL) || '{}') || {}; } catch (e) { return {}; } }
  function pon(o) { try { localStorage.setItem(CL, JSON.stringify(o)); } catch (e) {} }
  function hora() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2); }
  function apunta(t) { var o = lee(); o.log = (o.log || []).concat([hora() + ' ' + t]).slice(-80); pon(o); pinta(); }
  function paso(n) { var o = lee(); o.paso = n; pon(o); }
  function pinta() { $('log').textContent = (lee().log || []).join('\n'); }
  function mb(n) { return Math.round(n / 1048576) + ' MB'; }
  function motor() {
    if (W) return Promise.resolve(W);
    return import('./motores/wllama/wllama.min.js').then(function (m) {
      W = new m.Wllama({ default: 'motores/wllama/wllama.wasm' }, { suppressNativeLog: true, allowOffline: true });
      W.setCompat({ wasm: 'motores/wllama/wllama-compat.wasm' });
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
  function prueba() {
    $('ir').disabled = true; var t0 = Date.now(), ult = -1;
    apunta('— Empieza la prueba —');
    aparato().then(function () { paso('motor'); apunta('1/5 Cargando el motor…'); return motor(); })
    .then(function (w) {
      paso('bajar'); apunta('2/5 Bajando el modelo (535 MB)…'); t0 = Date.now();
      return w.modelManager.downloadModel(M.url, { progressCallback: function (p) {
        if (!p || !p.total) return; var d = Math.floor(p.loaded / p.total * 10);
        if (d !== ult) { ult = d; apunta('   bajado ' + d * 10 + ' %'); }
      } });
    }).then(function () {
      apunta('   ✓ bajado en ' + Math.round((Date.now() - t0) / 1000) + ' s');
      paso('cargar'); apunta('3/5 Cargándolo en la memoria (aquí es donde puede faltar memoria)…'); t0 = Date.now();
      return W.loadModelFromUrl(M.url, { n_ctx: 1024, useCache: true });
    }).then(function () {
      apunta('   ✓ cargado en ' + Math.round((Date.now() - t0) / 1000) + ' s · hilos: ' + (W.getNumThreads ? W.getNumThreads() : 1));
      paso('leer'); apunta('4/5 Leyendo sus instrucciones…'); t0 = Date.now();
      return W.createChatCompletion({ messages: CEREBRO_LOCAL.mensajes(['hola'], { estado: 'sin_grande' }), max_tokens: 1, temperature: 0, stream: false, chat_template_kwargs: { enable_thinking: false } });
    }).then(function () {
      apunta('   ✓ leídas en ' + Math.round((Date.now() - t0) / 100) / 10 + ' s');
      paso('hablar'); apunta('5/5 Le pregunto «hola mía, qué tal estás»…'); t0 = Date.now(); var t1 = 0, r = '';
      return W.createChatCompletion({ messages: CEREBRO_LOCAL.mensajes(['hola mía, qué tal estás'], { estado: 'sin_grande' }), max_tokens: 40, temperature: 0.6, stream: true, chat_template_kwargs: { enable_thinking: false },
        onData: function (ch) { var c = ch && ch.choices && ch.choices[0], d = c && (c.delta || c.message); if (d && d.content) { if (!t1) t1 = Date.now() - t0; r += d.content; } } })
        .then(function () { apunta('   ✓ contesta: «' + r.trim() + '»'); apunta('   primera palabra a los ' + t1 + ' ms · respuesta entera a los ' + (Date.now() - t0) + ' ms'); });
    }).then(function () { paso('fin'); apunta('✓✓ PRUEBA SUPERADA: este aparato puede con el cerebro a solas.'); $('ir').disabled = false; })
    .catch(function (e) { apunta('✗ FALLO en el paso «' + (lee().paso || '?') + '»: ' + String((e && e.message) || e).slice(0, 300)); paso('error'); $('ir').disabled = false; });
  }
  $('ir').addEventListener('click', prueba);
  // v202: cuánta memoria deja el navegador a una página antes de matarla o negarse. Va pidiendo de 50 en 50 MB (y usándola de verdad),
  // apuntando cada escalón ANTES de pedir el siguiente. Así se sabe qué tamaño de modelo cabría en este aparato, sin bajar nada.
  function medir() {
    $('medir').disabled = true; $('ir').disabled = true;
    apunta('— Mido la memoria que deja este aparato —');
    var PAG = 65536, ESC = 50 * 1048576 / PAG, mem, mbs = 0;
    try { mem = new WebAssembly.Memory({ initial: 1, maximum: 65536 }); } catch (e) { try { mem = new WebAssembly.Memory({ initial: 1, maximum: 32768 }); } catch (e2) { apunta('✗ No deja ni empezar: ' + e2.message); $('medir').disabled = false; $('ir').disabled = false; return; } }
    function fin(t) { mem = null; var o = lee(); delete o.mem; pon(o); apunta(t); $('medir').disabled = false; $('ir').disabled = false; }
    function escalon() {
      if (mbs >= 3000) return fin('✓ Memoria: llega a ' + mbs + ' MB sin problema (no sigo midiendo).');
      var o = lee(); o.mem = mbs + 50; pon(o);   // «voy a por estos MB»: si la página muere aquí, al volver se sabe
      try {
        var antes = mem.grow(ESC) * PAG;
        new Uint8Array(mem.buffer, antes, ESC * PAG).fill(1);   // usarla de verdad (si no, el sistema no la cuenta)
      } catch (e) { return fin('✓ Memoria: el navegador se niega a dar más de ' + mbs + ' MB (sin reiniciarse): ' + String(e.message || e).slice(0, 80)); }
      mbs += 50; if (mbs % 100 === 0) apunta('   ' + mbs + ' MB ✓');
      setTimeout(escalon, 120);
    }
    escalon();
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
  var o = lee(), N = { motor: 'al cargar el motor', bajar: 'mientras bajaba el modelo', cargar: 'al cargar el modelo en la memoria', leer: 'al leer sus instrucciones', hablar: 'al contestar' };
  if (o.mem) { apunta('⚠ Memoria: la página se reinició al pasar de ' + (o.mem - 50) + ' MB (iba a por ' + o.mem + ' MB).'); $('aviso').textContent = 'La página se reinició midiendo la memoria: aguantó ' + (o.mem - 50) + ' MB. Ya está apuntado abajo: copia el resultado.'; delete o.mem; pon(o); }
  if (o.paso && N[o.paso]) { apunta('⚠ La página se reinició ' + N[o.paso] + '.'); $('aviso').textContent = 'La vez anterior la página se reinició ' + N[o.paso] + '. Puedes volver a probar: la descarga sigue donde iba.'; paso('reinicio'); }
  pinta();
})();
