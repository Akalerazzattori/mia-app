/* M.I.A. · CONECTORES: las «manos» de Mini Pony. Cada conector es una pieza pequeña:
     { id, icono, nombre, que (qué hace), salen (qué datos salen y a quién), red (necesita internet), defecto (encendido al empezar),
       mira(t, raw, ctx) → datos si la frase es para él (o null),  hace(datos, ctx) → Promise<{r, e, src}> }
   - Añadir uno nuevo = escribir otro bloque igual en LISTA (no hay que tocar nada más).
   - Todos son gratis, sin claves y de solo leer. Si algún día un conector HACE algo (enviar, comprar…), lleva «actua: true»
     y M.I.A. pregunta antes (aprobación previa). Hoy ninguno actúa.
   - En 🔒 modo privado solo funcionan los que no usan internet (red: false).
   - Interruptores de cada persona en MEM 'conectores' ({id: true/false}); viajan con su cuenta. */
var CONECTORES = (function () {
  'use strict';
  /* ---------- utilidades ---------- */
  function L(c, es, ca, en) { return c.lg === 'ca' && ca ? ca : c.lg === 'en' && en ? en : es; }
  function LOC(c) { return c.lg === 'ca' ? 'ca-ES' : c.lg === 'en' ? 'en-GB' : 'es-ES'; }
  function plano(s) { return String(s || '').split('').map(function (ch) { return ch.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }).join(''); }
  function original(raw, trozo) { var p = plano(raw), i = p.indexOf(trozo); return i >= 0 ? String(raw).substr(i, trozo.length) : trozo; }   // el trozo con sus tildes
  function traer(u, ms, op) {
    var a = new AbortController(), t = setTimeout(function () { a.abort(); }, ms || 8000); op = op || {}; op.signal = a.signal;
    return fetch(u, op).then(function (r) { clearTimeout(t); if (!r.ok) { var e = new Error('HTTP ' + r.status); e.http = r.status; throw e; } return r.json(); },
      function (e) { clearTimeout(t); throw e; });
  }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function num(c, x, dec) { return new Intl.NumberFormat(LOC(c), { maximumFractionDigits: dec === undefined ? 2 : dec }).format(x); }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function aNum(s) { var n = parseFloat(String(s).replace(/\./g, '').replace(',', '.')); if (/^\d+\.\d{1,2}$/.test(s)) n = parseFloat(s); return n; }
  var NUMS = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, veinte: 20, cien: 100, mil: 1000,
    one: 1, two: 2, three: 3, five: 5, ten: 10, hundred: 100, dues: 2, cent: 100 };
  var CANT = '(\\d+(?:[.,]\\d+)*|un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|veinte|cien|mil|one|two|three|five|ten|hundred|dues|cent)';
  function cantidad(s) { return s === undefined || s === '' ? 1 : (NUMS[s] || aNum(s)); }
  var MESES = { enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12,
    gener: 1, febrer: 2, marc: 3, maig: 5, juny: 6, juliol: 7, agost: 8, setembre: 9, octubre_: 10, novembre: 11, desembre: 12,
    january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
  var MESRE = Object.keys(MESES).map(function (m) { return m.replace('_', ''); }).join('|');
  function dia0(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
  function fechaTxt(c, d, conDia) { return d.toLocaleDateString(LOC(c), conDia === false ? { day: 'numeric', month: 'long' } : { weekday: 'long', day: 'numeric', month: 'long' }); }
  // ciudad: la que se nombra en la frase («en Tokio») o la guardada («mi ciudad es…»)
  function geo(nombre, c) {
    var k = 'mia_geo_' + plano(nombre), g = lsGet(k, null);
    if (g) return Promise.resolve(g);
    return traer('https://geocoding-api.open-meteo.com/v1/search?count=1&format=json&language=' + (c.lg === 'en' ? 'en' : 'es') + '&name=' + encodeURIComponent(nombre), 7000).then(function (d) {
      var x = (d.results || [])[0]; if (!x) throw new Error('ciudad');
      g = { n: x.name, lat: x.latitude, lon: x.longitude, tz: x.timezone, cc: x.country_code, reg: x.admin1 || '', pais: x.country || '' };
      lsSet(k, g); return g;
    });
  }
  function miCiudad(c) {
    if (!c.ciudad) return Promise.reject(new Error('sin_ciudad'));
    return geo(c.ciudad.n, c).catch(function () { return { n: c.ciudad.n, lat: c.ciudad.lat, lon: c.ciudad.lon, tz: 'auto', cc: 'ES', reg: '' }; });
  }
  function ciudadDeFrase(t) {   // lo que va detrás de la ÚLTIMA «en / a / in…»: «…el sol en Sevilla» → «sevilla»
    var re = /\b(?:en|a|in|at|for)\s+/g, m, fin = -1;
    while ((m = re.exec(t))) fin = m.index + m[0].length;
    if (fin < 0) return '';
    var c = t.slice(fin).replace(/\s+(hoy|manana|ahora|avui|dema|ara|today|tomorrow|now)$/, '').trim();
    return c.length < 2 || c.length > 40 || /\b(que|quina|hora|las|les|the|what|mi|tu|casa|aqui|here)\b/.test(c) ? '' : c;
  }
  function sinCiudad(c) { return { r: L(c, 'Dime primero tu ciudad: «mi ciudad es…».', 'Digues-me primer la teva ciutat: «la meva ciutat és…».', 'Tell me your city first: «my city is…».'), e: 'curiosa' }; }

  /* ---------- v153: números romanos y Wikcionario (diccionario) ---------- */
  var ROM = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  function aRomano(n) { var r = ''; ROM.forEach(function (p) { while (n >= p[0]) { r += p[1]; n -= p[0]; } }); return r; }
  function aArabe(s) { s = String(s || '').toUpperCase(); var V = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }, n = 0;
    for (var i = 0; i < s.length; i++) { var a = V[s[i]], b = V[s[i + 1]] || 0; if (!a) return 0; n += a < b ? -a : a; }
    return n > 0 && n < 4000 && aRomano(n) === s ? n : 0; }   // solo romanos bien escritos (así «mil» o «dic» no cuentan)
  function wkEs(t) {   // la parte en castellano de una página del Wikcionario
    var i = t.search(/==\s*\{\{lengua\|es\}\}\s*==/); if (i < 0) return '';
    var r = t.slice(i + 5), j = r.search(/\n==\s*\{\{lengua\|/); return j < 0 ? r : r.slice(0, j);
  }
  function wkLimpio(s) {
    s = s.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>|<!--[\s\S]*?-->/g, '');
    for (var k = 0; k < 4; k++) s = s.replace(/\{\{(?:plm|l\+?\|es|l\|es)\|([^{}|]+)[^{}]*\}\}/g, '$1').replace(/\{\{[^{}]*\}\}/g, '');
    return s.replace(/\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/g, '$1').replace(/'{2,}/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').replace(/\s+([.,;:])/g, '$1').trim();
  }
  function wkDefs(es) {
    var out = []; es.split('\n').forEach(function (l) {
      var m = l.match(/^;\s*\d+[^:]*:\s*(.+)$/); if (!m) return; var d = wkLimpio(m[1]); if (d.length > 3) out.push(d.replace(/[.\s]*$/, '.'));
    }); return out;
  }
  function wkLista(es, nom) {   // {{sinónimo|a|b}}, {{sinónimos|a|b}} y la forma antigua «* Sinónimos: [[a]], [[b]]»
    var out = [], re = new RegExp('\\{\\{' + nom + '\\|([^{}]+)\\}\\}', 'gi'), m;
    while ((m = re.exec(es))) m[1].split('|').forEach(function (a) { a = wkLimpio(a); if (a && a.indexOf('=') < 0 && out.indexOf(a) < 0) out.push(a); });
    var re2 = new RegExp('^[*:;]+\\s*\\[?\\[?' + nom + '\\]?\\]?\\s*:?(.+)$', 'gim');
    while ((m = re2.exec(es))) wkLimpio(m[1]).split(/[,;]/).forEach(function (a) { a = a.trim(); if (a && a.length < 30 && out.indexOf(a) < 0) out.push(a); });
    return out;
  }

  /* ---------- v154: diccionario en el aparato (src/web/diccionario.json, del Wikcionario, CC BY-SA 4.0) ---------- */
  var DIC = null, DIC_P = null, DIC_ULT = null, DIC_NO = /^(eso|esto|aquello|esa|ese|esta|este|aquel|lo|algo|todo|nada|mia|maui|pony|tu|mi|su|ella|el|ellos)$/;
  function dicCarga() {
    if (DIC) return Promise.resolve(DIC);
    if (!DIC_P) DIC_P = fetch('diccionario.json').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (d) {
      var P = {}; Object.keys(d).forEach(function (k) { var q = plano(k); if (!(q in P) || k === q) P[q] = k; }); DIC = { d: d, p: P }; return DIC;
    }, function (e) { DIC_P = null; throw e; });
    return DIC_P;
  }
  function dicBusca(D, w) {   // → {w: palabra, v: [definiciones, sinónimos, antónimos, ejemplo], forma: si es «ejecutan» → «ejecutar»}
    var k = D.d[w] !== undefined ? w : D.d[w.toLowerCase()] !== undefined ? w.toLowerCase() : D.p[plano(w)];
    if (k === undefined || k === '_') return null;
    var v = D.d[k], forma = false;
    if (typeof v === 'string') { forma = true; k = v.slice(1); v = D.d[k]; if (!v || typeof v === 'string') return null; }
    return { w: k, v: v, forma: forma };
  }
  // se baja sola un rato después de abrir la app (unos 1 MB) y se queda guardada: luego funciona sin internet
  setTimeout(function () { try { if (activo('diccionario')) dicCarga().catch(function () {}); } catch (e) {} }, 20000);
  function dicWeb(x, c) {
    if (c.privado || (x.q !== 'def' && x.q !== 'sin' && x.q !== 'ant')) return Promise.resolve({ r: 'No tengo «' + x.w + '» en mi diccionario.', e: 'curiosa', src: '📖 Wikcionario, en tu aparato' });

        var A = 'https://es.wiktionary.org/w/api.php?format=json&formatversion=2&origin=*&';
        function leer(w) { return traer(A + 'action=parse&prop=wikitext&redirects=1&page=' + encodeURIComponent(w), 8000).then(function (d) { return d && d.parse && d.parse.wikitext ? { w: d.parse.title || w, t: d.parse.wikitext } : null; }, function (e) { if (e && e.http) return null; throw e; }); }
        return leer(x.w).then(function (p) {
          if (p && wkEs(p.t)) return p;
          return traer(A + 'action=opensearch&limit=1&search=' + encodeURIComponent(x.w), 8000).then(function (s) { var w = s && s[1] && s[1][0]; return w && w !== x.w ? leer(w) : null; });
        }).then(function (p) {
          var es = p && wkEs(p.t), W = p ? p.w : x.w;
          if (!es) return { r: 'No encuentro «' + x.w + '» en el diccionario. ¿Seguro que se escribe así?', e: 'curiosa', src: '📖 Wikcionario' };
          if (x.q === 'def') {
            var D = wkDefs(es); if (!D.length) return { r: 'Sé que «' + W + '» existe, pero no tengo su definición a mano.', e: 'curiosa', src: '📖 Wikcionario' };
            return { r: '«' + cap(W) + '»: ' + D[0] + (D[1] ? ' También: ' + D[1].charAt(0).toLowerCase() + D[1].slice(1) : ''), e: 'hablando', src: '📖 Wikcionario' };
          }
          var S = wkLista(es, x.q === 'ant' ? 'ant[oó]nimos?' : 'sin[oó]nimos?').filter(function (s) { return plano(s) !== plano(W); }).slice(0, 5);
          if (!S.length) return { r: 'No tengo ' + (x.q === 'ant' ? 'contrarios' : 'sinónimos') + ' de «' + W + '» a mano.', e: 'curiosa', src: '📖 Wikcionario' };
          return { r: (x.q === 'ant' ? 'Lo contrario de «' + W + '»: ' : 'Otras formas de decir «' + W + '»: ') + S.join(', ') + '.', e: 'hablando', src: '📖 Wikcionario' };
        });
  }

  /* ---------- botón temporal (para lo que necesita un toque, como dar permiso a Google) ---------- */
  function boton(texto, fn) {
    var v = document.getElementById('mia-conector-boton'); if (v) v.remove();
    var b = document.createElement('button'); b.id = 'mia-conector-boton'; b.type = 'button'; b.textContent = texto;
    b.style.cssText = 'position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:9999;padding:12px 18px;border-radius:24px;border:1px solid #2bb7c9;background:#0f5f6b;color:#fff;font-size:16px;box-shadow:0 4px 18px rgba(0,0,0,.5);cursor:pointer';
    b.onclick = function () { b.remove(); fn(); };
    document.body.appendChild(b); setTimeout(function () { if (b.parentNode) b.remove(); }, 45000);
  }

  /* ---------- monedas ---------- */
  var MON = [['franco suizo|francos suizos|swiss francs?|franc suis|francs suissos', 'CHF'], ['dolar(?:es)? canadiense|dolars? canadencs?|canadian dollars?', 'CAD'],
    ['dolar(?:es)? australiano|dolars? australians?|australian dollars?', 'AUD'], ['peso mexicano|pesos mexicanos|mexican pesos?', 'MXN'],
    ['corona sueca|coronas suecas|swedish kron(?:a|or)', 'SEK'], ['corona noruega|coronas noruegas|norwegian kron(?:e|er)', 'NOK'], ['corona danesa|coronas danesas|danish kron(?:e|er)', 'DKK'],
    ['lira turca|liras turcas|turkish lira', 'TRY'], ['rupias?(?: indias?)?|rupees?', 'INR'], ['wons?', 'KRW'], ['zlotys?|eslotis?', 'PLN'], ['reales?(?: brasilenos?)?|reals?', 'BRL'],
    ['yuan(?:es)?|renminbi', 'CNY'], ['yen(?:es)?|iens?', 'JPY'], ['libras?(?: esterlinas?)?|lliures?(?: esterlines?)?|pounds?(?: sterling)?', 'GBP'],
    ['dolar(?:es)?|dolars?|dollars?|pavos americanos', 'USD'], ['euros?|eur', 'EUR']];
  var MONRE = MON.map(function (m) { return m[0]; }).join('|');
  function codMon(s) { for (var i = 0; i < MON.length; i++) if (new RegExp('^(?:' + MON[i][0] + ')$').test(s)) return MON[i][1]; return null; }
  var NOMMON = {   // [singular, plural] como se dicen de verdad
    es: { USD: ['dólar', 'dólares'], EUR: ['euro', 'euros'], GBP: ['libra', 'libras'], JPY: ['yen', 'yenes'], CHF: ['franco suizo', 'francos suizos'], MXN: ['peso mexicano', 'pesos mexicanos'],
      CNY: ['yuan', 'yuanes'], BRL: ['real brasileño', 'reales brasileños'], CAD: ['dólar canadiense', 'dólares canadienses'], AUD: ['dólar australiano', 'dólares australianos'], SEK: ['corona sueca', 'coronas suecas'],
      NOK: ['corona noruega', 'coronas noruegas'], DKK: ['corona danesa', 'coronas danesas'], TRY: ['lira turca', 'liras turcas'], INR: ['rupia', 'rupias'], KRW: ['won', 'wones'], PLN: ['esloti', 'eslotis'] },
    ca: { USD: ['dòlar', 'dòlars'], EUR: ['euro', 'euros'], GBP: ['lliura', 'lliures'], JPY: ['ien', 'iens'], CHF: ['franc suís', 'francs suïssos'], MXN: ['peso mexicà', 'pesos mexicans'],
      CNY: ['iuan', 'iuans'], CAD: ['dòlar canadenc', 'dòlars canadencs'], AUD: ['dòlar australià', 'dòlars australians'] },
    en: { USD: ['dollar', 'dollars'], EUR: ['euro', 'euros'], GBP: ['pound', 'pounds'], JPY: ['yen', 'yen'], CHF: ['Swiss franc', 'Swiss francs'], CAD: ['Canadian dollar', 'Canadian dollars'], AUD: ['Australian dollar', 'Australian dollars'] } };
  function nomMon(c, cod, n) {
    var t = (NOMMON[c.lg] || NOMMON.es)[cod]; if (t) return t[n === 1 ? 0 : 1];
    try { return new Intl.DisplayNames([LOC(c)], { type: 'currency' }).of(cod); } catch (e) { return cod; }
  }

  /* ---------- unidades ---------- */
  var UNI = { km: ['kilometros?|km|quilometres?|kilometres?|kilometers?', 'l', 1000], m: ['metros?|m|metres?|meters?', 'l', 1], cm: ['centimetros?|cm|centimetres?|centimeters?', 'l', 0.01],
    mm: ['milimetros?|mm|millimetres?|millimeters?', 'l', 0.001], mi: ['millas?|milles?|miles?', 'l', 1609.344], ft: ['pies|peus|feet|foot|ft', 'l', 0.3048],
    in: ['pulgadas?|polzades?|inch(?:es)?', 'l', 0.0254], yd: ['yardas?|iardes?|yards?', 'l', 0.9144],
    kg: ['kilos?|kilogramos?|kg|quilos?|kilograms?', 'w', 1], g: ['gramos?|grams?|g', 'w', 0.001], lb: ['libras?|lliures?|pounds?|lbs?', 'w', 0.45359237],
    oz: ['onzas?|unces?|ounces?|oz', 'w', 0.028349523], t: ['toneladas?|tones?|tonnes?|tons?', 'w', 1000],
    l: ['litros?|l|litres?|liters?', 'v', 1], ml: ['mililitros?|ml|millilitres?|milliliters?', 'v', 0.001], gal: ['galon(?:es)?|galons?|gallons?', 'v', 3.785411784],
    kmh: ['kilometros por hora|km por hora|km/h|kmh|quilometres per hora|kilometres per hour|kph', 's', 1 / 3.6], mph: ['millas por hora|milles per hora|miles per hour|mph', 's', 0.44704],
    kn: ['nudos|nusos|knots', 's', 0.514444],
    c: ['grados centigrados|centigrados|celsius|graus centigrads|centigrads|degrees celsius|c', 'T'], f: ['grados fahrenheit|fahrenheit|graus fahrenheit|degrees fahrenheit|f', 'T'], k: ['kelvin', 'T'] };
  var UNIRE = Object.keys(UNI).map(function (k) { return UNI[k][0]; }).sort(function (a, b) { return b.length - a.length; }).join('|');
  function codUni(s) { for (var k in UNI) if (new RegExp('^(?:' + UNI[k][0] + ')$').test(s)) return k; return null; }
  function aKelvin(k, x) { return k === 'c' ? x + 273.15 : k === 'f' ? (x - 32) * 5 / 9 + 273.15 : x; }
  function deKelvin(k, x) { return k === 'c' ? x - 273.15 : k === 'f' ? (x - 273.15) * 9 / 5 + 32 : x; }
  var NOMUNI = { km: 'kilómetros', m: 'metros', cm: 'centímetros', mm: 'milímetros', mi: 'millas', ft: 'pies', in: 'pulgadas', yd: 'yardas', kg: 'kilos', g: 'gramos', lb: 'libras', oz: 'onzas', t: 'toneladas',
    l: 'litros', ml: 'mililitros', gal: 'galones', kmh: 'km/h', mph: 'millas por hora', kn: 'nudos', c: 'grados centígrados', f: 'grados Fahrenheit', k: 'kelvin' };

  /* ---------- luna (cálculo en el aparato, sin internet) ---------- */
  var SINOD = 29.530588853, LUNA_NUEVA = Date.UTC(2000, 0, 6, 18, 14) ;
  function edadLuna(t) { var d = ((t - LUNA_NUEVA) / 864e5) % SINOD; return d < 0 ? d + SINOD : d; }
  function proxima(t, objetivo) { var e = edadLuna(t), falta = objetivo - e; if (falta <= 0.5) falta += SINOD; return new Date(t + falta * 864e5); }

  /* ---------- cuenta atrás ---------- */
  var FIESTAS = [['nochebuena|christmas eve|nit de nadal', 12, 24], ['navidad|navidades|nadal|christmas', 12, 25], ['nochevieja|fin de ano|cap d\'any|cap d any|new year\'?s eve', 12, 31],
    ['ano nuevo|any nou|new year', 1, 1], ['reyes|los reyes|dia de reyes|reis|epiphany', 1, 6], ['san valentin|sant valenti|valentine\'?s(?: day)?', 2, 14],
    ['sant jordi|san jorge', 4, 23], ['san juan|sant joan|nit de sant joan', 6, 24], ['el verano|verano|l\'estiu|estiu|summer', 6, 21], ['halloween|castanyada', 10, 31],
    ['la diada|diada', 9, 11], ['el invierno|invierno|l\'hivern|hivern|winter', 12, 21], ['la primavera|primavera|spring', 3, 20], ['el otono|otono|la tardor|tardor|autumn|fall', 9, 22]];

  /* ---------- festivos: región según la ciudad ---------- */
  var REG = [['andaluc', 'ES-AN'], ['aragon', 'ES-AR'], ['asturias', 'ES-AS'], ['balear', 'ES-IB'], ['canari', 'ES-CN'], ['cantabria', 'ES-CB'], ['castilla y leon', 'ES-CL'], ['castilla-la mancha', 'ES-CM'],
    ['castilla la mancha', 'ES-CM'], ['catalu', 'ES-CT'], ['catalonia', 'ES-CT'], ['extremadura', 'ES-EX'], ['galicia', 'ES-GA'], ['rioja', 'ES-RI'], ['madrid', 'ES-MD'], ['murcia', 'ES-MC'],
    ['navarra', 'ES-NC'], ['pais vasco', 'ES-PV'], ['euskadi', 'ES-PV'], ['basque', 'ES-PV'], ['valencia', 'ES-VC'], ['ceuta', 'ES-CE'], ['melilla', 'ES-ML']];
  function region(g) { if (!g || g.cc !== 'ES') return ''; var r = plano(g.reg); for (var i = 0; i < REG.length; i++) if (r.indexOf(REG[i][0]) >= 0) return REG[i][1]; return ''; }
  function festivosDe(anio, cc) {
    var k = 'mia_fest_' + cc + anio, f = lsGet(k, null);
    if (f && f.t > Date.now() - 30 * 864e5) return Promise.resolve(f.l);
    return traer('https://date.nager.at/api/v3/PublicHolidays/' + anio + '/' + cc, 8000).then(function (l) { lsSet(k, { t: Date.now(), l: l }); return l; });
  }

  /* ---------- idiomas para traducir ---------- */
  var IDI = { ingles: 'en', angles: 'en', english: 'en', frances: 'fr', frances_: 'fr', french: 'fr', aleman: 'de', alemany: 'de', german: 'de', italiano: 'it', italia: 'it', italian: 'it',
    portugues: 'pt', portuguese: 'pt', catalan: 'ca', catala: 'ca', castellano: 'es', espanol: 'es', castella: 'es', spanish: 'es', japones: 'ja', japanese: 'ja', chino: 'zh', xines: 'zh',
    chinese: 'zh', ruso: 'ru', rus: 'ru', russian: 'ru', arabe: 'ar', arab: 'ar', arabic: 'ar', euskera: 'eu', basc: 'eu', gallego: 'gl', galego: 'gl', gallec: 'gl', holandes: 'nl',
    dutch: 'nl', griego: 'el', grec: 'el', greek: 'el', polaco: 'pl', polones: 'pl', polish: 'pl', sueco: 'sv', suec: 'sv', swedish: 'sv', turco: 'tr', turc: 'tr', turkish: 'tr', coreano: 'ko', korean: 'ko' };
  var IDIRE = Object.keys(IDI).map(function (k) { return k.replace('_', ''); }).join('|');

  /* ===================================================================== */
  var LISTA = [
    { id: 'tiempo', icono: '🌦️', nombre: 'El tiempo', que: 'Previsión de hoy y mañana en tu ciudad o en la que digas.', salen: 'El nombre o la posición de la ciudad, a Open-Meteo.', red: true, defecto: true, propio: true },
    { id: 'wikipedia', icono: '📚', nombre: 'Wikipedia', que: '«¿Quién es…?», «¿qué es…?» cuando no hay cerebro grande.', salen: 'El tema que preguntas, a Wikipedia.', red: true, defecto: true, propio: true },
    { id: 'web', icono: '🔎', nombre: 'Buscar en internet', que: '«Busca en internet…», «lee esta página…», y cuando algo no está en Wikipedia.', salen: 'Lo que buscas, a DuckDuckGo, desde el servidor de M.I.A. (tu IP no sale). Para leer una página, su dirección.', red: true, defecto: true, propio: true },
    { id: 'musica', icono: '🎵', nombre: 'Música (YouTube / Spotify)', que: '«Pon Despacito», «ponme algo de Julio Iglesias»: te deja un botón para abrirla.', salen: 'Nada hasta que tocas el botón; entonces, el nombre de la canción, a YouTube o Spotify.', red: true, defecto: true, propio: true },
    { id: 'mapas', icono: '🗺️', nombre: 'Sitios en el mapa', que: '«¿Hay buenos restaurantes en Malgrat?»: te deja un botón a Google Maps.', salen: 'Nada hasta que tocas el botón; entonces, lo que buscas, a Google Maps.', red: true, defecto: true, propio: true },

    { id: 'moneda', icono: '💱', nombre: 'Cambio de moneda', que: '«¿Cuántos dólares son 50 euros?», «¿a cuánto está la libra?» (tipos del Banco Central Europeo).', salen: 'Solo las monedas, a Frankfurter.', red: true, defecto: true,
      mira: function (t) {
        var m = t.match(new RegExp('\\b' + CANT + '?\\s*(' + MONRE + ')\\s+(?:a|en|son en|pasados? a|al cambio en|to|in|into|en|a la|al)\\s+(' + MONRE + ')\\b'));
        if (m && codMon(m[2]) && codMon(m[3]) && codMon(m[2]) !== codMon(m[3])) return { n: cantidad(m[1]), de: codMon(m[2]), a: codMon(m[3]) };
        m = t.match(new RegExp('\\bcuant[oa]s (' + MONRE + ') (?:son|es|serian|me dan por) ' + CANT + '?\\s*(' + MONRE + ')\\b'))
          || t.match(new RegExp('\\bquant(?:e|a)?s? (' + MONRE + ') (?:son|es|fan) ' + CANT + '?\\s*(' + MONRE + ')\\b'))
          || t.match(new RegExp('\\bhow many (' + MONRE + ') (?:is|are|for) ' + CANT + '?\\s*(' + MONRE + ')\\b'));
        if (m && codMon(m[1]) && codMon(m[3])) return { n: cantidad(m[2]), de: codMon(m[3]), a: codMon(m[1]) };
        m = t.match(new RegExp('\\b(?:a cuanto esta|como esta|cambio del?|precio del?|valor del?|a quant esta|com esta|canvi del?|exchange rate (?:of|for)?|how much is (?:the|a|one)?)\\s*(?:el |la |l\')?(' + MONRE + ')(?:\\s+(?:frente al?|respecto al?|contra el|en|a|to|against|al)\\s+(?:el |la )?(' + MONRE + '))?\\b'));
        if (m && codMon(m[1])) { var de = codMon(m[1]), a = m[2] ? codMon(m[2]) : (de === 'EUR' ? 'USD' : 'EUR'); if (de !== a) return { n: 1, de: de, a: a }; }
        return null;
      },
      hace: function (x, c) {
        return traer('https://api.frankfurter.dev/v1/latest?base=' + x.de + '&symbols=' + x.a, 8000).then(function (d) {
          var tasa = d.rates && d.rates[x.a]; if (!tasa) throw new Error('sin');
          var res = x.n * tasa;
          return { r: num(c, x.n) + ' ' + nomMon(c, x.de, x.n) + L(c, ' son unos ', ' són uns ', ' is about ') + num(c, res, res < 10 ? 2 : res < 1000 ? 2 : 0) + ' ' + nomMon(c, x.a, res) +
            L(c, ' (cambio del ', ' (canvi del ', ' (rate of ') + new Date(d.date).toLocaleDateString(LOC(c), { day: 'numeric', month: 'long' }) + ').', e: 'hablando', src: '💱 Frankfurter (BCE)' };
        });
      } },

    { id: 'unidades', icono: '📏', nombre: 'Medidas', que: '«¿Cuántos kilómetros son 10 millas?», «pasa 100 grados Fahrenheit a centígrados».', salen: 'Nada: se calcula en tu aparato.', red: false, defecto: true,
      mira: function (t) {
        var m = t.match(new RegExp('\\b(-?' + CANT + ')\\s*(' + UNIRE + ')\\s+(?:a|en|son en|pasados? a|to|in|into|en)\\s+(' + UNIRE + ')\\b'));
        if (m) { var a = codUni(m[3]), b = codUni(m[4]); if (a && b && a !== b && UNI[a][1] === UNI[b][1]) return { n: m[1].charAt(0) === '-' ? -cantidad(m[2]) : cantidad(m[2]), de: a, a: b }; }
        m = t.match(new RegExp('\\b(?:cuant[oa]s|quant(?:e|a)?s?|how many)\\s+(' + UNIRE + ')\\s+(?:son|es|hay en|fan|hi ha en|are in|is|in)\\s+(-?' + CANT + ')\\s*(' + UNIRE + ')\\b'));
        if (m) { var a2 = codUni(m[4]), b2 = codUni(m[1]); if (a2 && b2 && a2 !== b2 && UNI[a2][1] === UNI[b2][1]) return { n: m[2].charAt(0) === '-' ? -cantidad(m[3]) : cantidad(m[3]), de: a2, a: b2 }; }
        return null;
      },
      hace: function (x, c) {
        var r = UNI[x.de][1] === 'T' ? deKelvin(x.a, aKelvin(x.de, x.n)) : x.n * UNI[x.de][2] / UNI[x.a][2];
        return Promise.resolve({ r: num(c, x.n) + ' ' + NOMUNI[x.de] + L(c, ' son ', ' són ', ' is ') + num(c, r, Math.abs(r) < 1 ? 3 : Math.abs(r) < 100 ? 2 : 1) + ' ' + NOMUNI[x.a] + '.', e: 'hablando', src: '📏 medidas, en tu aparato' });
      } },

    { id: 'horamundo', icono: '🌍', nombre: 'Hora en el mundo', que: '«¿Qué hora es en Tokio?»', salen: 'El nombre de la ciudad, a Open-Meteo.', red: true, defecto: true,
      mira: function (t) {
        var m = t.match(/\b(?:que hora es|que horas son|hora es|hora hay|quina hora es|quina hora fa|what time is it|what's the time|whats the time|time is it)\s+(?:ahora |ara |now )?(?:en|a|in|at)\s+([a-z][a-z' -]{1,40})$/)
          || t.match(/\bhora (?:de|en|a) ([a-z][a-z' -]{1,40})$/);
        return m ? { ciudad: m[1].replace(/\s+(ahora|ara|now)$/, '').trim() } : null;
      },
      hace: function (x, c) {
        return geo(x.ciudad, c).then(function (g) {
          var h = new Date().toLocaleTimeString(LOC(c), { hour: 'numeric', minute: '2-digit', timeZone: g.tz });
          var dia = new Date().toLocaleDateString('en-CA', { timeZone: g.tz }) !== new Date().toLocaleDateString('en-CA') ? L(c, ' (otro día que aquí: ', ' (un altre dia que aquí: ', ' (a different day from here: ') + new Date().toLocaleDateString(LOC(c), { weekday: 'long', timeZone: g.tz }) + ')' : '';
          return { r: L(c, 'En ' + g.n + ' son las ' + h, 'A ' + g.n + ' són les ' + h, 'In ' + g.n + ' it\'s ' + h) + dia + '.', e: 'hablando', src: '🌍 hora en el mundo' };
        });
      } },

    { id: 'sol', icono: '🌅', nombre: 'Sol y luz', que: '«¿A qué hora se pone el sol?», «¿cuántas horas de luz hay hoy?»', salen: 'La posición de tu ciudad, a Open-Meteo.', red: true, defecto: true,
      mira: function (t) {
        if (!/\b(sale el sol|sortira el sol|surt el sol|se pone el sol|es pon el sol|amanece|amaneci|anochece|puesta (?:de|del) sol|salida (?:de|del) sol|horas de luz|hores de llum|sunrise|sunset|daylight|posta de sol|sortida del sol)\b/.test(t)) return null;
        return { ciudad: ciudadDeFrase(t.replace(/\b(sale|se pone|surt|es pon) el sol\b/, '')), man: /\b(manana|dema|tomorrow)\b/.test(t) };
      },
      hace: function (x, c) {
        var pg = x.ciudad ? geo(x.ciudad, c) : miCiudad(c);
        return pg.then(function (g) {
          return traer('https://api.open-meteo.com/v1/forecast?latitude=' + g.lat + '&longitude=' + g.lon + '&daily=sunrise,sunset,daylight_duration&timezone=auto&forecast_days=2', 8000).then(function (d) {
            var i = x.man ? 1 : 0, sr = d.daily.sunrise[i].slice(11, 16), ss = d.daily.sunset[i].slice(11, 16), hl = d.daily.daylight_duration[i] / 3600;
            var hh = Math.floor(hl), mm = Math.round((hl - hh) * 60);
            return { r: L(c, (x.man ? 'Mañana en ' : 'Hoy en ') + g.n + ' sale el sol a las ' + sr + ' y se pone a las ' + ss + ': ' + hh + ' horas y ' + mm + ' minutos de luz.',
              (x.man ? 'Demà a ' : 'Avui a ') + g.n + ' surt el sol a les ' + sr + ' i es pon a les ' + ss + ': ' + hh + ' hores i ' + mm + ' minuts de llum.',
              (x.man ? 'Tomorrow in ' : 'Today in ') + g.n + ' sunrise is at ' + sr + ' and sunset at ' + ss + ': ' + hh + ' hours and ' + mm + ' minutes of daylight.'), e: 'hablando', src: '🌅 Open-Meteo' };
          });
        }, function (e) { if (e.message === 'sin_ciudad') return sinCiudad(c); throw e; });
      } },

    { id: 'luna', icono: '🌙', nombre: 'Luna', que: '«¿En qué fase está la luna?», «¿cuándo es la próxima luna llena?»', salen: 'Nada: se calcula en tu aparato.', red: false, defecto: true,
      mira: function (t) { return /\b(luna|lluna|moon)\b/.test(t) && /\b(fase|llena|nueva|plena|nova|creciente|menguante|creixent|minvant|como esta|com esta|hay|hi ha|full|new|phase|cuando|quan|when|esta noche|aquesta nit|tonight)\b/.test(t) ? { llena: /\b(llena|plena|full)\b/.test(t), nueva: /\b(nueva|nova|new)\b/.test(t) } : null; },
      hace: function (x, c) {
        var t = Date.now(), e = edadLuna(t), ill = Math.round((1 - Math.cos(2 * Math.PI * e / SINOD)) / 2 * 100);
        var fases = [[1.85, 'luna nueva', 'lluna nova', 'a new moon'], [5.54, 'luna creciente (un hilito)', 'lluna creixent (un filet)', 'a waxing crescent'], [9.23, 'cuarto creciente', 'quart creixent', 'the first quarter'],
          [12.92, 'creciente, casi llena', 'creixent, gairebé plena', 'a waxing gibbous moon'], [16.61, 'luna llena', 'lluna plena', 'a full moon'], [20.3, 'menguante, recién pasada la llena', 'minvant, just passada la plena', 'a waning gibbous moon'],
          [23.99, 'cuarto menguante', 'quart minvant', 'the last quarter'], [27.68, 'menguante (un hilito)', 'minvant (un filet)', 'a waning crescent'], [99, 'luna nueva', 'lluna nova', 'a new moon']];
        var f = fases.filter(function (z) { return e < z[0]; })[0], ll = proxima(t, SINOD / 2), nu = proxima(t, 0), r;
        if (x.llena) r = L(c, 'La próxima luna llena es el ', 'La propera lluna plena és el ', 'The next full moon is on ') + fechaTxt(c, ll) + '.';
        else if (x.nueva) r = L(c, 'La próxima luna nueva es el ', 'La propera lluna nova és el ', 'The next new moon is on ') + fechaTxt(c, nu) + '.';
        else r = L(c, 'Ahora hay ' + f[1] + ', iluminada al ' + ill + ' %. La próxima llena, el ', 'Ara hi ha ' + f[2] + ', il·luminada al ' + ill + ' %. La propera plena, el ', 'Right now it\'s ' + f[3] + ', ' + ill + '% lit. Next full moon: ') + fechaTxt(c, ll, false) + '.';
        return Promise.resolve({ r: r, e: 'hablando', src: '🌙 luna, en tu aparato' });
      } },

    { id: 'aire', icono: '🌫️', nombre: 'Aire, polen y sol fuerte', que: '«¿Cómo está la calidad del aire?», «¿hay mucho polen?», «¿índice UV?»', salen: 'La posición de tu ciudad, a Open-Meteo.', red: true, defecto: true,
      mira: function (t) { return /\b(calidad del aire|qualitat de l'?aire|contaminacion|contaminacio|pollution|air quality|polen|pollen|alergia|al·lergia|allergy|indice uv|index uv|uv index|rayos uva|raigs uva|radiacion|crema solar)\b/.test(t) ? { ciudad: ciudadDeFrase(t) } : null; },
      hace: function (x, c) {
        var pg = x.ciudad ? geo(x.ciudad, c) : miCiudad(c);
        return pg.then(function (g) {
          return traer('https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + g.lat + '&longitude=' + g.lon + '&current=european_aqi,uv_index,grass_pollen,birch_pollen,olive_pollen,alder_pollen,mugwort_pollen,ragweed_pollen&timezone=auto', 8000).then(function (d) {
            var k = d.current || {}, aq = k.european_aqi, uv = k.uv_index;
            var nivel = aq == null ? null : aq <= 20 ? L(c, 'buena', 'bona', 'good') : aq <= 40 ? L(c, 'aceptable', 'acceptable', 'fair') : aq <= 60 ? L(c, 'regular', 'moderada', 'moderate') : aq <= 80 ? L(c, 'mala', 'dolenta', 'poor') : L(c, 'muy mala', 'molt dolenta', 'very poor');
            var pol = [['grass_pollen', 'gramíneas', 'gramínies', 'grass'], ['olive_pollen', 'olivo', 'olivera', 'olive'], ['birch_pollen', 'abedul', 'bedoll', 'birch'], ['alder_pollen', 'aliso', 'vern', 'alder'], ['mugwort_pollen', 'artemisa', 'artemísia', 'mugwort'], ['ragweed_pollen', 'ambrosía', 'ambròsia', 'ragweed']]
              .filter(function (p) { return k[p[0]] > 10; }).map(function (p) { return L(c, p[1], p[2], p[3]); });
            var r = L(c, 'En ' + g.n + ': ', 'A ' + g.n + ': ', 'In ' + g.n + ': ') + (nivel ? L(c, 'aire ' + nivel, 'aire ' + nivel, 'air quality ' + nivel) : '') +
              (uv != null ? L(c, ', índice UV ' + Math.round(uv), ', índex UV ' + Math.round(uv), ', UV index ' + Math.round(uv)) + (uv >= 6 ? L(c, ' (ponte crema)', ' (posa\'t crema)', ' (wear sunscreen)') : '') : '') +
              (pol.length ? L(c, ' y polen de ', ' i pol·len de ', ' and pollen from ') + pol.join(', ') : L(c, ' y poco polen', ' i poc pol·len', ' and little pollen')) + '.';
            return { r: r, e: 'hablando', src: '🌫️ Open-Meteo (CAMS)' };
          });
        }, function (e) { if (e.message === 'sin_ciudad') return sinCiudad(c); throw e; });
      } },

    { id: 'festivos', icono: '🎉', nombre: 'Festivos', que: '«¿Cuándo es el próximo festivo?», «¿mañana es festivo?» (los de España y tu comunidad).', salen: 'Tu país y el año, a Nager.Date.', red: true, defecto: true,
      mira: function (t) {
        if (!/\b(festivos?|festius?|dia festiu|fiesta nacional|(?:proximo|siguiente) puente|proper pont|public holidays?|bank holidays?|next holiday)\b/.test(t) || /\b(cuanto falta|quant falta|how long)\b/.test(t)) return null;
        var m = t.match(/\b(hoy|manana|pasado manana|avui|dema|today|tomorrow)\b/);
        return { dia: m ? ({ hoy: 0, avui: 0, today: 0, manana: 1, dema: 1, tomorrow: 1, 'pasado manana': 2 }[m[1]]) : null };
      },
      hace: function (x, c) {
        var hoy = dia0(Date.now());
        return (c.ciudad ? miCiudad(c) : Promise.resolve(null)).catch(function () { return null; }).then(function (g) {
          var cc = (g && g.cc) || 'ES', reg = region(g);
          return Promise.all([festivosDe(hoy.getFullYear(), cc), festivosDe(hoy.getFullYear() + 1, cc).catch(function () { return []; })]).then(function (ls) {
            var l = ls[0].concat(ls[1]).filter(function (f) { return f.global || (reg && (f.counties || []).indexOf(reg) >= 0); });
            var TRAD = [['saint stephen', 'San Esteban', 'Sant Esteve'], ['ano nuevo', 'Año Nuevo', 'Any Nou'], ['reyes', 'Día de Reyes', 'Reis'], ['jueves santo', 'Jueves Santo', 'Dijous Sant'],
              ['viernes santo', 'Viernes Santo', 'Divendres Sant'], ['lunes de pascua', 'Lunes de Pascua', 'Dilluns de Pasqua'], ['trabajo', 'Fiesta del Trabajo', 'Festa del Treball'], ['san juan', 'San Juan', 'Sant Joan'],
              ['asuncion', 'La Asunción', 'L\'Assumpció'], ['cataluna', 'Diada de Cataluña', 'Diada'], ['fiesta nacional', 'Fiesta Nacional de España', 'Festa Nacional d\'Espanya'], ['todos los santos', 'Todos los Santos', 'Tots Sants'],
              ['constitucion', 'Día de la Constitución', 'Dia de la Constitució'], ['inmaculada', 'La Inmaculada', 'La Immaculada'], ['navidad', 'Navidad', 'Nadal']];
            function nombre(f) { if (c.lg === 'en') return f.name; var n = plano(f.localName + ' ' + f.name);
              for (var i = 0; i < TRAD.length; i++) if (n.indexOf(TRAD[i][0]) >= 0) return TRAD[i][c.lg === 'ca' ? 2 : 1];
              return f.localName; }
            if (x.dia !== null) {
              var d = new Date(hoy.getTime() + x.dia * 864e5), iso = d.toLocaleDateString('en-CA'), f = l.filter(function (z) { return z.date === iso; })[0];
              var cuando = [L(c, 'Hoy', 'Avui', 'Today'), L(c, 'Mañana', 'Demà', 'Tomorrow'), L(c, 'Pasado mañana', 'Demà passat', 'The day after tomorrow')][x.dia];
              return { r: f ? cuando + L(c, ' es festivo: ', ' és festiu: ', ' is a holiday: ') + nombre(f) + '.' : cuando + L(c, ' no es festivo', ' no és festiu', ' is not a public holiday') + (reg ? '' : L(c, ' nacional', ' nacional', ' (national)')) + '.', e: f ? 'contenta' : 'hablando', src: '🎉 Nager.Date' };
            }
            var prox = l.filter(function (f) { return new Date(f.date + 'T00:00') >= hoy; }).slice(0, 2);
            if (!prox.length) return { r: L(c, 'No encuentro festivos próximos.', 'No trobo festius propers.', 'I can\'t find upcoming holidays.'), e: 'curiosa' };
            var txt = prox.map(function (f) { var d = new Date(f.date + 'T00:00'), dias = Math.round((d - hoy) / 864e5); return nombre(f) + ', ' + fechaTxt(c, d) + (dias === 0 ? L(c, ' (hoy)', ' (avui)', ' (today)') : dias === 1 ? L(c, ' (mañana)', ' (demà)', ' (tomorrow)') : L(c, ' (en ' + dias + ' días)', ' (d\'aquí a ' + dias + ' dies)', ' (in ' + dias + ' days)')); });
            return { r: L(c, 'El próximo festivo: ', 'El proper festiu: ', 'Next public holiday: ') + txt[0] + (txt[1] ? L(c, '. Y después, ', '. I després, ', '. Then ') + txt[1] : '') + '.' +
              (!reg && cc === 'ES' ? L(c, ' (Solo los nacionales: dime «mi ciudad es…» y sumo los de tu comunidad.)', ' (Només els nacionals: digues «la meva ciutat és…» i hi sumo els de la teva comunitat.)', ' (National ones only: tell me your city to add regional ones.)') : ''), e: 'hablando', src: '🎉 Nager.Date' };
          });
        });
      } },

    { id: 'cuentaatras', icono: '⏳', nombre: 'Cuenta atrás', que: '«¿Cuánto falta para Navidad?», «¿cuántos días quedan para el 15 de marzo?»', salen: 'Nada: se calcula en tu aparato.', red: false, defecto: true,
      mira: function (t) {
        var m = t.match(/\b(?:cuanto (?:falta|queda)|cuantos dias (?:faltan|quedan)|quant (?:falta|queda)|quants dies (?:falten|queden)|how (?:long|many days) (?:until|till|to|is it until))\s+(?:para |pa |per a |per |until |till |to )?(.+)$/);
        if (!m) return null;
        var q = m[1].trim(), f = null;
        FIESTAS.forEach(function (z) { if (!f && new RegExp('^(?:el |la |los |les |the )?(?:' + z[0] + ')\\b').test(q)) f = { mes: z[1], dia: z[2], nom: q }; });
        var d = q.match(new RegExp('\\b(\\d{1,2}) (?:de |d\')?(' + MESRE + ')\\b')) || q.match(new RegExp('\\b(' + MESRE + ') (\\d{1,2})\\b'));
        if (!f && d) { var esN = /^\d/.test(d[1]), mes = MESES[esN ? d[2] : d[1]] || MESES[(esN ? d[2] : d[1]) + '_'], di = parseInt(esN ? d[1] : d[2], 10); if (mes && di >= 1 && di <= 31) f = { mes: mes, dia: di, nom: '' }; }
        return f;
      },
      hace: function (x, c) {
        var hoy = dia0(Date.now()), d = new Date(hoy.getFullYear(), x.mes - 1, x.dia);
        if (d < hoy) d = new Date(hoy.getFullYear() + 1, x.mes - 1, x.dia);
        var n = Math.round((d - hoy) / 864e5), sem = Math.floor(n / 7);
        var r = n === 0 ? L(c, '¡Es hoy!', 'És avui!', 'It\'s today!') : n === 1 ? L(c, '¡Es mañana!', 'És demà!', 'It\'s tomorrow!') :
          L(c, 'Faltan ' + n + ' días', 'Falten ' + n + ' dies', n + ' days to go') + (sem >= 2 ? L(c, ' (unas ' + sem + ' semanas)', ' (unes ' + sem + ' setmanes)', ' (about ' + sem + ' weeks)') : '') + L(c, ': es el ', ': és el ', ': it\'s on ') + fechaTxt(c, d) + '.';
        return Promise.resolve({ r: r, e: n <= 1 ? 'contenta' : 'hablando', src: '⏳ cuenta atrás, en tu aparato' });
      } },

    { id: 'azar', icono: '🎲', nombre: 'Azar', que: '«Cara o cruz», «tira un dado», «un número del 1 al 50».', salen: 'Nada: se hace en tu aparato.', red: false, defecto: true,
      mira: function (t) {
        if (/\b(cara o cruz|cara o creu|tira (?:una )?moneda|lanza una moneda|llanca una moneda|flip a coin|heads or tails)\b/.test(t)) return { tipo: 'moneda' };
        var m = t.match(/\b(?:tira|lanza|llanca|roll)\s+(?:un|una|a|dos|two|2)?\s*(dados?|daus?|dice|die)\b/); if (m) return { tipo: 'dado', n: /\b(dos|two|2)\b/.test(t) ? 2 : 1 };
        m = t.match(/\b(?:numero|nombre|number)(?: al azar| aleatori| random)?\s+(?:del|de l'?|entre|from|between)\s+(-?\d+)\s+(?:al|y|i|a|and|to)\s+(-?\d+)\b/); if (m) return { tipo: 'num', a: parseInt(m[1], 10), b: parseInt(m[2], 10) };
        return null;
      },
      hace: function (x, c) {
        var r;
        if (x.tipo === 'moneda') r = Math.random() < 0.5 ? L(c, '¡Cara!', 'Cara!', 'Heads!') : L(c, '¡Cruz!', 'Creu!', 'Tails!');
        else if (x.tipo === 'dado') { var a = 1 + Math.floor(Math.random() * 6); if (x.n === 2) { var b = 1 + Math.floor(Math.random() * 6); r = a + L(c, ' y ', ' i ', ' and ') + b + L(c, ': suman ', ': sumen ', ': total ') + (a + b) + '.'; } else r = L(c, 'Ha salido un ', 'Ha sortit un ', 'You rolled a ') + a + '.'; }
        else { var lo = Math.min(x.a, x.b), hi = Math.max(x.a, x.b); r = L(c, 'El ', 'El ', 'It\'s ') + (lo + Math.floor(Math.random() * (hi - lo + 1))) + '.'; }
        return Promise.resolve({ r: r, e: 'picara', src: '🎲 azar, en tu aparato' });
      } },

    { id: 'traductor', icono: '🔤', nombre: 'Traductor', que: '«¿Cómo se dice buenos días en japonés?», «traduce gracias al alemán».', salen: 'La frase que quieres traducir, a MyMemory.', red: true, defecto: true,
      mira: function (t, raw) {
        var p = plano(raw).replace(/[¿?¡!]/g, ' '), re = new RegExp('\\b(?:como se dice|como se escribe|como dirias|com es diu|com s\'escriu|how do you say|how do i say|how to say)\\s+[«"\']?(.{1,120}?)[»"\']?\\s+(?:en|in|al|a l\'|a)\\s+(' + IDIRE + ')\\b');
        var m = p.match(re), quiere = null;
        if (!m) { re = new RegExp('\\b(?:traduce(?:me)?|traduccion de|tradueix(?:-me)?|translate)\\s+[«"\']?(.{1,120}?)[»"\']?\\s+(?:al|a l\'|en|a|into|to)\\s+(' + IDIRE + ')\\b'); m = p.match(re); }
        if (!m) return null;
        var frase = original(raw, m[1]);
        quiere = IDI[m[2]] || IDI[m[2] + '_'];
        return quiere ? { frase: frase.trim(), a: quiere } : null;
      },
      hace: function (x, c) {
        if (x.a === c.lg) return Promise.resolve({ r: L(c, 'Eso ya está en el idioma en el que hablamos.', 'Això ja és en l\'idioma en què parlem.', 'That\'s already in our language.'), e: 'picara' });
        return traer('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(x.frase) + '&langpair=' + c.lg + '|' + x.a, 9000).then(function (d) {
          var tr = d && d.responseData && d.responseData.translatedText;
          if (!tr || /MYMEMORY WARNING|QUERY LENGTH/i.test(tr)) throw new Error('sin');
          var idioma = ''; try { idioma = new Intl.DisplayNames([LOC(c)], { type: 'language' }).of(x.a); } catch (e) { idioma = x.a; }
          return { r: L(c, 'En ' + idioma + ', «' + x.frase + '» se dice: ', 'En ' + idioma + ', «' + x.frase + '» es diu: ', 'In ' + idioma + ', «' + x.frase + '» is: ') + tr, e: 'hablando', src: '🔤 MyMemory', lenguaje: x.a };
        });
      } },

    { id: 'paises', icono: '🗺️', nombre: 'Países', que: '«¿Cuál es la capital de Australia?», «¿cuántos habitantes tiene Japón?», «¿qué moneda usan en Suiza?»', salen: 'El nombre del país, a Wikidata (la base de datos de Wikipedia).', red: true, defecto: true,
      mira: function (t, raw) {
        var g = t.match(/\b(?:cuantos habitantes tiene|cuanta gente vive en|quants habitants te|quanta gent viu a|how many people live in|population of)\s+(?:el |la |the )?([a-z][a-z' -]{2,40})$/), q = 'gente', nombre;
        if (g) nombre = g[1];
        else {
          var m = t.match(/\b(capital|habitantes|poblacion|moneda|idiomas?|lenguas?|prefijo|habitants|poblacio|llengues?|currency|population|languages?|dialling code|calling code|capital city)\b.*?\b(?:de|del|d'|en|a|of|in)\s+([a-z][a-z' -]{2,40})$/);
          if (!m || /\b(mi|mis|tu|la empresa|l'empresa|riesgo|risc)\b/.test(m[2])) return null;
          q = /capital/.test(m[1]) ? 'capital' : /habit|pobla|popul/.test(m[1]) ? 'gente' : /moneda|currency/.test(m[1]) ? 'moneda' : /prefijo|code/.test(m[1]) ? 'prefijo' : 'idioma';
          nombre = m[2];
        }
        nombre = nombre.replace(/^(el|la|los|las|les|the)\s+/, '').trim();
        return { pais: original(raw, nombre), q: q };
      },
      hace: function (x, c) {
        var A = 'https://www.wikidata.org/w/api.php?format=json&origin=*&', lg = c.lg;
        function vigentes(l) {   // valores actuales: el «preferido», o los que no tienen fecha de fin
          l = (l || []).filter(function (z) { return z.mainsnak && z.mainsnak.datavalue && z.rank !== 'deprecated'; });
          var pr = l.filter(function (z) { return z.rank === 'preferred'; });
          return pr.length ? pr : l.filter(function (z) { return !(z.qualifiers && z.qualifiers.P582); });
        }
        return traer(A + 'action=wbsearchentities&type=item&limit=6&language=' + lg + '&uselang=' + lg + '&search=' + encodeURIComponent(x.pais), 8000).then(function (s) {
          var ids = (s.search || []).map(function (z) { return z.id; });
          if (!ids.length) throw new Error('sin');
          return traer(A + 'action=wbgetentities&props=claims|labels&languages=' + lg + '|es|en&ids=' + ids.join('|'), 8000).then(function (e) {
            var p = ids.map(function (id) { return e.entities[id]; }).filter(function (en) {
              var c31 = ((en && en.claims && en.claims.P31) || []).map(function (z) { return z.mainsnak.datavalue && z.mainsnak.datavalue.value.id; });
              return c31.indexOf('Q6256') >= 0 || c31.indexOf('Q3624078') >= 0 || c31.indexOf('Q7275') >= 0;
            })[0];
            if (!p) throw new Error('sin');
            var cl = p.claims, et = function (en) { var l = en && en.labels || {}; return (l[lg] || l.es || l.en || {}).value || ''; };
            var cap = vigentes(cl.P36).map(function (z) { return z.mainsnak.datavalue.value.id; }).slice(0, 2);
            var mon = vigentes(cl.P38).map(function (z) { return z.mainsnak.datavalue.value.id; }).slice(0, 2);
            var idi = vigentes(cl.P37).map(function (z) { return z.mainsnak.datavalue.value.id; }).slice(0, 4);
            var pob = vigentes(cl.P1082).map(function (z) { return parseFloat(z.mainsnak.datavalue.value.amount); }).pop();
            var pre = vigentes(cl.P474).map(function (z) { return z.mainsnak.datavalue.value; })[0];
            var nom = et(p), falta = x.q === 'capital' ? cap : x.q === 'moneda' ? mon : x.q === 'idioma' ? idi : [];
            var pl = falta.length ? traer(A + 'action=wbgetentities&props=labels&languages=' + lg + '|es|en&ids=' + falta.join('|'), 8000) : Promise.resolve({ entities: {} });
            return pl.then(function (e2) {
              var nombres = falta.map(function (id) { return et(e2.entities[id]); }).filter(Boolean), y = L(c, ' y ', ' i ', ' and '), r;
              if (x.q === 'capital') r = nombres.length ? L(c, 'La capital de ' + nom + ' es ', 'La capital de ' + nom + ' és ', 'The capital of ' + nom + ' is ') + nombres.join(y) + '.' : null;
              else if (x.q === 'gente') r = pob ? nom + L(c, ' tiene unos ', ' té uns ', ' has about ') + (pob >= 1e6 ? num(c, pob / 1e6, pob < 1e7 ? 1 : 0) + L(c, ' millones de habitantes.', ' milions d\'habitants.', ' million people.') : num(c, Math.round(pob / 1000) * 1000, 0) + L(c, ' habitantes.', ' habitants.', ' people.')) : null;
              else if (x.q === 'moneda') r = nombres.length ? L(c, 'En ' + nom + ' usan ', 'A ' + nom + ' fan servir ', 'In ' + nom + ' they use ') + L(c, 'el ', 'el ', 'the ') + nombres.join(y) + '.' : null;
              else if (x.q === 'prefijo') r = pre ? L(c, 'El prefijo de ' + nom + ' es ', 'El prefix de ' + nom + ' és ', 'The calling code for ' + nom + ' is ') + pre + '.' : null;
              else r = nombres.length ? L(c, 'En ' + nom + ' se habla ', 'A ' + nom + ' es parla ', 'In ' + nom + ' people speak ') + nombres.join(', ') + '.' : null;
              if (!r) throw new Error('sin');
              return { r: r, e: 'hablando', src: '🗺️ Wikidata' };
            });
          });
        });
      } },

    { id: 'efemerides', icono: '📅', nombre: 'Un día como hoy', que: '«¿Qué pasó un día como hoy?»', salen: 'Solo la fecha de hoy, a Wikipedia.', red: true, defecto: true,
      mira: function (t) { return /\b(un dia como hoy|tal dia como hoy|que paso (?:un dia como )?hoy|efemerides?|hoy en la historia|un dia com avui|tal dia com avui|efemèrides|on this day|today in history)\b/.test(t) ? {} : null; },
      hace: function (x, c) {
        var d = new Date(), mm = ('0' + (d.getMonth() + 1)).slice(-2), dd = ('0' + d.getDate()).slice(-2), wl = c.lg === 'en' ? 'en' : 'es';
        return traer('https://' + wl + '.wikipedia.org/api/rest_v1/feed/onthisday/selected/' + mm + '/' + dd, 9000).then(function (j) {
          var ev = (j.selected || []).filter(function (e) { return e.text && e.text.length < 220; });
          if (!ev.length) throw new Error('sin');
          var a = ev.sort(function () { return Math.random() - 0.5; }).slice(0, 2).sort(function (x1, x2) { return x1.year - x2.year; });
          return { r: L(c, 'Un día como hoy: ', 'Un dia com avui: ', 'On this day: ') + a.map(function (e) { return L(c, 'en ', 'el ', 'in ') + e.year + ', ' + e.text.replace(/\s*\([^)]*\)/g, '').replace(/\.$/, ''); }).join('. ' + L(c, 'Y ', 'I ', 'And ')) + '.', e: 'curiosa', src: '📅 Wikipedia' };
        });
      } },

    { id: 'noticias', icono: '📰', nombre: 'Noticias', que: '«¿Qué noticias hay?», «titulares de hoy». Titulares de RTVE, El País, 3Cat, VilaWeb, BBC o The Guardian.', salen: 'Nada tuyo: el servidor de M.I.A. lee las portadas públicas.', red: true, defecto: true,
      mira: function (t) { return /\b(noticias|titulares|ultima hora|que ha pasado hoy|que se cuenta hoy|actualidad|noticies|titulars|darrera hora|news|headlines)\b/.test(t) && !/\b(no quiero|no vull|don'?t want)\b/.test(t) ? {} : null; },
      hace: function (x, c) {
        return traer('/api/noticias?lg=' + c.lg, 12000, { credentials: 'same-origin' }).then(function (d) {
          var it = (d.items || []).slice(0, 3);
          if (!it.length) throw new Error('sin');
          return { r: L(c, 'Titulares de ahora. ', 'Titulars d\'ara. ', 'Top headlines. ') + it.map(function (z) { return z.t.replace(/[.\s]+$/, '') + ' (' + z.m + ')'; }).join('. ') + '.', e: 'hablando', src: '📰 ' + it.map(function (z) { return z.m; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', ') };
        });
      } },

    /* v153: conectores nuevos (herramientas públicas, ronda 2) */
    { id: 'edad', icono: '🎂', nombre: 'Edades', que: '«¿Cuántos años tengo si nací en 1991?», «¿en qué año nació alguien de 40 años?»', salen: 'Nada: se calcula en tu aparato.', red: false, defecto: true,
      mira: function (t) {
        var m = t.match(/\bnac(?:i|io|iste|imos|ieron|ido)\s+(?:el\s+(\d{1,2})\s+de\s+(\w+)\s+de(?:l)?\s+|en(?:\s+el)?(?:\s+ano)?\s+)(\d{4})\b/);
        if (m && /\bcuantos anos\b|\bque edad\b/.test(t)) {
          var y = parseInt(m[3], 10), mes = m[2] ? MESES[m[2]] : 0, d = m[1] ? parseInt(m[1], 10) : 0, otros = (t.match(/\b\d{4}\b/g) || []).map(Number).filter(function (z) { return z !== y; }), en = /\b(cumplo|cumplire|cumplira|cumple|tendre|tendra)\b/.test(t) && otros.length ? [0, otros[0]] : null;
          if (y < 1880 || y > new Date().getFullYear()) return null;
          return { tipo: 'edad', y: y, mes: mes || 0, d: mes ? d : 0, en: en && parseInt(en[1], 10) !== y ? parseInt(en[1], 10) : 0 };
        }
        m = t.match(/\b(?:en )?que ano (?:naci|nacio|naciste|nacimos)\b.*?\b(?:tengo|tiene|tienes|tenemos|cumplo|cumple|cumples)\s+(\d{1,3})\s+anos\b/) || t.match(/\b(?:si )?(?:tengo|tiene|tienes)\s+(\d{1,3})\s+anos,?\s+(?:en )?que ano (?:naci|nacio|naciste)\b/);
        if (m && parseInt(m[1], 10) < 125) return { tipo: 'ano', n: parseInt(m[1], 10) };
        return null;
      },
      hace: function (x, c) {
        var h = new Date(), Y = h.getFullYear();
        if (x.tipo === 'ano') return Promise.resolve({ r: 'Si tienes ' + x.n + ' años, naciste en ' + (Y - x.n) + ' o, si aún no has cumplido este año, en ' + (Y - x.n - 1) + '.', e: 'hablando', src: '🎂 edades, en tu aparato' });
        if (x.en) return Promise.resolve({ r: 'En ' + x.en + ' cumplirás ' + (x.en - x.y) + ' años.', e: 'hablando', src: '🎂 edades, en tu aparato' });
        var n = Y - x.y, r;
        if (x.mes) { var ya = h.getMonth() + 1 > x.mes || (h.getMonth() + 1 === x.mes && h.getDate() >= x.d); if (!ya) n--;
          r = 'Tienes ' + n + ' años' + (h.getMonth() + 1 === x.mes && h.getDate() === x.d ? '. ¡Y hoy es tu cumpleaños! 🎂' : '.'); }
        else r = 'Este año cumples ' + n + ': si ya ha sido tu cumpleaños, tienes ' + n + ' años; si no, ' + (n - 1) + '.';
        return Promise.resolve({ r: r, e: 'hablando', src: '🎂 edades, en tu aparato' });
      } },
    { id: 'romanos', icono: '🏛️', nombre: 'Números romanos', que: '«¿Cómo se escribe 1991 en números romanos?», «¿qué número es MCMXCI?»', salen: 'Nada: se calcula en tu aparato.', red: false, defecto: true,
      mira: function (t) {
        var m = t.match(/\b(\d{1,4})\b.*\b(?:en )?(?:numeros? )?romanos?\b/);
        if (m && /romano/.test(t) && +m[1] > 0 && +m[1] < 4000) return { a: 'r', n: +m[1] };
        m = t.match(/\b(?:que numero es|cuanto es|que significa|como se lee|traduce)\s+(?:el\s+)?([mdclxvi]{2,15})\b(?:\s+en (?:numeros? )?(?:romanos?|arabes?|normales?))?\s*$/) || t.match(/\b([mdclxvi]{2,15}) en numeros? (?:arabes|normales)\b/);
        if (m && aArabe(m[1])) return { a: 'n', s: m[1].toUpperCase(), n: aArabe(m[1]) };
        return null;
      },
      hace: function (x) {
        return Promise.resolve({ r: x.a === 'r' ? x.n + ' en números romanos es ' + aRomano(x.n) + '.' : x.s + ' es el ' + x.n + '.', e: 'hablando', src: '🏛️ números romanos, en tu aparato' });
      } },
    { id: 'diccionario', icono: '📖', nombre: 'Diccionario', que: '«¿Qué significa efímero?», «sinónimos de feliz», «lo contrario de alegre», «¿es lo mismo feliz que contento?», «diferencia entre oír y escuchar», «¿vaca se escribe con b o con v?», «un ejemplo con efímero».', salen: 'Nada: 32.000 palabras del Wikcionario viven en tu aparato. Solo si una palabra no está y no vas en 🔒, se busca en el Wikcionario.', red: false, defecto: true,
      mira: function (t, raw) {
        var W = '([a-zñ]{2,24})', m, PAL = '(?:(?:la |esta )?palabra )?', q = null, x = {};
        var reciente = DIC_ULT && Date.now() - DIC_ULT.ts < 120000;
        if (reciente && (m = t.match(/^(?:y |vale y |pues )?(?:sus |los |algun |unos )?(sinonimos?|antonimos?|lo contrario|otro significado|otra acepcion|que mas significa|significa algo mas|un ejemplo|una frase|ponme un ejemplo|dime un ejemplo|y en una frase)\??$/))) {
          q = /sinon/.test(m[1]) ? 'sin' : /anton|contrario/.test(m[1]) ? 'ant' : /ejemplo|frase/.test(m[1]) ? 'ej' : 'def2'; x = { w: DIC_ULT.w, q: q };
        }
        else if ((m = t.match(new RegExp('^(?:y |pues |oye )?(?:que (?:significa|quiere decir|singnifica)|cual es el significado de|significado de|definicion de|define|como se define|busca(?:me)? en el diccionario|que es eso de)\\s+' + PAL + W + '(?: en el diccionario)?$'))) || (m = t.match(new RegExp('^' + PAL + W + ' que (?:significa|quiere decir)$'))) || (m = t.match(new RegExp('^existe (?:la palabra )?' + W + '$')))) x = { w: m[1], q: /^existe/.test(t) ? 'existe' : 'def' };
        else if ((m = t.match(new RegExp('^(?:(?:dime|dame|me dices|sabes|busca(?:me)?)\\s+)?(?:un |algun |unos |algunos |otro |otra |una )?(sinonimos?|antonimos?|lo contrario|otra palabra|palabras? parecidas?|otra forma de decir)\\s+(?:de|para|a)\\s+' + W + '$'))) || (m = t.match(new RegExp('^como se dice ' + W + ' de otra (?:forma|manera)()$')))) x = m[2] !== undefined && m[2] !== '' ? { w: m[2], q: /anton|contrario/.test(m[1]) ? 'ant' : 'sin' } : { w: m[1], q: 'sin' };
        else if ((m = t.match(new RegExp('^(?:es lo mismo|significa lo mismo|son sinonimos?|es sinonimo)\\s+' + W + '\\s+(?:que|y|de)\\s+' + W + '$'))) || (m = t.match(new RegExp('^' + W + ' y ' + W + ' (?:son sinonimos|significan lo mismo|son lo mismo)$'))) || (m = t.match(new RegExp('^' + W + ' es sinonimo de ' + W + '$')))) x = { w: m[1], w2: m[2], q: 'igual' };
        else if ((m = t.match(new RegExp('^(?:que |cual es la )?diferencia (?:hay )?entre ' + W + ' y ' + W + '$')))) x = { w: m[1], w2: m[2], q: 'dif' };
        else if ((m = t.match(new RegExp('^(?:(?:ponme|dime|dame|haz(?:me)?|me dices) )?(?:un ejemplo|una frase) (?:con|de|usando) ' + PAL + W + '$')))) x = { w: m[1], q: 'ej' };
        else if ((m = t.match(new RegExp('^(?:como se escribe )?' + W + ' (?:se escribe )?(?:con|lleva) (b|v|h|g|j|y|ll|s|c|z|x) o (?:con |sin )?(b|v|h|g|j|y|ll|s|c|z|x)?$'))) || (m = t.match(new RegExp('^(?:como se escribe )?' + W + ' (?:se escribe )?(?:con|lleva) (h) o sin h$'))) || (m = t.match(new RegExp('^como se escribe ' + W + '$')))) x = { w: m[1], q: 'escribe', l1: m[2] || '', l2: m[3] || (m[2] === 'h' ? '-' : '') };
        else return null;
        if (!x.w || DIC_NO.test(x.w) || (x.w2 && DIC_NO.test(x.w2))) return null;
        x.w = original(raw, x.w).toLowerCase(); if (x.w2) x.w2 = original(raw, x.w2).toLowerCase();
        return x;
      },
      hace: function (x, c) {
        var S = '📖 Wikcionario, en tu aparato';
        function r(txt, e) { return { r: txt, e: e || 'hablando', src: S }; }
        function d1(v) { return v[0][0]; }
        return dicCarga().then(function (D) {
          var a = dicBusca(D, x.w), b = x.w2 ? dicBusca(D, x.w2) : null;
          if (!a && !b && x.q !== 'escribe') return dicWeb(x, c);   // no está: el Wikcionario de internet (si se puede)
          if (a) DIC_ULT = { w: a.w, ts: Date.now() };
          var W = a ? a.w : x.w, F = a && a.forma ? '«' + cap(x.w) + '» es una forma de «' + a.w + '». ' : '';
          if (x.q === 'def') return r(F + '«' + cap(W) + '»: ' + d1(a.v) + (a.v[0][1] ? ' También: ' + a.v[0][1].charAt(0).toLowerCase() + a.v[0][1].slice(1) : ''));
          if (x.q === 'def2') return r(a.v[0][1] ? 'Otro significado de «' + W + '»: ' + a.v[0][1] : 'De «' + W + '» solo tengo ese significado.');
          if (x.q === 'existe') return r(a ? 'Sí, «' + W + '» existe: ' + d1(a.v).charAt(0).toLowerCase() + d1(a.v).slice(1) : 'No la tengo en mi diccionario.', a ? 'hablando' : 'curiosa');
          if (x.q === 'sin' || x.q === 'ant') {
            var L = (a.v[x.q === 'sin' ? 1 : 2] || []).slice(0, 5);
            return r(L.length ? (x.q === 'ant' ? 'Lo contrario de «' + W + '»: ' : 'Otras formas de decir «' + W + '»: ') + L.join(', ') + '.' : 'No tengo ' + (x.q === 'ant' ? 'contrarios' : 'sinónimos') + ' de «' + W + '» a mano.', L.length ? 'hablando' : 'curiosa');
          }
          if (x.q === 'ej') return r(a.v[3] ? 'Un ejemplo con «' + W + '»: «' + a.v[3].replace(/\.$/, '') + '».' : 'No tengo un ejemplo de «' + W + '», pero significa: ' + d1(a.v).charAt(0).toLowerCase() + d1(a.v).slice(1));
          if (x.q === 'igual' || x.q === 'dif') {
            if (!a || !b) return r('Me falta «' + (a ? x.w2 : x.w) + '» en el diccionario.', 'curiosa');
            var sa = (a.v[1] || []).map(plano), sb = (b.v[1] || []).map(plano), sin = sa.indexOf(plano(b.w)) >= 0 || sb.indexOf(plano(a.w)) >= 0;
            var dos = '«' + cap(a.w) + '»: ' + d1(a.v) + ' «' + cap(b.w) + '»: ' + d1(b.v);
            if (x.q === 'igual') return r(sin ? 'Casi: «' + a.w + '» y «' + b.w + '» son sinónimos. ' + dos : 'No del todo. ' + dos);
            return r((sin ? 'Se parecen mucho, son sinónimos. ' : '') + dos);
          }
          if (x.q === 'escribe') {   // ¿con b o con v?, ¿con h o sin h?: se prueban las dos formas
            var p = plano(x.w), alt = [];
            function cambia(l1, l2) { var i = p.indexOf(l1); while (i >= 0) { alt.push(p.slice(0, i) + l2 + p.slice(i + l1.length)); i = p.indexOf(l1, i + 1); } }
            var PAR = x.l1 ? [[x.l1, x.l2 === '-' ? '' : x.l2]] : [['b', 'v'], ['v', 'b'], ['y', 'll'], ['ll', 'y'], ['g', 'j'], ['j', 'g']];
            PAR.forEach(function (q) { if (q[0] === 'h' && q[1] === '') { if (p.charAt(0) === 'h') alt.push(p.slice(1)); else alt.push('h' + p); } else { cambia(q[0], q[1]); cambia(q[1], q[0]); } });
            var hay = [p].concat(alt).filter(function (z, i, l) { return l.indexOf(z) === i; }).map(function (z) { return dicBusca(D, z); }).filter(Boolean)
              .filter(function (z, i, l) { return l.map(function (y) { return y.w; }).indexOf(z.w) === i; });
            if (!hay.length) return r('No encuentro ni «' + x.w + '» ni sus parecidas en mi diccionario.', 'curiosa');
            if (hay.length === 1) return r('Se escribe «' + hay[0].w + '»: ' + d1(hay[0].v).charAt(0).toLowerCase() + d1(hay[0].v).slice(1));
            return r('Existen las dos: ' + hay.slice(0, 2).map(function (z) { return '«' + z.w + '» (' + d1(z.v).replace(/\.$/, '').slice(0, 70) + ')'; }).join(' y ') + '.');
          }
          return dicWeb(x, c);
        }, function () { return dicWeb(x, c); });
      } },
    { id: 'calendario', icono: '📆', nombre: 'Google Calendar', que: '«¿Qué tengo hoy?», «¿tengo algo mañana?», «mi agenda de esta semana». Solo lee, nunca cambia nada.', salen: 'Nada: tu aparato lee tu calendario directamente de Google con tu permiso (dura 1 hora y se renueva con un toque).', red: true, defecto: false, google: 'https://www.googleapis.com/auth/calendar.events.readonly',
      mira: function (t) {
        if (!/\b(que tengo|tengo algo|tengo alguna (?:cita|reunion)|mi agenda|mis citas|mis reuniones|mi calendario|proxima cita|siguiente cita|que tinc|tinc alguna cosa|la meva agenda|el meu calendari|my agenda|my calendar|what do i have|do i have anything|my meetings|next meeting)\b/.test(t)) return null;
        var d = /\b(manana|dema|tomorrow)\b/.test(t) ? 1 : /\b(semana|setmana|week)\b/.test(t) ? 7 : /\b(proxima|siguiente|next)\b/.test(t) ? -1 : 0;
        return { d: d };
      },
      hace: function (x, c) {
        var scope = this.google, tok = window.ACCESO && ACCESO.pase(scope);
        if (!tok) {
          if (window.ACCESO) boton('📆 Dar permiso para ver mi calendario', function () { ACCESO.pedirPase(scope, c.email).then(function () { c.repetir && c.repetir(); }, function (e) { c.decir && c.decir(e.message); }); });
          return Promise.resolve({ r: L(c, 'Para mirar tu calendario necesito tu permiso: toca el botón que te he puesto abajo.', 'Per mirar el teu calendari necessito el teu permís: toca el botó que t\'he posat a baix.', 'I need your permission to look at your calendar: tap the button below.'), e: 'curiosa' });
        }
        var ini = dia0(Date.now()), fin;
        if (x.d === 1) { ini = new Date(ini.getTime() + 864e5); fin = new Date(ini.getTime() + 864e5); } else if (x.d === 7) fin = new Date(ini.getTime() + 7 * 864e5); else if (x.d === -1) { ini = new Date(); fin = new Date(ini.getTime() + 60 * 864e5); } else fin = new Date(ini.getTime() + 864e5);
        var u = 'https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&maxResults=' + (x.d === -1 ? 1 : 10) + '&timeMin=' + encodeURIComponent((x.d === 0 ? ini : ini).toISOString()) + '&timeMax=' + encodeURIComponent(fin.toISOString());
        return traer(u, 9000, { headers: { Authorization: 'Bearer ' + tok } }).then(function (d) {
          var ev = (d.items || []).filter(function (e) { return e.status !== 'cancelled'; });
          var cuando = x.d === 1 ? L(c, 'mañana', 'demà', 'tomorrow') : x.d === 7 ? L(c, 'esta semana', 'aquesta setmana', 'this week') : L(c, 'hoy', 'avui', 'today');
          if (!ev.length) return { r: x.d === -1 ? L(c, 'No tienes nada en los próximos dos meses.', 'No tens res els dos mesos vinents.', 'Nothing in the next two months.') : L(c, 'No tienes nada ' + cuando + '. ¡Libre!', 'No tens res ' + cuando + '. Lliure!', 'Nothing ' + cuando + '. You\'re free!'), e: 'contenta', src: '📆 Google Calendar' };
          var txt = ev.slice(0, 6).map(function (e) {
            var s = e.start.dateTime ? new Date(e.start.dateTime) : null, dd = e.start.date ? new Date(e.start.date + 'T00:00') : s;
            return (x.d === 7 || x.d === -1 ? dd.toLocaleDateString(LOC(c), { weekday: 'long', day: 'numeric' }) + ' ' : '') + (s ? L(c, 'a las ', 'a les ', 'at ') + s.toLocaleTimeString(LOC(c), { hour: 'numeric', minute: '2-digit' }) + ', ' : L(c, 'todo el día, ', 'tot el dia, ', 'all day, ')) + (e.summary || L(c, 'sin título', 'sense títol', 'untitled'));
          });
          return { r: (x.d === -1 ? L(c, 'Lo próximo: ', 'El següent: ', 'Next up: ') : L(c, cap(cuando) + ' tienes ' + ev.length + ': ', cap(cuando) + ' tens ' + ev.length + ': ', cap(cuando) + ' you have ' + ev.length + ': ')) + txt.join('; ') + (ev.length > 6 ? '…' : '') + '.', e: 'hablando', src: '📆 Google Calendar' };
        }, function (e) {
          if (e.http === 401 || e.http === 403) { ACCESO.quitarPase(scope); return Promise.resolve({ r: L(c, 'El permiso del calendario ha caducado. Pregúntamelo otra vez y toca el botón.', 'El permís del calendari ha caducat. Torna-m\'ho a preguntar i toca el botó.', 'Calendar permission expired. Ask again and tap the button.'), e: 'curiosa' }); }
          throw e;
        });
      } }
  ];
  var INFO = {}; LISTA.forEach(function (k) { INFO[k.id] = k; });

  /* ---------- interruptores ---------- */
  function ajustes() { return (window.MEM && MEM.get('conectores', null)) || {}; }
  function activo(id) { var a = ajustes(), k = INFO[id]; if (!k) return false; return id in a ? !!a[id] : !!k.defecto; }
  function poner(id, si) { var a = Object.assign({}, ajustes()); a[id] = !!si; if (window.MEM) MEM.set('conectores', a); if (!si && INFO[id] && INFO[id].google && window.ACCESO) ACCESO.quitarPase(INFO[id].google); }

  // ¿algún conector sabe contestar esto? → Promise<{r, e, src}> o null
  function buscar(raw, ctx) {
    var t = plano(raw).replace(/[¿?¡!.,;:"«»()]/g, ' ').replace(/\s+/g, ' ').trim();
    t = t.replace(/^(?:(?:oye|mia|eh|hey|ei|escolta|dime|digues|por favor|porfa|please|a ver|vale|bueno)\s+)+/, '');
    if (!t) return null;
    for (var i = 0; i < LISTA.length; i++) {
      var k = LISTA[i];
      if (k.propio || !activo(k.id) || (k.red && ctx.privado)) continue;
      var x = null; try { x = k.mira(t, raw, ctx); } catch (e) { x = null; }
      if (!x) continue;
      return (function (k, x) {
        return Promise.resolve().then(function () { return k.hace(x, ctx); }).catch(function () {
          return { r: L(ctx, 'Ahora no he podido mirarlo (' + k.nombre + ' no contesta). Pruébalo en un rato.', 'Ara no ho he pogut mirar (' + k.nombre + ' no contesta). Prova-ho d\'aquí a una estona.', 'I couldn\'t check that right now (' + k.nombre + ' isn\'t answering). Try again later.'), e: 'curiosa', src: k.icono + ' ' + k.nombre };
        });
      })(k, x);
    }
    return null;
  }

  function diccionario(raw, ctx) {   // v154: el diccionario va antes que la charla («¿es lo mismo feliz que contento?» no es «te repites»)
    var k = INFO.diccionario; if (!k || !activo('diccionario')) return null;
    var t = plano(raw).replace(/[¿?¡!.,;:"«»()]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(?:(?:oye|mia|eh|hey|por favor|porfa|a ver|vale|bueno)\s+)+/, '');
    var x = null; try { x = k.mira(t, raw, ctx); } catch (e) { x = null; }
    return x ? Promise.resolve().then(function () { return k.hace(x, ctx); }) : null;
  }
  return { LISTA: LISTA, INFO: INFO, activo: activo, poner: poner, buscar: buscar, diccionario: diccionario, _plano: plano };
})();
