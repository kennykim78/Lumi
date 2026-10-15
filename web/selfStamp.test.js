/**
 * `web/selfStamp.js` 셋째 칸 잠금(10장 §7-6 · 판정 `0360` §9 D-6).
 *
 *   S1 ★양력 사용자 도장 **바이트 동일** — 메타 없음 · `null` · `cal:'solar'` 모두, 옛 정의(생일 · 생시 두 칸)를
 *      시험이 **다시 계산한 값**과 같다(⛔구현을 부르지 않고 정의로 잰다).
 *   S2 음력 메타가 있으면 셋째 칸이 붙는다 — 양력 도장과 다르고 · 윤달 답 셋(true/false/null)이 서로 다르다.
 *   S3 모르는 꼴은 던진다.
 * ⚠️안 보는 것: `selfStamp()` 의 메타 읽기(O1 · 아직 읽기 함수가 없다).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { stampOf } from './selfStamp.js';
import { hashSeed } from '../engine/seed.js';

/** 옛 정의 — 생일 · 생시 두 칸을 NUL 로 잇는다(HEAD `web/selfStamp.js` 의 계약). */
const oldStamp = (birth, hour) => hashSeed([birth ?? '-', Number.isInteger(hour) ? String(hour) : '-']
  .join(String.fromCharCode(0))).toString(36);

const PEOPLE = [
  { birth: '1990-05-17', hour: 10 }, { birth: '1985-12-24' }, { birth: '2000-02-29', hour: 0 }, { birth: '1940-01-06', hour: 23 }, null,
];

test('S1 solar users keep the same stamp bytes — no meta, null, and cal solar', () => {
  let n = 0;
  for (const p of PEOPLE) {
    const want = oldStamp(p && p.birth, p && p.hour);
    for (const cal of [undefined, null, { cal: 'solar' }, { cal: 'solar', lunar: '1990-03-15', leap: null }]) {
      assert.equal(stampOf(p, cal), want);
      n++;
    }
  }
  assert.equal(n, 20);
});

test('S2 a lunar meta adds a third cell — differs from solar, and the three leap answers differ', () => {
  const p = { birth: '1990-05-17', hour: 10 };
  const solar = stampOf(p);
  const s = [true, false, null].map((leap) => stampOf(p, { cal: 'lunar', lunar: '1990-04-23', leap }));
  assert.equal(new Set([solar, ...s]).size, 4);
  assert.notEqual(stampOf(p, { cal: 'lunar', lunar: '1990-04-24', leap: null }), s[2]);
  assert.equal(stampOf(p, { cal: 'lunar', lunar: '1990-04-23', leap: null }), s[2], 'deterministic');
});

test('S3 unknown meta shapes throw', () => {
  const p = { birth: '1990-05-17' };
  for (const cal of ['lunar', { cal: 'moon' }, { cal: 'lunar' }, { cal: 'lunar', lunar: '1990-04-23' }, { cal: 'lunar', lunar: '1990-04-23', leap: 'x' }]) {
    assert.throws(() => stampOf(p, cal), TypeError, JSON.stringify(cal));
  }
});
