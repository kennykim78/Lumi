// Season day tools (date rule) and the sound/vibration setting.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seasonToolFor, seasonScene } from './seasonTool.js';
import { isSoundOn, setSoundOn, clearSettings } from './settingsStore.js';
import { buzz, effect, unlockSound, SOUND_HZ } from './sound.js';
import { flag } from './flags.js';
import { settingsHtml } from './screens/settings.js';

test('porridge on the winter solstice, full moon on the first full moon, Korea only', () => {
  assert.equal(seasonToolFor('2027-12-22', 'KR'), 'bowl');
  assert.equal(seasonToolFor('2028-12-21', 'KR'), 'bowl');
  assert.equal(seasonToolFor('2027-02-21', 'KR'), 'moon');
  assert.equal(seasonToolFor('2028-02-10', 'KR'), 'moon');
  for (const day of ['2027-12-21', '2027-12-23', '2027-02-20', '2027-02-22', '2027-08-15']) {
    assert.equal(seasonToolFor(day, 'KR'), null, day);
  }
  assert.equal(seasonToolFor('2027-12-22', 'VN'), null);
});

test('both flags are off by default, and with the flag off the old vibration still runs', t => {
  assert.equal(flag('v2SeasonTool'), false);
  assert.equal(flag('v2Sound'), false);
  const buzzed = [];
  const before = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { vibrate: ms => buzzed.push(ms) } });
  t.after(() => { if (before) Object.defineProperty(globalThis, 'navigator', before); else delete globalThis.navigator; });
  setSoundOn(false);
  unlockSound(); effect(SOUND_HZ.die);
  assert.deepEqual(buzzed, [], 'no new vibration with the flag off');
  buzz(30);
  assert.deepEqual(buzzed, [30], 'the old vibration ignores a row nobody can see');
  clearSettings();
});

test('sound and vibration start on, off is remembered, deleting data turns it on again', () => {
  clearSettings();
  assert.equal(isSoundOn(), true);
  setSoundOn(false);
  assert.equal(isSoundOn(), false);
  setSoundOn(true);
  assert.equal(isSoundOn(), true);
  setSoundOn(false); clearSettings();
  assert.equal(isSoundOn(), true);
});

test('the settings row is drawn only when the caller passes a value (flag on)', () => {
  assert.doesNotMatch(settingsHtml({}), /toggle-sound/);
  assert.match(settingsHtml({ soundOn: true }), /data-act="toggle-sound"[^>]* checked>/);
  assert.doesNotMatch(settingsHtml({ soundOn: false }), /data-act="toggle-sound"[^>]* checked>/);
});

// The approved page shows the spoon and the jumping rice balls only: no splash drops.
test('the porridge bowl draws no splash drops', t => {
  const before = globalThis.document;
  globalThis.document = { createElement: () => ({ appendChild() {} }) };
  t.after(() => { globalThis.document = before; });
  const box = seasonScene('bowl');
  assert.match(box.innerHTML, /class="jump j1"/);
  assert.doesNotMatch(box.innerHTML, /class="drop"/);
});
