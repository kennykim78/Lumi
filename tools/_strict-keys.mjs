/**
 * **키 집합 계약** — 선언 모듈이 키를 내보내고, 읽는 쪽이 그걸로 검증한다 (2026-08-20 · 지시 0056 조건 1ⓑ).
 *
 * ★**왜** — `obj["문자열"]` 은 이름이 바뀌면 **조용히 `undefined`** 가 된다. `qa-gate` 의 `c["구현됨"]` 이
 *   그렇게 새어 여러 회차 동안 눈앞에서 `undefined` 를 찍었다. `0055` 가 같은 형태를 **19개** 더 셌다.
 *   ★**희소한 것은 형태가 아니라 「이름이 바뀐 사건」이었다** — 형태는 흔하고 발화 조건이 드물다.
 *
 * ★**처방은 검사가 아니라 소음이다.** 검사를 붙이는 이유는 오직 **조용해서**이므로,
 *   **터지게 만들면 검사가 필요 없어진다.** 그래서 여기서 하는 일은 둘뿐이다:
 *     ① `assertKeySet` — 생산자가 **선언한 키 집합**과 **실제로 만든 객체**를 맞대 본다(누락·초과 둘 다 터진다).
 *     ② `strictKeys`  — 그 위에 **없는 키를 읽으면 터지는** 껍데기를 씌운다.
 *
 * ★**두 방향을 다 막는다** — 한쪽만 막으면 반대쪽이 조용해진다:
 *   · **읽는 쪽 오타/철 지난 키** → `strictKeys` 의 `get` 이 터진다.
 *   · **생산자가 키를 몰래 늘리거나 줄임** → `assertKeySet` 의 초과/누락이 터진다
 *     (`counts()` 류의 `c[r.status] = (c[r.status] || 0) + 1` 은 **모르는 상태를 조용히 새 칸으로 만든다**).
 *
 * ⚠️ **이 모듈이 못 하는 것**(관측 대상을 먼저 적는다):
 *   · **동적 키**(`obj[k]`)는 껍데기를 씌운 객체에서는 터지지만, **씌우지 않은 객체는 그대로다.**
 *     씌우는 자리를 늘리는 것이 처방이고, 이 모듈은 그 자리를 **찾아 주지 않는다**(`tools/silent-read.mjs` 가 센다).
 *   · **값이 맞는지는 안 본다.** 「키가 있다」까지다 — `0` 과 `undefined` 를 가르지, `0` 과 `3` 은 못 가른다.
 *   · 심볼 접근(`Symbol.iterator`·`then` 등)은 **통과시킨다** — 안 그러면 `await`·전개가 터진다.
 */

/** 껍데기가 씌워졌음을 읽는 쪽이 알아볼 수 있게 하는 표식(`tools/silent-read.mjs` 가 이 이름을 본다). */
export const STRICT_MARK = Symbol.for('lumi.strictKeys');

/** 언어·런타임이 **먼저 묻는 이름**. 없어도 터지지 않고 `undefined` 로 답한다(유닛 `K4`). */
export const PROTOCOL_PROBES = new Set(['toJSON', 'inspect', 'then', '$$typeof']);

/**
 * 선언 키 집합 ↔ 실제 객체 대조. **누락과 초과를 갈라 적는다** — 처방이 다르다.
 *   · 누락 = 생산자가 **안 만들었다**(읽는 쪽이 `undefined` 를 받는다)
 *   · 초과 = 생산자가 **선언 밖의 칸을 만들었다**(선언이 낡았거나 입력이 낯설다)
 * @param {object} obj 생산자가 만든 객체
 * @param {readonly string[]} keys 생산자가 내보낸 키 집합(SSOT)
 * @param {string} label 어디의 계약인지 — 터질 때 이 문자열만 보고 자리를 찾을 수 있어야 한다
 */
export function assertKeySet(obj, keys, label) {
  if (!obj || typeof obj !== 'object') throw new TypeError(`${label}: 객체가 아니다 (${typeof obj})`);
  const want = [...keys];
  const have = Object.keys(obj);
  const missing = want.filter((k) => !Object.prototype.hasOwnProperty.call(obj, k));
  const extra = have.filter((k) => !want.includes(k));
  if (missing.length || extra.length) {
    throw new Error(`${label}: 키 집합 계약 위반`
      + (missing.length ? ` · **선언에 있는데 안 만든 키** ${missing.length}: ${missing.join(', ')}` : '')
      + (extra.length ? ` · **선언에 없는데 만든 키** ${extra.length}: ${extra.join(', ')}` : '')
      + ` — 선언 ${want.length}칸 [${want.join(', ')}]`);
  }
  return obj;
}

/**
 * `assertKeySet` 을 통과시킨 뒤 **없는 키를 읽으면 터지는** 껍데기를 씌운다.
 * ★**색인이든 점이든 똑같이 터진다** — `c["구현됨"]` 과 `c.구현됨` 은 같은 부류의 조용함이다
 *   (`0054` 가 「점 접근은 터진다」고 적었으나 **객체 속성에서는 점도 조용하다** — 여기서 같이 막는다).
 */
export function strictKeys(obj, keys, label) {
  assertKeySet(obj, keys, label);
  const want = [...keys];
  return new Proxy(obj, {
    get(t, p, r) {
      if (p === STRICT_MARK) return label;
      if (typeof p === 'symbol') return Reflect.get(t, p, r);
      if (Object.prototype.hasOwnProperty.call(t, p)) return t[p];
      if (p in t) return Reflect.get(t, p, r);          // 프로토타입 것(`toString` 등)은 통과
      // ★**규약 탐침은 통과시킨다**(2026-08-20 · 유닛 `K4` 가 잡았다) — `JSON.stringify` 는 먼저
      //   `toJSON` 을 묻는다. 프로토타입에 없어서 터졌고, **조용한 읽기를 막으려다 멀쩡한 직렬화를 깼다.**
      //   ⚠️ 「모르면 터진다」의 예외는 **언어가 먼저 묻는 이름**뿐이다 — 여기 목록에 없는 건 여전히 터진다.
      if (PROTOCOL_PROBES.has(p)) return undefined;
      throw new Error(`${label}: **없는 키 "${String(p)}" 를 읽었다** — 조용히 undefined 가 될 자리였다`
        + ` · 선언 ${want.length}칸 [${want.join(', ')}]`);
    },
  });
}

/** 껍데기가 씌워졌나 — 검사 쪽에서 쓴다(사람 눈이 아니라 도구가 본다). */
export const isStrict = (o) => !!o && typeof o === 'object' && typeof o[STRICT_MARK] === 'string';
