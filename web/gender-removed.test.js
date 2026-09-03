/**
 * ★★**성별을 다시 묻기 시작하면 여기서 빨개진다** (지시 `0164` §3 처분 집행 잠금).
 *
 * ★**왜 규율이 아니라 테스트인가** — `0164 §1`: 「규율은 사람이 지키고 불변식은 기계가 지킨다.
 *   지킬 수 있는 것은 불변식으로 내려라.」 성별 삭제는 **여섯 파일에 흩어진 삭제**라
 *   한 곳만 되살아나도 「받아 놓고 안 쓰는 값」이 다시 생긴다.
 *
 * ★**잠그는 것**: 묻는 자리 0 · 저장/조회 함수 0 · 라벨 0 · 갈리는 풀 0 · **지우는 자리 1**.
 * ⚠️ **못 보는 것**: `--friend-gender-*` **색 토큰 이름**(성별과 무관한 팔레트 이름이라 대상이 아니다) ·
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

test('G1 ★묻는 자리가 0 이다 — 성별 컨트롤 마크업이 없다', () => {
  const found = [];
  for (const p of PROD) {
    const src = read(p);
    if (/data-act="gender"/.test(src)) found.push(`${p} (칩/세그먼트 마크업)`);
    if (/settings\.rowGender|onboarding\.genderRow|gender\.(male|female|other|skip|unset|prompt|targetPrompt)/.test(src))
      found.push(`${p} (성별 라벨 키 사용)`);
  }
  assert.deepEqual(found, [], '성별을 다시 묻고 있다');
});

test('G2 ★저장·조회 함수가 없다 — 읽을 길이 막혀 있다', () => {
  const id = read('web/identity.js');
  assert.doesNotMatch(id, /export function (get|set)SelfGender/, '성별 접근자가 되살아났다');
  assert.match(id, /export function purgeSelfGender/, '지우는 함수가 사라졌다 — 남은 값이 기기에 계속 있는다');
  assert.match(id, /^purgeSelfGender\(\);/m, '적재 시 1회 삭제 호출이 없다');
  for (const p of PROD) {
    if (p === 'web/identity.js') continue;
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
    assert.equal(data.settings && data.settings.rowGender, undefined, `${loc}: settings.rowGender 가 남아 있다`);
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
