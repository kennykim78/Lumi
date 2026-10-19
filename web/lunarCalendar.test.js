/**
 * `web/lunarCalendar.js` 잠금 — 「나」의 생일 칸이 달력 갈래를 알고 읽는다(판정 `0360` §10-3 ⑤ · §10-5 · §9 Q-1 · Q-3).
 *
 *   C1 양력 읽기 = 옛 읽기와 같은 값(숫자 8 자리 → 'YYYY-MM-DD' · 메타 없음 · 빈칸/덜 친 칸).
 *   C2 ★음력 읽기 = 원표(KASI 원본 픽스처)에서 **따로 찾은** 양력 — 모듈 코드를 안 빌린다.
 *      그리고 그 값은 `digitsToISO(같은 글자)` 가 아니다(§10-5 「조용히 틀린다」를 잠근다).
 *   C3 윤달 있는 달 — 답 셋(아니요 · 윤달이에요 · 몰라요/안 고름) · 몰라요 = 평달 후보가 저장 양력 · 메타 leap null.
 *   C4 한쪽만 있는 날 — 없는 쪽을 고르면 lunarInvalid · 몰라요면 있는 쪽 하나(§10-3 ⑤).
 *   C5 ★표 밖 — 음력 연 ≤ 1939 · ≥ 2031 · 표 끝 뒤(2030-12-08) = lunarOutOfRange (L2 qa 넘김 틈).
 *   C6 패널 달 길이 = 두 달 중 긴 쪽 · 윤달 있음 표지.
 *   C7 Q-1 — 칸 보임 = 그 나라 표가 있다 · 플래그는 「처음 골라진 칸」만 · VN(표 없음) ∧ 플래그 true = 칸 없음 · 양력.
 *   C8 Q-3 — 표시 글자: 양력 = 호출부 꼴 바이트 그대로 · 음력 = 「음력 YYYY.MM.DD」 · 윤달이면 「 (윤달)」 · 몰라요 표지 없음.
 *   C9 설정 다시 열기 — 메타 → 칸 값(음력 날짜 글자 · 음력 · 윤달 답) 복원.
 * ⚠️안 보는 것: DOM(칸 · 패널 · 윤달 줄 렌더 — `web/selfBirthField.test.js` 실렌더) · 저장(`web/selfBirthCal.test.js`) · VN 표(없다).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  readBirthEntry, lunarTableFor, calendarChoice, lunarMonthView, birthLabelOf, entryFromMeta, LUNAR_YEARS,
} from './lunarCalendar.js';
import { digitsToISO } from './ui/birthField.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const RAW = JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/external/kasi-lunar-1940-2030.json'), 'utf8'));
const TABLE = lunarTableFor('KR');

/** 원표에서 음력 좌표 → 양력 날짜(없으면 null) — ★모듈을 안 부른다. */
function rawSolar(y, m, d, leap) {
  const want = leap ? '윤' : '평';
  const hit = RAW.days.filter((r) => Number(r.lunYear) === y && Number(r.lunMonth) === m && Number(r.lunDay) === d
    && r.lunLeapmonth === want);
  assert.ok(hit.length <= 1, `원표 좌표 중복 ${y}-${m}-${d} ${want}`);
  return hit.length ? hit[0].date : null;
}
const tr = (key, vars) => {
  const s = key.split('.').reduce((a, k) => (a == null ? a : a[k]), KO);
  assert.equal(typeof s, 'string', `ko 키 없음 ${key}`);
  return s.split('{date}').join(vars && vars.date != null ? vars.date : '{date}');
};

test('C1 solar read = the old read (8 digits to ISO · no meta)', () => {
  assert.deepEqual(readBirthEntry({ text: '1997.07.15', cal: 'solar', leap: null }, TABLE),
    { status: 'ok', birth: '1997-07-15', meta: null });
  assert.deepEqual(readBirthEntry({ text: '', cal: 'solar', leap: null }, TABLE), { status: 'empty' });
  assert.deepEqual(readBirthEntry({ text: '1997.07', cal: 'solar', leap: null }, TABLE), { status: 'incomplete' });
  // 표 없는 나라(VN)는 음력을 못 고른다 — 읽기는 늘 양력.
  assert.deepEqual(readBirthEntry({ text: '19970715', cal: 'solar', leap: null }, null),
    { status: 'ok', birth: '1997-07-15', meta: null });
  // 옛 읽기 경로(digitsToISO)와 같은 값 — 양력 사용자 바이트 동일.
  for (const text of ['1990.05.17', '2000.02.29', '1940-01-06', '19851224']) {
    assert.equal(readBirthEntry({ text, cal: 'solar', leap: null }, TABLE).birth, digitsToISO(text));
  }
});

test('C2 lunar read = the raw KASI solar date, never digitsToISO of the same text', () => {
  const samples = [[1997, 6, 15], [1990, 3, 15], [1940, 1, 1], [2016, 12, 29], [1984, 10, 1]];
  let n = 0;
  for (const [y, m, d] of samples) {
    const text = `${y}.${String(m).padStart(2, '0')}.${String(d).padStart(2, '0')}`;
    const want = rawSolar(y, m, d, false);
    assert.ok(want, `원표에 평달 ${text} 이 없다 — 표본이 썩었다`);
    const got = readBirthEntry({ text, cal: 'lunar', leap: false }, TABLE);
    assert.equal(got.status, 'ok', text);
    assert.equal(got.birth, want, `${text} 음력 → ${got.birth} (원표 ${want})`);
    assert.notEqual(got.birth, digitsToISO(text), `${text}: 음력 칸이 양력처럼 읽혔다(§10-5)`);
    assert.deepEqual(got.meta, { v: 1, cal: 'lunar', lunar: digitsToISO(text), leap: false, solar: want });
    n++;
  }
  assert.equal(n, 5);
});

test('C3 a leap month — the three answers (no · leap · unknown/none)', () => {
  // 1995 음 8월 · 윤8월 (판 17c ③ 표본)
  const normal = rawSolar(1995, 8, 15, false);
  const leap = rawSolar(1995, 8, 15, true);
  assert.ok(normal && leap && normal !== leap, '원표 표본이 썩었다');
  const ask = (a) => readBirthEntry({ text: '1995.08.15', cal: 'lunar', leap: a }, TABLE);
  assert.deepEqual(ask(false), { status: 'ok', birth: normal, meta: { v: 1, cal: 'lunar', lunar: '1995-08-15', leap: false, solar: normal } });
  assert.deepEqual(ask(true), { status: 'ok', birth: leap, meta: { v: 1, cal: 'lunar', lunar: '1995-08-15', leap: true, solar: leap } });
  // 몰라요 = 안 고름 = leap null(§10-3 ⑤) · 저장 양력 = 평달 후보(v1 소비처 · 덱 시드 · L3 D-3)
  assert.deepEqual(ask(null), { status: 'ok', birth: normal, meta: { v: 1, cal: 'lunar', lunar: '1995-08-15', leap: null, solar: normal } });
  // 윤달 없는 달에서는 묻지 않는다 — 답이 무엇이든 평달 하나로 확정(03장 §2 첫 줄)
  for (const a of [null, true, false]) {
    const r = readBirthEntry({ text: '1997.06.15', cal: 'lunar', leap: a }, TABLE);
    assert.equal(r.status, 'ok');
    assert.equal(r.meta.leap, false, `윤달 없는 달에 leap ${a} 가 남았다`);
  }
});

test('C4 a day that exists in only one of the two months', () => {
  // 1995 음 8월 = 30 일 · 윤8월 = 29 일 → 30 일은 평달에만
  assert.ok(rawSolar(1995, 8, 30, false) && !rawSolar(1995, 8, 30, true), '원표 표본이 썩었다(8월 30 · 윤8월 29)');
  const ask = (a) => readBirthEntry({ text: '1995.08.30', cal: 'lunar', leap: a }, TABLE);
  assert.deepEqual(ask(true), { status: 'lunarInvalid' }, '없는 쪽을 고르면 인라인 오류(자동 고침 0)');
  assert.equal(ask(false).birth, rawSolar(1995, 8, 30, false));
  const unk = ask(null);
  assert.equal(unk.status, 'ok');
  assert.equal(unk.birth, rawSolar(1995, 8, 30, false), '몰라요면 있는 쪽 하나로 확정');
  // 소월 30 일 · 없는 달 · 0 일
  assert.deepEqual(readBirthEntry({ text: '1997.06.30', cal: 'lunar', leap: null }, TABLE), { status: 'lunarInvalid' });
  assert.deepEqual(readBirthEntry({ text: '1997.13.01', cal: 'lunar', leap: null }, TABLE), { status: 'lunarInvalid' });
  assert.deepEqual(readBirthEntry({ text: '1997.06.00', cal: 'lunar', leap: null }, TABLE), { status: 'lunarInvalid' });
  assert.deepEqual(readBirthEntry({ text: '1997.06.31', cal: 'lunar', leap: null }, TABLE), { status: 'lunarInvalid' });
});

test('C5 outside the table = lunarOutOfRange (1939 and below · 2031 and up · after the table end)', () => {
  assert.deepEqual(LUNAR_YEARS, { min: 1940, max: 2030 });
  const out = ['1939.12.01', '1939.11.22', '1938.03.10', '1900.01.01', '2031.01.01', '2099.05.05', '2030.12.08', '2030.12.30'];
  for (const text of out) {
    for (const leap of [null, false, true]) {
      assert.deepEqual(readBirthEntry({ text, cal: 'lunar', leap }, TABLE), { status: 'lunarOutOfRange' }, `${text} leap ${leap}`);
    }
  }
  // 경계 안: 음력 1940-01-01 · 2030-12-07 (표 끝날)
  assert.equal(readBirthEntry({ text: '1940.01.01', cal: 'lunar', leap: null }, TABLE).status, 'ok');
  const last = readBirthEntry({ text: '2030.12.07', cal: 'lunar', leap: null }, TABLE);
  assert.equal(last.status, 'ok');
  assert.equal(last.birth, rawSolar(2030, 12, 7, false));
});

test('C6 the panel month length = the longer of the two months · leap marker', () => {
  assert.deepEqual(lunarMonthView(TABLE, 1995, 8), { days: 30, hasLeap: true });
  assert.deepEqual(lunarMonthView(TABLE, 1997, 6), { days: 29, hasLeap: false });
  // 원표에서 따로 센 달 길이(평달·윤달 중 긴 쪽)와 같다 — 윤달 있는 덩어리 전수
  let n = 0;
  const leaps = new Set(RAW.days.filter((r) => r.lunLeapmonth === '윤').map((r) => `${r.lunYear}-${Number(r.lunMonth)}`));
  for (const key of leaps) {
    const [y, m] = key.split('-').map(Number);
    const len = (lp) => RAW.days.filter((r) => Number(r.lunYear) === y && Number(r.lunMonth) === m && r.lunLeapmonth === (lp ? '윤' : '평')).length;
    assert.deepEqual(lunarMonthView(TABLE, y, m), { days: Math.max(len(false), len(true)), hasLeap: true }, key);
    n++;
  }
  assert.equal(n, 33, '윤달 덩어리 33(02장) — 원표가 바뀌었다');
  assert.equal(lunarMonthView(TABLE, 1938, 1), null);
  assert.equal(lunarMonthView(TABLE, 2031, 1), null);
  assert.equal(lunarMonthView(null, 1995, 8), null);
});

test('C7 Q-1 — the lunar choice shows when the country has a table · the flag only picks the first selection', () => {
  assert.ok(lunarTableFor('KR'), 'KR 표');
  assert.equal(lunarTableFor('VN'), null, '⛔KASI 표를 VN 에 빌리지 않는다');
  assert.equal(lunarTableFor('XX'), null);
  assert.deepEqual(calendarChoice({ country: 'KR', lunarFlag: false }), { lunarAvailable: true, defaultCal: 'solar' });
  assert.deepEqual(calendarChoice({ country: 'KR', lunarFlag: true }), { lunarAvailable: true, defaultCal: 'lunar' });
  // ★잠금: 플래그 true ∧ 표 없음 → 양력 기본 · 칸 없음
  assert.deepEqual(calendarChoice({ country: 'VN', lunarFlag: true }), { lunarAvailable: false, defaultCal: 'solar' });
  assert.deepEqual(calendarChoice({ country: 'VN', lunarFlag: false }), { lunarAvailable: false, defaultCal: 'solar' });
});

test('C8 Q-3 — the date label: solar = the caller format byte-for-byte · lunar = 「음력 …」 (+ 「 (윤달)」)', () => {
  const fmt = (b) => b.replace(/-/g, '. ');
  assert.equal(birthLabelOf('1990-05-17', null, fmt, tr), '1990. 05. 17');
  assert.equal(birthLabelOf('1990-05-17', undefined, (b) => b, tr), '1990-05-17');
  const solar = rawSolar(1990, 3, 15, false);
  const meta = (leap, s = solar) => ({ v: 1, cal: 'lunar', lunar: '1990-03-15', leap, solar: s });
  assert.equal(birthLabelOf(solar, meta(false), fmt, tr), '음력 1990.03.15');
  assert.equal(birthLabelOf(solar, meta(null), fmt, tr), '음력 1990.03.15', '몰라요 = 표지 없음');
  assert.equal(birthLabelOf(solar, meta(true), fmt, tr), '음력 1990.03.15 (윤달)');
  // 메타가 저장 양력과 안 맞으면 양력 꼴(낡은 메타를 믿지 않는다)
  assert.equal(birthLabelOf('1990-05-17', meta(true), fmt, tr), '1990. 05. 17');
  assert.equal(KO.birth.lunarDateLabel, '음력 {date}');
  assert.equal(KO.birth.leapMonthMark, '(윤달)');
});

test('C9 settings reopen — meta back to the field (lunar date text · lunar · leap answer)', () => {
  assert.deepEqual(entryFromMeta(null, '1990-05-17'), { text: '1990.05.17', cal: 'solar', leap: null });
  const solar = rawSolar(1995, 8, 15, true);
  assert.deepEqual(entryFromMeta({ v: 1, cal: 'lunar', lunar: '1995-08-15', leap: true, solar }, solar),
    { text: '1995.08.15', cal: 'lunar', leap: true });
  assert.deepEqual(entryFromMeta(null, ''), { text: '', cal: 'solar', leap: null });
  // 한 바퀴: 칸 → 읽기 → 메타 → 칸 (답 셋 전부)
  for (const leap of [true, false, null]) {
    const r = readBirthEntry({ text: '1995.08.15', cal: 'lunar', leap }, TABLE);
    assert.deepEqual(entryFromMeta(r.meta, r.birth), { text: '1995.08.15', cal: 'lunar', leap });
  }
});
