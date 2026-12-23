/**
 * Which of the five bases a result screen explains today. Ids only, no text.
 * Basis: yeona/result-replan-1223.md section 2 and appendix: (dayIndex + relation shift) mod 5.
 */
import { dayIndex } from '../engine/element.js';

/** 3 = month and year (pairs: energy given) · 4 = star sign (pairs: zodiac and star sign). */
export const RESULT_BASES = Object.freeze(['saju', 'elements', 'numbers', 'monthYear', 'star']);
export const BASIS_SHIFT = Object.freeze({ today: 0, friend: 1, work: 2, school: 4 });

/**
 * @param {string} date 'YYYY-MM-DD'
 * @param {'today'|'friend'|'work'|'school'} relation
 */
export function resultBasis(date, relation) {
  if (!Object.hasOwn(BASIS_SHIFT, relation)) throw new Error(`resultBasis: unknown relation '${relation}'`);
  const at = (dayIndex(date) + BASIS_SHIFT[relation]) % RESULT_BASES.length;
  const id = RESULT_BASES[(at + RESULT_BASES.length) % RESULT_BASES.length];
  if (!id) throw new Error(`resultBasis: bad date '${date}'`);
  return id;
}
