/**
 * 출시 게이트 — **원래 결함 7건(로케일당)을 첫 테스트 케이스로**(지시 0042 조건 2ⓕ).
 *
 * ★이 검사가 존재하는 이유: 아홉 회차 동안 게이트가 전부 `--wave R#` 였다 —
 *   **만들고 있는 것만 봤고 출시에 필요한 것은 한 번도 안 봤다.**
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { releaseAudit, scanBlockers, TOKEN, RELEASE_UNTIL, BLIND_SPOT, RELEASE_SCOPE_CEILING, KENNY_ITEMS, HOLD, OUT_OF_SCOPE, DOC_ROUTES, PENDING_VALUE_FLOWS, PENDING_FLOW_CHECKED,
  open1Audit, OPEN1_BUCKETS, OPEN1_SCOPE } from './release-gate.mjs';

const MISSING = !existsSync('content/ko/legal.json') && 'legal 팩 부재';

test('R1 원래 결함(0042: 로케일당 7 · 총 14)과 지금 토큰 수', { skip: MISSING }, () => {
  const a = releaseAudit();
  // ★축을 적는다: **ko 6 · vi 7 = 로케일당 셀 수** · **13 = 토큰분 전체**. 지시 0042 는 7 로 물었고 그때는 둘 다 7 이었다.
  // ★2026-08-19(0046 조건 1ⓑ) — **출처 축**이 생겼다. `Kenny 지목` 2건(과금·광고)이 붙는다.
  //   두 출처를 **한 수로 뭉치면 「기계가 다 찾았다」로 읽힌다** — 그래서 갈라 단언한다.
  // ★2026-10-31(판정 0384 L①) — **14→13 · ko 7→6 · 총 16→15 · 자리표시 10→9.** 까닭: ko `terms.sections.1.body`
  //   (연령 기준 문장)가 확정 문안으로 반영돼 `LEGAL-REVIEW` 토큰 하나가 **닫혔다**(자리표시 1건 감소 · 배너 4 불변).
  //   vi 는 `terms.sections.1.body` 토큰이 남아 7 그대로 — ko/vi 가 처음으로 갈렸다(vi 는 출시 범위 밖 · R5).
  // ★2026-11-01(판정 0389 Q3W · Kenny 승인 면책 안 1) — **13→12 · ko 6→5 · 총 15→14 · 자리표시 9→8.** 까닭: ko `terms.sections.4.body`
  //   (면책 문장)가 확정 문안으로 반영돼 `LEGAL-REVIEW` 토큰 하나가 **닫혔다**(배너 4 불변 · vi 7 그대로).
  // 2026-12-25 (Kenny 12/25 decision 1, commit 4f82f394): 12 to 10, ko 5 to 3, total 14 to 12, placeholders 8 to 6. The approved
  //   contact details closed two ko notes: privacy.sections.7.body and terms.sections.5.body. Still open in ko: both review
  //   banners and terms.sections.3.body (payment and refund). vi stays 7.
  // 2026-12-25 evening (Kenny item 8: publish without draft marks): both ko banners and the payment memo are gone,
  //   so ko is 0. The payment and refund terms themselves are still undecided; no token stands for that any more.
  // 2026-12-31 (Kenny approved the translated legal text): the seven vi notes and banners are gone, so no token is left.
  assert.equal(a.token, 0, '토큰 파생분');
  assert.equal(a.kenny, 2, 'Kenny 지목 — 과금·광고');
  assert.equal(a.total, 2, '합');
  assert.equal(a.byLocale.ko ?? 0, 0);
  assert.deepEqual(a.blockers.filter((b) => b.source === '토큰' && b.locale === 'ko').map((b) => b.key).sort(),
    []);
  assert.equal(a.byLocale.vi ?? 0, 0);
  assert.deepEqual(a.locales.sort(), ['en', 'ja', 'ko', 'ru', 'vi', 'zh-Hans']);
  // 두 종류로 갈린다 — 본문에 섞인 자리표시 ↔ 상단 검토중 배너.
  assert.equal(a.placeholder, 0);
  assert.equal(a.banner, 0);
  // ★종류가 셋이다 — 자리표시 5 · 검토중 배너 2 · **미지정 2**(Kenny 지목).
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
  // 16→15(2026-10-31 · 판정 0384 L①): ko 연령 문장 반영으로 토큰 하나가 **닫혔다** — 지워진 게 아니라 해결됐다.
  // 15→14(2026-11-01 · 판정 0389 Q3W): 보류가 지운 것이 아니라 ko 면책 문장이 해결됐다 · 0389 Q3W.
  // 14 to 12 (2026-12-25, Kenny decision 1): the hold removed nothing, the two ko contact notes were answered.
  // 12 to 9 (2026-12-25 evening, Kenny item 8: publish without draft marks): Kenny removed the three ko notes, not the hold.
  // 9 to 2 (2026-12-31): the translated text resolved the seven vi notes; the two Kenny items stay.
  assert.ok(a.total >= 2, '보류가 항목을 지우면 안 된다');
});

test('R8b 보류 해제 범위(lifted)는 좁게 — ko legal 문안만 · 과금·광고·결제·환불은 그대로 · 출력에 찍힌다', () => {
  // ★해제는 보류를 지우는 게 아니라 **범위를 좁게 푸는 것**이다 — 해제 근거·범위가 항목에 든다.
  assert.ok(HOLD.lifted, 'HOLD.lifted 가 있어야 한다');
  assert.match(HOLD.lifted.by, /Kenny \(2026-10-31 · K-025 Q1 A\)/);
  assert.match(HOLD.lifted.scope, /ko legal 문안/);
  assert.match(HOLD.lifted.scope, /과금/, '범위에서 과금이 빠지면 해제가 넓어진다');
  assert.match(HOLD.lifted.scope, /광고/);
  assert.match(HOLD.lifted.scope, /결제/);
  assert.match(HOLD.lifted.scope, /환불/);
  // ★항목을 나열만 하고 「보류 그대로」 를 빼면 「… 전부 해제」 로 넓어져도 위 단언이 다 통과한다(q-wide 뮤턴트).
  assert.match(HOLD.lifted.scope, /보류 그대로/, '범위 문장이 「보류 그대로」 를 말해야 한다 — 안 말하면 해제가 넓어진다');
  // 보류 본문은 그대로다 — 해제는 덧붙임이지 덮어쓰기가 아니다.
  assert.match(HOLD.by, /2026-08-19/);
  // 뜻은 안 본다 — q-move 생존(0385 qa N1)
  // 출력에 실제로 찍힌다(선언만 하고 안 찍으면 부패해도 초록).
  const out = execFileSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), 'release-gate.mjs')], { encoding: 'utf8' });
  assert.ok(out.includes(HOLD.lifted.by), '출력에 해제 근거가 없다');
  assert.ok(out.includes(HOLD.lifted.scope), '출력에 해제 범위가 없다');
  // 그리고 --release 는 여전히 막는다.
  assert.throws(() => execFileSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), 'release-gate.mjs'), '--release'], { encoding: 'utf8', stdio: 'pipe' }));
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
  /* ★2026-09-07(지시 `0202`) — **5 → 4.** `report_purchase` 가 닫혔다(결제 퍼널 제거 ·
   *   `trackReportPurchase` 호출부 0). 무엇이 닫혔는지는 `release-gate.mjs` 의 그 자리에 적어 뒀다. */
  assert.equal(PENDING_VALUE_FLOWS.length, 4, '흐르는 자리가 바뀌었다 — 늘었으면 등재하고 줄었으면 무엇이 닫혔는지 적어라');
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
  /* ★2 → 1(`0202`: `report_purchase` 가 닫혔다). 남은 하나는 **완독률**이다 —
   *   리포트가 무료가 돼도 **행동 측정은 계속 나간다**(과금 여부와 별개 축이라는 것이 여기서 드러난다). */
  assert.equal(outbound.length, 1, '★감독 예상 「가」의 실물 — 「과금만이 아니다」가 아니라 「경계만이 아니다」였다');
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

/* ══════════════════════════════════════════════════════════════════════════
 * ★★**1차 오픈 갈래 — 「지우지 말고 갈라라」가 지켜지나**(2026-09-01 · 지시 `0138` 조건 1ⓕ).
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**:
 *   · **본다** — 갈래가 **항목을 안 잃나**(전건 보존) · **미정의 기본값이 「막는다」인가** ·
 *     ★**범위가 넓어지면 자동으로 다시 막히나**(손 목록이면 낡는다) · `--release` **무영향**.
 *   · ⛔**안 본다** — CLI 출력 문자열. 「갈래가 화면에 떴다」의 근거는 `_workspace/0138/open1.txt` 다.
 * ══════════════════════════════════════════════════════════════════════════ */

test('O1 ★갈래는 항목을 **안 잃는다** — 지우는 게 아니라 칸을 옮긴다', () => {
  const o = open1Audit();
  assert.equal(o.total, scanBlockers().length,
    '갈래를 세웠더니 항목 수가 달라졌다 — 「지우지 말고 갈라라」 위반');
  assert.equal(o.blocking + o.notBlocking, o.total, '어느 칸에도 안 선 항목이 있다');
  for (const r of o.rows) assert.ok(r.bucket in OPEN1_BUCKETS, `${r.key}: 모르는 칸 ${r.bucket}`);
});

test('O2 ★★미정의 기본값은 **막는다**(조건 1ⓓ) — 통과로 두지 않는다', () => {
  const undecided = Object.entries(OPEN1_BUCKETS).filter(([n]) => n.includes('미정'));
  assert.ok(undecided.length > 0, '미정 칸이 없다 — 감독이 정하기 전 항목이 갈 자리가 없다');
  for (const [n, meta] of undecided) {
    assert.equal(meta.blocks, true, `${n}: 미정인데 통과시킨다 — 기본값을 통과로 두지 마라`);
  }
  /* 지금 광고는 미정이고, 미정이면 막아야 한다. */
  const o = open1Audit();
  const ads = o.rows.find((r) => /광고/.test(r.key));
  assert.ok(ads, '광고 항목이 사라졌다');
  assert.equal(ads.blocks, OPEN1_SCOPE.ads === 'undecided',
    '광고가 미정인데 안 막거나, 정해졌는데 미정 칸에 서 있다');
});

test('O3 ★★★범위가 넓어지면 **자동으로 다시 막힌다**(손 목록이면 낡는다)', () => {
  /* ★범위를 **가정만 바꿔** 다시 계산한다(파일은 안 건드린다) — 판정이 `OPEN1_SCOPE` 에서
     파생되는지를 본다. 손으로 적은 목록이면 이 계산이 안 움직인다. */
  const now = open1Audit();
  const viRows = now.rows.filter((r) => r.locale === 'vi');
  // 2026-12-31: the vi text is translated, so no vi row is left. A new vi token shows up here.
  assert.equal(viRows.length, 0);
  assert.equal(OPEN1_BUCKETS['Kenny 값'].blocks, true);
  assert.ok(viRows.every((r) => !r.blocks), '지금은 vi 가 범위 밖이라 안 막아야 한다');
  /* 정의대로 다시 계산 — 로케일이 늘면 그 행들은 「Kenny 값」으로 옮겨 **막아야** 한다. */
  const widened = ['ko', 'vi'];
  for (const r of viRows) {
    const bucket = widened.includes(r.locale) ? 'Kenny 값' : '범위 밖(로케일)';
    assert.equal(OPEN1_BUCKETS[bucket].blocks, true,
      `로케일이 ${widened.join('·')} 로 넓어졌는데 ${r.key} 가 여전히 안 막힌다`);
  }
  /* 과금도 같다 — 범위에 들어오면 막는 칸으로 간다. */
  assert.equal(OPEN1_BUCKETS['★미정(감독 판정 대기)'].blocks, true);
  assert.ok(OPEN1_SCOPE.locales.length >= 1 && OPEN1_SCOPE.by,
    '범위 선언에 출처(누가 정했나)가 없다 — 그러면 다음 사람이 못 고친다');
});

test('O5 ★★과금이 다시 범위 안이 되면 **자동으로 다시 막힌다**(감독 판정 반영 · 지시 `0140` 조건 1ⓓ)', () => {
  const o = open1Audit();
  const billing = o.rows.find((r) => /과금/.test(r.key));
  assert.ok(billing, '과금 항목이 사라졌다 — 「지우지 말고 갈라라」 위반');
  /* 지금은 범위 밖이라 안 막는다 — 그런데 **없는 것이 아니다**(칸에 서 있다). */
  assert.equal(billing.blocks, false, `과금이 범위 밖(${OPEN1_SCOPE.billing})인데 막는다`);
  assert.match(billing.bucket, /범위 밖/, '과금이 「범위 밖」 계열 칸에 없다');
  /* ★정의대로 다시 계산 — `billing` 이 `out` 이 아니면 **미정(막는다)** 으로 가야 한다.
     손 목록이면 이 관계가 성립하지 않는다. */
  for (const name of Object.keys(OPEN1_BUCKETS)) {
    if (/범위 밖/.test(name)) assert.equal(OPEN1_BUCKETS[name].blocks, false, `${name}: 범위 밖인데 막는다`);
  }
  assert.equal(OPEN1_BUCKETS['★미정(감독 판정 대기)'].blocks, true,
    '과금이 범위 안으로 돌아왔을 때 설 칸이 안 막는다 — 그러면 재편입이 조용해진다');
});

test('O6 ★★「안 막는다」가 「없다」가 아니다 — 값이 흐르는 칸이 **비면 사라진다**(좋은 소멸)', () => {
  const o = open1Audit();
  const flowing = o.buckets['범위 밖(값이 흐른다)'];
  const outFlows = PENDING_VALUE_FLOWS.filter((f) => f.feature === '과금' && f.reads === null);
  /* 흐르는 자리가 있으면 그 칸에 서고, 없어지면 그냥 「범위 밖(과금)」으로 간다 — 칸이 스스로 빈다. */
  assert.equal(flowing.length, outFlows.length ? 1 : 0,
    `흐르는 자리 ${outFlows.length}건인데 칸에 ${flowing.length}건이 서 있다 — 둘이 어긋나면 한쪽이 낡았다`);
  if (outFlows.length) {
    for (const f of outFlows) {
      assert.ok(f.flow && /GA4|외부/.test(f.flow), `${f.key}: 어디로 나가는지 안 적혀 있다`);
    }
  }
});

test('O4 ★`--release` 는 **한 글자도 안 바뀐다**(갈래는 옆에 선다)', () => {
  const a = releaseAudit();
  const o = open1Audit();
  assert.equal(a.total, o.total, '두 갈래가 다른 분모를 쓴다 — 같은 목록을 봐야 한다');
  assert.ok(a.total > o.blocking,
    `--release 차단 ${a.total} 가 --open1 차단 ${o.blocking} 보다 크지 않다 — 갈래가 무는 힘을 뺐다`);
});
