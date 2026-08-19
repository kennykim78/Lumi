/**
 * **출시 게이트**(2026-08-19 신설 · 지시 0042 조건 2).
 *
 * ★**우리 게이트는 전부 `--wave R#` 였다 — 만들고 있는 것만 봤다.**
 *   「출시에 필요한 것」을 보는 검사가 **아홉 회차 동안 하나도 없었다.**
 *   상위 조항 ①의 가장 큰 판본이다 — **관측 대상이 대상보다 좁으면 그 통과는 아무것도 보장하지 않는다.**
 *
 * ★**만기가 안 온 부채는 「없는 부채」가 아니다.** 아직 미배포라 급하지 않다. 그래서 **잊히기 쉽다.**
 *   그리고 **만기는 한꺼번에 온다** — 출시일 하루에 전건이 동시에.
 *
 * ★**목록을 지어내지 않는다**(조건 2ⓑ). 대상은 **`LEGAL-REVIEW` 토큰이 이미 지목한 자리뿐**이다.
 *   토큰을 스캔해서 **파생**하므로 손으로 적은 목록이 없다 — 토큰이 늘면 게이트도 늘고, 지워지면 준다.
 *   ⚠️ **토큰이 안 지목한 빈칸은 이 검사가 원리적으로 못 본다**(아래 BLIND_SPOT).
 *
 * ★**기본 실행에서는 FAIL 이 아니다**(조건 2ⓒ). 미배포 서비스라 **상시 적색이 되면 적색이 정보를 잃는다.**
 *   기본 = **수만 찍는다** · `--release` = **막는다.** 만기는 **사건 결박**이고 사건은 **첫 배포**다.
 *
 *   node tools/release-gate.mjs            # 수만 — exit 0
 *   node tools/release-gate.mjs --release  # 출시 판정 — 차단 있으면 exit 1
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const TOKEN = 'LEGAL-REVIEW';

/** 만기 — **사건 결박**(0041 이 만든 축과 같은 어휘). 날짜가 아니라 사건이다. */
export const RELEASE_UNTIL = Object.freeze({
  untilKind: '사건',
  until: '첫 배포(실사용자에게 공개되는 순간)',
  why: '미배포 서비스라 지금은 안 막는다. 그러나 만기는 한꺼번에 온다 — 출시일 하루에 전건이 동시에.',
});

/**
 * ★**이 게이트의 상한**(지시 0044 조건 3 · `comp-arrival` 의 `LOCAL_VERIFY_CEILING` 선례).
 * **판정과 함께 매번 출력한다** — 선언 문서에만 적으면 **검사가 없어 부패해도 초록**이다.
 *
 * ⚠️ **만기(언제 막나)와 범위(무엇을 보나)는 다른 말이다**(조건 3ⓒ) — 같은 줄에 두지 않는다.
 *   만기 = 「미배포라 지금은 안 막는다」 · 범위 = 「애초에 legal 축만 본다」.
 *   섞으면 **「지금은 괜찮다」가 「전부 봤다」로 읽힌다.**
 */
export const RELEASE_SCOPE_CEILING =
  '※ **범위 상한** — 이 게이트는 `LEGAL-REVIEW` **토큰이 지목한 자리만** 본다. '
  + '즉 **「출시에 필요한 것」이 아니라 「토큰이 붙은 legal 빈칸」**을 센다 — 이름보다 좁다. '
  + '★**우리가 안 본 축이 있다**(아래 3항). 여기 없는 축은 「없다」가 아니라 **「안 셌다」**다.';

/**
 * ⚠️ **이 검사가 원리적으로 못 보는 것** — 조건 2ⓑ 가 「지어내지 마라」라 넣지 않았고,
 *    안 넣었다는 사실은 **적는다**(안 보는 것 ↔ 못 보는 것을 가른다).
 */
export const BLIND_SPOT = Object.freeze([
  '토큰이 안 붙은 빈칸 — **누가 토큰을 붙인 자리에만** 있다. 아예 안 쓴 항목에는 토큰도 없다.',
  '`content/*/legal.json` 밖의 출시 선행조건(배포 설정·PG·스토어 메타 등) — 토큰이 지목하지 않았다.',
  '법적 필수성 — **이 검사는 「무엇이 비었고 어디서 보이나」까지다**(조건 1ⓓ).',
]);

/* ══ 출시 범위 미정 — `--release` 에 **넣지 않는다** (지시 0042 조건 3) ═══════════
 * ★**출시 범위에 `vi` 가 들어가는지 우리가 모른다.** 모르는 것을 차단 목록에 넣으면
 *   그 게이트는 **우리가 안 정한 것을 정한 척**하게 된다. → **등재만 하고 판정에서 뺀다.**
 *
 * 실측(2026-08-19 · `_workspace/vitodo.mjs`):
 *   `[VI-TODO]` **1,283건 / 19 파일**(`content/vi` 24 파일 중). 상위 5 —
 *   `scenario.json` 403 · `ritual.json` 198 · `relation-axes.json` 116 · `lead.json` 91 · `report.json` 90.
 *   `legal.json` 은 **34건**.
 *
 * ★**`13c⑤`(vi 처리방침 한국어 2셀)와 같은 것이다** — 그 두 셀(`privacy.sections.1.body`·`.3.body`)이
 *   **`[VI-TODO]` 접두를 달고 있다.** 즉 `13c⑤` ⊂ `[VI-TODO]` 이고 **두 축이 같은 자리를 세고 있다.**
 *   ⚠️ 그래서 **두 곳을 다 닫아야 하는 게 아니라, 한 자리를 고치면 둘이 같이 닫힌다.**
 *   다만 **우선순위는 다르다** — `13c⑤` 는 **고지 본문**이고 나머지 1,281 은 제품 카피다.
 */
export const OUT_OF_SCOPE = Object.freeze({
  id: 'vi/[VI-TODO]',
  count: 1283,
  files: 19,
  top5: ['scenario.json 403', 'ritual.json 198', 'relation-axes.json 116', 'lead.json 91', 'report.json 90'],
  legalSubset: 34,
  overlapsWith: '13c⑤ (vi legal 한국어 2셀 — `[VI-TODO]` 접두 보유 · 부분집합)',
  status: '★출시 범위 미정 — `--release` 판정에 **넣지 않는다**',
  why: '출시에 `vi` 로케일이 포함되는지 우리가 모른다. 모르는 것을 차단으로 세면 게이트가 우리 대신 결정한다.',
});

/** 문서 → 라우트·진입점. **실측한 것만 적는다**(보고 0043 §A-2 에서 렌더로 확인). */
export const DOC_ROUTES = Object.freeze({
  privacy: { route: '#/legal/privacy', entries: ['web/screens/settings.js:139', 'web/app.js:7206'] },
  terms: { route: '#/legal/terms', entries: ['web/screens/settings.js:135'] },
});

const LOCALES = () => {
  const d = join(ROOT, 'content');
  return existsSync(d) ? readdirSync(d).filter((f) => existsSync(join(d, f, 'legal.json'))) : [];
};

/** 토큰이 박힌 자리를 **파생**한다(손 목록 없음). */
export function scanBlockers() {
  const out = [];
  for (const loc of LOCALES()) {
    const j = JSON.parse(readFileSync(join(ROOT, 'content', loc, 'legal.json'), 'utf8'));
    const walk = (o, path) => {
      for (const [k, v] of Object.entries(o)) {
        const q = path ? `${path}.${k}` : k;
        if (typeof v === 'string') {
          if (!v.includes(TOKEN)) continue;
          const doc = q.split('.')[0];
          // 자리표시 = 본문에 `[LEGAL-REVIEW: …]` 가 섞인 것 · 배너 = `reviewNotice` 고지 문장
          const kind = /\[[^\]]*LEGAL-REVIEW/.test(v) ? '자리표시' : '검토중 배너';
          out.push({ locale: loc, key: q, doc, kind,
            excerpt: (v.match(/\[?LEGAL-REVIEW[^\]]*/) || [''])[0].replace(/\s+/g, ' ').slice(0, 60),
            route: (DOC_ROUTES[doc] || {}).route || null,
            entries: (DOC_ROUTES[doc] || {}).entries || [] });
        } else if (v && typeof v === 'object') walk(v, q);
      }
    };
    walk(j, '');
  }
  return out;
}

export function releaseAudit() {
  const blockers = scanBlockers();
  const byLocale = {};
  for (const b of blockers) byLocale[b.locale] = (byLocale[b.locale] || 0) + 1;
  // ★사용자가 닿는가 — `13f` 가 가르쳐 준 축(파일에 있다 ≠ 사용자가 닿는다).
  const reachable = blockers.filter((b) => b.route && b.entries.length);
  return {
    blockers, byLocale,
    total: blockers.length,
    reachable: reachable.length,
    unreachable: blockers.length - reachable.length,
    placeholder: blockers.filter((b) => b.kind === '자리표시').length,
    banner: blockers.filter((b) => b.kind === '검토중 배너').length,
    locales: LOCALES(),
  };
}

if (isMain(import.meta.url)) {
  const strict = process.argv.includes('--release');
  const a = releaseAudit();
  console.log(`출시 게이트 — **출시 차단 ${a.total}건** (로케일 ${a.locales.join('·')} · ${Object.entries(a.byLocale).map(([k, v]) => `${k} ${v}`).join(' · ')})`
    + ` · 자리표시 ${a.placeholder} · 검토중 배너 ${a.banner}`);
  console.log(`  사용자 도달 — **닿는 것 ${a.reachable} / 못 닿는 것 ${a.unreachable}**`
    + '  (파일에 있다 ≠ 사용자가 닿는다 · `13f` 가 가르쳐 준 축)');
  for (const b of a.blockers) {
    console.log(`    ${b.locale} ${b.key.padEnd(24)} [${b.kind}] ${b.route || '★라우트 미상'}  ${b.excerpt}`);
  }
  console.log(`  만기 — **${RELEASE_UNTIL.untilKind} 결박**: ${RELEASE_UNTIL.until}`);
  if (!strict) {
    // ★조건 2ⓔ — 「미배포라 지금은 안 빨갛다」를 **출력이 말한다.** 이건 **만기 축**이다.
    console.log('  ⚠️ **지금은 안 막는다 — 미배포 서비스라서다.** 상시 적색이 되면 적색이 정보를 잃는다.');
    console.log('     **만기가 안 온 부채는 「없는 부채」가 아니다.** 만기는 한꺼번에 온다 — 출시일 하루에 전건 동시.');
    console.log('     출시 판정은 `node tools/release-gate.mjs --release`(그때는 막는다).');
  }
  // ── 판정 ────────────────────────────────────────────────
  const failing = strict && a.total > 0;
  if (failing) console.log(`\n${a.total} FAIL — 출시 차단. 위 자리를 채우고 토큰을 지워라(값은 Kenny 만 안다).`);
  else if (strict) console.log('\n출시 가능 — 차단 0');
  // ★판정 **뒤에** 범위 상한을 찍는다(`comp-arrival:218` 선례) — 만기 축과 **줄을 나눈다**(조건 3ⓒ).
  //   판정 앞에 두면 「지금은 괜찮다」에 묻힌다. 뒤에 두면 **마지막으로 읽는 것이 상한**이 된다.
  console.log(`\n${RELEASE_SCOPE_CEILING}`);
  console.log('  안 보는 축(이미 적은 것):');
  for (const s of BLIND_SPOT) console.log(`     · ${s}`);
  process.exit(failing ? 1 : 0);
}