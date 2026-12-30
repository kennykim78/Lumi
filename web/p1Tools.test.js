// The five P1 today tools: the daily turn, the talk with each tool, and what stays as it was.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { P1_CYCLE, bookSays, officerOf, p1ToolFor } from './p1Tools.js';
import { flag, _resetFlags, _setFlagsForTest } from './flags.js';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { initI18n } from './i18nClient.js';
import { _resetV2Cache } from './v2Pack.js';
import { renderV2TodaySteps } from './screens/v2-today-steps.js';
import { readAction, setScene, _resetMemory } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { shiftDate } from './datePaging.js';
import { dayElement } from '../engine/element.js';

const pack = JSON.parse(readFileSync(new URL('../content/ko/_talk/p1-tools.json', import.meta.url), 'utf8'));
const person = { birth: '1990-05-17', hour: 10 };
const TOOLS = ['pendulum', 'crystal', 'coin', 'scratch', 'wheel'];

test('one tool a day, never the same two days running, whatever the fortune is', () => {
  const favors = [null, { value: 0 }, { value: 1 }, { value: -1 }, { value: 2 }, { value: -3 }, { value: 4 }];
  for (let i = 0; i < 60; i += 1) {
    const [a, b] = [shiftDate('2027-01-01', i), shiftDate('2027-01-01', i + 1)];
    for (const one of favors) {
      const first = p1ToolFor(a, one);
      assert.ok(P1_CYCLE.includes(first));
      if (!one) assert.notEqual(first, 'dice');
      if (!one?.value) assert.notEqual(first, 'pendulum');
      else assert.equal(first, p1ToolFor(a, { value: Math.sign(one.value) }), 'any good or care day answers like the plain one');
      for (const two of favors) assert.notEqual(first, p1ToolFor(b, two), `${a} ${one?.value} ${two?.value}`);
    }
  }
});

async function env(flags = {}) {
  installEnv();
  // The mini DOM of the walk tool has no class list and no insertBefore.
  const proto = Object.getPrototypeOf(document.createElement('div'));
  Object.defineProperty(proto, 'classList', { configurable: true, get() {
    const node = this;
    const set = () => new Set(node.className.split(' ').filter(Boolean));
    const keep = names => { node.className = [...names].join(' '); };
    return {
      add: name => keep(set().add(name)),
      remove: name => { const names = set(); names.delete(name); keep(names); },
      toggle: (name, on) => { const names = set(); if (on) names.add(name); else names.delete(name); keep(names); },
    };
  } });
  proto.insertBefore = function insertBefore(node, before) {
    this.children.splice(this.children.indexOf(before), 0, node); node.parentNode = this; return node;
  };
  proto.removeAttribute = function removeAttribute(name) { delete this.attrs[name]; };
  const map = new Map();
  globalThis.localStorage = { get length() { return map.size; }, key: i => [...map.keys()][i] ?? null, getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k) };
  _resetMemory(); _resetV2Cache(); _resetFlags(); _setFlagsForTest({ v2TodayTalk: true, v2P1Tools: true, v2Yut: false, ...flags });
  await initI18n('ko');
}
const flush = () => new Promise(resolve => setImmediate(resolve));
const settle = async () => { for (let i = 0; i < 6; i += 1) await flush(); };
const has = (node, cls) => node.className?.split(' ').includes(cls);
const talk = root => root.find(node => has(node, 'v2-talk'));
const all = (root, cls) => talk(root).all(node => has(node, cls));
const button = (root, text) => talk(root).find(node => node.tag === 'button' && node.textContent === text);
async function mount(who, when) {
  const root = renderV2TodaySteps(who, when);
  for (let i = 0; i < 200 && !talk(root); i += 1) await flush();
  await settle();
  return root;
}
const stampFor = who => stampOf(who, who.cal);
async function open(who, when) {
  setScene('today', when, { talk: { step: 'tool' } }, null, stampFor(who));
  return mount(who, when);
}
const toolOf = root => TOOLS.find(id => talk(root).textContent.includes(pack[id].say));

// The first day each tool comes up for this birth date.
const days = {};
test('with the flag on the talk brings the five tools and the die in turn', async () => {
  await env();
  let before = null;
  for (let i = 0; i < 36 && Object.keys(days).length < TOOLS.length; i += 1) {
    const when = shiftDate('2027-01-04', i);
    const root = await open(person, when);
    const id = toolOf(root) || 'dice';
    assert.notEqual(id, before, when);
    before = id;
    if (id !== 'dice') days[id] ??= when;
  }
  assert.deepEqual(Object.keys(days).sort(), [...TOOLS].sort());
});

// Presses the tool's own button until it has answered; the waits run on a mocked clock.
async function use(ctx, root) {
  const act = all(root, 'v2-step__act')[0];
  ctx.mock.timers.enable({ apis: ['setTimeout'] });
  for (let round = 0; round < 3 && !act.hidden; round += 1) {
    act.click();
    for (let i = 0; i < 4; i += 1) { ctx.mock.timers.tick(3100); await settle(); }
  }
  ctx.mock.timers.reset();
  assert.equal(act.hidden, true, 'the tool finished');
}
const tiles = root => all(root, 'v2-talk__topics').at(-1).children;

const PICKS = {
  async pendulum(root) { tiles(root)[0].click(); all(root, 'v2-talk__reply')[0].children[1].click(); },
  async crystal(root) { tiles(root)[1].click(); all(root, 'v2-talk__row')[0].children[0].click(); },
  async coin(root) { tiles(root)[2].click(); },
  async scratch(root) { tiles(root)[1].click(); },
  async wheel(root) {
    const nine = tiles(root);
    assert.equal(nine.length, 9);
    for (const tile of [nine[0], nine[1], nine[2], nine[3]]) tile.click();
    assert.match(talk(root).textContent, new RegExp(pack.wheel.full));
    button(root, pack.wheel.confirm).click();
  },
};

for (const id of TOOLS) {
  test(`${id}: questions, tool, answer, saved, and the same answer after coming back`, async ctx => {
    await env();
    const when = days[id];
    const stamp = stampFor(person);
    let root = await open(person, when);
    await PICKS[id](root);
    assert.equal(readAction('today', when, null, stamp).tool, null, 'nothing is saved before the answer is seen');
    await use(ctx, root);
    button(root, pack.see).click();
    const card = all(root, 'v2-talk__result')[0];
    assert.ok(card);
    const shown = talk(root).all(node => node.tag !== 'style').map(node => node._text).join('\n');
    assert.doesNotMatch(shown, /[{}]|undefined|NaN/);
    const saved = readAction('today', when, null, stamp).tool;
    assert.equal(saved.id, id);
    assert.equal(saved.opened, true);
    const said = card.textContent;

    root = await mount(person, when);
    assert.match(talk(root).textContent, new RegExp(pack.again));
    assert.equal(all(root, 'v2-talk__result')[0].textContent, said);
    assert.equal(all(root, 'v2-step__act').length, 0, 'the tool is not played twice');

    button(root, '카드를 고르러 갈게요.').click();
    await settle();
    assert.equal(talk(root).getAttribute('data-talk-step'), 'shuffle');
    assert.equal(all(root, 'v2-talk__result')[0].textContent, said, 'the answer stays in the talk history');
  });
}

test('under the answer another tool can be chosen, and it is the one kept', async (ctx) => {
  await env();
  const when = days.crystal;
  let root = await open(person, when);
  all(root, 'v2-talk__topics')[0].children[0].click();
  all(root, 'v2-talk__row')[0].children[0].click();
  await use(ctx, root);
  all(root, 'v2-talk__tool-see')[0].click();
  button(root, pack.other).click();
  assert.ok(!button(root, pack.crystal.name));
  button(root, pack.coin.name).click();
  assert.equal(all(root, 'v2-talk__result').length, 0);
  all(root, 'v2-talk__topics')[0].children[0].click();
  await use(ctx, root);
  all(root, 'v2-talk__tool-see')[0].click();
  assert.equal(readAction('today', when, null, stampFor(person)).tool.id, 'coin');
  root = await mount(person, when);
  assert.ok(talk(root).textContent.includes(pack.coin.say));
  assert.equal(all(root, 'v2-talk__result').length, 1);

  // On the result screen the tool line is the new tool's answer, not the day's first tool.
  const answer = all(root, 'v2-talk__result')[0].textContent;
  all(root, 'v2-talk__skip')[0].click();
  await settle();
  const toolLine = talk(root).find(node => node.getAttribute?.('data-block') === 'tool');
  assert.ok(toolLine, 'the result keeps its tool line');
  assert.ok(answer.includes(toolLine.textContent));
});

test('the result screen says the crystal ball word in its sentence', async ctx => {
  await env();
  const root = await open(person, days.crystal);
  await PICKS.crystal(root);
  const word = all(root, 'p1-word')[0].textContent;
  await use(ctx, root);
  button(root, pack.see).click();
  all(root, 'v2-talk__skip')[0].click();
  await settle();
  const toolLine = talk(root).find(node => node.getAttribute?.('data-block') === 'tool');
  assert.ok(toolLine.textContent.startsWith(`「${word}」`));
  assert.ok(toolLine.textContent.endsWith(' 낱말이 보여요.'));
});

test('leaving past the tool saves nothing', async () => {
  await env();
  const when = days.coin;
  const root = await open(person, when);
  tiles(root)[0].click();
  button(root, '이건 넘어갈게요.').click();
  await settle();
  assert.equal(talk(root).getAttribute('data-talk-step'), 'shuffle');
  assert.equal(readAction('today', when, null, stampFor(person)).tool, null);
});

test('a tool opened without stored answers is asked again, not shown', async () => {
  await env();
  const when = days.pendulum;
  setScene('today', when, { tool: { id: 'pendulum', opened: true } }, null, stampFor(person));
  const root = await open(person, when);
  assert.equal(all(root, 'v2-talk__result').length, 0);
  assert.match(talk(root).textContent, new RegExp(pack.pendulum.ask.replace('?', '\\?')));
});

test('season and yut days keep their own tool', async () => {
  await env({ v2Yut: true });
  const root = await open(person, '2027-01-02');
  assert.match(talk(root).textContent, /토요일마다 윷을 던질 수 있어요\./);
  assert.equal(toolOf(root), undefined);
});

test('without a birth date the die only', async () => {
  await env({ ageOneTap: true });
  for (let i = 0; i < 6; i += 1) {
    const root = await open({ birth: null }, shiftDate('2027-03-01', i));
    assert.equal(toolOf(root), undefined);
  }
});

const [ESTABLISH, EVEN, DANGER, SUCCESS] = [0, 3, 7, 8];

test('almanac: the officer of a day, the whole term day in the new month', () => {
  assert.equal(officerOf('2026-12-24'), SUCCESS);
  assert.equal(officerOf('2026-12-07'), EVEN);
  assert.equal(officerOf('2027-01-05'), DANGER);
  assert.equal(officerOf('2027-02-03'), ESTABLISH);
  assert.equal(officerOf('2027-02-04'), ESTABLISH);
});

test('almanac: the book says good, avoid, nothing, or both', () => {
  const said = when => Object.fromEntries(pack.almanac.things.map(thing => [thing.id, bookSays(pack.almanac.book[thing.id], when)]));
  assert.deepEqual(said('2026-12-24'), { move: 'good', letter: 'good', purse: 'good', shoes: 'good' });
  assert.deepEqual(said('2026-12-07'), { move: 'avoid', letter: 'avoid', purse: 'avoid', shoes: 'avoid' });
  assert.deepEqual(said('2027-01-05'), { move: 'silent', letter: 'good', purse: 'good', shoes: 'good' });
  assert.deepEqual(said('2027-02-03'), { move: 'avoid', letter: 'both', purse: 'avoid', shoes: 'good' });
  const receive = Array.from({ length: 30 }, (_, i) => shiftDate('2026-12-08', i)).find(when => officerOf(when) === 9);
  assert.equal(said(receive).purse, 'both');
});

test('almanac: the turn and the change list are unchanged with the flag off', () => {
  const favors = [null, { value: 0 }, { value: 1 }, { value: -1 }];
  for (let i = 0; i < 60; i += 1) {
    const when = shiftDate('2027-01-01', i);
    for (const favor of favors) {
      assert.equal(p1ToolFor(when, favor, false), p1ToolFor(when, favor));
      assert.notEqual(p1ToolFor(when, favor), 'almanac');
      for (const next of favors) assert.notEqual(p1ToolFor(when, favor, true), p1ToolFor(shiftDate(when, 1), next, true), when);
    }
  }
});

test('v2Almanac is off by default; off, no almanac in the turn or the list', async ctx => {
  _resetFlags();
  assert.equal(flag('v2Almanac'), false);
  await env();
  for (let i = 0; i < 14; i += 1) {
    const root = await open(person, shiftDate('2027-01-04', i));
    assert.ok(!talk(root).textContent.includes(pack.almanac.say));
  }
  const root = await open(person, days.crystal);
  all(root, 'v2-talk__topics')[0].children[0].click();
  all(root, 'v2-talk__row')[0].children[0].click();
  await use(ctx, root);
  all(root, 'v2-talk__tool-see')[0].click();
  button(root, pack.other).click();
  assert.ok(button(root, pack.coin.name));
  assert.ok(!button(root, pack.almanac.name));
});

// Opens the almanac on the first day from `from` that brings it and reads the result for one thing.
async function almanacResult(ctx, from, thing) {
  await env({ v2Almanac: true });
  let when = from;
  let root = await open(person, when);
  for (let i = 0; i < 7 && !talk(root).textContent.includes(pack.almanac.say); i += 1) {
    when = shiftDate(when, 1);
    root = await open(person, when);
  }
  // Another tool is on the day itself: the stored record brings the almanac onto the asked day.
  if (when !== from) {
    when = from;
    setScene('today', when, { tool: { id: 'almanac', opened: true, picks: null } }, null, stampFor(person));
    root = await open(person, when);
  }
  assert.equal(readAction('today', when, null, stampFor(person)).tool?.picks ?? null, null);
  tiles(root)[thing].click();
  await use(ctx, root);
  button(root, pack.see).click();
  const card = all(root, 'v2-talk__result')[0];
  const block = name => card.find(node => node.getAttribute?.('data-block') === name);
  return { when, root, card, block };
}

for (const [name, from, thing] of [['good', '2026-12-24', 0], ['avoid', '2026-12-07', 0], ['silent', '2027-01-05', 0]]) {
  test(`almanac ${name} day: answer, to-do, saved, and the same after coming back`, async ctx => {
    const { when, card, block } = await almanacResult(ctx, from, thing);
    const words = pack.almanac;
    const { act } = words.things[thing];
    const expected = { good: words.answerGood.replace('{act}', act), avoid: words.answerAvoid.replace('{act}', act), silent: words.silent }[name];
    assert.ok(block('answer').textContent.includes(expected));
    if (name === 'silent') {
      assert.ok(!block('todo'), 'no to-do and no tag where the book is silent');
    } else {
      assert.ok(block('todo').textContent.includes(name === 'good' ? words.things[thing].start : words.things[thing].ready));
      assert.ok(block('todo').textContent.includes(name === 'good' ? words.tagGood : words.tagAvoid));
    }
    assert.doesNotMatch(card.textContent, /[{}]|undefined|NaN/);
    assert.deepEqual(readAction('today', when, null, stampFor(person)).tool, { id: 'almanac', opened: true, picks: { thing: 'move' } });
    const said = card.textContent;
    const root = await mount(person, when);
    assert.match(talk(root).textContent, new RegExp(pack.again));
    assert.equal(all(root, 'v2-talk__result')[0].textContent, said);
  });
}

test('almanac: forbidden and allowed on the same day gives no answer and no to-do', async ctx => {
  const receive = Array.from({ length: 30 }, (_, i) => shiftDate('2026-12-08', i)).find(when => officerOf(when) === 9);
  const { card, block } = await almanacResult(ctx, receive, 2);
  assert.ok(!block('answer'));
  assert.ok(!block('todo'));
  assert.ok(card.textContent.includes(pack.almanac.keep.replace('{name}', pack.almanac.things[2].name)));
});

test('the flag is off by default; off, the tool is the one it was', async () => {
  _resetFlags();
  assert.equal(flag('v2P1Tools'), false);
  await env({ v2P1Tools: false });
  for (const when of Object.values(days)) assert.equal(toolOf(await open(person, when)), undefined);
});

for (const lang of ['en', 'ja', 'ru', 'zh-Hans', 'vi']) test(`${lang}: each tool shows on its day with no Korean text`, async () => {
  await env();
  await initI18n(lang);
  const words = JSON.parse(readFileSync(new URL(`../content/${lang}/_talk/p1-tools.json`, import.meta.url), 'utf8'));
  for (const [id, when] of Object.entries(days)) {
    const text = talk(await open(person, when)).textContent;
    assert.ok(text.includes(words[id].say), `${id} ${when}`);
    assert.doesNotMatch(text, /[가-힣]/u, `${id} ${when}`);
  }
});

for (const way of ['skipped', 'answered']) {
  test(`another tool is offered after the tool is ${way}, and it starts from its own question`, async ctx => {
    await env();
    const when = days.coin;
    const stamp = stampFor(person);
    const root = await open(person, when);
    if (way === 'answered') {
      await PICKS.coin(root);
      await use(ctx, root);
      button(root, pack.see).click();
      button(root, '카드를 고르러 갈게요.').click();
    } else {
      tiles(root)[0].click();
      button(root, '이건 넘어갈게요.').click();
    }
    await settle();
    assert.equal(talk(root).getAttribute('data-talk-step'), 'shuffle');
    const before = readAction('today', when, null, stamp);
    button(root, pack.other).click();
    assert.ok(!button(root, pack.coin.name), 'not the tool just left');
    button(root, pack.scratch.name).click();
    await settle();
    assert.equal(talk(root).getAttribute('data-talk-step'), 'tool');
    assert.equal(all(root, 'v2-talk__result').length, 0);
    assert.ok(talk(root).textContent.includes(pack.scratch.say));
    const after = readAction('today', when, null, stamp);
    assert.deepEqual([after.tool, after.picks, after.selection], [before.tool, before.picks, before.selection]);
    tiles(root)[0].click();
    button(root, '이건 넘어갈게요.').click();
    await settle();
    assert.equal(talk(root).getAttribute('data-talk-step'), 'shuffle');
    assert.equal(all(root, 'v2-talk__result').length, 0, 'the tool passed is not answered by the earlier one');
    assert.deepEqual(readAction('today', when, null, stamp).tool, before.tool);
  });
}

test('the covered scratch value is not read out until it is scratched', async ctx => {
  await env();
  const root = await open(person, days.scratch);
  await PICKS.scratch(root);
  const value = all(root, 'p1-cell')[0].children[1];
  assert.equal(value.getAttribute('aria-hidden'), 'true');
  await use(ctx, root);
  assert.ok(!value.getAttribute('aria-hidden'));
});

test('a tool chosen after the answer and then skipped leaves the earlier answer on the result', async (ctx) => {
  await env();
  const root = await open(person, days.crystal);
  all(root, 'v2-talk__topics')[0].children[0].click();
  all(root, 'v2-talk__row')[0].children[0].click();
  await use(ctx, root);
  all(root, 'v2-talk__tool-see')[0].click();
  const answer = all(root, 'v2-talk__result')[0].textContent;
  button(root, pack.other).click();
  button(root, pack.coin.name).click();
  all(root, 'v2-talk__topics')[0].children[0].click();
  all(root, 'v2-talk__skip-tool')[0].click();
  all(root, 'v2-talk__skip')[0].click();
  await settle();
  const toolLine = talk(root).find(node => node.getAttribute?.('data-block') === 'tool');
  assert.ok(toolLine, 'the result keeps its tool line');
  const word = toolLine.textContent.match(/「([^」]+)」/)[1];
  assert.ok(answer.includes(word), `${toolLine.textContent} | ${answer}`);
});

// The five sentences as they read while the particle was fixed in the text. Every colour must keep them.
const CRYSTAL_COLORS = [['초록', '나무', 'wood'], ['분홍', '불', 'fire'], ['노랑', '흙', 'earth'], ['하양', '금속', 'metal'], ['남색', '물', 'water']];
const ELEMENT_NAMES = Object.fromEntries(CRYSTAL_COLORS.map(([, element, el]) => [el, element]));
test('the crystal ball sentences read letter for letter as before for all five colours', async ctx => {
  for (const [at, [name, element, el]] of CRYSTAL_COLORS.entries()) {
    for (const same of [true, false]) {
      await env();
      let when = '2027-01-04';
      while (p1ToolFor(when, null) !== 'crystal' || (dayElement(when) === el) !== same) when = shiftDate(when, 1);
      const root = await open(person, when);
      tiles(root)[at].click();
      all(root, 'v2-talk__row')[0].children[0].click();
      await use(ctx, root);
      button(root, pack.see).click();
      const day = ELEMENT_NAMES[dayElement(when)];
      const lines = talk(root).all(node => node.tag !== 'style').map(node => node._text);
      for (const line of [
        `${name}이 마음에 들어요.`,
        `${name}은 ${element}의 색이에요. 지금 기분은 어느 쪽에 가까운가요?`,
        same ? `${name}은 ${element}의 색이에요. 오늘은 ${day}의 날이라 고른 색과 잘 맞아요.`
          : `${name}은 ${element}의 색이고, 오늘은 ${day}의 날이에요. 서로 다르지만 나쁘다는 뜻은 아니에요.`,
        `${name}을 고르셔서 이 낱말을, 기분을 알려 주셔서 이 말투로 보여 드렸어요.`,
      ]) assert.ok(lines.some(text => text?.includes(line)), `${el} ${same}: ${line}`);
    }
  }
});
