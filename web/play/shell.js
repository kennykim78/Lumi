/* Shell of the group play: header with back, body, foot. Owns the screen's timers and cleanups.
 * Memory only. All words come from the caller. */
const SHEETS = ['play-tokens.css', 'play.css'];
const SVG = 'http://www.w3.org/2000/svg';

export function ensurePlayStyles(doc = document) {
  if (!doc?.head || typeof doc.querySelector !== 'function') return false;
  for (const name of SHEETS) {
    if (doc.querySelector(`link[data-play-style="${name}"]`)) continue;
    const link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL(`../../public/assets/${name}`, import.meta.url).href;
    link.setAttribute('data-play-style', name);
    doc.head.appendChild(link);
  }
  return true;
}

/** The approved frames have no tab bar, and it would lie over the foot. Returns how to put it back. */
function hideTabBar(doc) {
  const bar = doc.querySelector?.('.tabbar');
  if (!bar || bar.hidden) return () => {};
  const had = doc.body.classList.contains('has-tabbar');
  bar.hidden = true;
  doc.body.classList.remove('has-tabbar');
  return () => {
    bar.hidden = false;
    if (had) doc.body.classList.add('has-tabbar');
  };
}

/** Timers and cleanups that end together. After stop() nothing new starts. */
function scope() {
  const cancels = new Set();
  let stopped = false;
  return {
    later(fn, ms) {
      if (stopped) return;
      const cancel = () => clearTimeout(id);
      const id = setTimeout(() => { cancels.delete(cancel); fn(); }, ms);
      cancels.add(cancel);
    },
    every(fn, ms) {
      if (stopped) return;
      const id = setInterval(fn, ms);
      cancels.add(() => clearInterval(id));
    },
    onCleanup(fn) { if (stopped) fn(); else cancels.add(fn); },
    stop() {
      if (stopped) return;
      stopped = true;
      for (const cancel of cancels) cancel();
      cancels.clear();
    },
  };
}

/**
 * show({ title, tag, night, onBack, paint(body, foot, screen) }) replaces the screen.
 * `screen` has later / every / onCleanup, which end when the next screen shows.
 * The same three on the shell live until dispose.
 */
export function mountShell({ host, onExit, backLabel, doc = document, matchMedia = globalThis.matchMedia?.bind(globalThis) }) {
  const el = (tag, className) => { const node = doc.createElement(tag); node.className = className; return node; };
  ensurePlayStyles(doc);
  const root = el('div', 'play-root'), frame = el('div', 'screen');
  root.appendChild(frame);
  const session = scope();
  let current = null, onBack = null, disposed = false;
  session.onCleanup(hideTabBar(doc));

  function dispose() {
    if (disposed) return;
    disposed = true;
    current?.stop();
    session.stop();
    frame.replaceChildren();
    root.remove();
  }
  function exit() {
    if (disposed) return;
    dispose();
    onExit?.();
  }
  function show({ title = '', tag = null, night = false, onBack: back = null, paint }) {
    if (disposed) return;
    current?.stop();
    const screen = current = scope();
    onBack = back;
    root.className = night ? 'play-root phone--night' : 'play-root';
    const head = el('div', 'head'), button = el('button', 'back'), heading = el('h2', '');
    button.type = 'button';
    button.textContent = '←';
    button.setAttribute('aria-label', backLabel);
    button.addEventListener('click', () => { if (!disposed) (onBack ?? exit)(); });
    heading.textContent = title;
    head.appendChild(button);
    head.appendChild(heading);
    if (tag) head.appendChild(tag);
    const body = el('div', 'body'), foot = el('div', 'foot');
    frame.replaceChildren(head, body, foot);
    paint(body, foot, screen);
    if (current !== screen || disposed) return;
    const target = body.querySelector('h3') ?? heading;
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    // A new screen starts at its header, wherever the last one was scrolled to.
    root.scrollIntoView?.({ block: 'start' });
  }
  /** The people count at the right of the header. */
  function countTag(count, label) {
    const tag = el('span', 'tag'), icon = doc.createElementNS(SVG, 'svg');
    const head = doc.createElementNS(SVG, 'circle'), torso = doc.createElementNS(SVG, 'path');
    for (const [name, value] of Object.entries({ viewBox: '0 0 20 20', width: 15, height: 15, 'aria-hidden': 'true' })) icon.setAttribute(name, value);
    for (const [name, value] of Object.entries({ cx: 10, cy: 6, r: 4.2, fill: 'currentColor' })) head.setAttribute(name, value);
    torso.setAttribute('d', 'M2 19q0-8 8-8t8 8Z');
    torso.setAttribute('fill', 'currentColor');
    icon.appendChild(head);
    icon.appendChild(torso);
    const number = doc.createElement('span');
    number.textContent = String(count);
    tag.setAttribute('aria-label', label);
    tag.appendChild(icon);
    tag.appendChild(number);
    return tag;
  }

  host.appendChild(root);
  return {
    root, show, dispose, exit, countTag,
    later: session.later, every: session.every, onCleanup: session.onCleanup,
    get current() { return current; },
    get disposed() { return disposed; },
    reducedMotion: matchMedia?.('(prefers-reduced-motion: reduce)').matches === true,
  };
}
