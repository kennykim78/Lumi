import { createQueueState, recallQueue } from './boardQueue.js';
import { Mascot } from './ui/mascot.js';
import { entryHero, ensureEntryStyles } from './entryScreen.js';

// Presentation state only. No engine inputs, browser storage, or URL data.
const memory = new Map();
export function resetGroupEntryOrderForTest() { memory.clear(); }
const GROUPS = [
  { id: 'bestMatch', key: 'entry.group.bestMatch', mascot: 'heart' },
  { id: 'seating', key: 'entry.group.seating', mascot: 'block' },
  { id: 'activities', key: 'entry.group.activities', mascot: 'sun' },
];
const groupOf = item => item.id === 'entry-seating' ? 'seating'
  : item.card?.kind === 'bestMatch' ? 'bestMatch' : 'activities';
const element = (tag, cls, text) => {
  const node = document.createElement(tag);
  node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

/** Reorders already-rendered queue entries; each item retains its original id and card. */
export function createGroupEntryOrder(t, items, wraps, memoryKey, tab = null) {
  ensureEntryStyles();
  const seating = wraps.find(node => node.className.split(' ').includes('v2-group-result__seating'));
  if (seating) {
    wraps.splice(wraps.indexOf(seating), 1);
    seating.className = seating.className.replace('board-queue__wrap', 'board-queue__item');
    items.push({ id: 'entry-seating', spicy: false, el: seating, card: null });
  }
  const groups = GROUPS.filter(group => items.some(item => groupOf(item) === group.id));
  const remembered = memoryKey == null ? null : memory.get(memoryKey) ?? tab?.get('entry');
  let chosen = (remembered?.order || []).filter(id => groups.some(group => group.id === id));
  let started = remembered?.started === true;
  const order = () => [...chosen, ...groups.map(group => group.id).filter(id => !chosen.includes(id))];
  const orderedItems = () => order().flatMap(id => items.filter(item => groupOf(item) === id));
  let queue = createQueueState(orderedItems(), recallQueue(memoryKey) ?? tab?.get('queue'));
  const state = {
    get gate() { return queue.gate; },
    snapshot: () => queue.snapshot(),
    openedIds: () => queue.openedIds(),
    pick: choice => queue.pick(choice),
    total: () => queue.total(),
    openedCount: () => queue.openedCount(),
    remaining: () => queue.remaining(),
    act: () => started ? queue.act() : 2,
    canOpen: () => started && queue.canOpen(),
    openNext: () => started ? queue.openNext() : null,
    open: id => started ? queue.open(id) : null,
    cards: () => queue.cards(),
    picks: () => queue.picks(),
    isShown: id => started && queue.isShown(id),
  };
  const root = element('section', 'entry-group');
  root.setAttribute('data-entry-screen', 'group');
  root.appendChild(entryHero('sun', 'entry.group.title'));
  root.appendChild(element('p', 'entry-group__hint', t('entry.group.hint')));
  const options = element('div', 'entry-group__options');
  const buttons = groups.map(group => {
    const button = element('button', 'entry-group__option');
    button.type = 'button';
    button.setAttribute('data-group-order', group.id);
    const number = element('b', 'entry-group__number');
    button.appendChild(number);
    button.appendChild(Mascot({ kind: group.mascot, size: 48 }));
    button.appendChild(element('span', 'entry-group__label', t(group.key)));
    button.addEventListener('click', () => {
      chosen = chosen.includes(group.id) ? chosen.filter(id => id !== group.id) : [...chosen, group.id];
      refresh();
      // On a short screen the start button sits under the tab bar: show it once every card is picked.
      if (chosen.length === groups.length && start.scrollIntoView) {
        start.style.scrollMarginBottom = '72px';
        start.scrollIntoView({ block: 'nearest' });
      }
    });
    options.appendChild(button);
    return { button, number, id: group.id };
  });
  root.appendChild(options);
  const start = element('button', 'btn btn--primary btn--block entry-group__start', t('entry.group.start'));
  start.type = 'button';
  root.appendChild(start);
  const refresh = () => {
    for (const { button, number, id } of buttons) {
      button.setAttribute('aria-pressed', String(chosen.includes(id)));
      number.textContent = String(order().indexOf(id) + 1);
    }
    start.disabled = chosen.length === 0;
  };
  refresh();
  return {
    state,
    pending: () => !started,
    mount(slot, controls, sync, isClosed = () => false) {
      const queueArea = element('div', 'entry-group__queue');
      for (const node of controls.filter(Boolean)) queueArea.appendChild(node);
      slot.appendChild(root);
      slot.appendChild(queueArea);
      const update = () => {
        root.hidden = started;
        queueArea.hidden = !started;
      };
      start.addEventListener('click', () => {
        if (started || !chosen.length) return;
        queue = createQueueState(orderedItems(), queue.snapshot());
        started = true;
        if (memoryKey != null) memory.set(memoryKey, { order: order(), started });
        tab?.set('entry', { order: order(), started });
        update();
        // With face-down cards the first person picks one (approved P5 page, part 2): Start opens none.
        if (!isClosed() && controls[0]?.getAttribute?.('data-picks') !== '') state.openNext();
        sync();
        (controls[0]?.querySelector?.('.board-queue__back:not([data-opened])')
          || controls[0]?.querySelector?.('.board-queue__open'))?.focus();
      });
      update();
    },
  };
}
