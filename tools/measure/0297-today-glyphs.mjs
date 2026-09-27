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
 * ⚠️★**「`{q_pend}` 한 줄 예외」는 내려갔다**(2026-09-26 · `0305`).
 *
 * 그 예외는 `0297 §1` 이 그 한 줄을 갈던 회차의 것이고, **대조군을 다시 뜬 뒤로는 가리킬 줄이 없다**.
 * 그런데 조건이 빈 배열에서 참이 되는 꼴이라 ★**「집합은 같고 차례만 바뀐 것」까지 덮고 있었다** —
 * 이름과 실물이 갈린 자리다. ⇒ 지우고 `compare` 가 **판정 셋**으로 갈라 찍는다.
 * ⛔여기에 예외를 다시 만들지 않는다 — 예외가 필요하면 **그 회차의 이름으로** 새로 판다.
 */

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

/**
 * 전후 대조 — 판정 **셋**으로 가른다.
 *
 * ★★★**잣대 등재**(2026-09-27 · `0307 §1-ⓐ` 감독 처분): ★**「전후 동일」 = 집합 동일 · 차례는 자유.**
 *   라벨과 값을 짝지으면 차례가 바뀌는데 그건 **맞는 결과**다 ⇒ 차례는 **찍되 판정하지 않는다**.
 *   판정은 **줄이 생겼거나 사라졌나** 하나다(그게 「글자를 건드렸다」의 뜻이다).
 *
 * ★★**예외의 이름이 실물과 갈라져 있었다**(2026-09-26 · `0305` 가 드러냈다).
 *   앞 판은 「`{q_pend}` 한 줄 예외」라고 **찍으면서**, 조건은 `gone.every(…) && came.every(…)` 였다 —
 *   `gone` 도 `came` 도 **비면 그 두 `every` 가 참**이라, 실제로는 ★**「집합은 같고 차례만 바뀐 것」**까지
 *   같은 이름으로 덮고 있었다(그리고 그 `exempt.old` 는 이제 아무 줄도 안 가리킨다).
 *   ⇒ **있는 그대로 찍는다**: 줄이 **생겼거나 사라졌나**(그게 「글자를 건드렸다」다)와
 *     **차례만 바뀌었나**(그건 자리다)는 **다른 축**이다. ⛔한 이름으로 뭉치지 않는다.
 */
export function compare(before, after) {
  const byTool = new Map(before.tools.map((t) => [t.tool, t]));
  return after.tools.map((t) => {
    const b = byTool.get(t.tool);
    if (!b) return { tool: t.tool, verdict: '새 도구', same: false, reordered: false, moved: [] };
    /* ⛔대조군에 박힌 `sha` 를 믿지 않는다 — **원자료(`lines`)에서 다시 센다**.
       (자가 무엇을 세는지 바뀌면 박아 둔 수는 **옛 잣대의 값**이다 · 「측정기 변경」 축). */
    if (shaOf(b.lines) === t.sha) return { tool: t.tool, verdict: '동일', same: true, reordered: false, moved: [] };
    /* 다르면 **어느 줄이 움직였는지** 낸다(⛔「다르다」로 뭉개지 않는다). */
    const gone = b.lines.filter((l) => !t.lines.includes(l));
    const came = t.lines.filter((l) => !b.lines.includes(l));
    const reordered = gone.length === 0 && came.length === 0;
    return {
      tool: t.tool,
      verdict: reordered ? '동일(집합) · 차례 바뀜' : '⛔다르다',
      same: reordered,
      reordered,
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
    /* ★★**핀을 다시 박을 때는 「왜」를 파일 안에 남긴다**(2026-09-27 · `0307`) —
       ⚠️이 파일 이름은 `…-before.json` 이지만 **어느 회차의 「전」인지**는 이름이 안 말한다.
       ⛔그걸 안 적으면 다음 사람은 **골대를 옮긴 사실**을 못 본다(대조군이 조용히 갱신된 꼴이 된다). */
    const why = (process.argv.find((a) => a.startsWith('--why=')) || '--why=').slice(6);
    if (!why) { console.log('  ⛔`--why=…` 없이 핀을 다시 박지 않는다(무엇의 「전」인지 적어라).'); process.exit(2); }
    writeFileSync(BASELINE, `${JSON.stringify({ _핀: why, ...now }, null, 2)}\n`, 'utf8');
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
  const rows = compare(before, now);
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
  const moved = rows.filter((r) => r.reordered);
  console.log('');
  say('★글자 전후 동일(집합)', `${rows.length - bad.length} / ${rows.length}`);
  /* ★**차례 바뀜을 따로 센다** — 「글자를 안 건드렸다」와 「자리를 안 건드렸다」는 다른 주장이다. */
  say('  그중 차례만 바뀐 것', `${moved.length}${moved.length ? ` — ${moved.map((r) => r.tool).join(' · ')}` : ''}`);
  say('완주', `${done} / ${now.rows.length}`);
  console.log('');
  console.log('  ⚠️안 본 것: 배치·색·크기(그게 이 회차가 바꾸는 것이다) · 안 보이는 글자 · 다른 면 ·');
  console.log('     ★**같은 줄이 어느 걸음에 보이나**(되풀이는 글자가 아니라 배치다 · 위 머리 참조).');
  console.log('');
  console.log(bad.length === 0 && done === now.rows.length ? 'PASS' : '⛔FAIL');
  process.exit(bad.length === 0 && done === now.rows.length ? 0 : 1);
}
