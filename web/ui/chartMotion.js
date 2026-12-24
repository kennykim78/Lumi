/**
 * The one shared part for chart motion. Basis: Kenny 12-24 09:47 (ORDERS 2026-12-24 09:49, item 1).
 * A chart plays once, when about a third of it is first in view (in a closed section: when it opens).
 * The end state is the drawing itself: nothing here changes values, texts, attributes or layout, so without
 * the Web Animations API, or with reduced motion, the chart is simply there.
 *
 * Hook: animateCharts(node) once on a built result node (attached or not).
 * Mark a piece: data-motion="grow-right|grow-left|grow-up|grow-down|value|show|pop|drop|ring"
 *               data-step="n" (start = n * 140 ms, fractions allowed; "value" starts after the bar of its step).
 * A chart is an svg.lumi-chart or an element with data-motion-chart; other pieces belong to the node itself.
 */
export const STEP = 140;
export const DURATION = 450;
const EASE = 'ease-out';
const SEEN = 1 / 3;

const scale = (axis, origin) => ({ origin, frames: [{ transform: `scale${axis}(0)` }, { transform: `scale${axis}(1)` }] });
const fade = [{ opacity: 0 }, { opacity: 1 }];

const KINDS = {
  'grow-right': scale('X', 'left center'),
  'grow-left': scale('X', 'right center'),
  'grow-up': scale('Y', 'center bottom'),
  'grow-down': scale('Y', 'center top'),
  value: { frames: fade, duration: 250, after: DURATION },
  show: { frames: fade },
  pop: { origin: 'center', frames: [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }] },
  drop: { frames: [{ transform: 'translateY(-24px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }] },
  // Fills from nothing to the drawn stroke-dasharray / offset: only the start is given.
  ring: { frames: [{ strokeDasharray: '0px 9999px', offset: 0 }], duration: 1100 },
};

/** When a piece starts and how long it takes, in ms. null for an unknown kind. */
export function motionTiming(kind, step = 0) {
  const spec = Object.hasOwn(KINDS, kind) ? KINDS[kind] : null;
  if (!spec) return null;
  return { delay: Math.round((Number(step) || 0) * STEP) + (spec.after || 0), duration: spec.duration || DURATION };
}

// A score ring drawn in CSS (conic-gradient up to --talk-score %) moves by that number. The browser can
// only count a property up once it is registered as a number.
let counting = null;
function canCountScore() {
  if (counting !== null) return counting;
  if (typeof globalThis.CSS?.registerProperty !== 'function') return (counting = false);
  try { globalThis.CSS.registerProperty({ name: '--talk-score', syntax: '<number>', inherits: true, initialValue: '0' }); }
  catch (error) { if (error?.name !== 'InvalidModificationError') return (counting = false); } // already registered
  return (counting = true);
}

const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true;
const waiting = new WeakMap(); // chart -> { animations, stop }

function prepare(piece) {
  const kind = piece.getAttribute('data-motion');
  const timing = motionTiming(kind, piece.getAttribute('data-step'));
  if (!timing || typeof piece.animate !== 'function') return null;
  let { origin, frames } = KINDS[kind];
  if (kind === 'ring' && !piece.ownerSVGElement) {
    if (!canCountScore()) return null;
    frames = [{ '--talk-score': 0, offset: 0 }];
  }
  if (origin) {
    if (piece.ownerSVGElement) piece.style.transformBox = 'fill-box';
    piece.style.transformOrigin = origin;
  }
  try {
    const animation = piece.animate(frames, { ...timing, easing: EASE, fill: 'backwards' });
    animation.pause();
    return animation;
  } catch { return null; } // an engine that cannot take these frames shows the end state
}

/** Calls play() once, when the chart is first seen. Returns the way to stop watching. */
function whenSeen(chart, play) {
  if (typeof globalThis.IntersectionObserver === 'function') {
    const observer = new globalThis.IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= SEEN - 0.01)) return;
      observer.disconnect(); play();
    }, { threshold: SEEN });
    observer.observe(chart);
    return () => observer.disconnect();
  }
  const fold = chart.closest?.('details');
  if (fold && !fold.open) {
    const opened = () => { if (!fold.open) return; stop(); play(); };
    const stop = () => fold.removeEventListener('toggle', opened);
    fold.addEventListener('toggle', opened);
    return stop;
  }
  play();
  return () => {};
}

const piecesOf = node => [
  ...(node.matches?.('[data-motion]') ? [node] : []),
  ...node.querySelectorAll('[data-motion]'),
];

/** Sets up every marked piece inside `node`. Calling it again for the same chart does nothing. */
export function animateCharts(node) {
  if (typeof node?.querySelectorAll !== 'function' || reduced()) return node;
  const charts = new Map();
  for (const piece of piecesOf(node)) {
    const chart = piece.closest?.('[data-motion-chart], .lumi-chart') || node;
    if (!charts.has(chart)) charts.set(chart, []);
    charts.get(chart).push(piece);
  }
  for (const [chart, pieces] of charts) {
    if (waiting.has(chart)) continue;
    const animations = pieces.map(prepare).filter(Boolean);
    if (!animations.length) continue;
    const entry = { animations, stop: () => {} };
    waiting.set(chart, entry);
    entry.stop = whenSeen(chart, () => { for (const animation of animations) animation.play(); });
  }
  return node;
}

/** Puts every chart inside `node` in its end state at once (an earlier result that is drawn again). */
export function stillCharts(node) {
  if (typeof node?.querySelectorAll !== 'function') return node;
  for (const piece of piecesOf(node)) {
    const chart = piece.closest?.('[data-motion-chart], .lumi-chart') || node;
    const entry = waiting.get(chart);
    if (!entry) continue;
    entry.stop();
    for (const animation of entry.animations) animation.cancel();
    entry.animations = [];
  }
  return node;
}
