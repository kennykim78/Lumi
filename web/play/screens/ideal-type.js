/* Ideal-type game, making the cards: frames 59-66 and 68-74 of the approved mockup (frame 67: the
 * close-friend card, behind v2PlayClose). Memory only; a photo never leaves the phone.
 * All words come from content/ko/_play/ideal-type.json and parts.json. */
import { useSheet } from '../shell.js';
import { coverOnHide, onVisibility } from './hold.js';
import { createGame, take, tray, trayOrder, TRAY, EXTRAS, EXTRA_POOL } from '../rules/ideal-type.js';
import { createDraw } from '../draw.js';
import { FACE_NAMES, prop } from '../art/base.js';
import { drumArt } from '../art/parts.js';
import { lobbyText } from './lobby.js';
import { carry } from './paused.js';
import { receiveText, whoTag } from './handover.js';
import { openSheet } from './sheet.js';
import { openIdealBattle } from './ideal-battle.js';
import { chipArt, coverArt, howArt, kindArt, pictureArt, spicyArt, PICTURE_NAMES } from './ideal-type-art.js';
import { keepAwake } from './awake.js';
import { isSpicyOptedOut } from '../../settingsStore.js';

/* [fewest, most] chips of the categories that need a "next" button; the others take one tap. */
const SEVERAL = { strength: [3, 3], flaw: [1, 2], close: [1, 2] };
/* Three narrow columns; the categories with longer answers get two. */
const THREE = ['strength', 'flaw', 'close', 'food', 'animal', 'hobby', 'season', 'music'];
const TWO_SHOWN = 4;
/* The extra categories of the last game, so the next one asks something else. */
const lastGame = { extras: [] };

/**
 * The extra kinds of one game: those this phone has not had yet come first, never one of `last`.
 * @returns {object} the bank with no other extra kind
 */
export function dealKinds(bank, { last = [], storage, seed } = {}) {
  const items = EXTRA_POOL.map((text, i) => ({ n: i + 1, text })).filter(({ text }) => bank[text]?.items?.length);
  const draw = createDraw({
    pack: { game: 'ideal-type-kinds', buckets: { kinds: { items } } }, buckets: ['kinds'],
    ...(storage && { storage }), ...(seed !== undefined && { seed }),
  });
  const chosen = draw.pick(items.length).filter(({ text }) => !last.includes(text)).slice(0, EXTRAS);
  chosen.forEach(item => draw.mark(item));
  const names = new Set(chosen.map(item => item.text));
  return Object.fromEntries(Object.entries(bank).filter(([name]) => !EXTRA_POOL.includes(name) || names.has(name)));
}

/**
 * @param {object} options
 * @param {object} options.shell mounted play shell
 * @param {object} options.pack loaded ideal-type pack
 * @param {object} options.parts loaded parts pack (passing the phone)
 * @param {{ name: string }[]} options.players 3 to 8
 * @param {number[]} [options.order] seat order as player indexes (lobby setup.order)
 * @param {boolean} [options.close] close-friend switch at the start (lobby setup.close)
 * @param {object} [options.closePack] ideal-type.close.json; used only with flags.v2PlayClose
 * @param {{ v2PlayClose?: boolean }} [options.flags]
 * @param {(state: object, pictures: Record<number, { name?: string, url?: string }>) => void} [options.onReady]
 *   takes over when every card is made: the state of the rules (phase "battle") and each player's picture, by player
 *   index. Without it frames 76-87 follow (ideal-battle.js)
 * @param {object} [options.ending] the shared ending, as in bomb.js plus tieLine(seat, other)
 * @param {(on: boolean) => void} [options.onClose] the close-friend switch on frame 59 was used
 * @param {() => void} [options.onBack] back on frame 59; without it the shell closes
 * @param {() => void} [options.onOtherGame] the quiet button of frame 87; without it the shell closes
 */
export function openIdealType({ shell, pack, parts, players, order = null, close = false, closePack = null, flags = {},
  ending = {}, onReady = null, onBack = null, onOtherGame, random = Math.random, storage, seed, memory = lastGame,
  create = createGame, urls = globalThis.URL, onClose = null, earlier = null, doc = document }) {
  const words = { ...pack.ui.label, ...pack.ui.sentence };
  const t = (key, vars = {}) => {
    if (!Object.hasOwn(words, key)) throw new Error(`play ideal-type: no text "${key}"`);
    return words[key].replace(/\{(\w+)\}/g, (_, name) => String(vars[name]));
  };
  const part = lobbyText(parts);
  const seats = order ? [...order] : players.map((_, index) => index);
  const name = index => players[index].name;
  const faceName = index => FACE_NAMES[index % FACE_NAMES.length];
  // Asked each time: a paused game must not bring close content back after an opt-out.
  const canClose = () => flags.v2PlayClose === true && !!closePack && !isSpicyOptedOut();
  let closeOn = canClose() && close;
  let state = null, draws = {}, pictures = {}, redrawn = false, pending = null;

  useSheet('play-ideal.css', doc);
  keepAwake(shell, doc);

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
  const onTap = (screen, node, fn) => {
    node.type = 'button';
    node.addEventListener('click', () => { if (shell.current === screen && !node.disabled) fn(); });
    return node;
  };
  const button = (screen, className, text, fn) => onTap(screen, el('button', className, text), fn);
  /** A picture with its words under it. */
  const pictured = (screen, art, text, pressed, fn) => {
    const node = onTap(screen, drawn('button', '', art), fn);
    node.setAttribute('aria-pressed', String(pressed));
    return add(node, el('span', '', text));
  };
  let resume = null, over = false;
  const held = carry(earlier, () => (resume && !over ? () => (closeOn && !canClose() ? showStart() : resume()) : null));
  /* The switch was used on a paused game: its deal may no longer fit, but the game is still this one. */
  let dropped = false;
  /** Back to the start page, which then offers this same screen again. */
  const leave = again => () => { resume = again; showStart(); };
  function show(options) {
    const { title = t('title'), tag = null, back = leave(() => show(options)), moment = '', paint } = options;
    shell.show({
      title, tag, onBack: back,
      /* data-moment picks how the pictures react (play-ideal.css). */
      paint(body, foot, screen) { body.className = 'body ideal'; body.setAttribute('data-moment', moment); paint(body, foot, screen); },
    });
  }
  const countTag = () => shell.countTag(players.length, t('people', { n: players.length }));

  /** Lets go of the photo that is chosen but not yet on a card. */
  function dropPending() {
    if (pending) urls.revokeObjectURL(pending);
    pending = null;
  }

  function dropPhotos() {
    dropPending();
    Object.values(pictures).forEach(({ url }) => { if (url) urls.revokeObjectURL(url); });
    pictures = {};
  }
  shell.onCleanup(dropPhotos);

  /* Frames 59 and 60. */
  function showStart() {
    if (held.moved()) return;
    if (closeOn && !canClose()) { closeOn = false; if (resume) { resume = null; dropped = true; } }
    const again = held.paused();
    if (!again) dropPhotos();
    show({
      tag: countTag(), back: onBack,
      paint(body, foot, screen) {
        body.className = 'body body--mid ideal';
        add(body, labelled(drawn('div', 'art', coverArt()), t('art.cover')), head(t('start.head'), t('start.sub')));
        // Opted out since this page was drawn: showStart drops the paused game.
        const resumer = again ? button(screen, 'quiet', part('resume'), () => (closeOn && !canClose() ? showStart() : again())) : null;
        if (canClose()) {
          const row = drawn('div', 'spicy', spicyArt());
          const knob = el('span');
          const toggle = button(screen, 'togb', '', () => {
            closeOn = !closeOn;
            paintToggle();
            onClose?.(closeOn);
            if (held.paused()) { resume = null; dropped = true; held.forget(); resumer.remove(); }
          });
          const paintToggle = () => {
            knob.className = closeOn ? 'tog on' : 'tog';
            toggle.setAttribute('aria-checked', String(closeOn));
          };
          toggle.setAttribute('role', 'switch');
          toggle.setAttribute('aria-label', t('close.switch'));
          paintToggle();
          add(body, add(row, el('b', '', t('close.switch')), add(toggle, knob)));
        }
        const how = button(screen, 'quiet', t('how.button'), () => openSheet({
          shell, doc, body, opener: how, title: t('how'), content: rules(), done: t('how.done'),
        }));
        add(foot, button(screen, 'btn', t('make'), () => { over = false; held.forget(); redrawn = false; dropPhotos(); deal(memory.extras); showKinds(); }),
          ...(resumer ? [resumer] : []), how);
      },
    });
  }

  function rules() {
    const n = players.length;
    const list = add(el('ol', 'how'), ...howArt().map((art, i) => add(drawn('li', '', art), el('span', '', t(`how.${i + 1}`)))));
    /* The pack marks the bold parts with asterisks. */
    const calc = el('p', 'calc');
    t('how.calc', { all: t(`count.${n}`), others: t(`count.${n - 1}`), picks: t(`count.${n - 2}`) }).split('*')
      .forEach((text, i) => add(calc, el(i % 2 ? 'b' : 'span', '', text)));
    return [list, calc];
  }

  /** A new set of categories. What this phone has not shown yet comes first in every tray. */
  function deal(last) {
    const bank = closeOn ? { ...pack.buckets, ...closePack.buckets } : pack.buckets;
    const game = create({ players: seats, bank: dealKinds(bank, { last, storage, seed }), close: closeOn, last }, random);
    draws = {};
    const trays = Object.fromEntries(game.categories.map(category => {
      const chips = new Map(game.trays[category].map(chip => [chip.id, chip]));
      const buckets = {};
      for (const chip of chips.values()) (buckets[bucketOf(chip)] ??= { items: [] }).items.push(chip);
      const draw = createDraw({
        pack: { game: pack.game, buckets }, buckets: Object.keys(buckets),
        ...(storage && { storage }), ...(seed !== undefined && { seed }),
      });
      draws[category] = draw;
      return [category, trayOrder(category, draw.pick(chips.size).map(item => chips.get(item.id)))];
    }));
    state = { ...game, trays };
  }
  const bucketOf = chip => chip.id.split('#')[0];

  /* Frames 61 and 62. */
  function showKinds() {
    const other = redrawn || memory.extras.length > 0;
    show({
      tag: countTag(),
      paint(body, foot, screen) {
        const kinds = el('div', 'kinds');
        /* Frame 61 shows no chip for the close-friend cards. */
        for (const category of state.categories.filter(c => c !== 'close')) {
          add(kinds,add(drawn('span', '', kindArt(category)), el('span', '', t(`kind.${category}`))));
        }
        add(body, labelled(drawn('div', 'art', drumArt()), part('drum.art')),
          head(t('kinds.head'), other ? t('kinds.other') : ''), kinds);
        add(foot, button(screen, 'btn', t('make'), () => { memory.extras = [...state.extras]; showTurn(0); }),
          button(screen, 'quiet', t('kinds.again'), () => { redrawn = true; deal(state.extras); showKinds(); }));
      },
    });
  }

  /* Pass the phone. There is no skip: every player needs a card, and later an ideal. */
  function showTurn(at, start = () => showCategory(at, 0, {})) {
    const seat = seats[at];
    show({
      moment: 'hide', tag: whoTag({ doc, t: part, name: name(seat), seat, at: at + 1, total: seats.length }),
      paint(body, foot, screen) {
        body.className = 'body body--mid ideal';
        add(body, drawn('div', 'art', prop('handover')), head(part('turn.head', { name: name(seat) }), part('turn.give')));
        add(foot, button(screen, 'btn', receiveText(part, name(seat)), start));
      },
    });
  }

  /** Frame of one page of the card: the bar and the question. `step` counts from 1. */
  function page(body, step, text) {
    const total = state.categories.length + 1;
    const bar = labelled(el('div', 'prog'), t('progress', { total, n: step }));
    const fill = el('i');
    fill.setAttribute('style', `width:${Math.round((step / total) * 100)}%`);
    add(body, add(bar, fill), head(text));
  }

  /* Frames 63-66 and 68-73. `answers` (category -> chips) goes to the rules when the card is finished. */
  function showCategory(at, index, answers) {
    const seat = seats[at], category = state.categories[index];
    const range = SEVERAL[category], two = category === 'either';
    const wide = !THREE.includes(category);
    const shown = two ? 2 : wide ? TWO_SHOWN : TRAY;
    let picked = [...(answers[category] ?? [])], turn = 0;
    const next = chips => {
      const all = { ...answers, [category]: chips };
      if (index + 1 < state.categories.length) showCategory(at, index + 1, all);
      else showPicture(at, all);
    };
    const back = () => {
      const kept = { ...answers, [category]: picked };
      if (index) showCategory(at, index - 1, kept);
      else showTurn(at, () => showCategory(at, 0, kept));
    };
    show({
      title: t('card.title', { name: name(seat) }), back, moment: 'pick',
      paint(body, foot, screen) {
        coverOnHide(doc, shell, screen, () => showTurn(at, () => showCategory(at, index, { ...answers, [category]: picked })));
        page(body, index + 1, t(`head.${category}`));
        const grid = el('div', two ? 'two' : wide ? 'pics pics--2' : 'pics pics--3');
        add(body, grid);
        const forward = range && button(screen, 'btn', t('next'), () => next(picked));
        const ready = () => { if (forward) forward.disabled = picked.length < range[0] || picked.length > range[1]; };
        const has = chip => picked.some(item => item.id === chip.id);
        /* "Show me others" keeps what is already picked in view; the two answers of one question never change places. */
        const deck = () => (two ? tray(state, category)
          : [...picked, ...tray(state, category, turn).filter(chip => !has(chip))]).slice(0, shown);
        const paintGrid = () => {
          grid.replaceChildren(...deck().map(chip => {
            draws[category].mark({ ...chip, bucket: bucketOf(chip) });
            const art = chipArt(chip, two ? 84 : wide ? 52 : 48);
            if (two) return add(onTap(screen, drawn('button', 'tile', art), () => next([chip])), el('b', '', chip.text));
            const node = pictured(screen, art, chip.text, has(chip), () => {
              if (!range) return next([chip]);
              if (has(chip)) picked = picked.filter(item => item.id !== chip.id);
              else if (picked.length < range[1]) picked = [...picked, chip];
              node.setAttribute('aria-pressed', String(has(chip)));
              ready();
            });
            return node;
          }));
        };
        paintGrid();
        ready();
        if (forward) add(foot, forward);
        if (category === 'strength') add(foot, button(screen, 'quiet', t('strength.other'), () => { turn += 1; paintGrid(); }));
        else add(foot, button(screen, 'quiet', t(category === 'flaw' ? 'flaw.none' : 'skip'), () => next([])));
      },
    });
  }

  /* Frame 74. */
  function showPicture(at, answers, chosen = PICTURE_NAMES[0]) {
    const seat = seats[at], last = state.categories.length - 1;
    let choice = chosen;
    show({
      title: t('card.title', { name: name(seat) }), back: () => showCategory(at, last, answers), moment: 'pick',
      paint(body, foot, screen) {
        // the phone's own photo picker hides the page too: that must not throw the pick away
        let picking = false;
        onVisibility(doc, shell, screen, hidden => {
          if (!hidden) picking = false;
          else if (!picking) showTurn(at, () => showPicture(at, answers, choice));
        });
        page(body, last + 2, t('picture.head'));
        const grid = el('div', 'pics pics--2 pics--photo');
        const nodes = PICTURE_NAMES.map(key => pictured(screen, pictureArt(key), t(`picture.${key}`), key === choice, () => {
          choice = key;
          nodes.forEach((node, i) => node.setAttribute('aria-pressed', String(PICTURE_NAMES[i] === key)));
        }));
        const file = el('input');
        file.type = 'file';
        file.accept = 'image/*';
        file.hidden = true;
        file.addEventListener('change', () => {
          const [photo] = file.files ?? [];
          picking = false;
          if (shell.current !== screen || !photo?.type.startsWith('image/')) return;
          const url = urls.createObjectURL(photo);
          // frame 75 asks first; a pack without its words takes the photo at once
          if (!Object.hasOwn(words, 'photo.head')) return finish(at, answers, { url });
          showPhoto(at, answers, url);
        });
        file.addEventListener('cancel', () => { picking = false; });
        add(body, add(grid, ...nodes), file);
        add(foot, button(screen, 'btn', t('picture.done'), () => finish(at, answers, { name: choice })),
          button(screen, 'quiet', t('picture.own'), () => { picking = true; file.click(); }));
      },
    });
  }

  /* Frame 75: the chosen photo, before it goes on the card. */
  function showPhoto(at, answers, url) {
    const again = () => { dropPending(); showPicture(at, answers); };
    pending = url;
    show({
      title: t('card.title', { name: name(seats[at]) }), back: again,
      paint(body, foot, screen) {
        coverOnHide(doc, shell, screen, () => showTurn(at, () => showPhoto(at, answers, url)));
        body.className = 'body body--mid ideal';
        const photo = el('img');
        photo.alt = '';
        // a file that cannot be shown goes back to the drawn pictures
        photo.addEventListener('error', () => { if (shell.current === screen) again(); });
        photo.src = url;
        add(body, add(el('div', 'polaroid'), photo), head(t('photo.head'), t('photo.sub')));
        add(foot, button(screen, 'btn', t('photo.use'), () => { pending = null; finish(at, answers, { url }); }),
          button(screen, 'quiet', t('photo.other'), again));
      },
    });
  }

  function finish(at, answers, picture) {
    const seat = seats[at];
    for (const category of state.categories) {
      state = take(state, seat, category, (answers[category] ?? []).map(chip => chip.id), random);
    }
    pictures[seat] = picture;
    if (at + 1 < seats.length) return showTurn(at + 1);
    if (onReady) return onReady(state, { ...pictures });
    return openIdealBattle({ shell, doc, pack, pictures, t, part, seats, name, faceName, el, drawn, add, labelled, head, onTap,
      button, countTag, showStart: fresh, ended: () => { over = true; }, leave, showTurn }, state, { ending, onOtherGame, random, storage, seed });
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
  return { showStart: fresh, reopen, discard: dropPhotos, handOff: held.handOff };
}
