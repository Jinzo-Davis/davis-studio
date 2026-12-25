// Cho mở lại app khi mất mạng. Luôn lấy bản mới từ mạng trước; mất mạng mới dùng bản đã nhớ.
const KHO = 'ds-file-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(Promise.all([self.clients.claim(), caches.delete('ds-nen-1')])));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !/^\/ds-file(\/|$)/.test(u.pathname) || u.pathname.startsWith('/ds-file/font/')) return;
  e.respondWith((async () => {
    const kho = await caches.open(KHO);
    try {
      const r = await fetch(e.request);
      if (r.ok) {
        // File trong assets/ có mã theo nội dung: bản cũ không còn dùng nữa thì dọn khi trang mới tải xong.
        if (e.request.mode === 'navigate') { const cu = (await kho.keys()).filter((q) => q.url.includes('/assets/')); if (cu.length > 40) await Promise.all(cu.map((q) => kho.delete(q))); }
        await kho.put(e.request.mode === 'navigate' ? '/ds-file' : e.request, r.clone());
      }
      return r;
    } catch (x) {
      const c = await kho.match(e.request.mode === 'navigate' ? '/ds-file' : e.request);
      if (c) return c;
      throw x;
    }
  })());
});
