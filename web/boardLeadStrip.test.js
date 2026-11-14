/**
 * 0432 RB-7 — 보드 머리(.result-mood-head) 위에 리드 줄이 없다(라이브 결함: 머리의 음수 위 여백이 그 줄을 덮어 제목이 겹쳐 보였다).
 *
 * 관측 대상(먼저 적는다):
 *   · 본다 — `result-mood-head` 를 만드는 코드 자리 **절대수 2**(web/app.js buildResultMoodHead · web/boardView.js boardMoodHead) ·
 *     각 자리의 머리가 자기 컨테이너의 **첫 자식**(대역 DOM · 소스 순서) · 보드 슬롯 조립 배열에서 `boardEl` 앞에 형제 0 ·
 *     `leadSection(` 호출 자리 전수 = bond 1 곳(머리 뒤 본문)뿐.
 *   · ⛔안 본다 — 실브라우저 레이아웃(음수 마진이 실제로 무엇을 덮는지는 `_workspace/0432/rb7/` 실렌더 띠로만 본다) · 다른 화면의 리드 문구 내용.
 *   ★초록을 안전으로 읽지 마라 — 대역 DOM/소스 구조 시험이다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { installFakeDom, byClass, makeT, fixtureBoards, offLabels } from './boardQueueHarness.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const APP = read('web/app.js');
const KO = JSON.parse(read('i18n/ko.json'));

installFakeDom();
const { BoardView } = await import('./boardView.js');

test('L1 머리를 만드는 자리 = 정확히 2 곳(app.js · boardView.js) — 늘면 이 시험이 먼저 운다', () => {
  const re = /['"`]result-mood-head(?:['"`\s])/g;
  const n = (s) => (s.match(re) || []).length;
  assert.equal(n(APP), 1, 'web/app.js 머리 생성 자리 수');
  assert.equal(n(read('web/boardView.js')), 1, 'web/boardView.js 머리 생성 자리 수');
  const others = ['web/join.js', 'web/screens/today.js', 'web/screens/work.js'].map((f) => { try { return n(read(f)); } catch { return 0; } });
  assert.deepEqual(others, [0, 0, 0]);
});

test('L2 보드 머리는 BoardView 컨테이너의 첫 자식이다(앞 형제 0)', () => {
  const { board } = fixtureBoards()[0];
  const wrap = BoardView(board, { ...offLabels(makeT(KO)), head: { situation: 'party', categoryLabel: 'c', title: 'T', subtitle: 's', shareLabel: 'x', mascotKind: 'party', mascotLabel: 'm' } }, () => {});
  const heads = byClass(wrap, 'result-mood-head');
  assert.equal(heads.length, 1);
  assert.equal(wrap.children[0], heads[0], '머리 앞에 형제가 있다');
});

test('L3 보드 슬롯 조립: boardEl 앞에 리드 줄 등 형제가 없다(보드가 머리로 시작)', () => {
  const m = /const children = \[([\s\S]*?)\n\s*boardEl,/.exec(APP);
  assert.ok(m, 'children 배열 · boardEl 앞부분을 못 찾았다(구조 변경 — 이 시험을 고쳐라)');
  const before = m[1].replace(/\/\/[^\n]*/g, '').trim();
  assert.equal(before, '', `boardEl 앞에 형제가 있다: ${before}`);
});

test('L4 leadSection 호출 자리 전수 = bond 하나(머리 뒤 본문) · party 0', () => {
  const calls = [...APP.matchAll(/leadSection\('(\w+)'\)/g)].map((x) => x[1]);
  assert.deepEqual(calls, ['bond']);
});
