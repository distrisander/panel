/* Service worker del panel de Distrisander (vive en /panel/; el catálogo tiene el suyo en /catalogo/).
   · Las páginas (.html) van «red primero»: siempre se ve la versión más nueva; sin internet se abre la última guardada.
   · Íconos, letras y la librería de Excel: lo guardado primero, y se renuevan en segundo plano.
   · NUNCA toca otros orígenes (el servidor de Apps Script): los pedidos y precios siempre van a la red.
   · La caché se llama «ds-panel-…» y solo borra cachés «ds-panel-…» viejas: el catálogo vive en el mismo dominio y tiene las suyas.
   Cuando cambie este archivo o la lista de abajo, sube el número de VERSION. */
const VERSION = '2026-12-07-5';
const PREFIJO = 'ds-panel-';
const CACHE = PREFIJO + VERSION;
const PRECACHE = ['index.html', 'fotos.html', 'manifest.webmanifest', 'icons/panel-192.png', 'icons/panel-512.png', 'icons/panel-apple-touch-icon.png', 'icons/favicon-64.png', 'img/marca/logo-dorado.svg', 'img/marca/marca-dorado.svg', 'img/marca/logo-negro.svg', 'fonts/inter-latin.woff2', 'fonts/playfair-latin.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIJO) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;                      // el servidor: directo a la red
  if (u.pathname.indexOf('/catalogo/') > -1) return;                   // las fotos del catálogo tienen su propia memoria
  const llave = new Request(u.origin + u.pathname);                    // sin parámetros: una sola copia de cada página
  const esPagina = r.mode === 'navigate' || /\.html$/.test(u.pathname) || /\/$/.test(u.pathname);
  if (esPagina) {
    e.respondWith(
      fetch(r).then((resp) => {
        if (resp && resp.ok) { const copia = resp.clone(); caches.open(CACHE).then((c) => c.put(llave, copia)); }
        return resp;
      }).catch(() => caches.match(llave).then((g) => g || caches.match('index.html')))
    );
    return;
  }
  e.respondWith(
    caches.match(r).then((g) => {
      const red = fetch(r).then((resp) => {
        if (resp && resp.status === 200) { const copia = resp.clone(); caches.open(CACHE).then((c) => c.put(r, copia)); }
        return resp;
      }).catch(() => g);
      return g || red;
    })
  );
});
