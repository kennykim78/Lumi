// Real event handlers on a small DOM stand-in. Layout and animation are not checked here.
import { strictKeys } from '../tools/_strict-keys.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { FakeNode, walk } from './boardQueueHarness.js';
import { initI18n } from './i18nClient.js';
import { _resetMemory, readAction } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { mountProjectTalk } from './screens/v2-project-talk.js';
import { LANES, trace, boxKeys, projectPackReady } from './projectTalk.js';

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
const raw = disk('content/ko/_talk/project-talk.json');
// A renamed key has to throw here instead of reading as undefined (silent-read S6).
const pack = strictKeys(raw, Object.keys(raw), 'v2ProjectTalk: project-talk.ko'), frame = disk('content/ko/_talk/frame-talk.json');
const person = { birth: '1990-05-17', hour: 10 }, when = '2026-12-23';
const saved = () => readAction('work', when, null, stampOf(person, person.cal)).progress?.talk?.project;
const act = (root, id) => walk(root).find(node => node.getAttribute('data-talk-action') === id);
const words = root => walk(root).filter(node => node.tag !== 'style').map(node => node._text).join('\n');
const press = (root, ...ids) => { for (const id of ids) { const node = act(root, id); assert.ok(node, id); node.click(); } };
const settle = async (ms, t) => { for (let done = 0; done < ms; done += 20) { t.mock.timers.tick(20); await Promise.resolve(); await Promise.resolve(); } };
const hit = root => walk(root).filter(node => node.getAttribute('data-hit') === '').map(words);

async function env(locale = 'ko') {
  installEnv();
  document.createElement = tag => new Node(tag);
  document.createElementNS = (_, tag) => new Node(tag);
  globalThis.requestAnimationFrame = undefined;
  _resetMemory();
  await initI18n(locale);
}
const mount = () => mountProjectTalk({ body: new Node('div'), person, when, pack, frame });

test('the pack is complete and a missing box is noticed', () => {
  assert.equal(projectPackReady(pack), true);
  assert.equal(projectPackReady({ ...pack, [boxKeys('late')[3]]: '' }), false);
});

test('the four starts reach four different jobs', () => {
  assert.deepEqual(LANES.map(n => trace(n).end), [3, 2, 0, 1]);
});

test('every screen language gets the play', async () => {
  for (const lang of ['en', 'ja', 'ru', 'zh-Hans', 'vi']) {
    await env(lang);
    assert.notEqual(mount(), null, lang);
  }
});

test('with the school words and the chart pack the ladder leads to the result', async t => {
  await env();
  const shared = disk('content/ko/_talk/school-result.json'), chartPack = disk('content/ko/_talk/today-talk.json');
  const root = mountProjectTalk({ body: new Node('div'), person, when, pack, frame, shared, chartPack });
  press(root, 'late', 'time', 'ok');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  press(root, 'lane-0');
  await settle(2600, t);
  press(root, 'meaning');
  const art = walk(root).find(node => node.getAttribute('aria-label') === '사다리에서 1번을 골랐어요.');
  assert.ok(art);
  assert.equal(walk(art).some(node => node.getAttribute('data-walked') === ''), false, 'the top picture has no way');
  const page = walk(root).find(node => node.getAttribute('data-talk-block') === 'page');
  assert.deepEqual(hit(page), [pack['box.late.3']]);
  assert.ok(walk(page).some(node => node.getAttribute('data-walked') === ''));
  assert.ok(words(page).includes('「파일 모으기」에 닿았어요.'));
});

test('seeing the result before any answer still answers, without the "you said" card', async () => {
  await env();
  const shared = disk('content/ko/_talk/school-result.json'), chartPack = disk('content/ko/_talk/today-talk.json');
  const root = mountProjectTalk({ body: new Node('div'), person, when, pack, frame, shared, chartPack });
  press(root, 'seeNow');
  const answer = walk(root).find(node => node.getAttribute('data-talk-block') === 'answer');
  const lines = Object.keys(raw).filter(key => key === 'result.answer.share' || key.startsWith('result.answer.share.low.')).map(key => raw[key]);
  assert.ok(lines.some(line => words(answer).includes(line)), 'answer');
  assert.ok(!words(root).includes(raw['result.worry.share']));
});

test('two questions, a start number, then the ladder stays; without the result words it ends there', async t => {
  await env(); const root = mount();
  press(root, 'late', 'time');
  assert.equal(saved().answers.hard, undefined, 'a word in the blank is not an answer before OK');
  press(root, 'ok');
  assert.ok(words(root).includes('시간 맞추기가 가장 어려워요.'));
  assert.ok(words(root).includes(pack['tool.question']));
  assert.ok(words(root).includes(pack['tool.cover']));
  t.mock.timers.enable({ apis: ['setTimeout'] });
  press(root, 'lane-0');
  assert.equal(act(root, 'toolSkip'), undefined);
  assert.ok(words(root).includes('1번에서 내려가고 있어요.'));
  assert.equal(saved().pick, null);
  await settle(2600, t);
  assert.equal(saved().pick, 0);
  for (const node of [root, mount()]) {
    assert.deepEqual(hit(node), [pack['box.late.3']]);
    assert.equal(walk(node).filter(n => n.className?.split(' ').includes('art-rock')).length, 0, 'the reached job stands still');
    assert.ok(words(node).includes('「파일 모으기」에 닿았어요.'));
    assert.ok(!words(node).includes(pack['tool.cover']));
    assert.equal(act(node, 'meaning'), undefined);
  }
});

test('"choose for me" takes the second number with no walk', async () => {
  await env(); const root = mount();
  press(root, 'before', 'speak', 'ok', 'toolSkip');
  await Promise.resolve();
  assert.equal(saved().pick, 1);
  assert.ok(words(root).includes('「일정 적기」에 닿았어요.'));
});

for (const stage of ['before', 'late']) {
  test(`stage "${stage}", then see now: an answer, that stage's ladder and to-do, no "you said" card`, async () => {
    await env();
    const shared = disk('content/ko/_talk/school-result.json'), chartPack = disk('content/ko/_talk/today-talk.json');
    const root = mountProjectTalk({ body: new Node('div'), person, when, pack, frame, shared, chartPack });
    press(root, stage, 'seeNow');
    const block = name => walk(root).find(node => node.getAttribute('data-talk-block') === name);
    // approved-mocks/2026-12-23-2203_mock-stage6.html, the answer sentence of this stage; low days keep theirs
    const mock = { before: '오늘은 내가 할 일 하나를 먼저 말하기 좋은 날이에요.', late: '오늘은 새로운 일보다 확인하는 일을 맡기 좋은 날이에요.' };
    const lows = Object.keys(raw).filter(key => /^result\.answer\.share\.low\.\d$/.test(key)).map(key => raw[key]);
    assert.ok([mock[stage], ...lows].some(line => words(block('answer')).includes(line)), 'the sentence of this stage');
    const ends = [0, 1, 2, 3];
    assert.ok(ends.some(end => words(block('page')).includes(raw[`result.page.${stage}.${end}`])), 'ladder of the stage');
    assert.ok(ends.some(end => words(root).includes(raw[`result.todo.${stage}.${end}`])), 'to-do of the stage');
    assert.ok(!words(root).includes(raw['result.worry.share']));
    assert.ok(!words(root).includes(raw['result.worryTitle']));
  });
}
