// Guarda la aplicación en el dispositivo para abrirla sin conexión. Solo actúa en https (ver js/instalar.js).
importScripts('js/precarga.js');

// Otras páginas pueden compartir el dominio: solo se tocan las cachés con este prefijo
const PREFIJO = 'rutas-de-estudio-';
const CACHE = PREFIJO + self.PRECARGA.version;
const { nucleo, imagenes } = self.PRECARGA;
const inicio = new URL('index.html', self.registration.scope).href;
const pedir = ruta => new Request(ruta, { cache: 'no-cache' });

self.addEventListener('install', ev => ev.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(nucleo.map(pedir));
  // Una imagen que falle no impide instalar: se guardará cuando se vea
  for (let i = 0; i < imagenes.length; i += 12)
    await Promise.allSettled(imagenes.slice(i, i + 12).map(r => cache.add(pedir(r))));
  await self.skipWaiting();
})()));

self.addEventListener('activate', ev => ev.waitUntil((async () => {
  for (const c of await caches.keys()) if (c.startsWith(PREFIJO) && c !== CACHE) await caches.delete(c);
  await self.clients.claim();
})()));

self.addEventListener('fetch', ev => {
  const { request } = ev;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  const portada = url.origin + url.pathname === self.registration.scope || url.origin + url.pathname === inicio;
  if (request.mode === 'navigate' && !portada) return;
  ev.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const guardada = await cache.match(portada ? inicio : request, { ignoreSearch: true });
    if (guardada) return guardada;
    const respuesta = await fetch(request);
    if (respuesta.ok && /\/img\//.test(url.pathname)) ev.waitUntil(cache.put(request, respuesta.clone()));
    return respuesta;
  })());
});
