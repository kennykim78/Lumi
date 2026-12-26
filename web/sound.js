// Short sound and vibration for a card turning and the die stopping, and the drum of frame 112, behind the flag v2Sound.
// Approved page: drafts/2026-12-24-p4-season-sound.html (starts on; one row in settings).
// With the flag off nothing sounds and the older vibrations behave as before.
import { flag } from './flags.js';
import { isSoundOn } from './settingsStore.js';

export const SOUND_HZ = Object.freeze({ die: 800, card: 1100, drum: 180 });
let audio = null;
/** The one audio context of the page (music.js plays on it too); null before the first press. */
export const audioContext = () => audio;
const chosenOff = () => flag('v2Sound') === true && !isSoundOn();
const enabled = () => flag('v2Sound') === true && isSoundOn();

/** Call inside a press: a browser only lets sound start there. */
export function unlockSound() {
  if (enabled()) openAudio();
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

/** The same tone maker as web/play/screens/bomb.js. */
export function effect(hz, { seconds = 0.04, vibrate = true } = {}) {
  if (!enabled()) return;
  if (vibrate && globalThis.navigator?.userActivation?.hasBeenActive !== false) buzz(30);
  if (!audio) return;
  try {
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
