/**
 * Q2-MU — 손님 길 tooYoung 갈래 잠금(MU-TL2b · qa-Q N1 · N2 · 판정 0403 §6 Q2-MU).
 *
 *   GT1 함수 단위: join.js 의 `guestBirthErrorText` 본문을 소스에서 뽑아(못 뽑으면 던진다) 실제 selfBirthVerdict/birthErrorKey 로 돌린다.
 *       만 5·11 세 → `onboarding.tooYoung`{하한 13}, 미래 → birth.future, 없는 날 → birth.invalid. 기대 문장 = i18n/ko.json 치환(구현 호출 0).
 *       ★도달 판단: 이 함수의 tooYoung 갈래는 실 UI 에서 닿지 않는다 — 호출 둘(join.js `onJoin` !valid ∧ 인라인 0 · E3 cta !isValid ∧ validate()!=='error')은
 *       `valid=isEligibleBirth(minAge 10)` 거짓 = 만 10 미만/없는 날/미래인데, 만 10 미만은 피커 `refreshValidity`(BirthPicker.js:381)가 underMin 으로
 *       인라인 'error' 를 먼저 세워 호출이 막히고, 만 10~12 는 valid 참이라 이 함수에 안 온다(guestAgeNote 몫). 그래서 실렌더 대신 함수 단위로 잠근다.
 *   GT2 구조: 본문에 tooYoung 삼항 + onboarding.tooYoung + {age: minAge} 가 있다(소스 형태 잠금 · 문장 바꿈 N2 도 GT1 이 잡음).
 *   GT3 E1 실렌더 / GT4 E3 실렌더 — 만 11 세(시계 고정 2026-08-05 · 2015-03-02) 손님: 인라인 0 · 노트에 `onboarding.tooYoung`{KR 13}
 *       (GT3은 join-form 입력 즉시 비활성/안내, GT4는 guestAgeNote의 제출 시 tooYoung 갈래).
 *
 * ⚠️ 안 보는 것: E2(v2 손님 폼) · vi/VN 16 · 실서버 · 소스 추출은 정규식(GT1 이 추출 실패를 던진다).
 *   실렌더는 브라우저(playwright 없으면 건너뜀). 하네스 꼴 = birthTooYoungRender.test.js.
 */
import test, { describe, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { ageOf, selfBirthVerdict, birthErrorKey } from './ui/birthField.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(await readFile(join(ROOT, 'i18n', 'ko.json'), 'utf8'));
const J = (x) => JSON.stringify(x);
const KR_MIN = 13;
const WANT = KO.onboarding.tooYoung.replace('{age}', String(KR_MIN));
assert.match(WANT, /만 13세 이상만 이용할 수 있어요$/, `기대 문장이 감독 원문 꼴이 아니다: ${WANT}`);
const WRONG = [KO.birth.future, KO.birth.invalid, KO.birth.underMin.replace('{age}', '10'), KO.birth.underMin.replace('{age}', String(KR_MIN))];

/* ── GT1·GT2 — 함수 단위 + 구조 ───────────────────────────────────── */
const JOIN_SRC_RAW = await readFile(join(ROOT, 'web', 'join.js'), 'utf8');
/* 스캐너: 주석을 지우고(mode 'comments') 필요하면 문자열·템플릿 내용까지 비운다(mode 'all') / 길이·오프셋을 보존한 채 주석·문자열·템플릿을 공백으로 지운다(mode 'mask').
 * 닫히지 않은 주석·문자열·템플릿은 던진다(폴백 0 — RX-Q: 정규식 안 따옴표는 「닫히지 않은 문자열」로 던진다).
 * 템플릿: 달러중괄호 안은 코드로 읽고(중괄호 깊이 카운터) 그 안의 템플릿은 다시 문자열로 읽는다(중첩 재귀). comments 판은 문자열·템플릿을 남기되 달러중괄호 안 주석도 지운다,
 *   all·mask 판은 바깥 템플릿 전체(달러중괄호 안 코드 포함)를 한 덩어리로 비운다(span 을 시작 오프셋 순으로 정렬해 안쪽 span 을 건너뛴다).
 *   ★acorn 기준(qa-Q5 scan-ref5.mjs)과 같다는 것은 이 정렬 수정 뒤 scan-ref5.mjs 로 확인한 범위(join.js 전문 + 변형 20 중 달러중괄호 안 블록/줄 주석 포함)에서만 참이다.
 *   그 밖(깊이 4+ · 중첩 템플릿 안쪽의 달러중괄호 안 주석 · 화살표/메서드 꼴 전수)은 안 쟀다.
 * 받아들이는 한계(Q2-LK3 · 0404 §2-1 — 조합 뮤턴트만 조용하면 머리 주석 한 줄로 받는다 · 시험을 더 얹어 잡으려 들지 않는다):
 *   (a) 정규식 리터럴 처리 없음 — join.js 의 정규식 리터럴은 0 이라 가설 축(RX): 정규식 안 슬래시슬래시 등은 조용히 틀릴 수 있다.
 *   (b) X-DEAD-ARROW — 이 시험은 소스의 첫 function 선언을 잠글 뿐 실제로 쓰이는 바인딩(if(false){옛 선언} + 화살표 const)은 잠그지 않는다.
 *   (c) X-SHADOW-TPLC-ARROW 류 — 두 군데를 함께 고쳐야 만들어지는 조합(템플릿 사본 + 실함수를 화살표 const 로)은 조용할 수 있다.
 * 못 보는 것: 정규식 리터럴 — 안의 따옴표는 문자열 시작으로 읽어 던지고(RX-Q), 안의 슬래시별표는 블록 주석으로 삼켜 던지지 않는다(RX-C: 본문 추출·정의 수가 어긋나 GT0~GT2 가 빨강). */
const NL = String.fromCharCode(10);
const BS = String.fromCharCode(92);
function spansOf(src) {
  const spans = []; // 바깥 주석 'c' · 바깥 문자열 's'(따옴표) · 바깥 템플릿 't' · 달러중괄호 안 주석도 'c'
  const stack = []; // 열린 달러중괄호마다 중괄호 깊이
  const n = src.length;
  let i = 0;
  let outer = -1;
  let inTpl = false; // true = 템플릿 텍스트 읽는 중
  while (i < n) {
    const c = src[i];
    const d = src[i + 1];
    if (inTpl) {
      if (c === BS) { i += 2; continue; }
      if (c === '`') {
        inTpl = false; i++;
        if (stack.length === 0) spans.push({ s: outer, e: i, k: 't' });
        continue;
      }
      if (c === '$' && d === '{') { stack.push(0); inTpl = false; i += 2; continue; }
      i++; continue;
    }
    if (c === '/' && d === '/') { const s = i; while (i < n && src[i] !== NL) i++; spans.push({ s, e: i, k: 'c' }); continue; }
    if (c === '/' && d === '*') {
      const e = src.indexOf('*/', i + 2);
      if (e < 0) throw new Error('스캐너: 닫히지 않은 블록 주석');
      spans.push({ s: i, e: e + 2, k: 'c' }); i = e + 2; continue;
    }
    if (c === "'" || c === '"') {
      let j = i + 1;
      while (j < n && src[j] !== c) { if (src[j] === BS) j++; j++; }
      if (j >= n) throw new Error('스캐너: 닫히지 않은 문자열');
      if (stack.length === 0) spans.push({ s: i, e: j + 1, k: 's', q: c });
      i = j + 1; continue;
    }
    if (c === '`') { if (stack.length === 0) outer = i; inTpl = true; i++; continue; }
    if (stack.length) {
      if (c === '{') stack[stack.length - 1]++;
      else if (c === '}') { if (stack[stack.length - 1] === 0) { stack.pop(); inTpl = true; } else stack[stack.length - 1]--; }
    }
    i++;
  }
  if (inTpl || stack.length) throw new Error('스캐너: 닫히지 않은 템플릿');
  // 달러중괄호 안 주석 span 은 바깥 템플릿 span 보다 먼저 들어간다 → 시작 오프셋으로 정렬해야 stripJs 의 비중첩 순회(sp.s < p 건너뜀)가 바깥 템플릿을 먼저 만나 안쪽 주석을 건너뛴다.
  return spans.sort((x, y) => x.s - y.s);
}
function stripJs(src, mode) {
  let out = '';
  let p = 0;
  for (const sp of spansOf(src)) {
    if (sp.s < p) continue;
    if (sp.k === 's' && mode === 'comments') continue;
    if (sp.k === 't' && mode === 'comments') continue;
    out += src.slice(p, sp.s);
    const raw = src.slice(sp.s, sp.e);
    if (mode === 'mask') for (const ch of raw) out += ch === NL ? NL : ' ';
    else if (sp.k === 'c') { for (const ch of raw) if (ch === NL) out += NL; }
    else out += sp.k === 's' ? sp.q + sp.q : '``';
    p = sp.e;
  }
  return out + src.slice(p);
}
const FN_DEF_RE = new RegExp('function' + BS + 's+guestBirthErrorText' + BS + 's*' + BS + '(', 'g');
const countFnDefs = (src) => (stripJs(src, 'mask').match(FN_DEF_RE) || []).length;
/* 함수 본문: 정의 위치는 문자열·주석을 공백으로 지운 판('mask' · 길이 보존)에서 찾고, 같은 오프셋의 원문 조각에서 주석만 지워 문자열을 남긴다.
 * (GT0 의 정의 수와 같은 판 · 주석·문자열 속 옛 사본이 첫 매치를 가로챌 수 없다 — X-SHADOW · X-SHADOW-TPL.) 정의가 정확히 1개인지는 GT0 이 단언한다. */
const FN_RE = /function guestBirthErrorText\(birth\) \{\n([\s\S]*?)\n\}\n/;
function extractFnBody(src) {
  const masked = stripJs(src, 'mask');
  const m = new RegExp(FN_RE.source, 'g').exec(masked);
  if (!m) return undefined;
  const piece = stripJs(src.slice(m.index, m.index + m[0].length), 'comments');
  return (piece.match(FN_RE) || [])[1];
}
const FN_BODY = extractFnBody(JOIN_SRC_RAW);

function kt(key, params) {
  const v = key.split('.').reduce((o, k) => (o == null ? o : o[k]), KO);
  assert.equal(typeof v, 'string', `i18n 키 없음: ${key}`);
  return Object.entries(params || {}).reduce((s, [k, x]) => s.replaceAll(`{${k}}`, String(x)), v);
}
function buildGuestBirthErrorText() {
  assert.ok(FN_BODY, 'join.js 에서 guestBirthErrorText 본문을 못 뽑았다(추출 실패 = 던짐 — 폴백 0)');
  // eslint-disable-next-line no-new-func
  return new Function('guestMinAgeNow', 'selfBirthVerdict', 't', 'birthErrorKey', `return function guestBirthErrorText(birth) {\n${FN_BODY}\n};`)(
    () => KR_MIN, selfBirthVerdict, kt, birthErrorKey);
}
const Y = new Date().getFullYear();

test('GT0 guestBirthErrorText 정의가 주석·문자열 제외 정확히 1개 (X-SHADOW · 대조군 포함)', () => {
  assert.equal(countFnDefs(JOIN_SRC_RAW), 1, 'join.js 의 함수 정의(주석·문자열 제외)가 1개가 아니다');
  const orig = ['function guestBirthErrorText(birth) {', '  return 1;', '}', ''].join(NL);
  // 대조군: 주석 속 사본·문자열 속 사본은 세지 않는다 / 실제 정의 둘 = 2 / 0 = 0
  assert.equal(countFnDefs('/* old:' + NL + orig + '*/' + NL + orig), 1, '대조군: 주석 사본 + 실제 1');
  assert.equal(countFnDefs('// ' + orig + "const s = 'function guestBirthErrorText(';" + NL + orig), 1, '대조군: 줄주석·문자열 사본 + 실제 1');
  assert.equal(countFnDefs(orig + orig), 2, '대조군: 실제 둘 = 2');
  assert.equal(countFnDefs('const x = 1;'), 0, '대조군: 0');
  // 주석·템플릿 문자열 속 사본이 앞에 있어도 뽑힌 본문은 실제 함수의 것이다(FN_BODY 와 GT0 이 같은 mask 판 · X-SHADOW · X-SHADOW-TPL)
  const real2 = orig.replace('return 1;', 'return 2;');
  assert.ok(extractFnBody('/* old:' + NL + orig + '*/' + NL + real2).includes('return 2;'), '대조군: 주석 사본 뒤 = 실제 함수');
  assert.ok(extractFnBody('const old = `' + orig + '`;' + NL + real2).includes('return 2;'), '대조군: 템플릿 문자열 사본 뒤 = 실제 함수');
  assert.equal(countFnDefs('const old = `' + orig + '`;' + NL + real2), 1, '대조군: 템플릿 사본 + 실제 1');
  // 중첩 템플릿: 안쪽 글자가 코드로 새지 않는다 / 달러중괄호 안 코드·주석은 올바르게 닫는다
  assert.equal(stripJs('x = `a${ b ? `c${d}e` : "f" }g`; y = 1;', 'all'), 'x = ``; y = 1;', '대조군: 중첩 템플릿 all');
  assert.equal(stripJs('x = `a${ {k:1}.k /* c */ }b`;', 'comments'), 'x = `a${ {k:1}.k  }b`;', '대조군: 달러중괄호 안 중괄호·주석');
  assert.equal(countFnDefs('x = `${ `function guestBirthErrorText(` }`;' + NL + orig), 1, '대조군: 중첩 템플릿 속 사본은 세지 않는다');
  assert.equal(stripJs('a /* x */ `t` "s"', 'mask').length, 'a /* x */ `t` "s"'.length, '대조군: mask 는 길이를 보존한다');
  // 정렬 회귀 대조군(all·mask 판도 본다): 달러중괄호 안 주석(블록·줄)이 든 템플릿은 통째로 비워지고 그 속 사본은 세지 않는다
  assert.equal(stripJs("x = `a${ /* c */ '' }b`; y;", 'all'), 'x = ``; y;', '대조군: 달러중괄호 안 블록 주석 all');
  assert.equal(stripJs("x = `a${ '' // c" + NL + " }b`; y;", 'all'), 'x = ``; y;', '대조군: 달러중괄호 안 줄 주석 all');
  assert.equal(stripJs("x = `a${ /* c */ '' }b`; y;", 'mask'), 'x = ' + ' '.repeat("`a${ /* c */ '' }b`".length) + '; y;', '대조군: 달러중괄호 안 블록 주석 mask');
  assert.equal(countFnDefs("const old = `${ /* c */ '' }" + orig + '`;' + NL + orig), 1, '대조군: 달러중괄호 안 주석 품은 템플릿 속 사본은 세지 않는다');
  assert.throws(() => stripJs('x = `a${ b', 'all'), /닫히지 않은 템플릿/, '대조군: 닫히지 않은 템플릿은 던진다');
});


test('GT1 guestBirthErrorText 단위 — 만 5·11 세 = onboarding.tooYoung{13} · 미래 = birth.future · 없는 날 = birth.invalid', () => {
  const f = buildGuestBirthErrorText();
  const b5 = `${Y - 5}-01-01`;
  const b11 = `${Y - 11}-01-01`;
  assert.equal(ageOf(b5), 5, '장치 오류: 만 5 세');
  assert.equal(ageOf(b11), 11, '장치 오류: 만 11 세');
  assert.equal(f(b5), WANT, `만 5 세: ${f(b5)}`);
  assert.equal(f(b11), WANT, `만 11 세: ${f(b11)}`);
  for (const w of WRONG) { assert.notEqual(f(b5), w); assert.notEqual(f(b11), w); }
  assert.equal(f(`${Y + 1}-01-01`), KO.birth.future);
  assert.equal(f(`${Y - 30}-02-30`), KO.birth.invalid);
  assert.equal(f(''), KO.birth.invalid);
});

test('GT2 guestBirthErrorText 구조 — tooYoung 삼항 + onboarding.tooYoung{age: minAge} (소스 형태 잠금)', () => {
  assert.ok(FN_BODY, '본문 추출 실패');
  assert.match(FN_BODY, /v === 'tooYoung' \? t\('onboarding\.tooYoung', \{ age: minAge \}\)/, FN_BODY);
  assert.match(FN_BODY, /selfBirthVerdict\(birth, minAge\)/, FN_BODY);
  assert.ok(!/underMin/.test(FN_BODY), `tooYoung 갈래가 underMin 문장으로 새면 안 된다: ${FN_BODY}`);
});

/* ── GT3·GT4 — 만 11 세 손님 실렌더 ──────────────────────────────── */
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
let env = null;
/* 브라우저는 실렌더 시험이 처음 필요할 때 띄운다(before 훅으로 미리 띄우면 단위 시험만 도는 판에서 close 가 안 끝났다). */
async function getEnv() {
  if (env) return env;
  const { handleMockApi } = await import('../tools/mock-api.mjs');
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (await handleMockApi(req, res, url)) return;
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  });
  const base = await new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`)));
  const { chromium } = await import('playwright');
  env = { server, base, browser: await chromium.launch() };
  return env;
}

const BIRTH11 = '2015-03-02';
const ERR_SEL = '.feedback-field-error__msg, [data-role="note"], .v2-room__note, .form-note';
async function newPage() {
  const { fixedContextOptions, fixClock, FIXED_DATE } = await import('../tools/harness-clock.mjs');
  assert.equal(ageOf(BIRTH11, FIXED_DATE), 11, `장치 오류: ${BIRTH11} 는 ${FIXED_DATE} 에 만 11 세여야 한다`);
  await getEnv();
  const ctx = await env.browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  return { ctx, page, errors };
}
async function expect11(page, errors, entry) {
  await page.waitForFunction(([sel]) => [...document.querySelectorAll(sel)].some((n) => !n.hidden && n.textContent.trim()), [ERR_SEL]);
  const seen = await page.$$eval(ERR_SEL, (ns) => ns.filter((n) => !n.hidden && n.textContent.trim()).map((n) => n.textContent.trim()));
  const inline = await page.$$eval('.feedback-field-error__msg', (ns) => ns.filter((n) => n.textContent.trim()).map((n) => n.textContent.trim()));
  const raw = J({ entry, birth: BIRTH11, want: WANT, seen, inline, errors });
  assert.ok(seen.includes(WANT), `★${entry}: 만 11 세 손님 노트가 onboarding.tooYoung(KR ${KR_MIN}) 이 아니다: ${raw}`);
  assert.equal(inline.length, 0, `★${entry}: 만 10 이상인데 인라인 오류가 섰다: ${raw}`);
  for (const w of WRONG) assert.ok(!seen.includes(w), `★${entry}: 다른 갈래 문장(${w}): ${raw}`);
  assert.equal(J(errors), '[]', `★${entry}: pageerror ${raw}`);
}

/* 브라우저 판은 describe 안 — 훅이 이 두 시험 둘레에서만 돈다(최상위 after 는 앞선 동기 시험 때문에 일찍 돌아 브라우저 close 가 안 끝났다). */
describe('만 11 세 손님 실렌더', () => {
after(async () => {
  if (!env) return;
  await env.browser.close();
  env.server.closeAllConnections(); // 만 11 세 판은 열린 요청이 남을 수 있다 — 안 끊으면 프로세스가 안 끝난다
  env.server.close();
});
  test('GT3 E1(v1 합류 폼 코드 길) 만 11 세 손님 — 노트 onboarding.tooYoung{KR 13} · 인라인 0', { skip: SKIP }, async () => {
    const { ctx, page, errors } = await newPage();
    try {
      const r = await fetch(`${env.base}/api/${'room'}.php?action=create`, { method: 'POST', headers: { 'content-type': 'application/json' },
        body: J({ country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '', kind: 'party' }) });
      const room = await r.json();
      await page.goto(`${env.base}/public/join.html`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-role="code"]');
      await page.fill('[data-role="code"]', room.code);
      await page.fill('[data-role="birth"]', BIRTH11.replace(/-/g, ''));
      // 묶음 나 2차: 입력 즉시 잠김 + 기존 나라 하한 안내. 문구/중복 검증은 유지.
      assert.equal(await page.locator('[data-act="join"]').isDisabled(), true);
      await expect11(page, errors, 'E1');
    } finally { await ctx.close(); }
  });

  test('GT4 E3(완성 초대) 만 11 세 손님 — 노트 onboarding.tooYoung{KR 13} · 인라인 0', { skip: SKIP }, async () => {
    const { ctx, page, errors } = await newPage();
    try {
      await page.goto(`${env.base}/public/join.html?complete=p1.tok1`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('input[inputmode="numeric"]');
      await page.fill('input[inputmode="numeric"]', BIRTH11.replace(/-/g, ''));
      await page.click(`button:has-text("${KO.complete.submit}")`);
      await expect11(page, errors, 'E3');
    } finally { await ctx.close(); }
  });
});
