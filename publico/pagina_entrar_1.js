
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, crear = false;
  function modo(c) {
    crear = c; $('tEntrar').classList.toggle('on', !c); $('tCrear').classList.toggle('on', c);
    ['filaNombre', 'filaRep', 'filaAcepto', 'filaSalud', 'filaMejora'].forEach(function (i) { $(i).classList.toggle('oculto', !c); });
    $('boton').textContent = c ? 'Crear cuenta' : 'Entrar'; $('pass').autocomplete = c ? 'new-password' : 'current-password'; $('msg').textContent = '';
    $('olvido').classList.toggle('oculto', c);
  }
  // «Ayudar a mejorar a Mía»: casilla opcional y sin marcar. Con Google se sale de la página y se vuelve: se recuerda solo durante este registro
  function mejoraMarcada() { try { return sessionStorage.getItem('mia_mejora_reg') === '1'; } catch (e) { return false; } }
  $('mejora').onchange = function () { try { sessionStorage.setItem('mia_mejora_reg', this.checked ? '1' : '0'); } catch (e) {} };
  // Casilla de salud (RGPD art. 9: explícita y SIN marcar). Con Google se sale de la página: se recuerda solo durante este registro
  $('salud').onchange = function () { try { sessionStorage.setItem('mia_salud_reg', this.checked ? '1' : '0'); } catch (e) {} };
  function irA() { try { if (sessionStorage.getItem('mia_salud_reg') === '1') MEM.set('permiso_salud', true); sessionStorage.removeItem('mia_salud_reg'); } catch (e) {} return CUENTA.sincronizar().then(function () { location.replace('./'); }); }
  // Google: entrar o crear la cuenta en un paso
  ACCESO.botonGoogle($('gbtn'), 'entrar').then(function (si) { $('conGoogle').classList.toggle('oculto', !si); });
  // recuperar la contraseña con Google: 1) Google confirma el correo, 2) se elige la contraseña nueva
  var CRED = '';
  function recuperar(si) {
    $('principal').classList.toggle('oculto', si); $('recuperar').classList.toggle('oculto', !si); $('msg2').textContent = '';
    if (!si) return;
    $('paso2').classList.toggle('oculto', !CRED); $('gbtn2').classList.toggle('oculto', !!CRED);
    if (CRED) return;
    ACCESO.botonGoogle($('gbtn2'), 'recuperar', 'continue_with').then(function (ok) { $('gbtn2').classList.toggle('oculto', !ok); $('sinGoogle').classList.toggle('oculto', ok); });
  }
  $('guardarNueva').onclick = function () {
    var a = $('np1').value, b = $('np2').value, m = $('msg2');
    if (a.length < 8) { m.textContent = 'La contraseña nueva tiene que tener al menos 8 caracteres.'; return; }
    if (a !== b) { m.textContent = 'Las dos contraseñas no coinciden.'; return; }
    m.className = ''; m.textContent = 'Cambiando la contraseña…'; this.disabled = true; var bt = this;
    CUENTA.google(CRED, { nueva: a }).then(irA, function (e) { bt.disabled = false; m.textContent = e.message || 'No se ha podido.'; });
  };
  // la cuenta ya existía con contraseña: para unirla a Google hay que dar esa contraseña (o poner una nueva)
  function unir(cred, texto) {
    CRED = cred; $('principal').classList.add('oculto'); $('recuperar').classList.add('oculto'); $('unir').classList.remove('oculto');
    if (texto) $('unirTxt').textContent = texto; $('msg3').textContent = ''; $('unirPass').focus();
  }
  $('unirBoton').onclick = function () {
    var p = $('unirPass').value, m = $('msg3'), bt = this;
    if (p.length < 8) { m.textContent = 'La contraseña tiene al menos 8 caracteres.'; return; }
    m.className = ''; m.textContent = 'Comprobando…'; bt.disabled = true;
    CUENTA.google(CRED, { clave: p, acepto: true }).then(irA, function (e) { bt.disabled = false; m.textContent = e.message || 'No se ha podido.'; });
  };
  $('unirNueva').onclick = function () { $('unir').classList.add('oculto'); recuperar(true); };
  $('unirVolver').onclick = function () { CRED = ''; $('unir').classList.add('oculto'); recuperar(false); };
  // ¿venimos de Google?
  var V = ACCESO.vuelta();
  if (V && V.espera) return;
  if (V && V.error) $('msg').textContent = V.error;
  else if (V && V.accion === 'recuperar') { CRED = V.cred; recuperar(true); }
  else if (V) {
    // v130: pantalla propia de «Entrando…» (antes salía el mismo panel con una frase y parecía que había que volver a pulsar)
    $('principal').classList.add('oculto'); $('entrando').classList.remove('oculto');
    CUENTA.google(V.cred, { acepto: true, mejora: mejoraMarcada() || undefined }).then(function (x) { try { sessionStorage.removeItem('mia_mejora_reg'); } catch (e) {} return irA(x); }).catch(function (e) {
      $('entrando').classList.add('oculto');
      if (e.datos && e.datos.unir) { $('msg').textContent = ''; return unir(V.cred, e.message); }
      $('principal').classList.remove('oculto');
      $('msg').className = ''; $('msg').textContent = e.message || 'No se ha podido entrar con Google. Vuelve a probar.'; });
  }
  $('olvido').onclick = function () { recuperar(true); }; $('volver').onclick = function () { recuperar(false); };
  $('tEntrar').onclick = function () { modo(false); }; $('tCrear').onclick = function () { modo(true); };
  if (location.hash === '#crear') modo(true);
  // si ya hay sesión, directo a M.I.A.
  if (!V) fetch('/api/yo', { credentials: 'same-origin' }).then(function (r) { if (r.ok && localStorage.getItem('mia_cifra')) location.replace('./'); }).catch(function () {});
  fetch('/api/estado').then(function (r) { return r.json(); }).then(function (d) { if (!d.registro) { $('tCrear').disabled = true; $('tCrear').title = 'Ahora mismo no se pueden crear cuentas nuevas'; } }).catch(function () {});
  $('f').onsubmit = function (ev) {
    ev.preventDefault();
    var email = $('email').value.trim(), pass = $('pass').value, m = $('msg');
    m.textContent = '';
    if (pass.length < 8) { m.textContent = 'La contraseña tiene que tener al menos 8 caracteres.'; return; }
    if (crear) {
      if (pass !== $('pass2').value) { m.textContent = 'Las dos contraseñas no coinciden.'; return; }
      if (!$('acepto').checked) { m.textContent = 'Para crear la cuenta tienes que tener 14 años o más y aceptar los Términos y la Política de privacidad.'; return; }
    }
    $('boton').disabled = true; $('boton').textContent = crear ? 'Creando tu cuenta…' : 'Entrando…';
    function intentar(robot) { return crear ? CUENTA.registrar(email, pass, $('nombre').value.trim(), true, robot, $('mejora').checked) : CUENTA.entrar(email, pass, robot); }
    // «no soy un robot»: al crear cuenta siempre; al entrar, solo si el servidor lo pide (tras varios fallos)
    (crear ? ACCESO.robot($('robot')).then(intentar) : intentar()).catch(function (e) {
      if (e.http !== 428) throw e;
      m.textContent = 'Un segundo: compruebo que no eres un robot…';
      return ACCESO.robot($('robot')).then(function (t) { m.textContent = ''; return intentar(t); });
    }).then(function () { ACCESO.robotGastado(); return irA(); }, function (e) {
      ACCESO.robotGastado();
      m.textContent = e.message || 'No se ha podido.'; $('boton').disabled = false; $('boton').textContent = crear ? 'Crear cuenta' : 'Entrar';
    });
  };
})();
