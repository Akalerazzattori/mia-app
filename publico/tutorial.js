/* v137 (frases de v139): mini tutorial de bienvenida con Maui.
   La primera vez que alguien abre M.I.A. (y cuando ya no hay ninguna tarjeta delante), un Maui pequeñito va saltando
   al lado de cada cosa de la pantalla y la explica en una frase, mientras esa cosa se ilumina y el resto se oscurece.
   Se pasa tocando en cualquier sitio o con «Siguiente», y se puede saltar. Se vuelve a ver desde Ajustes ▸ Ayuda
   (enlace «./#tutorial») o pidiéndoselo a Mía («enséñame cómo funciona la app»).
   Los pasos buscan cada cosa por su id, con alternativas: si una cosa no está o no se ve (porque el encabezado cambie),
   ese paso se salta solo. Imagen: maui/guia.webp (4 poses: quieto, brazo derecho, brazo izquierdo, brazos arriba).
   API: TUTO.empezar()  TUTO.activo()                                                                                   */
(function () {
  'use strict';
  var CLAVE = 'mia_tuto_visto';
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function LG() { var l = document.getElementById('lang'); return ((l && l.value) || 'es').slice(0, 2); }
  function T(o) { var l = LG(); return (l === 'ca' && o.ca) || (l === 'en' && o.en) || o.es; }

  // Cada paso: dónde (ids por orden de preferencia; vacío = en el centro), pose de Maui y lo que dice.
  var PASOS = [   // habla Mía; Maui es el robot con el que enseña la app (decisión de Marc, 15/12/2026). v145: más corto
    { sel: [], pose: 1, es: '¡Hola! Soy Mía, tu IA.', ca: 'Hola! Soc la Mia, la teva IA.', en: 'Hi! I\'m Mía, your AI.' },   // v151: decisión de Marc: sola en su globo y sin 👋
    { sel: [], pose: 1, es: 'Este robot es Maui. Con él te enseño cómo va todo en un momento.', ca: 'Aquest robot és en Maui. Amb ell t\'ensenyo com funciona tot en un moment.', en: 'This robot is Maui. With him I\'ll show you around, it\'s quick.' },
    { sel: ['#habla'], junto: ['#masb'], es: 'Toca el micrófono y háblame, o escríbeme con el teclado.', ca: 'Toca el micròfon i parla\'m, o escriu-me amb el teclat.', en: 'Tap the microphone and talk to me, or type to me with the keyboard.' },
    { sel: ['#privb'], es: 'Con el candado entro en modo privado: te contesto solo desde tu móvil.', ca: 'Amb el cadenat entro en mode privat: et contesto només des del mòbil.', en: 'The padlock puts me in private mode: I answer only from your phone.' },
    { sel: ['#ene', '#rayo', '#energia'], es: 'Esta es la barra de energía de mi cerebro. Cuando se agote, iré en modo Pony.', ca: 'Aquesta és la barra d\'energia del meu cervell. Quan s\'esgoti, aniré en mode Pony.', en: 'This is my brain\'s energy bar. When it runs out, I switch to Pony mode.' },
    { sel: ['#aj', '#ajustes'], es: 'Aquí cambias mi voz, mi aspecto, tu cuenta, tu privacidad…', ca: 'Aquí canvies la meva veu, el meu aspecte, el teu compte, la privacitat…', en: 'Here you change my voice, my look, your account, your privacy…' },
    { sel: ['#maui', '#face'], pose: 3, es: 'Y aquí estoy yo. Dime cómo puedo ayudarte.', ca: 'I aquí soc jo. Digues-me com et puc ajudar.', en: 'And here I am. Tell me how I can help you.',
      oferta: 'Y aquí estoy yo. ¿Te hago 4 preguntas rápidas para conocerte un poco?' }
  ];

  var CSS = '' +
    '#tuto{position:fixed;inset:0;z-index:80;-webkit-tap-highlight-color:transparent;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
    '#tuto .luz{position:fixed;border-radius:18px;box-shadow:0 0 0 200vmax rgba(4,3,7,.76);pointer-events:none;transition:left .45s cubic-bezier(.3,1.2,.5,1),top .45s cubic-bezier(.3,1.2,.5,1),width .45s,height .45s,border-radius .45s,opacity .3s}' +
    '#tuto .luz::after{content:"";position:absolute;inset:-3px;border-radius:inherit;border:2.5px solid var(--c,#5eebff);box-shadow:0 0 18px rgba(94,235,255,.75),inset 0 0 14px rgba(94,235,255,.35);animation:tutoLate 1.6s ease-in-out infinite}' +
    '#tuto .luz.nada{width:0!important;height:0!important;left:50%!important;top:40%!important;box-shadow:0 0 0 200vmax rgba(4,3,7,.9)}#tuto .luz.nada::after{display:none}' +
    '#tuto button{outline:none}#tuto button:focus-visible{box-shadow:0 0 0 3px rgba(94,235,255,.45)}' +
    '#tuto .maui{position:fixed;width:86px;height:76px;pointer-events:none;transition:left .5s cubic-bezier(.4,1.4,.5,1),top .5s cubic-bezier(.4,1.4,.5,1),width .4s,height .4s;filter:drop-shadow(0 6px 10px rgba(0,0,0,.55))}' +
    '#tuto .maui.grande{width:132px;height:117px}' +
    '#tuto .maui i{position:absolute;inset:0;background:url(maui/guia.webp) 0 0/400% 100% no-repeat;animation:tutoFlota 2.4s ease-in-out infinite}' +
    '#tuto .maui.salta i{animation:tutoSalta .5s ease-out,tutoFlota 2.4s ease-in-out .5s infinite}' +
    '#tuto .bocadillo{position:fixed;box-sizing:border-box;width:min(330px,calc(100vw - 24px));background:#151924;border:1px solid #2b3550;border-radius:16px;padding:14px 16px 12px;color:#eef1f7;font-size:16px;line-height:1.4;box-shadow:0 10px 30px rgba(0,0,0,.5),0 0 0 1px rgba(94,235,255,.08);transition:opacity .25s,transform .25s;opacity:0;transform:translateY(6px) scale(.97)}' +
    '#tuto .bocadillo.ve{opacity:1;transform:none}' +
    '#tuto .bocadillo .pie{display:flex;align-items:center;justify-content:space-between;margin-top:12px;gap:10px}' +
    '#tuto .puntos{display:flex;gap:5px}#tuto .puntos b{width:6px;height:6px;border-radius:50%;background:#3a4560;transition:background .3s,width .3s}#tuto .puntos b.on{background:var(--c,#5eebff);width:16px;border-radius:3px}' +
    '#tuto .saltar{background:none;border:0;color:#9aa3b5;font-size:14px;padding:8px 4px;cursor:pointer}' +
    '#tuto .sig{background:var(--c,#5eebff);color:#06222a;border:0;border-radius:11px;padding:10px 18px;font-size:15px;font-weight:700;cursor:pointer}' +
    '#tuto .salir{position:absolute;top:6px;right:8px;background:none;border:0;color:#7f8aa6;font-size:16px;padding:6px 8px;cursor:pointer}' +
    '#tuto .bocadillo.test{padding-top:16px}#tuto .bocadillo.test .txt{padding-right:22px;font-weight:600}' +
    '#tuto .resp{margin-top:10px}#tuto .resp:empty{display:none}' +
    '#tuto .resp input,#tuto .resp textarea{box-sizing:border-box;width:100%;background:#0e1118;color:#eef1f7;border:1px solid #2b3550;border-radius:11px;padding:11px 12px;font:inherit;font-size:16px;outline:none}' +
    '#tuto .resp textarea{min-height:76px;resize:vertical}#tuto .resp input:focus,#tuto .resp textarea:focus{border-color:var(--c,#5eebff)}' +
    '#tuto .ops{display:flex;flex-wrap:wrap;gap:8px}#tuto .ops button{background:#1c2232;color:#dfe6f5;border:1px solid #2f3a55;border-radius:999px;padding:9px 14px;font-size:15px;cursor:pointer}' +
    '#tuto .ops button.on{background:rgba(94,235,255,.16);border-color:var(--c,#5eebff);color:#fff}' +
    '#tuto .nota{display:block;font-size:12.5px;color:#8f9ab4;margin-top:8px;line-height:1.35}' +
    '#tuto .toca{display:block;font-size:11.5px;color:#7f8aa6;margin-top:6px}' +
    '@keyframes tutoLate{0%,100%{opacity:.65;transform:scale(1)}50%{opacity:1;transform:scale(1.04)}}' +
    '@keyframes tutoFlota{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}' +
    '@keyframes tutoSalta{0%{transform:translateY(0) scale(1,1)}25%{transform:translateY(2px) scale(1.08,.9)}55%{transform:translateY(-16px) scale(.95,1.06)}100%{transform:translateY(0) scale(1,1)}}' +
    '@media (prefers-reduced-motion:reduce){#tuto .luz,#tuto .maui{transition:none}#tuto .luz::after,#tuto .maui i{animation:none!important}}';

  var raiz = null, luz, maui, boc, txt, resp, puntos, sig, sal, salir, pasos = [], i = 0, alSalir = null, modo = 'tuto', TQ = null;

  function visible(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false;
    if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return false;
    var s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05;
  }
  function rect(p) {   // el hueco iluminado puede abarcar varias cosas (micro + teclado)
    var r = p.el.getBoundingClientRect(), o = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    (p.junto || []).forEach(function (q) { var e = document.querySelector(q); if (!visible(e)) return; var x = e.getBoundingClientRect();
      o.left = Math.min(o.left, x.left); o.top = Math.min(o.top, x.top); o.right = Math.max(o.right, x.right); o.bottom = Math.max(o.bottom, x.bottom); });
    o.width = o.right - o.left; o.height = o.bottom - o.top; return o;
  }
  function busca(p) { for (var k = 0; k < p.sel.length; k++) { var el = document.querySelector(p.sel[k]); if (visible(el)) return el; } return null; }

  function monta() {
    if (!document.getElementById('tuto-css')) { var st = document.createElement('style'); st.id = 'tuto-css'; st.textContent = CSS; document.head.appendChild(st); }
    raiz = document.createElement('div'); raiz.id = 'tuto'; raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-modal', 'true'); raiz.setAttribute('aria-label', 'Tutorial');
    luz = document.createElement('div'); luz.className = 'luz nada';
    maui = document.createElement('div'); maui.className = 'maui'; maui.appendChild(document.createElement('i'));
    boc = document.createElement('div'); boc.className = 'bocadillo'; boc.setAttribute('aria-live', 'polite');
    txt = document.createElement('div'); txt.className = 'txt';
    resp = document.createElement('div'); resp.className = 'resp';
    salir = document.createElement('button'); salir.type = 'button'; salir.className = 'salir'; salir.setAttribute('aria-label', 'Salir'); salir.textContent = '✕';
    var pie = document.createElement('div'); pie.className = 'pie';
    sal = document.createElement('button'); sal.type = 'button'; sal.className = 'saltar'; sal.textContent = T({ es: 'Saltar', ca: 'Saltar', en: 'Skip' });
    puntos = document.createElement('div'); puntos.className = 'puntos';
    sig = document.createElement('button'); sig.type = 'button'; sig.className = 'sig';
    pie.appendChild(sal); pie.appendChild(puntos); pie.appendChild(sig);
    boc.appendChild(salir); boc.appendChild(txt); boc.appendChild(resp); boc.appendChild(pie);
    raiz.appendChild(luz); raiz.appendChild(maui); raiz.appendChild(boc);
    sal.addEventListener('click', function (e) { e.stopPropagation(); if (modo === 'test') return TQ.saltar(); if (pasos[i] && pasos[i].fin && pasos[i].oferta) return fin(); fin(); });
    sig.addEventListener('click', function (e) { e.stopPropagation(); if (modo === 'test') return TQ.vale(); siguiente(); });
    salir.addEventListener('click', function (e) { e.stopPropagation(); fin(); });
    boc.addEventListener('click', function (e) { e.stopPropagation(); });   // dentro del bocadillo se puede escribir y elegir sin pasar de paso
    // en el tutorial, tocar en cualquier sitio (también sobre la cosa iluminada) pasa al siguiente; nada de lo de debajo se pulsa
    raiz.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); if (modo === 'tuto') siguiente(); });
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown'].forEach(function (ev) { raiz.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    document.body.appendChild(raiz);
    addEventListener('resize', coloca); addEventListener('keydown', tecla, true);
  }
  function tecla(e) {
    if (!raiz) return;
    if (e.key === 'Escape') { e.preventDefault(); fin(); }
    else if (modo === 'test') { if (e.key === 'Enter' && !(e.target && e.target.tagName === 'TEXTAREA')) { e.preventDefault(); TQ.vale(); } }
    else if (e.key === 'Enter' || e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); siguiente(); }
  }

  function pose(n) { maui.firstChild.style.backgroundPosition = (n * 100 / 3) + '% 0'; }
  function salta() { maui.classList.remove('salta'); void maui.offsetWidth; maui.classList.add('salta'); }

  function coloca() {
    if (!raiz) return;
    if (modo === 'test') return colocaTest();
    var p = pasos[i], el = p.el && visible(p.el) ? p.el : null, W = innerWidth, H = innerHeight, M = 12;
    var bw = Math.min(330, W - 24), bh = boc.offsetHeight || 120;
    if (!el) {   // en el centro: Maui grande y el bocadillo debajo
      luz.className = 'luz nada'; maui.classList.add('grande');
      var mw = 132, mh = 117, top = Math.max(M, (H - mh - 14 - bh) / 2 - 20);
      maui.style.left = (W - mw) / 2 + 'px'; maui.style.top = top + 'px';
      boc.style.left = (W - bw) / 2 + 'px'; boc.style.top = (top + mh + 14) + 'px';
      pose(p.pose != null ? p.pose : 0); return;
    }
    var r = rect(p), pad = 8, redondo = Math.abs(r.width - r.height) < 12;
    var grande = r.height > H * 0.35;
    var lx = r.left - pad, ly = r.top - pad, lw = r.width + pad * 2, lh = r.height + pad * 2;
    if (grande) { lx = Math.max(6, lx); ly = Math.max(6, ly); lw = Math.min(W - 12, lw); lh = Math.min(H * 0.62, lh); }
    luz.className = 'luz'; luz.style.left = lx + 'px'; luz.style.top = ly + 'px'; luz.style.width = lw + 'px'; luz.style.height = lh + 'px';
    luz.style.borderRadius = redondo ? '50%' : grande ? '28px' : (p.junto ? Math.min(lh / 2, 60) + 'px' : '16px');
    maui.classList.remove('grande');
    var mw = 86, mh = 76, cx = r.left + r.width / 2, abajo = (r.top + r.height / 2) > H / 2, mx, my, bx, by;
    if (grande) {   // la cosa ocupa media pantalla: Maui y el bocadillo debajo de ella, sin taparla
      my = Math.min(H - mh - bh - M - 10, ly + lh + 6); mx = M; bx = Math.min(W - bw - M, mx + mw - 6); by = my + 4;
      if (bx + bw > W - M) { bx = W - bw - M; }
      if (W - (mx + mw) < bw) { mx = (W - mw) / 2; bx = (W - bw) / 2; by = my + mh + 6; }
      pose(p.pose != null ? p.pose : 3);
    } else {
      // Maui al lado de la cosa, por el lado que tenga más sitio, y señalándola con el brazo
      var izq = r.left > W - r.right;
      mx = izq ? lx - mw - 4 : lx + lw + 4;
      if (mx < M || mx + mw > W - M) { mx = Math.max(M, Math.min(W - mw - M, cx - mw / 2)); my = abajo ? ly - mh - 4 : ly + lh + 4; }
      else my = ly + lh / 2 - mh / 2;
      my = Math.max(M, Math.min(H - mh - M, my));
      pose(p.pose != null ? p.pose : (izq ? 1 : 2));   // 1: brazo hacia la derecha de la pantalla, 2: hacia la izquierda
      bx = Math.max(M, Math.min(W - bw - M, cx - bw / 2));
      by = abajo ? Math.min(ly, my) - bh - 10 : Math.max(ly + lh, my + mh) + 10;
      by = Math.max(M, Math.min(H - bh - M, by));
    }
    maui.style.left = mx + 'px'; maui.style.top = my + 'px';
    boc.style.left = bx + 'px'; boc.style.top = by + 'px';
  }

  function muestra() {
    var p = pasos[i];
    boc.classList.remove('ve');
    var oferta = p.fin && p.oferta && testPosible();
    txt.textContent = oferta ? p.oferta : T(p);
    sig.textContent = oferta ? '¡Vale!' : p.fin ? T({ es: '¡A hablar!', ca: 'A parlar!', en: 'Let\'s talk!' }) : i === 0 ? T({ es: 'Vamos', ca: 'Som-hi', en: 'Let\'s go' }) : T({ es: 'Siguiente', ca: 'Següent', en: 'Next' });
    sal.textContent = oferta ? 'Ahora no' : T({ es: 'Saltar', ca: 'Saltar', en: 'Skip' });
    sal.style.visibility = p.fin && !oferta ? 'hidden' : 'visible'; salir.style.display = 'none'; resp.innerHTML = '';
    puntos.innerHTML = ''; for (var k = 0; k < pasos.length; k++) { var b = document.createElement('b'); if (k === i) b.className = 'on'; puntos.appendChild(b); }
    coloca(); salta();
    setTimeout(function () { if (raiz) { coloca(); boc.classList.add('ve'); try { sig.focus({ preventScroll: true }); } catch (e) {} } }, 330);
  }
  function siguiente() {
    if (!raiz) return;
    if (i >= pasos.length - 1) { if (pasos[i].oferta && testPosible()) { ls(CLAVE, '1'); return test(); } return fin(); }
    i++; muestra();
  }

  function fin() {
    if (!raiz) return;
    ls(CLAVE, '1');
    modo = 'tuto'; removeEventListener('resize', coloca); removeEventListener('keydown', tecla, true);
    var r = raiz; raiz = null; r.style.transition = 'opacity .25s'; r.style.opacity = '0';
    setTimeout(function () { r.remove(); }, 260);
    if (alSalir) { var f = alSalir; alSalir = null; f(); }
  }

  function empezar(op) {
    if (raiz) return;
    op = op || {}; alSalir = op.alSalir || null;
    try { if (window.iaDichaYa) window.iaDichaYa(); } catch (e) {}   // v151: su primer paso ya dice «Soy Mía, tu IA»
    pasos = PASOS.filter(function (p) { if (!p.sel.length) return true; p.el = busca(p); return !!p.el; });
    pasos.forEach(function (p, k) { p.fin = k === pasos.length - 1 ? 1 : 0; });
    i = 0; modo = 'tuto'; monta(); muestra();
  }


  /* ---------- v145: «¿te conozco un poco?» — preguntas rápidas y opcionales al acabar el tutorial ----------
     4 básicas (nombre, cómo quiere que le hable, para qué la va a usar, algo más) y, si quiere, 8 más.
     Cada respuesta se guarda al momento (si sale a medias, lo contestado se queda) en lo mismo que Ajustes ▸ Personalización:
     el nombre en el perfil, el trato en «Cómo prefieres que te hable» y lo demás en «Lo que quieres que Mía sepa siempre de ti».
     Se puede saltar cada pregunta o salir con ✕. Se repite desde Ajustes ▸ Personalización («./#conocerte»).
     «Cómo quieres que te hable» se guarda como preferencia de trato; cuando exista el ajuste de personalidad, se pasa allí. */
  function priv() { try { return (window.MEM && MEM.get('privado', {})) || {}; } catch (e) { return {}; } }
  function testPosible() { return !!(window.MEM && window.PONY && PONY.ponerNombre) && !priv().sin_memoria && LG() === 'es'; }
  function pref(t) { if (t && PONY.ponerPreferencia) PONY.ponerPreferencia(t); }
  function ficha(linea, clave) {   // añade una línea a la ficha; si ya había una con la misma clave, la cambia
    linea = String(linea || '').trim(); if (!linea) return;
    var f = String(MEM.get('ficha', '') || ''), ls2 = f ? f.split('\n') : [];
    if (clave) ls2 = ls2.filter(function (l) { return l.indexOf(clave) !== 0; });
    ls2.push(linea); MEM.set('ficha', ls2.join('\n').slice(-2500));
  }
  function con(pre) { return function (v) { ficha(pre + v, pre); }; }
  var BASICAS = [
    { p: '¿Cómo te llamas? O cómo quieres que te llame.', tipo: 'texto', ph: 'Tu nombre o tu mote', guarda: function (v) { PONY.ponerNombre(v); } },
    { p: '¿Cómo quieres que te hable?', tipo: 'uno', ops: [['Cercana y con humor', 'Háblame de forma cercana y con un poco de humor'], ['Tranquila y seria', 'Háblame con calma y en serio, sin bromas'], ['Directa, sin rodeos', 'Háblame directo y sin rodeos']], guarda: pref },
    { p: '¿Para qué me vas a usar sobre todo?', nota: 'Puedes elegir varias.', tipo: 'varios', ops: ['Charlar', 'Resolver dudas', 'Aprender cosas', 'Organizarme', 'Compañía', 'Trabajo o estudios'], guarda: function (v) { ficha('Uso a Mía sobre todo para: ' + v.join(', ').toLowerCase(), 'Uso a Mía sobre todo para:'); } },
    { p: '¿Algo más que quieras que sepa de ti?', tipo: 'largo', ph: 'Ej.: tengo un gato que se llama Lola…', nota: 'Cuando quieras puedes añadir más cosas sobre ti en Ajustes ▸ Personalización.', guarda: function (v) { ficha(v); } }
  ];
  var MAS = [
    { p: '¿Dónde vives?', tipo: 'texto', ph: 'Tu ciudad o tu pueblo', guarda: con('Vivo en ') },
    { p: '¿A qué te dedicas?', tipo: 'texto', ph: 'Trabajo, estudios…', guarda: con('Me dedico a: ') },
    { p: '¿Cómo prefieres mis respuestas?', tipo: 'uno', ops: [['Cortas', 'Contéstame corto'], ['Normales', ''], ['Con detalle', 'Contéstame con detalle']], guarda: pref },
    { p: '¿Me hablas de tú o de usted?', tipo: 'uno', ops: [['De tú', 'Trátame de tú'], ['De usted', 'Trátame de usted']], guarda: pref },
    { p: '¿Qué te gusta hacer en tu tiempo libre?', tipo: 'texto', ph: 'Deporte, leer, series…', guarda: con('En mi tiempo libre me gusta: ') },
    { p: '¿Qué música te gusta?', tipo: 'texto', ph: 'Grupos, estilos…', guarda: con('Música que me gusta: ') },
    { p: '¿Hay alguien importante en tu vida que quieras que conozca?', tipo: 'texto', ph: 'Tu pareja, tus hijos, tu mascota…', guarda: con('Gente importante para mí: ') },
    { p: '¿Hay algún tema del que prefieras no hablar?', tipo: 'texto', ph: 'Si no hay ninguno, salta', guarda: function (v) { pref('No me saques el tema de ' + v); } }
  ];
  function colocaTest() {
    var W = innerWidth, M = 12, bw = Math.min(360, W - 24), top = M + 4;
    luz.className = 'luz nada'; maui.classList.remove('grande');
    maui.style.left = (W - 86) / 2 + 'px'; maui.style.top = top + 'px';
    boc.style.left = (W - bw) / 2 + 'px'; boc.style.top = (top + 82) + 'px'; boc.style.width = bw + 'px';
  }
  function nombreYa() { var n = window.PONY && PONY.nombre && PONY.nombre(); return n ? ', ' + n : ''; }
  function test(desdeAjustes) {
    modo = 'test'; boc.classList.add('test'); salir.style.display = 'block';
    var lista = BASICAS.slice(), k = 0, fase = 'basicas', val = null;
    function pinta() {
      boc.classList.remove('ve'); resp.innerHTML = ''; val = null;
      puntos.innerHTML = '';
      if (fase === 'pausa' || fase === 'fin') {
        txt.textContent = fase === 'pausa' ? '¡Gracias' + nombreYa() + '! ¿Seguimos con 8 preguntas más? Así te conoceré mejor.' : '¡Gracias' + nombreYa() + '! Ya te conozco un poco más. Dime cómo puedo ayudarte.';
        sal.textContent = 'Ya está'; sal.style.visibility = fase === 'pausa' ? 'visible' : 'hidden';
        sig.textContent = fase === 'pausa' ? 'Vale, sigamos' : '¡A hablar!'; pose(3);
      } else {
        var q = lista[k]; txt.textContent = q.p; pose(k % 2 ? 2 : 1);
        for (var j = 0; j < lista.length; j++) { var b = document.createElement('b'); if (j === k) b.className = 'on'; puntos.appendChild(b); }
        if (q.tipo === 'texto' || q.tipo === 'largo') {
          var e = document.createElement(q.tipo === 'largo' ? 'textarea' : 'input'); if (q.tipo === 'texto') { e.type = 'text'; e.maxLength = 80; e.setAttribute('enterkeyhint', 'next'); }
          e.placeholder = q.ph || ''; e.setAttribute('autocomplete', 'off'); resp.appendChild(e);
          if (k === 0 && fase === 'basicas' && window.PONY && PONY.nombre()) e.value = PONY.nombre();
          val = function () { return e.value.trim(); };
          setTimeout(function () { try { e.focus({ preventScroll: true }); } catch (x) {} }, 380);
        } else {
          var ops = document.createElement('div'); ops.className = 'ops'; resp.appendChild(ops); var elegidas = [];
          q.ops.forEach(function (o) {
            var b = document.createElement('button'); b.type = 'button'; b.textContent = o.join ? o[0] : o; ops.appendChild(b);
            b.addEventListener('click', function () {
              if (q.tipo === 'uno') { [].forEach.call(ops.children, function (x) { x.classList.remove('on'); }); b.classList.add('on'); elegidas = [o]; setTimeout(vale, 260); }
              else { b.classList.toggle('on'); var n = elegidas.indexOf(o); if (n < 0) elegidas.push(o); else elegidas.splice(n, 1); }
            });
          });
          val = function () { return q.tipo === 'uno' ? (elegidas[0] ? elegidas[0][1] : null) : (elegidas.length ? elegidas : null); };
        }
        if (q.nota) { var nt = document.createElement('small'); nt.className = 'nota'; nt.textContent = q.nota; resp.appendChild(nt); }
        sal.textContent = 'Saltar'; sal.style.visibility = 'visible';
        sig.textContent = k === lista.length - 1 ? 'Terminar' : 'Siguiente';
      }
      colocaTest(); salta();
      setTimeout(function () { if (raiz) boc.classList.add('ve'); }, 300);
    }
    function avanza() {
      if (fase === 'pausa') { fase = 'mas'; lista = MAS.slice(); k = 0; return pinta(); }
      if (fase === 'fin') return fin();
      k++;
      if (k >= lista.length) { fase = fase === 'basicas' ? 'pausa' : 'fin'; }
      pinta();
    }
    function vale() {
      if (fase === 'basicas' || fase === 'mas') { var v = val && val(); if (v && (v.length || v === true)) { try { lista[k].guarda(v); } catch (e) {} } }
      avanza();
    }
    TQ = { vale: vale, saltar: function () { if (fase === 'pausa') return fin(); avanza(); } };
    pinta();
  }
  function conocerte() {
    if (!testPosible()) return;
    if (raiz) return test();
    pasos = [{ sel: [] }]; i = 0; modo = 'test'; monta(); test(true);
  }

  // La primera vez: espera a que no haya ninguna tarjeta delante (la de «sin cuenta», cookies…) ni Mía hablando por primera vez
  function primeraVez() {
    if (ls(CLAVE) || (navigator.webdriver && !ls('mia_tuto_prueba'))) return;   // en las pruebas automáticas no sale solo (taparía la pantalla)
    var n = 0, t = setInterval(function () {
      n++;
      if (ls(CLAVE)) return clearInterval(t);
      var tapa = [].some.call(document.querySelectorAll('.mia-aviso,[role=dialog]:not(#tuto)'), visible), ok = document.getElementById('habla') && visible(document.getElementById('habla'));
      if (!tapa && ok && n >= 3) { clearInterval(t); empezar(); }
      if (n > 200) clearInterval(t);
    }, 500);
  }
  function porEnlace() {
    var h = location.hash; if (h !== '#tutorial' && h !== '#conocerte') return false;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    setTimeout(function () { if (h === '#conocerte') conocerte(); else empezar(); }, 700); return true;
  }
  function inicio() { if (!porEnlace()) primeraVez(); }
  window.TUTO = { empezar: empezar, conocerte: function () { conocerte(); }, activo: function () { return !!raiz; }, pasos: function () { return PASOS.map(function (p) { return p.sel[0] || 'centro'; }); } };
  addEventListener('hashchange', porEnlace);
  if (document.readyState === 'complete') inicio(); else addEventListener('load', inicio);
})();
