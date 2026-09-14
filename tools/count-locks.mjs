/**
 * ★★**절대수 잠금 전수 — 신호인가 소음인가** (2026-08-24 · 지시 `0086` 조건 3).
 *
 * ★**왜** — `0085` 에서 「면제를 세고 적어라」를 **절대수 잠금**으로 구현할 뻔했다.
 *   산문 지목 67건을 잠그면 **주석 한 줄 쓸 때마다 게이트가 깨진다.**
 *
 * > ★★**잠금은 행동을 바꾼다 — 소음이 되는 잠금은 사람에게 나쁜 습관을 가르친다.**
 * > 그 게이트는 「**산문을 쓰지 마라**」를 가르치게 된다.
 *
 * ★★**가르는 기준은 하나다**(발주 조건 3ⓑ):
 *   **「사람이 정상적으로 일할 때 늘어나는 수인가」**
 *   · **아니오 → 신호.** 그 수가 변한다는 것은 **누군가 뜻을 갖고 바꿨다**는 뜻이다. **잠근다.**
 *   · **예 → 소음.** 주석·테스트·파일을 더하면 저절로 는다. **세되 잠그지 않는다.**
 *
 * ★**대리 판정**(자동화할 수 있는 근사): **세는 대상이 「선언한 목록」인가 「훑은 결과」인가.**
 *   · 선언 목록(`GAPS.length`·`COMP_STRINGS.length`) — 손으로 고쳐야 변한다 ⇒ **신호**
 *   · 훑은 결과(`census().rows.length`·파일 수) — 코드를 쓰면 변한다 ⇒ **소음 위험**
 *   ⚠️ **대리는 대리다** — 훑은 결과라도 **불변식**(「위반 0」)이면 신호다. 그래서 **`0` 은 따로 센다.**
 *
 * ⚠️ **이 도구가 보는 것 / 안 보는 것**:
 *   - **본다**: `tools/*.test.mjs` 의 `assert.equal(x.length, N)` 꼴.
 *   - **안 본다**: `assert.ok(x > N)`(바닥 — 애초에 잠금이 아니다) · 런타임 조립 단언 ·
 *     `engine/`·`web/` 유닛(제품 값을 잠그는 것은 **이 물음의 대상이 아니다**).
 *   ★**「목록에 없다」는 「소음 잠금이 없다」가 아니다.**
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { stringSpans, inString } from './_string-spans.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const SCAN_DIRS = Object.freeze(['tools', '.claude/skills']);

const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.git' || name === 'worktrees') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.test\.mjs$|\.selftest\.mjs$/.test(name)) out.push(p);
  }
  return out;
};

/** `assert.equal(<무엇>.length, N)` — **수를 못 박는** 자리. */
export const COUNT_LOCK_RE = /assert\.(?:equal|strictEqual)\(\s*([^,]{1,80}?)\.length,\s*(\d+)/g;

/**
 * ★**한 줄의 「진짜」 절대수 잠금** — ⛔**문자열 안의 단언은 안 센다**.
 *
 * ★★**인용된 단언은 단언이 아니다**(`0231` 조건 3 축 T4 · `0233` 4-b 가 이 자를 목록에 올렸다).
 *   ⚠️**실물로 물었다** — `0226-guard.test.mjs` 의 합성 입력
 *   `const real = '…assert.equal(rows.length, 94);…'` 를 **진짜 잠금으로 셌고**, 그 회차가
 *   자기 시험을 **비켜 써야** 했다. ★비켜 써야 했다는 것이 그 병이 살아 있다는 증거였다.
 *   ⇒ **그 `assert.` 가 문자열 안인지**를 **자리로** 묻는다(⛔줄 전체를 지워 보는 어림은
 *   **같은 수가 안팎에 다 있으면** 못 가른다 · `0232` 4-a 가 인구조사에 붙인 그 방식).
 *
 * @returns {Array<{subject:string, n:number, index:number}>}
 */
export function locksIn(line) {
  const spans = stringSpans(line);
  const out = [];
  for (const m of String(line).matchAll(new RegExp(COUNT_LOCK_RE.source, 'g'))) {
    if (inString(spans, m.index)) continue;
    out.push({ subject: m[1].trim(), n: Number(m[2]), index: m.index });
  }
  return out;
}

/**
 * ★**훑은 결과인가** — 세는 대상이 파일/코드를 훑어 만든 것인가.
 *   훑은 결과는 **코드를 쓰면 는다** ⇒ 소음 위험.
 */
export function isScanned(subject) {
  return /\b(rows|files|census|audit|walk|glob|matches|hits|found|scan|all|lines|src)\b/i.test(subject);
}

/**
 * ★★**이름 대신 형태·수입·경로로 본다**(2026-08-25 · 지시 `0088` 조건 4ⓐ).
 *
 * ⚠️★`isScanned` 는 **이름**을 봤고 **11건을 잘못 물었다**(`rows`·`all`·`hits` 가 양쪽에 쓰인다).
 *   ⇒ 좁힌 잣대는 셋을 본다:
 *     ① **형태** — 그 줄에 **리터럴 인자**가 있으면 **합성 입력**이다(`scan('…')`).
 *     ② **경로** — 그 파일이 **자기 도구의 테스트**면 자기 출력을 문 것이다(④ⓑ).
 *     ③ **수입** — 대상이 **대문자 등재 이름**이면 선언 목록이다(`GAPS`·`COMP_STRINGS`).
 *
 * ★★**자기 파일 제외를 규율로**(조건 4ⓑ) — 도구가 **자기 출력을 물면 수가 거짓이 된다.**
 *   우리 반복 실물: `narrow-grammar`·`copy-census`·`position-refs`·`count-locks` **넷** 모두 그랬다.
 */
/**
 * ★**`narrowKind` 의 치역 전부** — CLI 통이 이것으로 만들어진다(`0228` 조건 3-a).
 * ⚠️갈래를 더하면서 **여기를 안 고치면** CLI 가 다시 터진다 — `count-locks.test` 가 그것을 든다.
 */
export const KINDS = Object.freeze(['불변식', '합성입력', '선언목록', '자기출력', '소음위험']);

export function narrowKind(row) {
  if (row.n === 0) return '불변식';
  // ① 합성 입력 — 리터럴을 스캐너에 먹인 것(코드를 써도 안 는다).
  if (/\(\s*['"`]/.test(row.subject)) return '합성입력';
  // ③ 대문자 등재 이름 — 선언 목록.
  if (/\b[A-Z][A-Z0-9_]{2,}\b/.test(row.subject)) return '선언목록';
  // ② 자기 도구의 테스트가 자기 인구조사를 부른 것.
  if (row.selfScan) return '자기출력';
  return isScanned(row.subject) ? '소음위험' : '선언목록';
}

/**
 * ★**자기 파일인가** — `foo.test.mjs` 가 `foo.mjs` 의 인구조사를 부르면 **자기 출력**을 문다.
 *   ⚠️ 이름 규약(`X.test.mjs` ↔ `X.mjs`)에 기댄다 — 그 규약 밖은 못 본다(적어 둔다).
 */
export const isSelfScan = (file, subject) => {
  const base = file.replace(/\.(test|selftest)\.mjs$/, '');
  return file !== base && /\b(census|audit|scan)\s*\(/.test(subject) === false
    ? false
    : file !== base && /census|audit|scan/i.test(subject);
};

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
        if (/^\s*(\/\/|\*|\/\*)/.test(l)) return;                 // 주석은 단언이 아니다
        for (const { subject, n } of locksIn(l)) {                 // ★인용된 단언은 안 센다
          /* ★**0 은 언제나 신호다** — 「위반 0」·「미등재 0」은 **불변식**이고
           *   정상적으로 일해도 늘지 않는다(늘면 그것이 사건이다). */
          const row = { file: rel, line: i + 1, subject, n, selfScan: isSelfScan(rel, l) };
          row.kind = narrowKind(row);          // ★이름이 아니라 형태·경로로(조건 4ⓐ)
          row.kindByName = n === 0 ? '불변식' : isScanned(subject) ? '소음위험' : '선언목록';
          rows.push(row);
        }
      });
    }
  }
  return { rows, files };
}

/**
 * ★**대리 판정이 잘못 문 자리** — 읽어서 **신호**로 확인한 것. ★**면제는 세고 적는다.**
 *
 * ⚠️★**이름으로 세는 대리는 이름에 속는다**(2026-08-24 실측) — `rows`·`all`·`hits` 같은
 *   흔한 변수명이 **선언 목록과 훑은 결과 양쪽**에 쓰인다. `narrow-grammar`·`copy-census` 가
 *   각각 한 번씩 같은 실패를 했고, **세 번째**다. ⇒ **읽어서 확인한 것만** 여기 적는다.
 */
export const CONFIRMED_SIGNAL = Object.freeze([
  { at: 'tools/comp-coverage-matrix.test.mjs', subject: 'rows',
    why: '**아트보드 수**(73). 우리가 코드를 써도 안 는다 — **디자인이 새 장을 보내야** 는다. '
      + '★그때 울어야 하는 것이 이 잠금의 존재 이유다(`0077` 이 71→73 을 그렇게 잡았다)' },
  { at: 'tools/copy-census.test.mjs', subject: 'all',
    why: '**계약 SSOT 의 카드 종류**(11). 손으로 고쳐야 변한다 — 선언 목록이다' },
  { at: 'tools/output-hygiene.test.mjs', subject: 'scan',
    why: '**합성 입력** — 리터럴 문자열을 스캐너에 먹인다. 코드를 써도 안 는다(뮤테이션 대조군)' },
  { at: 'tools/position-refs.test.mjs', subject: 'hits',
    why: '**합성 입력** — `P2` 가 판정기에 먹이는 리터럴이다' },
  { at: 'tools/request-probe.test.mjs', subject: 'activeOf',
    why: '**등재(니들)에서 파생** — 요청을 더해야 변한다' },
  { at: '.claude/skills/lumi-qa/token-role-lint.selftest.mjs', subject: 'scan',
    why: '**합성 입력**(`naive`) — 셀프테스트 대조군' },
  { at: 'tools/order-conflict.test.mjs', subject: 'r.rows',
    why: '★**합성 발주**를 검출기에 먹인다(`O1`·`O3`) — 코드를 써도 안 는다. '
      + '⚠️ 좁힌 잣대가 **리터럴 인자**로는 못 갈랐다(합성 입력이 **변수를 거쳐** 들어온다)' },
  { at: 'tools/count-locks.test.mjs', subject: 'hit',
    why: '★**합성 입력 — 이 도구가 자기 추출기에 먹이는 문자열**(`L6`). '
      + '⚠️ 이 회차 **네 번째** 같은 형태다(`narrow-grammar`·`position-refs`·`copy-census` 에 이어) — '
      + '★**검사에 먹이는 예시가 검사에 걸리는 것**은 자기 참조 도구의 **구조적 성질**이고, '
      + '매번 등재로 뺀다. 안 빼면 목록이 자기 자신으로 부푼다' },
  { at: 'tools/copy-census.test.mjs', subject: 'r.rows',
    why: '★**합성 입력 — PHP 축 검출기에 가짜 파일 둘을 먹인다**(`C13`·`C14` · 2026-09-02 · 지시 `0152` 조건 1). '
      + '입력이 **테스트 안에 리터럴로 고정**이라 결과 1 은 움직이는 수가 아니라 **정의**다. '
      + '⚠️★**여섯 번째** 같은 형태다(`narrow-grammar`·`position-refs`·`copy-census`·`count-locks`·`hollow-assert` 에 이어) — '
      + '★자기 참조 도구의 구조적 성질이 또 확인됐다. **잣대를 좁히는 대신 등재로 뺀다**(좁히면 진짜 스캔 잠금을 놓친다)' },
  { at: 'tools/hollow-assert.test.mjs', subject: 'hits',
    why: '★**합성 입력 — 한 줄짜리 리터럴을 `findClosedSample` 에 먹인다**(`HA8`). '
      + '입력이 **글자 하나로 고정**이라 결과 1 은 움직이는 수가 아니라 **정의**다. '
      + '⚠️★**다섯 번째** 같은 형태다(`narrow-grammar`·`position-refs`·`copy-census`·`count-locks` 에 이어) — '
      + '자기 참조 도구의 구조적 성질이 또 확인됐다. '
      + '★그리고 이 등재를 **`hollow-assert` 를 만든 그 회차에** 하게 됐다는 것이 요점이다: '
      + '**공허한 단언을 찾는 자를 만들자 기존 자가 그 자의 단언을 물었다** — 두 자가 같은 축을 다르게 본다' },
]);

/** 대리가 소음으로 봤지만 **읽어서 신호로 확인**된 자리인가. */
export const confirmedSignal = (row) =>
  CONFIRMED_SIGNAL.some((c) => row.file === c.at && row.subject.includes(c.subject));

/**
 * ★**소음으로 판정해 푼 자리** — 등재(조건 3ⓒ). **사유를 코드 주석에도 남긴다.**
 */
export const RELAXED = Object.freeze([
  {
    at: 'tools/position-refs.test.mjs P9 (산문 지목)',
    was: '산문 67건을 절대수로 잠글 뻔했다(지시 0084 조건 2ⓒ 를 그렇게 읽으면)',
    now: '`assert.ok(prose.length > 30)` — **바닥만** 둔다(세는 경로가 죽었는지만 본다)',
    why: '★**주석을 쓸 때마다 는다.** 잠그면 게이트가 「산문을 쓰지 마라」를 가르친다. '
      + '잠근 것은 **「기계 지목 0」**(불변식) 하나다',
  },
]);

/**
 * ★★**규율 문장**(조건 3ⓓ) — 다음 사람이 절대수를 다시 잠그지 않게 **기계가 들게** 한다.
 *   ⚠️ 문장을 주석에만 두면 **안 읽는다.** 유닛이 이 문자열을 단언한다.
 */
export const RULE = Object.freeze({
  question: '사람이 정상적으로 일할 때 늘어나는 수인가',
  ifYes: '소음 — 세되 잠그지 않는다(바닥이나 상한만)',
  ifNo: '신호 — 잠근다(변하면 누군가 뜻을 갖고 바꾼 것이다)',
  zero: '0 은 언제나 신호다 — 불변식이고, 늘면 그것이 사건이다',
  why: '★잠금은 행동을 바꾼다 — 소음이 되는 잠금은 사람에게 나쁜 습관을 가르친다',
});

if (process.argv[1] && process.argv[1].endsWith('count-locks.mjs')) {
  const { rows, files } = census();
  /* ★★**CLI 통이 `narrowKind` 의 치역보다 좁아 즉시 터졌다**(`0228` 조건 3-a · `0227 §6-ⓓ` 발견).
   *   `narrowKind` 는 `0088` 에 **`합성입력`·`자기출력` 둘을 더했는데** 이 통은 셋 그대로였다
   *   ⇒ `by[r.kind].push` 가 `undefined.push` 로 **첫 행에서 터졌다**.
   *   ★**모듈도 그 자의 시험도 초록이었다** — 아무도 이 자를 **돌려 보지 않았다**.
   *   ⇒ ★**「시험이 초록인 자」와 「돌아가는 자」는 다른 축이다.**
   *   ⛔통을 손으로 적지 않는다 — **`KINDS` 에서 만든다**(치역이 늘면 여기도 는다). */
  const by = Object.fromEntries(KINDS.map((k) => [k, []]));
  for (const r of rows) {
    if (!by[r.kind]) throw new Error(`count-locks: 모르는 갈래 \`${r.kind}\` — \`KINDS\` 에 더해라`);
    by[r.kind].push(r);
  }
  console.log('\n=== 절대수 잠금 — 신호인가 소음인가(지시 0086 조건 3) ===\n');
  console.log(`  훑은 테스트 파일 ${files} · 절대수 잠금 **${rows.length}건**`);
  console.log(`  ${KINDS.map((k) => `${k} ${by[k].length}`).join(' · ')}\n`);
  console.log(`  ★기준: **「${RULE.question}」**`);
  console.log(`     예 → ${RULE.ifYes}`);
  console.log(`     아니오 → ${RULE.ifNo}`);
  console.log(`     0 → ${RULE.zero}\n`);
  const real = by['소음위험'].filter((r) => !confirmedSignal(r));
  const misread = by['소음위험'].filter(confirmedSignal);
  console.log(`  ── ★소음 위험 ${by['소음위험'].length}건 → **읽어서 신호로 확인 ${misread.length}**`
    + ` ⇒ **남는 소음 ${real.length}** ──`);
  for (const r of real) console.log(`   ⛔ ${r.file}:${r.line}  ${r.subject}.length === ${r.n}`);
  if (!real.length) console.log('   (남는 소음 없음 — 대리가 문 11건은 전부 읽어서 신호로 확인)');
  console.log('  ⚠️★**이름으로 세는 대리는 이름에 속는다** — `rows`·`all`·`hits` 가 양쪽에 쓰인다'
    + '(`narrow-grammar`·`copy-census` 에 이어 **세 번째** 같은 실패).');
  console.log(`\n  ── 소음으로 판정해 푼 자리 ${RELAXED.length}건 ──`);
  for (const x of RELAXED) {
    console.log(`   ${x.at}`);
    console.log(`      전: ${x.was}`);
    console.log(`      후: ${x.now}`);
    console.log(`      ${x.why}`);
  }
  console.log(`\n★**${RULE.why}**`);
  console.log('⚠️ 대리 판정이다(선언 목록 ↔ 훑은 결과) — **읽어서 확인**해야 최종이다.\n');
}
