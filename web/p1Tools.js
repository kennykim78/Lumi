// The five P1 today tools behind the flag v2P1Tools: pendulum, crystal ball, three coins, scratch card, fortune wheel.
// Screens, order and words: approved-mocks/2026-12-24-p1-today-tools.html. The page draws no sound.
// Motion always runs: there is no reduced-motion variant.
import { dayElement, dayNumber } from '../engine/element.js';
import { hashSeed } from '../engine/seed.js';
import { Mascot } from './ui/mascot.js';
import { toolShape } from './screens/v2-shapes.js';
import { wheelArt } from './play/art/parts.js';

// The die is the sixth turn of the same cycle and keeps its own talk.
export const P1_CYCLE = Object.freeze(['dice', 'pendulum', 'crystal', 'coin', 'scratch', 'wheel']);
const ELEMENTS = Object.freeze(['wood', 'fire', 'earth', 'metal', 'water']);
const WHEEL_LABEL_TURN = 120;
// The colour token of each crystal ball choice, as on the page.
const ELEMENT_TOKEN = Object.freeze({ wood: '--mascot-cloud-body', fire: '--mascot-heart-body', earth: '--talk-obj-pencil', metal: '--color-surface', water: '--mascot-block-ink' });

/**
 * The tool of the day. The die needs the day's fortune and the pendulum a yes or no day; without it
 * the turn goes to the tool three places on, which is never the tool of the day before or after.
 * @param {string} when 'YYYY-MM-DD' @param {{value:number}|null} favor
 */
export function p1ToolFor(when, favor) {
  const at = ((dayNumber(when) % P1_CYCLE.length) + P1_CYCLE.length) % P1_CYCLE.length;
  const id = P1_CYCLE[at];
  const closed = (id === 'dice' && !favor) || (id === 'pendulum' && !favor?.value);
  return closed ? P1_CYCLE[(at + 3) % P1_CYCLE.length] : id;
}

/** Korean particle after a word; a pair is [after a final consonant, after a vowel]. */
function josa(table, kind, word) {
  const text = String(word);
  const last = text[text.length - 1];
  const spoken = last >= '0' && last <= '9' ? table.digits[Number(last)] : last;
  const final = (spoken.charCodeAt(0) - 0xac00) % 28;
  const open = final === 0 || (kind === 'to' && final === 8);
  return table[kind][open ? 1 : 0];
}

const fill = (template, values) => Object.entries(values)
  .reduce((text, [key, value]) => text.replaceAll(`{${key}}`, String(value)), template);

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const add = (parent, ...children) => { children.forEach(child => parent.appendChild(child)); return parent; };
const press = (className, text, action) => {
  const node = el('button', className, text);
  node.type = 'button';
  node.addEventListener('click', () => { if (!node.disabled) action(); });
  return node;
};
const follow = node => node.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const STYLES = `
.v2-talk .p1-nine button { justify-content:center; min-height:56px; }
.v2-talk .p1-nine b { font-size:15px; }
.v2-talk [data-topic="none"] { background:var(--color-surface); border-color:var(--color-border); }
.v2-talk .p1-nine button[aria-pressed="true"] { border-color:var(--color-primary); background:var(--token-mid-bg); }
.p1-swatch { display:block; width:46px; height:46px; border-radius:50%; border:1px solid var(--color-border-strong); }
.v2-talk [class*="p1t-"] .rc41-tool-surface { min-height:210px; align-items:center; }
.p1t-crystal .rc41-tool-surface > .v2-shape { pointer-events:auto; }
.p1t-crystal .v2-shape__orb { position:relative; overflow:hidden; }
.p1t-crystal .v2-shape__orb[data-el] { background:color-mix(in srgb, var(--p1-c) 30%, var(--color-surface)); }
.p1t-crystal .v2-shape__film, .p1t-crystal .v2-shape__glare { pointer-events:none; }
.p1-word { position:absolute; inset:0; display:grid; place-items:center; font-size:22px; color:var(--color-text); }
.p1t-crystal canvas, .p1-cell canvas { position:absolute; inset:0; width:100%; height:100%; touch-action:none; cursor:pointer; transition:opacity .5s ease; }
.p1t-crystal canvas.is-clear, .p1-cell canvas.is-clear { opacity:0; pointer-events:none; }
.p1-cell { position:relative; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px; width:220px; max-width:100%; height:140px; border:2px solid var(--talk-obj-line); border-radius:20px; background:var(--talk-obj-paper); overflow:hidden; }
.p1-cell small { font-size:14px; color:var(--color-text-muted); }
.p1-cell b { font-size:28px; }
.p1-coin { display:grid; place-items:center; width:96px; height:96px; border-radius:50%; border:5px solid var(--talk-obj-wood-deep); background:var(--talk-obj-pencil-light); color:var(--talk-obj-ink); box-shadow:0 3px 8px var(--color-border-strong); }
.p1-coin[data-face="tail"] { background:var(--talk-obj-metal); border-color:var(--color-text-muted); }
.p1-coin b { font-size:30px; }
.p1-coin--s { width:44px; height:44px; border-width:3px; box-shadow:none; }
.p1-coin--s b { font-size:16px; }
.p1-rows { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; width:100%; }
.p1-rows > div { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; min-height:84px; border:1px dashed var(--color-border-strong); border-radius:16px; font-size:13px; }
.p1-rows em { font-style:normal; color:var(--color-text-muted); }
.p1-wheelbox { --turn:0deg; --tint:var(--situation-party); --b-t:var(--palette-violet-tint); --c-t:var(--palette-sage-tint); --d-t2:var(--illus-rose-light); --wood:var(--talk-obj-wood); --wood-dark:var(--talk-obj-wood-deep); --surface:var(--color-surface); --primary:var(--color-primary); }
.p1-wheelbox svg { max-width:100%; height:auto; }
.p1-wheelbox svg text { font-size:16px; font-weight:700; fill:var(--color-text); }
.p1-wheelbox .wheel-turn { transform-box:view-box; transform-origin:130px 140px; transition:transform 3s cubic-bezier(.2,.7,.2,1); }
.p1-wheelbox.is-spin .wheel-turn { transform:rotate(var(--turn)); }
.p1-wheelbox .rock { transform-box:view-box; transform-origin:130px 140px; }
.p1-keep { display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:10px; padding:6px 4px; }
.p1-keep p { font-size:15px; }
.v2-talk__result [data-block="answer"] p.p1-sub { margin-top:4px; font-size:16px; font-weight:400; }
.v2-shape--pendulum.v2-shape--acted[data-way] { position:relative; transform-origin:top center; margin:0 26px; }
.v2-shape--pendulum.v2-shape--acted[data-way="no"] { transform:rotate(-12deg); }
.v2-shape--pendulum.v2-shape--acted[data-way]::after { content:"\\2195"; position:absolute; right:-26px; bottom:4px; font-size:22px; color:var(--color-primary); }
.v2-shape--pendulum.v2-shape--acted[data-way="no"]::after { content:"\\2194"; }
.p1t-pendulum:not(.is-used) .v2-shape { transform-origin:top center; animation:p1-rock 4s ease-in-out infinite; }
.p1t-coin:not(.is-used) .rc41-tool-surface > .p1-coin { animation:p1-rock 4s ease-in-out infinite; }
.p1t-wheel:not(.is-used) .rock { animation:p1-rock 4s ease-in-out infinite; }
.p1t-crystal:not(.is-used) .v2-shape, .p1t-scratch:not(.is-used) .p1-cell { animation:p1-lift 3.6s ease-in-out infinite; }
@keyframes p1-rock { 0%,100% { rotate:-2.5deg; } 50% { rotate:2.5deg; } }
@keyframes p1-lift { 0%,100% { translate:0 0; } 50% { translate:0 -3px; } }
`;

// A canvas over the hidden thing. Rubbing clears it; the button does the same.
function cover(canvas, token, onRub, onClear) {
  const pen = canvas.getContext?.('2d');
  let cleared = false;
  const wipe = async () => {
    if (cleared) return;
    cleared = true; canvas.classList.add('is-clear'); await wait(500); onClear();
  };
  if (!pen) return wipe;
  const width = canvas.width = (canvas.offsetWidth || 220) * 2;
  const height = canvas.height = (canvas.offsetHeight || 140) * 2;
  pen.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  pen.fillRect(0, 0, width, height);
  pen.globalCompositeOperation = 'destination-out'; pen.lineWidth = 52; pen.lineCap = 'round';
  let last = null;
  const seen = new Set();
  const at = event => {
    const box = canvas.getBoundingClientRect();
    return [(event.clientX - box.left) * width / box.width, (event.clientY - box.top) * height / box.height];
  };
  canvas.addEventListener('pointerdown', event => {
    last = at(event);
    try { canvas.setPointerCapture(event.pointerId); } catch { /* A synthetic pointer has no capture. */ }
  });
  canvas.addEventListener('pointermove', event => {
    if (!last || cleared) return;
    const next = at(event);
    pen.beginPath(); pen.moveTo(...last); pen.lineTo(...next); pen.stroke();
    onRub();
    // Six by five parts of the cover; enough of them touched opens it.
    for (let i = 0; i <= 8; i += 1) {
      seen.add(`${Math.floor((last[0] + (next[0] - last[0]) * i / 8) / width * 6)}:${Math.floor((last[1] + (next[1] - last[1]) * i / 8) / height * 5)}`);
    }
    last = next;
    if (seen.size >= 13) wipe();
  });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { last = null; });
  return wipe;
}

/**
 * One tool of one day, ready for the today talk.
 * @param {object} input pack = content/ko/_talk/p1-tools.json, verdict = 'good'|'mid'|'care'|'none',
 *   lucky = {color, number, menu} of the day, read() = the stored tool record, write(id, picks) stores it.
 */
export function p1Talk({ pack, id: first, when, verdict, lucky, read, write }) {
  // The tool of the day, until the reader changes to another one.
  let id = first;
  let words = pack[id];
  const choose = next => { id = next; words = pack[next]; };
  // True from a change of tool until its answer is seen: the chosen tool starts fresh, as on the page.
  let changed = false;
  // The other tools of the page's list: no die, and no pendulum on a day it has no answer.
  const others = () => P1_CYCLE.filter(name => name !== 'dice' && name !== id && (name !== 'pendulum' || verdict === 'good' || verdict === 'care'));
  const j = (kind, word) => josa(pack.josa, kind, word);
  const day = dayNumber(when);
  // A tool comes every sixth day, so what changes per turn counts turns, not days.
  const turn = Math.floor(day / P1_CYCLE.length);
  const todayElement = dayElement(when);
  const worries = () => [0, 1, 2].map(i => pack.pendulum.worries[(turn + i * 2) % pack.pendulum.worries.length]);
  const spins = () => pack.wheel.spins.slice((turn % 2) * 9, (turn % 2) * 9 + 9);
  const word = color => color.words[(turn + ELEMENTS.indexOf(color.el)) % 3];
  const flips = decision => {
    const index = hashSeed(`${when}:${decision}`) % 8;
    return { index, tails: [4, 2, 1].map(bit => Boolean(index & bit)) };
  };
  const faceName = tail => (tail ? pack.coin.tail : pack.coin.head);
  const winner = names => [...names].sort()[hashSeed(`${when}:${[...names].sort().join()}`) % names.length];

  const coinNode = (tail, small = false) => {
    const node = el('span', small ? 'p1-coin p1-coin--s' : 'p1-coin');
    node.setAttribute('data-face', tail ? 'tail' : 'head');
    return add(node, el('b', '', faceName(tail)));
  };
  const swatch = color => {
    const node = el('i', 'p1-swatch');
    node.setAttribute('style', `background:var(${ELEMENT_TOKEN[color.el]})`);
    return node;
  };
  const wheelIcons = names => names.map((name, i) => {
    const [first, second] = spins().find(spin => spin.name === name).lines;
    return `<text transform="rotate(${(i + 0.5) * WHEEL_LABEL_TURN} 20 26)" x="20" y="22" text-anchor="middle"><tspan x="20">${first}</tspan><tspan x="20" dy="19">${second}</tspan></text>`;
  });
  const pendulumShape = way => {
    const shape = toolShape('pendulum', way ? 'acted' : 'idle');
    if (way) shape.setAttribute('data-way', way);
    return shape;
  };

  // What the result card shows. null = the stored picks do not belong to today's choices.
  function outcome(picks) {
    if (!picks) return null;
    if (id === 'pendulum') {
      const worry = worries().find(item => item.id === picks.worry);
      const good = verdict === 'good';
      const side = worry?.sides[good ? picks.side : 1 - picks.side];
      if (!side) return null;
      return {
        face: good ? 'good' : 'caution', keep: [pendulumShape(good ? 'yes' : 'no')],
        keepText: good ? words.keepYes : words.keepNo,
        answer: fill(words.answer, { side: side.label }),
        reason: [pack.reasonTitle, `${good ? words.reasonGood : words.reasonCare} ${good ? worry.good : worry.care}`],
        tag: side.tag, todo: side.todo,
        why: fill(words.why, { name: worry.name, object: j('object', worry.name) }),
      };
    }
    if (id === 'crystal') {
      const color = words.colors.find(item => item.el === picks.color);
      if (!color) return null;
      const seen = word(color);
      const values = { name: color.name, element: words.elements[color.el], day: words.elements[todayElement] };
      return {
        keep: [swatch(color)], keepText: fill(words.keep, values),
        answer: seen.word, sub: picks.mood === 'heavy' ? seen.heavy : seen.light,
        reason: [words.reasonTitle, fill(color.el === todayElement ? words.same : words.differ, values)],
        tag: words.tag, todo: color.thing, why: fill(words.why, values),
      };
    }
    if (id === 'coin') {
      const decision = words.decisions.find(item => item.id === picks.decision);
      if (!decision) return null;
      const { index, tails } = flips(decision.id);
      return {
        keep: tails.map(tail => coinNode(tail, true)), keepText: tails.map(faceName).join(', '),
        answer: decision.first, reason: [words.reasonTitle, words.lines[index]],
        tag: words.tag, todo: decision.todo, same: words.same,
        why: fill(words.why, { name: decision.name, object: j('object', decision.name) }),
      };
    }
    if (id === 'scratch') {
      const kind = words.kinds.find(item => item.id === picks.kind);
      if (!kind) return null;
      const value = lucky[kind.id];
      const name = { name: kind.name, object: j('object', kind.name), copula: j('copula', kind.name) };
      return {
        answer: fill(words.answer, { title: kind.title, topic: j('topic', kind.title), value, copula: j('copula', value) }),
        reason: [pack.reasonTitle, fill(words.reason, name)],
        tag: words.tag, todo: fill(kind.use, { value, to: j('to', value) }), why: fill(words.why, name),
      };
    }
    const names = picks.three;
    if (!Array.isArray(names) || names.length !== 3 || !names.every(name => spins().some(spin => spin.name === name))) return null;
    const spin = spins().find(item => item.name === winner(names));
    return {
      keep: [], keepText: fill(words.keep, { names: names.join(', ') }),
      answer: fill(words.answer, { name: spin.name, copula: j('copula', spin.name) }),
      reason: [pack.reasonTitle, words.reasons[verdict]],
      tag: spin.tag, todo: spin.todo, why: words.why, same: words.same,
    };
  }
  const stored = () => {
    const record = read();
    // What was last opened today is the tool on screen, also after coming back.
    if (!changed && record?.opened === true && record.id !== 'dice' && P1_CYCLE.includes(record.id)) choose(record.id);
    return record?.id === id && record.opened === true ? outcome(record.picks) : null;
  };

  function card(result) {
    const box = el('article', 'v2-talk__result');
    const block = (name, className = '') => {
      const node = el('div', `v2-talk__block ${className}`.trim());
      node.setAttribute('data-block', name); box.appendChild(node);
      return node;
    };
    const heading = text => el('h2', 't-h2', text);
    if (result.keepText) box.appendChild(add(el('div', 'p1-keep'), ...(result.keep || []), el('p', '', result.keepText)));
    const answer = block('answer', 'v2-talk__scene');
    const text = add(el('div'), heading(pack.answerTitle), el('p', '', result.answer));
    if (result.sub) text.appendChild(el('p', 'p1-sub', result.sub));
    add(answer, Mascot({ kind: 'moon', size: 88, face: result.face }), text);
    add(block('reason'), heading(result.reason[0]), el('p', '', result.reason[1]));
    add(block('todo', 'v2-talk__one'), heading(pack.todoTitle), el('span', 'v2-talk__tag', result.tag), el('p', '', result.todo));
    const why = block('why');
    for (const [label, sentence] of [[pack.whyLabel, result.why], [pack.sameLabel, result.same || pack.same]]) {
      add(why, add(el('p'), el('b', '', `${label}: `), el('span', '', sentence)));
    }
    return box;
  }

  const styled = parent => {
    const style = el('style'); style.textContent = STYLES;
    parent.appendChild(style);
  };

  // "Change to another tool", as the page draws it: it opens the list, a name starts that tool.
  function offer({ parent, stale, pick }) {
    if (!others().length) return;
    const box = el('div', 'v2-talk__todo');
    const list = add(el('div', 'v2-talk__row'), ...others().map(name => press('btn btn--line', pack[name].name, () => {
      if (stale()) return;
      choose(name); changed = true; pick();
    })));
    const open = press('btn btn--line v2-talk__tool-other', pack.other, () => { box.removeChild(open); box.appendChild(list); follow(box); });
    parent.appendChild(add(box, open));
  }

  /**
   * The questions, the tool and its answer, inside the talk's active part.
   * ctx: parent, say(text) = Yeona's bubble, art(topic) = the talk's line picture, stale(), done(), skip(),
   * passText and nextText = the talk's own two buttons.
   */
  function live(ctx) {
    const { parent, say } = ctx;
    styled(parent);
    let asked = [];
    let host = null;
    const gone = () => ctx.stale() || host?.node.isConnected === false;
    const ask = node => { asked.push(node); parent.appendChild(node); follow(node); return node; };
    const me = text => {
      asked.forEach(node => node.parentNode?.removeChild(node)); asked = [];
      parent.appendChild(el('p', 'v2-talk__me', text));
    };
    const next = () => ask(press('btn btn--primary v2-talk__tool-next', ctx.nextText, () => { if (!ctx.stale()) ctx.done(); }));
    const done = (picks, lines) => {
      host.actButton.hidden = true; host.help.hidden = true;
      lines.forEach(say);
      ask(press('btn btn--primary v2-talk__tool-see', pack.see, () => {
        if (ctx.stale()) return;
        write(id, picks); changed = false; me(pack.see);
        parent.appendChild(card(outcome(picks)));
        follow(next());
        switcher();
      }));
    };
    function switcher() {
      offer({ parent, stale: ctx.stale, pick: () => {
        asked = []; host = null;
        [...parent.children].forEach(node => parent.removeChild(node));
        styled(parent); say(words.say); talks[id]();
      } });
    }
    // Picture tiles, the same tiles the topic question uses.
    const tiles = (items, pick, className = '') => {
      const grid = el('div', `v2-talk__topics ${className}`.trim());
      for (const item of items) {
        const tile = press('', undefined, () => { if (!ctx.stale()) pick(item); });
        tile.setAttribute('data-topic', item.topic || 'none');
        if (item.art) tile.appendChild(item.art);
        add(tile, el('b', '', item.name)); grid.appendChild(tile);
      }
      return ask(grid);
    };
    const choices = (rowClass, buttonClass, items) => ask(add(el('div', rowClass),
      ...items.map(([text, pick]) => press(buttonClass, text, () => { if (!ctx.stale()) pick(); }))));

    // The tool itself: the thing, how to use it, the button and the way past it.
    function stage({ thing, className = '', label, help, drag, act }) {
      const node = el('div', `v2-talk__tool p1t-${id}`);
      const surface = drag ? el('div', `rc41-tool-surface ${className}`.trim()) : press(`rc41-tool-surface ${className}`.trim(), undefined, () => go());
      if (!drag) surface.setAttribute('aria-label', label);
      surface.appendChild(thing);
      const hint = el('p', 'rc41-tool-help', help);
      const actButton = press('btn btn--primary v2-step__act', label, () => go());
      const pass = press('btn btn--text v2-talk__skip-tool', ctx.passText, () => { if (!ctx.stale()) ctx.skip(); });
      add(node, surface, hint, actButton, pass);
      let used = false;
      const lock = state => {
        used = state; node.classList.toggle('is-used', state);
        if (!drag) surface.disabled = state;
        actButton.disabled = state;
      };
      const stageApi = {
        node, surface, help: hint, actButton, pass,
        rub: () => { node.classList.add('is-used'); },
        reopen: () => lock(false),
      };
      function go() {
        if (used || ctx.stale()) return;
        lock(true); pass.hidden = true; act(stageApi);
      }
      stageApi.go = go;
      host = stageApi;
      parent.appendChild(node); follow(node);
      return stageApi;
    }
    // A covered thing is opened by rubbing it or by the button; both end here.
    function covered({ thing, holder, token, label, help, picks, lines, secret }) {
      let wipe = null;
      const tool = stage({ thing, label, help, drag: true, act: () => wipe() });
      // What the cover hides is not read out until it is open.
      secret?.setAttribute('aria-hidden', 'true');
      const canvas = el('canvas'); canvas.setAttribute('aria-hidden', 'true'); holder.appendChild(canvas);
      wipe = cover(canvas, token, tool.rub, () => {
        if (gone()) return;
        secret?.removeAttribute('aria-hidden');
        tool.node.classList.add('is-used'); tool.actButton.disabled = true;
        tool.pass.hidden = true;
        done(picks, lines);
      });
    }

    const talks = {
      pendulum() {
        say(words.ask);
        tiles(worries().map(worry => ({ ...worry, art: ctx.art(worry.topic) })), worry => {
          me(worry.me);
          say(fill(words.askSide, { name: worry.name }));
          choices('v2-talk__reply', '', worry.sides.map((side, index) => [side.label, () => {
            me(fill(words.side, { side: side.label, object: j('object', side.label) }));
            say(words.rule);
            const lines = add(el('p', 'v2-talk__tool-line'),
              el('span', '', fill(words.yesLine, { side: worry.sides[index].label })), el('br'),
              el('span', '', fill(words.noLine, { side: worry.sides[1 - index].label })));
            parent.appendChild(lines);
            swing({ worry: worry.id, side: index });
          }]));
        });
      },
      crystal() {
        tiles(words.colors.map(color => ({ ...color, art: swatch(color) })), color => {
          me(fill(words.me, { name: color.name }));
          say(fill(words.askMood, { name: color.name, element: words.elements[color.el] }));
          choices('v2-talk__row', 'btn btn--line', words.moods.map(mood => [mood.name, () => {
            me(mood.me); say(words.fog);
            const shape = toolShape('crystal', 'idle');
            const orb = shape.children[0];
            orb.setAttribute('data-el', color.el);
            orb.setAttribute('style', `--p1-c:var(${ELEMENT_TOKEN[color.el]})`);
            const seen = word(color).word;
            orb.appendChild(el('b', 'p1-word', seen));
            covered({ thing: shape, holder: orb, token: '--mascot-moon-body', label: words.act, help: words.help,
              picks: { color: color.el, mood: mood.id }, lines: [fill(words.seen, { word: seen, quoted: j('quoted', seen) })] });
          }]));
        });
      },
      coin() {
        say(words.ask);
        tiles(words.decisions.map(item => ({ ...item, art: ctx.art(item.topic) })), decision => {
          me(decision.me);
          say(fill(words.picked, { name: decision.name }));
          toss(decision.id);
        });
      },
      scratch() {
        // Colour tiles only, as the page draws them: no topic picture.
        tiles(words.kinds, kind => {
          me(kind.me);
          say(fill(words.hidden, { name: kind.name, object: j('object', kind.name) }));
          const value = lucky[kind.id];
          const hidden = el('b', '', String(value));
          const cell = add(el('span', 'p1-cell'), el('small', '', kind.title), hidden);
          covered({ thing: cell, holder: cell, secret: hidden, token: '--talk-obj-wood', label: words.act, help: words.help,
            picks: { kind: kind.id },
            lines: [fill(words.shown, { title: kind.title, topic: j('topic', kind.title), value, copula: j('copula', value) })] });
        });
      },
      wheel() {
        const chosen = [];
        const count = el('p', 'v2-talk__hint', fill(words.count, { n: 0 }));
        count.setAttribute('role', 'status');
        const confirm = press('btn btn--primary', words.confirm, () => {
          if (ctx.stale()) return;
          me(fill(words.me, { names: chosen.join(', ') }));
          spinStage([...chosen]);
        });
        confirm.disabled = true;
        const grid = el('div', 'v2-talk__topics p1-nine');
        for (const spin of spins()) {
          const tile = press('', undefined, () => {
            const at = chosen.indexOf(spin.name);
            if (at >= 0) chosen.splice(at, 1);
            else if (chosen.length < 3) chosen.push(spin.name);
            else { count.textContent = words.full; return; }
            tile.setAttribute('aria-pressed', String(at < 0));
            count.textContent = fill(words.count, { n: chosen.length });
            confirm.disabled = chosen.length < 3;
          });
          tile.setAttribute('data-topic', 'none'); tile.setAttribute('aria-pressed', 'false');
          tile.appendChild(el('b', '', spin.name)); grid.appendChild(tile);
        }
        ask(grid); ask(count); ask(confirm);
      },
    };

    function swing(picks) {
      const yes = verdict === 'good';
      const shape = pendulumShape();
      stage({ thing: shape, label: words.act, help: words.help, act: async () => {
        const frames = [];
        for (let i = 0; i <= 12; i += 1) {
          const sway = (i % 2 ? 1 : -1) * (i === 12 ? 0 : 1);
          const k = i / 12;
          frames.push({ transform: `translateY(${(yes ? 4 + 12 * k : 6 * (1 - k)) * sway}px) rotate(${(yes ? 10 * (1 - k) : 6 + 8 * k) * sway}deg)`, transformOrigin: 'top center', easing: 'ease-in-out' });
        }
        shape.animate?.(frames, { duration: 2400 });
        await wait(2400);
        if (gone()) return;
        shape.className = shape.className.replace('v2-shape--idle', 'v2-shape--acted');
        shape.setAttribute('data-way', yes ? 'yes' : 'no');
        done(picks, [yes ? words.swungYes : words.swungNo]);
      } });
    }

    function toss(decision) {
      const { tails } = flips(decision);
      let thrown = 0;
      const coin = coinNode(false);
      const rows = el('div', 'p1-rows');
      for (let n = 1; n <= 3; n += 1) rows.appendChild(add(el('div'), el('span', '', fill(words.nth, { n })), el('em', '', words.notYet)));
      const tool = stage({ thing: coin, label: words.act, help: words.help, act: async () => {
        const tail = tails[thrown];
        coin.animate?.([
          { transform: 'translateY(0) scaleY(1)' }, { transform: 'translateY(-34px) scaleY(.1)', offset: 0.25 },
          { transform: 'translateY(-52px) scaleY(1)', offset: 0.5 }, { transform: 'translateY(-30px) scaleY(.1)', offset: 0.75 },
          { transform: 'translateY(0) scaleY(1)' },
        ], { duration: 800, easing: 'ease-in-out' });
        await wait(600);
        if (gone()) return;
        coin.children[0].textContent = faceName(tail);
        coin.setAttribute('data-face', tail ? 'tail' : 'head');
        await wait(200);
        if (gone()) return;
        const row = rows.children[thrown];
        row.removeChild(row.children[1]); row.appendChild(coinNode(tail, true));
        thrown += 1;
        if (thrown < 3) {
          tool.help.textContent = fill(words.more, { n: 3 - thrown });
          tool.actButton.textContent = fill(words.next, { n: thrown + 1 });
          tool.reopen();
          return;
        }
        done({ decision }, [fill(words.result, { faces: tails.map(faceName).join(', ') })]);
      } });
      tool.node.insertBefore(rows, tool.help);
    }

    function spinStage(names) {
      say(words.ready);
      const win = winner(names);
      const wheel = el('span');
      wheel.innerHTML = wheelArt(wheelIcons(names));
      const tool = stage({ thing: wheel, className: 'p1-wheelbox', label: words.act, help: words.help, act: async () => {
        const { surface } = tool;
        surface.style?.setProperty?.('--turn', `${3 * 360 + 360 - (names.indexOf(win) + 0.5) * WHEEL_LABEL_TURN}deg`);
        surface.classList.add('is-spin');
        await wait(3050);
        if (gone()) return;
        done({ three: names }, [fill(words.stopped, { name: win })]);
      } });
      // A flick spins it as a press does.
      let from = null;
      tool.surface.addEventListener('pointerdown', event => { from = [event.clientX, event.clientY]; });
      tool.surface.addEventListener('pointermove', event => {
        if (!from || Math.hypot(event.clientX - from[0], event.clientY - from[1]) <= 24) return;
        from = null; tool.go();
      });
      tool.surface.addEventListener('pointerup', () => { from = null; });
    }

    // Already seen today: the answer first.
    const seen = changed ? null : stored();
    if (seen) { say(pack.again); parent.appendChild(card(seen)); next(); switcher(); return; }
    talks[id]();
  }

  return {
    words: {
      ask: () => words.say,
      // The line on the result screen is the tool's own answer.
      line: () => {
        const answer = stored()?.answer;
        // The crystal ball's answer is one word, so it is said in the sentence that showed it.
        return answer && id === 'crystal' ? fill(words.seen, { word: answer, quoted: j('quoted', answer) }) : answer || null;
      },
    },
    talk: {
      opened: () => stored() !== null,
      // The result screen: a tool chosen and then skipped has no answer, so the one opened today is the answer.
      settle: () => { changed = false; },
      live,
      offer,
      past(parent) {
        const result = stored();
        if (!result) return;
        styled(parent); parent.appendChild(card(result));
      },
    },
  };
}
