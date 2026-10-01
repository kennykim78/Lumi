/**
 * 사람 상세(`#/people/:id`) 리포트 재열람 — 경로 A(박스 안 「← 다시 보기」) 버그.
 *
 * `0329-order-...md` §2-8 · §3 B5. K-009 체크 ⑤ 원자료(`_workspace/0328/k009/c5-head.txt` ==
 * `c5-origin.txt`)로 이미 확정: 경로 A 만 HEAD·origin **둘 다** 「뒤로 뒤 다시 안 열림」(v1 버그 ·
 * e85cd90 회귀 아님 · 프로덕에도 있다). 뒤로 가는 손 셋:
 *   A 리포트 상자 안 「← 다시 보기」(`common.backToForm`) → 같은 화면에서 `[data-act="report"]` 다시
 *   B 머리 뒤로(`[data-act="back"]` → #/people) → 목록에서 다시 들어와 `[data-act="report"]`
 *   C B 뒤 브라우저 뒤로(`history.back` → #/people/p2) → `[data-act="report"]`
 * 「열렸다」 = 보이는 「← 다시 보기」 단추 수 ≥ 1 그리고 보이는 리포트 본문 글자 수(상자 innerText) > 200.
 *
 * ★B·C 무변경 증거 — 상자(outerHTML) sha256 을 HEAD(이 버그를 고치기 전)에서 두 번 독립 측정해
 *   바이트 동일을 먼저 확인한 값을 아래 `HEAD_BC_BOX_SHA256` 에 얼렸다(`_workspace/0329/people-reopen/
 *   head-run1.json` == `head-run2.json`, raw diff 0). 고치는 수정은 B·C 손이 지나는 코드(라우터
 *   전체 재렌더)를 건드리지 않으므로 고친 뒤에도 이 해시가 그대로여야 한다 — 바뀌면 회귀.
 *
 * 핀 의미론 불변: `pinReportOnce` 는 키당 "답 있는 레코드"를 덮지 않는다(이 시험은 핀 내용을 보지
 * 않는다 — 열림/안열림과 B·C 해시만). 엔진·시드·캐시 키 무접촉.
 *
 * ⚠️무겁다(브라우저). playwright 가 없으면 **건너뛴다**. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { createHash } from 'node:crypto';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const BACK_LABEL = KO.common.backToForm;

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

/** HEAD(이 고침 전) 두 독립 실측에서 바이트 동일을 확인한 B·C 상자 해시(§위 docstring). */
const HEAD_BC_BOX_SHA256 = 'eaad7ca13386182ae5c2d8877e3c96abe642df41b57a78634664f4017907fc6d';

const SEED = {
  'lumi:anonId': 'anon_fixed_0329',
  'lumi:ageConfirmed': '1',
  'lumi:selfBirth': '1993-05-21',
  'lumi:people': JSON.stringify([{ id: 'p2', nickname: 'SY', birth: '1994-03-02', relation: 'date' }]),
};

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};

function serve() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve({ server, base: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

const sha = (s) => createHash('sha256').update(s || '').digest('hex');

const probeState = (page) => page.evaluate((label) => {
  const btns = [...document.querySelectorAll('button')].filter((b) => b.textContent === label && !!b.offsetParent);
  const box = btns[0] ? btns[0].closest('section') : null;
  return { hash: location.hash, backBtnsVisible: btns.length, boxText: box ? box.innerText.length : 0, boxHtml: box ? box.outerHTML : '' };
}, BACK_LABEL);
const opened = (s) => s.backBtnsVisible >= 1 && s.boxText > 200;

async function openDetail(page) {
  await page.locator('[data-act="report"]').first().waitFor({ state: 'visible', timeout: 20000 });
}
async function clickReport(page) {
  await page.locator('[data-act="report"]').first().click();
  await page.waitForTimeout(1500);
}

async function withSeededPage(browser, fn) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
  await ctx.addInitScript((seed) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
  }, SEED);
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-09-30T09:00:00+09:00'));
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  try {
    await page.goto(`${(await fn.base)}/public/index.html#/people/p2`, { waitUntil: 'domcontentloaded' });
    await openDetail(page);
    await clickReport(page);
    const first = await probeState(page);
    const second = await fn.step(page);
    return { first, firstOpened: opened(first), second, secondOpened: opened(second), errors };
  } finally {
    await ctx.close();
  }
}

async function runAll() {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const pathA = await withSeededPage(browser, {
      base,
      step: async (page) => {
        await page.locator('button', { hasText: BACK_LABEL }).first().click();
        await page.waitForTimeout(300);
        await clickReport(page);
        return probeState(page);
      },
    });
    const pathB = await withSeededPage(browser, {
      base,
      step: async (page) => {
        await page.locator('[data-act="back"]').first().click();
        await page.waitForTimeout(500);
        await page.locator('a[href="#/people/p2"]').first().click();
        await openDetail(page);
        await clickReport(page);
        return probeState(page);
      },
    });
    const pathC = await withSeededPage(browser, {
      base,
      step: async (page) => {
        await page.locator('[data-act="back"]').first().click();
        await page.waitForTimeout(500);
        await page.goBack();
        await openDetail(page);
        await clickReport(page);
        return probeState(page);
      },
    });
    return { pathA, pathB, pathC };
  } finally {
    await browser.close();
    server.close();
  }
}

let cached = null;
function all() {
  cached ||= runAll();
  return cached;
}

const OPTS = { skip: SKIP, timeout: 180000 };

test('A ★★사람 상세 — 박스 안 「← 다시 보기」 뒤 리포트를 다시 열 수 있다(0329 §2-8)', OPTS, async () => {
  const { pathA } = await all();
  assert.deepEqual(pathA.errors, [], `pageerror ${JSON.stringify(pathA.errors)}`);
  assert.equal(pathA.firstOpened, true, `★첫 열기부터 실패 ${JSON.stringify(pathA.first)}`);
  assert.equal(pathA.secondOpened, true, `★「← 다시 보기」 뒤 리포트가 다시 안 열린다 ${JSON.stringify({ ...pathA.second, boxHtml: undefined })}`);
});

test('B ★목록 거쳐 재진입 — 열림 + 상자 바이트가 HEAD 와 같다(무변경 가드)', OPTS, async () => {
  const { pathB } = await all();
  assert.equal(pathB.secondOpened, true, `★경로 B 가 깨졌다 ${JSON.stringify({ ...pathB.second, boxHtml: undefined })}`);
  assert.equal(sha(pathB.second.boxHtml), HEAD_BC_BOX_SHA256, '★경로 B 의 상자 내용이 고치기 전(HEAD)과 달라졌다');
});

test('C ★브라우저 뒤로 — 열림 + 상자 바이트가 HEAD 와 같다(무변경 가드)', OPTS, async () => {
  const { pathC } = await all();
  assert.equal(pathC.secondOpened, true, `★경로 C 가 깨졌다 ${JSON.stringify({ ...pathC.second, boxHtml: undefined })}`);
  assert.equal(sha(pathC.second.boxHtml), HEAD_BC_BOX_SHA256, '★경로 C 의 상자 내용이 고치기 전(HEAD)과 달라졌다');
});
