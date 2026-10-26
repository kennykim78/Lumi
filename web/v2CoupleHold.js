/**
 * LUMI — 궁합 면 「상대의 오늘 보기 ›」 왕복 동안 **연 자리를 들고 있는 손**
 * (판정 `0334 §2-13` G6 · §3 B4 · 컴프 `7f` 「둘 다 연 자리(걸음 ①)로 돌아가고 걸음 진행은 그대로입니다」).
 *
 * ★무엇을 드나: 링크를 누른 순간의 **궁합 면 그 자체**(DOM 한 덩이) — 상대 칸 값 · 고른 면 · 굴린/드러낸 장면 · 레일.
 *   돌아오는 두 길(머리 뒤로 · 「궁합 걸음으로」)이 궁합 주소로 가면 라우터가 새로 그리는 대신 **이것을 다시 붙인다**.
 * ★왜 저장이 아니라 메모리인가: 「연 자리」는 같은 문서 안의 왕복이다 — 저장(새 키 · 제3자 생일을 세션에)이 필요 없고,
 *   ⛔시드·캐시 키·액션 저장 무접촉(굴린/드러낸 장면의 **저장**은 B1·B2 의 같은 키가 그대로 든다 · 이 손은 쓰기 0).
 *   ⛔면을 저장하지 않는다는 규칙(v2CoupleFace FA)과 어긋나지 않는다 — 저장소에 아무것도 안 간다.
 * ★수명: 링크를 누를 때 잡고 · 궁합 주소로 돌아오면 **한 번** 넘기고 놓는다 · 상대 보기에서 **다른 곳**으로 가면 놓는다 ·
 *   다시 읽기(reload)면 메모리째 없다(그때는 B1 저장 복원 경로).
 * ⛔글자 0 · 네트워크 0 · 저장소 0 · 엔진 0.
 * @module web/v2CoupleHold
 */

/** @type {{key:string, node:HTMLElement, partner:{birth:string, hour?:number}|null, home:string, face:string|null}|null} */
let _held = null;

/**
 * 연 자리를 잡는다 — 링크를 누른 순간에만 부른다.
 * @param {string} key 같은 나 · 같은 날일 때만 넘긴다(다르면 새로 그린다)
 * @param {HTMLElement} node 궁합 면 뿌리
 * @param {string} homeHash 궁합 면 주소(돌아오면 넘긴다)
 * @param {string} awayHash 상대 보기 주소(머무는 동안 들고 있다)
 * @param {{birth:string, hour?:number}|null} [partner] ★지금 상대(생일 · 태어난 시) — 상대 보기가 **폼 없이** 그 사람의 오늘을 보인다
 *   (판정 0336 §2-2 ① · ⛔주소에 생일 0 · 새 키 0 · 네트워크 0 — 같은 메모리 손이 든다).
 * @param {string|null} [face] ★두 사람 방 전용(0366 RB) — 링크를 누른 순간 서 있던 면('friend'|'lover'|'work'|'none' = 고르지 않는 길).
 *   방에 돌아오면 그 면의 걸음 ① 로 서게 한다(takeHeldFace). ⛔주소 0 · 저장 0 · 서버 0 — 이 메모리 손뿐이다.
 */
export function holdCoupleScene(key, node, homeHash, awayHash, partner = null, face = null) {
  _held = { key, node, partner: partner && partner.birth ? { ...partner } : null, home: homeHash, face: typeof face === 'string' ? face : null };
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
  const onChange = () => {
    if (location.hash === awayHash) return;               // 아직 상대 보기 — 들고 있다
    window.removeEventListener('hashchange', onChange);
    if (location.hash !== homeHash) _held = null;          // 다른 곳으로 갔다 — 놓는다
  };
  window.addEventListener('hashchange', onChange);
}

/** 잡아 둔 자리를 **한 번** 넘긴다(넘기면 놓는다) · 열쇠가 다르면 null(새로 그린다). */
export function takeCoupleScene(key) {
  const h = _held;
  _held = null;
  return h && h.key === key ? h.node : null;
}

/**
 * ★잡아 둔 상대를 **본다**(넘기지 않는다 — 돌아오는 길이 면을 넘겨받아야 하므로 놓지 않는다 · 판정 0336 §2-2 ①).
 *   상대 보기가 그릴 때 부른다 · 없으면 null(주소 직접 진입 · 다시 읽기 → 폼).
 * @returns {{birth:string, hour?:number}|null}
 */
export function heldPartner() {
  return _held && _held.partner ? { ..._held.partner } : null;
}

/**
 * ★방으로 돌아왔다 — 그 방에서 떠날 때 잡아 둔 면을 **한 번** 넘긴다(넘기면 놓지 않는다 · 놓는 손은 dropCoupleScene).
 *   돌아갈 자리(homeHash = 그 방 주소)가 같을 때만 넘긴다 — 다른 방 · 다른 길의 면이 새지 않는다. 없으면 null(관계 고르기).
 * @param {string} homeHash 이 방의 주소(roomHashOf)
 * @returns {string|null}
 */
export function takeHeldFace(homeHash) {
  return _held && _held.home === homeHash && _held.face ? _held.face : null;
}

/** 놓는다 —「내 데이터 삭제」가 부른다(상대 칸 값 = 제3자 생일이 메모리에 남지 않게 · 0334 mem-clear 꼴). */
export function dropCoupleScene() {
  _held = null;
}
