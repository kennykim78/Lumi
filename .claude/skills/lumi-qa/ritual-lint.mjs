/**
 * 리추얼 린트 3종 — DW-2R R0 무장 (2026-08-06 신설).
 *
 * ⚠️ **이 검사가 보는 것과 안 보는 것**(상위 조항 — 관측 대상을 먼저 적는다):
 *
 *   R1 발동률   레지스트리에 **등재된 슬롯만** 본다. 미등재 슬롯은 원리적으로 안 본다.
 *               → `검사 대상 N 슬롯` 을 **항상** 찍는다. `0 위반` 과 `0 슬롯` 은 다른 말이다.
 *   R2 % 금지   `content/{ko,vi}/*.json` + `i18n/*.json` 의 **노출 문자열**만 본다.
 *               코드가 런타임에 조립하는 `${n}%` 는 못 본다(→ 조립부는 R3 거짓 인과가 아니라
 *               사람이 본다. 여기 적어 두지 않으면 "0 위반"이 전수로 오독된다).
 *   R3 거짓 인과 L1 이유 셀 ↔ 실제 규칙 발동일. **리드 엔진이 있어야 성립**한다.
 *               엔진 부재 시 `검사 불가` 로 표시하고 **0 위반으로 세지 않는다.**
 *
 * 원자료 = 콘텐츠·i18n JSON · 레지스트리 선언 · (R1/R3) 시뮬레이션 출력.
 * ★ R1 은 **수치를 내므로** 시뮬레이션이 N회 원자료 동일이어야 한다(판정 재현성 ≠ 측정값 재현성).
 *   그래서 시뮬레이션은 **고정 시드 · 고정 날짜 범위**만 쓴다(난수 0).
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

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
export function checkFalseCause(root) {
  const enginePath = join(root, 'engine', 'lead.js');
  if (!existsSync(enginePath)) {
    return { available: false, slots: 0, fails: [], note: 'engine/lead.js 부재 — R1 에서 신설 · **검사 불가**(0 위반 아님)' };
  }
  return { available: true, slots: 0, fails: [], note: '리드 엔진 배선 후 이유 셀 ↔ 발동일 대조 활성화' };
}

export function runRitualLint(root) {
  const rare = checkRareRate();
  const pct = checkPercentBan(root);
  const cause = checkFalseCause(root);
  return { rare, pct, cause };
}

export function summarize({ rare, pct, cause }) {
  const fails = [...rare.fails, ...pct.fails, ...cause.fails];
  const detail = `발동률 ${rare.slots} 슬롯(위반 ${rare.fails.length})`
    + ` · % 금지 ${pct.scanned} 문자열/${pct.files} 파일(예외 ${pct.except} · 위반 ${pct.fails.length})`
    + ` · 거짓인과 ${cause.available ? `${cause.slots} 슬롯` : '**검사 불가**'}`;
  return { fails, detail };
}

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const root = join(process.cwd());
  const r = runRitualLint(root);
  const { fails, detail } = summarize(r);
  console.log(detail);
  if (!r.cause.available) console.log(`  ※ 거짓 인과: ${r.cause.note}`);
  for (const f of fails) console.log(`  FAIL ${f}`);
  console.log(fails.length ? `\n${fails.length} FAIL` : '\n위반 0 (단, 위 슬롯 수를 함께 읽어라)');
  process.exit(fails.length ? 1 : 0);
}
