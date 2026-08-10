/**
 * L1 **리드 엔진 로테이션** — "오늘은 누가 먼저 말을 걸었나" (DW-2R R1 · 2026-08-09 신설).
 *
 * 동결 근거: `.Lumi_doc/lumi-ritual-design-v1.md` §L1 · 워크오더 DW-2R R1.
 *
 * ★**리드는 표시가 아니라 결과의 출처다.** 동결 문서 143행 — "L1 도입은 **히어로 관찰문의
 *   소스 변경**"(A1급 고지 · D-4 수용). 그래서 리드 엔진이 그날 히어로 관찰문의 저자이고,
 *   `web/reasonSource.js` 의 셀 역인덱스가 같은 엔진을 가리킨다(배지 ↔ 이유 일치).
 *
 * ★**4엔진이다(카드 제외).** 수비학·사주·별자리·오행. `카드(타로)` 는 **보류(계약 충돌)** —
 *   타로는 시드 기반 뽑기라 "이 카드가 나왔으니 이런 날"이 **거짓 인과**이고,
 *   `REASON_SOURCES` 10종에 tarot 이 없는 것은 누락이 아니라 결정이다(`web/reasonSource.js:31`).
 *   컴프 `13d` 도 스스로 4종으로 줄였다(490행 "카드는 뽑기라 인과가 없어 제외(4종)").
 *   **배지 컴포넌트는 N종을 받는다** — 보류가 풀리면 이 배열만 늘린다.
 *
 * ★**규칙 기반이지 hash 픽이 아니다.** 순수 hash 에 인과 설명을 붙이면 지어낸 이유가 된다.
 *   그래서 선택 자체를 규칙으로 만들고, **무규칙일에만** 타이브레이크를 쓴다.
 *   무규칙일의 이유 문장은 인과 주장 금지 → **엔진 정체성 문장**으로 폴백한다(정직성 계약).
 *
 * ⚠️ **이 모듈이 못 보는 것(관측 범위):**
 *   · **절기 경계는 판정하지 않는다** — 절기표가 프로젝트에 없다. 지어내지 않고 규칙에서 뺐다
 *     (`RULES` 에 없다 = 발동 0). 절기표가 생기면 규칙 하나를 추가한다.
 *   · **연출 리듬(7일 연속 방문 마일스톤)은 여기 없다.** 순수 (birth,date) 함수가 깨지므로
 *     동결 문서가 **표시 계층 오버라이드로 격리**하라고 정했다(§L1 격리 조건). 이 모듈은 순수하다.
 *   · **개인일수에 마스터는 없다** — `personalDayNumber` 는 `reduceToOne` 이라 1..9 다
 *     (`lifePathNumber` 만 11/22 를 보존한다). 그래서 "마스터/전환일" 중 **전환일만** 규칙이 된다.
 *
 * 순수 · rng 0 · DOM/저장/네트워크 0 · 한글 리터럴 0(문장은 콘텐츠 팩 소관).
 * @module engine/lead
 */
import { hashSeed } from './seed.js';
import { dayElement } from './element.js';
import { sajuProfile } from './saju.js';
import { personalDayNumber } from './numerology.js';

/** 리드 후보 — **순서가 곧 타이브레이크 순서**다(결정론). 카드는 보류라 없다. */
export const LEAD_ENGINES = Object.freeze(['numerology', 'saju', 'starsign', 'element']);

/** 개인일수 전환일 — 주기의 시작(1)과 마무리(9). 마스터는 personalDay 에 존재하지 않는다. */
export const PERSONAL_DAY_PIVOTS = Object.freeze([1, 9]);

const iso = (d) => (typeof d === 'string' ? d : '');
const parts = (d) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso(d));
  return m ? { y: +m[1], m: +m[2], d: +m[3] } : null;
};

/** 생일까지 남은 일수(연도 무시 · 0..182) — 윤년 경계는 ±1일 오차를 허용한다(규칙 창이 ±7이라 무해). */
function daysToBirthday(birth, date) {
  const b = parts(birth); const t = parts(date);
  if (!b || !t) return null;
  const at = (y) => Date.UTC(y, b.m - 1, b.d);
  const now = Date.UTC(t.y, t.m - 1, t.d);
  const cand = [at(t.y - 1), at(t.y), at(t.y + 1)];
  return Math.min(...cand.map((c) => Math.abs(Math.round((c - now) / 86400000))));
}

/**
 * 규칙표 — **전부 (birth, date) 만의 함수다.** 사용 기록·난수 0.
 * `when` 이 참이면 그 엔진이 리드가 된다. **위에서부터** 첫 매치가 이긴다(결정론 · 동점 없음).
 */
export const RULES = Object.freeze([
  { id: 'monthStart', engine: 'numerology', when: (b, d) => { const p = parts(d); return !!p && p.d <= 3; } },
  { id: 'birthdayNear', engine: 'saju', when: (b, d) => { const n = daysToBirthday(b, d); return n != null && n <= 7; } },
  { id: 'personalDayPivot', engine: 'numerology', when: (b, d) => PERSONAL_DAY_PIVOTS.includes(personalDayNumber(b, d)) },
  { id: 'weekend', engine: 'starsign', when: (b, d) => { const p = parts(d); if (!p) return false; const w = new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay(); return w === 0 || w === 6; } },
  // 일진 오행 **강일** = 그날의 오행이 이 사람 사주에서 가장 강한 오행과 겹치는 날.
  // (절기 경계는 표가 없어 판정하지 않는다 — 헤더 참조.)
  { id: 'elementStrong', engine: 'element', when: (b, d) => { try { return sajuProfile(b).dominant === dayElement(d); } catch { return false; } } },
]);

/**
 * 그날의 리드 엔진.
 * @param {string} birth `YYYY-MM-DD`
 * @param {string} date  `YYYY-MM-DD`
 * @returns {{engine:string, rule:string|null}} `rule=null` = 무규칙일(타이브레이크) → 이유는 정체성 폴백
 */
export function leadEngine(birth, date) {
  for (const r of RULES) {
    let hit = false;
    try { hit = !!r.when(birth, date); } catch { hit = false; }
    if (hit) return { engine: r.engine, rule: r.id };
  }
  const i = hashSeed(`${iso(birth)}:${iso(date)}:lead`) % LEAD_ENGINES.length;
  return { engine: LEAD_ENGINES[i], rule: null };
}

/** 어느 규칙들이 발동했는가(진단·시뮬레이션용 · 픽에는 첫 매치만 쓴다). */
export function firedRules(birth, date) {
  return RULES.filter((r) => { try { return !!r.when(birth, date); } catch { return false; } }).map((r) => r.id);
}

export default { LEAD_ENGINES, RULES, PERSONAL_DAY_PIVOTS, leadEngine, firedRules };
