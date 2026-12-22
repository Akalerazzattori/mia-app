/* M.I.A. · CEREBRO PEQUEÑO EN EL APARATO (v181).
   Qwen3.5-0.8B + LoRA propia (v3), formato GGUF Q4_K_M (~535 MB), ejecutado con wllama (llama.cpp en WebAssembly).
   · Es OPCIONAL: no se baja nada hasta que la persona lo pide (Ajustes). Se baja una vez y queda en el aparato.
   · Va DESPUÉS de todo lo fijo (crisis, salud, órdenes de memoria, respuestas fijas) y SOLO para encargos, búsquedas,
     acciones del móvil y charla ligera. Lo grave, lo triste y lo que no sabe, va a los cerebros de siempre.
   · Si no está listo, tarda más de 8 s o la respuesta no pasa los filtros, no pasa nada: sigue el camino de siempre.
   · El texto «sistema» es el FORMATO CORTO v2.2 (cerebros/prueba_entrenamiento/formato_corto.py): el mismo con el que se entrenó.
   API: CEREBRO_LOCAL.estado() · .bajar(progreso) · .quitar() · .vale(texto) · .contestar(texto, turnos, capas) → Promise<{reply,emotion}|null> */
(function () {
  'use strict';
  var MODELO = {
    url: 'https://mia-app.akale-razzattori.workers.dev/api/modelo/mia-v3-q4_k_m.gguf',   // R2 (bucket mia-modelos) servido por el Worker con Range y CORS; no pasa por el portero
    bytes: 534707168,
    sha256: '63291484fce35180e4f3cfcb058b5369f3409fc34a6acf401e0395ee7ba50409',   // huella del fichero original (referencia; ver «etag»)
    etag: '0b981ebbb8b3ecbfa71c6879b61cc964-16',   // ETag del objeto en R2 (cambia si cambia un solo byte): se comprueba ANTES de bajarlo (auditoría 22/12)
    version: 'v3'
  };
  var CLAVE = 'cerebro_local';
  var LIMITE_MS = 8000;
  var W = null, cargando = null, listo = false, error = '', lentos = 0;   // lentos: veces seguidas que pasó de 8 s; con 2 se aparta por esta sesión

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
  function mensajes(turnos, capas) {
    var ms = [{ role: 'system', content: sistema(capas) }], ult = (turnos || []).slice(-7);
    if (ult.length % 2 === 0) ult = ult.slice(1);
    ult.forEach(function (t, i) { ms.push({ role: i % 2 === 0 ? 'user' : 'assistant', content: String(t) }); });
    return ms;
  }

  // ---------- qué mensajes le tocan ----------
  var GRAVE = /\b(?:muert[oa]s?|muerte|morir|morirme|suicid\w*|funeral|entierro|fallec\w*|hospital|urgencias|enferm[oa]\w*|cancer|diagnostic\w*|medico|doctor|medicin\w*|pastillas?|dolor|ansiedad|deprim\w*|triste\w*|llorar|lloro|miedo|panico|angustia|solo|sola|soledad|agobi\w*|abus\w*|maltrat\w*|violen\w*|pega\w*|amenaz\w*|polic\w*|denunci\w*|abogad\w*|divorci\w*|embaraz\w*|aborto|droga\w*|alcohol\w*|banco|tarjeta|contrasen\w*|clave|pin|iban|dni|dinero|prestamo|hipoteca|invertir|bitcoin|vot\w+|elecciones|partido|politic\w*|religion|dios)\b/;
  var IDENTIDAD = /\b(?:quien (?:eres|te (?:ha|hizo|creo|programo))|que eres|como te llamas|quien es (?:tu|el) (?:creador|dueno)|eres (?:un[ao]? )?(?:ia|robot|humano|persona|chatgpt|gemini|pony)|cuantos anos tienes|donde vives|eres (?:chico|chica|hombre|mujer))\b/;
  var ENCARGO = /\b(?:escrib\w+|redact\w+|traduc\w+|resum\w+|program\w+|codigo|poema|cuento|carta|correo|mensaje|lista|recet\w+|busca\w*|investiga|averigua|dime (?:quien|que|cuando|donde|cuanto)|pon(?:me)?|abre|abrir|llama\w*|manda\w*|ruta|mapa|youtube|spotify|whatsapp|sms)\b/;
  function sn(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function vale(texto) {
    var t = sn(texto).replace(/[¿?¡!.,;:]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t || t.length > 220) return false;
    if (GRAVE.test(t) || IDENTIDAD.test(t)) return false;
    if (/\[\.\.tapada\]/.test(texto)) return false;
    if (ENCARGO.test(t)) return true;
    return t.length <= 90;    // charla ligera: frases cortas
  }

  // ---------- estado y descarga ----------
  function estado() {
    var a = ajuste();
    return { instalado: !!a.instalado, version: a.version || '', listo: listo, cargando: !!cargando, error: error, bytes: MODELO.bytes,
      soporta: typeof WebAssembly === 'object' && (navigator.deviceMemory == null || navigator.deviceMemory >= 4), wifi: !(navigator.connection && navigator.connection.type === 'cellular') };
  }
  function motor() {
    if (W) return Promise.resolve(W);
    return import('./motores/wllama/wllama.min.js').then(function (m) {
      W = new m.Wllama({ default: 'motores/wllama/wllama.wasm' }, { suppressNativeLog: true, allowOffline: true });
      W.setCompat({ wasm: 'motores/wllama/wllama-compat.wasm' });   // navegadores sin JSPI o sin SIMD relajado (Safari, Chrome antiguo): versión «compat» alojada aquí, sin CDN
      return W;
    });
  }
  function cargar(progreso, soloCache) {
    if (listo) return Promise.resolve(true);
    if (cargando) return cargando;
    cargando = motor().then(function (w) {
      return w.loadModelFromUrl(MODELO.url, { n_ctx: 1024, useCache: true, progressCallback: function (p) { if (progreso && p && p.total) progreso(p.loaded / p.total); } });
    }).then(function () { listo = true; error = ''; var a = ajuste(); a.instalado = true; a.version = MODELO.version; guardar(a); return true; })
      .catch(function (e) { error = String((e && e.message) || e).slice(0, 160); listo = false; return false; })
      .then(function (ok) { cargando = null; return ok; });
    return cargando;
  }
  // Antes de la primera descarga: el servidor tiene que servir EXACTAMENTE el modelo esperado (mismo tamaño y mismo ETag). Si alguien cambiara el fichero en R2, no se baja.
  function comprobar() {
    if (typeof fetch !== 'function') return Promise.resolve(true);
    return fetch(MODELO.url, { method: 'HEAD', cache: 'no-store' }).then(function (r) {
      if (!r.ok) { error = 'No he podido comprobar el modelo (' + r.status + '). Inténtalo más tarde.'; return false; }
      var et = String(r.headers.get('ETag') || '').replace(/^W\//, '').replace(/"/g, ''), n = parseInt(r.headers.get('Content-Length') || '0', 10);
      if (et !== MODELO.etag || n !== MODELO.bytes) { error = 'El modelo del servidor no es el esperado: no lo bajo.'; return false; }
      return true;
    }).catch(function () { error = 'No he podido comprobar el modelo. ¿Hay internet?'; return false; });
  }
  function bajar(progreso) { var a = ajuste(); a.activo = true; guardar(a); if (listo) return Promise.resolve(true);
    return comprobar().then(function (ok) { return ok ? cargar(progreso) : (a.activo = false, guardar(a), false); }); }
  function quitar() {
    var a = ajuste(); a.activo = false; a.instalado = false; guardar(a); listo = false;
    return (W && W.cacheManager && W.cacheManager.clear ? W.cacheManager.clear() : Promise.resolve()).catch(function () {});
  }
  // al arrancar: si la persona ya lo instaló, se carga en segundo plano (sale de la caché del aparato, sin red)
  setTimeout(function () { var a = ajuste(); if (a.activo && a.instalado) cargar(null, true); }, 4000);

  // ---------- contestar ----------
  var EMOS = ['contenta', 'pensando', 'hablando'];
  function filtrar(r, texto) {
    r = String(r || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    if (r.length < 2 || r.length > 600) return null;
    if (/^\s*lo busco\b/i.test(r)) return null;                     // «lo busco»: lo hace el camino de siempre (cerebro grande + búsqueda)
    if (/(.{12,})\1{2,}/.test(r)) return null;                        // se repite en bucle
    if (/\b(?:ya (?:lo )?he (?:abierto|llamado|mandado|enviado)|hecho[.!])/i.test(r)) return null;   // no dice «hecho»: la app pregunta antes
    if (/\b(?:me dijiste|me contaste|recuerdo que)\b/i.test(r)) return null;   // no inventa recuerdos
    return r;
  }
  function contestar(texto, turnos, capas) {
    var a = ajuste();
    if (!a.activo || !listo || !W || lentos >= 2 || !vale(texto)) return Promise.resolve(null);
    var ctl = typeof AbortController === 'function' ? new AbortController() : null, fin = false;
    var tope = new Promise(function (res) { setTimeout(function () { if (!fin) { lentos++; if (ctl) ctl.abort(); } res(null); }, LIMITE_MS); });
    var gen = W.createChatCompletion({
      messages: mensajes((turnos || []).concat([texto]), capas), max_tokens: 80, temperature: 0.6, top_p: 0.9, stream: false,
      chat_template_kwargs: { enable_thinking: false }, abortSignal: ctl ? ctl.signal : undefined
    }).then(function (x) {
      var r = filtrar(x && x.choices && x.choices[0] && x.choices[0].message && x.choices[0].message.content, texto);
      if (r || !fin) lentos = 0;
      return r ? { reply: r, emotion: 'hablando' } : null;
    }).catch(function () { return null; });
    return Promise.race([gen, tope]).then(function (r) { fin = true; return r; });
  }

  // medida de velocidad (diagnóstico para probar en un móvil): una respuesta sin tope de tiempo; devuelve ms, caracteres y la respuesta cruda
  function medir(texto, tokens) {
    if (!listo || !W) return Promise.resolve({ error: 'no está cargado' });
    var t0 = Date.now();
    return W.createChatCompletion({ messages: mensajes([texto || 'hola mía, qué tal estás'], { estado: 'grande' }), max_tokens: tokens || 40, temperature: 0.6, stream: false, chat_template_kwargs: { enable_thinking: false } })
      .then(function (x) { var r = String((x && x.choices && x.choices[0] && x.choices[0].message && x.choices[0].message.content) || ''); var u = x && x.usage || {};
        return { ms: Date.now() - t0, chars: r.length, usage: u, respuesta: r, hilos: navigator.hardwareConcurrency }; })
      .catch(function (e) { return { ms: Date.now() - t0, error: String((e && e.message) || e) }; });
  }

  window.CEREBRO_LOCAL = { estado: estado, bajar: bajar, quitar: quitar, vale: vale, contestar: contestar, medir: medir, sistema: sistema, mensajes: mensajes, modelo: MODELO };
})();
