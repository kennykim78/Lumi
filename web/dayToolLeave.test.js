// While a day tool is moving Skip is off; leaving then makes no sound later.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { initI18n } from './i18nClient.js';
import { _setFlagsForTest } from './flags.js';
import { _resetV2Cache } from './v2Pack.js';
import { renderV2TodaySteps } from './screens/v2-today-steps.js';
import { readAction, setScene, _resetMemory } from './actionStore.js';
import { stampOf } from './selfStamp.js';

const flush = () => new Promise(resolve => setTimeout(resolve, 0));
const one = (root, cls) => root.find(node => node.className?.split(' ').includes(cls));

test('while the die rolls Skip is off, and leaving stops the sound and vibration', async ctx => {
  installEnv();
  const buzzed = [];
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { vibrate: ms => buzzed.push(ms) } });
  _resetMemory(); _resetV2Cache();
  await initI18n('ko', 'KR');
  _setFlagsForTest({ v2TodayTalk: true, v2Sound: true, v2Yut: false });
  const person = { birth: '1990-05-17', hour: 10 }, stamp = stampOf(person, person.cal);
  // The day's tool follows the day's numbers: take the first day that gets the die.
  let when, talk, host;
  for (let day = 1; day <= 28 && !(host && one(host, 'rc41-die')); day += 1) {
    when = `2027-01-${String(day).padStart(2, '0')}`;
    setScene('today', when, { talk: { step: 'tool' } }, null, stamp);
    const root = renderV2TodaySteps(person, when); await flush(); await flush();
    talk = one(root, 'v2-talk'); host = one(talk, 'v2-talk__tool');
  }
  assert.ok(host && one(host, 'rc41-die'), 'a die day');
  const act = one(talk, 'v2-step__act');
  ctx.mock.timers.enable({ apis: ['setTimeout'] });
  act.click();
  assert.equal(one(talk, 'v2-talk__skip-tool').disabled, true);
  host.isConnected = false; // this small DOM does not track it; a browser does
  ctx.mock.timers.tick(5000); ctx.mock.timers.reset();
  assert.equal(readAction('today', when, null, stamp).tool.opened, true, 'pressed means used');
  assert.deepEqual(buzzed, []);
});
