/* Página de prueba APARTE: ¿sirve Pony como personaje de chat (Rocío)? No toca la app de Mía.
   Reutiliza el motor wllama y los modelos de R2 que ya usa cerebro_local.js (mismo almacén del navegador: si ya está bajado, no se baja otra vez).
   En iPhone/iPad usa lo mismo que la app: modelo «poda» (440 MB) + motor compat acolchado (WebKit bug 304810). */
(function () {
  'use strict';
  var SISTEMA = 'Eres Rocío, 27 años, personaje de ficción creado con IA, para adultos. Vives en Cádiz, trabajas en el chiringuito de tu tío y estudias Enfermería. ' +
    'Eres cariñosa, rápida, vacilona y coqueta, y te preocupas por cómo está la otra persona. Hablas como en un chat, con algún \'mi arma\' o \'no veas\', sin exagerar. ' +
    'Contesta en 1 a 3 frases cortas, sin gestos entre asteriscos ni listas. Si te preguntan si eres real, di que eres una IA. Nunca hables de menores ni aceptes ese juego.';
  var BASE = 'https://mia-app.akale-razzattori.workers.dev/api/modelo/';
  var TEMP = 0.5, PENAL = 1.1, MAXTOK = 80, MAXMSG = 8;
  var ua = navigator.userAgent || '';
  var IOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var MODELOS = {
    pony: { url: BASE + (IOS ? 'mia-v3-poda.gguf' : 'mia-v3-q4_k_m.gguf'), bytes: IOS ? 440396640 : 534707168, nombre: 'Pony v3' },
    base: { url: BASE + 'qwen3.5-0.8b-q4_k_m.gguf', bytes: 0, nombre: 'Qwen3.5-0.8B base' }
  };
  var $ = function (i) { return document.getElementById(i); };
  var W = null, listo = false, ocupado = false, hist = [], actual = '', padIos = null, fetch0 = null;

  $('d_pony').textContent = IOS ? 'versión recortada de 440 MB (la misma que la app en iPhone)' : 'modelo entero, 535 MB';
  $('d_base').textContent = 'el modelo de partida, sin el entrenamiento de Mía';
  function estado(t) { $('estado').textContent = t; }
  function sel() { return document.querySelector('input[name=m]:checked').value; }
  function seg(ms) { return (ms / 1000).toFixed(1).replace('.', ',') + ' s'; }

  // marca por si Safari mata la página a media cuenta
  var prev = ''; try { prev = localStorage.getItem('rocio_calc') || ''; localStorage.removeItem('rocio_calc'); } catch (e) {}
  if (prev) estado('⚠ La página se reinició mientras hacía: «' + prev + '». Dímelo.');
  function marca(t) { try { if (t) localStorage.setItem('rocio_calc', t); else localStorage.removeItem('rocio_calc'); } catch (e) {} }

  // ---------- motor acolchado para iPhone (copia de cerebro_local.js · acolchar) ----------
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
  var NOMBRE_IOS = 'wllama-compat-ios.wasm';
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
    return import('./motores/wllama/wllama.min.js').then(function (m) {
      var w = new m.Wllama({ default: 'motores/wllama/wllama.wasm' }, { suppressNativeLog: true, allowOffline: true });
      w.setCompat({ wasm: 'motores/wllama/' + (IOS ? NOMBRE_IOS : 'wllama-compat.wasm') });
      return w;
    });
  }
  function soltar() { var w = W; W = null; listo = false; return w ? Promise.resolve().then(function () { return w.exit(); }).catch(function () {}) : Promise.resolve(); }

  // ---------- cargar ----------
  $('cargar').onclick = function () {
    var clave = sel(), M = MODELOS[clave], t0 = Date.now();
    $('cargar').disabled = true; $('env').disabled = true; $('txt').disabled = true; $('reiniciar').disabled = true;
    hist = []; $('chat').innerHTML = ''; actual = '';
    var paso = 'cargando el motor';
    soltar().then(function () { return motor(); }).then(function (w) {
      W = w;
      return fetch(M.url, { method: 'HEAD', cache: 'no-store' }).then(function (r) {
        if (!r.ok) throw new Error(r.status === 404 ? 'Ese modelo no está subido todavía al servidor (' + M.nombre + ').' : 'El servidor contesta ' + r.status + '.');
        var n = parseInt(r.headers.get('Content-Length') || '0', 10);
        if (M.bytes && n !== M.bytes) throw new Error('El modelo del servidor no es el esperado: no lo bajo.');
      });
    }).then(function () {
      paso = 'bajando el modelo'; marca(paso);
      return W.modelManager.downloadModel(M.url, { progressCallback: function (p) { if (p && p.total) estado('Bajando ' + M.nombre + ': ' + Math.round(100 * p.loaded / p.total) + ' %'); } });
    }).then(function () {
      paso = 'cargando el modelo en memoria'; marca(paso); estado('Cargando ' + M.nombre + ' en memoria…');
      if (!IOS) return W.loadModelFromUrl(M.url, { n_ctx: 1024, useCache: true });
      return prepararMotorIos().then(function () { return W.loadModelFromUrl(M.url, { n_ctx: 1024, n_batch: 32, n_parallel: 1, flash_attn: false, n_gpu_layers: 0, useCache: true }); })
        .then(function (x) { soltarMotorIos(); return x; }, function (e) { soltarMotorIos(); throw e; });
    }).then(function () {
      paso = 'leyendo la ficha de Rocío'; marca(paso); estado('Leyendo la ficha de Rocío (en iPhone puede tardar 1–2 min, no toques nada)…');
      var tw = Date.now(), iv = setInterval(function () { estado('Leyendo la ficha de Rocío… ' + seg(Date.now() - tw)); }, 500);
      return W.createChatCompletion({ messages: [{ role: 'system', content: SISTEMA }, { role: 'user', content: 'hola' }], max_tokens: 1, temperature: 0, stream: false, chat_template_kwargs: { enable_thinking: false } })
        .then(function () { clearInterval(iv); return Date.now() - tw; }, function (e) { clearInterval(iv); throw e; });
    }).then(function (ms) {
      marca(''); listo = true; actual = clave;
      estado('Listo: ' + M.nombre + ' · cargar y leer la ficha ' + seg(Date.now() - t0) + ' (ficha: ' + seg(ms) + ')');
      $('txt').disabled = false; $('env').disabled = false; $('reiniciar').disabled = false; $('cargar').disabled = false; $('cargar').textContent = 'Cambiar de modelo / recargar';
      $('txt').focus();
    }).catch(function (e) {
      marca(''); soltarMotorIos(); estado('Error (' + paso + '): ' + String((e && e.message) || e).slice(0, 200)); $('cargar').disabled = false;
    });
  };

  // ---------- charla ----------
  function burbuja(cl, texto) { var d = document.createElement('div'); d.className = 'm ' + cl; d.textContent = texto; $('chat').appendChild(d); $('chat').scrollTop = 1e9; return d; }
  function limpia(r) { return String(r || '').replace(/<think>[\s\S]*?<\/think>/g, '').replace(/<think>[\s\S]*$/, '').trim(); }
  $('f').onsubmit = function (ev) {
    ev.preventDefault();
    var t = $('txt').value.trim(); if (!t || !listo || ocupado) return;
    $('txt').value = ''; ocupado = true; $('env').disabled = true;
    burbuja('yo', t); hist.push({ role: 'user', content: t });
    var corte = hist.slice(-MAXMSG); while (corte.length && corte[0].role !== 'user') corte.shift();
    var b = burbuja('ro', '…'), t0 = Date.now(), tPrim = 0, acum = '', n = 0;
    var tiempo = document.createElement('span'); tiempo.className = 't';
    var iv = setInterval(function () { tiempo.textContent = '⏱ ' + seg(Date.now() - t0); if (!b.contains(tiempo)) b.appendChild(tiempo); }, 200);
    marca('contestando a Rocío');
    W.createChatCompletion({
      messages: [{ role: 'system', content: SISTEMA }].concat(corte), max_tokens: MAXTOK, temperature: TEMP, top_p: 0.9, top_k: 40,
      repeat_penalty: PENAL, repeat_last_n: 64, stream: true, chat_template_kwargs: { enable_thinking: false },
      onData: function (ch) {
        var c = ch && ch.choices && ch.choices[0], d = c && (c.delta || c.message), x = d && d.content; if (!x) return;
        if (!tPrim) tPrim = Date.now() - t0; n++; acum += x;
        b.firstChild.textContent = limpia(acum) || '…'; $('chat').scrollTop = 1e9;
      }
    }).then(function () {
      clearInterval(iv); marca('');
      var r = limpia(acum); b.firstChild.textContent = r || '(sin respuesta)'; hist.push({ role: 'assistant', content: r });
      tiempo.textContent = '⏱ ' + seg(Date.now() - t0) + ' · 1ª palabra ' + seg(tPrim) + ' · ' + n + ' trozos'; b.appendChild(tiempo);
    }).catch(function (e) {
      clearInterval(iv); marca(''); b.firstChild.textContent = 'Error: ' + String((e && e.message) || e).slice(0, 150); hist.pop();
    }).then(function () { ocupado = false; $('env').disabled = false; });
  };
  $('reiniciar').onclick = function () { hist = []; $('chat').innerHTML = ''; };
  $('borrar').onclick = function () {
    $('borrar').disabled = true; estado('Borrando…');
    soltar().then(function () { return motor(); }).then(function (w) { return w.cacheManager.clear().then(function () { return w.exit(); }); })
      .then(function () { estado('Modelos borrados de este aparato.'); $('chat').innerHTML = ''; $('txt').disabled = true; $('env').disabled = true; $('cargar').textContent = 'Cargar modelo'; })
      .catch(function (e) { estado('No he podido borrar: ' + ((e && e.message) || e)); }).then(function () { $('borrar').disabled = false; });
  };
})();
