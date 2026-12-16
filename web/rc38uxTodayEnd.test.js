import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
import { miniTodayDriver, enterTodayCards, walkTodayCards } from '../tools/_today-walk.mjs';
import { afterTodayCopy } from '../tools/measure/0451-today-copy-expectations.mjs';
/**
 * RC38-UX 잠금 — UX 검수 C 묶음 C-7 · C-12 · 글자 표(판정 `0442` §2 · §3 · `0443` · 브리프 `_workspace/design/RC38-UX/brief.md`).
 *
 *   T1 글자 표 여섯 줄 + 새 키 셋(ko 원문 · vi 는 키가 있고 새 키는 [VI-TODO]) — 컴프 `incoming/RC38-UX-copy.dc.html`.
 *   T2 팩 `step.position-cardName.3` = 「앞으로」 · 08장 59행 괄호도 「앞으로」.
 *   T3 25a — 걸음 ④ 머리 카드 0 · 공유하기 아래 맺음 한 줄(v2steps.doneLine) + 「홈으로」 글자 링크(#/) · 다시 열기(23a)에서도 회수 카드 → 공유 → 맺음 → 홈으로.
 *   T4 25c — 뽑은 뒤 자리 셋 세로(한 줄 = 자리 · 카드 이름 · 정/역 칩, 그 아래 해석) · 뽑기 전 뒷면 셋은 그대로.
 *   T5 25b — 홈 「오늘」(bored) 타일만 표시 + 「오늘 봤어요」 · 꺼짐이면 바이트 동일 · 조건 = 그날 장면 진행값 step 4(새 저장 0).
 *
 * ★잠금은 구현을 베끼지 않는다 — 글자는 컴프 원문(브리프 표)을 여기 적고, 차례는 DOM 을 걸어서 센다.
 * ⚠️★이 잠금이 **안 보는 것**: 진짜 브라우저의 모양(줄바꿈 · 타일 넷 같은 높이 · 44px 누르는 자리 · 색) ·
 *   app.js 홈 배선의 실행(소스에서 `todayDone` 이 readAction 진행값에서 오는지만 본다) · vi 번역 품질 · 360/390 첫 화면 접힘.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const KO = JSON.parse(read('i18n/ko.json'));
const VI = beforeViFill('i18n/vi.json', JSON.parse(read('i18n/vi.json')));
const dig = (o, path) => path.split('.').reduce((a, k) => (a && Object.prototype.hasOwnProperty.call(a, k) ? a[k] : undefined), o);

/* ── 최소 DOM(`web/v2Revisit.test.js` 와 같은 꼴) ── */
class El {
  constructor(tag) {
    this.tag = tag; this.children = []; this.attrs = {}; this._text = ''; this._listeners = {};
    this.className = ''; this.hidden = false; this.type = '';
    this.style = {};
  }
  set textContent(v) { this._text = v == null ? '' : String(v); this.children = []; }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  querySelector(selector) {
    if (selector !== '.t-h2') throw new Error(`unsupported selector: ${selector}`);
    for (const child of this.children) {
      const hit = child.find(n => n.className.split(' ').includes('t-h2'));
      if (hit) return hit;
    }
    return null;
  }
  focus(options) { document.activeElement = this; this.focusOptions = options; }
  addEventListener(type, fn) { (this._listeners[type] ||= []).push(fn); }
  appendChild(n) { this.children.push(n); n.parent = this; n.parentNode = this; return n; }
  append(...n) { for (const c of n) this.appendChild(typeof c === 'string' ? Object.assign(new El('#text'), { _text: c }) : c); }
  removeChild(n) { const i = this.children.indexOf(n); assert.ok(i >= 0); this.children.splice(i, 1); n.parent = n.parentNode = null; return n; }
  replaceChildren(...n) { this.children = []; this.append(...n); }
  replaceWith(n) { const p = this.parent; if (!p) return; const i = p.children.indexOf(this); p.children[i] = n; n.parent = p; }
  click() { for (const fn of this._listeners.click || []) fn({ type: 'click' }); }
  find(pred) {
    if (pred(this)) return this;
    for (const c of this.children) { const hit = c.find ? c.find(pred) : null; if (hit) return hit; }
    return null;
  }
  all(pred, acc = []) {
    if (pred(this)) acc.push(this);
    for (const c of this.children) if (c.all) c.all(pred, acc);
    return acc;
  }
}
globalThis.document = { createElement: (tag) => new El(tag), createTextNode: (s) => Object.assign(new El('#text'), { _text: String(s) }) };
globalThis.fetch = async (url) => {
  const p = fileURLToPath(url);
  if (!existsSync(p)) return { ok: false, status: 404, json: async () => null };
  const text = readFileSync(p, 'utf8');
  return { ok: true, status: 200, json: async () => JSON.parse(text) };
};
delete globalThis.localStorage;

const { initI18n, t } = await import('./i18nClient.js');
await initI18n('ko');
const { _setFlagsForTest, _resetFlags } = await import('./flags.js');
const { clearRitual } = await import('./ritualStore.js');
const { renderV2TodaySteps } = await import('./screens/v2-today-steps.js');
const { REVISIT_FLAG } = await import('./screens/v2-revisit-card.js');
const { V2_SHARE_FLAG } = await import('./screens/v2-share-button.js');
const { readAction } = await import('./actionStore.js');
const { getSoloUser, setSelfBirthHour } = await import('./identity.js');
const { homeHtml } = await import('./screens/home.js');

const has = (n, cls) => typeof n.className === 'string' && n.className.split(' ').includes(cls);
const ROLE = (n, role) => typeof n.getAttribute === 'function' && n.getAttribute('data-role') === role;
const PERSON = Object.freeze({ birth: '1990-05-17', hour: 10 });

/* ══ T1 · T2 글자 ══ */

const COPY = [
  ['step.position-cardName.3', null, '앞으로'],
  ['birth.nickname', 'ko', '부르는 이름'],
  ['party.roomNickname', 'ko', '이 방에서 부르는 이름'],
  ['saju.hourUnknown', 'ko', '몰라요'],
  ['v2steps.reportInput.unknown', 'ko', '몰라요'],
  ['dailyPeople.nudgeOne', 'ko', '한 명 더 저장하면 매일 궁합 순위가 열려요 · 생일을 넣은 사람만 순위에 들어가요'],
];
const NEW_KEYS = [
  ['v2steps.doneLine', '오늘은 여기까지예요'],
  ['home.todayDone', '오늘 봤어요'],
  ['personDetail.sparkBasis', '저장하기 전 날도 생일로 계산했어요'],
];

test('T1 ★글자 표 여섯 줄(i18n 다섯 + 팩 하나) + 새 키 셋 — ko 원문 · vi 키 패리티 · 새 키 vi = [VI-TODO]', () => {
  let n = 0;
  for (const [key, where, want] of COPY) {
    if (where !== 'ko') continue;
    assert.equal(dig(KO, key), afterTodayCopy(key, want), `ko ${key}`);
    assert.equal(typeof dig(VI, key), 'string', `vi ${key} 키가 없다`);
    n += 1;
  }
  for (const [key, want] of NEW_KEYS) {
    assert.equal(dig(KO, key), afterTodayCopy(key, want), `ko ${key}`);
    const v = dig(VI, key);
    assert.equal(typeof v, 'string', `vi ${key} 키가 없다`);
    assert.ok(v.startsWith('[VI-TODO]'), `vi ${key} 에 [VI-TODO] 표지가 없다 — '${v}'`);
    n += 1;
  }
  assert.equal(n, 8, '글자 표 i18n 다섯 + 새 키 셋 = 8');
  assert.equal(dig(KO, 'common.goHome'), '홈으로', '「홈으로」 는 있던 키(common.goHome)');
});

test('T2 ★팩 자리 이름 셋째 = 「앞으로」 · 08장 59행 괄호도 같은 글자', () => {
  const pack = JSON.parse(read('content/ko/_v2/step.json'));
  assert.equal(pack['step.position-cardName.3'], COPY[0][2]);
  const line59 = read('.Lumi_doc/spec-v2/08-tarot-situation-model.md').split('\n')[58];
  assert.ok(line59.includes('탑도 「앞으로」 자리에선 정리다'), `08장 59행 — ${line59}`);
  assert.ok(!line59.includes('「다음」 자리'), '08장 59행에 옛 「다음」 자리가 남았다');
});

/* ══ T3 · T4 오늘 면 ══ */

function freshStart(flags) {
  clearRitual(); _resetFlags(); _setFlagsForTest(flags);
  getSoloUser(PERSON.birth); setSelfBirthHour(PERSON.hour);
}
async function mount(when) {
  const root = renderV2TodaySteps({ ...PERSON }, when);
  await new Promise((r) => setTimeout(r, 0));
  return root;
}
async function walkToFour(root) {
  const driver = miniTodayDriver(root);
  await enterTodayCards(driver);
  await walkTodayCards(driver);
  await driver.click('v2-step__to4');
}
const stepEl = (root, n) => root.find((x) => has(x, `v2-step--${n}`));
/** ④ 의 끝 차례 — 작은 카드 셋 뒤 형제들의 이름. */
function tailOf(s4) {
  const kids = s4.children;
  const i = kids.findIndex((k) => has(k, 'v2-step__mini-deck'));
  assert.ok(i >= 0, '④ 에 작은 카드 셋이 없다');
  /* 회수 카드는 바깥 틀(`revisit-slot`) 째로 선다 — 이름을 「revisit」 하나로 접는다. */
  return kids.slice(i + 1).map((k) => (k.getAttribute('data-role') || k.className).replace(/^revisit-slot$/, 'revisit'));
}

test('T3 ★25a 걸음 ④ — 머리 카드 0 · 공유 → 맺음 한 줄 → 홈으로(#/) · 다시 열기(회수 카드)에서도 같은 끝', async () => {
  freshStart({ [V2_SHARE_FLAG]: true, [REVISIT_FLAG]: true });
  const when = '2026-11-02';
  const first = await mount(when);
  await walkToFour(first);
  const s4 = stepEl(first, 4);
  assert.ok(s4 && !s4.hidden, '④ 에 못 닿았다');
  assert.equal(s4.all((n) => has(n, 'v2-step__head')).length, 0, '★④ 에 머리 카드가 남았다');
  assert.equal(s4.all((n) => has(n, 'v2-step__count')).length, 0, '★④ 에 「걸음 4 / 4」 가 남았다');
  /* 12/15 ㊽ 1번 — 맺음 한 줄과 홈으로 사이에 「내일 예고」 한 줄(한국어). */
  assert.deepEqual(tailOf(s4), ['t-caption', 't-body rc41-do-today', 'rc41-why', 'share', 'doneLine', 'tomorrow', 'goHome'], '★공유 아래 차례');
  assert.ok(s4.find((n) => ROLE(n, 'tomorrow')).all((n) => has(n, 'tomorrow-note__text'))[0].textContent.startsWith('내일 '), '내일 예고 글자');
  const done = s4.find((n) => ROLE(n, 'doneLine'));
  assert.equal(done.textContent, t('v2steps.doneLine'));
  assert.ok(has(done, 't-body'), '맺음 한 줄 = t-body');
  const home = s4.find((n) => ROLE(n, 'goHome'));
  assert.equal(home.tag, 'a', '홈으로 = 글자 링크(버튼 아님)');
  assert.equal(home.getAttribute('href'), '#/');
  assert.equal(home.textContent, t('common.goHome'));

  /* 다시 열기 — 회수 카드가 선 날: 회수 → 공유 → 맺음 → 홈으로 */
  const again = await mount(when);
  const s4b = stepEl(again, 4);
  assert.deepEqual(tailOf(s4b), ['t-caption', 't-body rc41-do-today', 'rc41-why', 'revisit', 'share', 'doneLine', 'tomorrow', 'goHome'], '★다시 열기 차례');

  /* 공유 꺼짐 — 맺음 · 홈으로는 작은 카드 셋 바로 뒤에 그대로 선다 */
  freshStart({ [V2_SHARE_FLAG]: false, [REVISIT_FLAG]: false });
  const off = await mount('2026-11-03');
  await walkToFour(off);
  assert.deepEqual(tailOf(stepEl(off, 4)), ['t-caption', 't-body rc41-do-today', 'rc41-why', 'doneLine', 'tomorrow', 'goHome'], '공유 꺼짐 차례');
});

test('T4 RC41 — 일곱 뒷면에서 셋 선택 · 자리별 한 장씩 그림·이름·정역·해석', async () => {
  freshStart({ [V2_SHARE_FLAG]: false, [REVISIT_FLAG]: false });
  const root = await mount('2026-11-04');
  const driver = miniTodayDriver(root);
  await enterTodayCards(driver);
  const s3 = stepEl(root, 3);
  assert.equal(s3.all(n => has(n, 'rc41-pick')).length, 7);
  assert.equal(s3.all(n => has(n, 'rc41-card-image')).length, 0);
  const positions = [];
  await walkTodayCards(driver, { onRead: () => {
    const reader = s3.find(n => has(n, 'rc41-reader'));
    assert.equal(s3.all(n => has(n, 'rc41-reader')).length, 1);
    assert.equal(reader.all(n => has(n, 'rc41-card-image')).length, 1);
    for (const cls of ['rc41-name', 'rc41-picture', 'rc41-ordinary', 'v2-step__mean'])
      assert.ok(reader.find(n => has(n, cls)).textContent.length > 0, cls);
    const name = reader.find(n => has(n, 'rc41-name')).textContent;
    assert.ok(name.endsWith(KO.v2steps.rc41.upright) || name.endsWith(KO.v2steps.rc41.reversed));
    positions.push(reader.find(n => has(n, 'rc41-read-title')).textContent);
  } });
  assert.deepEqual(positions, Object.values(KO.v2steps.rc41.position));
  assert.equal(s3.all(n => has(n, 'rc41-pick')).length, 0);
});

/* ══ T5 홈 ══ */

const TILES = ['bored', 'bond', 'date', 'work'];
const tileChunks = (html) => html.split('data-act="category"').slice(1);

test('T5 ★25b 홈 「오늘」 타일 — 꺼짐 바이트 동일 · 켬이면 bored 하나만 표시 + 「오늘 봤어요」 · 줄바꿈 막지 않음', () => {
  const base = { warm: false, greeting: 'g', categoryTiles: TILES, dailyPeople: null, recentMeetup: null };
  const plain = homeHtml(base);
  assert.equal(homeHtml({ ...base, todayDone: false }), plain, '★꺼짐 = 바이트 동일');
  assert.ok(!plain.includes('todayDone'), '꺼짐에 표시가 있다');
  const on = homeHtml({ ...base, todayDone: true });
  const a = tileChunks(plain);
  const b = tileChunks(on);
  assert.equal(b.length, 4);
  for (let i = 1; i < 4; i += 1) assert.equal(b[i], a[i], `★${TILES[i]} 타일이 바뀌었다`);
  const bored = b[0];
  assert.ok(bored.includes(`data-role="todayDone"`) && bored.includes(t('home.todayDone')), '「오늘 봤어요」');
  assert.ok(bored.includes('data-role="done-mark"') && bored.includes('aria-hidden="true"'), '표시(읽어 주기 숨김)');
  assert.ok(bored.includes('var(--palette-sage)') && bored.includes('var(--palette-sage-tint)'), '표시 색 = sage 짝');
  const cap = bored.slice(bored.indexOf('data-role="todayDone"') - 200, bored.indexOf('data-role="todayDone"') + 200);
  assert.ok(!/nowrap|ellipsis/.test(cap), '★「오늘 봤어요」 는 줄바꿈 허용 · 말줄임 금지');
  assert.ok(!/#[0-9a-fA-F]{3,6}\b/.test(bored.slice(0, bored.indexOf('<span style="position:relative;width:44px'))), '인라인 hex 0(표시 · 글자)');
});

test('T5b ★조건 = 그날 장면 진행값 step 4(새 저장 0) — 걸어서 ④ 에 닿으면 기본 도장으로 읽힌다 · app.js 가 그 값으로 홈 ctx 를 채운다', async () => {
  freshStart({ [V2_SHARE_FLAG]: false, [REVISIT_FLAG]: false });
  const when = '2026-11-05';
  assert.notEqual(Number((readAction('today', when).progress || {}).step), 4, '걷기 전');
  const root = await mount(when);
  await walkToFour(root);
  assert.equal(Number((readAction('today', when).progress || {}).step), 4, '★기본 도장(selfStamp)으로 ④ 진행값이 읽혀야 홈이 같은 값을 본다');
  const app = read('web/app.js');
  const m = app.match(/todayDone:\s*([^\n]+)/);
  assert.ok(m, 'app.js 홈 ctx 에 todayDone 이 없다');
  const src = app.slice(app.indexOf('function homeTodayDone'), app.indexOf('function homeTodayDone') + 600);
  assert.ok(src.includes("readAction('today'") && /step\)?\s*===\s*4/.test(src), `★todayDone 조건이 진행값 step 4 가 아니다 — ${src.slice(0, 200)}`);
  assert.ok(!/setItem|lumi:[a-z]/.test(src), '★새 저장 0');
});
