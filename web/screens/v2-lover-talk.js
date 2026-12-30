// Lover chat with the seven-card pick, on the shared frame (web/talkFrame.js).
import { mountTalk } from '../talkFrame.js';
import { WANT, OFTEN, PICKS, cardsOf, loverPackReady, loverSet, loverDeck, autoPick, loverModel, loverDay, loverWeek } from '../loverTalk.js';
import { MAJOR_IDS } from '../../engine/tarot2/ontology.js';
import { cardBack, cardImage } from '../rc41Cards.js';
import { SOUND_HZ, effect, unlockSound } from '../sound.js';
import { text, button, ART_ROCK } from '../ui/talkQuestions.js';
import { stampOf } from '../selfStamp.js';
import { t } from '../i18nClient.js';
import { isReversed } from '../../engine/tarot2/spread.js';
import { FLOW_BAND_ORDER } from '../../engine/relation-judgment.js';
import { SELF_SLOT, fillSelfSlot, resolveParticles } from '../../locale/ko/particles.js';
import { dayColumns, stepStair } from '../ui/charts.js';
import { animateCharts } from '../ui/chartMotion.js';
import { CHART_STYLES, pairCharts } from '../ui/pairBasisCharts.js';
import { workDay } from '../ui/workResultBlocks.js';
import { personalDayNumber } from '../../engine/numerology.js';
import { signElement, starSign } from '../../engine/starsign.js';
import { identities } from '../pairGroupResult.js';
import { readTalkTone, saveTalkTone } from '../settingsStore.js';
import { TALK_TONES } from '../todayTalk.js';
import { Mascot } from '../ui/mascot.js';

const STYLES = `${ART_ROCK}${CHART_STYLES}.talk-lover { display:flex; flex-direction:column; align-items:stretch; gap:12px; min-width:0; text-align:center; }
.talk-lover__deck { display:flex; flex-wrap:wrap; justify-content:center; gap:8px; }
.talk .talk-lover__card { display:block; width:100%; min-width:0; padding:0; border:0; border-radius:8px; background:none; }
.talk .talk-lover__deck .talk-lover__card { flex:0 0 calc((100% - 24px) / 4); }
.talk-lover > p[aria-live], .talk-lover > p:last-child { text-align:left; }
.talk-lover__seats, .talk-lover__pair { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; align-items:start; width:100%; text-align:center; }
.talk-lover__seat { display:flex; flex-direction:column; gap:8px; min-width:0; margin:0; }
.talk-lover__slot { display:grid; align-items:center; width:100%; max-width:132px; margin:0 auto; aspect-ratio:200/336; }
.talk-lover__slot[data-empty="true"] { aspect-ratio:auto; min-height:157.92px; border:2px dashed var(--color-border-strong); border-radius:12px; padding:0; font-size:13px; line-height:19px; background:var(--color-surface-sunken); color:var(--color-text-muted); }
.talk-lover__seats[data-pick="true"] .talk-lover__slot { max-width:94px; }
.talk-lover__seats, .talk-lover[data-picked] .talk-lover__pair { gap:16px; }
.talk-lover__seats .talk-lover__seat, .talk-lover[data-picked] .talk-lover__seat { width:100%; max-width:132px; justify-self:center; }
.talk-lover__seats[data-pick="true"] .talk-lover__seat { max-width:94px; }
.talk-lover__seats .talk-lover__seat strong, .talk-lover[data-picked] .talk-lover__seat strong { font-weight:600; }
.talk-lover__seats .talk__note, .talk-lover[data-picked] .talk__note { margin-top:-8px; line-height:20px; color:var(--color-text-muted); }
.talk-lover__slot:not([data-empty]) { padding:2px; }
.talk-lover__slot[data-open="true"] img, .talk-lover[data-picked] .talk-lover__pair img { border-radius:12px; box-shadow:0 5px 12px rgb(91 85 112 / 18%); }
.talk-lover[data-picked] .talk-lover__pair img { max-width:128px; margin:2px auto; }
.talk-lover .v2-step__back, .talk-lover__pair .v2-step__back { width:100%; max-width:100%; height:auto; margin:0; aspect-ratio:200/336; overflow:hidden; border:1px solid var(--color-border-strong); border-radius:8px; background:var(--color-surface-alt); }
.talk-lover .v2-art-card { overflow:clip; }
.talk-lover__slot img:not(.v2-art-card-image), .talk-lover__pair img:not(.v2-art-card-image) { display:block; width:100%; height:100%; object-fit:cover; border-radius:8px; }
.talk-lover__pair img { max-width:132px; height:auto; margin:0 auto; }
@keyframes talk-flip-face { from { transform:perspective(800px) rotateY(-180deg); } to { transform:perspective(800px) rotateY(0deg); } }
@keyframes talk-flip-back { from { transform:perspective(800px) rotateY(0deg); } to { transform:perspective(800px) rotateY(180deg); } }
@keyframes talk-deal { from { opacity:0; transform:translateY(-40px) rotate(-8deg); } }
  .talk-lover__slot[data-turn] > * { grid-area:1/1; backface-visibility:hidden; animation:talk-flip-face 700ms cubic-bezier(.3,.7,.3,1) both; }
  .talk-lover__slot[data-turn] > .talk-lover__under { animation-name:talk-flip-back; }
  .talk-lover__deck .v2-step__back { animation:talk-deal 320ms var(--d,0ms) ease-out both; }
.talk-lover-res { display:flex; flex-direction:column; gap:12px; min-width:0; padding:16px 10px; border:1px solid var(--color-border); border-radius:24px; background:var(--color-surface); box-shadow:0 6px 18px color-mix(in srgb, var(--color-text) 6%, transparent); }
.talk-lover-res__chosen { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; justify-items:center; text-align:center; font-size:13px; line-height:1.4; }
.talk .talk-lover-res__chosen p { line-height:1.4; }
.talk-lover-res__chosen > div { display:flex; flex-direction:column; gap:4px; width:100%; max-width:132px; min-width:0; }
.talk-lover-res__chosen img { width:100%; height:auto; aspect-ratio:200/336; object-fit:cover; border-radius:8px; }
.talk-lover-res img[data-reversed="true"] { transform:rotate(180deg); }
.talk-lover-res__chosen b { font-size:14px; }
.talk .talk-lover-res__muted { font-size:12px; color:var(--color-text-muted); }
.talk .talk-lover-res__tonelab { font-size:13px; text-align:center; color:var(--color-text-muted); }
.talk-lover-res__tone { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; }
.talk .talk-lover-res__tone button { min-height:44px; padding:4px; border:1px solid var(--color-border); border-radius:22px; background:var(--color-surface); color:var(--color-text); font-size:13px; font-weight:400; line-height:1.35; }
.talk .talk-lover-res__tone button[aria-pressed="true"] { border-color:var(--color-primary); background:var(--color-primary); color:var(--color-on-primary); font-weight:700; outline:none; }
.talk .talk-lover-res__tone button:focus-visible { outline:2px solid var(--color-primary); }
.talk-lover-res__scene { display:flex; align-items:center; gap:14px; min-height:168px; padding:8px 4px; }
.talk-lover-res__face { display:flex; flex:none; align-self:flex-start; margin-top:28px; }
.talk-lover-res__face svg { width:88px; height:88px; overflow:visible; }
.talk-lover-res__scene > div:last-child { min-width:0; }
.talk-lover-res__scene p { font-size:13px; color:var(--color-text-muted); }
.talk .talk-lover-res__scene h3 { font-size:20px; font-weight:700; line-height:1.45; }
.talk .talk-lover-res__soft { padding:10px 12px; border-radius:14px; background:var(--color-bg); font-size:14px; color:var(--color-text-muted); }
.talk .talk-lover-res__help { padding:12px 14px; border:1px solid var(--color-border-strong); border-radius:16px; background:var(--color-surface); font-size:15px; color:var(--color-text); }
.talk-lover-res__sec { display:flex; flex-direction:column; gap:8px; padding:14px 11px; border:1px solid var(--color-border); border-radius:20px; background:var(--color-surface); font-size:15px; }
.talk .talk-lover-res__sec h3 { font-size:15px; font-weight:700; line-height:1.5; }
.talk-lover-res__sec[data-lav] { background:var(--situation-bored); }
/* The mock's 4px above and below each chart. It sits on the holder: the shared drawing sets its own margin inline. */
.talk-lover-res__sec[data-lover-block] > div { margin-block:4px; }
.talk-lover-res__sec .talk-res__figure > svg { display:block; max-width:100%; height:auto; overflow:visible; }
.talk-lover-res__sec[data-todo] { border-color:color-mix(in srgb, var(--token-mid-fg) 35%, var(--color-border)); background:var(--token-mid-bg); }
.talk-lover-res__mean { display:grid; grid-template-columns:44px minmax(0,1fr); gap:10px; align-items:center; }
.talk-lover-res__mean img { width:44px; height:74px; object-fit:cover; border-radius:6px; }
.talk .talk-lover-res__mean small { display:block; line-height:1.6; font-size:13px; color:var(--color-text-muted); }
.talk .talk-lover-res__tag { align-self:flex-start; padding:2px 10px; border:1px solid var(--v2-accent-line-active); border-radius:999px; background:var(--color-surface); color:var(--v2-accent-ink); font-size:13px; font-weight:700; }
.talk-lover-res__why { display:flex; flex-direction:column; gap:8px; padding:10px 12px; border-radius:14px; background:var(--color-bg); color:var(--color-text-muted); font-size:14px; }
.talk-lover-res__why b { color:var(--color-text); }
.talk .talk-lover-res__job { font-size:17px; font-weight:700; line-height:1.45; }
.talk-lover-res summary { display:flex; align-items:center; min-height:44px; font-size:16px; cursor:pointer; color:var(--color-primary); font-weight:700; }
.talk-lover-res details > div { display:flex; flex-direction:column; gap:12px; }
.talk .talk-lover-res__note { font-size:14px; color:var(--color-text-muted); }
.talk-lover-res__grade { display:flex; align-items:center; gap:14px; }
.talk-lover-res__ring { display:grid; place-items:center; flex:none; width:76px; height:76px; border-radius:50%; background:conic-gradient(var(--color-primary) calc(var(--talk-score) * 1%), var(--color-border) 0); }
.talk-lover-res__ring strong { display:grid; place-items:center; width:60px; height:60px; border-radius:50%; background:var(--color-surface); font-size:22px; font-variant-numeric:tabular-nums; }
.talk-lover-res .v2-relationship-result__people { gap:0; margin-top:0; }
/* The answer heading takes focus for readers only; the page draws no ring on it. Controls keep theirs. */
.talk .talk-lover-res__scene h3:focus { outline:none; }
.talk-lover-res .v2-relationship-result__link { visibility:hidden; }
.talk-lover-res .v2-relationship-result__zodiac { display:grid; place-items:center; width:76px; height:76px; border-radius:50%; background:var(--situation-party); box-shadow:none; }
.talk .talk-lover-res__last { text-align:center; font-size:16px; font-weight:700; }
.talk .talk-lover-res [data-talk-action="again"] { font-size:16px; }
.talk .talk-lover-res__sec .btn--primary { font-weight:700; }
.talk-lover-res .v2-relationship-result__person > .t-label { font-size:14px; font-weight:400; }
.talk-lover-res__chosen img, .talk-lover-res__mean img, .talk-lover-res .v2-relationship-result__zodiac { animation:art-rock 4s ease-in-out infinite; }
.talk .talk-lover-res__fixed { text-align:center; }
/* The page's side gutter is 14px (10px when narrow); the app screen's is 24px. */
.talk-lover-res { margin-inline:-10px; }
@media (max-width:339px) {
  .talk-lover-res { margin-inline:-14px; padding:14px 8px; }
  .talk-lover-res__sec { padding:12px 9px; }
  .talk-lover-res__scene { gap:10px; }
  .talk-lover-res__face svg { width:76px; height:76px; }
  .talk .talk-lover-res__scene h3 { font-size:18px; }
}
`;

function strictKeys(words) {
  return new Proxy(words, { get(target, key) {
    if (!Object.hasOwn(target, key)) throw new Error(`loverTalk: unlisted shared word ${String(key)}`);
    return target[key];
  } });
}

/**
 * pack = content/ko/_talk/lover-talk.json · frame = content/ko/_talk/frame-talk.json
 * paired = judgeCouple() of the same day, the same judgment as the couple result.
 * tarot = content/{locale}/_v2/tarot.json (card names and meanings) · labels = { me, them }.
 * shared = the friend chat pack: chart words the lover result reuses. Without it no chart is drawn.
 * Returns null when no play is offered (vi, or an incomplete pack).
 */
export function mountLoverTalk({ body, person, when, pairId, paired, pack, frame, tarot, labels, shared = {} }) {
  if (!loverPackReady(pack) || !tarot || !labels) return null;
  const copy = (key, values = {}) => {
    if (typeof pack[key] !== 'string') throw new Error(`loverTalk: missing sentence ${key}`);
    return pack[key].replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(values, name) ? String(values[name]) : match);
  };
  // labels.me is the saved own name, or the default 「나」 when none is saved.
  const own = labels.me !== t('me');
  const mineKey = (key, named = `${key}.named`) => own && typeof pack[named] === 'string' ? named : key;
  const set = `set.${loverSet(when)}`;
  const deck = loverDeck(pairId, when);
  const image = n => cardImage(MAJOR_IDS[n], copy(`card.${n}.name`));
  const styled = node => {
    const style = document.createElement('style'); style.textContent = STYLES; node.appendChild(style);
    return node;
  };
  let chosen = [];

  // part = 'name' on the result (card name only) · 'pic' right after the flip (what the picture shows).
  function art(pick, part = 'name') {
    const box = styled(text('', 'talk-lover', 'div'));
    const pair = text('', 'talk-lover__pair', 'div');
    cardsOf(pick).forEach((n, i) => {
      const figure = text('', 'talk-lover__seat', 'figure');
      figure.append(image(n), text(copy(`tool.${i ? 'you' : 'me'}`), 't-body', 'strong'),
        text(copy(`card.${n}.${part}`), 'talk__note'));
      pair.appendChild(figure);
    });
    box.appendChild(pair);
    return box;
  }

  function picked(pick) {
    const box = art(pick, 'pic');
    box.setAttribute('data-picked', 'true');   // the card step, not the result top
    box.appendChild(text(copy('tool.done')));
    return box;
  }

  function mountCards(parent, onPick) {
    chosen = [];
    const stage = styled(text('', 'talk-lover', 'div'));
    // Without a browser (no matchMedia) everything happens at once, as in talkFrame.
    const still = () => typeof globalThis.matchMedia !== 'function';
    const later = (ms, run) => { if (still()) run(); else setTimeout(() => { if (stage.isConnected !== false) run(); }, ms); };
    const tip = text(copy('tool.pickMe')); tip.setAttribute('aria-live', 'polite');
    // Order of the approved mock: the two seats, the hint, the deck, skip.
    const fan = text('', 'talk-lover__deck', 'div'); fan.setAttribute('role', 'group'); fan.setAttribute('aria-label', copy('tool.deck'));
    const seats = text('', 'talk-lover__seats', 'div');
    seats.setAttribute('data-pick', 'true');   // small seats while the deck is on screen
    const slots = ['me', 'you'].map((side, i) => {
      const seat = text('', 'talk-lover__seat', 'div');
      const slot = text(copy(`tool.empty${i ? 'You' : 'Me'}`), 'talk-lover__slot', 'div');
      slot.setAttribute('data-empty', 'true');
      const caption = text('', 'talk__note');
      seat.append(slot, text(copy(`tool.${side}`), 't-body', 'strong'), caption); seats.appendChild(seat);
      return { slot, caption };
    });
    const cards = deck.map((n, i) => {
      const card = button('', () => take(n), `card-${i}`, 'talk-lover__card tool-lift');
      card.setAttribute('style', `--tool-delay:-${(i * 1.3 % 3.6).toFixed(1)}s;--d:${i * 70}ms`);
      card.setAttribute('aria-label', copy('tool.choose', { num: i + 1 }));
      const back = cardBack(); back.setAttribute('aria-hidden', 'true'); card.appendChild(back);
      fan.appendChild(card);
      return card;
    });
    const skip = button(copy('tool.skip'), () => {
      for (const n of autoPick(deck, chosen).split('-').map(Number).slice(chosen.length)) take(n);
    }, 'toolSkip');
    stage.append(seats, tip, fan, skip);
    parent.appendChild(stage);

    function take(n) {
      if (chosen.length > 1 || chosen.includes(n)) return;
      const i = chosen.push(n) - 1;
      const card = cards[deck.indexOf(n)]; card.disabled = true;
      const from = card.getBoundingClientRect?.();
      card.style.visibility = 'hidden';
      const { slot } = slots[i];
      slot.textContent = ''; slot.removeAttribute('data-empty'); slot.setAttribute('data-placed', 'true');
      const back = cardBack(); back.setAttribute('aria-hidden', 'true'); slot.appendChild(back);
      fly(back, from);
      tip.textContent = copy(i ? 'tool.flipMe' : 'tool.pickYou');
      if (i) { skip.remove(); cards.forEach(other => { other.disabled = true; }); later(480, fold); }
      else cards[(deck.indexOf(n) + 1) % cards.length].focus?.({ preventScroll: true }); // the hidden card would drop focus
    }

    // The chosen card travels from its place in the deck to its seat (approved mock 12/22).
    function fly(back, from) {
      const to = back.getBoundingClientRect?.();
      if (still() || !back.animate || !from?.width || !to?.width) return;
      const start = `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width})`;
      back.animate([{ transform: start, transformOrigin: '0 0', zIndex: 3 }, { transform: 'none', transformOrigin: '0 0', zIndex: 3 }],
        { duration: 460, easing: 'cubic-bezier(.3,.8,.3,1)' });
    }

    // Then the rest of the deck sinks away and the two seats grow.
    function fold() {
      if (still() || !fan.animate) { turnStep(); return; }
      fan.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(20px)' }], { duration: 240, fill: 'forwards' });
      later(240, turnStep);
    }

    // Both faces share the seat and turn together; the words wait for the face.
    function turnOver(slot, n) {
      const under = cardBack('talk-lover__under'); under.setAttribute('aria-hidden', 'true');
      slot.textContent = ''; slot.setAttribute('data-open', 'true'); slot.setAttribute('data-turn', 'true');
      slot.append(image(n), under);
    }

    function turnStep() {
      fan.remove(); seats.setAttribute('data-pick', 'false');
      const flips = slots.map(({ slot, caption }, i) => {
        const flip = button('', () => open(), `flip-${i ? 'you' : 'me'}`, 'talk-lover__card tool-lift');
        flip.setAttribute('style', `--tool-delay:-${i * 1.3}s`);
        flip.setAttribute('aria-label', copy(`tool.turn${i ? 'You' : 'Me'}`));
        const back = cardBack(); back.setAttribute('aria-hidden', 'true'); flip.appendChild(back);
        slot.textContent = ''; slot.appendChild(flip);
        flip.disabled = i === 1;
        function open() {
          unlockSound(); effect(SOUND_HZ.card);
          const n = chosen[i];
          turnOver(slot, n);
          later(560, () => {
            caption.textContent = copy(`card.${n}.pic`);
            if (i) { onPick(chosen.join('-')); return; }
            tip.textContent = copy('tool.flipYou');
            flips[1].disabled = false; flips[1].focus?.({ preventScroll: true });
          });
        }
        return flip;
      });
      flips[0].focus?.({ preventScroll: true });
    }
  }

  // Chart words from the friend pack. A nameless partner's label is a placeholder, so no sentence names them.
  const named = () => labels.them !== t('v2steps.namePlaceholder');
  const has = (...keys) => named() && keys.every(key => typeof shared[key] === 'string' && shared[key].trim());
  const say = (key, values = {}) => shared[key].replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(values, name) ? String(values[name]) : match);
  // The two friend-pack words read by name. An absent word stays undefined; a name not listed here throws.
  const optional = strictKeys(Object.fromEntries(['join.subject', 'fold.more'].map(key => [key, shared[key]])));
  const el = (cls, children = [], tag = 'div') => {
    const node = text('', cls, tag); node.append(...children.filter(Boolean)); return node;
  };
  const block = (k, title, children, attrs = {}) => {
    const node = el('talk-lover-res__sec', [text(title, '', 'h3'), ...children], 'section');
    node.setAttribute('data-talk-block', k);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    return node;
  };
  const chart = (kind, title, svg, lines) => {
    const box = el(''); box.innerHTML = svg;
    const node = el('talk-lover-res__sec', [text(title, '', 'h3'), box, ...lines.map(line => text(line))], 'section');
    node.setAttribute('data-lover-block', kind);
    return node;
  };
  const toneOf = band => ['good', 'smooth'].includes(band) ? 'good' : ['caution', 'hard'].includes(band) ? 'caution' : 'normal';
  // The heart follows the saju value on every day basis. One good side and one caution side is normal.
  const heartFace = () => {
    const sides = [paired?.relation?.directional?.aToB, paired?.relation?.directional?.bToA].map(row => toneOf(row?.band));
    return sides[0] === sides[1] ? sides[0] : 'normal';
  };
  const bands = FLOW_BAND_ORDER.map(band => `step.${band}`);

  function stair(turn) {
    const step = paired?.relation?.flowStep;
    if (!step) return null;
    const from = FLOW_BAND_ORDER.indexOf(step.from), to = FLOW_BAND_ORDER.indexOf(step.to);
    const move = to - from; // the engine moves one step at most
    if (from < 0 || to < 0 || Math.abs(move) > 1) return null;
    if (!has(...bands, ...(move ? ['stair.title.up', 'stair.date'] : ['stair.title', 'stair.stays', 'stair.line.same']),
      ...(move > 0 ? ['stair.up', 'stair.line.up'] : []))) return null;
    const values = { me: labels.me, them: labels.them, step: say(`step.${step.to}`),
      from: say(`step.${step.from}`), to: say(`step.${step.to}`),
      date: move ? say('stair.date', { month: Number(when.slice(5, 7)), day: Number(when.slice(8, 10)) }) : '' };
    const heading = move ? 'stair.title.up' : 'stair.title';
    const title = own ? resolveParticles(copy(`${heading}.named`, values)) : say(heading, values);
    const label = move > 0 ? say('stair.up') : move < 0 ? copy('stair.down') : say('stair.stays');
    const line = move > 0 ? say('stair.line.up', values) : move < 0 ? copy('stair.line.down', values)
      : turn ? copy(mineKey('stair.line.same'), values)
        : own ? copy('stair.line.same.first.named', values) : say('stair.line.same', values);
    return chart('stair', title, stepStair({ stepLabels: bands.map(key => say(key)), from, to, moveLabel: label, ariaLabel: title }),
      [resolveParticles(line)]);
  }

  // The sentence under the arrows: what the partner gives me first, then what I give the partner.
  function feel(turn) {
    const { aToB, bToA } = paired.relation?.directional || {};
    if (!aToB || !bToA) return null;
    return copy(mineKey(`feel.${toneOf(aToB.band)}.${toneOf(bToA.band)}${turn ? '.b' : ''}`), { me: labels.me, them: labels.them });
  }
  function numbersLine() {
    const [mine, theirs] = [paired.a, paired.b].map(trace => personalDayNumber(trace?.input?.birthDate, when));
    if (!mine || !theirs || (mine !== theirs && !named())) return null;
    const end = [2, 4, 5, 9].includes(mine) ? 'yeyo' : 'ieyo'; // the Korean reading of the number
    return copy(mineKey(`numbers.${mine === theirs ? 'same' : 'differ'}.${end}`), { me: labels.me, mine, theirs, them: labels.them });
  }
  function starLine() {
    const [mine, theirs] = [paired.a, paired.b].map(trace => trace?.input?.birthDate
      ? shared[`star.${signElement(starSign(trace.input.birthDate))}`] : null);
    if (!mine || !theirs || (mine !== theirs && !named())) return null;
    return copy(mineKey(`star.${mine === theirs ? 'same' : 'differ'}`), { me: labels.me, mine, theirs, them: labels.them });
  }
  // My own seven days only; the partner's days are not charted.
  function week(turn) {
    const days = workDay(person, when)?.week;
    if (!days || !days.every(day => Number.isFinite(day.value))) return null;
    const signed = value => `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value)}`;
    const title = copy(mineKey('week.title'), { me: labels.me }), said = loverWeek(days, turn);
    const spoken = days.map(({ date, value }) => copy('week.aria', { day: Number(date.slice(8)), value: signed(value) })).join(', ');
    return chart('week', title, dayColumns({ ariaLabel: spoken, days: days.map(({ date, value, weekday }, i) => ({
      value, valueText: signed(value), date: String(Number(date.slice(8))), today: i === 0,
      day: i === 0 ? t('today.title') : t(`birth.weekday.${weekday}`),
    })) }), said ? [copy(said.key, { day: said.day })] : []);
  }

  // The chart of the day (the company result's part) with the lover sentences under it.
  function dayCharts({ basis, turn }) {
    // Some languages have no subject particle: join.subject may be ''.
    if (!paired || typeof optional['join.subject'] !== 'string') return [];
    const words = (key, values = {}) => {
      // Two sentences have a second wording of their own; the friend pack holds the other.
      let raw = !turn && (key === 'wheels.line' || key === 'need.both') ? copy(key) : shared[key];
      if (own && key === 'wheels.line') raw = copy(turn ? 'wheels.line.shared.named' : 'wheels.line.named');
      if (typeof raw !== 'string' || (key !== 'join.subject' && !raw.trim())) return null;
      const all = { me: labels.me, ...values };
      return raw.replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(all, name) ? String(all[name]) : match);
    };
    const sections = pairCharts({ say: words, paired, labels, basis, when, withNeed: basis === 'elements', needBoth: true,
      starCellsDay: turn === 1, namesNameless: false, wheelLabel: 16 });
    const under = (kind, lines) => {
      const node = sections.find(section => section.getAttribute('data-chart') === kind);
      node?.append(...lines.filter(Boolean).map(line => text(line)));
    };
    under('arrows', [shared['arrows.line'], feel(turn)]);
    under('numbers', [numbersLine()]);
    under('star', [starLine()]);
    for (const node of sections) {
      node.className = 'talk-lover-res__sec';
      node.setAttribute('data-lover-block', node.getAttribute('data-chart'));
    }
    const extra = basis === 'monthYear' ? stair(turn) : basis === 'saju' ? week(turn) : null;
    return [...sections, extra].filter(Boolean);
  }

  function resultView(answers, pick, controls) {
    const model = loverModel(answers, pick, paired, when);
    const cards = [['me', model.me, 'aToB'], ['you', model.you, 'bToA']].map(([side, n, seat]) => {
      const id = MAJOR_IDS[n], reversed = isReversed(id, seat, when, pairId);
      const name = tarot[`tarot.${id}.display.name`], way = reversed ? 'rev' : 'up';
      return { side, id, name, reversed, meaning: tarot[`tarot.${id}.${way}.love`] ?? tarot[`tarot.${id}.${way}.core`] };
    });
    const [mine, theirs] = cards;
    const picture = (card, alt) => cardImage(card.id, alt ? card.name : '', card.reversed);

    const chosen = el('talk-lover-res__chosen', cards.map(card => el('', [
      text(copy(`tool.${card.side}`)), picture(card, true), text(card.name, '', 'b'),
      text(t(card.reversed ? 'v2steps.rc41.reversed' : 'v2steps.rc41.upright'), 'talk-lover-res__muted'),
    ])));

    // The answer set large is the partner's card meaning; today's answer sentences sit under it and in the fold.
    const answer = copy(model.answer), cut = answer.indexOf('. ') + 1;
    const first = cut ? answer.slice(0, cut) : answer, rest = cut ? answer.slice(cut + 1) : '';
    const face = el('talk-lover-res__face', [Mascot({ kind: 'heart', size: 88, face: heartFace() })]);
    const scene = el('talk-lover-res__scene', [face, el('', [text(copy('head.answer')), text(theirs.meaning, '', 'h3')])], 'section');
    scene.setAttribute('data-talk-block', 'answer');

    const pairKind = model.pair.split('.')[1];
    const pair = block('pair', copy('head.pair'), [
      ...cards.map(card => el('talk-lover-res__mean', [picture(card, false),
        el('', [text(`${copy(`tool.${card.side}`)}, ${card.name}`, '', 'small'), text(card.meaning)])])),
      text(copy(`pair.tag.${pairKind}`), 'talk-lover-res__tag', 'span'),
      text(copy(model.pair)),
      model.differ ? text(copy(model.differ)) : null,
    ], { 'data-lav': 'true' });

    const day = loverDay(when);
    const charts = dayCharts(day);
    // Without a partner name the arrows day draws no chart: no reason line, and nothing about graphs.
    const reasons = charts.length ? [['v2talk.why', day.why], ['v2talk.unchanged', 'why.same']]
      : day.basis === 'monthYear' && paired && !named() ? [['v2talk.unchanged', 'why.sameScore']] : [];
    const why = reasons.length ? el('talk-lover-res__why', reasons.map(
      ([label, key]) => el('', [text(`${t(label)}: `, '', 'b'), text(copy(key), '', 'span')], 'p'))) : null;

    const [job, ...more] = model.todo.map(key => copy(key));
    let will = null, again = null;
    if (controls) {
      again = button(frame.again, controls.again, 'again');
      will = button(controls.will ? frame.willDone : frame.will, () => {
        const hadFocus = document.activeElement === will;
        controls.keep(); will.textContent = frame.willDone; will.disabled = true;
        if (hadFocus) again.focus({ preventScroll: true });
      }, 'will', 'btn btn--primary');
      will.disabled = controls.will;
    }
    const todo = block('todo', copy('head.todo'), [
      shared['todo.tag'] ? text(say('todo.tag'), 'talk-lover-res__tag', 'span') : null,
      text(job, 'talk-lover-res__job'), ...more.map(line => text(line)), will,
    ], { 'data-todo': 'true' });

    const fold = el('', [], 'details');
    const score = model.score === null ? null : (() => {
      const ring = el('talk-lover-res__ring', [text(String(model.score), '', 'strong')]);
      ring.setAttribute('aria-hidden', 'true'); ring.style.setProperty?.('--talk-score', String(model.score));
      ring.setAttribute('data-motion-chart', ''); ring.setAttribute('data-motion', 'ring');
      const people = [[paired.a, labels.me], [paired.b, labels.them]]
        .map(([trace, nickname]) => ({ nickname, zodiac: trace?.calendar?.pillars?.year?.branch }));
      return block('score', copy('head.score'), [
        el('talk-lover-res__grade', [ring, text(copy('scoreNote', { score: model.score }))]),
        text(copy('scoreSeed'), 'talk-lover-res__note'), identities(people, { art: true }),
      ]);
    })();
    const folded = (title, children, lav) => {
      const node = el('talk-lover-res__sec', [text(title, '', 'h3'), ...children], 'section');
      if (lav) node.setAttribute('data-lav', 'true');
      return node;
    };
    fold.append(text(optional['fold.more'] || copy('head.answer'), '', 'summary'), el('', [
      folded(copy('head.answer'), [text(first), model.why ? text(copy(model.why), 'talk-lover-res__note') : null]),
      folded(copy('head.pair'), [text(copy(`card.${model.me}.me`)), text(copy(`card.${model.you}.you`))], true),
      score,
    ]));

    let tone = readTalkTone() || TALK_TONES[0];
    const last = text(frame[`tone.${tone}.last`], 'talk-lover-res__last'); last.setAttribute('aria-live', 'polite');
    let toneRows = [];
    if (controls) {
      const group = el('talk-lover-res__tone');
      group.setAttribute('role', 'group'); group.setAttribute('aria-label', frame.toneQuestion);
      const choices = TALK_TONES.map(value => {
        const choice = button(frame[`tone.${value}.label`], () => {
          tone = value; saveTalkTone(value);
          choices.forEach((other, i) => other.setAttribute('aria-pressed', String(TALK_TONES[i] === tone)));
          last.textContent = frame[`tone.${tone}.last`];
        }, `tone-${value}`);
        choice.setAttribute('aria-pressed', String(value === tone)); group.appendChild(choice);
        return choice;
      });
      toneRows = [text(frame.toneQuestion, 'talk-lover-res__tonelab'), group];
    }

    const result = animateCharts(styled(el('talk-lover-res', [
      chosen, ...toneRows, scene, rest ? text(rest, 'talk-lover-res__soft') : null,
      // Quarrel result only (APPROVED_DESIGNS 12/24, counselling phone lines). Plain text, no link.
      answers.want === 'quarrel' ? text(copy('help.quarrel'), 'talk-lover-res__help') : null,
      ...charts, pair, why, todo, fold, last, text(copy('fixed'), 'talk-lover-res__note talk-lover-res__fixed'), again,
    ])));
    result.shareSentence = theirs.meaning;
    return result;
  }

  const result = (answers, pick, controls) => ({ node: resultView(answers, pick, controls) });

  const options = (step, values, label) => values.map(value => ({ value, label: label(value) }));
  const steps = [
    {
      id: 'want', kind: 'choice', question: copy(`${set}.question.want`), again: copy('again.want'),
      options: options('want', WANT, value => copy(`${set}.want.${value}.label`)),
      say: value => copy(`${set}.want.${value}.label`), reply: value => copy(`${set}.want.${value}.reply`),
    },
    {
      id: 'often', kind: 'choice', skip: true, question: copy(`${set}.question.often`),
      options: options('often', OFTEN, value => copy(`guess.${value}`)),
      say: value => copy(`guess.${value}`), reply: value => copy(`${set}.often.${value}.reply`),
    },
  ];
  const play = {
    id: 'lover', title: copy('title'), tag: copy('tag'), asked: copy('asked'), skipReply: copy('skipReply'), worry: 'want', steps,
    headless: true,
    tool: { values: PICKS, question: copy('tool.question'), auto: () => autoPick(deck, chosen), art, picked, mount: mountCards },
    result,
  };
  return mountTalk({ body, play, frame, when, self: stampOf(person, person.cal), face: 'couple', pairId });
}
