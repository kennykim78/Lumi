/**
 * `render-match` 자기 검사 — ★**이 자를 만들게 한 원래 결함을 첫 케이스로 넣는다**(우리 조항).
 *
 * 원래 결함(`0113`): `signal.bars.locked` = 「남은 분석 **{n}**개」로 화면을 재려다
 * `includes` 가 빗나가 **떠 있는 것을 0 으로** 셌다. 그리고 `lumi:country` 키가 없어
 * **대조군 둘이 같은 나라**였다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin } from 'node:path';
import { renderedHas, isTemplate, parts, controlSplit, MIN_PART } from './render-match.mjs';

const ROOT = pjoin(dirname(fileURLToPath(import.meta.url)), '..');
const KO = JSON.parse(readFileSync(pjoin(ROOT, 'i18n/ko.json'), 'utf8'));
const tr = (k) => k.split('.').reduce((n, p) => (n == null ? undefined : n[p]), KO);

test('RM1 ★★원래 결함 — 「남은 분석 {n}개」로 「남은 분석 3개」를 맞힌다', () => {
  const canonical = tr('signal.bars.locked');
  assert.ok(isTemplate(canonical), `정본이 틀이 아니다: ${canonical}`);
  const screen = '잘 맞는 5가지 대화 61 취향 76 남은 분석 3개 첫 문장 추천';
  // ★옛 방식(그대로 includes)은 빗나간다 — 그게 `0113` 의 0 이었다.
  assert.equal(screen.includes(canonical), false, '옛 방식이 맞으면 이 자를 만들 이유가 없다');
  assert.equal(renderedHas(screen, canonical), true, '★틀로 화면을 못 잰다');
});

test('RM2 틀이 아니면 옛 동작과 같다(회귀 0)', () => {
  assert.equal(renderedHas('가나다 리포트 받기 라마', tr('report.cta')), true);
  assert.equal(renderedHas('아무것도 없음', tr('report.cta')), false);
});

test('RM3 ★조각이 **전부** 있어야 한다 — 하나만 걸리면 거짓 양성이다', () => {
  const canonical = '남은 분석 {n}개가 기다려요';
  assert.equal(renderedHas('남은 분석 3개가 기다려요', canonical), true);
  assert.equal(renderedHas('남은 분석 3개', canonical), false, '★뒤 조각이 없는데 맞다고 했다');
});

test('RM4 ★너무 짧은 조각으로는 안 맞힌다(모르면 「있다」라고 안 한다)', () => {
  // 조각이 전부 1글자 이하 → 판정 불가 = false
  assert.equal(renderedHas('아무 화면', '{a}·{b}'), false);
  assert.equal(MIN_PART >= 2, true);
  assert.deepEqual(parts('남은 분석 {n}개'), ['남은 분석', '개']);
});

test('RM5 ★★대조군 확인 — 두 판이 같으면 「차이 없음」이 아니라 「대조군이 아님」일 수 있다', () => {
  const same = controlSplit({ a: 1 }, { a: 1 }, 'lumi:country');
  assert.equal(same.split, false);
  assert.match(same.note, /대조군이 아니다/, '★같을 때 아무 말도 안 하면 그 함정을 또 밟는다');
  assert.match(same.note, /lumi:country/, '무엇이 갈렸어야 하는지를 안 말한다');
  const diff = controlSplit({ a: 1 }, { a: 2 }, 'lumi:lang');
  assert.equal(diff.split, true);
});

/* ★뮤테이션(조건 3ⓒ) — 고친 것이 **실제로 우는지**. */
test('RM6 ★뮤테이션 — 조각 검사를 빼면 원래 결함이 되살아난다', () => {
  const canonical = tr('signal.bars.locked');
  const screen = '남은 분석 3개';
  const naive = (h, s) => h.includes(s);            // 고치기 전 방식
  assert.equal(naive(screen, canonical), false, '뮤테이션이 원래 결함을 재현해야 한다');
  assert.equal(renderedHas(screen, canonical), true, '고친 쪽은 맞혀야 한다');
});

test('RM7 ★뮤테이션 — 대조군 확인을 빼면 「같다」가 「차이 없음」으로 읽힌다', () => {
  const a = { premium: true }; const bb = { premium: true };
  // 확인 없이 비교만 하면 「차이 없음」으로 보인다.
  assert.equal(JSON.stringify(a) === JSON.stringify(bb), true);
  // 확인을 붙이면 **의심하라**고 말한다.
  assert.equal(controlSplit(a, bb, 'country').split, false);
  assert.match(controlSplit(a, bb, 'country').note, /먼저 확인/);
});
