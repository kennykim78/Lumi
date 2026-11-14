/**
 * A11Y-2 잠금 — Codex 점검 2번 · 웨이브 E 행 5(0430 §4-4 D2): 보이는 박스는 그대로 두고 **보이지 않는 히트 영역만** ≥44 로.
 *   대상(지시 4곳 + 같은 꼴): 사람 「+」(38) · 필터 칩(42) · 홈 「더보기」(24) · 입구/방 만들기 「수정」(24 × 5 화면).
 *
 * ⚠️이 시험은 **대역(문자열 + CSS 텍스트)** 이다 — 실제 히트 박스는 못 잰다. 본 판정은 실브라우저(Playwright 360·390)다:
 *   _workspace/0431/a11y2/survey.mjs(전/후 계산 스타일·rect diff · elementFromPoint 히트 폭/높이 · 이웃 겹침).
 *   이 시험이 보는 것 = (1) 대상 요소가 확장 클래스 `tap-hit` 을 갖는가 (2) base.css 에 그 클래스의 ::after 확장 규칙이 있는가
 *   (3) 보이는 박스를 키우는 `.tap`(min-width/height 48) 이나 인라인 최소 크기를 **쓰지 않았는가**(음수 마진·패딩 확장 금지).
 *   못 보는 것: 렌더된 크기 · 겹침 · overflow 클립 · 정적 미러(*.static.js · 컴프 정본이라 손 0).
 * ⇒ 관측 대상 점검: 원문의 `data-act=` 개수 == 토크나이즈한 태그 수를 화면마다 먼저 단언한다(구조 해석 규율 2).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

globalThis.document = {};
const { initI18n } = await import('./i18nClient.js');
await initI18n('ko');
const { homeHtml } = await import('./screens/home.js');
const { peopleListHtml } = await import('./screens/people-list.js');
const { todayEntryHtml } = await import('./screens/today-entry.js');
const { friendEntryHtml } = await import('./screens/friend-entry.js');
const { datingEntryHtml } = await import('./screens/dating-entry.js');
const { workEntryHtml } = await import('./screens/work-entry.js');
const { roomCreateHtml } = await import('./screens/room-create.js');

const CSS = readFileSync(fileURLToPath(new URL('../public/assets/base.css', import.meta.url)), 'utf8');
const TAG = /<([a-zA-Z][\w-]*)((?:\s+[^\s"'<>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'<>]+))?)*)\s*\/?>/g;
const ATTR = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+)))?/g;
function actTags(html) {
  const out = [];
  let m;
  TAG.lastIndex = 0;
  while ((m = TAG.exec(html))) {
    const attrs = new Map();
    let a;
    ATTR.lastIndex = 0;
    while ((a = ATTR.exec(m[2]))) attrs.set(a[1], a[2] ?? a[3] ?? a[4] ?? '');
    if (attrs.has('data-act')) out.push({ tag: m[1].toLowerCase(), attrs });
  }
  return out;
}
const classes = (e) => String(e.attrs.get('class') || '').split(/\s+/).filter(Boolean);

const people = [{ nickname: '가온', score: 88, band: 'good', line: 'l' }];
const ent = { selfInitial: 'a', selfName: 'n', selfBirth: 'b' };
const fx = {
  'home 웜': homeHtml({ warm: true, greeting: 'g', categoryTiles: ['bored', 'bond'], dailyPeople: people, recentMeetup: { title: 't', dateLabel: 'd', scoreLabel: 's' } }),
  'people 목록': peopleListHtml({ hasAnyPeople: true, filters: [{ value: 'all', label: 'A', active: true }, { value: 'friend', label: 'B', active: false }], rows: [{ id: 'p1', name: 'n', relationLabel: 'r', band: 'good', score: 80, avatarInitial: 'n' }], emptyLabel: 'e', emptyHint: 'h', filterEmptyLabel: 'f' }),
  'people 0명': peopleListHtml({ hasAnyPeople: false, filters: [], rows: [], emptyLabel: 'e', emptyHint: 'h', filterEmptyLabel: 'f' }),
  'today-entry': todayEntryHtml(ent),
  'friend-entry': friendEntryHtml(ent),
  'dating-entry': datingEntryHtml(ent),
  'work-entry': workEntryHtml(ent),
  'room-create': roomCreateHtml({ hostName: 'n', hostInitial: 'n', hostBirth: 'b' }),
};
/** 확장 대상 data-act — 화면마다 기대 개수(절대수). 홈 더보기 1 · 사람 「+」 2(목록·0명) · filter 2 · 수정 5 = 10. */
const TARGETS = ['morePeople', 'add', 'filter', 'editInfo'];

test('T1 관측 대상 — 원문 data-act= 개수 == 토크나이즈 수(화면마다)', (t) => {
  let total = 0;
  for (const [k, html] of Object.entries(fx)) {
    const raw = (html.match(/\bdata-act=/g) || []).length;
    assert.equal(actTags(html).length, raw, `${k}: 원문 ${raw}`);
    assert.ok(raw > 0, `${k}: data-act 0`);
    total += raw;
  }
  t.diagnostic(`A11Y-2 관측: 화면 ${Object.keys(fx).length} · data-act ${total}`);
});

test('T2 확장 대상(더보기·사람 「+」·필터·수정)은 tap-hit 을 단다 — 절대수 출력', (t) => {
  const bad = [];
  let n = 0;
  for (const [k, html] of Object.entries(fx)) {
    for (const e of actTags(html)) {
      const act = e.attrs.get('data-act');
      if (!TARGETS.includes(act) || e.tag !== 'button') continue;
      /* 0명 화면의 큰 CTA(add · 패딩 14/28 · 48+)는 38×38 「+」가 아니다 — aria-label 이 있는 「+」만 대상 */
      if (act === 'add' && !e.attrs.has('aria-label')) continue;
      n++;
      if (!classes(e).includes('tap-hit')) bad.push(`${k}:${act} tap-hit 없음`);
    }
  }
  t.diagnostic(`A11Y-2 확장 대상 ${n}자리 · 미달 ${bad.length}`);
  assert.equal(n, 10, '기대 자리 수(홈 더보기 1 · 사람 「+」 2(목록·0명) · 필터 2 · 수정 5) — 화면 추가 시 갱신');
  assert.deepEqual(bad, []);
});

test('T3 보이는 박스를 키우지 않는다 — 확장 대상에 .tap(박스 48)·인라인 min-width/min-height 0', () => {
  const bad = [];
  for (const [k, html] of Object.entries(fx)) {
    const re = /<button\b[^>]*data-act="(?:morePeople|add|filter|editInfo)"[^>]*>/g;
    let m;
    while ((m = re.exec(html))) {
      const tag = m[0];
      if (/class="[^"]*\btap\b(?!-)/.test(tag)) bad.push(`${k}: .tap 박스 확장`);
      if (/min-(?:width|height)\s*:/.test(tag)) bad.push(`${k}: 인라인 min-size`);
      if (/margin\s*:\s*-|padding\s*:\s*[^;"]*\b\d{2,}px/.test(tag) && /tap-hit/.test(tag) && /margin\s*:\s*-/.test(tag)) bad.push(`${k}: 음수 마진 확장`);
    }
  }
  assert.deepEqual(bad, []);
});

test('T4 base.css 에 .tap-hit ::after 확장 규칙이 있고(≥48 또는 44) 투명 · 박스 불변(position:relative)', () => {
  assert.match(CSS, /\.tap-hit\s*\{[^}]*position:\s*relative/, '.tap-hit{position:relative}');
  const after = CSS.match(/\.tap-hit::after\s*\{([^}]*)\}/);
  assert.ok(after, '.tap-hit::after 규칙');
  assert.match(after[1], /min-width:\s*48px/);
  assert.match(after[1], /min-height:\s*48px/);
  assert.doesNotMatch(after[1], /background|border|color/, '시각 속성 0 — 투명 히트 영역');
});

test('T5 필터 칩 — overflow-x:auto 행 안이라 ::after 가 행 밖으로 나가면 클립·세로 스크롤이 생긴다 → 전용 변형 규칙이 있다', () => {
  assert.match(CSS, /\.tap-hit--row::after\s*\{[^}]*top:\s*0[^}]*min-height:\s*44px/, '.tap-hit--row 변형(칩 윗변에서 아래로 44 · 행 안에 머문다)');
  assert.match(fx['people 목록'], /overflow-x:auto;overflow-y:hidden;/, '필터 행은 세로 스크롤을 만들지 않는다(소수점 반올림 1px 번짐 방지)');
  const chip = actTags(fx['people 목록']).find((e) => e.attrs.get('data-act') === 'filter');
  assert.ok(classes(chip).includes('tap-hit--row'), '필터 칩이 변형을 단다');
});
