/**
 * ★★**보류의 「완료」를 게이트 언어로 옮길 재료** (2026-08-26 신설 · 지시 `0094` 조건 3).
 *
 * `0044` 의 Kenny 원문은 **「배포에 필요한 정책 부분은 모두 보류. 전체 시스템 및 테스트가 완료 후 진행.」**이다.
 * ★**조건부 보류**이지 무기한이 아니다. 그런데 **「완료」의 정의가 없다** — 정의가 없으면 그 날은 안 온다.
 *
 * > ★★**조건부 보류는 그 조건이 언제 충족되는지 적혀 있어야 한다.**
 * > 우리에겐 게이트가 있다. **조건을 게이트로 번역하면 보류가 스스로 풀린다.**
 *
 * ⚠️⚠️ **이 도구는 판정하지 않는다**(조건 3ⓒ). 「완료」의 정의는 **Kenny 자리**다.
 *   여기 있는 것은 **후보와 그 후보의 현재 수**뿐이고, **어느 것이 정의인지는 안 고른다.**
 *   ★후보에 `%` 가 붙어 있다고 그것이 「완료율」인 것도 아니다 — **후보마다 다른 것을 센다.**
 *
 * ⚠️ **이 도구가 원리적으로 못 보는 것**(먼저 적는다 — 상위 조항):
 *   · **「전체 시스템」의 범위** — 무엇이 전체인지 우리는 모른다. 후보들은 전부 **우리가 가진 자**로만 잰다.
 *   · 코드 밖의 출시 선행조건(PG 계약 · 스토어 · 사업자 등록) — 어느 후보도 안 센다.
 *   · **사용자 검증**(실사용 QA) — 우리 게이트에 그 축이 없다.
 *
 *   node tools/hold-gate-material.mjs
 */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from './_is-main.mjs';
import { HOLD, KENNY_ITEMS, PENDING_VALUE_FLOWS, scanBlockers } from './release-gate.mjs';
import { GAPS } from './input-gap.mjs';
import { TRAITS } from '../engine/aggregate.js';
import { readPendings } from './pending-audit.mjs';
import {
  matrix, counts, COUNT_KEYS, conflictCounts, waveStatus, WAVE_ARTBOARDS, WAVE_GAP_VERDICTS,
  CODE_CONFLICTS, WAVE_DECL_GAPS,
} from './comp-coverage-matrix.mjs';
// ★없는 키를 읽으면 **터지는** 껍데기 — 다른 파일의 어휘를 리터럴로 색인하는 자리에 씌운다.
import { strictKeys } from './_strict-keys.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const LIVE = join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html');

/** 원문 — **사본을 만들지 않는다.** 등재(`HOLD.until`)가 정본이고 여기는 그것을 읽는다. */
export const HOLD_PHRASE = HOLD.until;   // '전체 시스템 및 테스트 완료'
export const HOLD_SOURCE = '.Lumi_doc/supervisor/0044-order-memo-to-user-sentence.md:18 (Kenny 원문)';

/**
 * ★**못 보는 것을 판정과 함께 매번 찍는다** — 선언 문서에만 적으면 검사가 없어 부패해도 초록이다
 * (`release-gate.RELEASE_SCOPE_CEILING` 선례).
 */
export const MATERIAL_CEILING = Object.freeze([
  '「전체 시스템」의 범위를 우리가 모른다 — 후보는 전부 **우리가 가진 자**로만 잰다.',
  '코드 밖 선행조건(PG 계약·스토어·사업자 등록)은 **어느 후보도 안 센다**.',
  '실사용 QA 축이 우리 게이트에 없다 — **「테스트 완료」의 절반은 못 잰다**.',
  '★`%` 는 「완료율」이 아니라 **그 후보가 세는 것의 비율**이다. 후보끼리 더하거나 비교하지 마라.',
]);

/**
 * ★★**후보 중 하나는 순환이다.** `--release PASS` 는 「완료」의 **번역이 될 수 없다.**
 *
 * ⚠️ **근거를 정확히 적는다** — 처음엔 「`release-gate` 가 `HOLD` 를 읽어 차단한다」고 썼는데
 *   **기계적으로는 틀렸다**: `release-gate` 는 `HOLD` 를 **찍기만** 하고 종료 코드는 차단 목록이 정한다.
 *   ★맞는 근거는 **내용 쪽**이다 — **차단 16건이 전부 보류 대상 그 자체**다
 *   (legal 문안 토큰 14 + Kenny 지목 `과금`·`광고` 2). 즉 `--release` 가 PASS 하려면
 *   **보류가 먼저 풀려야** 하고, 보류의 해제 조건이 「완료」다.
 *   ⇒ ★**A 가 B 를 막고 B 의 해제 조건이 A 이면 둘 다 영원히 안 열린다.**
 *   `heldScopeCoverage()` 가 그 「전부」를 **세어서** 든다 — 산문으로 두면 다음에 안 본다.
 * ⇒ **후보 목록에 남기되 `circular: true` 로 표시한다.** 지우면 다음 사람이 또 후보로 올린다.
 */

/** 출시 차단 목록이 **보류 범위 안**인가 — 순환 주장의 근거를 수로 든다. */
export async function heldScopeCoverage() {
  const blockers = await scanBlockers();
  const kennyKeys = new Set(KENNY_ITEMS.map((k) => k.key));
  const inScope = blockers.filter((b) => b.source === '토큰' || kennyKeys.has(b.key));
  return { total: blockers.length, inScope: inScope.length, outside: blockers.length - inScope.length };
}
export async function candidates() {
  const live = existsSync(LIVE) ? readFileSync(LIVE, 'utf8') : null;
  const rows = live ? matrix(live).rows : [];
  /* ★★`counts()` 의 칸 이름은 **다른 파일의 어휘**(`comp-coverage-matrix.STATUSES`)다 —
   *   그 이름이 바뀌면 `c['미이식']` 은 **조용히 `undefined`** 가 되고, 주석에 「미이식 undefined」가 찍힌다.
   *   `silent-read` 가 이 자리를 **남은 조용함**으로 잡아냈다(2026-08-26 · 실측).
   *   ⇒ **껍데기를 씌워 터지게 한다** — ★검사가 필요한 이유는 오직 조용해서이고, 터지면 검사가 필요 없다. */
  const c = strictKeys(counts(rows), COUNT_KEYS, 'hold-gate-material: counts()');
  const cc = rows.length ? conflictCounts(rows) : { open: 0, closed: 0, total: 0 };
  const waves = Object.keys(WAVE_ARTBOARDS);
  const wstat = rows.length ? waves.map((w) => waveStatus(w, rows)) : [];
  const started = wstat.filter((s) => s.state === '착수 가능');
  const screens = rows.filter((r) => !['superseded', '비화면'].includes(r.status));
  const shipped = screens.filter((r) => String(r.status).startsWith('구현됨'));
  /* ★분모에서 빠진 웨이브 — **등재에서 파생한다**(손으로 적으면 그게 사본이다).
   *   `side === '동결에만 있다'` = 동결 문서가 짚는데 `WAVE_ARTBOARDS` 에 없는 것. */
  const missingWaves = WAVE_DECL_GAPS
    .filter((g) => g.side === '동결에만 있다' && !waves.includes(g.wave))
    .map((g) => g.wave);
  const blockers = await scanBlockers();
  const held = await heldScopeCoverage();
  const openCode = CODE_CONFLICTS.filter((x) => !x.closed).length;
  const tensions = Object.values(WAVE_GAP_VERDICTS).filter((v) => v.tension).length;

  const rows_ = [
    {
      id: 'A', 후보: '웨이브 전건이 **착수 가능**이다(미검토 0 · 막는 충돌 0)',
      /* ★★2026-08-26(지시 `0098` 조건 4ⓒ · 감독 판정) — **분모에서 빠진 웨이브를 잰 값에 박는다.**
       *   `0095`·`0097` 이 두 회차 연속 「R7 이 `WAVE_ARTBOARDS` 에 없다」를 각주로만 적었다.
       *   각주는 **비율 옆에 안 선다** — 읽는 사람은 `1/6` 만 본다.
       *   ⇒ 등재(`WAVE_DECL_GAPS`)에서 **파생**해 「잰 것」 줄에 직접 쓴다.
       *   ★**조용히 작은 분모로 비율을 내지 않는다**(발주 원문). */
      /* ★★2026-08-26(지시 `0100` 조건 2ⓒ · 감독 판정) — **큰 분모가 정본이다.**
       *   > ★**분모에서 빠진 것을 아는데 작은 분모를 쓰는 것은 선택이 아니라 은폐다.**
       *   ⇒ `분모 = 웨이브 + 분모 밖`. 작은 분모 값은 **괄호로만** 남긴다(이력). */
      잰것: `착수 가능 ${started.length} / 웨이브 ${waves.length + missingWaves.length}`
        + (missingWaves.length
          ? `  (그중 ${missingWaves.join('·')} 는 동결엔 있고 \`WAVE_ARTBOARDS\` 엔 **없다** — `
            + `아트보드를 안 짚어 등재 불가 · 옛 분모 ${waves.length} 기준이면 `
            + `${(started.length / waves.length * 100).toFixed(1)}%)`
          : ''),
      명령: 'node tools/comp-coverage-matrix.mjs --wave',
      분자: started.length, 분모: waves.length + missingWaves.length,
      /* ⚠️★**A 는 1차 오픈 후보가 아니다**(`OPEN-1 §6` — 웨이브 어휘는 1차 오픈과 무관).
       *   ★안 적으면 다음 사람이 이 %를 **오픈 진척으로 읽는다.** 그래서 주석 맨 앞에 둔다. */
      주석: '⛔**1차 오픈 후보 아님**(`OPEN-1 §6` — 웨이브 어휘는 1차 오픈과 무관하다). '
        + `막힘 ${wstat.filter((s) => s.state === '막힘').length} · 미검토 ${wstat.filter((s) => s.state === '미검토').length}`
        + ` — ⚠️**「착수 가능」은 「끝났다」가 아니다**(문을 여는 조건이지 완성이 아니다)`,
      openCandidate: false,
    },
    {
      id: 'B', 후보: '화면이 다 만들어졌다(컴프 아트보드가 전부 `구현됨`)',
      잰것: `구현됨 ${shipped.length} / 화면 아트보드 ${screens.length}`,
      명령: 'node tools/comp-coverage-matrix.mjs',
      분자: shipped.length, 분모: screens.length,
      주석: `미이식 ${c['미이식'] || 0} · 미구현(E버킷) ${c['미구현'] || 0}`
        + ' — ⚠️`superseded`·`비화면` 은 분모에서 뺐다(화면이 아니다)',
    },
    {
      id: 'C', 후보: '열린 충돌이 0 이다(컴프 + 코드)',
      잰것: `닫힘 ${cc.closed} / 전체 ${cc.total} · 코드 충돌 열림 ${openCode} · 등재된 긴장 ${tensions}`,
      명령: 'node tools/comp-coverage-matrix.mjs --wave',
      분자: cc.closed, 분모: cc.total,
      주석: `컴프 열림 ${cc.open} — ⚠️**긴장(\`tension\`)은 충돌로 안 세진다**(적어만 둔 것) · `
        + '⚠️닫힌 이력은 안 줄어들므로 이 비율은 **시간이 지나면 저절로 오른다**',
    },
    {
      id: 'D', 후보: '게이트가 초록이다(`npm test` · `npm run qa`)',
      잰것: '별도 실행 — 이 도구는 게이트를 돌리지 않는다',
      명령: 'npm test && npm run qa',
      분자: null, 분모: null,
      주석: '⚠️**여기서 안 잰다** — 게이트를 도구 안에서 돌리면 이 도구가 게이트의 일부가 된다(`comp-reimport` 가 '
        + '자기 게이트 실행에 자기 로그를 덮은 자리와 같은 형태). 회차 보고의 수를 쓴다',
    },
    {
      id: 'E', circular: true, 후보: '⛔**`--release` 가 PASS 다**',
      잰것: `출시 차단 ${blockers.length}건 · 그중 **보류 범위 안 ${held.inScope}** · 밖 ${held.outside}`,
      명령: 'node tools/release-gate.mjs --release',
      분자: 0, 분모: blockers.length,
      주석: `★★**순환이다 — 후보가 될 수 없다.** 차단 ${blockers.length}건 중 **${held.inScope}건이 보류 대상 그 자체**다`
        + '(legal 문안 토큰 + Kenny 지목 `과금`·`광고`). `--release` 가 PASS 하려면 **보류가 먼저 풀려야** 하고, '
        + '그 보류의 해제 조건이 「완료」다. ★**A 가 B 를 막고 B 의 해제 조건이 A 이면 둘 다 영원히 안 열린다.** '
        + '⚠️근거는 **내용 쪽**이다 — `release-gate` 는 `HOLD` 를 **찍기만** 하고 종료 코드는 차단 목록이 정한다. '
        + '⚠️지우지 않고 표시로 남긴다 — 지우면 다음 사람이 또 후보로 올린다',
    },
  ];
  return rows_.map((r) => ({
    ...r,
    퍼센트: (r.분모 ? Math.round((r.분자 / r.분모) * 1000) / 10 : null),
  }));
}

/**
 * ★조건 3ⓓ — 나머지 `pending` 을 **조건이 적힌 것 ↔ 안 적힌 것**으로 가른다.
 *
 * ★**「조건이 적혔다」의 뜻**: 그 등재가 **무엇이 일어나면 풀리는지**를 들고 있다
 * (`HOLD.until` 처럼 해제 사건 · `GAPS.resolved` 처럼 해소 표시).
 * ⚠️ **사유(`why`)는 조건이 아니다** — 「왜 보류인가」와 「언제 풀리나」는 다른 축이다.
 *   ★그 둘을 한 칸으로 세면 **사유만 적힌 보류가 「조건 있음」으로 둔갑한다.**
 */
/**
 * ★**목록을 다시 세지 않는다** — `pending-audit.readPendings()` 가 정본이다.
 *   ⚠️ 첫 판은 여기서 **등재 여섯을 다시 훑었고 16건**이 나왔다(정본은 **18**). 성향 셋을 빠뜨리고
 *   해소된 갭 하나를 더 셌다. ★**같은 것을 두 곳에서 세면 두 수가 생긴다** — 이 저장소가
 *   사본에서 겪은 그대로다. ⇒ 열거는 빌려 오고, **이 파일은 「조건이 있나」만 판단한다.**
 */
export const CONDITION_FIELD = Object.freeze({
  HOLD: { field: 'until', of: (r) => r.until, where: (r) => `\`HOLD.until\`(${r.untilKind}형)` },
  /* ★2026-08-26 — `KENNY_ITEMS` 도 조건을 가질 수 있게 열었다(지시 `0098` 조건 4ⓔ).
   *   ⚠️ **셋 중 하나만** 가진다(`spicyOptOut`) — 나머지 둘(과금·광고)은 여전히 **조건 없음**이고,
   *   그 사실이 「조건 있음 2 / 없음 16」 으로 남는다. ★칸을 열었다고 전부 채워지지 않는다. */
  KENNY_ITEMS: { field: 'until', of: (r) => r.until, where: (r) => `\`KENNY_ITEMS.until\`(${r.untilKind || '?'}형)` },
  PENDING_VALUE_FLOWS: { field: null },
  TRAITS: { field: null },
  GAPS: { field: 'resolved', of: (r) => r.resolved, where: () => '`GAPS.resolved`' },
  WAVE_GAP_VERDICTS: { field: null },
});

export function conditionSplit(rows = readPendings()) {
  return rows.map((p) => {
    /* ★**「모르면 터진다」가 기본값.** 폴백 `|| { field: null }` 을 두면 새 등재가 늘었을 때
     *   **「조건 없음」과 「안 봤다」가 같은 값**이 된다 — 이 저장소가 반복해 만난 그 형태다. */
    if (!Object.prototype.hasOwnProperty.call(CONDITION_FIELD, p.registry)) {
      throw new Error(`조건 칸이 선언 안 된 등재: ${p.registry} (${p.id})`
        + ' — `CONDITION_FIELD` 에 적어라. 폴백으로 넘기면 「조건 없음」과 「안 봤다」가 같아진다');
    }
    const spec = CONDITION_FIELD[p.registry];
    const raw = RAW_BY_ID.get(p.id);
    const cond = spec.field && raw ? spec.of(raw) : null;
    /* ★★**조건이 「사건」이면 사람이 판정하고, 「게이트」면 기계가 문다.**
     *   ⚠️ 사건형은 여기서 못 잰다 — 그 사실을 `gate: null` 로 남긴다(안 재는 것과 못 재는 것을 가른다). */
    let gate = null;
    if (cond && raw && typeof raw.untilGate === 'function') {
      try { gate = raw.untilGate(defaultReadFile); }
      catch (e) { gate = { ok: false, why: `조건 평가가 터졌다: ${String(e && e.message).slice(0, 80)}` }; }
    }
    return {
      registry: p.registry, key: p.id, label: p.what,
      hasCondition: Boolean(cond), condition: cond || null,
      kind: raw && raw.untilKind ? raw.untilKind : null,
      gate,
      where: cond ? spec.where(raw) : '해제 조건 칸 없음',
    };
  });
}

/** 파일 읽기 — 조건 평가가 쓴다. 없으면 `null`(★「모르면 터진다」가 아니라 「못 읽었다」를 돌려준다). */
export function defaultReadFile(rel) {
  try { return readFileSync(join(ROOT, rel), 'utf8'); } catch { return null; }
}

/** 등재 원본을 id 로 되찾는다 — `readPendings` 는 원본을 안 실어 준다. */
const RAW_BY_ID = new Map([
  ['hold:policy', HOLD],
  ...KENNY_ITEMS.map((k) => [`kenny:${k.key}`, k]),
  ...PENDING_VALUE_FLOWS.map((f) => [`flow:${f.key}`, f]),
  ...TRAITS.map((t) => [`trait:${t.key}`, t]),
  ...GAPS.map((g) => [`gap:${g.id}`, g]),
  ...Object.entries(WAVE_GAP_VERDICTS).map(([a, v]) => [`tension:${a}`, v]),
]);

if (isMain(import.meta.url)) {
  (async () => {
    console.log('\n=== 보류의 「완료」를 게이트로 옮길 재료(지시 0094 조건 3) ===\n');
    console.log(`  원문 — 「${HOLD_PHRASE}」  ·  출처 ${HOLD_SOURCE}`);
    console.log('  ⚠️⚠️ **판정하지 않는다** — 「완료」의 정의는 Kenny 자리다. 아래는 **재료**다.\n');

    const cs = await candidates();
    for (const r of cs) {
      const pct = r.퍼센트 === null ? '  — ' : `${String(r.퍼센트).padStart(5)}%`;
      console.log(`  [${r.id}]${r.circular ? ' ⛔순환' : ''} ${pct}  ${r.후보}`);
      console.log(`        잰 것 ${r.잰것}`);
      console.log(`        명령  ${r.명령}`);      // ★수에는 그 수를 낸 명령(RULES 10)
      console.log(`        ${r.주석}`);
    }

    const split = conditionSplit();
    const withC = split.filter((s) => s.hasCondition);
    console.log(`\n  ── 조건 3ⓓ — 보류 ${split.length}건: **조건이 적힌 것 ${withC.length} · 안 적힌 것 ${split.length - withC.length}** ──`);
    for (const s of split) {
      console.log(`   ${s.hasCondition ? '✅' : '⬜'} ${s.key.padEnd(26)} ${s.hasCondition ? `조건 「${String(s.condition).slice(0, 90)}」` : '조건 없음'}  (${s.where})`);
      if (s.gate) {
        console.log(`        ${s.gate.ok ? '🔓 **충족**' : '🔒 미충족'} — ${s.gate.why}`);
      }
    }
    const gated = split.filter((s) => s.gate);
    console.log(`   ★**기계가 물 수 있는 보류 ${gated.length}건**`
      + `(그중 충족 ${gated.filter((s) => s.gate.ok).length}) — 나머지는 조건이 **사건**이라 사람이 판정한다.`);
    console.log('\n  ★**조건이 적힌 것도 조건이 「사건」이면 그 사건의 정의가 또 필요하다** — `HOLD` 가 정확히 그 자리다.');
    console.log('  ⚠️ **사유는 조건이 아니다** — 「왜 보류인가」와 「언제 풀리나」는 다른 축이고, 섞으면 사유만 적힌 보류가 조건 있음으로 둔갑한다.\n');
    console.log('  ── 이 재료가 못 보는 것 ──');
    for (const l of MATERIAL_CEILING) console.log(`     · ${l}`);
    console.log('');
  })();
}
