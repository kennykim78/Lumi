// Yut day tool: which days, which shape, which sentences.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { yutDayFor, yutReaction, yutWords } from './yutTool.js';
import { flag, loadFlags, _resetFlags, _setFlagsForTest } from './flags.js';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { initI18n } from './i18nClient.js';
import { _resetV2Cache } from './v2Pack.js';
import { renderV2TodaySteps } from './screens/v2-today-steps.js';
import { appendTodayPick, readAction, setScene, _resetMemory } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { strictKeys } from '../tools/_strict-keys.mjs';

test('every Saturday, and 설 and 추석 for three days, Korea only', () => {
  assert.equal(yutDayFor('2027-01-02', 'KR'), 'saturday');
  assert.equal(yutDayFor('2027-01-03', 'KR'), null);
  for (const day of ['2027-02-06', '2027-02-07', '2027-02-08']) assert.equal(yutDayFor(day, 'KR'), 'seol', day);
  for (const day of ['2027-09-14', '2027-09-15', '2027-09-16']) assert.equal(yutDayFor(day, 'KR'), 'chuseok', day);
  for (const day of ['2027-02-05', '2027-02-09', '2027-09-13', '2027-09-17']) assert.equal(yutDayFor(day, 'KR'), null, day);
  assert.equal(yutDayFor('2027-01-02', 'VN'), null);
  const days = [];
  for (let d = Date.UTC(2027, 0, 1); d < Date.UTC(2028, 0, 1); d += 86400000) {
    const day = new Date(d).toISOString().slice(0, 10);
    if (yutDayFor(day, 'KR')) days.push(day);
  }
  assert.equal(days.length, 57, 'the count on the approved page');
});

test('the porridge day and the full moon day win over Saturday', () => {
  assert.equal(new Date('2029-02-24T00:00:00Z').getUTCDay(), 6);
  assert.equal(yutDayFor('2029-02-27', 'KR'), null); // full moon day
  assert.equal(yutDayFor('2029-12-22', 'KR'), 'saturday');
  assert.equal(yutDayFor('2029-12-21', 'KR'), null); // winter solstice
  assert.equal(yutDayFor('2030-12-22', 'KR'), null); // winter solstice
});

test('the shape follows the fortune; without it the date sets the same shape every time', () => {
  const faces = { good: 'mo', smooth: 'yut', neutral: 'geol', caution: 'gae', hard: 'do' };
  for (const [band, face] of Object.entries(faces)) {
    const r = yutReaction({ when: '2027-01-02', day: 'saturday', band, interp: 'I', flow: 'F' });
    assert.deepEqual([r.face, r.byDate, r.interp], [face, false, 'I']);
  }
  const seen = new Set();
  for (let i = 1; i <= 28; i += 1) {
    const when = `2027-03-${String(i).padStart(2, '0')}`;
    const a = yutReaction({ when, day: 'saturday', band: null, flow: 'F' });
    assert.equal(a.face, yutReaction({ when, day: 'saturday', band: null, flow: 'F' }).face);
    assert.deepEqual([a.byDate, a.interp, a.band], [true, 'F', null]);
    seen.add(a.face);
  }
  assert.equal(seen.size, 5);
  assert.throws(() => yutReaction({ when: '2027-01-02', band: 'unknown' }), TypeError);
});

test('one bubble with a fortune; by date two, and the birth date line only without a birth date', () => {
  const copy = key => `<${key}>`;
  const fortune = yutWords(yutReaction({ when: '2027-01-02', day: 'saturday', band: 'neutral', interp: 'I' }));
  assert.equal(fortune.reply(false, copy).length, 1);
  assert.equal(fortune.line(), null);
  const byDate = yutWords(yutReaction({ when: '2027-01-02', day: 'saturday', band: null, flow: 'F' }));
  assert.equal(byDate.reply(false, copy).length, 2);
  assert.deepEqual(byDate.reply(true, copy).slice(2), ['<nobirth.toolLater>']);
});

test('the flag is off by default and both languages carry every word', () => {
  _resetFlags();
  assert.equal(flag('v2Yut'), false);
  const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v, `${p}${k}.`) : [p + k]));
  const [ko, vi] = ['ko', 'vi'].map(l => JSON.parse(readFileSync(new URL(`../i18n/${l}.json`, import.meta.url), 'utf8')).yut);
  assert.deepEqual(keys(ko).sort(), keys(vi).sort());
});

// The talk on a yut day, with real handlers over the mini DOM.
async function talkEnv(flags = {}) {
  installEnv();
  // The result's birth invitation uses classList; the walk harness only models className.
  const proto = Object.getPrototypeOf(document.createElement('div'));
  Object.defineProperty(proto, 'classList', { configurable: true, get() {
    const node = this;
    return { add: name => { node.className = [...new Set([...node.className.split(' ').filter(Boolean), name])].join(' '); } };
  } });
  const map = new Map();
  globalThis.localStorage = { get length() { return map.size; }, key: i => [...map.keys()][i] ?? null, getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k) };
  _resetMemory(); _resetV2Cache(); _resetFlags(); _setFlagsForTest({ v2TodayTalk: true, v2Yut: true, ...flags });
  await initI18n('ko');
}
const flush = () => new Promise(resolve => setTimeout(resolve, 0));
async function mount(who, when) { const root = renderV2TodaySteps(who, when); await flush(); await flush(); return root; }
const one = (root, cls) => root.find(node => node.className?.split(' ').includes(cls));
const talk = root => one(root, 'v2-talk');
const reaction = root =>root.find(node => node.getAttribute('data-tool-reaction') === 'yut');
const SAT = '2027-01-02', person = { birth: '1990-05-17', hour: 10 };
const talkCopy = JSON.parse(readFileSync(new URL('../content/ko/_talk/today-talk.json', import.meta.url), 'utf8'));
const copy = strictKeys(talkCopy, Object.keys(talkCopy), 'yutTool: today-talk');

test('released country configuration enables yut only in Korea; fallback stays off', async () => {
  installEnv(); // fetch reads local files only.
  for (const [country, enabled] of [['KR', true], ['VN', false]]) {
    _resetFlags();
    await loadFlags(country);
    assert.equal(flag('v2Yut'), enabled, country);
  }
  _resetFlags();
  assert.equal(flag('v2Yut'), false);
});

test('yut uses the three approved JSON sentences, including after adding a birth date', async () => {
  for (const when of [SAT, '2027-02-07', '2027-09-15']) {
    await talkEnv({ ageOneTap: true });
    const nobody = { birth: null }, stamp = stampOf(nobody, nobody.cal);
    let root = await mount(nobody, when);
    assert.ok(talk(root).textContent.includes(copy['yut.nobirth.opening']), when);
    for (const slot of [0, 2, 4]) appendTodayPick(nobody, when, slot);
    const r = yutReaction({ when, day: yutDayFor(when, 'KR'), flow: 'F' });
    setScene('today', when, { talk: { step: 'result', scoreless: true }, tool: { id: 'yut', opened: true, birthless: r } }, null, stamp);
    root = await mount(nobody, when);
    assert.ok(talk(root).textContent.includes(copy['yut.nobirth.fine']), when);
    const picks = readAction('today', when, null, stamp).picks;
    root = await mount(person, when);
    assert.ok(talk(root).textContent.includes(copy['yut.filled.hello']), when);
    assert.deepEqual(readAction('today', when, null, stampOf(person, person.cal)).picks, picks);
    assert.doesNotMatch(talk(root).textContent, /주사위/, when);
  }
});

const snapshot = node => ({ tag: node.tag, text: node._text, className: node.className,
  attrs: node.attrs, hidden: node.hidden, children: node.children.map(snapshot) });

test('dice day keeps the entire talk and all three original sentences byte for byte', async () => {
  const when = '2027-01-03', outputs = [];
  for (const enabled of [false, true]) {
    await talkEnv({ ageOneTap: true, v2Yut: enabled });
    const nobody = { birth: null }, stamp = stampOf(nobody, nobody.cal);
    let root = await mount(nobody, when);
    const opening = snapshot(talk(root));
    assert.ok(talk(root).textContent.includes(copy['nobirth.opening']));
    for (const slot of [0, 2, 4]) appendTodayPick(nobody, when, slot);
    setScene('today', when, { talk: { step: 'result', scoreless: true }, tool: { id: 'dice', opened: true,
      birthless: { instrument: 'dice', branch: 0, signal: 'F', interp: 'F', band: null } } }, null, stamp);
    root = await mount(nobody, when);
    assert.ok(talk(root).textContent.includes(copy['nobirth.fine']));
    const result = snapshot(talk(root));
    root = await mount(person, when);
    assert.ok(talk(root).textContent.includes(copy['filled.hello']));
    outputs.push([opening, result, snapshot(talk(root))]);
  }
  assert.equal(JSON.stringify(outputs[1]), JSON.stringify(outputs[0]));
});

test('two possible birth dates retain the complete previous screen on yut days', async () => {
  const ambiguous = { birth: '1995-09-09', calendar: 'lunar', leapMonth: null,
    lunarDate: '1995-08-15', birthCandidates: ['1995-09-09', '1995-10-09'] };
  for (const when of [SAT, '2027-02-07', '2027-09-15']) {
    const outputs = [];
    for (const enabled of [false, true]) {
      await talkEnv({ v2Yut: enabled });
      const root = await mount(ambiguous, when);
      assert.equal(talk(root), null);
      assert.equal(one(root, 'yut-scene'), null);
      outputs.push(snapshot(root));
    }
    assert.deepEqual(outputs[1], outputs[0], when);
  }
});

test('Vietnam keeps its previous screen even with a local yut override', async () => {
  await talkEnv();
  await initI18n('vi', 'VN');
  const root = await mount(person, SAT);
  assert.equal(one(root, 'yut-scene'), null);
  assert.doesNotMatch(root.textContent, /윷/);
});

test('talk with a birth date: Saturday line, throw, one fixed result, restored after a reload', async ctx => {
  await talkEnv();
  const stamp = stampOf(person, person.cal);
  setScene('today', SAT, { talk: { step: 'tool' } }, null, stamp);
  let root = await mount(person, SAT);
  assert.match(talk(root).textContent, /토요일마다 윷을 던질 수 있어요\./);
  ctx.mock.timers.enable({ apis: ['setTimeout'] });
  one(talk(root), 'v2-step__act').click();
  assert.equal(reaction(root), null, 'the result waits for the throw');
  ctx.mock.timers.tick(2150); ctx.mock.timers.reset();
  const said = reaction(root).textContent;
  assert.match(said, /「(도|개|걸|윷|모)」[가이] 나왔어요\. 윷은 오늘 운에 따라 정해져서/);
  assert.deepEqual(readAction('today', SAT, null, stamp).tool, { id: 'yut', opened: true });
  root = await mount(person, SAT);
  assert.equal(reaction(root).textContent, said);
});

test('talk without a birth date: shape by date, three lines, saved with the record', async ctx => {
  await talkEnv({ ageOneTap: true });
  const nobody = { birth: null };
  const stamp = stampOf(nobody, nobody.cal);
  setScene('today', SAT, { talk: { step: 'tool' } }, null, stamp);
  const root = await mount(nobody, SAT);
  ctx.mock.timers.enable({ apis: ['setTimeout'] });
  one(talk(root), 'v2-step__act').click(); ctx.mock.timers.tick(2150); ctx.mock.timers.reset();
  const all = talk(root).textContent;
  assert.match(all, /윷은 오늘 날짜로 정해져서, 다시 던져도 같은 모양이 나와요\./);
  assert.match(all, /이렇게 해 보세요\. /);
  assert.match(all, /생년월일이 있어야 알 수 있어요/);
  assert.doesNotMatch(all, /띠 면이 나왔어요/);
  const kept = readAction('today', SAT, null, stamp).tool;
  assert.deepEqual([kept.id, kept.birthless.instrument, kept.birthless.byDate], ['yut', 'yut', true]);
});

test('a day without yut keeps the current tool', async () => {
  await talkEnv();
  setScene('today', '2027-01-03', { talk: { step: 'tool' } }, null, stampOf(person, person.cal));
  const root = await mount(person, '2027-01-03');
  assert.doesNotMatch(talk(root).textContent, /윷/);
});

// The season and yut pages give one ask and one echo sentence: no daily rewording on those days.
test('season and yut days keep the approved ask and echo sentences on every date', async () => {
  const echo = /오늘 마음에 걸리는 일을 떠올려 보세요\./;
  const days = [
    ['2027-01-02', /./], ['2027-02-06', /./], ['2027-02-07', /./], ['2027-09-14', /./], ['2027-09-16', /./],
    ['2026-12-22', /오늘은 「동지 팥죽」 도구를 준비했어요\. 카드를 고르기 전에 써 보세요\. 건너뛰어도 괜찮아요\./],
    ['2027-02-21', /오늘은 「보름달」 도구를 준비했어요\. 카드를 고르기 전에 써 보세요\. 건너뛰어도 괜찮아요\./],
    ['2028-02-10', /오늘은 「보름달」 도구를 준비했어요\. 카드를 고르기 전에 써 보세요\. 건너뛰어도 괜찮아요\./],
    ['2035-12-22', /오늘은 「동지 팥죽」 도구를 준비했어요\. 카드를 고르기 전에 써 보세요\. 건너뛰어도 괜찮아요\./],
  ];
  for (const [when, ask] of days) {
    await talkEnv({ v2SeasonTool: true });
    setScene('today', when, { talk: { step: 'tool' } }, null, stampOf(person, person.cal));
    const said = one(talk(await mount(person, when)), 'v2-talk__chat').textContent;
    assert.match(said, ask, when);
    assert.match(said, echo, when);
  }
});
