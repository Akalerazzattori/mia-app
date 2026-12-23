// M.I.A.: guarda la app en este aparato (abre sin internet). Versión v227. Nunca guarda /api ni /admin.
const C='mia-web-9de1fa25fa',F=["./", "index.html", "manifest.webmanifest", "icono.png", "version.txt", "ajustes.html", "entrar.html", "terminos.html", "privacidad.html", "cookies.html", "creditos.html", "cuida.html", "conoce-a-mia.html", "coneix-la-mia.html", "meet-mia.html", "descargar.html", "prueba-cerebro.html", "idiomas.js", "idiomas_frases.js", "idiomas_ui.js", "memoria.js", "conexiones.js", "sensibles.js", "pony.js", "cerebro_local.js", "saber.js", "refranes.js", "expresiones.js", "importar.js", "cuenta.js", "acceso.js", "conectores.js", "riesgo.js", "familias.js", "profundas.js", "temas.js", "gustos.js", "gramatica.js", "fechas.js", "lengua_datos.js", "lengua_intencion.js", "lengua_emocion.js", "lengua_sinonimos.js", "lengua_lugares.js", "lengua.js", "caracter.js", "aprende.js", "seguimiento.js", "acciones.js", "musica.js", "guia.js", "cerebros.js", "voz_piper.js", "avisos.js", "mia_web.js", "maui.js", "tutorial.js", "pagina_index_1.js", "pagina_index_2.js", "pagina_ajustes_1.js", "pagina_entrar_1.js", "pagina_descargar_1.js", "pagina_prueba-cerebro_1.js", "maui/cuerpos.webp", "maui/mascaras.webp", "maui/mascaras2.webp", "maui/brazos.webp", "maui/guia.webp", "aura/index.html", "aura/aura.js", "aura/actos.js", "aura/simbolos.js", "aura/dinamica.js", "aura/crisis_red.js", "iconos/ajustes.webp", "iconos/apariencia.webp", "iconos/ayuda.webp", "iconos/borrar.webp", "iconos/cerebros.webp", "iconos/cerrar.webp", "iconos/conectores.webp", "iconos/creador.webp", "iconos/cuenta.webp", "iconos/diario.webp", "iconos/emociones.webp", "iconos/energia.webp", "iconos/enviar.webp", "iconos/espera.webp", "iconos/memoria.webp", "iconos/micro.webp", "iconos/nivel_bici.webp", "iconos/nivel_caballo.webp", "iconos/nivel_cabra.webp", "iconos/nivel_ciervo.webp", "iconos/nivel_elefante.webp", "iconos/nivel_felino.webp", "iconos/nivel_patines.webp", "iconos/nivel_pegaso.webp", "iconos/nivel_tigre.webp", "iconos/pausa.webp", "iconos/personalizacion.webp", "iconos/plus.webp", "iconos/pony.webp", "iconos/sabe.webp", "iconos/seguir.webp", "iconos/teclado.webp", "iconos/temas.webp", "iconos/trato.webp", "iconos/volver.webp", "iconos/voz.webp", "musica/intro_catalunya.mp3", "musica/intro_catalunya_ios.mp3", "musica/intro_mia.m4a", "musica/intro_mia.mp3", "musica/intro_mia_ios.mp3", "musica/intro_sevilla.mp3", "musica/intro_sevilla_ios.mp3"];
// se guarda una copia limpia (sin redirecciones: Cloudflare quita el «.html» y Safari no acepta respuestas redirigidas)
// v187: se guarda una copia limpia (sin redirecciones). Cada archivo se reintenta 2 veces (la red del móvil falla a ratos);
// si falla una imagen, la versión nueva se instala igual (se pedirá a la red cuando haga falta); si falla una página o un .js, se vuelve a intentar en la próxima comprobación.
const baja=(f,n)=>fetch(f,{cache:'reload'}).then(r=>{if(!r.ok)throw new Error(f);return r.redirected?r.blob().then(b=>new Response(b,{status:200,headers:{'Content-Type':r.headers.get('Content-Type')||'text/html'}})):r}).catch(x=>n>0?baja(f,n-1):Promise.reject(x));
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(f=>baja(f,2).then(x=>c.put(f,x)).catch(x=>{if(!/^(maui|iconos)\//.test(f))throw x}))))
 .then(()=>self.skipWaiting()))});
self.addEventListener('message',e=>{if(e.data==='saltar')self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/')||u.pathname.startsWith('/admin')
  ||u.pathname.startsWith('/voces/')||['home','projects','lab'].includes(u.pathname.split('/')[1]))return;   // /home, /projects y /lab son la web de MiaLab (docs/WEB_MIALAB.md): la app no las toca
 const p=u.pathname.replace(/^\//,'')||'./',propio=p!=='version.txt'&&(F.includes(p)||F.includes(p+'.html')||e.request.mode==='navigate');
 // los archivos de la app: al momento desde el aparato (abre rápido). La versión nueva la trae el propio sw.js al cambiar.
 // Páginas legales: si una página (Privacidad, Términos…) no está guardada, se pide a la red; la cara (index.html) solo sale sin conexión.
 // Antes, con la copia ausente, el marco de Ajustes enseñaba la cara de Mía en vez de la página y «no se abría nada».
 if(propio){const n=/\.html$/.test(p)?p:p+'.html',nav=e.request.mode==='navigate';
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match(n))
  .then(r=>r||fetch(e.request).catch(()=>nav?caches.match('index.html'):null)).then(r=>r||new Response('Sin conexión',{status:503})).catch(()=>new Response('Sin conexión',{status:503})));return}
 // lo demás (voces…): primero la red; si no hay, lo guardado
 e.respondWith(fetch(e.request).then(r=>{if(r.ok&&!u.search){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r})
  .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||new Response('Sin conexión',{status:503}))))});
// v155: avisos de recordatorios con la app cerrada. El servidor solo manda el número del recordatorio; el texto está en este aparato
// (IndexedDB «mia-avisos», lo copia avisos.js). Siempre se enseña una notificación (iPhone lo exige) y se apunta como avisado.
const idbA=()=>new Promise((ok,mal)=>{const r=indexedDB.open('mia-avisos',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>mal(r.error)});
const idbTx=(modo,fn)=>idbA().then(db=>new Promise((ok,mal)=>{const tx=db.transaction('kv',modo),q=fn(tx.objectStore('kv'));tx.oncomplete=()=>{db.close();ok(q&&q.result)};tx.onerror=()=>{db.close();mal(tx.error)}}));
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){}
 e.waitUntil(idbTx('readonly',st=>st.get('recs')).catch(()=>null).then(R=>{
  const r=(R||[]).find(x=>String(x.id)===String(d.id)),txt=r&&r.txt?r.txt.charAt(0).toUpperCase()+r.txt.slice(1):'Tienes un recordatorio que me pediste.';
  return idbTx('readwrite',st=>{const g=st.get('avisados');g.onsuccess=()=>st.put((g.result||[]).concat(String(d.id||'')).slice(-50),'avisados')}).catch(()=>null)
   .then(()=>self.registration.showNotification('⏰ Recordatorio de Mía',{body:txt,icon:'icono.png',badge:'icono.png',tag:'mia-rec-'+(d.id||''),data:{id:d.id}}))
   .then(()=>self.clients.matchAll({type:'window'})).then(cs=>cs.forEach(c=>c.postMessage({mia:'avisado',id:d.id})))}))});
self.addEventListener('notificationclick',e=>{e.notification.close();
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{const c=cs.find(x=>!/^\/(admin|home|projects)/.test(new URL(x.url).pathname));return c?c.focus():self.clients.openWindow('./')}))});
