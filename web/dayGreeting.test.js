import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { initI18n, t } from './i18nClient.js';
import { dayGreeting, GREETING_KEYS, SAJU_GREETING_KEYS } from './dayGreeting.js';
import { sajuGreeting, workDay } from './ui/workResultBlocks.js';

const load = file => JSON.parse(readFileSync(new URL(`../content/ko/_talk/${file}`, import.meta.url), 'utf8'));
const disk = name => load(`${name}-talk.json`);
const today = disk('today'), shared = load('work-days.json');
const daily = overall => ({ scores: { overall }, timeline: [{ slot: 'morning', score: 10 }, { slot: 'evening', score: 90 }] });

test('each school chat greets with the today chat sentences, word for word', () => {
  for (const name of ['class', 'project', 'schoolmate']) {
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

test('decide, focus and collab greet by the saju verdict, one line a day', () => {
  for (const name of ['decide', 'focus', 'collab']) {
    for (const key of GREETING_KEYS) assert.equal(disk(name)[key], undefined, `${name} ${key}`);
  }
  assert.equal(SAJU_GREETING_KEYS.length, 21);
  for (const key of SAJU_GREETING_KEYS) assert.ok(shared[key], key);
  const faces = { good: 'good', smooth: 'good', neutral: 'normal', caution: 'caution', hard: 'caution' };
  const person = { birth: '1988-07-02' };
  for (let day = 0; day < 8; day++) {
    const when = new Date(Date.UTC(2026, 11, 24 + day)).toISOString().slice(0, 10);
    const face = faces[workDay(person, when).day.band];
    assert.equal(sajuGreeting(shared, person, when), face ? shared[`hello.${face}.${day % 7}`] : null, when);
  }
});

test('no saju verdict and no birth date give no greeting', () => {
  assert.equal(sajuGreeting(shared, { birth: '1961-07-07' }, '2026-12-24'), null);
  assert.equal(sajuGreeting(shared, {}, '2026-12-24'), null);
});
