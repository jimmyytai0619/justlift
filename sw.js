// Offline support: the app opens and works with no signal.
// The list below is written by scripts/release.mjs. Run it before every push: it gives each file its fingerprint.
const FILES = {
  '/index.html': 'c870098ddefbad51',
  '/app.js': '0e0062dfe0561606',
  '/merge.js': '8cd13a6bd63c5bb9',
  '/exercises.js': 'de25e51970d62b5b',
  '/moves.js': '7d6f933023b4b79d',
  '/steps.js': '490662172ab20e39',
  '/gyms.js': 'd1471b66587f1606',
  '/style.css': 'd52d527b5f545c38',
  '/manifest.webmanifest': '056f5fa5e8ffa26d',
  '/icon-192.png': 'bbca62967606395d',
  '/icon-512.png': '24d6f07144faaf2a',
  '/apple-touch-icon.png': '4066d7ced4ca9ec9',
};
// release-end
const CACHE = 'justlift-' + Object.values(FILES).map(h => h.slice(0, 6)).join('');

// Take a new version only when every file matches its fingerprint. While an update is still spreading over
// the servers, old and new files can be mixed: then nothing changes and the browser tries again later.
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const got = await Promise.all(Object.entries(FILES).map(async ([path, want]) => {
      const res = await fetch(path, { cache: 'reload' });
      const body = await res.clone().arrayBuffer();
      if (!res.ok || hex(await crypto.subtle.digest('SHA-256', body)).slice(0, 16) !== want) throw new Error('not the new version yet: ' + path);
      return [path, res];
    }));
    const cache = await caches.open(CACHE);
    await Promise.all(got.map(([path, res]) => cache.put(path, res)));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = url.pathname === '/' ? '/index.html' : url.pathname;
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || fetch(e.request)));
});
