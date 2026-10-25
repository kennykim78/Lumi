/**
 * LUMI — 로컬 개발 서버 (정적 클라이언트 + 목 백엔드, 한 프로세스 · php/MySQL 불필요)
 *
 * 용도: `npm run dev` → http://127.0.0.1:5178 열면 방 생성/합류/폴링 · 유료 리포트까지
 *   로컬에서 확인 가능. /api/*.php 요청은 tools/mock-api.mjs(인메모리)로, 그 외는 repo 루트
 *   정적 서빙(public/·web/·engine/·content/·i18n/·locale/). 같은 출처라 apiBase='' 그대로 동작.
 *
 * ★ 개발 도구 — 배포 산출물 아님. 프로덕션 백엔드 진실은 api/*.php(Cafe24). 목은 화면 흐름 확인용.
 * ★ report 는 dev 규약상 항상 paid → 개발단계 유료 리포트 확인(실 PG 없음).
 *
 * 옵션: --port <n>(기본 5178) · --host <h>(기본 127.0.0.1) ·
 *   --flags <이름,…>(0366 WK · 걷기용) — `locale/<국가>/config.json` **응답에서만** `features[<이름>] = true` 로 덮어 보낸다(메모리 안 · 파일 쓰기 0).
 *   이름은 `web/flags.js` 기본 플래그 키만(`parseFeatures(null)` 의 키 — 모르는 이름이면 시작에서 던진다).
 *   옵션이 없으면 응답 바이트 = 파일 바이트. ⛔URL 별칭(`?test=`)을 늘리지 않는다(0354 결정) — 걷는 사람은 이 옵션으로 켠다.
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { handleMockApi } from './mock-api.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

function argVal(flag, fallback) {
  const i = process.argv.indexOf(flag);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}
const PORT = Number(argVal('--port', '5178'));
const HOST = argVal('--host', '127.0.0.1');

// ---- 0366 WK — --flags <이름,…> : config.json 응답만 덮는다(메모리 안 · 파일 쓰기 0) ----
// 알려진 이름 = web/flags.js 기본 플래그 키(parseFeatures(null) — 사본을 두지 않는다 · 한쪽만 넓어지는 것을 막는다).
const { parseFeatures } = await import('../web/flags.js');
const KNOWN_FLAGS = Object.keys(parseFeatures(null));
function parseFlagNames() {
  const i = process.argv.indexOf('--flags');
  if (i === -1) return [];
  const raw = process.argv[i + 1];
  if (!raw || raw.startsWith('--')) throw new Error('--flags 에 이름이 없다 — 예: --flags v2CoupleDoor (알려진 이름: ' + KNOWN_FLAGS.join(', ') + ')');
  const names = raw.split(',').map((s) => s.trim()).filter(Boolean);
  if (!names.length) throw new Error('--flags 에 이름이 없다 — 알려진 이름: ' + KNOWN_FLAGS.join(', '));
  for (const n of names) {
    if (!KNOWN_FLAGS.includes(n)) throw new Error('--flags 모르는 이름: ' + JSON.stringify(n) + ' — 알려진 이름: ' + KNOWN_FLAGS.join(', '));
  }
  return [...new Set(names)];
}
const FLAG_NAMES = parseFlagNames();
const CONFIG_PATH_RE = /^\/locale\/[^/]+\/config\.json$/;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || HOST}`);

  // 1) /api/*.php → 목 백엔드(인메모리).
  if (url.pathname.startsWith('/api/')) {
    const handled = await handleMockApi(req, res, url).catch((e) => {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'mock_error', message: String(e && e.message) }));
      return true;
    });
    if (handled) return;
  }

  // 2) config.js 부재 → 빈 설정 주입(콘솔 404 소음 제거 · apiBase='' 로컬).
  if (url.pathname === '/config.js' || url.pathname === '/public/config.js') {
    const js = 'window.LUMI_CONFIG = { apiBase: "", gaId: "" };\n';
    res.writeHead(200, { 'Content-Type': MIME['.js'], 'Cache-Control': 'no-store' });
    res.end(js);
    return;
  }

  // 3) `/` → `/public/index.html` **리다이렉트**(프로덕션 루트 index.php 와 동일 동작).
  //    ★ 여기서 내용을 바로 서빙하면 안 된다 — index.html 의 자산 경로가 상대(`./assets/base.css`)라
  //    `/` 기준으론 `/assets/base.css` 로 풀려 404 → CSS 없이 렌더된다(JS 는 `../web/app.js` 라 우연히 동작해
  //    증상이 가려짐). 리다이렉트해야 `/public/assets/...` 로 정상 해석된다.
  if (url.pathname === '/') {
    res.writeHead(302, { Location: `/public/index.html${url.hash || ''}` });
    res.end();
    return;
  }

  // 4) 정적 서빙(repo 루트). 경로 이탈 차단.
  try {
    const rel = decodeURIComponent(url.pathname);
    const abs = normalize(join(ROOT, rel));
    if (!abs.startsWith(ROOT)) {
      res.writeHead(403).end('forbidden');
      return;
    }
    let buf = await readFile(abs);
    if (FLAG_NAMES.length && CONFIG_PATH_RE.test(url.pathname)) {
      const cfg = JSON.parse(buf.toString('utf8'));
      cfg.features = { ...(cfg.features && typeof cfg.features === 'object' ? cfg.features : {}) };
      for (const n of FLAG_NAMES) cfg.features[n] = true;
      buf = Buffer.from(JSON.stringify(cfg, null, 2) + '\n', 'utf8');
    }
    const ext = abs.slice(abs.lastIndexOf('.')).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(buf);
  } catch {
    res.writeHead(404).end('not found');
  }
});

server.listen(PORT, HOST, () => {
  // eslint-disable-next-line no-console
  console.log(`\n  yeona dev  →  http://${HOST}:${PORT}\n  (정적 클라이언트 + 목 백엔드 /api/*  ·  php/MySQL 불필요)\n  report 는 dev 규약상 항상 paid — 개발단계 유료 리포트 확인 가능.${FLAG_NAMES.length ? `\n  --flags 켜짐(config.json 응답만 덮음 · 파일 0): ${FLAG_NAMES.join(', ')}` : ''}\n  Ctrl+C 로 종료.\n`);
});
