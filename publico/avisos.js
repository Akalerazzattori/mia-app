/* M.I.A. · v155: avisos con la app cerrada (Web Push estándar, gratis).
   - Solo si la persona lo permite y solo para los recordatorios que ella le pide a Mía. Nunca publicidad ni «¿hablamos?».
   - El permiso se pide en el momento en que tiene sentido: al poner un recordatorio (una tarjeta con «Sí, avísame»), o en Ajustes ▸ Avisos.
     Nunca al abrir la app. Si dice «Ahora no», no se vuelve a preguntar en 7 días; con «No, gracias», nunca más (salvo desde Ajustes).
   - Al servidor solo van la dirección de avisos del aparato, la hora y un número. El texto del recordatorio se queda aquí:
     se copia a IndexedDB («mia-avisos») para que el service worker (sw.js) lo ponga en la notificación.
   - iPhone: solo funciona con Mía añadida a la pantalla de inicio (iOS 16.4 o posterior). Android y ordenador: siempre.
   API: AVISOS.puede() · AVISOS.activos() · AVISOS.activar() (desde un toque) · AVISOS.desactivar() · AVISOS.guardar(lista) · AVISOS.trasRecordatorio()
        AVISOS.estado() → 'activos' | 'apagados' | 'bloqueados' | 'instalar' (iPhone sin instalar) | 'no' (este navegador no puede) */
(function () {
  'use strict';
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  var IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function instalada() { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } }
  function puede() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && location.protocol === 'https:'; }
  function activos() { return puede() && Notification.permission === 'granted' && !!ls('mia_push_sid'); }
  function estado() {
    if (window.AVISOS_FINGE) return window.AVISOS_FINGE;   // solo lo pone tools/probar_web.py
    if (activos()) return 'activos';
    if (!puede()) return IOS && !instalada() ? 'instalar' : 'no';
    return Notification.permission === 'denied' ? 'bloqueados' : 'apagados';
  }
  // --- IndexedDB compartida con el service worker: la lista de recordatorios (con su texto) y los que ya se avisaron ---
  function idb() {
    return new Promise(function (ok, mal) {
      var r = indexedDB.open('mia-avisos', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { mal(r.error); };
    });
  }
  function idbHaz(modo, fn) {
    return idb().then(function (db) {
      return new Promise(function (ok, mal) {
        var tx = db.transaction('kv', modo), st = tx.objectStore('kv'), res = fn(st);
        tx.oncomplete = function () { db.close(); ok(res && res.result); }; tx.onerror = function () { db.close(); mal(tx.error); };
      });
    });
  }
  function api(ruta, datos) {
    return fetch('/api/push/' + ruta, datos ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos), credentials: 'same-origin' } : { credentials: 'same-origin' })
      .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error || r.status); return d; }); });
  }
  function b64uBytes(s) { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var b = atob(s), o = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; }
  function recs() { try { return JSON.parse(localStorage.getItem('mia_recs') || '[]') || []; } catch (e) { return []; } }
  var envio = null;
  // se llama cada vez que cambia la lista de recordatorios
  function guardar(lista) {
    lista = lista || recs();
    try { idbHaz('readwrite', function (st) { st.put(lista, 'recs'); }).catch(function () {}); } catch (e) {}
    var sid = ls('mia_push_sid'); if (!sid || !activos()) return Promise.resolve();
    clearTimeout(envio);
    return new Promise(function (ok) {
      envio = setTimeout(function () {
        api('avisos', { sid: sid, avisos: lista.map(function (x) { return { id: String(x.id), t: x.t }; }) })
          .catch(function (e) { if (/sin alta/.test(e.message)) ls('mia_push_sid', null); }).then(ok);
      }, 300);
    });
  }
  function alta(sub) {
    var j = sub.toJSON();
    return api('alta', { sub: { endpoint: j.endpoint, keys: j.keys } }).then(function (d) { ls('mia_push_sid', d.sid); return guardar(); });
  }
  function suscribir(reg) {
    return reg.pushManager.getSubscription().then(function (s) {
      if (s) return s;
      return api('llave').then(function (d) { return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uBytes(d.llave) }); });
    }).then(alta);
  }
  // tiene que venir de un toque (iPhone no deja pedir el permiso sin él)
  function activar() {
    if (!puede()) return Promise.resolve(estado());
    ls('mia_push_no', null);
    var p = Notification.requestPermission(function () {});   // Safari antiguo usa la forma con función
    return Promise.resolve(p).then(function (r) {
      r = r || Notification.permission;
      if (r !== 'granted') return estado();
      return navigator.serviceWorker.ready.then(suscribir).then(function () { return estado(); });
    }).catch(function () { return estado(); });
  }
  function desactivar() {
    var sid = ls('mia_push_sid'); ls('mia_push_sid', null); ls('mia_push_no', 'siempre');
    var fin = sid ? api('baja', { sid: sid }).catch(function () {}) : Promise.resolve();
    if (!puede()) return fin;
    return fin.then(function () { return navigator.serviceWorker.ready; }).then(function (reg) { return reg.pushManager.getSubscription(); })
      .then(function (s) { return s && s.unsubscribe(); }).catch(function () {});
  }
  // al abrir: si ya tenía permiso, se comprueba que la dirección siga viva (iPhone y Chrome la cambian a veces) y se quitan los ya avisados
  function alAbrir() {
    window.AVISOS_LEYENDO = 1;   // mientras, mirarRecs (mia.html) espera: así no dice «se me pasó avisarte» de algo que ya avisó el móvil
    try {
      idbHaz('readwrite', function (st) { var r = st.get('avisados'); st.delete('avisados'); return r; }).then(function (ya) {
        if (!ya || !ya.length) return;
        var R = recs(), quedan = R.filter(function (x) { return ya.indexOf(String(x.id)) < 0; });
        if (quedan.length !== R.length) { try { localStorage.setItem('mia_recs', JSON.stringify(quedan)); } catch (e) {} }
      }).catch(function () {}).then(function () { window.AVISOS_LEYENDO = 0; guardar(); });
    } catch (e) { window.AVISOS_LEYENDO = 0; }
    setTimeout(function () { window.AVISOS_LEYENDO = 0; }, 3000);
    if (!puede() || Notification.permission !== 'granted' || ls('mia_push_no') === 'siempre') return;
    navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription().then(function (s) {
      if (s && ls('mia_push_sid') && ls('mia_push_alta') === s.endpoint.slice(-40) + new Date().toDateString()) return;   // una vez al día basta
      return (s ? alta(s) : suscribir(reg)).then(function () { return reg.pushManager.getSubscription(); }).then(function (s2) { if (s2) ls('mia_push_alta', s2.endpoint.slice(-40) + new Date().toDateString()); });
    }); }).catch(function () {});
  }
  // --- la pregunta, en el momento justo: tras poner un recordatorio ---
  function tarjeta(titulo, texto, botones) {
    if (document.getElementById('aviso-push') || document.querySelector('.mia-aviso')) return;
    function S(el, o) { for (var k in o) el.style[k] = o[k]; return el; }
    var v = S(document.createElement('div'), { position: 'fixed', left: '0', right: '0', bottom: '0', zIndex: '60', display: 'flex', justifyContent: 'center', padding: '12px 12px calc(12px + env(safe-area-inset-bottom))', pointerEvents: 'none', fontFamily: 'system-ui,-apple-system,"Segoe UI",sans-serif' });
    v.id = 'aviso-push'; v.className = 'mia-aviso'; v.setAttribute('role', 'dialog');
    var c = S(document.createElement('div'), { pointerEvents: 'auto', background: '#151924', border: '1px solid #283044', borderRadius: '16px', padding: '16px 16px 12px', width: 'min(400px,100%)', color: '#eef1f7', fontSize: '15px', lineHeight: '1.4', boxShadow: '0 10px 40px #000a' });
    v.appendChild(c);
    var h = S(document.createElement('b'), { display: 'block', fontSize: '16px', marginBottom: '4px' }); h.textContent = titulo; c.appendChild(h);
    var p = S(document.createElement('p'), { margin: '0 0 10px', color: '#c9cfdc' }); p.textContent = texto; c.appendChild(p);
    var fila = S(document.createElement('div'), { display: 'flex', gap: '8px', flexWrap: 'wrap' }); c.appendChild(fila);
    botones.forEach(function (b) {
      var e = S(document.createElement('button'), b.pri ? { flex: '1 1 140px', padding: '11px', border: '0', borderRadius: '11px', background: '#6c8cff', color: '#fff', fontSize: '15px', fontWeight: '600', cursor: 'pointer' }
        : { flex: '1 1 90px', padding: '10px', border: '1px solid #283044', borderRadius: '11px', background: 'transparent', color: '#eef1f7', fontSize: '14px', cursor: 'pointer' });
      e.type = 'button'; e.textContent = b.t; e.className = b.clase || '';
      e.onclick = function () { v.remove(); if (b.fn) b.fn(); }; fila.appendChild(e);
    });
    document.body.appendChild(v);
    setTimeout(function () { if (v.parentNode) v.remove(); }, 45000);   // si no la toca, se va sola: nada de pantallas que se quedan
  }
  function trasRecordatorio() {
    var st = estado(), no = ls('mia_push_no');
    if (st === 'activos' || no === 'siempre' || (no && Date.now() - (+no) < 7 * 864e5)) return;
    if (st === 'apagados') return setTimeout(function () {
      tarjeta('🔔 ¿Te aviso aunque cierres la app?', 'Solo de los recordatorios que me pidas. Nada más: ni publicidad ni mensajes por mi cuenta.', [
        { t: 'Sí, avísame', pri: 1, clase: 'si', fn: function () { activar().then(function (e) { if (e === 'activos' && typeof window.info === 'function') window.info('🔔 Avisos activados'); }); } },
        { t: 'Ahora no', clase: 'ahora', fn: function () { ls('mia_push_no', String(Date.now())); } },
        { t: 'No, gracias', clase: 'nunca', fn: function () { ls('mia_push_no', 'siempre'); } }]);
    }, 1200);
    if (st === 'instalar' && !ls('mia_push_instalar')) { ls('mia_push_instalar', '1');
      return setTimeout(function () { tarjeta('🔔 Para que suene con la app cerrada', 'En el iPhone, añade Mía a la pantalla de inicio: botón Compartir ▸ «Añadir a pantalla de inicio». Ábrela desde ahí y te lo pregunto.', [{ t: 'Entendido', pri: 1 }]); }, 1200); }
  }
  // lo que dice Mía al poner un recordatorio, según si hay avisos o no
  function frase() {
    var st = estado();
    if (st === 'activos') return ' Te aviso aunque cierres la app.';
    if (st === 'bloqueados') return ' Tienes mis avisos bloqueados en el móvil: si cierras la app, te aviso al volver a abrirla.';
    return ' Si cierras la app, te aviso al volver a abrirla.';
  }
  // Ajustes ▸ Personalización: el interruptor
  function ajustes() {
    var sw = document.getElementById('avisosSw'), nota = document.getElementById('avisosNota'); if (!sw) return;
    function pinta() {
      var st = estado(); sw.checked = st === 'activos'; sw.disabled = st === 'no' || st === 'instalar';
      nota.textContent = { instalar: 'En el iPhone solo funcionan con Mía añadida a la pantalla de inicio (Compartir ▸ «Añadir a pantalla de inicio»).',
        no: 'Este navegador no deja recibir avisos.', bloqueados: 'Están bloqueados en los ajustes del móvil: actívalos allí (Ajustes ▸ Notificaciones ▸ M.I.A.).' }[st] || '';
    }
    sw.addEventListener('change', function () { (sw.checked ? activar() : desactivar()).then(pinta, pinta); });
    pinta();
  }
  window.AVISOS = { puede: puede, activos: activos, estado: estado, activar: activar, desactivar: desactivar, guardar: guardar, trasRecordatorio: trasRecordatorio, frase: frase };
  function empezar() { alAbrir(); ajustes(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', empezar); else empezar();
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') alAbrir(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.mia === 'avisado') alAbrir(); });
})();
