/** QA3 #3/#9: 실제 함수 본문을 DOM 대역에서 실행한다(서버/브라우저 0).
 * 안 보는 것: 브라우저 activeElement 자동 해제, 계산 CSS, 낭독기, 실제 엔진 결과.
 * 라우터/마운트/복귀 리스너는 실제 코드, 화면 의존성만 대역이다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { todayShell } from './todayShell.js';
import { focusStepHeading } from './screens/v2-skeleton-bits.js';

const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
const couple = readFileSync(new URL('./screens/v2-couple-steps.js', import.meta.url), 'utf8');
function between(source, start, end) {
  const a = source.indexOf(start), b = source.indexOf(end, a + start.length);
  assert.ok(a >= 0 && b > a, `구간 없음: ${start}`);
  assert.equal(source.indexOf(start, a + start.length), -1, `중복 시작: ${start}`);
  return source.slice(a, b);
}
const fn = (source, name) => between(source, `function ${name}(`, '\n}\n') + '\n}';
const compile = (source, name, deps) => new Function(...Object.keys(deps), `${fn(source, name)}; return ${name};`)(...Object.values(deps));

test('추출기는 앵커 부재·중복·종료 부재를 거부한다', () => {
  assert.throws(() => fn('', 'x'));
  assert.throws(() => fn('function x() {\n}\nfunction x() {\n}\n', 'x'));
  assert.throws(() => fn('function x() {', 'x'));
});

function dayHarness() {
  const events = { document: {}, window: {} }, location = { hash: '#/' };
  let day = '2026-12-03', birth = '1990-05-17', blockers = [], renders = 0;
  const root = { replaceChildren(node) { this.node = node; renders++; } };
  const document = { visibilityState: 'visible', getElementById: () => root,
    querySelectorAll(selector) {
      assert.equal(selector, 'input, textarea, select, [contenteditable="true"], [role="dialog"], dialog[open]');
      return blockers;
    }, addEventListener: (name, cb) => (events.document[name] ||= []).push(cb) };
  const window = { addEventListener: (name, cb) => (events.window[name] ||= []).push(cb) };
  const deps = { document, window, location, todayStr: () => day,
    hashPath: () => location.hash.slice(1).split('?')[0] || '/', getSelfBirth: () => birth,
    getSelfBirthHour: () => null, getSelfBirthCal: () => null, v2PersonOf: p => p,
    bleedV2Face: x => x, renderV2TodaySteps: (_p, date) => ({ date, step: 1 }),
    renderBirthGate: () => ({ gate: true }), renderToday: () => ({ v1: true }),
    renderSettings: () => ({ settings: true }), parseQuery: q => Object.fromEntries(new URLSearchParams(q)),
    todayShell, situationEmphasis: () => null, birthlessTalk: () => false, getAnonId: () => 'anon',
    clearToasts() {}, runCleanup() {}, flushDropOff() {}, updateTabBar() {}, nextOrigin() {}, syncMeetCalendarRoute() {},
    takeMeetCalendarResult: () => null, v2CoupleQueryOf: () => ({ face: null, p: null }), listPeople: () => [],
    renderV2CoupleSteps: (_p, date) => ({ date, step: 1 }), partnerFromSaved: () => null,
    selfBirthCalendar: () => null, buildBirthPickerLabels: () => ({}) };
  const source = `${between(app, 'let _homeRenderedDate', 'function mount()')}
    let _onboardingAfterDelete = false, _originTab, _prevTabPath, _situation, _todayEmphasis, _resultOpen;
    function renderHome() { _homeRenderedDate = todayStr(); return { home: true }; }
    ${fn(app, 'renderV2TodayStepsRoute')}
    ${fn(app, 'renderV2CoupleStepsRoute')}
    ${fn(app, 'resolve')}
    ${fn(app, 'mount')}
    return { mount, installHomeDayRefresh };`;
  const api = new Function(...Object.keys(deps), source)(...Object.values(deps));
  api.installHomeDayRefresh(); api.installHomeDayRefresh();
  assert.equal(events.window.focus.length, 1); assert.equal(events.document.visibilitychange.length, 1);
  return { root, document, location, go(hash) { location.hash = hash; api.mount(); },
    set day(v) { day = v; }, set birth(v) { birth = v; }, set blockers(v) { blockers = v; },
    get renders() { return renders; }, focus: events.window.focus[0], visible: events.document.visibilitychange[0] };
}

for (const hash of ['#/today', '#/today?s=bored', '#/today?r=1', '#/v2/today', '#/v2/today?s=work', '#/today/extra', '#/v2/today/extra']) {
  test(`날짜 복귀 ${hash}: 같은 날 걸음 보존 · 익일 1회 · 두 이벤트 중복 0`, () => {
    const h = dayHarness(); h.go(hash); h.root.node.step = 3;
    h.focus(); h.visible(); assert.equal(h.renders, 1); assert.equal(h.root.node.step, 3);
    h.day = '2026-12-04'; h.visible(); h.focus();
    assert.equal(h.renders, 2); assert.equal(h.root.node.date, '2026-12-04');
    h.day = '2026-12-05'; h.focus(); h.visible(); assert.equal(h.renders, 3);
  });
}

// Source: yeona-plan-integrated.html section 5, a result uses today's date.
for (const hash of ['#/v2/couple', '#/v2/couple?face=friend']) {
  test(`날짜 복귀 ${hash}: 궁합 결과도 다음 날에는 그날로 다시 그린다`, () => {
    const h = dayHarness(); h.go(hash); h.root.node.step = 3;
    h.focus(); assert.equal(h.renders, 1);
    h.day = '2026-12-04'; h.visible(); h.focus();
    assert.equal(h.renders, 2); assert.equal(h.root.node.date, '2026-12-04');
  });
}

test('홈의 전날 표식이 오늘 신규 진입·다른 화면·쿼리 변경을 재마운트하지 않는다', () => {
  const h = dayHarness(); h.go('#/'); h.day = '2026-12-04'; h.go('#/today');
  h.root.node.step = 2; h.focus(); assert.equal(h.renders, 2); assert.equal(h.root.node.step, 2);
  h.go('#/settings'); h.day = '2026-12-05'; h.focus(); assert.equal(h.renders, 3);
  h.go('#/today?s=work'); h.focus(); assert.equal(h.renders, 4); assert.equal(h.root.node.v1, true);
  h.go('#/today'); h.day = '2026-12-06'; h.location.hash = '#/today?s=work';
  h.focus(); assert.equal(h.renders, 5, 'hashchange 처리 전 다른 쿼리를 재마운트하지 않는다');
  h.go('#/'); h.focus(); assert.equal(h.renders, 6);
  h.day = '2026-12-07'; h.focus(); h.visible(); assert.equal(h.renders, 7);
});

test('숨김 문서·입력·대화상자는 보류, 숨긴 입력은 허용, 생일 없는 문은 갱신 대상 아님', () => {
  const h = dayHarness(); h.go('#/today'); h.day = '2026-12-04';
  h.document.visibilityState = 'hidden'; h.visible(); assert.equal(h.renders, 1);
  h.document.visibilityState = 'visible'; h.blockers = [{ getClientRects: () => [1] }];
  h.focus(); assert.equal(h.renders, 1);
  h.blockers = [{ getClientRects: () => [] }]; h.focus(); assert.equal(h.renders, 2);
  h.birth = null; h.go('#/v2/today'); h.day = '2026-12-05'; h.focus(); assert.equal(h.renders, 3);
  h.go('#/today'); h.focus(); assert.equal(h.renders, 4); assert.equal(h.root.node.v1, true);
});

class Node {
  constructor(tag = 'div') { this.tag = tag; this.children = []; this.attrs = {}; this.events = {}; this.style = {}; this.dataset = {}; this.hidden = false; }
  appendChild(n) { this.children.push(n); n.parent = this; return n; }
  append(...ns) { ns.forEach(n => this.appendChild(n)); }
  replaceChildren(...ns) { this.children = []; this.append(...ns); }
  get firstElementChild() { return this.children[0]; }
  before(n) { this.parent.appendChild(n); }
  setAttribute(k, v) { this.attrs[k] = v; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  hasAttribute(k) { return k in this.attrs; }
  addEventListener(k, cb) { this.events[k] = cb; }
  focus(options) { Node.active = this; this.focusOptions = options; }
  querySelector(s) {
    const match = n => s === 'button.btn--ghost' ? n.tag === 'button' : (n.className || '').split(' ').includes(s.slice(1));
    const all = n => n.children.flatMap(c => [c, ...all(c)]);
    return all(this).find(match) || null;
  }
}
const el = (tag, cls, text) => Object.assign(new Node(tag), { className: cls, textContent: text });

test('궁합 세 번의 다음은 새 걸음 질문으로 착지하며 기존 오늘 면 outline 처리와 같다', () => {
  const host = new Node(), steps = [];
  const render = compile(couple, 'renderSteps', { document: { createElement: tag => new Node(tag) },
    STEP_ATTR: 'data-step', REVEAL_ATTR: 'data-reveal', STEP_LABEL_KEY: {},
    line: (cls, text) => el('p', cls, text), t: key => key, focusStepHeading, flag: () => false });
  render(host, [1, 2, 3, 4].map(n => ({ n, step: 'fixture', q: `q${n}`, body: 'body' })), {}, (n) => steps.push(n));
  for (let i = 0; i < 3; i++) {
    const next = host.children[i].querySelector('.v2-step__next'); next.focus(); next.events.click();
    const q = host.children[i + 1].querySelector('.v2-step__q');
    assert.equal(Node.active, q); assert.equal(q.getAttribute('tabindex'), '-1');
    assert.equal(q.style.outline, 'none'); assert.equal(q.focusOptions.preventScroll, true);
    assert.equal(host.children[i].hidden, true); assert.equal(host.children[i + 1].hidden, false);
  }
  assert.deepEqual(steps, [1, 2, 3, 4]);
});

for (const key of ['birth', 'name', 'hour', 'gender']) {
  test(`설정 ${key} 취소 → 원래 행으로 복귀 · snapshot 보존`, () => {
    const row = new Node('button'), slot = new Node(); slot.hidden = true;
    const snapshot = { value: 'original' }, received = [];
    const moduleEl = { querySelector: s => s === `[data-row="${key}"]` ? row : slot };
    const tap = compile(app, 'onSettingsRowTap', { el, t: key => key, settingsRowRefresh() {},
      settingsBuildEditor(_key, _module, saved) {
        received.push(saved); const editor = new Node(); editor.settingsSnapshot = saved || snapshot;
        editor.appendChild(el('button', 'btn btn--ghost')); return editor;
      } });
    tap(moduleEl, key); const cancel = slot.firstElementChild.querySelector('.tap');
    cancel.focus(); cancel.events.click();
    assert.equal(Node.active, row); assert.equal(row.focusOptions.preventScroll, true);
    assert.equal(slot.hidden, true); assert.equal(row.getAttribute('aria-expanded'), 'false');
    assert.equal(received[1], snapshot);
  });
}
