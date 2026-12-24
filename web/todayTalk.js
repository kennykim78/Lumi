// Presentation rules only. The supplied daily result and card judgment are never changed.
import { toBand } from '../engine/score.js';
import { dayNumber } from '../engine/element.js';
import { personalDayNumber } from '../engine/numerology.js';
import { signElement, starSign } from '../engine/starsign.js';
import { resultBasis } from './resultBasis.js';

export const TALK_TONES = Object.freeze(['gentle', 'honest', 'short']);
export const TALK_TOPICS = Object.freeze(['people', 'work', 'money', 'body', 'rest']);
export const TALK_STEPS = Object.freeze(['topic', 'when', 'size', 'tool', 'shuffle', 'pick', 'read', 'result', 'legacy']);
const ORDERS = Object.freeze({
  gentle: ['cards', 'answer', 'reason', 'size', 'obstacle', 'timeline', 'todo', 'why', 'unchanged', 'last'],
  honest: ['cards', 'answer', 'obstacle', 'reason', 'timeline', 'size', 'todo', 'why', 'unchanged', 'last'],
  short: ['cards', 'answer', 'todo', 'timeline', 'reason', 'obstacle', 'size', 'why', 'unchanged', 'last'],
});
// With a birth date (approved mock 2026-12-23_result-today) every tone shows one order and one fold.
const SAJU_ORDER = Object.freeze(['cards', 'answer', 'basis', 'week', 'timeline', 'obstacle', 'why', 'unchanged', 'todo', 'reason', 'span', 'size', 'last']);
const SAJU_FOLDED = Object.freeze(['reason', 'span', 'size']);
// Good and smooth read as good, caution and hard as caution; the face follows the same word.
const MOOD = Object.freeze({ good: 'good', smooth: 'good', neutral: 'mid', caution: 'caution', hard: 'caution' });
const FACE = Object.freeze({ good: 'good', mid: 'normal', caution: 'caution' });

// Blocks the short tone keeps behind one "read the rest" fold.
export const TALK_FOLDED = Object.freeze({
  gentle: Object.freeze([]), honest: Object.freeze([]), short: Object.freeze(['reason', 'obstacle', 'size']),
});

export function sizeLevel(size) {
  if (size === null || size === undefined) return null;
  if (!Number.isInteger(size) || size < 1 || size > 5) throw new TypeError('talk: invalid size');
  return size <= 2 ? 'small' : size === 3 ? 'medium' : 'large';
}

export function talkRules(answers, daily, agree = 'open') {
  if (daily?.noScore) return noScoreRules(answers, daily);
  if (!daily || !Number.isFinite(daily.scores?.overall) || !daily.timeline?.length) {
    throw new TypeError('talk: daily numbers and timeline required');
  }
  // daily.favor is the engine's today.favor; null means the saju gives no verdict.
  if (daily.favor === undefined) throw new TypeError('talk: daily favor required');
  if (daily.favor && !MOOD[daily.favor.band]) throw new TypeError(`talk: unknown favor band ${daily.favor.band}`);
  const mood = daily.favor ? MOOD[daily.favor.band] : null;
  if (!['align', 'cross', 'open'].includes(agree)) throw new TypeError('talk: invalid agreement');
  const tone = TALK_TONES.includes(answers.tone) ? answers.tone : 'gentle';
  const topic = TALK_TOPICS.includes(answers.topic) ? answers.topic : null;
  const band = toBand(daily.scores.overall);
  const best = daily.timeline.reduce((a, b) => b.score > a.score ? b : a);
  const chosen = daily.timeline.find(item => item.slot === answers.slot) || null;
  const level = toBand(chosen ? chosen.score : daily.scores.overall);
  const size = sizeLevel(answers.size);
  return {
    tone, band, level, best: best.slot, chosen: chosen?.slot ?? null,
    opening: `opening.${band}`,
    // No verdict: the advice-only sentences of the birthless result, never a "normal day" one.
    answer: topic ? `answer.${topic}.${mood ?? 'mid'}` : mood ? `day.${mood}` : 'nobirth.day',
    face: mood ? FACE[mood] : null,
    // Said beside the answer, so a missing verdict is never read as a normal day.
    noVerdict: mood ? null : 'noVerdict',
    obstacle: topic ? `obstacle.${topic}.${band}` : 'obstacle.none',
    join: `join.${agree}`,
    size: size ? `size.${size}.${level}` : 'size.none',
    why: 'why.saju', unchanged: 'unchanged', last: `last.${tone}`,
    order: [...SAJU_ORDER], folded: SAJU_FOLDED,
  };
}

/**
 * What the charts of a birth-date result read. Engine outputs only; a missing verdict stays null.
 * @param {object} trace judgeToday for `when`
 * @param {Array<{date:string, favor:object|null}>} week the day itself and the six after it
 */
export function todayChartData(birth, when, trace, week) {
  const sign = starSign(birth);
  return {
    basis: resultBasis(when, 'today'),
    day: trace.today.favor, month: trace.flow.month.favor, year: trace.flow.year.favor,
    week: week.map(({ date, favor }) => ({ date, value: favor?.value ?? null, weekday: (dayNumber(date) + 3) % 7 })), // 0 = Sunday
    counts: trace.natal.elements?.counts ?? null,
    number: personalDayNumber(birth, when),
    sign, signElement: signElement(sign),
  };
}

// Kenny 12/24, approved-mocks/2026-12-24-todo-tags.html: one tag per to-do, both tables as written.
const tags = (words, ids) => Object.freeze(Object.fromEntries(words.split(' ').map((tag, i) => [ids[i], tag])));
/** Table 1: the first to-do of each card. */
export const CARD_TODO_TAGS = tags(
  'start start check start check check check start less check check check keep less keep less check start check start keep keep',
  ['fool', 'magician', 'high_priestess', 'empress', 'emperor', 'hierophant', 'lovers', 'chariot', 'strength', 'hermit', 'wheel',
    'justice', 'hanged_man', 'death', 'temperance', 'devil', 'tower', 'star', 'moon', 'sun', 'judgement', 'world']);
/** Table 2: the topic to-dos `todo.<topic>.<n>`. */
export const TOPIC_TODO_TAGS = tags(
  'check keep keep start keep keep check less check start start less less start less start start keep',
  ['people', 'work', 'money', 'body', 'rest', 'none'].flatMap(topic => [1, 2, 3].map(n => `${topic}.${n}`)));

/** Start and keep-going read the helpful side first; cut-down and check read the side to mind first. */
export function todoSide(tag) {
  return tag === 'less' || tag === 'check' ? 'care' : 'help';
}

/**
 * The sentence under a chart. The approved mock wrote one for one set of values, so it is shown only when
 * it is literally true for the data; every other case has no sentence (null).
 * @param {string} id chart id
 * @param {ReturnType<typeof todayChartData>} data
 * @param {'help'|'care'} [side] which side the sentence says first; the facts are the same
 * @returns {{key:string, values:object}|null}
 */
export function chartSentence(id, data, side = 'help') {
  const said = (key, values = {}) => ({ key: side === 'care' ? `${key}.care` : key, values });
  if (id === 'saju') {
    // "Helpful and worrying are the same size, they add to 0, so today is normal."
    const { day } = data;
    const equal = day?.why.stemValue && day.why.stemValue + day.why.branchValue === 0;
    return equal && day.value === 0 && day.band === 'neutral' ? said('chart.saju.say') : null;
  }
  if (id === 'week') {
    // "One day has the most helpful, one day the most worrying": each must be a single day.
    const values = data.week.map(day => day.value);
    if (!values.every(Number.isFinite)) return null;
    const only = (value) => values.filter(other => other === value).length === 1;
    const high = Math.max(...values), low = Math.min(...values);
    if (!(high > 0 && low < 0 && only(high) && only(low))) return null;
    const dayNumberOf = value => String(Number(data.week[values.indexOf(value)].date.slice(8)));
    return said('chart.week.say', { good: dayNumberOf(high), care: dayNumberOf(low) });
  }
  if (id === 'span' || id === 'monthYear') {
    // "This year as a whole is rather smooth; be a little careful this month."
    return data.year?.band === 'smooth' && data.month?.band === 'caution' ? said('chart.span.say') : null;
  }
  return null;
}

/** One thing to try is shown; which of the card's three is not decided yet, so it is the first. */
export function todayTodo(labels) {
  return labels[0];
}

/** No birth date: same conversation, and no sentence or key that claims a score. */
function noScoreRules(answers, daily) {
  const tone = TALK_TONES.includes(answers.tone) ? answers.tone : 'gentle';
  const topic = TALK_TOPICS.includes(answers.topic) ? answers.topic : null;
  const size = sizeLevel(answers.size);
  return {
    noScore: true, tone, band: null, level: null, best: null,
    chosen: daily.timeline.find(item => item.slot === answers.slot)?.slot ?? null,
    opening: 'nobirth.opening',
    // The .mid answer and obstacle sentences give advice only; they mention no score.
    answer: topic ? `answer.${topic}.mid` : 'nobirth.day',
    obstacle: topic ? `obstacle.${topic}.mid` : 'obstacle.none',
    join: 'join.open',
    size: size ? `nobirth.size.${size}` : 'nobirth.sizeNone',
    why: 'why', unchanged: 'nobirth.unchanged', last: `last.${tone}`,
    order: [...ORDERS[tone]], folded: TALK_FOLDED[tone],
  };
}

/** The question at which "see now" was pressed, if it was. */
function saidSoFar(state) {
  return ['topic', 'when', 'size', 'tool', 'shuffle', 'pick'].includes(state.skippedAt) ? { skippedAt: state.skippedAt } : {};
}

/** What the talk additions remember inside the day's record; absent unless they ran. */
const BACK_KEYS = ['why', 'how', 'must'];
function askedBack(state) {
  const back = (Array.isArray(state.back) ? state.back : []).filter(entry => BACK_KEYS.includes(entry?.k))
    .filter((entry, i, all) => all.findIndex(other => other.k === entry.k) === i)
    .map(({ k, i }) => (k === 'how' ? { k, i: [0, 1, 2].includes(i) ? i : null } : { k }));
  return back.length ? { back } : {};
}

/** Only presentation fields survive restoration; old card records remain the authority. */
export function restoreTalk(saved, record, tone, timeline) {
  const state = saved && typeof saved === 'object' ? saved : {};
  const result = {
    tone: TALK_TONES.includes(tone) ? tone : TALK_TONES.includes(state.tone) ? state.tone : null,
    topic: TALK_TOPICS.includes(state.topic) ? state.topic : null,
    slot: timeline.some(item => item.slot === state.slot) ? state.slot : null,
    size: Number.isInteger(state.size) && state.size >= 1 && state.size <= 5 ? state.size : null,
    card: Number.isInteger(state.card) ? Math.max(0, Math.min(2, state.card)) : 0,
    step: TALK_STEPS.includes(state.step) ? state.step : null,
    todo: [0, 1, 2].includes(state.todo) ? state.todo : null,
    again: state.again === true,
  };
  // Cards chosen in the fan but not confirmed yet. Only the fan reads them.
  const staged = Array.isArray(state.staged) ? [...new Set(state.staged)].filter(n => Number.isInteger(n) && n >= 0 && n <= 6).slice(0, 3) : [];
  if (staged.length) result.staged = staged;
  // What the conversation above the result is rebuilt from.
  Object.assign(result, saidSoFar(state));
  if (state.shuffled === true) result.shuffled = true;
  if (state.picked === true) result.picked = true;
  if (state.auto === true) result.auto = true;
  if (state.cutRead === true) result.cutRead = true;
  // Went straight to the result: no card was turned in the conversation.
  if (state.direct === true) result.direct = true;
  // The result was read without scores; a birth date entered later shows them once.
  if (state.scoreless === true) result.scoreless = true;
  const asked = state.asked;
  if (asked && ['done', 'notYet'].includes(asked.answer) && [0, 1, 2].includes(asked.index)) result.asked = asked;
  if (['good', 'bad', 'none'].includes(state.guess)) result.guess = state.guess;
  Object.assign(result, askedBack(state));
  const eve = state.eve;
  if (eve && ['done', 'notYet'].includes(eve.answer) && [0, 1, 2].includes(eve.index)) result.eve = eve;
  if (state.drawer === true) result.drawer = true;
  // Earlier rounds of "read again with another worry".
  const rounds = (Array.isArray(state.past) ? state.past : []).filter(round => round && typeof round === 'object');
  // The first round stays: the conversation starts there.
  const past = (rounds.length > 6 ? [rounds[0], ...rounds.slice(-5)] : rounds).map(round => ({
    topic: TALK_TOPICS.includes(round.topic) ? round.topic : null,
    slot: timeline.some(item => item.slot === round.slot) ? round.slot : null,
    size: Number.isInteger(round.size) && round.size >= 1 && round.size <= 5 ? round.size : null,
    todo: [0, 1, 2].includes(round.todo) ? round.todo : null,
    ...saidSoFar(round), ...askedBack(round),
  }));
  if (past.length) result.past = past;
  if (!result.step) result.step = record.picks ? (record.progress?.step === 4 ? 'legacy' : 'read') : 'topic';
  // Reading again for another worry keeps the three cards and asks only the questions.
  const asking = result.again && ['topic', 'when', 'size'].includes(result.step);
  if (result.again && result.step === 'tool') result.step = record.picks ? 'result' : 'shuffle';
  if (record.picks && !asking && ['topic', 'when', 'size', 'tool', 'shuffle', 'pick'].includes(result.step)) result.step = 'read';
  if (!record.picks && ['read', 'result'].includes(result.step)) result.step = 'pick';
  if (!record.picks && record.selection?.slots?.length) result.step = 'pick';
  // Finished on the earlier screen after leaving the talk: keep showing that result.
  if (record.picks && record.progress?.step === 4 && !asking && result.step !== 'result') result.step = 'legacy';
  return result;
}

/**
 * Where today's reading stopped, for the home tile: 'twoCards' | 'oneCard' | 'result' | 'partway', or null when
 * nothing was started or the result was already seen. Reads the day's record only.
 */
export function todayContinueState(record) {
  if (!record || record.progress?.step === 4) return null;
  const talk = record.talk && typeof record.talk === 'object' ? record.talk : null;
  const left = chosen => (chosen === 1 ? 'twoCards' : chosen === 2 ? 'oneCard' : 'partway');
  if (record.picks) {
    if (talk?.step !== 'read') return 'partway';
    return talk.card === 2 ? 'result' : talk.card === 1 ? 'oneCard' : 'twoCards';
  }
  const chosen = new Set([...(record.selection?.slots || []), ...(Array.isArray(talk?.staged) ? talk.staged : [])]).size;
  if (chosen) return left(chosen);
  return talk?.step || record.tool?.opened || Number(record.progress?.step) > 1 ? 'partway' : null;
}

export function todayToolOpened(record, id) {
  return Boolean(id && record.tool?.id === id && record.tool.opened === true);
}
