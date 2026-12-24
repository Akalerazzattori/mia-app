/* Plus: distintivo junto al nombre cuando la cuenta tiene Mía Plus (el plan lo pone el servidor) */
(function(){function pb(){try{var d=window.CUENTA&&CUENTA.datos(),e=document.getElementById('plusb');if(e)e.hidden=!(d&&d.plan==='plus')}catch(x){}}
window.addEventListener('mia-cupo',pb);window.addEventListener('mia-invitado',pb);setTimeout(pb,1500);setTimeout(pb,6000);setInterval(pb,60000)})();