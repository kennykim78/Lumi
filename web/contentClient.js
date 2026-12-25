/**
 * LUMI — 콘텐츠 팩 로더 (빌드리스 ESM) + 버전 인지 캐시 (Content CMS v0 · T3)
 *
 * content/{locale}/{domain}.json 을 fetch. i18nClient 와 동일한 import.meta.url 규약
 * (문서 위치/깊이 무관 · document root = repo 루트 전제, lumi-plan-v2 §1.3 / B1 gap#1).
 *
 * ── OTA 갱신 (T3) ────────────────────────────────────────────────────────
 * 팩 JSON 은 shape 이 제각각(fortune/chemistry/actions = Array, 나머지 = Object)이라
 * 팩 안에 version 키를 넣으면 배열 팩이 깨진다. 그래서 버전은 팩 밖의
 * content/{locale}/_versions.json 매니페스트({fortune:1, chemistry:1, …})에만 둔다.
 * 세션당 1회(sessionStorage 플래그) 매니페스트를 받아 localStorage 캐시 버전과 비교 →
 * 바뀐(또는 캐시 없는) 도메인만 리페치, 그 외엔 localStorage 에서 서빙. 팩 JSON 을
 * 재배포하며 매니페스트 버전만 올리면 클라가 다음 세션에 새 팩을 집어온다(무재배포 OTA).
 *
 * ── graceful (필수) ──────────────────────────────────────────────────────
 * 캐시 버그가 앱을 절대 백지화하지 않는다: 매니페스트 404/파싱실패·localStorage 차단
 * (사생활 모드)·JSON 파싱실패는 전부 삼키고 기존 direct-fetch 동작으로 폴백(throw·콘솔 0).
 * savedPeople/identity 의 safeStorage 폴백 규약을 그대로 재사용.
 *
 * 순수 web 모듈: localStorage·fetch 사용은 web/ 레이어라 허용(엔진 아님). DOM 없음.
 * 엔진(board.js·relationship.js)은 pack 부재 시 카드 skip 으로 graceful 하므로,
 * 로더도 실패 시 throw 하지 않고 null/빈값을 반환한다(호출부가 skip/폴백).
 *
 * @module web/contentClient
 */

/** 동일 (locale,domain) 재요청 방지용 인메모리 캐시(Promise 캐시). 세션 내 재사용. */
const _packs = new Map();

/** localStorage 캐시 키 접두. 도메인 팩 본문. */
const CACHE_PREFIX = 'lumi:pack:';
/** localStorage 캐시 키 접두. 도메인별 캐시된 버전. */
const VER_PREFIX = 'lumi:packver:';
/** sessionStorage: 이 세션에서 이미 매니페스트 확인을 마친 로케일 표식. */
const SESSION_CHECKED_PREFIX = 'lumi:packchecked:';

/** localStorage 차단(사생활 모드) 시 프로세스 수명 폴백 저장소. */
const _memoryStore = new Map();
/** sessionStorage 차단 시 프로세스 수명 세션 플래그 폴백. */
const _memorySession = new Set();
/** 로케일별 매니페스트 확인 in-flight/완료 Promise(세션당 1회 보장). */
const _manifestChecks = new Map();

/**
 * localStorage 안전 접근(identity/savedPeople.safeStorage 와 동일 규약). 차단 시 null.
 * @returns {Storage|null}
 */
function safeLocal() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const probe = '__lumi_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

/**
 * sessionStorage 안전 접근. 차단 시 null(→ in-memory 세션 플래그 폴백).
 * @returns {Storage|null}
 */
function safeSession() {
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

/** 이 세션에서 로케일 매니페스트 확인이 끝났는지. @param {string} locale @returns {boolean} */
function isSessionChecked(locale) {
  const s = safeSession();
  if (!s) return _memorySession.has(locale);
  try {
    return s.getItem(SESSION_CHECKED_PREFIX + locale) === '1';
  } catch {
    return _memorySession.has(locale);
  }
}

/** 로케일 매니페스트 확인 완료 표식. @param {string} locale */
function markSessionChecked(locale) {
  const s = safeSession();
  if (!s) {
    _memorySession.add(locale);
    return;
  }
  try {
    s.setItem(SESSION_CHECKED_PREFIX + locale, '1');
  } catch {
    _memorySession.add(locale);
  }
}

/** 캐시된 팩 본문 읽기(파싱 실패/차단 시 null). @param {string} key locale/domain @returns {object|array|null} */
function readCachedPack(key) {
  const store = safeLocal();
  if (!store) {
    return _memoryStore.has(CACHE_PREFIX + key) ? _memoryStore.get(CACHE_PREFIX + key) : null;
  }
  try {
    const raw = store.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** 캐시된 팩 버전 읽기(없으면 null). @param {string} key @returns {number|null} */
function readCachedVersion(key) {
  const store = safeLocal();
  if (!store) {
    return _memoryStore.has(VER_PREFIX + key) ? _memoryStore.get(VER_PREFIX + key) : null;
  }
  try {
    const raw = store.getItem(VER_PREFIX + key);
    if (raw === null) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

/**
 * 팩 본문+버전 캐시 쓰기(차단/quota 시 in-memory 폴백, throw 0).
 * @param {string} key locale/domain
 * @param {object|array} data 팩 본문
 * @param {number} version 매니페스트 버전
 */
function writeCache(key, data, version) {
  const store = safeLocal();
  if (!store) {
    _memoryStore.set(CACHE_PREFIX + key, data);
    _memoryStore.set(VER_PREFIX + key, version);
    return;
  }
  try {
    store.setItem(CACHE_PREFIX + key, JSON.stringify(data));
    store.setItem(VER_PREFIX + key, String(version));
  } catch {
    // quota 등 → 메모리 폴백으로 전환(앱 백지화 금지).
    _memoryStore.set(CACHE_PREFIX + key, data);
    _memoryStore.set(VER_PREFIX + key, version);
  }
}

/** Same limit as the other requests (v2Pack, roomClient). */
const FETCH_TIMEOUT_MS = 18000;

/**
 * GET a JSON file. A request or body that stalls is aborted (rejects); a non-OK status gives null.
 * @param {URL} url
 */
async function _fetchJson(url) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { cache: 'no-cache', signal: abort.signal });
    return res.ok ? await res.json() : null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 로케일 버전 매니페스트 fetch. 정적 파일(Vercel same-origin) → content/{locale}/_versions.json.
 * 404/파싱/네트워크 실패 시 null(→ 버전 비교 생략, direct-fetch 폴백).
 * @param {string} locale
 * @returns {Promise<Record<string,number>|null>}
 */
async function _fetchManifest(locale) {
  try {
    const url = new URL(`../content/${locale}/_versions.json`, import.meta.url);
    const json = await _fetchJson(url);
    return json && typeof json === 'object' && !Array.isArray(json) ? json : null;
  } catch {
    return null;
  }
}

/** 이 세션에서 받은 로케일별 매니페스트(버전 기록용). */
const _sessionManifest = new Map();

/**
 * 세션당 1회 매니페스트 확인: 버전이 바뀐(또는 캐시 없는) 도메인 캐시를 무효화한다.
 * 실제 리페치는 loadPack 이 캐시 미스로 수행 → 여기선 stale 캐시만 비운다.
 * 매니페스트 없음/차단이면 아무것도 안 하고 direct-fetch 폴백으로 진행.
 * @param {string} locale
 * @returns {Promise<Record<string,number>|null>} 매니페스트(도메인→최신버전) 또는 null
 */
function ensureManifestChecked(locale) {
  if (_manifestChecks.has(locale)) return _manifestChecks.get(locale);

  const p = (async () => {
    if (isSessionChecked(locale)) {
      // 이미 이 세션에서 확인함 → 매니페스트만 재사용(있으면). 없으면 캐시 그대로.
      return _sessionManifest.get(locale) ?? null;
    }
    const manifest = await _fetchManifest(locale);
    if (manifest) {
      for (const [domain, ver] of Object.entries(manifest)) {
        const key = `${locale}/${domain}`;
        const cachedVer = readCachedVersion(key);
        if (cachedVer === null || cachedVer !== Number(ver)) {
          // 버전 변경/캐시 없음 → stale 무효화(loadPack 이 최신 버전으로 리페치+재캐시).
          _packs.delete(key);
          _invalidateCachedPack(key);
        }
      }
      _sessionManifest.set(locale, manifest);
    }
    // 매니페스트 유무와 무관하게 세션 확인은 표시(매번 재요청 방지 · graceful).
    markSessionChecked(locale);
    return manifest;
  })();

  _manifestChecks.set(locale, p);
  return p;
}

/** stale 팩 본문 캐시만 비움(버전 키는 리페치 시 새 값으로 덮임). @param {string} key */
function _invalidateCachedPack(key) {
  const store = safeLocal();
  if (!store) {
    _memoryStore.delete(CACHE_PREFIX + key);
    return;
  }
  try {
    store.removeItem(CACHE_PREFIX + key);
  } catch {
    _memoryStore.delete(CACHE_PREFIX + key);
  }
}

/**
 * 단일 도메인 콘텐츠 팩 로드. (API 불변 — 호출부 무수정)
 * 세션 첫 호출에서 매니페스트 확인 → stale 캐시 무효화 → localStorage 서빙/리페치.
 * @param {string} locale 콘텐츠 로케일('ko' | 'vi' …)
 * @param {string} domain 도메인('chemistry' | 'relationship' | 'party' …)
 * @returns {Promise<object|array|null>} 파싱된 JSON, 실패 시 null(throw 금지)
 */
export function loadPack(locale, domain) {
  const cacheKey = `${locale}/${domain}`;
  if (_packs.has(cacheKey)) return _packs.get(cacheKey);

  // A failed load (null) is not cached: the next call tries again.
  const p = _resolvePack(locale, domain, cacheKey).then((data) => {
    if (data === null && _packs.get(cacheKey) === p) _packs.delete(cacheKey);
    return data;
  });
  _packs.set(cacheKey, p);
  return p;
}

/**
 * 팩 해석: (1) 세션 1회 매니페스트 확인 → (2) localStorage 캐시 히트면 반환 →
 * (3) 미스면 네트워크 fetch + 캐시. 실패는 전부 null(graceful).
 * @param {string} locale
 * @param {string} domain
 * @param {string} cacheKey locale/domain
 * @returns {Promise<object|array|null>}
 */
async function _resolvePack(locale, domain, cacheKey) {
  // 세션당 1회 버전 확인(실패해도 throw 안 함 → direct-fetch 로 진행).
  let manifest = null;
  try {
    manifest = await ensureManifestChecked(locale);
  } catch {
    manifest = null;
  }

  // 매니페스트 확인 뒤: stale 이 아니면 localStorage 캐시 서빙(같은 세션 리페치 없음).
  const cached = readCachedPack(cacheKey);
  if (cached !== null) return cached;

  // 캐시 미스(또는 무효화됨) → 네트워크 fetch.
  const data = await _fetchPack(locale, domain);
  if (data !== null) {
    // 매니페스트 버전(있으면)으로 캐시 태깅. 없으면 버전 0(다음 매니페스트에서 갱신 유도).
    const ver = manifest && Number.isFinite(Number(manifest[domain])) ? Number(manifest[domain]) : 0;
    writeCache(cacheKey, data, ver);
  }
  return data;
}

/**
 * board/relationship 이 소비하는 통합 pack shape 로드: { chemistry, relationship }.
 * 각 도메인은 독립 graceful — 하나가 없어도 다른 도메인은 유지(없으면 빈 배열).
 * @param {string} locale 콘텐츠 로케일
 * @returns {Promise<{chemistry: array, relationship: array}>} 엔진 소비 pack
 */
export async function loadEnginePack(locale) {
  const [chemistry, relationship] = await Promise.all([
    loadPack(locale, 'chemistry'),
    loadPack(locale, 'relationship'),
  ]);
  return {
    chemistry: Array.isArray(chemistry) ? chemistry : [],
    relationship: Array.isArray(relationship) ? relationship : [],
  };
}

/**
 * 솔로(오늘의 운세)가 소비하는 pack shape 로드: { fragments, actions, lucky, chemistry, timeline }.
 * generateDaily(user, date, pack) 의 pack 계약과 일치(engine/fortune.js: fragments/actions/lucky,
 * todayChemistry seam 위해 chemistry 도 병합, 시간대 흐름 위해 timeline 병합). 각 도메인 독립
 * graceful — 없으면 빈 폴백. timeline 은 없으면 미첨부(엔진이 하위호환으로 timeline 생략).
 *
 * @param {string} locale 콘텐츠 로케일('ko' | 'vi' …)
 * @returns {Promise<{fragments: array, actions: array, lucky: object, chemistry: array, timeline?: object}>} 엔진 소비 pack
 */
export async function loadFortunePack(locale) {
  const [fragments, actions, lucky, chemistry, timeline] = await Promise.all([
    loadPack(locale, 'fortune'),
    loadPack(locale, 'actions'),
    loadPack(locale, 'lucky'),
    loadPack(locale, 'chemistry'),
    loadPack(locale, 'timeline'),
  ]);
  const pack = {
    fragments: Array.isArray(fragments) ? fragments : [],
    actions: Array.isArray(actions) ? actions : [],
    lucky: lucky && typeof lucky === 'object' && !Array.isArray(lucky) ? lucky : {},
    chemistry: Array.isArray(chemistry) ? chemistry : [],
  };
  // timeline: slot × band 풀 객체일 때만 첨부(없으면 미첨부 → 엔진 timeline 생략, 하위호환).
  if (timeline && typeof timeline === 'object' && !Array.isArray(timeline)) {
    pack.timeline = timeline;
  }
  // (P9) 총운 2파트 조립 어댑터: fortune fragments 의 확장 필드 observe/advise(콘텐츠 스키마)를
  // 엔진 계약 pack.overallParts[band]={observe[],advise[]} 로 파생. 필드 없는 팩(구팩·vi)이면
  // 미첨부 → 엔진이 기존 단일 픽 폴백(출력 불변·하위호환).
  const overallParts = {};
  for (const f of pack.fragments) {
    if (f.domain !== 'overall' || (!f.observe && !f.advise)) continue;
    const band = f.band || 'general';
    const node = overallParts[band] || (overallParts[band] = { observe: [], advise: [] });
    if (typeof f.observe === 'string') node.observe.push(f.observe);
    if (typeof f.advise === 'string') node.advise.push(f.advise);
  }
  if (Object.keys(overallParts).length > 0) pack.overallParts = overallParts;
  return pack;
}

/**
 * 유료 관계 리포트가 소비하는 풀 로드: pack.report[sectionId][band] 형태의 report 도메인.
 * generateReport(a, b, ctx, { report: <이 값> }) 의 pack.report 로 그대로 넣는다.
 * graceful — 404/빈이면 null(엔진이 sections:[] 로 하위호환 폴백). loadPack 재사용(캐시 공유).
 *
 * @param {string} locale 콘텐츠 로케일('ko' | 'vi' …)
 * @returns {Promise<object|null>} pack.report 풀(섹션×band), 실패 시 null
 */
export async function loadReportPack(locale) {
  const report = await loadPack(locale, 'report');
  return report && typeof report === 'object' && !Array.isArray(report) ? report : null;
}

/**
 * "오늘 다시 보면" 델타 라인 풀 로드(T4 지난 모임 훅): delta 도메인({rising,falling,steadyHigh,steadyLow}).
 * graceful — 404/빈이면 null(호출부가 델타 라인 생략). loadPack 재사용(버전 캐시 공유).
 * @param {string} locale 콘텐츠 로케일('ko' | 'vi' …)
 * @returns {Promise<object|null>} delta 풀(셀→라인[]), 실패 시 null
 */
export async function loadDeltaPack(locale) {
  const delta = await loadPack(locale, 'delta');
  return delta && typeof delta === 'object' && !Array.isArray(delta) ? delta : null;
}

/**
 * "오늘의 사람" 리스트 라인 풀 로드(T5 홈 첫 블록): daily-people 도메인
 * ({band}{relation} = {good|mid|caution}{friend|partner|work|group} 셀 → 라인[]).
 * graceful — 404/빈이면 null(호출부가 라인 생략). loadPack 재사용(버전 캐시 공유).
 * @param {string} locale 콘텐츠 로케일('ko' | 'vi' …)
 * @returns {Promise<object|null>} daily-people 풀(band→relation→라인[]), 실패 시 null
 */
export async function loadDailyPeoplePack(locale) {
  const pack = await loadPack(locale, 'daily-people');
  return pack && typeof pack === 'object' && !Array.isArray(pack) ? pack : null;
}

/**
 * 개인정보처리방침 본문 로드(T4 #/legal/privacy): legal 도메인
 * ({ version, privacy: { updatedAt, reviewNotice?, intro, sections:[{heading,body}] } }).
 * graceful — 404/빈이면 null(렌더가 팩 부재 안내). loadPack 재사용(버전 캐시 공유).
 * 정책 본문은 이 팩 경유(하드코딩 0) — 화면 크롬만 t() 키.
 * @param {string} locale 콘텐츠 로케일('ko' | 'vi' …)
 * @returns {Promise<object|null>} legal 팩(privacy 포함), 실패 시 null
 */
export async function loadLegalPack(locale) {
  const legal = await loadPack(locale, 'legal');
  return legal && typeof legal === 'object' && !Array.isArray(legal) ? legal : null;
}

/**
 * 사주 오행 해설 팩(M1). dominant/lacking 오행별 라인. 버전 캐시 공유·404 graceful null.
 * @param {string} locale 콘텐츠 로케일
 * @returns {Promise<object|null>} saju 팩 또는 null
 */
export async function loadSajuPack(locale) {
  const saju = await loadPack(locale, 'saju');
  return saju && typeof saju === 'object' && !Array.isArray(saju) ? saju : null;
}

/**
 * 별자리 오늘의 문구 팩(M3). signs[sign] 문자열 풀. 버전 캐시 공유·404 graceful null.
 * @param {string} locale 콘텐츠 로케일
 * @returns {Promise<object|null>} starsign 팩 또는 null
 */
export async function loadStarsignPack(locale) {
  const pack = await loadPack(locale, 'starsign');
  return pack && typeof pack === 'object' && !Array.isArray(pack) ? pack : null;
}

/**
 * 띠별 오늘의 문구 팩(M2). animals[index 0..11] 문자열 풀. 버전 캐시 공유·404 graceful null.
 * @param {string} locale 콘텐츠 로케일
 * @returns {Promise<object|null>} zodiac 팩 또는 null
 */
export async function loadZodiacPack(locale) {
  const pack = await loadPack(locale, 'zodiac');
  return pack && typeof pack === 'object' && !Array.isArray(pack) ? pack : null;
}

/**
 * 타로 카드 팩(M4). cards[key] = {name, upright, reversed}. 버전 캐시 공유·404 graceful null.
 * @param {string} locale 콘텐츠 로케일
 * @returns {Promise<object|null>} tarot 팩 또는 null
 */
export async function loadTarotPack(locale) {
  const pack = await loadPack(locale, 'tarot');
  return pack && typeof pack === 'object' && !Array.isArray(pack) ? pack : null;
}

/**
 * 관계 다축 팩(P1 R1~R5). grade + zodiac/element/saju/star/tarot 축별 풀.
 * relationAxes(a,b,ctx,{ 'relation-axes': <이 값> }) 로 넘긴다. 버전 캐시 공유·404 graceful null.
 * @param {string} locale 콘텐츠 로케일
 * @returns {Promise<object|null>} relation-axes 팩 또는 null
 */
export async function loadRelationAxesPack(locale) {
  const pack = await loadPack(locale, 'relation-axes');
  return pack && typeof pack === 'object' && !Array.isArray(pack) ? pack : null;
}

/**
 * 수비학 팩(P6 N1/L2). lifePath/soulUrge/expression 숫자 키별 라인 풀. 버전 캐시 공유·404 graceful null.
 * @param {string} locale 콘텐츠 로케일
 * @returns {Promise<object|null>} numerology 팩 또는 null
 */
export async function loadNumerologyPack(locale) {
  const pack = await loadPack(locale, 'numerology');
  return pack && typeof pack === 'object' && !Array.isArray(pack) ? pack : null;
}

/**
 * 카테고리 시나리오 팩(P11). bored/work 등 상황별 블록 텍스트 풀({place[],direction{},mindset[]}).
 * 버전 캐시 공유·404 graceful null(호출부가 블록 skip). loadPack 재사용.
 * @param {string} locale 콘텐츠 로케일
 * @returns {Promise<object|null>} scenario 팩 또는 null
 */
export async function loadScenarioPack(locale) {
  const pack = await loadPack(locale, 'scenario');
  return pack && typeof pack === 'object' && !Array.isArray(pack) ? pack : null;
}

/**
 * 발견 경험 팩(CW-C · 통합 도메인 1개). why(C-2 "왜 이렇게 나왔나요" saw/read · 키는
 * GUIDE §6 reason 소스 10종. 최상위 키가 'reason' 이 아닌 이유는 팩 _comment 참조) ·
 * recent(C-4 재계산 기억) · tomorrow(C-6 내일 방향 힌트)를 한 파일에 담는다
 * (팩을 3개로 쪼개면 whitelist/loader/_versions/vi-manifest 를 3배로 만진다 — 계획 §5-5).
 * 버전 캐시 공유·404 graceful null(호출부가 블록 skip → 결과 화면은 그대로 뜬다).
 * @param {string} locale 콘텐츠 로케일('ko' | 'vi' …)
 * @returns {Promise<object|null>} discovery 팩 또는 null
 */
export async function loadDiscoveryPack(locale) {
  const pack = await loadPack(locale, 'discovery');
  return pack && typeof pack === 'object' && !Array.isArray(pack) ? pack : null;
}

/**
 * L1 리드 엔진 팩(DW-2R R1). `hero[engine][]` = 그날 히어로 관찰문 셀(= 결과의 출처) ·
 * `line.rule[ruleId][]` / `line.identity[engine][]` / `line.identityHour[engine][]`(생시 입력자
 * 전용 조건 풀) / `line.context[engine][]` = 이유 1줄 풀.
 *
 * 서버 화이트리스트는 이미 열려 있다 — `api/content.php:19` `ALLOWED_DOMAINS` 에 `'lead'` 포함
 * (W2 에서 등재 · 이 커밋은 클라 로더만 붙인다). 버전 캐시 공유·404 graceful null
 * (호출부가 리드 블록 skip → 1d 는 기존 히어로 경로로 그대로 뜬다).
 * @param {string} locale 콘텐츠 로케일('ko' | 'vi' …)
 * @returns {Promise<object|null>} lead 팩 또는 null
 */
export async function loadLeadPack(locale) {
  const pack = await loadPack(locale, 'lead');
  return pack && typeof pack === 'object' && !Array.isArray(pack) ? pack : null;
}

/**
 * 실제 fetch — 이 모듈(/web/contentClient.js) 기준 상대 해석 → /content/{locale}/{domain}.json.
 * 실패는 전부 null(로그/throw 없음: 콘솔 에러 루프 방지, edit-guard console.log 금지).
 * @param {string} locale 로케일
 * @param {string} domain 도메인
 * @returns {Promise<object|array|null>}
 */
async function _fetchPack(locale, domain) {
  try {
    const url = new URL(`../content/${locale}/${domain}.json`, import.meta.url);
    return await _fetchJson(url);
  } catch {
    return null; // 네트워크/파싱 실패 → graceful null
  }
}

/**
 * (O7) 로드된 도메인 팩의 캐시 버전 조회 — 결과 버전 스탬프(packVersions)용.
 * loadPack/loadReportPack 이 이미 캐시한 매니페스트 버전(readCachedVersion)을 반환한다.
 * 세션 매니페스트가 있으면 그 값을 우선(캐시 태깅 이전에도 최신 버전 반영). 둘 다 없으면 null
 * (스탬프는 'unknown' 폴백). localStorage 차단 시 in-memory 버전으로 graceful.
 * @param {string} locale 콘텐츠 로케일
 * @param {string} domain 도메인('report' 등)
 * @returns {number|null} 버전 번호 또는 null(미확인)
 */
export function getPackVersion(locale, domain) {
  const manifest = _sessionManifest.get(locale);
  if (manifest && Number.isFinite(Number(manifest[domain]))) return Number(manifest[domain]);
  return readCachedVersion(`${locale}/${domain}`);
}

/**
 * 캐시 무효화(테스트/로케일 전환용). 인메모리 Promise 캐시 + (선택) localStorage 지속 캐시.
 * @param {string} [locale] 지정 시 해당 로케일 항목만
 */
export function clearPackCache(locale) {
  if (locale === undefined) {
    _packs.clear();
    _manifestChecks.clear();
    _sessionManifest.clear();
    return;
  }
  for (const key of [..._packs.keys()]) {
    if (key.startsWith(`${locale}/`)) _packs.delete(key);
  }
  _manifestChecks.delete(locale);
  _sessionManifest.delete(locale);
}

/**
 * 리추얼 카드 팩(DW-2R W3 · 컴프 13a/13b). `cards[] = {id, orthodox, name, lines[8]}`.
 * `orthodox`(전통 타로 이름)는 **렌더하지 않는다** — 컴프 13b 가 "카드 이름도 일상어"라고
 * 명시했고 타로 어휘는 각주 층 전속(리추얼 v1.4 §2)이라 팩에만 남는 집필용 앵커다.
 * 404 graceful null(호출부가 `#/today` 로 되돌린다 — 막다른 길 0).
 * @param {string} locale
 * @returns {Promise<object|null>}
 */
export async function loadRitualPack(locale) {
  const pack = await loadPack(locale, 'ritual');
  return pack && Array.isArray(pack.cards) && pack.cards.length ? pack : null;
}
