/**
 * 보드 면 뼈대 잠금 — ★**가볍게**(`0278` §4 꼬리 · 판정 `0282` §3).
 *
 * ★**대조군은 화면 밖이다**(상수 ⑩): 키는 **재료표**에서 다시 계산하고, 글자는 **디스크 팩** 바이트이며,
 *   ★순위 규칙은 **손으로 짠 쌍**(엔진을 안 부른 인공 값)으로 **정의대로 다시 계산**해서 댄다 —
 *   ⛔구현을 베끼면 「같은 코드로 같은 답」이라 0 을 잠근다.
 *
 * ⚠️★**이 자가 못 보는 것**: 09장 §4 의 규칙이 **옳은지**(그건 감독 자리) · 렌즈 밴드(규칙이 없다).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { material } from '../tools/measure/0234-step-material.mjs';
/* ★★**박아 둔 판본을 내렸다**(2026-09-22 · `0288` ③) — 팩이 **지금 장의 주소**로 옮겨 왔다
   (보드 렌즈 키가 실제로 다섯·열 칸 당겨졌고, 화면이 집는 **글자는 전후 바이트 동일**이다). */
import { keysOf } from '../tools/measure/0214-copy-budget.mjs';
import { FAVOR_BANDS } from '../engine/yongshin.js';
import {
  BOARD_LENSES, BOARD_BANDS, Q_BOARD, BOARD_PAIR, BOARD_ROLE, BOARD_WATCH,
  BOARD_SIGNAL, BOARD_INTERP, topPair, myPair, roleOf, watchPairs,
  BOARD_PACK, BOARD_PAIR_NONE,
} from './v2BoardKeys.js';
import { boardLensTexts, allPairs } from './screens/v2-board-lenses.js';
import { SKELETON_TEMPS } from './skeletonTemp.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
/* ★보드 팩 — 이 회차에 선 문구 하나(`0286` §1-ⓒ). 이름은 코드가 아니라 `BOARD_PACK` 에서 온다. */
const BOARD_PACK_JSON = JSON.parse(
  readFileSync(join(ROOT, `content/ko/_v2/${BOARD_PACK}.json`), 'utf8'),
);
const SCREEN = readFileSync(join(ROOT, 'web/screens/v2-board-lenses.js'), 'utf8');

/** 손으로 짠 쌍 — ⛔엔진을 안 부른다(규칙만 잰다). */
const pair = (i, j, aToB, bToA, curA, curB, natalA = 0, natalB = 0) => ({
  i,
  j,
  relation: {
    directional: { aToB: { value: aToB, band: 'neutral' }, bToA: { value: bToA, band: 'neutral' } },
    current: { a: { value: curA }, b: { value: curB } },
    natal: { aToB: { count: natalA }, bToA: { count: natalB } },
  },
});

function fromMaterial() {
  const table = material(400).table;
  const keys = keysOf().filter((k) => k.startsWith('step.'));
  assert.equal(table.length, keys.length, '★재료표와 키가 같은 장으로 편 것이 아니다');
  const rows = table.map((r, i) => ({ slot: String(r.slot), name: String(r.name), key: keys[i] }));
  return (slot, nameEnds) => {
    const hit = rows.filter((r) => r.slot === slot && (nameEnds === null || r.name.endsWith(nameEnds)));
    assert.equal(hit.length, 1, `재료표에서 ${slot}${nameEnds ? ' · ' + nameEnds : ''} 이 ${hit.length} 건`);
    return hit[0].key;
  };
}

test('D1 ★★질문 셋이 **board 칸**이다 — ⛔today 칸을 빌리지 않았다', () => {
  const find = fromMaterial();
  assert.equal(Q_BOARD.pair, find('{q1}', 'board'), '{q1}·board 가 다르다');
  assert.equal(Q_BOARD.role, find('{q2}', 'board'), '{q2}·board 가 다르다');
  assert.equal(Q_BOARD.watch, find('{q3}', 'board'), '{q3}·board 가 다르다');
  /* ★today 칸과 **다른 키**여야 한다 — 같으면 면이 안 갈린 것이다. */
  for (const slot of ['{q1}', '{q2}', '{q3}']) {
    assert.notEqual(find(slot, 'board'), find(slot, 'today'), `★${slot} 의 두 면이 같은 키다`);
  }
});

test('D2 ★★렌즈 글자 다섯과 신호·해석 서른이 재료표와 같다', () => {
  const find = fromMaterial();
  assert.equal(BOARD_PAIR, find('{boardPair}', null));
  assert.equal(BOARD_ROLE.give, find('{boardRole}', '주는 쪽'));
  assert.equal(BOARD_ROLE.receive, find('{boardRole}', '받는 쪽'));
  assert.equal(BOARD_WATCH.yes, find('{boardWatch}', '있다'));
  assert.equal(BOARD_WATCH.no, find('{boardWatch}', '없다'));
  BOARD_LENSES.forEach((lens, idx) => {
    for (const band of BOARD_BANDS) {
      const tail = `보드 렌즈 ${idx + 1} · ${band}`;
      assert.equal(BOARD_SIGNAL[lens][band], find('{signal}', tail), `{signal}·${tail}`);
      assert.equal(BOARD_INTERP[lens][band], find('{interp}', tail), `{interp}·${tail}`);
    }
  });
  assert.deepEqual([...BOARD_BANDS], FAVOR_BANDS.map((b) => b.band), '★밴드가 엔진과 갈렸다');
});

test('D3 ★★1위 쌍 — 「둘 다 0 이상」을 거르고 · current 합 최대 · 동점이면 natal · 그래도 동점이면 입력 순', () => {
  /* ⓐ 한 방향이 음수면 **후보가 아니다** — current 합이 제일 커도 진다. */
  const a = topPair([pair(0, 1, -1, 5, 9, 9), pair(0, 2, 1, 1, 1, 1)]);
  assert.deepEqual([a.pair.i, a.pair.j], [0, 2], '★음수 방향이 있는 쌍을 골랐다');
  /* ⓑ current 합이 큰 쪽. */
  const b = topPair([pair(0, 1, 0, 0, 1, 1), pair(0, 2, 0, 0, 2, 1)]);
  assert.deepEqual([b.pair.i, b.pair.j], [0, 2], '★current 합이 큰 쪽을 안 골랐다');
  /* ⓒ current 동점이면 natal 합이 큰 쪽. */
  const c = topPair([pair(0, 1, 0, 0, 1, 1, 1, 1), pair(0, 2, 0, 0, 1, 1, 3, 0)]);
  assert.deepEqual([c.pair.i, c.pair.j], [0, 2], '★동점에서 natal 을 안 봤다');
  /* ⓓ 둘 다 동점이면 **입력 순**(앞) — ⛔정렬이 뒤집지 않는다. */
  const d = topPair([pair(0, 1, 0, 0, 1, 1, 2, 2), pair(0, 2, 0, 0, 1, 1, 2, 2)]);
  assert.deepEqual([d.pair.i, d.pair.j], [0, 1], '★동점인데 입력 순이 아니다');
  /* ⓔ 후보가 하나도 없으면 **없다고 말한다**(⛔아무나 고르지 않는다). */
  const none = topPair([pair(0, 1, -1, -1, 9, 9)]);
  assert.equal(none.pair, null, '★후보가 없는데 하나를 골랐다');
  assert.match(none.why, /silent/, '★왜 없는지를 안 말한다');
});

test('D4 ★★역할은 **렌즈 ① 이 고른 그 쌍**에서 난다 — `sign(aToB − bToA)`(09장 §4 꼬리 · `0284`)', () => {
  /* ⚠️★앞 판은 「낀 쌍들의 **합**」이었다(장의 첫 문장). 그런데 팩 글자는 「**이 사이**에서는…」으로
     **한 쌍**을 말한다 ⇒ 감독이 **글자를 정본으로** 삼고 규칙을 좁혔다(`0283 감독칸결함:` → `0284 §1-ⓖ`).
     ⇒ 이 잠금도 축을 바꾼다: 입력은 **쌍 하나**이고, 두 방향의 **차**가 부호를 만든다. */
  assert.deepEqual(roleOf(pair(0, 1, 5, 1, 0, 0)), { role: 'give', value: 4 });
  assert.deepEqual(roleOf(pair(0, 1, 1, 5, 0, 0)), { role: 'receive', value: -4 });
  /* ⛔차가 **정확히 0** 이면 문장이 서지 않는다(팩 갈래가 둘뿐이라 자리가 없다 · 규약 7). */
  assert.deepEqual(roleOf(pair(0, 1, 2, 2, 0, 0)), { role: null, value: 0 });
  /* ★고를 쌍이 없으면(n = 1) 이 렌즈도 없다. */
  assert.deepEqual(roleOf(null), { role: null, value: null });
  /* ★★**가로지르는 합과 다른 답이 나오는 판**으로 둘을 가른다 — 안 그러면 규칙을 바꾼 것이 안 보인다.
     0 번의 낀 쌍 합은 +3 −1 = **+2(주는 쪽)** 인데, 1위 쌍 하나만 보면 **−1(받는 쪽)** 이다. */
  const topOnly = pair(0, 2, -1, 0, 0, 0);
  assert.equal(roleOf(topOnly).role, 'receive', '★한 쌍 규칙이 아니다 — 합으로 돌아갔다');
});

test('D4-b ★★렌즈 ② 의 쌍은 **「내가 낀 쌍」**이다 — 1위 쌍이 남들끼리여도 주어가 나다(09장 §4 · `0288`)', () => {
  /* ★★**이 자가 막는 것**: 화면이 「**내가** 주는 쪽」이라고 말하면서 **내가 없는 쌍**을 가리키는 것.
     ⇒ 대조군은 **손으로 짠 쌍**이다(엔진 0) — 1위 쌍과 내 쌍이 **갈리는 판**을 만든다. */
  const pairs = [
    pair(0, 1, 3, 1, 0, 0),      // 나(0)가 낀 쌍 — current 합 0
    pair(0, 2, 1, 2, 1, 0),      // 나(0)가 낀 쌍 — current 합 1 ⇒ 내 쌍은 이것
    pair(1, 2, 4, 4, 5, 5),      // 남들끼리 — current 합 10 ⇒ 1위 쌍은 이것
  ];
  assert.deepEqual([topPair(pairs).pair.i, topPair(pairs).pair.j], [1, 2], '★픽스처가 어긋났다 — 1위가 남들 쌍이 아니다');
  const mine = myPair(pairs).pair;
  assert.deepEqual([mine.i, mine.j], [0, 2], '★내가 낀 쌍을 안 골랐다');
  assert.equal(roleOf(mine).role, 'receive', '★내 쌍의 방향 차가 아니다');
  /* ⛔1위 쌍으로 고르면 **다른 답**이 난다 — 그래야 이 잠금이 규칙 변경을 실제로 든다. */
  assert.equal(roleOf(topPair(pairs).pair).role, null, '★대조가 죽었다 — 두 규칙이 같은 답을 낸다');
  /* ★「둘 다 0 이상」 조건은 **없다** — 내가 낀 쌍이 음수여도 고른다(역할은 순위가 아니다). */
  const allNegative = [pair(0, 1, -1, -3, 0, 0)];
  assert.equal(topPair(allNegative).pair, null, '★픽스처가 어긋났다 — 후보 0 이 아니다');
  assert.equal(myPair(allNegative).pair, allNegative[0], '★후보 0 인데 내 쌍을 못 고른다');
  /* ★나를 안 낀 쌍뿐이면(n = 1 은 보드가 아니다) `null` — ⛔남의 쌍으로 때우지 않는다. */
  assert.equal(myPair([pair(1, 2, 3, 1, 0, 0)]).pair, null, '★남의 쌍을 내 쌍이라고 한다');
});

test('D5 ★★주의할 조합은 **둘 다 음수**인 쌍 · 없으면 「없다」를 말한다(09장 §4)', () => {
  assert.equal(watchPairs([pair(0, 1, -1, -1, 0, 0)]).length, 1);
  /* 한쪽만 음수면 아니다 — 그 갈래가 없으면 위 단언이 「전부 걸린다」를 잠근다. */
  assert.equal(watchPairs([pair(0, 1, -1, 1, 0, 0), pair(0, 2, 0, -3, 0, 0)]).length, 0);
});

test('D6 ★★렌즈 셋의 글자가 **디스크 팩 값**과 바이트 동일 · 「없다」도 **말한다**', () => {
  /* 모든 방향이 0 이상 ⇒ 1위 쌍이 서고, 주의할 조합은 **없다**. */
  const pairs = [pair(0, 1, 2, 1, 3, 1, 4, 4), pair(0, 2, 1, 1, 1, 1, 1, 1), pair(1, 2, 0, 0, 0, 0, 0, 0)];
  const rows = boardLensTexts(PACK, pairs);
  assert.deepEqual(rows.map((r) => r.lens), [...BOARD_LENSES], '★렌즈 차례가 09장 §1 과 다르다');
  assert.equal(rows[0].q, PACK[Q_BOARD.pair]);
  assert.equal(rows[0].body, PACK[BOARD_PAIR], '★1위 쌍 글자가 팩 값이 아니다');
  assert.deepEqual(rows[0].pair, [0, 1], '★1위 쌍이 규칙대로가 아니다');
  assert.equal(rows[1].body, PACK[BOARD_ROLE.give], '★역할 글자가 팩 값이 아니다');
  /* ★빈 자리를 **말로** 채우는 것이 규칙이다 — 카드가 사라지지 않는다. */
  assert.equal(rows[2].body, PACK[BOARD_WATCH.no], '★주의할 조합이 없는데 「없다」를 안 말한다');
  assert.equal(rows[2].watch, 0);
  /* 양성 대조 — 있으면 **있다** 쪽으로 간다. */
  const withWatch = boardLensTexts(PACK, [...pairs, pair(0, 3, -2, -2, 0, 0)]);
  assert.equal(withWatch[2].body, PACK[BOARD_WATCH.yes], '★주의할 조합이 있는데 「없다」를 말한다');
});

test('D7 ★★가장자리 둘이 **다 규칙이 됐다** — 후보 0 은 「없다」를 말하고, 차 0 은 안 선다', () => {
  /* ⓐ ★★**후보 0 인 날의 렌즈 ①**(2026-09-22 · 09장 §4 꼬리 · `0286` §1-ⓒ · 감독 승인 문구):
     앞 판은 표지(`boardRules`)였고 이제 **「없다」를 말한다** ⇒ 임시가 내려갔다.
     ⛔글자는 **팩에서** 온다(바이트 동일 — `D10`). */
  const none = boardLensTexts(PACK, [pair(0, 1, -1, -3, 0, 0)], BOARD_PACK_JSON);
  assert.equal(none[0].body, BOARD_PACK_JSON[BOARD_PAIR_NONE], '★후보 0 인데 「없다」를 안 말한다');
  assert.equal(none[0].pairNone, true);
  assert.equal(none[0].unruled, null, '★규칙이 된 자리를 임시로 셌다');
  /* ★★**그런데 렌즈 ② 는 선다**(2026-09-22 · 09장 §4 개정 · `0288`) — 쌍이 「내가 낀 쌍」이라
     **후보가 0 이어도 고를 쌍이 있다**. ⚠️앞 회차의 기대(`noTopPair`)는 이제 **틀린 기대**다. */
  assert.equal(none[1].body, PACK[BOARD_ROLE.give], '★후보 0 인데 역할이 안 선다');
  assert.deepEqual(none[1].pair, [0, 1], '★역할이 가리키는 쌍이 내 쌍이 아니다');
  assert.equal(none[1].standsNot, null, '★서는데 안 선다고 적었다');
  /* ⓑ ★**규칙대로 안 서는 자리** — 1위 쌍의 두 방향 차가 정확히 0(`0284` §1-ⓖ). */
  const zero = boardLensTexts(PACK, [pair(0, 1, 2, 2, 3, 3), pair(0, 2, 1, 1, 0, 0)]);
  assert.equal(zero[1].body, null, '★차가 0 인데 주는/받는 중 하나를 골랐다');
  assert.equal(zero[1].unruled, null, '★규칙대로 안 서는 것을 임시로 셌다');
  assert.equal(zero[1].standsNot, 'zeroDifference');
});

test('D8 ★쌍은 **입력 순서 그대로** 만들어진다 — 09장 §4 의 「입력 순」이 여기 기댄다', () => {
  const people = [{ birth: '1990-05-17', hour: 10 }, { birth: '1985-12-24' }, { birth: '1993-11-02' }];
  const pairs = allPairs(people, '2026-01-02');
  assert.deepEqual(pairs.map((p) => [p.i, p.j]), [[0, 1], [0, 2], [1, 2]], '★쌍 차례가 입력 순이 아니다');
  assert.equal(pairs.length, 3, '★n(n−1)/2 가 아니다');
  for (const p of pairs) assert.ok(p.relation.directional, '★관계가 안 실렸다');
});

test('D9 ★★임시 넷이 목록에 있고 화면에 표지로 서 있다 · ⛔새 문구 0', () => {
  const board = SKELETON_TEMPS.filter((t) => t.face === 'board');
  /* ★5 → **4**(2026-09-22 · `0286` §1-ⓒ): `boardRules` 가 내려갔다(후보 0 도 규칙이 됐다).
     ★4 → **2**(2026-09-23 · `0293` · 7판 7g): `boardTarget`(구성원 칸 글자) · `boardNames`(쌍 이름)가 내려갔다.
     ⛔남은 둘은 **7판에 없는 칸**이다 — 면 제목·시작 버튼(`boardChrome`) · 렌즈 밴드(`boardLensBand`). */
  assert.equal(board.length, 2, `★보드 면 임시가 ${board.length} — 목록과 화면을 같이 고쳐라`);
  for (const t of board) assert.ok(SCREEN.includes(t.id), `★${t.id}: 목록에 있는데 화면에 표지가 없다`);
  const code = SCREEN
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
  /* ★★내려간 임시는 **표지를 세우는 줄**로 묻는다 — ⛔글자 훑기로 물으면 **주석이 걸린다**
     (「내려갔다」고 적은 그 주석이 첫 판에서 빨갛게 울었다 · 「말하는 줄 ≠ 하는 줄」의 또 한 얼굴). */
  for (const gone of ['boardRules', 'boardTarget', 'boardNames']) {
    assert.equal(new RegExp(`mark\\(\\s*'${gone}'`).test(code), false, `★내려간 임시 ${gone} 의 표지가 화면에 남았다`);
  }
  const strings = code.match(/'[^']*'|"[^"]*"|`[^`]*`/g) || [];
  assert.deepEqual(strings.filter((s) => /[가-힣]/.test(s)), [], '★화면이 한글을 직접 들고 있다');
  assert.ok(strings.length >= 15, `★문자열 ${strings.length} 개 — 훑기가 비었다`);
});

test('D10 ★★후보 0 문구가 **09장 §4 글자와 바이트 동일**(감독 승인분 · `0286` §1-ⓒ)', () => {
  /* ★대조군은 **장**이다(상수 ⑩) — 팩을 팩으로 확인하지 않는다. 장이 한 자라도 바뀌면 운다. */
  const ch09 = readFileSync(join(ROOT, '.Lumi_doc/spec-v2/09-domain-experience-projection.md'), 'utf8');
  const quoted = (ch09.match(/「(오늘 먼저 움직이는 사이는 없어요\.)」/) || [])[1];
  assert.ok(quoted, '★09장 §4 에서 승인 문구를 못 찾았다 — 장이 움직였다');
  assert.equal(BOARD_PACK_JSON[BOARD_PAIR_NONE], quoted, '★팩 글자가 장과 다르다');
  /* ⛔팩에 **군더더기 키**가 없다 — 이 회차에 허용된 새 문구는 **이 한 줄**이다. */
  assert.deepEqual(Object.keys(BOARD_PACK_JSON), [BOARD_PAIR_NONE], '★보드 팩에 다른 것이 들었다');
  /* ★그 날 `{signal}`·`{interp}` 는 렌즈 ① 에 **안 선다**(규약 7) — 표지도 안 단다. */
  assert.match(SCREEN, /if \(!row\.pairNone\)/, '★후보 0 인 날에도 신호·해석 표지를 단다');
});
