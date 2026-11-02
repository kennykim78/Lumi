/**
 * ★★**성별을 다시 묻기 시작하면 여기서 빨개진다** (지시 `0164` §3 처분 집행 잠금).
 *
 * ★**왜 규율이 아니라 테스트인가** — `0164 §1`: 「규율은 사람이 지키고 불변식은 기계가 지킨다.
 *   지킬 수 있는 것은 불변식으로 내려라.」 성별 삭제는 **여섯 파일에 흩어진 삭제**라
 *   한 곳만 되살아나도 「받아 놓고 안 쓰는 값」이 다시 생긴다.
 *
 * ★**잠그는 것**: 묻는 자리 0 · 저장/조회 함수 0 · 라벨 0 · 갈리는 풀 0 · **지우는 자리 1**.
 *
 * ★★**좁혔다(판정 `0394` §2-2 · §3-3 EN ⓓ · 판 RC30-T 21d)** — 「나」 성별을 **설정 한 자리에서만** 다시 묻는다.
 *   0164 가 지운 이유 「받아 놓고 안 쓰는 값」 이 풀렸다(쓰는 곳 = 리포트 면 대운 방향 · K-011 문안의 「쓰는 곳」).
 *   ⇒ G1 · G2 · G4 는 「0」 이 아니라 **「설정 한 자리 · 새 키 하나 · 옛 키는 계속 지운다」** 로 바뀌었다.
 *   ⛔온보딩 · 상대(7e) · 친구 결과 · 방 · 공유는 여전히 0(K-011 ① 그대로) — 여기서 그대로 잠근다.
 *   새 칸의 나머지 잠금(읽는 자리 전수 · 「몰라요」 = 안 넣음 · 칩 색)은 `web/v2Entries.test.js` EN9~EN14.
 * ⚠️ **못 보는 것**: ★**G1 은 `web/app.js` 를 파일 통째로 허용한다**(SETTINGS_ONLY) — 이름은 「설정 한 곳」인데 관측은 app.js 전체라
 *   app.js 안 사람 상세에 성별 칩을 넣어도 G1 은 초록이다(qa-EN QX8). 그 좁힘은 **G7**(함수 단위: settingsRowValue · settingsBuildEditor 만)이 따로 잠근다 ·
 *   G7 은 주석만 벗기고 따옴표 안 문자열·문자열 조립 키(`['lumi:self','GenderV2'].join('')`)는 못 본다 ·
 *   `--friend-gender-*` **색 토큰 이름**(성별과 무관한 팔레트 이름이라 대상이 아니다) ·
 *   `*.static.js` 미러(컴프 진실 사본 · 런타임 import 0) · 이미 배포된 기기에 남은 값의 실제 삭제 시점.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
/** 제품 소스만 — 미러(`*.static.js`)와 테스트는 뺀다(범위를 적는다). */
const screenFiles = readdirSync(join(ROOT, 'web', 'screens'))
  .filter((f) => f.endsWith('.js') && !f.endsWith('.static.js') && !f.endsWith('.test.js'))
  .map((f) => `web/screens/${f}`);
const PROD = ['web/app.js', 'web/identity.js', ...screenFiles];

test('G1 ★묻는 자리는 **설정 한 곳**이다 — 그 밖(온보딩 · 상대 · 친구 · 방) 성별 컨트롤 마크업 0 (0394 로 좁힘)', () => {
  /* ★설정 성별 칸(21d)만 허용 — 그 마크업은 settings.js(칩) · app.js(슬롯 편집기 · 행 값)에 있다. */
  const SETTINGS_ONLY = new Set(['web/screens/settings.js', 'web/app.js']);
  const found = [];
  const settingsSites = [];
  for (const p of PROD) {
    const src = read(p);
    if (/data-act="gender"/.test(src)) found.push(`${p} (옛 칩/세그먼트 마크업)`);
    if (/onboarding\.genderRow|gender\.(male|female|other|skip|unset|prompt|targetPrompt)/.test(src))
      found.push(`${p} (옛 성별 라벨 키 사용)`);
    if (/settings\.(rowGender|genderFemale|genderMale)/.test(src)) {
      if (SETTINGS_ONLY.has(p)) settingsSites.push(p);
      else found.push(`${p} (설정 밖에서 성별 라벨 사용)`);
    }
  }
  assert.deepEqual(found, [], '성별을 설정 밖에서 묻고 있다');
  assert.deepEqual(settingsSites.sort(), [...SETTINGS_ONLY].sort(), '★설정 성별 칸이 사라졌거나 자리가 옮겨졌다(0394 21d)');
  /* ⛔온보딩엔 넣지 않는다(판 21d 각주 · 0394). */
  const app = read('web/app.js');
  const at = app.indexOf('function renderOnboardingProfile(');
  assert.ok(at > 0, '★온보딩 함수를 못 찾았다(자가 빈다)');
  const body = app.slice(at, app.indexOf('\n}\n', at));
  assert.ok(body.length > 500, `★온보딩 본문이 ${body.length} 자 — 자르기가 틀렸다`);
  assert.doesNotMatch(body, /SelfGender|rowGender|genderFemale|genderMale/, '★온보딩이 성별을 묻는다');
});

test('G2 ★접근자는 **새 키 하나**에만 닿고 · 옛 키는 계속 지운다 · 쓰는 곳은 app.js 하나 (0394 로 좁힘)', () => {
  const id = read('web/identity.js');
  assert.match(id, /export function purgeSelfGender/, '지우는 함수가 사라졌다 — 남은 값이 기기에 계속 있는다');
  assert.match(id, /^purgeSelfGender\(\);/m, '적재 시 1회 삭제 호출이 없다');
  /* 새 접근자는 옛 키(lumi:selfGender)가 아니라 새 키에 닿는다 — 0164 때 지운다고 한 값을 되살리지 않는다. */
  assert.match(id, /const SELF_GENDER_V2_KEY = 'lumi:selfGenderV2';/, '★새 성별 키가 아니다');
  for (const fn of ['export function getSelfGender', 'export function setSelfGender']) {
    const at = id.indexOf(fn);
    assert.ok(at > 0, `★${fn} 가 없다`);
    const body = id.slice(at, id.indexOf('\n}\n', at));
    assert.match(body, /SELF_GENDER_V2_KEY/, `★${fn} 가 새 키에 안 닿는다`);
    assert.doesNotMatch(body, /SELF_GENDER_KEY\b/, `★${fn} 가 옛 키에 닿는다`);
  }
  for (const p of PROD) {
    if (p === 'web/identity.js' || p === 'web/app.js') continue;   // app.js 는 설정 두 함수(v2Entries EN13 이 자리를 센다)
    assert.doesNotMatch(read(p), /(get|set)SelfGender\s*\(/, `${p} 에서 성별을 읽거나 쓴다`);
  }
});

test('G3 ★지우는 함수가 **실제로** 지운다(선언이 아니라 동작)', async () => {
  const map = new Map([['lumi:selfGender', 'female'], ['lumi:selfBirth', '1993-05-21']]);
  globalThis.localStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
  const { purgeSelfGender } = await import('./identity.js');
  purgeSelfGender();
  assert.equal(map.has('lumi:selfGender'), false, '성별 값이 그대로 남아 있다');
  assert.equal(map.get('lumi:selfBirth'), '1993-05-21', '★엉뚱한 키까지 지웠다 — 지울 것만 지워야 한다');
});

test('G4 ★라벨이 0 이다 — 두 로케일 모두', () => {
  for (const loc of ['ko', 'vi']) {
    const data = JSON.parse(read(`i18n/${loc}.json`));
    assert.equal(data.gender, undefined, `${loc}: gender.* 네임스페이스가 남아 있다`);
    assert.equal(data.signal && data.signal.bondGender, undefined, `${loc}: signal.bondGender 가 남아 있다`);
    /* ★settings.rowGender 는 0394(판 21d)가 되살렸다 — 설정 「성별 (선택)」 행. 짝으로 있어야 한다. */
    assert.equal(typeof (data.settings && data.settings.rowGender), 'string', `${loc}: settings.rowGender(0394 21d) 가 없다`);
    assert.equal(data.onboarding && data.onboarding.genderRow, undefined, `${loc}: onboarding.genderRow 가 남아 있다`);
    assert.equal(data.couple && data.couple.dateGenderNote, undefined, `${loc}: couple.dateGenderNote 가 남아 있다`);
    assert.equal(data.identity && data.identity.gender, undefined, `${loc}: identity.gender 가 남아 있다`);
    assert.equal(data.scenario && data.scenario.sec && data.scenario.sec.friendGender, undefined,
      `${loc}: scenario.sec.friendGender 가 남아 있다`);
  }
});

test('G5 ★★갈리던 풀은 지웠고 **남기기로 한 풀은 살아 있다**', () => {
  for (const loc of ['ko', 'vi']) {
    const friend = JSON.parse(read(`content/${loc}/scenario.json`)).friend;
    assert.equal(friend.sameGender, undefined, `${loc}: sameGender 가 남아 있다 — 안 나오는 문구다`);
    assert.equal(friend.diffGender, undefined, `${loc}: diffGender 가 남아 있다`);
    assert.ok(Array.isArray(friend.neutral) && friend.neutral.length >= 10,
      `${loc}: friend.neutral 이 죽었다 — 우정 한 줄이 사라진다(감독 §3-2 는 이 풀을 살리라고 했다)`);
  }
});

test('G6 ★시드 문자열은 안 바뀐다 — 결정론 무접촉', () => {
  const src = read('web/app.js');
  assert.match(src, /hashSeed\('friend:gender:' \+ sortedKey \+ ':' \+ ctx \+ ':neutral'\)/,
    '★우정 한 줄의 시드가 바뀌었다 — 예전 미질문 상태와 같은 문자열이어야 결과가 안 흔들린다');
});

test('G7 ★(QX8) app.js 안에서도 성별 마크업·접근자는 **설정 두 함수(settingsRowValue · settingsBuildEditor)** 안에만 — 사람 상세 칩 0', () => {
  const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const raw = read('web/app.js');
  const app = strip(raw);
  const lines = app.split('\n');
  const ALLOWED_FN = new Set(['settingsRowValue', 'settingsBuildEditor']);
  const NEEDLE = /genderEditorHtml|data-gender|data-act="gender|settings\.(rowGender|genderFemale|genderMale)|\b(get|set)SelfGender\s*\(|selfGenderV2|SELF_GENDER/;
  const stray = [];
  let hits = 0;
  lines.forEach((ln, i) => {
    if (/^\s*import\b/.test(ln) || !NEEDLE.test(ln)) return;
    hits += 1;
    let fn = '(최상위)';
    for (let j = i; j >= 0; j -= 1) {
      const m = lines[j].match(/^(?:export\s+)?(?:async\s+)?function\s+(\w+)/);
      if (m) { fn = m[1]; break; }
    }
    /* 리포트 라우트는 읽기 한 줄(getSelfGender)만 허용 — 마크업은 아니다(EN13/EN18 이 따로 잠근다). */
    const ok = ALLOWED_FN.has(fn) || (fn === 'renderV2ReportRoute' && /getSelfGender\s*\(/.test(ln) && !/genderEditorHtml|data-gender/.test(ln));
    if (!ok) stray.push(`${fn}:${i + 1} ${ln.trim().slice(0, 70)}`);
  });
  assert.ok(hits >= 6, `★성별 자리를 ${hits} 곳만 봤다 — 자가 얇다`);
  assert.deepEqual(stray, [], '★설정 밖(사람 상세 등)에서 성별 칩/접근자가 선다 — K-011 ① 위반 꼴');
  /* 설정 밖 전 파일에서 새 키를 직접 읽는 길(localStorage)도 0 — 접근자 우회. */
  for (const p of PROD) {
    if (p === 'web/identity.js') continue;
    assert.doesNotMatch(strip(read(p)), /selfGenderV2|SELF_GENDER_V2_KEY/, `${p} 가 새 성별 키를 직접 읽는다(접근자 우회)`);
  }
  const setters = (app.match(/\bsetSelfGender\s*\(/g) || []).length;
  assert.equal(setters, 1, `★setSelfGender 호출 ${setters} 곳 — 설정 편집기 한 곳이어야 한다`);
});
