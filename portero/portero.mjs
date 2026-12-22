/* M.I.A. · PORTERO (v114; IP real arreglada en v126)
   Qué hace: la gente entra por aquí (tu dominio o *.onrender.com) y el portero le trae Mía desde Cloudflare.
   Ese viaje va de servidor a servidor fuera de España, así que los cortes de LaLiga no le afectan.
   No guarda nada: ni conversaciones, ni direcciones, ni registros. Sin dependencias (Node 20 o más).
   Variables (se ponen en Render, nunca en el código):
     DESTINO           dirección de Mía en Cloudflare (por defecto la workers.dev)
     PORTERO_SECRETO   contraseña compartida con el servidor de Mía (la misma en Cloudflare)
     PORTERO_HOSTS     direcciones públicas permitidas, separadas por comas (ej. mialab.com,mia-portero.onrender.com) */
import http from 'node:http';
import { Readable } from 'node:stream';

const DESTINO = (process.env.DESTINO || 'https://mia-app.akale-razzattori.workers.dev').replace(/\/+$/, '');
const SECRETO = process.env.PORTERO_SECRETO || '';
const HOSTS = (process.env.PORTERO_HOSTS || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);
const PUERTO = parseInt(process.env.PORT || '10000', 10);
const PROPIA = (process.env.RENDER_EXTERNAL_URL || '').replace(/\/+$/, '');
const HOST_DESTINO = new URL(DESTINO).host;

// cabeceras que no se pasan (de salto a salto, o que solo puede poner el portero)
const FUERA_IDA = new Set(['host', 'connection', 'keep-alive', 'proxy-connection', 'proxy-authorization', 'te', 'trailer', 'transfer-encoding', 'upgrade',
  'content-length', 'x-mia-portero', 'x-mia-host', 'x-mia-ip', 'x-mia-ip-ok', 'cf-connecting-ip', 'true-client-ip', 'x-real-ip', 'x-forwarded-for',
  'x-forwarded-host', 'x-forwarded-proto', 'cf-ray', 'cf-ipcountry', 'cf-visitor', 'cdn-loop', 'cf-access-jwt-assertion', 'cf-access-client-id', 'cf-access-client-secret']);
const FUERA_VUELTA = new Set(['connection', 'keep-alive', 'transfer-encoding', 'content-encoding', 'content-length', 'set-cookie', 'alt-svc', 'cf-ray', 'server', 'nel', 'report-to']);

/* v126: la IP real. Antes se cogía la PRIMERA de X-Forwarded-For, pero Render AÑADE a esa lista sin borrar lo que trae la
   petición: cualquiera podía inventarse una IP en cada intento y saltarse los frenos por IP (contraseñas, panel, visitas).
   Ahora: primero CF-Connecting-IP, que pone (y machaca) el Cloudflare que Render tiene delante, así que no se puede falsear; y,
   si faltan, la ÚLTIMA de X-Forwarded-For (la que añade el propio Render), nunca la primera. */
function ipReal(req) {
  const xff = String(req.headers['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean);
  const ip = String(req.headers['cf-connecting-ip'] || '').trim() || xff[xff.length - 1] || req.socket.remoteAddress || '';
  return /^[0-9a-f.:]{3,45}$/i.test(ip) ? ip : '';
}

function hostPublico(req) {
  const h = String(req.headers.host || '').toLowerCase().replace(/:\d+$/, '');
  return HOSTS.includes(h) ? h : '';
}

const servidor = http.createServer(async (req, res) => {
  try {
    if (req.url === '/__portero') { res.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' }); return res.end('ok'); }
    const host = hostPublico(req);
    if (!host || !SECRETO) { res.writeHead(421, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Dirección no permitida'); }
    // El modelo del cerebro pequeño (535 MB) NO pasa por aquí: la app lo pide a la dirección directa de Cloudflare. Así nadie gasta el ancho de banda de Render.
    if (req.url.startsWith('/api/modelo/')) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end('No encontrado'); }
    const cab = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (!FUERA_IDA.has(k) && v !== undefined) cab.set(k, Array.isArray(v) ? v.join(', ') : v);
    cab.set('X-Mia-Portero', SECRETO); cab.set('X-Mia-Host', host);
    const ip = ipReal(req); if (ip) cab.set('X-Mia-IP', ip);
    const conCuerpo = req.method !== 'GET' && req.method !== 'HEAD';
    const r = await fetch(DESTINO + req.url, { method: req.method, headers: cab, redirect: 'manual',
      body: conCuerpo ? Readable.toWeb(req) : undefined, duplex: conCuerpo ? 'half' : undefined, signal: AbortSignal.timeout(120000) });
    const fuera = {};
    r.headers.forEach((v, k) => { if (!FUERA_VUELTA.has(k)) fuera[k] = v; });
    if (fuera.location) fuera.location = fuera.location.replace('https://' + HOST_DESTINO, 'https://' + host);   // que las redirecciones no manden a Cloudflare
    const galletas = r.headers.getSetCookie(); if (galletas.length) fuera['set-cookie'] = galletas;
    res.writeHead(r.status, fuera);
    if (!r.body || req.method === 'HEAD') return res.end();
    Readable.fromWeb(r.body).on('error', () => res.destroy()).pipe(res);
  } catch (e) {
    if (!res.headersSent) { res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }); res.end('Mía no responde ahora mismo. Prueba en un momento.'); }
    else res.destroy();
  }
});
servidor.listen(PUERTO, () => console.log('Portero de M.I.A. escuchando en el puerto ' + PUERTO + ' → ' + DESTINO));

// Render gratis se duerme a los 15 minutos sin visitas: el portero se llama a sí mismo cada 10 minutos para seguir despierto.
if (PROPIA) setInterval(() => { fetch(PROPIA + '/__portero', { signal: AbortSignal.timeout(20000) }).catch(() => {}); }, 10 * 60 * 1000);
