/* Game list and setup of the group play, frames 1-5 and 134 of the approved mockup.
 * Memory only. All words come from content/ko/_play/lobby.json. */
import { face, prop, FACE_NAMES } from '../art/base.js';
import { isSpicyOptedOut } from '../../settingsStore.js';

/* phones: 'one' and 'each' are never asked. mood: frame 5. */
export const LOBBY_GAMES = Object.freeze([
  { id: 'bomb', min: 2, max: 8, phones: 'one' },
  { id: 'mafia', min: 4, max: 8 },
  { id: 'idealType', min: 3, max: 8 },
  { id: 'noticeCard', min: 2, max: 8, phones: 'one' }, // no own-phone play is built
  { id: 'mindGauge', min: 2, max: 8 },
  { id: 'surpriseBox', min: 3, max: 6 },
  { id: 'balloon', min: 2, max: 8, phones: 'each' },
  { id: 'mindMatch', min: 2, max: 8, short: true, mood: true },
  { id: 'decide', min: 2, max: 8, short: true },
]);
const MOODS = [['fun', 'moodFun'], ['tease', 'moodParty'], ['heart', 'moodLove']];

/** Does the last syllable end in a consonant? It decides the particle; a mark at the end is skipped. */
export function endsInConsonant(text) {
  const said = text.replace(/[\s.!?]+$/, '');
  const code = said.charCodeAt(said.length - 1) - 0xac00;
  return code >= 0 && code < 11172 && code % 28 !== 0;
}

/** Words of the lobby pack by key, with {name} places filled in. */
export function lobbyText(pack) {
  const words = new Map(Object.values(pack.buckets).flatMap(bucket => bucket.items.map(item => [item.key, item.text])));
  return (key, vars = {}) => {
    if (!words.has(key)) throw new Error(`play lobby: no text "${key}"`);
    return words.get(key).replace(/\{(\w+)\}/g, (_, name) => String(vars[name]));
  };
}

/**
 * @param {object} options
 * @param {object} options.shell mounted play shell
 * @param {object} options.pack loaded lobby pack
 * @param {{ name: string }[]} options.players
 * @param {Record<string, (setup: object) => void>} options.games the games that are built; others get no card.
 *   setup = { game, phones: 'one'|'each', order: number[]|null (seat order), mood: string|null, close: boolean }
 * @param {{ v2PlayInvite?: boolean, v2PlayClose?: boolean }} [options.flags]
 * @param {() => void} [options.onInvite] without it frame 134 has no invite button
 * @param {() => void} [options.onReturn] the person came back to the list; add to `games`, then call refresh()
 * @param {() => void} [options.onCloseOff] the close-friend switch was turned off here; a game calls closeOff()
 */
export function openLobby({ shell, pack, players, games, flags = {}, onInvite, onReturn, onCloseOff, doc = document }) {
  const t = lobbyText(pack);
  const invite = flags.v2PlayInvite === true;
  let count, crowded;
  // Nine or more: nobody can all play, so who plays is picked for each game ("who plays" drawing 12/23).
  const recount = () => { count = players.length; crowded = count > 8; };
  recount();
  let phonesChosen = null, order = null, picks = [], close = false;
  // Someone who opted out of spicy content gets no close-friend switch and no close content.
  const canClose = () => flags.v2PlayClose === true && !isSpicyOptedOut();

  const el = (tag, className = '', text = '') => {
    const node = doc.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  /** An element with art as its first child. The markup is ours, never a player's. */
  const drawn = (tag, className, art) => {
    const node = el(tag, className);
    node.innerHTML = art;
    return node;
  };
  const add = (parent, ...children) => { children.forEach(child => parent.appendChild(child)); return parent; };
  const press = (node, fn) => {
    node.type = 'button';
    node.addEventListener('click', fn);
    return node;
  };
  const button = (className, text, fn) => press(el('button', className, text), fn);
  const heading = (key, sub) => {
    const box = add(el('div', 'h'), el('h3', '', t(key)));
    if (sub) add(box, el('p', '', t(sub)));
    return box;
  };
  const show = (title, back, paint, tag = shell.countTag(count, t('people', { n: count }))) => shell.show({
    title, tag, onBack: back, paint,
  });

  function card(game) {
    // The balloon always needs own phones: while invite is off its card only says so (frame 134).
    const node = drawn('button', game.short ? 'game' : 'game game--top', prop(game.id));
    const limit = count < game.min ? t('limit.min', { n: game.min }) : count > game.max && !crowded ? t('limit.max', { n: game.max }) : null;
    add(node, el('b', '', t(`game.${game.id}`)), el('small', '', limit ?? t(`line.${game.id}`)),
      el('span', 'cnt', t('range', { min: game.min, max: game.max })));
    if (game.id === 'balloon') add(node, add(drawn('span', 'own', prop('phone')), el('span', '', t('own'))));
    if (limit) {
      node.type = 'button';
      node.disabled = true;
      return node;
    }
    return press(node, () => start(game));
  }

  /* The list on screen: its cards by game id, and one box for each tier. */
  let list = null;
  function showList() {
    const returning = !!list;
    drawList();
    if (returning) onReturn?.();
  }
  function drawList() {
    show(t('title'), null, (body, foot, screen) => {
      add(body, heading('list.head'));
      list = { screen, body, cards: new Map(), tiers: [] };
      refresh();
    });
  }

  /** True while the list itself is up, not a page under it or a game. */
  const listed = () => !!list && shell.current === list.screen;

  /**
   * `players` now holds other people; `at[i]` is the new seat of old seat i, or -1.
   * Seats already taken keep their numbers, and the order is asked again so a newcomer takes the last one.
   */
  function reseat(at) {
    recount();
    order = null;
    picks = picks.map(i => at[i]).filter(i => i >= 0);
    drawList();
  }

  /** Adds the cards of games that arrived since the list was drawn. Nothing moves, so focus stays. */
  function refresh() {
    if (!list || shell.current !== list.screen) return;
    const { body, cards, tiers } = list;
    const playable = LOBBY_GAMES.filter(game => games[game.id] || (game.id === 'balloon' && !invite));
    for (const short of [false, true]) {
      const tier = playable.filter(game => !!game.short === short);
      if (!tier.length) continue;
      let at = tiers[Number(short)];
      if (!at) {
        const head = short ? el('h4', 'tier', t('tier.short')) : null;
        at = tiers[Number(short)] = { head, box: el('div', 'games') };
        const before = short ? null : tiers[1]?.head ?? null;
        if (head) body.insertBefore(head, before);
        body.insertBefore(at.box, before);
      }
      tier.forEach((game, index) => {
        if (cards.has(game.id)) return;
        const node = card(game);
        cards.set(game.id, node);
        at.box.insertBefore(node, tier.slice(index + 1).map(next => cards.get(next.id)).find(Boolean) ?? null);
      });
    }
  }

  function start(game) {
    if (game.id === 'balloon' && !invite) return showOwnNeeded(game);
    if (game.phones) return seat(game, game.phones, showList);
    if (!invite) return seat(game, 'one', showList);
    if (phonesChosen) return seat(game, phonesChosen, showList);
    return showPhones(game);
  }
  function seat(game, phones, back) {
    if (crowded) return showWho(game, phones, back);
    if (phones === 'one' && !order) return showSeats(game, back);
    return mood(game, phones, back);
  }
  function mood(game, phones, back) {
    return game.mood ? showMood(game, phones, back) : go(game, phones, null);
  }
  function go(game, phones, picked) {
    games[game.id]({ game: game.id, phones, order: crowded ? [...picks] : phones === 'one' ? [...order] : null, mood: picked, close: close && canClose() });
  }

  /* Frame 3, asked once. */
  function showPhones(game) {
    show(t('title'), showList, body => {
      const choices = el('div', 'wide');
      for (const [phones, art] of [['one', 'onePhone'], ['each', 'eachPhone']]) {
        const tile = drawn('button', 'tile', prop(art));
        add(tile, el('b', '', t(`phones.${phones}`)));
        add(choices, press(tile, () => {
          phonesChosen = phones;
          seat(game, phones, () => showPhones(game));
        }));
      }
      add(body, heading('phones.head'), choices);
    });
  }

  /* Frame 4: the order of the taps is the order of the seats. */
  function showSeats(game, back) {
    show(t('title'), back, (body, foot) => {
      const confirm = button('btn', t('seats.confirm'), () => {
        if (picks.length !== count) return;
        order = [...picks];
        mood(game, 'one', () => showSeats(game, back));
      });
      const seats = players.map((player, index) => {
        const { node, number } = nameCard(player, index);
        press(node, () => {
          if (picks.includes(index)) return;
          picks.push(index);
          update();
        });
        return { node, number };
      });
      function update() {
        seats.forEach(({ node, number }, index) => {
          const at = picks.indexOf(index);
          node.setAttribute('aria-pressed', String(at >= 0));
          number.textContent = at >= 0 ? t('seats.number', { n: at + 1 }) : '';
        });
        confirm.disabled = picks.length !== count;
      }
      update();
      add(body, heading('seats.head'), add(el('div', 'names'), ...seats.map(s => s.node)));
      add(foot, confirm, button('quiet', t('seats.again'), () => { picks = []; order = null; update(); }));
    });
  }

  /** A seat's face and name; the small line under it takes the number. */
  function nameCard(player, index, width) {
    const node = drawn('button', 'name', face(FACE_NAMES[index % FACE_NAMES.length], { width, delay: (2.74 + index * 0.73).toFixed(2) }));
    const number = el('small');
    add(node, el('b', '', player.name), number);
    return { node, number };
  }

  /* Who plays, in a room of nine or more: tapped in seat order. The picks stay for the next game. */
  function showWho(game, phones, back) {
    const { min, max } = game;
    const tag = shell.countTag(0, ''); // "picked / most", filled by update()
    show(t(`game.${game.id}`), back, (body, foot) => {
      const sub = el('p', 'who-sub'); // two lines
      const confirm = button('btn', '', () => {
        if (picks.length < min || picks.length > max) return;
        mood(game, phones, () => showWho(game, phones, back));
      });
      const cards = players.map((player, index) => {
        const card = nameCard(player, index, 52);
        press(card.node, () => {
          const at = picks.indexOf(index);
          if (at >= 0) picks.splice(at, 1);
          else if (picks.length < max) picks.push(index);
          update();
        });
        return card;
      });
      function update() {
        const n = picks.length;
        cards.forEach(({ node, number }, index) => {
          const at = picks.indexOf(index);
          node.setAttribute('aria-pressed', String(at >= 0));
          node.disabled = at < 0 && n >= max;
          number.textContent = at >= 0 ? t('seats.number', { n: at + 1 }) : '';
        });
        tag.children[1].textContent = `${n} / ${max}`;
        tag.setAttribute('aria-label', t('who.tag', { max, n }));
        // 'who.full' is one sentence drawn on two lines: its only plain space is where the line breaks.
        sub.textContent = n === max ? t('who.full').replace(' ', '\n') : t(n > max ? 'who.drop' : 'who.tap', { min, max });
        confirm.textContent = n > max ? t('who.less', { n: n - max })
          : n >= min ? t('who.go', { n })
            : n ? t('who.more', { n: min - n }) : t('seats.confirm');
        confirm.disabled = n < min || n > max;
      }
      const head = heading('who.head');
      add(body, add(head, sub), add(el('div', 'names who'), ...cards.map(c => c.node)));
      add(foot, confirm, button('quiet', t('seats.again'), () => { picks = []; update(); }));
      update();
    }, tag);
  }

  /* Frame 5, only for games that ask questions. */
  function showMood(game, phones, back) {
    show(t(`game.${game.id}`), back, (body, foot) => {
      const list = el('div', 'list');
      for (const [name, art] of MOODS) {
        const choice = drawn('button', '', prop(art));
        add(choice, add(el('span'), el('b', '', t(`mood.${name}`))));
        add(list, press(choice, () => go(game, phones, name)));
      }
      add(body, heading('mood.head'), list);
      if (canClose()) {
        const row = drawn('div', 'spicy', prop('moodHot'));
        const knob = el('span');
        const toggle = button('togb', '', () => { close = !close; paintToggle(); if (!close) onCloseOff?.(); });
        const paintToggle = () => {
          knob.className = close ? 'tog on' : 'tog';
          toggle.setAttribute('aria-checked', String(close));
        };
        toggle.setAttribute('role', 'switch');
        toggle.setAttribute('aria-label', t('close'));
        paintToggle();
        add(body, add(row, el('b', '', t('close')), add(toggle, knob)));
      }
      add(foot, button('quiet', t('mood.auto'), () => go(game, phones, 'auto')));
    });
  }

  /* Frame 134. */
  function showOwnNeeded(game) {
    show(t(`game.${game.id}`), showList, (body, foot) => {
      body.className = 'body body--mid';
      const art = drawn('span', 'hop', prop('eachPhone'));
      add(body, add(el('div', 'art'), art), heading('own.head', 'own.text'));
      if (onInvite) add(foot, button('btn', t('own.invite'), () => onInvite()));
      add(foot, button('quiet', t('own.other'), showList));
    });
  }

  showList();
  return { showList, refresh, listed, reseat, closeOff: () => { close = false; } };
}
