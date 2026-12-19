/* M.I.A. · SENSIBLES (v168): tapa contraseñas, claves y números de tarjeta o cuenta ANTES de que el texto salga del aparato
   hacia el cerebro de la nube (y antes de guardarlo en la memoria, que luego también viaja como contexto).
   - Todo pasa aquí mismo, en el aparato: no se llama a nadie. ES2019, sin eval.
   - Lo tapado se cambia por «[contraseña tapada]», «[tarjeta tapada]»… para que la frase se siga entendiendo.
   - Pensado para no tapar de más: la tarjeta tiene que pasar el control de Luhn; el IBAN, el de mod 97; y tras «contraseña es»
     solo se tapa la palabra siguiente si no es una palabra corriente («mi contraseña es muy larga» se queda tal cual). */
(function () {
  'use strict';

  function luhn(d) {
    var s = 0, par = false;
    for (var i = d.length - 1; i >= 0; i--) { var n = d.charCodeAt(i) - 48; if (par) { n *= 2; if (n > 9) n -= 9; } s += n; par = !par; }
    return s % 10 === 0;
  }
  function iban97(x) {
    x = x.replace(/\s+/g, '').toUpperCase();
    var r = x.slice(4) + x.slice(0, 4), resto = 0;
    for (var i = 0; i < r.length; i++) {
      var c = r.charCodeAt(i), v = c >= 65 ? String(c - 55) : r.charAt(i);
      for (var j = 0; j < v.length; j++) resto = (resto * 10 + (v.charCodeAt(j) - 48)) % 97;
    }
    return resto === 1;
  }

  // palabras que NO son una contraseña aunque vayan detrás de «mi contraseña es…»
  var CORRIENTES = /^(?:muy|mas|menos|tan|demasiado|bastante|poco|larga|largo|corta|corto|segura|seguro|dificil|facil|complicada|complicado|buena|bueno|mala|malo|que|la|el|lo|los|las|un|una|unos|unas|mi|tu|su|esa|ese|esta|este|eso|esto|algo|nada|casi|siempre|nunca|igual|otra|otro|distinta|distinto|diferente|rara|raro|vieja|viejo|nueva|nuevo|ya|no|si|pero|y|o|de|del|a|en|por|para|con|sin|se|me|te|le|the|a|an|very|too|long|short|hard|easy|good|bad|not|so|is|are|tapada|tapado|molt|massa|llarga|curta|dificil|facil|una|un)$/;
  var SIN_ACENTOS = function (s) { return String(s).normalize ? String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() : String(s).toLowerCase(); };

  // «mi contraseña es X», «clave: X», «pin = 1234», «my password is X», «contrasenya: X»
  var RE_CLAVE = /\b((?:mi |tu |su |la |el |my |the |nova |meva |la meva )?(?:contrase[ñn]as?|contrasenya|contrasenyes|claves?(?: (?:de|del) [a-záéíóúñ]+)?|pin|password|passwd|passcode|c[oó]digo (?:secreto|de acceso|pin)|codi (?:secret|d'acc[eé]s))(?: (?:de|del|para|per a|for|of) [a-záéíóúñ0-9.@]+(?: [a-záéíóúñ0-9.@]+)?)?(?: (?:ahora |nueva |nueva es |es |[eé]s |era |son |ser[aá] |ser[aà] |es ara |[eé]s ara |ara |is |was |will be )+|\s*[:=]\s*|\s+))(\S{3,64})/gi;
  /* Auditoría 19/12 (M4): por voz las contraseñas llegan con espacios («gato 1234 azul») y antes solo se tapaba la primera palabra.
     Ahora se tapa hasta el final de la frase (como mucho 6 palabras; para en la coma, el punto o « y »).
     Con «clave» a secas, que también es una palabra corriente («la clave es dormir bien»), solo si el trozo lleva cifras o símbolos. */
  var RE_RESTO = /^(?:[ \t]+(?!(?:y|e|i|o|pero|aunque|porque|and|but)[ \t])[^\s.,;!?]+){1,5}/i;
  var RE_TRAS_ES = /(?:\b(?:es|és|era|son|ser[aáà]|is|was|be|ara)\s+|[:=]\s*)$/i;
  var CLAVE_A_SECAS = /^(?:la |el |the )?claves?\s*(?:es|son|[:=])/i;
  // «la contraseña del banco te la digo: X», «contraseña nueva, apunta: X»
  var RE_CLAVE_DOSP = /\b((?:contrase[ñn]as?|contrasenya|contrasenyes|password|passcode|pin)\b[^.:;!?\n]{0,40}:\s*)([^\s.,;!?]{3,64}(?:[ \t]+[^\s.,;!?]+){0,5})/gi;
  // DNI y NIE (con su letra de control)
  var RE_DNI = /\b(\d{8})[ \-]?([A-Za-z])\b|\b([XYZxyz])[ \-]?(\d{7})[ \-]?([A-Za-z])\b/g, LETRAS_DNI = 'TRWAGMYFPDXBNJZSQVHLCKE';
  // «el código que me ha llegado es 482913» (códigos de un solo uso)
  var RE_SMS = /\b(c[oó]digo(?: de (?:verificaci[oó]n|seguridad|confirmaci[oó]n|acceso|un solo uso))?(?: (?:que )?me (?:ha|han) (?:llegado|mandado|enviado)[^.,;:!?]{0,30})?(?: es el| es|\s*[:=])\s*|codi(?: de verificaci[oó])?(?: que m'ha arribat[^.,;:!?]{0,30})?(?: [eé]s el| [eé]s|\s*[:=])\s*|(?:verification |security )?code(?: is|\s*[:=])\s*)(\d{4,8})\b/gi;
  var RE_CVV = /\b((?:cvv2?|cvc2?|cvn|c[oó]digo de seguridad(?: de la tarjeta)?)(?: es| es el|\s*[:=])?\s*)(\d{3,4})\b/gi;
  var RE_IBAN = /\b[A-Z]{2}\d{2}(?:[ \-]?[A-Z0-9]{4}){2,7}(?:[ \-]?[A-Z0-9]{1,4})?\b/g;
  var RE_NUM = /(?:\d[ \-]?){13,19}/g;
  var RE_TOKEN = /\b(?:sk-[A-Za-z0-9_\-]{16,}|AIza[0-9A-Za-z_\-]{30,}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|AKIA[0-9A-Z]{16}|xox[abprs]-[A-Za-z0-9\-]{10,}|eyJ[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{8,}|[A-Fa-f0-9]{40,}|(?=[A-Za-z0-9_\-]*\d)(?=[A-Za-z0-9_\-]*[A-Za-z])[A-Za-z0-9_\-]{32,})\b/g;

  /* tapar(texto) → texto sin datos sensibles. tapadoEn(texto) → lista de tipos tapados (vacía si no hay nada). */
  function proceso(texto) {
    var t = String(texto == null ? '' : texto), tipos = [];
    function marca(k) { if (tipos.indexOf(k) < 0) tipos.push(k); }
    // 0) «mi contraseña es X»
    t = t.replace(RE_CLAVE_DOSP, function (m, pre, val) {
      if (val.indexOf('[') === 0 || CORRIENTES.test(SIN_ACENTOS(val.split(/\s/)[0]))) return m;
      marca('contraseña'); return pre + '\u0002';
    });
    t = (function (x) {
      var out = '', i = 0, m; RE_CLAVE.lastIndex = 0;
      while ((m = RE_CLAVE.exec(x))) {
        var pre = m[1], val = m[2], v = val.replace(/[.,;!?)»"']+$/, '');
        if (v.indexOf('[') === 0 || v.indexOf('\u0002') >= 0 || CORRIENTES.test(SIN_ACENTOS(v))) continue;
        var raro = /[\d#@$%&*+=_]/.test(v);
        // sin «es» ni «:» («olvidé la contraseña ayer»), o con «la clave es…» a secas («la clave es dormir bien»): solo si lleva cifras o símbolos
        if (!raro && (!RE_TRAS_ES.test(pre) || (CLAVE_A_SECAS.test(pre) && !/[\d#@$%&*+=_]/.test((RE_RESTO.exec(x.slice(m.index + m[0].length)) || [''])[0])))) continue;
        marca('contraseña');
        // ¿sigue la contraseña en las palabras de después? Solo tras «es», «:» o «=» y si la primera palabra no cerraba ya la frase
        var fin = m.index + m[0].length, resto = '';
        if (val.length === v.length && RE_TRAS_ES.test(pre)) resto = (RE_RESTO.exec(x.slice(fin)) || [''])[0];
        out += x.slice(i, m.index) + pre + '[contraseña tapada]' + val.slice(v.length);
        i = fin + resto.length; RE_CLAVE.lastIndex = i;
      }
      return out + x.slice(i);
    })(t).replace(/\u0002/g, '[contraseña tapada]');
    // 1) claves de API y similares
    t = t.replace(RE_TOKEN, function () { marca('clave'); return '[clave tapada]'; });
    // 1 bis) códigos de un solo uso («el código que me ha llegado es 482913») y DNI o NIE (con su letra de control)
    t = t.replace(RE_SMS, function (m, a) { marca('clave'); return a + '[código tapado]'; });
    t = t.replace(RE_DNI, function (m, n, l, x, n2, l2) {
      var num = n ? +n : +(String('XYZ'.indexOf(x.toUpperCase())) + n2), letra = (n ? l : l2).toUpperCase();
      if (LETRAS_DNI.charAt(num % 23) !== letra) return m;
      marca('documento'); return '[documento tapado]';
    });
    // 2) código de seguridad de la tarjeta
    t = t.replace(RE_CVV, function (m, a) { marca('tarjeta'); return a + '[código tapado]'; });
    // 3) IBAN (con control mod 97)
    t = t.replace(RE_IBAN, function (m) { var s = m.replace(/[ \-]/g, ''); if (s.length >= 15 && s.length <= 34 && iban97(s)) { marca('cuenta'); return '[cuenta tapada]'; } return m; });
    // 4) número de tarjeta (13–19 cifras, con control de Luhn)
    t = t.replace(RE_NUM, function (m) {
      var d = m.replace(/\D/g, '');
      if (d.length >= 13 && d.length <= 19 && luhn(d) && !/^(\d)\1+$/.test(d)) { marca('tarjeta'); return m.slice(-1).match(/[ \-]/) ? '[tarjeta tapada] ' : '[tarjeta tapada]'; }
      return m;
    });
    return { texto: t, tipos: tipos };
  }

  window.SENS = {
    tapar: function (texto) { return proceso(texto).texto; },
    revisar: proceso,
    // frase para la persona, una vez, cuando se ha tapado algo
    aviso: function (tipos) {
      var q = tipos.indexOf('contraseña') >= 0 || tipos.indexOf('clave') >= 0 ? 'esa contraseña o clave' : tipos.length === 1 && tipos[0] === 'documento' ? 'ese documento' : 'esos números';
      return 'Ojo: ' + q + ' no los mando a ningún sitio, los he tapado. Mejor no me los des.';
    }
  };
})();
