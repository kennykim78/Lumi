// Presentation chat with the slip shaker, on the shared frame (web/talkFrame.js).
import { mountTalk } from '../talkFrame.js';
import { WHO, WORRIES, WHEN, READY, SLIPS, presentPackReady, presentKey, presentSet, presentModel, autoSlip, daySticks } from '../presentTalk.js';
import { text, button, scoreBars, TALK_WOOD } from '../ui/talkQuestions.js';
import { selfStamp, stampOf } from '../selfStamp.js';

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
const STYLES = `
.talk-slip { ${TALK_WOOD} --talk-stick:linear-gradient(90deg, var(--talk-wood), var(--talk-wood-light) 50%, var(--talk-wood)); --talk-sand:var(--talk-obj-sand); }
.talk-slip__stage { display:flex; flex-direction:column; align-items:center; gap:14px; text-align:center; }
.talk-slip__stage > .btn { align-self:stretch; }
.talk .talk-slip__jar { position:relative; width:190px; max-width:100%; height:236px; border:0; background:none; padding:0; touch-action:pan-y; }
.talk-slip__body { position:absolute; left:0; right:0; bottom:0; height:150px; display:grid; place-items:center; border:1px solid var(--talk-line); border-radius:18px 18px 54px 54px; background:linear-gradient(100deg, var(--talk-sand), var(--talk-obj-glass) 38%, var(--talk-sand) 72%, var(--talk-line)); color:var(--talk-ink); font-weight:600; }
.talk-slip__lip { position:absolute; left:-3px; right:-3px; bottom:140px; height:16px; border:1px solid var(--talk-line); border-radius:10px; background:var(--talk-sand); }
.talk-slip__sticks { position:absolute; left:18px; right:18px; top:0; height:120px; }
.talk-slip__sticks i { position:absolute; bottom:0; width:15px; height:96px; border:1px solid var(--talk-line); border-radius:7px 7px 0 0; background:var(--talk-stick); }
.talk-slip__dots { display:flex; gap:8px; }
.talk-slip__dots i { width:12px; height:12px; border:2px solid var(--token-mid-fg); border-radius:50%; }
.talk-slip__dots i[data-on="true"] { background:var(--token-mid-fg); }
.talk-slip__risen { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,3.5em),1fr)); gap:10px; width:100%; max-width:max(280px,17em); }
.talk .talk-slip__stick { display:flex; flex-direction:column; align-items:center; justify-content:space-between; min-height:176px; gap:8px; padding:12px 2px; border:1px solid var(--talk-line); border-radius:14px 14px 5px 5px; background:var(--talk-stick); color:var(--talk-ink); font-weight:600; font-variant-numeric:tabular-nums; }
.talk-slip__stick span:first-child { font-size:24px; line-height:30px; font-weight:bolder; }
.talk-slip__art { display:flex; align-items:center; justify-content:center; gap:16px; width:100%; min-width:0; }
.talk-slip__drawn { flex:none; min-width:46px; min-height:150px; padding:12px 3px 0; text-align:center; border:1px solid var(--talk-line); border-radius:14px 14px 4px 4px; background:var(--talk-stick); color:var(--talk-ink); font-size:17px; font-weight:600; }
.talk-slip__paper { flex:0 1 200px; min-width:0; text-align:center; border:1px solid var(--talk-line); border-radius:6px; background:var(--talk-obj-paper); color:var(--talk-ink); }
.talk .talk-slip__paper p { display:grid; place-items:center; min-height:62px; padding:14px; font-size:17px; line-height:26px; font-weight:600; transform-origin:top; }
.talk .talk-slip__paper p:first-child { min-height:44px; padding:8px; border-bottom:1px dashed var(--talk-line); font-size:14px; line-height:22px; }
@media (max-width:300px) {
  .talk-slip__art { gap:8px; }
  .talk-slip__drawn { min-width:38px; font-size:15px; }
  .talk .talk-slip__paper p { padding:10px; font-size:15px; line-height:24px; }
}
@keyframes talk-jar { 15% { transform:translateX(-14px) rotate(-8deg); } 35% { transform:translateX(13px) rotate(8deg); } 55% { transform:translateX(-9px) rotate(-6deg); } 75% { transform:translateX(7px) rotate(4deg); } }
@keyframes talk-rise { from { opacity:0; transform:translateY(90px); } }
@keyframes talk-unfold { from { transform:perspective(700px) rotateX(-92deg); } }
@media (prefers-reduced-motion:no-preference) {
  .talk-slip__jar[data-shaking="true"] { animation:talk-jar 520ms ease-in-out; }
  .talk-slip__stick { animation:talk-rise 520ms ease-out both; }
  .talk[data-talk-motion="in"] .talk-slip__paper p:last-child { animation:talk-unfold 620ms 300ms ease-out both; }
}
`;

const calm = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true;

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
    slip.append(text(copy('tool.stick', { num: n }), 'talk-slip__drawn', 'div'), paper);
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
    const sticks = text('', 'talk-slip__sticks', 'span'); sticks.setAttribute('aria-hidden', 'true');
    const rods = Array.from({ length: 8 }, () => sticks.appendChild(document.createElement('i')));
    jar.append(sticks, text(copy('tool.jar'), 'talk-slip__body', 'span'), text('', 'talk-slip__lip', 'span'));
    const dots = text('', 'talk-slip__dots', 'div'); dots.setAttribute('aria-hidden', 'true');
    const marks = [0, 1, 2].map(() => dots.appendChild(document.createElement('i')));
    const skip = button(copy('tool.skip'), () => rise(), 'toolSkip');
    stage.append(jar, dots, tip, skip);
    parent.appendChild(stage);

    let count = 0, startX = null, swiped = false;
    const mix = () => rods.forEach((rod, i) => {
      rod.style.left = `${((i * 3 + count * 5) % 8) * 12}%`;
      rod.style.transform = `translateY(${((i * 7 + count * 11) % 5) * -5 + 6}px) rotate(${((i * 5 + count * 3) % 5 - 2) * 3}deg)`;
    });
    mix();
    function shake() {
      if (count >= 3) return;
      count += 1; mix(); marks[count - 1].setAttribute('data-on', 'true');
      jar.setAttribute('data-shaking', 'false'); void jar.offsetWidth; jar.setAttribute('data-shaking', 'true');
      if (!calm()) globalThis.navigator?.vibrate?.(30);
      tip.textContent = copy(`tool.shake.${count}`);
      if (count === 3) rise();
    }
    jar.addEventListener('pointerdown', event => { startX = event.clientX; swiped = false; jar.setPointerCapture?.(event.pointerId); });
    jar.addEventListener('pointermove', event => {
      if (startX === null || Math.abs(event.clientX - startX) <= 34) return;
      startX = event.clientX; swiped = true; shake();
    });
    // The click that ends a swipe arrives right after pointerup; a later keyboard press must still count.
    for (const type of ['pointerup', 'pointercancel']) jar.addEventListener(type, () => { startX = null; setTimeout(() => { swiped = false; }, 0); });

    function rise() {
      for (const node of [jar, dots, skip]) node.remove();
      tip.textContent = copy('tool.pick');
      const risen = text('', 'talk-slip__risen', 'div');
      for (const n of daySticks(person.birth, when)) {
        const stick = button('', () => onPick(n), `slip-${n}`, 'talk-slip__stick');
        stick.append(text(copy('tool.stick', { num: n }), '', 'span'), text(copy('tool.draw'), '', 'span'));
        risen.appendChild(stick);
      }
      stage.appendChild(risen);
      risen.querySelector('button')?.focus({ preventScroll: true });
      risen.scrollIntoView?.({ block: 'nearest' });
    }
  }

  function result(answers, n) {
    const model = presentModel(answers, daily);
    const say = key => copy(presentKey(key, when));
    const blocks = [{ k: 'answer', title: copy('head.answer'), parts: [say(model.answer)] }];
    if (model.bars.length) {
      const bars = scoreBars(model.bars.map(row => ({ label: copy(`slot.${row.slot}`), score: row.score, best: row.best, scoreText: copy('slot.score', { score: row.score }) })));
      blocks.push({ k: 'why', title: copy('head.why'), parts: [bars, say(model.best),
        ...(model.reason ? [say(model.reason)] : []), say(model.rest), copy('scoreSeed')] });
    }
    if (model.word) blocks.push({ k: 'word', title: copy('head.word'), parts: model.word.map(say) });
    blocks.push({ k: 'use', title: copy('head.use'), parts: [copy('slipLead', { slip: copy(`slip.${n}.text`) }), copy(`slip.${n}.${model.use}`)] });
    blocks.push({ k: 'todo', title: copy('head.todo'), parts: [say(model.todo)] });
    return { why: model.why && copy(model.why), fixed: copy('fixed'), blocks };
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
