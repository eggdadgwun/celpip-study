// 설치한 앱의 오프라인 지원. 항상 서버의 새 파일을 먼저 받고, 인터넷이 안 될 때만 저장해 둔 것을 쓴다.
// 그래서 설치한 앱이 예전 버전에 멈추지 않는다.
const SHELL = 'celpip-shell-v1', DATA = 'celpip-data-v1', DATA_MAX = 300;
const FILES = ['./', 'style.css', 'fonts/pretendard.css', 'icons.woff2', 'manifest.webmanifest', 'icons/icon-192.png', 'theme.js', 'install.js', 'words.js', 'trends.js', 'kit.js', 'make.js', 'speaking.js', 'writing.js', 'summary.js', 'gamewords.js', 'games.js', 'app.js', 'admin.js', 'update.js', 'i18n-dict.js', 'i18n.js', 'seltip.js'];
const INDEXES = ['data/index.json', 'data/reading/index.json', 'data/speaking/index.json', 'data/writing/index.json'];
const base = new URL('./', self.location).pathname;
const isData = (url) => url.pathname.startsWith(`${base}data/`);
const keyOf = (url) => url.origin + url.pathname.replace(/\/index\.html$/, '/');   // ?v=2 같은 꼬리표는 무시

async function save(url, res) {
  const c = await caches.open(isData(url) ? DATA : SHELL);
  await c.put(keyOf(url), res);
  if (!isData(url)) return;
  const keys = await c.keys();                         // 오래전에 받은 것부터 지운다
  await Promise.all(keys.slice(0, Math.max(0, keys.length - DATA_MAX)).map((k) => c.delete(k)));
}

self.addEventListener('install', (e) => {
  self.skipWaiting();
  // 하나를 못 받아도 설치는 계속한다. 빠진 파일은 다음에 열 때 저장된다.
  e.waitUntil(Promise.allSettled([...FILES, ...INDEXES].map(async (f) => {
    const url = new URL(f, self.location), res = await fetch(url, { cache: 'no-cache' });
    if (res.ok) await save(url, res);
  })));
});

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  // 같은 주소(github.io)의 다른 사이트가 만든 저장소는 건드리지 않도록 이 앱의 이름만 지운다.
  for (const k of await caches.keys()) if (/^celpip-(shell|data)-v\d+$/.test(k) && k !== SHELL && k !== DATA) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  const { request: r } = e, url = new URL(r.url);
  if (r.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(base)) return;
  if (r.headers.has('range') || /\.(mp3|wav|m4a|ogg)$/i.test(url.pathname)) return;   // 음성은 커서 저장하지 않는다
  if (url.searchParams.has('_')) return;               // update.js의 새 버전 확인은 언제나 서버로
  e.respondWith((async () => {
    try {
      const res = await fetch(url.href, { cache: 'no-cache' });   // 브라우저에 남은 예전 파일을 그대로 쓰지 않는다
      if (res.status === 200) e.waitUntil(save(url, res.clone()).catch(() => {}));
      return res;
    } catch (err) {
      const hit = await caches.match(keyOf(url));
      if (hit) return hit;
      throw err;
    }
  })());
});
