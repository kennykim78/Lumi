/**
 * L1 **리드 블록 데이터 조립** — DW-2R R1 W3 C3 (컴프 `13d` → 오늘 1d).
 *
 * 3층 분리(선례 `web/discoveryBlocks.js:3-7`):
 *   `engine/lead.js`        그날의 리드 엔진 판정(순수 · 국가/로케일 무관 · 문장 0)
 *   `web/ui/leadBadge.js`   칩 마크업 · 조사 해소(문자열 → HTML)
 *   **이 파일**              팩 픽 + i18n 라벨 + 슬롯/조사 해소를 묶어 **데이터 하나**로 낸다
 *
 * ── 왜 데이터만 내는가 ───────────────────────────────────────────────────
 * 소비처(`web/screens/today.js`)가 innerHTML 템플릿 모듈이다. DOM 노드를 만들어 주면
 * 마운트 후 주입이 되어 컴프 순서(배지 → 이유 → 히어로 → 본문) 보장이 약해진다.
 * → 여기서는 **문자열 필드만** 돌려주고 마크업은 바인드 모듈이 소유한다.
 *
 * ── 순수성 ───────────────────────────────────────────────────────────────
 * DOM/저장/네트워크/난수 0. 엔진 호출은 순수 3개(`leadEngine`·`hashSeed`·`withSituation`).
 * `getSelfBirthHour()` 같은 **저장소 읽기는 호출부(app.js)가 하고 boolean 으로 주입**한다
 * (`hasHour`) — 생시 값 자체는 이 모듈에 들어오지 않는다(로컬 전용 PII · 시드 미진입).
 * 노출 문자열 0(불변 #2 · 라벨은 `t` 주입).
 *
 * ── 시드 salt (격자 · 기존 rand 스트림 **미소비**) ────────────────────────
 *   hero        `lead:hero:<engine>:<birth>:<date>`
 *   line rule   `lead:line:rule:<ruleId>:<birth>:<date>`
 *   line ident  `lead:line:identity:<engine>:<birth>:<date>`
 *   line ctx    `lead:line:context:<engine>:<birth>:<date>`
 * 전부 `withSituation`(`engine/seed.js:73` · P10 불변 #3 helper)을 통과시킨다 — ad-hoc 문자열
 * 결합 금지. 무상황이면 접미가 붙지 않아 salt 가 바이트 동일이다.
 * **접두 `lead:` 네임스페이스는 신규다**(grep 실측 2026-08-10: `engine/lead.js:84` 의
 * `${birth}:${date}:lead` 는 **접미** — 충돌 0).
 *
 * ★ 왜 상황을 salt 에 넣는가: `leadEngine` 은 (birth,date) 만의 함수라 **배지는 칩과 무관하게
 *   고정**된다. salt 에 상황이 없으면 Context 칩을 바꿔도 히어로 h1 이 그대로여서 화면 최상단이
 *   안 움직인다(죽은 컨트롤로 보인다). 배지=고정 / 문장=칩 따라 변화가 `line.context` 카피
 *   ("그 안에서 고른 상황에 맞춰")와 정확히 맞는다.
 *
 * ── 이 모듈이 **안 보는 것** ─────────────────────────────────────────────
 *   · 렌더된 DOM(Playwright 소관) · 문장의 **의미**가 그날 규칙과 맞는지(사람/골든 린트 소관).
 *   · `hasHour` 를 호출부가 정말 `typeof … === 'number'` 로 넘겼는지 — boolean 만 받는다.
 *
 * @module web/leadBlock
 */
import { leadEngine, LEAD_ENGINES } from '../engine/lead.js';
import { hashSeed, withSituation } from '../engine/seed.js';
import { LEAD_REASON } from './reasonSource.js';
import {
  LEAD_ENGINE_LABEL_KEY,
  LEAD_BADGE_SUFFIX_KEY,
  LEAD_POOL_CAPTION_KEY,
  leadBadgeSuffix,
  fillEngineName,
} from './ui/leadBadge.js';

/** 결정론 픽 — `seed % pool.length`. 빈 풀이면 null(호출부가 블록을 생략한다). */
function pick(pool, seed) {
  const list = Array.isArray(pool) ? pool : [];
  if (!list.length) return null;
  return list[((seed % list.length) + list.length) % list.length];
}

/**
 * 히어로 셀 전량을 **평평하게** 편다 — `buildCellReasonIndex`(`web/reasonSource.js:88`)가
 * 이미 셀 배열 shape 를 받으므로 `reasonSource.js` 는 **코드 변경 0**이다(인덱스 입력만 갈아 낀다).
 * @param {object|null} pack lead 팩
 * @param {string[]} [engines] 리드 후보(기본 LEAD_ENGINES)
 * @returns {Array<object>} 셀 배열(`{id,text,reason,…}`)
 */
export function leadHeroCells(pack, engines = LEAD_ENGINES) {
  const hero = pack && pack.hero ? pack.hero : null;
  if (!hero) return [];
  const out = [];
  for (const e of engines) {
    const cells = hero[e];
    if (Array.isArray(cells)) for (const c of cells) if (c && typeof c === 'object') out.push(c);
  }
  return out;
}

/**
 * 이유 1줄 풀 선택 — **분기와 salt 를 같이 돌려준다**(둘이 어긋나면 같은 인덱스가 다른 풀에
 * 재사용되는 착시가 생긴다).
 *
 * ★ **C5-b 생시 조건 풀**: 무규칙일(identity) 분기에서만 `line.identityHour[engine]` 을 base
 *   **뒤에 append** 한다(풀 5→6). 조건은 `hasHour`(= 호출부가 `getSelfBirthHour()` 가 **정수
 *   0..23** 일 때만 true 로 준다). `'unknown'`·`null` 은 append 하지 않는다.
 *   근거: `sajuProfile` 은 생시가 없으면 시주를 아예 안 더하고(`engine/saju.js:69` 3주 폴백),
 *   `engine/lead.js:69` 도 hour 없이 부른다 → 미입력자에게 "시각까지 알면…" 은 **쓰지 않은
 *   입력을 이유 자리에 놓는 것**이다(§1-2 · `content/ko/lead.json line.identityHour._comment`).
 *   ⚠️ 길이가 5↔6 으로 흔들리므로 **같은 날 생시를 넣으면 이유 문장이 바뀐다**(A1 형태 ·
 *   "기존 문장 보존"이라고 적지 마라). 값은 salt 에 넣지 않는다(생시 시드 미진입).
 *
 * @param {object} pack lead 팩
 * @param {{engine:string, rule:string|null, birth:string, date:string, hasContext:boolean, hasHour:boolean}} o
 * @returns {{pool:Array<string>, salt:string, kind:'context'|'rule'|'identity'}}
 */
export function reasonLinePool(pack, { engine, rule, birth, date, hasContext, hasHour }) {
  const line = (pack && pack.line) || {};
  if (hasContext) {
    const pool = (line.context && line.context[engine]) || [];
    return { pool, salt: `lead:line:context:${engine}:${birth}:${date}`, kind: 'context' };
  }
  if (rule && line.rule && Array.isArray(line.rule[rule]) && line.rule[rule].length) {
    return { pool: line.rule[rule], salt: `lead:line:rule:${rule}:${birth}:${date}`, kind: 'rule' };
  }
  const base = (line.identity && line.identity[engine]) || [];
  const extra = hasHour && line.identityHour && Array.isArray(line.identityHour[engine])
    ? line.identityHour[engine]
    : [];
  const pool = extra.length ? base.concat(extra) : base;
  return { pool, salt: `lead:line:identity:${engine}:${birth}:${date}`, kind: 'identity' };
}

/**
 * 오늘 1d 리드 블록 데이터.
 *
 * ★**1d 전속이다.** 회사 3b 는 배지가 없으므로 리드 근거로 설명하면 컴프 13d 충돌 ①
 * (배지 ↔ 이유 어긋남)의 재발이다(워크오더 2026-08-10 정정). 호출부가 today 분기 안에서만 부른다.
 *
 * @param {object} o
 * @param {object|null} o.pack loadLeadPack 결과(404 → null → 이 함수가 null 반환 → 블록 생략)
 * @param {string} o.birth `YYYY-MM-DD`
 * @param {string} o.date  `YYYY-MM-DD`
 * @param {string} [o.situation] 실효 상황(칩 반영) — salt 접미(무상황이면 레거시 바이트 동일)
 * @param {boolean} [o.hasContext] Context 칩이 선택돼 결과에 반영됐는가
 * @param {boolean} [o.hasHour] 생시가 **정수 0..23** 으로 저장돼 있는가(값 아님 · 존재 여부만)
 * @param {string} [o.locale] 콘텐츠 로케일(조사 해소는 ko 에서만 값이 난다)
 * @param {(key:string)=>string} o.t i18n 조회(주입 — 이 모듈에 문자열 0)
 * @param {string[]} [o.engines] 리드 후보(기본 LEAD_ENGINES · 카드 보류가 풀리면 여기만 는다)
 * @returns {{engine:string, rule:string|null, reason:string, heroText:string, badgeLabel:string,
 *            badgeSuffix:string, reasonLine:string, poolCaption:string,
 *            pool:Array<{engine:string,label:string}>}|null}
 */
export function buildLead({
  pack,
  birth,
  date,
  situation = '',
  hasContext = false,
  hasHour = false,
  locale = 'ko',
  t,
  engines = LEAD_ENGINES,
} = {}) {
  if (!pack || !pack.hero || !birth || !date || typeof t !== 'function') return null;
  const { engine, rule } = leadEngine(birth, date);
  const heroCell = pick(pack.hero[engine], hashSeed(withSituation(`lead:hero:${engine}:${birth}:${date}`, situation)));
  const heroText = heroCell && typeof heroCell === 'object' ? String(heroCell.text || '') : '';
  if (!heroText) return null; // 그 엔진 풀이 비면 히어로를 바꾸지 않는다(기존 총운 유지)

  const labelKey = LEAD_ENGINE_LABEL_KEY[engine];
  const badgeLabel = labelKey ? t(labelKey) : '';
  const { pool: linePool, salt } = reasonLinePool(pack, { engine, rule, birth, date, hasContext, hasHour });
  const rawLine = pick(linePool, hashSeed(withSituation(salt, situation)));
  const reasonLine = rawLine ? fillEngineName(String(rawLine), badgeLabel, locale) : '';

  return {
    engine,
    rule,
    // 배지(리드 엔진) ↔ "왜?" 접기(reason) 가 같은 엔진을 가리키게 하는 SSOT(web/reasonSource.js:56).
    reason: LEAD_REASON[engine],
    heroText,
    badgeLabel,
    badgeSuffix: leadBadgeSuffix({ label: badgeLabel, template: t(LEAD_BADGE_SUFFIX_KEY), locale }),
    reasonLine,
    poolCaption: t(LEAD_POOL_CAPTION_KEY),
    // 풀 = **후보 전체(정적) · 활성 표시 없음**(컴프 확정 1 · 워크오더 :151).
    // 히어로 배지와 같은 엔진이 풀에도 나오는 **중복이 사양**이다 — 활성을 빼지 마라.
    pool: engines.map((e) => ({ engine: e, label: LEAD_ENGINE_LABEL_KEY[e] ? t(LEAD_ENGINE_LABEL_KEY[e]) : e })),
  };
}

export default { buildLead, leadHeroCells, reasonLinePool };
