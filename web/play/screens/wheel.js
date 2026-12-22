/* Wheel, frame 157 of the approved mockup. The caller picks the slice; this only shows it landing.
 * The mockup draws the wheel rocking. The turn itself (SPIN_MS, TURNS) is not in the mockup. */
import { wheelArt } from '../art/parts.js';
import { lobbyText } from './lobby.js';

export const SPIN_MS = 3000;
const TURNS = 3;

/**
 * @param {object} options
 * @param {object} options.shell mounted play shell
 * @param {object} options.pack loaded parts pack
 * @param {string} options.title
 * @param {object} [options.tag]
 * @param {string} options.heading
 * @param {string} [options.text]
 * @param {string[]} options.icons one svg per slice, clockwise from the top, sized 40.32
 * @param {number} options.pick slice that ends under the pointer
 * @param {string} options.spinLabel
 * @param {(pick: number) => void} options.onDone
 * @param {() => void} [options.onBack]
 */
export function showWheel({ shell, pack, title, tag = null, heading, text, icons, pick, spinLabel, onDone, onBack, doc = document }) {
  const t = lobbyText(pack);
  const el = (name, className = '', words = '') => {
    const node = doc.createElement(name);
    node.className = className;
    if (words) node.textContent = words;
    return node;
  };

  shell.show({
    title, tag, onBack,
    paint(body, foot, screen) {
      body.className = 'body body--mid';
      const art = el('div', 'art wheel');
      art.setAttribute('role', 'img');
      art.setAttribute('aria-label', t('wheel.art'));
      art.innerHTML = wheelArt(icons);
      const words = el('div', 'h');
      words.appendChild(el('h3', '', heading));
      if (text) words.appendChild(el('p', '', text));
      body.appendChild(art);
      body.appendChild(words);

      let used = false;
      const button = el('button', 'btn', spinLabel);
      button.type = 'button';
      button.addEventListener('click', () => {
        if (used || shell.current !== screen) return;
        used = true;
        button.disabled = true;
        const middle = (pick + 0.5) * 360 / icons.length;
        art.className = 'art wheel wheel--spin';
        art.setAttribute('style', `--turn:${Math.round(TURNS * 360 + 360 - middle)}deg`);
        if (shell.reducedMotion) onDone(pick);
        else screen.later(() => onDone(pick), SPIN_MS);
      });
      foot.appendChild(button);
    },
  });
}
