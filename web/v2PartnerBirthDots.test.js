/**
 * v2 상대 생일 칸 **자동 점 넣기** 잠금 — 판정 0401 §5 행 Q1-204 · OPEN-1 (204).
 *
 * 결함(고치기 전): web/screens/v2-skeleton-bits.js targetForm 의 생년월일 칸은 maxLength 10 만 있었다 →
 *   19950815 를 치면 칸 글자가 그대로 19950815(판 20a 채운 판 = 1997.07.15).
 * 고친 꼴: 칸의 **첫 input 손**이 birthField SSOT formatBirthDigits 로 다시 쓴다(새 형식 함수 0) ·
 *   값이 같으면 다시 안 쓴다(커서 유지) — 온보딩 생일 칸(web/screens/onboarding.js mountOnboarding 의 input 손)과 같은 호출 꼴.
 *
 * 단언(가짜 DOM · 브라우저 0):
 *   D1 치기     — 한 글자씩 19950815 → 칸 글자 1995.08.15 (중간 1995.0 · 1995.08)
 *   D2 붙여넣기 — 19950815 · 1995-08-15 · 8 자리 초과 · 숫자 아닌 글자 섞임 → 1995.08.15 · 이미 점 든 값 = 쓰기 0 회(커서 유지)
 *   D3 지우기   — 끝 점 앞 Backspace(1995.0 → 1995.) → 1995 · 가운데 점 지움(199508.15) → 1995.08.15 (온보딩과 같다 = 점이 다시 선다)
 *   D4 판 20a   — 판 20a 채운 판 칸 글자(컴프에서 읽는다 · 값을 이 파일에 안 베낀다)의 숫자를 치면 칸 글자 == 판 글자
 *   D5 IME      — 조합 중 input(isComposing) 도 같은 손 · 한글 자모는 지워진다(온보딩 손도 조합을 따로 안 본다)
 *   D6 차례     — 점 넣기가 칸의 첫 input 손이다(이름 다시 채우기 읽개가 점 든 값을 받는다)
 *   MU 뮤턴트 다섯(메모리 사본 · data: URL · 디스크 사본 0) — 각 이름으로 기대한 단언에서 빨강 · 집계와 이름 따로 뽑아 대조.
 *
 * ⚠️★이 자가 안 보는 것: 진짜 브라우저의 커서 위치(가짜 DOM 은 selectionStart 가 없다 — 「값이 같으면 안 쓴다」 쓰기 횟수로만 잰다 ·
 *   값이 바뀌면 브라우저는 커서를 끝으로 보낸다 · 온보딩도 같다) · 진짜 IME 사건 차례 · 궁합 면 전체 배선(v2-couple-steps.js 의 피커 ·
 *   시 다시 채우기는 targetForm 뒤에 붙으니 차례로만 잠근다) · 그 사람 보기 면 · 픽셀 · vi.
 * ⚠️★온보딩 칸은 formatBirthDigits 가 아니라 그 파일 안의 maskBirth(같은 정의 · 비공개)를 쓴다 — 이 시험은 그 둘의 같음을 못 본다
 *   (maskBirth 가 수출되지 않는다). 같음의 근거 = 두 정의의 본문(숫자만 · 8 자리 · 4/6 자리에서 점) · 보고에 적었다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const rd = (p) => readFileSync(join(ROOT, p), 'utf8');
const note = (s) => process.stdout.write(`${s}\n`);
const BITS_REL = 'web/screens/v2-skeleton-bits.js';
const BITS_URL = pathToFileURL(join(ROOT, BITS_REL)).href;

class FakeEl {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.childNodes = [];
    this.parentNode = null;
    this.attrs = new Map();
    this.listeners = new Map();
    this.className = '';
    this.id = '';
    this.hidden = false;
    this._v = '';
    this.writes = 0;
    this._text = null;
  }
  get value() { return this._v; }
  set value(v) { this._v = String(v); this.writes += 1; }
  get children() { return this.childNodes.filter((n) => n instanceof FakeEl); }
  get textContent() { return this._text != null ? this._text : this.childNodes.map((n) => n.textContent).join(''); }
  set textContent(v) { for (const c of this.childNodes) c.parentNode = null; this.childNodes = []; this._text = String(v); }
  appendChild(n) { if (n.parentNode) n.parentNode.childNodes.splice(n.parentNode.childNodes.indexOf(n), 1); this._text = null; this.childNodes.push(n); n.parentNode = this; return n; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  removeAttribute(k) { this.attrs.delete(k); }
  hasAttribute(k) { return this.attrs.has(k); }
  addEventListener(type, fn) { if (!this.listeners.has(type)) this.listeners.set(type, []); this.listeners.get(type).push(fn); }
  dispatchEvent(ev) { let n = this; while (n) { for (const fn of n.listeners.get(ev.type) || []) fn(ev); n = n.parentNode; } return true; }
  focus() {}
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) {
    const hit = (e) => {
      if (sel.startsWith('.')) return e.className.split(' ').includes(sel.slice(1));
      if (sel.startsWith('#')) return e.id === sel.slice(1);
      const m = /^\[id="([^"]*)"\]$/.exec(sel);
      if (m) return e.id === m[1];
      throw new Error(`FakeEl: unsupported selector ${sel}`);   // 모르면 터진다
    };
    const out = [];
    const walk = (e) => { for (const c of e.children) { if (hit(c)) out.push(c); walk(c); } };
    walk(this);
    return out;
  }
}

let READY = null;
async function env() {
  if (!READY) {
    READY = (async () => {
      globalThis.document = { createElement: (tag) => new FakeEl(tag), createTextNode: (s) => ({ textContent: String(s) }), activeElement: null };
      const prevFetch = globalThis.fetch;
      globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () => JSON.parse(readFileSync(fileURLToPath(url), 'utf8')) });
      const imp = (rel) => import(pathToFileURL(join(ROOT, rel)).href);
      const i18n = await imp('web/i18nClient.js');
      await i18n.initI18n('ko');
      globalThis.fetch = prevFetch;
      return { names: await imp('web/callName.js'), bits: await import(BITS_URL) };
    })();
  }
  return READY;
}

function withStore(fn) {
  const store = new Map();
  globalThis.localStorage = { get length() { return store.size; }, key: (i) => [...store.keys()][i] ?? null, getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  return Promise.resolve().then(fn).finally(() => { delete globalThis.localStorage; });
}

/** 판 20a 채운 판의 생년월일 칸 글자 — 컴프 20a 구간(id 20a ~ id 20b)의 bi 상자 안 자리표시 아닌 span. 못 찾으면 터진다. */
const BI_FILLED = /<div class="bi"><span>([^<]*)<\/span>/g;
function board20aGlyphs(src) {
  const a = src.indexOf('id="20a"');
  const b = src.indexOf('id="20b"');
  if (a < 0 || b < 0 || b < a) throw new Error('20a 구간을 못 찾았다');
  return [...src.slice(a, b).matchAll(BI_FILLED)].map((m) => m[1]);
}

const ev = (inputType, extra = {}) => ({ type: 'input', bubbles: true, inputType, ...extra });

/** 한 모듈(진짜 또는 뮤턴트)로 D1~D6 을 돌려 { D1: 'ok' | 사유 … } 를 돌려준다. */
async function checks(bits, names) {
  const mk = (readBirth) => {
    const form = bits.targetForm('dots-birth', () => {}, readBirth);
    return { form, input: form.querySelector('.v2-skeleton__target-input'), name: form.querySelector('.v2-skeleton__name-input') };
  };
  const type = (input, s) => { for (const ch of s) { input.value = input.value + ch; input.dispatchEvent(ev('insertText', { data: ch })); } };
  const paste = (input, s) => { input.value = s; input.dispatchEvent(ev('insertFromPaste')); };
  const backspace = (input, at = input.value.length) => { input.value = input.value.slice(0, at - 1) + input.value.slice(at); input.dispatchEvent(ev('deleteContentBackward')); };
  const run = (fn) => { try { return fn() || 'ok'; } catch (e) { return `throw ${e.message}`; } };
  const out = {};
  out.D1 = run(() => {
    const { input } = mk();
    const seen = [];
    for (const ch of '19950815') { type(input, ch); seen.push(input.value); }
    const want = ['1', '19', '199', '1995', '1995.0', '1995.08', '1995.08.1', '1995.08.15'];
    return JSON.stringify(seen) === JSON.stringify(want) ? null : `치기 ${JSON.stringify(seen)}`;
  });
  out.D2 = run(() => {
    const bad = [];
    for (const raw of ['19950815', '1995-08-15', '199508151234', 'ab1995x08y15']) {
      const { input } = mk();
      paste(input, raw);
      if (input.value !== '1995.08.15') bad.push(`${raw}→${input.value}`);
    }
    const { input } = mk();
    paste(input, '1997.07.15');
    const w = input.writes;
    input.dispatchEvent(ev('insertFromPaste'));
    if (input.value !== '1997.07.15' || input.writes !== w) bad.push(`점 든 값 ${input.value} 쓰기 +${input.writes - w}`);
    return bad.length ? `붙여넣기 ${bad.join(' · ')}` : null;
  });
  out.D3 = run(() => {
    const bad = [];
    { const { input } = mk(); type(input, '19950'); backspace(input); if (input.value !== '1995') bad.push(`끝 점 앞 ${input.value}`); }
    { const { input } = mk(); paste(input, '19950815'); backspace(input, 5); if (input.value !== '1995.08.15') bad.push(`가운데 점 ${input.value}`); }
    return bad.length ? `지우기 ${bad.join(' · ')}` : null;
  });
  out.D4 = run(() => {
    const glyphs = board20aGlyphs(rd('_comp-import/incoming/RC29-S-small-screen.dc.html'));
    if (glyphs.length === 0) return '판 20a 채운 칸 0';
    /* 20a 안 채운 칸 글자는 둘이다(양력 판 1997.07.15 · 음력 + 윤달 최악 판) — 전부 같은 손으로 선다. */
    const bad = [];
    for (const g of new Set(glyphs)) {
      const { input } = mk();
      type(input, g.replace(/\D/g, ''));
      if (input.value !== g) bad.push(`판 ${g} ≠ 칸 ${input.value}`);
    }
    return bad.length ? bad.join(' · ') : null;
  });
  out.D5 = run(() => {
    const { input } = mk();
    input.value = '1995ㄱ';
    input.dispatchEvent(ev('insertCompositionText', { isComposing: true }));
    if (input.value !== '1995') return `조합 중 ${input.value}`;
    input.value = '19950815';
    input.dispatchEvent(ev('insertCompositionText', { isComposing: true }));
    return input.value === '1995.08.15' ? null : `조합 중 8 자리 ${input.value}`;
  });
  out.D6 = await withStore(() => {
    names._resetMemory();
    names.saveCallName('1997-07-15', 'SY');
    const seen = [];
    const { input, name } = mk((text) => { seen.push(text); return text === '1997.07.15' ? '1997-07-15' : ''; });
    paste(input, '19970715');
    names._resetMemory();
    return name.value === 'SY' ? 'ok' : `이름 다시 채우기 읽개가 받은 글자 ${JSON.stringify(seen)} · 이름 칸 ${JSON.stringify(name.value)}`;
  });
  return out;
}

const CASES = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'];

test('D1~D6 ★상대 생일 칸 자동 점 — 치기 · 붙여넣기 · 지우기 · 판 20a · IME · 차례 (진짜 모듈)', async () => {
  const { bits, names } = await env();
  const r = await checks(bits, names);
  note(`# 진짜 모듈 ${JSON.stringify(r)}`);
  for (const k of CASES) assert.equal(r[k], 'ok', `${k} — ${r[k]}`);
});

test('D4c 판 20a 글자 읽개 대조군 — 자리표시 span 은 안 센다 · 채운 span 은 센다 · 절대수 출력', () => {
  assert.deepEqual(board20aGlyphs('id="20a"<div class="bi"><span class="phd">YYYY.MM.DD</span></div><div class="bi"><span>1.2</span></div>id="20b"'), ['1.2']);
  assert.throws(() => board20aGlyphs('<div class="bi"><span>1</span></div>'), /20a/, '구간이 없으면 터진다');
  const g = board20aGlyphs(rd('_comp-import/incoming/RC29-S-small-screen.dc.html'));
  note(`# D4c 판 20a 채운 칸 ${g.length} · 글자 ${JSON.stringify([...new Set(g)])}`);
  assert.ok(g.includes('1997.07.15'), '행 Q1-204 가 가리키는 판 20a 채운 판 글자가 읽개에 안 잡혔다');
});

test('MU ★뮤턴트 다섯 — 각 이름으로 기대한 단언에서 빨강 · 집계 == 이름', async () => {
  const { names } = await env();
  const src = rd(BITS_REL);
  /* 상대 import 를 절대 file URL 로 — 사본이 진짜와 같은 모듈 인스턴스(i18n · callName)를 쓴다. */
  const absolutize = (s) => s.replace(/from '(\.\.?\/[^']+)'/g, (_, rel) => `from '${new URL(rel, BITS_URL).href}'`);
  const sub = (pairs) => (s) => {
    let out = s;
    for (const [from, to] of pairs) {
      const n = out.split(from).length - 1;
      if (n !== 1) throw new Error(`INVALID — 뮤턴트 표지 ${JSON.stringify(from)} 가 ${n} 회(정확히 1 회여야 한다)`);
      out = out.replace(from, () => to);
    }
    return out;
  };
  const DOTS = "  input.addEventListener('input', () => {\n    const masked = formatBirthDigits(input.value);\n    if (masked !== input.value) input.value = masked;\n  });\n";
  const REFILL = 'form.refreshNameRefill = wireNameRefill(input, name, readBirth);';
  const MUTANTS = {
    MU_noDots: sub([[DOTS, '']]),                                                           // 자동 점 호출 삭제
    MU_otherFmt: sub([
      ["import { digitsToISO, formatBirthDigits } from '../ui/birthField.js';", "import { digitsToISO, formatBirthDigits, isoToDisplay } from '../ui/birthField.js';"],
      ['const masked = formatBirthDigits(input.value);', 'const masked = isoToDisplay(input.value);'],
    ]),                                                                                      // 온보딩과 다른 형식 함수
    MU_noPaste: sub([["input.addEventListener('input', () => {\n    const masked", "input.addEventListener('input', (e) => {\n    if (e && e.inputType === 'insertFromPaste') return;\n    const masked"]]),   // 붙여넣기 경로만 빠짐
    MU_noGuard: sub([['if (masked !== input.value) input.value = masked;', 'input.value = masked;']]),   // 같은 값도 다시 쓴다(커서)
    MU_late: sub([[DOTS, ''], [REFILL, `${REFILL}\n${DOTS}`]]),                              // 이름 다시 채우기 뒤로 밀림
  };
  const EXPECT_RED = {
    MU_noDots: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'],
    MU_otherFmt: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'],
    MU_noPaste: ['D2', 'D3', 'D6'],
    MU_noGuard: ['D2'],
    MU_late: ['D6'],
  };
  const redByName = {};
  for (const [nm, fn] of Object.entries(MUTANTS)) {
    const code = absolutize(fn(src));
    if (code === absolutize(src)) throw new Error(`INVALID — ${nm} NOOP`);
    const mod = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
    const r = await checks(mod, names);
    redByName[nm] = CASES.filter((k) => r[k] !== 'ok');
    note(`# ${nm} 빨강 [${redByName[nm].join(',')}] 원자료 ${JSON.stringify(r)}`);
  }
  const redNames = Object.keys(redByName).filter((k) => redByName[k].length > 0);
  const redCount = Object.values(redByName).reduce((a, v) => a + (v.length > 0 ? 1 : 0), 0);
  assert.equal(redCount, redNames.length, 'INVALID — 집계 ≠ 이름');
  note(`# MU 뮤턴트 ${Object.keys(MUTANTS).length} · 빨강 ${redCount} [${redNames.join(',')}]`);
  assert.deepEqual(redByName, EXPECT_RED, '뮤턴트가 기대한 단언에서 빨강이 아니다');
});

/*
 * D7 ★상대 보기 칸(`#v2cur-target`, 실제 면 `#/v2/curious`) 점 — 판정 0402 §3-3 · E3 (의도로 받는다).
 *   19970715 를 치면 칸 글자가 1997.07.15 가 되고(감독 글자 = 판 20a 채운 판 `1997.07.15`), 「다음」 단추를 누르면
 *   그 사람의 오늘 면(`.v2-step--1`)이 선다. 받는 손이 점을 무시하므로 값 영향 0 — 점 든 칸으로도 면이 서야 한다.
 *   안 보는 것: 커서 위치 · 면 안의 값(그 사람 오늘 내용) · vi · 실서버. 브라우저 한 개를 시험 안에서만 쓰고 닫는다.
 */
test('D7 ★상대 보기 칸 v2cur-target — 19970715 → 1997.07.15 · 보기 → 그 사람 오늘 면', async (t) => {
  let pw;
  try { pw = await import('playwright'); } catch { t.skip('playwright 부재 — 실렌더 검사 불가'); return; }
  const { createServer } = await import('node:http');
  const { readFile } = await import('node:fs/promises');
  const { normalize, extname } = await import('node:path');
  const { handleMockApi } = await import('../tools/mock-api.mjs');
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
  const root = normalize(ROOT);
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (await handleMockApi(req, res, url)) return;
    const file = normalize(join(root, decodeURIComponent(url.pathname)));
    if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  });
  const base = await new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`)));
  const browser = await pw.chromium.launch();
  try {
    const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
    await fixClock(ctx);
    await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
    await ctx.addInitScript(() => { try { localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), ageOneTap: false })); } catch { /* storage blocked */ } }); // the one-tap age screen has its own test
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
    await page.goto(`${base}/public/index.html#/`, { waitUntil: 'domcontentloaded' });
    await page.locator('#onb-birth').waitFor({ state: 'visible' });
    await page.locator('#onb-birth').type('19900517', { delay: 10 });
    await page.locator('[data-act="start"]').click();
    await page.getByRole('button', { name: '다음', exact: true }).click(); // 0451③ 환영 안내는 눌러야 넘어간다
    await page.waitForTimeout(400);
    await page.goto(`${base}/public/index.html#/v2/curious`, { waitUntil: 'domcontentloaded' });
    await page.locator('#v2cur-target').waitFor({ state: 'visible' });
    await page.locator('#v2cur-target').click();
    await page.locator('#v2cur-target').type('19970715', { delay: 5 });
    const glyph = await page.locator('#v2cur-target').inputValue();
    assert.equal(glyph, '1997.07.15', `칸 글자: ${glyph}`);
    await page.locator('.v2-skeleton__go').click();
    await page.locator('.v2-step--1').waitFor({ state: 'visible' });
    const fieldErrs = await page.$$eval('.feedback-field-error__msg', (ns) => ns.filter((n) => !n.hidden && n.textContent.trim()).map((n) => n.textContent.trim()));
    assert.deepEqual(fieldErrs, [], `점 든 칸으로 보기를 눌렀는데 칸 오류가 섰다: ${JSON.stringify(fieldErrs)}`);
    assert.deepEqual(errors, [], `pageerror ${JSON.stringify(errors)}`);
    note(`# D7 칸 글자 ${glyph} · 면 서기 ok`);
    await ctx.close();
  } finally {
    await browser.close();
    server.close();
  }
});
