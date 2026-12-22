/**
 * 검사 도구 인벤토리 — **"못 보는 것" 선언 커버리지**(2026-08-07 신설).
 *
 * ★왜 — `7/30` 으로 보고했는데 표본을 여니 **분자도 분모도 틀렸다.**
 *   분모엔 검사가 아닌 것(생성기·인프라·소스 데이터)이 섞여 있었고,
 *   분자엔 낱말은 맞지만 **뜻이 다른** 문장이 하나 잡혀 있었다(`markup-wellformed`).
 *   → **분모를 정의로 적고 나면 "약"이 없어진다.** 이 파일이 그 정의다.
 *
 * ⚠️ **이 검사가 못 보는 것:** 선언 **유무**만 본다 — 적힌 내용이 **쓸모 있는지는 안 본다.**
 *    헤더 첫 40줄 밖에 적었으면 못 본다.
 * ⚠️ **이 검사가 잘못 셀 수 있는 것:** 낱말(`못 보는`·`안 보는`…)이 **다른 뜻**으로 쓰이면
 *    `✓` 로 잡는다 — 실측 1건(`markup-wellformed`: 다른 검사의 한계·이 방식의 장점을 서술).
 *    그래서 `수동확인` 필드로 **사람이 뒤집은 판정**을 데이터로 남긴다.
 *
 *   node tools/check-inventory.mjs
 */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, sep } from 'node:path';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/**
 * 종류 — **"못 보는 것"을 요구하는 대상은 `상시검사` + `일회성검증` 둘뿐이다.**
 * 나머지 셋은 판정을 내지 않으므로 애초에 대상이 아니다(분모에 넣으면 비율이 오염된다).
 * 새 도구가 생기면 **여기에 종류를 적고 나서** 만든다.
 */
export const KINDS = ['상시검사', '일회성검증', '생성기', '인프라', '소스데이터'];
export const REQUIRES_BLINDSPOT = ['상시검사', '일회성검증'];

/**
 * ★**한계를 적는 _위치_ 가 종류마다 다르다**(2026-08-07).
 *
 *   상시검사    **헤더로 충분** — 매 회차 도니까 언젠가 읽힌다.
 *   일회성검증  **출력에 찍는다** — 헤더는 안 읽히고, **출력은 보고서에 복사된다.**
 *
 * 왜 일회성 쪽이 더 급한가 — 우선순위가 직관과 반대다:
 *   상시검사는 틀려도 **다음 회차에 또 나오니까 언젠가 잡힌다.**
 *   일회성검증은 **한 번 나온 수가 그대로 근거가 된다**(`funnel-proof-6cd` 의 `1160↔1184` 가
 *   4원인 귀속 표를 만들게 했다). 재검증 기회가 거의 없고 이상 신호도 없다.
 *   그리고 「인용 시점이 검문소」 조항과 붙는다 — **일회성 출력은 거의 항상 곧바로 인용된다.**
 *
 * → **한 번만 도는 검사가 한계를 안 적어도 되는 게 아니라, 한 번만 돌기 때문에 적어야 한다.**
 * ⚠️ **소급 금지** — 미선언 10개를 지금 열지 않는다. **다음에 그 도구를 돌릴 때** 출력에 적는다.
 *    이 파일이 그 사실을 안 잊히게 하는 자리다.
 */
export const BLINDSPOT_PLACE = Object.freeze({ 상시검사: '헤더', 일회성검증: '출력' });

/**
 * 번다운 상한 — **늘면 FAIL.** 새 도구를 한계 없이 만들면 그 자리에서 걸린다.
 * (예외 목록에 상한을 거는 처리와 같은 계열 — 줄어들기만 해야 한다.)
 */
export const UNDECLARED_MAX = 14;
/** 낱말 판정을 사람이 뒤집은 횟수 = **그 낱말 검사의 신뢰도 지표.** 늘면 기준을 바꿔야 한다는 뜻이다. */
export const FLIPPED_MAX = 1;

/** `수동확인` = 낱말 판정을 사람이 뒤집은 것(허위 검출 교정). 근거를 같이 적는다. */
export const TOOLS = [
  ['tools/comp-block-coverage.mjs', '상시검사'],
  ['tools/comp-coverage-matrix.mjs', '상시검사'],
  ['tools/comp-mirror-diff.mjs', '상시검사'],
  ['tools/comp-mirror-gen.mjs', '상시검사'],
  ['tools/gate-axis-audit.mjs', '상시검사'],
  ['tools/markup-wellformed.mjs', '상시검사', {
    수동확인: false,
    사유: '낱말 `원리적으로` 2회는 ①다른 검사들의 한계 ②이 방식의 장점 — 자기 한계가 아니다. '
      + '자기 한계 문장("stray close·미닫힘은 세지 않는다")은 판정 절에 있고 `못 보는 것` 프레임이 아니다',
  }],
  ['tools/reason-reach.mjs', '상시검사'],
  ['tools/runtime-compose.mjs', '상시검사'],
  ['tools/retap-audit.mjs', '상시검사'],
  ['tools/check-inventory.mjs', '상시검사'],
  ['tools/copy-plain.mjs', '상시검사'],  // 0451 W5 — strict/기준선 초과 및 검사 불가를 qa-gate에서 차단
  ['tools/strip-strings.mjs', '상시검사'],  // qa-gate purity 판별 헬퍼(2026-08-09 · 양방향 뮤테이션 잠금)
  ['.claude/skills/lumi-qa/golden-lint.mjs', '상시검사'],
  ['.claude/skills/lumi-qa/policy-notices.mjs', '상시검사'],
  ['.claude/skills/lumi-qa/ritual-lint.mjs', '상시검사'],
  ['.claude/skills/lumi-qa/token-role-lint.mjs', '상시검사'],  // 의미 토큰 교차 참조(양방향 뮤테이션 잠금)
  ['.claude/skills/lumi-qa/qa-gate.mjs', '상시검사'],
  ['.claude/skills/yeona-flow-qa/flow-qa.mjs', '상시검사'],
  ['tools/comp-computed-diff.mjs', '일회성검증'],
  ['tools/funnel-proof-6cd.mjs', '일회성검증'],
  ['tools/funnel-proof-6g.mjs', '일회성검증'],
  ['tools/verify-3b-worstcase.mjs', '일회성검증'],
  ['tools/verify-6cd-render.mjs', '일회성검증'],
  ['tools/verify-6h-policy.mjs', '일회성검증'],
  ['tools/verify-headers.mjs', '일회성검증'],
  ['tools/verify-tap-hit.mjs', '일회성검증'],
  ['tools/step2-capture-6gh.mjs', '일회성검증'],
  ['tools/etag-clock.mjs', '일회성검증'],
  ['tools/lead-sim.mjs', '일회성검증'],  // ★ 만들면서 한계를 **출력에** 적었다(BLINDSPOT_PLACE 규칙 적용)
  ['tools/verify-w3-lead.mjs', '일회성검증'],  // R1 W3 실렌더 — 한계를 **출력 말미에** 찍는다(같은 규칙)
  ['tools/measure/0257-sum-locks.mjs', '일회성검증'],  // 상수 ⑨ 전수 — 한계를 `LIMITS` 한 상수에서 헤더·출력 양쪽으로
  ['tools/measure/0259-write-default.mjs', '일회성검증'],  // 제품 쓰기 전수 — 한계를 헤더와 `report()` 양쪽에 적는다
  ['tools/measure/0259-plan-fixture.mjs', '일회성검증'],  // `plan` 픽스처(10장 §7) — 한계를 `LIMITS` 한 상수에서 헤더·출력 양쪽으로
  ['tools/parity-capture.mjs', '생성기'],
  ['tools/handoff.mjs', '생성기'],
  ['tools/lunar-table-gen.mjs', '생성기'],  // 0360 L2 — KASI 원표 → locale/kr/lunarTable.js(판정을 내지 않는다 · 동치는 engine/lunar.test.js)
  ['tools/preload-gen.mjs', '생성기'],  // 0442 — web/app.js 정적 import 그래프 → public/index.html modulepreload 구간(판정을 내지 않는다 · 최신성은 preload-gen.test.mjs)
  ['tools/play-bank.mjs', '생성기'],  // content bank md → content/ko/_play/*.json(판정을 내지 않는다 · 번호 보존은 play-bank.test.mjs)
  ['tools/comp-block-manifest.mjs', '소스데이터'],
  ['tools/_is-main.mjs', '인프라'],       // 진입점 판정 헬퍼 — 판정을 내지 않는다(실행 배관)
  ['tools/_pack-write-gate.mjs', '인프라'],  // 쓰기 **자리** 게이트 — 주인 자리가 여기 한 곳에만 있다(`0259 §6-e` 1)
  ['tools/dev-server.mjs', '인프라'],
  ['tools/mock-api.mjs', '인프라'],
  ['tools/harness-clock.mjs', '인프라'],
  ['tools/tmp-rm.mjs', '인프라'],  // 0390 RM — `C:\tmp\lumi-` 아래 임시 폴더 지우개(판정을 내지 않는다 · 거부/지움만 · 잠금은 tmp-rm.test.mjs T1~T7)
];

const RE = /안 보는|보지 않|못 보는|잘못 셀|원리적으로/;

export function inventory() {
  return TOOLS.map(([path, kind, meta = {}]) => {
    const p = join(ROOT, path.replaceAll('/', sep));
    const head = existsSync(p) ? readFileSync(p, 'utf8').split('\n').slice(0, 40).join('\n') : '';
    const 낱말 = RE.test(head);
    const 선언 = '수동확인' in meta ? meta.수동확인 : 낱말;
    return { path, kind, 낱말, 선언, 뒤집힘: 낱말 !== 선언, 사유: meta.사유 || '' };
  });
}

if (isMain(import.meta.url)) {
  const rows = inventory();
  const missing = rows.filter((r) => !existsSync(join(ROOT, r.path.replaceAll('/', sep))));
  for (const m of missing) console.log(`  ✗ 경로 부재: ${m.path}`);
  for (const k of KINDS) {
    const g = rows.filter((r) => r.kind === k);
    const req = REQUIRES_BLINDSPOT.includes(k);
    const ok = g.filter((r) => r.선언).length;
    console.log(`  ${k.padEnd(6)} ${String(g.length).padStart(2)}개 ` +
      (req ? `· 선언 ${ok}/${g.length} · 미선언 ${g.length - ok}` : '· 대상 아님(판정을 내지 않는다)'));
  }
  const req = rows.filter((r) => REQUIRES_BLINDSPOT.includes(r.kind));
  const ok = req.filter((r) => r.선언).length;
  const flipped = rows.filter((r) => r.뒤집힘);
  console.log(`\n  **분모 = ${req.length}**(상시검사 + 일회성검증) · 선언 ${ok} · 미선언 ${req.length - ok}`);
  console.log(`  낱말 판정을 사람이 뒤집은 것 ${flipped.length}건${flipped.length ? ` — ${flipped.map((f) => f.path.split('/').pop()).join(', ')}` : ''}`);
  console.log('\n  미선언 목록:');
  for (const r of req.filter((x) => !x.선언)) console.log(`    ${r.kind}  ${r.path}`);
  process.exit(missing.length ? 1 : 0);
}
