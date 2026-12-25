// Frame 112 (mafia drum): a sound at each stick hit of the drawn motion (Kenny 12/25).
// Observes: oscillators on a stub AudioContext, the timer the screen registers, and the stick rules in play.css.
// Does not observe: how it sounds on a phone, or the drift between the CSS motion and the timer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { _setFlagsForTest, _resetFlags } from './flags.js';
import { setSoundOn, clearSettings } from './settingsStore.js';
import { DRUM_BEAT_MS, SOUND_HZ } from './sound.js';
import { showDrum } from './play/screens/drum.js';

const tones = [], buzzed = [];
class Context {
  state = 'running';
  currentTime = 0;
  destination = {};
  createOscillator() {
    const tone = { frequency: {}, connect() {}, start() {}, stop(at) { tones.push([tone.frequency.value, at]); } };
    return tone;
  }
  createGain() { return { gain: {}, connect() {} }; }
}
globalThis.AudioContext = Context;
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { vibrate: ms => buzzed.push(ms) } });

const node = () => ({ setAttribute() {}, appendChild() {}, addEventListener() {} });
function paintDrum() {
  const timers = [];
  const screen = { every: (fn, ms) => timers.push({ fn, ms }) };
  const shell = { show: ({ paint }) => paint(node(), node(), screen), current: screen };
  const items = ['drum.head', 'drum.art'].map(key => ({ key, text: key }));
  showDrum({ shell, pack: { buckets: { all: { items } } }, title: 't', line: 'l', openLabel: 'o', onOpen() {}, doc: { createElement: node } });
  return timers;
}

test('the beat is the hit of the drawn sticks: two sticks, .36s apart', () => {
  const css = readFileSync(new URL('../public/assets/play.css', import.meta.url), 'utf8');
  assert.match(css, /\.st1 \{[^}]*play-stick \.36s ease-in-out infinite alternate/);
  assert.match(css, /\.st2 \{[^}]*play-stick2 \.36s ease-in-out -\.36s infinite alternate/);
  assert.equal(DRUM_BEAT_MS, 360);
});

test('the drum screen beats at once and then every .36s, without vibrating', t => {
  _setFlagsForTest({ v2Sound: true }); clearSettings(); t.after(_resetFlags);
  tones.length = buzzed.length = 0;
  const timers = paintDrum();
  assert.deepEqual(tones, [[SOUND_HZ.drum, 0.09]]);
  assert.deepEqual(timers.map(timer => timer.ms), [360]);
  timers[0].fn(); timers[0].fn();
  assert.equal(tones.length, 3);
  assert.deepEqual(buzzed, []);
});

test('sound off in settings, or the flag off: no tone, no timer, no vibration', t => {
  t.after(() => { _resetFlags(); clearSettings(); });
  for (const [flagOn, soundOn] of [[true, false], [false, true]]) {
    _setFlagsForTest({ v2Sound: flagOn }); setSoundOn(soundOn);
    tones.length = buzzed.length = 0;
    assert.deepEqual(paintDrum(), []);
    assert.deepEqual([tones, buzzed], [[], []]);
  }
});
