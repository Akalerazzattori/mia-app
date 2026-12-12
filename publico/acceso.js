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

  /* ---------- Google: botón de entrar ---------- */
  var ALLAMAR = null, INICIADO = '';
  function iniciarGoogle(id) {
    return cargar('https://accounts.google.com/gsi/client').then(function () {
      if (INICIADO !== id) {
        google.accounts.id.initialize({ client_id: id, callback: function (r) { if (ALLAMAR) ALLAMAR(r.credential); },
          ux_mode: 'popup', auto_select: false, cancel_on_tap_outside: true, itp_support: true, use_fedcm_for_button: true });
        INICIADO = id;
      }
    });
  }
  // pinta el botón de Google en «div»; cada vez que alguien lo pulsa y acepta, llama a fn(carné). Devuelve false si no está activado.
  function botonGoogle(div, fn, texto) {
    return estado().then(function (e) {
      if (!e.google) return false;
      return iniciarGoogle(e.google).then(function () {
        ALLAMAR = fn;
        div.innerHTML = '';
        google.accounts.id.renderButton(div, { type: 'standard', theme: 'filled_black', size: 'large', shape: 'pill', text: texto || 'continue_with',
          logo_alignment: 'center', locale: lang(), width: Math.min(360, Math.max(220, div.clientWidth || 320)) });
        return true;
      });
    }).catch(function () { return false; });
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

  return { estado: estado, botonGoogle: botonGoogle, robot: robot, robotGastado: robotGastado, pase: pase, pedirPase: pedirPase, quitarPase: quitarPase };
})();
