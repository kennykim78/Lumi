import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { FakeNode, byClass, walk, serialize, roomOf, PACK, offLabels } from './boardQueueHarness.js';
import { initI18n, t } from './i18nClient.js';
import { _resetFlags, _setFlagsForTest } from './flags.js';
import { generateBoard } from '../engine/board.js';
import { BoardView } from './boardView.js';
import { _resetQueueMemoryForTest, rememberQueue } from './boardQueue.js';
import { createGroupEntryOrder, resetGroupEntryOrderForTest } from './groupEntryOrder.js';

// DOM and deterministic result checks only: no browser layout or real network.
class Node extends FakeNode {
  appendChild(child) {
    if (child.parentNode) child.parentNode.children.splice(child.parentNode.children.indexOf(child), 1);
    return super.appendChild(child);
  }
  insertBefore(child, reference) {
    if (child.parentNode) child.parentNode.children.splice(child.parentNode.children.indexOf(child), 1);
    const index = this.children.indexOf(reference);
    child.parentNode = this;
    this.children.splice(index < 0 ? this.children.length : index, 0, child);
    return child;
  }
}
const one = (root, cls) => byClass(root, cls)[0];
async function env(on = true, locale = 'ko') {
  installEnv();
  document.createElement = tag => new Node(tag);
  document.createElementNS = (_, tag) => new Node(tag);
  document.createTextNode = text => Object.assign(new Node('#text'), { textContent: text });
  _resetFlags(); _resetQueueMemoryForTest(); resetGroupEntryOrderForTest();
  _setFlagsForTest({ v2Category4: true, v2EntryScreens: on });
  await initI18n(locale);
}
const permutations = [
  ['bestMatch', 'seating', 'activities'], ['bestMatch', 'activities', 'seating'],
  ['seating', 'bestMatch', 'activities'], ['seating', 'activities', 'bestMatch'],
  ['activities', 'bestMatch', 'seating'], ['activities', 'seating', 'bestMatch'],
];
const choose = (root, id) => byClass(root, 'entry-group__option').find(n => n.getAttribute('data-group-order') === id).click();
const kind = node => node.className.includes('v2-group-result__seating') ? 'seating'
  : node.className.includes('board-hero') ? 'bestMatch' : 'activities';

test('group entry: all six orders reveal the chosen category first; completed results and engine data stay equal', async () => {
  for (const locale of ['ko', 'vi']) for (const selected of permutations) {
    await env(true, locale);
    const room = roomOf(6, 'entry-group-deterministic');
    const board = generateBoard(room, PACK, { closeFriends: false });
    const before = JSON.stringify(board);
    const labels = { ...offLabels(t), motion: { schedule: () => 1, cancel: () => {} } };
    const root = BoardView(board, labels, () => {});
    const items = byClass(root, 'board-queue__item');
    assert.ok(items.length > 3);
    assert.equal(byClass(root, 'entry-group__option').length, 3);
    assert.ok(items.every(node => node.hidden));
    assert.equal(one(root, 'entry-group__start').disabled, true);
    assert.equal(one(root, 'entry-group__queue').hidden, true);
    selected.forEach(id => choose(root, id));
    assert.deepEqual(byClass(root, 'entry-group__option').map(button => button.getAttribute('aria-pressed')), ['true', 'true', 'true']);
    assert.deepEqual(byClass(root, 'entry-group__number').map(node => node.textContent),
      ['bestMatch', 'seating', 'activities'].map(id => String(selected.indexOf(id) + 1)));
    const observed = [];
    const seen = new Set();
    const observe = () => {
      for (const item of items) if (!item.hidden && !seen.has(item)) { seen.add(item); observed.push(kind(item)); }
    };
    one(root, 'entry-group__start').click(); observe();
    assert.equal(observed[0], selected[0]);
    for (let i = 0; i < items.length; i++) { one(root, 'board-queue__open').click(); observe(); }
    assert.deepEqual([...new Set(observed)], selected);
    assert.equal(seen.size, items.length);
    assert.equal(one(root, 'entry-group').hidden, true);
    assert.equal(one(root, 'v2-group-result__ranking').hidden, false);
    assert.equal(JSON.stringify(board), before);
    assert.deepEqual(board, generateBoard(room, PACK, { closeFriends: false }));
    root.disposeQueue();
  }
});

test('group entry: disabling the flag preserves legacy DOM even after a new entry has been used', async () => {
  await env(false);
  const board = generateBoard(roomOf(6, 'entry-group-off'), PACK, { closeFriends: false });
  const labels = offLabels(t);
  const before = JSON.stringify(serialize(BoardView(board, labels)));
  _setFlagsForTest({ v2Category4: true, v2EntryScreens: true });
  const root = BoardView(board, labels);
  choose(root, 'seating'); one(root, 'entry-group__start').click();
  root.disposeQueue();
  _setFlagsForTest({ v2Category4: true, v2EntryScreens: false });
  const after = BoardView(board, labels);
  assert.equal(byClass(after, 'entry-group').length, 0);
  assert.equal(JSON.stringify(serialize(after)), before);
});

test('group entry: flag-off DOM and click progression match the reconstructed pre-change module', async () => {
  const { beforeEntryScreensSource } = await import('../tools/measure/0495-entry-screens-copy.mjs');
  const file = new URL('./boardView.js', import.meta.url);
  let source = beforeEntryScreensSource('web/boardView.js', readFileSync(file, 'utf8'));
  const dependencies = [
    './flags.js', './ui/BoardCard.js', './engineCache.js', '../engine/board.js',
    '../engine/lastCard.js', '../engine/person.js', './ui/charts.js', './ui/mascot.js',
    './settingsStore.js', './boardQueue.js', './boardFlip.js', './boardEcho.js',
    './boardAggregateText.js', './boardRecital.js', './boardEvent.js', './boardSeal.js',
    './pairGroupResult.js', './screens/v2-skeleton-bits.js',
  ];
  assert.equal(source.split('\n').filter(line => line.startsWith('import ')).length, dependencies.length);
  for (const dependency of dependencies) {
    const specifier = `'${dependency}'`;
    assert.ok(source.includes(specifier), `missing original import ${dependency}`);
    source = source.replaceAll(specifier, `'${new URL(dependency, file).href}'`);
  }
  const old = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
  for (const locale of ['ko', 'vi']) for (const queue of [false, true]) {
    await env(false, locale);
    const board = generateBoard(roomOf(6, `original-off-${locale}`), PACK, { closeFriends: false });
    const labels = { ...offLabels(t), queue, motion: { schedule: () => 1, cancel: () => {} } };
    const expected = old.BoardView(board, labels, () => {});
    _resetQueueMemoryForTest();
    const actual = BoardView(board, labels, () => {});
    assert.deepEqual(serialize(actual), serialize(expected));
    if (queue) {
      for (let i = 0; i < byClass(expected, 'board-queue__item').length; i++) {
        one(expected, 'board-queue__open').click();
        one(actual, 'board-queue__open').click();
        assert.deepEqual(serialize(actual), serialize(expected));
      }
      expected.disposeQueue(); actual.disposeQueue();
    }
    actual.className += ' changed-off-screen';
    assert.notDeepEqual(serialize(actual), serialize(expected), 'a changed off-screen must fail the comparison');
  }
});

test('group entry: selection can be changed, spicy gate still blocks, and route return restores order without storage', async () => {
  await env();
  const key = 'group-memory';
  const make = () => {
    const items = [
      { id: 'q0', card: { kind: 'bestMatch' }, spicy: false, el: new Node('div') },
      { id: 'q1', card: { kind: 'villain' }, spicy: true, el: new Node('div') },
      { id: 'q2', card: { kind: 'game' }, spicy: false, el: new Node('div') },
    ];
    const seat = new Node('section'); seat.className = 'v2-group-result__seating board-queue__wrap';
    const entry = createGroupEntryOrder(t, items, [seat], key);
    const slot = new Node('div'), control = new Node('div');
    entry.mount(slot, [control], () => rememberQueue(key, entry.state));
    return { ...entry, slot, items };
  };
  const storage = new Proxy({}, { get() { throw new Error('unexpected browser storage'); } });
  globalThis.localStorage = storage; globalThis.sessionStorage = storage;
  try {
    const entry = make();
    choose(entry.slot, 'bestMatch'); choose(entry.slot, 'bestMatch');
    assert.equal(one(entry.slot, 'entry-group__start').disabled, true);
    choose(entry.slot, 'activities'); choose(entry.slot, 'seating');
    one(entry.slot, 'entry-group__start').click();
    assert.equal(entry.state.openedCount(), 0, 'existing spicy consent gate must remain closed');
    entry.state.pick('skipped');
    assert.equal(entry.state.openNext(), 'q2');
    rememberQueue(key, entry.state);
    const restored = make();
    assert.equal(one(restored.slot, 'entry-group').hidden, true);
    assert.equal(restored.state.isShown('q2'), true);
    assert.equal(restored.state.isShown('q1'), false);
    assert.equal(restored.state.openNext(), 'entry-seating');
    assert.equal(restored.state.openNext(), 'q0');
    assert.equal(restored.state.remaining(), 0);
  } finally { delete globalThis.localStorage; delete globalThis.sessionStorage; }
});

test('group entry: unavailable categories are omitted and no content is invented', async () => {
  await env();
  const entry = createGroupEntryOrder(t, [{ id: 'q0', card: { kind: 'game' }, el: new Node('div') }], [], null);
  const slot = new Node('div'); entry.mount(slot, [], () => {});
  const options = byClass(slot, 'entry-group__option');
  assert.deepEqual(options.map(n => n.getAttribute('data-group-order')), ['activities']);
  assert.equal(walk(slot).filter(n => n.getAttribute('data-group-order') === 'seating').length, 0);
});


test('group category flag off does not create an entry or an implicit queue', async () => {
  await env(true);
  _setFlagsForTest({ v2Category4: false, v2EntryScreens: true });
  const board = generateBoard(roomOf(6, 'category-off'), PACK, { closeFriends: false });
  const root = BoardView(board, offLabels(t));
  assert.equal(byClass(root, 'entry-group').length, 0);
  assert.equal(byClass(root, 'board-queue__item').length, 0);
  assert.equal(byClass(root, 'board-queue__wrap').length, 0);
});

test('group entry: host end-of-session parts stay hidden until the last card is opened', async () => {
  await env();
  const board = generateBoard(roomOf(6, 'entry-group-session-end'), PACK, { closeFriends: false });
  const root = BoardView(board, { ...offLabels(t), motion: { schedule: () => 1, cancel: () => {} } }, () => {});
  assert.equal(root.getAttribute('data-session'), 'open');
  choose(root, 'bestMatch');
  one(root, 'entry-group__start').click();
  const count = byClass(root, 'board-queue__item').length;
  for (let i = 0; i < count; i++) {
    if (byClass(root, 'board-queue__item').some(node => node.hidden)) assert.equal(root.getAttribute('data-session'), 'open');
    one(root, 'board-queue__open').click();
  }
  assert.equal(root.getAttribute('data-session'), 'done');
  root.disposeQueue();
  // The parts are app siblings of the board, so the stylesheet hides them.
  const css = readFileSync(new URL('../public/assets/entry-screens.css', import.meta.url), 'utf8');
  assert.match(css, /\.v2-group-result\[data-session="open"\] ~ \* \{ display: none !important; \}/);
});

test('group entry: with face-down cards Start opens none; the first person picks one', async () => {
  await env();
  _setFlagsForTest({ v2Category4: true, v2EntryScreens: true, v2GroupParts: true });
  const board = generateBoard(roomOf(6, 'entry-group-pick'), PACK, { closeFriends: false });
  const resultPeople = ['a', 'b', 'c'].map(id => ({ id, nickname: id }));
  const root = BoardView(board, { ...offLabels(t), resultPeople, motion: { schedule: () => 1, cancel: () => {} } }, () => {});
  choose(root, 'bestMatch');
  one(root, 'entry-group__start').click();
  const items = () => byClass(root, 'board-queue__item');
  assert.ok(items().length > 0 && items().every(node => node.hidden));
  byClass(root, 'board-queue__back')[0].click();
  assert.equal(items().filter(node => !node.hidden).length, 1);
  root.disposeQueue();
});

test('group pick: opened cards are listed newest first, also after a route return', async () => {
  await env();
  _setFlagsForTest({ v2Category4: true, v2EntryScreens: true, v2GroupParts: true });
  const board = generateBoard(roomOf(6, 'entry-group-newest'), PACK, { closeFriends: false });
  const resultPeople = ['a', 'b', 'c'].map(id => ({ id, nickname: id }));
  const make = () => BoardView(board, { ...offLabels(t), resultPeople, motion: { schedule: () => 1, cancel: () => {} } }, () => {});
  const listed = root => one(root, 'board-opened').children.map(serialize);
  let root = make();
  choose(root, 'bestMatch');
  one(root, 'entry-group__start').click();
  const seen = [];
  for (let i = 0; i < 3; i += 1) {
    byClass(root, 'board-queue__back').find(n => !n.disabled).click();
    seen.unshift(one(root, 'board-opened').children[0]);
    assert.deepEqual(one(root, 'board-opened').children, seen);
  }
  const before = listed(root).map(s => JSON.stringify(s));
  root.disposeQueue();
  root = make();
  assert.equal(listed(root).length, 3);
  assert.deepEqual(one(root, 'board-opened').children.map(n => n.textContent), seen.map(n => n.textContent));
  assert.equal(before.length, 3);
  root.disposeQueue();
});

test('group parts css: names wrap, panel side padding 12, queue title line height 1.4', () => {
  const css = readFileSync(new URL('../public/assets/base.css', import.meta.url), 'utf8');
  const rule = sel => css.match(new RegExp('^' + sel.replace(/\./g, '\\.') + ' \\{([^}]*)\\}', 'm'))[1];
  const name = rule('.board-star__name');
  assert.doesNotMatch(name, /nowrap|ellipsis|overflow: hidden/);
  assert.match(name, /overflow-wrap: anywhere/);
  assert.match(rule('.board-star'), /padding: var\(--space-lg\) var\(--space-md\);/);
  assert.match(css, /^\[data-picks\] \.board-queue__title \{ line-height: 1\.4; \}/m);
  // On a 320 screen the panel takes the drawn width, or eight stars touch their neighbours' names.
  assert.match(css, /@media \(max-width: 340px\) \{ \.board-star \{ margin-inline: calc\(-1 \* 6px\); \} \}/);
  // A card moved into the opened list keeps the card layout it had in the role grid.
  assert.match(css, /^\.board-opened \.board-card \{ width: auto; \}/m);
  const v2 = readFileSync(new URL('../public/assets/v2-today.css', import.meta.url), 'utf8');
  assert.match(v2, /:is\(\.board-roles, \.board-opened\) > \.board-card \{ display: grid;/);
  // 9 to 12 people: long names wrap too, on the same star width as eight.
  assert.doesNotMatch(rule('.board-star__sky--crowded .board-star__name'), /nowrap|ellipsis|overflow: hidden/);
  assert.doesNotMatch(css, /\.board-star__sky--crowded \.board-star__star \{/);
  assert.match(rule('.board-star__sky--crowded'), /min-height: 480px;/);
  // The Android app enlarges letters but not 1em: no height of the sky may be counted in em.
  assert.doesNotMatch(css, /\.board-star__sky[^{]*\{[^}]*\dem\b/);
  // A wrapped name's backing must not cut off the next star (8 people at 320): the art sits above it, and a transform
  // or z-index on the button would shut the art inside its own layer.
  assert.match(rule('.board-star__art'), /position: relative; z-index: 1;/);
  assert.doesNotMatch(rule('.board-star__star'), /transform|z-index/);
  assert.match(rule('.board-star__star'), /width: 64px;.*margin: -26px 0 0 -32px;/);
});
