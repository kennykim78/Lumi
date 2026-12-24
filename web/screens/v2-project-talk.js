// Group project chat: two questions, then one of four ladder starts is walked down to a job (stage 6 mock
// 2026-12-23 22:03, ladderTool). The result (mock 2026-12-24 00:40 result-school) is offered when the
// school words and the chart pack are both given; otherwise the chat ends at the walked ladder.
// mountProjectTalk({ body, person, when, daily, pack, frame, shared, chartPack, onBack }) -> root | null
//   pack = content/ko/_talk/project-talk.json · frame = content/ko/_talk/frame-talk.json
//   shared, chartPack: see web/schoolResult.js
// Result sentences in pack that are not approved yet, each left out while missing: result.answer.<hard>,
// result.pageTitle, result.page.<stage>.<box>, result.unchanged, result.todoTitle, result.todoTag,
// result.todo.<stage>.<box>, result.copy, result.methodTitle, result.method, result.worryTitle, result.worry.<hard>.
import { mountTalk } from '../talkFrame.js';
import { dayGreeting, lowDay } from '../dayGreeting.js';
import { dayIndex } from '../../engine/element.js';
import { readAction } from '../actionStore.js';
import { copyToClipboard } from '../ui/ActionMentCard.js';
import { selfStamp, stampOf } from '../selfStamp.js';
import { text, button, ART_ROCK, ART_LIFT } from '../ui/talkQuestions.js';
import { STAGES, HARDS, LANES, AUTO_LANE, RUNGS, trace, boxKeys, projectPackReady } from '../projectTalk.js';
import { schoolResult, schoolStyles, schoolWordsReady } from '../schoolResult.js';

// The yellow of the reached box and the sand of the cover are objects: light in the dark theme too.
const STYLES = `${ART_ROCK}${ART_LIFT}
[data-talk-play="project"] .talk__bubble > :first-child { animation:art-rock 4s ease-in-out infinite; }
/* The served font's space is wider than the chat mock's. em must resolve on each element, hence *. The result mock has the served space. */
[data-talk-play="project"], [data-talk-play="project"] * { word-spacing:-.054em; }
[data-talk-play="project"] :is(.talk__act:has(> .talk__block), .talk__past), [data-talk-play="project"] :is(.talk__act:has(> .talk__block), .talk__past) * { word-spacing:0; }
.talk-lad__stage { display:flex; flex-direction:column; gap:16px; min-width:0; }
.talk-lad { width:100%; }
.talk .talk__block .talk-lad__copy { width:100%; min-height:48px; padding:10px 16px; border:1px solid var(--color-border); border-radius:28px; background:var(--color-surface); font-weight:500; }
.talk-lad__top, .talk-lad__bot { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:6px; }
.talk .talk-lad__top :is(button, span) { display:grid; place-items:center; min-height:48px; padding:0; border:1px solid var(--color-border-strong); border-radius:14px; background:var(--color-surface); font-weight:600; }
.talk .talk-lad__top span { min-height:44px; }
.talk .talk-lad__top button:disabled { cursor:default; }
.talk .talk-lad__top :is(button[aria-pressed="true"], span[data-on]) { border-color:var(--color-primary); background:var(--color-primary); color:var(--color-on-primary); }
.talk .talk-lad__top button[aria-pressed="true"]:not(:focus-visible) { outline:0; }
.talk-lad__mid { position:relative; height:172px; }
.talk .talk__top .talk-lad__mid { height:84px; }
.talk-lad__mid svg { display:block; width:100%; height:100%; }
.talk .talk-lad__hide { position:absolute; inset:18px 0; display:grid; place-items:center; padding:8px; border:1px solid var(--talk-obj-line); border-radius:14px; background:var(--talk-obj-sand); color:var(--talk-obj-ink); text-align:center; font-size:14px; line-height:22px; transition:opacity 260ms; }
.talk-lad__bot > span { display:grid; place-items:center; min-width:0; min-height:56px; padding:4px 2px; border:1px solid var(--color-border); border-radius:12px; background:var(--color-surface); text-align:center; font-size:14px; line-height:19px; transition:background 200ms; }
.talk-lad__bot > span[data-hit] { border-color:var(--talk-obj-wood-deep); background:var(--talk-obj-pencil); color:var(--talk-obj-ink); font-weight:600; }
@media (max-width:300px) {
  .talk-lad__top, .talk-lad__bot { gap:4px; }
  .talk-lad__bot > span { font-size:12px; line-height:17px; }
}
`;

const wait = ms => new Promise(done => setTimeout(done, ms));
const WALK_MS = 2200;
const x = line => (12.5 + line * 25) * 4;
const y = height => height * 172;

function shape(tag, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  return node;
}
const stroke = (d, color, width, extra = {}) => shape('path', { 'vector-effect': 'non-scaling-stroke', d, fill: 'none',
  stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', ...extra });
const way = points => `M${points.map(point => point.join(' ')).join('L')}`;
const walked = d => stroke(d, 'var(--color-primary)', 7, { 'stroke-linejoin': 'round', 'data-walked': '' });

/** The first `share` of the way, measured on screen: the drawing is stretched sideways by `wide`. */
function partWay(points, wide, share) {
  const lengths = points.slice(1).map((p, i) => Math.hypot((p[0] - points[i][0]) * wide, p[1] - points[i][1]));
  let left = lengths.reduce((sum, length) => sum + length, 0) * share;
  const done = [points[0]];
  for (let i = 0; i < lengths.length && left > 0; i++) {
    const part = Math.min(1, left / lengths[i]), from = points[i], to = points[i + 1];
    done.push([from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part]);
    left -= lengths[i];
  }
  return way(done);
}

export function mountProjectTalk({ body, person = {}, when, daily, pack, frame, shared, chartPack, onBack = null }) {
  if (!projectPackReady(pack)) return null;
  const self = person.birth ? stampOf(person, person.cal) : selfStamp();
  const copy = (key, vars = {}) => Object.entries(vars).reduce((line, [name, value]) => line.replaceAll(`{${name}}`, value), pack[key]);
  // The frame saves each answer before it paints the tool.
  const jobs = () => boxKeys(readAction('work', when, null, self).progress?.talk?.project?.answers?.stage).map(key => copy(key));
  const tipLine = value => { const line = text(value, 't-body'); line.setAttribute('aria-live', 'polite'); return line; };

  /** The ladder of the mock. n = the walked start, or null while the rungs are still covered.
   *  still = a result picture ('top' or 'page'): the starts are marks, not buttons; 'top' has no way. */
  function ladder(n, onStart, still = '') {
    const box = text('', 'talk-lad', 'div');
    const top = text('', 'talk-lad__top', 'div');
    const starts = LANES.map(i => {
      if (still) {
        const mark = text(String(i + 1), '', 'span');
        if (i === n) mark.setAttribute('data-on', '');
        top.appendChild(mark);
        return mark;
      }
      const start = button(String(i + 1), () => onStart?.(i), `lane-${i}`, '');
      start.setAttribute('aria-label', copy('tool.startAria', { n: i + 1 }));
      start.setAttribute('aria-pressed', String(i === n));
      start.disabled = !onStart; top.appendChild(start);
      return start;
    });
    const svg = shape('svg', { viewBox: '0 0 400 172', preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' });
    const wood = 'var(--talk-obj-wood-deep)';
    for (const i of LANES) svg.appendChild(stroke(`M${x(i)} 0V172`, wood, 4));
    for (const [left, height] of RUNGS) svg.appendChild(stroke(`M${x(left)} ${y(height)}H${x(left + 1)}`, wood, 4));
    const points = from => trace(from).pts.map(([line, height]) => [x(line), y(height)]);
    if (n !== null && still !== 'top') svg.appendChild(walked(way(points(n))));
    const mid = text('', 'talk-lad__mid', 'div'); mid.appendChild(svg);
    let cover = null;
    if (n === null) { cover = text(copy('tool.cover'), 'talk-lad__hide art-lift', 'div'); mid.appendChild(cover); }
    const bottom = text('', 'talk-lad__bot', 'div');
    const slots = jobs().map(job => { const slot = text(job, '', 'span'); bottom.appendChild(slot); return slot; });
    box.append(top, mid, bottom);
    const reach = end => {
      slots[end].setAttribute('data-hit', '');
      const rocking = text(slots[end].textContent, 'art-rock', 'span');
      slots[end].textContent = ''; slots[end].appendChild(rocking);
    };
    return { box, starts, svg, mid, cover, points, reach };
  }

  function mount(parent, onPick) {
    const stage = text('', 'talk-lad__stage', 'div'); parent.appendChild(stage);
    const tip = tipLine(copy('tool.tip'));
    let picked = false;
    const lad = ladder(null, n => go(n, false));
    const skip = button(copy('tool.skip'), () => go(AUTO_LANE, true), 'toolSkip');
    stage.append(tip, lad.box, skip);

    async function go(n, quick) {
      if (picked) return;
      picked = true; skip.remove();
      lad.starts.forEach((start, i) => { start.disabled = true; start.setAttribute('aria-pressed', String(i === n)); });
      lad.cover.classList?.remove?.('art-lift'); lad.cover.setAttribute('style', 'opacity:0');
      const { end } = trace(n), points = lad.points(n), path = walked(way(points));
      if (!quick) {
        tip.textContent = copy('tool.walking', { n: n + 1 });
        await wait(300);
        path.setAttribute('d', way([points[0]])); lad.svg.appendChild(path);
        await walk(path, points);
      } else lad.svg.appendChild(path);
      lad.reach(end); tip.textContent = copy('tool.done', { job: jobs()[end] });
      onPick(n);
    }
    // Leaving the screen stops the loop; the frame ignores a pick that arrives after that.
    function walk(path, points) {
      if (!globalThis.requestAnimationFrame) return wait(WALK_MS);
      const wide = (lad.mid.clientWidth || 400) / 400, start = performance.now();
      return new Promise(done => (function step(now) {
        const k = Math.min(1, Math.max(0, (now - start) / WALK_MS));
        path.setAttribute('d', partWay(points, wide, k));
        if (k < 1 && stage.isConnected !== false) requestAnimationFrame(step); else done();
      })(start));
    }
  }

  function picked(n) {
    const stage = text('', 'talk-lad__stage', 'div');
    const lad = ladder(n, null), { end } = trace(n);
    lad.reach(end);
    stage.append(tipLine(copy('tool.done', { job: jobs()[end] })), lad.box);
    return stage;
  }

  /** The result's top picture: the low ladder with the chosen number only, no way and no jobs. */
  function chosen(n) {
    const { box, mid } = ladder(n, null, 'top');
    const art = text('', 'talk-lad', 'div');
    art.setAttribute('role', 'img'); art.setAttribute('aria-label', copy('result.art', { n: n + 1 }));
    art.append(box.children[0], mid);
    return art;
  }

  // Result sentences not approved yet are absent from the pack: read them only when present.
  const unapproved = key => Object.hasOwn(pack, key) ? pack[key] : undefined;

  // The words inside the brackets are what gets sent.
  const copyButton = line => button(copy('result.copy'), async () => {
    await copyToClipboard(line.replace(/^「|」$/g, '')); // a failed copy is silent: the sentence stays on screen
  }, 'copyJob', 'talk-lad__copy');

  /** This game's own parts of the shared school result. */
  function own({ stage, hard }, n) {
    const lad = ladder(n, null, 'page'), { end } = trace(n);
    lad.box.children[2].children[end].setAttribute('data-hit', '');
    const at = STAGES.includes(stage) ? stage : 'mid'; // the stage whose boxes are drawn
    // 「바로 볼게요.」 after 「시작하기 전」 or 「마감 직전」 has its own drawn sentence (stage 6 page).
    const early = hard ? undefined : unapproved(`result.answer.stage.${stage}`);
    const line = [copy('tool.done', { job: jobs()[end] }), unapproved(`result.page.${at}.${end}`)].filter(Boolean).join(' ');
    const job = unapproved(`result.todo.${at}.${end}`);
    // 「바로 볼게요.」 before the second question: a recommendation, not drawn on a result page. It
    // reads the sharing sentences. The "you said" card below stays tied to a real answer.
    const answered = hard ?? 'share';
    return {
      // Seven sentences by date, the same turn as the low ones: none repeats within seven days.
      answer: early ?? unapproved(`result.answer.${answered}.good.${dayIndex(when) % 7}`) ?? unapproved(`result.answer.${answered}`), upbeat: true,
      lowAnswer: unapproved(`result.answer.${answered}.low.${dayIndex(when) % 7}`), lowOpening: !!person.birth && lowDay(daily),
      page: { title: unapproved('result.pageTitle')?.replace('{n}', n + 1), parts: [lad.box, text(line, 't-body')] },
      unchanged: unapproved('result.unchanged'),
      todo: { title: unapproved('result.todoTitle'), tag: unapproved('result.todoTag'), job, extra: job && unapproved('result.copy') && copyButton(job) },
      method: { title: unapproved('result.methodTitle'), lines: [unapproved('result.method')] },
      worry: { title: unapproved('result.worryTitle'), line: unapproved(`result.worry.${hard}`) },
    };
  }

  const fill = word => copy('hard.fill', { word });
  const play = {
    id: 'project', title: copy('title'), tag: copy('tag'), asked: copy('asked'), opening: dayGreeting(pack, when, person.birth && daily),
    skipReply: '', worry: 'hard',
    steps: [
      { id: 'stage', kind: 'row', question: copy('question.stage'),
        options: STAGES.map(value => ({ value, label: copy(`stage.${value}.label`) })),
        say: value => copy(`stage.${value}.say`), reply: value => copy(`stage.${value}.reply`) },
      { id: 'hard', kind: 'fill', question: copy('question.hard'), again: copy('again.hard'),
        options: HARDS.map(value => ({ value, label: copy(`hard.${value}.label`) })),
        fill, ok: copy('hard.ok'), say: value => fill(copy(`hard.${value}.label`)), reply: value => copy(`hard.${value}.reply`) },
    ],
    tool: { values: LANES, question: copy('tool.question'), auto: () => AUTO_LANE, mount, picked },
  };
  const hasResult = schoolWordsReady(shared) && !!chartPack;
  if (hasResult) {
    play.tool.art = chosen;
    play.result = (answers, n) => schoolResult({ person, when, words: shared, chartPack, own: own(answers, n) });
  }
  const root = mountTalk({ body, play, frame, when, self, onBack });
  if (root) {
    const style = document.createElement('style');
    style.textContent = hasResult ? STYLES + schoolStyles(play.id) : STYLES;
    root.appendChild(style);
  }
  return root;
}
