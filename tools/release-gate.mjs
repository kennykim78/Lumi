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

/* ══ 보류 선언 (2026-08-19 · 지시 0046 조건 1) ═══════════════════════════════
 * ★**보류는 일을 멈추는 것이지 장부를 지우는 것이 아니다.**
 *   Kenny — 「배포에 필요한 정책 부분은 모두 보류. **전체 시스템 및 테스트가 완료 후** 진행.
 *   과금 및 광고 역시 이후에 지정.」
 *
 * → **항목을 지우지 않는다 · FAIL 도 안 푼다.** 출시하려면 여전히 필요하기 때문이다.
 *   대신 **왜 지금 안 하는가**와 **언제 풀리는가**를 항목이 스스로 들게 한다.
 *   해제는 **사건 결박**이다(`0041` 축과 같은 어휘) — 날짜가 아니라 「전체 시스템·테스트 완료」.
 */
export const HOLD = Object.freeze({
  by: 'Kenny (2026-08-19T15:00)',
  reason: '배포에 필요한 정책 부분 전면 보류 — 과금·광고도 이후 지정',
  untilKind: '사건',
  until: '전체 시스템 및 테스트 완료',
  note: '보류는 **항목을 지우는 게 아니다** — 출시 판정(--release)은 그대로 막는다.',
  /** ★부분 해제(2026-10-31 · K-025 Q1 A) — 보류 본문은 그대로 두고 **풀린 범위만** 좁게 적는다. */
  lifted: Object.freeze({
    by: 'Kenny (2026-10-31 · K-025 Q1 A)',
    scope: 'ko legal 문안(약관 · 처리방침)만 — 과금 · 광고 · 결제 · 환불은 보류 그대로',
  }),
});

/**
 * ★**출처 축**(조건 1ⓑ) — 이 게이트가 무엇을 근거로 항목을 들었나.
 *   `토큰`       = `LEGAL-REVIEW` 가 붙은 자리(코드가 **파생**한다)
 *   `Kenny 지목` = 토큰이 없지만 **사람이 지목**한 자리(코드가 못 찾는다)
 * ⚠️ 두 출처를 **한 수로 뭉치면** 「기계가 다 찾았다」로 읽힌다 — 갈라 센다.
 */
export const SOURCES = Object.freeze(['토큰', 'Kenny 지목']);

/**
 * ★**Kenny 지목 항목 — 이 둘만이다**(조건 1ⓒ · 지어내지 않는다).
 *   토큰이 없어서 `scanBlockers` 가 **원리적으로 못 찾는** 자리이고, 지시가 명시한 둘뿐이다.
 */
export const KENNY_ITEMS = Object.freeze([
  { key: '과금(가격·결제)', source: 'Kenny 지목', kind: '미지정',
    where: 'api/report.php:29 REPORT_PRICE_KRW = 4900 · 화면 표기 ₩4,900 (6g 미리보기 · 6h 아카이브)',
    what: '가격·결제 정책이 **미지정**인데 화면과 서버에 값이 이미 있다 — 그 사실이 어디에도 안 적혀 있었다',
    route: '#/report(미리보기·구매)', entries: ['web/screens/report-preview.js'] },
  { key: '광고', source: 'Kenny 지목', kind: '미지정',
    where: '(구현 없음 — 검증기 단계에서 생략)',
    what: '광고 정책 **미지정**. 지금은 구현이 없어 화면 영향 0 이지만 **출시 전 지정이 필요하다**',
    route: null, entries: [] },
  /* ★★2026-08-26 — **조건을 달고 등재한 첫 보류**(지시 `0098` 조건 4ⓔ · Kenny 결정 「보류 유지」).
   *
   * `0095` 가 「보류 18건 중 **조건이 적힌 것은 1건뿐**」을 실측으로 냈고 `0091` 이
   * 「오래 선 보류는 방치다」를 세웠다. ⇒ 이 보류는 **언제 풀리는지**를 달고 들어온다.
   *
   * ★★**`until` 이 사건이 아니라 게이트다.** `HOLD` 의 「전체 시스템 및 테스트 완료」는
   *   **사건**이라 그 사건의 정의가 또 필요했다(그래서 `0095`·`0097` 이 후보를 재고 있다).
   *   이건 다르다 — **코드가 물 수 있다.** `untilGate()` 가 매 실행 그것을 확인한다.
   *   ⇒ ★**조건을 게이트로 번역하면 보류가 스스로 풀린다**(`0094 §1` 의 문장이 여기서 실물이 된다).
   *
   * ⚠️★**`what`(사유)과 `until`(조건)은 다른 칸이다.** 사유만 두툼하게 적고 조건 칸을 비우면
   *   그건 **조건 없는 보류**다(`0095 §D-2` · `hold-gate-material` `H5` 가 뮤테이션으로 잡는다). */
  { key: 'spicyOptOut', source: 'Kenny 지목', kind: '보류 유지',
    /* ★**출시를 막지 않는다** — 「정책 미지정」이 아니라 **일부러 미룬 기능**이다.
     *   ⚠️ 보류 장부(`pending-audit`)에는 그대로 있다 — **차단과 보류는 다른 축이다.** */
    blocking: false,
    where: '컴프 `5a`·`5a-2` 매운맛 블록의 버튼 둘(「좋아요, 같이 할게요」·「나는 빼 주세요」) — **미구현**',
    what: '개인 옵트아웃이 **후보 풀을 줄여 사실상 지목을 만든다**(`0076`). '
      + '5명 중 4명이 빼면 **남은 1명만 대상**이 되고 그건 지목이다 — 여집합 규칙의 사촌이다. '
      + '⚠️ **고지(말)는 2026-08-26 에 그렸다**(지시 0098 조건 3) — 보류인 것은 **옵트아웃(상태)** 뿐이다',
    untilKind: '게이트',
    until: '여집합 하한이 **후보 풀에도** 설 때 — 남은 후보 < 2 면 1인 지목 카드를 안 내고, '
      + '`villain` 은 페어라 남은 후보 < 4 면 안 낸다. 그 규칙이 **엔진에 서고**(`engine/`), '
      + '`engine/board.js` 가 **부르고**, 잠금이 있을 것',
    /**
     * ★**기계가 무는 조건.** 오늘은 **미충족**이고, 그 사실이 매 실행 찍힌다.
     * ⚠️ 지금 규칙은 `tools/aggregate-card-rule.mjs canShowPointingCard` 에 있다 —
     *   **`engine/` 은 불변 #1 로 `tools/` 를 못 수입한다.** 즉 지금 자리로는 **부를 수 없다.**
     *   ★이 회차가 닫은 집계 카드와 **똑같은 형태**다(`0082` 가 수 판정을 `engine/aggregate.js` 로
     *   옮겨서 풀었다). ⇒ 같은 처방이 이 자리에도 남아 있다.
     * @param {(p:string)=>(string|null)} readFile
     */
    untilGate(readFile) {
      const eng = readFile('engine/aggregate.js');
      const board = readFile('engine/board.js');
      if (eng == null || board == null) return { ok: false, why: '엔진 파일을 못 읽었다 — 판정 불가' };
      const hasRule = /export function pointingVerdict\b/.test(eng);
      const called = /\bpointingVerdict\s*\(/.test(board);
      if (!hasRule) {
        return { ok: false,
          why: '`engine/aggregate.js` 에 후보 풀 하한(`pointingVerdict`)이 **없다** — '
            + '규칙은 `tools/aggregate-card-rule.mjs canShowPointingCard` 에 있고 `engine/` 이 그것을 못 수입한다' };
      }
      if (!called) return { ok: false, why: '`engine/board.js` 가 `pointingVerdict` 를 **안 부른다**' };
      return { ok: true, why: '엔진에 규칙이 서고 `engine/board.js` 가 부른다' };
    },
  },
]);

/**
 * ★★**보류 기능의 값이 흐르는 자리**(2026-08-25 · 지시 `0088` 조건 2).
 *
 * > ★★**보류는 코드를 멈추지 않는다 — 결정이 보류인 동안에도 값은 이미 흐른다.**
 *
 * `KENNY_ITEMS` 는 「**정책이 미지정**이다」를 든다. 이건 다르다 —
 * **그 미지정 기능의 값이 이미 경계를 넘거나 밖으로 나간다.** 불변 6(최소화)과 마주 본다.
 * ⇒ **배포 전에 반드시 다시 보게** 여기 등재한다. ⚠️ **판정하지 않는다**(조건 2ⓒ · 감독 자리).
 *
 * `reads`: 우리 화면이 **값으로 읽는** 파일 수. `0` 이면 「나가는데 아무도 안 본다」다.
 */
export const PENDING_VALUE_FLOWS = Object.freeze([
  { key: 'paidAt', feature: '과금', flow: 'api/report.php → 클라', reads: 0,
    why: '결제 시각이 경계를 넘는데 **읽는 화면이 0**. 과금은 보류인데 값은 이미 흐른다' },
  { key: 'idempotent', feature: '과금', flow: 'api/report.php → 클라', reads: 0,
    why: '멱등 재사용 여부 — **서버 내부 사정**이 나간다. 화면이 알 일이 아니면 **안 보내는 것이 맞다**' },
  { key: 'reused', feature: '과금', flow: 'api/report.php → 클라', reads: 0,
    why: '`reportClient` **주석에만** 있고 값으로 읽는 곳 0. ★문서에 있으면 「쓴다」로 착각하기 쉽다' },
  /* ★★**감독 예상 「가」의 실물**(2026-08-25) — 「과금만이 아니다」가 맞았다.
   *   ⚠️ 앞 셋과 **방향이 반대**다: 저쪽은 **들어오는데 안 읽고**, 이건 **나간다.**
   *   ★**밖으로 나가는 쪽이 불변 6 에 더 가깝다** — 우리 화면이 안 보는 것과 달리 **제3자가 본다.** */
  /* ~~`report_purchase`~~ ⛔**닫혔다**(2026-09-07 · 지시 `0202` · Kenny: 리포트는 유료가 아니라 최종이다).
   *   ★**흐름이 줄면 무엇이 닫혔는지 적는다**(이 검사가 시키는 그대로):
   *     결제 퍼널이 사라져 `trackReportPurchase` 를 **부르는 자리가 0** 이 됐다 —
   *     `intent`·`initiated`·`failed`·`pending`·`completed` 어느 것도 이제 GA4 로 안 나간다.
   *   ⚠️**선언은 남아 있다**(`web/analytics.js` 의 `trackReportPurchase`) — 결제가 돌아오면 되살릴 자리다.
   *     ⇒ 「선언이 있다」와 「흐른다」는 다른 축이고, 이 등재가 재는 것은 **흐르는지**다. */
  { key: 'report_scroll_depth', feature: '과금', flow: 'web/app.js → GA4(외부)', reads: null,
    why: '유료 리포트 **완독률**이 나간다 — 같은 보류 기능의 행동 측정' },
]);

/** 같은 형태를 찾아봤지만 **아니었던 것** — ★「안 찾았다」와 「찾았는데 없다」를 가른다. */
export const PENDING_FLOW_CHECKED = Object.freeze([
  { feature: 'legal', verdict: '해당 없음',
    why: '`legal.json` 값은 **화면이 실제로 읽는다**(`legal.privacyTitle`·`legal.termsTitle` 렌더). '
      + '보류인 것은 **문안 검토**(`LEGAL-REVIEW` 토큰)이고 그건 이미 `scanBlockers` 가 든다' },
  { feature: '광고', verdict: '해당 없음',
    why: '**구현이 0** 이라 흐르는 값이 없다(grep 실측 — 워드마크 주석 한 줄뿐). '
      + '★**미지정이지만 값이 없다** — `KENNY_ITEMS` 가 이미 그 사실을 든다' },
]);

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
  // ★출처를 붙인다 — 토큰 파생분은 전부 `토큰`.
  for (const b of out) b.source = '토큰';
  // ★Kenny 지목 2건을 **같은 목록에 넣되 출처로 갈라 센다**(조건 1ⓑ).
  //   토큰이 없어 코드가 못 찾는 자리라 **손으로 적는 유일한 예외**이고, 지시가 명시한 둘뿐이다.
  /* ★★2026-08-26(지시 `0098` 조건 4ⓔ) — **등재는 늘었는데 차단은 안 늘린다.**
   *   `kenny:spicyOptOut` 은 **정책 미지정**이 아니라 **일부러 미룬 기능**이다(Kenny 「보류 유지」).
   *   ⇒ `blocking: false` 인 항목은 출시 차단 목록에 **안 넣는다.**
   *   ★안 그러면 「출시 차단 N건이 전부 보류 범위 안」이라는 **순환 근거의 수가 흐려진다**
   *   (`0097` 발견 ③ — 그 수는 `heldScopeCoverage` 가 든다).
   *   ⚠️ **보류 장부에는 그대로 있다** — `pending-audit` 는 `KENNY_ITEMS` 전건을 센다(19건). */
  for (const k of KENNY_ITEMS) {
    if (k.blocking === false) continue;
    out.push({ locale: '—', key: k.key, doc: null, kind: k.kind, source: k.source,
      excerpt: k.what, route: k.route, entries: k.entries, where: k.where });
  }
  return out;
}

/* ══════════════════════════════════════════════════════════════════════════
 * ★★★**1차 오픈 갈래**(2026-09-01 · 지시 `0138` 조건 1 · `OPEN-1 §7-2·4`).
 *
 * ★**왜** — `--release` 는 **차단 16** 으로 선다. 그런데 1차 오픈은 **ko 전용 · 과금 없음**이고,
 *   Kenny 가 ko 다섯 값을 채워도 **9건이 계속 빨갛다.** 그리고 오픈은 해야 한다.
 * > ★★★**그 자리에서 사람은 게이트를 끈다.** 우리가 여러 번 거절해 온 그 행동을
 * >   **우리 게이트가 오픈 날에 유도한다.**
 *
 * ⚠️★**끄는 게 아니라 가르는 것이다**(`OPEN-1 §7-2` 원문 「지우지 말고 갈라라」).
 *   `--release` 는 **한 글자도 안 바뀐다** — 항목도 하나도 안 사라진다. 같은 항목을 **다른 칸**에 세운다.
 *
 * ★**범위를 손으로 안 적는다**(조건 1ⓕ) — `OPEN1_SCOPE` 가 정본이고, **범위가 넓어지면
 *   그 칸이 자동으로 다시 막힌다**(로케일이 늘거나 과금이 범위 안이 되면 `blocks` 가 true 로 돈다).
 * ══════════════════════════════════════════════════════════════════════════ */

/**
 * 1차 오픈 범위 — **Kenny 지정**(`OPEN-1 §1` 원문 2026-08-26).
 *   「1차 오픈시 **한국 대상** 오픈이며, **과금없이 광고**로 진행 예정」
 * ⚠️★**이 표는 판정을 만들지 않는다** — 항목을 **어느 칸에 세울지**만 정한다.
 */
export const OPEN1_SCOPE = Object.freeze({
  locales: Object.freeze(['ko']),          // 한국 대상 — 다른 로케일은 「범위 밖」 칸
  billing: 'out',                          // 과금 = 범위 밖(「과금없이」)
  ads: 'undecided',                        // 광고 = 범위 **안**인데 정책 **미지정**(Kenny 보류)
  by: 'Kenny (2026-08-26)',
});

/**
 * ★**칸 넷**(조건 1ⓒ) — 「무엇에 막혔나」를 가른다. 안 가르면 일곱이 하나에 묶여 선다.
 *   `blocks: true` = 1차 오픈을 **막는다** · `false` = 이 오픈에서는 **안 막는다**(사라지는 게 아니다).
 * ⚠️★**미정 칸의 기본값은 「막는다」다**(조건 1ⓓ) — 감독이 정하기 전까지 통과시키지 않는다.
 */
export const OPEN1_BUCKETS = Object.freeze({
  'Kenny 값': { blocks: true, why: '범위 안(ko) 이고 값만 비었다 — Kenny 가 채우면 사라진다' },
  '범위 밖(로케일)': { blocks: false, why: `1차 오픈은 ${OPEN1_SCOPE.locales.join('·')} 전용 — 그 로케일이 범위에 들어오면 자동으로 다시 막힌다` },
  '범위 밖(과금)': { blocks: false, why: '「과금없이」가 Kenny 지정 — 범위에 들어오면 자동으로 다시 막힌다' },
  /* ★★**「안 막는다」와 「없다」를 가르는 칸**(2026-09-01 · 지시 `0140` 조건 1ⓑ).
   *   범위 밖이라 오픈을 막지는 않는다. ⚠️그러나 **범위 밖인데 값이 흐르면 그건 보류가 아니라 결함**이다.
   *   ⇒ 안 막되 **안 사라진다.** 이 칸이 **0이 되면 칸 자체가 사라진다**(좋은 소멸 · `O7` 이 든다). */
  '범위 밖(값이 흐른다)': { blocks: false, why: '범위 밖인데 **값이 흐른다** — 안 막지만 **안 사라진다**(흐르는 자리는 아래에 센다)' },
  '★미정(감독 판정 대기)': { blocks: true, why: '★범위 **안**인데 정책이 미지정이다 — 기본값을 통과로 두지 않는다' },
});

/** 로케일 코드 정규화 — `content/` 폴더는 `ko`·`vi`, 범위 표기와 같은 축으로 맞춘다. */
function inOpen1Locale(loc) {
  return loc === '—' || OPEN1_SCOPE.locales.includes(String(loc));
}

/**
 * 차단 항목을 1차 오픈 칸으로 **가른다**(지우지 않는다).
 * @returns {{buckets:Record<string,object[]>, blocking:number, notBlocking:number, rows:object[]}}
 */
export function open1Audit() {
  const rows = scanBlockers().map((b) => {
    let bucket;
    if (b.source === 'Kenny 지목') {
      /* ★★**감독이 정했다**(2026-09-01 · 지시 `0140 §2`) — 그 전까지는 둘 다 「미정(막는다)」이었다.
       *   ⓐ **과금 → 범위 밖.** 근거 둘 — Kenny 원문(「과금없이」) + `OPEN-1 §2-b`(이미 갈라 둔 칸).
       *      ⚠️★**「안 막는다」가 「없다」는 아니다** — 범위 밖인데 **값이 흐르면 결함**이다.
       *        그래서 지우지 않고 **칸을 하나 더** 만들었다(`범위 밖(값이 흐른다)`).
       *   ⓑ **광고 → 그대로 막는다.** 광고는 범위 **안**이고(「광고로 진행 예정」) privacy 제3자 문안이
       *      그 방식에 결박돼 있다. */
      if (/과금/.test(b.key)) {
        bucket = OPEN1_SCOPE.billing === 'out'
          ? (PENDING_VALUE_FLOWS.some((f) => f.feature === '과금' && f.reads === null)
            ? '범위 밖(값이 흐른다)' : '범위 밖(과금)')
          : '★미정(감독 판정 대기)';
      } else {
        bucket = OPEN1_SCOPE.ads === 'undecided' ? '★미정(감독 판정 대기)' : 'Kenny 값';
      }
    } else if (!inOpen1Locale(b.locale)) {
      bucket = '범위 밖(로케일)';
    } else {
      bucket = 'Kenny 값';
    }
    return { ...b, bucket, blocks: OPEN1_BUCKETS[bucket].blocks };
  });
  const buckets = {};
  for (const name of Object.keys(OPEN1_BUCKETS)) buckets[name] = rows.filter((r) => r.bucket === name);
  return {
    rows, buckets,
    blocking: rows.filter((r) => r.blocks).length,
    notBlocking: rows.filter((r) => !r.blocks).length,
    total: rows.length,
  };
}

export function releaseAudit() {
  const blockers = scanBlockers();
  const byLocale = {};
  for (const b of blockers) byLocale[b.locale] = (byLocale[b.locale] || 0) + 1;
  // ★사용자가 닿는가 — `13f` 가 가르쳐 준 축(파일에 있다 ≠ 사용자가 닿는다).
  const reachable = blockers.filter((b) => b.route && b.entries.length);
  const bySource = {};
  for (const b of blockers) bySource[b.source] = (bySource[b.source] || 0) + 1;
  return {
    blockers, byLocale, bySource,
    token: blockers.filter((b) => b.source === '토큰').length,
    kenny: blockers.filter((b) => b.source === 'Kenny 지목').length,
    total: blockers.length,
    reachable: reachable.length,
    unreachable: blockers.length - reachable.length,
    placeholder: blockers.filter((b) => b.kind === '자리표시').length,
    banner: blockers.filter((b) => b.kind === '검토중 배너').length,
    locales: LOCALES(),
  };
}

if (isMain(import.meta.url)) {
  /* ★★**1차 오픈 갈래** — `--release` 옆에 세운다(지시 `0138` 조건 1ⓐ · 「지우지 말고 갈라라」).
   *   ⚠️`--release` 는 **한 글자도 안 바뀐다.** 같은 항목을 **다른 칸**에 세워 볼 뿐이다. */
  if (process.argv.includes('--open1')) {
    const o = open1Audit();
    console.log(`1차 오픈 갈래 — 같은 항목 **${o.total}건**을 칸으로 가른다`
      + `(범위: 로케일 ${OPEN1_SCOPE.locales.join('·')} · 과금 ${OPEN1_SCOPE.billing} · 광고 ${OPEN1_SCOPE.ads} — ${OPEN1_SCOPE.by})`);
    console.log(`  ★**막는 것 ${o.blocking}** · 이 오픈에서는 안 막는 것 ${o.notBlocking}`
      + '  (★**안 막는다 ≠ 사라진다** — `--release` 는 그대로 전건을 든다)');
    for (const [name, list] of Object.entries(o.buckets)) {
      /* ★빈 칸은 안 찍는다 — 「좋은 소멸」이다(지시 `0140` 조건 1ⓓ). 다만 **「값이 흐른다」 칸만은**
         비어도 아래에서 「안 쟀다」로 말한다(빈 칸을 초록으로 만들지 않는다 · 조건 1ⓒ). */
      if (!list.length) continue;
      const meta = OPEN1_BUCKETS[name];
      console.log(`\n  ── ${name} **${list.length}건** ${meta.blocks ? '⛔막는다' : '· 이 오픈에서는 안 막는다'}`);
      console.log(`     ${meta.why}`);
      for (const b of list) console.log(`     · ${String(b.locale).padEnd(3)} ${b.key}`);
    }
    console.log(`\n  ★**초록이 되는 조건** — 지금 막는 ${o.blocking}건이 0 이 될 때.`);
    const kenny = o.buckets['Kenny 값'].length;
    const undec = o.buckets['★미정(감독 판정 대기)'].length;
    console.log(`     · **Kenny 값 ${kenny}건** — 값을 우리가 모른다(문안이 아니라 값)`);
    console.log(`     · **감독 판정 ${undec}건** — ${undec ? o.buckets['★미정(감독 판정 대기)'].map((r) => r.key).join(' · ') : '없다'}`);
    console.log(`     · **우리 손 0건** — 코드로 닫을 수 있는 것이 이 목록에 없다`);
    /* ★★**범위 밖인데 값이 흐르는 자리**(지시 `0140` 조건 1ⓑⓒ) — 안 막지만 **안 사라진다**.
     *   ⚠️★**비어 있으면 「통과」가 아니라 「안 쟀다」로 적는다**(빈 칸을 초록으로 만들지 않는다). */
    const outFlows = PENDING_VALUE_FLOWS.filter((f) => f.feature === '과금' && f.reads === null);
    console.log(`\n  ★**범위 밖인데 값이 흐른다 ${outFlows.length}건** — 안 막지만 **안 사라진다**`);
    if (!outFlows.length) {
      console.log('     ⚠️**비었다 — 「통과」가 아니라 「안 쟀다」다.** 흐르는 자리를 세는 자가 무엇인지 적어라');
    } else {
      for (const f of outFlows) console.log(`     · ${String(f.key).padEnd(22)} ${f.flow}`);
      console.log('     ⚠️ 발화 지점 실측은 `_workspace/0138/outbound-scope.txt`(과금 계열 **12곳**) ·'
        + ' KR 도달 0 은 `_workspace/0112/ga4-after.txt`(2026-08-28 11:42 · 네 표면)');
      console.log('     ⚠️★**아카이브 둘(`report_reopen`·`report_read_complete`)은 플래그가 아니라 데이터에 걸린다**'
        + ' — `web/reportArchiveGate.test.js` 가 그 사슬을 든다');
    }
    console.log('\n  ⚠️ **범위가 넓어지면 자동으로 다시 막힌다** — `OPEN1_SCOPE` 가 정본이고'
      + ' 로케일이 늘거나 과금이 범위 안이 되면 그 칸의 `blocks` 가 돌아선다(손 목록 아님).');
    console.log(`\n${RELEASE_SCOPE_CEILING}`);
    process.exit(o.blocking ? 1 : 0);
  }
  const strict = process.argv.includes('--release');
  const a = releaseAudit();
  console.log(`출시 게이트 — **출시 차단 ${a.total}건** — 출처: **토큰 ${a.token} · Kenny 지목 ${a.kenny}**`
    + ` (토큰분 로케일 ${a.locales.join('·')} · ${Object.entries(a.byLocale).filter(([k]) => k !== '—').map(([k, v]) => `${k} ${v}`).join(' · ')})`
    + ` · 자리표시 ${a.placeholder} · 검토중 배너 ${a.banner}`);
  // ★두 출처를 뭉치면 「기계가 다 찾았다」로 읽힌다 — 갈라 찍는다.
  console.log(`  ⛔ **보류 중**(${HOLD.by}) — ${HOLD.reason}`);
  console.log(`     해제 = **${HOLD.untilKind} 결박**: ${HOLD.until} · ${HOLD.note}`);
  console.log(`     부분 해제(${HOLD.lifted.by}): ${HOLD.lifted.scope}`);
  console.log(`  사용자 도달 — **닿는 것 ${a.reachable} / 못 닿는 것 ${a.unreachable}**`
    + '  (파일에 있다 ≠ 사용자가 닿는다 · `13f` 가 가르쳐 준 축)');
  for (const b of a.blockers) {
    console.log(`    [${b.source}] ${String(b.locale).padEnd(3)} ${b.key.padEnd(24)} [${b.kind}] ${b.route || '★라우트 없음'}  ${String(b.excerpt).slice(0, 58)}`);
  }
  /* ★★**보류 기능의 값이 흐르는 자리**(지시 0088 조건 2) — 차단 수와 **따로** 찍는다.
   *   ⚠️ 섞으면 「출시 차단 N」이 뭘 세는지 흐려진다(두 출처를 가른 것과 같은 이유). */
  const flowsOut = PENDING_VALUE_FLOWS.filter((f) => f.reads === null);
  const flowsIn = PENDING_VALUE_FLOWS.filter((f) => f.reads === 0);
  console.log(`  ★**보류 기능인데 값이 흐른다 ${PENDING_VALUE_FLOWS.length}건**`
    + ` — 들어오는데 안 읽음 ${flowsIn.length} · **밖으로 나감 ${flowsOut.length}**(★제3자가 본다)`);
  for (const f of PENDING_VALUE_FLOWS) {
    console.log(`    [${f.feature}] ${f.key.padEnd(20)} ${f.flow}`);
    console.log(`        ${f.why}`);
  }
  console.log(`  ── 같은 형태를 찾아봤지만 아니었던 것 ${PENDING_FLOW_CHECKED.length}건`
    + '(★「안 찾았다」와 「찾았는데 없다」를 가른다) ──');
  for (const c of PENDING_FLOW_CHECKED) console.log(`    ${c.feature}: ${c.verdict} — ${c.why}`);
  console.log('  ⚠️ **판정하지 않는다** — 불변 6(최소화) 판정은 감독 자리다. 배포 전에 다시 본다.');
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