/**
 * L1 **리드 엔진 배지 / 풀 칩** — DW-2R R1 W3 C2 (컴프 `13d`).
 *
 * ── 왜 컴포넌트가 하나인가 ───────────────────────────────────────────────
 * 워크오더 `.Lumi_doc/lumi-workorder-dw2r.md:155-156` 실측:
 *   > **히어로 배지 ↔ 풀 칩의 유일한 차이 = `letter-spacing:.02em`**(히어로에만). 그 외 바이트 동일.
 *   > → **같은 컴포넌트 + `emphasis` 플래그**로 구현한다. **별도 컴포넌트를 만들지 마라.**
 * 그래서 `emphasis` 는 프리젠테이션 플래그 하나이고, 그 플래그가 CSS 속성 선택자
 * `.lead-badge[data-emphasis="true"]` 하나만 켠다(선례: `.saju-compare__chip[data-emphasis]`
 * `public/assets/base.css:2764`).
 *
 * ── 왜 N 종을 받는가 ─────────────────────────────────────────────────────
 * 지금 리드 후보는 4종(`engine/lead.js:37 LEAD_ENGINES`)이고 **카드(타로)는 보류**다
 * (`engine/lead.js:10-14` · 컴프 490행 "카드는 뽑기라 인과가 없어 제외(4종)").
 * 보류가 풀리면 **호출부 배열 1줄 + CSS 1블록**만 늘어야 한다 → 이 모듈은 엔진 목록을
 * **하드코딩하지 않는다**(호출부가 `LEAD_ENGINES` 를 넘긴다).
 *
 * ── 색은 CSS 클래스가 가져간다(문자열 조립 금지) ─────────────────────────
 * `tools/token-usage.mjs:8-9` 는 `var(--x)` **문자열 일치**만 본다. 그래서
 * `style="color:var(--engine-${engine}-fg)"` 로 조립하면 8종이 **영원히 미소비**로 잡힌다.
 * → 여기서는 `data-engine` 속성만 찍고, 색은 `base.css` 의 리터럴 4블록이 건다.
 * `--element-*` 참조는 **양방향 금지**(워크오더 :169-170) — 기계 강제는
 * `.claude/skills/lumi-qa/token-role-lint.mjs` 의 `badge scope` 소비 축.
 *
 * ── 반환이 DOM 노드가 아니라 HTML 문자열인 이유 ───────────────────────────
 * 소비처 `web/screens/today.js` 가 innerHTML 템플릿 모듈이다(`container.innerHTML = todayHtml(ctx)`).
 * 노드를 돌려주면 마운트 후 주입이 필요해 컴프 순서 보장이 약해진다.
 * → `web/ui/discovery.js` 계열(DOM 노드 반환)과 **규약이 갈리는 점을 여기 명시**한다.
 *
 * 노출 문자열 0(불변 #2 · 라벨·템플릿은 전부 주입) · 순수(DOM/저장/네트워크/난수 0).
 * @module web/ui/leadBadge
 */
import { applyLocaleText } from '../localeText.js';

/** 칩 본체 클래스(호출부·테스트가 문자열을 다시 쓰지 않게 export). */
export const LEAD_BADGE_CLASS = 'lead-badge';
/** 풀(후보 전체) 칩 행 클래스. */
export const LEAD_POOL_CHIPS_CLASS = 'lead-pool__chips';

/**
 * 엔진 → i18n **전체 키** 정적 맵.
 *
 * `t('badge.engine.' + engine)` 로 조립하지 않는 이유: 계약 검증기(`lumi-contract`)가
 * 동적 접두를 정적으로 못 풀어 신규 키가 `unused` 로 새거나 `used-undefined` 아티팩트가 된다.
 * 선례 = `web/localeText.js:56 ELEMENT_DIR_KEY`("정적 매핑 — 동적 접두 아티팩트 회피").
 *
 * 키 네임스페이스가 `badge.*` 인 근거: golden-lint L7 이 `^(badge|card)\.` 를 제목층으로 보고
 * (`golden-lint.mjs:238 L7_TITLE_PATH`), `badge.*` 는 형제 정통 어휘 점유율로 이미
 * **근거층 네임스페이스 면제**를 받고 있다(실측 `--l7`: element · sign · birth.weekday ·
 * badge.zodiac · badge · badge.element). 엔진 표시명은 각주(근거) 층 어휘다(Brand Bible §4).
 * @type {Readonly<Record<string,string>>}
 */
export const LEAD_ENGINE_LABEL_KEY = Object.freeze({
  saju: 'badge.engine.saju',
  numerology: 'badge.engine.numerology',
  starsign: 'badge.engine.starsign',
  element: 'badge.engine.element',
});

/** 배지 접미 템플릿 키(`"{JOSA} 먼저"`) · 풀 캡션 키 — 호출부가 문자열을 다시 쓰지 않게. */
export const LEAD_BADGE_SUFFIX_KEY = 'signal.lead.badgeSuffix';
export const LEAD_POOL_CAPTION_KEY = 'signal.lead.poolCaption';

/** 이유 1줄 안의 엔진 표시명 자리(`content/{ko,vi}/lead.json line.context`). */
export const ENGINE_SLOT = '{ENGINE}';
/** 받침 판정용 조사쌍 마커 — 해소는 `locale/ko/particles.js` 가 한다(신규 로직 0). */
const JOSA_MARKER = '이/가';

/** HTML 이스케이프(라벨은 콘텐츠/i18n 에서 오는 임의 문자열이다). 선례: `web/ui/charts.js:22`. */
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

/**
 * 칩 1개(히어로 배지 = 풀 칩 = 같은 마크업).
 *
 * @param {{engine:string, label:string, emphasis?:boolean}} o
 *   `engine` = `LEAD_ENGINES` 의 값(색을 거는 CSS 선택자 키) · `label` = 표시명(주입) ·
 *   `emphasis` = 히어로 배지만 true(`letter-spacing:.02em`).
 * @returns {string} HTML
 * @throws {TypeError} `engine` 이 비면 던진다 — 색 블록이 없는 칩은 **조용히 무채색으로**
 *   렌더돼 "배선했는데 안 보이는" 오답이 된다(추측 폴백 금지). 값은 코드 상수에서만 온다.
 */
export function leadBadgeHtml({ engine, label, emphasis = false } = {}) {
  const e = typeof engine === 'string' ? engine.trim() : '';
  if (!e) throw new TypeError('leadBadgeHtml: engine 이 필요하다(색 블록 없는 칩은 조용한 오답이다)');
  return `<span class="${LEAD_BADGE_CLASS}" data-engine="${esc(e)}"${emphasis ? ' data-emphasis="true"' : ''}>`
    + `<span class="${LEAD_BADGE_CLASS}__dot" aria-hidden="true"></span>${esc(label)}</span>`;
}

/**
 * 풀(후보 전체) 칩 행 — **활성 표시 없음**이 사양이다.
 * 컴프 확정 1번(워크오더 :151): "풀 = 후보 전체(정적) · 활성 표시 없음. 히어로와 풀에 같은 엔진이
 * **둘 다** 나오는 **중복이 사양**이다 — 활성을 풀에서 빼지 마라."
 * 캡션·`border-top` 섹션 래퍼는 화면 레이아웃이라 호출부(1d) 소관이다.
 *
 * @param {Array<{engine:string,label:string}>} list N 종(호출부가 `LEAD_ENGINES` 순서로 넘긴다)
 * @returns {string} HTML
 */
export function leadBadgePoolHtml(list) {
  const items = Array.isArray(list) ? list : [];
  return `<div class="${LEAD_POOL_CHIPS_CLASS}">`
    + items.map((x) => leadBadgeHtml({ engine: x && x.engine, label: x && x.label })).join('')
    + '</div>';
}

/**
 * 라벨 뒤에 붙을 주격 조사만 뽑는다 — **칩과 접미가 다른 span 이라** 마커가 한 문자열에 없다.
 *
 * `locale/ko/particles.js:48 MARKER_RE` 는 마커 **바로 앞 한 글자**를 캡처한다. 접미 텍스트만으로는
 * 받침을 알 수 없다 → 라벨 + 마커를 **한 문자열로 붙여 해소한 뒤 라벨 길이만큼 잘라 낸다.**
 * `resolveParticles` 는 `prev + 마커(4자)` 를 `prev + 조사(2자)` 로 치환하므로 반환값의
 * `label.length` 이후가 정확히 조사다. **신규 받침 로직 0**(불변 · 워크오더 :163).
 *
 * 해소가 안 되면(= ko 가 아니거나 라벨이 비어 앞 글자가 없으면) **빈 문자열**을 돌려준다.
 * @param {string} label 엔진 표시명
 * @param {string} locale 콘텐츠 로케일
 * @returns {string} `'가'` | `'이'` | `''`
 */
export function engineJosa(label, locale) {
  const l = String(label == null ? '' : label);
  if (!l) return '';
  const raw = l + JOSA_MARKER;
  const resolved = applyLocaleText(raw, locale);
  return resolved === raw ? '' : resolved.slice(l.length);
}

/**
 * 배지 접미("가 먼저" / "이 먼저" / vi "nói trước").
 *
 * ★**i18n 값에 `{JOSA}` 슬롯을 두지 않는다**(2026-08-10 실측으로 되돌린 설계).
 *   `"{JOSA} 먼저"` 는 **선행 슬롯 + 2글자 리터럴** 형태라, 앵커 매처
 *   (`tools/comp-block-coverage.mjs:192 templateKeys` — 슬롯을 `.+` 로 풀고 리터럴 2자 이상이면
 *   템플릿으로 인정)가 컴프 앵커 `"오늘은 먼저"`(3c)를 **이 키의 정확 일치로 오분류**했다
 *   (정규화 4→3 · 정확 301→302 실측). 조사는 한 글자짜리 형태소지 문구가 아니다 —
 *   i18n 에는 **접미어만** 두고 조사는 여기서 앞에 붙인다.
 *   ⚠️ "조사 + 공백 + 접미" 어순은 ko 규칙이지만 `engineJosa` 가 ko 에서만 값을 내므로
 *   다른 로케일은 접미 원문 그대로 통과한다(vi 오염 0).
 *
 * @param {{label:string, template:string, locale:string}} o `template` = t('signal.lead.badgeSuffix')
 * @returns {string} 표시용 접미 텍스트(HTML 아님 — 호출부가 esc 한다)
 */
export function leadBadgeSuffix({ label, template, locale } = {}) {
  const tpl = String(template == null ? '' : template);
  const josa = engineJosa(label, locale);
  return josa ? `${josa} ${tpl}` : tpl;
}

/**
 * 이유 1줄의 `{ENGINE}` 슬롯 해소 + 조사 해소(순서 고정 — 라벨을 넣어 **받침을 확정한 뒤** 조사).
 * `web/localeText.js:107 applyReportText`(슬롯 → 조사) 와 같은 순서 규약이다.
 *
 * `{ENGINE}` 은 값이 아니라 **표시 라벨**이라 부재해도 셀을 버리지 않는다
 * (`web/discoveryBlocks.js fillSlots` 의 SLOT_TOKENS 계열과 다른 취급 — 여기 적어 둔다).
 *
 * @param {string} text 콘텐츠 셀(`"{ENGINE}이/가 본 것 …"`)
 * @param {string} label 엔진 표시명
 * @param {string} locale 콘텐츠 로케일
 * @returns {string}
 */
export function fillEngineName(text, label, locale) {
  if (text == null) return text;
  const filled = String(text).split(ENGINE_SLOT).join(String(label == null ? '' : label));
  return applyLocaleText(filled, locale);
}

export default {
  LEAD_BADGE_CLASS,
  LEAD_POOL_CHIPS_CLASS,
  LEAD_ENGINE_LABEL_KEY,
  LEAD_BADGE_SUFFIX_KEY,
  LEAD_POOL_CAPTION_KEY,
  engineJosa,
  leadBadgeHtml,
  leadBadgePoolHtml,
  leadBadgeSuffix,
  fillEngineName,
};
