// M.I.A.: guarda la app en este aparato (abre sin internet). Versión v133. Nunca guarda /api ni /admin.
const C='mia-web-ac6c004414',F=["./", "index.html", "manifest.webmanifest", "icono.png", "version.txt", "ajustes.html", "entrar.html", "terminos.html", "privacidad.html", "cookies.html", "creditos.html", "memoria.js", "conexiones.js", "pony.js", "saber.js", "importar.js", "cuenta.js", "acceso.js", "conectores.js", "riesgo.js", "voz_piper.js", "mia_web.js", "maui.js", "pagina_index_1.js", "pagina_index_2.js", "pagina_ajustes_1.js", "pagina_entrar_1.js", "maui/cuerpos.webp", "maui/mascaras.webp", "maui/mascaras2.webp", "maui/brazos.webp", "iconos/ajustes.webp", "iconos/cerrar.webp", "iconos/energia.webp", "iconos/enviar.webp", "iconos/micro.webp", "iconos/pausa.webp", "iconos/pony.webp", "iconos/seguir.webp", "iconos/teclado.webp"];
// se guarda una copia limpia (sin redirecciones: Cloudflare quita el «.html» y Safari no acepta respuestas redirigidas)
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(f=>fetch(f,{cache:'reload'}).then(r=>{if(!r.ok)throw new Error(f);
 return (r.redirected?r.blob().then(b=>new Response(b,{status:200,headers:{'Content-Type':r.headers.get('Content-Type')||'text/html'}})):Promise.resolve(r)).then(x=>c.put(f,x))})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/')||u.pathname.startsWith('/admin'))return;
 const p=u.pathname.replace(/^\//,'')||'./',propio=p!=='version.txt'&&(F.includes(p)||F.includes(p+'.html')||e.request.mode==='navigate');
 // los archivos de la app: al momento desde el aparato (abre rápido). La versión nueva la trae el propio sw.js al cambiar.
 if(propio){e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match(p+'.html').then(r2=>r2||(e.request.mode==='navigate'?caches.match('index.html'):null)))
  .then(r=>r||fetch(e.request)).catch(()=>new Response('Sin conexión',{status:503})));return}
 // lo demás (voces…): primero la red; si no hay, lo guardado
 e.respondWith(fetch(e.request).then(r=>{if(r.ok&&!u.search){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r})
  .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||new Response('Sin conexión',{status:503}))))});
