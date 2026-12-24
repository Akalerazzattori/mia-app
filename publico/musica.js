/* M.I.A. · música propia (v188 en preparación, sin publicar).
   Canciones libres de derechos que vienen con la app (la intro) o se bajan aparte (pendiente), más las que la persona
   añada desde Ajustes (MP3/WAV/M4A/OGG: se quedan en SU aparato, en IndexedDB, y no se suben a ningún sitio).
   - Al primer toque suena la intro: 4,5 s a volumen normal y baja poco a poco a «de fondo».
   - Cuando Mía habla (variable `speaking` de la app), la música baja; cuando calla, vuelve.
   - 5 niveles de volumen. Órdenes de voz estrictas (MUSICA.orden): solo cuando encajan de verdad, o hay música en contexto.
   Sin eval, ES2019. */
(function () {
  'use strict';
  // Catálogo incluido. Una canción solo entra con su ficha de licencia completa (musica/fichas del proyecto).
  var CAT = [
    { id: 'rising_sun_intro', titulo: 'House of the Rising Sun · intro de Mía', url: 'musica/intro_mia.mp3', urlIos: 'musica/intro_mia_ios.mp3', alt: 'musica/intro_mia.m4a', incluida: true,
      claves: 'house of the rising sun rising sun house sol naciente intro de mia la intro guitarra arranque inicio',
      credito: 'Arreglo propio sobre melodía tradicional, con el SoundFont FluidR3_GM (licencia MIT, Frank Wen).' },
    { id: 'albeniz_sevilla_intro', titulo: 'Albéniz · Sevilla (Suite española) · intro de Mía', url: 'musica/intro_sevilla.mp3', urlIos: 'musica/intro_sevilla_ios.mp3', incluida: true,
      claves: 'sevilla sevillanas albeniz suite espanola intro de albeniz',
      credito: 'Orquestación propia de «Sevilla» (Suite española, Isaac Albéniz, m. 1909, dominio público), con el SoundFont FluidR3_GM (licencia MIT).' },
    { id: 'albeniz_cataluna_intro', titulo: 'Albéniz · Cataluña (Suite española) · intro de Mía', url: 'musica/intro_catalunya.mp3', urlIos: 'musica/intro_catalunya_ios.mp3', incluida: true,
      claves: 'cataluna catalunya curranda albeniz suite espanola intro de albeniz',
      credito: 'Orquestación propia de «Cataluña» (Suite española, Isaac Albéniz, m. 1909, dominio público), con el SoundFont FluidR3_GM (licencia MIT).' },
    { id: 'canon_pachelbel_intro', titulo: 'Pachelbel · Canon en re · intro de Mía', url: 'musica/intro_canon.mp3', incluida: true,
      claves: 'canon pachelbel canon en re',
      credito: 'Orquestación propia de «Canon en re» (Johann Pachelbel, m. 1706, dominio público), con el SoundFont FluidR3_GM (licencia MIT).' },
    { id: 'satie_gymnopedie_intro', titulo: 'Satie · Gymnopédie n.º 1 · intro de Mía', url: 'musica/intro_gymnopedie.mp3', incluida: true,
      claves: 'gymnopedie gimnopedia satie gymnopedie 1',
      credito: 'Orquestación propia de la «Gymnopédie n.º 1» (Erik Satie, m. 1925, dominio público), con el SoundFont FluidR3_GM (licencia MIT).' },
    { id: 'greensleeves_intro', titulo: 'Greensleeves (tradicional) · intro de Mía', url: 'musica/intro_greensleeves.mp3', incluida: true,
      claves: 'greensleeves mangas verdes',
      credito: 'Orquestación propia de «Greensleeves» (canción tradicional inglesa del s. XVI, dominio público), con el SoundFont FluidR3_GM (licencia MIT).' },
    { id: 'beethoven_elisa_intro', titulo: 'Beethoven · Para Elisa · intro de Mía', url: 'musica/intro_elisa.mp3', incluida: true,
      claves: 'para elisa fur elise beethoven',
      credito: 'Orquestación propia de «Para Elisa» (Ludwig van Beethoven, m. 1827, dominio público), con el SoundFont FluidR3_GM (licencia MIT).' },
    { id: 'beethoven_oda_intro', titulo: 'Beethoven · Oda a la alegría · intro de Mía', url: 'musica/intro_oda.mp3', incluida: true,
      claves: 'oda a la alegria himno de la alegria beethoven novena sinfonia',
      credito: 'Orquestación propia de la «Oda a la alegría» (Ludwig van Beethoven, m. 1827, dominio público), con el SoundFont FluidR3_GM (licencia MIT).' },
    { id: 'early_morning_intro', titulo: 'Early One Morning (tradicional) · intro de Mía', url: 'musica/intro_earlymorning.mp3', incluida: true,
      claves: 'early one morning una manana temprano',
      credito: 'Orquestación propia de «Early One Morning» (canción tradicional, dominio público; notas de la partitura de «140 Folk-Songs», 1922, dominio público), con el SoundFont FluidR3_GM (licencia MIT).' },
    { id: 'what_child_intro', titulo: 'What Child Is This (tradicional) · intro de Mía', url: 'musica/intro_whatchild.mp3', incluida: true,
      claves: 'what child is this que nino es este villancico ingles',
      credito: 'Orquestación propia de «What Child Is This» (canción tradicional, dominio público; notas de la partitura de «140 Folk-Songs», 1922, dominio público), con el SoundFont FluidR3_GM (licencia MIT).' },
    { id: 'all_through_intro', titulo: 'All Through the Night (tradicional) · intro de Mía', url: 'musica/intro_allthrough.mp3', incluida: true,
      claves: 'all through the night durante la noche nana galesa',
      credito: 'Orquestación propia de «All Through the Night» (canción tradicional, dominio público; notas de la partitura de «140 Folk-Songs», 1922, dominio público), con el SoundFont FluidR3_GM (licencia MIT).' },
    { id: 'lorelei_intro', titulo: 'Die Lorelei (tradicional) · intro de Mía', url: 'musica/intro_lorelei.mp3', incluida: true,
      claves: 'lorelei la loreley',
      credito: 'Orquestación propia de «Die Lorelei» (canción tradicional, dominio público; notas de la partitura de «140 Folk-Songs», 1922, dominio público), con el SoundFont FluidR3_GM (licencia MIT).' },
    { id: 'auld_lang_syne_intro', titulo: 'Auld Lang Syne (tradicional) · intro de Mía', url: 'musica/intro_auldlangsyne.mp3', incluida: true,
      claves: 'auld lang syne nochevieja',
      credito: 'Orquestación propia de «Auld Lang Syne» (canción tradicional, dominio público; notas de la partitura de «140 Folk-Songs», 1922, dominio público), con el SoundFont FluidR3_GM (licencia MIT).' }
  ];
  var NIV = [0.20, 0.40, 0.60, 0.80, 1.0];        // los 5 niveles de volumen
  var TOPE = 1.0;                                  // nunca al máximo del aparato
  var PLENO_MS = 4500, BAJADA_S = 6, FONDO = 0.35; // intro a volumen normal 4,5 s; luego baja en 6 s hasta el 35 %
  var HABLANDO = 0.15;                             // mientras habla Mía
  var MAX_ARCHIVO = 25 * 1024 * 1024, MAX_MIAS = 30;

  // `speaking` vive dentro de la app (no es global): mia.html publica MIA_HABLA()
  function habla() { try { return !!(window.MIA_HABLA ? window.MIA_HABLA() : window.speaking); } catch (e) { return false; } }
  var ULT_ERR = '', CONF = 0;
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  var M = { CAT: CAT, NIVELES: NIV.length, MAX_ARCHIVO: MAX_ARCHIVO, MAX_MIAS: MAX_MIAS };

  /* ---------- las canciones de la persona ---------- */
  function mias() { try { var a = JSON.parse(ls('mia_musica_mias') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  M.todas = function () {
    return CAT.concat(mias().map(function (m) { return { id: m.id, titulo: m.titulo, mia: true, tam: m.tam, claves: norm(m.titulo) }; }));
  };
  function porId(id) { var t = M.todas(); for (var i = 0; i < t.length; i++) if (t[i].id === id) return t[i]; return null; }

  var BD = null;
  function abrirBD() {
    if (BD) return BD;
    BD = new Promise(function (ok, mal) {
      try {
        var r = indexedDB.open('mia-musica', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('pistas', { keyPath: 'id' }); };
        r.onsuccess = function () { ok(r.result); }; r.onerror = function () { BD = null; mal(r.error); };
      } catch (e) { BD = null; mal(e); }
    });
    return BD;
  }
  function bdPon(id, blob) { return abrirBD().then(function (db) { return new Promise(function (ok, mal) { var t = db.transaction('pistas', 'readwrite'); t.objectStore('pistas').put({ id: id, blob: blob }); t.oncomplete = ok; t.onerror = function () { mal(t.error); }; }); }); }
  function bdDa(id) { return abrirBD().then(function (db) { return new Promise(function (ok, mal) { var q = db.transaction('pistas').objectStore('pistas').get(id); q.onsuccess = function () { ok(q.result ? q.result.blob : null); }; q.onerror = function () { mal(q.error); }; }); }); }
  function bdQuita(id) { return abrirBD().then(function (db) { return new Promise(function (ok) { var t = db.transaction('pistas', 'readwrite'); t.objectStore('pistas').delete(id); t.oncomplete = ok; t.onerror = ok; }); }); }

  // Añadir un archivo de audio de la persona. Devuelve una promesa con {ok, msg}.
  M.anadir = function (file) {
    if (!file) return Promise.resolve({ ok: false, msg: 'No hay archivo.' });
    var nombre = String(file.name || 'canción'), ext = (nombre.match(/\.([a-z0-9]{2,4})$/i) || [, ''])[1].toLowerCase();
    if (['mp3', 'wav', 'm4a', 'ogg', 'aac', 'flac'].indexOf(ext) < 0 && !/^audio\//.test(file.type || '')) return Promise.resolve({ ok: false, msg: nombre + ': no parece un archivo de audio (MP3, WAV, M4A u OGG).' });
    if (file.size > MAX_ARCHIVO) return Promise.resolve({ ok: false, msg: nombre + ': pesa demasiado (máximo 25 MB).' });
    if (mias().length >= MAX_MIAS) return Promise.resolve({ ok: false, msg: 'Ya tienes ' + MAX_MIAS + ' canciones tuyas: quita alguna para añadir más.' });
    var id = 'u_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var titulo = nombre.replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Canción';
    return bdPon(id, file).then(function () {
      var a = mias(); a.push({ id: id, titulo: titulo, tam: file.size }); ls('mia_musica_mias', JSON.stringify(a));
      return { ok: true, msg: '«' + titulo + '» añadida. Se queda solo en este aparato.', id: id };
    }).catch(function () { return { ok: false, msg: nombre + ': este navegador no me deja guardarla.' }; });
  };
  M.quitar = function (id) {
    var c = porId(id); if (!c || !c.mia) return Promise.resolve();
    if (actualId === id) M.parar();
    ls('mia_musica_mias', JSON.stringify(mias().filter(function (m) { return m.id !== id; })));
    M.marcar(id, true); if (ls('mia_musica_intro') === id) ls('mia_musica_intro', null);
    return bdQuita(id);
  };

  /* ---------- ajustes ---------- */
  M.encendida = function () { return ls('mia_musica_on') !== '0'; };
  M.encender = function (b) { ls('mia_musica_on', b ? '1' : '0'); if (!b) M.parar(); };
  M.desmarcadas = function () { try { return JSON.parse(ls('mia_musica_off') || '[]'); } catch (e) { return []; } };
  M.marcada = function (id) { return M.desmarcadas().indexOf(id) < 0; };
  M.marcar = function (id, b) { var d = M.desmarcadas().filter(function (x) { return x !== id; }); if (!b) d.push(id); ls('mia_musica_off', JSON.stringify(d)); };
  M.marcadas = function () { return M.todas().filter(function (c) { return M.marcada(c.id); }); };
  // La intro: la que Marc/la persona fijó en Ajustes, o (por defecto) una al azar entre las marcadas, sin repetir la última.
  var ELEG = null;
  function azar() {
    var l = CAT.filter(function (c) { return c.incluida && M.marcada(c.id); }); if (!l.length) return null;
    var ult = ls('mia_musica_ultima'), l2 = l.filter(function (c) { return c.id !== ult; }), p = l2.length ? l2 : l;
    var c = p[Math.floor(Math.random() * p.length)]; ls('mia_musica_ultima', c.id); return c;
  }
  M.fija = function () { var f = ls('mia_musica_intro'); return f && f !== 'azar' && porId(f) ? f : 'azar'; };
  M.intro = function () {
    var f = M.fija(), c = f !== 'azar' ? porId(f) : null; if (c && M.marcada(c.id)) return c;
    if (ELEG && M.marcada(ELEG.id)) return ELEG;
    return (ELEG = azar());
  };
  M.otraIntro = function () { if (M.fija() === 'azar') ELEG = null; return M.intro(); };
  M.elegirIntro = function (id) { if (id === 'azar') { ls('mia_musica_intro', 'azar'); ELEG = null; } else if (porId(id)) { ls('mia_musica_intro', id); M.marcar(id, true); } };
  M.nivel = function (n) {
    if (n === undefined) { var x = parseInt(ls('mia_musica_niv'), 10); return x >= 1 && x <= NIV.length ? x : 3; }
    n = Math.max(1, Math.min(NIV.length, n | 0)); ls('mia_musica_niv', String(n)); aplicarVol(); return n;
  };
  M.subir = function () { return M.nivel(M.nivel() + 1); };
  M.bajar = function () { return M.nivel(M.nivel() - 1); };

  /* ---------- reproducción (Web Audio, un AudioContext solo para la música) ---------- */
  var ctx = null, nVol = null, nDuck = null, nFade = null, fuente = null, t0 = 0, sonando = false, pausada = false,
      hablandoAhora = false, cargando = false, actualId = '', ultimaVez = 0, fichaN = 0;

  function grafo() {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    try { ctx = ctx || new AC(); if (ctx.state === 'suspended' && !pausada) ctx.resume(); } catch (e) { return false; }
    if (!nVol) { nDuck = ctx.createGain(); nVol = ctx.createGain(); nDuck.connect(nVol); nVol.connect(ctx.destination); nVol.gain.value = NIV[M.nivel() - 1] * TOPE; nDuck.gain.value = hablandoAhora ? HABLANDO : 1; }
    return true;
  }
  function aplicarVol() { if (ctx && nVol) nVol.gain.setTargetAtTime(NIV[M.nivel() - 1] * TOPE, ctx.currentTime, 0.15); }
  // Baja y decodifica probando primero el MP3 y luego el M4A (si uno no lo decodifica el aparato, sirve el otro). Anota el motivo exacto del fallo.
  function bajaDecod(c, ac) {
    var urls = [c.url].concat(c.alt ? [c.alt] : []), mot = [];
    function prueba(i) {
      if (i >= urls.length) return Promise.reject(new Error(mot.join(' | ')));
      return fetch(urls[i]).then(function (r) { if (!r.ok) throw new Error('red ' + r.status); return r.arrayBuffer(); }).then(function (ab) {
        return new Promise(function (ok, mal) { var p = ac.decodeAudioData(ab, ok, mal); if (p && p.then) p.then(ok, mal); });
      }).catch(function (e) { mot.push(urls[i].split('/').pop() + ': ' + ((e && (e.name && e.name !== 'Error' ? e.name + ' ' : '') + (e.message || '')) || 'decodificación fallida')); return prueba(i + 1); });
    }
    return prueba(0);
  }
  function decodificar(buf) { return new Promise(function (ok, mal) { var p = ctx.decodeAudioData(buf, ok, mal); if (p && p.then) p.then(ok, mal); }); }
  function datos(c) {
    if (c.mia) return bdDa(c.id).then(function (b) { if (!b) throw new Error('falta'); return b.arrayBuffer(); });
    return fetch(c.url).then(function (r) { if (!r.ok) throw new Error('musica'); return r.arrayBuffer(); });
  }
  function cortaActual() { var f = fuente, n = nFade; fuente = null; nFade = null; sonando = false; if (f) { try { if (ctx && n) { n.gain.cancelScheduledValues(ctx.currentTime); n.gain.setTargetAtTime(0, ctx.currentTime, 0.12); } setTimeout(function () { try { f.onended = null; f.stop(); } catch (e) {} }, 600); } catch (e) {} } }

  // La intro se baja y se decodifica ANTES del toque (con un contexto sin conexión, que no necesita gesto), para poder arrancarla de forma síncrona dentro del toque: en iPhone todo lo que se hace después de un `await` ya no cuenta como gesto.
  var EL = null, usaEL = false;
  // iOS exige que los <audio> se sirvan con «Range» (206) y nuestro servidor no lo hace → NotSupportedError. Solución: bajar el archivo y darlo al <audio> como blob local.
  var BLOBU = {};
  // v202: en iPhone/iPad el volumen del <audio> no se puede cambiar por código, así que se usa la copia `urlIos`, que lleva la bajada suave y el apagado final grabados.
  var ES_IOS = /iP(hone|ad|od)/.test(navigator.userAgent || '');
  function urlEL(c) { return (ES_IOS && c.urlIos) || c.url; }
  function bajaBlob(c) {
    if (BLOBU[c.id] || c.mia) return;
    BLOBU[c.id] = 'pend'; fetch(urlEL(c)).then(function (r) { if (!r.ok) throw new Error('red ' + r.status); return r.blob(); }).then(function (b) { BLOBU[c.id] = URL.createObjectURL(b); }).catch(function (e) { BLOBU[c.id] = ''; ULT_ERR = 'blob: ' + ((e && e.message) || e); });
  }
  function nuevoEL(c) { var u = BLOBU[c.id]; return new Audio(u && u !== 'pend' ? u : urlEL(c)); }
  var PRE = {};
  M.precarga = function () {
    var c = M.intro(); if (!c || c.mia || PRE[c.id] || PRE['_p' + c.id]) return; PRE['_p' + c.id] = true; bajaBlob(c);
    var OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OC) return;
    bajaDecod(c, new OC(1, 1, 44100))
.then(function (b) { PRE[c.id] = b; }).catch(function (e) { PRE['_p' + c.id] = false; ULT_ERR = 'precarga: ' + String((e && (e.message || e.name)) || e); });
  };
  var INFO = '';
  function infoBuf(b) {
    try { var pico = 0, d = b.getChannelData(0), paso = Math.max(1, Math.floor(d.length / 20000)); for (var i = 0; i < d.length; i += paso) { var v = Math.abs(d[i]); if (v > pico) pico = v; }
      return 'buffer ' + b.duration.toFixed(1) + ' s, ' + b.numberOfChannels + ' can., ' + b.sampleRate + ' Hz, pico ' + pico.toFixed(3); } catch (e) { return 'buffer ?'; }
  }
  function arranca(c, modo, b, mi) {
    var f = ctx.createBufferSource(); f.buffer = b; var n = ctx.createGain(); f.connect(n); n.connect(nDuck); INFO = infoBuf(b);
    t0 = ctx.currentTime;
    if (modo === 'intro') { n.gain.setValueAtTime(1, t0); n.gain.setValueAtTime(1, t0 + PLENO_MS / 1000); n.gain.linearRampToValueAtTime(FONDO, t0 + PLENO_MS / 1000 + BAJADA_S); var fin0 = t0 + b.duration; n.gain.setValueAtTime(FONDO, Math.max(t0 + PLENO_MS / 1000 + BAJADA_S, fin0 - 12)); n.gain.linearRampToValueAtTime(0.0001, fin0); }   // v202: y se apaga poco a poco hasta el final, no de golpe
    else { n.gain.setValueAtTime(0.0001, t0); n.gain.linearRampToValueAtTime(1, t0 + 1.5); var fin = t0 + b.duration; n.gain.setValueAtTime(1, Math.max(t0 + 1.5, fin - 3)); n.gain.linearRampToValueAtTime(0.0001, fin); }
    f.onended = function () { if (mi === fichaN) { sonando = false; cargando = false; ultimaVez = Date.now(); } };
    fuente = f; nFade = n; f.start(0); ULT_ERR = ''; sonando = true; cargando = false; ultimaVez = Date.now(); return true;
  }
  // iPhone: el Web Audio sale mudo; las canciones se ponen por el mismo <audio> (ya desbloqueado por la intro) con copia local.
  function ponEL(c) {
    fichaN++; cortaActual(); actualId = c.id; ultimaVez = Date.now(); pausada = false; cargando = true; bajaBlob(c);
    var t0e = Date.now();
    return new Promise(function (ok) {
      (function esperaBlob() {
        var u = BLOBU[c.id];
        if (u === 'pend' && Date.now() - t0e < 8000) return setTimeout(esperaBlob, 150);
        try {
          usaEL = true; if (!EL) EL = new Audio(); EL.src = u && u !== 'pend' ? u : c.url; EL.volume = 1; EL.currentTime = 0;
          EL.onended = function () { sonando = false; ultimaVez = Date.now(); };
          var q = EL.play(); sonando = true; cargando = false;
          if (q && q.catch) q.catch(function (e) { if (e && e.name === 'AbortError') return; ULT_ERR = 'elemento: ' + ((e && e.name) || e); sonando = false; });
          ok(true);
        } catch (e) { ULT_ERR = 'elemento: ' + String(e && e.message || e); cargando = false; ok(false); }
      })();
    });
  }
  // Pone una canción. modo 'intro': 4,5 s fuerte y baja a fondo. modo 'tema': entra suave y sigue.
  function poner(c, modo) {
    if (!c) return Promise.resolve(false);
    actualId = c.id; ultimaVez = Date.now();
    if (!grafo()) return Promise.resolve(false);
    if (/iP(hone|ad|od)/.test(navigator.userAgent || '') && !c.mia && modo === 'tema') return ponEL(c);
    var mi = ++fichaN; cortaActual(); cargando = true; pausada = false; try { if (ctx.state === 'suspended') ctx.resume(); } catch (e) {}
    actualId = c.id; ultimaVez = Date.now();
    if (PRE[c.id] && typeof PRE[c.id] === 'object') { try { return Promise.resolve(arranca(c, modo, PRE[c.id], mi)); } catch (e) { ULT_ERR = 'arranque: ' + String(e && e.message || e); cargando = false; return Promise.resolve(false); } }
    return (c.mia ? datos(c).then(decodificar) : bajaDecod(c, ctx)).then(function (b) {
      if (mi !== fichaN) return false;
      return arranca(c, modo, b, mi);
    }).catch(function (e) { ULT_ERR = String((e && (e.message || e.name)) || e || 'error'); if (mi === fichaN) { cargando = false; sonando = false; if (!c.mia && modo === 'intro') M.pruebaElemento(); } return false; });
  }

  // La intro: la llama desbloquearAudio() con el primer toque. Una sola vez por carga (o a la fuerza, desde «Probar» en Ajustes).
  // Truco clásico de iOS: sonar un silencio de una muestra dentro del gesto acaba de despertar el audio
  function despierta() { try { if (!ctx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC(); } if (ctx.state === 'suspended') ctx.resume(); var b = ctx.createBuffer(1, 1, 22050), f = ctx.createBufferSource(); f.buffer = b; f.connect(ctx.destination); f.start(0); } catch (e) {} }
  M.iniciar = function (forzar) {
    despierta();
    try { if (ctx && ctx.state === 'suspended' && !pausada) ctx.resume(); } catch (e) {}   // iPhone: solo un gesto real lo despierta; cada llamada lo intenta otra vez
    try { if (/iP(hone|ad|od)/.test(navigator.userAgent || '') && navigator.audioSession && !habla()) navigator.audioSession.type = 'playback'; } catch (e) {}   // que suene aunque el interruptor de silencio esté puesto
    if (sonando || cargando) { if (!forzar) return; }
    if (!forzar && (!M.encendida() || window.__musica_hecha)) return;
    var c = M.intro(); if (!c) return;
    if (!forzar) window.__musica_hecha = true;
    if (/iP(hone|ad|od)/.test(navigator.userAgent || '') && !c.mia) {
      // iPhone: el Web Audio de este aparato sale mudo, pero el <audio> con copia local sí suena. Se lanza aquí mismo, dentro del toque.
      try {
        cortaActual(); fichaN++; if (EL) { try { EL.pause(); } catch (e) {} }
        EL = nuevoEL(c); usaEL = true; EL.volume = 1; actualId = c.id; ultimaVez = Date.now(); pausada = false;
        var q = EL.play(); sonando = true; cargando = false;
        EL.onended = function () { sonando = false; ultimaVez = Date.now(); };
        if (q && q.catch) q.catch(function (e) { if (e && e.name === 'AbortError') return; ULT_ERR = 'elemento: ' + ((e && e.name) || e); sonando = false; });
        if (!forzar) setTimeout(function () { try { if (EL && !EL.paused) return; if (window.MIA_DIAG) window.MIA_DIAG('🎵 La música no ha arrancado. Motivo: ' + (ULT_ERR || 'el iPhone no ha dado permiso de sonido todavía') + ' (' + M.diag() + ')'); } catch (e) {} }, 2500);
        return;
      } catch (e) { ULT_ERR = 'arranque elemento: ' + String(e && e.message || e); }
    }
    poner(c, 'intro');
    if (!forzar) { var avisa = function (ultimo) { try { if (sonando || (EL && !EL.paused)) return; if (!ultimo && (cargando || (ctx && ctx.state === 'suspended' && !ULT_ERR))) return setTimeout(function () { avisa(true); }, 3500); if (!sonando || !ctx || ctx.state !== 'running') { try { usaEL = true; if (!EL) EL = nuevoEL(c); EL.currentTime = 0; var r2 = EL.play(); if (r2 && r2.catch) r2.catch(function (e) { ULT_ERR = 'elemento: ' + (e && e.name); }); } catch (e) {} }
      if (window.MIA_DIAG) window.MIA_DIAG('🎵 La música no ha arrancado como debía; la pongo por otro camino. Motivo: ' + (ULT_ERR || 'el iPhone no ha dado permiso de sonido todavía') + ' (' + M.diag() + ')'); } catch (e) {} }; setTimeout(function () { avisa(false); }, 1800); }
  };
  // Milisegundos que faltan para que acabe el tramo «a volumen normal» (para retrasar el saludo de Mía).
  M.espera = function () {
    if (!(sonando || cargando) || actualId !== (M.intro() || {}).id) return 0;
    if (!sonando) return PLENO_MS;
    if (usaEL && EL) return Math.max(0, Math.round(PLENO_MS - EL.currentTime * 1000));
    return Math.max(0, Math.round(PLENO_MS - (ctx.currentTime - t0) * 1000));
  };
  M.hablando = function (b) {
    b = !!b; if (b === hablandoAhora) return; hablandoAhora = b;
    // v202: en iPhone el <audio> no tiene volumen; con la copia `urlIos` la música ya va bajando sola, así que no se corta cuando habla Mía. Sin esa copia, como antes: se calla mientras habla y vuelve.
    if (usaEL && EL && sonando && !(ES_IOS && (porId(actualId) || {}).urlIos)) { try { if (b) EL.pause(); else if (!pausada) EL.play(); } catch (e) {} }
    if (ctx && nDuck) nDuck.gain.setTargetAtTime(b ? HABLANDO : 1, ctx.currentTime, b ? 0.25 : 0.9);
  };
  M.parar = function () { if (usaEL && EL) { try { EL.pause(); } catch (e) {} sonando = false; } fichaN++; cargando = false; pausada = false; cortaActual(); try { if (ctx && ctx.state === 'suspended') ctx.resume(); } catch (e) {} };
  // Al apagarse el micro se calla la música, salvo la intro: así no se corta si el micro tarda o falla justo al abrir.
  M.apagaMic = function () { var i = M.intro(); if (sonando && i && actualId === i.id && Date.now() - ultimaVez < 40000) return; M.parar(); };
  M.pausar = function () { if (!sonando || pausada) return false; pausada = true; if (usaEL && EL) { try { EL.pause(); } catch (e) {} return true; } try { ctx.suspend(); } catch (e) {} return true; };
  M.seguir = function () { if (!pausada) return false; pausada = false; if (usaEL && EL) { try { EL.play(); } catch (e) {} return true; } try { ctx.resume(); } catch (e) {} ultimaVez = Date.now(); return true; };
  // Pruebas de contraste para saber DÓNDE falla en un aparato: un tono simple de Web Audio y la intro por un <audio> normal.
  M.pruebaTono = function () {
    if (!grafo()) return 'No hay Web Audio';
    try { despierta(); var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 440; g.gain.value = 0.25; o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 1.2); return 'Tono de 1 s lanzado (contexto ' + ctx.state + ')'; } catch (e) { return 'Error: ' + e.message; }
  };
  M.pruebaElemento = function () {
    var c = M.intro() || CAT[0]; try { if (EL) { EL.pause(); } EL = nuevoEL(c); EL.volume = 1; var p = EL.play(); if (p && p.catch) p.catch(function (e) { ULT_ERR = 'elemento: ' + (e && e.name); }); return 'Intro por <audio> lanzada'; } catch (e) { return 'Error: ' + e.message; }
  };
  M.sonando = function () { return sonando && !pausada; };
  M.dormida = function () { return !!(ctx && ctx.state === 'suspended' && !pausada && M.encendida()); };   // el contexto existe pero el iPhone aún no lo ha despertado
  M.diag = function () { return (INFO ? INFO + ' · ' : '') + (nFade && nDuck && nVol ? 'ganancias ' + nFade.gain.value.toFixed(2) + '/' + nDuck.gain.value.toFixed(2) + '/' + nVol.gain.value.toFixed(2) + ' · ' : '') + 'contexto: ' + (ctx ? ctx.state : 'sin crear') + ' · ' + (sonando ? 'sonando' : cargando ? 'cargando' : 'parada') + ' · nivel ' + M.nivel() + ' de ' + NIV.length + (ULT_ERR ? ' · error: ' + ULT_ERR : '') + (/iP(hone|ad|od)/.test(navigator.userAgent || '') ? ' · audioSession: ' + ((navigator.audioSession && navigator.audioSession.type) || 'no hay') : ''); };
  M.actual = function () { return porId(actualId); };
  M.estado = function () { return { sonando: sonando, pausada: pausada, t: ctx ? ctx.currentTime - t0 : 0, fade: nFade ? nFade.gain.value : null, duck: nDuck ? nDuck.gain.value : null, vol: nVol ? nVol.gain.value : null, id: actualId }; };   // para las pruebas

  // Poner una canción (o la siguiente de las marcadas). Devuelve la canción elegida o null.
  M.poner = function (id) { var c = porId(id); if (!c || !M.marcada(c.id)) return null; poner(c, 'tema'); return c; };
  M.siguiente = function () {
    var l = M.marcadas(); if (!l.length) return { c: null, n: 0 };
    var i = -1; for (var k = 0; k < l.length; k++) if (l[k].id === actualId) i = k;
    if (l.length === 1 && i === 0) return { c: null, n: 1 };
    var c = l[(i + 1) % l.length]; poner(c, 'tema'); return { c: c, n: l.length };
  };
  // La música «está en contexto» si suena, o sonó hace menos de 5 minutos.
  M.enContexto = function () { return (sonando || pausada) || (ultimaVez && Date.now() - ultimaVez < 300000); };

  var SOLTAR = 0;   // v216: tras callar Mía o Marc, la música espera 1,2 s antes de subir
  setInterval(function () { if (!sonando) return; var h = habla(); if (h) SOLTAR = Date.now() + 1200; M.hablando(h || Date.now() < SOLTAR); }, 150);

  /* ---------- órdenes de voz ----------
     MUSICA.orden(raw, t) → {r, e, src} | null. Estrictas (frase entera) y con prudencia:
     · si la frase nombra YouTube, Spotify u otra app, no es mía: sigue su camino (acciones.js);
     · las órdenes cortas («otra», «sube», «para», «más bajo») solo valen si la música suena o sonó hace poco, y nunca mientras Mía está hablando
       (si la interrumpes, hablas con ella, no con la música);
     · «ponme la de X» solo si X es una canción que tengo marcada; si no, sigue su camino (YouTube/Spotify, como hasta ahora). */
  var PREF = /^(?:(?:mia|oye|hola|vale|venga|pues|ey|anda|a ver|bueno|ya|y|pero|entonces|por favor|porfa)\s+)+/;
  var SUF = /\s+(?:por favor|porfa|mia|gracias|ahora|ya)$/;
  var APPSN = /\b(?:youtube|you tube|spotify|deezer|apple music|netflix|radio|internet|la nube|google|alexa)\b/;
  var PEND = null;   // {ts}: esperando «¿Spotify, YouTube o una mía?»
  var MUSW = '(?:musica|musiquita|musiquilla|cancion|canciones|tema|temas|melodia|melodias)';
  var BAJOS = { max: /^(?:ponla|pon la musica|pon el volumen|sube la musica)? ?(?:al|a su|en el) (?:maximo|tope|todo)$/, min: /^(?:ponla|pon la musica)? ?(?:al|en el) minimo$/ };

  function listaTxt(l) { return l.map(function (c) { return '«' + c.titulo + '»'; }).join(', '); }
  function ok(r, e) { return { r: r, e: e || 'contenta', src: '🎵 Música de Mía · en tu móvil, sin gastar nada' }; }

  M.orden = function (raw, tIn) {
    var t = norm(tIn || raw).replace(/[¿?¡!.,;:"«»]/g, ' ').replace(/\s+/g, ' ').trim();
    t = t.replace(PREF, '').replace(SUF, '').replace(PREF, '').trim();
    if (!t || t.length > 90) { PEND = null; return null; }
    var pend = PEND && Date.now() - PEND.ts < 120000; PEND = null;
    // 00) respuesta a «Te pongo X. ¿Te va bien?» → se queda en lo mío, nunca pasa a YouTube/Spotify
    var conf = CONF && Date.now() - CONF < 120000; CONF = 0;
    if (conf) {
      if (/^(?:si|sii+|claro|vale|ok|okey|bien|perfecto|genial|me gusta|me va bien|si si|si claro|si perfecto|muy bien|guay|de acuerdo|esta bien|asi esta bien|dejala|dejala asi|esa)$/.test(t)) return ok('Perfecto, ahí la dejo. 🎶', 'contenta');
      if (/^(?:no|no gracias|otra|otra mas|esta no|esa no|no me gusta|cambiala|cambia)$/.test(t)) { if (M.marcadas().length > 1) { var rr = M.siguiente(); if (rr.c) { CONF = Date.now(); return ok('Te pongo «' + rr.c.titulo + '». ¿Te va bien?'); } } return ok('Es la única que tengo marcada; puedes añadir más en Ajustes ▸ Música de Mía.', 'curiosa'); }
    }

    // 0) respuesta a «¿Spotify, YouTube o una mía?»
    if (pend) {
      if (/^(?:una |alguna |la |las |de las |uno )?(?:tuyas?|tuyos?|mias?|de las tuyas|de las que tienes|de las que tengas|de las mias|las que tienes|las que tengas|la que quieras|la que tu quieras|la que tu elijas|cualquiera|la que sea|da igual|me da igual|una cualquiera|las tuyas)$/.test(t) || /^(?:pon|ponme|ponla|ponlas|pon una|ponme una)(?: de)?(?: las| la| una)? ?(?:tuya|tuyas|que quieras|que tu quieras|que tengas|cualquiera)?$/.test(t) && /tuya|quieras|tengas|cualquiera|una$/.test(t)) return jugarUna();
      if (/\bspotify\b/.test(t) || /\byou ?tube\b/.test(t)) return porApp(/spotify/.test(t) ? 'spotify' : 'youtube');
      if (/^(?:no|nada|ninguna|dejalo|olvidalo|nada gracias|no gracias|ya no)$/.test(t)) return ok('Vale, sin música.', 'contenta');
      // cualquier otra cosa: sigue su camino
    }
    if (APPSN.test(t)) return null;

    var sonaOpen = M.enContexto(), hablaMia = habla();

    // 1) pedir música en general → pregunta
    if (/^(?:(?:me |nos )?(?:pon|pones|ponme|ponnos|poner|ponga|puedes poner(?:me|nos)?|podrias poner(?:me|nos)?|quiero oir|quiero escuchar|quiero|dame|ponme algo de|tienes|tendras)) ?(?:algo de |un poco de |un poquito de |alguna |una |la |de la |otra )?(?:musica|musiquita|musiquilla|cancion|melodia)(?: por favor)?$|^(?:musica|musiquita|algo de musica|un poco de musica|musica por favor|quiero musica|quiero algo de musica|pon algo|ponme algo|pon algo de musica)$/.test(t)) {
      if (!M.marcadas().length) { return ok('Ahora no tengo ninguna canción marcada. Puedes marcarlas en Ajustes, en Música de Mía. ¿Quieres que te abra Spotify o YouTube?', 'curiosa'); }
      PEND = { ts: Date.now() };
      var q = ok('¿Prefieres Spotify, YouTube o una de las mías?', 'curiosa'); q.pend = 'cancion'; return q;   // si contesta un artista o una canción, sigue el camino de siempre (YouTube/Spotify)
    }
    // 2) música mía directamente
    if (/^(?:(?:me )?(?:pon|ponme|ponnos|pones|puedes poner(?:me)?|quiero oir|quiero escuchar)) ?(?:una |alguna |un poco de |algo de |otra )?(?:de |musica |cancion |cancion de |musica de )?(?:las tuyas|tuyas?|las que tienes|las que tengas|las mias)$/.test(t) || /^(?:pon|ponme) (?:musica|una cancion|una) (?:tuya|de las tuyas)$/.test(t)) return jugarUna();

    // 3) qué tienes
    if (/^(?:que (?:musica|canciones|temas|musicas|cosas) (?:tienes|hay|me puedes poner|puedes poner|sabes poner)|cuales son tus (?:canciones|musicas|temas)|que tienes para poner|dime (?:tus |las )?(?:canciones|musicas)|que (?:me )?(?:puedes|podrias) poner)$/.test(t)) {
      var l = M.marcadas(); if (!l.length) return ok('No tengo ninguna marcada ahora mismo. Marca las que quieras en Ajustes ▸ Música de Mía.', 'curiosa');
      return ok(l.length === 1 ? 'Ahora tengo una: ' + listaTxt(l) + '. Puedes marcar más o añadir las tuyas en Ajustes.' : 'Tengo ' + l.length + ': ' + listaTxt(l) + '. Dime cuál quieres.', 'contenta');
    }
    // 4) qué suena
    if (sonaOpen && /^(?:que (?:cancion|musica|tema) es(?: esta| esa| la que suena)?|como se llama (?:esta|esa|la cancion|la musica)(?: cancion)?|que suena|que es lo que suena|que estoy oyendo)$/.test(t)) {
      var a = M.actual(); return ok(a && M.sonando() ? 'Es «' + a.titulo + '».' : 'Ahora no suena nada.', 'curiosa');
    }
    // 5) arranque
    if (/^(?:(?:quita|quitame|quitar|apaga|apagame|desactiva|sin) (?:la )?(?:intro|musica de inicio|musica al arrancar|musica de arranque|musica al empezar|la musica cuando (?:te )?(?:enciendo|arranco|abro)))$|^no quiero (?:la )?(?:intro|musica (?:al arrancar|de inicio|de arranque|al empezar|cuando te enciendo))$/.test(t)) { M.encender(false); return ok('Hecho: ya no suena música al arrancar. Si la quieres otra vez, está en Ajustes ▸ Música de Mía.'); }
    if (/^(?:pon|ponme|activa|vuelve a poner|vuelve a activar) (?:la )?(?:intro|musica (?:al arrancar|de inicio|de arranque|al empezar|cuando te enciendo))$/.test(t)) { ls('mia_musica_on', '1'); return ok('Hecho: volverá a sonar la intro al arrancar.'); }

    // 6) parar / pausar / seguir
    var pideParar = new RegExp('^(?:(?:para|quita|quitame|apaga|apagame|corta|deten|detén|detenla|apagala|quitala|cortala|callala|silencia|pausa|pon en pausa)(?: la| esa| esta| el)? ?' + MUSW + '?|sin musica|ya esta bien de musica|no quiero (?:mas )?musica|dejalo de poner(?: musica)?|deja la musica)$').test(t);
    if (pideParar) {
      var conPal = new RegExp('\\b' + MUSW + '\\b').test(t) || /^sin musica|^no quiero|^ya esta bien/.test(t);
      if (conPal || (sonaOpen && !hablaMia)) {
        if (/\bpausa\b/.test(t)) { return ok(M.pausar() ? 'En pausa. Dime «sigue» para continuar.' : 'No hay nada sonando.'); }
        if (!(sonando || pausada)) return conPal ? ok('Ahora no está sonando nada.') : null;
        M.parar(); return ok('Hecho, la quito.');
      }
      return null;
    }
    if (pausada && /^(?:sigue|sigue con la musica|continua|continuala|continua la musica|reanuda|reanuda la musica|sigue la musica|vuelve a ponerla|ponla otra vez|quita la pausa)$/.test(t) && !hablaMia) { M.seguir(); return ok('Sigo.'); }

    // 7) volumen de la música
    var conMus = new RegExp('\\b' + MUSW + '\\b').test(t);
    var sube = /^(?:sube|subele|subela|sube un poco|sube mas|subela un poco|subela mas|un poco mas alto|un poco mas alta|mas alto|mas alta|mas fuerte|mas volumen|ponla mas alta|ponla mas fuerte|ponlo mas alto|que suene mas|que suene mas fuerte|mas altito|algo mas alta|algo mas alto)$/.test(t) || new RegExp('^(?:sube|subele|aumenta|pon mas fuerte|pon mas alta|sube un poco|sube mas) (?:el volumen de )?(?:la |esa |esta |tu )?' + MUSW + '(?: un poco| mas| un poquito)?$|^(?:la )?' + MUSW + ' mas (?:alta|fuerte)$|^mas volumen (?:a|para) la ' + MUSW + '$').test(t);
    var baja = /^(?:baja|bajale|bajala|baja un poco|baja mas|bajala un poco|bajala mas|un poco mas bajo|un poco mas baja|mas bajo|mas baja|mas bajito|mas bajita|mas flojo|mas floja|menos volumen|ponla mas baja|ponla mas bajita|ponlo mas bajo|que suene mas bajo|que suene mas flojo|algo mas baja|algo mas bajo)$/.test(t) || new RegExp('^(?:baja|bajale|baja un poco|baja mas|disminuye|pon mas baja|pon mas bajita|pon mas floja|baja mucho) (?:el volumen de )?(?:la |esa |esta |tu )?' + MUSW + '(?: un poco| mas| un poquito)?$|^(?:la )?' + MUSW + ' mas (?:baja|bajita|floja|bajo)$|^menos volumen (?:a|para) la ' + MUSW + '$').test(t);
    if (sube || baja) {
      var bare = !conMus && !/\bvolumen de la\b/.test(t);
      if (bare && (!sonaOpen || hablaMia)) return null;
      if (!(sonando || pausada) && !conMus) return null;
      var antes = M.nivel(), n = sube ? M.subir() : M.bajar();
      if (n === antes) return ok(sube ? 'Ya está al máximo.' : 'Ya está al mínimo. Si quieres, la quito.');
      return ok((sube ? 'Más alta' : 'Más baja') + ' (nivel ' + n + ' de ' + M.NIVELES + ').');
    }
    var mx = /^(?:ponla|ponlo|pon la musica|pon la cancion|sube la musica|sube la cancion) (?:al|a su|en el) (?:maximo|tope)$|^(?:musica|cancion) (?:al )?(?:maximo|tope)$/.test(t) || (sonaOpen && !hablaMia && /^(?:ponla|ponlo) (?:al|a su|en el) (?:maximo|tope)$/.test(t));
    var mn = /^(?:ponla|ponlo|pon la musica|pon la cancion|baja la musica|baja la cancion) (?:al|en el) minimo$|^(?:musica|cancion) (?:al )?minimo$/.test(t) || (sonaOpen && !hablaMia && /^(?:ponla|ponlo) (?:al|en el) minimo$/.test(t));
    if (mx || mn) { M.nivel(mx ? M.NIVELES : 1); return ok(mx ? 'Al máximo (nivel ' + M.NIVELES + ').' : 'Al mínimo (nivel 1).'); }
    var mnv = t.match(/^(?:pon|ponla|pon la musica|volumen de la musica) (?:en |al )?(?:el )?nivel (\d)$/);
    if (mnv && +mnv[1] >= 1 && +mnv[1] <= M.NIVELES && (conMus || sonaOpen)) { M.nivel(+mnv[1]); return ok('Nivel ' + mnv[1] + ' de ' + M.NIVELES + '.'); }

    // 8) otra / siguiente / esta no
    var otraBare = /^(?:mejor otra|mejor otra cancion|mejor otro|otra|otra mas|otra cancion|otra musica|otro tema|otro|siguiente|la siguiente|la siguiente cancion|pasa|pasa de esta|pasa de esa|salta|salta esta|cambia|cambiala|cambia de cancion|cambia la cancion|cambia la musica|esta no|esa no|esta cancion no|esa cancion no|no me gusta esta|no me gusta esa|no me gusta esta cancion|quita esta|no quiero esta|ponme otra|pon otra|poner otra|no pon otra|no ponme otra|puedes poner otra|podrias poner otra|puedes ponerme otra|puedes poner otra cancion|puedes poner otra musica|puedes ponerme otra cancion|quiero otra|quiero otra cancion|cambiar|cambiar esta|cambiar de cancion|ponme otra cancion|pon otra cancion|ponme otra musica|pon otra musica|ponme otro tema|pon otra distinta|otra distinta|otra diferente)$/.test(t);
    var otraMus = new RegExp('^(?:cambia|cambiar|cambiame|cambiala|pasa|salta|pon|poner|ponme|dame|quiero|puedes cambiar|puedes cambiarme|puedes poner|puedes ponerme) ?(?:de |la |esta |esa |otra |una |otra de )?' + MUSW + '(?: distinta| diferente| por otra)?$').test(t) && /cambia|pasa|salta|otra/.test(t);
    if (otraBare || otraMus) {
      var hay = M.enContexto() && !hablaMia;
      if (otraBare && !otraMus && !hay) return null;
      if (!M.marcadas().length) return ok('No tengo ninguna canción marcada. Márcalas en Ajustes ▸ Música de Mía.', 'curiosa');
      var r = M.siguiente();
      if (!r.c) return ok(r.n === 1 ? 'Es la única que tengo marcada ahora mismo. Puedes marcar más o añadir las tuyas en Ajustes ▸ Música de Mía.' : 'No tengo nada que poner.', 'curiosa');
      return ok('Te pongo «' + r.c.titulo + '».');
    }

    // 9) «ponme la de X» / «pon el Rising Sun»: solo si X es una canción que tengo marcada
    var m = t.match(/^(?:me )?(?:pon|ponme|ponnos|pones|reproduce|reproduceme|quiero oir|quiero escuchar|puedes poner(?:me)?|podrias poner(?:me)?) (?:la |el |lo |una |un |esa |esta |aquella )?(?:de |del |cancion |musica |tema |cancion de |musica de |tema de )*(.{2,60})$/);
    if (m) {
      var tema = busca(m[1]);
      if (tema) { M.poner(tema.id); return ok('Te pongo «' + tema.titulo + '».'); }
    }
    return null;
  };

  function jugarUna() {
    var l = M.marcadas(); if (!l.length) return ok('No tengo ninguna canción marcada. Márcalas en Ajustes ▸ Música de Mía.', 'curiosa');
    var c = l[Math.floor(Math.random() * l.length)]; M.poner(c.id); CONF = Date.now(); return ok('Te pongo «' + c.titulo + '». ¿Te va bien?');
  }
  function porApp(app) {
    var x = null; try { if (window.ACCIONES) x = window.ACCIONES.turno('abre ' + app, 'es'); } catch (e) { x = null; }
    return x || ok('Vale, abre ' + (app === 'spotify' ? 'Spotify' : 'YouTube') + ' tú; yo no puedo desde aquí.', 'contenta');
  }
  var VACIAS = /^(?:de|del|la|el|lo|las|los|una|un|esa|esta|que|me|te|tu|mi|con|por|en|y|o|cancion|musica|tema|temas|cancion|canciones|algo|poco|mas|mia|mias|tuya|tuyas)$/;
  function busca(q) {
    var qs = norm(q).replace(/[^a-z0-9ñ ]/g, ' ').split(/\s+/).filter(function (w) { return w.length >= 2 && !VACIAS.test(w); });
    if (!qs.length) return null;
    var mejor = null, pm = 0;
    M.marcadas().forEach(function (c) {
      var pajar = ' ' + norm(c.titulo) + ' ' + norm(c.claves || '') + ' ';
      var p = 0; qs.forEach(function (w) { if (pajar.indexOf(' ' + w + ' ') >= 0 || (w.length >= 5 && pajar.indexOf(' ' + w) >= 0)) p++; });
      if (p === qs.length && p > pm) { mejor = c; pm = p; }   // todas las palabras tienen que estar
    });
    return mejor;
  }

  // Cada vez que sales de la app y vuelves (más de 15 s), suena otra vez la intro. En iPhone puede hacer falta un toque: el siguiente gesto la despierta.
  var oculta = 0, tOculta = 0;
  document.addEventListener('visibilitychange', function () {
    try {
      if (document.visibilityState === 'hidden') { oculta = Date.now(); clearTimeout(tOculta); tOculta = setTimeout(function () { if (document.visibilityState === 'hidden' && sonando) M.parar(); }, 3000); }   // v202: un parpadeo (el aviso del micrófono) no corta la música
      else if (oculta) { var movil = /iP(hone|ad|od)|Android/.test(navigator.userAgent || ''); var largo = Date.now() - oculta > (movil ? 15000 : 300000); oculta = 0; if (largo && M.encendida() && window.__musica_hecha === true) {   // solo si ya había sonado (si nunca has pulsado «Despertar», no arranca ni cambia de música)
        window.__musica_hecha = false; M.parar(); M.otraIntro(); M.precarga(); M.iniciar(); } }
    } catch (e) {}
  });
  setTimeout(function () { try { if (M.encendida()) M.precarga(); } catch (e) {} }, 900);

  window.MUSICA = M;
})();
