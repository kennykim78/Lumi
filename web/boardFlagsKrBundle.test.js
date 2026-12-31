/* ★G-open 가지(판정 0436 §3-1 ⓒ) — kr 보드 네 키는 「함께 true 이거나 함께 없다」.
 * boardSeal 은 큐 없이 뜻이 없고, Replay 타일은 Event 저장과 같은 스냅숏을 쓴다 → 갈라 켜기 0.
 * vn 도 네 키 모두 true(2027-01-01). 코드 기본값(flags.js DEFAULT_FLAGS) 네 값은 false 그대로.
 * 못 보는 축: 켜진 화면이 실제로 서는가(그건 실렌더 하네스 몫) — 이 시험은 설정 묶음만 잠근다. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(fileURLToPath(new URL(p, root)), 'utf8');
const KEYS = ['boardQueue', 'boardEvent', 'boardReplay', 'boardSeal'];

test('KB1 kr 네 키는 함께 true 이거나 함께 없다(하나만 빠지면 빨강)', () => {
  const f = JSON.parse(read('locale/kr/config.json')).features || {};
  const present = KEYS.filter((k) => Object.hasOwn(f, k));
  assert.ok(present.length === 0 || present.length === KEYS.length, `일부만 있다: ${present.join(',')}`);
  if (present.length) for (const k of KEYS) assert.equal(f[k], true, `kr ${k} 가 true 가 아니다`);
});

test('KB2 vn 네 키는 모두 true (Kenny 2027-01-01) · 코드 기본값 네 개는 false', () => {
  const f = JSON.parse(read('locale/vn/config.json')).features || {};
  for (const k of KEYS) assert.equal(f[k], true, `vn ${k} 가 true 가 아니다`);
  const src = read('web/flags.js');
  for (const k of KEYS) {
    assert.match(src, new RegExp(`${k}:\\s*false,`), `${k} 기본값이 false 가 아니다`);
    assert.equal(new RegExp(`${k}:\\s*true`).test(src), false, `${k} 기본값이 true 로 바뀌었다`);
  }
});

test('KB3 뮤테이션 — 한 키를 빼거나 false 로 두면 KB1 규칙이 잡는다(잠금이 살아 있다는 증명)', () => {
  const rule = (f) => {
    const present = KEYS.filter((k) => Object.hasOwn(f, k));
    return (present.length === 0 || present.length === KEYS.length) && present.every((k) => f[k] === true);
  };
  const full = Object.fromEntries(KEYS.map((k) => [k, true]));
  assert.equal(rule(full), true);
  assert.equal(rule({}), true);
  for (const k of KEYS) {
    const dropped = { ...full }; delete dropped[k];
    assert.equal(rule(dropped), false, `${k} 를 빼도 안 잡힌다`);
    assert.equal(rule({ ...full, [k]: false }), false, `${k}=false 가 안 잡힌다`);
  }
});
