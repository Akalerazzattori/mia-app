/* M.I.A. · une la cara (mia.html) con las capas del aparato: memoria.js, conexiones.js, pony.js y cuenta.js.
   La cara pide cosas a «/ask», «/charla», «/perfil»…; aquí se contestan dentro del propio aparato (Pony y Mini Pony),
   y cuenta.js sincroniza la memoria con la cuenta de la persona. v106: sin cuenta se puede probar (invitado); v128: avisos de cuenta y de Mía Plus (tarjetas con el estilo de entrar).
   Si alguna capa falla, la cara recibe un error y contesta Mini Pony: nunca silencio. */
(function () {
  'use strict';
  window.MIA_WEB = 1;
  if (window.CUENTA) MEM.listo.then(CUENTA.exigir);   // sin sesión → se entra como invitado (v106)
  // v106: franja para quien prueba sin cuenta. Sin estilos escritos en el HTML (la política de seguridad no los deja): se ponen desde aquí
  /* ---------- v128: avisos con el estilo de la pantalla de entrar (ojos + «M.I.A») ----------
     1. Bienvenida sin cuenta: al abrir, una vez por sesión (id «invbar»; v127 dejó de empujar la pantalla).
     2. «Hazte cuenta»: sin cuenta, al gastar 5 de las respuestas avanzadas del día. Con «No volver a mostrar».
     3. Respuestas avanzadas agotadas: sin cuenta → crear cuenta (10 más hoy); con cuenta → Mía Plus. Una vez al día.
     4. «Mía está muy solicitada»: se gastó lo gratis de todos antes que lo tuyo. Una vez al día.
     Todas se cierran con ✕, con su botón o tocando fuera, y no mueven nada. Sin estilos en el HTML (la política de seguridad
     no los deja): se ponen desde aquí. Las «respuestas avanzadas» son las del cerebro de M.I.A.; lo básico (Mini Pony) no gasta. */
  function S(el, o) { for (var k in o) el.style[k] = o[k]; return el; }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} }
  function hoyL() { return new Date().toISOString().slice(0, 10); }
  function tarjeta(o) {   // o: {id, titulo, texto, botones:[{t, href|fn, pri}], google, legal, alCerrar}
    if (document.getElementById(o.id) || document.querySelector('.mia-aviso')) return null;
    var v = document.createElement('div'); v.id = o.id; v.className = 'mia-aviso'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true');
    S(v, { position: 'fixed', left: '0', right: '0', top: '0', bottom: '0', zIndex: '60', background: 'rgba(5,6,10,.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', fontFamily: 'system-ui,-apple-system,"Segoe UI",sans-serif' });
    var c = S(document.createElement('div'), { position: 'relative', background: '#151924', border: '1px solid #283044', borderRadius: '18px', padding: '24px 20px 16px', width: 'min(400px,100%)', color: '#eef1f7', fontSize: '15px', lineHeight: '1.45', textAlign: 'center', boxShadow: '0 10px 40px #000a' });
    c.className = 'c'; v.appendChild(c);
    var x = S(document.createElement('button'), { position: 'absolute', top: '10px', right: '12px', background: 'none', border: '0', color: '#9aa3b5', fontSize: '18px', cursor: 'pointer' });
    x.type = 'button'; x.className = 'x'; x.setAttribute('aria-label', 'Cerrar'); x.textContent = '✕'; c.appendChild(x);
    var ojos = S(document.createElement('div'), { display: 'flex', justifyContent: 'center', gap: '26px', margin: '2px 0 10px' });
    for (var k = 0; k < 2; k++) ojos.appendChild(S(document.createElement('i'), { width: '30px', height: '14px', border: '4px solid #6fb7ff', borderTop: '0', borderRadius: '0 0 30px 30px', display: 'block' }));
    c.appendChild(ojos);
    c.appendChild(S(document.createElement('div'), { fontSize: '22px', fontWeight: '700', letterSpacing: '.12em', textIndent: '.12em', marginBottom: '10px' })).textContent = 'M.I.A';
    var h = S(document.createElement('b'), { display: 'block', fontSize: '17px', marginBottom: '6px' }); h.className = 't'; h.textContent = o.titulo; c.appendChild(h);
    var p = S(document.createElement('p'), { margin: '0 0 14px', color: '#c9cfdc' }); p.textContent = o.texto; c.appendChild(p);
    if (o.extra) c.appendChild(o.extra);   // v150: contenido propio (la casilla de salud de los permisos)
    // v130: «Continuar con Google» directamente en el aviso (si Google está activado); al volver, la página de entrar termina el trabajo
    var g = null;
    if (o.google && window.ACCESO) { g = S(document.createElement('div'), { display: 'flex', justifyContent: 'center', minHeight: '44px', margin: '0 0 4px' }); g.className = 'gbtn'; c.appendChild(g); }
    function cerrar() { v.remove(); if (o.alCerrar) o.alCerrar(); }
    (o.botones || []).forEach(function (b) {
      var e = document.createElement(b.href ? 'a' : 'button'); e.textContent = b.t; e.className = b.clase || '';
      if (b.href) e.href = b.href; else { e.type = 'button'; e.onclick = function () { if (b.fn) b.fn(e); if (!b.queda) cerrar(); }; }
      S(e, b.pri ? { display: 'block', boxSizing: 'border-box', width: '100%', marginTop: '8px', padding: '13px', border: '0', borderRadius: '11px', background: '#6c8cff', color: '#fff', fontSize: '16px', fontWeight: '600', textDecoration: 'none', cursor: 'pointer' }
        : b.sec ? { display: 'block', boxSizing: 'border-box', width: '100%', marginTop: '8px', padding: '12px', border: '1px solid #283044', borderRadius: '11px', background: 'transparent', color: '#eef1f7', fontSize: '15px', textDecoration: 'none', cursor: 'pointer' }
        : { display: 'block', width: '100%', marginTop: '6px', padding: '8px', border: '0', background: 'none', color: '#9db4ff', fontSize: '14px', textDecoration: 'underline', cursor: 'pointer' });
      c.appendChild(e);
    });
    if (o.legal) { var sm = S(document.createElement('small'), { display: 'block', color: '#9aa3b5', fontSize: '11.5px', marginTop: '10px' });
      sm.innerHTML = '<b role="note" style="display:block;color:#eef1f7;font-size:15px;font-weight:600;margin-bottom:4px">Mía es una IA, no una persona, y su voz es sintética.</b>Mínimo 14 años. Al usarla aceptas los <a href="terminos.html" target="_blank" rel="noopener">Términos</a>, la <a href="privacidad.html" target="_blank" rel="noopener">Privacidad</a> y las <a href="cookies.html" target="_blank" rel="noopener">Cookies</a>.';
      Array.prototype.forEach.call(sm.querySelectorAll('a'), function (a) { a.style.color = '#9db4ff'; }); c.appendChild(sm); }
    v.addEventListener('click', function (e) { if (e.target === v) cerrar(); }); x.onclick = cerrar;
    document.body.appendChild(v);
    if (g) ACCESO.botonGoogle(g, 'entrar', 'continue_with', '').then(function (si) { if (!si) g.remove(); });
    return v;
  }
  /* ---------- v150: permisos (Apple 5.1.2(i) y RGPD art. 9) ----------
     Antes de mandar nada a un cerebro de otra empresa, Mía lo pide una vez: «Sí, usa la nube» o «Solo en mi móvil» (= candado).
     Aparte, sin marcar, la casilla de salud: sin ella, lo que cuentes de tu salud se queda en el aparato (no va a la nube ni se sube a tu cuenta).
     Si se cierra con ✕ sin contestar, sigue Mini Pony y se vuelve a preguntar en la próxima sesión. Se cambia en Ajustes ▸ Memoria y datos. */
  var PN = window.PONY;   // la cara define luego otra variable PONY: se guarda aquí la capa
  window.MIA_PERM = function () { return { nube: PN.permisoNube(), salud: PN.permisoSalud() }; };
  window.MIA_PERMISOS = function (forzar) {
    if (!forzar) { try { if (sessionStorage.getItem('mia_perm_visto')) return; } catch (e) {} }
    var caja = S(document.createElement('label'), { display: 'flex', gap: '9px', alignItems: 'flex-start', textAlign: 'left', fontSize: '14px', color: '#c9cfdc', margin: '0 0 6px', lineHeight: '1.4' });
    var ck = S(document.createElement('input'), { marginTop: '3px', width: '18px', height: '18px', flex: '0 0 auto' }); ck.type = 'checkbox'; ck.id = 'permSaludCk'; ck.checked = MEM.get('permiso_salud', null) === true;
    var tx = document.createElement('span'); tx.textContent = 'También acepto que Mía guarde en mi cuenta lo que le cuente sobre mi salud y lo use (también con la nube) para acompañarme. Si no lo marco, eso se queda solo en mi móvil.';
    caja.appendChild(ck); caja.appendChild(tx);
    var mas = S(document.createElement('a'), { display: 'block', fontSize: '13px', color: '#9db4ff', margin: '2px 0 4px' }); mas.href = 'privacidad.html#nube'; mas.target = '_blank'; mas.rel = 'noopener'; mas.textContent = 'Más detalles en Privacidad';
    var extra = document.createElement('div'); extra.appendChild(caja); extra.appendChild(mas);
    function poner(nube) {
      MEM.set('permiso_nube', nube); MEM.set('permiso_salud', !!ck.checked);
      if (!nube) { var p = MEM.get('privado', { local: false, sin_memoria: false }) || {}; MEM.set('privado', { local: true, sin_memoria: !!p.sin_memoria }); }
      if (window.privMirar) window.privMirar();
    }
    var v = tarjeta({ id: 'mia-permisos', titulo: '¿Puedo usar la nube para contestarte?',
      texto: 'Para lo que no sé contestar sola, pregunto a cerebros de IA de otras empresas: el mío en Cloudflare y, si los conectas, Google Gemini, Groq, OpenRouter o Pollinations. Les envío tu mensaje, tu nombre y lo que sé de ti (en algunos iPhone, también tu voz para pasarla a texto). Si prefieres que no, contesto solo yo aquí, en tu móvil: sé menos cosas, pero nada sale de aquí. Lo cambias cuando quieras con el candado 🔒 o en Ajustes ▸ Memoria y datos.',
      extra: extra,
      botones: [{ t: 'Sí, usa la nube', pri: 1, fn: function () { poner(true); } }, { t: 'Solo en mi móvil', sec: 1, fn: function () { poner(false); } }] });
    if (v) { try { sessionStorage.setItem('mia_perm_visto', '1'); } catch (e) {} }
    return v;
  };
  function bienvenida() {
    try { if (sessionStorage.getItem('mia_inv_visto')) return; sessionStorage.setItem('mia_inv_visto', '1'); } catch (e) {}
    var c = window.CUENTA && CUENTA.cerebro(), n = (c && c.tope) || 10;
    tarjeta({ id: 'invbar', titulo: 'Estás probando a Mía sin cuenta', legal: 1,
      texto: 'Puedes hablar con ella ya: tienes ' + n + ' respuestas avanzadas al día. Tu memoria se guarda solo en este aparato; lo que Mía no sabe contestar sola se pregunta a su cerebro en la nube. Con una cuenta, Mía te recuerda en todos tus aparatos.',
      google: 1, botones: [{ t: 'Crear cuenta con tu correo', href: 'entrar.html#crear', pri: 1 }, { t: 'Entrar', href: 'entrar.html', sec: 1 }, { t: 'Seguir sin cuenta', clase: 'seguir' }] });
  }
  function plusAvisar(b) { try { MEM.set('plus_aviso', new Date().toISOString()); } catch (e) {} if (b) b.textContent = '✓ Te avisaremos'; }
  function alCupo(d) {
    if (!d || !d.tope) return;
    if (d.usadas >= d.tope) {
      var ka = 'mia_aviso_agotado_' + (d.invitado ? 'inv' : 'cuenta'); if (ls(ka) === hoyL()) return; ls(ka, hoyL());
      if (d.invitado) tarjeta({ id: 'aviso-agotado', legal: 1, titulo: 'Has usado tus ' + d.tope + ' respuestas avanzadas de hoy',
        texto: 'Crea tu cuenta gratis y sigue hoy mismo con 10 más cada día. Mientras, Mía sigue contigo con sus respuestas básicas.',
        google: 1, botones: [{ t: 'Crear cuenta con tu correo', href: 'entrar.html#crear', pri: 1 }, { t: 'Entrar', href: 'entrar.html', sec: 1 }, { t: 'Seguir hablando', clase: 'seguir' }] });
      else tarjeta({ id: 'aviso-plus', titulo: 'Más potencia con Mía Plus',
        texto: 'Has usado tus ' + d.tope + ' respuestas avanzadas de hoy. Mía sigue contigo con sus respuestas básicas y mañana a la 01:00 vuelven. Con Mía Plus tendrás 150 al día. Está a punto de salir.',
        botones: [{ t: MEM.get('plus_aviso', null) ? '✓ Te avisaremos' : 'Avisarme cuando salga', pri: 1, fn: plusAvisar, queda: 1, clase: 'avisar' }, { t: 'Ver Mía Plus', href: 'ajustes.html#plus', sec: 1 }, { t: 'Seguir hablando', clase: 'seguir' }] });
      return;
    }
    if (d.invitado && d.usadas >= 5 && !ls('mia_aviso5_no') && ls('mia_aviso5') !== hoyL()) {
      ls('mia_aviso5', hoyL());
      tarjeta({ id: 'aviso-cuenta', legal: 1, titulo: 'Te quedan ' + (d.tope - d.usadas) + ' respuestas avanzadas hoy',
        texto: 'Con una cuenta gratis tienes 10 más cada día y Mía te recuerda en todos tus aparatos.',
        google: 1, botones: [{ t: 'Crear cuenta con tu correo', href: 'entrar.html#crear', pri: 1 }, { t: 'Ahora no', sec: 1, clase: 'ahora' }, { t: 'No volver a mostrar', clase: 'nomas', fn: function () { ls('mia_aviso5_no', '1'); } }] });
    }
  }
  window.addEventListener('mia-cupo', function (e) { setTimeout(function () { alCupo(e.detail); }, 1200); });   // después de que Mía empiece a contestar
  window.addEventListener('mia-cupo-global', function () {
    if (ls('mia_aviso_global') === hoyL()) return; ls('mia_aviso_global', hoyL());
    var inv = window.CUENTA && CUENTA.invitado();
    setTimeout(function () { tarjeta({ id: 'aviso-global', titulo: 'Hoy Mía está muy solicitada',
      texto: 'Las respuestas avanzadas de hoy se han repartido entre mucha gente antes de que gastaras las tuyas. Mía sigue contigo con sus respuestas básicas, y a la 01:00 vuelven.' + (inv ? '' : ' Con Mía Plus no te pasará.'),
      botones: inv ? [{ t: 'Vale', pri: 1 }] : [{ t: 'Vale', pri: 1 }, { t: 'Ver Mía Plus', href: 'ajustes.html#plus', sec: 1 }] }); }, 1200);
  });
  window.addEventListener('mia-invitado', function () { if (document.body) bienvenida(); else window.addEventListener('load', bienvenida); });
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
        return { dia: dia, antes: r[1], msgs: r[0].slice(-300).map(function (x) { return { rol: x.rol === 'user' ? 'user' : 'assistant', texto: String(x.texto || '').slice(0, 4000), k: x.k }; }) };
      });
    },
    // v136: eliminar un mensaje mal transcrito (queda marcado; Mía deja de tenerlo en cuenta)
    'POST /charla/borrar': function (d) { return MEM.borrarMsg({ k: d.k, texto: d.texto, desde: d.desde }).then(function (n) { return { ok: 1, n: n }; }); },
    'GET /perfil': function () { return { nombre: PONY.nombre() }; },
    'GET /energia': function () { return PONY.energia(); },
    'GET /privado': function () { return Object.assign({}, priv(), { piper: vozLocalHay(), oido: 'aparato' }); },
    'GET /permisos': function () { return window.MIA_PERM(); },
    'POST /privado': function (d) { var p = { local: !!d.local, sin_memoria: !!(d.local && d.sin_memoria) }; MEM.set('privado', p); if (!p.local && MEM.get('permiso_nube', null) === false) MEM.set('permiso_nube', true);   // v150: quitar el candado tras haber dicho «solo en mi móvil» es dar permiso
 return Object.assign({}, p, { piper: vozLocalHay() }); },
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
  /* v146: Ajustes se abre ENCIMA de la cara (un marco a pantalla completa), sin salir de la página.
     Antes se cambiaba de página y, al volver, el iPhone (y a veces Chrome) volvía a pedir el permiso del micrófono. */
  var AJF = null, AJ_LS = '';
  // lo que la cara solo lee al abrir: voz, pausa al hablar, perfil, modo Creador y cerebros conectados
  function fotoLS() { var o = {}; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^mia_(voz_|pausa$|perfil$|creador$|con_)/.test(k)) o[k] = localStorage.getItem(k); } } catch (e) {} return JSON.stringify(o, Object.keys(o).sort()); }
  function abrirAjustes(h) {
    if (AJF) return;
    AJ_LS = fotoLS();
    AJF = document.createElement('iframe'); AJF.id = 'ajustesMarco'; AJF.title = 'Ajustes';
    AJF.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:9999;background:#050305';
    AJF.src = 'ajustes.html' + (h || '');
    AJF.onload = function () {   // si dentro del marco se va a otra página (entrar, términos…), se abre en la ventana entera
      try { var w = AJF.contentWindow.location; if (!/\/ajustes(\.html)?$/.test(w.pathname)) location.href = w.pathname + w.search + w.hash; } catch (e) {}
    };
    document.body.appendChild(AJF);
  }
  function cerrarAjustes() {
    if (!AJF) return; AJF.remove(); AJF = null;
    if (fotoLS() !== AJ_LS) { location.reload(); return; }   // cambió algo que la cara solo lee al abrir (voz, idioma…): se recarga
    try { window.privMirar && privMirar(); } catch (e) {}   // modo privado: se aplica sin recargar
    try { window.aplicaApariencia && aplicaApariencia(); } catch (e) {}
  }
  window.abrirAjustes = abrirAjustes;
  window.addEventListener('message', function (e) { if (e.origin === location.origin && e.data && e.data.mia === 'cerrar-ajustes') cerrarAjustes(); });
  document.addEventListener('click', function (e) {   // los botones «Ver Mía Plus» de las tarjetas también abren el marco
    var a = e.target && e.target.closest && e.target.closest('a[href^="ajustes.html"]'); if (!a || AJF) return;
    e.preventDefault(); abrirAjustes(a.getAttribute('href').slice('ajustes.html'.length));
  }, true);
  window.addEventListener('load', function () {
    try { window.__mia && window.__mia.noServerVoice(); } catch (e) {}
    var aj = document.getElementById('aj');
    if (aj) { aj.style.display = ''; aj.onclick = function () { abrirAjustes(''); }; }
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
