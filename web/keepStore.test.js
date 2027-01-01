/** P3 card collection and 7-day record. Basis: frozen mock 2026-12-24-p3-keep-share. */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { recordKeep, readKeepCards, readKeepWeek, pruneKeepWeek, markKeepShown, clearKeep, clearKeepWeek } from './keepStore.js';
import { setPicksOnce, setScene, clearActions } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { parseFeatures, _setFlagsForTest, _resetFlags } from './flags.js';
import { collectionSentence, keepResultNodes, sameQuestionNode, friendArrivalNote } from './screens/v2-keep.js';
import { keepOn } from './keepStore.js';
import { initI18n } from './i18nClient.js';

test('the Vietnamese 7-day strip shows the bare day number, which fits one line at 360px', () => {
  const pack = JSON.parse(readFileSync(new URL('../content/vi/_talk/keep.json', import.meta.url), 'utf8'));
  assert.equal(pack['week.day'], '{day}');
});

test('a day dated after the phone clock is dropped (clock set ahead and back)', () => {
  recordKeep('2026-12-30', { topics: ['work'] }, me);
  pruneKeepWeek('2026-12-24');
  assert.deepEqual(readKeepWeek('2026-12-24', me), {});
});

test('outside Korean the flags still decide: off saves nothing, on saves the three cards', async () => {
  try {
    for (const lang of ['en', 'ja', 'ru', 'zh-Hans', 'vi']) {
      data.clear(); clearKeep(); clearActions();
      await initI18n(lang);
      _resetFlags();
      assert.equal(keepOn('v2Keep'), false, lang);
      assert.deepEqual(keepResultNodes('2026-12-24', me), [], lang);
      assert.equal(sameQuestionNode(), null, lang);
      assert.equal(friendArrivalNote(null, 'from=friend', false), null, lang);
      setPicksOnce('today', '2026-12-24', { spread: 'today-3', cards }, null, me);
      assert.deepEqual(readKeepCards(), {}, lang);
      clearActions();
      _setFlagsForTest({ v2Keep: true, v2SameQuestion: true });
      assert.equal(keepOn('v2Keep'), true, lang);
      assert.equal(keepOn('v2SameQuestion'), true, lang);
      setPicksOnce('today', '2026-12-24', { spread: 'today-3', cards }, null, me);
      assert.deepEqual(Object.keys(readKeepCards()).sort(), [...cards].sort(), lang);
    }
  } finally { await initI18n('ko'); }
});
import { strictKeys } from '../tools/_strict-keys.mjs';

const data = new Map();
globalThis.localStorage = {
  get length() { return data.size; },
  key: i => [...data.keys()][i] ?? null,
  getItem: k => (data.has(k) ? data.get(k) : null),
  setItem: (k, v) => { data.set(k, String(v)); },
  removeItem: k => { data.delete(k); },
};
const me = stampOf({ birth: '1990-01-02' });
const cards = ['fool', 'emperor', 'moon'];
beforeEach(() => { data.clear(); clearKeep(); clearActions(); _resetFlags(); });

test('both flags are off by default', () => {
  assert.equal(parseFeatures({}).v2Keep, false);
  assert.equal(parseFeatures({}).v2SameQuestion, false);
});

test('a card counts once per date; topics of the same day are kept once each', () => {
  recordKeep('2026-12-24', { cards, topics: ['work'] }, me);
  recordKeep('2026-12-24', { cards, topics: ['work', 'money'] }, me);
  assert.deepEqual(readKeepCards().moon, { first: '2026-12-24', last: '2026-12-24', count: 1 });
  assert.deepEqual(readKeepWeek('2026-12-24', me)['2026-12-24'], { topics: ['work', 'money'], cards });
  recordKeep('2026-12-25', { cards: ['moon', 'sun', 'star'] }, me);
  assert.equal(readKeepCards().moon.count, 2);
  assert.equal(readKeepCards().moon.first, '2026-12-24');
});

test('the record holds seven days including today; cards stay', () => {
  recordKeep('2026-12-18', { cards, topics: ['rest'] }, me);
  assert.deepEqual(Object.keys(readKeepWeek('2026-12-24', me)), ['2026-12-18']);
  pruneKeepWeek('2026-12-25');
  assert.deepEqual(JSON.parse(data.get('lumi:keep:week')).days, {});
  assert.equal(readKeepCards().fool.count, 1);
});

test('a changed birth date clears the 7-day record and keeps the collection; a first birth date keeps both', () => {
  recordKeep('2026-12-24', { cards, topics: ['body'] }, stampOf({}));
  assert.equal(Object.keys(readKeepWeek('2026-12-24', me)).length, 1);
  assert.deepEqual(readKeepWeek('2026-12-24', stampOf({ birth: '1991-01-02' })), {});
  assert.equal(Object.keys(readKeepCards()).length, 3);
});

test('clearing answers removes the record only; deleting data removes both', () => {
  recordKeep('2026-12-24', { cards, topics: ['work'] }, me);
  markKeepShown(['fool']);
  assert.equal(readKeepCards().fool.shown, true);
  clearKeepWeek();
  assert.deepEqual(readKeepWeek('2026-12-24', me), {});
  assert.equal(Object.keys(readKeepCards()).length, 3);
  clearKeep();
  assert.deepEqual(readKeepCards(), {});
});

test('the today action store feeds the record only while the flag is on', () => {
  setPicksOnce('today', '2026-12-24', { spread: 'today-3', cards }, null, me);
  assert.deepEqual(readKeepCards(), {});
  clearActions(); data.clear(); _setFlagsForTest({ v2Keep: true });
  setPicksOnce('today', '2026-12-24', { spread: 'today-3', cards }, null, me);
  setScene('today', '2026-12-24', { talk: { topic: 'work', past: [{ topic: 'rest' }] } }, null, me);
  assert.deepEqual(readKeepWeek('2026-12-24', me)['2026-12-24'], { topics: ['rest', 'work'], cards });
});

test('the end line does not call a card collected when the device did not store it', () => {
  _setFlagsForTest({ v2Keep: true });
  const el = () => ({ attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener() {} });
  const set = globalThis.localStorage.setItem;
  const realFetch = globalThis.fetch;
  globalThis.document = { createElement: el };
  globalThis.fetch = async () => ({ ok: false, status: 404 });
  const roles = () => keepResultNodes('2026-12-25', me).map(n => strictKeys(n.attrs, Object.keys(n.attrs), 'keepStore DOM attributes')['data-role']);
  try {
    setPicksOnce('today', '2026-12-25', { spread: 'today-3', cards }, null, me);
    assert.deepEqual(roles(), ['keep-line', 'keep-open']);
    globalThis.localStorage.setItem = () => { throw new Error('full'); };
    // Stored earlier: only the new count fails to save, the cards are still on the device.
    assert.deepEqual(roles(), ['keep-line', 'keep-open']);
    data.delete('lumi:keep:cards');
    clearKeep();
    assert.deepEqual(roles(), ['keep-unsaved', 'keep-open']);
    const pack = JSON.parse(readFileSync(new URL('../content/ko/_talk/keep.json', import.meta.url), 'utf8'));
    assert.equal(pack['end.unsaved'], '이 기기에 저장하지 못했어요.');
  } finally {
    globalThis.localStorage.setItem = set;
    globalThis.fetch = realFetch;
    delete globalThis.document;
  }
});

test('the sentence over the grid follows the mock', () => {
  const raw = JSON.parse(readFileSync(new URL('../content/ko/_talk/keep.json', import.meta.url), 'utf8'));
  const pack = strictKeys(raw, Object.keys(raw), 'keepStore: keep.ko');
  const copy = (key, values = {}) => Object.entries(values).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), pack[key]);
  const tarot = { 'tarot.emperor.display.name': '황제' };
  const old = { first: '2026-12-20', last: '2026-12-20', count: 1 };
  const now = { first: '2026-12-24', last: '2026-12-24', count: 1 };
  const say = (kept, today) => collectionSentence(copy, tarot, kept, today, '2026-12-24');
  assert.equal(say({}, []), pack['cards.empty']);
  assert.equal(say({ fool: now, emperor: now, moon: now }, cards), pack['cards.firstDay']);
  assert.equal(say({ fool: old, emperor: now }, ['fool', 'emperor']), '스물두 장 가운데 2장을 만나셨어요. 오늘은 「황제」 카드가 새로 들어왔어요.');
  assert.equal(say({ fool: old }, ['fool']), `스물두 장 가운데 1장을 만나셨어요. ${pack['cards.noneNew']}`);
  assert.equal(say({ fool: old }, []), '스물두 장 가운데 1장을 만나셨어요.');
});
