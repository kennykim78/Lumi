import { t, getLanguage } from '../i18nClient.js';
import { appendTodayPick, readAction, setScene } from '../actionStore.js';
import { stampOf } from '../selfStamp.js';
import { clearTalkTodo, readTalkTodo, readTalkTone, saveTalkTodo, saveTalkTone } from '../settingsStore.js';
import { TALK_TONES, TALK_TOPICS, restoreTalk, talkRules, todayToolOpened } from '../todayTalk.js';
import { todayToolSignal, todayToolName, diceAnimal } from '../todayTool.js';
import { cardBack, cardImage, readingView, selectionView, rc41Line, rc41Text, RC41_POSITION_KEYS } from '../rc41Cards.js';
import { sectionIcon } from '../ui/sectionIcon.js';
import { Mascot } from '../ui/mascot.js';
import { ensureV2Styles } from './v2-skeleton-bits.js';
import { loadTalkPack, loadTalkCardsPack } from '../v2Pack.js';

const TONE_KEYS = { gentle: 'v2talk.tone.gentle', honest: 'v2talk.tone.honest', short: 'v2talk.tone.short' };
const TOPIC_KEYS = { people: 'v2talk.topic.people', work: 'v2talk.topic.work', money: 'v2talk.topic.money', body: 'v2talk.topic.body', rest: 'v2talk.topic.rest' };
const TOPIC_ICONS = { people: 'report-dialog', work: 'domain-work', money: 'domain-money', body: 'domain-health', rest: 'sprout' };
const SLOT_KEYS = { morning: 'today.slot.morning', afternoon: 'today.slot.afternoon', evening: 'today.slot.evening', night: 'today.slot.night' };
const LABEL_KEYS = { answer: 'v2talk.answer', reason: 'v2talk.reason', obstacle: 'v2talk.obstacle', size: 'v2talk.sizeTitle', timeline: 'v2talk.timeline', todo: 'v2talk.todoTitle', why: 'v2talk.why', unchanged: 'v2talk.unchanged' };

// Geometry follows _workspace/mock-today.html; colors come solely from the app tokens.
const STYLES = `
.v2-talk { display:flex; flex-direction:column; gap:16px; min-width:0; max-width:100%; color:var(--color-text); overflow-wrap:anywhere; }
.v2-talk [hidden] { display:none !important; }
.v2-talk *, .v2-talk *::before, .v2-talk *::after { box-sizing:border-box; }
.v2-talk p { margin:0; line-height:1.6; }
.v2-talk button, .v2-talk input, .v2-talk a { min-height:44px; min-width:44px; font:inherit; }
.v2-talk button { white-space:normal; cursor:pointer; }
.v2-talk button:focus-visible, .v2-talk input:focus-visible { outline:2px solid var(--color-primary); outline-offset:2px; }
.v2-talk__bar { display:flex; flex-wrap:wrap; gap:8px; justify-content:space-between; align-items:center; }
.v2-talk__history, .v2-talk__active { display:flex; flex-direction:column; gap:14px; min-width:0; }
.v2-talk__bubble { display:flex; gap:8px; align-items:flex-start; }
.v2-talk__bubble svg { flex-shrink:0; }
.v2-talk__bubble p, .v2-talk__me { padding:12px 14px; border:1px solid var(--color-border); border-radius:18px; background:var(--color-surface); }
.v2-talk__me { align-self:flex-end; max-width:88%; background:var(--color-surface-alt); }
.v2-talk__tones, .v2-talk__topics, .v2-talk__strip, .v2-talk__cards { display:grid; gap:8px; grid-template-columns:repeat(3,minmax(0,1fr)); }
.v2-talk__tones button, .v2-talk__topics button, .v2-talk__strip button { border:1px solid var(--color-border); border-radius:16px; padding:10px 6px; background:var(--color-surface); color:var(--color-text); }
.v2-talk [aria-pressed="true"] { border-color:var(--color-primary); background:var(--color-surface-alt); }
.v2-talk__topics { grid-template-columns:repeat(2,minmax(0,1fr)); }
.v2-talk__topics button { display:flex; flex-direction:column; align-items:center; gap:8px; padding:16px 8px; }
.v2-talk__strip { grid-template-columns:repeat(4,minmax(0,1fr)); }
.v2-talk__strip button { font-size:14px; }
@media (max-width: 279px) { .v2-talk__strip { grid-template-columns:repeat(2,minmax(0,1fr)); } }
.v2-talk__size { width:100%; accent-color:var(--color-primary); }
.v2-talk__ends { display:flex; justify-content:space-between; font-size:14px; }
.v2-talk__todo, .v2-talk__reply { display:flex; flex-direction:column; gap:8px; }
.v2-talk__todo button, .v2-talk__reply button, .v2-talk__again { border:1px solid var(--color-border); border-radius:16px; padding:12px 14px; background:var(--color-surface); color:var(--color-text); text-align:left; line-height:1.5; }
.v2-talk .v2-talk__again { text-align:center; }
.v2-talk__shuffle { align-self:center; padding:12px; border:0; background:var(--color-surface-alt); border-radius:16px; }
.v2-talk__shuffle .v2-step__back { width:80px; height:132px; margin:auto; }
.v2-talk__result { display:flex; flex-direction:column; gap:18px; padding:16px 12px; border:1px solid var(--color-border); border-radius:24px; background:var(--color-surface); }
.v2-talk__result h2 { margin:0 0 8px; font-size:16px; }
.v2-talk__result [data-block="answer"] p { font-size:21px; }
.v2-talk__cards { text-align:center; }
.v2-talk__cards > div { min-width:0; }
.v2-talk__cards img { width:100%; max-width:100%; height:118px; object-fit:contain; }
.v2-talk__cards p { font-size:13px; }
.v2-talk__chart { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:8px; }
.v2-talk__slot { display:flex; flex-direction:column; gap:6px; text-align:center; min-width:0; font-size:13px; }
.v2-talk__slot[data-chosen="true"] { outline:2px solid var(--color-primary); outline-offset:2px; border-radius:8px; }
.v2-talk__bar-track { height:100px; display:flex; align-items:flex-end; justify-content:center; border-bottom:1px solid var(--color-border); }
.v2-talk__bar-fill { display:block; width:24px; border-radius:6px 6px 0 0; background:var(--color-primary); }
.v2-talk .rc41-seven { display:grid; grid-template-columns:repeat(4,minmax(44px,1fr)); gap:8px; }
.v2-talk .rc41-pick { width:100%; min-width:44px; transform:none; margin:0; }
.v2-talk .rc41-selection .v2-step__back { width:100%; height:auto; aspect-ratio:2 / 3.36; }
.v2-talk .rc41-reader, .v2-talk .rc41-selection { min-width:0; max-width:100%; }
.v2-talk .rc41-flip { max-width:100%; }
.v2-talk__tool { display:flex; flex-direction:column; align-items:center; gap:10px; min-width:0; }
.v2-talk__tool .rc41-tool-surface { margin:0; }
.v2-talk__tool .rc41-tool-help, .v2-talk__tool-echo { text-align:center; font-size:14px; }
.v2-talk__tool-line { padding:10px 14px; border:1px solid var(--color-border); border-radius:16px; background:var(--color-surface); }
`;

const clear = node => { while (node.children.length) node.removeChild(node.children[0]); };
const line = (text, cls = 't-body', tag = 'p') => rc41Line(cls, text, tag);
function button(text, action, cls = 'btn btn--ghost') {
  const node = line(text, cls, 'button'); node.type = 'button';
  node.addEventListener('click', () => { if (!node.disabled) action(); });
  return node;
}

/** Mount over the existing result. No answers cross into engine inputs or telemetry. */
export function mountTodayTalk({ body, steps, person, when, saved, daily, getReading, tool, onLegacy, onSeen, resultExtras }) {
  ensureV2Styles();
  steps.forEach(step => { step.hidden = true; });
  const root = line('', 'v2-talk', 'section');
  const style = document.createElement('style'); style.textContent = STYLES; root.appendChild(style);
  const bar = line('', 'v2-talk__bar', 'div');
  bar.appendChild(line(t('v2talk.title'), 't-h2', 'h2'));
  // Skips the remaining questions inside the talk; never picks a card and never steps back.
  // Without sentences (loading or failed) the earlier screen is the only way through.
  const skip = button(t('v2talk.seeNow'), () => (pack ? advance(record().picks ? 'result' : 'pick') : legacy()), 'btn btn--ghost v2-talk__skip');
  bar.appendChild(skip);
  root.appendChild(bar);
  const history = line('', 'v2-talk__history', 'div'); root.appendChild(history);
  const active = line('', 'v2-talk__active', 'div'); root.appendChild(active);
  body.appendChild(root);
  const self = stampOf(person, person.cal);
  let state = restoreTalk(saved.talk, saved, readTalkTone(), daily?.timeline || []);
  let pack = null;
  let cardPack = null;
  let reading = null;
  let revision = 0;
  const record = () => readAction('today', when, null, self);
  const persist = () => setScene('today', when, { talk: { ...state } }, null, self);
  const copy = (key, values = {}) => {
    if (typeof pack?.[key] !== 'string') throw new Error(`talk: missing sentence ${key}`);
    return Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, String(value)), pack[key]);
  };
  const slotName = slot => t(SLOT_KEYS[slot]);
  const cardEntry = id => {
    const entry = cardPack.cards[id];
    if (!entry) throw new Error(`talk: missing card ${id}`);
    return entry;
  };
  const cardLead = (key, card) => cardPack[key].replace('{name}', card.cardName);
  const bubble = (text, parent = history) => {
    const node = line('', 'v2-talk__bubble', 'div');
    node.appendChild(Mascot({ kind: 'moon', size: 32, label: t('v2talk.yeona') }));
    node.appendChild(line(text)); parent.appendChild(node);
    return node;
  };
  const mine = text => history.appendChild(line(text, 'v2-talk__me'));
  function advance(step, patch = {}) {
    state = { ...state, ...patch, step }; persist(); paint(true);
  }
  function ensurePicks() {
    let current = record();
    for (let slot = 0; slot < 7 && !current.picks; slot += 1) {
      if (!current.selection?.slots.includes(slot)) current = appendTodayPick(person, when, slot);
    }
    return current.picks;
  }
  function legacy() {
    // Leaving the talk is not a card choice: nothing is picked or remembered, so a revisit resumes the talk.
    revision += 1;
    root.hidden = true;
    const current = record();
    onLegacy(current.picks || null, current.selection || null);
  }
  function tones(parent, initial) {
    const choices = line('', 'v2-talk__tones', 'div');
    choices.setAttribute('role', 'group'); choices.setAttribute('aria-label', t('v2talk.toneQuestion'));
    for (const tone of TALK_TONES) {
      const choice = button(t(TONE_KEYS[tone]), () => {
        saveTalkTone(tone); advance(initial ? 'topic' : 'result', { tone });
      });
      choice.setAttribute('data-tone', tone); choice.setAttribute('aria-pressed', String(state.tone === tone));
      choices.appendChild(choice);
    }
    parent.appendChild(choices);
  }
  function todoList(parent) {
    const topic = state.topic || 'none';
    // The third card names the three choices; languages without card sentences keep the topic list.
    const third = cardPack ? reading.cards[2] : null;
    const labels = third ? cardEntry(third.cardId).todo : [1, 2, 3].map(n => copy(`todo.${topic}.${n}`));
    if (third) parent.appendChild(line(cardLead('todoLead', third)));
    const list = line('', 'v2-talk__todo', 'div');
    list.setAttribute('role', 'group'); list.setAttribute('aria-label', t('v2talk.todoTitle'));
    const note = line(state.todo === null ? '' : copy('todo.kept')); note.setAttribute('role', 'status');
    const choices = [0, 1, 2].map(index => {
      const choice = button(labels[index], () => {
        state.todo = index; persist(); saveTalkTodo({ date: when, topic, index, self, card: third?.cardId });
        choices.forEach((other, i) => other.setAttribute('aria-pressed', String(i === index)));
        note.textContent = copy('todo.kept');
      }, 'v2-talk__todo-item');
      choice.setAttribute('data-todo', String(index)); choice.setAttribute('aria-pressed', String(state.todo === index));
      list.appendChild(choice);
      return choice;
    });
    list.appendChild(note); parent.appendChild(list);
  }
  // Asked once, on a later day, about the thing picked before. Either answer only gets a reply.
  function askAboutTodo() {
    const last = readTalkTodo();
    if (!last || last.date >= when || last.self !== self) return;
    // A to-do picked from a card can only be named where that card's sentences exist.
    const todo = last.card ? cardPack?.cards[last.card]?.todo[last.index] : copy(`todo.${last.topic}.${last.index + 1}`);
    if (!todo) return;
    bubble(copy('ask.question', { todo }));
    const reply = line('', 'v2-talk__reply', 'div');
    for (const [answer, label] of [['done', 'v2talk.askDone'], ['notYet', 'v2talk.askNotYet']]) {
      const choice = button(t(label), () => {
        clearTalkTodo(); clear(reply); reply.appendChild(line(t(label), 'v2-talk__me'));
        reply.appendChild(line(copy(`ask.${answer}`)));
      }, 'v2-talk__reply-item');
      choice.setAttribute('data-reply', answer); reply.appendChild(choice);
    }
    history.appendChild(reply);
  }
  function chart(model) {
    const chart = line('', 'v2-talk__chart', 'div');
    for (const item of daily.timeline) {
      const column = line('', 'v2-talk__slot', 'div');
      column.setAttribute('data-slot', item.slot); column.setAttribute('data-chosen', String(item.slot === model.chosen));
      const track = line('', 'v2-talk__bar-track', 'div'); track.setAttribute('aria-hidden', 'true');
      const fill = line('', 'v2-talk__bar-fill', 'span'); fill.style.height = `${item.score}%`; track.appendChild(fill);
      column.appendChild(track); column.appendChild(line(slotName(item.slot)));
      column.appendChild(line(rc41Text('v2talk.score', { score: item.score })));
      if (item.slot === model.chosen) column.appendChild(line(t('v2talk.chosen')));
      if (item.slot === model.best) column.appendChild(line(t('v2talk.best')));
      chart.appendChild(column);
    }
    return chart;
  }
  function result(model) {
    tones(active, false);
    const result = line('', 'v2-talk__result', 'div');
    const text = {
      answer: copy(model.answer),
      // Without a topic the answer already is the day sentence, so the reason does not repeat it.
      reason: `${state.topic ? `${copy(model.day)} ` : ''}${copy(model.join)} ${reading.cards[0].meaning}`,
      obstacle: cardPack
        ? `${cardLead('obstacleLead', reading.cards[1])} ${cardEntry(reading.cards[1].cardId)[reading.cards[1].reversed ? 'rev' : 'up']}`
        : copy(model.obstacle),
      size: copy(model.size),
      why: state.topic ? copy(model.why, { topic: t(TOPIC_KEYS[state.topic]), slot: state.slot ? slotName(state.slot) : t('v2talk.allDay') }) : copy('why.none'),
      unchanged: copy(model.unchanged), last: copy(model.last),
    };
    for (const name of model.order) {
      const block = line('', name === 'cards' ? 'v2-talk__cards' : 'v2-talk__block', 'div'); block.setAttribute('data-block', name);
      if (name === 'cards') {
        for (const [index, card] of reading.cards.entries()) {
          const item = line('', '', 'div');
          item.appendChild(cardImage(card.cardId, card.cardName, card.reversed));
          item.appendChild(line(t(RC41_POSITION_KEYS[index]))); item.appendChild(line(card.cardName));
          item.appendChild(line(t(card.reversed ? 'v2steps.rc41.reversed' : 'v2steps.rc41.upright')));
          block.appendChild(item);
        }
      } else {
        const label = name === 'answer' && !state.topic ? 'v2talk.answerDay' : LABEL_KEYS[name];
        if (label) block.appendChild(line(t(label), 't-h2', 'h2'));
        if (name === 'timeline') block.appendChild(chart(model));
        else if (name === 'todo') todoList(block);
        else block.appendChild(line(text[name]));
      }
      result.appendChild(block);
      if (name === 'answer' && todayToolOpened(record(), tool?.id)) {
        const toolLine = line(copy('tool.result', { tool: todayToolName(tool.id), signal: todayToolSignal(tool.reaction) }), 'v2-talk__tool-line');
        toolLine.setAttribute('data-block', 'tool'); result.appendChild(toolLine);
      }
    }
    active.appendChild(result);
    const seen = reading ? onSeen?.(reading.final) : null;
    if (seen) active.appendChild(seen);
    for (const node of resultExtras?.(reading.final) || []) active.appendChild(node);
    active.appendChild(button(t('v2talk.again'), () => advance('topic', { again: true, topic: null, slot: null, size: null, todo: null }), 'v2-talk__again'));
    const home = line(t('common.goHome'), 'v2-step__home-link', 'a'); home.setAttribute('href', '#/'); active.appendChild(home);
  }
  function paint(focus = false) {
    const turn = ++revision;
    let focusTarget = null;
    clear(history); clear(active);
    root.setAttribute('data-talk-step', state.step);
    skip.hidden = state.step === 'pick' || state.step === 'result';
    if (state.step === 'legacy') { legacy(); return; }
    const current = record();
    if (current.picks) reading = getReading(current.picks);
    const model = talkRules(state, daily, reading?.agree || 'open');
    // Seeing the result completes today, the same mark the earlier screen leaves.
    if (state.step === 'result') { setScene('today', when, { progress: { step: 4 } }, null, self); result(model); }
    else {
      if (state.again) bubble(copy('again.intro'));
      else {
        bubble(copy(model.opening, { slot: slotName(model.best) }));
        if (!current.picks && ['tone', 'topic'].includes(state.step)) askAboutTodo();
        if (state.tone) mine(t(TONE_KEYS[state.tone]));
      }
      if (state.topic) { mine(rc41Text('v2talk.topicReply', { topic: t(TOPIC_KEYS[state.topic]) })); bubble(copy(`echo.${state.topic}`)); }
      if (state.slot) { mine(rc41Text('v2talk.whenReply', { slot: slotName(state.slot) })); bubble(copy(`slot.${model.level}`, { slot: slotName(state.slot) })); }
      if (['tool', 'shuffle', 'pick', 'read'].includes(state.step)) mine(state.size === null ? t('v2talk.sizeSkipReply') : rc41Text('v2talk.sizeReply', { size: state.size }));
      const promptKeys = { tone: 'v2talk.toneQuestion', topic: 'v2talk.topicQuestion', when: 'v2talk.whenQuestion', size: 'v2talk.sizeQuestion', shuffle: 'v2talk.shuffleQuestion', pick: 'v2talk.pickQuestion', read: 'v2talk.readQuestion' };
      if (state.step !== 'tool') active.appendChild(line(t(promptKeys[state.step]), 't-h2', 'h2'));
      if (state.step === 'tone') tones(active, true);
      if (state.step === 'topic') {
        const choices = line('', 'v2-talk__topics', 'div');
        for (const topic of TALK_TOPICS) {
          const choice = button('', () => advance('when', { topic })); choice.setAttribute('data-topic', topic);
          choice.appendChild(sectionIcon(TOPIC_ICONS[topic], { size: 40 })); choice.appendChild(line(t(TOPIC_KEYS[topic]), '', 'span'));
          choices.appendChild(choice);
        }
        active.appendChild(choices);
      }
      if (state.step === 'when') {
        const strip = line('', 'v2-talk__strip', 'div');
        for (const item of daily.timeline) {
          const choice = button(slotName(item.slot), () => advance('size', { slot: item.slot })); choice.setAttribute('data-slot', item.slot); strip.appendChild(choice);
        }
        active.appendChild(strip);
      }
      if (state.step === 'size') {
        const input = document.createElement('input'); input.type = 'range'; input.min = '1'; input.max = '5'; input.step = '1';
        input.value = String(state.size ?? 3); input.className = 'v2-talk__size'; input.setAttribute('aria-label', t('v2talk.sizeQuestion'));
        const value = line(rc41Text('v2talk.sizeReply', { size: input.value })); value.setAttribute('aria-live', 'polite');
        input.addEventListener('input', () => { state.size = Number(input.value); persist(); value.textContent = rc41Text('v2talk.sizeReply', { size: state.size }); });
        const ends = line('', 'v2-talk__ends', 'div');
        ends.appendChild(line(t('v2talk.sizeLow'), '', 'span')); ends.appendChild(line(t('v2talk.sizeHigh'), '', 'span'));
        active.appendChild(input); active.appendChild(ends); active.appendChild(value);
        active.appendChild(button(t('v2talk.continue'), () => advance(state.again ? 'result' : 'tool', { size: Number(input.value) }), 'btn btn--primary'));
        active.appendChild(button(t('v2talk.skipSize'), () => advance(state.again ? 'result' : 'tool', { size: null }), 'btn btn--ghost v2-talk__skip-size'));
      }
      if (state.step === 'tool') {
        bubble(copy('tool.handover', { tool: todayToolName(tool.id) }), active);
        const host = line('', 'v2-talk__tool', 'div'); active.appendChild(host);
        focusTarget = host;
        host.appendChild(line(copy(state.topic ? 'tool.echo' : 'tool.echoDay', { topic: state.topic ? t(TOPIC_KEYS[state.topic]) : '' }), 'v2-talk__tool-echo'));
        const pass = button(copy('tool.skip'), () => advance('shuffle'), 'btn btn--ghost v2-talk__skip-tool');
        let mounted;
        let opened = false;
        const onOpened = reaction => {
          if (turn !== revision || opened) return;
          opened = true; pass.hidden = true;
          if (mounted) mounted.react.hidden = true;
          const parts = [];
          if (tool.id === 'dice') parts.push(rc41Text('v2steps.rc41.diceResult', { animal: diceAnimal(reaction.branch) }), copy('tool.diceFixed'));
          if (todayToolSignal(reaction) !== reaction.interp) parts.push(copy('tool.signal', { signal: todayToolSignal(reaction) }));
          parts.push(reaction.interp);
          const reply = bubble(parts.join(' '), active);
          reply.setAttribute('data-tool-reaction', tool.id); reply.setAttribute('role', 'status');
          // Keep the continuation after the reply when an asynchronous animation finishes.
          if (mounted) { active.removeChild(mounted.toNext); active.appendChild(mounted.toNext); }
          // The pressed tool button is hidden now: keep keyboard users on the next step.
          if (mounted && document.activeElement === document.body) mounted.toNext.focus({ preventScroll: true });
        };
        mounted = tool.mount(host, onOpened);
        mounted.react.hidden = true;
        host.appendChild(pass);
        mounted.toNext.textContent = copy('tool.continue');
        mounted.toNext.className = 'btn btn--primary v2-talk__tool-next';
        mounted.toNext.addEventListener('click', () => { if (turn === revision && opened) advance('shuffle'); });
        active.appendChild(mounted.toNext);
      }
      if (state.step === 'shuffle') {
        const shuffle = button('', () => {
          advance('pick');
          if (!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) active.animate?.([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 350 });
        }, 'v2-talk__shuffle');
        const back = cardBack(); back.setAttribute('aria-hidden', 'true'); shuffle.appendChild(back); shuffle.appendChild(line(t('v2talk.shuffle'))); active.appendChild(shuffle);
      }
      if (state.step === 'pick') {
        const auto = button(t('v2talk.openForMe'), () => { ensurePicks(); advance('read', { card: 0 }); }, 'btn btn--ghost v2-talk__auto');
        active.appendChild(selectionView(current.selection, slot => {
          if (turn !== revision) return record();
          const picked = appendTodayPick(person, when, slot);
          if (picked.picks) { auto.disabled = true; state = { ...state, step: 'read', card: 0 }; persist(); }
          return picked;
        }, () => { if (turn === revision) paint(true); }));
        active.appendChild(auto);
      }
      if (state.step === 'read') {
        const done = button(t('v2talk.showResult'), () => advance('result'), 'btn btn--primary v2-talk__done'); done.hidden = true;
        active.appendChild(readingView(reading.cards, state.card, {
          animate: focus,
          onNext: () => { if (turn === revision) advance('read', { card: state.card + 1 }); },
          onReady: () => { if (turn === revision && state.card === 2) done.hidden = false; },
        }));
        active.appendChild(done);
      }
    }
    if (focus) {
      const heading = active.querySelector('.t-h2') || focusTarget;
      if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true }); heading.scrollIntoView?.({ block: 'start' }); }
    }
  }
  async function load() {
    clear(active); active.appendChild(line(t('v2talk.loading')));
    if (state.step === 'legacy') { legacy(); return; }
    try {
      if (!daily?.timeline?.length) throw new Error('talk: daily unavailable');
      [pack, cardPack] = await Promise.all([loadTalkPack(getLanguage()), loadTalkCardsPack(getLanguage())]);
      if (!pack || (getLanguage() !== 'vi' && !cardPack)) throw new Error('talk: pack unavailable');
      if (!root.hidden) paint();
    } catch {
      if (root.hidden) return;
      clear(active); const message = line(t('v2talk.unavailable')); message.setAttribute('role', 'status'); active.appendChild(message);
      active.appendChild(button(t('common.retry'), load));
    }
  }
  load();
  return root;
}
