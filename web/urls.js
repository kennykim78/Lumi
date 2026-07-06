/**
 * LUMI — 공용 URL 헬퍼(W1-6). app.js·join.js 양쪽이 쓰던 동일 로직을 한 곳으로.
 * 동작 무변경 — 기존 joinUrlFor 두 사본과 바이트 동일한 결과(join.html?room=…).
 *
 * 포팅 경계: 무설치 합류 딥링크는 웹 전용(join.html). RN 전환 시 이 모듈만 교체.
 */

/**
 * 무설치 합류 딥링크(QR/공유). join.html 은 party 문서(index.html)와 동일 폴더(public/).
 * @param {string} roomId 방 id
 * @returns {string} 절대 URL(현재 문서 기준 해석)
 */
export function joinUrlFor(roomId) {
  const base = new URL('join.html', location.href);
  base.searchParams.set('room', roomId);
  return base.toString();
}
