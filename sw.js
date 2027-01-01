// 離線用：有網絡一定攞最新版本，冇網絡（或者 3 秒都未有回應）先用上次嗰份
const CACHE = 'hospital-worker';
const FILES = ['./', 'manifest.json', 'icon-192.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url), name = url.pathname.slice(new URL(self.registration.scope).pathname.length);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.searchParams.has('vcheck')) return;
  // 淨係理 App 自己嘅檔案。直接開圖示、README 呢啲唔好掂，唔係會冚咗離線嗰版
  const page = name === '' || name === 'index.html', key = page ? './' : name;
  if (!FILES.includes(key)) return;
  const good = r => r.ok && !r.redirected && (!page || (r.headers.get('content-type') || '').includes('text/html'));
  const net = fetch(e.request.url, {cache: 'no-cache'}).then(async r => {
    if (good(r)) await (await caches.open(CACHE)).put(key, r.clone());
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  const old = ms => new Promise(ok => setTimeout(ok, ms)).then(() => caches.match(key));
  const sure = net.then(r => r.ok ? r : old(0).then(c => c || r));      // 伺服器出錯：用上次嗰份
  e.respondWith(Promise.race([sure, old(3000).then(r => r || sure)]).catch(() => old(0).then(r => r || Response.error())));
});
