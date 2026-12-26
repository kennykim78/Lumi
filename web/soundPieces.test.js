// The six delivered sound pieces (web/sound.js, flag v2Sound): what plays, when nothing plays, and the tone kept as fallback.
// Observes: sources and oscillators on a stub AudioContext, the requested files, and that each file is in the repository.
// Does not observe: how it sounds, real decoding, or the press rule of a real browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { _setFlagsForTest, _resetFlags } from './flags.js';
import { setSoundOn, clearSettings } from './settingsStore.js';
import { SOUND_FILES, SOUND_HZ, effect, friendJoinSound, installTapSound, playSound, unlockSound } from './sound.js';

const heard = [], tones = [], fetched = [], listeners = [];
const gain = () => ({ gain: {}, connect() {} });
globalThis.AudioContext = class {
  state = 'running';
  currentTime = 0;
  destination = {};
  decodeAudioData(name) { return Promise.resolve({ name }); }
  createBufferSource() { return { connect() {}, start() { heard.push(this.buffer.name); } }; }
  createOscillator() { return { frequency: {}, connect() {}, start() { tones.push(this.frequency.value); }, stop() {} }; }
  createGain() { return gain(); }
};
globalThis.document = { hidden: false, addEventListener: (name, fn, capture) => listeners.push({ name, fn, capture }) };
let online = false;
globalThis.fetch = async url => {
  const name = String(url).split('/').pop().replace('.m4a', '');
  fetched.push(name);
  return { ok: online, arrayBuffer: async () => name };
};
const settle = () => new Promise(resolve => setTimeout(resolve, 5));
const press = async ({ night = false, control = true, during = () => {} } = {}) => {
  const node = { closest: selector => (selector === '.phone--night' ? (night ? {} : null) : (control ? node : null)) };
  listeners.forEach(({ fn }) => fn({ target: node }));
  during();
  await settle();
};
function on(t) {
  _setFlagsForTest({ v2Sound: true }); clearSettings();
  heard.length = tones.length = 0; document.hidden = false;
  t.after(() => { _resetFlags(); clearSettings(); });
}

test('every named piece is in the repository and stays small', () => {
  for (const file of Object.values(SOUND_FILES)) {
    const { size } = statSync(new URL(`../public/assets/sound/${file}.m4a`, import.meta.url));
    assert.ok(size > 1000 && size < 30 * 1024, file);
  }
});

test('flag off: no listener, no request', () => {
  installTapSound(); unlockSound();
  assert.deepEqual([listeners, fetched], [[], []]);
});

test('while the file is missing the earlier tone sounds, and the next press asks again', async t => {
  on(t);
  unlockSound(); await settle();
  assert.deepEqual(fetched, Object.values(SOUND_FILES));
  effect(SOUND_HZ.die);
  assert.deepEqual([tones, heard], [[SOUND_HZ.die], []]);
  assert.equal(playSound('result'), false);
  online = true; unlockSound(); await settle();
  assert.equal(fetched.length, 12);
  unlockSound(); await settle();
  assert.equal(fetched.length, 12, 'loaded once');
});

test('card, die and drum play their piece and no tone', t => {
  on(t);
  for (const name of ['card', 'die', 'drum']) effect(SOUND_HZ[name]);
  assert.deepEqual([heard, tones], [['fx-card-turn', 'fx-die-stop', 'fx-drum-hit'], []]);
});

test('a press on a control taps; not on empty space, not at night, not on top of another sound', async t => {
  on(t); installTapSound(); installTapSound();
  assert.equal(listeners.length, 1);
  await press();
  assert.deepEqual(heard, ['fx-tap']);
  await press({ control: false }); await press({ night: true });
  assert.deepEqual(heard, ['fx-tap']);
  await press({ during: () => effect(SOUND_HZ.card) });
  assert.deepEqual(heard, ['fx-tap', 'fx-card-turn']);
});

test('settings row off or the app hidden: silence', async t => {
  on(t);
  document.hidden = true; playSound('result');
  document.hidden = false; setSoundOn(false);
  playSound('result'); effect(SOUND_HZ.die); await press();
  assert.deepEqual([heard, tones], [[], []]);
});

test('a friend sounds on arrival only: not the first list, a repeat or a departure', t => {
  on(t);
  const hear = friendJoinSound(), list = (...ids) => ids.map(id => ({ id }));
  hear(list('a', 'b')); hear(list('a', 'b')); hear(list('a'));
  assert.deepEqual(heard, []);
  hear(list('a', 'c', 'd'));
  assert.deepEqual(heard, ['fx-friend-joined']);
});
