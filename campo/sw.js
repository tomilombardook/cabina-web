// Guarda la app para que abra sin señal. Con señal pide siempre la última; si no contesta en 3 s, usa la guardada.
const CAJA = 'campo-2';
const ARCHIVOS = ['./', 'estilo.css', 'manifest.webmanifest', 'js/app.js', 'js/datos.js', 'js/videos.js', 'js/copiar.js', 'js/dibujo.js', 'js/exportar.js', 'js/iconos.js', 'js/youtube.js',
  'fuentes/inter-latin-variable.woff2', 'fuentes/poppins-latin-600-normal.woff2', 'fuentes/poppins-latin-700-normal.woff2',
  'iconos/icono-192.png', 'iconos/icono-512.png', 'iconos/apple-touch-icon.png', 'iconos/favicon-32.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CAJA).then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CAJA && k.startsWith('campo-')) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const caja = await caches.open(CAJA);
    const red = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) caja.put(e.request, r.clone()); return r; });
    const guardado = await caja.match(e.request, { ignoreSearch: true });
    if (!guardado) return red;
    red.catch(() => {});
    return Promise.race([red.catch(() => guardado), new Promise((s) => setTimeout(() => s(guardado), 3000))]);
  })());
});
