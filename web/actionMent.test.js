/**
 * O6 행동 카드 파일럿 — pickActionMentCell 순수 유닛(DOM 없음).
 *
 * ★ freeze 핵심: (a) signals 부재 → 기존 base ment 인덱스 픽과 바이트 동일(참조 동일).
 *   (b) mentWhen 부재(bored/work 팩) → signals 있어도 base 픽. (c) signals 있으나 미매치 → base 픽.
 *   (d) signals 매치 → 조건 셀(mentWhen). (e) 결정론(같은 입력 같은 셀) + 축 조합별 상이.
 * ★ engine/·api/ 미변경 — composer(pickConditional)·seed(rng/hashSeed) 는 읽기만.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { pickActionMentCell } from './actionMent.js';
import { hashSeed } from '../engine/seed.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const scenario = JSON.parse(readFileSync(join(ROOT, 'content/ko/scenario.json'), 'utf8'));

/** app.js friend 호출부와 동일 base 시드 규약 미러. */
const friendSeed = (sortedKey, ctx) => hashSeed('ment:friend:' + sortedKey + ':' + ctx);

/** base 픽 기대치(현행 인라인 공식 복제) — 참조 비교로 바이트 동일 증명. */
function baseExpected(cat, seed) {
  const ment = scenario[cat].ment;
  const idx = ((seed % ment.length) + ment.length) % ment.length;
  return ment[idx];
}

test('freeze(a): signals 부재 → friend base ment 픽과 참조 동일(바이트 불변)', () => {
  const seed = friendSeed('p:a|p:b', '2026-07-07');
  const cell = pickActionMentCell('friend', scenario, seed /* signals 없음 */);
  assert.equal(cell, baseExpected('friend', seed), 'signals 없으면 base ment 인덱스 픽 그대로');
});

test('freeze(b): bored/work 는 mentWhen 부재 → signals 있어도 base 픽', () => {
  for (const cat of ['bored', 'work']) {
    assert.ok(!Array.isArray(scenario[cat].mentWhen), `${cat} 팩엔 mentWhen 없음(전제)`);
    const seed = hashSeed(`ment:${cat}:1990-01-01:2026-07-07`);
    const sig = { zodiac: 'samhap', element: 'same', star: 'synergy', band: 'good' };
    const cell = pickActionMentCell(cat, scenario, seed, sig);
    assert.equal(cell, baseExpected(cat, seed), `${cat}: signals 있어도 base(freeze)`);
  }
});

test('freeze(c): signals 있으나 어떤 mentWhen 도 미매치 → friend base 픽', () => {
  const seed = friendSeed('p:x|p:y', '2026-07-07');
  // 실팩 mentWhen 은 zodiac(samhap/yukhap)·element(same)·star(synergy/tension) 만 조건 →
  // 이 신호는 어느 셀도 만족 못함(zodiac=none·element=other·star=neutral).
  const sig = { zodiac: 'none', element: 'other', saju: 'neutral', star: 'neutral', band: 'mid' };
  const cell = pickActionMentCell('friend', scenario, seed, sig);
  assert.equal(cell, baseExpected('friend', seed), '미매치 → base 폴백(바이트 동일)');
});

test('픽(d): signals 매치 → 해당 mentWhen 조건 셀(base 아님)', () => {
  const seed = friendSeed('p:s|p:t', '2026-07-07');
  // zodiac=samhap 만 유일 매치(다른 셀은 element/star 조건 → 이 신호로 불만족).
  const sig = { zodiac: 'samhap', element: 'other', star: 'neutral', band: 'good' };
  const cell = pickActionMentCell('friend', scenario, seed, sig);
  const samhap = scenario.friend.mentWhen.find((c) => c.when && c.when.zodiac === 'samhap');
  assert.equal(cell, samhap, '유일 매치(samhap) 조건 셀 선택');
  assert.notEqual(cell, baseExpected('friend', seed), '조건 셀은 base 인덱스 픽과 다름(파일럿 효과)');
});

test('결정론 + 축 조합별 상이: 같은 입력 동일 · 다른 signals 다른 셀', () => {
  const seed = friendSeed('p:d|p:e', '2026-07-07');
  const sigSamhap = { zodiac: 'samhap', element: 'other', star: 'neutral' };
  const sigSame = { zodiac: 'none', element: 'same', star: 'neutral' };
  const sigSynergy = { zodiac: 'none', element: 'other', star: 'synergy' };

  // 결정론: 동일 입력 → 동일 참조
  assert.equal(
    pickActionMentCell('friend', scenario, seed, sigSamhap),
    pickActionMentCell('friend', scenario, seed, sigSamhap)
  );

  const a = pickActionMentCell('friend', scenario, seed, sigSamhap);
  const b = pickActionMentCell('friend', scenario, seed, sigSame);
  const c = pickActionMentCell('friend', scenario, seed, sigSynergy);
  // 세 축 조합이 각기 다른 유일 매치 셀 → 서로 다른 셀
  assert.notEqual(a, b, 'samhap ≠ same');
  assert.notEqual(b, c, 'same ≠ synergy');
  assert.notEqual(a, c, 'samhap ≠ synergy');
});

test('graceful: 팩/블록 부재 → null(크래시 0)', () => {
  assert.equal(pickActionMentCell('friend', null, 123), null);
  assert.equal(pickActionMentCell('friend', {}, 123), null);
  assert.equal(pickActionMentCell('nope', scenario, 123), null);
});
