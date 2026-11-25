/**
 * 리포트의 「이름 없는 사람」 표시명 — 순수 함수(DOM·저장소·t() 0).
 *
 * 엔진 `fillTemplate` 은 닉네임이 없으면 id 를 문장에 박는다. 내 Person 은 닉네임이 없고 id 가 `anon_<uuid>` 다.
 * 계산 전에 닉네임을 채우고(id 불변 = 시드·pairKey 불변), 이미 저장된 답은 그릴 때 바꾼다(저장본은 안 고친다).
 * @module web/reportNames
 */

/**
 * 닉네임 없는 사람의 표시명을 고른다. `anon_` id 는 내 id 뿐이다(저장소를 비우기 전의 옛 id 포함).
 * @param {{id: string}} p
 * @param {{selfId: string, selfLabel: string, otherLabel: string}} labels
 */
function labelFor(p, { selfId, selfLabel, otherLabel }) {
  return p.id === selfId || String(p.id).startsWith('anon_') ? selfLabel : otherLabel;
}

/**
 * 엔진에 넘길 사본 — 닉네임 없는 쪽만 채운다.
 * @template {{id: string, nickname?: string}} P
 * @param {P} p
 * @param {{selfId: string, selfLabel: string, otherLabel: string}} labels
 * @returns {P}
 */
export function named(p, labels) {
  return !p || p.nickname ? p : { ...p, nickname: labelFor(p, labels) };
}

/**
 * 저장된 답 속 id 문자열을 표시명으로 바꾼 사본. ★조사 해소 **전에** 불러야 조사가 이름에 맞는다.
 * 닉네임 있는 사람의 id 는 문장에 들어간 적이 없으니 손대지 않는다.
 * @template T
 * @param {T} answers
 * @param {{a?: object, b?: object}|null} pair
 * @param {{selfId: string, selfLabel: string, otherLabel: string}} labels
 * @returns {T}
 */
export function nameAnswers(answers, pair, labels) {
  // 짧은 id 는 보통 낱말과 겹칠 수 있어 건드리지 않는다.
  const swaps = [pair && pair.a, pair && pair.b]
    .filter((p) => p && !p.nickname && typeof p.id === 'string' && p.id.length >= 8)
    .map((p) => [p.id, labelFor(p, labels)]);
  if (!swaps.length) return answers;
  const walk = (v) => {
    if (typeof v === 'string') return swaps.reduce((s, [id, label]) => s.split(id).join(label), v);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return walk(answers);
}
