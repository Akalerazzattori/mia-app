/* MiaLab: Maui, el asistente de la web. Está en todas las páginas, abajo a la derecha, y contesta dudas sobre los proyectos de MiaLab.
   Es también un ejemplo de lo que hacemos: un chatbot con IA a medida dentro de una web.
   Usa el cerebro de Mía por /api/pensar como invitado (tope diario por persona y global; el servidor ya lo controla). No guarda nada: la charla vive en esta pestaña.
   Docs: docs/WEB_MIALAB.md */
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
    '#mx *{box-sizing:border-box}#mx-b{display:block;width:116px;height:142px;padding:0;border:0;background:none;cursor:pointer;position:relative;touch-action:manipulation;filter:drop-shadow(0 6px 14px #0008)}' +
    '#mx-b canvas,#mx-b img{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none}' +
    '#mx-g{position:absolute;right:104px;bottom:44px;width:max-content;max-width:210px;padding:9px 13px;border-radius:16px 16px 4px 16px;background:#fbf1df;color:#06403f;font-weight:600;opacity:0;transform:translateY(6px);transition:opacity .4s,transform .4s;pointer-events:none}#mx-g.on{opacity:1;transform:none}' +
    '#mx-p{position:absolute;right:0;bottom:128px;width:min(380px,calc(100vw - 24px));height:min(520px,calc(100svh - 180px));display:none;flex-direction:column;border-radius:18px;background:#06403fF2;border:1px solid #e39a5588;box-shadow:0 12px 40px #000a;backdrop-filter:blur(8px);overflow:hidden}#mx.abierto #mx-p{display:flex}#mx.abierto #mx-g{opacity:0}' +
    '#mx-h{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid #e39a5555;font-weight:700}#mx-h small{font-weight:400;opacity:.75;display:block;font-size:12px}#mx-h button{margin-left:auto;background:none;border:0;color:inherit;font-size:22px;cursor:pointer;padding:2px 8px}' +
    '#mx-m{flex:1;overflow-y:auto;padding:12px 14px;display:flex;flex-direction:column;gap:9px}#mx-m p{margin:0;padding:9px 12px;border-radius:14px;max-width:88%;white-space:pre-wrap;word-wrap:break-word}' +
    '#mx-m .y{align-self:flex-end;background:#e39a55;color:#06403f;border-bottom-right-radius:4px}#mx-m .m{align-self:flex-start;background:#0a4f4d;border-bottom-left-radius:4px}#mx-m .n{align-self:center;font-size:12px;opacity:.7;background:none;text-align:center}' +
    '#mx-s{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 8px}#mx-s button{background:none;border:1px solid #e39a5599;color:inherit;border-radius:99px;padding:5px 11px;font-size:13px;cursor:pointer}' +
    '#mx-f{display:flex;gap:8px;padding:10px 12px;border-top:1px solid #e39a5555}#mx-f input{flex:1;min-width:0;padding:10px 12px;border-radius:12px;border:1px solid #e39a5588;background:#042f2e;color:inherit;font:inherit}#mx-f button{border:0;border-radius:12px;padding:0 14px;background:#fbf1df;color:#06403f;font-weight:700;cursor:pointer}' +
    '#mx-i{padding:0 14px 10px;font-size:11.5px;opacity:.65}@media(max-width:860px){#mx-b{width:92px;height:114px}#mx-g{right:84px;bottom:34px;max-width:170px}#mx-p{bottom:108px}}@media (prefers-reduced-motion:reduce){#mx-g{transition:none}}';
  const el = (t, id, c, tx) => { const e = document.createElement(t); if (id) e.id = id; if (c) e.className = c; if (tx) e.textContent = tx; return e; };
  const st = el('style'); st.textContent = css; document.head.append(st);
  const raiz = el('div', 'mx'), boton = el('button', 'mx-b'), globo = el('div', 'mx-g', '', '¿Dudas sobre MiaLab? Pregúntame'), panel = el('div', 'mx-p');
  boton.type = 'button'; boton.setAttribute('aria-label', 'Abrir el asistente Maui para preguntar sobre MiaLab'); globo.setAttribute('aria-hidden', 'true');
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Chat con Maui');
  const foto = new Image(); foto.src = A + 'img/robot.webp'; foto.alt = ''; boton.append(foto);
  const cab = el('div', 'mx-h'); const quien = el('div'); quien.innerHTML = 'Maui<small>Asistente de IA de MiaLab</small>';
  const cerrar = el('button', '', '', '×'); cerrar.type = 'button'; cerrar.setAttribute('aria-label', 'Cerrar el chat'); cab.append(quien, cerrar);
  const msgs = el('div', 'mx-m'); msgs.setAttribute('aria-live', 'polite');
  const sug = el('div', 'mx-s');
  const f = el('form', 'mx-f'), inp = el('input'); inp.type = 'text'; inp.maxLength = 400; inp.placeholder = 'Escribe tu pregunta…'; inp.setAttribute('aria-label', 'Tu pregunta'); inp.autocomplete = 'off';
  const env = el('button', '', '', 'Enviar'); env.type = 'submit'; f.append(inp, env);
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
  function cierra() { abierto = false; raiz.classList.remove('abierto'); boton.setAttribute('aria-expanded', 'false'); boton.focus(); }
  async function pregunta(q) {
    q = String(q || '').trim().slice(0, 400); if (!q || ocupado) return;
    ocupado = true; sug.replaceChildren(); inp.value = ''; pon(q, 'y'); hist.push({ role: 'user', content: q }); hist = hist.slice(-8);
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
    try { CARA && CARA.habla(true); clearTimeout(hablaT); hablaT = setTimeout(() => { try { CARA.habla(false); emo('contenta'); } catch (e) { } }, Math.min(6000, 700 + txt.length * 28)); } catch (e) { }
    ocupado = false;
  }
  boton.onclick = () => abierto ? cierra() : abre(); cerrar.onclick = cierra;
  f.onsubmit = (e) => { e.preventDefault(); pregunta(inp.value); };
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && abierto) cierra(); });
  /* saluda una vez por visita, sin molestar */
  let visto = false; try { visto = sessionStorage.getItem('mx-g') === '1'; } catch (e) { }
  setTimeout(cargaMaui, 2500);
  if (!visto && innerWidth > 860) setTimeout(() => { if (abierto) return; globo.classList.add('on'); try { sessionStorage.setItem('mx-g', '1'); } catch (e) { } setTimeout(() => globo.classList.remove('on'), 7000); }, 5000);
})();
