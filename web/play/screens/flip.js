/* Joint flip, frames 95 and 96 of the approved mockup. All cards turn on one press.
 * The screen is given only how many cards there are: the caller paints the faces from onFlip, with playsRow. */
import { SOUND_HZ, effect, unlockSound } from '../../sound.js';
import { cardBack } from '../art/parts.js';
import { lobbyText } from './lobby.js';

/**
 * @param {object} options
 * @param {object} options.shell mounted play shell
 * @param {object} options.pack loaded parts pack
 * @param {string} options.title
 * @param {object} [options.tag] header tag, such as the people count
 * @param {string} options.art svg above the heading (the prize), our own markup
 * @param {number} options.count cards on the table
 * @param {() => void} options.onFlip
 * @param {() => void} [options.onBack]
 */
export function showFlip({ shell, pack, title, tag = null, art, count, onFlip, onBack, doc = document }) {
  const t = lobbyText(pack);
  const el = (name, className = '', text = '') => {
    const node = doc.createElement(name);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  shell.show({
    title, tag, onBack,
    paint(body, foot, screen) {
      body.className = 'body body--mid';
      const prize = el('div', 'art');
      prize.innerHTML = art;
      const words = el('div', 'h');
      words.appendChild(el('h3', '', t('flip.head')));
      const backs = el('div', 'four');
      for (let i = 0; i < count; i++) {
        const back = el('span');
        back.setAttribute('role', 'img');
        back.setAttribute('aria-label', t('flip.back'));
        back.innerHTML = cardBack();
        backs.appendChild(back);
      }
      body.appendChild(prize);
      body.appendChild(words);
      body.appendChild(backs);

      let used = false;
      const button = el('button', 'btn', t('flip.open'));
      button.type = 'button';
      button.addEventListener('click', () => {
        if (used || shell.current !== screen) return;
        used = true;
        unlockSound();
        onFlip();
        effect(SOUND_HZ.card); // the faces are on screen now: onFlip paints them in the same press
      });
      foot.appendChild(button);
    },
  });
}

/** The turned cards with their owners' names (frame 96). `out` greys a card and strikes the name. */
export function playsRow({ players, doc = document }) {
  const row = doc.createElement('div');
  row.className = 'plays';
  for (const { name, art, out } of players) {
    const item = doc.createElement('span'), card = doc.createElement('span'), label = doc.createElement('b');
    item.className = out ? 'out' : '';
    card.innerHTML = art;
    label.textContent = name;
    item.appendChild(card);
    item.appendChild(label);
    row.appendChild(item);
  }
  return row;
}
