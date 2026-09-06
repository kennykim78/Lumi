/**
 * **시기 축 잠금**(2026-09-06 · 지시 `0190` 조건 4 · spec-v2 06장 §2).
 *
 * 자 넷:
 *   L1 ★**일진 33,238 / 33,238** — 1차 픽스처(KASI)와 전수. 이 층의 유일한 외부 기준이다.
 *   L2 ★**자기 복사 0** — 세운·월운·일진이 `sajuProfile` 의 **그 객체**에서 나왔는가.
 *   L3 **세운은 절기년**을 따른다(1월생이 앞 해 간지) · **월운은 절기월**.
 *   L4 ★**모르면 안 낸다** — 용신이 `null` 이면 층도 `null`(0 점이 아니다).
 *
 * ⚠️ **이 잠금이 못 보는 것**: 대운(구현 0 · 성별 미정) · 원국 × 운 **충돌 우선순위**(06장 §3 · 05장 뒤) ·
 *   「이 favor 가 옳은가」(판단층엔 1차 출처가 없다).
 *
 * ⚠️엔진 파일이라 코드에 한글을 안 쓴다(불변 #1).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { sajuProfile } from './saju.js';
import { strengthOf } from './strength.js';
import { judge } from './yongshin.js';
import { luckPillarsAt, luckAt, LUCK_LAYERS } from './luck.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const fx = JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/external/kasi-ilju-1940-2030.json'), 'utf8'));

test('L1 ★iljin matches the primary source on all 33,238 days', () => {
  let checked = 0; let bad = 0; let first = null;
  for (const row of fx.days) {
    const [stem, branch] = luckPillarsAt(row.date).day;
    if (stem !== row.stem || branch !== row.branch) { bad++; if (!first) first = row.date; }
    checked++;
  }
  assert.equal(checked, 33238);
  assert.equal(bad, 0, `iljin diverges on ${bad} days (first: ${first})`);
});

test('L2 ★no private copy — the three layers come out of sajuProfile itself', () => {
  /* 사본을 만들면 절기년 경계·五虎遁·dayIndex 교정이 두 벌이 되고 한쪽만 고치는 날 조용히 틀린다.
   * ⇒ **같은 객체인지**를 본다(값이 같은 것으로는 사본을 못 가른다). */
  for (const date of ['1975-01-01', '1992-12-31', '2026-08-05', '2016-02-04']) {
    const p = sajuProfile(date).pillars;
    const l = luckPillarsAt(date);
    for (const layer of LUCK_LAYERS) {
      assert.deepEqual(l[layer], p[layer], `${date} ${layer} value`);
    }
    // 개수도 든다 — 층이 셋이어야 한다(시운은 06장 §4 가 안 만든다).
    assert.deepEqual(Object.keys(l).sort(), ['day', 'month', 'year']);
  }
});

test('L3 ★the year layer follows the TERM year, and the month layer the term month', () => {
  /* 세운이 달력년이면 1월 1일에 간지가 바뀐다. 절기년이면 **입춘**에서 바뀐다 — 값으로 가른다. */
  const beforeIpchun = luckPillarsAt('2000-02-03').year;
  const afterIpchun = luckPillarsAt('2000-02-05').year;
  assert.notDeepEqual(beforeIpchun, afterIpchun, 'the year ganji must roll at ipchun');
  assert.deepEqual(luckPillarsAt('2000-01-15').year, beforeIpchun, 'January still belongs to the previous term year');
  assert.deepEqual(luckPillarsAt('1999-12-20').year, beforeIpchun, 'and so does the previous December');
  // 월운도 같은 축 — 절입 전후로 월지가 다르다.
  assert.notDeepEqual(luckPillarsAt('2000-02-03').month, luckPillarsAt('2000-02-05').month);
});

test('L4 ★no yongshin -> no favor (05 §6) — null, not zero', () => {
  const natal = sajuProfile('1940-01-06');            // 절입일 + 생시 없음 -> band uncertain
  const s = strengthOf(natal, { y: 1940, m: 1, d: 6 });
  assert.equal(s.band, 'uncertain');
  const j = judge(natal, s);
  assert.equal(j, null);
  const l = luckAt(j, '2026-08-05');
  for (const layer of LUCK_LAYERS) assert.equal(l[layer], null, `${layer} must be null, not 0`);
  assert.ok(l.pillars.day, 'the ganji themselves are still facts — they stay');
});

test('L5 a normal chart gets three bands on one date', () => {
  const natal = sajuProfile('1992-12-31', 7);
  const s = strengthOf(natal, { y: 1992, m: 12, d: 31, hour: 7 });
  const j = judge(natal, s);
  assert.ok(j);
  const l = luckAt(j, '2026-08-05');
  const BANDS = ['good', 'smooth', 'neutral', 'caution', 'hard'];
  for (const layer of LUCK_LAYERS) {
    assert.ok(BANDS.includes(l[layer].band), `${layer} band ${l[layer].band}`);
    assert.ok(l[layer].value >= -4 && l[layer].value <= 4, `${layer} value out of range`);
  }
  // 같은 날 같은 사람이면 늘 같은 값(제5조 · rng 0).
  assert.deepEqual(luckAt(j, '2026-08-05'), l);
});
