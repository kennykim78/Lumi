// Shared chat frame: opening line, questions (with skip), a play tool, tone choice, result blocks,
// "read again with another worry", resume. Same chat shape as web/screens/v2-friend-talk.js.
// The whole conversation stays above the result; it is rebuilt from the saved state on every paint.
//
// mountTalk({ body, play, frame, when, self, face, pairId }) -> root | null (null: not offered / bad frame pack)
//   frame = content/ko/_talk/frame-talk.json · self = stampOf(person, person.cal)
//   play = { id, title, tag?, opening?, asked, skipReply, worry: stepId,
//     steps:[{ id, kind, question, again?, skip?, say(v), reply(v), options | slider fields }],  (ui/talkQuestions.js)
//     tool:{ values, question, auto(), mount(parent, onPick), picked(pick), art(pick) },   pick is fixed for the day
//     headless (the screen already shows back, title and tag) · onBack (the frame draws the back button)
//     result?(answers, pick) -> { why, fixed, blocks:[{ k, title, parts:[string|Node] }] } | { node, controls? } }
//   controls: a whole result also gets the tone choice and "read again" (not with play.reread false). Children of node: data-talk-fixed stays
//   on top, data-talk-block 'fold' stays at the bottom; a tone changes the last line only.
//   Without result() the chat ends at the finished tool: no "see now" and no "meaning" button.
//   Block k: 'answer' first, 'todo' after the others. Unanswered = undefined or null.
// Saved at readAction(face, when, pairId, self).progress.talk[play.id] (ids and values only). Not
// record.talk: the store does not return it for 'work', and friend chat replaces it on 'couple'.
// The caller checks the play pack; answers never change a score or a seed.
import { stillCharts } from './ui/chartMotion.js';
import { t, getLanguage } from './i18nClient.js';
import { readAction, setScene } from './actionStore.js';
import { readTalkTone, saveTalkTone } from './settingsStore.js';
import { TALK_TONES } from './todayTalk.js';
import { playSound } from './sound.js';
import { ensureV2Styles, backButton } from './screens/v2-skeleton-bits.js';
import { TALK_STYLES, text, button, bubble, mine, questionControls } from './ui/talkQuestions.js';
import { chatShareButton } from './screens/v2-share-button.js';

/** Plays exist in Korean only; Vietnamese screens offer none. */
export const talkOffered = (lang = getLanguage()) => lang === 'ko';

const FRAME_KEYS = ['toneQuestion', ...TALK_TONES.flatMap(tone => [`tone.${tone}.label`, `tone.${tone}.last`]),
  'meaning', 'will', 'willDone', 'again'];
export const framePackReady = pack => !!pack && FRAME_KEYS.every(key => typeof pack[key] === 'string' && pack[key].trim());

// The drawn order for every tone: a tone changes the last line only (Kenny 12/24 09:27 item 3).
export function orderBlocks(blocks) {
  const [first, ...others] = blocks;
  const todo = others.filter(block => block.k === 'todo'), rest = others.filter(block => block.k !== 'todo');
  return [first, ...rest, ...todo, { k: 'last' }];
}

const allowed = (step, value) => step.kind === 'slider' || step.kind === 'dist'
  ? Number.isInteger(value) && value >= step.min && value <= step.max
  : step.options.some(option => option.value === value);

/** Only known ids and values survive; a damaged record falls back to the earliest safe place. */
export function restoreTalkState(saved, play) {
  const s = saved && typeof saved === 'object' ? saved : {};
  const answers = {};
  for (const step of play.steps) {
    const value = s.answers?.[step.id];
    if ((value === null && step.skip) || allowed(step, value)) answers[step.id] = value;
  }
  const pick = play.tool.values.includes(s.pick) ? s.pick : null;
  const at = Number.isInteger(s.at) ? Math.max(0, Math.min(play.steps.length, s.at)) : 0;
  let view = ['chat', 'result', 'again'].includes(s.view) ? s.view : 'chat';
  if (view === 'again' && play.reread === false) view = 'result';
  if (pick === null) view = 'chat';
  const state = { at, answers, pick, view, will: s.will === true };
  // Where "see now" was pressed after the last question: before the tool stopped, or after it.
  if (['tool', 'picked'].includes(s.cut)) state.cut = s.cut;
  // Which side of the desk the rolled pencil stopped on (left -1, right 1).
  if (s.side === -1 || s.side === 1) state.side = s.side;
  // Answers of the earlier rounds of "read again with another worry".
  // A long history keeps the first round (shown as the original conversation) and the latest five.
  // Every round after the first was opened by choosing a worry; a damaged one without it is dropped.
  const rows = (Array.isArray(s.past) ? s.past : []).filter(row => row && typeof row === 'object');
  const past = (rows.length > 6 ? [rows[0], ...rows.slice(-5)] : rows)
    .map(row => restoreTalkState({ answers: row }, play).answers)
    .filter((row, i) => i === 0 || play.worry in row);
  if (past.length && play.worry in answers) state.past = past;
  return state;
}

export function mountTalk({ body, play, frame, when, self, face = 'work', pairId = null, onBack = null }) {
  if (!talkOffered() || !framePackReady(frame)) return null;
  ensureV2Styles();
  const progress = () => readAction(face, when, pairId, self).progress;
  let state = restoreTalkState(progress()?.talk?.[play.id], play);
  const ends = typeof play.result !== 'function';   // the result screen is not there yet
  if (ends) state.view = 'chat';
  let tone = readTalkTone() || TALK_TONES[0];
  const save = () => {
    const before = progress();
    setScene(face, when, { progress: { ...before, talk: { ...before?.talk, [play.id]: state } } }, pairId, self);
  };
  const speaker = t('v2talk.yeona');

  const root = text('', 'talk', 'section'); root.setAttribute('data-talk-play', play.id);
  if (play.plainLast) root.setAttribute('data-talk-plain', '');
  const style = document.createElement('style'); style.textContent = TALK_STYLES; root.appendChild(style);
  const bar = text('', 'talk__bar', 'div');
  // The head row of the mock: back, title, tag. A screen that already has that row hides this one.
  if (onBack) {
    const back = backButton();
    back.setAttribute('data-talk-action', 'back');
    back.addEventListener('click', onBack);
    bar.appendChild(back);
  }
  bar.hidden = play.headless === true;
  // The tinted top of the mock belongs to the screen that draws its own head row.
  if (!bar.hidden) root.setAttribute('data-talk-tint', face);
  bar.appendChild(text(play.title, 't-h2', 'h2'));
  if (play.tag) bar.appendChild(text(play.tag, 'talk__tag', 'span'));
  const now = button(t('v2friendtalk.seeNow'), () => {
    update({ view: 'result', pick: state.pick ?? play.tool.auto(), cut: state.pick === null ? 'tool' : 'picked' });
  }, 'seeNow', 'btn btn--ghost talk__now');
  const log = text('', 'talk__log', 'div'), act = text('', 'talk__act', 'div');
  root.append(bar, now, log, act); body.appendChild(root);
  const top = pick => {
    const box = text('', 'talk__top', 'div'); box.appendChild(play.tool.art(pick));
    return box;
  };

  // Kenny 12/24: the phone's reduce-motion setting is not read. Without a browser (no matchMedia) everything happens at once.
  const still = () => typeof globalThis.matchMedia !== 'function';
  const wait = ms => new Promise(done => setTimeout(done, ms));
  let turn = 0;   // any newer tap or repaint drops the waits still running
  const chime = patch => { if (patch.view === 'result') playSound('result'); };
  function update(patch) { turn++; state = { ...state, ...patch }; save(); paint(true, 'in'); chime(patch); }
  // The mock's turn: the press, then my line, then the reply, then the next question.
  async function answered(step, value, patch, control, again = false) {
    if (still()) { update(patch); return; }
    const own = ++turn, left = () => own !== turn || root.isConnected === false;
    state = { ...state, ...patch }; save();   // saved first: leaving in the middle loses nothing
    act.querySelectorAll('button, input').forEach(node => { node.disabled = true; });
    control.classList.add('hit'); if (step.kind !== 'slider' && step.kind !== 'dist' && step.kind !== 'fill') control.setAttribute('aria-pressed', 'true');
    await wait(230); if (left()) return;
    root.setAttribute('data-talk-motion', 'turn'); act.textContent = '';
    mine(log, value === null ? t('v2friendtalk.skip') : step.say(value));
    if (again) { await wait(300); if (!left()) { paint(true, 'ask'); chime(patch); } return; }
    await wait(260); if (left()) return;
    const line = value === null ? play.skipReply : step.reply(value);
    if (line) bubble(log, line, speaker);
    await wait(620); if (!left()) paint(true, 'ask');
  }
  function reply(step, value) {
    mine(log, value === null ? t('v2friendtalk.skip') : step.say(value));
    const line = value === null ? play.skipReply : step.reply(value);
    if (line) bubble(log, line, speaker);
  }
  function ask(step, again, onPick) {
    const question = again ? step.again || step.question : step.question;
    bubble(act, question, speaker, true);
    questionControls(act, step, question, onPick);
  }
  // The first round as it went: questions, answers, replies, and how the tool turn ended.
  function conversation() {
    const rounds = [...(state.past || []), state.answers], first = rounds[0];
    if (play.opening) bubble(log, play.opening, speaker);
    mine(log, play.asked);
    for (const step of play.steps.slice(0, state.at)) {
      if (!(step.id in first)) continue;
      bubble(log, step.question, speaker, true);
      reply(step, first[step.id]);
    }
    if (state.view === 'chat') return;
    const cutAt = play.steps[state.at];
    bubble(log, cutAt ? cutAt.question : play.tool.question, speaker, true);
    if (cutAt || state.cut === 'tool') mine(log, t('v2friendtalk.seeNow'));
    else {
      log.appendChild(play.tool.picked(state.pick, state.side));
      mine(log, state.cut === 'picked' ? t('v2friendtalk.seeNow') : frame.meaning);
    }
    // Then every "another worry" turn, each after the result it followed.
    const worry = play.steps.find(row => row.id === play.worry);
    const asked = answers => {
      mine(log, frame.again);
      bubble(log, worry.again || worry.question, speaker, true);
      mine(log, worry.say(answers[worry.id]));
    };
    const done = state.view === 'again' ? rounds.length : rounds.length - 1;
    rounds.slice(0, done).forEach((answers, i) => { if (i) asked(answers); pastResult(answers); });
    if (state.view === 'result' && rounds.length > 1) asked(state.answers);
  }
  // An earlier result stays readable, also to screen readers, and takes no input.
  function pastResult(answers) {
    const box = text('', 'talk__past', 'div');
    const model = play.result(answers, state.pick);
    if (model.node) { if (model.controls) arrange(model.node)(); box.appendChild(model.node); } else blockList(box, model);
    stillCharts(box); // its charts have played: a repaint shows them finished
    box.querySelectorAll?.('button, input, select, textarea').forEach(control => { control.disabled = true; });
    log.appendChild(box);
  }
  function blockList(parent, model) {
    for (const block of orderBlocks(model.blocks, tone)) {
      if (block.k === 'last') { bubble(parent, frame[`tone.${tone}.last`], speaker); continue; }
      const card = text('', 'talk__block', 'section'); card.setAttribute('data-talk-block', block.k);
      card.appendChild(text(block.title, 't-h2', 'h3'));
      for (const part of block.parts) card.appendChild(typeof part === 'string' ? text(part) : part);
      if (block.k === 'answer' && model.why) card.appendChild(text(model.why, 'talk__note'));
      parent.appendChild(card);
    }
  }
  // The same tone order for a result drawn whole (the gentle order is the drawn one). Returns the re-order.
  function arrange(card) {
    const drawn = [...card.children];
    const fixed = drawn.filter(node => node.getAttribute('data-talk-fixed') != null);
    const fold = drawn.filter(node => node.getAttribute('data-talk-block') === 'fold');
    const blocks = drawn.filter(node => !fixed.includes(node) && !fold.includes(node))
      .map(node => ({ k: node.getAttribute('data-talk-block') || 'rest', node }));
    const last = text('', 'talk__last', 'div');
    return () => {
      last.textContent = '';
      // 결정·집중 (approved page 1): the closing line is centred bold text, not a bubble.
      if (play.plainLast) last.appendChild(text(frame[`tone.${tone}.last`], 'talk__plain'));
      else bubble(last, frame[`tone.${tone}.last`], speaker);
      for (const node of [...fixed, ...orderBlocks(blocks, tone).map(block => block.node || last), ...fold]) card.appendChild(node);
    };
  }
  // The tone control sits above the text it changes.
  function toneChoice(fill, answerBox) {
    act.appendChild(text(frame.toneQuestion, 't-body talk__tonelab', 'h3'));
    const tones = text('', 'talk__tones', 'div'); tones.setAttribute('role', 'group'); tones.setAttribute('aria-label', frame.toneQuestion);
    const choices = TALK_TONES.map(value => {
      const choice = button(frame[`tone.${value}.label`], () => {
        tone = value; saveTalkTone(value);
        choices.forEach((other, i) => other.setAttribute('aria-pressed', String(TALK_TONES[i] === tone)));
        fill();
        // As the mock: go to the answer block and focus its heading.
        focusAnswer(answerBox);
        answerBox.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
      }, `tone-${value}`, 'talk__choice');
      choice.setAttribute('aria-pressed', String(value === tone)); tones.appendChild(choice);
      return choice;
    });
    fill(); act.appendChild(tones);
  }
  const readAgain = () => button(frame.again, () => update({ view: 'again' }), 'again');
  function chat() {
    const step = play.steps[state.at];
    // Also after "continue" on an early result: the pick is already fixed, the questions are not done.
    if (step) {
      const answer = (value, control) => answered(step, value, { at: state.at + 1, answers: { ...state.answers, [step.id]: value } }, control);
      ask(step, false, answer);
      if (step.skip) { const skip = button(t('v2friendtalk.skip'), () => answer(null, skip), 'skip'); act.appendChild(skip); }
      return;
    }
    // The tool's question stays on the screen until the meaning is opened.
    bubble(act, play.tool.question, speaker, true);
    if (state.pick === null) {
      // A roll or shake that ends after the screen was left must not overwrite what was saved since.
      play.tool.mount(act, (pick, side) => { if (root.isConnected !== false && state.pick === null) update(side ? { pick, side } : { pick }); });
    } else {
      act.appendChild(play.tool.picked(state.pick, state.side));
      if (!ends) act.appendChild(button(frame.meaning, () => update({ view: 'result' }), 'meaning', 'btn btn--primary'));
    }
  }
  function again() {
    const step = play.steps.find(row => row.id === play.worry);
    act.appendChild(top(state.pick));
    mine(act, frame.again);
    // The new worry replaces only this answer; the pick of the day stays.
    ask(step, true, (value, control) => answered(step, value, { view: 'result', will: false,
      past: [...(state.past || []), state.answers], answers: { ...state.answers, [step.id]: value } }, control, true));
  }
  function result() {
    // A play that draws the whole result can put these rows where its design has them.
    const model = play.result(state.answers, state.pick, { will: state.will,
      keep: () => { state = { ...state, will: true }; save(); }, again: () => update({ view: 'again' }) });
    const share = () => {
      const btn = chatShareButton(face === 'couple' ? 'couple' : 'today', model.shareSentence ?? model.node?.shareSentence, when);
      if (btn) act.appendChild(btn);
    };
    // A result drawn whole (model.node) holds its own picture; the frame adds tone and "again" rows only
    // when the play asks (model.controls), and never a "will" row.
    if (!model.node) act.appendChild(top(state.pick));
    // Left early with "see now": the same way back as the friend chat result.
    if (!state.past && state.at < play.steps.length) {
      act.appendChild(button(t('v2friendtalk.talkNow'), () => update({ view: 'chat', cut: undefined }), 'talkNow'));
    }
    if (model.node) {
      if (!model.controls) { act.appendChild(model.node); share(); return; }
      toneChoice(arrange(model.node), model.node);
      act.append(model.node, ...(play.reread === false ? [] : [readAgain()]));
      share();
      return;
    }
    const blocks = text('', 'talk__act', 'div');
    toneChoice(() => { blocks.textContent = ''; blockList(blocks, model); }, blocks);
    act.appendChild(blocks);
    const will = button(state.will ? frame.willDone : frame.will, () => {
      const hadFocus = document.activeElement === will;
      state = { ...state, will: true }; save(); will.textContent = frame.willDone; will.disabled = true;
      // A disabled button drops keyboard focus to the page: move it to the next control.
      if (hadFocus) again.focus({ preventScroll: true });
    }, 'will', 'btn btn--primary');
    will.disabled = state.will;
    const again = readAgain();
    act.append(will, again, text(model.fixed, 'talk__note'));
    share();
  }
  // A fresh page has had no touch or key, so the browser rings a script focus. No mock draws that ring.
  function take(target) {
    if (globalThis.navigator?.userActivation?.hasBeenActive === false) {
      target.setAttribute('data-quiet-focus', '');
      target.addEventListener('blur', () => target.removeAttribute('data-quiet-focus'), { once: true });
    }
    target.focus({ preventScroll: true });
  }
  function focusAnswer(box) {
    const title = box.querySelector('[data-talk-block="answer"] h3');
    // An empty answer heading is hidden and cannot take the focus: the answer block takes it.
    const target = title && !title.textContent ? title.parentNode : title;
    if (target) { target.setAttribute('tabindex', '-1'); take(target); }
    return !!target;
  }
  function paint(focus, motion = 'none') {
    root.setAttribute('data-talk-motion', motion); root.setAttribute('data-talk-view', state.view);
    log.textContent = ''; act.textContent = '';
    now.hidden = ends || state.view !== 'chat';
    conversation();
    ({ chat, again, result })[state.view]();
    if (focus) reveal(motion);
  }
  // Focus and scroll to what the tap made new. Smooth in a browser.
  function reveal(motion) {
    const smooth = still() ? {} : { behavior: 'smooth' };
    // Once the tool has stopped, the next thing to press is the "meaning" button.
    const meaning = state.view === 'chat' ? act.querySelector('[data-talk-action="meaning"]') : null;
    const heading = act.querySelector('h3');
    const target = meaning || heading || act.querySelector('button') || bar.querySelector('h2');
    // A result puts the focus on the answer heading, not on the tone question above it.
    if (state.view === 'result' && focusAnswer(act)) { act.scrollIntoView?.({ block: 'start' }); return; }
    if (target) { if (target.tagName !== 'BUTTON') target.setAttribute('tabindex', '-1'); take(target); }
    // The conversation stays above: bring the start of the result into view.
    if (state.view === 'result') { act.scrollIntoView?.({ block: 'start' }); return; }
    // "Read again" sits under a tall picture: put the question first so the answers follow it.
    if (state.view === 'again') { heading?.parentElement?.scrollIntoView?.({ block: 'start', ...smooth }); return; }
    // After an answer the mock brings the next question to the top.
    if (motion === 'ask' && !meaning && state.at > 0) { heading?.parentElement?.scrollIntoView?.({ block: 'start', ...smooth }); return; }
    (meaning || act).scrollIntoView?.({ block: 'nearest', ...smooth });
  }
  paint(document.activeElement === document.body);
  return root;
}
