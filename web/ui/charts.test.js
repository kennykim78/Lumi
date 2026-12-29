/**
 * charts.test.js — 순수 SVG 프리미티브 계약(무DOM · node --test).
 * 입력→SVG 문자열 계약: <svg 시작·role="img"·전달 aria-label·인라인 hex 0·결정론·경계 graceful.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  sortedBars, elementWheel, sparkline, seatingRing, elementDiagram, givingArrows,
  valueBars, dayColumns, needCells, stepStair, nineCells, starCells, prepSteps,
} from './charts.js';

/* ── 공통 계약 헬퍼 ── */
function assertSvgShell(svg, aria, { expectTokens = true } = {}) {
  assert.ok(typeof svg === 'string', 'string 반환');
  assert.ok(svg.startsWith('<svg'), '<svg 로 시작');
  assert.ok(svg.trimEnd().endsWith('</svg>'), '</svg> 로 종료');
  assert.match(svg, /role="img"/, 'role="img" 포함');
  assert.ok(svg.includes(`aria-label="${aria}"`), '전달한 aria-label 포함');
  assert.ok(!svg.includes('fill="#'), '인라인 hex(fill="#") 0');
  assert.ok(!svg.includes('stroke="#'), '인라인 hex(stroke="#") 0');
  if (expectTokens) assert.ok(svg.includes('var(--'), '토큰 CSS 변수 사용');
}

/* ════════════════════════ sortedBars ════════════════════════ */

test('sortedBars: shell·aria·토큰·hex0', () => {
  const svg = sortedBars({
    items: [
      { label: '흐름 신호', direction: 'down' },
      { label: '케미 신호', direction: 'up' },
      { label: '보완 신호', direction: 'flat' },
    ],
    ariaLabel: '5축 요약',
  });
  assertSvgShell(svg, '5축 요약');
});

test('sortedBars: 방향 강→약 정렬(up 먼저·down 나중)', () => {
  const svg = sortedBars({
    items: [
      { label: 'D', direction: 'down' },
      { label: 'U', direction: 'up' },
      { label: 'F', direction: 'flat' },
    ],
    ariaLabel: 'a',
  });
  // 렌더 순서 = 라벨 등장 순서.
  const iU = svg.indexOf('>U<');
  const iF = svg.indexOf('>F<');
  const iD = svg.indexOf('>D<');
  assert.ok(iU > -1 && iF > -1 && iD > -1, '세 라벨 모두 렌더');
  assert.ok(iU < iF && iF < iD, 'up→flat→down 순서');
});

test('sortedBars: 방향 기호 ▲■▼ 텍스트 병기', () => {
  const svg = sortedBars({
    items: [
      { label: 'a', direction: 'up' },
      { label: 'b', direction: 'flat' },
      { label: 'c', direction: 'down' },
    ],
    ariaLabel: 'x',
  });
  assert.ok(svg.includes('▲'), 'up ▲');
  assert.ok(svg.includes('■'), 'flat ■');
  assert.ok(svg.includes('▼'), 'down ▼');
});

test('sortedBars: 행 수 = items 수 · keyLabel 각주', () => {
  const svg = sortedBars({
    items: [
      { label: 'a', direction: 'up', keyLabel: '삼합' },
      { label: 'b', direction: 'down' },
    ],
    ariaLabel: 'x',
  });
  // 막대(방향 색 채움 rect)는 행당 1개.
  const bars = svg.match(/fill="var\(--chart-bar-(good|mid|caution)\)"/g) || [];
  assert.equal(bars.length, 2, '행당 방향 막대 1개');
  assert.ok(svg.includes('삼합'), 'keyLabel 각주 병기');
});

test('sortedBars: 안정정렬(동일 방향은 입력 순서 유지)', () => {
  const svg = sortedBars({
    items: [
      { label: 'A', direction: 'up' },
      { label: 'B', direction: 'up' },
      { label: 'C', direction: 'up' },
    ],
    ariaLabel: 'x',
  });
  const iA = svg.indexOf('>A<');
  const iB = svg.indexOf('>B<');
  const iC = svg.indexOf('>C<');
  assert.ok(iA < iB && iB < iC, '입력 순서 보존');
});

test('sortedBars: 빈 배열 graceful(크래시0·min-height 96)', () => {
  const svg = sortedBars({ items: [], ariaLabel: 'empty' });
  assertSvgShell(svg, 'empty', { expectTokens: false });
  assert.match(svg, /height="96"/, '빈 입력도 최소 높이 96');
});

test('sortedBars: 결정론(같은 입력→같은 출력)', () => {
  const args = { items: [{ label: 'a', direction: 'up' }], ariaLabel: 'z' };
  assert.deepEqual(sortedBars(args), sortedBars({ ...args, items: [...args.items] }));
});

/* ════════════════════════ elementWheel ════════════════════════ */

test('elementWheel: shell·aria·토큰·hex0', () => {
  const svg = elementWheel({
    counts: { wood: 2, fire: 1, earth: 3, metal: 1, water: 1 },
    ariaLabel: '오행 밸런스',
  });
  assertSvgShell(svg, '오행 밸런스');
});

test('elementWheel: 5분할(세그먼트 path 5개)', () => {
  const svg = elementWheel({
    counts: { wood: 1, fire: 1, earth: 1, metal: 1, water: 1 },
    ariaLabel: 'x',
  });
  const segs = svg.match(/<path d="M [\d.]+ [\d.]+ A/g) || [];
  assert.equal(segs.length, 5, '5분할 도넛');
});

test('elementWheel: counts 수치 병기 + 합 반영', () => {
  const svg = elementWheel({
    counts: { wood: 2, fire: 4, earth: 3, metal: 1, water: 5 },
    ariaLabel: 'x',
  });
  // 각 보유량 텍스트 병기.
  for (const v of ['2', '4', '3', '1', '5']) {
    assert.ok(svg.includes(`>${v}</text>`), `수치 ${v} 병기`);
  }
  // 중앙 합계(2+4+3+1+5=15) 반영.
  assert.ok(svg.includes('>15</text>'), '합계 15 반영');
});

test('elementWheel: 라벨 인자 주입(호출자 로케일 해소)', () => {
  const svg = elementWheel({
    counts: { wood: 1, fire: 0, earth: 0, metal: 0, water: 0 },
    labels: { wood: '목', fire: '화', earth: '토', metal: '금', water: '수' },
    ariaLabel: 'x',
  });
  assert.ok(svg.includes('목'), '주입 라벨 렌더');
});

test('elementWheel: only the earth label sits 2 lower, inside the ring', () => {
  const labels = { wood: '목', fire: '화', earth: '토', metal: '금', water: '수' };
  const svg = elementWheel({ counts: { wood: 1, fire: 1, earth: 1, metal: 1, water: 1 }, labels, ariaLabel: 'x' });
  // each label is drawn 14 above its number; the earth label (top left) is 12 above
  const gaps = [...svg.matchAll(/y="([\d.]+)"[^>]*>(목|화|토|금|수)<\/text><text[^>]*?y="([\d.]+)"/g)]
    .map(m => [m[2], Math.round((m[3] - m[1]) * 10) / 10]);
  assert.deepEqual(gaps, [['목', 14], ['화', 14], ['토', 12], ['금', 14], ['수', 14]]);
});

test('elementWheel: no attribute is glued to the one before it (valid XML)', () => {
  const svg = elementWheel({ counts: { wood: 1, earth: 1 }, labels: { wood: '목', earth: '토' }, ariaLabel: 'x' });
  for (const [tag] of svg.matchAll(/<[a-z][^>]*>/gi)) {
    assert.ok(!/="[^"]*"[^\s/>]/.test(tag.replace(/="[^"]*"(?=[\s/>])/g, '=""')), tag);
  }
});

test('elementWheel: 전부 0 graceful(크래시0)', () => {
  const svg = elementWheel({
    counts: { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 },
    ariaLabel: 'zero',
  });
  assertSvgShell(svg, 'zero');
  assert.ok(svg.includes('>0</text>'), '합계 0 표기');
});

test('elementWheel: 결정론', () => {
  const a = { counts: { wood: 3, fire: 2, earth: 1, metal: 1, water: 2 }, ariaLabel: 'z' };
  assert.equal(
    elementWheel(a),
    elementWheel({ counts: { ...a.counts }, ariaLabel: 'z' }),
  );
});

/* ════════════════════════ sparkline ════════════════════════ */

test('sparkline: shell·aria·토큰·hex0', () => {
  const svg = sparkline({
    points: [{ value: 40 }, { value: 62 }, { value: 55 }, { value: 78 }],
    ariaLabel: '7일 추이',
  });
  assertSvgShell(svg, '7일 추이');
});

test('sparkline: 곡선 path 존재 + highlight 노드', () => {
  const svg = sparkline({
    points: [{ value: 30 }, { value: 70 }, { value: 50 }],
    ariaLabel: 'x',
  });
  assert.match(svg, /<path d="M /, '곡선 path 존재');
  assert.match(svg, /<circle[^>]*fill="var\(--color-primary\)"/, 'primary 현재점 노드');
});

test('sparkline: 최고/최저 수치 병기', () => {
  const svg = sparkline({
    points: [{ value: 20 }, { value: 90 }, { value: 55 }],
    ariaLabel: 'x',
  });
  assert.ok(svg.includes('>90</text>'), '최고 90 병기');
  assert.ok(svg.includes('>20</text>'), '최저 20 병기');
});

test('sparkline: highlightLast=false → 노드 없음', () => {
  const svg = sparkline({
    points: [{ value: 10 }, { value: 20 }],
    ariaLabel: 'x',
    highlightLast: false,
  });
  assert.ok(!svg.includes('<circle'), 'highlight 미강조 시 노드 없음');
});

test('sparkline: 단일 점 graceful(곡선 없이 노드)', () => {
  const svg = sparkline({ points: [{ value: 50 }], ariaLabel: 'one' });
  assertSvgShell(svg, 'one');
  assert.ok(!svg.includes('<path'), '단일 점은 곡선 없음');
  assert.ok(svg.includes('<circle'), '단일 점 노드');
});

test('sparkline: 빈 배열 graceful(크래시0·min 40×96)', () => {
  const svg = sparkline({ points: [], ariaLabel: 'empty' });
  assertSvgShell(svg, 'empty', { expectTokens: false });
  assert.match(svg, /width="240"/);
  assert.match(svg, /height="64"/);
});

test('sparkline: 최소 크기 하한(40×96) 강제', () => {
  const svg = sparkline({ points: [{ value: 1 }, { value: 2 }], ariaLabel: 'x', width: 10, height: 10 });
  assert.match(svg, /width="96"/, '폭 하한 96');
  assert.match(svg, /height="40"/, '높이 하한 40');
});

test('sparkline: 결정론', () => {
  const a = { points: [{ value: 33 }, { value: 66 }, { value: 44 }], ariaLabel: 'z' };
  assert.equal(
    sparkline(a),
    sparkline({ points: a.points.map((p) => ({ ...p })), ariaLabel: 'z' }),
  );
});

/* ════════════════════════ seatingRing(모임 전속) ════════════════════════ */

test('seatingRing: shell·aria·토큰·hex0', () => {
  const svg = seatingRing({
    seats: [{ label: '가' }, { label: '나' }, { label: '다' }],
    ariaLabel: '원형 좌석 배치',
  });
  assertSvgShell(svg, '원형 좌석 배치');
});

test('seatingRing: 첫글자 아바타 = 좌석 수 + 표시명 첫글자 병기(콤프 3d)', () => {
  const svg = seatingRing({
    seats: [{ label: '민수' }, { label: '지훈' }, { label: '예나' }, { label: '태호' }],
    ariaLabel: 'x',
  });
  const badges = svg.match(/<circle[^>]*r="18"/g) || [];
  assert.equal(badges.length, 4, '좌석 수만큼 아바타 배지');
  for (const ch of ['민', '지', '예', '태']) {
    assert.ok(svg.includes(`>${ch}</text>`), `표시명 첫글자 ${ch} 병기`);
  }
});

test('seatingRing: 강조 페어 = good 톤 아바타 + 강조 간선(highlight.seats)', () => {
  const svg = seatingRing({
    seats: [{ label: '민수' }, { label: '지훈' }, { label: '예나' }, { label: '태호' }],
    ariaLabel: 'x',
    highlight: { seats: [0, 1] },
  });
  // 강조 간선(good-fg line) 1개.
  assert.match(svg, /<line[^>]*stroke="var\(--token-good-fg\)"/, '강조 인접 간선');
  // 강조 좌석 = good-bg 아바타(2개), 비강조 = surface-alt.
  const goodAvatars = svg.match(/<circle[^>]*fill="var\(--token-good-bg\)"/g) || [];
  assert.equal(goodAvatars.length, 2, '강조 좌석 2개 good 톤');
});

test('seatingRing: highlight 없으면 강조 간선 없음(하위호환)', () => {
  const svg = seatingRing({
    seats: [{ label: 'A' }, { label: 'B' }, { label: 'C' }],
    ariaLabel: 'x',
  });
  assert.ok(!svg.includes('<line'), '강조 간선 없음');
});

test('seatingRing: 표시명 렌더 · 인접 폐곡선(polygon)', () => {
  const svg = seatingRing({
    seats: [{ label: '민수' }, { label: '지영' }, { label: '태호' }],
    ariaLabel: 'x',
  });
  assert.ok(svg.includes('민수') && svg.includes('지영') && svg.includes('태호'), '표시명 3개 렌더');
  assert.match(svg, /<polygon points="[^"]+" fill="none" stroke="var\(--color-border\)"/, '원형 인접 폐곡선');
});

test('seatingRing: 표시명 XML 이스케이프', () => {
  const svg = seatingRing({ seats: [{ label: 'A&B' }, { label: '<X>' }], ariaLabel: 'x' });
  assert.ok(svg.includes('A&amp;B') && svg.includes('&lt;X&gt;'), '특수문자 이스케이프');
});

test('seatingRing: 1좌석 graceful(빈 셸·링 없음·크래시0)', () => {
  const svg = seatingRing({ seats: [{ label: '혼자' }], ariaLabel: 'one' });
  assertSvgShell(svg, 'one', { expectTokens: false });
  assert.ok(!svg.includes('<polygon'), '1좌석은 인접 폐곡선 없음');
  assert.ok(!svg.includes('<circle'), '1좌석은 배지 없음');
});

test('seatingRing: 빈 배열 graceful(크래시0·기본 정사각 240)', () => {
  const svg = seatingRing({ seats: [], ariaLabel: 'empty' });
  assertSvgShell(svg, 'empty', { expectTokens: false });
  assert.match(svg, /width="240"/, '기본 정사각 변 240');
  assert.match(svg, /height="240"/);
});

test('seatingRing: size 하한 200 강제', () => {
  const svg = seatingRing({ seats: [{ label: 'a' }, { label: 'b' }], ariaLabel: 'x', size: 10 });
  assert.match(svg, /width="200"/, '정사각 변 하한 200');
  assert.match(svg, /height="200"/);
});

test('seatingRing: 결정론(같은 입력→같은 출력)', () => {
  const a = { seats: [{ label: 'a' }, { label: 'b' }, { label: 'c' }], ariaLabel: 'z' };
  assert.equal(
    seatingRing(a),
    seatingRing({ seats: a.seats.map((s) => ({ ...s })), ariaLabel: 'z' }),
  );
});

/* ════════════════════════ elementDiagram(리포트 전속) ════════════════════════ */

test('elementDiagram: shell·aria·토큰·hex0', () => {
  const svg = elementDiagram({
    aToB: 'generate',
    bToA: 'generate',
    labels: { a: '목', b: '화', aToB: '북돋는 흐름', bToA: '북돋는 흐름' },
    ariaLabel: '오행 관계',
  });
  assertSvgShell(svg, '오행 관계');
});

test('elementDiagram: 2노드 라벨(A·B 원소) 렌더', () => {
  const svg = elementDiagram({
    aToB: 'control',
    bToA: 'control',
    labels: { a: '수', b: '화', aToB: '밀당', bToA: '밀당' },
    ariaLabel: 'x',
  });
  assert.ok(svg.includes('>수</text>'), 'A 원소 노드 라벨');
  assert.ok(svg.includes('>화</text>'), 'B 원소 노드 라벨');
  // 2노드 = 원(circle) 2개 이상(노드 + 화살촉 polygon 은 별개).
  const circles = svg.match(/<circle /g) || [];
  assert.equal(circles.length, 2, '노드 원 2개');
});

test('elementDiagram: 관계 라벨 텍스트 병기(색 단독 금지·계약 5)', () => {
  const svg = elementDiagram({
    aToB: 'generate',
    bToA: 'control',
    labels: { a: '목', b: '토', aToB: '북돋음', bToA: '누름' },
    ariaLabel: 'x',
  });
  assert.ok(svg.includes('북돋음'), 'aToB 관계 라벨 병기');
  assert.ok(svg.includes('누름'), 'bToA 관계 라벨 병기');
  // 방향 화살촉 2개(polygon).
  const heads = svg.match(/<polygon /g) || [];
  assert.equal(heads.length, 2, '방향 화살촉 2개(A→B·B→A)');
});

test('elementDiagram: relation→색 토큰 매핑(generate=good·control=caution·same=primary)', () => {
  const gen = elementDiagram({ aToB: 'generate', bToA: 'generate', ariaLabel: 'x' });
  assert.ok(gen.includes('var(--token-good-fg)'), 'generate=good 토큰');
  const ctl = elementDiagram({ aToB: 'control', bToA: 'control', ariaLabel: 'x' });
  assert.ok(ctl.includes('var(--token-caution-fg)'), 'control=caution 토큰');
  const same = elementDiagram({ aToB: 'same', bToA: 'same', ariaLabel: 'x' });
  assert.ok(same.includes('var(--color-primary)'), 'same=primary 토큰');
});

test('elementDiagram: neutral/미상 graceful(크래시0·muted)', () => {
  const svg = elementDiagram({ ariaLabel: 'empty' }); // aToB/bToA 미상 → neutral
  assertSvgShell(svg, 'empty');
  assert.ok(svg.includes('var(--color-text-muted)'), '미상 → neutral muted 토큰');
});

test('elementDiagram: 라벨 XML 이스케이프', () => {
  const svg = elementDiagram({
    aToB: 'same', bToA: 'same',
    labels: { a: 'A&B', b: '<X>', aToB: 'r&r', bToA: 's' },
    ariaLabel: 'x',
  });
  assert.ok(svg.includes('A&amp;B') && svg.includes('&lt;X&gt;'), '노드 라벨 이스케이프');
  assert.ok(svg.includes('r&amp;r'), '관계 라벨 이스케이프');
});

test('elementDiagram: 결정론(같은 입력→같은 출력)', () => {
  const a = { aToB: 'generate', bToA: 'control', labels: { a: '목', b: '금' }, ariaLabel: 'z' };
  assert.equal(elementDiagram(a), elementDiagram({ ...a, labels: { ...a.labels } }));
});

/* ════════════════════════ givingArrows ════════════════════════ */

const give = (l, r, names = ['준호', '민지']) => givingArrows({
  left: { name: names[0], value: l, label: 'L-label' }, right: { name: names[1], value: r, label: 'R-label' }, ariaLabel: 'A',
});

test('givingArrows: shell, and the two arrows of the approved mock (+3 good, -1 caution)', () => {
  const svg = give(3, -1);
  assertSvgShell(svg, 'A');
  assert.match(svg, /viewBox="0 0 286 116"/);
  const drawn = svg.replace(/<\/?g[^>]*>/g, ''); // without the motion groups
  assert.ok(drawn.includes('<rect x="62" y="35" width="148" height="14" fill="var(--token-good-fg)"/><path d="M209 29L224 42L209 55Z"'));
  assert.ok(drawn.includes('<rect x="76" y="73" width="148" height="6" fill="var(--token-caution-fg)"/><path d="M77 67L62 76L77 85Z"'));
  assert.ok(svg.indexOf('L-label') < svg.indexOf('R-label'));
});

test('givingArrows: no arrow for zero or a missing value; long names are cut; labels are escaped', () => {
  assert.doesNotMatch(give(0, null), /<path/);
  const long = give(1, 1, ['세상에서제일착한우리언니', 'ab']);
  assert.match(long, />세상에서<\/text>[\s\S]*>제일착한<\/text>[\s\S]*>우리언니<\/text>/);
  assert.match(give(1, 1, ['가나다라마바사아자차카타파', 'ab']), />자차카…<\/text>/);
  assert.match(givingArrows({ left: { name: '<a', value: 1, label: '"' }, ariaLabel: 'A' }), /&lt;a[\s\S]*&quot;/);
});

/* ════════════════════════ result charts (mock 2026-12-23-2200) ════════════════════════ */

// Words below are the mock's sample text, used as fixtures only.
const bar = (value, max = 4, valueText = 'v') => ({ label: 'row', value, max, valueText });

test('valueBars: the mock geometry for -2 and +2 of 2', () => {
  const svg = valueBars({ rows: [bar(-2, 2, '−2'), bar(2, 2, '+2')], cautionLabel: 'c', goodLabel: 'g', ariaLabel: 'A' });
  assertSvgShell(svg, 'A');
  assert.match(svg, /viewBox="0 0 286 88"/);
  assert.ok(svg.includes('<rect x="72" y="4" width="88" height="20" rx="6" fill="var(--token-caution-fg)"/>'));
  assert.ok(svg.includes('<rect x="160" y="38" width="88" height="20" rx="6" fill="var(--token-good-fg)"/>'));
});

test('valueBars: three rows of 4; 0 is a dot; a missing value draws no row', () => {
  const svg = valueBars({ rows: [bar(0), bar(-1), bar(2)], ariaLabel: 'A' });
  assert.match(svg, /viewBox="0 0 286 122"/);
  assert.ok(svg.includes('<circle cx="160" cy="14" r="6" fill="var(--token-mid-fg)"/>'));
  assert.ok(svg.includes('x="138" y="38" width="22"') && svg.includes('x="160" y="72" width="44"'));
  assert.doesNotMatch(valueBars({ rows: [bar(null), bar(1)], ariaLabel: 'A' }), /<circle/);
  assert.equal(valueBars({ rows: [bar(null), bar(undefined)], ariaLabel: 'A' }), '');
});

test('dayColumns: above and below 0, today marked, missing day has no mark', () => {
  const days = [0, -3, 0, 3, null, 0, 2].map((value, i) => ({ value, valueText: `t${i}`, date: `d${i}`, day: 'w', today: i === 0 }));
  const svg = dayColumns({ days, ariaLabel: 'A' });
  assertSvgShell(svg, 'A');
  assert.match(svg, /viewBox="0 0 286 174"/);
  assert.ok(svg.includes('y="66" width="22" height="39" rx="6" fill="var(--token-caution-fg)"'));
  assert.ok(svg.includes('y="27" width="22" height="39" rx="6" fill="var(--token-good-fg)"'));
  assert.equal(svg.match(/var\(--v2-accent-soft\)/g).length, 1);
  assert.equal(svg.match(/<circle/g).length, 3);
  assert.doesNotMatch(svg, />t4</);
  assert.equal(dayColumns({ days: [{ value: null }], ariaLabel: 'A' }), '');
});

/** Mock 2, 3, 5 are grids: a narrow screen makes the cells narrower and never scales height or letters. */
function assertFixedHeight(svg, h) {
  assert.ok(svg.includes(`width="286" height="${h}"`) && svg.includes(`width:100%;height:${h}px;`));
  assert.doesNotMatch(svg, /max-width|viewBox/); // approved charts page: the cells run over the whole card
}

test('needCells: 6 or 8 cells, a real 0 shows empty cells, missing draws nothing', () => {
  const filled = [{ element: 'fire', label: '불' }, { element: 'metal', label: '금' }];
  const six = needCells({ filled, total: 6, ariaLabel: 'A' });
  assertSvgShell(six, 'A');
  // Approved charts page section 5: these cells sit on the same edges as the text, over the whole card.
  assert.ok(six.includes('width:100%;height:36px;'));
  assert.doesNotMatch(six, /max-width|viewBox/);
  assert.equal(six.match(/<rect/g).length, 6);
  assert.equal(six.match(/stroke-dasharray/g).length, 4);
  assert.ok(six.includes('var(--element-fire-text)') && six.includes('var(--element-metal-text)'));
  assert.equal(needCells({ filled: [], total: 8, ariaLabel: 'A' }).match(/stroke-dasharray/g).length, 8);
  assert.equal(needCells({ total: 6, ariaLabel: 'A' }), '');
  assert.equal(needCells({ filled, ariaLabel: 'A' }), '');
});

const stair = (from, to) => stepStair({ stepLabels: ['a', 'b', 'c', 'd', 'e'], from, to, moveLabel: 'MOVE', ariaLabel: 'A' });

test('stepStair: staying and one step up are the mock shapes', () => {
  const stay = stair(1, 1);
  assertSvgShell(stay, 'A');
  assert.match(stay, /viewBox="0 0 286 142"/);
  assert.ok(stay.includes('<circle cx="85.8" cy="73" r="8"') && stay.includes('x="85.8" y="57"'));
  assert.doesNotMatch(stay, /<path/);
  const up = stair(1, 2);
  assert.ok(up.includes('<circle cx="85.8" cy="73" r="7"'));
  assert.ok(up.includes('<circle cx="143" cy="60" r="8"'));
  assert.ok(up.includes('d="M85.8 61Q108.4 30 133 43"') && up.includes('d="M130 37L141 49L127 50Z"'));
  assert.match(stair(3, 2), /<path d="M200\.2 /);
});

test('stepStair: no `to` draws nothing, no `from` draws no move', () => {
  assert.equal(stair(1, null), '');
  assert.equal(stair(1, 5), '');
  const only = stair(null, 2);
  assert.doesNotMatch(only, /<path|MOVE/);
});

test('nineCells: two people; 11, 22 and a missing value get no cell', () => {
  const two = nineCells({ people: [{ value: 3, label: 'me' }, { value: 1, label: 'you' }], ariaLabel: 'A' });
  assertSvgShell(two, 'A');
  assertFixedHeight(two, 56);
  assert.equal(two.match(/<rect/g).length, 9);
  assert.ok(two.includes('var(--v2-accent-ink)') && two.includes('var(--v2-board-ink)'));
  const one = nineCells({ people: [{ value: 11, label: 'me' }, { value: 1, label: 'you' }], ariaLabel: 'A' });
  assert.ok(!one.includes('>me<') && !one.includes('var(--v2-accent-ink)'));
  assert.equal(nineCells({ people: [{ value: 22, label: 'a' }, { value: null, label: 'b' }], ariaLabel: 'A' }), '');
  const same = nineCells({ people: [{ value: 5, label: 'me' }, { value: 5, label: 'you' }], ariaLabel: 'A' });
  assertFixedHeight(same, 72);
  assert.ok(same.includes('y="54"') && same.includes('y="70"'));
});

const starNames = { fire: 'F', earth: 'E', air: 'W', water: 'V' };

test('starCells: the person cell is filled, wind is navy, missing draws nothing', () => {
  const svg = starCells({ names: starNames, marks: [{ element: 'air', lines: ['sign'] }], ariaLabel: 'A' });
  assertSvgShell(svg, 'A');
  assertFixedHeight(svg, 160);
  assert.equal(svg.match(/var\(--v2-board-ink\)/g).length, 1);
  assert.equal(svg.match(/stroke="var\(--v2-line-default\)"/g).length, 3);
  const both = starCells({ names: starNames, marks: [{ element: 'fire', lines: ['a', 'b'] }, { element: 'fire', lines: ['c', 'd'] }], ariaLabel: 'A' });
  assertFixedHeight(both, 191.2);
  assert.equal(starCells({ names: starNames, marks: [{ element: null, lines: ['x'] }], ariaLabel: 'A' }), '');
});

test('prepSteps: numbered steps with a line between them, text escaped, empty draws nothing', () => {
  const html = prepSteps({ steps: [{ title: '<t>', text: 'one' }, {}, { title: 'u', text: 'two' }], ariaLabel: 'A' });
  assert.match(html, /^<ol class="lumi-chart" aria-label="A"/);
  assert.equal(html.match(/<li /g).length, 2);
  assert.equal(html.match(/<span /g).length, 1);
  assert.ok(html.includes('&lt;t&gt;') && !html.includes('#'));
  assert.equal(prepSteps({ steps: [], ariaLabel: 'A' }), '');
});

