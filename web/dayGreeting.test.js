import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { initI18n, t } from './i18nClient.js';
import { dayGreeting, GREETING_KEYS } from './dayGreeting.js';

const disk = name => JSON.parse(readFileSync(new URL(`../content/ko/_talk/${name}-talk.json`, import.meta.url), 'utf8'));
const today = disk('today');
const daily = overall => ({ scores: { overall }, timeline: [{ slot: 'morning', score: 10 }, { slot: 'evening', score: 90 }] });

test('each chat greets with the today chat sentences, word for word', () => {
  for (const name of ['decide', 'focus', 'class', 'project', 'schoolmate', 'collab']) {
    const pack = disk(name);
    assert.equal(pack.opening, undefined, name);
    for (const key of GREETING_KEYS) assert.equal(pack[key], today[key], `${name} ${key}`);
  }
});

test('the greeting follows the day score, its best time and the date', async () => {
  installEnv();
  await initI18n('ko');
  const slot = t('today.slot.evening');
  const say = key => today[key].replace('{slot}', slot);
  const days = ['2026-12-23', '2026-12-24', '2026-12-25'];
  for (const [score, band] of [[90, 'good'], [50, 'mid'], [10, 'caution']]) {
    const seen = days.map(when => dayGreeting(today, when, daily(score)));
    assert.deepEqual([...seen].sort(), ['', '.w2', '.w3'].map(end => say(`opening.${band}${end}`)).sort(), band);
  }
  assert.equal(dayGreeting(today, days[0], undefined), null);
});
