/**
 * **지장간 잠금**(2026-09-06 · 지시 `0188` 조건 1 · spec-v2 05장 §1-b).
 *
 * 자 넷:
 *   H1 **본기 12/12 = `BRANCH_EL`** — 새 표가 이미 있는 표와 어긋나면 둘 중 하나가 틀렸다.
 *   H2 **子·卯·酉 중기 없음** — 05장 표의 모양을 값으로.
 *   H3 ★**통근 가산이 子·卯·酉 에서 0** — ⛔**예외 코드 없이** 규칙에서 나오는가(05장 마지막 줄).
 *   H4 ★**계보 갈림이 통근에 닿는 칸은 하나뿐**(亥의 戊) — 나머지 넷은 어느 표를 쓰든 0.
 *
 * ⚠️ **이 잠금이 못 보는 것**: 월률분야 **일수**(세기 · 05장이 안 쓴다) · 지지 십성 확장(L1-b · 안 한다) ·
 *   어느 계보가 「옳은가」(그건 학설 선택이고 감독 자리다 — 여기선 **갈린 칸을 값으로** 들 뿐이다).
 *
 * ⚠️엔진 파일이라 코드에 한글을 안 쓴다(불변 #1).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HIDDEN_STEMS, CHINESE_SHORT_VARIANT, rootElementsOf, isRootedIn } from './hiddenStems.js';
import { STEM_EL, BRANCH_EL } from './saju.js';

/** 子(0) · 卯(3) · 酉(9) — 사정(四正) 중 중기가 없는 셋. 午(6)는 중기 己 가 있다. */
const NO_MID = [0, 3, 9];

test('H1 ★the main hidden stem agrees with BRANCH_EL on all twelve', () => {
  assert.equal(HIDDEN_STEMS.length, 12);
  for (let b = 0; b < 12; b++) {
    assert.equal(STEM_EL[HIDDEN_STEMS[b].main], BRANCH_EL[b], `branch ${b} main stem element`);
  }
});

test('H2 exactly three branches have no middle stem — and they are the ones the table says', () => {
  const none = [];
  for (let b = 0; b < 12; b++) if (HIDDEN_STEMS[b].mid === null) none.push(b);
  assert.deepEqual(none, NO_MID);
  // 여기(餘氣)는 열둘 전부 있다(한국 계보 표) — 중국 요약표와 갈리는 자리다(H4).
  for (let b = 0; b < 12; b++) assert.notEqual(HIDDEN_STEMS[b].residual, null, `branch ${b} residual`);
});

test('H3 ★rooting is zero on 子·卯·酉 — from the rule, not from a branch-name exception', () => {
  /* 05장 §1-b 마지막 줄: 「여기가 본기와 같은 오행이라 통근 가산 0 — 예외 코드 금지」.
   * ⇒ 규칙(중기·여기 중 **본기와 다른 오행**만 본다)이 그 결과를 내야 한다. */
  for (const b of NO_MID) {
    assert.deepEqual(rootElementsOf(b), [], `branch ${b} must offer no rooting element`);
    // 그 이유가 「같은 오행」이라는 것도 값으로 든다.
    assert.equal(STEM_EL[HIDDEN_STEMS[b].residual], BRANCH_EL[b], `branch ${b} residual shares the main element`);
    for (const el of ['wood', 'fire', 'earth', 'metal', 'water']) {
      assert.equal(isRootedIn(el, b), false, `branch ${b} vs ${el}`);
    }
  }
  // 대조군 — 통근이 되는 지지가 실제로 있어야 이 잠금이 공허하지 않다.
  assert.deepEqual(rootElementsOf(2).sort(), ['earth', 'fire'], 'yin offers fire(丙) and earth(戊)');
  assert.equal(isRootedIn('fire', 2), true);
  assert.equal(isRootedIn('water', 2), false);
});

test('H4 ★the lineage fork touches rooting in exactly one cell — 亥 (戊)', () => {
  /* 중국 요약표는 子·卯·午·酉·亥 의 여기를 안 적는다. 그중 넷은 **본기와 같은 오행**이라
   * 어느 표를 쓰든 통근이 0 이다 ⇒ 실제로 갈리는 것은 亥 하나다. 그 수를 값으로 든다. */
  assert.equal(CHINESE_SHORT_VARIANT.length, 5);
  const moved = [];
  for (const { branch, drops } of CHINESE_SHORT_VARIANT) {
    assert.equal(drops, 'residual');
    const withResidual = rootElementsOf(branch);
    // 여기를 뺀 표에서 다시 센다 — 구현을 베끼지 않고 규칙을 다시 적용한다.
    const { main, mid } = HIDDEN_STEMS[branch];
    const mainEl = STEM_EL[main];
    const without = mid === null || STEM_EL[mid] === mainEl ? [] : [STEM_EL[mid]];
    if (JSON.stringify(withResidual) !== JSON.stringify(without)) moved.push(branch);
  }
  assert.deepEqual(moved, [11], 'only 亥 changes what can root');
  assert.equal(isRootedIn('earth', 11), true, 'earth roots in 亥 under the Korean table');
});

test('H5 out-of-range input throws — it does not fall back', () => {
  assert.throws(() => rootElementsOf(12), RangeError);
  assert.throws(() => rootElementsOf(-1), RangeError);
});
