// The two-person charts of the company-person result: the chart of the day's basis and the needed energy.
// Same pictures as the friend result (screens/v2-friend-talk.js). The elements wheels carry their approved
// line; the company screen puts the day's captions under the others. say(key, vars) -> sentence or null.
import { t } from '../i18nClient.js';
import { personalDayNumber } from '../../engine/numerology.js';
import { signElement, starSign } from '../../engine/starsign.js';
import { SELF_SLOT, fillSelfSlot, resolveParticles } from '../../locale/ko/particles.js';
import { starTurn } from '../friendTalk.js';
import { identities } from '../pairGroupResult.js';
import { elementWheel, givingArrows, needCells, nineCells, starCells, valueBars, giveName } from './charts.js';
import { resultSection } from './workResultBlocks.js';
import { text } from './talkQuestions.js';

const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];
const AIRS = ['fire', 'earth', 'air', 'water'];
const signed = value => `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value)}`;

export const CHART_STYLES = `
.talk-pair__wheels { display:grid; grid-template-columns:1fr 1fr; gap:4px; text-align:center; }
.talk-pair__wheels svg { display:block; width:100%; height:auto; }
.talk-pair__wheels b { font-size:14px; }
.talk-pair__need + .talk-pair__need { margin-top:8px; }
.talk-pair__need > b { display:block; font-weight:600; }
.talk-pair__need > span { display:block; margin-bottom:6px; font-size:13px; color:var(--color-text-muted); }
`;

/** The wheel at the friend result's crop: larger words, light words on the darker parts. */
const largeWheel = (svg, label) => svg.replace('viewBox="0 0 200 200"', 'viewBox="17 17 166 166"').split('<path ').map(part => {
  const sized = part.replace(/font-size="11"/g, `font-size="${label}" dy="-2"`).replace(/font-size="12"/g, `font-size="${label}" dy="2"`);
  return Number(/fill-opacity="([\d.]+)"/.exec(part)?.[1]) >= 0.61 ? sized.replace(/fill="var\(--color-text\)"/g, 'fill="var(--color-surface)"') : sized;
}).join('<path ');

/** @returns {Node[]} sections in the mock's order; a chart without its data or words is left out. */
// The defaults are the company page (page 2). The lover page (page 3) sets the options: the needed energy on
// elements days only and with its closing line, the star cells on its own turns, long names cut, and
// namesNameless off, which leaves out a sentence that would name a person by the placeholder label, and
// wheel labels of 16 (the friend and company results keep 18.5).
export function pairCharts({ say, paired, labels, basis, when, withNeed = true, needBoth = false,
  starCellsDay = starTurn(when), cutNames = false, namesNameless = true, wheelLabel = 18.5 }) {
  const named = namesNameless || (!!labels.them && labels.them !== t('v2steps.namePlaceholder'));
  const line = (key, vars) => {
    const raw = say(key);
    return raw && (named || !/\{(them|name|from|to|giver)\}/.test(raw)) ? say(key, vars) : null;
  };
  const sentence = (key, vars) => basis === 'elements' ? line(key, vars) : null;
  const subject = (name, mine) => resolveParticles(mine
    ? fillSelfSlot(SELF_SLOT + say('join.subject'), name) : name + say('join.subject'));
  const joined = names => [...names.slice(0, -1).map(name => resolveParticles(name + say('join.and'))), names.at(-1)].join(' ');
  const people = [[paired.a, labels.me], [paired.b, labels.them]];
  const figure = (svg, cls = 'talk-res__figure') => {
    if (!svg) return null;
    const box = text('', cls, 'div'); box.innerHTML = svg; return box;
  };
  const section = (id, title, parts) => {
    const box = resultSection(title, parts);
    box?.setAttribute('data-chart', id);
    return box;
  };
  const elementName = el => say(`element.${el}`);

  function wheels() {
    const sides = people.map(([trace, name]) => ({ name, counts: trace?.natal?.elements?.counts }));
    const grid = text('', 'talk-pair__wheels', 'div');
    for (const { name, counts } of sides) {
      if (!counts) continue;
      const svg = elementWheel({ counts, labels: Object.fromEntries(ELEMENTS.map(el => [el, elementName(el)])),
        ariaLabel: `${name}: ${ELEMENTS.map(el => `${elementName(el)} ${counts[el] || 0}`).join(', ')}` });
      const cell = text('', '', 'div'); cell.append(figure(largeWheel(svg, wheelLabel), ''), text(name, '', 'b')); grid.appendChild(cell);
    }
    const most = counts => subject(joined(ELEMENTS.filter(el => counts[el] === Math.max(...ELEMENTS.map(key => counts[key]))).map(elementName)));
    const [me, them] = sides;
    const said = me.counts && them.counts && sentence('wheels.line', { mine: most(me.counts), them: them.name, theirs: most(them.counts) });
    return grid.children.length ? section('elements', say('wheels.title'), [grid, said && text(said)]) : null;
  }

  function need() {
    if (!line('need.count') || !say('need.label')) return null;
    const { aToB, bToA } = paired.relation?.natal || {};
    const rows = [[aToB, labels.me, labels.them, false], [bToA, labels.them, labels.me, true]].flatMap(([support, needer, giver, mine]) => {
      if (!support) return [];
      const { el, yong, hee, heeCount } = support.detail;
      const filled = [[el, yong], [hee, heeCount]].sort((x, y) => ELEMENTS.indexOf(x[0]) - ELEMENTS.indexOf(y[0]))
        .flatMap(([element, n]) => Array.from({ length: n }, () => ({ element, label: elementName(element) })));
      const count = say('need.count', { giver: subject(giver, mine), count: support.count });
      const row = text('', 'talk-pair__need', 'div');
      // The pack words the cells for six of them only.
      const spoken = (support.total === 6 && say('need.aria.6', { count: support.count })) || count;
      row.append(text(say('need.label', { name: needer, elements: joined([elementName(el), elementName(hee)]) }), '', 'b'),
        text(count, '', 'span'), figure(needCells({ filled, total: support.total, ariaLabel: spoken }), ''));
      return [row];
    });
    if (!rows.length) return null;
    // Both hold half or more of the energy the other needs.
    const both = needBoth && [aToB, bToA].every(support => support && support.count * 2 >= support.total) && sentence('need.both');
    return section('need', say('need.title'), [...rows, both && text(both)]);
  }

  function arrows() {
    const { aToB, bToA } = paired.relation?.directional || {};
    if (!(aToB || bToA) || !line('arrows.label')) return null;
    // The mock's sides: the other person on the left. `directional.aToB` is what they give me.
    // cutNames: the drawn label cuts long names as the name boxes do; the spoken label keeps the whole name.
    const drawn = (name, mine) => {
      const whole = subject(name, mine);
      return cutNames && !(mine && name === t('me')) ? giveName(name) + whole.slice(name.length) : whole;
    };
    const side = (name, to, favor, mine) => {
      const label = (from, target) => favor ? say('arrows.label', { from, to: target, value: signed(favor.value), band: say(`step.${favor.band}`) }) : '';
      return { name, value: favor ? favor.value : null, label: label(drawn(name, mine), cutNames ? giveName(to) : to),
        spoken: label(subject(name, mine), to) };
    };
    const left = side(labels.them, labels.me, aToB, false), right = side(labels.me, labels.them, bToA, true);
    return section('arrows', say('arrows.title'),
      [figure(givingArrows({ left, right, ariaLabel: [left.spoken, right.spoken].filter(Boolean).join(', ') }))]);
  }

  function saju() {
    const current = paired.relation?.current || {};
    const rows = [[current.a, labels.me], [current.b, labels.them]].flatMap(([luck, label]) =>
      luck ? [{ label, value: luck.value, max: 4, valueText: signed(luck.value) }] : []);
    if (!rows.length || !say('bars.caution') || !say('bars.good')) return null;
    return section('saju', say('bars.title'), [figure(valueBars({ rows, cautionLabel: say('bars.caution'), goodLabel: say('bars.good'),
      ariaLabel: rows.map(row => `${row.label} ${row.valueText}`).join(', ') }))]);
  }

  function numbers() {
    const marks = people.map(([trace, label]) => ({ label, value: personalDayNumber(trace?.input?.birthDate, when) }));
    return section('numbers', say('numbers.title'),
      [figure(nineCells({ people: marks, ariaLabel: marks.filter(mark => mark.value).map(mark => `${mark.label} ${mark.value}`).join(', ') }))]);
  }

  function star() {
    if (!starCellsDay) {
      // No approved page titles the zodiac pictures, so they stand without one.
      const box = text('', 'talk-res__sec', 'div'); box.setAttribute('data-chart', 'zodiac');
      box.appendChild(identities(people.map(([trace, nickname]) => ({ nickname, zodiac: trace?.calendar?.pillars?.year?.branch })), { art: true }));
      return box;
    }
    if (!AIRS.every(el => say(`star.${el}`))) return null;
    const marks = people.flatMap(([trace, name]) => {
      if (!trace?.input?.birthDate) return [];
      const sign = starSign(trace.input.birthDate);
      return [{ element: signElement(sign), lines: [name, t(`sign.${sign}`)] }];
    });
    return section('star', say('star.title'), [figure(starCells({ names: Object.fromEntries(AIRS.map(el => [el, say(`star.${el}`)])),
      marks, ariaLabel: marks.map(mark => mark.lines.join(' ')).join(', ') }))]);
  }

  const dayChart = { elements: wheels, saju, numbers, monthYear: arrows, star }[basis];
  return [dayChart(), withNeed && need()].filter(Boolean);
}
