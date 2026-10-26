/**
 * v2 생일 칸 부품(`web/screens/v2-skeleton-bits.js targetForm`)의 **「이 부품이 세운 문장만 걷는다」 가드** 잠금 — 0366 TV (qa-VN2 D2).
 *
 * 가드 = `form.hideBirthNote` 의 `if (shown !== null && capText() === shown) fieldError(input, null)`.
 *   피커가 같은 fieldError 노드에 제 문장(음력 오류 · 피커 invalid)을 썼으면 그 문장은 피커 몫이라 부품이 걷으면 안 된다.
 *   qa-VN2 실측: 이 가드를 지워도 기존 시험이 하나도 안 울렸다(잠금 0).
 *
 * 단언(HEAD 사본에서 초록 · 가드를 깬 뮤턴트 둘에서 각각 빨강):
 *   G1 부품이 세운 문장(showBirthNote) → hideBirthNote = 노드 사라짐(양성 대조 · 가드가 지나치게 막지 않는다)
 *   G2 부품이 세운 뒤 **피커가 같은 노드 글을 덮어쓰면** → hideBirthNote 가 그 노드를 안 건드린다(글 유지 · aria-invalid 유지)
 *   G3 부품이 한 번도 안 세웠는데(shown=null) 피커 문장이 서 있으면 → hideBirthNote 가 안 건드린다
 *   뮤턴트 둘 + 동치 하나(서버가 메모리에서 변환해 내려준다 · 디스크 사본 0) —
 *     M_noGuard   가드 통째 제거(`fieldError(input, null)` 만)        → G2 · G3 빨강
 *     (M_noShown `shown !== null &&` 절 제거는 **동치 뮤턴트** — 실측 G1~G3 전부 초록. shown=null 이면 capText() 는 문자열 또는 null 이라
 *      `=== shown` 이 노드 있을 땐 거짓 · 없을 땐 fieldError(input,null) 무해. 그 절은 잠글 수 없는 중복이라 목록에서 뺀다 — 원자료 raw/D2-run1.txt)
 *     M_noText    `&& capText() === shown` 절 제거                      → G2 빨강
 *   뮤턴트가 안 만들어졌으면(표지 1 회 아님) INVALID 로 던진다. 집계와 이름을 따로 뽑아 어긋나도 INVALID.
 *
 * ⚠️★이 자가 안 보는 것: 실제 BirthPicker 가 노드에 쓰는 경로(여기선 `fieldError(input, 문장)` 을 직접 부른다 — 피커와 같은 함수) ·
 *   v2 화면 둘(궁합 · 상대 보기)이 이 부품을 쓰는 배선 · 픽셀 · 다크 · vi. 관측 창 = 브라우저 한 컨텍스트에서 부품 하나(window.__tv).
 * ⚠️브라우저. playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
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

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};
const BITS = '/web/screens/v2-skeleton-bits.js';
const GUARD = 'if (shown !== null && capText() === shown) fieldError(input, null);';
const PAGE = `<!doctype html><meta charset="utf-8"><body><script type="module">
import { targetForm } from '${BITS}';
import { fieldError } from '/web/ui/feedback/fieldError.js';
window.__tv = { targetForm, fieldError };
window.__ready = true;
</script></body>`;

function serve(transform) {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    if (path === '/__tv.html') { res.writeHead(200, { 'content-type': MIME['.html'] }).end(PAGE); return; }
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    if (path === BITS && transform) body = Buffer.from(transform(body.toString('utf8')), 'utf8');
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve({ server, base: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

/** 한 판(= 변환 하나)에서 G1~G3 을 돌려 {G1,G2,G3: 'ok'|사유} 를 돌려준다. */
async function runOnce(browser, transform) {
  const { server, base } = await serve(transform);
  const ctx = await browser.newContext();
  try {
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e.message).split('\n')[0]));
    await page.goto(`${base}/__tv.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 15000 });
    const r = await page.evaluate(() => {
      const { targetForm, fieldError } = window.__tv;
      const mk = () => {
        const form = targetForm('tv-birth', () => {});
        document.body.appendChild(form);
        return { form, input: form.querySelector('#tv-birth') };
      };
      const state = (form) => {
        const cap = form.querySelector('.feedback-field-error');
        return { n: form.querySelectorAll('.feedback-field-error').length, text: cap ? cap.querySelector('.feedback-field-error__msg').textContent : null };
      };
      const out = {};
      // G1 — 부품이 세운 문장은 부품이 걷는다
      { const { form } = mk(); form.showBirthNote('부품 문장'); const a = state(form); form.hideBirthNote(); const b = state(form);
        out.G1 = a.n === 1 && a.text === '부품 문장' && b.n === 0 ? 'ok' : `전 ${JSON.stringify(a)} 후 ${JSON.stringify(b)}`; }
      // G2 — 부품이 세운 뒤 피커가 같은 노드 글을 덮어쓰면 부품은 걷지 않는다
      { const { form, input } = mk(); form.showBirthNote('부품 문장'); fieldError(input, '피커 문장'); form.hideBirthNote(); const b = state(form);
        out.G2 = b.n === 1 && b.text === '피커 문장' && input.getAttribute('aria-invalid') === 'true' ? 'ok' : `후 ${JSON.stringify(b)} invalid=${input.getAttribute('aria-invalid')}`; }
      // G3 — 부품이 안 세웠는데 피커 문장이 서 있으면 부품은 걷지 않는다
      { const { form, input } = mk(); fieldError(input, '피커 문장'); form.hideBirthNote(); const b = state(form);
        out.G3 = b.n === 1 && b.text === '피커 문장' ? 'ok' : `후 ${JSON.stringify(b)}`; }
      return out;
    });
    if (errs.length) r.pageerror = errs.join(' | ');
    return r;
  } finally {
    await ctx.close();
    server.close();
  }
}

test('D2 ★「이 부품이 세운 문장만 걷는다」 가드 — HEAD 초록 · 가드를 깬 뮤턴트 둘은 이름으로 빨강', { skip: SKIP, timeout: 120000 }, async (t) => {
  const src = await readFile(join(ROOT, 'web', 'screens', 'v2-skeleton-bits.js'), 'utf8');
  assert.equal(src.split(GUARD).length - 1, 1, `가드 표지 「${GUARD}」 가 정확히 1 회가 아니다(INVALID)`);
  const sub = (to) => (s) => {
    const out = s.replace(GUARD, to);
    if (out === s) throw new Error('INVALID — 뮤턴트가 안 만들어졌다(NOOP)');
    return out;
  };
  const MUTANTS = {
    M_noGuard: sub('fieldError(input, null);'),
    M_noText: sub('if (shown !== null) fieldError(input, null);'),
  };
  const EXPECT_RED = { M_noGuard: ['G2', 'G3'], M_noText: ['G2'] };
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const head = await runOnce(browser, null);
    t.diagnostic('HEAD 사본 ' + JSON.stringify(head));
    assert.deepEqual(head, { G1: 'ok', G2: 'ok', G3: 'ok' }, 'HEAD 가 초록이 아니다');
    const redByName = {};
    for (const [name, fn] of Object.entries(MUTANTS)) {
      const r = await runOnce(browser, fn);
      const red = ['G1', 'G2', 'G3'].filter((k) => r[k] !== 'ok');
      redByName[name] = red;
      t.diagnostic(`${name} 빨강 [${red.join(',')}] 원자료 ${JSON.stringify(r)}`);
    }
    const redCount = Object.values(redByName).filter((v) => v.length > 0).length;
    const redNames = Object.keys(redByName).filter((k) => redByName[k].length > 0);
    assert.equal(redCount, redNames.length, 'INVALID — 집계 ≠ 이름');
    t.diagnostic(`뮤턴트 ${Object.keys(MUTANTS).length} · 빨강 ${redCount} [${redNames.join(',')}]`);
    assert.deepEqual(redByName, EXPECT_RED, '뮤턴트가 기대한 단언에서 빨강이 아니다');
  } finally {
    await browser.close();
  }
});
