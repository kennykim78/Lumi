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
let _corpus = null;
export function copyCorpus() {
  if (_corpus) return _corpus;   // ★프로세스 안에서 코퍼스는 안 바뀐다(게이트 시간 · citation-deps 주석 참조)
  const files = [...walkJson(join(ROOT, 'content', 'ko')), join(ROOT, 'i18n', 'ko.json')].filter((p) => existsSync(p));
  const set = new Set();
  for (const f of files) for (const t of tokenize(readFileSync(f, 'utf8'))) set.add(t);
  _corpus = { set, files: files.length };
  return _corpus;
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

/**
 * ★**좁힌 판 — 사람 이름**(2026-08-20 · 지시 0060 조건 1ⓒ 를 재려다 필요해졌다).
 *
 * `demoNames` 는 「한 줄로 선 2자 + 코퍼스 밖」이라 **`빨강`·`수국`·`가을`(13k 취향 옵션 칩)까지** 들어온다.
 * 어림이라고 적어 뒀지만, 「이름만 있는 장」을 세는 데 쓰면 **수가 부풀어 결론이 흐려진다.**
 *
 * ★**로스터의 자리 규칙을 쓴다** — 컴프는 아바타를 **이니셜 1자 + 이름** 두 노드로 그린다
 * (`예`/`예나` · `민`/`민수` · `한`/`한여름 불꽃`). **직전 노드가 그 첫 글자와 같은 1자**면 사람 이름으로 본다.
 * ⚠️ 여전히 어림이다 — 컴프에 「이름」 표시는 없다. 다만 **자리가 두 겹**이라 옵션 칩과는 갈린다.
 */
export function personNames(live = loadLive()) {
  const out = new Set();
  if (!live) return out;
  const corpus = copyCorpus().set;
  for (const id of artboardIds(live)) {
    const s = slice(live, id);
    if (!s) continue;
    const ls = s.lines.filter((l) => l !== id).map((l) => l.trim());
    for (let i = 1; i < ls.length; i += 1) {
      const init = ls[i - 1], full = ls[i];
      if (!/^[가-힣]$/.test(init) || full.length < NAME_LEN || full[0] !== init) continue;
      // ★자리만으로는 모자랐다 — `친`/`친구` · `생`/`생년월일` · `민`/`민수님의 오늘` 이 우연히 걸렸다.
      //   **이름의 모든 낱말이 제품 카피 코퍼스 밖**이어야 한다(흔한 낱말이 섞이면 이름이 아니다).
      const toks = tokenize(full);
      if (toks.length && toks.every((t) => !corpus.has(t))) out.add(full);
    }
  }
  return out;
}
