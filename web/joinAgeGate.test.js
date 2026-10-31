/**
 * (180) 손님 길 연령 국가 게이트 — 판정 0383 §3 · 행 J.
 *
 * 규칙(이름 붙은 규칙 하나): `join.ageGate` — 무설치 합류(join.html)의 **자기 생일 입구 셋**은 온보딩 · 설정과
 *   같은 진실(`getMinAge(getCountry())` · `selfBirthVerdict`)로 나이 문을 단다. 막히면 문구 = `onboarding.tooYoung`({age}=그 나라 하한) ·
 *   room/save 요청 **0** · sessionStorage 멤버 **0**. 통과면 생일 실린 요청 1.
 *   ★이 시험이 본 범위 = 제출 뒤 `api/*.php` 요청 · sessionStorage 멤버 두 키(`lumi:room:*:member` · `lumi:activeRoom`) · **노트가 서는 순간까지**.
 *   그 뒤 늦은 요청 · 비-api beacon · URL hash · localStorage 는 이 시험이 안 본다(제품 탐침이 본 것은 시험이 안 본다 — 초록을 「어떤 경로로도 안 나간다」로 읽지 마라).
 *
 * 입구(web/join.js · 0383 J ① 절대수 3):
 *   E1 v1 합류 폼(코드 길 — codeJoinRoute: resolve → get → join) · E2 v2 두 사람 방 손님 폼(guestJoinView · 링크 길) ·
 *   E3 완성 초대(?complete= · upgradePersonBirth).
 *
 * 칸 = {ko · vi} × {E1 · E2 · E3} × {하한 하루 전(막힘) · 하한 정확(통과)} = 12 + 폴백 칸 2(config 404 → ko 13 · vi 16 그대로) = 14.
 *   나라 = 브라우저 언어 파생(i18nClient LOCALE_COUNTRY) — ko-KR → KR 13 · vi-VN → VN 16.
 *   ★config.json 은 **제출 뒤에야 풀어 준다**(잡아 두고 클릭 뒤 release) — 문이 하한을 **기다리는지**를 본다
 *   (기다리지 않으면 minAge=null 로 전부 통과한다). 폴백 칸은 잡았다가 404 로 푼다.
 *
 * ⚠️날짜는 고정하지 않는다(미고정 상태 변수): 생일은 **페이지 시계의 오늘**에서 칸마다 계산하고, 칸 끝에서 페이지 날짜를
 *   다시 읽어 같지 않으면(자정 넘김) 그 칸을 빨강으로 말한다(재시도 0). 그래서 이 시험의 생일 글자는 날마다 다르다 —
 *   판정은 날과 무관하고 원자료(생일 글자)는 날 의존이다.
 * ⚠️이 자가 못 보는 것: 실서버(PHP) · 2월 29일 오늘(하루 전 계산이 3월 1일로 밀리는 날) · E1 딥링크 길(:786 — 같은 문 아래 갈래 ·
 *   이 시험은 코드 길만 띄운다) · 돌려 쓰기 모드 · 음력 입력 · 다크 · 360 폭 · 위치(나라 = 언어 파생이지 위치가 아니다).
 * ⚠️무겁다(브라우저). playwright 없으면 건너뛴다. 상한 · 고정 대기 · 재시도 0(page 기본 20 s 만).
 */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const J = (x) => JSON.stringify(x);
const DICT = {
  ko: JSON.parse(await readFile(join(ROOT, 'i18n', 'ko.json'), 'utf8')),
  vi: JSON.parse(await readFile(join(ROOT, 'i18n', 'vi.json'), 'utf8')),
};
const MIN = { ko: 13, vi: 16 };           // locale/kr|vn/config.json minAge = settingsStore 폴백 — 같은 수(폴백 칸이 둘 다 본다)
const tooYoung = (lang) => DICT[lang].onboarding.tooYoung.replace('{age}', String(MIN[lang]));

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }
const OPTS = { skip: SKIP };

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2',
};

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
  const browser = await (await import('playwright')).chromium.launch();
  env = { server, base, browser };
});
after(async () => {
  if (!env) return;
  await env.browser.close();
  env.server.close();
});

const pad = (n) => String(n).padStart(2, '0');
async function makeRoom(lang, kind) {
  const d = new Date();
  const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const country = lang === 'vi' ? 'VN' : 'KR';
  const body = kind === 'pair'
    ? { country, locale: lang, birth: '1990-05-17', nickname: '', kind: 'pair', hour: 10, cal: null, day }
    : { country, locale: lang, birth: '1990-05-17', nickname: '', kind: 'party' };
  const r = await fetch(`${env.base}/api/room.php?action=create`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: J(body) });
  return r.json();
}

/** 페이지 시계의 오늘 → 만 `age` 세가 되는 날(shift 0 = 오늘 생일 = 하한 정확 · shift 1 = 내일 생일 = 하한 하루 전). */
const birthDigits = (page, age, shift) => page.evaluate(([a, s]) => {
  const n = new Date();
  const b = new Date(n.getFullYear() - a, n.getMonth(), n.getDate() + s);
  const p = (x) => String(x).padStart(2, '0');
  return { digits: `${b.getFullYear()}${p(b.getMonth() + 1)}${p(b.getDate())}`, today: `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}` };
}, [age, shift]);
const pageToday = (page) => page.evaluate(() => { const n = new Date(); const p = (x) => String(x).padStart(2, '0'); return `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}`; });

const NOTE_SEL = '[data-role="note"], .v2-room__note, .form-note';
const noteTexts = (page) => page.$$eval(NOTE_SEL, (ns) => ns.filter((n) => !n.hidden && n.textContent.trim()).map((n) => n.textContent.trim()));
const memberKeys = (page) => page.evaluate(() => Object.keys(sessionStorage).filter((k) => /^lumi:room:.*:member$/.test(k) || k === 'lumi:activeRoom'));

/**
 * 한 칸. 막힘(blocked) = 노트 = tooYoung · 제출 뒤 room/save 요청 0 · 멤버 0 / 통과 = 생일 실린 요청 1 · tooYoung 노트 0.
 * @param {{lang:'ko'|'vi', entry:'E1'|'E2'|'E3', shift:0|1, config:'continue'|'404'}} c
 */
async function cell(c) {
  const ctx = await env.browser.newContext({ viewport: { width: 430, height: 932 }, locale: c.lang === 'vi' ? 'vi-VN' : 'ko-KR' });
  try {
    const errors = [];
    const api = [];               // 제출 뒤 room/save 요청(전부)
    let armed = false;            // 제출 클릭 직전에 켠다(부팅 get 은 세지 않는다)
    let seenBirth;                // 생일 실린 요청이 처음 보인 순간
    const birthSeen = new Promise((r) => { seenBirth = r; });
    await ctx.route('**/api/*.php*', async (route) => {
      const req = route.request();
      const body = req.postData() || '';
      if (armed) {
        api.push({ url: req.url(), body });
        if (/"birth"/.test(body)) seenBirth('birth-request');
      }
      await route.continue();
    });
    const held = [];
    const configUrls = [];
    let released = null;
    const release = async (mode) => {
      released = mode;
      for (const r of held.splice(0)) await (mode === '404' ? r.fulfill({ status: 404, body: 'not found' }) : r.continue());
    };
    await ctx.route('**/locale/*/config.json', async (route) => {
      configUrls.push(new URL(route.request().url()).pathname);
      if (released) return released === '404' ? route.fulfill({ status: 404, body: 'not found' }) : route.continue();
      held.push(route);
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));

    const age = MIN[c.lang];
    let submit;
    if (c.entry === 'E1') {
      const room = await makeRoom(c.lang, 'party');
      await page.goto(`${env.base}/public/join.html`);
      await page.waitForSelector('[data-role="code"]');
      const { digits, today } = await birthDigits(page, age, c.shift);
      await page.fill('[data-role="code"]', room.code);
      await page.fill('[data-role="birth"]', digits);
      submit = { sel: '[data-act="join"]', digits, today };
    } else if (c.entry === 'E2') {
      const room = await makeRoom(c.lang, 'pair');
      await page.goto(`${env.base}/public/join.html?room=${encodeURIComponent(room.roomId)}`);
      await page.waitForSelector('[data-room-state="join"]');
      const { digits, today } = await birthDigits(page, age, c.shift);
      await page.fill('#v2r-guest', digits);
      submit = { sel: '[data-role="enter"]', digits, today };
    } else {
      await page.goto(`${env.base}/public/join.html?complete=p1.tok1`);
      await page.waitForSelector('input[inputmode="numeric"]');
      const { digits, today } = await birthDigits(page, age, c.shift);
      await page.fill('input[inputmode="numeric"]', digits);
      submit = { sel: `button:has-text("${DICT[c.lang].complete.submit}")`, digits, today };
    }
    armed = true;
    await page.click(submit.sel);
    await release(c.config);
    const blocked = c.shift === 1;
    const want = tooYoung(c.lang);
    if (blocked) {
      // 둘 중 먼저: 노트가 선다(문) · 생일 실린 요청이 보인다(문이 없거나 늦음)
      await Promise.race([
        page.waitForFunction(([sel]) => [...document.querySelectorAll(sel)].some((n) => !n.hidden && n.textContent.trim()), [NOTE_SEL]),
        birthSeen,
      ]);
    } else {
      // 통과 칸도 둘 중 먼저: 생일 실린 요청(정상) · tooYoung 노트(과잉 차단 — 요청은 오지 않는다). 새 상한 · 대기 없음.
      await Promise.race([
        page.waitForFunction(([sel, txt]) => [...document.querySelectorAll(sel)].some((n) => !n.hidden && n.textContent.trim() === txt), [NOTE_SEL, want]),
        birthSeen,
      ]);
      assert.ok(!(await noteTexts(page)).includes(want), `★통과 칸인데 막힘 노트가 섰다(과잉 차단 — 하한 정확이 막혔다): ${J({ cell: c, birth: submit.digits, api: api.length })}`);
    }
    const notes = await noteTexts(page);
    const members = await memberKeys(page);
    const endToday = await pageToday(page);
    const raw = J({ cell: c, birth: submit.digits, today: submit.today, notes, api: api.map((a) => `${new URL(a.url).pathname.split('/').pop()}?${new URL(a.url).searchParams.get('action')}`), members, configUrls, errors });
    assert.equal(endToday, submit.today, `★자정 넘김 — 칸 동안 페이지 날짜가 바뀌었다(생일 계산 무효 · 재시도 안 함): ${raw}`);
    if (blocked) {
      assert.equal(api.length, 0, `★막힘 칸인데 제출 뒤 room/save 요청이 나갔다(막힌 생일 유출): ${raw}`);
      assert.equal(J(members), '[]', `★막힘 칸인데 sessionStorage 멤버가 남았다: ${raw}`);
      assert.ok(notes.includes(want), `★막힘 칸인데 노트가 onboarding.tooYoung(${MIN[c.lang]}) 이 아니다: ${raw}`);
      // 하한을 어디서 읽었나 — 언어 파생 나라의 config(폴백 칸은 그 요청이 404 로 끝난다). 통과 칸은 HEAD 대조군이라 이 줄을 안 든다.
      assert.ok(configUrls.length >= 1, `★config.json 요청이 없다(문이 나라 하한을 안 읽었다): ${raw}`);
      assert.ok(configUrls.every((u) => u === `/locale/${c.lang === 'vi' ? 'vn' : 'kr'}/config.json`), `★config 경로가 언어 파생 나라가 아니다: ${raw}`);
    } else {
      assert.equal(api.filter((a) => /"birth"/.test(a.body)).length, 1, `★통과 칸인데 생일 실린 요청이 1 이 아니다: ${raw}`);
      assert.ok(!notes.includes(want), `★통과 칸인데 tooYoung 노트가 섰다: ${raw}`);
    }
    assert.equal(J(errors), '[]', `★pageerror: ${raw}`);
  } finally {
    await ctx.close();
  }
}

for (const lang of ['ko', 'vi']) {
  for (const entry of ['E1', 'E2', 'E3']) {
    test(`join.ageGate ${lang} ${entry} 하한 하루 전(만 ${MIN[lang] - 1}) → 막힘 · 요청 0 · 멤버 0`, OPTS, () => cell({ lang, entry, shift: 1, config: 'continue' }));
    test(`join.ageGate ${lang} ${entry} 하한 정확(만 ${MIN[lang]}) → 통과 · 생일 요청 1`, OPTS, () => cell({ lang, entry, shift: 0, config: 'continue' }));
  }
}
for (const lang of ['ko', 'vi']) {
  test(`join.ageGate 폴백 ${lang} config 404 → 하한 ${MIN[lang]} 그대로(E1 하루 전 막힘)`, OPTS, () => cell({ lang, entry: 'E1', shift: 1, config: '404' }));
}
