/* M.I.A. · capa CUENTA: sesión, contraseña y sincronizar la memoria entre los aparatos de la persona.
   - La contraseña nunca sale del aparato tal cual: aquí se convierte (PBKDF2, 300.000 vueltas) en
     · «acceso»: lo que se manda al servidor para entrar (allí se guarda con otra sal),
     · «cifra»: una llave que se queda en los aparatos de la persona y cifra sus claves de cerebros (AES-GCM).
       Así sus claves viajan a sus otros aparatos sin que el servidor (ni el administrador) las pueda leer.
   - Sincronizar: lo que cambia en la memoria (MEM) se marca y se sube por tandas; luego se baja lo nuevo de la cuenta.
   - Con Google: no hay contraseña, así que la llave de cifrado la guarda el servidor (cifrado en reposo; el panel no la enseña).
     Si la cuenta tiene contraseña y se entra con Google, las claves de cerebros no se tocan en ese aparato (hace falta la contraseña).
   - Sin internet, M.I.A. sigue funcionando con lo que hay en el aparato y sube los cambios al volver.
   - v106: sin cuenta también se entra («invitado»): la memoria se guarda solo en este aparato y no se sincroniza (las preguntas difíciles sí van al cerebro de M.I.A.) y el cerebro de M.I.A.
     da unas pocas respuestas al día. Si luego crea la cuenta (o entra), lo que hablaron se queda y se sube a la cuenta. */
var CUENTA = (function () {
  'use strict';
  var VUELTAS = 300000, YO = null, CEREBRO = null, INVITADO = false;
  var SINCRO_KV = /^(perfil|ficha|hechos|vetos|prefs|diario|reflex|recuerdos_nube|conectores|conex_nombres|plus_aviso|permiso_nube|permiso_salud|permiso_mejora|permiso_entrenar|mejora_aviso)$/;   // v150: los permisos van con la cuenta (y queda constancia de cuándo se dieron, RGPD art. 7.1)
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function b64(buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function deb64(t) { var s = atob(t), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }

  /* ---------- contraseña → acceso + llave de cifrado ---------- */
  function derivar(email, pass) {
    email = String(email || '').trim().toLowerCase();
    var te = new TextEncoder();
    return crypto.subtle.importKey('raw', te.encode(String(pass)), 'PBKDF2', false, ['deriveBits']).then(function (base) {
      function bits(sal) { return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode(sal + email), iterations: VUELTAS }, base, 256); }
      return Promise.all([bits('mia-acceso:'), bits('mia-cifra:')]);
    }).then(function (r) { return { email: email, acceso: hex(r[0]), cifra: b64(r[1]) }; });
  }
  function llave() { var c = lsGet('mia_cifra', null); if (!c) return Promise.resolve(null);
    return crypto.subtle.importKey('raw', deb64(c), 'AES-GCM', false, ['encrypt', 'decrypt']); }
  function cifrar(obj) { return llave().then(function (k) { if (!k) return null; var iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(JSON.stringify(obj))).then(function (ct) { return { iv: b64(iv), ct: b64(ct) }; }); }); }
  function descifrar(o) { return llave().then(function (k) { if (!k || !o || !o.iv) return null;
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64(o.iv) }, k, deb64(o.ct)).then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); }); }).catch(function () { return null; }); }

  /* ---------- servidor ---------- */
  function api(ruta, cuerpo, ms) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms || 20000);
    var op = { credentials: 'same-origin', signal: c.signal };
    if (cuerpo !== undefined) { op.method = 'POST'; op.headers = { 'Content-Type': 'application/json' }; op.body = JSON.stringify(cuerpo); }
    return fetch(ruta, op).then(function (r) { clearTimeout(t);
      return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) { var e = new Error(d.error || ('HTTP ' + r.status)); e.http = r.status; e.datos = d; throw e; } return d; });
    }, function (e) { clearTimeout(t); var er = new Error('Sin conexión con M.I.A.'); er.red = 1; throw er; });
  }

  /* ---------- entrar / crear cuenta / salir ---------- */
  function empezar(d, cl, prestada) {   // al entrar en un aparato: si tenía datos de otra cuenta (o de antes de las cuentas), se borran
    var antes = lsGet('mia_uid', null), p = Promise.resolve(), deInvitado = !antes && lsGet('mia_invitado', null);
    if (deInvitado) p = MEM.listo.then(function () {   // venía probando sin cuenta: lo de este aparato se queda y se sube a su cuenta
      lsSet('mia_invitado', null); var sc = sucio(); SINCRO_KV.source.replace(/[^\w|]/g, '').split('|').forEach(function (k) { if (k && MEM.get(k, null) !== null) sc.kv[k] = Date.now(); }); lsSet('mia_sync_sucio', sc);   // solo lo que tiene algo (un «null» subido borraría lo de la cuenta)
      return MEM.recorrer ? MEM.recorrer(function (m) { if (m.conv && !/^(priv-|mia-prueba)/.test(m.conv)) sc.c[m.conv] = Date.now(); }).then(function () { lsSet('mia_sync_sucio', sc); }) : null; });
    else if (antes !== d.uid) p = MEM.listo.then(function () { return MEM.borrarTodo(); }).then(function () { lsSet('mia_sync_rev', 0); lsSet('mia_sync_sucio', null); });
    return p.then(function () { lsSet('mia_uid', d.uid); lsSet('mia_cifra', cl.cifra); lsSet('mia_cifra_g', prestada ? 1 : null); lsSet('mia_sesion', 1); YO = d; return d; });
  }
  function entrar(email, pass, robot) { return derivar(email, pass).then(function (cl) { return api('/api/entrar', { email: cl.email, clave: cl.acceso, robot: robot || undefined }).then(function (d) { return empezar(d, cl); }); }); }
  function emailDe(cred) { try { var p = String(cred).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(decodeURIComponent(escape(atob(p)))).email || ''; } catch (e) { return ''; } }
  // Google: entrar, crear la cuenta, o (con «nueva») recuperar / poner contraseña
  // «clave»: la contraseña de una cuenta que se creó con correo y que se une a Google por primera vez (el servidor la pide: así nadie
  // puede crear una cuenta con el correo de otra persona y quedarse dentro cuando esa persona entre con Google)
  function google(cred, op) {
    op = op || {};
    var pass = op.nueva || op.clave, pc = pass ? derivar(emailDe(cred), pass) : Promise.resolve(null);
    return pc.then(function (cl) {
      return api('/api/google', { credential: cred, acepto: !!op.acepto, nueva: cl && op.nueva ? cl.acceso : undefined, clave: cl && !op.nueva ? cl.acceso : undefined }).then(function (d) {
        var prestada = !cl && d.tieneClave;   // cuenta con contraseña: en este aparato las claves de cerebros no se pueden abrir
        return empezar(d, cl || { cifra: d.llave }, prestada).then(function (x) {
          if (cl && op.nueva) marcar('kv', 'conex_cifradas');   // contraseña nueva: se vuelven a subir las claves con la llave nueva
          if (d.nueva_cuenta && d.nombre && window.PONY && PONY.ponerNombre(d.nombre)) marcar('kv', 'perfil');
          if (d.nueva_cuenta) mejoraAlta(op.mejora);
          return x; }); }); });
  }
  function registrar(email, pass, nombre, acepto, robot, mejora) {
    return derivar(email, pass).then(function (cl) { return api('/api/registro', { email: cl.email, clave: cl.acceso, nombre: nombre, acepto: !!acepto, robot: robot || undefined }).then(function (d) {
      return empezar(d, cl).then(function (x) { if (nombre && window.PONY && PONY.ponerNombre(nombre)) marcar('kv', 'perfil'); mejoraAlta(mejora); return x; }); }); });
  }
  function olvidarAparato() {
    ['mia_uid', 'mia_cifra', 'mia_cifra_g', 'mia_sesion', 'mia_sync_rev', 'mia_sync_sucio'].forEach(function (k) { lsSet(k, null); });
    return MEM.listo.then(function () { return MEM.borrarTodo(); });
  }
  function salir() {   // al salir, se borra todo de este aparato (está a salvo en la cuenta): así nadie más lo ve aquí
    return subir().catch(function () {}).then(function () { return api('/api/salir', {}).catch(function () {}); }).then(olvidarAparato)
      .then(function () { location.href = 'entrar.html'; });
  }
  function borrarCuenta(pass, cred) {   // con contraseña, o con un carné de Google recién pedido
    var p = cred ? Promise.resolve({ credential: cred }) : derivar(YO.email, pass).then(function (cl) { return { clave: cl.acceso }; });
    return p.then(function (b) { return api('/api/borrar-cuenta', b); }).then(olvidarAparato);
  }
  /* ---------- «Ayudar a mejorar a Mía» (permiso opcional; apagado si la persona no lo enciende) ----------
     permiso_mejora = true: Mía Lab puede guardar y revisar las conversaciones (también las del modo Solo Mini Pony).
     permiso_entrenar = false: «revisad, pero no entrenéis». mejora_aviso: cuántas veces se ha preguntado y cuándo toca (como mucho 3).
     Nunca a menores de 18 ni sin cuenta. Las charlas de Solo Mini Pony se mandan a /api/mejora desde una cola de este aparato. */
  function esMenor() { var e = lsGet('mia_edad', null) || {}; return !!(e.n && e.n < 18 && Date.now() - (e.ts || 0) < 365 * 864e5); }
  function mejoraOn() { return !INVITADO && !!lsGet('mia_uid', null) && !esMenor() && MEM.get('permiso_mejora', null) === true; }
  function mejoraPoner(si, entrenar) {
    MEM.set('permiso_mejora', !!si); marcar('kv', 'permiso_mejora');
    if (entrenar !== undefined || si) { MEM.set('permiso_entrenar', entrenar === undefined ? MEM.get('permiso_entrenar', true) !== false : !!entrenar); marcar('kv', 'permiso_entrenar'); }
    var a = MEM.get('mejora_aviso', null) || {}; a.resp = Date.now(); if (!a.t) a.t = a.resp; if (!si) a.nunca = 1; MEM.set('mejora_aviso', a); marcar('kv', 'mejora_aviso');
    if (!si) lsSet('mia_mejora_cola', null);
    try { window.dispatchEvent(new Event('mia-mejora')); } catch (e) {}
  }
  function mejoraAlta(si) {   // al crear la cuenta: la casilla opcional (sin marcar de fábrica). Si no se marcó, queda apuntado cuándo se preguntó
    if (si) return mejoraPoner(true, true);
    if (MEM.get('mejora_aviso', null)) return;
    MEM.set('mejora_aviso', { n: 0, t: Date.now(), visto: si === false ? 1 : 0 }); marcar('kv', 'mejora_aviso');
  }
  var MEJ_T = 0, MEJ_OCUPADO = false;
  function mejoraApunta(conv, rol, texto, ts) {   // la llama PONY.mejoraTurno, solo con el permiso dado
    if (!mejoraOn() || !texto) return;
    var c = lsGet('mia_mejora_cola', null) || []; c.push({ c: conv, r: rol, t: String(texto).slice(0, 2000), s: ts || Date.now() / 1000 });
    if (c.length > 400) c = c.slice(-400); lsSet('mia_mejora_cola', c);
    clearTimeout(MEJ_T); MEJ_T = setTimeout(mejoraSubir, 15000);
  }
  function mejoraSubir() {
    var c = lsGet('mia_mejora_cola', null) || [];
    if (!c.length || MEJ_OCUPADO || !mejoraOn()) return Promise.resolve();
    MEJ_OCUPADO = true; var envio = c.slice(0, 200);
    return subir().catch(function () {}).then(function () { return api('/api/mejora', { msgs: envio }, 30000); }).then(function () {
      var q = lsGet('mia_mejora_cola', null) || []; lsSet('mia_mejora_cola', q.slice(envio.length).length ? q.slice(envio.length) : null);
    }, function () {}).then(function () { MEJ_OCUPADO = false; });
  }
  function mejoraMio() { return api('/api/mejora'); }
  function mejoraBorrar() { lsSet('mia_mejora_cola', null); return api('/api/mejora/borrar', {}); }
  try { document.addEventListener('visibilitychange', function () { if (document.visibilityState !== 'visible') mejoraSubir(); }); } catch (e) {}
  function borrarMemoria(pass) {   // M6: con contraseña si la cuenta la tiene
    var p = pass ? derivar(YO.email, pass).then(function (cl) { return { clave: cl.acceso }; }) : Promise.resolve({});
    return p.then(function (b) { return api('/api/borrar-memoria', b); }).then(function () { lsSet('mia_sync_sucio', null); });
  }
  function salirTodas() {   // M6: cierra la sesión en todos los aparatos y borra lo de este
    return api('/api/salir-todas', {}).catch(function () {}).then(olvidarAparato).then(function () { location.href = 'entrar.html'; });
  }

  /* ---------- ¿hay sesión? (si no, a entrar.html) ---------- */
  function yo() {
    return api('/api/yo', undefined, 12000).then(function (d) {
      YO = d; CEREBRO = { tope: d.cerebro.tope, usadas: d.cerebro.usadas, mes: d.cerebro.mes, dia: new Date().toISOString().slice(0, 10) };
      // otra cuenta en este aparato, o falta la llave de cifrado: mejor volver a entrar (con la contraseña se recupera todo)
      if (lsGet('mia_uid', null) !== d.uid || !lsGet('mia_cifra', null)) return api('/api/salir', {}).catch(function () {}).then(olvidarAparato).then(function () { var e = new Error('volver a entrar'); e.http = 401; throw e; });
      return d;
    }, function (e) {
      if (e.http === 401) { lsSet('mia_sesion', null); throw e; }
      if (lsGet('mia_sesion', null)) return null;   // sin internet pero ya había entrado: sigue con lo del aparato
      throw e;
    });
  }
  function exigir() {   // en la cara y en Ajustes. v106: sin cuenta se entra como invitado (antes se mandaba a entrar.html)
    return yo().then(function (d) { arrancarSync(); return d; }, function () { return hacerInvitado(); });
  }
  function hacerInvitado() {
    INVITADO = true; YO = null; lsSet('mia_invitado', 1); lsSet('mia_sesion', null);
    var hoyU = new Date().toISOString().slice(0, 10), g = lsGet('mia_inv_uso', null);
    CEREBRO = { tope: 0, usadas: g && g.dia === hoyU ? g.n : 0, dia: hoyU, invitado: 1 };
    return fetch('/api/estado', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (e) { CEREBRO.tope = +e.invitado || 0; }, function () {})
      .then(function () { try { window.dispatchEvent(new Event('mia-invitado')); } catch (e) {} return null; });
  }
  function cerebro() {
    if (!CEREBRO) return null;
    if (CEREBRO.dia !== new Date().toISOString().slice(0, 10)) { CEREBRO.dia = new Date().toISOString().slice(0, 10); CEREBRO.usadas = 0; }
    return CEREBRO;
  }
  function usoCerebro(tope, quedan, mes) { if (!CEREBRO) return; if (mes !== undefined && mes !== null) CEREBRO.mes = mes; if (tope !== null && tope !== undefined) CEREBRO.tope = tope; if (quedan !== undefined) CEREBRO.usadas = Math.max(0, CEREBRO.tope - quedan);
    if (INVITADO) lsSet('mia_inv_uso', { dia: CEREBRO.dia, n: CEREBRO.usadas });
    try { window.dispatchEvent(new CustomEvent('mia-cupo', { detail: { tope: CEREBRO.tope, usadas: CEREBRO.usadas, invitado: INVITADO } })); } catch (e) {} }   // v124: para los avisos

  /* ---------- sincronizar ---------- */
  var CAMBIO_LOCAL = {};   // v169: cuándo cambió la persona cada dato en este aparato: una bajada que empezó ANTES no lo pisa (pasaba con «Sí, usa la nube»)
  function sucio() { return lsGet('mia_sync_sucio', null) || { kv: {}, c: {} }; }
  function marcar(tipo, k) {
    var s = sucio();
    if (tipo === 'kv') { if (!SINCRO_KV.test(k) && k !== 'conex_cifradas') return; if (k === 'conex_cifradas' && lsGet('mia_cifra_g', null)) return; s.kv[k] = Date.now(); CAMBIO_LOCAL[k] = Date.now(); }
    else { if (/^(priv-|mia-prueba)/.test(k)) return; s.c[k] = Date.now(); }
    lsSet('mia_sync_sucio', s); programar(4000);
  }
  var TIMER = 0, OCUPADO = false;
  function programar(ms) { clearTimeout(TIMER); TIMER = setTimeout(sincronizar, ms || 4000); }
  function limpiarHechos(hechos, tipo) {   // quitar lo subido, salvo que haya vuelto a cambiar mientras se subía
    var s = sucio(); Object.keys(hechos).forEach(function (k) { if (s[tipo][k] === hechos[k]) delete s[tipo][k]; }); lsSet('mia_sync_sucio', s);
  }
  function subir() {
    if (!lsGet('mia_uid', null)) return Promise.resolve();
    var s = sucio(), kvs = Object.keys(s.kv), convs = Object.keys(s.c);
    if (!kvs.length && !convs.length) return Promise.resolve();
    var kvHechos = {}, lista = [];
    var pKv = Promise.all(kvs.map(function (k) {
      kvHechos[k] = s.kv[k];
      if (k === 'conex_cifradas') return cifrar(CONEX.exportar()).then(function (c) { return c ? { k: k, v: JSON.stringify(c), t: s.kv[k] } : null; });
      return { k: k, v: JSON.stringify(MEM.get(k, null)), t: s.kv[k] };
    })).then(function (l) { return l.filter(Boolean); });
    return pKv.then(function (kvPend) {
      // las conversaciones, por tandas de como mucho 50 y ~700 KB (el servidor gratis tiene poco tiempo por petición)
      var i = 0;
      function tanda() {
        if (i >= convs.length && !kvPend.length) return Promise.resolve();
        var envio = [], bytes = 0, hechosC = {};
        function llenar() {
          if (i >= convs.length || envio.length >= 50 || bytes > 700000) return Promise.resolve();
          var conv = convs[i++];
          return MEM.delDia(conv, true).then(function (ms) {
            hechosC[conv] = s.c[conv];
            if (ms.length) {
              var pack = function (l) { return JSON.stringify(l.map(function (m) { var x = { k: m.k, r: m.rol, t: m.texto, s: m.ts, f: m.fuente }; if (m.b) x.b = 1; return x; })); };
              var datos = pack(ms);
              while (datos.length > 1700000 && ms.length > 10) { ms = ms.slice(Math.floor(ms.length / 4)); datos = pack(ms); }   // una conversación enorme: se suben las más recientes
              envio.push({ conv: conv, fuente: ms[0].fuente, datos: datos, n: ms.length, ts: ms[ms.length - 1].ts }); bytes += datos.length;
            }
            return llenar();
          });
        }
        return llenar().then(function () {
          var kvEnv = kvPend; kvPend = [];
          if (!envio.length && !kvEnv.length) { limpiarHechos(hechosC, 'c'); return tanda(); }
          return api('/api/sync', { kv: kvEnv, convs: envio }, 60000).then(function () {
            limpiarHechos(hechosC, 'c'); if (kvEnv.length) limpiarHechos(kvHechos, 'kv'); return tanda();
          });
        });
      }
      return tanda();
    });
  }
  function bajar() {
    var desde = lsGet('mia_sync_rev', 0) || 0, t0 = Date.now();
    return api('/api/sync?desde=' + desde, undefined, 60000).then(function (d) {
      var ps = d.kv.map(function (x) {
        var v; try { v = JSON.parse(x.v); } catch (e) { return; }
        if (x.k === 'conex_cifradas') return descifrar(v).then(function (o) { if (o) CONEX.importar(o, true); });
        if (SINCRO_KV.test(x.k)) { if ((CAMBIO_LOCAL[x.k] || 0) >= t0 || sucio().kv[x.k]) return; return MEM.set(x.k, v, true); }   // v169: lo que acabas de cambiar aquí manda sobre lo que viene del servidor
      });
      d.convs.forEach(function (c) {
        var ms = []; try { ms = JSON.parse(c.datos); } catch (e) {}
        ps.push(MEM.guardarVarios(ms.map(function (m) { return { k: m.k, fuente: m.f || c.fuente, conv: c.conv, rol: m.r, texto: m.t, ts: m.s, b: m.b }; }), true));
      });
      return Promise.all(ps).then(function () { lsSet('mia_sync_rev', d.hasta); if (d.mas) return bajar(); });
    });
  }
  var ULTIMA = { t: 0, error: '' };
  function sincronizar() {
    if (OCUPADO) { programar(3000); return Promise.resolve(); }
    if (!lsGet('mia_uid', null) || (typeof navigator !== 'undefined' && navigator.onLine === false)) return Promise.resolve();
    OCUPADO = true;
    var cerrojo = navigator.locks ? function (fn) { return navigator.locks.request('mia-sync', fn); } : function (fn) { return fn(); };
    return cerrojo(function () { return MEM.listo.then(subir).then(bajar); })
      .then(function () { ULTIMA = { t: Date.now(), error: '' }; MEM.dfGuardar(); }, function (e) {
        ULTIMA = { t: ULTIMA.t, error: e.message };
        if (e.http === 401) { lsSet('mia_sesion', null); location.replace('entrar.html'); }
      }).then(function () { OCUPADO = false; });
  }
  var ARRANCADO = false;
  function arrancarSync() {
    if (ARRANCADO) return; ARRANCADO = true;
    MEM.alCambiar(marcar);
    // solo los NOMBRES de los cerebros conectados (nunca las claves): para que el Creador sepa qué usa cada persona
    function nombresConex() { try { var n = CONEX.activos().filter(function (p) { return p !== 'mia'; }).sort(); if (JSON.stringify(n) !== JSON.stringify(MEM.get('conex_nombres', null))) MEM.set('conex_nombres', n); } catch (e) {} }
    window.addEventListener('mia-conex', function () { marcar('kv', 'conex_cifradas'); nombresConex(); });
    setTimeout(nombresConex, 4000);
    window.addEventListener('online', function () { programar(1000); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') programar(500); else sincronizar(); });
    setInterval(function () { if (document.visibilityState === 'visible') sincronizar(); }, 60000);
    programar(300);
  }

  return { derivar: derivar, entrar: entrar, registrar: registrar, google: google, emailDe: emailDe, clavesPrestadas: function () { return !!lsGet('mia_cifra_g', null); }, salir: salir, yo: yo, exigir: exigir, datos: function () { return YO; },
    cerebro: cerebro, usoCerebro: usoCerebro, invitado: function () { return INVITADO; }, sincronizar: sincronizar, ultima: function () { return ULTIMA; },
    borrarCuenta: borrarCuenta, borrarMemoria: borrarMemoria, salirTodas: salirTodas, mejora: { on: mejoraOn, poner: mejoraPoner, apunta: mejoraApunta, subir: mejoraSubir, mio: mejoraMio, borrar: mejoraBorrar, menor: esMenor }, olvidarAparato: olvidarAparato };
})();

/* sin zoom: iOS ignora user-scalable=no, así que se frena el pellizco y el doble toque */
;(function(){try{['gesturestart','gesturechange','gestureend'].forEach(function(e){document.addEventListener(e,function(x){x.preventDefault()},{passive:false})});var u=0;document.addEventListener('touchend',function(x){var t=Date.now();if(t-u<350&&x.target.tagName!=='INPUT'&&x.target.tagName!=='TEXTAREA')x.preventDefault();u=t},{passive:false});document.addEventListener('touchmove',function(x){if(x.touches&&x.touches.length>1)x.preventDefault()},{passive:false})}catch(e){}})();
