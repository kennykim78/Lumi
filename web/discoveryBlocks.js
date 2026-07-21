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
 * 순수/결정론: 픽은 전부 격리 salt(`why:saw:` · `why:read:` · `tomorrow:`)로 hashSeed 만 쓴다.
 * 저장·네트워크 0 · 엔진 호출은 순수 함수(dayElement) 1개.
 *
 * @module web/discoveryBlocks
 */

import { t } from './i18nClient.js';
import { hashSeed } from '../engine/seed.js';
import { dayElement } from '../engine/element.js';
import { buildWhyFold, buildTomorrowNote, buildRecentNote, applyAnchor } from './ui/discovery.js';
import { tomorrowOf } from './dateUtil.js';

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
 * C-2 "왜 이렇게 나왔나요?" 접기(컴프 11c).
 *
 * 3줄 = 무엇을 봤나(팩 `why.<source>.saw`) / 어떻게 읽었나(`why.<source>.read`) /
 * 왜 오늘만(i18n 고정 문구 + 종결구). **source 는 결과를 실제로 만든 근거**여야 한다 —
 * 판정은 reasonSource.js 소관이고 이 함수는 받은 source 로만 팩을 연다(자동 일치의 절반).
 *
 * 밀도(Kenny 확정 · 하이브리드): 결과 화면당 **히어로 문장 하단 1개**. fold 안의 근거성 카드
 * (사주·수비학·별자리)가 각자 접기를 갖는 건 별개로 허용 — 이 함수는 개수를 강제하지 않고,
 * 호출부(app.js)가 히어로 1곳에서만 부른다.
 *
 * @param {object} opts
 * @param {object|null} opts.pack loadDiscoveryPack 결과(404 → null → 블록 생략)
 * @param {string} opts.source reason 소스(GUIDE §6 10종)
 * @param {string} opts.seedKey 표면 고정 키(예 `${birth}:${date}:${situation}`) — 결정론 salt
 * @param {Record<string,any>} [opts.slots] 사실 슬롯 값(엔진 출력만)
 * @returns {HTMLElement|null} <details> 또는 null(팩·풀 부재 = graceful 생략)
 */
export function whyFoldFor({ pack, source, seedKey, slots = {} } = {}) {
  const why = pack && pack.why ? pack.why[source] : null;
  if (!why) return null;
  const saw = pickResolved(why.saw, hashSeed(`why:saw:${source}:${seedKey}`), slots);
  const read = pickResolved(why.read, hashSeed(`why:read:${source}:${seedKey}`), slots);
  if (!saw && !read) return null; // 빈 풀(W0 스텁 상태) → 접기 자체를 만들지 않는다
  return buildWhyFold({
    summaryLabel: t('discovery.why.summary'),
    source,
    rows: [
      { label: t('discovery.why.sawLabel'), text: saw },
      { label: t('discovery.why.readLabel'), text: read },
      { label: t('discovery.why.onlyLabel'), text: t('discovery.why.onlyToday') },
    ],
    closing: t('discovery.why.closing'),
  });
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
