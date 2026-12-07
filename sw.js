// Service worker do Diário da Dieta: o app abre sem internet.
// A tela vem da rede quando dá (para pegar versões novas) e do cache quando não dá.
const CACHE = 'diario-1.1.1-202612071416';
const BASE = ['./', 'index.html', 'ponte.js', 'manifest.webmanifest', 'icones/apple-touch-icon.png', 'icones/icone-192.png', 'icones/icone-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('diario-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // servidor e modelos de IA seguem direto
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
