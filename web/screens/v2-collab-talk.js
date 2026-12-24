// Collaboration chat: how close the two are, what is in the way, then two dice are rolled and one is kept
// (stage 6 mock 2026-12-23 22:03, diceTool). The result is the company card of the 2026-12-24 00:40 mock
// (ui/workResultBlocks.js).
// mountCollabTalk({ body, person, when, daily, pack, frame, onBack }) -> root | null
//   pack = content/ko/_talk/collab-talk.json · frame = content/ko/_talk/frame-talk.json
import { mountTalk } from '../talkFrame.js';
import { SOUND_HZ, effect, unlockSound } from '../sound.js';
import { readAction } from '../actionStore.js';
import { selfStamp, stampOf } from '../selfStamp.js';
import { text, button, ART_ROCK } from '../ui/talkQuestions.js';
import { workDay, workResultCard, sajuGreeting, resultSection } from '../ui/workResultBlocks.js';
import { PAIR_STYLES, duo, addCopy } from '../ui/companyResultParts.js';
import { WORRIES, FACES, nearness, faceKey, dayTurn, methodOf, dayDice, collabPackReady } from '../collabTalk.js';

// Dice and tray of the mock. The die faces follow the surface colour, as drawn.
const STYLES = `${ART_ROCK}
@keyframes talk-die-throw { 0% { transform:translate(-150px,-30px) rotate(-300deg); } 55% { transform:translate(20px,14px) rotate(24deg); } 78% { transform:translate(-6px,0) rotate(-8deg); } 100% { transform:none; } }
@media (prefers-reduced-motion:no-preference) {
  [data-talk-play="collab"] .talk__bubble > :first-child, [data-talk-play="collab"] .talk__gap svg { animation:art-rock 4s ease-in-out infinite; }
  .talk-die[data-rolling] { animation:talk-die-throw 1000ms var(--d,0ms) cubic-bezier(.2,.7,.3,1) both; }
}
.talk-dice__stage { display:flex; flex-direction:column; gap:16px; min-width:0; }
.talk-dice__tray { display:flex; justify-content:center; align-items:center; gap:26px; min-height:148px; border:1px solid var(--talk-obj-line); border-radius:20px; background:var(--talk-obj-sand); overflow:hidden; cursor:pointer; }
.talk-die { flex:none; display:grid; grid-template:repeat(3,1fr)/repeat(3,1fr); width:64px; height:64px; padding:9px; border:1px solid var(--talk-obj-line); border-radius:15px; background:var(--color-surface); box-shadow:0 5px 10px color-mix(in srgb, var(--talk-obj-shade) 16%, transparent); }
.talk-die i { width:11px; height:11px; margin:auto; border-radius:50%; background:var(--color-primary); }
.talk-die i[data-off] { visibility:hidden; }
.talk-dice__keep { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
.talk .talk-dice__keep button { align-items:center; justify-content:flex-start; gap:12px; padding:16px 8px; text-align:center; font-size:14px; font-weight:500; line-height:21px; }
.talk-dice__keep .talk-die { transition:transform 260ms cubic-bezier(.3,.8,.3,1.2); }
.talk-dice__keep [aria-pressed="true"] .talk-die { transform:scale(1.18); }.talk-dice__kept { display:flex; align-items:center; gap:18px; padding:4px 8px; }
.talk-dice__kept b { min-width:0; font-weight:600; font-size:17px; line-height:26px; }
.talk-dice__kept .talk-die { width:78px; height:78px; }
.talk-dice__kept .talk-die i { width:13px; height:13px; }
.talk-dice__result { display:flex; flex-direction:column; align-items:center; gap:8px; padding:14px 0 10px; text-align:center; }
.talk-dice__pair { display:flex; justify-content:center; align-items:center; gap:22px; }
.talk-dice__pair .talk-die { width:72px; height:72px; padding:12px; border:0; border-radius:18px; background:linear-gradient(150deg,var(--v2-die-face),var(--v2-die-shade)); box-shadow:0 5px 0 var(--v2-die-edge); }
.talk-dice__pair .talk-die:not([data-kept]) { opacity:.6; }
.talk-dice__pair .talk-die[data-kept] { width:104px; height:104px; padding:18px; border-radius:26px; }
.talk-dice__pair .talk-die i { width:10px; height:10px; background:var(--mascot-heart-ink); }
.talk-dice__pair .talk-die[data-kept] i { width:14px; height:14px; }
.talk-dice__result b { font-weight:600; font-size:16px; }
@media (prefers-reduced-motion:no-preference) { .talk-dice__pair .talk-die:not([data-kept]) { animation:art-rock 4s ease-in-out infinite; } }
@media (max-width:300px) {
  .talk-dice__tray { gap:16px; }
  .talk-dice__kept { gap:12px; padding:0; }
  .talk-dice__kept .talk-die { width:62px; height:62px; }
  .talk-dice__kept .talk-die i { width:10px; height:10px; }
  .talk-dice__kept b { font-size:15px; line-height:23px; }
}
@media (prefers-reduced-motion:reduce) { .talk .talk-dice__keep button, .talk-dice__keep .talk-die { transition:none; } }
`;

// Which of the nine cells hold a dot, for faces 0 (one) to 5 (six).
const PIPS = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const wait = ms => new Promise(done => setTimeout(done, ms));
const calm = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

function pips(die, n) {
  die.textContent = '';
  for (let cell = 0; cell < 9; cell++) {
    const dot = document.createElement('i');
    if (!PIPS[n].includes(cell)) dot.setAttribute('data-off', '');
    die.appendChild(dot);
  }
}
function dieArt(n) {
  const die = text('', 'talk-die', 'span'); die.setAttribute('aria-hidden', 'true');
  pips(die, n);
  return die;
}
const rock = node => { const box = text('', 'art-rock', 'span'); box.appendChild(node); return box; };
// A die that waits for a touch; the second one starts later.
const waiting = (node, i) => { const box = rock(node); box.className = 'tool-rock'; box.setAttribute('style', `--tool-delay:-${i * 1.3}s`); return box; };

export function mountCollabTalk({ body, person = {}, when, daily, pack, frame, onBack = null }) {
  if (!collabPackReady(pack)) return null;
  const self = person.birth ? stampOf(person, person.cal) : selfStamp();
  const copy = (key, vars = {}) => Object.entries(vars).reduce((line, [name, value]) => line.replaceAll(`{${name}}`, value), pack[key]);
  // The frame saves each answer before it paints the tool.
  const talk = () => readAction('work', when, null, self).progress?.talk?.collab;
  const method = (n, what = talk()?.answers?.what) => copy(faceKey(what, methodOf(n, when)));
  const dice = dayDice(self, when);
  const tipLine = value => { const line = text(value, 't-body'); line.setAttribute('aria-live', 'polite'); return line; };

  function mount(parent, onPick) {
    const stage = text('', 'talk-dice__stage', 'div'); parent.appendChild(stage);
    const tip = tipLine(copy('tool.tip'));
    const roll = button(copy('tool.roll'), () => throwDice(), 'roll', 'btn btn--primary');
    // The button above is the control; the tray is a second place to tap, so it stays out of the reading order.
    const tray = text('', 'talk-dice__tray', 'div'); tray.setAttribute('aria-hidden', 'true');
    tray.setAttribute('data-talk-action', 'tray');
    const thrown = [dieArt(0), dieArt(5)];
    thrown.forEach((die, i) => tray.appendChild(waiting(die, i)));
    const skip = button(copy('tool.skip'), () => choose(), 'toolSkip');
    stage.append(tip, roll, tray, skip);
    let busy = false;
    tray.addEventListener('click', () => throwDice());

    async function throwDice() {
      if (busy) return;
      busy = true; roll.disabled = true; unlockSound(); skip.remove(); tip.textContent = copy('tool.rolling');
      if (!calm()) {
        thrown.forEach((die, i) => { die.parentNode.className = ''; die.setAttribute('style', `--d:${i * 140}ms`); die.setAttribute('data-rolling', ''); });
        for (let k = 0; k < 8; k++) { await wait(110); thrown.forEach((die, i) => pips(die, (k * (i ? 5 : 7) + i * 2 + 1) % 6)); }
      }
      thrown.forEach((die, i) => pips(die, dice[i]));
      if (stage.isConnected !== false) effect(SOUND_HZ.die);
      await wait(620); choose();
    }
    function choose() {
      busy = true;
      // Left the screen in the middle of a roll: nothing to draw.
      if (stage.isConnected === false) return;
      stage.textContent = '';
      const line = tipLine(copy('tool.two')), row = text('', 'talk-dice__keep', 'div');
      let kept = null;
      const keep = button(copy('tool.keep'), () => onPick(kept), 'keep', 'btn btn--primary');
      const choices = dice.map((n, i) => {
        const choice = button('', () => {
          kept = n; line.textContent = copy('tool.chosen');
          choices.forEach((other, i) => other.setAttribute('aria-pressed', String(dice[i] === n)));
          if (keep.parentNode !== stage) stage.appendChild(keep);
          keep.scrollIntoView?.({ block: 'nearest' });
        }, `die-${n}`, 'talk__choice');
        choice.setAttribute('aria-pressed', 'false');
        choice.append(waiting(dieArt(n), i), text(method(n), '', 'span')); row.appendChild(choice);
        return choice;
      });
      stage.append(line, row);
      choices[0].focus?.({ preventScroll: true });
      stage.scrollIntoView?.({ block: 'nearest' });
    }
  }

  /** The finished tool: the kept die with its method. */
  function picked(n) {
    const box = text('', 'talk-dice__kept', 'div'); box.setAttribute('role', 'img');
    // In the conversation above a result, the method is the one of the first round's worry.
    const face = method(n, talk()?.past?.[0]?.what);
    box.setAttribute('aria-label', copy('tool.keptAria', { n: n + 1, face }));
    box.append(dieArt(n), text(face, '', 'b'));
    return box;
  }

  /** Both dice of the day with the kept one large, and its method under them. */
  function resultArt(n, what) {
    const art = text('', 'talk-dice__result', 'div'); art.setAttribute('role', 'img');
    art.setAttribute('aria-label', copy('tool.keptAria', { n: n + 1, face: method(n, what) }));
    const pair = text('', 'talk-dice__pair', 'div');
    // The kept die always comes first.
    for (const face of [n, ...dice.filter(other => other !== n)]) {
      const die = dieArt(face);
      if (face !== n) { pair.appendChild(die); continue; }
      die.setAttribute('data-kept', ''); pair.appendChild(rock(die));
    }
    art.append(pair, text(method(n, what), '', 'b'));
    return art;
  }

  const say = (key, vars) => (typeof pack[key] === 'string' ? copy(key, vars) : null);
  let day;   // read once, when a result is first drawn

  function result(answers, n) {
    day ??= workDay(person, when);
    // Every sentence follows the worry and the method on the kept die (approved page 2, items 16-20); the
    // big answer also follows the day's saju value and the folded tone the distance. No worry, no sentence.
    const worry = WORRIES.includes(answers.what) ? answers.what : null;
    const of = part => (worry ? say(`${part}.${worry}.${methodOf(n, when)}`) : null);
    const words = (key, vars) => {
      if (!key.startsWith('result.answer.')) return say(key, vars);
      const lead = say(`lead.${key.slice('result.answer.'.length)}`), rest = of('answer');
      return lead && rest ? `${lead} ${rest}` : null;
    };
    const sides = worry && duo([[say('result.duo.mine.title'), of('mine')], [say('result.duo.ask.title'), of('ask')]]);
    const band = nearness(answers.dist);
    const fold = [of('reason'), worry && band && say(`tone.${band}.${dayTurn(when)}`)].filter(Boolean).join(' ');
    const job = of('job');
    const card = workResultCard({ say: words, day, art: resultArt(n, answers.what),
      topic: sides ? resultSection(say('result.duo.title'), [sides]) : null,
      todo: { title: say('result.todo.title'), tag: say('result.todo.tag'), job },
      fold: { title: say('result.fold.title'), lines: [fold || null] } });
    addCopy(card, say('result.todo.button'), job);
    return { controls: true, node: card };
  }

  const options = (step, values) => values.map(value => ({ value, label: copy(`${step}.${value}.label`) }));
  const play = {
    id: 'collab', title: copy('title'), tag: copy('tag'), asked: copy('asked'), opening: sajuGreeting(pack, person, when),
    skipReply: '', worry: 'what',
    steps: [
      { id: 'dist', kind: 'dist', question: copy('question.dist'), min: 1, max: 5, initial: 3,
        ends: [0, 1, 2].map(n => copy(`dist.end.${n}`)), valueText: v => copy(`dist.level.${v}`), ok: copy('dist.ok'),
        who: [copy('dist.me'), copy('dist.them'), 'block'],
        say: v => copy(`dist.level.${v}`), reply: v => copy(`dist.reply.${nearness(v)}`) },
      { id: 'what', kind: 'row', question: copy('question.what'), again: copy('again.what'), options: options('what', WORRIES),
        say: value => copy(`what.${value}.say`), reply: value => copy(`what.${value}.reply`) },
    ],
    tool: { values: FACES, question: copy('tool.question'), auto: () => dice[0], mount, picked, art: resultArt },
    result,
  };
  const root = mountTalk({ body, play, frame, when, self, onBack });
  if (root) { const style = document.createElement('style'); style.textContent = STYLES + PAIR_STYLES; root.appendChild(style); }
  return root;
}
