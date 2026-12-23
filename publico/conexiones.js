/* M.I.A. · capa CONEXIONES (una por servicio, aisladas: si una falla o caduca, las demás siguen).
   Las claves de cada persona se guardan en su aparato y viajan a sus otros aparatos CIFRADAS con su contraseña
   (cuenta.js): el servidor de M.I.A. no puede leerlas. Lo que preguntas sí va a la empresa del cerebro que conteste.
   «mia» es el cerebro de prueba de M.I.A. (incluido con la cuenta, con un tope al día). */
var CONEX = (function () {
  'use strict';
  var INFO = {
    gemini: { nombre: 'Gemini (Google)', como: 'clave', web: 'https://aistudio.google.com/apikey', prefijo: 'AIza',
      nota: 'El mejor gratis. En el plan gratis, Google puede usar lo que le preguntas para mejorar sus productos.' },
    groq: { nombre: 'Groq', como: 'clave', web: 'https://console.groq.com/keys', prefijo: 'gsk_',
      nota: 'Muy rápido y gratis (cupo diario). Groq dice que no usa lo que le preguntas para entrenar.' },
    openrouter: { nombre: 'OpenRouter', como: 'unclic', web: 'https://openrouter.ai',
      nota: 'Un clic, sin copiar claves. Usa sus modelos gratis (cupo diario pequeño); algunos pueden usar lo preguntado para entrenar.' },
    deepseek: { nombre: 'DeepSeek (China, de pago)', como: 'clave', web: 'https://platform.deepseek.com/api_keys', prefijo: 'sk-',
      nota: 'Opcional y de pago con TU clave (muy barato: unos 0,15 $ por millón de palabras-pieza de entrada). Sus servidores están en China y pueden usar lo que preguntas para mejorar su servicio: NO es privado. Va el último de tus cerebros de pago, nunca de serie.' },
    pollinations: { nombre: 'Pollinations (sin cuenta)', como: 'sincuenta', web: 'https://pollinations.ai',
      nota: 'Sin cuenta ni clave. Muy limitado (aprox. 1 pregunta cada 15 s) y solo para uso personal. Lo preguntado va a sus servidores.' },
    mia: { nombre: 'Cerebro de M.I.A.', como: 'cuenta', web: '',
      nota: 'Incluido con tu cuenta: unas cuantas respuestas al día, para que M.I.A. funcione desde el primer minuto. Si conectas tus cerebros, se guarda para cuando los tuyos se agoten.' }
  };
  var LISTA = ['gemini', 'groq', 'openrouter', 'deepseek', 'pollinations'];
  function lget(k) { try { return localStorage.getItem('mia_con_' + k) || ''; } catch (e) { return ''; } }
  var callado = false;
  function lset(k, v) {
    var antes = lget(k);
    try { if (v) localStorage.setItem('mia_con_' + k, v); else localStorage.removeItem('mia_con_' + k); } catch (e) {}
    if (!callado && antes !== (v || '')) try { window.dispatchEvent(new Event('mia-conex')); } catch (e) {}   // cuenta.js lo sube cifrado
  }
  function limpiarClave(v) {   // a veces se pega con texto de más: nos quedamos con la parte que parece la clave
    v = String(v || '').trim(); var m = v.match(/(AIza[\w-]{30,}|gsk_\w{20,}|sk-or-[\w-]{20,}|sk-[\w-]{20,}|pk_[\w-]{10,}|sk_[\w-]{10,})/);
    return m ? m[1] : v.replace(/\s+/g, '');
  }
  function clave(p) { return lget(p); }
  function poner(p, v) { lset(p, p === 'pollinations' ? (v ? '1' : '') : limpiarClave(v)); }
  function activo(p) { if (p === 'mia') { var c = window.CUENTA && CUENTA.cerebro(); return !!(c && c.tope > 0); } return !!lget(p); }
  function activos() { return LISTA.concat(['mia']).filter(activo); }

  function pedir(url, op, ms) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms || 20000);
    op = op || {}; op.signal = c.signal;
    return fetch(url, op).then(function (r) {
      clearTimeout(t);
      return r.text().then(function (txt) {
        if (!r.ok) { var e = new Error('HTTP ' + r.status); e.http = r.status; e.cuerpo = txt.slice(0, 800); e.retry = r.headers.get('retry-after'); throw e; }
        try { return JSON.parse(txt); } catch (er) { var e2 = new Error('respuesta no JSON: ' + txt.slice(0, 100)); e2.roto = 1; throw e2; }
      });
    }, function (e) { clearTimeout(t); if (e && e.name === 'AbortError') { var e3 = new Error('tarda demasiado'); e3.lento = 1; throw e3; } var e4 = new Error('no llego (' + ((e && e.message) || e) + ')'); e4.red = 1; throw e4; });
  }

  // Igual que pedir(), pero leyendo la respuesta según llega (SSE) para poder empezar a hablar antes.
  // sacar(json) devuelve el trozo de texto nuevo; alTexto(acumulado) se llama cada vez que crece; al final devuelve el texto entero.
  function pedirFlujo(url, op, ms, sacar, alTexto) {
    if (!alTexto || !window.TextDecoder) return null;
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms || 20000);
    op = op || {}; op.signal = c.signal;
    return fetch(url, op).then(function (r) {
      if (!r.ok || !r.body || !r.body.getReader) {
        clearTimeout(t);
        return r.text().then(function (txt) {
          if (!r.ok) { var e = new Error('HTTP ' + r.status); e.http = r.status; e.cuerpo = txt.slice(0, 800); e.retry = r.headers.get('retry-after'); throw e; }
          var e5 = new Error('sin flujo'); e5.roto = 1; throw e5;
        });
      }
      var rd = r.body.getReader(), dec = new TextDecoder(), buf = '', acum = '', fin = '', crudo = '';
      function linea(l) {
        l = l.trim(); if (l.indexOf('data:') !== 0) return;
        var j = l.slice(5).trim(); if (!j || j === '[DONE]') return;
        try { var d = JSON.parse(j), x = sacar(d); if (x && x.t) { acum += x.t; try { alTexto(acum); } catch (e) {} } if (x && x.fin) fin = x.fin; } catch (e) {}
      }
      function paso() {
        return rd.read().then(function (q) {
          if (q.done) {
            if (buf) linea(buf); clearTimeout(t);
            if (!acum && crudo) { try { var x0 = sacar(JSON.parse(crudo)); if (x0 && x0.t) { acum = x0.t; fin = x0.fin || fin; } } catch (e) {} }   // el servidor contestó con JSON normal, no con flujo
            return { texto: acum, fin: fin };
          }
          var trozo = dec.decode(q.value, { stream: true }); if (crudo.length < 400000) crudo += trozo;
          buf += trozo;
          var ls = buf.split('\n'); buf = ls.pop(); ls.forEach(linea);
          return paso();
        });
      }
      return paso();
    }, function (e) { clearTimeout(t); if (e && e.name === 'AbortError') { var e3 = new Error('tarda demasiado'); e3.lento = 1; throw e3; } var e4 = new Error('no llego (' + ((e && e.message) || e) + ')'); e4.red = 1; throw e4; })
    .catch(function (e) { clearTimeout(t); if (e && e.name === 'AbortError') { var e6 = new Error('tarda demasiado'); e6.lento = 1; throw e6; } throw e; });
  }
  function sacarChat(d) { var ch = (d.choices || [])[0] || {}, dl = ch.delta || ch.message || {}, t = dl.content || ''; if (Array.isArray(t)) t = t.map(function (x) { return (x && x.text) || ''; }).join(''); return { t: t, fin: ch.finish_reason || '' }; }
  function sacarGemini(d) { var cd = (d.candidates || [])[0] || {}, ps = ((cd.content || {}).parts || []); return { t: ps.filter(function (p) { return !p.thought; }).map(function (p) { return p.text || ''; }).join(''), fin: cd.finishReason || '' }; }
  function textoFlujo(r) { if (!String(r.texto).trim()) throw new Error('respuesta vacía (fin: ' + (r.fin || '?') + ')'); return r.texto; }

  /* ---------- Gemini (Google), con clave ---------- */
  var NO_BUSCA = '\n\nESTA VEZ NO HAS PODIDO BUSCAR EN INTERNET (el buscador no ha respondido): si piden datos de ahora, di en una frase que ahora mismo no te ha respondido el buscador y que lo intenten otra vez en un momento (NO digas que no tienes acceso a internet: sí lo tienes); no los inventes ni prometas buscarlos luego.';
  function gemini(sistema, hist, op) {
    var k = clave('gemini'), modelo = op.modelo || 'gemini-flash-latest', sinSis = op.sinSistema;
    sinSis = sinSis || /gemma/.test(modelo);
    var h = hist.slice(); while (h.length && h[0].role !== 'user') h.shift(); if (!h.length) h = [{ role: 'user', content: '' }];
    if (sinSis) h[0] = { role: 'user', content: sistema + '\n\n---\n' + h[0].content };
    var body = { contents: h.map(function (x) { return { role: x.role === 'assistant' ? 'model' : 'user', parts: [{ text: x.content }] }; }),
      generationConfig: { maxOutputTokens: 700, temperature: 0.9 } };
    if (!op.sinPensar) {   // que no se quede «pensando» por dentro: para charlar no hace falta (igual que en el Fujitsu)
      if (/^gemini-2\.5/.test(modelo)) body.generationConfig.thinkingConfig = { thinkingBudget: /pro/.test(modelo) ? 128 : 0 };
      else if (/^gemini-/.test(modelo) && !/^gemini-(1|2\.0)/.test(modelo)) body.generationConfig.thinkingConfig = { thinkingLevel: /flash/.test(modelo) ? 'minimal' : 'low' };
    }
    if (!sinSis) body.systemInstruction = { parts: [{ text: sistema }] };
    if (op.web && !/gemma/.test(modelo)) body.tools = [{ google_search: {} }];
    var flujoG = pedirFlujo('https://generativelanguage.googleapis.com/v1beta/models/' + modelo + ':streamGenerateContent?alt=sse',
      { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': k }, body: JSON.stringify(body) }, op.ms || 9000, sacarGemini, op.alTexto);
    return (flujoG ? flujoG.then(function (r) { return { candidates: [{ content: { parts: [{ text: textoFlujo(r) }] } }] }; }) : pedir('https://generativelanguage.googleapis.com/v1beta/models/' + modelo + ':generateContent',
      { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': k }, body: JSON.stringify(body) }, op.ms || 9000))
      .then(function (d) {
        try { return d.candidates[0].content.parts.filter(function (p) { return !p.thought; }).map(function (p) { return p.text || ''; }).join(''); }
        catch (e) { var er = new Error('Gemini no devolvió texto (' + (((d.candidates || [])[0] || {}).finishReason || (d.promptFeedback || {}).blockReason || '?') + ')'); throw er; }
      }, function (e) {   // ajustes automáticos, como en el Fujitsu
        var cu = e.cuerpo || '';
        if (e.http === 400 && !sinSis && /developer instruction|system instruction|systemInstruction/i.test(cu)) return gemini(sistema, hist, Object.assign({}, op, { sinSistema: 1 }));
        if (e.http === 400 && op.web && /google_search|grounding|tool/i.test(cu)) return gemini(sistema + NO_BUSCA, hist, Object.assign({}, op, { web: 0 }));
        if (e.http === 400 && !op.sinPensar && /thinking/i.test(cu)) return gemini(sistema, hist, Object.assign({}, op, { sinPensar: 1 }));
        if (e.http === 429 && op.web) return gemini(sistema + NO_BUSCA, hist, Object.assign({}, op, { web: 0 }));   // v186: el límite de búsquedas de Google es aparte del de contestar: se reintenta sin buscar y sin marcar el modelo como agotado
        throw e;
      });
  }
  function geminiModelos() {
    return pedir('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100', { headers: { 'x-goog-api-key': clave('gemini') } }, 6000).then(function (d) {
      return (d.models || []).filter(function (m) { return (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0; }).map(function (m) { return m.name.split('/').pop(); })
        .filter(function (m) { return /flash|gemma/.test(m) && !/image|tts|live|audio|embed/.test(m); });
    }).catch(function () { return []; });
  }

  /* ---------- OpenRouter: un clic (OAuth PKCE, la clave se crea sola y se queda en este aparato) ---------- */
  function openrouter(sistema, hist, op) {
    var cab = { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + clave('openrouter') },
      body: JSON.stringify({ model: op.modelo || 'openrouter/free', messages: [{ role: 'system', content: sistema }].concat(hist), max_tokens: 900, temperature: 0.9, stream: !!op.alTexto }) };
    var fl = pedirFlujo('https://openrouter.ai/api/v1/chat/completions', cab, op.ms || 20000, sacarChat, op.alTexto);
    return fl ? fl.then(textoFlujo) : pedir('https://openrouter.ai/api/v1/chat/completions', cab, op.ms || 20000).then(chatTexto);
  }
  function b64url(buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function orEmpezar(vuelta) {
    var a = new Uint8Array(48); crypto.getRandomValues(a); var ver = b64url(a);
    try { localStorage.setItem('mia_or_ver', ver); } catch (e) {}
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(ver)).then(function (h) {
      var url = 'https://openrouter.ai/auth?callback_url=' + encodeURIComponent(vuelta) + '&code_challenge=' + b64url(h) + '&code_challenge_method=S256';
      // v228: Ajustes vive en un marco dentro de la app y OpenRouter no se deja abrir en un marco (se quedaba en blanco): se abre en la ventana entera
      try { window.top.location.href = url; } catch (e) { location.href = url; }
    });
  }
  function orCanjear(code) {
    var ver = ''; try { ver = localStorage.getItem('mia_or_ver') || ''; localStorage.removeItem('mia_or_ver'); } catch (e) {}
    if (!ver) return Promise.reject(new Error('Se ha perdido la conexión a medias. Vuelve a pulsar «Conectar con un clic».'));
    return pedir('https://openrouter.ai/api/v1/auth/keys', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: code, code_verifier: ver, code_challenge_method: 'S256' }) }, 20000)
      .then(function (d) { if (!d.key) throw new Error('OpenRouter no ha dado la clave.'); poner('openrouter', d.key); return true; });
  }

  /* ---------- Groq, con clave (comprobado 12/12/2026: deja llamar desde el navegador) ---------- */
  function groq(sistema, hist, op) {
    var cab = { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + clave('groq') },
      body: JSON.stringify(Object.assign({ model: op.modelo || 'openai/gpt-oss-120b', messages: [{ role: 'system', content: sistema }].concat(hist), max_tokens: 900, temperature: 0.9, stream: !!op.alTexto }, /gpt-oss/.test(op.modelo || 'openai/gpt-oss-120b') ? { reasoning_effort: 'low' } : {})) };
    var fl = pedirFlujo('https://api.groq.com/openai/v1/chat/completions', cab, op.ms || 15000, sacarChat, op.alTexto);
    return fl ? fl.then(textoFlujo) : pedir('https://api.groq.com/openai/v1/chat/completions', cab, op.ms || 15000).then(chatTexto);
  }

  /* ---------- DeepSeek (China): con TU clave y de pago; formato OpenAI. Sin «pensar» por dentro (más rápido y más barato) ---------- */
  function deepseek(sistema, hist, op) {
    var cab = { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + clave('deepseek') },
      body: JSON.stringify({ model: op.modelo || 'deepseek-flash', messages: [{ role: 'system', content: sistema }].concat(hist), max_tokens: 900, temperature: 0.9, thinking: { type: 'disabled' }, stream: !!op.alTexto }) };
    var fl = pedirFlujo('https://api.deepseek.com/chat/completions', cab, op.ms || 20000, sacarChat, op.alTexto);
    return fl ? fl.then(textoFlujo) : pedir('https://api.deepseek.com/chat/completions', cab, op.ms || 20000).then(chatTexto);
  }

  /* ---------- Pollinations: sin cuenta (último recurso antes de Pony) ---------- */
  function pollinations(sistema, hist, op) {
    return pedir('https://text.pollinations.ai/openai', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'openai', messages: [{ role: 'system', content: sistema }].concat(hist), private: true }) }, op.ms || 20000).then(chatTexto);
  }

  function chatTexto(d) {
    var ch = (d.choices || [])[0] || {}, m = ch.message || {}, t = m.content || '';
    if (Array.isArray(t)) t = t.map(function (x) { return (x && x.text) || ''; }).join('');
    if (!String(t).trim()) throw new Error('respuesta vacía (fin: ' + (ch.finish_reason || '?') + ')');
    return t;
  }
  /* ---------- cerebro de M.I.A. (servidor propio, con tope por persona) ---------- */
  function mia(sistema, hist, op) {
    return pedir('/api/pensar', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sistema: sistema, hist: hist }) }, op.ms || 25000)
      .then(function (d) { if (window.CUENTA) CUENTA.usoCerebro(d.tope, d.quedan, d.mes); return d.reply; }, function (e) {
        if (e.http === 429 && /"ritmo"/.test(e.cuerpo || '')) { var r = new Error('cupo agotado (minuto)'); r.cuota = 1; r.motivo = 'minuto'; r.hasta = Date.now() / 1000 + 60; throw r; }   // Plus L1: demasiado seguido: un minuto
        if (e.http === 429 && /cupo_mes/.test(e.cuerpo || '')) {   // Plus L1: Plus gastó su cupo del mes: vuelve el día 1 (Pony mientras tanto)
          var n = new Date(), s1 = Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + 1, 1) / 1000 + 10;
          if (window.CUENTA) CUENTA.usoCerebro(null, 0, 100);
          var m = new Error('cupo agotado (dia)'); m.cuota = 1; m.motivo = 'dia'; m.hasta = s1; throw m;
        }
        if (e.http === 429) {   // tope del día (de la persona o de todos): vuelve a medianoche UTC (01:00 en España)
          var x = new Date(), seg = 86400 - (x.getUTCHours() * 3600 + x.getUTCMinutes() * 60 + x.getUTCSeconds()) + 10;
          if (window.CUENTA && /cupo_usuario/.test(e.cuerpo || '')) CUENTA.usoCerebro(null, 0);
          else if (/cupo_global/.test(e.cuerpo || '')) /* (incluye cupo_global_plus) */ { try { window.dispatchEvent(new Event('mia-cupo-global')); } catch (x) {} }   // v124: hoy se ha gastado lo de todos
          var c = new Error('cupo agotado (dia)'); c.cuota = 1; c.motivo = 'dia'; c.hasta = Date.now() / 1000 + seg; throw c;
        }
        throw e;
      });
  }
  var FN = { gemini: gemini, groq: groq, openrouter: openrouter, deepseek: deepseek, pollinations: pollinations, mia: mia };
  function llamar(p, sistema, hist, op) { return FN[p](sistema, hist, op || {}); }

  function exportar() { var o = {}; LISTA.forEach(function (p) { if (lget(p)) o[p] = lget(p); }); return o; }
  // total: lo que llega de la cuenta manda (si en otro aparato quitaste una clave, aquí también se quita)
  function importar(o, total) { callado = !!total; try { LISTA.forEach(function (p) { if (o && o[p]) lset(p, o[p]); else if (total) lset(p, ''); }); } finally { callado = false; } }
  function pista(p) { var k = clave(p); return k ? 'empieza por «' + k.slice(0, 4) + '…», ' + k.length + ' caracteres' : 'sin clave'; }

  return { INFO: INFO, LISTA: LISTA, clave: clave, poner: poner, activo: activo, activos: activos, llamar: llamar,
    geminiModelos: geminiModelos, orEmpezar: orEmpezar, orCanjear: orCanjear, exportar: exportar, importar: importar, pista: pista };
})();
