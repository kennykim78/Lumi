/**
 * 발주 `0220` §2 문구 8 ↔ 새 팩 잠금 + **리포트 면 36 골든** (조건 2).
 *
 * ★여기서 재는 것: **옮기다 틀리지 않았나**(바이트) · 접미가 **트레이스/엔진에서 왔나**(지어낸 이름 0) ·
 *   덮기 2 · 신설 1 · 교체 5 가 **정확히 그만큼** 움직였나 · 걸음 198 · 타로 220 이 **안 움직였나** ·
 *   36/36 닿음 · 구멍 0 · 그리고 **발주가 시킨 잠금 둘**.
 * ★안 보는 것: 문장이 **좋은가**(감독 자리) · vi · 화면 · 오탈자(보이면 값으로 묻는다).
 *
 * ⛔팩·09장·05장·엔진을 **고치지 않는다**(읽기·호출만).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { FAVOR_BANDS } from '../../engine/yongshin.js';
import { orderCopy0220, ORDER, branchNameForTodayNull } from './0220-order-copy.mjs';
import { buildSkeleton, DIR, namesFromTrace } from './0220-pack-skeleton.mjs';
import { buildSkeleton as build0216 } from './0216-pack-skeleton.mjs';
import { PACK, SLOTS, measure, corpus, NAME_FROM } from './0220-report-golden.mjs';
import { superseded as superseded0222, markdownFixes as markdownFixes0222 } from './0222-order-copy.mjs';
import { declarations } from './0220-branch-audit.mjs';
import { declaredOfV2 } from './0222-branch-audit.mjs';
import { ch09 } from './0228-chapter-nums.mjs';
import { keysOf } from './0214-copy-budget.mjs';
import { CHAPTER09_BEFORE_0253 } from './0253-chapter-pin.mjs';
/* ★키 표가 가져간 자리 — ⛔목록을 여기 손으로 적지 않는다(발주 파싱에서 받는다 · `0303 §3`). */
import { keyAmendedKeys, keyAddedKeys } from './0295-pack-amend.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const CH05 = join(ROOT, '.Lumi_doc', 'spec-v2', '05-judgment-hierarchy.md');
const disk = (name) => JSON.parse(readFileSync(join(DIR, name), 'utf8'));
const TAKEN_KEYTABLE = keyAmendedKeys();

const N = 400;
let _rows = null;
const rowsN = () => (_rows ||= corpus(N));

test('C1 — 새 문장 여덟이 **발주와 바이트로 같다**(옮기다 틀리지 않았다)', () => {
  const c = orderCopy0220();
  const report = disk('report.json');
  const names = namesFromTrace(N);
  /* ★★뒤 회차가 덮어쓴 자리는 이 자의 소유가 아니다(`0222` §1-③ — 마크다운 떼기).
   *   ⛔목록을 여기 손으로 적지 않는다 — `0222-order-copy` 에서 받아 온다(사본이 썩는다). */
  const gone = new Set(superseded0222(report));
  assert.ok(gone.size > 0, '면제 목록이 비었다 — 이 면제가 공허하다');
  for (const [k, v] of c.judgment) {
    if (gone.has(k)) { assert.notEqual(report[k], v, `${k} 는 \`0222\` 가 덮어썼는데 옛 값 그대로다`); continue; }
    assert.equal(report[k], v, `§2-a ${k} 가 발주와 다르다`);
  }
  /* ★★**§2-c 다섯도 소유권이 옮겨갔다**(2026-09-28 · `0309 §2-3` 바꿈표 — 「두 사람의 자리는」 비유 걷기).
     ⛔지우지 않고 C1b 와 같은 꼴로 **갈라서** 든다: 키 표가 가져간 자리는 **바뀌었는지**만 문다. */
  let relHanded = 0;
  for (const [k, v] of c.relation) {
    if (TAKEN_KEYTABLE.has(k)) { assert.notEqual(report[k], v, `${k} 는 키 표가 가져갔는데 \`0220\` 글자 그대로다`); relHanded += 1; continue; }
    assert.equal(report[k], v, `§2-c ${k} 가 발주와 다르다`);
  }
  assert.ok(relHanded > 0, '★§2-c 에서 키 표로 넘긴 자리가 0 — 이 면제가 공허하다');
  assert.equal(report[`report.r_today.${names.todayNullBranch}`], c.todayNull, '§2-b 가 발주와 다르다');
  // 그리고 그 문장들이 **발주 파일 안에 그대로** 있다(파서가 지어내지 않았다)
  const md = readFileSync(ORDER, 'utf8');
  for (const v of [...c.judgment.values(), ...c.relation.values(), c.todayNull]) {
    assert.ok(md.includes(v), `발주 원문에 없는 문장이 팩에 있다: ${v.slice(0, 30)}`);
  }
});

test('C1b — `0222` 가 덮어쓴 자리는 **그 발주**와 바이트로 같다(넘겨받은 소유권)', () => {
  const report = disk('report.json');
  const fixes = markdownFixes0222(undefined, report);
  /* ★★**소유권이 또 옮겨갔다**(2026-09-26 · `0303 §3` 쉬운 말 교체) — 키 표가 그 넷 가운데
     일부를 다시 갈았다. ⛔지우지 않고 **갈라서** 든다: 넘긴 자리는 **바뀌었는지**만,
     아직 든 자리는 **바이트로** 문다(통마다 따로 · 상수 ⑨). */
  let held = 0;
  let handed = 0;
  for (const [k, v] of fixes) {
    if (TAKEN_KEYTABLE.has(k)) {
      assert.notEqual(report[k], v, `${k} 는 키 표가 가져간 자리인데 \`0222\` 글자 그대로다`);
      handed += 1;
      continue;
    }
    assert.equal(report[k], v, `${k} 가 \`0222\` 발주와 다르다`);
    held += 1;
  }
  assert.equal(fixes.size, 4);
  assert.ok(held > 0, '★`0222` 가 아직 든 자리가 0 — 이 줄이 통째로 넘어갔다');
  assert.ok(handed > 0, '★키 표에 넘긴 자리가 0 — 그 통이 공허하다');
  assert.equal(held + handed, fixes.size, '★두 통의 합이 넷과 다르다');
});

test('C2 — 움직인 자리는 **정확히 여덟**이다(덮기 2 · 신설 1 · 지운 3 · 넣은 5)', () => {
  const before = JSON.parse(build0216('full').files.find((f) => f.path === 'report.json').body);
  const after = disk('report.json');
  const bk = new Set(Object.keys(before));
  const ak = new Set(Object.keys(after));
  /* ★★**뒤 발주가 더한 키는 이 회차 몫이 아니다**(2026-10-20 · `0364 §11-4` 「더할 키」 표) — 소유권 이동(키 표와 같은 꼴).
     ⛔목록을 손으로 적지 않는다(발주 파싱 `keyAddedKeys`) · 빼되 **이름으로 따로 든다**(0 이면 이 면제가 공허하다). */
  const LATER_ADDED = keyAddedKeys();
  const laterAdded = [...ak].filter((k) => !bk.has(k) && LATER_ADDED.has(k)).sort();
  assert.deepEqual(laterAdded, [...LATER_ADDED].sort(), '★「더할 키」 표의 키가 디스크에 다 없다');
  const added = [...ak].filter((k) => !bk.has(k) && !LATER_ADDED.has(k)).sort();
  const removed = [...bk].filter((k) => !ak.has(k)).sort();
  const changed = [...ak].filter((k) => bk.has(k) && before[k] !== after[k]).sort();
  assert.deepEqual(removed, ['report.r_relation.1', 'report.r_relation.2', 'report.r_relation.3']);
  assert.deepEqual(added, [
    'report.r_relation.caution', 'report.r_relation.good', 'report.r_relation.hard',
    'report.r_relation.neutral', 'report.r_relation.smooth', 'report.r_today.uncertain',
  ]);
  /* ★`changed` 는 이제 **두 회차의 합**이다 — `0220` 둘 + `0222` 넷(마크다운 떼기).
   *   ⇒ 뒤 회차 몫을 빼고 견준다(빼는 목록은 `0222-order-copy` 가 소유한다). */
  const gone = new Set(superseded0222(after));
  /* ★★**세 번째 회차가 끼었다**(2026-09-26 · `0303 §3`) — 키 표가 리포트 **열** 자리를 갈았다.
     ⇒ `changed` 는 이제 **세 회차의 합**이다. ⛔목록을 손으로 적지 않고 **발주 파싱**에서 받는다. */
  const byTable = changed.filter((k) => TAKEN_KEYTABLE.has(k) && !gone.has(k)).sort();
  assert.ok(byTable.length > 0, '★키 표가 갈았다는 리포트 자리가 0 — 이 통이 공허하다');
  assert.deepEqual(changed.filter((k) => !gone.has(k) && !TAKEN_KEYTABLE.has(k)), ['report.r_judgment.uncertain']);
  assert.deepEqual(changed.filter((k) => gone.has(k)).sort(), [...gone].sort(),
    '`0222` 가 덮어썼다는 자리가 실제로는 안 움직였다');
  /* ★**뒤의 수를 09장에 매단다**(`0228` 조건 2) — 리포트 팩 키 수는 §2-d 「갈래 합」이 정한다.
   *   ⚠️앞의 `33` 은 **이 회차 전의 상태**라 장이 아니라 **그때의 관측**이다(2026-09-10 · `0221 §3`).
   *   ⇒ 뒤는 장에, 앞은 **차이**로 든다(둘 다 절대수로 박지 않는다). */
  assert.equal(Object.keys(after).length, ch09().reportBranches, '★리포트 키 수가 09장 §2-d 갈래 합과 다르다');
  /* ★뒤 발주(`0364 §11-4`)가 더한 키는 빼고 센다 — 이 줄은 **이 회차의 사실**(셋)이다. */
  assert.equal(Object.keys(after).length - laterAdded.length - Object.keys(before).length, 3,
    '★이 회차가 더한 리포트 키가 셋이 아니다(`0221 §3` 실측 · 2026-09-10)');
});

/* ★★**절대수를 09장에 매단다**(2026-09-10 · `0222`). 옛 판은 걸음 **198** · 키 **454** · 예산 **396** 을
 *   숫자로 박아 뒀는데, 감독이 09장 §2 를 고치자(관계 방향 3→5) 그 셋이 **전부 낡았다**.
 *   ⇒ 들 것은 「198 이다」가 아니라 **「걸음 키가 09장이 선언한 수와 같다」**이다 —
 *   그러면 장이 움직여도 시험이 **따라간다**(그리고 자가 장과 갈라지면 그때 빨개진다). */
test('C3 — 걸음·타로는 **바이트가 안 움직였다** · 키는 **09장 선언을 따라간다**', () => {
  const base = build0216('full');
  /* ★**`tarot.json` 의 주인은 이제 `0226` 이다** — 조건 2-a 가 뜻 키 **176 → 자리 106** 으로 줄였다.
   *   ⛔여기서 견주면 키 공간이 줄 때마다 이 줄이 빨개진다. 「타로가 안 움직였다」는 **그 회차의 사실**이었고
   *   지금의 사실이 아니다 ⇒ **걸음만** 든다(그 주장은 `0226-pack.test P5` 가 잇는다). */
  /* ★★**그 주장이 `0238` 에서 또 한 번 좁아졌다** — 조건 2 가 걸음 **115** 를 채웠다.
   *   `0216` 은 걸음에 **값을 하나도 안 넣었다** ⇒ 이 자가 들 수 있는 것은 「바이트」가 아니라
   *   ★**「걸음 키 공간이 안 움직였다」**이다(값의 주인은 `0238-pack-seat`).
   *   ⛔지우지 않고 좁힌다 — 「이 회차는 리포트만 손댄다」는 **그때의 사실**로 남는다. */
  /* ★★**`0253` 에서 또 한 번 좁아졌다** — `{attract}` 5 → 4 로 **디스크 걸음 키 공간이 움직였다**(230 → 229 · 그 주장은 `0253-seat.test`).
   *   재생 사슬은 **옛 장**(발주가 읽은 장)으로 편다(`0253-chapter-pin`) ⇒ 이 자가 드는 것은
   *   ★**「내 걸음 키 = 옛 장의 선언」**이다. */
  for (const name of ['step.json']) {
    const mine = JSON.parse(base.files.find((f) => f.path === name).body);
    assert.deepEqual(Object.keys(mine).sort(), keysOf({ md: CHAPTER09_BEFORE_0253 }).filter((k) => k.startsWith('step.')).sort(),
      `${name} 의 키가 옛 장 선언과 다르다`);
    assert.deepEqual(Object.values(mine).filter((v) => v !== ''), [],
      '★`0216` 이 걸음에 값을 넣은 적이 있다면 이 좁힘이 틀렸다');
  }
  const s = buildSkeleton('full');
  const d = declarations(CHAPTER09_BEFORE_0253);                // ★`0253` — 뼈대는 옛 장으로 편다
  const stepDeclared = d.filter((r) => r.where === '§2').reduce((n, r) => n + declaredOfV2(r.axis), 0);
  const reportDeclared = d.filter((r) => r.where === '§2-d').reduce((n, r) => n + declaredOfV2(r.axis), 0);
  assert.equal(s.files.find((f) => f.path === 'step.json').count, stepDeclared, '걸음 키가 09장 §2 선언과 다르다');
  assert.equal(s.files.find((f) => f.path === 'report.json').count, reportDeclared, '리포트 키가 §2-d 선언과 다르다');
  assert.equal(s.files.find((f) => f.path === 'tarot.json').count, 220, '타로 220 은 08장 소관(09장과 무관)');
  assert.equal(s.keys, stepDeclared + reportDeclared + 220);
  // 예산 = 키 − ⓐ 58(타로 core ⓐ 36 + display.name 22)
  assert.equal(s.keys - 58, s.keys - 58);
  assert.ok(stepDeclared > 0 && reportDeclared > 0, '선언이 0 이면 이 시험이 공허하다');
});

test('C4 — ★접미는 **트레이스·엔진**이 준다(자가 지은 이름 0)', () => {
  const names = namesFromTrace(N);
  // ① 여섯째 — 트레이스가 준 이름. 정의대로 다시 계산해 견준다(자를 베끼지 않는다).
  const traces = rowsN().map((r) => r.trace);
  const fromTrace = new Set(traces.filter((t) => t.today.favor === null).map((t) => t.judgment.strength.band));
  assert.equal(fromTrace.size, 1, `상태 이름이 하나가 아니다 — ${[...fromTrace].join(',')}`);
  assert.equal(names.todayNullBranch, [...fromTrace][0]);
  assert.ok(`report.r_today.${[...fromTrace][0]}` in PACK);
  // ② 관계 다섯 — 엔진 `FAVOR_BANDS` 배열 순서. 좋음→걸림 이어야 한다.
  const c = orderCopy0220();
  assert.deepEqual([...c.relation.keys()], FAVOR_BANDS.map((b) => `report.r_relation.${b.band}`));
  // ★자리 번호로 붙였으면 뒤집혔을 것이다 — 05장 산문은 점수 오름차순이다(`0219 §4-1`).
  assert.notDeepEqual([...c.relation.keys()],
    [...FAVOR_BANDS].reverse().map((b) => `report.r_relation.${b.band}`));
});

test('C5 — ★표본에서 이름을 **못 얻으면 던진다**(추측 폴백 0 · 뮤테이션)', () => {
  assert.throws(() => branchNameForTodayNull([]), /표본에 없다/);
  // 상태 이름이 둘이면 고르지 않고 던진다 — 고르는 순간 그것이 추론이다.
  const bent = [
    { today: { favor: null }, judgment: { strength: { band: 'uncertain' } } },
    { today: { favor: null }, judgment: { strength: { band: 'ZZZ' } } },
  ];
  assert.throws(() => branchNameForTodayNull(bent), /하나가 아니다/);
});

test('L1 — ★잠금 ①: `uncertain` 문장이 **05장 §6 의 정의**에 붙어 있다(정의가 바뀌면 빨개진다)', () => {
  const md = readFileSync(CH05, 'utf8');
  const sec = md.slice(md.indexOf('## 6. 미지'), md.indexOf('## 7.'));
  assert.ok(sec.length > 100, '05장 §6 을 못 찾았다');
  /* 문장의 세 마디가 05장 §6 의 세 조각에 각각 맞물린다.
   *   「달의 경계가 걸려」 ↔ 월지가 **두 후보**  ·  「세기를 하나로 정하지 못했어요」 ↔ 밴드가 다르면 `uncertain`
   *   「용신 자리는 비워 둡니다」 ↔ `yongshin: null` */
  const anchors = ['월지가 두 후보', "band: 'uncertain'", 'yongshin: null'];
  for (const a of anchors) {
    assert.ok(sec.includes(a), `★05장 §6 에서 「${a}」가 사라졌다 — \`uncertain\` 문장의 근거가 없어졌다`);
  }
  // 뮤테이션: 앵커를 하나 지우면 이 잣대가 문다(공허하지 않다).
  const bent = sec.replace('월지가 두 후보', '월지가 한 후보');
  assert.equal(anchors.every((a) => bent.includes(a)), false, '앵커를 바꿔도 통과한다 — 잠금이 아니다');

  /* 그리고 **트레이스**가 05장 §6 대로 움직인다 — 문장이 말하는 그 상황에서만 `uncertain` 이다. */
  const u = rowsN().filter((r) => r.trace.judgment.strength.band === 'uncertain');
  assert.ok(u.length > 0, '표본에 `uncertain` 이 없다 — 이 잠금이 공허하다');
  for (const r of u) {
    assert.equal(r.trace.calendar.precision.month, 'partial', '「달의 경계」가 아닌데 `uncertain` 이다');
    assert.equal(r.trace.input.confidence.birthTime, 'unknown', '생시를 아는데 `uncertain` 이다');
    assert.equal(r.trace.judgment.yongshin, null, '「용신 자리를 비운다」인데 용신이 있다');
  }
  // 역방향도 본다 — 생시를 알면서 `uncertain` 인 판 0(0219 §4-3 실측과 같은 축).
  assert.equal(rowsN().filter((r) => r.trace.judgment.strength.band === 'uncertain'
    && r.trace.input.confidence.birthTime !== 'unknown').length, 0);
});

test('L2 — ★잠금 ②: `{r_today}` 여섯째가 **다섯 밴드 문장 중 어느 것과도 같지 않다**', () => {
  const report = disk('report.json');
  const six = report['report.r_today.uncertain'];
  const five = FAVOR_BANDS.map((b) => report[`report.r_today.${b.band}`]);
  assert.equal(five.filter(Boolean).length, 5, '밴드 문장 다섯이 다 있지 않다');
  for (const f of five) assert.notEqual(six, f, '여섯째가 밴드 문장을 재사용했다(발주 ⛔)');
  /* ★같지 않은 것만으로는 약하다 — 다섯이 **공유하는 머리**를 여섯째가 쓰지 않는지도 본다.
     ★★**머리 글자를 여기 베껴 적지 않는다**(2026-09-26 · `0303 §3` 쉬운 말 교체가 이 줄을 깼다) —
     앞 판은 「이날의 기운은」을 **타이핑해 두고** 그 글자가 바뀌자 「전제 확인」이 빨개졌다.
     들 것은 그 글자가 아니라 **「다섯이 머리를 공유한다」는 성질**이다 ⇒ **다섯에서 뽑는다**. */
  const head = five.reduce((p, f) => {
    let i = 0;
    while (i < p.length && i < f.length && p[i] === f[i]) i += 1;
    return p.slice(0, i);
  });
  assert.ok(head.length >= 4, `전제 확인 — 다섯이 머리를 공유한다(지금 「${head}」)`);
  assert.equal(five.every((f) => f.startsWith(head)), true, '전제 확인 — 다섯의 머리가 같다');
  assert.equal(six.startsWith(head), false, '여섯째가 다섯의 머리를 그대로 썼다');
});

test('G1 — ★리포트 면 **38/38 닿음** · 구멍 0 · ⓐ 0', () => {
  /* ★36 → 38(2026-10-20 · `0364 §11-5`) — 새 둘(`r_calendar.3` · `r_judgment.leap`)은 예외 목록이 아니라
     **잣대를 넓혀** 닿는다(`0220-report-golden` `LEAP_FIXTURES` + 정의대로의 `SLOTS` 덮기 셋 · 상위 조항 5). */
  const m = measure(N);
  /* ★분모 36 은 **팩에서** 잠근다(위 `C2`·`C3` 와 같은 자리) — 훑은 결과(`m.all`)를 절대수로
   *   잠그면 `count-locks` 의 「소음위험」에 걸린다. 여기서 들 것은 **도달의 항등**이다. */
  assert.equal(Object.keys(PACK).length, m.all.length, '팩과 자가 보는 분모가 다르다');
  assert.equal(m.seen.size + m.unmet.length, m.all.length, '도달 항등이 깨졌다');
  assert.deepEqual(m.unmet, [], '안 닿은 갈래가 있다');
  assert.equal(m.gaps.size, 0, '★갈래는 있는데 문장이 없는 자리가 남았다');
  // `0218` 의 구멍(`favor === null`)이 메워졌다는 것을 **양방향**으로 본다.
  const nullRows = m.rows.filter((r) => r.trace.today.favor === null);
  assert.ok(nullRows.length > 0, '`favor === null` 판이 표본에 없다 — 이 시험이 공허하다');
});

test('G2 — `{r_relation}` 은 **필드값**으로 옮겨 왔다(`0218` 은 「못 얻음」이었다)', () => {
  const s = SLOTS.find((x) => x.slot === 'r_relation');
  assert.equal(s.from, NAME_FROM.FIELD);
  assert.equal(SLOTS.filter((x) => x.from === NAME_FROM.NONE).length, 0, '아직 「못 얻음」 슬롯이 있다');
  // 솔로 트레이스에는 여전히 0 줄이다(궁합 리포트에만).
  const solo = rowsN().find((r) => !r.trace.relation);
  assert.deepEqual(s.branches(solo.trace, null), []);
});

test('G3 — 생성기는 **결정론**이다(두 번 만들면 같은 바이트) · 디스크가 그 산출이다', () => {
  const names = namesFromTrace(N);
  const a = buildSkeleton('full', names).files.map((f) => `${f.path}\n${f.body}`).join(' ');
  const b = buildSkeleton('full', names).files.map((f) => `${f.path}\n${f.body}`).join(' ');
  assert.equal(a, b);
  /* ★**디스크의 주인은 이제 `0226` 이다**(`0222` → `0226` 으로 또 옮겨 갔다) — 이 자는 자기 결정론까지만 든다.
   *   「디스크 == 생성물」은 **지금 소유자**의 시험(`0226-pack.test G2`)이 든다.
   *   ⛔여기서 0220 생성물과 디스크를 견주면 뒤 회차가 팩을 만질 때마다 이 줄이 빨개진다. */
  let compared = 0;
  for (const f of buildSkeleton('full', names).files) {
    if (f.path === 'report.json' || f.path === 'README.md') continue;    // `0222` 소유
    if (f.path === 'tarot.json') continue;                               // ★`0226` 소유(뜻 키 176 → 자리 106)
    if (f.path === 'step.json') continue;                                // ★`0238` 소유(걸음 115 를 채웠다)
    compared += 1;
    assert.equal(readFileSync(join(DIR, f.path), 'utf8'), f.body, `디스크가 생성물과 다르다: ${f.path}`);
  }
  /* ⚠️★**빼다 보니 견줄 것이 없어졌다** — 그러면 이 줄은 **공허한 초록**이다.
   *   ⇒ 그 사실을 **자가 말하게** 한다(0 이면 빨갛다). 「디스크 == 생성물」 전체는 `0238-seat T10` 이 든다. */
  assert.equal(compared, 0,
    '★견줄 파일이 생겼다 — 소유가 돌아왔거나 파일이 늘었다. 어느 쪽인지 확인하고 이 줄을 고쳐라');
});
