/* Shared ending screens (job A6): frames 11-15, 18, 19 of the approved mockup, and the page of 105.
 * Observes: ending.js screens on the real shell against a minimal DOM stand-in, content/ko/_play/ending.json
 * and play.css. Does not observe: real layout, a side-by-side capture, or the wiring (job W). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mountShell } from '../shell.js';
import { buildEnding } from '../ending.js';
import { openEnding } from './ending.js';
import { inspect, loadBaseline } from '../../../tools/copy-plain.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const json = path => JSON.parse(read(path));
const pack = json('../../../content/ko/_play/ending.json');
const parts = json('../../../content/ko/_play/parts.json');
const ko = name => json(`../../../content/ko/${name}.json`);
const packs = {
  board: { chemistry: ko('chemistry'), relationship: ko('relationship') },
  fortune: { fragments: ko('fortune'), actions: ko('actions'), lucky: ko('lucky'), chemistry: ko('chemistry') },
};
const NAMES = ['지우', '서연', '현우', '민호'];
const BIRTHS = ['1995-03-14', '1996-07-02', '1994-11-23', '1993-01-30'];
const people = (count, without = []) => NAMES.slice(0, count)
  .map((name, i) => ({ id: `p${i + 1}`, name, ...(without.includes(i) ? {} : { birth: BIRTHS[i] }) }));
const build = players => buildEnding({ room: { id: 'room-end' }, players, date: '2026-12-22', packs });

class Node {
  constructor(tag, doc) { this.tagName = tag; this.ownerDocument = doc; this.children = []; this.attrs = {}; this.listeners = {}; this.className = ''; this.textContent = ''; this.innerHTML = ''; this.parentNode = null; }
  appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
  replaceChildren(...next) { this.children = []; next.forEach(n => this.appendChild(n)); }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  getAttribute(name) { return this.attrs[name] ?? null; }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  fire(type, event = {}) { this.listeners[type]?.({ preventDefault() {}, ...event }); }
  click() { this.fire('click'); }
  focus() {}
  remove() { const p = this.parentNode; if (p) p.children = p.children.filter(c => c !== this); }
  all(fn) { return [...(fn(this) ? [this] : []), ...this.children.flatMap(c => c.all(fn))]; }
  querySelector(selector) { return this.all(n => n !== this && n.tagName === selector)[0] ?? null; }
}
function fakeDoc() {
  const doc = { listeners: {} };
  doc.createElement = tag => new Node(tag, doc);
  doc.createElementNS = (_, tag) => new Node(tag, doc);
  doc.addEventListener = (type, fn) => { (doc.listeners[type] ??= new Set()).add(fn); };
  doc.removeEventListener = (type, fn) => { doc.listeners[type]?.delete(fn); };
  doc.fire = (type, event = {}) => [...(doc.listeners[type] ?? [])].forEach(fn => fn(event));
  return doc;
}
function open(players, extra = {}) {
  const doc = fakeDoc(), host = doc.createElement('div'), ran = [];
  const shell = mountShell({ host, doc, backLabel: 'back' });
  const ending = build(players);
  openEnding({
    shell, doc, pack, parts, ending,
    again: { label: 'AGAIN', run: () => ran.push('again') },
    next: { label: 'NEXT', run: () => ran.push('next') },
    ...extra,
  });
  const cls = name => shell.root.all(n => n.className.split(' ').includes(name));
  const words = node => node.all(() => true).map(n => n.textContent).filter(Boolean);
  const all = () => words(shell.root);
  const dom = () => shell.root.all(() => true).map(n => `${n.textContent} ${n.innerHTML} ${Object.values(n.attrs)}`).join(' ');
  const tap = label => {
    const b = shell.root.all(n => n.tagName === 'button' && words(n).includes(label))[0];
    assert.ok(b, `button ${label}`);
    b.click();
  };
  return {
    shell, doc, ending, ran, cls, all, dom, tap,
    title: () => shell.root.querySelector('h2').textContent,
    heading: () => shell.root.querySelector('h3')?.textContent,
    dots: () => cls('dots')[0]?.getAttribute('aria-label'),
    back: () => cls('back')[0].click(),
  };
}
const NEXT = '다음 장을 볼게요', SUM = '결과를 한눈에 볼게요!', SECRET = '쉿! 혼자 볼 것이 하나 더 있어요';

test('frames 11-15: pick a person, then one picture and one sentence per card', () => {
  const s = open(people(4));
  assert.equal(s.title(), '함께 보는 궁합');
  assert.equal(s.heading(), '누구 궁합부터 볼까요?');
  assert.equal(s.cls('name').length, 4);
  s.tap('지우');
  assert.equal(s.title(), '지우 님의 궁합');
  const subs = [];
  for (let i = 1; i <= 4; i++) {
    assert.equal(s.dots(), `4장 가운데 ${i}번째`);
    assert.equal(s.cls('art').length, 1);
    subs.push(s.cls('h')[0].children[1].textContent);
    if (i < 4) { assert.ok(!s.all().includes(SECRET)); s.tap(NEXT); }
  }
  assert.deepEqual(subs, ['지우 님과 이 모임', '옆에 앉은 서연 님', '가장 잘 맞는 분', '오늘 운세 한마디']);
  assert.ok(s.all().includes(SECRET));
  s.back();
  assert.equal(s.dots(), '4장 가운데 3번째');
  s.tap(NEXT);
  s.tap('한 번 더 할게요');
  assert.deepEqual(s.ran, ['again']);
});

test('a game adds its own first card to the deck', () => {
  const s = open(people(4), { lead: seat => [{ art: '<svg></svg>', title: `LEAD ${seat}`, text: 'sub' }] });
  s.tap('서연');
  assert.equal(s.heading(), 'LEAD 1');
  assert.equal(s.dots(), '5장 가운데 1번째');
});

test('the private card is not in the DOM until it is held, and leaves on release', () => {
  const s = open(people(4));
  s.tap('지우');
  for (let i = 1; i < 4; i++) s.tap(NEXT);
  const worst = NAMES[s.ending.people[0].distance.seat];
  const line = `${worst} 님과 과자는 나눠 먹지 마세요`;
  assert.ok(!s.dom().includes(line));
  s.tap(SECRET);
  assert.equal(s.title(), '혼자 보는 궁합');
  assert.ok(s.all().includes('지우 님만 꾹 눌러 주세요'));
  assert.ok(!s.dom().includes(line));
  s.cls('hold')[0].fire('pointerdown', { button: 0, pointerId: 1 });
  assert.equal(s.heading(), line);
  s.doc.fire('pointerup', { pointerId: 1 });
  assert.ok(!s.dom().includes(line));
  s.tap('다 봤어요');
  assert.equal(s.dots(), '4장 가운데 4번째');
});

test('three players: no private button anywhere', () => {
  const s = open(people(3));
  s.tap('지우');
  s.tap(NEXT); s.tap(NEXT); s.tap(NEXT);
  assert.ok(!s.all().includes(SECRET));
  s.tap(SUM);
  assert.equal(s.cls('privy').length, 0);
});

test('frame 18: two players get three cards about the pair', () => {
  const s = open(people(2));
  assert.equal(s.title(), '둘의 궁합');
  assert.equal(s.cls('name').length, 0);
  assert.equal(s.dots(), '3장 가운데 1번째');
  assert.ok(s.heading().includes('지우 님') && s.heading().includes('서연 님'));
  s.tap(NEXT); s.tap(NEXT);
  assert.equal(s.dots(), '3장 가운데 3번째');
  assert.ok(!s.all().includes(SECRET));
  s.tap(SUM);
  assert.equal(s.title(), '한눈에 보는 결과');
});

test('frame 19: no birthday gives one line, a birthday button and the next person', () => {
  const asked = [];
  const s = open(people(4, [2]), { onBirthday: id => asked.push(id) });
  s.tap('현우');
  assert.equal(s.title(), '현우 님의 궁합');
  assert.equal(s.heading(), '생일만 넣으면 바로 열려요');
  assert.equal(s.cls('dots').length, 0);
  s.tap('생일을 넣을게요');
  assert.deepEqual(asked, ['p3']);
  s.tap('다음 분으로 넘어갈게요');
  assert.equal(s.heading(), '누구 궁합부터 볼까요?');
  const two = open(people(2, [1]));
  assert.equal(two.title(), '서연 님의 궁합');
  assert.equal(two.cls('btn').length, 0);
  two.tap('다음 분으로 넘어갈게요');
  assert.equal(two.title(), '한눈에 보는 결과');
});

test('gathered page: a face per player, the game part, the shared boxes and two buttons', () => {
  const game = {
    head: seat => ({ art: '<svg></svg>', title: `HEAD ${seat}`, text: 'why' }),
    sections: (box, seat) => { const p = box.ownerDocument.createElement('p'); p.textContent = `GAME ${seat}`; box.appendChild(p); },
  };
  const s = open(people(4), { game });
  s.tap('지우');
  s.tap(NEXT); s.tap(NEXT); s.tap(NEXT);
  s.tap(SUM);
  assert.equal(s.title(), '한눈에 보는 결과');
  const whos = s.cls('whos')[0].children;
  assert.deepEqual(whos.map(b => b.getAttribute('aria-label')), NAMES.map(n => `${n} 님 결과`));
  assert.deepEqual(whos.map(b => b.getAttribute('aria-pressed')), ['true', 'false', 'false', 'false']);
  for (const word of ['HEAD 0', 'GAME 0', '사주로 보는 우리 사이', '오늘 운세', '가장 잘 맞는 분', '옆에 앉은 서연 님', '지우 님과 이 모임', '행운의 색', '행운의 숫자']) {
    assert.ok(s.all().includes(word), word);
  }
  assert.equal(s.cls('privy').length, 1);
  s.cls('whos')[0].children[1].click();
  assert.ok(s.all().includes('HEAD 1') && s.all().includes('GAME 1') && !s.all().includes('GAME 0'));
  s.tap('AGAIN');
  s.tap('NEXT');
  assert.deepEqual(s.ran, ['again', 'next']);
});

/* Words drawn in the approved mockup that the plain-copy word list also catches. Nothing else may hit. */
const FROM_MOCKUP = ['sum.title: metaphor', 'whos: metaphor', 'box.saju: metaphor', 'close.generate: metaphor'];

test('all words are plain, apart from the ones the mockup draws', () => {
  const { lexicon } = loadBaseline();
  const hits = Object.entries(pack.buckets).flatMap(([kind, bucket]) =>
    bucket.items.flatMap(item => inspect(item.text, kind, lexicon).map(hit => `${item.key}: ${hit.rule}`)));
  assert.deepEqual(hits, FROM_MOCKUP);
});

test('the ending styles are in play.css', () => {
  const css = read('../../../public/assets/play.css');
  for (const name of ['dots', 'secret', 'sum', 'whos', 'shead', 'box', 'rows', 'privy', 'luck', 'say']) assert.ok(css.includes(`.play-root .${name}`), name);
  for (const name of ['play-rockabit', 'play-peekbtn']) assert.ok(css.includes(`@keyframes ${name} `), name);
});
