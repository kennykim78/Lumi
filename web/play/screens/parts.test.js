/* Shared game parts (job A5): handover (frame 6) and hold-to-see (frames 16-17).
 * Observes: handover.js and hold.js on the real shell against a minimal DOM stand-in, content/ko/_play/parts.json,
 * and the text of play.css. Does not observe: real layout, real touch events, or a comparison with the mockup CSS. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mountShell } from '../shell.js';
import { showHandover } from './handover.js';
import { showHold, HOLD_OPEN_MS } from './hold.js';
import { showTiles } from './tiles.js';
import { showDrum } from './drum.js';
import { showFlip, playsRow } from './flip.js';
import { showWheel, SPIN_MS } from './wheel.js';
import { drumArt, cardBack, wheelArt } from '../art/parts.js';
import { inspect, loadBaseline } from '../../../tools/copy-plain.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const pack = JSON.parse(read('../../../content/ko/_play/parts.json'));

class Node {
  constructor(tag, doc) { this.tagName = tag; this.doc = doc; this.children = []; this.attrs = {}; this.listeners = {}; this.className = ''; this.textContent = ''; this.innerHTML = ''; this.parentNode = null; }
  appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
  replaceChildren(...next) { this.children = []; next.forEach(n => this.appendChild(n)); }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  getAttribute(name) { return this.attrs[name] ?? null; }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  fire(type, event = {}) { this.listeners[type]?.({ preventDefault() {}, ...event }); }
  click() { this.fire('click'); }
  focus() { Node.focused = this; }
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
  doc.count = () => Object.values(doc.listeners).reduce((sum, set) => sum + set.size, 0);
  return doc;
}
function mount(extra = {}) {
  const doc = fakeDoc(), host = doc.createElement('div');
  const shell = mountShell({ host, doc, backLabel: 'back', ...extra });
  const cls = name => shell.root.all(n => n.className.split(' ').includes(name))[0];
  /** Everything a reader of the DOM could find: text, markup and attributes. */
  const dom = () => shell.root.all(() => true).map(n => `${n.textContent} ${n.innerHTML} ${Object.values(n.attrs)}`).join(' ');
  return { doc, shell, cls, dom };
}
const SECRET = 'SECRET-ANSWER';

function handover({ name = '현우', ...rest } = {}) {
  const env = mount(), got = [], skipped = [];
  const onReceive = () => {
    got.push(1);
    env.shell.show({ paint(body) { const p = env.doc.createElement('p'); p.textContent = SECRET; body.appendChild(p); } });
  };
  showHandover({ shell: env.shell, pack, doc: env.doc, title: 'T', name, seat: 2, total: 4, onReceive, onSkip: () => skipped.push(1), ...rest });
  return { ...env, got, skipped };
}

test('frame 6: the question is not in the DOM before "received"', () => {
  const s = handover();
  assert.ok(!s.dom().includes(SECRET));
  assert.equal(s.shell.root.querySelector('h3').textContent, '현우 님 차례예요');
  assert.equal(s.cls('btn').textContent, '제가 현우예요');
  assert.equal(s.cls('tag--who').getAttribute('aria-label'), '현우 님 차례, 4명 가운데 3번째');
  assert.ok(s.dom().includes('3 / 4'));
  s.cls('btn').click();
  s.got.length === 1 || assert.fail('onReceive not called');
  assert.ok(s.dom().includes(SECRET));
});

test('frame 6: a name with a final consonant, and resting this round', () => {
  const s = handover({ name: '지훈' });
  assert.equal(s.cls('btn').textContent, '제가 지훈이에요');
  s.cls('quiet').click();
  assert.equal(s.skipped.length, 1);
  assert.equal(s.got.length, 0);
});

test('frame 6: a second tap on "received" does nothing', () => {
  const s = handover();
  const button = s.cls('btn');
  button.click(); button.click();
  assert.equal(s.got.length, 1);
});

function hold(extra) {
  const env = mount(extra), made = [], done = [];
  showHold({
    shell: env.shell, pack, doc: env.doc, title: 'T', name: '지우', art: '<svg data-lock></svg>',
    secret: () => { made.push(1); return { art: '<svg data-end></svg>', heading: SECRET, text: 'SECRET-LINE' }; },
    onDone: () => done.push(1),
  });
  const closed = () => !env.dom().includes(SECRET) && !env.dom().includes('SECRET-LINE') && !env.dom().includes('data-end');
  return { ...env, made, done, closed };
}

test('frame 16: nothing of the answer exists before the press', () => {
  const s = hold();
  assert.ok(s.closed());
  assert.equal(s.made.length, 0);
  assert.equal(s.cls('hold').querySelector('b').textContent, '지우 님만 꾹 눌러 주세요');
});

test('frame 17: open while held, gone on release, cancel and hidden page', () => {
  const s = hold();
  for (const end of ['pointerup', 'pointercancel', 'visibilitychange']) {
    s.cls('hold').fire('pointerdown', { pointerId: 1, button: 0 });
    assert.ok(!s.closed(), end);
    s.doc.fire('pointerup', { pointerId: 9 });
    assert.ok(!s.closed(), 'another finger does not close');
    s.doc.fire(end, { pointerId: 1 });
    assert.ok(s.closed(), end);
    assert.ok(s.cls('hold'), end);
  }
});

test('one finger: done is not there before the first look, and stays after release without the answer', () => {
  const s = hold();
  assert.ok(!s.cls('btn'));
  s.cls('hold').fire('pointerdown', { pointerId: 1, button: 0 });
  s.doc.fire('pointerup', { pointerId: 1 });
  assert.ok(s.closed());
  assert.ok(s.cls('hold') && s.cls('quiet'), 'the answer can be looked at again');
  assert.equal(s.cls('btn').textContent, '다 봤어요');
  s.cls('btn').click(); s.cls('btn').click();
  assert.equal(s.done.length, 1);
  assert.ok(s.closed());
});

test('frame 17: focus goes to the answer on opening and back to the hold button on closing', () => {
  const s = hold();
  s.cls('hold').fire('keydown', { key: 'Enter' });
  assert.equal(Node.focused, s.shell.root.querySelector('h3'), 'not the done button: a held key would press it');
  s.doc.fire('keyup', { key: 'Enter' });
  assert.equal(Node.focused, s.cls('hold'));
});

test('frame 17: Space and Enter hold too, other keys and the right button do not', () => {
  const s = hold();
  for (const key of [' ', 'Enter']) {
    s.cls('hold').fire('keydown', { key });
    assert.ok(!s.closed());
    s.doc.fire('keyup', { key });
    assert.ok(s.closed());
  }
  s.cls('hold').fire('keydown', { key: 'Tab' });
  s.cls('hold').fire('pointerdown', { pointerId: 1, button: 2 });
  assert.ok(s.closed());
});

test('frame 16: the five second way opens and closes again', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = hold();
  assert.equal(HOLD_OPEN_MS, 5000);
  s.cls('quiet').click();
  assert.ok(!s.closed());
  t.mock.timers.tick(HOLD_OPEN_MS - 1);
  assert.ok(!s.closed());
  t.mock.timers.tick(1);
  assert.ok(s.closed());
});

test('frame 17: done closes the answer first and counts once, also from a second finger', () => {
  const s = hold();
  s.cls('hold').fire('pointerdown', { pointerId: 1, button: 0 });
  const done = s.cls('btn');
  done.fire('pointerdown', { pointerId: 2, button: 0 });
  done.click();
  assert.equal(s.done.length, 1);
  assert.ok(s.closed());
});

test('dispose stops the five second timer and takes its listeners off the page', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = hold();
  const button = s.cls('hold');
  s.cls('quiet').click();
  s.shell.dispose();
  assert.equal(s.doc.count(), 0);
  t.mock.timers.tick(HOLD_OPEN_MS);
  button.fire('pointerdown', { pointerId: 1, button: 0 });
  assert.equal(s.made.length, 1);
});

test('reduce-motion setting on: the same behaviour, and play.css has no still version', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = hold({ matchMedia: () => ({ matches: true }) });
  s.cls('quiet').click();
  t.mock.timers.tick(HOLD_OPEN_MS);
  assert.ok(s.closed());
  const css = read('../../../public/assets/play.css');
  assert.doesNotMatch(css, /prefers-reduced-motion/);
  assert.match(css, /\.play-root \.hold \{[^}]*touch-action: none/);
});

const words = root => root.all(() => true).map(n => n.textContent).filter(Boolean);

test('frame 7: the answer tiles hide the moment one is pressed', () => {
  const s = mount(), picked = [];
  showTiles({
    shell: s.shell, pack, doc: s.doc, title: 'T', seat: 2, total: 4, name: '현우', question: 'QUESTION',
    options: ['A-ONE', 'B-TWO', 'C-THREE', 'D-FOUR'].map(label => ({ label, art: '<svg></svg>' })),
    onPick: index => picked.push([index, s.dom().includes('B-TWO'), s.dom().includes('QUESTION')]),
    onSkip: () => picked.push('skip'),
  });
  assert.ok(s.cls('pics--2'));
  assert.ok(s.cls('tag--who'));
  assert.equal(s.cls('quiet').textContent, '이 질문은 넘어갈게요');
  const tile = s.cls('pics').children[1], skip = s.cls('quiet');
  tile.click(); tile.click(); skip.click();
  assert.deepEqual(picked, [[1, false, false]]);
});

test('frame 7: three choices use three columns, and skipping hides the question too', () => {
  const s = mount(), seen = [];
  showTiles({
    shell: s.shell, pack, doc: s.doc, title: 'T', seat: 0, total: 3, name: '지우', question: 'QUESTION',
    options: ['a', 'b', 'c'].map(label => ({ label, art: '' })), onPick: () => seen.push('pick'),
    onSkip: () => seen.push(s.dom().includes('QUESTION')),
  });
  assert.ok(s.cls('pics--3'));
  s.cls('quiet').click();
  assert.deepEqual(seen, [false]);
});

test('frame 48: the drum roll is a night screen that holds no answer and opens once', () => {
  const s = mount(), opened = [];
  showDrum({ shell: s.shell, pack, doc: s.doc, title: 'T', line: 'LINE', openLabel: 'OPEN', onOpen: () => opened.push(1) });
  assert.ok(s.shell.root.className.includes('phone--night'));
  assert.equal(s.shell.root.querySelector('h3').textContent, '두구두구두구!');
  assert.equal(s.cls('art').getAttribute('aria-label'), '북을 두드리며 결과를 기다리는 그림');
  assert.ok(s.cls('art').innerHTML.includes('class="st1"'));
  s.cls('btn').click(); s.cls('btn').click();
  assert.equal(opened.length, 1);
});

test('frame 95: card backs only, then one press turns them all', () => {
  const s = mount(), flips = [];
  showFlip({ shell: s.shell, pack, doc: s.doc, title: 'T', art: '<svg data-prize></svg>', count: 4, onFlip: () => flips.push(1) });
  const cards = s.cls('four').children;
  assert.equal(cards.length, 4);
  assert.equal(new Set(cards.map(c => c.innerHTML)).size, 1, 'the backs tell nothing');
  assert.equal(s.shell.root.querySelector('h3').textContent, '모두 냈어요!');
  assert.equal(s.cls('btn').textContent, '한꺼번에 뒤집을게요!');
  s.cls('btn').click(); s.cls('btn').click();
  assert.equal(flips.length, 1);
});

test('frame 96: the turned cards in a row, with the ones that are out', () => {
  const s = mount();
  const row = playsRow({ doc: s.doc, players: [{ name: '지우', art: '<svg></svg>', out: true }, { name: '서연', art: '<svg></svg>' }] });
  assert.equal(row.className, 'plays');
  assert.deepEqual(row.children.map(c => c.className), ['out', '']);
  assert.deepEqual(words(row), ['지우', '서연']);
});

function wheel(extra = {}, pick = 1) {
  const env = mount(extra), done = [];
  showWheel({
    shell: env.shell, pack, doc: env.doc, title: 'T', heading: 'HEAD', text: 'TEXT', spinLabel: 'SPIN',
    icons: ['<svg data-i="0"></svg>', '<svg data-i="1"></svg>', '<svg data-i="2"></svg>', '<svg data-i="3"></svg>'],
    pick, onDone: index => done.push(index),
  });
  return { ...env, done };
}

test('frame 157: four slices as drawn in the mockup, with the pointer outside the turning part', () => {
  const art = wheelArt(['<svg></svg>', '<svg></svg>', '<svg></svg>', '<svg></svg>']);
  assert.ok(art.includes('M130 140L130.0 20.0A120 120 0 0 1 250.0 140.0Z'));
  assert.ok(art.includes('translate(165.15 58.85)'));
  assert.ok(art.includes('translate(54.85 169.15)'));
  assert.match(art, /<\/g><\/g><path d="M114 4h32l-16 32Z" fill="var\(--primary\)"\/><\/svg>$/);
  assert.throws(() => wheelArt(['<svg></svg>']), /slices/);
});

test('the wheel lands the given slice under the pointer, then reports it once', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = wheel();
  assert.equal(s.cls('wheel').getAttribute('aria-label'), '돌림판');
  s.cls('btn').click(); s.cls('btn').click();
  const turn = Number(/--turn:(\d+)deg/.exec(s.cls('wheel').getAttribute('style'))[1]);
  assert.equal((turn + 135) % 360, 0, 'the middle of slice 1 (135 degrees) ends at the top');
  assert.ok(s.cls('wheel').className.includes('wheel--spin'));
  t.mock.timers.tick(SPIN_MS - 1);
  assert.deepEqual(s.done, []);
  t.mock.timers.tick(1);
  assert.deepEqual(s.done, [1]);
});

test('dispose during a spin: nothing is reported', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = wheel();
  s.cls('btn').click();
  s.shell.dispose();
  t.mock.timers.tick(SPIN_MS);
  assert.deepEqual(s.done, []);
});

test('reduce-motion setting on: the wheel still spins before it reports, and the parts add no animation the rule misses', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = wheel({ matchMedia: () => ({ matches: true }) }, 3);
  s.cls('btn').click();
  assert.deepEqual(s.done, []);
  t.mock.timers.tick(SPIN_MS);
  assert.deepEqual(s.done, [3]);
  assert.doesNotMatch(read('../../../public/assets/play.css'), /animation[^;{}]*!important(?<!none !important)/);
});

test('the extra art uses tokens only, closes its tags and has no ids', () => {
  const tokens = read('../../../public/assets/play-tokens.css');
  for (const art of [drumArt(), cardBack(), wheelArt(['', ''])]) {
    const stack = [];
    for (const [, close, name, self] of art.matchAll(/<(\/?)([a-zA-Z]+)[^<>]*?(\/?)>/g)) {
      if (close) assert.equal(stack.pop(), name);
      else if (!self) stack.push(name);
    }
    assert.deepEqual(stack, []);
    assert.doesNotMatch(art, /\sid="|url\(|#[0-9a-fA-F]{3}|undefined|NaN/);
    for (const [, name] of art.matchAll(/var\((--[a-z0-9-]+)\)/g)) if (name !== '--d') assert.ok(tokens.includes(`${name}:`), name);
  }
});

test('play.css has the mockup rules of the parts', () => {
  const css = read('../../../public/assets/play.css');
  assert.match(css, /\.play-root \.hold \{[^}]*border-radius: 26px; background: var\(--primary-soft\)/);
  assert.match(css, /\.play-root \.hold > svg \{ animation: play-float 3s/);
  for (const name of ['play-float', 'play-tw', 'play-stick', 'play-stick2']) assert.ok(css.includes(`@keyframes ${name} `), name);
});

test('all words are plain', () => {
  const { lexicon } = loadBaseline();
  const hits = Object.entries(pack.buckets).flatMap(([kind, bucket]) =>
    bucket.items.flatMap(item => inspect(item.text, kind, lexicon).map(hit => `${item.key}: ${hit.rule}`)));
  assert.deepEqual(hits, []);
});
