const VERSION = '1.0.2';
const PREFIX = 'fit-app-';
const CACHE = PREFIX + VERSION;

const urlFor = path => new URL(path, self.registration.scope).href;
const shell = urlFor('index.html');
const assets = new Set([
  'index.html', 'css/style.css', 'manifest.webmanifest',
  'js/app.js', 'js/core/game.js', 'js/core/rules.js', 'js/core/storage.js',
  'js/ui/feedback.js', 'js/ui/rules.js', 'js/ui/view.js',
  'data/cards.json', 'data/jokers.json', 'assets/wordmark.svg', 'assets/icon.svg',
  'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-maskable-512.png',
  'assets/apple-touch-icon.png',
  'assets/fonts/abril.woff2', 'assets/fonts/poppins.woff2', 'assets/fonts/poppins-semibold.woff2',
].map(urlFor));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([...assets].map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const knownPage = request.mode === 'navigate' &&
    (url.pathname === new URL(self.registration.scope).pathname || url.pathname === new URL(shell).pathname);
  if (!assets.has(url.href) && !knownPage) return;

  // Serve a complete version of the installed app while the browser checks sw.js for updates.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(knownPage ? shell : request)) ?? fetch(request);
  })());
});
