/* M.I.A. · une la cara (mia.html) con las capas del aparato: memoria.js, conexiones.js, pony.js y cuenta.js.
   La cara pide cosas a «/ask», «/charla», «/perfil»…; aquí se contestan dentro del propio aparato (Pony y Mini Pony),
   y cuenta.js sincroniza la memoria con la cuenta de la persona. v106: sin cuenta se puede probar (invitado): una franja abajo invita a crearla.
   Si alguna capa falla, la cara recibe un error y contesta Mini Pony: nunca silencio. */
(function () {
  'use strict';
  window.MIA_WEB = 1;
  if (window.CUENTA) MEM.listo.then(CUENTA.exigir);   // sin sesión → se entra como invitado (v106)
  // v106: franja para quien prueba sin cuenta. Sin estilos escritos en el HTML (la política de seguridad no los deja): se ponen desde aquí
  function franjaInvitado() {
    if (document.getElementById('invbar')) return;
    var b = document.createElement('div'); b.id = 'invbar'; b.setAttribute('role', 'note');
    b.innerHTML = 'Estás probando a Mía sin cuenta: tu memoria se guarda solo en este aparato, pero lo que Mía no sabe contestar sola se pregunta a su cerebro en la nube. <a href="entrar.html#crear">Crear cuenta</a> · <a href="entrar.html">Entrar</a><br><small>Mía es una IA (mínimo 14 años). Al usarla aceptas los <a href="terminos.html" target="_blank" rel="noopener">Términos</a> y la <a href="privacidad.html" target="_blank" rel="noopener">Privacidad</a>.</small>';
    var st = b.style; st.position = 'fixed'; st.left = '0'; st.right = '0'; st.top = '0'; st.zIndex = '30'; st.background = '#1d1620'; st.color = '#cfd3ea'; st.fontSize = '12.5px';
    st.lineHeight = '1.35'; st.textAlign = 'center'; st.padding = 'calc(env(safe-area-inset-top, 0px) + 5px) 12px 5px'; st.borderBottom = '1px solid #3a2c34';
    Array.prototype.forEach.call(b.querySelectorAll('a'), function (a) { a.style.color = '#9db4ff'; });
    var sm = b.querySelector('small'); sm.style.color = '#8d97c4'; sm.style.fontSize = '11px';
    document.body.appendChild(b); document.body.style.boxSizing = 'border-box'; document.body.style.paddingTop = b.offsetHeight + 'px';
  }
  window.addEventListener('mia-invitado', function () { if (document.body) franjaInvitado(); else window.addEventListener('load', franjaInvitado); });
  var real = window.fetch.bind(window);
  function J(o, st) { return new Response(JSON.stringify(o), { status: st || 200, headers: { 'Content-Type': 'application/json' } }); }
  function cuerpo(op) { try { return JSON.parse((op && op.body) || '{}'); } catch (e) { return {}; } }
  function priv() { return MEM.get('privado', { local: false, sin_memoria: false }); }
  function vozLocalHay() { try { return (speechSynthesis.getVoices() || []).some(function (v) { return v.localService && /^(es|ca|en)/i.test(v.lang); }); } catch (e) { return false; } }
  var seqE = 0;
  var R = {
    'POST /ask': function (d) { return PONY.preguntar(d.text, d.lang, d.tono, { test: d.test, solo: d.solo }); },
    'POST /charla': function (d) { var c = PONY.hoyConv(); return Promise.all([PONY.guardarCharla(c, 'user', String(d.tu || '')), PONY.guardarCharla(c, 'assistant', String(d.mia || ''))]).then(function () { return { ok: 1 }; }); },
    // v95: la conversación de un día (hoy si no se dice) y cuál es el día anterior con conversación
    'GET /historial': function (d, u) {
      var m = /[?&]dia=(\d{8})/.exec(u || ''), h = new Date(), hoy = h.getFullYear() + ('0' + (h.getMonth() + 1)).slice(-2) + ('0' + h.getDate()).slice(-2), dia = m ? m[1] : hoy;
      return Promise.all([MEM.delDiaTodo(dia), MEM.diaAntes(dia)]).then(function (r) {
        return { dia: dia, antes: r[1], msgs: r[0].slice(-300).map(function (x) { return { rol: x.rol === 'user' ? 'user' : 'assistant', texto: String(x.texto || '').slice(0, 4000) }; }) };
      });
    },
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
    // v95: la voz y el idioma se eligen en Ajustes ▸ Personalización
    var ver = document.getElementById('ver'); if (ver) ver.title = 'M.I.A.: tu memoria está en tu cuenta y en este aparato';
    setTimeout(function () {
      try {
        if (!window.CONEX || !CONEX.activos().length) {
          var d = document.getElementById('dtxt'); if (d) { d.textContent = 'Sin cerebros disponibles ahora: contesta Mini Pony. En ⚙ puedes conectar los tuyos.'; d.style.color = '#e5c35a'; }
        }
      } catch (e) {}
    }, 2500);
    setTimeout(function () { try { PONY.reflexionar(); } catch (e) {} }, 8000);
  });
})();

/* sin zoom: iOS ignora user-scalable=no, así que se frena el pellizco y el doble toque */
;(function(){try{['gesturestart','gesturechange','gestureend'].forEach(function(e){document.addEventListener(e,function(x){x.preventDefault()},{passive:false})});var u=0;document.addEventListener('touchend',function(x){var t=Date.now();if(t-u<350&&x.target.tagName!=='INPUT'&&x.target.tagName!=='TEXTAREA')x.preventDefault();u=t},{passive:false});document.addEventListener('touchmove',function(x){if(x.touches&&x.touches.length>1)x.preventDefault()},{passive:false})}catch(e){}})();
