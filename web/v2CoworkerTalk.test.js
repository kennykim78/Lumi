// Real event handlers on a small DOM stand-in. Layout, dragging and animation are not checked here.
import { strictKeys } from '../tools/_strict-keys.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { FakeNode, walk } from './boardQueueHarness.js';
import { initI18n, t } from './i18nClient.js';
import { _resetMemory, readAction, setScene } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { mountCoworkerTalk } from './screens/v2-coworker-talk.js';
import { TIES, AUTO_TIE, coworkerPackReady, chartLines, pairFacts } from './coworkerTalk.js';
import { judgeCouple } from './screens/v2-couple-steps.js';
import { resultBasis } from './resultBasis.js';
import { PAIR_STYLES } from './ui/companyResultParts.js';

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
const raw = disk('content/ko/_talk/coworker-talk.json');
// A renamed key has to throw here instead of reading as undefined (silent-read S6).
const pack = strictKeys(raw, Object.keys(raw), 'v2CoworkerTalk: coworker-talk.ko'), frame = disk('content/ko/_talk/frame-talk.json');
const person = { birth: '1990-05-17', hour: 10 }, when = '2026-12-24';
const saved = (pairId = null) => readAction(pairId ? 'couple' : 'work', when, pairId, stampOf(person, person.cal)).progress?.talk?.coworker;
const act = (root, id) => walk(root).find(node => node.getAttribute('data-talk-action') === id);
const words = root => walk(root).filter(node => node.tag !== 'style').map(node => node._text).join('\n');
const press = (root, ...ids) => { for (const id of ids) { const node = act(root, id); assert.ok(node, id); node.click(); } };

async function env(locale = 'ko') {
  installEnv();
  document.createElement = tag => new Node(tag);
  document.createElementNS = (_, tag) => new Node(tag);
  delete globalThis.matchMedia; // no browser motion here: the screen takes its immediate path
  _resetMemory();
  await initI18n(locale);
}
const mount = pairId => mountCoworkerTalk({ body: new Node('div'), person, when, pairId, pack, frame });
// 12/24: the knot always draws for 600ms before the tie is kept.
const tied = () => new Promise(done => setTimeout(done, 650));

test('the pack is complete and a missing line is noticed', () => {
  assert.equal(coworkerPackReady(pack), true);
  assert.equal(coworkerPackReady({ ...pack, 'diff.reply.half': '' }), false);
  assert.equal(TIES.length, 9);
  assert.ok(TIES.includes(AUTO_TIE));
});

test('the play mounts in every other language with no Korean text', async () => {
  for (const lang of ['en', 'ja', 'ru', 'zh-Hans', 'vi']) {
    await env(lang);
    const file = name => disk(`content/${lang}/_talk/${name}.json`);
    const root = mountCoworkerTalk({ body: new Node('div'), person, when, pairId: null, pack: file('coworker-talk'), frame: file('frame-talk') });
    assert.ok(root, lang);
    press(root, 'boss', 'ok');
    assert.doesNotMatch(words(root), /[가-힣]/u, lang);
  }
});

test('two questions, a knot on each thread, then the tie stays and there is no result', async () => {
  await env(); const root = mount();
  press(root, 'boss', 'ok');
  assert.ok(words(root).includes(pack['diff.reply.half']));
  press(root, 'yours-time');
  assert.ok(words(root).includes(pack['tool.first']));
  assert.equal(saved().pick, null);
  press(root, 'mine-talk');
  assert.ok(words(root).includes(pack['tool.next']));
  press(root, 'yours-time');
  await tied();
  assert.equal(saved().pick, 'talk-time');
  for (const node of [root, mount()]) {
    assert.ok(words(node).includes('내 실의 「말」 매듭과 상대 실의 「시간」 매듭을 이었어요.'));
    assert.equal(act(node, 'mine-talk').getAttribute('aria-pressed'), 'true');
    assert.equal(act(node, 'mine-work').disabled, true);
    assert.equal(act(node, 'meaning'), undefined);
    assert.equal(act(node, 'toolSkip'), undefined);
  }
});

test('"tie it for me" ties the drawn pair, kept for that pair only', async () => {
  await env(); const root = mount('a|b');
  press(root, 'junior', 'ok', 'toolSkip');
  await tied();
  assert.equal(saved('a|b').pick, AUTO_TIE);
  assert.equal(act(root, 'meaning'), undefined, 'no result without the pair judgment');
  assert.equal(saved('c|d'), undefined);
  assert.equal(saved(), undefined);
});

const full = { ...chartLines(disk('content/ko/_talk/friend-talk.json'), disk('content/ko/_talk/friend-result.json')), ...pack };
const openResult = async (date, rel, tie = [], them = '준호') => {
  await env();
  const paired = judgeCouple(person, { birth: '1970-01-03' }, date);
  const root = mountCoworkerTalk({ body: new Node('div'), person, when: date, pairId: 'a|b', paired,
    labels: { me: '나', them }, pack: full, frame });
  press(root, rel, 'ok', ...(tie.length ? tie : ['toolSkip']));
  await tied();
  press(root, 'meaning');
  const card = walk(root).find(node => node.getAttribute('data-talk-result') === 'work');
  const charts = walk(card).map(node => node.getAttribute('data-chart')).filter(Boolean);
  assert.ok(words(root).includes(frame.toneQuestion), 'tone row');
  assert.equal(act(root, 'again'), undefined, 'no reread button (Kenny 12/24 20:10)');
  return { card, charts, said: words(card), paired };
};

const dates = count => Array.from({ length: count }, (_, i) => new Date(Date.UTC(2026, 11, 26 + i)).toISOString().slice(0, 10));
const line = (key, vars = {}) => Object.entries(vars).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, value), pack[key]);

// The tone buttons of 협업 and 회사 사람 change the last line only (APPROVED_DESIGNS 12/24 09:27 item 3),
// so the company style sheet must not hide it.
test('the last line of a company result is not hidden', () => {
  assert.doesNotMatch(PAIR_STYLES, /talk__last[^{}]*\{[^}]*display:\s*none/);
});

test('an elements day with the drawn knots gives the whole drawn result', async () => {
  assert.equal(resultBasis('2026-12-26', 'friend'), 'elements');
  const { charts, said, paired } = await openResult('2026-12-26', 'boss');   // "for me" ties work to talk
  assert.deepEqual(charts, ['elements', 'need']);
  const facts = pairFacts(paired, '2026-12-26');
  assert.equal(facts.turn, 0);
  for (const key of [`big.elements.${facts.cls}.0`, `why.elements.0`, `gap.half.${facts.support}`, 'tell.work.0', 'ask.talk.0',
    'job.boss.talk.0', 'read.work.0', 'do.all.0', 'do.boss.0', 'result.todo.title.boss', 'result.fold.read.title', 'result.fold.do.title']) {
    assert.ok(said.includes(line(key, { topic: '준호 님은', subject: '준호 님이', to: '준호 님에게', of: '준호 님의' })), key);
  }
});

test('every day gives an answer, both boxes, the job, the fold and a line under each chart', async () => {
  const seen = new Set();
  for (const date of dates(35)) {
    const { charts, said, paired, card } = await openResult(date, 'peer', ['mine-time', 'yours-time']);
    const facts = pairFacts(paired, date);
    seen.add(facts.basis);
    assert.equal(charts[1], 'need', date);
    const who = { topic: '준호 님은', subject: '준호 님이', to: '준호 님에게', of: '준호 님의' };
    assert.ok(said.includes(line(`big.${facts.basis}.${facts.cls}.${raw[`big.${facts.basis}.${facts.cls}.${facts.alt}`] ? facts.alt : 0}`, who)), date);
    for (const key of [`tell.time.${facts.turn}`, `ask.time.${facts.turn}`, `job.peer.time.${facts.turn}`, `read.time.${facts.turn}`,
      `do.all.${facts.turn}`, `do.peer.${facts.turn}`, `daily.${facts.step}.${facts.turn}`, 'result.todo.title.peer']) {
      assert.ok(said.includes(line(key, who)), `${date} ${key}`);
    }
    assert.doesNotMatch(said, /\{\w+\}/, date);
    for (const section of walk(card).filter(node => node.getAttribute('data-chart'))) {
      const caption = section.getAttribute('data-chart') === 'elements' || walk(section).some(node => node.className === 't-body' && node._text);
      assert.ok(caption, `${date} ${section.getAttribute('data-chart')}`);
    }
  }
  assert.deepEqual([...seen].sort(), ['elements', 'monthYear', 'numbers', 'saju', 'star', 'zodiac'].sort().filter(basis => seen.has(basis)));
});

test('without a saved name the same pictures stand and the sentences say the other person', async () => {
  for (const date of dates(5)) {
    const named = await openResult(date, 'junior');
    const bare = await openResult(date, 'junior', [], t('v2steps.namePlaceholder'));
    assert.deepEqual(bare.charts, named.charts, date);
    assert.doesNotMatch(bare.said, /준호|\{\w+\}| 님/, date);
  }
});

test('every day basis draws its chart and the needed energy', async () => {
  for (const [date, chart] of [['2026-12-24', /star|zodiac/], ['2026-12-25', /saju/], ['2026-12-28', /arrows/]]) {
    const { charts } = await openResult(date, 'junior');
    assert.match(charts[0], chart, date);
    assert.equal(charts[1], 'need', date);
  }
});

test('no read again button; a record saved while reading again opens the result', async () => {
  const day = '2026-12-26', me = stampOf(person, person.cal);
  const { paired } = await openResult(day, 'boss');
  const before = readAction('couple', day, 'a|b', me).progress;
  assert.equal(before.talk.coworker.view, 'result');
  setScene('couple', day, { progress: { ...before, talk: { ...before.talk, coworker: { ...before.talk.coworker, view: 'again' } } } }, 'a|b', me);
  assert.equal(readAction('couple', day, 'a|b', me).progress.talk.coworker.view, 'again', 'the old record is there');
  const root = mountCoworkerTalk({ body: new Node('div'), person, when: day, pairId: 'a|b', paired,
    labels: { me: '나', them: '준호' }, pack: full, frame });
  assert.ok(walk(root).some(node => node.getAttribute('data-talk-result') === 'work'), 'result card');
  assert.equal(act(root, 'ok'), undefined, 'no slider');
  assert.equal(act(root, 'again'), undefined, 'no reread button');
});

test('a talk file that never answers ends the load at the shared time limit, and a later load succeeds', async context => {
  const { loadCoworkerTalkPack } = await import('./screens/v2-coworker-talk.js');
  const { loadFriendTalkPack, _resetV2Cache, V2_PACK_TIMEOUT_MS } = await import('./v2Pack.js');
  const real = globalThis.fetch;
  context.after(() => { globalThis.fetch = real; _resetV2Cache(); });
  let hung = '';
  globalThis.fetch = url => String(url).includes(`/${hung}.json`) ? new Promise(() => {})
    : Promise.resolve({ ok: true, json: async () => disk(`content/ko/_talk/${String(url).split('/').pop()}`) });
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const settle = async promise => {
    let value = 'loading';
    promise.then(done => { value = done; });
    const turn = () => new Promise(done => setImmediate(done));
    await turn();
    context.mock.timers.tick(V2_PACK_TIMEOUT_MS);
    await turn();
    return value;
  };
  for (const name of ['coworker-talk', 'friend-talk', 'friend-result']) {
    _resetV2Cache(); hung = name;
    const first = await settle(loadCoworkerTalkPack());
    assert.notEqual(first, 'loading', name);
    // Without its own words there is no chat; the friend files only feed the chart lines.
    assert.equal(first === null, name === 'coworker-talk', name);
    hung = '';
    const later = await settle(loadCoworkerTalkPack());
    assert.deepEqual(later, { ...full }, name);
  }
  for (const name of ['friend-talk', 'friend-result']) {
    _resetV2Cache(); hung = name;
    assert.notEqual(await settle(loadFriendTalkPack('ko')), 'loading', name);
    hung = '';
    assert.ok((await settle(loadFriendTalkPack('ko')))['why.same'], name);
  }
});
