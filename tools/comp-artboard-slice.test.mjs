/**
 * `comp-artboard-slice` 테스트 — ★**뮤테이션 대조**(CLAUDE.md 「문자열을 구조로 해석하는 코드」 규율 1).
 * 고치기 전 규칙(「다음 배지까지」)이 **실제로 새는지** 먼저 보이고, 새 규칙이 **0** 인 것을 보인다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { slice, loadLive, ENDED_BY } from './comp-artboard-slice.mjs';

/** 사고의 모양을 그대로 만든 합성 문서 — 아트보드가 **그룹의 마지막**이고 다음 배지는 **다음 그룹 안**이다. */
const DOC = [
  '<section id="turn-13" style="p">',
  '    <!-- 13k 취향 시트 -->',
  '    <div><span id="13k" style="s">13k</span><span>취향 입력 시트</span></div>',
  '    <div>좋아하는 것 두 개만</div>',
  '  </div>',
  '</section>',
  '',
  '<section id="turn-8" style="p">',
  '  <div><div>진입(입력) 화면 · 홈 진입점 5종</div>',
  '  <h2>홈에서 누른 그 카드가 열리는 순간</h2></div>',
  '    <!-- 8a 케미보드 진입 -->',
  '    <div><span id="8a" style="s">8a</span></div>',
  '</section>',
].join('\n');

/** 옛 규칙 — `0055 §A-3` 이 쓴 그것. **이 테스트 안에만 있다**(되살리려는 게 아니라 대조하려는 것). */
const oldSlice = (live, id) => {
  const at = live.indexOf(`id="${id}"`);
  const rest = live.slice(at);
  const m = rest.slice(10).match(/<span id="\d+[a-z]+\d*"/);
  return rest.slice(0, m ? m.index + 10 : rest.length)
    .replace(/<[^>]*>/g, '\n').split('\n').map((s) => s.trim()).filter(Boolean);
};

test('A1 ★뮤테이션 대조 — 옛 규칙은 다음 그룹 머리말을 물고 온다', () => {
  const old = oldSlice(DOC, '13k');
  assert.ok(old.includes('진입(입력) 화면 · 홈 진입점 5종'), '옛 규칙이 안 새면 이 테스트의 전제가 틀린 것이다');
  assert.ok(old.includes('홈에서 누른 그 카드가 열리는 순간'));
  // 새 규칙 — **0**.
  const s = slice(DOC, '13k');
  assert.equal(s.endedBy, ENDED_BY.SECTION_END, '그룹 끝에서 끊어야 한다');
  assert.deepEqual(s.leaked, []);
  assert.ok(!s.lines.some((l) => l.includes('진입(입력)')), `샜다: ${s.lines.join(' | ')}`);
  assert.ok(s.lines.includes('좋아하는 것 두 개만'), '자기 내용은 남아 있어야 한다(좁히다 다 죽이지 않았다)');
});

test('A2 끊는 자리 셋 — 먼저 오는 것에서 끊고 **근거를 적는다**', () => {
  const twoInARow = [
    '    <!-- 14a 3막 -->',
    '    <div><span id="14a">14a</span><span>3막</span></div>',
    '    <div>본문 A</div>',
    '    <!-- 14b 플립 -->',
    '    <div><span id="14b">14b</span></div>',
  ].join('\n');
  const a = slice(twoInARow, '14a');
  assert.equal(a.endedBy, ENDED_BY.NEXT_COMMENT);
  assert.deepEqual(a.leaked, []);
  assert.ok(a.lines.includes('본문 A'));
  assert.ok(!a.lines.includes('14b'));
  // 주석도 그룹 끝도 없는 판본 — 배지가 보루다.
  const badgeOnly = '<div><span id="14a">14a</span></div><div>본문 A</div><div><span id="14b">14b</span></div>';
  assert.equal(slice(badgeOnly, '14a').endedBy, ENDED_BY.NEXT_BADGE);
  // 아무것도 없으면 문서 끝 — **지어내지 않는다**.
  assert.equal(slice('<div><span id="14a">14a</span></div><div>끝</div>', '14a').endedBy, ENDED_BY.EOF);
  // 없는 아트보드는 `null` — 폴백으로 채우지 않는다.
  assert.equal(slice(DOC, '99z'), null);
});

test('A3 구간은 아트보드 주석부터 시작한다 — 다만 **텍스트 노드에는 주석이 안 들어간다**', () => {
  const s = slice(DOC, '13k');
  assert.ok(s.html.startsWith('    <!-- 13k'), s.html.slice(0, 40));
  // ⚠️ `<!-- … -->` 는 태그 지우기에서 같이 사라진다 — **알고 그렇게 둔다**(`0055` 의 수와 맞추기 위해).
  //   주석 제목이 필요하면 `html` 을 읽는다. 「안 보는 것」과 「없는 것」을 갈라 적는 자리다.
  assert.ok(!s.lines.some((l) => l.includes('취향 시트')), '주석 텍스트는 노드가 아니다');
  assert.equal(s.lines[0], '13k', s.lines.join(' | '));
});

test('A4 실물 — 샜던 세 아트보드에서 누수 0', { skip: !loadLive() && '컴프 스냅샷 부재' }, () => {
  const live = loadLive();
  // `0055 §A-3` 이 「28행~·22행~·27행~ 부터 다음 그룹 머리말」이라고 적었다 — 새 규칙의 길이가 그 수와 같다.
  const expect = { '13k': 28, '14h': 22, '14j': 27 };
  for (const [id, n] of Object.entries(expect)) {
    const s = slice(live, id);
    assert.deepEqual(s.leaked, [], `${id} 누수`);
    assert.equal(s.endedBy, ENDED_BY.SECTION_END, `${id} 는 그룹의 마지막이다`);
    assert.equal(s.lines.length, n, `${id}: 0055 가 적은 경계(${n})와 새 규칙의 끝이 어긋난다`);
  }
});
