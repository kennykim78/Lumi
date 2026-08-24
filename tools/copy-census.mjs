/**
 * ★★**사본 전수** — 「정본이 있는데 같은 값을 다시 적은 자리」 (2026-08-23 · 지시 `0080` 조건 1).
 *
 * ★**왜** — `0077` 이 아트보드 문법 **정본**을 넓혔는데 **사본 셋이 좁은 채 조용히 남았다.**
 *   ★★**사본은 그 순간의 정본이다 — 정본이 움직이면 사본은 거짓이 된다**(`0080 §2ⓑ`).
 *   ⚠️ **베낀 것은 그 순간엔 맞고, 그다음부터 조용히 틀린다** — 그래서 **틀린 순간이 안 보인다.**
 *
 * ⚠️ **이 도구가 보는 것 / 안 보는 것**(관측 대상을 적는다):
 *   - **본다**: `export const NAME = <리터럴>` 로 선언된 **배열·문자열·숫자**가,
 *     그 모듈을 **수입하지 않는** 다른 파일에 **같은 값으로 다시 적혔는지**.
 *   - **안 본다**: 런타임 계산값 · 객체 리터럴 전체 · 주석 속 인용 · **다른 언어**(`.php`·`.css`·`.json`) ·
 *     **개념만 같고 값이 다른 사본**(예: 같은 규칙을 다른 범위로 재현한 것 — 사람이 등재한다).
 *   ★**「목록에 없다」는 「사본이 없다」가 아니다.** 자동으로 못 보는 계열을 아래 `MANUAL_COPIES` 에 적는다.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const SCAN_DIRS = Object.freeze(['tools', 'engine', 'web', '.claude/skills']);

const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.git' || name === 'worktrees') continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (/\.(mjs|js)$/.test(name) && !/\.static\.js$/.test(name)) out.push(p);
  }
  return out;
};

export function sources(dirs = SCAN_DIRS) {
  return dirs.flatMap((d) => {
    try { return walk(join(ROOT, d)); } catch { return []; }
  }).map((p) => ({ path: relative(ROOT, p).replace(/\\/g, '/'), src: readFileSync(p, 'utf8') }));
}

/**
 * `export const NAME = [...]` / `= '...'` / `= 123` 을 뽑는다.
 * `Object.freeze([...])` 도 같은 것으로 본다(이 리포지터리의 관용).
 * ⚠️ **완전 파싱을 시도하지 않는다** — 못 읽은 것은 세어서 보고한다(추측으로 채우지 않는다).
 */
export function exportedLiterals(src) {
  const out = [];
  const RE = /^export const ([A-Z][A-Z0-9_]*) = (?:Object\.freeze\()?(\[[^\]]*\]|'[^']*'|"[^"]*"|`[^`]*`|-?\d+(?:\.\d+)?)/gm;
  for (const m of src.matchAll(RE)) out.push({ name: m[1], raw: m[2] });
  return out;
}

/** 배열 리터럴을 정규화 — 공백·따옴표 종류를 지운 **값 집합**으로 비교한다. */
export function normalizeArray(raw) {
  if (!raw.startsWith('[')) return null;
  const items = raw.slice(1, -1).split(',').map((s) => s.trim().replace(/^['"`]|['"`]$/g, '')).filter(Boolean);
  return items.length ? items : null;
}

/** 그 파일이 선언 모듈을 수입하는가(파일명으로 본다 — 경로 표기가 여럿이라). */
export const imports = (src, declFile) => src.includes(declFile.split('/').pop());

/**
 * 전수. **자동으로 찾은 것**만 낸다 — 사람이 등재한 것은 `MANUAL_COPIES`.
 * @returns {{rows:Array, decls:number, files:number}}
 */
export function census(files = sources()) {
  const decls = [];
  for (const f of files) {
    for (const e of exportedLiterals(f.src)) decls.push({ ...e, file: f.path, arr: normalizeArray(e.raw) });
  }
  const rows = [];
  for (const d of decls) {
    // 배열만 본다 — 스칼라는 우연 일치가 너무 흔하다(`0`·`2`·`true`).
    if (!d.arr || d.arr.length < 3) continue;
    const needle = d.arr;
    for (const f of files) {
      if (f.path === d.file) continue;
      if (imports(f.src, d.file)) continue;                 // 수입하면 파생이지 사본이 아니다
      /* 같은 값들이 **한 줄 안에** 나오는가(배열 리터럴 재선언의 모양).
       * ⚠️★**주석 줄은 뺀다** — 안 빼면 JSDoc 의 `'rising'|'steady'|'falling'` 같은 **설명**이
       *   사본으로 잡힌다(실측 2건). `narrow-grammar` 는 처음부터 뺐는데 여기는 빠뜨렸다 —
       *   ★**같은 종류의 도구를 두 번 만들면 두 번째가 첫 번째의 교훈을 못 물려받는다**(이것도 사본 문제다). */
      const lines = f.src.split('\n');
      const line = lines.findIndex((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)
        && needle.every((v) => l.includes(`'${v}'`) || l.includes(`"${v}"`)));
      if (line < 0) continue;
      /* ★**「전부 들어 있다」와 「똑같다」를 가른다**(2026-08-23 실측).
       *   상위집합 줄이 잡힌다 — `contract.KINDS`(11종)가 5종 사본으로, `ignore-audit.SCAN_DIRS`(5)가
       *   4종 사본으로 걸렸다. ★**둘 다 사본이 아니라 「더 큰 목록」**이다.
       *   ⇒ 그 줄의 **인용 부호 안 값 개수**를 세어 `exact` / `superset` 으로 갈라 찍는다.
       *   ⚠️ **superset 을 목록에서 빼지 않는다** — 「더 큰 목록」이 정본일 수도 있다(부분집합이 사본). */
      const inLine = (lines[line].match(/['"][^'"]+['"]/g) || []).map((s) => s.slice(1, -1));
      const kind = inLine.length === needle.length ? 'exact' : 'superset';
      rows.push({ name: d.name, decl: d.file, copy: f.path, line: line + 1, values: needle, kind, lineCount: inLine.length });
    }
  }
  return { rows, decls: decls.length, files: files.length };
}

/**
 * ★**자동으로 못 보는 사본** — 개념은 같은데 **값이 달라** 문자열 비교로 안 잡히는 것.
 *   ⚠️ **읽어서 등재**한다. 자동 탐지가 0 이어도 이 목록이 비어 있지 않을 수 있다.
 *   `bound` = 정본에서 파생하거나 항등 검사로 묶었나 · `why` = 못 묶으면 그 이유.
 */
export const MANUAL_COPIES = Object.freeze([
  {
    what: '아트보드 id 문법',
    canon: 'tools/comp-mirror-diff.mjs ARTBOARD_ID_BODY',
    copies: ['tools/request-probe.mjs ANCHOR_ID_RE', 'tools/request-probe.mjs anchorSpan', 'tools/comp-mirror-diff.test.mjs ids'],
    bound: '파생',
    why: '2026-08-22(지시 0078) 처분 완료 — 전부 정본에서 조립하거나 `artboardIds()` 를 부른다',
  },
  {
    what: '옛 선정 규칙 재현(`legacyPicks`)',
    canon: '없음 — **정본이 존재할 수 없다**(옛 규칙은 코드에서 지워졌다)',
    copies: ['tools/board-fairness.mjs legacyPicks(5종)', 'tools/board-selection-diff.mjs legacyPicks(2종)'],
    bound: '못 묶음',
    why: '★**대조군은 원리적으로 사본이다** — 「지금 코드」에서 파생하면 대조가 성립 안 한다. '
      + '⚠️ 그런데 **범위가 다르다**: `board-selection-diff` 는 `breaker`·`villain` 만 재현하고 '
      + '`moodMaker` 의 옛 규칙이 **없다**(2026-08-22 에 바뀐 것이 여기 안 반영됐다). '
      + '「옛 규칙 전건」으로 읽으면 틀린다 ⇒ **범위를 이름과 주석에 적어** 오독을 막는다',
  },
  {
    what: '카드 kind 목록',
    canon: '.claude/skills/lumi-contract/contract.mjs KINDS(11종 · `CLAUDE.md` 가 SSOT 로 지목) ↔ `engine/board.js` 실물',
    copies: ['tools/board-fairness.mjs KINDS(5종 부분집합 · 정본)', 'tools/aggregate-card-rule.mjs alreadyPointing(→파생)',
      'engine/board.selection.test.js(경계라 항등)'],
    bound: '항등',
    why: '**부분집합**이라 값이 달라 자동 탐지가 못 본다. `alreadyPointing` 은 **파생**으로 처분하고, '
      + '`engine/` 은 **불변 #1 때문에 `tools/` 를 수입할 수 없어** 항등으로 묶었다(`C1`·`C2`). '
      + '★계약 SSOT ↔ 엔진 실물도 같이 대조한다 — **계약이 SSOT 라도 엔진이 진짜**다',
  },
  {
    what: 'reason 소스 10종 · surprise 3 · rhythm 7',
    canon: '`content/GUIDE.md` §6·§11 **산문 표**',
    copies: ['web/reasonSource.js REASON_SOURCES', '.claude/skills/lumi-qa/golden-lint.mjs REASONS_10',
      '.claude/skills/lumi-contract/contract.mjs GOLDEN_REASONS · GOLDEN_SURPRISE · GOLDEN_RHYTHM'],
    bound: '항등',
    why: '★**정본이 마크다운이라 코드가 수입할 수 없다.** 표를 파싱해 세 사본과 대조한다(`C3`·`C4`). '
      + '⚠️ **이름이 다르다**(`SURPRISE_KINDS` ↔ `GOLDEN_SURPRISE`) — ★**이름이 다른 사본이 가장 안 보인다**',
  },
  {
    what: '리드 엔진 → reason 소스 표',
    canon: 'web/reasonSource.js LEAD_REASON (주석에 **「복사 금지」**라고 적혀 있었다)',
    copies: ['tools/verify-w3-lead.mjs(→수입)', 'tools/reason-reach.mjs LEAD_ENGINES(→파생)'],
    bound: '파생',
    why: '2026-08-23 발견 — **금지를 적어 둔 것만으로는 안 막혔다.** 둘 다 정본 모듈을 '
      + '**이미 수입하고 있었는데도** 손으로 베껴 뒀다. ⚠️`LEAD_ENGINES` 는 **이름이 담은 것과 다르다** '
      + '(엔진이 아니라 **값**=reason 소스) — 이름을 바꾸면 부르는 쪽이 흔들려 사실만 적고 값은 파생',
  },
  {
    what: '추세 어휘 3종(`rising`·`steady`·`falling`)',
    canon: 'web/recentMemory.js TRENDS (2026-08-23 **신설** — 앞엔 정본이 없었다)',
    copies: ['web/discoveryBlocks.test.js(→수입)', 'web/reasonSource.js·web/ui/discovery.js(비교문 리터럴)'],
    bound: '파생',
    why: '★**정본이 없으면 전부가 사본이다** — 만드는 쪽·읽는 쪽·테스트에 문자열이 흩어져 있었고 '
      + '하나를 고쳐도 나머지가 조용히 옛말을 한다. 만드는 쪽에 이름을 주고(순수 가산 · **값 무변경**) '
      + '테스트를 파생으로 돌렸다. ⚠️ 비교문 리터럴 2곳은 남겼다 — `if (x === \'rising\')` 형태라 '
      + '수입해도 읽기가 나빠지고, **값이 갈리면 `C12` 가 운다**',
  },
  {
    what: '진입(라우터) 모듈 목록',
    canon: 'tools/screen-route.test.mjs ROUTER_SOURCES',
    copies: ['없음(확인함)'],
    bound: '해당 없음',
    why: '2026-08-22 에 만든 목록이고 아직 사본이 없다. ★**여기 적어 두는 이유는 「없음」도 관측**이기 때문이다',
  },
]);

if (process.argv[1] && process.argv[1].endsWith('copy-census.mjs')) {
  const { rows, decls, files } = census();
  console.log('\n=== 사본 전수 — 「정본이 있는데 같은 값을 다시 적은 자리」(지시 0080 조건 1) ===\n');
  const exact = rows.filter((r) => r.kind === 'exact');
  console.log(`  훑은 파일 ${files} · 배열/스칼라 export ${decls} · **자동 탐지 ${rows.length}건**`
    + ` — ★**같은 값 ${exact.length}** · 더 큰 목록 ${rows.length - exact.length}\n`);
  for (const r of rows) {
    console.log(`   ${r.name}  정본 ${r.decl}  [${r.kind === 'exact' ? '★같은 값' : `더 큰 목록 ${r.lineCount}종`}]`);
    console.log(`      → ${r.copy}:${r.line}  [${r.values.join(' · ')}]`);
  }
  if (!rows.length) console.log('   (자동 탐지 0)');
  console.log(`\n  ── ★손으로 등재한 사본 ${MANUAL_COPIES.length}건(자동으로 못 보는 계열) ──`);
  for (const m of MANUAL_COPIES) {
    console.log(`   ${m.what}  [${m.bound}]`);
    console.log(`      정본: ${m.canon}`);
    console.log(`      사본: ${m.copies.join(' · ')}`);
    console.log(`      ${m.why}`);
  }
  const unbound = MANUAL_COPIES.filter((m) => m.bound === '못 묶음');
  console.log(`\n  ⇒ **못 묶은 사본 ${unbound.length}건** — 전부 「왜」를 갖는다(조건 1ⓒ).`);
  console.log('\n⚠️ **자동 탐지는 값이 같은 것만 본다** — 개념만 같고 값이 다른 사본은 위 등재가 든다.');
  console.log('   ★**「목록에 없다」는 「사본이 없다」가 아니다.**\n');
}
