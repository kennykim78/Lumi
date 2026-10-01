/**
 * 요청 확인 문자열 — **검사가 살아 있는가**. 뮤테이션은 **단형으로 넣지 않는다**(실패 모드 ④).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { exclusionWarn } from './_exclusion-warn.mjs';
import { INCOMING_REL, INCOMING_SOURCES, loadSource, maskCopyOld } from './request-probe.mjs';
import { probe, REQUESTS, SNAPSHOT, KINDS, kindCounts, awaitingReimport, kindRuleCoverage, RC2B_EVIDENCE,
  scopedCountOf, anchorSpan, scopeDivergence, needleHygiene,
  isPending, activeOf, pendingOf, anchorGrammarIdentity, ANCHOR_ID_RE } from './request-probe.mjs';
import { ARTBOARD_ID_BODY } from './comp-mirror-diff.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const P = join(ROOT, SNAPSHOT);
const MISSING = !existsSync(P) && '컴프 스냅샷 부재 — 검사 불가';
/* ★★2026-09-28(0309 §9-4 (a)) — **대장이 두 원천을 본다.** v1 스냅샷(`SNAPSHOT`) 행과 **incoming 원천** 행(`source`).
 *   아래 옛 시험들의 수(미반영 1 · 대기 0 · 구간 19 …)는 **v1 스냅샷 축의 수**다 — 원천 행을 섞으면
 *   「v1 에서 무엇이 바뀌었나」와 「새 원천이 들어왔나」가 한 수로 뭉친다. ⇒ **분모를 `V1` 로 좁혀 옛 수를 그대로 잠그고**,
 *   원천 행은 아래 `I*` 시험이 **따로** 잠근다. ⛔자를 넓혀 초록이 아니다 — 옛 수는 한 글자도 안 바뀌었다. */
const V1 = REQUESTS.filter((r) => !r.source);
/* ★2026-09-28(0311 §12-4 3) — 원천이 **둘**이 됐다(RC16-D · RC17-E). 아래 `I*` 는 RC16-D 의 수(11 · 가드 3)를 잠그므로
 *   분모를 **원천 이름으로** 좁힌다(옛 판은 `r.source` 전부였다 — RC17-E 9 가 섞이면 11 이 20 이 된다). RC17-E 는 `J*` 가 따로. */
const SRC_ROWS = REQUESTS.filter((r) => r.source === 'RC16-D');
const SRC17 = REQUESTS.filter((r) => r.source === 'RC17-E');
/* ★2026-09-28(0313 §12-3 2) — 셋째 원천 RC18-F. `K*` 가 따로 잠근다. */
const SRC18 = REQUESTS.filter((r) => r.source === 'RC18-F');
/* ★2026-09-29(0315 §11-3 1) — 넷째 원천 RC19-G. `L*` 가 따로 잠근다. */
const SRC19 = REQUESTS.filter((r) => r.source === 'RC19-G');
/* ★2026-09-30(0328 §15-1 1) — 다섯째 원천 RC20-H. `M*` 가 따로 잠근다. */
const SRC20 = REQUESTS.filter((r) => r.source === 'RC20-H');
/* ★2026-10-01(0332 §10-2 D1) — 여섯째 원천 RC21-I. `N*` 가 따로 잠근다. */
const SRC21 = REQUESTS.filter((r) => r.source === 'RC21-I');

test('등록 위생 — 모든 요청에 확인 문자열이 있다(대상 N 을 찍는다)', () => {
  assert.ok(REQUESTS.length >= 16);
  for (const r of REQUESTS) {
    assert.ok(r.needle && r.needle.length >= 2, `${r.id}: 확인 문자열이 없다`);
    // ★짧은 니들은 **위험하다** — 실제로 RC1-b-2(`기록` 2자)가 무관한 빈상태 문구를 셌다.
    //   길이를 낮추는 대신 **조건**을 건다: 3자 미만이면 `exclude` 를 반드시 갖는다.
    // ★2026-08-18(0038 조건 4) — **앵커도 좁히기 수단이다.** 앵커가 구간을 잡게 된 뒤로는
    //   짧은 니들을 앵커로도 좁힐 수 있다. 옛 판본은 `exclude` 만 인정했고 그래서 `RC1-b-2` 가
    //   앵커를 갖고도 exclude 를 달아야 했다 — **그 강제가 땜질을 낳았다.**
    assert.ok(r.needle.length >= 3 || (r.exclude || []).length > 0 || !!r.anchor,
      `${r.id}: 니들이 ${r.needle.length}자인데 앵커도 exclude 도 없다 — 무관한 자리를 셀 것이다`);
    assert.ok(['present', 'absent'].includes(r.expect), `${r.id}: expect 값이 잘못됐다`);
    // ★2026-08-19(0050 조건 4ⓑ) — **발신 전 등재**는 `sent` 가 없다. 그게 정의다.
    //   그러니 `sent` 를 전건에 강제하면 발신 전 등재 자체가 불가능해진다 —
    //   **나이를 재는 것은 보낸 것에 대해서다.** 대신 `pending` 이면 `asOf` 는 여전히 요구한다.
    if (isPending(r)) assert.ok(r.asOf, `${r.id}: 발신 전이라도 등재일은 있어야 한다`);
    else assert.ok(r.sent && r.asOf, `${r.id}: 보낸 날/실측 날이 없으면 **나이를 못 잰다**`);
  }
  const pend = pendingOf(REQUESTS);
  // ★2026-08-20(지시 0058 조건 3ⓒ) — R4 6건 **발신 완료**(`sent`·`repliedAt` 기입) → 발신 전 등재 0.
  assert.equal(pend.length, 0, '발신 전 등재 0 — R4 6건이 활성으로 합류했다(늘면 새 등재가 생긴 것이다)');
  // ★`pending` 인데 `sent` 가 있으면 **정의가 깨진다**(보냈는데 발신 전이라고 세는 것).
  for (const r of pend) assert.ok(!r.sent, `${r.id}: sent 가 있는데 pending 이다`);
  const stale = REQUESTS.filter((r) => r.sent && r.sent < '2026-08-01');
  console.log(`   대상 N = ${REQUESTS.length}(발신 전 ${pend.length} 포함) · 8월 이전 발송 ${stale.length}건(나이 감시 대상)`);
});

test('베이스라인 — ★재임포트 뒤 반영 23 / 미반영 1(통보 하나) · 재임포트 대기 0', { skip: MISSING }, () => {
  const rows = probe(readFileSync(P, 'utf8'), V1);
  // ★2026-08-19(0050 조건 4ⓑ) — **발신 전 등재는 미반영 목록에서 뺀다.**
  //   안 보낸 것을 「미반영」으로 세면 **보내지도 않고 답이 없다고 세는 꼴**이다.
  //   `probe` 는 전건을 돌려주고(위생 검사가 봐야 한다), 거르는 것은 **세는 쪽**이다.
  const unmet = activeOf(rows).filter((r) => !r.met).map((r) => r.id);
  // 2026-08-18 델타: RC10-1·RC10-2 신규 등록(회신 도착) + RC8-1 에 repliedAt.
  //   ★수가 2→4 로 늘었지만 **부채는 늘지 않았다** — 셋 다 회신 O · 산출물 X 다.
  //   이 줄을 「미반영이 늘었다」로만 읽으면 정확히 0014~0022 의 그 오독이다.
  // ★2026-08-20 — R4 6건이 발신되며 미반영에 합류했다. **부채가 는 게 아니라 회계 칸이 바뀐 것**이다
  //   (전부 `재임포트 대기` — 회신은 왔고 산출물이 안 왔다).
  // ★★2026-08-20 **재임포트 실행** — 라이브(437,246 B)를 정본으로 삼자 **9건이 한꺼번에 반영으로 넘어갔다.**
  //   `RC8-1`·`RC10-1`·`RC10-2`(2026-08-18 회신) + R4 6건. 남은 하나는 `RC8-3`(**통보** · 안 와도 정상).
  assert.deepEqual(unmet, ['RC8-3'], `미반영이 바뀌었다 — 재임포트 후라면 대장을 갱신해라: ${unmet}`);
  // 발신 전 6건은 **전부 미충족이어야 정상**이다 — 충족이면 요청할 이유가 없다(= 등재가 틀렸다).
  const pend = pendingOf(rows);
  assert.equal(pend.length, 0, '2026-08-20 발신 완료 — 발신 전 등재 0');
  assert.equal(pend.filter((r) => r.met).length, 0, '발신 전인데 이미 충족이면 요청 재료가 아니다');
});

test('뮤테이션 A — present 요청의 문자열을 지우면 미반영으로 뒤집힌다', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const t = REQUESTS.find((r) => r.id === 'RC2-b');
  const rows = probe(src.split(t.needle).join('※'), [t]);
  assert.equal(rows[0].met, false, 'present 니들을 지웠는데 반영으로 읽히면 무효다');
});

test('뮤테이션 B — absent 니들을 **구간 안에** 넣으면 미반영으로 뒤집힌다', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const t = REQUESTS.find((r) => r.id === '13e-1');
  // ★2026-08-18 갱신 — 정본이 **구간**이 되면서 문서 맨 앞 주입은 더 이상 검사를 건드리지 못한다.
  //   옛 판본은 `'<div>'+needle+'</div>' + src` 였고 **그때는 전역 카운트라 통했다.**
  //   주입 자리가 검사 대상 밖이면 그건 뮤테이션이 아니라 무관한 편집이다 → **구간 안**에 넣는다.
  const span = anchorSpan(src, t.anchor);
  assert.ok(span, '13e 구간을 못 잡으면 이 뮤테이션은 성립하지 않는다');
  const inside = src.slice(0, span.start + 200) + `<div>${t.needle}</div>` + src.slice(span.start + 200);
  assert.notEqual(inside, src, '고착 — 주입이 입력을 안 바꿨다');
  assert.equal(probe(inside, [t])[0].met, false, 'absent 니들을 구간에 넣었는데 반영으로 읽히면 무효다');
  // ★반증의 반증 — **구간 밖** 주입은 판정을 바꾸지 않아야 한다(그게 구간 한정의 값이다).
  assert.equal(probe(`<div>${t.needle}</div>` + src, [t])[0].met, true);
});

test('뮤테이션 C — exclude 는 **전역 경로에서만** 일한다(재구성 등재로 잠근다)', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  // ★2026-08-18(0038 조건 4) — 실물 `RC1-b-2` 의 exclude 는 **처분됐다.** 대상이 사라졌다고
  //   규칙의 검출력까지 못 재면 안 된다 → **당시 형태를 재구성**해 잠근다(0037 의 `C1-b` 와 같은 처방).
  const t = { id: 'RC1-b-2(재구성)', what: '', needle: '기록', expect: 'absent',
    exclude: ['모임이 끝나면 여기 기록이 남아요'], asOf: '2026-08-11', sent: '2026-07-28',
    kind: '요청', kindWhy: 'x' };          // ← 앵커 없음 = 전역 경로
  assert.equal(probe(src, [t])[0].count, 0, 'exclude 적용 후 전역 0');
  assert.equal(probe(src, [t])[0].excluded, 1, '제외 적용 개수를 세지 않으면 눈감기와 구별이 안 된다');
  assert.equal(probe(src, [{ ...t, exclude: [] }])[0].count, 1, 'exclude 를 빼면 전역이 무관한 자리를 센다');
  // 그리고 같은 등재에 앵커를 달면 exclude 없이도 0 이다 — **그게 처분의 근거였다.**
  assert.equal(probe(src, [{ ...t, exclude: [], anchor: 'id="6h"' }])[0].scopedCount, 0);
});


test('★absent 니들 전수에 앵커가 걸려 있다 — 표 ㉓(지시 0012 조건 2)', () => {
  const ab = REQUESTS.filter((r) => r.expect === 'absent');
  const noAnchor = ab.filter((r) => !r.anchor).map((r) => r.id);
  assert.deepEqual(noAnchor, [],
    `absent 니들에 앵커가 없으면 **대상이 통째로 없는 파일도 「반영」으로 읽힌다**: ${noAnchor}`);
  console.log(`   대상 N = absent ${ab.length}건 · 앵커 보유 ${ab.length}`);
});

test('뮤테이션 — 앵커가 없는 파일에서 absent 가 「반영」으로 안 읽힌다(실사고 재현)', { skip: MISSING }, () => {
  const t = REQUESTS.find((r) => r.id === 'RC9-1');
  assert.ok(t.anchor, 'RC9-1 앵커 필수');
  // 옛 사본을 합성: 앵커도 없고 옛 문구도 없다 → **앵커 없이는 met=true 가 됐던 상태**
  const fake = '<html><body>옛 사본이라 13g 가 없다</body></html>';
  const [row] = probe(fake, [t]);
  assert.equal(row.count, 0, '옛 문구가 없어야 이 뮤테이션이 성립한다');
  assert.equal(row.anchored, false);
  assert.equal(row.met, false, '★앵커가 없는데 「반영」으로 읽히면 이 검사는 무효다');
  // 대조 — 앵커를 넣으면 같은 입력이 「반영」이 된다(앵커가 실제로 판정을 가른다는 증명)
  const [row2] = probe(fake + '<span id="13g"></span>', [t]);
  assert.equal(row2.met, true, '앵커만 넣었는데 판정이 안 바뀌면 앵커가 아무 일도 안 한 것이다');
});

/* ══ `kind` 축 (2026-08-18 신설 · 지시 0030 조건 3) ══════════════════════════
 * 「미반영 2」가 **부채 1 + 정상 1** 이었는데 요약이 뭉쳐 찍었다. 갈라 세는지 잠근다. */

test('kind 위생 — 전건이 축을 선언하고 판정 근거를 갖는다(unknown 은 허용하되 센다)', () => {
  for (const r of REQUESTS) {
    assert.ok(KINDS.includes(r.kind), `${r.id}: kind 가 ${KINDS.join('|')} 중 하나여야 한다 — 없으면 축이 아니라 공백이다`);
    assert.ok(r.kindWhy && r.kindWhy.length > 5, `${r.id}: kindWhy(판정 근거)가 없다 — **근거 없는 분류는 장식이다**`);
  }
  const unknown = REQUESTS.filter((r) => r.kind === 'unknown');
  // ★0 을 강제하지 않는다. 강제하면 근거 없이 채우게 되고 그 순간 축이 거짓말을 시작한다.
  console.log(`   kind — 요청 ${REQUESTS.filter((r) => r.kind === '요청').length}`
    + ` · 통보 ${REQUESTS.filter((r) => r.kind === '통보').length} · unknown ${unknown.length}`
    + `${unknown.length ? ` (${unknown.map((r) => r.id).join(', ')})` : ''}`);
});

test('★원래 결함 — 미반영을 성격으로 가른다(요청 3 · 통보 1) · 부채는 도착 축이 가른다', { skip: MISSING }, () => {
  const rows = probe(readFileSync(P, 'utf8'), V1);
  const kc = kindCounts(rows);
  // 뭉친 수 = 4. 성격으로 가르면 요청 3 · 통보 1 이고, **그 요청 3 은 전부 회신이 와 있다**
  //   → 도착 축에서 **무회신 부채 0**. 감독이 뭉친 수를 부채로 읽고 재요청을 낼 뻔했던 자리다.
  // ★0050 조건 4ⓑ — 미반영 4 는 **활성 등재** 기준이다(발신 전 6건은 이 칸 밖).
  // ★2026-08-20 재임포트 뒤 — 미반영 **1**이고 그것은 **통보**다. 요청 미반영은 **0**.
  assert.equal(activeOf(rows).filter((r) => !r.met).length, 1);
  assert.equal(kc.미반영요청, 0);
  assert.equal(kc.미반영통보, 1, '통보 미반영(안 와도 정상)');
  assert.equal(kc.미반영unknown, 0);
  assert.equal(kc.무회신부채, 0, '요청 미반영이 0 이니 부채도 0 — 성격 축과 도착 축이 같은 답을 낸다');
  // 합 항등 — 성격 합이 전체와 같다(어느 하나가 조용히 빠지지 않는다).
  // ★2026-08-19(0050 조건 4ⓑ) — 항등의 오른쪽이 **활성 등재**로 바뀐다.
  //   `kindCounts` 가 발신 전을 안 세므로 `REQUESTS.length` 와 맞추면 **발신 전 6건이 「조용히 빠진 것」으로 오독**된다.
  //   빠진 게 아니라 **다른 칸에 있다** — 그래서 두 수를 같이 단언한다.
  assert.equal(kc['요청'] + kc['통보'] + kc.unknown, activeOf(V1).length);
  assert.equal(activeOf(REQUESTS).length + pendingOf(REQUESTS).length, REQUESTS.length, '합 항등 — 어디로도 안 샌다');
  // ★2026-09-28(0311 §12-4 3) — 원천이 둘이다(RC16-D · RC17-E). 셋의 합이 대장 전체여야 한다.
  // ★2026-09-28(0313 §12-3 2) — 원천이 셋이다(+ RC18-F).
  // ★2026-09-29(0315 §11-3 1) — 원천이 넷이다(+ RC19-G).
  // ★2026-09-30(0328 §15-1 1) — 원천이 다섯이다(+ RC20-H).
  // ★2026-10-01(0332 §10-2 D1) — 원천이 여섯이다(+ RC21-I).
  assert.equal(V1.length + SRC_ROWS.length + SRC17.length + SRC18.length + SRC19.length + SRC20.length + SRC21.length, REQUESTS.length, '★스냅샷 + 여섯 원천의 합이 대장 전체다 — 어느 쪽으로도 안 샌다');
});

test('kind 뮤테이션 — 통보를 요청으로 바꾸면 부채 수가 늘어난다(축이 실제로 일한다)', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const flipped = V1.map((r) => (r.id === 'RC8-3' ? { ...r, kind: '요청' } : r));
  assert.notDeepEqual(flipped, V1, '고착 — 주입이 입력을 안 바꿨다');
  assert.equal(kindCounts(probe(src, flipped)).미반영요청, 1, '분류를 바꿨는데 수가 그대로면 축이 죽은 것이다');
});

/* ══ 도착 축 · 판별 기준 재료 (2026-08-18 신설 · 지시 0032 조건 3·7) ═══════════
 * ★「회신이 왔다」와 「산출물이 도착했다」는 다른 축이다. 이 수 하나가 없어서 0014~0022 가 막혔다. */

test('A1 도착 축 — 회신 온 미반영은 **부채가 아니라 재임포트 대기**다', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const rows = probe(src, V1);
  const kc = kindCounts(rows);
  const wait = awaitingReimport(rows);
  // ★★2026-08-20 **재임포트 실행** — 대기 9건이 한꺼번에 **0**이 됐다. 산출물이 왔다.
  //   ★칸은 지우지 않는다 — 0 을 찍는 것과 칸이 없는 것은 다르다(A2 가 그 칸이 살아 있음을 보인다).
  assert.deepEqual(wait.map((r) => r.id).sort(), []);
  assert.equal(kc.재임포트대기, 0);
  assert.equal(kc.무회신부채, 0, '무회신 부채가 있으면 그건 상대의 차례가 아니라 우리가 안 보낸 것이다');
  // 합 항등 — 미반영은 셋으로만 갈린다(대기 · 무회신 부채 · 통보).
  // ★2026-08-19(0050 조건 4ⓑ) — **활성 등재의 미반영**만 셋으로 갈린다. 발신 전은 네 칸 어디에도 안 들어간다
  //   (보내지도 않았으니 대기도 부채도 아니다). **분모를 같이 바꾼다** — 안 바꾸면 항등이 발신 전을 부채로 민다.
  const unmet = activeOf(rows).filter((r) => !r.met).length;
  assert.equal(kc.재임포트대기 + kc.무회신부채 + kc.미반영통보 + kc.미반영unknown, unmet);
  // ★2026-08-20 — 발신이 끝나 이 칸은 **0**이다. ★칸은 지우지 않는다 — 0 을 찍는 것과 칸이 없는 것은 다르다.
  assert.equal(pendingOf(rows).length, 0, '발신 전은 이 항등 **밖**에 있다 — 지금은 0(밖에 있다는 사실은 계속 센다)');
  /* 뮤테이션 — 발신 전으로 되돌리면 항등의 분모가 줄어든다(칸이 살아 있다는 반증).
   * ★2026-08-20 — 되돌릴 대상을 **미반영으로 남은 것**(`RC8-3`)으로 바꿨다. 이미 반영된 항목을
   *   발신 전으로 되돌려 봐야 **미반영 수가 안 움직여** 검사가 죽은 것과 구별이 안 된다. */
  const back = V1.map((r) => (r.id === 'RC8-3' ? { ...r, sent: undefined, pending: true } : r));
  const rows2 = probe(src, back);
  assert.equal(pendingOf(rows2).length, 1);
  assert.equal(activeOf(rows2).filter((r) => !r.met).length, unmet - 1);
});

test('A2 뮤테이션 — `repliedAt` 이 대기와 부채를 가른다(축이 실제로 일한다)', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  /* ★2026-08-20 재임포트로 **대기가 0**이 됐다. 그러면 「하나를 지워 본다」로는 축을 못 흔든다 —
   *   지울 대상이 없기 때문이다. → **미반영으로 남은 하나**(`RC8-3` · 통보)를 요청으로 바꿔
   *   `repliedAt` 유무만 갈라 본다. ★**칸이 비었다고 검사를 지우면, 다음에 그 칸이 찰 때 아무도 안 본다.** */
  const asRequest = (extra) => V1.map((r) => (r.id === 'RC8-3' ? { ...r, kind: '요청', ...extra } : r));
  const noReply = kindCounts(probe(src, asRequest({ repliedAt: undefined })));
  assert.equal(noReply.무회신부채, 1, '회신이 없으면 **무회신 부채**다 — 우리가 안 보냈거나 상대가 안 줬다');
  assert.equal(noReply.재임포트대기, 0);
  const replied = kindCounts(probe(src, asRequest({ repliedAt: '2026-08-20' })));
  assert.equal(replied.재임포트대기, 1, '회신이 있으면 **대기**다 — 우리 차례가 아니다');
  assert.equal(replied.무회신부채, 0, '같은 항목이 `repliedAt` 하나로 갈린다 — 그게 이 축의 전부다');
});

test('A3 ★회신 3건의 니들이 **도착으로 뒤집혔다** — 0 이던 것이 1 이 됐다', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  /* ★2026-08-20 재임포트 — 이 셋은 「도착 전이라 0회」를 잠그던 자리였다. **도착했다.**
   *   그래서 단언의 방향이 뒤집힌다: 이제 **구간 안에서 1회**여야 한다.
   *   ★이 뒤집힘이 니들의 값이다 — 0 → 1 이 안 됐으면 회신이 산출물로 안 온 것이다. */
  for (const id of ['RC8-1', 'RC10-1', 'RC10-2']) {
    const r = REQUESTS.find((x) => x.id === id);
    assert.equal(r.expect, 'present');
    assert.ok(r.anchor, `${id}: present 니들도 앵커를 갖는다(어느 아트보드에서 볼지)`);
    const row = probe(src, [r])[0];
    assert.equal(row.effective, 1, `${id}: 니들 "${r.needle}" 이 구간에 안 왔다 — 회신이 산출물로 안 온 것이다`);
    assert.equal(row.met, true);
    assert.equal(row.meter, '구간');
  }
  // ★지시가 준 니들(`6c`·`카드`)은 이미 있다 — 그래서 안 썼다. 그 사실을 잠근다.
  assert.ok(src.includes('6c'));
  assert.ok((src.match(/카드/g) || []).length > 10, '`카드` 는 넓은 니들이다 — present 판정에 못 쓴다');
});

test('A4 판별 기준 재료 — 수를 세고, 못 가르는 것은 `unknown` 으로 남긴다(조건 7)', () => {
  const c = kindRuleCoverage();
  assert.equal(c.total, REQUESTS.length, 'kind 규칙 커버리지는 **전건**을 본다 — 발신 전도 분류 근거를 갖는다');
  assert.equal(c.discriminated + c.undecided.length, c.total, '합 항등');
  /* ★★**상태가 둘에서 셋이 됐다**(2026-08-21 · `RC12`). 1판 단언은 「기준이 못 가르는 것 = 우리가 안 채운 것」이었고
   *   그때는 맞았다. `RC12` 에서 셋째가 나왔다 — **`kind` 는 아는데 근거가 우리 손 밖에 있다**
   *   (원 발신문은 감독이 준비하고 Kenny 가 보냈다 · 우리에겐 회신만 있다).
   *   ⇒ **단언을 느슨하게 하지 않고 분류를 하나 늘린다**(`X7` 선례). 두 축을 따로 잠근다. */
  assert.deepEqual(c.trulyUndecided.sort(), REQUESTS.filter((r) => r.kind === 'unknown').map((r) => r.id).sort(),
    '진짜 미결 = 기준도 못 가르고 밖에 근거가 있다고도 안 적은 것');
  assert.deepEqual(c.outside.sort(), ['RC12-1', 'RC12-2', 'RC12-3'],
    '밖에 근거가 있는 것은 **사유를 적은 것만** 센다 — 안 적으면 진짜 미결로 떨어진다');
  for (const id of c.outside) {
    const r = REQUESTS.find((x) => x.id === id);
    assert.notEqual(r.kind, 'unknown', `${id}: 밖에 근거가 있다면서 kind 가 unknown 이면 앞뒤가 안 맞는다`);
    assert.match(r.kindOutside, /지어내지 않는다|손 밖에/, `${id}: 왜 인용을 못 하는지가 사유에 있어야 한다`);
  }
  // ★합 항등은 셋으로 갈려도 유지된다 — 어느 하나가 조용히 빠지지 않는다.
  assert.equal(c.discriminated + c.trulyUndecided.length + c.outside.length, c.total, '3분할 합 항등');
  // 재료는 양쪽 원문을 다 들고 있다 — 판정은 하지 않는다.
  assert.ok(RC2B_EVIDENCE.요청측.quote.includes('요청 반영'));
  assert.ok(RC2B_EVIDENCE.통보측.quote.includes('Kenny 결정'));
  assert.equal(RC2B_EVIDENCE.질문문.found, false);
  assert.match(RC2B_EVIDENCE.판정, /하지 않는다/);
});

/* ══ 앵커 구간 · 등록 위생 (2026-08-18 신설 · 지시 0034 조건 1·2) ═══════════════
 * ★원래 결함 — `0032` 가 준 `anchor:'id="13f"' + needle:'6c'` 를 읽으면 **「13f 안의 6c」**로 읽힌다.
 *   그런데 코드는 앵커를 **존재 확인**으로만 쓰고 니들을 **전역**으로 셌다. 전역 `6c` = 5회 · `카드` = 79회.
 */

test('N1 원래 결함 — 전역과 구간이 다른 것을 잰다(6c 5회 · 카드 79회 ↔ 구간 0회)', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  /* ★2026-08-20 재임포트로 **네 수가 다 움직였다.** 특히 `13f` 에 회신 주석(「6c와의 관계 — 별개입니다」)이
   *   들어와 **구간 6c 가 0 → 5** 가 됐다. ★요지는 그대로다 — **전역과 구간은 다른 것을 잰다.** 수만 다시 잰다. */
  // 전역(옛 계측기)
  assert.equal(src.split('6c').length - 1, 10);
  // ★2026-08-22(RC13 재임포트) — 컴프에 매운맛 동의 화면 3장이 들어와 「카드」가 **87 → 99**.
  //   ⚠️ 이 수는 **전역 계측의 재료**다 — 구간 값(3c 안 2회)은 안 흔들린다(아래).
  // ★2026-08-26(RC16 재임포트) — `5a-2` 신규(매운맛 고지 재게시)로 「카드」가 **99 → 102**.
  //   ⚠️ 전역은 아트보드가 늘 때마다 움직인다 — **그게 이 검사가 말하려는 것**이고, 구간 2 는 그대로다.
  assert.equal(src.split('카드').length - 1, 102);
  // 구간(새 계측기) — 같은 니들이라도 그 아트보드 안의 수는 전혀 다르다
  assert.equal(scopedCountOf(src, 'id="13f"', '6c'), 5, '전역 10 중 절반만 13f 안이다');
  assert.equal(scopedCountOf(src, 'id="3c"', '카드'), 2, '전역 87 중 둘만 3c 안이다');
  // ★그래서 `0033` 의 「도착 전부터 초록」은 **전역 계측기에서만** 참이었다.
  //   구간이 정본이 된 지금은 그 두 니들도 정상 동작한다 — 결함은 니들이 아니라 계측기였다.
});

test('N2 구간은 다음 아트보드 배지에서 끊긴다 — 못 잡으면 null(추측 금지)', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const span = anchorSpan(src, 'id="6h"');
  assert.ok(span && span.end > span.start);
  // 구간 안에 다음 아트보드 배지가 없어야 한다(끊는 지점이 맞는지의 반증).
  // ★**정본 문법으로 잰다** — 여기에 사본을 박아 두면 정본이 넓어져도 이 반증만 좁은 채 남는다.
  assert.equal(new RegExp(`<span id="${ARTBOARD_ID_BODY}"`).test(src.slice(span.start + 10, span.end)), false);
  // 아트보드 id 형태가 아닌 앵커 → 구간을 모른다 → null(전역으로 폴백하되 그 사실을 meter 가 든다).
  assert.equal(anchorSpan(src, 'prefers-reduced-motion'), null);
  assert.equal(scopedCountOf(src, 'prefers-reduced-motion', '없는것'), null);
  assert.equal(scopedCountOf(src, 'id="없는아트보드"', 'x'), null);
});

test('N3 `exclude` 는 구간 한정이 없어서 생긴 땜질이었다 — 처분 뒤에도 그 사실을 잠근다', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const live = REQUESTS.find((x) => x.id === 'RC1-b-2');
  assert.equal((live.exclude || []).length, 0, '실물에서는 처분됐다(0038 조건 4)');
  // ★당시 형태 재구성 — 전역이면 exclude 가 판정을 지켰고, 구간이면 필요 없었다.
  const then = { ...live, exclude: ['모임이 끝나면 여기 기록이 남아요'] };
  assert.equal(probe(src, [{ ...then, anchor: undefined }])[0].met, true, '전역 + exclude → 통과');
  assert.equal(probe(src, [{ ...then, anchor: undefined, exclude: [] }])[0].met, false, '전역 − exclude → 뒤집힌다');
  assert.equal(scopedCountOf(src, 'id="6h"', '기록'), 0, '구간이면 exclude 없이도 0');
  // 제외 문구가 6h 구간 **밖**이라는 것이 그 논증의 근거다.
  const span = anchorSpan(src, 'id="6h"');
  const at = src.indexOf('모임이 끝나면 여기 기록이 남아요');
  assert.ok(at < span.start || at >= span.end, '제외 문구가 6h 구간 밖이어야 이 논증이 선다');
});


test('N4 전환 안전 — 정본을 구간으로 바꿔도 판정이 뒤집히는 항목 0', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const d = scopeDivergence(src, V1);
  assert.equal(d.total, V1.length, '계측 경로는 **전건**을 본다(v1 스냅샷 축 — 원천 행은 I 시험)');
  // ★원천 행을 같이 넣어도 판정 뒤집힘은 0 이고, 원천 행은 **전부 unscopable**(앵커가 아트보드 id 가 아니다)이다.
  const dAll = scopeDivergence(src);
  assert.equal(dAll.verdictFlips.length, 0);
  /* ★2026-09-28(0311 §12-4 3) — RC17-E 부터 원천 행도 **판 구간**을 쓴다(앵커 `id="9a"` 등 · v2 판 구간 = div 균형 닫힘).
   *   ⇒ 원천 행 = 구간 없음(앵커 `REQ:…` · 원천 전체가 범위) + 구간 있음(앵커가 판 id). 둘을 **따로** 센다.
   *   ⚠️`scopeDivergence` 는 원천 행의 구간을 **원천 글자에서** 잰다 — 앞 판은 v1 스냅샷에서 재서 `id="9a"` 를
   *   v1 의 다른 9a 로 읽고 판정 뒤집힘 3 을 냈다(이 회차 실측 · 글자가 같은 다른 판). */
  const srcAll = REQUESTS.filter((r) => r.source);
  const srcScoped = srcAll.filter((r) => ANCHOR_ID_RE.test(r.anchor || ''));
  assert.equal(dAll.unscopable - d.unscopable, srcAll.length - srcScoped.length, '구간 없는 원천 행 = 앵커가 판 id 가 아닌 것');
  assert.deepEqual(srcScoped.map((r) => r.id), ['RC17-E-9a-next', 'RC17-E-9b-next', 'RC17-E-x1', 'RC17-E-x2', 'RC17-E-reason',
    'RC18-F-frame', 'RC18-F-tarot', 'RC19-G-interp', 'RC19-G-x1', 'RC20-H-me', 'RC20-H-title',
    'RC21-I-attract', 'RC21-I-merge', 'RC21-I-hour']);
  assert.ok(dAll.rows.filter((x) => srcScoped.some((r) => r.id === x.id)).every((x) => x.scopedCount !== null), '판 구간 원천 행은 구간을 잡는다');
  // ★**판정** 뒤집힘 0 — 이것이 전환을 안전하게 만든 근거이고 지금도 참이다.
  assert.equal(d.verdictFlips.length, 0, `판정이 뒤집히는 항목: ${d.verdictFlips.map((x) => x.id)}`);
  // ★**수**는 이제 1 건 갈린다 — `RC1-b-2` 의 exclude 를 처분해서(0038 조건 4) 전역이 그 1 을 다시 센다.
  //   전환 시점(0035)엔 0 이었다. **완화를 빼면 두 계측기의 차이가 드러난다** — 그게 처분의 부수 효과다.
  // ★2026-08-19(0050 조건 4) — `R4-B1` 이 하나 더 갈린다. **전역 3 · 구간(14b) 1** —
  //   「제일 늦게 자요」가 `14b`·`14c`·`14g` 세 아트보드에 있어서다. **구간이 정본**이라 판정은 안 흔들린다.
  //   ★이 갈림이 바로 왜 앵커를 `id="14b"` 형태로 달았는가의 답이다 — 본문 텍스트 앵커였으면 전역 3 을 셌다.
  // ★2026-08-20(조건 3ⓐ) — `R4-B3` 니들이 `자는 사람`(14c·14g 두 곳) → `새벽 2시 넘어 자는 날이`(두 곳) 로
  //   바뀌면서 **전역 2 · 구간 1** 로 갈린다. 판정은 여전히 안 흔들린다(구간이 정본).
  // ★2026-08-20 재임포트 — `R4-B3` 니들(`새벽 2시 넘어 자는 날이`)이 **전역에서도 사라져** 갈림이 없어졌다.
  //   갈리는 것은 둘로 준다. **줄어든 것도 관측이다**(전역·구간이 같은 답을 내게 된 자리).
  assert.deepEqual(d.countDiffers.map((x) => x.id), ['RC1-b-2', 'R4-B1']);
  // ★2026-08-19(0050 조건 4) — 발신 전 6건이 **전부 앵커를 갖고** 들어와서 전역 계측 대상이 안 늘었다.
  //   `unscopable` 이 8 그대로인 것이 그 증거다 — 늘었으면 새 등재가 앵커를 빠뜨린 것이다.
  assert.equal(d.unscopable, 8, '앵커 없는 등록 8건은 전역으로 센다 — meter 가 그 사실을 든다');
  // ★2026-08-21 — `RC12` 3건이 **전부 앵커를 갖고** 들어와 구간 계측이 16 → **19**. 앵커 없는 8 은 그대로다.
  assert.equal(d.total - d.unscopable, 19, '구간 계측 19건 — RC12 3 이 여기 들어와 있다(16 → 19)');
});

test('N5 등록 위생 4종이 실제로 잡는다(뮤테이션) · 소급은 안 한다', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const mk = (o) => ({ id: 'T', what: '', expect: 'present', asOf: '2026-08-18', sent: '2026-08-18', kind: '요청', kindWhy: 'x', ...o });
  const hits = (r) => needleHygiene([r], src).problems;
  // ① absent + 앵커 없음
  assert.match(hits(mk({ needle: '있을리없는문자열', expect: 'absent' }))[0], /앵커가 없다/);
  // ② 3자 미만인데 앵커도 exclude 도 없음
  assert.ok(hits(mk({ needle: '없' })).some((x) => /2자|1자/.test(x)));
  // ③ present 인데 구간에 이미 있다 = 도착을 못 보는 초록
  assert.ok(hits(mk({ needle: '오늘', anchor: 'id="13c"' })).some((x) => /이미 \d+회 있다/.test(x)));
  // 정상 등록은 통과
  // ★2026-08-20 — `배정 취소` 는 **도착해서 이미 있다**(그래서 ③ 이 걸린다). 정상 등록의 예를
  //   **아직 안 온 문구**로 바꾼다 — 이 자리가 재는 것은 「도착 전 등록이 깨끗한가」다.
  assert.deepEqual(hits(mk({ needle: '아직 안 온 문구 zz9', anchor: 'id="3c"' })), []);
  // ⓓ 소급 안 함 — 옛 등록은 검사 대상이 아니고, **그 수를 찍는다**
  const all = needleHygiene(REQUESTS, src);
  assert.equal(all.problems.length, 0);
  assert.ok(all.grandfathered > 0, '소급 제외 수가 0 이면 소급을 안 한 게 아니다');
  assert.equal(all.checked + all.grandfathered, REQUESTS.length, '합 항등');
});

/* ══ 만료 처분 · 재도입 조건 (2026-08-18 · 지시 0038 조건 4) ═══════════════════
 * ★만료의 단위는 「규칙」이 아니라 **「규칙 × 적용 대상」**이다. 규칙은 안 지우고 **적용을 뺐다.** */

test('E1 `RC1-b-2` 에서 exclude 를 빼도 판정 불변 — 구간이 이미 0 이기 때문', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const r = REQUESTS.find((x) => x.id === 'RC1-b-2');
  assert.equal((r.exclude || []).length, 0, 'exclude 가 다시 붙었다');
  const row = probe(src, [r])[0];
  assert.equal(row.met, true, '판정이 바뀌면 뺀 근거가 틀린 것이다');
  assert.equal(row.scopedCount, 0, '구간(6h) 카운트가 0 이라 exclude 가 불필요했다');
  assert.equal(row.count, 1, '전역은 여전히 1 — exclude 가 막던 그 1 이다(사라진 게 아니다)');
  assert.equal(row.meter, '구간');
  // 전체 판정도 불변(v1 스냅샷 축)
  assert.equal(activeOf(probe(src, V1)).filter((x) => !x.met).length, 1);
});

test('E2 재도입 조건 — 앵커 없는 짧은 니들이 오면 검사가 exclude 를 요구한다', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const bare = { id: 'T', what: '', needle: '기록', expect: 'absent', asOf: '2026-08-19', sent: '2026-08-19', kind: '요청', kindWhy: 'x' };
  const ps = needleHygiene([bare], src).problems;
  assert.ok(ps.some((x) => /exclude. 를 붙이거나 앵커를 달아라|exclude/.test(x)), ps.join(' / '));
  // 앵커를 달면 그 요구가 사라진다 — **근거가 앵커였다**는 것이 이 대칭으로 증명된다.
  const anchored = { ...bare, anchor: 'id="6h"' };
  assert.equal(needleHygiene([anchored], src).problems.filter((x) => /무관한 자리를 센다/.test(x)).length, 0);
});

test('E3 exclude 보유 등재가 0 이면 「제외 적용 0」은 **선언된 0** 이다', { skip: MISSING }, () => {
  assert.equal(REQUESTS.filter((r) => (r.exclude || []).length).length, 0);
  // ★0 을 조용히 지나가지 않는다 — expectZero 면제로 바뀌되 목록에는 남는다.
  const w = exclusionWarn('t', 0, { expectZero: true });
  assert.equal(w.level, 'ok');
  assert.match(w.why, /면제/);
  // 등재가 다시 exclude 를 가지면 면제가 거짓이 된다(조건부라는 것의 잠금).
  assert.equal(exclusionWarn('t', 0, { expectZero: false }).level, 'warn');
});

/* ★★**문법 좁힘 방지**(2026-08-22 · 지시 0078 조건 2ⓒⓓ).
 *
 * 이 파일은 앵커에서 **아트보드 구간**을 자른다 — 그 문법이 좁으면 `5b-2` 를 앵커로 준 니들이
 * **엉뚱한 구간**(`5b` 까지)을 세고, 그 수를 근거로 판정이 선다. ★**조용한 오답**이다.
 * `0077` 은 정본(`ARTBOARD_ID_RE`)만 넓혔고 **이 파일의 사본은 좁은 채 남아 있었다.** */
test('G1 ★앵커 문법이 하이픈 파생 id 를 문다 — `5b-2`·`14c-2` 를 직접 단언', () => {
  for (const id of ['5b-2', '14c-2', '8c2', '3d']) {
    const m = ANCHOR_ID_RE.exec(`id="${id}"`);
    assert.ok(m, `${id}: 앵커 문법이 물지 못한다`);
    assert.equal(m[1], id, `${id}: 부분만 물었다(${m[1]}) — 부분 매치가 정확히 그 결함이었다`);
  }
});

test('G2 ★문법은 정본에서 조립한다 — 사본을 박으면 한쪽만 넓어진다', () => {
  assert.equal(ANCHOR_ID_RE.source, `id="(${ARTBOARD_ID_BODY})"`,
    '정본에서 조립하지 않으면 정본이 넓어져도 이 파일은 좁은 채 남는다');
});

test('G3 뮤테이션 — 문법을 도로 좁히면 `5b-2` 를 **아예 못 문다**', { skip: MISSING }, () => {
  /* 옛 문법 재현(하이픈 미포함). 이것이 **실제로 틀리는지** 보이고서야 위 잠금이 뜻을 갖는다.
   *
   * ⚠️★**내가 예상한 실패 모양이 틀렸다.** 「`5b` 까지만 물어 구간이 어긋난다」로 썼는데
   *   재 보니 **매치 자체가 없다** — 닫는 따옴표가 `-2"` 앞에 안 오기 때문이다.
   *   ⇒ 실제 증상은 **틀린 수**가 아니라 **「그런 앵커는 없다」**(→ `anchorSpan` null → 전역 폴백).
   *   ★그리고 그것이 `0077` 에서 도구가 「`5b-2` 가 없다」고 **단정한** 바로 그 경로다.
   *   **예상한 고장 모양을 검증 없이 적으면 그 자체가 조용한 오답이다.** */
  const narrow = /id="(\d+[a-z]+\d*)"/;
  assert.equal(narrow.exec('id="5b-2"'), null, '옛 문법은 하이픈 파생 id 를 아예 못 문다');
  assert.equal(narrow.exec('id="14c-2"'), null);
  // 대조 — 하이픈 없는 형태는 옛 문법도 문다(그래서 71 개는 정상으로 보였다).
  assert.equal((narrow.exec('id="8c2"') || [])[1], '8c2');
  // 현행 문법은 둘 다 문다.
  assert.equal(ANCHOR_ID_RE.exec('id="5b-2"')[1], '5b-2');
});

test('G4 ★항등 짝이 붙어 있다 — 두 수를 대조한다(단정하지 않는다)', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const id = anchorGrammarIdentity(src);
  assert.equal(id.spanIds, id.matched,
    `배지 span ${id.spanIds} ↔ 문법 일치 ${id.matched} — 갈리면 문법이 좁거나 새 형태가 왔다`);
  assert.ok(id.spanIds > 0, '표본이 0 이면 이 대조는 아무것도 안 말한다');
  assert.equal(id.ok, true);
});

/* ══ I — 정본 밖 원천(`incoming/`) (2026-09-28 · 0309 §9-4 (a)) ══════════════════════
 * ★RC16-D 는 정본이 아니라 라이브 `incoming/` 두 파일로 왔다. 니들은 **그 파일**을 본다.
 *   `I1` = 지금 디스크 상태(★(a) 시점: 원천 **미반입** → 전부 「재임포트 대기」) ·
 *   `I2`~`I5` = 합성 원천으로 **뮤테이션 대조**(검사가 실제로 가르는지 · 가린 구 칸을 세는지). */

/* ★★(b) 에서 뒤집혔다(2026-09-28 · 0309 §9-4 (b)) — (a) 커밋의 I1 은 「원천 미반입 → 11 전부 재임포트 대기」를 잠갔다.
 *   가져오기(`_comp-import/incoming/` + 영수증)로 **11/11 반영 · 대기 0** 이 됐다. 그 뒤집힘이 이 니들의 값이다. */
test('I1 ★(b) 가져오기 뒤 — RC16-D 11건이 **전부 반영**이고 구 칸 가림을 센다', { skip: MISSING }, () => {
  const s = loadSource('RC16-D');
  assert.equal(s.present, true, '(b) 뒤엔 `_comp-import/incoming/` 에 RC16-D 두 파일이 있어야 한다(추적 파일)');
  assert.equal(SRC_ROWS.length, 11, '등재 = 판 여섯(8a~8f) + 있음 둘 + 없음 셋(0309 §9-4 (a))');
  const rows = probe(readFileSync(P, 'utf8'), SRC_ROWS);
  assert.deepEqual(rows.filter((r) => !r.met).map((r) => r.id), [], '★가져온 뒤 미반영이 남으면 도착본이 니들과 다르다');
  assert.ok(rows.every((r) => r.anchored === true && r.sourcePresent === true));
  const kc = kindCounts(rows);
  assert.equal(kc.재임포트대기, 0);
  assert.equal(kc.무회신부채, 0);
  // ★가린 구 칸 = 교정 표 줄 수(한 줄에 구 칸 하나) — 가린 수를 **세고** 그것이 표와 맞는지 본다.
  assert.equal(s.masked, (readFileSync(join(ROOT, INCOMING_REL, INCOMING_SOURCES['RC16-D'].copy), 'utf8').match(/data-artboard="/g) || []).length);
  console.log('   RC16-D 원천 — 반영 ' + rows.filter((r) => r.met).length + '/' + rows.length + ' · 구 칸 가림 ' + s.masked);
});

/** 합성 원천 — 임시 뿌리에 `incoming/` 두 파일을 쓴다(★문자열 잇기로 · 템플릿 리터럴 금지). */
function fixtureRoot(today, copy) {
  const root = mkdtempSync(join(tmpdir(), 'rp-incoming-'));
  const dir = join(root, INCOMING_REL);
  mkdirSync(dir, { recursive: true });
  const [fToday, fCopy] = INCOMING_SOURCES['RC16-D'].files;
  if (today !== null) writeFileSync(join(dir, fToday), today, 'utf8');
  if (copy !== null) writeFileSync(join(dir, fCopy), copy, 'utf8');
  return root;
}
const TODAY_OK = '<!-- REQ:RC16-D -->\n'
  + '<div id="8a"></div><div id="8b"><span>오늘과 카드</span></div><div id="8c"></div>'
  + '<div id="8d"><span>타로</span></div><div id="8e"><span>모르는 것</span></div><div id="8f"><span>나의 오늘</span></div>\n';
const oldRow = (art, oldT, newT) => '<div data-artboard="' + art + '" style="display:contents;"><div>' + art + '</div>'
  + '<div style="x" data-old="1">' + oldT + '</div><div style="x" data-new="1">' + newT + '</div></div>\n';
const COPY_OK = '<!-- REQ:RC16-D -->\n' + oldRow('C4 ④', '두 사람의 결', '나의 오늘 (8f)')
  + oldRow('5a', '타로 · 고정', '타로') + oldRow('6a·6b·6c', '정밀도', '모르는 것');

test('I2 뮤테이션 — 합성 원천이 다 있으면 11/11 반영 · 한 파일이라도 빠지면 0/11', () => {
  const ok = fixtureRoot(TODAY_OK, COPY_OK);
  const noCopy = fixtureRoot(TODAY_OK, null);
  try {
    const s = loadSource('RC16-D', ok);
    assert.equal(s.present, true);
    assert.equal(s.masked, 3, '구 칸 셋을 가렸다 — **센다**');
    const rows = probe('', SRC_ROWS, { sources: { 'RC16-D': s } });
    assert.deepEqual(rows.filter((r) => !r.met).map((r) => r.id), [], '다 있으면 전부 반영이어야 한다');
    // ★한 파일 부재 — 남은 파일에 앵커(`REQ:RC16-D`)가 있어도 「있다」가 되면 안 된다.
    const half = loadSource('RC16-D', noCopy);
    assert.equal(half.present, false);
    const rows2 = probe('', SRC_ROWS, { sources: { 'RC16-D': half } });
    assert.equal(rows2.filter((r) => r.met).length, 0, '★한 파일만 있어도 반영이 뜨면 원천 부재를 못 본다');
  } finally { rmSync(ok, { recursive: true, force: true }); rmSync(noCopy, { recursive: true, force: true }); }
});

test('I3 뮤테이션 — ★구 칸을 **안 가리면** 없어야 할 니들 셋이 전부 빨갛다(가림이 실제로 일한다)', () => {
  const root = fixtureRoot(TODAY_OK, COPY_OK);
  try {
    const s = loadSource('RC16-D', root);
    const [fToday, fCopy] = INCOMING_SOURCES['RC16-D'].files;
    const raw = { ...s, masked: 0,
      text: readFileSync(join(root, INCOMING_REL, fToday), 'utf8') + '\n' + readFileSync(join(root, INCOMING_REL, fCopy), 'utf8') };
    const guards = SRC_ROWS.filter((r) => r.expect === 'absent');
    assert.equal(guards.length, 3);
    assert.equal(probe('', guards, { sources: { 'RC16-D': s } }).filter((r) => r.met).length, 3, '가리면 초록');
    assert.equal(probe('', guards, { sources: { 'RC16-D': raw } }).filter((r) => r.met).length, 0,
      '★안 가리면 셋 다 빨갛다 — 교정 표는 정의상 옛 글자를 구 칸에 든다');
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('I4 뮤테이션 — 새 판 본문에 옛 글자가 **돌아오면** 회귀 가드가 빨개진다 · 판 하나가 빠지면 그 판만', () => {
  const back = fixtureRoot(TODAY_OK.split('<span>타로</span>').join('<span>타로 · 고정</span>'), COPY_OK);
  const drop = fixtureRoot(TODAY_OK.split('<div id="8c"></div>').join(''), COPY_OK);
  try {
    const r1 = probe('', SRC_ROWS, { sources: { 'RC16-D': loadSource('RC16-D', back) } });
    assert.deepEqual(r1.filter((r) => !r.met).map((r) => r.id), ['RC16-D-x3']);
    const r2 = probe('', SRC_ROWS, { sources: { 'RC16-D': loadSource('RC16-D', drop) } });
    assert.deepEqual(r2.filter((r) => !r.met).map((r) => r.id), ['RC16-D-8c']);
  } finally { rmSync(back, { recursive: true, force: true }); rmSync(drop, { recursive: true, force: true }); }
});

test('I5 ★구 칸 안에 태그가 있으면 **던진다** — 모양을 모르면 가리지 않는다(폴백 0)', () => {
  assert.throws(() => maskCopyOld('<div data-old="1">옛 <b>글자</b></div>'), /태그가 있다/);
  const m = maskCopyOld('<div a="1" data-old="1">두 사람의 결</div><div data-new="1">나의 오늘</div>');
  assert.equal(m.masked, 1);
  assert.equal(m.text.includes('두 사람의 결'), false);
  assert.equal(m.text.includes('나의 오늘'), true, '신 칸은 가리지 않는다');
});

test('I6 등록 위생 — 원천 행은 원천 글자로 잰다 · 회귀 가드는 **세고** 뺀다(사유 없는 선충족은 그대로 FAIL)', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const hy = needleHygiene(SRC_ROWS, src);
  assert.deepEqual(hy.problems, []);
  assert.equal(hy.guardExempt, 3, '회귀 가드 셋 — 사유(`guard`)가 적힌 것만');
  for (const r of SRC_ROWS.filter((x) => x.expect === 'absent')) assert.ok(r.guard && r.guard.length > 10, r.id);
  // 뮤테이션 — 사유를 지우면 ⑦ 이 다시 문다.
  const bare = SRC_ROWS.filter((x) => x.expect === 'absent').map((x) => ({ ...x, guard: undefined }));
  assert.equal(needleHygiene(bare, src).problems.filter((p) => /규율 ⑦/.test(p)).length, 3);
});

/* ══ J — RC17-E 원천 (2026-09-28 · 0311 §12-4 3) ══════════════════════════════════════
 * 니들 9 = 판 넷(`id="9a"`~`9d`) + 넘김 버튼 둘(9a·9b · `>다음</button>` · 판 구간) + 없어야 둘(9c 「남성이라면」·「여성이라면」 · 회귀 가드)
 *   + 있어야 하나(9c `{daeunReason}`). ★「다음」·대운 니들은 **판 구간**으로 센다 — v2 판은 배지 span 이 없어서
 *   이 회차 전의 `anchorSpan` 은 `id="9a"` 구간을 **문서 끝**까지 잡았다(9a 버튼이 없어도 9b 버튼이 초록을 줬다). */
const INC17 = join(ROOT, INCOMING_REL);
const INC17_MISSING = !SRC17.length || !INCOMING_SOURCES['RC17-E']
  || !INCOMING_SOURCES['RC17-E'].files.every((f) => existsSync(join(INC17, f))) ? 'RC17-E 원천 부재 — 검사 불가' : false;
/** 합성 원천 — 진짜 RC17-E 두 파일에 뮤테이션 하나를 걸어 임시 뿌리에 쓴다. */
function root17(mutSteps) {
  const [fSteps, fCopy] = INCOMING_SOURCES['RC17-E'].files;
  const steps = readFileSync(join(INC17, fSteps), 'utf8');
  const next = mutSteps ? mutSteps(steps) : steps;
  if (mutSteps) assert.notEqual(next, steps, '고착 — 뮤테이션이 입력을 안 바꿨다');
  const root = mkdtempSync(join(tmpdir(), 'rp-rc17e-'));
  mkdirSync(join(root, INCOMING_REL), { recursive: true });
  writeFileSync(join(root, INCOMING_REL, fSteps), next, 'utf8');
  writeFileSync(join(root, INCOMING_REL, fCopy), readFileSync(join(INC17, fCopy), 'utf8'), 'utf8');
  return root;
}
const unmet17 = (root) => probe('', SRC17, { sources: { 'RC17-E': loadSource('RC17-E', root) } }).filter((r) => !r.met).map((r) => r.id);
/** 판 하나의 **한 칸만** 바꾼다 — `from` 이 그 판 구간 안에 정확히 `count` 번이어야 한다(아니면 던진다) · 바꾸는 것은 첫째 하나. */
function inBoard(id, from, to, count = 1) {
  return (s) => {
    const a = s.indexOf('<div id="' + id + '" data-screen-label="' + id + '"');
    assert.ok(a >= 0, id + ' 판이 없다');
    const nextBoard = s.slice(a + 1).search(new RegExp('<div id="' + ARTBOARD_ID_BODY + '" data-screen-label='));
    const b = nextBoard < 0 ? s.length : a + 1 + nextBoard;
    const seg = s.slice(a, b);
    assert.equal(seg.split(from).length - 1, count, id + ' 안의 「' + from + '」 가 ' + count + ' 번이 아니다');
    return s.slice(0, a) + seg.replace(from, to) + s.slice(b);
  };
}

test('J1 ★RC17-E 원천 — 니들 9 전부 반영 · 구 칸 가림 = 교정 표 줄 7', { skip: INC17_MISSING }, () => {
  assert.deepEqual(SRC17.map((r) => r.id), ['RC17-E-9a', 'RC17-E-9b', 'RC17-E-9c', 'RC17-E-9d',
    'RC17-E-9a-next', 'RC17-E-9b-next', 'RC17-E-x1', 'RC17-E-x2', 'RC17-E-reason'], '등재 = 0311 §12-4 3 의 니들');
  const s = loadSource('RC17-E');
  assert.equal(s.present, true);
  assert.equal(s.masked, (readFileSync(join(INC17, INCOMING_SOURCES['RC17-E'].copy), 'utf8').match(/data-artboard="/g) || []).length);
  const rows = probe('', SRC17);
  assert.deepEqual(rows.filter((r) => !r.met).map((r) => r.id), []);
  // 판 구간 니들은 구간으로 쟀다 — 버튼 둘은 각 판 안에서 1 · 이유 자리는 9c 두 틀에 1씩 = 2.
  const by = Object.fromEntries(rows.map((r) => [r.id, r.effective]));
  assert.equal(by['RC17-E-9a-next'], 1);
  assert.equal(by['RC17-E-9b-next'], 1);
  assert.equal(by['RC17-E-reason'], 2);
  console.log('   RC17-E 원천 — 반영 ' + rows.filter((r) => r.met).length + '/' + rows.length + ' · 구 칸 가림 ' + s.masked);
});

test('J2 ★뮤테이션 — 9a 버튼을 지우면 9a 만 운다(9b 버튼이 대신 초록을 주지 않는다 · v2 판 구간)', { skip: INC17_MISSING }, () => {
  const roots = [];
  try {
    const ok = root17(null); roots.push(ok);
    assert.deepEqual(unmet17(ok), [], '대조군 — 진짜 두 파일 사본은 9/9');
    const no9a = root17(inBoard('9a', '>다음</button>', '></button>')); roots.push(no9a);
    assert.deepEqual(unmet17(no9a), ['RC17-E-9a-next']);
    const no9b = root17(inBoard('9b', '>다음</button>', '></button>')); roots.push(no9b);
    assert.deepEqual(unmet17(no9b), ['RC17-E-9b-next']);
    // ★구간이 판에서 끝나는가(원인 층) — `id="9a"` 구간 끝은 9b 판 시작보다 앞이다.
    const src = loadSource('RC17-E').text;
    const sp = anchorSpan(src, 'id="9a"');
    assert.ok(sp && sp.end <= src.indexOf('<div id="9b"'), '9a 구간이 9b 까지 문다');
  } finally { for (const r of roots) rmSync(r, { recursive: true, force: true }); }
});

test('J3 ★뮤테이션 — 옛 두 줄 이름이 9c 에 돌아오면 가드가 운다 · 9d 에 있으면 안 운다(구간) · 이유 자리를 지우면 운다', { skip: INC17_MISSING }, () => {
  const roots = [];
  try {
    // 9c 는 두 틀(성별 모름 · 시각 모름)이라 줄 이름 「대운」이 둘 — 첫 틀(성별 모름) 하나만 옛 이름으로 되돌린다.
    const back = root17(inBoard('9c', '>대운<', '>대운 · 남성이라면<', 2)); roots.push(back);
    assert.deepEqual(unmet17(back), ['RC17-E-x1']);
    const elsewhere = root17(inBoard('9d', '>n=3<', '>남성이라면<')); roots.push(elsewhere);
    assert.deepEqual(unmet17(elsewhere), [], '9c 밖의 글자는 9c 가드가 세지 않는다');
    const noReason = root17((s) => s.split('{daeunReason}').join('{daeun}')); roots.push(noReason);
    assert.deepEqual(unmet17(noReason), ['RC17-E-reason']);
  } finally { for (const r of roots) rmSync(r, { recursive: true, force: true }); }
});

test('J4 등록 위생 — RC17-E 9 위반 0 · 회귀 가드 = 없어야 전부(사유 없는 선충족은 그대로 FAIL)', { skip: MISSING || INC17_MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const hy = needleHygiene(SRC17, src);
  assert.deepEqual(hy.problems, []);
  assert.equal(hy.guardExempt, SRC17.filter((r) => r.expect === 'absent').length, '회귀 가드 = 없어야 니들 전부(사유 등재)');
  const bare = SRC17.filter((x) => x.expect === 'absent').map((x) => ({ ...x, guard: undefined }));
  assert.equal(needleHygiene(bare, src).problems.filter((p) => /규율 ⑦/.test(p)).length, bare.length);
});

/* ══ K — RC18-F 원천 (2026-09-28 · 0313 §12-3 2) ══════════════════════════════════════
 * 니들 5 = 판 셋(`id="10a"`~`10c`) + 10b 틀 꼬리 「운이 반대예요」 + 10c 머리 「타로」(`>타로</span>` · 판 구간 · 틀 3).
 * copy 파일(10d)은 토큰 표 — 구 칸 가림 0(교정 줄 0). */
const INC18_MISSING = !SRC18.length || !INCOMING_SOURCES['RC18-F']
  || !INCOMING_SOURCES['RC18-F'].files.every((f) => existsSync(join(INC17, f))) ? 'RC18-F 원천 부재 — 검사 불가' : false;
function root18(mutSteps) {
  const [fSteps, fCopy] = INCOMING_SOURCES['RC18-F'].files;
  const steps = readFileSync(join(INC17, fSteps), 'utf8');
  const next = mutSteps ? mutSteps(steps) : steps;
  if (mutSteps) assert.notEqual(next, steps, '고착 — 뮤테이션이 입력을 안 바꿨다');
  const root = mkdtempSync(join(tmpdir(), 'rp-rc18f-'));
  mkdirSync(join(root, INCOMING_REL), { recursive: true });
  writeFileSync(join(root, INCOMING_REL, fSteps), next, 'utf8');
  writeFileSync(join(root, INCOMING_REL, fCopy), readFileSync(join(INC17, fCopy), 'utf8'), 'utf8');
  return root;
}
const unmet18 = (root) => probe('', SRC18, { sources: { 'RC18-F': loadSource('RC18-F', root) } }).filter((r) => !r.met).map((r) => r.id);

test('K1 ★RC18-F 원천 — 니들 5 전부 반영 · 판 구간 수 · 구 칸 가림 0', { skip: INC18_MISSING }, () => {
  assert.deepEqual(SRC18.map((r) => r.id), ['RC18-F-10a', 'RC18-F-10b', 'RC18-F-10c', 'RC18-F-frame', 'RC18-F-tarot'],
    '등재 = 0313 §12-3 2 의 니들');
  const s = loadSource('RC18-F');
  assert.equal(s.present, true);
  assert.equal(s.masked, 0, '10d 는 토큰 표 — 교정 줄 0');
  const rows = probe('', SRC18);
  assert.deepEqual(rows.filter((r) => !r.met).map((r) => r.id), []);
  const by = Object.fromEntries(rows.map((r) => [r.id, r.effective]));
  assert.equal(by['RC18-F-frame'], 1);
  assert.equal(by['RC18-F-tarot'], 3, '10c 세 틀(뽑기 전 · 뽑은 뒤 · 실값 예) 모두 머리 「타로」');
  console.log('   RC18-F 원천 — 반영 ' + rows.filter((r) => r.met).length + '/' + rows.length);
});

test('K2 ★뮤테이션 — 10b 틀을 지우면 frame 만 · 10c 머리 「타로」를 지우면 tarot 만 운다 · 10a 의 같은 글자는 10c 가 안 센다', { skip: INC18_MISSING }, () => {
  const roots = [];
  try {
    const ok = root18(null); roots.push(ok);
    assert.deepEqual(unmet18(ok), [], '대조군 — 진짜 두 파일 사본은 5/5');
    const noFrame = root18(inBoard('10b', '운이 반대예요', '운이 달라요')); roots.push(noFrame);
    assert.deepEqual(unmet18(noFrame), ['RC18-F-frame']);
    const noTarot = root18((s) => s.split('>타로</span>').join('>도구</span>')); roots.push(noTarot);
    assert.deepEqual(unmet18(noTarot), ['RC18-F-tarot']);
    // 구간 — 10c 머리를 전부 지우고 10a 에 같은 글자를 넣어도 10c 니들은 운다.
    const moved = root18((s) => inBoard('10a', '>걸음 2로</button>', '>타로</span></button>')(s.split('>타로</span>').join('>도구</span>')));
    roots.push(moved);
    assert.deepEqual(unmet18(moved), ['RC18-F-tarot'], '10a 의 「타로」 가 10c 니들을 채웠다(구간이 판을 넘는다)');
  } finally { for (const r of roots) rmSync(r, { recursive: true, force: true }); }
});

test('K3 등록 위생 — RC18-F 5 위반 0', { skip: MISSING || INC18_MISSING }, () => {
  const hy = needleHygiene(SRC18, readFileSync(P, 'utf8'));
  assert.deepEqual(hy.problems, []);
});

/* ══ L — RC19-G 원천 (2026-09-29 · 0315 §11-3 1) ══════════════════════════════════════
 * 니들 4 = 판 11a · 요약 줄 슬롯 `{interp}</span>`(판 구간 1 = 슬롯 판) · 회귀 가드 `{q1}` 0(판 구간) ·
 *   10d 교정 신 칸 글자(copy 원천 · 구 칸 가림 1). */
const INC19_MISSING = !SRC19.length || !INCOMING_SOURCES['RC19-G']
  || !INCOMING_SOURCES['RC19-G'].files.every((f) => existsSync(join(INC17, f))) ? 'RC19-G 원천 부재 — 검사 불가' : false;
function root19(mutSteps, mutCopy) {
  const [fSteps, fCopy] = INCOMING_SOURCES['RC19-G'].files;
  const steps = readFileSync(join(INC17, fSteps), 'utf8');
  const copy = readFileSync(join(INC17, fCopy), 'utf8');
  const nextS = mutSteps ? mutSteps(steps) : steps;
  const nextC = mutCopy ? mutCopy(copy) : copy;
  if (mutSteps) assert.notEqual(nextS, steps, '고착 — 뮤테이션이 steps 를 안 바꿨다');
  if (mutCopy) assert.notEqual(nextC, copy, '고착 — 뮤테이션이 copy 를 안 바꿨다');
  const root = mkdtempSync(join(tmpdir(), 'rp-rc19g-'));
  mkdirSync(join(root, INCOMING_REL), { recursive: true });
  writeFileSync(join(root, INCOMING_REL, fSteps), nextS, 'utf8');
  writeFileSync(join(root, INCOMING_REL, fCopy), nextC, 'utf8');
  return root;
}
const unmet19 = (root) => probe('', SRC19, { sources: { 'RC19-G': loadSource('RC19-G', root) } }).filter((r) => !r.met).map((r) => r.id);

test('L1 ★RC19-G 원천 — 니들 4 전부 반영 · 슬롯 1 · 가드 0 · 구 칸 가림 1', { skip: INC19_MISSING }, () => {
  assert.deepEqual(SRC19.map((r) => r.id), ['RC19-G-11a', 'RC19-G-interp', 'RC19-G-x1', 'RC19-G-soft'], '등재 = 0315 §11-3 1 의 니들');
  const s = loadSource('RC19-G');
  assert.equal(s.present, true);
  assert.equal(s.masked, 1, '10d 교정 한 행 — 구 칸 1');
  const rows = probe('', SRC19);
  assert.deepEqual(rows.filter((r) => !r.met).map((r) => r.id), []);
  const by = Object.fromEntries(rows.map((r) => [r.id, r.effective]));
  assert.equal(by['RC19-G-interp'], 1, '슬롯 판 하나(실값 판 둘은 실제 글자 · 주석 칸은 </span> 없음)');
  assert.equal(by['RC19-G-x1'], 0);
  assert.equal(by['RC19-G-soft'], 1);
  console.log('   RC19-G 원천 — 반영 ' + rows.filter((r) => r.met).length + '/' + rows.length);
});

test('L2 ★뮤테이션 — 슬롯을 지우면 interp 만 · {q1} 을 되살리면 x1 만 · 신 칸을 옛 글자로 두면 soft 만 운다', { skip: INC19_MISSING }, () => {
  const roots = [];
  try {
    const ok = root19(null, null); roots.push(ok);
    assert.deepEqual(unmet19(ok), [], '대조군 — 진짜 두 파일 사본은 4/4');
    const noSlot = root19(inBoard('11a', '{interp}</span>', '{instrument}</span>')); roots.push(noSlot);
    assert.deepEqual(unmet19(noSlot), ['RC19-G-interp']);
    const q1Back = root19(inBoard('11a', '>{interp}</span>', '>{q1} · {interp}</span>')); roots.push(q1Back);
    assert.deepEqual(unmet19(q1Back), ['RC19-G-x1']);
    const oldCell = root19(null, (c) => c.split('쓰는 자리: public/assets/v2-report.css:82').join('지금 --v2-accent-soft 로 대신 씀')); roots.push(oldCell);
    assert.deepEqual(unmet19(oldCell), ['RC19-G-soft']);
  } finally { for (const r of roots) rmSync(r, { recursive: true, force: true }); }
});

test('L3 등록 위생 — RC19-G 4 위반 0', { skip: MISSING || INC19_MISSING }, () => {
  const hy = needleHygiene(SRC19, readFileSync(P, 'utf8'));
  assert.deepEqual(hy.problems, []);
});

/* ══ M — RC20-H 원천 (2026-09-30 · 0328 §15-1 1) ══════════════════════════════════════
 * 파일 **하나**(copy 없음 · 가림 0). 니들 2 = 12a 틀 라벨 「나」(판 구간 6 = 프레임 6) · 12b 머리 「궁합」(판 구간 6 = 프레임 6).
 *   ★「나」 는 파일 전역 9(12b 프레임 셋의 나 틀이 더 있다) — 구간이 12a 만 센다는 것을 수로 잠근다. */
const INC20_MISSING = !SRC20.length || !INCOMING_SOURCES['RC20-H']
  || !INCOMING_SOURCES['RC20-H'].files.every((f) => existsSync(join(INC17, f))) ? 'RC20-H 원천 부재 — 검사 불가' : false;
/** 판 하나 안의 **모든** 자리를 바꾼다 — 판 구간 안 개수가 `count` 가 아니면 던진다(고착 방지). */
function allInBoard(id, from, to, count) {
  return (s) => {
    const a = s.indexOf('<div id="' + id + '" data-screen-label="' + id + '"');
    assert.ok(a >= 0, id + ' 판이 없다');
    const nextBoard = s.slice(a + 1).search(new RegExp('<div id="' + ARTBOARD_ID_BODY + '" data-screen-label='));
    const b = nextBoard < 0 ? s.length : a + 1 + nextBoard;
    const seg = s.slice(a, b);
    assert.equal(seg.split(from).length - 1, count, id + ' 안의 「' + from + '」 가 ' + count + ' 번이 아니다');
    return s.slice(0, a) + seg.split(from).join(to) + s.slice(b);
  };
}
function root20(mut) {
  const [f] = INCOMING_SOURCES['RC20-H'].files;
  const src = readFileSync(join(INC17, f), 'utf8');
  const next = mut ? mut(src) : src;
  if (mut) assert.notEqual(next, src, '고착 — 뮤테이션이 원천을 안 바꿨다');
  const root = mkdtempSync(join(tmpdir(), 'rp-rc20h-'));
  mkdirSync(join(root, INCOMING_REL), { recursive: true });
  writeFileSync(join(root, INCOMING_REL, f), next, 'utf8');
  return root;
}
const unmet20 = (root) => probe('', SRC20, { sources: { 'RC20-H': loadSource('RC20-H', root) } }).filter((r) => !r.met).map((r) => r.id);

test('M1 ★RC20-H 원천 — 니들 2 전부 반영 · 판 구간 6·6 · 가림 0(copy 없음)', { skip: INC20_MISSING }, () => {
  assert.deepEqual(SRC20.map((r) => r.id), ['RC20-H-me', 'RC20-H-title'], '등재 = 0328 §15-1 1 의 니들 둘');
  assert.equal(INCOMING_SOURCES['RC20-H'].files.length, 1, '파일 하나');
  assert.equal(INCOMING_SOURCES['RC20-H'].copy, null, 'copy 파일 없음');
  const s = loadSource('RC20-H');
  assert.equal(s.present, true);
  assert.equal(s.masked, 0);
  const rows = probe('', SRC20);
  assert.deepEqual(rows.filter((r) => !r.met).map((r) => r.id), []);
  const by = Object.fromEntries(rows.map((r) => [r.id, [r.effective, r.count]]));
  assert.deepEqual(by['RC20-H-me'], [6, 9], '「나」 판 구간 6(12a 프레임 6) · 파일 전역 9(12b 나 틀 3)');
  assert.deepEqual(by['RC20-H-title'], [6, 6], '「궁합」 머리 = 12b 프레임 6');
  console.log('   RC20-H 원천 — 반영 ' + rows.filter((r) => r.met).length + '/' + rows.length);
});

test('M2 ★뮤테이션 — 12a 라벨을 「A」 로 되돌리면 me 만 · 12b 머리 「궁합」 을 바꾸면 title 만 운다', { skip: INC20_MISSING }, () => {
  const roots = [];
  try {
    const ok = root20(null); roots.push(ok);
    assert.deepEqual(unmet20(ok), [], '대조군 — 진짜 파일 사본은 2/2');
    const backToA = root20(allInBoard('12a', '>나</span>', '>A</span>', 6)); roots.push(backToA);
    assert.deepEqual(unmet20(backToA), ['RC20-H-me']);
    const noTitle = root20(allInBoard('12b', '>궁합</span>', '>궁합 · 오늘 고정</span>', 6)); roots.push(noTitle);
    assert.deepEqual(unmet20(noTitle), ['RC20-H-title']);
  } finally { for (const r of roots) rmSync(r, { recursive: true, force: true }); }
});

test('M3 등록 위생 — RC20-H 2 위반 0', { skip: MISSING || INC20_MISSING }, () => {
  const hy = needleHygiene(SRC20, readFileSync(P, 'utf8'));
  assert.deepEqual(hy.problems, []);
});

/* ══ O — RC21-I 원천 (2026-10-01 · 0332 §10-2 D1) ══════════════════════════════════════
 * 파일 **둘**(couple 보드 + copy 교정 표 · 구 칸 가림 20 = copy 표 행 수). 니들 셋(판 구간 · 전역) —
 *   13b 라벨 「끌림」(판 구간 1 · 전역 2 — copy 표 C1 새 칸에도 같은 글자가 있다) ·
 *   13d ⓑ 「두 사람 운을 합치는 중이에요」(판 구간 2 · 전역 3 — copy 표 4e ② 새 칸에도 있다) ·
 *   13e 「태어난 시 (선택)」(판 구간 3 · 전역 3 — copy 표엔 이 글자 없음). */
const INC21_MISSING = !SRC21.length || !INCOMING_SOURCES['RC21-I']
  || !INCOMING_SOURCES['RC21-I'].files.every((f) => existsSync(join(INC17, f))) ? 'RC21-I 원천 부재 — 검사 불가' : false;
function root21(mutCouple) {
  const [coupleFile, copyFile] = INCOMING_SOURCES['RC21-I'].files;
  const coupleSrc = readFileSync(join(INC17, coupleFile), 'utf8');
  const copySrc = readFileSync(join(INC17, copyFile), 'utf8');
  const nextCouple = mutCouple ? mutCouple(coupleSrc) : coupleSrc;
  if (mutCouple) assert.notEqual(nextCouple, coupleSrc, '고착 — 뮤테이션이 원천을 안 바꿨다');
  const root = mkdtempSync(join(tmpdir(), 'rp-rc21i-'));
  mkdirSync(join(root, INCOMING_REL), { recursive: true });
  writeFileSync(join(root, INCOMING_REL, coupleFile), nextCouple, 'utf8');
  writeFileSync(join(root, INCOMING_REL, copyFile), copySrc, 'utf8');
  return root;
}
const unmet21 = (root) => probe('', SRC21, { sources: { 'RC21-I': loadSource('RC21-I', root) } }).filter((r) => !r.met).map((r) => r.id);

test('O1 ★RC21-I 원천 — 니들 3 전부 반영 · 판 구간 1·2·3 · 구 칸 가림 20', { skip: INC21_MISSING }, () => {
  assert.deepEqual(SRC21.map((r) => r.id), ['RC21-I-attract', 'RC21-I-merge', 'RC21-I-hour'], '등재 = 0332 §10-2 D1 의 니들 셋');
  assert.equal(INCOMING_SOURCES['RC21-I'].files.length, 2, '파일 둘(보드 + copy)');
  assert.equal(INCOMING_SOURCES['RC21-I'].copy, 'RC21-I-copy.dc.html');
  const s = loadSource('RC21-I');
  assert.equal(s.present, true);
  assert.equal(s.masked, 20, '구 칸 20(copy 표 행 수 — 전부 가린다)');
  const rows = probe('', SRC21);
  assert.deepEqual(rows.filter((r) => !r.met).map((r) => r.id), []);
  const by = Object.fromEntries(rows.map((r) => [r.id, [r.effective, r.count]]));
  assert.deepEqual(by['RC21-I-attract'], [1, 2], '「끌림」 판 구간 1(13b) · 전역 2(copy 표 C1 새 칸에도 있다)');
  assert.deepEqual(by['RC21-I-merge'], [2, 3], '「두 사람 운을…」 판 구간 2(13d) · 전역 3(copy 표 4e ② 새 칸에도 있다)');
  assert.deepEqual(by['RC21-I-hour'], [3, 3], '「태어난 시 (선택)」 판 구간 3(13e) · 전역 3');
  console.log('   RC21-I 원천 — 반영 ' + rows.filter((r) => r.met).length + '/' + rows.length);
});

test('O2 ★뮤테이션 — 13b 「끌림」을 지우면 attract 만 · 13d 진행 글자를 지우면 merge 만 · 13e 자리 글자를 지우면 hour 만 운다', { skip: INC21_MISSING }, () => {
  const roots = [];
  try {
    const ok = root21(null); roots.push(ok);
    assert.deepEqual(unmet21(ok), [], '대조군 — 진짜 파일 사본은 3/3');
    const noAttract = root21(allInBoard('13b', '>끌림<', '>달라짐<', 1)); roots.push(noAttract);
    assert.deepEqual(unmet21(noAttract), ['RC21-I-attract']);
    const noMerge = root21(allInBoard('13d', '두 사람 운을 합치는 중이에요', '다른 진행 글자', 2)); roots.push(noMerge);
    assert.deepEqual(unmet21(noMerge), ['RC21-I-merge']);
    const noHour = root21(allInBoard('13e', '태어난 시 <span style="color:#A6A199;">(선택)</span>', '태어난 시', 3)); roots.push(noHour);
    assert.deepEqual(unmet21(noHour), ['RC21-I-hour']);
  } finally { for (const r of roots) rmSync(r, { recursive: true, force: true }); }
});

test('O3 등록 위생 — RC21-I 3 위반 0', { skip: MISSING || INC21_MISSING }, () => {
  const hy = needleHygiene(SRC21, readFileSync(P, 'utf8'));
  assert.deepEqual(hy.problems, []);
});

/* ══ O4 — 정확 수 축(`scopedExact` · 2026-10-01 · 0332 §10-2 D1 qa G2) ══════════════════════════════
 * 「> 0」 판정은 13d 화면 글자가 지워지고 **주석 하나만 남아도**(N2) 초록이었다 — 자는 O1(테스트) · sha 영수증뿐이었다.
 * 이제 **도구 자신**(`probe` 의 `met`)이 운다. 뮤테이션 = qa 원자료 `_workspace/0332/qa-d1/mut-needles.raw.txt` 의 N1·N2·N3·N5·N6·N7.
 * ★대조: 같은 뮤테이션을 정확 수를 뺀 등재로 재면 **전부 초록**이다(이 축이 무는 것이지 다른 축이 무는 게 아니다). */
test('O4 ★정확 수 — 13d 화면 글자만 지우거나(주석만 남김) · 주석만 지우거나 · 13e 하나 빼거나 더하거나 · 13b 하나 더하면 그 니들만 운다', { skip: INC21_MISSING }, () => {
  const M = '두 사람 운을 합치는 중이에요';
  const H = '태어난 시 <span style="color:#A6A199;">(선택)</span>';
  assert.deepEqual(SRC21.map((r) => [r.id, r.scopedExact]), [['RC21-I-attract', 1], ['RC21-I-merge', 2], ['RC21-I-hour', 3]],
    '정확 수 = 0332 §10-2 D1 director 실측 수(1·2·3) — 니들을 수에 맞춰 고치지 않는다');
  const loose = SRC21.map((r) => ({ ...r, scopedExact: undefined }));
  const unmetWith = (root, reqs) => probe('', reqs, { sources: { 'RC21-I': loadSource('RC21-I', root) } }).filter((r) => !r.met).map((r) => r.id);
  const cases = [
    ['N1 13b 「끌림」 하나 더', allInBoard('13b', '>끌림<', '>끌림</span><span>끌림<', 1), 'RC21-I-attract'],
    ['N2 13d 화면 글자 지움 · 주석만 남김', allInBoard('13d', 'font-weight:600;">' + M + '</span>', 'font-weight:600;">다른 글자</span>', 1), 'RC21-I-merge'],
    ['N3 13d 주석만 지움 · 화면 남김', allInBoard('13d', '「' + M + '」', '「다른 글자」', 1), 'RC21-I-merge'],
    ['N5 13e 셋 중 하나 뺌', inBoard('13e', H, '태어난 시', 3), 'RC21-I-hour'],
    ['N6 13e 셋 중 둘 뺌', (s) => inBoard('13e', H, '태어난 시', 2)(inBoard('13e', H, '태어난 시', 3)(s)), 'RC21-I-hour'],
    ['N7 13e 하나 더', inBoard('13e', H, H + H, 3), 'RC21-I-hour'],
  ];
  const roots = [];
  try {
    for (const [name, mut, id] of cases) {
      const root = root21(mut); roots.push(root);
      assert.deepEqual(unmetWith(root, SRC21), [id], name + ' — 정확 수 축이 그 니들만 물어야 한다');
      assert.deepEqual(unmetWith(root, loose), [], name + ' — 대조: 정확 수를 빼면 초록(> 0 만 보던 옛 자)이어야 이 축이 무는 것이다');
      const row = probe('', SRC21, { sources: { 'RC21-I': loadSource('RC21-I', root) } }).find((r) => r.id === id);
      assert.equal(row.exactMiss, true, name + ' — exactMiss 표지');
    }
    // 위생 — 판 id 앵커 없는 행 · absent 행 · 0 에 정확 수를 달면 등록에서 운다.
    const bad = [{ ...SRC21[0], id: 'X-1', anchor: 'REQ:RC21-I' }, { ...SRC21[0], id: 'X-2', expect: 'absent' }, { ...SRC21[0], id: 'X-3', scopedExact: 0 }];
    const hy = needleHygiene(bad, '', { sources: { 'RC21-I': loadSource('RC21-I') } });
    for (const id of ['X-1', 'X-2', 'X-3']) assert.ok(hy.problems.some((p) => p.includes('`' + id + '` scopedExact')), id + ' 위생 위반을 못 문다');
  } finally { for (const r of roots) rmSync(r, { recursive: true, force: true }); }
  console.log('   RC21-I 정확 수 뮤테이션 ' + cases.length + '/' + cases.length + ' 빨강 · 정확 수 뺀 대조 ' + cases.length + '/' + cases.length + ' 초록');
});
