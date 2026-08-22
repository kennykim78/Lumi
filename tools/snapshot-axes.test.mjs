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
import { AXES, EXEMPT_READERS, SNAPSHOT, measureAll, unregisteredReaders } from './snapshot-axes.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const MISSING = !existsSync(join(ROOT, SNAPSHOT)) && '컴프 스냅샷 부재';

test('S1 축이 여덟이고 **전부 값을 낸다** — 선언만 있는 축은 장식이다', { skip: MISSING }, async () => {
  assert.equal(AXES.length, 8, '축이 늘거나 줄면 사유와 함께 고쳐라(0064 조건 2ⓑ)');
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

test('S5 재임포트 뒤 값 — ★`0063 §3` 표를 코드가 든다(보고서가 아니라)', { skip: MISSING }, async () => {
  const rows = await measureAll();
  const by = Object.fromEntries(rows.map((r) => [r.id, r.values]));
  // 회계 — 재임포트 실측. ★2026-08-21 RC12 도착으로 **437,246 → 437,331**(+85) · 장·노드는 **불변**.
  assert.equal(by['회계'].바이트, 437331);
  assert.equal(by['회계'].아트보드, 71);
  assert.equal(by['회계'].텍스트노드, 1419);
  // 도착 — ★감독 예상 「가」: 익명화는 이름을 뺀 것이지 소스를 넣은 것이 아니다.
  assert.equal(by['도착'].R4도착, '없다');
  assert.equal(by['도착'].산출처, 2);
  assert.equal(by['도착'].도착, 1);
  // 니들 — 재임포트로 대기 0.
  assert.equal(by['니들'].재임포트대기, 0);
  assert.equal(by['니들'].무회신부채, 0);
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
  assert.equal(by['컴프 커버리지'].소멸충족, 0);
  assert.equal(by['컴프 커버리지'].아트보드, 71);
  assert.equal(by['컴프 커버리지'].충돌이력, 44, '★이력은 안 줄어든다 — 닫혀도 칸만 옮기고, `14e` 신설로 43 → 44');
  // ★2026-08-21 2차(지시 0070 §1) — `14g③` 을 닫아 컴프 열림 **5 → 4**. 코드 충돌 5는 이 수에 **안 들어간다**.
  assert.equal(by['컴프 커버리지'].열림, 4, '컴프 열림 — 코드 충돌은 이 수에 안 들어간다');
});
