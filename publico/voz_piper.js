// Voces Piper dentro del navegador (Rocío y las que vengan).
// El texto NUNCA sale del aparato: la voz se guarda en este aparato (IndexedDB) y se calcula aquí mismo.
// Los motores (onnxruntime-web y el fonetizador de Piper/espeak-ng) van en la propia app: motores/ (ver LEEME.txt).
(function () {
  var BASE = new URL('motores/', document.baseURI).href, ORT = BASE, PH = BASE;
  // Ajustes de lectura elegidos por Marc (menos tembleque): docs/VOCES.md
  var AJUSTES = { rocio: { noise_scale: 0.45, noise_w: 0.5 } };
  var S = {};   // voces preparadas: S[id] = {prom, ses, cfg}

  function script(u) {
    return new Promise(function (ok, ko) {
      if (document.querySelector('script[data-u="' + u + '"]')) return ok();
      var s = document.createElement('script'); s.src = u; s.dataset.u = u;
      s.onload = function () { ok(); }; s.onerror = function () { ko(new Error('no se ha podido cargar ' + u)); };
      document.head.appendChild(s);
    });
  }
  function db() {
    return new Promise(function (ok, ko) {
      var r = indexedDB.open('mia_voces', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('voces'); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ko(r.error); };
    });
  }
  function op(modo, f) {
    return db().then(function (d) {
      return new Promise(function (ok, ko) {
        var t = d.transaction('voces', modo), q = f(t.objectStore('voces'));
        t.oncomplete = function () { ok(q && q.result); }; t.onerror = function () { ko(t.error); };
      });
    });
  }
  function leer(id) { return op('readonly', function (s) { return s.get(id); }); }

  // Instala una voz con los dos archivos que elige la persona (x.onnx y x.onnx.json)
  function instalar(id, files) { return guardar(id, files).then(function () { return preparar(id); }); }
  function guardar(id, files) {
    var fs = Array.prototype.slice.call(files || []);
    var onnx = fs.filter(function (f) { return /\.onnx$/i.test(f.name); })[0];
    var js = fs.filter(function (f) { return /\.json$/i.test(f.name); })[0];
    if (!onnx || !js) return Promise.reject(new Error('Elige los DOS archivos a la vez: el .onnx y el .onnx.json'));
    if (onnx.size < 1e6) return Promise.reject(new Error('El archivo .onnx parece incompleto'));
    return js.text().then(function (t) {
      var c = JSON.parse(t);
      if (!c.phoneme_id_map || !c.espeak || !c.audio) throw new Error('El .json no es de una voz Piper');
      return op('readwrite', function (s) { return s.put({ onnx: onnx, cfg: t, nombre: onnx.name, fecha: Date.now() }, id); });
    }).then(function () { delete S[id]; });
  }
  function borrar(id) { delete S[id]; return op('readwrite', function (s) { return s.delete(id); }); }
  function hay(id) { return leer(id).then(function (v) { return !!v; }).catch(function () { return false; }); }

  // Las voces propias (Rocío…) son gratis para todos. Van como archivos normales de la web (voces/<id>/meta.json + trozos 0.bin, 1.bin…):
  // Cloudflare los sirve gratis y sin pasar por el servidor ni pedir cuenta. Se bajan una vez y se guardan en este aparato.
  function fallo(c) { var e = new Error(c); e.codigo = c; return e; }
  var VOCES = new URL('voces/', document.baseURI).href;
  function acceso(id) {   // ¿está publicada la voz? (siempre hay acceso: es para todos)
    return fetch(VOCES + id + '/meta.json', { cache: 'no-store' }).then(function (r) {
      return r.ok ? r.json().then(function (d) { return { acceso: true, hay: true, bytes: d.bytes || 0 }; }) : { acceso: true, hay: false, bytes: 0 };
    }).catch(function () { return { acceso: false, motivo: 'red' }; });
  }
  // Baja la voz (con porcentaje) y la guarda en este aparato. Errores: no_hay · red · corrupta
  function bajar(id, progreso) {
    progreso = progreso || function () {};
    function pide(u, n) {   // cada archivo se reintenta (la red del móvil falla a ratos)
      return fetch(u, { cache: 'no-store' }).then(function (r) {
        if (r.status === 404) throw fallo('no_hay'); if (!r.ok) throw fallo('red'); return r;
      }).catch(function (e) { if (e && e.codigo === 'no_hay') throw e; if (n > 0) return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return pide(u, n - 1); }); throw fallo('red'); });
    }
    progreso(0);
    return pide(VOCES + id + '/meta.json', 1).then(function (r) { return r.json(); }).then(function (meta) {
      var partes = [], hechos = 0, ps = [];
      function uno(i) {   // los trozos se bajan a la vez (más rápido); se guardan en su orden
        return pide(VOCES + id + '/' + i + '.bin', 2).then(function (r) { return r.arrayBuffer(); }).then(function (b) {
          partes[i] = b; hechos += b.byteLength; progreso(Math.min(99, Math.round(100 * hechos / meta.bytes)));
        });
      }
      for (var i = 0; i < meta.partes; i++) ps.push(uno(i));
      return Promise.all(ps).then(function () {
        if (hechos !== meta.bytes) throw fallo('corrupta');
        return guardar(id, [new File(partes, id + '.onnx'), new File([meta.cfg], id + '.onnx.json')]);   // se guarda ya; el motor se prepara al hablar (o ahora, sin esperar)
      });
    }).then(function () { progreso(100);
      // v225: preparar el motor (onnx/wasm) bloquea la página más de un segundo. La primera vez que se abre la app coincidía con la entrada de Maui dando vueltas
      // («se encalla un poquito»). Ahora espera a que pasen ~6 s desde que se abrió la página; si Mía habla antes, preparar() se llama igual desde hablar().
      var espera = Math.max(0, 6000 - (window.performance && performance.now ? performance.now() : 6000));
      setTimeout(function () { try { preparar(id).catch(function () {}); } catch (e) {} }, espera); }, function (e) { throw e && e.codigo ? e : fallo('red'); });
  }

  function preparar(id) {
    if (S[id]) return S[id].prom;
    var st = S[id] = {};
    st.prom = leer(id).then(function (v) { if (!v) throw new Error('sin_voz'); return Promise.all([script(ORT + 'ort.wasm.min.js'), script(PH + 'piper_phonemize.js'), v]); }).then(function (r) {   // sin el modelo no se baja nada
      ort.env.wasm.wasmPaths = ORT; ort.env.wasm.numThreads = 1;
      st.cfg = JSON.parse(r[2].cfg);
      st.cfg.inference = Object.assign({}, st.cfg.inference || {}, AJUSTES[id] || {});
      return r[2].onnx.arrayBuffer();
    }).then(function (buf) {
      return ort.InferenceSession.create(buf, { executionProviders: ['wasm'] });
    }).then(function (ses) { st.ses = ses; return true; });
    st.prom.catch(function () { if (S[id] === st) delete S[id]; });
    return st.prom;
  }
  function lista(id) { return !!(S[id] && S[id].ses); }

  function fonemas(cfg, text) {
    var ids = [];
    return createPiperPhonemize({
      print: function (d) { try { ids = ids.concat(JSON.parse(d).phoneme_ids); } catch (e) {} },
      printErr: function () {},
      locateFile: function (u) { return PH + u.split('/').pop(); }
    }).then(function (m) {
      m.callMain(['-l', cfg.espeak.voice, '--input', JSON.stringify([{ text: text }]), '--espeak_data', '/espeak-ng-data']);
      if (!ids.length) throw new Error('sin fonemas');
      return ids;
    });
  }
  // v177: el WAV lleva dentro la etiqueta «voz sintética generada por IA» (capa 1 de legal/rocio/PLAN_MARCA_AUDIO.md, art. 50.2)
  var ETIQUETA = 'Voz sintetica generada por IA - M.I.A.';
  function wav(pcm, sr) {
    var n = pcm.length, tag = ETIQUETA, tl = tag.length + 1, tp = tl + (tl % 2);   // texto + 0 final, a par
    var info = 4 + 8 + tp, b = new ArrayBuffer(44 + 8 + info + n * 2), v = new DataView(b);
    function w(o, s) { for (var i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); }
    w(0, 'RIFF'); v.setUint32(4, b.byteLength - 8, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
    v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true);
    v.setUint16(34, 16, true);
    w(36, 'LIST'); v.setUint32(40, info, true); w(44, 'INFO'); w(48, 'ICMT'); v.setUint32(52, tp, true); w(56, tag);
    var d = 56 + tp; w(d, 'data'); v.setUint32(d + 4, n * 2, true); d += 8;
    for (var i = 0; i < n; i++) { var x = Math.max(-1, Math.min(1, pcm[i])); v.setInt16(d + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true); }
    return new Blob([b], { type: 'audio/wav' });
  }
  // Una frase -> audio WAV. rate: '+10%' (como edge-tts) para seguir la emoción
  function trozo(id, text, rate) {
    return preparar(id).then(function () {
      var st = S[id], c = st.cfg.inference, pct = parseInt(String(rate || '0').replace('%', ''), 10) || 0;
      var largo = Math.min(1.5, Math.max(0.7, (c.length_scale || 1) / (1 + pct / 100)));
      return fonemas(st.cfg, text).then(function (ids) {
        var feeds = {
          input: new ort.Tensor('int64', BigInt64Array.from(ids.map(function (x) { return BigInt(x); })), [1, ids.length]),
          input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]),
          scales: new ort.Tensor('float32', Float32Array.from([c.noise_scale != null ? c.noise_scale : 0.667, largo, c.noise_w != null ? c.noise_w : 0.8]), [3])
        };
        if ((st.cfg.num_speakers || 1) > 1) feeds.sid = new ort.Tensor('int64', BigInt64Array.from([0n]), [1]);
        return st.ses.run(feeds);
      }).then(function (o) { return wav(o.output.data, st.cfg.audio.sample_rate); });
    });
  }
  // Parte la respuesta en frases para que empiece a hablar antes (las muy cortas se juntan)
  function frases(text) {
    var t = String(text || '').trim(), out = [], pos = [], cur = '', ini = 0, at = 0;
    var ps = t.match(/[^.!?…\n]+[.!?…]*\s*/g) || [t];
    // v163 (punto 21, ritmo al hablar): una frase de más de 120 letras se parte por la coma (o «;», «:») más cercana a la mitad.
    // Así la voz hace una pausa natural y empieza antes; el texto que se ve no cambia (pos apunta a su sitio).
    ps = [].concat.apply([], ps.map(function (p) {
      if (p.length <= 120) return [p];
      var mid = p.length / 2, best = -1, re = /[,;:]\s+/g, m;
      while ((m = re.exec(p))) { var c = m.index + m[0].length; if (c > 30 && p.length - c > 30 && (best < 0 || Math.abs(c - mid) < Math.abs(best - mid))) best = c; }
      return best < 0 ? [p] : [p.slice(0, best), p.slice(best)];
    }));
    ps.forEach(function (p) {
      if (!cur) ini = at;
      cur += p; at += p.length;
      if (cur.trim().length >= 25) { out.push(cur.trim()); pos.push(ini); cur = ''; }
    });
    // el primer trozo se corta en la primera coma si es larga: así Rocío empieza antes (lo demás se calcula mientras suena)
    if (out.length && out[0].length > 70) { var c = out[0].slice(25, 70).search(/[,;:]\s/); if (c >= 0) { var k = 25 + c + 1, rest = out[0].slice(k).trim(); out[0] = out[0].slice(0, k).trim(); out.splice(1, 0, rest); pos.splice(1, 0, pos[0] + k); } }
    if (cur.trim()) { if (out.length && cur.trim().length < 12) out[out.length - 1] += ' ' + cur.trim(); else { out.push(cur.trim()); pos.push(ini); } }
    return { textos: out, pos: pos };
  }

  // v177 (opción A de conciencia/PLAN_ROCIO_V2): silencio y ritmo por trozo según el signo con que acaba.
  // Interruptor para comparar de oído: ?pausas=0 en la dirección lo apaga, ?pausas=1 lo vuelve a encender.
  function pausasOn() {
    try {
      var m = /[?&]pausas=([01])/.exec(location.search);
      if (m) { if (m[1] === '0') localStorage.mia_pausas = '0'; else localStorage.removeItem('mia_pausas'); }
      return localStorage.mia_pausas !== '0';
    } catch (e) { return true; }
  }
  var BAJA = /^(triste|llorando|cansada|dormida|enamorada|pensando)$/, ALTA = /^(contenta|riendo|asustada|sorprendida|enfadada)$/;
  // texto del trozo + ánimo -> { pausa: ms antes del siguiente, delta: % de ritmo }
  function ajuste(texto, emo) {
    var t = String(texto || '').replace(/[\s"'”’»)\]*_~]+$/, '').replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F\s]+$/u, '');
    var c = t.slice(-1), p = 350, d = 0;
    if (/[,;:]/.test(c)) p = 150;
    else if (c === '?') { p = 450; d = -5; }
    else if (c === '…' || t.slice(-3) === '...') { p = 650; d = -8; }
    else if (c === '!') { p = 300; d = 5; }
    else if (c !== '.') p = 250;   // sin signo final (trozo cortado)
    var f = BAJA.test(emo || '') ? 1.3 : ALTA.test(emo || '') ? 0.8 : 1;
    if (f > 1) d -= 5;
    return { pausa: Math.min(1200, Math.round(p * f)), delta: d };
  }
  function sumaRitmo(base, d) {   // '+4%' y -5 -> '-1%'
    var b = parseInt(String(base || '0').replace('%', ''), 10) || 0, r = Math.max(-25, Math.min(25, b + d));
    return (r >= 0 ? '+' : '') + r + '%';
  }
  // Una frase entera -> trozos, y por cada uno su ritmo y la pausa que sigue (0 en el último y con pausas apagadas)
  function plan(text, emo, base) {
    var fr = frases(text), on = pausasOn();
    fr.rates = []; fr.pausas = [];
    fr.textos.forEach(function (t, i) {
      var a = ajuste(t, emo);
      fr.rates.push(on ? sumaRitmo(base, a.delta) : base);
      fr.pausas.push(on && i < fr.textos.length - 1 ? a.pausa : 0);
    });
    return fr;
  }

  window.VozPiper = { _wav: wav, plan: plan, ajuste: ajuste, sumaRitmo: sumaRitmo, etiqueta: ETIQUETA, instalar: instalar, borrar: borrar, hay: hay, acceso: acceso, bajar: bajar, preparar: preparar, lista: lista, trozo: trozo, frases: frases };
})();
