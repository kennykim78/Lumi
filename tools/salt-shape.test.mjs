/**
 * salt **모양** 잠금 — 값이 아니라 **그 값의 근거**를 테스트한다.
 *
 * ★왜 이 테스트가 「의미 없는 문자열 검사」가 아닌가 (지우기 전에 읽어라):
 *   우리가 쓰는 낮은 인접일 반복률(`friend:trait` 3.6% · `today:place2` 6.0% · 카드 관찰문 1.9%)은
 *   **설계된 성질이 아니라 `hashSeed` 의 날짜-접미 구조 덕**이다.
 *   salt 를 `…:<date>:something` 처럼 바꾸면 **기대값 `1/n` 으로 되돌아간다** —
 *   `n=10` 이면 3.6% → 9.9%(2.7배) · `n=8` 이면 1.4% → 12.6%(**9배**).
 *   대조군이 그것을 증명한다: `<birth>:<date>:lead` 는 **25.0% = 기대 정확 일치**.
 *
 *   그러므로 **모양이 사양이다.** 값을 잠그면 salt 를 바꿔도 값이 우연히 비슷하면 통과한다.
 *
 * ⚠️ 이 테스트가 **안 보는 것**: 런타임 조립·분기(소스 문자열만 본다) · 등재 안 한 자리 ·
 *   `n` 이 바뀌는 것(풀 길이는 콘텐츠가 정한다 — 그건 참조표로 사람이 본다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SALT_SITES, checkShapes, adjacentRepeat } from './salt-shape.mjs';

test('등재된 salt 모양이 소스에 그대로 있다 — 대상 N 을 단언한다', () => {
  const { sites, fails } = checkShapes();
  assert.equal(sites, SALT_SITES.length);
  assert.ok(sites >= 3, `대상 ${sites} — 0이면 검사 자체가 안 돈 것이다`);
  assert.deepEqual(fails, []);
});

test('★대조군 — 날짜가 접미가 _아니면_ 기대 1/n 이 성립한다', () => {
  // `lead` 자리(`<birth>:<date>:lead`)가 실물 대조군이다. 이 성질이 깨지면
  // 「낮은 반복률은 접미 구조 덕」이라는 우리 설명 자체가 무너진다.
  for (const n of [4, 8, 10]) {
    const c = adjacentRepeat(n, { suffix: 'other', births: 120 });
    assert.ok(Math.abs(c.repeat - c.expected) < 0.02,
      `n=${n} 비접미 반복 ${(100 * c.repeat).toFixed(1)}% 가 기대 ${(100 * c.expected).toFixed(1)}% 에서 2%p 넘게 이탈`);
  }
});

test('★날짜 접미는 1/n 이 아니다 — 이 사실이 사라지면 모양 잠금의 근거가 없어진다', () => {
  // 방향까지 잠그지 않는다(n 마다 부호가 다르다). **이탈한다는 사실**만 잠근다.
  const a = adjacentRepeat(8, { suffix: 'date', births: 120 });
  assert.ok(Math.abs(a.repeat - a.expected) > 0.05,
    `n=8 날짜 접미가 기대(12.5%)에 붙어 버렸다 — 해시가 바뀌었거나 측정이 틀렸다 (실측 ${(100 * a.repeat).toFixed(1)}%)`);
});

test('값 분포는 균일하다 — 특정 값이 더 나오는 편향은 없다(인접일 상관과 다른 축)', () => {
  for (const n of [8, 10]) {
    const a = adjacentRepeat(n, { suffix: 'date', births: 120 });
    assert.ok(a.spread < 0.06, `n=${n} 값 분포 편차 ${(100 * a.spread).toFixed(1)}% — 6% 초과면 분포 편향이다`);
  }
});
