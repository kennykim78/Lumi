import { t } from './i18nClient.js';
import { cardBack } from './rc41Cards.js';
import { coupleDiceShape } from './screens/v2-shapes.js';
import { focusStepHeading } from './screens/v2-skeleton-bits.js';
import { ensureEntryStyles, entryHero } from './entryScreen.js';
import { flag } from './flags.js';

const FACES = ['friend', 'lover', 'work'];
const FACE_KEYS = { friend: 'entry.couple.friend', lover: 'entry.couple.lover', work: 'entry.couple.work' };
const SIDE_KEYS = { me: 'entry.couple.me', them: 'entry.couple.them' };

/** Only presentation choices live here. Births, seeds and card picks remain in the existing flow. */
export function coupleEntry({ face = null, onContinue }) {
  ensureEntryStyles();
  // New start (off by default): the relation only, without the die and cards every relation shared.
  // It reports ready like the old one after its two taps, so the result and storage are the same.
  const plain = flag('v2CoupleStart') === true;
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
  // The old hero title asks for the die; the new start asks for the relation, above the tabs.
  if (plain) el.appendChild(entryHero('heart', 'v2steps.faceQuestion'));
  el.appendChild(tabs);
  if (plain) {
    const start = document.createElement('button');
    start.type = 'button';
    start.className = 'btn btn--primary entry-couple__view';
    start.textContent = t('v2steps.coupleStart');
    start.addEventListener('click', () => { el.hidden = true; onContinue(chosen); });
    el.appendChild(start);
    return { el, get face() { return chosen; }, ready: true };
  }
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
  syncTomorrow();
  onStep(nodes.length, nodes.length);
  if (nodes.length) focusStepHeading(nodes[nodes.length - 1].querySelector('.v2-step__q'));
}
