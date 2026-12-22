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

/** The popstate that our own history.back() fired: a play opened right after must not read it as a press. */
let ownPop = null;

/** history.back() of our own: the popstate it fires is nobody's press. */
function takeBackEntry(win) {
  win.addEventListener('popstate', event => { ownPop = event; }, { once: true });
  win.history.back();
}

/** A reload during a play keeps the held entry, at the room's own address: left there, one Back press would
 * seem to do nothing. No play is up when this module loads, so such an entry is a leftover. */
export function dropLeftoverHold(win = globalThis.window) {
  if (win?.history?.state?.lumiPlay) takeBackEntry(win);
}
dropLeftoverHold();

/**
 * Makes the phone's Back button run `press`, by holding one history entry at the same address.
 * Returns { release(takeBack) }: takeBack removes the entry, and is false when the address has already changed.
 */
function holdBack(win, press) {
  const history = win?.history;
  if (!history?.pushState) return { release() {} };
  let held = false;
  const push = () => { history.pushState({ ...history.state, lumiPlay: true }, ''); held = true; };
  const pop = event => {
    if (event === ownPop) return;
    held = false;
    if (press()) push();
  };
  push();
  win.addEventListener('popstate', pop);
  return {
    release(takeBack) {
      win.removeEventListener('popstate', pop);
      if (!takeBack || !held) return;
      held = false;
      takeBackEntry(win);
    },
  };
}

/**
 * show({ title, tag, night, onBack, paint(body, foot, screen) }) replaces the screen.
 * `screen` has later / every / onCleanup, which end when the next screen shows.
 * The same three on the shell live until dispose.
 */
export function mountShell({ host, onExit, backLabel, doc = document, win = doc.defaultView, matchMedia = globalThis.matchMedia?.bind(globalThis) }) {
  const el = (tag, className) => { const node = doc.createElement(tag); node.className = className; return node; };
  ensurePlayStyles(doc);
  const root = el('div', 'play-root'), frame = el('div', 'screen');
  root.appendChild(frame);
  // The app root around us is aria-live="polite": without this a screen reader reads a secret out by itself.
  // Public changes (time up, result) are new screens, and their heading takes the focus.
  root.setAttribute('aria-live', 'off');
  const session = scope();
  let current = null, onBack = null, uncover = null, disposed = false;
  session.onCleanup(hideTabBar(doc));

  /** What the arrow and the phone's Back both do. */
  const stepBack = () => { if (!disposed) (uncover ?? onBack ?? exit)(); };
  /** Something lies over the screen: Back runs `close` once instead of leaving. Returns the same closing. */
  function cover(close) {
    const closing = () => {
      if (uncover !== closing) return;
      uncover = null;
      close();
    };
    uncover = closing;
    return closing;
  }
  function close(takeBack) {
    if (disposed) return;
    disposed = true;
    entry.release(takeBack);
    current?.stop();
    session.stop();
    frame.replaceChildren();
    root.remove();
  }
  /** Used when the address has moved on: the history entry stays where it is. */
  const dispose = () => close(false);
  function exit() {
    if (disposed) return;
    close(true);
    onExit?.();
  }
  function show({ title = '', tag = null, night = false, onBack: back = null, paint }) {
    if (disposed) return;
    current?.stop();
    const screen = current = scope();
    onBack = back;
    uncover = null;
    root.className = night ? 'play-root phone--night' : 'play-root';
    const head = el('div', 'head'), button = el('button', 'back'), heading = el('h2', '');
    button.type = 'button';
    button.textContent = '←';
    button.setAttribute('aria-label', backLabel);
    button.addEventListener('click', stepBack);
    heading.textContent = title;
    head.appendChild(button);
    head.appendChild(heading);
    if (tag) head.appendChild(tag);
    const body = el('div', 'body'), foot = el('div', 'foot');
    // Choosing another person on a gathered page repaints it: the focus stays on that row of people.
    const onPeople = doc.activeElement?.closest?.('.whos');
    frame.replaceChildren(head, body, foot);
    paint(body, foot, screen);
    if (current !== screen || disposed) return;
    const chosen = onPeople && body.querySelector('.whos [aria-pressed="true"]');
    if (chosen) {
      chosen.focus({ preventScroll: true });
      return;
    }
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
    // a name on a plain span is not exposed to screen readers
    tag.setAttribute('role', 'img');
    tag.setAttribute('aria-label', label);
    tag.appendChild(icon);
    tag.appendChild(number);
    return tag;
  }

  host.appendChild(root);
  const entry = holdBack(win, () => { stepBack(); return !disposed; });
  return {
    root, show, cover, dispose, exit, countTag,
    later: session.later, every: session.every, onCleanup: session.onCleanup,
    get current() { return current; },
    get disposed() { return disposed; },
    reducedMotion: matchMedia?.('(prefers-reduced-motion: reduce)').matches === true,
  };
}
