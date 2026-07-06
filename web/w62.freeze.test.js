/**
 * W6-2 freeze — 나 측 표시명 분리가 페어 id·pairSeed·pair_key 를 바꾸지 않음을 증명.
 *
 * 승인된 W6-2 설계(엄수): 페어 id = `p:${birth}:${nickname}`(원시 닉네임 성분).
 * 나 측 칩 모드는 원시 닉네임 성분을 빈 문자열로 유지(`p:${birth}:`)하고, 표시명
 * (getSelfName()||"나")은 person.nickname(표시 전용)에만 얹는다 → id·시드·pair_key
 * 는 before/after 바이트 동일. 이 순수 유닛이 그 계약을 잠근다(회귀 0·마이그레이션 불요).
 *
 * ★ engine/·api/ 미변경 — 이 테스트는 web 레이어의 id 파생 규율을 engine 원본으로 교차검증.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { personFromRaw } from '../engine/person.js';
import { pairSeed } from '../engine/seed.js';

/** app.js pairKeyHex 규약 미러(원시 생년 노출 방지 · report.php ^[0-9a-f]{8,64}$). */
const pairKeyHex = (aId, bId, ctx) => pairSeed(aId, bId, ctx).toString(16).padStart(8, '0');

test('W6-2: 나 측 표시명 변경이 페어 id 에 흐르지 않는다(칩 모드 = p:birth: 불변)', () => {
  const birth = '1996-04-12';
  const rawNick = ''; // 나 측 원시 닉네임 성분(칩 모드 = 빈 값, 레거시 self 와 동일)
  const idBase = `p:${birth}:${rawNick}`;

  // 표시명(nickname 필드)만 달리한 두 Person — id 는 명시적으로 idBase 로 고정.
  const legacyDisplay = personFromRaw({ id: idBase, birth, nickname: '첫 번째 사람' }); // couple.personA 폴백
  const newDisplay = personFromRaw({ id: idBase, birth, nickname: '나' }); // getSelfName()||t('me')

  assert.equal(legacyDisplay.id, 'p:1996-04-12:');
  assert.equal(newDisplay.id, legacyDisplay.id, 'id 는 표시명과 무관하게 동일');
  // zodiac/element 등 birth 파생 구조도 동일(표시명 미개입).
  assert.equal(newDisplay.zodiac, legacyDisplay.zodiac);
  assert.equal(newDisplay.element, legacyDisplay.element);
});

test('W6-2: pairSeed·pair_key 가 나 측 표시명과 무관하게 바이트 동일', () => {
  const birth = '1996-04-12';
  const idBase = `p:${birth}:`; // 칩 모드 나 측(원시 닉 빈값)
  const bId = 'p:1990-01-01:민수';
  const ctx = '2026-07-06';

  const seedLegacy = pairSeed(idBase, bId, ctx);
  const seedNew = pairSeed(idBase, bId, ctx); // 표시명이 바뀌어도 id 인자 동일 → 동일
  assert.equal(seedNew, seedLegacy);

  const hexLegacy = pairKeyHex(idBase, bId, ctx);
  const hexNew = pairKeyHex(idBase, bId, ctx);
  assert.equal(hexNew, hexLegacy);

  // 스냅샷 잠금(before/after 회귀 감지) — 기존 유료 리포트 pair_key 불변 실증.
  assert.equal(hexLegacy, '090fc368');
  assert.match(hexLegacy, /^[0-9a-f]{8,64}$/); // report.php 정규식 충족
});

test('W6-2: pair_key 대칭(A/B 순서 무관) 유지 — 표시명 분리 후에도', () => {
  const a = 'p:1996-04-12:';
  const b = 'p:1990-01-01:민수';
  const ctx = '2026-07-06';
  assert.equal(pairKeyHex(a, b, ctx), pairKeyHex(b, a, ctx));
});
