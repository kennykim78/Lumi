import { t } from '../i18nClient.js';
import { readAction, setScene } from '../actionStore.js';
import { FRIEND_KINDS, GUESS, diceFaces, friendPackReady, friendRules, friendScore, restoreFriend, throwDice } from '../friendTalk.js';
import { balance, identities } from '../pairGroupResult.js';
import { ensureV2Styles } from './v2-skeleton-bits.js';
import { Mascot } from '../ui/mascot.js';

// The mock's bubbles, two dice and stacked result; all colors use existing tokens.
const STYLES = `
.v2-friend-talk { display:flex; flex-direction:column; gap:16px; min-width:0; color:var(--color-text); overflow-wrap:anywhere; }
.v2-friend-talk *, .v2-friend-talk *::before { box-sizing:border-box; }
.v2-friend-talk [hidden] { display:none !important; }
.v2-friend-talk p { margin:0; line-height:1.6; }
.v2-friend-talk button, .v2-friend-talk a, .v2-friend-talk input { min-height:44px; min-width:44px; font:inherit; }
.v2-friend-talk button { white-space:normal; cursor:pointer; }
.v2-friend-talk :focus-visible { outline:2px solid var(--color-primary); outline-offset:3px; }
.v2-friend-talk__bar { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; }
.v2-friend-talk__history, .v2-friend-talk__active, .v2-friend-talk__choices, .v2-friend-talk__result { display:flex; flex-direction:column; gap:12px; min-width:0; }
.v2-friend-talk__bubble { display:flex; align-items:flex-start; gap:8px; }
.v2-friend-talk__bubble svg { flex-shrink:0; }
.v2-friend-talk__bubble p, .v2-friend-talk__bubble h3, .v2-friend-talk__answer { margin:0; border:1px solid var(--color-border); border-radius:18px; padding:12px 14px; background:var(--color-surface); }
.v2-friend-talk__answer { align-self:flex-end; max-width:90%; background:var(--color-surface-alt); }
.v2-friend-talk__choice { display:flex; flex-direction:column; gap:4px; padding:14px; text-align:left; color:var(--color-text); border:1px solid var(--color-border); border-radius:16px; background:var(--color-surface); }
.v2-friend-talk [aria-pressed="true"] { outline:2px solid var(--color-primary); background:var(--color-surface-alt); }
.v2-friend-talk__slider { width:100%; accent-color:var(--color-primary); }
.v2-friend-talk__ends { display:flex; justify-content:space-between; gap:8px; font-size:12px; }
.v2-friend-talk__dice { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
.v2-friend-talk__die { align-items:center; justify-content:center; min-height:128px !important; text-align:center; }
.v2-friend-talk__pip { display:grid; grid-template-columns:repeat(3,6px); grid-template-rows:repeat(3,6px); gap:4px; padding:10px; border:1px solid var(--color-border); border-radius:10px; }
.v2-friend-talk__pip i { width:6px; height:6px; border-radius:50%; background:var(--color-primary); }
.v2-friend-talk__block { padding:18px 14px; border:1px solid var(--color-border); border-radius:20px; background:var(--color-surface); }
.v2-friend-talk__block h3 { margin:0 0 10px; font-size:16px; }
.v2-friend-talk__ring { display:grid; place-items:center; margin:0 auto 14px; width:112px; height:112px; border-radius:50%; }
.v2-friend-talk__ring strong { display:grid; place-items:center; width:92px; height:92px; border-radius:50%; background:var(--color-surface); font-size:32px; }
.v2-friend-talk__note { font-size:13px; color:var(--color-text-secondary); }
`;
const UI_KEYS = {
  yes: 'v2friendtalk.yes', no: 'v2friendtalk.no', unsure: 'v2friendtalk.unsure',
  aToB: 'v2friendtalk.aToB', bToA: 'v2friendtalk.bToA',
  sliderMe: 'v2friendtalk.sliderMe', sliderEven: 'v2friendtalk.sliderEven', sliderFriend: 'v2friendtalk.sliderFriend',
};
const text = (value, cls = 't-body', tag = 'p') => {
  const el = document.createElement(tag); el.className = cls; el.textContent = value; return el;
};
function button(value, action, id, cls = 'btn btn--ghost') {
  const el = text(value, cls, 'button'); el.type = 'button';
  if (id) el.setAttribute('data-friend-action', id);
  el.addEventListener('click', () => { if (!el.disabled) action(); });
  return el;
}

/** Only local scene fields are written. Pack is loaded by the gated caller. */
export function mountFriendTalk({ body, steps, paired, labels, pairId, when, self, scene, onLegacy, resultExtras, pack }) {
  if (!friendPackReady(pack)) {
    body.appendChild(text(t('v2friendtalk.unavailable'), 't-body'));
    onLegacy(); return null;
  }
  ensureV2Styles();
  let state = restoreFriend(readAction('couple', when, pairId, self).talk);
  // Stored dice are presentation data, never an authority over the daily seeded pair.
  if (state.dice) state.dice = throwDice(pairId, when);
  const root = text('', 'v2-friend-talk', 'section');
  const style = document.createElement('style'); style.textContent = STYLES; root.appendChild(style);
  const bar = text('', 'v2-friend-talk__bar', 'div');
  bar.appendChild(text(t('v2friendtalk.title'), 't-h2', 'h2'));
  const now = button(t('v2friendtalk.seeNow'), () => finish(), 'seeNow'); bar.appendChild(now); root.appendChild(bar);
  const history = text('', 'v2-friend-talk__history', 'div'); root.appendChild(history);
  const active = text('', 'v2-friend-talk__active', 'div'); root.appendChild(active);
  root.appendChild(button(t('v2friendtalk.legacy'), () => {
    root.hidden = true;
    const tool = readAction('couple', when, pairId, self).tool;
    scene.rolled = tool?.rolled === true; scene.revealed = tool?.revealed === true;
    onLegacy();
    // This button is gone with the chat: keep keyboard focus on the screen it opened.
    const heading = Array.from(body.querySelectorAll('.v2-today-result__heading')).find(el => !el.closest?.('[hidden]'));
    if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true }); }
  }, 'legacy'));
  body.appendChild(root);
  const copy = (key, values = {}) => {
    if (typeof pack?.[key] !== 'string') throw new Error(`friendTalk: missing sentence ${key}`);
    return pack[key].replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(values, name) ? String(values[name]) : match);
  };
  const save = (rolled = false) => {
    const record = readAction('couple', when, pairId, self);
    setScene('couple', when, { talk: { ...state }, ...(rolled ? { tool: { ...record.tool, rolled: true } } : {}) }, pairId, self);
  };
  // `motion` names what the tap made new (CSS in v2-couple.css). Skip, see-now and resume pass none.
  function advance(step, patch = {}, motion) { state = { ...state, ...patch, step }; save(); paint(true, motion); }
  function roll() { state.dice = throwDice(pairId, when); state.keep ??= 0; save(true); }
  function finish(motion) { roll(); advance('result', {}, motion); }
  const bubble = (value, parent = history, question = false) => {
    const node = text('', 'v2-friend-talk__bubble', 'div');
    node.appendChild(Mascot({ kind: 'moon', size: 32, label: t('v2talk.yeona') }));
    node.appendChild(text(value, question ? 't-h2' : 't-body', question ? 'h3' : 'p')); parent.appendChild(node);
  };
  const answer = value => history.appendChild(text(value, 'v2-friend-talk__answer'));
  function block(key, title) {
    const el = text('', 'v2-friend-talk__block', 'section'); el.setAttribute('data-friend-block', key);
    if (title) el.appendChild(text(title, 't-h2', 'h3'));
    return el;
  }
  function result(model) {
    const score = friendScore(paired), result = text('', 'v2-friend-talk__result v2-relationship-result', 'div');
    const head = block('score', t('v2friendtalk.result'));
    if (score.value !== null) {
      const ring = text('', 'v2-friend-talk__ring', 'div');
      ring.style.background = `conic-gradient(var(--color-primary) ${score.value}%, var(--color-border) 0)`;
      ring.setAttribute('role', 'img'); ring.setAttribute('aria-label', t('v2friendtalk.score', { score: score.value }));
      ring.appendChild(text(String(score.value), '', 'strong')); head.appendChild(ring);
    }
    head.appendChild(text(copy(model.meaning)));
    head.appendChild(text(copy(score.value === null ? 'scoreUnknown' : 'scoreNote', { score: score.value }), 'v2-friend-talk__note'));
    result.appendChild(head);
    const talk = block('talk', t('v2friendtalk.talkTitle')); talk.appendChild(text(copy(model.talkLine)));
    if (state.kind === null || state.talk === null || state.guess === null) {
      talk.appendChild(text(copy('nudge')));
      talk.appendChild(button(t('v2friendtalk.talkNow'), () => advance('kind', {}, 'ask'), 'talkNow'));
    }
    result.appendChild(talk);
    for (const direction of model.order) {
      const row = steps.find(row => row.step === (direction === 'aToB' ? 'tension' : 'flow'));
      if (!row) continue;
      const el = block(direction, t(UI_KEYS[direction]));
      el.appendChild(text(row.body));
      if (direction === 'bToA' && state.guess === 'no') el.appendChild(text(copy('disagree')));
      result.appendChild(el);
    }
    const match = block('match', t('v2friendtalk.match'));
    const bars = balance(paired, labels, steps.find(row => row.step === 'attract')?.body);
    if (bars) match.appendChild(bars);
    match.appendChild(identities([[paired.a, labels.me], [paired.b, labels.them]].map(([trace, nickname]) => ({ nickname, zodiac: trace?.calendar?.pillars?.year?.branch }))));
    result.appendChild(match);
    const kept = block('kept', t('v2friendtalk.kept'));
    kept.appendChild(text(copy(diceFaces(state.kind, paired)[state.dice[state.keep ?? 0]])));
    kept.appendChild(text(copy(model.faceWhy), 'v2-friend-talk__note')); result.appendChild(kept);
    const messages = block('messages', t('v2friendtalk.messages'));
    const status = text('', 'v2-friend-talk__note'); status.setAttribute('role', 'status');
    for (const index of [0, 1, 2]) {
      // Nameless friend: the label is the placeholder, so the sentence must not address it.
      const message = labels.them === t('v2steps.namePlaceholder')
        ? copy(`msgPlain.${index}`) : copy(`msg.${index}`, { name: labels.them });
      messages.appendChild(button(message, async () => {
        try {
          await globalThis.navigator.clipboard.writeText(message);
          state.msg = index; save(); status.textContent = t('v2friendtalk.copied');
        } catch { status.textContent = t('v2friendtalk.copyFailed'); }
      }, `msg-${index}`, 'v2-friend-talk__choice'));
    }
    messages.appendChild(status); result.appendChild(messages); active.appendChild(result);
    for (const extra of resultExtras?.() || []) if (extra) active.appendChild(extra);
    const group = text(t('v2friendtalk.toGroup'), 'btn btn--ghost', 'a'); group.setAttribute('href', '#/party'); active.appendChild(group);
  }
  function paint(focus = false, motion = 'none') {
    root.setAttribute('data-friend-motion', motion);
    history.textContent = ''; active.textContent = ''; root.setAttribute('data-friend-step', state.step);
    now.hidden = state.step === 'result';
    const model = friendRules(state, paired);
    if (state.step === 'result') {
      if (!state.dice || state.keep === null) roll();
      result(model);
    } else {
      if (state.kind) { answer(copy(`kind.${state.kind}.label`)); bubble(copy(`kind.${state.kind}.echo`)); }
      if (state.talk !== null && state.step !== 'talk') { answer(copy(`talk.${state.talk}.label`)); bubble(copy(`talk.${state.talk}.reply`)); }
      if (state.guess && !['kind', 'talk', 'guess'].includes(state.step)) { answer(t(UI_KEYS[state.guess])); bubble(copy(model.guessReply)); }
      bubble(copy(`question.${state.step}`), active, true);
      if (state.step === 'kind') {
        for (const kind of FRIEND_KINDS) {
          const choice = button(copy(`kind.${kind}.label`), () => advance('talk', { kind }, 'say'), kind, 'v2-friend-talk__choice');
          choice.appendChild(text(copy(`kind.${kind}.sub`), 'v2-friend-talk__note', 'span')); active.appendChild(choice);
        }
      } else if (state.step === 'talk') {
        const input = document.createElement('input'); input.type = 'range'; input.min = '0'; input.max = '4'; input.step = '1';
        input.value = String(state.talk ?? 2); input.className = 'v2-friend-talk__slider'; input.setAttribute('aria-label', copy('question.talk'));
        const output = text(copy(`talk.${input.value}.label`), 't-body', 'output');
        input.setAttribute('aria-valuetext', output.textContent);
        input.addEventListener('input', () => { state.talk = Number(input.value); save(); output.textContent = copy(`talk.${state.talk}.label`); input.setAttribute('aria-valuetext', output.textContent); });
        const ends = text('', 'v2-friend-talk__ends', 'div');
        for (const key of ['sliderMe', 'sliderEven', 'sliderFriend']) ends.appendChild(text(t(UI_KEYS[key]), '', 'span'));
        active.append(input, ends, output, button(t('v2friendtalk.ok'), () => advance('guess', { talk: Number(input.value) }, 'say'), 'ok', 'btn btn--primary'));
      } else if (state.step === 'guess') {
        active.appendChild(text(copy(model.guess)));
        for (const guess of GUESS) active.appendChild(button(t(UI_KEYS[guess]), () => advance('dice', { guess }, 'say'), guess));
      } else if (state.step === 'dice') {
        active.appendChild(text(t('v2friendtalk.diceNote')));
        active.appendChild(button(t('v2friendtalk.throw'), () => { roll(); advance('keep', {}, 'roll'); }, 'throw', 'btn btn--primary'));
      } else if (state.step === 'keep') {
        const dice = text('', 'v2-friend-talk__dice', 'div'); dice.setAttribute('role', 'group'); dice.setAttribute('aria-label', t('v2friendtalk.keep'));
        state.dice.forEach((face, index) => {
          const choice = button('', () => advance('keep', { keep: index }, 'keep'), `keep-${index}`, 'v2-friend-talk__choice v2-friend-talk__die');
          choice.setAttribute('aria-pressed', String(state.keep === index));
          const pips = text('', 'v2-friend-talk__pip', 'span'); pips.setAttribute('aria-hidden', 'true');
          for (const position of [[5], [1,9], [1,5,9], [1,3,7,9], [1,3,5,7,9], [1,3,4,6,7,9]][face]) {
            const pip = document.createElement('i'); pip.style.gridArea = `${Math.ceil(position / 3)} / ${(position - 1) % 3 + 1}`; pips.appendChild(pip);
          }
          choice.append(pips, text(copy(diceFaces(state.kind, paired)[face]))); dice.appendChild(choice);
        });
        active.append(dice, text(t('v2friendtalk.oncePerDay'), 'v2-friend-talk__note'), button(t('v2friendtalk.keepOk'), () => finish('result'), 'keepOk', 'btn btn--primary'));
      }
      const next = { kind: 'talk', talk: 'guess', guess: 'dice' }[state.step];
      active.appendChild(button(t('v2friendtalk.skip'), () => next ? advance(next, { [state.step]: null }) : finish(), 'skip'));
    }
    if (focus) { const heading = active.querySelector('.t-h2'); if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true }); } }
  }
  // Coming from the birth date button, that button is gone by now: move focus into the chat.
  paint(document.activeElement === document.body);
  return root;
}
