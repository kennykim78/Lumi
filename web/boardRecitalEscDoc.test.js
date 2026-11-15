/**
 * FX-F ③ — D2: 낭독 본문(div) 탭으로 포커스가 body 로 가면 Esc 가 안 닫던 구조 한계(0433 §4 D2 · qa-E).
 *   고침: 낭독이 열려 있는 동안 **문서 단위** keydown 이 Esc 를 받아 닫는다(닫히면 떼어낸다) · 포커스는 입구로(기존 복귀 그대로) · 새 글자 0.
 *
 *   E1 ★입구에서 열기 → 본문(div) 클릭(포커스 = body) → Esc → 닫힘 · 포커스 = 입구.
 *   E2 대조군: 안쪽 「작게 보기」 에 포커스가 있을 때 Esc → 닫힘 · 포커스 = 입구(기존 경로 불변).
 *   E3 대조군: 닫힌 뒤 Esc → 아무 일 없음(onClose 호출 수 그대로 · 리스너 누수 0) · 다시 열어 Esc → 한 번만 닫힘.
 *   E4 3 회 원자료 동일.
 *
 * 관측 범위(적는다): Chromium 1종 · 모듈을 빈 문서에 직접 붙여 본다(보드 화면 전체 아님 — 보드의 입구는 같은 `open(from)` 호출).
 *   안 보는 것: 보드 화면 안의 낭독 · 스크린리더 · 모바일 키보드. ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8' };
function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => { server.off('error', reject); resolve({ server, base: `http://127.0.0.1:${server.address().port}` }); });
  });
}

async function run(browser, base) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${base}/public/join.html`);   // 아무 문서나 — 모듈은 아래에서 직접 붙인다
  await page.evaluate(async (url) => {
    /* 문서에 걸린 keydown 리스너 수(누수 검사 E3) — 같은 함수 참조는 한 번만 센다(DOM 규칙). */
    const live = new Set();
    window.__docKeydown = () => live.size;
    const add = document.addEventListener.bind(document); const rem = document.removeEventListener.bind(document);
    document.addEventListener = (type, fn, o) => { if (type === 'keydown') live.add(fn); return add(type, fn, o); };
    document.removeEventListener = (type, fn, o) => { if (type === 'keydown') live.delete(fn); return rem(type, fn, o); };
    const { createRecital } = await import(url);
    document.body.replaceChildren();
    const entry = document.createElement('button'); entry.id = 'entry'; entry.textContent = 'e';
    const closes = { n: 0 };
    window.__closes = closes;
    const r = createRecital((k) => k, [{ label: 'a', title: 'b', line: 'c' }], { onClose: () => { closes.n += 1; } });
    document.body.append(entry, r.el);
    window.__r = r;
  }, `${base}/web/boardRecital.js`);
  const state = () => page.evaluate(() => ({ hidden: document.querySelector('.board-recital').hidden, active: document.activeElement && (document.activeElement.id || document.activeElement.tagName), closes: window.__closes.n, docKeydown: window.__docKeydown() }));
  const open = () => page.evaluate(() => { const e = document.getElementById('entry'); e.focus(); window.__r.open(e); });
  const out = {};
  await open();
  out.e1_opened = await state();
  await page.evaluate(() => { const b = document.querySelector('.board-recital__line'); b.dispatchEvent(new MouseEvent('click', { bubbles: true })); document.activeElement && document.activeElement.blur(); });
  out.e1_afterBodyTap = await state();
  await page.keyboard.press('Escape');
  out.e1_afterEsc = await state();
  await open();
  out.e2_opened = await state();   // 포커스 = 「작게 보기」
  await page.keyboard.press('a');   // Esc 가 아닌 키 = 무반응(문서 리스너가 키를 가린다)
  out.e2_afterOtherKey = await state();
  await page.keyboard.press('Escape');
  out.e2_afterEsc = await state();
  await page.keyboard.press('Escape');
  out.e3_closedEsc = await state();
  await open();
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press('Escape');
  out.e3_reopenEsc = await state();
  out.errors = errors;
  await page.close();
  return out;
}

test('E1~E4 본문 탭 뒤 Esc 가 닫는다 · 포커스 = 입구 · 대조군 · 3회 원자료 동일', { skip: SKIP, timeout: 300000 }, async () => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const raws = [];
  try { for (let i = 0; i < 3; i++) raws.push(JSON.stringify(await run(browser, base))); } finally { await browser.close(); server.close(); }
  assert.equal(new Set(raws).size, 1, 'E4 3회 원자료 동일');
  const o = JSON.parse(raws[0]);
  assert.deepEqual(o.errors, []);
  assert.equal(o.e1_opened.hidden, false);
  assert.equal(o.e1_afterBodyTap.active, 'BODY', 'E1 전제 — 본문 탭 뒤 포커스는 body');
  assert.equal(o.e1_afterEsc.hidden, true, 'E1 Esc 가 닫는다');
  assert.equal(o.e1_afterEsc.active, 'entry', 'E1 포커스 = 입구');
  assert.equal(o.e1_afterEsc.closes, 1);
  assert.equal(o.e2_afterOtherKey.hidden, false, 'E2 Esc 아닌 키는 안 닫는다');
  assert.equal(o.e2_afterEsc.hidden, true, 'E2 기존 경로');
  assert.equal(o.e2_afterEsc.active, 'entry', 'E2 포커스 = 입구');
  assert.equal(o.e2_afterEsc.closes, 2);
  assert.equal(o.e1_opened.docKeydown, 1, 'E3 열린 동안 문서 리스너 1');
  assert.equal(o.e1_afterEsc.docKeydown, 0, 'E3 닫히면 문서 리스너 0(누수 0)');
  assert.equal(o.e3_closedEsc.docKeydown, 0);
  assert.equal(o.e3_closedEsc.closes, 2, 'E3 닫힌 뒤 Esc = 무반응');
  assert.equal(o.e3_reopenEsc.hidden, true);
  assert.equal(o.e3_reopenEsc.closes, 3, 'E3 다시 열어 Esc = 한 번만 닫힘');
});
