/* Pass the phone, frame 6 of the approved mockup. All words come from content/ko/_play/parts.json.
 * This screen is never given the question: the caller paints it from onReceive. */
import { face, prop, FACE_NAMES } from '../art/base.js';
import { lobbyText } from './lobby.js';

/** A name whose last syllable ends in a consonant takes the other form of the sentence. */
const endsInConsonant = name => {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  return code >= 0 && code < 11172 && code % 28 !== 0;
};

/** Whose turn it is, at the right of the header. `at` counts from 1. */
export function whoTag({ doc, t, name, seat, at, total }) {
  const tag = doc.createElement('span');
  tag.className = 'tag tag--who';
  tag.setAttribute('role', 'img');
  tag.setAttribute('aria-label', t('turn.label', { name, n: at, total }));
  const who = doc.createElement('span');
  who.innerHTML = face(FACE_NAMES[seat % FACE_NAMES.length], { width: 24 });
  const count = doc.createElement('span');
  count.textContent = t('turn.count', { n: at, total });
  tag.appendChild(who);
  tag.appendChild(count);
  return tag;
}

/**
 * @param {object} options
 * @param {object} options.shell mounted play shell
 * @param {object} options.pack loaded parts pack
 * @param {string} options.title name of the game
 * @param {string} options.name who gets the phone
 * @param {number} options.seat index of that player, for the face
 * @param {number} options.at turn number, from 1 (defaults to seat + 1)
 * @param {number} options.total turns in this round
 * @param {() => void} options.onReceive
 * @param {() => void} options.onSkip
 * @param {() => void} [options.onBack]
 */
export function showHandover({ shell, pack, title, name, seat, at = seat + 1, total, onReceive, onSkip, onBack, doc = document }) {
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
      body.className = 'body body--mid';
      const art = el('div', 'art m-hide');
      art.innerHTML = prop('handover');
      const words = el('div', 'h');
      words.appendChild(el('h3', '', t('turn.head', { name })));
      words.appendChild(el('p', '', t('turn.give')));
      body.appendChild(art);
      body.appendChild(words);

      let used = false;
      const button = (className, key, fn) => {
        const node = el('button', className, t(key, { name }));
        node.type = 'button';
        node.addEventListener('click', () => {
          if (used || shell.current !== screen) return;
          used = true;
          fn();
        });
        foot.appendChild(node);
      };
      button('btn', endsInConsonant(name) ? 'receive.consonant' : 'receive.vowel', onReceive);
      button('quiet', 'skip', onSkip);
    },
  });
}
