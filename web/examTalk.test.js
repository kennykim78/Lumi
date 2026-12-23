import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateDaily } from '../engine/fortune.js';
import { inspect, loadBaseline } from '../tools/copy-plain.mjs';
import { restoreTalkState } from './talkFrame.js';
import { KINDS, DAYS, SIZES, FACES, PICKS, faceOf, howKey, examPackReady, examSet, examModel, examFace } from './examTalk.js';

const disk = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const pack = disk('content/ko/_talk/exam-talk.json');
const daily = (overall, scores) => ({ scores: { overall }, timeline: scores.map((score, i) => ({ slot: ['morning', 'afternoon', 'evening', 'night'][i], score })) });

test('the pack has every sentence the rules can ask for', () => {
  assert.equal(examPackReady(pack), true);
  assert.equal(examPackReady({ ...pack, 'best.low': '' }), false); assert.equal(examPackReady(null), false);
  for (const day of [undefined, ...DAYS]) for (const size of [undefined, null, ...SIZES]) {
    for (const value of [daily(80, [90, 40, 50, 60]), daily(30, [20, 30, 25, 10]), null]) {
      const model = examModel({ day, size }, value);
      const keys = [model.opening, model.answer, model.why, model.best, model.rest, model.word, model.todo,
        ...model.bars.map(row => `slot.${row.slot}`)];
      for (const key of keys.filter(Boolean)) assert.equal(typeof pack[key], 'string', key);
    }
  }
});

test('every new sentence is classified and passes the plain copy rules', () => {
  const { files, lexicon } = loadBaseline();
  const kinds = files['content/ko/_talk/exam-talk.json'];
  for (const [key, sentence] of Object.entries(pack)) {
    const kind = kinds[`/${key}`];
    assert.ok(kind === 'sentence' || kind === 'label', `${key} is not classified`);
    assert.deepEqual(inspect(sentence, kind, lexicon), [], key);
  }
});

test('good-time and good-day lines follow the calculated numbers', () => {
  for (const [scores, best] of [[[90, 40, 50, 60], 'best.am'], [[40, 90, 50, 60], 'best.pm'], [[40, 50, 90, 60], 'best.eve'], [[40, 50, 60, 90], 'best.night'], [[10, 20, 30, 15], 'best.low']]) {
    const model = examModel({}, daily(70, scores));
    assert.equal(model.best, best);
    assert.equal(model.bars.find(row => row.best).score, Math.max(...scores));
  }
  assert.equal(examModel({ day: 'week' }, daily(90, [1, 2, 3, 4])).answer, 'answer.far');
  assert.equal(examModel({ day: 'week' }, daily(20, [1, 2, 3, 4])).answer, 'answer.care');
  assert.equal(examModel({ day: 'week' }, null).answer, 'answer.care');
  assert.equal(examModel({ day: 'today' }, daily(20, [1, 2, 3, 4])).answer, 'answer.today');
});

test('the day of the exam decides the to-do and the rest line', () => {
  assert.deepEqual(DAYS.map(day => examModel({ day }, null).todo), ['todo.today', 'todo.tomorrow', 'todo.later', 'todo.later']);
  assert.deepEqual(DAYS.map(day => examModel({ day }, null).rest), ['rest.today', 'rest.other', 'rest.other', 'rest.other']);
  assert.deepEqual(SIZES.map(size => examModel({ size }, null).word), ['word.small', 'word.small', 'word.mid', 'word.big', 'word.big']);
});

test('answers never change the numbers of the real daily result', () => {
  const fortune = Object.fromEntries([['fragments', 'fortune'], ['actions', 'actions'], ['lucky', 'lucky'], ['chemistry', 'chemistry'], ['timeline', 'timeline']]
    .map(([key, name]) => [key, disk(`content/ko/${name}.json`)]));
  const value = generateDaily({ birth: '1990-05-17', hour: 10, mode: 'general' }, '2026-12-22', fortune);
  const bars = JSON.stringify(examModel({}, value).bars);
  for (const day of DAYS) for (const size of SIZES) assert.equal(JSON.stringify(examModel({ day, size }, value).bars), bars);
});

test('question set and pencil face are stable for a day and the face varies across days', () => {
  assert.notEqual(examSet('2026-12-22'), examSet('2026-12-23'));
  const date = i => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10);
  const picks = Array.from({ length: 40 }, (_, i) => examFace('1990-05-17', date(i)));
  for (let i = 0; i < picks.length; i += 1) {
    assert.ok(PICKS.includes(picks[i])); assert.equal(examFace('1990-05-17', date(i)), picks[i]);
    if (i) assert.equal(picks[i], (picks[i - 1] + 1) % PICKS.length, date(i));
  }
  assert.equal(new Set(picks.slice(0, 6).map(faceOf)).size, FACES.length);
});

test('left and right differ and no face repeats within seven days, whatever is chosen', () => {
  const date = i => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10);
  for (const birth of ['1990-05-17', '2008-01-02']) for (const choose of [() => -1, () => 1, i => i % 2 ? 1 : -1, i => i % 3 ? -1 : 1]) {
    const got = [];
    for (let i = 0; i < 60; i += 1) {
      const recent = got.slice(-6), left = examFace(birth, date(i), -1, recent), right = examFace(birth, date(i), 1, recent);
      assert.notEqual(faceOf(left), faceOf(right), date(i));
      const pick = choose(i) < 0 ? left : right;
      assert.ok(PICKS.includes(pick) && !recent.includes(pick), date(i));
      got.push(pick);
    }
  }
});

test('every pick has its own way, and a face saved before keeps its sentence', () => {
  for (const kind of KINDS) {
    assert.equal(new Set(PICKS.map(pick => pack[howKey(kind, pick)])).size, 12, kind);
    for (const face of FACES) assert.equal(howKey(kind, face), `face.${kind}.${face}.how`);
  }
  const play = { steps: [], tool: { values: PICKS } };
  for (const pick of [0, 5, 6, 11]) assert.equal(restoreTalkState({ pick, view: 'result' }, play).pick, pick);
});

test('a saved slider value survives only inside its range', () => {
  const play = { steps: [{ id: 'size', kind: 'slider', min: 1, max: 5, skip: true }], tool: { values: FACES } };
  for (const size of [1, 3, 5, null]) assert.equal(restoreTalkState({ answers: { size } }, play).answers.size, size);
  for (const size of [0, 6, 2.5, '3', undefined]) assert.equal('size' in restoreTalkState({ answers: { size } }, play).answers, false);
  // Face 0 is a real pick, not an empty one.
  assert.equal(restoreTalkState({ pick: 0, view: 'result' }, play).view, 'result');
});
