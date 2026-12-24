// Work person chat: who they are, how differently the two work, then one knot on each thread is tied
// (stage 6 mock 2026-12-23 22:03, threadTool). The result is the company card of the 2026-12-24 00:40 mock.
// mountCoworkerTalk({ body, person, when, pairId, paired, labels, pack, frame, onBack }) -> root | null
//   pack = loadCoworkerTalkPack() · frame = content/ko/_talk/frame-talk.json
//   paired (judgePair) and labels {me, them} give the result; without them the chat ends at the tied thread.
//   With pairId the couple screen already has the head row, and the answers are kept per pair.
import { mountTalk } from '../talkFrame.js';
import { selfStamp, stampOf } from '../selfStamp.js';
import { text, button, ART_ROCK } from '../ui/talkQuestions.js';
import { RELS, KNOTS, DIFF, TIES, AUTO_TIE, diffBand, coworkerPackReady, chartLines, pairFacts, heldElements } from '../coworkerTalk.js';
import { t } from '../i18nClient.js';
import { hasJongseong, resolveParticles } from '../../locale/ko/particles.js';
import { Mascot } from '../ui/mascot.js';
import { workResultCard, resultSection } from '../ui/workResultBlocks.js';
import { PAIR_STYLES, duo, addCopy } from '../ui/companyResultParts.js';
import { CHART_STYLES, pairCharts } from '../ui/pairBasisCharts.js';

let packPromise = null;
/** Kept here, not in the shared pack loader, so nothing is requested while the flag is off. */
export function loadCoworkerTalkPack() {
  const load = name => fetch(new URL(`../../content/ko/_talk/${name}.json`, import.meta.url))
    .then(res => res.ok ? res.json() : null).catch(() => null);
  packPromise ||= Promise.all(['coworker-talk', 'friend-talk', 'friend-result'].map(load))
    .then(([own, friend, result]) => own && { ...chartLines(friend, result), ...own })
    .then(pack => { if (!pack) packPromise = null; return pack; });
  return packPromise;
}

// The knots lift a little (base.css tool-lift), so the targets hardly move. Once mine is pressed only theirs lift; all stand still once tied.
const STYLES = `${ART_ROCK}
@media (prefers-reduced-motion:no-preference) { [data-talk-play="coworker"] .talk__bubble > :first-child { animation:art-rock 4s ease-in-out infinite; } }
.v2-steps.v2-steps--couple:has([data-talk-play="coworker"]) { background-image:linear-gradient(180deg, var(--situation-work), transparent 200px), none; }
[data-talk-play="coworker"] output { display:block; min-height:24px; text-align:center; font-weight:600; }
.talk-thread { display:flex; flex-direction:column; gap:16px; min-width:0; }
.talk-weave { position:relative; display:grid; grid-template-columns:84px 1fr 84px; padding:14px 10px; border:1px solid var(--color-border); border-radius:20px; background:var(--color-surface); touch-action:none; }
.talk-weave svg { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
.talk-weave__col { display:flex; flex-direction:column; gap:10px; position:relative; }
.talk-weave__col[data-side="yours"] { grid-column:3; }
.talk .talk-knot { display:flex; align-items:center; justify-content:center; min-height:52px; border:2px solid var(--knot); border-radius:999px; background:var(--color-surface); padding:0 4px; font-size:16px; font-weight:500; }
.talk .talk-knot[aria-pressed="true"] { outline:0; background:var(--knot); color:var(--on-knot); }
.talk .talk-knot:focus-visible { outline:2px solid var(--color-primary); outline-offset:3px; }
.talk .talk-knot:disabled { cursor:default; }
.talk-weave__col[data-side="mine"] { --knot:var(--mascot-heart-ink); --on-knot:var(--color-surface); }
.talk-weave__col[data-side="yours"] { --knot:var(--mascot-block-ink); --on-knot:var(--color-surface); }
.talk .talk-thread__note { font-size:13px; line-height:20px; color:var(--color-text-muted); }
.talk .talk-weave__head { margin:0 0 -4px; font-size:14px; line-height:22px; font-weight:600; text-align:center; }
.talk .talk-weave--result .talk-knot[aria-pressed="false"] { opacity:.45; }
.talk-coworker__top, .talk-coworker__stack { display:flex; flex-direction:column; gap:12px; min-width:0; }
/* Ring words at the approved size; the shared chart draws them larger. */
.talk-pair__wheels svg text { font-size:16px; }
.talk-coworker__faces { display:flex; flex:none; }
.talk-res__scene .talk-coworker__daily { margin-top:6px; font-size:15px; line-height:1.6; }
.talk-coworker__faces svg { overflow:visible; }
@media (max-width:340px) { .talk-weave { grid-template-columns:72px 1fr 72px; } }
@media (max-width:300px) { .talk-weave { grid-template-columns:64px 1fr 64px; padding-inline:8px; } }
`;

const wait = ms => new Promise(done => setTimeout(done, ms));
const calm = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

function shape(tag, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  return node;
}
const curve = (x1, y1, x2, y2) => { const m = (x1 + x2) / 2; return `M ${x1} ${y1} C ${m} ${y1} ${m} ${y2} ${x2} ${y2}`; };
const line = d => [
  shape('path', { d, fill: 'none', stroke: 'var(--mascot-star)', 'stroke-width': 5, 'stroke-linecap': 'round' }),
  shape('path', { d, fill: 'none', stroke: 'var(--talk-obj-sand)', 'stroke-width': 1.6, 'stroke-dasharray': '5 6', 'stroke-linecap': 'round' }),
];
// Layout offsets, not the screen rectangle: they stay right while the knots sway.
const ends = (mine, yours) => [
  (mine.parentNode.offsetLeft || 0) + (mine.offsetLeft || 0) + (mine.offsetWidth || 0) - 1,
  (mine.parentNode.offsetTop || 0) + (mine.offsetTop || 0) + (mine.offsetHeight || 0) / 2,
  (yours.parentNode.offsetLeft || 0) + (yours.offsetLeft || 0) + 1,
  (yours.parentNode.offsetTop || 0) + (yours.offsetTop || 0) + (yours.offsetHeight || 0) / 2,
];

export function mountCoworkerTalk({ body, person = {}, when, pairId = null, paired = null, labels = null, pack, frame, onBack = null }) {
  if (!coworkerPackReady(pack)) return null;
  const self = person.birth ? stampOf(person, person.cal) : selfStamp();
  const copy = (key, vars = {}) => Object.entries(vars).reduce((value, [name, word]) => value.replaceAll(`{${name}}`, word), pack[key]);
  const knotName = knot => copy(`tool.knot.${knot}`);
  const doneLine = tie => { const [m, y] = tie.split('-'); return copy('tool.done', { m: knotName(m), y: knotName(y) }); };
  const tipLine = value => { const el = text(value, 't-body'); el.setAttribute('aria-live', 'polite'); return el; };

  // The board of both threads. press(side, knot) runs on a tap or a key.
  function weave(press) {
    const box = text('', 'talk-weave', 'div');
    const svg = shape('svg', { 'aria-hidden': 'true', focusable: 'false' });
    box.appendChild(svg);
    const knots = {};
    for (const side of ['mine', 'yours']) {
      const col = text('', 'talk-weave__col', 'div'); col.setAttribute('data-side', side);
      // Not a heading: the result's first heading is its own answer or chart title.
      col.appendChild(text(copy(`tool.${side}`), 'talk-weave__head'));
      knots[side] = KNOTS.map(knot => {
        const el = button(knotName(knot), () => press(side, knot), `${side}-${knot}`, 'talk-knot');
        el.setAttribute('aria-pressed', 'false');
        el.setAttribute('aria-label', copy(side === 'mine' ? 'tool.knotMine' : 'tool.knotYours', { v: knotName(knot) }));
        col.appendChild(el);
        return el;
      });
      box.appendChild(col);
    }
    const knot = (side, value) => knots[side][KNOTS.indexOf(value)];
    const draw = (...parts) => { svg.textContent = ''; for (const part of parts) svg.appendChild(part); };
    return { box, svg, knot, all: [...knots.mine, ...knots.yours], draw };
  }
  const note = () => text(copy('tool.note'), 't-body talk-thread__note');

  function mount(parent, onPick) {
    const stage = text('', 'talk-thread', 'div'); parent.appendChild(stage);
    const tip = tipLine(copy('tool.tip'));
    let mine = null, done = false, dragging = false;
    const board = weave((side, value) => side === 'mine' ? start(value) : end(value));
    const sway = waiting => board.all.forEach((knot, i) => {
      knot.className = waiting(i) ? 'talk-knot tool-lift' : 'talk-knot';
      // Knots next to each other, down and across, start at different moments.
      knot.setAttribute('style', `--tool-delay:-${(i * 1.3 % 3.6).toFixed(1)}s`);
    });
    sway(() => true);
    const skip = button(copy('tool.skip'), () => { if (done) return; const [m, y] = AUTO_TIE.split('-'); start(m); end(y); }, 'toolSkip');
    stage.append(tip, board.box, note(), skip);

    function start(value) {
      if (done) return;
      sway(i => i >= KNOTS.length); // my knot is chosen; theirs still wait
      mine = value; board.draw();
      for (const knot of KNOTS) board.knot('mine', knot).setAttribute('aria-pressed', String(knot === value));
      tip.textContent = copy('tool.next');
    }
    async function end(value) {
      if (done) return;
      if (mine === null) { tip.textContent = copy('tool.first'); return; }
      done = true;
      sway(() => false);
      const from = board.knot('mine', mine), to = board.knot('yours', value), tie = `${mine}-${value}`;
      to.setAttribute('aria-pressed', 'true');
      board.all.forEach(knot => { knot.disabled = true; });
      skip.remove();
      const [solid, dashed] = line(curve(...ends(from, to)));
      board.draw(solid, dashed);
      if (!calm()) {
        const length = solid.getTotalLength?.();
        if (length) solid.animate?.([{ strokeDasharray: length, strokeDashoffset: length }, { strokeDasharray: length, strokeDashoffset: 0 }], { duration: 560, easing: 'ease-out' });
        dashed.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 500, fill: 'backwards' });
        await wait(600);
        await light(board.svg, solid);
      }
      tip.textContent = doneLine(tie);
      onPick(tie);
    }
    // A light runs along the tied thread once. Leaving the screen stops it.
    function light(svg, path) {
      const length = path.getTotalLength?.();
      if (!length || !globalThis.requestAnimationFrame) return Promise.resolve();
      const dot = shape('circle', { r: 8, fill: 'var(--talk-obj-pencil)', stroke: 'var(--color-surface)', 'stroke-width': 3 });
      svg.appendChild(dot);
      const from = performance.now();
      return new Promise(finish => (function step(now) {
        const k = Math.min(1, Math.max(0, (now - from) / 800)), at = path.getPointAtLength(length * k);
        dot.setAttribute('cx', at.x); dot.setAttribute('cy', at.y);
        if (k < 1 && stage.isConnected !== false) requestAnimationFrame(step); else { dot.remove(); finish(); }
      })(from));
    }
    // Dragging from my knot to theirs.
    board.box.addEventListener('pointerdown', event => {
      const knot = KNOTS.find(value => board.knot('mine', value) === event.target);
      if (!knot || done) return;
      event.target.releasePointerCapture?.(event.pointerId);
      dragging = true; start(knot);
    });
    board.box.addEventListener('pointermove', event => {
      if (!dragging || done) return;
      const box = board.box.getBoundingClientRect(), from = board.knot('mine', mine).getBoundingClientRect();
      if (event.clientX - from.right <= 8) return;
      board.draw(...line(curve(from.right - box.left - 2, from.top + from.height / 2 - box.top - 1, Math.min(box.width, event.clientX - box.left), event.clientY - box.top)));
    });
    const drop = event => {
      if (!dragging) return;
      dragging = false;
      const under = event.type === 'pointerup' ? document.elementFromPoint?.(event.clientX, event.clientY) : null;
      const value = KNOTS.find(knot => board.knot('yours', knot) === under);
      if (value) end(value); else if (!done) board.draw();
    };
    for (const type of ['pointerup', 'pointerleave', 'pointercancel']) board.box.addEventListener(type, drop);
  }

  // The board with its tied thread, no input.
  function tied(tie, knotClass) {
    const [mine, yours] = tie.split('-');
    const board = weave(() => {});
    board.all.forEach(knot => { knot.disabled = true; knot.className = knotClass; });
    const from = board.knot('mine', mine), to = board.knot('yours', yours);
    from.setAttribute('aria-pressed', 'true'); to.setAttribute('aria-pressed', 'true');
    // The knots have a place only once the board is on the page; a width change moves them.
    const paint = () => board.draw(...line(curve(...ends(from, to))));
    paint();
    globalThis.requestAnimationFrame?.(paint);
    if (globalThis.ResizeObserver) new ResizeObserver(paint).observe(board.box);
    return board.box;
  }

  // The tied thread as it stays in the chat.
  function picked(tie) {
    const stage = text('', 'talk-thread', 'div');
    stage.append(tipLine(doneLine(tie)), tied(tie, 'talk-knot'), note());
    return stage;
  }

  const say = (key, vars) => (typeof pack[key] === 'string' ? copy(key, vars) : null);

  // How the other person is named in a sentence; without a saved name the placeholder wording stands.
  function whoWords() {
    const named = !!labels.them && labels.them !== t('v2steps.namePlaceholder');
    return { named, ...Object.fromEntries(['topic', 'subject', 'to', 'of']
      .map(part => [part, named ? copy(`who.${part}`, { them: labels.them }) : copy(`who.${part}.none`)])) };
  }
  const joined = words => [...words.slice(0, -1).map(word => resolveParticles(word + say('join.and'))), words.at(-1)].join(' ');
  const elements = list => joined(list.map(el => say(`element.${el}`)));
  const animal = branch => copy('animal', { v: t(`zodiac.${branch}`) });

  // The caption under the day's chart. The first elements wording is the wheels' own line.
  function caption(facts, who) {
    const { basis, variant, alt } = facts;
    if (basis === 'elements') {
      return alt === 1 && facts.lows
        ? say('cap.elements.1', { ...who, mineLow: resolveParticles(elements(facts.lows[0]) + say('join.subject')),
          theirLow: resolveParticles(elements(facts.lows[1]) + say('join.subject')) })
        : null;
    }
    if (!variant) return null;
    const vars = { ...who };
    if (facts.numbers) [vars.n, vars.m] = facts.numbers.map(String);
    if (facts.stars) [vars.mine, vars.theirs] = facts.stars.map(el => say(`star.${el}`));
    if (facts.branches) [vars.mine, vars.theirs] = facts.branches.map(animal);
    return say(`cap.${basis}.${variant}.${alt}`, vars) ?? say(`cap.${basis}.${variant}.0`, vars);
  }

  // The line under the needed energy: a different one each day of the round.
  function gapLine({ turn, support }, who) {
    const { aToB, bToA } = paired.relation?.natal || {};
    if (!aToB || !bToA) return null;
    const c = String(aToB.count), d = String(bToA.count);
    const held = (side, from) => {
      const list = heldElements(from);
      if (!list.length) return say(`gap.${side}.none`, who);
      const word = elements(list);
      return say(`gap.${side}`, { ...who, els: copy(hasJongseong(word.at(-1)) ? 'is.closed' : 'is.open', { v: word }) });
    };
    return [
      () => say(`gap.half.${support}`, who),
      () => say('gap.filled', { ...who, c, d }),
      () => say(`gap.more.${aToB.count > bToA.count ? 'them' : aToB.count < bToA.count ? 'me' : 'same'}`, who),
      () => held('theirs', aToB),
      () => held('mine', bToA),
      () => say('gap.empty', { ...who, c: String(aToB.total - aToB.count), d: String(bToA.total - bToA.count) }),
      () => say('gap.sum', { c: String(aToB.count + bToA.count) }),
    ][turn]();
  }

  function result(answers, tie) {
    const [mine, yours] = tie.split('-');
    // Every sentence follows the case written on approved page 2, items 21-26.
    const facts = pairFacts(paired, when), { basis, cls, turn, alt, step } = facts;
    const who = whoWords();
    const rel = RELS.includes(answers.rel) ? answers.rel : null;
    const words = (key, vars) => {
      if (key === 'result.why') return say(`why.${basis}.${alt}`) ?? say(`why.${basis}.0`);
      if (key === 'wheels.line') {
        if (basis !== 'elements' || alt === 1) return null;
        return who.named ? say(key, vars) : say('cap.wheels.none', { ...vars, ...who });
      }
      return say(key, vars);
    };

    // The thread, the two of them, and the answer. The threads do not move here.
    const art = text('', 'talk-coworker__top', 'div');
    const board = keptThreads(tie);
    const scene = text('', 'talk-res__scene', 'div'); scene.setAttribute('data-talk-block', 'answer');
    const faces = text('', 'talk-coworker__faces', 'span');
    // They smile when both hold half or more, unless the day's answer says to take care.
    const face = facts.smile ? 'good' : undefined;
    faces.append(...[0, 1].map(() => Mascot({ kind: 'block', size: 58, face }))); scene.appendChild(faces);
    const big = cls && (say(`big.${basis}.${cls}.${alt}`, who) ?? say(`big.${basis}.${cls}.0`, who));
    const daily = step && say(`daily.${step}.${turn}`);
    const answer = text('', '', 'div'); answer.append(text(say('result.head'), '', 'small'));
    if (big) answer.appendChild(text(big, '', 'h3'));
    if (daily) answer.appendChild(text(daily, 'talk-coworker__daily'));
    scene.appendChild(answer);
    art.append(board, scene);

    const stack = text('', 'talk-coworker__stack', 'div');
    const charts = pairCharts({ say: words, paired, labels, basis: basis === 'zodiac' ? 'star' : basis, when });
    for (const section of charts) {
      const under = section.getAttribute('data-chart') === 'need' ? gapLine(facts, who) : caption(facts, who);
      if (under) section.appendChild(text(under));
    }
    stack.append(...charts);
    const boxes = duo([[say('result.duo.mine.title'), say(`tell.${mine}.${turn}`)],
      [say('result.duo.ask.title'), say(`ask.${yours}.${turn}`)]]);
    const together = boxes && resultSection(say('result.duo.title'), [boxes]);
    if (together) stack.appendChild(together);

    const job = rel ? say(`job.${rel}.${yours}.${turn}`) : null;
    const theirs = rel && say(`theirs.rel.${rel}`, { line: say(`theirs.${yours}.${turn}`) });
    const read = [say(`read.${mine}.${turn}`), theirs].filter(Boolean).join(' ');
    const tip = [say(`do.all.${turn}`), rel && say(`do.${rel}.${turn}`)].filter(Boolean).join(' ');
    const card = workResultCard({ say: words, day: null, whyFirst: true, art, topic: stack,
      todo: { title: rel && say(`result.todo.title.${rel}`), tag: say('result.todo.tag'), job },
      fold: { title: say('result.fold.read.title'), lines: [read] } });
    // The second drawn title of the fold goes under the first.
    const fold = [...card.children].find(node => node.className.includes('talk-res__fold'));
    const more = resultSection(say('result.fold.do.title'), [text(tip)]);
    if (fold && more) fold.children[1].appendChild(more);
    addCopy(card, say('result.todo.button'), job);
    return { controls: true, node: card };
  }

  /** The day's tied threads as the result draws them; "read again" shows the same. */
  function keptThreads(tie) {
    const board = tied(tie, 'talk-knot'); board.className += ' talk-weave--result';
    return board;
  }

  const level = value => copy(`diff.${value}`);
  const play = {
    id: 'coworker', title: copy('title'), tag: copy('tag'), asked: copy('asked'), skipReply: '', worry: 'diff',
    headless: pairId !== null,
    steps: [
      { id: 'rel', kind: 'row', question: copy('question.rel'),
        options: RELS.map(value => ({ value, label: copy(`rel.${value}.label`) })),
        say: value => copy(`rel.${value}.say`), reply: value => copy(`rel.${value}.reply`) },
      { id: 'diff', kind: 'slider', question: copy('question.diff'), again: copy('again.diff'), ...DIFF,
        ends: [0, 1, 2].map(i => copy(`diff.end.${i}`)), valueText: level, ok: copy('diff.ok'),
        say: level, reply: value => copy(`diff.reply.${diffBand(value)}`) },
    ],
    tool: { values: TIES, question: copy('tool.question'), auto: () => AUTO_TIE, mount, picked, art: keptThreads },
    result: paired && labels ? result : undefined,
  };
  const root = mountTalk({ body, play, frame, when, self, face: pairId === null ? 'work' : 'couple', pairId, onBack });
  if (root) { const style = document.createElement('style'); style.textContent = STYLES + PAIR_STYLES + CHART_STYLES; root.appendChild(style); }
  return root;
}
