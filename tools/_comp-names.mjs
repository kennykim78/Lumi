/**
 * **컴프의 데모 이름** — 낱말 쪼개기 · 제품 카피 코퍼스 · 이름 후보 (2026-08-20 · 지시 0058).
 *
 * ★**왜 따로 있나** — `citation-deps` 와 `request-probe` 가 **같은 이름 목록**을 쓰는데,
 *   `request-probe` 에서 `citation-deps` 를 부르면 **순환**이다
 *   (`comp-coverage-matrix` 가 `request-probe` 를 수입한다 → 최상위 `await import` 가 멎는다 · 실측).
 *   ★**두 곳이 같은 목록을 쓰면 목록은 한 곳에 둔다** — `§1-b`(공유 파일) 의 모듈 판본이다.
 *
 * 이름 후보 잣대(**여기가 정본**):
 *   ① 컴프 어딘가에서 **텍스트 노드 한 줄을 통째로** 차지한 **2자 한글**  ★「이름은 한 줄로 선다」
 *   ② 제품 카피 코퍼스(`content/ko/**`·`i18n/ko.json`)에 **토큰으로 없다**
 * ⚠️ **부분 문자열이 아니라 토큰으로 본다** — `소라` 를 부분 문자열로 세면 코퍼스에 57회 잡히는데
 *   토큰으로는 **0**이다(형태소 경계 · 이 저장소에서 반복해 온 결함 유형).
 * ⚠️ **어림이다** — 「이름」이라는 표시가 컴프에 없다. 자리와 희소성으로 미룬 것이다.
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { slice, loadLive } from './comp-artboard-slice.mjs';
import { artboardIds } from './comp-mirror-diff.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

export const NAME_LEN = 2;

/** 낱말 쪼개기 — 한글·영숫자 덩어리만. **코퍼스와 컴프에 같은 함수를 쓴다**(다른 잣대로 비교하지 않는다). */
export function tokenize(text) {
  return String(text).match(/[가-힣]+|[A-Za-z][A-Za-z0-9]*|\d+[가-힣A-Za-z]*/g) || [];
}

const walkJson = (dir, out = []) => {
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walkJson(p, out);
    else if (/\.json$/.test(e.name)) out.push(p);
  }
  return out;
};

/** 제품 카피 코퍼스의 **토큰 집합** — 여기 있으면 흔한 낱말이다. */
export function copyCorpus() {
  const files = [...walkJson(join(ROOT, 'content', 'ko')), join(ROOT, 'i18n', 'ko.json')].filter((p) => existsSync(p));
  const set = new Set();
  for (const f of files) for (const t of tokenize(readFileSync(f, 'utf8'))) set.add(t);
  return { set, files: files.length };
}

/** 한 줄을 통째로 차지한 2자 한글 — 이름의 **자리 조건**(코퍼스 필터 전). */
export function standaloneWords(live = loadLive()) {
  const out = new Set();
  if (!live) return out;
  for (const id of artboardIds(live)) {
    const s = slice(live, id);
    if (!s) continue;
    for (const l of s.lines) { const t = l.trim(); if (t !== id && /^[가-힣]{2}$/.test(t)) out.add(t); }
  }
  return out;
}

/** ★이름 후보 = 자리 조건 ∩ 코퍼스 밖. **못 읽으면 빈 집합**(폴백으로 채우지 않는다). */
export function demoNames(live = loadLive()) {
  const corpus = copyCorpus().set;
  return new Set([...standaloneWords(live)].filter((t) => !corpus.has(t)));
}
