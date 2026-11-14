/**
 * A11Y-1 잠금 — Codex 점검 1번 · 웨이브 E 행 4(0430 §4-4 D1): 홈·사람 등의 주요 액션이 span/div + 클릭이라 키보드로 실행할 수 없던 결함.
 *
 * 처분: 실행·필터·이동 행동은 `<button type="button" class="act-reset">`(리셋 = base.css `:where(.act-reset)` 한 곳 · 모양은 기존 인라인 그대로).
 *   - 단언(화면 문자열마다): data-act 가 붙은 모든 시작 태그는 button(type=button · act-reset) 이거나 a(href) 이거나 **등재된 면제**(input) 다.
 *   - role="button"/tabindex 를 span/div 에 붙여 흉내 낸 것이 0.
 *   - 접근 이름 = 보이는 글자(aria-label 이 있으면 보이는 글자를 품어야 한다 · 글자 없는 「+」 같은 아이콘 단독은 aria-label 이 이름).
 *
 * ★관측 대상(상위 조항): 이 시험은 **homeHtml 류가 돌려주는 문자열**을 본다. 정적 미러(*.static.js)는 컴프 정본이라 안 본다(범위 밖 · 손 0).
 *   ⇒ 태그 토크나이저가 data-act 를 놓치면 조용히 통과하므로, **원문의 `data-act=` 개수 == 토크나이즈한 태그 수**를 먼저 단언한다(구조 해석 규율 2).
 * ⚠️이 시험이 못 보는 것: 실브라우저 계산 스타일(박스·글꼴·색 전후 동일) · Tab/Enter/Space 실행 — 그건 _workspace/0431/a11y1 하네스(Playwright)가 본다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.document = {};   // ensureV2Styles 는 head 없는 문서를 「안 붙였다」로 돌려준다
const { initI18n } = await import('./i18nClient.js');
await initI18n('ko');
const { homeHtml } = await import('./screens/home.js');
const { peopleListHtml } = await import('./screens/people-list.js');
const { todayHtml } = await import('./screens/today.js');
const { todayEntryHtml } = await import('./screens/today-entry.js');
const { friendEntryPairHtml } = await import('./screens/friend-entry.js');
const { datingEntryHtml } = await import('./screens/dating-entry.js');
const { workEntryHtml } = await import('./screens/work-entry.js');
const { roomWaitingHtml } = await import('./screens/room-waiting.js');

const TAG = /<([a-zA-Z][\w-]*)((?:\s+[^\s"'<>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'<>]+))?)*)\s*\/?>/g;
const ATTR = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+)))?/g;

/** 문자열 → data-act 가 붙은 시작 태그 목록({tag, attrs, inner}). inner = 시작 태그 뒤 ~ 같은 종류 닫는 태그 앞(button/a 는 중첩 없음). */
export function actTags(html) {
  const out = [];
  let m;
  TAG.lastIndex = 0;
  while ((m = TAG.exec(html))) {
    const attrs = new Map();
    let a;
    ATTR.lastIndex = 0;
    while ((a = ATTR.exec(m[2]))) attrs.set(a[1], a[2] ?? a[3] ?? a[4] ?? '');
    if (!attrs.has('data-act')) continue;
    const tag = m[1].toLowerCase();
    const rest = html.slice(m.index + m[0].length);
    const close = rest.indexOf(`</${tag}>`);
    const inner = tag === 'input' || close < 0 ? '' : rest.slice(0, close);
    out.push({ tag, attrs, inner });
  }
  return out;
}
const hasReset = (c) => String(c || '').split(' ').includes('act-reset');
const visible = (inner) => inner.replace(/<[^>]*>/g, '').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim();

/** 면제 = 키보드로 이미 실행되는 네이티브 입력(값을 받는 input). 개수를 적는다. */
const EXEMPT = new Set(['input']);

const people = [{ nickname: '가온', score: 88, band: 'good', line: 'l' }, { nickname: '나래', score: 71, band: 'mid', line: 'l' }];
const fx = {
  'home 웜': homeHtml({ warm: true, greeting: 'g', categoryTiles: ['bored', 'bond', 'date', 'work'], dailyPeople: people, recentMeetup: { title: 't', dateLabel: 'd', scoreLabel: 's' } }),
  'home 콜드': homeHtml({ warm: false, greeting: 'g', categoryTiles: ['bored', 'bond', 'date', 'work'], dailyPeople: null, recentMeetup: null }),
  'home 콜드 self 없음': homeHtml({ warm: false, greeting: 'g', categoryTiles: ['bored', 'bond'], dailyPeople: null, recentMeetup: null, coldNeedsSelf: true }),
  'people 목록': peopleListHtml({ hasAnyPeople: true, filters: [{ value: 'all', label: 'A', active: true }, { value: 'friend', label: 'B', active: false }], rows: [{ id: 'p1', name: 'n', relationLabel: 'r', band: 'good', score: 80, avatarInitial: 'n' }], emptyLabel: 'e', emptyHint: 'h', filterEmptyLabel: 'f' }),
  'people 0명': peopleListHtml({ hasAnyPeople: false, filters: [], rows: [], emptyLabel: 'e', emptyHint: 'h', filterEmptyLabel: 'f' }),
  'today 빈 모임': todayHtml({ meetEmptyLabel: 'm', copyLabel: 'c' }),
  'today-entry': todayEntryHtml({ selfInitial: 'a', selfName: 'n', selfBirth: 'b' }),
  'friend-entry 쌍': friendEntryPairHtml({ selfInitial: 'a', selfName: 'n', selfBirth: 'b', savedHint: 'h' }),
  'dating-entry': datingEntryHtml({ selfInitial: 'a', selfName: 'n', selfBirth: 'b' }),
  'work-entry': workEntryHtml({ selfInitial: 'a', selfName: 'n', selfBirth: 'b' }),
  'room-waiting': roomWaitingHtml({ roomId: 'R', code: '123456', members: [], count: 0, summon: { zodiac: 'z', element: 'e' } }),
};

test('A1 관측 대상 — 원문의 data-act= 개수 == 토크나이즈한 태그 수(화면마다 · 절대수 출력)', (t) => {
  let total = 0;
  for (const [k, html] of Object.entries(fx)) {
    const raw = (html.match(/\bdata-act=/g) || []).length;
    const n = actTags(html).length;
    assert.equal(n, raw, `${k}: 원문 ${raw} · 토크나이즈 ${n}`);
    assert.ok(n > 0, `${k}: data-act 0 — 픽스처가 화면을 못 그렸다`);
    total += n;
  }
  t.diagnostic(`A11Y-1 관측: 화면 ${Object.keys(fx).length} · data-act 요소 ${total}`);
});

test('A2 data-act 요소는 button | a[href] | 면제 input — span/div 0 (옮겨 온 것은 type=button)', (t) => {
  const bad = [];
  let nBtn = 0, nA = 0, nEx = 0;
  for (const [k, html] of Object.entries(fx)) {
    for (const e of actTags(html)) {
      const id = `${k}:${e.attrs.get('data-act')}<${e.tag}>`;
      if (EXEMPT.has(e.tag)) { nEx++; continue; }
      if (e.tag === 'a') { nA++; if (!e.attrs.get('href')) bad.push(`${id} href 없음`); continue; }
      if (e.tag !== 'button') { bad.push(`${id} 비-button/비-a`); continue; }
      nBtn++;
      if (hasReset(e.attrs.get('class')) && e.attrs.get('type') !== 'button') bad.push(`${id} type=button 아님`);
    }
  }
  t.diagnostic(`A11Y-1 분포: button ${nBtn} · a ${nA} · 면제 input ${nEx} · 위반 ${bad.length}`);
  assert.deepEqual(bad, []);
});

test('A3 옮겨 온 행동은 act-reset 리셋을 달고 role=button/tabindex 흉내가 0', (t) => {
  const MOVED = ['createRoom', 'enterCode', 'addBirth', 'addPerson', 'morePeople', 'openMeetup', 'category', 'person', 'filter', 'add', 'editInfo', 'addHour', 'pickSaved', 'summon', 'toggleSpicy'];
  const bad = [];
  let seen = 0;
  for (const [k, html] of Object.entries(fx)) {
    for (const e of actTags(html)) {
      if (!MOVED.includes(e.attrs.get('data-act')) || e.tag === 'input') continue;
      seen++;
      const id = `${k}:${e.attrs.get('data-act')}`;
      if (!hasReset(e.attrs.get('class'))) bad.push(`${id} act-reset 없음`);
      if (e.attrs.get('role') === 'button') bad.push(`${id} role=button 중복`);
      if (e.attrs.has('tabindex')) bad.push(`${id} tabindex 중복`);
    }
  }
  t.diagnostic(`A11Y-1 옮겨 온 요소 ${seen}`);
  assert.ok(seen >= 19, `옮겨 온 요소 ${seen} < 19`);
  assert.deepEqual(bad, []);
});

test('A4 접근 이름 = 보이는 글자 — aria-label 이 있으면 보이는 글자를 품고, 글자가 없으면 aria-label 이 이름', () => {
  const bad = [];
  for (const [k, html] of Object.entries(fx)) {
    for (const e of actTags(html)) {
      if (e.tag === 'input') continue;
      const id = `${k}:${e.attrs.get('data-act')}`;
      const vis = visible(e.inner);
      const label = e.attrs.get('aria-label');
      // 글자(문자·숫자)가 하나도 없는 보이는 표지(‹ · +)는 이름이 못 된다 — aria-label 이 이름이어야 하고, 라벨-인-네임은 글자가 있을 때만 성립
      const hasText = new RegExp('[\\p{L}\\p{N}]', 'u').test(vis);
      if (!hasText && !label) bad.push(`${id} 이름 없음(보이는 표지 「${vis}」뿐)`);
      else if (hasText && label && !label.includes(vis)) bad.push(`${id} 이름 「${label}」이 보이는 글자 「${vis}」를 안 품음`);
    }
  }
  assert.deepEqual(bad, []);
});

test('A5 data-act 값·data-* 보존 — 위임/배선이 쓰는 속성이 새 요소에도 그대로(필터 data-value · 사람 data-index · 타일 data-situation)', () => {
  const find = (k, act) => actTags(fx[k]).filter((e) => e.attrs.get('data-act') === act);
  assert.deepEqual(find('people 목록', 'filter').map((e) => e.attrs.get('data-value')), ['all', 'friend']);
  assert.deepEqual(find('people 목록', 'filter').map((e) => e.attrs.get('aria-pressed')), ['true', 'false']);
  assert.deepEqual(find('home 웜', 'person').map((e) => e.attrs.get('data-index')), ['0', '1']);
  assert.deepEqual(find('home 웜', 'category').map((e) => e.attrs.get('data-situation')), ['bored', 'bond', 'date', 'work']);
  assert.equal(find('room-waiting', 'toggleSpicy')[0].attrs.get('role'), 'switch');
  assert.equal(find('room-waiting', 'toggleSpicy')[0].attrs.get('aria-checked'), 'false');
});

test('A6 리셋은 base.css 한 곳 — :where(.act-reset){all:unset} 규칙이 1개 · 모양 리셋이 화면 파일마다 흩어지지 않는다', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../public/assets/base.css', import.meta.url), 'utf8');
  const rules = css.match(/:where\(\.act-reset\)\s*\{[^}]*\ball:\s*unset;[^}]*\}/g) || [];
  assert.equal(rules.length, 1, `:where(.act-reset) all:unset 규칙 수 ${rules.length}`);
  assert.ok(/box-sizing:\s*border-box/.test(rules[0]), '리셋은 전역 *{box-sizing:border-box} 와 같게 되돌린다(all:unset 이 content-box 로 되돌리면 폭이 달라진다)');
});
