/* 같이 할 일 정하기 screens (job B8): frames 157-166 of the approved mockup, one phone.
 * Observes: together.js on the real shell, rules and packs against a minimal DOM stand-in.
 * Does not observe: real layout, the style sheet's effect, the shared ending (stubbed), or plain-copy rules. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mountShell } from '../shell.js';
import { openTogether } from './together.js';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const json = name => JSON.parse(read(`../../../content/ko/_play/${name}.json`));
const [pack, words, parts] = ['together', 'together-screens', 'parts'].map(json);

class Node {
  constructor(tag) { this.tagName = tag; this.children = []; this.attrs = {}; this.listeners = {}; this.className = ''; this.textContent = ''; this.innerHTML = ''; this.disabled = false; this.parentNode = null; }
  appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
  replaceChildren(...next) { this.children = []; next.forEach(n => this.appendChild(n)); }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  getAttribute(name) { return this.attrs[name] ?? null; }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  click() { if (!this.disabled) this.listeners.click?.(); }
  focus() {}
  remove() { const p = this.parentNode; if (p) p.children = p.children.filter(c => c !== this); }
  all(fn) { return [...(fn(this) ? [this] : []), ...this.children.flatMap(c => c.all(fn))]; }
  querySelector(selector) { return this.all(n => n !== this && n.tagName === selector)[0] ?? null; }
}

const NAMES = ['지우', '서연', '현우', '민호'];

/** Lets a fake document hear visibilitychange. hide() hides and shows again; hide.see(state) does one half. */
function hider(doc) {
  const heard = new Set(), add = doc.addEventListener, remove = doc.removeEventListener;
  doc.visibilityState = 'visible';
  doc.addEventListener = (type, fn) => { if (type === 'visibilitychange') heard.add(fn); add?.(type, fn); };
  doc.removeEventListener = (type, fn) => { if (type === 'visibilitychange') heard.delete(fn); remove?.(type, fn); };
  const see = state => { doc.visibilityState = state; [...heard].forEach(fn => fn()); };
  const hide = () => { see('hidden'); see('visible'); };
  hide.see = see;
  return hide;
}

function open(options = {}) {
  const doc = { createElement: tag => new Node(tag), createElementNS: (_, tag) => new Node(tag) };
  const host = doc.createElement('div');
  const hide = hider(doc);
  const shell = mountShell({ host, doc, backLabel: '뒤로 가기', onExit: () => {} });
  openTogether({ shell, doc, pack, words, parts, players: NAMES.map(name => ({ name })), random: () => 0, ...options });
  const text = node => node.all(() => true).map(n => n.textContent).filter(Boolean).join('|');
  const all = fn => shell.root.all(fn);
  const buttons = () => all(n => n.tagName === 'button');
  const tap = label => {
    const node = buttons().find(b => text(b).split('|').includes(label));
    assert.ok(node, `no button "${label}" in ${text(shell.root)}`);
    node.click();
  };
  const tiles = () => all(n => n.className.includes('kindy'))[0].children;
  const send = () => buttons().find(b => b.textContent === '몰래 낼게요!');
  return { hide, shell, text: () => text(shell.root), tap, tiles, send, all, buttons };
}
const receive = s => s.buttons().find(b => b.textContent.startsWith('제가 ')).click();
function vote(s, want, veto) {
  receive(s);
  s.tiles()[want].click();
  s.tiles()[veto].click();
  s.send().click();
}
function final(s, at) {
  receive(s);
  if (at === null) return s.tap('어느 쪽이든 좋아요');
  s.all(n => n.className === 'tile tile--tall')[at].click();
}

test('the same phone sees no card twice in 26 games', () => {
  const kept = new Map();
  const storage = { getItem: key => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) };
  let n = 0;
  const random = () => ((n += 1) * 0.6180339887) % 1;
  const shown = [];
  for (let game = 0; game < 26; game += 1) {
    const s = open({ storage, random });
    s.tap('네 장을 뽑을게요!');
    receive(s);
    shown.push(...s.tiles().map(tile => tile.all(() => true).map(node => node.textContent + node.innerHTML).join('')));
  }
  assert.equal(new Set(shown).size, shown.length);
});

test('one card cannot be both wanted and vetoed, and the button waits for both', () => {
  const s = open();
  s.tap('네 장을 뽑을게요!');
  receive(s);
  assert.equal(s.tiles().length, 4);
  assert.equal(s.send().disabled, true);
  s.tiles()[0].click();
  s.tiles()[0].click(); // a second tap takes the choice back, it never vetoes the same card
  assert.deepEqual(s.tiles().map(n => [n.getAttribute('aria-pressed'), n.className]), Array(4).fill(['false', '']));
  s.tiles()[0].click();
  assert.equal(s.send().disabled, true);
  s.tiles()[3].click();
  assert.deepEqual([s.tiles()[0].getAttribute('aria-pressed'), s.tiles()[3].className, s.send().disabled], ['true', 'no', false]);
});

test('double vote turns the final, then roles, promise, shared cards and the gathered page', () => {
  const calls = [];
  const s = open({
    ending: {
      pair: [0, 3], roles: [null, 'leader', 'moodMaker', null],
      onNext: (seat, done) => { calls.push(['next', seat]); done(); },
      paint: (box, seat) => calls.push(['paint', seat]),
    },
  });
  s.tap('네 장을 뽑을게요!');
  for (const [want, veto] of [[0, 3], [0, 3], [1, 3], [2, 3]]) vote(s, want, veto);
  assert.match(s.text(), /, 탈락!\|네 명이 빼자고 했어요\./);
  assert.match(s.text(), /민호 님, 결승에서 두 표!/);
  s.tap('결승으로 갈게요!');
  for (const at of [0, 0, 1]) final(s, at);
  receive(s);
  assert.match(s.text(), /두 표\|마지막 선택이에요/);
  s.all(n => n.className === 'tile tile--tall')[1].click();
  assert.match(s.text(), /민호 님이 뒤집었어요!/);
  assert.match(s.text(), /2표.*3표/);
  s.tap('역할을 나눠 주세요!');
  assert.match(s.text(), /서연 님은 길잡이.*현우 님은 분위기 담당.*궁합이 가장 좋은 두 분/);
  s.tap('약속 카드를 볼게요!');
  assert.match(s.text(), /우리의 약속.*지우와 민호/);
  s.tap('우리 궁합을 볼게요!');
  assert.deepEqual(calls, [['next', 0], ['paint', 0]]);
  assert.match(s.text(), /한눈에 보는 결과.*어떻게 정했나요\?.*결승을 뒤집은 분\|민호 님의 두 표/);
  s.tap('다른 일도 정해 볼게요');
  assert.match(s.text(), /다음에 뭐 할까요\?/);
});

test('the promise card picks the particle by how the first name is read', () => {
  const s = open({ players: ['민수 1', '서연', '현우', '민수 2'].map(name => ({ name })), ending: { pair: [0, 3], roles: [null, null, null, null] } });
  s.tap('네 장을 뽑을게요!');
  for (const [want, veto] of [[0, 3], [0, 3], [1, 3], [2, 3]]) vote(s, want, veto);
  s.tap('결승으로 갈게요!');
  for (const at of [0, 0, 1]) final(s, at);
  receive(s);
  s.all(n => n.className === 'tile tile--tall')[1].click();
  s.tap('역할을 나눠 주세요!');
  s.tap('약속 카드를 볼게요!');
  assert.match(s.text(), /민수 1과 민수 2/);
});

test('a tie is settled by the best pair; without one by the wheel', () => {
  for (const [ending, expected] of [[{ pair: [0, 1] }, /똑같이 비겼어요!/], [{}, /돌림판이 골랐어요!/]]) {
    const s = open({ ending });
    s.tap('네 장을 뽑을게요!');
    for (const [want, veto] of [[0, 2], [1, 2], [0, 2], [1, 2]]) vote(s, want, veto);
    s.tap('결승으로 갈게요!');
    for (const at of [0, 1, 0, 1]) final(s, at);
    assert.match(s.text(), expected);
    if (ending.pair) {
      s.all(n => n.className === 'duo pick')[0].children[1].click();
      assert.match(s.text(), /두 분이 골랐어요!/);
    }
    // Without a pair there is no seat role.
    s.tap('역할을 나눠 주세요!');
    assert.equal(s.text().includes('궁합이 가장 좋은 두 분'), !!ending.pair);
  }
});

test('the rules sheet opens only on request and closes', () => {
  const s = open();
  assert.ok(!s.text().includes('빼자를 가장 많이'));
  s.tap('놀이 방법 보기');
  assert.match(s.text(), /빼자를 가장 많이/);
  s.tap('알겠어요');
  assert.ok(!s.text().includes('빼자를 가장 많이'));
});

const back = s => s.all(n => n.className === 'back')[0].click();

test('back closes the rules sheet and stays on the start page', () => {
  const s = open();
  s.tap('놀이 방법 보기');
  back(s);
  assert.ok(!s.text().includes('빼자를 가장 많이'));
  assert.match(s.text(), /다음에 뭐 할까요\?/);
});

test('back on a private screen goes to that player\'s handover, and the vote then counts once', () => {
  const s = open();
  s.tap('네 장을 뽑을게요!');
  vote(s, 0, 3);
  receive(s);
  s.tiles()[1].click();
  back(s);
  assert.match(s.text(), /서연 님 차례예요/);
  assert.equal(s.all(n => n.className.includes('kindy')).length, 0);
  receive(s);
  assert.ok(s.tiles().every(n => n.getAttribute('aria-pressed') === 'false'), 'the unsent choice is gone');
  s.tiles()[0].click();
  s.tiles()[3].click();
  s.send().click();
  assert.match(s.text(), /현우 님 차례예요/);
});

test('back walks the results in order, and the same result shows again', () => {
  const s = open();
  s.tap('네 장을 뽑을게요!');
  for (let i = 0; i < 4; i++) vote(s, 0, 3);
  s.tap('결승으로 갈게요!');
  for (let i = 0; i < 4; i++) final(s, 0);
  const seen = [s.text()];
  for (const label of ['역할을 나눠 주세요!', '약속 카드를 볼게요!', '우리 궁합을 볼게요!']) {
    s.tap(label);
    seen.push(s.text());
  }
  for (let i = 2; i >= 0; i--) {
    back(s);
    assert.equal(s.text(), seen[i]);
  }
});

const RESUME = '하던 놀이를 이어서 할게요';
test('a game left by back can be taken up again where it stopped; a new or finished one cannot', () => {
  const s = open();
  assert.ok(!s.text().includes(RESUME), 'nothing to go on with yet');
  s.tap('네 장을 뽑을게요!');
  vote(s, 0, 3);
  back(s);
  s.tap(RESUME);
  assert.match(s.text(), /서연 님 차례예요/);
  back(s);
  s.tap('네 장을 뽑을게요!');
  assert.match(s.text(), /지우 님 차례예요/, 'the start button starts over');
  for (let i = 0; i < 4; i++) vote(s, 0, 3);
  s.tap('결승으로 갈게요!');
  for (let i = 0; i < 4; i++) final(s, 0);
  for (const label of ['역할을 나눠 주세요!', '약속 카드를 볼게요!', '우리 궁합을 볼게요!', '다른 일도 정해 볼게요']) s.tap(label);
  assert.ok(!s.text().includes(RESUME));
});

test('no words in the code, no hex colours', () => {
  const code = read('./together.js').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  assert.equal(/[가-힣]/.test(code.replace(/0xac00/g, '')), false);
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(read('../../../public/assets/play-together.css').replace(/\/\*[\s\S]*?\*\//g, '')), false);
});

test('the icons of the rules sheet nudge one after another, as in the mockup', () => {
  const css = read('../../../public/assets/play-together.css');
  assert.ok(css.includes('.play-root .together .how svg { flex: none; animation: play-nudge 6s ease-in-out infinite; }'));
  for (const [row, delay] of [[2, '1s'], [3, '2s']]) assert.ok(css.includes(`.how li:nth-child(${row}) svg { animation-delay: ${delay}; }`));
});

test('240px and large text: final cards stack and the score bar gets a line of its own', () => {
  const css = read('../../../public/assets/play-together.css');
  assert.ok(css.includes('.play-root .together .vs > button { flex: 1 1 8em; min-width: 0; }'));
  assert.ok(css.includes('.play-root .together .box { container-type: inline-size; }'));
  assert.match(css, /@container \(max-width: 14em\) \{\s*\.play-root \.together \.bars > div \{ grid-template-columns: 34px 1fr auto; \}/);
});

test('a hidden phone covers the secret pick of one player, who stays the one to pick', () => {
  const s = open();
  s.tap('네 장을 뽑을게요!');
  receive(s);
  s.tiles()[0].click();
  s.tiles()[1].click();
  s.hide();
  assert.match(s.text(), /지우 님 차례예요/);
  vote(s, 0, 1);
  assert.match(s.text(), /서연 님 차례예요/);
});
