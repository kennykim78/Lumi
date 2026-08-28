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
  HUMAN_FIELDS, DERIVED_FIELDS, AGE_CONFIRMED,
} from './pending-audit.mjs';
import { TRAITS } from '../engine/aggregate.js';
import { KENNY_ITEMS, PENDING_VALUE_FLOWS } from './release-gate.mjs';
import { GAPS } from './input-gap.mjs';
// ★`13j` 긴장이 **닫혔다**는 사실을 `P7` 이 든다(그냥 빼면 「없었다」와 구별이 안 된다).
import { WAVE_GAP_VERDICTS } from './comp-coverage-matrix.mjs';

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
  /* ★★2026-08-26(지시 `0100` §2ⓓ) — **`13j` 긴장이 닫혔다.** 가닥 5 닫힘 + 1 은
   *   `kenny:spicyOptOut` **게이트형 보류로 이관**. ⇒ 보류 목록에서 **빠진다.**
   *   > ★**보류로 등재된 것은 열린 긴장이 아니다.**
   *   ⚠️ 대신 **닫혔다는 사실**을 여기서 든다 — 그냥 빼면 「없었다」와 구별이 안 된다. */
  assert.equal(rows.find((r) => r.id === 'tension:13j'), undefined,
    '`13j` 가 아직 보류로 잡힌다 — `tensionClosed` 가 안 붙었거나 필터가 깨졌다');
  const v = WAVE_GAP_VERDICTS['13j'];
  assert.ok(v && v.tensionClosed, '★닫힘 표시가 사라졌다 — 그러면 다음 회차가 다시 연다');
  assert.match(v.tensionClosed, /0100/, '닫은 회차가 없다');
  assert.ok(v.tension, '★`tension` 문장은 **남아 있어야** 한다(무엇이 어떻게 정리됐는지의 이력)');
  /* ★★**세 자가 갈리던 발견**은 이력으로 남는다 — 등재가 사라진 게 아니라 **처분됐다.**
   *   (첫 언급 0016 · 첫 금지 0056 · 발주 0090 은 「0069 부터」) */
});

test('P8 ★사유는 다 있는데 결정자·권고가 없다 — 그 비대칭이 요지다', () => {
  const rows = readPendings();
  const miss = incomplete(rows);
  const noWhy = miss.filter((m) => m.gaps.includes('사유'));
  assert.deepEqual(noWhy, [], '★사유는 전 등재가 든다 — 없으면 그건 새 결함이다');
  // 권고는 **어느 등재에도 필드가 없다**(그래서 감독이 채울 자리다 · 고치지 않는다).
  assert.ok(miss.every((m) => m.gaps.includes('권고')), '권고 칸이 생겼으면 이 단언을 갱신해라');
  assert.ok(miss.length >= 1, '★0 이면 내가 채운 것은 아닌지 의심해라(첫 판이 그랬다)');
});

/* ══ 지시 0092 조건 2 — 이력에서 뽑는다 · 읽어서 확인한다 ══════════════════ */

test('P10 ★★이력에서 뽑을 수 있는 것을 사람이 적게 하지 않는다(조건 2ⓓ)', () => {
  /* ★`0091` 은 「시작 회차 칸이 18/18 비었다」를 **결함으로 세고** 감독에게 필드 신설을 물었다.
   *   ★**그게 틀렸다** — 처음 등장한 회차는 **회차 파일이 안다.**
   *   ⇒ 사람 칸과 기계 칸을 가르고, **기계 칸을 「빠졌다」로 세지 않는다.** */
  assert.deepEqual([...HUMAN_FIELDS], ['사유', '결정자', '권고']);
  assert.deepEqual([...DERIVED_FIELDS], ['시작회차']);
  assert.equal(HUMAN_FIELDS.includes('시작회차'), false,
    '★기계가 뽑을 수 있는 것을 사람 칸에 두면 그건 검사의 결함이다');
  const miss = incomplete();
  assert.equal(miss.some((m) => m.gaps.includes('시작회차')), false,
    '시작회차를 여전히 「빠진 칸」으로 세고 있다');
  /* ★그리고 기계가 실제로 값을 낸다 — 「안 센다」가 「모른다」가 되면 안 된다.
   *   ⚠️2026-08-26 — 표본을 `tension:13j` 에서 옮겼다(그 긴장이 **닫혀서** 목록에 없다 · `0100` §2ⓓ).
   *   ★**표본을 고정하면 그 표본이 사라졌을 때 검사가 죽는다** — 남아 있는 것 중 아무거나 잡는다. */
  const rows = ages();
  assert.ok(rows.length >= 5, `보류 ${rows.length}건 — 표본이 없으면 이 단언이 공허하다`);
  for (const r of rows) {
    assert.equal(typeof r.startSeq, 'number', `${r.id}: 기계 칸인데 값이 없다`);
    assert.ok(r.age >= 0, `${r.id}: 나이가 음수다`);
  }
});

test('P11 ★★낱말 일치는 주제 일치가 아니다 — 읽어서 확인한 값이 순위를 바꾼다', () => {
  const place = AGE_CONFIRMED.find((c) => c.id === 'gap:place');
  assert.equal(place.verdict, '오탐');
  assert.equal(place.autoFirst, 10);
  assert.equal(place.realFirst, 85, '`0085` 가 입력 갭으로서의 첫 등장이다');
  const rows = ages();
  const p = rows.find((r) => r.id === 'gap:place');
  assert.equal(p.age, p.now - 85, '★확인값이 순위에 안 쓰이면 오탐이 1등을 한다');
  assert.equal(p.firstMention, 10, '자동값을 지우면 「자가 맞았다」로 읽힌다 — 옆에 남긴다');
  // ★확인 안 한 것은 **확인 안 했다고** 남는다(전부 확인했다고 적으면 그게 거짓이다).
  assert.ok(rows.some((r) => !r.confirmed), '전부 확인했다고 적혀 있다');
});

test('P12 ★★가장 오래 선 보류는 `13j` 가 아니다 — 발주 예상 「나」의 절반', () => {
  const rows = ages();
  const top = rows[0];
  assert.ok(top.age >= STALE_ROUNDS, `최장 ${top.age}회차 — 10 미만이면 예상 「나」가 반증된다`);
  /* ★★발주(`0100`)는 「가장 오래 선 것 = 13j(0069 · 11회차)」라 적었고 실측은 달랐다 —
   *   그 반증을 여기가 들고 있었다. ⚠️그런데 `13j` 가 **닫혀서 목록에서 빠지자**
   *   `notEqual(top.id, 'tension:13j')` 는 **자동으로 참**이 됐다(아래 주석이 그 사실을 적어 뒀다).
   *   ★2026-08-28(지시 `0110` 조건 2) — **탐지기가 이 줄을 물었다.** 주석으로 「공허하다」고 적어 둔 것과
   *   **그 줄을 지우는 것**은 다르다: 적어 두면 초록은 계속 아무 말도 안 한다.
   *   ⇒ **지키려던 것으로 다시 쓴다** — 반증의 알맹이는 「최장이 `0044` 계열이다」이고
   *     그건 바로 아래 두 단언이 든다. 공허해진 줄은 **빼고, 왜 뺐는지는 여기 남긴다.** */
  assert.equal(top.startSeq, 44, `최장의 시작 회차 ${top.startSeq}`);
  /* ★★2026-08-26 — `13j` 는 **닫혀서 목록에서 빠졌다**(지시 `0100` §2ⓓ · `P7` 참조).
   *   ⚠️ **그래서 「최장이 13j 가 아니다」는 이제 자동으로 참이다** — 그 단언이 공허해졌다.
   *   ★**공허해진 단언을 그대로 두면 초록이 아무 말도 안 한다.** ⇒ 대신
   *   **최장이 여전히 `0044` 계열인지**를 든다(그게 이 검사가 지키려던 것이다). */
  assert.match(top.id, /^hold:|^kenny:/, `최장이 ${top.id} — legal·과금·광고 계열이 아니면 판이 바뀐 것이다`);
  assert.equal(rows.find((r) => r.id === 'tension:13j'), undefined,
    '★`13j` 가 보류로 돌아왔다 — 닫힘이 풀렸는지 확인해라');
});

test('P9 지금 회차를 문서에서 구한다 — 손으로 적지 않는다', () => {
  const seq = currentSeq();
  assert.ok(seq >= 90, `회차 ${seq} — 문서를 못 읽으면 나이가 전부 어긋난다`);
  assert.equal(probeConfidence('과금', 52, 91), '낮음', '흔한 낱말은 시작을 못 짚는다');
  assert.equal(probeConfidence('report_purchase', 1, 91), '보통');
});
