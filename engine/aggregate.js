/**
 * ★★**집계 카드 규칙 + 생성** — 「이 판은 늦게 자는 사람이 많아요 / 다섯 중 셋이 자정을 넘겨요」
 * (2026-08-24 · 지시 `0082` 조건 2 · 정본 `14c`·`14g`).
 *
 * ★**왜 여기인가** — 컴프의 그 문장은 **고정 문안이 아니라 `N`·`전체` 로 만들어지는 자리**다
 *   (RC12 회신 원문: 「생성 규칙은 N/전체가 2~3일 때만 이 카드를 내는 것으로」).
 *   우리는 그것을 **리터럴로 읽고 못 박았다** — `0082 §1` 이 그 오독을 연 자리다.
 *
 * ★★**규칙이 여기 사는 이유**(`0080` 사본 축) — 앞 판은 `tools/aggregate-card-rule.mjs` 에만 있었고
 *   `engine/` 은 **불변 #1 때문에 `tools/` 를 수입할 수 없다.** 그대로 배선하면 **규칙을 베껴야** 했다.
 *   ⇒ **수(數) 판정은 여기로 옮기고**, `tools/` 쪽은 여기서 **파생**한다(산문·CLI 는 거기 남는다).
 *   ★**정본은 그것을 쓰는 쪽이 닿을 수 있는 곳에 둔다.**
 *
 * ⚠️ **불변 #1** — 국가·로케일 무관. **한글 문자열을 담지 않는다**(주석은 설명이다).
 *   구조만 낸다 — 문장은 `web/` 이 `t()` 로 만든다.
 * ⚠️ **불변 #2** — 화면 문구가 **임계값을 말하면 안 된다**(조건 2ⓔ). 규칙은 **낼지 말지**만 정하고,
 *   못 내면 **빈 자리 카드**(`14c-2`)가 그 자리를 지킨다. 「둘 이상이어야 해요」 같은 문장은 만들지 않는다.
 * ⚠️ **순수 · rng 미소비** — 보드의 카드 흐름 밖에서 계산한다(기존 시드·소비 순서 무접촉).
 */

/** 어느 쪽으로 읽어도 남아야 하는 최소 인원. */
export const MIN_EITHER_SIDE = 2;

/**
 * ★**일반해** — `min(N, 전체−N) >= 2`. 어느 쪽으로 읽어도 **둘 이상**이 남아야 한다.
 *
 * ★★**여집합을 같이 본다**(감독 정정 · `0066 §1`). 디자인 회신의 「2~3」은 **전체=5의 특수해**라
 *   **4명 판의 3/4** 를 통과시키는데 그러면 **나머지 1명이 지목**된다 — 역지목이다.
 *   ⇒ **지목은 N 쪽에서만 오지 않는다. 여집합 쪽에서도 온다.**
 *
 * @param {number} n 해당하는 사람 수
 * @param {number} total 판 전체 인원
 * @returns {{ok: boolean, code: string, n: number, total: number, complement: number, side: number}}
 *   `code`: `'ok'` · `'not_integer'` · `'out_of_range'` · `'pointing'` · `'reverse_pointing'`
 *   ★사유는 **코드**로 낸다 — 문장은 로케일마다 다르고 이 파일은 로케일을 모른다.
 */
export function aggregateVerdict(n, total) {
  const complement = total - n;
  if (!Number.isInteger(n) || !Number.isInteger(total)) {
    return { ok: false, code: 'not_integer', n, total, complement: NaN, side: NaN };
  }
  if (total < 0 || n < 0 || n > total) {
    return { ok: false, code: 'out_of_range', n, total, complement, side: NaN };
  }
  const side = Math.min(n, complement);
  if (side >= MIN_EITHER_SIDE) return { ok: true, code: 'ok', n, total, complement, side };
  // ★어느 쪽이 지목되는지 갈라 낸다 — 「해당이 적다」와 「나머지가 적다」는 다른 사실이다.
  return {
    ok: false,
    code: complement < n ? 'reverse_pointing' : 'pointing',
    n, total, complement, side,
  };
}

/**
 * 집계 카드를 낼 수 있나 · 낼 값은 무엇인가.
 *
 * @param {{traitKey: string, n: number}} tally 성향 키와 해당 인원
 * @param {number} total 방 전체 인원
 * @returns {{shown: boolean, traitKey: string, n: number, total: number, code: string}}
 *   `shown:false` 면 **빈 자리 카드**가 그 자리를 대신한다 —
 *   ★**규칙과 화면은 같은 사건의 두 얼굴이다**(`0078 §1ⓐ③`).
 */
/**
 * ★**성향 집계** — 판에서 **가장 많은 오행**과 그 인원.
 *
 * ⚠️★**정본 `14c` 의 성향은 「늦게 자는」이고 우리에겐 그 데이터가 없다**(수면 시각을 안 받는다).
 *   ★**없는 것을 지어내지 않는다** — 대신 **실제로 가진 축**(오행)으로 집계한다.
 *   컴프도 같은 형태를 이미 그렸다: `14d` 「나무 기운이 **4명** — 숲 같은 판이에요」.
 *   ⇒ **틀(`{T} 중 {N}`)은 정본 그대로**이고 **성향 축만 우리가 가진 것**이다.
 *   「늦게 자는」을 내려면 **수면 데이터가 먼저** 있어야 한다(RC 대상 · `0083 §6` 잔여).
 *
 * ⚠️ 동률이면 **키 오름차순**으로 고른다(멤버 순서 무관 결정론 · rng 미소비).
 * @param {{element?: string}[]} members
 * @returns {{traitKey: string, n: number}} 없으면 `traitKey:''`
 */
export function topElementTally(members) {
  const counts = new Map();
  for (const m of members || []) {
    const e = m && m.element;
    if (typeof e !== 'string' || !e) continue;
    counts.set(e, (counts.get(e) || 0) + 1);
  }
  let traitKey = '', n = 0;
  for (const key of [...counts.keys()].sort()) {
    const c = counts.get(key);
    if (c > n) { traitKey = key; n = c; }
  }
  return { traitKey, n };
}

export function aggregateCard(tally, total) {
  const traitKey = tally && typeof tally.traitKey === 'string' ? tally.traitKey : '';
  const n = tally && Number.isInteger(tally.n) ? tally.n : -1;
  // ★모르면 지어내지 않는다 — 안 내고 **이유를 말한다**.
  if (!traitKey) return { shown: false, traitKey, n, total, code: 'no_trait' };
  const v = aggregateVerdict(n, total);
  return { shown: v.ok, traitKey, n, total, code: v.code };
}
