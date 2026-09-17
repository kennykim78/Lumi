/**
 * `0252 §3` ①② 의 잠금 — ★**`natal.aToB` 가 이미 가르는 것을 세고 경계를 안 긋는다** · `bToA` null 의 원인.
 *
 * ⚠️보는 것: 모르는 모양이면 **던진다** · `count = yong + heeCount` 항등 · 축마다 서로 다른 값이 **1 보다 크다**(공허 아님) ·
 *    ★`detail` 이 용신·희신을 **각각** 가른다(쌍의 수 > 각 축의 수) · 비는 **글자 그대로**와 **약분**을 따로 센다 ·
 *    `bToA` null 은 **자의 용신이 없을 때**만.
 *    안 보는 것: 어느 갈래가 뜻이 있나(⛔감독 · 09장 §2).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measure, checkShape, AXES } from './0252-natal-attract.mjs';

const M = measure(300);

test('T1 ★모르는 모양이면 던진다 · null 은 센다 · 항등이 깨지면 던진다', () => {
  assert.equal(checkShape(null), false);
  assert.throws(() => checkShape({ band: 'good' }), /모르는 모양/);
  assert.throws(() => checkShape({ count: 3, total: 8, detail: { yong: 1, heeCount: 1, giCount: 0 } }), /yong \+ heeCount/);
  assert.equal(checkShape({ count: 2, total: 8, detail: { yong: 1, heeCount: 1, giCount: 0 } }), true);
  assert.equal(M.present + M.nullish, M.pairs);
  /* ★★상수 ⑨(`0257 §6-b`) — **합만 닫으면 통이 뒤바뀌어도 초록이다.** null 판 하나가 `present` 로
   *   새고 선 판 하나가 `nullish` 로 가도 합은 그대로 `pairs` 다.
   *   ⇒ **다른 경로로 다시 센다**: `dist` 는 ⛔`checkShape` 가 참인 판에서만 채워지므로
   *     **축별 분포의 합**이 곧 「통에 제대로 담긴 선 판의 수」다. null 이 섞이면 이 수가 어긋난다.
   *   ⚠️앞 회차(`0256 §15` 전수)는 이 자리를 「T2·T3 가 문다」로 적었는데 **틀렸다** —
   *     그 둘은 `distinct`·`bToA` 원인이라 **다른 축**이고, 이 두 통은 아무도 안 물고 있었다. */
  for (const k of Object.keys(AXES)) {
    const inBuckets = Object.values(M.dist[k]).reduce((a, b) => a + b, 0);
    assert.equal(inBuckets, M.present, `★\`${k}\` 축 분포의 합 ${inBuckets} 이 선 판 ${M.present} 과 다르다 — 통이 샌다`);
  }
  assert.ok(M.present > 0 && M.nullish > 0, '★한 통이 0 이면 이 갈래가 공허하다');
});

test('T2 ★★축마다 **있는 값을 센다** — 경계 0 · 쌍은 각 축보다 잘게 가른다', () => {
  for (const k of Object.keys(AXES)) assert.ok(M.distinct[k] >= 2, `★\`${k}\` 가 한 값뿐이다 — 이 축은 아무것도 안 가른다`);
  assert.ok(M.distinct.yongHee > M.distinct.yong && M.distinct.yongHee > M.distinct.heeCount,
    '★(용신, 희신) 쌍이 각 축보다 잘게 안 가른다 — `detail` 이 둘을 따로 안 가르고 있다');
  assert.ok(M.distinct.ratio >= M.distinct.ratioReduced, '★약분이 값을 늘렸다 — 비를 잘못 셌다');
  assert.equal(AXES.ratio({ count: 2, total: 8 }), '2/8', '★비를 접었다 — 글자 그대로 세야 한다');
  assert.equal(AXES.ratioReduced({ count: 2, total: 8 }), '1/4');
  assert.equal(AXES.ratioReduced({ count: 0, total: 6 }), '0');
});

test('T3 ★② `bToA` null 은 **B 의 자(용신)가 없을 때**뿐이다(시주가 아니다)', () => {
  for (const x of M.bNull) assert.equal(x.yongshinNull, true, `★용신이 있는데 \`bToA\` 가 null 이다 — 원인이 다른 곳에 있다(${JSON.stringify(x)})`);
});
