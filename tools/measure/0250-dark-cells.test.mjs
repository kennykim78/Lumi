/**
 * `0250` 의 잠금 — ★**키 단위 표지가 옳은 셀에만 붙는다**(⛔브라우저를 안 띄운다 · 원자료는 CLI 가 N 회 대조).
 *
 * ⚠️보는 것: 5축 설명·`dateTemp` 는 표지 A · `dateTempCaption`·`grade` 는 대조군 B · ★`dateTemp` 가 `dateTempCaption` 을 **안 먹는다** ·
 *    다른 파일은 표지 0 · `pickHangul` 이 **슬러그·키를 안 건드린다**.
 *    안 보는 것: 실제 렌더(CLI) · 해금 화면(6d · 방이 있어야 선다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickFor, DARK, SEATED, DARK_HEADS, SEATED_HEADS, ROUTE_IDS } from './0250-dark-cells.mjs';
import { pickHangul, ROUTES } from './0248-seat-census.mjs';

test('K1 ★첫 마디로 표지를 고른다 — `dateTemp` 는 A · `dateTempCaption` 은 B(접두어로 안 먹는다)', () => {
  assert.equal(pickFor('relation-axes', ['element', 'aFeedsB', 0]), DARK);
  assert.equal(pickFor('relation-axes', ['dateTemp', 'warm', 0]), DARK);
  assert.equal(pickFor('relation-axes', ['dateTempCaption', 'warm', 0]), SEATED);
  assert.equal(pickFor('relation-axes', ['grade', 'date', 3]), SEATED);
  assert.equal(pickFor('relation-axes', ['somethingElse', 0]), null, '★모르는 마디에 표지를 붙였다');
  assert.equal(pickFor('daily-people', ['good', 'friend', 0]), null, '★다른 파일에 표지를 붙였다');
  assert.equal(DARK_HEADS.filter((h) => SEATED_HEADS.includes(h)).length, 0, '★한 마디가 두 표지를 받는다');
});

test('K2 ★`pickHangul` — 한글 셀만 · 고른 표지로 · 키·슬러그는 그대로', () => {
  const src = { element: { aFeedsB: ['서로 북돋아요', 'slug-x'] }, dateTempCaption: { warm: ['따뜻해요'] }, version: 2 };
  const out = pickHangul(src, (path) => pickFor('relation-axes', path));
  assert.deepEqual(out, { element: { aFeedsB: [DARK, 'slug-x'] }, dateTempCaption: { warm: [SEATED] }, version: 2 });
});

test('K3 ★경로는 `0248-seat-census.ROUTES` 에서 고른다(사본 0) — 고른 id 가 전부 있다', () => {
  for (const id of ROUTE_IDS) assert.ok(ROUTES.some(([x]) => x === id), `★경로 id 가 허공을 가리킨다 — ${id}`);
});
