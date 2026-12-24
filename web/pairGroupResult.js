// Presentation only. Consume existing traces/cards; never calculate a new result.
import { t, getLanguage } from './i18nClient.js';
import { V2_ART_ANIMALS, v2ArtImage } from './flags.js';
import { Mascot } from './ui/mascot.js';
import { resultPanel, resultScore, resultAdvice } from './screens/v2-today-steps.js';
import { line } from './screens/v2-skeleton-bits.js';

const node = (tag, cls) => Object.assign(document.createElement(tag), { className: cls });
const elements = () => [
  ['wood', t('element.wood')], ['fire', t('element.fire')], ['earth', t('element.earth')],
  ['metal', t('element.metal')], ['water', t('element.water')],
];
const animals = () => [t('zodiac.0'), t('zodiac.1'), t('zodiac.2'), t('zodiac.3'),
  t('zodiac.4'), t('zodiac.5'), t('zodiac.6'), t('zodiac.7'), t('zodiac.8'),
  t('zodiac.9'), t('zodiac.10'), t('zodiac.11')];

export function resultWhy() {
  const why = node('details', 'v2-relationship-result__why');
  const summary = node('summary', 't-caption');
  summary.textContent = t('result.pair.why');
  why.appendChild(summary);
  return why;
}

function hero(label, kind, sentence, score) {
  const card = node('section', 'v2-today-result__hero');
  const top = node('div', 'v2-today-result__hero-top');
  top.appendChild(Mascot({ kind, size: 88 }));
  const summary = node('div', 'v2-today-result__hero-summary');
  const heading = node('h2', 't-h2 v2-today-result__heading');
  heading.textContent = label;
  summary.appendChild(heading);
  top.appendChild(summary);
  card.appendChild(top);
  resultScore(summary, score, label, true, card);
  if (sentence) card.appendChild(line('t-body v2-step__body', sentence));
  return card;
}

// The approved friend and blind-date circles hold the zodiac art; the animal name stays as the label.
function zodiacCircle(branch, art) {
  const name = animals()[branch];
  // Vietnamese index 3 is a cat (Mão), not a rabbit.
  const image = art && v2ArtImage(`zodiac-${getLanguage() === 'vi' && branch === 3 ? 'cat' : V2_ART_ANIMALS[branch]}.svg`, 56, 'v2-art-face-circle');
  if (!image) return line('v2-relationship-result__zodiac', name);
  // The friend chat circle can get narrower than the picture.
  image.style.maxWidth = '74%';
  image.style.height = 'auto';
  const circle = node('div', 'v2-relationship-result__zodiac');
  circle.setAttribute('role', 'img');
  circle.setAttribute('aria-label', name);
  circle.appendChild(image);
  return circle;
}

export function identities(people, { art = false } = {}) {
  const row = node('div', 'v2-relationship-result__people');
  for (const [i, person] of people.entries()) {
    if (i) {
      const link = node('div', 'v2-relationship-result__link');
      link.setAttribute('aria-hidden', 'true');
      link.appendChild(Mascot({ kind: 'heart', size: 28 }));
      row.appendChild(link);
    }
    const col = node('div', 'v2-relationship-result__person');
    if (Number.isInteger(person.zodiac) && person.zodiac >= 0 && person.zodiac < 12) {
      col.appendChild(zodiacCircle(person.zodiac, art));
    }
    col.appendChild(line('t-label', person.nickname));
    const element = elements().find(([key]) => key === person.element);
    if (element) {
      const chip = line('t-caption v2-today-result__chip', element[1]);
      chip.setAttribute('data-element', element[0]);
      col.appendChild(chip);
    }
    row.appendChild(col);
  }
  return row;
}

export function balance(paired, labels, sentence) {
  const people = [[paired.a, labels.me], [paired.b, labels.them]];
  if (!people.some(([trace]) => trace?.natal?.elements?.counts)) return null;
  const panel = resultPanel(t('result.pair.elements'), 'report-overview', 'v2-pair-result__elements');
  const grid = node('div', 'v2-pair-result__element-grid');
  for (const [trace, name] of people) {
    const counts = trace?.natal?.elements?.counts;
    if (!counts) continue;
    const col = node('div', 'v2-pair-result__element-person');
    col.appendChild(line('t-label', name));
    // The scale is the number of stem/branch positions actually present in this trace.
    const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
    for (const [key, label] of elements()) {
      const count = counts[key];
      if (!Number.isFinite(count) || count < 0 || !total) continue;
      const row = node('div', 'v2-pair-result__element-row');
      row.setAttribute('data-element', key);
      row.appendChild(line('t-caption', label));
      const meter = node('div', 'v2-today-result__meter');
      meter.setAttribute('role', 'meter');
      meter.setAttribute('aria-label', `${name} ${label}`);
      meter.setAttribute('aria-valuemin', '0');
      meter.setAttribute('aria-valuemax', String(total));
      meter.setAttribute('aria-valuenow', String(count));
      const fill = node('span', '');
      fill.style.width = `${count / total * 100}%`;
      meter.appendChild(fill);
      row.appendChild(meter);
      row.appendChild(line('t-caption', String(count)));
      col.appendChild(row);
    }
    grid.appendChild(col);
  }
  panel.appendChild(grid);
  if (sentence) panel.appendChild(line('t-body', sentence));
  return panel;
}

export function fillPairResult(card, paired, rows, labels, { art = false } = {}) {
  const final = rows.find(row => row.step === 'understand');
  const support = rows.find(row => row.step === 'attract');
  const tension = rows.find(row => row.step === 'tension');
  const why = resultWhy();
  // Retain the old result classes/texts for disclosure and the existing share contract.
  for (const child of Array.from(card.children)) {
    // The "do" card below prints this interpretation; showing it here too repeats the sentence.
    if (final?.interp && /v2-step__interp/.test(child.className)) child.hidden = true;
    why.appendChild(child);
  }
  card.className += ' v2-relationship-result v2-pair-result';
  // The tension text is the verdict line, so it sits in the head card (design_1215 w390-15).
  card.appendChild(hero(t('result.pair.score'), 'cloud', tension?.body || final?.body));
  const bars = balance(paired, labels, support?.body);
  if (bars) card.appendChild(bars);
  const people = [[paired.a, labels.me], [paired.b, labels.them]].map(([trace, nickname]) => ({
    nickname, zodiac: trace?.calendar?.pillars?.year?.branch,
  }));
  if (people.some(person => Number.isInteger(person.zodiac))) {
    const zodiac = resultPanel(t('result.pair.zodiac'), 'report-record');
    zodiac.appendChild(identities(people, { art }));
    card.appendChild(zodiac);
  }
  for (const panel of [
    // The element card already carries this text; show it here only when there are no bars.
    bars ? null : resultAdvice(t('result.pair.support'), support?.body, 'relation', 'sprout'),
    resultAdvice(t('scenario.drawer.doLabel'), final?.interp, 'do'),
    resultAdvice(t('scenario.drawer.avoidLabel'), tension?.interp, 'avoid', 'report-overview'),
  ]) if (panel) card.appendChild(panel);
  card.appendChild(why);
}

export function groupHero(best, top, people, nameOf) {
  const card = hero(t('result.group.best'), 'sun', '', top?.score);
  card.className += ' chemi-hero';
  card.setAttribute('data-kind', 'bestMatch');
  const ids = top ? [top.aId, top.bId] : (best.subjectIds || []);
  card.appendChild(identities(ids.map(id => ({ ...people.find(person => person.id === id), nickname: nameOf(id) }))));
  if (best.line) card.appendChild(line('t-body chemi-hero__caption', best.line));
  card.appendChild(line('t-caption', t('result.group.scoreContext')));
  return card;
}

export function groupRanking(ranking, labels) {
  const panel = resultPanel(t('result.group.ranking'), 'report-overview', 'v2-group-result__ranking');
  for (const [i, pair] of ranking.entries()) {
    const row = node('div', 'today-card__lucky-row v2-group-result__rank');
    row.appendChild(line('t-caption v2-group-result__rank-number', String(i + 1)));
    const body = node('div', 'v2-group-result__rank-body');
    const names = `${labels.nameOf(pair.aId)} · ${labels.nameOf(pair.bId)}`;
    body.appendChild(line('t-label today-card__lucky-label', names));
    resultScore(body, pair.score, names);
    row.appendChild(body);
    panel.appendChild(row);
  }
  if (!ranking.length) panel.appendChild(line('t-caption', labels.empty));
  return panel;
}

export function groupLabels(t) {
  return {
    missionPair: t('result.group.together'), leader: t('result.group.leader'),
    moodMaker: t('result.group.mood'), game: t('result.group.game'),
    breaker: t('result.group.break'), mvp: t('card.mvp'),
    missionRole: t('card.missionRole'), whoPays: t('result.group.pay'),
  };
}

export function groupPeopleChips(card, people, nameOf) {
  const row = node('div', 'v2-today-result__chips');
  for (const id of card.subjectIds || []) {
    const person = people.find(person => person.id === id);
    const zodiac = Number.isInteger(person?.zodiac) ? animals()[person.zodiac] : '';
    const name = nameOf(id);
    const label = zodiac && name ? t('result.group.personZodiac', { zodiac, name }) : [zodiac, name].filter(Boolean).join(' ');
    row.appendChild(line('v2-today-result__chip', label));
  }
  return row;
}
