// Result of the company chats (mock 2026-12-24 00:40, result-company): one card with the picked
// thing, the face and big answer, today's basis chart, the seven days, one topic block, why, the
// thing to try and the folded rest. Every sentence comes from the screen's pack; a missing one draws
// nothing. The screen hands the node to the chat frame as result().node.
import { dayElement } from '../../engine/element.js';
import { judgeToday } from '../../engine/judge.js';
import { shiftDate } from '../datePaging.js';
import { resultBasis } from '../resultBasis.js';
import { chartSentence, todayChartData } from '../todayTalk.js';
import { t } from '../i18nClient.js';
import { Mascot } from './mascot.js';
import { dayColumns, elementWheel, nineCells, starCells, valueBars } from './charts.js';
import { text } from './talkQuestions.js';
import { animateCharts } from './chartMotion.js';

const LUNAR_KEYS = ['calendar', 'leapMonth', 'lunarDate', 'birthCandidates'];
/** The face follows the saju verdict, as on the today result. */
const FACE = { good: 'good', smooth: 'good', neutral: 'normal', caution: 'caution', hard: 'caution' };
const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];
const AIRS = ['fire', 'earth', 'air', 'water'];
const signed = value => value > 0 ? `+${value}` : value < 0 ? `−${-value}` : '0';

/**
 * Which written line a date takes (page 1 mock 2026-12-24 11:30, counted from that day):
 * seven big answers, ten daily lines, and the other wording of the reasons in the second half of ten.
 */
export function dayTurn(when) {
  const gone = Math.round((Date.parse(`${when}T00:00Z`) - Date.UTC(2026, 11, 24)) / 864e5);
  const mod = size => ((gone % size) + size) % size;
  return { seven: mod(7), ten: mod(10), alt: mod(10) >= 5 ? 1 : 0 };
}

/** The same mock: how far a value leans, -2..2. */
const level = value => value >= 3 ? 2 : value >= 1 ? 1 : value === 0 ? 0 : value >= -2 ? -1 : -2;

/** "7일", "7일과 9일" or "7일, 9일, 11일". */
function dates(days, say) {
  const said = days.map(({ date }) => say('day.week.date', { day: Number(date.slice(8)) }));
  return said.join(say(said.length === 2 ? 'day.week.two' : 'day.week.list'));
}

function weekLine(week, say) {
  const values = week.map(day => day.value), high = Math.max(...values), low = Math.min(...values);
  const good = week.filter(day => day.value === high), care = week.filter(day => day.value === low);
  const named = { good: dates(good, say), care: dates(care, say) };
  if (!(high > 0)) return say('day.week.noGood', named);
  if (!(low < 0)) return say('day.week.noCare', named);
  return say(good.length === 1 && care.length === 1 ? 'day.week.one' : 'day.week.many', named);
}

/** The element today and how many of it the birth date has. */
function elementLine(data, say) {
  if (!data.counts) return null;
  const element = dayElement(data.when), count = data.counts[element];
  return say(`day.elements.${count ? 'has' : 'none'}.${element}`, { count });
}

/** The sentences of one basis block, one per paragraph, as the page 1 mock writes them for every day. */
function dayLines(id, data, say, unknown) {
  if (unknown) return [say('day.unknown'), elementLine(data, say)];
  const { alt } = dayTurn(data.when);
  if (id === 'week') return [weekLine(data.week, say)];
  if (id === 'saju') {
    const why = data.day?.why;
    if (!why) return [];
    return [say(alt ? `day.saju.sum.${why.stemValue + why.branchValue}` : `day.saju.${why.stemValue}.${why.branchValue}`)];
  }
  if (id === 'monthYear') {
    if (![data.year, data.month].every(layer => Number.isFinite(layer?.value))) return [];
    const year = level(data.year.value), month = level(data.month.value);
    const part = (form, value) => say(`day.span.${form}.${value}`);
    return [say(`day.span.first.${alt}${year === month ? '.same' : ''}`, alt
      ? { month: part('and', month), year: part('end', year) } : { year: part('and', year), month: part('end', month) })];
  }
  if (id === 'elements') return [elementLine(data, say)];
  if (id === 'numbers') return [say(`day.numbers.${data.number}.${alt}`)];
  return [say(`day.star.${alt}`, { sign: t(`sign.${data.sign}`), air: say(`chart.star.${data.signElement}`) })];
}

/** What the charts of a company day read; null without a birth date. */
export function workDay(person, when) {
  if (!person?.birth) return null;
  const judge = date => {
    const input = { birth: person.birth, hour: person.hour, when: date };
    for (const key of LUNAR_KEYS) if (person[key] !== undefined) input[key] = person[key];
    return judgeToday(input, {});
  };
  const trace = judge(when);
  const week = [0, 1, 2, 3, 4, 5, 6].map(ahead => {
    const date = shiftDate(when, ahead);
    return { date, favor: (ahead ? judge(date) : trace).today.favor };
  });
  return { ...todayChartData(person.birth, when, trace, week), when, basis: resultBasis(when, 'work') };
}

// Page 1b, items 13-35: the first line of the decide, focus and collab chats follows the same saju
// verdict as the result. Seven lines per verdict, one a day; no verdict (or no birth date) = no line.
export function sajuGreeting(pack, person, when) {
  const face = FACE[workDay(person, when)?.day?.band];
  return face ? pack[`hello.${face}.${dayTurn(when).seven}`] : null;
}

// The mock keeps 14px beside the card; the page has 24px, hence the -10px. At 14px the charts are drawn full size.
const STYLES = `
.talk-res { display:flex; flex-direction:column; gap:12px; min-width:0; margin-inline:-10px; padding:16px 10px; border:1px solid var(--color-border); border-radius:24px; background:var(--color-surface); box-shadow:0 6px 18px color-mix(in srgb, var(--fixed-surface-ink) 6%, transparent); }
.talk-res p, .talk-res h3 { margin:0; }
.talk-res h3 { font-size:15px; font-weight:700; line-height:1.5; }
.talk-res__scene { display:flex; align-items:center; gap:14px; padding:8px 4px 12px; }
.talk-res__scene > svg { flex:none; overflow:visible; }
.talk-res__scene > div { min-width:0; }
.talk-res__scene small { display:block; font-size:13px; line-height:1.6; color:var(--color-text-muted); }
.talk-res__scene h3 { font-size:20px; line-height:1.45; scroll-margin-top:80px; }
.talk-res__sec { display:flex; flex-direction:column; gap:8px; min-width:0; padding:14px 11px; border:1px solid var(--color-border); border-radius:20px; background:var(--color-surface); font-size:15px; line-height:1.6; }
.talk-res__figure { padding:4px 0; }
.talk-res__figure > svg { display:block; max-width:100%; height:auto; overflow:visible; }
.talk-res__why { display:flex; flex-direction:column; gap:8px; padding:10px 12px; border-radius:14px; background:var(--color-bg); color:var(--color-text-muted); font-size:14px; line-height:1.6; }
.talk-res__why b { color:var(--color-text); }
.talk-res__sec--todo { background:var(--token-mid-bg); border-color:var(--token-mid-border); }
.talk-res__tag { display:inline-block; align-self:flex-start;padding:2px 10px; border:1px solid var(--v2-accent-line-active); border-radius:999px; background:var(--color-surface); color:var(--v2-accent-ink); font-size:13px; font-weight:700; }
.talk-res .talk-res__job { font-size:17px; font-weight:700; line-height:1.45; }
.talk-res__fold > summary { display:flex; align-items:center; min-height:44px; font-size:16px; color:var(--color-primary); font-weight:700; cursor:pointer; }
.talk-res__fold > div { display:flex; flex-direction:column; gap:12px; }
@media (max-width:340px) { .talk-res__scene { gap:10px; } }
@media (max-width:240px) { .talk-res__scene { flex-wrap:wrap; } .talk-res__scene > div { flex:1 1 100%; } }
`;

const box = (cls, tag = 'div') => text('', cls, tag);
const add = (parent, ...children) => { for (const child of children) if (child) parent.appendChild(child); return parent; };
const paragraph = (line, cls = '') => line ? text(line, cls) : null;

/** A titled box; without its title or without any part there is no box. */
export function resultSection(title, parts, cls = '') {
  const kept = parts.filter(Boolean);
  if (!title || !kept.length) return null;
  return add(box(`talk-res__sec${cls}`), text(title, '', 'h3'), ...kept);
}

/** say(key, vars) -> the pack sentence or null. */
function chart(id, data, say, side) {
  const words = keys => { const said = keys.map(key => say(key)); return said.every(Boolean) ? said : null; };
  const title = say(`chart.${id === 'monthYear' ? 'span' : id}.title`);
  if (!title) return null;
  // A pack that carries the shared day sentences has a line for every day and every basis.
  const written = say('day.unknown') !== null;
  if (written && id === 'week' && !data.week.every(day => Number.isFinite(day.value))) return null;
  const unknown = written && (id === 'saju' || id === 'monthYear') && !Number.isFinite(data.day?.value);
  const bars = rows => {
    const said = words([...rows.map(row => row.key), 'chart.end.caution', 'chart.end.good']);
    if (!said) return '';
    const list = rows.map((row, i) => ({ label: said[i], max: row.max, value: row.value, valueText: signed(row.value) }));
    return valueBars({ rows: list, cautionLabel: said[rows.length], goodLabel: said[rows.length + 1],
      ariaLabel: list.filter(row => Number.isFinite(row.value)).map(row => `${row.label} ${row.valueText}`).join(', ') });
  };
  const why = data.day?.why;
  const draw = {
    saju: () => bars(['stem', 'branch'].map(part => ({ key: `chart.saju.${part}`, value: why?.[`${part}Value`], max: 2 }))),
    monthYear: () => bars(['day', 'month', 'year'].map(layer => ({ key: `chart.span.${layer}`, value: data[layer]?.value, max: 4 }))),
    elements: () => data.counts ? elementWheel({ counts: data.counts, ariaLabel: title,
      labels: Object.fromEntries(ELEMENTS.map(el => [el, say(`chart.elements.name.${el}`) ?? t(`element.${el}`)])) }) : '',
    numbers: () => say('chart.numbers.mark')
      ? nineCells({ people: [{ value: data.number, label: say('chart.numbers.mark') }],
        ariaLabel: say('day.numbers.aria', { number: data.number }) ?? title }) : '',
    star: () => {
      const names = words(AIRS.map(air => `chart.star.${air}`));
      const sign = t(`sign.${data.sign}`);
      return names ? starCells({ names: Object.fromEntries(AIRS.map((air, i) => [air, names[i]])),
        ariaLabel: written ? `${sign}, ${names[AIRS.indexOf(data.signElement)]}` : title,
        marks: [{ element: data.signElement, lines: [sign] }] }) : '';
    },
    week: () => dayColumns({ ariaLabel: say('day.week.aria') ?? title, days: data.week.map(({ date, value, weekday }, i) => ({
      value, valueText: signed(value), date: String(Number(date.slice(8))), today: i === 0,
      day: i === 0 ? t('today.title') : t(`birth.weekday.${weekday}`),
    })) }),
  }[id];
  const markup = unknown ? '' : draw();
  if (!markup && !unknown) return null;
  let figure = null;
  if (markup) { figure = box('talk-res__figure'); figure.innerHTML = markup; }
  let lines;
  if (written) lines = dayLines(id, data, say, unknown);
  else {
    // The saju sentence of this mock was drawn for one pair of letter values; other pairs have their own key or none.
    const known = chartSentence(id, data, side);
    lines = [id === 'saju' && !known && why ? say(`chart.saju.say.${why.stemValue}.${why.branchValue}`)
      // `.help` and `.care` are the other order of a pack's plain line; without one the plain line already reads that way.
      : known && (say(side === 'help' ? `${known.key}.help` : known.key, known.values) ?? say(known.key.replace(/\.care$/, ''), known.values))];
  }
  const section = resultSection(title, [figure, ...lines.map(line => paragraph(line))]);
  section?.setAttribute('data-chart', id);
  return section;
}

/**
 * @param {object} o
 * @param {(key:string, vars?:object)=>string|null} o.say
 * @param {ReturnType<typeof workDay>} o.day
 * @param {Node} o.art  the picked thing, drawn by the screen
 * @param {Node|null} o.topic  the screen's own block (check list, five cells)
 * @param {{title:string|null, tag:string|null, job:string|null}} o.todo
 * @param {{title:string|null, lines:Array<string|null>}} o.fold
 * @param {'help'|'care'} [o.side] which side the chart sentences say first
 */
export function workResultCard({ say, day, art, topic, todo, fold, side, whyFirst = day?.basis === 'saju' }) {
  const card = box('talk-res'); card.setAttribute('data-talk-result', 'work');
  const style = document.createElement('style'); style.textContent = STYLES;
  for (const node of [style, art]) node.setAttribute('data-talk-fixed', '');
  add(card, style, art);
  const face = FACE[day?.day?.band];
  if (face) {
    const scene = box('talk-res__scene'); scene.setAttribute('data-talk-block', 'answer'); scene.setAttribute('data-face', face);
    scene.appendChild(Mascot({ kind: 'block', size: 88, face }));
    // Seven days take turns. Caution's first day is the line without a number.
    const answer = say(`result.answer.${face}.${dayTurn(day.when).seven}`) ?? say(`result.answer.${face}`);
    const head = say('result.head');
    if (answer && head) card.shareSentence = answer;
    if (answer && head) scene.appendChild(add(box(''), text(head, '', 'small'), text(answer, '', 'h3')));
    card.appendChild(scene);
  }
  if (day) add(card, chart(day.basis, day, say, side), chart('week', day, say, side));
  add(card, topic);
  const why = box('talk-res__why'); why.setAttribute('data-talk-block', 'why');
  const basisWhy = day ? say(`day.why.${day.basis}.${dayTurn(day.when).alt}`) : null;
  for (const [label, line] of [[say('result.why.label'), basisWhy ?? (whyFirst ? say('result.why') : null)],
    [say('result.unchanged.label'), say('result.unchanged')]]) {
    if (label && line) why.appendChild(add(box('', 'p'), text(`${label}: `, '', 'b'), text(line, '', 'span')));
  }
  if (why.children.length) card.appendChild(why);
  const job = todo.job && resultSection(todo.title, [todo.tag && text(todo.tag, 'talk-res__tag', 'span'), text(todo.job, 'talk-res__job')], ' talk-res__sec--todo');
  if (job) { job.setAttribute('data-talk-block', 'todo'); card.appendChild(job); }
  // title false: the lines stand without the heading drawn for another line.
  const lines = fold.lines.map(line => paragraph(line));
  const rest = fold.title === false
    ? lines.some(Boolean) && add(box('talk-res__sec'), ...lines) : resultSection(fold.title, lines);
  const more = say('fold.more');
  if (rest && more) {
    const folded = add(box('talk-res__fold', 'details'), text(more, '', 'summary'), add(box(''), rest));
    folded.setAttribute('data-talk-block', 'fold'); card.appendChild(folded);
  }
  return animateCharts(card);
}
