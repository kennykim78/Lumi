/**
 * ★Kenny 1차 QA 처방 잠금 (2026-09-02 · 지시 `0156`).
 *
 * ★**잠그는 것은 「고쳤다」가 아니라 「되돌아가면 운다」**이다. 각 항목은 **되돌렸을 때 빨개지는
 *   최소 단언** 하나씩이다(뮤테이션은 보고 §D 에 실측으로 적었다).
 *
 * ⚠️**이 파일이 못 보는 것**: 실렌더 픽셀·스크롤 실제 위치·서버. 그건 `_workspace/0156/*.txt`
 *   (실브라우저 실측)가 든다. 여기서는 **계약과 규칙 표**를 든다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { MIN_MEMBERS_BY_KIND, minMembersFor, memberCountOf } from './boardView.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

/* ── QA-001 · 이름이 방에 붙는다 ─────────────────────────────────────── */
test('Q1 ★방 생성이 **적어 둔 이름**을 기본값으로 보낸다 — 그리고 보여 준 값과 같다', () => {
  const src = read('web/app.js');
  assert.match(src, /function selfRealName\(\)/, '실명 전용 헬퍼가 사라졌다');
  // 컴프 경로: roomNickname 이 selfRealName() 으로 초기화되고, 화면에 넘기는 hostName 이 **같은 값**이다.
  assert.match(src, /let roomNickname = selfRealName\(\);/,
    '★방 별명이 다시 빈 문자열로 시작한다 — 그러면 보드가 「이름 없는 친구」로 돌아간다');
  assert.match(src, /const hostName = roomNickname;/,
    '★보여 주는 값과 보내는 값이 갈라졌다 — QA-001 의 뿌리가 그 어긋남이었다');
  // 폴백 경로(프로필 없이 들어온 화면)도 같은 기본값을 넣는다.
  assert.match(src, /hostNick\.value = selfRealName\(\);/, '폴백 폼의 기본값이 사라졌다');
});

test('Q2 ★익명 폴백은 **지우지 않았다** — 이름이 정말 없으면 그게 맞다', () => {
  const src = read('web/app.js');
  assert.match(src, /party\.anonymousMember/, '익명 라벨 사용처가 사라졌다(조건 2ⓑ 위반)');
  // selfRealName 은 'skip'·null 을 빈 문자열로 돌려준다 — 즉 **강제로 「나」를 보내지 않는다**.
  assert.match(src, /return n && n !== 'skip' \? n : '';/, 'selfRealName 의 계약이 바뀌었다');
});

/* ── QA-012 · 빈 값으로 눌렀을 때 **보이는** 반응 ────────────────────── */
test('Q3 ★온보딩 검증 문구를 **보이는 자리로 끌어온다**(360×640 에서 화면 밖이었다)', () => {
  const src = read('web/app.js');
  const i = src.indexOf('QA-012');
  assert.ok(i > 0, 'QA-012 처방 주석이 사라졌다 — 왜 그렇게 했는지가 사라지면 다음 사람이 되돌린다');
  const block = src.slice(i, i + 1800); // ★창을 실측으로 잡는다 — 좁으면 있는 것도 「없다」가 된다
  assert.match(block, /scrollIntoView/, '★노트를 끌어오는 코드가 사라졌다 — 작은 화면에서 다시 「무반응」이 된다');
  assert.match(block, /requestAnimationFrame/,
    '★같은 프레임에서 부르면 **포커스 스크롤이 되돌린다**(실측) — 다음 프레임 보장이 사라졌다');
});

/* ── QA-013 · 연/월 전에도 빈 화면이 아니다 ──────────────────────────── */
// RC39 17c-r2는 31칸 대신 안내를 명시한다. 임의 기본값 금지 계약은 그대로 유지.
test('Q4 ★연/월 전 안내를 세우고 격자·요일을 숨긴다(17c-r2)', () => {
  const src = read('web/ui/BirthPicker.js');
  assert.match(src, /pending\.setAttribute\('role', 'note'\)/);
  assert.match(src, /pendingText\.textContent = labels\.pickYearMonthFirst/);
  assert.match(src, /pending\.hidden = !!\(state\.y && state\.m\)/);
  assert.match(src, /grid\.hidden = !pending\.hidden/);
  assert.match(src, /weekdays\.hidden = !pending\.hidden \|\| lunarMode\(\)/);
  // ★기본값을 넣지 않는다 — 생년월일에 임의 기본값은 「안 고른 값이 제출」로 이어진다.
  // ★자리 표시 **분기 안**만 본다 — 바깥의 select 핸들러는 당연히 state 를 쓴다(자를 좁게 잡는다).
  const gi = src.indexOf('if (!state.y || !state.m) {');
  const pendingBlock = src.slice(gi, src.indexOf('return;', gi));
  assert.ok(gi > 0, '자리 표시 분기를 못 찾았다');
  assert.doesNotMatch(pendingBlock, /pendingCells\(/, '연/월 전 31칸 복원 금지');
  assert.doesNotMatch(pendingBlock, /state\.y\s*=|state\.m\s*=/,
    '★격자를 채우려고 연/월에 기본값을 넣었다 — 그건 사용자가 안 고른 값이다');
  const css = read('public/assets/base.css');
  assert.match(css, /\.birth-picker__pending \{/, '안내 칸 스타일이 없다');
});

/* ── 조건 5ⓒ · 「몇 명부터」는 **한 곳**에 있다 ──────────────────────── */
test('Q5 ★2인 방에서 축퇴 카드가 숨는다 — 규칙은 표 하나가 든다', () => {
  // 2인에서 뜻이 없다고 판정된 것들(코드 파생 근거는 표 주석에 있다).
  for (const kind of ['mvp', 'leader', 'breaker', 'missionRole', 'seating', 'missionPair', 'moodMaker']) {
    assert.equal(minMembersFor(kind), 3, `${kind} 의 최소 인원이 바뀌었다`);
  }
  // 주인공과 놀이 카드는 2인에서도 남는다.
  for (const kind of ['bestMatch', 'whoPays', 'game']) {
    assert.equal(minMembersFor(kind), 2, `${kind} 가 2인 방에서 사라졌다 — 그러면 보드가 빈다`);
  }
  // 표에 없는 새 kind 는 **조용히 숨지 않는다**(기본 2).
  assert.equal(minMembersFor('someNewKind'), 2, '모르는 kind 를 숨기면 새 카드가 조용히 사라진다');
  assert.ok(Object.isFrozen(MIN_MEMBERS_BY_KIND), '표가 얼어 있지 않다 — 런타임에 흔들린다');
});

test('Q6 ★인원수는 **페어 수에서 역산**한다(멤버 배열이 없어도 안전)', () => {
  assert.equal(memberCountOf({ pairScores: { 'a|b': 1 } }), 2);
  assert.equal(memberCountOf({ pairScores: { 'a|b': 1, 'a|c': 1, 'b|c': 1 } }), 3);
  assert.equal(memberCountOf({ members: [1, 2, 3, 4] }), 4, '멤버 배열이 있으면 그걸 쓴다');
  assert.equal(memberCountOf({}), 0);
});

test('Q7 ★엔진은 **안 건드렸다** — 카드 선정의 결정론이 그대로다', () => {
  const engine = read('engine/board.js');
  // 인원수 게이트가 엔진으로 새면 rand() 소비 순서가 바뀐다(freeze 파괴).
  assert.doesNotMatch(engine, /MIN_MEMBERS_BY_KIND|minMembersFor/,
    '★인원수 규칙이 엔진으로 갔다 — 카드 픽이 밀려 모든 방의 보드가 바뀐다');
});

/* ── QA-011 · 결과를 주소가 기억한다(오늘) ───────────────────────────── */
test('Q8 ★`r=1` 이 라우터까지 도착한다 — 파서가 안 넘기면 죽은 파라미터가 된다', () => {
  const src = read('web/app.js');
  const i = src.indexOf('function parseQuery');
  const block = src.slice(i, i + 800);
  assert.match(block, /r: params\.get\('r'\) === '1' \? '1' : null/,
    '★파서가 `r` 을 안 넘긴다 — 같은 자리에서 `q.with` 가 그렇게 죽어 있었다');
  assert.match(src, /_resultOpen = q\.r === '1';/, '라우터가 표식을 안 만든다');
  assert.match(src, /if \(autoReveal && hasSelf\) doReveal\(\);/, '오늘 화면이 표식을 안 쓴다');
  assert.match(src, /markHashParam\('r', '1'\)/, '결과를 연 뒤 주소에 표식을 안 남긴다');
});

test('Q9 ★주소 표식은 **렌더를 다시 돌리지 않는다**(replaceState)', () => {
  const src = read('web/app.js');
  const i = src.indexOf('function markHashParam');
  const block = src.slice(i, i + 700);
  assert.match(block, /history\.replaceState/,
    '★`location.hash = …` 로 바꾸면 라우터가 다시 그려 **방금 연 결과가 사라진다**');
  assert.doesNotMatch(block, /location\.hash\s*=/, '주소를 대입으로 바꾸고 있다');
});

/* ── 조건 5ⓓⓔ · 게스트의 행동이 보드에 남는다 ──────────────────────── */
test('Q10 ★게스트가 보드에서 **본체로 갈 길**을 잃지 않는다(0154 가 만든 결함의 수리)', () => {
  const src = read('web/join.js');
  assert.match(src, /bridgeBtn/, '보드에 앱 본체 다리가 없다 — 대기실을 숨기면 그 안의 행동도 숨는다');
  assert.match(src, /t\('join\.appBridge'\)/, '★새 문구를 만들지 말고 있던 키를 쓴다');
});

test('Q11 ★게스트의 「보드 열기」는 **주 동선이 아니라 탈출구**다(감독 판정)', () => {
  const src = read('web/screens/join-waiting.js');
  const i = src.indexOf('data-act="openBoard"');
  const line = src.slice(Math.max(0, i - 400), i + 400);
  assert.doesNotMatch(line, /background:var\(--color-primary\)/,
    '★게스트 버튼이 다시 가득 찬 원색이다 — 「따라간다」가 맞는데 「눌러라」로 읽힌다');
  // While waiting, the words are the ones of approved mock-group frame 167 (c1645770).
  assert.match(line, /t\(waiting \? 'join\.peekBoard' : 'party\.openBoard'\)/, '문구는 그대로여야 한다(새 문구 0)');
});

/* ══ 0158 — 자동채움은 지울 수 있어야 하고, 복원은 한 방식이어야 한다 ══════════ */

test('Q12 ★비우면 **빈 채로 나간다** — 자동채움이 강제가 아니다(감독 조건)', () => {
  const src = read('web/app.js');
  // ★바텀시트가 여럿이라 **방 별명 시트**를 이름으로 찾는다(㉜ — 무엇을 잡을지 말한다).
  const anchor = src.indexOf("t('feedback.nicknameTitle')");
  assert.ok(anchor > 0, '방 별명 시트를 못 찾았다');
  const i = src.indexOf('const commit = () => {', anchor);
  const block = src.slice(i, i + 700);
  assert.match(block, /roomNickname = input\.value\.trim\(\);/,
    '★`if (v) roomNickname = v` 로 돌아갔다 — 그러면 **지워도 옛 값이 나간다**(지울 수 없는 자동채움)');
  // ★주석은 이력이다(왜 그렇게 했는지가 거기 있다) — **코드에서만** 본다.
  const code = block.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(code, /if \(v\) roomNickname/, '빈 값을 버리는 가지가 살아 있다');
});

test('Q13 ★복원은 **한 방식**이다 — 세 화면이 같은 표식·같은 함수를 쓴다', () => {
  const src = read('web/app.js');
  // 표식은 하나(`_resultOpen`) — 화면마다 다른 전역을 만들지 않는다.
  // ★주석 속 이름은 이력이다 — **코드에서만** 본다(주석 제거 후 판정).
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
  assert.doesNotMatch(code, /_todayAutoReveal/, '★화면별 표식이 다시 갈라졌다(두 벌 금지)');
  const routes = src.match(/_resultOpen = q\.r === '1';/g) || [];
  assert.ok(routes.length >= 3, `라우터가 표식을 세우는 자리 ${routes.length} — today·couple·curious 셋이어야 한다`);
  // 저장·복원도 한 쌍의 함수로만.
  assert.match(src, /function resumeSave\(route, state\)/, '공통 저장 함수가 없다');
  assert.match(src, /function resumeLoad\(route\)/, '공통 복원 함수가 없다');
  for (const call of ["resumeSave('today')", "resumeSave('couple'", "resumeSave('curious'"]) {
    assert.ok(src.includes(call), `${call} 가 없다 — 그 화면만 다른 방식을 쓰고 있다`);
  }
});

test('Q14 ★★주소에는 **표식만** 간다 — 상대 생년월일은 절대 안 싣는다(감독 판정 §4ⓐ)', () => {
  const src = read('web/app.js');
  // markHashParam 호출은 ('r','1') 하나뿐이어야 한다(다른 값이 붙으면 주소로 새는 길이 열린다).
  // ★정의(`function markHashParam(name, value)`)는 호출이 아니다 — 빼고 센다.
  const calls = [...src.matchAll(/(?<!function )markHashParam\(([^)]*)\)/g)]
    .map((m) => m[1].trim()).filter((a) => a !== 'name, value');
  assert.deepEqual([...new Set(calls)], ["'r', '1'"],
    `주소에 실리는 값이 늘었다: ${JSON.stringify(calls)} — 생년월일이 주소·기록·공유 링크에 남는다`);
  // 저장 자리는 sessionStorage 여야 한다(localStorage 면 탭을 닫아도 남는다).
  const i = src.indexOf('function resumeSave');
  const block = src.slice(i, i + 900);
  assert.match(block, /sessionStorage\.setItem/, '★sessionStorage 가 아니다');
  assert.doesNotMatch(block, /localStorage\./, '★localStorage 로 바뀌었다 — 탭을 닫아도 남는다(방침 축이 달라진다)');
});
