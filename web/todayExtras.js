// Small additions to the today talk (approved mock 2026-12-24 p2-today-extras), all behind v2TodayExtras.
// Dates decide what appears; nothing here reaches the engine seeds, the server or analytics.
import { hashSeed, rng } from '../engine/seed.js';
import { solarTermsOfYear } from '../engine/solarterms.js';
import { lunarToSolar } from '../engine/lunar.js';
import { lunarTableFor } from './lunarCalendar.js';

// The "lumi:" prefix puts it in the existing "delete my data" sweep.
export const EXTRAS_KEY = 'lumi:talk:extras';
export const DRAWER_THINGS = Object.freeze(['candy', 'key', 'letter']);
const EVENING_HOUR = 18;

const pad = value => String(value).padStart(2, '0');
const isoOf = (year, month, day) => `${year}-${pad(month)}-${pad(day)}`;
const dateOf = when => new Date(`${when}T00:00:00Z`);
export const weekday = when => dateOf(when).getUTCDay();
/** Two approved question sets take turns week by week, Monday to Sunday (1970-01-01 was a Thursday). */
export const weekSet = when => (Math.floor((dateOf(when).getTime() / 86400000 + 3) / 7) % 2 === 0 ? 'week' : 'week2');
export const localDate = now => isoOf(now.getFullYear(), now.getMonth() + 1, now.getDate());

/** @returns {number|null} index of the solar term that starts on this date, counted from the first of the year */
export function termOn(when) {
  const year = Number(when.slice(0, 4));
  const at = solarTermsOfYear(year).findIndex(term => isoOf(term.year, term.month, term.day) === when);
  return at < 0 ? null : at;
}

/** A lunar birth date is celebrated on the lunar day; a leap-month birth on the ordinary month. */
export function isBirthday(person, when) {
  if (!person?.birth) return false;
  const year = Number(when.slice(0, 4));
  const lunar = person.cal?.cal === 'lunar' ? person.cal.lunar : null;
  if (lunar) {
    const [, month, day] = lunar.split('-').map(Number);
    const table = lunarTableFor('KR');
    // The twelfth lunar month of last year falls in this year.
    return [year, year - 1].some(y => {
      let found = lunarToSolar(table, { y, m: month, d: day, leap: false });
      // A short month has no 30th day: the last day of the month stands in.
      if (found.status === 'invalid' && day === 30) found = lunarToSolar(table, { y, m: month, d: 29, leap: false });
      return found.status === 'ok' && found.dates.includes(when);
    });
  }
  const born = person.birth.slice(5);
  const leapYear = new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1;
  return when.slice(5) === (born === '02-29' && !leapYear ? '02-28' : born);
}

/** One special day at most: birthday, then the seventh visit, then a solar term. */
export function specialDay(person, when, visits) {
  if (isBirthday(person, when)) return { kind: 'birth' };
  if (visits.seventh === when) return { kind: 'seven' };
  const term = termOn(when);
  return term === null ? null : { kind: 'term', term };
}

/** The drawer opens on one date of each week (Monday to Sunday); visits are not counted. */
export function drawerThing(when) {
  const day = dateOf(when);
  const sinceMonday = (day.getUTCDay() + 6) % 7;
  day.setUTCDate(day.getUTCDate() - sinceMonday);
  const pick = (seed, size) => Math.floor(rng(hashSeed(seed))() * size);
  if (pick(`drawer-week:${day.toISOString().slice(0, 10)}`, 7) !== sinceMonday) return null;
  return DRAWER_THINGS[pick(`drawer:${when}`, DRAWER_THINGS.length)];
}

export function readExtras() {
  try {
    const saved = JSON.parse(localStorage.getItem(EXTRAS_KEY));
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch { return {}; }
}
function writeExtras(patch) {
  const next = { ...readExtras(), ...patch };
  try { localStorage.setItem(EXTRAS_KEY, JSON.stringify(next)); } catch { /* Storage blocked: nothing is remembered. */ }
  return next;
}

/** Counts visited days only: several visits in a day are one, and they need not be consecutive. */
export function noteVisit(when) {
  const saved = readExtras();
  if (saved.last === when) return saved;
  const days = (Number.isInteger(saved.days) ? saved.days : 0) + 1;
  return writeExtras(days === 7 ? { days, last: when, seventh: when } : { days, last: when });
}

export function notePick(when, self, now = new Date()) {
  writeExtras({ pick: { date: when, hour: now.getHours(), self } });
}

/** True once per day: in the evening, about a to-do picked earlier that day. */
export function takeEveningAsk(when, self, todo, now = new Date()) {
  const saved = readExtras();
  const pick = saved.pick;
  if (!todo || todo.date !== when || todo.self !== self || saved.eve === when) return false;
  if (!pick || pick.date !== when || pick.self !== self || !(pick.hour < EVENING_HOUR)) return false;
  if (localDate(now) !== when || now.getHours() < EVENING_HOUR) return false;
  writeExtras({ eve: when });
  return true;
}
