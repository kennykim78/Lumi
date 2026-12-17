import { flag } from './flags.js';
import { t } from './i18nClient.js';
import { planFor } from '../engine/plan.js';
import { judgeToday } from '../engine/judge.js';
import { generateDaily } from '../engine/fortune.js';

// Calendar arithmetic in UTC avoids local daylight-saving gaps. No clock or storage.
export function shiftDate(date, days) {
  const value = new Date(date + 'T12:00:00Z');
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function datePaging(today, query = '') {
  if (flag('v2DatePaging') !== true || flag('v2Category4') !== true) return null;
  const params = new URLSearchParams(query);
  const requested = params.get('d');
  const min = shiftDate(today, -1);
  const max = shiftDate(today, 2);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(requested || '')
    && requested >= min && requested <= max
    && Number.isFinite(Date.parse(requested + 'T12:00:00Z'))
    && shiftDate(requested, 0) === requested;
  return { today, date: valid ? requested : today, min, max,
    situation: params.get('s') === 'bored' ? 'bored' : '' };
}

function dateLabel(date) {
  const [year, month, day] = date.split('-').map(Number);
  return t('datePaging.date', { year, month, day });
}

const relativeKeys = {
  '-1': 'datePaging.yesterday', 0: 'datePaging.today',
  1: 'datePaging.tomorrow', 2: 'datePaging.afterTomorrow',
};

export function mountDatePaging(root, head, paging) {
  if (!paging) return null;
  if (document.head && !document.getElementById('date-paging-css')) {
    const css = document.createElement('link');
    css.id = 'date-paging-css'; css.rel = 'stylesheet';
    css.href = new URL('../public/assets/date-paging.css', import.meta.url).href;
    document.head.appendChild(css);
  }
  const row = document.createElement('nav');
  row.className = 'date-paging';
  row.setAttribute('aria-label', t('datePaging.navigation'));
  const relative = date => {
    const offset = Math.round((Date.parse(date) - Date.parse(paging.today)) / 86400000);
    return relativeKeys[offset] ? t(relativeKeys[offset]) : dateLabel(date);
  };
  const button = delta => {
    const target = shiftDate(paging.date, delta);
    const node = document.createElement('button');
    node.type = 'button'; node.className = 'tap date-paging__button';
    node.disabled = target < paging.min || target > paging.max;
    node.textContent = t(delta < 0 ? 'datePaging.previous' : 'datePaging.next', { date: relative(target) });
    node.addEventListener('click', () => {
      if (node.disabled) return;
      const q = new URLSearchParams({ d: target });
      if (paging.situation) q.set('s', paging.situation);
      location.hash = '#/today?' + q.toString();
    });
    return node;
  };
  row.appendChild(button(-1));
  const label = document.createElement('span');
  label.className = 'date-paging__date';
  label.setAttribute('aria-live', 'polite');
  label.textContent = paging.date === paging.today
    ? t('datePaging.current', { date: dateLabel(paging.date) }) : dateLabel(paging.date);
  row.appendChild(label);
  row.appendChild(button(1));
  root.appendChild(row);
  const oldTitle = head.textContent;
  return {
    show(result) {
      row.hidden = !result;
      head.textContent = result ? t('datePaging.title', { date: dateLabel(paging.date) }) : oldTitle;
    },
  };
}

// Pack sentences are written for "today"; on another day swap the word in the rendered result.
// Each value may be a "|" list paired by position.
// The ko pair ends in the same final consonant, so particles stay correct.
export function swapDayWords(text, from, to) {
  const cap = word => word.charAt(0).toUpperCase() + word.slice(1);
  const targets = to.split('|');
  return from.split('|').reduce((out, word, i) =>
    out.split(word).join(targets[i]).split(cap(word)).join(cap(targets[i])), text);
}

function rewordForOtherDay(node, from, to) {
  const kids = node.childNodes ?? node.children;
  if (kids && kids.length) {
    for (const kid of Array.from(kids)) rewordForOtherDay(kid, from, to);
    return;
  }
  const text = node.textContent;
  if (!text) return;
  const next = swapDayWords(text, from, to);
  if (next !== text) node.textContent = next;
}

// No result memo: every date/situation render recomputes, with the existing seed rule.
// The today/bored shell shares the same plan by design; other situations use v1.
export function renderDateReading(body, person, when, pack, fortunePack, ganjiPack, ui) {
  const plan = planFor(person, when);
  const input = { birth: person.birth, hour: person.hour, when };
  for (const key of ['calendar', 'leapMonth', 'lunarDate', 'birthCandidates']) {
    if (person[key] !== undefined) input[key] = person[key];
  }
  const trace = judgeToday(input, {});
  const final = ui.stepFourTexts(pack, trace).final;
  const daily = fortunePack ? generateDaily({ ...person, mode: person.mode || 'general' }, when, fortunePack) : null;
  body.setAttribute('data-instrument', plan.instrument.id);
  const result = document.createElement('div');
  result.className = 'v2-step v2-step--4';
  result.setAttribute('data-step', '4');
  result.appendChild(ui.resultHeader(daily, person, final));
  if (daily) result.appendChild(ui.resultDomains(daily));
  const note = document.createElement('p');
  note.className = 't-body date-paging__note';
  note.textContent = t('datePaging.note');
  result.appendChild(note);
  for (const node of [ui.resultTimeline(daily), ui.resultLucky(daily)]) if (node) result.appendChild(node);
  const reaction = ui.stepTwoReaction(pack, trace, plan.instrument.id, ganjiPack);
  const advice = ui.resultAdvice(t('datePaging.do'), reaction.interp, 'do', 'sprout');
  if (advice) result.appendChild(advice);
  const home = document.createElement('a');
  home.className = 'v2-step__home-link';
  home.setAttribute('href', '#/');
  home.setAttribute('data-role', 'goHome');
  home.textContent = t('common.goHome');
  result.appendChild(home);
  // The note names the real today, so it is left as written.
  for (const child of Array.from(result.children)) {
    if (child !== note) rewordForOtherDay(child, t('datePaging.todayWord'), t('datePaging.thatDayWord'));
  }
  body.appendChild(result);
}
