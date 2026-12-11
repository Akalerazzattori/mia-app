/* Mía web · capa MEMORIA: importar tus conversaciones de ChatGPT y Claude (zip o conversations.json).
   Se lee aquí mismo, por partes (sirve con archivos enormes), y se guarda en este aparato. No se sube a ningún sitio. */
var IMPORTAR = (function () {
  'use strict';
  function u16(v, o) { return v.getUint16(o, true); }
  function u32(v, o) { return v.getUint32(o, true); }
  function leer(file, a, b) { return file.slice(a, b).arrayBuffer().then(function (x) { return new DataView(x); }); }

  // índice de un zip: [{nombre, metodo, comp, tam, off}]
  function indiceZip(file) {
    var n = file.size, desde = Math.max(0, n - 65558);
    return leer(file, desde, n).then(function (v) {
      var i; for (i = v.byteLength - 22; i >= 0; i--) if (u32(v, i) === 0x06054b50) break;
      if (i < 0) throw new Error('El zip parece dañado (no encuentro su índice).');
      var total = u16(v, i + 10), cdTam = u32(v, i + 12), cdOff = u32(v, i + 16);
      var p64 = (cdOff === 0xffffffff || total === 0xffff) ? leer(file, desde + i - 20, desde + i).then(function (loc) {
        if (u32(loc, 0) !== 0x07064b50) return null;
        var off = Number(loc.getBigUint64(8, true));
        return leer(file, off, off + 56).then(function (e) { return { total: Number(e.getBigUint64(32, true)), tam: Number(e.getBigUint64(40, true)), off: Number(e.getBigUint64(48, true)) }; });
      }) : Promise.resolve(null);
      return p64.then(function (z) {
        if (z) { total = z.total; cdTam = z.tam; cdOff = z.off; }
        return leer(file, cdOff, cdOff + cdTam);
      }).then(function (cd) {
        var out = [], p = 0, td = new TextDecoder();
        for (var k = 0; k < total && p + 46 <= cd.byteLength; k++) {
          if (u32(cd, p) !== 0x02014b50) break;
          var met = u16(cd, p + 10), comp = u32(cd, p + 20), tam = u32(cd, p + 24), ln = u16(cd, p + 28), le = u16(cd, p + 30), lc = u16(cd, p + 32), off = u32(cd, p + 42);
          var nombre = td.decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, ln));
          var q = p + 46 + ln, fin = q + le;   // zip64: tamaños reales en el campo extra
          while (q + 4 <= fin) { var id = u16(cd, q), sz = u16(cd, q + 2), r = q + 4;
            if (id === 1) { if (tam === 0xffffffff) { tam = Number(cd.getBigUint64(r, true)); r += 8; } if (comp === 0xffffffff) { comp = Number(cd.getBigUint64(r, true)); r += 8; } if (off === 0xffffffff) { off = Number(cd.getBigUint64(r, true)); } }
            q += 4 + sz; }
          out.push({ nombre: nombre, metodo: met, comp: comp, tam: tam, off: off });
          p += 46 + ln + le + lc;
        }
        return out;
      });
    });
  }
  // texto de un archivo dentro del zip, como flujo
  function flujo(file, e) {
    return leer(file, e.off, e.off + 30).then(function (h) {
      var ini = e.off + 30 + u16(h, 26) + u16(h, 28), s = file.slice(ini, ini + e.comp).stream();
      if (e.metodo === 8) { if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador no sabe abrir zips. Descomprímelo y elige conversations.json.'); s = s.pipeThrough(new DecompressionStream('deflate-raw')); }
      else if (e.metodo !== 0) throw new Error('Este zip usa una compresión que no conozco.');
      return s.pipeThrough(new TextDecoderStream());
    });
  }

  // Lee una lista JSON enorme de una en una (cada conversación), sin cargarla entera en memoria
  function porPartes(stream, cadaUno) {
    var rd = stream.getReader(), prof = 0, enTexto = false, esc = false, buf = '', empezado = false, inicio = -1, todo = null, aviso = '';
    function trozo(t) {
      if (todo !== null) { todo += t; return Promise.resolve(); }
      var i = 0;
      if (!empezado) { var j = t.search(/\S/); if (j < 0) return Promise.resolve(); if (t.charAt(j) !== '[') { todo = t; return Promise.resolve(); } empezado = true; prof = 1; i = j + 1; }
      var pend = [];
      for (; i < t.length; i++) {
        var ch = t.charAt(i);
        if (enTexto) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') enTexto = false; continue; }
        if (ch === '"') { enTexto = true; continue; }
        if (ch === '{' || ch === '[') { if (prof === 1) { inicio = i; buf = ''; } prof++; }
        else if (ch === '}' || ch === ']') { prof--; if (prof === 1 && inicio !== -2) { var s = buf + t.slice(inicio < 0 ? 0 : inicio, i + 1); buf = ''; inicio = -2; try { pend.push(JSON.parse(s)); } catch (er) { aviso = 'una conversación dañada se ha saltado'; } } }
      }
      if (prof > 1) { buf += t.slice(inicio < 0 ? 0 : inicio); inicio = -1; } else inicio = -2;
      return pend.reduce(function (p, o) { return p.then(function () { return cadaUno(o); }); }, Promise.resolve());
    }
    function sigue() {
      return rd.read().then(function (r) {
        if (r.done) {
          if (todo !== null) { var js = JSON.parse(todo), l = Array.isArray(js) ? js : (js.conversations || [js]); return l.reduce(function (p, o) { return p.then(function () { return cadaUno(o); }); }, Promise.resolve()).then(function () { return aviso; }); }
          if (prof > 1) aviso = 'el archivo parece cortado: se ha leído hasta donde llegaba';
          return aviso;
        }
        return trozo(r.value).then(sigue);
      });
    }
    return sigue();
  }

  function txtDe(m) {
    if (typeof m.text === 'string' && m.text.trim()) return m.text;
    if (Array.isArray(m.content)) return m.content.filter(function (b) { return b && (b.type === undefined || b.type === 'text'); }).map(function (b) { return b.text || ''; }).join('\n');
    return '';
  }
  function iso(s) { var t = Date.parse(s); return isNaN(t) ? null : t / 1000; }
  // conversación de Claude o de ChatGPT → mensajes
  function mensajes(conv, ci, st) {
    var out = [];
    if (conv && conv.chat_messages) {   // Claude
      var cid = String(conv.uuid || ci);
      conv.chat_messages.forEach(function (m, i) { var t = txtDe(m); if (!t.trim()) { st.sin_texto++; return; }
        out.push({ fuente: 'claude', conv: cid, rol: m.sender === 'human' ? 'user' : 'assistant', texto: t, ts: iso(m.created_at), idx: i }); });
    } else if (conv && conv.mapping) {   // ChatGPT
      var id = String(conv.id || conv.conversation_id || ci), l = [];
      Object.keys(conv.mapping).forEach(function (k) {
        var m = (conv.mapping[k] || {}).message; if (!m) return;
        var rol = (m.author || {}).role; if (rol !== 'user' && rol !== 'assistant') { st.otros++; return; }
        var ct = m.content || {}, parts = ct.parts || (typeof ct.text === 'string' ? [ct.text] : []);
        var t = parts.map(function (p) { return typeof p === 'string' ? p : (p && typeof p === 'object' ? String(p.text || '') : ''); }).join('\n');
        if (!t.trim()) { st.sin_texto++; return; }
        l.push({ ts: m.create_time || 0, k: k, rol: rol, t: t });
      });
      l.sort(function (a, b) { return a.ts - b.ts; }).forEach(function (x) { out.push({ fuente: 'chatgpt', conv: id, rol: x.rol, texto: x.t, ts: x.ts || null, idx: x.k }); });
    }
    return out;
  }

  // importar(file, avisar) → informe en texto
  function importar(file, avisar) {
    avisar = avisar || function () {};
    var st = { conv: 0, n: 0, nuevos: 0, sin_texto: 0, otros: 0 }, lote = [];
    function volcar() { var l = lote; lote = []; return MEM.guardarVarios(l).then(function (k) { st.nuevos += k; avisar(st); }); }
    function meter(ms) { ms.forEach(function (m) { if (!m.ts) m.ts = Date.now() / 1000; lote.push(m); st.n++; }); return lote.length >= 500 ? volcar() : Promise.resolve(); }
    function conv(o) { if (o && typeof o === 'object') { st.conv++; return meter(mensajes(o, st.conv, st)); } return Promise.resolve(); }
    function texto(nombre, t) { var l = []; for (var i = 0; i < t.length; i += 1500) l.push({ fuente: 'texto', conv: nombre, rol: 'user', texto: t.slice(i, i + 1500), idx: i }); return meter(l); }
    var nom = (file.name || '').toLowerCase(), p;
    if (/\.zip$/.test(nom)) {
      p = indiceZip(file).then(function (ents) {
        var js = ents.filter(function (e) { var b = e.nombre.split('/').pop().toLowerCase(); return b.indexOf('conversations') === 0 && /\.json$/.test(b); });
        if (!js.length) {
          var tx = ents.filter(function (e) { return /\.(txt|md)$/i.test(e.nombre); });
          if (!tx.length) throw new Error('En este zip no hay conversaciones de ChatGPT ni de Claude (busco conversations.json).');
          return tx.reduce(function (pp, e) { return pp.then(function () { return flujo(file, e).then(function (s) { return new Response(s).text(); }).then(function (t) { return texto(e.nombre.split('/').pop(), t); }); }); }, Promise.resolve(''));
        }
        return js.reduce(function (pp, e) { return pp.then(function (av) { return flujo(file, e).then(function (s) { return porPartes(s, conv); }).then(function (a2) { return a2 || av; }); }); }, Promise.resolve(''));
      });
    } else if (/\.json$/.test(nom)) {
      p = porPartes(file.stream().pipeThrough(new TextDecoderStream()), conv);
    } else {
      p = file.text().then(function (t) { return texto(file.name, t); });
    }
    return p.then(function (aviso) { return volcar().then(function () { return MEM.dfGuardar(); }).then(function () {
      return st.conv + ' conversaciones · ' + st.n + ' mensajes con texto (' + st.nuevos + ' nuevos, ' + (st.n - st.nuevos) + ' ya estaban)' +
        (st.sin_texto ? ' · ' + st.sin_texto + ' sin texto (imágenes, archivos)' : '') + (st.otros ? ' · ' + st.otros + ' de sistema o herramientas (no se guardan)' : '') + (aviso ? ' · ⚠ ' + aviso : '');
    }); });
  }
  return { importar: importar, _porPartes: porPartes, _mensajes: mensajes };
})();
