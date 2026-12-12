// M.I.A.: guarda la app en este aparato (abre sin internet). Versión v84. Nunca guarda /api ni /admin.
const C='mia-web-3272592122',F=["./", "index.html", "manifest.webmanifest", "icono.png", "version.txt", "ajustes.html", "entrar.html", "terminos.html", "privacidad.html", "memoria.js", "conexiones.js", "pony.js", "importar.js", "cuenta.js", "acceso.js", "conectores.js", "voz_piper.js", "mia_web.js"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/')||u.pathname.startsWith('/admin'))return;
 // primero la red (versión nueva) con 4 s de margen; si no hay, la guardada
 e.respondWith(new Promise(res=>{let hecho=false;
  const t=setTimeout(()=>{caches.match(e.request,{ignoreSearch:true}).then(r=>{if(r&&!hecho){hecho=true;res(r)}})},4000);
  fetch(e.request).then(r=>{if(r.ok&&!u.search){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}if(!hecho){hecho=true;clearTimeout(t);res(r)}})
  .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>{if(!hecho){hecho=true;clearTimeout(t);res(r||new Response('Sin conexión',{status:503}))}}))}))});
