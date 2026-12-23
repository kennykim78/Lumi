/* Hold to see, frames 16 and 17 of the approved mockup. All words come from content/ko/_play/parts.json.
 * The answer is built only while it is open and leaves the DOM when the finger does. */
import { lobbyText } from './lobby.js';

export const HOLD_OPEN_MS = 5000;
const HOLD_KEYS = [' ', 'Enter'];

/** Opening and closing remove the pressed button: give keyboard focus a place again, only if it was lost. */
export function focusIfLost(doc, node) {
  const at = doc.activeElement;
  if (at && at !== doc.body && at.isConnected !== false) return;
  if (node?.tagName.toLowerCase() === 'h3') node.setAttribute('tabindex', '-1');
  node?.focus({ preventScroll: true });
}

/**
 * @param {object} options
 * @param {object} options.shell mounted play shell
 * @param {object} options.pack loaded parts pack
 * @param {string} options.title
 * @param {string} options.name the only one who may look
 * @param {string} options.art svg of frame 16, our own markup
 * @param {() => { art: string, heading: string, text: string }} options.secret asked only when opening
 * @param {() => void} options.onDone
 * @param {() => void} [options.onBack]
 */
export function showHold({ shell, pack, title, name, art, secret, onDone, onBack, doc = document }) {
  const t = lobbyText(pack);
  const el = (tag, className = '', text = '') => {
    const node = doc.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  shell.show({
    title, onBack,
    paint(body, foot, screen) {
      body.className = 'body body--mid';
      let held = null, isOpen = false, run = 0, done = false, seen = false;
      const live = () => !done && !shell.disposed && shell.current === screen;

      const finishButton = el('button', 'btn', t('hold.done'));
      finishButton.type = 'button';
      const finish = () => {
        if (!live()) return;
        close();
        done = true;
        onDone();
      };
      // A second finger sends no click, so the press counts too.
      finishButton.addEventListener('pointerdown', finish);
      finishButton.addEventListener('click', finish);

      function close() {
        held = null;
        run++;
        if (!isOpen) return;
        isOpen = false;
        paintClosed();
        focusIfLost(doc, body.querySelector('button'));
      }
      function open() {
        if (!live() || isOpen) return false;
        const answer = secret();
        isOpen = true;
        const picture = el('div', 'art');
        picture.innerHTML = answer.art;
        const words = el('div', 'h');
        words.appendChild(el('h3', '', answer.heading));
        words.appendChild(el('p', '', answer.text));
        body.replaceChildren(picture, words);
        seen = true;
        foot.replaceChildren(finishButton);
        focusIfLost(doc, body.querySelector('h3'));
        return true;
      }
      function paintClosed() {
        const press = el('button', 'hold');
        press.type = 'button';
        press.innerHTML = art;
        press.appendChild(el('b', '', t('hold.press', { name })));
        press.addEventListener('pointerdown', event => {
          if (event.button > 0 || held !== null) return;
          event.preventDefault();
          if (open()) held = event.pointerId;
        });
        press.addEventListener('keydown', event => {
          if (!HOLD_KEYS.includes(event.key) || held !== null) return;
          event.preventDefault();
          if (open()) held = event.key;
        });
        press.addEventListener('contextmenu', event => event.preventDefault());
        body.replaceChildren(press);

        const timed = el('button', 'quiet', t('hold.timed'));
        timed.type = 'button';
        timed.addEventListener('click', () => {
          if (!open()) return;
          const mine = ++run;
          screen.later(() => { if (mine === run) close(); }, HOLD_OPEN_MS);
        });
        // Frame 16 has no done button. After a first look it stays, so one finger can press it.
        foot.replaceChildren(...(seen ? [finishButton, timed] : [timed]));
      }

      // The pressed button leaves the screen on opening, so the release is heard on the page.
      const release = event => { if (held !== null && event.pointerId === held) close(); };
      const listeners = {
        pointerup: release,
        pointercancel: release,
        keyup: event => { if (held !== null && event.key === held) close(); },
        visibilitychange: () => close(),
      };
      for (const [type, fn] of Object.entries(listeners)) doc.addEventListener(type, fn);
      screen.onCleanup(() => {
        for (const [type, fn] of Object.entries(listeners)) doc.removeEventListener(type, fn);
      });

      paintClosed();
    },
  });
}

/** Calls back on every hide and show of the page while `screen` is the one on show. */
export function onVisibility(doc, shell, screen, fn) {
  const seen = () => { if (shell.current === screen && !shell.disposed) fn(doc.visibilityState === 'hidden'); };
  doc.addEventListener?.('visibilitychange', seen);
  screen.onCleanup(() => doc.removeEventListener?.('visibilitychange', seen));
}

/** A private screen gives way to its pass-the-phone page when the phone is locked, called or put away. */
export function coverOnHide(doc, shell, screen, cover) {
  onVisibility(doc, shell, screen, hidden => { if (hidden) cover(); });
}
