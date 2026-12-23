/**
 * 접힌 행 값 요약 — 진짜 DOM(크로뮴) 판 — ★판정 `0397 §2-1`(T-B ③ · N1) · 가짜 DOM(FakeEl)에는 HTML 파서가 없어
 *   `textContent` → `innerHTML` 뮤턴트가 「우연히」 죽었다(qa-T). 여기서는 **진짜 파서**로 같은 뮤턴트를 죽인다.
 *
 *   V1 앱 온보딩 마운트(`mountOnboarding`) 위에서 이름 칸 값을 `<b>1` 로 두고 input 사건 ⇒ 접힌 이름 행 값 칸 `textContent` === `<b>1`
 *      (글자 그대로) ∧ 행 안 `b` 요소 0 ∧ 행 안 요소 이름 = {span 만} ∧ 값 칸 자식 노드 = 텍스트 노드 하나.
 *   V2 `<img src=x onerror=…>` · `&amp;` · 앞뒤 공백 · `'"` 도 글자 그대로(공백만 trim) — 실행된 사건 0(`window.__x` 미설정).
 *   V3 시 칸 `unknown` → 값 칸 글자 = t('saju.hourUnknown') ∧ `--unset` 클래스. 시진 값 → 값 칸 0(0396 §2-3 멈춤 칸 그대로).
 *   V4 이름을 비우면 값 칸 자체가 빠진다(앞 판 바이트 꼴).
 *   N=3 원자료 동일.
 *
 * 죽이는 뮤턴트: N1(web/ui/OptionalFold.js `s.val.textContent = v.text` → `s.val.innerHTML = v.text`) → V1 빨강(진짜 `b` 생김).
 *
 * ⚠️이 자가 안 보는 것: 앱의 실제 길에서 이 값이 서는지는 안 본다(온보딩은 프리필 0 이고 접힌 칸이 숨어 있어 값이 서는 길이 없다 — qa-T) ·
 *   이 시험은 `mountOnboarding` 의 접힘 배선 + 진짜 DOM 의 값 칠하기만 본다 · 360×640 한 판 · KO 한 판.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const J = (x) => JSON.stringify(x);

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf',
};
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
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve({ server, base: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

const NAMES = ['<b>1', '<img src=x onerror="window.__x=1">', '  &amp; \'"<  ', ''];

async function round(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 } });
  await ctx.addInitScript(() => {
    if (sessionStorage.getItem('__seeded')) return;
    localStorage.clear();
    localStorage.setItem('lumi:anonId', 'anon_fixed_0397fold');
    sessionStorage.setItem('__seeded', '1');
  });
  await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
  await ctx.addInitScript(() => { try { localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), ageOneTap: false })); } catch { /* storage blocked */ } }); // the one-tap age screen has its own test
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  await page.goto(`${base}/public/index.html#/`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-act="start"]').waitFor({ state: 'attached', timeout: 20000 });
  const r = await page.evaluate(async (names) => {
    const { mountOnboarding } = await import('/web/screens/onboarding.js');
    const { t } = await import('/web/i18nClient.js');
    const host = document.createElement('div');
    document.body.appendChild(host);
    mountOnboarding(host, { birth: '', name: '', hour: '', hourOptions: [{ value: '0', label: 'h0' }, { value: '10', label: 'h10' }], calendar: null });
    const nameEl = host.querySelector('#onb-name');
    const hourEl = host.querySelector('#onb-hour');
    const rowOf = (k) => host.querySelector(`[data-act="optRow"][data-row="${k}"]`);
    const probe = (k) => {
      const row = rowOf(k);
      const val = row ? row.querySelector('.settings-row__value') : null;
      return {
        rowCount: row ? 1 : 0,
        valueCount: row ? row.querySelectorAll('.settings-row__value').length : 0,
        text: val ? val.textContent : null,
        cls: val ? val.className : null,
        childNodes: val ? [...val.childNodes].map((n) => n.nodeName) : null,
        descendantTags: row ? [...row.querySelectorAll('*')].map((e) => e.tagName.toLowerCase()) : null,
        bCount: row ? row.querySelectorAll('b, img').length : null,
      };
    };
    const out = { names: [], hour: {}, tUnknown: t('saju.hourUnknown'), opened: { name: !!nameEl, hour: !!hourEl } };
    for (const n of names) {
      nameEl.value = n;
      nameEl.dispatchEvent(new Event('input', { bubbles: true }));
      out.names.push({ input: n, ...probe('name'), xFired: window.__x === 1 });
    }
    hourEl.value = 'unknown';
    hourEl.dispatchEvent(new Event('change', { bubbles: true }));
    out.hour.unknown = probe('hour');
    hourEl.value = '10';
    hourEl.dispatchEvent(new Event('change', { bubbles: true }));
    out.hour.slot = probe('hour');
    return out;
  }, NAMES);
  await ctx.close();
  return { r, errors };
}

test('V1~V4 ★진짜 DOM — 접힌 행 값 요약은 textContent 로만(마크업 0) · 시 모름 = unset · 빈 이름 = 값 칸 0 · N=3 (N1)', { skip: SKIP }, async (t) => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const raw = [];
  try {
    for (let i = 0; i < 3; i += 1) raw.push(await round(browser, base));
  } finally {
    await browser.close();
    server.close();
  }
  assert.equal(J(raw[1]), J(raw[0]), '★N=3 원자료 동일(1↔0)');
  assert.equal(J(raw[2]), J(raw[0]), '★N=3 원자료 동일(2↔0)');
  const { r, errors } = raw[0];
  t.diagnostic(`원자료 ${J(r)}`);
  const bad = [];
  if (errors.length) bad.push(`pageerror ${J(errors)}`);
  if (!r.opened.name || !r.opened.hour) bad.push(`이름·시 칸이 안 섰다 ${J(r.opened)}`);
  r.names.forEach((n, i) => {
    const want = NAMES[i].trim();
    if (want === '') {
      if (n.valueCount !== 0) bad.push(`V4 빈 이름인데 값 칸이 ${n.valueCount} 개 남았다`);
      return;
    }
    if (n.rowCount !== 1) bad.push(`V1 ${J(NAMES[i])} 이름 행이 ${n.rowCount} 개`);
    if (n.valueCount !== 1) bad.push(`V1 ${J(NAMES[i])} 값 칸이 ${n.valueCount} 개`);
    if (n.text !== want) bad.push(`V1 ${J(NAMES[i])} 값 글자 ${J(n.text)} ≠ ${J(want)}`);
    if (J(n.childNodes) !== J(['#text'])) bad.push(`V1 ${J(NAMES[i])} 값 칸 자식 ${J(n.childNodes)} — 텍스트 노드 하나여야`);
    if (n.bCount !== 0) bad.push(`V1 ${J(NAMES[i])} 행 안에 b/img 요소 ${n.bCount} 개(마크업이 섰다)`);
    if (n.descendantTags.some((tag) => !['span'].includes(tag))) bad.push(`V1 ${J(NAMES[i])} 행 안 요소 ${J(n.descendantTags)} — span 말고 있다`);
    if (n.xFired) bad.push(`V2 ${J(NAMES[i])} 입력이 실행됐다(window.__x)`);
  });
  const hu = r.hour.unknown;
  if (hu.text !== r.tUnknown || !r.tUnknown) bad.push(`V3 시 모름 값 ${J(hu.text)} ≠ t('saju.hourUnknown') ${J(r.tUnknown)}`);
  if (!/settings-row__value--unset/.test(hu.cls || '')) bad.push(`V3 시 모름 값 칸에 --unset 이 없다 ${J(hu.cls)}`);
  if (r.hour.slot.valueCount !== 0) bad.push(`V3 시진 값(10)인데 값 칸이 ${r.hour.slot.valueCount} 개 — 0396 §2-3 멈춤 칸(값 0)`);
  t.diagnostic(`이름 입력 ${NAMES.length} 건 · 마크업 요소 ${r.names.reduce((a, n) => a + (n.bCount || 0), 0)} · 실행 ${r.names.filter((n) => n.xFired).length} · 어긋난 자리 ${bad.length}`);
  assert.deepEqual(bad, []);
});
