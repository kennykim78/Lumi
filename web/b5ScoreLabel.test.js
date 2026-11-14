/**
 * DS-2b1 ② B-5 숫자(0432 §3-2 · 0431 §3-2 ② · 정본 = 반입본 RC36-Z 2a) — 숫자 옆 「오늘의 케미」 **라벨만** 채택.
 *   · 라벨 = 섹션/그룹에 **공통 한 줄**(홈 「오늘의 사람」 카드 묶음 · 사람 목록 묶음) · 행/카드마다 긴 라벨 0.
 *   · 접근 이름 = 「오늘의 케미 {score}」(`people.scoreName` · `t()` 이름 보간) — 점수 칸이 `role="img"` + `aria-label`.
 *   · ⛔반려(분모 · 해명은 숫자를 성적표로 키운다): 「/ 100」 · 「오늘 기준 · 1–100」 · 「관계의 좋고 나쁨을 정하는 점수는 아니에요」 — **어디에도 없다**(마크업 · ko · vi).
 *   · 엔진 값 불변 — 숫자 글자 = ctx 의 score 그대로.
 *
 *   S0 키 — ko 두 키 글자 · vi 패리티 · 반려 글자가 ko · vi 어느 값에도 없다.
 *   S1 홈 — 공통 라벨 줄 정확히 1 · 카드마다 접근 이름 · 라벨은 안내 글자 토큰(`--action-help-fg`) · 숫자 글자 = score.
 *   S2 사람 목록 — 점수 있는 행에만 접근 이름 · 공통 라벨 줄 1(점수 있는 행이 있을 때만) · 점수 0 행이면 라벨도 0.
 *   S3 반려 글자 부재 — 두 화면 마크업에 분모 · 해명 글자 0.
 *
 * 관측 범위(적는다): 마크업 문자열(`homeHtml` · `peopleListHtml`)과 i18n JSON 만 본다 — 실렌더 배치 · 대비는 캡처 하네스가 잰다.
 *   안 보는 것: 다크 · 스크린리더 실제 낭독 · vi 렌더.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

globalThis.document = {};
/* ★node 에서는 file:// fetch 가 안 돼 사전이 비고 t() 가 키를 돌려준다(a11y 시험은 구조만 봐서 안 걸렸다) — 글자를 비교하는 이 시험은 디스크 사전을 직접 먹인다. */
globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () => JSON.parse(readFileSync(fileURLToPath(url), 'utf8')) });
const { initI18n, t } = await import('./i18nClient.js');
await initI18n('ko');
const { homeHtml } = await import('./screens/home.js');
const { peopleListHtml } = await import('./screens/people-list.js');

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const VI = JSON.parse(readFileSync(join(ROOT, 'i18n/vi.json'), 'utf8'));

const LABEL = '오늘의 케미';
const BANNED = ['/ 100', '/100', '오늘 기준', '1–100', '1-100', '정하는 점수는 아니에요', '좋고 나쁨'];
const count = (s, sub) => s.split(sub).length - 1;

const people = [
  { nickname: '가온', score: 88, band: 'good', line: 'l1' },
  { nickname: '나래', score: 71, band: 'mid', line: 'l2' },
];
const home = () => homeHtml({ warm: true, greeting: 'g', categoryTiles: ['bored'], dailyPeople: people, recentMeetup: null });
const rows = (scores) => scores.map((s, i) => ({ id: `p${i}`, name: `n${i}`, relationLabel: 'r', band: s == null ? null : 'good', score: s, avatarInitial: 'a' }));
const list = (scores) => peopleListHtml({ hasAnyPeople: true, filters: [{ value: 'all', label: 'A', active: true }], rows: rows(scores) });

test('S0 키 — ko 두 키 글자 · vi 패리티 · 반려 글자가 ko · vi 값 어디에도 없다', () => {
  assert.equal(KO.people.scoreLabel, LABEL);
  assert.equal(KO.people.scoreName, '오늘의 케미 {score}');
  assert.equal(typeof VI.people.scoreLabel, 'string');
  assert.equal(typeof VI.people.scoreName, 'string');
  assert.ok(VI.people.scoreName.includes('{score}'), 'vi 접근 이름에 {score} 보간이 없다');
  const flat = (o, out = []) => { for (const v of Object.values(o)) { if (v && typeof v === 'object') flat(v, out); else if (typeof v === 'string') out.push(v); } return out; };
  const hits = [...flat(KO), ...flat(VI)].filter((v) => BANNED.some((b) => v.includes(b)));
  assert.deepEqual(hits, [], `반려 글자가 i18n 값에 있다: ${hits.join(' | ')}`);
  assert.equal(t('people.scoreName', { score: 42 }), '오늘의 케미 42', '이름 보간');
});

test('S1 홈 — 공통 라벨 줄 정확히 1 · 카드마다 접근 이름 · 라벨 = 안내 글자 토큰 · 숫자 = score', () => {
  const h = home();
  const labelLines = [...h.matchAll(/<div style="([^"]*)">오늘의 케미<\/div>/g)];
  assert.equal(labelLines.length, 1, `공통 라벨 줄이 ${labelLines.length} 개(1 이어야 한다)`);
  assert.match(labelLines[0][1], /color:var\(--action-help-fg\)/, '라벨이 안내 글자 토큰이 아니다');
  assert.equal(count(h, 'aria-label="오늘의 케미 88"'), 1);
  assert.equal(count(h, 'aria-label="오늘의 케미 71"'), 1);
  assert.equal(count(h, 'role="img" aria-label="오늘의 케미 '), 2, '점수 칸 role=img 수');
  assert.ok(h.indexOf('>오늘의 케미</div>') < h.indexOf('data-act="person"'), '라벨 줄이 카드 묶음 앞이 아니다');
  assert.match(h, /line-height:1;">88<\/span>/, '숫자 글자 = score 88');
  assert.match(h, /line-height:1;">71<\/span>/, '숫자 글자 = score 71');
});

test('S2 사람 목록 — 점수 있는 행에만 접근 이름 · 공통 라벨 줄 1 · 점수 0 행이면 라벨 0', () => {
  const l = list([80, null, 62]);
  assert.equal(count(l, 'aria-label="오늘의 케미 80"'), 1);
  assert.equal(count(l, 'aria-label="오늘의 케미 62"'), 1);
  assert.equal(count(l, 'role="img" aria-label="오늘의 케미 '), 2, '점수 없는 행에 role=img 가 섰다');
  const labelLines = [...l.matchAll(/<div style="([^"]*)">오늘의 케미<\/div>/g)];
  assert.equal(labelLines.length, 1, `공통 라벨 줄 ${labelLines.length}`);
  assert.match(labelLines[0][1], /color:var\(--action-help-fg\)/);
  assert.match(l, /font-weight:300;">80<\/span>/, '숫자 글자 = score 80');
  const none = list([null, null]);
  assert.equal(count(none, LABEL), 0, '점수가 하나도 없는데 라벨이 섰다');
});

test('S3 반려 글자 부재 — 두 화면 마크업에 분모 · 해명 글자 0', () => {
  for (const [name, html] of [['홈', home()], ['사람 목록', list([80, 62])]]) {
    for (const b of BANNED) assert.ok(!html.includes(b), `${name}: 반려 글자 「${b}」 가 마크업에 있다`);
  }
});
