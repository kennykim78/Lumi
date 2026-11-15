/**
 * LUMI — 집계 카드 글자 해소 (web glue · 빌드리스 ESM)
 * 집계 카드(보드 본체)와 낭독 모드(web/boardRecital.js · 0429 §4 행 11)가 **같은 글자**를 쓰도록 한 곳에 둔다(사본 0).
 *
 * ★집계 카드 글자(0429 §4 행 6 · R4-B2 · 반입본 22a~22c + 감독 확정).
 *   부연은 **원소마다 통째 문장**이다(받침에 따라 조사가 갈려서 한 틀로 못 만든다) — 키 이름은
 *   엔진 `topElementTally` 가 내는 원소 키(wood·fire·earth·metal·water) 그대로, 새 매핑은 없다.
 *   `{count}` 는 고유어 수(둘~열). 범위 n 2~10 = `aggregateVerdict` 양쪽 ≥ 2 · `PARTY_MAX_MEMBERS` 12
 *   (시험 `boardAggregateCopy.test.js` 가 정의대로 다시 계산해 잠근다). ★범위 밖이면 **터진다**(폴백 0).
 * @module web/boardAggregateText
 */
const AGG_LINE_KEY = Object.freeze({
  wood: 'board.aggregate.line.wood',
  fire: 'board.aggregate.line.fire',
  earth: 'board.aggregate.line.earth',
  metal: 'board.aggregate.line.metal',
  water: 'board.aggregate.line.water',
});
const AGG_COUNT_KEY = Object.freeze({
  2: 'board.aggregate.count.2',
  3: 'board.aggregate.count.3',
  4: 'board.aggregate.count.4',
  5: 'board.aggregate.count.5',
  6: 'board.aggregate.count.6',
  7: 'board.aggregate.count.7',
  8: 'board.aggregate.count.8',
  9: 'board.aggregate.count.9',
  10: 'board.aggregate.count.10',
});

/**
 * 집계 값 → 제목 · 부연 글자. 모르는 원소 · 범위 밖 n 이면 터진다.
 * @param {{traitKey: string, n: number}} agg
 * @param {(key: string, vars?: object) => string} t
 * @returns {{title: string, line: string}}
 */
export function aggregateTexts(agg, t) {
  const lineKey = Object.hasOwn(AGG_LINE_KEY, agg.traitKey) ? AGG_LINE_KEY[agg.traitKey] : undefined;
  const countKey = Object.hasOwn(AGG_COUNT_KEY, String(agg.n)) ? AGG_COUNT_KEY[agg.n] : undefined;
  if (!lineKey) throw new Error(`aggregate card: unknown element "${agg.traitKey}"`);
  if (!countKey) throw new Error(`aggregate card: n=${agg.n} outside 2..10`);
  /* ★AGG-W 제목 갈래(0434 §6-2): 엔진 `majority === false`(가장 큰 무리가 둘 이상이거나 절반 미만)면 B 「여러 성향이 섞인 모임」.
   *   참이거나 **값이 없으면**(저장된 Replay 기록 `{traitKey, n}` 은 majority 를 안 든다 · 새 저장 0) 옛 제목 A 그대로 — 둘째 줄(무리 고름)은 갈래와 무관. */
  const title = agg.majority === false ? t('board.aggregate.titleMixed') : t('board.aggregate.title');
  return { title, line: t(lineKey, { count: t(countKey) }) };
}
