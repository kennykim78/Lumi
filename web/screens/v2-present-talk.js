// Presentation chat with the slip shaker, on the shared frame (web/talkFrame.js). The result is the
// company card of the 2026-12-24 00:40 mock, tab 발표 (ui/workResultBlocks.js).
import { buzz } from '../sound.js';
import { mountTalk } from '../talkFrame.js';
import { WHO, WORRIES, WHEN, READY, SLIPS, presentPackReady, presentKey, presentSet, presentModel, autoSlip, daySticks, SLIP_TAGS } from '../presentTalk.js';
import { todoSide } from '../todayTalk.js';
import { text, button, TALK_WOOD, slipJar, ART_ROCK } from '../ui/talkQuestions.js';
import { selfStamp, stampOf } from '../selfStamp.js';
import { workDay, workResultCard, resultSection } from '../ui/workResultBlocks.js';
import { prepSteps } from '../ui/charts.js';

const WORRY_ICONS = {
  stuck: 'M5 7h22v14H15l-6 5v-5H5ZM11 14h.1M16 14h.1M21 14h.1',
  ask: 'M5 7h22v14H15l-6 5v-5H5ZM13.5 12a2.6 2.6 0 1 1 3.4 2.5c-.6.2-.9.6-.9 1.2M16 18.4h.1',
  clock: 'M5 16a11 11 0 1 0 22 0a11 11 0 1 0-22 0M16 9v7l5 3',
};
const WHEN_ICONS = {
  soon: 'M6 17a10 10 0 1 0 20 0a10 10 0 1 0-20 0M16 17v-5M12 4h8M16 4v3',
  am: 'M4 23h24M9 23a7 7 0 0 1 14 0M16 6v5M6 13l3 3M26 13l-3 3',
  pm: 'M10 16a6 6 0 1 0 12 0a6 6 0 1 0-12 0M16 4v3M16 25v3M4 16h3M25 16h3M8 8l2 2M22 22l2 2M24 8l-2 2M10 22l-2 2',
  eve: 'M24 19A10 10 0 1 1 13 7a8 8 0 0 0 11 12Z',
};

// Wood, jar and paper of the approved mock, mixed from existing tokens (TALK_WOOD); no new colours.
const STYLES = `${ART_ROCK}
.talk-slip { ${TALK_WOOD} --talk-stick:linear-gradient(90deg, var(--talk-wood), var(--talk-wood-light) 50%, var(--talk-wood)); }
.talk-slip__stage { display:flex; flex-direction:column; align-items:center; gap:14px; text-align:center; }
.talk-slip__stage > .btn { align-self:stretch; }
.talk .talk-slip__jar { position:relative; width:190px; max-width:100%; height:236px; border:0; background:none; padding:0; touch-action:pan-y; }
.talk-slip__jar > span, .talk-slip__jar svg { display:block; width:100%; height:100%; }
.talk-slip__dots { display:flex; gap:8px; }
.talk-slip__dots i { width:12px; height:12px; border:2px solid var(--token-mid-fg); border-radius:50%; }
.talk-slip__dots i[data-on="true"] { background:var(--token-mid-fg); }
.talk-slip__risen { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,3.5em),1fr)); gap:10px; width:100%; max-width:max(280px,17em); }
.talk .talk-slip__stick { display:flex; flex-direction:column; align-items:center; justify-content:space-between; min-height:176px; gap:8px; padding:12px 2px; border:1px solid var(--talk-line); border-radius:14px 14px 5px 5px; background:var(--talk-stick); color:var(--talk-ink); font-weight:600; font-variant-numeric:tabular-nums; }
.talk-slip__stick span:first-child { font-size:24px; line-height:30px; font-weight:bolder; }
.talk-slip__art { display:flex; align-items:center; justify-content:center; gap:10px; width:100%; max-width:298px; min-width:0; margin-inline:auto; }
.talk-slip__rock { flex:0 0 100px; width:100px; height:124px; }
.talk-slip__rock svg { display:block; width:100%; height:100%; }
.talk-slip__drawn { flex:none; min-width:38px; min-height:150px; padding:12px 3px 0; text-align:center; border:1px solid var(--talk-line); border-radius:14px 14px 4px 4px; background:var(--talk-stick); color:var(--talk-ink); font-size:15px; font-weight:600; }
.talk-slip__paper { flex:1; min-width:0; text-align:center; border:1px solid var(--talk-line); border-radius:6px; background:var(--talk-obj-paper); color:var(--talk-ink); }
.talk .talk-slip__paper p { display:grid; place-items:center; min-height:62px; padding:10px 8px; font-size:15px; line-height:24px; font-weight:600; transform-origin:top; }
.talk .talk-slip__paper p:first-child { min-height:44px; padding:8px; border-bottom:1px dashed var(--talk-line); font-size:14px; line-height:22px; }
@media (max-width:300px) {
  .talk-slip__art { gap:6px; }
  .talk-slip__rock { flex-basis:64px; width:64px; height:80px; }
}
/* The picked slip on the result card, at the sizes of the mock row. */
.talk-res .talk-slip__art { max-width:none; padding:4px 2px 8px; }
.talk-res .talk-slip__rock { flex-basis:92px; width:92px; height:115px; }
.talk .talk-res .talk-slip__paper p:first-child { min-height:0; padding:10px 8px; }
@media (max-width:340px) {
  .talk-res .talk-slip__art { gap:7px; }
  .talk-res .talk-slip__rock { flex-basis:78px; width:78px; height:97px; }
}
@keyframes talk-jar { 15% { transform:translateX(-16px) rotate(-8deg); } 35% { transform:translateX(15px) rotate(8deg); } 55% { transform:translateX(-11px) rotate(-6deg); } 75% { transform:translateX(9px) rotate(4deg); } }
@keyframes talk-rise { from { opacity:0; transform:translateY(110px); } 60% { opacity:1; } }
@keyframes talk-unfold { from { transform:perspective(700px) rotateX(-92deg); } }
/* Idle tool motion, Kenny 12-24 09:47 (order 09:49 item 2): the jar stops rocking while it shakes; the
   risen sticks lift 3px after they are up, each from its own moment. */
@keyframes talk-slip-lift { 0%,100% { translate:0 0; } 50% { translate:0 -3px; } }
  .talk-slip__jar[data-shaking="true"] { animation:talk-jar 520ms ease-in-out; }
  .talk-slip__jar[data-shaking="true"] .art-rock { animation:none; }
  .talk-slip__stick { animation:talk-rise 520ms cubic-bezier(.2,.9,.3,1.15) both, talk-slip-lift 3.6s ease-in-out 520ms infinite; }
  .talk-slip__stick:nth-child(2) { animation-delay:110ms, 1.72s; }
  .talk-slip__stick:nth-child(3) { animation-delay:220ms, 2.92s; }
  .talk[data-talk-motion="in"] .talk-slip__drawn { animation:talk-stickin 380ms ease-out both; }
  .talk[data-talk-motion="in"] .talk-slip__paper p:last-child { animation:talk-unfold 620ms 380ms cubic-bezier(.3,.8,.3,1) both; }
  .talk[data-talk-motion="in"] .talk__act > .talk-slip__stage ~ [data-talk-action="meaning"] { animation:talk-in 240ms 1050ms ease-out both; }
@keyframes talk-stickin { from { opacity:0; transform:translateY(40px); } }
`;


/**
 * pack = content/ko/_talk/present-talk.json · frame = content/ko/_talk/frame-talk.json
 * daily = generateDaily(person, when, fortunePack), the same numbers as the today screen.
 * Returns null when no play is offered (vi, or an incomplete pack).
 */
export function mountPresentTalk({ body, person, when, daily, pack, frame, onBack }) {
  if (!presentPackReady(pack)) return null;
  const copy = (key, values = {}) => {
    if (typeof pack[key] !== 'string') throw new Error(`presentTalk: missing sentence ${key}`);
    return pack[key].replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(values, name) ? String(values[name]) : match);
  };
  const set = `set.${presentSet(when)}`;
  const choices = (id, kind, values, label, icons) => ({
    id, kind, question: copy(`${set}.question.${id}`),
    options: values.map(value => ({ value, label: label(value), icon: icons?.[value] })),
    say: label, reply: value => copy(`${set}.${id}.${value}.reply`),
  });

  function art(n) {
    const slip = text('', 'talk-slip talk-slip__art', 'div');
    slip.setAttribute('role', 'img'); slip.setAttribute('aria-label', `${copy('tool.art', { num: n })} ${copy(`slip.${n}.text`)}`);
    const paper = text('', 'talk-slip__paper', 'div');
    paper.append(text(copy('tool.paper', { num: n })), text(copy(`slip.${n}.text`)));
    const jar = text('', 'talk-slip__rock art-rock', 'div'); jar.appendChild(slipJar(copy('tool.jar')).svg);
    slip.append(jar, text(copy('tool.stick', { num: n }), 'talk-slip__drawn', 'div'), paper);
    return slip;
  }

  function styledArt(n) {
    const slip = art(n);
    const style = document.createElement('style'); style.textContent = STYLES; slip.appendChild(style);
    return slip;
  }

  function mountJar(parent, onPick) {
    const stage = text('', 'talk-slip talk-slip__stage', 'div');
    const style = document.createElement('style'); style.textContent = STYLES; stage.appendChild(style);
    const tip = text(copy('tool.shake.0')); tip.setAttribute('aria-live', 'polite');
    const jar = button('', () => { if (swiped) swiped = false; else shake(); }, 'jar', 'talk-slip__jar');
    jar.setAttribute('aria-label', copy('tool.shakeAria'));
    const drawing = slipJar(copy('tool.jar'));
    const rocking = text('', 'art-rock', 'span'); rocking.appendChild(drawing.svg); jar.appendChild(rocking);
    const dots = text('', 'talk-slip__dots', 'div'); dots.setAttribute('aria-hidden', 'true');
    const marks = [0, 1, 2].map(() => dots.appendChild(document.createElement('i')));
    const skip = button(copy('tool.skip'), () => rise(), 'toolSkip');
    stage.append(jar, dots, tip, skip);
    parent.appendChild(stage);

    let count = 0, startX = null, swiped = false, up = false;
    function shake() {
      if (count >= 3) return;
      count += 1; drawing.mix(count); marks[count - 1].setAttribute('data-on', 'true');
      jar.setAttribute('data-shaking', 'false'); void jar.offsetWidth; jar.setAttribute('data-shaking', 'true');
      buzz(30);
      tip.textContent = copy(`tool.shake.${count}`);
      // As the mock: the third shake is seen to its end before the sticks come up (at once without a browser).
      if (count === 3) { if (typeof jar.animate === 'function') setTimeout(rise, 500); else rise(); }
    }
    jar.addEventListener('pointerdown', event => { startX = event.clientX; swiped = false; jar.setPointerCapture?.(event.pointerId); });
    jar.addEventListener('pointermove', event => {
      if (startX === null || Math.abs(event.clientX - startX) <= 34) return;
      startX = event.clientX; swiped = true; shake();
    });
    // The click that ends a swipe arrives right after pointerup; a later keyboard press must still count.
    for (const type of ['pointerup', 'pointercancel']) jar.addEventListener(type, () => { startX = null; setTimeout(() => { swiped = false; }, 0); });

    // The shake is over: the jar waits for the next touch again.
    jar.addEventListener('animationend', event => { if (event.target === jar) jar.setAttribute('data-shaking', 'false'); });

    function rise() {
      if (up) return;   // the skip button during the third shake already brought them up
      up = true;
      for (const node of [jar, dots, skip]) node.remove();
      tip.textContent = copy('tool.pick');
      const risen = text('', 'talk-slip__risen', 'div');
      for (const n of daySticks(person.birth, when)) {
        const stick = button('', () => draw(stick, n), `slip-${n}`, 'talk-slip__stick');
        stick.append(text(copy('tool.stick', { num: n }), '', 'span'), text(copy('tool.draw'), '', 'span'));
        risen.appendChild(stick);
      }
      stage.appendChild(risen);
      risen.querySelector('button')?.focus({ preventScroll: true });
      risen.scrollIntoView?.({ block: 'nearest' });
    }

    // The mock's draw: the other sticks sink away, the chosen one comes up, then the slip opens.
    function draw(chosen, n) {
      if (typeof chosen.animate !== 'function') { onPick(n); return; }
      for (const stick of stage.querySelectorAll('button')) {
        stick.disabled = true;
        if (stick !== chosen) stick.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(90px)' }], { duration: 300, fill: 'forwards' });
      }
      chosen.animate([{ transform: 'none' }, { transform: 'translateY(-26px)' }, { transform: 'translateY(-18px)' }], { duration: 360, fill: 'forwards' });
      setTimeout(() => { if (stage.isConnected !== false) onPick(n); }, 400); // not after leaving the screen
    }
  }

  const say = (key, vars) => (Object.hasOwn(pack, key) ? copy(key, vars) : null);
  let day;   // read once, when a result is first drawn

  /** The mock draws the steps for one slip; other slips have no steps. In ten minutes, only one step. */
  function preparation(n, soon) {
    const steps = (soon ? [1] : [1, 2, 3])
      .map(i => ({ title: say(`prep.${n}.${i}.title`), text: say(`prep.${n}.${i}.text`) }))
      .filter(step => step.title && step.text);
    const title = say(`prep.${n}.title`);
    if (!title || !steps.length) return null;
    const list = text('', '', 'div'); list.innerHTML = prepSteps({ steps, ariaLabel: title });
    const note = say(`prep.${n}.note`);
    const section = resultSection(title, [list, note && text(note)]);
    section.setAttribute('data-talk-block', 'prep');
    return section;
  }

  function result(answers, n) {
    day ??= workDay(person, when);
    const model = presentModel(answers, daily);
    const line = key => copy(presentKey(key, when));
    // The card also asks with a turn suffix ('caution.3').
    // A low opening day answers with care too (approved P5 page, part 3).
    const answer = face => line(model.answer === 'answer.care' || face?.split('.')[0] === 'caution' ? 'answer.care'
      : `answer.${WHEN.includes(answers.when) ? answers.when : 'unknown'}`);
    // The head, the big answer and the unchanged line are sentences this chat already had.
    const words = (key, vars) => {
      if (key.startsWith('result.answer.')) return answer(key.slice('result.answer.'.length));
      if (key === 'result.head') return copy('head.answer');
      if (key === 'result.unchanged') return copy('fixed');
      return say(key, vars);
    };
    // The tag was drawn for one sentence only.
    const todo = presentKey(model.todo, when);
    // Without a birth date the card has no face: the answer keeps a box of its own.
    const noFace = day ? null : resultSection(copy('head.answer'), [text(answer(null))]);
    noFace?.setAttribute('data-talk-block', 'answer');
    const prep = preparation(n, answers.when === 'soon');
    // The slip's tag decides which side the chart sentences say first.
    const card = workResultCard({ say: words, day, side: todoSide(SLIP_TAGS[n]), art: styledArt(n), topic: noFace || prep,
      todo: { title: copy('head.todo'), tag: say(`tag.${todo}`), job: copy(todo) },
      fold: { title: copy('head.use'), lines: [copy(`slip.${n}.${model.use}`)] } });
    if (noFace) card.shareSentence = answer(null);
    const block = name => [...card.children].find(node => node.getAttribute('data-talk-block') === name);
    // There the answer box takes the topic place, so the steps and what follows them are put after it.
    if (noFace && prep) for (const node of [prep, block('why'), block('todo'), block('fold')]) if (node) card.appendChild(node);
    // The fold of the mock has a second box, for the worry.
    const worry = model.word && resultSection(copy('head.word'), [text(model.word.map(line).join(' '))]);
    const fold = block('fold');
    if (worry && fold) [...fold.children].at(-1).appendChild(worry);
    return { controls: true, node: card };
  }

  const opening = presentModel({}, daily).opening;
  const play = {
    id: 'present', title: copy('title'), tag: copy('tag'), asked: copy('asked'), skipReply: copy('skipReply'),
    opening: opening && copy(opening), worry: 'worry',
    steps: [
      choices('who', 'choice', WHO, value => copy(`${set}.who.${value}.label`)),
      { ...choices('worry', 'pics', WORRIES, value => copy(`${set}.worry.${value}.label`), WORRY_ICONS), again: copy('again.worry') },
      choices('when', 'days', WHEN, value => copy(`when.${value}.label`), WHEN_ICONS),
      { ...choices('ready', 'choice', READY, value => copy(`guess.${value}`)), skip: true },
    ],
    tool: {
      values: SLIPS, question: copy('tool.question'), auto: () => autoSlip(person.birth, when),
      art: styledArt, mount: mountJar,
      picked: n => {
        const stage = text('', 'talk-slip talk-slip__stage', 'div');
        stage.append(text(copy('tool.open', { num: n })), styledArt(n));
        return stage;
      },
    },
    result,
  };
  return mountTalk({ body, play, frame, when, onBack, self: person.birth ? stampOf(person, person.cal) : selfStamp() });
}
