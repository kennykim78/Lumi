/**
 * 생성물 잠금 — `locale/kr/lunarTable.js` === `generate(원표)` (지시 `0360` L2).
 *
 * ★손 편집 0 을 **구조로** 지킨다: 디스크 생성물이 생성기 출력과 바이트로 같아야 한다.
 *   표 압축이 답을 보존하는지는 여기서 안 잰다 — `engine/lunar.test.js` L1(원표 33,238 일 전수)이 잰다.
 * ⚠️안 보는 것: 원표가 KASI 와 같은지(`tools/kasi-lunar-fetch.mjs --verify`) · 생성물이 맞는지(위 L1 몫).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generate, readSource, OUT } from './lunar-table-gen.mjs';

const fx = readSource();

test('G1 디스크 생성물 === 생성기(원표) — 바이트 동일', (t) => {
  const disk = readFileSync(OUT, 'utf8');
  const gen = generate(fx);
  t.diagnostic(`생성 ${Buffer.byteLength(gen)} B · 디스크 ${Buffer.byteLength(disk)} B`);
  assert.equal(disk, gen, '생성물이 생성기 출력과 다르다 — 손 편집했거나 원표가 바뀌었다(node tools/lunar-table-gen.mjs --write)');
  assert.ok(disk.startsWith('/**\n * GENERATED FILE - hand edits 0.'), '생성물 머리');
  assert.ok(!/\r/.test(disk), 'CR 0');
});

test('G2 타입 혼재 정규화 — "06" 과 6 이 같은 생성물을 낸다', () => {
  const flipped = { ...fx, days: fx.days.map((r) => ({ ...r, lunMonth: Number(r.lunMonth), lunDay: String(r.lunDay).padStart(2, '0') })) };
  assert.equal(generate(flipped), generate(fx));
});

test('G3 모르면 터진다 — 정수 아님 · 모르는 윤달 표지 · 양력 빈 날 · count 불일치', () => {
  const clone = () => ({ ...fx, days: fx.days.map((r) => ({ ...r })) });
  const a = clone(); a.days[100].lunDay = '1x';
  assert.throws(() => generate(a), /정수 아님/);
  const b = clone(); b.days[200].lunLeapmonth = '?';
  assert.throws(() => generate(b), /윤달 표지 모름/);
  const c = clone(); c.days.splice(300, 1); c.count = c.days.length;
  assert.throws(() => generate(c), /불연속/);
  const d = clone(); d.count = 1;
  assert.throws(() => generate(d), /count/);
});
