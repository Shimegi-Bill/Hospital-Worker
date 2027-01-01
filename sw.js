// 離線用：有網絡一定攞最新版本，冇網絡（或者 3 秒都未有回應）先用上次嗰份
const CACHE = 'hospital-worker';
const FILES = ['./', 'manifest.json', 'icon-192.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.searchParams.has('vcheck')) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  const net = fetch(e.request.url, {cache: 'no-cache'}).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(key, r.clone());
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  const old = ms => new Promise(ok => setTimeout(ok, ms)).then(() => caches.match(key));
  e.respondWith(Promise.race([net, old(3000).then(r => r || net)]).catch(() => old(0).then(r => r || Response.error())));
});
