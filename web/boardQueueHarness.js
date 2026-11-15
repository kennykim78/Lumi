/**
 * 케미 보드 큐(R4-14a) 시험용 대역 DOM + 직렬화 — **시험 전용**(앱 코드가 import 하지 않는다).
 *
 * ★쓰임 둘: ① `web/boardQueue.test.js`(작업 트리의 boardView) ② 플래그 꺼짐 바이트 대조 스크립트(HEAD 사본의 boardView 를
 *   같은 보드·같은 라벨로 돌려 sha 를 비교한다 — `renderBoardOff(moduleUrl)`).
 * ⚠️안 보는 것: 실브라우저 · CSS · 포커스 · 스크롤 · 접근성 트리(대역 DOM 에는 레이아웃이 없다).
 *   FX-B 에서 `focus()`(= document.activeElement 기록) · `inert` 속성 · `parentNode` · `isConnected` 를 더했지만 **값을 기록할 뿐**이다 —
 *   포커스가 실제로 옮겨 가는지 · inert 가 실제로 입력을 막는지 · 스크린리더가 무엇을 읽는지는 이 대역이 못 본다.
 */
import { generateBoard } from '../engine/board.js';

export class FakeNode {
  constructor(tag) {
    this.tag = tag; this.className = ''; this._text = ''; this.attrs = {}; this.children = [];
    this.dataset = {}; this.style = { _p: {}, setProperty(k, v) { this._p[k] = v; } };
    this.listeners = {}; this.hidden = false; this.disabled = false; this.type = ''; this.tabIndex = undefined;
    this._html = '';
    this.parentNode = null; this.inert = false; this.isConnected = true;   // FX-B(0430): 포커스 · inert · 이탈 시험용 대역(실브라우저 동작 아님)
    const self = this;
    this.classList = { add(...c) { self.className = (self.className + ' ' + c.join(' ')).trim(); } };
  }
  set innerHTML(v) { this._html = v; }
  get innerHTML() { return this._html; }
  set textContent(v) { this._text = v == null ? '' : String(v); this.children = []; }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(''); }
  get childElementCount() { return this.children.length; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k]; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  click() { if (this.disabled) return; for (const fn of this.listeners.click || []) fn({ type: 'click' }); }
  append(...ns) {
    for (const n of ns) {
      const node = typeof n === 'string' ? Object.assign(new FakeNode('#text'), { _text: n }) : n;
      node.parentNode = this; this.children.push(node);
    }
  }
  appendChild(n) { n.parentNode = this; this.children.push(n); return n; }
  focus() { globalThis.document.activeElement = this; }
  replaceChildren(...ns) { this.children = []; this.append(...ns); }
}

export function installFakeDom() {
  globalThis.document = {
    activeElement: null, body: null,
    createElement: (tag) => new FakeNode(tag),
    createTextNode: (s) => Object.assign(new FakeNode('#text'), { _text: String(s) }),
    createElementNS: (ns, tag) => new FakeNode(tag),
  };
}

export const walk = (n, out = []) => { out.push(n); for (const c of n.children) walk(c, out); return out; };
export const byClass = (root, cls) => walk(root).filter((n) => String(n.className).split(/\s+/).includes(cls));

/** 결정론 직렬화 — 태그 · 클래스 · 속성 · dataset · hidden · disabled · 글자 · innerHTML · 자식. */
export function serialize(n) {
  const o = {
    t: n.tag, c: n.className, a: n.attrs, d: n.dataset, h: n.hidden === true, x: n.disabled === true,
    s: n.style && n.style._p ? n.style._p : {}, tx: n._text, ih: n._html, k: n.children.map(serialize),
  };
  return o;
}
/**
 * ★노드 전체 덤프(FX-C · qa-C G-1) — 글자(`_text`)뿐 아니라 속성(attrs) · dataset · className · style · innerHTML · **직접 대입한 프로퍼티**(title · id · href …)까지
 * 서브트리 모든 노드에서 한 문자열로 낸다. 이름 누출 시험이 글자만 보면 aria-label · data-* · title 로 새는 뮤턴트가 산다.
 * 제외 = 순환(parentNode) · 함수(listeners · classList). 관측 한계: 대역 DOM 이라 실브라우저가 속성으로 노출하는 getter(IDL 반영)는 안 본다.
 */
export function dumpAll(root) {
  const skip = new Set(['parentNode', 'listeners', 'classList', 'children']);
  return walk(root).map((n) => JSON.stringify(n, (k, v) => (skip.has(k) ? undefined : v))).join(' ');
}
export const sha = async (s) => {
  const { createHash } = await import('node:crypto');
  return createHash('sha256').update(s).digest('hex');
};

export const roomOf = (n, id) => ({
  id,
  members: Array.from({ length: n }, (_, i) => ({
    id: `m${i}`, nickname: `P${i}`, birth: `199${i % 10}-0${(i % 9) + 1}-1${i % 9}`,
  })),
});

export const PACK = {
  chemistry: [
    { id: 'b', kind: 'bestMatch', tone: 'positive', template: 'best {A} {B}' },
    { id: 'w', kind: 'whoPays', tone: 'positive', template: 'pays {A}' },
    { id: 'g', kind: 'game', tone: 'positive', template: 'game {A}' },
    { id: 'm', kind: 'mvp', tone: 'positive', template: 'mvp {A}' },
    { id: 'o', kind: 'moodMaker', tone: 'positive', template: 'mood {A}' },
    { id: 'v', kind: 'villain', tone: 'spicy', template: 'villain {A} {B}' },
  ],
};

export const dig = (o, key) => key.split('.').reduce((n, p) => (n == null ? undefined : n[p]), o);
export const makeT = (ko) => (key, vars) => {
  let v = dig(ko, key);
  if (v === undefined) return key;
  if (vars && typeof v === 'string') v = v.replace(/\{(\w+)\}/g, (m, n) => (n in vars ? String(vars[n]) : m));
  return v;
};

/** 고정 보드 둘 — 6인(집계 카드 뜸 · villain 없음) · 4인(친한친구 villain · 빈 자리). */
export function fixtureBoards() {
  const six = generateBoard(roomOf(6, 'r-queue-six'), PACK, { closeFriends: false });
  const four = generateBoard(roomOf(4, 'r-queue-four'), PACK, { closeFriends: true });
  return [
    { name: 'six-open', board: { ...six, aggregate: { shown: true, traitKey: 'wood', n: 3, total: 6, code: 'ok', majority: true } } },   // FX-G: 엔진 객체는 늘 majority 를 든다(참/거짓) — 없으면 「모르면 B」 라 제목이 바뀐다(sha 보존용 · 값 = 옛 제목 A)
    { name: 'four-cf', board: { ...four, aggregate: { shown: false, traitKey: '', n: 0, total: 4, code: 'x', majority: false } } },
  ];
}

/** 호출부(app.js · join.js)가 플래그 꺼짐일 때 넘기는 라벨 그대로 — `queue` 키 없음. */
export function offLabels(t) {
  return {
    t, title: t('board.title'), shareAll: t('board.shareAll'), empty: t('board.empty'), locale: 'ko',
    topChemi: { label: t('board.topChemi'), nameOf: (id) => id },
    ranking: { title: t('board.ranking.title'), rankLabel: (n) => `#${n}`, empty: t('board.ranking.empty'), nameOf: (id) => id },
    seating: { title: t('seat.title'), hint: t('seat.hint'), caption: (a, b) => `${a}+${b}`, ariaLabel: t('signal.seating.aria'), nameOf: (id) => id },
  };
}

/** boardView 모듈(URL)로 꺼짐 라벨 렌더 → 직렬화 JSON 문자열(두 보드 합본). */
export async function renderBoardOff(moduleUrl, ko, onShare = () => {}) {
  installFakeDom();
  const { BoardView } = await import(moduleUrl);
  const t = makeT(ko);
  return JSON.stringify(fixtureBoards().map(({ name, board }) => ({
    name, dom: serialize(BoardView(board, offLabels(t), onShare)),
  })));
}
