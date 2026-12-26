/**
 * ★★**「내 데이터 삭제」가 정말 지우나**(2026-08-28 · 지시 `0114` 조건 2).
 *
 * 약속은 로케일별 `legal.json` 에 있고 **실측은 0** 이었다. 실측해 보니 —
 * (⚠️경로를 별표로 적으면 블록 주석이 **거기서 닫힌다** — 이 회차에 한 번 당했다.)
 *   · `localStorage` **8키 → 0** ✅
 *   · `sessionStorage` `lumi:activeParty` **남았다** ⛔ (방 id·참여 코드)
 * ★그 세션 키들은 `0106`·`0108` 에서 **내가 넣은 것**이고 그때 삭제 경로에 안 물었다.
 * > ★★**저장소를 늘리면 지우는 자리도 같이 늘어야 한다.**
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**:
 *   · **본다** — 삭제 코드가 **두 저장소를 다** 도는가(소스 구조) · 접두 규약.
 *   · ⛔**안 본다** — 실렌더에서 정말 비는지. 그 근거는 `_workspace/0114/delete-5.txt`
 *     (버튼 두 걸음 → 확인 다이얼로그 → 저장소 전수 스캔 · **8키 → 0 · 세션 1 → 0**).
 *   · ⛔**서버는 안 본다** — `api/` 잠김. 방·멤버 행은 **남고** TTL 6시간으로 사라진다(보고 §D).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin, relative, sep } from 'node:path';
import { stripComments } from '../tools/strip-strings.mjs';

const ROOT = pjoin(dirname(fileURLToPath(import.meta.url)), '..');
const APP = readFileSync(pjoin(ROOT, 'web/app.js'), 'utf8');

/** 삭제 함수 본문만 잘라 본다 — ★좌표를 못 찾으면 터뜨린다(빈 구간은 무엇이든 통과시킨다). */
function clearBody() {
  const from = APP.indexOf('function clearAllLocal()');
  assert.ok(from > 0, '`clearAllLocal` 을 못 찾았다 — 이 잠금의 좌표가 깨졌다');
  const to = APP.indexOf('\n}', APP.indexOf('sessionStorage', from));
  assert.ok(to > from, '구간 끝을 시작 뒤에서 못 찾았다');
  const body = APP.slice(from, to);
  assert.ok(body.length > 300, `구간이 너무 짧다(${body.length})`);
  return body;
}

test('DD1 ★두 저장소를 **다** 돈다 — 하나만 지우면 「지웠다」가 거짓이 된다', () => {
  const body = clearBody();
  for (const store of ['localStorage', 'sessionStorage']) {
    assert.ok(body.includes(store), `★${store} 를 안 지운다`);
    // 각 저장소마다 **키를 훑어** 지우는 루프가 있어야 한다(한 키만 지우면 새 키가 남는다).
    const re = new RegExp(`${store}[\\s\\S]{0,400}?\\.key\\(i\\)`);
    assert.match(body, re, `★${store} 를 **전수로** 안 돈다 — 키를 하나씩 적으면 다음 키를 놓친다`);
  }
});

test('DD2 ★접두 하나로 지운다 — 새 키가 생겨도 같이 지워진다', () => {
  const body = clearBody();
  const prefixes = body.match(/indexOf\('lumi:'\)\s*===?\s*0/g) || [];
  assert.ok(prefixes.length >= 2,
    `★\`lumi:\` 접두 검사가 ${prefixes.length}곳 — 두 저장소 각각에 있어야 한다`);
});

/* ── DD3 · 인메모리 폴백 전수(0334 mem-clear) ────────────────────────────────────────────────
 * ★기대 집합을 **손으로 적지 않는다** — `web/` 아래 모든 모듈(시험 제외)에서 **모듈 최상위**의
 *   `let|const|var _memory…` 선언을 훑어 도출한다. 그다음 `clearAllLocal` 이 **이른 반환 앞에서** 부르는 함수들의
 *   **본문**을 (app.js 의 import 를 따라) 찾아, 그 본문이 다시 대입·비우는 `_이름` 을 모은다. 도출 ⊆ 정리 여야 한다.
 *   ⇒ 나중에 누가 `_memory` 폴백을 새로 들이고 훅을 안 달면 **여기가 빨개진다**(뮤테이션으로 확인 · 0334 mem-clear).
 * ⚠️★**이 자가 안 보는 것**(상위 조항 — 좁힌 범위를 적는다):
 *   · `_memory` 로 시작하지 **않는** 이름의 폴백 — 아래 `NON_CONVENTION` 표에 **손으로** 적은 것만 본다(4개).
 *   · 함수 안(지역) 폴백 · 클로저 · 다른 접두의 캐시(`_cache`·`_packs` — 공개 콘텐츠/계산 memo · 저장소 폴백 아님).
 *   · 훅이 **실제로** 비우는지(실렌더) — 그건 `web/deleteMemoryFallback.test.js` 가 본다.
 */
const WEB = pjoin(ROOT, 'web');
function walkJs(dir, out = []) {
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = pjoin(dir, ent.name);
    if (ent.isDirectory()) { if (ent.name !== 'node_modules') walkJs(p, out); continue; }
    if (!/\.m?js$/.test(ent.name) || /\.test\.m?js$/.test(ent.name)) continue;
    out.push(p);
  }
  return out;
}
const rel = (p) => relative(ROOT, p).split(sep).join('/');

/** 도출 — 모듈 최상위 `_memory*` 선언 전수. `file:name` 집합. */
function memoryFallbackInventory() {
  const found = [];
  for (const file of walkJs(WEB)) {
    const raw = readFileSync(file, 'utf8');
    if (!raw.includes('_memory')) continue;   // 글자가 없으면 선언도 없다(주석 걷기는 비싸다 — 있는 파일만)
    const src = stripComments(raw, rel(file));
    for (const m of src.matchAll(/^(?:export\s+)?(?:let|const|var)\s+(_memory\w*)\b/gm)) found.push(`${rel(file)}:${m[1]}`);
  }
  return found;
}

/** `_memory` 로 시작하지 않는 폴백(손으로 적은 표 · 4개). `hook` 이 null 이면 면제(사유 필수). */
const NON_CONVENTION = [
  { id: 'web/app.js:_activeParty', hook: true, why: '방 핸들(sessionStorage 폴백 · 방 id·참여 코드) — clearActiveParty' },
  { id: 'web/v2CoupleHold.js:_held', hook: true, why: '궁합 면 상대 보기 왕복의 연 자리(DOM · 상대 칸 값 = 제3자 생일 · 메모리만) — dropCoupleScene(0334 B4)' },
  { id: 'web/engineCache.js:_cache', hook: true, why: '엔진 결과 memo(지운 사람의 생일에서 나온 계산 결과 · 메모리만) — invalidateEngineCache(0336 §2-4)' },
  { id: 'web/flags.js:_overrides', hook: null, why: '시험 스위치(?test=) 캐시 — 사용자 데이터 아님 · 「이 판은 켜진 채로」가 계약' },
];
/** 도출 집합 안의 면제(사유 필수 · 개수를 찍는다). */
const EXEMPT = {
  'web/contentClient.js:_memoryStore': '공개 콘텐츠 팩 캐시(lumi:pack:) — 사용자 데이터 0',
  'web/contentClient.js:_memorySession': '매니페스트 확인 표식(로케일 이름뿐) — 사용자 데이터 0',
};
/* ★절대 개수 잠금(0334 mem-clear 실측): `_memory*` 모듈 최상위 선언 = 17 (면제 2 · 훅 대상 15).
 *   새 폴백을 들이면 이 수도 같이 고친다 — 그 손질이 「삭제 훅을 달았나」를 묻는 자리다.
 *   0360 O1: +1 `identity.js:_memorySelfCal`(「나」 음력 메타 · `clearSelfMemory` 가 비운다) = 18 (면제 2 · 훅 대상 16).
 *   p4: +1 `settingsStore.js:_memorySoundOff` (`clearSettings` 가 비운다) = 19 (면제 2 · 훅 대상 17).
 *   P3: +1 `keepStore.js:_memory` (card collection and 7-day record, emptied by `clearKeep`) = 20 with the line above (exempt 2, hooked 18).
 *   Music: +1 `settingsStore.js:_memoryMusicOff` (emptied by `clearSettings`) = 21 (exempt 2, hooked 19). */
const INVENTORY_TOTAL = 21;

function functionBody(src, name, label) {
  const at = src.search(new RegExp('(?:^|\\n)(?:export\\s+)?function\\s+' + name + '\\s*\\('));
  if (at < 0) return null;
  const open = src.indexOf('{', src.indexOf('(', at));
  let depth = 0;
  for (let i = open; i < src.length; i += 1) {
    if (src[i] === '{') depth += 1;
    else if (src[i] === '}') { depth -= 1; if (depth === 0) return src.slice(open, i + 1); }
  }
  throw new Error(`${label}: ${name} 본문의 닫는 괄호를 못 찾았다`);
}

/** app.js 의 named import → { 이름: 'web/x.js' }. */
function importMap() {
  const map = {};
  const src = stripComments(APP, 'web/app.js');
  for (const m of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*'(\.\/[^']+)'/g)) {
    const file = rel(pjoin(WEB, m[2]));
    for (const part of m[1].split(',')) {
      const bits = part.trim().split(/\s+as\s+/);
      if (bits[0]) map[(bits[1] || bits[0]).trim()] = { file, name: bits[0].trim() };
    }
  }
  return map;
}

/** ★「비운다」= 대입의 우변이 **실제로 비우는 꼴**일 때만(0334 mem-clear qa · 뮤테이션 D2: `_x = _x;` 가 통과하던 구멍).
 *  실측 14 훅(대입 18줄)이 쓰는 꼴: `null` · `new Map()` · 객체 리터럴(`{ ritual: null, journal: null }`) · `.clear()`(위 정규식 별도 가지).
 *  같은 족의 `undefined`·`new Set()`·`[]`·`{}`·`''`·`false`·`0` 도 허용한다. ⛔식별자·호출·자기 대입(`_x = _x`)은 비움이 아니다. */
const EMPTYING_RHS = /^(?:null|undefined|new\s+(?:Map|Set|WeakMap|WeakSet)\(\s*\)|\[\s*\]|\{\s*(?:\w+\s*:\s*(?:null|undefined|false|0|''|\[\s*\]|new\s+(?:Map|Set)\(\s*\))\s*,?\s*)*\}|''|""|false|0)$/;

/** ★0336 A2 · 필드별 — 0 이 **유효한 값**인 필드(생시 0 = 자시 · 생일 · 이름 · 나이)는 `0`·`false`·`''` 을 비움으로 안 센다.
 *  「지웠다」가 「자시로 바꿨다」로 통과하던 구멍(B5 qa ③ · 변이 `_memorySelfHour = 0`). 이런 이름은 `null`/`undefined`/빈 컨테이너만 비움이다. */
/* ★0336 A2 qa-batch — 부분문자열 정규식(`age` 가 `_memoryAge` 불리언을 잡던 오탐)을 **명시 표**로 바꿨다.
 *   인벤토리(web/ `_memory*` 스칼라 · 이 회차 실측): identity.js 의 `_memoryId`(익명 id) · `_memorySelfBirth` · `_memorySelfHour` ·
 *   `_memorySelfName` = 0·빈문자가 유효한 스칼라 → **`null`/`undefined` 만** 비움(빈 컨테이너 `[]`·`{}`·`new Map()` 도 비움 아님).
 *   `_memorySpicy`(settingsStore.js) = 불리언(`setSpicyOptOut(false)` 가 `false` 를 쓴다) → `false` 가 곧 비움(면제).
 *   `_memoryAge` 는 면제가 아니다(0338 T3-e): `null`·`true` 만 쓰고 `false` 를 쓰는 곳 0 → ZERO_VALID_SCALARS(null 만 비움). DD3d 가 근거를 코드에서 읽는다.
 *   컨테이너 폴백(Map/Set/배열/객체)은 일반 규칙(EMPTYING_RHS). ⚠️표에 없는 새 스칼라는 일반 규칙을 따른다 —
 *   아래 DD3c 가 표의 이름이 인벤토리에 실제 있는지(낡은 항목)와 스칼라 `= null` 초기화 폴백이 표에 있는지를 본다. */
// `_memoryAge` 도 여기다(0338 T3-e): `false` 를 쓰는 곳이 0(null·true 뿐)이라 `false` 는 유효값이 아니다 → null/undefined 만 비움.
export const ZERO_VALID_SCALARS = new Set(['_memoryId', '_memorySelfBirth', '_memorySelfHour', '_memorySelfName', '_memoryAge']);
export const BOOLEAN_FIELDS = new Set(['_memorySpicy']);
const NULLISH_ONLY = /^(?:null|undefined)$/;
export function isEmptying(varName, rhs) {
  const r = String(rhs).trim();
  if (ZERO_VALID_SCALARS.has(varName)) return NULLISH_ONLY.test(r);   // 0·false·''·[]·{}·new Map() 전부 비움 아님
  if (BOOLEAN_FIELDS.has(varName)) return NULLISH_ONLY.test(r) || r === 'false';
  return EMPTYING_RHS.test(r);
}

/** clearAllLocal 이 **이른 반환 앞에서** 부르는 함수들이 비우는 `file:_이름` 집합. */
function clearedByDelete() {
  const body = stripComments(clearBody(), 'clearAllLocal');
  const early = body.indexOf('if (!store) return');
  assert.ok(early > 0, '이른 반환(`if (!store) return`)을 못 찾았다 — 좌표가 깨졌다');
  const head = body.slice(0, early);
  const imports = importMap();
  const calls = [...head.matchAll(/^\s*(\w+)\s*\(\s*\)\s*;/gm)].map((m) => m[1]);
  const cleared = new Set();
  const hooks = [];
  for (const fn of calls) {
    const target = imports[fn] || { file: 'web/app.js', name: fn };
    const src = stripComments(readFileSync(pjoin(ROOT, target.file), 'utf8'), target.file);
    const fb = functionBody(src, target.name, target.file);
    assert.ok(fb, `${fn} 의 정의를 ${target.file} 에서 못 찾았다(빈 본문은 무엇이든 통과시킨다)`);
    hooks.push(fn);
    for (const m of fb.matchAll(/\b(_\w+)\s*(?:=(?!=)([^;\n]*)|\.clear\s*\()/g)) {
      if (m[2] !== undefined && !isEmptying(m[1], m[2])) continue;   // 자기 대입·다른 변수 대입은 비움이 아니다
      cleared.add(`${target.file}:${m[1]}`);
    }
  }
  return { cleared, hooks };
}

test('DD3 ★인메모리 폴백도 정리한다 — 도출한 전수 ⊆ 삭제 훅이 비우는 것(차단 환경에서 잔존 0)', (t) => {
  const inv = memoryFallbackInventory();
  const { cleared, hooks } = clearedByDelete();
  t.diagnostic(`INVENTORY ${inv.length} ${JSON.stringify(inv)}`);
  t.diagnostic(`HOOKS ${hooks.length} ${JSON.stringify(hooks)}`);
  t.diagnostic(`EXEMPT ${Object.keys(EXEMPT).length} · NON_CONVENTION ${NON_CONVENTION.length}`);
  assert.equal(inv.length, INVENTORY_TOTAL,
    `★\`_memory*\` 폴백이 ${inv.length}개다(잠금 ${INVENTORY_TOTAL}) — 새 폴백이면 삭제 훅을 달고 이 수를 고쳐라 ${JSON.stringify(inv)}`);
  for (const id of Object.keys(EXEMPT)) assert.ok(inv.includes(id), `면제 ${id} 가 더는 없다 — 낡은 면제를 지워라`);
  const missing = inv.filter((id) => !EXEMPT[id] && !cleared.has(id));
  assert.deepEqual(missing, [], `★삭제가 안 비우는 인메모리 폴백 — 저장소가 막힌 환경에서 값이 남는다: ${JSON.stringify(missing)}`);
  for (const nc of NON_CONVENTION) {
    assert.ok(nc.why, `${nc.id} 사유 없음`);
    if (nc.hook) assert.ok(cleared.has(nc.id), `★${nc.id} 를 삭제가 안 비운다(${nc.why})`);
  }
  /* 이름 잠금(전 회차 7 + 이 회차 6) — 도출이 무너져도 최소한 이 부름들은 남아야 한다. */
  for (const fn of ['clearSelfMemory', 'clearReports', 'clearRitual', 'clearPartnerHours', 'clearCallNames', 'clearActions', 'clearPlans',
    'clearPeople', 'clearHistory', 'clearPins', 'clearSettings', 'resetAnonId', 'clearActiveParty', 'invalidateEngineCache']) {
    assert.ok(hooks.includes(fn), `★${fn} 를 이른 반환 앞에서 안 부른다`);
  }
});

test('DD4 ★세션에 방 핸들을 넣은 자리들이 **같은 접두**를 쓴다(그래야 한 번에 지워진다)', () => {
  const client = readFileSync(pjoin(ROOT, 'web/roomClient.js'), 'utf8');
  for (const [file, src, key] of [
    ['web/app.js', APP, 'ACTIVE_PARTY_KEY'],
    ['web/roomClient.js', client, 'ACTIVE_ROOM_KEY'],
  ]) {
    const m = src.match(new RegExp(`${key}\\s*=\\s*'([^']+)'`));
    assert.ok(m, `${file}: ${key} 를 못 찾았다`);
    assert.match(m[1], /^lumi:/, `★${file}: ${m[1]} 가 \`lumi:\` 접두가 아니다 — 삭제가 못 잡는다`);
  }
  // 재입장 dedup 키도 같은 접두여야 한다.
  assert.match(client, /`lumi:room:\$\{roomId\}:member`/, '★재입장 키 접두가 바뀌었다');
});

test('DD5 ★내보내기는 **있다**(약속만 있고 없는 것이 아니다)', () => {
  assert.ok(APP.includes('exportLocalData'), '내보내기 호출부가 없다');
  const ko = JSON.parse(readFileSync(pjoin(ROOT, 'i18n/ko.json'), 'utf8'));
  assert.ok(String(ko.settings && ko.settings.exportData || '').trim(), '내보내기 라벨이 없다');
});

test('DD3b ★필드별 비움 — 0 이 유효한 스칼라(생시 · 생일 · 이름 · id)는 null/undefined 만 비움이다(0336 A2)', () => {
  // ★합성 이름 `_held_day`(실제 인벤토리에 없다)는 표 규칙 자체를 재는 용도라 **이 시험 안에서만** 표에 넣었다 빼낸다 —
  //   내보내는 ZERO_VALID_SCALARS 는 실제 선언만 든다(DD3c 가 「표의 이름 = 실제 선언」을 예외 없이 본다).
  ZERO_VALID_SCALARS.add('_held_day');
  try {
    for (const name of ZERO_VALID_SCALARS)
      for (const rhs of ['0', 'false', "''", '[]', '{}', 'new Map()', 'new Set()', '_x'])
        assert.equal(isEmptying(name, rhs), false, `${name} = ${rhs} 가 비움으로 통과한다`);
    for (const name of ZERO_VALID_SCALARS)
      for (const rhs of ['null', 'undefined']) assert.equal(isEmptying(name, rhs), true, `${name} = ${rhs} 는 비움`);
  } finally { ZERO_VALID_SCALARS.delete('_held_day'); }
  assert.equal(ZERO_VALID_SCALARS.has('_held_day'), false, '합성 이름이 표에 남았다');
  // 불리언은 면제 — `false` 를 실제로 쓰는 필드(`_memorySpicy`)만. `_memoryAge = false` 는 비움이 아니다(DD3d · M5).
  for (const name of BOOLEAN_FIELDS) {
    assert.equal(isEmptying(name, 'false'), true, `${name} = false 는 올바른 비움이다(불리언)`);
    assert.equal(isEmptying(name, 'null'), true);
    assert.equal(isEmptying(name, `${name}`), false, '자기 대입은 비움이 아니다');
  }
  assert.equal(isEmptying('_resultOpen', 'false'), true, '대조군: 표 밖 일반 필드는 일반 규칙');
  assert.equal(isEmptying('_memory', 'new Map()'), true);
  assert.equal(isEmptying('_memory', '_memory'), false);
});

/* ★0338 T3-e — 면제(BOOLEAN_FIELDS = `false` 를 비움으로 인정)는 **그 필드가 `false` 를 실제로 쓸 때만** 근거가 있다.
 *   settingsStore.js 를 읽어 대입 우변을 센다: `_memoryAge` 는 `null`(초기·clearSettings) 과 `true`(confirmAge) 뿐, `false` 를 쓰는 곳 0 →
 *   `false` 는 이 필드의 유효값이 아니다 → 면제를 걷는다(`_memoryAge = false` 로 바꾼 훅은 빨개야 한다 · M5).
 *   `_memorySpicy` 는 `setSpicyOptOut(false)` 가 `!!optedOut` 로 false 를 쓴다 → 유효값 → 면제 유지. */
test('DD3d ★면제 필드 목록을 찍고, 면제가 `false` 를 실제로 쓰는 필드에만 있다(0338 T3-e)', (t) => {
  const src = stripComments(readFileSync(pjoin(WEB, 'settingsStore.js'), 'utf8'), 'web/settingsStore.js');
  const names = [...BOOLEAN_FIELDS];
  t.diagnostic(`EXEMPT_BOOLEAN ${names.length} ${JSON.stringify(names)}`);
  for (const name of names) {
    const rhs = [...src.matchAll(new RegExp(`\\b${name}\\s*=(?!=)\\s*([^;\\n]*)`, 'g'))].map((m) => m[1].trim());
    const writesFalse = rhs.some((r) => r === 'false' || r.startsWith('!!'));
    t.diagnostic(`  ${name} 대입 우변 ${JSON.stringify(rhs)} · false 를 쓴다=${writesFalse}`);
    assert.ok(writesFalse, `★${name} 은 \`false\` 를 쓰는 곳이 0 이다(우변 ${JSON.stringify(rhs)}) — 면제 근거 없음. BOOLEAN_FIELDS 에서 걷어라`);
  }
  assert.equal(isEmptying('_memoryAge', 'false'), false, '`_memoryAge = false` 는 비움이 아니다(null 만)');
});

test('DD3c ★표↔인벤토리 — 표의 이름은 실제 선언이어야 하고, 이름 정규식(hour|birth|name|gender|age|day|index|id$)에 걸린 폴백은 표에 분류돼 있어야 한다(걸리지 않는 이름의 스칼라는 안 본다)', () => {
  const inv = memoryFallbackInventory().map((id) => id.split(':')[1]);
  for (const n of [...ZERO_VALID_SCALARS, ...BOOLEAN_FIELDS])
    assert.ok(inv.includes(n), `표의 ${n} 이 인벤토리에 없다 — 낡은 항목`);
  // 이름에 hour|birth|name|gender|age|day|index|id 가 든 폴백은 사람이 표에 분류했는지 확인한다(분류 누락 = 구 오탐/미탐의 원인).
  // ⚠️관측 범위 = **이름 정규식에 걸리는 폴백만**. 이름이 정규식 밖인 `= null` 스칼라(예: `_memoryToken`)는 이 시험이 못 본다.
  for (const n of inv.filter((x) => /hour|birth|name|gender|age|day|index|id$/i.test(x)))
    assert.ok(ZERO_VALID_SCALARS.has(n) || BOOLEAN_FIELDS.has(n), `${n} 을 ZERO_VALID_SCALARS/BOOLEAN_FIELDS 에 분류하라`);
});

/* DD3e ★(0368 PR′ L3 · 0366 qa-K L3) — 훅 이름(DD3)이 아니라 **지운 결과**: clearActions 뒤 localStorage `lumi:action:couple:` 키가 실제 0.
 *   DD3 은 훅을 「부르는지」까지만 본다. 인메모리 쪽 잔존은 `web/deleteMemoryFallback.test.js` M1(:242 폴백에 궁합 키 앉음) · M2(:270 삭제 뒤 폴백 0)가 본다.
 *   ⚠️관측 범위 = 가짜 저장소(진짜 브라우저 localStorage 아님) · actionStore 키 가족. 다른 모듈의 키는 안 본다(대조로 남긴 `lumi:other` 만).
 *   대조: 삭제 전 궁합 키 ≥ 1 이 서 있어야 한다(없으면 0 이 공허) · 오늘 면 키도 같이 지워진다. */
test('DD3e ★clearActions 뒤 localStorage 의 `lumi:action:couple:` 키가 실제 0 (궁합 가족을 건너뛰지 않는다)', async () => {
  const A = await import('./actionStore.js');
  const map = new Map();
  const fake = {
    get length() { return map.size; },
    key(i) { return [...map.keys()][i] ?? null; },
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
  };
  const had = Object.prototype.hasOwnProperty.call(globalThis, 'localStorage');
  const prev = globalThis.localStorage;
  globalThis.localStorage = fake;
  A._resetMemory();
  try {
    A.setPicksOnce('couple', '2026-10-28', { now: 1 }, 'p:1990-05-17|p:1994-03-02');
    A.setPicksOnce('couple', '2026-10-28', { now: 2 }, 'p:1985-12-24|p:1990-05-17');
    A.setPicksOnce('today', '2026-10-28', { now: 3 });
    map.set('lumi:other', 'keep');
    const coupleKeys = () => [...map.keys()].filter((k) => k.startsWith('lumi:action:couple:'));
    assert.ok(coupleKeys().length >= 2, `삭제 전 궁합 키 ${coupleKeys().length} — 이 자가 공허하다(관측 창 비었음)`);
    assert.ok(map.has('lumi:action:today:2026-10-28'), '삭제 전 오늘 면 키가 없다(대조 비었음)');
    A.clearActions();
    assert.deepEqual(coupleKeys(), [], `★clearActions 뒤 궁합 키가 localStorage 에 남았다(상대 생일 잔존): ${JSON.stringify(coupleKeys())}`);
    assert.equal([...map.keys()].filter((k) => k.startsWith('lumi:action:')).length, 0, '★clearActions 뒤 lumi:action: 키가 남았다');
    assert.equal(map.get('lumi:other'), 'keep', '대조 — 다른 키는 이 훅이 건드리지 않는다');
  } finally {
    if (had) globalThis.localStorage = prev; else delete globalThis.localStorage;
    A._resetMemory();
  }
});
