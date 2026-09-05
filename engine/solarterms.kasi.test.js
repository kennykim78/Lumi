/**
 * **게이트 S1 — 24절기 천문식 ↔ 1차 대조표 전수**(2026-09-05 · 지시 `0184` 조건 1 · spec-v2 02장 §2).
 *
 * ★`engine/solarterms.js` 를 실을 **자격**이 이 파일이다. 지시 0184 머리:
 *   「식이 696건을 날짜 전건·시각 몇 분 안으로 맞추면 그 식은 대조표에 **검증된** 식이고,
 *    1940~1999 로 넓히는 것은 추정이 아니라 **검증된 함수의 정의역 확장**이다.」
 *
 * ── ★이 잠금이 무는 자리는 셋이다 ─────────────────────────────────────────
 *   S1-a 날짜 — 등재된 표 결함 말고는 **0 불일치**
 *   S1-b 시각 — 표 결함 제외 **max ≤ 3분**
 *   S1-c ★**분 단위 완전일치 개수**(624/692) — 이것이 **날카로운 축**이다.
 *        실측 뮤테이션(`_workspace/0184/s1-mutation.txt`): 황경에 0.5" 만 실어도 624→581,
 *        1"→447, 3"→1 로 무너진다. 반면 max 기준은 5" 까지 안 운다.
 *        ⇒ ★**max 만 잠그면 「무르다」** — 개수를 같이 잠근다(「바꿔서 아무것도 안 울면 잣대가 없는 것이다」).
 *
 * ── ★절기 이름을 코드에 안 적는다 ────────────────────────────────────────
 *   픽스처의 `dateName` 은 한국어다. 엔진 파일에 그 문자열을 적으면 불변 #1 위반이고,
 *   `\u` 로 돌려 적는 것은 **기계를 피하는 것**이지 지키는 것이 아니다.
 *   ⇒ ★**구조로 매긴다**: 한 해의 24행을 날짜순으로 세우면 그 순서가 곧 `TERM_LONGITUDES` 다.
 *     이름은 **불투명 문자열**로만 다루고(S1-e 가 이름↔자리의 1:1 을 확인한다), 뜻은 안 쓴다.
 *
 * ── ★표 자체가 자기모순인 행 넷 — 세고 적는다 ────────────────────────────
 *   「우리와 달라서」 뺀 것이 아니다. **자 셋이 같은 행을 가리켰다**:
 *     ① 식 ↔ 표  ② 표의 시각에서 잰 황경(정의 축)  ③ 절기 쌍 간격의 29년 중앙값(★우리 계산 0)
 *   실측: `_workspace/0184/outlier-probe.mjs` · `interval-probe.mjs`.
 *   ⛔픽스처는 **한 바이트도 안 고쳤다**(README §갱신조건 3).
 *
 * ⚠️ **이 잠금이 못 보는 것**: 2000~2028 **밖**(표가 그것뿐이다 — 창 밖의 다른 다리는
 *   `solarterms.meeus.test.js` 의 출판 검산값 두 점) · 월주로의 배선(그건 `saju.js` 쪽 잠금이다).
 *
 * ⚠️엔진 파일이라 **코드에 한글을 안 쓴다**(불변 #1 · edit-guard). 설명은 주석에만.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { solarTermInstant, jdFromGregorian, TERM_LONGITUDES, MAJOR_TERM_LONGITUDES, monthBranchOfMajorTerm } from './solarterms.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const fx = JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/external/kasi-solarterms-2000-2028.json'), 'utf8'));

/**
 * ★행 → 황경을 **구조로** 매긴다: 해마다 날짜순 i 번째 = `TERM_LONGITUDES[i]`.
 * 그래서 이 파일은 절기 이름의 뜻을 모른 채로도 전수 대조를 할 수 있다.
 */
function indexed() {
  const byYear = new Map();
  for (const t of fx.terms) {
    const y = Math.floor(Number(t.locdate) / 10000);
    if (!byYear.has(y)) byYear.set(y, []);
    byYear.get(y).push(t);
  }
  const rows = [];
  for (const [y, list] of byYear) {
    list.sort((a, b) => Number(a.locdate) - Number(b.locdate));
    if (list.length !== 24) throw new Error(`year ${y} has ${list.length} rows, expected 24`);
    list.forEach((t, i) => rows.push({ t, i, y, lon: TERM_LONGITUDES[i] }));
  }
  return rows;
}

/** ★표 결함 넷 — `locdate:자리번호` → 무엇이 어긋났고 **무슨 자로** 봤나. */
const SOURCE_DEFECTS = new Map([
  ['20190120:1', 'kst="1760" (minute 60) — unreadable; excluded from the TIME denominator only'],
  ['20110121:1', 'date is one day late; ruler2 lambda=301.017 (300 expected), ruler3 gap +24.00h/-24.00h'],
  ['20111108:20', 'time is ~5.9h late; ruler2 lambda=225.245 (225 expected), ruler3 gap +5.78h/-5.82h'],
  ['20150622:11', 'time is 20min late; ruler2 lambda=90.0133 (table 0158 vs formula 0138)'],
]);

/** 한 행을 잰다 — 날짜 일치 여부와 분 단위 차이. */
function measure({ t, i, lon }) {
  const ymd = String(t.locdate);
  const y = Number(ymd.slice(0, 4)); const mo = Number(ymd.slice(4, 6)); const d = Number(ymd.slice(6, 8));
  const kst = String(t.kst).trim();
  const readable = /^\d{4}$/.test(kst) && Number(kst.slice(0, 2)) <= 23 && Number(kst.slice(2)) <= 59;
  const ours = solarTermInstant(y, lon);
  const sameDate = ours.year === y && ours.month === mo && ours.day === d;
  let diff = null;
  if (readable) {
    const shiftMin = (jdFromGregorian(ours.year, ours.month, ours.day) - jdFromGregorian(y, mo, d)) * 1440;
    // 표는 초를 **반올림**한다(실측: 반올림 대조 0분 624건 vs 버림 389건) ⇒ 같은 자로 맞춘다.
    diff = Math.abs(Math.round(ours.hour * 60 + ours.minute + ours.second / 60) + shiftMin
      - (Number(kst.slice(0, 2)) * 60 + Number(kst.slice(2))));
  }
  return { key: `${ymd}:${i}`, i, sameDate, diff, readable, ymd };
}

test('S1-0 fixture is the one we recorded — source, range, count', () => {
  assert.match(fx.source, /SpcdeInfoService/);
  assert.equal(fx.range, '2000..2028');
  assert.equal(fx.count, 696);
  assert.equal(fx.terms.length, 696);
  assert.equal(696, 24 * 29, '24 terms x 29 years — no missing year');
  assert.equal(indexed().length, 696);
});

test('S1-a ★date matches the primary table on every row except the documented defect', () => {
  const bad = indexed().map(measure).filter((r) => !r.sameDate);
  const undocumented = bad.filter((r) => !SOURCE_DEFECTS.has(r.key));
  assert.deepEqual(undocumented.map((r) => r.key), [],
    'formula disagrees with the table on dates that are NOT documented table defects');
  assert.equal(bad.length, 1, 'exactly one row has a date defect');
  assert.equal(bad[0].key, '20110121:1');
});

test('S1-b ★time error stays within 3 minutes (defect rows excluded, counted)', () => {
  const rows = indexed().map(measure).filter((r) => r.readable && !SOURCE_DEFECTS.has(r.key));
  assert.equal(rows.length, 692, 'denominator: 696 - 4 documented defects');
  const max = Math.max(...rows.map((r) => r.diff));
  assert.ok(max <= 3, `max time error ${max} min exceeds 3`);
  assert.equal(max, 1, 'observed max is 1 minute — if this moves, say why');
});

test('S1-c ★exact-minute count is the sharp axis — 624 of 692', () => {
  /* 왜 개수인가: max 기준은 황경 오차 5" 까지 안 운다. 개수는 0.5" 에서 624→581 로 운다.
   * ⇒ 이 수가 움직이면 식이 움직인 것이다. 움직였는데 옳다면 **근거와 함께** 이 수를 고친다. */
  const rows = indexed().map(measure).filter((r) => r.readable && !SOURCE_DEFECTS.has(r.key));
  const exact = rows.filter((r) => r.diff === 0).length;
  assert.equal(exact, 624, `exact-minute matches moved (${exact}/692) — the formula changed`);
});

test('S1-d term longitudes and month-opening branches are the definition, not a table copy', () => {
  assert.equal(TERM_LONGITUDES.length, 24);
  assert.deepEqual([...TERM_LONGITUDES], Array.from({ length: 24 }, (_, i) => (285 + i * 15) % 360));
  assert.equal(MAJOR_TERM_LONGITUDES.length, 12);
  // 입춘=인(2) 에서 30도마다 한 칸씩 — 12 절이 12 지지를 한 바퀴 덮는다.
  assert.deepEqual(MAJOR_TERM_LONGITUDES.map(monthBranchOfMajorTerm).sort((a, b) => a - b),
    Array.from({ length: 12 }, (_, i) => i));
  assert.equal(monthBranchOfMajorTerm(315), 2);
  assert.equal(monthBranchOfMajorTerm(285), 1);
  assert.equal(monthBranchOfMajorTerm(255), 0);
});

test('S1-e ★the name-to-slot mapping is 1:1 — the structural indexing is not hiding a shuffle', () => {
  /* 이름의 뜻은 안 쓰지만, **같은 이름이 늘 같은 자리에 오는지**는 확인해야 한다.
   * 안 그러면 「날짜순 i 번째」가 해마다 다른 절기를 가리켜도 조용히 통과한다. */
  const slots = new Map();
  for (const { t, i } of indexed()) {
    const n = String(t.dateName).trim();
    if (!slots.has(n)) slots.set(n, new Set());
    slots.get(n).add(i);
  }
  assert.equal(slots.size, 24, 'exactly 24 distinct names');
  const multi = [...slots].filter(([, s]) => s.size !== 1).map(([n, s]) => `${n}:${[...s]}`);
  assert.deepEqual(multi, [], 'each name must occupy exactly one slot across all 29 years');
});
