/**
 * LUMI — 최소 서비스워커 (PWA · T7)
 *
 * 야심 없는 정적 셸 캐시만: index.html + design 토큰/베이스 CSS. 네트워크 우선,
 * 실패 시 캐시(오프라인 최소 지원). ★ 콘텐츠 OTA(T3)·API·설정은 절대 가로채지 않는다
 * (content/·api/·_versions.json·config.js 는 SW 미개입 → 항상 최신 네트워크).
 * 아이콘/폰트 등 기타도 미개입(브라우저 기본 캐시). 이 파일은 Vercel(프론트)만 배포.
 */
const SHELL = 'lumi-shell-v1';
const SHELL_ASSETS = [
  '/public/index.html',
  '/public/assets/tokens.css',
  '/public/assets/base.css',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_ASSETS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== SHELL).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // ★ OTA/동적은 SW 미개입(항상 네트워크): 콘텐츠 팩·버전 매니페스트·API·배포 설정.
  if (
    /\/(content|api)\//.test(url.pathname) ||
    url.pathname.endsWith('_versions.json') ||
    url.pathname.endsWith('config.js')
  ) {
    return;
  }
  // 정적 셸만 개입: 네트워크 우선(최신), 실패 시 캐시(오프라인). 그 외 경로는 미개입.
  const isShell =
    url.pathname === '/' ||
    url.pathname === '/public/index.html' ||
    url.pathname === '/public/assets/tokens.css' ||
    url.pathname === '/public/assets/base.css';
  if (!isShell) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const clone = res.clone();
        caches.open(SHELL).then((c) => c.put(e.request, clone)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
