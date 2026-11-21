/**
 * `round-walk` 잠금 (2026-08-26 · 지시 `0098` 조건 1ⓔ).
 *
 * ★★**「안이어짐 0」은 자가 물 수 있을 때만 뜻이 있다.**
 *   이 회차에 하네스 셀렉터가 **네 번** 틀렸고 그때마다 「안이어짐」이 떴다 — 즉 자는 물었다.
 *   그런데 지금은 0 이다. **0 이 「잣대가 없어서」인지 「정말 이어져서」인지**를 가르려면
 *   **한 걸음을 끊어 보고 거기서 멈추는지** 봐야 한다(조건 1ⓔ 뮤테이션).
 *
 * ⚠️ **무거운 검사다**(브라우저 4판). 그래서 뮤테이션은 **한 판**만 돌린다 —
 *   ★그 사실을 적어 둔다. 안 적으면 「전 판을 뮤테이션했다」로 읽힌다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { STEPS, STOP_KINDS, ROUNDS, REPLACED_ROUNDS, walkOne, roundLevel, NOT_WALKED,
  POLL_WAIT_MS, GUEST_FOLLOW_MS, queueOpenVerdict, QUEUE_ITEM_FLOOR, BOARD_ON, QUEUE_CLICKS, NEEDS_SERVER_FIELD, roundHeadline,
  reportSeeTimings, seeFirst, SEE_KINDS, SEE_CEIL_MS, BOOT_CEIL_MS, SEE_TIMINGS } from './round-walk.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
// Playwright 브라우저가 없으면 이 파일 전체를 건너뛴다 — ★건너뛴 사실은 러너가 찍는다.
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }
if (!existsSync(join(ROOT, 'public', 'join.html'))) SKIP = 'public/join.html 부재';

test('RW1 걸음·갈래 어휘 — 한 곳에서 판다', () => {
  assert.deepEqual([...STEPS], ['진입', '합류', '대기', '개시', '판', '카드', '결과·보관']);
  assert.deepEqual([...STOP_KINDS], ['화면없음', '안이어짐', '환경', '역할밖']);
  /* ★2026-11-02(판정 `0393 §2-5` · `0394 §3-3` RW) — 옛 2인 소프트잠금 판 넷은 **갈음**됐다(REPLACED_ROUNDS · RW9).
   *   5인 판 다섯 + 두 사람 방 판 다섯 = 열. ★교차가 없으면 **반쪽으로 완주를 세게 된다**(`0099` 가 그랬다). */
  assert.equal(ROUNDS.length, 10);
  const key = ROUNDS.filter((r) => r.role === 'guest' && r.mode !== 'room').map((r) => `${r.people}-${r.mode}`).sort();
  assert.deepEqual(key, ['5-code', '5-pass'], '5인 게스트 두 조합은 그대로 덮는다');
  assert.ok(ROUNDS.some((r) => r.role === 'host' && r.people === 5), '5인 호스트를 걸어야 한다');
  assert.ok(ROUNDS.filter((r) => r.role === 'cross').length >= 2, '교차가 둘 미만이면 판 기준이 공허하다');
});

test('RW3 ★★판 기준은 **교차만** 센다 — 반쪽을 판으로 세지 않는다', () => {
  const rows = [
    { id: 'g', role: 'guest', stopAt: null },
    { id: 'h', role: 'host', stopAt: null },
    { id: 'c1', role: 'cross', stopAt: null, guestOpenedSelf: true },
    { id: 'c2', role: 'cross', stopAt: '개시', stopKind: '안이어짐' },
  ];
  const rl = roundLevel(rows);
  assert.equal(rl.total, 2, '★게스트·호스트 반쪽이 분모에 들어가면 판 기준이 아니다');
  assert.equal(rl.full, 1);
  // ★완주 안에서 「자동 추종」과 「직접 열어야 함」을 가른다 — 숨기면 「저절로 흘러간다」로 읽힌다.
  assert.equal(rl.bySelf, 1);
  assert.equal(rl.auto, 0);
});

test('RW6 ★★자동 추종 갈래는 완주 수와 **같은 줄**에 있어야 한다(지시 0102 조건 1ⓖ)', () => {
  /* ★**하네스가 대신 눌러 준 것은 완주가 아니다.** `0101` 은 갈래를 다음 줄에 뒀고
   *   그러면 「3/3」만 잘라 인용할 수 있다. ⇒ 도구가 **한 줄로 묶는지** 소스로 확인한다. */
  const head = roundHeadline({ full: 3, total: 3, auto: 0, bySelf: 2, roleEnd: 1 });
  assert.equal(head.includes('\n'), false, '★머리글이 여러 줄이면 앞줄만 잘라 인용된다');
  assert.match(head, /완주 3 \/ 3/);
  assert.match(head, /자동 추종 \*\*0\*\*/, '★완주 수와 자동 추종이 같은 줄에 있어야 한다');
  assert.match(head, /직접 열어야 함 \*\*2\*\*/);
  // ★뮤테이션 — 갈래를 빼면(0 이 아니라 **없으면**) 이 잠금이 운다.
  assert.throws(() => {
    const bad = `★★판 기준 완주 3 / 3`;
    assert.match(bad, /자동 추종/);
  });
});

test('RW7 ★★못 넘은 자리를 **필드 이름과 사유로** 든다(지시 0102 조건 1ⓒ)', () => {
  const n = NEEDS_SERVER_FIELD;
  assert.match(n.field, /^rooms\./, '어느 테이블의 무슨 칸인지가 이름에 있어야 한다');
  assert.ok(n.why && n.why.length > 20, '한 줄 사유가 없다');
  assert.ok(n.evidence && /_workspace/.test(n.evidence), '★실측 근거 경로가 없으면 「해 봤다」가 아니라 「그럴 것 같다」다');
  assert.match(n.blockedBy, /금지/, '무엇이 막았는지가 없다');
  // ★「필요하다」와 「해 봤다」를 가른다 — 비용까지 적혀야 감독이 열지 말지 정한다.
  assert.ok(n.cost && n.cost.length > 10, '비용이 없으면 여는 판정을 할 수 없다');
});

test('RW4 ★안 걸은 것을 이름으로 든다 — 빈 목록이면 「전부 걸었다」가 된다', () => {
  assert.ok(NOT_WALKED.length >= 5, `안 걸은 것 ${NOT_WALKED.length}`);
  for (const n of NOT_WALKED) assert.ok(n.length > 10, `너무 짧다: ${n}`);
  // ★대기 상수는 **인용 가능해야** 한다 — 이 값이 「따라온다」의 뜻을 정한다.
  assert.equal(typeof POLL_WAIT_MS, 'number');
  assert.equal(typeof GUEST_FOLLOW_MS, 'number');
  assert.ok(GUEST_FOLLOW_MS >= 3 * POLL_WAIT_MS, '게스트 추종 대기가 폴링 몇 번보다 짧으면 못 기다린 것이다');
});

/* ★★`0319 §5`(B) — **판별 자체의 잠금**(브라우저 없음 · 가짜 로케이터).
 *   옛 자는 예산이 끝나면 「없다」였다 → 이 시험의 「늦음」 칸이 **안보임** 으로 가서 운다(뮤테이션 대조).
 *   ★가짜는 `waitFor({timeout})` · `or` · `first` 만 흉내낸다 — 가상 시각 `at` 에 보이거나(null = 끝내 안 보인다).
 *   ⚠️★**진짜 시계를 안 쓴다**(2026-09-29 · 첫 판 실측): 첫 판은 `setTimeout` 으로 60ms 예산을 흉내냈고
 *     극부하(바쁜 워커 8 × 시험 4)에서 4판 중 2판이 울었다(타이머가 늦게 깨 「늦음」이 「보임」이 됨 ·
 *     `_workspace/0319/rw/rw-load-new-{2,4}.txt`) — ★**부하에서만 우는 자를 내가 하나 더 만들었다.**
 *     ⇒ 한 경우의 가짜들이 **가상 시계 하나**를 나눠 쓴다: 기다림은 `timeout` 만큼 시계를 밀고, 보이면 그 시각에 선다.
 *     받은 `timeout` 은 `seen` 에 남긴다(「상한까지 기다렸나」를 진짜 ms 대신 **넘긴 값**으로 본다). */
function fakeClock() { return { t: 0, seen: [] }; }
function fakeLoc(clk, appearAt) { return fakeFrom(clk, appearAt == null ? Infinity : appearAt); }
function fakeFrom(clk, at) {
  const loc = {
    at,
    async waitFor({ timeout }) {
      assert.ok(timeout > 0, `★timeout 0 은 Playwright 에서 무한 대기다 — 넘기면 안 된다(${timeout})`);
      clk.seen.push(timeout);
      if (at <= clk.t + timeout) { clk.t = Math.max(clk.t, at); return; }
      clk.t += timeout;
      throw new Error('timeout');
    },
    or: (other) => fakeFrom(clk, Math.min(at, other.at)),
    first: () => loc,
  };
  return loc;
}

test('RW8 ★★판별 — 늦게 보인 것은 멈춤이 아니다 · 끝내 없는 것만 멈춤이다(0319 §5 B)', async () => {
  assert.deepEqual([...SEE_KINDS], ['보임', '늦음', '안보임']);
  assert.equal(SEE_CEIL_MS, BOOT_CEIL_MS, '★상한은 새 수가 아니다 — 부팅 상한 그대로');
  const before = SEE_TIMINGS.length;
  /* ⚠️★기록은 **finally 에서** 되돌린다 — 첫 판은 단언이 던지면 가짜 기록(b·c·e)이 배열에 남아
   *   뒤 시험(RW2)의 「판별」 줄을 오염시켰다(`rw-load-new-{2,4}.txt` 의 `[RW2] … 안보임 1` 이 그것). */
  try {
    let k = fakeClock();
    const a = await seeFirst([{ loc: fakeLoc(k, 10), label: 'a', budget: 120 }], 400);
    assert.equal(a.kind, '보임');
    assert.equal(a.ok, true);
    k = fakeClock();
    const b = await seeFirst([{ loc: fakeLoc(k, 200), label: 'b', budget: 60 }], 400);
    assert.equal(b.kind, '늦음', `★예산 60 을 넘겨 200 에 보였다 — 늦음이어야 한다(옛 자는 여기서 멈췄다) · 실제 ${b.kind}`);
    assert.equal(b.ok, false, '늦음은 예산 축에서는 실패다(ok=false)');
    assert.equal(k.t, 200, `늦음은 보인 시각에 선다(상한까지 안 기다린다): 가상 ${k.t}`);
    k = fakeClock();
    const c = await seeFirst([{ loc: fakeLoc(k, null), label: 'c', budget: 60 }]);   // 상한 = SEE_CEIL_MS
    assert.equal(c.kind, '안보임');
    assert.equal(k.seen.length, 2, `예산 한 번 + 상한까지 한 번: ${k.seen}`);
    /* 둘째 timeout = 상한 − 진짜 경과(가짜라 거의 0) — 부하 여유 5초를 두고 본다(진짜 시계에 안 기댄다). */
    assert.ok(k.seen[1] > SEE_CEIL_MS - 5000 && k.seen[1] <= SEE_CEIL_MS,
      `★안보임은 상한까지 이어 기다린 뒤다(넘긴 timeout ${k.seen[1]} · 상한 ${SEE_CEIL_MS})`);
    // 둘 중 하나(옛 `a || b`) — 둘째가 예산 안이면 보임 · 예산은 차례로 쓴다
    k = fakeClock();
    const d = await seeFirst([{ loc: fakeLoc(k, null), label: 'd1', budget: 50 },
      { loc: fakeLoc(k, 70), label: 'd2', budget: 60 }], 400);
    assert.equal(d.kind, '보임');
    assert.equal(d.text, 'd2');
    assert.equal(d.budget, 110, '★둘째의 예산은 앞 예산을 더한 누적이다(옛 차례 그대로)');
    // 둘 다 예산을 넘기고 둘째가 늦게 — 늦음(어느 하나라도 · 없는 쪽에서 상한을 다 쓰지 않는다)
    k = fakeClock();
    const e = await seeFirst([{ loc: fakeLoc(k, null), label: 'e1', budget: 40 },
      { loc: fakeLoc(k, 180), label: 'e2', budget: 40 }], 400);
    assert.equal(e.kind, '늦음');
    assert.equal(k.t, 180, `없는 쪽에서 상한을 다 쓰면 안 된다: 가상 ${k.t}`);
    assert.equal(SEE_TIMINGS.length - before, 5, '한 번 부를 때 기록 한 줄');
    SEE_TIMINGS.length = before;
    await assert.rejects(() => seeFirst([{ loc: fakeLoc(fakeClock(), 0), label: 'z', budget: 0 }], 400), /양수/,
      '★예산 0 = 무한 대기 — 모르면 터진다');
    await assert.rejects(() => seeFirst([], 400), /후보/);
    // 찍는 줄 — 늦음과 안보임이 따로 선다
    SEE_TIMINGS.push({ text: 'L', ms: 3000, ok: false, kind: '늦음', budget: 2500 },
      { text: 'M', ms: 20001, ok: false, kind: '안보임', budget: 2500 });
    const lines = reportSeeTimings(() => {});
    // `from` — 뒤 시험이 앞 시험의 기록을 안 섞는다
    const tail = reportSeeTimings(() => {}, before + 1);
    assert.ok(tail.some((l) => l.includes('안 보임 1 —')) && !tail.some((l) => l.includes('늦음 1 —')),
      '★from 이 기록을 안 자른다 — 앞 시험의 늦음이 섞였다');
    assert.ok(lines.some((l) => l.includes('늦음 1 —')), '늦음 줄이 없다');
    assert.ok(lines.some((l) => l.includes('안 보임 1 —')), '안 보임 줄이 없다');
    assert.ok(lines.some((l) => l.includes('· 늦음 1 · 안보임 1 /')), '판별 합 줄이 없다');
  } finally {
    SEE_TIMINGS.length = before;
  }
});

test('RW2 ★★뮤테이션 — 한 걸음을 끊으면 그 판이 거기서 멈춘다', { skip: SKIP, timeout: 240000 }, async () => {
  /* 「개시」 컨트롤을 못 찾게 만든다(셀렉터를 있지도 않은 훅으로 바꾼다).
   *   ★기대 — `5인-코드` 가 **개시에서 · 안이어짐**으로 멈춘다.
   *   안 멈추면 이 하네스는 **개시를 실제로 확인하고 있지 않은 것**이다. */
  const ok = await walkOne({ people: 5, mode: 'code', id: 'mut-정상' });
  /* ★★대기 시간을 **단언 앞에서** 찍는다(2026-09-05 · 지시 `0180` 조건 5).
   *   ⚠️`0170` 에 넣은 계측이 **CLI 보고 블록 안에만** 있어서, RW2 가 빨개진 판에서는
   *   그 값이 **안 남았다**(`0179 §C-98`). 단언이 던지면 뒤 줄은 안 돌므로 **앞에** 둔다.
   *   ⛔타임아웃·재시도 값은 무접촉 — 출력만 옮겼다. */
  reportSeeTimings((l) => console.log(`[RW2] ${l}`));
  assert.equal(ok.stopAt, null, `대조군이 이미 멈춘다: ${ok.stopAt} · ${ok.stopWhy}`);
  assert.equal(ok.done.length, STEPS.length);

  /* ★`0319 §5`(B) — 늦음은 멈춤이 아니라 **예산 축**이다: 세어 찍고 판정은 안 한다(WARN · 문턱 무접촉). */
  console.log(`[RW2·예산] 대조군 늦음 ${SEE_TIMINGS.filter((s) => s.kind === '늦음').length}`
    + ' — ★멈춤 아님 · 예산 축(WARN · 문턱 무접촉)');
  const cutFrom = SEE_TIMINGS.length;
  const cut = await walkOne({ people: 5, mode: 'code', id: 'mut-끊음' },
    { openBoardSelector: '[data-act="no-such-hook"]' });
  /* ★★**끊은 판의 대기도 찍는다**(`0255 §5`) — 옛 판은 **대조군 것만** 찍어서, 정작 빨개진 자리(끊은 판)의
   *   대기가 **하나도 안 남았다**. 그래서 「예산이 모자랐나 · 자리가 막혔나」를 못 갈랐다(포트 재사용이 원인이었다). */
  reportSeeTimings((l) => console.log(`[RW2·끊음] ${l}`));
  assert.equal(cut.stopAt, '개시',
    `끊었는데 ${cut.stopAt} 에서 멈췄다 — 갈래 ${cut.stopKind} · 사유 ${cut.stopWhy || '(없음)'} · 화면 ${String(cut.at || '').slice(0, 60)}`);
  assert.equal(cut.stopKind, '안이어짐');
  assert.deepEqual(cut.done, ['진입', '합류', '대기']);
  /* ★`0319 §5`(B) — 끊은 판은 **안보임** 으로 멈춰야 한다(늦음이면 끊은 곳이 아니라 느린 곳이다). */
  const cutSee = SEE_TIMINGS.slice(cutFrom).filter((s) => s.text === '[data-act="no-such-hook"]');
  assert.equal(cutSee.length, 1, `끊은 셀렉터 기다림 ${cutSee.length}`);
  assert.equal(cutSee[0].kind, '안보임', `끊은 자리 판별 ${cutSee[0].kind}`);
  assert.ok(cutSee[0].ms >= SEE_CEIL_MS - 50, `상한까지 기다리지 않았다: ${cutSee[0].ms}`);
  // ★멈춘 자리에서 화면을 남긴다 — 셀렉터 실수와 제품 결함을 가르는 유일한 재료다.
  assert.ok(cut.at && cut.at.length > 10, '멈춘 자리의 화면이 안 찍혔다');
});

test('RW5 ★★뮤테이션 — **호스트 쪽** 한 걸음을 끊으면 교차 판이 거기서 멈춘다',
  { skip: SKIP, timeout: 300000 }, async () => {
    /* 지시 `0100` 조건 1ⓔ. ★교차 판은 두 관점을 잇는데, **호스트 쪽이 끊기면 게스트도 못 간다.**
     *   그 전파가 실제로 일어나는지 본다 — 안 일어나면 교차 판은 **두 반쪽을 나란히 둔 것**뿐이다. */
    const from = SEE_TIMINGS.length;
    const ok = await walkOne({ people: 5, mode: 'code', role: 'cross', id: 'mut-교차-정상' });
    /* ★`0319 §5`(B) — RW5 도 대기를 **단언 앞에서** 찍는다(옛 판은 RW5 가 빨개져도 대기가 안 남았다 ·
     *   `0317` qa r1 RW5 「진입」 멈춤이 늦음인지 안보임인지 원자료로 못 가른 까닭). */
    reportSeeTimings((l) => console.log(`[RW5] ${l}`), from);
    console.log(`[RW5·예산] 대조군 늦음 ${SEE_TIMINGS.slice(from).filter((s) => s.kind === '늦음').length}`
      + ' — ★멈춤 아님 · 예산 축(WARN · 문턱 무접촉)');
    assert.equal(ok.stopAt, null, `대조군이 이미 멈춘다: ${ok.stopAt} · ${ok.stopWhy}`);

    const cutFrom = SEE_TIMINGS.length;
    const cut = await walkOne({ people: 5, mode: 'code', role: 'cross', id: 'mut-교차-끊음' },
      { openBoardSelector: '[data-act="no-such-hook"]' });
    reportSeeTimings((l) => console.log(`[RW5·끊음] ${l}`), cutFrom);
    assert.equal(cut.stopAt, '개시', `끊었는데 ${cut.stopAt} 에서 멈췄다 — 사유 ${cut.stopWhy || '(없음)'}`);
    assert.equal(cut.stopKind, '안이어짐');
    assert.deepEqual(cut.done, ['진입', '합류', '대기'], '호스트가 못 열면 그 뒤 걸음은 안 걸린다');
    const cutSee = SEE_TIMINGS.slice(cutFrom).filter((s) => s.text === '[data-act="no-such-hook"]');
    assert.equal(cutSee.length, 1, `끊은 셀렉터 기다림 ${cutSee.length}`);
    assert.equal(cutSee[0].kind, '안보임', `끊은 자리 판별 ${cutSee[0].kind}`);
  });

test('RW9 ★★판 표 잠금 — 두 사람 방 새 판 다섯 · 옛 2인 소프트잠금 판은 표에 없고 갈음 이력에만 있다(MU-RW3)', () => {
  const room = ROUNDS.filter((r) => r.mode === 'room').map((r) => r.id);
  assert.deepEqual(room, ['두사람·호스트', '두사람·손님', '★두사람·교차', '두사람·재입장', '두사람·상대보기왕복'],
    '★새 판 id 가 하나라도 빠지면(MU-RW3) 이 잠금이 운다');
  assert.ok(ROUNDS.filter((r) => r.mode === 'room').every((r) => r.people === 2), '두 사람 방 판은 2인이다');
  /* 옛 「2인 0/7」 — 표에 옛 2인 id(소프트잠금)가 남으면 길이 없는 판이 0/7 로 다시 뜬다. */
  assert.deepEqual(ROUNDS.filter((r) => r.people === 2 && r.mode !== 'room').map((r) => r.id), [],
    '★옛 2인 소프트잠금 판이 표에 남았다 — 「2인 0/7」이 다시 뜬다');
  assert.equal(REPLACED_ROUNDS.length, 4, '갈음 이력 넷(지우지 않는다)');
  for (const x of REPLACED_ROUNDS) {
    assert.match(x.note, /갈음됨 · K-022 Q1 ③/, `이력 한 줄이 없다: ${x.id}`);
    assert.ok(room.includes(x.by), `갈음하는 판이 표에 없다: ${x.by}`);
  }
  /* 교차는 판 기준에 센다(5인 둘 + 두 사람 하나) — 재입장·왕복은 교차가 아니다(반쪽을 판으로 세지 않는다). */
  assert.equal(ROUNDS.filter((r) => r.role === 'cross').length, 3);
});

test('RW10 ★★뮤테이션 — 두 사람 방: 대조군 완주 · 옛 「혼자 시작하기」 길이면 진입·화면없음(MU-RW1) · 서버가 손님 합류를 안 받으면 해금 이름으로 멈춘다(MU-RW2)',
  { skip: SKIP, timeout: 300000 }, async () => {
    const cross = ROUNDS.find((r) => r.id === '★두사람·교차');
    const ok = await walkOne(cross);
    assert.equal(ok.stopAt, null, `대조군이 이미 멈춘다: ${ok.stopAt} · ${ok.stopWhy} · ${String(ok.at || '').slice(0, 80)}`);
    assert.equal(ok.done.length, STEPS.length);
    assert.equal(ok.guestDone.length, STEPS.length, '★교차는 손님도 제 끝(7걸음)에 닿아야 한다');
    assert.ok(ok.hostUnlockMs != null, '해금 시간이 안 남았다');

    const mu1 = await walkOne({ ...cross, id: 'mut-진입' }, { roomLinkSelector: 'text=혼자 시작하기' });
    assert.equal(mu1.stopAt, '진입', `MU-RW1: ${mu1.stopAt} · ${mu1.stopWhy}`);
    assert.equal(mu1.stopKind, '화면없음');

    const mu2 = await walkOne({ ...cross, id: 'mut-해금' }, { refuseJoin: true });
    assert.equal(mu2.stopAt, '개시', `MU-RW2: ${mu2.stopAt} · ${mu2.stopWhy}`);
    assert.equal(mu2.stopKind, '안이어짐');
    assert.match(mu2.stopWhy, /해금/, '★멈춤 이름이 「해금」이어야 한다');
    assert.deepEqual(mu2.done, ['진입', '합류', '대기']);
  });

test('RW11 ★★켠 길 단언 — 켜짐 모드 5인 판은 큐 누름 0 이거나 항목 수보다 적으면 터진다(--board-on 이 큐 없이 조용히 통과하던 구멍)', () => {
  /* 정의대로: 켜짐 ∧ 소프트잠금 아님 ∧ 5인 이상 ∧ 누름 0 ⇒ 이유 문자열. 그 밖은 null(누름 = 항목 수면 null · 일부만 누르면 이유 문자열). */
  const base = { boardOn: true, soft: false, people: 5 };
  assert.match(queueOpenVerdict({ ...base, clicks: 0, items: 10 }), /누름이 0/, '★누름 0 이면 이유가 나와야 한다');
  /* ★G4(qa3 정정): 기대 누름 수 = 같은 큐의 항목 수 전부(인원 n(n-1)/2 아님 · 5인 친한친구 꺼짐 10 · 켬/집계 카드 11~12). 일부만 열린 판은 FAIL — 이전 `clicks>=1` 은 on2_2 누름 3 을 초록으로 통과시켰다. */
  assert.equal(QUEUE_ITEM_FLOOR, 10);
  for (const bad of [1, 3, 9]) assert.match(queueOpenVerdict({ ...base, clicks: bad, items: 10 }), /항목 10 전부/, `10항목 판에 누름 ${bad} 는 FAIL`);
  for (const bad of [1, 10]) assert.match(queueOpenVerdict({ ...base, clicks: bad, items: 11 }), /항목 11 전부/, `11항목 판에 누름 ${bad} 는 FAIL`);
  assert.equal(queueOpenVerdict({ ...base, clicks: 10, items: 10 }), null);
  assert.equal(queueOpenVerdict({ ...base, clicks: 11, items: 11 }), null, '★11항목 정상 판은 오탐 FAIL 이면 안 된다(qa3 잠복 결함)');
  assert.equal(queueOpenVerdict({ ...base, people: 6, clicks: 11, items: 11 }), null, '6인 11항목 정상');
  assert.match(queueOpenVerdict({ ...base, clicks: 9, items: 9 }), /하한 10/, '큐가 덜 그려진 판(항목 9)은 FAIL');
  /* ★관측 범위(안 보는 것을 문장으로 잠근다): 꺼짐 모드 · 2인 방 · 소프트잠금은 판정하지 않는다. */
  assert.equal(queueOpenVerdict({ ...base, boardOn: false, clicks: 0 }), null, '꺼짐 모드는 큐가 없는 게 정상');
  assert.equal(queueOpenVerdict({ ...base, people: 2, clicks: 0 }), null, '2인 방은 이 단언 밖');
  assert.equal(queueOpenVerdict({ ...base, soft: true, clicks: 0 }), null, '소프트잠금은 보드가 아니다');
  assert.equal(typeof BOARD_ON, 'boolean');
  assert.ok(QUEUE_CLICKS instanceof Map);
});

test('RW13 ★★0440 흔들림 보강 — 굳은 인원 단언(②)과 로스터 대기(①)와 뮤테이션 대조', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(join(ROOT, 'tools', 'round-walk.mjs'), 'utf8');
  const base = { boardOn: true, soft: false, people: 5, clicks: 10, items: 10 };
  /* ②: 항목 수 하한 10 은 3·4명 보드도 통과시킨다 — 머리 인원이 방 인원과 다르면 FAIL. */
  assert.equal(queueOpenVerdict({ ...base, viewing: 5 }), null);
  for (const bad of [2, 3, 4]) assert.match(queueOpenVerdict({ ...base, viewing: bad }), new RegExp(`${bad}명으로 굳었다`), `${bad}명 보드는 FAIL`);
  assert.match(queueOpenVerdict({ ...base, viewing: null }), /못 읽었다/, '머리를 못 읽으면 통과가 아니다');
  assert.equal(queueOpenVerdict({ ...base, boardOn: false, viewing: 2 }), null, '꺼짐 모드는 이 단언 밖');
  assert.equal(queueOpenVerdict({ ...base, people: 6, viewing: 6, clicks: 11, items: 11 }), null);
  /* 관측 범위 문장: viewing 을 안 넘기면(단위시험 전용) 인원은 안 잰다 — 실제 호출은 openQueueAll 반환값으로 항상 넘긴다. */
  assert.equal(queueOpenVerdict(base), null, 'viewing 미전달은 인원 단언 밖(그 사실을 잠근다)');
  assert.ok(src.includes('viewing };') && src.includes('명이 함께 보는 중'), 'openQueueAll 이 viewing 을 돌려준다');
  /* ①: 코드 모드 손님이 개시 전에 로스터가 다 찰 때까지 기다린다 — 뮤테이션(대기 줄 제거)은 이 소스 잠금이 울어야 한다. */
  const WAIT = "(document.body.innerText || '').includes(`${n}명 합류`), round.people, { timeout: POLL_WAIT_MS }";
  assert.ok(src.includes(WAIT), '①: 로스터 대기가 있다');
  const mut = src.replace(WAIT, "true, round.people, { timeout: 1 }");
  assert.notEqual(mut, src, '뮤테이션이 적용되지 않았다(무작동)');
  assert.equal(mut.includes(WAIT), false, '뮤테이션 사본은 위 잠금이 울어야 한다');
});

test('RW12 ★★소스 잠금 — 단언이 두 걸음에 실제로 걸려 있고 핀은 켜짐 모드에서만 빠진다(뮤테이션 대조 포함)', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(join(ROOT, 'tools', 'round-walk.mjs'), 'utf8');
  /* ★M9(qa4): 문자열 잠금이 주석 줄에 걸려 통과하지 않게, G4 단언은 주석을 지운 코드(`code`)에 건다. 전줄 주석(`//`·`*`·`/*` 시작)과 같은 줄 안 `/* … */` 만 지운다 — 문자열 속 `//` 는 건드리지 않는다. */
  const code = src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n').replace(/\/\*.*?\*\//g, '');
  const uses = (s) => (s.match(/const qv = queueOpenVerdict\(\{/g) || []).length;
  assert.equal(uses(src), 2, '★호출 둘(본인/게스트 걸음 · 호스트 걸음) — 하나라도 빠지면 조용히 통과한다');
  /* 뮤테이션: 호출 하나를 지운 사본은 이 센서가 잡아야 한다(무작동 방지로 바뀐 사실부터 단언). */
  const mut = src.replace(/const qv = queueOpenVerdict\(\{[^}]*\}\);/, 'const qv = null;');
  assert.notEqual(mut, src, '뮤테이션이 적용되지 않았다(무작동)');
  assert.equal(uses(mut), 1, '뮤테이션 사본은 호출 수가 1 이라 위 단언이 울어야 한다');
  /* 핀: 꺼짐 기본에서만 BOARD_OFF 를 합친다 · 켜짐은 합치지 않는다. */
  const PIN = '...(BOARD_ON ? {} : BOARD_OFF)';
  assert.ok(src.includes(PIN), '핀 뒤집힘(켜짐에서 핀이 박히거나 꺼짐에서 빠짐)');
  const flipped = src.replace(PIN, '...(BOARD_ON ? BOARD_OFF : {})');
  assert.notEqual(flipped, src);
  assert.equal(flipped.includes(PIN), false, '핀 뒤집기 사본은 위 단언이 울어야 한다');
  /* 누름 루프: 한도가 있고 0 이 아니다. */
  assert.ok(src.includes('for (let guard = 0; guard < 60; guard += 1)'));
  /* qa R6 G3 — 5인 판이 실제로 쓰는 시드 핀(`if (!on)`)과 호출 인자·보이는 항목 확인을 같은 방식으로 잠근다. */
  assert.ok(src.includes("if (!on) localStorage.setItem('lumi:flagOverrides'"), 'M2: 시드 핀 방향(켜짐 모드는 핀 0)');
  assert.equal(src.replace("if (!on) localStorage.setItem('lumi:flagOverrides'", "if (on) localStorage.setItem('lumi:flagOverrides'").includes("if (!on) localStorage.setItem('lumi:flagOverrides'"), false);
  assert.equal((src.match(/people: round\.people, \.\.\.QUEUE_CLICKS\.get\(round\.id\) \}/g) || []).length, 2, 'M3·M5: 두 호출이 판의 인원·실제 누름/항목 수를 넘긴다');
  assert.ok(src.includes(".board-queue__item:visible"), 'G2: 누름이 아니라 보이는 항목으로 센다');
  /* G1(0438 11:1x) — 교차 판 게스트 쪽(자동 추종 · 직접 열기) 두 길에도 같은 단언이 걸린다. */
  assert.equal((src.match(/queueOpenVerdict\(\{ boardOn: BOARD_ON, people: round\.people, \.\.\.\(await openQueueAll\(guest\)\) \}\)/g) || []).length, 2, 'G1: 게스트 두 길');
  /* run2 첫 판 누름 3 — 단추가 잠깐 안 보이는 순간에 바로 끝내지 않는 명시적 대기. */
  assert.ok(src.includes("openBtn.waitFor({ state: 'visible', timeout: 1500 })"), '대기 조건 명시');
  assert.ok(/if \(qv\) \{ stop\('카드', '안이어짐', qv\);/.test(src), 'M1: 판정이 멈춤으로 이어진다');
  /* 0438 11:3x — 「큐 없음 → 0」 자리(:958 계열)는 판정이 0 으로 읽는 유일한 입구다. 1 로 바꾸면 G1·호스트 단언이 같이 죽는다(뮤턴트 놓침 9 중 하나) — 두 return 0 과 누름 위조 금지를 같은 방식으로 잠근다. */
  const NOQ = ".waitFor({ state: 'visible', timeout: 3000 }).then(() => true).catch(() => false))) return { clicks: 0, items: 0 };";
  assert.ok(src.includes(NOQ), '큐 없음 → 0 입구가 그대로여야 한다');
  assert.equal(src.replace(NOQ, NOQ.replace('clicks: 0, items: 0', 'clicks: 1, items: 1')).includes(NOQ), false, '뮤턴트(1/1)는 위 단언이 울어야 한다');
  assert.ok(src.includes('if (!BOARD_ON) return { clicks: 0, items: 0 };'), '꺼짐 모드는 0 을 돌려준다');
  assert.ok(src.includes("if (n > 0 && (await page.locator('.board-queue__item:visible').count()) < 1) return { clicks: 0, items: 0 };"), '눌렀어도 보이는 항목 0 이면 0');
  assert.equal((src.match(/QUEUE_CLICKS\.set\(/g) || []).length, 2, 'QUEUE_CLICKS 는 openQueueAll 결과로만 두 곳에서 채운다(위조 자리 추가 금지)');
  assert.equal((src.match(/QUEUE_CLICKS\.set\(round\.id, await openQueueAll\(page\)\)/g) || []).length, 2, '채우는 값은 실제 openQueueAll 반환값');
  /* G4: 판정이 \`>=1\` 로 되돌아가지 않았다. */
  assert.ok(code.includes('if (clicks !== items) return'), 'G4: 누름 수 = 같은 큐 항목 수');
  // ★M9(qa5): 그 한 줄을 **줄 전체**로 집는다 — 줄 끝 슬래시 두 개 주석·같은 줄 블록 주석으로 가린 변조도 못 지나간다.
  const ITEM_LINE = /^\s*return \{ clicks: n, items: await page\.locator\('\.board-queue__item'\)\.count\(\), viewing \};\s*$/m;
  assert.ok(ITEM_LINE.test(src), 'G4: 항목 수는 같은 큐 DOM 에서 센다(인원 공식 아님) — 그 줄이 주석 없이 정확히 한 줄이어야 한다(M9)');
  assert.equal(/\(people \* \(people - 1\)\) \/ 2/.test(code), false, 'G4: 인원 짝 수 공식(qa3: 6인에서 틀림) 복귀 금지');
  assert.equal(/clicks >= 1/.test(code), false, 'G4: 옛 clicks>=1 단언 금지');
  /* M9 뮤턴트(qa4): 실제 항목 세기를 `items: n` 으로 바꾸고 옛 문자열을 주석으로만 남긴 사본 — 주석을 지운 코드에서는 위 단언이 울어야 한다. */
  const REAL = "return { clicks: n, items: await page.locator('.board-queue__item').count(), viewing };";
  for (const [name, repl] of [
    ['M9 줄 끝 //', `return { clicks: n, items: n }; // ${REAL}`],
    ['M9b 같은 줄 /* */', `/* ${REAL} */ return { clicks: n, items: n };`],
    ['M9c 윗줄 //', `// ${REAL}\n  return { clicks: n, items: n };`],
  ]) {
    const mut = src.replace(REAL, repl);
    assert.notEqual(mut, src, `${name}: 사본이 바뀌어야 한다`);
    assert.equal(ITEM_LINE.test(mut), false, `${name}: 뮤턴트는 위 줄 단언이 울어야 한다`);
  }
});
