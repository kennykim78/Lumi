import { backTo } from '../backTo.js';
import { t, getLanguage } from '../i18nClient.js';
import { appendTodayPick, readAction, setScene } from '../actionStore.js';
import { stampOf } from '../selfStamp.js';
import { clearTalkTodo, readTalkTodo, readTalkTone, saveTalkTodo, saveTalkTone } from '../settingsStore.js';
import { CARD_TODO_TAGS, TALK_TONES, TALK_TOPICS, TOPIC_TODO_TAGS, chartSentence, restoreTalk, sizeLevel, talkRules,
  todayToolOpened, todayTodo, todoSide } from '../todayTalk.js';
import { dayWording } from '../friendTalk.js';
import { todayToolSignal, todayToolName, diceAnimal } from '../todayTool.js';
import { cardBack, cardImage, readingView, rc41Line, rc41Text } from '../rc41Cards.js';
import { Mascot } from '../ui/mascot.js';
import { dayColumns, elementWheel, nineCells, starCells, valueBars } from '../ui/charts.js';
import { animateCharts } from '../ui/chartMotion.js';
import { ensureV2Styles } from './v2-skeleton-bits.js';
import { loadTalkPack, loadTalkCardsPack, loadWordingsPack } from '../v2Pack.js';
import { WORDING_GROUPS, rowsOf, withDayWordings } from '../dayWordings.js';
import { flag } from '../flags.js';
import { playSound } from '../sound.js';
import { SEASON_TOOLS } from '../seasonTool.js';
import { EVENTS, track } from '../analytics.js';

const TOPIC_KEYS = { people: 'v2talk.topic.people', work: 'v2talk.topic.work', money: 'v2talk.topic.money', body: 'v2talk.topic.body', rest: 'v2talk.topic.rest' };
// Inside "about {topic}" sentences the money tile label reads twice over, so a short name goes in.
const topicWord = topic => t(topic === 'money' ? 'v2talk.topicShortMoney' : TOPIC_KEYS[topic]);
const SLOT_KEYS = { morning: 'today.slot.morning', afternoon: 'today.slot.afternoon', evening: 'today.slot.evening', night: 'today.slot.night' };
const LABEL_KEYS = { answer: 'v2talk.answer', reason: 'v2talk.reason', obstacle: 'v2talk.obstacle', size: 'v2talk.sizeTitle', timeline: 'v2talk.timeline', todo: 'v2talk.todoTitle', why: 'v2talk.why', unchanged: 'v2talk.unchanged' };
// Blocks that hold one chart, and the order of the engine's elements and star-sign elements.
const CHART_BLOCKS = ['basis', 'week', 'span'];
const ELEMENT_IDS = ['wood', 'fire', 'earth', 'metal', 'water'];
const STAR_IDS = ['fire', 'earth', 'air', 'water'];
const signed = value => value > 0 ? `+${value}` : value < 0 ? `−${-value}` : '0';
const DOTS = { topic: 2, when: 3, size: 4, tool: 4, shuffle: 5, pick: 5, read: 5, result: 6 };
// No birth date (and the scores filled later): one more dot, the result is the seventh.
const DOTS_SEVEN = { topic: 1, when: 2, size: 3, tool: 4, shuffle: 5, pick: 5, read: 6, result: 7 };

const ASK_KEYS = { done: 'v2talk.askDone', notYet: 'v2talk.askNotYet' };
const PROMPT_KEYS = { topic: 'v2talk.topicQuestion', when: 'v2talk.whenQuestion', size: 'v2talk.sizeQuestion', shuffle: 'v2talk.shuffleQuestion', pick: 'v2talk.pickQuestion', read: 'v2talk.readQuestion' };
// Order of the questions, to tell which ones are behind the current step.
const STEP_ORDER = ['topic', 'when', 'size', 'tool', 'shuffle', 'pick', 'read', 'result'];

// The three places of this talk, named as in the approved mock.
const POSITION_COPY = ['pos.now', 'pos.block', 'pos.act'];

// Line pictures of the approved mock (_workspace/play-plan/mock-today.html).
const svg = (box, paths) => `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true" focusable="false">${paths}</svg>`;
const TOPIC_ART = {
  people: svg(48, '<circle cx="17" cy="15" r="6"/><circle cx="32" cy="17" r="5"/><path d="M5 39c0-7 5-12 12-12s12 5 12 12M26 39c1-6 3-10 7-10s8 4 9 10"/>'),
  work: svg(48, '<rect x="7" y="16" width="34" height="22" rx="4"/><path d="M18 16v-4a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4M7 26h34"/>'),
  money: svg(48, '<ellipse cx="24" cy="13" rx="13" ry="5"/><path d="M11 13v8c0 3 6 5 13 5s13-2 13-5v-8M11 21v8c0 3 6 5 13 5s13-2 13-5v-8"/>'),
  body: svg(48, '<path d="M24 39S8 29 8 18a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 11-16 21-16 21z"/><path d="M13 24h6l3-5 4 9 3-4h6"/>'),
  rest: svg(48, '<path d="M10 20h24v8a10 10 0 0 1-10 10h-4a10 10 0 0 1-10-10z"/><path d="M34 23h3a4 4 0 0 1 0 8h-4M17 7c-2 3 2 5 0 8M24 7c-2 3 2 5 0 8"/>'),
};
const SLOT_ART = {
  morning: svg(24, '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 9V4M9 7l3-3 3 3M4 13l2 1M20 13l-2 1"/>'),
  afternoon: svg(24, '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'),
  evening: svg(24, '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v5M9 6l3 3 3-3M4 13l2 1M20 13l-2 1"/>'),
  night: svg(24, '<path d="M19 15A8 8 0 0 1 9 5a8 8 0 1 0 10 10z"/>'),
};

// Geometry follows _workspace/play-plan/mock-today.html; colors come solely from the app tokens.
const STYLES = `
.v2-talk { display:flex; flex-direction:column; min-width:0; margin:calc(-1 * var(--space-xl, 0px)); background:var(--color-bg); color:var(--color-text); font-size:16px; overflow-wrap:anywhere; word-break:keep-all; }
:lang(ja) .v2-talk, :lang(zh) .v2-talk { word-break:normal; }
.v2-talk [hidden] { display:none !important; }
.v2-talk *, .v2-talk *::before, .v2-talk *::after { box-sizing:border-box; }
.v2-talk p { margin:0; line-height:1.6; }
.v2-talk button, .v2-talk input, .v2-talk a { min-height:44px; min-width:44px; font:inherit; }
.v2-talk button { white-space:normal; cursor:pointer; color:var(--color-text); }
.v2-talk button:focus-visible, .v2-talk input:focus-visible { outline:2px solid var(--color-primary); outline-offset:2px; }
.v2-talk__bar { position:sticky; top:0; z-index:5; display:flex; flex-wrap:wrap; align-items:center; gap:10px; padding:12px 18px 10px; border-bottom:1px solid var(--color-border); background:var(--color-bg); }
.v2-talk__bar .v2-talk__title { flex:1 1 auto; margin:0; font-size:16px; font-weight:700; }
.v2-talk__dots { display:flex; gap:5px; }
.v2-talk__dots i { width:7px; height:7px; border-radius:50%; background:var(--color-border); }
.v2-talk__dots i[data-on="true"] { background:var(--color-primary); }
.v2-talk .btn.v2-talk__skip { min-height:44px; width:auto; margin:0 0 0 auto;padding:0 14px; border:1px solid var(--color-border); border-radius:999px; background:var(--color-surface); color:var(--color-text-muted); font-size:14px; font-weight:400; }
.v2-talk__chat { display:flex; flex-direction:column; gap:12px; min-width:0; padding:16px 16px 48px; }
.v2-talk__history, .v2-talk__active { display:flex; flex-direction:column; gap:12px; min-width:0; }
.v2-talk__history:empty { display:none; }
.v2-talk__bubble { display:flex; gap:8px; align-items:flex-start; max-width:94%; scroll-margin-top:80px; }
.v2-talk__bubble svg { flex-shrink:0; }
.v2-talk__bubble p { min-width:0; padding:10px 14px; border:1px solid var(--color-border); border-radius:4px 18px 18px 18px; background:var(--color-surface); }
.v2-talk__active > .v2-talk__bubble { animation:v2-talk-pop .35s ease both; }
@keyframes v2-talk-pop { from { opacity:.2; transform:scale(.92); } to { opacity:1; transform:none; } }
/* Approved mock 12/22: my answer, the reply, the next question and its controls pop in one after another (--d).
   A control is not there to press before its turn; a question stays focusable. */
/* What a card says, and the button that follows a card or the day's tool, pop in as they appear. */
.v2-talk__active .rc41-reader .v2-talk__bubble, .v2-talk__active .rc41-next-card, .v2-talk__done, .v2-talk__tool-next { animation:v2-talk-pop .35s ease both; }
.v2-talk__history > [data-new], .v2-talk__active .v2-talk__bubble[data-new] { animation:v2-talk-arrive .35s var(--d,0ms) ease-out both; }
.v2-talk__active [data-new]:not(.v2-talk__bubble) { animation:v2-talk-arrive-act .35s var(--d,0ms) ease-out both; }
@keyframes v2-talk-arrive { from { opacity:0; transform:scale(.92); } }
@keyframes v2-talk-arrive-act { from { opacity:0; transform:scale(.92); visibility:hidden; } }
.v2-talk__me { align-self:flex-end; max-width:80%; padding:9px 14px; border-radius:18px 18px 4px 18px; background:var(--color-primary); color:var(--color-on-primary); }
.v2-talk .btn { width:100%; min-height:48px; margin:0; padding:10px 16px; border-radius:999px; font-size:16px; line-height:1.4; }
.v2-talk .btn--primary { color:var(--color-on-primary); font-weight:700; }
.v2-talk .btn--line { border:1px solid var(--color-border); background:var(--color-surface); font-weight:500; }
.v2-talk .btn--text { min-height:44px; border:0; background:transparent; color:var(--color-text-muted); font-weight:500; }
.v2-talk__row { display:flex; flex-wrap:wrap; gap:8px; }
.v2-talk__row > .btn { flex:1 1 130px; width:auto; }
.v2-talk__topics { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
.v2-talk__topics button { display:flex; flex-direction:column; align-items:center; gap:2px; padding:12px 6px 10px; border:2px solid transparent; border-radius:20px; }
.v2-talk__topics button:hover { border-color:var(--color-primary); }
.v2-talk__art svg { display:block; width:46px; height:46px; fill:none; stroke:currentColor; stroke-width:2.2; stroke-linecap:round; stroke-linejoin:round; }
.v2-talk__topics b { font-size:18px; }
.v2-talk__topics small, .v2-talk__strip small { color:var(--color-text-muted); line-height:1.45; }
.v2-talk__topics small { font-size:13px; }
.v2-talk [data-topic="people"] { background:var(--situation-date); }
.v2-talk [data-topic="people"] .v2-talk__art { color:var(--mascot-heart-ink); }
.v2-talk [data-topic="work"] { background:var(--situation-work); }
.v2-talk [data-topic="work"] .v2-talk__art { color:var(--mascot-block-ink); }
.v2-talk [data-topic="money"] { background:var(--situation-party); }
.v2-talk [data-topic="money"] .v2-talk__art { color:var(--mascot-sun-ink); }
.v2-talk [data-topic="body"] { background:var(--situation-bond); }
.v2-talk [data-topic="body"] .v2-talk__art { color:var(--mascot-cloud-ink); }
.v2-talk [data-topic="rest"] { background:var(--situation-bored); }
.v2-talk [data-topic="rest"] .v2-talk__art { color:var(--mascot-moon-ink); }
.v2-talk__strip { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); overflow:hidden; border:1px solid var(--color-border); border-radius:20px; background:linear-gradient(90deg, var(--situation-party), var(--token-mid-bg) 35%, var(--situation-date) 65%, var(--situation-bored)); }
.v2-talk__strip button { display:flex; flex-direction:column; align-items:center; gap:4px; min-height:96px; padding:12px 3px; border:0; border-left:1px dashed var(--color-border-strong); border-radius:0; background:transparent; }
.v2-talk__strip button:first-child { border-left:0; }
.v2-talk__strip .v2-talk__art svg { width:30px; height:30px; stroke:var(--color-primary); stroke-width:1.8; }
.v2-talk__strip b { font-size:17px; }
:lang(en) .v2-talk__strip b { font-size:15px; }
.v2-talk__strip small { font-size:12px; }
@media (max-width: 279px) {
  .v2-talk__topics, .v2-talk__strip { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .v2-talk__bar { gap:6px; padding:10px 12px; }
  .v2-talk__chat { padding:12px 12px 40px; }
}
.v2-talk__sizecard { display:flex; flex-direction:column; gap:6px; padding:16px; border:1px solid var(--color-border); border-radius:20px; background:var(--color-surface); }
.v2-talk__sizecard > p { text-align:center; font-weight:700; }
.v2-talk__size { width:100%; min-width:0; accent-color:var(--color-primary); }
.v2-talk__ends { display:flex; justify-content:space-between; gap:8px; color:var(--color-text-muted); font-size:12px; }
.v2-talk__tool { display:flex; flex-direction:column; align-items:center; gap:10px; min-width:0; }
.v2-talk__tool .rc41-tool-surface { margin:0; }
.v2-talk__tool .rc41-tool-help, .v2-talk__tool-echo { text-align:center; color:var(--color-text-muted); font-size:14px; }
.v2-talk__tool .v2-step__act { min-height:48px; padding:10px 32px; border-radius:999px; }
.v2-talk__tool-line { padding:10px 14px; border:1px solid var(--color-border); border-radius:16px; background:var(--color-surface); }
.v2-talk .v2-talk__pile { position:relative; align-self:center; width:200px; max-width:100%; height:180px; margin:0; padding:0; border:0; background:transparent; }
.v2-talk__pile i { position:absolute; left:calc(50% - 32px); top:40px; width:64px; height:100px; border:2px solid var(--color-surface); border-radius:10px; background:linear-gradient(150deg, var(--situation-bored), var(--mascot-moon-body)); box-shadow:0 2px 6px var(--color-border-strong); transition:transform .3s; }
.v2-talk .v2-talk__hint { text-align:center; color:var(--color-text-muted); font-size:14px; }
.v2-talk .btn:disabled { opacity:.45; cursor:default; }
.v2-talk__pile i:nth-child(3n+1) { transform:rotate(-5deg); }
.v2-talk__pile i:nth-child(3n+2) { transform:rotate(4deg); }
.v2-talk .v2-step__back.v2-step__back { border:2px solid var(--color-surface) !important; border-radius:10px; background:linear-gradient(150deg, var(--situation-bored), var(--mascot-moon-body)) !important; box-shadow:0 2px 6px var(--color-border-strong) !important; overflow:hidden; }
.v2-talk .v2-step__back > :not(.rc41-back-number) { visibility:hidden; }
.v2-talk .rc41-reader { display:flex; flex-direction:column; gap:12px; min-width:0; max-width:100%; text-align:center; }
.v2-talk .rc41-seven { display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:2px; justify-items:center; padding:18px 0 6px; }
@media (min-width: 340px) { .v2-talk .rc41-seven { gap:5px; } }
.v2-talk .rc41-pick { width:100%; min-width:0; max-width:46px; margin:0; padding:0; border:0; background:transparent; transition:transform .2s; }
.v2-talk .rc41-pick:nth-child(1) { rotate:-9deg; }
.v2-talk .rc41-pick:nth-child(2) { rotate:-6deg; translate:0 -4px; }
.v2-talk .rc41-pick:nth-child(3) { rotate:-3deg; translate:0 -7px; }
.v2-talk .rc41-pick:nth-child(4) { translate:0 -8px; }
.v2-talk .rc41-pick:nth-child(5) { rotate:3deg; translate:0 -7px; }
.v2-talk .rc41-pick:nth-child(6) { rotate:6deg; translate:0 -4px; }
.v2-talk .rc41-pick:nth-child(7) { rotate:9deg; }
.v2-talk .rc41-pick[aria-pressed="true"] { transform:translateY(-14px); }
.v2-talk .rc41-pick .v2-step__back { display:flex; align-items:center; justify-content:center; width:100%; height:70px; }
.v2-talk .rc41-pick[aria-pressed="true"] .v2-step__back.v2-step__back { background:var(--mascot-heart-body) !important; }
.v2-talk .rc41-pick .rc41-back-number { color:var(--color-surface); font-size:16px; font-weight:700; }
.v2-talk__legend { display:flex; flex-wrap:wrap; justify-content:center; gap:4px 14px; color:var(--color-text-muted); font-size:13px; }
.v2-talk__legend > span { display:flex; gap:4px; }
.v2-talk__legend b { color:var(--color-text); }
.v2-talk .rc41-read-title { margin:0; color:var(--color-accent-warm); font-size:14px; font-weight:700; }
.v2-talk .rc41-flip { display:grid; grid-template-columns:minmax(0,1fr); grid-template-rows:auto auto; align-self:center; width:132px; max-width:100%; padding:6px; gap:4px; border:2px solid var(--color-surface); border-radius:12px; background:var(--token-mid-bg); box-shadow:0 2px 6px var(--color-border-strong); }
.v2-talk .rc41-flip > img, .v2-talk .rc41-flip > .v2-step__back { grid-area:1 / 1; width:100%; height:180px; object-fit:contain; border-radius:8px; }
.v2-talk .rc41-flip > .rc41-name { grid-area:2 / 1; margin:0; font-size:15px; font-weight:700; line-height:1.4; }
.v2-talk .rc41-flip > .rc41-name[hidden] { display:block !important; visibility:hidden; }
.v2-talk .rc41-reader > .rc41-read-part { display:flex; flex-direction:column; gap:4px; padding:10px 14px; border:1px solid var(--color-border); border-radius:4px 18px 18px 18px; background:var(--color-surface); text-align:left; }
.v2-talk .rc41-reader > .rc41-read-part[hidden] { display:none; }
.v2-talk .rc41-read-part h3 { margin:0; }
.v2-talk__active > *, .v2-talk__result, .v2-talk__result .t-h2 { scroll-margin-top:80px; }
.v2-talk__history > .v2-talk__result { opacity:.75; }
.v2-talk__result { display:flex; flex-direction:column; gap:12px; padding:16px 10px; border:1px solid var(--color-border); border-radius:24px; background:var(--color-surface); box-shadow:0 6px 18px var(--color-border); }
.v2-talk__result h2 { margin:0 0 6px; font-size:15px; font-weight:700; }
.v2-talk__cards { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; text-align:center; }
.v2-talk__cards > div { display:flex; flex-direction:column; gap:4px; min-width:0; }
.v2-talk .v2-talk__cards img { width:100%; height:118px; object-fit:contain; border-radius:8px; background:var(--token-mid-bg); }
.v2-talk__cards img[data-reversed="true"] { transform:rotate(180deg); }
.v2-talk__cards img { animation:art-rock 4s ease-in-out infinite; }
/* A tool that waits for a touch: the die rocks, the face-down cards lift (confirmed motion, 12/24). */
  .v2-talk__tool:not([inert]) .rc41-tool-surface:not(:disabled) .rc41-die { animation:art-rock 4s ease-in-out infinite; }
  .v2-talk .rc41-pick[aria-pressed="false"] .v2-step__back { animation:art-lift 3.6s ease-in-out infinite; }
  .v2-talk .rc41-pick:nth-child(3n+2) .v2-step__back { animation-delay:-1.2s; }
  .v2-talk .rc41-pick:nth-child(3n) .v2-step__back { animation-delay:-2.4s; }
@keyframes art-lift { 0%,100% { translate:0; } 50% { translate:0 -3px; } }
.v2-talk__cards p { font-size:13px; line-height:1.4; }
.v2-talk__cards b { font-size:14px; }
.v2-talk__cards small { color:var(--color-text-muted); font-size:12px; }
.v2-talk__switch { display:flex; flex-direction:column; gap:8px; }
.v2-talk__switch > p { text-align:center; color:var(--color-text-muted); font-size:13px; }
.v2-talk__tones { display:flex; flex-wrap:wrap; gap:6px; }
.v2-talk__tones button { flex:1 1 44px; min-width:max-content; padding:6px 2px; border:1px solid var(--color-border); border-radius:999px; background:var(--color-surface); font-size:14px; }
.v2-talk .v2-talk__tones button[aria-pressed="true"] { border-color:var(--color-primary); background:var(--color-primary); color:var(--color-on-primary); font-weight:700; }
.v2-talk__result [data-block="answer"] h2 { color:var(--color-text-muted); font-size:13px; font-weight:400; }
.v2-talk__result [data-block="answer"] p { font-size:21px; font-weight:700; line-height:1.45; }
.v2-talk__result [data-block="reason"], .v2-talk__result [data-block="size"], .v2-talk__result [data-block="obstacle"], .v2-talk__result [data-block="timeline"], .v2-talk__result [data-block="todo"], .v2-talk__result [data-block="basis"], .v2-talk__result [data-block="week"], .v2-talk__result [data-block="span"] { padding:14px 11px; border:1px solid var(--color-border); border-radius:20px; background:var(--color-surface); }
.v2-talk__figure > svg { display:block; max-width:100%; margin:0 auto; }
.v2-talk .v2-talk__chart-say { margin-top:8px; }
.v2-talk__result [data-block="size"] { background:var(--situation-bond); }
.v2-talk__result [data-block="obstacle"] { background:var(--situation-date); }
.v2-talk__result [data-block="todo"] { background:var(--token-mid-bg); border-color:var(--token-mid-border); }
.v2-talk__result [data-block="why"] { display:flex; flex-direction:column; gap:4px; padding:10px 14px; border-radius:14px; background:var(--color-bg); color:var(--color-text-muted); font-size:14px; }
.v2-talk__fold > summary { display:flex; align-items:center; justify-content:center; min-height:44px; color:var(--color-text-muted); font-size:15px; cursor:pointer; }
.v2-talk__fold > summary:focus-visible { outline:2px solid var(--color-primary); outline-offset:2px; }
.v2-talk__fold > div { display:flex; flex-direction:column; gap:12px; padding-top:8px; }
.v2-talk__result .v2-talk__scene { display:flex; align-items:center; gap:14px; padding:8px 4px 12px; }
.v2-talk__scene > svg { flex:none; overflow:visible; }
.v2-talk__scene > div { min-width:0; }
.v2-talk__result .v2-talk__scene h2 { margin:0; }
.v2-talk__result .v2-talk__scene p { font-size:20px; }
.v2-talk__result [data-block="answer"] p.v2-talk__no-verdict { margin-top:6px; color:var(--color-text-muted); font-size:14px; font-weight:400; line-height:1.6; }
.v2-talk__result .v2-talk__switch--saju > .v2-talk__tones { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); }
.v2-talk__result .v2-talk__switch--saju .v2-talk__tones button { min-width:0; padding:4px; border-radius:22px; font-size:13px; line-height:1.35; }
.v2-talk__result [data-block="todo"].v2-talk__one { display:flex; flex-direction:column; gap:8px; }
.v2-talk__tag { align-self:flex-start; padding:2px 10px; border:1px solid var(--v2-accent-line-active); border-radius:999px; background:var(--color-surface); color:var(--v2-accent-ink); font-size:13px; font-weight:700; }
.v2-talk__fold--saju > summary { justify-content:flex-start; color:var(--color-primary); font-size:16px; font-weight:700; }
.v2-talk__result .v2-talk__fold--saju [data-block="size"] { background:var(--color-surface); }
.v2-talk__result [data-block="last"] { text-align:center; font-weight:700; }
.v2-talk__todo, .v2-talk__reply { display:flex; flex-direction:column; gap:8px; }
.v2-talk__todo button, .v2-talk__reply button { padding:12px 14px; border:2px solid transparent; border-radius:18px; background:var(--color-surface); text-align:left; line-height:1.5; }
.v2-talk__reply button { border:1px solid var(--color-border); }
.v2-talk__todo button[aria-pressed="true"] { border-color:var(--color-primary); font-weight:700; }
.v2-talk__chart { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:6px; }
.v2-talk__slot { display:flex; flex-direction:column; gap:4px; min-width:0; text-align:center; font-size:13px; }
.v2-talk__slot p { line-height:1.35; }
.v2-talk .v2-talk__invite { display:flex; flex-direction:column; gap:10px; }
.v2-talk__add-birth { display:flex; align-items:center; justify-content:center; min-height:50px; text-decoration:none; }
.v2-talk__fine { text-align:center; color:var(--color-text-muted); font-size:13px; }
.v2-talk__bar-track { height:100px; display:flex; align-items:flex-end; justify-content:center; border-bottom:1px solid var(--color-border); }
.v2-talk__bar-fill { display:block; width:30px; max-width:100%; border-radius:8px 8px 0 0; background:var(--color-primary); opacity:.35; }
.v2-talk__slot[data-best="true"] .v2-talk__bar-fill { opacity:1; }
.v2-talk__slot[data-chosen="true"] .v2-talk__bar-fill { outline:2px solid var(--color-accent-warm); outline-offset:1px; }
.v2-talk__slot .v2-talk__bar-fill--blank { box-sizing:border-box; height:64%; border:2px dashed var(--color-border-strong); border-bottom:0; background:transparent; opacity:1; }
.v2-talk .v2-talk__home { align-self:center; display:flex; align-items:center; color:var(--color-text-muted); }
`;

const clear = node => { while (node.children.length) node.removeChild(node.children[0]); };
const line = (text, cls = 't-body', tag = 'p') => rc41Line(cls, text, tag);
function button(text, action, cls = 'btn btn--ghost') {
  const node = line(text, cls, 'button'); node.type = 'button';
  node.addEventListener('click', () => { if (!node.disabled) action(); });
  return node;
}

/** Mount over the existing result. No answers cross into engine inputs or telemetry. */
export function mountTodayTalk({ body, steps, person,when, saved, daily, reloadDaily, getReading, tool, onLegacy, onSeen, resultExtras }) {
  // No birth date: seven progress dots, its own sentences and an empty score box.
  const noScore = daily?.noScore === true;
  // A result read without a date keeps its sentences after the date fills the scores.
  let birthless = noScore;
  const worded = () => birthless && !noScore ? { ...daily, noScore: true } : daily;
  ensureV2Styles();
  steps.forEach(step => { step.hidden = true; });
  // The talk has its own top bar, so the screen headline steps aside until the talk is left.
  const head = Array.from(body.parentNode?.children || []).find(node => String(node.className).includes('v2-steps__head--today'));
  const showHead = shown => { if (head) { head.hidden = !shown; head.style.display = shown ? '' : 'none'; } };
  showHead(false);
  const root = line('', 'v2-talk', 'section');
  const style = document.createElement('style'); root.appendChild(style);
  const extrasOn = flag('v2TodayExtras');
  style.textContent = STYLES;
  const bar = line('', 'v2-talk__bar', 'div');
  const back = button(t('v2steps.back'), () => { backTo('#/'); }, 'tap-hit');
  back.setAttribute('data-act', 'back'); back.setAttribute('aria-label', t('common.back'));
  bar.appendChild(back);
  bar.appendChild(line(t('v2talk.title'), 'v2-talk__title', 'h2'));
  const dots = line('', 'v2-talk__dots', 'span'); dots.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 7; i += 1) dots.appendChild(line('', '', 'i'));
  bar.appendChild(dots);
  // Goes straight to the result: cards not chosen yet are taken in fan order.
  // Without sentences (loading or failed) the earlier screen is the only way through.
  const skip = button(t('v2talk.seeNow'), () => {
    track(EVENTS.TODAY_TALK_SEE_NOW);
    if (!pack) { legacy(); return; }
    const patch = state.step === 'read' ? { cutRead: true }
      : { skippedAt: state.step, staged: null, direct: state.direct || !state.again };
    ensurePicks(state.staged); advance('result', patch);
  }, 'btn btn--ghost v2-talk__skip');
  bar.appendChild(skip);
  root.appendChild(bar);
  const chat = line('', 'v2-talk__chat', 'div'); root.appendChild(chat);
  const history = line('', 'v2-talk__history', 'div'); chat.appendChild(history);
  const active = line('', 'v2-talk__active', 'div'); chat.appendChild(active);
  body.appendChild(root);
  const self = stampOf(person, person.cal);
  let state = restoreTalk(saved.talk, saved, readTalkTone(), daily?.timeline || []);
  let pack = null;
  // The pack before the day's wordings: season and yut days show their approved sentences from here.
  let approvedPack = null;
  let cardPack = null;
  let reading = null;
  let revision = 0;
  let pressedTone = null, liveFold = null;
  // Set once the packs arrive, only with v2TodayExtras.
  let extras = null;
  // The kept note of the live to-do list, redrawn when the evening question is answered.
  let redrawKept = null;
  const record = () => readAction('today', when, null, self);
  const persist = () => setScene('today', when, { talk: { ...state } }, null, self);
  // The day picks one of three wordings; a sentence without them (labels, Vietnamese) keeps its base.
  const copy = (key, values = {}, asApproved = false) => {
    const toolKey = tool.words?.copyKey?.(key);
    const sentence = toolKey ? approvedPack?.[toolKey]
      : (asApproved ? approvedPack?.[key] : pack?.[dayWording(key, when)]) ?? pack?.[key];
    if (typeof sentence !== 'string') throw new Error(`talk: missing sentence ${key}`);
    return Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, String(value)), sentence);
  };
  // Lines of the approved Korean mock; a pack without them (Vietnamese) keeps the earlier screen.
  const has = key => typeof pack?.[key] === 'string';
  const sizeSay = size => has(`sizeSay.${size}`) ? copy(`sizeSay.${size}`) : rc41Text('v2talk.sizeReply', { size });
  const autoSay = () => has('auto.say') ? copy('auto.say') : t('v2talk.openForMe');
  const slotName = slot => t(SLOT_KEYS[slot]);
  const art = markup => { const node = line('', 'v2-talk__art', 'span'); node.innerHTML = markup; return node; };
  const cardEntry = id => {
    const entry = cardPack.cards[id];
    if (!entry) throw new Error(`talk: missing card ${id}`);
    return entry;
  };
  const cardLead = (key, card) => cardPack[key].replace('{name}', card.cardName);
  const bubble = (text, parent = history) => {
    const node = line('', 'v2-talk__bubble', 'div');
    node.appendChild(Mascot({ kind: 'cloud', size: 40, label: t('v2talk.yeona') }));
    node.appendChild(line(text)); parent.appendChild(node);
    return node;
  };
  const mine = text => history.appendChild(line(text, 'v2-talk__me'));
  // The first round also says to tap a picture, as the mock does; a later round asks without it.
  const topicQuestion = first => [first && extras ? extras.firstQuestion() : t('v2talk.topicQuestion'), first && !extras?.firstAsksPick() ? t('v2talk.topicTap') : ''].filter(Boolean).join(' ');
  function advance(step, patch = {}) {
    state = { ...state, ...patch, step }; persist(); paint(true, true);
    if (step === 'result') { playSound('result'); track(EVENTS.TODAY_TALK_FINISH); }
  }
  // Chosen but unconfirmed cards come first, the rest follow in fan order.
  function ensurePicks(chosen) {
    for (const slot of chosen || []) if (!record().picks) appendTodayPick(person, when, slot);
    let current = record();
    for (let slot = 0; slot < 7 && !current.picks; slot += 1) {
      if (!current.selection?.slots.includes(slot)) current = appendTodayPick(person, when, slot);
    }
    return current.picks;
  }
  function legacy() {
    // Leaving the talk is not a card choice: nothing is picked or remembered, so a revisit resumes the talk.
    revision += 1;
    root.hidden = true;
    showHead(true);
    const current = record();
    onLegacy(current.picks || null, current.selection || null);
  }
  // Sits above the text it changes: only the order and the last line follow the tone.
  // With a birth date the order is fixed, so the app's own question and answers are used.
  function tones(parent, current) {
    const saju = !birthless;
    const box = line('', saju ? 'v2-talk__switch v2-talk__switch--saju' : 'v2-talk__switch', 'div'); box.setAttribute('data-block', 'switch');
    const asked = t('v2talk.toneQuestion');
    box.appendChild(line(asked));
    const choices = line('', 'v2-talk__tones', 'div');
    choices.setAttribute('role', 'group'); choices.setAttribute('aria-label', asked);
    for (const tone of TALK_TONES) {
      const choice = button(saju ? t(`v2talk.tone.${tone}`) : copy(`switch.${tone}`), () => {
        const opened = liveFold?.open === true; // The repaint builds a new fold.
        saveTalkTone(tone); state = { ...state, tone }; persist(); paint();
        if (opened && liveFold) liveFold.open = true;
        pressedTone?.focus({ preventScroll: true });
      }, '');
      choice.setAttribute('data-tone', tone); choice.setAttribute('aria-pressed', String(current === tone));
      if (current === tone) pressedTone = choice;
      choices.appendChild(choice);
    }
    box.appendChild(choices); parent.appendChild(box);
  }
  // The tag of the one to-do a birth-date result shows: its card's, or its topic's where cards have no sentences.
  const shownTag = round => cardPack ? CARD_TODO_TAGS[reading.cards[2].cardId] : TOPIC_TODO_TAGS[`${round.topic || 'none'}.1`];
  // With a birth date only one thing to try is offered (approved mock); tapping it keeps it the same way.
  // The third card names the three choices; languages without card sentences keep the topic list.
  const todoLabels = round => cardPack ? cardEntry(reading.cards[2].cardId).todo : [1, 2, 3].map(n => copy(`todo.${round.topic || 'none'}.${n}`));
  function todoList(parent, round, one = false) {
    const topic = round.topic || 'none';
    const third = cardPack ? reading.cards[2] : null;
    const labels = todoLabels(round);
    const shown = one ? [todayTodo(labels)] : labels.slice(0, 3);
    if (one) parent.className = `${parent.className} v2-talk__one`;
    if (third) parent.appendChild(line(cardLead(one ? 'todoLeadOne' : 'todoLead', third)));
    const tag = one ? `todo.tag.${shownTag(round)}` : null;
    if (tag && has(tag)) parent.appendChild(line(copy(tag), 'v2-talk__tag', 'span'));
    const list = line('', 'v2-talk__todo', 'div');
    list.setAttribute('role', 'group'); list.setAttribute('aria-label', t('v2talk.todoTitle'));
    // Answered this evening: that to-do is not asked about again, so nothing is promised for it.
    const answered = index => !!extras && !!state.eve && state.eve.index === index
      && (third ? state.eve.card === third.cardId : state.eve.topic === topic);
    const kept = index => (index === null || index >= shown.length || answered(index) ? '' : copy('todo.kept'));
    const note = line(kept(round.todo)); note.setAttribute('role', 'status');
    if (round === state) redrawKept = () => { note.textContent = kept(state.todo); };
    const choices = shown.map((label, index) => {
      const choice = button(label, () => {
        state.todo = index; persist(); extras?.notePick();
        if (answered(index)) clearTalkTodo();
        else saveTalkTodo({ date: when, topic, index, self, card: third?.cardId });
        choices.forEach((other, i) => other.setAttribute('aria-pressed', String(i === index)));
        note.textContent = kept(index);
      }, 'v2-talk__todo-item');
      choice.setAttribute('data-todo', String(index)); choice.setAttribute('aria-pressed', String(round.todo === index));
      list.appendChild(choice);
      return choice;
    });
    list.appendChild(note); parent.appendChild(list);
  }
  // Asked once, on a later day, about the thing picked before. Either answer only gets a reply.
  function askAboutTodo() {
    const last = readTalkTodo();
    if (!last || last.date >= when || last.self !== self) return;
    // A to-do picked from a card can only be named where that card's sentences exist.
    const todo = last.card ? cardPack?.cards[last.card]?.todo[last.index] : copy(`todo.${last.topic}.${last.index + 1}`);
    if (!todo) return;
    bubble(copy('ask.question', { todo }));
    const reply = line('', 'v2-talk__reply', 'div');
    for (const [answer, label] of Object.entries(ASK_KEYS)) {
      const choice = button(t(label), () => {
        state.asked = { answer, topic: last.topic, index: last.index, card: last.card }; persist();
        clearTalkTodo(); clear(reply); reply.appendChild(line(t(label), 'v2-talk__me'));
        reply.appendChild(line(copy(`ask.${answer}`)));
      }, 'v2-talk__reply-item');
      choice.setAttribute('data-reply', answer); reply.appendChild(choice);
    }
    history.appendChild(reply);
  }
  // Asked the same evening about a to-do picked before six, once; the answer stays above the first result.
  function eveningAsk(parent = active) {
    const last = state.eve || extras?.evening;
    if (!extras || !last) return;
    const todo = last.card ? cardPack?.cards[last.card]?.todo[last.index] : copy(`todo.${last.topic}.${last.index + 1}`);
    if (!todo) return;
    bubble(extras.say('eve.ask', { todo }), parent);
    const reply = line('', 'v2-talk__reply', 'div'); parent.appendChild(reply);
    const show = answer => {
      clear(reply); reply.appendChild(line(t(ASK_KEYS[answer]), 'v2-talk__me')); bubble(copy(`ask.${answer}`), reply);
    };
    if (state.eve) { show(state.eve.answer); return; }
    for (const [answer, label] of Object.entries(ASK_KEYS)) {
      const choice = button(t(label), () => {
        state.eve = { answer, topic: last.topic, index: last.index, card: last.card }; persist();
        // A different to-do picked before answering stays saved for later.
        const queued = readTalkTodo();
        if (queued && queued.index === last.index && (last.card ? queued.card === last.card : queued.topic === last.topic)) clearTalkTodo();
        redrawKept?.(); show(answer);
      }, 'v2-talk__reply-item');
      choice.setAttribute('data-reply', answer); reply.appendChild(choice);
    }
  }
  // Answers to the three questions under the result; the lines were written before, the values decide which.
  function backAnswer(entry, round, model) {
    if (entry.k === 'must') return extras.say('back.mustSay');
    if (entry.k === 'why') {
      if (!round.topic) return extras.say('back.whyNone');
      // Read without a birth date that has since been added: the reason must not say there is none.
      if (birthless && !noScore) return extras.say('back.whyFilled');
      return extras.say(model.noScore ? 'back.whyNo' : model.noVerdict ? 'back.whyOpen' : 'back.whySaju');
    }
    const labels = todoLabels(round);
    const todo = model.noScore ? labels[entry.i] : todayTodo(labels);
    return todo ? extras.say('back.howOne', { todo }) : extras.say('back.howThree');
  }
  function chart(model) {
    const chart = line('', 'v2-talk__chart', 'div');
    chart.setAttribute('data-motion-chart', '');
    for (const [step, item] of daily.timeline.entries()) {
      const column = line('', 'v2-talk__slot', 'div');
      column.setAttribute('data-slot', item.slot); column.setAttribute('data-chosen', String(item.slot === model.chosen));
      column.setAttribute('data-best', String(item.slot === model.best));
      const track = line('', 'v2-talk__bar-track', 'div'); track.setAttribute('aria-hidden', 'true');
      const fill = line('', 'v2-talk__bar-fill', 'span'); fill.style.height = `${item.score}%`; track.appendChild(fill);
      fill.setAttribute('data-motion', 'grow-up'); fill.setAttribute('data-step', String(step));
      column.appendChild(track); column.appendChild(line(slotName(item.slot)));
      const value = column.appendChild(line(rc41Text('v2talk.score', { score: item.score })));
      value.setAttribute?.('data-motion', 'value'); value.setAttribute?.('data-step', String(step));
      if (item.slot === model.chosen) column.appendChild(line(t('v2talk.chosen')));
      if (item.slot === model.best) column.appendChild(line(t('v2talk.best')));
      chart.appendChild(column);
    }
    return chart;
  }
  // Chart words come from the pack. While one is missing, that chart is not drawn; no verdict draws no value.
  const words = keys => keys.every(has) ? keys.map(key => copy(key)) : null;
  const bars = layers => {
    const said = words([...layers.map(layer => layer.key), 'chart.end.caution', 'chart.end.good']);
    if (!said) return '';
    const rows = layers.map(({ favor, max }, i) => ({ label: said[i], max, value: favor, valueText: signed(favor) }));
    return valueBars({ rows, cautionLabel: said[layers.length], goodLabel: said[layers.length + 1],
      ariaLabel: rows.filter(row => Number.isFinite(row.value)).map(row => `${row.label} ${row.valueText}`).join(', ') });
  };
  const span = data => bars(['day', 'month', 'year'].map(layer => ({ key: `chart.span.${layer}`, favor: data[layer]?.value, max: 4 })));
  const CHARTS = {
    saju: data => bars(['stem', 'branch'].map(part => ({ key: `chart.saju.${part}`, favor: data.day?.why[`${part}Value`], max: 2 }))),
    elements: (data, title) => data.counts ? elementWheel({ counts: data.counts, ariaLabel: title,
      labels: Object.fromEntries(ELEMENT_IDS.map(id => [id, t(`element.${id}`)])) }) : '',
    numbers: (data, title) => has('chart.numbers.mark')
      ? nineCells({ people: [{ value: data.number, label: copy('chart.numbers.mark') }], ariaLabel: `${title}. ${copy('chart.numbers.mark')} ${data.number}` }) : '',
    star: (data, title) => {
      const names = words(STAR_IDS.map(id => `chart.star.${id}`));
      return names ? starCells({ names: Object.fromEntries(STAR_IDS.map((id, i) => [id, names[i]])), ariaLabel: `${title}. ${t(`sign.${data.sign}`)}`,
        marks: [{ element: data.signElement, lines: [t(`sign.${data.sign}`)] }] }) : '';
    },
    monthYear: span,
    week: (data, title) => dayColumns({ ariaLabel: `${title}. ${data.week.filter(d => Number.isFinite(d.value))
      .map(({ date, value }) => `${t('datePaging.date', { month: Number(date.slice(5, 7)), day: Number(date.slice(8)) })} ${signed(value)}`).join(', ')}`, days: data.week.map(({ date, value, weekday }, i) => ({
      value, valueText: signed(value), date: String(Number(date.slice(8))), today: i === 0,
      day: i === 0 ? t('today.title') : t(`birth.weekday.${weekday}`),
    })) }),
    span,
  };
  function chartBlock(name, side) {
    const data = daily.charts;
    if (!data) return null;
    const id = name === 'basis' ? data.basis : name;
    // On the month-and-year day the three bars stand in the first chart's place, under their own title.
    const key = `chart.${id === 'monthYear' ? 'span' : id}.title`;
    if (!has(key)) return null;
    const title = copy(key);
    const markup = CHARTS[id](data, title);
    if (!markup) return null;
    const block = line('', 'v2-talk__block', 'div'); block.setAttribute('data-block', name); block.setAttribute('data-chart', id);
    block.appendChild(line(title, 't-h2', 'h2'));
    const figure = line('', 'v2-talk__figure', 'div'); figure.innerHTML = markup; block.appendChild(figure);
    const say = chartSentence(id, data, side);
    if (say && has(say.key)) block.appendChild(line(copy(say.key, say.values), 'v2-talk__chart-say'));
    return block;
  }
  // Scores need a birth date: the four places stay empty, with the reason and the way to fill them.
  function emptyScores(parent) {
    const row = line('', 'v2-talk__chart', 'div');
    for (const item of daily.timeline) {
      const column = line('', 'v2-talk__slot', 'div');
      const track = line('', 'v2-talk__bar-track', 'div'); track.setAttribute('aria-hidden', 'true');
      track.appendChild(line('', 'v2-talk__bar-fill v2-talk__bar-fill--blank', 'span'));
      column.appendChild(track); column.appendChild(line(slotName(item.slot)));
      row.appendChild(column);
    }
    parent.appendChild(row);
    parent.appendChild(line(copy('nobirth.why')));
    const add = line(copy('nobirth.add'), 'btn btn--primary v2-talk__add-birth', 'a'); add.setAttribute('href', '#/birth');
    parent.appendChild(add);
    parent.appendChild(line(copy('nobirth.fine'), 'v2-talk__fine'));
    parent.classList.add('v2-talk__invite');
  }
  // A past round (before "read again") stays in the conversation and takes no input.
  function result(model, round = state, past = false) {
    const result = line('', 'v2-talk__result', 'div');
    const text = {
      answer: copy(model.answer),
      reason: `${copy(model.join)} ${reading.cards[0].meaning}`,
      obstacle: cardPack
        ? `${cardLead('obstacleLead', reading.cards[1])} ${cardEntry(reading.cards[1].cardId)[reading.cards[1].reversed ? 'rev' : 'up']}`
        : copy(model.obstacle),
      size: copy(model.size),
      // Birthless: the topic and time. With a saju day: the day's basis, drawn once its line exists.
      // 「사주를 먼저 보는 날」 is true only on a saju-basis day.
      why: !model.noScore ? (daily.charts?.basis === 'saju' && has(model.why) ? copy(model.why) : null)
        // A day wording of "why" can name a score; without a birth date there is none, so the base sentence is used.
        : round.topic ? copy(model.why, { topic: t(TOPIC_KEYS[round.topic]), slot: round.slot ? slotName(round.slot) : t('v2talk.allDay') }, true) : copy('why.none'),
      unchanged: copy(model.unchanged), last: copy(model.last),
    };
    const folded = has('fold.more') ? model.folded : [];
    // The shown to-do decides which side the chart sentences say first; no date, no sides.
    const side = model.noScore ? undefined : todoSide(shownTag(round));
    let rest = null;
    const place = name => {
      if (!folded.includes(name)) return result;
      if (!rest) {
        const fold = line('', model.noScore ? 'v2-talk__fold' : 'v2-talk__fold v2-talk__fold--saju', 'details'); fold.setAttribute('data-block', 'fold');
        rest = line('', '', 'div');
        if (!past) liveFold = fold;
        fold.appendChild(line(copy('fold.more'), '', 'summary')); fold.appendChild(rest); result.appendChild(fold);
      }
      return rest;
    };
    for (const name of model.order) {
      if (name === 'unchanged') continue; // Shares the box of "why".
      if (CHART_BLOCKS.includes(name)) {
        // On the month-and-year day the three bars already stand in the first chart's place.
        if (name === 'span' && daily.charts?.basis === 'monthYear') continue;
        const block = chartBlock(name, side);
        if (block) place(name).appendChild(block);
        continue;
      }
      const block = line('', name === 'cards' ? 'v2-talk__cards' : 'v2-talk__block', 'div'); block.setAttribute('data-block', name);
      if (name === 'cards') {
        for (const [index, card] of reading.cards.entries()) {
          const item = line('', '', 'div');
          item.appendChild(line(copy(POSITION_COPY[index])));
          item.appendChild(cardImage(card.cardId, card.cardName, card.reversed));
          item.appendChild(line(card.cardName, '', 'b'));
          item.appendChild(line(t(card.reversed ? 'v2steps.rc41.reversed' : 'v2steps.rc41.upright'), '', 'small'));
          block.appendChild(item);
        }
      } else if (name === 'why') {
        for (const part of ['why', 'unchanged']) {
          if (text[part] === null) continue;
          const row = line('');
          row.appendChild(line(`${t(LABEL_KEYS[part])}: `, '', 'b')); row.appendChild(line(text[part], '', 'span'));
          block.appendChild(row);
        }
      } else if (name === 'answer' && !model.noScore) {
        // The moon stands beside the big answer; its face follows the saju verdict.
        block.className = `${block.className} v2-talk__scene`;
        block.appendChild(Mascot({ kind: 'moon', size: 88, face: model.face ?? undefined }));
        const words = line('', '', 'div');
        words.appendChild(line(t(round.topic ? 'v2talk.answer' : 'v2talk.answerDay'), 't-h2', 'h2'));
        words.appendChild(line(text.answer));
        if (model.noVerdict && has(model.noVerdict)) words.appendChild(line(copy(model.noVerdict), 'v2-talk__no-verdict'));
        block.appendChild(words);
      } else {
        const label = name === 'answer' && !round.topic ?'v2talk.answerDay' : LABEL_KEYS[name];
        if (label) block.appendChild(line(t(label), 't-h2', 'h2'));
        if (name === 'timeline' && noScore) emptyScores(block);
        else if (name === 'timeline') block.appendChild(chart(birthless ? talkRules(round, daily) : model));
        else if (name === 'todo') todoList(block, round, !model.noScore);
        else block.appendChild(line(text[name]));
      }
      place(name).appendChild(block);
      if (name === 'cards') tones(result, model.tone);
      if (name === 'answer') tool?.talk?.settle?.();
      if (name === 'answer' && (tool?.talk ? tool.talk.opened() : todayToolOpened(record(), tool?.id))) {
        const toolLine = line(tool.words?.line() || (birthless
          ? `${rc41Text('v2steps.rc41.diceResult', { animal: diceAnimal(tool.reaction.branch) })} ${todayToolSignal(tool.reaction)}`
          : copy('tool.result', { tool: todayToolName(tool.id), signal: todayToolSignal(tool.reaction) })), 'v2-talk__tool-line');
        toolLine.setAttribute('data-block', 'tool'); result.appendChild(toolLine);
      }
    }
    if (past) {
      // Readable by screen readers, takes no input.
      result.querySelectorAll?.('button, input, select, textarea').forEach(control => { control.disabled = true; });
      history.appendChild(result);
      for (const entry of (extras && round.back) || []) { mine(extras.say(`back.${entry.k}`)); bubble(backAnswer(entry, round, model)); }
      return;
    }
    // The end of the today result: later additions go after the drawer.
    const drawer = extras?.drawer({ opened: state.drawer === true, onOpen: () => { state.drawer = true; persist(); } });
    if (drawer) result.appendChild(drawer);
    active.appendChild(result);
    // Each chart plays once: a repaint of the same round shows the ones that already played as drawn.
    result.querySelectorAll?.('[data-block="timeline"], [data-chart]').forEach(block => {
      const key = `${(state.past || []).length}:${block.getAttribute('data-block')}`;
      block.setAttribute('data-motion-key', key);
      if (!played.has(key)) animateCharts(block);
    });
    extras?.askBack({ parent: active, asked: state.back || [], answer: entry => backAnswer(entry, state, model),
      onAsk: k => {
        const entry = k === 'how' ? { k, i: state.todo } : { k };
        state.back = [...(state.back || []), entry]; persist();
        return entry;
      } });
    const seen = reading ? onSeen?.(reading.final) : null;
    if (seen) active.appendChild(seen);
    for (const node of resultExtras?.(reading.final) || []) active.appendChild(node);
    active.appendChild(button(t('v2talk.again'), () => {
      const { topic, slot, size, todo, skippedAt, back } = state;
      track(EVENTS.TODAY_TALK_START);
      advance('topic', { again: true, topic: null, slot: null, size: null, todo: null, skippedAt: null, scoreless: undefined,
        back: undefined, past: [...(state.past || []), { topic, slot, size, todo, skippedAt, back }] });
    }, 'btn btn--line v2-talk__again'));
    // Starts the questions over with an empty conversation; today's three cards stay.
    if (!birthless) active.appendChild(button(t('v2talk.restart'), () => {
      track(EVENTS.TODAY_TALK_START);
      played.clear();
      active.querySelectorAll?.('[data-motion-key]').forEach(block => block.removeAttribute('data-motion-key'));
      advance('topic', { again: true, topic: null, slot: null, size: null, todo: null, skippedAt: null, past: [],
        asked: undefined, guess: undefined, back: undefined, shuffled: false, picked: false, auto: false, cutRead: false, direct: false });
    }, 'btn btn--text v2-talk__restart'));
    const home = line(t('common.goHome'), 'v2-step__home-link v2-talk__home', 'a'); home.setAttribute('href', '#/'); active.appendChild(home);
  }
  // Offered on the shuffle and on the fan. What is already chosen stays; the rest is filled in fan order.
  function autoButton(chosen = []) {
    return button(t('v2talk.openForMe'), () => {
      track(EVENTS.TODAY_TALK_SKIP);
      ensurePicks(chosen); advance('result', { card: 0, staged: null, auto: true, direct: true });
    }, 'btn btn--text v2-talk__auto');
  }
  function shuffleStep() {
    let taps = 0;
    const pile = button('', () => {
      taps += 1;
      Array.from(pile.children).forEach((card, i) => {
        const k = (i * 7 + taps * 5) % 12;
        card.style.transform = `translate(${k * 8 - 44}px,${((k * 5) % 12) * 6 - 32}px) rotate(${k * 9 - 50}deg)`;
      });
      if (taps > 1) hint.textContent = copy('shuffle.enough');
      else if (state.topic) hint.textContent = copy('shuffle.think', { topic: topicWord(state.topic) });
      done.disabled = false;
    }, 'v2-talk__pile');
    pile.setAttribute('aria-label', t('v2talk.shuffle'));
    for (let i = 0; i < 12; i += 1) pile.appendChild(line('', '', 'i'));
    const hint = line(t('v2talk.shuffle'), 'v2-talk__hint'); hint.setAttribute('aria-live', 'polite');
    const done = button(copy('shuffle.done'), () => {
      advance('pick', { shuffled: true });
      active.animate?.([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 350 });
    }, 'btn btn--primary v2-talk__shuffled');
    done.disabled = true;
    active.appendChild(pile); active.appendChild(hint); active.appendChild(done);
    active.appendChild(autoButton());
  }
  // All seven stay in one fan. Cards can be taken back until the three are confirmed.
  function pickStep(current, turn) {
    // Cards already stored (from the earlier screen) stay chosen.
    const fixed = current.selection?.slots || [];
    const chosen = [...fixed, ...(state.staged || []).filter(slot => !fixed.includes(slot))].slice(0, 3);
    const fan = line('', 'rc41-seven', 'div');
    fan.setAttribute('role', 'group'); fan.setAttribute('aria-label', t('v2steps.rc41.deckLabel'));
    const legend = line('', 'v2-talk__legend', 'div'); legend.setAttribute('role', 'status');
    const cards = [];
    const show = () => {
      for (const { card, number, slot } of cards) {
        const at = chosen.indexOf(slot);
        card.setAttribute('aria-pressed', String(at >= 0));
        number.textContent = at >= 0 ? String(at + 1) : '';
      }
      clear(legend);
      if (!chosen.length) legend.appendChild(line(copy('pick.legend')));
      chosen.forEach((_, i) => {
        const item = line('', '', 'span');
        item.appendChild(line(String(i + 1), '', 'b')); item.appendChild(line(copy(POSITION_COPY[i]), '', 'span'));
        legend.appendChild(item);
      });
      done.disabled = chosen.length !== 3;
    };
    const done = button(copy('pick.done'), () => {
      if (turn !== revision) return;
      let picked = record();
      for (const slot of chosen) if (!picked.picks) picked = appendTodayPick(person, when, slot);
      if (picked.picks) advance('read', { card: 0, staged: null, picked: true });
    }, 'btn btn--primary v2-talk__picked');
    for (let slot = 0; slot < 7; slot += 1) {
      const card = button('', () => {
        if (turn !== revision) return;
        const at = chosen.indexOf(slot);
        if (at >= 0) { if (at < fixed.length) return; chosen.splice(at, 1); }
        else if (chosen.length < 3) chosen.push(slot);
        else return;
        state.staged = [...chosen]; persist(); show();
      }, 'rc41-pick');
      card.setAttribute('data-slot', String(slot)); card.setAttribute('aria-label', rc41Text('v2steps.rc41.back', { n: slot + 1 }));
      const back = cardBack(); back.setAttribute('aria-hidden', 'true');
      const number = line('', 'rc41-back-number', 'span'); back.appendChild(number); card.appendChild(back);
      fan.appendChild(card); cards.push({ card, number, slot });
    }
    active.appendChild(fan); active.appendChild(legend); active.appendChild(done);
    active.appendChild(autoButton(chosen));
    show();
  }
  const passed = (step, question) => STEP_ORDER.indexOf(step) > STEP_ORDER.indexOf(question);
  // The questions of one round as they were answered. "See now" ends them where it was pressed.
  function said(round, step, first) {
    const cut = round.skippedAt;
    const model = talkRules({ ...round, tone: state.tone }, worded());
    if (round.topic) { bubble(topicQuestion(first)); mine(rc41Text('v2talk.topicReply', { topic: t(TOPIC_KEYS[round.topic]) })); bubble(copy(`echo.${round.topic}`)); }
    if (round.slot) { bubble(t('v2talk.whenQuestion')); mine(rc41Text('v2talk.whenReply', { slot: slotName(round.slot) })); bubble(copy(birthless ? 'nobirth.slot' : `slot.${model.level}`, { slot: slotName(round.slot) })); }
    if (['topic', 'when', 'size'].includes(cut)) { bubble(cut === 'topic' ? topicQuestion(first) : t(PROMPT_KEYS[cut])); mine(t('v2talk.seeNow')); }
    else if (passed(step, 'size')) {
      const level = sizeLevel(round.size);
      bubble(t('v2talk.sizeQuestion')); mine(level ? sizeSay(round.size) : t('v2talk.sizeSkipReply'));
      if (has('sizeEcho.none')) bubble(level ? [copy(`sizeEcho.${level}`), model.band && copy(`sizeDay.${model.band}`)].filter(Boolean).join(' ') : copy('sizeEcho.none'));
    }
  }
  // The tool, shuffle and pick turns happen once, in the first round.
  function handled(round, step) {
    const cut = round.skippedAt;
    // "See now" on a question jumps to the cards: the tool and the shuffle never appeared.
    const jumped = ['topic', 'when', 'size'].includes(cut);
    const opened = tool?.talk ? tool.talk.opened() : todayToolOpened(record(), tool?.id);
    if (!jumped && passed(step, 'tool')) {
      bubble(toolAsk());
      if (opened && tool.talk) tool.talk.past(history);
      else if (opened) {
        // The opened tool stays on the screen, showing what it showed.
        const host = line('', 'v2-talk__tool', 'div'); host.setAttribute('inert', ''); history.appendChild(host);
        host.appendChild(toolEcho(round));
        tool.mount(host, () => {}).react.hidden = true;
        toolReply(tool.reaction).forEach(text => bubble(text));
      }
      if (cut === 'tool') { mine(t('v2talk.seeNow')); return; }
      mine(copy(!opened ? 'tool.skip' : birthless ? 'nobirth.toolContinue' : 'tool.continue'));
    }
    if (cut === 'shuffle') { bubble(t('v2talk.shuffleQuestion')); mine(t('v2talk.seeNow')); }
    else if (cut === 'pick') {
      if (state.shuffled) { bubble(t('v2talk.shuffleQuestion')); mine(copy('shuffle.done')); }
      bubble(t('v2talk.pickQuestion')); mine(t('v2talk.seeNow'));
    } else if (state.shuffled && passed(step, 'shuffle')) { bubble(t('v2talk.shuffleQuestion')); mine(copy('shuffle.done')); }
    if (passed(step, 'pick') && (state.picked || state.auto)) {
      // Opened from the shuffle: the fan was never shown.
      bubble(t(state.auto && !state.shuffled && !cut ? 'v2talk.shuffleQuestion' : 'v2talk.pickQuestion'));
      mine(state.auto ? autoSay() : copy('pick.done'));
      if (state.auto && has('auto.done')) bubble(copy('auto.done'));
    }
  }
  // Card turns already opened: all three on the result, unless "see now" cut them short.
  function turned(step) {
    if (!reading || !['read', 'result'].includes(step) || (step === 'result' && state.direct)) return;
    const count = step === 'result' && !state.cutRead ? 3 : state.card;
    bubble(copy('card.intro'));
    for (let index = 0; index < count; index += 1) {
      const { reader, part } = cardTurn(index, { animate: false, onNext: () => {}, onReady: () => {} });
      reader.removeChild(part('rc41-next-card'));
      history.appendChild(reader);
      mine(copy(index === 2 ? 'card.resultReply' : 'card.nextReply'));
    }
    if (step === 'result' && !state.cutRead) bubble(copy((state.past?.[0] ?? state).topic ? 'card.allOpen' : 'card.allOpenDay'));
    if (step === 'result' && state.cutRead) mine(t('v2talk.seeNow'));
  }
  function cardTurn(index, options) {
    // The first card asks for a guess before it is turned; a turned talk replays what was guessed.
    const guessing = !!extras && index === 0 && (options.animate || !!state.guess);
    if (guessing && !state.guess) { state.guess = 'none'; persist(); }
    const chosen = () => ['good', 'bad'].includes(state.guess);
    let calls = 0;
    let slot = null;
    const picked = () => {
      clear(slot); slot.className = 'v2-talk__said';
      slot.appendChild(line(extras.say(`guess.${state.guess}`), 'v2-talk__me'));
      bubble(extras.say('guess.turn'), slot);
    };
    // The reader speaks twice: its prompt, then the card's meaning.
    const say = !guessing ? bubble : (text, parent) => {
      calls += 1;
      if (calls > 1) {
        if (chosen()) bubble(extras.say(`guess.${state.guess}Say`), parent);
        return bubble(text, parent);
      }
      const node = bubble(extras.say('guess.ask'), parent);
      if (chosen()) { slot = line('', '', 'div'); parent.appendChild(slot); picked(); }
      else if (options.animate) {
        slot = extras.guessButtons(answer => {
          state.guess = answer; persist(); picked();
          Array.from(parent.children).find(child => String(child.className).split(' ').includes('rc41-flip'))?.focus?.();
        });
        parent.appendChild(slot);
      }
      return node;
    };
    const reader = readingView(reading.cards, index, { ...options, tap: { say, copy, position: copy(POSITION_COPY[index]) } });
    // Card and name share one tinted frame, under this talk's own position name.
    const part = cls => Array.from(reader.children).find(node => String(node.className).split(' ').includes(cls));
    part('rc41-read-title').textContent = copy(POSITION_COPY[index]);
    const name = part('rc41-name'); reader.removeChild(name); part('rc41-flip').appendChild(name);
    if (guessing && options.animate) {
      const flip = part('rc41-flip'); flip.setAttribute('data-guess', '');
      // Turned without a guess: the two choices leave.
      flip.addEventListener('click', () => { if (slot && !chosen()) { clear(slot); slot.hidden = true; } });
    }
    return { reader, part };
  }
  // Season and yut days: the approved pages give one ask and one echo sentence, so no daily rewording.
  const dayTool = () => tool.id === 'yut' || SEASON_TOOLS.includes(tool.id);
  function toolEcho(round) {
    return line(copy(round.topic ? 'tool.echo' : 'tool.echoDay', { topic: round.topic ? topicWord(round.topic) : '' }, dayTool()), 'v2-talk__tool-echo');
  }
  function toolAsk() { return tool.words ? tool.words.ask() : birthless ? copy('nobirth.toolAsk') : copy('tool.handover', { tool: todayToolName(tool.id) }, dayTool()); }
  // One bubble with a birth date; three without it (the face, what to try, why there is no verdict).
  function toolReply(reaction) {
    if (tool.words) return tool.words.reply(birthless, copy);
    if (birthless) {
      return [`${rc41Text('v2steps.rc41.diceResult', { animal: diceAnimal(reaction.branch) })} ${copy('tool.diceFixed')}`,
        `${copy('nobirth.toolTry')} ${todayToolSignal(reaction)}`, copy('nobirth.toolLater')];
    }
    const parts = [];
    if (tool.id === 'dice') parts.push(rc41Text('v2steps.rc41.diceResult', { animal: diceAnimal(reaction.branch) }), copy('tool.diceFixed'));
    if (todayToolSignal(reaction) !== reaction.interp) parts.push(copy('tool.signal', { signal: todayToolSignal(reaction) }));
    parts.push(reaction.interp);
    return [parts.join(' ')];
  }
  // Everything said before the current step, rebuilt from the saved state (also after a reload).
  function conversation(step) {
    const current = record();
    const rounds = [...(state.past || []), state];
    const first = talkRules(rounds[0], worded());
    const greeting = extras?.greeting();
    if (greeting) bubble(greeting);
    bubble(copy(first.opening, first.best ? { slot: slotName(first.best) } : {}));
    if (state.asked) {
      const { answer, topic, index, card } = state.asked;
      const todo = card ? cardPack?.cards[card]?.todo[index] : copy(`todo.${topic}.${index + 1}`);
      if (todo) { bubble(copy('ask.question', { todo })); mine(t(ASK_KEYS[answer])); bubble(copy(`ask.${answer}`)); }
    } else if (!current.picks && step === 'topic' && !state.again) askAboutTodo();
    rounds.forEach((round, i) => {
      const live = i === rounds.length - 1;
      if (i) { mine(t('v2talk.again')); bubble(copy('again.intro')); }
      else if (state.again && live) bubble(copy('again.intro'));
      const at = live ? step : 'result';
      said(round, at, !i);
      // A later round keeps the cards of the first one.
      if (!i && !(state.again && live)) { handled(round, at); turned(at); }
      // Read again: an answered question stays where it was asked and is not repeated below.
      if (!i && !live && state.eve) eveningAsk(history);
      if (!live) result(talkRules({ ...round, tone: state.tone }, worded(), reading?.agree || 'open'), round, true);
    });
  }
  const played = new Set();
  // How many history nodes the last paint showed: only later ones pop.
  let shown = 0;
  function paint(focus = false, arriving = false) {
    const turn = ++revision;
    let focusTarget = null;
    let prompt = null;
    // A chart with no paused animation left has played (or never had one).
    active.querySelectorAll?.('[data-motion-key]').forEach(block => {
      if (block.getAnimations && !block.getAnimations({ subtree: true }).some(a => a.playState === 'paused')) played.add(block.getAttribute('data-motion-key'));
    });
    clear(history); clear(active);
    root.setAttribute('data-talk-step', state.step);
    // While picking cards the lower "open for me" button does this job.
    skip.hidden = state.step === 'result' || state.step === 'pick';
    birthless = noScore || (state.scoreless === true && state.step === 'result');
    const seven = birthless;
    [...dots.children].forEach((dot, i) => {
      dot.hidden = i === 6 && !seven;
      dot.setAttribute('data-on', String(i < ((seven ? DOTS_SEVEN : DOTS)[state.step] || 1)));
    });
    if (state.step === 'legacy') { legacy(); return; }
    const current = record();
    if (current.picks) reading = getReading(current.picks);
    const model = talkRules(state, worded(), reading?.agree || 'open');
    conversation(state.step);
    // The mock's waits: my answer at once, the reply 420ms on, the next question and its controls 500ms after that.
    let wait = 0;
    const arrive = (node, delay) => { node.setAttribute('data-new', ''); node.setAttribute('style', `--d:${delay}ms`); };
    // From the newest answer on: the question before it was already on screen.
    if (arriving) [...history.children].slice(shown).forEach(node => {
      if (node.className === 'v2-talk__me') { arrive(node, 0); wait = 420; }
      else if (wait && node.className === 'v2-talk__bubble') { arrive(node, wait); wait += 500; }
    });
    shown = history.children.length;
    // Seeing the result completes today, the same mark the earlier screen leaves.
    if (state.step === 'result') {
      if (noScore && !state.scoreless) { state.scoreless = true; persist(); }
      setScene('today', when, { progress: { step: 4 } }, null, self);
      if (birthless && !noScore) bubble(copy('filled.hello'), active);
      if (!state.past?.length) eveningAsk();
      result(model);
    }
    else {
      // From the second card on, the card question is already part of the conversation above.
      if (state.step !== 'tool' && state.step !== 'read') prompt = bubble(state.step === 'topic' ? topicQuestion(!state.past?.length) : t(PROMPT_KEYS[state.step]), active);
      if (state.step === 'topic') {
        const choices = line('', 'v2-talk__topics', 'div');
        for (const topic of TALK_TOPICS) {
          const choice = button('', () => advance('when', { topic }), ''); choice.setAttribute('data-topic', topic);
          choice.appendChild(art(TOPIC_ART[topic]));
          choice.appendChild(line(copy(`tile.${topic}.name`), '', 'b'));
          choice.appendChild(line(copy(`tile.${topic}.sub`), '', 'small'));
          choices.appendChild(choice);
        }
        active.appendChild(choices);
      }
      if (state.step === 'when') {
        const strip = line('', 'v2-talk__strip', 'div');
        for (const item of daily.timeline) {
          const choice = button('', () => advance('size', { slot: item.slot }), ''); choice.setAttribute('data-slot', item.slot);
          choice.appendChild(art(SLOT_ART[item.slot]));
          choice.appendChild(line(slotName(item.slot), '', 'b'));
          choice.appendChild(line(copy(`band.${item.slot}.sub`), '', 'small'));
          strip.appendChild(choice);
        }
        active.appendChild(strip);
      }
      if (state.step === 'size') {
        const input = document.createElement('input'); input.type = 'range'; input.min = '1'; input.max = '5'; input.step = '1';
        input.value = String(state.size ?? 3); input.className = 'v2-talk__size'; input.setAttribute('aria-label', t('v2talk.sizeQuestion'));
        const value = line(sizeSay(input.value)); value.setAttribute('aria-live', 'polite');
        input.addEventListener('input', () => { state.size = Number(input.value); persist(); value.textContent = sizeSay(state.size); });
        const ends = line('', 'v2-talk__ends', 'div');
        for (const key of ['scale.low', 'scale.mid', 'scale.high']) ends.appendChild(line(copy(key), '', 'span'));
        const card = line('', 'v2-talk__sizecard', 'div');
        card.appendChild(value); card.appendChild(input); card.appendChild(ends); active.appendChild(card);
        const row = line('', 'v2-talk__row', 'div');
        row.appendChild(button(t('v2talk.skipSize'), () => { track(EVENTS.TODAY_TALK_SKIP); advance(state.again ? 'result' : 'tool', { size: null }); },'btn btn--line v2-talk__skip-size'));
        row.appendChild(button(t('v2talk.continue'), () => advance(state.again ? 'result' : 'tool', { size: Number(input.value) }), 'btn btn--primary'));
        active.appendChild(row);
      }
      // A tool with its own questions and answer (web/p1Tools.js) takes the whole step.
      if (state.step === 'tool' && tool.talk) {
        bubble(toolAsk(), active);
        tool.talk.live({ parent: active, say: text => bubble(text, active), art: topic => art(TOPIC_ART[topic]), stale: () => turn !== revision,
          passText: copy('tool.skip'), nextText: copy('tool.continue'),
          skip: () => { track(EVENTS.TODAY_TALK_SKIP); advance('shuffle'); }, done: () => advance('shuffle') });
      }
      if (state.step === 'tool' && !tool.talk) {
        bubble(toolAsk(), active);
        const host = line('', 'v2-talk__tool', 'div'); active.appendChild(host);
        focusTarget = host;
        host.appendChild(toolEcho(state));
        const pass = button(copy('tool.skip'), () => { track(EVENTS.TODAY_TALK_SKIP); advance('shuffle'); },'btn btn--text v2-talk__skip-tool');
        let mounted;
        let opened = false;
        const onOpened = reaction => {
          if (turn !== revision || opened) return;
          opened = true; pass.hidden = true;
          if (mounted) mounted.react.hidden = true;
          const replies = toolReply(reaction).map(text => bubble(text, active));
          replies[0].setAttribute('data-tool-reaction', tool.id); replies[0].setAttribute('role', 'status');
          // Keep the continuation after the reply when an asynchronous animation finishes.
          // Approved mocks 12/22 and 12/24 sound page: the button comes with the reply.
          if (mounted) { active.removeChild(mounted.toNext); active.appendChild(mounted.toNext); mounted.toNext.hidden = false; }
          // The pressed tool button is hidden now: keep keyboard users on the next step.
          if (mounted && document.activeElement === document.body) mounted.toNext.focus({ preventScroll: true });
        };
        mounted = tool.mount(host, onOpened);
        mounted.react.hidden = true;
        host.appendChild(pass);
        mounted.toNext.textContent = copy(birthless ? 'nobirth.toolContinue' : 'tool.continue');
        mounted.toNext.className = 'btn btn--primary v2-talk__tool-next';
        mounted.toNext.addEventListener('click', () => { if (turn === revision && opened) advance('shuffle'); });
        active.appendChild(mounted.toNext);
      }
      if (state.step === 'shuffle') {
        shuffleStep();
        // The page offers another tool again once the tool is left, by its answer or past it.
        tool.talk?.offer({ parent: active, stale: () => turn !== revision, pick: () => advance('tool') });
      }
      if (state.step === 'pick') pickStep(current, turn);
      if (state.step === 'read') {
        const done = button(t('v2talk.showResult'), () => advance('result'), 'btn btn--primary v2-talk__done'); done.hidden = true;
        const { reader, part } = cardTurn(state.card, {
          animate: true,
          onNext: () => { if (turn === revision) advance('read', { card: state.card + 1 }); },
          onReady: () => { if (turn === revision && state.card === 2) done.hidden = false; },
        });
        prompt = part('rc41-prompt');
        active.appendChild(reader);
        active.appendChild(done);
      }
    }
    if (state.step !== 'result' && (arriving || ['topic', 'when', 'size', 'tool'].includes(state.step))) {
      // The card reader takes its turn part by part, so its question stays focusable.
      const parts = [...active.children].flatMap(node => String(node.className).startsWith('rc41-reader') ? [...node.children] : [node]);
      // A hidden button is left alone: it would wait its turn again when it is shown.
      parts.forEach(node => { if (!node.hidden) arrive(node, wait); });
    }
    if (focus) {
      // A widget still waiting its turn cannot take focus: the tool's question takes it, as in the other steps.
      const heading = prompt || (arriving && state.step === 'tool' && [...active.children].find(node => node.className === 'v2-talk__bubble'))
        || active.querySelector('.t-h2') || focusTarget;
      if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true }); heading.scrollIntoView?.({ block: 'start' }); }
    }
  }
  async function load(retried) {
    clear(active); active.appendChild(line(t('v2talk.loading')));
    if (state.step === 'legacy') { legacy(); return; }
    try {
      // The day's numbers were built from a pack that did not arrive: build them again.
      if (retried === true && !daily?.timeline?.length) daily = await reloadDaily?.();
      if (!daily?.timeline?.length) throw new Error('talk: daily unavailable');
      let added;
      // The additions are fetched only with the flag on, beside the packs.
      let wordings;
      [pack, cardPack, added, wordings] = await Promise.all([loadTalkPack(getLanguage()), loadTalkCardsPack(getLanguage()),
        // Without them (module or words missing) the talk opens as it is with the flag off.
        extrasOn ? import('./v2-today-extras.js').then(async parts => ({ parts, words: await parts.loadExtrasPack() })).catch(() => null) : null,
        loadWordingsPack()]);
      if (!pack || (getLanguage() !== 'vi' && !cardPack)) throw new Error('talk: pack unavailable');
      // The day picks one of the wordings of a sentence; without the list the talk reads its base sentences.
      const rows = rowsOf(wordings, WORDING_GROUPS.today);
      approvedPack = pack;
      pack = withDayWordings(pack, when, rows);
      if (added?.words) added = { ...added, words: withDayWordings(added.words, when, rows) };
      if (root.hidden || root.isConnected === false) return;   // left for the earlier screen, or for another one
      if (added?.words && !extras) {
        style.textContent = STYLES + added.parts.STYLES;
        extras = added.parts.createExtras({ pack: added.words, person, when, self, todo: readTalkTodo(), resultShown: state.step === 'result',
          ui: { line, button, bubble } });
      }
      paint();
      if (!saved.talk && state.step === 'topic') track(EVENTS.TODAY_TALK_START);
      // A reopened talk starts where it stopped; the earlier turns are above.
      if (state.step !== 'topic') active.children[0]?.scrollIntoView?.({ block: 'start' });
    } catch {
      if (root.hidden || root.isConnected === false) return;
      clear(active); const message = line(t('v2talk.unavailable')); message.setAttribute('role', 'status'); active.appendChild(message);
      active.appendChild(button(t('common.retry'), () => load(true)));
    }
  }
  load();
  return root;
}
