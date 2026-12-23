// Charts of the birth-date result. Only the words of the approved mock are in the pack; fixture words cover the rest.
import test from 'node:test';
import assert from 'node:assert/strict';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { initI18n, t } from './i18nClient.js';
import { _resetV2Cache } from './v2Pack.js';
import { _resetFlags, _setFlagsForTest } from './flags.js';
import { renderV2TodaySteps } from './screens/v2-today-steps.js';
import { setScene, _resetMemory } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { judgeToday } from '../engine/judge.js';
import { RESULT_BASES, resultBasis } from './resultBasis.js';
import { shiftDate } from './datePaging.js';
import { chartSentence, todayChartData } from './todayTalk.js';

const person = { birth: '1990-05-17', hour: 10 }, self = stampOf(person, person.cal);
const WORDS = Object.fromEntries(['saju.title', 'saju.stem', 'saju.branch', 'end.caution', 'end.good', 'week.title',
  'span.title', 'span.day', 'span.month', 'span.year', 'elements.title', 'numbers.title', 'numbers.mark',
  'star.title', 'star.fire', 'star.earth', 'star.air', 'star.water'].map(key => [`chart.${key}`, `F-${key}`]));
const flush = () => new Promise(resolve => setTimeout(resolve, 0));
const dayOf = id => [0, 1, 2, 3, 4].map(n => shiftDate('2026-01-02', n)).find(date => resultBasis(date, 'today') === id);

async function mount(when, words) {
  installEnv();
  const map = new Map();
  globalThis.localStorage = { getItem: key => map.get(key) ?? null, setItem: (key, v) => map.set(key, String(v)), removeItem: key => map.delete(key) };
  _resetMemory(); _resetV2Cache(); _resetFlags(); _setFlagsForTest({ v2TodayTalk: true });
  await initI18n('ko');
  const original = globalThis.fetch;
  globalThis.fetch = async (url, ...rest) => {
    const response = await original(url, ...rest);
    if (!String(url).includes('today-talk.json')) return response;
    // null keeps the real pack; otherwise the real chart words are replaced by the given ones.
    const real = Object.entries(await response.json()).filter(([key]) => words === null || !key.startsWith('chart.'));
    const pack = { ...Object.fromEntries(real), ...words };
    return { ok: true, status: 200, json: async () => pack };
  };
  setScene('today', when, { talk: { step: 'topic' } }, null, self);
  const root = renderV2TodaySteps(person, when); await flush(); await flush();
  root.find(node => node.className?.split(' ').includes('v2-talk__skip')).click();
  return root;
}
const block = (root, name) => root.find(node => node.getAttribute('data-block') === name);

test('without the pack words no chart block is drawn', async () => {
  for (const id of RESULT_BASES) {
    const root = await mount(dayOf(id), {});
    assert.ok(block(root, 'timeline'), 'the result is shown');
    for (const name of ['basis', 'week', 'span']) assert.equal(block(root, name), null, `${id}: ${name}`);
  }
});

// The approved chart page has no title for a one-person element chart, so that day stays without it.
test('the real pack draws the blocks whose words are approved', async () => {
  for (const id of RESULT_BASES) {
    const root = await mount(dayOf(id), null);
    assert.equal(Boolean(block(root, 'basis')), id !== 'elements', id);
    assert.ok(block(root, 'week'), id);
    assert.equal(Boolean(block(root, 'span')), id !== 'monthYear', id);
  }
});

test('the mock day shows the three mock sentences; other data shows none', () => {
  const mock = { birth: '1988-07-02' }, when = '2026-12-26';
  const dates = [0, 1, 2, 3, 4, 5, 6].map(n => shiftDate(when, n));
  const trace = judgeToday({ ...mock, when }, {});
  const data = todayChartData(mock.birth, when, trace,
    dates.map(date => ({ date, favor: judgeToday({ ...mock, when: date }, {}).today.favor })));
  assert.deepEqual(chartSentence('saju', data), { key: 'chart.saju.say', values: {} });
  assert.deepEqual(chartSentence('week', data), { key: 'chart.week.say', values: { good: '29', care: '27' } });
  assert.deepEqual(chartSentence('span', data), { key: 'chart.span.say', values: {} });
  const day = (stemValue, branchValue, band) => ({ day: { value: stemValue + branchValue, band, why: { stemValue, branchValue } } });
  assert.equal(chartSentence('saju', day(0, 0, 'neutral')), null);
  assert.equal(chartSentence('saju', day(2, -1, 'smooth')), null);
  assert.equal(chartSentence('saju', { day: null }), null);
  const week = values => ({ week: values.map((value, i) => ({ date: dates[i], value })) });
  assert.equal(chartSentence('week', week([3, 3, -1, 0, 0, 0, 0])), null, 'two best days');
  assert.equal(chartSentence('week', week([3, -2, -2, 0, 0, 0, 0])), null, 'two worst days');
  assert.equal(chartSentence('week', week([3, 1, 0, 0, 0, 0, 0])), null, 'no day to be careful');
  assert.equal(chartSentence('week', week([0, -1, 0, 0, 0, 0, 0])), null, 'no helpful day');
  assert.equal(chartSentence('week', week([3, -1, null, 0, 0, 0, 0])), null, 'a day without a value');
  for (const [year, month] of [['good', 'caution'], ['smooth', 'hard'], ['smooth', 'neutral'], [null, 'caution']]) {
    assert.equal(chartSentence('span', { year: year && { band: year }, month: { band: month } }), null, `${year}/${month}`);
  }
  assert.equal(chartSentence('elements', data), null);
});

test('each basis puts its own chart in the first place and keeps the week and the fold bars', async () => {
  for (const id of RESULT_BASES) {
    const root = await mount(dayOf(id), WORDS);
    assert.equal(block(root, 'basis').getAttribute('data-chart'), id);
    assert.ok(block(root, 'week'), id);
    assert.equal(Boolean(block(root, 'span')), id !== 'monthYear', id);
  }
});

test('charts show the engine values and the existing app words', async () => {
  const when = dayOf('saju');
  const root = await mount(when, WORDS);
  const trace = judgeToday({ ...person, when }, {});
  const figure = name => block(root, name).find(node => String(node.className) === 'v2-talk__figure').innerHTML;
  const signed = v => v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0';
  const { stemValue, branchValue } = trace.today.favor.why;
  assert.ok(figure('basis').includes(`F-saju.stem ${signed(stemValue)}, F-saju.branch ${signed(branchValue)}`));
  assert.ok(figure('span').includes(`F-span.day ${signed(trace.today.favor.value)}, F-span.month ${signed(trace.flow.month.favor.value)}, F-span.year ${signed(trace.flow.year.favor.value)}`));
  assert.ok(figure('week').includes(`>${t('today.title')}<`));
  assert.equal((figure('week').match(/y="152"/g) || []).length, 7);
});

test('no saju verdict: no saju value reaches the charts, never a zero', () => {
  const none = { today: { favor: null }, flow: { month: { favor: null }, year: { favor: null } }, natal: {} };
  const week = [0, 1].map(n => ({ date: shiftDate('2026-12-27', n), favor: null }));
  const data = todayChartData(person.birth, '2026-12-27', none, week);
  assert.equal(data.day, null); assert.equal(data.month, null); assert.equal(data.year, null);
  assert.deepEqual(data.week.map(d => [d.value, d.weekday]), [[null, 0], [null, 1]]);
});
