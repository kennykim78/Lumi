/**
 * ★★**위치로 지목한 자리 전수** (2026-08-24 · 지시 `0082` 조건 3).
 *
 * ★**왜** — `0078` 의 문법 면제 목록이 자리를 **`file:line`** 으로 못 박았는데, `0081` 에서
 *   **위쪽에 줄을 더하자 `:784` → `795`** 로 밀려 면제가 통째로 빗나갔다.
 *   ★★**위치로 지목한 것은 전부 사본이다 — 내용이 안 변해도 주변이 변하면 틀린다.**
 *
 * ★★**두 종류를 가른다** — 이 구별이 이 도구의 산출이다:
 *   · **기계 지목**(`machine`) — **코드가 그 값으로 무언가를 찾는다.** 줄이 밀리면 **조용히 빗나간다.**
 *     ⇒ **내용 지목으로 바꾼다**(문자열·해시·앵커).
 *   · **산문 지목**(`prose`) — 주석·문서가 **사람에게** 자리를 알려 준다. 밀리면 **사람이 알아본다.**
 *     ⇒ 바꾸지 않는다. ⚠️ 다만 **낡는다**는 사실은 남는다(고치는 비용 > 얻는 것).
 *
 * ⚠️ **이 도구가 보는 것 / 안 보는 것**:
 *   - **본다**: 소스에 **문자열 리터럴**로 든 `경로:숫자` 꼴.
 *   - **안 본다**: 런타임에 조립한 위치 · 배열 인덱스(`lines[42]`) · 바이트 오프셋 ·
 *     마크다운 문서의 인용(코드가 아니다).
 *   ★**「목록에 없다」는 「위치 지목이 없다」가 아니다.**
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

/** `경로:숫자` 꼴 — **문자열 리터럴 안에 있는 것만**. */
export const POS_RE = /['"`]([A-Za-z0-9_./-]+\.(?:mjs|js|json|md|css|html)):(\d+)['"`:\s]/g;

/**
 * ★**기계 지목인가** — 그 줄이 **비교·색인·집합 멤버십**에 쓰이나.
 *   ⚠️ 어림이다(정적 판정) — 그래서 **위험도를 매기지 않고 갈라 세기만** 한다.
 */
export function isMachine(line) {
  // 주석 줄은 사람이 읽는 자리다.
  if (/^\s*(\/\/|\*|\/\*)/.test(line)) return false;
  // 객체 필드로 들고 있거나(`at:`·`file:`) 비교·집합에 쓰면 기계 지목이다.
  return /\b(at|file|path|loc|where)\s*:/.test(line)
    || /===|!==|\.has\(|\.includes\(|\.get\(|\.set\(|\bSet\(|\bMap\(/.test(line);
}

/** 전수. **판정하지 않는다 — 갈라 센다.** */
export function census(dirs = SCAN_DIRS) {
  const rows = [];
  let files = 0;
  for (const d of dirs) {
    let list = [];
    try { list = walk(join(ROOT, d)); } catch { continue; }
    for (const p of list) {
      files += 1;
      const rel = relative(ROOT, p).replace(/\\/g, '/');
      const lines = readFileSync(p, 'utf8').split('\n');
      lines.forEach((l, i) => {
        for (const m of l.matchAll(new RegExp(POS_RE.source, 'g'))) {
          rows.push({
            file: rel, line: i + 1, target: m[1], targetLine: Number(m[2]),
            kind: isMachine(l) ? 'machine' : 'prose',
          });
        }
      });
    }
  }
  return { rows, files };
}

/**
 * ★**내용 지목으로 바꾼 자리** — 등재. 「왜 못 바꾸나」도 여기 적는다(조건 3ⓒ).
 */
export const CONVERTED = Object.freeze([
  {
    at: 'tools/narrow-grammar.mjs CONFIRMED_FALSE_POSITIVES · INTENTIONAL_NARROW',
    was: "`at: 'file:line'`",
    now: "`{file, has}` — 파일 + **문법 본문 조각**",
    why: '★**실제로 빗나갔다**(2026-08-23 · `:784` → `795`). 같은 회차에 위쪽 줄이 늘어 '
      + '① 그 자리가 새 좁음으로 잡히고 ② 옛 면제는 미아가 됐다. `W7b` 가 그 성질을 잠근다',
  },
]);

/**
 * ★★**범위를 적을 때 「켜면 몇 개 들어오나」를 같이 잰다**(2026-08-24 · 지시 `0082` 조건 3ⓔ · §1ⓑ).
 *
 * ★**「안 본다」와 「넣어도 못 본다」는 다르다.** `silent read` 는 「`web/`·`engine/` 미관측」이라고
 *   **정직하게** 적어 뒀는데 파일 필터가 `.mjs` 뿐이라 **범위에 넣어도 0 파일**이었다 —
 *   ★**정직한 범위 기술조차 낙관적일 수 있다.**
 * ⇒ 범위를 선언하는 도구마다 **각 디렉터리가 실제로 몇 개를 들이는지** 센다. **0 이면 그 범위는 거짓이다.**
 *
 * @returns {{dir:string, files:number}[]}
 */
export function scopeAdmission(dirs = SCAN_DIRS) {
  return dirs.map((d) => {
    let n = 0;
    try { n = walk(join(ROOT, d)).length; } catch { n = 0; }
    return { dir: d, files: n };
  });
}

/**
 * ★**합성 입력(대조군)** — 실제 지목이 아니라 **검사에 먹이는 예시**.
 *   ★**「위치 지목이다」와 「위치 지목처럼 생긴 것을 검사에 먹인다」는 다르다**
 *   (`narrow-grammar` 의 `INTENTIONAL_NARROW` 와 같은 계열 · **면제는 세고 적는다**).
 *   ⚠️ 등재하지 않으면 다음 사람이 **대조군을 고쳐** 뮤테이션을 죽인다.
 */
export const SYNTHETIC = Object.freeze([
  { file: 'tools/position-refs.test.mjs', why: '`P1`·`P2` 가 판정기에 먹이는 합성 문자열 — 실제 지목이 아니다' },
]);

/** ★**안 바꾼 것과 그 이유** — 세고 적는다(사유 없는 존치는 은폐다). */
export const KEPT = Object.freeze([
  {
    what: '산문 지목(주석·문서가 사람에게 자리를 알려 주는 것)',
    why: '★**밀리면 사람이 알아본다** — 기계가 그 값으로 찾지 않으므로 **조용히 틀리지 않는다.** '
      + '`0054` 의 「**조용히 틀리는 것만 검사가 필요하다**」의 재적용이다. '
      + '⚠️ 낡는 것은 맞다. 고치는 비용(전수 갱신)이 얻는 것(사람이 한 번 헷갈림)보다 크다',
    /* ★★**개수를 못 박지 않는다 — 이유를 적어 둔다**(2026-08-24 · 지시 0084 조건 2ⓑⓒ).
     *   산문 지목은 **주석을 쓸 때마다 늘어난다.** 절대수를 잠그면 **설명을 쓰는 것이 게이트를 깬다** —
     *   그건 신호가 아니라 소음이고, 다음 사람이 **주석을 안 쓰게** 만든다.
     *   ⇒ 잠그는 것은 **「기계 지목 0」**이고, 산문은 **세어서 찍되 잠그지 않는다.**
     *   ★**세는 것과 잠그는 것은 다르다** — 우리 규율의 「면제는 세고 적는다」는 **세라**는 뜻이지
     *   **얼어붙이라**는 뜻이 아니다. */
    counted: '매 실행 출력에 수와 상위 파일을 찍는다(잠그지 않는다 — 위 사유)',
  },
  {
    what: '동결 인용(`:170`·`:171` 처럼 회차 문서가 잠근 줄)',
    why: '⚠️★**감독 소유 문서**라 내가 못 고친다. 그리고 그 인용은 **회차 시점의 파일**을 가리키므로 '
      + '지금 파일에서 밀렸는지와 무관하다 — **역사 기록**이다. 다만 「지금 그 줄」로 읽으면 틀린다',
  },
]);

if (process.argv[1] && process.argv[1].endsWith('position-refs.mjs')) {
  const { rows, files } = census();
  const synth = new Set(SYNTHETIC.map((s) => s.file));
  const machine = rows.filter((r) => r.kind === 'machine' && !synth.has(r.file));
  const prose = rows.filter((r) => r.kind === 'prose');
  const skipped = rows.filter((r) => r.kind === 'machine' && synth.has(r.file));
  console.log('\n=== 위치로 지목한 자리 — 전수(지시 0082 조건 3) ===\n');
  console.log(`  훑은 파일 ${files} · 위치 지목 **${rows.length}건**`);
  console.log(`  ★**기계 지목 ${machine.length}**(줄이 밀리면 조용히 빗나간다) · 산문 지목 ${prose.length}(사람이 알아본다)`
    + ` · 합성 입력 ${skipped.length}(대조군 — 세어서 뺀다)\n`);
  if (machine.length) {
    console.log('  ── ★기계 지목 ──');
    for (const r of machine) console.log(`   ${r.file}:${r.line}  →  ${r.target}:${r.targetLine}`);
  } else {
    console.log('  ── ★기계 지목 **0** ── (전부 내용 지목으로 바뀌었거나 애초에 없었다)');
  }
  console.log(`\n  ── 산문 지목 상위 파일 ──`);
  const byFile = new Map();
  for (const r of prose) byFile.set(r.file, (byFile.get(r.file) || 0) + 1);
  for (const [f, n] of [...byFile].sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log(`   ${String(n).padStart(3)}  ${f}`);
  console.log(`\n  ── 내용 지목으로 바꾼 자리 ${CONVERTED.length}건 ──`);
  for (const c of CONVERTED) {
    console.log(`   ${c.at}`);
    console.log(`      ${c.was}  →  ${c.now}`);
    console.log(`      ${c.why}`);
  }
  console.log(`\n  ── 안 바꾼 것 ${KEPT.length}종(사유) ──`);
  for (const k of KEPT) console.log(`   · ${k.what}\n     ${k.why}`);
  const adm = scopeAdmission();
  const zero = adm.filter((a) => a.files === 0);
  console.log(`\n  ── 범위 실측(조건 3ⓔ) — ${adm.map((a) => `${a.dir}=${a.files}`).join(' · ')} ──`);
  console.log(zero.length
    ? `   ⛔ **0 을 들이는 범위 ${zero.length}**: ${zero.map((a) => a.dir).join(' · ')} — 「안 본다」가 아니라 **「넣어도 못 본다」**다`
    : '   ✔ **0 을 들이는 범위 0** — 선언한 범위가 전부 실제로 파일을 들인다');
  console.log('\n★**위치로 지목한 것은 전부 사본이다 — 내용이 안 변해도 주변이 변하면 틀린다.**');
  console.log('⚠️ 배열 인덱스·바이트 오프셋·런타임 조립 위치는 **안 본다**.\n');
}
