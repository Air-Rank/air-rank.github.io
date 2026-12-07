/* 에어랭크 서비스 워커: 한 번 연 화면·사진을 저장해 두고, 인터넷이 끊겨도 마지막으로 본 화면을 보여줘요. */
const CACHE = 'airrank-v4';
const CORE = ['./', './index.html', './privacy.html', './terms.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // 리뷰(Supabase)·폰트 등 바깥 요청은 건드리지 않아요

  // 페이지: 항상 최신을 먼저 받고, 안 되면 저장본
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put('./index.html', c)); return r; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // 사진·아이콘: 저장본을 바로 보여주고 뒤에서 새로 받아 둬요
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(r => {
        if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); }
        return r;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
