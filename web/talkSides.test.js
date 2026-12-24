// The tag of the slip or pencil face decides which side the result's chart sentences say first
// (approved mock 2026-12-24-p5-group-parts.html part 5). Every slip and face, both sides.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { strictKeys } from '../tools/_strict-keys.mjs';
import { FakeNode, walk } from './boardQueueHarness.js';
import { initI18n } from './i18nClient.js';
import { generateDaily } from '../engine/fortune.js';
import { _resetMemory } from './actionStore.js';
import { mountPresentTalk } from './screens/v2-present-talk.js';
import { mountExamTalk } from './screens/v2-exam-talk.js';
import { SLIPS, SLIP_TAGS, daySticks } from './presentTalk.js';
import { KINDS, FACES, FACE_TAGS, examFace, faceOf } from './examTalk.js';
import { chartSentence } from './todayTalk.js';
import { workDay } from './ui/workResultBlocks.js';
import { resultBasis } from './resultBasis.js';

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
const present = disk('content/ko/_talk/present-talk.json'), exam = disk('content/ko/_talk/exam-talk.json');
const frame = disk('content/ko/_talk/frame-talk.json');
const shared = disk('content/ko/_talk/school-result.json'), today = disk('content/ko/_talk/today-talk.json');
const person = { birth: '1990-05-17', hour: 10 };
const fortune = Object.fromEntries([['fragments', 'fortune'], ['actions', 'actions'], ['lucky', 'lucky'], ['chemistry', 'chemistry'], ['timeline', 'timeline']]
  .map(([key, name]) => [key, disk(`content/ko/${name}.json`)]));

async function env() {
  installEnv();
  document.createElement = tag => new Node(tag);
  document.createElementNS = (_, tag) => new Node(tag);
  _resetMemory();
  await initI18n('ko');
}
const act = (root, id) => walk(root).find(node => node.getAttribute('data-talk-action') === id);
const press = (root, ...ids) => { for (const id of ids) { const node = act(root, id); assert.ok(node, id); node.click(); } };
const words = root => walk(root).filter(node => node.tag !== 'style').map(node => node._text).join('\n');
const SIDE = { start: 'help', keep: 'help', less: 'care', check: 'care' };

const DATES = Array.from({ length: 800 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));
const DAY = new Map();
const facts = date => DAY.get(date) ?? DAY.set(date, workDay(person, date)).get(date);
const hasWeek = date => !!chartSentence('week', facts(date));
/** The two orders of the week sentence: the same two dates, the other one first. */
function weekLines(pack, date) {
  const { values } = chartSentence('week', facts(date));
  const fill = line => line.replace(/\{(\w+)\}/g, (_, key) => values[key]);
  return { help: fill(strictKeys(today, Object.keys(today), 'talkSides.today')['chart.week.say']), care: fill(strictKeys(pack, Object.keys(pack), 'talkSides.pack')['chart.week.say']) };
}
function assertSide(root, lines, side, message) {
  const seen = words(root);
  assert.ok(seen.includes(lines[side]), `${message}: ${side} first`);
  assert.ok(!seen.includes(lines[side === 'help' ? 'care' : 'help']), `${message}: not the other order`);
}

function presentResult(n, date) {
  const daily = generateDaily({ ...person, mode: 'general' }, date, fortune);
  const root = mountPresentTalk({ body: new Node('div'), person, when: date, daily, pack: present, frame });
  press(root, 'boss', 'ask', 'pm', 'yes', 'toolSkip', `slip-${n}`, 'meaning');
  return root;
}
function examResult(kind, date) {
  const daily = generateDaily({ ...person, mode: 'general' }, date, fortune);
  const root = mountExamTalk({ body: new Node('div'), person, when: date, daily, pack: exam, frame, shared, chartPack: today });
  press(root, kind, 'tomorrow');
  walk(root).find(node => node.tag === 'input').value = '3';
  press(root, 'ok', 'left', 'meaning');
  return root;
}

test('every slip and every face has the tag its pack shows', () => {
  assert.equal(Object.keys(SLIP_TAGS).length, SLIPS.length);
  for (const n of SLIPS) assert.equal(today[`todo.tag.${SLIP_TAGS[n]}`], present[`tag.slip.${n}`], `slip ${n}`);
  assert.equal(Object.keys(FACE_TAGS).length, KINDS.length * FACES.length);
  for (const kind of KINDS) for (const face of FACES) {
    assert.equal(today[`todo.tag.${FACE_TAGS[`${kind}.${face}`]}`], exam[`tag.face.${kind}.${face}`], `${kind} ${face}`);
  }
});

test('each slip: its tag picks which day of the week sentence comes first', async () => {
  const sides = new Set();
  for (const n of SLIPS) {
    const date = DATES.find(day => daySticks(person.birth, day).includes(n) && hasWeek(day));
    assert.ok(date, `slip ${n}`);
    await env();
    const side = SIDE[SLIP_TAGS[n]];
    sides.add(side);
    assertSide(presentResult(n, date), weekLines(present, date), side, `slip ${n}`);
  }
  assert.equal(sides.size, 2);
});

test('each pencil face: its tag picks which day of the week sentence comes first', async () => {
  const sides = new Set();
  for (const kind of KINDS) for (const face of FACES) {
    const date = DATES.find(day => faceOf(examFace(person.birth, day, -1)) === face && hasWeek(day));
    assert.ok(date, `${kind} ${face}`);
    await env();
    const side = SIDE[FACE_TAGS[`${kind}.${face}`]];
    sides.add(side);
    assertSide(examResult(kind, date), weekLines(shared, date), side, `${kind} ${face}`);
  }
  assert.equal(sides.size, 2);
});

// The day's basis sentence has two sides on an equal saju day and on the month and year day.
test('the basis sentence follows the same side', async () => {
  // The month and year sentence needs a smooth year: 1990 has none in 2027, 1994 does.
  for (const [id, key, birth] of [['saju', 'chart.saju.say', '1990-05-17'], ['monthYear', 'chart.span.say', '1994-05-17']]) {
    person.birth = birth;
    DAY.clear();
    for (const side of ['help', 'care']) {
      const suffix = side === 'care' ? '.care' : '';
      const onSide = n => SIDE[SLIP_TAGS[n]] === side;
      const slipDay = DATES.find(day => resultBasis(day, 'work') === id && chartSentence(id, facts(day))
        && daySticks(person.birth, day).some(onSide));
      assert.ok(slipDay, `present ${id} ${side}`);
      await env();
      const slipSeen = words(presentResult(daySticks(person.birth, slipDay).find(onSide), slipDay));
      assert.ok(present[`${key}${suffix}`] && slipSeen.includes(present[`${key}${suffix}`]), `present ${id} ${side}`);

      let at = null;
      for (const day of DATES) {
        if (resultBasis(day, 'school') !== id || !chartSentence(id, facts(day))) continue;
        const face = faceOf(examFace(person.birth, day, -1));
        const kind = KINDS.find(k => SIDE[FACE_TAGS[`${k}.${face}`]] === side);
        if (kind) { at = { kind, day }; break; }
      }
      assert.ok(at, `exam ${id} ${side}`);
      await env();
      assert.ok(words(examResult(at.kind, at.day)).includes(today[`${key}${suffix}`]), `exam ${id} ${side}`);
    }
  }
});
