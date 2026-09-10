/**
 * ★★**상시 잠금 — 기계가 읽는 칸에 꾸밈이 다시 안 들어온다** (`0224` 조건 2-b).
 *
 * ★왜 상시인가 — 꼬리말 **한 줄**이 자 둘을 동시에 깨뜨렸다(94→5 · 232→113). 감독 장은 회차마다 온다.
 *   ⇒ **다음 발주가 또 붙이면 여기서 빨개진다.**
 *
 * ★여기서 재는 것: 지금 어긋난 칸 **0** · 그리고 ★**잣대가 무는가**(가짜 꼬리말을 붙이면 빨개진다).
 * ★안 보는 것: 칸 안의 중간 강조(허용) · 비고 칸 · 09장이 **옳은가**(감독 자리).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { declarations } from './0220-branch-audit.mjs';
import { obeys, offenders, CELL_TAIL_RE } from './0224-cell-grammar.mjs';
import { declaredOfV2 } from './0222-branch-audit.mjs';
import { declaredN } from './0214-copy-budget.mjs';

test('G1 — ★지금 09장 §2·§2-d 의 조건 축 칸은 **전부** `= **N**` 으로 끝난다', () => {
  const d = declarations();
  assert.ok(d.length >= 29, `칸 ${d.length} — 파싱이 비었으면 이 시험이 공허하다`);
  assert.deepEqual(offenders(d).map((o) => `${o.where} ${o.slots.join('+')} — ${o.tail.slice(0, 40)}`), [],
    '★등호 뒤에 꼬리말이 붙었다 — 주석은 **비고 칸**으로(09장 §2 규율)');
});

test('G2 — ★뮤테이션: 가짜 꼬리말을 붙이면 **빨개진다**(G1 이 공허하지 않다)', () => {
  // 실물 그대로의 모양 — `0222` 도착본이 이렇게 적었다.
  const real = '걸음 여는 층의 밴드 갈래 합 **47**(…) × 슬롯 2 = **94**';
  const bent = `${real} ★\`0221\` 뒤 66 → 94(관계 방향이 3 이 아니라 **5**)`;
  assert.equal(obeys(real), true, '멀쩡한 칸을 문다 — 잣대가 너무 좁다');
  assert.equal(obeys(bent), false, '★꼬리말이 붙었는데 안 문다 — 이 잠금이 죽었다');
  // 총계가 아예 없는 칸도 문다.
  assert.equal(obeys('갈래가 몇인지 안 적었다'), false);
  // 칸 **안**의 중간 강조는 **허용**한다(총계만 끝에 서면 된다).
  assert.equal(obeys('슬롯 5 × **관계 밴드 5**(실측) = **25**'), true);
});

test('G3 — ★그 꼬리말이 **실제로 자 둘을 깨뜨린다**(왜 이 잠금이 필요한가)', () => {
  const bent = '… × 슬롯 2 = **94** ★`0221` 뒤 66 → 94(관계 방향이 3 이 아니라 **5**)';
  // ① 「마지막 굵은 수」 규칙이면 **5** 를 문다 — 그게 `0220.declaredOf` 의 첫 판이었다.
  const lastBold = [...bent.matchAll(/\*\*(\d+)\*\*/g)].map((m) => Number(m[1])).pop();
  assert.equal(lastBold, 5, '★꼬리말이 마지막 굵은 수를 가로챈다는 전제가 안 선다');
  // ② 「칸 끝 `= **N**`」 규칙이면 **null** — 그게 `declaredN` 의 첫 판이었다.
  assert.equal(declaredN(bent), 94, '지금 `declaredN` 은 고쳐져 94 를 읽어야 한다');
  assert.equal(/=\s*\*\*(\d+)\*\*\s*$/.test(bent), false, '옛 규칙(칸 끝 앵커)은 이 칸을 못 읽는다');
  // ③ 고친 규칙은 둘 다 94 로 모인다.
  assert.equal(declaredOfV2(bent), 94);
});

test('G4 — 잣대의 정규식이 **끝**에 못 박혀 있다(중간의 `= **N**` 을 총계로 오인하지 않는다)', () => {
  assert.ok(CELL_TAIL_RE.source.includes('$'), '끝 앵커가 없으면 꼬리말을 못 문다');
  assert.equal(obeys('앞 = **3** 뒤에 말이 더 있다'), false);
});
