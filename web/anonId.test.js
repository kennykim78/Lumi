/**
 * ★★**「익명으로 생성·기록됩니다」의 자**(2026-08-31 · 지시 `0130` 조건 3ⓐ).
 *
 * `0129` 의 약속↔잣대 표가 이 줄의 잣대를 `web/storageKeys.test.js` 로 적었는데,
 * **그 파일은 「삭제 접두를 쓰나」를 본다** — 익명 생성과는 다른 축이다.
 * ⇒ `0130` 이 그것을 **자 없음**으로 내리고, 여기 진짜 자를 세운다.
 *
 * 방침 문장(§2): 「모든 정보는 이용자가 화면에서 직접 입력하거나, 서비스 이용 과정에서
 * **익명으로 생성·기록됩니다**」 — 재는 것은 **「익명으로 생성」** 쪽이다.
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**(관측 대상을 먼저 적는다 — 상위 조항):
 *   · **본다** — ① 익명 id 가 **입력에서 파생되지 않는다**(생일·이름·성별을 넣어도 안 바뀐다) ·
 *     ② **기기 안에서는 안정**하다(같은 값이 계속 나온다) · ③ **기기마다 다르다**(저장소가 비면 새 값) ·
 *     ④ 모양이 **식별정보를 안 담는다**(16진 문자열 · 생일 조각이 안 섞인다).
 *   · ⛔**안 본다** — **엔트로피의 질**이다. `Math.random()` 파생이라는 사실은
 *     `CLAUDE.md` 불변 #3 각주가 이미 기록하고 있고, **고치면 궁합 시드가 깨진다**(고치지 마라).
 *   · ⛔**안 본다** — 서버가 그 id 를 어떻게 쓰는지(`api/` 잠김).
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { getAnonId, setSelfName, setSelfBirthHour, clearSelfMemory } from './identity.js';

function makeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    _map: map,
  };
}

beforeEach(() => {
  globalThis.localStorage = makeStorage();
  clearSelfMemory();
});

test('AN1 ★익명 id 는 **입력에서 파생되지 않는다**(넣어도 안 바뀐다)', () => {
  const before = getAnonId();
  globalThis.localStorage.setItem('lumi:selfBirth', '1993-05-21');
  setSelfName('김하늘');
  setSelfBirthHour(9);   // ★성별을 없앤 뒤(0164) 이 축을 대신 넣는 입력
  const after = getAnonId();
  assert.equal(after, before,
    '생일·이름을 넣었더니 익명 id 가 바뀌었다 — 그러면 그 id 는 **입력의 함수**이고 익명이 아니다');
});

test('AN2 ★기기 안에서는 안정하다(같은 값이 계속 나온다)', () => {
  const a = getAnonId();
  assert.equal(getAnonId(), a);
  assert.equal(getAnonId(), a, '호출마다 달라지면 서버의 「주인」이 매번 바뀐다');
  assert.ok(globalThis.localStorage.getItem('lumi:anonId'), '저장이 안 됐다 — 리로드하면 주인이 바뀐다');
});

test('AN3 ★저장소가 비면 **새 값**이다(기기마다 다르다 · 이전 경로 없음)', () => {
  const a = getAnonId();
  globalThis.localStorage = makeStorage();   // 새 기기 흉내
  clearSelfMemory();
  const b = getAnonId();
  assert.notEqual(b, a,
    '저장소를 비웠는데 같은 id 가 나온다 — 그러면 기기를 넘어 따라다니는 식별자다');
});

/* ★(184) 무작위 id 에 **숫자 니들을 대지 않는다** — 실제 UUID 는 16진이라 `05-21` 같은 조각이
   우연히 들어 있을 수 있다(판당 ≈ 4.9e-4 · G12 P2 에서 실제로 빨개졌다). 그래서 생성기를
   **고정 값으로 스텁**해 id 를 정확 일치로 단언하고(입력이 섞이면 정확 일치가 깨진다),
   실제 생성기 판은 모양만 본다. 스텁은 try/finally 로 원복한다. */
const FIXED_UUID = 'ffffffff-ffff-4fff-bfff-ffffffffffff';

function withStubs(stubs, fn) {
  const saved = [];
  const put = (obj, key, val) => {
    saved.push([obj, key, Object.getOwnPropertyDescriptor(obj, key)]);
    Object.defineProperty(obj, key, { value: val, configurable: true, writable: true });
  };
  try {
    for (const [obj, key, val] of stubs) put(obj, key, val);
    return fn();
  } finally {
    for (const [obj, key, d] of saved.reverse()) {
      if (d) Object.defineProperty(obj, key, d); else delete obj[key];
    }
  }
}

function fillInputs() {
  globalThis.localStorage.setItem('lumi:selfBirth', '1993-05-21');
  setSelfName('김하늘');
  setSelfBirthHour(9);
}

test('AN4 ★모양이 식별정보를 안 담는다(anon_ 접두 · 입력 조각 0)', () => {
  /* (a) 생성기를 고정 값으로 — 입력을 다 넣어도 id 는 `anon_` + 고정 UUID 와 **정확히** 같다. */
  withStubs([[globalThis.crypto, 'randomUUID', () => FIXED_UUID]], () => {
    fillInputs();
    const id = getAnonId();
    assert.equal(id, `anon_${FIXED_UUID}`, `익명 id 가 생성기 값과 다르다(입력이 섞였다?): ${id}`);
    for (const piece of ['1993', '0521', '05-21', '김하늘']) {
      assert.ok(!id.includes(piece), `익명 id(${id}) 에 입력 조각이 들어 있다: ${piece}`);
    }
  });
  /* (b) 실제 생성기 — 모양만 엄격히. 무작위 id 에 숫자 니들은 대지 않는다(16진에 못 나오는 이름만). */
  clearSelfMemory();
  globalThis.localStorage = makeStorage();
  fillInputs();
  const real = getAnonId();
  assert.match(real, /^anon_[0-9a-z-]{8,}$/i, `익명 id 모양이 계약과 다르다: ${real}`);
  assert.ok(!real.includes('김하늘'), `익명 id(${real}) 에 이름이 들어 있다`);
});

test('AN5 ★폴백 갈래(crypto 없음 · 시각+난수)도 고정해 정확 일치로 본다', () => {
  withStubs([
    [globalThis.crypto, 'randomUUID', undefined],
    [Date, 'now', () => 1700000000000],      // base36 = loyw3v28
    [Math, 'random', () => 0.5],             // base36 slice(2,10) = i
  ], () => {
    fillInputs();
    const id = getAnonId();
    assert.equal(id, 'anon_loyw3v28i', `폴백 익명 id 가 시각+난수와 다르다(입력이 섞였다?): ${id}`);
    assert.match(id, /^anon_[0-9a-z-]{8,}$/i, `익명 id 모양이 계약과 다르다: ${id}`);
  });
});
