/**
 * 리포트 본문에 `anon_<uuid>` 가 이름 대신 찍히는 결함(2026-11-25).
 * 사람 상세 → 리포트는 `getSelfPerson()`(닉네임 없음)을 그대로 넘겼고, 엔진 `fillTemplate` 이 id 로 폴백했다.
 * 보는 것: 첫 열람 · 새로 저장된 답 · 보관함(`#/report`) · 고치기 전에 저장된 오염 기록.
 * 안 보는 것: vi 화면(팩 문장 치환은 같은 길) · 공유 이미지.
 * ⚠️브라우저 시험 — playwright 가 없으면 건너뛴다.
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

const ANON = 'anon_11111111-2222-3333-4444-555555555555';
const SEED = {
  'lumi:anonId': ANON,
  'lumi:ageConfirmed': '1',
  'lumi:selfBirth': '1990-06-06', // 예시값 — 「내가 」 문장이 뽑히는 생일이어야 마지막 시험이 비지 않는다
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
    server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });
}

/* 화면 글자 + 속성(aria 등)까지 — #app 마크업 통째. */
const appText = (page) => page.evaluate(() => {
  const app = document.getElementById('app');
  return { text: app.innerText, html: app.outerHTML };
});
const storedAnswersJson = (page) => page.evaluate(
  () => JSON.stringify(JSON.parse(localStorage.getItem('lumi:reports'))[0].answers));

async function walk() {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
    await ctx.addInitScript((seed) => {
      if (localStorage.getItem('lumi:anonId')) return; // 새로 고침 때 저장 기록을 지우지 않는다
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    }, SEED);
    const page = await ctx.newPage();
    await page.clock.setFixedTime(new Date('2026-09-30T09:00:00+09:00'));
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));

    await page.goto(`${base}/public/index.html#/people/p2`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-act="report"]').first().waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('[data-act="report"]').first().click();
    await page.waitForTimeout(1500);
    const first = await appText(page);
    const stored = await storedAnswersJson(page);

    await page.goto(`${base}/public/index.html#/report`, { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);
    const archive = await appText(page);

    /* 고치기 전에 저장된 꼴: 닉네임 없는 self + 답 문장 속 id + 조사쌍 마커. */
    await page.evaluate((anon) => {
      const list = JSON.parse(localStorage.getItem('lumi:reports'));
      delete list[0].pair.a.nickname;
      delete list[0].pair.b.nickname;
      list[0].pair.b.nickname = 'SY';
      list[0].answers.report.sections[0].text = `${anon}은/는 SY와/과 잘 맞아요`;
      list[0].answers.report.sections[1].text = `${anon}이/가 먼저 웃어요`;
      localStorage.setItem('lumi:reports', JSON.stringify(list));
    }, ANON);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);
    const legacy = await appText(page);
    return { first, stored, archive, legacy, errors };
  } finally {
    await browser.close();
    server.close();
  }
}

/** 상대 닉네임이 「…나」인 리포트 — 상대 자리는 「…나가」 그대로, 내 자리만 「내가」. */
async function walkPartner(nickname) {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
    const people = JSON.stringify([{ id: 'p2', nickname, birth: '1994-03-02', relation: 'date' }]);
    await ctx.addInitScript((seed) => {
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    }, { ...SEED, 'lumi:people': people });
    const page = await ctx.newPage();
    await page.clock.setFixedTime(new Date('2026-09-30T09:00:00+09:00'));
    await page.goto(`${base}/public/index.html#/people/p2`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-act="report"]').first().waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('[data-act="report"]').first().click();
    await page.waitForTimeout(1500);
    const first = await appText(page);
    // 그날 뽑힌 문장에 상대 주격이 없을 수 있어, 저장 답에 한 줄 심고 보관함에서 본다.
    await page.evaluate((name) => {
      const list = JSON.parse(localStorage.getItem('lumi:reports'));
      list[0].answers.report.sections[0].text = `${name}이/가 웃어요`;
      localStorage.setItem('lumi:reports', JSON.stringify(list));
    }, nickname);
    await page.goto(`${base}/public/index.html#/report`, { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);
    return { first, archive: await appText(page) };
  } finally {
    await browser.close();
    server.close();
  }
}

let cached = null;
const all = () => (cached ||= walk());
const OPTS = { skip: SKIP, timeout: 180000 };
const leak = (s) => (s.match(/.{0,20}anon_.{0,20}/) || [null])[0];

test('첫 열람 — 리포트 화면에 anon_ 0', OPTS, async () => {
  const r = await all();
  assert.deepEqual(r.errors, []);
  assert.ok(r.first.text.length > 500, `리포트가 안 열렸다(${r.first.text.length}자)`);
  assert.equal(leak(r.first.html), null);
});
test('새로 저장된 답에 anon_ 0', OPTS, async () => {
  assert.equal(leak((await all()).stored), null);
});
test('보관함 재열람 — anon_ 0', OPTS, async () => {
  const r = await all();
  assert.ok(r.archive.text.length > 500, `보관함이 안 열렸다(${r.archive.text.length}자)`);
  assert.equal(leak(r.archive.html), null);
});
test('고치기 전 저장 기록 — 렌더 때 표시명으로 바뀌고 조사가 맞는다', OPTS, async () => {
  const r = await all();
  assert.equal(leak(r.legacy.html), null);
  assert.ok(r.legacy.text.includes('나는 SY와 잘 맞아요'), r.legacy.text.slice(0, 600));
  assert.ok(r.legacy.text.includes('내가 먼저 웃어요'), r.legacy.text.slice(0, 900));
});
test('상대 닉네임 「김 나」 — 「김 내가」 0 · 「김 나가」 유지 · 표식 글자 누출 0', OPTS, async () => {
  const r = await walkPartner('김 나');
  assert.ok(r.first.text.length > 500, `리포트가 안 열렸다(${r.first.text.length}자)`);
  for (const view of [r.first, r.archive]) {
    assert.ok(!view.html.includes('김 내가'), (view.html.match(/.{0,30}김 내가.{0,20}/) || [''])[0]);
    assert.ok(!view.html.includes(String.fromCharCode(0xe000)));
  }
  assert.ok(r.archive.text.includes('김 나가 웃어요'), r.archive.text.slice(0, 900));
});
test('이름을 안 적은 내 리포트 — 「나가 」가 아니라 「내가 」', OPTS, async () => {
  const r = await all();
  assert.doesNotMatch(r.first.text, /(^|[\s,'"(])나가 /m);
  assert.match(r.first.text, /내가 /);
});
