/**
 * A11Y-2 잠금 — Codex 점검 2번 · 웨이브 E 행 5(0430 §4-4 D2): 보이는 박스는 그대로 두고 **보이지 않는 히트 영역만** ≥44 로.
 *   대상: 필터 칩(42) · 홈 「더보기」(24) · 입구/방 만들기 「수정」(24 × 5 화면).
 *   RC40 정본 RC40-people-add.dc.html:27·71·74: 사람 헤더 2곳만 보이는 라벨·48px 버튼으로 개정(T2a). 나머지 8곳은 기존 잠금 유지.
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
const { initI18n, t } = await import('./i18nClient.js');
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
    if (attrs.has('data-act')) {
      const tag = m[1].toLowerCase();
      const rest = html.slice(m.index + m[0].length);
      out.push({ tag, attrs, inner: rest.slice(0, rest.indexOf(`</${tag}>`)) });
    }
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
/** 기존 10자리 = 히트만 확장 8 + RC40 보이는 라벨 버튼 2(T2a). 0명 본문 CTA는 기존대로 별도. */
const TARGETS = ['morePeople', 'add', 'filter', 'editInfo'];
const PEOPLE_HEADERS = ['people 목록', 'people 0명'];
const isPeopleHeaderAdd = (k, e) => PEOPLE_HEADERS.includes(k) && e.attrs.get('data-act') === 'add' && classes(e).includes('people-list__add');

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

test('T2 기존 8곳(더보기·필터·수정)은 tap-hit 을 단다 — 절대수 출력', (t) => {
  const bad = [];
  let n = 0;
  for (const [k, html] of Object.entries(fx)) {
    for (const e of actTags(html)) {
      const act = e.attrs.get('data-act');
      if (!TARGETS.includes(act) || e.tag !== 'button') continue;
      // RC40 헤더는 T2a로 정확히 잠근다. 0명 본문 CTA는 원래 확장 대상 밖이다.
      if (isPeopleHeaderAdd(k, e)) continue;
      if (act === 'add' && !e.attrs.has('aria-label')) continue;
      n++;
      if (!classes(e).includes('tap-hit')) bad.push(`${k}:${act} tap-hit 없음`);
    }
  }
  t.diagnostic(`A11Y-2 확장 대상 ${n}자리 · 미달 ${bad.length}`);
  assert.equal(n, 8, '기존 8자리(홈 더보기 1 · 필터 2 · 수정 5); RC40 헤더 2자리는 T2a');
  assert.deepEqual(bad, []);
});

test('T2a RC40 헤더 정확히 2곳 = 네이티브 리셋·보이는 기존 라벨·48px primary 버튼', () => {
  for (const [k, count] of [['people 목록', 1], ['people 0명', 2]]) {
    const adds = actTags(fx[k]).filter(e => e.attrs.get('data-act') === 'add');
    assert.equal(adds.length, count, `${k}: 헤더 1 + 기존 본문 CTA 수`);
    const e = adds[0];
    assert.equal(e.tag, 'button', k);
    assert.deepEqual([...e.attrs], [
      ['type', 'button'], ['class', 'act-reset btn btn--primary people-list__add tap'], ['data-act', 'add'],
    ], `${k}: aria-label/인라인/role/tabindex/tap-hit 없이 정확한 헤더 속성`);
    assert.equal(e.inner, t('people.addLabel'), `${k}: + 대신 보이는 기존 라벨`);
    assert.equal(actTags(fx[k]).filter(e => isPeopleHeaderAdd(k, e)).length, 1, `${k}: 헤더 정확히 1곳`);
  }
  const rule = CSS.match(/\.people-list__add,\s*\.people-add-sheet \.btn\s*\{([^}]*)\}/);
  assert.ok(rule, 'RC40 헤더 크기 규칙');
  assert.match(rule[1], /min-width:\s*48px;/);
  assert.match(rule[1], /min-height:\s*48px;/);
  assert.match(rule[1], /font-size:\s*var\(--type-label-size\);/);
  assert.match(rule[1], /line-height:\s*var\(--type-label-line\);/);
});

test('T3 RC40 헤더 2곳 외 보이는 박스를 키우지 않는다 — .tap·인라인 min-width/min-height 0', () => {
  const bad = [];
  for (const [k, html] of Object.entries(fx)) {
    const re = /<button\b[^>]*data-act="(?:morePeople|add|filter|editInfo)"[^>]*>/g;
    let m;
    while ((m = re.exec(html))) {
      const tag = m[0];
      if (PEOPLE_HEADERS.includes(k) && tag === '<button type="button" class="act-reset btn btn--primary people-list__add tap" data-act="add">') continue; // T2a의 정확한 두 태그만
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
