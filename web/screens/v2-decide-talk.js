// Decision chat: two questions, then one of three envelopes is picked and its seal opened (stage 6 mock
// 2026-12-23 22:03, envTool). The result is the company card of the
// 2026-12-24 00:40 mock (ui/workResultBlocks.js).
// mountDecideTalk({ body, person, when, daily, pack, frame, onBack }) -> root | null
//   pack = content/ko/_talk/decide-talk.json · frame = content/ko/_talk/frame-talk.json
import { mountTalk } from '../talkFrame.js';
import { readAction } from '../actionStore.js';
import { selfStamp, stampOf } from '../selfStamp.js';
import { text, button, ART_ROCK } from '../ui/talkQuestions.js';
import { workDay, workResultCard, sajuGreeting, resultSection, dayTurn } from '../ui/workResultBlocks.js';
import { WHEN, WHY, ENVELOPES, AUTO_ENVELOPE, cardKey, decidePackReady } from '../decideTalk.js';

// Envelope of the mock. Paper stays light in the dark theme, so its words use a fixed ink.
const STYLES = `${ART_ROCK}
@media (prefers-reduced-motion:no-preference) { [data-talk-play="decide"] .talk__bubble > :first-child { animation:art-rock 4s ease-in-out infinite; } }
/* Basis: Kenny 12-24 09:47 (order 09:49 item 2): neighbouring tools start at different moments. */
.talk-env__row button:nth-child(2) .art-rock { animation-delay:-1.3s; }
.talk-env__row button:nth-child(3) .art-rock { animation-delay:-2.6s; }
/* The space in the app's font file is this much wider than in the drawing, which moved the line breaks. */
[data-talk-play="decide"] .talk__bubble :is(h3,p) { word-spacing:-.054em; }
.talk-env__stage { display:flex; flex-direction:column; gap:16px; min-width:0; }
.talk-env__row { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; width:100%; }
.talk .talk-env__row button, .talk .talk-env__big { border:0; background:none; border-radius:0; }
.talk .talk-env__row button { padding:6px 0; font-size:13px; line-height:20px; }
.talk .talk-env__row .talk-env { margin:0 auto 8px; }
.talk-env { position:relative; display:block; width:100%; max-width:var(--w,120px); aspect-ratio:3/2; }
.talk-env > * { position:absolute; display:block; left:0; right:0; }
.talk-env__bk { inset:0; border-radius:8px; background:var(--talk-obj-line); }
.talk-env__cd { left:6%; right:6%; bottom:6%; height:86%; display:grid; place-items:center; padding:6px 8px 40px; border:1px solid var(--talk-obj-line); border-radius:6px; background:var(--talk-obj-paper); color:var(--fixed-surface-ink); text-align:center; font-weight:600; font-size:15px; line-height:22px; transition:transform 620ms cubic-bezier(.3,.8,.3,1); }
.talk-env__fr { inset:0; border:1px solid var(--talk-obj-line); border-radius:8px; background:var(--talk-obj-sand); clip-path:polygon(0 0,50% 56%,100% 0,100% 100%,0 100%); }
.talk-env__fl { top:0; height:62%; background:color-mix(in srgb, var(--talk-obj-pencil) 9%, color-mix(in srgb, var(--talk-obj-line) 37%, var(--talk-obj-sand))); clip-path:polygon(0 0,100% 0,50% 100%); transform-origin:top; transition:transform 380ms ease-in; }
.talk-env > .talk-env__se { left:50%; right:auto; top:56%; width:22%; aspect-ratio:1; transform:translate(-50%,-50%); border:2px solid var(--fixed-surface-paper); border-radius:50%; background:var(--mascot-heart-body); transition:opacity 200ms; }
.talk-env[data-open] .talk-env__fl { transform:rotateX(180deg); z-index:0; }
.talk-env[data-open] .talk-env__se { opacity:0; }
.talk-env[data-out] .talk-env__cd { transform:translateY(-58%); }
.talk .talk-env__big, .talk-env__top { align-self:center; width:100%; max-width:264px; padding:0; --w:264px; transition:padding 420ms ease-out; }
.talk .talk-env__big[data-up], .talk-env__top { padding-top:114px; }
@media (max-width:300px) {
  .talk-env__cd { font-size:14px; line-height:20px; padding-bottom:30px; }
  .talk .talk-env__big, .talk-env__top { max-width:200px; --w:200px; }
  .talk .talk-env__big[data-up], .talk-env__top { padding-top:88px; }
}
/* As drawn: the envelopes come in one after another, the hint and the skip button do not move, and nothing comes in again once the card is out. */
.talk[data-talk-motion="in"] .talk__act > .talk-env__stage { animation:none; }
.talk[data-talk-motion="in"] .talk__act:has(.talk-env__top) > *, .talk[data-talk-motion="in"] .talk__log:has(+ .talk__act .talk-env__top) > :last-child { animation:none; }
@media (prefers-reduced-motion:no-preference) {
  .talk[data-talk-motion="in"] .talk-env__row button, .talk[data-talk-motion="in"] .talk-env__big { animation:talk-in 240ms ease-out both; }
  .talk[data-talk-motion="in"] .talk-env__row button:nth-child(2) { animation-delay:80ms; }
  .talk[data-talk-motion="in"] .talk-env__row button:nth-child(3) { animation-delay:160ms; }
}
.talk-res .talk-env__top { max-width:240px; --w:240px; margin:0 auto 6px; }
.talk-check { border:1px solid var(--color-border); border-radius:14px; overflow:hidden; }
.talk-check > p { padding:12px; background:var(--v2-accent-soft); font-weight:700; }
.talk-check > div { display:flex; align-items:center; gap:10px; min-height:48px; padding:8px 12px; border-top:1px solid var(--color-border); }
.talk-check i { flex:none; width:22px; height:22px; border:2px solid var(--v2-ink-faint); border-radius:6px; }
@media (prefers-reduced-motion:reduce) { .talk-env__cd, .talk-env__fl, .talk-env__se, .talk .talk-env__big { transition:none; } }
`;

const wait = ms => new Promise(done => setTimeout(done, ms));
const calm = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
const hidden = node => { node.setAttribute('aria-hidden', 'true'); return node; };
const part = name => text('', `talk-env__${name}`, 'span');

/** Closed: the flap lies in front. Opened: the flap stands behind the card, and the card is up. */
function envelope(card = '', open = false) {
  const box = text('', 'talk-env', 'span');
  const paper = part('cd'); paper.textContent = card;
  if (open) { box.append(part('bk'), part('fl'), paper, part('fr'), part('se')); box.setAttribute('data-open', ''); box.setAttribute('data-out', ''); }
  else box.append(part('bk'), part('fl'), paper, part('fr'), part('fl'), part('se'));
  return box;
}

export function mountDecideTalk({ body, person = {}, when, daily, pack, frame, onBack = null }) {
  if (!decidePackReady(pack)) return null;
  const self = person.birth ? stampOf(person, person.cal) : selfStamp();
  const copy = (key, vars = {}) => Object.entries(vars).reduce((line, [name, value]) => line.replaceAll(`{${name}}`, value), pack[key]);
  const nth = n => copy(`nth.${n}`);
  // The frame saves each answer before it paints the tool.
  const talk = () => readAction('work', when, null, self).progress?.talk?.decide;
  const card = (n, why = talk()?.answers?.why) => copy(cardKey(why, n));
  const tipLine = value => { const line = text(value, 't-body'); line.setAttribute('aria-live', 'polite'); return line; };

  function mount(parent, onPick) {
    const stage = text('', 'talk-env__stage', 'div'); parent.appendChild(stage);
    const row = text('', 'talk-env__row', 'div');
    const skip = button(copy('tool.skip'), () => pick(AUTO_ENVELOPE, true), 'toolSkip');
    let picked = false;
    const rocks = [];
    const choices = ENVELOPES.map(n => {
      const choice = button('', () => pick(n, false), `env-${n}`, '');
      choice.setAttribute('aria-label', copy('tool.pickAria', { nth: nth(n) }));
      const rocking = hidden(text('', 'art-rock', 'span')); rocking.appendChild(envelope()); rocks.push(rocking);
      choice.append(rocking, text(nth(n), '', 'span')); row.appendChild(choice);
      return choice;
    });
    stage.append(tipLine(copy('tool.tip')), row, skip);

    async function pick(n, quick) {
      if (picked) return;
      picked = true; skip.remove();
      choices.forEach((choice, i) => {
        choice.disabled = true;
        rocks[i].className = '';   // the rocking stops while the tool itself moves
        if (i !== n && !calm()) choice.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' });
      });
      await wait(240);
      const drawing = envelope(card(n)), tip = tipLine(copy('tool.picked', { nth: nth(n) }));
      const big = button('', () => open(), 'envOpen', 'talk-env__big');
      big.setAttribute('aria-label', copy('tool.openAria', { nth: nth(n) }));
      const rocking = hidden(text('', 'art-rock', 'span')); rocking.appendChild(drawing); big.appendChild(rocking);
      stage.textContent = ''; stage.append(tip, big);
      big.focus?.({ preventScroll: true });
      stage.scrollIntoView?.({ block: 'nearest' });

      async function open() {
        if (big.disabled) return;
        big.disabled = true; rocking.className = '';
        // The front flap goes behind the card, then turns up.
        const [bk, back, paper, fr, front, seal] = drawing.children;
        drawing.textContent = ''; drawing.append(bk, front, paper, fr, seal);
        void drawing.offsetWidth;
        drawing.setAttribute('data-open', ''); big.setAttribute('data-up', '');
        await wait(420); drawing.setAttribute('data-out', '');
        await wait(660); tip.textContent = copy('tool.out', { nth: nth(n) });
        onPick(n);
      }
      if (quick) open();
    }
  }

  function cardTop(n, why) {
    const top = text('', 'talk-env__top', 'div'); top.setAttribute('role', 'img');
    top.setAttribute('aria-label', copy('tool.cardAria', { nth: nth(n), card: card(n, why) }));
    const rocking = text('', 'art-rock', 'span'); rocking.appendChild(envelope(card(n, why), true)); top.appendChild(rocking);
    return top;
  }

  function picked(n) {
    const stage = text('', 'talk-env__stage', 'div');
    // In the conversation above a result, the card is the one of the first round's worry.
    stage.append(tipLine(copy('tool.out', { nth: nth(n) })), cardTop(n, talk()?.past?.[0]?.why));
    return stage;
  }

  const say = (key, vars) => (typeof pack[key] === 'string' ? copy(key, vars) : null);
  let day;   // read once, when a result is first drawn

  function checkList(key) {
    const list = text('', 'talk-check', 'div');
    const [question, yes, no] = ['question', 'yes', 'no'].map(part => say(`${key}.${part}`));
    if (!question || !yes || !no) return null;
    list.appendChild(text(question));
    for (const line of [yes, no]) {
      const row = text('', '', 'div');
      row.append(hidden(text('', '', 'i')), text(line, '', 'span')); list.appendChild(row);
    }
    const note = say(`${key}.note`);
    return resultSection(say(`${key}.title`) ?? say('result.check.title'), [list, note && text(note)]);
  }

  function result(answers, n) {
    day ??= workDay(person, when);
    // The check list and the thing to try are written for one card at a time.
    const at = `${answers.why}.${n}`;
    return { controls: true, node: workResultCard({ say, day, art: cardTop(n, answers.why), topic: checkList(`result.check.${at}`),
      todo: { title: say(`result.todo.${at}.title`) ?? say('result.todo.title'), tag: say(`result.todo.${at}.tag`) ?? say('result.todo.tag'),
        job: say(`result.todo.${at}.job`) },
      fold: { title: say('result.fold.title'), lines: [say('result.fold.card', { nth: nth(n) }), say(`result.fold.${answers.why}`),
        say(`result.daily.${answers.why}.${dayTurn(when).ten}`)] } }) };
  }

  const options = (step, values) => values.map(value => ({ value, label: copy(`${step}.${value}.label`) }));
  const fill = word => copy('why.fill', { word });
  const play = {
    plainLast: true,
    id: 'decide', title: copy('title'), tag: copy('tag'), asked: copy('asked'), opening: sajuGreeting(pack, person, when),
    skipReply: '', worry: 'why',
    steps: [
      { id: 'when', kind: 'row', question: copy('question.when'), options: options('when', WHEN),
        say: value => copy(`when.${value}.say`), reply: value => copy(`when.${value}.reply`) },
      { id: 'why', kind: 'fill', question: copy('question.why'), again: copy('again.why'), options: options('why', WHY),
        fill, ok: copy('why.ok'), say: value => fill(copy(`why.${value}.label`)), reply: value => copy(`why.${value}.reply`) },
    ],
    tool: { values: ENVELOPES, question: copy('tool.question'), auto: () => AUTO_ENVELOPE, mount, picked, art: cardTop },
    result,
  };
  const root = mountTalk({ body, play, frame, when, self, onBack });
  if (root) { const style = document.createElement('style'); style.textContent = STYLES; root.appendChild(style); }
  return root;
}
