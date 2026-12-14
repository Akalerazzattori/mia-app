/* M.I.A. · capa MEMORIA
   Cada aparato guarda una copia en su navegador (IndexedDB): así va rápido y Mini Pony funciona sin internet.
   cuenta.js la sincroniza con la cuenta de la persona (servidor de M.I.A.) para que el móvil y el ordenador tengan lo mismo.
   Si IndexedDB falla, se usa localStorage (sin conversaciones largas) y Mía sigue hablando sin recuerdos. */
var MEM = (function () {
  'use strict';
  var DBN = 'mia', db = null, KV = {}, MODO = 'nada';
  var STOPW = {};
  ('de la el en y a que los las un una por con para es lo se me te mi tu su al del ya no si como mas pero esto eso esta este estas estos hablabamos hablamos dijiste dije conversacion charla recuerdas acuerdas otra vez ayer antes hoy muy bien algo nada todo todos tambien porque cuando donde quien cual cuanto hay tengo tienes tiene puedes puede quiero quieres hacer hace dime sabes oye mia vale pues bueno gracias hola sobre entre desde hasta tus mis sus nos les fue era son estoy estas esta ese esa eso aqui ahi alli asi aun tal tan cosa cosas vez veces dia')
    .split(' ').forEach(function (w) { STOPW[w] = 1; });

  function sinTildes(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function raiz(w) { return w.length <= 5 ? w : w.slice(0, Math.max(5, w.length - 2)); }
  function raices(t, min) {   // raíces informativas de un texto (sin repetir)
    var out = [], vistos = {};
    (sinTildes(t).match(new RegExp('[a-z0-9ñ]{' + (min || 3) + ',}', 'g')) || []).forEach(function (w) {
      if (STOPW[w] || /^\d+$/.test(w)) return; var r = raiz(w); if (!vistos[r]) { vistos[r] = 1; out.push(r); }
    });
    return out;
  }
  var SECRETO = /(sk-[\w-]{16,}|AIza[\w-]{30,}|gh[pousr]_\w{20,}|github_pat_\w{20,}|cfut_\w{20,}|xox[abprs]-[\w-]{10,}|eyJ[\w-]{20,}\.[\w-]{10,}\.[\w-]{10,}|\b[A-Za-z0-9+\/_\-]{32,}={0,2}|\b(?:\d[ -]?){13,19}\b|\b[A-Z]{2}\d{2}(?: ?\d{4}){4,7}\b|(?:contrase[ñn]a|password|passwd|clave|token|api[_ ]?key|pin)\s*[:=]\s*\S+)/gi;
  function tapar(t) { return String(t || '').replace(SECRETO, '[oculto]'); }

  /* ---------- abrir ---------- */
  // Safari (iPhone) a veces deja indexedDB.open colgado para siempre, sobre todo en la app instalada recién abierta.
  // Remedio conocido: «despertar» IndexedDB preguntando por sus bases antes de abrir; y si aun así no contesta
  // en 6 s, seguimos con la memoria ligera (localStorage) para que Mía nunca se quede muda.
  function despertarIDB() {
    if (!indexedDB.databases) return Promise.resolve();
    return new Promise(function (ok) {
      var n = 0, hecho = false, fin = function () { if (!hecho) { hecho = true; clearInterval(t); ok(); } };
      var t = setInterval(function () { if (++n > 20) return fin(); try { indexedDB.databases().then(fin, fin); } catch (e) { fin(); } }, 100);
      try { indexedDB.databases().then(fin, fin); } catch (e) { fin(); }
    });
  }
  function abrir() {
    return new Promise(function (res0) {
      var dado = false, res = function (v) { if (!dado) { dado = true; clearTimeout(tope); res0(v); } };
      var tope = setTimeout(function () { try { console.warn('M.I.A.: la memoria del aparato no contesta; sigo con la ligera'); } catch (e) {} res(false); }, 3000);
      if (!window.indexedDB) return res(false);
      despertarIDB().then(function () { try {
        var r = indexedDB.open(DBN, 2);
        r.onupgradeneeded = function (ev) {
          var d = r.result, tx = r.transaction, s;
          if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
          if (!d.objectStoreNames.contains('msg')) { s = d.createObjectStore('msg', { keyPath: 'k' }); s.createIndex('conv', 'conv'); s.createIndex('ts', 'ts'); }
          s = tx.objectStore('msg');
          if (!s.indexNames.contains('r')) {   // índice de palabras (raíces): buscar recuerdos sin leer todos los mensajes
            s.createIndex('r', 'r', { multiEntry: true });
            if (ev.oldVersion >= 1) { var c = s.openCursor(); c.onsuccess = function () { var cur = c.result; if (cur) { var v = cur.value; if (!v.r) { v.r = raices(v.texto); cur.update(v); } cur.continue(); } }; }
          }
        };
        r.onsuccess = function () { if (dado) { try { r.result.close(); } catch (e) {} return; } db = r.result; res(true); };
        r.onerror = r.onblocked = function () { res(false); };
      } catch (e) { res(false); } });
    });
  }
  var listo = abrir().then(function (ok) {
    if (!ok) {
      MODO = 'local';
      try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf('mia_kv_') === 0) KV[k.slice(7)] = JSON.parse(localStorage.getItem(k)); } } catch (e) {}
      return;
    }
    MODO = 'idb';
    return new Promise(function (res) {
      try {
        var c = db.transaction('kv').objectStore('kv').openCursor();
        setTimeout(res, 3000);
        c.onsuccess = function () { var cur = c.result; if (cur) { KV[cur.key] = cur.value; cur.continue(); } else res(); };
        c.onerror = function () { res(); };
      } catch (e) { res(); }
    });
  }).then(function () {
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().then(function (p) { KV._persist = !!p; }); } catch (e) {}
  });

  /* ---------- clave → valor (ficha, hechos, vetos, preferencias, diario, estado de Pony…) ---------- */
  // varias pestañas (la cara y Ajustes) ven siempre lo mismo
  var canal = null; try { canal = new BroadcastChannel('mia-mem'); canal.onmessage = function (m) { var d = m.data || {};
    if (d.todo) { KV = {}; DF = null; return; } if (d.borrar) delete KV[d.k]; else KV[d.k] = d.v; if (d.k === 'df') DF = null; }; } catch (e) {}
  function avisar(o) { try { canal && canal.postMessage(o); } catch (e) {} }
  // quien quiera enterarse de los cambios (cuenta.js, para sincronizar): fn('kv', clave) o fn('conv', conversación)
  var oyentes = [];
  function alCambiar(fn) { oyentes.push(fn); }
  function contar_(tipo, k) { oyentes.forEach(function (fn) { try { fn(tipo, k); } catch (e) {} }); }
  function get(k, d) { var v = KV[k]; return v === undefined ? d : v; }
  function set(k, v, silencio) {
    KV[k] = v; avisar({ k: k, v: v }); if (!silencio) contar_('kv', k);
    if (MODO !== 'idb') { try { localStorage.setItem('mia_kv_' + k, JSON.stringify(v)); } catch (e) {} return Promise.resolve(); }
    return new Promise(function (res) {
      try { var tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = tx.onerror = tx.onabort = function () { res(); }; } catch (e) { res(); }
    });
  }
  function borrarClave(k) { delete KV[k]; avisar({ k: k, borrar: 1 }); if (MODO !== 'idb') { try { localStorage.removeItem('mia_kv_' + k); } catch (e) {} return Promise.resolve(); }
    return new Promise(function (res) { try { var tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').delete(k); tx.oncomplete = tx.onerror = function () { res(); }; } catch (e) { res(); } }); }

  /* ---------- conversaciones ---------- */
  // DF = en cuántos mensajes sale cada raíz: sirve para saber qué palabras son raras (informativas)
  var DF = null, dfSucio = false, dfT = 0;
  function df() { if (!DF) DF = get('df', { n: 0, c: {} }); return DF; }
  function dfSuma(texto, signo) {
    var d = df(); d.n += signo; raices(texto).forEach(function (r) { d.c[r] = Math.max(0, (d.c[r] || 0) + signo); if (!d.c[r]) delete d.c[r]; });
    dfSucio = true; clearTimeout(dfT); dfT = setTimeout(dfGuardar, 3000);
  }
  function dfGuardar() { if (dfSucio && DF) { dfSucio = false; return set('df', DF); } return Promise.resolve(); }
  window.addEventListener('pagehide', function () { dfGuardar(); });

  // guarda una lista de mensajes {fuente, conv, rol, texto, ts, idx}; devuelve cuántos eran nuevos
  function guardarVarios(lista, silencio) {
    lista = (lista || []).filter(function (m) { return m && String(m.texto || '').trim(); });
    if (!lista.length || MODO !== 'idb') return Promise.resolve(0);
    return new Promise(function (res) {
      var nuevos = 0;
      try {
        var tx = db.transaction('msg', 'readwrite'), st = tx.objectStore('msg'), cambiadas = {};
        lista.forEach(function (m) {
          var texto = String(m.texto).trim(), ts = m.ts || Date.now() / 1000;
          var reg = { k: m.k || m.fuente + '|' + m.conv + '|' + (m.idx !== undefined && m.idx !== null ? m.idx : ts) + '|' + m.rol, fuente: m.fuente, conv: String(m.conv), rol: m.rol, texto: texto, tn: sinTildes(texto), ts: ts, r: raices(texto) };
          if (m.b || pendiente(reg)) reg.b = 1;   // v136: mensaje eliminado por la persona (mal transcrito)
          var r = st.add(reg);
          r.onsuccess = function () { nuevos++; if (!reg.b) dfSuma(texto, 1); if (!silencio) cambiadas[reg.conv] = 1; };
          r.onerror = function (ev) { ev.preventDefault(); ev.stopPropagation();   // ya estaba
            if (reg.b) { var g = st.get(reg.k); g.onsuccess = function () { var v = g.result; if (v && !v.b) { v.b = 1; st.put(v); } }; } };   // llega eliminado desde otro aparato
        });
        tx.oncomplete = tx.onerror = tx.onabort = function () { Object.keys(cambiadas).forEach(function (c) { contar_('conv', c); }); res(nuevos); };
      } catch (e) { res(nuevos); }
    });
  }
  /* ---------- v136: eliminar un mensaje mal transcrito ----------
     No se borra de verdad: queda marcado (b = 1). Mía ya no lo tiene en cuenta (contexto, recuerdos, diario, historial de la persona),
     y el Panel del Creador lo enseña tachado con «eliminado». Con el mensaje de la persona se marca también la respuesta de Mía a él.
     Si aún no se había guardado (la respuesta estaba en camino), queda pendiente 3 minutos y se marca al guardarse. */
  var PEND = [];
  function igual(a, b) { var f = function (x) { return sinTildes(x).replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim(); }; return f(a) === f(b); }
  function pendiente(reg) {
    var ahora = Date.now(); PEND = PEND.filter(function (p) { return p.hasta > ahora; });
    for (var i = 0; i < PEND.length; i++) {
      var p = PEND[i];
      if (reg.rol === 'user' && !p.conv && igual(reg.texto, p.texto)) { p.conv = reg.conv; return true; }
      if (reg.rol !== 'user' && p.conv === reg.conv) { PEND.splice(i, 1); return true; }
      if (reg.rol === 'user' && p.conv === reg.conv) { PEND.splice(i, 1); i--; }   // la persona ya dijo otra cosa: la respuesta no llegó
    }
    return false;
  }
  function marcar(st, v) { if (v && !v.b) { v.b = 1; st.put(v); dfSuma(v.texto, -1); return true; } return false; }
  // o = { k: clave } (mensajes del historial) o { texto: lo que dijo, desde: ms } (el de ahora mismo)
  function borrarMsg(o) {
    o = o || {};
    if (MODO !== 'idb') return Promise.resolve(0);
    var h = new Date(), dia = h.getFullYear() + ('0' + (h.getMonth() + 1)).slice(-2) + ('0' + h.getDate()).slice(-2);
    var buscarUser = o.k ? new Promise(function (res) {
      try { var g = db.transaction('msg').objectStore('msg').get(o.k); g.onsuccess = function () { res(g.result || null); }; g.onerror = function () { res(null); }; } catch (e) { res(null); }
    }) : delDiaTodo(dia).then(function (ms) {
      var desde = (o.desde || 0) / 1000 - 5;
      for (var i = ms.length - 1; i >= 0; i--) if (ms[i].rol === 'user' && ms[i].ts >= desde && igual(ms[i].texto, o.texto)) return ms[i];
      return null;
    });
    return buscarUser.then(function (u) {
      if (!u) { if (o.texto) PEND.push({ texto: String(o.texto), hasta: Date.now() + 180000 }); return 0; }
      return delDia(u.conv, true).then(function (ms) {
        var i = -1; ms.forEach(function (m, j) { if (m.k === u.k) i = j; });
        var lista = [u];
        for (var j = i + 1; i >= 0 && j < ms.length && ms[j].rol !== 'user'; j++) lista.push(ms[j]);   // su respuesta
        if (i >= 0 && i === ms.length - 1 && !o.k) PEND.push({ texto: u.texto, conv: u.conv, hasta: Date.now() + 180000 });   // la respuesta aún no se ha guardado
        return new Promise(function (res) {
          var n = 0;
          try {
            var tx = db.transaction('msg', 'readwrite'), st = tx.objectStore('msg');
            lista.forEach(function (m) { var g = st.get(m.k); g.onsuccess = function () { if (marcar(st, g.result)) n++; }; });
            tx.oncomplete = tx.onerror = tx.onabort = function () { if (n) contar_('conv', u.conv); res(n); };
          } catch (e) { res(n); }
        });
      });
    });
  }
  function guardar(fuente, conv, rol, texto) { return guardarVarios([{ fuente: fuente, conv: conv, rol: rol, texto: texto, ts: Date.now() / 1000 + Math.random() / 1000 }]); }

  function ultimos(conv, n) {   // los últimos n mensajes de una conversación (para el hilo de hoy)
    if (MODO !== 'idb') return Promise.resolve([]);
    return new Promise(function (res) {
      var out = [];
      try {
        var c = db.transaction('msg').objectStore('msg').index('conv').openCursor(IDBKeyRange.only(conv));
        c.onsuccess = function () { var cur = c.result; if (cur) { if (!cur.value.b) out.push(cur.value); cur.continue(); } else {
          out.sort(function (a, b) { return a.ts - b.ts; });
          res(out.slice(-n).map(function (m) { return { role: m.rol === 'user' ? 'user' : 'assistant', content: m.texto }; }));
        } };
        c.onerror = function () { res([]); };
      } catch (e) { res([]); }
    });
  }
  function recorrer(fn) {   // pasa por todos los mensajes (fn devuelve false para parar)
    if (MODO !== 'idb') return Promise.resolve();
    return new Promise(function (res) {
      try {
        var c = db.transaction('msg').objectStore('msg').openCursor();
        c.onsuccess = function () { var cur = c.result; if (cur && fn(cur.value) !== false) cur.continue(); else res(); };
        c.onerror = function () { res(); };
      } catch (e) { res(); }
    });
  }
  function contar() {
    if (MODO !== 'idb') return Promise.resolve({ total: 0, fuentes: {} });
    var f = {}, t = 0;
    return recorrer(function (m) { t++; f[m.fuente] = (f[m.fuente] || 0) + 1; }).then(function () { return { total: t, fuentes: f }; });
  }
  function delDia(conv, conBorrados) {   // mensajes de un día (para el diario; con los eliminados solo para subirlos a la cuenta)
    if (MODO !== 'idb') return Promise.resolve([]);
    return new Promise(function (res) {
      var out = [];
      try {
        var c = db.transaction('msg').objectStore('msg').index('conv').openCursor(IDBKeyRange.only(conv));
        c.onsuccess = function () { var cur = c.result; if (cur) { if (conBorrados || !cur.value.b) out.push(cur.value); cur.continue(); } else res(out.sort(function (a, b) { return a.ts - b.ts; })); };
        c.onerror = function () { res([]); };
      } catch (e) { res([]); }
    });
  }

  // v95: la conversación de un día en todos los aparatos («mia-AAAAMMDD-*» y, si las hay aquí, las privadas «priv-AAAAMMDD-*»)
  function delDiaTodo(dia) {
    if (MODO !== 'idb' || !/^\d{8}$/.test(dia)) return Promise.resolve([]);
    function uno(pref) {
      return new Promise(function (res) {
        var out = [];
        try {
          var c = db.transaction('msg').objectStore('msg').index('conv').openCursor(IDBKeyRange.bound(pref + dia + '-', pref + dia + '-\uffff'));
          c.onsuccess = function () { var cur = c.result; if (cur) { if (!cur.value.b) out.push(cur.value); cur.continue(); } else res(out); };
          c.onerror = function () { res([]); };
        } catch (e) { res([]); }
      });
    }
    return Promise.all([uno('mia-'), uno('priv-')]).then(function (r) { return r[0].concat(r[1]).sort(function (a, b) { return a.ts - b.ts; }); });
  }
  // el último día con conversación antes de «dia» (o null)
  function diaAntes(dia) {
    if (MODO !== 'idb') return Promise.resolve(null);
    function uno(pref) {
      return new Promise(function (res) {
        try {
          var c = db.transaction('msg').objectStore('msg').index('conv').openCursor(IDBKeyRange.bound(pref, pref + dia, false, true), 'prev');
          c.onsuccess = function () { var cur = c.result; if (!cur) return res(null); var m = /^(?:mia|priv)-(\d{8})-/.exec(cur.value.conv || ''); if (m && m[1] < dia) res(m[1]); else cur.continue(); };
          c.onerror = function () { res(null); };
        } catch (e) { res(null); }
      });
    }
    return Promise.all([uno('mia-'), uno('priv-')]).then(function (r) { return [r[0], r[1]].filter(Boolean).sort().pop() || null; });
  }

  /* ---------- recuerdos: buscar en tus conversaciones (aquí mismo, gratis) ----------
     Igual que en el Fujitsu: solo cuentan las palabras RARAS; un trozo vale si comparte 2+ raras o 1 muy rara;
     1 por conversación, máx. n; se tapan claves y contraseñas. */
  function buscar(texto, convActual, n, pedido, vetado) {
    var pal = raices(texto).slice(0, 12), d = df();
    if (!pal.length || d.n < 20) return Promise.resolve([]);
    var tope = Math.max(3, Math.floor(d.n * (pedido ? 0.06 : 0.02))), muy = Math.max(2, Math.floor(d.n * 0.003));
    function frec(w) { if (w.length <= 4) return d.c[w] || 0; var s = 0; for (var k in d.c) if (k.indexOf(w) === 0) s += d.c[k]; return s; }
    var fr = {}, utiles = pal.filter(function (w) { fr[w] = frec(w); return fr[w] > 0 && fr[w] <= tope; });
    if (!utiles.length) return Promise.resolve([]);
    var re = {}; pal.forEach(function (w) { re[w] = new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (w.length > 4 ? '' : '\\b')); });
    var cand = [], vistos0 = {};
    // solo se leen los mensajes que tienen alguna de las palabras raras (índice «r»)
    var leer = MODO !== 'idb' ? Promise.resolve([]) : Promise.all(utiles.map(function (w) {
      return new Promise(function (res) {
        try { var rg = w.length > 4 ? IDBKeyRange.bound(w, w + '\uffff') : IDBKeyRange.only(w), q = db.transaction('msg').objectStore('msg').index('r').getAll(rg, 3000);
          q.onsuccess = function () { res(q.result || []); }; q.onerror = function () { res([]); }; } catch (e) { res([]); }
      });
    })).then(function (ls) { var out = []; ls.forEach(function (l) { l.forEach(function (m) { if (!vistos0[m.k]) { vistos0[m.k] = 1; out.push(m); } }); }); return out; });
    return leer.then(function (ms) { ms.forEach(function (m) {
      if (m.conv === convActual || m.b) return;
      var dentro = utiles.filter(function (w) { return re[w].test(m.tn); });
      if (!dentro.length) return;
      var vale = dentro.length >= 2 || dentro.some(function (w) { return fr[w] <= muy; }) || pedido;
      if (vale && vetado && vetado(m.texto)) vale = false;
      if (vale) cand.push({ d: dentro.length, t: pal.filter(function (w) { return re[w].test(m.tn); }).length, m: m, w: dentro[0] });
    }); }).then(function () {
      cand.sort(function (a, b) { return b.d - a.d || b.t - a.t || b.m.ts - a.m.ts; });
      var vistos = {}, out = [], nombre = get('perfil', {}).nombre || 'la persona';
      cand.some(function (c) {
        var m = c.m; if (vistos[m.conv]) return false; vistos[m.conv] = 1;
        var i = m.tn.search(re[c.w]), ini = Math.max(0, i - 120), trozo = m.texto.slice(ini, ini + 280).replace(/\s+/g, ' ').trim();
        var f = new Date(m.ts * 1000), fecha = ('0' + f.getDate()).slice(-2) + '/' + ('0' + (f.getMonth() + 1)).slice(-2) + '/' + f.getFullYear();
        var quien = m.rol === 'user' ? nombre : ({ claude: 'Claude', chatgpt: 'ChatGPT', mia: 'Mía' }[m.fuente] || 'la IA');
        out.push({ txt: '[' + fecha + ', ' + quien + '] ' + tapar((ini ? '…' : '') + trozo).slice(0, 320), fecha: fecha, quien: quien, trozo: tapar(trozo) });
        return out.length >= (n || 4);
      });
      return out;
    });
  }

  /* ---------- copia de seguridad, borrar todo ---------- */
  function exportar(conClaves) {
    var kv = {}; Object.keys(KV).forEach(function (k) { if (k !== 'df' && k.charAt(0) !== '_') kv[k] = KV[k]; });
    var msgs = [];
    return recorrer(function (m) { msgs.push({ f: m.fuente, c: m.conv, r: m.rol, t: m.texto, s: m.ts, k: m.k }); }).then(function () {
      var out = { mia: 'copia', version: 1, fecha: new Date().toISOString(), kv: kv, mensajes: msgs };
      if (conClaves && window.CONEX) out.conexiones = CONEX.exportar();
      return out;
    });
  }
  function importarCopia(o) {
    if (!o || o.mia !== 'copia') return Promise.reject(new Error('Ese archivo no es una copia de Mía.'));
    var ps = Object.keys(o.kv || {}).map(function (k) { return set(k, o.kv[k]); });
    if (o.conexiones && window.CONEX) CONEX.importar(o.conexiones);
    var lista = (o.mensajes || []).map(function (m) { var p = String(m.k || '').split('|'); return { fuente: m.f, conv: m.c, rol: m.r, texto: m.t, ts: m.s, idx: p.length >= 4 ? p[2] : undefined }; });
    var total = 0, i = 0;
    function lote() { if (i >= lista.length) return Promise.resolve(total); var l = lista.slice(i, i + 500); i += 500; return guardarVarios(l).then(function (n) { total += n; return lote(); }); }
    return Promise.all(ps).then(lote).then(function (n) { return dfGuardar().then(function () { return n; }); });
  }
  function borrarTodo() {
    KV = {}; DF = null; avisar({ todo: 1 });
    // la sesión y la elección de voz de este aparato se quedan (para salir del todo, cuenta.js las quita antes)
    var queda = { mia_uid: 1, mia_cifra: 1, mia_sesion: 1, mia_aparato: 1, mia_sync_rev: 1, mia_perfil: 1 };
    try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('mia_') === 0 && !queda[k]) localStorage.removeItem(k); }); } catch (e) {}
    if (MODO !== 'idb') return Promise.resolve();
    return new Promise(function (res) {
      try { var tx = db.transaction(['kv', 'msg'], 'readwrite'); tx.objectStore('kv').clear(); tx.objectStore('msg').clear(); tx.oncomplete = tx.onerror = function () { res(); }; } catch (e) { res(); }
    });
  }

  return {
    listo: listo, modo: function () { return MODO; }, get: get, set: set, borrarClave: borrarClave, alCambiar: alCambiar,
    guardar: guardar, borrarMsg: borrarMsg, guardarVarios: guardarVarios, ultimos: ultimos, delDia: delDia, delDiaTodo: delDiaTodo, diaAntes: diaAntes, recorrer: recorrer, contar: contar, buscar: buscar, dfGuardar: dfGuardar,
    exportar: exportar, importarCopia: importarCopia, borrarTodo: borrarTodo,
    util: { sinTildes: sinTildes, raiz: raiz, raices: raices, tapar: tapar, STOPW: STOPW }
  };
})();
