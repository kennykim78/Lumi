// Screen parts of the today talk additions (approved mock 2026-12-24 p2-today-extras).
// The talk passes in its own bubble, line and button builders, so nothing here styles a new voice.
import { noteVisit, notePick, specialDay, drawerThing, takeEveningAsk, weekday, weekSet } from '../todayExtras.js';
import { getLanguage } from '../i18nClient.js';

const ICON = '<svg viewBox="0 0 24 24" width="32" height="32" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="var(--color-surface-alt)"/><path d="M9 6.6 h6 a1 1 0 0 1 1 1 v9.8 l-4 -2.6 l-4 2.6 v-9.8 a1 1 0 0 1 1 -1 z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
const ART = Object.freeze({
  candy: new URL('../../public/assets/p2-drawer/drawer-candy.svg', import.meta.url).href,
  key: new URL('../../public/assets/p2-drawer/drawer-key.svg', import.meta.url).href,
});
const packUrl = (lang) => new URL(`../../content/${lang}/_talk/today-extras.json`, import.meta.url);
const PACK_TIMEOUT_MS = 8000;

export const STYLES = `
.v2-talk__guess, .v2-talk__asks { display:flex; flex-direction:column; gap:8px; }
.v2-talk__asks:empty, .v2-talk__guess:empty { display:none; }
.v2-talk__said { display:flex; flex-direction:column; gap:12px; min-width:0; text-align:left; }
.v2-talk__said:empty { display:none; }
.v2-talk .rc41-flip[data-guess] .rc41-large-back { animation:tool-lift 3.6s ease-in-out infinite; }
.v2-talk__thing { display:flex; flex-direction:column; align-items:center; gap:10px; }
.v2-talk__thing > .v2-talk__bubble { align-self:stretch; }
.v2-talk .v2-talk__drawer { all:unset; box-sizing:border-box; width:100%; display:flex; align-items:center; gap:12px; min-height:60px; padding:10px 16px; border-radius:20px; background:var(--situation-bored); box-shadow:0 5px 0 var(--color-border); cursor:pointer; }
.v2-talk .v2-talk__drawer:focus-visible { outline:2px solid var(--color-primary); outline-offset:2px; }
.v2-talk .v2-talk__drawer:not([aria-expanded="true"]) { animation:tool-lift 3.6s ease-in-out infinite; }
.v2-talk__drawer .ic { flex:none; width:36px; height:36px; display:grid; place-items:center; color:var(--color-primary); }
.v2-talk__drawer .nm { flex:1; min-width:0; text-align:left; font-size:16px; font-weight:600; }
.v2-talk__drawer .hd { flex:none; width:18px; height:18px; border-radius:50%; background:var(--color-surface); border:1px solid var(--color-border-strong); }
.v2-talk__thing img { width:120px; height:120px; animation:art-rock 4s ease-in-out infinite; }
.v2-talk__thing .talk-env__top { display:block; align-self:center; width:100%; max-width:264px; padding:114px 0 0; --w:264px; }
.v2-talk__thing .talk-env { position:relative; display:block; width:100%; max-width:var(--w,120px); aspect-ratio:3/2; animation:art-rock 4s ease-in-out infinite; }
.v2-talk__thing .talk-env > * { position:absolute; display:block; left:0; right:0; }
.v2-talk__thing .talk-env__bk { inset:0; border-radius:8px; background:var(--talk-obj-line); }
.v2-talk__thing .talk-env__cd { left:6%; right:6%; bottom:6%; height:86%; display:grid; place-items:center; padding:6px 8px 40px; border:1px solid var(--talk-obj-line); border-radius:6px; background:var(--talk-obj-paper); color:var(--fixed-surface-ink); text-align:center; font-weight:600; font-size:15px; line-height:22px; }
.v2-talk__thing .talk-env__fr { inset:0; border:1px solid var(--talk-obj-line); border-radius:8px; background:var(--talk-obj-sand); clip-path:polygon(0 0,50% 56%,100% 0,100% 100%,0 100%); }
.v2-talk__thing .talk-env__fl { top:0; height:62%; background:color-mix(in srgb, var(--talk-obj-pencil) 9%, color-mix(in srgb, var(--talk-obj-line) 37%, var(--talk-obj-sand))); clip-path:polygon(0 0,100% 0,50% 100%); transform-origin:top; }
.v2-talk__thing .talk-env > .talk-env__se { left:50%; right:auto; top:56%; width:22%; aspect-ratio:1; transform:translate(-50%,-50%); border:2px solid var(--fixed-surface-paper); border-radius:50%; background:var(--mascot-heart-body); }
.v2-talk__thing .talk-env[data-open] .talk-env__fl { transform:rotateX(180deg); z-index:0; }
.v2-talk__thing .talk-env[data-open] .talk-env__se { opacity:0; }
.v2-talk__thing .talk-env[data-out] .talk-env__cd { transform:translateY(-58%); }
@media (max-width:359px) { .v2-talk__thing .talk-env__cd { font-size:14px; line-height:20px; padding-bottom:30px; } }
`;

/** Korean only. A pack that does not arrive leaves the talk as it is without the additions. */
export async function loadExtrasPack() {
  let timer;
  try {
    const read = (async () => {
      const lang = getLanguage();
      let res = await fetch(packUrl(lang), { cache: 'no-cache' });
      if (res.status === 404 && lang !== 'ko') res = await fetch(packUrl('ko'), { cache: 'no-cache' });
      return res.ok ? res.json() : null;
    })();
    const late = new Promise(resolve => { timer = setTimeout(resolve, PACK_TIMEOUT_MS, null); });
    const pack = await Promise.race([read, late]);
    return typeof pack?.['week.0'] === 'string' ? pack : null;
  } catch { return null; }
  finally { clearTimeout(timer); }
}

export function createExtras({ pack, person, when, self, todo, resultShown, ui: { line, button, bubble } }) {
  const say = (key, values = {}) => {
    if (typeof pack[key] !== 'string') throw new Error(`talk extras: missing sentence ${key}`);
    return Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, String(value)), pack[key]);
  };
  const special = specialDay(person, when, noteVisit(when));
  // Decided once per opening of the screen, so a repaint keeps the question.
  const evening = resultShown && takeEveningAsk(when, self, todo) ? todo : null;
  const mine = (parent, text) => parent.appendChild(line(text, 'v2-talk__me'));

  const firstKey = special ? `day.${special.kind}Q` : `${weekSet(when)}.${weekday(when)}`;

  return {
    say,
    evening,
    // Some approved questions already end with what to tap; the pack lists them.
    firstAsksPick: () => (pack.ownPick || []).includes(firstKey),
    greeting: () => special && say(`day.${special.kind}`, special.kind === 'term' ? { term: say(`term.${special.term}`) } : {}),
    firstQuestion: () => say(firstKey),
    notePick: () => notePick(when, self),

    /** The two guesses above the first card. */
    guessButtons(onPick) {
      const row = line('', 'v2-talk__guess', 'div');
      for (const answer of ['good', 'bad']) {
        const choice = button(say(`guess.${answer}`), () => onPick(answer), 'btn btn--line');
        choice.setAttribute('data-guess-choice', answer); row.appendChild(choice);
      }
      return row;
    },

    /** Three questions under the result. A pressed one moves into the conversation above the buttons. */
    askBack({ parent, asked, answer, onAsk }) {
      const said = line('', 'v2-talk__said', 'div');
      const asks = line('', 'v2-talk__asks', 'div');
      const show = entry => { mine(said, say(`back.${entry.k}`)); bubble(answer(entry), said); };
      asked.forEach(show);
      for (const k of ['why', 'how', 'must']) {
        if (asked.some(entry => entry.k === k)) continue;
        const choice = button(say(`back.${k}`), () => { asks.removeChild(choice); show(onAsk(k)); }, 'btn btn--line');
        choice.setAttribute('data-ask', k); asks.appendChild(choice);
      }
      parent.appendChild(said); parent.appendChild(asks);
    },

    /** The drawer at the end of the result, on its day of the week. */
    drawer({ opened, onOpen }) {
      const thing = drawerThing(when);
      if (!thing) return null;
      const spot = line('', 'v2-talk__thing', 'div'); spot.setAttribute('data-block', 'drawer');
      bubble(say('draw.open'), spot);
      let drawer = null;
      const open = () => {
        drawer.setAttribute('aria-expanded', 'true');
        if (thing === 'letter') {
          const top = line('', 'talk-env__top', 'span'); const env = line('', 'talk-env', 'span');
          env.setAttribute('data-open', ''); env.setAttribute('data-out', '');
          for (const part of ['bk', 'fl', 'cd', 'fr', 'se']) env.appendChild(line(part === 'cd' ? say('draw.paper') : '', `talk-env__${part}`, 'span'));
          top.appendChild(env); spot.appendChild(top);
        } else {
          const art = line('', '', 'img'); art.setAttribute('src', ART[thing]); art.setAttribute('alt', ''); art.setAttribute('data-thing', thing);
          spot.appendChild(art);
        }
        bubble(say(`draw.${thing}`), spot);
      };
      drawer = button('', () => {
        if (drawer.getAttribute('aria-expanded') === 'true') return;
        open(); onOpen();
      }, 'v2-talk__drawer');
      drawer.setAttribute('aria-expanded', 'false');
      const icon = line('', 'ic', 'span'); icon.innerHTML = ICON; drawer.appendChild(icon);
      drawer.appendChild(line(say('draw.name'), 'nm', 'span')); drawer.appendChild(line('', 'hd', 'span'));
      spot.appendChild(drawer);
      if (opened) open();
      return spot;
    },
  };
}
