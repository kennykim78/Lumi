/* The boast card of the ideal-type game, frames 88-90 of the approved mockup. Memory only. Another
 * player's name goes on the card only when that player presses yes; the own photo and the ranking never do. */
import { winner } from '../rules/ideal-battle.js';
import { face } from '../art/base.js';
import { crowned } from '../art/stage.js';
import { chipArt, coverArt } from './ideal-type-art.js';

const WIDTH = 1080, HEIGHT = 1920, MARGIN = 60;

/**
 * @param {object} kit the helpers of ideal-type.js, with `show` of the battle screens
 * @param {object} state rules state after the battle
 * @param {number} seat the player the card is about
 * @param {() => void} back the page the card was opened from
 */
export function openBragCard({ show, shell, doc, t, name, faceName, el, drawn, add, head, button }, state, seat, back) {
  const other = winner(state, seat);
  const wanted = { name: true, charms: true, flaws: false };
  let answer = null; // of the other player: null (not asked), 'yes', 'too' or 'no'
  const named = () => answer === 'yes' || answer === 'too';
  const chips = (id, category) => state.cards[id]?.[category] ?? [];

  /* Frame 88. */
  function showWhat() {
    show({
      title: t('brag.title'), back,
      paint(body, foot, screen) {
        body.className = 'body ideal';
        const list = el('div', 'switches');
        for (const key of ['name', 'charms', 'flaws']) {
          const knob = el('span', 'tog');
          const toggle = button(screen, 'togb', '', () => { wanted[key] = !wanted[key]; paint(); });
          const paint = () => {
            knob.className = wanted[key] ? 'tog on' : 'tog';
            toggle.setAttribute('aria-checked', String(wanted[key]));
          };
          toggle.setAttribute('role', 'switch');
          toggle.setAttribute('aria-label', t(`brag.${key}`));
          paint();
          add(list, add(el('div'), el('b', '', t(`brag.${key}`)), add(toggle, knob)));
        }
        add(body, head(t('brag.what')), list);
        if (answer === null) {
          const ask = button(screen, 'ask-min', '', showAsk);
          add(body, add(ask, drawn('span', '', face(faceName(other), { width: 54 })), el('b', '', t('brag.ask', { name: name(other) }))));
        }
        add(foot, button(screen, 'btn', t('brag.see'), showCard));
      },
    });
  }

  /* Frame 89: the other player presses; leaving without a press keeps the name off. */
  function showAsk() {
    const reply = value => () => { answer = value; showWhat(); };
    show({
      title: t('brag.other', { name: name(other) }), back: showWhat, moment: 'win',
      paint(body, foot, screen) {
        add(body, drawn('div', 'art', crowned(faceName(other))), head(t('brag.may'), t('brag.picked', { name: name(seat) })));
        add(foot, button(screen, 'btn', t('brag.yes'), reply('yes')), button(screen, 'btn btn--ghost', t('brag.too'), reply('too')),
          button(screen, 'quiet', t('brag.no'), reply('no')));
      },
    });
  }

  const title = () => {
    const key = `brag.${named() ? 'is' : 'secret'}${wanted.name ? '' : '.noname'}`;
    return t(key, { name: name(seat), other: name(other) });
  };

  /* Frame 90. */
  function showCard() {
    show({
      title: t('brag.title'), back: showWhat,
      paint(body, foot, screen) {
        body.className = 'body ideal';
        const card = add(el('div', 'share'), drawn('div', 'art', coverArt()), el('h3', '', title()));
        const row = list => {
          if (!list.length) return;
          const node = drawn('div', 'mini', list.map(chip => chipArt(chip, 40)).join(''));
          node.setAttribute('role', 'img');
          node.setAttribute('aria-label', list.map(chip => chip.text).join(', '));
          add(card, node);
        };
        row(wanted.charms ? chips(other, 'strength') : []);
        row([...(wanted.flaws ? chips(seat, 'flaw') : []), ...(answer === 'too' ? chips(other, 'flaw') : [])]);
        add(card, el('b', '', t('brag.who')), el('small', '', t('brag.brand')));
        add(body, card);
        const out = send => () => picture(doc, card).then(async canvas => {
          if (shell.current !== screen) return;
          const share = await import('../../share.js');
          if (send) await share.shareOrDownload(canvas, { fileName: 'yeona-card.png', shareTitle: t('brag.title') });
          else share.downloadCard(canvas, 'yeona-card.png');
        });
        add(foot, button(screen, 'btn', t('brag.send'), out(true)), button(screen, 'quiet', t('brag.save'), out(false)));
      },
    });
  }

  showWhat();
}

/** The card as it is on the screen, redrawn in the middle of a 9:16 canvas. Colours are read from the page. */
async function picture(doc, card) {
  const view = doc.defaultView;
  const canvas = doc.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  const style = view.getComputedStyle(card);
  const token = key => style.getPropertyValue(key).trim();
  const box = card.getBoundingClientRect();
  const scale = Math.min((WIDTH - MARGIN * 2) / box.width, (HEIGHT - MARGIN * 2) / box.height);
  const left = (WIDTH - box.width * scale) / 2, top = (HEIGHT - box.height * scale) / 2;
  const place = node => {
    const r = node.getBoundingClientRect();
    return [left + (r.left - box.left) * scale, top + (r.top - box.top) * scale, r.width * scale, r.height * scale];
  };
  ctx.fillStyle = token('--bg');
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const fill = ctx.createLinearGradient(0, top, 0, top + box.height * scale);
  fill.addColorStop(0, token('--d-t'));
  fill.addColorStop(1, token('--surface'));
  ctx.fillStyle = fill;
  ctx.strokeStyle = token('--sand-line');
  ctx.lineWidth = scale;
  ctx.beginPath();
  ctx.roundRect(left, top, box.width * scale, box.height * scale, 26 * scale);
  ctx.fill();
  ctx.stroke();
  for (const art of card.querySelectorAll('svg')) {
    const [x, y, w, h] = place(art);
    const copy = art.cloneNode(true);
    copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    copy.setAttribute('width', w);
    copy.setAttribute('height', h);
    const image = new view.Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(copy.outerHTML.replace(/var\((--[\w-]+)\)/g, (_, key) => token(key)))}`;
    await image.decode();
    ctx.drawImage(image, x, y, w, h);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const node of card.querySelectorAll('h3, b, small')) {
    const font = view.getComputedStyle(node);
    const [x, y, w, h] = place(node);
    const size = parseFloat(font.fontSize) * scale;
    ctx.fillStyle = font.color;
    ctx.font = `${font.fontWeight} ${size}px ${font.fontFamily}`;
    const lines = [];
    for (const word of node.textContent.split(' ')) {
      const joined = lines.length ? `${lines.at(-1)} ${word}` : word;
      if (lines.length && ctx.measureText(joined).width <= w + 1) lines[lines.length - 1] = joined;
      else lines.push(word);
    }
    lines.forEach((line, i) => ctx.fillText(line, x + w / 2, y + (h / lines.length) * (i + 0.5)));
  }
  return canvas;
}
