// Opens from the saved copy straight away, and fetches any newer version in the
// background so it is ready the next time the app is opened.
const PREFIX = 'reading-tree-';
const CACHE = PREFIX + 'v1';
const FILES = [
  './',
  'manifest.webmanifest',
  'fonts/andika-latin-400.woff2',
  'fonts/andika-latin-700.woff2',
  'fonts/fredoka-latin-500.woff2',
  'fonts/fredoka-latin-700.woff2',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const key = request.mode === 'navigate' ? './' : request;

  const fresh = caches.open(CACHE).then(async cache => {
    const response = await fetch(request.url, { cache: 'no-cache' });
    if (response.ok) await cache.put(key, response.clone());
    return response;
  });
  event.waitUntil(fresh.catch(() => {}));
  event.respondWith(caches.open(CACHE).then(cache => cache.match(key)).then(saved => saved || fresh));
});
