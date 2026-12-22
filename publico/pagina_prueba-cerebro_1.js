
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
      // v204: lo que va diciendo el motor por dentro se apunta en el aparato línea a línea: si la página muere, al volver se ve lo último que hizo
      var reg = function () { var t = Array.prototype.slice.call(arguments).map(function (x) { if (x && typeof x === 'object') { try { return (x.message ? x.message + ' ' : '') + JSON.stringify(x); } catch (e) { return String(x); } } return String(x); }).join(' ').replace(/\s+/g, ' ').slice(0, 170); if (!t) return; var o = lee(); o.motor = (o.motor || []).concat([t]).slice(-30); pon(o); };
      W = new m.Wllama({ default: 'motores/wllama/wllama.wasm' }, { suppressNativeLog: false, allowOffline: true, logger: { debug: reg, log: reg, warn: reg, error: reg } });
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
  var CTX = 1024, SOLO_MEM = 0;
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
  function botones(q) { ['ir', 'ir2', 'ir3', 'mem2', 'medir', 'ir4', 'ir5'].forEach(function (i) { $(i).disabled = q; }); }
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
  if (o.mem) { apunta('⚠ Memoria: la página se reinició al pasar de ' + (o.mem - 50) + ' MB (iba a por ' + o.mem + ' MB).'); $('aviso').textContent = 'La página se reinició midiendo la memoria: aguantó ' + (o.mem - 50) + ' MB. Ya está apuntado abajo: copia el resultado.'; delete o.mem; pon(o); }
  if (o.paso && N[o.paso] && o.motor && o.motor.length) apunta('Lo último que hizo el motor antes de reiniciarse:\n   ' + o.motor.slice(-12).join('\n   '));
  if (o.paso && N[o.paso]) { apunta('⚠ La página se reinició ' + N[o.paso] + '.'); $('aviso').textContent = 'La vez anterior la página se reinició ' + N[o.paso] + '. Puedes volver a probar: la descarga sigue donde iba.'; paso('reinicio'); }
  pinta();
})();
