// School friend chat: distance, go or wait, then one of three fortune cookies is picked and cracked
// (stage 6 mock 2026-12-23 22:03, cookieTool). The result (mock 2026-12-24 00:40 result-school) is offered
// when the school words and the chart pack are both given; otherwise the chat ends at the cracked cookie.
// mountSchoolmateTalk({ body, person, when, daily, pack, frame, shared, chartPack, onBack }) -> root | null
//   pack = content/ko/_talk/schoolmate-talk.json · frame = content/ko/_talk/frame-talk.json
//   shared, chartPack: see web/schoolResult.js
// Result sentences in pack that are not approved yet, each left out while missing: result.answer.<way>,
// result.pageTitle, result.unchanged, result.todoTitle, result.todoTag, result.todo.<way>,
// result.methodTitle.<way>, result.method.<way>, result.methodMore,
// result.caption.<cookie> (under the top picture).
import { buzz } from '../sound.js';
import { mountTalk } from '../talkFrame.js';
import { dayGreeting, lowDay } from '../dayGreeting.js';
import { dayIndex } from '../../engine/element.js';
import { readAction } from '../actionStore.js';
import { selfStamp, stampOf } from '../selfStamp.js';
import { text, button, ART_ROCK } from '../ui/talkQuestions.js';
import { DIST, WAYS, COOKIES, AUTO_COOKIE, nearOf, noteKey, schoolmatePackReady } from '../schoolmateTalk.js';
import { schoolResult, schoolStyles, schoolWordsReady } from '../schoolResult.js';
import { copyToClipboard } from '../ui/ActionMentCard.js';

// Cookie and note of the mock. The paper stays light in the dark theme, so its words use a fixed ink.
const STYLES = `${ART_ROCK}
@keyframes talk-ck-slip { from { opacity:0; transform:translateY(-36px) scale(.8); } }
/* The served font's space is wider than the chat mock's. em must resolve on each element, hence *. The result mock has the served space. */
[data-talk-play="schoolmate"], [data-talk-play="schoolmate"] * { word-spacing:-.054em; }
[data-talk-play="schoolmate"] :is(.talk__act:has(> .talk__block), .talk__past), [data-talk-play="schoolmate"] :is(.talk__act:has(> .talk__block), .talk__past) * { word-spacing:0; }
.talk[data-talk-play="schoolmate"] .talk__slider { height:44px; min-height:44px; margin:0; }
.talk[data-talk-play="schoolmate"] .talk__ends { line-height:18px; }
.talk-ck__stage { display:flex; flex-direction:column; gap:16px; min-width:0; }
.talk-ck__open { display:flex; flex-direction:column; align-items:center; gap:14px; min-width:0; }
.talk-ck__row { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; width:100%; }
.talk .talk-ck__row button, .talk .talk-ck__big { border:0; background:none; border-radius:12px; }
.talk .talk-ck__row button { padding:8px 0; font-size:13px; line-height:20px; }
.talk-ck { display:block; width:100%; max-width:110px; height:auto; overflow:visible; margin:0 auto 6px; }
.talk .talk-ck__big, .talk-ck__top { width:210px; max-width:100%; padding:0; }
:is(.talk-ck__big, .talk-ck__top) .talk-ck { max-width:210px; }
.talk-ck [data-half] { transform-box:fill-box; transform-origin:50% 100%; }
.talk-ck[data-open] [data-half] { transform:translate(-4px,2px) rotate(-9deg); }
.talk-ck__note { position:relative; width:100%; max-width:270px; margin:-14px auto 0; padding:12px; border:1px solid var(--talk-obj-line); border-radius:4px; background:var(--talk-obj-paper); color:var(--fixed-surface-ink); text-align:center; font-weight:600; font-size:17px; }
.talk .talk-ck__note { line-height:26px; }
.talk-ck__result { width:180px; max-width:100%; margin:0 auto; }
.talk-ck__result .talk-ck { max-width:180px; margin:0 auto; }
.talk-ck__say { display:flex; align-items:flex-end; gap:10px; }
.talk-ck__say .talk-ck { flex:0 0 66px; width:66px; margin:0; }
.talk .talk-ck__say p { flex:1; min-width:0; padding:14px; border-radius:18px 18px 18px 4px; background:var(--situation-work); font-size:17px; font-weight:600; line-height:1.45; }
.talk .talk-ck__cap { margin-top:6px; text-align:center; font-weight:600; }
.talk .talk__block .talk-ck__copy { width:100%; min-height:48px; padding:10px 16px; border:1px solid var(--color-border); border-radius:28px; background:var(--color-surface); font-weight:500; }
  [data-talk-play="schoolmate"] .talk__bubble > :first-child { animation:art-rock 4s ease-in-out infinite; }
  .talk-ck [data-half] { transition:transform 460ms cubic-bezier(.3,.8,.3,1.1); }
  .talk-ck__row button { animation:talk-in 240ms var(--d,0ms) ease-out both; }
  .talk-ck__row button:nth-child(2) .art-rock { animation-delay:-1.3s; }
  .talk-ck__row button:nth-child(3) .art-rock { animation-delay:-2.6s; }
  .talk-ck__note[data-new] { animation:talk-ck-slip 460ms 200ms ease-out both; }
`;

const wait = ms => new Promise(done => setTimeout(done, ms));

// One half of the cookie; the other half is its mirror.
const HALF = 'M60 12C30 11 6 30 4 58 3 72 16 80 29 74 41 68 50 58 60 55';
function svg(tag, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
}
// The result screen of the mock closes the outline of each half; the tool screens draw no middle edge.
function half(closed = false) {
  const group = svg('g', { 'data-half': '' });
  const line = (d, tone, width, extra = {}) => svg('path', { d, fill: 'none', stroke: `var(--talk-obj-${tone})`, 'stroke-width': width, 'stroke-linecap': 'round', ...extra });
  group.append(
    svg('path', { d: `${HALF}Z`, fill: 'var(--talk-obj-wood)' }),
    line(closed ? `${HALF}Z` : HALF,'wood-deep', '2', { 'stroke-linejoin': 'round' }),
    line('M46 21C28 25 16 37 13 54', 'wood-light', '5'),
    line('M60 55C57 46 51 40 43 38', 'wood-deep', '2', { opacity: '.6' }),
  );
  return group;
}
function cookie(open = false, closed = false) {
  // The result drawing has more room around the cracked halves.
  const box = svg('svg', { class: 'talk-ck', viewBox: closed ? '-6 0 132 92' : '0 0 120 84', 'aria-hidden': 'true', focusable: 'false' });
  if (open) box.setAttribute('data-open', '');
  const mirror = svg('g', { transform: 'translate(120 0) scale(-1 1)' });
  mirror.appendChild(half(closed));
  box.append(half(closed), mirror);
  return box;
}
const rocking = art => { const box = text('', 'art-rock', 'span'); box.setAttribute('aria-hidden', 'true'); box.appendChild(art); return box; };

export function mountSchoolmateTalk({ body, person = {}, when, daily, pack, frame, shared, chartPack, onBack = null }) {
  if (!schoolmatePackReady(pack)) return null;
  const self = person.birth ? stampOf(person, person.cal) : selfStamp();
  const copy = (key, vars = {}) => Object.entries(vars).reduce((line, [name, value]) => line.replaceAll(`{${name}}`, value), pack[key]);
  const nth = n => copy(`nth.${n}`);
  // The frame saves each answer before it paints the tool.
  const note = n => {
    const answers = readAction('work', when, null, self).progress?.talk?.schoolmate?.answers;
    return copy(noteKey(answers?.dist, answers?.go, n));
  };
  const tipLine = value => { const line = text(value, 't-body'); line.setAttribute('aria-live', 'polite'); return line; };

  function mount(parent, onPick) {
    const stage = text('', 'talk-ck__stage', 'div'); parent.appendChild(stage);
    const row = text('', 'talk-ck__row', 'div');
    const skip = button(copy('tool.skip'), () => pick(AUTO_COOKIE, true), 'toolSkip');
    let picked = false;
    const choices = COOKIES.map(n => {
      const choice = button('', () => pick(n, false), `cookie-${n}`, '');
      choice.setAttribute('aria-label', copy('tool.pickAria', { nth: nth(n) }));
      choice.setAttribute('style', `--d:${n * 80}ms`);
      choice.append(rocking(cookie()), text(nth(n), '', 'span')); row.appendChild(choice);
      return choice;
    });
    stage.append(tipLine(copy('tool.tip')), row, skip);

    async function pick(n, quick) {
      if (picked) return;
      picked = true; skip.remove();
      choices.forEach((choice, i) => {
        choice.disabled = true; choice.querySelector?.('.art-rock')?.classList?.remove?.('art-rock');
        if (i !== n) choice.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' });
      });
      await wait(240);
      const drawing = cookie(), tip = tipLine(copy('tool.picked', { nth: nth(n) }));
      const big = button('', () => crack(), 'cookieCrack', 'talk-ck__big');
      big.setAttribute('aria-label', copy('tool.openAria', { nth: nth(n) }));
      const swing = rocking(drawing); big.appendChild(swing);
      const open = text('', 'talk-ck__open', 'div'); open.appendChild(big);
      stage.textContent = ''; stage.append(tip, open);
      big.focus?.({ preventScroll: true });
      stage.scrollIntoView?.({ block: 'nearest' });

      async function crack() {
        if (big.disabled) return;
        big.disabled = true; swing.className = '';
        buzz(30);
        drawing.setAttribute('data-open', '');
        await wait(300);
        const paper = text(note(n), 'talk-ck__note'); paper.setAttribute('data-new', ''); open.appendChild(paper);
        tip.textContent = copy('tool.out');
        await wait(700);
        onPick(n);
      }
      if (quick) crack();
    }
  }

  function picked(n) {
    const stage = text('', 'talk-ck__stage', 'div');
    const top = text('', 'talk-ck__top', 'div'); top.setAttribute('role', 'img');
    top.setAttribute('aria-label', copy('tool.noteAria', { note: note(n) }));
    const cracked = rocking(cookie(true)); cracked.className = '';   // answered: it stands still
    top.appendChild(cracked);
    const open = text('', 'talk-ck__open', 'div'); open.append(top, text(note(n), 'talk-ck__note'));
    stage.append(tipLine(copy('tool.out')), open);
    return stage;
  }

  /** The result's top picture: the cracked cookie. */
  function cracked(n) {
    const art = text('', 'talk-ck__result', 'div');
    art.setAttribute('role', 'img'); art.setAttribute('aria-label', copy('result.art'));
    art.appendChild(rocking(cookie(true, true)));
    const caption = unapproved(`result.caption.${n}`);
    if (!caption) return art;
    const top = text('', '', 'div');
    top.append(art, text(caption, 'talk-ck__cap'));
    return top;
  }

  // Result sentences not approved yet are absent from the pack: read them only when present.
  const unapproved = key => Object.hasOwn(pack, key) ? pack[key] : undefined;

  /** This game's own parts of the shared school result: the note said by the cookie, and its copy button. */
  function own(answers, n) {
    const line = copy(noteKey(answers.dist, answers.go, n));
    // 「바로 볼게요.」 before the second question: a recommendation, not drawn. It reads as "go first".
    const go = answers.go ?? 'go';
    const say = text('', 'talk-ck__say', 'div');
    say.append(cookie(true, true), text(line, ''));
    const keep = button(copy('result.copy'), async () => {
      await copyToClipboard(line); // a failed copy is silent: the note stays on screen
    }, 'copyNote', 'talk-ck__copy');
    return {
      // Seven sentences by date, the same turn as the low ones: none repeats within seven days.
      answer: unapproved(`result.answer.${go}.good.${dayIndex(when) % 7}`) ?? unapproved(`result.answer.${go}`), upbeat: true,
      lowAnswer: unapproved(`result.answer.${go}.low.${dayIndex(when) % 7}`), lowOpening: !!person.birth && lowDay(daily),
      page: { title: unapproved('result.pageTitle'), parts: [say, keep] },
      unchanged: unapproved('result.unchanged'),
      todo: { title: unapproved('result.todoTitle'), tag: unapproved('result.todoTag'), job: unapproved(`result.todo.${go}`) },
      method: { title: unapproved(`result.methodTitle.${go}`), lines: [unapproved(`result.method.${go}`), unapproved('result.methodMore')] },
    };
  }

  const level = value => copy(`dist.level.${value}`);
  const play = {
    id: 'schoolmate', title: copy('title'), tag: copy('tag'), asked: copy('asked'), opening: dayGreeting(pack, when, person.birth && daily),
    skipReply: '', worry: 'go',
    steps: [
      { id: 'dist', kind: 'dist', question: copy('question.dist'), min: DIST[0], max: DIST.at(-1), initial: 3,
        ends: ['left', 'middle', 'right'].map(end => copy(`dist.end.${end}`)), valueText: level, ok: copy('dist.ok'),
        who: [copy('who.me'), copy('who.friend'), 'cloud'], say: level, reply: value => copy(`dist.reply.${nearOf(value)}`) },
      { id: 'go', kind: 'two', question: copy('question.go'), again: copy('again.go'),
        options: WAYS.map(value => ({ value, label: copy(`go.${value}.label`) })),
        say: value => copy(`go.${value}.label`), reply: value => copy(`go.${value}.reply`) },
    ],
    tool: { values: COOKIES, question: copy('tool.question'), auto: () => AUTO_COOKIE, mount, picked },
  };
  const hasResult = schoolWordsReady(shared) && !!chartPack;
  if (hasResult) {
    play.tool.art = cracked;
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
