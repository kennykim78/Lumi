import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inspect, loadBaseline, excused } from '../tools/copy-plain.mjs';
import { WANT, OFTEN, CARDS, PICKS, loverPackReady, loverSet, loverDeck, autoPick, loverModel } from './loverTalk.js';

const disk = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const pack = disk('content/ko/_talk/lover-talk.json');

test('the pack has every sentence the rules can ask for', () => {
  assert.equal(loverPackReady(pack), true);
  assert.equal(loverPackReady({ ...pack, 'pair.waitGo': '' }), false); assert.equal(loverPackReady(null), false);
  for (const key of ['answer.none.w2', 'pair.goGo.w3', 'differ.waitWait.w2']) assert.equal(loverPackReady({ ...pack, [key]: '' }), false, key);
  for (const want of [undefined, ...WANT]) for (const often of [undefined, null, ...OFTEN]) for (const pick of PICKS) {
    const model = loverModel({ want, often }, pick, null);
    const keys = [model.answer, model.why, model.pair, ...model.todo,
      `card.${model.me}.me`, `card.${model.you}.you`, `card.${model.me}.name`, `card.${model.you}.pic`];
    for (const key of keys.filter(Boolean)) assert.equal(typeof pack[key], 'string', key);
  }
});

test('every new sentence is classified and passes the plain copy rules', () => {
  const { files, lexicon, exceptions } = loadBaseline();
  const file = 'content/ko/_talk/lover-talk.json';
  const kinds = files[file];
  for (const [key, sentence] of Object.entries(pack)) {
    const kind = kinds[`/${key}`];
    assert.ok(kind === 'sentence' || kind === 'label', `${key} is not classified`);
    // Only a recorded string, matched exactly; presentTalk.test.js lists every exception one by one.
    const hits = inspect(sentence, kind, lexicon)
      .filter(hit => !excused(exceptions, file, `/${key}`, hit.rule, sentence));
    assert.deepEqual(hits, [], key);
  }
});

test('one card, one name: the tool sentences name card 0 as the tarot pack does', () => {
  const name = disk('content/ko/tarot.json').cards.fool.name;
  assert.ok(pack['card.0.pic'].startsWith(`${name} 카드`), pack['card.0.pic']);
  assert.ok(pack['card.0.name'].includes(`「${name}」`), pack['card.0.name']);
});

test('the card order is fixed for one pair and day and holds each of the seven cards once', () => {
  const deck = loverDeck('a|b', '2026-12-22');
  assert.deepEqual(loverDeck('a|b', '2026-12-22'), deck);
  assert.deepEqual([...deck].sort((a, b) => a - b), [...CARDS]);
  assert.ok(Array.from({ length: 10 }, (_, i) => loverDeck('a|b', `2026-12-${10 + i}`).join()).some(order => order !== deck.join()));
  assert.equal(PICKS.length, 42);
  assert.equal(autoPick(deck), `${deck[0]}-${deck[1]}`);
  assert.equal(autoPick(deck, [deck[1]]), `${deck[1]}-${deck[0]}`);
  assert.ok(PICKS.includes(autoPick(deck, [deck[4]])));
});

test('the pair meaning follows the two cards and the low-contact line follows the answer', () => {
  assert.equal(loverModel({}, '8-0', null).pair, 'pair.goGo');
  assert.equal(loverModel({}, '8-9', null).pair, 'pair.goWait');
  assert.equal(loverModel({}, '9-8', null).pair, 'pair.waitGo');
  assert.equal(loverModel({}, '9-14', null).pair, 'pair.waitWait');
  assert.deepEqual(loverModel({ often: 'no' }, '9-14', null).todo, ['todo.waitWait', 'todo.lowContact']);
  assert.equal(loverModel({}, '9-14', null).score, null);
  assert.equal(new Set([loverSet('2026-12-22'), loverSet('2026-12-23')]).size, 2);
});

test('the second paragraph needs two waiting cards and a good birth score; advice wording changes by day', () => {
  const directional = band => ({ relation: { natal: {}, directional: { a: { band, value: 80 } } } });
  assert.equal(loverModel({}, '9-14', directional('good')).differ, 'differ.waitWait');
  assert.equal(loverModel({}, '9-14', directional('caution')).differ, null);
  assert.equal(loverModel({}, '9-14', null).differ, null);
  assert.equal(loverModel({}, '8-0', directional('good')).differ, null);
  const week = Array.from({ length: 7 }, (_, i) => loverModel({ often: 'no' }, '9-14', null, `2026-12-${22 + i}`).todo);
  for (let i = 1; i < 7; i += 1) week[i].forEach((key, n) => assert.notEqual(pack[key], pack[week[i - 1][n]]));
});
