#!/usr/bin/env node
/**
 * 0301 ① — ★**재임포트한 캔버스의 글자 차가 「쉬운 말 바꿈표」뿐인가**(`0301 §2-1`).
 *
 * ★**무엇을 대나**: 두 `.dc.html` 의 **텍스트 노드**(태그 밖 글자)를 **다중집합**으로 댄다.
 *   ⛔줄 단위 diff 가 아니다 — 디자인이 **스타일 650곳**을 바꿨으니 줄은 거의 다 움직인다.
 *   ⇒ 「무슨 **글자**가 사라졌고 무슨 글자가 생겼나」만 남긴다.
 *
 * ★**왜 다중집합인가**: 같은 글자가 여러 자리에 있다(걸음 표시 「걸음 2」 등).
 *   집합으로 보면 **개수가 준 것**을 못 본다 ⇒ 개수까지 센다.
 *
 * ⚠️★**이 자가 못 보는 것**: 글자가 **어느 아트보드**에서 움직였나(장 단위는 `comp-reimport` 몫) ·
 *   **스타일**(이 회차가 기대하는 변화라 아예 안 본다) · 자리표시(`{slot}`)의 **뜻** ·
 *   바뀐 글자가 **바꿈표대로인지**(그 판정은 짝짓기까지 하고 사람이 읽는다).
 *
 * ★2026-09-28(`0309 §9-4 (b)`) — **카피 교정 표를 예외 목록으로 읽는다**(`incoming/RC*-copy` · `_comp-incoming.mjs`).
 *   구·신이 표와 같은 글자는 「표가 설명한다」 칸으로 옮겨 **따로 센다**(표의 서술형 줄은 글자로 안 맞아 안 옮겨진다).
 *
 * 실행: node tools/measure/0301-comp-text-diff.mjs <옛.dc.html> <새.dc.html>
 */
import { readFileSync } from 'node:fs';
import { isMain } from '../_is-main.mjs';
// ★카피 교정 예외(`incoming/RC*-copy`)는 잎 모듈 한 곳에서 읽는다(`0309 §9-4 (b)`).
import { copyExceptions, splitByExceptions } from '../_comp-incoming.mjs';

const die = (m) => { throw new Error(`0301-comp-text-diff: ${m}`); };

/**
 * ★**새로 온 아트보드는 「글자가 바뀐 것」이 아니라 「없던 판이 생긴 것」이다**(등재하고 뺀다).
 * ⚠️⛔조용히 빼지 않는다 — 뺀 판 이름과 **뺀 글자 수**를 출력에 찍는다.
 *   감독이 의뢰한 판(`7i` v2 토큰 표 · `7j` 궁합·보드·리포트 표)이라 **기대된 증가**다.
 */
export const NEW_BOARDS = Object.freeze([
  { id: '7i', why: '★감독이 의뢰한 **v2 토큰 표**(오늘 면) — `0299 §1-ⓐ`' },
  { id: '7j', why: '★같은 의뢰의 **궁합·보드·리포트 표** — `C-reply` 7i 판정 7번' },
]);

/** 그 아트보드 덩이를 **괄호 짝**으로 도려낸다(⛔어림하지 않는다). */
export function cutBoard(src, id) {
  const at = src.indexOf(`<div id="${id}"`);
  if (at < 0) return { src, cut: 0 };
  let depth = 0;
  let end = at;
  const tag = /<\/?div\b/g;
  tag.lastIndex = at;
  for (let t = tag.exec(src); t; t = tag.exec(src)) {
    depth += src[t.index + 1] === '/' ? -1 : 1;
    if (depth === 0) { end = t.index + 6; break; }
  }
  if (end === at) die(`아트보드 \`${id}\` 의 닫는 자리를 못 찾았다`);
  return { src: src.slice(0, at) + src.slice(end), cut: end - at };
}

/** 태그 밖 글자 — 빈 것·공백뿐인 것은 글자가 아니다. */
export function textNodes(src) {
  const out = [];
  /* `>` 와 `<` 사이. ⛔`<script>`·`<style>` 안은 글자가 아니다 — 이 컴프엔 없지만 막아 둔다. */
  const stripped = String(src)
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '');
  for (const m of stripped.matchAll(/>([^<]+)</g)) {
    const s = m[1].replace(/\s+/g, ' ').trim();
    if (s) out.push(s);
  }
  return out;
}

/** 다중집합 차 — `{gone, came}`(개수까지). */
export function diff(before, after) {
  const count = (xs) => xs.reduce((m, s) => m.set(s, (m.get(s) || 0) + 1), new Map());
  const b = count(before);
  const a = count(after);
  const gone = [];
  const came = [];
  for (const [s, n] of b) {
    const k = a.get(s) || 0;
    if (n > k) gone.push({ text: s, n: n - k });
  }
  for (const [s, n] of a) {
    const k = b.get(s) || 0;
    if (n > k) came.push({ text: s, n: n - k });
  }
  return { gone, came, beforeN: before.length, afterN: after.length };
}

if (isMain(import.meta.url)) {
  const [oldPath, newPath] = process.argv.slice(2);
  if (!oldPath || !newPath) die('옛 파일과 새 파일 둘을 줘야 한다');
  let after = readFileSync(newPath, 'utf8');
  const wholeAfter = textNodes(after).length;
  for (const b of NEW_BOARDS) after = cutBoard(after, b.id).src;
  const d0 = diff(textNodes(readFileSync(oldPath, 'utf8')), textNodes(after));
  /* ★★**카피 교정 예외**(2026-09-28 · `0309 §9-4 (b)`) — 코드가 문구를 바꿨고 정본을 못 다시 써서
   *   `incoming/RC*-copy` 교정 표가 「구 → 신」을 든다. 사라진 글자가 **구**와 같거나 생긴 글자가 **신**과 같으면
   *   그 줄은 **표가 설명한다** — ⛔지우지 않고 **따로 세어** 찍는다(예외는 세고 적는다). */
  const ex = copyExceptions();
  const sp = splitByExceptions(d0, ex.rows);
  const d = { ...d0, gone: sp.gone, came: sp.came };
  const say = (k, v) => console.log(`${String(k).padEnd(26)} ${v}`);
  say('카피 교정 예외(읽음)', `${ex.rows.length}(copy 파일 ${ex.files}${ex.missing.length ? ` · ⛔없음 ${ex.missing.join(', ')}` : ''})`);
  say('  예외가 설명한 글자', `사라짐 ${sp.goneExcepted.length} · 생김 ${sp.cameExcepted.length}`);
  for (const g of sp.goneExcepted) console.log(`   · − ${g.text.slice(0, 80)} (교정 표 구)`);
  for (const c of sp.cameExcepted) console.log(`   · + ${c.text.slice(0, 80)} (교정 표 신)`);
  console.log('');
  say('새 판(등재·뺀다)', NEW_BOARDS.map((b) => b.id).join(' · '));
  say('  그 판의 글자', `${wholeAfter - d.afterN}`);
  for (const b of NEW_BOARDS) console.log(`   · \`${b.id}\` — ${b.why}`);
  console.log('');
  say('텍스트 노드(전 · 후)', `${d.beforeN} · ${d.afterN}`);
  say('★사라진 글자', d.gone.length);
  say('★생긴 글자', d.came.length);
  console.log('');
  console.log('  | 방향 | 수 | 글자 |');
  console.log('  |---|---|---|');
  for (const g of d.gone) console.log(`  | − | ${g.n} | ${g.text.slice(0, 90)} |`);
  for (const c of d.came) console.log(`  | + | ${c.n} | ${c.text.slice(0, 90)} |`);
  console.log('');
  console.log('  ⚠️안 본 것: 어느 아트보드에서 움직였나 · 스타일 · 바뀐 글자가 **바꿈표대로인지**(사람이 읽는다).');
}
