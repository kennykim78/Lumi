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
import { STEPS, STOP_KINDS, ROUNDS, walkOne, roundLevel, NOT_WALKED,
  POLL_WAIT_MS, GUEST_FOLLOW_MS, NEEDS_SERVER_FIELD, roundHeadline,
  reportSeeTimings } from './round-walk.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
// Playwright 브라우저가 없으면 이 파일 전체를 건너뛴다 — ★건너뛴 사실은 러너가 찍는다.
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }
if (!existsSync(join(ROOT, 'public', 'join.html'))) SKIP = 'public/join.html 부재';

test('RW1 걸음·갈래 어휘 — 한 곳에서 판다', () => {
  assert.deepEqual([...STEPS], ['진입', '합류', '대기', '개시', '판', '카드', '결과·보관']);
  assert.deepEqual([...STOP_KINDS], ['화면없음', '안이어짐', '환경', '역할밖']);
  /* ★2026-08-26(지시 `0100` 조건 1) — 네 판 → **아홉 판**: 게스트 4 · 호스트 2 · **교차 3**.
   *   ★교차가 없으면 **반쪽으로 완주를 세게 된다**(`0099` 가 그랬다). */
  assert.equal(ROUNDS.length, 9);
  const key = ROUNDS.filter((r) => r.role === 'guest').map((r) => `${r.people}-${r.mode}`).sort();
  assert.deepEqual(key, ['2-code', '2-pass', '5-code', '5-pass'], '게스트 네 조합은 그대로 덮는다');
  assert.ok(ROUNDS.some((r) => r.role === 'host' && r.people === 2), '2인 호스트(소프트잠금)를 걸어야 한다');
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

  const cut = await walkOne({ people: 5, mode: 'code', id: 'mut-끊음' },
    { openBoardSelector: '[data-act="no-such-hook"]' });
  /* ★★**끊은 판의 대기도 찍는다**(`0255 §5`) — 옛 판은 **대조군 것만** 찍어서, 정작 빨개진 자리(끊은 판)의
   *   대기가 **하나도 안 남았다**. 그래서 「예산이 모자랐나 · 자리가 막혔나」를 못 갈랐다(포트 재사용이 원인이었다). */
  reportSeeTimings((l) => console.log(`[RW2·끊음] ${l}`));
  assert.equal(cut.stopAt, '개시',
    `끊었는데 ${cut.stopAt} 에서 멈췄다 — 갈래 ${cut.stopKind} · 사유 ${cut.stopWhy || '(없음)'} · 화면 ${String(cut.at || '').slice(0, 60)}`);
  assert.equal(cut.stopKind, '안이어짐');
  assert.deepEqual(cut.done, ['진입', '합류', '대기']);
  // ★멈춘 자리에서 화면을 남긴다 — 셀렉터 실수와 제품 결함을 가르는 유일한 재료다.
  assert.ok(cut.at && cut.at.length > 10, '멈춘 자리의 화면이 안 찍혔다');
});

test('RW5 ★★뮤테이션 — **호스트 쪽** 한 걸음을 끊으면 교차 판이 거기서 멈춘다',
  { skip: SKIP, timeout: 300000 }, async () => {
    /* 지시 `0100` 조건 1ⓔ. ★교차 판은 두 관점을 잇는데, **호스트 쪽이 끊기면 게스트도 못 간다.**
     *   그 전파가 실제로 일어나는지 본다 — 안 일어나면 교차 판은 **두 반쪽을 나란히 둔 것**뿐이다. */
    const ok = await walkOne({ people: 5, mode: 'code', role: 'cross', id: 'mut-교차-정상' });
    assert.equal(ok.stopAt, null, `대조군이 이미 멈춘다: ${ok.stopAt} · ${ok.stopWhy}`);

    const cut = await walkOne({ people: 5, mode: 'code', role: 'cross', id: 'mut-교차-끊음' },
      { openBoardSelector: '[data-act="no-such-hook"]' });
    assert.equal(cut.stopAt, '개시', `끊었는데 ${cut.stopAt} 에서 멈췄다`);
    assert.equal(cut.stopKind, '안이어짐');
    assert.deepEqual(cut.done, ['진입', '합류', '대기'], '호스트가 못 열면 그 뒤 걸음은 안 걸린다');
  });
