/**
 * **빈 자리 카드 배선 잠금**(2026-08-22 · 지시 `0078` 조건 1ⓓ · 정본 `14c-2`).
 *
 * ★**왜 유닛이 필요한가** — 규칙에 의한 부재는 앞 판에서 **콘텐츠 부재와 같은 모양**이었다:
 *   카드가 그냥 없었다. 화면은 조용히 한 칸 줄어들고, 사용자는 **아무 설명도 못 받는다.**
 *   ⇒ 「후보가 모자라 안 냈다」를 **화면까지** 잇고, 그 연결이 끊기면 여기서 터지게 한다.
 *
 * ⚠️ **이 잠금이 보는 것**: `board.skipped` → 빈 자리 카드 노드 · 문구가 `t()` 경유 ·
 *   있는 카드와 클래스가 다르다. **안 보는 것**: 픽셀·색·실브라우저 배치(배포 스모크).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { generateBoard } from '../engine/board.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ko = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const tr = (key) => {
  const v = key.split('.').reduce((n, p) => (n == null ? undefined : n[p]), ko);
  return v === undefined ? key : v;
};

/* ── 최소 DOM 스텁(ReportView.smoke.test.js 선례) ─────────────────── */
class Node {
  constructor(tag) {
    this.tag = tag; this.className = ''; this._text = ''; this.attrs = {};
    this.children = []; this.dataset = {}; this.style = {}; this._html = '';
  }
  set innerHTML(v) { this._html = v == null ? '' : String(v); }
  get innerHTML() { return this._html; }
  set textContent(v) { this._text = v == null ? '' : String(v); }
  get textContent() { return this._text; }
  setAttribute(k, v) { this.attrs[k] = v; }
  addEventListener() {}
  append(...ns) { for (const n of ns) this.children.push(n); }
  appendChild(n) { this.children.push(n); return n; }
}
globalThis.document = { createElement: (tag) => new Node(tag) };

const { BoardView } = await import('./boardView.js');

const walk = (n, out = []) => { out.push(n); for (const c of n.children) walk(c, out); return out; };
const byClass = (root, cls) => walk(root).filter((n) => String(n.className).split(/\s+/).includes(cls));
const allText = (root) => walk(root).map((n) => n._text).join(' ');

const pack = () => ({
  chemistry: [
    { id: 'b', kind: 'bestMatch', tone: 'positive', template: 'best {A} {B}' },
    { id: 'm', kind: 'mvp', tone: 'positive', template: 'mvp {A}' },
    { id: 'o', kind: 'moodMaker', tone: 'positive', template: 'mood {A}' },
    { id: 'k', kind: 'breaker', tone: 'positive', template: 'break {A}' },
  ],
});
const room = (n, id) => ({
  id,
  members: Array.from({ length: n }, (_, i) => ({
    id: `m${i}`, nickname: `P${i}`, birth: `199${i % 10}-0${(i % 9) + 1}-1${i % 9}`,
  })),
});
/** `BoardView` 호출 규약을 한 곳으로 — 시그니처가 바뀌면 여기 한 줄만 고친다. */
function render(board) {
  return BoardView(board, {
    t: tr,
    title: tr('board.title'),
    shareAll: tr('board.shareAll'),
    empty: tr('board.empty'),
  });
}

test('E1 후보 0(2인 방) — 빈 자리 카드가 뜨고 문구는 `t()` 경유다', () => {
  const board = generateBoard(room(2, 'r-empty-2'), pack(), { closeFriends: true });
  assert.deepEqual(board.skipped, [{ kind: 'moodMaker', reason: 'no_candidates' }],
    '전제: 엔진이 규칙에 의한 부재를 보고해야 한다');
  const el = render(board);
  const empties = byClass(el, 'board-card--empty');
  assert.equal(empties.length, 1, `빈 자리 카드가 ${empties.length}개 — 1개여야 한다`);
  const text = allText(el);
  assert.ok(text.includes(tr('board.emptySlot.title')), '정본 14c-2 의 제목이 렌더돼야 한다');
  assert.ok(text.includes(tr('board.emptySlot.hint')), '정본 14c-2 의 보조문이 렌더돼야 한다');
  // ★키가 그대로 새어 나오면 i18n 이 빠진 것이다(t() 폴백이 키를 반환한다).
  assert.equal(text.includes('board.emptySlot'), false, 'i18n 키가 화면에 노출되면 안 된다');
});

test('E2 ★있는 카드와 **다르게** 그려진다 — 같아 보이면 결과로 읽힌다', () => {
  const el = render(generateBoard(room(2, 'r-empty-2b'), pack(), { closeFriends: true }));
  const empty = byClass(el, 'board-card--empty')[0];
  assert.ok(empty, '빈 자리 카드가 있어야 한다');
  // 공유 버튼이 붙으면 안 된다 — 공유할 내용이 없다.
  assert.equal(byClass(empty, 'board-card--tappable').length, 0, '빈 자리는 탭/공유 대상이 아니다');
});

test('E3 ★정상 판에는 빈 자리 카드가 **없다**(오탐 0)', () => {
  for (const n of [3, 5, 6]) {
    const board = generateBoard(room(n, `r-empty-${n}`), pack(), { closeFriends: true });
    assert.deepEqual(board.skipped, [], `n=${n}: 후보가 있으니 skipped 는 비어야 한다`);
    assert.equal(byClass(render(board), 'board-card--empty').length, 0,
      `n=${n}: 정상 판에 빈 자리 카드가 뜨면 오탐이다`);
  }
});

test('E4 ★★팩 부재는 빈 자리 카드를 만들지 않는다 — 두 부재를 화면도 가른다', () => {
  /* 엔진이 둘을 갈라도(`L3f`) **화면이 뭉개면** 소용이 없다. 여기서 그 끝단을 잠근다. */
  const noTpl = { chemistry: pack().chemistry.filter((c) => c.kind !== 'moodMaker') };
  const board = generateBoard(room(5, 'r-empty-notpl'), noTpl, { closeFriends: true });
  assert.equal(board.cards.find((c) => c.kind === 'moodMaker'), undefined, '전제: 카드가 없다');
  assert.equal(byClass(render(board), 'board-card--empty').length, 0,
    '콘텐츠 부재는 사용자에게 알릴 일이 아니다 — 빈 자리 카드가 뜨면 안 된다');
});

test('E5 뮤테이션 — `skipped` 를 지우면 빈 자리 카드가 사라진다(이 배선이 실제로 일한다)', () => {
  const board = generateBoard(room(2, 'r-empty-mut'), pack(), { closeFriends: true });
  assert.equal(byClass(render(board), 'board-card--empty').length, 1);
  const stripped = { ...board, skipped: [] };
  assert.equal(byClass(render(stripped), 'board-card--empty').length, 0,
    'skipped 를 비웠는데도 카드가 뜨면 이 잠금은 아무것도 안 지킨다');
});
