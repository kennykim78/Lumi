/** 0449 §5-4: Chromium 실렌더, 파일 응답/방 목만 사용(서버 접속 0).
 * 기준은 같은 합류 뒤 넘김 키만 지운 경로다. 기존 부팅 쓰기는 양쪽에 남겨 비교한다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { fileRoutes, BASE } from './rc40TodayHarness.js';
import { fixedContextOptions, fixClock } from '../tools/harness-clock.mjs';
import { strictKeys } from '../tools/_strict-keys.mjs';

const OUT = fileURLToPath(new URL('../_workspace/0449-codex/r4-tests/', import.meta.url));
const KO = JSON.parse(readFileSync(new URL('../i18n/ko.json', import.meta.url), 'utf8'));
const KEY = 'lumi:joinSelfPrefill';
const BIRTH = '1990-05-17';
const NAME = '손님';
mkdirSync(OUT, { recursive: true });

const snapshot = () => {
  const audit = window.storageAudit.slice(); // 이 관측 함수 자신의 읽기는 앱 호출로 세지 않는다.
  return ({
  href: location.href,
  birth: document.querySelector('#onb-birth')?.value ?? document.querySelector('.person-group input')?.value ?? null,
  name: document.querySelector('#onb-name')?.value ?? null,
  local: Object.fromEntries(Object.keys(localStorage).sort().map(key => [key, localStorage.getItem(key)])),
  handoff: sessionStorage.getItem('lumi:joinSelfPrefill'),
  audit,
  });
};
const localWrites = state => state.audit.filter(row => row.store === 'local' && row.method !== 'getItem')
  .map(({ method, key, value }) => ({ method, key, value }));
function privateBeforeSubmit(state) {
  for (const birth of [BIRTH, BIRTH.replaceAll('-', '.'), BIRTH.replaceAll('-', '')]) {
    assert.ok(!state.href.includes(birth), '주소에 넣은 생일 0');
    assert.ok(!Object.values(state.local).some(value => value.includes(birth)), 'localStorage 값에 넣은 생일 0');
    assert.ok(!localWrites(state).some(row => String(row.value).includes(birth)), '일시적 localStorage 생일 쓰기도 0');
  }
}

test('0449 합류 프리필 — 관측 (a)~(e)와 달력/저장소 경계', async t => {
  const previous = { TEMP: process.env.TEMP, TMP: process.env.TMP };
  process.env.TEMP = OUT; process.env.TMP = OUT;
  let browser;
  try { browser = await chromium.launch({ channel: 'chrome', headless: true, downloadsPath: OUT }); }
  finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
  t.after(() => browser.close());
  const observations = {};
  t.after(() => writeFileSync(OUT + 'observations.json', JSON.stringify(observations, null, 2) + '\n'));

  async function session({ own = false, ageConfirmed = false, block = false, joinGate = null } = {}) {
    const context = await browser.newContext(fixedContextOptions({
      viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce',
    }));
    await fixClock(context);
    await fileRoutes(context);
    const room = {
      id: 'r_0449_prefill', code: '123456', hostId: 'm_host', kind: 'party', country: 'KR', locale: 'ko',
      closeFriends: false, members: [{ id: 'm_host', birth: '1985-03-02', nickname: '방장' }],
    };
    const requests = [];
    await context.route('**/api/room.php?*', async route => {
      const action = new URL(route.request().url()).searchParams.get('action');
      requests.push(action);
      if (action === 'resolve') return route.fulfill({ json: { roomId: room.id } });
      if (action === 'join') {
        const body = route.request().postDataJSON();
        if (joinGate) await joinGate();
        room.members.push({ id: 'm_guest', birth: body.birth, nickname: body.nickname });
        return route.fulfill({ json: { roomId: room.id, memberId: 'm_guest' } });
      }
      return route.fulfill({ json: room });
    });
    await context.addInitScript(({ own, ageConfirmed, block, key }) => {
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false, v2PlayInvite: false }));
      localStorage.setItem('lumi:anonId', '0449-prefill-fixed'); // 독립 컨텍스트의 제출 결과 비교용 고정 신원.
      if (own) {
        localStorage.setItem('lumi:selfBirth', '1985-03-02');
        localStorage.setItem('lumi:selfName', '원래 이름');
      }
      if (ageConfirmed) localStorage.setItem('lumi:ageConfirmed', '1');
      window.storageAudit = [];
      for (const method of ['getItem', 'setItem', 'removeItem', 'clear']) {
        const original = Storage.prototype[method];
        Storage.prototype[method] = function (...args) {
          window.storageAudit.push({
            store: this === localStorage ? 'local' : 'session', method, key: args[0] || null,
            value: args[1] ?? null, stack: new Error().stack,
          });
          if (block && this === sessionStorage && method === 'setItem' && args[0] === key) throw new Error('blocked');
          return original.apply(this, args);
        };
      }
    }, { own, ageConfirmed, block, key: KEY });
    await context.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), ageOneTap: false })); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors = [], hrefs = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('framenavigated', frame => { if (frame === page.mainFrame()) hrefs.push(frame.url()); });
    return { context, page, errors, hrefs, requests };
  }
  async function joined(s, { pass = false, deep = false } = {}) {
    const { page } = s;
    await page.goto(BASE + '/public/join.html' + (pass || deep ? '?room=r_0449_prefill' : ''));
    if (pass) await page.locator('[data-act="mode"][data-mode="pass"]').click();
    else if (!deep) await page.locator('[data-role="code"]').fill('123456');
    // afterJoinPlan이 쓰이는 v1 폼은 달력 갈래/윤달 컨트롤이 없는 양력 폼이다.
    assert.equal(await page.locator('[data-cal], [data-leap]').count(), 0);
    await page.locator('[data-role="birth"]').fill('1990.05.17');
    await page.locator('[data-role="nick"]').fill(NAME);
    await page.locator('[data-act="join"]').click();
    if (pass) {
      await page.waitForFunction(() => document.querySelector('[data-role="birth"]')?.value === '');
    } else await page.locator('[data-act="openBoard"]:not([disabled])').waitFor();
    assert.equal(s.requests.filter(action => action === 'join').length, 1, '합류 요청 한 번');
    return page.evaluate(snapshot);
  }
  async function today(s, { clear = false, own = false, fallback = false } = {}) {
    if (clear) await s.page.evaluate(key => sessionStorage.removeItem(key), KEY);
    // The waiting room has one button; the app bridge sits under the opened board.
    await s.page.locator('[data-act="openBoard"]:not([disabled])').click();
    await s.page.getByRole('button', { name: KO.join.appBridge, exact: true }).click();
    // The bridge opens the 1:1 match. With an age already confirmed and no birth date it shows the birth gate first.
    if (own) await s.page.locator('.v2-steps--couple').first().waitFor();
    else {
      if (fallback) await s.page.locator('[data-birth-gate] a[href="#/birth"]').click();
      await s.page.locator('#onb-birth').waitFor();
    }
    assert.match(s.page.url(), fallback ? /#\/birth/ : /#\/couple|#\/v2\/couple/);
    const state = await s.page.evaluate(snapshot);
    assert.deepEqual(s.errors, [], 'pageerror 0');
    for (const href of s.hrefs) assert.ok(!/1990(?:-?05-?17|\.05\.17)/.test(href), '이동 중 주소에도 생일 0');
    return state;
  }
  async function submit(page, edit = false) {
    if (edit) {
      await page.locator('#onb-birth').fill('');
      await page.locator('[data-act="start"]').click();
      assert.equal(await page.evaluate(() => localStorage.getItem('lumi:selfBirth')), null, '지우면 저장 0');
    }
    await page.locator('#onb-birth').fill('1991.06.18');
    await page.locator('[data-act="optRow"][data-row="name"]').click();
    await page.locator('#onb-name').fill('고친 이름');
    await page.locator('[data-act="start"]').click();
    await page.getByRole('button', { name: '다음', exact: true }).click(); // 0451③ 환영 안내는 눌러야 넘어간다
    await page.locator('.v2-steps--couple').first().waitFor();
    const result = await page.evaluate(snapshot);
    const writes = result.audit.filter(row => row.store === 'local' && row.method === 'setItem' && row.key === 'lumi:selfBirth');
    assert.equal(writes.length, 1, '제출 시 생일 저장 한 번');
    assert.ok(writes[0].stack.includes('getSoloUser'), '기존 getSoloUser 저장 길');
    assert.equal(strictKeys(result.local, Object.keys(result.local), 'joinSelfPrefill: submit.local')['lumi:selfBirth'], '1991-06-18');
    assert.equal(result.local['lumi:selfName'], '고친 이름');
    return result;
  }

  let baseline, actual;
  await t.test('(a) 동일 경로 기준과 localStorage diff 0 · 칸 프리필 · 키 소비 · 주소 생일 0', async () => {
    baseline = await session(); actual = await session();
    for (const [s, clear, label] of [[baseline, true, 'baseline'], [actual, false, 'actual']]) {
      const join = await joined(s);
      assert.deepEqual(JSON.parse(join.handoff), { birth: BIRTH, nickname: NAME, cal: 'solar' });
      assert.equal(join.audit.filter(row => row.method === 'setItem' && row.key === KEY).length, 1);
      privateBeforeSubmit(join);
      const form = await today(s, { clear });
      assert.equal(form.birth, clear ? '' : '1990.05.17');
      assert.equal(form.name, clear ? '' : NAME);
      assert.equal(form.handoff, null, '렌더 직후 넘김 키 0');
      privateBeforeSubmit(form);
      observations[label] = { join, form };
    }
    assert.deepEqual(Object.keys(observations.actual.form.local), Object.keys(observations.baseline.form.local), '기준과 localStorage 키 목록 차이 0');
    assert.deepEqual(observations.actual.form.local, observations.baseline.form.local, '키뿐 아니라 값도 차이 0');
    assert.deepEqual(localWrites(observations.actual.form), localWrites(observations.baseline.form), '프리필이 더한 localStorage 쓰기 0');
    await actual.page.screenshot({ path: OUT + 'a-prefilled.png', fullPage: true });
  });
  await t.test('(e) 비움·수정 가능 · 제출은 기준과 같은 getSoloUser 저장 한 번', async () => {
    const expected = await submit(baseline.page);
    const result = await submit(actual.page, true);
    assert.deepEqual(result.local, expected.local, '같은 제출 결과');
    observations.submit = result;
    await baseline.context.close(); await actual.context.close();
  });
  await t.test('(b) 제출 전 새로고침: 생일·이름 모두 빈 값', async () => {
    const s = await session();
    try {
      await joined(s); await today(s);
      await s.page.reload(); await s.page.locator('#onb-birth').waitFor();
      const form = await s.page.evaluate(snapshot);
      assert.equal(form.birth, ''); assert.equal(form.name, ''); assert.equal(form.handoff, null);
      privateBeforeSubmit(form); observations.reload = form;
    } finally { await s.context.close(); }
  });
  await t.test('(c) pass 합류: sessionStorage setItem 0 · 다음 폼/앱에도 프리필 0', async () => {
    const s = await session();
    try {
      const join = await joined(s, { pass: true });
      assert.equal(join.audit.filter(row => row.store === 'session' && row.method === 'setItem').length, 0);
      assert.equal(join.handoff, null);
      assert.equal(await s.page.locator('[data-role="nick"]').inputValue(), '');
      await s.page.locator('[data-act="pass-done"]').click();
      const form = await today(s);
      assert.equal(form.birth, ''); assert.equal(form.name, '');
      privateBeforeSubmit(form); observations.pass = { join, form };
    } finally { await s.context.close(); }
  });
  await t.test('(d) 본인 생일 있음: 넘김 값 getItem 0 · 키 삭제 · 기존 본인 보존', async () => {
    const s = await session({ own: true });
    try {
      await joined(s); const form = await today(s, { own: true });
      assert.equal(form.birth, null); assert.equal(form.handoff, null);
      assert.equal(form.audit.filter(row => row.key === KEY && row.method === 'getItem').length, 0);
      assert.equal(strictKeys(form.local, Object.keys(form.local), 'joinSelfPrefill: existing.local')['lumi:selfBirth'], '1985-03-02');
      assert.equal(form.local['lumi:selfName'], '원래 이름');
      privateBeforeSubmit(form); observations.existing = form;
    } finally { await s.context.close(); }
  });
  await t.test('보정 A: 오늘 아닌 index 부팅도 키 삭제 · 다음 오늘 새 문서는 빈 칸', async t => {
    for (const hash of ['', '#/settings']) {
      await t.test(hash || '해시 없음', async () => {
        const s = await session();
        try {
          const join = await joined(s);
          assert.equal(JSON.parse(join.handoff).birth, BIRTH, 'code 합류 넘김 존재');
          await s.page.goto(BASE + '/public/index.html' + hash);
          await s.page.locator('#onb-birth').waitFor();
          const first = await s.page.evaluate(snapshot);
          assert.equal(first.handoff, null, '오늘 아닌 부팅 직후 키 0');
          assert.equal(first.birth, ''); assert.equal(first.name, '');
          assert.equal(first.audit.filter(row => row.key === KEY && row.method === 'getItem').length, 0, '오늘 아닌 진입은 값 읽기 0');
          assert.equal(first.audit.filter(row => row.key === KEY && row.method === 'removeItem').length, 1, '오늘 아닌 진입도 키 삭제');
          // 쿼리를 달리해 해시만 바꾸는 이동이 아닌 새 문서 부팅을 보장한다.
          await s.page.goto(BASE + '/public/index.html?prefill-reentry=1#/couple');
          await s.page.locator('#onb-birth').waitFor();
          const next = await s.page.evaluate(snapshot);
          assert.equal(next.birth, ''); assert.equal(next.name, ''); assert.equal(next.handoff, null);
          assert.deepEqual(s.errors, [], 'pageerror 0');
          privateBeforeSubmit(first); privateBeforeSubmit(next);
          observations[hash || 'noHash'] = { first, next };
        } finally { await s.context.close(); }
      });
    }
  });
  await t.test('보정 B: 딥링크 code 요청 대기 중 pass 선택 → 옛 응답의 넘김 setItem 0', async () => {
    let release, requested;
    const responseGate = new Promise(resolve => { release = resolve; });
    const requestStarted = new Promise(resolve => { requested = resolve; });
    const s = await session({ joinGate: async () => { requested(); await responseGate; } });
    try {
      await s.page.goto(BASE + '/public/join.html?room=r_0449_prefill');
      await s.page.locator('[data-role="birth"]').fill('1990.05.17');
      await s.page.locator('[data-role="nick"]').fill(NAME);
      await s.page.locator('[data-act="join"]').click();
      await requestStarted;
      const modes = s.page.locator('[data-act="mode"]');
      assert.deepEqual(await modes.evaluateAll(all => all.map(b => b.disabled)), [true, true], '대기 중 방식 전환 잠금');
      // 잠금을 억지로 풀고 눌러, 전환된 폼의 옛 응답이 넘김 값을 안 쓰는 방어도 그대로 잰다.
      await s.page.locator('[data-act="mode"][data-mode="pass"]').evaluate(b => { b.disabled = false; b.click(); });
      assert.equal(await s.page.locator('[data-role="birth"]').inputValue(), '', '응답 전에 pass 폼으로 전환');
      release();
      await s.page.locator('[data-act="openBoard"]:not([disabled])').waitFor();
      const join = await s.page.evaluate(snapshot);
      assert.equal(s.requests.filter(action => action === 'join').length, 1, '합류 요청 한 번');
      assert.equal(join.audit.filter(row => row.store === 'session' && row.method === 'setItem' && row.key === KEY).length, 0, '지금 pass면 넘김 setItem 0');
      assert.equal(join.handoff, null);
      assert.deepEqual(s.errors, [], 'pageerror 0');
      privateBeforeSubmit(join); observations.modeChanged = join;
    } finally { release(); await s.context.close(); }
  });
  await t.test('경계: 딥링크 code/옛 연령 동의도 BirthInput value로 한 번 · 저장소 차단은 빈 폼', async () => {
    for (const block of [false, true]) {
      const s = await session({ ageConfirmed: !block, block });
      try {
        await joined(s, { deep: true });
        const form = await today(s, { fallback: !block });
        assert.equal(form.birth, block ? '' : '1990.05.17'); assert.equal(form.handoff, null);
        privateBeforeSubmit(form);
        await s.page.reload();
        await s.page.locator(block ? '#onb-birth' : '#onb-birth, [data-birth-gate]').first().waitFor();
        assert.ok(!(await s.page.evaluate(snapshot)).birth, 'reload does not bring the value back');
        observations[block ? 'blocked' : 'fallback'] = form;
      } finally { await s.context.close(); }
    }
  });
  await t.test('경계: 음력·윤달/깨진 넘김 값은 소비만 하고 양력 프리필 0', async () => {
    for (const raw of [JSON.stringify({ birth: BIRTH, cal: 'lunar', leap: true }), '{broken']) {
      const s = await session();
      try {
        await joined(s);
        await s.page.evaluate(({ key, raw }) => sessionStorage.setItem(key, raw), { key: KEY, raw });
        const form = await today(s);
        assert.equal(form.birth, ''); assert.equal(form.name, ''); assert.equal(form.handoff, null);
        privateBeforeSubmit(form);
      } finally { await s.context.close(); }
    }
  });
});
