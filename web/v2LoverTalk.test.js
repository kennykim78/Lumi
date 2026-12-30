// Real event handlers on a small DOM stand-in. Layout and animation are not checked here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { FakeNode, walk } from './boardQueueHarness.js';
import { initI18n, t } from './i18nClient.js';
import { _resetMemory, readAction, setScene } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { loverDeck, loverWeek } from './loverTalk.js';
import { mountLoverTalk } from './screens/v2-lover-talk.js';
import { judgeCouple } from './screens/v2-couple-steps.js';
import { dayIndex } from '../engine/element.js';
import { strictKeys } from '../tools/_strict-keys.mjs';

class Node extends FakeNode {
  constructor(tag) { super(tag); this.value = ''; }
  remove() {
    if (this.parentNode) this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1);
    this.parentNode = null;
  }
  appendChild(child) { child.remove?.(); return super.appendChild(child); }
  append(...children) { for (const child of children) this.appendChild(child); }
  removeAttribute(key) { delete this.attrs[key]; }
  matches(selector) { return selector.startsWith('.') ? this.className.split(' ').includes(selector.slice(1)) : this.tag === selector; }
  querySelector(selector) { return walk(this).slice(1).find(node => node.matches?.(selector)) || null; }
}

const disk = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const rawPack = disk('content/ko/_talk/lover-talk.json'), frame = disk('content/ko/_talk/frame-talk.json');
const pack = strictKeys(rawPack, Object.keys(rawPack), 'v2LoverTalk.pack');
const person = { birth: '1990-05-17', hour: 10 }, when = '2026-12-22', pairId = 'a|b';
const self = stampOf(person, person.cal);
const deck = loverDeck(pairId, when);
const saved = () => readAction('couple', when, pairId, self).progress?.talk?.lover;
const act = (root, id) => walk(root).find(node => node.getAttribute('data-talk-action') === id);
const words = root => walk(root).filter(node => node.tag !== 'style').map(node => node._text).join('\n');
const blocks = root => walk(root).map(node => node.getAttribute('data-talk-block')).filter(Boolean);
const images = root => walk(root).filter(node => node.tag === 'img' && node.className === 'rc41-card-image');

async function env(locale = 'ko') {
  installEnv();
  document.createElement = tag => new Node(tag);
  document.createElementNS = (_, tag) => new Node(tag);
  _resetMemory();
  await initI18n(locale);
}
const tarot = disk('content/ko/_v2/tarot.json');
const shared = { ...disk('content/ko/_talk/friend-result.json'), ...disk('content/ko/_talk/friend-talk.json') };
const labels = { me: '나', them: '준호' };
const extra = { tarot, labels, shared };
const mount = (more = {}) => mountLoverTalk({ body: new Node('div'), person, when, pairId, paired: null, pack, frame, ...extra, ...more });
const press = (root, ...ids) => { for (const id of ids) { const node = act(root, id); assert.ok(node, id); node.click(); } };

test('incomplete packs get no play and save nothing', async () => {
  await env(); assert.equal(mount({ pack: {} }), null); assert.equal(saved(), undefined);
});

test('the play mounts in every other language with no Korean text', async () => {
  for (const lang of ['en', 'ja', 'ru', 'zh-Hans', 'vi']) {
    await env(lang);
    const file = name => disk(`content/${lang}/${name}.json`);
    const root = mount({ pack: file('_talk/lover-talk'), frame: file('_talk/frame-talk'), tarot: file('_v2/tarot'),
      shared: { ...file('_talk/friend-result'), ...file('_talk/friend-talk') }, labels: { me: 'A', them: 'B' },
      paired: judgeCouple(person, { birth: '1995-11-23' }, when) });
    assert.ok(root, lang);
    assert.doesNotMatch(words(root), /[가-힣]/u, lang);
    toResult(root);
    assert.doesNotMatch(words(root), /[가-힣]/u, `${lang} result`);
  }
});

// The approved sample: partner to me is good, me to partner is caution, and the step stays on caution.
const judged = date => judgeCouple({ birth: '1988-07-02' }, { birth: '1995-11-23' }, date);
const marked = (root, kind) => walk(root).filter(node => node.getAttribute('data-lover-block') === kind).length;
const toResult = root => press(root, 'heart', 'skip', 'toolSkip', 'flip-me', 'flip-you', 'meaning');

const kinds = root => walk(root).map(node => node.getAttribute('data-lover-block')).filter(Boolean);
const show = (when, more = {}) => { _resetMemory(); const root = mount({ when, paired: judged(when), ...more }); toResult(root); return root; };
const dated = n => new Date(Date.UTC(2026, 11, 24 + n)).toISOString().slice(0, 10);
const says = (root, line) => assert.ok(words(root).includes(line), line);
const fill = key => pack[key].replaceAll('{them}', labels.them);

test('ten days show the chart of each basis, its reason and the pair tag', async () => {
  await env();
  const want = [['elements', 'need'], ['numbers'], ['arrows', 'stair'], ['zodiac'], ['saju', 'week'],
    ['elements', 'need'], ['numbers'], ['arrows', 'stair'], ['star'], ['saju', 'week']];
  const why = ['why.elements.from', 'why.numbers.from', 'why.monthYear.first', 'why.zodiac', 'why.saju.first',
    'why.elements.first', 'why.numbers.first', 'why.monthYear.from', 'why.star', 'why.saju.from'];
  want.forEach((list, i) => {
    const root = show(dated(i));
    assert.deepEqual(kinds(root), list, dated(i));
    says(root, pack[why[i]]); says(root, pack['why.same']);
    assert.ok(Object.keys(rawPack).some(key => key.startsWith('pair.tag.') && words(root).includes(pack[key])));
    assert.doesNotMatch(words(root), /\{\w+\}|v2\w+\./);
  });
});

test('the arrows sentence follows the two tones and takes turns', async () => {
  await env();
  for (const [when, tail] of [['2026-12-26', ''], ['2026-12-31', '.b']]) {
    for (const [a, b] of [['good', 'good'], ['good', 'neutral'], ['neutral', 'caution'], ['hard', 'smooth'], ['caution', 'hard']]) {
      const row = judged(when), tone = band => ({ smooth: 'good', neutral: 'normal', hard: 'caution' })[band] || band;
      const directional = { aToB: { ...row.relation.directional.aToB, band: a }, bToA: { ...row.relation.directional.bToA, band: b } };
      const root = show(when, { paired: { ...row, relation: { ...row.relation, directional } } });
      says(root, fill(`feel.${tone(a)}.${tone(b)}${tail}`));
    }
  }
});

test('the stair draws the same step, one up and one down; a longer move draws none', async () => {
  await env();
  const paired = (from, to) => ({ ...judged('2026-12-26'), relation: { ...judged('2026-12-26').relation, flowStep: { from, to } } });
  const draw = (from, to, when = '2026-12-26') => show(when, { paired: paired(from, to) });
  says(draw('caution', 'neutral'), '12월 26일에는 주의에서 보통으로 한 칸 올라가요.');
  says(draw('neutral', 'caution'), '12월 26일에는 보통에서 주의로 한 칸 내려가요.');
  says(draw('caution', 'caution'), '내가 준호 님에게 주는 기운은 오늘도 주의 칸에 그대로 있어요.');
  says(draw('caution', 'caution', '2026-12-31'), '내가 준호 님에게 주는 기운은 오늘 주의 칸에 머물러 있어요.');
  assert.equal(marked(draw('caution', 'smooth'), 'stair'), 0);
});

test('the seven days name at most one day, the worrying one first', () => {
  const days = values => values.map((value, i) => ({ value, date: `2026-12-${24 + i}` }));
  assert.deepEqual(loverWeek(days([0, 3, -1, 0, 0, 0, 0]), 1), { key: 'week.caution', day: 26 });
  assert.deepEqual(loverWeek(days([0, 3, -1, -1, 0, 0, 0]), 0), { key: 'week.good.among', day: 25 });
  assert.deepEqual(loverWeek(days([-2, 0, 0, 0, 0, 0, 0]), 1), { key: 'week.caution.today', day: 24 });
  assert.equal(loverWeek(days([0, 1, 1, 0, 0, 0, 0]), 1), null);
});

test('a nameless partner gets no sentence with a name in it, on any day', async () => {
  await env();
  const nameless = { labels: { me: '나', them: t('v2steps.namePlaceholder') } };
  for (let i = 0; i < 10; i++) {
    const root = show(dated(i), nameless);
    assert.doesNotMatch(words(root), /상대 님|\{\w+\}/, dated(i));
  }
  const arrowsDay = show('2026-12-26', nameless);
  assert.deepEqual(kinds(arrowsDay), []);
  says(arrowsDay, pack['why.sameScore']);
  assert.ok(!words(arrowsDay).includes(pack['why.monthYear.first']));
});

test('tone changes only the last line, and the will button stays pressed after a reload', async () => {
  await env(); const root = mount(); toResult(root);
  press(root, 'tone-short');
  assert.ok(words(root).includes(frame['tone.short.last']));
  assert.ok(!words(root).includes(frame['tone.gentle.last']));
  press(root, 'will');
  assert.equal(act(root, 'will').disabled, true);
  const again = mount();
  assert.equal(act(again, 'will').disabled, true);
  assert.ok(words(again).includes(frame.willDone));
});

test('two questions, two cards out of seven, flipped in order, then the result', async () => {
  await env(); const root = mount();
  press(root, 'heart');
  press(root, 'skip');
  assert.ok(words(root).includes(pack.skipReply));
  assert.equal(walk(root).filter(node => /^card-\d$/.test(node.getAttribute('data-talk-action') || '')).length, 7);
  assert.equal(images(root).length, 0, 'no face is in the page before a flip');
  press(root, 'card-3');
  assert.ok(words(root).includes(pack['tool.pickYou']));
  press(root, 'card-3');
  assert.equal(act(root, 'flip-me'), undefined, 'the same card cannot fill both seats');
  press(root, 'card-5');
  assert.equal(act(root, 'toolSkip'), undefined);
  assert.equal(act(root, 'flip-you').disabled, true);
  press(root, 'flip-me');
  assert.equal(images(root).length, 1);
  press(root, 'flip-you');
  assert.equal(saved().pick, `${deck[3]}-${deck[5]}`);
  assert.equal(images(root).length, 2);
  assert.ok(words(root).includes(pack['tool.done']));
  press(root, 'meaning');
  assert.equal(root.getAttribute('data-talk-view'), 'result');
  assert.deepEqual(blocks(root), ['answer', 'pair', 'todo']);
  for (const key of [`card.${deck[3]}.me`, `card.${deck[5]}.you`, 'why.heart', 'fixed']) assert.ok(words(root).includes(pack[key]), key);
  assert.doesNotMatch(words(root), /\{\w+\}|v2\w+\./);
});

test('in a browser the deck folds after the second pick and each card turns before the next step', async ctx => {
  await env(); const root = mount();
  press(root, 'heart', 'skip');
  ctx.mock.timers.enable({ apis: ['setTimeout'] });
  globalThis.matchMedia = () => ({ matches: false });
  try {
    press(root, 'card-3', 'card-5');
    assert.equal(act(root, 'toolSkip'), undefined);
    assert.equal(act(root, 'flip-me'), undefined, 'the deck is still on screen');
    ctx.mock.timers.tick(480);
    press(root, 'flip-me');
    assert.equal(images(root).length, 1);
    assert.equal(act(root, 'flip-you').disabled, true, 'the first card is still turning');
    ctx.mock.timers.tick(560);
    press(root, 'flip-you');
    assert.equal(images(root).length, 2, 'the second card turns in its seat');
    assert.equal(saved().pick, null);
    ctx.mock.timers.tick(560);
    assert.equal(saved().pick, `${deck[3]}-${deck[5]}`);
  } finally { delete globalThis.matchMedia; }
});

test('focus goes to the next card still in the deck after the first pick', async () => {
  await env(); const root = mount();
  let focused = null;
  const spy = () => walk(root).forEach(node => { node.focus = () => { focused = node.getAttribute('data-talk-action'); }; });
  press(root, 'heart', 'skip');
  spy();
  press(root, 'card-6');
  assert.equal(focused, 'card-0', 'wraps past the last card');
});

test('asking for the result early keeps the card already chosen', async () => {
  await env(); const root = mount();
  press(root, 'future', 'yes', 'card-4', 'seeNow');
  assert.equal(saved().pick, `${deck[4]}-${deck[0]}`);
});

test('reading again changes only the worry, and coming back shows the same cards', async () => {
  await env(); const root = mount();
  press(root, 'quarrel', 'no', 'toolSkip', 'flip-me', 'flip-you', 'meaning');
  const pick = saved().pick;
  assert.equal(pick, `${deck[0]}-${deck[1]}`);
  assert.ok(words(root).includes(pack['todo.lowContact']));
  press(root, 'again', 'future');
  assert.deepEqual([saved().pick, saved().answers.want, saved().answers.often], [pick, 'future', 'no']);
  assert.equal(mount().getAttribute('data-talk-view'), 'result');
});

test('the talk record keeps the other couple records of the day', async () => {
  await env();
  setScene('couple', when, { tool: { rolled: true }, talk: { step: 'kind' }, progress: { step: 2 } }, pairId, self);
  press(mount(), 'heart');
  const record = readAction('couple', when, pairId, self);
  assert.deepEqual([record.tool.rolled, record.talk.step, record.progress.step], [true, 'kind', 2]);
  assert.equal(record.progress.talk.lover.answers.want, 'heart');
});

test('the conversation and the two cards stay above the result after a reload', async () => {
  await env(); const byCls = (root, cls) => walk(root).filter(node => String(node.className).split(' ').includes(cls));
  press(mount(), 'heart', 'skip', 'toolSkip', 'flip-me', 'flip-you', 'meaning');
  const root = mount(); const [log] = byCls(root, 'talk__log');
  assert.deepEqual(byCls(log, 'talk__me').map(node => node._text).slice(-2), [t('v2friendtalk.skip'), frame.meaning]);
  assert.equal(images(log).length, 2);
});

test('a saved own name replaces 나/내 in every result sentence; no name keeps them', async () => {
  await env();
  for (const me of ['민지', '지현']) {
    for (let i = 0; i < 10; i++) {
      const root = show(dated(i), { labels: { me, them: '준호' } });
      const spoken = walk(root).flatMap(node => [...String(node.innerHTML || node._html || '').matchAll(/aria-label="([^"]*)"/g)].map(found => found[1])).join('\n');
      const block = walk(root).filter(node => node.getAttribute('data-lover-block')).map(words).join('\n');
      assert.doesNotMatch(block + '\n' + spoken, /(^|[\s,])(나는|나의|내가|나에게) |\{\w+\}/m, `${me} ${dated(i)}`);
      if (i % 5 === 4) {
        assert.match(spoken, /^\d+일 [+−-]?\d+(, \d+일 [+−-]?\d+){6}$/m, `${me} ${dated(i)}`);
        says(root, `${me} 님의 앞으로 이레`);
      }
    }
  }
  const stair = show('2026-12-31', { labels: { me: '지현', them: '준호' },
    paired: { ...judged('2026-12-31'), relation: { ...judged('2026-12-31').relation, flowStep: { from: 'caution', to: 'caution' } } } });
  says(stair, '지현 님이 준호 님에게 주는 기운은 오늘 주의 칸에 머물러 있어요.');
});
