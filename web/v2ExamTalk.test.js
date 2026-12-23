// Real event handlers on a small DOM stand-in. Layout, gestures and animation are not checked here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { FakeNode, walk } from './boardQueueHarness.js';
import { initI18n } from './i18nClient.js';
import { generateDaily } from '../engine/fortune.js';
import { _resetMemory, readAction, setScene } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { mountExamTalk } from './screens/v2-exam-talk.js';
import { examFace, examSet, faceOf, howKey, examKey } from './examTalk.js';
import { strictKeys } from '../tools/_strict-keys.mjs';

class Node extends FakeNode {
  constructor(tag) { super(tag); this.value = ''; }
  remove() {
    if (this.parentNode) this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1);
    this.parentNode = null;
  }
  appendChild(child) { child.remove?.(); return super.appendChild(child); }
  append(...children) { for (const child of children) this.appendChild(child); }
  matches(selector) { return selector.startsWith('.') ? this.className.split(' ').includes(selector.slice(1)) : this.tag === selector; }
  querySelector(selector) { return walk(this).slice(1).find(node => node.matches?.(selector)) || null; }
}

const disk = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const rawPack = disk('content/ko/_talk/exam-talk.json'), frame = disk('content/ko/_talk/frame-talk.json');
const pack = strictKeys(rawPack, Object.keys(rawPack), 'v2ExamTalk.pack');
const person = { birth: '1990-05-17', hour: 10 }, when = '2026-12-22';
const fortune = Object.fromEntries([['fragments', 'fortune'], ['actions', 'actions'], ['lucky', 'lucky'], ['chemistry', 'chemistry'], ['timeline', 'timeline']]
  .map(([key, name]) => [key, disk(`content/ko/${name}.json`)]));
const daily = generateDaily({ ...person, mode: 'general' }, when, fortune);
const self = stampOf(person, person.cal);
const set = `set.${examSet(when)}`, face = examFace(person.birth, when);
const saved = () => readAction('work', when, null, self).progress?.talk?.exam;
const act = (root, id) => walk(root).find(node => node.getAttribute('data-talk-action') === id);
const words = root => walk(root).filter(node => node.tag !== 'style').map(node => node._text).join('\n');
const blocks = root => walk(root).map(node => node.getAttribute('data-talk-block')).filter(Boolean);
const slider = root => walk(root).find(node => node.tag === 'input');
const input = node => (node._listeners?.input || []);

async function env(locale = 'ko') {
  installEnv();
  document.createElement = tag => new Node(tag);
  document.createElementNS = (_, tag) => new Node(tag);
  _resetMemory();
  await initI18n(locale);
}
const mount = () => mountExamTalk({ body: new Node('div'), person, when, daily, pack, frame });
const press = (root, ...ids) => { for (const id of ids) { const node = act(root, id); assert.ok(node, id); node.click(); } };
const slide = (root, value) => { const node = slider(root); assert.ok(node, 'slider'); node.value = String(value); press(root, 'ok'); };

test('Vietnamese screens and incomplete packs get no play and save nothing', async () => {
  await env('vi'); const body = new Node('div');
  assert.equal(mountExamTalk({ body, person, when, daily, pack, frame }), null);
  assert.equal(body.children.length, 0); assert.equal(saved(), undefined);
  await env(); assert.equal(mountExamTalk({ body, person, when, daily, pack: {}, frame }), null);
  assert.equal(mountExamTalk({ body, person, when, daily, pack, frame: null }), null);
});

test('the slider starts in the middle, names its value and saves the chosen number', async () => {
  await env(); const root = mount(); press(root, 'memo', 'today');
  const range = slider(root);
  assert.deepEqual([range.type, range.min, range.max, range.step, range.value], ['range', '1', '5', '1', '3']);
  assert.equal(range.getAttribute('aria-label'), pack[`${set}.question.size`]);
  assert.equal(range.getAttribute('aria-valuetext'), pack['size.3']);
  slide(root, 5);
  assert.equal(saved().answers.size, 5);
  assert.ok(words(root).includes(pack['size.5'])); assert.ok(words(root).includes(pack[`${set}.size.big.reply`]));
  assert.equal(slider(root), undefined);
});

test('the slider can be skipped and then no word about the worry is shown', async () => {
  await env(); const root = mount(); press(root, 'write', 'week', 'skip');
  assert.equal(saved().answers.size, null);
  assert.ok(words(root).includes(pack.skipReply));
  press(root, 'toolSkip', 'meaning');
  assert.deepEqual(blocks(root), ['answer', 'use', 'why', 'todo']);
});

test('the pencil carries the faces of the subject and the buttons sit below it', async () => {
  await env(); const root = mount(); press(root, 'solve', 'later'); slide(root, 2);
  const nodes = walk(root);
  for (let i = 0; i < 6; i += 1) assert.ok(words(root).includes(pack[`face.solve.${i}.name`]), String(i));
  assert.ok(nodes.indexOf(act(root, 'left')) > nodes.findIndex(node => node.className === 'talk-pencil__desk'));
});

test('left and right stop on different faces, then the result follows the answers', async () => {
  assert.notEqual(faceOf(examFace(person.birth, when, -1)), faceOf(examFace(person.birth, when, 1)));
  for (const [direction, sign] of [['left', -1], ['right', 1]]) {
    const face = examFace(person.birth, when, sign);
    await env(); const root = mount(); press(root, 'memo', 'today'); slide(root, 4);
    press(root, direction);
    assert.equal(saved().pick, face);
    assert.equal(mount().getAttribute('data-talk-view') !== null, true);
    assert.equal(saved().pick, face, 'a reload keeps the face');
    press(root, 'meaning');
    assert.equal(root.getAttribute('data-talk-view'), 'result');
    assert.deepEqual(blocks(root), ['answer', 'use', 'why', 'word', 'todo']);
    for (const key of [howKey('memo', face), 'answer.today', 'why.today', 'rest.today', 'word.big', 'todo.today', 'fixed']) assert.ok(words(root).includes(pack[examKey(key, when)]), key);
    for (const row of daily.timeline) assert.ok(words(root).includes(pack['slot.score'].replace('{score}', row.score)));
    assert.doesNotMatch(words(root), /\{\w+\}|v2\w+\./);
  }
});

test('reading again changes only the worry, never the face', async () => {
  await env(); const root = mount(); press(root, 'write', 'week'); slide(root, 1);
  press(root, 'toolSkip', 'meaning', 'again');
  assert.equal(root.getAttribute('data-talk-view'), 'again');
  assert.equal(act(root, 'left'), undefined);
  assert.ok(words(root).includes(pack['again.worry'])); assert.ok(words(root).includes(pack[`face.write.${faceOf(face)}.name`]));
  slide(root, 5);
  assert.deepEqual([saved().pick, saved().answers.size, saved().answers.kind, saved().answers.day], [face, 5, 'write', 'week']);
  assert.ok(words(root).includes(pack[examKey('word.big', when)]));
  // A later visit reopens the result with the same subject face.
  const later = mount();
  assert.equal(later.getAttribute('data-talk-view'), 'result');
  assert.ok(words(later).includes(pack[howKey('write', face)]));
});

test('seeing the result at once works without any answer', async () => {
  await env(); const root = mount(); press(root, 'seeNow');
  assert.equal(saved().pick, face);
  assert.deepEqual(blocks(root), ['answer', 'use', 'why', 'todo']);
  assert.ok(words(root).includes(pack[howKey('memo', face)]));
});

test('the talk record keeps the other work-day records', async () => {
  await env();
  setScene('work', when, { progress: { step: 2, talk: { present: { at: 1 } } } }, null, self);
  const root = mount(); press(root, 'memo');
  const { progress } = readAction('work', when, null, self);
  assert.equal(progress.step, 2); assert.deepEqual(progress.talk.present, { at: 1 });
  assert.equal(progress.talk.exam.answers.kind, 'memo');
});

test('the whole conversation stays above the result, also after a reload and a second worry', async () => {
  await env(); const byCls = (root, cls) => walk(root).filter(node => String(node.className).split(' ').includes(cls));
  const said = root => byCls(root, 'talk__me').map(node => node._text);
  const root = mount(); press(root, 'write', 'week'); slide(root, 1); press(root, 'toolSkip', 'meaning');
  const first = said(root);
  assert.deepEqual(first.slice(-2), [pack['size.1'], frame.meaning]);
  assert.ok(words(byCls(root, 'talk__log')[0]).includes(pack[`${set}.question.size`]));
  assert.equal(byCls(byCls(root, 'talk__log')[0], 'talk-pencil__desk').length, 1, 'the stopped pencil stays');
  assert.deepEqual(said(mount()), first);
  press(root, 'again'); slide(root, 5);
  const later = mount();
  assert.deepEqual(said(later), [...first, frame.again, pack['size.5']]);
  const [past] = byCls(later, 'talk__past');
  assert.ok(words(past).includes(pack[examKey('word.small', when)])); assert.equal(words(past).includes(pack[examKey('word.big', when)]), false);
});

test('continue after an early see-now asks the unasked questions and keeps the earlier answers', async () => {
  await env(); const root = mount(); press(root, 'write', 'seeNow', 'talkNow');
  assert.equal(root.getAttribute('data-talk-view'), 'chat');
  assert.ok(act(root, 'week'), 'the second question is asked');
  assert.equal(saved().answers.kind, 'write');
  assert.ok(act(mount(), 'week'), 'also after a reload');
  press(root, 'week'); slide(root, 4);
  assert.equal(saved().pick, face, 'the face of the day is unchanged');
  press(root, 'meaning');
  assert.deepEqual(saved().answers, { kind: 'write', day: 'week', size: 4 });
  assert.equal(act(root, 'talkNow'), undefined, 'nothing is left to ask');
});

test('a face saved in the last six days does not come back, whichever way the pencil is rolled', async t => {
  t.after(() => { delete globalThis.localStorage; });
  for (const [direction, sign] of [['left', -1], ['right', 1]]) {
    await env();
    const stored = new Map();
    globalThis.localStorage = { getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, String(value)),
      removeItem: key => stored.delete(key), key: i => [...stored.keys()][i] ?? null, get length() { return stored.size; } };
    const used = examFace(person.birth, when, sign);
    localStorage.setItem('lumi:examPicks', JSON.stringify({ '2026-12-15': 3, '2026-12-16': used }));
    const root = mount(); press(root, 'memo', 'today'); slide(root, 3); press(root, direction);
    assert.equal(saved().pick, examFace(person.birth, when, sign, [used]), direction);
    assert.notEqual(saved().pick, used, direction);
    // Only the last six days and today are kept.
    assert.deepEqual(JSON.parse(localStorage.getItem('lumi:examPicks')), { '2026-12-16': used, [when]: saved().pick });
  }
});

// Stage-5 mock: the pencil reaches the edge of the desk, rolls back, then settles left or right.
test('the pencil rolls out to the edge, comes back and settles on the side it was pushed to', async t => {
  t.after(() => { delete globalThis.requestAnimationFrame; });
  for (const [id, sign] of [['left', -1], ['right', 1]]) {
    await env(); const root = mount(); press(root, 'memo', 'today'); slide(root, 3);
    let next = null;
    globalThis.requestAnimationFrame = frame => { next = frame; };
    const desk = walk(root).find(node => node.className === 'talk-pencil__desk');
    desk.clientWidth = 300;
    const roller = walk(desk).find(node => node.className === 'talk-pencil__roller');
    press(root, id);
    const at = [];
    t.mock.timers.enable({ apis: ['setTimeout'] });
    for (let ms = 0; next && ms <= 3000; ms += 10) {
      const frame = next; next = null; frame(ms);
      at.push(sign * Number(/translateX\((-?[\d.]+)px\)/.exec(roller.style.transform)[1]));
    }
    t.mock.timers.reset();
    const peak = Math.max(...at), top = at.indexOf(peak), dip = Math.min(...at.slice(top));
    assert.equal(at.at(-1), 72, `${id}: rests two radii to that side`);
    assert.equal(Math.round(peak), 114, `${id}: reaches the edge first`);
    assert.equal(Math.round(dip), 67, `${id}: rolls back past the rest`);
    assert.ok(at.length >= 199 && at.length <= 202, `${id}: 1150 + 620 + 220 ms, got ${at.length} frames`);
  }
});

// The approved exam page (mock 2026-12-24 00:40 result-school).
const shared = disk('content/ko/_talk/school-result.json'), chartPack = disk('content/ko/_talk/today-talk.json');
const page = () => mountExamTalk({ body: new Node('div'), person, when, daily, pack, frame, shared, chartPack });
const markup = root => walk(root).map(node => node.innerHTML || '').join('');

test('the page has no time chart; the drawn case shows the study steps, the tag and the fold', async () => {
  await env(); const root = page(); press(root, 'memo', 'tomorrow'); slide(root, 3); press(root, 'left', 'meaning');
  assert.deepEqual(blocks(root), ['answer', 'basis', 'week', 'page', 'why', 'todo']);
  const seen = words(root);
  for (const row of daily.timeline) assert.ok(!seen.includes(rawPack['slot.score'].replace('{score}', row.score)));
  assert.ok(!seen.includes(rawPack['head.why']));
  for (const step of [1, 2, 3]) assert.ok(markup(root).includes(pack[`prep.${step}.text`]), String(step));
  for (const key of ['answer.near', 'todo.tomorrow', 'word.mid', 'rest.other']) assert.ok(seen.includes(pack[examKey(key, when)]), key);
  for (const key of ['prep.tag', 'fixed', 'head.use', 'head.word', 'head.todo']) assert.ok(seen.includes(pack[key]), key);
  assert.doesNotMatch(seen + markup(root), /\{\w+\}|undefined/);
});

test('days and subjects the mock does not draw get no study steps and no tag', async () => {
  for (const [kind, day] of [['memo', 'today'], ['solve', 'tomorrow']]) {
    await env(); const root = page(); press(root, kind, day); slide(root, 3); press(root, 'left', 'meaning');
    assert.deepEqual(blocks(root), ['answer', 'basis', 'week', 'why', 'todo']);
    assert.ok(!words(root).includes(rawPack['prep.tag']));
  }
});
