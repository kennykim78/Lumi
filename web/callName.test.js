/**
 * `web/callName.js` 잠금 — ★★**부르는 이름은 계산에 안 들어간다**(03장 한 줄 · 판정 `0293` §2-4).
 *
 * ★★**이 자가 드는 주장 둘**:
 *   ⓐ **이름을 바꿔도 트레이스가 한 바이트도 안 움직인다**(sha256 불변) — 대조군으로 **생일을 바꾸면 움직인다**.
 *   ⓑ 이름이 **기기 안에만** 있다 — 이 모듈은 `engine/` 도 네트워크도 **수입하지 않는다**(소스로 문다).
 *
 * ⚠️★**못 보는 것**: 진짜 브라우저의 `localStorage` · 화면이 이름을 **어디에 그리는지**(그건 화면 잠금) ·
 *   다른 모듈이 이름을 **나중에** 엔진에 넣는 것(그건 ⓑ 의 소스 잣대 밖 — 화면 둘만 훑는다).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { judgeToday, judgePair } from '../engine/judge.js';
import {
  saveCallName, callNameOf, callNameKey, trimName, NAME_MAX, KEY_PREFIX, _resetMemory,
} from './callName.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const ME = { birth: '1990-05-17', hour: 10 };
const YOU = { birth: '1985-12-24' };
const WHEN = '2026-01-02';
const sha = (v) => createHash('sha256').update(JSON.stringify(v)).digest('hex');

function fakeStorage() {
  const map = new Map();
  return {
    map,
    get length() { return map.size; },
    key(i) { return [...map.keys()][i] ?? null; },
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
  };
}
function withStorage(store, fn) {
  const had = Object.prototype.hasOwnProperty.call(globalThis, 'localStorage');
  const prev = globalThis.localStorage;
  globalThis.localStorage = store;
  _resetMemory();
  try { return fn(); } finally {
    if (had) globalThis.localStorage = prev; else delete globalThis.localStorage;
    _resetMemory();
  }
}

test('N1 ★키 꼴 · 12자 · 빈 것은 안 남는다', () => {
  assert.equal(callNameKey('1985-12-24'), 'lumi:v2name:1985-12-24');
  assert.equal(KEY_PREFIX, 'lumi:v2name');
  assert.ok(callNameKey('1985-12-24').startsWith('lumi:'), '★삭제가 훑는 접두를 벗어났다');
  assert.throws(() => callNameKey('19851224'), /YYYY-MM-DD/);
  /* ★12자까지 — **코드 포인트**로 센다(이모지 하나가 두 칸이면 「12자」가 거짓이 된다). */
  assert.equal(NAME_MAX, 12);
  assert.equal(trimName('열세글자짜리이름입니다요'.padEnd(13, '가')).length, 12);
  assert.equal([...trimName('🙂'.repeat(13))].length, 12);
  assert.equal(trimName('  민준  '), '민준');
  assert.equal(trimName('   '), null, '★공백만 있는 것을 이름으로 남겼다');
  assert.equal(trimName(null), null);
});

test('N2 ★저장·읽기 — 빈 것을 주면 **지운다**(⛔빈 글자를 이름으로 안 남긴다)', () => {
  const store = fakeStorage();
  withStorage(store, () => {
    assert.equal(saveCallName(YOU.birth, '민준'), '민준');
    assert.equal(callNameOf(YOU.birth), '민준');
    assert.equal(store.map.size, 1);
    assert.equal(saveCallName(YOU.birth, '  '), null);
    assert.equal(callNameOf(YOU.birth), null);
    assert.equal(store.map.size, 0, '★빈 이름이 자리를 차지하고 있다');
  });
});

test('N3 ★★★이름을 바꿔도 **트레이스가 안 움직인다** — 생일을 바꾸면 움직인다(대조군)', () => {
  const store = fakeStorage();
  withStorage(store, () => {
    saveCallName(YOU.birth, '민준');
    const soloA = sha(judgeToday({ ...YOU, when: WHEN }, {}));
    const pairA = sha(judgePair(ME, YOU, WHEN, null));

    /* ⓐ 이름만 바꾼다 — **계산 인자에 이름이 없으므로** 값이 그대로여야 한다. */
    saveCallName(YOU.birth, '다른이름');
    assert.equal(sha(judgeToday({ ...YOU, when: WHEN }, {})), soloA, '★이름이 트레이스에 스몄다(제3조)');
    assert.equal(sha(judgePair(ME, YOU, WHEN, null)), pairA, '★이름이 궁합 트레이스에 스몄다');

    /* ⓑ ★**대조군** — 생일을 바꾸면 **움직인다**(안 움직이면 이 자가 아무것도 안 보는 것이다). */
    const other = { birth: '1993-11-02' };
    assert.notEqual(sha(judgeToday({ ...other, when: WHEN }, {})), soloA, '★대조가 죽었다');
    assert.notEqual(sha(judgePair(ME, other, WHEN, null)), pairA, '★대조가 죽었다');
  });
});

test('N4 ★★이름은 **기기 안에만** — 이 모듈이 엔진도 네트워크도 수입하지 않는다', () => {
  const src = readFileSync(join(ROOT, 'web/callName.js'), 'utf8');
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  for (const forbidden of ['engine/', 'fetch(', 'XMLHttpRequest', 'navigator.sendBeacon']) {
    assert.equal(code.includes(forbidden), false, `★이름 모듈이 ${forbidden} 를 들고 있다 — 나갈 길이 생긴다`);
  }
  /* ★화면 둘도 **이름을 계산 인자로 안 넘긴다** — 넘기는 자리는 생일이고, 이름은 라벨로만 간다. */
  for (const screen of ['web/screens/v2-couple-steps.js', 'web/screens/v2-curious-steps.js', 'web/screens/v2-board-lenses.js']) {
    const s = readFileSync(join(ROOT, screen), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
    assert.equal(/judge\w*\([^)]*\bname\b/.test(s), false, `★${screen} 가 이름을 계산에 넘긴다`);
    assert.equal(/judge\w*\([^)]*rawName/.test(s), false, `★${screen} 가 날이름을 계산에 넘긴다`);
  }
});
