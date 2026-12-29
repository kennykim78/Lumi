import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
import { afterCoupleCopy } from '../tools/measure/0451-couple-copy-expectations.mjs';
/**
 * v2 면 입구 셋 + 「나」 성별 칸 잠금 — 판정 0394 §3-3 EN · 판 RC30-T(21a · 21b · 21c · 21c-go · 21d).
 *
 * ★보는 것: 입구 마크업이 서는 자리 · 가는 주소(문의 표) · 생일 없음 갈래(18b 슬롯) · 4d 에서 연 상대 보기의 아래 버튼 0 ·
 *   성별 칸 꼴(칩 셋 · 고른 칩 = --color-primary) · 성별 저장 = 이 기기 lumi: 키 하나 · 「몰라요」 = 안 넣음 ·
 *   성별을 읽는 자리 전수(네트워크로 가는 함수 안에 0) · 새 키 넷 ko/vi 짝.
 * ⚠️안 보는 것: 진짜 브라우저의 탭 → 행 → 도착(브라우저 시험은 F0 뒤 차례 · 여기는 node 단위) · 간격 실측(px) ·
 *   설정 행 클릭이 실제로 슬롯을 여는 DOM 동작(app.js 는 node 에서 못 싣는다 — 원천 글자 단언으로 좁혔다) ·
 *   리포트 면의 실제 DOM 이 성별 판을 그리는가(배선은 EN15 a·b·c 가 핀 키 · judge 입력 · 라우트 원천 글자로 잠근다).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  REPORT_ENTRY_HASH, BOARD_ENTRY_HASH, CURIOUS_ENTRY_HASH, reportEntryAction, personCuriousHold, personHash,
  curiousEntryLabel, GENDER_CHIPS, genderForJudge, FROM_PERSON,
} from './v2Entries.js';
import { settingsHtml, genderEditorHtml } from './screens/settings.js';
import { peopleListHtml } from './screens/people-list.js';
import { peopleEmptyHtml } from './screens/people-empty.js';
import { peopleDetailHtml } from './screens/people-detail.js';
import { curiousShowsBack } from './screens/v2-curious-steps.js';
import { judgeToday } from '../engine/judge.js';
import { pinKey, _resetMemory } from './v2ReportPin.js';
import { openReportOf } from './screens/v2-report-sections.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const KO = JSON.parse(read('i18n/ko.json'));
const VI = beforeViFill('i18n/vi.json', JSON.parse(read('i18n/vi.json')));
const at = (o, k) => k.split('.').reduce((n, p) => (n == null ? undefined : n[p]), o);
/** 주석을 벗긴 코드(「말하는 줄」은 하는 줄이 아니다). */
const code = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

/* ── 21a 리포트 입구 ─────────────────────────────────────────────── */

test('EN1 ★21a 「내 리포트 ›」 는 「내 정보」 카드 바로 아래 · 「앱」 묶음 위 · 리포트 면으로 간다', () => {
  assert.equal(REPORT_ENTRY_HASH, '#/v2/report');
  const html = settingsHtml({ rows: {} });
  const entry = html.match(/<a [^>]*data-act="report-entry"[^>]*>[\s\S]*?<\/a>/);
  assert.ok(entry, '★리포트 입구가 없다');
  assert.match(entry[0], new RegExp(`href="${REPORT_ENTRY_HASH}"`), '★입구가 리포트 면으로 안 간다');
  assert.match(entry[0], /report\.review\.title/, '★글자가 기존 「내 리포트」 키가 아니다');
  const iInfo = html.indexOf('settings.myInfo');
  const iGender = html.indexOf('data-row="gender"');
  const iEntry = html.indexOf('data-act="report-entry"');
  const iApp = html.indexOf('settings.groupApp');
  assert.ok(iInfo >= 0 && iGender > iInfo && iEntry > iGender && iApp > iEntry,
    `★자리가 판과 다르다 — 내 정보 ${iInfo} · 성별 ${iGender} · 입구 ${iEntry} · 앱 ${iApp}`);
});

test('EN2 ★21a-0 생일 없음 = 생일 행 슬롯을 연다 — ⛔「홈으로」 판으로 안 보낸다(MU-EN5)', () => {
  assert.deepEqual(reportEntryAction('1995-08-15'), { go: REPORT_ENTRY_HASH });
  const none = reportEntryAction(null);
  assert.deepEqual(none, { openRow: 'birth' }, '★생일 없는데 생일 슬롯을 안 연다');
  assert.equal('go' in none, false, '★생일 없는데 어디론가 보낸다(홈으로 판 = 0394 §2-4 위반)');
  /* 배선 — 설정 입구 손잡이가 이 갈래를 부르고 · 여는 손은 이미 열린 슬롯을 닫지 않는다. */
  const app = code(read('web/app.js'));
  assert.match(app, /reportEntryAction\(getSelfBirth\(\)\)/, '★설정 입구가 갈래 함수를 안 부른다');
  assert.match(app, /openSettingsRow\(moduleEl, act\.openRow\)/, '★생일 없음 갈래가 슬롯을 안 연다');
});

test('EN3 ⛔리포트 라우트 자체의 생일 없음 판(딥링크)은 그대로 — 「홈으로」 한 손잡이', () => {
  const app = read('web/app.js').replaceAll('\r\n', '\n');
  const fnBody = (head) => {
    const i = app.indexOf(head);
    assert.ok(i >= 0, head);
    return app.slice(i, app.indexOf('\n}\n', i));
  };
  assert.match(fnBody('function renderV2ReportRoute()'), /if \(!birth\) return renderBirthGate\(\);/,
    '★라우트의 생일 없음 판이 바뀌었다(0394 §2-4 ⛔)');
  /* 0451③ R8: shared notice for routes without a birth date. Next step first, home second.
     MAIN 12/25: the next step is the birth form itself (#/birth), and saving returns to the notice's screen. */
  const gate = fnBody('function renderBirthGate()');
  /* intro.toBirth became the intro's own 「홈으로 가기」 (c161dce7), so the notice reads its own birth label. */
  assert.match(gate, /t\('curious\.selfGateCta'\)\);\s*enter\.setAttribute\('href', '#\/birth'\);/);
  assert.match(gate, /const home = el\('a', 'btn btn--ghost btn--block tap', t\('common\.goHome'\)\);\s*home\.setAttribute\('href', '#\/'\);/);
  assert.equal([...gate.matchAll(/el\('(a|button|input|select)'|Button\(/g)].length, 2);
});

/* ── 21b 보드 입구 ───────────────────────────────────────────────── */

const ROWS = [{ id: 'p1', name: 'A', relationLabel: 'x', band: 'good', score: 80, avatarInitial: 'A' }];
const FILTERS = [{ value: 'all', label: 'all', active: true }];

test('EN4 ★21b 「오늘의 관계 ›」 — 필터 무관 · 사람 0 명에도 · 목록 맨 위 · 보드 면으로', () => {
  assert.equal(BOARD_ENTRY_HASH, '#/v2/board');
  const states = {
    rows: peopleListHtml({ hasAnyPeople: true, filters: FILTERS, rows: ROWS }),
    filterEmpty: peopleListHtml({ hasAnyPeople: true, filters: FILTERS, rows: [], filterEmptyLabel: 'none' }),
    zero: peopleListHtml({ hasAnyPeople: false, filters: [], rows: [], emptyLabel: 'e', emptyHint: 'h' }),
    /* 실 라우터의 0 명 판 = people-empty(7b) — 정본 위임이라 같은 입구가 서야 한다. */
    emptyModule: peopleEmptyHtml(),
  };
  for (const [name, html] of Object.entries(states)) {
    const m = html.match(/<a [^>]*data-act="board-entry"[^>]*>[\s\S]*?<\/a>/g) || [];
    assert.equal(m.length, 1, `★${name}: 보드 입구가 ${m.length} 개`);
    assert.match(m[0], new RegExp(`href="${BOARD_ENTRY_HASH}"`), `★${name}: 보드 면으로 안 간다`);
    assert.match(m[0], /v2steps\.boardTitle/, `★${name}: 글자가 기존 「오늘의 관계」 키가 아니다`);
  }
  const html = states.rows;
  assert.ok(html.indexOf('data-act="board-entry"') < html.indexOf('href="#/people/p1"'), '★입구가 사람 행 아래에 섰다');
  assert.ok(html.indexOf('data-act="filter"') < html.indexOf('data-act="board-entry"'), '★입구가 필터 위에 섰다');
});

test('EN5 ★21b 바탕 = 7j 보드 머리 색 **토큰**(--v2-board-soft · 판 --board-tint 와 같은 값) · 인라인 hex 0 · 그 토큰을 싣는다', () => {
  const entry = peopleListHtml({ hasAnyPeople: true, filters: FILTERS, rows: ROWS })
    .match(/<a [^>]*data-act="board-entry"[^>]*>[\s\S]*?<\/a>/)[0];
  assert.match(entry, /background:var\(--v2-board-soft\)/, '★바탕이 보드 머리 토큰이 아니다');
  assert.doesNotMatch(entry, /#[0-9a-fA-F]{3,8}\b/, '★인라인 hex');
  for (const fg of ['--token-good-fg', '--token-mid-fg', '--token-caution-fg']) assert.ok(entry.includes(`var(${fg})`), `★겹친 원 ${fg} 없음`);
  assert.match(entry, /aria-hidden="true"/, '★겹친 원이 읽힌다');
  /* 토큰 실재 + 판 값과 같음(멈춤 칸: 토큰이 없으면 지어내지 않는다). */
  const tok = read('public/assets/tokens-v2.css').match(/--v2-board-soft:\s*([^;]+);/);
  const comp = read('_comp-import/incoming/RC30-T-entries.dc.html').match(/--board-tint:\s*([^;]+);/);
  assert.ok(tok && comp, '★보드 머리 토큰 또는 판 값이 없다(멈춤 칸)');
  assert.equal(tok[1].trim().toUpperCase(), comp[1].trim().toUpperCase(), '★토큰 값이 판 값과 다르다');
  /* v1 화면(사람 탭)은 v2 토큰을 안 받는다 → 목록을 붙일 때 v2 토큰을 싣는다. */
  assert.match(code(read('web/screens/people-list.js')), /ensureV2Styles\(document\)/, '★사람 탭이 v2 토큰을 안 싣는다 — 바탕이 빈다');
});

/* ── 21c 그 사람의 오늘 ─────────────────────────────────────────── */

test('EN6 ★21c 4d 「오늘 이 사람과」 카드 맨 아래 이동 한 줄 → 상대 보기 · 없으면 0', () => {
  assert.equal(CURIOUS_ENTRY_HASH, '#/v2/curious');
  const base = { header: { name: 'A' }, signal: { tier: 'full', score: 82, band: 'good', ment: 'm' }, copyLabel: 'c' };
  const html = peopleDetailHtml({ ...base, curious: { label: 'v2steps.curiousEnterName' } });
  const m = html.match(/<a [^>]*data-act="curious"[^>]*>[\s\S]*?<\/a>/g) || [];
  assert.equal(m.length, 1, `★이동 줄이 ${m.length} 개`);
  assert.match(m[0], new RegExp(`href="${CURIOUS_ENTRY_HASH}"`));
  assert.match(m[0], /color:var\(--palette-rose\)/, '★이동 줄 색이 판(장밋빛)과 다르다');
  assert.match(m[0], /min-height:44px/);
  assert.ok(html.indexOf('data-act="copy"') < html.indexOf('data-act="curious"'), '★이동 줄이 행동 멘트 위에 섰다');
  assert.equal(peopleDetailHtml(base).includes('data-act="curious"'), false, '★넘길 사람이 없는데 입구가 섰다');
});

test('EN7 ★21c 그 사람을 **넘긴다**(입력 폼 0) · 돌아갈 곳 = 4d · 생일 못 쓰면 null(폼 안 세움)', () => {
  const held = personCuriousHold({ birth: '1990-01-02', hour: 9, name: 'A' }, 'p 1');
  assert.deepEqual(held, { birth: '1990-01-02', hour: 9, name: 'A', back: '#/people/p%201', from: FROM_PERSON });
  assert.equal(personHash('p 1'), '#/people/p%201');
  assert.equal(personCuriousHold(null, 'p1'), null);
  assert.equal(personCuriousHold({ birth: '' }, 'p1'), null);
  assert.equal(curiousEntryLabel('A', (k, v) => `${k}|${v ? v.name : ''}`), 'v2steps.curiousEnterName|A');
  assert.equal(curiousEntryLabel('', (k) => k), 'v2steps.curiousEnter', '★이름 없을 때 기존 글자로 안 돌아간다');
  /* 배선 — 4d 클릭이 메모리 손에 그 사람을 쥐어 준다(주소에 생일 0). */
  const app = code(read('web/app.js'));
  assert.match(app, /const curiousHold = personCuriousHold\(partnerFromSaved\(fresh\), decodedId\);/, '★4d 입구가 저장된 그 사람을 안 집는다');
  assert.match(app, /holdCoupleScene\(`person:\$\{decodedId\}`, null, '', CURIOUS_ENTRY_HASH, curiousHold\)/, '★4d 입구가 그 사람을 안 넘긴다');
});

test('EN8 ★21c-go 4d 에서 열면 아래 버튼 0 · 걸음 ① · 방에서 열면 그대로(MU-EN4)', () => {
  assert.equal(curiousShowsBack({ birth: '1990-01-02', back: '#/people/p1', from: FROM_PERSON }), false,
    '★4d 에서 연 판에 「궁합 걸음으로」 가 선다(0394 §2-5 ⓐ)');
  assert.equal(curiousShowsBack({ birth: '1990-01-02' }), true, '★걸음 ① 에서 연 판의 아래 버튼이 사라졌다');
  assert.equal(curiousShowsBack({ birth: '1990-01-02', back: '#/v2/room?id=1' }), true, '★방에서 연 판의 아래 버튼이 사라졌다');
  assert.equal(curiousShowsBack(null), true, '★주소 직접 진입 판의 아래 버튼이 사라졌다');
  const src = code(read('web/screens/v2-curious-steps.js'));
  assert.match(src, /if \(curiousShowsBack\(held\)\) \{\s*const toCouple = document\.createElement\('button'\);/,
    '★아래 버튼이 갈래 없이 선다');
});

/* ── 21d 성별 칸 ─────────────────────────────────────────────────── */

test('EN9 ★21d 「성별 (선택)」 = 「내 정보」 넷째 행 · 18b 슬롯 꼴 · ⛔온보딩 0', () => {
  const html = settingsHtml({ rows: { gender: { valueText: 'saju.hourUnknown', unset: true } } });
  const order = ['birth', 'name', 'hour', 'gender'].map((k) => html.indexOf(`data-row="${k}"`));
  assert.ok(order.every((v, i) => v >= 0 && (i === 0 || v > order[i - 1])), `★행 차례가 판과 다르다 ${order}`);
  const row = html.match(/<button [^>]*data-row="gender"[\s\S]*?<\/button>/)[0];
  assert.match(row, /settings\.rowGender/);
  assert.match(row, /common\.optional/, '★「(선택)」 이 없다');
  assert.match(html, /<div data-slot="gender" class="settings-editor" hidden><\/div>/, '★18b 슬롯 꼴이 아니다');
  for (const p of ['web/screens/onboarding.js']) {
    assert.doesNotMatch(code(read(p)), /rowGender|genderFemale|genderMale|SelfGender/, `★${p} 에 성별이 섰다`);
  }
});

test('EN10 ★21d 칩 셋 = 7e 칩 꼴 · 고른 칩 = --color-primary 채움 + 흰 글자 + 600 · ⛔장밋빛 0', () => {
  assert.deepEqual(GENDER_CHIPS.map((c) => c.value), ['F', 'M', null]);
  assert.deepEqual(GENDER_CHIPS.map((c) => c.key), ['settings.genderFemale', 'settings.genderMale', 'onboarding.hourUnknownValue']);
  const html = genderEditorHtml('F');
  const chips = html.match(/<button [^>]*data-gender=[^>]*>[\s\S]*?<\/button>/g) || [];
  assert.equal(chips.length, 3, `★칩이 ${chips.length} 개`);
  assert.match(html, /role="radiogroup"/);
  assert.match(chips[0], /aria-checked="true"/);
  assert.match(chips[0], /background:var\(--color-primary\)/);
  assert.match(chips[0], /color:var\(--color-on-primary\)/);
  assert.match(chips[0], /border:1\.5px solid var\(--color-primary\)/);
  assert.match(chips[0], /font-weight:600/);
  for (const c of chips.slice(1)) {
    assert.match(c, /aria-checked="false"/);
    assert.match(c, /background:var\(--color-surface\)/);
    assert.match(c, /border:1px solid var\(--color-border\)/);
  }
  for (const c of chips) {
    for (const v of ['flex:1', 'border-radius:14px', 'padding:13px 0', 'font-size:15px']) assert.ok(c.includes(v), `★칩 꼴 ${v} 없음`);
  }
  assert.doesNotMatch(html, /rose|#[0-9a-fA-F]{3,8}\b/, '★장밋빛 · 인라인 hex');
  assert.match(html, /onboarding\.trust/, '★저장 안내 글이 없다');
  assert.match(html, /common\.save/, '★저장하기가 없다');
  /* 아무것도 안 골랐을 때 = 셋 다 꺼짐(몰라요 = 안 넣음과 같은 값). */
  assert.equal((genderEditorHtml(null).match(/aria-checked="true"/g) || []).length, 0);
});

test('EN11 ★성별 저장 = 이 기기 lumi: 키 하나 · 「몰라요」 = 안 넣음 · 옛 키는 계속 지운다', async () => {
  const map = new Map([['lumi:selfGender', 'female']]);
  globalThis.localStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
  const id = await import('./identity.js?en11');
  assert.equal(map.has('lumi:selfGender'), false, '★옛 성별 값(0164 에서 지운 것)이 되살아났다');
  id.setSelfGender('F');
  assert.equal(map.get('lumi:selfGenderV2'), 'F');
  assert.equal(id.getSelfGender(), 'F');
  id.setSelfGender(null);
  assert.equal(map.has('lumi:selfGenderV2'), false, '★「몰라요」 가 값을 남겼다');
  assert.equal(id.getSelfGender(), null);
  map.set('lumi:selfGenderV2', 'X');
  assert.equal(id.getSelfGender(), null, '★깨진 값을 성별로 읽었다');
  delete globalThis.localStorage;
});

test('EN12 ★「몰라요」 는 대운을 안 채운다 · 성별은 대운 층만 바꾼다(MU-EN3)', () => {
  const unknown = GENDER_CHIPS.find((c) => c.key === 'onboarding.hourUnknownValue');
  assert.equal(genderForJudge(unknown.value), null, '★「몰라요」 가 성별 값이 됐다');
  assert.equal(genderForJudge('X'), null);
  const p = { birth: '1995-08-15', hour: 9, when: '2026-11-02' };
  const none = judgeToday({ ...p, gender: genderForJudge(unknown.value) }, {});
  assert.ok(Array.isArray(none.flow.daeun.direction), '★몰라요인데 대운 방향이 하나로 섰다');
  assert.equal(none.flow.daeun.currentReason, 'gender-unknown');
  const f = judgeToday({ ...p, gender: genderForJudge('F') }, {});
  assert.equal(typeof f.flow.daeun.direction, 'string');
  /* 대운 층 밖은 같다(성별이 다른 문장을 바꾸지 않는다 · 03장 §1). */
  const strip = (tr) => {
    const c = JSON.parse(JSON.stringify(tr));
    delete c.flow.daeun; delete c.input.gender; delete c.input.confidence.gender;
    c.today.context = c.today.context.filter((x) => x.layer !== 'daeun');
    return JSON.stringify(c);
  };
  assert.equal(strip(none), strip(f), '★성별이 대운 밖 값을 바꿨다');
});

test('EN13 ★성별을 읽는 자리 전수 — 설정 두 함수뿐 · 네트워크로 가는 함수 안 0(MU-EN6)', () => {
  const files = [];
  const walk = (d) => {
    for (const e of readdirSync(join(ROOT, d))) {
      const p = `${d}/${e}`;
      if (statSync(join(ROOT, p)).isDirectory()) walk(p);
      else if (/\.js$/.test(e) && !/\.test\.js$/.test(e)) files.push(p);
    }
  };
  walk('web');
  const sites = [];
  for (const f of files) {
    if (f === 'web/identity.js') continue;
    const lines = code(read(f)).split('\n');
    lines.forEach((ln, i) => {
      if (!/\bgetSelfGender\s*\(/.test(ln) || /^\s*import\b/.test(ln)) return;
      let fn = '?';
      for (let j = i; j >= 0; j -= 1) {
        const m = lines[j].match(/^(?:export\s+)?(?:async\s+)?function\s+(\w+)/);
        if (m) { fn = m[1]; break; }
      }
      sites.push(`${f}:${fn}`);
    });
  }
  /* 셋째 = 리포트 라우트(대운 방향의 유일한 소비처 · EN15) — 그 값은 이 기기 핀 키와 judge 로만 간다. */
  const ALLOWED = ['web/app.js:settingsRowValue', 'web/app.js:settingsBuildEditor', 'web/app.js:renderV2ReportRoute'];
  assert.ok(files.length > 50, `★훑은 파일 ${files.length} — 이 0 이 얇다`);
  assert.deepEqual([...new Set(sites)].sort(), [...ALLOWED].sort(), `★성별을 읽는 자리가 늘었다 — ${sites.join(' · ')}`);
  /* 네트워크 모듈은 성별 접근자를 안 싣는다. */
  for (const f of ['web/roomClient.js', 'web/shareClient.js', 'web/reportClient.js', 'web/analytics.js', 'web/savedPeople.js', 'web/join.js']) {
    assert.doesNotMatch(read(f), /SelfGender|selfGenderV2/, `★${f} 가 성별에 닿는다`);
  }
});

test('EN14 ★새 키 넷 — ko/vi 짝 · 판정 글자 그대로', () => {
  const WANT = {
    'v2steps.curiousEnterName': ['{name}의 오늘 보기 ›', 'Xem hôm nay của {name} ›'],
    'settings.rowGender': ['성별', 'Giới tính'],
    'settings.genderFemale': ['여성', 'Nữ'],
    'settings.genderMale': ['남성', 'Nam'],
  };
  /* vi = 키 짝용 초안(B8 현지 검수 대상) — 이웃 키와 같은 초안 표지 「[VI-TODO] 」 를 단다. */
  for (const [k, [ko, vi]] of Object.entries(WANT)) {
    assert.equal(at(KO, k), afterCoupleCopy(k, ko), `★ko ${k}`);
    assert.equal(at(VI, k), `[VI-TODO] ${vi}`, `★vi ${k}`);
  }
  /* 다시 쓴 기존 키(새 글자 0) — 있는지만. */
  for (const k of ['report.review.title', 'v2steps.boardTitle', 'v2steps.curiousEnter', 'common.optional', 'onboarding.hourUnknownValue', 'onboarding.trust', 'common.save', 'saju.hourUnknown']) {
    assert.equal(typeof at(KO, k), 'string', `★ko ${k} 없음`);
    assert.equal(typeof at(VI, k), 'string', `★vi ${k} 없음`);
  }
});

/* ── 리포트 대운 배선(성별 칸 → 핀 키 · judge · 라우트) ────────────────── */

/** ★옛 키 — 판정 0364 §10-5 꼴을 정의대로 다시 짓는다(⛔구현을 베끼지 않는다 · RC1 과 같은 정의). */
const oldPinKey = (birth, hour, when) => `lumi:v2report:${birth}${Number.isInteger(hour) ? `:h${hour}` : ''}:${when}`;

test('EN15a ★핀 키 성별 칸 — 없으면 옛 키와 바이트 동일 · F/M 은 :gF/:gM 로 갈린다 · 깨진 값은 터진다', () => {
  const W = '2026-11-02';
  let n = 0;
  for (const birth of ['1990-05-17', '1985-12-31', '2001-02-03']) {
    for (const hour of [undefined, 0, 13]) {
      const base = oldPinKey(birth, hour, W);
      assert.equal(pinKey({ birth, hour }, W), base);
      assert.equal(pinKey({ birth, hour, gender: null }, W), base, '★성별 null 이 키를 바꿨다');
      assert.equal(pinKey({ birth, hour, gender: undefined }, W), base, '★성별 없음이 키를 바꿨다');
      const head = base.slice(0, -(W.length + 1));
      assert.equal(pinKey({ birth, hour, gender: 'F' }, W), `${head}:gF:${W}`, '★성별 F 칸이 없다');
      assert.equal(pinKey({ birth, hour, gender: 'M' }, W), `${head}:gM:${W}`, '★성별 M 칸이 없다');
      n += 1;
    }
  }
  assert.equal(n, 9);
  /* 음력 칸 뒤에 선다(달력 칸 바이트는 그대로). */
  const lunar = { birth: '1990-05-17', calendar: 'lunar', lunarDate: '1990-04-23', leapMonth: false };
  assert.equal(pinKey({ ...lunar, gender: 'F' }, W), pinKey(lunar, W).replace(`:${W}`, `:gF:${W}`));
  assert.throws(() => pinKey({ birth: '1990-05-17', gender: 'X' }, W), /gender/, '★깨진 성별을 조용히 키에서 뺐다');
});

function enStorage() {
  const map = new Map();
  return {
    get length() { return map.size; },
    key(i) { return [...map.keys()][i] ?? null; },
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
  };
}

test('EN15b ★리포트 judge 가 성별을 받는다 — F/M = 대운 방향 하나 · 없음 = 두 갈래 · 성별마다 다른 핀', () => {
  const W = '2026-11-02';
  const me = { birth: '1995-08-15', hour: 9 };
  globalThis.localStorage = enStorage();
  _resetMemory();
  try {
    const none = openReportOf(me, W, { savedAt: W });
    assert.ok(Array.isArray(none.trace.flow.daeun.direction), '★성별 없는데 대운 방향이 하나로 섰다');
    assert.equal(none.trace.input.gender, null);
    const f = openReportOf({ ...me, gender: 'F' }, W, { savedAt: W });
    assert.equal(f.fresh, true, '★성별 F 를 열었는데 성별 없음 핀이 이겼다');
    assert.equal(f.trace.input.gender, 'F', '★성별이 judge 에 안 갔다');
    assert.equal(typeof f.trace.flow.daeun.direction, 'string', '★성별 F 인데 대운 방향이 안 섰다');
    const m = openReportOf({ ...me, gender: 'M' }, W, { savedAt: W });
    assert.equal(m.fresh, true);
    assert.equal(m.trace.input.gender, 'M', '★성별이 judge 에 안 갔다');
    assert.notEqual(m.trace.flow.daeun.direction, f.trace.flow.daeun.direction, '★F/M 대운 방향이 같다');
    /* 다시 열면 각자 자기 핀(엔진 호출 0). */
    assert.equal(openReportOf({ ...me, gender: 'F' }, W, { savedAt: W }).engineCalls, 0);
    assert.equal(openReportOf(me, W, { savedAt: W }).engineCalls, 0);
    /* 음력 윤달 몰라요 갈래(엔진 한 벌 합침)도 성별을 싣는다. */
    const leapish = { birth: '2020-05-23', calendar: 'lunar', lunarDate: '2020-04-01', leapMonth: null, birthCandidates: ['2020-04-23', '2020-05-23'] };
    const lf = openReportOf({ ...leapish, gender: 'F' }, W, { savedAt: W });
    assert.equal(lf.trace.input.gender, 'F', '★윤달 몰라요 갈래에서 성별이 빠졌다');
  } finally {
    delete globalThis.localStorage;
    _resetMemory();
  }
});

test('EN15c ★리포트 라우트가 「나」 성별을 넘긴다(getSelfGender → 사람 gender)', () => {
  const app = code(read('web/app.js'));
  const i = app.indexOf('function renderV2ReportRoute()');
  const body = app.slice(i, app.indexOf('\n}\n', i));
  assert.match(body, /getSelfGender\(\)/, '★리포트 라우트가 성별을 안 읽는다');
  assert.match(body, /gender:\s*\w+/, '★리포트 라우트가 사람에 성별을 안 싣는다');
  assert.match(body, /renderV2ReportSections\(/);
});

/* ── qa-EN 뮤턴트 QX1~QX4 를 막는 배선 시험(0394) — 원천 글자 정규식이 아니라 **행동**으로 묻는다 ───────────────
 * app.js 는 node 에서 못 싣는다(DOM). 그래서 **블록을 중괄호 짝으로 잘라 가짜 손(스텁)을 끼워 실행**한다.
 * ⚠️범위: 주석은 벗기고(개수를 찍는다) · 따옴표 안 중괄호는 안 벗긴다(잘라낸 블록이 짝 맞고 길이가 합리적인지 단언으로 좁힌다).
 * ⚠️안 보는 것: 진짜 DOM 클릭 · 방 본문을 문자열 조립으로 만드는 인위적 우회(QX7 — 정적 시험으로 원리적으로 못 막는다). */
const APP_RAW = read('web/app.js');
const APP = code(APP_RAW);
const strippedComments = (APP_RAW.match(/\/\*[\s\S]*?\*\//g) || []).length + (APP_RAW.match(/(^|[^:])\/\/.*$/gm) || []).length;
test('EN15d 스캐너 범위 — app.js 에서 주석 조각을 몇 개 뺐는지 찍는다(0 이면 자가 죽은 것)', (tc) => {
  tc.diagnostic(`app.js 주석 제외 ${strippedComments} 조각 · 코드 ${APP.length} 자 (따옴표 안 문자열은 안 벗김)`);
  assert.ok(strippedComments > 100 && APP.length > 100000, '★app.js 를 얇게 읽었다');
});
/** `{` 위치에서 짝 맞는 `}` 까지 — 못 맞추면 터진다. */
function balanced(src, open) {
  assert.equal(src[open], '{', '★블록 시작이 { 가 아니다');
  let depth = 0;
  for (let i = open; i < src.length; i += 1) {
    if (src[i] === '{') depth += 1;
    else if (src[i] === '}') { depth -= 1; if (depth === 0) return src.slice(open, i + 1); }
  }
  throw new Error('★중괄호가 안 맞는다 — 블록을 못 잘랐다');
}

test('EN16 ★(QX2) 설정 입구 손잡이 — 생일 없음이면 **기본 이동을 막고** 생일 슬롯을 연다 · 있으면 손대지 않는다', () => {
  const i = APP.indexOf('onReportEntry:');
  assert.ok(i > 0, '★onReportEntry 손잡이를 못 찾았다');
  const arrow = APP.indexOf('=>', i);
  const body = balanced(APP, APP.indexOf('{', arrow));
  assert.ok(body.length > 40 && body.length < 600, `★잘린 본문 ${body.length} 자 — 자르기가 틀렸다`);
  const run = (birth) => {
    const calls = { prevent: 0, open: [] };
    const fn = new Function('reportEntryAction', 'getSelfBirth', 'openSettingsRow', 'moduleEl', 'ev', body);
    fn(reportEntryAction, () => birth, (m, row) => calls.open.push([m, row]), 'MOD', { preventDefault: () => { calls.prevent += 1; } });
    return calls;
  };
  const none = run(null);
  assert.equal(none.prevent, 1, '★생일 없음인데 preventDefault 를 안 부른다 — 링크가 그대로 「홈으로」 판으로 간다(MU-EN5 의 실제 길)');
  assert.deepEqual(none.open, [['MOD', 'birth']], '★생일 없음이 생일 슬롯을 안 연다');
  const has = run('1995-08-15');
  assert.equal(has.prevent, 0, '★생일 있음인데 이동을 막는다');
  assert.deepEqual(has.open, [], '★생일 있음인데 슬롯을 연다');
});

test('EN17 ★(QX3) 4d 이동 줄(ctx.curious)은 **생일을 쓸 수 있는 사람(curiousHold)에게만** 선다 — 대입이 한 곳 · 가드 안', () => {
  const sites = [...APP.matchAll(/ctx\.curious\s*=/g)];
  assert.equal(sites.length, 1, `★ctx.curious 대입이 ${sites.length} 곳 — 한 곳이어야 가드를 단언할 수 있다`);
  const lineStart = APP.lastIndexOf('\n', sites[0].index) + 1;
  assert.match(APP.slice(lineStart, sites[0].index), /^\s*if \(curiousHold\)\s*$/, '★이동 줄이 curiousHold 가드 밖에서 선다(생일 못 쓰는 사람에게 폼이 선다 · 0394 멈춤 칸)');
  assert.match(APP, /const curiousHold = personCuriousHold\(/, '★curiousHold 의 출처가 personCuriousHold 가 아니다');
  /* 가드의 근거 — 생일 못 쓰는 사람은 null 이다(순수 함수가 정의대로). */
  for (const bad of [null, {}, { birth: '' }, { birth: null }, { birth: 19950815 }]) assert.equal(personCuriousHold(bad, 'p1'), null);
  assert.ok(personCuriousHold({ birth: '1995-08-15' }, 'p1'));
});

test('EN18 ★(QX1) 리포트 라우트는 **genderForJudge(getSelfGender()) 값 그대로** 사람의 gender 에 싣는다 — 널·상수 0', () => {
  const i = APP.indexOf('function renderV2ReportRoute()');
  assert.ok(i > 0);
  const body = APP.slice(i, APP.indexOf('\n}\n', i));
  const src = body.match(/const (\w+) = genderForJudge\(getSelfGender\(\)\)/);
  assert.ok(src, '★성별 변수가 genderForJudge(getSelfGender()) 에서 나오지 않는다');
  const call = body.match(/renderV2ReportSections\(([^;]*)\)\);?\s*$/m);
  assert.ok(call, '★renderV2ReportSections 호출을 못 찾았다');
  assert.match(call[1], new RegExp(['gender:', String.fromCharCode(92) + 's*', src[1], String.fromCharCode(92) + 'b'].join('')), '★사람 gender 가 그 변수가 아니다(널·상수·표현식 가능)');
  assert.doesNotMatch(call[1], /gender:\s*(null|undefined|false|true|0|['"`])/, '★사람 gender 에 상수/널을 싣는다');
  assert.doesNotMatch(call[1], /&&\s*\w+\s*\}|null\s*&&/, '★성별이 논리식에 눌려 있다');
});

test('EN19 ★(QX4) 성별 저장은 **고른 칩 값**을 쓴다 — 여성/남성/몰라요 → F/M/null (행동)', () => {
  const marks = [...APP.matchAll(/if \(rowKey === 'gender'\) \{/g)].map((m) => m.index);
  const blocks = marks.map((m) => balanced(APP, APP.indexOf('{', m))).filter((b) => /setSelfGender/.test(b));
  assert.equal(blocks.length, 1, `★setSelfGender 를 담은 성별 편집기 블록이 ${blocks.length} 개`);
  const blk = blocks[0];
  assert.ok(blk.length > 300 && blk.length < 3000, `★잘린 본문 ${blk.length} 자`);
  const press = (initial, chipValue) => {
    const saved = [];
    const inner = { listeners: {}, innerHTML: '', setAttribute() {}, addEventListener(t, f) { inner.listeners[t] = f; }, querySelector: () => null };
    let made = 0;
    const el = () => { made += 1; return made === 1 ? { appendChild() {}, append() {} } : inner; };
    // RC40: 저장값 snapshot을 받는다. 칩→setter F/M/null 다섯 행동 단언은 유지한다.
    const fn = new Function('rowKey', 'el', 'snapshot', 'setSelfGender', 'genderEditorHtml', 'refresh', 't', `${blk}`);
    fn('gender', el, { value: initial }, (v) => saved.push(v), () => '', () => {}, (k) => k);
    const click = (matches, attr) => ({ target: { closest: (sel) => (matches(sel) ? { getAttribute: () => attr, focus() {} } : null) } });
    if (chipValue !== undefined) inner.listeners.click(click((s) => s === '[data-gender]', chipValue));
    inner.listeners.click(click((s) => s === '[data-act="gender-save"]', null));
    return saved;
  };
  assert.deepEqual(press(null, 'M'), ['M'], '★남성을 골랐는데 다른 값이 저장된다');
  assert.deepEqual(press(null, 'F'), ['F'], '★여성을 골랐는데 다른 값이 저장된다');
  assert.deepEqual(press('F', ''), [null], '★「몰라요」를 골랐는데 값이 저장된다');
  assert.deepEqual(press('M', undefined), ['M'], '★칩을 안 눌렀을 땐 기존 값 그대로여야 한다');
  assert.deepEqual(press('F', 'X'), [null], '★깨진 칩 값이 성별로 저장된다');
});

/* ── EN21c-name — 21c 줄 이름 == 도착 면 머리 이름(판정 0397 §2-4 · D-EN21c · T-N ⑦) ───────────────────────── */

test('EN21c-name ★21c 줄 이름 == 도착 면 머리 이름 — 같은 손(partnerFromSaved) · pp3(호칭 ≠ 닉네임) · pp2(14자) (죽이는 뮤턴트 MU-21C: 줄 이름 = 닉네임)', async () => {
  const { partnerFromSaved } = await import('./screens/v2-couple-steps.js');
  const { saveCallName, callNameOf, _resetMemory: resetNames } = await import('./callName.js');
  const { holdCoupleScene, heldPartner, takeCoupleScene } = await import('./v2CoupleHold.js');
  const store = new Map();
  globalThis.localStorage = { get length() { return store.size; }, key: (i) => [...store.keys()][i] ?? null, getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  resetNames();
  try {
    const NAME_LIMIT = 12;
    const samples = [
      { label: 'pp3 호칭 ≠ 닉네임', saved: { birth: '1996-03-04', nickname: '친구닉네임' }, call: '하늘', want: '하늘' },
      { label: 'pp2 닉네임 14자 · 호칭 없음', saved: { birth: '1994-11-23', nickname: '열네글자짜리긴닉네임입니다요' }, call: null, want: '열네글자짜리긴닉네임입니' },
    ];
    assert.equal([...samples[1].saved.nickname].length, 14, 'pp2 표본이 14자가 아니다');
    for (const s of samples) {
      if (s.call) saveCallName(s.saved.birth, s.call);
      /* 정의대로 다시 계산 — 부르는 이름 먼저, 없으면 닉네임을 앞 12자(구현 함수를 베끼지 않고 시험 안에서). */
      const expected = (s.call || s.saved.nickname.trim().slice(0, NAME_LIMIT));
      assert.equal(expected, s.want, `${s.label}: 표본의 기대 이름이 정의와 어긋난다`);
      /* 줄 이름: 4d 가 하는 대로 partnerFromSaved → personCuriousHold → 줄 글자(curiousEntryLabel). */
      const hold = personCuriousHold(partnerFromSaved(s.saved), 'p-' + s.label);
      assert.ok(hold, `${s.label}: 넘길 사람이 없다`);
      const lineLabel = curiousEntryLabel(hold.name, (k, v) => `${k}|${v ? v.name : ''}`);
      assert.equal(lineLabel, `v2steps.curiousEnterName|${expected}`, `${s.label}: 줄 이름 ≠ 기대 ${expected}`);
      /* 도착 면: 메모리 손에 쥐여 준 그 사람의 머리 이름(heldPartner().name). */
      holdCoupleScene('person:fv', null, '', CURIOUS_ENTRY_HASH, hold);
      const arrive = heldPartner();
      takeCoupleScene('person:fv');
      assert.equal(arrive.name, expected, `${s.label}: 도착 면 머리 이름 ≠ 기대 ${expected}`);
      assert.equal(arrive.name, hold.name, `${s.label}: 줄 이름과 도착 면 머리 이름이 다른 손에서 나왔다`);
      assert.ok([...arrive.name].length <= NAME_LIMIT, `${s.label}: 12자 한도 초과`);
    }
    assert.notEqual(samples[0].want, samples[0].saved.nickname.trim().slice(0, NAME_LIMIT), '대조군 — pp3 에서 닉네임 앞 12자와 호칭이 달라야 줄 이름 = 닉네임 고장을 가른다');
    /* 호출부 — 줄 이름은 curiousHold.name 에서만 나오고(닉네임 직접 아님) · 도착 면은 held.name 을 먼저 쓴다. */
    assert.match(APP, /curiousEntryLabel\(curiousHold\.name, t\)/, '★MU-21C — 21c 줄 이름이 curiousHold.name(partnerFromSaved 와 같은 손)에서 안 나온다');
    assert.match(code(read('web/screens/v2-curious-steps.js')), /typeof held\.name === 'string' && held\.name \? held\.name :/, '★도착 면 머리가 held.name 을 먼저 안 쓴다');
    assert.equal(typeof callNameOf, 'function');
    process.stdout.write(`# EN21c-name 표본 ${samples.length} · 줄 == 도착 머리 == 「${samples.map((s) => s.want).join('」 · 「')}」\n`);
  } finally {
    delete globalThis.localStorage;
    resetNames();
  }
});
