/**
 * CW-C W0 · C-3 배관 유닛 — Context 칩 해석의 freeze/분기 계약(계획 §3-1 · 증거 E1·E2·E4).
 *
 * 잠그는 것:
 *   E1 미선택 = 레거시와 **바이트 동일한 인자**(Object.is 수준의 원시값 동일 · 가공 0)
 *   E2 그 인자로 호출한 엔진 출력이 레거시 호출과 deepEqual(시드·점수 동결)
 *   E4 칩 3종은 서로 **다른** 결과를 낸다(죽은 컨트롤 반증)
 *   R2 화면 선택은 칩을 절대 참조하지 않는다(screenSituation)
 *
 * 엔진은 읽기만 한다(engine/ 무수정).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  CONTEXT_CHIPS,
  contextToSituation,
  resolveDailySituation,
  screenSituation,
  situationCacheKeyPart,
} from './context.js';
import { generateDaily } from '../engine/fortune.js';

/* ── E1 · freeze: 미선택이면 라우트 값이 가공 없이 그대로 나온다 ───────────── */

test('E1 freeze — context 미선택이면 routeSituation 원본 그대로(가공 0)', () => {
  // 원시값 동일성(Object.is)까지 확인 — 문자열 정규화·기본값 주입이 끼면 실패한다.
  assert.ok(Object.is(resolveDailySituation(null, null), null));
  assert.ok(Object.is(resolveDailySituation(null, undefined), null));
  assert.ok(Object.is(resolveDailySituation(undefined, null), undefined));
  const route = 'work';
  assert.ok(Object.is(resolveDailySituation(route, null), route));
  assert.ok(Object.is(resolveDailySituation('bored', undefined), 'bored'));
  // 빈 문자열·공백 칩은 "미선택" — 라우트가 유지된다(빈 문자열이 시드에 새면 freeze 붕괴).
  assert.ok(Object.is(resolveDailySituation('bored', ''), 'bored'));
  assert.ok(Object.is(resolveDailySituation('bored', '   '), 'bored'));
  assert.ok(Object.is(resolveDailySituation(null, ''), null));
});

test('E1 freeze — 캐시 키 조각도 레거시 `situation || ""` 와 동일', () => {
  assert.equal(situationCacheKeyPart(resolveDailySituation(null, null)), '');
  assert.equal(situationCacheKeyPart(resolveDailySituation(undefined, null)), '');
  assert.equal(situationCacheKeyPart(resolveDailySituation('work', null)), 'work');
  assert.equal(situationCacheKeyPart(resolveDailySituation('bored', 'party')), 'party');
});

/* ── E2 · 엔진 출력 동결(더미 팩 · 엔진 읽기 전용) ─────────────────────────── */

const USER = { id: 'anon-w0', birth: '1990-05-05', mode: 'general' };
const DATE = '2026-07-20';
const PACK = { fragments: [], actions: [], lucky: {}, chemistry: [] };

test('E2 freeze — resolveDailySituation(null,null) 로 호출한 엔진 출력 = 레거시 호출과 deepEqual', () => {
  const legacy = generateDaily(USER, DATE, PACK);
  const routed = generateDaily(USER, DATE, PACK, undefined, resolveDailySituation(null, null));
  assert.deepEqual(routed, legacy);
});

test('E2 freeze — 라우트 상황만 있고 칩 미선택이면 레거시 상황 호출과 deepEqual', () => {
  const legacy = generateDaily(USER, DATE, PACK, undefined, 'work');
  const routed = generateDaily(USER, DATE, PACK, undefined, resolveDailySituation('work', null));
  assert.deepEqual(routed, legacy);
});

/* ── E4 · 죽은 컨트롤 반증: 칩 3종이 서로 다른 결과 ───────────────────────── */

test('E4 — 칩 3종의 종합점수가 서로 전부 상이(죽은 컨트롤 아님)', () => {
  const overalls = CONTEXT_CHIPS.map((c) => {
    const eff = resolveDailySituation(null, contextToSituation(c.key));
    return generateDaily(USER, DATE, PACK, undefined, eff).scores.overall;
  });
  assert.equal(new Set(overalls).size, CONTEXT_CHIPS.length, `overall 중복: ${overalls.join(',')}`);
});

test('E4 — 칩 선택은 라우트 상황을 덮어쓴다(칩이 이긴다)', () => {
  assert.equal(resolveDailySituation('bored', 'work'), 'work');
  const withChip = generateDaily(USER, DATE, PACK, undefined, resolveDailySituation('bored', 'work'));
  const routeOnly = generateDaily(USER, DATE, PACK, undefined, 'bored');
  assert.notDeepEqual(withChip, routeOnly);
});

test('결정론 — 같은 (route, chip) 반복 호출 = 동일 결과', () => {
  const eff = resolveDailySituation('bored', contextToSituation('meet'));
  assert.deepEqual(
    generateDaily(USER, DATE, PACK, undefined, eff),
    generateDaily(USER, DATE, PACK, undefined, eff)
  );
});

/* ── 칩 매핑·화면 분리 ───────────────────────────────────────────────────── */

test('칩 매핑 — meet→party · alone→bored · busy→work (Kenny 확정 3칩)', () => {
  assert.deepEqual(
    CONTEXT_CHIPS.map((c) => [c.key, c.situation]),
    [
      ['meet', 'party'],
      ['alone', 'bored'],
      ['busy', 'work'],
    ]
  );
  assert.equal(contextToSituation('meet'), 'party');
  assert.equal(contextToSituation('alone'), 'bored');
  assert.equal(contextToSituation('busy'), 'work');
});

test('칩 매핑 — 미등록/비문자열 key 는 null(미선택 폴백)', () => {
  for (const bad of ['', '  ', 'nope', null, undefined, 0, {}, []]) {
    assert.equal(contextToSituation(bad), null, `key=${JSON.stringify(bad)}`);
  }
});

test('R2 — screenSituation 은 라우트 값만 반환(칩 인자 자체가 없다)', () => {
  assert.equal(screenSituation('work'), 'work');
  assert.equal(screenSituation(null), null);
  // 칩으로 work 를 골라도 화면 판정 입력은 라우트 값 → 1d 유지(3b 점프 없음).
  const chip = contextToSituation('busy'); // 'work'
  assert.equal(chip, 'work');
  assert.equal(screenSituation(null), null);
  assert.equal(screenSituation.length, 1, 'screenSituation 은 인자 1개(칩을 받지 않는다)');
});

test('CONTEXT_CHIPS 는 동결(런타임 변조 불가)', () => {
  assert.ok(Object.isFrozen(CONTEXT_CHIPS));
  assert.ok(CONTEXT_CHIPS.every((c) => Object.isFrozen(c)));
});
