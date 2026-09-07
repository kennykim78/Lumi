/**
 * **시기 축 잠금**(2026-09-06 · 지시 `0190` 조건 4 · spec-v2 06장 §2).
 *
 * 자 넷:
 *   L1 ★**일진 33,238 / 33,238** — 1차 픽스처(KASI)와 전수. 이 층의 유일한 외부 기준이다.
 *   L2 ★**자기 복사 0** — 세운·월운·일진이 `sajuProfile` 의 **그 객체**에서 나왔는가.
 *   L3 **세운은 절기년**을 따른다(1월생이 앞 해 간지) · **월운은 절기월**.
 *   L4 ★**모르면 안 낸다** — 용신이 `null` 이면 층도 `null`(0 점이 아니다).
 *
 * ★**대운 넷 추가**(`0192` 조건 5):
 *   L6 ★**감독 손검산 8 행** — `_workspace/0192/hand-4-supervisor-v2.md`(코드 밖 앵커 · 8/8 일치).
 *   L7 ★**성별을 뒤집으면 방향이 정확히 뒤집힌다** — 자기일관성(1차 출처가 없는 층의 유일한 자다).
 *   L8 **대운수 1~10** · `age = max(1, round(raw))` 가 어디서나 성립.
 *   L9 ★**성별 미상 = 둘 다 낸다** — 남자로 폴백하지 않는다(제3조).
 *   L10 **생시 없음** = 간지열은 서고 **대운수만** 비운다(⛔정오 가정 금지).
 *
 * ⚠️ **이 잠금이 못 보는 것**: 「대운수 규약이 옳은가」(반올림/버림 갈림 · 1차 출처 없음 ·
 *   `DAEUN_ROUNDING` 이 코드가 쓰는 것을 말한다) · 원국 × 운 **충돌 우선순위**(06장 §3 · 감독 결정 대기) ·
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
import { luckPillarsAt, luckAt, LUCK_LAYERS, daeun, daeunDirection, daeunCurrent, ageAt, DAEUN_COUNT, DAEUN_ROUNDING } from './luck.js';
import { majorsOfYear } from './solarterms.js';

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

/* ══ 대운 (0192 조건 5) ═══════════════════════════════════════════════════ */

const dae = (birth, hour, gender) => {
  const [y, m, d] = birth.split('-').map(Number);
  return daeun(sajuProfile(birth, hour), gender, { y, m, d, hour });
};

/**
 * 감독 손검산 표 그대로 — `[생일, 생시, 성별, 방향, 절까지 일수, 대운수 raw, 첫 대운 셋]`.
 * ⚠️1차 출처가 아니다(대운엔 없다) — **규약의 손 적용**이고, 그래서 「코드가 자기를 채점」한 건 아니다.
 * 간지는 `[천간, 지지]` 인덱스로 적는다(엔진 파일이라 코드에 한글·한자를 안 쓴다).
 */
const HAND_DAEUN = [
  ['1975-01-01', 6, 'M', 'forward', 5.096, 1.70, [[3, 1], [4, 2], [5, 3]]],
  ['1975-01-01', 6, 'F', 'backward', 24.372, 8.12, [[1, 11], [0, 10], [9, 9]]],
  ['1992-12-31', 7, 'M', 'forward', 5.414, 1.80, [[9, 1], [0, 2], [1, 3]]],
  ['1992-12-31', 7, 'F', 'backward', 24.053, 8.02, [[7, 11], [6, 10], [5, 9]]],
  ['1999-03-03', undefined, 'M', 'backward', null, null, [[1, 1], [0, 0], [9, 11]]],
  ['1999-03-03', undefined, 'F', 'forward', null, null, [[3, 3], [4, 4], [5, 5]]],
  ['2016-02-04', 3, 'M', 'backward', 28.827, 9.61, [[4, 0], [3, 11], [2, 10]]],
  ['2016-02-04', 3, 'F', 'forward', 0.657, 0.22, [[6, 2], [7, 3], [8, 4]]],
];

test('L6 ★the supervisor hand-checked eight — direction, anchor gap, and the first three pillars', () => {
  for (const [birth, hour, g, dir, days, raw, three] of HAND_DAEUN) {
    const r = dae(birth, hour, g);
    assert.equal(r.direction, dir, `${birth} ${g} direction`);
    assert.deepEqual(r.pillars.slice(0, 3), three, `${birth} ${g} first three`);
    assert.equal(r.pillars.length, DAEUN_COUNT);
    if (raw === null) {
      assert.equal(r.daeunAgeRaw, null, `${birth} ${g} no hour -> no age`);
      assert.equal(r.anchor, null);
    } else {
      assert.ok(Math.abs(r.anchor.days - days) < 0.01, `${birth} ${g} gap ${r.anchor.days} != ${days}`);
      assert.ok(Math.abs(r.daeunAgeRaw - raw) < 0.01, `${birth} ${g} raw ${r.daeunAgeRaw} != ${raw}`);
    }
  }
  // 표가 방향 둘·생시 유무 둘을 다 덮는지 — 한쪽만 있으면 그 경로를 안 본 것이다.
  assert.deepEqual([...new Set(HAND_DAEUN.map((h) => h[3]))].sort(), ['backward', 'forward']);
  assert.ok(HAND_DAEUN.some((h) => h[1] === undefined) && HAND_DAEUN.some((h) => h[1] !== undefined));
});

test('L7 ★flipping gender flips the direction exactly — nothing else about the chart moves', () => {
  /* 1차 출처가 없는 층이라 **자기일관성**이 자다. 규칙이 「연간 음양 × 성별」뿐이라면
   * 성별만 바꿨을 때 방향은 반드시 반대여야 하고, 다른 축(연간 음양)은 그대로여야 한다. */
  let yang = 0; let eum = 0;
  for (const [birth, hour] of HAND_DAEUN) {
    const m = dae(birth, hour, 'M'); const f = dae(birth, hour, 'F');
    assert.notEqual(m.direction, f.direction, `${birth}: gender must flip the direction`);
    assert.equal(m.why.yearStemYang, f.why.yearStemYang);
    // 역행은 순행의 거울이다 — 월주에서 ±i 이므로 두 열은 겹치지 않는다(월주 자신은 어느 쪽에도 없다).
    assert.equal(m.pillars.some((p) => f.pillars.some((q) => p[0] === q[0] && p[1] === q[1])), false);
    if (m.why.yearStemYang) yang++; else eum++;
  }
  assert.ok(yang > 0 && eum > 0, 'the table must exercise both yang and eum year stems');
  // 표를 값으로 — 양간+남 = 순행 · 음간+남 = 역행.
  assert.equal(daeunDirection(0, 'M'), 'forward');
  assert.equal(daeunDirection(0, 'F'), 'backward');
  assert.equal(daeunDirection(1, 'M'), 'backward');
  assert.equal(daeunDirection(1, 'F'), 'forward');
});

test('L8 the daeun age stays in 1..10 and always equals max(1, round(raw))', () => {
  /* 측정(`_workspace/0192/daeun-dist.mjs` · 265,904 벌): `raw` 의 정수부는 **9.9% 씩 고르고**,
   * 반올림 뒤 1 이 14.8% · 10 이 6.4% 로 치우친다. ★치우침은 규약(`round-min1`)이 만든 것이지
   * 절기 간격이 치우쳐서가 아니다 — 그래서 `daeunAgeRaw` 를 같이 낸다. */
  assert.equal(DAEUN_ROUNDING, 'round-min1');
  for (const [birth, hour] of HAND_DAEUN) {
    for (const g of ['M', 'F']) {
      const r = dae(birth, hour, g);
      if (r.daeunAge === null) { assert.equal(r.daeunAgeRaw, null); continue; }
      assert.ok(r.daeunAge >= 1 && r.daeunAge <= 10, `${birth} ${g} age ${r.daeunAge}`);
      assert.equal(r.daeunAge, Math.max(1, Math.round(r.daeunAgeRaw)));
      assert.deepEqual(r.startAges, r.pillars.map((_, i) => r.daeunAge + i * 10));
    }
  }
  // ★0.22 는 「0세 대운」이 될 뻔한 자리다 — 최소 1 규약이 실제로 걸리는지 값으로 든다.
  const edge = dae('2016-02-04', 3, 'F');
  assert.ok(edge.daeunAgeRaw < 0.5);
  assert.equal(edge.daeunAge, 1);
});

test('L9 ★unknown gender yields BOTH directions — never a male fallback', () => {
  const r = dae('1975-01-01', 6, null);
  assert.equal(r.direction, null);
  assert.equal(r.pillars, null, 'no single sequence can be chosen');
  assert.equal(r.daeunAge, null);
  assert.equal(r.precision, 'partial');
  const both = r.why.bothDirections;
  assert.deepEqual(Object.keys(both).sort(), ['backward', 'forward']);
  // 그리고 그 둘은 성별을 준 결과와 **같아야** 한다 — 갈라진 경로가 아니라 같은 계산이다.
  assert.deepEqual(both.forward.pillars, dae('1975-01-01', 6, 'M').pillars);
  assert.deepEqual(both.backward.pillars, dae('1975-01-01', 6, 'F').pillars);
  assert.deepEqual(both.forward.daeunAge, dae('1975-01-01', 6, 'M').daeunAge);
  // 'unknown' 같은 다른 문자열도 성별이 아니다(⛔조용히 남자로 떨어지지 않는다).
  assert.equal(dae('1975-01-01', 6, 'unknown').direction, null);
  assert.equal(daeunDirection(0, undefined), null);
});

test('L10 ★no hour: the sequence stands, only the age is unknown (no noon assumption)', () => {
  const withHour = dae('1999-03-03', 12, 'M');
  const without = dae('1999-03-03', undefined, 'M');
  // 간지열은 월주에서 나오므로 생시와 무관하다 — 같아야 한다.
  assert.deepEqual(without.pillars, withHour.pillars);
  assert.equal(without.direction, withHour.direction);
  // ⛔모르는 칸만 비운다. 정오로 채웠다면 아래 셋이 숫자였을 것이다.
  assert.equal(without.daeunAge, null);
  assert.equal(without.daeunAgeRaw, null);
  assert.equal(without.anchor, null);
  assert.equal(without.startAges, null);
  assert.equal(without.precision, 'partial');
  assert.equal(withHour.precision, 'full');
  // ⛔용신 favor 는 이 층이 안 낸다(발주) — 붙어 있으면 05장 경계가 무너진 것이다.
  for (const k of ['favor', 'band', 'value']) assert.equal(k in without, false, `daeun must not carry ${k}`);
});

/**
 * 대운 경계 손검산 — `_workspace/0196/hand-4-current.md` 에 **코드 전에** 적은 표 그대로.
 * `[생일, 생시, 성별, when, index, startAge, [천간,지지]]` · `index === null` 이면 `current` 가 없다.
 */
const HAND_CURRENT = [
  ['1992-12-31', 7, 'M', '2024-12-30', 2, 22, [1, 3]],    // 생일 **전날** — 만나이 31
  ['1992-12-31', 7, 'M', '2024-12-31', 3, 32, [2, 4]],    // 생일 **당일** — 만나이 32 ⇒ 대운이 바뀐다
  ['1975-01-01', 6, 'M', '1976-12-31', null, null, null], // ★첫 대운(2세) 전 — 없다
  ['1975-01-01', 6, 'M', '1977-01-01', 0, 2, [3, 1]],
  ['2016-02-04', 3, 'F', '2026-09-07', 0, 1, [6, 2]],
  ['2016-02-04', 3, 'F', '2027-02-04', 1, 11, [7, 3]],
];

test('L12 ★the daeun boundary moves on the birthday itself — six hand-checked rows', () => {
  for (const [birth, hour, g, when, index, startAge, pil] of HAND_CURRENT) {
    const [y, m, d] = birth.split('-').map(Number);
    const natal = sajuProfile(birth, hour);
    const s = strengthOf(natal, { y, m, d, hour });
    const c = daeunCurrent(daeun(natal, g, { y, m, d, hour }), { y, m, d }, when, judge(natal, s));
    if (index === null) { assert.equal(c, null, `${birth} ${when} must have no current daeun`); continue; }
    assert.equal(c.index, index, `${birth} ${when} index`);
    assert.equal(c.startAge, startAge);
    assert.equal(c.endAge, startAge + DAEUN_COUNT);
    assert.deepEqual(c.pillar, pil);
    assert.ok(c.favor, 'a known judgment gives a favor here');
  }
  // 만나이는 **정수**다(반올림 0) — 생일 전날/당일이 정확히 한 살 차이.
  assert.equal(ageAt({ y: 1992, m: 12, d: 31 }, '2024-12-30'), 31);
  assert.equal(ageAt({ y: 1992, m: 12, d: 31 }, '2024-12-31'), 32);
  assert.equal(ageAt({ y: 1992, m: 12, d: 31 }, '1992-12-31'), 0);
  // 표가 「경계 바로 앞뒤」를 실제로 태우는지 — 아니면 경계를 안 본 것이다.
  assert.equal(HAND_CURRENT.filter((r) => r[4] !== null).length, 5);
  assert.ok(HAND_CURRENT.some((r) => r[4] === null), 'and one row before the first daeun');
});

test('L13 ★three ways to have no current daeun — and they stay distinguishable', () => {
  const at = (hour, g, when) => {
    const natal = sajuProfile('1992-12-31', hour);
    const s = strengthOf(natal, { y: 1992, m: 12, d: 31, hour });
    const dae = daeun(natal, g, { y: 1992, m: 12, d: 31, hour });
    return { dae, cur: daeunCurrent(dae, { y: 1992, m: 12, d: 31 }, when, judge(natal, s)) };
  };
  const noGender = at(7, null, '2026-09-07');
  const noHour = at(undefined, 'M', '2026-09-07');
  const tooYoung = at(7, 'M', '1993-06-01');
  for (const x of [noGender, noHour, tooYoung]) assert.equal(x.cur, null);
  // ⛔셋을 같은 `null` 로 뭉개도 **원인은 남는다** — 그래서 사유 필드를 안 만든다.
  assert.ok(Array.isArray(noGender.dae.direction) || noGender.dae.direction === null);
  assert.equal(noGender.dae.startAges, null, 'gender unknown: no ages at all');
  assert.equal(noHour.dae.daeunAge, null, 'hour unknown: age is null');
  assert.ok(Array.isArray(tooYoung.dae.startAges), 'too young: the ages exist, we are just before them');
  assert.ok(tooYoung.dae.startAges[0] > ageAt({ y: 1992, m: 12, d: 31 }, '1993-06-01'));
});

test('L11 ★one term cache, not two — the duplicate in luck.js is gone (order 0194 cond 4)', () => {
  /* `0192` 때는 `solarterms.js` 가 허용 목록 밖이라 여기에 같은 캐시를 **복제**했었다.
   * 캐시가 두 벌이면 절입 시각이 두 곳에서 갈릴 수 있다 — 이 저장소가 이미 두 번 겪은 형태다. */
  const src = readFileSync(join(ROOT, 'engine/luck.js'), 'utf8');
  assert.doesNotMatch(src, /new\s+Map\s*\(/, 'luck.js must hold no cache of its own');
  assert.match(src, /majorsOfYear/, 'it must use the exported one');

  // export 가 실제로 서 있고 모양이 계약대로인가 — 12개 · 내림차순 · `{lon, at}`.
  const list = majorsOfYear(2000);
  assert.equal(list.length, 12);
  for (const m of list) assert.deepEqual(Object.keys(m).sort(), ['at', 'lon']);
  for (let i = 1; i < list.length; i++) {
    assert.ok(list[i].at.jdKST < list[i - 1].at.jdKST, 'the export is DESCENDING (solarMonthAt depends on it)');
  }
  // 그리고 대운은 **오름차순**을 쓴다 — 뒤집기가 실제로 일어나는지 값으로 든다.
  const asc = list.map((x) => x.at).sort((a, b) => a.jdKST - b.jdKST);
  assert.notDeepEqual(asc.map((x) => x.longitude), list.map((x) => x.lon), 'the two orders differ');
  // 손검산 8 은 위 L6 이 이미 지킨다 — 여기서는 「캐시를 옮겨도 값이 같다」만 본다.
  assert.equal(dae('2016-02-04', 3, 'M').anchor.days.toFixed(3), '28.827');
});
