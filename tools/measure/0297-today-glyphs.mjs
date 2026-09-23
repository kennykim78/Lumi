#!/usr/bin/env node
/**
 * 0297 §2-4① — ★★**옷을 입혀도 글자는 안 바뀐다**(화면 글자 sha256 전후 동일).
 *
 * ★**무엇을 재나**: 오늘 면 도구 넷 × 걸음 ①~④ 를 **걸으면서**, 걸음마다 **보이는 글자**를 모아
 *   도구 하나당 한 줄로 잇고 sha256 을 낸다. ⇒ 「옷만 입혔다」를 **값으로** 말한다.
 *
 * ★★**왜 「끝 화면 하나」가 아니라 「걸음마다 모아 잇기」인가**(이 회차의 핵심 설계):
 *   이 회차는 걸음을 **화면마다 나눈다**(`0297 §2-3`). 나누고 나면 끝 화면에는 걸음 ④ 만 있다 ⇒
 *   끝 화면만 재면 **레이아웃이 바뀌었다는 이유로** sha 가 달라진다(글자는 그대로인데).
 *   ⇒ 글자는 **걸음마다** 모은다. 같은 글자가 같은 차례로 나오면 sha 는 **불변**이고,
 *     그것이 「글자를 안 건드렸다」의 정확한 뜻이다.
 *
 * ⚠️★**안 보는 것**: 글자의 **배치·색·크기**(그게 이 회차가 바꾸는 것이다) · 화면에 **안 보이는** 글자 ·
 *   `{q_pend}` 한 줄(★`0297 §1` 이 갈았다 — **예외로 세고 적는다**) · 다른 면.
 *
 * ⛔이 자는 화면을 **안 건드린다** — `0282-browser-walk` 의 걸음을 그대로 타고 `onStep` 으로 듣기만 한다.
 *
 * 실행:
 *   node tools/measure/0297-today-glyphs.mjs --save   ← 옷 입히기 **전**에 떠 둔다(대조군)
 *   node tools/measure/0297-today-glyphs.mjs          ← 뜬 것과 **댄다**(전후 동일?)
 */
import { createHash } from 'node:crypto';
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { browserWalk } from './0282-browser-walk.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
/**
 * ★**대조군은 판본 고정이다** — `fixtures/` 에 둔다(`0286-chapter09-before.md` 선례).
 * ⛔`_workspace/` 는 생성물 자리라 **지우는 손**이 언제든 지나간다 ⇒ 다음 회차가 댈 것이 사라진다.
 */
export const BASELINE = join(ROOT, 'tools/measure/fixtures/0297-today-glyphs-before.json');

/**
 * ★`{q_pend}` 한 줄은 **예외**다(`0297 §1` 이 갈았다).
 * ⛔글자를 여기 적지 않는다 — **팩에서 읽는다**(사본이 썩지 않게).
 */
const PACK_KEY = 'step.q_pend-q_crystal-q_almanac.1';
export function exemptGlyphs() {
  const pack = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
  const now = pack[PACK_KEY];
  /* 옛 글자들은 **보존 파일**이 아니라 **사슬**에서 온다 — 대체 층이 정본이다. */
  return { now };
}

/** 한 걸음에서 **보이는 글자**만 — ⛔안 보이는 것은 글자가 아니다. */
async function visibleText(page) {
  return page.evaluate(() => {
    const out = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement;
      if (!el || (!el.offsetParent && el.tagName !== 'BODY')) continue;
      const s = String(n.nodeValue || '').trim();
      if (s) out.push(s);
    }
    return out;
  });
}

/**
 * 도구 넷 × 걸음 — 걸음마다 모아 잇고 sha256.
 * ★어느 도구의 걸음인지는 화면이 스스로 말한다(`[data-instrument]`) — ⛔표본 차례에 안 기댄다
 *   (기대면 표본이 하나 늘거나 멈추는 날 **조용히 어긋난다**).
 */
export async function collect() {
  const perTool = [];
  const rows = await browserWalk(undefined, {
    shots: false,
    onStep: async (page, name) => {
      const id = await page.evaluate(() => {
        const el = document.querySelector('[data-instrument]');
        return el ? el.getAttribute('data-instrument') : null;
      });
      const key = id || '(온보딩)';
      let bucket = perTool.find((b) => b.tool === key);
      if (!bucket) { bucket = { tool: key, steps: [] }; perTool.push(bucket); }
      bucket.steps.push({ step: name, lines: await visibleText(page) });
    },
  });
  /* ⛔온보딩 화면은 오늘 면이 아니다 — 이 자의 분모에서 뺀다(그 사실을 적는다). */
  const tools = perTool.filter((b) => b.tool !== '(온보딩)');
  const out = tools.map((b) => {
    const lines = b.steps.flatMap((s) => s.lines);
    return {
      tool: b.tool,
      steps: b.steps.map((s) => s.step),
      lines,
      glyphs: glyphsOf(lines),
      sha: shaOf(lines),
    };
  });
  return { rows, tools: out };
}

/**
 * ★★**무엇이 「글자」인가 — 되풀이는 글자가 아니다**(2026-09-23 · `0299 §2` 가 시켰다).
 *
 * ⚠️★**첫 판은 걸음마다 본 줄을 되풀이까지 이어 붙였다.** 그러면 걸음을 **화면마다 나누는 순간**
 *   뒤 걸음에서 앞 걸음의 줄이 사라져 sha 가 **글자가 안 바뀌었는데도** 달라진다 —
 *   자가 재는 것이 「글자」가 아니라 「**글자 × 몇 화면에 걸쳐 있나**」였던 것이다.
 * ⇒ 재는 것은 **처음 나온 차례대로의 서로 다른 줄**이다. 줄이 **사라지거나 생기면** 여전히 운다
 *   (그게 「글자를 건드렸다」의 뜻이다) · 같은 줄이 **몇 장에 보이나**만 달라지면 안 운다(그건 배치다).
 */
export const glyphsOf = (lines) => [...new Set(lines)];
export const shaOf = (lines) => createHash('sha256')
  .update(glyphsOf(lines).join(String.fromCharCode(1))).digest('hex');

/** 전후 대조 — `{q_pend}` 한 줄만 예외로 센다. */
export function compare(before, after, exempt) {
  const byTool = new Map(before.tools.map((t) => [t.tool, t]));
  return after.tools.map((t) => {
    const b = byTool.get(t.tool);
    if (!b) return { tool: t.tool, verdict: '새 도구', same: false, moved: [] };
    /* ⛔대조군에 박힌 `sha` 를 믿지 않는다 — **원자료(`lines`)에서 다시 센다**.
       (자가 무엇을 세는지 바뀌면 박아 둔 수는 **옛 잣대의 값**이다 · 「측정기 변경」 축). */
    if (shaOf(b.lines) === t.sha) return { tool: t.tool, verdict: '동일', same: true, moved: [] };
    /* 다르면 **어느 줄이 움직였는지** 낸다(⛔「다르다」로 뭉개지 않는다). */
    const gone = b.lines.filter((l) => !t.lines.includes(l));
    const came = t.lines.filter((l) => !b.lines.includes(l));
    const onlyExempt = gone.every((l) => exempt.old.includes(l)) && came.every((l) => l === exempt.now);
    return {
      tool: t.tool,
      verdict: onlyExempt ? `동일(★\`{q_pend}\` 한 줄 예외)` : '⛔다르다',
      same: onlyExempt,
      moved: [...gone.map((l) => `− ${l}`), ...came.map((l) => `+ ${l}`)],
    };
  });
}

if (isMain(import.meta.url)) {
  const save = process.argv.includes('--save');
  const now = await collect();
  const done = now.rows.filter((r) => r.reached === 4).length;
  const say = (k, v) => console.log(`${String(k).padEnd(28)} ${v}`);

  console.log('');
  console.log('  === 오늘 면 **화면 글자 지문** — 옷만 입혔나 (`0297 §2-4①`) ===');
  console.log('');
  console.log('  | 도구 | 걸음 | 줄 | sha256 |');
  console.log('  |---|---|---|---|');
  for (const t of now.tools) {
    console.log(`  | ${t.tool} | ${t.steps.length} | ${t.lines.length} | \`${t.sha.slice(0, 16)}…\` |`);
  }
  console.log('');
  say('완주', `${done} / ${now.rows.length}`);

  if (save) {
    mkdirSync(dirname(BASELINE), { recursive: true });
    writeFileSync(BASELINE, `${JSON.stringify(now, null, 2)}\n`, 'utf8');
    say('★떠 뒀다(대조군)', BASELINE.replace(ROOT, '').replace(/\\/g, '/'));
    console.log('');
    console.log('  ⚠️이것은 **옷 입히기 전** 판이다 — 입힌 뒤 인자 없이 다시 돌려 **전후를 댄다**.');
    process.exit(done === now.rows.length ? 0 : 1);
  }

  if (!existsSync(BASELINE)) {
    console.log('');
    console.log('  ⛔대조군이 없다 — `--save` 로 **먼저** 떠라(⛔지금 판을 기준으로 삼지 않는다).');
    process.exit(2);
  }
  const before = JSON.parse(readFileSync(BASELINE, 'utf8'));
  const ex = exemptGlyphs();
  /* 옛 글자는 **대조군에 남아 있는 그 줄**이다 — ⛔코드가 한글을 들지 않는다. */
  const old = before.tools.flatMap((t) => t.lines).filter((l) => /기우는지|물음이 있어요/.test(l));
  const rows = compare(before, now, { old: [...new Set(old)], now: ex.now });
  console.log('');
  console.log('  | 도구 | 전 | 후 | 판정 |');
  console.log('  |---|---|---|---|');
  const byTool = new Map(before.tools.map((t) => [t.tool, t]));
  for (const r of rows) {
    const b = byTool.get(r.tool);
    const a = now.tools.find((t) => t.tool === r.tool);
    /* ⛔박아 둔 `sha` 가 아니라 **원자료에서 다시 센 값**을 찍는다(옛 잣대의 수를 인용하지 않는다). */
    console.log(`  | ${r.tool} | \`${(b ? shaOf(b.lines) : '—').slice(0, 12)}…\` | \`${a.sha.slice(0, 12)}…\` | ${r.verdict} |`);
    for (const m of r.moved) console.log(`  |  |  |  | ${m} |`);
  }
  const bad = rows.filter((r) => !r.same);
  console.log('');
  say('★글자 전후 동일', `${rows.length - bad.length} / ${rows.length}`);
  say('완주', `${done} / ${now.rows.length}`);
  console.log('');
  console.log('  ⚠️안 본 것: 배치·색·크기(그게 이 회차가 바꾸는 것이다) · 안 보이는 글자 · 다른 면.');
  console.log('');
  console.log(bad.length === 0 && done === now.rows.length ? 'PASS' : '⛔FAIL');
  process.exit(bad.length === 0 && done === now.rows.length ? 0 : 1);
}
