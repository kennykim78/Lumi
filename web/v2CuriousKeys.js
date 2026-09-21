/**
 * LUMI — **「그 사람」 면**이 쓰는 팩 키 지도(09장 §2 `{signal0}` · 판정 `0282` §3 뼈대)
 *
 * ⚠️★★**이 면은 09장 §1 걸음 뼈대에 **없다**.** 표에 있는 면은 **오늘 · 궁합(친구·연인·직장) · 보드** 셋이다.
 *   `{signal0}` 의 면 칸이 「today · couple(**상대 보기**)」라고 적고, 비고가 「궁합 「상대 보기」는
 *   같은 슬롯에 **상대 트레이스**」(RC15 5d)라고 적었다 — ★그것이 이 저장소에서 「그 사람」에 가장 가까운 자리다.
 *   ⇒ ⛔걸음을 **짓지 않는다**. 이 지도는 **첫 신호 한 줄**만 준다(나머지는 표지 · `web/skeletonTemp.js`).
 *
 * ★**`{signal0}` 갈래 16**(09장 §2 · 실측으로 확정된 수): 강약 밴드 **비uncertain 3**(balanced·strong·weak)
 *   × favor 밴드 **5** + (**uncertain × null**) 1 = **16**.
 *   ⚠️`today.favor === null` ⟺ `strength.band === 'uncertain'` 이 **실측으로 맞물려 있다**(한쪽만인 판 0·0).
 * @module web/v2CuriousKeys
 */

/** 강약 밴드 — ⛔`uncertain` 은 여기 없다(그건 열여섯째 칸 하나다). */
export const STRENGTH_BANDS = Object.freeze(['balanced', 'strong', 'weak']);

/** favor 밴드 다섯 — 좋은 쪽부터(`engine/yongshin.js FAVOR_BANDS` 차례). */
export const FAVOR_BAND_ORDER = Object.freeze(['good', 'smooth', 'neutral', 'caution', 'hard']);

/** 열여섯째 칸 — 판단이 안 서는 자리(⛔비슷한 밴드로 안 채운다 · 제3조). */
export const SIGNAL0_UNCERTAIN = 'step.signal0.16';

/**
 * `{signal0}` — **(강약 × favor)** 로 갈린다(재료표 「balanced × good」… 차례 그대로).
 * 열쇠는 `'<강약>:<favor>'`.
 */
export const SIGNAL0 = Object.freeze(Object.fromEntries(
  STRENGTH_BANDS.flatMap((s, si) => FAVOR_BAND_ORDER.map(
    (f, fi) => [`${s}:${f}`, `step.signal0.${si * FAVOR_BAND_ORDER.length + fi + 1}`],
  )),
));

/**
 * 트레이스 하나 → `{signal0}` 팩 키. ⛔누구의 트레이스인지는 **부르는 쪽**이 정한다.
 * @param {{judgment:{strength:{band:string}}, today:{favor:{band:string}|null}}} trace
 */
export function signal0KeyOf(trace) {
  const strength = trace.judgment.strength.band;
  if (strength === 'uncertain') {
    /* ★맞물림이 깨지면 **그것이 발견이다** — 조용히 한쪽을 믿지 않는다. */
    if (trace.today.favor) {
      throw new Error('v2CuriousKeys: strength is uncertain but today.favor stands (09 §2 says they interlock)');
    }
    return SIGNAL0_UNCERTAIN;
  }
  if (!trace.today.favor) {
    throw new Error(`v2CuriousKeys: today.favor is null while strength is '${strength}' (09 §2 says they interlock)`);
  }
  const key = SIGNAL0[`${strength}:${trace.today.favor.band}`];
  if (!key) throw new Error(`v2CuriousKeys: no {signal0} for '${strength}' x '${trace.today.favor.band}'`);
  return key;
}
