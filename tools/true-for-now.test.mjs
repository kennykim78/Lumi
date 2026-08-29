/**
 * `true-for-now` 자기 검사 — ★**이 목록이 「걱정」으로 안 굳게** 한다(지시 `0120` 조건 2ⓑ).
 * 조건 없는 항목은 목록이 아니다. 그리고 ★**기계가 드는 것과 사람이 봐야 하는 것을 갈라 센다.**
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin } from 'node:path';
import { ITEMS, KINDS } from './true-for-now.mjs';

const ROOT = pjoin(dirname(fileURLToPath(import.meta.url)), '..');

test('TN1 ★줄마다 **깨지는 조건**과 **그때 잴 것**이 있다(없으면 걱정이다)', () => {
  assert.ok(ITEMS.length >= 5, `항목 ${ITEMS.length} — 한 번 훑은 결과치고 너무 적다`);
  for (const i of ITEMS) {
    assert.ok(KINDS.includes(i.kind), `${i.id}: 갈래가 셋 밖이다 — ${i.kind}`);
    assert.ok(i.claim && i.claim.length > 8, `${i.id}: 무엇이 참인지 없다`);
    assert.ok(i.whyNow && i.whyNow.length > 12, `${i.id}: **왜 지금** 참인지 없다`);
    assert.ok(i.breaksWhen && i.breaksWhen.length > 8,
      `${i.id}: ★**깨지는 조건**이 없다 — 조건이 없으면 목록이 아니라 걱정이다`);
    assert.ok(i.thenMeasure && i.thenMeasure.length > 8, `${i.id}: 그때 **무엇을 잴지** 없다`);
  }
});

test('TN2 ★세 갈래가 **다 쓰인다**(한 갈래로 몰리면 갈래가 아니다)', () => {
  for (const k of KINDS) {
    assert.ok(ITEMS.some((i) => i.kind === k), `★「${k}」 갈래가 비었다 — 갈래를 셋으로 둔 뜻이 없다`);
  }
});

test('TN3 ★`guard` 가 가리키는 잠금은 **실재한다**(유령을 가리키지 않는다)', () => {
  for (const i of ITEMS.filter((x) => x.guard)) {
    const path = String(i.guard).split(' ')[0];
    assert.ok(existsSync(pjoin(ROOT, path)), `${i.id}: 없는 파일을 가리킨다 — ${path}`);
  }
});

test('TN4 ★기계가 드는 것과 **사람이 봐야 하는 것**을 갈라 센다(0 으로 안 적는다)', () => {
  const guarded = ITEMS.filter((i) => i.guard).length;
  const manual = ITEMS.length - guarded;
  assert.ok(guarded >= 1, '★하나도 기계가 안 들면 이 목록은 다음 회차에 안 읽힌다');
  assert.ok(manual >= 1,
    '★전부 기계가 든다면 그건 「지금 참」이 아니라 그냥 잠금이다 — 이 목록의 뜻이 사라진다');
});
