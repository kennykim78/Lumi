/**
 * 출시 게이트 — **원래 결함 7건(로케일당)을 첫 테스트 케이스로**(지시 0042 조건 2ⓕ).
 *
 * ★이 검사가 존재하는 이유: 아홉 회차 동안 게이트가 전부 `--wave R#` 였다 —
 *   **만들고 있는 것만 봤고 출시에 필요한 것은 한 번도 안 봤다.**
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { releaseAudit, scanBlockers, TOKEN, RELEASE_UNTIL, BLIND_SPOT, RELEASE_SCOPE_CEILING, KENNY_ITEMS, HOLD, OUT_OF_SCOPE, DOC_ROUTES, PENDING_VALUE_FLOWS, PENDING_FLOW_CHECKED } from './release-gate.mjs';

const MISSING = !existsSync('content/ko/legal.json') && 'legal 팩 부재';

test('R1 원래 결함 — `LEGAL-REVIEW` 가 로케일당 7건 · 총 14건', { skip: MISSING }, () => {
  const a = releaseAudit();
  // ★축을 적는다: **7 = 로케일당 셀 수** · **14 = 토큰분 전체**. 지시 0042 는 7 로 물었고 둘 다 맞다.
  // ★2026-08-19(0046 조건 1ⓑ) — **출처 축**이 생겼다. `Kenny 지목` 2건(과금·광고)이 붙어 **총 16**.
  //   두 출처를 **한 수로 뭉치면 「기계가 다 찾았다」로 읽힌다** — 그래서 갈라 단언한다.
  assert.equal(a.token, 14, '토큰 파생분');
  assert.equal(a.kenny, 2, 'Kenny 지목 — 과금·광고');
  assert.equal(a.total, 16, '합');
  assert.equal(a.byLocale.ko, 7);
  assert.equal(a.byLocale.vi, 7);
  assert.deepEqual(a.locales.sort(), ['ko', 'vi']);
  // 두 종류로 갈린다 — 본문에 섞인 자리표시 ↔ 상단 검토중 배너.
  assert.equal(a.placeholder, 10);
  assert.equal(a.banner, 4);
  // ★종류가 셋이 됐다 — 자리표시 10 · 검토중 배너 4 · **미지정 2**(Kenny 지목).
  const unspec = a.blockers.filter((b) => b.kind === '미지정').length;
  assert.equal(unspec, 2);
  assert.equal(a.placeholder + a.banner + unspec, a.total, '합 항등');
});

test('R2 사용자 도달 — **토큰분은 전부 닿는다** · 못 닿는 하나는 「구현이 없어서」다', { skip: MISSING }, () => {
  const a = releaseAudit();
  // 토큰분(legal 화면)은 전부 진입점이 있다 — `13f` 와 정반대다.
  for (const b of a.blockers.filter((x) => x.source === '토큰')) {
    assert.ok(b.route, `${b.key}: 라우트가 없다`);
    assert.ok(b.entries.length, `${b.key}: 진입점이 없다`);
  }
  // ★2026-08-19 — `광고` 는 **구현이 아예 없어서** 못 닿는다. 「빈칸이 두 겹」과 **다른 이유**다:
  //   legal 은 화면이 있는데 값이 없고, 광고는 **화면 자체가 없다.** 그래서 0 을 강제하지 않는다.
  assert.equal(a.unreachable, 1, `못 닿는 것: ${a.blockers.filter((b) => !b.route).map((b) => b.key)}`);
  assert.deepEqual(a.blockers.filter((b) => !b.route).map((b) => b.key), ['광고']);
  assert.equal(a.reachable + a.unreachable, a.total, '합 항등');
  assert.deepEqual(Object.keys(DOC_ROUTES).sort(), ['privacy', 'terms']);
});

test('R3 목록을 지어내지 않는다 — 토큰에서 **파생**한다', { skip: MISSING }, () => {
  // 손으로 적은 차단 목록이 없어야 한다: 토큰이 없으면 결과도 0.
  const all = scanBlockers();
  assert.ok(all.every((b) => b.key && b.locale && b.source));
  // ★파생분만 토큰을 갖는다. `Kenny 지목` 은 **코드가 원리적으로 못 찾는** 자리라 손으로 적는 유일한 예외다.
  assert.ok(all.filter((b) => b.source === '토큰').every((b) => b.excerpt.includes(TOKEN)),
    '토큰 출처인데 토큰이 없으면 파생이 아니다');
  /* ★★2026-08-26(지시 `0098` 조건 4ⓔ) — **등재 2 → 3 인데 차단은 2 그대로다.**
   *   `kenny:spicyOptOut`(Kenny 「보류 유지」)은 **정책 미지정이 아니라 일부러 미룬 기능**이라
   *   `blocking: false` 다. ⇒ ★**차단과 보류는 다른 축이다** — 등재가 늘었다고 차단이 늘지 않는다.
   *   ⚠️ 이 구별이 없으면 「출시 차단 N건이 전부 보류 범위 안」이라는 **순환 근거의 수가 흐려진다**. */
  const blocking = KENNY_ITEMS.filter((k) => k.blocking !== false);
  assert.equal(all.filter((b) => b.source === 'Kenny 지목').length, blocking.length);
  // ★지어내지 않았다 — 차단하는 Kenny 지목은 **지시가 명시한 둘뿐**이다.
  assert.equal(blocking.length, 2);
  assert.deepEqual(blocking.map((k) => k.key), ['과금(가격·결제)', '광고']);
  // 그리고 **차단 안 하는 등재**가 장부에는 남는다(보류 19건의 한 자리).
  assert.deepEqual(KENNY_ITEMS.filter((k) => k.blocking === false).map((k) => k.key), ['spicyOptOut']);
  // 못 보는 것을 **적어 뒀다**(안 보는 것 ↔ 못 보는 것).
  assert.ok(BLIND_SPOT.length >= 3);
  assert.ok(BLIND_SPOT.some((s) => /토큰이 안 붙은/.test(s)));
});

test('R4 만기는 **사건 결박** — 날짜가 아니다', () => {
  assert.equal(RELEASE_UNTIL.untilKind, '사건');
  assert.match(RELEASE_UNTIL.until, /첫 배포/);
  // 날짜였으면 「없는 날짜에 건 만료」가 된다 — 그 형태를 금지한다.
  assert.ok(!/^\d{4}-\d{2}-\d{2}$/.test(RELEASE_UNTIL.until));
});

test('R5 `vi` 는 출시 범위 미정 — 차단 목록에 **안 들어간다**', { skip: MISSING }, () => {
  assert.match(OUT_OF_SCOPE.status, /넣지 않는다/);
  assert.equal(OUT_OF_SCOPE.count, 1283);
  // ★`13c⑤` 와 같은 자리다 — 두 축이 같은 것을 센다.
  assert.match(OUT_OF_SCOPE.overlapsWith, /13c⑤/);
  // 차단 목록은 legal 토큰만 — VI-TODO 는 안 섞였다.
  const a = releaseAudit();
  assert.ok(a.blockers.every((b) => !b.excerpt.includes('VI-TODO')));
});

test('R8 보류는 항목을 지우지 않는다 — 사유와 해제 사건을 항목이 든다', () => {
  // ★보류는 일을 멈추는 것이지 장부를 지우는 것이 아니다.
  assert.match(HOLD.by, /Kenny/);
  assert.equal(HOLD.untilKind, '사건');
  assert.match(HOLD.until, /전체 시스템|테스트/);
  // 보류 중에도 출시 판정은 그대로 막는다 — 항목 수가 안 줄었다.
  const a = releaseAudit();
  assert.ok(a.total >= 16, '보류가 항목을 지우면 안 된다');
});

test('R6 범위 상한이 **판정과 함께** 나온다 · 만기 축과 줄이 다르다', () => {
  // ★comp-arrival 의 LOCAL_VERIFY_CEILING 선례 — 선언 문서에만 적으면 부패해도 초록이다.
  assert.ok(RELEASE_SCOPE_CEILING.includes('범위 상한'));
  assert.ok(RELEASE_SCOPE_CEILING.includes('토큰이 지목한'), '무엇만 보는지 이름을 대야 한다');
  assert.ok(/안 셌다/.test(RELEASE_SCOPE_CEILING), '「없다」와 「안 셌다」를 갈라야 한다');
  // ⓒ 만기(언제 막나)와 범위(무엇을 보나)를 **같은 문장에 두지 않는다**.
  assert.ok(!/미배포|만기/.test(RELEASE_SCOPE_CEILING), '만기 축이 범위 문장에 섞였다');
  assert.ok(!/토큰이 지목한|범위 상한/.test(RELEASE_UNTIL.why), '범위 축이 만기 문장에 섞였다');
});

test('R7 안 보는 축은 **이미 적은 3항까지** — 지어내지 않았다', () => {
  assert.equal(BLIND_SPOT.length, 3, `지어냈거나 지웠다: ${BLIND_SPOT.length}`);
  assert.ok(BLIND_SPOT.some((s) => /토큰이 안 붙은/.test(s)));
  assert.ok(BLIND_SPOT.some((s) => /legal\.json` 밖/.test(s)));
  assert.ok(BLIND_SPOT.some((s) => /법적 필수성/.test(s)));
});

/* ══ 보류 기능의 값이 흐르는 자리 (2026-08-25 · 지시 `0088` 조건 2) ═══════════════ */

test('F1 ★★보류인데 값이 흐르는 자리가 등재돼 있다 — 실물로 확인한다', async () => {
  /* > ★★**보류는 코드를 멈추지 않는다 — 결정이 보류인 동안에도 값은 이미 흐른다.**
   *   등재는 손으로 쓰므로 **썩는다** — 서버가 정말 내보내는지 · 이벤트가 정말 발화하는지 본다. */
  const { readFileSync } = await import('node:fs');
  assert.equal(PENDING_VALUE_FLOWS.length, 5, '흐르는 자리가 바뀌었다 — 늘었으면 등재하고 줄었으면 무엇이 닫혔는지 적어라');
  const api = readFileSync('api/report.php', 'utf8');
  const app = readFileSync('web/app.js', 'utf8');
  for (const f of PENDING_VALUE_FLOWS) {
    assert.ok(f.why && f.why.length > 20, `${f.key}: 사유가 없다`);
    assert.equal(f.feature, '과금', `${f.key}: 지금 등재는 과금 계열뿐이다`);
    if (f.reads === 0) {
      assert.match(api, new RegExp(`'${f.key}'`), `${f.key}: api 가 그 필드를 안 내보낸다 — 등재가 거짓이다`);
    } else {
      /* ★밖으로 나가는 것은 **발화하는지**를 본다 — 선언만 있고 안 부르면 흐르지 않는다.
       * ⚠️ 이름이 두 꼴이다: 상수는 `report_purchase` · 호출은 `trackReportPurchase`.
       *   ★**대소문자를 무시하고 스네이크를 지워** 비교한다(첫 판은 `track` 뒤 대문자를 놓쳤다). */
      const flat = (s) => s.toLowerCase().replace(/_/g, '');
      assert.ok(flat(app).includes(flat(f.key)), `${f.key}: 발화하는 자리를 못 찾았다`);
    }
  }
});

test('F2 ★두 방향을 가른다 — 들어오는데 안 읽음 ↔ 밖으로 나감', () => {
  /* ★**밖으로 나가는 쪽이 불변 6 에 더 가깝다** — 우리 화면이 안 보는 것과 달리 **제3자가 본다.** */
  const inbound = PENDING_VALUE_FLOWS.filter((f) => f.reads === 0);
  const outbound = PENDING_VALUE_FLOWS.filter((f) => f.reads === null);
  assert.equal(inbound.length, 3);
  assert.equal(outbound.length, 2, '★감독 예상 「가」의 실물 — 「과금만이 아니다」가 아니라 「경계만이 아니다」였다');
  for (const f of outbound) assert.match(f.flow, /GA4|외부/, `${f.key}: 어디로 나가는지 안 적혀 있다`);
});

test('F3 ★「안 찾았다」와 「찾았는데 없다」를 가른다(조건 2ⓑ)', () => {
  assert.ok(PENDING_FLOW_CHECKED.length >= 2, '찾아본 기록이 없으면 「없다」가 「안 봤다」와 구별 안 된다');
  for (const c of PENDING_FLOW_CHECKED) {
    assert.equal(c.verdict, '해당 없음');
    assert.ok(c.why.length > 30, `${c.feature}: 왜 해당 없는지 안 적혀 있다`);
  }
  assert.ok(PENDING_FLOW_CHECKED.some((c) => c.feature === 'legal'));
  assert.ok(PENDING_FLOW_CHECKED.some((c) => c.feature === '광고'));
});
