/**
 * ★★**「없다」를 단정하는 자리 전수** (2026-08-22 · 지시 `0078` 조건 3).
 *
 * ★**왜** — `0077` 에서 도구가 **「`5b-2` 가 새 스냅샷에 없다」고 단정**했다. 있었다.
 *   없던 것은 그 장이 아니라 **우리 문법**이었다. 같은 판에서 항등 검사는 「두 수가 다르다」고 말했고
 *   ★**단정한 축은 틀렸고, 대조한 축은 틀려도 말해 줬다.**
 *
 * ⇒ 이 파일은 **「없다」로 끝나는 문장을 쓰는 자리**를 등재하고, 각각에
 *   **대조 축(항등 짝)이 있는지**를 적는다. 없으면 **미판정으로 바꿀 후보**다.
 *
 * ⚠️ **「0 을 찍는 것」과 「없다고 말하는 것」은 다르다.**
 *   - `열림 0` · `위반 0` — **센 결과**다. 수가 스스로 출처를 갖는다. **단정이 아니다.**
 *   - 「`5b-2` 가 없다」 — **세상에 대한 주장**이다. 잣대가 좁으면 **거짓이 된다.**
 *   ⇒ 이 등재는 **뒤쪽만** 다룬다. 앞쪽(0 을 찍는 자리)은 수백 곳이고 **문제가 아니다.**
 *
 * ⚠️ **이 파일이 안 보는 것**: 자동 탐지를 하지 않는다 — **읽어서 등재**한다.
 *   「목록에 없다」는 「그런 자리가 없다」가 아니다. ★그 한계를 여기 적는다.
 */

/** 판정 등급. */
export const GRADES = Object.freeze({
  paired: '대조 있음 — 잣대가 갈리면 스스로 말한다',
  split: '이미 갈랐다 — 「없다」와 「못 물어봤다」를 따로 낸다',
  candidate: '★미판정 후보 — 잣대의 한계로 0 일 수 있는데 단정한다',
});

/**
 * 등재. **읽어서 확인한 것만** 올린다(추측으로 채우지 않는다).
 * `pair` 는 **그 자리의 잣대가 온전한지 말해 주는 다른 축**이다.
 */
export const CLAIM_SITES = Object.freeze([
  {
    at: 'tools/comp-reimport.mjs checkPredictions',
    says: '`{art}` 가 새 스냅샷에 없다(`장부재`)',
    grade: 'split',
    pair: 'measure().identity — 배지 span 수 ↔ 문법 일치 수',
    note: '★**`0077` 이 실제로 틀린 자리.** 2026-08-22 에 갈랐다 — 항등이 어긋나면 `미판정` 을 낸다. '
      + '항등이 통과할 때만 「없다」라고 쓴다',
  },
  {
    at: 'tools/etag-clock.mjs snapshotSync',
    says: '`{rel}` 이 HEAD 에 없다',
    grade: 'split',
    pair: 'git 오류 문구 판별 — 「그런 경로 없음」일 때만 단정, 그 외는 `ok: null`',
    note: '선례. 「모르면 모른다고 답한다」를 먼저 구현한 자리다',
  },
  {
    at: 'tools/request-probe.mjs anchorSpan / scopedCountOf',
    says: '구간을 못 잡으면 `null`',
    grade: 'split',
    pair: 'anchorGrammarIdentity() — 2026-08-22 신설(조건 2ⓑ)',
    note: '★이미 `null` 로 「모른다」를 냈지만 **문법이 사본**이라 정본이 넓어져도 좁은 채였다. 사본을 없앴다',
  },
  {
    at: 'tools/value-slots.mjs 값 자리 state',
    says: '`미도착`',
    grade: 'paired',
    pair: '실측 n>0 이면 즉시 problem — 「미도착이라 적었는데 값이 왔다」',
    note: '선언과 실측을 대조한다. **선언이 썩으면 그 자리가 운다**',
  },
  {
    at: 'tools/comp-coverage-matrix.mjs ART_STATUS `미구현`',
    says: '그 아트보드는 구현이 없다',
    grade: 'paired',
    pair: '선언 부패 검사 — 실제 코드가 그 문구를 그리면 FAIL',
    note: '★`0077` 에서 이 짝이 `5b-2` 의 `미구현` 선언을 잡아 `미이식` 로 고치게 했다',
  },
  {
    at: 'tools/screen-route.test.mjs unrouted',
    says: '착지했는데 **라우터가 모르는 화면**',
    grade: 'split',
    pair: 'ROUTER_SOURCES — 진입 모듈 **전부**를 읽는다(2026-08-22)',
    note: '★앞 판은 `web/app.js` 하나만 읽어 게스트 화면을 **오탐**으로 냈다. '
      + '「라우터가 모른다」가 실은 「내가 그 라우터를 안 읽었다」였다',
  },
  {
    at: 'tools/comp-mirror-diff.mjs mapRows `best`',
    says: '이 미러의 정본은 `{art}` 다',
    grade: 'paired',
    pair: '`gap < MARGIN_WARN` → 「모호 · 짐작 금지」 플래그',
    note: '★`0077` 에서 격차 **0.010** 으로 뒤집혔고 그 플래그가 「판정으로 쓰지 마라」를 말했다',
  },
  {
    at: '.claude/skills/lumi-qa/qa-gate.mjs silent read',
    says: '**남은 조용함 0**',
    grade: 'split',
    pair: '범위를 **넷으로 넓혀 실측**(2026-08-23 · 지시 0080 조건 2) — 254파일 · 키색인 91 · 0',
    note: '★★**갈라 보니 진짜 결함이 있었다**(감독 예상 「나」 적중). 출력은 「`web/`·`engine/` 미관측」이라고 '
      + '정직하게 적어 뒀는데 **적어 둔 것보다 나빴다** — 파일 필터가 `.mjs` 뿐이라 그 둘은 '
      + '**범위에 넣어도 0 파일**이었다. ★**「안 본다」가 아니라 「볼 수 없다」였다.** '
      + '`.js` 를 더하고 다시 재니 **0 은 그대로지만 뜻이 달라졌다**(71파일의 0 → 254파일의 0). '
      + '남은 한계는 **동적 키**뿐이고 그건 이미 수로 찍는다',
  },
  {
    at: 'tools/comp-block-coverage.mjs 미분류',
    says: '소유가 미분류인 블록 0',
    grade: 'candidate',
    pair: '**분모를 같은 줄에 찍는다**(2026-08-23) — `미분류 0/32장만 봄(미러 없는 41장은 원리적으로 미판정)`',
    note: '★**0 이 「전부 분류됐다」로 읽혔다.** 실측: 이 축은 **미러가 있는 32/73 장만** 돈다 — '
      + '나머지 41장은 블록이 만들어지지 않아 **미분류가 될 수도 없다.** '
      + '⇒ 0 을 지우지 않고 **분모를 붙였다**(「이 잣대로는 32장만 본다」). '
      + '⚠️ **미판정으로 남긴다** — 41장을 보려면 미러를 만들어야 하고 그건 구현 회차다',
  },
]);

/** 등급별 개수 — **0 이어도 찍는다**. */
export function summary(sites = CLAIM_SITES) {
  const by = { paired: [], split: [], candidate: [] };
  for (const s of sites) by[s.grade].push(s.at);
  return by;
}

if (process.argv[1] && process.argv[1].endsWith('absence-claims.mjs')) {
  const by = summary();
  console.log('\n=== 「없다」를 단정하는 자리 — 등재(지시 0078 조건 3) ===\n');
  console.log(`  등재 ${CLAIM_SITES.length}건 — `
    + `이미 갈랐다 ${by.split.length} · 대조 있음 ${by.paired.length} · ★**미판정 후보 ${by.candidate.length}**\n`);
  for (const g of ['split', 'paired', 'candidate']) {
    console.log(`  ── ${g === 'candidate' ? '★' : ''}${GRADES[g]} (${by[g].length}건) ──`);
    for (const s of CLAIM_SITES.filter((x) => x.grade === g)) {
      console.log(`   ${s.at}`);
      console.log(`      말하는 것: ${s.says}`);
      console.log(`      대조 축: ${s.pair}`);
      console.log(`      ${s.note}`);
    }
    console.log('');
  }
  console.log('⚠️ **고치지 않았다 — 목록이다**(조건 3ⓒ). 미판정 후보의 처분은 감독이 정한다.');
  console.log('⚠️ **자동 탐지가 아니다** — 읽어서 등재했다. ★**「목록에 없다」는 「그런 자리가 없다」가 아니다.**');
  console.log('★**「0 을 찍는 것」과 「없다고 말하는 것」은 다르다** — 앞쪽은 수백 곳이고 문제가 아니다.\n');
}
