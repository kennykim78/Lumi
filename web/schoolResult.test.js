// The shared school result on a small DOM stand-in. Layout and motion are not checked here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { FakeNode, walk } from './boardQueueHarness.js';
import { strictKeys } from '../tools/_strict-keys.mjs';
import { initI18n } from './i18nClient.js';
import { orderBlocks } from './talkFrame.js';
import { resultBasis } from './resultBasis.js';
import { schoolResult, schoolWordsReady, schoolStyles, bagFace } from './schoolResult.js';

class Node extends FakeNode {
  append(...children) { for (const child of children) this.appendChild(child); }
}
const disk = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const words = disk('content/ko/_talk/school-result.json'), chartPack = disk('content/ko/_talk/today-talk.json');
// The tests read the raw words through this: a missing key throws.
const read = pack => strictKeys(pack, Object.keys(pack), 'schoolResult test pack');
// The mock's person and day.
const person = { birth: '1988-07-02', nickname: '민지' }, when = '2026-12-26';

async function env() {
  installEnv();
  document.createElement = tag => new Node(tag);
  await initI18n('ko');
}
const block = (model, k) => model.blocks.find(row => row.k === k);
const all = row => row.parts.flatMap(part => walk(part));
const said = row => all(row).map(node => node._text).join('\n');
const html = row => all(row).map(node => node.innerHTML || '').join('');

test('the school basis is the star day on the mock date', () => {
  assert.equal(resultBasis(when, 'school'), 'star');
});

test('the face follows the sign of the saju value', () => {
  assert.deepEqual([2, 0, -1, undefined].map(bagFace), ['good', 'normal', 'caution', 'normal']);
});

test('the words file is complete', () => {
  assert.equal(schoolWordsReady(words), true);
  assert.equal(schoolWordsReady({ ...words, 'why.label': '' }), false);
});

test('mock day with no result sentences: pictures and app sentences only, nothing made up', async () => {
  await env();
  const model = schoolResult({ person, when, words, chartPack, own: { page: { parts: [new Node('div')] } } });
  assert.deepEqual(model.blocks.map(row => row.k), ['answer', 'basis', 'week', 'page', 'why']);
  assert.equal(block(model, 'answer').title, '');
  assert.ok(html(block(model, 'answer')).includes('aria-label="책가방 모양 학교 캐릭터"'));
  assert.equal(block(model, 'basis').title, read(chartPack)['chart.star.title']);
  assert.ok(html(block(model, 'basis')).includes('게자리'));
  assert.equal(block(model, 'week').title, read(words)['chart.week.title']);
  // The approved school mock says the careful day first; the today result keeps its own order.
  assert.match(said(block(model, 'week')), /27일은 신경 쓸 것이 가장 많고, 29일은 도움 되는 것이 가장 많아요\./);
  assert.notEqual(read(chartPack)['chart.week.say'], words['chart.week.say']);
});

test('the saved name fills the two name sentences when the chat passes none', async () => {
  await env();
  const nameless = { ...person, nickname: undefined, name: undefined };
  const lines = () => { const model = schoolResult({ person: nameless, when, words, chartPack, own: {} });
    return said(block(model, 'basis')) + said(block(model, 'week')); };
  const before = globalThis.localStorage;
  const stored = value => { globalThis.localStorage = { getItem: () => value, setItem() {}, removeItem() {} }; };
  try {
    stored('민지');
    assert.match(lines(), /민지 님은 게자리/);
    assert.match(lines(), /민지 님은 용띠예요/);
    stored('skip');
    assert.doesNotMatch(lines(), /님은/);
  } finally { globalThis.localStorage = before; }
});

test('a good-day answer is left out on a caution day only', async () => {
  await env();
  const titles = new Set();
  for (let day = 1; day <= 28; day++) {
    const date = `2026-12-${String(day).padStart(2, '0')}`;
    const model = schoolResult({ person, when: date, words, chartPack, own: { answer: 'A', upbeat: true } });
    const caution = html(block(model, 'answer')).includes(`aria-label="${read(words)['bag.caution']}"`);
    assert.equal(block(model, 'answer').title === '', caution, date);
    titles.add(caution);
  }
  assert.equal(titles.size, 2, 'both kinds of day were seen');
});

test('given sentences are drawn in the mock order, one to-do before the fold', async () => {
  await env();
  const own = {
    answer: 'A', page: { title: 'P', parts: [new Node('div')] }, unchanged: 'U',
    todo: { title: 'T', tag: 'G', job: 'J' }, method: { title: 'M', lines: ['L1', undefined, 'L2'] },
  };
  const model = schoolResult({ person, when, words: { ...words, 'why.star.0': 'W', 'zodiac.say': '{name} {animal}' }, chartPack, own });
  assert.deepEqual(orderBlocks(model.blocks, 'gentle').map(row => row.k), ['answer', 'basis', 'week', 'page', 'why', 'todo', 'last']);
  assert.equal(block(model, 'answer').title, read(words)['answer.title']);
  assert.ok(said(block(model, 'week')).includes('민지 용'));
  assert.ok(said(block(model, 'why')).includes(read(words)['unchanged.label']));
  const [todo, fold] = block(model, 'todo').parts;
  assert.equal(todo.className, 'school-todo');
  assert.equal(fold.tag, 'details');
  assert.deepEqual(walk(fold).map(node => node._text).filter(Boolean), ['나머지 풀이 펼쳐 보기', 'M', 'L1', 'L2']);
});

// Approved page 2026-12-24 class-days, sections 2 and 4-6: the ten days from 12/25 in order.
test('every basis day says why, two wordings turning every ten days', async () => {
  await env();
  const expected = ['monthYear.0', 'star.0', 'saju.0', 'elements.0', 'numbers.1', 'monthYear.1', 'star.1', 'saju.1', 'elements.1', 'numbers.0'];
  expected.forEach((key, i) => {
    const date = new Date(Date.UTC(2026, 11, 25 + i)).toISOString().slice(0, 10);
    const model = schoolResult({ person, when: date, words, chartPack });
    assert.ok(said(block(model, 'why')).includes(read(words)[`why.${key}`]), `${date} ${key}`);
  });
});

test('an element day draws the chart under its own title', async () => {
  await env();
  const model = schoolResult({ person, when: '2026-12-28', words, chartPack });
  assert.equal(block(model, 'basis').title, '나의 오행');
  assert.ok(html(block(model, 'basis')).includes('<svg'));
});

test('no birth date: no chart and no value-based face', async () => {
  await env();
  const model = schoolResult({ person: {}, when, words, chartPack });
  assert.deepEqual(model.blocks.map(row => row.k), ['answer']);
});

test('shared styles are scoped to the game and stop with reduced motion', () => {
  const css = schoolStyles('class');
  assert.ok(css.includes('[data-talk-play="class"]'));
  assert.ok(css.indexOf('animation:') > css.indexOf('prefers-reduced-motion:no-preference'));
});

// Approved page 2026-12-24 11:43 lowday-school: the low-day line takes the big answer's place.
test('a low opening or a caution day takes the low-day answer', async () => {
  await env();
  const big = (date, lowOpening, lowAnswer = 'low line') => {
    const model = schoolResult({ person, when: date, words, chartPack, own: { answer: 'good line', lowAnswer, lowOpening, upbeat: true } });
    return said(block(model, 'answer'));
  };
  const days = Array.from({ length: 28 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`);
  const caution = days.find(date => !big(date, false, undefined).includes('good line'));
  const calm = days.find(date => big(date, false, undefined).includes('good line'));
  assert.ok(caution && calm);
  assert.match(big(calm, false), /good line/);
  assert.match(big(calm, true), /low line/);
  assert.match(big(caution, false), /low line/);
  assert.match(big(caution, true), /low line/);
});
