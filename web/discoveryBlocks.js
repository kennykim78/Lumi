/**
 * CW-C W-B — 발견 경험 블록 **조립 계층**(C-2 왜? 접기 · C-6 내일 예고 · C-6 앵커).
 *
 * 3층 분리:
 *   `web/ui/discovery.js`   순수 DOM 부품(무엇을 보여줄지 모름 · 주입받은 문자열만 그린다)
 *   `web/reasonSource.js`   "어떤 근거였나" 판정(순수 · 결정론)
 *   **이 파일**              팩 픽 + i18n 라벨 + 슬롯 해소를 묶어 완성 블록을 낸다
 *
 * app.js(오늘·회사·친목·소개팅·그사람·보드 host)와 join.js(보드 guest)가 **같은 함수**를 부른다.
 * Tier1 6표면 × 3블록 = 18곳의 중복을 여기서 1곳으로 접는다(계획 §2-3).
 *
 * ── 제외(호출하지 않는 것이 계약) ───────────────────────────────────────
 * 유료 리포트(ui/ReportView.js)·리포트 아카이브·history-detail·people-detail·soft-lock.
 * 리포트는 ① 본문 15섹션 freeze ② 이미 유료 `reasons` 로 근거를 제공 ③ 과거 구매분 재열람에
 * "내일"을 붙이면 의미가 붕괴(계획 §2-2 R5). → 이 모듈은 리포트 경로에서 import 되지 않는다.
 *
 * 순수/결정론: 픽은 전부 격리 salt(`why:saw:` · `why:read:` · `why:only:` · `tomorrow:`)로 hashSeed 만 쓴다.
 * 저장·네트워크 0 · 엔진 호출은 순수 함수(dayElement) 1개.
 *
 * @module web/discoveryBlocks
 */

import { t } from './i18nClient.js';
import { hashSeed } from '../engine/seed.js';
import { dayElement } from '../engine/element.js';
import { buildWhyFold, buildTomorrowNote, buildRecentNote, applyAnchor } from './ui/discovery.js';
import { tomorrowOf } from './dateUtil.js';
import { flag, v2ArtFold } from './flags.js'; // 0148 조건 4: 표면 노출 스위치(코드 기본 true · 국가 설정이 끈다)

/** 슬롯 토큰 → 해소값 키(계획 §7 — 값의 유일 출처는 엔진 출력. 웹 파생 수식 금지). */
const SLOT_TOKENS = ['ELEMENT', 'HOUR', 'PERSONAL_DAY', 'ZODIAC', 'DIRECTION'];

/** 미해소 슬롯이 화면에 새는지 확인하는 정규식(테스트·런타임 가드 공용). */
export const UNRESOLVED_SLOT_RE = /\{[A-Z_]+\}/;

/**
 * 셀 텍스트의 사실 슬롯 해소. 값이 없는 슬롯이 남으면 **null**(호출부가 다음 셀로 넘어간다) —
 * 슬롯 문자열이 그대로 노출되는 것보다 다른 셀을 쓰는 편이 낫다(계획 §7).
 * @param {string} text 셀 텍스트
 * @param {Record<string,string|number|null|undefined>} slots 엔진 유래 값
 * @returns {string|null} 해소된 문장 또는 null(미해소 슬롯 잔존)
 */
export function fillSlots(text, slots = {}) {
  let out = typeof text === 'string' ? text : '';
  if (!out) return null;
  for (const key of SLOT_TOKENS) {
    if (!out.includes(`{${key}}`)) continue;
    const v = slots[key];
    if (v == null || v === '') return null;
    out = out.split(`{${key}}`).join(String(v));
  }
  return UNRESOLVED_SLOT_RE.test(out) ? null : out;
}

/**
 * 결정론 픽 + 슬롯 해소. 시드 인덱스에서 시작해 **해소 가능한 첫 셀**까지 앞으로 스캔한다
 * (같은 입력 = 같은 결과. 무작위 재시도 아님).
 * @param {Array<object|string>} pool 셀 풀
 * @param {number} seed hashSeed 값
 * @param {Record<string,any>} slots 슬롯 값
 * @returns {string} 해소된 문장(전부 실패 시 '')
 */
function pickResolved(pool, seed, slots) {
  const list = Array.isArray(pool) ? pool : [];
  if (!list.length) return '';
  const start = ((seed % list.length) + list.length) % list.length;
  for (let i = 0; i < list.length; i += 1) {
    const cell = list[(start + i) % list.length];
    const raw = typeof cell === 'string' ? cell : cell && cell.text;
    const filled = fillSlots(raw, slots);
    if (filled) return filled;
  }
  return '';
}

/**
 * 3층 "왜 오늘만" 풀 조회 — **`why` 가 아니라 형제 블록 `whyOnly` 에 산다.**
 *
 * ★위치가 규약이다(도구 파서를 먼저 읽고 정했다 · 「생성/도구가 읽는 파일」 규율 3).
 *
 *   ⚠️ **2026-08-10 사유 정정** — 처음 여기 적힌 근거는 "`whyVariantPools()` 가 `typeof [] === 'object'`
 *   라 배열도 변형으로 센다"였다. 그건 **도구 결함이었고 고쳤다**(`Array.isArray` 가드 ·
 *   `tools/reason-reach.test.mjs` 뮤테이션 잠금). 도구를 안 고치고 자료를 피한 자리였던 셈이다.
 *
 *   **그런데도 형제가 맞다 — 이제 사유는 설계상 층 구분이다.** `why.<source>` 의 값 자리는
 *   한 층('왜 이렇게 나왔나' 3줄) 안의 **역할 슬롯**(saw·read)과 그 변형(solo…)을 담는 자리다.
 *   3층은 역할 슬롯이 아니라 **다른 층**이고 자체 변형(`base`·`solo`)을 품어야 하므로 오브젝트다 →
 *   `why.<source>.only` 로 두면 가드 뒤에도 변형으로 잡혀 `only(saw 0·read 0)` 라는 **유령 변형**이
 *   재고표에 뜬다(형태 충돌이라 가드로 못 막는다). **층은 층끼리 형제로 둔다.**
 *   같은 판정이 `content/ko/discovery.json` `_comment` ⑨ 에도 있다(콘텐츠 쪽 SSOT).
 *
 * 폴백 계약(변형 풀과 동일): 풀 부재·빈 풀 → 빈 배열 → 호출부가 i18n 고정 문구로 떨어진다.
 * vi 는 빈 배열만 미러한다(미번역 스텁을 새 자리에 노출하지 않는다).
 *
 * @param {object|null} pack loadDiscoveryPack 결과
 * @param {string} source reason 소스
 * @param {string|null} variant 변형 이름(현재 'solo')
 * @returns {Array<object>} 셀 풀(없으면 빈 배열)
 */
function onlyPool(pack, source, variant) {
  const blk = pack && pack.whyOnly ? pack.whyOnly[source] : null;
  if (!blk) return [];
  const v = variant ? blk[variant] : null;
  if (Array.isArray(v) && v.length) return v;
  return Array.isArray(blk.base) ? blk.base : [];
}

/**
 * C-2 "왜 이렇게 나왔나요?" 접기(컴프 11c).
 *
 * 3줄 = 무엇을 봤나(팩 `why.<source>.saw`) / 어떻게 읽었나(`why.<source>.read`) /
 * 왜 오늘만(팩 `whyOnly.<source>` + 고정 종결구). **source 는 결과를 실제로 만든 근거**여야 한다 —
 * 판정은 reasonSource.js 소관이고 이 함수는 받은 source 로만 팩을 연다(자동 일치의 절반).
 *
 * 밀도(Kenny 확정 · 하이브리드): 결과 화면당 **히어로 문장 하단 1개**. fold 안의 근거성 카드
 * (사주·수비학·별자리)가 각자 접기를 갖는 건 별개로 허용 — 이 함수는 개수를 강제하지 않고,
 * 호출부(app.js)가 히어로 1곳에서만 부른다.
 *
 * ── `variant` (DW-2R R1 W3 C4 · 2026-08-10) ─────────────────────────────
 * base 풀은 **2인 표면 기준**으로 집필돼 있었다(`why.zodiac` 8셀 전량이 "두 사람" 서술).
 * L1 리드 엔진이 1d 히어로의 저자가 되면서 `zodiac`·`hour` 가 **처음으로 솔로 표면에 도달**한다
 * → 같은 근거 축(reason)을 유지한 채 **서술 주어만 다른 변형 풀**(`why.<source>.<variant>`)을 연다.
 *
 *   · `variant` 미전달 = **기존 경로 바이트 동일**(2인 3a/3c · 6f · 보드 3d 회귀 0). 시드 salt 는
 *     variant 를 타지 않는다 — base 픽이 절대 안 밀리게 하려면 salt 를 그대로 둬야 한다.
 *   · 변형 풀이 **없거나 비어 있으면 base 로 폴백한다. 이것은 조용한 폴백이 아니라 계약이다** —
 *     vi 는 변형 풀을 빈 배열로만 미러하고(미번역 스텁을 새 자리에 노출하지 않으려고) base 로
 *     떨어져 현행과 동일하게 동작해야 한다. 그래서 "키 부재"와 "빈 풀"을 같은 폴백으로 묶는다.
 *   · **변형 이름이 참인 표면에서만 넘긴다.** `hour.solo` 는 사주 리드가 히어로의 저자인 1d 전용이다
 *     (3b 회사·6f 그사람의 `hour` 는 타임라인 시간대에서 오므로 base 가 맞다 · 넘기면 거짓 귀속).
 *     이 조건은 **호출부 계약이라 이 모듈이 강제하지 못한다** — 못 보는 것을 여기 적어 둔다.
 *
 * @param {object} opts
 * @param {object|null} opts.pack loadDiscoveryPack 결과(404 → null → 블록 생략)
 * @param {string} opts.source reason 소스(GUIDE §6 10종)
 * @param {string} opts.seedKey 표면 고정 키(예 `${birth}:${date}:${situation}`) — 결정론 salt
 * @param {Record<string,any>} [opts.slots] 사실 슬롯 값(엔진 출력만)
 * @param {string|null} [opts.variant] 변형 풀 이름(현재 `'solo'`) — 미전달이면 base
 * @returns {HTMLElement|null} <details> 또는 null(팩·풀 부재 = graceful 생략)
 */
export function whyFoldFor({ pack, source, seedKey, slots = {}, variant = null } = {}) {
  /* ★★2026-09-02(지시 0148 조건 4ⓐ) — **표면에서 끄는 한 곳.** 여기 하나로 6 표면이 같이 사라진다
   *   (app.js 5 · join.js 1). ⛔**걷어내지 않았다** — 코드·콘텐츠(160셀)·테스트는 그대로 있고,
   *   되돌리기는 `locale/{kr,vn}/config.json` 의 `discoveryWhyEnabled` 를 true 로 되돌리는 것뿐이다.
   *   ⚠️코드 기본값은 여전히 true 라 **유닛은 이 게이트를 지나 그대로 돈다**(플래그 로드 전 = 기본값).
   *   끈 이유는 실측이다 — `_workspace/0148/slot-injection.txt`: why 풀 **160셀 중 슬롯 5셀(3.1%)** ·
   *   근거 소스 10 중 **8은 어떤 시드에서도 엔진 값을 못 보여 준다**(판 단위 주입률 7.5~12.5%).
   *   ★**근거를 대는 블록이 근거를 못 대고 있었다.** */
  if (!flag('discoveryWhyEnabled')) return null;
  const why = pack && pack.why ? pack.why[source] : null;
  if (!why) return null;
  // 변형 풀 → 없거나 비면 base(위 계약). 역할(saw/read)별로 따로 판정한다 —
  // 한쪽만 집필된 변형이 나머지 한 줄까지 지우지 않게.
  const poolFor = (role) => {
    const v = variant && why[variant] ? why[variant][role] : null;
    return Array.isArray(v) && v.length ? v : why[role];
  };
  const saw = pickResolved(poolFor('saw'), hashSeed(`why:saw:${source}:${seedKey}`), slots);
  const read = pickResolved(poolFor('read'), hashSeed(`why:read:${source}:${seedKey}`), slots);
  if (!saw && !read) return null; // 빈 풀(W0 스텁 상태) → 접기 자체를 만들지 않는다
  // 3층 = **소스별**. 고정 i18n 문구는 **폴백일 뿐**이다(팩 부재·vi 빈 미러).
  //   왜 고정 문장을 버렸나: 3층이 답하는 질문("왜 오늘만")의 답이 엔진마다 다르다.
  //   별자리·사주는 태어난 쪽이 **안 바뀌고** 오늘 날짜가 만나는 각도만 바뀌는데, 옛 고정 문구
  //   "이 배치는 날마다 달라져요" 는 그 표면에서 사실이 아니었다(§4-1). 중립 문장으로 바꿔도
  //   4엔진 중 어딘가에는 계속 어긋난다 — 층이 하나뿐인 게 원인이라 **구조로** 갈랐다.
  const only = pickResolved(onlyPool(pack, source, variant), hashSeed(`why:only:${source}:${seedKey}`), slots)
    || t('discovery.why.onlyToday');
  const fold = buildWhyFold({
    summaryLabel: t('discovery.why.summary'),
    source,
    rows: [
      { label: t('discovery.why.sawLabel'), text: saw },
      { label: t('discovery.why.readLabel'), text: read },
      { label: t('discovery.why.onlyLabel'), text: only },
    ],
    closing: t('discovery.why.closing'),
  });
  v2ArtFold(fold);
  return fold;
}

/**
 * C-6 내일 예고 1줄(컴프 11d) — 결과 최하단 마침표.
 *
 * **스포일러 금지가 계약이다**: 팩 `tomorrow.<element>` 셀은 방향 힌트(이어질 결/달라질 결)만
 * 담고 내일의 점수·등급·구체 사건을 담지 않는다. 기계 강제는 콘텐츠 스캔 테스트가 한다
 * (discoveryBlocks.test.js — 팩 전 셀에 숫자·등급·단정 표현이 없음을 단정).
 *
 * 방향 = **내일 날짜의 일간 오행**(engine/dayElement · 순수). 오늘 값이 아니라 내일 값이어야
 * "내일 예고"가 성립한다. 접두("오늘은 여기까지.")는 콘텐츠가 아니라 i18n — 셀에 넣으면
 * 풀이 커질 때 시작어 편중으로 골든 린트 L2 가 즉시 FAIL 난다(팩 _comment 규약 ②).
 *
 * @param {object} opts
 * @param {object|null} opts.pack loadDiscoveryPack 결과
 * @param {string} opts.date 오늘 'YYYY-MM-DD'
 * @returns {HTMLElement|null} 블록 또는 null(팩·풀 부재)
 */
export function tomorrowNoteFor({ pack, date } = {}) {
  if (!pack || !pack.tomorrow || !date) return null;
  const next = tomorrowOf(date);
  const element = dayElement(next);
  const hint = pickResolved(pack.tomorrow[element], hashSeed(`tomorrow:${element}:${next}`), {});
  if (!hint) return null;
  return buildTomorrowNote({ text: `${t('discovery.tomorrow.prefix')} ${hint}` });
}

/**
 * C-4 재계산 기억 1줄(지시서 v7 C-4) — "지난주보다 …".
 *
 * 추세 판정은 web/recentMemory.js 가 **과거 7일 재계산**으로 낸다(저장 0). 이 함수는 그 결과
 * (`trend`)로 팩 풀을 열어 문장 하나를 결정론으로 뽑는다. 판정과 문장이 분리돼 있어야
 * 콘텐츠를 늘려도 추세 자체는 흔들리지 않는다(점수는 콘텐츠 팩과 무관 · 계획 §4).
 *
 * ★ W-B 대비 승격: W-B 까지 `recent` 는 **팩이 스스로 선언한 라벨**일 뿐 뒷받침하는 계산이
 * 없었다(왜? 접기의 근거 후보로만 존재). 이제 실제 재계산 결과가 이 블록을 띄우고, 같은
 * 신호가 `soloReasonSource(recentTrend)` 로 흘러 접기의 근거로도 쓰인다 — 화면의 문장과
 * 근거가 **같은 계산**에서 나온다.
 *
 * @param {object} opts
 * @param {object|null} opts.pack loadDiscoveryPack 결과(404 → null → 블록 생략)
 * @param {string} opts.trend recentTrend().trend ('rising'|'steady'|'falling')
 * @param {string} opts.seedKey 표면 고정 키(`${birth}:${date}:${situation}`) — 결정론 salt
 * @returns {HTMLElement|null} 블록 또는 null(팩·풀·추세 부재 = graceful 생략)
 */
export function recentNoteFor({ pack, trend, seedKey, samples = 0 } = {}) {
  const pool = pack && pack.recent && trend ? pack.recent[trend] : null;
  if (!pool) return null;
  const text = pickResolved(pool, hashSeed(`recent:${trend}:${seedKey}`), {});
  if (!text) return null;
  return buildRecentNote({ text, trend, samples });
}

/**
 * C-6 앵커(컴프 11e · A안 in-place) — 결과 루트의 첫 `[data-anchor]` 문장을 종이 톤으로 강조하고
 * 위에 캡션을 얹는다. 문장 복제 0(§I-8 "화면이 기억시킬 한 줄"). 로그·계측 없음(지시 명시).
 *
 * 대상 지정은 각 바인드 모듈이 히어로에 `data-anchor="hero"` 1줄로 한다 — 모듈 레이아웃 diff 0.
 * 모임 보드(3d)는 **미적용**(Kenny 확정): N인 조합 결과엔 "나의 한 줄"이 성립하지 않는다.
 *
 * @param {HTMLElement|null} root 결과 모듈 루트
 * @returns {{target:HTMLElement, captionPlaced:boolean}|null} applyAnchor 결과
 */
export function anchorIn(root) {
  return applyAnchor(root, { caption: t('discovery.anchor.caption') });
}

export default { fillSlots, whyFoldFor, tomorrowNoteFor, recentNoteFor, anchorIn, UNRESOLVED_SLOT_RE };
