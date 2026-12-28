// KSB Games: sitedeki her dosyayı kullanmadan önce sunucuya "değişti mi?" diye sorar.
// Değişmediyse tarayıcıdaki kopya kullanılır (yeniden inmez), değiştiyse yenisi gelir. İnternet yoksa eldeki kopya açılır.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.cache !== 'default' && r.cache !== 'no-cache' || r.headers.has('range') || u.pathname.startsWith('/thumbs/')) return;
  e.respondWith(fetch(r, { cache: 'no-cache' }).catch(() => fetch(r, { cache: 'force-cache' })));
});
