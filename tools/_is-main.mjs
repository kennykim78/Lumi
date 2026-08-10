/**
 * `isMain(import.meta.url)` — 이 모듈이 **직접 실행된 진입점인가**를 판정한다.
 *
 * ★왜 문자열 조립(`import.meta.url === \`file:///${argv[1].replace(/\\/g,'/')}\``)이 아닌가.
 *   리포 전역에 그 형태가 16곳 있었고(표기는 셋으로 갈려 있었다), 넷 중 어느 조건에도
 *   걸리면 가드가 **조용히 거짓**이 된다 — 예외도 경고도 없이 CLI 블록이 통째로 안 돈다.
 *   `node tools/x.mjs` 가 **0바이트 출력 + exit 0** 으로 끝나므로 "위반 0" 과 구별되지 않는다.
 *
 *   1. **POSIX 절대경로** — `argv[1]` 이 `/home/u/x.mjs` 라 조립하면 `file:////home/u/x.mjs`
 *      (슬래시 4개)가 된다. 실제 `import.meta.url` 은 `file:///home/u/x.mjs` 다.
 *      → 리눅스·macOS·CI 에서 **한 번도 맞지 않는다.** Windows 라서 지금까지 통과했다.
 *   2. **공백·한글·비ASCII 경로** — `import.meta.url` 은 퍼센트 인코딩(`%20`·`%ED%9A%8C`)인데
 *      조립한 쪽은 원문이다 → 불일치.
 *   3. **심링크** — Node 의 `--preserve-symlinks` 여부에 따라 두 값의 실경로 해석이 갈린다.
 *   4. **드라이브 문자 대소문자** — `C:` 와 `c:` 가 섞이면 문자열 동치가 깨진다.
 *
 *   `pathToFileURL()` 은 1·2·4 를 규격대로 처리한다(인코딩·슬래시 수·드라이브 표기).
 *
 * ⚠️ **이 헬퍼가 못 보는 것:**
 *   · **심링크(3번)는 해결하지 않는다.** `argv[1]` 과 `import.meta.url` 이 서로 다른 경로로
 *     같은 파일을 가리키면(심링크·junction·`fs.realpath` 차이) 여전히 거짓이다.
 *     realpath 를 쓰면 그건 그것대로 다른 오답을 만들어서 **일부러 안 한다**(추측 대신 배제).
 *   · `node --eval`·REPL·stdin 실행처럼 `argv[1]` 이 없는 경우는 **항상 거짓**으로 떨어진다
 *     (직접 실행이 아니라고 본다 — 기존 `process.argv[1] &&` 가드와 같은 판정).
 *   · 래퍼 스크립트(`npm run x` → 다른 파일이 이 모듈을 import)는 정의상 거짓이다. 의도한 동작이다.
 *
 * 선례: `.claude/skills/lumi-qa/golden-lint.mjs` 가 유일하게 `fileURLToPath` 로 옳게 쓰고 있었다.
 *       (그 파일도 이 헬퍼로 통일했다 — 표기가 둘로 남으면 다음 사람이 어느 쪽을 베낄지 모른다.)
 */
import { pathToFileURL } from 'node:url';

/**
 * @param {string} metaUrl 호출부의 `import.meta.url`
 * @returns {boolean} 이 모듈이 `node <this-file>` 로 직접 실행됐는가
 */
export const isMain = (metaUrl) => !!process.argv[1] && metaUrl === pathToFileURL(process.argv[1]).href;
