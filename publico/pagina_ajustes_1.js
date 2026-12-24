
(function () {
'use strict';
function $(i) { return document.getElementById(i); }
function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
var VUELTA = location.origin + location.pathname;

/* ---------- apartados: lista principal y una página por apartado (#cuenta, #cerebros…) ---------- */
var NOMBRES = { cuenta: 'Tu cuenta', plus: 'Mía Plus', cerebros: 'Cerebros y energía', conectores: 'Conectores', tu: 'Personalización', musica: 'Música de Mía', memoria: 'Memoria y datos', ayuda: 'Ayuda y denuncias', creador: 'Creador' };
var ICONO = { cuenta: 'cuenta', plus: 'plus', cerebros: 'cerebros', conectores: 'conectores', tu: 'personalizacion', musica: 'voz', memoria: 'memoria', ayuda: 'ayuda', creador: 'creador' };
function mostrar() {
  var h = location.hash.slice(1); if (!NOMBRES[h]) h = '';
  document.body.classList.toggle('en-pag', !!h);
  document.querySelectorAll('.pag').forEach(function (x) { x.classList.toggle('on', x.dataset.pag === h); });
  $('titulo').innerHTML = h ? '<img class="ti" src="iconos/' + ICONO[h] + '.webp" alt="">' + NOMBRES[h] : 'Tus ajustes';
  $('volver').querySelector('span').textContent = h ? 'Ajustes' : 'Volver a M.I.A.'; $('volver').href = h ? '#' : './';
  window.scrollTo(0, 0);
}
function ir(h) { if (location.hash !== '#' + h) location.hash = h; else mostrar(); }
window.addEventListener('hashchange', mostrar); mostrar();
// v170: la ayuda del iPhone (micrófono y sonido) solo se enseña en iPhone y iPad
if (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) $('ayIphone').hidden = false;
// v146: dentro del marco (abierto encima de la cara), «Volver a M.I.A.» cierra el marco en vez de cambiar de página
var EN_MARCO = false; try { EN_MARCO = window.parent !== window && window.parent.location.origin === location.origin; } catch (e) {}
$('volver').addEventListener('click', function (e) { if (EN_MARCO && $('volver').getAttribute('href') === './') { e.preventDefault(); parent.postMessage({ mia: 'cerrar-ajustes' }, location.origin); } });
// v170: dentro del marco, «Ver el tutorial» y «Responder unas preguntas» cierran Ajustes y lo abren en la app de detrás
// (antes se cargaba la app entera dentro del marco, se recargaba la de fuera y no salía nada)
document.addEventListener('click', function (e) {
  var a = e.target && e.target.closest && e.target.closest('a[href^="./#"]'); if (!a || !EN_MARCO) return;
  e.preventDefault(); parent.postMessage({ mia: 'cerrar-ajustes', ir: a.getAttribute('href').slice(3) }, location.origin);
});


// v219: la «i» abre y cierra el texto largo de al lado
document.addEventListener('click', function (e) {
  var b = e.target && e.target.closest && e.target.closest('.inf'); if (!b) return;
  e.preventDefault(); var m = $(b.dataset.i); if (!m) return;
  m.hidden = !m.hidden; b.setAttribute('aria-expanded', m.hidden ? 'false' : 'true');
});

/* ---------- v95: voz e idioma (antes en la pantalla de Mía) ---------- */
// mismos filtros que la cara (mia.html): sin voces de hombre ni de broma; la voz manda el idioma
var VOZ_RARA = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|deranged|hysterical|grandpa|grandma|eddy|reed|rocko|fred|junior|ralph|espeak/i;
var VOZ_HOMBRE = /\b(male|hombre|home|man|jorge|diego|juan|carlos|pablo|enrique|alvaro|álvaro|raul|raúl|jordi|pau|david|mark|daniel|alex|fred|tom|guy|george|arthur|oliver|james|ryan|thomas|rishi|aaron)\b|google uk english male|espeak|festival|mbrola/;
var REGION = { 'es-es': 'España', 'es-mx': 'México', 'es-us': 'EE. UU.', 'es-ar': 'Argentina', 'es-co': 'Colombia', 'es-cl': 'Chile', 'ca-es': '', 'en-us': 'EE. UU.', 'en-gb': 'Reino Unido', 'en-au': 'Australia', 'en-ie': 'Irlanda', 'en-in': 'India', 'en-za': 'Sudáfrica', 'en-ca': 'Canadá', 'en-nz': 'Nueva Zelanda' };
var PERFIL = { es: 'es-ES', ca: 'ca-ES', en: 'en-US' }, ROCIO = false, ACC = { acceso: false, hay: false };
function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k) || ''; if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return ''; } }
function vocesDe(l) {
  var vs = (('speechSynthesis' in window && speechSynthesis.getVoices()) || []).filter(function (v) { return v.lang.toLowerCase().replace('_', '-').indexOf(l) === 0 && !VOZ_RARA.test(v.name); }), vistos = {};
  vs = vs.filter(function (v) { var k = v.name + '|' + v.lang; if (vistos[k]) return false; vistos[k] = 1; return true; });
  var muj = vs.filter(function (v) { return !VOZ_HOMBRE.test(v.name.toLowerCase()); }); return muj.length ? muj : vs;
}
function nombreVoz(v) { var n = v.name.replace(/^(Microsoft|Google)\s+/, '').replace(/\s*-\s*(Spanish|Catalan|English).*$/i, '').replace(/\s*Online\s*\(Natural\)/i, ' (natural)').trim(), r = REGION[v.lang.toLowerCase().replace('_', '-')]; return n + (r ? ' · ' + r : ''); }
function pintarVoces() {
  var sel = $('vozSel'); if (!sel) return;
  var lg = (ls('mia_perfil') || 'es-ES').slice(0, 2); if (!PERFIL[lg]) lg = 'es';
  sel.innerHTML = '';
  ['es', 'ca', 'en'].forEach(function (l) {
    var g = document.createElement('optgroup'); g.label = { es: 'Español', ca: 'Català', en: 'English' }[l];
    if (l === 'es' && window.VozPiper) { var o = document.createElement('option'); o.value = 'es|piper:rocio'; o.textContent = 'Rocío (andaluz)'; g.appendChild(o); }
    var vs = vocesDe(l).sort(function (a, b) { return a.name.localeCompare(b.name); });
    vs.forEach(function (v) { var o = document.createElement('option'); o.value = l + '|' + v.name; o.textContent = nombreVoz(v); g.appendChild(o); });
    if (!vs.length) { var o2 = document.createElement('option'); o2.value = l + '|'; o2.textContent = g.label + ' · voz del aparato'; g.appendChild(o2); }
    sel.appendChild(g);
  });
  var el = ls('mia_voz_' + lg), quiere = lg + '|' + el;
  sel.value = quiere; if (sel.value !== quiere) sel.value = (sel.querySelector('optgroup:nth-child(' + (['es', 'ca', 'en'].indexOf(lg) + 1) + ') option') || {}).value || '';
}
function avisoVoz(t, bien) { $('vozOk').className = bien ? 'ok' : 'av'; $('vozOk').textContent = t; }
var MSG_VOZ = { sin_sesion: 'Tu sesión ha caducado: vuelve a entrar y prueba otra vez.', sin_permiso: 'Ahora mismo no puedo bajar a Rocío. Prueba más tarde; sigues con tu voz de siempre.',
  no_hay: 'Rocío todavía no está disponible. Prueba más tarde.', demasiadas: 'Rocío ya se ha bajado varias veces desde este aparato o esta cuenta: prueba mañana.', red: 'No he podido bajar a Rocío (¿sin internet?). Prueba otra vez.', corrupta: 'La descarga de Rocío ha salido mal. Prueba otra vez.' };
var BAJANDO = false;
$('vozSel').onchange = function () {
  var x = this.value.split('|'), l = x[0], val = x.slice(1).join('|');
  function fija() { ls('mia_perfil', PERFIL[l]); if (val) ls('mia_voz_' + l, val); else ls('mia_voz_' + l, null); }
  if (val === 'piper:rocio' && !ROCIO) {   // se baja sola, es gratis para todos
    if (BAJANDO) { pintarVoces(); return; }
    if (!ACC.acceso) { avisoVoz(MSG_VOZ[ACC.motivo === 'sin_sesion' ? 'sin_sesion' : 'sin_permiso'], false); pintarVoces(); return; }
    if (!ACC.hay) { avisoVoz(MSG_VOZ.no_hay, false); pintarVoces(); return; }
    BAJANDO = true; $('vozSel').disabled = true; avisoVoz('Bajando a Rocío… 0 %', true);
    VozPiper.bajar('rocio', function (n) { avisoVoz('Bajando a Rocío… ' + n + ' %', true); }).then(function () {
      ROCIO = true; fija(); avisoVoz('✓ Rocío está lista en este aparato. Vuelve a Mía para oírla.', true);
    }, function (e) { avisoVoz(MSG_VOZ[e && e.codigo] || MSG_VOZ.red, false); }).then(function () { BAJANDO = false; $('vozSel').disabled = false; pintarVoces(); });
    return;
  }
  fija(); avisoVoz('✓ Guardada', true);
  try { if (val && val.indexOf('piper:') !== 0) { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance({ es: 'Hola, así sueno ahora.', ca: 'Hola, ara sono així.', en: 'Hi, this is how I sound now.' }[l]); var v = vocesDe(l).filter(function (z) { return z.name === val; })[0]; if (v) { u.voice = v; u.lang = v.lang; } speechSynthesis.speak(u); } } catch (e) {}
};
if ('speechSynthesis' in window) { try { speechSynthesis.onvoiceschanged = pintarVoces; } catch (e) {} }
function mirarRocio() { if (!window.VozPiper) { pintarVoces(); return Promise.resolve(false); } return Promise.all([VozPiper.hay('rocio'), VozPiper.acceso('rocio')]).then(function (r) { ROCIO = r[0]; ACC = r[1]; pintarVoces(); return r[0]; }); }
mirarRocio();

/* ---------- v95: modo privado (antes era el botón 🔒 de la pantalla de Mía) ---------- */
// v170: UN solo interruptor (antes había dos que eran el mismo al revés: «Modo privado» y «Dejar que Mía pregunte a la nube»).
// Encendido = solo Pony en este aparato. Apagarlo aquí, leyendo lo que sale a la nube, es dar el permiso de nube (queda con la cuenta).
function pintarPrivado() { var p = MEM.get('privado', { local: false, sin_memoria: false }) || {}, pn = MEM.get('permiso_nube', null); $('privado').checked = !!p.local || pn === false; $('sinMem').checked = !!p.sin_memoria; $('sinMemW').hidden = !$('privado').checked; pintarBuscaPriv();
  $('privNota').textContent = !$('privado').checked && pn !== true && CUENTA.invitado() ? 'Aún no has dicho si Mía puede usar la nube: te lo preguntará la primera vez que la necesite.' : ''; }
function pintarBuscaPriv() { var on = $('privado').checked; $('buscaPrivW').hidden = !on; if (!on) $('buscaPrivAviso').hidden = true; if ($('buscaPrivAviso').hidden) $('buscaPriv').checked = MEM.get('busca_privada', false) === true; }
// v172: apagado de fábrica; al encender se explica y solo vale con «Sí, activar»
$('buscaPriv').onchange = function () { if (this.checked) { $('buscaPrivAviso').hidden = false; } else { MEM.set('busca_privada', false); $('buscaPrivAviso').hidden = true; } };
$('buscaPrivSi').onclick = function () { MEM.set('busca_privada', true); $('buscaPrivAviso').hidden = true; pintarBuscaPriv(); };
$('buscaPrivNo').onclick = function () { $('buscaPrivAviso').hidden = true; $('buscaPriv').checked = false; };
function ponerPrivado() { var on = $('privado').checked; MEM.set('privado', { local: on, sin_memoria: !!(on && $('sinMem').checked) }); if (!on) MEM.set('permiso_nube', true); pintarPrivado(); }
// «Ayudar a mejorar a Mía»: un interruptor (apagado de fábrica). Con él encendido, el candado se llama «Solo Mini Pony» (no «privado»: Mía Lab puede leerlo)
function pintarMejora() {
  var inv = CUENTA.invitado(), menor = CUENTA.mejora.menor(), on = !inv && !menor && MEM.get('permiso_mejora', null) === true;
  $('permMejora').checked = on; $('permMejora').disabled = inv || menor; $('mejoraMas').hidden = !on;
  $('permEntrenar').checked = MEM.get('permiso_entrenar', true) !== false;
  $('mejoraNo').hidden = !(inv || menor); $('mejoraNo').textContent = menor ? 'Esta ayuda es solo para mayores de 18 años.' : inv ? 'Para ayudar a mejorar a Mía hace falta una cuenta.' : '';
  $('privTit').textContent = on ? '🔒 Solo Mini Pony (el candado).' : '🔒 Modo privado (el candado).';
  $('privMej').textContent = on ? 'Mía Lab puede revisar estas charlas para mejorar a Mía (lo permites en «Ayudar a mejorar a Mía»). No van a otras empresas ni a internet.' : '';
  if (on) CUENTA.mejora.mio().then(function (d) { $('mejoraInfo').textContent = 'Mía Lab guarda ahora ' + (d.n || 0) + ' mensajes tuyos para mejorar a Mía (se borran solos a los 12 meses).'; }, function () { $('mejoraInfo').textContent = ''; });
}
$('permMejora').onchange = function () {
  var on = this.checked;
  if (!on && confirm('Mía Lab deja de guardar tus conversaciones desde ahora.\n\n¿Quieres borrar también lo que ya guarda?')) CUENTA.mejora.borrar().catch(function () {});
  CUENTA.mejora.poner(on, on ? true : undefined); pintarMejora();
};
$('permEntrenar').onchange = function () { MEM.set('permiso_entrenar', this.checked); };
$('mejoraBorrar').onclick = function () { if (!confirm('¿Borrar lo que Mía Lab guarda de ti para mejorar a Mía? No se puede deshacer.')) return; var b = this; b.disabled = true; CUENTA.mejora.borrar().then(function () { b.disabled = false; pintarMejora(); }, function (e) { b.disabled = false; alert('No se ha podido: ' + e.message); }); };
window.addEventListener('mia-mejora', function () { try { pintarMejora(); } catch (e) {} });
$('privado').onchange = ponerPrivado; $('sinMem').onchange = ponerPrivado;
MEM.listo.then(pintarPrivado);

/* ---------- v95: Creador (oculto: 5 toques en la versión de abajo) ---------- */
/* v105: apariencia de Mía (la cara de siempre o Maui). La app lo lee al volver a ella. */
(function () { var s = $('aparSel'); if (!s) return; var lig = false; try { lig = localStorage.getItem('mia_ligera') === '1' && ls('mia_apariencia') !== 'maui'; } catch (e) {}
  s.value = ls('mia_apariencia') === 'aura' ? 'aura' : ls('mia_apariencia') === 'mia' || lig ? 'mia' : 'maui';   // v225: aura galáctica (tercera)
  try { if (ls('mia_apariencia') === 'aura' && localStorage.getItem('mia_aura_sin') === '1') $('aparOk').textContent = 'Este aparato no puede dibujar el aura galáctica: ahora ves a Maui.'; } catch (e) {} if (lig) $('aparOk').textContent = 'Tu aparato iba justo con Maui y he puesto la cara de ojos, que es más ligera. Puedes volver a elegir Maui cuando quieras.';   // v118: Maui por defecto
  s.onchange = function () { ls('mia_apariencia', s.value === 'mia' ? 'mia' : s.value === 'aura' ? 'aura' : 'maui'); try { localStorage.removeItem('mia_ligera'); if (s.value === 'aura') localStorage.removeItem('mia_aura_sin'); } catch (e) {} $('aparOk').textContent = '✓ Guardado: la verás al volver a Mía'; }; })();
function creador() { return ls('mia_creador') === '1'; }
function pintarCreador() {
  var c = creador(); $('m-creador').hidden = !c; $('crCerrado').hidden = c; $('crAbierto').hidden = !c;
  if (!c) return;
  var pz = parseFloat(ls('mia_pausa')) || 2; $('crPausa').value = pz; $('crPausaV').textContent = pz + ' s';
  if (!window.VozPiper) { $('rocioEst').textContent = 'Este aparato no puede usar voces Piper.'; return; }
  mirarRocio().then(function (h) { $('rocioEst').innerHTML = h ? '<span class="ok">✓ Instalada en este aparato.</span> Se elige en Personalización.' : 'No está en este aparato.'; $('rocioBorrar').hidden = !h; });
}
var toques = [];
$('ver').addEventListener('click', function () { var t = Date.now(); toques = toques.filter(function (x) { return t - x < 3000; }); toques.push(t); if (toques.length >= 5) { toques = []; ir('creador'); } });
$('crEntrar').onclick = function () {
  // auditoría 19/12 (M2): la clave maestra ya no se escribe en la app pública; vale haber entrado antes al Panel en este aparato
  $('crRes').textContent = 'Comprobando…';
  fetch('/api/admin/resumen', { credentials: 'same-origin' }).then(function (r0) {
    if (r0.ok) { ls('mia_creador', '1'); $('crRes').textContent = ''; return pintarCreador(); }
    $('crRes').textContent = r0.status === 404 ? 'Aquí no hay Panel. Abre /admin (te lleva a la dirección segura) y entra allí con tu Google y tu clave.' : 'Primero entra en el Panel del Creador (/admin) con tu Google y tu clave, en este mismo aparato; después vuelve aquí.';
  }).catch(function () { $('crRes').textContent = 'Sin conexión: no se puede comprobar.'; });
};
$('crSalir').onclick = function () { ls('mia_creador', null); pintarCreador(); ir(''); };
$('crPausa').oninput = function () { $('crPausaV').textContent = this.value + ' s'; ls('mia_pausa', this.value); };
$('rocioArch').onchange = function () {
  var f = this.files; if (!f || !f.length) return; $('rocioRes').textContent = 'Guardando la voz en este aparato…';
  VozPiper.instalar('rocio', f).then(function () { $('rocioRes').textContent = '✓ Voz de Rocío guardada en este aparato.'; pintarCreador(); })
    .catch(function (e) { $('rocioRes').textContent = 'No he podido guardarla: ' + ((e && e.message) || e); });
  this.value = '';
};
$('rocioBorrar').onclick = function () {
  VozPiper.borrar('rocio').then(function () { if (ls('mia_voz_es').indexOf('piper:') === 0) ls('mia_voz_es', null); $('rocioRes').textContent = 'Quitada de este aparato.'; pintarCreador(); });
};
pintarCreador();

/* ---------- cerebros ---------- */
function pintarCerebros() {
  var h = '';
  ['mia'].concat(CONEX.LISTA).forEach(function (p) {
    var I = CONEX.INFO[p], on = CONEX.activo(p);
    if (p === 'mia') { var c = CUENTA.cerebro(); h += '<div class="cere"><b>' + esc(I.nombre) + '</b> ' + (on ? '<span class="ok">✓ incluido</span>' : '<span class="av">sin respuestas hoy</span>') +
      '<div class="peq">' + esc(I.nota) + (c ? ' Hoy: ' + c.usadas + ' de ' + c.tope + '.' : '') + '</div>' + (on ? '<div class="fila"><button data-probar="mia">Probar</button></div>' : '') + '<div class="res" id="r_mia"></div></div>'; return; }
    h += '<div class="cere"><b>' + esc(I.nombre) + '</b> ' + (on ? '<span class="ok">✓ conectado</span>' : '<span class="peq">sin conectar</span>') + '<div class="peq">' + esc(I.nota) + '</div>';
    if (p === 'openrouter') h += on ? '' : '<div class="fila"><button class="pri" data-or="1">Conectar con un clic</button></div><div class="peq">Te lleva a OpenRouter: entra o crea tu cuenta (gratis, sin tarjeta), pulsa «Authorize» y vuelves aquí ya conectada.</div>';
    if (p === 'gemini' && !on) h += '<details><summary>Conectar paso a paso (2 minutos)</summary><ol>' +
      '<li>Abre <a href="' + I.web + '" target="_blank" rel="noopener">Google AI Studio</a> y entra con tu cuenta de Google.</li>' +
      '<li>Pulsa <b>«Create API key»</b> (Crear clave). Si te pregunta por un proyecto, elige el que salga o «Create project».</li>' +
      '<li>Pulsa <b>copiar</b> junto a la clave (empieza por <code>AIza</code>).</li>' +
      '<li>Vuelve aquí, pégala abajo y pulsa <b>Guardar</b>. No hace falta tarjeta.</li></ol>' +
      '<div class="fila"><input type="password" id="k_gemini" placeholder="Pega aquí la clave (AIza…)" autocomplete="off" style="flex:1"><button class="pri" data-guardar="gemini">Guardar</button></div></details>';
    if (p === 'groq' && !on) h += '<details><summary>Conectar paso a paso (2 minutos)</summary><ol>' +
      '<li>Abre <a href="' + I.web + '" target="_blank" rel="noopener">la consola de Groq</a> y entra (con Google, GitHub o tu correo). Es gratis y sin tarjeta.</li>' +
      '<li>Pulsa <b>«Create API Key»</b>, ponle de nombre «Mía» y pulsa <b>Submit</b>.</li>' +
      '<li>Pulsa <b>copiar</b> (la clave empieza por <code>gsk_</code>; solo se enseña una vez).</li>' +
      '<li>Vuelve aquí, pégala abajo y pulsa <b>Guardar</b>.</li></ol>' +
      '<div class="fila"><input type="password" id="k_groq" placeholder="Pega aquí la clave (gsk_…)" autocomplete="off" style="flex:1"><button class="pri" data-guardar="groq">Guardar</button></div></details>';
    if (p === 'deepseek' && !on) h += '<details><summary>Conectar paso a paso (de pago, con tu clave)</summary><ol>' +
      '<li>Abre <a href="' + I.web + '" target="_blank" rel="noopener">la plataforma de DeepSeek</a>, crea cuenta y añade saldo (tú pagas; es muy barato).</li>' +
      '<li>Pulsa <b>«Create new API key»</b> y copia la clave (empieza por <code>sk-</code>; solo se enseña una vez).</li>' +
      '<li>Vuelve aquí, marca el aviso, pega la clave y pulsa <b>Guardar</b>.</li></ol>' +
      '<label class="sw"><input type="checkbox" id="aviso_deepseek"><span><b>Entiendo que lo que pregunte irá a servidores de DeepSeek en China</b>, que puede usarlo para mejorar su servicio y que esto NO es privado. Para charlas con datos personales, mejor otro cerebro o el 🔒 Modo privado.</span></label>' +
      '<div class="fila"><input type="password" id="k_deepseek" placeholder="Pega aquí la clave (sk-…)" autocomplete="off" style="flex:1"><button class="pri" data-guardar="deepseek">Guardar</button></div></details>';
    if (p === 'pollinations') h += '<label class="sw"><input type="checkbox" data-poll="1"' + (on ? ' checked' : '') + '><span>Usar Pollinations como último recurso (antes de Pony)</span></label>';
    if (on) h += '<div class="fila"><button data-probar="' + p + '">Probar</button>' + (p !== 'pollinations' ? '<button data-quitar="' + p + '">Desconectar</button>' : '') + '</div>';
    h += '<div class="res" id="r_' + p + '"></div></div>';
  });
  $('cerebros').innerHTML = h;
}
$('cerebros').addEventListener('click', function (ev) {
  var b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.or) { b.textContent = 'Abriendo OpenRouter…'; CONEX.orEmpezar(VUELTA).catch(function (e) { $('r_openrouter').textContent = '✗ ' + e.message; }); }
  if (b.dataset.guardar) { var v = $('k_' + b.dataset.guardar).value.trim(); if (!v) return;
    if (b.dataset.guardar === 'deepseek' && !$('aviso_deepseek').checked) { $('r_deepseek').textContent = '✗ Marca antes el aviso: lo que preguntes irá a servidores en China.'; return; } CONEX.poner(b.dataset.guardar, v); pintarCerebros(); probar(b.dataset.guardar); }
  if (b.dataset.quitar) { if (confirm('¿Desconectar ' + CONEX.INFO[b.dataset.quitar].nombre + '? Se borra su clave de tu cuenta y de tus aparatos.')) { CONEX.poner(b.dataset.quitar, ''); pintarCerebros(); pintarEstado(); } }
  if (b.dataset.probar) probar(b.dataset.probar);
});
$('cerebros').addEventListener('change', function (ev) { if (ev.target.dataset.poll) { CONEX.poner('pollinations', ev.target.checked); pintarCerebros(); pintarEstado(); } });
function probar(p) {
  var r = $('r_' + p); if (r) r.textContent = 'Probando…';
  return PONY.preguntar('Di hola en una frase corta.', 'es', '', { test: 1, solo: p }).then(function (x) {
    var t = x.reply ? '✓ Funciona: «' + x.reply + '»' : '✗ No contesta: ' + ((x.detalle || [x.error]).join(' · '));
    if (r) { r.textContent = t; r.className = 'res ' + (x.reply ? 'ok' : 'mal'); } pintarEstado(); return p + ': ' + t;
  });
}
$('probarTodos').onclick = function () {
  var ps = CONEX.activos(); if (!ps.length) { $('probarRes').textContent = 'Aún no has conectado ningún cerebro.'; return; }
  $('probarRes').textContent = 'Probando…'; var out = [];
  ps.reduce(function (pr, p) { return pr.then(function () { return probar(p).then(function (t) { out.push(t); $('probarRes').textContent = out.join('\n'); }); }); }, Promise.resolve());
};

/* ---------- energía ---------- */
function pintarEstado() {
  var e = PONY.energia(), L = [];
  $('energiaSimple').textContent = e.sin ? 'Sin cerebro: contesta Pony, que sabe lo básico.' : e.todos ? 'Se ha acabado por hoy: contesta Pony' + (e.vuelve ? ' hasta las ' + e.vuelve : '') + '.' :
    e.pct === null ? 'Aún aprendiendo cuánto aguantan tus cerebros.' : e.pct + '% · te quedan unas ' + (e.quedan || 0) + ' respuestas hoy.';
  if (e.sin) L.push('Sin cerebros conectados: contesta Pony.');
  else if (e.pct === null) L.push('⚡ Energía: aún aprendiendo. Necesito ver un día en que se acabe el cupo para saber cuánto aguanta.');
  else L.push('⚡ Energía ahora: ' + e.pct + '%' + (e.quedan ? ' (~' + e.quedan + ' respuestas)' : '') + ' · estimación ' + e.conf);
  if (e.sinCap && e.sinCap.length && e.pct !== null) L.push('   (ese % solo cuenta los cerebros cuyo cupo ya conozco; de ' + e.sinCap.join(', ') + ' aún no sé cuánto aguantan, así que no entran)');
  PONY.estado().forEach(function (s) {
    if (!s.conectado) return;
    var t = '  ' + s.nombre + ': hoy ' + s.hoy + (s.cap.cap ? ' de ~' + s.cap.cap + ' (' + s.cap.conf + ')' : '') + (s.cap.suele ? ' · suele agotarse sobre las ' + s.cap.suele : '');
    if (s.espera) t += ' · ⏸ ' + s.espera; else t += ' · activo';
    t += '\n     hoy: ' + (s.ok || 0) + ' bien, ' + (s.e429 || 0) + ' avisos de límite (429), ' + (s.otros || 0) + ' otros fallos'; if (s.err) t += '\n     último fallo' + (s.errHace ? ' (hace ' + s.errHace + ')' : '') + ': ' + s.err;
    L.push(t);
  });
  $('estado').textContent = L.join('\n');
}
$('copiarEstado').onclick = function () { var t = $('estado').textContent; function ok() { $('copiadoEstado').textContent = 'Copiado'; } try { navigator.clipboard.writeText(t).then(ok, function () { $('copiadoEstado').textContent = 'No se pudo copiar: selecciónalo a mano'; }); } catch (e) { $('copiadoEstado').textContent = 'No se pudo copiar: selecciónalo a mano'; } };
$('olvidar').onclick = function () { PONY.olvidarEsperas(); pintarEstado(); };

/* ---------- tú ---------- */
function lista(id, items, borrar) {
  $(id).innerHTML = items.length ? items.map(function (t, i) { return '<li><span>' + esc(t) + '</span><button data-i="' + i + '" title="Borrar">✕</button></li>'; }).join('') : '<li class="peq">Nada todavía.</li>';
  $(id).onclick = function (ev) { var b = ev.target.closest('button'); if (b) { borrar(+b.dataset.i); pintarTu(); } };
}
function pintarTu() {
  $('nombre').value = PONY.nombre(); $('ficha').value = MEM.get('ficha', '');
  lista('hechos', PONY.hechos(), function (i) { var h = PONY.hechos(); h.splice(i, 1); MEM.set('hechos', h); });
  var vs = PONY.vetos(); lista('vetos', vs.map(function (v) { return v.texto || v.palabras.join(' '); }), function (i) { vs.splice(i, 1); MEM.set('vetos', vs); });
  lista('prefs', PONY.prefs(), function (i) { var p = PONY.prefs(); p.splice(i, 1); MEM.set('prefs', p); });
  var d = MEM.get('diario', {}), r = MEM.get('reflex', {}), ks = Object.keys(d).sort().reverse().slice(0, 7);
  $('diario').textContent = (r.habitos ? 'Costumbres: ' + r.habitos + '\n' : '') + (ks.length ? ks.map(function (k) { return k.slice(8, 10) + '/' + k.slice(5, 7) + ': ' + d[k]; }).join('\n') : 'Aún no hay diario (se escribe solo con lo que hablas cada día).') + (r.notas ? '\nÚltima reflexión: ' + r.notas.join(' ') : '');
}
$('gNombre').onclick = function () { if (PONY.ponerNombre($('nombre').value)) { this.textContent = 'Guardado ✓'; } };
$('gFicha').onclick = function () { MEM.set('ficha', $('ficha').value.slice(0, 2500)); $('fichaOk').textContent = 'Guardado ✓'; };
$('reflex').onclick = function () { PONY.reflexionar(true).then(pintarTu); };

/* ---------- memoria ---------- */
function pintarMem() {
  MEM.contar().then(function (c) {
    var f = c.fuentes, partes = Object.keys(f).map(function (k) { return ({ mia: 'con Mía', chatgpt: 'de ChatGPT', claude: 'de Claude', texto: 'de textos' }[k] || k) + ': ' + f[k]; });
    $('memInfo').textContent = c.total + ' mensajes en tu memoria' + (partes.length ? ' (' + partes.join(' · ') + ')' : '') + (MEM.modo() !== 'idb' ? ' · ⚠ este navegador no deja guardar conversaciones largas' : '');
  });
  $('nube').checked = MEM.get('recuerdos_nube', true) !== false;
}
$('nube').onchange = function () { MEM.set('recuerdos_nube', this.checked); };
// v150: permisos de nube y de salud (los pide la cara la primera vez; aquí se cambian)
function pintarPermisos() { $('permSalud').checked = MEM.get('permiso_salud', null) === true; }
MEM.listo.then(pintarPermisos);
$('permSalud').onchange = function () { MEM.set('permiso_salud', this.checked); };
$('zip').onchange = function () {
  var f = this.files[0]; if (!f) return; var t0 = Date.now();
  $('zipRes').textContent = 'Leyendo ' + f.name + ' (' + Math.round(f.size / 1048576) + ' MB)… no cierres esta página.';
  IMPORTAR.importar(f, function (s) { $('zipRes').textContent = 'Leyendo… ' + s.conv + ' conversaciones, ' + s.n + ' mensajes'; })
    .then(function (inf) { $('zipRes').textContent = '✓ Hecho en ' + Math.round((Date.now() - t0) / 1000) + ' s: ' + inf; pintarMem(); })
    .catch(function (e) { $('zipRes').textContent = '✗ ' + ((e && e.message) || e); });
};
$('borrar').onclick = function () {
  if (!confirm('¿Borrar TODA tu memoria de M.I.A. (conversaciones, lo que sabe de ti y preferencias) en tu cuenta y en todos tus aparatos? Tus conexiones a cerebros se quedan. No se puede deshacer.')) return;
  if (!confirm('¿Seguro? Si quieres, antes descarga tus datos.')) return;
  if (!CUENTA.invitado() && !$('passMem').hidden && !$('passMem').value) { alert('Escribe tu contraseña para confirmar el borrado.'); return; }
  var cx = CONEX.exportar();
  (CUENTA.invitado() ? Promise.resolve() : CUENTA.borrarMemoria($('passMem').value)).then(function () { return MEM.borrarTodo(); }).then(function () { CONEX.importar(cx, true); location.reload(); }, function (e) { alert('No se ha podido: ' + e.message); });
};

/* ---------- copia ---------- */
$('exportar').onclick = function () {
  $('copiaRes').textContent = 'Preparando…';
  MEM.exportar($('conClaves').checked).then(function (o) {
    var b = new Blob([JSON.stringify(o)], { type: 'application/json' }), a = document.createElement('a'), d = new Date();
    a.href = URL.createObjectURL(b); a.download = 'mia-copia-' + d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '.json';
    document.body.appendChild(a); a.click(); a.remove(); $('copiaRes').textContent = '✓ Copia descargada (' + o.mensajes.length + ' mensajes).';
  });
};
$('restaurar').onchange = function () {
  var f = this.files[0]; if (!f) return; $('copiaRes').textContent = 'Restaurando…';
  f.text().then(function (t) { return MEM.importarCopia(JSON.parse(t)); }).then(function (n) { $('copiaRes').textContent = '✓ Copia restaurada (' + n + ' mensajes nuevos).'; pintarTodo(); })
    .catch(function (e) { $('copiaRes').textContent = '✗ ' + ((e && e.message) || e); });
};

/* ---------- conectores ---------- */
function pintarConectores() {
  var h = '';
  CONECTORES.LISTA.forEach(function (k) {
    var on = CONECTORES.activo(k.id), extra = '';
    if (k.google && on) { var t = ACCESO.pase(k.google); extra = t ? '<div class="peq ok">✓ Permiso de Google activo en este aparato</div>' : '<div class="fila"><button class="pri" data-pase="' + k.id + '">Dar permiso a Google</button></div>'; }
    h += '<label class="con"><span class="ic">' + k.icono + '</span><span class="tx"><b>' + esc(k.nombre) + '</b>' + (k.red ? '' : ' <span class="peq ok">sin internet</span>') +
      ' <button type="button" class="inf" data-i="cm_' + k.id + '" aria-expanded="false" aria-label="Más información" title="Más información">i</button>' +
      '<div class="peq">' + esc(k.que) + '</div><div class="mas sale" id="cm_' + k.id + '" hidden>Qué sale: ' + esc(k.salen) + '</div>' + extra + '<div class="res" id="cr_' + k.id + '"></div></span>' +
      '<input type="checkbox" data-con="' + k.id + '"' + (on ? ' checked' : '') + '></label>';
  });
  $('conectores').innerHTML = h;
  ACCESO.estado().then(function (e) { if (!e.google) { var b = document.querySelector('[data-pase]'); if (b) { b.disabled = true; $('cr_' + b.dataset.pase).textContent = 'Google aún no está activado en M.I.A.'; } } });
}
$('conectores').addEventListener('change', function (ev) { var i = ev.target.dataset.con; if (!i) return; CONECTORES.poner(i, ev.target.checked); pintarConectores(); });
$('conectores').addEventListener('click', function (ev) {
  var id = ev.target.dataset && ev.target.dataset.pase; if (!id) return; ev.preventDefault();
  ACCESO.pedirPase(CONECTORES.INFO[id].google, (CUENTA.datos() || {}).email).then(pintarConectores, function (e) { $('cr_' + id).textContent = '✗ ' + e.message; });
});

/* ---------- cuenta ---------- */
function pintarCuenta() {
  var d = CUENTA.datos(), c = CUENTA.cerebro(), u = CUENTA.ultima();
  $('sincro').hidden = $('salir').hidden = $('entrarInv').hidden = false;
  if (CUENTA.invitado()) { $('cuentaInfo').textContent = 'Estás probando sin cuenta: tu memoria y tus conversaciones se guardan solo en este aparato. Lo que Mía no sabe contestar sola se pregunta a su cerebro en la nube (Cloudflare), que no lo guarda.' + (c ? '\nCerebro de M.I.A. hoy: ' + c.usadas + ' de ' + c.tope + ' respuestas.' : '') + '\nCrea tu cuenta para guardar tu memoria y tenerla en todos tus aparatos (lo de aquí se conserva).';
    $('sincro').hidden = $('salir').hidden = $('detBorrar').hidden = true; return; }
  $('entrarInv').hidden = true;
  if (!d) { $('cuentaInfo').textContent = 'Sin conexión: M.I.A. funciona con lo que hay en este aparato y subirá los cambios al volver internet.'; return; }
  $('cuentaInfo').textContent = d.email + (d.nombre ? ' · ' + d.nombre : '') + '\nPlan: ' + ({ prueba: 'prueba', gratis: 'gratis', plus: 'Plus' }[d.plan] || d.plan) +
    (c ? ' · cerebro de M.I.A. hoy: ' + c.usadas + ' de ' + c.tope : '') +
    '\nÚltima sincronización: ' + (u.t ? new Date(u.t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : 'todavía no') + (u.error ? ' · ⚠ ' + u.error : ' ✓');
}
$('sincro').onclick = function () { this.textContent = 'Sincronizando…'; var b = this; CUENTA.sincronizar().then(function () { b.textContent = 'Sincronizar ahora'; pintarTodo(); }); };
$('salirTodas').onclick = function () { if (confirm('¿Cerrar la sesión en TODOS tus aparatos (también en este)? Tu memoria se queda en tu cuenta.')) CUENTA.salirTodas(); };
$('salir').onclick = function () { if (confirm('¿Cerrar sesión? Tu memoria se queda en tu cuenta y se borra de este aparato.')) CUENTA.salir(); };
function pintarCuentaGoogle() {
  var d = CUENTA.datos(); if (!d) return;
  $('avisoPrestada').hidden = !CUENTA.clavesPrestadas();
  var soloG = d.tieneClave === false;
  $('passMem').hidden = soloG;
  $('detClave').hidden = !soloG; $('filaPassBorrar').hidden = soloG; $('gBorrar').hidden = !soloG;
  $('borrarComo').textContent = soloG ? 'Confirma con Google para borrarla.' : 'Escribe tu contraseña para confirmarlo.';
  if (!soloG) return;
  ACCESO.botonGoogle($('gBorrar'), 'borrar', 'continue_with');
  $('detClave').ontoggle = function () { if (this.open && !CRED_CLAVE) ACCESO.botonGoogle($('gClave'), 'clave', 'continue_with'); };
}
var CRED_CLAVE = '';
$('guardarClave').onclick = function () {
  var a = $('np1').value, b = $('np2').value;
  if (a.length < 8) { $('claveRes').textContent = 'La contraseña tiene que tener al menos 8 caracteres.'; return; }
  if (a !== b) { $('claveRes').textContent = 'Las dos contraseñas no coinciden.'; return; }
  $('claveRes').textContent = 'Guardando…';
  CUENTA.google(CRED_CLAVE, { nueva: a }).then(function () { return CUENTA.yo(); }).then(function () { CRED_CLAVE = ''; $('claveP2').hidden = true; $('claveRes').textContent = '✓ Hecho: ya puedes entrar también con tu correo y contraseña.'; pintarTodo(); },
    function (e) { $('claveRes').textContent = '✗ ' + e.message; });
};
// vuelta de Google (borrar la cuenta o ponerle contraseña)
function vueltaGoogle(V) {
  if (!V || V.espera) return;
  ir('cuenta');
  if (V.error) { $('borrarRes').textContent = '✗ ' + V.error; return; }
  if (V.accion === 'clave') { CRED_CLAVE = V.cred; $('detClave').open = true; $('gClave').hidden = true; $('claveP2').hidden = false; $('detClave').scrollIntoView({ block: 'center' }); }
  if (V.accion === 'borrar') setTimeout(function () {
    if (!confirm('Última pregunta: ¿borrar tu cuenta de M.I.A. para siempre?')) return;
    CUENTA.borrarCuenta(null, V.cred).then(function () { location.replace('entrar.html'); }, function (e) { $('borrarRes').textContent = '✗ ' + e.message; });
  }, 300);
}
$('borrarCuenta').onclick = function () {
  var p = $('passBorrar').value; if (!p) { $('borrarRes').textContent = 'Escribe tu contraseña.'; return; }
  if (!confirm('Última pregunta: ¿borrar tu cuenta de M.I.A. para siempre?')) return;
  CUENTA.borrarCuenta(p).then(function () { location.replace('entrar.html'); }, function (e) { $('borrarRes').textContent = '✗ ' + e.message; });
};

function pintarMenu() {
  var d = CUENTA.datos(), c = CUENTA.cerebro(), e = PONY.energia();
  if (d) $('m-cuenta').textContent = d.email; else if (CUENTA.invitado()) $('m-cuenta').textContent = 'Sin cuenta: crear cuenta o entrar';
  $('m-cerebros').textContent = e.sin ? 'Contesta Pony' : e.todos ? 'Agotado por hoy: contesta Pony' : e.pct === null ? 'Aprendiendo cuánto aguantan' : '⚡ ' + e.pct + '% hoy';
  $('regaloTxt').textContent = c && c.tope > 0 ? c.tope + ' respuestas avanzadas al día (hoy llevas ' + c.usadas + ') para charlas más difíciles. Cuando se acaban, Mía sigue con sus respuestas básicas, dentro de tu aparato. Para más, ✨ Mía Plus.' : 'ahora no viene incluido: contesta Pony o tus propios cerebros.';
}
function pintarPlus() {
  var c = CUENTA.cerebro(), inv = CUENTA.invitado(), ya = MEM.get('plus_aviso', null);
  $('plusHoy').textContent = c && c.tope ? 'hoy te quedan ' + Math.max(0, c.tope - c.usadas) + ' de ' + c.tope + ' respuestas avanzadas. Se renuevan cada día: lo que no gastes no se acumula para otro día.' : 'no consta.';
  if (c && c.mes !== undefined && c.mes !== null) $('plusHoy').textContent += ' Tope mensual de uso razonable: llevas el ' + c.mes + ' %' + (c.mes >= 100 ? '. Contesta Pony hasta el día 1.' : ' (solo importa si te acercas al 100 %).');   // Plus L1
  $('plusAvisar').textContent = inv ? 'Crea tu cuenta primero' : ya ? '✓ Te avisaremos' : 'Avisarme cuando salga';
  $('plusAvisar').disabled = !inv && !!ya;
  if (typeof pintarPago === 'function') pintarPago();
}
/* Plus L3: pago con Paddle. Solo aparece si el servidor trae pagos (token y precio puestos); si no, todo sigue como «Avisarme». El plan lo pone el aviso de pago
   al servidor (atado a esta cuenta por customData.uid), nunca esta página: aquí solo se abre el pago y se espera a que el servidor lo confirme. */
var PAGOS = null;
function pintarPago() {
  var d = CUENTA.datos(), inv = CUENTA.invitado(), plus = !!(d && d.plan === 'plus'), venta = !!(PAGOS && !inv);
  $('plusComprar').hidden = !(venta && !plus);
  $('plusAvisar').hidden = venta || plus;
  $('plusGestion').hidden = !(plus && d.gestion);
  $('plusGestion').onclick = function () { if (d && d.gestion) window.open(d.gestion, '_blank', 'noopener,noreferrer'); };
  if (plus) $('plusNota').textContent = d.plus_hasta ? 'Mía Plus está activo. Es una suscripción: se cobra y se renueva sola cada mes. Para darte de baja, pulsa «Gestionar o cancelar»: sigues con Plus hasta ' + new Date(d.plus_hasta * 1000).toLocaleDateString('es') + ' y no se cobra más.' : 'Mía Plus está activo en tu cuenta.';
  else if (venta) $('plusNota').textContent = (PAGOS.texto || 'Precio mensual') + ' al mes, IVA incluido. Es una suscripción: se cobra y se renueva sola cada mes hasta que te des de baja. Puedes cancelar cuando quieras, aquí mismo (Ajustes ▸ Mía Plus ▸ Gestionar o cancelar), y sigues con Plus hasta el final del mes pagado. Paga Paddle, que se encarga también del IVA y del recibo; Mía no guarda tu tarjeta. Al suscribirte aceptas los Términos (apartado 5) y que Plus empiece ya.';
}
function esperarPlus(n) {   // el servidor se entera del pago por un aviso de Paddle: se mira cada 3 s hasta 1 minuto
  CUENTA.yo().then(function () { pintarPago(); pintarPlus(); if (CUENTA.datos().plan === 'plus') { $('plusRes').textContent = '✓ ¡Ya tienes Mía Plus!'; return; } if (n > 0) setTimeout(function () { esperarPlus(n - 1); }, 3000); else $('plusRes').textContent = 'Pago recibido. Plus puede tardar unos minutos en aparecer: si no sale, vuelve a abrir Ajustes.'; }, function () {});
}
$('plusComprar').onclick = function () {
  var d = CUENTA.datos(); if (!PAGOS || !d || !d.uid) return;
  $('plusRes').textContent = 'Abriendo el pago…';
  function abrir() {
    try {
      if (PAGOS.entorno === 'sandbox') Paddle.Environment.set('sandbox');
      Paddle.Initialize({ token: PAGOS.token, eventCallback: function (e) { if (e && e.name === 'checkout.completed') { $('plusRes').textContent = 'Pago hecho. Esperando a que Plus se active…'; esperarPlus(20); } } });
      fetch('/api/pagos/pase', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : Promise.reject(); }).then(function (pz) {
        Paddle.Checkout.open({ items: [{ priceId: PAGOS.precio, quantity: 1 }], customer: d.email ? { email: d.email } : undefined, customData: { uid: pz.uid, pase: pz.pase },
          settings: { displayMode: 'overlay', locale: 'es', allowLogout: false } });
        $('plusRes').textContent = '';
      }).catch(function () { $('plusRes').textContent = 'No he podido abrir el pago. Inténtalo de nuevo en un rato.'; });
    } catch (e) { $('plusRes').textContent = 'No he podido abrir el pago. Inténtalo de nuevo en un rato.'; }
  }
  if (window.Paddle) return abrir();
  var sc = document.createElement('script'); sc.src = 'https://cdn.paddle.com/paddle/v2/paddle.js'; sc.onload = abrir; sc.onerror = function () { $('plusRes').textContent = 'No he podido cargar el pago. Comprueba tu conexión.'; };
  document.head.appendChild(sc);
};
fetch('/api/estado', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (e) { PAGOS = e && e.pagos || null; pintarPago(); }, function () {});
$('plusAvisar').onclick = function () {
  if (CUENTA.invitado()) { location.href = 'entrar.html#crear'; return; }
  MEM.set('plus_aviso', new Date().toISOString()); $('plusRes').textContent = '✓ Hecho: te avisaremos cuando salga.'; pintarPlus();
};
function pintarTodo() { pintarMenu(); pintarPlus(); pintarCuenta(); pintarCuentaGoogle(); pintarConectores(); pintarCerebros(); pintarEstado(); pintarTu(); pintarMem(); }
var VG = ACCESO.vuelta();
MEM.listo.then(CUENTA.exigir).then(function () {
  try { pintarMejora(); } catch (e) {}
  setTimeout(function () { vueltaGoogle(VG); }, 0);
  var q = new URLSearchParams(location.search), code = q.get('code');
  if (code) {   // vuelta de OpenRouter
    history.replaceState(null, '', location.pathname + '#cerebros'); mostrar();
    pintarTodo(); $('r_openrouter').textContent = 'Terminando de conectar…';
    CONEX.orCanjear(code).then(function () { pintarCerebros(); $('r_openrouter').textContent = ''; return probar('openrouter'); })
      .catch(function (e) { pintarCerebros(); $('r_openrouter').textContent = '✗ ' + e.message; });
  } else pintarTodo();
  fetch('version.txt', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (v) { $('ver').textContent = v ? 'M.I.A. · ' + v.trim() : 'M.I.A.'; }).catch(function () {});
});
})();

/* ---------- v188: Música de Mía ---------- */
(function () {
  function $(i) { return document.getElementById(i); }
  var M = window.MUSICA; if (!M || !$('musSw')) return;
  function pinta() {
    $('musSw').checked = M.encendida();
    var sel = $('musIntro'); sel.innerHTML = '';
    var oa = document.createElement('option'); oa.value = 'azar'; oa.textContent = '🎲 Al azar: una distinta cada vez'; sel.appendChild(oa);
    M.todas().forEach(function (c) { if (!M.marcada(c.id)) return; var o = document.createElement('option'); o.value = c.id; o.textContent = c.titulo; sel.appendChild(o); });
    sel.value = M.fija();
    $('musNiv').value = M.nivel(); $('musNivT').textContent = M.nivel() + ' de ' + M.NIVELES;
    var L = $('musLista'); L.innerHTML = '';
    M.todas().forEach(function (c) {
      var l = document.createElement('label'); l.className = 'sw';
      var i = document.createElement('input'); i.type = 'checkbox'; i.checked = M.marcada(c.id);
      i.addEventListener('change', function () { M.marcar(c.id, i.checked); pinta(); });
      var sp = document.createElement('span'); sp.textContent = c.titulo + (c.mia ? ' (tuya)' : '');
      l.appendChild(i); l.appendChild(sp);
      if (c.mia) { var q = document.createElement('button'); q.type = 'button'; q.textContent = 'Quitar'; q.style.marginLeft = '8px'; q.addEventListener('click', function (e) { e.preventDefault(); M.quitar(c.id).then(pinta); }); l.appendChild(q); }
      L.appendChild(l);
    });
  }
  $('musSw').addEventListener('change', function () { M.encender($('musSw').checked); });
  $('musIntro').addEventListener('change', function () { M.elegirIntro($('musIntro').value); });
  $('musNiv').addEventListener('input', function () { M.nivel(+$('musNiv').value); $('musNivT').textContent = M.nivel() + ' de ' + M.NIVELES; });
  $('musProbar').addEventListener('click', function () { M.parar(); window.__musica_hecha = false; M.iniciar(true); $('musMsg').textContent = 'Probando…'; setTimeout(function () { $('musMsg').textContent = 'Estado: ' + M.diag() + '. Si no oyes nada: sube el volumen del iPhone y mira el interruptor de silencio.'; }, 1800); });
  $('musTono').addEventListener('click', function () { $('musMsg').textContent = M.pruebaTono() + '. ¿Lo oyes? Si oyes el pitido pero no la intro, el problema es la intro.'; });
  $('musEl').addEventListener('click', function () { $('musMsg').textContent = M.pruebaElemento() + '. ¿La oyes?'; });
  $('musAdd').addEventListener('click', function () { $('musArch').click(); });
  $('musArch').addEventListener('change', function () {
    var fs = Array.prototype.slice.call($('musArch').files || []), msgs = [];
    $('musMsg').textContent = 'Guardando…';
    fs.reduce(function (p, f) { return p.then(function () { return M.anadir(f).then(function (r) { msgs.push(r.msg); }); }); }, Promise.resolve()).then(function () { $('musMsg').textContent = msgs.join(' '); $('musArch').value = ''; pinta(); });
  });
  pinta();
})();

/* v198: el cerebro propio de Pony (en el aparato). Viene puesto: aquí se ve cómo va, se quita para liberar sitio y se vuelve a poner.
   Dentro de la app (marco) se usa el de la app, para no cargarlo dos veces; en una pestaña suelta solo se deja bajado. */
(function () {
  var bt = document.getElementById('cerLocalBt'), es = document.getElementById('cerLocalEst'); if (!bt || !window.CEREBRO_LOCAL) return;
  var CL = window.CEREBRO_LOCAL, suyo = true;
  try { if (window.parent !== window && window.parent.CEREBRO_LOCAL) { CL = window.parent.CEREBRO_LOCAL; suyo = false; } } catch (e) {}
  function pintar() {
    var e = CL.estado(), puesto = e.listo || e.instalado, pc = Math.round((e.avance || 0) * 100);
    if (e.ios) {   // v214: en iPhone y iPad es una opción en pruebas; no se pone sola
      var tam = document.getElementById('cerLocalTam'); if (tam) tam.textContent = '';   // v217: en iPhone no son 535 MB; el tamaño va en el botón
      bt.hidden = false; bt.disabled = !!e.cargando;
      bt.textContent = e.cargando ? 'Bajando…' : e.apartado ? 'Volver a probar' : puesto ? 'Quitar (libera 440 MB)' : 'Probar en este iPhone (440 MB)';
      es.textContent = e.cargando ? (e.fase === 'bajando' ? 'Bajando… ' + pc + ' %' : 'Preparándolo… La primera vez tarda unos 2 minutos; mientras, Pony contesta como siempre.')
        : e.apartado ? 'Se ha apagado solo: el navegador se quedó sin memoria. Puedes volver a probar.'
        : e.listo ? '✓ Puesto y listo (en pruebas).' + (e.lento ? ' Hoy va lento en este aparato: contestan los demás.' : e.contestadas ? ' Respuestas suyas desde que abriste la app: ' + e.contestadas + '.' : ' Desde que abriste la app aún no ha contestado ninguna.')
        : e.instalado ? '✓ Bajado: se carga al abrir la app.'
        : e.error ? '✗ No se ha podido: ' + e.error
        : 'En iPhone y iPad está en pruebas: va más lento y, si el navegador se queda sin memoria, se apaga solo. Mejor con wifi.';
      return;
    }
    if (!e.soporta) { bt.hidden = true; es.textContent = 'Tu aparato no tiene memoria suficiente para él: Pony sigue con sus reglas y los cerebros de la nube.'; return; }
    bt.hidden = false; bt.disabled = !!e.cargando;
    bt.textContent = e.cargando ? 'Bajando…' : puesto ? 'Quitar (libera 535 MB)' : 'Bajar ahora (535 MB)';
    es.textContent = e.cargando ? (e.fase === 'bajando' ? 'Bajando… ' + pc + ' %' : 'Preparándolo…')
      : e.listo ? '✓ Puesto y listo' + (e.lento ? ' (en este aparato va lento: hoy contestan los demás).' : '. ' + (e.contestadas ? 'Respuestas suyas desde que abriste la app: ' + e.contestadas + '.' : 'Desde que abriste la app aún no ha contestado ninguna.'))
      : e.instalado ? '✓ Bajado: se carga al abrir la app.'
      : e.error ? '✗ No se ha podido: ' + e.error
      : e.apartado ? 'Este aparato se quedó sin memoria al cargarlo. Puedes volver a probar.'
      : e.quitado ? 'Quitado. Puedes volver a ponerlo cuando quieras.'
      : (e.wifi ? 'Aún no está en este aparato.' : 'Aún no está en este aparato. Ahora estás con datos móviles: mejor con wifi.');
  }
  bt.addEventListener('click', function () {
    var e = CL.estado();
    if ((e.listo || e.instalado) && !(e.ios && e.apartado)) { bt.disabled = true; CL.quitar().then(pintar); return; }
    CL.bajar(function () { pintar(); }, suyo ? { sinCargar: 1 } : null).then(pintar); pintar();
  });
  try { (suyo ? window : window.parent).addEventListener('mia-cerebro', pintar); } catch (e) {}
  pintar();
})();
