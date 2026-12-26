// Short sound and vibration for a card turning and the die stopping, and the drum of frame 112, behind the flag v2Sound.
// Approved page: drafts/2026-12-24-p4-season-sound.html (starts on; one row in settings).
// With the flag off nothing sounds and the older vibrations behave as before.
import { flag } from './flags.js';
import { isSoundOn } from './settingsStore.js';

export const SOUND_HZ = Object.freeze({ die: 800, card: 1100, drum: 180 });
/** The six delivered pieces (Kenny 12/26, answer 11). Peak about -6 dBFS, so the gain keeps them under the music. */
export const SOUND_FILES = Object.freeze({
  tap: 'fx-tap', card: 'fx-card-turn', die: 'fx-die-stop', drum: 'fx-drum-hit', result: 'fx-result', friend: 'fx-friend-joined',
});
export const SOUND_GAIN = 0.5, TAP_GAIN = 0.25;
const nameOf = hz => Object.keys(SOUND_HZ).find(name => SOUND_HZ[name] === hz);
const pieces = new Map(); // name -> decoded piece, or null while it is on its way
let played = 0, installed = false;
let audio = null;
/** The one audio context of the page (music.js plays on it too); null before the first press. */
export const audioContext = () => audio;
const chosenOff = () => flag('v2Sound') === true && !isSoundOn();
const enabled = () => flag('v2Sound') === true && isSoundOn();

/** Call inside a press: a browser only lets sound start there. */
export function unlockSound() {
  if (!enabled()) return;
  openAudio();
  if (audio) loadPieces(audio);
}

/** After the first press only, about 62 KB in all. A piece that fails is asked for again at the next press. */
function loadPieces(context) {
  if (typeof fetch !== 'function' || !context.decodeAudioData) return;
  for (const [name, file] of Object.entries(SOUND_FILES)) {
    if (pieces.has(name)) continue;
    pieces.set(name, null);
    fetch(new URL(`../public/assets/sound/${file}.m4a`, import.meta.url))
      .then(answer => { if (!answer.ok) throw new Error('no sound file'); return answer.arrayBuffer(); })
      .then(bytes => context.decodeAudioData(bytes))
      .then(piece => pieces.set(name, piece))
      .catch(() => pieces.delete(name));
  }
}

/** Plays a piece by its name in SOUND_FILES. False = nothing was heard (off, hidden, or not loaded yet). */
export function playSound(name) {
  if (!enabled() || !audio || !pieces.get(name) || globalThis.document?.hidden) return false;
  try {
    const source = audio.createBufferSource(), gain = audio.createGain();
    source.buffer = pieces.get(name); gain.gain.value = name === 'tap' ? TAP_GAIN : SOUND_GAIN;
    source.connect(gain); gain.connect(audio.destination);
    source.start();
    played++;
    return true;
  } catch { return false; }
}

const PRESSABLE = 'button, a[href], summary, label, [role="button"], input[type="checkbox"], input[type="radio"]';

/** Once at start. A press on a control taps, unless that press made a sound of its own.
 *  Never at night in the mafia game: with all eyes shut the tap would tell who is choosing. */
export function installTapSound() {
  if (installed || flag('v2Sound') !== true || !globalThis.document?.addEventListener) return;
  installed = true;
  document.addEventListener('click', event => {
    unlockSound();
    const control = event.target?.closest?.(PRESSABLE);
    if (!control || control.closest('.phone--night')) return;
    const before = played;
    setTimeout(() => { if (played === before) playSound('tap'); }, 0);
  }, true);
}

/** For a waiting room: give it each member list. The first list is only remembered; a new id after it sounds once. */
export function friendJoinSound() {
  let known = null;
  return members => {
    const ids = members.map(member => member?.id);
    if (known && ids.some(id => !known.has(id))) playSound('friend');
    known = new Set(ids);
  };
}

/** The same without the sound row, for a caller that has checked its own setting. */
export function openAudio() {
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Context || globalThis.navigator?.userActivation?.hasBeenActive === false) return;
  try {
    audio ??= new Context();
    if (audio.state !== 'running') audio.resume()?.catch?.(() => {});
  } catch { /* No audio on this device. */ }
}

/** A vibration the app already had (note box, cookie) and the new ones: the settings row turns them all off. */
export function buzz(ms = 30) {
  if (!chosenOff()) globalThis.navigator?.vibrate?.(ms);
}

/** The delivered piece of that place; the earlier short tone while the file is not there. */
export function effect(hz, { seconds = 0.04, vibrate = true } = {}) {
  if (!enabled()) return;
  if (vibrate && globalThis.navigator?.userActivation?.hasBeenActive !== false) buzz(30);
  if (!audio || playSound(nameOf(hz))) return;
  try {
    played++;
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    oscillator.frequency.value = hz; gain.gain.value = 0.08;
    oscillator.connect(gain); gain.connect(audio.destination);
    oscillator.start(); oscillator.stop(audio.currentTime + seconds);
  } catch { /* No audio on this device. */ }
}

/** One stick hit of the drawn drum (play.css .st1/.st2: .36s apart). No vibration: a buzz every beat was not asked for. */
export const DRUM_BEAT_MS = 360;

/** Beats until the screen changes: the timer belongs to the screen. */
export function drumRoll(screen) {
  unlockSound();
  if (!enabled() || !audio) return;
  const beat = () => effect(SOUND_HZ.drum, { seconds: 0.09, vibrate: false });
  beat();
  screen.every(beat, DRUM_BEAT_MS);
}
