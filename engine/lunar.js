/**
 * Lunar -> solar date converter (pure, portable, country-agnostic).
 *
 * Order 0360 L2 · design _workspace/0360/L1/design.md (b) and (g) · spec-v2 ch.03 s1-s2.
 *
 * Layer rule (invariant #1): this module never loads a calendar table by itself. The caller
 * passes one in (KR: locale/kr/lunarTable.js, generated from the KASI source by
 * tools/lunar-table-gen.mjs). A VN table, when it exists, is a different table passed the same
 * way. No host globals, no network, no storage, no clock, no locale strings - input in, value out.
 *
 * Table shape (see the generated file header):
 *   { firstYear, years: [int...], first: {y,m,d,leap,solar}, last: {y,m,d,leap,solar} }
 *   years[i] = lunar year firstYear+i: bit k = k-th month of that year (in order; leap month N
 *   follows month N) has 30 days, else 29; bits 13.. = leap month number (0 = none).
 *   first/last bound the table to the day. The month holding `last` has an unknown length.
 *
 * Results:
 *   lunarToSolar(table, {y, m, d, leap})
 *     leap true | false  -> that month only
 *     leap null          -> both candidates when the year has a leap month m:
 *                           {status:'ok', dates:[normalIso, leapIso]}
 *                           if the day exists in only one of them -> that one (0360 s10-3 (5))
 *     {status:'ok', dates:[iso]} | {status:'invalid'} (no such day / malformed query)
 *     | {status:'unknown'} (outside the table - cannot tell)
 *   lunarMonthInfo(table, y)
 *     {status:'ok', leapMonth: n|null, partial: bool, months:[{m, leap, days, from, to}]}
 *     | {status:'unknown'}. days = 29|30, or null when the table ends inside that month.
 *     from/to = first/last day the table covers in that month. partial = the table does not
 *     cover the whole year (then leapMonth only speaks for the covered months).
 *
 * Merging two candidates into one reading (ch.11 s2-b) is NOT here - that is row L3.
 */

const LEAP_SHIFT = 13;
const LEN_MASK = (1 << LEAP_SHIFT) - 1;

/* civil date <-> day number (days since 1970-01-01), proleptic Gregorian, integer only */
function daysFromCivil(y, m, d) {
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const mp = (m + 9) % 12;
  const doy = Math.floor((153 * mp + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

function civilFromDays(n) {
  const z = n + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  const y = yoe + era * 400 + (m <= 2 ? 1 : 0);
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function isoToDays(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return daysFromCivil(y, m, d);
}

const rank = (m, leap) => m * 2 + (leap ? 1 : 0);

function checkTable(table) {
  if (!table || !Array.isArray(table.years) || !Number.isInteger(table.firstYear) || !table.first || !table.last) {
    throw new Error('lunar: malformed table');
  }
}

/** Months of year index i in order: [{m, leap, len}] (first year starts at first.m). */
function monthsOfYear(table, i) {
  const word = table.years[i];
  const bits = word & LEN_MASK;
  const leapM = word >> LEAP_SHIFT;
  const startM = i === 0 ? table.first.m : 1;
  const out = [];
  for (let m = startM; m <= 12; m++) {
    out.push({ m, leap: false });
    if (m === leapM) out.push({ m, leap: true });
  }
  out.forEach((e, k) => { e.len = (bits >> k) & 1 ? 30 : 29; });
  return { months: out, leapM };
}

/** Day number of day 1 of the first month of year index i. */
function yearStart(table, i) {
  let n = isoToDays(table.first.solar) - (table.first.d - 1);
  for (let j = 0; j < i; j++) {
    for (const e of monthsOfYear(table, j).months) n += e.len;
  }
  return n;
}

function resolveOne(table, y, m, d, leap) {
  const i = y - table.firstYear;
  const { first, last } = table;
  const r = rank(m, leap);
  if (y === first.y && r < rank(first.m, first.leap)) return { s: 'unknown' };
  if (y === last.y && r > rank(last.m, last.leap)) return { s: 'unknown' };
  const { months } = monthsOfYear(table, i);
  let start = yearStart(table, i);
  let entry = null;
  for (const e of months) {
    if (e.m === m && e.leap === leap) { entry = e; break; }
    start += e.len;
  }
  if (!entry) return { s: 'invalid' };
  const isFirst = y === first.y && m === first.m && leap === first.leap;
  const isLast = y === last.y && m === last.m && leap === last.leap;
  if (isFirst && d < first.d) return { s: 'unknown' };
  if (isLast && d > last.d) return { s: 'unknown' };
  if (!isLast && d > entry.len) return { s: 'invalid' };
  return { s: 'ok', iso: civilFromDays(start + d - 1) };
}

function validQuery(q) {
  return !!q && typeof q === 'object'
    && Number.isInteger(q.y) && Number.isInteger(q.m) && Number.isInteger(q.d)
    && q.m >= 1 && q.m <= 12 && q.d >= 1 && q.d <= 30
    && (q.leap === true || q.leap === false || q.leap === null);
}

export function lunarToSolar(table, query) {
  checkTable(table);
  if (!validQuery(query)) return { status: 'invalid' };
  const { y, m, d, leap } = query;
  const lastYear = table.firstYear + table.years.length - 1;
  if (y < table.firstYear || y > lastYear) return { status: 'unknown' };
  const single = (res) => (res.s === 'ok' ? { status: 'ok', dates: [res.iso] } : { status: res.s });
  if (leap !== null) return single(resolveOne(table, y, m, d, leap));
  const normal = resolveOne(table, y, m, d, false);
  const { leapM } = monthsOfYear(table, y - table.firstYear);
  if (leapM !== m) return single(normal);
  const leapRes = resolveOne(table, y, m, d, true);
  if (normal.s === 'ok' && leapRes.s === 'ok') return { status: 'ok', dates: [normal.iso, leapRes.iso] };
  if (normal.s === 'unknown' || leapRes.s === 'unknown') return { status: 'unknown' };
  if (normal.s === 'ok') return { status: 'ok', dates: [normal.iso] };
  if (leapRes.s === 'ok') return { status: 'ok', dates: [leapRes.iso] };
  return { status: 'invalid' };
}

export function lunarMonthInfo(table, y) {
  checkTable(table);
  const lastYear = table.firstYear + table.years.length - 1;
  if (!Number.isInteger(y) || y < table.firstYear || y > lastYear) return { status: 'unknown' };
  const { first, last } = table;
  const { months } = monthsOfYear(table, y - table.firstYear);
  const covered = months.filter((e) => !(y === last.y && rank(e.m, e.leap) > rank(last.m, last.leap)));
  const out = covered.map((e) => {
    const isFirst = y === first.y && e.m === first.m && e.leap === first.leap;
    const isLast = y === last.y && e.m === last.m && e.leap === last.leap;
    const days = isLast ? (last.d === 30 ? 30 : null) : e.len;
    return { m: e.m, leap: e.leap, days, from: isFirst ? first.d : 1, to: isLast ? last.d : e.len };
  });
  const leapEntry = out.find((e) => e.leap);
  const tail = out[out.length - 1];
  const partial = (y === first.y && !(first.m === 1 && !first.leap && first.d === 1))
    || (y === last.y && (covered.length < months.length || tail.days === null || tail.to !== tail.days));
  return { status: 'ok', leapMonth: leapEntry ? leapEntry.m : null, partial, months: out };
}
