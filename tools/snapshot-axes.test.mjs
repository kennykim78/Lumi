/**
 * `snapshot-axes` 테스트 — ★**「안 늘면 조용히 안 본 것이 생긴다」를 기계가 지키는지** 본다.
 *
 * 이 파일이 잠그는 것은 셋이다:
 *   ① 등록된 축이 **실제로 값을 낸다**(선언만 있고 안 도는 축은 등록이 아니라 장식이다)
 *   ② **등록 안 된 스냅샷 독자 0** — 새 도구가 정본을 읽기 시작하면 여기서 빨개진다
 *   ③ **면제는 사유를 갖는다** — 사유 없는 면제는 면제가 아니라 은폐다
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { AXES, EXEMPT_READERS, SNAPSHOT, measureAll, unregisteredReaders,
  MEASURE_LABELS, axisTag, axisByTool } from './snapshot-axes.mjs';
import { readFileSync } from 'node:fs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const MISSING = !existsSync(join(ROOT, SNAPSHOT)) && '컴프 스냅샷 부재';

test('S1 축이 아홉이고 **전부 값을 낸다** — 선언만 있는 축은 장식이다', { skip: MISSING }, async () => {
  // ★2026-08-24(지시 0082 조건 1) — **8 → 9**. `틀 ↔ 값` 축 신설(컴프 문자열의 틀과 값을 가른다).
  //   `값 슬롯` 과 뿌리는 같고 **방향이 반대**다 — 저쪽은 값을 맞춰 보고, 여기는 **틀을 값으로 읽은 것**을 센다.
  assert.equal(AXES.length, 9, '축이 늘거나 줄면 사유와 함께 고쳐라(0064 조건 2ⓑ)');
  const rows = await measureAll();
  const dead = rows.filter((r) => r.error);
  assert.deepEqual(dead.map((r) => `${r.id}: ${r.error}`), [], '값을 못 내는 축이 있다');
  for (const r of rows) {
    assert.ok(Object.keys(r.values).length > 0, `${r.id}: 빈 값`);
    assert.ok(r.what && r.what.length > 8, `${r.id}: 무엇을 재는지 안 적혀 있다`);
    assert.ok(r.id);
  }
});

test('S2 ★등록 안 된 스냅샷 독자 0 — 이것이 「조용히 안 보게 되는」 유일한 탐지 경로다', { skip: MISSING }, () => {
  const un = unregisteredReaders();
  assert.deepEqual(un, [], `정본을 읽는데 축에도 면제에도 없는 파일: ${un.join(', ')}`);
});

test('S3 ★탐지기가 실제로 잡는다(뮤테이션) — 등록을 지우면 그 파일이 뜬다', { skip: MISSING }, async () => {
  /* 등록부에서 한 축의 `tools` 를 비우면 그 파일이 **미등록으로 떠야** 한다.
   * ★안 뜨면 이 검사는 「0 이라서 통과」가 아니라 **아무것도 안 보고 통과**한 것이다. */
  const { AXES: live } = await import('./snapshot-axes.mjs');
  const target = live.find((a) => a.id === '니들');
  assert.ok(target.tools.includes('tools/request-probe.mjs'));
  // 순수 함수로 같은 계산을 재현한다(모듈 상수를 건드리지 않는다 — 얼리지 않은 척하지 않는다).
  const registered = new Set([...live.flatMap((a) => (a.id === '니들' ? [] : a.tools)),
    ...EXEMPT_READERS.map((e) => e.file)]);
  assert.ok(!registered.has('tools/request-probe.mjs'),
    '축의 tools 를 빼면 그 파일은 등록 집합에서 빠져야 한다 — 안 빠지면 탐지기가 죽은 것이다');
});

test('S4 면제는 **사유를 갖는다** — 사유 없는 면제는 은폐다', () => {
  assert.ok(EXEMPT_READERS.length >= 6);
  for (const e of EXEMPT_READERS) {
    assert.ok(e.file && /\.mjs$/.test(e.file), `면제 항목에 파일이 없다: ${JSON.stringify(e)}`);
    assert.ok(e.why && e.why.length > 8, `${e.file}: 사유가 없다`);
  }
  // 면제와 축은 **겹치지 않는다** — 겹치면 어느 쪽으로 세는지 모르게 된다.
  const inAxes = new Set(AXES.flatMap((a) => a.tools));
  for (const e of EXEMPT_READERS) assert.ok(!inAxes.has(e.file), `${e.file} 가 축과 면제에 모두 있다`);
});

/**
 * ★★**어느 자가 무엇을 재나 — 등재로 든다**(2026-08-26 · 지시 `0100` 조건 3ⓒ).
 *   ★감독이 「미러 결손」을 「제품에 없는 것」으로 **세 회차 연속** 인용했다.
 *   ⇒ 표를 지우거나 오인용 이력을 지우면 **여기서 터진다.**
 */
test('S9 ★자 넷이 각각 「읽는 것」과 「아닌 것」을 든다 — 이름으로 고르지 못하게', () => {
  assert.ok(MEASURE_LABELS.length >= 4, `등재 ${MEASURE_LABELS.length}`);
  for (const m of MEASURE_LABELS) {
    assert.ok(m.question && m.tool && m.命, `${m.tool}: 물음·도구·명령 중 빠진 것`);
    assert.ok(m.reads && m.reads.length > 8, `${m.tool}: **무엇을 읽나**가 없다`);
    assert.ok(m.notFor && m.notFor.length > 8, `${m.tool}: ★**아닌 것**이 없어야 이름으로 고른다`);
  }
  /* ★오인용 이력이 붙은 자가 있어야 한다 — 지우면 「왜 이 표가 있나」가 사라진다.
   * ⚠️**처음엔 `mis.length === 1` 로 못 박아 뒀다**(지시 `0100`). 그건 「이력이 산다」가 아니라
   *   **「이력이 딱 하나뿐이다」**를 잠근 것이라, 이력을 **더 적으면 오히려 터진다** —
   *   기록을 늘리는 쪽을 벌주는 단언이었다(`0102` 조건 4ⓒ 가 찾으라던 형태다).
   *   ⇒ **지키려던 것**으로 다시 쓴다: 미러-gen 의 세 번은 그대로 살아 있어야 하고,
   *      이력이 붙은 행은 **하나 이상**이면 된다. */
  const mis = MEASURE_LABELS.filter((m) => m.misreadCount > 0);
  assert.ok(mis.length >= 1, '오인용 이력 등재가 사라졌다');
  const mirror = mis.find((m) => m.tool === 'tools/comp-mirror-gen.mjs');
  assert.ok(mirror, '★미러-gen 오인용 이력이 사라졌다 — 이 표가 생긴 이유가 그것이다');
  assert.ok(mirror.misreadCount >= 3, '★세 번이라는 사실이 요점이다 — 한 번은 실수고 세 번은 형태다');
  assert.match(mirror.misreadWhere, /0095/);
  for (const m of mis) assert.ok(m.misreadWhere && m.misreadWhere.length > 8,
    `${m.tool}: 오인용 수만 있고 **어디서 그랬나**가 없다`);
});

test('S5 재임포트 뒤 값 — ★`0063 §3` 표를 코드가 든다(보고서가 아니라)', { skip: MISSING }, async () => {
  const rows = await measureAll();
  const by = Object.fromEntries(rows.map((r) => [r.id, r.values]));
  /* 회계 — 재임포트 실측. ★2026-08-21 RC12 도착으로 **437,246 → 437,331**(+85) · 장·노드는 **불변**.
   * ★★2026-08-22 RC13 도착 — **437,331 → 448,448**(+11,117) · **아트보드가 처음 움직였다 71 → 73**.
   *   ⚠️ 첫 판정은 **71 → 71 · 노드 1,426** 이었다. 도착이 아니라 **우리 문법이 좁아서**다 —
   *   `ARTBOARD_ID_RE` 가 하이픈 파생 id(`5b-2`·`14c-2`)를 못 물었고,
   *   ★**같은 문법으로 노드를 세므로 아트보드 수와 노드 수가 함께 틀렸다.**
   *   ⇒ 여기 박힌 세 수는 **한 문법에 함께 매달려 있다**. 하나가 어긋나면 나머지도 의심해라. */
  // ★2026-08-25 RC15 재임포트 — 448,448 → 448,426(−22 · 문구만 · 아트보드·노드 불변).
  /* ★2026-08-26 RC16+RC17 재임포트 — 448,426 → **456,841**(+8,415) · **아트보드 73 → 74**(`5a-2`) ·
   *   노드 1457 → **1484**. 아트보드가 움직인 **두 번째** 도착이고, 이번엔 문법이 이미 하이픈을 문다. */
  /* ★2026-09-08 RC14 재임포트(`0208` · 코드 트랙이 DesignSync 읽기로 직접 받았다) —
   *   456,841 → **456,840**(**−1**) · 아트보드 74 **불변** · 노드 1484 **불변**.
   *   ⚠️바이트만 움직이고 장·노드가 안 움직인 것은 「문구만 갈아 끼웠다」의 서명이다(RC12 +85 와 같은 형태).
   *   ★위 100줄 주석의 「세 수가 한 문법에 함께 매달려 있다」가 이번엔 **반대로** 쓰인다 —
   *     둘이 안 움직였으니 문법 쪽 의심은 없고, 남은 하나는 교체 셋의 합(−6+4+1)으로 설명된다. */
  // ★2026-10-12(`0352 §3 N1`) — 456,840 → **456,850**(+10 · 1824 한 줄 「기타」→「말하지 않음」) · 아트보드·노드 불변.
  assert.equal(by["회계"].바이트, 456850);
  assert.equal(by['회계'].아트보드, 74);
  assert.equal(by['회계'].텍스트노드, 1484);
  /* 도착 — ★감독 예상 「가」: 익명화는 이름을 뺀 것이지 소스를 넣은 것이 아니다.
   *
   * ★★2026-08-26 — **도착 1 → 2 · 이름만 23 → 22.** ⚠️**도착이 늘어서가 아니라 잣대를 고쳐서**다.
   *   방 코드 니들이 `4B2K`(컴프 안에서 **혼자만 4자리**였던 값)라 `14h` 한 장만 걸렸는데,
   *   RC16 이 `482619` 로 통일하자 **`6b`(대기실)도 걸렸다 — `6b` 는 원래부터 6자리였다**(백업 대조 실측).
   *   즉 `6b` 는 **줄곧 합류 체계가 서 있는 장**이었고 우리는 그것을 「이름만」으로 세고 있었다.
   *   ⇒ ★**낡은 사본이 검사 범위를 좁히면, 좁아진 채로 초록이 뜬다** — 상위 조항의 부정형이다.
   *   ★결론 축(`R4도착`)은 **안 흔들린다** — `6b` 는 R4 4장이 아니다. 움직인 것은 **자리 수**뿐이다. */
  assert.equal(by['도착'].R4도착, '없다');
  assert.equal(by['도착'].산출처, 2);
  assert.equal(by['도착'].도착, 2);
  // 니들 — 재임포트로 대기 0.
  assert.equal(by['니들'].재임포트대기, 0);
  assert.equal(by['니들'].무회신부채, 0);
  /* ★2026-09-28(0309 §9-4 (a)) — 정본 밖 원천(RC16-D · incoming) 행은 **따로 한 칸**이다.
   *   (a) 시점: 등재 11 · 로컬 미반입이라 **원천대기 = 원천 전부**. ★(b) 가져오기로 **0** 이 됐다. */
  assert.ok(by['니들'].원천 > 0, '원천 행이 0 이면 아래 0 은 공허하다');
  assert.equal(by['니들'].원천대기, 0, '★(b) 뒤 — 원천을 가져왔으니 대기 0');
  /* ★2026-08-22 — `미반영` 이 **0 → 1**(RC13 신규 UI 가 컴프에만 있고 제품엔 없다).
   *   ⚠️ **이 1 은 결함이 아니라 「구현 회차가 필요하다」는 표시**다. 0 으로 덮으면 그 일이 사라진다. */
  assert.equal(by['니들'].미반영, 1, '★RC13 신규 UI 미구현 — 덮지 말고 수로 든다');
  /* 컴프 커버리지 — ★2026-08-21 두 번 움직였다: 재임포트로 **0 → 4**, 판정(지시 0068 §1)으로 **4 → 0**.
   *   ★게이트가 조용해진 것은 **덮어서가 아니라 판정이 와서**다. 그 왕복이 이 축의 값이다.
   *   ⚠️ **0 이 「위험 없음」은 아니다** — 같은 회차에 **코드 충돌 2건**이 새로 열렸고
   *   이 축은 **컴프 행만** 센다(`conflictCounts(rows)`). 관측 범위를 여기 적어 둔다. */
  /* ★2026-08-21 3차(지시 0072 조건 3) — **선정 축을 교체해서** `notLowestPick` 두 건이 찼다.
   *   ⚠️ **닫는 것은 감독**(조건 4ⓐ 「찼으면 적어라」)이라 **0 으로 덮지 않는다.**
   *   ★그리고 이 축은 **컴프 행만** 세는 게 아니었다 — `closeWhenAudit` 기본 인자가 `CODE_CONFLICTS` 를
   *   합쳐 보므로 **코드 충돌의 충족도 여기 잡힌다**(축 이름이 「컴프 커버리지」라 오독하기 쉬운 자리). */
  /* ★2026-08-22(지시 0074 §1ⓐ) — **판정이 와서 선정 축 2건을 닫았다** ⇒ 충족 **2 → 0**.
   *   ★조용해진 것은 덮어서가 아니라 판정이 와서다(0064·0068·0072 에 이어 **네 번째** 왕복). */
  /* ★★2026-08-26(지시 0096 조건 2) — **0 → 1.** 판정이 와서가 아니라 **니들을 고쳐서**다:
   *   `engine/board.js` 소멸 조건이 `canShowAggregateCard`(= `tools/` 이름)를 겨눴는데
   *   `engine/` 은 불변 #1 로 `tools/` 를 못 수입한다 → **원리적으로 영원히 미충족**이었다.
   *   실제 배선은 `0082`(2026-08-24)에 끝나 있었다. ⇒ 이 1 은 **새로 생긴 일이 아니라
   *   두 회차 동안 안 보이던 사실**이고, `pendingClose` 로 사유·회차가 달려 있다(닫는 것은 감독). */
  /* ★2026-08-26(지시 `0098` §2ⓐ) — **1 → 0.** 감독이 닫았다.
   *   ★조용해진 것은 **덮어서가 아니라 판정이 와서**다(다섯 번째 왕복 · 이번엔 두 회차 걸렸다:
   *   `0096` 이 니들을 고쳐 충족을 드러내고 `0098` 이 닫았다). */
  assert.equal(by['컴프 커버리지'].소멸충족, 0);
  assert.equal(by['컴프 커버리지'].아트보드, 74); // ★2026-08-26 RC16 — `5a-2` 도착(73 → 74 · 앞서 71 → 73)
  /* ★2026-11-13(웨이브 G 고침) — 이력 **44 → 54**(+10 · 아트보드 74 불변). ★이 수는 **RV4 가 늘린 것이 아니다**:
   *   RV4(`9aea98e`)는 열림 13 → 2 · 닫힘 41 → 52 로 **칸만 옮겼고 합은 54 → 54**(이력은 안 줄어든다 — 그대로 지켜졌다).
   *   +10 은 그 앞 두 회차의 **신설**이다 — 독립 재계산(`ART_REVIEW` 의 `conflicts` 를 아트보드별로 직접 합산 ·
   *   `matrix()`·`conflictCounts` 를 안 거친다 · 커밋마다 워크트리):
   *     `7d94019` 44(열림 4) → `c350ce6`(RV · 0411) **51**(+7: 14b·14c·14e·14f·14d·14h·13i 각 +1 · 열림 11) →
   *     `c8ab293`(RV3 · 0415) **54**(+3: 14c·14f·14g 각 +1 · 열림 13) → `9aea98e`(RV4) **54**(열림 2 · 닫힘 52).
   *   ⇒ 아트보드별 합 = 13d4+13f4+13g4+13a3+13b5+13c5+13e6+14a2+14b4+14c4+14e2+14f4+14g4+14d1+14h1+13i1 = 54.
   *   ⚠️ 이 시험은 **RV 커밋(0411) 이후 계속 빨강**이었다(44 를 박은 채 51 · 54 가 됐다) — 이번 웨이브가 깬 게 아니라
   *   선행 회차가 안 따라온 것이다. 「이력은 안 줄어든다」 불변은 **전후 합 비교**(RV4: 54 → 54)로 지켜졌다. */
  assert.equal(by['컴프 커버리지'].충돌이력, 54, '★이력은 안 줄어든다 — 닫혀도 칸만 옮긴다(RV4: 54 → 54 · 열림 13→2) · 44 → 54 는 RV(+7)·RV3(+3) 신설');
  // ★2026-08-21 2차(지시 0070 §1) — `14g③` 을 닫아 컴프 열림 **5 → 4**. 코드 충돌 5는 이 수에 **안 들어간다**.
  /* ★2026-11-13 — 열림 4 → **13 → 2**(RV 11 · RV2 가 13g⑥ 하나 닫아 10 · RV3 13 · RV4 가 11 을 닫아 2). 지금 열린 둘 = `13c` 1 + `14h` `소스-어휘-갈림`
   *   (독립 재계산이 이름으로 찍은 것 · 닫힘 52 = 54 − 2). */
  assert.equal(by['컴프 커버리지'].열림, 2, '컴프 열림 — 코드 충돌은 이 수에 안 들어간다 · 13c · 14h 둘');
});

/* ══════════════════════════════════════════════════════════════════════════
 * ★★★**꼬리표가 수를 따라 나간다** — 잠금 (2026-08-31 · 지시 `0134` 조건 1ⓒ).
 *
 * `0133` 이 반증했다 — **병은 표에 있지 않았다.** 이 표는 「아닌 것」을 **이미** 들고 있었고
 * 그런데도 `0095`·`0097`·`0098` 이 같은 오인용을 했다.
 * > ★★**등재는 찾아가야 하고, 인용은 쓸 때 일어난다.** ⇒ 꼬리표를 **출력에 붙인다.**
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**:
 *   · **본다** — `axisTag` 가 등재에서 **파생**되나(사본 0) · 등재 밖 도구를 물으면 **터지나** ·
 *     `surfaces` 가 **실재 파일**을 가리키나 · `qa-gate` 가 그 꼬리표를 **실제로 붙이나**(소스 모양).
 *   · ⛔**안 본다** — 게이트를 **실행해서** 출력 문자열을 확인하지는 않는다(느리다).
 *     ⇒ 「꼬리표가 화면에 떴다」의 근거는 이 초록이 아니라 **게이트 로그**다:
 *        `_workspace/gate-log/gate-2026-08-31T15-45-08-016Z.txt` · **15:45:08Z** · 커밋 `1dcd698` · 🏷️ **5**.
 *        ⚠️★첫 판은 `_workspace/0134/qa.txt`(**15:05** · 🏷️ **3**)를 들었다 — **주장은 참인데 근거가 낡았다.**
 *        ★**인용한 산출에는 시각을**(규율 ㉑ · 지시 `0136` 조건 4) — 그 로그 머리가 시각·커밋을 들고 있다.
 * ══════════════════════════════════════════════════════════════════════════ */

test('AT1 ★모르면 터진다 — 등재 밖 도구를 물으면 예외', () => {
  assert.throws(() => axisTag('tools/no-such-tool.mjs'), /등재에 없는 도구/,
    '등재 밖인데 조용히 빈 꼬리표를 내면 **꼬리표가 없는 줄**이 초록으로 지나간다');
});

test('AT2 ★꼬리표는 등재에서 **파생**된다(손으로 적은 사본 0)', () => {
  for (const m of MEASURE_LABELS) {
    const tag = axisTag(m.tool);
    /* ★**강조는 표시이지 내용이 아니다** — 꼬리표는 겉 강조를 한 겹으로 만들려고 안쪽 `**` 를 걷는다
       (중첩 강조는 `output hygiene` 이 **빈 강조**로 잡는다 · 이번에 걸렸다).
       ⇒ 비교도 **글자로** 한다(구현을 베끼지 않고 「강조를 뺀 물음이 들어 있다」로 다시 적는다). */
    const plain = (s) => String(s).replace(/\*\*/g, '');
    assert.ok(plain(tag).includes(plain(m.question)), `${m.tool}: 꼬리표에 물음이 안 들어갔다`);
    assert.ok(tag.includes(m.notFor), `${m.tool}: 꼬리표에 **아닌 것**이 안 들어갔다`);
    if (m.misreadCount > 0) {
      assert.ok(tag.includes(String(m.misreadCount)),
        `${m.tool}: 오인용 ${m.misreadCount}회가 꼬리표에 안 실렸다 — ★그 수가 이 표의 값이다`);
    }
  }
});

test('AT3 ★`surfaces` 는 **실재 파일**을 가리킨다(수를 찍는 자리)', () => {
  for (const m of MEASURE_LABELS) {
    if (!Array.isArray(m.surfaces)) continue;
    assert.ok(m.surfaces.length > 0, `${m.tool}: surfaces 가 빈 배열이다 — 없으면 필드를 지워라`);
    for (const s of m.surfaces) {
      assert.ok(existsSync(join(ROOT, s)), `${m.tool}: surfaces 의 ${s} 가 없다`);
      assert.equal(axisByTool(s), m, `${s} 를 물으면 이 축이 나와야 한다`);
    }
  }
});

test('AT4 ★★게이트가 꼬리표를 **실제로 붙인다**(빠지면 운다)', () => {
  const gate = readFileSync(join(ROOT, '.claude/skills/lumi-qa/qa-gate.mjs'), 'utf8');
  assert.match(gate, /import \{ axisTag \}/, '게이트가 꼬리표 함수를 안 들여온다');
  /* 오인용이 난 축은 **반드시** 붙어야 한다 — 그 자리가 이 규율이 생긴 이유다. */
  const mustTag = MEASURE_LABELS
    .filter((m) => m.misreadCount > 0 && Array.isArray(m.surfaces))
    .flatMap((m) => m.surfaces);
  assert.ok(mustTag.length > 0, '오인용 난 축에 surfaces 가 없다 — 꼬리표를 붙일 자리를 모른다');
  for (const s of mustTag) {
    assert.ok(gate.includes(`axisTag("${s}")`),
      `★오인용이 난 축의 수를 찍는 ${s} 에 꼬리표가 안 붙었다 — 그 수가 또 혼자 인용된다`);
  }
  /* ★★**하한을 손으로 적지 않는다**(2026-09-01 · 지시 `0136` 조건 3ⓐ).
   *   첫 판은 `calls >= 3` 이었는데 실측은 **5** 였다 — ★**둘을 지워도 초록**이라 「줄면 운다」가
   *   **2까지 거짓**이었다. ★**손으로 적은 수는 실물이 자라면 즉시 낡는다**(`0107` 「공허해지는 단언」의
   *   거울상 — 그건 너무 빡빡해 죽고 이건 너무 느슨해 안 운다).
   *   ⇒ 하한을 **등재에서 파생**한다: 「꼬리표를 붙일 수 있는 자리」 = 등재된 `surfaces` 전부 중
   *     **게이트가 실제로 아는 것**. 그 수만큼은 붙어 있어야 한다. */
  const allSurfaces = MEASURE_LABELS.flatMap((m) => (Array.isArray(m.surfaces) ? m.surfaces : []));
  const wired = allSurfaces.filter((s) => gate.includes(`axisTag("${s}")`));
  assert.equal(wired.length, allSurfaces.length,
    `등재된 surfaces ${allSurfaces.length}곳 중 ${wired.length}곳만 꼬리표가 붙었다 — `
    + `안 붙은 곳: ${allSurfaces.filter((s) => !wired.includes(s)).join(' · ')}`);
  /* ★★**반대 방향도 본다**(2026-09-01 · 지시 `0138` 조건 3ⓐ).
   *   위는 **등재 → 게이트** 한 방향이다. 그래서 **등재에 없는 자리**(`comp-block-coverage` — 등재의
   *   `tool` 이지 `surfaces` 가 아니다)를 지워도 **초록**이었다(감독 실측).
   *   ⇒ ★**게이트 → 등재**를 더한다: 게이트가 부르는 **모든** 경로가 등재에 있어야 하고,
   *     **그 자리 수가 줄면 운다.** 하한도 손으로 안 적는다 — **지금 실측을 등재가 아니라
   *     게이트에서 다시 읽어** 비교한다(둘 다 파생이라 어느 쪽이 줄어도 걸린다).
   *   ★**「두 방향」의 셋째다**(컴프 표 · `check inventory` · 여기). */
  const calls = [...gate.matchAll(/axisTag\("([^"]+)"\)/g)].map((m) => m[1]);
  for (const c of calls) {
    assert.ok(axisByTool(c), `게이트가 \`${c}\` 에 꼬리표를 붙이는데 **등재에 없다** — `
      + '`MEASURE_LABELS` 에 올리거나(그 수가 무엇인지 적고) 호출을 지워라');
  }
  /* ★**하한을 또 손으로 적지 않는다.** 첫 판에 `>= allSurfaces.length + 1` 이라 썼다가 지웠다 —
     그 `+1` 이 바로 이 회차가 고치는 그 상수다(고치면서 같은 병을 다시 만들 뻔했다).
     ⇒ **축마다** 본다: 게이트가 그 축의 자(또는 그 축이 수를 찍는 자리)를 **쓰고 있으면**,
       그 축에 꼬리표가 **최소 한 자리** 붙어 있어야 한다. 지우면 그 축이 운다. */
  for (const m of MEASURE_LABELS) {
    const cand = [m.tool, ...(m.surfaces || [])].filter((c) => c && c.startsWith('tools/'));
    const usedByGate = cand.filter((c) => gate.includes(c));
    if (!usedByGate.length) continue;                       // 게이트가 안 쓰는 축 — 붙일 자리가 없다
    const tagged = usedByGate.filter((c) => gate.includes(`axisTag("${c}")`));
    assert.ok(tagged.length > 0,
      `축 「${String(m.question).replace(/\*\*/g, '')}」의 자를 게이트가 쓰는데(${usedByGate.join(' · ')}) `
      + '꼬리표가 **한 자리도** 없다 — 그 수가 또 혼자 인용된다');
  }
});
