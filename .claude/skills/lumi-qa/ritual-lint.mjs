/**
 * 리추얼 린트 3종 — DW-2R R0 무장 (2026-08-06 신설).
 *
 * ⚠️ **이 검사가 보는 것과 안 보는 것**(상위 조항 — 관측 대상을 먼저 적는다):
 *
 *   R1 발동률   레지스트리(`RARE_SLOTS`)에 **등재된 슬롯만** 본다. 미등재 슬롯은 원리적으로 안 본다.
 *               ★2026-08-10 실측: `RARE_SLOTS = []` 다. **아무것도 안 본다.**
 *               그래서 `0 슬롯(위반 0)` 이 아니라 **`검사 불가`** 를 찍는다 —
 *               `0 위반` 과 `0 슬롯` 과 `검사 안 함` 은 전부 다른 말이고,
 *               앞의 둘을 같은 줄에 나란히 찍으면 사람은 "통과"로 읽는다.
 *   R2 % 금지   `content/{ko,vi}/*.json` + `i18n/*.json` 의 **노출 문자열**만 본다.
 *               코드가 런타임에 조립하는 `${n}%` 는 못 본다(→ 조립부는 R3 거짓 인과가 아니라
 *               사람이 본다. 여기 적어 두지 않으면 "0 위반"이 전수로 오독된다).
 *               ★★**그리고 `%` 라는 _기호_ 만 본다.** 계약의 정의는 **표현**이다 —
 *               "적중률을 수치로 제시하지 마라". `70퍼센트` · `10명 중 7명` · `열에 일곱` ·
 *               `2배` · `10점 만점에 8` 은 **`%` 가 없어도 같은 위반**인데 이 린트는 전부 통과시킨다.
 *               **계약을 표현으로 검사하지 않고 기호로 검사하고 있다**(형태 기반 검사 5번째).
 *               → 확장은 R1 뒤 별도 회차. **그때 비율 표현 목록부터 만든다(형태가 아니라 정의로).**
 *   R3 거짓 인과 ★2026-08-10 재작성. **직전까지 이 축은 `engine/lead.js` 의 _존재 여부_ 만 봤다**
 *               (구 141-147행). 그래서 R1 에서 파일이 신설되자 정직했던 `검사 불가` 표시가
 *               사라지고 `거짓인과 0 슬롯` 이 찍혔다 — **검사는 여전히 아무것도 안 하는데**
 *               출력만 통과처럼 바뀌었다. 파일 존재는 검사가 아니다.
 *
 *               지금 **보는 것**(3축 · 전부 개수를 찍는다):
 *                 ① 키 정합   `content/{ko,vi}/lead.json` 의 `hero`·`line.identity`·`line.context`
 *                             키 집합 == `LEAD_ENGINES`, `line.rule` 키 집합 == `RULES` id 집합.
 *                             **잉여 키 = 발동할 수 없는 규칙의 서술 셀** = 거짓 인과의 도달 가능형.
 *                             빈 풀(길이 0)도 여기서 잡는다.
 *                             ★`line.identityHour`(C5-b 생시 조건 풀)는 **optional 그룹**으로
 *                             등재한다(2026-08-10) — 부재는 정상, 있으면 키 ⊆ LEAD_ENGINES +
 *                             빈 풀 금지. **등재 전에는 이 린트가 그 그룹을 원리적으로 안 봤다**;
 *                             그 상태의 `위반 0` 은 "안 봄"을 덮는 값이다. 그래서 조건 풀 수·셀 수를
 *                             요약 줄에 **0이어도** 찍는다.
 *                 ② 발동일 대조 고정 격자(`SIM_BIRTHS` × `SIM_DAYS`)로 `leadEngine()` 을 돌려
 *                             **실제로 발동한** 결과(`rule` / 무규칙일의 `engine`)마다 대응 풀이
 *                             비어 있지 않은지 본다. 발동 0인 선언 풀은 `미도달` 로 따로 센다
 *                             (관측 창 밖 — FAIL 이 아니라 **못 본 것**).
 *                 ③ 저자 귀속 `hero[engine][*].reason` == `LEAD_REASON[engine]`.
 *                             어긋나면 배지(리드 엔진)와 "왜?" 접기(reason)가 다른 엔진을 가리킨다.
 *
 *               **못 보는 것**(갈라서 적는다 — 안 적으면 위 3축이 전수로 오독된다):
 *                 · **렌더된 이유 셀 ↔ 그날의 실제 리드.** W3 렌더 배선이 없어 화면에 어떤 셀이
 *                   나오는지 알 수 없다. 배선 유무는 `detectLeadWiring()` 으로 **실측**해 찍는다
 *                   (배선이 생기면 "미배선"이 자동으로 거짓말이 되게).
 *                 · **문장의 내용이 규칙과 맞는지.** `line.rule.weekend` 에 생일 이야기를 써도
 *                   키만 맞으면 통과한다. 텍스트 의미는 사람이 본다(골든 린트 소관).
 *                 · **`line.context` 의 발동 조건**(Context 칩)은 (birth,date) 함수가 아니라
 *                   시뮬레이션할 수 없다. 키 정합까지만 본다.
 *
 * 원자료 = 콘텐츠·i18n JSON · 레지스트리 선언 · (R1/R3) 시뮬레이션 출력.
 * ★ R1 은 **수치를 내므로** 시뮬레이션이 N회 원자료 동일이어야 한다(판정 재현성 ≠ 측정값 재현성).
 *   그래서 시뮬레이션은 **고정 시드 · 고정 날짜 범위**만 쓴다(난수 0).
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * 리드 엔진은 **정적 경로**로 한 번 읽는다(이 스킬 → repo 루트는 고정 관계).
 * 로드 실패는 던지지 않고 잡아 둔다 — R3 가 `검사 불가` 로 **표시**해야지, 린트 전체가
 * 죽으면 qa-gate 에서 "리추얼 린트 확인 불가" 한 줄로 뭉개져 세 축이 같이 사라진다.
 */
export const LEAD_MODULE_URL = new URL('../../../engine/lead.js', import.meta.url);
let LEAD = null;
let LEAD_ERR = null;
try { LEAD = await import(LEAD_MODULE_URL.href); } catch (e) { LEAD = null; LEAD_ERR = e?.message || String(e); }

/**
 * ★희소 슬롯 레지스트리 — **손으로 등재한다**(소스 데이터).
 *
 * 각 항목: 어떤 셀이 "드물게" 나와야 하는가 + 그 발동을 재는 순수 함수 경로.
 * **R1~R5 가 셀을 넣을 때 여기 같이 등재한다.** 등재를 안 하면 이 린트는 그 셀을 **안 본다** —
 * 그래서 `검사 대상 N 슬롯` 을 항상 찍는다(미등재를 "위반 없음"으로 읽지 않게).
 *
 * @type {Array<{id:string, why:string, max:number, fire:(ctx:object)=>boolean}>}
 */
export const RARE_SLOTS = [];

/** 시뮬레이션 격자 — 고정. 난수 0이라 N회 돌려도 같은 값이 나온다. */
export const SIM_BIRTHS = ['1990-01-15', '1993-05-21', '1995-08-15', '1988-11-03', '2001-02-28'];
export const SIM_DAYS = 90;                    // 고정 날짜 범위(2026-01-01 부터)
export const SIM_START = '2026-01-01';

const addDays = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number);
  const t = Date.UTC(y, m - 1, d) + n * 86400000;
  const x = new Date(t);
  const p = (v) => String(v).padStart(2, '0');
  return `${x.getUTCFullYear()}-${p(x.getUTCMonth() + 1)}-${p(x.getUTCDate())}`;
};

/**
 * R1 — 희소 셀 발동률 ≤ max(기본 5%).
 * @returns {{slots:number, rows:Array, fails:Array}}
 */
export function checkRareRate(slots = RARE_SLOTS) {
  const rows = [], fails = [];
  const total = SIM_BIRTHS.length * SIM_DAYS;
  for (const s of slots) {
    let hit = 0;
    for (const birth of SIM_BIRTHS) {
      for (let i = 0; i < SIM_DAYS; i += 1) {
        try { if (s.fire({ birth, date: addDays(SIM_START, i) })) hit += 1; } catch { /* 발동 판정 실패는 미발동 */ }
      }
    }
    const rate = total ? hit / total : 0;
    rows.push({ id: s.id, hit, total, rate });
    if (rate > s.max) fails.push(`${s.id} 발동률 ${(100 * rate).toFixed(2)}% > 상한 ${(100 * s.max).toFixed(0)}% (${hit}/${total}) — ${s.why}`);
  }
  return { slots: slots.length, rows, fails };
}

/**
 * R2 — **% 금지**. 적중률·정확도·일치율 같은 **검증 가능성을 참칭하는 수치 표기**를 막는다.
 *
 * 운세는 맞히는 것이 아니라 발견하는 것이다(Brand Bible §9). `85% 일치` 같은 표기는
 * 지키지 못할 약속이고 규제 리스크다.
 *
 * ⚠️ 관측 범위 — JSON 의 **노출 문자열**만. 코드 조립(`${n}%`)은 안 본다.
 */
export const PERCENT_BANNED = [
  { re: /\d+\s*%/, why: '수치 % 표기' },
  { re: /적중률|정확도|일치율|명중률|확률\s*\d/, why: '검증 가능성 참칭 어휘' },
];
/** 진행률·게이지 등 **UI 상태**는 예외 — 목록으로 적고 개수를 찍는다(눈감지 않는다). */
export const PERCENT_EXCEPT = [
  'signal.bars.aria',      // 막대 그래프 aria 수치 = 시각 정보의 대체 텍스트
  'report.chart.breakdownAria',
];

/** 문자열 목록 스캔 — 파일 IO 와 분리해 **뮤테이션 대조가 가능**하게 한다. */
export function scanStrings(entries) {
  const fails = [];
  let scanned = 0;
  for (const [path, value] of entries) {
    scanned += 1;
    if (PERCENT_EXCEPT.some((e) => path.includes(e))) continue;
    for (const b of PERCENT_BANNED) {
      if (b.re.test(value)) { fails.push(`${path} — ${b.why} ⟨"${String(value).slice(0, 40)}"⟩`); break; }
    }
  }
  return { scanned, fails };
}

export function checkPercentBan(root) {
  const files = [];
  for (const loc of ['ko', 'vi']) {
    const dir = join(root, 'content', loc);
    if (existsSync(dir)) for (const f of readdirSync(dir)) if (f.endsWith('.json') && !f.startsWith('_')) files.push(join(dir, f));
  }
  for (const f of ['ko.json', 'vi.json']) { const p = join(root, 'i18n', f); if (existsSync(p)) files.push(p); }
  const fails = [];
  let scanned = 0;
  for (const f of files) {
    let json;
    try { json = JSON.parse(readFileSync(f, 'utf8')); } catch { continue; }
    const walk = (o, path) => {
      for (const [k, v] of Object.entries(o || {})) {
        const p = path ? `${path}.${k}` : k;
        if (typeof v === 'string') {
          scanned += 1;
          if (PERCENT_EXCEPT.some((e) => p.includes(e))) continue;
          for (const b of PERCENT_BANNED) {
            if (b.re.test(v)) { fails.push(`${f.split(/[\\/]/).slice(-2).join('/')}:${p} — ${b.why} ⟨"${v.slice(0, 40)}"⟩`); break; }
          }
        } else if (v && typeof v === 'object') walk(v, p);
      }
    };
    walk(json, '');
  }
  return { files: files.length, scanned, except: PERCENT_EXCEPT.length, fails };
}

/**
 * R3 — **거짓 인과**. L1 이유 셀("왜 오늘 이 엔진인가")이 **실제 규칙 발동일과 일치**해야 한다.
 *
 * 규칙이 안 걸린 날에 "수비학의 날이라서"라고 쓰면 **없는 인과를 만든 것**이다.
 * 무규칙일은 **엔진 정체성 문장**(그 엔진이 무엇을 보는지)으로 폴백해야 한다.
 *
 * 리드 엔진(`engine/lead.js` — R1 에서 신설)이 없으면 **검사 불가**다.
 * `0 위반` 으로 세지 않는다 — 그게 이 웨이브에서 여섯 번 반복된 실패다.
 */
/**
 * 리드 엔진 → 그 엔진의 히어로 셀이 선언해야 할 `reason` 소스.
 *
 * ★**정의는 여기 없다 — `web/reasonSource.js` 가 SSOT 다**(R1 W3 C1 승격 · 2026-08-10).
 * 근거는 그쪽 JSDoc 에 있다(`web/reasonSource.js:23-38` REASON_SOURCES 10종 + `AXIS_REASON`
 * saju→hour · star→zodiac · `content/ko/lead.json:8`). W3 이 같은 맵을 **제품 렌더에서도**
 * 쓰기 때문에 복사본을 두면 드리프트한다 — 린트가 제품 상수를 그대로 검사하게 import 한다
 * (선례: `tools/reason-reach.mjs:16` 도 `web/reasonSource.js` 를 import 한다).
 * `web/reasonSource.js` 는 순수 ESM(DOM/네트워크/저장 0)이라 Node 에서 그대로 로드된다.
 *
 * **미등재 엔진은 폴백하지 않고 FAIL 한다**(모르면 터진다 — 추측 폴백이 조용한 오답을 만든다).
 * @type {Record<string,string>}
 */
import { LEAD_REASON } from '../../../web/reasonSource.js';
export { LEAD_REASON };

export const LEAD_LOCALES = ['ko', 'vi'];

/** 주석 키(`_comment` 등)는 데이터가 아니다. */
const keysOf = (o) => Object.keys(o || {}).filter((k) => !k.startsWith('_'));
const notIn = (a, b) => a.filter((x) => !b.includes(x));

/** 콘텐츠 팩 로드 — 파일 IO 와 판정을 분리해 **뮤테이션 대조가 가능**하게 한다(scanStrings 선례). */
export function loadLeadPacks(root, locales = LEAD_LOCALES) {
  const packs = [], missing = [];
  for (const locale of locales) {
    const p = join(root, 'content', locale, 'lead.json');
    if (!existsSync(p)) { missing.push(`${locale}(부재)`); continue; }
    try { packs.push({ locale, json: JSON.parse(readFileSync(p, 'utf8')) }); }
    catch (e) { missing.push(`${locale}(파싱 실패: ${e.message})`); }
  }
  return { packs, missing };
}

/**
 * **렌더 배선 실측** — "아직 배선이 없어서 못 본다"가 다음 회차에 자동으로 거짓말이 되지 않게.
 * 배선이 생기면 `wired:true` 로 바뀌고, 그때 이 축은 "미배선"이 아니라 "미구현"이 된다.
 */
export function detectLeadWiring(root) {
  const RE = /loadPack\s*\(\s*[^,)]*,\s*['"]lead['"]|engine\/lead\.js|\bleadEngine\s*\(/;
  const hits = [];
  const walk = (dir) => {
    let ents = [];
    try { ents = readdirSync(dir); } catch { return; }
    for (const e of ents) {
      const p = join(dir, e);
      let st; try { st = statSync(p); } catch { continue; }
      if (st.isDirectory()) walk(p);
      else if (e.endsWith('.js') && !e.endsWith('.test.js')) {
        let src = ''; try { src = readFileSync(p, 'utf8'); } catch { continue; }
        if (RE.test(src)) hits.push(p.split(/[\\/]/).slice(-2).join('/'));
      }
    }
  };
  walk(join(root, 'web'));
  return { wired: hits.length > 0, hits };
}

/**
 * R3 본체 — **주입 가능**(lead 모듈·packs 를 인자로 받는다). 뮤테이션 대조가 이 함수로 돌아간다.
 * @param {{lead:object, packs:Array<{locale:string,json:object}>}} input
 */
export function auditLeadPacks({ lead, packs }) {
  const engines = [...lead.LEAD_ENGINES];
  const ruleIds = lead.RULES.map((r) => r.id);
  const fails = [];

  // ── ① 키 정합 ────────────────────────────────────────────────────────────
  //   `optional:true` = **조건 풀**. 그룹 자체가 없어도 되지만, 있으면 키가 want 의 부분집합이어야
  //   하고 빈 풀은 금지다(누락은 FAIL 이 아니다 — 전 엔진에 조건 셀이 있을 이유가 없다).
  //   ★ `line.identityHour`(C5-b · 생시 입력자 전용 append 풀)는 등재 전까지 이 린트가
  //     **원리적으로 안 봤다.** 등재 없이 "위반 0"을 찍으면 그 0 이 "안 봄"을 덮는다(상위 조항).
  let groups = 0, pools = 0, condPools = 0, condCells = 0;
  for (const { locale, json } of packs) {
    const specs = [
      ['hero', json?.hero, engines, 'LEAD_ENGINES', false],
      ['line.rule', json?.line?.rule, ruleIds, 'RULES id', false],
      ['line.identity', json?.line?.identity, engines, 'LEAD_ENGINES', false],
      ['line.identityHour', json?.line?.identityHour, engines, 'LEAD_ENGINES', true],
      ['line.context', json?.line?.context, engines, 'LEAD_ENGINES', false],
    ];
    for (const [name, obj, want, label, optional] of specs) {
      if (optional && obj == null) continue;   // 조건 풀 부재 = 정상(그룹 수에도 안 센다)
      groups += 1;
      const have = keysOf(obj);
      for (const k of notIn(have, want)) fails.push(`${locale}/lead.json ${name}.${k} — ${label} 에 없는 키(발동할 수 없는 서술 = 거짓 인과 도달 가능)`);
      if (!optional) for (const k of notIn(want, have)) fails.push(`${locale}/lead.json ${name}.${k} 누락 — ${label} 에는 있는데 셀 풀이 없다`);
      for (const k of have.filter((x) => want.includes(x))) {
        pools += 1;
        const v = obj[k];
        if (!Array.isArray(v) || v.length === 0) fails.push(`${locale}/lead.json ${name}.${k} — 빈 풀(발동해도 쓸 문장이 없다)`);
        else if (optional) { condPools += 1; condCells += v.length; }
      }
    }
  }

  // ── ② 발동일 대조(고정 격자 · 난수 0) ─────────────────────────────────────
  const outcomes = new Map();       // 'rule:<id>' | 'identity:<engine>' → 발동 셀 수
  let cells = 0, unresolved = 0;
  for (const birth of SIM_BIRTHS) {
    for (let i = 0; i < SIM_DAYS; i += 1) {
      cells += 1;
      let r = null;
      try { r = lead.leadEngine(birth, addDays(SIM_START, i)); } catch { r = null; }
      if (!r || !r.engine) { unresolved += 1; continue; }
      const key = r.rule ? `rule:${r.rule}` : `identity:${r.engine}`;
      outcomes.set(key, (outcomes.get(key) || 0) + 1);
    }
  }
  if (unresolved) fails.push(`leadEngine 미해결 ${unresolved}/${cells} 셀 — 리드가 없는 날은 이유 셀도 없다`);
  const poolFor = (json, key) => {
    const [kind, id] = key.split(':');
    return kind === 'rule' ? json?.line?.rule?.[id] : json?.line?.identity?.[id];
  };
  for (const { locale, json } of packs) {
    for (const key of outcomes.keys()) {
      const pool = poolFor(json, key);
      if (!Array.isArray(pool) || pool.length === 0) {
        fails.push(`${locale}/lead.json — ${key} 은 격자에서 ${outcomes.get(key)}회 발동하는데 대응 풀이 없다/비었다`);
      }
    }
  }
  // 선언됐지만 격자 안에서 한 번도 발동하지 않은 풀 = **못 본 것**(창 밖). FAIL 아님.
  const declared = [...ruleIds.map((id) => `rule:${id}`), ...engines.map((e) => `identity:${e}`)];
  const unreached = declared.filter((k) => !outcomes.has(k));

  // ── ③ 저자 귀속(hero 셀 reason ↔ 리드 엔진) ───────────────────────────────
  let attrCells = 0;
  for (const e of engines) {
    if (!LEAD_REASON[e]) fails.push(`LEAD_REASON 미등재 엔진 "${e}" — 등재 없이는 저자 귀속을 검사할 수 없다(폴백 금지)`);
  }
  for (const { locale, json } of packs) {
    for (const e of engines) {
      const want = LEAD_REASON[e];
      if (!want) continue;
      const cellsOf = Array.isArray(json?.hero?.[e]) ? json.hero[e] : [];
      for (const c of cellsOf) {
        attrCells += 1;
        if (c?.reason !== want) fails.push(`${locale}/lead.json hero.${e}[${c?.id || '?'}] reason="${c?.reason}" ≠ "${want}" — 배지(리드 엔진)와 "왜?"(reason)가 다른 엔진을 가리킨다`);
      }
    }
  }

  return {
    locales: packs.map((p) => p.locale),
    groups, pools, condPools, condCells, cells, outcomes: outcomes.size, unreached, attrCells, fails,
  };
}

/**
 * R3 진입점 — 시그니처 유지(`checkFalseCause(root)`). 2번째 인자는 **주입**(테스트/뮤테이션 전용).
 */
export function checkFalseCause(root, injected = null) {
  const lead = injected?.lead ?? LEAD;
  const blocked = (note) => ({ available: false, slots: 0, fails: [], note, wiring: null });
  if (!lead) return blocked(`engine/lead.js 로드 실패(${LEAD_ERR || '부재'}) — **검사 불가**(0 위반 아님)`);
  if (!Array.isArray(lead.LEAD_ENGINES) || !Array.isArray(lead.RULES) || typeof lead.leadEngine !== 'function') {
    return blocked('engine/lead.js 에 LEAD_ENGINES·RULES·leadEngine 이 없다 — **검사 불가**');
  }
  const { packs, missing } = injected?.packs ? { packs: injected.packs, missing: injected.missing || [] } : loadLeadPacks(root);
  if (!packs.length) return blocked(`content/*/lead.json 없음(${missing.join(', ') || '전부'}) — **검사 불가**`);

  const a = auditLeadPacks({ lead, packs });
  const fails = [...a.fails];
  for (const m of missing) fails.push(`content/${m}/lead.json — 로케일 팩 누락/손상`);
  const wiring = injected?.wiring ?? detectLeadWiring(root);
  return {
    available: true,
    slots: a.groups,                 // 하위호환 필드(= 키 정합 그룹 수)
    ...a,
    fails,
    wiring,
    note: wiring.wired
      // ★ 배선이 생겨도 **이 린트는 여전히 렌더된 셀을 안 본다**(정적 JSON·시뮬레이션까지).
      //   배지 ↔ 이유 일치의 실측은 `web/leadBlock.test.js`(T2 격자)가 한다 — 여기 적어 두지
      //   않으면 "배선 감지"가 "대조함"으로 읽힌다.
      ? `렌더 배선 감지(${wiring.hits.join(', ')}) — **렌더 셀 ↔ 실제 리드 대조는 이 린트 밖**`
        + '(실측은 web/leadBlock.test.js T2 격자)'
      : '렌더 배선 0(W3 미착수) — **렌더 셀 ↔ 실제 리드 대조는 원리적으로 불가**',
  };
}

export function runRitualLint(root) {
  const rare = checkRareRate();
  const pct = checkPercentBan(root);
  const cause = checkFalseCause(root);
  return { rare, pct, cause };
}

export function summarize({ rare, pct, cause }) {
  const fails = [...rare.fails, ...pct.fails, ...cause.fails];
  // ★ 모든 축이 **0에서도 문장째 남아야 한다**(tools/gate-axis-audit.mjs 가 재는 그 성질).
  //   그래서 삼항의 반대 갈래는 빈 문자열이 아니라 `검사 불가` 라는 **다른 판정**이다.
  const r1 = rare.slots
    ? `발동률 대상 ${rare.slots} 슬롯(위반 ${rare.fails.length})`
    : '발동률 **검사 불가**(등재 슬롯 0 · 미등재는 원리적으로 안 본다)';
  const r2 = `% 금지 ${pct.scanned} 문자열/${pct.files} 파일(예외 ${pct.except} · 위반 ${pct.fails.length})`;
  const r3 = cause.available
    ? `거짓인과 키정합 ${cause.groups}그룹/${cause.pools}풀`
      // 조건 풀(line.identityHour)은 **등재 전까지 안 보이던 자리**다 — 0 이어도 문장째 남긴다.
      + `(조건 ${cause.condPools || 0}풀/${cause.condCells || 0}셀)`
      + ` · 발동일 ${cause.cells}셀→${cause.outcomes}결과(미도달 ${cause.unreached.length})`
      + ` · 귀속 ${cause.attrCells}셀 [로케일 ${cause.locales.join('+')} · 위반 ${cause.fails.length}]`
      + ` · 미검사 1축(렌더 셀↔실제 리드${cause.wiring?.wired ? ' · 배선 감지' : ' · 배선 0'})`
    : '거짓인과 **검사 불가**';
  return { fails, detail: `${r1} · ${r2} · ${r3}` };
}

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const root = join(process.cwd());
  const r = runRitualLint(root);
  const { fails, detail } = summarize(r);
  console.log(detail);
  // 검사 불가 축은 **개수를 세어** 마지막 줄에 같이 찍는다 — 위반 0 만 읽고 전수로 오독하지 않게.
  const blocked = [];
  if (!r.rare.slots) blocked.push('R1 발동률(등재 슬롯 0)');
  if (!r.cause.available) blocked.push(`R3 거짓 인과(${r.cause.note})`);
  if (r.cause.available) console.log(`  ※ R3 미검사 축: ${r.cause.note}`);
  if (r.cause.unreached?.length) console.log(`  ※ R3 미도달 풀(관측 창 밖): ${r.cause.unreached.join(', ')}`);
  for (const b of blocked) console.log(`  ※ 검사 불가: ${b}`);
  for (const f of fails) console.log(`  FAIL ${f}`);
  console.log(`\n${fails.length} FAIL · 검사 불가 축 ${blocked.length}/3`
    + (fails.length ? '' : ' (위반 0 은 위 대상 수와 같이 읽어라)'));
  process.exit(fails.length ? 1 : 0);
}
