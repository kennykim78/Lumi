#!/usr/bin/env node
/**
 * 0240 조건 3-c — ★**「…수」 꼴 자**(감독 결정 ⓓ · ⛔후보만 · **자동 치환 금지**).
 *
 * ★**왜 개별 금지어를 안 늘리나** — 같은 형태가 이미 **셋**이다
 *   (「질문 슬롯 수」 · 「`{score}` 자리 수」 · 「금지어 몇 줄」). 하나씩 등재하면 **끝이 안 난다.**
 *   ⇒ ★**꼴을 잡는다**: **자리 이름 뒤에 「수」**가 붙으면 그 이름은
 *   ★**「자리를 세는지 갈래를 세는지」를 말해야 한다.**
 *
 * ⛔**이 자는 판정하지 않는다** — 후보만 낸다. ★**읽는 것은 사람**이다.
 *   (`0239` 가 배운 것: 「몇 번 남았나」는 **어느 통에서**를 안 말하면 못 읽는 수다.)
 *
 * ★**기존 `BANNED_COUNT_PHRASE` 는 그대로 둔다** — 이 자는 **옆에** 선다(대체가 아니다).
 *
 * ⚠️**이 자가 못 보는 것**: 그 줄이 **실제로 애매한가**(뜻은 사람이 읽는다) ·
 *   자리 이름이 **다른 말로** 쓰인 경우(「칸」을 「셀」이라 쓰면 못 문다 · 목록이 정본이다).
 *
 * 실행: node tools/measure/0240-count-shape.mjs
 */
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

/** ★**자리 이름** — 이 말들 뒤에 「수」가 붙으면 후보다. ⛔목록이 정본이고, 넓히면 여기서 넓힌다. */
export const PLACE_WORDS = Object.freeze(['슬롯', '자리', '칸', '화면', '면', '행', '열', '블록', '층']);

/**
 * ★★**번다운 기준선**(`0242` 조건 3-c) — ⛔이번에 **안 고친다**. 대신 **그 수가 줄어드는지**만 본다.
 *   ⚠️★**자가 바뀌면 이 수와 못 견준다** — 그래서 **잣대 판**을 같이 적는다
 *   (`0241` 이 60 → 151 → 118 로 **두 번 움직였다** · 대상이 아니라 **측정기**가 바뀐 것).
 */
export const BASELINE = Object.freeze({
  round: '0241',
  ruler: 'v3',                       // 조사 꼴 + 문법 오탐 셋(앞말 붙음 · 열 수 있다 · 네 자리 수)
  total: 118,
  fixable: 69,                       // 감독 문서(불변)를 뺀 통
  note: '★**줄어드는지만** 본다 — ⛔늘어난다고 게이트가 빨개지지 않는다(후보이지 결함이 아니다).',
});

/** 훑는 곳 — ★**통을 갈라서** 센다(코드가 가진 곳 ↔ 읽힌 문서). */
export const SCOPES = Object.freeze([
  Object.freeze({ id: '코드', roots: ['tools', '.claude'], exts: /\.(mjs|js|md)$/ }),
  Object.freeze({ id: '장(spec-v2)', roots: ['.Lumi_doc/spec-v2'], exts: /\.md$/ }),
  Object.freeze({ id: '감독 문서', roots: ['.Lumi_doc/supervisor'], exts: /\.md$/ }),
]);

/**
 * ★**말하는 줄은 뺀다** — 이 꼴을 **설명하는 줄**(꼴 자·금지어·`PLACE_WORDS` 를 말하는 줄)은
 *   후보가 아니다(메모리 `scanners-confuse-doing-with-talking`). ⛔뺀 수를 같이 찍는다.
 */
const TALKING = /꼴 자|금지어|BANNED_COUNT_PHRASE|PLACE_WORDS|COUNT_SHAPE/;

/**
 * ★**조사** — 「수」 뒤에 이것들이 오면 **여전히 그 「수」**다(`수는`·`수를`·`수가` …).
 * ⚠️첫 판은 「뒤에 한글이 오면 딴 말」로 좁혔다가 ★**`수는` 같은 진짜 쓰임을 통째로 놓쳤다**
 *   (`N4` 양성이 빨개져서 드러났다). ⇒ **조사를 세워서** 가른다.
 */
export const PARTICLES = Object.freeze(['는', '은', '를', '을', '가', '이', '의', '도', '만', '와', '과', '로', '으로', '에', '에서', '보다', '밖에', '라도', '라는', '다']);

/** 「자리 이름 + 수」 — 사이에 공백 하나까지 허용한다. ⛔문자열로 세워 만든다(리터럴 이스케이프 함정 회피). */
export function shapeRe(words = PLACE_WORDS, particles = PARTICLES) {
  const tail = `(?:$|[^가-힣]|(?:${particles.join('|')})(?![가-힣]))`;
  return new RegExp(`(?:${words.join('|')})\\s?수(?=${tail})`, 'g');
}

/**
 * ★★**문법 오탐** — 첫 판이 잡은 것 중 둘은 **자리 이름이 아니었다**.
 *   ⛔자를 조용히 좁히지 않는다 — **사유를 적고 뺀 수를 찍는다**(실행 규칙 5).
 */
export const GRAMMAR_EXCLUDED = Object.freeze([
  Object.freeze({
    id: '앞말에 붙은 자리 이름',
    why: '★**자리 이름은 낱말로 서야 한다.** 앞 글자가 한글이면 그것은 **딴 낱말의 꼬리**다 — '
      + '실물이 가장 많은 부류가 **연결어미 「-면」**이다(「세면 수가 거짓이 된다」의 `면 수`). '
      + '진짜 쓰임은 `면 수`·`면 칸`처럼 **띄어 서 있다**',
    test: (line, at) => /[가-힣]$/.test(line.slice(0, at)),
    sample: { line: '세면 수가 거짓이 된다', at: 1 },
    counter: { line: '면 수를 적어라', at: 0 },
  }),
  Object.freeze({
    id: '열 수 있다/없다',
    why: '★`열` 이 **동사 「열다」의 관형형**이고 `수` 는 **의존명사**다 — 자리 이름이 아니다(「다시 열 수 없어요」)',
    test: (line, at) => /^열\s?수/.test(line.slice(at)) && /^열\s?수\s*(있|없)/.test(line.slice(at)),
    sample: { line: '다시 열 수 없어요', at: 3 },
    counter: { line: '열 수를 센다', at: 0 },
  }),
  Object.freeze({
    id: '네 자리 수',
    why: '★**「N 자리 수」는 숫자의 자릿수**다 — 「자리(슬롯)의 개수」가 아니다(「네 자리 수로 시작하는」)',
    test: (line, at) => /(한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|몇)\s?$/.test(line.slice(0, at))
      && /^자리\s?수/.test(line.slice(at)),
    sample: { line: '네 자리 수로 시작하는', at: 2 },
    counter: { line: '자리 수를 적어라', at: 0 },
  }),
]);

function filesIn(roots, exts) {
  const out = [];
  const walk = (d) => {
    for (const e of readdirSync(d)) {
      if (e === 'node_modules' || e === '.git') continue;
      const p = join(d, e);
      if (statSync(p).isDirectory()) { walk(p); continue; }
      if (!exts.test(e)) continue;
      out.push(relative(ROOT, p).replace(/\\/g, '/'));
    }
  };
  for (const r of roots) {
    try { walk(join(ROOT, r)); } catch { /* 없는 뿌리 — 분모 0 으로 드러난다 */ }
  }
  return out.sort();
}

export function sweep(scopes = SCOPES) {
  const re = shapeRe();
  return scopes.map((s) => {
    const files = filesIn(s.roots, s.exts);
    const cand = [];
    let talking = 0;
    const grammar = Object.fromEntries(GRAMMAR_EXCLUDED.map((g) => [g.id, 0]));
    for (const f of files) {
      const body = readFileSync(join(ROOT, f), 'utf8');
      body.split('\n').forEach((line, i) => {
        re.lastIndex = 0;
        const all = [...line.matchAll(re)];
        if (!all.length) return;
        /* ★문법 오탐을 **자리마다** 가른다(줄째로 버리지 않는다 — 한 줄에 둘이 있을 수 있다). */
        const kept = all.filter((mm) => {
          const g = GRAMMAR_EXCLUDED.find((x) => x.test(line, mm.index));
          if (g) { grammar[g.id] += 1; return false; }
          return true;
        });
        if (!kept.length) return;
        if (TALKING.test(line)) { talking += 1; return; }
        cand.push({ file: f, line: i + 1, hit: [...new Set(kept.map((x) => x[0].trim()))], text: line.trim() });
      });
    }
    return { id: s.id, files: files.length, cand, talking, grammar };
  });
}

export function report(rows = sweep()) {
  const total = rows.reduce((n, r) => n + r.cand.length, 0);
  const L = [];
  L.push('# 「…수」 꼴 자 — **후보** (생성물 · `0240` 조건 3-c)');
  L.push('');
  L.push('> `node tools/measure/0240-count-shape.mjs` 가 만든 **생성물**입니다.');
  L.push('> ⛔**후보만 냅니다 — 한 곳도 안 고쳤습니다.** ★**읽는 것은 사람**입니다.');
  L.push('');
  L.push('## 규칙');
  L.push('');
  L.push(`**자리 이름**(\`${PLACE_WORDS.join('\`·\`')}\`) 뒤에 **「수」**가 붙으면,`);
  L.push('그 이름은 ★**「자리를 세는지 갈래를 세는지」를 말해야 한다.**');
  L.push('⛔개별 금지어를 늘리는 대신 **꼴**을 잡는다(감독 결정 ⓓ) · 기존 `BANNED_COUNT_PHRASE` 는 **그대로 둔다**.');
  L.push('');
  L.push('## 값');
  L.push('');
  L.push('| 통 | 훑은 파일 | ★후보(줄) | 말하는 줄(뺌) |');
  L.push('|---|---|---|---|');
  for (const r of rows) L.push(`| ${r.id} | ${r.files} | **${r.cand.length}** | ${r.talking} |`);
  L.push(`| **합** | ${rows.reduce((n, r) => n + r.files, 0)} | ★**${total}** | ${rows.reduce((n, r) => n + r.talking, 0)} |`);
  L.push('');
  L.push('⚠️★**「말하는 줄」을 뺐다** — 이 꼴을 **설명하는 줄**은 후보가 아니다. 뺀 수를 위에 적었다.');
  L.push('');
  const fixable = rows.filter((r) => r.id !== '감독 문서').reduce((n, r) => n + r.cand.length, 0);
  L.push('### ★번다운 — **줄어드는지만** 본다');
  L.push('');
  L.push('| 회차 | 잣대 판 | 합 | 고칠 수 있는 통 |');
  L.push('|---|---|---|---|');
  L.push(`| \`${BASELINE.round}\`(기준선) | \`${BASELINE.ruler}\` | ${BASELINE.total} | ${BASELINE.fixable} |`);
  L.push(`| **지금** | \`${BASELINE.ruler}\` | **${total}** | ★**${fixable}** |`);
  L.push(`| 움직임 | | ${total - BASELINE.total >= 0 ? '+' : ''}${total - BASELINE.total} | ${fixable - BASELINE.fixable >= 0 ? '+' : ''}${fixable - BASELINE.fixable} |`);
  L.push('');
  L.push(`${BASELINE.note}`);
  L.push('⚠️★**잣대 판이 다르면 이 표는 못 읽는다** — `0241` 에서 자가 **두 번 움직였고**(60 → 151 → 118)');
  L.push('그건 **대상이 아니라 측정기가 바뀐 것**이었다. 판이 바뀌면 **기준선도 같이 옮겨 적어라**.');
  L.push('');
  L.push('### ★문법 오탐 — ⛔조용히 좁히지 않고 **사유와 수**로 적는다');
  L.push('');
  L.push('| 꼴 | 왜 자리 이름이 아닌가 | 뺀 수 |');
  L.push('|---|---|---|');
  for (const g of GRAMMAR_EXCLUDED) {
    const n = rows.reduce((a, r) => a + (r.grammar[g.id] || 0), 0);
    L.push(`| \`${g.id}\` | ${g.why} | **${n}** |`);
  }
  L.push('');
  L.push('⚠️★**뺀 수가 0 인 줄이 있으면 그 등재는 썩은 것**이다(더는 안 나온다) — 위 표가 그것을 보이게 둔다.');
  L.push('');
  for (const r of rows) {
    L.push(`### ${r.id} — 후보 ${r.cand.length}`);
    L.push('');
    if (!r.cand.length) { L.push('없다.'); L.push(''); continue; }
    L.push('| 어디 | 꼴 | 줄 |');
    L.push('|---|---|---|');
    for (const c of r.cand) L.push(`| \`${c.file}:${c.line}\` | ${c.hit.join(' · ')} | ${c.text.replace(/\|/g, '\\|').slice(0, 160)} |`);
    L.push('');
  }
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- **그 줄이 실제로 애매한가** — ⛔뜻은 **사람이 읽는다**. 이 자는 **꼴만** 본다.');
  L.push('- 자리 이름이 **다른 말**로 쓰인 경우(「칸」을 「셀」이라 쓰면 못 문다) — 목록이 정본이다.');
  L.push('- ★**감독 문서는 불변**이다 — 후보로 세되 ⛔**고치지 않는다**.');
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const rows = sweep();
  const total = rows.reduce((n, r) => n + r.cand.length, 0);
  const say = (k, v) => console.log(`${String(k).padEnd(32)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0240'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0240/count-shape.md'), `${report(rows)}\n`, 'utf8');

  console.log('');
  console.log(`  규칙 — 자리 이름(${PLACE_WORDS.join('·')}) 뒤에 「수」가 붙으면 **무엇을 세는지 말해야 한다**.`);
  console.log('  ⛔후보만 낸다 · 자동 치환 0 · 읽는 것은 사람.');
  console.log('');
  for (const r of rows) say(`${r.id} (파일 ${r.files})`, `후보 ${r.cand.length} · 말하는 줄 ${r.talking}`);
  say('★합', total);
  const fixable = rows.filter((r) => r.id !== '감독 문서').reduce((n, r) => n + r.cand.length, 0);
  say('  그중 고칠 수 있는 통', `${fixable}  (감독 문서는 **불변**)`);
  say(`★번다운(기준선 \`${BASELINE.round}\` · 판 ${BASELINE.ruler})`,
    `합 ${BASELINE.total} → ${total} · 고칠 수 있는 통 ${BASELINE.fixable} → ${fixable}`);
  for (const g of GRAMMAR_EXCLUDED) {
    say(`  문법 오탐 뺌 — ${g.id}`, rows.reduce((a, r) => a + (r.grammar[g.id] || 0), 0));
  }
  say('산출', '_workspace/0240/count-shape.md');
  console.log('');
  console.log('PASS');
}
