/**
 * 윤달 「몰라요」 ∧ 두 후보 — **트레이스 한 벌로 합치기** 잠금(spec-v2 11장 §2-b · 판정 `0360` §11 · 행 L3).
 *
 * 자:
 *   M1 ★잠금 ① 항등원 — 합치기 함수에 같은 날 한 벌 둘을 주면 사실 층(`calendar.pillars`·`termYear`·`natal`)이
 *      그 한 벌과 바이트 동일(빠진 기둥 0 ⇒ 규칙 2 가 아무것도 안 뺀다).
 *   M2 ★잠금 ② 양력 · 메타 없음 — `input` 키 집합 그대로(새 키 0) · 음력 표지(`lunarDate`) 는 음력일 때만.
 *      (HEAD 바이트 동일 원자료는 worktree 대조 `_workspace/0360/L3/` — 이 시험은 키 축만 본다.)
 *   M3 ★잠금 ③ 결정론 — 같은 입력 두 번 → 같은 JSON.
 *   M4 ★잠금 ④ 키 이름 집합 — `judgment`·`flow`·`today` = 기존 uncertain 판(1940-01-06) 과 기계 대조 · `natal` = `{}` ·
 *      값 = 11장 §2-b 표(null 자리 전수).
 *   M5 ★잠금 ⑤ 규칙 2 — 오행 수가 **우연히** 같은 쌍에서도 `natal` 은 비어야 한다(값 비교로 바꾸면 운다).
 *   M6 남는 기둥 분포(생시 없음 · 12 시 × 성별 셋) = 원자료 `probe-pillars.txt` 의 절대수 · 일주 남음 0 · natal {} 전수.
 *   M7 입력 계약 위반 = TypeError(조용히 한 후보로 떨어지지 않는다).
 *   M8 `dayElementOf` 는 일간 없는 트레이스에서 던진다(채우지 않는다).
 *   M9 `planFor` 넘기기 — 합친 트레이스에서 안 던지고 결정론 · 양력은 옛 서명 결과와 같다.
 *   M10 그 날이 한 후보에만 있는 25 일 — L2 가 날짜 하나를 준다(합치기 갈래에 안 들어간다).
 *
 * ⚠️★**이 자가 못 보는 것**: 생시 25 전수(0~23 + 없음)는 무거워 여기서 두 칸(없음 · 12 시)만 돈다 —
 *   전수는 `_workspace/0360/L3/sweep.mjs` 원자료 · 화면(O1) · `when` 하나(2026-10-15).
 * ⚠️엔진 파일이라 코드 문자열에 한글을 안 쓴다(불변 #1).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judgeToday, mergeLeapCandidates, dayElementOf, LEAP_REASON } from './judge.js';
import { precisionAt } from './saju.js';
import { planFor, planFromTrace } from './plan.js';
import { lunarToSolar, lunarMonthInfo } from './lunar.js';
import { LUNAR_TABLE } from '../locale/kr/lunarTable.js';

const WHEN = '2026-10-15';
const J = (x) => JSON.stringify(x);

/** 윤달 있는 해의 윤달 번호 달 — 날마다 L2 의 답(두 후보 / 한 후보). */
function leapDays() {
  const two = [];
  const one = [];
  const first = LUNAR_TABLE.firstYear;
  const last = first + LUNAR_TABLE.years.length - 1;
  for (let y = first; y <= last; y++) {
    const info = lunarMonthInfo(LUNAR_TABLE, y);
    if (info.status !== 'ok' || info.leapMonth === null) continue;
    for (let d = 1; d <= 30; d++) {
      const q = { y, m: info.leapMonth, d, leap: null };
      const r = lunarToSolar(LUNAR_TABLE, q);
      if (r.status !== 'ok') continue;
      const lunarDate = `${y}-${String(info.leapMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      (r.dates.length === 2 ? two : one).push({ q, lunarDate, dates: r.dates });
    }
  }
  return { two, one };
}
const DAYS = leapDays();

/** 두 후보 입력 — 덱 자리 `birth` 는 평달 후보(10장 §7-6 · 사실 주장이 아니다). */
const leapInput = (row, hour, gender = null) => ({
  birth: row.dates[0], hour, gender, when: WHEN,
  calendar: 'lunar', leapMonth: null, lunarDate: row.lunarDate, birthCandidates: [row.dates[0], row.dates[1]],
});

/** 키 이름 경로 — 값이 객체면 내려가고(배열은 첫 칸만 모양으로), 아니면 멈춘다. */
function keyPaths(v, pre = '') {
  if (v === null || typeof v !== 'object') return [pre];
  if (Array.isArray(v)) return v.length ? keyPaths(v[0], `${pre}[]`) : [`${pre}[]`];
  const out = [pre];
  for (const k of Object.keys(v)) out.push(...keyPaths(v[k], `${pre}.${k}`));
  return out;
}
/** 키 이름만 — 값이 null 이 된 자리는 그 자리 이름까지만 남는다(키 유지 · 값 null). */
function keyNames(v, pre = '') {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return [pre];
  const out = [pre];
  for (const k of Object.keys(v)) out.push(...keyNames(v[k], `${pre}.${k}`));
  return out;
}

test('M0 the sample space is the one the probe measured — 959 two-candidate days · 25 one-candidate days · 33 chunks', () => {
  assert.equal(DAYS.two.length, 959);
  assert.equal(DAYS.one.length, 25);
  assert.equal(new Set(DAYS.two.map((r) => r.q.y)).size, 33);
});

test('M1 lock 1 — merging a one-set trace with itself keeps the fact layers byte-identical (identity element)', () => {
  let n = 0;
  for (const birth of ['1990-05-17', '1940-01-06', '1992-12-31', '2000-02-04']) {
    for (const hour of [undefined, 0, 12, 23]) {
      const t = judgeToday({ birth, hour, when: WHEN });
      const m = mergeLeapCandidates(t, t);
      assert.equal(J(m.calendar.pillars), J(t.calendar.pillars), `${birth} ${hour} pillars`);
      assert.equal(m.calendar.termYear, t.calendar.termYear, `${birth} ${hour} termYear`);
      assert.equal(J(m.natal), J(t.natal), `${birth} ${hour} natal`);
      n++;
    }
  }
  assert.equal(n, 16);
});

test('M2 lock 2 — a solar input with no meta gets no new input key; lunarDate rides only on lunar', () => {
  const t = judgeToday({ birth: '1990-05-17', hour: 10, when: WHEN });
  assert.deepEqual(Object.keys(t.input),
    ['birthDate', 'birthTime', 'birthPlace', 'calendar', 'leapMonth', 'gender', 'confidence']);
  assert.equal(t.input.calendar, 'solar');
  const lu = judgeToday({ birth: '1990-05-17', hour: 10, when: WHEN, calendar: 'lunar', leapMonth: false, lunarDate: '1990-04-23' });
  assert.deepEqual(Object.keys(lu.input),
    ['birthDate', 'birthTime', 'birthPlace', 'calendar', 'leapMonth', 'lunarDate', 'gender', 'confidence']);
  assert.equal(lu.input.birthDate, '1990-05-17');
  assert.equal(lu.input.confidence.calendar, 'confirmed');
  // a confirmed lunar user: every layer but input equals the solar trace of the same day
  const { input: _a, ...restSolar } = t;
  const { input: _b, ...restLunar } = lu;
  assert.equal(J(restLunar), J(restSolar));
});

test('M3 lock 3 — deterministic: the same two-candidate input twice gives the same JSON', () => {
  for (const row of DAYS.two.slice(0, 40)) {
    for (const hour of [undefined, 12]) {
      assert.equal(J(judgeToday(leapInput(row, hour))), J(judgeToday(leapInput(row, hour))), row.lunarDate);
      assert.equal(J(judgeToday(leapInput(row, hour), {})), J(judgeToday(leapInput(row, hour), {})), row.lunarDate);
    }
  }
});

test('M4 lock 4 — judgment/flow/today key names equal the existing uncertain trace; natal is {}; values follow the s2-b table', () => {
  const sample = judgeToday({ birth: '1940-01-06', when: WHEN });
  assert.equal(sample.judgment.strength.band, 'uncertain', 'reference sample is no longer uncertain — lock is vacuous');
  const ref = (layer) => keyNames(sample[layer]).sort();
  let n = 0;
  for (const row of DAYS.two) {
    for (const hour of [undefined, 12]) {
      const m = judgeToday(leapInput(row, hour));
      assert.deepEqual(Object.keys(m), ['input', 'calendar', 'natal', 'judgment', 'flow', 'today']);
      for (const layer of ['judgment', 'today']) {
        assert.deepEqual(keyNames(m[layer]).sort(), ref(layer), `${row.lunarDate} ${layer}`);
      }
      // flow: the same key names down to each field (sequence/direction may be null — key kept)
      assert.deepEqual(Object.keys(m.flow), Object.keys(sample.flow));
      for (const k of Object.keys(sample.flow)) {
        assert.deepEqual(Object.keys(m.flow[k]), Object.keys(sample.flow[k]), `${row.lunarDate} flow.${k}`);
      }
      assert.deepEqual(m.natal, {}, `${row.lunarDate} natal`);
      // values — table s2-b
      const s = m.judgment.strength;
      assert.deepEqual([s.score, s.band, s.parts, s.rooted, s.hourMissing], [null, 'uncertain', null, null, hour === undefined]);
      assert.equal(m.judgment.yongshin, null);
      for (const k of ['day', 'month', 'year']) {
        assert.equal(m.flow[k].favor, null);
        assert.equal(J(m.flow[k].pillar), J(sample.flow[k].pillar), 'flow pillar is the day, not the person');
      }
      const d = m.flow.daeun;
      assert.deepEqual([d.ageRaw, d.age, d.current, d.currentReason, d.precision],
        [[null, null], [null, null], null, LEAP_REASON, 'partial']);
      assert.equal(J(d.direction), J(['forward', 'backward']), 'year pillar always stays -> direction stays');
      assert.equal(d.sequence === null, !('month' in m.calendar.pillars), 'sequence follows the month pillar');
      assert.equal(m.today.favor, m.flow.day.favor, 'today.favor must be the SAME object as flow.day.favor (plan T6)');
      assert.equal(m.today.favor, null);
      assert.deepEqual(m.today.context.map((c) => c.favor), [null, null, null]);
      assert.equal(m.calendar.precision.month, 'partial');
      assert.equal(m.calendar.precision.day, 'partial');
      assert.equal(m.calendar.precision.reason.split('+')[0], LEAP_REASON);
      // input — ch.11 s2 row
      assert.deepEqual(Object.keys(m.input),
        ['birthDate', 'birthTime', 'birthPlace', 'calendar', 'leapMonth', 'lunarDate', 'birthCandidates', 'gender', 'confidence']);
      assert.equal(m.input.birthDate, null);
      assert.deepEqual(m.input.birthCandidates, row.dates);
      assert.equal(m.input.confidence.calendar, 'partial');
      n++;
    }
  }
  assert.equal(n, 959 * 2);
});

test('M4-b gender M/F — currentReason is still leap-unknown (leap > gender > hour) and ages are plain null', () => {
  for (const row of DAYS.two.slice(0, 60)) {
    for (const gender of ['M', 'F']) {
      for (const hour of [undefined, 12]) {
        const d = judgeToday(leapInput(row, hour, gender)).flow.daeun;
        assert.equal(d.currentReason, LEAP_REASON);
        assert.equal(d.current, null);
        assert.equal(d.ageRaw, null);
        assert.equal(d.age, null);
        assert.equal(typeof d.direction, 'string');
      }
    }
  }
});

test('M5 lock 5 — rule 2: coincidentally equal element counts do NOT survive (natal follows its sources)', () => {
  // fixture: pairs whose two candidate charts have the SAME element counts though a pillar dropped
  const coincident = [];
  for (const row of DAYS.two) {
    const a = judgeToday({ birth: row.dates[0], when: WHEN });
    const b = judgeToday({ birth: row.dates[1], when: WHEN });
    if (J(a.natal.elements) === J(b.natal.elements)) coincident.push(row);
  }
  assert.ok(coincident.length >= 1, 'no coincident-elements pair — lock 5 is vacuous');
  for (const row of coincident) {
    assert.deepEqual(judgeToday(leapInput(row, undefined)).natal, {}, row.lunarDate);
  }
  assert.equal(coincident.length, 66, 'probe-pillars natalSurvivors (no hour): elements 19 + dayStem+elements 42 + +tenGods 5');
});

test('M6 remaining pillars — absolute counts equal the probe (no hour · 12h) for every gender; day pillar never stays', () => {
  const expect = {
    none: { year: 918, 'year+month': 41 },
    12: { year: 268, 'year+month': 22, 'year+hour': 649, 'year+month+hour': 20 },
  };
  for (const gender of [null, 'M', 'F']) {
    for (const [tag, hour] of [['none', undefined], ['12', 12]]) {
      const dist = {};
      for (const row of DAYS.two) {
        const k = Object.keys(judgeToday(leapInput(row, hour, gender)).calendar.pillars).join('+');
        dist[k] = (dist[k] || 0) + 1;
      }
      assert.deepEqual(dist, expect[tag], `gender ${gender} hour ${tag}`);
    }
  }
});

test('M7 input contract — violations throw a TypeError instead of falling back to one candidate', () => {
  const row = DAYS.two[0];
  const base = leapInput(row, undefined);
  const bad = [
    { ...base, birthCandidates: [row.dates[0]] },
    { ...base, birthCandidates: [row.dates[0], row.dates[0]] },
    { ...base, birthCandidates: [row.dates[0], row.dates[1], row.dates[1]] },
    { ...base, calendar: 'solar' },
    { ...base, leapMonth: false },
    { ...base, leapMonth: true },
    { ...base, lunarDate: undefined },
    { ...base, birthCandidates: 'x' },
    { birth: '1990-05-17', when: WHEN, lunarDate: '1990-04-23' },
  ];
  for (const p of bad) assert.throws(() => judgeToday(p), TypeError, J(p));
});

test('M8 dayElementOf throws on a trace with no day stem — it does not fill', () => {
  const m = judgeToday(leapInput(DAYS.two[0], undefined));
  assert.throws(() => dayElementOf(m), TypeError);
  const t = judgeToday({ birth: '1990-05-17', when: WHEN });
  assert.equal(typeof dayElementOf(t), 'string');
});

test('M9 planFor passes the lunar keys through — no throw on merged traces, deterministic, solar unchanged', () => {
  for (const row of DAYS.two) {
    for (const hour of [undefined, 12]) {
      for (const gender of [null, 'M']) {
        const person = leapInput(row, hour, gender);
        const p1 = planFor(person, WHEN);
        assert.equal(J(p1), J(planFor(person, WHEN)));
        assert.equal(J(p1), J(planFromTrace(judgeToday(person, {}), WHEN)));
        assert.deepEqual(p1.instrument.why.candidates, hour === undefined ? ['almanac'] : []);
      }
    }
  }
  // solar: the widened signature gives the same plan as the old call shape
  for (const person of [{ birth: '1990-05-17', hour: 10 }, { birth: '1985-12-24' }]) {
    assert.equal(J(planFor(person, WHEN)),
      J(planFromTrace(judgeToday({ birth: person.birth, hour: person.hour, when: WHEN }, {}), WHEN)));
  }
});

test('M10 a day that exists in only one of the two months — L2 returns ONE date (no merge branch)', () => {
  assert.equal(DAYS.one.length, 25);
  for (const row of DAYS.one) {
    assert.equal(row.dates.length, 1);
    assert.equal(row.q.d, 30, 'only day 30 can be one-sided');
  }
});

/* ── G1 (0360 L3 qa) — `calendar.precision.reason` = 'leap-unknown' + 두 후보 사유 토큰의 합집합(정해진 순서) ──
 * 11장 §2-b `calendar.precision` 행: 「`'leap-unknown'` 앞에 두 후보 사유의 합집합(기존 `+` 이음 · 정해진 순서)」.
 * 「정해진 순서」 = 기존 `+` 이음 차례 = `saju.js precisionAt` 이 잇는 차례(범위밖 · 절입일-시없음 · 자정절입 · 야자시).
 * 기대값은 두 후보를 **따로** `judgeToday` 로 판정해 얻은 사유를 이 정의대로 다시 계산한다(구현 mergedReason 을 베끼지 않는다).
 * 못 보는 것: 위 차례 자체의 옳음(장은 「기존 이음」이라고만 적는다) · `out-of-range` 토큰(윤달 표 범위 안에선 안 나온다 → 통합 합집합엔 있으나 표본 0).
 */
const TOKEN_ORDER = ['out-of-range', 'term-day-no-hour', 'midnight-term', 'late-ja-hour'];

function expectedLeapReason(row, hour) {
  const reasons = row.dates.map((b) => judgeToday({ birth: b, hour, when: WHEN }).calendar.precision.reason);
  const seen = new Set();
  for (const r of reasons) if (r !== null) for (const tok of r.split('+')) seen.add(tok);
  for (const tok of seen) assert.ok(TOKEN_ORDER.includes(tok), `unknown token ${tok}`);
  return { reasons, expected: ['leap-unknown', ...TOKEN_ORDER.filter((tok) => seen.has(tok))].join('+') };
}

test('G1 precision.reason of the merged trace = leap-unknown + union of both candidates\' reason tokens, in fixed order', () => {
  const stat = { total: 0, differing: 0, extraTermDay: 0, extraLateJa: 0, extraMidnight: 0, hasExtra: 0 };
  for (const row of DAYS.two) {
    for (const hour of [undefined, 12, 23]) {
      const { reasons, expected } = expectedLeapReason(row, hour);
      const got = judgeToday(leapInput(row, hour)).calendar.precision.reason;
      assert.equal(got, expected, `${row.lunarDate} hour=${hour} candidates=${JSON.stringify(reasons)}`);
      stat.total++;
      if (reasons[0] !== reasons[1]) stat.differing++;
      if (expected !== LEAP_REASON) stat.hasExtra++;
      if (reasons.filter((r) => r && r.includes('term-day-no-hour')).length === 1) stat.extraTermDay++;
      if (reasons.filter((r) => r && r.includes('midnight-term')).length === 1) stat.extraMidnight++;
      if (hour === 23) stat.extraLateJa++;
    }
  }
  // 양성 대조 — 표본이 공허하지 않다: 후보 사유가 서로 다른 경우 · 한쪽에만 있는 절입일 · 야자시 토큰이 실제로 든다.
  assert.equal(stat.total, 959 * 3);
  assert.ok(stat.differing > 0, 'no sample where the two candidate reasons differ — lock is vacuous');
  assert.ok(stat.extraTermDay > 0, 'no sample with term-day-no-hour on one candidate only');
  assert.ok(stat.extraLateJa > 0 && stat.hasExtra > stat.differing, 'no sample with extra tokens');
});

test('G1-b pinned sample — a candidate pair whose reasons differ (term-day-no-hour on one side) merges to the ordered union', () => {
  const hit = DAYS.two.find((row) => {
    const rs = row.dates.map((b) => judgeToday({ birth: b, when: WHEN }).calendar.precision.reason);
    return rs[0] !== rs[1] && rs.some((r) => r && r.includes('term-day-no-hour'));
  });
  assert.ok(hit, 'no pair with term-day-no-hour on one side');
  const { reasons, expected } = expectedLeapReason(hit, undefined);
  assert.notEqual(reasons[0], reasons[1]);
  assert.ok(expected.startsWith(`${LEAP_REASON}+`) && expected.includes('term-day-no-hour'));
  assert.equal(judgeToday(leapInput(hit, undefined)).calendar.precision.reason, expected);
  // 야자시(23시) 후보 쌍 — late-ja-hour 가 맨 뒤. ★이 실표본엔 다중 토큰 합집합이 없다(0/23975) —
  // 「겹침의 차례」는 이 시험이 아니라 아래 G1-c·G1-d·G1-e 의 합성 쌍이 잠근다.
  const late = judgeToday(leapInput(hit, 23)).calendar.precision.reason;
  assert.ok(late.endsWith('+late-ja-hour'), late);
});

/* ── G1-b 후속 (0360 §12-3 ⓐ) — reason 「순서 축」 잠금 ──
 * 실표본(959일)은 다중 토큰 합집합이 0 이라 순서 상수·필터·삽입 순서를 바꿔도 안 울렸다(XO1~XO3 생존).
 * 그래서 함수 단위 합성 쌍으로 직접 먹인다. 못 보는 것: out-of-range 가 다른 토큰과 한 후보 안에서
 * 만나는 경로는 precisionAt 이 만들지 않는다(조기 반환) — 차례 상수의 맨 앞 자리는 소스 읽기로만 선다.
 */
const ORDER = ['out-of-range', 'term-day-no-hour', 'midnight-term', 'late-ja-hour'];

test('G1-c function-level synthetic pair — midnight-term x term-day-no-hour merges to the ordered union in BOTH argument orders', () => {
  const mid = judgeToday({ birth: '1950-01-20', when: WHEN });
  const term = judgeToday({ birth: '1950-01-06', when: WHEN });
  assert.equal(mid.calendar.precision.reason, 'midnight-term');
  assert.equal(term.calendar.precision.reason, 'term-day-no-hour');
  const want = 'leap-unknown+term-day-no-hour+midnight-term';
  assert.equal(mergeLeapCandidates(mid, term).calendar.precision.reason, want);
  assert.equal(mergeLeapCandidates(term, mid).calendar.precision.reason, want);
});

test('G1-d the order list equals the order precisionAt joins tokens (single multi-token sample 1964-09-07 + two pairs)', () => {
  const reasonOf = (...args) => precisionAt(...args).reason.split('+');
  const seqs = [
    reasonOf(1964, 9, 7, false),        // term-day-no-hour + midnight-term
    reasonOf(1950, 1, 20, true, 23),    // midnight-term + late-ja-hour
    reasonOf(1899, 1, 1, true, 23),     // out-of-range + late-ja-hour
  ];
  assert.deepEqual(seqs[0], ['term-day-no-hour', 'midnight-term']);
  assert.deepEqual(seqs[1], ['midnight-term', 'late-ja-hour']);
  assert.deepEqual(seqs[2], ['out-of-range', 'late-ja-hour']);
  // each precisionAt sequence is an in-order subsequence of ORDER
  for (const s of seqs) {
    const idx = s.map((t) => ORDER.indexOf(t));
    assert.ok(idx.every((i) => i >= 0), `unknown token in ${s}`);
    assert.deepEqual(idx, [...idx].sort((p, q) => p - q), `precisionAt order disagrees with ORDER: ${s}`);
  }
  // the merge of a real multi-token single trace with itself keeps precisionAt's order
  const t = judgeToday({ birth: '1964-09-07', when: WHEN });
  assert.equal(t.calendar.precision.reason, 'term-day-no-hour+midnight-term');
  assert.equal(mergeLeapCandidates(t, t).calendar.precision.reason, 'leap-unknown+term-day-no-hour+midnight-term');
});

test('G1-e exhaustive synthetic subsets — every reason pair (16x16, both argument orders) merges to leap-unknown + ORDER-filtered union', () => {
  const base = judgeToday({ birth: '1964-09-07', when: WHEN });
  const subsets = [];
  for (let m = 0; m < 16; m++) subsets.push(ORDER.filter((_, i) => m & (1 << i)));
  const withReason = (toks) => {
    const t = structuredClone(base);
    t.calendar.precision.reason = toks.length ? toks.join('+') : null;
    return t;
  };
  let n = 0;
  for (const sa of subsets) {
    for (const sb of subsets) {
      const want = ['leap-unknown', ...ORDER.filter((tok) => sa.includes(tok) || sb.includes(tok))].join('+');
      assert.equal(mergeLeapCandidates(withReason(sa), withReason(sb)).calendar.precision.reason, want, `${sa}|${sb}`);
      n++;
    }
  }
  assert.equal(n, 256);
});

test('G1-f absolute count — candidate pairs whose reasons differ (hours none/12/23 x 959 days) is 54', () => {
  let total = 0;
  let differing = 0;
  for (const row of DAYS.two) {
    for (const hour of [undefined, 12, 23]) {
      const rs = row.dates.map((b) => judgeToday({ birth: b, hour, when: WHEN }).calendar.precision.reason);
      total++;
      if (rs[0] !== rs[1]) differing++;
    }
  }
  assert.equal(total, 2877);
  assert.equal(differing, 54);
});
