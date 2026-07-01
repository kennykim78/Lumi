/**
 * LUMI — 콘텐츠 팩 로더 (빌드리스 ESM)
 *
 * content/{locale}/{domain}.json 을 fetch. i18nClient 와 동일한 import.meta.url 규약
 * (문서 위치/깊이 무관 · document root = repo 루트 전제, lumi-plan-v2 §1.3 / B1 gap#1).
 *
 * 불변: 엔진(board.js·relationship.js)은 pack 부재 시 카드 skip 으로 graceful 동작하므로,
 * 로더도 404/네트워크 실패 시 throw 하지 않고 null 을 반환한다(호출부가 skip/폴백).
 *
 * @module web/contentClient
 */

/** 동일 (locale,domain) 재요청 방지용 인메모리 캐시(Promise 캐시). */
const _packs = new Map();

/**
 * 단일 도메인 콘텐츠 팩 로드.
 * @param {string} locale 콘텐츠 로케일('ko' | 'vi' …)
 * @param {string} domain 도메인('chemistry' | 'relationship' | 'party' …)
 * @returns {Promise<object|array|null>} 파싱된 JSON, 실패 시 null(throw 금지)
 */
export function loadPack(locale, domain) {
  const cacheKey = `${locale}/${domain}`;
  if (_packs.has(cacheKey)) return _packs.get(cacheKey);

  const p = _fetchPack(locale, domain);
  _packs.set(cacheKey, p);
  return p;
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
 * 실제 fetch — 이 모듈(/web/contentClient.js) 기준 상대 해석 → /content/{locale}/{domain}.json.
 * 실패는 전부 null(로그/throw 없음: 콘솔 에러 루프 방지, edit-guard console.log 금지).
 * @param {string} locale 로케일
 * @param {string} domain 도메인
 * @returns {Promise<object|array|null>}
 */
async function _fetchPack(locale, domain) {
  try {
    const url = new URL(`../content/${locale}/${domain}.json`, import.meta.url);
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) return null; // 404 등 → graceful null
    return await res.json();
  } catch {
    return null; // 네트워크/파싱 실패 → graceful null
  }
}

/**
 * 캐시 무효화(테스트/로케일 전환용).
 * @param {string} [locale] 지정 시 해당 로케일 항목만
 */
export function clearPackCache(locale) {
  if (locale === undefined) {
    _packs.clear();
    return;
  }
  for (const key of [..._packs.keys()]) {
    if (key.startsWith(`${locale}/`)) _packs.delete(key);
  }
}
