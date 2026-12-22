/* Shared game parts (job A5): handover (frame 6) and hold-to-see (frames 16-17).
 * Observes: handover.js and hold.js on the real shell against a minimal DOM stand-in, content/ko/_play/parts.json,
 * and the text of play.css. Does not observe: real layout, real touch events, or a comparison with the mockup CSS. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mountShell } from '../shell.js';
import { showHandover } from './handover.js';
import { showHold, HOLD_OPEN_MS } from './hold.js';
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

test('reduced motion: the same behaviour, and play.css stops every animation', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = hold({ matchMedia: () => ({ matches: true }) });
  s.cls('quiet').click();
  t.mock.timers.tick(HOLD_OPEN_MS);
  assert.ok(s.closed());
  const css = read('../../../public/assets/play.css');
  assert.match(css, /prefers-reduced-motion: reduce\) \{\s*\.play-root, \.play-root \*[^{]*\{ animation: none !important/);
  assert.match(css, /\.play-root \.hold \{[^}]*touch-action: none/);
});

test('all words are plain', () => {
  const { lexicon } = loadBaseline();
  const hits = Object.entries(pack.buckets).flatMap(([kind, bucket]) =>
    bucket.items.flatMap(item => inspect(item.text, kind, lexicon).map(hit => `${item.key}: ${hit.rule}`)));
  assert.deepEqual(hits, []);
});
