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
 * 옵션: --port <n>(기본 5178) · --host <h>(기본 127.0.0.1).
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
    const buf = await readFile(abs);
    const ext = abs.slice(abs.lastIndexOf('.')).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(buf);
  } catch {
    res.writeHead(404).end('not found');
  }
});

server.listen(PORT, HOST, () => {
  // eslint-disable-next-line no-console
  console.log(`\n  yeona dev  →  http://${HOST}:${PORT}\n  (정적 클라이언트 + 목 백엔드 /api/*  ·  php/MySQL 불필요)\n  report 는 dev 규약상 항상 paid — 개발단계 유료 리포트 확인 가능.\n  Ctrl+C 로 종료.\n`);
});
