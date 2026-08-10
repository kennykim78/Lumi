/**
 * 의미 토큰 교차 참조 린트 **뮤테이션 대조** — 고치기 전에 잡는지 보이고, 정상 입력에 0을 보인다.
 *
 * ★ 왜 셀프테스트가 필요한가: 현행 트리는 교차 0이다. 그 상태에서 "0 위반"은
 *   **검출력 0**과 구별되지 않는다. 이 파일이 그 구분을 만든다 —
 *   정방향(`--engine-* → --element-*`)·역방향(`--element-* → --engine-*`) 둘 다 주입해 FAIL 을 보이고,
 *   주입을 빼면 0을 보인다. 커버리지는 **절대수**로 찍는다(비율·"통과"만 찍으면
 *   예외 하나 없이 결과가 나온 상태와 구별이 안 된다).
 *
 * ⚠️ 이 셀프테스트는 `node --test`(경로 인자 없이)에 **잡히지 않는다** — 실측: Node 24 의
 *   기본 순회가 `.claude` 같은 숨김 디렉터리를 건너뛴다(프로브 결과 0건). 형제 파일
 *   `golden-lint.selftest.mjs` · `ritual-lint.selftest.mjs` 와 같은 조건이다.
 *   → 상시 게이트는 `qa-gate.mjs` 의 `token role` 축이고, 이 파일은 **손으로 돌리는 검출력 증명**이다.
 *
 *   node .claude/skills/lumi-qa/token-role-lint.selftest.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  scanDeclarations, analyzeDeclarations, axisOf, refKind, blankComments,
  scanRuleBlocks, analyzeConsumerScopes, CONSUMER_SCOPES,
  runTokenRoleLint, summarize, cssSources, ROLE_AXES,
} from './token-role-lint.mjs';

const scan = (css) => analyzeDeclarations(scanDeclarations(css, 'fixture.css'));
const scanUse = (css) => analyzeConsumerScopes(scanRuleBlocks(css, 'fixture.css'));

/** 정상 픽스처 — 계약이 지정한 정답 형태(팔레트만 참조). */
const CLEAN = `:root {
  --palette-indigo: #5A6BC4;
  --palette-sage: #5C8168;
  --element-air: #A9C6BC;
  --engine-starsign-fg: var(--palette-indigo);
  --engine-element-fg: var(--palette-sage);
}`;

test('정상 입력 — 팔레트 참조는 0 위반(그리고 대상이 0이 아니다)', () => {
  const r = scan(CLEAN);
  assert.equal(r.fails.length, 0, '정상 픽스처에 위반이 나오면 안 된다');
  assert.equal(r.kinds.palette, 2, '팔레트 참조 2건을 실제로 세야 한다(0 대상이 아님을 증명)');
  assert.equal(r.roleDecls, 3, 'engine 2 + element 1');
});

test('뮤테이션 정방향 — `--engine-starsign-fg: var(--element-air)` 주입 → FAIL', () => {
  const mutated = CLEAN.replace(
    '--engine-starsign-fg: var(--palette-indigo);',
    '--engine-starsign-fg: var(--element-air);',
  );
  const r = scan(mutated);
  assert.equal(r.kinds.cross, 1);
  assert.equal(r.fails.length, 1, `정방향 교차를 잡아야 한다 — 실제 ${r.fails.length}`);
  assert.match(r.fails[0], /--engine-starsign-fg\(engine\) → var\(--element-air\)\(element\)/);
});

test('뮤테이션 역방향 — `--element-air: var(--engine-starsign-fg)` 주입 → FAIL', () => {
  const mutated = CLEAN.replace(
    '--element-air: #A9C6BC;',
    '--element-air: var(--engine-starsign-fg);',
  );
  const r = scan(mutated);
  assert.equal(r.kinds.cross, 1);
  assert.equal(r.fails.length, 1, `역방향도 같은 규칙으로 잡혀야 한다 — 실제 ${r.fails.length}`);
  assert.match(r.fails[0], /--element-air\(element\) → var\(--engine-starsign-fg\)\(engine\)/);
});

test('뮤테이션 제거 — 주입을 빼면 다시 0', () => {
  assert.equal(scan(CLEAN).fails.length, 0);
});

test('축 전수 대칭 — 등재된 역할 축 쌍 전부에서 교차가 걸린다(절대수)', () => {
  // 축이 7개면 순서쌍 42개. 하나라도 안 걸리면 레지스트리·분류가 깨진 것이다.
  const sample = { engine: '--engine-x', element: '--element-x', state: '--state-x',
    band: '--token-good-x', situation: '--situation-x', mascot: '--mascot-x', illus: '--illus-x' };
  let pairs = 0, caught = 0;
  for (const a of ROLE_AXES) for (const b of ROLE_AXES) {
    if (a.id === b.id) continue;
    pairs += 1;
    const r = scan(`:root { ${sample[a.id]}: var(${sample[b.id]}); }`);
    if (r.fails.length === 1) caught += 1;
  }
  assert.equal(pairs, ROLE_AXES.length * (ROLE_AXES.length - 1), `순서쌍 ${pairs}`);
  assert.equal(caught, pairs, `교차 검출 ${caught}/${pairs}`);
});

test('같은 축 참조는 통과 — `--situation-mood: var(--situation-bond)`(base.css 실사용 형태)', () => {
  const r = scan(`.mood-header[data-situation='bond'] { --situation-mood: var(--situation-bond); }`);
  assert.equal(r.fails.length, 0);
  assert.equal(r.kinds.same, 1);
});

test('기반 참조는 허용하되 **개수를 센다** — `--token-good-bg: var(--color-surface-alt)`', () => {
  const r = scan(`:root { --token-good-bg: var(--color-surface-alt); }`);
  assert.equal(r.fails.length, 0);
  assert.equal(r.kinds.base, 1);
  assert.equal(r.baseRefs.length, 1, '좁힌 범위가 목록으로 남아야 한다');
});

test('비역할 → 역할 알리아스는 감시 계수(FAIL 아님) — `--trend-up-color: var(--token-good-fg)`', () => {
  const r = scan(`:root { --trend-up-color: var(--token-good-fg); }`);
  assert.equal(r.fails.length, 0);
  assert.equal(r.aliasRefs.length, 1);
});

test('★파서 뮤테이션 — 주석 안의 위반은 세지 않는다(산문을 선언으로 읽지 않는다)', () => {
  const commented = `:root {
  /* 나쁜 예: --engine-starsign-fg: var(--element-air); 이렇게 쓰지 마라 */
  --engine-starsign-fg: var(--palette-indigo);
}`;
  const r = scan(commented);
  assert.equal(r.fails.length, 0, '주석은 코드가 아니다');
  // 그리고 주석을 벗겨도 **행 번호가 밀리지 않아야** 한다(사고 조사에서 file:line 이 근거다).
  const d = scanDeclarations(commented, 'f.css');
  assert.equal(d.length, 1);
  assert.equal(d[0].line, 3, `행 번호 보존 — 실제 ${d[0].line}`);
  assert.equal(blankComments(commented).split('\n').length, commented.split('\n').length);
});

test('★파서 뮤테이션 — 주석을 안 벗기면 실제로 잡힌다(위 테스트가 공허하지 않다는 증명)', () => {
  const commented = `:root {
  /* --engine-starsign-fg: var(--element-air); */
  --engine-starsign-fg: var(--palette-indigo);
}`;
  // blankComments 를 건너뛴 경로를 흉내낸다 — 주석 마커만 지우고 본문은 남긴다.
  const naive = commented.replace(/\/\*|\*\//g, '');
  assert.equal(scan(naive).fails.length, 1, '주석 처리를 빼면 오탐이 1건 생긴다');
});

test('다크 블록·컴포넌트 스코프 안의 재정의도 본다', () => {
  const css = `:root { --mascot-star: #C9A14B; }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) { --mascot-star: var(--token-mid-fg); }
}
[data-theme="dark"] { --mascot-star: var(--token-mid-fg); }`;
  const r = scan(css);
  assert.equal(r.decls, 3, '세 블록의 선언을 모두 훑어야 한다');
  assert.equal(r.fails.length, 2, '다크 두 곳이 각각 걸려야 한다');
});

test('var() 폴백 인자도 참조로 본다 — `var(--element-air, #fff)`', () => {
  const r = scan(`:root { --engine-starsign-fg: var(--element-air, #fff); }`);
  assert.equal(r.fails.length, 1);
});

test('분류 함수 — axisOf / refKind', () => {
  assert.equal(axisOf('--engine-saju-fg'), 'engine');
  assert.equal(axisOf('--token-good-fg'), 'band');
  assert.equal(axisOf('--token-mid-bg'), 'band');
  assert.equal(axisOf('--color-primary'), null, '브랜드/기반은 역할 축이 아니다');
  assert.equal(axisOf('--palette-indigo'), null, '팔레트는 값 축이다');
  assert.equal(refKind('engine', '--palette-indigo'), 'palette');
  assert.equal(refKind('engine', '--engine-saju-fg'), 'same');
  assert.equal(refKind('engine', '--color-border'), 'base');
  assert.equal(refKind('engine', '--element-air'), 'cross');
});

test('"모르면 터진다" — 대상을 못 찾으면 예외(폴백 0으로 조용히 통과 금지)', () => {
  assert.throws(() => cssSources('__no_such_root__'), /CSS 디렉터리 부재/);
  assert.throws(() => runTokenRoleLint('__no_such_root__'), /CSS 디렉터리 부재/);
});

test('"0 대상"과 "0 위반"은 다른 말 — 출력에 역할 선언 수가 남는다', () => {
  const empty = analyzeDeclarations([]);
  assert.equal(empty.roleDecls, 0);
  const { detail } = summarize({ ...empty, files: 0, consumption: { hits: 0, files: 0, mirrorHits: 0 } });
  assert.match(detail, /역할 선언 0/, '0 이어도 축이 출력에서 사라지면 안 된다');
  assert.match(detail, /교차 0/);
});

/* ══ 소비 축(스코프 한정) — R1 W3 C2 신설 ══════════════════════════════════
   계약 문장은 두 축인데(선언 · 소비) 직전까지 선언만 쟀다. 아래가 그 두 번째 축의 검출력 증명이다.
   ★양방향 뮤테이션: 배지 블록에 `--element-earth` 주입 → FAIL / 제거 → 0. */

/** 배지 스코프 정상 픽스처 — 색은 `--engine-*` 에서만 온다(계약이 지정한 정답 형태). */
const BADGE_CLEAN = `.lead-badge[data-engine="element"] {
  color: var(--engine-element-fg);
  background: var(--engine-element-bg);
}
.lead-pool__caption {
  color: var(--color-text-faint);
}`;

test('소비 축 정상 — 배지 스코프가 --engine-* 만 쓰면 0 위반(그리고 대상이 0이 아니다)', () => {
  const r = scanUse(BADGE_CLEAN);
  assert.equal(r.fails.length, 0);
  assert.equal(r.scopedBlocks, 2, '스코프 블록 2개를 실제로 세야 한다(0 대상이 아님을 증명)');
  assert.equal(r.roleRefs, 2, 'engine fg/bg 2건');
  assert.equal(r.allowedRefs, 2);
  assert.equal(r.nonRoleRefs, 1, '기반 토큰은 계약 밖 — 통과하되 개수를 센다');
});

test('★소비 뮤테이션 — 배지 블록에 `--element-earth` 주입 → FAIL', () => {
  const mutated = BADGE_CLEAN.replace('var(--engine-element-fg)', 'var(--element-earth)');
  const r = scanUse(mutated);
  assert.equal(r.fails.length, 1, `배지가 오행 토큰을 집는 것을 잡아야 한다 — 실제 ${r.fails.length}`);
  assert.match(r.fails[0], /\.lead-badge\[data-engine="element"\] → var\(--element-earth\)\(element\)/);
  assert.equal(r.roleRefs - r.allowedRefs, 1, '타축 참조 1건');
});

test('★소비 뮤테이션 제거 — 주입을 빼면 다시 0', () => {
  assert.equal(scanUse(BADGE_CLEAN).fails.length, 0);
});

test('소비 축 전수 대칭 — 허용축(engine) 밖 6축 전부가 배지 스코프에서 걸린다(절대수)', () => {
  const sample = { engine: '--engine-x', element: '--element-x', state: '--state-x',
    band: '--token-good-x', situation: '--situation-x', mascot: '--mascot-x', illus: '--illus-x' };
  const scope = CONSUMER_SCOPES[0];
  let checked = 0, caught = 0;
  for (const a of ROLE_AXES) {
    checked += 1;
    const r = scanUse(`.lead-badge { color: var(${sample[a.id]}); }`);
    const want = scope.allow.includes(a.id) ? 0 : 1;
    if (r.fails.length === want) caught += 1;
  }
  assert.equal(checked, ROLE_AXES.length, `축 ${checked}`);
  assert.equal(caught, checked, `판정 일치 ${caught}/${checked}`);
});

test('소비 축은 **전역 금지가 아니다** — 스코프 밖 오행 도넛은 --element-* 를 써도 된다', () => {
  const r = scanUse(`.element-wheel__slice[data-el="wood"] { fill: var(--element-wood); }`);
  assert.equal(r.fails.length, 0, '오행 도넛은 오행 토큰을 써야 맞다(전역 금지는 틀린 규칙이다)');
  assert.equal(r.scopedBlocks, 0, '스코프 밖이라 대상 0 — 그래서 대상 수를 출력에 찍는다');
});

test('소비 축 파서 — 배지 스코프 변형 클래스(__dot·-row·-suffix·pool·reason)를 전부 잡는다', () => {
  const css = ['.lead-badge-row', '.lead-badge', '.lead-badge__dot', '.lead-badge-suffix',
    '.lead-reason', '.lead-pool', '.lead-pool__caption', '.lead-pool__chips']
    .map((s) => `${s} { color: var(--element-earth); }`).join('\n');
  const r = scanUse(css);
  assert.equal(r.scopedBlocks, 8, `스코프 매칭 ${r.scopedBlocks}/8`);
  assert.equal(r.fails.length, 8, '변형 하나라도 새면 그 자리에 위반이 숨는다');
});

test('★소비 파서 뮤테이션 — 주석 안의 위반은 세지 않는다 / 안 벗기면 잡힌다', () => {
  const commented = `/* 나쁜 예: .lead-badge { color: var(--element-earth); } */
.lead-badge { color: var(--engine-element-fg); }`;
  assert.equal(scanUse(commented).fails.length, 0, '주석은 코드가 아니다');
  const naive = commented.replace(/\/\*|\*\//g, '');
  assert.equal(scanUse(naive).fails.length, 1, '주석 처리를 빼면 오탐이 1건 생긴다(위 단언이 공허하지 않다)');
});

test('소비 파서 — 중첩 at-rule 안의 블록도 잡고, 행 번호가 맞다', () => {
  const css = `@media (prefers-color-scheme: dark) {
  .lead-badge[data-engine="saju"] {
    color: var(--element-earth);
  }
}`;
  const r = scanUse(css);
  assert.equal(r.scopedBlocks, 1, '@media 래퍼는 건너뛰고 안쪽 블록만 잡힌다');
  assert.equal(r.fails.length, 1);
  assert.match(r.fails[0], /fixture\.css:3\s/, `행 번호 보존 — 실제 "${r.fails[0]}"`);
});

test('소비 축 "모르면 터진다" — 스코프 레지스트리가 비면 예외', () => {
  assert.throws(() => analyzeConsumerScopes([], []), /CONSUMER_SCOPES 가 비었다/);
});

test('실트리 소비 축 — 대상이 0이 아니다(배지 클래스가 실제로 있다)', () => {
  const r = runTokenRoleLint(process.cwd());
  assert.ok(r.scoped.scopedBlocks > 0, `스코프 블록 ${r.scoped.scopedBlocks} — 0이면 레지스트리가 실제 CSS 와 안 맞는다`);
  assert.ok(r.scoped.roleRefs > 0, `스코프 안 역할 참조 ${r.scoped.roleRefs} — 0이면 색을 CSS 가 안 걸고 있다`);
  assert.equal(r.scoped.roleRefs - r.scoped.allowedRefs, 0, '타축 참조 0');
  const { detail } = summarize(r);
  assert.match(detail, /소비\(스코프\) 블록 \d+/, '대상 N 이 출력에 남아야 한다');
});

test('실트리 — 현행 위반 0 · 대상은 0이 아니다 · **3회 원자료 동일**', () => {
  const a = runTokenRoleLint(process.cwd());
  assert.equal(a.fails.length, 0, `현행 트리 위반 ${a.fails.length}건: ${a.fails.join(' / ')}`);
  assert.ok(a.roleDecls > 0, '역할 선언이 0이면 검사 대상이 없다는 뜻이다');
  const raw = JSON.stringify(a);
  assert.equal(raw, JSON.stringify(runTokenRoleLint(process.cwd())));
  assert.equal(raw, JSON.stringify(runTokenRoleLint(process.cwd())), '3회 원자료 동일(난수·시각 의존 0)');
});

/** 커버리지 절대수 — 요약이 아니라 원자료 계수를 찍는다. */
process.on('exit', () => {
  const r = runTokenRoleLint(process.cwd());
  console.log(`\n[커버리지 절대수] 선언 ${r.decls}/${r.files}파일 · 역할 선언 ${r.roleDecls}`
    + ` = ${ROLE_AXES.map((a) => `${a.id} ${r.byAxis[a.id]}`).join(' · ')}`
    + ` · 역할 참조 팔레트 ${r.kinds.palette}/같은축 ${r.kinds.same}/기반 ${r.kinds.base}/교차 ${r.kinds.cross}`
    + ` · 알리아스 ${r.aliasRefs.length}`
    + ` · [소비 축] 스코프 블록 ${r.scoped.scopedBlocks}(${CONSUMER_SCOPES.map((s) => `${s.id} ${r.scoped.byScope[s.id]}`).join(' · ')})`
    + ` · 역할 참조 ${r.scoped.roleRefs} = 허용축 ${r.scoped.allowedRefs}/타축 ${r.scoped.roleRefs - r.scoped.allowedRefs}`
    + ` · 비역할 ${r.scoped.nonRoleRefs} · 스코프 밖 미관측 ${r.consumption.hits}회`);
});
