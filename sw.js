// YEDİTEPE — önce ağdan en yeni sürüm, internet yoksa son açılan sürüm
const DEPO = 'yeditepe-3';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(K => Promise.all(K.filter(k => k.startsWith('yeditepe-') && k !== DEPO).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || q.headers.has('range')) return;
  const bizim = u.origin === location.origin, yazi = /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname); if (!bizim && !yazi) return;
  const sakla = async r => { if (r && r.status === 200) { const c = await caches.open(DEPO); await c.put(q, r.clone()); } return r; };
  e.respondWith((async () => {
    if (yazi) { const v = await caches.match(q); if (v) return v; return sakla(await fetch(q)); }
    try { return await sakla(await fetch(q)); } catch (x) { const v = await caches.match(q, { ignoreSearch: true }) || (q.mode === 'navigate' && await caches.match('./')); if (v) return v; throw x; }
  })());
});
