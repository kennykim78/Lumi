/**
 * TL — 5 세 「나」 문장 실렌더 잠금 + 피커 생성 assert 호출 잠금(판정 0401 §3 ② ③ · 행 TL).
 *
 *   TL1 온보딩 / TL2 E1(v1 합류 폼 코드 길) / TL3 E3(완성 초대) — 시계 고정(harness-clock 2026-08-05) 에서 만 5 세 생일(2021-05-10)을 넣고 제출하면
 *       화면의 오류 노드(인라인 `.feedback-field-error__msg` · 노트 `[data-role="note"]`/`.form-note`)에 **`onboarding.tooYoung` 의 {age} = 그 나라 하한(KR 15) 치환 문장**이 서고,
 *       `birth.future` · `birth.invalid` · `birth.underMin`(만 10 문장) 글자와 「미래」 가 오류 노드에 0 이다.
 *       기대 문장 = i18n/ko.json 값에서 {age} 치환으로 계산 + 감독 글자 「만 15세 이상」 과 직접 대조(구현 호출 0).
 *   TL4 BirthPicker 생성 때 `labels.invalid` 만 주면(future · underMin 없음) 던진다 · 셋 다 주면 안 던진다 — 생성자 안 `assertBirthErrorLabels` 호출을 지우면 빨강.
 *
 * ⚠️ 안 보는 것: E2(v2 손님 폼) · 설정(settingsBirthInput T4) · vi · 실서버 · 키패드. 오류 노드 밖의 글자(「미래」 가 다른 카피에 있는 것)는 안 본다.
 *   무겁다(브라우저). playwright 없으면 건너뛴다. 브라우저 한 개를 파일 안에서 공유한다.
 */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { ageOf } from './ui/birthField.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(await readFile(join(ROOT, 'i18n', 'ko.json'), 'utf8'));
const J = (x) => JSON.stringify(x);

const KR_MIN = 15;
const BIRTH5 = '2021-05-10';
const WANT = KO.onboarding.tooYoung.replace('{age}', String(KR_MIN));
/* 감독 글자 「만 {n}세 이상…」 원문과 직접 대조 — 키가 바뀌어 다른 문장을 가리켜도 여기서 빨개진다. */
assert.match(WANT, /만 15세 이상만 이용할 수 있어요$/, `기대 문장이 감독 원문 꼴이 아니다: ${WANT}`);
const WRONG = [KO.birth.future, KO.birth.invalid, KO.birth.underMin.replace('{age}', '10'), KO.birth.underMin.replace('{age}', String(KR_MIN))];

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

let env = null;
before(async () => {
  if (SKIP) return;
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
});
after(async () => {
  if (!env) return;
  await env.browser.close();
  env.server.close();
});

const ERR_SEL = '.feedback-field-error__msg, [data-role="note"], .v2-room__note, .form-note';
const visibleErrors = (page) => page.$$eval(ERR_SEL, (ns) => ns.filter((n) => !n.hidden && n.textContent.trim()).map((n) => n.textContent.trim()));

async function newPage() {
  const { fixedContextOptions, fixClock, FIXED_DATE } = await import('../tools/harness-clock.mjs');
  assert.equal(ageOf(BIRTH5, FIXED_DATE), 5, `장치 오류: ${BIRTH5} 는 ${FIXED_DATE} 에 만 5 세여야 한다`);
  const ctx = await env.browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); localStorage.setItem('lumi:flagOverrides', '{"ageOneTap":false}'); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  return { ctx, page, errors };
}

async function expectSentence(page, errors, entry) {
  await page.waitForFunction(([sel]) => [...document.querySelectorAll(sel)].some((n) => !n.hidden && n.textContent.trim()), [ERR_SEL]);
  const seen = await visibleErrors(page);
  const raw = J({ entry, birth: BIRTH5, want: WANT, seen, errors });
  assert.ok(seen.includes(WANT), `★${entry}: 5 세 「나」 오류 문장이 onboarding.tooYoung(KR ${KR_MIN}) 이 아니다: ${raw}`);
  for (const w of WRONG) assert.ok(!seen.includes(w), `★${entry}: 다른 갈래 문장이 섰다(${w}): ${raw}`);
  assert.ok(!seen.some((s) => s.includes('미래')), `★${entry}: 오류 노드에 「미래」 가 있다: ${raw}`);
  assert.equal(J(errors), '[]', `★${entry}: pageerror ${raw}`);
}

test('TL1 온보딩 — 만 5 세 「나」 → onboarding.tooYoung{KR 15} 실렌더 · 「미래」 0', { skip: SKIP }, async () => {
  const { ctx, page, errors } = await newPage();
  try {
    await page.goto(`${env.base}/public/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#onb-birth');
    await page.fill('#onb-birth', BIRTH5.replace(/-/g, ''));
    await page.click('[data-act="start"]');
    await expectSentence(page, errors, 'onboarding');
  } finally { await ctx.close(); }
});

/* TL5 — 만 10~12 세 노트 갈래(app.js showNote). 생일 2015-03-02 = 2026-08-05 에 만 11 세: 하한 10 이상이라 칸 인라인 오류는 0 ·
   나라 하한(KR 15) 미만이라 노트가 onboarding.tooYoung{15} 을 말한다. 기대 문장 = TL1 과 같은 WANT(ko 치환 + 감독 원문 대조). */
test('TL5 온보딩 만 11 세 — 노트에 onboarding.tooYoung{KR 15} · 인라인 오류 0 · selfBirth/ageConfirmed 저장 0', { skip: SKIP }, async () => {
  const BIRTH11 = '2015-03-02';
  const { ctx, page, errors } = await newPage();
  try {
    const { FIXED_DATE } = await import('../tools/harness-clock.mjs');
    assert.equal(ageOf(BIRTH11, FIXED_DATE), 11, `장치 오류: ${BIRTH11} 는 ${FIXED_DATE} 에 만 11 세여야 한다`);
    await page.goto(`${env.base}/public/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#onb-birth');
    const hashBefore = await page.evaluate(() => location.hash);
    await page.fill('#onb-birth', BIRTH11.replace(/-/g, ''));
    await page.click('[data-act="start"]');
    await page.waitForFunction(() => [...document.querySelectorAll('[data-role="note"], .form-note')].some((n) => !n.hidden && n.textContent.trim()));
    const notes = await page.$$eval('[data-role="note"], .form-note', (ns) => ns.filter((n) => !n.hidden && n.textContent.trim()).map((n) => n.textContent.trim()));
    const inline = await page.$$eval('.feedback-field-error__msg', (ns) => ns.map((n) => n.textContent.trim()));
    const after = await page.evaluate(() => ({ hash: location.hash, selfBirth: localStorage.getItem('lumi:selfBirth'), ageConfirmed: localStorage.getItem('lumi:ageConfirmed'), onb: !!document.querySelector('#onb-birth') }));
    const raw = J({ want: WANT, notes, inline, after, errors });
    assert.ok(notes.includes(WANT), `★TL5: 노트가 onboarding.tooYoung(KR ${KR_MIN}) 이 아니다: ${raw}`);
    assert.equal(inline.length, 0, `★TL5: 칸 인라인 오류가 섰다(10 이상이라 0 이어야): ${raw}`);
    for (const w of WRONG) assert.ok(!notes.includes(w), `★TL5: 다른 갈래 문장(${w}): ${raw}`);
    assert.equal(after.hash, hashBefore, `★TL5: 해시가 바뀌었다: ${raw}`);
    assert.ok(after.onb, `★TL5: 온보딩을 벗어났다: ${raw}`);
    assert.equal(after.selfBirth, null, `★TL5: selfBirth 가 저장됐다: ${raw}`);
    assert.equal(after.ageConfirmed, null, `★TL5: ageConfirmed 가 저장됐다: ${raw}`);
    assert.equal(J(errors), '[]', `★TL5: pageerror ${raw}`);
  } finally { await ctx.close(); }
});

test('TL2 E1(v1 합류 폼 코드 길) — 만 5 세 「나」 → onboarding.tooYoung{KR 15} 실렌더 · 「미래」 0', { skip: SKIP }, async () => {
  const { ctx, page, errors } = await newPage();
  try {
    const r = await fetch(`${env.base}/api/${'room'}.php?action=create`, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: J({ country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '', kind: 'party' }) });
    const room = await r.json();
    await page.goto(`${env.base}/public/join.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-role="code"]');
    await page.fill('[data-role="code"]', room.code);
    await page.fill('[data-role="birth"]', BIRTH5.replace(/-/g, ''));
    // 묶음 나 2차: 미달 입력 즉시 잠기며, 기존 나이 문장은 클릭 없이 보여야 한다.
    assert.equal(await page.locator('[data-act="join"]').isDisabled(), true);
    await expectSentence(page, errors, 'E1');
  } finally { await ctx.close(); }
});

test('TL3 E3(완성 초대) — 만 5 세 「나」 → onboarding.tooYoung{KR 15} 실렌더 · 「미래」 0', { skip: SKIP }, async () => {
  const { ctx, page, errors } = await newPage();
  try {
    await page.goto(`${env.base}/public/join.html?complete=p1.tok1`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('input[inputmode="numeric"]');
    await page.fill('input[inputmode="numeric"]', BIRTH5.replace(/-/g, ''));
    await page.click(`button:has-text("${KO.complete.submit}")`);
    await expectSentence(page, errors, 'E3');
  } finally { await ctx.close(); }
});

test('TL4 BirthPicker 생성 — labels.invalid 만 주면 던진다(assertBirthErrorLabels 호출) · 셋을 다 주면 안 던진다', { skip: SKIP }, async () => {
  const { ctx, page } = await newPage();
  try {
    await page.goto(`${env.base}/public/join.html`, { waitUntil: 'domcontentloaded' });
    const out = await page.evaluate(async () => {
      const { BirthPicker } = await import('/web/ui/BirthPicker.js');
      const mk = (labels) => {
        const input = document.createElement('input');
        document.body.appendChild(input);
        try { BirthPicker({ input, labels }); return 'ok'; } catch (e) { return `throw:${String(e.message).slice(0, 60)}`; }
      };
      return {
        onlyInvalid: mk({ invalid: 'x' }),
        noUnderMin: mk({ invalid: 'x', future: 'y' }),
        noFuture: mk({ invalid: 'x', underMin: 'z' }),
        all: mk({ invalid: 'x', future: 'y', underMin: 'z' }),
      };
    });
    assert.match(out.onlyInvalid, /^throw:BirthPicker: labels\.invalid needs/, J(out));
    assert.match(out.noUnderMin, /^throw:/, J(out));
    assert.match(out.noFuture, /^throw:/, J(out));
    assert.equal(out.all, 'ok', J(out));
  } finally { await ctx.close(); }
});
