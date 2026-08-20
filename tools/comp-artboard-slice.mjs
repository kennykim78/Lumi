/**
 * **아트보드 구간 자르기** — 컴프 원문에서 한 아트보드의 텍스트 노드만 뽑는다 (2026-08-20 · 지시 0056 조건 4).
 *
 * ★**왜** — `0055 §A-3` 이 `13k`·`14h`·`14j` 를 뽑을 때 **뒤쪽이 다음 그룹의 머리말로 샜다.**
 *   그때 쓴 규칙은 「다음 `<span id="…">` 배지까지」 하나였고, 아트보드가 **그룹의 마지막**이면
 *   다음 배지가 **다음 그룹 안**에 있어서 머리말 세 줄이 딸려 왔다. **조용한 오염원**이다 —
 *   결과가 나오고, 문법도 맞고, **남의 그룹 문장이 이 아트보드의 자료로 인용된다.**
 *
 * ★**끊는 규칙은 셋이다**(먼저 오는 것에서 끊는다):
 *   ① 다음 **아트보드 주석** `    <!-- 14b … -->`(들여쓰기 4칸 = 최상위) — 원문이 실제로 그렇게 생겼다
 *   ② `</section>` — **그룹의 끝**. ★이게 없어서 샜다
 *   ③ 다음 **배지 span** `<span id="14b" …>` — ①②가 없는 판본을 위한 보루
 *
 * ★**그리고 끊은 근거를 산출물에 적는다**(`endedBy`) — 「어디서 끊었나」가 안 적히면
 *   다음 사람이 또 「왜 여기까지지?」를 묻는다. **경계 표시를 산출물에 고정하라**가 조건이었다.
 *
 * ⚠️ **이 도구가 못 보는 것**: 태그를 지우고 텍스트만 남기는 어림이다(파서가 아니다) —
 *   `<style>`·`<script>` 안의 글자는 원문에 없으므로 안 다룬다. 속성값(alt·title)은 **안 본다**.
 *
 *   node tools/comp-artboard-slice.mjs 14a 14b 14c 14g
 */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const LIVE_PATH = '_comp-import/live-Yeona-Redesign.dc.html';

export function loadLive() {
  const p = join(ROOT, LIVE_PATH);
  return existsSync(p) ? readFileSync(p, 'utf8') : null;
}

/** 끊은 근거 — **산출물에 남는다**(조건 4: 경계 표시 고정). */
export const ENDED_BY = Object.freeze({
  NEXT_COMMENT: '다음 아트보드 주석',
  SECTION_END: '그룹 끝(</section>)',
  NEXT_BADGE: '다음 배지 span',
  EOF: '문서 끝',
});

/**
 * 한 아트보드의 구간을 자른다.
 * @returns {{id:string, html:string, lines:string[], endedBy:string, leaked:string[]}|null}
 */
export function slice(live, id) {
  const badge = `<span id="${id}"`;
  const start = live.indexOf(badge);
  if (start < 0) return null;
  // 배지 앞의 아트보드 주석부터 시작한다 — 주석에 제목이 있어 자료가 된다.
  const head = live.slice(0, start);
  const cm = head.match(new RegExp(`[ \\t]{0,6}<!--\\s*${id}\\b[^>]*-->[\\s\\S]*$`));
  const from = cm ? head.length - cm[0].length : start;
  const rest = live.slice(from);
  const selfAt = rest.indexOf(badge);      // 주석부터 시작하므로 자기 배지 위치를 다시 잡는다
  const body = rest.slice(selfAt + badge.length);   // 자기 배지는 경계 후보에서 뺀다

  const cands = [
    { at: body.search(/\n[ \t]{0,6}<!--\s*\d+[a-z][\w-]*\s/), by: ENDED_BY.NEXT_COMMENT },
    { at: body.indexOf('</section>'), by: ENDED_BY.SECTION_END },
    { at: body.search(/<span id="\d+[a-z][\w-]*"/), by: ENDED_BY.NEXT_BADGE },
  ].filter((c) => c.at >= 0).sort((a, b) => a.at - b.at);
  const cut = cands[0];
  const html = cut ? rest.slice(0, selfAt + badge.length + cut.at) : rest;

  const lines = html.replace(/<[^>]*>/g, '\n').split('\n').map((s) => s.trim()).filter(Boolean);
  // ★자기 검사 — 잘라 낸 구간 안에 **다른 아트보드 배지나 그룹 경계**가 남아 있으면 그것이 누수다.
  const leaked = [];
  const others = html.match(/<span id="(\d+[a-z][\w-]*)"/g) || [];
  for (const o of others) { const m = o.match(/id="([^"]+)"/); if (m && m[1] !== id) leaked.push(`배지 ${m[1]}`); }
  if (html.includes('</section>') || /<section\b/.test(html)) leaked.push('그룹 경계');
  return { id, html, lines, endedBy: cut ? cut.by : ENDED_BY.EOF, leaked };
}

if (isMain(import.meta.url)) {
  const live = loadLive();
  if (!live) { console.log(`SKIP — ${LIVE_PATH} 부재`); process.exit(0); }
  const ids = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (!ids.length) { console.log('사용: node tools/comp-artboard-slice.mjs 14a 14b …'); process.exit(2); }
  let bad = 0;
  for (const id of ids) {
    const s = slice(live, id);
    if (!s) { console.log(`\n=== ${id} — **원문에 없다**`); bad += 1; continue; }
    console.log(`\n=== ${id} · 텍스트 노드 ${s.lines.length} · 끊은 자리 = **${s.endedBy}**`
      + ` · 누수 ${s.leaked.length ? `**${s.leaked.join(', ')}**` : 0} ===`);
    s.lines.forEach((l, i) => console.log(`  ${String(i).padStart(2)} ${l}`));
    if (s.leaked.length) bad += 1;
  }
  console.log(`\n  ★끊은 근거를 매 구간에 적는다 — 「어디까지 봤나」가 안 적힌 인용은 범위 없는 주장이다.`);
  process.exit(bad ? 1 : 0);
}
