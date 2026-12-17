// Local month presentation uses the same final flow band as the v2 1:1 result.
import { t } from './i18nClient.js';
import { flag } from './flags.js';
import { backButton, ensureV2Styles } from './screens/v2-skeleton-bits.js';

import { DOORS, MEET_CALENDAR_HASH } from './screens/v2-door.js';
export { MEET_CALENDAR_HASH };
export const MEET_RESULT_HASH = DOORS.find(door => door.id === 'couple').hash;
let held = null;

export function dropMeetCalendar() { held = null; }

export function syncMeetCalendarRoute(hash) {
  if (flag('v2MeetCalendar') !== true || ![MEET_CALENDAR_HASH, held?.home].includes(hash)) dropMeetCalendar();
}

export function openMeetCalendar({ calculate, result }) {
  if (flag('v2MeetCalendar') !== true) return;
  const home = location.hash.split('?')[0] === MEET_RESULT_HASH ? location.hash : MEET_RESULT_HASH;
  held = { calculate, result, home };
  location.hash = MEET_CALENDAR_HASH;
}

export function takeMeetCalendarResult() {
  const result = flag('v2MeetCalendar') === true ? held?.result : null;
  dropMeetCalendar();
  return result || null;
}

export function renderMeetCalendarRoute(today, onMissing) {
  if (flag('v2MeetCalendar') !== true || !held) {
    dropMeetCalendar();
    return onMissing();
  }
  const { calculate, home } = held;
  return renderMeetCalendar({ today, calculate, onBack: () => { location.hash = home; } });
}

const BANDS = ['good', 'mid', 'caution'];
export const meetBand = to => ({ good: 'good', smooth: 'good', neutral: 'mid', caution: 'caution', hard: 'caution' })[to];
const SHAPES = { good: '●', mid: '■', caution: '▲' };
const pad = n => String(n).padStart(2, '0');
const node = (tag, className, text) => {
  const out = document.createElement(tag);
  out.className = className;
  if (text !== undefined) out.textContent = text;
  return out;
};

export function monthAt(today, offset = 0) {
  if (offset !== 0 && offset !== 1) throw new RangeError('meetCalendar: month offset');
  const date = new Date(`${today}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== today) {
    throw new RangeError('meetCalendar: invalid date');
  }
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 7);
}

export function monthDays(month, calculate) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new RangeError('meetCalendar: invalid month');
  const end = new Date(`${month}-01T12:00:00Z`);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  return Array.from({ length: end.getUTCDate() }, (_, i) => {
    const date = `${month}-${pad(i + 1)}`;
    const result = calculate(date);
    if (!result?.flowStep || !Number.isFinite(result.flowStep.s) || !BANDS.includes(meetBand(result.flowStep.to)) || typeof result.line !== 'string') {
      throw new TypeError('meetCalendar: invalid pair result');
    }
    return { date, flowStep: result.flowStep, band: meetBand(result.flowStep.to), line: result.line };
  });
}

export function topMeetDays(days, today) {
  const rank = { good: 0, smooth: 1 };
  return days.filter(day => day.date >= today && meetBand(day.flowStep?.to) === 'good')
    .sort((a, b) => rank[a.flowStep.to] - rank[b.flowStep.to] || b.flowStep.s - a.flowStep.s || a.date.localeCompare(b.date)).slice(0, 3);
}

export function meetCalendarEntry(flowStep, onOpen) {
  if (flag('v2MeetCalendar') !== true || !flowStep) return null;
  const button = node('button', 'btn btn--ghost btn--block meet-calendar-entry', t('meetCalendar.entry'));
  button.type = 'button';
  button.addEventListener('click', onOpen);
  return button;
}

function ensureStyles() {
  ensureV2Styles(document, 'couple');
  if (!document.head || typeof document.querySelector !== 'function') return;
  if (document.querySelector('link[data-meet-calendar-style]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('../public/assets/meet-calendar.css', import.meta.url).href;
  link.setAttribute('data-meet-calendar-style', '');
  document.head.appendChild(link);
}

const dateLabel = date => {
  const [year, month, day] = date.split('-').map(Number);
  return t('meetCalendar.date', { year, month, day });
};

export function renderMeetCalendar({ today, calculate, onBack }) {
  ensureStyles();
  const root = node('section', 'v2-steps v2-steps--couple meet-calendar');
  const head = node('div', 'v2-steps__head');
  const back = backButton();
  back.classList.add('tap-hit');
  back.addEventListener('click', onBack);
  head.appendChild(back);
  head.appendChild(node('h1', 'v2-steps__title', t('meetCalendar.title')));
  root.appendChild(head);
  root.appendChild(node('p', 't-body', t('meetCalendar.help')));

  const nav = node('div', 'meet-calendar__nav');
  const previous = node('button', 'v2-steps__back', t('meetCalendar.previousSymbol'));
  const next = node('button', 'v2-steps__back', t('meetCalendar.nextSymbol'));
  previous.type = next.type = 'button';
  previous.setAttribute('aria-label', t('meetCalendar.previous'));
  next.setAttribute('aria-label', t('meetCalendar.next'));
  const title = node('h2', 't-h2 meet-calendar__month');
  title.setAttribute('aria-live', 'polite');
  nav.appendChild(previous);
  nav.appendChild(title);
  nav.appendChild(next);
  root.appendChild(nav);

  const grid = node('div', 'meet-calendar__grid');
  grid.setAttribute('role', 'group');
  root.appendChild(grid);
  const legend = node('ul', 'meet-calendar__legend');
  for (const band of BANDS) {
    const item = node('li', 't-caption');
    const shape = node('span', 'meet-calendar__mark', SHAPES[band]);
    shape.setAttribute('data-band', band);
    shape.setAttribute('aria-hidden', 'true');
    item.appendChild(shape);
    item.appendChild(node('span', '', t(`meetCalendar.band.${band}`)));
    legend.appendChild(item);
  }
  root.appendChild(legend);
  root.appendChild(node('p', 't-caption meet-calendar__legend-note', t('meetCalendar.legend')));
  const selected = node('section', 'meet-calendar__detail');
  selected.setAttribute('aria-live', 'polite');
  selected.setAttribute('aria-atomic', 'true');
  selected.hidden = true;
  root.appendChild(selected);
  root.appendChild(node('h2', 't-h2 meet-calendar__top-title', t('meetCalendar.top')));
  const top = node('ol', 'meet-calendar__top');
  root.appendChild(top);
  const noTop = node('p', 't-body', t('meetCalendar.noTop'));
  root.appendChild(noTop);
  let offset = 0;
  const draw = () => {
    const month = monthAt(today, offset);
    const [year, monthNumber] = month.split('-').map(Number);
    title.textContent = t('meetCalendar.month', { year, month: monthNumber });
    grid.setAttribute('aria-label', title.textContent);
    previous.disabled = offset === 0;
    next.disabled = offset === 1;
    grid.replaceChildren();
    top.replaceChildren();
    selected.replaceChildren();
    selected.hidden = true;
    for (let i = 0; i < 7; i++) {
      const weekday = node('span', 't-caption meet-calendar__weekday', t(`meetCalendar.weekdayShort.${i}`));
      weekday.setAttribute('role', 'img');
      weekday.setAttribute('aria-label', t(`meetCalendar.weekday.${i}`));
      grid.appendChild(weekday);
    }
    const start = new Date(`${month}-01T12:00:00Z`).getUTCDay();
    for (let i = 0; i < start; i++) {
      const empty = node('span', 'meet-calendar__empty');
      empty.setAttribute('aria-hidden', 'true');
      grid.appendChild(empty);
    }
    const days = monthDays(month, calculate);
    const buttons = [];
    for (const day of days) {
      const button = node('button', 'meet-calendar__day');
      button.type = 'button';
      button.setAttribute('data-date', day.date);
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-label', t('meetCalendar.dayLabel', { date: dateLabel(day.date), band: t(`meetCalendar.band.${day.band}`) }));
      if (day.date === today) button.setAttribute('aria-current', 'date');
      button.appendChild(node('span', '', String(Number(day.date.slice(-2)))));
      const shape = node('span', 'meet-calendar__mark', SHAPES[day.band]);
      shape.setAttribute('data-band', day.band);
      shape.setAttribute('aria-hidden', 'true');
      button.appendChild(shape);
      button.addEventListener('click', () => {
        for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
        selected.replaceChildren(node('h2', 't-label', dateLabel(day.date)),
          node('p', 't-label meet-calendar__band-label', t(`meetCalendar.band.${day.band}`)), node('p', 't-body', day.line));
        selected.hidden = false;
      });
      buttons.push(button);
      grid.appendChild(button);
    }
    const recommendations = topMeetDays(days, today);
    noTop.hidden = recommendations.length > 0;
    top.hidden = recommendations.length === 0;
    for (const day of recommendations) {
      const item = node('li', 'meet-calendar__recommendation');
      item.setAttribute('data-date', day.date);
      item.appendChild(node('h3', 't-label', dateLabel(day.date)));
      item.appendChild(node('p', 't-body', day.line));
      top.appendChild(item);
    }
  };
  previous.addEventListener('click', () => { if (offset === 1) { offset = 0; draw(); } });
  next.addEventListener('click', () => { if (offset === 0) { offset = 1; draw(); } });
  draw();
  return root;
}
