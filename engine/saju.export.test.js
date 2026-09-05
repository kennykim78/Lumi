/**
 * **`saju.js` 간지→오행 표 공개 잠금**(2026-09-03 · 지시 `0170` §2ⓒ).
 *
 * ★**왜 열었나** — 간지에서 오행이 필요한 다음 모듈(십성 등)이 이 표를 **다시 적게** 두지 않으려고.
 *   실물: `_workspace/0168/tengod-table-check.mjs` 가 사설 상수라 **사본을 만들었다.**
 *   사본은 갈라지고, 갈라지면 **조용히 틀린다**(이 저장소가 반복해 만난 형태).
 *
 * ★**이 잠금이 보는 것** — ⓐ 두 표가 **export 로 나온다** · ⓑ 값이 정본과 같다 ·
 *   ⓒ ★**동작이 안 바뀌었다**(`sajuProfile` 출력이 잠긴 값과 같다).
 * ⚠️**안 보는 것**: 표가 명리적으로 옳은가(그건 이 파일의 축이 아니다 — 값 잠금일 뿐).
 *
 * ⚠️★엔진 파일이라 **코드에는 한글을 안 쓴다**(불변 #1 · edit-guard). 설명은 주석에만.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sajuProfile, STEM_EL, BRANCH_EL } from './saju.js';

/* ── ⓐ·ⓑ 표가 나오고 값이 맞다 ────────────────────────────────────── */

test('X1 both element tables are exported (so the next module need not copy them)', () => {
  assert.ok(Array.isArray(STEM_EL), 'STEM_EL must be an array');
  assert.ok(Array.isArray(BRANCH_EL), 'BRANCH_EL must be an array');
  assert.equal(STEM_EL.length, 10, 'heavenly stems = 10');
  assert.equal(BRANCH_EL.length, 12, 'earthly branches = 12');
});

test('X2 value lock — stems/branches map to the canonical elements', () => {
  // 갑을=목 · 병정=화 · 무기=토 · 경신=금 · 임계=수
  assert.deepEqual([...STEM_EL],
    ['wood', 'wood', 'fire', 'fire', 'earth', 'earth', 'metal', 'metal', 'water', 'water']);
  // 자수 · 축토 · 인목 · 묘목 · 진토 · 사화 · 오화 · 미토 · 신금 · 유금 · 술토 · 해수
  assert.deepEqual([...BRANCH_EL],
    ['water', 'earth', 'wood', 'wood', 'earth', 'fire', 'fire', 'earth', 'metal', 'metal', 'earth', 'water']);
});

test('X3 frozen — an outside edit would silently give the next module a different table', () => {
  assert.ok(Object.isFrozen(STEM_EL), 'STEM_EL must be frozen');
  assert.ok(Object.isFrozen(BRANCH_EL), 'BRANCH_EL must be frozen');
});

/* ── ⓒ ★동작 불변(발주가 요구한 그것) ──────────────────────────────── */

/**
 * ★**export 를 더한 것이 출력을 바꾸지 않았다**를 값으로 보인다.
 * 기대값은 **실행해서 받아 적은 값**이다 — 표를 잘못 만지면 여기서 터진다.
 * (골든을 코드에서 다시 계산하면 「같은 코드로 같은 답」이라 0 을 잠근다 · `CLAUDE.md` 규율.)
 * ⚠️★첫 판에 `hour:9` 줄을 **짐작으로** 적었다가 X4 가 빨개졌다 — `fire 2/water 3` 로 썼는데
 *   실제는 `fire 4/water 2` 였다. ★**잠금값은 재서 적는 것이지 예상해서 적는 것이 아니다.**
 *   (그 빨강이 곧 이 잠금이 **실제로 값을 본다**는 증거이기도 하다.)
 */
/* ★★2026-09-05(지시 `0180` 조건 1) — **이 잠금이 옛 값(9일 어긋난 일주)을 잠그고 있었다.**
 *   `0170` 에 이 값을 박을 때 「동작 불변」을 확인하려는 것이었고 그건 그때 맞았다.
 *   ⚠️★그런데 그 값은 **틀린 일주에서 나온 값**이었다 — 그래서 위상 교정이 이 잠금을 **정확히 깨뜨렸다.**
 *   ⇒ ★**그것이 이 잠금이 일한 것이다**(깨져야 할 때 깨졌다). 아래는 교정 뒤 실측값이다.
 *   옛 값(참고 · 지우지 않고 남긴다): 1993 3주 `fire/wood`(fire 2) · 1993+9시 `fire/wood`(fire 4) ·
 *   1980 3주 `earth/wood`(earth 2·metal 2·water 2). */
const FROZEN = [
  { birth: '1993-05-21', hour: undefined, counts: { wood: 1, fire: 1, earth: 1, metal: 1, water: 2 }, dominant: 'water', lacking: 'wood', pillarCount: 3 },
  { birth: '1993-05-21', hour: 9, counts: { wood: 2, fire: 2, earth: 1, metal: 1, water: 2 }, dominant: 'wood', lacking: 'earth', pillarCount: 4 },
  { birth: '1980-11-20', hour: undefined, counts: { wood: 0, fire: 1, earth: 1, metal: 3, water: 1 }, dominant: 'metal', lacking: 'wood', pillarCount: 3 },
];

test('X4 behaviour unchanged — sajuProfile output equals the frozen values', () => {
  for (const f of FROZEN) {
    const p = sajuProfile(f.birth, f.hour);
    assert.deepEqual(p.counts, f.counts, `${f.birth}/${f.hour ?? 'no-hour'} counts`);
    assert.equal(p.dominant, f.dominant, `${f.birth} dominant`);
    assert.equal(p.lacking, f.lacking, `${f.birth} lacking`);
    assert.equal(p.pillarCount, f.pillarCount, `${f.birth} pillarCount`);
  }
});

test('X5 table and output are wired — resolving pillars through the tables reproduces counts', () => {
  const p = sajuProfile('1993-05-21', 9);
  // 구현을 베끼지 않고 **정의대로** 다시 센다(사본이면 0 을 잠근다).
  const counts = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  for (const key of ['year', 'month', 'day', 'hour']) {
    const pillar = p.pillars[key];
    if (!Array.isArray(pillar)) continue;
    counts[STEM_EL[pillar[0]]] += 1;
    counts[BRANCH_EL[pillar[1]]] += 1;
  }
  assert.deepEqual(counts, p.counts,
    'recounting via the exported tables diverged from sajuProfile counts');
});
