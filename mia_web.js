/* Mía web · une la cara (mia.html, la MISMA que en el Fujitsu) con las capas que viven en el aparato:
   memoria.js (MEMORIA), conexiones.js (CONEXIONES), pony.js (PONY).
   La cara pide cosas a «/ask», «/charla», «/perfil»… como si hubiera un servidor; aquí se contestan
   dentro del propio aparato. Nada pasa por ningún servidor de Mía (no lo hay).
   Si alguna capa falla, la cara recibe un error y contesta Mini Pony: nunca silencio. */
(function () {
  'use strict';
  window.MIA_WEB = 1;
  var real = window.fetch.bind(window);
  function J(o, st) { return new Response(JSON.stringify(o), { status: st || 200, headers: { 'Content-Type': 'application/json' } }); }
  function cuerpo(op) { try { return JSON.parse((op && op.body) || '{}'); } catch (e) { return {}; } }
  function priv() { return MEM.get('privado', { local: false, sin_memoria: false }); }
  function vozLocalHay() { try { return (speechSynthesis.getVoices() || []).some(function (v) { return v.localService && /^(es|ca|en)/i.test(v.lang); }); } catch (e) { return false; } }
  var seqE = 0;
  var R = {
    'POST /ask': function (d) { return PONY.preguntar(d.text, d.lang, d.tono, { test: d.test, solo: d.solo }); },
    'POST /charla': function (d) { var c = PONY.hoyConv(); return Promise.all([PONY.guardarCharla(c, 'user', String(d.tu || '')), PONY.guardarCharla(c, 'assistant', String(d.mia || ''))]).then(function () { return { ok: 1 }; }); },
    'GET /perfil': function () { return { nombre: PONY.nombre() }; },
    'GET /energia': function () { return PONY.energia(); },
    'GET /privado': function () { return Object.assign({}, priv(), { piper: vozLocalHay(), oido: 'aparato' }); },
    'POST /privado': function (d) { var p = { local: !!d.local, sin_memoria: !!(d.local && d.sin_memoria) }; MEM.set('privado', p); return Object.assign({}, p, { piper: vozLocalHay() }); },
    'GET /oido': function () { return { estado: 'no', detalle: 'en la app se usa el oído de este aparato' }; },
    'POST /oido/frase': function () { return { n: 0 }; },
    'POST /cuerpo': function () { return { lider: null }; },
    'POST /escena': function () { return { ok: 1 }; },
    'GET /escena': function () { return new Promise(function (res) { setTimeout(function () { res({ seq: ++seqE, edad: 999 }); }, 30000); }); }
  };
  window.fetch = function (u, op) {
    if (typeof u === 'string' && u.charAt(0) === '/') {
      var path = u.split('?')[0], k = ((op && op.method) || 'GET').toUpperCase() + ' ' + path;
      if (R[k]) {
        return (window.MEM ? MEM.listo : Promise.resolve()).then(function () { return R[k](cuerpo(op), u); })
          .then(function (x) { return x instanceof Response ? x : J(x); })
          .catch(function (e) { return J({ error: 'interno', detalle: ['capa web: ' + ((e && e.message) || e)], espera: 60, motivo: 'otro' }); });
      }
      if (path === '/tts') return Promise.resolve(new Response('', { status: 404 }));
    }
    return real(u, op);
  };
  window.addEventListener('load', function () {
    try { window.__mia && window.__mia.noServerVoice(); } catch (e) {}
    var aj = document.getElementById('aj');
    if (aj) { aj.style.display = ''; aj.onclick = function () { location.href = 'ajustes.html'; }; }
    var ver = document.getElementById('ver'); if (ver) ver.title = 'Mía web: todo vive en este aparato';
    setTimeout(function () {
      try {
        if (!window.CONEX || !CONEX.activos().length) {
          var d = document.getElementById('dtxt'); if (d) { d.textContent = 'Sin cerebros conectados: contesta Mini Pony. Pulsa ⚙ → «Conecta tus cerebros».'; d.style.color = '#e5c35a'; }
        }
      } catch (e) {}
    }, 2500);
    setTimeout(function () { try { PONY.reflexionar(); } catch (e) {} }, 8000);
  });
})();
