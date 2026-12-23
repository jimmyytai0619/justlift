// Offline support: the app opens and works with no signal.
// The list below is written by scripts/release.mjs. Run it before every push: it gives each file its fingerprint.
const FILES = {
  '/index.html': '7008c7b0663ecea9',
  '/app.js': 'bcc1db854a23d309',
  '/merge.js': 'f4a318ff014878cf',
  '/exercises.js': '80de2b46c921bf1d',
  '/moves.js': '6a4a34dd556c80ad',
  '/steps.js': '471a96d9e66c5b1f',
  '/gyms.js': '80c1ede498bb208f',
  '/style.css': 'c54410dbe21f2c5e',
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
