/**
 * ★★**닫으면 공허해지는 단언을 찾는다** (2026-08-27 신설 · 지시 `0106` 조건 4ⓑ).
 *
 * ★**왜 지금** — `0104 §2ⓓ` 가 「**같은 형태가 셋이면 축이다**」로 미뤘고, `0105` 에서 셋이 찼다:
 *   1. `S9` — 「오인용 이력 행 **=== 1**」: 이력을 **더 적으면** 빨개졌다(기록하는 쪽을 벌준다)
 *   2. `H7` — 「보류 **=== 18**」: 보류가 **줄면** 빨개졌다(성과를 벌준다)
 *   3. `JG4` — 구간을 **시작보다 앞에서** 잘라 **빈 문자열**을 부정형으로 검사 → **늘 통과**
 *   ⇒ 미룬 값을 치른다. ★**도달했다고도 적는다.**
 *
 * ── 무엇을 재나(세 형태만 · 전수 탐지가 아니다) ──
 *   `늘참`   빈 입력에 **부정형**이라 무엇이든 통과하는 단언 (`JG4` 형)
 *   `절대수` 「x.length === N」 계열 — **좋은 일이 일어나면 빨개진다** (`S9`·`H7` 형)
 *   `닫힌표본` 닫힌 항목 이름(`13j` 등)을 **표본으로** 쓰는 단언 — 그 항목이 닫히면 죽는다
 *
 * ⚠️⚠️★**이 자가 원리적으로 못 보는 것**(먼저 적는다 — 상위 조항):
 *   · **정적 텍스트만** 본다. 값이 실행 시 무엇이 되는지는 모른다 →
 *     ★**「늘참」은 「빌 수 있다」이지 「비어 있다」가 아니다.** 확정이 아니라 **후보**다.
 *   · **절대수가 다 나쁜 것은 아니다** — 「걸음 7개」처럼 **정의상 고정된 수**는 잠가야 한다.
 *     ⇒ 그래서 **면제 목록**을 두고 **개수를 찍는다**(눈감기가 되지 않게).
 *   · 단언 밖의 공허(테스트가 아예 안 도는 것)는 **다른 축**이다(`check-inventory` 소관).
 *
 *   node tools/hollow-assert.mjs           # 표
 *   node tools/hollow-assert.mjs --json    # 기계 판독
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { hasRealAssert } from './_string-spans.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/** 훑는 곳 — 우리 잠금이 사는 자리. */
export const SCAN_DIRS = ['tools', 'web', 'engine', '.claude/skills'];

/* ★★**인용된 단언은 단언이 아니다**(`0231` 조건 3 축 T4 · `0233` 4-b 가 이 자를 목록에 올렸다).
 *   아래 검출기 넷은 전부 **줄에서 `assert.` 를 물고 자리를 안 물었다** ⇒ 문자열 안의 단언을
 *   진짜로 셌다. ⇒ `hasRealAssert` 로 **자리를 묻는다**(`0232` 4-a 가 인구조사에 붙인 그 방식).
 *   ⚠️`findClosedSample` 의 **닫힌 이름**은 문자열 안이어야 정상이다 — 자리를 묻는 것은
 *   **`assert.` 쪽**이지 인자 쪽이 아니다. */

/**
 * ★**면제** — 사유 없이 넣으면 그건 면제가 아니라 은폐다(상위 조항).
 * 「정의상 고정된 수」만 든다. **개수를 출력에 찍는다.**
 */
export const EXEMPT = Object.freeze([
  { re: /STEPS\.length/, why: '걸음 7개는 **정의**다 — 늘거나 줄면 그건 계약 변경이다' },
  { re: /ROUNDS\.length/, why: '판 9개는 **정의**다(무엇을 걷는지의 목록)' },
  { re: /VERDICTS|STOP_KINDS/, why: '갈래 이름 수는 어휘 계약이다' },
  { re: /MUST_BLOCK\.length/, why: '금지 케이스 수는 **줄면 안 되는 쪽**이라 절대수가 맞다' },
  /* ⚠️★**여기 있던 `ROUND_ALLOW` 면제를 뺐다**(2026-08-28 · 지시 `0108` 조건 2ⓒ).
   *   `0106` 에 「한시 예외는 딱 그만큼이라야 한다」는 사유로 면제했는데, ★**「한시」와 「고정」은 반대말이다.**
   *   그 면제 때문에 `G7`(예외 === 2)이 **이 자에 안 걸렸고**, 감독이 예외를 지우자 그대로 빨개졌다.
   *   ⇒ ★**면제가 탐지기를 껐다.** 면제 목록은 「정의상 고정된 수」만 든다 — 소멸이 예정된 것은 아니다. */
]);

/**
 * ★★**닫힌 항목의 이름 — 「이름이 같은 것」이 아니라 「닫힌 그것」이어야 한다**
 * (2026-08-28 개정 · 지시 `0110` 조건 2).
 *
 * ⚠️★**첫 판은 `['13j','13k','7c','8e']` 였고 12건을 물었는데 실측 결과 12건 다 살아 있었다.**
 *   뮤테이션으로 갈랐다 — 사본에서 그 이름을 없는 이름으로 바꾸니 **11건이 울었다**
 *   (`_workspace/0110/closed-sample-triage.mjs`). 나머지 1건도 라이브 컴프에서 계산한 값이었다.
 *
 * ★**왜 틀렸나** — 닫힌 것은 **`tension:13j`**(보류 등재의 한 가닥)이고,
 *   테스트가 쓰는 `'13j'` 는 **살아 있는 아트보드 id** 다(라이브 스냅샷에 3회 실재).
 *   ⇒ ★★**같은 낱말이 두 자를 가리켰다** — 이 저장소가 `MEASURE_LABELS` 를 만든 바로 그 이유이고,
 *     그 함정에 **내가 만든 탐지기가 빠졌다.**
 *
 * ⇒ **한정된 키**(`tension:13j` 처럼 `<종류>:<이름>`)로만 문다. 맨이름은 **안 문다** —
 *   그건 「닫힌 항목」이 아니라 「이름이 같은 무엇」일 수 있다.
 * ⚠️맨이름으로 죽은 표본은 이 자가 **원리적으로 못 본다**(한정자가 없으면 구별할 근거가 없다).
 */
export const CLOSED_ITEMS = Object.freeze([
  { id: 'tension:13j', why: '`0100 §2ⓓ` 에서 닫힘 — `kenny:spicyOptOut` 로 이관(`WAVE_GAP_VERDICTS.tensionClosed`)' },
]);

/** 한정 키만 든다. ★맨 아트보드 이름(`13j` 등)은 **여기 없다** — 위 주석의 이유. */
export const CLOSED_NAMES = Object.freeze(CLOSED_ITEMS.map((c) => c.id));

/**
 * ★★**형태 4 — 소멸이 예정된 대상이 「살아 있음」을 든 단언**(2026-08-28 신설 · 지시 `0108` 조건 2ⓒ).
 *
 * ★**왜 셋으로 모자랐나** — `G8` 이 `roundAllowed('api/room.php') === true` 로 **예외가 살아 있음**을
 *   들고 있었다. 수도 아니고 부정형도 아니고 **닫힌 이름**도 아니다(그때는 아직 안 닫혔다).
 *   ⇒ 셋째 형태는 **이미 닫힌 이름**을 보는데, 이건 **닫힐 것이 정해진 대상**이다. 다른 축이다.
 *
 * > ★★**소멸 조건을 든 검사와, 그 대상이 살아 있음을 든 검사가 같은 파일에 있으면,
 * >   소멸은 언제나 빨강을 낳는다.**
 *
 * ⚠️★**이름을 손으로 등재한다** — 「소멸이 예정됨」은 소스에서 자동으로 못 읽는다(주석의 뜻이다).
 *   그래서 **등재이고, 등재는 세고 적는다.** 등재가 비면 이 형태는 아무것도 안 본다.
 */
export const LIFECYCLE_NAMES = Object.freeze([
  { name: 'ROUND_ALLOW',
    why: '회차 한시 예외 — `closeWhen` 이 소스에 적혀 있고 감독이 지운다(`0104` 열림 → `0108` 닫힘). '
      + '★실물: `G7`·`G8` 이 이것이 **살아 있음**을 들다가 지워지자 빨개졌다' },
]);

/**
 * 형태 4 판정 — 등재된 이름을 **긍정형**으로 든 단언.
 * ⚠️「없다/비었다」를 든 단언은 **후보가 아니다** — 그건 소멸 뒤에도 성립한다(오히려 그쪽이 옳다).
 */
export function findLifecycleBound(src, file) {
  const lines = src.split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    const L = lines[i];
    if (!hasRealAssert(L)) continue;                                                       // ★인용은 단언이 아니다
    // 위 6줄을 같이 본다 — `const a = allowAudit(ROUND_ALLOW)` 처럼 한 걸음 건너 오는 형태가 있다.
    const ctx = lines.slice(Math.max(0, i - 6), i + 1).join('\n');
    /* ⚠️★**따옴표 안의 이름은 이름이 아니다.** `src.indexOf('export const ROUND_ALLOW')` 는
     *   **글자를 찾는 것**이지 그 목록을 쓰는 것이 아니다 — 첫 판이 그걸 후보로 올렸다(오탐 1). */
    const code = ctx.replace(/'[^']*'|"[^"]*"|`[^`]*`/g, "''");
    const hit = LIFECYCLE_NAMES.find((n) => new RegExp(`\\b${n.name}\\b`).test(code));
    if (!hit) continue;
    /* ⚠️★**목록을 도는 안쪽은 안전하다.** `for (const r of ROUND_ALLOW)` 안의 단언은
     *   목록이 비면 **0바퀴**라 아예 안 돈다 — 「살아 있음을 든다」가 아니다(오탐 2). */
    if (new RegExp(`for\\s*\\([^)]*\\bof\\s+${hit.name}\\b`).test(code)) continue;
    /* ★**긍정형만** — 「살아 있다」를 드는 것이 위험이다.
     *   `=== true` · `=== N`(N≥1) · `.length >= 1` 계열. 「0」·「false」·「<=」는 소멸 뒤에도 참이다. */
    const positive = /,\s*true\s*[,)]/.test(L)
      || /assert\.equal\([^,]*,\s*[1-9]\d*\s*[,)]/.test(L)
      || /\.length\s*>=?\s*[1-9]/.test(L);
    if (!positive) continue;
    out.push({ kind: '생애주기', file, line: i + 1, subject: hit.name, text: L.trim().slice(0, 110) });
  }
  return out;
}

const isExempt = (line) => EXEMPT.some((e) => e.re.test(line));

/** 파일을 재귀로 모은다(테스트 파일만). */
function testFiles(dir, acc = []) {
  let entries = [];
  try { entries = readdirSync(join(ROOT, dir)); } catch { return acc; }
  for (const name of entries) {
    const rel = `${dir}/${name}`;
    const abs = join(ROOT, rel);
    let st;
    try { st = statSync(abs); } catch { continue; }
    if (st.isDirectory()) { if (name !== 'node_modules') testFiles(rel, acc); continue; }
    if (/\.(test|selftest)\.(mjs|js)$/.test(name)) acc.push(rel);
  }
  return acc;
}

/**
 * ★**형태 1 — 늘 참인 단언.**
 * 구간·집합을 **잘라서** 만든 값에 **부정형**(`!`·`ok(!…)`·`equal(…, 0)`)을 대면
 * 그 구간이 비었을 때 **무엇이든 통과**한다. `JG4` 가 정확히 그것이었다.
 *
 * 냄새 — 같은 단언 줄(또는 바로 위 몇 줄)에서 `slice(`/`match(`/`filter(` 로 만든 값을
 *        부정형으로 검사하는데, **빈 결과를 걸러내는 가드가 그 근처에 없다.**
 */
/**
 * ★`.slice(a, b)` 에서 **경계가 `indexOf`/`search` 에서 오고 인자가 둘**인가.
 *
 * ⚠️★**정규식으로 하려다 `JG4` 를 놓쳤다.** `slice([^)]*,` 는 안쪽 `indexOf('…')` 의 닫는 괄호에
 *   먼저 걸려 **쉼표를 못 본다** — 바로 그 형태(`slice(indexOf(x), indexOf(y))`)가 원본이었다.
 *   ⇒ **괄호를 세어** 인자를 가른다. 문자열을 구조로 읽을 때 정규식을 믿지 않는다(이 리포 단골 함정).
 * @param {string} text @returns {boolean}
 */
export function hasTwoArgIndexOfSlice(text) {
  let at = text.indexOf('.slice(');
  while (at >= 0) {
    let depth = 0, topComma = false, end = -1;
    for (let i = at + 6; i < text.length; i += 1) {
      const c = text[i];
      if (c === '(') depth += 1;
      else if (c === ')') { depth -= 1; if (depth === 0) { end = i; break; } }
      else if (c === ',' && depth === 1) topComma = true;
    }
    if (end > 0) {
      const args = text.slice(at + 7, end);
      if (topComma && /\b(indexOf|search)\s*\(/.test(args)) return true;
    }
    at = text.indexOf('.slice(', at + 1);
  }
  return false;
}

/**
 * ★**두 인자 `indexOf` slice 로 만든 이름들**을 모은다 — `const seg = SRC.slice(SRC.indexOf(a), …)`.
 * ⚠️이름 없이 바로 쓰는 형태(`(x.slice(…)).test()`)는 못 본다 — 적어 두고 넘어간다.
 * @param {string} text @returns {string[]}
 */
export function slicedNames(text) {
  const out = [];
  for (const line of text.split('\n')) {
    const m = line.match(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/);
    if (!m) continue;
    if (hasTwoArgIndexOfSlice(line)) out.push(m[1]);
  }
  return out;
}

export function findAlwaysTrue(src, file) {
  const lines = src.split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    const L = lines[i];
    if (!/assert\.(ok|equal|deepEqual|match|doesNotMatch)/.test(L)) continue;
    if (!hasRealAssert(L, /assert\.(ok|equal|deepEqual|match|doesNotMatch)/g)) continue;   // ★인용은 단언이 아니다
    const negative = /assert\.ok\(\s*!/.test(L) || /assert\.doesNotMatch/.test(L)
      || /assert\.(equal|deepEqual)\([^,]*,\s*(0|\[\]|''|"")\s*[,)]/.test(L);
    if (!negative) continue;
    const ctx = lines.slice(Math.max(0, i - 8), i + 1).join('\n');
    /* ★★**첫 판은 201 후보를 냈다 — 그건 신호가 아니라 노이즈다.**
     *   `assert.deepEqual(problems, [], …)`(위반 0 을 보이는 정상 형태)까지 전부 걸렸다.
     *   ⇒ **우리 프로젝트 문체 전체**를 후보로 올린 것이고, 그러면 아무도 안 본다.
     *   ★**전건에 뜨는 검사는 검사를 의심하라**(우리 조항)를 나에게 먼저 적용한다.
     *
     *   ⇒ 좁힌다: 위험은 **「구간을 잘랐는데 그 구간이 빌 수 있다」**이지
     *     「전체를 걸렀는데 0 이다」가 아니다. `JG4` 가 정확히 앞쪽이었다 —
     *     `slice(indexOf(a), indexOf(b))` 에서 끝이 시작보다 **앞**이라 늘 빈 문자열이었다.
     *   ⇒ **경계가 `indexOf`/`search` 에서 오는 `slice(` 두 인자**만 후보로 든다. */
    /* ★**문맥에 그 모양이 있는 것과 「이 단언이 그 값을 본다」는 다르다.**
     *   첫 판은 문맥만 보고 골라서, 바로 위에 잘린 값이 있으면 **다른 값을 보는 단언까지** 걸었다
     *   (자기 적용에서 오탐 1건 실측). ⇒ **잘라 만든 이름**을 집어 단언이 그 이름을 쓰는지 본다. */
    const sliced = slicedNames(ctx);
    if (!sliced.length) continue;
    if (!sliced.some((n) => new RegExp(`\\b${n}\\b`).test(L))) continue;
    // ★빈 구간을 막는 가드가 근처에 있으면 후보가 아니다(그 가드가 바로 처방이다).
    /* ★**막는 것 셋** — 하나라도 있으면 그 구간은 「빈 채로 통과」할 수 없다.
     *   ③ 이 「긍정 단언」이 실측으로 들어왔다: `web/leadBlock.test.js` 가 같은 잘린 값에
     *     `=== 4` 를 걸고 있어서, 구간이 비면 **그쪽이 먼저 터진다.** 형태는 맞지만 위험이 아니다.
     *   ⇒ 후보에서 뺀다. ★오탐을 줄이는 것도 **검사를 신호로 만드는 일**이다. */
    const positiveOnSame = sliced.some((n) => new RegExp(
      `assert\\.(equal|deepEqual|match|ok)\\([^\\n]*\\b${n}\\b[^\\n]*,\\s*(?!0\\b)[1-9]`
    ).test(ctx));
    const guarded = /assert\.ok\([^\n]*\.length\s*>\s*\d/.test(ctx)
      || /assert\.ok\(\s*\w+\s*>\s*\w+/.test(ctx)          // to > from 류
      || /구간이 비|빈 구간|좌표가 깨/.test(ctx)
      || positiveOnSame;
    if (guarded) continue;
    out.push({ kind: '늘참', file, line: i + 1, text: L.trim().slice(0, 110) });
  }
  return out;
}

/**
 * ★**형태 2 — 좋은 일을 벌주는 절대수.**
 * 「보류 === 18」·「이력 === 1」처럼 **움직이는 것을 못 박은** 단언. 줄거나 느는 것이
 * **성과**인 축에서는 이것이 **일할 때마다 빨개지는 검사**가 된다.
 * > ★**단언은 방향을 들고, 출력은 수를 든다.**
 */
export function findFrozenCount(src, file) {
  const lines = src.split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    const L = lines[i];
    if (!/assert\.equal\(/.test(L)) continue;
    if (!hasRealAssert(L, /assert\.equal\(/g)) continue;                                   // ★인용은 단언이 아니다
    if (!/\.length|\.size|\bcount\b/.test(L)) continue;
    const m = L.match(/,\s*(\d+)\s*[,)]/);
    if (!m) continue;
    /* ⚠️★**첫 판은 `N <= 1` 을 건너뛰었다** — 노이즈를 줄이려고. 그런데 `S9` 가 정확히
     *   「이력 행 **=== 1**」이었다. ★**내가 잡으려던 셋 중 하나를 내 임계값이 잘라 냈다.**
     *   (돌려 보고서야 알았다 — 세 사례에 대고 재지 않았으면 못 봤다.)
     *   ⇒ `0` 만 뺀다(그건 「없다」라서 방향 단언에 가깝다). */
    if (Number(m[1]) === 0) continue;
    if (isExempt(L)) continue;
    /* ★**움직이는 것만 후보다.** 파일 안에 리터럴로 박아 둔 배열의 길이를 잠그는 것은
     *   「정의를 잠그는 것」이라 옳다. 위험한 것은 **살아 있는 데이터**를 센 수다 —
     *   `S9`(`MEASURE_LABELS.filter(…)`)·`H7`(`conditionSplit()`)이 둘 다 그랬다.
     *   ⚠️★그리고 **그 판정은 단언 줄만 보면 안 된다** — `H7` 은 윗줄에서
     *     `const split = conditionSplit()` 로 만들고 단언 줄에는 `split.length` 만 있다.
     *     첫 판이 그래서 `H7` 을 놓쳤다. ⇒ **이름이 어디서 왔는지 위 6줄을 거슬러 본다.** */
    const ctx = lines.slice(Math.max(0, i - 6), i + 1).join('\n');
    const name = (L.match(/assert\.equal\(\s*([A-Za-z_$][\w$]*)/) || [])[1];
    const assignedLive = name
      && new RegExp(`(const|let|var)\\s+${name}\\s*=[^\\n]*(\\(|\\.filter\\()`).test(ctx);
    const live = /\w\s*\([^)]*\)\s*\.(length|size)/.test(L) || /\.filter\(/.test(L)
      || /\bawait\b/.test(L) || !!assignedLive;
    if (!live) continue;
    /* ★★**「1」은 약한 채널로 보낸다 — 지우지 않고 센다.**
     *   `assert.equal(x.filter(…).length, 1)` 은 대개 **정의상 하나**라 맞다. 그런데 `S9` 가
     *   정확히 그 모양으로 틀렸다(이력이 **늘면** 빨개졌다). 즉 **정적으로는 못 가른다.**
     *   ⇒ 빼지도 말고 같이 얹지도 않는다 — **개수를 따로 찍는다**(우리 조항: 제외는 목록으로 적고 센다).
     *   ⚠️강한 채널만 보고 「후보 N」이라고 인용하면 이 약한 채널이 **안 본 것**이 된다. */
    out.push({
      kind: '절대수', file, line: i + 1, n: Number(m[1]),
      weak: Number(m[1]) === 1,
      text: L.trim().slice(0, 110),
    });
  }
  return out;
}

/** ★**형태 3 — 닫힌 이름에 결박된 표본.** 그 항목이 닫히면 단언이 죽거나 자동으로 참이 된다. */
export function findClosedSample(src, file) {
  const lines = src.split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    const L = lines[i];
    if (!hasRealAssert(L)) continue;                                                       // ★인용은 단언이 아니다
    /* ★한정 키를 **글자 그대로** 찾는다(`tension:13j`). 따옴표 안이든 밖이든 그 이름은 하나뿐이다.
     *   ⚠️맨이름(`'13j'`)은 **안 문다** — 살아 있는 아트보드 id 와 구별할 근거가 없다(위 `CLOSED_ITEMS` 주석). */
    const hit = CLOSED_NAMES.find((n) => L.includes(n));
    if (!hit) continue;
    /* ★★**닫힘을 드는 단언은 후보가 아니다**(2026-08-28 · 지시 `0110` 조건 2 실측).
     *   `assert.equal(rows.find(r => r.id === 'tension:13j'), undefined)` 는
     *   **「닫힌 것이 닫힌 채로 있다」**를 든다 — 닫히면 오히려 그게 지켜야 할 것이고,
     *   다시 열리면 **운다**(뮤테이션에서 실제로 울었다). ★「없었다」와 「닫혔다」를 가르는 그 단언이다.
     *   ⇒ **닫힌 id 를 찾아서 없음을 확인하는 형태**는 뺀다.
     *   ⚠️위험한 것은 그 반대다 — 닫힌 것을 **살아 있는 표본으로** 쓰는 것. */
    const assertsClosure = new RegExp(
      `(find|filter|get|\\[)[^\\n]*${hit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`
    ).test(L) && /undefined|null|,\s*0\s*[,)]|=== *undefined/.test(L);
    if (assertsClosure) continue;
    out.push({ kind: '닫힌표본', file, line: i + 1, name: hit, text: L.trim().slice(0, 110) });
  }
  return out;
}

/**
 * ★**자기 자신의 표본은 안 센다 — 그리고 그 사실을 찍는다.**
 * `hollow-assert.test.mjs` 는 **일부러** 나쁜 형태를 문자열로 들고 있다(뮤테이션 표본).
 * 그걸 후보로 세면 「자를 만든 자가 자기 자에 걸리는」 무한 잔소리가 된다.
 * ⚠️★예외는 **세고 적는다** — 아래 개수가 출력에 나온다(눈감기가 되지 않게).
 */
export const SELF_FIXTURE = 'tools/hollow-assert.test.mjs';

export function scan() {
  const all = SCAN_DIRS.flatMap((d) => testFiles(d));
  const files = all.filter((f) => f !== SELF_FIXTURE);
  const findings = [];
  for (const f of files) {
    let src = '';
    try { src = readFileSync(join(ROOT, f), 'utf8'); } catch { continue; }
    findings.push(...findAlwaysTrue(src, f), ...findFrozenCount(src, f),
      ...findClosedSample(src, f), ...findLifecycleBound(src, f));
  }
  const strong = findings.filter((x) => !x.weak);
  const weak = findings.filter((x) => x.weak);
  const byKind = { 늘참: 0, 절대수: 0, 닫힌표본: 0, 생애주기: 0 };
  for (const x of strong) byKind[x.kind] += 1;
  return { files: files.length, skipped: all.length - files.length,
    findings: strong, weak, byKind, all: findings.length };
}

if (process.argv[1] && normalize(process.argv[1]).endsWith(normalize('tools/hollow-assert.mjs'))) {
  const r = scan();
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(r, null, 2));
  } else {
    console.log('=== 닫으면 공허해지는 단언 — 후보 ===');
    console.log(`  훑은 테스트 파일 **${r.files}** · 강한 후보 **${r.findings.length}**`
      + `  (늘참 ${r.byKind.늘참} · 절대수 ${r.byKind.절대수} · 닫힌표본 ${r.byKind.닫힌표본}`
      + ` · 생애주기 ${r.byKind.생애주기})`);
    console.log(`  생애주기 등재 ${LIFECYCLE_NAMES.length}개 — **손으로 적는다**(소스에서 자동으로 못 읽는다).`
      + ' ★등재가 비면 이 형태는 아무것도 안 본다');
    console.log(`  ⚠️ 약한 채널 **${r.weak.length}** — 「=== 1」 절대수(정의상 하나가 대부분이지만 \`S9\` 가 그 모양으로 틀렸다).`
      + ' **정적으로는 못 가른다** → 지우지 않고 **센다**. 강한 후보만 인용하면 이만큼이 「안 본 것」이 된다');
    console.log(`  면제 ${EXEMPT.length}종 — 「정의상 고정된 수」만 · 사유는 소스에 적혀 있다`
      + ` · 안 센 파일 ${r.skipped}(자기 표본 \`${SELF_FIXTURE}\` — 일부러 나쁜 형태를 들고 있다)`);
    for (const x of r.findings) {
      console.log(`   [${x.kind}] ${x.file}:${x.line}`);
      console.log(`      ${x.text}`);
    }
    console.log('\n  ⚠️ 이 자가 못 보는 것 — **정적 텍스트만** 본다.'
      + ' ★**「늘참」은 「빌 수 있다」이지 「비어 있다」가 아니다**(확정이 아니라 후보다).'
      + ' 절대수가 다 나쁜 것도 아니다(정의상 고정된 수는 면제 목록에).'
      + ' 단언 밖의 공허(테스트가 아예 안 도는 것)는 다른 축이다.');
  }
}
