/**
 * **빈 자리 카드 배선 잠금**(2026-08-22 · 지시 `0078` 조건 1ⓓ · 정본 `14c-2`).
 *
 * ★**왜 유닛이 필요한가** — 규칙에 의한 부재는 앞 판에서 **콘텐츠 부재와 같은 모양**이었다:
 *   카드가 그냥 없었다. 화면은 조용히 한 칸 줄어들고, 사용자는 **아무 설명도 못 받는다.**
 *   ⇒ 「후보가 모자라 안 냈다」를 **화면까지** 잇고, 그 연결이 끊기면 여기서 터지게 한다.
 *
 * ⚠️ **이 잠금이 보는 것**: `board.skipped` → 빈 자리 카드 노드 · 문구가 `t()` 경유 ·
 *   있는 카드와 클래스가 다르다. **안 보는 것**: 픽셀·색·실브라우저 배치(배포 스모크).
 */
import { test } from 'node:test';
import {afterW13Copy} from '../tools/measure/0451-w13-copy.mjs';
import {afterW10Copy} from '../tools/measure/0451-w10-copy.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { generateBoard } from '../engine/board.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ko = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
/**
 * `web/i18nClient.js:133` 과 **같은 모양**으로 치환한다(`{name}` → vars).
 * ⚠️★2026-09-03: 앞 판은 `vars` 를 **안 받았다** — 그래서 `{label}`·`{n}` 이 리터럴로 남아
 *   「빈 자리 문구가 실제로 무엇을 말하나」를 **이 잠금이 못 봤다.** 실물을 보게 넓힌다.
 */
const tr = (key, vars) => {
  let v = key.split('.').reduce((n, p) => (n == null ? undefined : n[p]), ko);
  if (v === undefined) return key;
  if (vars && typeof v === 'string') v = v.replace(/\{(\w+)\}/g, (m, n) => (n in vars ? String(vars[n]) : m));
  return v;
};

/* ── 최소 DOM 스텁(ReportView.smoke.test.js 선례) ─────────────────── */
class Node {
  constructor(tag) {
    this.tag = tag; this.className = ''; this._text = ''; this.attrs = {};
    this.children = []; this.dataset = {}; this.style = {}; this._html = '';
  }
  set innerHTML(v) { this._html = v == null ? '' : String(v); }
  get innerHTML() { return this._html; }
  set textContent(v) { this._text = v == null ? '' : String(v); }
  get textContent() { return this._text; }
  setAttribute(k, v) { this.attrs[k] = v; }
  addEventListener() {}
  append(...ns) { for (const n of ns) this.children.push(n); }
  appendChild(n) { this.children.push(n); return n; }
}
globalThis.document = { createElement: (tag) => new Node(tag) };

const { BoardView } = await import('./boardView.js');

const walk = (n, out = []) => { out.push(n); for (const c of n.children) walk(c, out); return out; };
const byClass = (root, cls) => walk(root).filter((n) => String(n.className).split(/\s+/).includes(cls));
const allText = (root) => walk(root).map((n) => n._text).join(' ');

const pack = () => ({
  chemistry: [
    { id: 'b', kind: 'bestMatch', tone: 'positive', template: 'best {A} {B}' },
    { id: 'm', kind: 'mvp', tone: 'positive', template: 'mvp {A}' },
    { id: 'o', kind: 'moodMaker', tone: 'positive', template: 'mood {A}' },
    { id: 'k', kind: 'breaker', tone: 'positive', template: 'break {A}' },
  ],
});
const room = (n, id) => ({
  id,
  members: Array.from({ length: n }, (_, i) => ({
    id: `m${i}`, nickname: `P${i}`, birth: `199${i % 10}-0${(i % 9) + 1}-1${i % 9}`,
  })),
});
/** `BoardView` 호출 규약을 한 곳으로 — 시그니처가 바뀌면 여기 한 줄만 고친다. */
function render(board) {
  return BoardView(board, {
    t: tr,
    title: tr('board.title'),
    shareAll: tr('board.shareAll'),
    empty: tr('board.empty'),
    /* ★2026-09-03 에는 인원 미달 판의 조사 해소에 로케일이 필요했다. 0429 행 7 에서 마커가 폐기돼
     *   지금은 로케일이 화면에 영향이 없다 — 그 사실을 E7 ④ 가 「로케일 있음 == 없음」으로 든다. */
    locale: 'ko',
  });
}

test('E1 후보 0(2인 방) — 빈 자리 카드가 뜨고 문구는 `t()` 경유다', () => {
  const board = generateBoard(room(2, 'r-empty-2'), pack(), { closeFriends: true });
  assert.deepEqual(board.skipped, [{ kind: 'moodMaker', reason: 'no_candidates' }],
    '전제: 엔진이 규칙에 의한 부재를 보고해야 한다');
  const el = render(board);
  /* ★**어느 자리가 비었는지로 본다**(2026-08-24). 앞 판은 「빈 카드 1개」를 셌는데,
   *   집계 카드가 배선되며 **2인 방에는 빈 자리가 둘**이 됐다(지목 카드 · 집계 카드).
   *   ★**개수만 세면 무엇이 빠졌는지 못 읽는다** — 새 자리가 생길 때마다 잠금이 흔들린다. */
  const slots = byClass(el, 'board-card--empty').map((n) => n.dataset.slot).sort();
  assert.deepEqual(slots, ['aggregate', 'moodMaker'],
    `빈 자리: ${slots.join('·')} — 2인 방은 지목 카드도 집계 카드도 못 낸다`);
  const text = allText(el);
  /* ⚠️★2026-09-04(지시 `0176` 조건 4-89) — **여기서 무엇을 보는지가 한 번 바뀌었다.**
   *   앞 판은 「결원 판(`title`/`hint`)이 렌더되나」를 봤다. 그런데 2인 방의 두 빈 자리는
   *   이제 **인원 미달 판**(moodMaker)과 **분포 규칙 판**(aggregate)이라 결원 판이 안 뜬다
   *   (실측 `_workspace/0176/empty-variant-reach.txt` — 결원 판 도달 **0**).
   *   ⇒ ★**단언을 약하게 만들지 않고 「무엇이 떠야 하나」를 바꿔 적는다** — 둘 다 t() 를 지나야 한다. */
  /* ★0429 행 7(R4-14c-2) — 반입본 22e 는 조사 갈래가 없다(「{label} 카드는」 · 마커 `은/는` 폐기).
   *   그래서 i18n 원문 == 화면 문자열이다 — 라벨(`card.moodMaker`)과 n 을 넣어 **통째로** 대조한다. */
  const minFull = tr('board.emptySlot.minTitle', { label: tr('card.moodMaker'), n: 3 });
  assert.ok(text.includes(minFull),
    `정본 14c-2 — 인원 미달 판 제목이 렌더돼야 한다 (찾은 문장: "${minFull}")`);
  assert.ok(text.includes(tr('board.emptySlot.ruleTitle')),
    '정본 14c-2 — 분포 규칙 판 제목이 렌더돼야 한다');
  // ★키가 그대로 새어 나오면 i18n 이 빠진 것이다(t() 폴백이 키를 반환한다).
  assert.equal(text.includes('board.emptySlot'), false, 'i18n 키가 화면에 노출되면 안 된다');
});

test('E2 ★있는 카드와 **다르게** 그려진다 — 같아 보이면 결과로 읽힌다', () => {
  const el = render(generateBoard(room(2, 'r-empty-2b'), pack(), { closeFriends: true }));
  const empty = byClass(el, 'board-card--empty')[0];
  assert.ok(empty, '빈 자리 카드가 있어야 한다');
  // 공유 버튼이 붙으면 안 된다 — 공유할 내용이 없다.
  assert.equal(byClass(empty, 'board-card--tappable').length, 0, '빈 자리는 탭/공유 대상이 아니다');
});

test('E3 ★정상 판에는 빈 자리 카드가 **없다**(오탐 0)', () => {
  for (const n of [3, 5, 6]) {
    const board = generateBoard(room(n, `r-empty-${n}`), pack(), { closeFriends: true });
    assert.deepEqual(board.skipped, [], `n=${n}: 후보가 있으니 skipped 는 비어야 한다`);
    // ★**지목 카드 자리**만 본다 — 집계 카드는 별개 규칙이라 이 판에서 비어도 오탐이 아니다.
    const slots = byClass(render(board), 'board-card--empty').map((x) => x.dataset.slot);
    assert.equal(slots.includes('moodMaker'), false,
      `n=${n}: 후보가 있는데 지목 카드 자리가 비면 오탐이다(빈 자리: ${slots.join('·') || '없음'})`);
  }
});

test('E4 ★★팩 부재는 빈 자리 카드를 만들지 않는다 — 두 부재를 화면도 가른다', () => {
  /* 엔진이 둘을 갈라도(`L3f`) **화면이 뭉개면** 소용이 없다. 여기서 그 끝단을 잠근다. */
  const noTpl = { chemistry: pack().chemistry.filter((c) => c.kind !== 'moodMaker') };
  const board = generateBoard(room(5, 'r-empty-notpl'), noTpl, { closeFriends: true });
  assert.equal(board.cards.find((c) => c.kind === 'moodMaker'), undefined, '전제: 카드가 없다');
  assert.equal(byClass(render(board), 'board-card--empty').length, 0,
    '콘텐츠 부재는 사용자에게 알릴 일이 아니다 — 빈 자리 카드가 뜨면 안 된다');
});

/* ══ 집계 카드(정본 `14c`·`14g`) — 2026-08-24 · 지시 0082 조건 2 ═══════════════════ */

const roomOf = (n, id) => ({
  id,
  members: Array.from({ length: n }, (_, i) => ({
    id: `m${i}`, nickname: `P${i}`, birth: `199${i % 10}-0${(i % 9) + 1}-1${i % 9}`,
  })),
});

test('G1 ★집계 카드 문안은 값(원소 · 수)에서 고른다 — 틀이 `N`·`전체` 로 채워지던 옛 방식은 끝났다(0429 행 6)', () => {
  const board = generateBoard(roomOf(6, 'r-web-agg'), pack(), { closeFriends: true });
  const agg = board.aggregate;
  const el = render(board);
  if (!agg.shown) { assert.ok(true, '이 판은 규칙을 못 넘겼다 — G3 이 그 자리를 본다'); return; }
  const text = allText(el);
  // 부연 = 고유어 수 + 원소별 통째 문장(전수 5×9 는 boardAggregateCopy.test.js B3 이 잠근다).
  assert.ok(text.includes(tr(`board.aggregate.line.${agg.traitKey}`, { count: tr(`board.aggregate.count.${agg.n}`) })),
    `${agg.traitKey}/${agg.n}: 부연이 원소·수에서 안 골라졌다`);
  assert.equal(text.includes('{count}'), false, '자리표시가 화면에 노출되면 안 된다');
  assert.equal(text.includes('board.aggregate'), false, 'i18n 키가 새어 나오면 안 된다');
});

test('G2 ★★문구에 임계값 · 분모를 박지 않는다(조건 2ⓔ · 0429 행 6 — 새 15 키 전부)', () => {
  /* 규칙은 **낼지 말지**만 정한다. 화면이 「둘 이상이어야 해요」처럼 임계를 말하면
   *   ★**규칙이 문구가 되어** 규칙을 바꿀 때 문구까지 따라 바뀌어야 한다(사본이 하나 더 생긴다).
   *   ⚠️숫자 검사는 **아라비아 숫자**만 본다 — 고유어 수(둘~열)는 값이 아니라 말이다(옛 `{n}`·`{total}` 자리표시 잠금은 폐기). */
  const keys = ['board.aggregate.title'];
  for (const e of ['wood', 'fire', 'earth', 'metal', 'water']) keys.push(`board.aggregate.line.${e}`);
  for (let n = 2; n <= 10; n++) keys.push(`board.aggregate.count.${n}`);
  assert.equal(keys.length, 15);
  for (const key of keys) {
    const s = tr(key);
    assert.notEqual(s, key, `${key}: i18n 에 없다`);
    assert.equal(/d/.test(s.replace(/{[a-z]+}/g, '')), false,
      `${key}: 문구에 숫자가 박혀 있다 — 값은 자리표시로만 들어와야 한다`);
    assert.equal(/둘 이상|이상이어야|최소/.test(s), false, `${key}: 문구가 임계값을 말한다`);
  }
});

test('G3 ★규칙을 못 넘기면 빈 자리 카드가 그 자리를 지킨다 — 같은 사건의 두 얼굴', () => {
  const two = generateBoard(roomOf(2, 'r-web-agg-2'), pack(), { closeFriends: true });
  assert.equal(two.aggregate.shown, false, '전제: 2인 방은 규칙을 못 넘긴다');
  const el = render(two);
  assert.ok(byClass(el, 'board-card--empty').length >= 1, '빈 자리 카드가 그 자리를 지켜야 한다');
  assert.equal(byClass(el, 'board-card--aggregate').length, 0, '못 내는데 집계 카드가 뜨면 안 된다');
});

test('G4 뮤테이션 — `aggregate` 를 지우면 두 카드 다 안 뜬다(이 배선이 실제로 일한다)', () => {
  const board = generateBoard(roomOf(6, 'r-web-agg-mut'), pack(), { closeFriends: true });
  const stripped = { ...board, aggregate: null, skipped: [] };
  const el = render(stripped);
  assert.equal(byClass(el, 'board-card--aggregate').length, 0);
  assert.equal(byClass(el, 'board-card--empty').length, 0,
    'aggregate 도 skipped 도 없는데 카드가 뜨면 이 잠금은 아무것도 안 지킨다');
});

test('E5 뮤테이션 — `skipped` 를 지우면 빈 자리 카드가 사라진다(이 배선이 실제로 일한다)', () => {
  const board = generateBoard(room(2, 'r-empty-mut'), pack(), { closeFriends: true });
  const slotsOf = (b) => byClass(render(b), 'board-card--empty').map((x) => x.dataset.slot);
  assert.ok(slotsOf(board).includes('moodMaker'), '전제: 지목 카드 자리가 비어 있다');
  // ★`skipped` 만 비운다 — 집계 카드는 그대로 두고 **이 배선만** 껐을 때 사라지는지 본다.
  const stripped = { ...board, skipped: [] };
  assert.equal(slotsOf(stripped).includes('moodMaker'), false,
    'skipped 를 비웠는데도 그 자리가 뜨면 이 잠금은 아무것도 안 지킨다');
});

/* ── ★0172 조건 1 — 빈 카드가 **왜** 비었는지 말하나 ────────────────────
 * 종전 문구는 사유가 하나뿐이었다: 「빠진 사람이 많은 날엔 건너뛰어요」.
 * 2인 방의 `moodMaker` 는 **결원이 아니라 인원이 3명부터**라 없다 ⇒ 그 hint 가 거짓이었다.
 * ★카드는 그대로 뜬다(E1·E5 가 그것을 잠근다) — 갈리는 것은 **문구**뿐이다. */

test('E6 ★사유가 갈린다 — 인원 미달은 인원 판, 그 밖은 결원 판', () => {
  const board = generateBoard(room(2, 'r-empty-reason'), pack(), { closeFriends: true });
  const empties = byClass(render(board), 'board-card--empty');
  const textOfSlot = (slot) => {
    const n = empties.find((x) => x.dataset.slot === slot);
    return n ? walk(n).map((x) => x._text).filter(Boolean).join(' ') : '';
  };
  const mood = textOfSlot('moodMaker');
  const agg = textOfSlot('aggregate');
  // ① 인원 미달 판: 몇 명부터인지와 지금 몇 명인지를 말한다.
  assert.ok(mood.includes('3명부터'), `moodMaker must state the member threshold — got: ${mood}`);
  assert.ok(mood.includes('2명'), `moodMaker must state the current count — got: ${mood}`);
  assert.equal(mood.includes(tr('board.emptySlot.hint')), false,
    'the shortage hint must not appear on a member-threshold card (it would be false)');
  /* ② ★2026-09-04(`0176` 조건 4-89) — 집계 카드는 **분포 규칙 판**이다.
   *   앞 판은 여기서 결원 판을 단언했는데, 그 자리의 진짜 사유는 「한쪽으로 안 기울었다」지
   *   「빠진 사람이 많다」가 아니다(`0173 §C-89` → `0174 §6ⓐ` 감독 문안). */
  assert.ok(agg.includes(tr('board.emptySlot.ruleTitle')), `aggregate must state the rule reason — got: ${agg}`);
  assert.equal(agg.includes(tr('board.emptySlot.hint')), false,
    'the shortage hint must not appear on the aggregate card either (it would be false)');
  // ★셋이 서로 다른 말을 한다 — 같은 말을 하면 가른 뜻이 없다.
  assert.notEqual(tr('board.emptySlot.minTitle'), tr('board.emptySlot.ruleTitle'));
  assert.notEqual(tr('board.emptySlot.ruleTitle'), tr('board.emptySlot.title'));
});

test('E8 ★결원 판은 지금 **폴백**이다 — 도달 0 이라는 사실을 잠근다', () => {
  /* ⚠️★엔진이 `skipped` 를 내는 자리는 `board.js:265` **한 곳**(moodMaker/no_candidates)뿐이고,
   *   그 조건은 **정확히 2인**일 때만 성립한다 = 항상 `underMin` ⇒ **결원 판은 안 뜬다.**
   *   ★이 사실을 **테스트가 들게** 한다 — 다음 사람이 「결원 문구가 살아 있다」고 오독하지 않게.
   *   ⛔문구는 안 지운다: 새 `skipped` 사유가 생기면 그때 그 판이 산다(그때 이 잠금이 빨개진다). */
  let shortageSeen = 0;
  for (let n = 2; n <= 8; n++) {
    const board = generateBoard(room(n, `r-empty-fallback-${n}`), pack(), { closeFriends: true });
    for (const s of (board.skipped || [])) {
      if (n >= 3 || s.kind !== 'moodMaker') shortageSeen++;
    }
  }
  assert.equal(shortageSeen, 0,
    'a skipped card that is NOT a member-threshold case appeared — the shortage variant is live now, revisit E6');
});

test('E7 ★0429 행 7 — 빈 자리 카드 상태 셋 = 반입본 22e 원문 · 조사 갈래 글자 0 · 제목층에 「판」 0', () => {
  // ① 원문 그대로(반입본 `RC32-V` 22e ② · ③ 의 텍스트 노드) — 정의는 컴프가 가졌고 여기선 그것을 못 박는다.
  assert.equal(ko.board.emptySlot.minTitle, '{label} 카드는 {n}명부터 볼 수 있어요');
  assert.equal(ko.board.emptySlot.minHint, afterW10Copy('i18n/ko.json','board.emptySlot.minHint','지금은 {members}명이에요'));
  assert.equal(ko.board.emptySlot.ruleTitle, afterW13Copy('board.emptySlot.ruleTitle','아직 어느 한쪽으로 기울지 않았어요'));
  assert.equal(ko.board.emptySlot.ruleHint, afterW13Copy('board.emptySlot.ruleHint',afterW10Copy('i18n/ko.json','board.emptySlot.ruleHint','기울면 그때 보여드려요')));
  // ② 조사 갈래 글자 0 — `은/는` 류 마커가 이 객체 어디에도 없다(키 5개 전부).
  for (const [k, v] of Object.entries(ko.board.emptySlot)) {
    for (const marker of ['은/는', '이/가', '을/를', '와/과']) {
      assert.equal(String(v).includes(marker), false, `emptySlot.${k}: 조사 마커 "${marker}" 가 남았다`);
    }
  }
  // ③ 제목층(`minTitle` · `ruleTitle`)에 「판」 0 — 부연층(hint)은 이 시험의 대상이 아니다.
  for (const k of ['minTitle', 'ruleTitle']) {
    assert.equal(ko.board.emptySlot[k].includes('판'), false, `emptySlot.${k}: 제목층에 「판」이 있다`);
  }
  // ④ 화면 = 원문 — 로케일을 주든 안 주든 같다(해소할 마커가 없으니 `applyLocaleText` 가 낄 자리가 없다).
  const board = generateBoard(room(2, 'r-empty-josa'), pack(), { closeFriends: true });
  const slotText = (root, slot) => {
    const n = byClass(root, 'board-card--empty').find((x) => x.dataset.slot === slot);
    return n ? walk(n).map((x) => x._text).filter(Boolean).join(' | ') : '';
  };
  const bare = BoardView(board, {
    t: tr, title: tr('board.title'), shareAll: tr('board.shareAll'), empty: tr('board.empty'),
  });
  assert.equal(slotText(render(board), 'moodMaker'), slotText(bare, 'moodMaker'));
  assert.ok(slotText(render(board), 'moodMaker').endsWith(
    `${tr('card.moodMaker')} 카드는 3명부터 볼 수 있어요 | ${afterW10Copy('i18n/ko.json','board.emptySlot.minHint','지금은 {members}명이에요').replace('{members}','2')}`), '인원 미달 판 화면 문장');
  assert.ok(slotText(render(board), 'aggregate').endsWith(afterW13Copy('board.emptySlot.ruleTitle','아직 어느 한쪽으로 기울지 않았어요')+' | '+afterW13Copy('board.emptySlot.ruleHint',afterW10Copy('i18n/ko.json','board.emptySlot.ruleHint','기울면 그때 보여드려요'))),
    '분포 규칙 판 화면 문장');
});

test('H1 ★집계 빈 자리 카드는 머리 라벨을 「최고의 케미」 로 달지 않는다 — 모르는 종류는 빈 라벨(폴백 금지) · 아는 종류는 그대로', () => {
  const board = generateBoard(room(2, 'r-agg-label'), pack(), { closeFriends: true });
  const empties = byClass(render(board), 'board-card--empty');
  const labelOfSlot = (slot) => {
    const n = empties.find((x) => x.dataset.slot === slot);
    assert.ok(n, `${slot} 빈 자리 카드가 있어야 한다(전제)`);
    return byClass(n, 'board-card__label').map((x) => x._text || '').join('');
  };
  /* ★0431 §3 ⓘ — 빈 라벨(점 하나만 남던 것)에서 **명시 키** 「모임 성향」 으로. kindLabeler 폴백은 여전히 금지다(아래 H3). */
  assert.equal(labelOfSlot('aggregate'), tr('board.aggregate.label'), '집계 빈 카드 머리 라벨 = 모임 성향(명시 키)');
  assert.equal(tr('board.aggregate.label'), '모임 성향', '반입본 22c·22d 글자');
  assert.notEqual(labelOfSlot('aggregate'), tr('card.bestMatch'));
  assert.equal(labelOfSlot('moodMaker'), tr('card.moodMaker'), '대조군: 아는 종류의 라벨은 그대로다');
});

test('H2 ★채워진 집계 카드에도 같은 라벨 행(모임 성향)이 있다 — 제목 위 · 아이콘 0', () => {
  let board = null;
  for (let n = 4; n <= 10 && !board; n++) {
    for (let k = 0; k < 40 && !board; k++) {
      const b = generateBoard(roomOf(n, `r-agg-fill-${n}-${k}`), pack(), { closeFriends: true });
      if (b.aggregate && b.aggregate.shown) board = b;
    }
  }
  assert.ok(board, '전제: 집계가 공개되는 판이 있어야 한다');
  const card = byClass(render(board), 'board-card--aggregate')[0];
  assert.ok(card, '채워진 집계 카드가 있어야 한다');
  assert.deepEqual(byClass(card, 'board-card__label').map((x) => x._text), [tr('board.aggregate.label')]);
  assert.equal(byClass(card, 'board-card__emoji').length, 0, '아이콘 0(22d 타일 꼴 — 라벨 + 제목)');
  assert.equal(card.children[0].className, 'board-card__head', '라벨 행이 맨 위다');
});

test('H3 ★kindLabeler 폴백 금지 유지 — 모르는 종류(예: aggregate)를 labelOf 로 물으면 빈 라벨이다', () => {
  const src = readFileSync(join(ROOT, 'web/boardView.js'), 'utf8');
  assert.match(src, /KIND_KEY\[kind\] \? t\(KIND_KEY\[kind\]\) : ''/, 'kindLabeler 는 모르는 종류에 빈 문자열을 낸다');
  assert.equal(/KIND_KEY\s*=\s*\{[^}]*aggregate/.test(src), false, 'aggregate 를 KIND_KEY 에 넣어 폴백/라벨을 우회하지 않는다');
});
