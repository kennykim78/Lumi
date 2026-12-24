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
import { resetGroupEntryOrderForTest } from './groupEntryOrder.js';
import { fillPairResult } from './pairGroupResult.js';
import { coupleStepTexts, renderV2CoupleSteps, pickTwo, judgeCouple } from './screens/v2-couple-steps.js';
import { renderMeetCalendarRoute, takeMeetCalendarResult, syncMeetCalendarRoute, dropMeetCalendar } from './screens/v2-couple-steps.js';
import { MEET_CALENDAR_HASH, MEET_RESULT_HASH } from './meetCalendar.js';
import { createMeetCalculator } from './meetCalendarPair.js';
import { lunarToSolar } from '../engine/lunar.js';
import { LUNAR_TABLE } from '../locale/kr/lunarTable.js';
import { judgeInputOf } from './lunarJudgeInput.js';

const disk = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const one = (root, cls) => byClass(root, cls)[0];
const person = { birth: '1990-05-17', hour: 10 };
const partner = { birth: '1985-12-24', name: 'Partner' };
const date = '2026-12-17';

// DOM-only harness: no browser, sockets, server, or external requests.
class Node extends FakeNode {
  constructor(tag) { super(tag); this.value = ''; this.id = ''; }
  dispatchEvent(event) { for (const fn of this.listeners[event.type] || []) fn(event); return true; }
  remove() {
    // replaceChildren empties the list first; a re-appended child must not splice out its sibling (index -1).
    const at = this.parentNode ? this.parentNode.children.indexOf(this) : -1;
    if (at >= 0) this.parentNode.children.splice(at, 1);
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
  resetGroupEntryOrderForTest();
  await initI18n(locale);
  await loadFlags(locale === 'vi' ? 'VN' : 'KR');
  _setFlagsForTest({ v2Category4: on, v2EntryScreens: on, v2GroupParts: on, ...(locale !== 'vi' ? { v2Share: true } : {}) });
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
    t('scenario.drawer.doLabel'), t('scenario.drawer.avoidLabel')]);
  assert.equal(one(card, 'v2-today-result__score'), undefined);
  assert.equal(one(card, 'v2-today-result__lucky'), undefined);
  assert.equal(one(card, 'v2-couple__today'), undefined);
  assert.ok(one(card, 'v2-relationship-result__why').children.includes(legacy));
  assert.equal(one(card, 'v2-relationship-result__why').getAttribute('open'), undefined);
  assert.equal(one(card, 'v2-today-result__do').children.at(-1).textContent, rows.at(-1).interp);
  assert.equal(one(card, 'v2-today-result__avoid').children.at(-1).textContent, rows.find(r => r.step === 'tension').interp);
  assert.equal(JSON.stringify(paired.a), JSON.stringify(JSON.parse(before).a));
});

test('the interpretation on the advice card is not printed again in the evidence view', async () => {
  await env();
  const paired = judgePair(person, partner, date);
  const rows = coupleStepTexts(disk('content/ko/_v2/step.json'), paired.relation);
  const { interp } = rows.at(-1);
  const card = new Node('div'); card.className = 'v2-couple__card';
  for (const [cls, text] of [['t-caption v2-step__interp-label', t('v2steps.interpLabel')], ['t-body v2-step__interp', interp]]) {
    const line = new Node('p'); line.className = cls; line.textContent = text;
    card.appendChild(line);
  }
  fillPairResult(card, paired, rows, { me: 'Self', them: 'Partner' });
  assert.equal(walk(card).filter(n => n.textContent === interp && !n.hidden).length, 1);
  assert.equal(one(card, 'v2-step__interp-label').hidden, true);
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

// Boards with named people open by picking a face-down card (approved P5 page, part 2).
const nextBack = root => byClass(root, 'board-queue__back').find(n => !n.disabled);

test('group follows approved order, preserves engine scores, names, seating and share payloads', async () => {
  await env();
  const { board, labels } = group();
  const before = JSON.stringify(board);
  const shared = [];
  const root = BoardView(board, labels, (...args) => shared.push(args));
  byClass(root, 'entry-group__option')[0].click();
  one(root, 'entry-group__start').click();
  const listed = [];
  for (let i = 0; i < 25 && one(root, 'v2-group-result__ranking').hidden; i++) {
    nextBack(root).click();
    listed.unshift(one(root, 'board-opened').children[0]);
  }
  // Approved P5 page, part 2: opened cards are listed newest first, also after the last one.
  assert.deepEqual(one(root, 'board-opened').children, listed);
  assert.deepEqual(byClass(one(root, 'board-opened'), 'board-card').map(n => n.getAttribute('data-kind')).filter(Boolean).sort(),
    board.cards.map(c => c.kind).filter(k => k !== 'seating' && k !== 'bestMatch').sort());
  assert.equal(byClass(one(root, 'board-opened'), 'board-hero').length, 1);
  assert.deepEqual(walk(root).filter(n => n.getAttribute('role') === 'meter').map(n => Number(n.getAttribute('aria-valuenow'))),
    [board.ranking[0].score, ...board.ranking.map(pair => pair.score)]);
  assert.ok(byClass(one(root, 'board-opened'), 'v2-group-result__seating').length === 1);
  assert.ok(one(root, 'seating-ring').innerHTML.includes(labels.seating.nameOf(board.seatingPlan[0])));
  root.children.find(node => node.textContent === t('board.shareAll')).click();
  assert.equal(shared[0][0], board);
  const activity = one(root, 'board-opened').children.find(n => n.getAttribute('data-kind') === 'game');
  activity.click();
  assert.equal(shared[1][0], board);
  assert.equal(shared[1][1], board.cards.find(c => c.kind === 'game'));
  assert.equal(JSON.stringify(board), before);
  root.disposeQueue();
});

test('group flag off and VN keep legacy structure; unavailable people do not invent zodiac', async () => {
  await env(false);
  const { board, labels } = group();
  const old = BoardView(board, labels);
  assert.equal(one(old, 'v2-relationship-result'), undefined);
  assert.ok(one(old, 'board-chemi-hero'));
  const before = JSON.stringify(serialize(old));
  _setFlagsForTest({ v2Category4: true, v2EntryScreens: true });
  const next = BoardView(board, { ...labels, resultPeople: [] });
  assert.equal(byClass(next, 'v2-relationship-result__zodiac').length, 0);
  _setFlagsForTest({ v2Category4: false, v2EntryScreens: false });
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
  byClass(root, 'entry-group__option')[0].click();
  one(root, 'entry-group__start').click();
  for (let i = 0; i < 25 && one(root, 'v2-group-result__ranking').hidden; i++) {
    const button = nextBack(root);
    assert.ok(button, 'queue open control exists');
    button.click();
  }
  assert.equal(one(root, 'v2-group-result__ranking').hidden, false);
  assert.equal(root.children.find(n => n.textContent === t('board.shareAll')).hidden, false);
  root.disposeQueue();
  assert.equal(JSON.stringify(board), before);
});

test('meet calendar: route before lazy loading returns to entry without held state', async () => {
  await env();
  _setFlagsForTest({ v2Category4: true, v2EntryScreens: true, v2MeetCalendar: true });
  const entry = new Node('section');
  assert.equal(renderMeetCalendarRoute(date, () => entry), entry);
  syncMeetCalendarRoute(MEET_CALENDAR_HASH);
  dropMeetCalendar();
  assert.equal(takeMeetCalendarResult(), null);
});

async function calendarPair({ enabled = true, category = true, me = person, them = partner, room = null } = {}) {
  await env(category);
  dropMeetCalendar();
  _setFlagsForTest({ v2MeetCalendar: enabled, v2Category4: category, v2EntryScreens: category, v2Share: true });
  const pairId = pairDeckId(`p:${me.birth}`, `p:${them.birth}`);
  setPicksOnce('couple', date, { spread: 'pair-2', cards: pickTwo(me.birth, them.birth, date) }, pairId, stampOf(me));
  setScene('couple', date, { tool: { rolled: true, revealed: true } }, pairId, stampOf(me));
  const root = renderV2CoupleSteps(me, date, { partner: them, ...(room ? {room} : {}) });
  await new Promise(resolve => setTimeout(resolve, 0));
  if (category && !room) {
    one(root, 'entry-couple__dice').click();
    for (const card of byClass(root, 'entry-couple__card')) card.click();
    one(root, 'entry-couple__view').click();
    await new Promise(resolve => setTimeout(resolve, 0));
    return root;
  }
  one(root, 'v2-steps__face-start').click();
  const steps = walk(root).filter(n => n.getAttribute('data-couple-step'));
  for (const step of steps.slice(0, -1)) one(step, 'v2-step__next').click();
  return root;
}

test('meet calendar: only v2 1:1 result gets an entry; flag off preserves the whole result DOM', async () => {
  const off = await calendarPair({enabled: false});
  const before = JSON.stringify(serialize(off));
  assert.equal(one(off, 'meet-calendar-entry'), undefined);
  const on = await calendarPair();
  const entry = one(on, 'meet-calendar-entry');
  assert.ok(entry);
  assert.ok(entry.closest('.v2-pair-result'));
  assert.equal(entry.closest('[data-couple-step]').hidden, false);
  entry.remove();
  assert.equal(JSON.stringify(serialize(on)), before, 'the button is the only DOM change');
  const legacy = await calendarPair({category: false});
  assert.equal(one(legacy, 'meet-calendar-entry'), undefined);
  const room = await calendarPair({room: {onLeave() {}}});
  assert.equal(one(room, 'meet-calendar-entry'), undefined);
});

test('meet calendar: live entry, today sentence, exact result return, reload and exit; no storage writes', async () => {
  const root = await calendarPair();
  const before = JSON.stringify(serialize(root));
  const flowLine = one(walk(root).find(n => n.getAttribute('data-couple-step') === 'flow'), 'v2-step__body').textContent;
  const forbidden = new Proxy({}, { get() { throw new Error('calendar touched storage'); } });
  globalThis.localStorage = forbidden;
  globalThis.sessionStorage = forbidden;
  try {
    one(root, 'meet-calendar-entry').click();
    assert.equal(location.hash, MEET_CALENDAR_HASH);
    syncMeetCalendarRoute(location.hash);
    const calendar = renderMeetCalendarRoute(date, () => assert.fail('missing active pair'));
    const today = byClass(calendar, 'meet-calendar__day').find(n => n.getAttribute('data-date') === date);
    today.click();
    assert.equal(one(calendar, 'meet-calendar__detail').children[2].textContent, flowLine);
    assert.doesNotMatch(JSON.stringify(serialize(calendar)), /1990-05-17|1985-12-24/);
    one(calendar, 'v2-steps__back').click();
    assert.equal(location.hash, MEET_RESULT_HASH);
    syncMeetCalendarRoute(location.hash);
    assert.equal(takeMeetCalendarResult(), root);
    assert.equal(JSON.stringify(serialize(root)), before);
    assert.equal(takeMeetCalendarResult(), null);
    const home = '#/v2/couple?face=friend&p=saved-partner';
    location.hash = home;
    one(root, 'meet-calendar-entry').click();
    syncMeetCalendarRoute(MEET_CALENDAR_HASH);
    const fromQuery = renderMeetCalendarRoute(date, () => assert.fail('query origin lost'));
    one(fromQuery, 'v2-steps__back').click();
    assert.equal(location.hash, home);
    syncMeetCalendarRoute(home); // Browser Back also returns to the exact query origin.
    assert.equal(takeMeetCalendarResult(), root);
    one(root, 'meet-calendar-entry').click();
    syncMeetCalendarRoute('#/v2/couple?face=friend&p=different-partner');
    assert.equal(takeMeetCalendarResult(), null, 'a different partner must not receive the held result');
    one(root, 'meet-calendar-entry').click();
    syncMeetCalendarRoute('#/settings');
    assert.equal(takeMeetCalendarResult(), null);
    const entry = new Node('section');
    const missing = () => { location.hash = MEET_RESULT_HASH; return entry; };
    assert.equal(renderMeetCalendarRoute(date, missing), entry, 'empty memory/reload returns to entry');
    assert.equal(location.hash, MEET_RESULT_HASH);
    one(root, 'meet-calendar-entry').click();
    _setFlagsForTest({v2Category4: true, v2EntryScreens: true, v2MeetCalendar: false});
    assert.equal(renderMeetCalendarRoute(date, missing), entry);
    assert.equal(takeMeetCalendarResult(), null);
  } finally { delete globalThis.localStorage; delete globalThis.sessionStorage; dropMeetCalendar(); }
});

test('meet calendar: unknown leap month keeps null; no entry or invented flow sentence', async () => {
  const cal = {cal: 'lunar', lunar: '1941-06-01', leap: null};
  const dates = lunarToSolar(LUNAR_TABLE, {y: 1941, m: 6, d: 1, leap: null}).dates;
  const me = {...judgeInputOf({birth: dates[0], cal}, LUNAR_TABLE), cal};
  assert.equal(judgeCouple(me, partner, date).relation.flowStep, null);
  const calc = createMeetCalculator({person: me, them: partner, pack: disk('content/ko/_v2/step.json')});
  assert.equal(calc(date), null);
  const root = await calendarPair({me});
  assert.equal(one(root, 'meet-calendar-entry'), undefined);
});


test('entry flag off keeps the old pair and group flow while category results remain enabled', async () => {
  await env(true);
  _setFlagsForTest({ v2Category4: true, v2EntryScreens: false });
  const root = renderV2CoupleSteps(person, date, { partner });
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(one(root, 'entry-couple'), undefined);
  assert.equal(one(root, 'v2-steps__picker').hidden, false);
  one(root, 'v2-steps__face-start').click();
  const steps = walk(root).filter(n => n.getAttribute('data-couple-step'));
  assert.ok(steps.length > 0);
  assert.equal(steps[0].hidden, false);
  assert.ok(one(steps.at(-1), 'v2-pair-result'));
  const { board, labels } = group();
  const result = BoardView(board, labels);
  assert.equal(one(result, 'entry-group'), undefined);
  assert.equal(one(result, 'board-queue__open'), undefined);
  assert.ok(one(result, 'v2-group-result__ranking'));
  assert.equal(one(result, 'v2-group-result__ranking').hidden, false);
});

test('zodiac circles show the existing art on friend and blind-date results only', async () => {
  for (const [face, art] of [['friend', true], ['lover', true], ['none', false]]) {
    await env();
    _setFlagsForTest({ v2Category4: true, v2EntryScreens: true, v2Art: true });
    const pairId = pairDeckId(`p:${person.birth}`, `p:${partner.birth}`);
    const stamp = stampOf(person);
    setPicksOnce('couple', date, { spread: 'pair-2', cards: pickTwo(person.birth, partner.birth, date) }, pairId, stamp);
    setScene('couple', date, { tool: { rolled: true, revealed: true } }, pairId, stamp);
    const root = renderV2CoupleSteps(person, date, { partner, room: { resumeFace: face, onLeave() {} } });
    await new Promise(resolve => setTimeout(resolve, 0));
    for (const step of walk(root).filter(n => n.getAttribute('data-couple-step')).slice(0, -1)) one(step, 'v2-step__next').click();
    const circles = byClass(root, 'v2-relationship-result__zodiac');
    assert.equal(circles.length, 2, face);
    for (const circle of circles) {
      const img = circle.children.find(n => n.tag === 'img');
      assert.equal(!!img, art, face);
      if (!art) { assert.ok(circle.textContent, face); continue; }
      assert.match(img.getAttribute('src'), /v2-art\/zodiac-[a-z]+\.svg/);
      assert.ok(!circle.textContent, 'the picture replaces the name');
      assert.equal(circle.getAttribute('role'), 'img');
      assert.ok(circle.getAttribute('aria-label'), 'the animal name stays readable');
    }
  }
});
