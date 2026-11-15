/**
 * 하단 탭 활성 — 진입 맥락 유지(`originTab` · 0432 §3-2 B-5 ③ · Codex 점검 8번).
 *
 * 규칙(이것만):
 *  - 탭이 직접 소유한 경로(홈 `/` · 사람 `/people…` · 설정 `/settings…`)는 그 탭이 활성이다(맥락 무관 · 맥락은 지운다).
 *  - 오늘 · 궁합 · 보드 면(탭이 소유하지 않는다)은 **어느 탭에서 들어왔는지**(홈 · 사람)를 기억해 그 탭을 활성으로 한다.
 *  - 맥락 없음(직접 링크 · 새로고침 · 첫 진입) = 오늘 → 홈 · 궁합 / 보드 → 사람.
 *  - 활성은 **하나뿐**이다(호출자가 `aria-current="page"` 를 그 하나에만 단다). 그 밖 경로(공유 · 리포트 …)는 예전 그대로 활성 없음.
 *
 * 저장 = **모듈 변수(세션 메모리)뿐**이다 — localStorage · sessionStorage · 서버 0 · 해시 쿼리 0.
 *   새로고침하면 변수가 사라져 「맥락 없음」 규칙으로 돌아간다(의도된 동작). 지울 새 저장분이 없다.
 * 순수 함수(DOM · 저장 0) — 엔진/RN 경계와 무관한 클라 표면.
 */

/** 탭 소유 경로 → 탭 키(없으면 null). */
export function ownedTab(path) {
  const p = path || '/';
  if (p === '/' || p === '') return 'home';
  if (p === '/people' || p.startsWith('/people/')) return 'people';
  if (p === '/settings' || p.startsWith('/settings/')) return 'settings';
  return null;
}

/** 맥락이 없을 때의 기본 탭(오늘 → 홈 · 궁합/보드 → 사람) — 면이 아니면 null. */
export function defaultTabForSurface(path) {
  const p = path || '';
  if (p === '/today' || p === '/v2/today') return 'home';
  if (p === '/couple' || p === '/v2/couple' || p === '/board' || p === '/v2/board') return 'people';
  return null;
}

/**
 * 다음 맥락. prevPath = 직전 화면 경로(첫 진입이면 null) · path = 지금 경로 · origin = 직전까지의 맥락('home' | 'people' | null).
 * - 지금이 탭 소유 경로면 맥락을 지운다.
 * - 직전이 홈/사람 소유 경로였고 지금이 면이면 그 탭이 맥락이다(사람 상세 → 궁합 = 사람).
 * - 그 밖(면 → 면 · 면 → 공유 …)은 맥락을 이어 간다. 직전이 설정이거나 첫 진입이면 맥락 없음.
 */
export function nextOrigin(prevPath, path, origin) {
  if (ownedTab(path)) return null;
  const prevOwned = prevPath == null ? null : ownedTab(prevPath);
  if (prevOwned === 'home' || prevOwned === 'people') return prevOwned;
  if (prevOwned === 'settings') return null;
  return origin === 'home' || origin === 'people' ? origin : null;
}

/** 활성 탭 키(없으면 null). */
export function activeTabKey(path, origin) {
  const own = ownedTab(path);
  if (own) return own;
  const def = defaultTabForSurface(path);
  if (!def) return null;
  return origin === 'home' || origin === 'people' ? origin : def;
}
