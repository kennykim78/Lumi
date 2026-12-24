/**
 * P3 "keep and share": the card collection and the 7-day record. Both stay on this device.
 *
 * Basis: frozen mock approved-mocks/2026-12-24-p3-keep-share.html.
 * - Only the three cards of today's fortune are collected; a card counts once per date.
 * - The 7-day record holds the topics and cards of today and the six days before. Older days are erased.
 * - A changed birth date clears the 7-day record and keeps the collection.
 * Keys: lumi:keep:cards = { id: { first, last, count, shown? } }, lumi:keep:week = { self, days }.
 */
import { dayIndex } from '../engine/element.js';
import { stampOf } from './selfStamp.js';
import { flag } from './flags.js';
import { getLanguage } from './i18nClient.js';

const CARDS_KEY = 'lumi:keep:cards';
const WEEK_KEY = 'lumi:keep:week';
export const WEEK_DAYS = 7;

/** A keep flag counts in Korean only: the privacy sentence that covers it exists only in Korean. */
export const keepOn = name => flag(name) === true && getLanguage() === 'ko';

/** Process-lifetime fallback for a blocked storage. */
let _memory = new Map();

function safeStorage() {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}

function read(key) {
  let raw = _memory.get(key);
  if (raw === undefined) {
    try { raw = safeStorage()?.getItem(key); } catch { raw = null; }
  }
  if (raw == null) return {};
  try {
    const value = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}

function writeCards(value) {
  const raw = JSON.stringify(value);
  const store = safeStorage();
  try { if (store) { store.setItem(CARDS_KEY, raw); _memory.delete(CARDS_KEY); return; } } catch { /* full or blocked */ }
  _memory.set(CARDS_KEY, raw);
}

function writeWeek(value) {
  const raw = JSON.stringify(value);
  const store = safeStorage();
  try { if (store) { store.setItem(WEEK_KEY, raw); _memory.delete(WEEK_KEY); return; } } catch { /* full or blocked */ }
  _memory.set(WEEK_KEY, raw);
}

/** The stored days that are still inside the window ending on `when`. */
function freshDays(days, when) {
  const today = dayIndex(when);
  return Object.fromEntries(Object.entries(days || {}).filter(([date]) => {
    const age = today - dayIndex(date);
    return age >= 0 && age < WEEK_DAYS; // a day ahead of the phone clock goes too
  }));
}

/** The 7-day record of this person, pruned. A birth date entered for the first time keeps the record. */
function currentWeek(when, self) {
  const stored = read(WEEK_KEY);
  const sameSelf = stored.self === self || (stored.self === stampOf({}) && self !== stampOf({}));
  const days = sameSelf ? freshDays(stored.days, when) : {};
  const week = { self: self, days };
  if (stored.days && JSON.stringify(week) !== JSON.stringify(stored)) writeWeek(week);
  return week;
}

/** Erases the days that fell out of the window (topics are kept for 7 days only). */
export function pruneKeepWeek(when) {
  const stored = read(WEEK_KEY);
  if (!stored.days) return;
  const days = freshDays(stored.days, when);
  if (Object.keys(days).length !== Object.keys(stored.days).length) writeWeek({ self: stored.self, days });
}

/** Adds today's cards and topics. Calling it again with the same values changes nothing. */
export function recordKeep(when, { cards = [], topics = [] }, self) {
  if (!cards.length && !topics.length) return;
  const week = currentWeek(when, self);
  const day = week.days[when] || { topics: [], cards: [] };
  const next = {
    topics: [...new Set([...day.topics, ...topics])],
    cards: cards.length ? [...cards] : day.cards,
  };
  if (JSON.stringify(next) !== JSON.stringify(week.days[when])) writeWeek({ self: week.self, days: { ...week.days, [when]: next } });
  if (!cards.length) return;
  const kept = read(CARDS_KEY);
  let changed = false;
  for (const id of cards) {
    const card = kept[id];
    if (card?.last === when) continue;
    kept[id] = card ? { ...card, last: when, count: card.count + 1 } : { first: when, last: when, count: 1 };
    changed = true;
  }
  if (changed) writeCards(kept);
}

/** Reads the cards and topics out of a today action state and records them. */
export function recordTodayState(when, state, self) {
  const talk = state?.talk;
  const topics = [...(talk?.past || []).map(round => round?.topic), talk?.topic].filter(Boolean);
  recordKeep(when, { cards: state?.picks?.cards || [], topics }, self);
}

/** The collection: card id to { first, last, count }. */
export function readKeepCards() { return read(CARDS_KEY); }

/** True only when the device itself holds every one of these cards (memory does not count). */
export function isKeptOnDevice(ids) {
  try {
    const stored = JSON.parse(safeStorage().getItem(CARDS_KEY));
    return ids.every(id => !!stored[id]);
  } catch { return false; }
}

/** The 7-day window ending on `when`: date to { topics, cards }. */
export function readKeepWeek(when, self) { return currentWeek(when, self).days; }

/** The new-card turn plays once per card. */
export function markKeepShown(ids) {
  const kept = read(CARDS_KEY);
  for (const id of ids) if (kept[id]) kept[id].shown = true;
  writeCards(kept);
}

/** "고른 대답 지우기": the 7-day record only. */
export function clearKeepWeek() {
  _memory.delete(WEEK_KEY);
  try { safeStorage()?.removeItem(WEEK_KEY); } catch { /* blocked */ }
}

/** "내 데이터 삭제": the collection and the 7-day record. */
export function clearKeep() {
  _memory = new Map();
  const store = safeStorage();
  try { store?.removeItem(CARDS_KEY); store?.removeItem(WEEK_KEY); } catch { /* blocked */ }
}
