/**
 * **십성 잠금**(2026-09-06 · 지시 `0186` 조건 2 · spec-v2 04장 §2).
 *
 * ★**구현을 베끼지 않는다.** 이 파일이 기대값을 `sipseongOf` 로 다시 만들면
 *   「같은 코드로 같은 답」이라 **0 을 잠근다**(CLAUDE.md 규율). ⇒ 자를 셋 쓴다:
 *
 *   T1 **바깥 앵커** — 명리 통용표의 갑·을 일간 두 줄(20칸)을 **손으로 박아** 대조한다.
 *   T2 **구조 불변식** — 100칸 전수: 한 줄에 10종이 **정확히 한 번씩**(전단사) · 대각선은 비견 ·
 *      겁재는 인덱스 짝(`dayStem ^ 1`) — 표를 안 베끼고도 전수를 가른다.
 *   T3 **대칭** — 식신 ↔ 편인 · 상관 ↔ 정인 · 편재 ↔ 편관 · 정재 ↔ 정관(생/극의 방향을 뒤집으면 짝이 나온다).
 *
 * ⚠️ **이 잠금이 못 보는 것**: 지장간 **중기·여기**(이 회차 0 · L1-b) · 십성의 **뜻·문구**(콘텐츠 팩) ·
 *   소비처(아직 0 — `sajuProfile.tenGods` 로 얹기만 했다).
 *
 * ⚠️엔진 파일이라 코드에 한글을 안 쓴다(불변 #1).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SIPSEONG_KEYS, BRANCH_MAIN_STEM, sipseongOf, sipseongOfBranch, tenGodsOf, isYangStem,
} from './sipseong.js';
import { STEM_EL, BRANCH_EL, sajuProfile } from './saju.js';

/** ★바깥 앵커 — 통용표의 두 줄. 인덱스 = 상대 천간 0..9(갑을병정무기경신임계). */
const ANCHOR = {
  // 갑(양목) 일간
  0: ['bigyeon', 'geopjae', 'siksin', 'sanggwan', 'pyeonjae', 'jeongjae', 'pyeongwan', 'jeonggwan', 'pyeonin', 'jeongin'],
  // 을(음목) 일간 — 같은 오행인데 음양이 뒤집혀 정/편이 전부 반대로 간다
  1: ['geopjae', 'bigyeon', 'sanggwan', 'siksin', 'jeongjae', 'pyeonjae', 'jeonggwan', 'pyeongwan', 'jeongin', 'pyeonin'],
};

test('T1 ★two canonical rows match the classical table, cell by cell', () => {
  for (const [day, row] of Object.entries(ANCHOR)) {
    for (let other = 0; other < 10; other++) {
      assert.equal(sipseongOf(Number(day), other), row[other],
        `dayStem ${day} vs stem ${other}`);
    }
  }
});

test('T2 ★all 100 cells — every row is a bijection onto the ten keys', () => {
  assert.equal(SIPSEONG_KEYS.length, 10);
  assert.equal(new Set(SIPSEONG_KEYS).size, 10, 'keys must be distinct');
  let cells = 0;
  for (let day = 0; day < 10; day++) {
    const row = [];
    for (let other = 0; other < 10; other++) { row.push(sipseongOf(day, other)); cells++; }
    assert.deepEqual([...row].sort(), [...SIPSEONG_KEYS].sort(),
      `dayStem ${day}: each of the ten must appear exactly once`);
    // 대각선 = 비견(자기와 같은 글자) · 겁재 = 같은 오행 다른 음양 = 인덱스 짝.
    assert.equal(row[day], 'bigyeon', `dayStem ${day} diagonal`);
    assert.equal(row[day ^ 1], 'geopjae', `dayStem ${day} sibling`);
  }
  assert.equal(cells, 100, 'the grid is 10 x 10');
});

test('T3 ★symmetry — reversing the pair swaps generate/control roles', () => {
  const MIRROR = {
    siksin: 'pyeonin', pyeonin: 'siksin',
    sanggwan: 'jeongin', jeongin: 'sanggwan',
    pyeonjae: 'pyeongwan', pyeongwan: 'pyeonjae',
    jeongjae: 'jeonggwan', jeonggwan: 'jeongjae',
    bigyeon: 'bigyeon', geopjae: 'geopjae',
  };
  for (let a = 0; a < 10; a++) {
    for (let b = 0; b < 10; b++) {
      assert.equal(sipseongOf(b, a), MIRROR[sipseongOf(a, b)], `pair ${a},${b}`);
    }
  }
});

test('T4 ★yin/yang decides jeong vs pyeon — and nothing else does', () => {
  /* 「정/편은 음양이 다름/같음」이 규칙이다. 음양만 뒤집힌 짝(인덱스 ^1)이 **늘 반대 칸**이어야 한다. */
  const PAIRS = [['siksin', 'sanggwan'], ['pyeonjae', 'jeongjae'], ['pyeongwan', 'jeonggwan'], ['pyeonin', 'jeongin']];
  for (let day = 0; day < 10; day++) {
    for (let other = 0; other < 10; other++) {
      const a = sipseongOf(day, other);
      const b = sipseongOf(day, other ^ 1);
      const pair = PAIRS.find((p) => p.includes(a));
      if (!pair) continue;   // 비견/겁재는 같은 오행 축이라 위 T2 가 본다
      assert.equal(b, pair[0] === a ? pair[1] : pair[0], `dayStem ${day}: ${other} vs ${other ^ 1}`);
    }
  }
});

test('T5 ★the main-stem table agrees with BRANCH_EL on all twelve — and differs in yin/yang on exactly four', () => {
  /* 본기 표는 **새 표**다 ⇒ 이미 있는 표(`BRANCH_EL`)와 오행이 어긋나면 둘 중 하나가 틀렸다.
   * 그리고 「인덱스 짝/홀」로 음양을 보던 순진한 방식과 **어디서 갈리는지**를 값으로 못 박는다 —
   * 안 박으면 다음 사람이 조용히 인덱스 방식으로 되돌리고 정/편이 네 지지에서 뒤집힌다. */
  assert.equal(BRANCH_MAIN_STEM.length, 12);
  for (let b = 0; b < 12; b++) {
    assert.equal(STEM_EL[BRANCH_MAIN_STEM[b]], BRANCH_EL[b], `branch ${b} element`);
  }
  const differ = [];
  for (let b = 0; b < 12; b++) if (isYangStem(BRANCH_MAIN_STEM[b]) !== (b % 2 === 0)) differ.push(b);
  assert.deepEqual(differ, [0, 5, 6, 11], 'ja, sa, o, hae are the four where index parity lies');
});

test('T6 ★tenGodsOf — seven slots with an hour, five without; the day stem is the reference, not a slot', () => {
  const p4 = sajuProfile('1993-05-21', 9);
  const g4 = tenGodsOf(p4.pillars);
  assert.equal(g4.day.stem, null, 'the day stem is the yardstick — it has no ten-god of its own');
  const slots = [g4.year.stem, g4.year.branch, g4.month.stem, g4.month.branch, g4.day.branch,
    g4.hour.stem, g4.hour.branch];
  assert.equal(slots.length, 7);
  for (const s of slots) assert.ok(SIPSEONG_KEYS.includes(s), `unknown key ${s}`);

  const g3 = tenGodsOf(sajuProfile('1993-05-21').pillars);
  assert.equal(g3.hour, undefined, 'no hour pillar -> no hour ten-gods');
  assert.equal(Object.keys(g3).length, 3);
  // 3주/4주에서 **겹치는 다섯 칸은 같아야 한다** — 시주가 앞 칸을 흔들면 그건 결함이다.
  assert.deepEqual({ year: g3.year, month: g3.month, day: g3.day },
    { year: g4.year, month: g4.month, day: g4.day });
});

test('T7 ★sajuProfile carries tenGods — and it is the same as computing it from the pillars', () => {
  for (const [b, h] of [['1993-05-21', undefined], ['1993-05-21', 9], ['1980-11-20', 3]]) {
    const p = sajuProfile(b, h);
    assert.deepEqual(p.tenGods, tenGodsOf(p.pillars), `${b} @${h}`);
  }
  // 하나는 값으로 못 박는다 — 1993-05-21 은 임인일(壬寅) 이라 일간 = 임(8).
  const p = sajuProfile('1993-05-21');
  assert.equal(p.pillars.day[0], 8);
  assert.equal(p.tenGods.year.stem, sipseongOf(8, p.pillars.year[0]));
  assert.equal(p.tenGods.day.branch, sipseongOfBranch(8, p.pillars.day[1]));
});

test('T8 out-of-range input throws — it does not fall back', () => {
  assert.throws(() => sipseongOf(10, 0), RangeError);
  assert.throws(() => sipseongOf(0, -1), RangeError);
  assert.throws(() => sipseongOfBranch(0, 12), RangeError);
});
