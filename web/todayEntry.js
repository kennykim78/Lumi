import { t } from './i18nClient.js';
import { flag } from './flags.js';
import { cardBack } from './rc41Cards.js';
import { ensureEntryStyles, entryHero } from './entryScreen.js';

/** Draft 05: the same small header as the 1:1 and group entry screens (both flags only). */
export function dressTodayEntryHead(head, row) {
  if (flag('v2Category4') !== true || flag('v2EntryScreens') !== true) return;
  ensureEntryStyles();
  head.className = 'entry-today__heading';
  head.textContent = t('entry.today.header');
  row.className += ' entry-today__head';
}

/** Move the existing controls, retaining their handlers, picks and planned tool. */
export function mountTodayEntry({ body, steps, surface, act, react, status, backs, ready, preview, onResult }) {
  ensureEntryStyles();
  const root = document.createElement('div');
  root.className = 'entry-today';
  root.appendChild(entryHero('moon', 'entry.today.prompt'));
  const pair = document.createElement('div');
  pair.className = 'entry-today__pair';
  root.appendChild(pair);
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'entry-today__card';
  card.setAttribute('aria-label', t('v2steps.rc41.tarotTitle'));
  card.setAttribute('aria-expanded', 'false');
  card.appendChild(cardBack());
  const label = document.createElement('span');
  label.textContent = t('entry.today.card');
  card.appendChild(label);
  pair.appendChild(card);
  const tool = document.createElement('div');
  tool.className = 'entry-today__tool';
  pair.appendChild(tool);
  const move = (node, parent) => {
    if (node.parentNode) node.parentNode.removeChild(node);
    parent.appendChild(node);
  };
  move(surface, tool);
  // Keep the existing action text as the caption; the surface is the sole action.
  const caption = document.createElement('span');
  caption.textContent = act.textContent;
  tool.appendChild(caption);
  move(status, tool);
  move(backs, root);
  backs.hidden = true;
  move(react, root);
  const help = document.createElement('p');
  help.className = 't-caption entry-today__help';
  help.textContent = t('entry.today.help');
  root.appendChild(help);
  const view = document.createElement('button');
  view.type = 'button';
  view.className = 'btn btn--primary entry-today__view';
  view.textContent = t('entry.today.view');
  root.appendChild(view);
  body.appendChild(root);
  let shownCard = false;
  const sync = (focus = false) => {
    const state = ready();
    view.disabled = !state.cards || !state.tool;
    card.setAttribute('aria-expanded', String(!backs.hidden));
    if (state.cards) {
      backs.hidden = true;
      card.setAttribute('aria-expanded', 'false');
      card.disabled = true;
      if (!shownCard) {
        shownCard = true;
        card.removeChild(card.children[0]);
        card.removeChild(label);
        card.appendChild(preview());
        card.appendChild(label);
      }
    }
    if (focus && state.cards) (state.tool ? view : surface).focus({ preventScroll: true });
  };
  card.addEventListener('click', () => {
    if (ready().cards) return;
    backs.hidden = !backs.hidden;
    sync();
  });
  view.addEventListener('click', () => {
    if (view.disabled) return;
    onResult();
  });
  return {
    sync,
    show(n) {
      root.hidden = n === 4;
      steps.forEach((step, i) => { step.hidden = n !== 4 || i !== 3; });
      sync();
    },
  };
}
