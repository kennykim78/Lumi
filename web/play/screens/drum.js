/* Drum roll, frame 48 of the approved mockup. It waits for the press; no timer.
 * This screen is never given the answer: the caller paints it from onOpen. */
import { drumRoll } from '../../sound.js';
import { drumArt } from '../art/parts.js';
import { lobbyText } from './lobby.js';

/**
 * @param {object} options
 * @param {object} options.shell mounted play shell
 * @param {object} options.pack loaded parts pack
 * @param {string} options.title
 * @param {string} options.line what everyone is waiting for
 * @param {string} options.openLabel
 * @param {() => void} options.onOpen
 * @param {() => void} [options.onBack]
 */
export function showDrum({ shell, pack, title, line, openLabel, onOpen, onBack, doc = document }) {
  const t = lobbyText(pack);
  const el = (tag, className = '', text = '') => {
    const node = doc.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  shell.show({
    title, night: true, onBack,
    paint(body, foot, screen) {
      body.className = 'body body--mid';
      const art = el('div', 'art');
      art.setAttribute('role', 'img');
      art.setAttribute('aria-label', t('drum.art'));
      art.innerHTML = drumArt();
      const words = el('div', 'h');
      words.appendChild(el('h3', '', t('drum.head')));
      words.appendChild(el('p', '', line));
      body.appendChild(art);
      body.appendChild(words);

      let used = false;
      const button = el('button', 'btn', openLabel);
      button.type = 'button';
      button.addEventListener('click', () => {
        if (used || shell.current !== screen) return;
        used = true;
        onOpen();
      });
      foot.appendChild(button);
      drumRoll(screen);
    },
  });
}
