/* Play shell (job A1): mount, back, focus, dispose, reduced motion, style tokens.
 * Observes: shell.js against a minimal DOM stand-in, and the text of public/assets/play*.css.
 * Does not observe: real layout or computed colours (captures cover those). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { mountShell, dropLeftoverHold } from './shell.js';
import { openSheet } from './screens/sheet.js';
import { showHandover } from './screens/handover.js';
import { showHold } from './screens/hold.js';
import { showFlip } from './screens/flip.js';

class Node {
  constructor(tag, doc) { this.tagName = tag; this.doc = doc; this.children = []; this.attrs = {}; this.listeners = {}; this.className = ''; this.textContent = ''; this.parentNode = null; }
  appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
  replaceChildren(...next) { this.children = []; next.forEach(n => this.appendChild(n)); }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  getAttribute(name) { return this.attrs[name] ?? null; }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  click() { this.listeners.click?.(); }
  focus() { this.doc.activeElement = this; }
  remove() { const p = this.parentNode; if (p) p.children = p.children.filter(c => c !== this); this.parentNode = null; }
  find(fn) { if (fn(this)) return this; for (const c of this.children) { const hit = c.find(fn); if (hit) return hit; } return null; }
  querySelector(selector) { return this.find(n => n !== this && n.tagName === selector); }
}
function fakeDoc() {
  const doc = { activeElement: null };
  doc.createElement = tag => new Node(tag, doc);
  doc.createElementNS = (_, tag) => new Node(tag, doc);
  doc.head = new Node('head', doc);
  doc.querySelector = selector => doc.head.find(n => `link[data-play-style="${n.getAttribute('data-play-style')}"]` === selector);
  return doc;
}
function mount(extra = {}) {
  const doc = fakeDoc(), host = doc.createElement('div'), exits = [];
  const shell = mountShell({ host, doc, backLabel: 'back-label', onExit: () => exits.push(1), ...extra });
  return { doc, host, exits, shell };
}
const byClass = (root, name) => root.find(n => n.className.split(' ').includes(name));

test('mount adds one root with the chrome, and each style sheet once', () => {
  const { doc, host, shell } = mount();
  shell.show({ title: 'T', paint() {} });
  assert.equal(host.children.length, 1);
  for (const name of ['screen', 'head', 'back', 'body', 'foot']) assert.ok(byClass(shell.root, name), name);
  assert.equal(byClass(shell.root, 'back').getAttribute('aria-label'), 'back-label');
  assert.equal(shell.root.find(n => n.tagName === 'h2').textContent, 'T');
  mountShell({ host, doc, backLabel: 'b' });
  assert.deepEqual(doc.head.children.map(n => n.getAttribute('data-play-style')), ['play-tokens.css', 'play.css']);
});

test('dispose stops all timers, runs cleanups once and removes the root', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const { host, shell } = mount();
  let once = 0, repeat = 0, cleaned = 0;
  shell.show({ paint(body, foot, screen) {
    screen.later(() => once++, 100); screen.every(() => repeat++, 100); screen.onCleanup(() => cleaned++);
  } });
  t.mock.timers.tick(100);
  assert.deepEqual([once, repeat], [1, 1]);
  shell.later(() => once++, 100);
  shell.dispose(); shell.dispose();
  t.mock.timers.tick(10000);
  assert.deepEqual([once, repeat, cleaned], [1, 1, 1]);
  assert.equal(host.children.length, 0);
  shell.later(() => once++, 1); shell.every(() => repeat++, 1); shell.show({ paint() { assert.fail('painted after dispose'); } });
  t.mock.timers.tick(10);
  assert.deepEqual([once, repeat], [1, 1]);
});

test('a new screen stops the timers of the previous one', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const { shell } = mount();
  let fired = 0, cleaned = 0;
  shell.show({ paint(body, foot, screen) { screen.later(() => fired++, 50); screen.every(() => fired++, 50); screen.onCleanup(() => cleaned++); } });
  const stale = shell.current;
  shell.show({ paint() {} });
  stale.later(() => fired++, 1);
  t.mock.timers.tick(500);
  assert.deepEqual([fired, cleaned], [0, 1]);
});

test('back runs the screen handler, else leaves and disposes', () => {
  const { host, shell, exits } = mount();
  let backs = 0;
  shell.show({ onBack: () => backs++, paint() {} });
  byClass(shell.root, 'back').click();
  assert.deepEqual([backs, exits.length], [1, 0]);
  shell.show({ paint() {} });
  const back = byClass(shell.root, 'back');
  back.click(); back.click();
  assert.equal(exits.length, 1);
  assert.equal(host.children.length, 0);
});

test('back closes a sheet over the screen first, and a new screen forgets the sheet', () => {
  const { doc, shell, exits } = mount();
  let backs = 0;
  const screen = () => shell.show({ onBack: () => backs++, paint() {} });
  const back = () => byClass(shell.root, 'back').click();
  screen();
  const opener = doc.createElement('button');
  const open = () => openSheet({ shell, doc, body: byClass(shell.root, 'body'), opener, title: 'how', content: [doc.createElement('ul')], done: 'ok' });
  open();
  const sheet = byClass(shell.root, 'sheet');
  assert.deepEqual([sheet.getAttribute('role'), sheet.getAttribute('aria-modal'), sheet.getAttribute('aria-label')], ['dialog', 'true', 'how']);
  assert.equal(doc.activeElement.tagName, 'h3');
  back();
  assert.deepEqual([byClass(shell.root, 'sheet'), byClass(shell.root, 'dim'), backs], [null, null, 0]);
  assert.equal(doc.activeElement, opener);
  back();
  assert.equal(backs, 1);
  open();
  byClass(shell.root, 'sheet').find(n => n.tagName === 'button').click();
  assert.equal(byClass(shell.root, 'sheet'), null);
  back();
  assert.equal(backs, 2, 'the closed sheet takes no more presses');
  open();
  screen();
  back();
  assert.deepEqual([backs, exits.length], [3, 0]);
});

test('a sheet keeps Tab inside, closes on Escape, and lets go of the keyboard', () => {
  const { doc, shell } = mount();
  const keys = new Set();
  doc.addEventListener = (type, fn) => keys.add(fn);
  doc.removeEventListener = (type, fn) => keys.delete(fn);
  const press = (key) => {
    let stopped = false;
    for (const fn of [...keys]) fn({ key, preventDefault: () => { stopped = true; } });
    return stopped;
  };
  shell.show({ paint() {} });
  const opener = doc.createElement('button');
  openSheet({ shell, doc, body: byClass(shell.root, 'body'), opener, title: 'how', content: [], done: 'ok' });
  assert.equal(press('Tab'), true);
  assert.equal(doc.activeElement.textContent, 'ok');
  assert.equal(press('a'), false);
  assert.equal(press('Escape'), true);
  assert.equal(byClass(shell.root, 'sheet'), null);
  assert.equal(doc.activeElement, opener);
  assert.equal(keys.size, 0);
  assert.equal(press('Tab'), false);
});

test('focus moves to the screen heading, or to the title when there is none', () => {
  const { doc, shell } = mount();
  shell.show({ title: 'T', paint(body) { body.appendChild(doc.createElement('h3')); } });
  assert.equal(doc.activeElement.tagName, 'h3');
  assert.equal(doc.activeElement.getAttribute('tabindex'), '-1');
  shell.show({ title: 'T', paint() {} });
  assert.equal(doc.activeElement.tagName, 'h2');
});

/** What a screen reader takes from the nearest aria-live above the node. */
const liveOf = node => {
  for (let n = node; n; n = n.parentNode) if (n.getAttribute('aria-live') !== null) return n.getAttribute('aria-live');
  return 'off';
};

test('secret text is in no live region, and each new screen still focuses its heading', () => {
  const { doc, host, shell } = mount();
  host.setAttribute('aria-live', 'polite'); // the app root, public/index.html and join.html
  doc.addEventListener = doc.removeEventListener = () => {};
  const pack = JSON.parse(readFileSync(new URL('../../content/ko/_play/parts.json', import.meta.url), 'utf8'));
  const focused = () => [doc.activeElement.tagName, doc.activeElement.parentNode.className];

  showHandover({ shell, pack, doc, title: 'T', name: 'A', seat: 0, total: 3, onReceive() {}, onSkip() {} });
  assert.deepEqual(focused(), ['h3', 'h']);
  showHold({ shell, pack, doc, title: 'T', name: 'A', art: '', secret: () => ({ art: '', heading: 'secret-head', text: 'secret-text' }), onDone() {} });
  assert.deepEqual(focused(), ['h2', 'head']);
  byClass(shell.root, 'quiet').click();
  for (const text of ['secret-head', 'secret-text']) {
    const node = shell.root.find(n => n.textContent === text);
    assert.ok(node, text);
    assert.equal(liveOf(node), 'off', text);
  }
  showFlip({ shell, pack, doc, title: 'T', art: '', count: 2, onFlip() {} });
  assert.deepEqual(focused(), ['h3', 'h']);
});

test('night screens, the header tag and reduced motion', () => {
  const { shell } = mount({ matchMedia: query => ({ matches: query === '(prefers-reduced-motion: reduce)' }) });
  assert.equal(shell.reducedMotion, true);
  shell.show({ night: true, tag: shell.countTag(4, 'four'), paint() {} });
  assert.match(shell.root.className, /phone--night/);
  const tag = byClass(shell.root, 'tag');
  assert.equal(tag.getAttribute('aria-label'), 'four');
  shell.show({ paint() {} });
  assert.doesNotMatch(shell.root.className, /phone--night/);
  assert.equal(byClass(shell.root, 'tag'), null);
  assert.equal(mount().shell.reducedMotion, false);
});

test('the app tab bar is away while the play is up, and comes back on leaving', () => {
  const doc = fakeDoc(), host = doc.createElement('div'), bar = { hidden: false }, classes = new Set(['has-tabbar']);
  doc.body = { classList: { contains: n => classes.has(n), add: n => classes.add(n), remove: n => classes.delete(n) } };
  const find = doc.querySelector;
  doc.querySelector = selector => selector === '.tabbar' ? bar : find(selector);
  const shell = mountShell({ host, doc, backLabel: 'b' });
  assert.deepEqual([bar.hidden, classes.has('has-tabbar')], [true, false]);
  shell.dispose();
  assert.deepEqual([bar.hidden, classes.has('has-tabbar')], [false, true]);
  // A bar that something else had hidden stays hidden.
  bar.hidden = true;
  mountShell({ host, doc, backLabel: 'b' }).dispose();
  assert.equal(bar.hidden, true);
});

test('a reload during a play leaves a held entry: it is taken back once, and only then', () => {
  const page = state => {
    const win = { backs: 0, heard: [], addEventListener: (type) => win.heard.push(type) };
    win.history = { state, back: () => win.backs++ };
    return win;
  };
  const left = page({ lumiPlay: true }), clean = page({ lumiCodeForm: true }), bare = page(null);
  for (const win of [left, clean, bare]) dropLeftoverHold(win);
  assert.deepEqual([left.backs, clean.backs, bare.backs], [1, 0, 0]);
  assert.deepEqual(left.heard, ['popstate'], 'the pop it fires is marked as our own');
  dropLeftoverHold(undefined);
});

const assets = new URL('../../public/assets/', import.meta.url);
const sheets = readdirSync(assets).filter(n => /^play.*\.css$/.test(n))
  .map(n => [n, readFileSync(new URL(n, assets), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')]);

test('every CSS variable used by the play sheets is defined by the play sheets', () => {
  assert.ok(sheets.length >= 2);
  const all = sheets.map(([, css]) => css).join('\n');
  const declared = new Set([...all.matchAll(/(?<![\w-])(--[\w-]+)\s*:/g)].map(m => m[1]));
  const used = [...all.matchAll(/var\(\s*(--[\w-]+)/g)].map(m => m[1]);
  assert.ok(used.length > 0);
  assert.deepEqual([...new Set(used.filter(name => !declared.has(name)))], []);
  for (let i = 1; i <= 8; i++) for (const part of ['body', 'ink', 'cheek']) assert.ok(declared.has(`--play-p${i}-${part}`), `player ${i} ${part}`);
});

test('no hex colour outside the token sheet, tokens stay scoped, motion can be turned off', () => {
  for (const [name, css] of sheets) {
    assert.doesNotMatch(css, /:root/, name);
    if (name !== 'play-tokens.css') assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/, name);
  }
  for (const file of readdirSync(new URL('./', import.meta.url), { recursive: true }).filter(n => n.endsWith('.js') && !n.endsWith('.test.js'))) {
    assert.doesNotMatch(readFileSync(new URL(file.replaceAll('\\', '/'), import.meta.url), 'utf8'), /['"`]#[0-9a-fA-F]{3,8}\b/, file);
  }
  assert.match(sheets.find(([n]) => n === 'play.css')[1], /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});
