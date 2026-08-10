/**
 * CW-C W-B · C-2 근거 리졸버 유닛 — "왜? 접기가 죽은 UI 가 아님"을 잠근다.
 *
 * 잠그는 것:
 *   · 셀에 reason 이 있으면 **그 값 그대로**(팩이 근거의 진실원)
 *   · 총운 2파트 조립(observe 셀 + advise 셀)에서도 관찰부로 근거를 복원한다
 *   · 미등록 문장은 엔진 신호 우선순위로 폴백(칩 > 개인일 > 시간대 > 오행) — 결정론
 *   · 2인 표면은 relationAxes 의 **중립 아닌 첫 축**을 근거로 삼는다(전 축 중립 → distance)
 *   · 반환값은 언제나 GUIDE §6 10종 안(팩 why.<source> 를 반드시 열 수 있다)
 *
 * ★ 실팩 교차검증: content/ko/fortune.json 의 실제 reason 보유 셀로 왕복(round-trip)한다 —
 *   목 데이터만 쓰면 조립 규칙이 바뀌었을 때 이 테스트가 못 잡는다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  REASON_SOURCES,
  BOARD_REASON_SOURCE,
  buildCellReasonIndex,
  reasonOfText,
  soloReasonSource,
  pairReasonSource,
} from './reasonSource.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));

/* ── 역인덱스 ───────────────────────────────────────────────────────────── */

test('buildCellReasonIndex — reason 보유 셀만 색인 · 긴 텍스트 우선 정렬', () => {
  const idx = buildCellReasonIndex([
    { text: '짧다', reason: 'date' },
    { text: '짧다 그리고 더 길다', reason: 'element' },
    { text: 'reason 없는 레거시 셀' }, // 색인 대상 아님
    { text: '알 수 없는 소스', reason: 'nonsense' }, // 10종 밖 → 무시
  ]);
  assert.equal(idx.entries.length, 2);
  assert.ok(idx.entries[0].text.length >= idx.entries[1].text.length, '길이 내림차순');
  // 긴 문장이 먼저 매칭돼야 짧은 조각이 가로채지 않는다.
  assert.equal(reasonOfText(idx, '짧다 그리고 더 길다'), 'element');
});

test('reasonOfText — 미등록 문장·빈 입력은 null(호출부가 폴백)', () => {
  const idx = buildCellReasonIndex([{ text: '등록된 문장', reason: 'hour' }]);
  assert.equal(reasonOfText(idx, '없는 문장'), null);
  assert.equal(reasonOfText(idx, ''), null);
  assert.equal(reasonOfText(null, '등록된 문장'), null);
});

test('reasonOfText — 총운 2파트 조립(observe+advise)에서도 관찰부로 복원', () => {
  const idx = buildCellReasonIndex([
    {
      text: '관찰 문장입니다. 행동 문장입니다.',
      observe: '관찰 문장입니다.',
      advise: '행동 문장입니다.',
      reason: 'biorhythm',
    },
    { text: '다른 셀', observe: '다른 관찰.', advise: '다른 행동.', reason: 'date' },
  ]);
  // 실제 렌더 문장 = A 셀 observe + B 셀 advise(서로 다른 셀에서 조립될 수 있다).
  assert.equal(reasonOfText(idx, '관찰 문장입니다. 다른 행동.'), 'biorhythm');
});

test('★관찰부 우선 — 행동부(advise)가 관찰의 근거를 참칭하지 않는다', () => {
  // 실측 사고: 레거시 관찰부(reason 없음) + 신규 행동부(reason element) 조합에서 **행동부**가
  //   매칭돼 근거가 element 로 잡혔다. 근거("무엇을 봤나")는 관찰 문장에만 있어야 한다.
  const idx = buildCellReasonIndex([
    { text: '관찰A. 행동A.', observe: '관찰A.', advise: '행동A.', reason: 'date' },
    { text: '관찰B. 행동B 아주 아주 긴 문장.', observe: '관찰B.', advise: '행동B 아주 아주 긴 문장.', reason: 'element' },
  ]);
  // 관찰A(짧음) + 행동B(김) → 길이로는 행동B 가 이기지만, 계층상 관찰A 가 이겨야 한다.
  assert.equal(reasonOfText(idx, '관찰A. 행동B 아주 아주 긴 문장.'), 'date');
  // 관찰부가 하나도 안 맞을 때만 행동부 폴백(정보를 버리지는 않는다).
  assert.equal(reasonOfText(idx, '레거시 관찰문. 행동B 아주 아주 긴 문장.'), 'element');
});

test('★loadFortunePack 래퍼 shape 도 색인된다(빈 인덱스 사고 회귀 가드)', () => {
  // 실측 사고: 호출부가 loadFortunePack 결과({fragments:[...]})를 넘기자 배열이 아니라서
  //   인덱스가 조용히 비었고, 6표면 전부가 폴백 근거(numerology)로 떨어졌다. 에러 0 · 화면 정상 —
  //   그래서 테스트로만 잡힌다.
  const cells = [{ text: '래퍼 셀 문장', reason: 'zodiac' }];
  const fromArray = buildCellReasonIndex(cells);
  const fromWrapper = buildCellReasonIndex({ fragments: cells, actions: [], lucky: {} });
  assert.deepEqual(fromWrapper, fromArray);
  assert.equal(reasonOfText(fromWrapper, '래퍼 셀 문장'), 'zodiac');
  // 알 수 없는 shape 은 빈 인덱스(크래시 0).
  assert.deepEqual(buildCellReasonIndex(null).entries, []);
  assert.deepEqual(buildCellReasonIndex({}).entries, []);
});

test('★실팩 왕복 — content/ko/fortune.json 의 reason 보유 셀이 전부 복원된다', () => {
  const pack = readJson('content/ko/fortune.json');
  const withReason = pack.filter((c) => c && c.reason);
  assert.ok(withReason.length > 0, '실팩에 reason 보유 셀이 있어야 이 검증이 의미가 있다');
  const idx = buildCellReasonIndex(pack);
  for (const cell of withReason) {
    // 화면에 렌더되는 문장(text) 으로 조회 → 그 셀의 reason 이 나와야 한다.
    const got = reasonOfText(idx, cell.text);
    assert.ok(got, `복원 실패: ${cell.id}`);
    assert.ok(REASON_SOURCES.includes(got), `10종 밖: ${got}`);
  }
});

/* ── 솔로 폴백 우선순위 ─────────────────────────────────────────────────── */

/**
 * ★ 2026-08-07 계약 변경 — 이 테스트는 **원래 `hasContext: true` 에서도 셀 값이 이긴다**를
 *   잠그고 있었다. Context 를 셀보다 위로 올리면서 그 단언이 무효가 됐다.
 *   **지우지 않고 의도를 좁혀 다시 잠근다** — 셀 값은 여전히 `recent`·`personalDay`·
 *   `timelineSlot`·`element` 를 전부 이긴다. **이제 context 만 예외다.**
 *   (context 우선 자체는 아래 「context 는 셀 역인덱스보다 우선한다」가 잠근다.)
 */
test('soloReasonSource — 셀 reason 이 있으면 폴백 신호를 무시한다(context 제외)', () => {
  const idx = buildCellReasonIndex([{ text: '등록 문장', reason: 'numerology' }]);
  const got = soloReasonSource({
    index: idx,
    heroText: '등록 문장',
    personalDay: 7,
    timelineSlot: 'morning',
    recentTrend: 'rising',
  });
  assert.equal(got, 'numerology');
  // 예외는 하나뿐 — 칩을 골랐을 때만 셀 값이 진다.
  assert.equal(soloReasonSource({ index: idx, heroText: '등록 문장', hasContext: true }), 'context');
});

test('soloReasonSource — 미등록이면 칩 > 개인일 > 시간대 > 오행 순', () => {
  const base = { index: null, heroText: '미등록' };
  assert.equal(soloReasonSource({ ...base, hasContext: true, personalDay: 3, timelineSlot: 'noon' }), 'context');
  assert.equal(soloReasonSource({ ...base, personalDay: 3, timelineSlot: 'noon' }), 'numerology');
  assert.equal(soloReasonSource({ ...base, personalDay: null, timelineSlot: 'noon' }), 'hour');
  assert.equal(soloReasonSource({ ...base, personalDay: null, timelineSlot: '' }), 'element');
  assert.equal(soloReasonSource({}), 'element'); // 인자 없음도 크래시 0
});

test('soloReasonSource — 결정론: 같은 입력 반복 호출 = 같은 소스', () => {
  const args = { index: null, heroText: '미등록', personalDay: 5, timelineSlot: 'night' };
  const first = soloReasonSource(args);
  for (let i = 0; i < 5; i += 1) assert.equal(soloReasonSource(args), first);
});

/* ── 2인 표면 ───────────────────────────────────────────────────────────── */

test('pairReasonSource — 중립 아닌 첫 축이 근거(축 순서 고정 = 결정론)', () => {
  const rax = {
    axes: [
      { axis: 'zodiac', key: 'none' }, // 중립 → 건너뜀
      { axis: 'element', key: 'aFeedsB' }, // 첫 비중립
      { axis: 'saju', key: 'complement' },
      { axis: 'star', key: 'synergy' },
    ],
  };
  assert.equal(pairReasonSource(rax), 'element');
});

test('pairReasonSource — 축 매핑(saju→hour · star→zodiac)', () => {
  const only = (axis, key) => pairReasonSource({ axes: [{ axis, key }] });
  assert.equal(only('zodiac', 'samhap'), 'zodiac');
  assert.equal(only('element', 'same'), 'element');
  assert.equal(only('saju', 'amplify'), 'hour');
  assert.equal(only('star', 'tension'), 'zodiac');
});

test('pairReasonSource — 전 축 중립이면 관계 거리(distance)', () => {
  const rax = {
    axes: [
      { axis: 'zodiac', key: 'none' },
      { axis: 'element', key: 'neutral' },
      { axis: 'saju', key: 'neutral' },
      { axis: 'star', key: 'neutral' },
      { axis: 'tarot', key: 'upright' }, // 타로는 근거가 아니라 해석 장치 → 매핑 안 함
    ],
  };
  assert.equal(pairReasonSource(rax), 'distance');
  assert.equal(pairReasonSource(null), 'distance'); // 팩·축 부재도 크래시 0
});

test('pairReasonSource — 챕터(C-5)를 골랐으면 그 선택이 근거(context)', () => {
  const rax = { axes: [{ axis: 'zodiac', key: 'samhap' }] };
  assert.equal(pairReasonSource(rax, true), 'context');
  assert.equal(pairReasonSource(rax, false), 'zodiac');
});

/* ── 계약: 반환값은 언제나 팩을 열 수 있어야 한다 ───────────────────────── */

test('모든 리졸버 반환값이 GUIDE §6 10종 안 · 보드는 combo 고정', () => {
  assert.ok(REASON_SOURCES.includes(BOARD_REASON_SOURCE));
  assert.equal(BOARD_REASON_SOURCE, 'combo');
  const cases = [
    soloReasonSource({}),
    soloReasonSource({ hasContext: true }),
    soloReasonSource({ personalDay: 1 }),
    soloReasonSource({ timelineSlot: 'evening' }),
    pairReasonSource(null),
    pairReasonSource({ axes: [{ axis: 'saju', key: 'complement' }] }),
    pairReasonSource({ axes: [] }, true),
  ];
  for (const c of cases) assert.ok(REASON_SOURCES.includes(c), `10종 밖: ${c}`);
});

/* ══ Context 우선순위 (2026-08-07) ═══════════════════════════════════════════
 * 사용자가 Context 칩을 골라 결과가 **실제로 갈렸으면** 그게 가장 정직한 근거다.
 * 2인(`pairReasonSource`)은 처음부터 그렇게 짜여 있었고 solo 판이 없었다.
 * ★ R1(L1 리드 로테이션) 후 `fromCell` 이 항상 hit 하므로, 이 순서가 아니면 context 축이 죽는다. */

test('context 는 셀 역인덱스보다 우선한다 — 칩을 골랐으면 그게 근거', () => {
  const index = buildCellReasonIndex([{ observe: '오늘은 조용한 하루', reason: 'element' }]);
  assert.equal(
    soloReasonSource({ index, heroText: '오늘은 조용한 하루', hasContext: true }),
    'context',
  );
  // 반증 — 칩을 안 골랐으면 셀 선언이 이긴다(기존 동작 유지)
  assert.equal(
    soloReasonSource({ index, heroText: '오늘은 조용한 하루', hasContext: false }),
    'element',
  );
});

test('context 우선이 나머지 폴백 순서를 바꾸지 않는다', () => {
  const base = { index: null, heroText: '미등록 문장' };
  assert.equal(soloReasonSource({ ...base, recentTrend: 'rising' }), 'recent');
  assert.equal(soloReasonSource({ ...base, personalDay: 5 }), 'numerology');
  assert.equal(soloReasonSource({ ...base, timelineSlot: 'morning' }), 'hour');
  assert.equal(soloReasonSource({ ...base }), 'element');
  // context 는 그 전부를 이긴다
  assert.equal(
    soloReasonSource({ ...base, hasContext: true, recentTrend: 'rising', personalDay: 5, timelineSlot: 'morning' }),
    'context',
  );
});
