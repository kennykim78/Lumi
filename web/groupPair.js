// Presentation only. New seed namespace; no clock, persistence or engine mutations.
import { hashSeed, rng } from '../engine/seed.js';
import { relation } from '../engine/element.js';

const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];
const KEYS = [
  'title', 'pick', 'picked', 'start', 'skip', 'dice', 'roll', 'waiting', 'face',
  'topic', 'timerStart', 'seconds', 'stop', 'another', 'kinds', 'board', 'note',
  ...Array.from({ length: 6 }, (_, i) => `topic.${i}`),
  ...['generate', 'same', 'control', 'neutral'].map(r => `close.${r}`),
].map(key => `pair.${key}`);

export function pairPackReady(pack) {
  return !!pack && KEYS.every(key => typeof pack[key] === 'string' && pack[key].trim().length > 0);
}

/** Two member ids, sorted without mutating input. Faces use the friend's 0..5 convention. */
export function pairDice(pairId, when) {
  if (!Array.isArray(pairId) || pairId.length !== 2 || ![...pairId].every(id => typeof id === 'string' && id.trim()) || pairId[0] === pairId[1]) return null;
  if (typeof when !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(when)) return null;
  const [year, month, day] = when.split('-').map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  if (month < 1 || month > 12 || day < 1 || day > [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]) return null;
  const random = rng(hashSeed(`groupDice:${JSON.stringify([...pairId].sort())}:${when}`));
  return [Math.floor(random() * 6), Math.floor(random() * 6)];
}

/** Both dice contribute equally; six topics have six combinations each. */
export function pairTopic(faces) {
  if (!Array.isArray(faces) || faces.length !== 2 || ![...faces].every(n => Number.isInteger(n) && n >= 0 && n < 6)) return null;
  return `pair.topic.${(faces[0] + faces[1]) % 6}`;
}

export function closingKey(a, b) {
  return ELEMENTS.includes(a) && ELEMENTS.includes(b) ? `pair.close.${relation(a, b)}` : null;
}
