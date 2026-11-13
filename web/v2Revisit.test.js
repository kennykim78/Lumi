/**
 * v2 오늘 면 「다시 열기」 — 회수 · 회고 잠금. 판정 `0428 §5` R5 · 장 09 §2-g · 10장 §3 · 컴프 `RC33-W` 23a · 23b · 23c.
 *
 *   ★R5-23a(이 파일의 A 절) — 회수(묻기 · 답한 뒤): 「그날 ④ 를 마친 면을 **다시 열었을 때**」 ④ 아래 한 장 · 하루 한 번 ·
 *     무응답이면 다음 날 한 번 더 · 그다음 사라짐 · 답 = ○ △ × 한 탭 · 답한 뒤 「기억해 둘게요」 접힘.
 *   ★R5-23b · 23c 는 이 파일의 B · C 절(같은 파일 · 다른 커밋)이다.
 *
 * ★잠금은 구현을 베끼지 않는다 — `oracle()` 은 **날짜 문자열 산술(`dateUtil.shiftDate`)이 아니라 일 번호(UTC 자정 / 86400000)**로
 *   장의 문장을 다시 계산한다.
 * ⚠️★이 잠금이 **안 보는 것**: 진짜 브라우저의 모양(옷 · 손잡이 44px · 접힘 그림) · 시계(이 파일은 시각을 읽지 않는다 — 소스 검사 R4 가 읽는 코드 0 만 본다) ·
 *   서버(이 면은 서버를 안 부른다 — fetch 가짜가 api 호출 0 만 본다) · 방(두 사람 방 · 보드)과 옛 `#/ritual` 갈래(이 면에 안 붙인다 — todayShell 이 가른다).
 */
import test from 'node:test';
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
  }
  set textContent(v) { this._text = v == null ? '' : String(v); this.children = []; }
  get textContent() { return this._text; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  addEventListener(type, fn) { (this._listeners[type] ||= []).push(fn); }
  appendChild(n) { this.children.push(n); n.parent = this; return n; }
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
const ROLE = (n, role) => n.attrs && n.attrs['data-role'] === role;

/** 일 번호 — UTC 자정 / 86400000. ⛔`dateUtil.shiftDate`(문자열 산술)를 안 쓴다 = 구현과 다른 길로 다시 계산한다. */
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
    const want = oracleA(entries, today);
    const got = rv.decide(entries, today);
    states.add(got.state);
    assert.equal(got.state, want.state, `경우 ${i}: ${JSON.stringify(entries)} @${today}`);
    if (want.state === 'ask') assert.deepEqual([got.date, got.text], [want.date, want.text], `경우 ${i}`);
  }
  assert.deepEqual([...states].sort(), ['ask', 'done', 'none'], `★세 판이 다 나와야 이 대조가 공허하지 않다: ${[...states]}`);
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

test('A4 ★플래그 — 코드 기본 false · kr · vn 설정 false(R5 켜기 0) · 이름 상수 하나', () => {
  assert.equal(REVISIT_FLAG, 'v2Revisit');
  assert.equal(parseFeatures(null)[REVISIT_FLAG], false);
  for (const c of ['kr', 'vn']) {
    const cfg = JSON.parse(read(`locale/${c}/config.json`));
    assert.equal(cfg.features[REVISIT_FLAG], false, `${c} 설정이 false 가 아니다 — 켜는 것은 G-open §44 N1 뒤`);
  }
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
  for (const cls of ['v2-step__next', 'v2-step__act', 'v2-step__to3', 'v2-step__draw', 'v2-step__to4']) {
    const b = root.find((n) => has(n, cls) && !n.hidden);
    if (b) b.click();
  }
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
  assert.deepEqual(Object.keys(ko).filter((k) => !/^(week|month|quote)/.test(k)).sort(),
    ['askNo', 'askNote', 'askQuestion', 'askSome', 'askYes', 'doneText', 'glyphDone', 'glyphNo', 'glyphSome', 'glyphYes'].sort(),
    '★23a 새 키 수 = 10(글자 6 + 기호 4)');
});
