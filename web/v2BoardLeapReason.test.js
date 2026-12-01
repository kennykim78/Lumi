import { afterCoupleCopy } from '../tools/measure/0451-couple-copy-expectations.mjs';
/**
 * v2 보드 렌즈 ② × 윤달 「몰라요」 ∧ 두 후보인 나 — **사유 문장으로 갈음**(판정 `0393 §2-4` C (135) · `0394 §3-3` BD 행).
 *
 * 앞 판: 나를 낀 쌍의 나 쪽 방향이 `null`(합친 트레이스 · 일주 없음)이라 `roleOf` 가 `{role:null, value:null}` 을 냈고,
 *   화면은 그것을 「차 0」으로 읽어 「오늘 이 관계는 어느 한쪽으로 기울지 않았어요.」(사실이 아닌 말)를 세웠다.
 *
 * 자(DOM 0 · 화면 go 핸들러가 부르는 `boardMe` → `allPairs` → `boardLensTexts` → `standsNotText` 를 노드에서 잰다):
 *   LR1 ★두 후보인 나(표본 ≥ 30 날 × 보드 6) — 렌즈 ② = 감독 글자 한 문장(대조군 = 판정서 0393 낫표 · 팩 글자를 팩으로 확인 0) ·
 *       「기울지 않았다」 0 · 밴드 · 신호 · 해석 0 · 렌즈 ①③ 에 그 글자 0.               (MU-BD1 사유 → 일반 안 섬 문장 → 빨강)
 *   LR2 ★양력 · 윤달 확정 · 한 후보 날 · 손으로 짠 차 0 — 사유 문장 0 · 차 0 은 그대로 「기울지 않았다」. (MU-BD2 양력에도 사유 → 빨강)
 *   LR3 ★팩 — 보드 팩에 그 키 하나 · 글자 = 0393 낫표 바이트 동일.
 *
 * ⚠️★**이 자가 못 보는 것**: DOM 렌더(카드 자리 · 옷 — 자리는 같은 `v2-step__body` 줄 하나라 새 꼴 0) · vi(`content/vi/_v2/` 없음 ·
 *   v2Pack 이 ko 하나로 잠금) · 959 쌍 전수(표본만 · 값 샘 0 은 `v2BoardLeapUnknown.test.js` BL1 이 본다) · 시 있는 판 · 다른 날.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { lunarToSolar, lunarMonthInfo } from '../engine/lunar.js';
import { LUNAR_TABLE } from '../locale/kr/lunarTable.js';
import { judgeInputOf } from './lunarJudgeInput.js';
import * as SCREEN from './screens/v2-board-lenses.js';
import * as KEYS from './v2BoardKeys.js';
import { FAVOR_BANDS } from '../engine/yongshin.js';
import { pickQuote } from '../tools/measure/0295-pack-amend.mjs';
import { orderPath } from '../tools/measure/0238-order-copy.mjs';
import { stripComments, stripStrings } from '../tools/strip-strings.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const rd = (n) => JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2', n), 'utf8'));
const STEP = rd('step.json');
const BOARD = rd('board.json');
const WHEN = '2026-10-15';
const pad = (n) => String(n).padStart(2, '0');

/* ★대조군 = 판정서 낫표(화면 밖) — ⛔글자를 시험에 베껴 적지 않는다. */
const OLD_REASON = pickQuote(readFileSync(orderPath('0393'), 'utf8'), '이어진 관계는 볼 수 없어요');
const REASON = afterCoupleCopy('board.roleLeapUnknown', OLD_REASON);
const EVEN = BOARD[KEYS.BOARD_ROLE_EVEN];
if (typeof EVEN !== 'string') throw new Error(`board 팩에 ${KEYS.BOARD_ROLE_EVEN} 키가 없다 — 개명/누락(모르면 터진다)`);

const P = [{ birth: '1990-05-15' }, { birth: '1985-12-24' }, { birth: '2000-01-01' }];
const BOARDS = [[P[0]], [P[1]], [P[2]], [P[0], P[1]], [P[0], P[2]], [P[1], P[2]]];

const TWO = [];
const ONE = [];
for (let y = LUNAR_TABLE.firstYear; y < LUNAR_TABLE.firstYear + LUNAR_TABLE.years.length; y += 1) {
  const info = lunarMonthInfo(LUNAR_TABLE, y);
  if (info.status !== 'ok' || info.leapMonth === null) continue;
  for (let d = 1; d <= 30; d += 1) {
    const r = lunarToSolar(LUNAR_TABLE, { y, m: info.leapMonth, d, leap: null });
    if (r.status !== 'ok') continue;
    (r.dates.length === 2 ? TWO : ONE).push({ lunar: `${y}-${pad(info.leapMonth)}-${pad(d)}`, dates: r.dates });
  }
}
const personOf = (row, leap, hour) => {
  const cal = { cal: 'lunar', lunar: row.lunar, leap };
  const birth = leap === true ? row.dates[1] : row.dates[0];
  return { ...judgeInputOf({ birth, hour, cal }, LUNAR_TABLE), cal };
};
const rowsOf = (me, others) => {
  const pairs = SCREEN.allPairs([SCREEN.boardMe(me), ...others.map((o) => ({ birth: o.birth }))], WHEN);
  return Object.fromEntries(SCREEN.boardLensTexts(STEP, pairs, BOARD).map((r) => [r.lens, r]));
};
/** 카드가 드는 안 섬 · 본문 글자 — 화면 lensCard 가 부르는 그 함수(없으면 빨강으로 운다 · 모듈 오류 아님). */
const cardText = (row) => {
  assert.equal(typeof SCREEN.standsNotText, 'function', '★standsNotText 가 없다 — 카드 글자를 순수 함수로 못 잰다');
  return row.body || SCREEN.standsNotText(row, BOARD);
};

test('LR0 대조군 — 판정서 낫표가 섰고 「기울지 않았다」와 다르다', () => {
  assert.ok(OLD_REASON.startsWith('윤달 생일인지 몰라서'), REASON);
  assert.notEqual(REASON, EVEN);
  assert.equal(TWO.length, 959);
});

test('LR1 ★두 후보인 나 + 렌즈 ② = 사유 문장 한 줄 (표본 ≥ 30 날 × 보드 6)', () => {
  const sample = TWO.filter((_, i) => i % 30 === 0);
  assert.ok(sample.length >= 30, `표본 ${sample.length}`);
  let cells = 0;
  for (const row of sample) {
    const me = personOf(row, null);
    assert.ok(Array.isArray(me.birthCandidates), '★두 후보 표본이 아니다');
    for (const others of BOARDS) {
      const by = rowsOf(me, others);
      assert.equal(by.role.standsNot, 'leapUnknown', `★사유가 안 섰다 — ${row.lunar} · ${by.role.standsNot}`);
      assert.equal(cardText(by.role), REASON, `★렌즈 ② 글자가 사유 문장이 아니다 — ${row.lunar}`);
      assert.equal(by.role.band, null);
      assert.equal(by.role.signal, null);
      assert.equal(by.role.interp, null);
      for (const l of ['pair', 'watch']) {
        assert.equal(JSON.stringify(by[l]).includes(REASON), false, `★렌즈 ${l} 에 사유 문장이 샜다`);
      }
      cells += 1;
    }
  }
  assert.ok(cells >= 180, `셀 ${cells}`);
});

test('LR2 ★양력 · 윤달 확정 · 한 후보 날 — 사유 문장 0 · 차 0 은 「기울지 않았다」 그대로', () => {
  const people = [];
  for (const row of TWO.filter((_, i) => i % 40 === 0)) {
    people.push({ birth: row.dates[1] }, { birth: row.dates[1], hour: 7 });
    for (const leap of [false, true]) for (const hour of [undefined, 7]) people.push(personOf(row, leap, hour));
  }
  for (const row of ONE) people.push(personOf(row, null), personOf(row, null, 7));
  assert.ok(people.length >= 100, `표본 ${people.length}`);
  let n = 0;
  for (const person of people) {
    assert.equal(person.birthCandidates, undefined);
    for (const others of [BOARDS[0], BOARDS[3]]) {
      const by = rowsOf(person, others);
      assert.notEqual(by.role.standsNot, 'leapUnknown', `★양력 · 확정 나에게 사유가 섰다 — ${JSON.stringify(person)}`);
      assert.notEqual(cardText(by.role), REASON);
      n += 1;
    }
  }
  assert.ok(n >= 200, `셀 ${n}`);
  /* ★손으로 짠 차 0(엔진 안 부름) — 사유가 아니라 「기울지 않았다」. */
  const bandFor = (v) => FAVOR_BANDS.find((b) => v >= b.min).band;
  const f = (v) => ({ value: v, band: bandFor(v) });
  const hp = (i, j, ab, ba) => ({ i, j, relation: {
    directional: { aToB: f(ab), bToA: f(ba) }, current: { a: f(1), b: f(1) }, natal: { aToB: { count: 0 }, bToA: { count: 0 } },
  } });
  const zero = Object.fromEntries(SCREEN.boardLensTexts(STEP, [hp(0, 1, 2, 2), hp(0, 2, 1, 1)], BOARD).map((r) => [r.lens, r]));
  assert.equal(zero.role.standsNot, 'zeroDifference');
  assert.equal(cardText(zero.role), EVEN, '★차 0 이 「기울지 않았다」가 아니다');
});

test('LR3 ★보드 팩 — 사유 키 하나 · 글자 = 판정서 낫표 바이트 동일', () => {
  assert.equal(typeof KEYS.BOARD_ROLE_LEAP_UNKNOWN, 'string', '★키 상수가 없다');
  assert.equal(BOARD[KEYS.BOARD_ROLE_LEAP_UNKNOWN], REASON, '★팩 글자가 판정서와 다르다');
  assert.equal(Object.values(BOARD).filter((v) => v === REASON).length, 1);
});

/* ═══ qa-BD 반려(0394 §3-3 BD · verified:false) 채택 — 방향 null 의 원인은 윤달만이 아니다 ═══
 * 절입일 생일 · 시 없음이면 엔진이 그 사람 쪽 방향을 null 로 낸다(용신 불확정). 그 null 은 「나」 의 윤달 사실이 아니다.
 * ⇒ 사유는 **「나」 에게 birthCandidates 가 있다는 입력 사실**로만 선다 — null 이 다른 원인이면 앞 판 문장(차 0) 그대로.
 * (원자료 `_workspace/0394/qa-BD/qaBD-solarTerm.test.js.txt` · `raw-probe-solar.txt` · `raw-probe-other.txt`) */
const roleOfBoard = (me, others) => rowsOf(me, others.map((birth) => ({ birth }))).role;

test('QB1 ★양력 나 · 절입일 · 시 없음 — 사유 문장 0 (앞 판 문장 그대로)', () => {
  for (const birth of ['2020-05-05', '1993-04-05', '2012-04-04']) {
    const row = roleOfBoard({ birth }, ['1990-05-15']);
    assert.notEqual(row.standsNot, 'leapUnknown', `★양력 ${birth} 에 윤달 사유가 섰다`);
    assert.notEqual(cardText(row), REASON);
  }
});

test('QB2 ★양력 나(시 있음) · 상대가 절입일 — 사유 문장 0 (상대 때문에 「나」 윤달을 탓하지 않는다)', () => {
  const row = roleOfBoard({ birth: '1990-05-15', hour: 9 }, ['2020-05-05', '1985-12-24']);
  assert.notEqual(row.standsNot, 'leapUnknown', '★상대의 절입일 때문에 「나」 윤달 사유가 섰다');
  assert.notEqual(cardText(row), REASON);
});

test('QB3 ★윤달 몰라요가 「상대」 쪽이면 — 「나」 에게 사유 0 (사유의 주어는 나다 · 화면은 상대에 후보를 안 넘기지만 규칙을 잠근다)', () => {
  const other = personOf(TWO[0], null);
  assert.ok(Array.isArray(other.birthCandidates), '★두 후보 상대가 아니다');
  const pairs = SCREEN.allPairs([SCREEN.boardMe({ birth: '1990-05-15', hour: 9 }), other], WHEN);
  assert.deepEqual(pairs[0].leapUnknownOf, [1], '★입력 사실이 상대 번호로 안 달렸다');
  const role = SCREEN.boardLensTexts(STEP, pairs, BOARD).find((r) => r.lens === 'role');
  assert.notEqual(role.standsNot, 'leapUnknown', '★상대의 윤달 때문에 「나」 윤달 사유가 섰다');
});

/* ═══ LR4 배선 잠금 — 화면 lensCard 가 standsNotText 를 **실제로** 부르는가(qa-BD MU-Q4: 옛 식으로 되돌려도 초록이었다) ═══
 * 구조로 묻는다: 주석 지움(stripComments) → 문자열 지움(stripStrings) → `function lensCard` 몸 하나를 중괄호로 잘라 호출을 센다.
 * ⚠️못 보는 것: 죽은 코드(if (false) 안 호출) · 호출 결과를 실제로 카드에 붙이는지(그건 DOM — 브라우저 트랙 몫).
 * 대조군(주석 · 문자열 속 언급은 0 · 옛 식은 키 1 · 진짜 호출은 1)이 스캐너가 「말하는 줄」을 안 세는지 잠근다. */
const CALL_RX = /\bstandsNotText\s*\(\s*row\s*,\s*boardPack\s*\)/g;
const KEY_RX = /\bBOARD_ROLE_(?:EVEN|LEAP_UNKNOWN)\b/g;
function bodyOf(code, name) {
  const heads = [...code.matchAll(new RegExp(String.raw`\bfunction\s+` + name + String.raw`\s*\(`, 'g'))];
  if (heads.length !== 1) throw new Error(`${name} 머리 ${heads.length}개 — 1 이어야 한다`);
  const open = code.indexOf('{', code.indexOf(')', heads[0].index));
  let depth = 0;
  for (let k = open; k < code.length; k += 1) {
    if (code[k] === '{') depth += 1;
    else if (code[k] === '}') { depth -= 1; if (depth === 0) return code.slice(open, k + 1); }
  }
  throw new Error(`${name} 몸이 닫히지 않는다`);
}
const scanLensCard = (src) => {
  const body = bodyOf(stripStrings(stripComments(src, 'v2-board-lenses')), 'lensCard');
  return { calls: (body.match(CALL_RX) || []).length, keys: (body.match(KEY_RX) || []).length };
};

test('LR4 ★배선 — lensCard 몸에 standsNotText(row, boardPack) 호출 1 · 안 섬 키 직접 집기 0 (주석·문자열 제외)', (t) => {
  const ctl = (inner) => `function lensCard(row, label, boardPack, watch) {\n${inner}\n}`;
  assert.deepEqual(scanLensCard(ctl('  // const text = row.body || standsNotText(row, boardPack);\n  const text = row.body || null;')), { calls: 0, keys: 0 });
  assert.deepEqual(scanLensCard(ctl("  const s = 'standsNotText(row, boardPack) BOARD_ROLE_EVEN';\n  /* standsNotText(row, boardPack) */")), { calls: 0, keys: 0 });
  assert.deepEqual(scanLensCard(ctl("  const text = row.body || (row.standsNot === 'zeroDifference' ? boardPack[BOARD_ROLE_EVEN] : null);")), { calls: 0, keys: 1 });
  assert.deepEqual(scanLensCard(ctl('  const text = row.body || standsNotText(row, boardPack);')), { calls: 1, keys: 0 });

  const src = readFileSync(join(ROOT, 'web/screens/v2-board-lenses.js'), 'utf8');
  const rawCalls = (bodyOf(src, 'lensCard').match(CALL_RX) || []).length;
  const got = scanLensCard(src);
  t.diagnostic(`lensCard 원문 언급 ${rawCalls} · 주석·문자열 제외 뒤 호출 ${got.calls} · 제외된 언급 ${rawCalls - got.calls} · 안 섬 키 직접 집기 ${got.keys}`);
  assert.equal(got.calls, 1, '★lensCard 가 standsNotText 를 안 부른다 — 카드 글자가 시험이 재는 함수와 갈렸다');
  assert.equal(got.keys, 0, '★lensCard 가 안 섬 문장 키를 직접 집는다 — standsNotText 를 우회한다');
});
