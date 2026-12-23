/* Pass the phone, frame 6 of the approved mockup. All words come from content/ko/_play/parts.json.
 * This screen is never given the question: the caller paints it from onReceive. */
import { face, prop, FACE_NAMES } from '../art/base.js';
import { lobbyText } from './lobby.js';

/** Does the name, read aloud in Korean, end in a consonant? Spaces, marks and emoji at the end are not read. */
export function saysConsonant(name) {
  const said = name.normalize('NFC').replace(/[^\p{L}\p{N}]+$/u, '');
  const code = said.charCodeAt(said.length - 1) - 0xac00;
  if (code >= 0 && code < 11172) return code % 28 !== 0;
  if (/\d$/.test(said)) return /[013678]$/.test(said); // 영 일 삼 육 칠 팔, and 십 백 천 for a last 0
  if (/[A-Z]$/.test(said)) return /[LMNR]$/.test(said); // letters said one by one: 엘 엠 엔 알
  return /(?:[lmnbp]|ng|ck)$/.test(said); // a word such as Kim, Bob or Jack; others close on a vowel
}

/** The button the player who got the phone presses: "I am {name}", with the ending the name takes. */
export const receiveText = (t, name) =>
  t(saysConsonant(name) ? 'receive.consonant' : 'receive.vowel', { name: name.trim() });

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
      const button = (className, text, fn) => {
        const node = el('button', className, text);
        node.type = 'button';
        node.addEventListener('click', () => {
          if (used || shell.current !== screen) return;
          used = true;
          fn();
        });
        foot.appendChild(node);
      };
      button('btn', receiveText(t, name), onReceive);
      button('quiet', t('skip'), onSkip);
    },
  });
}
