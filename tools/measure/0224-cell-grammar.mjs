/**
 * 0224 조건 2-b — ★★**칸 문법 잠금**: 09장 §2·§2-d 의 `조건 축(갈래)` 칸은 **`= **N**` 으로 끝난다**.
 *
 * ★**왜 이 자가 필요한가** — `0222` 도착본이 총계 뒤에 꼬리말을 붙였고, 그 한 줄이 **자 둘을 동시에 깨뜨렸다**:
 *   `declaredOf`(마지막 굵은 수)는 **94 를 5 로**, `declaredN`(칸 끝 `= **N**`)은 **`null`** 로 읽어
 *   걸음이 **232 → 113** 으로 주저앉았다. ⛔조용히, 예외 없이.
 *   ⇒ 감독이 규율로 올렸다: ★**기계가 읽는 칸에는 꾸밈을 넣지 않는다 — 주석은 칸 밖에.**
 *   이 자가 **그 규율을 기계가 들게** 한다(다음 발주가 또 붙이면 여기서 빨개진다).
 *
 * ★**무엇을 보나**: 칸을 오른쪽부터 훑어 **마지막 비공백이 `**N**` 인가**.
 *   ⇒ 등호 뒤 꼬리말(`★… 66 → 94(…)`)이 있으면 **빨갛다**.
 * ⚠️★**안 보는 것**: 칸 **안**의 꾸밈(`**5**` 같은 중간 강조는 허용 — 총계만 끝에 서면 된다) ·
 *   비고 칸(주석은 거기로 가라는 것이 규율이다) · 다른 장의 표.
 *
 * ⛔09장 안 고친다 — **센다**.
 *
 * 실행: node tools/measure/0224-cell-grammar.mjs
 */
import { readFileSync } from 'node:fs';
import { declarations, CHAPTER } from './0220-branch-audit.mjs';
import { isMain } from '../_is-main.mjs';

/** 칸이 문법을 지키나 — **마지막 비공백 토큰이 `= **N**`** 인가. */
export const CELL_TAIL_RE = /=\s*\*\*(\d+)\*\*\s*$/;
export const obeys = (cell) => CELL_TAIL_RE.test(String(cell).trim());

/** 어긋난 칸 — **꼬리말이 붙은 자리**. */
export function offenders(decls = declarations()) {
  return decls
    .filter((d) => !obeys(d.axis))
    .map((d) => ({
      where: d.where,
      slots: d.slots,
      axis: String(d.axis).trim(),
      tail: String(d.axis).trim().replace(/^[\s\S]*?=\s*\*\*\d+\*\*/, '').trim(),
    }));
}

if (isMain(import.meta.url)) {
  const decls = declarations();
  const bad = offenders(decls);
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  say('훑은 칸', decls.length);
  say('문법 지킴', decls.length - bad.length);
  say('★어긋난 칸', bad.length);
  console.log('');
  if (bad.length) {
    console.log('| 어디 | 슬롯 | ★등호 뒤에 붙은 꼬리말 |');
    console.log('|---|---|---|');
    for (const b of bad) {
      console.log(`| ${b.where} | ${b.slots.map((s) => `\`{${s}}\``).join(' ')} | ${b.tail.slice(0, 120) || '(총계가 아예 없다)'} |`);
    }
    console.log('');
    console.log('⇒ ⛔**주석은 비고 칸으로 옮겨라**(09장 §2 규율 · `0224 §0-①`).');
  } else {
    console.log('  ★**어긋난 칸 0** — 모든 조건 축 칸이 `= **N**` 으로 끝난다.');
  }
  console.log('');
  console.log(`⚠️ 안 본 것: 칸 **안**의 중간 강조(허용) · **비고 칸**(주석이 가야 할 곳) · 다른 장의 표.`);
  console.log(`   정본: ${CHAPTER.split(/[\\/]/).pop()}`);
  console.log('');
  console.log(bad.length ? 'FAIL' : 'PASS');
  process.exit(bad.length ? 1 : 0);
}
