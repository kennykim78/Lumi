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
import { setSpicyOptOut } from '../../settingsStore.js';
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
  focus() { this.doc.focused = this; }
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

function open({ count = 3, ...options } = {}) {
  const doc = fakeDoc(), host = doc.createElement('div'), exits = [], ready = [], games = [], revoked = [];
  const hide = hider(doc);
  const shell = mountShell({ host, doc, backLabel: '뒤로 가기', onExit: () => exits.push(1) });
  const game = openIdealType({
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
    game, hide, shell, exits, ready, games, revoked, cls, text, button, heading,
    tap: label => { const b = button(label); assert.ok(b, `button ${label}`); b.click(); },
    title: () => root().querySelector('h2').textContent,
    back: () => cls('back')[0].click(),
    options: () => root().all(n => n.tagName === 'button' && (n.getAttribute('aria-pressed') !== null || n.className === 'tile')),
    pressed: () => s.options().filter(n => n.getAttribute('aria-pressed') === 'true').map(n => text(n)),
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
  assert.deepEqual([...without].sort(), ['broom', 'bug', 'fruit', 'hanger', 'loop', 'paw', 'rocket', 'sock', 'wheel', 'wrench']);
});

test('every category of the rules and the mockup has a drawing, a label and a question', () => {
  for (const kind of KIND_NAMES) {
    assert.doesNotMatch(kindArt(kind), /undefined/);
    assert.ok(pack.ui.label[`kind.${kind}`] && pack.ui.sentence[`head.${kind}`], kind);
  }
  const seen = new Set();
  const random = pseudo();
  for (let i = 0; i < 60; i += 1) createGame({ players: [0, 1, 2], bank: pack.buckets }, random).categories.forEach(c => seen.add(c));
  assert.equal(seen.size, 15);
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
  // Frame 61 does not list the close-friend card; frame 67 asks it with its own heading.
  assert.equal(s.cls('kinds')[0].children.length, s.games[0].categories.length - 1);
  assert.ok(!s.text(s.cls('kinds')[0]).includes('친한친구 카드'));
  assert.equal(pack.ui.sentence?.['head.close'] ?? pack.ui.label['head.close'], '솔직히 이것도 나예요?');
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
  const two = s.options().length === 2; // the two-answer question marks no tile as pressed
  s.options()[1].click();
  assert.notEqual(s.heading(), first);
  s.back();
  assert.deepEqual([s.heading(), s.pressed()], [first, two ? [] : [choice]]);
  s.tap('건너뛸게요');
  assert.notEqual(s.heading(), first);
});

test('frame 72: two big tiles for a question with two answers', () => {
  // The real rules and the real pack; "other ones" is tapped until the category is drawn.
  const s = open();
  s.tap('내 카드를 만들게요!');
  for (let i = 0; i < 40 && !s.games.at(-1).categories.includes('either'); i += 1) s.tap('다른 것으로 다시 뽑을게요');
  assert.ok(s.text(s.cls('kinds')[0]).includes('둘 중 하나'));
  s.tap('내 카드를 만들게요!');
  const reach = () => {
    s.receive();
    [0, 1, 2].forEach(i => s.options()[i].click());
    s.tap('다음');
    s.tap('저는 단점이 없어요');
    while (!s.cls('two').length) s.options()[0].click();
  };
  const tiles = () => s.options().map(n => s.text(n));
  const isPair = ([a, b]) => {
    const [first, second] = [a, b].map(text => pack.buckets.either.items.find(item => item.text === text).n);
    return first % 2 === 1 && second === first + 1;
  };
  reach();
  assert.equal(s.heading(), '평생 하나만 먹는다면?');
  assert.equal(s.cls('two')[0].children.length, 2);
  assert.ok(s.button('건너뛸게요'));
  const mine = tiles();
  assert.ok(isPair(mine));
  s.options()[1].click();
  assert.notEqual(s.heading(), '평생 하나만 먹는다면?');
  s.back();
  assert.deepEqual(tiles(), mine, 'Back shows the tiles in the same places');
  s.options()[1].click();
  while (s.heading() !== '카드에 넣을 그림을 골라 주세요') s.options()[0].click();
  s.tap('이 그림으로 할게요');
  reach();
  assert.ok(isPair(tiles()));
  assert.ok(tiles().every(text => !mine.includes(text)), 'the next player gets another question');
});

test('frame 72: the two tiles of a question never show the same drawing', () => {
  const art = pack.buckets.either.items.map(item => chipArt({ ...item, id: `either#${item.n}` }, 84)
    .replace(/var\(--[abcd]-[ct]2?\)/g, ''));
  for (let i = 0; i < art.length; i += 2) assert.notEqual(art[i], art[i + 1], `either#${i + 1}`);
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
  s.tap('이 사진을 넣을게요!');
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

test('seven games on one phone: no line of the ranking comes back, and no name is kept', () => {
  const data = new Map(), storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }, heard = [];
  const lines = ['rank-first', 'rank-middle', 'rank-last'].flatMap(b => pack.buckets[b].items.map(i => i.text));
  for (let game = 1; game <= 7; game += 1) {
    const s = battles(3, { storage, seed: game, random: pseudo(game) });
    for (let seat = 0; seat < 3; seat += 1) { s.play(seat); s.leave(seat); }
    while (s.heading() === '서로를 골랐어요!') s.cls('foot')[0].children[0].click();
    s.tap('한꺼번에 볼게요');
    heard.push(...s.text(s.shell.root).split('|').filter(t => lines.includes(t)));
  }
  assert.equal(heard.length, 21);
  assert.equal(new Set(heard).size, 21);
  assert.doesNotMatch([...data.values()].join(''), /[가-힣]/);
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

/** Makes every card, then plays each seat: always the first card, and `keep` seats stay private. */
function battles(count, { keep = [], ...options } = {}) {
  const s = open({ count, onReady: null, ...options });
  begin(s);
  for (let i = 0; i < count; i += 1) { s.card(); s.tap('이 그림으로 할게요'); }
  const run = s.run = { names: [] };
  s.receive();
  s.play = seat => {
    while (s.cls('vcard').length) s.cls('vcard')[0].click();
    const words = s.text(s.shell.root);
    for (const name of NAMES.slice(0, count).filter(n => n !== NAMES[seat])) assert.ok(!words.includes(name), `${name} is hidden until the press`);
    s.cls('hold')[0].click();
    run.names.push(s.heading().replace(' 님이에요!', ''));
  };
  s.leave = seat => { s.tap(keep.includes(seat) ? '혼자만 알고 있을게요' : '모두에게 공개할게요!'); if (seat + 1 < count) s.receive(); };
  return s;
}

test('frames 76-79: two hidden cards, a tag that counts, Back undoes a pick, the owner is nowhere', () => {
  const s = battles(6);
  assert.equal(s.heading(), '더 끌리는 카드를 눌러 주세요');
  assert.equal(s.cls('tag')[0].getAttribute('aria-label'), '지우 님, 네 번 가운데 첫 번째');
  const first = s.cls('vcard').map(n => s.text(n));
  assert.equal(first.length, 2);
  s.cls('vcard')[1].click();
  assert.match(s.cls('tag')[0].getAttribute('aria-label'), /두 번째$/);
  s.back();
  assert.deepEqual(s.cls('vcard').map(n => s.text(n)), first);
  assert.ok(!s.button('앞에서 본 내용도 볼게요'));
  for (let i = 0; i < 3; i += 1) s.cls('vcard')[0].click();
  assert.equal(s.heading(), '마지막이에요!');
  assert.equal(s.cls('vcard')[0].children.filter(n => n.className === 'good').length, 1);
  s.tap('앞에서 본 내용도 볼게요');
  assert.equal(s.cls('vcard')[0].doc.focused?.className, 'vcard', 'focus moves to the card that got the lines');
  assert.equal(s.cls('vcard')[0].children.filter(n => n.className === 'good').length, 3);
  assert.ok(!s.button('앞에서 본 내용도 볼게요'));
  s.cls('vcard')[0].click();
  assert.ok(s.shell.root.className.includes('phone--night'));
  assert.equal(s.text(s.cls('hold')[0]), '꾹 누르면 이름이 열려요');
  // the click that ends a short touch does not open it
  s.cls('hold')[0].listeners.click({ detail: 1 });
  assert.equal(s.cls('hold').length, 1);
});

test('frame 79: only a finger that stays opens the name', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = battles(3);
  s.cls('vcard')[0].click();
  s.cls('hold')[0].listeners.pointerdown({ button: 0 });
  t.mock.timers.tick(300);
  s.cls('hold')[0].listeners.pointerup({});
  t.mock.timers.tick(2000);
  assert.equal(s.cls('hold').length, 1);
  s.cls('hold')[0].listeners.pointerdown({ button: 0 });
  t.mock.timers.tick(700);
  assert.match(s.heading(), / 님이에요!$/);
});

test('frames 80-87: names, own order, ranking from the bottom, pair, gathered page', () => {
  const calls = [], count = 6;
  const s = battles(count, {
    ending: {
      cards: 5, best: () => null, tieLine: (a, b) => `${a}>${b}`, onNext: (seat, done) => done(),
      paint: (box, seat, redo, mark) => calls.push([seat, mark.seats]),
    },
  });
  for (let seat = 0; seat < count; seat += 1) {
    s.play(seat);
    if (seat === 0) {
      s.tap('내가 고른 순서를 볼게요');
      assert.equal(s.title(), '내가 고른 순서');
      assert.equal(s.cls('rank')[0].children.length, count - 1);
      assert.ok(s.text(s.cls('rank')[0].children[0]).includes(s.run.names[0]));
      s.tap('돌아갈게요');
    }
    s.leave(seat);
  }
  while (s.heading() === '서로를 골랐어요!') s.cls('foot')[0].children[0].click();
  let opened = 0;
  assert.ok(s.heading().endsWith('누구일까요?'));
  while (s.button('열어 주세요!')) {
    s.tap('열어 주세요!');
    opened += 1;
    s.cls('foot')[0].children[0].click();
  }
  assert.equal(opened, count);
  assert.equal(s.cls('rank')[0].children.length, count);
  assert.equal(s.text(s.cls('rank')[0]).match(/\d표/g).length, count);
  s.tap('이상형과의 궁합을 볼게요!');
  assert.equal(s.heading(), `0>${NAMES.indexOf(s.run.names[0])}`);
  s.tap('다음 장을 볼게요');
  assert.equal(s.title(), '한눈에 보는 결과');
  assert.ok(s.text(s.cls('shead')[0]).includes(`${s.run.names[0]} 님!`));
  assert.ok(s.cls('traits')[0].children.length > 3);
  assert.deepEqual(calls, [[0, [NAMES.indexOf(s.run.names[0])]]]);
  s.tap('카드를 바꿔 한 번 더 할게요!');
  assert.equal(s.heading(), '내 이상형이 이 안에 있어요');
});

test('a name kept private is on no shared page; three players see no counts', () => {
  const s = battles(3, { keep: [0, 1, 2] });
  for (let seat = 0; seat < 3; seat += 1) { s.play(seat); s.leave(seat); }
  assert.ok(s.heading().endsWith('누구일까요?'), 'no mutual page');
  s.tap('한꺼번에 볼게요');
  assert.doesNotMatch(s.text(s.shell.root), /\d표/);
  assert.ok(!s.button('이상형과의 궁합을 볼게요!'));
  s.tap('결과를 한눈에 볼게요!');
  assert.match(s.text(s.cls('shead')[0]), /비밀이에요/);
  assert.equal(s.cls('traits').length, 0);
});

test('the words pass the copy rules; no words in the modules; styles use tokens only', () => {
  const { lexicon } = loadBaseline();
  const hits = ['label', 'sentence'].flatMap(kind => Object.entries(pack.ui[kind])
    .flatMap(([key, value]) => inspect(value, kind, lexicon).map(hit => `${key}: ${hit.rule}`)));
  // Mockup wording the gate reports; to be registered as caps in tools/copy-plain.play.json, nothing else may hit.
  assert.deepEqual(hits, ['sum.title: metaphor', 'sum.who: metaphor', 'how.calc: length', 'head.contact: ending', 'head.either: ending',
    'head.sulk: ending', 'mutual.names: ending', 'sum.head: ending', 'sum.ideal: ending']);
  const tokens = read('../../../public/assets/play-tokens.css');
  const css = read('../../../public/assets/play-ideal.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsl\(/);
  const art = read('./ideal-type-art.js') + read('../art/stage.js');
  for (const source of [read('./ideal-type.js'), read('./ideal-battle.js'), art]) assert.doesNotMatch(source, /[가-힣]/);
  assert.doesNotMatch(art, /(fill|stroke)="#/);
  for (const [, name] of (css + art).matchAll(/var\((--[\w-]+)/g)) assert.ok(name === '--d' || tokens.includes(`${name}:`), name); // --d is the delay in the art
});

test('Back from the first page of a card keeps the picked strengths', () => {
  const s = open();
  begin(s);
  s.receive();
  [0, 1].forEach(i => s.options()[i].click());
  const picked = s.pressed();
  s.back();
  s.receive();
  assert.deepEqual(s.pressed(), picked);
});

test('frame 75: with its words the photo is asked about first; another one lets the first go', () => {
  const sentence = { ...pack.ui.sentence, 'photo.head': 'head', 'photo.sub': 'sub', 'photo.use': 'use', 'photo.other': 'other' };
  const s = open({ pack: { ...pack, ui: { ...pack.ui, sentence } } });
  begin(s);
  s.card();
  const choose = () => {
    const input = s.shell.root.all(n => n.tagName === 'input')[0];
    input.files = [{ type: 'image/png' }];
    input.listeners.change();
  };
  choose();
  assert.equal(s.heading(), 'head');
  s.tap('other');
  assert.deepEqual(s.revoked, ['blob:photo']);
  choose();
  s.shell.root.all(n => n.tagName === 'img')[0].listeners.error();
  assert.equal(s.heading(), '카드에 넣을 그림을 골라 주세요');
  assert.equal(s.revoked.length, 2);
  choose();
  s.back();
  assert.equal(s.revoked.length, 3);
  choose();
  s.tap('use');
  assert.equal(s.revoked.length, 3, 'a photo on a card stays');
  assert.equal(s.heading(), '서연 님 차례예요');
});

test('a photo that cannot be shown leaves a drawn picture on the card', () => {
  const s = open({ onReady: null });
  begin(s);
  for (let i = 0; i < 3; i += 1) {
    s.card();
    const input = s.shell.root.all(n => n.tagName === 'input')[0];
    input.files = [{ type: 'image/png' }];
    input.listeners.change();
    s.tap('이 사진을 넣을게요!');
  }
  s.receive();
  const [card] = s.cls('vcard'), photo = card.children[0];
  assert.equal(photo.tagName, 'img');
  photo.listeners.error();
  assert.equal(card.children[0].className, 'cover');
});

test('Back on the ranking pages steps back and never starts the game over', () => {
  const s = battles(3);
  for (let seat = 0; seat < 3; seat += 1) { s.play(seat); s.leave(seat); }
  while (s.heading() === '서로를 골랐어요!') s.cls('foot')[0].children[0].click();
  const first = s.heading();
  s.tap('열어 주세요!');
  const opened = s.heading();
  s.tap('다음 순위도 볼게요');
  s.back();
  assert.equal(s.heading(), opened);
  s.back();
  assert.equal(s.heading(), first);
  s.tap('한꺼번에 볼게요');
  s.back();
  assert.equal(s.heading(), first);
});

test('Back to the start keeps the game and its photos; a new game lets the photos go', () => {
  const RESUME = '하던 놀이를 이어서 할게요', s = open();
  s.tap('놀이 방법 보기');
  s.back();
  assert.equal(s.cls('sheet').length, 0);
  assert.equal(s.exits.length, 0);
  begin(s);
  s.card();
  const input = s.shell.root.all(n => n.tagName === 'input')[0];
  input.files = [{ type: 'image/png' }];
  input.listeners.change();
  s.tap('이 사진을 넣을게요!');
  s.back();
  assert.equal(s.revoked.length, 0);
  s.tap(RESUME);
  assert.equal(s.heading(), '서연 님 차례예요');
  s.back();
  s.tap('내 카드를 만들게요!');
  assert.deepEqual(s.revoked, ['blob:photo']);
  s.back();
  s.tap(RESUME);
  s.tap('내 카드를 만들게요!');
  assert.equal(s.heading(), '지우 님 차례예요', 'the new game, not the left one');
});

test('very narrow phones have their own columns', () => {
  const css = read('../../../public/assets/play-ideal.css');
  assert.match(css, /@media \(max-width: 300px\)[\s\S]*\.pics--3 \{ grid-template-columns: 1fr 1fr/);
});

test('a hidden phone covers a card being made and keeps what was picked', () => {
  const s = open();
  begin(s);
  s.receive();
  s.options()[0].click();
  const picked = s.pressed();
  assert.equal(picked.length, 1);
  s.hide();
  assert.equal(s.heading(), '지우 님 차례예요');
  s.receive();
  assert.deepEqual(s.pressed(), picked);
});

test('a hidden phone covers an opened name and the own order, and a finger held then opens nothing', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = battles(3);
  while (s.cls('vcard').length) s.cls('vcard')[0].click();
  s.cls('hold')[0].listeners.pointerdown({ button: 0 });
  s.hide();
  t.mock.timers.tick(2000);
  assert.equal(s.cls('hold').length, 1);
  s.cls('hold')[0].click();
  const opened = s.heading();
  assert.match(opened, / 님이에요!$/);
  s.hide();
  assert.equal(s.cls('hold').length, 1);
  s.cls('hold')[0].click();
  assert.equal(s.heading(), opened);
  s.tap('내가 고른 순서를 볼게요');
  s.hide();
  assert.equal(s.cls('hold').length, 1);
});

test('the close-friend switch changed after Back: the paused page is not offered again', () => {
  const s = open({ flags: { v2PlayClose: true }, closePack, close: true });
  const toggle = () => s.shell.root.all(n => n.attrs.role === 'switch')[0];
  s.tap('내 카드를 만들게요!');
  s.back();
  assert.ok(s.button('하던 놀이를 이어서 할게요'));
  toggle().click();
  assert.equal(s.button('하던 놀이를 이어서 할게요'), undefined);
  // Opened again from the list: the same game, with the switch still off and still no offer.
  assert.equal(s.game.reopen(), true);
  assert.equal(toggle().getAttribute('aria-checked'), 'false');
  assert.equal(s.button('하던 놀이를 이어서 할게요'), undefined);
});

test('opted out of spicy content: no close-friend switch and no close-friend card', t => {
  setSpicyOptOut(true);
  t.after(() => setSpicyOptOut(false));
  const s = open({ flags: { v2PlayClose: true }, closePack, close: true });
  assert.equal(s.cls('spicy').length, 0);
  s.tap('내 카드를 만들게요!');
  assert.ok(!s.games[0].categories.includes('close'));
});

test('opted out while a game with the switch on is paused: its page is not offered again', t => {
  t.after(() => setSpicyOptOut(false));
  const s = open({ flags: { v2PlayClose: true }, closePack, close: true });
  s.tap('내 카드를 만들게요!');
  s.back();
  assert.ok(s.button('하던 놀이를 이어서 할게요'));
  setSpicyOptOut(true);
  assert.equal(s.game.reopen(), true);
  assert.equal(s.cls('spicy').length, 0);
  assert.equal(s.button('하던 놀이를 이어서 할게요'), undefined);
});

test('opted out on the start screen itself: resume does not bring the close-friend page back', t => {
  t.after(() => setSpicyOptOut(false));
  const s = open({ flags: { v2PlayClose: true }, closePack, close: true });
  begin(s);
  s.back();
  setSpicyOptOut(true);
  s.tap('하던 놀이를 이어서 할게요');
  assert.equal(s.heading(), '내 이상형이 이 안에 있어요', 'still the start screen');
  assert.equal(s.cls('spicy').length, 0);
  assert.equal(s.button('하던 놀이를 이어서 할게요'), undefined);
});
