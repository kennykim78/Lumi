/**
 * ★★**마지막 카드의 주인** — 「오늘 모임은 결국 {이름}님 덕분에 완성됐네요 / 오늘 가장 많은 사람과 이어졌어요」
 * (2026-11-15 · 감독 `0434` §6-1 · 행 SEAL-TOP · 정의 = `.Lumi_doc/lumi-ritual-design-v1.md` G-3 · 컴프 `22h`).
 *
 * ★**정의(글자 그대로)**
 *   · 「이어짐」 = 그 판에서 **공개된 짝 카드**(이름 둘을 단 카드)에 함께 나온 것. **봉인된 카드는 세지 않는다** —
 *     이 함수는 **공개된 카드만** 받는다(어느 카드가 공개됐나는 화면의 큐가 안다 · 엔진은 모른다).
 *   · 한 사람의 이어짐 수 = 그 사람이 나온 공개 짝 카드의 **서로 다른 상대 수**(같은 상대가 두 카드에 나와도 1).
 *   · 마지막 카드의 주인 = 이어짐 수가 **유일하게** 가장 큰 사람.
 *   · **동점이거나 최댓값이 1 이하면 마지막 카드는 서지 않는다 — 타이브레이크 0**(입력 순 · id 순으로 고르지 않는다 ·
 *     독립 축이라던 `moodMaker` 가 실제로는 id 앞자리 타이브레이크로 300/300 쏠렸던 실측).
 *
 * ⚠️ **순수 · rng 0 · 시계 0** — 카드 선정(`board.js`)을 **읽기만** 한다(카드 배열 · 시드 · 소비 순서 무접촉).
 * ⚠️ **불변 #1** — 구조(id · 수 · 코드)만 낸다. 문장은 `web/` 이 `t()` 로 만든다. 한글 문자열을 담지 않는다.
 * ⚠️ 판 전체 대상 **봉인 카드**(지목 금지)와는 다른 카드다 — 여기는 **긍정 프레임 한정으로 한 사람의 이름**을 단다(G-5 가드 · `0431`).
 *
 * @module engine/lastCard
 */

/**
 * @param {{subjectIds?: string[]}[]} revealedCards 공개된 카드(봉인된 카드는 넣지 않는다)
 * @returns {{shown: boolean, ownerId: string|null, links: number, code: 'ok'|'tie'|'low'}}
 *   `code` — `ok`(선다) · `tie`(최댓값이 둘 이상의 사람) · `low`(최댓값 1 이하 · 카드 없음 포함). 사유는 **코드**로 낸다(문장은 로케일마다 다르다).
 */
export function lastCardOwner(revealedCards) {
  /** @type {Map<string, Set<string>>} */
  const partners = new Map();
  for (const card of Array.isArray(revealedCards) ? revealedCards : []) {
    const ids = card && Array.isArray(card.subjectIds) ? card.subjectIds : [];
    // 짝 카드 = 서로 다른 두 사람. 한 사람 카드 · 같은 id 두 번은 이어짐이 아니다.
    if (ids.length !== 2 || ids[0] === ids[1]) continue;
    for (const [me, other] of [[ids[0], ids[1]], [ids[1], ids[0]]]) {
      if (!partners.has(me)) partners.set(me, new Set());
      partners.get(me).add(other);
    }
  }
  let links = 0;
  let owner = null;
  let atMax = 0;
  for (const [id, set] of partners) {
    if (set.size > links) { links = set.size; owner = id; atMax = 1; }
    else if (set.size === links) atMax += 1;
  }
  if (links <= 1) return { shown: false, ownerId: null, links, code: 'low' };
  if (atMax !== 1) return { shown: false, ownerId: null, links, code: 'tie' };
  return { shown: true, ownerId: owner, links, code: 'ok' };
}
