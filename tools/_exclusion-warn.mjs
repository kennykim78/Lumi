/**
 * **제외·필터 적용 개수 `0` 경고** — 형식 4항의 코드판 (2026-08-13 · 지시 `0022` 조건 2).
 *
 * ★왜 — 「거를 게 없었다」와 「거르는 코드가 죽었다」는 **같은 `0`** 으로 보인다(상위 조항 ②의 필터 판본).
 *   실물: `skew-sweep` 의 `lifePath` 제외 규칙이 **정규식 escaping 으로 죽어 `0` 을 찍었고**,
 *   그 `0` 이 **160 vs 151** 을 만들었다. **출력만으로는 형식이 아니다** — `0` 은 눈에 띄어야 한다.
 *
 * > **제외·필터의 적용 개수가 `0` 이면 `WARN`.**
 *
 * **의도적으로 `0` 이 정상인 필터**(예: `comp-arrival` 의 `exclude` — 대개 안 걸린다)는
 * `expectZero: true` 로 **면제하되 목록에 남긴다** — 면제도 세어야 눈감기가 아니다.
 *
 * ⚠️ 안 보는 것: 개수가 **맞는지**(규칙의 정확성) · `0` 이 **왜** 났는지(죽음 vs 부재) — 그건 사람이 본다.
 *   이 함수는 **`0` 을 조용히 지나가지 못하게** 할 뿐이다.
 *
 * @param {string} label 필터 이름(출력·판정용)
 * @param {number} count 적용 개수
 * @param {{expectZero?: boolean}} [opts] `expectZero` = `0` 이 정상인 필터(면제)
 * @returns {{label:string, count:number, level:'ok'|'warn', why:string}}
 */
export function exclusionWarn(label, count, opts = {}) {
  const n = Number(count);
  if (!Number.isFinite(n) || n < 0) {
    return { label, count: n, level: 'warn', why: `적용 개수가 수가 아니다(${count}) — 필터가 값을 안 냈다` };
  }
  if (n === 0 && !opts.expectZero) {
    return { label, count: 0, level: 'warn', why: '적용 0 — 「거를 게 없음」인지 「거르는 코드가 죽음」인지 확인' };
  }
  return { label, count: n, level: 'ok', why: opts.expectZero && n === 0 ? '0(면제 · expectZero)' : '' };
}

/** 한 줄 출력용 — `WARN` 이면 `⚑` 를 앞에 붙인다. */
export function formatExclusion(r) {
  return `${r.level === 'warn' ? '⚑ ' : ''}${r.label}: 적용 ${r.count}${r.why ? ` — ${r.why}` : ''}`;
}
