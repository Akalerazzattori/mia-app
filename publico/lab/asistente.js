/* MiaLab: Maui, el asistente de la web. Está en todas las páginas, abajo a la derecha, y contesta dudas sobre los proyectos de MiaLab.
   Es también un ejemplo de lo que hacemos: un chatbot con IA a medida dentro de una web.
   Usa el cerebro de Mía por /api/pensar como invitado (tope diario por persona y global; el servidor ya lo controla). No guarda nada: la charla vive en esta pestaña.
   Docs: docs/WEB_MIALAB.md
   v235: se puede colocar donde se quiera (arrastrar; flechas con el teclado) y recuerda la posición (mx-pos). También es asistente de VOZ (micro + voz del navegador, gratis); ver bloque «VOZ». */
(() => {
  const D = globalThis.LABD; if (!D || document.getElementById('mx')) return;
  const rutas = document.documentElement.dataset.rutas === '1', A = rutas ? '/lab/' : '';
  const P = D.P.filter((p) => p.n), ahora = () => location.pathname + location.hash;
  const proyectos = P.map((p) => '- ' + p.n + (p.c ? ' (' + p.c + ')' : '') + ': ' + String(p.t || '').replace(/\s+/g, ' ')).join('\n');
  const U = (x) => D.enl(x), ext = (l) => /^https?:/.test(l || '') && l !== 'https://mia-lab.app';
  const mapa = '- Portada: ' + U('#inicio') + ' (secciones: Inicio, Proyectos ' + U('#proyectos') + ', Editorial ' + U('#editorial') + ', Laboratorio o «Así trabajamos» ' + U('#laboratorio') + ', Contacto ' + U('#contacto') + ')\n- Lista de todos los proyectos: ' + U('#proyectos') + '\n' +
    P.map((p) => '- ' + p.n + ': ficha en ' + U('#p-' + (p.id || p.k)) + (p.k === 'mia' ? '; la app de Mía está en https://mia-lab.app y su presentación en /conoce-a-mia' : ext(p.l) ? '; se usa en ' + p.l : '')).join('\n') +
    '\n- Sección Editorial en la portada: ' + U('#editorial') + '\n- Contacto: ' + U('#contacto') + ' o el correo hola@mia-lab.app';
  const sistema = () => 'Eres Maui, el robot asistente de la web de MiaLab, un laboratorio independiente de inteligencia artificial. Atiendes a visitantes: empresas, particulares y curiosos.\n' +
    'REGLAS:\n- Contesta SIEMPRE en el idioma en que te escriban (castellano, català o English). Frases cortas y claras, máximo 4 o 5 líneas. Tono cercano y con un poco de humor.\n' +
    '- Solo hablas de MiaLab y sus proyectos. Si te preguntan otra cosa, dices con amabilidad que de eso no sabes y vuelves a MiaLab.\n' +
    '- NO inventes clientes, precios, plazos, cifras, equipo ni promesas. Si no lo sabes: «eso lo tendrían que contestar por correo» y das hola@mia-lab.app.\n' +
    '- Para presupuestos, encargos o dudas concretas: hola@mia-lab.app. No pidas datos personales ni contraseñas.\n' +
    '- La oficina de agentes es una idea en desarrollo; el chat de empresa que se ve en la web es un ejemplo. Dilo así si preguntan.\n' +
    '- Eres un ejemplo vivo de lo que hacemos: un asistente con IA a medida dentro de una web. Puedes decirlo si preguntan cómo se hace o si pueden tener uno igual.\n' +
    '- Eres una IA, no una persona. No des consejos médicos, legales ni financieros.\n' +
    'QUÉ HACE MIALAB (proyectos y servicios):\n' + proyectos + '\n- Editorial: asesoramiento, corrección, estructura y publicación de libros.\n' +
    'ESTRUCTURA DE LA WEB (solo existen estas páginas; no inventes otras):\n' + mapa + '\nSi te preguntan dónde está algo, indica la página o sección exacta de esta lista. Si alguien dice que un enlace o una página no funciona o no se ve bien, pídele perdón, sugiérele la dirección correcta de la lista y que avise a hola@mia-lab.app. No prometas arreglarlo tú.\n' +
    'La persona está ahora en la página: ' + ahora();
  const css = '#mx{position:fixed;right:max(12px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));z-index:60;font:15px/1.4 "Red Hat Text",system-ui,sans-serif;color:#fbf1df}' +
    '#mx *{box-sizing:border-box}#mx-b{display:block;width:116px;height:142px;padding:0;border:0;background:none;cursor:pointer;position:relative;touch-action:none;filter:drop-shadow(0 6px 14px #0008)}' +
    '#mx-b canvas,#mx-b img{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none}' +
    '#mx-g{position:absolute;right:104px;bottom:44px;width:max-content;max-width:210px;padding:9px 13px;border-radius:16px 16px 4px 16px;background:#fbf1df;color:#06403f;font-weight:600;opacity:0;transform:translateY(6px);transition:opacity .4s,transform .4s;pointer-events:none}#mx-g.on{opacity:1;transform:none}' +
    '#mx-p{position:absolute;right:0;bottom:128px;width:min(380px,calc(100vw - 24px));height:min(520px,calc(100svh - 180px));display:none;flex-direction:column;border-radius:18px;background:#06403fF2;border:1px solid #e39a5588;box-shadow:0 12px 40px #000a;backdrop-filter:blur(8px);overflow:hidden}#mx.abierto #mx-p{display:flex}#mx.abierto #mx-g{opacity:0}' +
    '#mx-h{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid #e39a5555;font-weight:700}#mx-h small{font-weight:400;opacity:.75;display:block;font-size:12px}#mx-h button{margin-left:auto;background:none;border:0;color:inherit;font-size:22px;cursor:pointer;padding:2px 8px}' +
    '#mx-m{flex:1;overflow-y:auto;padding:12px 14px;display:flex;flex-direction:column;gap:9px}#mx-m p{margin:0;padding:9px 12px;border-radius:14px;max-width:88%;white-space:pre-wrap;word-wrap:break-word}' +
    '#mx-m .y{align-self:flex-end;background:#e39a55;color:#06403f;border-bottom-right-radius:4px}#mx-m .m{align-self:flex-start;background:#0a4f4d;border-bottom-left-radius:4px}#mx-m .n{align-self:center;font-size:12px;opacity:.7;background:none;text-align:center}' +
    '#mx-s{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 8px}#mx-s button{background:none;border:1px solid #e39a5599;color:inherit;border-radius:99px;padding:5px 11px;font-size:13px;cursor:pointer}' +
    '#mx-f{display:flex;gap:8px;padding:10px 12px;border-top:1px solid #e39a5555}#mx-f input{flex:1;min-width:0;padding:10px 12px;border-radius:12px;border:1px solid #e39a5588;background:#042f2e;color:inherit;font:inherit}#mx-f button{border:0;border-radius:12px;padding:0 14px;background:#fbf1df;color:#06403f;font-weight:700;cursor:pointer}' +
    '#mx-f .mic,#mx-v{width:42px;padding:0;font-size:18px;background:none;border:1px solid #e39a5599;color:inherit}#mx-f .mic.on{background:#e39a55;color:#06403f;animation:mxp 1.1s infinite}#mx-v{margin-left:4px;border-radius:8px;font-size:15px;height:32px;width:36px}#mx-v.off{opacity:.55}#mx-b{cursor:grab}#mx.arr #mx-b{cursor:grabbing}#mx.izq #mx-p{right:auto;left:0}#mx.izq #mx-g{right:auto;left:104px;border-radius:16px 16px 16px 4px}#mx.aba #mx-p{bottom:auto;top:128px}#mx.aba #mx-g{bottom:auto;top:44px}@keyframes mxp{50%{box-shadow:0 0 0 6px #e39a5555}}#mx-i{padding:0 14px 10px;font-size:11.5px;opacity:.65}@media(max-width:860px){#mx-b{width:92px;height:114px}#mx-g{right:84px;bottom:34px;max-width:170px}#mx-p{bottom:108px}}@media (prefers-reduced-motion:reduce){#mx-g{transition:none}#mx-f .mic.on{animation:none}}';
  const el = (t, id, c, tx) => { const e = document.createElement(t); if (id) e.id = id; if (c) e.className = c; if (tx) e.textContent = tx; return e; };
  const st = el('style'); st.textContent = css; document.head.append(st);
  const raiz = el('div', 'mx'), boton = el('button', 'mx-b'), globo = el('div', 'mx-g', '', '¿Dudas sobre MiaLab? Pregúntame'), panel = el('div', 'mx-p');
  boton.type = 'button'; boton.setAttribute('aria-label', 'Abrir el asistente Maui para preguntar sobre MiaLab'); globo.setAttribute('aria-hidden', 'true');
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Chat con Maui');
  const foto = new Image(); foto.src = A + 'img/robot.webp'; foto.alt = ''; boton.append(foto);
  const cab = el('div', 'mx-h'); const quien = el('div'); quien.innerHTML = 'Maui<small>Asistente de IA de MiaLab</small>';
  const cerrar = el('button', '', '', '×'); cerrar.type = 'button'; cerrar.setAttribute('aria-label', 'Cerrar el chat'); const vozB = el('button', 'mx-v', '', '🔊'); vozB.type = 'button'; cab.append(quien, vozB, cerrar);
  const msgs = el('div', 'mx-m'); msgs.setAttribute('aria-live', 'polite');
  const sug = el('div', 'mx-s');
  const f = el('form', 'mx-f'), inp = el('input'); inp.type = 'text'; inp.maxLength = 400; inp.placeholder = 'Escribe tu pregunta…'; inp.setAttribute('aria-label', 'Tu pregunta'); inp.autocomplete = 'off';
  const env = el('button', '', '', 'Enviar'); env.type = 'submit'; const SR = window.SpeechRecognition || window.webkitSpeechRecognition, TTS = 'speechSynthesis' in window;
  const mic = el('button', '', 'mic', '🎤'); mic.type = 'button'; mic.setAttribute('aria-label', 'Hablar con Maui con el micrófono'); if (SR) f.append(mic);
  f.append(inp, env);
  const aviso = el('div', 'mx-i', '', 'Soy una IA y puedo equivocarme. No escribas datos personales. Para encargos: hola@mia-lab.app');
  panel.append(cab, msgs, sug, f, aviso); raiz.append(panel, globo, boton); document.body.append(raiz);

  let CARA = null, hist = [], ocupado = false, abierto = false, hablaT = 0;
  const emo = (n) => { try { CARA && CARA.emo(n); } catch (e) { } };
  async function cargaMaui() {   // el robot animado es un extra: si no carga, queda la foto
    if (CARA || cargaMaui.t) return; cargaMaui.t = 1;
    try {
      if (!window.MAUI) await new Promise((r, x) => { const s = document.createElement('script'); s.src = A + 'maui.js'; s.onload = r; s.onerror = x; document.body.append(s); });
      const cv = document.createElement('canvas'); cv.width = 184; cv.height = 224; cv.style.cssText = 'width:100%;height:100%;display:block;pointer-events:none';
      CARA = window.MAUI.monta(cv, A + 'maui/', {}); emo('contenta');
      await new Promise((r) => { const t = setInterval(() => { try { const d = CARA._dbg(); if (d.v > .99 && !d.I) { clearInterval(t); r(); } } catch (e) { clearInterval(t); r(); } }, 150); setTimeout(r, 6000); });
      foto.replaceWith(cv);
      addEventListener('pointermove', (e) => { try { CARA.mira(Math.max(-1, Math.min(1, (e.clientX / innerWidth - .8) * 2)), Math.max(-1, Math.min(1, (e.clientY / innerHeight - .8) * 2))); } catch (x) { } }, { passive: true });
    } catch (e) { CARA = null; }
  }
  /* VOZ: micro y voz del propio navegador (Web Speech). Gratis, sin servidores ni cuentas; el audio lo procesa el navegador, no MiaLab.
     Maui solo habla en voz alta si la persona la ha usado (micrófono) o ha activado el altavoz; se apaga con el botón 🔊. */
  let vozOn = false, reco = null, oyendo = false;
  try { vozOn = localStorage.getItem('mx-voz') === '1'; } catch (e) { }
  const pintaVoz = () => { vozB.textContent = vozOn ? '🔊' : '🔈'; vozB.classList.toggle('off', !vozOn); vozB.setAttribute('aria-label', vozOn ? 'Maui habla en voz alta: pulsa para silenciarla' : 'Maui está en silencio: pulsa para que hable en voz alta'); vozB.title = vozB.getAttribute('aria-label'); };
  const guardaVoz = () => { try { localStorage.setItem('mx-voz', vozOn ? '1' : '0'); } catch (e) { } };
  if (!TTS) vozB.style.display = 'none'; pintaVoz();
  const bocaSim = (txt) => { try { CARA && CARA.habla(true); clearTimeout(hablaT); hablaT = setTimeout(() => { try { CARA.habla(false); emo('contenta'); } catch (e) { } }, Math.min(6000, 700 + String(txt || '').length * 28)); } catch (e) { } };
  const idioma = (t) => /\b(el|els|la|les|és|són|amb|per què|això|gràcies|hola!?)\b/i.test(t) && /[àèéíòóúç·]|\b(amb|això|gràcies|què|és)\b/i.test(t) ? 'ca' : /\b(the|and|you|is|are|we|our|your|hello|please|what)\b/i.test(t) && !/[ñáéíóú¿¡]/i.test(t) ? 'en' : 'es';
  function di(txt) {
    try {
      speechSynthesis.cancel(); clearTimeout(hablaT);
      const limpio = String(txt).replace(/https?:\/\/\S+/g, '').replace(/[*_#`>]/g, '').replace(/hola@mia-lab\.app/g, 'hola arroba mia guion lab punto app').replace(/\s+/g, ' ').trim().slice(0, 600);
      if (!limpio) return bocaSim(txt);
      const l = idioma(limpio), u = new SpeechSynthesisUtterance(limpio); u.lang = { es: 'es-ES', ca: 'ca-ES', en: 'en-GB' }[l]; u.rate = 1.02; u.pitch = 1.05;
      const vs = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(l)); const v = vs.find((x) => /natural|neural|online|premium|enhanced/i.test(x.name)) || vs[0]; if (v) u.voice = v;
      u.onstart = () => { try { CARA && CARA.habla(true); emo('hablando'); } catch (e) { } };
      u.onend = u.onerror = () => { try { CARA && CARA.habla(false); emo('contenta'); } catch (e) { } };
      speechSynthesis.speak(u);
    } catch (e) { bocaSim(txt); }
  }
  const callaVoz = () => { try { TTS && speechSynthesis.cancel(); CARA && CARA.habla(false); } catch (e) { } };
  vozB.onclick = () => { vozOn = !vozOn; guardaVoz(); pintaVoz(); if (!vozOn) callaVoz(); else if (TTS) { try { speechSynthesis.getVoices(); } catch (e) { } } };
  function escucha() {
    if (!SR || ocupado) return; callaVoz();
    if (oyendo && reco) { try { reco.stop(); } catch (e) { } return; }
    let final = '';
    try {
      reco = new SR(); const nav = (navigator.language || 'es').slice(0, 2); reco.lang = nav === 'ca' ? 'ca-ES' : nav === 'en' ? 'en-GB' : 'es-ES'; reco.interimResults = true; reco.continuous = false; reco.maxAlternatives = 1;
      reco.onstart = () => { oyendo = true; mic.classList.add('on'); emo('escuchando'); inp.placeholder = 'Te escucho…'; };
      reco.onresult = (e) => { let t = ''; for (let i = e.resultIndex; i < e.results.length; i++) { t += e.results[i][0].transcript; if (e.results[i].isFinal) final = t; } inp.value = final || t; };
      reco.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') pon('No tengo permiso para usar el micrófono. Puedes dejármelo en los ajustes del navegador o escribirme.', 'n'); };
      reco.onend = () => { oyendo = false; mic.classList.remove('on'); inp.placeholder = 'Escribe tu pregunta…'; emo('contenta'); const q = (final || '').trim(); if (q) { if (TTS && !vozOn) { vozOn = true; guardaVoz(); pintaVoz(); } pregunta(q); } };
      reco.start();
    } catch (e) { oyendo = false; mic.classList.remove('on'); }
  }
  mic.onclick = escucha;
  function pon(t, c) { const p = el('p', '', c, t); msgs.append(p); msgs.scrollTop = msgs.scrollHeight; return p; }
  const SUG = ['¿Qué hace MiaLab?', '¿Podéis hacer una IA privada para mi empresa?', '¿Y una app de pedidos para mi local?', '¿Cómo os contacto?'];
  function abre() {
    abierto = true; raiz.classList.add('abierto'); boton.setAttribute('aria-expanded', 'true'); cargaMaui();
    if (!msgs.children.length) {
      pon('¡Hola! Soy Maui. Te cuento lo que hacemos en MiaLab y resuelvo tus dudas sobre los proyectos. Soy una IA, y la web te enseña cómo podría ser la tuya.', 'm');
      SUG.forEach((q) => { const b = el('button', '', '', q); b.type = 'button'; b.onclick = () => pregunta(q); sug.append(b); });
    }
    setTimeout(() => inp.focus(), 50);
  }
  function cierra() { callaVoz(); try { reco && oyendo && reco.abort(); } catch (e) { } abierto = false; raiz.classList.remove('abierto'); boton.setAttribute('aria-expanded', 'false'); boton.focus(); }
  async function pregunta(q) {
    q = String(q || '').trim().slice(0, 400); if (!q || ocupado) return;
    callaVoz(); ocupado = true; sug.replaceChildren(); inp.value = ''; pon(q, 'y'); hist.push({ role: 'user', content: q }); hist = hist.slice(-8);
    const espera = pon('…', 'm'); emo('pensando'); let txt = '';
    try {
      const c = new AbortController(), t = setTimeout(() => c.abort(), 30000);
      const r = await fetch('/api/pensar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sistema: sistema(), hist }), signal: c.signal, credentials: 'same-origin' }); clearTimeout(t);
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.reply) txt = String(d.reply).trim();
      else if (r.status === 429) txt = 'Hoy ya he hablado mucho y me he quedado sin fuerzas. Escríbenos a hola@mia-lab.app y te contestamos en persona.';
      else txt = 'Ahora mismo no consigo contestar. Escríbenos a hola@mia-lab.app y te respondemos.';
    } catch (e) { txt = 'No consigo conectar. Escríbenos a hola@mia-lab.app y te respondemos.'; }
    if (txt) hist.push({ role: 'assistant', content: txt });
    espera.textContent = txt; msgs.scrollTop = msgs.scrollHeight; emo('hablando');
    if (vozOn && TTS && txt) di(txt); else bocaSim(txt);
    ocupado = false;
  }
  /* COLOCAR A MAUI: se arrastra con el dedo o el ratón a cualquier zona de la pantalla y recuerda dónde se dejó (solo en este navegador). */
  let pos = null; try { pos = JSON.parse(localStorage.getItem('mx-pos') || 'null'); } catch (e) { }
  const medidas = () => ({ w: boton.offsetWidth || 116, h: boton.offsetHeight || 142 });
  function coloca(x, y) {   // x, y = esquina superior izquierda del robot, en px
    const m = medidas(); x = Math.max(4, Math.min(innerWidth - m.w - 4, x)); y = Math.max(4, Math.min(innerHeight - m.h - 4, y));
    raiz.style.cssText = 'left:' + x + 'px;top:' + y + 'px;right:auto;bottom:auto';
    const aba = y + m.h / 2 < innerHeight / 2; raiz.classList.toggle('izq', x + m.w / 2 < innerWidth / 2); raiz.classList.toggle('aba', aba);
    panel.style.height = Math.max(240, Math.min(520, aba ? innerHeight - y - m.h - 20 : y - 20)) + 'px'; return { x, y };
  }
  const aplica = () => { if (pos) coloca(pos.fx * innerWidth, pos.fy * innerHeight); };
  if (pos && typeof pos.fx === 'number') { aplica(); } addEventListener('resize', aplica);
  let arr = null, movido = false;
  boton.addEventListener('pointerdown', (e) => { if (e.button) return; const r = raiz.getBoundingClientRect(); arr = { dx: e.clientX - r.left, dy: e.clientY - r.top, x0: e.clientX, y0: e.clientY }; movido = false; try { boton.setPointerCapture(e.pointerId); } catch (x) { } });
  boton.addEventListener('pointermove', (e) => {
    if (!arr) return; if (!movido && Math.hypot(e.clientX - arr.x0, e.clientY - arr.y0) < 8) return;
    if (!movido) { movido = true; raiz.classList.add('arr'); raiz.classList.remove('abierto'); abierto = false; boton.setAttribute('aria-expanded', 'false'); emo('contenta'); }
    const c = coloca(e.clientX - arr.dx, e.clientY - arr.dy); pos = { fx: c.x / innerWidth, fy: c.y / innerHeight };
  });
  const suelta = () => { if (!arr) return; arr = null; raiz.classList.remove('arr'); if (movido) { try { localStorage.setItem('mx-pos', JSON.stringify(pos)); } catch (e) { } setTimeout(() => { movido = false; }, 0); } };
  boton.addEventListener('pointerup', suelta); boton.addEventListener('pointercancel', suelta);
  boton.onclick = () => { if (movido) return; abierto ? cierra() : abre(); }; cerrar.onclick = cierra;
  boton.addEventListener('keydown', (e) => { if (!e.key.startsWith('Arrow')) return; e.preventDefault(); const r = raiz.getBoundingClientRect(), d = e.shiftKey ? 80 : 24, c = coloca(r.left + (e.key === 'ArrowRight' ? d : e.key === 'ArrowLeft' ? -d : 0), r.top + (e.key === 'ArrowDown' ? d : e.key === 'ArrowUp' ? -d : 0)); pos = { fx: c.x / innerWidth, fy: c.y / innerHeight }; try { localStorage.setItem('mx-pos', JSON.stringify(pos)); } catch (x) { } });
  f.onsubmit = (e) => { e.preventDefault(); pregunta(inp.value); };
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && abierto) cierra(); });
  /* saluda una vez por visita, sin molestar */
  let visto = false; try { visto = sessionStorage.getItem('mx-g') === '1'; } catch (e) { }
  setTimeout(cargaMaui, 2500);
  if (!visto && innerWidth > 860) setTimeout(() => { if (abierto) return; globo.classList.add('on'); try { sessionStorage.setItem('mx-g', '1'); } catch (e) { } setTimeout(() => globo.classList.remove('on'), 7000); }, 5000);
})();
