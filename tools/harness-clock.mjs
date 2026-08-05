/**
 * 하네스 시계·환경 고정 (2026-08-05 신설).
 *
 * ★왜: `날짜` 가 이 웨이브에서 찾은 **다섯 번째 미고정 상태 변수**다. `generateDaily` 픽이 날짜에
 *   의존하므로 페이지 내용·높이가 매일 다르다 — `funnel-proof-6cd` 가 08-04 에 3/3 동일이었는데
 *   08-05 에 값이 달라졌다. `--repeat=3` 은 **같은 날 같은 세션** 안에서만 성립한다.
 *
 * ★제품 코드는 건드리지 않는다. Playwright 컨텍스트에서 시계·타임존·로케일을 박는다
 *   (`LUMI_MOCK_DETERMINISTIC` 을 하네스 전용으로 둔 것과 같은 원칙 — 제품이 측정을 위해 바뀌면 안 된다).
 *
 * `setFixedTime` 은 `Date` 만 고정하고 타이머는 그대로 돌린다(폴링 화면이 멈추면 안 되므로
 *  `clock.install()` 은 쓰지 않는다).
 */
export const FIXED_DATE = '2026-08-05';
export const FIXED_TIME = `${FIXED_DATE}T09:00:00+09:00`;
export const FIXED_TZ = 'Asia/Seoul';
export const FIXED_LOCALE = 'ko-KR';

/** newContext 옵션에 병합 — 타임존·로케일 고정(Intl·navigator.language 경로). */
export const fixedContextOptions = (opts = {}) => ({ timezoneId: FIXED_TZ, locale: FIXED_LOCALE, ...opts });

/** 컨텍스트 생성 직후 호출 — 시계 고정. */
export async function fixClock(ctx) {
  if (ctx && ctx.clock && typeof ctx.clock.setFixedTime === 'function') {
    await ctx.clock.setFixedTime(new Date(FIXED_TIME));
    return true;
  }
  return false;
}

/** 출력 한 줄 — 어느 날짜로 잰 수치인지 인용에 남아야 한다. */
export const clockBanner = () => `측정 조건 고정 — 날짜 ${FIXED_DATE} · TZ ${FIXED_TZ} · locale ${FIXED_LOCALE}`;
