/**
 * 0226 조건 4-a — ★★**`tools/measure/` 전 잠금에서 「절대수를 든 단언」 전수.**
 *
 * ★**왜** — 자백이 **세 회차 연속**으로 났다(`0221`→`0223`→`0225`). 매번 「이 수는 안 변한다」고 적었고
 *   매번 **다음 회차에 변했다**(키 488 → 486 → 416 · 걸음 232 → 230 · ⓑ 132 → 62 · `{final}` 15 → 13).
 *   ⇒ 한 건씩 고백하는 대신 **전수로 바꾼다**. ⛔**이 회차는 세기만 한다**(고치는 것은 감독이 목록을 보고 정한다).
 *
 * ★**둘로 가른다**:
 *   ⓐ **장이 정본인 수** — 09·08장이 **선언한** 것. ★**고칠 후보**(장을 읽게 하면 안 썩는다).
 *   ⓑ **관측값** — 그 회차의 **실측**. 그대로 둔다. 다만 ★**「언제 잰 값인지」가 적혀 있나**를 본다.
 *
 * ★**어떻게 가르나 — 축 둘을 따로 재고, 갈리면 「갈린다」로 둔다**(억지로 이분하지 않는다):
 *   ① **그 줄이 장을 인용하나**(`NN장`·`§`·`선언`) — 사람이 「이건 장에서 온다」고 **적었나**.
 *   ② **그 수가 장이 선언한 **양**인가** — ★굵은 수 아무거나가 아니라 **09장 §2·§2-d 의 조건 축 선언**
 *      (`0222-branch-audit` 가 읽는 그 값)과 **08장 §5 도달 표**에서 나오는 수만. ⇒ `3`·`5` 에 안 속는다.
 *   ⇒ **둘 다** → ⓐ(고칠 후보) · **둘 다 아님** → ⓑ(관측값) · **하나만** → ★**갈린다**(감독이 읽을 자리).
 *   ③ **언제 잰 값인지 적혀 있나**(회차 `0NNN` · 「실측」 · 날짜) → ⓑ 안에서 가른다.
 *
 * ⚠️★**이 자가 못 보는 것**(먼저 적는다):
 *   · **연역한 수는 안 센다** — `assert.equal(x, MAJORS.length)` 는 절대수가 아니다(그게 고친 모양이다).
 *   · ②는 **수**로 맞춘다 — 같은 수가 우연히 선언 양과 같으면 못 가른다(그래서 ①과 **둘 다** 볼 때만 ⓐ).
 *   · **합성 입력**(시험이 스스로 만든 리터럴)은 절대수처럼 보이지만 **정의**다 — `count-locks` 의 술어를
 *     **빌려** 따로 센다(여섯 번째 자기 참조 자를 새로 안 만든다 · 조건 3-b).
 *     ⚠️그 술어는 **`subject` 에 리터럴 인자가 있나**를 본다 — `r.bad[0].got` 꼴은 **못 본다**(빌린 잣대의 한계).
 *   · 「이 잠금이 옳은가」는 **감독 자리**다.
 *
 * 실행: node tools/measure/0226-abs-census.mjs [--all]
 */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { narrowKind } from '../count-locks.mjs';
import { declarations } from './0220-branch-audit.mjs';
import { declaredOfV2 } from './0222-branch-audit.mjs';
import { chapterReach } from './0226-chapter-source.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
export const LOCK_DIR = join(ROOT, 'tools', 'measure');
export const SPEC_DIR = join(ROOT, '.Lumi_doc', 'spec-v2');

/**
 * ★**절대수를 든 단언** — `assert.<무엇>(…, 12)` 또는 `assert.<무엇>(12, …)`.
 *   ⛔`assert.ok(x > N)` 은 **바닥**이라 잠금이 아니다(`count-locks` 와 같은 경계).
 *
 * ⚠️★**첫 판은 `([^;]*?)\)` 로 잡았고 그것이 결함이었다**(`0228` 에 발각 · `0227 §4-a` 의 수가 낮았다).
 *   비탐욕 `)` 는 **처음 만나는 닫는 괄호**에서 멈춰서, 인자에 괄호가 든 단언
 *   (`assert.equal(d.filter((r) => …).length, 12)`)을 **통째로 못 봤다** — 잘린 조각에 수가 없어
 *   `splitArgs` 가 `null` 을 돌려주고 **조용히 건너뛰었다**. 실측: 본 것 **52** · 실제 **117**(못 본 줄 51).
 *   ⇒ ★**괄호는 정규식으로 세면 안 된다 — 깊이를 세어야 한다.** 아래 `assertions()` 가 그 일을 한다.
 */
export const ABS_HEAD_RE = /assert\.(equal|strictEqual|notEqual|notStrictEqual)\(/g;

/** 한 줄에서 `assert.…(` 의 **짝 괄호까지**를 잘라 낸다(문자열 안의 괄호는 안 센다). */
/**
 * ★**문자열 리터럴이 차지하는 구간** — `[시작, 끝)` 목록. 이스케이프를 넘긴다.
 * ⇒ 어떤 위치가 **문자열 안인지**를 정확히 묻는다(줄 전체를 지우는 어림보다 좁다).
 */
export function stringSpans(line) {
  const spans = [];
  const s = String(line);
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (c !== "'" && c !== '"' && c !== '`') continue;
    const start = i;
    i += 1;
    while (i < s.length && s[i] !== c) { if (s[i] === '\\') i += 1; i += 1; }
    spans.push([start, Math.min(i, s.length - 1) + 1]);
  }
  return spans;
}

export const inString = (spans, at) => spans.some(([a, b]) => at >= a && at < b);

export function assertions(line) {
  const out = [];
  const re = new RegExp(ABS_HEAD_RE.source, 'g');
  const spans = stringSpans(line);
  let m;
  while ((m = re.exec(line))) {
    /* ★★**인용된 단언은 단언이 아니다**(`0231` 조건 3 T4 · `0232` 4-a 가 붙였다).
     *   ⚠️줄 전체를 지워 보는 어림은 **같은 수가 문자열 안팎에 다 있으면** 못 가른다
     *   (실물: `const quoted = { text: "… 94);", n: 94 }`). ⇒ **그 `assert.` 가 문자열 안인지**를 묻는다. */
    if (inString(spans, m.index)) continue;
    let depth = 1;
    let j = re.lastIndex;
    let quote = null;
    for (; j < line.length && depth > 0; j += 1) {
      const c = line[j];
      if (quote) { if (c === quote) quote = null; continue; }
      if (c === '"' || c === "'" || c === '`') { quote = c; continue; }
      if ('([{'.includes(c)) depth += 1;
      else if (')]}'.includes(c)) depth -= 1;
    }
    if (depth !== 0) continue;                       // 줄이 끊겼다(여러 줄 단언) — ⛔어림하지 않는다
    out.push({ method: m[1], inner: line.slice(re.lastIndex, j - 1) });
  }
  return out;
}

/** 한 단언의 인자에서 **맨 정수 리터럴**과 **나머지 쪽**을 가른다. ⛔못 가르면 null(어림하지 않는다). */
export function splitArgs(inner) {
  // 괄호 깊이를 세어 **맨 위 콤마**로만 자른다(`f(a, b)` 안의 콤마에 안 속는다).
  const parts = [];
  let depth = 0;
  let cur = '';
  let quote = null;
  for (const c of inner) {
    if (quote) { cur += c; if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'" || c === '`') { quote = c; cur += c; continue; }
    if ('([{'.includes(c)) depth += 1;
    if (')]}'.includes(c)) depth -= 1;
    if (c === ',' && depth === 0) { parts.push(cur); cur = ''; continue; }
    cur += c;
  }
  parts.push(cur);
  const cleaned = parts.map((p) => p.trim()).filter(Boolean);
  const numAt = cleaned.findIndex((p) => /^\d+$/.test(p));
  if (numAt === -1) return null;
  const other = cleaned.filter((_, i) => i !== numAt).find((p) => !/^['"`]/.test(p)) || '';
  return { n: Number(cleaned[numAt]), subject: other };
}

const CITES_CHAPTER = /\d{2}\s*장|§\s*\d|선언/;
const WHEN_MEASURED = /\b0\d{3}\b|실측|그때|잰 값|회차/;

/**
 * ★**합성 입력** — 시험이 **스스로 만든 리터럴**을 재는 자리. 그 수는 **관측이 아니라 정의**다.
 *
 * ⚠️`count-locks` 에서 빌린 술어는 **한 줄 안의** 리터럴 인자만 본다(`scan('…')`).
 *   실물은 대개 **한 줄 위에서** 이름을 붙인다(`const bent = '… = **94** …'; assert.equal(f(bent), 94)`).
 *   ⇒ 그 이름을 **그 `test(` 블록 안에서** 찾아 잇는다. ⛔블록 밖은 안 본다(멀리 있는 상수는 정의가 아닐 수 있다).
 */
/**
 * ★**문자열 리터럴을 지운 나머지** — `0230-doing-vs-talking.codeOf` 와 **같은 술어**다.
 * ⛔이스케이프된 따옴표까지 처리한다(안 하면 샌다).
 */
export const stripStrings = (line) => String(line)
  .replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g, "''");

export function literalIdents(lines, at) {
  const out = new Set();
  let start = 0;
  for (let k = at; k >= 0; k -= 1) if (/^\s*test\(/.test(lines[k])) { start = k; break; }
  for (let k = start; k < at; k += 1) {
    const m = lines[k].match(/^\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(['"`[])/);
    if (m) out.add(m[1]);
  }
  return out;
}

/**
 * ★**장이 선언한 「양」** — ⛔굵은 수 **아무거나가 아니다**. 이미 있는 **선언 파서**에서만 끌어온다:
 *   · 09장 §2·§2-d 의 조건 축 선언(`declaredOfV2` · 칸마다 하나) + 그 **합**(면별·전체)
 *   · 08장 §5 도달 표(축별 자리 · 합) + 거기서 나오는 **모양·죽음**
 *   ⇒ `3`·`5` 처럼 장 산문에 널린 수에 안 속는다(굵은 수 소쿠리는 75 개였다).
 */
export function declaredQuantities() {
  const out = new Set();
  const d = declarations();
  let step = 0;
  let report = 0;
  for (const r of d) {
    const n = declaredOfV2(r.axis);
    if (Number.isInteger(n)) {
      out.add(n);
      if (r.where === '§2') step += n; else if (r.where === '§2-d') report += n;
    }
  }
  out.add(step);
  out.add(report);
  out.add(step + report);
  out.add(d.length);                                   // 선언 칸 수
  out.add(new Set(d.flatMap((r) => r.slots || [])).size); // 슬롯 수
  const reach = chapterReach();
  for (const v of reach.per.values()) out.add(v);
  out.add(reach.total);
  const shape = 22 * 2 * 4;                            // 08장 §1 키 공간(모양)
  out.add(shape);
  out.add(shape - reach.total);                        // 죽은 자리
  out.delete(0);                                       // 0 은 따로 센다(불변식)
  return out;
}

/**
 * ★**그 줄의 「맥락」** — 단언 줄 자체 + 바로 위의 주석 덩어리 + 그 `test(...)` 의 제목.
 *   ⚠️한 줄만 보면 「위에 적어 둔 근거」를 원리적으로 못 본다(이 자가 겪은 그 병).
 */
export function contextOf(lines, i) {
  const parts = [lines[i]];
  for (let k = i - 1; k >= 0 && i - k <= 12; k -= 1) {
    const l = lines[k];
    if (/^\s*(\/\/|\*|\/\*)/.test(l)) { parts.push(l); continue; }
    if (/^\s*test\(/.test(l)) { parts.push(l); break; }
    if (l.trim() === '') continue;
    if (/assert\./.test(l)) continue;
    break;
  }
  // 그 시험의 제목도 맥락이다(위로 더 올라가 가장 가까운 `test(` 를 찾는다).
  for (let k = i; k >= 0; k -= 1) {
    if (/^\s*test\(/.test(lines[k])) { parts.push(lines[k]); break; }
  }
  return parts.join('\n');
}

export function census() {
  const declared = declaredQuantities();
  const rows = [];
  const files = readdirSync(LOCK_DIR).filter((f) => /^\d{4}-.*\.test\.mjs$/.test(f)).sort();
  for (const f of files) {
    const lines = readFileSync(join(LOCK_DIR, f), 'utf8').split('\n');
    lines.forEach((l, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(l)) return;                         // 주석은 단언이 아니다
      for (const a of assertions(l)) {
        const split = splitArgs(a.inner);
        if (!split) continue;
        const { n, subject } = split;
        const ctx = contextOf(lines, i);
        const idents = literalIdents(lines, i);
        /* ★T4 는 위 `assertions()` 가 **자리로** 걸러 낸다(문자열 안의 `assert.` 는 안 센다).
         *   여기 남은 것은 **진짜 단언**이고, 아래 둘은 그중 **합성 입력**을 가른다. */
        const synthetic = narrowKind({ n, subject, selfScan: false }) === '합성입력'
          || [...idents].some((id) => new RegExp(`\\b${id}\\b`).test(subject));
        rows.push({
          file: `tools/measure/${f}`,
          line: i + 1,
          n,
          subject,
          text: l.trim().slice(0, 110),
          citesChapter: CITES_CHAPTER.test(ctx),
          isDeclaredQty: declared.has(n),
          whenMeasured: WHEN_MEASURED.test(ctx),
          synthetic,
          invariant: n === 0,
        });
      }
    });
  }
  return { rows, files: files.length, declared: declared.size };
}

/**
 * ⓐ/ⓑ 로 가른다 — ★**축 둘이 갈리면 「갈린다」로 둔다**(억지로 이분하지 않는다).
 * ⛔`0`(불변식)과 **합성 입력**은 따로 통에 넣는다 — **세고 적는다**.
 */
export function split(rows) {
  const invariant = rows.filter((r) => r.invariant);
  const rest = rows.filter((r) => !r.invariant);
  const synthetic = rest.filter((r) => r.synthetic);
  const real = rest.filter((r) => !r.synthetic);
  const a = real.filter((r) => r.citesChapter && r.isDeclaredQty);
  const b = real.filter((r) => !r.citesChapter && !r.isDeclaredQty);
  const split1 = real.filter((r) => r.citesChapter && !r.isDeclaredQty);   // 장을 인용했는데 선언 양이 아니다
  const split2 = real.filter((r) => !r.citesChapter && r.isDeclaredQty);   // 선언 양인데 아무도 안 적었다
  return {
    invariant,
    synthetic,
    a,
    b,
    split1,
    split2,
    /* ★**작은 수는 ②가 원리적으로 못 가른다** — 09장에 `1`·`3`·`5` 를 선언하는 칸이 여럿 있어서
     *   「등재 3」·「밴드 3」이 **우연히** 선언 양과 같아진다. ⇒ 자르지 말고 **갈라 센다**.
     *   ⛔문턱 10 은 **잣대가 아니라 눈금**이다 — 「이 아래는 ②를 근거로 쓰지 마라」는 뜻이다. */
    split2Big: split2.filter((r) => r.n >= 10),
    split2Small: split2.filter((r) => r.n < 10),
    bWithNote: b.filter((r) => r.whenMeasured),
    bNoNote: b.filter((r) => !r.whenMeasured),
  };
}

if (isMain(import.meta.url)) {
  const { rows, files, declared } = census();
  const s = split(rows);
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  const all = process.argv.includes('--all');

  say('훑은 잠금 파일', files);
  say('절대수를 든 단언', rows.length);
  say('  ⓪ 불변식(`0`)', `${s.invariant.length} (「위반 0」 — 늘면 그것이 사건이다 · 안 가른다)`);
  say('  ⓪ 합성 입력', `${s.synthetic.length} (시험이 스스로 만든 리터럴 — **정의**지 관측이 아니다)`);
  console.log('');
  say('★ⓐ 장이 정본인 수', `${s.a.length} ← **고칠 후보**(둘 다 참: 장을 인용 + 선언 양)`);
  say('★ⓑ 관측값', `${s.b.length} (그대로 둔다 · 둘 다 아님)`);
  say('   ⓑ 중 「언제 잰 값」 적힘', s.bWithNote.length);
  say('   ⓑ 중 ★**안 적힘**', `${s.bNoNote.length} ← 다음 회차가 「지금 값」으로 읽는다`);
  say('★갈린다 — 축 하나만 참', `${s.split1.length + s.split2.length} ← **감독이 읽을 자리**(이 자가 못 가른다)`);
  say('   장을 인용 · 선언 양 **아님**', `${s.split1.length} (파생값이거나 인용이 헐겁다)`);
  say('   선언 양 · 아무도 **안 적음**', `${s.split2.length} ★**가장 조용한 부류**(장이 움직이면 여기가 썩는다)`);
  say('     그중 수 ≥ 10', `${s.split2Big.length} ★**읽을 값은 여기다**(우연히 같기 어렵다)`);
  say('     그중 수 < 10', `${s.split2Small.length} ⚠️**②를 근거로 쓰지 마라** — 09장에 1·3·5 선언 칸이 여럿이라 우연히 맞는다`);
  console.log('');

  const table = (title, list, limit) => {
    console.log(`### ${title} (${list.length})`);
    console.log('');
    console.log('| 파일:줄 | 수 | 장 인용? | 선언 양? | 언제 잼? | 줄 |');
    console.log('|---|---|---|---|---|---|');
    const show = all ? list : list.slice(0, limit);
    for (const r of show) {
      console.log(`| ${r.file.replace('tools/measure/', '')}:${r.line} | **${r.n}** `
        + `| ${r.citesChapter ? '있다' : '—'} | ${r.isDeclaredQty ? '있다' : '—'} `
        + `| ${r.whenMeasured ? '적힘' : '★없음'} | ${r.text.replace(/\|/g, '\\|')} |`);
    }
    if (!all && list.length > limit) console.log(`| … | | | | | 더 ${list.length - limit} 건(\`--all\`) |`);
    console.log('');
  };

  table('ⓐ 장이 정본인 수 — **고칠 후보**', s.a, 30);
  table('★갈린다 ②만 · **수 ≥ 10** — 선언 양인데 아무도 장을 안 적었다(★읽을 값)', s.split2Big, 30);
  if (all) table('★갈린다 ②만 · 수 < 10 — ⚠️②가 우연일 수 있다', s.split2Small, 999);
  table('★갈린다 ①만 — 장을 인용했는데 선언 양이 아니다', s.split1, 15);
  table('ⓑ 관측값 중 「언제 잰 값인지」가 ★**안 적힌** 것', s.bNoNote, 20);
  if (all) table('ⓑ 관측값 — 「언제 잰 값」이 적힌 것', s.bWithNote, 999);

  say('장이 선언한 서로 다른 「양」', `${declared} (굵은 수 소쿠리가 아니라 **선언 파서**에서 나온 값)`);
  console.log('');
  console.log('⚠️ 안 본 것: **연역한 수**(`MAJORS.length` 등)는 절대수가 아니라 안 센다(그게 고친 모양이다) ·');
  console.log('   ②는 **수**로 맞춘다 — 우연히 같은 수는 못 가른다(그래서 **둘 다** 참일 때만 ⓐ) ·');
  console.log('   맥락은 **주석 덩어리 + 시험 제목**까지다(더 멀리 적은 근거는 못 본다) ·');
  console.log('   합성 입력 술어는 `count-locks` 에서 **빌렸다** — `r.bad[0].got` 꼴은 그 잣대가 못 본다 ·');
  console.log('   「이 잠금이 옳은가」는 **감독 자리**다.');
  console.log('');
  console.log('⛔**이 회차는 세기만 했다 — 하나도 안 고쳤다**(발주 4-a).');
  console.log('');
  console.log('PASS');
}
