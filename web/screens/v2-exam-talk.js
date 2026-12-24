// Exam chat with the pencil roll, on the shared frame (web/talkFrame.js).
import { mountTalk } from '../talkFrame.js';
import { KINDS, DAYS, FACES, PICKS, faceOf, howKey, examPackReady, examKey, examSet, examModel, examFace, sizeWord, FACE_TAGS } from '../examTalk.js';
import { todoSide } from '../todayTalk.js';
import { text, button, scoreBars, TALK_WOOD, pencilDrawing, ART_ROCK, ART_LIFT } from '../ui/talkQuestions.js';
import { selfStamp, stampOf } from '../selfStamp.js';
import { readAction } from '../actionStore.js';
import { schoolResult, schoolStyles, schoolWordsReady } from '../schoolResult.js';
import { prepSteps } from '../ui/charts.js';

const CALENDAR = 'M5 9h22v18H5ZM5 13h22M11 4v5M21 4v5';
const DAY_ICONS = {
  today: `${CALENDAR}M13 20a3 3 0 1 0 6 0a3 3 0 1 0-6 0`,
  tomorrow: `${CALENDAR}M13 20h6M17 17l3 3-3 3`,
  week: `${CALENDAR}M10 20h12`,
  later: `${CALENDAR}M10 18h12M10 22h12`,
};
const RADIUS = 36; // half the width of the pencil seen from above

const PICKS_KEY = 'lumi:examPicks'; // { date: pick }, removed with the other lumi:* keys by "delete my data"
/** The picks of the six days before `when`, by date. */
function recentPicks(when) {
  let saved = {};
  try { saved = JSON.parse(globalThis.localStorage.getItem(PICKS_KEY)) || {}; } catch { /* missing or broken: no history */ }
  const today = Date.parse(`${when}T00:00:00Z`);
  return Object.fromEntries(Object.entries(saved).filter(([date, pick]) => {
    const back = (today - Date.parse(`${date}T00:00:00Z`)) / 86400000;
    return back >= 1 && back <= 6 && Number.isInteger(pick);
  }));
}

// Motion of the approved mock, as [ms, degrees past the resting turn, share of the resting distance]:
// its 120 degree roll goes to 190 (the edge of the desk), back to 112, then settles at 120.
const ROLL = [[1150, 70, 190 / 120], [620, -8, 112 / 120], [220, 0, 1]];
// [phi, shift] of the pencil after ms of rolling, or null once it has stopped.
function rollPose(ms, { target, travel, direction, edge }) {
  let from = [0, 0];
  for (const [length, past, share] of ROLL) {
    const to = [target + past * direction, Math.max(-edge, Math.min(edge, travel * share))];
    if (ms < length) {
      const eased = 1 - (1 - Math.max(0, ms) / length) ** 2.2;
      return from.map((value, i) => value + (to[i] - value) * eased);
    }
    ms -= length; from = to;
  }
  return null;
}

// Vertical sizes are in em (16px = 1em) so the pencil grows with large text and the label stays on its body.
// The pencil and the desk are mixed from existing tokens; no new colours.
const STYLES = `${ART_ROCK}${ART_LIFT}
.talk-pencil { ${TALK_WOOD} --talk-body:var(--talk-obj-pencil); --talk-body-light:var(--talk-obj-pencil-light); --talk-body-dark:var(--talk-obj-pencil-dark); --talk-eraser:var(--mascot-moon-cheek); --talk-metal:var(--talk-obj-metal); --talk-lead:var(--talk-obj-lead); --talk-tip:var(--talk-obj-tip); --talk-shadow:color-mix(in srgb, var(--talk-ink) 18%, transparent); }
.talk-pencil__stage { display:flex; flex-direction:column; gap:14px; }
.talk-pencil__desk { position:relative; width:100%; height:16.375em; font-size:16px; overflow:hidden; touch-action:pan-y; border:1px solid var(--talk-line); border-radius:20px; background:repeating-linear-gradient(0deg, var(--talk-obj-desk) 0 40px, var(--talk-obj-desk-line) 40px 41px); }
.talk-pencil__stage[data-wait] .talk-pencil__roller { animation:art-lift 3.6s ease-in-out infinite; }
.talk-pencil__roller { position:absolute; top:1.125em; left:50%; width:0; height:14.125em; }
.talk-pencil__shadow { position:absolute; top:.5em; left:${3 - RADIUS}px; width:${2 * RADIUS + 5}px; height:13.125em; border-radius:12px; background:var(--talk-shadow); filter:blur(5px); }
.talk-pencil__facet { position:absolute; top:0; height:14.125em; overflow:hidden; }
.talk-pencil__facet i { position:absolute; left:0; right:0; }
.talk-pencil__facet i:nth-child(1) { top:0; height:1.25em; background:var(--talk-eraser); }
.talk-pencil__facet i:nth-child(2) { top:1.25em; height:.875em; background:var(--talk-metal); }
.talk-pencil__facet i:nth-child(3) { top:2.125em; height:9.25em; background:var(--talk-body); border-right:1px solid color-mix(in srgb, var(--talk-ink) 28%, transparent); }
.talk-pencil__facet i:nth-child(4) { top:11.375em; height:2.75em; background:linear-gradient(180deg, var(--talk-tip) 0 62%, var(--talk-lead) 62%); }
.talk-pencil__facet b { position:absolute; inset:0; background:var(--talk-obj-shade); }
.talk-pencil__facet span { color:var(--talk-ink); letter-spacing:.02em; position:absolute; top:2.125em; height:9.25em; left:50%; display:flex; align-items:center; justify-content:center; writing-mode:vertical-rl; white-space:nowrap; font-size:16px; font-weight:600; transform-origin:0 50%; }
.talk-pencil__dirs { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,5.5em),1fr)); gap:8px; }
.talk .talk-pencil__dirs .btn { padding-left:6px; padding-right:6px; }
.talk-pencil__flat { position:relative; width:100%; min-width:0; }
.talk-pencil__flat svg { display:block; width:100%; height:auto; }
.talk-pencil__flat span { position:absolute; top:0; bottom:0; left:9.4%; right:12.5%; display:grid; place-items:center; text-align:center; font-weight:600; line-height:1.2; color:var(--talk-ink); }
@media (max-width:300px) { .talk-pencil__flat span { font-size:14px; } }
`;

// grid-column: the designed answer block is a two-column grid.
const HELP_STYLES = `
.talk .talk__block > .talk-exam-help { grid-column:1 / -1; margin-top:10px; padding:12px 14px; border:1px solid var(--color-border-strong); border-radius:16px; background:var(--color-surface); font-size:15px; color:var(--color-text); }
`;


function styled(node) {
  const style = document.createElement('style'); style.textContent = STYLES; node.appendChild(style);
  return node;
}

/**
 * pack = content/ko/_talk/exam-talk.json · frame = content/ko/_talk/frame-talk.json
 * daily = generateDaily(person, when, fortunePack), the same numbers as the today screen.
 * shared, chartPack: see web/schoolResult.js. With both, the result is the approved exam page (mock
 * 2026-12-24 00:40 result-school); without them it stays the earlier list of blocks.
 * Returns null when no play is offered (vi, or an incomplete pack).
 */
export function mountExamTalk({ body, person, when, daily, pack, frame, shared, chartPack, onBack }) {
  if (!examPackReady(pack)) return null;
  const copy = (key, values = {}) => {
    if (typeof pack[key] !== 'string') throw new Error(`examTalk: missing sentence ${key}`);
    return pack[key].replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(values, name) ? String(values[name]) : match);
  };
  const set = `set.${examSet(when)}`;
  const self = person.birth ? stampOf(person, person.cal) : selfStamp();
  // The six faces follow the subject answer. The frame saves it before it paints the pencil.
  const subject = () => {
    const kind = readAction('work', when, null, self).progress?.talk?.exam?.answers?.kind;
    return KINDS.includes(kind) ? kind : KINDS[0];
  };
  const faceName = n => copy(`face.${subject()}.${faceOf(n)}.name`);
  // The pick of this roll. It is kept apart from the talk record, which is swept the next day, so that a
  // face does not come back within a week.
  const faceFor = direction => {
    const recent = recentPicks(when);
    const face = examFace(person.birth, when, direction, Object.values(recent));
    try { globalThis.localStorage.setItem(PICKS_KEY, JSON.stringify({ ...recent, [when]: face })); } catch { /* blocked storage: no history */ }
    return face;
  };

  function art(n) {
    const flat = styled(text('', 'talk-pencil talk-pencil__flat art-rock', 'div'));
    flat.setAttribute('role', 'img'); flat.setAttribute('aria-label', copy('faceLead', { face: faceName(n) }));
    flat.append(pencilDrawing(), text(faceName(n), '', 'span'));
    return flat;
  }

  // The desk with the six-sided pencil. draw(phi, shift) turns it; phi = -face * 60 puts the face on top.
  function pencilDesk() {
    const desk = text('', 'talk-pencil__desk', 'div'); desk.setAttribute('aria-hidden', 'true');
    const roller = desk.appendChild(text('', 'talk-pencil__roller', 'div'));
    roller.appendChild(text('', 'talk-pencil__shadow', 'div'));
    const facets = FACES.map(n => {
      const facet = roller.appendChild(text('', 'talk-pencil__facet', 'div'));
      for (let part = 0; part < 4; part += 1) facet.appendChild(document.createElement('i'));
      const label = facet.appendChild(text(faceName(n), '', 'span'));
      return { facet, label, shade: facet.appendChild(document.createElement('b')) };
    });
    // phi in degrees: face n is on top when n * 60 + phi is a full turn.
    const draw = (phi, shift = 0) => {
      roller.style.transform = `translateX(${shift}px)`;
      facets.forEach(({ facet, label, shade }, i) => {
        const angle = (i * 60 + phi) * Math.PI / 180, edge = Math.PI / 6;
        const left = RADIUS * Math.sin(angle - edge), width = RADIUS * Math.sin(angle + edge) - left;
        facet.style.display = width > 0.3 && Math.cos(angle) > -0.001 ? '' : 'none';
        facet.style.left = `${left}px`; facet.style.width = `${Math.max(0, width) + 0.4}px`;
        label.style.transform = `scaleX(${Math.max(0, width / RADIUS)}) translateX(-50%)`;
        // Light comes from the left, as in the mock: faces turned to the right are darker.
        shade.style.opacity = String((1 - Math.max(0, Math.cos(angle + 25 * Math.PI / 180))) * 0.42);
      });
    };
    draw(0);
    return { desk, draw, roller };
  }

  // side: where the roll left the pencil (-1 left, 1 right); it stays there.
  function picked(face, side = 0) {
    const stage = styled(text('', 'talk-pencil talk-pencil__stage', 'div'));
    const { desk, draw, roller } = pencilDesk();
    draw((360 - faceOf(face) * 60) % 360);
    if (side) roller.style.left = `calc(50% ${side < 0 ? '-' : '+'} min(${2 * RADIUS}px, 50% - ${RADIUS + 8}px))`;
    stage.append(desk, text(copy('tool.stopped', { face: faceName(face) })));
    return stage;
  }

  function mountPencil(parent, onPick) {
    const stage = styled(text('', 'talk-pencil talk-pencil__stage', 'div'));
    const { desk, draw } = pencilDesk();
    stage.setAttribute('data-wait', '');   // the pencil and its shadow lift until it is rolled
    const tip = text(copy('tool.hint')); tip.setAttribute('aria-live', 'polite');
    const dirs = text('', 'talk-pencil__dirs', 'div');
    dirs.append(button(copy('tool.left'), () => roll(-1), 'left', 'btn btn--primary'),
      button(copy('tool.right'), () => roll(1), 'right', 'btn btn--primary'));
    const skip = button(copy('tool.skip'), () => onPick(faceFor(-1), -1), 'toolSkip');   // the mock skips by rolling left
    // Order of the approved mock: pencil, hint, the two buttons, skip.
    stage.append(desk, tip, dirs, skip);
    parent.appendChild(stage);

    let busy = false, startX = null;
    function roll(direction) {
      if (busy) return;
      busy = true;
      // The pressed button goes away: keep keyboard focus on the status line while the pencil rolls.
      if (stage.contains?.(document.activeElement)) { tip.setAttribute('tabindex', '-1'); tip.focus({ preventScroll: true }); }
      dirs.remove(); skip.remove();
      stage.removeAttribute?.('data-wait');
      const face = faceFor(direction);
      const target = (360 - faceOf(face) * 60) % 360 + 360 * direction;
      const travel = direction * Math.max(0, Math.min(2 * RADIUS, (desk.clientWidth || 0) / 2 - RADIUS - 8));
      const stop = () => { draw(target, travel); tip.textContent = copy('tool.stopped', { face: faceName(face) }); };
      if (typeof globalThis.requestAnimationFrame !== 'function') { stop(); onPick(face, direction); return; }
      tip.textContent = copy(direction < 0 ? 'tool.rollingLeft' : 'tool.rollingRight');
      let start = null;
      const step = now => {
        start ??= now;
        const pose = rollPose(now - start, { target, travel, direction, edge: Math.max(0, (desk.clientWidth || 0) / 2 - RADIUS) });
        if (pose) { draw(...pose); globalThis.requestAnimationFrame(step); return; }
        stop(); onPick(face, direction);   // as the mock: the button comes as soon as the pencil stops
      };
      globalThis.requestAnimationFrame(step);
    }
    desk.addEventListener('pointerdown', event => { startX = event.clientX; desk.setPointerCapture?.(event.pointerId); });
    desk.addEventListener('pointermove', event => {
      if (startX === null || Math.abs(event.clientX - startX) <= 28) return;
      const direction = Math.sign(event.clientX - startX); startX = null; roll(direction);
    });
    for (const type of ['pointerup', 'pointercancel']) desk.addEventListener(type, () => { startX = null; });
  }

  function plainResult(answers, n) {
    const model = examModel(answers, daily);
    const name = faceName(n);
    const say = (key, values) => copy(examKey(key, when), values);
    const blocks = [{ k: 'answer', title: copy('head.answer'), parts: [say(model.answer), ...(model.word === 'word.big' ? [text(copy('help.worry'), 'talk-exam-help')] : [])] },
      { k: 'use', title: copy('head.use'), parts: [copy('faceLead', { face: name }), copy(howKey(model.kind, n))] }];
    if (model.bars.length) {
      const bars = scoreBars(model.bars.map(row => ({ label: copy(`slot.${row.slot}`), score: row.score, best: row.best, scoreText: copy('slot.score', { score: row.score }) })));
      blocks.push({ k: 'why', title: copy('head.why'), parts: [bars, say(model.best), say(model.rest), copy('scoreSeed')] });
    }
    if (model.word) blocks.push({ k: 'word', title: copy('head.word'), parts: [say(model.word)] });
    blocks.push({ k: 'todo', title: copy('head.todo'), parts: [say(model.todo, { face: name })] });
    return { why: model.why && copy(model.why), fixed: copy('fixed'), blocks };
  }

  // The approved page: the parts of the school result, with this game's study steps, to-do and fold.
  function pageResult(answers, n) {
    const model = examModel(answers, daily);
    const name = faceName(n);
    const say = (key, values) => copy(examKey(key, when), values);
    let page;
    if (model.drawn) {
      const steps = [1, 2, 3].map(step => ({ title: copy(`prep.${step}.title`), text: copy(`prep.${step}.text`) }));
      const prep = text('', 'school-prep', 'div');
      prep.innerHTML = prepSteps({ steps, ariaLabel: steps.map(step => step.title).join(', ') });
      page = { title: copy('prep.title'), parts: [prep, text(copy('prep.total'), 't-body')] };
    }
    const out = schoolResult({ person, when, words: shared, chartPack, own: {
      // The face's tag decides which side the chart sentences say first.
      side: todoSide(FACE_TAGS[`${model.kind}.${faceOf(n)}`]),
      answer: say(model.answer), page, unchanged: copy('fixed'),
      // The tag belongs to the job the mock draws: going on with what was studied.
      todo: { title: copy('head.todo'), tag: model.todo === 'todo.tomorrow' ? copy('result.todoTag') : '', job: say(model.todo, { face: name }) },
      // Without a word about the worry, the rest line stays with the way the pencil showed.
      method: { title: copy('head.use'), lines: [copy(howKey(model.kind, n)), !model.word && say(model.rest)] },
    } });
    // 「꽤」 and 「많이」 only (APPROVED_DESIGNS 12/24, counselling phone lines): under the answer, outside
    // the fold. Plain text, no link.
    if (model.word === 'word.big') out.blocks[0].parts.push(text(copy('help.worry'), 'talk-exam-help'));
    // The mock's fold has a second card, about the worry.
    const fold = out.blocks.at(-1).parts.find(node => node.className === 'school-fold');
    if (fold && model.word) {
      const card = text('', 'school-card', 'div');
      card.append(text(copy('head.word'), '', 'h3'), text(say(model.word), 't-body'), text(say(model.rest), 't-body'));
      fold.appendChild(card);
    }
    return out;
  }

  const designed = schoolWordsReady(shared) && !!chartPack;
  const opening = examModel({}, daily).opening;
  const days = value => copy(`day.${value}.said`);
  const play = {
    id: 'exam', title: copy('title'), tag: copy('tag'), asked: copy('asked'), skipReply: copy('skipReply'),
    opening: opening && copy(opening), worry: 'size',
    steps: [
      {
        id: 'kind', kind: 'choice', question: copy(`${set}.question.kind`),
        options: KINDS.map(value => ({ value, label: copy(`${set}.kind.${value}.label`), sub: copy(`${set}.kind.${value}.sub`) })),
        say: value => copy(`${set}.kind.${value}.label`),
        reply: value => copy(`${set}.kind.${value}.reply`),
      },
      {
        id: 'day', kind: 'days', question: copy(`${set}.question.day`),
        options: DAYS.map(value => ({ value, label: copy(`day.${value}.label`), icon: DAY_ICONS[value] })),
        say: days, reply: value => copy(`${set}.day.${value}.reply`),
      },
      {
        id: 'size', kind: 'slider', skip: true, min: 1, max: 5, initial: 3,
        question: copy(`${set}.question.size`), again: copy('again.worry'),
        ends: [1, 3, 5].map(size => copy(`size.${size}`)), valueText: size => copy(`size.${size}`), ok: copy('size.ok'),
        say: size => copy(`size.${size}`), reply: size => copy(`${set}.size.${sizeWord(size)}.reply`),
      },
    ],
    tool: { values: PICKS, question: copy('tool.question'), auto: () => faceFor(-1), art, picked, mount: mountPencil },
    result: designed ? pageResult : plainResult,
  };
  const root = mountTalk({ body, play, frame, when, self, onBack });
  if (root) {
    const style = document.createElement('style');
    style.textContent = (designed ? schoolStyles(play.id) : '') + HELP_STYLES;
    root.appendChild(style);
  }
  return root;
}
