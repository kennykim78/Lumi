/**
 * 0234 조건 3 — ★★**`qa` 33 이 정말 「분모를 안 찍는가」**, 그리고 **찍어야 할 것만** 찍게 한다.
 *
 * ★**먼저 수를 의심한다**(이 회차 주제 그대로) — `0233` 이 낸 **33**(분모 미기재)은
 *   `0232-gate-audit.denominatorOf` 가 센 것이고, 그 자는 **`수 + 단위` 한 가지 어순만** 본다.
 *   ⚠️★**한국어는 「라우트 13」처럼 단위를 앞에 쓴다.** ⇒ **찍는데 자가 못 읽은 항목**이 33 안에 섞인다.
 *   ⇒ 이 자는 **어순 둘 다** 읽고 33 을 먼저 **둘로 가른다**:
 *     **①' 찍는데 옛 자가 못 읽음** · **② 진짜 미기재**.
 *   ⛔**옛 자를 고치지 않는다**(`0232-gate-audit` 는 그대로 둔다) — 옛 측정기를 남겨야
 *   「대상이 변했나 · 측정기가 변했나」를 가른다(`0199 §6` 규율 · `0214` 가 `0212` 를 남긴 그 자리).
 *
 * ── 그 다음 발주 3-a 의 통 셋 ─────────────────────────────────────────
 *   **ⓐ 모집단이 0 이면 공허하게 초록**이 되는 항목 — **훑어서** 판정하는데 **몇을 훑었는지 안 찍는다**.
 *   **ⓑ 0 이 답인 항목** — 그 0 은 **분모가 아니라 결과**다(찍을 것이 없다).
 *   **ⓒ 못 가름** — 둘 중 어디에도 못 넣겠는 것. ⛔억지로 둘에 안 넣는다.
 *   ★**형태로 후보를 내고 읽어서 확정한다**(`0232 READ_OUT` 선례) — 확정은 `VERDICT` 등재에 사유와 함께.
 *
 * ⚠️★**이 자가 못 보는 것**:
 *   · **검사가 옳은가** — 무엇을 재는지는 안 본다.
 *   · 「모집단」이 **출력의 수**로만 판정된다 — 출력에 안 찍히는 내부 모집단은 **원리적으로 못 본다**.
 *   · `qa` 를 **한 번** 돌린 출력을 읽는다(흔들리는 항목은 안 보인다).
 *
 * 실행: node tools/measure/0234-gate-denominator.mjs --qa=<qa 출력 파일> [--out=_workspace/0234]
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { parseGate, denominatorOf, COUNT_UNITS } from './0232-gate-audit.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

/**
 * ★**넓힌 단위** — 옛 목록(`COUNT_UNITS`)에 이 게이트가 실제로 쓰는 영어 단위를 더한다.
 * ⛔넓히는 이유는 「더 많이 잡으려고」가 아니라 **어순과 언어를 가리지 않으려고**다.
 */
export const WIDE_UNITS = `${COUNT_UNITS}|마커|셀|장|벌|판|명|회|번|건수|모듈|자리|블록`
  + '|file\\(s\\)|key\\(s\\)|marker\\(s\\)|keys|files|markers|cells|pass';

/**
 * ★**어순 둘 다** 읽는다 — `13 라우트` 와 `라우트 13`.
 * @returns {{n:number, how:'수+단위'|'단위+수'}|null}
 */
/**
 * ★★**자세히만 보면 안 된다** — `parseGate` 는 이름과 자세히를 **공백 둘**로 가르는데,
 *   이름이 길면 자리표가 한 칸이 되고 **자세히가 이름에 통째로 붙는다**(실측: `render coverage` ·
 *   `contract review` · `check inventory` 등 여섯 항목의 `detail` 이 **빈 문자열**이다).
 *   ⇒ 옛 자의 「분모 미기재 33」에는 **어순** 말고 이 **두 번째 결함**도 섞여 있다.
 *   ⛔옛 자는 안 고친다 — 여기서 **이름 + 자세히**를 같이 읽고 **차이를 값으로** 낸다.
 */
export const fullText = (row) => `${row.name} ${row.detail}`;

export function denominatorWide(detail) {
  const s = String(detail).replace(/\*\*/g, '');
  const hits = [];
  for (const m of s.matchAll(new RegExp(`(\\d[\\d,]*)\\s*(?:${WIDE_UNITS})`, 'g'))) {
    hits.push({ n: Number(m[1].replace(/,/g, '')), how: '수+단위' });
  }
  /* ⚠️★**한국어는 단위가 앞에 온다** — 「라우트 13」·「미검토 62」·「아트보드 74」.
   *   ⛔`0 으로 안 적는다` 규율은 그대로다: 못 읽으면 `null`(= 모른다). */
  for (const m of s.matchAll(new RegExp(`(?:${WIDE_UNITS})\\s*(\\d[\\d,]*)`, 'g'))) {
    hits.push({ n: Number(m[1].replace(/,/g, '')), how: '단위+수' });
  }
  if (!hits.length) return null;
  return hits.reduce((a, b) => (b.n > a.n ? b : a));
}

/**
 * ★★**단위 목록으로는 끝이 안 난다** — `토큰 216`·`축 78`·`격리물 2` 처럼 사람이 쓰는 단위는
 *   **열거할 수 없다**. ⇒ ⓐ 판정은 단위에 기대지 않고 **더 약한 물음**으로 한다:
 *   **「출력에 센 수가 하나라도 있나」**. 없으면 ★**모집단이 0 인지 원리적으로 못 묻는다**
 *   — 그것이 발주가 말한 「공허하게 초록이 되는 항목」이다.
 *   ⚠️수가 있다고 그것이 **모집단**이라는 뜻은 아니다(문턱 `0.2` 처럼) ⇒ 나머지는 **읽어서** 가른다.
 */
export const hasAnyCount = (text) => /\d/.test(String(text));

/* ══ 통 셋 — ★형태로 후보를 내고, **읽어서** 확정한다 ═══════════════════════ */

export const BUCKETS = Object.freeze(['ⓐ 공허해질 수 있다', 'ⓑ 0 이 답', 'ⓒ 못 가름']);

/**
 * ★**읽어서 확정한 판정**. ⛔여기 없는 항목은 **후보 상태**로 남고 그 수가 출력에 찍힌다.
 * ⚠️등재는 **근거를 확인한다** — 그 이름이 실제 `qa` 출력에 있어야 한다(없으면 던진다).
 */
export const VERDICT = Object.freeze([
  /* ── ⓐ ★**출력에 센 수가 하나도 없다** ⇒ 모집단 0 인지 **원리적으로 못 묻는다** ──
   *   (아래 여덟은 `hasAnyCount` 가 자동으로 후보를 냈고, `comp map` 만 **읽어서** 넣었다.) */
  { name: 'inline hex', bucket: 'ⓐ 공허해질 수 있다', why: '토큰 파일 밖 CSS 를 훑어 hex 를 찾는다 — **훑은 파일이 0 이어도** 「none outside token files」다' },
  { name: 'console.log', bucket: 'ⓐ 공허해질 수 있다', why: 'JS 를 훑는다 — 훑은 파일이 0 이면 「none」이 공허하다' },
  { name: 'engine hangul', bucket: 'ⓐ 공허해질 수 있다', why: '`engine/` 파일을 훑는다 — 한 파일도 안 걸리면 「locale-pure」가 공허하다' },
  { name: 'engine purity', bucket: 'ⓐ 공허해질 수 있다', why: '같은 대상 · 같은 이유 — 훑은 수를 안 찍는다' },
  { name: 'native dialog', bucket: 'ⓐ 공허해질 수 있다', why: '`engine/` 밖 JS 를 훑는다 — 대상 0 이면 「no alert/confirm/prompt」가 공허하다' },
  { name: 'screen literal', bucket: 'ⓐ 공허해질 수 있다', why: '`web/screens/*.js`(미러 제외)를 훑는다 — 대상 0 이면 공허하다' },
  { name: 'markup wellformed', bucket: 'ⓐ 공허해질 수 있다', why: '같은 화면 모듈의 마크업 블록을 훑는다 — 블록 0 이면 공허하다' },
  { name: 'comp map', bucket: 'ⓐ 공허해질 수 있다', why: '★**읽어서 넣었다** — 문면의 `0.2` 는 **문턱**이지 센 수가 아니다. '
    + '미러 행과 매핑표를 대는데 **행이 0 이어도** 「매핑표 최신」이 된다' },

  /* ── ⓒ ★**두 통에 다 걸린다** — 찍는 수가 **결과**뿐이고 **훑은 모집단**은 없다 ──
   *   ⇒ 「0 이 답」이기도 하고 「모집단 0 이면 공허」이기도 하다. ⛔억지로 한쪽에 안 넣는다. */
  { name: 'TODO/FIXME', bucket: 'ⓒ 못 가름', why: '`1 marker(s)` — **찾은 수**다. 훑은 파일이 0 이면 `0 marker(s)` 인데 **깨끗한 것과 구별이 안 된다**' },
  { name: 'comp-pending', bucket: 'ⓒ 못 가름', why: '`2 marker(s) all registered` — 같은 모양. 마커 0 과 대상 0 이 같은 글자를 낸다' },
  { name: 'display stub', bucket: 'ⓒ 못 가름', why: '`15 마커 단독 셀` — 결과 수만 있다(훑은 셀 수 없음)' },
  { name: 'data-act keyboard', bucket: 'ⓒ 못 가름', why: '`17 베이스라인 잔존` — 번다운 결과 수만 있다(훑은 마크업 수 없음)' },

  /* ── ⓑ 그 0 은 **결과**다 — 대개 **모집단을 이미 찍는다**(찍을 것이 없다) ── */
  { name: 'tests', bucket: 'ⓑ 0 이 답', why: '`1794/1794 pass` — ★**분자와 분모를 같이 찍는다**. 빈 실행은 코드가 `empty` 가지로 **따로 막는다**' },
  { name: 'crlf', bucket: 'ⓑ 0 이 답', why: '★**대상 수를 이미 찍는다**(`대상 1079파일`) — `CRLF 0` 은 결과다' },
  { name: 'mirror hex', bucket: 'ⓑ 0 이 답', why: '`35 in 6 미러` — **남은 것의 수**이고 0 이 목표가 아니다(컴프 원문 유지)' },
  { name: 'golden lint', bucket: 'ⓑ 0 이 답', why: '`108 FAIL-class · 54 WARN-class (L1 27 …)` — 갈래마다 결과 수를 찍는다' },
  { name: 'open1 flags', bucket: 'ⓑ 0 이 답', why: '`kr(…) · vn(…) · 켜진 채 나가는 것 0` — **모집단을 이름으로** 찍는다(둘)' },
  { name: 'screen route', bucket: 'ⓑ 0 이 답', why: '`착지 화면 10 · 라우터 미연결 0` — 모집단 10 을 찍는다' },
  { name: 'render coverage', bucket: 'ⓑ 0 이 답', why: '`라우트 13 · 하네스 6 · 안 도는 것 0` — 모집단을 셋이나 찍는다' },
  { name: 'ds bundle', bucket: 'ⓑ 0 이 답', why: '`카드 16 · 디스크 16 · 어긋남 0` — 모집단 둘과 결과를 찍는다' },
  { name: 'comp fidelity', bucket: 'ⓑ 0 이 답', why: '`등록 3 · 예외 1 · 미등록 28/32` — 모집단과 **이 축 밖**까지 찍는다' },
  { name: 'comp block', bucket: 'ⓑ 0 이 답', why: '`앵커 302 · 미분류 0/32장만 봄` — 모집단과 **안 본 범위**를 찍는다' },
  { name: 'comp coverage', bucket: 'ⓑ 0 이 답', why: '`아트보드 74 · 합 74/74` — 모집단과 항등을 찍는다' },
  { name: 'contract review', bucket: 'ⓑ 0 이 답', why: '`합 74/74` — 모집단과 항등을 찍는다' },
  { name: 'reason 선언', bucket: 'ⓑ 0 이 답', why: '`선언 합집합 10/10 · 미선언 0` — 모집단을 찍는다' },
  { name: 'check inventory', bucket: 'ⓑ 0 이 답', why: '★스스로 `분모 29` 라고 적는다' },
  { name: 'token usage', bucket: 'ⓑ 0 이 답', why: '`토큰 216 · 소비 199 · 미소비 17` — 모집단을 찍는다' },
  { name: 'gate axis', bucket: 'ⓑ 0 이 답', why: '`축 78 · 합 78/78` — 모집단과 항등을 찍는다' },
  { name: 'promise↔자', bucket: 'ⓑ 0 이 답', why: '`방침 문장 22 · 등재 약속 24 · 잰다 21` — 모집단을 찍는다' },
  { name: 'quarantine', bucket: 'ⓑ 0 이 답', why: '`격리물 2` 를 **이름까지** 찍는다 — 그 수가 결과다(0 이 정상)' },
  { name: 'round chain', bucket: 'ⓑ 0 이 답', why: '`회차 파일 235 · 지적 83` — 모집단을 찍는다' },
  { name: 'silent read', bucket: 'ⓑ 0 이 답', why: '`키 색인 152 · 교차 87 · 남은 조용함 0` — 모집단을 찍는다' },
  { name: 'ratio needs before', bucket: 'ⓑ 0 이 답', why: '`비율 출력 파일 3 · 전 없는 줄 0` — 모집단을 찍는다' },
  { name: 'i18n parity', bucket: 'ⓑ 0 이 답', why: '`875 keys match` — ★**모집단이 곧 그 수다**(옛 자의 단위 목록에 `keys` 가 없었을 뿐)' },
]);

/* ⚠️★**이름이 자세히를 삼킨다** — `parseGate` 는 이름과 자세히를 **공백 둘**로 가르는데,
 *   이름이 길면(`markup wellformed`) 자리표가 모자라 **한 칸**이 되고 자세히가 이름에 붙는다.
 *   ⇒ **앞자리 일치**로 댄다. ⛔모호하면(둘 이상 걸리면) 던진다 — 조용히 아무거나 고르지 않는다. */
export const matchRows = (rows, name) => rows.filter((r) => r.name === name || r.name.startsWith(`${name} `));
const verdictOf = (name) => (VERDICT.find((v) => name === v.name || name.startsWith(`${v.name} `)) || {}).bucket || null;

/** 등재의 근거가 실재하나. ⛔없으면 던진다(손 등재가 썩는다). */
export function verifyVerdict(rows) {
  const ghosts = VERDICT.filter((v) => matchRows(rows, v.name).length !== 1)
    .map((v) => `${v.name}(${matchRows(rows, v.name).length})`);
  if (ghosts.length) throw new Error(`0234-gate-denominator: 등재한 항목이 \`qa\` 출력에 하나로 안 걸린다 — ${ghosts.join(', ')}`);
  const bad = VERDICT.filter((v) => !BUCKETS.includes(v.bucket)).map((v) => v.name);
  if (bad.length) throw new Error(`0234-gate-denominator: 모르는 통 — ${bad.join(', ')}`);
  return VERDICT.length;
}

export function audit(qaOut) {
  const rows = parseGate(qaOut).map((r) => {
    const text = fullText(r);
    const old = denominatorOf(r.detail);               // 옛 자 — 자세히만 · 한 어순만
    const wide = denominatorWide(text);                // 자2 — 이름+자세히 · 어순 둘
    const anyCount = hasAnyCount(text);                // 자3 — 센 수가 하나라도 있나
    return {
      ...r,
      old,
      wide,
      anyCount,
      lane: r.status === 'SKIP' ? '③-a 환경 없음(SKIP)'
        : old !== null ? '① 옛 자도 읽는다'
          : wide ? "①' 찍는데 옛 자가 못 읽음"
            : anyCount ? "①'' 수는 있는데 단위가 없다"
              : '② 수가 하나도 없다',
      formA: !anyCount,                                // ⓐ 후보(형태)
      bucket: verdictOf(r.name),
    };
  });
  verifyVerdict(rows);
  return rows;
}

export const LANES = Object.freeze(['① 옛 자도 읽는다', "①' 찍는데 옛 자가 못 읽음",
  "①'' 수는 있는데 단위가 없다", '② 수가 하나도 없다', '③-a 환경 없음(SKIP)']);

export function report(qaOut) {
  const rows = audit(qaOut);
  const byLane = Object.fromEntries(LANES.map((l) => [l, rows.filter((r) => r.lane === l)]));
  const old33 = rows.filter((r) => r.status !== 'SKIP' && r.old === null);
  const byBucket = Object.fromEntries(BUCKETS.map((b) => [b, old33.filter((r) => r.bucket === b)]));
  const unjudged = old33.filter((r) => !r.bucket);
  const empty = rows.filter((r) => (r.old === 0) || (r.wide && r.wide.n === 0));

  const L = [];
  L.push('# `qa` 분모 — ★**33 부터 다시 센다** (생성물 · `0234` 조건 3)');
  L.push('');
  L.push('> `node tools/measure/0234-gate-denominator.mjs --qa=<qa 출력>` 이 만든 **생성물**입니다.');
  L.push('> ⛔**옛 자(`0232-gate-audit`)를 안 고쳤습니다** — 옛 측정기를 남겨야 「대상이 변했나 · 측정기가 변했나」를 가릅니다.');
  L.push('');
  L.push('## ★먼저: **33 은 「안 찍는다」가 아니었다**');
  L.push('');
  L.push('| 갈래 | 항목 |');
  L.push('|---|---|');
  for (const l of LANES) L.push(`| ${l} | **${byLane[l].length}** |`);
  L.push(`| **합** | **${rows.length}** |`);
  L.push('');
  const printing = old33.filter((r) => r.anyCount).length;
  L.push(`★옛 자가 「분모 미기재」로 센 **${old33.length}** 중 ★**${printing}** 은 **실제로 수를 찍는다.**`);
  L.push('옛 자가 못 읽은 이유가 **둘**이다 — ⓐ **`수 + 단위` 한 어순만** 봤다(한국어는 「라우트 13」처럼 단위를 앞에 쓴다) ·');
  L.push('ⓑ ★**자세히만 봤다** — 이름이 길면 `parseGate` 가 자세히를 **이름에 붙이고 `detail` 은 빈 문자열**이 된다.');
  L.push('⇒ ★★**이것이 이 회차 주제의 게이트 판본이다** — 「인용한 수가 무엇을 세는지」를 안 물으면 **분모가 통째로 틀린다**.');
  L.push(`⇒ ★**진짜로 수가 하나도 없는 항목은 ${byLane['② 수가 하나도 없다'].length}** 이고, 그것이 발주가 말한 **ⓐ 의 뼈대**다.`);
  L.push('');
  L.push("## ①' 찍는데 옛 자가 못 읽은 항목");
  L.push('');
  L.push('⚠️★**여기 적힌 수는 「무언가를 찍는다」의 증거이지 그 항목의 분모가 아니다** — 자2 는');
  L.push('단위가 붙은 수 중 **가장 큰 것**을 집을 뿐이고, 어느 수가 분모인지는 **항목마다 다르다**.');
  L.push('⛔이 수를 그 항목의 모집단으로 인용하면 **이 회차가 고치려던 그 잘못**을 그대로 반복하는 것이다.');
  L.push('');
  L.push('| 항목 | 자2 가 집은 수 | 어순 | 이름+자세히(앞) |');
  L.push('|---|---|---|---|');
  for (const r of byLane["①' 찍는데 옛 자가 못 읽음"]) {
    L.push(`| ${r.name.slice(0, 24)} | ${r.wide.n} | ${r.wide.how} | ${fullText(r).replace(/\|/g, '\\|').slice(0, 60)} |`);
  }
  L.push('');
  if (byLane["①'' 수는 있는데 단위가 없다"].length) {
    L.push("### ①'' 수는 있는데 **단위 목록에 없는 말**을 쓴다");
    L.push('');
    L.push('★`토큰 216` · `축 78` · `격리물 2` — ⇒ ★**단위 목록으로는 끝이 안 난다**(사람이 쓰는 단위는 열거할 수 없다).');
    L.push('그래서 ⓐ 판정은 단위에 안 기댄다.');
    L.push('');
    L.push('| 항목 | 이름+자세히(앞) |');
    L.push('|---|---|');
    for (const r of byLane["①'' 수는 있는데 단위가 없다"]) {
      L.push(`| ${r.name.slice(0, 24)} | ${fullText(r).replace(/\|/g, '\\|').slice(0, 70)} |`);
    }
    L.push('');
  }
  L.push('## 3-a — 옛 **33** 을 통 셋으로 (⛔억지로 둘에 안 넣는다)');
  L.push('');
  L.push('| 통 | 항목 | 뜻 |');
  L.push('|---|---|---|');
  L.push(`| ${BUCKETS[0]} | **${byBucket[BUCKETS[0]].length}** | 출력에 **센 수가 하나도 없다** ⇒ 모집단 0 인지 **원리적으로 못 묻는다** |`);
  L.push(`| ${BUCKETS[1]} | **${byBucket[BUCKETS[1]].length}** | 그 0 은 **결과**다(분모가 아니다) — 대개 **모집단을 이미 찍는다** |`);
  L.push(`| ${BUCKETS[2]} | **${byBucket[BUCKETS[2]].length}** | ★**두 통에 다 걸린다** — 결과 수만 찍고 훑은 모집단은 없다 |`);
  L.push(`| ★판정 안 함 | **${unjudged.length}** | ⛔등재에 없다 — **읽지 않았다는 뜻**이다 |`);
  L.push('');
  const formCand = old33.filter((r) => r.formA);
  const inA = byBucket[BUCKETS[0]];
  L.push(`★**형태가 낸 ⓐ 후보 ${formCand.length}** → **읽어서 확정 ${inA.length}**`
    + `(더한 것 ${inA.filter((r) => !r.formA).map((r) => `\`${r.name.slice(0, 14)}\``).join(' ') || '없다'} ·`
    + ` 뺀 것 ${formCand.filter((r) => r.bucket !== BUCKETS[0]).map((r) => `\`${r.name.slice(0, 14)}\``).join(' ') || '없다'}).`);
  L.push('⚠️★**ⓒ 는 빈 통이 아니다** — 「0 이 답」이면서 동시에 「모집단 0 이면 공허」인 것이 실제로 있다.');
  L.push('발주가 준 두 통에 **억지로 안 넣었다**(상수: 통이 부족하면 갈라서 적어라).');
  L.push('');
  for (const b of BUCKETS) {
    if (!byBucket[b].length) { L.push(`### ${b} — **0**`); L.push(''); continue; }
    L.push(`### ${b} (${byBucket[b].length})`);
    L.push('');
    L.push('| 항목 | 자2 분모 | 왜 이 통인가(읽어서) |');
    L.push('|---|---|---|');
    for (const r of byBucket[b]) {
      L.push(`| ${r.name} | ${r.wide ? r.wide.n : '**없다**'} | ${(VERDICT.find((v) => v.name === r.name) || {}).why} |`);
    }
    L.push('');
  }
  L.push('## 3-b — ★**모집단 0 인 항목이 실제로 있나**');
  L.push('');
  /* ★고친 여덟이 찍기로 한 수는 「훑은 …」·「댄 …」 꼴이다 — **그 수만** 따로 읽는다.
   *   ⛔전체에서 아무 수나 집으면 이 회차가 고치려던 그 잘못을 반복한다. */
  const scanned = [];
  /* ★`0236` 조건 2-a 가 **ⓒ 넷도** 찍게 했다 ⇒ ⓐ 와 **같은 자로** 읽는다(따로 세지 않는다). */
  for (const r of [...byBucket[BUCKETS[0]], ...byBucket[BUCKETS[2]]]) {
    const ns = [...fullText(r).matchAll(/(훑은|댄)\s*([^0-9]{0,12}?)\s*(\d+)/g)].map((m) => ({ what: `${m[1]} ${m[2]}`.trim(), n: Number(m[3]) }));
    scanned.push({ name: r.name.slice(0, 24), ns });
  }
  const printed = scanned.filter((s) => s.ns.length);
  const zeroPop = scanned.flatMap((s) => s.ns.filter((x) => x.n === 0).map((x) => `${s.name}:${x.what}`));
  L.push(`ⓐ **${byBucket[BUCKETS[0]].length}** + ⓒ **${byBucket[BUCKETS[2]].length}**(\`0236\` 조건 2-a 가 열었다) `
    + `중 **모집단을 찍는 것 ${printed.length}** · ★**그 수가 0 인 자리 ${zeroPop.length}**`);
  L.push('');
  if (printed.length) {
    L.push('| 항목 | 찍는 모집단 |');
    L.push('|---|---|');
    for (const s of printed) L.push(`| ${s.name} | ${s.ns.map((x) => `${x.what} **${x.n}**`).join(' · ')} |`);
    L.push('');
  }
  if (zeroPop.length) L.push(`⛔★**공허한 초록이다** — ${zeroPop.join(' · ')}`);
  else L.push('★**0 인 자리는 없다.** ⚠️이것은 「공허한 초록이 없다」가 아니라 **「지금 이 나무에서는 0 이 아니다」**다 — '
    + '고침의 값은 **앞으로 0 이 되면 보인다**는 데 있다(전에는 0 이어도 안 보였다).');
  L.push('');
  L.push(`그리고 옛 자·자2 중 하나라도 **0 을 분모로** 읽은 항목 — **${empty.length}**`);
  if (empty.length) for (const r of empty) L.push(`- ⛔**${r.name}** — ${r.detail.slice(0, 80)}`);
  L.push('');
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- **검사가 옳은가** — 무엇을 재는지는 안 본다(★도는 것과 재는 것은 다르다).');
  L.push('- 출력에 **안 찍히는** 내부 모집단 — 원리적으로 못 본다.');
  L.push('- `qa` 를 **한 번** 돌린 출력이다(흔들리는 항목은 안 보인다).');
  return { L, rows, byLane, byBucket, unjudged, empty, old33 };
}

if (isMain(import.meta.url)) {
  const qaFile = arg('qa', '');
  if (!qaFile || !existsSync(qaFile)) {
    throw new Error('0234-gate-denominator: `--qa=<파일>` 로 `qa` 출력을 주라(게이트를 두 번 돌리지 않는다)');
  }
  const out = arg('out', '_workspace/0234');
  /* ★**전·후를 한 파일에 덮어쓰지 않는다** — 고치기 전 판이 사라지면 「대상이 변했나」를 못 본다. */
  const name = arg('name', 'gate-denominator');
  const r = report(readFileSync(qaFile, 'utf8'));
  mkdirSync(join(ROOT, out), { recursive: true });
  writeFileSync(join(ROOT, out, `${name}.md`), `${r.L.join('\n')}\n`, 'utf8');
  console.log('');
  console.log(`읽은 qa 출력: ${qaFile}`);

  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  console.log('');
  say('`qa` 항목', r.rows.length);
  for (const l of LANES) say(`  ${l}`, r.byLane[l].length);
  console.log('');
  say('옛 자의 「분모 미기재」', r.old33.length);
  for (const b of BUCKETS) say(`  ${b}`, r.byBucket[b].length);
  say('  ★판정 안 함', r.unjudged.length);
  console.log('');
  say('★모집단 0 인 항목', r.empty.length);
  say('산출', `${out}/${name}.md`);
  console.log('');
  console.log('PASS');
}
