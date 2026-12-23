/**
 * 윤달 「몰라요」 ∧ 두 후보 — v2 오늘 면 만세력(판정 `0360` §9 D-4 · D-5 · §11-3 4 · 11장 §2-b).
 *
 *   A1 ★빠진 기둥 = 시주 빈 자리와 **같은 상태** — 트레이스에 없는 기둥은 라벨도 값도 null(라벨만 세우지 않는다).
 *      남은 기둥 = 라벨 + 디스크 간지 값(라벨 수 = 값 수).
 *   A2 `{precisionNote}` = `.3`(calendar 윤달) 먼저 · 생시도 모르면 `.1` 이 뒤에(D-5 · 둘 다 그 층을 바꾼다).
 *      생시를 알면 `.3` 하나.
 *   A3 양력 사용자 만세력 = 옛 꼴 그대로(시주만 빈다 · 노트 `.1` 하나 · 시주 있으면 노트 키 없음).
 *   A4 화면이 그리는 트레이스 = 라우트가 넘긴 음력 입력 그대로(`judgeToday` 두 자리에 음력 칸이 실린다 — 소스로 잰다).
 * ⚠️안 보는 것: 픽셀(캡처 `_workspace/0360/O1/`) · 다른 도구(주사위 · 펜듈럼 · 수정구는 이 갈래에서 후보가 아니다 · plan.js 조건).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { judgeToday } from '../engine/judge.js';
import { stepTwoReaction } from './screens/v2-today-steps.js';
import { readBirthEntry, lunarTableFor, v2PersonOf } from './lunarCalendar.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
const GANJI = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/ganji.json'), 'utf8'));
const name = (p) => GANJI[`ganji.stem.${p.stem}`] + GANJI[`ganji.branch.${p.branch}`];
const WHEN = '2026-09-21';
const LEAP_NOTE = PACK['step.precisionNote-fillLater.3'];
const HOUR_NOTE = PACK['step.precisionNote-fillLater.1'];

function leapUnknownTrace(text, hour) {
  const r = readBirthEntry({ text, cal: 'lunar', leap: null }, lunarTableFor('KR'));
  const p = v2PersonOf({ birth: r.birth, hour, cal: r.meta });
  assert.ok(p.birthCandidates, `${text} 는 두 후보여야 한다`);
  const input = { birth: p.birth, hour: p.hour, when: WHEN };
  for (const k of ['calendar', 'leapMonth', 'lunarDate', 'birthCandidates']) input[k] = p[k];
  return judgeToday(input, {});
}

test('A1 a missing pillar stands like the empty hour slot — no label without a value', () => {
  let n = 0;
  for (const text of ['1995.08.15', '1990.05.10', '2006.07.03']) {
    for (const hour of [undefined, 9]) {
      const tr = leapUnknownTrace(text, hour);
      const r = stepTwoReaction(PACK, tr, 'almanac', GANJI);
      const pillars = tr.calendar.pillars || {};
      for (const k of ['year', 'month', 'day', 'hour']) {
        if (pillars[k]) {
          assert.ok(r.pillars[k], `${text} ${k} 기둥이 있는데 라벨이 없다`);
          assert.equal(r.pillarValues[k], name(pillars[k]));
        } else {
          assert.equal(r.pillars[k], null, `${text} ${k} 기둥이 없는데 라벨이 섰다`);
          assert.equal(r.pillarValues[k], null);
        }
      }
      assert.equal(pillars.day, undefined, '일주는 늘 빠진다(11장 §2-b · 0/959)');
      n++;
    }
  }
  assert.equal(n, 6);
});

test('A2 precision notes — .3 first, then .1 when the hour is unknown too', () => {
  const noHour = stepTwoReaction(PACK, leapUnknownTrace('1995.08.15', undefined), 'almanac', GANJI);
  assert.deepEqual(noHour.precisionNotes, [LEAP_NOTE, HOUR_NOTE]);
  assert.equal(noHour.precisionNote, LEAP_NOTE);
  const withHour = stepTwoReaction(PACK, leapUnknownTrace('1995.08.15', 9), 'almanac', GANJI);
  assert.deepEqual(withHour.precisionNotes, [LEAP_NOTE]);
});

test('A3 solar users — the old almanac shape', () => {
  const noHour = stepTwoReaction(PACK, judgeToday({ birth: '1990-05-17', hour: undefined, when: WHEN }, {}), 'almanac', GANJI);
  assert.deepEqual(noHour.precisionNotes, [HOUR_NOTE]);
  assert.equal(noHour.precisionNote, HOUR_NOTE);
  for (const k of ['year', 'month', 'day']) assert.ok(noHour.pillars[k]);
  const withHour = stepTwoReaction(PACK, judgeToday({ birth: '1990-05-17', hour: 9, when: WHEN }, {}), 'almanac', GANJI);
  assert.equal('precisionNote' in withHour, false);
  assert.equal('precisionNotes' in withHour, false);
});

test('A4 the face judges the input the route gave (lunar keys reach every judgeToday call)', () => {
  const src = readFileSync(join(ROOT, 'web/screens/v2-today-steps.js'), 'utf8');
  const calls = src.match(/judgeToday\(([^)]*)/g) || [];
  /* The fourth call is the seven-day week chart (12/24): the same judgeInput, on each of the days ahead. */
  assert.deepEqual(calls, ['when', 'when', 'date', 'when'].map(day => `judgeToday(judgeInput(person, ${day}`), '음력 칸이 안 실리거나 호출 자리가 바뀌었다');
});
