import { t, getLanguage } from './i18nClient.js';
import { loadCoupleStartPack } from './v2Pack.js';
import { Mascot } from './ui/mascot.js';
import { cardBack } from './rc41Cards.js';
import { coupleDiceShape } from './screens/v2-shapes.js';
import { focusStepHeading } from './screens/v2-skeleton-bits.js';
import { ensureEntryStyles, entryHero } from './entryScreen.js';
import { flag } from './flags.js';
import { SOUND_HZ, effect, unlockSound } from './sound.js';
import { resultPanel } from './screens/v2-today-steps.js';
import { listPeople } from './savedPeople.js';
import { callNameOf, trimName } from './callName.js';

const FACES = ['friend', 'lover', 'work'];
const FACE_KEYS = { friend: 'entry.couple.friend', lover: 'entry.couple.lover', work: 'entry.couple.work' };
const SIDE_KEYS = { me: 'entry.couple.me', them: 'entry.couple.them' };

const CHOICE_MASCOTS = { friend: 'cloud', lover: 'heart', work: 'block' };

/** Set by the new start only: its words and the chosen relation, read when the result stands. */
let start = null;

/** Only presentation choices live here. Births, seeds and card picks remain in the existing flow. */
export function coupleEntry(options) {
  ensureEntryStyles();
  start = null;
  // New start (off by default · Korean only): stacked relation choices with the existing birth form below them.
  return flag('v2CoupleStart') === true && getLanguage() === 'ko' ? coupleStart(options) : diceEntry(options);
}

function textNode(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

/**
 * The relation choices. The birth form is the screen's own one, placed right after this block; it is only
 * reworded and unfolded here, so births, storage and seeds stay as they are. onContinue is the old one:
 * it opens that form, or starts at once for a saved partner. ready is true, as after the old taps.
 */
function coupleStart({ face = null, onContinue }) {
  let chosen = FACES.includes(face) ? face : null;
  let fallback = null;
  let el = document.createElement('div');
  el.className = 'entry-screen entry-couple';
  el.setAttribute('data-entry', 'couple');
  el.setAttribute('data-couple-inline', 'true');
  const block = el;

  const build = (pack) => {
    const body = block.parentNode;
    if (!body) return;
    const root = body.parentNode;
    const form = body.querySelector('.v2-skeleton__target');
    const input = form.querySelector('.v2-skeleton__target-input');
    const title = root.querySelector('.v2-steps__title');
    // A saved partner already fills the birth cell: a choice then starts from the saved record.
    const injected = !!input.value;
    let opened = false;
    loading.remove();
    root.setAttribute('data-couple-start', 'inline');
    start = { pack, face: () => chosen };
    dressForm(form, input, pack);

    block.appendChild(textNode('h2', 't-h2 entry-couple__question', pack.title));
    block.appendChild(textNode('p', 't-body entry-couple__lead', pack.lead));
    if (injected) nameSavedPartner(block, input, pack);
    const choices = document.createElement('div');
    choices.className = 'entry-couple__choices';
    choices.setAttribute('role', 'group');
    choices.setAttribute('aria-label', pack.title);
    const press = () => {
      for (const node of choices.children) node.setAttribute('aria-pressed', String(node.getAttribute('data-face') === chosen));
    };
    for (const value of FACES) {
      const choice = document.createElement('button');
      choice.type = 'button';
      choice.className = 'entry-couple__choice is-in';
      choice.style?.setProperty('--d', `${FACES.indexOf(value) * 60}ms`);
      choice.setAttribute('data-face', value);
      choice.appendChild(Mascot({ kind: CHOICE_MASCOTS[value], size: 44 }));
      const words = document.createElement('span');
      words.className = 'entry-couple__words';
      words.appendChild(textNode('span', 'entry-couple__label', pack[value].label));
      words.appendChild(textNode('small', 'entry-couple__desc', pack[value].desc));
      choice.appendChild(words);
      choice.addEventListener('click', () => {
        // A second tap on the chosen relation keeps it and returns to the form, as in the approved mock.
        chosen = value;
        press();
        // The tapped one presses; its entrance is dropped first so it cannot play again later.
        for (const node of choices.children) node.classList?.remove?.('hit');
        choice.classList?.remove?.('is-in');
        void choice.offsetWidth;
        choice.classList?.add?.('hit');
        opened = !injected;
        onContinue(chosen);
        if (!form.hidden) {
          // Focusing the birth cell opened the day grid; close it (its own line still opens it).
          const panel = form.querySelector('.birth-picker__panel');
          if (panel && !panel.hidden) form.querySelector('.birth-picker__toggle')?.click();
          const heading = form.querySelector('.v2-skeleton__target-title');
          focusStepHeading(heading);
          heading.scrollIntoView?.({ block: 'start' });
        }
      });
      choices.appendChild(choice);
    }
    press();
    block.appendChild(choices);
    title.textContent = pack.head;
    if (chosen && !injected) { opened = true; form.hidden = false; }
    // Runs after the screen's own back handler, which closes the form and resets the title.
    const restart = () => {
      if (block.hidden) return;
      title.textContent = pack.head;
      if (opened) form.hidden = false;
    };
    root.querySelector('.v2-steps__back').addEventListener('click', restart);
    // Browser Back presses no button: look again once the screen's own popstate handler has run.
    const onPop = () => setTimeout(() => {
      if (!root.isConnected) window.removeEventListener('popstate', onPop);
      else if (!el.hidden) restart();   // el stays hidden while steps show
    });
    globalThis.window?.addEventListener?.('popstate', onPop);
  };

  const loading = textNode('p', 't-body t-muted entry-couple__loading', t('common.loading'));
  loading.setAttribute('role', 'status');
  block.appendChild(loading);

  loadCoupleStartPack().then((pack) => {
    if (pack) { build(pack); return; }
    // The pack did not load: the old start stands in its place.
    if (!block.parentNode) return;
    fallback = diceEntry({ face, onContinue });
    fallback.el.hidden = block.hidden;       // today's chat may already stand in front of the start
    block.parentNode.insertBefore(fallback.el, block);
    block.remove();
    el = fallback.el;
  });

  return {
    get el() { return el; },
    get face() { return fallback ? fallback.face : chosen; },
    get ready() { return fallback ? fallback.ready : true; },
  };
}

/** A saved partner arrives by address (?p=): say who it is, until another birth is typed. */
function nameSavedPartner(block, input, pack) {
  const id = new URLSearchParams(String(globalThis.location?.hash || '').split('?')[1] || '').get('p');
  const saved = id ? listPeople().find((p) => p && p.id === id) : null;
  if (!saved) return;
  const name = callNameOf(saved.birth) || trimName(saved.nickname);
  if (!name) return;
  const who = textNode('p', 't-body entry-couple__who', pack.partnerLine.replace('{name}', () => name));
  const digits = (value) => String(value).replace(/\D/g, '');
  input.addEventListener('input', () => { who.hidden = digits(input.value) !== digits(saved.birth); });
  block.appendChild(who);
}

/** Words of the approved start on the existing partner form; the optional cells stand open. */
function dressForm(form, input, pack) {
  const set = (selector, text) => { const node = form.querySelector(selector); if (node) node.textContent = text; };
  for (const row of Array.from(form.querySelectorAll('[data-act="optRow"]'))) row.click();
  set('.v2-skeleton__target-help', pack.formLead);
  set('.v2-skeleton__target-label', pack.birthLabel);
  set('.v2-skeleton__name-label', pack.nameLabel);
  set('.v2-skeleton__name-help', pack.nameHelp);
  set('.v2-couple__hour-label', pack.hourLabel);
  set('.v2-skeleton__go', pack.submit);
  input.setAttribute('aria-label', pack.birthLabel);
  input.parentNode.insertBefore(textNode('p', 't-caption entry-couple__birth-help', pack.birthHelp), input.nextSibling);
  const name = form.querySelector('.v2-skeleton__name-input');
  if (name) name.placeholder = '';
  input.placeholder = pack.birthExample;
  const calendar = form.querySelector('.birth-picker__calendar');
  if (calendar) {
    // Only this form puts the shared picker's calendar track under a legend (stage5 mock).
    const group = document.createElement('fieldset');
    group.className = 'v2c-cal';
    const legend = document.createElement('legend');
    legend.textContent = pack.calendarLabel;
    calendar.setAttribute('aria-label', pack.calendarLabel);
    calendar.parentNode.insertBefore(group, calendar);
    group.appendChild(legend);
    group.appendChild(calendar);
  }
  const hour = form.querySelector('.v2-couple__hour');
  if (!hour) return;
  const select = hour.querySelector('.v2-couple__hour-select');
  const unknown = hour.querySelector('.v2-couple__hour-unknown');
  select.setAttribute('aria-label', pack.hourLabel);
  select.children[0].textContent = pack.hourUnknown;
  // The empty option is the only "do not know" here; it keeps a saved hour from filling in again.
  select.addEventListener('change', () => { if (select.value === '') unknown.click(); });
  hour.appendChild(textNode('p', 't-caption entry-couple__hour-help', pack.hourHelp));
}

function diceEntry({ face = null, onContinue }) {
  const el = document.createElement('div');
  el.className = 'entry-screen entry-couple';
  el.setAttribute('data-entry', 'couple');
  // design_1215 draws the friend tab chosen on arrival; a second tap still clears it (no relation).
  let chosen = FACES.includes(face) ? face : 'friend';
  let rolled = false;
  const selected = new Set();
  const tabs = document.createElement('div');
  tabs.className = 'entry-couple__tabs';
  tabs.setAttribute('role', 'group');
  tabs.setAttribute('aria-label', t('v2steps.faceQuestion'));
  for (const value of FACES) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'entry-couple__tab';
    tab.textContent = t(FACE_KEYS[value]);
    tab.setAttribute('data-face', value);
    tab.setAttribute('aria-pressed', String(chosen === value));
    tab.addEventListener('click', () => {
      chosen = chosen === value ? null : value;
      for (const node of tabs.children) node.setAttribute('aria-pressed', String(node === tab && chosen === value));
    });
    tabs.appendChild(tab);
  }
  el.appendChild(tabs);
  el.appendChild(entryHero('heart', 'entry.couple.title'));
  const die = document.createElement('button');
  die.type = 'button';
  die.className = 'entry-couple__dice';
  die.setAttribute('aria-label', t('v2steps.coupleDice'));
  die.setAttribute('aria-pressed', 'false');
  die.appendChild(coupleDiceShape('idle'));
  el.appendChild(die);
  const help = document.createElement('p');
  help.className = 'entry-couple__help';
  help.textContent = t('entry.couple.help');
  el.appendChild(help);
  const cards = document.createElement('div');
  cards.className = 'entry-couple__cards';
  const view = document.createElement('button');
  view.type = 'button';
  view.className = 'btn btn--primary entry-couple__view';
  view.textContent = t('entry.couple.view');
  view.disabled = true;
  for (const side of ['me', 'them']) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'entry-couple__card';
    button.setAttribute('data-side', side);
    button.setAttribute('aria-pressed', 'false');
    button.disabled = true;
    const back = cardBack();
    back.setAttribute('aria-hidden', 'true');
    button.appendChild(back);
    const label = document.createElement('span');
    label.textContent = t(SIDE_KEYS[side]);
    button.appendChild(label);
    button.addEventListener('click', () => {
      if (!rolled) return;
      selected.add(side);
      button.setAttribute('aria-pressed', 'true');
      view.disabled = selected.size !== 2;
    });
    cards.appendChild(button);
  }
  die.addEventListener('click', () => {
    if (rolled) return;
    rolled = true;
    die.replaceChildren(coupleDiceShape('acted'));
    unlockSound(); if (die.isConnected !== false) effect(SOUND_HZ.die);
    die.setAttribute('aria-pressed', 'true');
    for (const button of cards.children) button.disabled = false;
  });
  view.addEventListener('click', () => {
    if (!rolled || selected.size !== 2) return;
    el.hidden = true;
    onContinue(chosen);
  });
  el.appendChild(cards);
  el.appendChild(view);
  return { el, get face() { return chosen; }, get ready() { return rolled && selected.size === 2; } };
}

/** Move to the existing result after the entry interactions, without calculating another result. */
export function showCoupleEntryResult(nodes, { tails, shares, tailHidden, syncTomorrow, onStep }) {
  nodes.forEach((node, index) => {
    node.hidden = index !== nodes.length - 1;
    const next = node.querySelector(':scope > .v2-step__next');
    if (next) next.hidden = true;
    if (tails.has(node)) tails.get(node).hidden = tailHidden(node);
    if (shares.has(node)) shares.get(node).hidden = tailHidden(node);
  });
  addFacePanel(nodes);
  syncTomorrow();
  onStep(nodes.length, nodes.length);
  if (nodes.length) focusStepHeading(nodes[nodes.length - 1].querySelector('.v2-step__q'));
}

/**
 * The hidden steps already word the question and both cards for the chosen relation; the result alone did not
 * show them. Copy those lines in: nothing is calculated or newly claimed here.
 */
function addFacePanel(nodes) {
  const face = start?.face();
  const why = face && nodes[nodes.length - 1]?.querySelector('.v2-relationship-result__why');
  if (!why) return;
  why.parentNode.querySelector('.entry-couple__face-result')?.remove();
  const panel = resultPanel(start.pack[face].resultTitle, 'heart', 'entry-couple__face-result');
  const question = nodes[0].querySelector('.v2-step__q');
  if (question) panel.appendChild(textNode('p', 't-body', question.textContent));
  for (const node of nodes) {
    for (const frame of Array.from(node.querySelectorAll('.v2-step__pair-frame'))) {
      const card = textNode('div', frame.className, '');
      for (const line of Array.from(frame.children)) {
        if (/v2-step__(position|card|reversed|upright|mean)(\s|$)/.test(line.className)) {
          card.appendChild(textNode(line.tagName.toLowerCase(), line.className, line.textContent));
        }
      }
      panel.appendChild(card);
    }
  }
  why.parentNode.insertBefore(panel, why);
}
