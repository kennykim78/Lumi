/* Bomb game screens, frames 20-24 and 26-29 of the approved mockup (frame 25: close-friend questions,
 * behind v2PlayClose). Memory only. All words come from content/ko/_play/bomb.json and penalty.json.
 * The end time lives in the round state alone: nothing about it is ever written to the screen.
 * The fuse burns only while its screen is up and the phone shows it. */
import { useSheet } from '../shell.js';
import { createRound, isExploded, paceAt, pass, targets, tick, summary } from '../rules/bomb.js';
import { createDraw } from '../draw.js';
import { face, prop, FACE_NAMES } from '../art/base.js';
import { lobbyText } from './lobby.js';
import { keepAwake } from './awake.js';
import { carry } from './paused.js';
import { focusIfLost } from './hold.js';
import { isSpicyOptedOut } from '../../settingsStore.js';

/* Frame 24: the pace changes and the end differ every time and have nothing to do with each other.
 * The ranges are our choice, around the drawing's 6 s slow, 4 s fast, 6 s slow again. */
export const PACE = Object.freeze({
  fastAt: Object.freeze([4000, 9000]), fastFor: Object.freeze([3000, 6000]), againFor: Object.freeze([4000, 9000]),
});

const STEP_MS = 100;
const TICK_EVERY = { slow: 900, fast: 300, again: 1300 };
const QUESTIONS = ['naming', 'letters', 'us', 'imagine', 'sound', 'opposite', 'body', 'three', 'pick', 'slot', 'romance', 'close'];
/* Penalties a person can do; "lucky" and the wheel buckets are not penalties. */
const PENALTIES = ['body', 'act', 'sound', 'each-other', 'until-next', 'draw', 'talk'];

/** A count as said before the counter word ("twelve times"); digits from 100 and for 0. */
export function countWord(word, n) {
  if (!Number.isInteger(n) || n < 1 || n > 99) return String(n);
  if (n === 20) return word('count.20.alone');
  const tens = n - (n % 10), ones = n % 10;
  return (tens ? word(`count.${tens}`) : '') + (ones ? word(`count.${ones}`) : '');
}

/* The bomb of frames 20-25. */
const BOMB = '<g transform="translate(2 4)">'
  + '<path d="M66 22q6-16 20-12" fill="none" stroke="var(--wood-dark)" stroke-width="5" stroke-linecap="round"/>'
  + '<path class="spark" d="M90 0l3 7 8-1-5 6 5 7-8-1-4 7-3-8-8-1 7-5-2-8 7 4Z" fill="var(--mascot-sun-body)" stroke="var(--d-i)" stroke-width="1.500" stroke-linejoin="round"/>'
  + '<rect x="52" y="18" width="20" height="13" rx="4" transform="rotate(22 62 24)" fill="var(--mascot-block-ink)"/>'
  + '<circle cx="50" cy="62" r="36" fill="var(--mascot-moon-ink)"/>'
  + '<path d="M26 50q5-12 15-15" fill="none" stroke="var(--mascot-moon-body)" stroke-width="5" stroke-linecap="round"/>'
  /* One face per pace (frames 21-23); the stylesheet shows the one that fits. */
  + '<g class="bf-slow"><g class="eye"><circle cx="38" cy="60" r="4" fill="var(--surface)"/><circle cx="62" cy="60" r="4" fill="var(--surface)"/></g>'
  + '<path d="M43 71q7 7 14 0" fill="none" stroke="var(--surface)" stroke-width="3.500" stroke-linecap="round"/></g>'
  + '<g class="bf-fast"><path d="M34 56l9 5-9 5M66 56l-9 5 9 5" fill="none" stroke="var(--surface)" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>'
  + '<path d="M42 77q4-5 8 0t8 0" fill="none" stroke="var(--surface)" stroke-width="3.500" stroke-linecap="round"/></g>'
  + '<g class="bf-again"><g class="look"><circle cx="38" cy="60" r="7" fill="var(--surface)"/><circle cx="62" cy="60" r="7" fill="var(--surface)"/>'
  + '<circle cx="40.500" cy="60" r="3" fill="var(--mascot-block-ink)"/><circle cx="64.500" cy="60" r="3" fill="var(--mascot-block-ink)"/></g>'
  + '<path d="M44 76h12" fill="none" stroke="var(--surface)" stroke-width="3.500" stroke-linecap="round"/></g>'
  + '<ellipse cx="29" cy="70" rx="5" ry="3" fill="var(--mascot-moon-cheek)"/><ellipse cx="71" cy="70" rx="5" ry="3" fill="var(--mascot-moon-cheek)"/></g>';
const bombArt = (width, height) => `<svg viewBox="0 0 110 104" width="${width}" height="${height}" aria-hidden="true">${BOMB}</svg>`;

const BEAT = 'h70l4-7 5 7 4-24 6 42 5-18h66';
const ECG = '<svg class="ecg" viewBox="0 0 360 70" preserveAspectRatio="none" aria-hidden="true"><g>'
  + `<path class="ecg-slow" d="M-20 35${BEAT.repeat(5)}"/><path class="ecg-fast" d="M-20 35${'h10l4-7 5 7 4-24 6 42 5-18h6'.repeat(12)}"/></g></svg>`;
const DIAL = '<svg viewBox="0 0 150 150" aria-hidden="true">'
  + Array.from({ length: 12 }, (_, i) => `<path d="M75 6v${i % 3 ? 5 : 9}" stroke="var(--pc)" stroke-width="${i % 3 ? 2 : 3.5}" stroke-linecap="round" transform="rotate(${i * 30} 75 75)"/>`).join('')
  + '<g class="hand"><path d="M75 75V19" stroke="var(--pc-ink)" stroke-width="5" stroke-linecap="round"/>'
  + '<path d="M75 8l7 13H68Z" fill="var(--pc-ink)" stroke="var(--pc-ink)" stroke-width="2" stroke-linejoin="round"/></g></svg>';

const at = (transform, body) => `<g transform="${transform}">${body}</g>`;
const faceName = index => FACE_NAMES[index % FACE_NAMES.length];
/** Two players' faces side by side, as on frames 27 and 28. */
const pairArt = (a, b, middle) => '<svg viewBox="0 0 280 150" width="280" height="150" aria-hidden="true">'
  + at('translate(22 38) rotate(-5 47 47)', face(faceName(a), { width: 94.5 }))
  + at('translate(164 38) rotate(5 47 47)', face(faceName(b), { width: 94.5, delay: '0.73' })) + middle + '</svg>';
const SPARK = '<path class="beat" d="M146 14l-16 26h14l-8 24 24-32h-14l8-18Z" fill="var(--wood)" stroke="var(--wood-dark)" stroke-width="2" stroke-linejoin="round"/>';
const SLIDE = '<path class="slide" fill="none" stroke="var(--primary)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" d="M126 34h30m-9-9 9 9-9 9"/>';
const ARROW = '<svg viewBox="0 0 60 24" width="60" height="24" aria-hidden="true"><path class="slide" d="M4 12h48m-9-8 9 8-9 8" fill="none" stroke="var(--primary)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/* Frame 26: the burst, with the face of whoever held the bomb. */
const boomArt = index => '<svg viewBox="0 0 280 220" width="280" height="220" aria-hidden="true">'
  + '<path class="burst" d="m140 6 24 48 54-30-16 56 66 8-54 34 42 48-66-8-4 52-46-40-46 40-4-52-66 8 42-48-54-34 66-8-16-56 54 30Z" fill="var(--wood)" stroke="var(--mascot-sun-ray)" stroke-width="6" stroke-linejoin="round"/>'
  + '<circle cx="140" cy="112" r="56" fill="var(--surface)"/>'
  + at('translate(97 68)', `<g class="shk">${face(faceName(index), { width: 86 })}</g>`)
  + '<path d="M112 84q-8-6-6-16M170 86q10-4 10-14M140 62v-12" stroke="var(--mascot-moon-ink)" stroke-width="4" stroke-linecap="round" fill="none"/></svg>';

/** Vibration and a short tick. A browser without them stays silent. */
function deviceEffects() {
  let muted = false, audio = null;
  const buzz = pattern => { if (!muted) globalThis.navigator?.vibrate?.(pattern); };
  /* iOS keeps a context suspended unless it is made or resumed inside a tap. */
  function unlock() {
    const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (muted || !Context) return;
    try {
      audio ??= new Context();
      if (audio.state !== 'running') audio.resume?.()?.catch?.(() => {});
    } catch { /* no sound on this phone */ }
  }
  function beep(frequency, seconds) {
    if (muted || !audio) return;
    try {
      const tone = audio.createOscillator(), gain = audio.createGain();
      tone.frequency.value = frequency;
      gain.gain.value = 0.08;
      tone.connect(gain);
      gain.connect(audio.destination);
      tone.start();
      tone.stop(audio.currentTime + seconds);
    } catch { /* no sound on this phone */ }
  }
  return {
    unlock,
    close() {
      try { audio?.close?.()?.catch?.(() => {}); } catch { /* already closed */ }
      audio = null;
    },
    tick(phase) { beep(phase === 'fast' ? 1100 : 800, 0.04); if (phase === 'fast') buzz(30); },
    bang() { beep(110, 0.5); buzz([200, 80, 400]); },
    stop() { globalThis.navigator?.vibrate?.(0); },
    setMuted(value) { muted = value; if (value) globalThis.navigator?.vibrate?.(0); },
  };
}

/**
 * @param {object} options
 * @param {object} options.shell mounted play shell
 * @param {object} options.pack loaded bomb pack
 * @param {object} [options.parts] loaded parts pack; with it, a round left by Back can be taken up again
 * @param {object} [options.penaltyPack] without it frame 26 has no penalty draw
 * @param {{ name: string }[]} options.players 2 to 8
 * @param {number[]} [options.order] seat order as player indexes (lobby setup.order)
 * @param {boolean} [options.close] close-friend switch at the start (lobby setup.close)
 * @param {object} [options.closePack] bomb.close.json; used only with flags.v2PlayClose
 * @param {{ v2PlayClose?: boolean, v2PlayRomance?: boolean }} [options.flags]
 * @param {object} [options.ending] the shared ending (job A6), all optional:
 *   pairLine(a, b) headline of frame 28; cards = number of cards (dots), or cards(index);
 *   onNext(loser, showSummary, showAgain) shows the other cards; paint(box, index, redo) adds the shared blocks to frame 29.
 * @param {() => void} [options.onBack] back on frame 20; without it the shell closes
 * @param {() => void} [options.onOtherGame]
 * @param {boolean} [options.muted] sound and vibration off from the start
 * @param {(muted: boolean) => void} [options.onMute] the switch on frame 20 was used
 * @param {(on: boolean) => void} [options.onClose] the close-friend switch on frame 20 was used
 */
export function openBomb({ shell, pack, parts = null, penaltyPack = null, players, order = null, close = false, closePack = null, flags = {},
  ending = {}, onBack = null, onOtherGame, pace = PACE, random = Math.random,
  now = () => performance.now(), effects = deviceEffects(), storage, seed, muted: startMuted = false, onMute = null, onClose = null, earlier = null, doc = document }) {
  const words = { ...pack.ui.label, ...pack.ui.sentence };
  const t = (key, vars = {}) => {
    if (!Object.hasOwn(words, key)) throw new Error(`play bomb: no text "${key}"`);
    return words[key].replace(/\{(\w+)\}/g, (_, name) => String(vars[name]));
  };
  const count = n => countWord(t, n);
  const seats = order ? [...order] : players.map((_, index) => index);
  const name = index => players[index].name;
  // Asked each time: a paused game must not bring close content back after an opt-out.
  const canClose = () => flags.v2PlayClose === true && !!closePack && !isSpicyOptedOut();
  let closeOn = canClose() && close, muted = startMuted;
  if (muted) effects.setMuted(true);
  const drawOptions = { ...(storage && { storage }), ...(seed !== undefined && { seed }), romance: flags.v2PlayRomance === true };
  const draws = new Map();
  /* burnt: ms of fuse already used; since: when it last began to burn, null while it stands still. */
  let round = null, question = '', burnt = 0, since = null, lastTick = 0;
  /* resume: the screen Back left, offered on frame 20; penalty: the one drawn this round. */
  let resume = null, penalty = '', over = false;
  const held = carry(earlier, () => (resume && !over ? (quiet = muted) => {
    if (closeOn && !canClose()) return showStart(); // opted out since it was paused
    muted = quiet;
    effects.setMuted(muted);
    effects.unlock?.();
    resume();
  } : null));
  /* The switch was used on a paused game: its page may no longer fit, but the game is still this one. */
  let dropped = false;

  useSheet('play-bomb.css', doc);
  keepAwake(shell, doc);
  shell.onCleanup(() => effects.close?.());

  const el = (tag, className = '', text = '') => {
    const node = doc.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const drawn = (tag, className, art) => { const node = el(tag, className); node.innerHTML = art; return node; };
  const add = (parent, ...children) => { children.forEach(child => parent.appendChild(child)); return parent; };
  const labelled = (node, label) => { node.setAttribute('role', 'img'); node.setAttribute('aria-label', label); return node; };
  const head = (text, sub) => {
    const box = add(el('div', 'h'), el('h3', '', text));
    if (sub) add(box, el('p', '', sub));
    return box;
  };
  /** A button that works only while its own screen is up. */
  const button = (screen, className, text, fn) => {
    const node = el('button', className, text);
    node.type = 'button';
    node.addEventListener('click', () => { if (shell.current === screen) fn(); });
    return node;
  };
  const show = (title, { tag = null, back = showStart, paint }) => shell.show({ title, tag, onBack: back, paint });
  const countTag = () => shell.countTag(players.length, String(players.length));
  const leave = again => () => { resume = again; showStart(); };

  /* Frame 20. */
  function showStart() {
    if (held.moved()) return;
    if (closeOn && !canClose()) { closeOn = false; if (resume) { resume = null; dropped = true; } }
    show(t('title'), {
      tag: countTag(), back: onBack,
      paint(body, foot, screen) {
        body.className = 'body body--mid';
        const art = labelled(drawn('div', 'art bm-intro', bombArt(200, 189)), t('art.bomb'));
        add(body, art, head(t('start.head')));
        const earlierOrOwn = held.paused();
        const again = parts && earlierOrOwn ? button(screen, 'quiet', lobbyText(parts)('resume'), () => {
          if (closeOn && !canClose()) return showStart(); // opted out since this page was drawn
          earlierOrOwn(muted);
        }) : null;
        if (canClose()) {
          const row = drawn('div', 'spicy bm-spicy', prop('moodHot'));
          const knob = el('span');
          const toggle = button(screen, 'togb', '', () => {
            closeOn = !closeOn;
            paintToggle();
            onClose?.(closeOn);
            if (held.paused()) { resume = null; dropped = true; held.forget(); again?.remove(); }
          });
          const paintToggle = () => {
            knob.className = closeOn ? 'tog on' : 'tog';
            toggle.setAttribute('aria-checked', String(closeOn));
          };
          toggle.setAttribute('role', 'switch');
          toggle.setAttribute('aria-label', t('close'));
          paintToggle();
          add(body, add(row, el('b', '', t('close')), add(toggle, knob)));
        }
        const sound = button(screen, 'quiet', t(muted ? 'sound.on' : 'sound.off'), () => {
          muted = !muted;
          effects.setMuted(muted);
          effects.unlock?.(); // this tap may be the last one before the fuse burns
          onMute?.(muted);
          sound.textContent = t(muted ? 'sound.on' : 'sound.off');
        });
        add(foot, button(screen, 'btn', t('start', { name: name(seats[0]) }), light),
          ...(again ? [again] : []), sound);
      },
    });
  }

  function nextQuestion() {
    const withClose = closeOn && canClose();
    let draw = draws.get(withClose);
    if (!draw) {
      const source = withClose ? { ...pack, buckets: { ...pack.buckets, ...closePack.buckets } } : pack;
      draw = createDraw({ ...drawOptions, pack: source, buckets: QUESTIONS, freshFirst: true });
      draws.set(withClose, draw);
    }
    const [item] = draw.pick(1);
    if (!item) return; // every item of the session is used: the last question stays
    draw.mark(item);
    question = item.text.replace(/\.$/, ''); // frame 22: a question has no full stop
  }

  function light() {
    resume = null;
    penalty = '';
    over = false;
    held.forget();
    effects.unlock?.();
    round = createRound({ players: seats, starter: seats[0], pace }, random);
    burnt = 0;
    since = null;
    lastTick = 0;
    nextQuestion();
    showFuse();
  }

  const elapsed = () => burnt + (since === null ? 0 : Math.max(0, now() - since));
  const halt = () => { burnt = elapsed(); since = null; };
  const burn = () => { if (since === null && doc.visibilityState !== 'hidden') since = now(); };
  const seen = () => (doc.visibilityState === 'hidden' ? halt() : burn());
  const leaveFuse = () => { halt(); leave(showFuse)(); };
  /* Drawn when the fuse was lit, apart from the end time. */
  const phaseNow = ms => paceAt(round, ms);

  /* Goes off if the time is up. */
  function blown() {
    const ms = elapsed();
    if (!isExploded(round, ms)) return false;
    round = tick(round, ms);
    showBoom();
    effects.bang();
    return true;
  }

  /* Frames 21-25. */
  function showFuse() {
    const holder = round.holder, others = targets(round), crowded = others.length > 3;
    const tag = el('span', 'tag tag--who bm-who');
    tag.setAttribute('role', 'img');
    tag.setAttribute('aria-label', t('holding', { name: name(holder) }));
    add(tag, drawn('span', '', face(faceName(holder), { width: 24 })), el('span', '', name(holder)));
    show(t('title'), {
      tag, back: leaveFuse,
      paint(body, foot, screen) {
        burn();
        doc.addEventListener?.('visibilitychange', seen);
        const bomb = labelled(drawn('div', 'bombs', bombArt(crowded ? 72 : 94, crowded ? 68 : 89)), t('art.bomb'));
        const dial = add(el('div', 'dial'), drawn('div', 'face', DIAL), bomb);
        const word = el('p', 'word');
        add(body, add(el('div', crowded ? 'pace pace--small' : 'pace'), drawn('div', 'wave', ECG), dial, word));
        add(body, head(question), el('p', 'ask', t('pass.ask')));
        const names = el('div', crowded ? 'names names--3 bm-names' : 'names');
        for (const to of others) {
          const choice = drawn('button', 'name', face(faceName(to), { width: crowded ? 52 : 60, delay: (2.67 + to * 0.73).toFixed(2) }));
          choice.type = 'button';
          add(choice, el('b', '', name(to)));
          choice.addEventListener('click', () => {
            if (shell.current !== screen || blown()) return;
            effects.unlock?.();
            round = pass(round, to, elapsed());
            nextQuestion();
            showFuse();
          });
          add(names, choice);
        }
        add(body, names);
        add(foot, button(screen, 'quiet', t('question.other'), () => {
          if (blown()) return;
          nextQuestion();
          showFuse();
        }));

        let phase = null;
        const paintPhase = next => {
          if (next === phase) return;
          phase = next;
          shell.root.className = `play-root pc-${phase}`;
          if (phase === 'fast') {
            word.textContent = '';
            word.replaceChildren(...['pace.tick', 'pace.tick', 'pace.tick', 'pace.last'].map(key => el('span', '', t(key))));
          } else {
            word.replaceChildren();
            word.textContent = t(phase === 'slow' ? 'pace.slow' : 'pace.again');
          }
        };
        paintPhase(phaseNow(elapsed()));
        screen.every(() => {
          // Node 20 mock timers fire an interval again after it cleared itself (CI).
          if (shell.current !== screen || blown()) return;
          const ms = elapsed();
          paintPhase(phaseNow(ms));
          if (ms - lastTick >= TICK_EVERY[phase]) { lastTick = ms; effects.tick(phase); }
        }, STEP_MS);
        screen.onCleanup(() => {
          doc.removeEventListener?.('visibilitychange', seen);
          effects.stop();
        });
      },
    });
  }

  /* Frame 26. The bang is not here: coming back to this screen is silent. */
  function showBoom() {
    const loser = round.loser, total = round.passes.length;
    show(t('title'), {
      back: leave(showBoom),
      paint(body, foot, screen) {
        body.className = 'body body--mid boom';
        const art = labelled(drawn('div', 'art bm-boom', boomArt(loser)), t('art.boom'));
        const sub = total ? t('boom.after', { n: count(total) }) : t('boom.none');
        add(body, art, head(t('boom.head', { name: name(loser) }), sub));
        if (!penaltyPack) return void add(foot, button(screen, 'btn', t('penalty.done'), showPath));
        const showPenalty = () => {
          const said = el('p', 'say', penalty);
          add(body, said);
          foot.replaceChildren(button(screen, 'btn', t('penalty.done'), showPath));
          return said;
        };
        if (penalty) return void showPenalty();
        const drawButton = button(screen, 'btn', t('penalty.draw', { name: name(loser) }), () => {
          const draw = createDraw({ ...drawOptions, pack: penaltyPack, buckets: PENALTIES });
          const [item] = draw.pick(1);
          draw.mark(item);
          penalty = item.text;
          const said = showPenalty();
          shell.repainted?.(); // the results button now lies under part of this one
          said.setAttribute('tabindex', '-1'); // the pressed button is gone: move to the text so it is read out
          focusIfLost(doc, said);
        });
        add(foot, drawButton, button(screen, 'quiet', t('penalty.none'), showPath));
      },
    });
  }

  /* Frame 27. */
  function showPath() {
    const { topPairs } = summary(round);
    const flows = seats.flatMap(from => seats.filter(to => to !== from)
      .map(to => ({ from, to, n: round.passes.filter(([f, x]) => f === from && x === to).length })))
      .filter(flow => flow.n > 0).sort((a, b) => b.n - a.n).slice(0, 3);
    show(t('path.title'), {
      tag: countTag(), back: leave(showPath),
      paint(body, foot, screen) {
        const [top] = topPairs;
        if (top) {
          add(body, drawn('div', 'art bm-pair', pairArt(top.a, top.b, SPARK)),
            head(t('path.head', { a: name(top.a), b: name(top.b), n: count(top.count) })));
        } else add(body, head(t('path.none')));
        const list = el('div', 'flows');
        for (const { from, to, n } of flows) {
          const who = index => labelled(drawn('span', '', face(faceName(index), { width: 46 })), t('person', { name: name(index) }));
          add(list, add(el('div', 'flow'), who(from), drawn('span', '', ARROW), who(to), el('b', '', t('times', { n }))));
        }
        add(body, list);
        add(foot, button(screen, 'btn', t('match.button'), showMatch));
      },
    });
  }

  /* Frame 28. Without a pass there is nobody to pair with: straight to the results. */
  function showMatch() {
    const loser = round.loser, record = summary(round).byPlayer[loser];
    const [partner] = record.mostTo;
    const done = () => showSummary(loser);
    const next = () => (ending.onNext ? ending.onNext(loser, done, partner === undefined ? showPath : showMatch) : done());
    if (partner === undefined) return next();
    const cards = typeof ending.cards === 'function' ? ending.cards(loser) : ending.cards;
    show(t('match.title', { name: name(loser) }), {
      back: showPath,
      paint(body, foot, screen) {
        body.className = 'body body--mid';
        add(body, drawn('div', 'art bm-pair', pairArt(loser, partner, SLIDE)),
          head(ending.pairLine?.(loser, partner) ?? t('match.head'),
            t('match.gave', { name: name(partner), n: count(record.to[partner]) })));
        if (cards > 1) {
          const dots = labelled(el('div', 'dots'), t('dots.label', { total: cards, n: 1 }));
          add(dots, ...Array.from({ length: cards },(_, i) => el('i', i ? '' : 'on')));
          add(body, dots);
        }
        add(foot, button(screen, 'btn', t('match.next'), next));
      },
    });
  }

  /* Frame 29. */
  function showSummary(selected) {
    over = true;
    const result = summary(round), record = result.byPlayer[selected], out = selected === round.loser;
    const paired = summary(round).byPlayer[round.loser].mostTo.length > 0;
    show(t('sum.title'), {
      tag: countTag(), back: paired ? showMatch : showPath,
      paint(body, foot, screen) {
        const sum = el('div', 'sum');
        const whos = el('div', 'whos');
        for (const index of seats) {
          const who = drawn('button', '', face(faceName(index), { width: 34, delay: (2.49 + index * 0.73).toFixed(2) }));
          who.type = 'button';
          who.setAttribute('aria-pressed', String(index === selected));
          who.setAttribute('aria-label', t('sum.who', { name: name(index) }));
          add(who, el('span', '', name(index)));
          who.addEventListener('click', () => { if (shell.current === screen) showSummary(index); });
          add(whos, who);
        }
        const shead = add(el('div', 'shead bm-shead'), drawn('span', 'bm-hero', face(faceName(selected), { width: 72 })),
          add(el('div'), el('h3', '', t(out ? 'sum.out' : 'sum.safe', { name: name(selected) })),
            el('p', '', t(out ? 'sum.out.why' : 'sum.safe.why'))));

        const title = add(el('h4'), drawn('span', '', prop('bomb', { width: 42, height: 32 })), el('span', '', t('sum.record')));
        const stats = add(el('div', 'stats'), ...[['sum.total', result.total], ['sum.gave', record.gave], ['sum.got', record.got]]
          .map(([key, n]) => add(el('span'), el('b', '', t('times', { n })), el('em', '', t(key)))));
        const box = add(el('section', 'box'), title, stats);
        if (record.gave) {
          const bars = el('div', 'bars bm-bars');
          const others = seats.filter(index => index !== selected).sort((a, b) => record.to[b] - record.to[a]);
          for (const to of others) {
            const bar = el('i');
            bar.setAttribute('style', `--w:${Math.round((record.to[to] / record.gave) * 100)}%`);
            add(bars, add(el('div'), drawn('span', '', face(faceName(to), { width: 34 })), el('b', '', name(to)), bar,
              el('em', '', t('times', { n: record.to[to] }))));
          }
          add(box, el('h5', '', t('sum.to')), bars);
        }
        const [top] = result.topPairs;
        if (top) {
          const sent = (from, to) => result.byPlayer[from].to[to];
          const even = sent(top.a, top.b) === sent(top.b, top.a);
          const pics = drawn('span', 'pic pic--two', face(faceName(top.a), { width: 32 }) + face(faceName(top.b), { width: 32 }));
          const lines = add(el('span'), el('small', '', even ? t('sum.pair.even', { n: count(sent(top.a, top.b)) }) : t('sum.pair.both')),
            el('strong', '', t('sum.pair', { a: name(top.a), b: name(top.b) })));
          add(box, el('h5', '', t('sum.pair.title')),
            add(el('ul', 'rows bm-rows'), add(el('li'), pics, lines, el('em', '', t('times', { n: top.count })))));
        }
        add(sum, whos, shead, box);
        ending.paint?.(sum, selected, () => showSummary(selected), { seats: record.mostTo, text: t('sum.best.note') });
        add(body, sum);
        add(foot, button(screen, 'btn', t('sum.again'), fresh),
          button(screen, 'quiet', t('sum.other'), () => (onOtherGame ? onOtherGame() : shell.exit())));
      },
    });
  }

  /* From outside and from "once more" it is a new game. */
  function fresh() { resume = null; dropped = false; showStart(); }
  /** Opened again from the list: true when a paused game was still here. A finished one is not offered. */
  function reopen() {
    if (!held.paused() && (!dropped || over)) return false;
    showStart();
    return true;
  }

  showStart();
  return { showStart: fresh, reopen, handOff: held.handOff };
}
