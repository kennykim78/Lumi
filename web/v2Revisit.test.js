import { beforeW4Copy, afterW4Copy } from '../tools/measure/0451-w4-copy.mjs';
import { afterW8Copy } from '../tools/measure/0451-w8-copy.mjs';
/**
 * v2 오늘 면 「다시 열기」 — 회수 · 회고 잠금. 판정 `0428 §5` R5 · 장 09 §2-g · 10장 §3 · 컴프 `RC33-W` 23a · 23b · 23c.
 *
 *   ★R5-23a(이 파일의 A 절) — 회수(묻기 · 답한 뒤): 「그날 ④ 를 마친 면을 **다시 열었을 때**」 ④ 아래 한 장 · 하루 한 번 ·
 *     무응답이면 다음 날 한 번 더 · 그다음 사라짐 · 답 = ○ △ × 한 탭 · 답한 뒤 「기억해 둘게요」 접힘.
 *   ★R5-23b · 23c 는 이 파일의 B · C 절(같은 파일 · 다른 커밋)이다.
 *
 * ★잠금은 구현을 베끼지 않는다 — `oracle()` 은 판 논리(순서 · 창 · 조건)를 장의 문장으로 다시 적고 칸은 일 번호로 센다. ⚠️날 번호 식(Date.UTC/86400000)은 구현 `revisit.js` dayNo() 와 같다 — 그 식은 독립이 아니다.
 * ⚠️★이 잠금이 **안 보는 것**: 진짜 브라우저의 모양(옷 · 손잡이 44px · 접힘 그림) · 시계(이 파일은 시각을 읽지 않는다 — 소스 검사 R4 가 읽는 코드 0 만 본다) ·
 *   서버(이 면은 서버를 안 부른다 — fetch 가짜가 api 호출 0 만 본다) · 방(두 사람 방 · 보드)과 옛 `#/ritual` 갈래(이 면에 안 붙인다 — todayShell 이 가른다).
 */
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

import { stripStrings, stripComments } from '../tools/strip-strings.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');

/* ── 최소 DOM(`web/v2TodayPromise.test.js` · `tools/measure/0278-walk.mjs` 와 같은 꼴 · 클릭 = 진짜 핸들러) ───────── */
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
  removeChild(n) { const i = this.children.indexOf(n); if (i < 0) throw new Error('not a child'); this.children.splice(i, 1); n.parent = null; n.parentNode = null; return n; }
  append(...n) { for (const c of n) this.appendChild(typeof c === 'string' ? Object.assign(new El('#text'), { _text: c }) : c); }
  replaceChildren(...n) { this.children = []; this.append(...n); }
  replaceWith(n) { const p = this.parent; if (!p) return; const i = p.children.indexOf(this); p.children[i] = n; n.parent = p; }
  click() {
    const fns = this._listeners.click || [];
    if (!fns.length) return false;
    for (const fn of fns) fn({ type: 'click' });
    return true;
  }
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
const fetched = [];
globalThis.fetch = async (url, ...rest) => {
  fetched.push({ url: String(url), rest });
  const p = fileURLToPath(url);
  if (!existsSync(p)) return { ok: false, status: 404, json: async () => null };
  const text = readFileSync(p, 'utf8');
  return { ok: true, status: 200, json: async () => JSON.parse(text) };
};
delete globalThis.localStorage;

const { initI18n, t } = await import('./i18nClient.js');
await initI18n('ko');
const { _setFlagsForTest, _resetFlags, parseFeatures } = await import('./flags.js');
const { clearRitual, listJournal } = await import('./ritualStore.js');
const { renderV2TodaySteps } = await import('./screens/v2-today-steps.js');
const rv = await import('./revisit.js');
const rs = await import('./revisitStore.js');
const { REVISIT_FLAG } = await import('./screens/v2-revisit-card.js');

const has = (n, cls) => typeof n.className === 'string' && n.className.split(' ').includes(cls);
const textsOf = (root) => root.all((n) => Boolean(n._text)).map((n) => n._text);
// ★키 색인(`attrs[...]`)이 아니라 이 파일 El 의 getAttribute(없으면 null — 조용한 undefined 가 아니라 명시 값)로 읽는다(silent-read S6 · 2026-11-13 · `strictKeys` 껍데기는 「없는 속성」이 정상인 이 읽기에 안 맞아 getAttribute 로 갈음).
const ROLE = (n, role) => typeof n.getAttribute === 'function' && n.getAttribute('data-role') === role;

/** 일 번호 — UTC 자정 / 86400000. ⛔`dateUtil.shiftDate`(문자열 산술)를 안 쓴다 = 판 논리(순서 · 창 · 조건)를 장의 문장으로 다시 적는다. 날 번호 식 자체는 구현 revisit.js dayNo() 와 같다(Date.UTC/86400000) — 이 점은 독립이 아니다. */
const dn = (s) => Math.round(Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10))) / 86400000);
/** 일 번호 → 'YYYY-MM-DD' (Date 의 UTC 필드). */
const ds = (n) => { const d = new Date(n * 86400000); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`; };

const BASE = dn('2026-11-01');
const D = (k) => ds(BASE + k);     // 상대 날 — D(0) = 2026-11-01

/** 장의 문장으로 다시 계산한 회수 판 — 23a 범위(주간 · 30일은 B · C 절). */
function oracleA(entries, today) {
  const T = dn(today);
  const rev = entries.filter((e) => e.kind === 'revisit');
  const doneToday = rev.find((e) => e.answer && dn(e.answeredOn) === T);
  if (doneToday) return { state: 'done' };
  const cand = rev
    .filter((e) => !e.answer && (T - dn(e.date) === 0 || T - dn(e.date) === 1))
    .sort((a, b) => dn(a.date) - dn(b.date));
  return cand.length ? { state: 'ask', date: cand[0].date, text: cand[0].text } : { state: 'none' };
}
const pending = (k, text = `문장${k}`) => ({ date: D(k), kind: 'revisit', text, at: D(k) });
const answered = (k, on, answer = 'o', text = `문장${k}`) => ({ date: D(k), kind: 'revisit', text, at: D(k), answer, answeredOn: D(on) });

/* ══════════════ A. R5-23a — 회수 ══════════════ */

test('A1 ★회수 판 — 정해진 표(장 §2-g 표 첫 행): 그날 · 다음 날 한 번 · 그다음 사라짐', () => {
  const cases = [
    ['기록 0 → 없다', [], D(0), { state: 'none' }],
    ['그날 다시 열기(답 0) → 묻는다', [pending(0)], D(0), { state: 'ask', date: D(0), text: '문장0' }],
    ['다음 날 한 번 더', [pending(0)], D(1), { state: 'ask', date: D(0), text: '문장0' }],
    ['이틀 뒤 → 사라진다', [pending(0)], D(2), { state: 'none' }],
    ['하루 전(미래 문장)은 안 묻는다', [pending(1)], D(0), { state: 'none' }],
    ['오늘 답했다 → 접힘', [answered(0, 0)], D(0), { state: 'done' }],
    ['어제 답했다 → 오늘은 없다', [answered(0, 0)], D(1), { state: 'none' }],
    ['답한 문장은 다음 날 다시 안 묻는다', [answered(0, 0), pending(1)], D(1), { state: 'ask', date: D(1), text: '문장1' }],
    ['둘이 열려 있으면 오래된 것 하나(하루에 하나)', [pending(0), pending(1)], D(1), { state: 'ask', date: D(0), text: '문장0' }],
    ['월 경계(11-30 → 12-01)도 하루', [{ date: '2026-11-30', kind: 'revisit', text: 'x', at: '2026-11-30' }], '2026-12-01', { state: 'ask', date: '2026-11-30', text: 'x' }],
    ['윤일(2028-02-28 → 03-01 은 이틀)', [{ date: '2028-02-28', kind: 'revisit', text: 'x', at: '2028-02-28' }], '2028-03-01', { state: 'none' }],
    ['윤일(2028-02-29 → 03-01 은 하루)', [{ date: '2028-02-29', kind: 'revisit', text: 'x', at: '2028-02-29' }], '2028-03-01', { state: 'ask', date: '2028-02-29', text: 'x' }],
    ['다른 kind 는 안 본다', [{ date: D(0), kind: 'reflection', text: 'x', at: D(0) }], D(0), { state: 'none' }],
  ];
  for (const [name, entries, today, want] of cases) {
    const got = rv.decide(entries, today);
    assert.equal(got.state, want.state, `${name}: state`);
    if (want.date) { assert.equal(got.date, want.date, `${name}: date`); assert.equal(got.text, want.text, `${name}: text`); }
  }
});

test('A2 ★회수 판 — 무작위 400 경우를 oracle(일 번호 재계산)과 대조(결정론 LCG)', () => {
  let seed = 20261113;
  const rnd = (n) => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed % n; };
  const states = new Set();
  for (let i = 0; i < 400; i += 1) {
    const entries = [];
    for (let k = 0; k < rnd(7); k += 1) {
      const day = rnd(6);
      if (entries.some((e) => e.date === D(day))) continue;      // 한 날 한 문장
      entries.push(rnd(3) === 0 ? answered(day, day + rnd(3)) : pending(day));
    }
    const today = D(rnd(8));
    const want = oracleB(entries, today);   // 23b 이후엔 주간이 회수 자리를 갈음하는 날이 있다 — oracleB 는 oracleA 의 상위(주간 아닌 날은 oracleA 와 같다)
    const got = rv.decide(entries, today);
    states.add(got.state);
    assert.equal(got.state, want.state, `경우 ${i}: ${JSON.stringify(entries)} @${today}`);
    if (want.state === 'ask') assert.deepEqual([got.date, got.text], [want.date, want.text], `경우 ${i}`);
  }
  assert.ok(['ask', 'done', 'none'].every((s) => states.has(s)), `★회수 세 판(묻기 · 접힘 · 없음)이 다 나와야 이 대조가 공허하지 않다: ${[...states]}`);
});

test('A3 ★저장 — 기록(한 번만) · 답(하루 한 번) · kind 하나 · 새 키 0 · 서버 0', () => {
  clearRitual();
  assert.equal(rs.recordRevisitPending(D(0), '문장0'), true);
  assert.equal(rs.recordRevisitPending(D(0), '다른 글자'), false, '같은 날 둘째 기록은 막는다(첫 문장이 그날의 문장이다)');
  const all = listJournal();
  assert.equal(all.length, 1);
  assert.deepEqual([all[0].date, all[0].kind, all[0].text], [D(0), 'revisit', '문장0']);
  assert.equal(rs.answerRevisit(D(0), D(0), 'o'), true);
  assert.equal(rs.answerRevisit(D(0), D(0), 'x'), false, '답은 한 번 — 첫 답이 사실이다');
  assert.equal(rs.recordRevisitPending(D(1), '문장1'), true);
  assert.equal(rs.answerRevisit(D(1), D(0), 't'), false, '그날 이미 답했다 → 하루에 하나');
  assert.equal(rs.answerRevisit(D(1), D(1), 'z'), false, '모르는 답 글자는 안 받는다');
  const j = listJournal().filter((e) => e.kind === 'revisit');
  assert.deepEqual(j.map((e) => [e.date, e.answer || null, e.answeredOn || null]), [[D(0), 'o', D(0)], [D(1), null, null]]);
  clearRitual();
  assert.deepEqual(listJournal(), [], '★「내 데이터 삭제」(clearRitual)가 지운다');
});

test('A4 ★플래그 — 코드 기본 false · kr 설정 true(Kenny 11/21 19:3x 「고지 없이 켜기」) · vn false · 이름 상수 하나', () => {
  assert.equal(REVISIT_FLAG, 'v2Revisit');
  assert.equal(parseFeatures(null)[REVISIT_FLAG], false);
  const kr = JSON.parse(read('locale/kr/config.json'));
  assert.equal(kr.features[REVISIT_FLAG], true, 'kr 설정이 true 가 아니다 — 켠 결정(총괄 19:3x · legal.json 손 안 댐)');
  const vn = JSON.parse(read('locale/vn/config.json'));
  assert.equal(vn.features[REVISIT_FLAG], false, 'vn 은 켜지 않는다 — vi 값 [VI-TODO] 10개 번역 전');
});

/* ── 진짜 렌더 — 최소 DOM 위에서 ① → ④ 를 끝까지 걷는다 ─────────────────────────────── */
const PERSON = Object.freeze({ birth: '1990-05-17', hour: 10 });

async function mount(when, person = PERSON) {
  const root = renderV2TodaySteps({ ...person }, when);
  await new Promise((r) => setTimeout(r, 0));
  return root;
}
/** ① → ④ 까지 눌러 걷는다(새로 뽑는 길 = fresh). 이미 뽑은 날이면 복원 길이라 누를 손이 없다. */
function walkToFour(root) {
  // RC41 replaces automatic draw with three explicit picks and sequential readings.
  // Advance the real handlers' timers; this still does not observe browser animation.
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    for (const cls of ['v2-step__next', 'v2-step__act', 'v2-step__to3',
      'rc41-pick', 'rc41-pick', 'rc41-pick', 'rc41-next-card', 'rc41-next-card', 'v2-step__to4']) {
      const b = root.find((n) => has(n, cls) && !n.hidden);
      if (b) {
        assert.equal(Boolean(b.disabled), false, `${cls} remains disabled`);
        b.click();
        mock.timers.tick(10000);
        mock.timers.tick(10000);
      }
    }
    assert.equal(root.find((n) => has(n, 'v2-step--4')).hidden, false, 'RC41 walk did not reach step four');
  } finally { mock.timers.reset(); }
}
const finalOf = (root) => root.find((n) => has(n, 'v2-step__final')).textContent;
const card = (root) => root.find((n) => ROLE(n, 'revisit'));

/** 이 기기의 「나」 = PERSON — 오늘 면 저장(actionStore)의 도장이 「지금의 나」 와 맞아야 다시 열기가 복원된다(실사용 그대로). */
const { getSoloUser, setSelfBirthHour } = await import('./identity.js');
function freshStart() {
  clearRitual(); _resetFlags(); _setFlagsForTest({ [REVISIT_FLAG]: true });
  getSoloUser(PERSON.birth); setSelfBirthHour(PERSON.hour);
}

test('A5 ★렌더 — 새로 뽑은 직후엔 카드 0 · 다시 열면 묻는다(답 0) · 문장 = 그날 {final} · 손잡이 셋(○ △ ×)', async () => {
  freshStart();
  const when = '2026-11-02';
  const first = await mount(when);
  walkToFour(first);
  assert.ok(finalOf(first), '④ 문장이 안 섰다(걸음이 ④ 에 못 닿았다)');
  assert.equal(card(first), null, '★새로 뽑은 직후는 「다시 연」 것이 아니다 — 카드 0');
  const rec = listJournal().filter((e) => e.kind === 'revisit');
  assert.equal(rec.length, 1, '④ 를 마친 날의 문장 한 줄이 남아야 한다(다음 날 한 번 더 보이려면 문장이 있어야 한다)');
  assert.equal(rec[0].text, finalOf(first));
  assert.equal(rec[0].date, when);

  const again = await mount(when);
  const c = card(again);
  assert.ok(c, '★다시 열었는데 회수 카드가 없다');
  const handles = c.all((n) => ROLE(n, 'handles'))[0];
  const buttons = handles.children;
  assert.equal(buttons.length, 3);
  assert.deepEqual(buttons.map((b) => b.tag), ['button', 'button', 'button']);
  const said = textsOf(c);
  for (const key of ['askQuestion', 'askYes', 'askSome', 'askNo', 'askNote', 'glyphYes', 'glyphSome', 'glyphNo']) {
    assert.ok(said.includes(t(`v2revisit.${key}`)), `카드에 v2revisit.${key} 글자가 없다`);
  }
  assert.ok(said.includes(rec[0].text), '카드 본문이 그날 {final} 이 아니다');
  /* 같은 바탕 · 같은 색 — 고르기 전엔 어느 쪽도 미리 칠하지 않는다(컴프 주석). */
  assert.deepEqual(buttons.map((b) => b.className), [buttons[0].className, buttons[0].className, buttons[0].className]);
  assert.deepEqual(buttons.map((b) => b.getAttribute('data-answer')), ['o', 't', 'x']);
  /* 아침 · 저녁 · 시계 글자 0(09장 §2-g 「조건은 하나」). */
  assert.ok(!said.some((s) => /아침|저녁|오늘 저녁|밤/.test(s)), '시계 글자가 카드에 있다');
});

test('A6 ★렌더 — ○ 한 번 누르면 기록 · 「기억해 둘게요」로 접힘 · 다시 열어도 접힌 채 · 답 한 번', async () => {
  freshStart();
  const when = '2026-11-03';
  walkToFour(await mount(when));
  const again = await mount(when);
  const c = card(again);
  const o = c.find((n) => n.getAttribute && n.getAttribute('data-answer') === 'o');
  assert.ok(o && o.click());
  const rec = listJournal().filter((e) => e.kind === 'revisit');
  assert.deepEqual([rec[0].answer, rec[0].answeredOn], ['o', when]);
  const after = card(again);
  assert.ok(after, '접힌 뒤에도 카드 자리(data-role=revisit)는 남는다 — 같은 자리에서 접힌다');
  assert.equal(after.all((n) => ROLE(n, 'handles')).length, 0, '접힌 뒤 손잡이가 남았다');
  assert.ok(textsOf(after).includes(t('v2revisit.doneText')));
  assert.ok(textsOf(after).includes(t('v2revisit.glyphDone')));
  /* 다시 열어도 접힌 채 — 하루에 하나(같은 날 두 번 묻지 않는다 · 동결 리추얼 :111). */
  const third = await mount(when);
  assert.ok(textsOf(card(third)).includes(t('v2revisit.doneText')));
  assert.equal(card(third).all((n) => ROLE(n, 'handles')).length, 0);
  assert.equal(listJournal().filter((e) => e.kind === 'revisit').length, 1, '기록이 늘었다');
});

test('A7 ★렌더 — 무응답 → 다음 날 다시 열면 어제 문장을 한 번 더 · 이틀 뒤엔 사라진다', async () => {
  freshStart();
  const d1 = '2026-11-04';
  const root1 = await mount(d1);
  walkToFour(root1);
  const text1 = finalOf(root1);
  const d2 = '2026-11-05';
  const root2 = await mount(d2);
  walkToFour(root2);
  const again2 = await mount(d2);
  assert.ok(textsOf(card(again2)).includes(text1), '★다음 날 다시 열었는데 어제 문장이 안 선다');
  const d3 = '2026-11-06';
  const root3 = await mount(d3);
  walkToFour(root3);
  const again3 = await mount(d3);
  const c3 = textsOf(card(again3));
  assert.ok(!c3.includes(text1), '★이틀 뒤에도 첫 문장을 또 묻는다 — 사라져야 한다');
  assert.ok(c3.includes(finalOf(root2)), '둘째 날 문장(그날 무응답)은 다음 날(셋째 날) 한 번 더 선다');
});

test('A8 ★플래그 꺼짐 — DOM 0 · 쓰기 0(새로 뽑기 · 다시 열기 모두) · 켜져 있어야만 저장한다', async () => {
  freshStart(); _resetFlags();   // 기본 = 꺼짐(내 생일은 앉혀 두어 「다시 열기」 복원 길이 실제로 선다 — 안 그러면 이 시험은 공허하다)
  const when = '2026-11-07';
  const r = await mount(when);
  walkToFour(r);
  const again = await mount(when);
  assert.ok(again.find((n) => has(n, 'v2-step__final')) && !again.find((n) => has(n, 'v2-step--4')).hidden, '★복원 길이 안 섰다 — 꺼짐 대조가 공허하다');
  assert.equal(card(r), null);
  assert.equal(card(again), null);
  assert.deepEqual(listJournal(), [], '★꺼진 채로 journal 에 쓴다');
  /* ★켰다 끈 상황 — 켜졌던 시절의 줄이 남았어도 꺼지면 DOM 0(카드 플래그 가드를 안 잠그면 빈 journal 만 재는 위 단언은 가드 없이도 초록이다). */
  freshStart();
  const on = '2026-11-09';
  walkToFour(await mount(on));
  assert.ok(card(await mount(on)), '★켜진 동안엔 카드가 선다 — 이 대조가 공허하지 않다');
  assert.equal(listJournal().filter((e) => e.kind === 'revisit').length, 1, '켜졌던 시절의 줄 1개');
  _resetFlags();   // 꺼짐
  assert.equal(card(await mount(on)), null, '★꺼졌는데 저널 줄이 있다고 카드가 선다');
  assert.equal(listJournal().filter((e) => e.kind === 'revisit').length, 1, '꺼진 동안 쓰기 0');
});

test('A9 ★시드 · 트레이스 · plan · 서버에 답 0 — 답을 쓴 날과 안 쓴 날의 계산 결과가 바이트 같다 · 호출 0', async () => {
  freshStart();
  const when = '2026-11-08';
  const { readPlan } = await import('./planStore.js');
  const { judgeToday } = await import('../engine/judge.js');
  const before = JSON.stringify({ plan: readPlan({ ...PERSON }, when), trace: judgeToday({ birth: PERSON.birth, hour: PERSON.hour, when }, {}) });
  walkToFour(await mount(when));
  const again = await mount(when);
  const urlsBefore = fetched.length;
  card(again).find((n) => n.getAttribute && n.getAttribute('data-answer') === 'x').click();
  const after = JSON.stringify({ plan: readPlan({ ...PERSON }, when), trace: judgeToday({ birth: PERSON.birth, hour: PERSON.hour, when }, {}) });
  assert.equal(after, before, '★답을 쓴 뒤 plan · trace 가 달라졌다');
  assert.equal(fetched.length, urlsBefore, '답을 누르는 순간 요청이 나갔다(서버 0 위반)');
  assert.ok(fetched.every((f) => !/\/api\//.test(f.url) && f.rest.every((o) => !(o && (o.body !== undefined || o.method && o.method !== 'GET')))), 'api 호출 또는 본문이 있다');
  /* 답 글자 · 문장이 plan · 트레이스에 새지 않는다. */
  const saved = listJournal().find((e) => e.kind === 'revisit');
  assert.ok(!after.includes(saved.text) || before.includes(saved.text), '저장 문장이 plan/trace 에 섞였다');
});

/** 시드 · 트레이스 · plan 을 만드는 모듈(닫힘)이 회수 · 저널 · 답을 읽지 않는다 — 소스 검사(말하는 줄을 빼고 구조만). */
export function readsRevisit(src) {
  const code = stripStrings(stripComments(src));
  return /\b(revisit|journal|ritualStore|listJournal|addJournal|answerRevisit)\b/i.test(code);
}
function importSpecs(src) {
  return [...stripComments(src).matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);
}

test('A10 ★시드 닫힘 — engine/*.js · planStore · actionStore 가 회수 모듈을 import 하지 않는다 · 감지기가 변조를 문다(뮤턴트)', () => {
  const targets = ['engine/seed.js', 'engine/plan.js', 'engine/judge.js', 'web/planStore.js', 'web/actionStore.js'];
  for (const f of targets) {
    assert.ok(existsSync(join(ROOT, f)), `${f} 가 없다 — 이 자가 빈 목록을 본다`);
    const src = read(f);
    assert.equal(readsRevisit(src), false, `${f} 가 회수 · 저널을 읽는다 — 답이 시드로 새는 길이다`);
    assert.ok(importSpecs(src).every((s) => !/revisit|ritualStore/.test(s)), `${f} import 에 회수 모듈`);
  }
  /* ★뮤턴트 — 같은 소스에 「답을 시드 문자열에 섞는」 줄을 넣은 사본 → 감지기가 빨강이어야 한다. */
  const mutant = `${read('engine/seed.js')}\nexport const seedWithAnswer = (s, a) => s + ':rv:' + listJournal().find((e) => e.kind === 'revisit').answer;\n`;
  assert.equal(readsRevisit(mutant), true, '★뮤턴트(답을 시드에 섞음)를 못 잡는다 — 이 자는 0 을 잠근다');
  const mutantImport = `import { answerRevisit } from '../web/revisitStore.js';\n${read('engine/plan.js')}`;
  assert.ok(importSpecs(mutantImport).some((s) => /revisit/.test(s)), '★import 뮤턴트를 못 잡는다');
  /* ⚠️안 보는 것: 위 목록 밖 모듈의 간접 경로 · 동적 import · 문자열로 조립한 경로. */
});

test('A11 ★시계 0 — 회수 파일이 시각(시 · 분)·벽시계를 읽지 않는다(날짜 문자열만) · 감지기가 변조를 문다', () => {
  const CLOCK = /\b(getHours|getMinutes|getSeconds|toLocaleTimeString|toTimeString|Date\.now|new\s+Date|performance\.now|Intl\.DateTimeFormat)\b/;
  const files = ['web/revisit.js', 'web/revisitStore.js', 'web/screens/v2-revisit-card.js'];
  for (const f of files) {
    assert.ok(existsSync(join(ROOT, f)), `${f} 가 없다`);
    assert.ok(!CLOCK.test(stripStrings(stripComments(read(f)))), `${f} 가 시계를 읽는다`);
  }
  assert.ok(CLOCK.test(stripStrings(stripComments('const h = new Date().getHours();'))), '★뮤턴트를 못 잡는다');
});

test('A12 ★글자 — 새 키는 i18n 에만(ko · vi 같은 키 집합) · 화면 파일에 한글 0 · 인라인 hex 0 · 컴프 글자와 바이트 같다', () => {
  const ko = JSON.parse(read('i18n/ko.json')).v2revisit;
  const oldKo = beforeW4Copy('i18n/ko.json', JSON.parse(read('i18n/ko.json'))).v2revisit;
  const vi = JSON.parse(read('i18n/vi.json')).v2revisit;
  assert.ok(ko && vi, 'v2revisit 묶음이 ko · vi 둘 다 있어야 한다');
  assert.deepEqual(Object.keys(vi).sort(), Object.keys(ko).sort(), '키 패리티');
  for (const f of ['web/revisit.js', 'web/revisitStore.js', 'web/screens/v2-revisit-card.js']) {
    const src = stripComments(read(f));
    assert.ok(!/[가-힣]/.test(src), `${f} 에 한글 리터럴`);
    assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(src), `${f} 에 인라인 hex`);
  }
  /* 컴프 원문(반입본)의 글자와 키 값이 바이트 같다 — 코드가 디자인(카피)을 만들지 않는다. */
  const comp = read('_comp-import/incoming/RC33-W-today-revisit.dc.html');
  const A = ['askQuestion', 'askYes', 'askSome', 'askNo', 'askNote', 'doneText'];
  for (const k of A) assert.ok(comp.includes(`>${ko[k]}<`), `컴프 23a 에 「${ko[k]}」 가 없다(키 ${k})`);
  assert.ok(['askNo', 'askNote', 'askQuestion', 'askSome', 'askYes', 'doneText', 'glyphDone', 'glyphNo', 'glyphSome', 'glyphYes'].every((k) => k in ko),
    '★23a 새 키 10(글자 6 + 기호 4)이 다 있어야 한다');
});

/* ══════════════ B. R5-23b — 주간 회고(7 의 배수 날 ∧ 그 주 ○ ≥ 1) ══════════════ */

/** 장의 문장으로 다시 계산한 주간 판 — 일 번호로 센다(날 번호 식은 구현과 같고 판 논리만 다시 적었다). 30일 판은 C 절. */
function oracleB(entries, today) {
  const T = dn(today);
  const rev = entries.filter((e) => e.kind === 'revisit');
  const ans = rev.filter((e) => e.answer);
  if (ans.some((e) => dn(e.answeredOn) === T)) return { state: 'done' };
  if (ans.length) {
    const first = Math.min(...ans.map((e) => dn(e.answeredOn)));     // 1일째 = 첫 회수 답 날
    const n = T - first + 1;
    if (n > 0 && n % 7 === 0) {
      const os = ans.filter((e) => e.answer === 'o' && dn(e.answeredOn) >= T - 6 && dn(e.answeredOn) <= T);
      if (os.length >= 1) {
        const last = os.reduce((a, b) => (dn(b.answeredOn) > dn(a.answeredOn) ? b : a));
        const cells = [];
        for (let d = T - 6; d <= T; d += 1) {
          const hit = ans.find((e) => dn(e.answeredOn) === d);
          cells.push(hit ? hit.answer : null);
        }
        return { state: 'weekly', text: last.text, on: last.answeredOn, cells };
      }
    }
  }
  return oracleA(entries, today);
}

test('B1 ★주간 판 — 정해진 표: 1일째 = 첫 답 날 · 7 의 배수 날 ∧ 그 주 ○ ≥ 1 · ○ 0 이면 회수 · 하루에 하나', () => {
  const cases = [
    ['1일째(첫 답 날)에 이미 접힘', [answered(0, 0)], D(0), { state: 'done' }],
    ['7일째 ∧ ○ 1 → 주간(문장 = 그 ○ 의 문장)', [answered(0, 0, 'o', '첫문장')], D(6), { state: 'weekly', text: '첫문장', cells: ['o', null, null, null, null, null, null] }],
    ['6일째 → 주간 아님', [answered(0, 0, 'o')], D(5), { state: 'none' }],
    ['8일째 → 주간 아님', [answered(0, 0, 'o')], D(7), { state: 'none' }],
    ['7일째 ∧ △ · × 만 → ○ 없다 → 회수로 떨어진다(묻는다)', [answered(0, 0, 't'), answered(1, 3, 'x'), pending(6, '여섯째')], D(6), { state: 'ask', text: '여섯째' }],
    ['7일째 ∧ △ · × 만 ∧ 물을 문장도 없다 → 없다', [answered(0, 0, 't'), answered(1, 3, 'x')], D(6), { state: 'none' }],
    ['14일째 ∧ 그 주(D7~D13) ○ 0 ∧ 옛 ○ 는 창 밖 → 회수', [answered(0, 0, 'o'), pending(13, '열셋째')], D(13), { state: 'ask', text: '열셋째' }],
    ['14일째 ∧ 그 주에 ○ → 주간(창 안 ○ 의 문장)', [answered(0, 0, 'o'), answered(8, 8, 'o', '여덟째')], D(13), { state: 'weekly', text: '여덟째', cells: [null, 'o', null, null, null, null, null] }],
    ['마지막으로 ○ 를 누른 날의 문장(두 ○ 중 늦은 것)', [answered(0, 0, 't'), answered(1, 1, 'o', '일찍'), answered(2, 4, 'o', '늦게')], D(6), { state: 'weekly', text: '늦게' }],
    ['응답 7칸 = 그 주 답 그대로 · 빈 날 null · 오늘 칸은 null(오늘 답은 접힘으로 간다)', [answered(0, 0, 'o'), answered(1, 1, 't'), answered(2, 2, 'o'), answered(4, 4, 'o'), answered(5, 5, 'x')], D(6), { state: 'weekly', cells: ['o', 't', 'o', null, 'o', 'x', null] }],
    ['주간 날은 회수 대신 이것(하루에 하나 — 묻을 문장이 있어도)', [answered(0, 0, 'o'), pending(5, '다섯째'), pending(6, '여섯째')], D(6), { state: 'weekly' }],
    ['주간 날에 이미 오늘 답했다(○ 0 이라 물었고 ○ 로 답함) → 접힘이 이긴다(되돌아 주간으로 안 바뀐다)', [answered(0, 0, 't'), answered(6, 6, 'o')], D(6), { state: 'done' }],
    ['기록이 미래(기기 시계가 되돌아감) → n ≤ 0 → 주간 아님', [answered(0, 10, 'o')], D(3), { state: 'none' }],
    ['월 경계 · 윤일 건넘(2028-02-26 첫 답 → 03-03 이 7일째)', [{ date: '2028-02-26', kind: 'revisit', text: '윤', at: '2028-02-26', answer: 'o', answeredOn: '2028-02-26' }], '2028-03-03', { state: 'weekly', text: '윤' }],
    ['같은 첫 답이면 2028-03-02 는 6일째 → 아님', [{ date: '2028-02-26', kind: 'revisit', text: '윤', at: '2028-02-26', answer: 'o', answeredOn: '2028-02-26' }], '2028-03-02', { state: 'none' }],
  ];
  for (const [name, entries, today, want] of cases) {
    const got = rv.decide(entries, today);
    assert.equal(got.state, want.state, `${name}: state(${got.state})`);
    if (want.text !== undefined) assert.equal(got.text, want.text, `${name}: text`);
    if (want.cells) assert.deepEqual(got.cells.map((c) => c.answer), want.cells, `${name}: 7칸`);
  }
});

test('B2 ★주간 판 — 무작위 600 경우를 oracle(일 번호 재계산)과 대조 · 주간 · 접힘 · 묻기 · 없음 네 판이 다 나온다', () => {
  let seed = 11131113;
  const rnd = (n) => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed % n; };
  const states = new Set();
  for (let i = 0; i < 600; i += 1) {
    const entries = [];
    const span = 10 + rnd(18);
    for (let day = 0; day < span; day += 1) {
      if (rnd(3) === 0) continue;
      entries.push(rnd(2) === 0 ? pending(day) : answered(day, day + (rnd(4) === 0 ? 1 : 0), ['o', 'o', 't', 'x'][rnd(4)]));
    }
    // 같은 날 답은 하나(저장 규칙) — 답한 날이 겹치면 뒤 것을 미응답으로 돌린다.
    const seen = new Set();
    for (const e of entries) {
      if (e.answer) { if (seen.has(e.answeredOn)) { delete e.answer; delete e.answeredOn; } else seen.add(e.answeredOn); }
    }
    const today = D(rnd(span + 3));
    const want = oracleB(entries, today);
    const got = rv.decide(entries, today);
    states.add(got.state);
    assert.equal(got.state, want.state, `경우 ${i}: ${JSON.stringify(entries)} @${today}`);
    if (want.state === 'weekly') {
      assert.equal(got.text, want.text, `경우 ${i}: text`);
      assert.deepEqual(got.cells.map((c) => c.answer), want.cells, `경우 ${i}: 칸`);
      assert.deepEqual(got.cells.map((c) => c.on), Array.from({ length: 7 }, (_, k) => ds(dn(today) - 6 + k)), `경우 ${i}: 칸 날짜`);
    }
    if (want.state === 'ask') assert.deepEqual([got.date, got.text], [want.date, want.text], `경우 ${i}`);
  }
  assert.deepEqual([...states].sort(), ['ask', 'done', 'none', 'weekly'], `★네 판이 다 나와야 이 대조가 공허하지 않다: ${[...states]}`);
});

test('B3 ★렌더 — 주간 한 장: 라벨 · 따옴표 문장 · 7칸(숫자 · % 0) · 손잡이 0 · 같은 날 다시 열어도 같은 것', async () => {
  freshStart();
  /* 첫 답 2026-11-01(○) → 2026-11-07 이 7일째. 그 사이 한 날(11-03)은 △ — 7칸이 그 주 답 그대로인지 본다. */
  rs.recordRevisitPending('2026-11-01', '첫 ○ 문장');
  assert.ok(rs.answerRevisit('2026-11-01', '2026-11-01', 'o'));
  rs.recordRevisitPending('2026-11-03', '셋째 문장');
  assert.ok(rs.answerRevisit('2026-11-03', '2026-11-03', 't'));
  const when = '2026-11-07';
  walkToFour(await mount(when));
  const again = await mount(when);
  const c = card(again);
  assert.ok(c, '★7일째에 다시 열었는데 카드가 없다');
  const said = textsOf(c);
  assert.ok(said.includes(t('v2revisit.weekLabel')), '라벨');
  assert.ok(said.includes(t('v2revisit.quote').replace('{text}', '첫 ○ 문장')), '따옴표 두른 마지막 ○ 문장');
  const cells = c.all((n) => has(n, 'v2-revisit__week-cell'));
  assert.equal(cells.length, 7);
  assert.deepEqual(cells.map((n) => n.textContent), [t('v2revisit.glyphYes'), t('v2revisit.glyphEmpty'), t('v2revisit.glyphSome'), t('v2revisit.glyphEmpty'), t('v2revisit.glyphEmpty'), t('v2revisit.glyphEmpty'), t('v2revisit.glyphEmpty')]);
  assert.equal(c.all((n) => ROLE(n, 'handles')).length, 0, '주간 판에 손잡이는 없다(읽기)');
  assert.ok(!said.some((s) => /%|퍼센트|\d+\s*번|연속|달성/.test(s)), '숫자 · % · 연속 · 달성 글자');
  assert.ok(!said.includes(t('v2revisit.askQuestion')), '하루에 하나 — 회수 물음이 같이 서면 안 된다');
  const third = await mount(when);
  assert.deepEqual(textsOf(card(third)), said, '같은 날 다시 열어도 같은 한 장');
  assert.equal(listJournal().filter((e) => e.kind === 'revisit' && e.answer).length, 2, '읽기만 — 답이 늘지 않는다');
});

test('B4 ★글자 — 주간 새 키 셋(weekLabel · quote · glyphEmpty)이 원본 컴프 23b → W4 전후표와 같다 · 키 수 13', () => {
  const ko = JSON.parse(read('i18n/ko.json')).v2revisit;
  const oldKo = beforeW4Copy('i18n/ko.json', JSON.parse(read('i18n/ko.json'))).v2revisit;
  const vi = JSON.parse(read('i18n/vi.json')).v2revisit;
  assert.deepEqual(Object.keys(vi).sort(), Object.keys(ko).sort(), '키 패리티');
  const comp = read('_comp-import/incoming/RC33-W-today-revisit.dc.html');
  assert.ok(comp.includes(oldKo.weekLabel), '컴프 23b 라벨과 다르다');
  assert.equal(ko.weekLabel, afterW8Copy('i18n/ko.json', 'v2revisit.weekLabel', afterW4Copy('i18n/ko.json', 'v2revisit.weekLabel', oldKo.weekLabel)));
  assert.ok(comp.includes(ko.quote.replace('{text}', '먼저 묻지 않아도 알아지는 게 있어요')), '컴프 23b 따옴표 꼴과 다르다');
  assert.ok(comp.includes(`<span class="wc em">${ko.glyphEmpty}</span>`), '컴프 23b 빈 날 기호와 다르다');
  assert.ok(Object.keys(ko).length >= 13 && ['weekLabel', 'quote', 'glyphEmpty'].every((k) => k in ko), '★23b 새 키 셋이 있어야 한다');
});

/* ══════════════ C. R5-23c — 30일 회고(30 · 60 · 90일째 ∧ 그 기간 ○ 를 누른 날 ≥ 2) ══════════════ */

/** 장의 문장으로 다시 계산한 30일 판 — 주간 · 회수는 oracleB. ⛔91일째 뒤 30일 0 · 30 · 60 · 90 만. */
function oracleC(entries, today) {
  const T = dn(today);
  const ans = entries.filter((e) => e.kind === 'revisit' && e.answer);
  if (ans.length && !ans.some((e) => dn(e.answeredOn) === T)) {
    const first = Math.min(...ans.map((e) => dn(e.answeredOn)));
    const n = T - first + 1;
    if (n === 30 || n === 60 || n === 90) {
      const os = ans.filter((e) => e.answer === 'o' && dn(e.answeredOn) >= T - 29 && dn(e.answeredOn) <= T)
        .sort((a, b) => dn(a.answeredOn) - dn(b.answeredOn));
      if (os.length >= 2) return { state: 'month', first: os[0], last: os[os.length - 1] };
    }
  }
  return oracleB(entries, today);
}

test('C1 ★30일 판 — 정해진 표: 30 · 60 · 90일째 ∧ ○ 날 ≥ 2 · ○ 1 이하면 회수 · 91일째 뒤 30일 0 · 둘 사이 대비만', () => {
  const o = (k, text) => answered(k, k, 'o', text);
  const cases = [
    ['30일째 ∧ ○ 날 둘 → 30일(처음 · 마지막)', [o(0, '처음'), o(10, '중간'), o(20, '마지막')], D(29), { state: 'month', first: '처음', last: '마지막' }],
    ['29일째 → 아님', [o(0, '처음'), o(20, '끝')], D(28), { state: 'none' }],
    ['31일째 → 아님', [o(0, '처음'), o(20, '끝')], D(30), { state: 'none' }],
    ['30일째 ∧ ○ 날 하나 → 회수(묻는다)', [o(0, '혼자'), answered(1, 5, 't'), pending(29, '스물아홉')], D(29), { state: 'ask', text: '스물아홉' }],
    ['30일째 ∧ ○ 0(△ · ×) → 회수', [answered(0, 0, 't'), answered(1, 9, 'x'), pending(29, '스물아홉')], D(29), { state: 'ask', text: '스물아홉' }],
    ['30일째 ∧ ○ 날 하나 ∧ 물을 문장 0 → 없다', [o(0, '혼자'), answered(1, 5, 't')], D(29), { state: 'none' }],
    ['60일째 ∧ 그 기간(D30~D59)에 ○ 하나 · 옛 ○ 는 창 밖 → 30일 아님', [o(0, '옛'), o(35, '하나'), pending(59, '쉰아홉')], D(59), { state: 'ask', text: '쉰아홉' }],
    ['60일째 ∧ 그 기간에 ○ 둘 → 30일(그 기간 안 처음 · 마지막)', [o(0, '옛'), o(35, '기간처음'), o(50, '기간끝')], D(59), { state: 'month', first: '기간처음', last: '기간끝' }],
    ['90일째 ∧ ○ 둘 → 30일', [o(0, '옛'), o(70, '가'), o(88, '나')], D(89), { state: 'month', first: '가', last: '나' }],
    ['91일째 → 30일 0(91 은 7 의 배수라 주간 날이지만 그 주 ○ 0 → 없다)', [o(0, '처음'), o(40, '중간'), o(60, '끝')], D(90), { state: 'none' }],
    ['120일째 → 30일 0', [o(0, '처음'), o(100, '중간'), o(110, '끝')], D(119), { state: 'none' }],
    ['오늘 이미 답했다 → 접힘이 이긴다', [o(0, '처음'), o(10, '중간'), o(29, '오늘')], D(29), { state: 'done' }],
    ['처음 · 마지막이 같은 ○ 날 하나가 아니다(둘 이상) — ○ 날이 정확히 둘이면 두 문장', [o(0, '가'), o(29 - 1, '나')], D(29), { state: 'month', first: '가', last: '나' }],
  ];
  for (const [name, entries, today, want] of cases) {
    const got = rv.decide(entries, today);
    assert.equal(got.state, want.state, `${name}: state(${got.state})`);
    if (want.state === 'month') { assert.equal(got.first.text, want.first, `${name}: 처음`); assert.equal(got.last.text, want.last, `${name}: 마지막`); }
    if (want.state === 'ask') assert.equal(got.text, want.text, `${name}: text`);
  }
});

test('C2 ★30일 판 — 무작위 800 경우를 oracle(일 번호 재계산)과 대조 · 다섯 판이 다 나온다(30일 ≥ 20)', () => {
  let seed = 20261114;
  const rnd = (n) => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed % n; };
  const states = new Map();
  for (let i = 0; i < 800; i += 1) {
    const entries = [];
    const span = 20 + rnd(95);
    const density = 2 + rnd(4);
    for (let day = 0; day < span; day += 1) {
      if (rnd(density) !== 0) continue;
      entries.push(rnd(3) === 0 ? pending(day) : answered(day, day, ['o', 'o', 't', 'x'][rnd(4)]));
    }
    const ansDays = entries.filter((e) => e.answer).map((e) => dn(e.answeredOn) - BASE);
    let todayK = rnd(span + 3);
    if (ansDays.length && rnd(10) < 4) todayK = Math.min(...ansDays) + [29, 59, 89][rnd(3)];   // 30 · 60 · 90일째 를 자주 밟는다
    const today = D(todayK);
    const want = oracleC(entries, today);
    const got = rv.decide(entries, today);
    states.set(got.state, (states.get(got.state) || 0) + 1);
    assert.equal(got.state, want.state, `경우 ${i}: ${JSON.stringify(entries)} @${today}`);
    if (want.state === 'month') {
      assert.deepEqual([got.first.text, got.first.on, got.last.text, got.last.on], [want.first.text, want.first.answeredOn, want.last.text, want.last.answeredOn], `경우 ${i}: 두 문장`);
    }
  }
  assert.deepEqual([...states.keys()].sort(), ['ask', 'done', 'month', 'none', 'weekly'], `★다섯 판이 다 나와야 한다: ${[...states]}`);
  assert.ok(states.get('month') >= 20, `★30일 판이 ${states.get('month')} 번뿐이다 — 이 대조가 공허하다`);
});

const flat = (n) => (n._text || '') + (n.children || []).map(flat).join('');

test('C3 ★렌더 — 30일 한 장: 라벨 · 처음 ○ · 마지막 ○ 두 칸(같은 틀 · 같은 크기) · 해석 · 화살표 · 그래프 · % 0 · 손잡이 0', async () => {
  freshStart();
  rs.recordRevisitPending('2026-10-03', '처음 문장'); assert.ok(rs.answerRevisit('2026-10-03', '2026-10-03', 'o'));
  rs.recordRevisitPending('2026-10-20', '중간 문장'); assert.ok(rs.answerRevisit('2026-10-20', '2026-10-20', 'o'));
  rs.recordRevisitPending('2026-10-28', '마지막 문장'); assert.ok(rs.answerRevisit('2026-10-28', '2026-10-28', 'o'));
  rs.recordRevisitPending('2026-10-31', '엊그제'); assert.ok(rs.answerRevisit('2026-10-31', '2026-10-31', 't'));
  const when = '2026-11-01';                       // 2026-10-03 + 29 = 30일째
  walkToFour(await mount(when));
  const again = await mount(when);
  const c = card(again);
  assert.ok(c, '★30일째에 다시 열었는데 카드가 없다');
  assert.ok(textsOf(c).includes(t('v2revisit.monthLabel')));
  const boxes = c.all((n) => has(n, 'v2-revisit__pair-box'));
  assert.equal(boxes.length, 2, '두 칸');
  assert.equal(boxes[0].className, boxes[1].className, '두 칸은 같은 틀 · 같은 크기(어느 쪽도 더 크게 두지 않는다)');
  const o = t('v2revisit.glyphYes');
  assert.equal(flat(boxes[0].children[0]), t('v2revisit.monthFirst').replace('{o}', o));
  assert.equal(flat(boxes[1].children[0]), t('v2revisit.monthLast').replace('{o}', o));
  assert.equal(flat(boxes[0].children[1]), '처음 문장', '★23c .tws 는 바깥 따옴표가 없다(반입본 글자)');
  assert.equal(flat(boxes[1].children[1]), '마지막 문장', '★23c .tws 는 바깥 따옴표가 없다(반입본 글자)');
  assert.equal(boxes[0].children[0].children.length, 3, '「처음 ○를 누른 문장」 — 글자 · ○ 굵게 · 글자 세 조각');
  assert.equal(boxes[0].children[0].children[1].className, boxes[1].children[0].children[1].className, '두 칸의 ○ 굵기가 같다');
  assert.equal(c.all((n) => ROLE(n, 'handles')).length, 0);
  const said = flat(c);
  assert.ok(!/→|←|↗|↘|%|퍼센트|그래프|한 달|최근|망설임|결정/.test(said), `해석 · 화살표 · 기간 낱말이 있다: ${said}`);
  assert.equal(c.all((n) => n.tag === 'svg' || n.tag === 'canvas' || n.tag === 'img').length, 0, '그림 · 선 · 그래프 0');
});

test('C4 ★렌더 — 30일째여도 ○ 날 하나뿐이면 30일 판이 아니라 회수가 선다(관측 가능성)', async () => {
  freshStart();
  rs.recordRevisitPending('2026-10-03', '혼자 ○'); assert.ok(rs.answerRevisit('2026-10-03', '2026-10-03', 'o'));
  rs.recordRevisitPending('2026-10-20', '△ 문장'); assert.ok(rs.answerRevisit('2026-10-20', '2026-10-20', 't'));
  const when = '2026-11-01';
  const first = await mount(when);
  walkToFour(first);
  const again = await mount(when);
  const c = card(again);
  assert.ok(c && c.all((n) => ROLE(n, 'handles')).length === 1, '회수 손잡이가 서야 한다');
  assert.ok(textsOf(c).includes(finalOf(first)));
  assert.ok(!textsOf(c).includes(t('v2revisit.monthLabel')));
});

test('C5 ★글자 — 30일 새 키 셋(monthLabel · monthFirst · monthLast)이 원본 컴프 23c → W4 전후표와 같다 · 키 수 16 · 91일째 뒤 30일 판 코드 경로 없음', () => {
  const ko = JSON.parse(read('i18n/ko.json')).v2revisit;
  const oldKo = beforeW4Copy('i18n/ko.json', JSON.parse(read('i18n/ko.json'))).v2revisit;
  const vi = JSON.parse(read('i18n/vi.json')).v2revisit;
  assert.deepEqual(Object.keys(vi).sort(), Object.keys(ko).sort(), '키 패리티');
  const comp = read('_comp-import/incoming/RC33-W-today-revisit.dc.html');
  assert.ok(comp.includes(oldKo.monthLabel), '컴프 23c 라벨과 다르다');
  assert.equal(ko.monthLabel, afterW4Copy('i18n/ko.json', 'v2revisit.monthLabel', oldKo.monthLabel));
  const bold = `<span style="font-weight:700;">${ko.glyphYes}</span>`;
  assert.ok(comp.includes(oldKo.monthFirst.replace('{o}', bold)), '컴프 23c 「처음」 줄과 다르다');
  assert.ok(comp.includes(oldKo.monthLast.replace('{o}', bold)), '컴프 23c 「마지막」 줄과 다르다');
  for(const key of ['monthFirst','monthLast'])assert.equal(ko[key],afterW4Copy('i18n/ko.json','v2revisit.'+key,oldKo[key]));
  /* 문장 본문 — 반입본 23c .tws 두 칸을 한 칸씩 읽어, 화면이 그리는 글자(따옴표 없는 그대로)와 같은지 대조한다. */
  const tws = comp.split('class="tws">').slice(1).map((x) => x.slice(0, x.indexOf('</div>')));
  assert.equal(tws.length, 2, '컴프 23c .tws 두 칸');
  assert.deepEqual(tws, ['"괜찮을까요"보다 먼저 물어봐도 돼요', '"해볼게요"라고 먼저 말해 보세요'], '컴프 23c 문장 두 칸 글자');
  assert.equal(Object.keys(ko).length, 16, '★새 키 수 = 23a 10 + 23b 3 + 23c 3');
  /* R6는 실제 선택 기간을 설명한다. 옛 컴프의 기간·이동 서사 금지 검사도 유지하고, 새 문구는 승인 원문과 정확히 대조한다. */
  for (const k of ['monthLabel', 'monthFirst', 'monthLast']) assert.ok(!/한 달|최근|망설임|결정|변화|성장/.test(oldKo[k]), `${k} 옛 컴프 금지 낱말`);
});

test('W4 회수 설명: 기간·기호 뜻 정확히 보존, 변조한 컴프/현재 값 거부',()=>{
 const current=JSON.parse(read('i18n/ko.json'));
 assert.match(current.v2revisit.weekLabel,/오늘을 포함한 일주일/);
 assert.match(current.v2revisit.monthLabel,/오늘을 포함한 삼십 일/);
 for(const key of ['weekLabel','monthLabel','monthFirst','monthLast']){
  assert.doesNotMatch(current.v2revisit[key],/변화|성장|망설임|결정|→|%/);
  assert.throws(()=>afterW4Copy('i18n/ko.json','v2revisit.'+key,'변조한 컴프'),/사슬/);
  const bad=structuredClone(current);bad.v2revisit[key]+=' 오류';
  assert.throws(()=>beforeW4Copy('i18n/ko.json',bad),/현재 문구/);
 }
});
