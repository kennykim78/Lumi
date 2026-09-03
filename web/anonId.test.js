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

test('AN4 ★모양이 식별정보를 안 담는다(anon_ 접두 · 입력 조각 0)', () => {
  globalThis.localStorage.setItem('lumi:selfBirth', '1993-05-21');
  setSelfName('김하늘');
  setSelfBirthHour(9);
  const id = getAnonId();
  /* 실제 계약 — `anon_` + UUID(crypto 있을 때) 또는 `anon_` + base36 토큰(폴백).
     ⚠️첫 판에서 「16진 문자열」로 단정했다가 빨개졌다 — **모양을 안 재고 적었다.** 재서 고쳤다. */
  assert.match(id, /^anon_[0-9a-z-]{8,}$/i, `익명 id 모양이 계약과 다르다: ${id}`);
  /* ⚠️ 생시(한두 자리 수)는 **니들로 못 쓴다** — `9` 는 어떤 UUID 안에도 흔히 들어 있다.
     예전 니들 `'female'` 이 성별 삭제(0164)로 사라진 자리라, 그 칸은 **비워 두고 이유를 적는다.** */
  for (const piece of ['1993', '0521', '05-21', '김하늘']) {
    assert.ok(!id.includes(piece), `익명 id 에 입력 조각이 들어 있다: ${piece}`);
  }
});
