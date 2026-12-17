import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { monthAt, monthDays, topMeetDays, meetBand, meetCalendarEntry, renderMeetCalendar } from './meetCalendar.js';
import { initI18n, t } from './i18nClient.js';
import { _resetFlags, _setFlagsForTest, flag, loadFlags } from './flags.js';
import { installFakeDom, byClass, serialize } from './boardQueueHarness.js';
import { createMeetCalculator } from './meetCalendarPair.js';
import { judgeCouple, coupleStepTexts, pickTwo } from './screens/v2-couple-steps.js';
import { pairDeckId } from '../engine/tarot2/spread.js';
import { FLOW_COUPLE_BY_BAND } from './v2CoupleKeys.js';
import { rotateLine } from './v2CoupleRotate.js';
import { strictKeys } from '../tools/_strict-keys.mjs';

function attribute(node, key) {
  const attrs = strictKeys(node.attrs, Object.keys(node.attrs), 'meetCalendar DOM attributes');
  return attrs[key];
}

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const a = { id: 'self-calendar', nickname: '나', birth: '1990-05-17', hour: 10 };
const b = { id: 'partner-calendar', nickname: '<상대>', birth: '1985-12-24', hour: 8 };
const pack = JSON.parse(read('content/ko/_v2/step.json'));
const altPack = JSON.parse(read('content/ko/_v2/couplealt.json'));
const pairId = pairDeckId('p:' + a.birth, 'p:' + b.birth);
const calculate = createMeetCalculator({person: a, them: b, pack, altPack, pairId});

async function env(locale = 'ko') {
  installFakeDom();
  _resetFlags();
  globalThis.fetch = async url => {
    const file = new URL(url);
    assert.equal(file.protocol, 'file:', 'no network requests');
    assert.match(file.pathname, /\/(i18n\/(ko|vi)\.json|locale\/(kr|vn)\/config\.json)$/);
    return { ok: true, json: async () => JSON.parse(readFileSync(file, 'utf8')) };
  };
  await initI18n(locale);
}

test('31 dates deterministic; today flow equals the v2 result including tarot options', () => {
  const first = monthDays('2026-12', calculate);
  assert.deepEqual(monthDays('2026-12', calculate), first);
  for (const row of first) {
    const result = judgeCouple(a, b, row.date, {tarot: {spread: 'pair-2', picks: pickTwo(a.birth, b.birth, row.date), face: 'friend'}});
    assert.deepEqual(row.flowStep, result.relation.flowStep);
    const key = FLOW_COUPLE_BY_BAND[result.relation.flowStep.to];
    assert.equal(row.line, rotateLine(pack[key], key, {alt: altPack, pairId, date: row.date}));
    assert.equal(row.line, coupleStepTexts(pack, result.relation, null, null, null,
      {alt: altPack, pairId, date: row.date}).find(r => r.step === 'flow').body);
    assert.equal(row.band, { good: 'good', smooth: 'good', neutral: 'mid', caution: 'caution', hard: 'caution' }[row.flowStep.to]);
  }
  assert.deepEqual(first[16].flowStep, judgeCouple(a, b, '2026-12-17').relation.flowStep);
});

test('no cache leaks between pairs; no input mutation; both locale packs reuse flow copy', () => {
  for (const locale of ['ko', 'vi']) for (const them of [b, {...b, birth: '1996-01-02'}]) {
    const before = structuredClone({a, them});
    const p = JSON.parse(read('content/' + locale + '/_v2/step.json'));
    const alt = JSON.parse(read('content/' + locale + '/_v2/couplealt.json'));
    const calc = createMeetCalculator({person: a, them, pack: p, altPack: alt, pairId});
    for (const row of monthDays('2026-12', calc)) {
      const flow = judgeCouple(a, them, row.date).relation.flowStep;
      assert.deepEqual(row.flowStep, flow);
      assert.equal(row.line, rotateLine(p[FLOW_COUPLE_BY_BAND[flow.to]], FLOW_COUPLE_BY_BAND[flow.to], {alt, pairId, date: row.date}));
      assert.doesNotMatch(row.line, /\{[^{}]+\}/, 'current flow packs contain no unfilled placeholders');
    }
    assert.deepEqual({a, them}, before);
  }
});

test('28/29/30/31 dates, leap centuries and December rollover', () => {
  for (const [month, count] of [['2025-02', 28], ['2024-02', 29], ['2026-04', 30], ['2026-12', 31], ['2100-02', 28], ['2000-02', 29]]) {
    // Calendar arithmetic includes centuries beyond the engine's supported 1900..2050.
    const days = monthDays(month, () => ({ flowStep: { from: 'neutral', s: 0, step: 0, to: 'neutral' }, line: '' }));
    assert.equal(days.length, count);
    assert.equal(days.at(-1).date, `${month}-${count}`);
  }
  assert.equal(monthAt('2026-12-31', 1), '2027-01');
  for (const offset of [-1, 2, NaN]) assert.throws(() => monthAt('2026-12-17', offset), RangeError);
  for (const date of ['2026-02-30', 'garbage', '2026-13-01']) assert.throws(() => monthAt(date), RangeError);
  for (const month of ['2026-00', '2026-13', '2026-2', 'garbage']) assert.throws(() => monthDays(month, calculate), RangeError);
});

test('marks follow all five final bands regardless of step; invalid final bands are rejected', () => {
  for (const [to, band] of Object.entries({good: 'good', smooth: 'good', neutral: 'mid', caution: 'caution', hard: 'caution'})) {
    assert.equal(meetBand(to), band);
    for (const step of [-1, 0, 1]) {
      assert.ok(monthDays('2026-12', () => ({flowStep: {to, step, s: 0}, line: 'existing line'})).every(day => day.band === band));
    }
  }
  for (const to of [undefined, 'unknown', 'toString']) {
    assert.throws(() => monthDays('2026-12', () => ({flowStep: {to, step: 1, s: 1}, line: ''})), /invalid pair result/);
  }
});

test('top three exclude past/non-good marks and order final band, score, then date without mutation', () => {
  const days = [
    { date: '2026-12-16', flowStep: { to: 'good', s: 100, step: 1 } },
    { date: '2026-12-19', flowStep: { to: 'smooth', s: 999, step: 1 } },
    { date: '2026-12-17', flowStep: { to: 'good', s: 90, step: 0 } },
    { date: '2026-12-18', flowStep: { to: 'good', s: 90, step: -1 } },
    { date: '2026-12-20', flowStep: { to: 'good', s: 90, step: 1 } },
    { date: '2026-12-22', flowStep: { to: 'neutral', s: 999, step: 1 } },
    { date: '2026-12-23', flowStep: { to: 'caution', s: 999, step: 1 } },
    { date: '2026-12-24', flowStep: { to: 'hard', s: 999, step: 1 } },
    { date: '2026-12-21', flowStep: { to: 'good', s: 91, step: 0 } },
  ];
  const before = structuredClone(days);
  assert.deepEqual(topMeetDays(days, '2026-12-17').map(row => row.date), ['2026-12-21', '2026-12-17', '2026-12-18']);
  assert.deepEqual(days, before);
  assert.equal(topMeetDays(days, '2026-12-21').length, 1);
  assert.deepEqual(topMeetDays(days.filter(d => d.flowStep.to !== 'good'), '2026-12-17').map(d => d.date), ['2026-12-19']);
  assert.deepEqual(topMeetDays(days, '2027-01-01'), []);
});

test('flag defaults off in code and both countries; off entry adds no DOM bytes', async () => {
  await env();
  assert.equal(flag('v2MeetCalendar'), false);
  for (const country of ['KR', 'VN']) {
    await loadFlags(country);
    assert.equal(flag('v2MeetCalendar'), false);
    assert.equal(JSON.parse(read(`locale/${country.toLowerCase()}/config.json`)).features.v2MeetCalendar, false);
  }
  const host = document.createElement('section');
  const before = JSON.stringify(serialize(host));
  const entry = meetCalendarEntry(calculate('2026-12-17').flowStep, () => assert.fail('flag off callback'));
  assert.equal(entry, null);
  if (entry) host.appendChild(entry);
  assert.equal(JSON.stringify(serialize(host)), before);
  _setFlagsForTest({ v2MeetCalendar: true });
  let opened = 0;
  const button = meetCalendarEntry(calculate('2026-12-17').flowStep, () => opened++);
  assert.equal(button.textContent, t('meetCalendar.entry'));
  button.click();
  assert.equal(opened, 1);
});

test('DOM cells, month boundaries, top three, day card, back callback, and both languages', async () => {
  for (const locale of ['ko', 'vi']) {
    await env(locale);
    for (const [today, count] of [['2025-02-01', 28], ['2024-02-01', 29], ['2026-04-01', 30], ['2026-12-17', 31]]) {
      let returned = false;
      const root = renderMeetCalendar({ today, calculate, onBack: () => { returned = true; } });
      const days = byClass(root, 'meet-calendar__day');
      assert.equal(days.length, count);
      const [back, previous, next] = byClass(root, 'v2-steps__back');
      assert.equal(previous.disabled, true);
      assert.equal(next.disabled, false);
      const weekdays = byClass(root, 'meet-calendar__weekday');
      assert.deepEqual(weekdays.map(n => n.textContent), locale === 'ko' ? ['일', '월', '화', '수', '목', '금', '토'] : ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']);
      weekdays.forEach((n, i) => assert.equal(attribute(n, 'aria-label'), t(`meetCalendar.weekday.${i}`)));
      const currentMonth = JSON.stringify(serialize(root));
      previous.click();
      assert.equal(JSON.stringify(serialize(root)), currentMonth);
      assert.deepEqual(byClass(root, 'meet-calendar__recommendation').map(n => attribute(n, 'data-date')),
        topMeetDays(monthDays(today.slice(0, 7), calculate), today).map(day => day.date));
      const picked = days[0];
      picked.click();
      const detail = byClass(root, 'meet-calendar__detail')[0];
      assert.equal(detail.hidden, false);
      assert.equal(detail.children[1].textContent, t(`meetCalendar.band.${meetBand(calculate(attribute(picked, 'data-date')).flowStep.to)}`));
      assert.equal(detail.children[2].textContent, calculate(attribute(picked, 'data-date')).line);
      assert.equal(attribute(picked, 'aria-pressed'), 'true');
      assert.ok(attribute(picked, 'aria-label').includes(t(`meetCalendar.band.${monthDays(today.slice(0, 7), calculate)[0].band}`)));
      days[1].click();
      assert.equal(attribute(picked, 'aria-pressed'), 'false');
      next.click();
      assert.equal(next.disabled, true);
      assert.equal(previous.disabled, false);
      assert.equal(detail.hidden, true);
      const nextMonth = JSON.stringify(serialize(root));
      next.click();
      assert.equal(JSON.stringify(serialize(root)), nextMonth);
      assert.ok(byClass(root, 'meet-calendar__day').every(n => attribute(n, 'data-date').startsWith(monthAt(today, 1))));
      previous.click();
      assert.equal(byClass(root, 'meet-calendar__day').length, count);
      assert.equal(previous.disabled, true);
      back.click();
      assert.equal(returned, true);
      const marks = byClass(byClass(root, 'meet-calendar__legend')[0], 'meet-calendar__mark');
      assert.equal(new Set(marks.map(n => n.textContent)).size, 3);
    }
  }
});

test('calendar styles use defined tokens, seven flexible columns and scoped selectors', () => {
  const css = read('public/assets/meet-calendar.css');
  const tokens = read('public/assets/tokens.css') + read('public/assets/tokens-v2.css');
  assert.match(css, /repeat\(7, minmax\(0, 1fr\)\)/);
  assert.match(css, /-webkit-text-stroke: var\(--border-hairline-width\) var\(--v2-ink-primary\)/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i);
  for (const [, name] of css.matchAll(/var\((--[\w-]+)\)/g)) assert.ok(tokens.includes(name + ':'), name);
  for (const selector of css.replace(/\/\*[\s\S]*?\*\//g, '').split('}').map(rule => rule.split('{')[0].trim()).filter(Boolean)) {
    assert.ok(selector.split(',').every(part => part.trim().startsWith('.meet-calendar')), selector);
  }
});

test('zero, one or two qualifying days never padded with ordinary/careful days', async () => {
  await env();
  const ordinary = date => ({flowStep: {from: 'caution', to: 'neutral', s: 0, step: 1}, line: date});
  const root = renderMeetCalendar({today: '2026-12-17', calculate: ordinary, onBack() {}});
  assert.equal(byClass(root, 'meet-calendar__recommendation').length, 0);
  assert.equal(byClass(root, 'meet-calendar__top')[0].hidden, true);
  assert.ok(root.children.some(n => n.textContent === t('meetCalendar.noTop') && !n.hidden));
  assert.ok(byClass(root, 'meet-calendar__day').every(n => attribute(n.children[1], 'data-band') === 'mid'), 'positive step does not imply a good final band');
  const days = monthDays('2026-12', date => ({ ...ordinary(date), flowStep: {
    from: 'good', to: ['2026-12-17', '2026-12-19'].includes(date) ? 'smooth' : 'caution', s: 2, step: -1,
  }}));
  assert.deepEqual(topMeetDays(days, '2026-12-17').map(d => d.date), ['2026-12-17', '2026-12-19']);
  assert.deepEqual(topMeetDays(days, '2026-12-18').map(d => d.date), ['2026-12-19']);
  assert.deepEqual(topMeetDays(days, '2026-12-20'), []);
  assert.equal(meetCalendarEntry(null, () => assert.fail('null entry')), null);
});

test('31 local pair computations: diagnostic timing, not a browser performance claim', t => {
  const started = performance.now();
  assert.equal(monthDays('2026-12', calculate).length, 31);
  t.diagnostic(`31 pair computations: ${(performance.now() - started).toFixed(2)} ms in Node`);
});
