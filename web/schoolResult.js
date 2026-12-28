// What the three school results (class, group task, school friend) share, as in the approved mock
// 2026-12-24 00:40 result-school: the picked object (the game's tool.art), the backpack beside the big
// answer, the day's basis picture, the zodiac and seven days, the game's own picture, why / unchanged,
// one to-do, and the rest in a fold. The frame (talkFrame.js) draws the blocks.
//
// Use, inside a school game's mount function:
//   if (schoolWordsReady(shared) && chartPack) {
//     play.tool.art = pick => node;                       // top picture, the game's own
//     play.result = (answers, pick) => schoolResult({ person, when, words: shared, chartPack, own });
//   }
//   root.appendChild(style with textContent = schoolStyles(play.id));
//   shared    = content/ko/_talk/school-result.json
//   chartPack = content/ko/_talk/today-talk.json (chart titles and sentences already in the app)
//   own       = { answer, lowAnswer, lowOpening, upbeat, page: { title, parts: [Node] }, unchanged,
//                 todo: { title, tag, job, extra: Node }, method: { title, lines: [string] },
//                 worry: { title, line } }   // worry: a second card in the fold
// upbeat: the answer calls today a good day, so it is left out on a caution day.
// lowAnswer: takes the answer's place when the chat opened on a low day (lowOpening), or on a caution
// day where the upbeat answer is left out (approved page 2026-12-24 11:43 lowday-school).
// Every sentence is optional: a missing one is left out, never replaced. `words` may also carry keys
// that override chartPack (chart.<id>.title) and star.say {name}{sign}{element}, zodiac.say
// {name}{animal}. The why line is why.<basis>.<0|1> from `words` alone.
// own.side ('help'|'care') says which side the chart sentences read first; 'help' takes chartPack's
// order ahead of the one `words` overrides it with.
import { judgeToday } from '../engine/judge.js';
import { resultBasis } from './resultBasis.js';
import { todayChartData, chartSentence } from './todayTalk.js';
import { t } from './i18nClient.js';
import { getSelfName } from './identity.js';
import { v2ArtImage, V2_ART_ANIMALS } from './flags.js';
import { text } from './ui/talkQuestions.js';
import { valueBars, dayColumns, elementWheel, nineCells, starCells } from './ui/charts.js';
import { animateCharts } from './ui/chartMotion.js';
import { dayTurn } from './ui/workResultBlocks.js';

const LUNAR_KEYS = ['calendar', 'leapMonth', 'lunarDate', 'birthCandidates'];
const STARS = ['fire', 'earth', 'air', 'water'];
const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];
const REQUIRED = ['answer.title', 'why.label', 'unchanged.label', 'bag.good', 'bag.normal', 'bag.caution'];

export const schoolWordsReady = words => !!words && REQUIRED.every(key => typeof words[key] === 'string' && words[key].trim());

/** The day's saju value picks the face (mock: 0 is the normal face). No value: the normal face. */
export const bagFace = value => value > 0 ? 'good' : value < 0 ? 'caution' : 'normal';

// The approved backpack drawings (art-school mock 2026-12-23 22:00).
const fill = name => `fill="var(--${name})"`;
const INK = fill('talk-obj-ink'), DARK = fill('talk-obj-pencil-dark'), CHEEK = fill('mascot-moon-cheek');
const line = (d, color = 'talk-obj-ink', width = 2) => `<path d="${d}" fill="none" stroke="var(--${color})" stroke-width="${width}" stroke-linecap="round"/>`;
const eyes = (cy, r) => `<circle cx="20.5" cy="${cy}" r="${r}" ${INK}/><circle cx="33.5" cy="${cy}" r="${r}" ${INK}/>`;
const cheeks = (x1, x2, cy, rx, ry, more = '') => [x1, x2].map(cx => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${CHEEK}${more}/>`).join('');
const FACES = {
  good: line('M17 23 Q20.5 17 24 23') + line('M30 23 Q33.5 17 37 23') + cheeks(15, 39, 26, 4, 2.4)
    + `<path d="M22 25 L32 25 C32 32 22 32 22 25 Z" ${INK} stroke="var(--talk-obj-ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  normal: eyes(22, 2.5) + cheeks(15.5, 38.5, 26, 3.5, 2) + line('M 23.5 25.5 Q 27 28.5 30.5 25.5'),
  caution: line('M16.5 19 Q20 18.5 23 16') + line('M37.5 19 Q34 18.5 31 16') + eyes(23, 2.3)
    + cheeks(15.5, 38.5, 27.5, 3, 1.7, ' opacity="0.6"') + line('M23.5 29 C24.8 29 25.4 27.2 27 27.2 C28.6 27.2 29.2 29 30.5 29'),
};
const bagSvg = (face, label) => `<svg class="school-bag__art" role="img" aria-label="${label}" viewBox="0 0 54 54" width="88" height="88">`
  + line('M 20 13 V 9 A 7 5 0 0 1 34 9 V 13', 'talk-obj-pencil-dark', 3.5)
  + `<rect x="4" y="28" width="7" height="14" rx="3.5" ${DARK}/><rect x="43" y="28" width="7" height="14" rx="3.5" ${DARK}/>`
  + `<rect x="8" y="11" width="38" height="38" rx="13" ${fill('talk-obj-pencil')}/>`
  + `<rect x="13" y="33" width="28" height="12.5" rx="5.5" ${fill('talk-obj-pencil-light')}/>`
  + line('M17 37 H37', 'talk-obj-pencil-dark', 1.5)
  + `<rect x="33" y="36.5" width="2.5" height="4.5" rx="1.2" ${DARK}/>${FACES[face]}</svg>`;

const box = (cls, ...children) => {
  const node = text('', cls, 'div');
  for (const child of children) node.appendChild(child);
  return node;
};
const drawn = (cls, markup) => { const node = text('', cls, 'div'); node.innerHTML = markup; return animateCharts(node); };
const signed = value => Number.isFinite(value) ? value > 0 ? `+${value}` : value < 0 ? `−${-value}` : '0' : '';

/** The sentence with every {name} filled, or null while the sentence or one of its values is missing. */
function said(sentence, values = {}) {
  if (!sentence) return null;
  let missing = false;
  const out = sentence.replace(/\{(\w+)\}/g, (_, key) => { if (!values[key]) missing = true; return values[key] ?? ''; });
  return missing ? null : out;
}

function factsOf(person, when) {
  const judge = date => {
    const input = { birth: person.birth, hour: person.hour, when: date };
    for (const key of LUNAR_KEYS) if (person[key] !== undefined) input[key] = person[key];
    return judgeToday(input, {});
  };
  const trace = judge(when);
  const week = [0, 1, 2, 3, 4, 5, 6].map(ahead => {
    const date = new Date(Date.parse(`${when}T00:00:00Z`) + ahead * 86400000).toISOString().slice(0, 10);
    return { date, favor: (ahead ? judge(date) : trace).today.favor };
  });
  return { ...todayChartData(person.birth, when, trace, week), basis: resultBasis(when, 'school'), animal: trace.calendar.pillars.year.branch };
}

/** The basis picture and the seven days, as SVG strings ('' when there is nothing to draw). */
function chartMarkup(id, data, title, word) {
  const bars = (layers) => {
    const names = [...layers.map(([key]) => word(key)), word('chart.end.caution'), word('chart.end.good')];
    if (!names.every(Boolean)) return '';
    const rows = layers.map(([, value, max], i) => ({ label: names[i], max, value, valueText: signed(value) }));
    return valueBars({ rows, cautionLabel: names.at(-2), goodLabel: names.at(-1),
      ariaLabel: rows.filter(row => Number.isFinite(row.value)).map(row => `${row.label} ${row.valueText}`).join(', ') });
  };
  if (id === 'saju') return bars(['stem', 'branch'].map(part => [`chart.saju.${part}`, data.day?.why[`${part}Value`], 2]));
  if (id === 'monthYear') return bars(['day', 'month', 'year'].map(part => [`chart.span.${part}`, data[part]?.value, 4]));
  if (id === 'elements') {
    return data.counts ? elementWheel({ counts: data.counts, ariaLabel: title,
      labels: Object.fromEntries(ELEMENTS.map(key => [key, t(`element.${key}`)])) }) : '';
  }
  if (id === 'numbers') {
    const mark = word('chart.numbers.mark');
    return mark ? nineCells({ people: [{ value: data.number, label: mark }], ariaLabel: `${title}. ${mark} ${data.number}` }) : '';
  }
  if (id === 'star') {
    const names = STARS.map(key => word(`chart.star.${key}`));
    return names.every(Boolean) ? starCells({ names: Object.fromEntries(STARS.map((key, i) => [key, names[i]])), ariaLabel: `${title}. ${t(`sign.${data.sign}`)}`,
      marks: [{ element: data.signElement, lines: [t(`sign.${data.sign}`)] }] }) : '';
  }
  return dayColumns({ ariaLabel: `${title}. ${data.week.filter(d => Number.isFinite(d.value))
      .map(({ date, value }) => `${t('datePaging.date', { month: Number(date.slice(5, 7)), day: Number(date.slice(8)) })} ${signed(value)}`).join(', ')}`, days: data.week.map(({ date, value, weekday }, i) => ({
    value, valueText: signed(value), date: String(Number(date.slice(8))), today: i === 0,
    day: i === 0 ? t('today.title') : t(`birth.weekday.${weekday}`),
  })) });
}

export function schoolResult({ person = {}, when, words, chartPack, own = {} }) {
  const word = key => words[key] ?? chartPack[key];
  const data = person.birth ? factsOf(person, when) : null;
  const paragraph = value => text(value, 't-body');
  const ordered = line => line && said((own.side === 'help' && chartPack[line.key]) || word(line.key), line.values);
  const blocks = [];

  const face = bagFace(data?.day?.value);
  const answer = [drawn('school-bag', bagSvg(face, words[`bag.${face}`]))];
  const careful = own.upbeat && face === 'caution';
  const said0 = own.lowAnswer && (own.lowOpening || careful) ? own.lowAnswer : careful ? '' : own.answer;
  if (said0) answer.push(text(said0, 'school-big'));
  blocks.push({ k: 'answer', title: said0 ? words['answer.title'] : '', parts: answer });

  if (data) {
    // The chat's person carries no name: read the saved one (local only). 'skip' means none was given.
    const saved = getSelfName();
    const name = person.nickname || person.name || (saved !== 'skip' && saved) || '';
    // The month-and-year bars stand in the basis place under their own title.
    const titleId = data.basis === 'monthYear' ? 'span' : data.basis;
    const title = word(`chart.${titleId}.title`);
    const markup = title ? chartMarkup(data.basis, data, title, word) : '';
    if (markup) {
      const parts = [drawn('school-figure', markup)];
      const say = data.basis === 'star'
        ? said(words['star.say'], { name, sign: t(`sign.${data.sign}`), element: word(`chart.star.${data.signElement}`) })
        : ordered(chartSentence(data.basis, data, own.side));
      if (say) parts.push(paragraph(say));
      blocks.push({ k: 'basis', title, parts });
    }
    const weekTitle = word('chart.week.title');
    if (weekTitle) {
      const parts = [];
      const animal = t(`zodiac.${data.animal}`);
      const image = v2ArtImage(`zodiac-${V2_ART_ANIMALS[data.animal]}.svg`, 76, 'school-zodiac__art');
      const zodiac = said(words['zodiac.say'], { name, animal });
      if (image) { image.setAttribute('alt', animal); image.setAttribute('aria-hidden', 'false'); }
      if (image || zodiac) parts.push(box('school-zodiac', ...[image, zodiac && paragraph(zodiac)].filter(Boolean)));
      parts.push(drawn('school-figure', chartMarkup('week', data, weekTitle, word)));
      const say = ordered(chartSentence('week', data, own.side));
      if (say) parts.push(paragraph(say));
      blocks.push({ k: 'week', title: weekTitle, parts });
    }
  }

  if (own.page) blocks.push({ k: 'page', title: own.page.title ?? '', parts: own.page.parts });

  // Two wordings per basis, turned as in the company results (page 2026-12-24 class-days).
  const why = [[words['why.label'], data && words[`why.${data.basis}.${dayTurn(when).alt}`]],[words['unchanged.label'], own.unchanged]]
    .filter(([, sentence]) => sentence)
    .map(([label, sentence]) => {
      const p = text('', 't-body');
      p.append(text(label, '', 'b'), text(sentence, '', 'span'));
      return p;
    });
  if (why.length) blocks.push({ k: 'why', title: '', parts: why });

  const rest = [];
  if (own.todo?.job) {
    const { title, tag, job, extra } = own.todo;
    rest.push(box('school-todo', ...[title && text(title, '', 'h3'), tag && text(tag, 'school-tag'), text(job, 't-body'), extra].filter(Boolean)));
  }
  const lines = (own.method?.lines ?? []).filter(Boolean);
  const more = word('fold.more');
  const cards = [[own.method?.title, lines], [own.worry?.title, [own.worry?.line].filter(Boolean)]].filter(([, body]) => body.length);
  if (cards.length && more) {
    const fold = text('', 'school-fold', 'details');
    fold.append(text(more, '', 'summary'),
      ...cards.map(([title, body]) => box('school-card', ...[title && text(title, '', 'h3'), ...body.map(paragraph)].filter(Boolean))));
    rest.push(fold);
  }
  // One block, so the to-do and the fold stay together wherever the tone places the to-do.
  if (rest.length) blocks.push({ k: 'todo', title: '', parts: rest });

  return { why: '', fixed: '', blocks, shareSentence: said0 };
}

/** Styles of the shared blocks for one school game; append them to the screen the frame returns. */
export function schoolStyles(id) {
  const at = `.talk[data-talk-play="${id}"]`;
  const block = k => `${at} .talk__block[data-talk-block="${k}"]`;
  return `
/* The mock's white card: 14px beside it, the app page has 24px, hence the -10px. */
${at} .talk__act > .talk__act:has(> .talk__block), ${at} .talk__past { display:flex; flex-direction:column; gap:12px; min-width:0; margin-inline:-10px; padding:16px 10px; border:1px solid var(--color-border); border-radius:24px; background:var(--color-surface); box-shadow:0 6px 18px color-mix(in srgb, var(--fixed-surface-ink) 6%, transparent); }
${at} .talk__top { margin-inline:-10px; border-radius:24px; }
/* The answer takes focus for readers only; the mock draws no ring on it. Controls keep theirs. */
${block('answer')}:focus, ${block('answer')} > h3:focus { outline:none; }
${at} .talk__block > h3:empty, ${at} .talk__note:empty { display:none; }
${at} .talk__block { padding:14px 11px; font-size:15px; }
${at} .talk__block h3, ${at} .school-todo h3, ${at} .school-card h3 { font-size:15px; font-weight:700; line-height:1.5; }
${block('answer')} { display:grid; grid-template-columns:88px minmax(0,1fr); column-gap:14px; row-gap:2px; align-items:center; align-content:center; padding:8px 4px 12px; border:0; background:none; }
${block('answer')} > h3 { grid-area:1 / 2; align-self:end; font-size:13px; font-weight:500; color:var(--color-text-muted); }
${block('answer')} > .school-bag { grid-column:1; grid-row:1 / span 2; }
${at} .talk__block[data-talk-block="answer"] > .school-big { grid-area:2 / 2; align-self:start; font-size:20px; font-weight:700; line-height:1.45; }
${at} .school-bag__art { display:block; overflow:visible; }
${at} .school-figure svg { display:block; max-width:100%; height:auto; margin:0 auto; }
${at} .school-zodiac { display:flex; align-items:center; gap:12px; }
${at} .school-zodiac__art { flex:none; border-radius:50%; background:var(--situation-party); padding:11px; box-sizing:border-box; }
${block('why')} { display:flex; flex-direction:column; gap:8px; padding:10px 12px; border:0; border-radius:14px; background:var(--color-bg); font-size:14px; color:var(--color-text-muted); }
${block('why')} .t-body { font-size:inherit; color:inherit; }
${block('why')} b { color:var(--color-text); }
${at} .school-todo > .t-body { font-size:17px; font-weight:700; line-height:1.45; }
${block('todo')} { padding:0; border:0; background:none; gap:12px; }
${at} .school-todo, ${at} .school-card { display:flex; flex-direction:column; gap:8px; padding:14px 11px; border:1px solid var(--color-border); border-radius:20px; background:var(--color-surface); }
${at} .school-card + .school-card { margin-top:12px; }
${at} .school-todo { border-color:var(--token-mid-border); background:var(--token-mid-bg); }
${at} .school-tag { align-self:flex-start; padding:2px 10px; border:1px solid var(--v2-accent-line-active); border-radius:999px; background:var(--color-surface); font-size:13px; font-weight:700; color:var(--v2-accent-ink); }
${at} .school-fold summary { display:flex; align-items:center; min-height:44px; font-weight:700; color:var(--color-primary); cursor:pointer; }
@media (max-width:340px) { ${block('answer')} { column-gap:10px; } }
  /* As in the mock: the animal and the cookie move, the book and the ladder do not. */
  ${at} .school-zodiac__art { animation:art-rock 2.8s ease-in-out infinite; }
  ${block('page')} .talk-ck { animation:art-rock 4s ease-in-out infinite; }
  ${at} .school-bag__art { transform-origin:50% 100%; animation:art-hop 2.6s ease-in-out infinite; }
  ${at} .school-bag__art circle { transform-box:fill-box; transform-origin:center; animation:art-blink 4.3s linear infinite, art-look 5s ease-in-out infinite; }
`;
}
