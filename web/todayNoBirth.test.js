// Today's reading without a birth date: never blocked, die before the cards, no made-up score,
// and a birth date entered later keeps the cards and the die.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { todayShell } from './todayShell.js';
import { talkRules, restoreTalk } from './todayTalk.js';
import { appendTodayPick, readAction, setScene } from './actionStore.js';
import { selfStamp, stampOf } from './selfStamp.js';
import { setSelfBirthHour } from './identity.js';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};

const when = '2026-12-23';
const nobody = { anonId: 'anon-test-1' };
const born = { birth: '1990-05-17' };
const pack = JSON.parse(readFileSync(new URL('../content/ko/_talk/today-talk.json', import.meta.url), 'utf8'));
const daily = { noScore: true, timeline: ['morning', 'afternoon', 'evening', 'night'].map(slot => ({ slot })) };

test('the talk route opens without a birth date only when the birthless talk is on', () => {
  assert.equal(todayShell({}, false), 'v1');
  assert.equal(todayShell({}, false, true), 'v2');
  assert.equal(todayShell({ s: 'bored' }, false, true), 'v2');
  assert.equal(todayShell({ s: 'work' }, false, true), 'v1');
});

test('without a birth date every sentence key exists and none speaks of a score', () => {
  for (const topic of [null, 'people', 'work', 'money', 'body', 'rest']) {
    for (const size of [null, 1, 3, 5]) {
      const model = talkRules({ topic, size, slot: 'evening', tone: 'gentle' }, daily);
      for (const key of [model.opening, model.answer, model.size, model.unchanged, model.join, model.last, model.obstacle, 'nobirth.slot', 'nobirth.toolAsk', 'nobirth.toolTry', 'nobirth.toolLater']) {
        assert.equal(typeof pack[key], 'string', key);
        // Only the opening may name the score, to say it needs a birth date.
        if (key !== model.opening && !key.startsWith('join.')) assert.doesNotMatch(pack[key], /점수|[0-9]+점/, key);
      }
      // No day verdict: no face, and only the advice sentences that claim none.
      assert.equal(model.face, undefined);
      assert.equal(model.answer, topic ? `answer.${topic}.mid` : 'nobirth.day');
      assert.equal(model.band, null);
    }
  }
  assert.equal(restoreTalk({ step: 'result', scoreless: true }, { picks: {} }, null, daily.timeline).scoreless, true);
});

test('a birth hour saved without a date does not restart the day', () => {
  const day = '2026-12-24';
  setScene('today', day, { tool: { id: 'dice', opened: true } }, null, stampOf(nobody, undefined));
  for (const slot of [1, 4, 6]) appendTodayPick(nobody, day, slot);
  setSelfBirthHour(9);
  assert.equal(selfStamp(), stampOf(nobody, undefined));
  const seen = readAction('today', day); // home reads with the device stamp
  assert.equal(seen.tool.opened, true);
  assert.equal(seen.picks.cards.length, 3);
  assert.deepEqual(readAction('today', day, null, stampOf(nobody, undefined)).picks, seen.picks);
});

test('a birth date entered later keeps the three cards and the rolled die', () => {
  const before = stampOf(nobody, undefined);
  setScene('today', when, { tool: { id: 'dice', opened: true } }, null, before);
  for (const slot of [2, 0, 5]) appendTodayPick(nobody, when, slot);
  const picks = readAction('today', when, null, before).picks;
  assert.equal(picks.cards.length, 3);
  assert.equal(picks.deck, `a:${nobody.anonId}`);
  const after = readAction('today', when, null, stampOf(born, undefined));
  assert.deepEqual(after.picks, picks);
  assert.equal(after.tool.opened, true);
  // Another birth date is still a different person: nothing is carried over.
  assert.equal(readAction('today', when, null, stampOf({ birth: '1985-01-02' }, undefined)).picks, null);
});
