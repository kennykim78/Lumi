// Quiet background music, behind the flag v2Music (Kenny 12/26: calm music on the intro and the normal screens, off in settings).
// Intro = the title piece once, then the background piece; normal screens = the background piece, repeated.
// Quiet in a room (several phones side by side would play out of step), when the app is hidden, and when either
// settings row (music, or sound and vibration) is off. The files are fetched after the first press, never before.
import { flag } from './flags.js';
import { isMusicOn, isSoundOn } from './settingsStore.js';
import { audioContext, openAudio } from './sound.js';

/** 'a' or 'b': the pair Kenny picks. Only the picked files are in public/assets/sound. */
export const MUSIC_PAIR = 'a';
/** Repeat points from the maker's README. The last 2.25 s repeat the start, so the whole file must not be looped. */
export const MUSIC_LOOP = Object.freeze({ a: [2, 95.6], b: [2, 88.4] });
export const MUSIC_GAIN = 0.5;
const FADE = 1.5;

let stage = 'intro', playing = null, wanted = null, started = false, slept = false;
const loaded = new Map();

/** Rooms are looked at together, phone next to phone. */
export function isQuietRoute(hash = '') {
  const [first, second] = hash.replace(/^#/, '').split('?')[0].split('/').filter(Boolean);
  return first === 'party' || first === 'board' || (first === 'v2' && second === 'room');
}

const allowed = () => flag('v2Music') === true && isMusicOn() && isSoundOn()
  && !document.hidden && !isQuietRoute(globalThis.location?.hash);

function load(context, name) {
  if (!loaded.has(name)) {
    const url = new URL(`../public/assets/sound/${name}-${MUSIC_PAIR}.m4a`, import.meta.url);
    loaded.set(name, fetch(url)
      .then(answer => { if (!answer.ok) throw new Error('no music file'); return answer.arrayBuffer(); })
      .then(bytes => context.decodeAudioData(bytes))
      .catch(() => { loaded.delete(name); return null; })); // The next press tries again.
  }
  return loaded.get(name);
}

function fadeOut(context) {
  const old = playing;
  playing = null;
  if (!old) return;
  old.source.onended = null;
  const now = context.currentTime;
  old.gain.gain.cancelScheduledValues(now);
  old.gain.gain.setValueAtTime(old.gain.gain.value, now);
  old.gain.gain.linearRampToValueAtTime(0, now + FADE);
  old.source.stop(now + FADE);
}

/** Brings what is heard in line with the stage, the settings, the screen and the visibility. */
export async function syncMusic() {
  const context = audioContext();
  if (!context) return;
  // Hidden: onVisibility holds the audio clock, so the piece keeps its place.
  if (document.hidden) { wanted = null; return; }
  const name = allowed() ? (stage === 'intro' ? 'title' : 'bgm') : null;
  wanted = name;
  if (!name) { fadeOut(context); return; }
  if (playing?.name === name) return;
  const buffer = await load(context, name);
  // The person may have moved on, switched it off or hidden the app while the file was loading.
  if (!buffer || wanted !== name || playing?.name === name) return;
  fadeOut(context);
  const source = context.createBufferSource(), gain = context.createGain();
  source.buffer = buffer;
  if (name === 'bgm') { source.loop = true; [source.loopStart, source.loopEnd] = MUSIC_LOOP[MUSIC_PAIR]; }
  else source.onended = () => { playing = null; stage = 'normal'; syncMusic(); };
  gain.gain.setValueAtTime(0, context.currentTime);
  gain.gain.linearRampToValueAtTime(MUSIC_GAIN, context.currentTime + FADE);
  source.connect(gain); gain.connect(context.destination);
  source.start(0);
  playing = { name, source, gain };
}

function onPress() {
  if (!allowed()) return;
  openAudio();
  syncMusic();
}

function onVisibility() {
  const context = audioContext();
  if (!context) return;
  if (document.hidden) {
    if (context.state === 'running') { slept = true; context.suspend()?.catch?.(() => {}); }
  } else if (slept) {
    slept = false;
    context.resume()?.catch?.(() => {});
  }
  syncMusic();
}

/** Once at start. A browser lets sound begin only inside a press, so the first press starts it. */
export function installMusic() {
  if (started || flag('v2Music') !== true) return;
  started = true;
  document.addEventListener('click', onPress, true);
  document.addEventListener('keydown', onPress, true);
  document.addEventListener('visibilitychange', onVisibility);
  globalThis.addEventListener?.('hashchange', () => { syncMusic(); });
}

/** The intro is over (or there was none): the normal screens begin. */
export function leaveIntro() {
  stage = 'normal';
  syncMusic();
}

export function _resetMusicForTest() {
  stage = 'intro'; playing = null; wanted = null; started = false; slept = false; loaded.clear();
}
