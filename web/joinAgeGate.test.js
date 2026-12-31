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
 * 칸 = {ko · vi} × {E1 · E2 · E3} × {하한 하루 전(막힘) · 하한 정확(통과)} = 12 + 폴백 칸 2(config 404 → ko 15 · vi 16 그대로) = 14.
 *   나라 = 브라우저 언어 파생(i18nClient LOCALE_COUNTRY) — ko-KR → KR 15 · vi-VN → VN 16.
 *   ★config.json 은 **제출 뒤에야 풀어 준다**(잡아 두고 클릭 뒤 release) — 하한이 늦게 와도 판정이 같은지를 본다.
 *   (정정 0395 T-JG: 문은 기다리지 않는다 — config 가 아직 안 왔으면 `settingsStore` 폴백 하한으로 판정한다(minAge=null 로 통과하지 않는다).
 *   폴백 하한 == config minAge(KR 15 · VN 16)라 「기다린다」와 「폴백으로 판정」은 이 칸의 결과로 못 가른다 — 갈라지면(config > 폴백) 빨강이 되도록
 *   `joinAgeFallback.test.js` J2 가 「폴백 ≥ locale config minAge」 를 정의값으로 잠근다.) 폴백 칸은 잡았다가 404 로 푼다.
 *
 * 판이 둘이다(180 / 189 · 0391 행 LY):
 *   ① 오늘 판 = 12 칸 + 폴백 2 — 페이지 시계를 건드리지 않는다. 생일은 **페이지 시계의 오늘**에서 칸마다 계산하고, 칸 끝에서
 *      페이지 날짜를 다시 읽어 같지 않으면(자정 넘김) 그 칸을 빨강으로 말한다(재시도 0). 그래서 생일 글자는 날마다 다르다 —
 *      판정은 날과 무관하고 원자료(생일 글자)는 날 의존이다.
 *   ② 고정 판 = ko × {E1 E2 E3} × {하한 정확 · 하루 전} = 6 칸 — init script 로 페이지 시계를 **2028-02-29 12:00(윤일)** 에 세운다
 *      (그 시각에서 실시간으로 흐른다). 쓰는 날짜는 칸마다 raw 에 찍는다(clock · today · birth). vi 는 오늘 판만 둔다 —
 *      브라우저 칸이 무거워 윤일 축은 한 나라로 충분하다(vi 하한 16 의 윤일 계산도 같은 함수 `passBirth` 를 지난다 · 칸으로는 안 센다).
 *   생일 계산은 제품 규칙을 **읽어서 따른다**(베끼지 않는다): `passBirth` 가 제품 `selfBirthVerdict` 를 직접 불러
 *      「오늘 하한 나이를 막 채운 가장 늦은 실재 생일」 을 찾고(web/ui/birthField.js:32-38 ageOf · :70-82 isEligibleBirth ·
 *      :92-95 selfBirthVerdict — 제품은 윤일 생일을 비윤년에 2/28 까지는 아직 아니고 3/1 에 채운 것으로 센다), 하루 전 칸은 그 다음 날이다.
 *      두 생일의 제품 판정('ok' · 'tooYoung')을 칸마다 먼저 단언해 장치 오류와 제품 결함을 가른다.
 *   ★고정 판에서 자정 넘김 단언은 시계가 12:00 에 서 있어 원리적으로 안 울린다 — 그 단언이 도는지는 오늘 판 몫이고,
 *      고정 판은 그 줄을 관측만 한다(N4: 칸 끝 `endToday` 를 raw 에 찍는다).
 * ⚠️이 자가 못 보는 것: 실서버(PHP) · 윤일이 아닌 다른 경계일(12/31 · 1/1 등) · 윤일의 vi 칸 · E1 딥링크 길(:786 — 같은 문 아래 갈래 ·
 *   이 시험은 코드 길만 띄운다) · 돌려 쓰기 모드 · 음력 입력 · 다크 · 360 폭 · 위치(나라 = 언어 파생이지 위치가 아니다).
 * ⚠️무겁다(브라우저). playwright 없으면 건너뛴다. 상한 · 고정 대기 · 재시도 0(page 기본 20 s 만).
 */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { selfBirthVerdict } from './ui/birthField.js';   // 제품 규칙 — 읽어서 따른다(복제 0)
import { OLD_VN_FLAGS } from '../tools/measure/0601-vn-screens.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const J = (x) => JSON.stringify(x);
const DICT = {
  ko: JSON.parse(await readFile(join(ROOT, 'i18n', 'ko.json'), 'utf8')),
  vi: JSON.parse(await readFile(join(ROOT, 'i18n', 'vi.json'), 'utf8')),
};
const FIXED_DAY = '2028-02-29';           // 고정 판 시계(윤일) — before 의 규칙 줄도 쓰므로 위에 둔다
const RULE_LINES = 'web/ui/birthField.js:32-38 ageOf · :70-82 isEligibleBirth(:75-76 실재 역검증) · :92-95 selfBirthVerdict';
const MIN = { ko: 15, vi: 16 };          // locale/kr|vn/config.json minAge = settingsStore 폴백 — 같은 수(폴백 칸이 둘 다 본다)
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

const isoUTC = (t) => new Date(t).toISOString().slice(0, 10);
/**
 * 오늘(today · 페이지 시계) 기준 「하한 정확」 생일 = 제품 판정이 'ok' 인 **가장 늦은** 날. 후보는 (올해−age, 오늘 월·일) 에서 시작해
 * 제품 `selfBirthVerdict` 가 'ok' 가 될 때까지 하루씩 물러난다(윤일 후보 2013-02-29 는 UTC 산술로 3/1 이 되고 제품이 아직 아니라 하니 2/28 까지 물러난다).
 * 「하루 전」 = 그 다음 날 — 제품이 'tooYoung' 이어야 한다(아니면 장치 오류 · 던진다).
 */
function passBirth(today, age) {
  const [y, m, d] = today.split('-').map(Number);
  let t = Date.UTC(y - age, m - 1, d);
  let steps = 0;
  while (selfBirthVerdict(isoUTC(t), age, today) !== 'ok') {
    t -= 86400000;
    if (++steps > 7) throw new Error(`장치 오류: ${today} 에서 만 ${age} 통과 생일을 못 찾았다`);
  }
  const pass = isoUTC(t);
  const fail = isoUTC(t + 86400000);
  const vf = selfBirthVerdict(fail, age, today);
  if (vf !== 'tooYoung') throw new Error(`장치 오류: ${today} 하루 전 생일 ${fail} 의 제품 판정이 tooYoung 이 아니다(${vf})`);
  return { pass, fail, steps };
}
/** 페이지 시계의 오늘 → 칸의 생일(shift 0 = 하한 정확 = 통과 · shift 1 = 하한 하루 전 = 막힘). today 는 페이지에서 읽는다. */
const birthDigits = async (page, age, shift) => {
  const today = await pageToday(page);
  const { pass, fail, steps } = passBirth(today, age);
  const iso = shift === 1 ? fail : pass;
  return { digits: iso.replace(/-/g, ''), today, iso, back: steps };
};
const pageToday = (page) => page.evaluate(() => { const n = new Date(); const p = (x) => String(x).padStart(2, '0'); return `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}`; });
/** 고정 판 — 페이지 시계를 `iso` 12:00(로컬)에 세운다. 이후 실시간으로 흐른다. Date 생성자 · Date.now 만 바꾼다(타이머는 그대로). */
const clockScript = ({ iso }) => {
  const [y, m, d] = iso.split('-').map(Number);
  const RD = Date;
  const base = new RD(y, m - 1, d, 12, 0, 0).getTime();
  const r0 = RD.now();
  const now = () => base + (RD.now() - r0);
  window.Date = new Proxy(RD, {
    construct: (t, a, nt) => Reflect.construct(t, a.length ? a : [now()], nt),
    apply: () => new RD(now()).toString(),
    get: (t, k) => (k === 'now' ? now : Reflect.get(t, k)),
  });
};

const NOTE_SEL = '[data-role="note"], .v2-room__note, .form-note';
const noteTexts = (page) => page.$$eval(NOTE_SEL, (ns) => ns.filter((n) => !n.hidden && n.textContent.trim()).map((n) => n.textContent.trim()));
const memberKeys = (page) => page.evaluate(() => Object.keys(sessionStorage).filter((k) => /^lumi:room:.*:member$/.test(k) || k === 'lumi:activeRoom'));

/**
 * 한 칸. 막힘(blocked) = 노트 = tooYoung · 제출 뒤 room/save 요청 0 · 멤버 0 / 통과 = 생일 실린 요청 1 · tooYoung 노트 0.
 * @param {{lang:'ko'|'vi', entry:'E1'|'E2'|'E3', shift:0|1, config:'continue'|'404', clock?:string}} c
 */
async function cell(c, t) {
  const ctx = await env.browser.newContext({ viewport: { width: 430, height: 932 }, locale: c.lang === 'vi' ? 'vi-VN' : 'ko-KR' });
  try {
    if (c.clock) await ctx.addInitScript(clockScript, { iso: c.clock });
    if (c.lang === 'vi') await ctx.addInitScript((v) => localStorage.setItem('lumi:flagOverrides', v), JSON.stringify(OLD_VN_FLAGS));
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
      armed = true; // E1은 입력 즉시 잠기므로 생일 입력 때부터 요청 0을 관측한다.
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
    if (c.clock) assert.equal(submit.today, c.clock, '장치 오류: 고정 판인데 페이지 시계가 고정일이 아니다');
    armed = true;
    // E1은 미달 입력 즉시 비활성. 문구·요청 0·멤버 0 검증은 아래에서 그대로 유지한다.
    if (c.entry === 'E1' && c.shift === 1) assert.equal(await page.locator(submit.sel).isDisabled(), true);
    else await page.click(submit.sel);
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
    const raw = J({ rule: RULE_LINES, cell: c, birth: submit.digits, today: submit.today, endToday, notes, api: api.map((a) => `${new URL(a.url).pathname.split('/').pop()}?${new URL(a.url).searchParams.get('action')}`), members, configUrls, errors });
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
    t.diagnostic(`LY-RAW ${raw}`);   // 원자료 — 통과해도 찍는다(고정 판의 쓰는 날짜 · 생일 글자 · endToday 관측)
  } finally {
    await ctx.close();
  }
}

for (const lang of ['ko', 'vi']) {
  for (const entry of ['E1', 'E2', 'E3']) {
    test(`join.ageGate ${lang} ${entry} 하한 하루 전(만 ${MIN[lang] - 1}) → 막힘 · 요청 0 · 멤버 0`, OPTS, (t) => cell({ lang, entry, shift: 1, config: 'continue' }, t));
    test(`join.ageGate ${lang} ${entry} 하한 정확(만 ${MIN[lang]}) → 통과 · 생일 요청 1`, OPTS, (t) => cell({ lang, entry, shift: 0, config: 'continue' }, t));
  }
}
for (const lang of ['ko', 'vi']) {
  test(`join.ageGate 폴백 ${lang} config 404 → 하한 ${MIN[lang]} 그대로(E1 하루 전 막힘)`, OPTS, (t) => cell({ lang, entry: 'E1', shift: 1, config: '404' }, t));
}
// 고정 판(189) — 페이지 시계 2028-02-29 · ko 만(이유는 머리). 통과 칸은 제품이 윤일 후보(2013-02-29)를 거절해 2013-02-28 로 물러난 생일이다.
for (const entry of ['E1', 'E2', 'E3']) {
  test(`join.ageGate 고정판 ${FIXED_DAY} ko ${entry} 하한 하루 전(만 ${MIN.ko - 1}) → 막힘 · 요청 0 · 멤버 0`, OPTS, (t) => cell({ lang: 'ko', entry, shift: 1, config: 'continue', clock: FIXED_DAY }, t));
  test(`join.ageGate 고정판 ${FIXED_DAY} ko ${entry} 하한 정확(만 ${MIN.ko}) → 통과 · 생일 요청 1`, OPTS, (t) => cell({ lang: 'ko', entry, shift: 0, config: 'continue', clock: FIXED_DAY }, t));
}
