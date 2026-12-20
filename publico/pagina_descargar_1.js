
(function () {
  var ua = (navigator.userAgent || '').toLowerCase(), p = (navigator.platform || '').toLowerCase();
  var so = /android/.test(ua) ? 'android' : /iphone|ipad|ipod/.test(ua) ? 'ios' : /win/.test(p) ? 'windows' : /mac/.test(p) ? 'mac' : 'linux';
  var t = document.querySelectorAll('[data-os]');
  for (var i = 0; i < t.length; i++) if ((' ' + t[i].getAttribute('data-os') + ' ').indexOf(' ' + so + ' ') >= 0) t[i].className += ' tu';
  var b = document.getElementById('copia');
  b.addEventListener('click', function () {
    var txt = document.getElementById('orden').textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { b.textContent = 'Copiada ✓'; }, function () { var r = document.createRange(); r.selectNodeContents(document.getElementById('orden')); var s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Selecciónala y copia (Ctrl+C)'; });
  });
  fetch('apps/escritorio/version.json').then(function (r) { return r.json(); }).then(function (j) { document.getElementById('version').textContent = 'Versión actual: ' + j.version; }).catch(function () { });
})();
