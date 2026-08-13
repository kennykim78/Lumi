/**
 * **경로·파일명 뮤테이션 공용 픽스처** (2026-08-13 신설 · 지시 `0016` 조건 2).
 *
 * ★왜 — `tools/_is-main.test.mjs:63,72` 에 **공백+한글 경로**와 **ASCII 대조군**이 이미 있었다.
 *   우리는 그 함정을 **이미 만났고 이미 뮤테이션을 썼는데**, `screen-route.test.mjs` 를 새로 만들 때
 *   **안 넣었다** — `/[\w-]+/` 의 `\w` 가 한글을 안 받아 **한글 파일명 뮤테이션이 통과**했다.
 *
 * > **★한 도구에서 배운 뮤테이션이 다음 도구로 안 옮겨간다.**
 * > **뮤테이션은 그 도구의 자산이 아니라 저장소의 자산이다** — 목록으로 빼서 새 검사마다 돌린다.
 *
 * ## 붙일 자리 (규칙)
 *
 * **경로 문자열·파일명을 「해석」하는 검사에 붙인다.** 판정 기준 하나 —
 * **그 코드에 문자 클래스(`\w`·`[a-z]`…)나 구분자 가정(`/`·`\`)이 있는가.**
 * 있으면 붙인다. 없으면(경로를 **통째로 넘기기만** 하면) 대상 아니다.
 *
 * ```js
 * import { PATH_CASES, assertCharClassAgnostic } from './_path-fixtures.mjs';
 * assertCharClassAgnostic((name) => myGlob.test(name));   // 전 케이스에 같은 판정이 나오는가
 * ```
 *
 * ⚠️ **이 픽스처가 보는 것과 안 보는 것**:
 *   본다   문자 종류(한글·공백·유니코드·대문자)에 따라 **판정이 갈리는가**.
 *   안 본다 ① 실제 파일시스템 동작(그건 `_is-main.test.mjs` 의 실프로세스 픽스처)
 *          ② 경로 **길이** 한계 ③ 플랫폼별 구분자(그건 아래 `SEP_CASES`)
 */

/** 파일명 케이스 — **같은 모양의 이름은 같은 판정을 받아야 한다**(문자 종류만 다르다). */
export const PATH_CASES = [
  { name: 'ascii', file: 'room-ritual-wait.js', why: '대조군 — 지금 실제로 쓰는 형태' },
  { name: 'hangul', file: '없는화면.js', why: '★한글 — `\\w` 가 안 받는다(실사고)' },
  { name: 'space', file: 'room ritual wait.js', why: '공백 — `_is-main` 이 겪은 그 형태' },
  { name: 'mixed', file: '리추얼-wait.js', why: '한글+ASCII 혼합' },
  { name: 'upper', file: 'RoomRitualWait.js', why: '대문자 — `[a-z]` 가정 탐지' },
  { name: 'digit', file: 'room2.js', why: '숫자 포함' },
  { name: 'unicode', file: 'café.js', why: '비ASCII 라틴 — 한글만 막고 끝내지 않게' },
];

/** 구분자 케이스 — **백슬래시를 도구 체인에 넣지 않는다**(§6 조항)를 검사 쪽에서 확인. */
export const SEP_CASES = [
  { name: 'posix', path: 'web/screens/a.js' },
  { name: 'win', path: 'web' + String.fromCharCode(92) + 'screens' + String.fromCharCode(92) + 'a.js' },
  { name: 'unc', path: '//host/share/a.js' },
];

/**
 * `predicate` 가 **문자 종류에 무관**한가. 전 케이스가 같은 판정이어야 한다.
 * @param {(file:string)=>boolean} predicate 파일명 하나를 받아 참/거짓
 * @param {object} assert node:assert/strict
 * @param {string} [label]
 */
export function assertCharClassAgnostic(predicate, assert, label = 'glob') {
  const got = PATH_CASES.map((c) => ({ ...c, ok: !!predicate(c.file) }));
  const kinds = new Set(got.map((g) => g.ok));
  assert.equal(kinds.size, 1,
    `${label} 이 문자 종류에 따라 갈린다 — 그 전제 밖 파일은 「없는 것」이 된다(표 ㉔): `
    + got.map((g) => `${g.name}=${g.ok}`).join(' '));
  return got;
}

/** 등재된 케이스 수 — 검사가 「대상 N」을 찍을 때 쓴다. */
export const CASE_COUNT = PATH_CASES.length;

/**
 * **디렉터리 이름 케이스** — `_is-main.test.mjs` 가 자체 보유하던 것을 **여기로 이관**했다
 * (지시 `0020` 조건 5). 그쪽은 **실프로세스 픽스처**(임시 디렉터리를 실제로 만들고 `node` 로 실행)라
 * 이 파일은 **이름만** 들고 있고 생성은 소비자가 한다 — 이 파일은 `node:fs` 를 안 쓴다(순수 목록).
 *
 * ⚠️ `PATH_CASES`(파일명)와 **다른 축**이다: 이건 **경로 중간 디렉터리**의 이름이고,
 *   실패 방식도 다르다 — 파일명은 **글롭이 못 집고**, 디렉터리는 **경로 조립이 깨진다**
 *   (`file:///` 조립에서 공백·한글이 인코딩되는 자리).
 */
export const DIR_CASES = [
  { name: 'ascii', dir: null, why: '대조군 — 임시 디렉터리 기본(ASCII)' },
  { name: 'hangul-space', dir: '공백 있는 한글 경로', why: '★`_is-main` 이 겪은 그 형태(옛 문자열 가드가 침묵)' },
];

/** 디렉터리 케이스 수. */
export const DIR_CASE_COUNT = DIR_CASES.length;
