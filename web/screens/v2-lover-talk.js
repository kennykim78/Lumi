// Lover chat with the seven-card pick, on the shared frame (web/talkFrame.js).
import { mountTalk } from '../talkFrame.js';
import { WANT, OFTEN, PICKS, cardsOf, loverPackReady, loverSet, loverDeck, autoPick, loverModel } from '../loverTalk.js';
import { MAJOR_IDS } from '../../engine/tarot2/ontology.js';
import { cardBack, cardImage } from '../rc41Cards.js';
import { text, button } from '../ui/talkQuestions.js';
import { stampOf } from '../selfStamp.js';

const STYLES = `
.talk-lover { display:flex; flex-direction:column; align-items:stretch; gap:12px; min-width:0; text-align:center; }
.talk-lover__deck { display:flex; flex-wrap:wrap; justify-content:center; gap:8px; }
.talk .talk-lover__card { display:block; width:100%; min-width:0; padding:0; border:0; border-radius:8px; background:none; }
.talk .talk-lover__deck .talk-lover__card { flex:0 0 calc((100% - 24px) / 4); }
.talk-lover > p[aria-live], .talk-lover > p:last-child { text-align:left; }
.talk-lover__seats, .talk-lover__pair { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; align-items:start; width:100%; text-align:center; }
.talk-lover__seat { display:flex; flex-direction:column; gap:8px; min-width:0; margin:0; }
.talk-lover__slot { display:grid; align-items:center; width:100%; max-width:132px; margin:0 auto; aspect-ratio:200/336; }
.talk-lover__slot[data-empty="true"] { aspect-ratio:auto; min-height:157.92px; border:2px dashed var(--color-border-strong); border-radius:12px; padding:6px; font-size:13px; line-height:19px; background:var(--color-surface-sunken); color:var(--color-text-muted); }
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
@keyframes talk-flip { from { transform:perspective(700px) rotateY(-90deg); } }
@keyframes talk-deal { from { opacity:0; transform:translateY(-16px); } }
@media (prefers-reduced-motion:no-preference) {
  .talk-lover__slot[data-open="true"] img { animation:talk-flip 420ms ease-out both; }
  .talk-lover__slot[data-placed="true"] .v2-step__back { animation:talk-deal 320ms ease-out both; }
}
`;

/**
 * pack = content/ko/_talk/lover-talk.json · frame = content/ko/_talk/frame-talk.json
 * paired = judgeCouple() of the same day, the same judgment as the couple result.
 * Returns null when no play is offered (vi, or an incomplete pack).
 */
export function mountLoverTalk({ body, person, when, pairId, paired, pack, frame }) {
  if (!loverPackReady(pack)) return null;
  const copy = (key, values = {}) => {
    if (typeof pack[key] !== 'string') throw new Error(`loverTalk: missing sentence ${key}`);
    return pack[key].replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(values, name) ? String(values[name]) : match);
  };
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
      const card = button('', () => take(n), `card-${i}`, 'talk-lover__card');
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
      const card = cards[deck.indexOf(n)]; card.disabled = true; card.style.visibility = 'hidden';
      const { slot } = slots[i];
      slot.textContent = ''; slot.removeAttribute('data-empty'); slot.setAttribute('data-placed', 'true');
      const back = cardBack(); back.setAttribute('aria-hidden', 'true'); slot.appendChild(back);
      tip.textContent = copy(i ? 'tool.flipMe' : 'tool.pickYou');
      if (i) turnStep();
      else cards[(deck.indexOf(n) + 1) % cards.length].focus?.({ preventScroll: true }); // the hidden card would drop focus
    }

    function turnStep() {
      fan.remove(); skip.remove(); seats.setAttribute('data-pick', 'false');
      const flips = slots.map(({ slot, caption }, i) => {
        const flip = button('', () => open(), `flip-${i ? 'you' : 'me'}`, 'talk-lover__card');
        flip.setAttribute('aria-label', copy(`tool.turn${i ? 'You' : 'Me'}`));
        const back = cardBack(); back.setAttribute('aria-hidden', 'true'); flip.appendChild(back);
        slot.textContent = ''; slot.appendChild(flip);
        flip.disabled = i === 1;
        function open() {
          if (i) { onPick(chosen.join('-')); return; }
          const n = chosen[0];
          slot.textContent = ''; slot.setAttribute('data-open', 'true'); slot.appendChild(image(n));
          caption.textContent = copy(`card.${n}.pic`);
          tip.textContent = copy('tool.flipYou');
          flips[1].disabled = false; flips[1].focus?.({ preventScroll: true });
        }
        return flip;
      });
      flips[0].focus?.({ preventScroll: true });
    }
  }

  function result(answers, pick) {
    const model = loverModel(answers, pick, paired, when);
    // Only the first sentence is set large (the frame styles the first paragraph), as in the approved mock.
    const answer = copy(model.answer), cut = answer.indexOf('. ') + 1;
    const blocks = [
      { k: 'answer', title: copy('head.answer'), parts: cut ? [answer.slice(0, cut), answer.slice(cut + 1)] : [answer] },
      { k: 'pair', title: copy('head.pair'), parts: [copy(`card.${model.me}.me`), copy(`card.${model.you}.you`), copy(model.pair), ...(model.differ ? [copy(model.differ)] : [])] },
    ];
    if (model.score !== null) {
      const ring = text('', 'talk__ring', 'div'); ring.setAttribute('aria-hidden', 'true');
      ring.style.setProperty?.('--talk-score', String(model.score));
      ring.appendChild(text(String(model.score), '', 'span'));
      blocks.push({ k: 'score', title: copy('head.score'), parts: [ring, copy('scoreNote', { score: model.score }), copy('scoreSeed')] });
    }
    blocks.push({ k: 'todo', title: copy('head.todo'), parts: model.todo.map(key => copy(key)) });
    return { why: model.why && copy(model.why), fixed: copy('fixed'), blocks };
  }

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
