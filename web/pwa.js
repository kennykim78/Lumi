/**
 * LUMI — PWA 설치 유도 (web glue · 빌드리스 ESM · T7)
 *
 * ① 최소 서비스워커(/sw.js) 등록(정적 셸 캐시만 — OTA 안전).
 * ② 조건부 설치 배너: 방문 3회 이상 && beforeinstallprompt 수신 시에만 노출.
 *    닫으면 14일 스누즈. 첫 방문엔 배너 없음(과도한 유도 금지).
 * 모든 문자열은 t()(하드코딩 0), 스타일은 tokens 클래스(인라인 hex 0).
 *
 * 순수 web 모듈: localStorage/DOM 사용은 web/ 레이어라 허용(엔진 아님).
 * @module web/pwa
 */
import { t } from './i18nClient.js';
import { flag } from './flags.js';

const VISIT_KEY = 'lumi:visits';
const SNOOZE_KEY = 'lumi:installSnoozeUntil';
// W8-2: 온보딩 방금 완료(이 세션) — 첫 경험 보호로 설치 유도 억제. sessionStorage 이므로
// 탭을 닫으면(=다음 세션) 자동 해제 → 이후 조건 충족 시 정상 노출.
const ONBOARDED_SESSION_KEY = 'lumi:onboardedThisSession';
const MIN_VISITS = 3;
const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000;

/** localStorage 안전 접근(차단 시 null → 배너/카운터 조용히 비활성). @returns {Storage|null} */
function safeStorage() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const probe = '__lumi_pprobe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

/** sessionStorage 안전 접근(차단 시 null → 세션 가드 비활성=안전측 억제 아님). @returns {Storage|null} */
function safeSessionStorage() {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    const probe = '__lumi_sprobe__';
    sessionStorage.setItem(probe, '1');
    sessionStorage.removeItem(probe);
    return sessionStorage;
  } catch {
    return null;
  }
}

/**
 * 온보딩 완료를 이 세션에 표시(설치 유도 억제). app.js boot 의 runOnboarding 직후 호출.
 * W8-2: 첫 실행 온보딩 직후 세션에는 PWA 프롬프트/iOS 가이드 시트를 띄우지 않는다.
 */
export function markOnboardedThisSession() {
  const store = safeSessionStorage();
  if (!store) return;
  try {
    store.setItem(ONBOARDED_SESSION_KEY, '1');
  } catch {
    /* noop */
  }
}

/** 이 세션에서 온보딩을 방금 완료했는지(첫 경험 보호 게이트). @returns {boolean} */
function onboardedThisSession() {
  const store = safeSessionStorage();
  if (!store) return false;
  try {
    return store.getItem(ONBOARDED_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * iOS(홈 화면 추가 폴백 대상)인지 — beforeinstallprompt 미지원 브라우저.
 * iPadOS 13+ 는 UA 가 Mac 으로 위장하므로 터치 지원으로 보강. @returns {boolean}
 */
function isIos() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/iphone|ipad|ipod/i.test(ua)) return true;
  // iPadOS(데스크톱 UA) 보강: Mac + 터치.
  return /Macintosh/i.test(ua) && typeof document !== 'undefined' && 'ontouchend' in document;
}

/** 이미 홈 화면에 설치되어 standalone 으로 실행 중인지 → 유도 불필요. @returns {boolean} */
function isStandalone() {
  try {
    if (typeof navigator !== 'undefined' && navigator.standalone === true) return true;
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches
    ) {
      return true;
    }
  } catch {
    /* noop */
  }
  return false;
}

/** 방문 횟수 1 증가 후 현재 값 반환(차단 시 0 → 배너 억제). @returns {number} */
function bumpVisits() {
  const store = safeStorage();
  if (!store) return 0;
  let n = 0;
  try {
    n = parseInt(store.getItem(VISIT_KEY) || '0', 10) || 0;
  } catch {
    n = 0;
  }
  n += 1;
  try {
    store.setItem(VISIT_KEY, String(n));
  } catch {
    /* noop */
  }
  return n;
}

/** 스누즈 중인지(닫은 뒤 14일). @param {number} now epoch ms @returns {boolean} */
function isSnoozed(now) {
  const store = safeStorage();
  if (!store) return true; // 저장 불가 → 배너 억제(안전)
  try {
    const until = parseInt(store.getItem(SNOOZE_KEY) || '0', 10) || 0;
    return now < until;
  } catch {
    return true;
  }
}

/** 스누즈 설정(now+14일). @param {number} now epoch ms */
function snooze(now) {
  const store = safeStorage();
  if (!store) return;
  try {
    store.setItem(SNOOZE_KEY, String(now + SNOOZE_MS));
  } catch {
    /* noop */
  }
}

/**
 * theme-color meta 를 design 토큰(--color-primary) 값으로 런타임 주입.
 * ★ 불변: 인라인 hex 금지 → HTML 에 색을 박지 않고 토큰에서 읽어 넣는다("tokens 기반").
 */
function injectThemeColor() {
  if (typeof document === 'undefined' || !document.documentElement) return;
  try {
    const c = getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim();
    if (!c) return;
    let m = document.querySelector('meta[name="theme-color"]');
    if (!m) {
      m = document.createElement('meta');
      m.setAttribute('name', 'theme-color');
      document.head.appendChild(m);
    }
    m.setAttribute('content', c);
  } catch {
    /* noop */
  }
}

/** 최소 SW 등록(지원 시). 실패는 무음(설치 유도는 부가기능). */
function registerServiceWorker() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
  } catch {
    /* noop */
  }
}

/**
 * 설치 배너 DOM(tokens 클래스만 · 문자열 t()). 닫기=14일 스누즈, 추가=deferredPrompt.prompt().
 * @param {Event} deferred beforeinstallprompt 이벤트(preventDefault 됨)
 * @param {number} now epoch ms
 * @returns {HTMLElement}
 */
function installBanner(deferred, now) {
  const bar = document.createElement('div');
  bar.className = 'card install-banner stack--tight stack';
  bar.setAttribute('role', 'dialog');
  bar.setAttribute('aria-label', t('install.title'));

  const title = document.createElement('p');
  title.className = 't-label';
  title.textContent = t('install.title');

  const body = document.createElement('p');
  body.className = 't-caption t-muted';
  body.textContent = t('install.body');

  const row = document.createElement('div');
  row.className = 'install-banner__actions';

  const dismiss = document.createElement('button');
  dismiss.type = 'button';
  dismiss.className = 'btn btn--ghost tap';
  dismiss.textContent = t('install.dismiss');

  const cta = document.createElement('button');
  cta.type = 'button';
  cta.className = 'btn btn--primary tap';
  cta.textContent = t('install.cta');

  const remove = () => {
    if (bar.parentNode) bar.parentNode.removeChild(bar);
  };
  dismiss.addEventListener('click', () => {
    snooze(now);
    remove();
  });
  cta.addEventListener('click', async () => {
    remove();
    try {
      deferred.prompt();
      await deferred.userChoice;
    } catch {
      /* 사용자 취소/실패 무음 */
    }
  });

  row.append(dismiss, cta);
  bar.append(title, body, row);
  return bar;
}

/**
 * iOS 홈 화면 추가 가이드 시트(beforeinstallprompt 부재 폴백).
 * 네이티브 prompt 대신 "공유 → 홈 화면에 추가" 2스텝 안내. 닫기=14일 스누즈.
 * 문자열 t()(하드코딩 0) · 단계 번호는 CSS counter(번역 대상 아님) · tokens 클래스만.
 * @param {number} now epoch ms
 * @returns {HTMLElement}
 */
function installIosGuide(now) {
  const bar = document.createElement('div');
  bar.className = 'card install-banner install-guide stack--tight stack';
  bar.setAttribute('role', 'dialog');
  bar.setAttribute('aria-label', t('install.iosTitle'));

  const title = document.createElement('p');
  title.className = 't-label';
  title.textContent = t('install.iosTitle');

  const steps = document.createElement('ol');
  steps.className = 'install-guide__steps';
  for (const label of [t('install.iosStep1'), t('install.iosStep2')]) {
    const li = document.createElement('li');
    li.className = 'install-guide__step t-caption';
    li.textContent = label;
    steps.appendChild(li);
  }

  const row = document.createElement('div');
  row.className = 'install-banner__actions';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'btn btn--ghost tap';
  close.textContent = t('install.close');
  const remove = () => {
    if (bar.parentNode) bar.parentNode.removeChild(bar);
  };
  close.addEventListener('click', () => {
    snooze(now);
    remove();
  });
  row.append(close);

  bar.append(title, steps, row);
  return bar;
}

/**
 * PWA 초기화(app.js boot 에서 1회). SW 등록 + 방문 카운트 + 조건부 배너.
 * 첫 방문엔 배너 없음(방문 3회 미만 억제). beforeinstallprompt 미수신(이미 설치/미지원)이면 배너 없음.
 */
export function initPwa() {
  injectThemeColor();
  registerServiceWorker();
  const visits = bumpVisits();
  if (typeof window === 'undefined') return;
  // O1: installPrompt=false 인 country 는 설치 유도 배너/가이드 억제(SW·테마색은 유지).
  if (!flag('installPrompt')) return;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // 브라우저 기본 미니바 억제 → 우리 조건부 배너로
    const now = new Date().getTime();
    if (visits < MIN_VISITS) return; // 3회째부터
    if (onboardedThisSession()) return; // W8-2: 온보딩 직후 세션 억제(첫 경험 보호)
    if (isSnoozed(now)) return; // 14일 스누즈 중
    if (typeof document === 'undefined' || !document.body) return;
    document.body.appendChild(installBanner(e, now));
  });

  // W8-2: iOS 폴백 — beforeinstallprompt 미발화 → 조건 충족 시 "홈 화면 추가" 가이드 시트.
  //   게이트는 배너와 동일(방문 3회+ · 온보딩 직후 세션 제외 · 스누즈 제외 · 미설치).
  if (isIos() && !isStandalone()) {
    const now = new Date().getTime();
    if (
      visits >= MIN_VISITS &&
      !onboardedThisSession() &&
      !isSnoozed(now) &&
      typeof document !== 'undefined' &&
      document.body
    ) {
      document.body.appendChild(installIosGuide(now));
    }
  }
}
