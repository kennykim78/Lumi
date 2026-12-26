// Background music (web/music.js, flag v2Music): when it starts, which piece, how it repeats and when it is quiet.
// Observes: sources on a stub AudioContext, the requested file names and the settings row markup.
// Does not observe: how it sounds, real decoding, or the press rule of a real browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { _setFlagsForTest, _resetFlags, flag } from './flags.js';
import { isMusicOn, setMusicOn, setSoundOn, clearSettings } from './settingsStore.js';
import { settingsHtml } from './screens/settings.js';
import { installMusic, leaveIntro, isQuietRoute, syncMusic, _resetMusicForTest, MUSIC_GAIN, MUSIC_LOOP, MUSIC_PAIR } from './music.js';

const sources = [], fetched = [], calls = [];
let context = null;
class Context {
  state = 'running';
  currentTime = 0;
  destination = {};
  constructor() { context = this; }
  resume() { this.state = 'running'; calls.push('resume'); return Promise.resolve(); }
  suspend() { this.state = 'suspended'; calls.push('suspend'); return Promise.resolve(); }
  decodeAudioData(name) { return Promise.resolve({ name }); }
  createBufferSource() {
    const source = { connect() {}, start(at) { this.startedAt = at; }, stop(at) { this.stoppedAt = at; } };
    sources.push(source);
    return source;
  }
  createGain() {
    const ramps = [];
    this.lastRamps = ramps;
    return { gain: { value: 0, setValueAtTime() {}, cancelScheduledValues() {}, linearRampToValueAtTime: v => ramps.push(v) }, connect() {} };
  }
}

const listeners = {};
const listen = (name, fn) => { (listeners[name] ??= []).push(fn); };
const fire = name => { for (const fn of listeners[name] ?? []) fn(); };
const settle = () => new Promise(resolve => setImmediate(resolve));
const heard = () => sources.filter(s => s.stoppedAt === undefined && !s.ended).map(s => s.buffer.name);

globalThis.AudioContext = Context;
globalThis.document = { hidden: false, addEventListener: listen };
globalThis.addEventListener = listen;
globalThis.location = { hash: '' };
globalThis.fetch = async url => {
  const name = String(url).split('/').pop();
  fetched.push(name);
  return { ok: true, arrayBuffer: async () => name };
};

function begin(t, flags = { v2Music: true }) {
  _setFlagsForTest(flags); clearSettings(); _resetMusicForTest();
  for (const name of Object.keys(listeners)) delete listeners[name];
  sources.length = fetched.length = calls.length = 0;
  document.hidden = false; location.hash = '';
  t.after(() => { _resetFlags(); clearSettings(); _resetMusicForTest(); });
  installMusic();
}

const TITLE = `title-${MUSIC_PAIR}.m4a`, BGM = `bgm-${MUSIC_PAIR}.m4a`;

test('off by default: no listener, no request', t => {
  assert.equal(flag('v2Music'), false);
  begin(t, {});
  assert.deepEqual(Object.keys(listeners), []);
  assert.deepEqual(fetched, []);
});

test('the first press on the intro plays the title once, the normal screens repeat the background piece', async t => {
  begin(t);
  assert.deepEqual(fetched, [], 'nothing is fetched before a press');
  fire('click'); await settle();
  assert.deepEqual(heard(), [TITLE]);
  assert.notEqual(sources[0].loop, true);
  assert.deepEqual(context.lastRamps, [MUSIC_GAIN]);
  leaveIntro(); await settle();
  assert.deepEqual(heard(), [BGM]);
  assert.equal(sources[1].loop, true);
  assert.deepEqual([sources[1].loopStart, sources[1].loopEnd], MUSIC_LOOP[MUSIC_PAIR]);
  fire('click'); fire('click'); await settle();
  assert.equal(sources.length, 2, 'later presses do not start a second one');
});

test('a title that ends on the intro is followed by the background piece', async t => {
  begin(t);
  fire('click'); await settle();
  sources[0].ended = true; sources[0].onended(); await settle();
  assert.deepEqual(heard(), [BGM]);
});

test('either settings row silences it, and turning it on again brings it back', async t => {
  begin(t); leaveIntro();
  fire('click'); await settle();
  for (const set of [setMusicOn, setSoundOn]) {
    set(false); await syncMusic();
    assert.deepEqual(heard(), []);
    set(true); await syncMusic();
    assert.deepEqual(heard(), [BGM]);
  }
});

test('switched off while the file is loading: it never starts', async t => {
  begin(t); leaveIntro();
  fire('click');
  setMusicOn(false); syncMusic(); await settle();
  assert.deepEqual(sources, []);
});

test('rooms are quiet, the other screens are not', async t => {
  for (const hash of ['#/party', '#/party/ab12', '#/board', '#/v2/room?id=3']) assert.equal(isQuietRoute(hash), true, hash);
  for (const hash of ['', '#/', '#/today?s=work', '#/v2/couple', '#/v2/board', '#/settings']) assert.equal(isQuietRoute(hash), false, hash);
  begin(t); leaveIntro();
  fire('click'); await settle();
  location.hash = '#/board'; fire('hashchange'); await settle();
  assert.deepEqual(heard(), []);
  location.hash = '#/'; fire('hashchange'); await settle();
  assert.deepEqual(heard(), [BGM]);
});

test('hidden holds the piece and coming back goes on with the same one', async t => {
  begin(t); leaveIntro();
  fire('click'); await settle();
  calls.length = 0;
  document.hidden = true; fire('visibilitychange'); await settle();
  document.hidden = false; fire('visibilitychange'); await settle();
  assert.deepEqual(calls, ['suspend', 'resume']);
  assert.equal(sources.length, 1);
  assert.deepEqual(heard(), [BGM]);
});

test('the row starts on, off is remembered, deleting data turns it on again', () => {
  clearSettings();
  assert.equal(isMusicOn(), true);
  setMusicOn(false);
  assert.equal(isMusicOn(), false);
  clearSettings();
  assert.equal(isMusicOn(), true);
  assert.doesNotMatch(settingsHtml({ soundOn: true }), /toggle-music/);
  assert.match(settingsHtml({ musicOn: true }), /data-act="toggle-music"[^>]* checked>/);
  assert.doesNotMatch(settingsHtml({ musicOn: false }), /data-act="toggle-music"[^>]* checked>/);
});
