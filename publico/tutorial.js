/* v137: mini tutorial de bienvenida con Maui.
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
  var PASOS = [   // habla Maui, la mascota de Mía y guía de la app (decisión de Marc, 14/12/2026)
    { sel: [], pose: 1, es: '¡Hola! Soy Maui, la mascota de Mía y tu guía 👋 Te enseño cómo va todo en un momento.', ca: 'Hola! Soc en Maui, la mascota de la Mia i el teu guia 👋 T\'ensenyo com funciona tot en un moment.', en: 'Hi! I\'m Maui, Mía\'s mascot and your guide 👋 Let me show you around, it\'s quick.' },
    { sel: ['#habla'], es: 'Toca el micrófono y habla con Mía. Cuando te calles, ella te contesta.', ca: 'Toca el micròfon i parla amb la Mia. Quan callis, ella et contesta.', en: 'Tap the microphone and talk to Mía. When you stop, she answers.' },
    { sel: ['#masb'], es: '¿Prefieres escribir? Toca aquí y escríbele a Mía.', ca: 'Prefereixes escriure? Toca aquí i escriu-li a la Mia.', en: 'Rather type? Tap here and write to Mía.' },
    { sel: ['#privb'], es: 'Con el candado, Mía entra en modo privado: te contesta solo desde tu móvil.', ca: 'Amb el cadenat, la Mia entra en mode privat: et contesta només des del mòbil.', en: 'The padlock puts Mía in private mode: she answers only from your phone.' },
    { sel: ['#estado', '#status'], es: 'Aquí ves qué está haciendo Mía: dormida, escuchando, pensando… Si dudas, tócalo.', ca: 'Aquí veus què està fent la Mia: adormida, escoltant, pensant… Si dubtes, toca-ho.', en: 'Here you see what Mía is doing: asleep, listening, thinking… Tap it if unsure.' },
    { sel: ['#ene', '#rayo', '#energia'], es: 'Esta es la barra de energía del cerebro de Mía. Cuando se agote, irá en modo Pony.', ca: 'Aquesta és la barra d\'energia del cervell de la Mia. Quan s\'esgoti, anirà en mode Pony.', en: 'This is the energy bar of Mía\'s brain. When it runs out, she switches to Pony mode.' },
    { sel: ['#aj', '#ajustes'], es: 'En Ajustes cambias la voz de Mía, su aspecto, tu cuenta y tu privacidad.', ca: 'A Ajustos canvies la veu de la Mia, el seu aspecte, el teu compte i la privacitat.', en: 'In Settings you change Mía\'s voice, her look, your account and privacy.' },
    { sel: ['#maui', '#face'], pose: 3, es: 'Y aquí estoy yo, en grande. Tócame y salto; arrástrame y me giro.', ca: 'I aquí soc jo, en gran. Toca\'m i salto; arrossega\'m i giro.', en: 'And here I am, big. Tap me and I jump; drag me and I spin.',
      cara: { es: 'Y aquí está Mía. Cuando habla, sus ojos te dicen cómo se siente.', ca: 'I aquí hi ha la Mia. Quan parla, els seus ulls et diuen com se sent.', en: 'And here\'s Mía. When she talks, her eyes show how she feels.' } },
    { sel: [], pose: 3, fin: 1, es: '¡Listo! Ya sabes lo básico. Si me necesitas otra vez, estoy en Ajustes ▸ Ayuda.', ca: 'Fet! Ja saps el més bàsic. Si em necessites un altre cop, soc a Ajustos ▸ Ajuda.', en: 'Done! That\'s the basics. If you need me again, I\'m in Settings ▸ Help.' }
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
    '#tuto .toca{display:block;font-size:11.5px;color:#7f8aa6;margin-top:6px}' +
    '@keyframes tutoLate{0%,100%{opacity:.65;transform:scale(1)}50%{opacity:1;transform:scale(1.04)}}' +
    '@keyframes tutoFlota{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}' +
    '@keyframes tutoSalta{0%{transform:translateY(0) scale(1,1)}25%{transform:translateY(2px) scale(1.08,.9)}55%{transform:translateY(-16px) scale(.95,1.06)}100%{transform:translateY(0) scale(1,1)}}' +
    '@media (prefers-reduced-motion:reduce){#tuto .luz,#tuto .maui{transition:none}#tuto .luz::after,#tuto .maui i{animation:none!important}}';

  var raiz = null, luz, maui, boc, txt, puntos, sig, pasos = [], i = 0, alSalir = null;

  function visible(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false;
    if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return false;
    var s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05;
  }
  function busca(p) { for (var k = 0; k < p.sel.length; k++) { var el = document.querySelector(p.sel[k]); if (visible(el)) return el; } return null; }

  function monta() {
    if (!document.getElementById('tuto-css')) { var st = document.createElement('style'); st.id = 'tuto-css'; st.textContent = CSS; document.head.appendChild(st); }
    raiz = document.createElement('div'); raiz.id = 'tuto'; raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-modal', 'true'); raiz.setAttribute('aria-label', 'Tutorial');
    luz = document.createElement('div'); luz.className = 'luz nada';
    maui = document.createElement('div'); maui.className = 'maui'; maui.appendChild(document.createElement('i'));
    boc = document.createElement('div'); boc.className = 'bocadillo'; boc.setAttribute('aria-live', 'polite');
    txt = document.createElement('div'); txt.className = 'txt';
    var pie = document.createElement('div'); pie.className = 'pie';
    var sal = document.createElement('button'); sal.type = 'button'; sal.className = 'saltar'; sal.textContent = T({ es: 'Saltar', ca: 'Saltar', en: 'Skip' });
    puntos = document.createElement('div'); puntos.className = 'puntos';
    sig = document.createElement('button'); sig.type = 'button'; sig.className = 'sig';
    pie.appendChild(sal); pie.appendChild(puntos); pie.appendChild(sig);
    boc.appendChild(txt); boc.appendChild(pie);
    raiz.appendChild(luz); raiz.appendChild(maui); raiz.appendChild(boc);
    sal.addEventListener('click', function (e) { e.stopPropagation(); fin(); });
    sig.addEventListener('click', function (e) { e.stopPropagation(); siguiente(); });
    // tocar en cualquier sitio (también sobre la cosa iluminada) pasa al siguiente; nada de lo de debajo se pulsa
    raiz.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); siguiente(); });
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown'].forEach(function (ev) { raiz.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    document.body.appendChild(raiz);
    addEventListener('resize', coloca); addEventListener('keydown', tecla, true);
  }
  function tecla(e) {
    if (!raiz) return;
    if (e.key === 'Escape') { e.preventDefault(); fin(); } else if (e.key === 'Enter' || e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); siguiente(); }
  }

  function pose(n) { maui.firstChild.style.backgroundPosition = (n * 100 / 3) + '% 0'; }
  function salta() { maui.classList.remove('salta'); void maui.offsetWidth; maui.classList.add('salta'); }

  function coloca() {
    if (!raiz) return;
    var p = pasos[i], el = p.el && visible(p.el) ? p.el : null, W = innerWidth, H = innerHeight, M = 12;
    var bw = Math.min(330, W - 24), bh = boc.offsetHeight || 120;
    if (!el) {   // en el centro: Maui grande y el bocadillo debajo
      luz.className = 'luz nada'; maui.classList.add('grande');
      var mw = 132, mh = 117, top = Math.max(M, (H - mh - 14 - bh) / 2 - 20);
      maui.style.left = (W - mw) / 2 + 'px'; maui.style.top = top + 'px';
      boc.style.left = (W - bw) / 2 + 'px'; boc.style.top = (top + mh + 14) + 'px';
      pose(p.pose != null ? p.pose : 0); return;
    }
    var r = el.getBoundingClientRect(), pad = 8, redondo = Math.abs(r.width - r.height) < 12;
    var grande = r.height > H * 0.35;
    var lx = r.left - pad, ly = r.top - pad, lw = r.width + pad * 2, lh = r.height + pad * 2;
    if (grande) { lx = Math.max(6, lx); ly = Math.max(6, ly); lw = Math.min(W - 12, lw); lh = Math.min(H * 0.62, lh); }
    luz.className = 'luz'; luz.style.left = lx + 'px'; luz.style.top = ly + 'px'; luz.style.width = lw + 'px'; luz.style.height = lh + 'px';
    luz.style.borderRadius = redondo ? '50%' : grande ? '28px' : '16px';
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
    txt.textContent = T(p.cara && p.el && p.el.id === 'face' ? p.cara : p);
    sig.textContent = p.fin ? T({ es: '¡A hablar!', ca: 'A parlar!', en: 'Let\'s talk!' }) : i === 0 ? T({ es: 'Vamos', ca: 'Som-hi', en: 'Let\'s go' }) : T({ es: 'Siguiente', ca: 'Següent', en: 'Next' });
    boc.querySelector('.saltar').style.visibility = p.fin ? 'hidden' : 'visible';
    puntos.innerHTML = ''; for (var k = 0; k < pasos.length; k++) { var b = document.createElement('b'); if (k === i) b.className = 'on'; puntos.appendChild(b); }
    coloca(); salta();
    setTimeout(function () { if (raiz) { coloca(); boc.classList.add('ve'); try { sig.focus({ preventScroll: true }); } catch (e) {} } }, 330);
  }
  function siguiente() { if (!raiz) return; if (i >= pasos.length - 1) return fin(); i++; muestra(); }

  function fin() {
    if (!raiz) return;
    ls(CLAVE, '1');
    removeEventListener('resize', coloca); removeEventListener('keydown', tecla, true);
    var r = raiz; raiz = null; r.style.transition = 'opacity .25s'; r.style.opacity = '0';
    setTimeout(function () { r.remove(); }, 260);
    if (alSalir) { var f = alSalir; alSalir = null; f(); }
  }

  function empezar(op) {
    if (raiz) return;
    op = op || {}; alSalir = op.alSalir || null;
    pasos = PASOS.filter(function (p) { if (!p.sel.length) return true; p.el = busca(p); return !!p.el; });
    i = 0; monta(); muestra();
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
    if (location.hash !== '#tutorial') return false;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    setTimeout(function () { empezar(); }, 700); return true;
  }
  function inicio() { if (!porEnlace()) primeraVez(); }
  window.TUTO = { empezar: empezar, activo: function () { return !!raiz; }, pasos: function () { return PASOS.map(function (p) { return p.sel[0] || 'centro'; }); } };
  addEventListener('hashchange', porEnlace);
  if (document.readyState === 'complete') inicio(); else addEventListener('load', inicio);
})();
