import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { todayLineBand, todayLineFromScore, TODAY_LINE_BANDS } from './homeTodayLine.js';
import { generateDaily } from '../engine/fortune.js';
import { toBand } from '../engine/score.js';
import { judgeToday } from '../engine/judge.js';
import { talkRules } from './todayTalk.js';

const person = { birth: '1990-05-17', hour: 9 };

test('HT1 밴드 = 오늘 면이 읽는 값과 같은 함수 · 같은 입력 (날짜 격자 366일)', () => {
  const seen = new Set();
  for (let i = 0; i < 366; i += 1) {
    const d = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
    const favor = judgeToday({ birth: person.birth, hour: person.hour, when: d }, {}).today.favor;
    const got = todayLineBand(person, d);
    assert.equal(got, favor ? favor.band : null, d);
    if (got) assert.ok(TODAY_LINE_BANDS.includes(got), d);
    seen.add(got);
  }
  assert.ok(seen.size >= 2, '격자에서 밴드가 한 가지뿐이면 이 시험은 아무것도 못 잰다');
});

test('HT2 생일이 없으면 null · 던지지 않는다', () => {
  for (const p of [null, undefined, {}, { birth: '' }, { birth: 5 }]) assert.equal(todayLineBand(p, '2026-12-11'), null);
});

test('HT3 시계 0 — when 없으면 엔진이 던진다(조용히 오늘로 떨어지지 않는다)', () => {
  assert.throws(() => todayLineBand(person, undefined), TypeError);
});

test('HT4 모듈은 시드·시계·DOM 을 부르지 않는다', () => {
  const src = fs.readFileSync(new URL('./homeTodayLine.js', import.meta.url), 'utf8')
    .split('\n').filter((l) => !/^\s*(\*|\/\*|\/\/)/.test(l)).join('\n');
  assert.ok(!/hashSeed|Date\.now|new Date\(|document\.|localStorage/.test(src));
});

test('HT5 점수 판 홈 문장 = 결과 머리 점수의 밴드(366일)', () => {
  const read = (n) => JSON.parse(fs.readFileSync(new URL(`../content/ko/${n}.json`, import.meta.url), 'utf8'));
  const pack = Object.fromEntries(['fragments', 'actions', 'lucky', 'chemistry', 'timeline']
    .map((k) => [k, read(k === 'fragments' ? 'fortune' : k)]));
  const want = { good: 'good', mid: 'neutral', caution: 'caution' };
  const seen = new Set();
  for (let i = 0; i < 366; i += 1) {
    const d = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
    const score = generateDaily({ ...person, mode: 'general' }, d, pack).scores.overall;
    const got = todayLineFromScore(person, d, pack);
    assert.equal(got, want[toBand(score)], d);
    seen.add(got);
  }
  assert.equal(seen.size, 3);
  assert.equal(todayLineFromScore(person, '2026-12-11', null), null);
});

// The today conversation (v2TodayTalk) answers from the saju verdict, not from the score.
test('HT6 the home line and the answer of the today conversation never disagree (366 days)', () => {
  const side = { good: 'good', smooth: 'good', neutral: 'mid', caution: 'caution', hard: 'caution' };
  const seen = new Set();
  for (let i = 0; i < 366; i += 1) {
    const d = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
    const { favor } = judgeToday({ birth: person.birth, hour: person.hour, when: d }, {}).today;
    const daily = { scores: { overall: 80 }, timeline: [{ slot: 'morning', score: 80 }], favor };
    const line = todayLineBand(person, d);
    assert.equal(talkRules({}, daily).answer, line ? `day.${side[line]}` : 'nobirth.day', d);
    seen.add(side[line]);
  }
  assert.ok(['good', 'mid', 'caution'].every((s) => seen.has(s)));
});

test('HT7 app.js leaves the score line only for the screens without the conversation', () => {
  const src = fs.readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  const body = src.slice(src.indexOf('function homeTodayLine('), src.indexOf('function homeTodayLine(') + 1100);
  assert.match(body, /const talk = flag\('v2TodayTalk'\) === true && \['ko', 'vi'\]\.includes\(getLanguage\(\)\);/);
  assert.match(body, /flag\('v2Category4'\) === true && !talk\s*\? todayLineFromScore\(/);
});
