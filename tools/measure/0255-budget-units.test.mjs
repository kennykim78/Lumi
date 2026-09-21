/**
 * `0255 §2` 의 잠금 — ★**단위 셋이 갈려 있고**(자리 · 모양 · 예산) · **162 의 셈법이 값으로 선다**.
 *
 * ⚠️보는 것: 세 단위가 **다른 수**인가 · 162 = 모양 − ⓐ 인가 · 차이가 **죽은 뜻**과 같은가 · 그 수가 **장 어디에** 있나(파일·줄).
 *    안 보는 것: 어느 수를 장에 남길지(⛔감독) · 08장이 모양을 그린 이유.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measure, units, packCounts, whereIn } from './0255-budget-units.mjs';

const M = measure();

test('B1 ★★162 의 셈법 — **모양 − ⓐ** 이고, 자리 계열과 **죽은 뜻**만큼 갈린다', () => {
  assert.equal(M.u.shapeMinusA, 162, '★162 가 모양 − ⓐ 가 아니다 — 셈법을 다시 찾아라');
  assert.equal(M.is162ShapeMinusA, true);
  assert.equal(162 - M.u.seatMinusA, M.u.deadMeaning, '★162 와 자리 예산의 차이가 죽은 뜻과 다르다');
  assert.equal(M.u.deadMeaning, M.u.shapeMeaning - M.pack.tarotMeaning);
});

test('B2 ★단위 셋은 **서로 다른 수**다(뭉치면 이 축이 공허하다) · ⓐ 는 둘로 쪼개진다', () => {
  const ns = [M.u.seatTarot, M.u.shape, M.u.seatMinusA];
  assert.equal(new Set(ns).size, 3, `★단위 셋이 같은 수다 — ${ns.join(' / ')}`);
  assert.equal(M.u.aTotal, M.u.aCore + M.u.aDisplayName);
  assert.equal(M.u.packBudget, M.u.packKeys - M.u.aTotal);
  /* ★항등 — 팩 키 = 걸음 + 리포트 + 타로(자리). 안 닫히면 위 수들이 다른 것을 센 것이다. */
  assert.equal(M.u.stepSeat + M.u.reportSeat + M.u.seatTarot, M.u.packKeys);
});

test('B3 ★수가 **장 어디에** 있는지 파일·줄로 낸다 — 162 는 09장 한 곳뿐 · 92·357 은 **아직 장에 없다**', () => {
  /* ⚠️★**줄 번호로 잠그지 않는다**(2026-09-22 · `0284` 장 개정에서 실물) — 감독이 §2-a 에 한 줄을
     더하자 71 → 72 로 밀려 **셈법은 그대로인데 자가 울었다**(`B1` 은 통과했다). 줄은 **주소**이지
     주장이 아니다 ⇒ 주장은 「**09장 한 곳뿐**」이다. 줄은 자가 계속 **찍는다**(어디인지는 알아야 한다).
     ⛔자를 넓힌 것이 아니다 — 같은 주장을 **썩지 않는 자리**에 걸었다. */
  assert.deepEqual(M.where[162].map((h) => h.file), ['09-domain-experience-projection.md'],
    '★162 가 적힌 **파일·개수**가 바뀌었다 — 셈법을 다시 물어라');
  assert.equal(M.where[162].length, 1, '★162 가 두 곳에 적혔다 — 한 수가 두 자리에 있으면 대조가 죽는다');
  assert.ok(M.where[358].length >= 2, '★358 은 08장·13장 둘에 있다(팩 전체 예산 — 다른 물음)');
  assert.deepEqual(M.where[M.u.seatMinusA], [], '★자리 계열 타로 예산이 장에 적혔다 — 그러면 이 등재를 다시 써라');
  assert.deepEqual(M.where[M.u.packBudget], [], '★지금 팩 예산이 장에 적혔다 — 그러면 358 줄이 갱신된 것이다');
});

test('B4 ★★자가 **문다** — 팩이 흔들리면 항등이 깨지고, 없는 수를 물으면 빈 목록이다(공허한 초록 아님)', () => {
  const fake = { ...packCounts(), tarotMeaning: 1 };
  assert.throws(() => units(fake), /팩 뜻 자리/, '★팩 뜻 자리를 흔들었는데 안 운다');
  const w = whereIn([999999]);
  assert.deepEqual(w[999999], [], '★없는 수에 자리가 잡힌다 — 자리 찾기가 헐겁다');
  assert.ok(M.where[220].length >= 2, '★모양 220 이 장에 적힌 자리가 0/1 이다 — 08장을 못 읽고 있다');
});
