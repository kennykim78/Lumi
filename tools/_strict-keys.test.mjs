/**
 * `_strict-keys` 테스트 — ★**원래 결함을 첫 케이스로**(`0054` 조건 1ⓒ 선례).
 * 실물: `qa-gate` 의 `c["구현됨"]` 이 선언 쪽 개명 뒤 **조용히 `undefined`** 를 찍었다.
 * ★여기서 잠그는 것은 하나 — **그 자리가 이제 터지는가.**
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assertKeySet, strictKeys, isStrict, STRICT_MARK } from './_strict-keys.mjs';

const KEYS = ['구현됨(미러)', '구현됨(선언)', '미이식'];
const make = () => ({ '구현됨(미러)': 32, '구현됨(선언)': 0, 미이식: 22 });

test('K1 ★원래 결함 — 없는 키를 읽으면 **터진다**(조용히 undefined 가 되지 않는다)', () => {
  const c = strictKeys(make(), KEYS, 'test:counts()');
  assert.equal(c['구현됨(미러)'], 32);
  // `0040` 이 `구현됨` 을 둘로 가른 뒤 읽는 줄을 안 고쳤다 — 그 줄이 이제 이렇게 된다.
  assert.throws(() => c['구현됨'], /없는 키 "구현됨" 를 읽었다/);
  // ★**점 접근도 같이 막는다** — 객체 속성에서는 점도 조용하다.
  assert.throws(() => c.구현됨, /없는 키/);
});

test('K2 계약 위반은 **누락과 초과를 갈라** 말한다 — 처방이 다르다', () => {
  const missing = { '구현됨(미러)': 1 };
  assert.throws(() => assertKeySet(missing, KEYS, 'L'), (e) => e.message.includes('안 만든 키** 2: '));
  const extra = { ...make(), 낯선칸: 1 };
  assert.throws(() => assertKeySet(extra, KEYS, 'L'), (e) => e.message.includes('선언에 없는데 만든 키** 1: '));
  // ★같은 이름이 양쪽에 다르게 있는 경우 — 둘 다 나온다(하나만 말하면 원인이 반만 보인다).
  assert.throws(() => assertKeySet({ 낯선칸: 1 }, KEYS, 'L'), (e) => e.message.includes('안 만든 키** 3: ') && e.message.includes('만든 키** 1: '));
  assert.throws(() => assertKeySet(null, KEYS, 'L'), /객체가 아니다/);
});

test('K3 라벨이 터진 자리를 말한다 — 문자열만 보고 자리를 찾을 수 있어야 한다', () => {
  const c = strictKeys(make(), KEYS, 'comp-coverage-matrix:counts()');
  assert.throws(() => c['없음'], /comp-coverage-matrix:counts\(\)/);
  // 선언 칸 목록도 같이 나온다 — 「그럼 뭐가 있나」를 다시 물으러 가지 않게.
  assert.throws(() => c['없음'], /선언 3칸 \[구현됨\(미러\), 구현됨\(선언\), 미이식\]/);
});

test('K4 껍데기가 정상 사용을 안 깬다 — 전개·순회·`await`·`JSON`', () => {
  const c = strictKeys(make(), KEYS, 'L');
  assert.deepEqual(Object.keys(c), KEYS);
  assert.deepEqual({ ...c }, make());
  assert.equal(Object.values(c).reduce((a, b) => a + b, 0), 54);
  assert.equal(JSON.stringify(c), JSON.stringify(make()));
  // 프로토타입 것은 통과 — 안 그러면 `String(obj)`·`obj.toString()` 이 터진다.
  assert.equal(typeof c.toString, 'function');
  // 심볼도 통과 — 전개·순회가 심볼을 먼저 묻는다.
  assert.doesNotThrow(() => [...Object.entries(c)]);
});

test('K5 표식 — 도구가 껍데기를 알아본다(사람 눈이 아니라 기계가 본다)', () => {
  const c = strictKeys(make(), KEYS, 'L');
  assert.equal(isStrict(c), true);
  assert.equal(c[STRICT_MARK], 'L');
  assert.equal(isStrict(make()), false);
  assert.equal(isStrict(null), false);
});

test('K6 ★생산자 쪽 조용함도 막는다 — 키가 하나 사라지면 만드는 자리에서 터진다', () => {
  // `counts()` 류가 목록에서 객체를 만들면 목록과 실물이 갈릴 수 없다. 갈리면 여기서 잡힌다.
  const built = Object.fromEntries(KEYS.map((k) => [k, 0]));
  assert.doesNotThrow(() => assertKeySet(built, KEYS, 'L'));
  delete built['미이식'];
  assert.throws(() => assertKeySet(built, KEYS, 'L'), (e) => e.message.includes('안 만든 키** 1: 미이식'));
});
