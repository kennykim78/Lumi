// Class chat: two questions, then a book is opened at the front, middle or back and one underlined line
// shows (stage 6 mock 2026-12-23 22:03, bookTool). The result (mock 2026-12-24 00:40 result-school) is
// offered when the school words and the chart pack are both given; otherwise the chat ends at the page.
// mountClassTalk({ body, person, when, daily, pack, frame, shared, chartPack, onBack }) -> root | null
//   pack = content/ko/_talk/class-talk.json · frame = content/ko/_talk/frame-talk.json
//   shared, chartPack: see web/schoolResult.js
// Result sentences in pack, each left out while missing: result.answer.<care>.<good|low>.<0..6>, result.pageTitle,
// result.page.<part>, result.unchanged, result.todoTitle, result.todoTag, result.todo.<care>,
// result.methodTitle, result.method.<care>.<way>, result.methodMore.<care> (page 2026-12-24 class-texts).
import { mountTalk } from '../talkFrame.js';
import { dayGreeting, lowDay } from '../dayGreeting.js';
import { dayIndex } from '../../engine/element.js';
import { selfStamp, stampOf } from '../selfStamp.js';
import { text, button, ART_ROCK, ART_LIFT } from '../ui/talkQuestions.js';
import { CARES, WAYS, PARTS, AUTO_PART, LEAVES, classPackReady } from '../classTalk.js';
import { schoolResult, schoolStyles, schoolWordsReady } from '../schoolResult.js';

// Book of the mock. The middle tab and the cover stay light in the dark theme, so their words use a fixed ink.
const STYLES = `${ART_ROCK}${ART_LIFT}
@keyframes talk-leaf { from { transform:rotateY(0); } to { transform:rotateY(-180deg); } }
@keyframes talk-under { from { background-size:0 2px; } }
/* The served font's space is wider than the chat mock's. em must resolve on each element, hence *. The result mock has the served space. */
[data-talk-play="class"], [data-talk-play="class"] * { word-spacing:-.054em; }
[data-talk-play="class"] :is(.talk__act:has(> .talk__block), .talk__past), [data-talk-play="class"] :is(.talk__act:has(> .talk__block), .talk__past) * { word-spacing:0; }
  [data-talk-play="class"] .talk__bubble > :first-child { animation:art-rock 4s ease-in-out infinite; }
  .talk-book__leaf { animation:talk-leaf 260ms var(--d,0ms) ease-in both; }
  .talk-book__line[data-draw] span { animation:talk-under 700ms 200ms ease-out both; }
.talk-book__stage { display:flex; flex-direction:column; gap:16px; min-width:0; }
.talk-book { width:100%; max-width:330px; margin:0 auto; }
.talk-book__tabs { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; padding:0 14px; }
.talk .talk-book__tabs :is(button, span) { padding:4px 2px; border:1px solid var(--color-border-strong); border-bottom:0; border-radius:12px 12px 0 0; font-weight:500; }
.talk .talk-book__tabs :is(button, span):nth-child(1) { background:var(--situation-date); }
.talk .talk-book__tabs :is(button, span):nth-child(2) { background:var(--talk-obj-sand); color:var(--fixed-surface-ink); }
.talk .talk-book__tabs :is(button, span):nth-child(3) { background:var(--situation-work); }
.talk .talk-book__tabs button:disabled { cursor:default; opacity:1; }
.talk .talk-book__tabs :is(button[aria-pressed="true"], span[data-on]) { outline:2px solid var(--color-primary); outline-offset:-2px; }
.talk .talk-book__tabs span[data-on] { font-weight:700; }
.talk .talk-book__tabs span { display:grid; place-items:center; min-height:44px; }
.talk .talk__top .talk-book__cover { height:130px; }
.talk .talk__block .talk-book__spread { height:180px; }
.talk .talk-book__cover { display:grid; place-items:center; height:196px; border-left:16px solid var(--mascot-block-ink); border-radius:8px 14px 14px 8px; background:var(--mascot-block-body); box-shadow:0 5px 0 var(--color-surface), 0 6px 0 1px var(--color-border-strong); color:var(--fixed-surface-ink); font-weight:600; }
.talk-book__spread { position:relative; display:grid; grid-template-columns:1fr 1fr; height:196px; border:5px solid var(--mascot-block-body); border-radius:10px; background:var(--color-surface); perspective:900px; }
.talk-book__page { min-width:0; padding:16px 12px; background:repeating-linear-gradient(180deg, transparent 0 21px, var(--color-border) 21px 22px) 0 14px / 100% 100%; }
.talk-book__page:first-child { border-right:1px solid var(--color-border-strong); }
.talk-book__lines { display:flex; flex-direction:column; gap:12px; padding-top:24px; background:none; }
.talk-book__lines i { display:block; height:6px; border-radius:3px; background:var(--color-surface-alt); }
.talk-book__line { display:flex; align-items:center; background:none; }
.talk-book__line span { background:linear-gradient(var(--color-primary), var(--color-primary)) no-repeat 0 100% / 100% 2px; font-size:15px; font-weight:600; line-height:26px; }
.talk-book__leaf { position:absolute; top:0; left:50%; width:50%; height:100%; border:1px solid var(--color-border-strong); background:var(--color-surface-sunken); transform-origin:left; }
@media (max-width:300px) {
  .talk-book__tabs { gap:5px; padding:0 6px; }
  .talk .talk-book__tabs :is(button, span) { font-size:14px; }
  .talk-book__page { padding-inline:8px; }
  .talk-book__line span { font-size:14px; line-height:24px; }
}
`;

const wait = ms => new Promise(done => setTimeout(done, ms));

// Path data of the three drawn pictures (the mock's circles are written as arcs).
const ICONS = {
  turn: 'M11 9a5 5 0 1 0 10 0a5 5 0 1 0-10 0M6 28a10 10 0 0 1 20 0M25 5v6M28 8h-6',
  sleepy: 'M22 21A10 10 0 1 1 13 7a8 8 0 0 0 9 14ZM20 5h7l-7 7h7',
  hard: 'M4 7c5-2 9-1 12 2 3-3 7-4 12-2v18c-5-2-9-1-12 2-3-3-7-4-12-2ZM16 9v18',
};

export function mountClassTalk({ body, person = {}, when, daily, pack, frame, shared, chartPack, onBack = null }) {
  if (!classPackReady(pack)) return null;
  const self = person.birth ? stampOf(person, person.cal) : selfStamp();
  const copy = (key, vars = {}) => Object.entries(vars).reduce((line, [name, value]) => line.replaceAll(`{${name}}`, value), pack[key]);
  const tipLine = value => { const line = text(value, 't-body'); line.setAttribute('aria-live', 'polite'); return line; };
  const stopped = n => copy('tool.stopped', { part: copy(`part.${n}`) });

  /** The tabs, and under them the closed cover until a page is shown. */
  function book(onPick) {
    const box = text('', 'talk-book', 'div'), tabs = text('', 'talk-book__tabs', 'div'), pages = text('', '', 'div');
    const buttons = PARTS.map(n => {
      const tab = button(copy(`part.${n}`), () => onPick(n), `part-${n}`, '');
      tab.setAttribute('aria-pressed', 'false'); tabs.appendChild(tab);
      return tab;
    });
    pages.appendChild(text(copy('tool.cover'), 'talk-book__cover art-lift', 'div'));
    box.append(tabs, pages);
    const press = n => buttons.forEach((tab, i) => { tab.disabled = true; tab.setAttribute('aria-pressed', String(i === n)); });
    const show = page => { pages.textContent = ''; pages.appendChild(page); };
    return { box, press, show };
  }

  /** The open book: faint writing on the left, the underlined line on the right. draw = underline it now. */
  function spread(n, draw) {
    const open = text('', 'talk-book__spread', 'div');
    const left = text('', 'talk-book__page talk-book__lines', 'div'); left.setAttribute('aria-hidden', 'true');
    for (const width of [90, 100, 76, 94, 60]) {
      const stroke = text('', '', 'i'); stroke.setAttribute('style', `width:${width}%`); left.appendChild(stroke);
    }
    const right = text('', 'talk-book__page talk-book__line', 'div');
    if (draw) right.setAttribute('data-draw', '');
    right.appendChild(text(copy(`line.${n}`), '', 'span'));
    open.append(left, right);
    return open;
  }

  function turning(n) {
    const open = text('', 'talk-book__spread', 'div'); open.setAttribute('aria-hidden', 'true');
    open.append(text('', 'talk-book__page', 'div'), text('', 'talk-book__page', 'div'));
    for (let i = 0; i < LEAVES[n]; i++) {
      const leaf = text('', 'talk-book__leaf', 'div'); leaf.setAttribute('style', `--d:${i * 170}ms; z-index:${LEAVES[n] - i}`);
      open.appendChild(leaf);
    }
    return open;
  }

  function mount(parent, onPick) {
    const stage = text('', 'talk-book__stage', 'div'); parent.appendChild(stage);
    let chosen = false;
    const tip = tipLine(copy('tool.tip'));
    const { box, press, show } = book(n => open(n, false));
    const skip = button(copy('tool.skip'), () => open(AUTO_PART, true), 'toolSkip');
    stage.append(tip, box, skip);

    async function open(n, quick) {
      if (chosen) return;
      chosen = true; skip.remove(); press(n);
      if (!quick) {
        tip.textContent = copy('tool.turning');
        show(turning(n));
        await wait(LEAVES[n] * 170 + 160);
      }
      show(spread(n, !quick)); tip.textContent = stopped(n);
      // Long enough for the underline to finish before the chat is painted again.
      await wait(quick ? 0 : 900);
      onPick(n);
    }
  }

  function picked(n) {
    const stage = text('', 'talk-book__stage', 'div');
    const { box, press, show } = book(() => {});
    press(n); show(spread(n, false));
    stage.append(tipLine(stopped(n)), box);
    return stage;
  }

  /** The result's top picture: the closed book with the chosen tab marked. */
  function cover(n) {
    const tabs = text('', 'talk-book__tabs', 'div');
    for (const i of PARTS) {
      const tab = text(copy(`part.${i}`), '', 'span');
      if (i === n) tab.setAttribute('data-on', '');
      tabs.appendChild(tab);
    }
    const art = text('', 'talk-book', 'div');
    art.setAttribute('role', 'img'); art.setAttribute('aria-label', copy('result.art', { part: copy(`part.${n}`) }));
    art.append(tabs, text(copy('tool.cover'), 'talk-book__cover', 'div'));
    return art;
  }

  // Some result sentences exist for a few answers only (methodMore): read them only when present.
  const optional = key => Object.hasOwn(pack, key) ? pack[key] : undefined;

  /** This game's own parts of the shared school result. A skipped second question means listening. */
  function own(care, way, n) {
    const page = [spread(n, false)];
    if (optional(`result.page.${n}`)) page.push(text(optional(`result.page.${n}`), 't-body'));
    // Seven good and seven low sentences by date: none repeats within seven days.
    const turn = dayIndex(when) % 7;
    return {
      answer: optional(`result.answer.${care}.good.${turn}`), upbeat: true,
      lowAnswer: optional(`result.answer.${care}.low.${turn}`), lowOpening: !!person.birth && lowDay(daily),
      page: { title: optional('result.pageTitle'), parts: page },
      unchanged: optional('result.unchanged'),
      todo: { title: optional('result.todoTitle'), tag: optional('result.todoTag'), job: optional(`result.todo.${care}`) },
      method: { title: optional('result.methodTitle'), lines: [optional(`result.method.${care}.${way}`), optional(`result.methodMore.${care}`)] },
    };
  }

  const options = (step, values) =>values.map(value => ({ value, label: copy(`${step}.${value}.label`) }));
  const lines = step => ({ say: value => copy(`${step}.${value}.say`), reply: value => copy(`${step}.${value}.reply`) });
  const play = {
    id: 'class', title: copy('title'), tag: copy('tag'), asked: copy('asked'), opening: dayGreeting(pack, when, person.birth && daily),
    skipReply: copy('way.skipReply'), worry: 'care',
    steps: [
      { id: 'care', kind: 'row', question: copy('question.care'), again: copy('again.care'),
        options: options('care', CARES).map(option => ({ ...option, icon: ICONS[option.value] })), ...lines('care') },
      { id: 'way', kind: 'two', skip: true, question: copy('question.way'), options: options('way', WAYS), ...lines('way') },
    ],
    tool: { values: PARTS, question: copy('tool.question'), auto: () => AUTO_PART, mount, picked },
  };
  const hasResult = schoolWordsReady(shared) && !!chartPack;
  if (hasResult) {
    play.tool.art = cover;
    // 「바로 볼게요.」 before a question: a recommendation, not drawn. The worry reads as "hard", the way as listening.
    play.result = (answers, n) => schoolResult({ person, when, words: shared, chartPack, own: own(answers.care ?? 'hard', answers.way ?? 'listen', n) });
  }
  const root = mountTalk({ body, play, frame, when, self, onBack });
  if (root) {
    const style = document.createElement('style');
    style.textContent = hasResult ? STYLES + schoolStyles(play.id) : STYLES;
    root.appendChild(style);
  }
  return root;
}
