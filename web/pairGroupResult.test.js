import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { FakeNode, walk, byClass, serialize, offLabels, roomOf } from './boardQueueHarness.js';
import { initI18n, t } from './i18nClient.js';
import { _resetFlags, _setFlagsForTest, loadFlags, flag } from './flags.js';
import { _resetV2Cache } from './v2Pack.js';
import { _resetMemory, setPicksOnce, setScene, readAction } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { pairDeckId } from '../engine/tarot2/spread.js';
import { generateBoard } from '../engine/board.js';
import { peopleFromRaw } from '../engine/person.js';
import { judgePair } from '../engine/judge.js';
import { BoardView } from './boardView.js';
import { _resetQueueMemoryForTest } from './boardQueue.js';
import { fillPairResult } from './pairGroupResult.js';
import { coupleStepTexts, renderV2CoupleSteps, pickTwo } from './screens/v2-couple-steps.js';

const disk = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const one = (root, cls) => byClass(root, cls)[0];
const person = { birth: '1990-05-17', hour: 10 };
const partner = { birth: '1985-12-24', name: 'Partner' };
const date = '2026-12-17';

// DOM-only harness: no browser, sockets, server, or external requests.
class Node extends FakeNode {
  constructor(tag) { super(tag); this.value = ''; this.id = ''; }
  remove() {
    if (this.parentNode) this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1);
    this.parentNode = null;
  }
  appendChild(child) { child.remove?.(); return super.appendChild(child); }
  append(...children) { for (const child of children) this.appendChild(child); }
  insertBefore(child, reference) {
    child.remove?.();
    const index = this.children.indexOf(reference);
    this.children.splice(index < 0 ? this.children.length : index, 0, child);
    child.parentNode = this;
    return child;
  }
  replaceChild(child, old) { this.insertBefore(child, old); old.remove(); return old; }
  removeChild(child) { child.remove(); return child; }
  hasAttribute(key) { return this.getAttribute(key) !== undefined; }
  get nextSibling() { return this.parentNode?.children[this.parentNode.children.indexOf(this) + 1] || null; }
  get nextElementSibling() { return this.nextSibling; }
  get firstChild() { return this.children[0] || null; }
  matches(selector) {
    const attr = [...selector.matchAll(/\[([^=\]]+)(?:="([^"]*)")?\]/g)];
    if (attr.some(([, key, value]) => value === undefined ? !this.hasAttribute(key) : (this.getAttribute(key) ?? this[key]) !== value)) return false;
    selector = selector.replace(/\[[^\]]*\]/g, '');
    const id = selector.match(/#([\w-]+)/)?.[1];
    if (id && this.id !== id) return false;
    const classes = [...selector.matchAll(/\.([\w-]+)/g)].map(m => m[1]);
    if (classes.some(cls => !this.className.split(' ').includes(cls))) return false;
    const tag = selector.split(/[.#\[:\s>+~]/)[0] || undefined;
    return !tag || this.tag === tag;
  }
  querySelectorAll(selector) {
    const direct = selector.startsWith(':scope > ');
    return (direct ? this.children : walk(this).slice(1)).filter(n => n.matches(selector.replace(':scope > ', '')));
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  closest(selector) { return this.matches(selector) ? this : this.parentNode?.closest(selector); }
}

async function env(on = true, locale = 'ko') {
  installEnv();
  document.createElement = tag => new Node(tag);
  document.createElementNS = (_, tag) => new Node(tag);
  document.createTextNode = text => Object.assign(new Node('#text'), { textContent: text });
  globalThis.location = { hash: '' };
  _resetFlags(); _resetV2Cache(); _resetMemory(); _resetQueueMemoryForTest();
  await initI18n(locale);
  await loadFlags(locale === 'vi' ? 'VN' : 'KR');
  if (locale !== 'vi') _setFlagsForTest({ v2Category4: on, v2Share: true });
}

test('new locale text retains Korean and Vietnamese Unicode characters', () => {
  const ko = disk('i18n/ko.json'), vi = disk('i18n/vi.json');
  assert.equal(ko.result.pair.title, '한 사람과의 궁합');
  assert.equal(vi.result.pair.title, 'Mức độ hòa hợp với một người');
  for (const data of [ko, vi]) {
    for (const section of ['pair', 'group']) {
      for (const value of Object.values(data.result[section])) assert.doesNotMatch(value, /[?\uFFFD]/);
    }
  }
});

test('pair uses exact natal counts and existing copy; no fabricated score or counterpart fortune', async () => {
  await env();
  const paired = judgePair(person, partner, date);
  const rows = coupleStepTexts(disk('content/ko/_v2/step.json'), paired.relation);
  const before = JSON.stringify(paired);
  paired.b.today = new Proxy({}, { get() { throw new Error('counterpart today read'); } });
  const card = new Node('div'); card.className = 'v2-couple__card';
  const legacy = new Node('p'); legacy.className = 'v2-step__story'; legacy.textContent = rows.at(-1).story;
  card.appendChild(legacy);
  fillPairResult(card, paired, rows, { me: 'Self', them: '<Partner>' });
  assert.deepEqual(walk(card).filter(n => n.getAttribute('role') === 'meter').map(n => Number(n.getAttribute('aria-valuenow'))),
    [paired.a, paired.b].flatMap(p => ['wood','fire','earth','metal','water'].map(key => p.natal.elements.counts[key])));
  const headings = walk(card).filter(n => n.tag === 'h2').map(n => n.textContent);
  assert.deepEqual(headings, [t('result.pair.score'), t('result.pair.elements'), t('result.pair.zodiac'),
    t('result.pair.support'), t('result.pair.disagree'), t('scenario.drawer.doLabel'), t('scenario.drawer.avoidLabel')]);
  assert.equal(one(card, 'v2-today-result__score'), undefined);
  assert.equal(one(card, 'v2-today-result__lucky'), undefined);
  assert.equal(one(card, 'v2-couple__today'), undefined);
  assert.ok(one(card, 'v2-relationship-result__why').children.includes(legacy));
  assert.equal(one(card, 'v2-relationship-result__why').getAttribute('open'), undefined);
  assert.equal(one(card, 'v2-today-result__do').children.at(-1).textContent, rows.at(-1).interp);
  assert.equal(one(card, 'v2-today-result__avoid').children.at(-1).textContent, rows.find(r => r.step === 'tension').interp);
  assert.equal(JSON.stringify(paired.a), JSON.stringify(JSON.parse(before).a));
});

test('partial traces omit unknown facts and unavailable advice without fallback', async () => {
  await env();
  const card = new Node('div');
  fillPairResult(card, { a: {}, b: {} }, [{ step: 'understand', body: 'existing copy' }], { me: 'A', them: 'B' });
  assert.equal(one(card, 'v2-pair-result__elements'), undefined);
  assert.equal(one(card, 'v2-relationship-result__people'), undefined);
  assert.equal(one(card, 'v2-today-result__do'), undefined);
  assert.equal(one(card, 'v2-today-result__avoid'), undefined);
});

function group() {
  const people = peopleFromRaw(roomOf(3, 'pair-group-result').members);
  const kinds = ['bestMatch','whoPays','game','mvp','leader','seating','moodMaker','breaker','missionPair','missionRole'];
  const chemistry = kinds.map(kind => ({ id: kind, kind, tone: 'positive', template: `${kind} {A} {B}` }));
  const board = generateBoard({ id: 'pair-group-result', members: people }, { chemistry });
  const labels = { ...offLabels(t), resultPeople: people };
  for (const part of ['topChemi','ranking','seating']) labels[part].nameOf = id => people.find(p => p.id === id).nickname;
  return { board, labels };
}

test('group follows approved order, preserves engine scores, names, seating and share payloads', async () => {
  await env();
  const { board, labels } = group();
  const before = JSON.stringify(board);
  const shared = [];
  const root = BoardView(board, labels, (...args) => shared.push(args));
  assert.deepEqual(byClass(root, 'board-card').filter(n => n.parentNode.className.includes('board-roles')).map(n => n.getAttribute('data-kind')),
    ['missionPair','leader','moodMaker','game','breaker','mvp','missionRole','whoPays']);
  assert.deepEqual(walk(root).filter(n => n.getAttribute('role') === 'meter').map(n => Number(n.getAttribute('aria-valuenow'))),
    [board.ranking[0].score, ...board.ranking.map(pair => pair.score)]);
  assert.ok(root.children.indexOf(one(root, 'v2-group-result__ranking')) < root.children.indexOf(one(root, 'v2-group-result__seating')));
  assert.ok(root.children.indexOf(one(root, 'v2-group-result__seating')) < root.children.indexOf(one(root, 'board-roles')));
  assert.ok(one(root, 'seating-ring').innerHTML.includes(labels.seating.nameOf(board.seatingPlan[0])));
  root.children.at(-1).click();
  assert.equal(shared[0][0], board);
  const activity = one(root, 'board-roles').children.find(n => n.getAttribute('data-kind') === 'game');
  activity.click();
  assert.equal(shared[1][0], board);
  assert.equal(shared[1][1], board.cards.find(c => c.kind === 'game'));
  assert.equal(JSON.stringify(board), before);
});

test('group flag off and VN keep legacy structure; unavailable people do not invent zodiac', async () => {
  await env(false);
  const { board, labels } = group();
  const old = BoardView(board, labels);
  assert.equal(one(old, 'v2-relationship-result'), undefined);
  assert.ok(one(old, 'board-chemi-hero'));
  const before = JSON.stringify(serialize(old));
  _setFlagsForTest({ v2Category4: true });
  const next = BoardView(board, { ...labels, resultPeople: [] });
  assert.equal(byClass(next, 'v2-relationship-result__zodiac').length, 0);
  _setFlagsForTest({ v2Category4: false });
  assert.equal(JSON.stringify(serialize(BoardView(board, labels))), before);
  await env(false, 'vi');
  assert.equal(flag('v2Category4'), false);
  assert.equal(one(BoardView(board, { ...labels, t }), 'v2-relationship-result'), undefined);
});

test('live pair final keeps reveal, back, share, restored action and removes today block only with flag on', async () => {
  for (const on of [false, true]) {
    await env(on);
    const pairId = pairDeckId(`p:${person.birth}`, `p:${partner.birth}`);
    const stamp = stampOf(person);
    setPicksOnce('couple', date, { spread: 'pair-2', cards: pickTwo(person.birth, partner.birth, date) }, pairId, stamp);
    setScene('couple', date, { tool: { rolled: true, revealed: true } }, pairId, stamp);
    const before = JSON.stringify(readAction('couple', date, pairId, stamp));
    const root = renderV2CoupleSteps(person, date, { partner, room: { resumeFace: 'friend', onLeave() {} } });
    await new Promise(resolve => setTimeout(resolve, 0));
    const steps = walk(root).filter(n => n.getAttribute('data-couple-step'));
    assert.ok(steps.length > 0);
    for (const step of steps.slice(0, -1)) one(step, 'v2-step__next').click();
    const final = steps.at(-1);
    assert.equal(final.hidden, false);
    assert.equal(final.getAttribute('data-reveal'), 'done');
    assert.equal(!!one(final, 'v2-pair-result'), on);
    assert.equal(!!one(root, 'v2-couple__today'), !on);
    assert.equal(one(root, 'v2-steps__title').textContent, on ? t('result.pair.title') : t('v2steps.coupleTitle'));
    assert.ok(walk(root).some(n => n.getAttribute('data-role') === 'share'));
    assert.equal(JSON.stringify(readAction('couple', date, pairId, stamp)), before);
    one(root, 'v2-steps__back').click();
    assert.equal(root.getAttribute('data-pair-result-screen'), on ? 'false' : undefined);
  }
});

test('group queue still reveals activities before ranking and all-share; result data is immutable', async () => {
  await env();
  const { board, labels } = group();
  const before = JSON.stringify(board);
  const root = BoardView(board, { ...labels, queue: true, motion: { schedule: () => 1, cancel: () => {} } }, () => {});
  const wraps = byClass(root, 'board-queue__wrap');
  assert.ok(wraps.length > 0 && wraps.every(n => n.hidden));
  for (let i = 0; i < 25 && one(root, 'v2-group-result__ranking').hidden; i++) {
    const button = one(root, 'board-queue__open');
    assert.ok(button, 'queue open control exists');
    button.click();
  }
  assert.equal(one(root, 'v2-group-result__ranking').hidden, false);
  assert.equal(root.children.find(n => n.textContent === t('board.shareAll')).hidden, false);
  root.disposeQueue();
  assert.equal(JSON.stringify(board), before);
});
