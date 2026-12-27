/** 고침 묶음 가: 실제 함수 구간을 실행한다. 서버/DB/네트워크 0.
 * 관측: DOM 대역의 요청·저장·버튼 전이, Chromium의 포커스·스크롤.
 * 미관측: 전체 앱 렌더, 실제 PHP, 실기기/스크린리더. 원자료 = node:test stdout.
 * 추출은 유일한 시작과 종료를 요구한다(모르면 실패). 날짜/응답/입력은 고정.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
const steps = readFileSync(new URL('./screens/v2-today-steps.js', import.meta.url), 'utf8');
const join = readFileSync(new URL('./join.js', import.meta.url), 'utf8');
async function launchBrowser() {
  const temp = fileURLToPath(new URL('../_workspace/fix-bundle-a-browser/', import.meta.url));
  mkdirSync(temp, { recursive: true });
  const previous = { TEMP: process.env.TEMP, TMP: process.env.TMP };
  process.env.TEMP = temp;
  process.env.TMP = temp;
  try { return await chromium.launch({ headless: true, channel: 'chrome' }); }
  finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
}
function between(src, start, end) {
  const at = src.indexOf(start);
  assert.ok(at >= 0 && src.indexOf(start, at + start.length) < 0, `unique start: ${start}`);
  const to = src.indexOf(end, at + start.length);
  assert.ok(to > at, `end: ${end}`);
  return src.slice(at, to);
}
function fn(src, name, deps) {
  const body = between(src, `function ${name}(`, '\n}\n') + '\n}';
  return new Function(...Object.keys(deps), `${body}; return ${name};`)(...Object.values(deps));
}
function el(tag, cls = '', text = '') {
  return { tag, className: cls, textContent: text, children: [], handlers: {}, hidden: false, disabled: false,
    style: {}, value: '',
    append(...ns) { this.children.push(...ns); },
    appendChild(n) { this.children.push(n); return n; },
    prepend(n) { this.children.unshift(n); },
    addEventListener(k, f) { (this.handlers[k] ||= []).push(f); },
    setAttribute() {}, replaceWith(n) { this.replacement = n; },
    replaceChildren(...ns) { this.children = ns; },
  };
}
const click = (n) => n.handlers.click[0]();
const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };
const isError = x => !!x && typeof x.error === 'string';

for (const [hash, on, opens] of [['#/party', true, 0], ['#/party?open=room-a', true, 1], ['#/party?open=room-b', true, 0],
  ['#/party?open=room-a', false, 0]]) {
  test(`resume at ${hash}, v2Push ${on}: ${opens ? 'a tapped push message opens the room at once' : 'asks first'}`, async () => {
    let mounts = 0;
    const button = (tag, cls, text) => { const n = el(tag, cls, text); n.click = () => click(n); return n; };
    const render = fn(app, 'renderPartyResume', {
      location: { hash }, el: button, t: x => x, screenHeader: () => el('header'),
      activeParty: () => ({ roomId: 'room-a', code: '123456' }), getRoom: async () => ({ members: [] }),
      isError, clearActiveParty() {}, renderPartyCreate: () => el('form'), mountHostRoom: () => mounts++,
      flag: () => on, partyTapRoute: (id) => `#/party?open=${id}`,
    });
    render();
    await new Promise(setImmediate);
    assert.equal(mounts, opens);
  });
}

for (const failure of ['network', 'parse', 'db_error', 'unknown', 'malformed', 'room_not_found', 'room_expired']) {
  test(`A1 이어하기 ${failure}: 명시적 소멸만 삭제, 나머지는 같은 버튼 재시도`, async () => {
    let clears = 0, mounts = 0, requests = 0;
    const active = { roomId: 'room-a', code: '123456' };
    const render = fn(app, 'renderPartyResume', {
      location: { hash: '#/party' }, flag: () => false, el, t: x => x, screenHeader: () => el('header'), activeParty: () => active,
      getRoom: async () => {
        if (++requests > 1) return { members: [] };
        if (failure === 'network' || failure === 'parse') throw new Error(failure);
        return failure === 'malformed' ? {} : { error: failure };
      },
      isError, clearActiveParty: () => clears++, renderPartyCreate: () => el('form'),
      mountHostRoom: () => mounts++, scrollToTop() {},
      replaceWithExpiredRoom: fn(app, 'replaceWithExpiredRoom', { el, t: x => x, renderPartyCreate: () => el('form') }),
    });
    const root = render(), [resume, fresh, note] = root.children.slice(2);
    await click(resume);
    const gone = ['room_not_found', 'room_expired'].includes(failure);
    assert.equal(clears, gone ? 1 : 0);
    if (gone) assert.equal(root.replacement.tag, 'form');
    else {
      assert.equal(root.replacement, undefined);
      assert.equal(resume.hidden, false); assert.equal(resume.disabled, false);
      assert.equal(fresh.disabled, false); assert.equal(note.hidden, false);
      await click(resume); assert.equal(mounts, 1); assert.equal(requests, 2);
    }
  });
}

for (const comp of [true, false]) {
  test(`A2 ${comp ? '컴프' : '기본'} 방 만들기: 중복·입력 중 요청 1회, 실패 뒤 재시도`, async () => {
    let handlers, requests = 0, mounts = 0, pending = deferred();
    const birthEl = el('input');
    const deps = {
      el, t: x => x, firstChar: s => Array.from(String(s ?? ''))[0] || '', getSelfBirth: () => comp ? '1990-01-02' : '', selfRealName: () => '',
      mountRoomCreate: (_r, _c, h) => { handlers = h; },
      getCountry: () => 'KR', getLanguage: () => 'ko', isError,
      createRoom: () => { requests++; return pending.promise; },
      setActiveParty() {}, trackRoomJoin() {}, pushForRoom() {}, partyTapRoute() {}, mountHostRoom: () => mounts++, scrollToTop() {},
      screenHeader: () => el('header'), todayStr: () => '2026-11-27', buildBirthPickerLabels: () => ({}),
      BirthInput: () => ({ el: birthEl, read: () => ({ birth: '1990-01-02', nickname: 'name' }), isValid: () => true }),
      selfAgeNote: async () => null,
    };
    const root = fn(app, comp ? 'renderPartyCreateComp' : 'renderPartyCreate', deps)();
    const button = root.children.find(x => x.textContent === 'party.create');
    const run = comp ? () => handlers.onCreate() : () => click(button);
    const a = run(), b = run();
    await new Promise(r => setImmediate(r));
    if (!comp) {
      for (const h of birthEl.handlers.input) h();
      assert.equal(button.disabled, true, '입력 이벤트가 요청 잠금을 풀면 안 된다');
      run();
    }
    assert.equal(requests, 1);
    pending.resolve({ error: 'network' }); await Promise.all([a, b]);
    await new Promise(r => setImmediate(r));
    if (!comp) assert.equal(button.disabled, false);
    pending = deferred(); const retry = run();
    await new Promise(r => setImmediate(r)); assert.equal(requests, 2);
    pending.resolve({ roomId: 'room-a', code: '123456' }); await retry;
    await new Promise(r => setImmediate(r)); assert.equal(mounts, 1);
    run(); await new Promise(r => setImmediate(r)); assert.equal(requests, 2, '성공 후 재생성 금지');
  });
}

test('A2b 기본 방 만들기: 연령 확인 reject 뒤 잠금 해제·입력 보존·재시도', async () => {
  let rejectAge, ageCalls = 0, requests = 0, mounts = 0;
  const birthEl = el('input');
  const input = { birth: '1990-01-02', nickname: 'kept' };
  const root = fn(app, 'renderPartyCreate', {
    el, t: x => x, getSelfBirth: () => '', selfRealName: () => '',
    getCountry: () => 'KR', getLanguage: () => 'ko', isError,
    screenHeader: () => el('header'), todayStr: () => '2026-11-27', buildBirthPickerLabels: () => ({}),
    BirthInput: () => ({ el: birthEl, read: () => ({ ...input }), isValid: () => true }),
    selfAgeNote: () => {
      ageCalls++;
      return ageCalls === 1 ? new Promise((_, reject) => { rejectAge = reject; }) : Promise.resolve(null);
    },
    createRoom: async body => {
      requests++;
      assert.equal(body.birth, input.birth); assert.equal(body.nickname, input.nickname);
      return { roomId: 'room-a', code: '123456' };
    },
    setActiveParty() {}, trackRoomJoin() {}, pushForRoom() {}, partyTapRoute() {}, mountHostRoom: () => mounts++, scrollToTop() {},
  })();
  const button = root.children.find(x => x.textContent === 'party.create');
  const note = root.children.find(x => x.className === 'form-note');
  const first = click(button);
  // rejection을 관측해 미처리 Promise 오류 없이 잠금 상태 자체도 판정한다.
  let rejection;
  const settled = first.catch(error => { rejection = error; });
  await click(button);
  for (const h of birthEl.handlers.input) h();
  assert.equal(button.disabled, true); assert.equal(ageCalls, 1); assert.equal(requests, 0);
  rejectAge(new Error('age lookup failed'));
  await settled;
  assert.equal(button.disabled, false, '연령 확인 reject 뒤 버튼이 잠긴 채 남으면 안 된다');
  assert.equal(rejection, undefined, '클릭 핸들러가 rejection을 처리해야 한다');
  assert.equal(note.hidden, false); assert.equal(note.textContent, 'party.createFailed');
  assert.equal(requests, 0); assert.equal(mounts, 0);
  assert.deepEqual(input, { birth: '1990-01-02', nickname: 'kept' });
  await click(button);
  assert.equal(ageCalls, 2); assert.equal(requests, 1); assert.equal(mounts, 1);
  assert.equal(button.hidden, true);
  await click(button); assert.equal(requests, 1, '성공 후 재생성 금지');
});

test('A3 합류 실패: 입력과 폼 유지, busy 해제 후 같은 입력 재시도', async () => {
  let onJoin, calls = 0, slots = 0;
  const form = { el: el('form'), locked: false, busy(v) { this.locked = v; }, showNote(v) { this.note = v; } };
  const render = fn(join, 'renderV2Join', {
    roomShapeOf: () => 'ok', peopleOfRoom: () => ({ me: { nickname: 'host' } }), t: x => x,
    guestJoinView: opts => { onJoin = opts.onJoin; return form; }, todayStr: () => '2026-11-27',
    buildBirthPickerLabels: () => ({}), guestCalendar: () => ({}), guestAgeNote: async () => null,
    pairBodyOf: () => ({ hour: null, cal: null }),
    joinRoom: async () => { calls++; throw new Error('network_error: join'); },
    isRoomGone: () => false, isError, joinErrorMessage: () => 'join.error.network',
    v2Slot: () => { slots++; return el('div'); },
  });
  render(el('main'), 'room-a', {});
  const input = { birth: '1990-01-02', meta: null, hour: null, nickname: 'kept' };
  const original = structuredClone(input);
  await onJoin(input); assert.equal(form.locked, false); assert.equal(form.note, 'join.error.network');
  assert.deepEqual(input, original); assert.equal(slots, 1);
  await onJoin(input); assert.equal(calls, 2); assert.equal(slots, 1);
});

test('A4 홈 복귀: 날짜 변경만 1회 갱신, 다른 라우트·입력·시트 보호', () => {
  const events = { window: {}, document: {} };
  let day = '2026-11-27', route = '/', renders = 0, blockers = [];
  const doc = { visibilityState: 'visible', querySelectorAll: () => blockers,
    addEventListener: (k, cb) => (events.document[k] ||= []).push(cb) };
  const win = { addEventListener: (k, cb) => (events.window[k] ||= []).push(cb) };
  const state = between(app, 'let _homeRenderedDate', 'function mount()');
  const api = new Function('document', 'window', 'todayStr', 'hashPath', 'mount', `${state}; return { installHomeDayRefresh, mark: d => { _homeRenderedDate = d; } };`)(
    doc, win, () => day, () => route, () => { renders++; api.mark(day); });
  api.mark(day); api.installHomeDayRefresh(); api.installHomeDayRefresh();
  assert.equal(events.window.focus.length, 1); assert.equal(events.document.visibilitychange.length, 1);
  const focus = events.window.focus[0], visible = events.document.visibilitychange[0];
  focus(); visible(); assert.equal(renders, 0);
  day = '2026-11-28'; route = '/today'; focus(); assert.equal(renders, 0);
  route = '/'; doc.visibilityState = 'hidden'; visible(); assert.equal(renders, 0);
  doc.visibilityState = 'visible'; blockers = [{ getClientRects: () => [1] }];
  focus(); assert.equal(renders, 0);
  blockers = []; visible(); focus(); assert.equal(renders, 1);
  day = '2026-11-29'; blockers = [{ getClientRects: () => [] }]; focus(); assert.equal(renders, 2);
  assert.match(app, /function renderHome\(\)\s*\{\s*_homeRenderedDate = todayStr\(\);/);
  assert.match(app, /installHomeDayRefresh\(\);\s*mount\(\);/);
});

test('A3/A4 실제 DOM: 합류 입력·버튼 복구와 홈의 입력/대화상자 보호 (Chrome N=3)', async () => {
  const view = readFileSync(new URL('./screens/v2-room-view.js', import.meta.url), 'utf8');
  const viewBody = between(view, 'function guestJoinView(', '\n}\n') + '\n}';
  const joinBody = between(join, 'function renderV2Join(', '\n}\n') + '\n}';
  const homeBody = between(app, 'let _homeRenderedDate', 'function mount()');
  const browser = await launchBrowser();
  try {
    const samples = [];
    for (let run = 0; run < 3; run++) {
      const page = await browser.newPage();
      await page.setContent('<main id="root"></main>');
      samples.push(await page.evaluate(async ({ viewBody, joinBody, homeBody }) => {
        const build = (body, name, deps) => new Function(...Object.keys(deps), body + `;return ${name};`)(...Object.values(deps));
        const line = (cls, text) => { const p = document.createElement('p'); p.className = cls; p.textContent = text; return p; };
        const root = document.querySelector('#root');
        const guestJoinView = build(viewBody, 'guestJoinView', {
          document, t: x => x, roomRoot: () => document.createElement('section'), roomChipEl: x => line('',x), line,
          BirthPicker: () => ({ el: document.createElement('div'), validate: () => 'ok' }),
          Mascot: () => document.createElement('svg'),
          NAME_MAX: 20, ROOM_SENDS_HOUR: false,
          digitsToISO: d => `${d.slice(0,4)}-${d.slice(4,6)}-${d.slice(6,8)}`,
        });
        let requests = 0, rejectRequest;
        build(joinBody, 'renderV2Join', {
          roomShapeOf: () => 'ok', peopleOfRoom: () => ({ me: { nickname: 'host' } }), t: x => x,
          guestJoinView, todayStr: () => '2026-11-27', buildBirthPickerLabels: () => ({}), guestCalendar: () => null,
          guestAgeNote: async () => null, pairBodyOf: () => ({ hour: null, cal: null }),
          joinRoom: () => { requests++; return new Promise((_, reject) => { rejectRequest = reject; }); },
          isRoomGone: () => false, isError: x => !!x?.error, joinErrorMessage: () => 'join.error.network',
          v2Slot: () => root,
        })(root, 'room-a', {});
        const birth = root.querySelector('#v2r-guest'), name = root.querySelector('#v2r-guest-name');
        birth.value = '1990.01.02'; name.value = 'kept';
        const go = root.querySelector('[data-role="enter"]'); go.click();
        await Promise.resolve(); const locked = go.disabled;
        rejectRequest(new Error('network_error: join'));
        await new Promise(r => setTimeout(r,0));
        const inputState = { birth: birth.value, name: name.value, unlocked: !go.disabled, sameForm: root.contains(birth) };
        go.click(); await Promise.resolve(); rejectRequest(new Error('network_error: join'));
        await new Promise(r => setTimeout(r,0));
        root.replaceChildren();
        let day = '2026-11-27', route = '/', renders = 0;
        const home = new Function('document','window','todayStr','hashPath','mount', homeBody + ';return {installHomeDayRefresh, mark:d=>{_homeRenderedDate=d;}};')(
          document,window,()=>day,()=>route,()=>{ renders++; home.mark(day); });
        home.mark(day); home.installHomeDayRefresh(); home.installHomeDayRefresh();
        const focus = () => window.dispatchEvent(new Event('focus'));
        focus(); day = '2026-11-28'; route = '/today'; focus(); const otherRoute = renders;
        route = '/';
        const blocked = [];
        for (const html of ['<input value="kept">','<textarea>kept</textarea>','<select><option>kept</option></select>',
          '<div contenteditable="true">kept</div>','<div class="feedback-sheet" role="dialog">sheet</div>', '<dialog open>dialog</dialog>']) {
          root.innerHTML = html; focus(); blocked.push(renders);
        }
        root.innerHTML = '<div hidden><input value="hidden"></div>';
        focus(); window.dispatchEvent(new Event('focus'));
        document.dispatchEvent(new Event('visibilitychange'));
        return { locked, inputState, requests, otherRoute, blocked, renders };
      }, { viewBody, joinBody, homeBody }));
      await page.close();
    }
    assert.deepEqual(samples[1], samples[0]); assert.deepEqual(samples[2], samples[0]);
    assert.deepEqual(samples[0], { locked: true, inputState: { birth: '1990.01.02', name: 'kept', unlocked: true, sameForm: true },
      requests: 2, otherRoute: 0, blocked: [0,0,0,0,0,0], renders: 1 });
  } finally { await browser.close(); }
});

test('A5b RC41 선택 중 다음 뒷면으로 포커스 · 읽기 전환은 카드 제목으로', async () => {
  const { installEnv, SAMPLES } = await import('../tools/measure/0278-walk.mjs');
  const { miniTodayDriver, enterTodayCards, walkTodayCards } = await import('../tools/_today-walk.mjs');
  const { renderV2TodaySteps } = await import('./screens/v2-today-steps.js');
  const { _resetMemory } = await import('./actionStore.js');
  const { initI18n } = await import('./i18nClient.js');
  installEnv(); _resetMemory(); await initI18n('ko');
  const sample = SAMPLES[0];
  const root = renderV2TodaySteps({birth: sample.birth, hour: sample.hour}, sample.when);
  await new Promise(resolve => setTimeout(resolve, 0));
  const driver = miniTodayDriver(root);
  await enterTodayCards(driver);
  await walkTodayCards(driver, { onPick: index => {
    if (index < 2) {
      assert.equal(document.activeElement.getAttribute('data-slot'), String(index + 1));
      assert.deepEqual(document.activeElement.focusOptions, {preventScroll:true});
    }
  }, onRead: index => {
    const active = document.activeElement;
    assert.ok(active.className.includes('rc41-read-title'));
    assert.equal(active.parentNode.getAttribute('data-index'), String(index));
    assert.deepEqual(active.focusOptions, {preventScroll:true});
  } });
});

test('A5 오늘 걸음: 클릭만 제목으로 focus, 복원 0, preventScroll·윤곽선 불변 (Chromium N=3)', async () => {
  const show = between(steps, '    const STEPS = [s1, s2, s3, s4];', '    /* ★걸음 사이 손 둘');
  const next = between(steps, '    const nextButton = (cls, to) => {', '    const to3 =');
  const first = between(steps, '    const next = document.createElement(\'button\');', '    s1.appendChild(next);') + 's1.appendChild(next);';
  const browser = await launchBrowser();
  try {
    const samples = [];
    for (let run = 0; run < 3; run++) {
      const page = await browser.newPage();
      await page.setContent('<style>:focus-visible{outline:2px solid blue}body{height:4000px}#root{margin-top:900px}</style><button id="prior">prior</button><main id="root"></main>');
      samples.push(await page.evaluate(({ show, next, first }) => {
        const root = document.querySelector('#root');
        const parts = [1,2,3,4].map(n => { const s = document.createElement('div'); s.innerHTML = `<p class="t-h2">step ${n}</p>`; root.append(s); return s; });
        const [s1,s2,s3,s4] = parts;
        const make = new Function('s1','s2','s3','s4','document','t','when','v2RevisitMark','setScene','entry','pager', show + next + first + ';return {showStep,nextButton};');
        const {showStep,nextButton} = make(s1,s2,s3,s4,document,x=>x,'2026-11-27',()=>{},()=>{},null,null);
        const prior = document.querySelector('#prior'); prior.focus(); window.scrollTo(0,500);
        showStep(1); const initial = document.activeElement === prior;
        showStep(4); const restored = document.activeElement === prior;
        showStep(1); const y = window.scrollY;
        s1.querySelector('button').click();
        const at2 = document.activeElement === s2.querySelector('.t-h2');
        const b3 = nextButton('test',3); b3.hidden = false; s2.append(b3); b3.click();
        const at3 = document.activeElement === s3.querySelector('.t-h2');
        const b = nextButton('test',4); b.hidden = false; s3.append(b); b.click();
        return { initial, restored, at2, at3, at4: document.activeElement === s4.querySelector('.t-h2'),
          y, after: window.scrollY, outline: getComputedStyle(document.activeElement).outlineStyle };
      }, { show, next, first }));
      await page.close();
    }
    assert.deepEqual(samples[1], samples[0]); assert.deepEqual(samples[2], samples[0]);
    assert.deepEqual(samples[0], { initial: true, restored: true, at2: true, at3: true, at4: true, y: 500, after: 500, outline: 'none' });
  } finally { await browser.close(); }
});
