// Focus chat: how much time, what is in the way, then an hourglass is sized and turned over (stage 6 mock
// 2026-12-23 22:03, glassTool). The result is the company
// card of the 2026-12-24 00:40 mock (ui/workResultBlocks.js). The timer button and clock are the stage 6 ones.
// mountFocusTalk({ body, person, when, daily, pack, frame, onBack }) -> root | null
//   pack = content/ko/_talk/focus-talk.json · frame = content/ko/_talk/frame-talk.json
import { mountTalk } from '../talkFrame.js';
import { readAction } from '../actionStore.js';
import { selfStamp, stampOf } from '../selfStamp.js';
import { text, button, ART_ROCK } from '../ui/talkQuestions.js';
import { workDay, workResultCard, sajuGreeting, resultSection, dayTurn } from '../ui/workResultBlocks.js';
import { TIMES, THINGS, MINUTES, PLAN_CELLS, sizesFor, focusPackReady } from '../focusTalk.js';

const STYLES = `${ART_ROCK}
 [data-talk-play="focus"] .talk__bubble > :first-child { animation:art-rock 4s ease-in-out infinite; }
  /* base.css picks mascots by body colour, so it moved the phone and the screen by chance and left the paper still. */
  [data-talk-play="focus"] .talk__obj > svg { transform-origin:center; animation:art-rock 4s ease-in-out infinite; } 
/* The space in the app's font file is this much wider than in the drawing, which moved the line breaks. */
[data-talk-play="focus"] .talk__bubble :is(h3,p) { word-spacing:-.054em; }
.talk-glass__stage { display:flex; flex-direction:column; gap:16px; min-width:0; }
.talk-glass__sizes { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
.talk .talk-glass__sizes button { align-items:center; justify-content:center; text-align:center; gap:8px; padding:12px 6px; line-height:21px; }
.talk-glass__sizes small { display:block; font-size:13px; line-height:20px; color:var(--color-text-muted); }
.talk .talk-glass__glass { align-self:center; display:grid; place-items:end center; height:206px; min-width:150px; padding:0; border:0; border-radius:16px; background:none; }
.talk-glass__glass:disabled { cursor:default; }
.talk-glass__done { display:grid; place-items:end center; height:206px; }
.talk-glass__art { overflow:visible; transition:width 260ms ease-out, height 260ms ease-out; }
.talk-glass__turn { display:block; }
@media (max-width:300px) { .talk .talk-glass__sizes button { padding:10px 2px; font-size:13px; line-height:19px; } .talk-glass__sizes { gap:6px; } }
/* As drawn: the sizes come in one after another, the rest does not move, and nothing comes in again once the sand has run. */
.talk[data-talk-motion="in"] .talk__act > .talk-glass__stage { animation:none; }
.talk[data-talk-motion="in"] .talk__act:has(.talk-glass__done) > *, .talk[data-talk-motion="in"] .talk__log:has(+ .talk__act .talk-glass__done) > :last-child { animation:none; }
  .talk[data-talk-motion="in"] .talk__act:has(.talk-glass__glass) .talk-glass__sizes button { animation:talk-in 240ms ease-out both; }
  .talk[data-talk-motion="in"] .talk__act:has(.talk-glass__glass) .talk-glass__sizes button:nth-child(2) { animation-delay:60ms; }
  .talk[data-talk-motion="in"] .talk__act:has(.talk-glass__glass) .talk-glass__sizes button:nth-child(3) { animation-delay:120ms; }
.talk-glass__result { display:flex; align-items:center; justify-content:center; gap:20px; padding:8px 0; }
.talk-glass__result b { font-size:18px; line-height:1.6; }
.talk .talk-res button.btn { width:100%; min-height:48px; padding:10px 16px; border:1px solid var(--color-border); border-radius:28px; background:var(--color-surface); color:var(--color-text); }
.talk .talk-res button.btn[hidden], .talk-clock[hidden] { display:none; }
.talk-clock { font-size:32px; line-height:44px; font-weight:600; text-align:center; font-variant-numeric:tabular-nums; }
.talk-mins { display:grid; grid-template-columns:repeat(5,1fr); gap:5px; text-align:center; }
.talk-mins[data-cols="6"] { grid-template-columns:repeat(6,1fr); }
.talk-mins i { display:grid; place-items:center; height:40px; border-radius:8px; font-size:13px; font-style:normal; font-weight:600; }
.talk-mins i[data-full="true"] { background:var(--talk-obj-pencil); color:var(--talk-obj-ink); }
.talk-mins i[data-full="false"] { background:var(--v2-surface-sunken); border:1px dashed var(--v2-ink-faint); }
`;

/** Glass height for the small, middle and large choice. */
const HEIGHTS = [130, 164, 198];
const GLASS = 'M24 20H100C100 62 74 78 66 100 74 122 100 138 100 180H24C24 138 50 122 58 100 50 78 24 62 24 20Z';
const PINK = 'var(--mascot-heart-body)', INK = 'var(--mascot-block-ink)', SKY = 'var(--situation-work)', PAPER = 'var(--talk-obj-paper)',
  METAL = 'var(--talk-obj-metal)', WOOD = 'var(--talk-obj-wood)', WOOD_DEEP = 'var(--talk-obj-wood-deep)', SAND = 'var(--talk-obj-pencil)';

function shape(tag, attrs, children = []) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  for (const child of children) node.appendChild(child);
  return node;
}
const rect = (x, y, width, height, fill, rx = 0, extra = {}) => shape('rect', { x, y, width, height, rx, fill, ...extra });
const path = (d, fill, extra = {}) => shape('path', { d, fill, ...extra });

// The three things on the desk, as drawn.
const THING_ART = {
  phone: () => [rect(18, 4, 28, 54, INK, 6), rect(21, 10, 22, 40, SKY, 2), rect(24, 16, 16, 7, PINK, 3), rect(24, 26, 12, 5, PAPER, 2.5),
    shape('circle', { cx: 32, cy: 54, r: 1.8, fill: METAL })],
  paper: () => [shape('g', { fill: PAPER, stroke: WOOD_DEEP, 'stroke-width': 1.6 }, [
    shape('rect', { x: 8, y: 50, width: 48, height: 8, rx: 1.5 }), shape('rect', { x: 11, y: 42, width: 47, height: 8, rx: 1.5 }),
    shape('rect', { x: 6, y: 34, width: 48, height: 8, rx: 1.5 }), shape('rect', { x: 10, y: 26, width: 46, height: 8, rx: 1.5 }),
    shape('path', { d: 'm12 26 6-12h34l4 12Z' })]),
  path('M22 18h24M20 22h24', 'none', { stroke: METAL, 'stroke-width': 2 })],
  screen: () => [rect(4, 10, 56, 38, INK, 5), rect(8, 14, 48, 30, SKY, 2), rect(11, 17, 26, 17, PAPER, 2),
    rect(24, 24, 28, 17, 'var(--mascot-cloud-body)', 2), path('M26 48h12l2 9H24Z', METAL)],
};
const thingArt = thing => shape('svg', { viewBox: '0 0 64 64', width: 58, height: 58, 'aria-hidden': 'true', focusable: 'false' }, THING_ART[thing]());

let ids = 0;
/** share = the part of the sand still in the top half: 0 before the turn, then 1 running down to 0.5. */
function glass(share, height) {
  const id = `talk-glass-${ids++}`;
  const top = rect(20, 0, 84, 0, SAND), bottom = rect(20, 0, 84, 0, SAND), stream = rect(60.5, 98, 3, 0, SAND);
  const set = k => {
    top.setAttribute('y', String(100 - 62 * k)); top.setAttribute('height', String(62 * k));
    bottom.setAttribute('y', String(180 - 44 * (1 - k))); bottom.setAttribute('height', String(44 * (1 - k)));
    stream.setAttribute('height', String(k > 0 && k < 1 ? 80 : 0));
  };
  set(share);
  const wood = y => rect(14, y, 96, 15, WOOD, 7, { stroke: WOOD_DEEP, 'stroke-width': 1.5 });
  const svg = shape('svg', { viewBox: '0 0 124 200', class: 'talk-glass__art', 'aria-hidden': 'true', focusable: 'false' }, [
    shape('defs', {}, [shape('clipPath', { id }, [shape('path', { d: GLASS })])]),
    path(GLASS, 'var(--color-surface)', { stroke: 'var(--color-border-strong)', 'stroke-width': 3 }),
    shape('g', { 'clip-path': `url(#${id})` }, [top, bottom, stream]), wood(6), wood(179),
  ]);
  const size = h => svg.setAttribute('style', `height:${h}px;width:${h * 0.62}px`);
  size(height);
  return { svg, set, size };
}

const wait = ms => new Promise(done => setTimeout(done, ms));
const SAND_MS = 3200;

export function mountFocusTalk({ body, person = {}, when, daily, pack, frame, onBack = null }) {
  if (!focusPackReady(pack)) return null;
  const self = person.birth ? stampOf(person, person.cal) : selfStamp();
  const copy = (key, vars = {}) => Object.entries(vars).reduce((line, [name, value]) => line.replaceAll(`{${name}}`, value), pack[key]);
  // The frame saves each answer before it paints the tool.
  const sizes = () => sizesFor(readAction('work', when, null, self).progress?.talk?.focus?.answers?.time);
  const tipLine = value => { const line = text(value, 't-body'); line.setAttribute('aria-live', 'polite'); return line; };

  function sizeRow(minutes, onChoose) {
    const row = text('', 'talk-glass__sizes', 'div');
    const choices = minutes.map((min, i) => {
      const choice = button('', () => onChoose(i), `size-${i}`, 'talk__choice');
      const label = text(copy(`tool.size.${i}`), '', 'span'); label.appendChild(text(copy('tool.minutes', { min }), '', 'small'));
      choice.appendChild(label); choice.setAttribute('aria-pressed', 'false'); row.appendChild(choice);
      return choice;
    });
    return { row, choices };
  }

  function mount(parent, onPick) {
    const minutes = sizes();
    let chosen = null, busy = false;
    const stage = text('', 'talk-glass__stage', 'div'); parent.appendChild(stage);
    const tip = tipLine(copy('tool.tip'));
    const art = glass(0, HEIGHTS[1]);
    const turner = button('', () => flip(), 'glass', 'talk-glass__glass'); turner.disabled = true;
    turner.setAttribute('aria-label', copy('tool.flipAria'));
    const rocking = text('', 'talk-glass__turn art-rock', 'span'); rocking.setAttribute('aria-hidden', 'true');
    rocking.appendChild(art.svg); turner.appendChild(rocking);
    const { row, choices } = sizeRow(minutes, i => { if (!busy) choose(i); });
    // Skipping turns nothing: it takes the chosen size, or the middle one.
    const skip = button(copy('tool.skip'), () => { if (!busy) onPick(chosen ?? minutes[1]); }, 'toolSkip');
    stage.append(tip, row, turner, skip);

    function choose(i) {
      chosen = minutes[i];
      choices.forEach((choice, j) => choice.setAttribute('aria-pressed', String(i === j)));
      art.size(HEIGHTS[i]); turner.disabled = false; tip.textContent = copy('tool.ready');
    }
    async function flip() {
      if (busy || chosen === null) return;
      busy = true; turner.disabled = true; skip.remove(); rocking.className = 'talk-glass__turn';
      choices.forEach(choice => { choice.disabled = true; });
      {
        const turn = art.svg.animate?.([{ transform: 'none' }, { transform: 'rotate(180deg)' }], { duration: 620, easing: 'ease-in-out', fill: 'forwards' });
        await wait(640); turn?.cancel();
      }
      tip.textContent = copy('tool.falling');
      await runSand(art.set);
      art.set(0.5); tip.textContent = copy('tool.done', { min: chosen });
      onPick(chosen);
    }
    // Leaving the screen stops the loop; the frame ignores a pick that arrives after that.
    function runSand(set) {
      if (!globalThis.requestAnimationFrame) return wait(SAND_MS);
      const start = performance.now();
      return new Promise(done => (function step(now) {
        const k = Math.min(1, Math.max(0, (now - start) / SAND_MS));
        set(1 - k * 0.5);
        if (k < 1 && stage.isConnected !== false) requestAnimationFrame(step); else done();
      })(start));
    }
  }

  function picked(min) {
    const stage = text('', 'talk-glass__stage', 'div');
    const box = text('', 'talk-glass__done', 'div'); box.setAttribute('aria-hidden', 'true');
    const rocking = text('', 'talk-glass__turn art-rock', 'span');
    const minutes = sizes(), at = Math.max(0, minutes.indexOf(min));
    rocking.appendChild(glass(0.5, HEIGHTS[at]).svg); box.appendChild(rocking);
    const { row, choices } = sizeRow(minutes, () => {});
    choices.forEach((choice, i) => { choice.disabled = true; choice.setAttribute('aria-pressed', String(i === at)); });
    stage.append(tipLine(copy('tool.done', { min })), row, box);
    return stage;
  }

  const say = (key, vars) => (typeof pack[key] === 'string' ? copy(key, vars) : null);
  let day;   // read once, when a result is first drawn
  // One timer per talk, kept by end time so a repaint of the same result goes on from where it was.
  let timer = null; // { answers, total, left, end, on, id }
  function stopTimer() { if (timer) clearTimeout(timer.id); timer = null; }

  function clockButton(answers, min) {
    const words = { start: say('result.plan.button', { min }), stop: say('result.plan.stop'),
      resume: say('result.plan.resume'), done: say('result.plan.done') };
    if (!words.start || !words.stop || !words.resume || !words.done || !say('result.plan.left')) return [];
    if (timer?.answers !== answers || timer?.total !== min * 60) {
      stopTimer();
      timer = { answers, total: min * 60, left: min * 60, end: 0, on: false, id: 0 };
    }
    const own = timer;
    clearTimeout(own.id);
    const clock = text('', 'talk-clock', 'p'); clock.setAttribute('role', 'timer');
    const press = button(words.start, () => {
      if (own !== timer) return;
      if (own.on) { own.left = remaining(); own.on = false; clearTimeout(own.id); }
      else { own.on = true; own.end = Date.now() + own.left * 1000; }
      draw(); wait();
    }, 'planStart', 'btn btn--line');
    const remaining = () => (own.on ? Math.max(0, Math.ceil((own.end - Date.now()) / 1000)) : own.left);
    function draw() {
      own.left = remaining();
      if (!own.left) own.on = false;
      press.hidden = !own.left;
      press.textContent = own.on ? words.stop : own.left < own.total ? words.resume : words.start;
      clock.hidden = !own.on && own.left === own.total;
      clock.textContent = own.left
        ? say('result.plan.left', { m: Math.floor(own.left / 60), ss: String(own.left % 60).padStart(2, '0') }) : words.done;
    }
    // Leaving the screen or starting again takes the clock out of the page, which ends the ticking.
    function wait() {
      clearTimeout(own.id);
      if (own.on) own.id = setTimeout(() => {
        if (own !== timer || clock.isConnected === false) { own.on = false; return; }
        draw(); wait();
      }, 500);
    }
    draw(); wait();
    return [press, clock];
  }

  function resultGlass(min) {
    const top = text('', 'talk-glass__result', 'div');
    const rocking = text('', 'talk-glass__turn art-rock', 'span'); rocking.setAttribute('aria-hidden', 'true');
    rocking.appendChild(glass(0.5, 120).svg); top.appendChild(rocking);
    const name = say('result.glass', { min });
    if (name) top.appendChild(text(name, '', 'b'));
    return top;
  }

  // The chosen time drawn as cells; a time and glass without a written note has no block.
  function plan(answers, min, live) {
    const { time } = answers;
    if (!PLAN_CELLS[time]) return null; // "see now" before the time question: no cells to draw
    const { cells: count, each, cols } = PLAN_CELLS[time], on = min / each;
    const aria = say(count > on ? 'result.plan.aria' : 'result.plan.aria.full', { cells: count, on, rest: count - on });
    const [work, rest, note] = ['result.plan.work', 'result.plan.rest', `result.plan.${time}.${min}.note`].map(k => say(k));
    if (!aria || !work || !rest || !note) return null;
    const cells = text('', 'talk-mins', 'div'); cells.setAttribute('role', 'img'); cells.setAttribute('aria-label', aria); cells.setAttribute('data-motion-chart', '');
    cells.setAttribute('data-cols', String(cols));
    for (let i = 0; i < count; i += 1) {
      const full = i < on, cell = text(full ? work : rest, '', 'i');
      cell.setAttribute('data-full', String(full));
      cell.setAttribute('data-motion', 'show'); cell.setAttribute('data-step', String(i)); cells.appendChild(cell);
    }
    // An earlier round keeps its button, which the frame disables, and has no clock.
    const start = say('result.plan.button', { min });
    const controls = live ? clockButton(answers, min) : start ? [button(start, () => {}, 'planStart', 'btn btn--line')] : [];
    const daily = say(`result.daily.${dayTurn(when).ten}`);
    return resultSection(say('result.plan.title', { time: copy(`time.${time}.label`) }), [cells, text(note), daily && text(daily), ...controls]);
  }

  function result(answers, min, live) {
    day ??= workDay(person, when);
    const { time, thing } = answers;
    return { controls: true, node: workResultCard({ say, day, art: resultGlass(min), topic: plan(answers, min, live),
      todo: { title: say(`result.todo.${thing}.title`), tag: say(`result.todo.${thing}.tag`), job: say(`result.todo.${thing}.job`) },
      fold: { title: say('result.fold.title'), lines: [say(`result.fold.time.${time}`), say(`result.fold.thing.${thing}`)] } }) };
  }

  const options = (step, values) => values.map(value => ({ value, label: copy(`${step}.${value}.label`) }));
  const lines = step => ({ say: value => copy(`${step}.${value}.say`), reply: value => copy(`${step}.${value}.reply`) });
  const play = {
    plainLast: true,
    id: 'focus', title: copy('title'), tag: copy('tag'), asked: copy('asked'), opening: sajuGreeting(pack, person, when),
    skipReply: '', worry: 'thing',
    steps: [
      { id: 'time', kind: 'row', question: copy('question.time'), options: options('time', TIMES), ...lines('time') },
      { id: 'thing', kind: 'objs', question: copy('question.thing'), again: copy('again.thing'),
        options: options('thing', THINGS).map(option => ({ ...option, art: () => thingArt(option.value) })), ...lines('thing') },
    ],
    tool: { values: MINUTES, question: copy('tool.question'), auto: () => sizes()[1], mount, picked, art: resultGlass },
    result,
  };
  // As drawn, the button that opens this result has its own words.
  const root = mountTalk({ body, play, frame: frame && { ...frame, meaning: copy('tool.toResult') }, when, self, onBack });
  if (root) { const style = document.createElement('style'); style.textContent = STYLES; root.appendChild(style); }
  return root;
}
