/**
 * 리포트의 「이름 없는 사람」 표시명 — 순수 함수(DOM·저장소·t() 0).
 *
 * 엔진 `fillTemplate` 은 닉네임이 없으면 id 를 문장에 박는다. 내 Person 은 닉네임이 없고 id 가 `anon_<uuid>` 다.
 * 계산 전에 닉네임을 채우고(id 불변 = 시드·pairKey 불변), 이미 저장된 답은 그릴 때 바꾼다(저장본은 안 고친다).
 * 「내가」는 코드가 대명사를 준 내 자리에만 — 그 자리는 표식(`SELF_SLOT`)으로 넣고 결과에서 되돌린다.
 * @module web/reportNames
 */
import { SELF_SLOT, fillSelfSlot } from '../locale/ko/particles.js';

/** `anon_` id 는 내 id 뿐이다(저장소를 비우기 전의 옛 id 포함). */
function isSelfId(id, selfId) {
  return id === selfId || String(id).startsWith('anon_');
}

/** 객체·배열 속 모든 문자열에 fn 을 먹인 사본. */
function mapStrings(v, fn) {
  if (typeof v === 'string') return fn(v);
  if (Array.isArray(v)) return v.map((x) => mapStrings(x, fn));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, mapStrings(x, fn)]));
  return v;
}

/**
 * 엔진에 넘길 사본. 닉네임 없는 나 = 표식 · 닉네임 없는 상대 = 익명. id 불변.
 * `mine`(호출부가 내 자리라고 아는 쪽)은 코드가 닉네임으로 대명사를 넣어 둔 경우도 표식으로 바꾼다.
 * ⚠️엔진 결과는 반드시 `unmaskSelf` 를 거친다.
 * @template {{id: string, nickname?: string}} P
 * @param {P} p
 * @param {{selfId: string, selfLabel: string, otherLabel: string, pronoun: string}} labels
 * @param {{mine?: boolean}} [opts]
 * @returns {P}
 */
export function maskSelf(p, { selfId, selfLabel, otherLabel, pronoun }, { mine = false } = {}) {
  if (!p) return p;
  if (!p.nickname) return { ...p, nickname: isSelfId(p.id, selfId) ? SELF_SLOT : otherLabel };
  return mine && p.nickname === pronoun && selfLabel === pronoun ? { ...p, nickname: SELF_SLOT } : p;
}

/**
 * 엔진 결과의 표식을 내 표시명으로 되돌린 사본.
 * @template T
 * @param {T} result
 * @param {{selfLabel: string}} labels
 * @returns {T}
 */
export function unmaskSelf(result, { selfLabel }) {
  return mapStrings(result, (s) => fillSelfSlot(s, selfLabel));
}

/**
 * 저장된 답 속 id 문자열을 표시명으로 바꾼 사본. ★조사 해소 **전에** 불러야 조사가 이름에 맞는다.
 * 닉네임 있는 사람의 id 는 문장에 들어간 적이 없으니 손대지 않는다.
 * @template T
 * @param {T} answers
 * @param {{a?: object, b?: object}|null} pair
 * @param {{selfId: string, selfLabel: string, otherLabel: string, pronoun: string}} labels
 * @returns {T}
 */
export function nameAnswers(answers, pair, { selfId, selfLabel, otherLabel, pronoun }) {
  const a = pair && pair.a;
  const b = pair && pair.b;
  // [찾을 글자, 넣을 글자]. 짧은 id 는 보통 낱말과 겹칠 수 있어 건드리지 않는다.
  const swaps = [a, b]
    .filter((p) => p && !p.nickname && typeof p.id === 'string' && p.id.length >= 8)
    .map((p) => [p.id, isSelfId(p.id, selfId) ? SELF_SLOT : otherLabel]);
  // 코드가 내 닉네임으로 대명사를 넣고 계산한 옛 답. 상대 이름이 그 글자로 끝나면 누구 것인지 모르니 둔다.
  const bare = !!(a && a.nickname === pronoun && !String((b && b.nickname) || '').endsWith(pronoun));
  if (!swaps.length && !bare) return answers;
  // 앞이 글자·숫자면 다른 낱말(「유나이/가」)이다 — 낱말 머리의 대명사만(뒤보기 정규식 없이).
  const head = bare ? new RegExp(`(^|[^\\p{L}\\p{N}])${pronoun}이/가`, 'gu') : null;
  return mapStrings(answers, (text) => {
    let out = swaps.reduce((s, [from, to]) => s.split(from).join(to), text);
    if (head) out = out.replace(head, (_, before) => `${before}${SELF_SLOT}이/가`);
    return fillSelfSlot(out, bare ? pronoun : selfLabel);
  });
}
