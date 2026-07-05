/**
 * LUMI — 좌석 최적화 (포터블 JS · 국가·로케일 무관) ★ 모임 플레이 EP1
 * lumi-plan-v2 §3.3 케미 보드 파생. 인접 페어 점수 합을 최대화하는 원형 좌석 순서.
 *
 * 순수·결정론·rng 미소비: generateBoard 가 이미 계산한 pairScores 만 소비한다.
 * 텍스트·한글·DOM 0 — 순서화된 id 배열만 반환(라벨·좌석도는 프론트).
 *
 * @module engine/seating
 * @typedef {import('./types').Person} Person
 */

/**
 * 두 id 의 페어 점수를 pairScores 에서 조회. 키는 board.js pairKey 와 동일
 * (정렬된 두 id 를 '-' 로 결합). 미존재 페어는 0 으로 방어(크래시0).
 * @param {Record<string, number>} pairScores 보드 페어 점수 맵
 * @param {string} x id
 * @param {string} y id
 * @returns {number} 페어 점수(없으면 0)
 */
function scoreOf(pairScores, x, y) {
  const k = [x, y].sort().join('-');
  const s = pairScores[k];
  return typeof s === 'number' ? s : 0;
}

/**
 * 인접 페어 점수 합을 최대화하는 원형 좌석 순서를 그리디로 산출.
 *
 * 알고리즘(순수·결정론·rng 미소비):
 *   1) 최고 점수 페어에서 시작(동점은 pairKey 사전순 안정). 시작쌍은 [min,max] 로 정규화.
 *   2) 배열 양끝(left/right) 각각에 대해 "끝 사람과의 페어 점수가 최고인 미배치 후보"를
 *      찾아 더 좋은 쪽 끝에 붙인다. 후보는 id 사전순으로 순회하고 strict '>' 비교로
 *      갱신 → 동점은 사전순 가장 앞 후보·같은 후보 내에선 left 우선(안정 결정론).
 *   3) 원형이므로 양끝은 서로 인접(마감 엣지)이지만 그리디는 각 확장 국소 최적만 본다.
 *   n≤11 에서 O(n²) 로 충분.
 *
 * 방어 규약: 2인 미만이면 정렬·최적화 대상이 없으므로 id 목록을 그대로 반환
 *   (n=0 → [], n=1 → [단일 id]). 호출부는 seatingPlan.length<2 를 "좌석 배치 불가"로 해석.
 *
 * @param {(Person|string)[]} members Person[] 또는 id 배열(board.js 는 Person[] 전달)
 * @param {Record<string, number>} pairScores 보드 페어 점수 맵(pairKey→score)
 * @returns {string[]} 좌석 순서화된 id 배열(전 멤버 정확히 1회 포함하는 순열)
 */
export function seatingPlan(members, pairScores) {
  const ids = (members || []).map((m) =>
    typeof m === 'string' ? m : m && m.id
  );

  // 2인 미만: 최적화 대상 없음 → id 목록 그대로(방어 규약).
  if (ids.length < 2) return ids.slice();

  const scores = pairScores || {};

  // 1) 최고 점수 시작 페어. 후보 페어를 (i<j) 로 순회, 동점은 pairKey 사전순 안정.
  let bestPair = null;
  let bestPairVal = -Infinity;
  let bestPairKey = null;
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const v = scoreOf(scores, ids[i], ids[j]);
      const key = [ids[i], ids[j]].sort().join('-');
      if (v > bestPairVal || (v === bestPairVal && key < bestPairKey)) {
        bestPairVal = v;
        bestPair = [ids[i], ids[j]];
        bestPairKey = key;
      }
    }
  }

  // 시작쌍 [min,max] 정규화 → 입력 순서 무관 결정론.
  const start = [...bestPair].sort();
  const deque = [start[0], start[1]];
  const placed = new Set(deque);

  // 미배치 후보를 id 사전순으로 유지(안정 순회).
  const remaining = ids.filter((id) => !placed.has(id)).sort();

  // 2) 양끝 확장.
  while (remaining.length > 0) {
    const left = deque[0];
    const right = deque[deque.length - 1];

    let best = { val: -Infinity, id: null, side: 'left', idx: -1 };
    for (let r = 0; r < remaining.length; r++) {
      const c = remaining[r];
      const sl = scoreOf(scores, c, left);
      const sr = scoreOf(scores, c, right);
      // left 먼저 검사(같은 후보 내 동점 시 left 우선). strict '>' → 사전순 앞 후보 우선.
      if (sl > best.val) best = { val: sl, id: c, side: 'left', idx: r };
      if (sr > best.val) best = { val: sr, id: c, side: 'right', idx: r };
    }

    if (best.side === 'left') deque.unshift(best.id);
    else deque.push(best.id);
    remaining.splice(best.idx, 1);
  }

  return deque;
}
