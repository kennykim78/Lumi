import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateDaily } from '../engine/fortune.js';
import { toBand } from '../engine/score.js';
import { inspect, loadBaseline } from '../tools/copy-plain.mjs';
import { orderBlocks, restoreTalkState, framePackReady, talkOffered } from './talkFrame.js';
import { WHO, WORRIES, WHEN, READY, SLIPS, presentPackReady, presentSet, presentModel, autoSlip, daySticks } from './presentTalk.js';

const disk = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const pack = disk('content/ko/_talk/present-talk.json'), frame = disk('content/ko/_talk/frame-talk.json');
const daily = (overall, scores) => ({ scores: { overall }, timeline: scores.map((score, i) => ({ slot: ['morning', 'afternoon', 'evening', 'night'][i], score })) });

test('plays are offered in Korean only', () => {
  assert.equal(talkOffered('ko'), true);
  for (const lang of ['vi', 'en', '']) assert.equal(talkOffered(lang), false);
});

test('the pack has every sentence the rules can ask for', () => {
  assert.equal(presentPackReady(pack), true); assert.equal(framePackReady(frame), true);
  assert.equal(presentPackReady({ ...pack, 'best.low': '' }), false); assert.equal(framePackReady(null), false);
  for (const when of [undefined, ...WHEN]) for (const worry of [undefined, ...WORRIES]) for (const who of [undefined, ...WHO]) {
    for (const ready of [undefined, null, ...READY]) for (const value of [daily(80, [40, 50, 90, 60]), daily(30, [20, 30, 25, 10]), null]) {
      const model = presentModel({ when, worry, who, ready }, value);
      const keys = [model.opening, model.answer, model.why, model.best, model.reason, model.rest, model.todo, ...(model.word || []),
        ...SLIPS.map(n => `slip.${n}.${model.use}`), ...model.bars.map(row => `slot.${row.slot}`)];
      for (const key of keys.filter(Boolean)) assert.equal(typeof pack[key], 'string', key);
    }
  }
});

test('every new sentence is classified and passes the plain copy rules', () => {
  const { files, lexicon } = loadBaseline();
  for (const [name, value] of [['present-talk', pack], ['frame-talk', frame]]) {
    const kinds = files[`content/ko/_talk/${name}.json`];
    for (const [key, sentence] of Object.entries(value)) {
      const kind = kinds[`/${key}`];
      assert.ok(kind === 'sentence' || kind === 'label', `${name} ${key} is not classified`);
      assert.deepEqual(inspect(sentence, kind, lexicon), [], `${name} ${key}`);
    }
  }
});

test('good-time lines follow the calculated numbers', () => {
  for (const [scores, best] of [[[90, 40, 50, 60], 'best.am'], [[40, 90, 50, 60], 'best.pm'], [[40, 50, 90, 60], 'best.eve'], [[40, 50, 60, 90], 'best.night'], [[10, 20, 30, 15], 'best.low']]) {
    const model = presentModel({}, daily(70, scores));
    assert.equal(model.best, best);
    assert.equal(model.bars.filter(row => row.best).length, 1);
    assert.equal(model.bars.find(row => row.best).score, Math.max(...scores));
  }
  assert.equal(presentModel({ when: 'am' }, daily(20, [50, 50, 50, 50])).answer, 'answer.care');
  assert.equal(presentModel({ when: 'am' }, daily(90, [50, 50, 50, 50])).answer, 'answer.am');
  for (const overall of [20, 55, 90]) assert.equal(presentModel({}, daily(overall, [1, 2, 3, 4])).opening, `opening.${toBand(overall)}`);
  const none = presentModel({}, null);
  assert.deepEqual([none.opening, none.best, none.bars.length], [null, null, 0]);
});

test('answers never change the numbers of the real daily result', () => {
  const fortune = Object.fromEntries([['fragments', 'fortune'], ['actions', 'actions'], ['lucky', 'lucky'], ['chemistry', 'chemistry'], ['timeline', 'timeline']]
    .map(([key, name]) => [key, disk(`content/ko/${name}.json`)]));
  const value = generateDaily({ birth: '1990-05-17', hour: 10, mode: 'general' }, '2026-12-22', fortune);
  assert.equal(value.timeline.length, 4);
  const bars = JSON.stringify(presentModel({}, value).bars);
  for (const when of WHEN) for (const ready of READY) assert.equal(JSON.stringify(presentModel({ when, ready }, value).bars), bars);
});

test('question set and seeded slip are stable for a day', () => {
  assert.notEqual(presentSet('2026-12-22'), presentSet('2026-12-23'));
  assert.equal(presentSet('2026-12-22'), presentSet('2026-12-22'));
  for (let day = 1; day < 29; day += 1) {
    const when = `2026-12-${String(day).padStart(2, '0')}`, n = autoSlip('1990-05-17', when);
    assert.ok(SLIPS.includes(n)); assert.equal(autoSlip('1990-05-17', when), n);
    const sticks = daySticks('1990-05-17', when);
    assert.equal(new Set(sticks).size, 3); assert.ok(sticks.every(stick => SLIPS.includes(stick)));
    assert.deepEqual(daySticks('1990-05-17', when), sticks);
  }
});

test('sticks walk through all slips, three a day, with no repeat on the next day', () => {
  assert.equal(SLIPS.length, 21);
  const date = i => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10);
  const orders = new Set();
  for (const birth of ['1990-05-17', '1975-01-02', '2001-11-30']) {
    const days = Array.from({ length: 60 }, (_, i) => daySticks(birth, date(i)));
    orders.add(JSON.stringify(days.slice(0, 7)));
    for (let i = 0; i < days.length; i += 1) {
      if (i) assert.ok(days[i].every(n => !days[i - 1].includes(n)), `${birth} ${date(i)}`);
      assert.ok(days[i].includes(autoSlip(birth, date(i))));
      if (i + 7 < days.length) assert.deepEqual(days[i + 7], days[i]);
    }
    // Any seven days in one turn of the order show every slip once.
    const turns = [0, 1, 2, 3, 4, 5, 6].filter(from => new Set(days.slice(from, from + 7).flat()).size === 21);
    assert.ok(turns.length > 0, birth);
  }
  assert.equal(orders.size, 3);
});

test('a slip number saved before the slips grew keeps its sentence', () => {
  assert.equal(pack['slip.1.text'], '첫 문장에 결론을 말해 보세요');
  const play = { steps: [], tool: { values: SLIPS } };
  for (const pick of [1, 7, 21]) assert.equal(restoreTalkState({ pick, view: 'result' }, play).pick, pick);
});

test('tone changes the order, never the set of blocks', () => {
  const blocks = ['answer', 'why', 'word', 'use', 'todo'].map(k => ({ k }));
  const order = tone => orderBlocks(blocks, tone).map(block => block.k);
  assert.deepEqual(order('gentle'), ['answer', 'why', 'word', 'use', 'todo', 'last']);
  assert.deepEqual(order('honest'), ['answer', 'why', 'todo', 'word', 'use', 'last']);
  assert.deepEqual(order('short'), ['answer', 'todo', 'last', 'why', 'word', 'use']);
});

test('a damaged saved record falls back to a safe place', () => {
  const play = { steps: [{ id: 'who', kind: 'choice', options: [{ value: 'boss' }] }, { id: 'size', kind: 'slider', min: 1, max: 5 },
    { id: 'ready', kind: 'choice', skip: true, options: [{ value: 'yes' }] }], tool: { values: SLIPS } };
  assert.deepEqual(restoreTalkState(null, play), { at: 0, answers: {}, pick: null, view: 'chat', will: false });
  assert.deepEqual(restoreTalkState({ at: 99, answers: { who: null, size: 9, ready: null, x: 1 }, pick: 22, view: 'result', will: 1 }, play),
    { at: 3, answers: { ready: null }, pick: null, view: 'chat', will: false });
  assert.deepEqual(restoreTalkState({ at: 2, answers: { who: 'boss', size: 3 }, pick: 2, view: 'result', will: true }, play),
    { at: 2, answers: { who: 'boss', size: 3 }, pick: 2, view: 'result', will: true });
});
