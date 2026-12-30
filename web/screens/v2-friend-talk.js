import { t } from '../i18nClient.js';
import { FLOW_BAND_ORDER } from '../../engine/relation-judgment.js';
import { personalDayNumber } from '../../engine/numerology.js';
import { signElement, starSign } from '../../engine/starsign.js';
import { resultBasis } from '../resultBasis.js';
import { chatShareButton } from './v2-share-button.js';
import { SELF_SLOT, fillSelfSlot, resolveParticles } from '../../locale/ko/particles.js';
import { elementWheel, givingArrows, needCells, nineCells, starCells, stepStair, valueBars } from '../ui/charts.js';
import { animateCharts } from '../ui/chartMotion.js';
import { readAction, setScene } from '../actionStore.js';
import { SOUND_HZ, effect, playSound, unlockSound } from '../sound.js';
import { FRIEND_KINDS, GUESS, diceFaces, friendKey, friendPackReady, friendRules, friendScore, friendSet, restoreFriend, starTurn, throwDice } from '../friendTalk.js';
import { identities } from '../pairGroupResult.js';
import { axisDirection } from '../signal.js';
import { relationAxisKeys } from '../../engine/relationAxes.js';
import { ensureV2Styles } from './v2-skeleton-bits.js';
import { Mascot } from '../ui/mascot.js';
import { copyToClipboard } from '../ui/ActionMentCard.js';
import { ART_ROCK } from '../ui/talkQuestions.js';

// Frame and look follow the approved mock (2026-12-21_mock-friend.html); all colors use existing tokens.
const STYLES = `${ART_ROCK}
.v2-friend-talk { --ft-pick:color-mix(in srgb, var(--color-primary) 8%, var(--color-surface)); display:flex; flex-direction:column; min-width:0; margin:calc(-1 * var(--space-xl, 0px)); background:var(--color-bg); color:var(--color-text); font-size:16px; overflow-wrap:anywhere; word-break:keep-all; }
:lang(ja) .v2-friend-talk, :lang(zh) .v2-friend-talk { word-break:normal; }
.v2-friend-talk *, .v2-friend-talk *::before { box-sizing:border-box; }
.v2-friend-talk[hidden], .v2-friend-talk [hidden] { display:none !important; }
.v2-friend-talk p { margin:0; line-height:1.6; }
.v2-friend-talk button, .v2-friend-talk a, .v2-friend-talk input { min-height:44px; min-width:44px; font:inherit; }
.v2-friend-talk button { white-space:normal; cursor:pointer; color:var(--color-text); }
.v2-friend-talk :focus-visible { outline:2px solid var(--color-primary); outline-offset:2px; }
.v2-friend-talk__bar { position:sticky; top:0; z-index:5; display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:12px 14px 10px; border-bottom:1px solid var(--color-border); background:var(--color-bg); }
/* The mock's 8px gap. base.css forces 10px !important on any row that starts with a back button. */
section.v2-friend-talk > div.v2-friend-talk__bar { gap:8px !important; }
.v2-friend-talk__bar .v2-friend-talk__title { flex:1 1 auto; margin:0; font-size:16px; font-weight:700; }
.v2-friend-talk__dots { display:flex; gap:5px; }
.v2-friend-talk__dots i { width:7px; height:7px; border-radius:50%; background:var(--color-border); }
.v2-friend-talk__dots i[data-on="true"] { background:var(--color-primary); }
.v2-friend-talk .btn.v2-friend-talk__now { width:auto; min-height:44px; padding:0 12px; border:1px solid var(--color-border); border-radius:999px; background:var(--color-surface); color:var(--color-text-muted); font-size:14px; font-weight:400; }
.v2-friend-talk__chat { display:flex; flex-direction:column; gap:12px; min-width:0; padding:16px 14px 48px; }
.v2-friend-talk__history, .v2-friend-talk__active { display:flex; flex-direction:column; gap:12px; min-width:0; }
.v2-friend-talk__history:empty { display:none; }
.v2-friend-talk__bubble { display:flex; align-items:flex-start; gap:8px; max-width:94%; scroll-margin-top:80px; }
.v2-friend-talk__bubble svg { flex-shrink:0; }
.v2-friend-talk__bubble p, .v2-friend-talk__bubble h3 { min-width:0; margin:0; border:1px solid var(--color-border); border-radius:4px 18px 18px 18px; padding:10px 14px; background:var(--color-surface); font-size:16px; font-weight:400; line-height:1.6; }
.v2-friend-talk .v2-friend-talk__answer { align-self:flex-end; max-width:min(100%,max(80%,16em)); padding:9px 14px; border-radius:18px 18px 4px 18px; background:var(--color-primary); color:var(--color-on-primary); }
.v2-friend-talk__active { scroll-margin:80px 0 96px; }
.v2-friend-talk .btn { width:100%; min-height:48px; margin:0; padding:10px 16px; border-radius:28px; font-size:16px; line-height:1.4; }
.v2-friend-talk .btn--primary { color:var(--color-on-primary); font-weight:700; }
.v2-friend-talk .btn--line { display:flex; align-items:center; justify-content:center; border:1px solid var(--color-border); background:var(--color-surface); color:var(--color-text); font-weight:500; text-align:center; }
.v2-friend-talk .btn--text { min-height:44px; border:0; background:transparent; color:var(--color-text-muted); font-weight:500; }
.v2-friend-talk .btn:disabled { opacity:.45; cursor:default; }
.v2-friend-talk__choices { display:flex; flex-direction:column; gap:8px; min-width:0; }
.v2-friend-talk .v2-friend-talk__choice { display:flex; flex-direction:column; justify-content:center; width:100%; min-height:52px; padding:8px 16px; text-align:left; line-height:1.4; border:1px solid var(--color-border); border-radius:18px; background:var(--color-surface); }
.v2-friend-talk .v2-friend-talk__choice[data-friend-action="often"] { background:var(--situation-bored); }
.v2-friend-talk .v2-friend-talk__choice[data-friend-action="longtime"] { background:var(--situation-bond); }
.v2-friend-talk .v2-friend-talk__choice[data-friend-action="new"] { background:var(--situation-party); }
.v2-friend-talk__size { display:flex; flex-direction:column; gap:6px; padding:16px; border:1px solid var(--color-border); border-radius:20px; background:var(--color-surface); }
.v2-friend-talk__size output { text-align:center; font-weight:700; }
.v2-friend-talk__slider { width:100%; min-width:0; margin:0; accent-color:var(--color-primary); }
.v2-friend-talk__ends { display:flex; justify-content:space-between; gap:8px; color:var(--color-text-muted); font-size:12px; }
.v2-friend-talk__note { font-size:13px; line-height:1.6; color:var(--color-text-muted); }
.v2-friend-talk p.v2-friend-talk__note--mid { text-align:center; }
.v2-friend-talk__dice { display:flex; flex-wrap:wrap; justify-content:center; gap:12px; padding:8px 0; }
.v2-friend-talk .v2-friend-talk__die { display:flex; flex-direction:column; align-items:center; gap:8px; flex:0 1 140px; padding:10px 6px; border:2px solid transparent; border-radius:22px; background:transparent; text-align:center; }
.v2-friend-talk .v2-friend-talk__die p { font-size:14px; font-weight:500; line-height:1.4; }
.v2-friend-talk .v2-friend-talk__die[aria-pressed="true"] { border-color:var(--color-primary); background:var(--ft-pick); }
.v2-friend-talk .v2-friend-talk__idle { flex:none; padding:0; border:0; }
.v2-friend-talk__pip { display:grid; flex:none; grid-template-columns:repeat(3,1fr); grid-template-rows:repeat(3,1fr); width:72px; height:72px; padding:12px; border-radius:18px; background:linear-gradient(150deg, var(--token-mid-bg), color-mix(in srgb, var(--mascot-sun-body) 30%, var(--situation-party))); box-shadow:0 5px 0 color-mix(in srgb, var(--mascot-sun-body) 70%, var(--color-border-strong)), 0 12px 16px color-mix(in srgb, var(--color-text) 10%, transparent); }
.v2-friend-talk__pip i { place-self:center; width:10px; height:10px; border-radius:50%; background:var(--mascot-heart-ink); }
.v2-friend-talk__card { display:flex; flex-direction:column; gap:12px; min-width:0; padding:16px 10px;border:1px solid var(--color-border); border-radius:24px; background:var(--color-surface); box-shadow:0 6px 18px color-mix(in srgb, var(--color-text) 6%, transparent); }
.v2-friend-talk__block { display:flex; flex-direction:column; gap:8px; min-width:0; padding:14px 11px; border:1px solid var(--color-border); border-radius:20px; background:var(--color-surface); }
.v2-friend-talk__block h3 { margin:0; font-size:15px; font-weight:700; line-height:1.5; }
.v2-friend-talk__block p { font-size:15px; }
.v2-friend-talk__block p.v2-friend-talk__note { font-size:14px; }
.v2-friend-talk__block[data-friend-block="score"] .v2-friend-talk__note { padding:10px 12px; border-radius:14px; background:var(--color-bg); }
.v2-friend-talk__block[data-friend-block="aToB"], .v2-friend-talk__block[data-friend-block="bToA"] { background:var(--situation-bored); }
.v2-friend-talk__block[data-friend-block="today"] { background:var(--situation-bond); }
.v2-friend-talk__block[data-friend-block="kept"], .v2-friend-talk__block[data-friend-block="nudge"] { border-color:color-mix(in srgb, var(--token-mid-fg) 35%, var(--color-border)); background:var(--token-mid-bg); }
.v2-friend-talk__grade { display:flex; flex-wrap:wrap; align-items:center; gap:14px; }
.v2-friend-talk__block .v2-friend-talk__verdict { flex:1 1 max(130px,6em); min-width:0; font-size:18px; font-weight:500; line-height:1.45; text-wrap:balance; }
.v2-friend-talk__ring { display:grid; place-items:center; flex:none; width:max(76px,4.75em); aspect-ratio:1; border-radius:50%; }
.v2-friend-talk__ring strong { display:grid; place-items:center; width:calc(100% - 16px); aspect-ratio:1; border-radius:50%; background:var(--color-surface); font-size:22px; }
.v2-friend-talk__job { display:flex; align-items:center; gap:12px; }
.v2-friend-talk__block .v2-friend-talk__tag { display:inline-block; padding:2px 10px; border:1px solid var(--v2-accent-line-active); border-radius:999px; background:var(--color-surface); color:var(--v2-accent-ink); font-size:13px; font-weight:700; }
.v2-friend-talk__block .v2-friend-talk__job p { min-width:0; font-size:17px; font-weight:700; line-height:1.45; }
.v2-friend-talk .v2-friend-talk__choice[data-friend-action^="msg-"] { padding:8px 14px; font-size:15px; line-height:1.6; }
.v2-friend-talk__choice .v2-friend-talk__note { line-height:1.4; }
.v2-friend-talk .v2-friend-talk__choice[aria-pressed="true"] { border:2px solid var(--color-primary); background:var(--ft-pick); font-weight:700; }
.v2-friend-talk__axes { display:flex; flex-direction:column; gap:8px; }
.v2-friend-talk__axis { display:grid; grid-template-columns:76px minmax(20px,1fr) minmax(0,max-content); gap:8px; align-items:center; font-size:14px; }
.v2-friend-talk__track { height:10px; border-radius:9px; background:var(--color-border); overflow:hidden; }
.v2-friend-talk__track i { display:block; height:100%; border-radius:9px; background:var(--token-mid-fg); }
.v2-friend-talk__axis .v2-friend-talk__fit { font-size:13px; color:var(--color-text-muted); }
.v2-friend-talk__pair { display:flex; align-items:center; justify-content:center; gap:22px; padding:14px 0 10px; }
.v2-friend-talk__pair .v2-friend-talk__pip[data-die="kept"] { width:104px; height:104px; padding:18px; border-radius:26px; }
.v2-friend-talk__pip[data-die="kept"] i { width:14px; height:14px; }
.v2-friend-talk__pip[data-die="other"] { opacity:.6; }
.v2-friend-talk__result .v2-friend-talk__pip { background:linear-gradient(150deg, var(--v2-die-face), var(--v2-die-shade)); box-shadow:0 5px 0 var(--v2-die-edge); }
.v2-friend-talk__block[data-friend-block="messages"] .v2-friend-talk__choices { margin-top:14px; }
.v2-friend-talk .v2-relationship-result__person .v2-relationship-result__zodiac { box-shadow:none; }
.v2-friend-talk .v2-relationship-result__person > .t-label { font-size:14px; font-weight:400; }
.v2-friend-talk__result .v2-friend-talk__pip, .v2-friend-talk .v2-relationship-result__zodiac { animation:art-rock 4s ease-in-out infinite; }
/* The mock leaves the middle column between the two zodiacs empty and adds no space above them. */
.v2-friend-talk .v2-relationship-result__people { margin-top:0; }
.v2-friend-talk .v2-relationship-result__people { gap:0; }
.v2-friend-talk .v2-relationship-result__link { visibility:hidden; }
.v2-friend-talk__wheels { display:grid; grid-template-columns:1fr 1fr; gap:4px; text-align:center; }
.v2-friend-talk__wheels svg { display:block; width:100%; height:auto; }
.v2-friend-talk__wheels b { font-size:14px; }
.v2-friend-talk__need + .v2-friend-talk__need { margin-top:8px; }
.v2-friend-talk__need b { display:block; font-size:15px; font-weight:600; line-height:1.6; }
.v2-friend-talk__need span { display:block; font-size:13px; line-height:1.6; color:var(--color-text-muted); margin-bottom:6px; }
.v2-friend-talk__scene { display:flex; align-items:center; justify-content:center; gap:14px; padding:8px 4px 12px; }
.v2-friend-talk__clouds { display:flex; flex:none; }
.v2-friend-talk__scene svg { overflow:visible; }
.v2-friend-talk__scene h3 { flex:1; min-width:0; margin:0; font-size:20px; font-weight:700; line-height:1.45; }
.v2-friend-talk__why { display:flex; flex-direction:column; gap:8px; padding:10px 12px; border-radius:14px; background:var(--color-bg); color:var(--color-text-muted); }
.v2-friend-talk__why p { font-size:14px; }
.v2-friend-talk__why b { color:var(--color-text); }
.v2-friend-talk summary { display:flex; align-items:center; min-height:44px; color:var(--color-primary); font-weight:700; cursor:pointer; }
.v2-friend-talk details.v2-friend-talk__block > summary { font-size:15px; }
.v2-friend-talk__body { display:flex; flex-direction:column; gap:12px; min-width:0; }
.v2-friend-talk p.v2-friend-talk__again { font-size:14px; }
.v2-friend-talk .t-h2[tabindex="-1"]:focus-visible { outline:none; }
@media (max-width: 340px) {
  .v2-friend-talk__bar { padding-left:10px; padding-right:10px; }
}
@media (max-width: 279px) {
  .v2-friend-talk__bar { gap:6px; padding:10px 12px; }
  .v2-friend-talk__chat { padding:12px 12px 40px; }
}
`;
const UI_KEYS = {
  yes: 'v2friendtalk.yes', no: 'v2friendtalk.no', unsure: 'v2friendtalk.unsure',
  aToB: 'v2friendtalk.aToB', bToA: 'v2friendtalk.bToA',
};
/** Progress dots per step, as in the mock: keeping a die is still the dice step. */
const DOTS = { kind: 1, talk: 2, guess: 3, dice: 4, keep: 4, result: 6 };
const text = (value, cls = 't-body', tag = 'p') => {
  const el = document.createElement(tag); el.className = cls; el.textContent = value; return el;
};
function button(value, action, id, cls = 'btn btn--line') {
  const el = text(value, cls, 'button'); el.type = 'button';
  if (id) el.setAttribute('data-friend-action', id);
  el.addEventListener('click', () => { if (!el.disabled) action(); });
  return el;
}

const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];
/** The shared wheel at the mock's crop and word size, light words on the darker segments. */
const largeWheel = svg => svg.replace('viewBox="0 0 200 200"', 'viewBox="17 17 166 166"').split('<path ').map(part => {
  const sized = part.replace(/font-size="11"/g, 'font-size="16" dy="-2"').replace(/font-size="12"/g, 'font-size="16" dy="2"');
  return Number(/fill-opacity="([\d.]+)"/.exec(part)?.[1]) >= 0.61 ? sized.replace(/fill="var\(--color-text\)"/g, 'fill="var(--color-surface)"') : sized;
}).join('<path ');

/** The engine judges each axis as a kind, not a number: the bar length only shows up, flat or down. */
const FIT_WIDTH = { up: 85, flat: 60, down: 40 };
const AXIS_LABELS = { zodiac: 'v2friendtalk.axisZodiac', element: 'v2friendtalk.axisElement', saju: 'v2friendtalk.axisSaju', star: 'v2friendtalk.axisStar' };
function fitBars(paired) {
  const [a, b] = [paired.a, paired.b].map(trace => trace?.input);
  // A birth date that is not settled (unknown leap month) gives no axes to show.
  if (!a?.birthDate || !b?.birthDate) return null;
  const [me, them] = [a, b].map(input => ({ birth: input.birthDate, birthHour: input.birthTime ?? undefined }));
  const chart = text('', 'v2-friend-talk__axes', 'div'); chart.setAttribute('data-motion-chart', '');
  let step = 0;
  for (const { axis, key } of relationAxisKeys(me, them)) {
    if (!AXIS_LABELS[axis]) continue;
    const direction = axisDirection(axis, key);
    const fit = direction === 'down' ? 'v2friendtalk.fitAdjust' : direction === 'flat' ? 'v2friendtalk.fitMid'
      : key === 'aFeedsB' || key === 'bFeedsA' ? 'v2friendtalk.fitFill' : 'v2friendtalk.fitGood';
    const row = text('', 'v2-friend-talk__axis', 'div'); row.setAttribute('data-axis', axis);
    const track = text('', 'v2-friend-talk__track', 'span'); track.setAttribute('aria-hidden', 'true');
    const fill = document.createElement('i'); fill.style.width = `${FIT_WIDTH[direction]}%`;
    fill.setAttribute('data-motion', 'grow-right'); fill.setAttribute('data-step', String(step++)); track.appendChild(fill);
    row.append(text(t(AXIS_LABELS[axis]), '', 'span'), track, text(t(fit), 'v2-friend-talk__fit', 'span'));
    chart.appendChild(row);
  }
  return chart;
}

/** Only local scene fields are written. Pack is loaded by the gated caller. */
export function mountFriendTalk({ body, steps, paired, labels, pairId, when, self, onLegacy, resultExtras, pack }) {
  if (!friendPackReady(pack)) {
    body.appendChild(text(t('v2friendtalk.unavailable'), 't-body'));
    onLegacy(); return null;
  }
  ensureV2Styles();
  const stored = readAction('couple', when, pairId, self).talk;
  let state = restoreFriend(stored);
  // A new conversation takes today's set. A saved one without a set keeps the wording it showed.
  if (!stored) state.set = friendSet(when);
  // Stored dice are presentation data, never an authority over the daily seeded pair.
  if (state.dice) state.dice = throwDice(pairId, when);
  // The chat has its own one-row bar, so the screen's head row steps aside until the chat is left.
  const head = Array.from(body.parentNode?.parentNode?.children || []).find(node => String(node.className).split(' ').includes('v2-steps__head'));
  const hostBack = head?.querySelector?.('.v2-steps__back');
  const showHead = shown => { if (hostBack) { head.hidden = !shown; head.style.display = shown ? '' : 'none'; } };
  const root = text('', 'v2-friend-talk', 'section');
  const style = document.createElement('style'); style.textContent = STYLES; root.appendChild(style);
  const bar = text('', 'v2-friend-talk__bar', 'div');
  if (hostBack) {
    showHead(false);
    // Browser Back removes the chat without its own button: the head row returns.
    const onPop = () => setTimeout(() => {
      if (root.isConnected) return;
      window.removeEventListener('popstate', onPop);
      showHead(true);
    });
    globalThis.window?.addEventListener?.('popstate', onPop);
    const back = button(hostBack.textContent, () => {
      const hadFocus = document.activeElement === back;
      showHead(true); hostBack.click();
      // This button leaves with the chat: keyboard focus goes to the head row's back button.
      if (hadFocus) hostBack.focus?.({ preventScroll: true });
    }, 'back', 'v2-steps__back tap-hit');
    back.setAttribute('aria-label', t('common.back')); bar.appendChild(back);
    if (hostBack.getAttribute?.('data-act') === 'back') back.setAttribute('data-act', 'back');
  }
  bar.appendChild(text(pack.title, 'v2-friend-talk__title', 'h2'));
  const dots = text('', 'v2-friend-talk__dots', 'span'); dots.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 6; i++) dots.appendChild(document.createElement('i'));
  bar.appendChild(dots);
  const now = button(t('v2friendtalk.seeNow'), () => finish(undefined, 'now'), 'seeNow', 'btn v2-friend-talk__now'); bar.appendChild(now); root.appendChild(bar);
  const chat = text('', 'v2-friend-talk__chat', 'div'); root.appendChild(chat);
  const history = text('', 'v2-friend-talk__history', 'div'); chat.appendChild(history);
  const active = text('', 'v2-friend-talk__active', 'div'); chat.appendChild(active);
  body.appendChild(root);
  const copy = (key, values = {}) => {
    if (typeof pack?.[key] !== 'string') throw new Error(`friendTalk: missing sentence ${key}`);
    return pack[key].replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(values, name) ? String(values[name]) : match);
  };
  // Result advice and messages change wording by day.
  const dayCopy = (key, values) => copy(friendKey(key, when), values);
  const save = (rolled = false) => {
    const record = readAction('couple', when, pairId, self);
    setScene('couple', when, { talk: { ...state }, ...(rolled ? { tool: { ...record.tool, rolled: true } } : {}) }, pairId, self);
  };
  // `motion` names what the tap made new (CSS in v2-couple.css). Skip, see-now and resume pass none.
  function advance(step, patch = {}, motion) { state = { ...state, ...patch, step }; save(); paint(true, motion); }
  function roll() { state.dice = throwDice(pairId, when); save(true); }
  // `left` = the chat was left for the result without keeping a die; the first die is used then.
  function finish(motion, left) { roll(); state.keep ??= 0; advance('result', { left }, motion); playSound('result'); }
  // Nameless friend: the label is the placeholder, so no sentence may address it.
  const named = () => labels.them !== t('v2steps.namePlaceholder');
  const job = face => copy(diceFaces(state.kind, paired, state.set && { pairId, when })[face]);
  // Questions, option labels and replies of the second set live under `b.` in the pack.
  const say = key => copy(state.set === 'b' ? `b.${key}` : key);
  const guessLabel = guess => state.set === 'b' ? copy(`b.answer.${guess}`) : t(UI_KEYS[guess]);
  // A die that waits for a touch. The wrapper rocks, so the die's own throw stays as it is.
  // -1s and -3s are the two level points of the rock: no still wait, no jump, and the two swing opposite ways.
  function waiting(die, i, thrown) {
    const box = text('', thrown ? 'tool-rock tool-rock-thrown' : 'tool-rock', 'span'); box.setAttribute('style', `--tool-delay:-${1 + i * 2}s`);
    box.appendChild(die); return box;
  }
  function pips(face) {
    const el = text('', 'v2-friend-talk__pip', 'span'); el.setAttribute('aria-hidden', 'true');
    for (const position of [[5], [1,9], [1,5,9], [1,3,7,9], [1,3,5,7,9], [1,3,4,6,7,9]][face]) {
      const pip = document.createElement('i'); pip.style.gridArea = `${Math.ceil(position / 3)} / ${(position - 1) % 3 + 1}`; el.appendChild(pip);
    }
    return el;
  }
  const bubble = (value, parent = history, question = false) => {
    const node = text('', 'v2-friend-talk__bubble', 'div');
    node.appendChild(Mascot({ kind: 'cloud', size: 40, label: t('v2talk.yeona') }));
    node.appendChild(text(value, question ? 't-h2' : 't-body', question ? 'h3' : 'p')); parent.appendChild(node);
  };
  const answer = value => history.appendChild(text(value, 'v2-friend-talk__answer'));
  function block(key, title) {
    const el = text('', 'v2-friend-talk__block', 'section'); el.setAttribute('data-friend-block', key);
    if (title) el.appendChild(text(title, 't-h2', 'h3'));
    return el;
  }
  // The conversation so far: every question, the answer (or the skip) and Yeona's reply.
  function replay(model) {
    if (state.left === 'now') return;
    const order = ['kind', 'talk', 'guess', 'dice', 'keep', 'result'];
    const passed = step => order.indexOf(state.step) > order.indexOf(step);
    const skipped = () => answer(t('v2friendtalk.skip'));
    bubble(named() ? copy('opening', { name: labels.them }) : copy('openingPlain'));
    if (passed('kind')) {
      bubble(say('question.kind'));
      if (state.kind) { answer(say(`kind.${state.kind}.label`)); bubble(say(`kind.${state.kind}.echo`)); } else skipped();
    }
    if (passed('talk')) {
      bubble(say('question.talk'));
      if (state.talk !== null) { answer(say(`talk.${state.talk}.label`)); bubble(say(`talk.${state.talk}.reply`)); } else skipped();
    }
    if (passed('guess')) {
      bubble(`${copy(model.guess)} ${say('question.guess')}`);
      if (state.guess) { answer(guessLabel(state.guess)); bubble(say(model.guessReply)); } else skipped();
    }
    if (passed('dice')) {
      bubble(say('question.dice'));
      // The dice steps have no skip any more; records saved earlier today may still hold one.
      if (state.left === 'dice') skipped();
      else {
        answer(t('v2friendtalk.throw'));
        if (passed('keep')) {
          bubble(say('question.keep'));
          if (state.left === 'keep') skipped(); else answer(copy('keptMine', { job: job(state.dice[state.keep]).replace(/\.$/, '') }));
        }
      }
    }
  }
  /* ── Result charts. A block is drawn only when every word it needs is in the pack. ── */
  // A nameless friend's label is a placeholder, so a sentence that names a person is not drawn for them.
  // Some languages have no subject particle: join.subject may be ''.
  const words = (...keys) => keys.every(key => typeof pack[key] === 'string' && (key === 'join.subject' || pack[key].trim())
    && (named() || !/\{(them|name|from|to|giver)\}/.test(pack[key])));
  // The particle follows the word (locale/ko/particles.js); my own label takes its pronoun form.
  const subject = (name, mine) => resolveParticles(mine
    ? fillSelfSlot(SELF_SLOT + pack['join.subject'], name) : name + pack['join.subject']);
  const joined = names => [...names.slice(0, -1).map(name => resolveParticles(name + pack['join.and'])), names.at(-1)].join(' ');
  const signed = value => `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value)}`;
  const elementName = el => pack[`element.${el}`];
  function svgBox(svg, cls = 'v2-friend-talk__chart') {
    const el = text('', cls, 'div'); el.innerHTML = svg; return el;
  }
  // The approved mock draws an elements day. The other four days show charts and titles only.
  const explained = (key, values) => resultBasis(when, 'friend') === 'elements' && words(key) ? copy(key, values) : '';
  // "Half or more": both hold half or more of the energy the other needs.
  const halfOrMore = () => [paired.relation?.natal?.aToB, paired.relation?.natal?.bToA]
    .every(support => support && support.count * 2 >= support.total);
  function chartBlock(key, title, parts, line) {
    if (!parts.length) return null;
    const el = block(key, title); el.append(...parts);
    if (line) el.appendChild(text(line));
    return el;
  }
  // The mock's sides: the friend on the left. `directional.aToB` is what the friend gives me.
  function arrowChart() {
    const { aToB, bToA } = paired.relation?.directional || {};
    if (!(aToB || bToA) || !words('arrows.title', 'arrows.label', 'join.subject', 'step.hard', 'step.caution', 'step.neutral', 'step.smooth', 'step.good')) return null;
    const side = (name, to, favor, mine) => ({ name, value: favor ? favor.value : null,
      label: favor ? copy('arrows.label', { from: subject(name, mine), to, value: signed(favor.value), band: copy(`step.${favor.band}`) }) : '' });
    const left = side(labels.them, labels.me, aToB, false), right = side(labels.me, labels.them, bToA, true);
    const svg = givingArrows({ left, right, ariaLabel: [left.label, right.label].filter(Boolean).join(', ') });
    return chartBlock('arrows', copy('arrows.title'), [svgBox(svg)], explained('arrows.line'));
  }
  const people = () => [[paired.a, labels.me], [paired.b, labels.them]];
  function wheelsChart() {
    if (!words('wheels.title', 'wheels.line')) return null;
    const sides = people().map(([trace, name]) => ({ name, counts: trace?.natal?.elements?.counts }));
    const grid = text('', 'v2-friend-talk__wheels', 'div');
    for (const { name, counts } of sides) {
      if (!counts) continue;
      const svg = elementWheel({ counts, labels: Object.fromEntries(ELEMENTS.map(el => [el, elementName(el)])),
        ariaLabel: `${name}: ${ELEMENTS.map(el => `${elementName(el)} ${counts[el] || 0}`).join(', ')}` });
      const cell = text('', '', 'div'); cell.append(svgBox(largeWheel(svg)), text(name, '', 'b')); grid.appendChild(cell);
    }
    const most = counts => subject(joined(ELEMENTS.filter(el => counts[el] === Math.max(...ELEMENTS.map(key => counts[key]))).map(elementName)));
    const [me, them] = sides;
    // The sentence compares two people, so one missing person leaves only the wheel.
    const line = me.counts && them.counts && words('join.subject', 'join.and')
      ? copy('wheels.line', { mine: most(me.counts), them: them.name, theirs: most(them.counts) }) : '';
    return chartBlock('chart-elements', copy('wheels.title'), grid.children.length ? [grid] : [], line);
  }
  function needChart() {
    if (!words('need.title', 'need.label', 'need.count', 'join.subject', 'join.and')) return null;
    const { aToB, bToA } = paired.relation?.natal || {};
    const rows = [[aToB, labels.me, labels.them, false], [bToA, labels.them, labels.me, true]].flatMap(([support, needer, giver, mine]) => {
      if (!support) return [];
      const { el, yong, hee, heeCount } = support.detail;
      const filled = [[el, yong], [hee, heeCount]].sort((x, y) => ELEMENTS.indexOf(x[0]) - ELEMENTS.indexOf(y[0]))
        .flatMap(([element, n]) => Array.from({ length: n }, () => ({ element, label: elementName(element) })));
      const count = copy('need.count', { giver: subject(giver, mine), count: support.count });
      const row = text('', 'v2-friend-talk__need', 'div');
      // The mock words the cells for six of them only.
      const spoken = support.total === 6 && words('need.aria.6') ? copy('need.aria.6', { count: support.count }) : count;
      row.append(text(copy('need.label', { name: needer, elements: joined([elementName(el), elementName(hee)]) }), '', 'b'), text(count, '', 'span'),
        svgBox(needCells({ filled, total: support.total, ariaLabel: spoken })));
      return [row];
    });
    return chartBlock('need', copy('need.title'), rows, halfOrMore() ? explained('need.both') : '');
  }
  function stairChart() {
    const step = paired.relation?.flowStep;
    if (!step) return null;
    const from = FLOW_BAND_ORDER.indexOf(step.from), to = FLOW_BAND_ORDER.indexOf(step.to);
    // Drawn moves: the same step, and one step up. Any other move draws no stair.
    const up = to - from === 1;
    if (!up && to !== from) return null;
    const move = up ? 'up' : 'stays', titleKey = up ? 'stair.title.up' : 'stair.title';
    const stepKeys = FLOW_BAND_ORDER.map(band => `step.${band}`);
    if (!words(titleKey, `stair.${move}`, ...stepKeys, ...(up ? ['stair.date'] : []))) return null;
    const values = { me: labels.me, them: labels.them, step: copy(`step.${step.to}`),
      from: copy(`step.${step.from}`), to: copy(`step.${step.to}`),
      date: up ? copy('stair.date', { month: Number(when.slice(5, 7)), day: Number(when.slice(8, 10)) }) : '' };
    const title = copy(titleKey, values);
    const svg = stepStair({ stepLabels: stepKeys.map(key => copy(key)), from, to, moveLabel: copy(`stair.${move}`), ariaLabel: title });
    return chartBlock('stair', title, [svgBox(svg)], resolveParticles(explained(`stair.line.${up ? 'up' : 'same'}`, values)));
  }
  function basisChart(basis) {
    if (basis === 'elements') return wheelsChart();
    if (basis === 'saju') {
      if (!words('bars.title', 'bars.caution', 'bars.good')) return null;
      const current = paired.relation?.current || {};
      const rows = [[current.a, labels.me], [current.b, labels.them]].flatMap(([luck, label]) =>
        luck ? [{ label, value: luck.value, max: 4, valueText: signed(luck.value) }] : []);
      const svg = valueBars({ rows, cautionLabel: copy('bars.caution'), goodLabel: copy('bars.good'),
        ariaLabel: rows.map(row => `${row.label} ${row.valueText}`).join(', ') });
      return chartBlock('chart-saju', copy('bars.title'), svg ? [svgBox(svg)] : []);
    }
    if (basis === 'numbers') {
      if (!words('numbers.title')) return null;
      const marks = people().map(([trace, label]) => ({ label, value: personalDayNumber(trace?.input?.birthDate, when) }));
      const svg = nineCells({ people: marks, ariaLabel: marks.filter(m => m.value).map(m => `${m.label} ${m.value}`).join(', ') });
      return chartBlock('chart-numbers', copy('numbers.title'), svg ? [svgBox(svg)] : []);
    }
    // Title from the approved P5 page, part 4.
    if (!starTurn(when)) return chartBlock('chart-zodiac', words('zodiac.title') ? copy('zodiac.title') : '', [zodiacPair()]);
    const elements = ['fire', 'earth', 'air', 'water'];
    if (!words('star.title', ...elements.map(el => `star.${el}`))) return null;
    const marks = people().flatMap(([trace, name]) => {
      if (!trace?.input?.birthDate) return [];
      const sign = starSign(trace.input.birthDate);
      return [{ element: signElement(sign), lines: [name, t(`sign.${sign}`)] }];
    });
    const svg = starCells({ names: Object.fromEntries(elements.map(el => [el, copy(`star.${el}`)])), marks,
      ariaLabel: marks.map(mark => mark.lines.join(' ')).join(', ') });
    return chartBlock('chart-star', copy('star.title'), svg ? [svgBox(svg)] : []);
  }
  const zodiacPair = () => identities(people().map(([trace, nickname]) => ({ nickname, zodiac: trace?.calendar?.pillars?.year?.branch })), { art: true });
  function result(model) {
    const score = friendScore(paired), result = text('', 'v2-friend-talk__result v2-friend-talk__card v2-relationship-result', 'div');
    // Both dice on top, the kept one first and larger; two clouds under them. They smile at half or more
    // on every day; no mock fixes the other two faces, so below half they keep the usual face.
    const keptDie = state.keep ?? 0, pair = text('', 'v2-friend-talk__pair', 'div'); pair.setAttribute('data-friend-block', 'dice');
    for (const [die, index] of [['kept', keptDie], ['other', 1 - keptDie]]) {
      const el = pips(state.dice[index]); el.setAttribute('data-die', die); pair.appendChild(el);
    }
    const scene = text('', 'v2-friend-talk__scene', 'div'); scene.setAttribute('data-friend-block', 'scene');
    const clouds = text('', 'v2-friend-talk__clouds', 'div');
    const cloudFace = halfOrMore() ? 'good' : undefined;
    clouds.append(...[0, 1].map(() => Mascot({ kind: 'cloud', size: 58, face: cloudFace }))); scene.appendChild(clouds);
    // The mock's answer belongs to the elements day and to a pair who each hold half or more of what the other needs.
    const basis = resultBasis(when, 'friend');
    const big = basis === 'elements' && words('result.big') && halfOrMore() ? copy('result.big') : null;
    if (big) scene.appendChild(text(big, '', 'h3'));
    result.append(pair, scene);
    if (state.kind === null || state.talk === null || state.guess === null) {
      const nudge = block('nudge');
      nudge.appendChild(text(copy('nudge')));
      nudge.appendChild(button(t('v2friendtalk.talkNow'), () => advance('kind', { left: undefined }, 'ask'), 'talkNow'));
      result.appendChild(nudge);
    }
    const head = block('score'); head.className += ' v2-friend-talk__score';
    const grade = text('', 'v2-friend-talk__grade', 'div');
    if (score.value !== null) {
      const ring = text('', 'v2-friend-talk__ring', 'div');
      ring.style.background = 'conic-gradient(var(--color-primary) calc(var(--talk-score) * 1%), var(--color-border) 0)';
      ring.style.setProperty?.('--talk-score', String(score.value));
      ring.setAttribute('data-motion-chart', ''); ring.setAttribute('data-motion', 'ring');
      ring.setAttribute('role', 'img'); ring.setAttribute('aria-label', t('v2friendtalk.score', { score: score.value }));
      ring.appendChild(text(String(score.value), '', 'strong')); grade.appendChild(ring);
    }
    grade.appendChild(text(dayCopy(model.meaning), 't-h2 v2-friend-talk__verdict', 'h3'));
    head.appendChild(grade);
    head.appendChild(text(copy(score.value === null ? 'scoreUnknown' : 'scoreNote', { score: score.value }), 'v2-friend-talk__note'));
    result.appendChild(head);
    // Charts (mock 2026-12-23-2200_result-friend; other days: result-replan-1223.md table 3-0).
    const arrows = arrowChart();
    const day = basis === 'monthYear' ? arrows : basisChart(basis);
    const charts = [day, needChart(), stairChart()].filter(Boolean);
    result.append(...charts);
    // The rest of the reading, folded under one title.
    const rest = text('', 'v2-friend-talk__body', 'div');
    if (arrows && basis !== 'monthYear') rest.appendChild(arrows);
    for (const direction of model.order) {
      const row = steps.find(row => row.step === (direction === 'aToB' ? 'tension' : 'flow'));
      if (!row) continue;
      const el = block(direction, named() ? copy(`head.${direction}`, { name: labels.them }) : t(UI_KEYS[direction]));
      el.appendChild(text(row.body));
      if (direction === 'aToB' && state.guess === 'no') el.appendChild(text(copy('disagree')));
      rest.appendChild(el);
    }
    if (state.talk !== null) {
      const talk = block('talk', t('v2friendtalk.talkTitle')); talk.appendChild(text(dayCopy(model.talkLine))); rest.appendChild(talk);
    }
    const match = block('match', t('v2friendtalk.match'));
    const bars = fitBars(paired), about = steps.find(row => row.step === 'attract')?.body;
    if (bars) match.appendChild(bars);
    if (bars && about) match.appendChild(text(about));
    match.appendChild(zodiacPair());
    rest.appendChild(match);
    if (model.today) {
      const today = block('today', copy('head.today')); today.appendChild(text(dayCopy(model.today))); rest.appendChild(today);
    }
    const kept = block('kept', t('v2friendtalk.kept'));
    const face = state.dice[state.keep ?? 0], line = text('', 'v2-friend-talk__job', 'div');
    line.append(pips(face), text(job(face)));
    if (words('todo.tag')) {
      const tag = text('', '', 'p'); tag.appendChild(text(copy('todo.tag'), 'v2-friend-talk__tag', 'span')); kept.appendChild(tag);
    }
    kept.appendChild(line);
    kept.appendChild(text(copy(model.faceWhy), 'v2-friend-talk__note'));
    // The first reason names the day's basis, so it has one sentence per basis.
    // Without a score or without any graph (folded arrows count) there is nothing to leave unchanged.
    // A day whose chart was not drawn (the wheels need the friend's name) does not say it comes first.
    const graph = charts.length > 0 || arrows !== null;
    const why = [['v2talk.why', basis === 'elements' && !day ? '' : `why.first.${basis}`], ['v2talk.unchanged', score.value === null || !graph ? '' : 'why.same']].filter(([, key]) => pack[key]);
    if (why.length) {
      const reasons = text('', 'v2-friend-talk__why', 'div'); reasons.setAttribute('data-friend-block', 'why');
      for (const [label, key] of why) {
        const reason = text('', '', 'p');
        reason.append(text(`${t(label)}: `, '', 'b'), text(copy(key), '', 'span'));
        reasons.appendChild(reason);
      }
      result.appendChild(reasons);
    }
    result.appendChild(kept);
    const messages = text('', 'v2-friend-talk__block', 'details'); messages.setAttribute('data-friend-block', 'messages');
    messages.appendChild(text(t('v2friendtalk.messages'), '', 'summary'));
    messages.appendChild(text(copy('messagesNote'), 'v2-friend-talk__note'));
    const status = text('', 'v2-friend-talk__note'); status.setAttribute('role', 'status');
    const options = [0, 1, 2].map(index => {
      // Nameless friend: the label is the placeholder, so the sentence must not address it.
      const message = !named()
        ? dayCopy(`msgPlain.${index}`) : dayCopy(`msg.${index}`, { name: labels.them });
      return button(message, async () => {
        // Falls back to a textarea copy where the clipboard is missing or denied.
        if (!await copyToClipboard(message)) { status.textContent = t('v2friendtalk.copyFailed'); return; }
        // Left the screen meanwhile: saving now would put the old conversation back.
        if (root.isConnected === false) return;
        state.msg = index; save(); press(); status.textContent = t('v2friendtalk.copied');
      }, `msg-${index}`, 'v2-friend-talk__choice');
    });
    const press = () => options.forEach((option, index) => option.setAttribute('aria-pressed', String(state.msg === index)));
    press();
    const choices = text('', 'v2-friend-talk__choices', 'div'); choices.append(...options);
    messages.append(choices, status); result.appendChild(messages);
    const fold = text('', 'v2-friend-talk__fold', 'details');
    fold.append(text(copy('fold.more'), '', 'summary'), rest); result.appendChild(fold);
    result.appendChild(text(copy('again'), 'v2-friend-talk__note v2-friend-talk__note--mid v2-friend-talk__again'));
    const group = text(t('v2friendtalk.toGroup'), 'btn btn--line', 'a'); group.setAttribute('href', '#/party'); result.appendChild(group);
    active.appendChild(animateCharts(result));
    for (const extra of resultExtras?.() || []) if (extra) active.appendChild(extra);
    const share = chatShareButton('couple', big || dayCopy(model.meaning), when);
    if (share) active.appendChild(share);
  }
  function paint(focus = false, motion = 'none') {
    root.setAttribute('data-friend-motion', motion);
    history.textContent = ''; active.textContent = ''; root.setAttribute('data-friend-step', state.step);
    now.hidden = state.step === 'result';
    Array.from(dots.children).forEach((dot, i) => dot.setAttribute('data-on', String(i < DOTS[state.step])));
    const model = friendRules(state, paired);
    if (state.step === 'result') {
      if (!state.dice || state.keep === null) { roll(); state.keep ??= 0; save(); }
      replay(model);
      if (state.left !== 'now') bubble(copy('resultIntro'));
      result(model);
    } else {
      replay(model);
      bubble(state.step === 'guess' ? `${copy(model.guess)} ${say('question.guess')}` : say(`question.${state.step}`), active, true);
      if (state.step === 'kind') {
        const choices = text('', 'v2-friend-talk__choices', 'div');
        for (const kind of FRIEND_KINDS) {
          const choice = button(say(`kind.${kind}.label`), () => advance('talk', { kind }, 'say'), kind, 'v2-friend-talk__choice');
          choice.appendChild(text(say(`kind.${kind}.sub`), 'v2-friend-talk__note', 'span')); choices.appendChild(choice);
        }
        active.appendChild(choices);
      } else if (state.step === 'talk') {
        const card = text('', 'v2-friend-talk__size', 'div');
        const input = document.createElement('input'); input.type = 'range'; input.min = '0'; input.max = '4'; input.step = '1';
        input.value = String(state.talk ?? 2); input.className = 'v2-friend-talk__slider'; input.setAttribute('aria-label', say('question.talk'));
        const output = text(say(`talk.${input.value}.label`), 't-body', 'output');
        input.setAttribute('aria-valuetext', output.textContent);
        input.addEventListener('input', () => { state.talk = Number(input.value); save(); output.textContent = say(`talk.${state.talk}.label`); input.setAttribute('aria-valuetext', output.textContent); });
        const ends = text('', 'v2-friend-talk__ends', 'div'); ends.setAttribute('aria-hidden', 'true');
        for (const key of ['me', 'even', 'friend']) ends.appendChild(text(copy(`end.${key}`), '', 'span'));
        card.append(output, input, ends);
        active.append(card, button(t('v2friendtalk.ok'), () => advance('guess', { talk: Number(input.value) }, 'say'), 'ok', 'btn btn--primary'));
      } else if (state.step === 'guess') {
        const choices = text('', 'v2-friend-talk__choices', 'div');
        for (const guess of GUESS) choices.appendChild(button(guessLabel(guess), () => advance('dice', { guess }, 'say'), guess, 'v2-friend-talk__choice'));
        active.appendChild(choices);
      } else if (state.step === 'dice') {
        active.appendChild(text(t('v2friendtalk.diceNote'), 'v2-friend-talk__note v2-friend-talk__note--mid'));
        const idle = text('', 'v2-friend-talk__dice', 'div');
        for (let i = 0; i < 2; i++) { const cell = text('', 'v2-friend-talk__die v2-friend-talk__idle', 'div'); cell.appendChild(waiting(pips(0), i)); idle.appendChild(cell); }
        active.appendChild(idle);
        // A new throw starts with no die selected.
        active.appendChild(button(t('v2friendtalk.throw'), () => {
          unlockSound(); roll(); advance('keep', { keep: null }, 'roll');
          // Both dice stop with the roll in v2-today.css (800 ms, the second one 90 ms later).
          setTimeout(() => { if (root.isConnected !== false) effect(SOUND_HZ.die); }, 890);
        }, 'throw', 'btn btn--primary'));
      } else if (state.step === 'keep') {
        const dice = text('', 'v2-friend-talk__dice', 'div'); dice.setAttribute('role', 'group'); dice.setAttribute('aria-label', t('v2friendtalk.keep'));
        state.dice.forEach((face, index) => {
          const choice = button('', () => choose(index), `keep-${index}`, 'v2-friend-talk__die');
          choice.setAttribute('aria-pressed', String(state.keep === index));
          choice.append(waiting(pips(face), index, motion === 'roll'), text(job(face))); dice.appendChild(choice);
        });
        const ok = button(t('v2friendtalk.keepOk'), () => finish('result'), 'keepOk', 'btn btn--primary');
        ok.disabled = state.keep === null;
        // No repaint: new dice would restart the rock and jump.
        function choose(index) {
          state.keep = index; save();
          Array.from(dice.children).forEach((die, i) => die.setAttribute('aria-pressed', String(i === index)));
          ok.disabled = false;
          root.setAttribute('data-friend-motion', 'none'); void root.offsetWidth; root.setAttribute('data-friend-motion', 'keep');
        }
        active.append(dice, text(t('v2friendtalk.oncePerDay'), 'v2-friend-talk__note v2-friend-talk__note--mid'), ok);
      }
      // The three questions can be skipped. The dice steps have only their own button, as in the mock.
      const next = { kind: 'talk', talk: 'guess', guess: 'dice' }[state.step];
      if (next) active.appendChild(button(t('v2friendtalk.skip'), () => advance(next, { [state.step]: null }), 'skip', 'btn btn--text'));
    }
    if (focus) {
      const heading = active.querySelector('.t-h2'); if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true }); }
      active.scrollIntoView?.({ block: 'nearest' });   // the kept conversation pushes the new turn below the fold
    }
  }
  // Coming from the birth date button, that button is gone by now: move focus into the chat.
  paint(document.activeElement === document.body);
  return root;
}
