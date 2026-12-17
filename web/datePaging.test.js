// Runtime DOM/data/storage checks only. Browser layout and visual polish are unobserved.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FakeNode, walk, byClass, serialize } from './boardQueueHarness.js';
import { initI18n, t } from './i18nClient.js';
import { _setFlagsForTest, _resetFlags, flag } from './flags.js';
import { _resetV2Cache } from './v2Pack.js';
import { clearPackCache, loadFortunePack } from './contentClient.js';
import { _resetMemory, setPicksOnce, setScene, readAction, _memoryKeys as actionMemoryKeys } from './actionStore.js';
import { SAMPLES } from '../tools/measure/0278-walk.mjs';
import { _resetMemory as resetPlans, _memoryKeys } from './planStore.js';
import { stampOf } from './selfStamp.js';
import { datePaging, shiftDate, swapDayWords } from './datePaging.js';
import { renderV2TodaySteps, stepTwoReaction } from './screens/v2-today-steps.js';
import { beforeDatePagingSource } from '../tools/measure/0496-date-paging-copy.mjs';
import { planFor } from '../engine/plan.js';
import { judgeToday } from '../engine/judge.js';
import { generateDaily } from '../engine/fortune.js';

class Node extends FakeNode {
  removeChild(child) {
    const at = this.children.indexOf(child); assert.ok(at >= 0);
    this.children.splice(at, 1); child.parentNode = null; return child;
  }
  querySelector(selector) {
    return walk(this).slice(1).find(n => selector.startsWith('.')
      ? n.className.split(' ').includes(selector.slice(1)) : n.tag === selector) || null;
  }
}
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const json = f => JSON.parse(read(f));
const one = (root, cls) => { const nodes = byClass(root, cls); assert.equal(nodes.length, 1, cls); return nodes[0]; };
const flush = async () => { for (let i = 0; i < 60; i++) await Promise.resolve(); };
const person = { birth: '1990-05-17', hour: 10 };
const today = '2026-12-17';
const picks = { spread: 'today-3', cards: ['star', 'strength', 'world'] };
async function env(flags = { v2Category4: true, v2DatePaging: true }, locale = 'ko', blocked = false) {
  _resetFlags(); _resetV2Cache(); _resetMemory(); resetPlans(); clearPackCache();
  _setFlagsForTest(flags);
  const values = new Map(), writes = [], reads = [], sessions = new Map();
  globalThis.sessionStorage = { getItem: key => sessions.get(key) ?? null, setItem: (key, value) => sessions.set(key, String(value)), removeItem: key => sessions.delete(key) };
  globalThis.localStorage = {
    get length() { return values.size; }, key: i => [...values.keys()][i],
    getItem: key => { reads.push(key); return values.get(key) ?? null; },
    setItem: (key, value) => { writes.push(['set', key]); if (blocked) throw Error('blocked'); values.set(key, String(value)); },
    removeItem: key => { writes.push(['remove', key]); values.delete(key); },
  };
  globalThis.document = { createElement: tag => new Node(tag) };
  globalThis.location = { hash: '#/today' };
  globalThis.matchMedia = () => ({ matches: true });
  globalThis.fetch = async url => {
    const file = new URL(url); assert.equal(file.protocol, 'file:');
    return { ok: true, json: async () => JSON.parse(readFileSync(file, 'utf8')) };
  };
  await initI18n(locale);
  return { values, writes, reads };
}
async function mount(query = '', render = renderV2TodaySteps, day = today, p = person) {
  const root = render(p, day, query); await flush(); return root;
}
function completed() {
  const self = stampOf(person);
  setPicksOnce('today', today, picks, null, self);
  setScene('today', today, { progress: { step: 4, card: 2 }, tool: { id: planFor(person, today).instrument.id, opened: true } }, null, self);
}
let before = beforeDatePagingSource('web/screens/v2-today-steps.js', read('web/screens/v2-today-steps.js'));
for (const prefix of ['../../', '../', './']) before = before.replaceAll(`from '${prefix}`, `from '${new URL(prefix, new URL('./screens/v2-today-steps.js', import.meta.url)).href}`);
const original = await import('data:text/javascript;base64,' + Buffer.from(before).toString('base64'));

test('both flags required; invalid, impossible, garbage and out-of-range dates fall back to today', async () => {
  await env({}); assert.equal(flag('v2DatePaging'), false); assert.equal(datePaging(today, 'd=2026-12-16'), null);
  await env({ v2DatePaging: true }); assert.equal(datePaging(today, 'd=2026-12-16'), null);
  await env();
  for (const query of ['', 'd=', 'd=garbage', 'd=2026-12-15', 'd=2026-12-20', 'd=2026-2-01', 'd=2026-12-17T00:00:00', 'd=%00']) {
    assert.equal(datePaging(today, query).date, today, query);
  }
  assert.equal(datePaging('2026-03-01', 'd=2026-02-30').date, '2026-03-01');
  assert.equal(datePaging('2026-01-01', 'd=2025-12-31').date, '2025-12-31');
  assert.equal(datePaging('2024-03-01', 'd=2024-02-29').date, '2024-02-29');
  assert.equal(shiftDate('2026-12-31', 1), '2027-01-01');
});

test('flag off full output and state are byte-identical to pre-paging; no-d today result remains identical', async () => {
  for (const category of [false, true]) {
    const flags = { v2Category4: category, v2DatePaging: false };
    const old = await env(flags); completed();
    const expected = serialize(await mount('', original.renderV2TodaySteps));
    const state = [...old.values];
    const current = await env(flags); completed();
    assert.deepEqual(serialize(await mount('d=2026-12-18')), expected);
    assert.deepEqual([...current.values], state);
  }
  await env(); completed();
  const oldResult = serialize(one(await mount('', original.renderV2TodaySteps), 'v2-step--4'));
  for (const query of ['', 'd=2026-12-17', 'd=garbage', 'd=2026-12-20']) {
    await env(); completed();
    assert.deepEqual(serialize(one(await mount(query), 'v2-step--4')), oldResult, query);
  }
});

test('three viewed dates are stable and recompute plan, scores, domains, flow, lucky and advice without result memo reuse', async () => {
  await env();
  const fortune = await loadFortunePack('ko');
  const dates = ['2026-12-16', today, '2026-12-18'];
  const noHour = { birth: person.birth };
  const plans = dates.map(date => planFor(noHour, date));
  assert.equal(new Set(plans.map(x => JSON.stringify(x))).size, 3, 'planFor itself yields three distinct plans for the fixed no-hour input');
  for (const [i, date] of dates.entries()) assert.deepEqual(planFor(noHour, date), plans[i]);
  const outputs = dates.map(date => ({ plan: planFor(person, date), daily: generateDaily({ ...person, mode: 'general' }, date, fortune) }));
  assert.equal(new Set(outputs.map(x => JSON.stringify(x))).size, 3);
  for (const [i, date] of dates.entries()) {
    assert.deepEqual({ plan: planFor(person, date), daily: generateDaily({ ...person, mode: 'general' }, date, fortune) }, outputs[i]);
  }
  for (const date of ['2026-12-16', '2026-12-18', '2026-12-19', '2026-12-16']) {
    const root = await mount('d=' + date + '&s=bored');
    assert.deepEqual(serialize(await mount('d=' + date + '&s=bored')), serialize(root));
    const result = one(root, 'v2-step--4');
    const expected = generateDaily({ ...person, mode: 'general' }, date, fortune);
    assert.equal(one(root, 'v2-steps__body').getAttribute('data-instrument'), planFor(person, date).instrument.id);
    assert.deepEqual(walk(result).filter(n => n.getAttribute('role') === 'meter').map(n => +n.getAttribute('aria-valuenow')),
      ['overall', 'work', 'money', 'love', 'health'].map(k => expected.scores[k]).concat(expected.timeline.map(x => x.score)));
    // Other days show the pack sentences with the "today" word swapped; only the note keeps it.
    const thatDay = s => s.replaceAll('오늘', '이날');
    for (const node of walk(result)) {
      if (node.children.length || node.className.includes('date-paging__note')) continue;
      assert.doesNotMatch(node.textContent, /오늘/);
    }
    for (const card of byClass(result, 'v2-today-result__domain')) assert.equal(card.children.at(-1).textContent, thatDay(expected.fragments[card.getAttribute('data-domain')]));
    for (const slot of byClass(result, 'v2-today-result__slot')) assert.equal(slot.children.at(-1).textContent, thatDay(expected.timeline.find(x => x.slot === slot.getAttribute('data-slot')).fragment));
    const best = [...expected.timeline].sort((a, b) => b.score - a.score)[0];
    assert.deepEqual(byClass(result, 'v2-today-result__lucky-value').map(n => n.textContent), [expected.lucky.colors.join(', '), t('today.slot.' + best.slot), expected.lucky.numbers.join(', '), expected.lucky.menus.join(', ')]);
    const trace = judgeToday({ ...person, when: date }, {});
    const reaction = stepTwoReaction(json('content/ko/_v2/step.json'), trace, planFor(person, date).instrument.id, json('content/ko/_v2/ganji.json'));
    assert.equal(one(result, 'v2-today-result__do').children.at(-1).textContent, thatDay(reaction.interp));
    assert.equal(one(root, 't-h1').textContent, t('datePaging.title', { date: t('datePaging.date', { month: 12, day: Number(date.slice(-2)), year: 2026 }) }));
  }
});

test('other dates never read/write action or plan state, hide cards/done/share, and preserve today through round trip', async () => {
  for (const blocked of [false, true]) {
    const { values, writes, reads } = await env({ v2Category4: true, v2DatePaging: true, v2Share: true, v2Revisit: true }, 'ko', blocked);
    completed();
    const todayDOM = serialize(one(await mount(), 'v2-step--4'));
    const saved = [...values], memory = _memoryKeys(), actions = actionMemoryKeys(); writes.length = 0; reads.length = 0;
    for (const date of ['2026-12-16', '2026-12-18', '2026-12-19']) {
      const root = await mount('d=' + date);
      const result = one(root, 'v2-step--4');
      assert.equal(result.hidden, false);
      assert.equal(one(root, 'date-paging__note').textContent, t('datePaging.note'));
      for (const cls of ['rc41-pick', 'v2-step__mini', 'v2-step__done-line', 'entry-today']) assert.equal(byClass(root, cls).length, 0);
      assert.equal(walk(root).filter(n => ['share', 'doneLine'].includes(n.getAttribute('data-role'))).length, 0);
      assert.deepEqual([...values], saved);
      assert.deepEqual(_memoryKeys(), memory);
      assert.deepEqual(actionMemoryKeys(), actions);
    }
    // Existing content loader availability probes write then remove this one key.
    // They carry no date/person state; all records and fallback keys are compared above.
    assert.deepEqual(writes.filter(([, key]) => key !== '__lumi_probe__'), [], 'no record writes or removals on other dates');
    assert.deepEqual(reads.filter(key => /^lumi:(action|plan):/.test(key)), [], 'other dates never read action/plan records');
    assert.deepEqual(serialize(one(await mount(), 'v2-step--4')), todayDOM);
    assert.deepEqual(readAction('today', today, null, stampOf(person)).picks, picks);
  }
});

test('all four planned tools and uncertain lunar input render other dates without saved picks', async () => {
  for (const sample of SAMPLES) {
    const { values } = await env();
    const p = { birth: sample.birth, hour: sample.hour };
    const root = await mount('d=' + sample.when, renderV2TodaySteps, shiftDate(sample.when, -1), p);
    assert.equal(one(root, 'v2-steps__body').getAttribute('data-instrument'), sample.instrument);
    assert.equal(one(root, 'v2-step--4').hidden, false);
    assert.equal([...values.keys()].filter(key => /^lumi:(action|plan):/.test(key)).length, 0);
    assert.deepEqual(_memoryKeys(), []); assert.deepEqual(actionMemoryKeys(), []);
  }
  await env();
  const p = { birth: '1995-09-09', calendar: 'lunar', leapMonth: null,
    lunarDate: '1995-08-15', birthCandidates: ['1995-09-09', '1995-10-09'] };
  const root = await mount('d=2026-12-18', renderV2TodaySteps, today, p);
  assert.equal(walk(root).filter(n => n.getAttribute('role') === 'meter').length, 0);
  assert.ok(one(root, 'v2-step__final').textContent);
  assert.equal(byClass(root, 'rc41-pick').length, 0);
});

test('pager is result-only, bounds are disabled, links preserve bored and exclude birth/query baggage; vi draft renders', async () => {
  for (const locale of ['ko', 'vi']) {
    await env(undefined, locale);
    const entry = await mount(); assert.equal(one(entry, 'date-paging').hidden, true);
    completed();
    const result = await mount(); assert.equal(one(result, 'date-paging').hidden, false);
    assert.equal(one(result, 'date-paging__date').textContent, t('datePaging.current', { date: t('datePaging.date', { month: 12, day: 17, year: 2026 }) }));
    for (const [date, side] of [['2026-12-16', 0], ['2026-12-19', 1]]) {
      const root = await mount('d=' + date + '&s=bored&birth=1990-05-17&x=private');
      const buttons = byClass(root, 'date-paging__button');
      assert.equal(buttons[side].disabled, true);
      const previous = location.hash; buttons[side].click(); assert.equal(location.hash, previous);
      buttons[1 - side].click();
      assert.equal(location.hash, '#/today?d=' + (side === 0 ? today : '2026-12-18') + '&s=bored');
      if (locale === 'vi') assert.doesNotMatch(root.textContent, /[가-힣]|datePaging\./);
    }
  }
});

test('unavailable tarot pack does not block other-date readings; today retains the existing retry flow', async () => {
  await env();
  const fetchFile = globalThis.fetch;
  globalThis.fetch = async url => String(url).endsWith('/tarot.json') ? { ok: false, status: 404 } : fetchFile(url);
  const other = await mount('d=2026-12-18');
  assert.equal(one(other, 'v2-step--4').hidden, false);
  assert.equal(byClass(other, 'v2-pack-home').length, 0);
  const current = await mount();
  assert.equal(byClass(current, 'v2-step--4').length, 0);
  assert.equal(one(current, 'v2-pack-home').getAttribute('href'), '#/');
});

test('vi other-day wording also rewords the tonight phrases in the timeline pack', () => {
  const words = json('i18n/vi.json').datePaging;
  assert.equal(words.todayWord.split('|').length, words.thatDayWord.split('|').length);
  const all = v => typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(all) : [];
  const lines = all(json('content/vi/timeline.json'));
  assert.ok(lines.filter(s => /(tối|đêm) nay/i.test(s)).length >= 2);
  for (const line of lines) {
    assert.doesNotMatch(swapDayWords(line, words.todayWord, words.thatDayWord), /(hôm|tối|đêm) nay/i);
  }
  assert.equal(swapDayWords('Đêm nay, tối nay.', words.todayWord, words.thatDayWord), 'Đêm hôm đó, tối hôm đó.');
});
