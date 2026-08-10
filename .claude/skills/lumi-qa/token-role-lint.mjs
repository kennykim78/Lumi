/**
 * 의미 토큰 **교차 참조** 린트 — DW-2R 배지 계약 무장 (2026-08-10 신설).
 *
 * 계약(`.Lumi_doc/lumi-workorder-dw2r.md:166-170`):
 *   > 풀 칩 색은 `--engine-<name>-fg` / `--engine-<name>-bg`(§2.13) — **`--element-*` 참조 금지**
 *   > (역방향도 금지 · 린트 동봉).
 * 일반형(`public/assets/tokens.css:162` 주석): **의미 축 — 팔레트만 참조한다(의미 → 의미 참조 금지).**
 *   `--engine-* ↔ --element-*` 는 그 특수 사례다. 그래서 축 하나를 하드코딩하지 않고
 *   **역할 축 레지스트리**(아래 `ROLE_AXES`)로 전수 대칭 검사한다 — 역방향은 별도 규칙이 아니라
 *   같은 규칙의 반대 방향이라 자동으로 걸린다.
 *
 * ⚠️ **이 검사가 보는 것과 안 보는 것**(상위 조항 — 관측 대상을 먼저 적는다):
 *
 *   본다   CSS **선언**(`--x: … var(--y) …`)의 좌변↔우변 역할 관계. `public/assets/*.css` 전수
 *          (`:root` 뿐 아니라 `@media (prefers-color-scheme: dark)` · `[data-theme="dark"]` ·
 *          컴포넌트 스코프(`.mood-header[data-situation]{--situation-mood:…}`) 안의 재정의도 같이 본다 —
 *          블록을 구분하지 않고 **모든 선언**을 훑기 때문이다).
 *          → `검사 대상 N 선언 / R 역할 선언`을 **항상** 찍는다. `0 위반`과 `0 대상`은 다른 말이다.
 *          이 린트는 대상(`--engine-*`)과 **같은 웨이브에서** 태어나 검사 대상이 8개뿐일 수 있다.
 *
 *   본다 ②  **소비 축(스코프 한정)** — `CONSUMER_SCOPES` 에 등재된 **컴포넌트 클래스 블록 안에서만**
 *          역할 토큰 사용을 판정한다(2026-08-10 · R1 W3 C2 신설). 계약 문장은 두 축인데
 *          직전까지 이 린트는 **선언 축만** 쟀다(`_workspace/51_token_role_lint.md` 말미).
 *          계약이 실제로 막으려는 사고는 소비 축이다 — 리드 엔진 4종 중 하나가 **오행**이라
 *          오행 칩을 칠할 때 `--engine-element-fg` 대신 **`--element-earth` 를 집는 것**이
 *          자연스러운 실수다. 선언 축은 그걸 원리적으로 못 본다.
 *          ★**전역 금지가 아니다** — 오행 도넛(`web/ui/charts.js elementWheel`)은 `--element-*` 를
 *          써야 맞다. 그래서 스코프(배지/풀 칩 클래스)로 좁히고 **대상 N(스코프 블록 수)을 찍는다.**
 *
 *   못 본다 ① **스코프 밖 소비처**(`.foo { color: var(--element-earth) }`). 역할 토큰을 엉뚱한
 *             자리에 **쓰는 것**(§2.12 가 지목한 원죄 — 오행 토가 QR 칩·TTL 점·별 fill 에 범용
 *             골드로 전용된 것)은 여전히 이 축 **밖**이다. 어느 셀렉터가 "오행 의미"이고 어느
 *             셀렉터가 "그냥 골드"인지는 기계가 못 가른다. 대신 **크기를 찍는다**
 *             (아래 `consumption()` — 판정하지 않고 개수만).
 *          ①-b **JS 인라인 style 로 칠한 배지**. 스코프 판정이 CSS 셀렉터라 템플릿 문자열은 못 본다.
 *             (그래서 `web/ui/leadBadge.js` 는 색을 인라인으로 쓰지 않고 `data-engine` 만 찍는다 —
 *              그 규약이 깨지면 이 축이 조용히 0 대상이 된다. 규약은 그 파일 헤더에 있다.)
 *         ② **JS 가 문자열로 조립한 토큰명**(`var(--element-${el})`). 정적 텍스트에 이름이 없다.
 *            실측: `web/ui/charts.js` 계열이 오행 휠을 그렇게 그린다.
 *         ③ **인라인 `style=` 속성 안의 선언**. HTML/JS 템플릿 문자열은 CSS 파서를 안 태운다
 *            (소비는 ①과 같이 개수만, 선언은 실측 0이라 스캔하지 않는다).
 *         ④ **계산된 값**(`color-mix()`·`rgba(var(--x))` 안의 참조는 본다 — 텍스트에 `var(` 가 있으니까 —
 *            그러나 그 결과 색이 어느 역할인지는 안 본다).
 *
 * 원자료 = `public/assets/*.css` 텍스트. 난수·시각 의존 0이라 N회 동일하다.
 * "모르면 터진다": 토큰 파일이 없거나 선언이 0개거나 역할 선언이 0개면 **예외를 던진다**
 *   (폴백 0으로 조용히 통과하지 않는다).
 *
 *   node .claude/skills/lumi-qa/token-role-lint.mjs           # 요약
 *   node .claude/skills/lumi-qa/token-role-lint.mjs --list    # 허용 버킷까지 목록
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * ★역할 축 레지스트리 — **손으로 등재한다**(소스 데이터).
 *
 * design.md §9(색 역할 분리)가 선언한 축들. 여기 없는 토큰은 `비역할`(기반·컴포넌트 seam)로
 * 분류되고 **좌변으로서 검사되지 않는다** — 그래서 축 목록과 축별 선언 수를 항상 출력한다.
 * 새 역할 축을 tokens.css 에 만들면 **여기 같이 등재한다.** 등재를 안 하면 이 린트는 안 본다.
 *
 * @type {Array<{id:string, re:RegExp, why:string}>}
 */
export const ROLE_AXES = Object.freeze([
  { id: 'engine',    re: /^--engine-/,                  why: '리드 엔진 정체성 칩(§2.13 · DW-2R 배지 계약)' },
  { id: 'element',   re: /^--element-/,                 why: '오행 5원소 정체성(§2.9)' },
  { id: 'state',     re: /^--state-/,                   why: '수락·긍정·완료 상태(§2.13-b)' },
  { id: 'band',      re: /^--token-(good|mid|caution)-/, why: '데이터(점수 구간) 색(§2.2)' },
  { id: 'situation', re: /^--situation-/,               why: '공간(카테고리 정체성) 색(§2.7)' },
  { id: 'mascot',    re: /^--mascot-/,                  why: '일러스트 전용(§2.8)' },
  { id: 'illus',     re: /^--illus-/,                   why: '럭키 3셀 소형 일러스트(§2.10)' },
]);

/**
 * ★**소비 스코프 레지스트리** — 손으로 등재한다(소스 데이터 · 선언 축의 `ROLE_AXES` 와 같은 성격).
 *
 * 여기 등재된 셀렉터에 걸리는 CSS 블록 **안에서만** 역할 토큰 사용을 판정한다.
 * `allow` 에 없는 역할 축을 그 블록이 참조하면 FAIL. 비역할(기반·팔레트)은 계약 밖이라 통과하되
 * 개수를 센다.
 *
 * 왜 전역이 아닌가: `--element-*` 전역 금지는 **틀리다**(오행 도넛은 그 토큰을 써야 맞다).
 * 계약(`lumi-workorder-dw2r.md:169-170`)이 지목한 자리는 **풀 칩/배지**뿐이다.
 *
 * ⚠️ 스코프가 늘거나 클래스명이 바뀌면 **여기 같이 고친다.** 등재를 안 하면 이 축은 안 본다 —
 * 그래서 `runTokenRoleLint` 는 스코프 블록이 **0이면 던진다**(0 대상을 0 위반으로 읽지 않게).
 *
 * @type {Array<{id:string, re:RegExp, allow:string[], why:string}>}
 */
export const CONSUMER_SCOPES = Object.freeze([
  {
    id: 'lead-badge',
    re: /\.lead-(badge|pool|reason)[\w-]*/,
    allow: ['engine'],
    why: '리드 엔진 배지/풀 칩은 `--engine-<name>-{fg,bg}` 에서만 색을 가져온다'
      + '(`--element-*` 참조 금지 · 양방향 · lumi-workorder-dw2r.md:169-170)',
  },
]);

/** 값 축 — 의미가 없으므로 **누구나 참조해도 된다**(§2.12). */
export const PALETTE_RE = /^--palette-/;

/**
 * 좌변이 역할 축일 때 **허용되는 우변**과 그 사유. 개별 면제 목록이 아니라 **부류 선언**이다
 * (개별 면제를 만들면 그게 베이스라인이 된다 — 만들지 않는다).
 *
 *  · `palette`  값 축. 계약이 지정한 정답 형태.
 *  · `same`     같은 축 안의 파생(`--situation-mood: var(--situation-bond)`). 의미가 안 섞인다.
 *  · `base`     기반 토큰(surface·text·border·radius…). 역할색이 아니라 **표면 체계**다.
 *               다크 시임이 `--token-good-bg: var(--color-surface-alt)` 로 표면을 따라가는 것은
 *               의도된 설계(§2.2 주석 "hex 발명 금지 → surface-alt 로 폴백")라 위반이 아니다.
 *               ★단, 개수를 찍는다 — 좁힌 범위가 출력에 남아야 한다.
 */
export const ALLOWED_KINDS = Object.freeze(['palette', 'same', 'base']);

/** 토큰 이름 → 역할 축 id. 역할 축이 아니면 `null`. */
export function axisOf(name) {
  for (const a of ROLE_AXES) if (a.re.test(name)) return a.id;
  return null;
}

/** 우변 참조 1건의 부류. */
export function refKind(lhsAxis, target) {
  if (PALETTE_RE.test(target)) return 'palette';
  const t = axisOf(target);
  if (t === null) return 'base';
  return t === lhsAxis ? 'same' : 'cross';
}

/**
 * CSS 주석을 **같은 길이의 공백으로** 치환한다(줄바꿈 보존 → 행 번호가 안 밀린다).
 *
 * 왜 필요한가: tokens.css 주석은 규율을 설명하느라 토큰 이름과 `var(--x)` 를 그대로 인용한다
 * (`:148` "`--element-earth`(오행 토)가 …"). 안 벗기면 산문이 선언으로 잡힌다 —
 * "문자열을 구조로 해석하는 코드" 규율 1번(뮤테이션 대조)의 대상이라 셀프테스트에 픽스처가 있다.
 */
export function blankComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
}

/**
 * CSS 텍스트 → 커스텀 프로퍼티 **선언** 목록. 파일 IO 와 분리해 **뮤테이션 대조가 가능**하게 한다
 * (`ritual-lint.mjs scanStrings` 선례).
 *
 * @param {string} css
 * @param {string} label  출력에 찍을 파일 라벨
 * @returns {Array<{name:string, value:string, refs:string[], line:number, file:string}>}
 */
export function scanDeclarations(css, label = '(inline)') {
  const src = blankComments(css);
  const out = [];
  // 값은 `;` 또는 블록 끝 `}` 까지. 중첩 괄호 안의 `;` 는 CSS 에 없다(함수 인자는 `,`).
  const RE = /(--[a-z0-9-]+)\s*:\s*([^;{}]*?)\s*(?=[;}])/g;
  let m;
  while ((m = RE.exec(src))) {
    const refs = [...m[2].matchAll(/var\(\s*(--[a-z0-9-]+)/g)].map((r) => r[1]);
    out.push({
      name: m[1],
      value: m[2],
      refs,
      line: src.slice(0, m.index).split('\n').length,
      file: label,
    });
  }
  return out;
}

/** 오프셋 → 1-기반 행 번호. */
const lineAt = (src, idx) => src.slice(0, idx).split('\n').length;

/**
 * CSS 텍스트 → **룰 블록** 목록(셀렉터 + 그 안의 `var()` 참조). 소비 축 전용.
 *
 * 선언 스캐너(`scanDeclarations`)는 좌변이 커스텀 프로퍼티인 줄만 본다 — `color: var(--x)` 처럼
 * **표준 프로퍼티에 역할 토큰을 쓰는 줄**은 원리적으로 안 잡힌다. 그래서 파서를 하나 더 둔다.
 *
 * ⚠️ 중첩 at-rule(`@media { .a { … } }`)은 바깥 래퍼가 `[^{}]*` 에 안 걸려 **자동으로 건너뛰고**
 * 안쪽 블록만 잡힌다(셀프테스트로 잠금). 셀렉터에 개행이 있으면 공백 1개로 접는다.
 *
 * @param {string} css
 * @param {string} label 출력에 찍을 파일 라벨
 * @returns {Array<{selector:string, refs:Array<{name:string,line:number}>, line:number, file:string}>}
 */
export function scanRuleBlocks(css, label = '(inline)') {
  const src = blankComments(css);
  const out = [];
  const RE = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = RE.exec(src))) {
    const raw = m[1];
    const lead = raw.length - raw.replace(/^\s+/, '').length;
    const selector = raw.trim().replace(/\s+/g, ' ');
    if (!selector) continue;
    const bodyStart = m.index + raw.length + 1;
    const refs = [...m[2].matchAll(/var\(\s*(--[a-z0-9-]+)/g)]
      .map((r) => ({ name: r[1], line: lineAt(src, bodyStart + r.index) }));
    out.push({ selector, refs, line: lineAt(src, m.index + lead), file: label });
  }
  return out;
}

/**
 * 룰 블록 목록 → **소비 축** 판정. 순수(IO 0) — 셀프테스트가 합성 CSS 로 돌린다.
 *
 * @param {ReturnType<typeof scanRuleBlocks>} blocks
 * @param {typeof CONSUMER_SCOPES} scopes
 */
export function analyzeConsumerScopes(blocks, scopes = CONSUMER_SCOPES) {
  if (!scopes.length) throw new Error('CONSUMER_SCOPES 가 비었다 — 소비 축은 스코프 없이 판정하지 않는다');
  const byScope = Object.fromEntries(scopes.map((s) => [s.id, 0]));
  const fails = [];
  let scopedBlocks = 0, roleRefs = 0, allowedRefs = 0, nonRoleRefs = 0;
  for (const b of blocks) {
    const scope = scopes.find((s) => s.re.test(b.selector));
    if (!scope) continue;
    scopedBlocks += 1;
    byScope[scope.id] += 1;
    for (const r of b.refs) {
      const axis = axisOf(r.name);
      if (axis === null) { nonRoleRefs += 1; continue; }   // 기반·팔레트 = 계약 밖(개수만)
      roleRefs += 1;
      if (scope.allow.includes(axis)) { allowedRefs += 1; continue; }
      fails.push(`${b.file}:${r.line}  ${b.selector} → var(${r.name})(${axis})`
        + ` — [${scope.id}] 스코프는 ${scope.allow.map((a) => `${a}`).join('/')} 축만 쓴다. ${scope.why}`);
    }
  }
  return { scopedBlocks, byScope, roleRefs, allowedRefs, nonRoleRefs, fails };
}

/**
 * 선언 목록 → 판정. **순수 함수**(IO 없음) — 셀프테스트가 합성 CSS 로 그대로 돌린다.
 *
 * @param {ReturnType<typeof scanDeclarations>} decls
 */
export function analyzeDeclarations(decls) {
  if (!ROLE_AXES.length) throw new Error('ROLE_AXES 가 비었다 — 역할 축 레지스트리 없이는 판정할 수 없다');
  const byAxis = Object.fromEntries(ROLE_AXES.map((a) => [a.id, 0]));
  const kinds = { palette: 0, same: 0, base: 0, cross: 0 };
  const fails = [];
  const baseRefs = [];   // 역할 → 기반(허용 · 목록)
  const aliasRefs = [];  // 비역할 → 역할(허용 · §2.12 재발 감시)
  let roleDecls = 0, literalDecls = 0, refTotal = 0;

  for (const d of decls) {
    const lhs = axisOf(d.name);
    if (lhs) { roleDecls += 1; byAxis[lhs] += 1; }
    if (!d.refs.length) { literalDecls += 1; continue; }
    for (const target of d.refs) {
      refTotal += 1;
      if (!lhs) {
        // 좌변이 역할 축이 아니면 계약의 대상이 아니다 — 다만 역할 토큰을 알리아스하면 센다.
        if (axisOf(target)) aliasRefs.push(`${d.file}:${d.line}  ${d.name} ← ${target} (${axisOf(target)})`);
        continue;
      }
      const kind = refKind(lhs, target);
      kinds[kind] += 1;
      if (kind === 'cross') {
        fails.push(`${d.file}:${d.line}  ${d.name}(${lhs}) → var(${target})(${axisOf(target)})`
          + ' — 의미 → 의미 참조 금지(§2.13). 팔레트 토큰이나 리터럴로 끊어라');
      } else if (kind === 'base') {
        baseRefs.push(`${d.file}:${d.line}  ${d.name}(${lhs}) → var(${target})(기반)`);
      }
    }
  }
  return { decls: decls.length, roleDecls, literalDecls, refTotal, byAxis, kinds, fails, baseRefs, aliasRefs };
}

/** 스캔 대상 CSS — `public/assets/*.css` 전수(토큰 파일 + base). */
export function cssSources(root) {
  const dir = join(root, 'public', 'assets');
  if (!existsSync(dir)) throw new Error(`CSS 디렉터리 부재: ${dir} — 대상을 못 찾으면 터진다(폴백 금지)`);
  const files = readdirSync(dir).filter((f) => f.endsWith('.css')).sort();
  if (!files.length) throw new Error(`${dir} 에 .css 가 0개 — 스캔 대상 0 을 "위반 0" 으로 읽지 않는다`);
  return files.map((f) => ({ label: `public/assets/${f}`, text: readFileSync(join(dir, f), 'utf8') }));
}

/**
 * **미관측 영역의 크기** — 소비처(`var(--역할토큰)` 사용)를 판정하지 않고 개수만 센다.
 * 좁힌 범위를 출력에 남기기 위한 계수다. 판정에 쓰지 않는다.
 */
export function consumption(root) {
  let hits = 0, files = 0, mirrorHits = 0;
  const walk = (d) => {
    if (!existsSync(d)) return;
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      if (!/\.(js|css|html)$/.test(e.name)) continue;
      if (p.endsWith(join('public', 'assets', 'tokens.css'))) continue;   // 정의 파일은 소비처가 아니다
      const txt = blankComments(readFileSync(p, 'utf8'));
      const n = [...txt.matchAll(/var\(\s*(--[a-z0-9-]+)/g)].filter((m) => axisOf(m[1])).length;
      if (n) { hits += n; files += 1; if (/\.static\.js$/.test(e.name)) mirrorHits += n; }
    }
  };
  walk(join(root, 'web')); walk(join(root, 'public'));
  return { hits, files, mirrorHits };
}

export function runTokenRoleLint(root) {
  const sources = cssSources(root);
  const decls = sources.flatMap((s) => scanDeclarations(s.text, s.label));
  if (!decls.length) throw new Error('CSS 선언 0개 — 파서가 깨졌거나 대상이 비었다(조용히 통과 금지)');
  const res = analyzeDeclarations(decls);
  if (!res.roleDecls) {
    throw new Error(`역할 축 선언 0개 — ROLE_AXES(${ROLE_AXES.map((a) => a.id).join(',')}) 가 실제 토큰과 안 맞는다`);
  }
  const blocks = sources.flatMap((s) => scanRuleBlocks(s.text, s.label));
  const scoped = analyzeConsumerScopes(blocks);
  if (!scoped.scopedBlocks) {
    throw new Error(`소비 스코프 블록 0개 — CONSUMER_SCOPES(${CONSUMER_SCOPES.map((s) => s.id).join(',')})`
      + ' 셀렉터가 실제 CSS 와 안 맞는다(클래스명이 바뀌었으면 레지스트리를 고쳐라 · 0 대상 ≠ 0 위반)');
  }
  return {
    ...res,
    fails: [...res.fails, ...scoped.fails],
    declFails: res.fails,
    scoped,
    blocks: blocks.length,
    files: sources.length,
    consumption: consumption(root),
  };
}

export function summarize(r) {
  const axes = ROLE_AXES.map((a) => `${a.id} ${r.byAxis[a.id]}`).join(' · ');
  const sc = r.scoped || { scopedBlocks: 0, byScope: {}, roleRefs: 0, allowedRefs: 0, nonRoleRefs: 0 };
  const scopeCounts = CONSUMER_SCOPES.map((s) => `${s.id} ${sc.byScope[s.id] || 0}`).join(' · ');
  const detail = `선언 ${r.decls}/${r.files}파일 · **역할 선언 ${r.roleDecls}**(${axes})`
    + ` · 역할 참조 ${r.kinds.palette + r.kinds.same + r.kinds.base + r.kinds.cross}`
    + ` = 팔레트 ${r.kinds.palette}/같은축 ${r.kinds.same}/기반 ${r.kinds.base}/**교차 ${r.kinds.cross}**`
    + ` · 비역할→역할 알리아스 ${r.aliasRefs.length}(허용·감시)`
    // ★소비 축(스코프 한정) — **대상 N 을 항상 찍는다**(0 대상과 0 위반은 다른 말이다).
    + ` · 소비(스코프) 블록 ${sc.scopedBlocks}(${scopeCounts}) · 역할 참조 ${sc.roleRefs}`
    + ` = 허용축 ${sc.allowedRefs}/**타축 ${sc.roleRefs - sc.allowedRefs}** · 비역할 ${sc.nonRoleRefs}(계약 밖)`
    + ` · 스코프 밖 소비처 ${r.consumption.hits}회/${r.consumption.files}파일 **미관측**(미러 ${r.consumption.mirrorHits})`;
  return { fails: r.fails, detail };
}

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const r = runTokenRoleLint(process.cwd());
  const { fails, detail } = summarize(r);
  console.log(detail);
  console.log('  ※ 선언 축은 **선언**만 본다. 소비 축은 **CONSUMER_SCOPES 에 등재된 클래스 블록 안**만 본다'
    + ` — 스코프 밖 소비처·JS 조립 이름(\`var(--element-\${el})\`)·인라인 style 은 안 본다.`);
  if (process.argv.includes('--list')) {
    for (const b of r.baseRefs) console.log(`  기반   ${b}`);
    for (const a of r.aliasRefs) console.log(`  알리아스 ${a}`);
  }
  for (const f of fails) console.log(`  FAIL ${f}`);
  console.log(fails.length ? `\n${fails.length} FAIL` : '\n위반 0 (단, 위 역할 선언 수를 함께 읽어라)');
  process.exit(fails.length ? 1 : 0);
}
