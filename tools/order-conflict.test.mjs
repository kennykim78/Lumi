/**
 * **발주 자기충돌 검출 잠금**(2026-08-25 · 지시 `0088` 조건 3ⓓ).
 *
 * ★★**금지와 조건이 같은 종이에 있으면, 서로를 읽어야 한다.**
 *   두 번 났으므로(`0072`·`0086`) 기계가 든다 — ⚠️ **경고이지 잠금이 아니다**(발주는 사람이 쓴다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  conflicts, parseOrder, prohibitedTargets, conditionTargets, isDirected,
  DIRECTIVE_RE, sweep, CONFIRMED, BLIND, VERDICTS,
} from './order-conflict.mjs';
import { WAVE_ARTBOARDS } from './comp-coverage-matrix.mjs';

/** 합성 발주 — 조건 표 두 행(조건 · 금지). 실물 형식을 그대로 흉내 낸다. */
const synth = (condCell, banCell) => [
  '| # | 담지체 | 조건 | 이행 증거 위치 | 확인 |',
  '|---|---|---|---|---|',
  `| **1** | **코드** | ${condCell} | | ☐ |`,
  `| **5** | **보고서** | ${banCell} | | ☐ |`,
].join('\n');

test('O1 ★원래 결함 — `0086` 형태를 잡는다(조건이 R6 장을 지목 · 금지가 R6 착수)', () => {
  const text = synth('★`createdAt` 을 배선하라 — `14e` 「어젯밤 10시쯤」에 잇고',
    '**금지 유지**: 배포 · R3·R4·R6 착수 · `13f` 배선');
  const r = conflicts(text, WAVE_ARTBOARDS);
  assert.equal(r.rows.length, 1, `잡힌 것 ${r.rows.length}`);
  assert.equal(r.rows[0].target, '14e');
  assert.match(r.rows[0].why, /R6 착수/);
});

test('O2 ★★반대 방향 — 금지에 없는 장을 지목하면 안 잡힌다(오탐 0)', () => {
  const text = synth('★`3d` 를 배선하라', '**금지 유지**: R3·R4·R6 착수');
  assert.deepEqual(conflicts(text, WAVE_ARTBOARDS).rows, [],
    '금지에 없는 장까지 물면 이 검사는 「전건에 뜨는 검사」가 된다');
});

test('O3 ★★언급과 지시는 다르다 — 첫 판이 46건 중 24건을 물었다', () => {
  /* ★우리 규율: **전건에 뜨는 검사는 신호가 아니라 노이즈다.**
   *   대부분은 「`13f` 를 **등재만** 해라」처럼 **금지를 확인하는 문장**이었다. */
  const mention = synth('`14e` 는 **등재만** 한다(배선은 다음 회차)', '**금지 유지**: R6 착수');
  assert.deepEqual(conflicts(mention, WAVE_ARTBOARDS).rows, [], '언급을 충돌로 세면 안 된다');
  const directed = synth('`14e` 에 **얹어라**', '**금지 유지**: R6 착수');
  assert.equal(conflicts(directed, WAVE_ARTBOARDS).rows.length, 1, '지시는 잡아야 한다');
  // 지시 동사가 실제로 작동하는지
  assert.equal(isDirected('`14e` 에 잇고', '14e'), true);
  assert.equal(isDirected('`14e` 를 등재만 한다', '14e'), false);
  assert.ok(DIRECTIVE_RE.test('배선하라'));
});

test('O4 금지 절에서 묶인 웨이브를 전부 푼다(`R3·R4·R6 착수`)', () => {
  const t = prohibitedTargets('**금지 유지**: 배포 · R3·R4·R6 착수 · `13j`(Kenny)');
  assert.deepEqual([...t.waves].sort(), ['R3', 'R4', 'R6'],
    '묶음에서 첫 것만 물면 나머지 웨이브가 조용히 빠진다');
  assert.ok(t.arts.includes('13j'));
});

test('O5 조건 표를 조건 행 ↔ 금지 행으로 가른다', () => {
  const { conditions, prohibition } = parseOrder(synth('★무언가 하라', '**금지 유지**: 배포'));
  assert.equal(conditions.length, 1);
  assert.equal(prohibition.length, 1);
  assert.equal(conditions[0].n, 1);
  assert.equal(prohibition[0].n, 5);
  // 금지 절이 없는 발주는 **판정 대상이 아니다**(없는 것을 위반으로 세지 않는다).
  const noBan = conflicts('| **1** | **코드** | 무언가 | | ☐ |', WAVE_ARTBOARDS);
  assert.equal(noBan.noProhibition, true);
  assert.deepEqual(noBan.rows, []);
});

test('O6 ★언급도 세어 둔다 · ⚠️창은 어림이라 짧은 절에서 번진다(한계를 적는다)', () => {
  // 떨어져 있으면 갈린다 — 지시 동사가 창 밖이면 언급으로 남는다.
  const far = conditionTargets(`\`14e\` 는 등재만 한다${'。'.repeat(80)}\`3d\` 에 얹어라`);
  assert.deepEqual(far.arts, ['3d'], '지시된 것만 낸다');
  assert.deepEqual(far.mentioned.arts.sort(), ['14e', '3d'], '언급은 따로 센다');

  /* ⚠️★**한 절에 둘이 붙어 있으면 번진다** — 창(60자)이 옆 동사를 문다.
   *   ★**한계를 「없는 것」처럼 두지 않는다**: 실물에서도 났다(`0078`/`14c-2` 는
   *   「등재만」인데 옆 동사 때문에 걸려 **오탐**으로 등재했다).
   *   ⇒ 그래서 이 검사는 **경고**이고, `CONFIRMED` 가 읽어서 가른다. */
  const near = conditionTargets('`14e` 는 등재만 하고 `3d` 에 얹어라');
  assert.deepEqual(near.arts.sort(), ['14e', '3d'],
    '가까이 붙으면 둘 다 지시로 잡힌다 — 이것이 이 어림의 알려진 한계다');
});

test('O7 ★★소급 — 회차 전건에서 몇 건인가(조건 3ⓑ)', () => {
  const rows = sweep(WAVE_ARTBOARDS);
  assert.ok(rows.length > 30, `훑은 발주 ${rows.length} — 범위가 줄었다`);
  const hits = rows.filter((r) => r.rows.length);
  /* ★감독 예상 「나」는 **소급 3 이상**(`0072`·`0086` 포함)이었다. 실측은 그보다 많다.
   *   ⚠️ 절대수를 잠그면 **발주가 늘 때마다 깨진다** — `0086` 규율대로 **바닥만** 둔다. */
  assert.ok(hits.length >= 3, `충돌 회차 ${hits.length} — 3 미만이면 예상 「나」가 반증된다`);
  assert.ok(hits.some((h) => h.seq === 86), '`0086` 실물이 안 잡히면 검출기가 죽은 것이다');
});

test('O8 ★읽어서 확인한 것과 못 본 형태를 둘 다 적는다', () => {
  assert.ok(CONFIRMED.length >= 4);
  for (const c of CONFIRMED) {
    /* ★어휘는 **정본에서 가져온다**(손으로 베낀 목록이 `실물(미실행)` 에서 썩었다 — 2026-08-25). */
    assert.ok(VERDICTS.includes(c.verdict), `${c.target}: ${c.verdict}`);
    assert.ok(c.why && c.why.length > 20, `${c.target}: 사유가 없다`);
  }
  // ★**「미확인」을 「오탐」으로 적지 않는다** — 안 본 것을 봤다고 하면 그게 더 나쁘다.
  assert.ok(CONFIRMED.some((c) => c.verdict === '미확인'), '전부 확인했다고 적으면 그게 거짓이다');
  // ★★소급에서 **우리가 넘은 것**이 하나 나왔다 — 그 사실을 지우지 않는다.
  assert.ok(CONFIRMED.some((c) => c.verdict === '실물(넘었다)'),
    '`0082`/`14c-2` 를 지우면 「우리는 한 번도 안 넘었다」가 된다');
  assert.ok(BLIND.length >= 3, '자동으로 못 보는 형태를 안 적으면 「0 이면 없다」로 읽힌다');
});
