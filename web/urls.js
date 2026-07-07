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

/**
 * W4-3 완성 초대 딥링크(다른 기기에서 당사자가 생일 입력). join.html?complete=<payload>.
 * ★ 프라이버시(§7.7·HIGH 수정): 페이로드 = personId·token 2요소만 — 태그·닉네임·birth·**ownerId
 *   미포함**. ownerId(anon id)를 링크에 넣으면 수신자가 그 ownerId 로 action=list 를 호출해
 *   소유자의 전체 로스터(제3자 생일)를 열람할 수 있어 제거했다. personId 가 서버 PK(전역 유일)라
 *   token 인증만으로 단일 행 특정. 두 값 모두 '.' 미포함(p_+uuid·hex)이라 '.' 결합(join 측 2분할).
 * @param {string} personId 완성 대상 SavedPerson id(서버 PK)
 * @param {string} token invite 액션이 발급한 단발성 토큰(32-hex)
 * @returns {string} 절대 URL(현재 문서 기준 해석)
 */
export function completeUrlFor(personId, token) {
  const base = new URL('join.html', location.href);
  base.searchParams.set('complete', `${personId}.${token}`);
  return base.toString();
}

/**
 * C1 게스트→앱 본체 다리. join.html(무설치 게스트)에서 yeona 본체(index.html)로 넘어가는 딥링크.
 * index 는 join 과 동일 폴더(public/) → 현재 문서 기준 상대 해석(배포 seam 무관).
 * @param {string} [hash] 앱 내 해시 라우트(예: '#/today'). 부재 시 홈.
 * @returns {string} 절대 URL(현재 문서 기준 해석)
 */
export function appUrlFor(hash = '') {
  const base = new URL('index.html', location.href);
  base.hash = hash;
  return base.toString();
}
