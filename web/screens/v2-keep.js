// P3 screens: card collection, one card, and the two parts added at the end of the today result.
// Basis: frozen mock approved-mocks/2026-12-24-p3-keep-share.html (flag v2Keep; code default false).
// Words follow the screen language, like the other talk packs. Records are read from web/keepStore.js and stay on the device.

import { backTo } from '../backTo.js';
import { t, getLanguage } from '../i18nClient.js';
import { v2ArtImage } from '../flags.js';
import { Mascot } from '../ui/mascot.js';
import { cardImage, cardBack } from '../rc41Cards.js';
import { CARD_COPY_KEYS } from '../rc41CopyKeys.js';
import { MAJOR_IDS } from '../../engine/tarot2/ontology.js';
import { loadKeepPack, loadTalkPack, loadV2Pack } from '../v2Pack.js';
import { animateCharts } from '../ui/chartMotion.js';
import { cardNameKey } from '../v2StepKeys.js';
import { selfStamp } from '../selfStamp.js';
import { readAction } from '../actionStore.js';
import { copyToClipboard } from '../ui/ActionMentCard.js';
import { readKeepCards, readKeepWeek, recordTodayState, markKeepShown, keepOn, isKeptOnDevice } from '../keepStore.js';
import { ensureV2Styles } from './v2-skeleton-bits.js';
import { KEEP_CARDS_HASH, KEEP_SEND_HASH, KEEP_WEEK_HASH } from './v2-door.js';
import { isStorageBlocked } from '../identity.js';

export const V2_KEEP_FLAG = 'v2Keep';
export const CARDS_HASH = KEEP_CARDS_HASH;
export const V2_SAME_QUESTION_FLAG = 'v2SameQuestion';
const TODAY_HASH = '#/today';

const node = (tag, cls = '', text = '') => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  return el;
};
const fill = (text, values = {}) => Object.entries(values).reduce((out, [name, value]) => out.replaceAll(`{${name}}`, String(value)), text);
const words = pack => (key, values) => {
  if (typeof pack[key] !== 'string') throw new Error(`v2-keep: pack key missing '${key}'`);
  return fill(pack[key], values);
};
const press = (text, cls, onClick) => {
  const button = node('button', cls, text);
  button.setAttribute('type', 'button');
  button.addEventListener('click', onClick);
  return button;
};
const go = hash => () => { location.hash = hash; };

function ensureKeepStyles() {
  ensureV2Styles();
  if (!document.head || document.querySelector('link[data-v2-keep]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.setAttribute('data-v2-keep', '');
  link.href = new URL('../../public/assets/v2-keep.css', import.meta.url).href;
  document.head.appendChild(link);
}

/** The talk-style frame: top bar with a back mark and a title, then the body. */
function frame(titleKey, backHash, draw) {
  ensureKeepStyles();
  const root = node('section', 'v2-steps v2-steps--today');
  const screen = node('section', 'v2-talk v2-keep');
  root.appendChild(screen);
  const load = () => {
    root.ready = Promise.all([loadKeepPack(), loadV2Pack('tarot')]).then(([pack, tarot]) => {
      screen.textContent = '';
      const bar = node('div', 'v2-talk__bar');
      const back = press(t('v2steps.back'), 'p3-back', () => backTo(backHash));
      const chat = node('div', 'v2-talk__chat');
      if (!pack || !tarot) {
        back.setAttribute('aria-label', t('common.back'));
        bar.appendChild(back);
        chat.append(node('p', 'v2-talk__fine', t('boot.loadFailed')), press(t('common.retry'), 'btn btn--line', load));
        screen.append(bar, chat);
        return;
      }
      const copy = words(pack);
      back.setAttribute('aria-label', copy('back'));
      bar.append(back, node('h2', 'v2-talk__title', copy(titleKey)));
      screen.append(bar, chat);
      return draw(chat, copy, tarot);
    });
  };
  load();
  return root;
}

function bubble(text) {
  const row = node('div', 'v2-talk__bubble');
  row.appendChild(Mascot({ kind: 'cloud', size: 40, label: t('v2talk.yeona') }));
  row.appendChild(node('p', 't-body', text));
  return row;
}

function nameOf(tarot, id) {
  const name = tarot[cardNameKey(id)];
  if (typeof name !== 'string') throw new Error(`v2-keep: pack key missing '${cardNameKey(id)}'`);
  return name;
}

/** The back of a card not yet met: the same art as the deck. */
function unmetFace() {
  const face = node('span', 'p3-face');
  face.appendChild(v2ArtImage('card-b.svg', 159) || cardBack());
  return face;
}

function monthDay(copy, date) {
  const [, month, day] = date.split('-');
  return copy('date.monthDay', { month: Number(month), day: Number(day) });
}

/** The sentence over the grid. */
export function collectionSentence(copy, tarot, kept, todayCards, when) {
  const met = MAJOR_IDS.filter(id => kept[id]);
  if (!met.length) return copy('cards.empty');
  if (met.length === MAJOR_IDS.length) return copy('cards.all');
  const count = copy('cards.count', { count: met.length });
  if (!todayCards.length) return count;
  if (met.every(id => kept[id].first === when)) return copy('cards.firstDay');
  const added = todayCards.filter(id => kept[id]?.first === when);
  if (!added.length) return `${count} ${copy('cards.noneNew')}`;
  const names = added.map(id => copy('cards.newName', { name: nameOf(tarot, id) })).join(', ');
  return `${count} ${copy('cards.newToday', { names })}`;
}

function drawGrid(chat, copy, tarot, when) {
  const self = selfStamp();
  const todayCards = readKeepWeek(when, self)[when]?.cards || [];
  const kept = readKeepCards();
  const met = MAJOR_IDS.filter(id => kept[id]);
  chat.appendChild(bubble(collectionSentence(copy, tarot, kept, todayCards, when)));
  if (!met.length) chat.appendChild(press(copy('cards.pick'), 'btn btn--primary', go(TODAY_HASH)));
  else chat.appendChild(node('p', 'v2-talk__hint', copy('cards.hint')));
  const grid = node('ul', 'p3-grid is-first');
  const turned = [];
  for (const id of MAJOR_IDS) {
    const item = node('li');
    grid.appendChild(item);
    const card = kept[id];
    if (!card) {
      const none = node('div', 'p3-none');
      none.append(unmetFace(), node('small', '', copy('cards.unmet')));
      item.appendChild(none);
      continue;
    }
    const isNew = card.first === when;
    const button = press('', '', go(`${CARDS_HASH}?c=${id}`));
    button.setAttribute('data-new', String(isNew));
    const image = cardImage(id, '', false);
    button.append(image, node('b', '', nameOf(tarot, id)), node('small', '', isNew ? copy('cards.todayNew') : copy('cards.times', { count: card.count })));
    // The turn plays the first time a new card is seen.
    if (isNew && !card.shown) {
      button.setAttribute('data-turn', 'true');
      button.style.setProperty('--n', String(turned.length));
      turned.push(id);
    }
    item.appendChild(button);
  }
  chat.appendChild(grid);
  if (turned.length) markKeepShown(turned);
  chat.appendChild(press(copy('cards.week'), 'btn btn--line', go(KEEP_WEEK_HASH)));
  chat.appendChild(node('p', 'v2-talk__fine', isStorageBlocked() ? t('error.storageBlocked') : copy('cards.fine')));
}

function drawOne(chat, copy, tarot, id, card) {
  const name = nameOf(tarot, id);
  const keys = CARD_COPY_KEYS[id];
  const head = node('div', 'p3-one');
  head.append(cardImage(id, name, false), node('h2', 't-h2', name));
  const facts = node('dl', 'p3-facts');
  facts.append(node('dt', '', copy('one.first')), node('dd', '', monthDay(copy, card.first)),
    node('dt', '', copy('one.total')), node('dd', '', copy('cards.times', { count: card.count })));
  const factsBlock = node('div', 'v2-talk__block');
  factsBlock.appendChild(facts);
  const picture = node('div', 'v2-talk__block');
  picture.append(node('h2', 't-h2', copy('one.picture')), node('p', '', t(keys.picture)));
  const meaning = node('div', 'v2-talk__block');
  meaning.appendChild(node('h2', 't-h2', copy('one.meaning')));
  for (const [label, text] of [['one.up', t(keys.upright)], ['one.rev', t(keys.reversed)]]) {
    const line = node('p');
    line.append(node('b', '', copy(label)), node('span', '', text));
    meaning.appendChild(line);
  }
  chat.append(head, factsBlock, picture, meaning, press(copy('one.back'), 'btn btn--line', () => backTo(CARDS_HASH)));
}

/** #/v2/cards (the collection) and #/v2/cards?c=<id> (one card that has been met). */
export function renderKeepCards(queryStr, when) {
  const id = new URLSearchParams(queryStr || '').get('c');
  const card = MAJOR_IDS.includes(id) ? readKeepCards()[id] : null;
  return frame('cards.title', card ? CARDS_HASH : TODAY_HASH, (chat, copy, tarot) => {
    if (card) drawOne(chat, copy, tarot, id, card);
    else drawGrid(chat, copy, tarot, when);
  });
}

/** Fills the parts once the words are read; they stay hidden until then. */
function later(parts, apply) {
  for (const part of parts) part.hidden = true;
  return loadKeepPack().then(pack => {
    if (!pack) return;
    apply(words(pack));
    for (const part of parts) part.hidden = false;
  });
}

/** The line and the button at the end of the today result. Empty while the flag is off. */
export function keepResultNodes(when, self) {
  if (!keepOn(V2_KEEP_FLAG)) return [];
  ensureKeepStyles();
  const state = readAction('today', when, null, self);
  // A result picked before the flag was on is added when it is opened again.
  recordTodayState(when, state, self);
  const cards = state.picks?.cards || [];
  const kept = readKeepCards();
  const added = cards.filter(id => kept[id]?.first === when).length;
  // A card the device did not store gets no "added"/"already there" line, only the save failure.
  const stored = cards.length && isKeptOnDevice(cards);
  const line = cards.length ? node('p', 'v2-talk__fine') : null;
  line?.setAttribute('data-role', stored ? 'keep-line' : 'keep-unsaved');
  const open = press('', 'btn btn--line', go(CARDS_HASH));
  open.setAttribute('data-role', 'keep-open');
  const parts = [line, open].filter(Boolean);
  open.ready = later(parts, copy => {
    if (line) line.textContent = !stored ? copy('end.unsaved') : added ? copy('end.added', { count: added }) : copy('end.had');
    open.textContent = copy('end.open');
  });
  return parts;
}

/** The link a friend opens: the today screen, with nothing about the sender in it. */
export function sameQuestionLink() {
  return `${location.origin}${location.pathname}#/today?from=friend`;
}

/** #/v2/send: only the question goes out, never the sender's choices, cards, name or birth date. */
export function renderKeepSend() {
  return frame('send.title', TODAY_HASH, (chat, copy) => {
    const link = sameQuestionLink();
    const message = copy('send.message');
    const letter = node('div', 'p3-msg');
    letter.append(node('p', '', message), node('p', 'p3-link', link));
    const not = node('ul', 'p3-no');
    for (const key of ['send.notTopic', 'send.notCard', 'send.notName']) not.appendChild(node('li', '', copy(key)));
    const status = node('p', 'v2-talk__fine');
    status.setAttribute('role', 'status');
    const copyOut = async text => {
      status.textContent = await copyToClipboard(text) ? t('party.linkCopied') : t('signal.invite.copyFailed');
    };
    const send = press(copy('send.go'), 'btn btn--primary', async () => {
      if (typeof navigator.share !== 'function') { await copyOut(`${message}\n${link}`); return; }
      try { await navigator.share({ text: message, url: link }); }
      catch (error) { if (error?.name !== 'AbortError') await copyOut(`${message}\n${link}`); }
    });
    const block = (heading, body) => {
      const el = node('div', 'v2-talk__block');
      el.append(node('h2', 't-h2', heading), body);
      return el;
    };
    chat.append(bubble(copy('send.say')), block(copy('send.letterHead'), letter), block(copy('send.notHead'), not), send,
      press(copy('send.copy'), 'btn btn--line', () => copyOut(link)), status);
  });
}

/** The button under the share button on the today result. Null while the flag is off. */
export function sameQuestionNode() {
  if (!keepOn(V2_SAME_QUESTION_FLAG)) return null;
  const button = press('', 'btn btn--line', go(KEEP_SEND_HASH));
  button.setAttribute('data-role', 'send-question');
  button.ready = later([button], copy => { button.textContent = copy('send.title'); });
  return button;
}

/** A visit through a friend's link gets one line over the talk. Picks made earlier today say so. */
export function friendArrivalNote(body, query, picked) {
  if (!keepOn(V2_SAME_QUESTION_FLAG)) return null;
  if (new URLSearchParams(query || '').get('from') !== 'friend') return null;
  const chat = body.querySelector('.v2-talk__chat');
  if (!chat) return null;
  ensureKeepStyles();
  const row = bubble('');
  row.setAttribute('data-role', 'friend-arrival');
  row.ready = later([row], copy => { row.querySelector('p').textContent = copy(picked ? 'arrive.again' : 'arrive.first'); });
  chat.insertBefore(row, chat.firstElementChild);
  return row;
}

// Line pictures of the approved mock, the same as the topic tiles of the today talk.
const art = paths => `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">${paths}</svg>`;
const TOPIC_ART = {
  people: art('<circle cx="17" cy="15" r="6"/><circle cx="32" cy="17" r="5"/><path d="M5 39c0-7 5-12 12-12s12 5 12 12M26 39c1-6 3-10 7-10s8 4 9 10"/>'),
  work: art('<rect x="7" y="16" width="34" height="22" rx="4"/><path d="M18 16v-4a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4M7 26h34"/>'),
  money: art('<ellipse cx="24" cy="13" rx="13" ry="5"/><path d="M11 13v8c0 3 6 5 13 5s13-2 13-5v-8M11 21v8c0 3 6 5 13 5s13-2 13-5v-8"/>'),
  body: art('<path d="M24 39S8 29 8 18a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 11-16 21-16 21z"/><path d="M13 24h6l3-5 4 9 3-4h6"/>'),
  rest: art('<path d="M10 20h24v8a10 10 0 0 1-10 10h-4a10 10 0 0 1-10-10z"/><path d="M34 23h3a4 4 0 0 1 0 8h-4M17 7c-2 3 2 5 0 8M24 7c-2 3 2 5 0 8"/>'),
};
const TOPICS = Object.keys(TOPIC_ART);

function topicTile(topic) {
  const tile = node('span', 'p3-topic');
  tile.setAttribute('data-topic', topic);
  if (TOPIC_ART[topic]) {
    const picture = node('span', 'v2-talk__art');
    picture.innerHTML = TOPIC_ART[topic];
    tile.appendChild(picture);
  }
  return tile;
}

const motion = (el, kind, step) => {
  el.setAttribute('data-motion', kind);
  el.setAttribute('data-step', String(step));
  return el;
};

/** The seven dates ending on `when`, oldest first. */
function weekDates(when) {
  const [year, month, day] = when.split('-').map(Number);
  return [6, 5, 4, 3, 2, 1, 0].map(back => new Date(Date.UTC(year, month - 1, day - back)).toISOString().slice(0, 10));
}

function weekSentence(copy, seen, when) {
  if (!seen.length) return copy('week.none');
  if (seen.length === 7) return copy('week.every');
  if (seen.length === 1 && seen[0] === when) return copy('week.firstDay');
  return copy('week.some', { days: copy('week.countWords').split(' ')[seen.length - 1] });
}

function drawWeek(chat, copy, tarot, talk, when) {
  const week = readKeepWeek(when, selfStamp());
  const dates = weekDates(when);
  const seen = dates.filter(date => week[date]);
  const weekdays = copy('week.weekdays').split(' ');
  const countWords = copy('week.countWords').split(' ');
  const weekday = date => weekdays[new Date(`${date}T00:00:00Z`).getUTCDay()];
  const fullDate = date => copy('week.date', { date: monthDay(copy, date), weekday: weekday(date) });
  const topicName = topic => {
    const name = talk[`tile.${topic}.name`];
    if (typeof name !== 'string') throw new Error(`v2-keep: pack key missing 'tile.${topic}.name'`);
    return name;
  };
  const block = heading => {
    const el = node('div', 'v2-talk__block');
    el.appendChild(node('h2', 't-h2', heading));
    return el;
  };

  chat.appendChild(bubble(weekSentence(copy, seen, when)));
  if (!seen.length) chat.appendChild(press(copy('cards.pick'), 'btn btn--primary', go(TODAY_HASH)));

  const box = block(copy('week.head'));
  box.className += ' p3-weekbox';
  box.setAttribute('data-motion-chart', '');
  const row = node('div', 'p3-week');
  const status = node('p');
  status.setAttribute('role', 'status');
  const buttons = [];
  const select = date => {
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.getAttribute('data-day') === date));
    status.textContent = '';
    status.append(node('b', '', fullDate(date)), node('br'));
    const day = week[date];
    if (!day) { status.append(document.createTextNode(copy('week.unseen'))); return; }
    const list = names => names.length ? names.join(', ') : copy('week.notPicked');
    status.append(document.createTextNode(copy('week.topics', { list: list(day.topics.filter(topic => TOPIC_ART[topic]).map(topicName)) })), node('br'),
      document.createTextNode(copy('week.cards', { list: list(day.cards.map(id => nameOf(tarot, id))) })));
  };
  dates.forEach((date, step) => {
    const day = week[date];
    const today = date === when;
    const button = press('', '', () => select(date));
    button.setAttribute('data-day', date);
    button.setAttribute('data-today', String(today));
    button.setAttribute('aria-label', fullDate(date));
    const tiles = motion(node('span', 'p3-topics'), 'pop', step);
    if (day) {
      // Two tiles fit a column: the latest two, and the text below lists them all.
      const topics = day.topics.filter(topic => TOPIC_ART[topic]).slice(-2);
      for (const topic of topics.length ? topics : ['none']) tiles.appendChild(topicTile(topic));
    }
    const pile = motion(node('span', 'p3-pile'), 'grow-up', step);
    if (day?.cards.length) for (const id of day.cards) pile.appendChild(cardImage(id, '', false));
    else pile.append(node('i'), node('i'), node('i'));
    button.append(tiles, pile, node('b', '', copy('week.day', { day: Number(date.slice(8)) })), node('small', '', today ? copy('week.today') : weekday(date)));
    buttons.push(button);
    row.appendChild(button);
  });
  select(when);
  box.append(node('p', 'v2-talk__fine', copy('week.hint')), row, status);
  chat.appendChild(box);

  const picked = TOPICS.map(topic => ({ topic, days: seen.filter(date => week[date].topics.includes(topic)).length }))
    .filter(entry => entry.days).sort((a, b) => b.days - a.days);
  if (picked.length) {
    const section = block(copy('week.byTopic'));
    const bars = node('div', 'p3-bars');
    bars.setAttribute('data-motion-chart', '');
    picked.forEach(({ topic, days }, step) => {
      const bar = node('div', 'p3-bar');
      const track = node('span', 'p3-track');
      const fillBar = motion(node('i'), 'grow-right', step);
      fillBar.style.width = `${(days / 7) * 100}%`;
      track.appendChild(fillBar);
      bar.append(topicTile(topic), node('span', '', topicName(topic)), track, motion(node('em', '', countWords[days - 1]), 'value', step));
      bars.appendChild(bar);
    });
    section.appendChild(bars);
    chat.appendChild(section);
  }

  const counts = new Map();
  for (const date of seen) for (const id of week[date].cards) counts.set(id, (counts.get(id) || 0) + 1);
  const again = [...counts].filter(([, count]) => count > 1).sort((a, b) => b[1] - a[1]);
  if (again.length) {
    const section = block(copy('week.again'));
    const grid = node('div', 'p3-again');
    grid.setAttribute('data-motion-chart', '');
    again.forEach(([id, count], step) => {
      const item = motion(node('div'), 'show', step);
      item.append(cardImage(id, '', false), node('b', '', nameOf(tarot, id)), node('small', '', copy('week.times', { count })));
      grid.appendChild(item);
    });
    section.appendChild(grid);
    chat.appendChild(section);
  }

  if (seen.length) chat.appendChild(node('p', 'v2-talk__fine', copy('week.counted')));
  chat.appendChild(node('p', 'v2-talk__fine', isStorageBlocked() ? t('error.storageBlocked') : copy('week.device')));
  chat.appendChild(press(copy('one.back'), 'btn btn--line', () => backTo(CARDS_HASH)));
  animateCharts(chat);
}

/** #/v2/week: what was picked over the last seven days, counted and nothing more. */
export function renderKeepWeek(when) {
  return frame('cards.week', CARDS_HASH, (chat, copy, tarot) => loadTalkPack(getLanguage()).then(talk => {
    if (!talk) { chat.append(node('p', 'v2-talk__fine', t('boot.loadFailed')), press(t('common.retry'), 'btn btn--line', () => location.reload())); return; }
    drawWeek(chat, copy, tarot, talk, when);
  }));
}
