/**
 * `0252 §3` ③ 의 잠금 — ★**「안 그려지는 셀」이 등재로 서 있고, 세는 길이 구조다**.
 *
 * ⚠️보는 것: 셀을 **팩에서 구조로** 센다(첫 마디 · 손 수 0) · `dateTemp` 가 `dateTempCaption` 을 **안 먹는다** ·
 *    ★엔진이 그 문장을 **정말 만든다**(만들지 않으면 「버린다」가 아니다) · 게이트 한 줄이 수를 싣는다 · 내려갈 조건이 있다.
 *    안 보는 것: 렌더(⛔`0250-dark-cells` 가 든다 — 이 잠금은 브라우저를 안 띄운다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cellsByHead, engineWrites, gateLine, NOTE } from './0252-dark-axes.mjs';
import { DARK_HEADS } from './0250-dark-cells.mjs';

test('D1 ★팩에서 구조로 센다 — 첫 마디별 · `dateTemp` 가 `dateTempCaption` 을 안 먹는다', () => {
  const fake = { element: { a: ['가', 'slug'] }, dateTemp: { warm: ['나'] }, dateTempCaption: { warm: ['다', '라'] }, grade: { date: ['마'] } };
  const c = cellsByHead(fake);
  assert.equal(c.byHead.element, 1);
  assert.equal(c.byHead.dateTemp, 1, '★`dateTempCaption` 셀까지 `dateTemp` 로 셌다');
  assert.equal(c.total, 2);
  const real = cellsByHead();
  assert.deepEqual(Object.keys(real.byHead).sort(), [...DARK_HEADS].sort());
  assert.ok(real.total > 0, '★안 그려지는 셀이 0 — 걷어냈다면 등재를 내려라');
});

test('D2 ★★엔진이 그 문장을 **정말 만든다** — 안 만들면 「조용히 버린다」가 아니다', () => {
  const w = engineWrites(30);
  assert.ok(w.axes > 0, '짝 표본에서 축이 0 — 대조가 공허하다');
  assert.ok(w.written > 0, '★엔진이 5축 문장을 안 만든다 — 그러면 이 등재의 「만들고 안 그린다」가 거짓이다');
});

test('D3 ★게이트 한 줄이 수를 싣고 · 등재에 증거와 내려갈 조건이 있다', () => {
  const line = gateLine(cellsByHead(), engineWrites(10));
  assert.match(line, /안 그려지는 셀 \d+/);
  assert.match(line, /0250-dark-cells/);
  assert.match(NOTE.evidence, /0250-dark-cells/);
  assert.ok(NOTE.retireWhen.includes('내려라'), '★내려갈 조건이 없다');
});
