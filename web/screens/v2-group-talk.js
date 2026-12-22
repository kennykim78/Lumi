import { t, getLanguage } from '../i18nClient.js';
import { loadGroupTalkPack } from '../v2Pack.js';
import { MOODS, groupPackReady, kindOrder, nextQuestion, sajuAnswer, sameGuess, tally } from '../groupTalk.js';
import { flag } from '../flags.js';
import { pairDice, pairTopic, closingKey, pairPackReady } from '../groupPair.js';
import { ensureV2Styles } from './v2-skeleton-bits.js';
import { Mascot } from '../ui/mascot.js';

// Scoped to the mounted chat: the dark board has no new styles or nodes.
const STYLES = `
.v2-group-talk { display:flex; flex-direction:column; gap:20px; min-width:0; color:var(--color-text); overflow-wrap:anywhere; }
.v2-group-talk *, .v2-group-talk *::before { box-sizing:border-box; }
.v2-group-talk [hidden] { display:none !important; }
.v2-group-talk p, .v2-group-talk h3 { margin:0; line-height:1.6; }
.v2-group-talk button, .v2-group-talk select { min-width:44px; min-height:44px; font:inherit; white-space:normal; }
.v2-group-talk button { cursor:pointer; }
.v2-group-talk :focus-visible { outline:2px solid var(--color-primary); outline-offset:3px; }
.v2-group-talk__bar, .v2-group-talk__members { display:flex; flex-wrap:wrap; align-items:center; gap:8px; }
.v2-group-talk__bar { justify-content:space-between; }
.v2-group-talk__body { display:flex; flex-direction:column; gap:14px; min-width:0; }
.v2-group-talk__bubble { display:flex; align-items:flex-start; gap:8px; }
.v2-group-talk__bubble svg { flex-shrink:0; }
.v2-group-talk__bubble p { padding:12px 14px; border:1px solid var(--color-border); border-radius:18px; background:var(--color-surface); }
.v2-group-talk__answer { align-self:flex-end; max-width:90%; padding:12px 14px; border-radius:18px; background:var(--color-surface-alt); }
.v2-group-talk__choice { display:flex; flex-direction:column; gap:6px; padding:16px; border:1px solid var(--color-border); border-radius:16px; color:var(--color-text); background:var(--color-surface); text-align:left; }
.v2-group-talk__choice[data-recommended] { border:2px solid var(--color-primary); }
.v2-group-talk__note { font-size:13px; color:var(--color-text-secondary); }
.v2-group-talk__tag { color:var(--color-primary); font-size:13px; }
.v2-group-talk__card { display:flex; flex-direction:column; gap:12px; padding:20px 16px; border:1px solid var(--color-border); border-radius:20px; background:var(--color-surface); }
.v2-group-talk__question { font-size:21px; font-weight:700; }
.v2-group-talk__pair, .v2-group-talk__names { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
.v2-group-talk__pair > div { display:flex; flex-direction:column; gap:8px; min-width:0; padding:12px; border-radius:14px; background:var(--color-surface-alt); }
.v2-group-talk__member { padding:8px 12px; border-radius:20px; background:var(--color-surface-alt); }
.v2-group-talk__count { font-size:28px; text-align:center; padding:24px 0; }
.v2-group-talk select { width:100%; padding:12px; border:1px solid var(--color-border); border-radius:12px; color:var(--color-text); background:var(--color-surface); }
`;
// Added only while the pair game is visible. Keep the flag-off style node byte-identical.
// Dice dimensions and pips follow the existing friend chat design.
const PAIR_STYLES = `
.v2-group-talk[data-pair] button { min-width:0; max-width:100%; overflow-wrap:anywhere; }
.v2-group-talk[data-pair] .v2-group-talk__bubble p { min-width:0; }
.v2-group-talk[data-pair] [aria-pressed="true"] { outline:2px solid var(--color-primary); background:var(--color-surface-alt); }
.v2-group-talk__die { align-items:center; justify-content:center; min-width:0; min-height:128px; text-align:center; }
.v2-group-talk__pip { display:grid; grid-template-columns:repeat(3,6px); grid-template-rows:repeat(3,6px); gap:4px; padding:10px; border:1px solid var(--color-border); border-radius:10px; }
.v2-group-talk__pip i { width:6px; height:6px; border-radius:50%; background:var(--color-primary); }
@media (max-width:280px) { .v2-group-talk[data-pair] .v2-group-talk__names, .v2-group-talk[data-pair] .v2-group-talk__pair { grid-template-columns:minmax(0,1fr); } }
`;
const text = (value, cls = '', tag = 'p') => {
  const node = document.createElement(tag); node.className = cls; node.textContent = value; return node;
};
function button(value, action, id, cls = 'btn btn--ghost') {
  const node = text(value, cls, 'button'); node.type = 'button'; node.setAttribute('data-group-action', id);
  node.addEventListener('click', () => { if (!node.disabled) action(); }); return node;
}

/** Memory only. The caller supplies a room snapshot; nothing is sent or saved. */
export async function mountGroupTalk({ host, members, onBack, pack, when }) {
  pack ??= await loadGroupTalkPack(getLanguage());
  if (!groupPackReady(pack)) return null;
  ensureV2Styles();
  const roster = members.map(m => ({ id: m.id, birth: m.birth, element: m.element,
    name: m.name || m.nickname?.trim() || t('party.anonymousMember') }));
  const pairEnabled = flag('v2GroupPair') === true && pairPackReady(pack);
  if (pairEnabled && when === undefined) {
    const date = new Date(), pad = n => String(n).padStart(2, '0');
    when = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }
  const pairRoster = pairEnabled ? roster.filter(m => m.birth && typeof m.id === 'string' && m.id.trim() && closingKey(m.element, m.element)) : [];
  const pairAvailable = pairEnabled && pairRoster.length >= 2 && new Set(pairRoster.map(m => m.id)).size === pairRoster.length
    && pairDice(pairRoster.slice(0, 2).map(m => m.id), when) !== null;
  let picked = [], faces = null, rolled = 0, seconds = 60, deadline = null;
  let state = { mood: null, turns: {}, used: [], results: [] }, step = 'mood', q = null, result = null;
  let timer = null, disposed = false, topicKey = null;
  const topics = new Map();
  const copy = (key, values = {}) => pack[key].replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(values, name) ? String(values[name]) : match);
  const root = text('', 'v2-group-talk', 'section');
  const style = text(STYLES, '', 'style'); root.appendChild(style);
  const bar = text('', 'v2-group-talk__bar', 'div');
  bar.appendChild(text(t('v2grouptalk.title'), 't-h2', 'h2'));
  const leave = () => { root.dispose(); onBack(); };
  bar.appendChild(button(t('v2grouptalk.back'), leave, 'back')); root.appendChild(bar);
  const body = text('', 'v2-group-talk__body', 'div'); root.appendChild(body);
  root.dispose = () => { disposed = true; clearTimeout(timer); state = { turns: {}, used: [], results: [] }; q = null; result = null; picked = []; faces = null; deadline = null; };
  host.appendChild(root);
  function bubble(value) {
    const node = text('', 'v2-group-talk__bubble', 'div');
    node.appendChild(Mascot({ kind: 'moon', size: 32, label: t('v2talk.yeona') }));
    node.appendChild(text(value)); body.appendChild(node);
  }
  function go(next) { if (disposed) return; clearTimeout(timer); step = next; paint(true); }
  function pickPair() {
    if (disposed || !pairAvailable) return;
    picked = []; faces = null; rolled = 0; seconds = 60; deadline = null; go('pick');
  }
  function choose(id) {
    if (disposed || step !== 'pick') return;
    picked = picked.includes(id) ? picked.filter(value => value !== id) : picked.length < 2 ? [...picked, id] : [picked[0], id];
    paint();
    // Keep keyboard focus on the same name while selection updates.
    body.querySelector(`[data-group-action="pair-member-${pairRoster.findIndex(m => m.id === id)}"]`)?.focus();
  }
  function startPair() {
    if (disposed || step !== 'pick' || picked.length !== 2) return;
    faces = pairDice(picked, when); rolled = 0;
    if (faces) { pickTopic(); go('dice'); }
  }
  // One sitting only: a different pair moves on to a topic nobody has talked about yet.
  function pickTopic() {
    const pair = picked.map(String).sort().join('|');
    let index = Number(pairTopic(faces).split('.').pop());
    const taken = new Set(topics.values());
    if (!topics.has(pair)) {
      while (taken.has(index) && taken.size < 6) index = (index + 1) % 6;
      topics.set(pair, index);
    }
    topicKey = `pair.topic.${topics.get(pair)}`;
  }
  function rollPair(index) {
    if (disposed || step !== 'dice' || index !== rolled) return;
    rolled += 1;
    if (rolled === 2) go('topic'); else paint(true);
  }
  function finishPair() {
    if (disposed || step !== 'topic' || deadline === null) return;
    deadline = null; go('close');
  }
  function startMinute() {
    if (disposed || step !== 'topic' || deadline !== null) return;
    deadline = Date.now() + 60000; paint(true);
    const live = body.querySelector('[data-pair-seconds]');
    const tick = () => {
      if (disposed || step !== 'topic' || deadline === null) return;
      seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      if (seconds === 0) { finishPair(); return; }
      live.textContent = copy('pair.seconds', { seconds }); timer = setTimeout(tick, 1000);
    };
    timer = setTimeout(tick, 1000);
  }
  function pairDiceSlots() {
    const dice = text('', 'v2-group-talk__pair', 'div');
    picked.forEach((id, index) => {
      const slot = text('', 'v2-group-talk__die', 'div');
      slot.appendChild(text(pairRoster.find(m => m.id === id).name, '', 'strong'));
      if (index < rolled) {
        const pips = text('', 'v2-group-talk__pip', 'span'); pips.setAttribute('aria-hidden', 'true');
        for (const position of [[5], [1,9], [1,5,9], [1,3,7,9], [1,3,5,7,9], [1,3,4,6,7,9]][faces[index]]) {
          const pip = document.createElement('i'); pip.style.gridArea = `${Math.ceil(position / 3)} / ${(position - 1) % 3 + 1}`; pips.appendChild(pip);
        }
        slot.appendChild(pips); slot.appendChild(text(copy('pair.face', { count: faces[index] + 1 })));
      } else {
        const roll = button(copy('pair.roll'), () => rollPair(index), `pair-roll-${index}`, 'btn btn--primary');
        roll.disabled = index !== rolled; slot.appendChild(roll);
        if (index !== rolled) slot.appendChild(text(copy('pair.waiting'), 'v2-group-talk__note'));
      }
      dice.appendChild(slot);
    });
    body.appendChild(dice);
  }
  function paintPair() {
    body.appendChild(text(copy('pair.title'), 'v2-group-talk__question', 'h3'));
    if (step === 'pick') {
      bubble(copy('pair.pick'));
      const choices = text('', 'v2-group-talk__names', 'div');
      pairRoster.forEach((m, index) => {
        const choice = button(m.name, () => choose(m.id), `pair-member-${index}`, 'v2-group-talk__choice');
        choice.setAttribute('aria-pressed', String(picked.includes(m.id))); choices.appendChild(choice);
      });
      body.appendChild(choices);
      const status = text(copy('pair.picked', { count: picked.length }), 'v2-group-talk__note'); status.setAttribute('role', 'status'); body.appendChild(status);
      const start = button(copy('pair.start'), startPair, 'pair-start', 'btn btn--primary'); start.disabled = picked.length !== 2; body.appendChild(start);
      body.appendChild(button(copy('pair.skip'), () => go('kind'), 'pair-skip'));
    } else if (step === 'dice') {
      bubble(copy('pair.dice')); pairDiceSlots();
    } else if (step === 'topic') {
      pairDiceSlots(); bubble(copy('pair.topic'));
      const topic = text(copy(topicKey),'v2-group-talk__card v2-group-talk__question'); body.appendChild(topic);
      const live = text(copy('pair.seconds', { seconds }), 'v2-group-talk__count');
      live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite'); live.setAttribute('aria-atomic', 'true'); live.setAttribute('data-pair-seconds', ''); body.appendChild(live);
      body.appendChild(deadline === null
        ? button(copy('pair.timerStart'), startMinute, 'pair-timer-start', 'btn btn--primary')
        : button(copy('pair.stop'), finishPair, 'pair-stop', 'btn btn--primary'));
    } else if (step === 'close') {
      const [a, b] = picked.map(id => pairRoster.find(m => m.id === id));
      bubble(copy(closingKey(a.element, b.element)));
      body.appendChild(text(copy('pair.note'), 'v2-group-talk__note'));
      body.appendChild(button(copy('pair.another'), pickPair, 'pair-another', 'btn btn--primary'));
      body.appendChild(button(copy('pair.kinds'), () => go('kind'), 'pair-kinds'));
      body.appendChild(button(copy('pair.board'), leave, 'pair-board'));
    }
  }
  function ask(kind = state.kind) {
    const next = nextQuestion(state, kind, pack); if (!next) return;
    state = next.state; q = next.question; result = null; go('question');
  }
  function reveal(picked) {
    if (disposed || step !== 'vote') return;
    const same = state.kind === 'same';
    if (same && (!Number.isInteger(picked) || picked < 0 || picked > roster.length)) return;
    const guess = same ? sameGuess(roster, q) : sajuAnswer(roster, q, state.used);
    if (!same && guess !== null) {
      if (state.used.includes(guess)) state.used = [];
      state.used = [...state.used, guess];
    }
    const more = same ? (picked * 2 === roster.length ? null : picked * 2 > roster.length ? 0 : 1) : picked;
    result = { picked, guess, match: guess !== null && more !== null && more === guess };
    state.results = [...state.results, { match: result.match }]; go('result');
  }
  function countdown() {
    if (step !== 'question') return;
    go('countdown');
    const live = text(copy('countdown.3'), 'v2-group-talk__count'); live.setAttribute('role', 'status'); body.appendChild(live);
    let n = 3;
    const tick = () => {
      if (disposed) return;
      n -= 1;
      if (n === 0) { go('vote'); return; }
      live.textContent = copy(`countdown.${n}`); timer = setTimeout(tick, 700);
    };
    timer = setTimeout(tick, 700);
  }
  function card() {
    const node = text('', 'v2-group-talk__card', 'section');
    node.appendChild(text(copy('round', { round: tally(state).round + (step === 'result' ? 0 : 1) }), 'v2-group-talk__note'));
    node.appendChild(text(q.text, 'v2-group-talk__question', 'h3'));
    if (state.kind === 'same') {
      const options = text('', 'v2-group-talk__pair', 'div');
      for (const value of [q.a0, q.a1]) options.appendChild(text(value)); node.appendChild(options);
    }
    body.appendChild(node);
  }
  function paint(focus = false) {
    body.replaceChildren(); root.setAttribute('data-group-step', step);
    const inPair = pairAvailable && ['pick', 'dice', 'topic', 'close'].includes(step);
    if (inPair) root.setAttribute('data-pair', ''); else root.removeAttribute('data-pair');
    style.textContent = inPair ? STYLES + PAIR_STYLES : STYLES;
    if (inPair) {
      paintPair();
    } else if (step === 'mood') {
      bubble(copy('open'));
      const people = text('', 'v2-group-talk__members', 'div');
      for (const m of roster) people.appendChild(text(m.name, 'v2-group-talk__member', 'span'));
      body.appendChild(people); bubble(copy('count', { count: roster.length }));
      for (const mood of MOODS) {
        const choice = button(copy(`mood.${mood}.label`), () => { state.mood = mood; go('kind'); }, mood, 'v2-group-talk__choice');
        choice.appendChild(text(copy(`mood.${mood}.sub`), 'v2-group-talk__note', 'span')); body.appendChild(choice);
      }
      body.appendChild(button(t('v2grouptalk.pass'), () => go('kind'), 'pass'));
    } else if (step === 'kind') {
      if (state.mood) {
        body.appendChild(text(copy(`mood.${state.mood}.label`), 'v2-group-talk__answer'));
        bubble(copy(`mood.${state.mood}.echo`));
      }
      bubble(copy('chooseKind'));
      for (const { kind, recommended } of kindOrder(state.mood)) {
        const choice = button(copy(`kind.${kind}.label`), () => ask(kind), kind, 'v2-group-talk__choice');
        if (recommended) { choice.setAttribute('data-recommended', 'true'); choice.appendChild(text(copy('recommend'), 'v2-group-talk__tag', 'span')); }
        choice.appendChild(text(copy(`kind.${kind}.sub`), 'v2-group-talk__note', 'span')); body.appendChild(choice);
      }
      body.appendChild(button(t('v2grouptalk.pass'), () => ask(kindOrder(state.mood)[0].kind), 'pass'));
    } else if (step === 'next') {
      bubble(copy('next')); body.appendChild(button(t('v2grouptalk.back'), leave, 'return'));
    } else {
      card();
      const same = state.kind === 'same';
      if (step === 'question') {
        bubble(copy(same ? 'raise' : 'point'));
        body.appendChild(button(t('v2grouptalk.countStart'), countdown, 'countStart', 'btn btn--primary'));
        body.appendChild(button(t('v2grouptalk.pass'), () => ask(), 'pass'));
      } else if (step === 'vote') {
        bubble(copy(same ? 'hands' : 'pickMost'));
        if (same) {
          // No names, member ids or name selections in the same-answer game.
          const select = document.createElement('select'); select.setAttribute('aria-label', copy('hands'));
          for (let n = 0; n <= roster.length; n += 1) {
            const option = text(copy('votes', { count: n }), '', 'option'); option.value = String(n); select.appendChild(option);
          }
          select.value = '0'; body.appendChild(select);
          body.appendChild(button(copy('allDone'), () => reveal(Number(select.value)), 'allDone', 'btn btn--primary'));
        } else {
          const choices = text('', 'v2-group-talk__names', 'div');
          roster.forEach((m, index) => choices.appendChild(button(m.name, () => reveal(m.id), `member-${index}`, 'v2-group-talk__choice')));
          body.appendChild(choices); body.appendChild(button(copy('tie'), () => reveal(null), 'tie'));
        }
        body.appendChild(button(t('v2grouptalk.pass'), () => ask(), 'pass'));
      } else if (step === 'result') {
        const panel = text('', 'v2-group-talk__card', 'section'), pair = text('', 'v2-group-talk__pair', 'div');
        if (same) {
          [result.picked, roster.length - result.picked].forEach((count, index) => {
            const col = text('', '', 'div'); col.appendChild(text(index === 0 ? q.a0 : q.a1));
            col.appendChild(text(copy('votes', { count }), '', 'strong')); pair.appendChild(col);
          });
          panel.appendChild(pair); panel.appendChild(text(copy('sajuGuess'), 'v2-group-talk__note'));
          panel.appendChild(text(result.guess === null ? copy('unknown') : result.guess === 0 ? q.a0 : q.a1));
        } else {
          for (const [key, id] of [['groupAnswer', result.picked], ['sajuAnswer', result.guess]]) {
            const col = text('', '', 'div'); col.appendChild(text(copy(key), 'v2-group-talk__note'));
            // Names are standalone text, never interpolated into a sentence or markup.
            col.appendChild(text(roster.find(m => m.id === id)?.name || copy('unknown'), '', 'strong')); pair.appendChild(col);
          }
          panel.appendChild(pair);
          const chosen = roster.find(m => m.id === result.guess);
          if (chosen) panel.appendChild(text(copy(`why.${chosen.element}`)));
        }
        panel.appendChild(text(copy(same ? result.match ? 'sameMatch' : 'sameMiss' : result.match ? 'match' : 'miss')));
        panel.appendChild(text(copy('note'), 'v2-group-talk__note'));
        panel.appendChild(text(copy('soFar', tally(state)), 'v2-group-talk__note')); body.appendChild(panel);
        body.appendChild(button(t('v2grouptalk.again'), () => ask(), 'again', 'btn btn--primary'));
        body.appendChild(button(t('v2grouptalk.changeKind'), () => go('kind'), 'changeKind'));
        body.appendChild(button(t('v2grouptalk.nextGame'), () => pairAvailable ? pickPair() : go('next'), 'nextGame'));
      }
    }
    if (focus) { body.setAttribute('tabindex', '-1'); body.focus({ preventScroll: true }); }
  }
  paint(); return root;
}
