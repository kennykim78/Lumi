/* Shell of the group play: header with back, body, foot. Owns the screen's timers and cleanups.
 * Memory only. All words come from the caller. */
/* In cascade order: the two base sheets, then one per game. */
const BASE_SHEETS = ['play-tokens.css', 'play.css'];
const SHEETS = [...BASE_SHEETS, ...['bomb', 'nunchi', 'gauge', 'together', 'mind', 'mafia', 'ideal', 'box', 'balloon'].map(name => `play-${name}.css`)];
const SVG = 'http://www.w3.org/2000/svg';
const DOUBLE_TAP_MS = 350;
const DOUBLE_TAP_PX = 24;
/* Game sheets reuse class names, so only the one of the game on screen applies; the rest wait, downloaded. */
let gameSheet = null;
const mediaOf = name => (BASE_SHEETS.includes(name) || name === gameSheet ? '' : 'not all');

/** Adds one play sheet once. A failed one is taken out again, so the next call asks anew. */
export function loadSheet(name, doc = globalThis.document) {
  if (!doc?.head || typeof doc.querySelector !== 'function') return Promise.resolve(false);
  const find = sheet => doc.querySelector(`link[data-play-style="${sheet}"]`);
  const old = find(name);
  if (old) return old.sheetLoad ?? Promise.resolve(true);
  const link = doc.createElement('link');
  link.rel = 'stylesheet';
  link.media = mediaOf(name);
  link.href = new URL(`../../public/assets/${name}`, import.meta.url).href;
  link.setAttribute('data-play-style', name);
  link.sheetLoad = new Promise(resolve => {
    link.onload = () => resolve(true);
    link.onerror = () => { link.remove(); resolve(false); };
  });
  // A sheet asked for again still goes before the sheets that override it.
  const later = SHEETS.slice(SHEETS.indexOf(name) + 1).map(find).find(Boolean);
  if (later) doc.head.insertBefore(link, later);
  else doc.head.appendChild(link);
  return link.sheetLoad;
}

export const gameSheetInUse = () => gameSheet;

/** Switches to one game's sheet, asking for it if it is not here. */
export function useSheet(name, doc = globalThis.document) {
  gameSheet = name;
  for (const link of doc?.head?.querySelectorAll?.('link[data-play-style]') ?? []) {
    link.media = mediaOf(link.getAttribute('data-play-style'));
  }
  return loadSheet(name, doc);
}

export const loadAllSheets = doc => Promise.all(SHEETS.map(name => loadSheet(name, doc)));

export function ensurePlayStyles(doc = document) {
  if (!doc?.head || typeof doc.querySelector !== 'function') return false;
  BASE_SHEETS.forEach(name => loadSheet(name, doc));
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
export function mountShell({ host, onExit, backLabel, doc = document, win = doc.defaultView }) {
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

  /* The second half of a double tap lands on the next screen's button, and could play a secret turn unseen.
   * A tap that follows one which changed the screen, right away and on the same spot, is nobody's choice.
   * Keyboard presses (detail 0) and repeated taps on one screen stay free. */
  let screenNo = 0, lastTap = null, stray = false;
  const swallow = event => { event.preventDefault(); event.stopPropagation(); };
  root.addEventListener?.('pointerdown', event => {
    const gap = lastTap ? event.timeStamp - lastTap.time : -1; // negative: the clock was reset, not a double tap
    stray = gap >= 0 && gap < DOUBLE_TAP_MS && screenNo !== lastTap.screen
      && Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < DOUBLE_TAP_PX;
    if (stray) swallow(event);
    else lastTap = { time: event.timeStamp, x: event.clientX, y: event.clientY, screen: screenNo };
  }, true);
  root.addEventListener?.('click', event => { if (stray && event.detail) swallow(event); }, true);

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
    guardPageBelow();
    onExit?.();
  }
  /* A double tap on the way out: its second half would press whatever lies under the play, such as the room's
   * own back arrow. The root is gone by then, so the page listens, only for as long as such a half can come. */
  function guardPageBelow() {
    if (!lastTap || !doc.addEventListener) return;
    const spot = lastTap;
    let below = false;
    const down = event => {
      const gap = event.timeStamp - spot.time;
      below = gap >= 0 && gap < DOUBLE_TAP_MS && Math.hypot(event.clientX - spot.x, event.clientY - spot.y) < DOUBLE_TAP_PX;
      if (below) swallow(event);
    };
    const click = event => { if (below && event.detail) swallow(event); };
    doc.addEventListener('pointerdown', down, true);
    doc.addEventListener('click', click, true);
    win?.setTimeout(() => {
      doc.removeEventListener('pointerdown', down, true);
      doc.removeEventListener('click', click, true);
    }, DOUBLE_TAP_MS * 2);
  }
  function show({ title = '', tag = null, night = false, onBack: back = null, paint }) {
    if (disposed) return;
    current?.stop();
    screenNo++;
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
    /** A screen swapped its buttons in place: a second tap on the same spot is as stray as on a new screen. */
    repainted() { screenNo++; },
    later: session.later, every: session.every, onCleanup: session.onCleanup,
    get current() { return current; },
    get disposed() { return disposed; },
  };
}
