/**
 * **십이운성 잠금**(2026-09-06 · 지시 `0186` 조건 3 · spec-v2 04장 §3).
 *
 * 자 넷:
 *   S1 **전수 자기일관성** — 10 × 12 = 120칸, 일간마다 12상태가 **한 번씩**(전단사).
 *   S2 **방향 규칙** — 양간 순행 · 음간 역행이 값으로 드러나는가.
 *   S3 ★**다른 표와의 교차** — 건록 자리가 **십간록**(甲祿寅…癸祿子)과 10/10 맞는가.
 *   S4 ★**갈린 학설을 값으로 들고 있는다** — 水土同宮으로 바꾸면 **몇 칸이 갈리는지**를 세어 둔다.
 *
 * ⚠️ **S3 의 한계**(과장 금지): 십간록의 `丙戊`·`丁己` 표기 자체가 火土同宮을 전제한다 ⇒
 *   ★**여덟 간에서는 독립 검산이고, 갈린 두 칸(戊己)에서는 같은 전제의 되풀이다.**
 *   S3 이 초록이라고 「학설을 측정으로 골랐다」고 읽으면 안 된다.
 *
 * ⚠️ **이 잠금이 못 보는 것**: 십이운성의 **뜻·해석**(콘텐츠) · 소비처(아직 0) ·
 *   음간 역행을 안 쓰는 유파(陰陽同生同死) — 그건 다른 표라 이 파일의 범위 밖이다.
 *
 * ⚠️엔진 파일이라 코드에 한글을 안 쓴다(불변 #1).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TWELVE_STAGE_KEYS, LONG_LIFE_BRANCH, WATER_EARTH_VARIANT, stageOf, twelveStagesOf,
} from './twelveStages.js';
import { sajuProfile } from './saju.js';

test('S1 ★all 120 cells — each day stem maps the twelve branches onto the twelve stages bijectively', () => {
  assert.equal(TWELVE_STAGE_KEYS.length, 12);
  assert.equal(new Set(TWELVE_STAGE_KEYS).size, 12);
  let cells = 0;
  for (let stem = 0; stem < 10; stem++) {
    const row = [];
    for (let br = 0; br < 12; br++) { row.push(stageOf(stem, br)); cells++; }
    assert.deepEqual([...row].sort(), [...TWELVE_STAGE_KEYS].sort(), `stem ${stem}`);
    assert.equal(stageOf(stem, LONG_LIFE_BRANCH[stem]), 'jangsaeng', `stem ${stem} long-life branch`);
  }
  assert.equal(cells, 120);
});

test('S2 ★yang stems run forward, yin stems run backward — shown by value', () => {
  for (let stem = 0; stem < 10; stem++) {
    const start = LONG_LIFE_BRANCH[stem];
    const next = stageOf(stem, (start + 1) % 12);
    assert.equal(next, stem % 2 === 0 ? 'mogyok' : 'yang',
      `stem ${stem}: the branch after long-life is bathing for yang stems, nurture for yin stems`);
  }
});

test('S3 ★cross-check against a DIFFERENT table — the ten stems\' geollok positions', () => {
  /* 십간록: 甲寅 乙卯 丙巳 丁午 戊巳 己午 庚申 辛酉 壬亥 癸子.
   * ⚠️戊己 칸은 그 표기 자체가 火土同宮 전제라 **독립 검산이 아니다**(위 머리말). 여덟 간이 독립분이다. */
  const ROK = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];
  let independent = 0;
  for (let stem = 0; stem < 10; stem++) {
    assert.equal(stageOf(stem, ROK[stem]), 'geollok', `stem ${stem} geollok`);
    if (stem !== 4 && stem !== 5) independent += 1;
  }
  assert.equal(independent, 8, 'eight of the ten are an independent check; two share the premise');
});

test('S4 ★the school fork is held as a value — switching it moves exactly 24 of 120 cells', () => {
  /* 「갈림이 있었다」를 문장으로만 남기면 다음 사람이 **어느 칸이 어떻게 다른지** 다시 찾는다.
   * 여기서 水土同宮 표를 만들어 **갈리는 칸 수**를 센다 — 그 수가 곧 학설 선택의 폭이다. */
  assert.deepEqual([...WATER_EARTH_VARIANT], [{ stem: 4, branch: 8 }, { stem: 5, branch: 3 }]);
  const alt = [...LONG_LIFE_BRANCH];
  for (const v of WATER_EARTH_VARIANT) alt[v.stem] = v.branch;
  const stageAlt = (stem, br) => {
    const step = stem % 2 === 0 ? ((br - alt[stem]) % 12 + 12) % 12 : ((alt[stem] - br) % 12 + 12) % 12;
    return TWELVE_STAGE_KEYS[step];
  };
  let moved = 0; const movedStems = new Set();
  for (let stem = 0; stem < 10; stem++) {
    for (let br = 0; br < 12; br++) {
      if (stageOf(stem, br) !== stageAlt(stem, br)) { moved++; movedStems.add(stem); }
    }
  }
  assert.equal(moved, 24, 'the two earth stems shift every one of their twelve cells');
  assert.deepEqual([...movedStems].sort(), [4, 5], 'and nothing outside the earth stems moves');
});

test('S5 ★sajuProfile carries stages — same as computing from the pillars', () => {
  for (const [b, h] of [['1993-05-21', undefined], ['1993-05-21', 9], ['1980-11-20', 3]]) {
    const p = sajuProfile(b, h);
    assert.deepEqual(p.stages, twelveStagesOf(p.pillars), `${b} @${h}`);
    assert.equal(p.stages.hour === undefined, h === undefined, 'hour slot follows the hour pillar');
  }
  // 하나는 값으로 못 박는다 — 1993-05-21 은 임인일이라 일간 임(8) · 일지 인(2) · 임의 장생이 申(8)이고 순행 ⇒ 인은 병(病).
  const p = sajuProfile('1993-05-21');
  assert.deepEqual(p.pillars.day, [8, 2]);
  assert.equal(p.stages.day, 'byeong');
});

test('S6 out-of-range input throws — it does not fall back', () => {
  assert.throws(() => stageOf(10, 0), RangeError);
  assert.throws(() => stageOf(0, 12), RangeError);
  assert.throws(() => stageOf(-1, 0), RangeError);
});
