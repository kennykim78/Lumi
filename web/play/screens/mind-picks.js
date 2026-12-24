/* The pictures of the answers of 내 마음 맞히기 (frames 7 and 152), put together from the drawings of the
 * approved mockup (2026-12-22_mock-group.html). A question has pictures only when each of its four answers
 * has a fitting drawing of its own; the others keep their words. Keys are "bucket:n", in option order. */
import { answers } from '../art/mind.js';
import { smallArt } from './ideal-type-art.js';

const SIZE = 52;
/* The hot-air balloon of the mockup, the one drawing here that no other sheet of the app has. */
const BALLOON = `<svg viewBox="0 0 48 48" width="${SIZE}" height="${SIZE}" aria-hidden="true">`
  + '<path d="M8 19a16 16 0 0 1 32 0q0 8-9 14H17q-9-6-9-14Z" fill="var(--mascot-heart-body)"/>'
  + '<path d="M17 19a7 16 0 0 1 14 0q0 8-4 14h-6q-4-6-4-14Z" fill="var(--wood)"/>'
  + '<rect x="17" y="37" width="14" height="9" rx="3" fill="var(--wood-dark)"/></svg>';

const PICKS = {
  'inner:6': ['bowl', 'bed', 'bubble', 'steps'],
  'inner:21': ['bubble', 'bowl', 'laugh', 'music'],
  'seen:4': ['map', 'bowl', 'camera', 'bed'],
  'if:4': ['phone', 'bed', 'ramen', 'friends'],
  'if:19': ['bread', 'bed', 'ear', 'dog'],
  'if:54': ['bowl', 'mic', 'steps', 'tv'],
  'if:62': ['tv', 'camera', 'friends', 'bed'],
  'if:70': ['bed', 'friends', 'book', 'star'],
  'if:79': ['leaf', 'note', 'cat', 'bed'],
  'likes:21': ['chicken', 'ramen', 'stew', 'bed'],
  'romance:3': ['balloon', 'tv', 'bowl', 'leaf'],
  'romance:43': ['bowl', 'bubble', 'friends', 'laugh'],
  'close:1': ['stew', 'wallet', 'friends', 'thought'],
  'close:19': ['thought', 'bubble', 'fries', 'tv'],
};
export const PICK_KEYS = Object.freeze(Object.keys(PICKS));

/** The four pictures of a question, or null when it has none. */
export const answerPictures = (bucket, n) => answers(bucket, n)
  ?? PICKS[`${bucket}:${n}`]?.map(name => (name === 'balloon' ? BALLOON : smallArt(name, SIZE))) ?? null;
