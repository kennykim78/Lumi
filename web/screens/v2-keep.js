// P3 screens: card collection, one card, and the two parts added at the end of the today result.
// Basis: frozen mock approved-mocks/2026-12-24-p3-keep-share.html (flag v2Keep; code default false).
// Korean only, like the other talk packs. Records are read from web/keepStore.js and stay on the device.

import { t } from '../i18nClient.js';
import { flag, v2ArtImage } from '../flags.js';
import { Mascot } from '../ui/mascot.js';
import { cardImage, cardBack } from '../rc41Cards.js';
import { CARD_COPY_KEYS } from '../rc41CopyKeys.js';
import { MAJOR_IDS } from '../../engine/tarot2/ontology.js';
import { loadKeepPack, loadV2Pack } from '../v2Pack.js';
import { cardNameKey } from '../v2StepKeys.js';
import { selfStamp } from '../selfStamp.js';
import { readAction } from '../actionStore.js';
import { readKeepCards, readKeepWeek, recordTodayState, markKeepShown } from '../keepStore.js';
import { ensureV2Styles } from './v2-skeleton-bits.js';
import { KEEP_CARDS_HASH, KEEP_SEND_HASH, KEEP_WEEK_HASH } from './v2-door.js';

export const V2_KEEP_FLAG = 'v2Keep';
export const CARDS_HASH = KEEP_CARDS_HASH;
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
    root.ready = Promise.all([loadKeepPack(), loadV2Pack('tarot', 'ko')]).then(([pack, tarot]) => {
      screen.textContent = '';
      if (!pack || !tarot) {
        screen.appendChild(press(t('common.retry'), 'btn btn--line', load));
        return;
      }
      const copy = words(pack);
      const bar = node('div', 'v2-talk__bar');
      const back = press(t('v2steps.back'), 'p3-back', go(backHash));
      back.setAttribute('aria-label', copy('back'));
      bar.append(back, node('h2', 'v2-talk__title', copy(titleKey)));
      const chat = node('div', 'v2-talk__chat');
      screen.append(bar, chat);
      draw(chat, copy, tarot);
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
  if (!met.length) chat.appendChild(press(copy('cards.pick'), 'btn btn--line', go(TODAY_HASH)));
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
  chat.appendChild(node('p', 'v2-talk__fine', copy('cards.fine')));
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
  chat.append(head, factsBlock, picture, meaning, press(copy('one.back'), 'btn btn--line', go(CARDS_HASH)));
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
  if (flag(V2_KEEP_FLAG) !== true) return [];
  ensureKeepStyles();
  const state = readAction('today', when, null, self);
  // A result picked before the flag was on is added when it is opened again.
  recordTodayState(when, state, self);
  const cards = state.picks?.cards || [];
  const kept = readKeepCards();
  const added = cards.filter(id => kept[id]?.first === when).length;
  const line = cards.length ? node('p', 'v2-talk__fine') : null;
  line?.setAttribute('data-role', 'keep-line');
  const open = press('', 'btn btn--line', go(CARDS_HASH));
  open.setAttribute('data-role', 'keep-open');
  const parts = [line, open].filter(Boolean);
  open.ready = later(parts, copy => {
    if (line) line.textContent = added ? copy('end.added', { count: added }) : copy('end.had');
    open.textContent = copy('end.open');
  });
  return parts;
}
