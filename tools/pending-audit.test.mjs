/**
 * **보류 전수 잠금**(2026-08-25 · 지시 `0090` 조건 3).
 *
 * ★★**첫 판이 「빠진 것 0건」을 냈다** — 내가 사유를 채워 넣고 내가 검사했기 때문이다.
 *   이 파일은 그 실패가 **다시 조용히 지나가지 않게** 문다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  readPendings, incomplete, ages, probeOf, hangulBounded, probeConfidence,
  tensionPendings, FIELD_MAP, OUTSIDE_REGISTRY, STALE_ROUNDS, currentSeq,
} from './pending-audit.mjs';
import { TRAITS } from '../engine/aggregate.js';
import { KENNY_ITEMS, PENDING_VALUE_FLOWS } from './release-gate.mjs';
import { GAPS } from './input-gap.mjs';

test('P1 ★정본을 읽는다 — 손으로 옮긴 목록이 아니다', () => {
  const rows = readPendings();
  const expect = 1                                            // HOLD
    + KENNY_ITEMS.length
    + PENDING_VALUE_FLOWS.length
    + TRAITS.filter((t) => t.pending).length
    + GAPS.filter((g) => !g.resolved).length
    + tensionPendings().length;
  assert.equal(rows.length, expect,
    '★수가 어긋나면 어느 등재를 빠뜨렸거나 손으로 더 적은 것이다');
  // 값도 정본에서 온 것이어야 한다 — 사유 문장이 등재의 것과 **같은 문자열**이어야 한다.
  const flow = rows.find((r) => r.id === 'flow:paidAt');
  assert.equal(flow.why, PENDING_VALUE_FLOWS.find((f) => f.key === 'paidAt').why);
});

test('P2 ★필드 이름의 사본을 문다 — 그 이름이 정본에 실제로 있나', () => {
  /* `FIELD_MAP` 은 「어느 필드가 사유인가」를 **손으로 적은 것**이다(사본).
   *   ⇒ 정본이 필드 이름을 바꾸면 여기서 빨개져야 한다. */
  assert.ok(Object.hasOwn(KENNY_ITEMS[0], FIELD_MAP.KENNY_ITEMS.why), 'KENNY_ITEMS.what 이 사라졌다');
  assert.ok(Object.hasOwn(KENNY_ITEMS[0], FIELD_MAP.KENNY_ITEMS.decider), 'KENNY_ITEMS.source 가 사라졌다');
  assert.ok(Object.hasOwn(PENDING_VALUE_FLOWS[0], FIELD_MAP.PENDING_VALUE_FLOWS.why));
  assert.ok(Object.hasOwn(GAPS.find((g) => !g.resolved), FIELD_MAP.GAPS.why));
});

test('P3 ★★뮤테이션 — 칸을 채우면 검사가 실제로 조용해진다(항상-실패가 아니다)', () => {
  const rows = readPendings();
  const one = rows.find((r) => r.id === 'flow:paidAt');
  assert.ok(incomplete([one]).length === 1, '지금은 빠진 칸이 있어야 한다');
  const filled = { ...one, decider: 'Kenny', recommend: '보내지 말 것', since: 87 };
  assert.deepEqual(incomplete([filled]), [],
    '★채운 것을 여전히 「빠졌다」로 세면 이 검사는 아무것도 안 재는 것이다');
  // 반대 방향 — 한 칸만 빠져도 잡는다.
  assert.deepEqual(incomplete([{ ...filled, recommend: null }])[0].gaps, ['권고']);
});

test('P4 ★★한글 경계 — 「장소」가 「저장소」에 걸리면 안 된다(실측 오탐)', () => {
  const re = new RegExp(hangulBounded('장소'));
  assert.equal(re.test('저장소를 초기화하면'), false, '★이게 `place` 첫 언급을 0007 로 만든 그 오탐이다');
  assert.equal(re.test('장소(모임 지명)'), true);
  assert.equal(re.test('모임 장소 하나'), true);
  // 라틴·숫자 탐침은 손대지 않는다(경계 문법이 다르다).
  assert.equal(hangulBounded('report_purchase'), 'report_purchase');
  assert.equal(hangulBounded('13j'), '13j');
});

test('P5 ★탐침은 항목마다 다르다 — 등재마다 하나면 다른 것이 같아 보인다', () => {
  const probes = GAPS.filter((g) => !g.resolved).map((g) => probeOf('GAPS', g));
  assert.equal(new Set(probes).size, probes.length,
    '★입력 갭 6건이 같은 탐침을 쓰면 나이가 전부 같게 나온다(첫 판이 그랬다)');
  assert.equal(probeOf('KENNY_ITEMS', { key: '과금(가격·결제)' }), '과금', '괄호 앞까지만 쓴다');
  assert.equal(probeOf('GAPS', { needs: '장소(모임 지명)' }), '장소');
});

test('P6 ★★못 보는 것을 목록으로 적었고, 그 목록이 참인지 문다', () => {
  assert.ok(OUTSIDE_REGISTRY.length >= 1);
  for (const o of OUTSIDE_REGISTRY) {
    /* ★「코드 등재가 없다」는 **주장**이다 — grep 으로 확인한다.
     *   나중에 누가 등재를 만들면 여기가 빨개져서 **이 목록을 지우라고** 말한다. */
    let hits = '';
    try {
      hits = execFileSync('git', ['grep', '-l', '-E', `pending.*${o.probe}|${o.probe}.*보류`,
        '--', 'tools', 'engine', 'web'], { encoding: 'utf8' });
    } catch { hits = ''; }                       // git grep 은 무매치에 1 을 낸다
    assert.equal(hits.trim(), '', `${o.id}: 코드 등재가 생겼다 — OUTSIDE_REGISTRY 에서 빼라`);
    assert.ok(o.why.length > 25, `${o.id}: 사유가 없다`);
  }
});

test('P7 ★★오래 선 보류가 실재한다 — 그리고 자마다 값이 갈린다', () => {
  const rows = ages();
  const stale = rows.filter((r) => (r.ageByMention ?? 0) >= STALE_ROUNDS);
  assert.ok(stale.length >= 1, `★${STALE_ROUNDS}회차 이상 선 보류가 0 이면 자를 의심해라`);
  const j = rows.find((r) => r.id === 'tension:13j');
  assert.ok(j, '`13j` 는 아트보드 긴장표에 산다(여섯 번째 등재)');
  assert.ok(j.ageByMention >= STALE_ROUNDS, `13j 나이 ${j.ageByMention}회차`);
  /* ★★**세 자가 갈린다** — 첫 언급 0016 · 첫 금지 0056 · 발주 0090 은 「0069 부터」.
   *   ⇒ **하나를 골라 「이게 나이다」로 적으면 나머지 둘이 조용히 사라진다.** */
  assert.notEqual(j.firstMention, j.firstBlocked, '두 자가 같으면 이 발견이 사라진 것이다');
  assert.equal(j.declared, undefined, '★등재가 시작 회차를 적었으면 세 번째 자가 생긴 것이다');
});

test('P8 ★사유는 다 있는데 결정자·권고·시작회차가 없다 — 그 비대칭이 요지다', () => {
  const rows = readPendings();
  const miss = incomplete(rows);
  const noWhy = miss.filter((m) => m.gaps.includes('사유'));
  assert.deepEqual(noWhy, [], '★사유는 전 등재가 든다 — 없으면 그건 새 결함이다');
  // 권고·시작회차는 **어느 등재에도 필드가 없다**(그래서 감독이 채울 자리다 · 고치지 않는다).
  assert.ok(miss.every((m) => m.gaps.includes('권고')), '권고 칸이 생겼으면 이 단언을 갱신해라');
  assert.ok(miss.every((m) => m.gaps.includes('시작회차')), '시작 회차 칸이 생겼으면 갱신해라');
  assert.ok(miss.length >= 1, '★0 이면 내가 채운 것은 아닌지 의심해라(첫 판이 그랬다)');
});

test('P9 지금 회차를 문서에서 구한다 — 손으로 적지 않는다', () => {
  const seq = currentSeq();
  assert.ok(seq >= 90, `회차 ${seq} — 문서를 못 읽으면 나이가 전부 어긋난다`);
  assert.equal(probeConfidence('과금', 52, 91), '낮음', '흔한 낱말은 시작을 못 짚는다');
  assert.equal(probeConfidence('report_purchase', 1, 91), '보통');
});
