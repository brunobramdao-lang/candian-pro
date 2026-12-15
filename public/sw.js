// Service worker do Candian Pro: permite instalar como app e abre a tela mesmo com internet fraca.
// Dados (api) sempre vêm do servidor; arquivos do app usam a rede primeiro e o cache como reserva.
const CACHE = 'candianpro-v6';
const BASE = ['/', '/styles.css', '/app.js', '/calc.js', '/pix.js', '/vendor/qrcode.js', '/manifest.webmanifest', '/marca/icone-192.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/tutoriais/')) return;
  e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); return r; })
    .catch(() => caches.match(e.request).then((r) => r || caches.match('/'))));
});
