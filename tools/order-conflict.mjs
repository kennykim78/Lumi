/**
 * ★★**발주 자기충돌 검출** — 조건 절이 지목한 대상이 **같은 발주의 금지 절**에 걸리나
 * (2026-08-25 · 지시 `0088` 조건 3).
 *
 * ★**왜** — **두 번 났다.**
 *   · `0072` — 조건 4 의 규칙(ⓐ)과 예시(ⓑ)가 어긋났다.
 *   · `0086` — 조건 1ⓐ 가 `14e` 를 지목했는데 **§5 가 R6 착수를 금하고 `14e` 는 R6** 였다.
 *   ★**두 번이면 버릇이고, 버릇은 기계로 잡는다.**
 *
 * > ★**금지와 조건이 같은 종이에 있으면, 서로를 읽어야 한다.**
 *
 * ⚠️★**잠그지 않고 경고한다**(조건 3ⓒ · `0086` 규율). **발주는 사람이 쓴다** — 소음이 되는 게이트는
 *   「발주를 짧게 써라」를 가르친다. ⇒ **세어서 찍되 종료 코드를 바꾸지 않는다.**
 *
 * ⚠️ **이 도구가 보는 것 / 안 보는 것**:
 *   - **본다**: 조건 표의 **조건 칸**에 나온 **아트보드 id·웨이브 이름·경로**가 **금지 절**에 있나.
 *   - **안 본다**: 뜻으로만 어긋나는 것(`0072` 의 규칙↔예시는 **문장 해석**이라 못 잡는다) ·
 *     금지에 **예외 단서**가 붙은 경우(「★단 …는 범위」)는 **어림으로** 뺀다.
 *   ★**「목록에 없다」는 「충돌이 없다」가 아니다** — `0072` 형태는 원리적으로 못 본다.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const DIR = join(ROOT, '.Lumi_doc', 'supervisor');

/** 조건 표의 한 행 — `| **N** | 담지체 | 조건… |`. 금지 행(마지막)도 같은 꼴이라 따로 가른다. */
const ROW_RE = /^\|\s*\*\*(\d+)\*\*\s*\|([^|]*)\|([\s\S]*?)\|\s*[^|]*\|\s*[☐☑◐]\s*\|\s*$/;

/** 금지 절 — 「금지 유지」·「⛔」 로 시작하는 칸. */
export const isProhibition = (cell) => /금지\s*유지|^⛔|금지 절/.test(cell);

/**
 * 금지 절에서 **지목 대상**을 뽑는다.
 * ★웨이브(`R3`·`R6`)·아트보드(`13j`)·경로(`api/`)를 각각 다른 축으로 센다 — 뜻이 다르다.
 */
export function prohibitedTargets(cell) {
  const text = String(cell);
  const waves = [...text.matchAll(/\bR(\d)\b(?=[^가-힣]*(?:·R\d\b[^가-힣]*)*착수)/g)].map((m) => `R${m[1]}`);
  // `R3·R4·R6 착수` 처럼 묶여 있으면 위 정규식이 첫 것만 문다 — 묶음을 통째로 푼다.
  for (const m of text.matchAll(/((?:R\d[·,\s]*)+)착수/g)) {
    for (const w of m[1].match(/R\d/g) || []) waves.push(w);
  }
  const arts = [...text.matchAll(/`(\d+[a-z]\d*(?:-\d+)?)`/g)].map((m) => m[1]);
  const paths = [...text.matchAll(/`([a-z_]+\/[a-zA-Z0-9_./-]*)`/g)].map((m) => m[1]);
  return { waves: [...new Set(waves)], arts: [...new Set(arts)], paths: [...new Set(paths)] };
}

/**
 * ★★**「일하라」는 동사** — 지목만으로는 충돌이 아니다.
 *
 * ⚠️★**첫 판은 이걸 안 갈라 46건 중 24건이 걸렸다**(52%). 우리 규율 그대로 —
 *   **「전건에 뜨는 검사는 신호가 아니라 노이즈다」**. 대부분은 「`13f` 를 **등재만** 해라」처럼
 *   **금지를 확인하는 문장**이었다. ★**언급과 지시는 다르다.**
 *   `0086` 이 실물이었던 이유는 조건이 「`14e` 에 **잇고**」라고 **시켰기** 때문이다.
 */
export const DIRECTIVE_RE = /(잇고|이어라|배선하라|배선해|만들어라|만들고|구현하라|구현해|착수|올려라|승격|채워라|그려라|붙여라|얹어라)/;

/** 대상 주변(같은 절)에 지시 동사가 있나 — 앞뒤 창으로 어림한다. */
export function isDirected(text, target, window = 60) {
  const src = String(text);
  const needle = `\`${target}\``;
  let at = src.indexOf(needle);
  while (at >= 0) {
    const clause = src.slice(Math.max(0, at - window), at + needle.length + window);
    if (DIRECTIVE_RE.test(clause)) return true;
    at = src.indexOf(needle, at + 1);
  }
  return false;
}

/**
 * 조건 칸에서 **지시한 대상**을 뽑는다(같은 문법 — 그래야 대조가 성립한다).
 * ★**지시 동사가 붙은 것만** 낸다 — 언급은 충돌이 아니다.
 */
export function conditionTargets(cell) {
  const text = String(cell);
  const arts = [...new Set([...text.matchAll(/`(\d+[a-z]\d*(?:-\d+)?)`/g)].map((m) => m[1]))];
  const paths = [...new Set([...text.matchAll(/`([a-z_]+\/[a-zA-Z0-9_./-]*)`/g)].map((m) => m[1]))];
  return {
    arts: arts.filter((a) => isDirected(text, a)),
    paths: paths.filter((p) => isDirected(text, p)),
    mentioned: { arts, paths },   // ★언급도 세어 둔다 — 「안 봤다」와 「보고 뺐다」를 가른다
  };
}

/** 발주 하나를 읽어 조건 행·금지 행으로 가른다. */
export function parseOrder(text) {
  const rows = [];
  for (const line of String(text).split('\n')) {
    const m = ROW_RE.exec(line);
    if (!m) continue;
    rows.push({ n: Number(m[1]), bearer: m[2].trim(), cell: m[3].trim() });
  }
  const prohibition = rows.filter((r) => isProhibition(r.cell));
  const conditions = rows.filter((r) => !isProhibition(r.cell));
  return { conditions, prohibition };
}

/**
 * ★**충돌 판정** — 조건이 지목한 아트보드가 **금지된 웨이브**에 들거나,
 *   조건이 지목한 경로가 **금지된 경로**에 들면 경고.
 *
 * ⚠️ **경로는 「편집 금지」일 때만** 본다 — 「읽기는 범위」라는 단서가 붙는 경우가 많고
 *   그 구별은 문장 해석이라 **어림**이다. 그래서 **경고**이고 **잠금이 아니다.**
 *
 * @param {string} text 발주 본문
 * @param {Record<string,string[]>} waveArts 웨이브 → 아트보드 목록(정본에서 주입)
 */
export function conflicts(text, waveArts) {
  const { conditions, prohibition } = parseOrder(text);
  if (!prohibition.length) return { rows: [], conditions: conditions.length, noProhibition: true };
  const banned = prohibition.map((p) => prohibitedTargets(p.cell))
    .reduce((a, b) => ({
      waves: [...new Set([...a.waves, ...b.waves])],
      arts: [...new Set([...a.arts, ...b.arts])],
      paths: [...new Set([...a.paths, ...b.paths])],
    }), { waves: [], arts: [], paths: [] });
  const bannedArts = new Set(banned.arts);
  for (const w of banned.waves) for (const a of waveArts[w] || []) bannedArts.add(a);

  const rows = [];
  for (const c of conditions) {
    const t = conditionTargets(c.cell);
    for (const a of t.arts) {
      if (!bannedArts.has(a)) continue;
      const viaWave = banned.waves.find((w) => (waveArts[w] || []).includes(a));
      rows.push({ n: c.n, kind: 'artboard', target: a,
        why: viaWave ? `조건 ${c.n} 이 \`${a}\` 를 지목하는데 금지 절이 **${viaWave} 착수**를 막는다`
          : `조건 ${c.n} 이 \`${a}\` 를 지목하는데 금지 절이 그 장을 막는다` });
    }
    for (const p of t.paths) {
      if (!banned.paths.includes(p)) continue;
      rows.push({ n: c.n, kind: 'path', target: p,
        why: `조건 ${c.n} 이 \`${p}\` 를 지목하는데 금지 절이 그 경로를 막는다(★「읽기는 범위」 단서면 오탐)` });
    }
  }
  return { rows, conditions: conditions.length, noProhibition: false };
}

/** 회차 전건 소급(조건 3ⓑ). */
export function sweep(waveArts, dir = DIR) {
  const out = [];
  for (const f of readdirSync(dir).filter((x) => /^\d{4}-order-.*\.md$/.test(x)).sort()) {
    const seq = Number(f.slice(0, 4));
    const r = conflicts(readFileSync(join(dir, f), 'utf8'), waveArts);
    out.push({ seq, file: f, ...r });
  }
  return out;
}

/**
 * ★**판정 어휘는 한 자리에만 둔다** — `O8` 이 이 목록을 **손으로 베껴** 갖고 있다가
 *   `실물(미실행)` 을 새로 쓰자 **테스트가 깨졌다**(2026-08-25 실측).
 *   ★★그건 결함 발견이 아니라 **사본이 썩은 것**이다 — 그래서 여기서 내보내고 저기서 쓴다.
 */
export const VERDICTS = Object.freeze(['실물', '실물(넘었다)', '실물(미실행)', '오탐', '미확인']);

/**
 * ★**읽어서 확인한 것** — 자동 판정의 오탐/실물을 가른다. ★**면제는 세고 적는다.**
 */
export const CONFIRMED = Object.freeze([
  { seq: 86, target: '14e', verdict: '실물',
    why: '★`0087` 이 실제로 막힌 자리 — 조건 1ⓐ 가 `14e` 를 지목했고 §5 가 R6 착수를 금했다' },
  /* ★★**소급에서 나온 실물 — 그리고 내가 넘었다**(2026-08-25 발견).
   *   `0082` 조건 2ⓒ 가 「미통과 시 `14c-2` 로 대체 — **규칙과 화면을 코드에서 잇고**」라고 지시했고
   *   같은 발주 §5 는 **R4 착수**를 금했다. `14c-2` 는 **R4** 다.
   *   ⇒ `0083` 에서 빈 자리 카드를 배선했고 `14c-2` 가 **미구현 → 구현됨**으로 옮겨졌다.
   *   ★**웨이브 구성원의 상태가 움직였으니 착수의 정의에 걸린다** — 그때는 **아무도 못 봤다.**
   *   ⚠️ 되돌리지 않는다(감독이 `0084` 에서 그 결과를 보고 닫았다) — **사실을 등재한다.** */
  /* ★★**사후 승인**(2026-08-25 · 지시 `0090 §1`) — **되돌리지 않는다.**
   *   감독 판정 셋: ① **감독이 조건으로 지시했다**(우리가 넘은 게 아니라 **부딪친 발주가 왔다**)
   *   ② 감독이 `0084`·`0086` 에서 **그 결과를 보고 닫았다** ③ 되돌리면 `14c-2` 가 죽는데
   *   그건 **여집합 규칙의 화면 절반**이다.
   *
   * > ★**금지를 넘은 것을 나중에 승인할 수는 있다. 그러나 그것은 승인이지 무효화가 아니다 — 기록은 남는다.**
   *
   * ⇒ `approvedAfter` 로 적는다. ★**지운 것과 승인한 것은 다르다** — 지우면 이력이 사라지고,
   *   승인은 **넘었다는 사실을 남긴 채** 결과를 유지한다. */
  { seq: 82, target: '14c-2', verdict: '실물(넘었다)', approvedAfter: '0090 §1', executed: true,
    why: '★조건 2ⓒ 가 배선을 지시했고 §5 가 R4 착수를 금했다. `0083` 이 실제로 배선해 '
      + '`14c-2` 가 **미구현 → 구현됨**으로 이동 — **웨이브 상태가 움직였다.** '
      + '⇒ **사후 승인**(감독이 결과를 보고 닫았다 · 되돌리면 여집합 규칙의 화면 절반이 죽는다). '
      + '★**승인이지 무효화가 아니다 — 이 줄이 그 기록이다**' },
  { seq: 82, target: '14c', verdict: '오탐',
    why: '조건 2 가 「`14c`·`14g` 를 집계 카드로 배선하라」였지만 **그 두 장은 안 만들었다** — '
      + '만든 것은 **집계 카드 기전**(engine + boardView)이고 두 장은 **여전히 `미구현`**(실측). '
      + '★**「그 장을 만들라」와 「그 장이 그린 규칙을 만들라」는 다르다**' },
  { seq: 82, target: '14g', verdict: '오탐', why: '`14c` 와 같다 — 여전히 `미구현`' },
  { seq: 78, target: '14c-2', verdict: '오탐',
    why: '조건 4ⓐ 는 **「도착만 등재」**였다 — 상태를 옮기라고 하지 않았다. '
      + '★지시 동사(`등재`)가 배선을 뜻하지 않는데 창(60자)에 다른 동사가 들어와 걸렸다' },
  /* ★**나머지 둘은 실행되지 않았다**(2026-08-25 · 지시 0090 조건 2ⓑ 실측).
   *   ⇒ **경고만**이고 사후 승인이 필요 없다. ★**지시가 있었다고 실행된 것은 아니다** —
   *   그 둘을 가르지 않으면 「우리가 세 번 넘었다」로 읽힌다. */
  { seq: 38, target: '13f', verdict: '실물(미실행)', executed: false,
    why: '조건이 `13f` 를 지목했고 §5 가 R3 착수를 금했다. ⚠️**그런데 `13f` 는 `0009` 에 이미 착지했다**'
      + '(`status: 미이식` · `impl: web/screens/room-ritual-wait.js` · note 가 「지시 0009 조건 1 착지」). '
      + '★**그 발주가 옮긴 게 아니다** — 경고만이고 승인 대상이 아니다' },
  { seq: 40, target: '13g', verdict: '실물(미실행)', executed: false,
    why: '조건이 `13g` 를 지목했고 §5 가 R3 착수를 금했다. **`13g` 는 지금도 `미구현`**(실측) — '
      + '★지시는 있었지만 **실행되지 않았다.** 경고만' },
  { seq: 46, target: '14a', verdict: '미확인',
    why: '⚠️**읽어서 확인 안 했다** — 오래된 회차라 맥락 복원 비용이 크다. '
      + '★**「오탐이다」로 적지 않는다**(안 본 것을 봤다고 하면 그게 더 나쁘다)' },
]);

/** ★자동으로 **못 보는** 형태 — 적어 두지 않으면 「0 이면 없다」로 읽힌다. */
export const BLIND = Object.freeze([
  '`0072` 형태(규칙 ⓐ ↔ 예시 ⓑ) — **문장 해석**이라 문법으로 못 본다',
  '금지에 **예외 단서**가 붙은 경우(「★단 …는 범위」) — 어림으로 빼므로 **놓칠 수도 남길 수도** 있다',
  '조건이 **이름 없이** 가리키는 대상(「그 화면」·「거기」) — 지목어가 없으면 못 문다',
]);

if (process.argv[1] && process.argv[1].endsWith('order-conflict.mjs')) {
  const { WAVE_ARTBOARDS } = await import('./comp-coverage-matrix.mjs');
  const rows = sweep(WAVE_ARTBOARDS);
  const hits = rows.filter((r) => r.rows.length);
  console.log('\n=== 발주 자기충돌 — 조건이 내 금지에 걸리나(지시 0088 조건 3) ===\n');
  console.log(`  훑은 발주 ${rows.length} · ★**충돌 있는 회차 ${hits.length}**`
    + ` · 금지 절 없는 발주 ${rows.filter((r) => r.noProhibition).length}\n`);
  for (const r of hits) {
    console.log(`  ── ${r.file}`);
    for (const c of r.rows) {
      const known = CONFIRMED.find((k) => k.seq === r.seq && k.target === c.target);
      console.log(`     [${c.kind}] ${c.why}${known ? `  ← ★${known.verdict}` : ''}`);
    }
  }
  if (!hits.length) console.log('  (충돌 없음)');
  /* ★★**「지운 것 ↔ 승인한 것」을 갈라 센다**(조건 2ⓒ) — 섞으면 「우리가 몇 번 넘었나」를 못 읽는다. */
  const approved = CONFIRMED.filter((c) => c.approvedAfter);
  const executed = CONFIRMED.filter((c) => c.executed === true);
  const notRun = CONFIRMED.filter((c) => c.executed === false);
  console.log(`\n  ── 읽어서 확인 ${CONFIRMED.length}건 — ★**실행됨 ${executed.length}**`
    + `(그중 사후 승인 ${approved.length}) · 지시만 있고 **미실행 ${notRun.length}** ·`
    + ` 오탐 ${CONFIRMED.filter((c) => c.verdict === '오탐').length} ·`
    + ` 미확인 ${CONFIRMED.filter((c) => c.verdict === '미확인').length} ──`);
  for (const c of CONFIRMED) {
    console.log(`   ${c.seq} / ${c.target} — ${c.verdict}${c.approvedAfter ? ` [사후 승인 ${c.approvedAfter}]` : ''}`);
    console.log(`      ${c.why}`);
  }
  console.log('  ★**금지를 넘은 것을 나중에 승인할 수는 있다 — 그러나 승인이지 무효화가 아니다.**');
  console.log('  ★**지시가 있었다고 실행된 것은 아니다** — 안 가르면 「우리가 세 번 넘었다」로 읽힌다.');
  console.log(`\n  ── ★자동으로 못 보는 형태 ${BLIND.length} ──`);
  for (const b of BLIND) console.log(`   · ${b}`);
  console.log('\n★**금지와 조건이 같은 종이에 있으면, 서로를 읽어야 한다.**');
  console.log('⚠️ **경고다 — 막지 않는다**(발주는 사람이 쓴다 · 소음이 되는 게이트는 나쁜 습관을 가르친다).\n');
}
