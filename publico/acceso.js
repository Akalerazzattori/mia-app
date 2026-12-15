/* M.I.A. · capa ACCESO: botón «Continuar con Google», «no soy un robot» (Turnstile) y permisos de Google para conectores.
   - Los scripts de Google y de Cloudflare solo se cargan cuando hacen falta (y solo si Marc los ha activado en Cloudflare).
   - Google entrega aquí un «carné» firmado; quien lo comprueba de verdad es el servidor (worker.js).
   - Permiso del calendario: Google da un pase de 1 hora que se queda en este aparato (no se sube a la cuenta). */
var ACCESO = (function () {
  'use strict';
  var EST = null, CARGAS = {};
  function estado() {
    if (!EST) EST = fetch('/api/estado', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).catch(function () { return {}; });
    return EST;
  }
  function cargar(src) {
    if (!CARGAS[src]) CARGAS[src] = new Promise(function (ok, mal) {
      var s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok;
      s.onerror = function () { delete CARGAS[src]; mal(new Error('No se ha podido cargar ' + src.split('/')[2])); };
      document.head.appendChild(s);
    });
    return CARGAS[src];
  }
  function lang() { var l = (navigator.language || 'es').slice(0, 2); return l === 'ca' || l === 'en' ? l : 'es'; }

  /* ---------- Google: botón de entrar ----------
     Modo «ir y volver» (redirect): Google se abre en la misma pestaña y devuelve el carné a /api/google/vuelta,
     que lo deja en la dirección (#g=…) de entrar.html. Así funciona también en Safari del iPhone y en la app instalada,
     donde la ventanita (popup) se quedaba en blanco. Un «nonce» guardado en esta pestaña evita que alguien nos cuele su carné. */
  var INICIADO = '', ACC = {};
  function nonce() {
    var n = sessionStorage.getItem('mia_g_nonce');
    if (!n) { var a = new Uint8Array(16); crypto.getRandomValues(a); n = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); sessionStorage.setItem('mia_g_nonce', n); }
    return n;
  }
  function iniciarGoogle(id) {
    return cargar('https://accounts.google.com/gsi/client').then(function () {
      if (INICIADO !== id) {
        google.accounts.id.initialize({ client_id: id, ux_mode: 'redirect', login_uri: location.origin + '/api/google/vuelta',
          nonce: nonce(), auto_select: false, itp_support: true, callback: function () {} });
        INICIADO = id;
      }
    });
  }
  // pinta el botón de Google en «div». «accion» dice qué hacer al volver de Google (la página llama a vuelta()).
  function botonGoogle(div, accion, texto, pag) {   // «pag»: página que abre el carné al volver ('' = la de entrar)
    return estado().then(function (e) {
      if (!e.google) return false;
      var marco = false; try { marco = window.top !== window; } catch (x) { marco = true; }
      if (marco) {   // v146: dentro del marco de Ajustes, Google no carga: este botón abre la página entera y allí sale el de Google
        div.innerHTML = ''; var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Continuar con Google';
        b.onclick = function () { window.top.location.href = location.pathname + location.hash; }; div.appendChild(b); return true;
      }
      return iniciarGoogle(e.google).then(function () {
        div.innerHTML = '';
        google.accounts.id.renderButton(div, { type: 'standard', theme: 'filled_black', size: 'large', shape: 'pill', text: texto || 'continue_with',
          logo_alignment: 'center', locale: lang(), width: Math.min(360, Math.max(220, div.clientWidth || 320)),
          click_listener: function () { sessionStorage.setItem('mia_g_accion', accion); sessionStorage.setItem('mia_g_pag', typeof pag === 'string' ? pag : location.pathname); } });
        return true;
      });
    }).catch(function () { return false; });
  }
  function b64(t) { t = t.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; return decodeURIComponent(escape(atob(t))); }
  // al cargar la página: si venimos de Google, devuelve {accion, cred}; si no, null. Si el carné era para otra página, la abre.
  function vuelta() {
    var h = location.hash;
    if (h.indexOf('#g=') !== 0) return null;
    var cred = decodeURIComponent(h.slice(3));
    history.replaceState(null, '', location.pathname + location.search);   // el carné no se queda en la dirección
    var acc = sessionStorage.getItem('mia_g_accion') || 'entrar', pag = sessionStorage.getItem('mia_g_pag') || '';
    if (pag && pag !== location.pathname && /^\/[\w.-]*$/.test(pag)) { location.replace(pag + '#g=' + encodeURIComponent(cred)); return { espera: true }; }
    var bien = false;
    try { bien = JSON.parse(b64(cred.split('.')[1])).nonce === sessionStorage.getItem('mia_g_nonce'); } catch (e) {}
    sessionStorage.removeItem('mia_g_accion'); sessionStorage.removeItem('mia_g_pag'); sessionStorage.removeItem('mia_g_nonce');
    if (!bien) return { error: 'Google no ha confirmado bien. Vuelve a pulsar «Continuar con Google».' };
    return { accion: acc, cred: cred };
  }

  /* ---------- «no soy un robot» ----------
     Cloudflare lo resuelve casi siempre sin enseñar nada; solo si sospecha aparece la casilla en «div». */
  var WID = null, TOKEN = '', ESPERAN = [];
  function robot(div) {
    return estado().then(function (e) {
      if (!e.robot) return '';
      if (TOKEN) return TOKEN;
      return cargar('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit').then(function () {
        return new Promise(function (ok) {
          ESPERAN.push(ok);
          if (WID !== null) return;
          WID = turnstile.render(div, { sitekey: e.robot, appearance: 'interaction-only', theme: 'dark', language: lang(), action: 'cuenta',
            callback: function (t) { TOKEN = t; var l = ESPERAN; ESPERAN = []; l.forEach(function (f) { f(t); }); },
            'expired-callback': function () { TOKEN = ''; }, 'error-callback': function () { TOKEN = ''; return false; } });
        });
      });
    }).catch(function () { return ''; });
  }
  function robotGastado() {   // cada «no soy un robot» sirve una sola vez
    TOKEN = '';
    try { if (WID !== null) turnstile.reset(WID); } catch (e) {}
  }

  /* ---------- permiso de Google para un conector (p. ej. calendario, solo lectura) ---------- */
  function pase(scope) {
    try { var p = JSON.parse(localStorage.getItem('mia_pase_' + scope) || 'null'); if (p && p.exp > Date.now() + 60000) return p.tok; } catch (e) {}
    return null;
  }
  // pedir permiso: tiene que llamarse al pulsar un botón (Google abre una ventanita)
  function pedirPase(scope, email) {
    return estado().then(function (e) {
      if (!e.google) throw new Error('Google no está activado en M.I.A.');
      return cargar('https://accounts.google.com/gsi/client').then(function () {
        return new Promise(function (ok, mal) {
          var c = google.accounts.oauth2.initTokenClient({ client_id: e.google, scope: scope, hint: email || undefined, prompt: '',
            callback: function (r) {
              if (r.error || !r.access_token || !google.accounts.oauth2.hasGrantedAllScopes(r, scope)) return mal(new Error('No has dado permiso.'));
              try { localStorage.setItem('mia_pase_' + scope, JSON.stringify({ tok: r.access_token, exp: Date.now() + (r.expires_in || 3600) * 1000 })); } catch (er) {}
              ok(r.access_token);
            },
            error_callback: function (er) { mal(new Error(er && er.type === 'popup_closed' ? 'Has cerrado la ventana de Google.' : 'Google no ha dado permiso.')); } });
          c.requestAccessToken();
        });
      });
    });
  }
  function quitarPase(scope) {
    var t = pase(scope);
    try { localStorage.removeItem('mia_pase_' + scope); } catch (e) {}
    if (t && window.google && google.accounts && google.accounts.oauth2) try { google.accounts.oauth2.revoke(t, function () {}); } catch (e) {}
  }

  return { estado: estado, botonGoogle: botonGoogle, vuelta: vuelta, robot: robot, robotGastado: robotGastado, pase: pase, pedirPase: pedirPase, quitarPase: quitarPase };
})();
// Mudanza (v114+): si Mía tiene ya su dirección propia y esta app se abrió desde la vieja (workers.dev, onrender.com), se avisa una vez por visita.
(function () {
  try {
    if (/^\/admin/.test(location.pathname)) return;
    ACCESO.estado().then(function (e) {
      if (!e || !e.web || e.web === location.origin || !/^https:\/\/[a-z0-9.-]+$/i.test(e.web)) return;
      var d = document.createElement('a'); d.href = e.web + '/'; d.rel = 'noopener';
      d.textContent = '🏠 Mía se ha mudado a ' + e.web.replace('https://', '') + '. Toca aquí para ir. Si la tenías instalada, instálala otra vez desde allí.';
      d.style.cssText = 'position:fixed;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom) + 8px);z-index:99998;background:#123a2a;color:#d8ffe9;border:1px solid #5fd39a;border-radius:10px;padding:10px 12px;font:14px/1.35 system-ui,sans-serif;text-decoration:none';
      (document.body || document.documentElement).appendChild(d);
    });
  } catch (e) {}
})();
// visita anónima para las estadísticas del Creador: solo la página y la web de procedencia (sin cookies ni datos personales)
(function () {
  try {
    var r = document.referrer || '', h = ''; try { h = r ? new URL(r).hostname : ''; } catch (e) {}
    if (h === location.hostname) h = '';
    fetch('/api/visita', { method: 'POST', keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ p: location.pathname, r: h }) }).catch(function () {});
  } catch (e) {}
})();

/* sin zoom: iOS ignora user-scalable=no, así que se frena el pellizco y el doble toque */
;(function(){try{['gesturestart','gesturechange','gestureend'].forEach(function(e){document.addEventListener(e,function(x){x.preventDefault()},{passive:false})});var u=0;document.addEventListener('touchend',function(x){var t=Date.now();if(t-u<350&&x.target.tagName!=='INPUT'&&x.target.tagName!=='TEXTAREA')x.preventDefault();u=t},{passive:false});document.addEventListener('touchmove',function(x){if(x.touches&&x.touches.length>1)x.preventDefault()},{passive:false})}catch(e){}})();
