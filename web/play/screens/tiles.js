/* Answer tiles of one player's turn, frame 7 of the approved mockup.
 * The question leaves the DOM the moment an answer is pressed, before anyone is told. */
import { face, FACE_NAMES } from '../art/base.js';
import { lobbyText } from './lobby.js';
import { whoTag } from './handover.js';

/**
 * @param {object} options
 * @param {object} options.shell mounted play shell
 * @param {object} options.pack loaded parts pack
 * @param {string} options.title name of the game
 * @param {string} options.name whose turn it is
 * @param {number} options.seat index of that player, for the face
 * @param {number} [options.at] turn number, from 1 (defaults to seat + 1)
 * @param {number} options.total turns in this round
 * @param {string} options.question
 * @param {{ label: string, art: string }[]} options.options two to six; art is our own svg
 * @param {(index: number) => void} options.onPick
 * @param {() => void} options.onSkip
 * @param {() => void} [options.onBack]
 */
export function showTiles({ shell, pack, title, name, seat, at = seat + 1, total, question, options, onPick, onSkip, onBack, doc = document }) {
  const t = lobbyText(pack);
  const el = (tag, className = '', text = '') => {
    const node = doc.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  shell.show({
    title, tag: whoTag({ doc, t, name, seat, at, total }), onBack,
    paint(body, foot, screen) {
      let used = false;
      const press = (node, fn) => {
        node.type = 'button';
        node.addEventListener('click', () => {
          if (used || shell.current !== screen) return;
          used = true;
          body.replaceChildren();
          foot.replaceChildren();
          fn();
        });
        return node;
      };
      const art = el('div', 'art');
      art.innerHTML = face(FACE_NAMES[seat % FACE_NAMES.length], { width: 84 });
      const words = el('div', 'h');
      words.appendChild(el('h3', '', question));
      // Two or four answers sit in two columns, three, five or six in three.
      const grid = el('div', options.length % 3 === 0 || options.length === 5 ? 'pics pics--3' : 'pics pics--2');
      options.forEach((option, index) => {
        const tile = el('button');
        tile.innerHTML = option.art;
        tile.appendChild(el('span', '', option.label));
        grid.appendChild(press(tile, () => onPick(index)));
      });
      body.appendChild(art);
      body.appendChild(words);
      body.appendChild(grid);
      foot.appendChild(press(el('button', 'quiet', t('tiles.skip')), onSkip));
    },
  });
}
