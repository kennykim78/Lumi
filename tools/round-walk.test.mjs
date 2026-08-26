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
import { STEPS, STOP_KINDS, ROUNDS, walkOne } from './round-walk.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
// Playwright 브라우저가 없으면 이 파일 전체를 건너뛴다 — ★건너뛴 사실은 러너가 찍는다.
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }
if (!existsSync(join(ROOT, 'public', 'join.html'))) SKIP = 'public/join.html 부재';

test('RW1 걸음·갈래 어휘 — 한 곳에서 판다', () => {
  assert.deepEqual([...STEPS], ['진입', '합류', '대기', '개시', '판', '카드', '결과·보관']);
  assert.deepEqual([...STOP_KINDS], ['화면없음', '안이어짐', '환경', '역할밖']);
  assert.equal(ROUNDS.length, 4, '발주가 「최소 네 판」이라 했다');
  // 넷이 2인/5인 × 코드/돌려를 **전부** 덮나 — 하나 빠지면 그 조합을 안 걷는 것이다.
  const key = ROUNDS.map((r) => `${r.people}-${r.mode}`).sort();
  assert.deepEqual(key, ['2-code', '2-pass', '5-code', '5-pass']);
});

test('RW2 ★★뮤테이션 — 한 걸음을 끊으면 그 판이 거기서 멈춘다', { skip: SKIP, timeout: 240000 }, async () => {
  /* 「개시」 컨트롤을 못 찾게 만든다(셀렉터를 있지도 않은 훅으로 바꾼다).
   *   ★기대 — `5인-코드` 가 **개시에서 · 안이어짐**으로 멈춘다.
   *   안 멈추면 이 하네스는 **개시를 실제로 확인하고 있지 않은 것**이다. */
  const ok = await walkOne({ people: 5, mode: 'code', id: 'mut-정상' });
  assert.equal(ok.stopAt, null, `대조군이 이미 멈춘다: ${ok.stopAt} · ${ok.stopWhy}`);
  assert.equal(ok.done.length, STEPS.length);

  const cut = await walkOne({ people: 5, mode: 'code', id: 'mut-끊음' },
    { openBoardSelector: '[data-act="no-such-hook"]' });
  assert.equal(cut.stopAt, '개시', `끊었는데 ${cut.stopAt} 에서 멈췄다`);
  assert.equal(cut.stopKind, '안이어짐');
  assert.deepEqual(cut.done, ['진입', '합류', '대기']);
  // ★멈춘 자리에서 화면을 남긴다 — 셀렉터 실수와 제품 결함을 가르는 유일한 재료다.
  assert.ok(cut.at && cut.at.length > 10, '멈춘 자리의 화면이 안 찍혔다');
});
