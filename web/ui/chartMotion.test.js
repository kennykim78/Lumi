// Stand-in nodes only: timing, when it plays and the fallbacks. The real drawing is checked in a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { animateCharts, stillCharts, motionTiming } from './chartMotion.js';
import { valueBars, dayColumns, elementWheel, nineCells, needCells, starCells, stepStair, givingArrows } from './charts.js';

function piece(kind, step, chart, log) {
  const attrs = { 'data-motion': kind, 'data-step': String(step) };
  return {
    style: {}, ownerSVGElement: {},
    getAttribute: name => attrs[name] ?? null,
    closest: () => chart,
    animate(frames, options) {
      const animation = { frames, options, state: 'running',
        pause() { this.state = 'paused'; }, play() { this.state = 'played'; }, cancel() { this.state = 'cancelled'; } };
      log.push(animation);
      return animation;
    },
  };
}
function scene(marks, chartExtra = {}) {
  const log = [], chart = { ...chartExtra };
  const pieces = marks.map(([kind, step]) => piece(kind, step, chart, log));
  return { log, chart, node: { querySelectorAll: () => pieces } };
}
function withGlobals(values, run) {
  const before = Object.fromEntries(Object.keys(values).map(key => [key, globalThis[key]]));
  Object.assign(globalThis, values);
  try { run(); } finally { Object.assign(globalThis, before); }
}
function fakeObserver() {
  const made = [];
  class Observer {
    constructor(callback, options) { this.callback = callback; this.options = options; this.gone = false; made.push(this); }
    observe(target) { this.target = target; }
    disconnect() { this.gone = true; }
    see(ratio) { this.callback([{ isIntersecting: ratio > 0, intersectionRatio: ratio }]); }
  }
  return { made, Observer };
}
const calm = matches => () => ({ matches });

test('timing: 0.14 s apart, 0.45 s each, value text after its bar, ring 1.1 s', () => {
  assert.deepEqual(motionTiming('grow-right', 2), { delay: 280, duration: 450 });
  assert.deepEqual(motionTiming('value', 2), { delay: 730, duration: 250 });
  assert.deepEqual(motionTiming('ring'), { delay: 0, duration: 1100 });
  assert.equal(motionTiming('spin'), null);
});

test('waits for a third of the chart, then plays once', () => {
  const { made, Observer } = fakeObserver();
  withGlobals({ IntersectionObserver: Observer, matchMedia: calm(false) }, () => {
    const { log, chart, node } = scene([['grow-up', 0], ['value', 0]]);
    assert.equal(animateCharts(node), node);
    animateCharts(node);
    assert.equal(made.length, 1);
    assert.equal(made[0].target, chart);
    assert.deepEqual(log.map(a => [a.state, a.options.fill, a.options.easing]), [['paused', 'backwards', 'ease-out'], ['paused', 'backwards', 'ease-out']]);
    made[0].see(0.1);
    assert.equal(log[0].state, 'paused');
    made[0].see(0.4);
    assert.deepEqual(log.map(a => a.state), ['played', 'played']);
    assert.equal(made[0].gone, true);
  });
});

test('reduce-motion setting on: charts are animated all the same', () => {
  const run = setting => {
    let log;
    withGlobals({ IntersectionObserver: undefined, matchMedia: calm(setting) }, () => {
      const made = scene([['show', 0]]);
      animateCharts(made.node);
      log = made.log.map(a => a.state);
    });
    return log;
  };
  assert.deepEqual(run(true), ['played']);
  assert.deepEqual(run(true), run(false));
});

test('without IntersectionObserver: plays at once, and in a closed section when it is opened', () => {
  withGlobals({ IntersectionObserver: undefined, matchMedia: undefined }, () => {
    const open = scene([['show', 0]]);
    animateCharts(open.node);
    assert.equal(open.log[0].state, 'played');
    let toggled;
    const fold = { open: false, addEventListener: (_, fn) => { toggled = fn; }, removeEventListener: () => { toggled = null; } };
    const shut = scene([['show', 0]], { closest: () => fold });
    animateCharts(shut.node);
    assert.equal(shut.log[0].state, 'paused');
    fold.open = true; toggled();
    assert.equal(shut.log[0].state, 'played');
    assert.equal(toggled, null);
  });
});

test('stillCharts: the end state at once, and no later play', () => {
  const { made, Observer } = fakeObserver();
  withGlobals({ IntersectionObserver: Observer, matchMedia: undefined }, () => {
    const { log, node } = scene([['drop', 1]]);
    stillCharts(animateCharts(node));
    assert.equal(log[0].state, 'cancelled');
    assert.equal(made[0].gone, true);
  });
});

test('a node without a DOM, or a piece that cannot animate, is left as drawn', () => {
  const bare = {};
  assert.equal(animateCharts(bare), bare);
  withGlobals({ matchMedia: undefined }, () => {
    const node = { querySelectorAll: () => [{ getAttribute: () => 'show', closest: () => null }] };
    assert.equal(animateCharts(node), node);
  });
});

test('every result chart marks its pieces; marks change no value text or label', () => {
  const marks = svg => [...svg.matchAll(/data-motion="([a-z-]+)" data-step="([\d.]+)"/g)].map(m => `${m[1]}@${m[2]}`);
  assert.deepEqual(marks(valueBars({ rows: [{ label: 'a', value: 1, max: 2, valueText: '+1' }, { label: 'b', value: 0, max: 2, valueText: '0' }],
    cautionLabel: 'c', goodLabel: 'g', ariaLabel: 'x' })), ['grow-right@0', 'value@0', 'pop@1', 'value@1']);
  assert.deepEqual(marks(dayColumns({ ariaLabel: 'x', days: [{ value: -2, valueText: '−2', date: '1', day: 'd' }, { value: 2, valueText: '+2', date: '2', day: 'd' }] })),
    ['grow-down@0', 'value@0', 'grow-up@1', 'value@1']);
  assert.deepEqual(marks(elementWheel({ counts: { wood: 1 }, ariaLabel: 'x' })), [0, 1, 2, 3, 4].map(i => `show@${i}`));
  assert.deepEqual(marks(needCells({ filled: [], total: 6, ariaLabel: 'x' })), [0, 1, 2, 3, 4, 5].map(i => `show@${i}`));
  assert.equal(marks(nineCells({ people: [{ value: 3, label: 'a' }], ariaLabel: 'x' })).length, 9);
  assert.deepEqual(marks(starCells({ names: {}, marks: [{ element: 'fire', lines: [] }], ariaLabel: 'x' })), [0, 1, 2, 3].map(i => `show@${i}`));
  assert.deepEqual(marks(stepStair({ stepLabels: [], from: 1, to: 3, moveLabel: 'm', ariaLabel: 'x' })),
    ['show@0', 'show@1', 'show@2', 'show@3', 'show@4', 'show@10.5', 'drop@7.2']);
  assert.deepEqual(marks(givingArrows({ left: { value: 2, name: 'a', label: 'l' }, right: { value: -1, name: 'b', label: 'r' }, ariaLabel: 'x' })),
    ['value@0', 'grow-right@0', 'value@0', 'grow-left@5', 'value@5', 'value@5']);
});

test('a ring drawn in CSS counts --talk-score up from 0; without registration it stays as drawn', () => {
  const log = [], ring = piece('ring', 0, null, log);
  delete ring.ownerSVGElement;
  ring.closest = selector => selector === 'details' ? null : ring;
  const registered = [];
  withGlobals({ matchMedia: calm(false), IntersectionObserver: undefined, CSS: { registerProperty: rule => registered.push(rule.name) } }, () => {
    animateCharts({ querySelectorAll: () => [ring] });
  });
  assert.deepEqual(registered, ['--talk-score']);
  assert.deepEqual(log[0].frames, [{ '--talk-score': 0, offset: 0 }]);
  assert.equal(log[0].state, 'played');
});
