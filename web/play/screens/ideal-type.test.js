/* Making the cards of the ideal-type game (job B13): frames 59-66 and 68-74 of the approved mockup.
 * Observes: ideal-type.js on the real shell and rules against a minimal DOM stand-in, the art of every
 * chip in both packs, the `ui` words of the pack, and the text of play-ideal.css.
 * Does not observe: real layout, a real photo picker, or the wiring (job W). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mountShell } from '../shell.js';
import { openIdealType } from './ideal-type.js';
import { chipArt, hasOwnDrawing, kindArt, pictureArt, KIND_NAMES, PICTURE_NAMES } from './ideal-type-art.js';
import { createGame, phase } from '../rules/ideal-type.js';
import { inspect, loadBaseline } from '../../../tools/copy-plain.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const json = name => JSON.parse(read(`../../../content/ko/_play/${name}.json`));
const pack = json('ideal-type'), closePack = json('ideal-type.close'), parts = json('parts');

class Node {
  constructor(tag, doc) { this.tagName = tag; this.doc = doc; this.children = []; this.attrs = {}; this.listeners = {}; this.className = ''; this.textContent = ''; this.innerHTML = ''; this.disabled = false; this.parentNode = null; }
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
function fakeDoc() {
  const doc = {};
  doc.createElement = tag => new Node(tag, doc);
  doc.createElementNS = (_, tag) => new Node(tag, doc);
  return doc;
}
const memoryStore = () => { const map = new Map(); return { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) }; };
const NAMES = ['지우', '서연', '현', '민호', '하린', '도윤', '유나', '준'];
const pseudo = (x = 7) => () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };

function open({ count = 3, ...options } = {}) {
  const doc = fakeDoc(), host = doc.createElement('div'), exits = [], ready = [], games = [], revoked = [];
  const shell = mountShell({ host, doc, backLabel: '뒤로 가기', onExit: () => exits.push(1) });
  openIdealType({
    shell, doc, pack, parts, players: NAMES.slice(0, count).map(name => ({ name })), storage: memoryStore(), seed: 5,
    random: pseudo(), memory: { extras: [] }, onReady: (...args) => ready.push(args),
    create: (...args) => { const game = createGame(...args); games.push(game); return game; },
    urls: { createObjectURL: () => 'blob:photo', revokeObjectURL: url => revoked.push(url) }, ...options,
  });
  const root = () => shell.root;
  const cls = name => root().all(n => n.className.split(' ').includes(name));
  const text = node => node.all(() => true).map(n => n.textContent).filter(Boolean).join('|');
  const button = label => root().all(n => n.tagName === 'button').find(b => text(b).split('|').includes(label));
  const heading = () => root().querySelector('h3')?.textContent;
  const s = {
    shell, exits, ready, games, revoked, cls, text, button, heading,
    tap: label => { const b = button(label); assert.ok(b, `button ${label}`); b.click(); },
    title: () => root().querySelector('h2').textContent,
    back: () => cls('back')[0].click(),
    options: () => root().all(n => n.tagName === 'button' && (n.attrs['aria-pressed'] !== undefined || n.className === 'tile')),
    pressed: () => s.options().filter(n => n.attrs['aria-pressed'] === 'true').map(n => text(n)),
    receive: () => cls('foot')[0].children[0].click(),
    /** Answers every category of one card and stops at the picture. */
    card() {
      s.receive();
      [0, 1, 2].forEach(i => s.options()[i].click());
      s.tap('다음');
      s.tap('저는 단점이 없어요');
      while (heading() !== '카드에 넣을 그림을 골라 주세요') s.options()[0].click();
    },
  };
  return s;
}
const begin = s => { s.tap('내 카드를 만들게요!'); s.tap('내 카드를 만들게요!'); };

test('every chip of both packs resolves to a drawing made of known parts', () => {
  let chips = 0;
  const without = new Set();
  for (const [bucket, { items }] of [...Object.entries(pack.buckets), ...Object.entries(closePack.buckets)]) {
    if (/^(rank-|duel)/.test(bucket)) continue;
    for (const item of items) {
      const chip = { ...item, id: `${bucket}#${item.n}` };
      const art = chipArt(chip);
      assert.match(art, /^<svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><.+><\/svg>$/, chip.id);
      assert.doesNotMatch(art, /undefined|null|NaN/, chip.id);
      if (!hasOwnDrawing(chip)) without.add(item.glyph);
      chips += 1;
    }
  }
  assert.ok(chips > 1200);
  // These have no drawing in the mockup: the drawing of the kind stands in (frame 91).
  assert.deepEqual([...without].sort(), ['broom', 'bug', 'calendar', 'fruit', 'hanger', 'loop', 'paw', 'plug', 'rocket', 'sock', 'trophy', 'umbrella', 'wheel', 'wrench']);
});

test('every category of the rules and the mockup has a drawing, a label and a question', () => {
  for (const kind of KIND_NAMES) {
    assert.doesNotMatch(kindArt(kind), /undefined/);
    assert.ok(pack.ui.label[`kind.${kind}`] && pack.ui.sentence[`head.${kind}`], kind);
  }
  const seen = new Set();
  const random = pseudo();
  for (let i = 0; i < 60; i += 1) createGame({ players: [0, 1, 2], bank: pack.buckets }, random).categories.forEach(c => seen.add(c));
  assert.equal(seen.size, 14);
  for (const category of seen) assert.ok(KIND_NAMES.includes(category), category);
  assert.equal(PICTURE_NAMES.length, 6);
  for (const name of PICTURE_NAMES) assert.match(pictureArt(name), /class="photo"/);
});

test('frames 59 and 60: start, no switch without the flag, the sheet counts for the players there', () => {
  const s = open({ count: 6 });
  assert.equal(s.title(), '우리 모두 이상형');
  assert.equal(s.heading(), '내 이상형이 이 안에 있어요');
  assert.equal(s.cls('spicy').length, 0);
  s.tap('놀이 방법 보기');
  assert.equal(s.cls('calc')[0].children.map(n => n.textContent).join(''), '여섯 명이면 나를 뺀 다섯 명을 네 번 견주어요.');
  assert.deepEqual(s.cls('calc')[0].children.filter(n => n.tagName === 'b').map(n => n.textContent), ['다섯 명', '네 번']);
  s.tap('알겠어요');
  assert.equal(s.cls('sheet').length + s.cls('dim').length, 0);
  s.back();
  assert.equal(s.exits.length, 1);
});

test('the close-friend card needs the flag, its pack and the switch', () => {
  for (const options of [{ closePack, close: true }, { flags: { v2PlayClose: true }, close: true }]) {
    const s = open(options);
    assert.equal(s.cls('spicy').length, 0);
    s.tap('내 카드를 만들게요!');
    assert.ok(!s.games[0].categories.includes('close'));
  }
  const s = open({ flags: { v2PlayClose: true }, closePack });
  const toggle = s.shell.root.all(n => n.attrs.role === 'switch')[0];
  assert.equal(toggle.getAttribute('aria-checked'), 'false');
  toggle.click();
  assert.equal(toggle.getAttribute('aria-checked'), 'true');
  s.tap('내 카드를 만들게요!');
  assert.ok(s.games[0].categories.includes('close'));
});

test('frames 61 and 62: the drawn categories, and other ones after a redraw or a game before', () => {
  const memory = { extras: [] };
  const s = open({ memory });
  s.tap('내 카드를 만들게요!');
  assert.equal(s.heading(), '오늘은 이런 것을 물어봐요');
  assert.equal(s.cls('kinds')[0].children.length, s.games[0].categories.length);
  assert.ok(!s.text(s.shell.root).includes('지난번과 다른 것으로 뽑았어요.'));
  s.tap('다른 것으로 다시 뽑을게요');
  assert.ok(s.text(s.shell.root).includes('지난번과 다른 것으로 뽑았어요.'));
  assert.ok(s.games[1].extras.every(name => !s.games[0].extras.includes(name)));
  s.tap('내 카드를 만들게요!');
  assert.deepEqual(memory.extras, s.games[1].extras);
  const next = open({ memory });
  next.tap('내 카드를 만들게요!');
  assert.ok(next.text(next.shell.root).includes('지난번과 다른 것으로 뽑았어요.'));
  assert.ok(next.games[0].extras.every(name => !s.games[1].extras.includes(name)));
});

test('frame 63: exactly three strengths; "others" keeps the picked ones and brings new ones', () => {
  const s = open();
  begin(s);
  assert.equal(s.heading(), '지우 님 차례예요');
  s.receive();
  assert.equal(s.title(), '지우 님의 카드');
  assert.equal(s.heading(), '나의 장점을 세 개 골라 주세요');
  assert.equal(s.cls('prog')[0].getAttribute('aria-label'), '7장 가운데 1번째');
  assert.equal(s.options().length, 6);
  assert.equal(s.button('다음').disabled, true);
  [0, 1, 2, 3].forEach(i => s.options()[i].click());
  assert.equal(s.pressed().length, 3, 'a fourth tap does nothing');
  assert.equal(s.button('다음').disabled, false);
  s.options()[1].click();
  assert.equal(s.button('다음').disabled, true);
  const kept = s.pressed(), before = s.options().map(n => s.text(n));
  s.tap('다른 장점을 볼게요');
  const after = s.options().map(n => s.text(n));
  assert.deepEqual(s.pressed(), kept);
  assert.equal(after.length, 6);
  assert.ok(after.filter(x => !kept.includes(x)).every(x => !before.includes(x)));
});

test('frames 65-73: flaws, one-tap categories, and Back with the answers kept', () => {
  const s = open();
  begin(s);
  s.receive();
  [0, 1, 2].forEach(i => s.options()[i].click());
  const strengths = s.pressed();
  s.tap('다음');
  assert.equal(s.heading(), '나의 단점을 두 개 골라 주세요');
  [0, 1, 2].forEach(i => s.options()[i].click());
  assert.equal(s.pressed().length, 2);
  s.back();
  assert.deepEqual(s.pressed(), strengths);
  s.tap('다음');
  assert.equal(s.pressed().length, 2);
  s.tap('다음');
  const first = s.heading();
  assert.equal(s.button('다음'), undefined);
  const choice = s.text(s.options()[1]);
  s.options()[1].click();
  assert.notEqual(s.heading(), first);
  s.back();
  assert.deepEqual([s.heading(), s.pressed()], [first, [choice]]);
  s.tap('건너뛸게요');
  assert.notEqual(s.heading(), first);
});

test('frame 72: two big tiles for a question with two answers', () => {
  const create = () => {
    const game = createGame({ players: [0, 1, 2], bank: pack.buckets }, pseudo());
    const either = ['라면', '떡볶이'].map((text, i) => ({ n: i + 1, text, glyph: 'bowl', id: `either#${i + 1}` }));
    return { ...game, categories: ['either'], trays: { either } };
  };
  const s = open({ create });
  begin(s);
  s.receive();
  assert.equal(s.cls('two')[0].children.length, 2);
  s.options()[1].click();
  assert.equal(s.heading(), '카드에 넣을 그림을 골라 주세요');
});

test('frame 74 and the end: every card reaches the rules, no chip twice, photos stay and are let go', () => {
  const s = open({ order: [2, 0, 1] });
  begin(s);
  assert.equal(s.heading(), '현 님 차례예요');
  assert.ok(s.button('제가 현이에요'));
  s.card();
  assert.deepEqual(s.pressed(), ['바다']);
  s.options()[3].click();
  assert.deepEqual(s.pressed(), ['달밤']);
  s.tap('이 그림으로 할게요');
  assert.ok(s.button('제가 지우예요'));
  s.card();
  const input = s.shell.root.all(n => n.tagName === 'input')[0];
  input.files = [{ type: 'text/html' }];
  input.listeners.change();
  assert.equal(s.heading(), '카드에 넣을 그림을 골라 주세요');
  input.files = [{ type: 'image/png' }];
  input.listeners.change();
  s.card();
  s.tap('이 그림으로 할게요');
  assert.equal(s.ready.length, 1);
  const [state, pictures] = s.ready[0];
  assert.equal(phase(state), 'battle');
  assert.deepEqual(pictures, { 0: { url: 'blob:photo' }, 1: { name: 'sea' }, 2: { name: 'night' } });
  const taken = Object.values(state.cards).flatMap(card => Object.values(card).flat().map(chip => chip.id));
  assert.equal(new Set(taken).size, taken.length);
  assert.equal(state.cards[0].strength.length, 3);
  assert.deepEqual(s.revoked, []);
  s.shell.dispose();
  assert.deepEqual(s.revoked, ['blob:photo']);
});

test('the next game does not start with the strengths of the last one', () => {
  const storage = memoryStore(), seen = [];
  for (let i = 0; i < 2; i += 1) {
    const s = open({ storage, seed: i + 1 });
    begin(s);
    s.receive();
    seen.push(s.options().map(n => s.text(n)));
  }
  assert.ok(seen[1].every(text => !seen[0].includes(text)));
});

test('eight players can finish', () => {
  const s = open({ count: 8, flags: { v2PlayClose: true }, closePack, close: true });
  begin(s);
  for (let i = 0; i < 8; i += 1) {
    s.receive();
    while (s.heading() !== '카드에 넣을 그림을 골라 주세요') {
      s.options().slice(0, 3).forEach(n => n.click());
      s.button('다음')?.click();
    }
    s.tap('이 그림으로 할게요');
  }
  assert.equal(phase(s.ready[0][0]), 'battle');
});

test('the words pass the copy rules; no words in the modules; styles use tokens only', () => {
  const { lexicon } = loadBaseline();
  const hits = ['label', 'sentence'].flatMap(kind => Object.entries(pack.ui[kind])
    .flatMap(([key, value]) => inspect(value, kind, lexicon).map(hit => `${key}: ${hit.rule}`)));
  // Mockup wording the gate reports; to be registered as caps in tools/copy-plain.play.json, nothing else may hit.
  assert.deepEqual(hits, ['how.calc: length', 'head.contact: ending', 'head.either: ending', 'head.sulk: ending']);
  const tokens = read('../../../public/assets/play-tokens.css');
  const css = read('../../../public/assets/play-ideal.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsl\(/);
  const art = read('./ideal-type-art.js');
  for (const source of [read('./ideal-type.js'), art]) assert.doesNotMatch(source, /[가-힣]/);
  assert.doesNotMatch(art, /(fill|stroke)="#/);
  for (const [, name] of (css + art).matchAll(/var\((--[\w-]+)/g)) assert.ok(tokens.includes(`${name}:`), name);
});
