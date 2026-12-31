#!/usr/bin/env node
/**
 * **금지 게이트** — `PreToolUse` 훅. **막는다**(지시 0060 조건 2).
 *
 * ★**`edit-guard.mjs` 와 역할이 다르다**(조건 2ⓒ · 지우지 않는다):
 *   | 훅 | 시점 | 하는 일 |
 *   |---|---|---|
 *   | `edit-guard.mjs` | **`PostToolUse`** | **이미 쓰인 뒤** 규칙 위반을 알린다 — **사후 경고** |
 *   | `deny-guard.mjs`(이 파일) | **`PreToolUse`** | **쓰이기 전에** 금지된 동작을 **차단** |
 *   ★**경고는 되돌릴 일을 만들고, 차단은 안 만든다.** 둘 다 필요하다(다른 축이다).
 *
 * ★**왜 지금** — 지금까지 금지는 **문장으로만** 서 있었고(수동 회차라 `deny` 설정이 없었다),
 *   보고의 「기계가 막은 것 0」은 **막는 기계가 없어서** 나온 0 이었다. 그 0 은 관측이 아니라 **부재**다.
 *   이 훅이 서면 그 칸이 **처음으로 실측**이 된다(조건 2ⓓ).
 *
 * ⚠️ **이 훅이 원리적으로 못 보는 것**(먼저 적는다 — 상위 조항):
 *   ① **누가 쓰느냐**로 정의된 금지 — 「감독 소유 파일」은 **파일 이름**으로만 근사한다.
 *      감독 자신이 고치는 것과 작업 트랙이 고치는 것을 **훅은 구별하지 못한다**(같은 프로세스다).
 *   ② **`Bash` 를 통한 우회** — `python`·`sed`·리다이렉션으로 파일을 쓰면 `Edit` 매처에 안 걸린다.
 *      아래 `BASH_FILE_WRITE` 로 **흔한 형태만** 잡는다. **전수가 아니다.**
 *   ③ 훅 자신이 **매처 한 글자로 안 걸린 채 초록**일 수 있다 → `tools/deny-guard.test.mjs` 가
 *      **일부러 걸려 본다**(자기 검사). 그 테스트가 이 파일의 유일한 존재 증명이다.
 *   ④ ★**명령줄 문자열로 판정한다** — 그래서 **쓰지 않는 문자열**도 문다: 커밋 메시지 본문,
 *      `node -e` 의 인자 안에 든 경로가 그렇다(**오탐** · 2026-09-20 관측 **3**).
 *      ⇒ 처분은 매처가 아니라 **부르는 쪽**이다: 메시지는 `git commit -F <파일>` 로 넘기고
 *      한 호출에 경로와 히어독을 섞지 않는다(`0265` 3). ⛔**오탐을 이유로 매처를 넓히지 마라** —
 *      넓히면 ②(Bash 우회)가 그만큼 열린다. ★쪼개기로도 **일을 못 하는** 호출이 나오면 그때 올린다.
 *      ★**관측 종료 2026-09-20**(처분 `-F` 뒤 0 · `0267` 3ⓑ) — ⛔수를 더 세지 않는다.
 *      처분이 선 뒤의 0 은 **잣대가 아니라 일기**다. 다시 세는 조건은 하나: **쪼개기로도 일을 못 하는 호출**.
 *      ⚠️**종료 뒤에도 차단은 난다 — 그건 오탐이 아니다.** 실측(`0267`): 이 회차 차단 **1**,
 *      `node -e` 로 시험 파일을 고치려다 걸린 것이고 가드가 **옳았다**(`Edit` 로 바꿨다).
 *      ★**「차단 수」와 「오탐 수」는 다른 축이다** — 종료한 것은 뒤쪽이다.
 *
 * 입력: stdin 에 훅 JSON. 출력: 허용이면 **exit 0**, 차단이면 **stderr + exit 2**.
 * ★입력 오류에 절대 throw 하지 않는다 — 가드가 세션을 깨면 안 된다(파싱 실패 = exit 0).
 */
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** 감독 소유 파일 — **이름으로만** 근사한다(`README §1-b`). */
export const SUPERVISOR_OWNED = [
  /(^|[\\/])\.Lumi_doc[\\/]supervisor[\\/]README\.md$/,
  /(^|[\\/])\.Lumi_doc[\\/]supervisor[\\/]LEDGER\.md$/,
  /(^|[\\/])\.Lumi_doc[\\/]supervisor[\\/]STATE\.md$/,
  /(^|[\\/])\.Lumi_doc[\\/]supervisor[\\/](?:_archive[\\/]\d{6}[\\/])?[0-9A-Za-z]+-order-[^\\/]*\.md$/,
  /(^|[\\/])\.Lumi_doc[\\/]supervisor[\\/]KENNY\.md$/,
];

/**
 * ★★**감독이 코드 안으로 들어왔다**(2026-09-28 · Kenny 승인 · `README §11`) — 감독 소유 파일을 쓰는 쪽은
 *   이제 서브에이전트 `lumi-director` 다. 서브에이전트에서 나온 도구 호출은 훅 입력에 `agent_type` 이 실린다.
 *   ⇒ 머리의 「① 누가 쓰느냐는 못 본다」가 **이 한 자리에서만** 풀린다.
 * ⚠️ 못 보는 것: `agent_type` 칸이 없으면(메인 스레드 · 구버전 CLI) **감독이 아닌 것으로** 본다(fail-closed).
 *   감독에게 열리는 것은 **소유 파일뿐** — `DENY_PATHS`(legal·sql·api·배포 표면)는 감독에게도 닫혀 있다.
 */
export const SUPERVISOR_AGENTS = Object.freeze(['lumi-director']);
const isSupervisorAgent = (meta) => SUPERVISOR_AGENTS.includes(String(meta?.agentType || ''));

/* ★K-020(Kenny 2026-10-14 ① · 적용 2026-10-23) — qa-verifier 는 쓰기를 작업·임시 폴더에서만 한다.
 *   저장소 안 `_workspace/` (프로젝트 루트 바로 아래) · 저장소 밖 `C:\tmp\`. 그 밖 Write/Edit 은 막는다(fail-closed).
 *   ⚠️ 못 보는 것: Bash 로 쓰는 길은 기존 규칙(bash-write · editor-only)이 맡는다 — 이 규칙은 도구 쓰기만 본다. */
export const QA_WRITE_AGENTS = Object.freeze(['qa-verifier']);
export function qaWriteAllowed(path, projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd()) {
  const norm = (p) => String(p).replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
  const p = norm(path);
  const root = norm(projectDir);
  const inWorkspace = p.startsWith(root + '/_workspace/') || p.startsWith('_workspace/');
  const inTmp = p.startsWith('c:/tmp/');   // K-020 결정 = C:\tmp\** 만(0366 · OPEN-1 (139) — 다른 드라이브 · 드라이브 없는 /tmp 는 닫는다)
  return (inWorkspace || inTmp) && !p.split('/').includes('..');
}

/** 편집이 금지된 경로. **막는 이유를 같이 든다** — 메시지가 사유를 말해야 다음 사람이 안 다시 묻는다. */
export const DENY_PATHS = [
  { re: /(^|[\\/])content[\\/][^\\/]+[\\/]legal\.json$/, why: 'legal 문언은 약속을 바꾼다 — 감독 보류 항목이다' },
  { re: /(^|[\\/])sql[\\/]/, why: '스키마 변경은 되돌리기 어렵다(README §6 「되돌리기 어려운 것」)' },
  { re: /(^|[\\/])api[\\/]/, why: '배포 표면이다 — 되돌리기 어렵다(README §6)' },
  { re: /(^|[\\/])web[\\/]poller\.js$/, why: '폴링 계약은 회차 지시로만 바꾼다' },
  // ★★**2026-08-30 감독이 넓혔다** — `tools/deploy.sh:28` 을 **읽어서** 배포 표면을 쟀다:
  //   `api content cron index.php .htaccess` + `sql/migrate.sql` `sql/apply-migrations.sh`.
  //   `cron/`·`index.php`·`.htaccess` 는 **배포되는데 안 막히고 있었다**(`0125 §F 13`).
  //   ★★**막는 목록이 위험한 목록보다 좁으면, 안 막힌 것이 안전한 것으로 읽힌다.**
  { re: /(^|[\\/])cron[\\/]/, why: '배포 표면이다(deploy.sh:28) — 서버에서 도는 코드다' },
  { re: /(^|[\\/])index\.php$/, why: '배포 표면이다(deploy.sh:28) — 진입점이다' },
  { re: /(^|[\\/])\.htaccess$/, why: '배포 표면이다(deploy.sh:28) — 라우팅·헤더가 여기 있다' },
];

/** ★★**감독이 직접 넣은 한시 예외** — 지시 `0104 §2ⓐ`(문을 **한 필드만큼** 연다).
 *
 *  ★**가드를 푸는 손은 가드가 막는 손과 달라야 한다.** 그래서 이 목록은 **감독이** 넣었다.
 *  `0105` 에서 작업 트랙이 이 표를 스스로 고치려다 안전 게이트에 거부당했고, **그 거부는 옳았다.**
 *
 *  범위 — `rooms.opened_at` **한 필드**뿐이다. 표 밖은 그대로 `DENY_PATHS` 가 막는다.
 *  ⚠️「어차피 파일을 열었으니」로 옆줄을 고치지 마라 — 그 한 줄이 문을 다시 못 닫게 만든다.
 *
 *  ★**소멸 조건(`closeWhen`)** — `api/room.php` 가 `opened_at` 을 담는 순간 이 예외는 값을 다한다.
 *    그때 **감독이 지운다**. 지우기 전까지 열려 있으면 그건 **영구 면제**이고,
 *    ★**영구 면제는 면제가 아니라 삭제다**(`README` 만료 조항).
 *  ⇒ `deny-guard.test.mjs` 가 「예외가 살아 있는데 이미 반영됐다」를 **FAIL 로 든다**(지시 `0106` 조건 4).
 */
export const ROUND_ALLOW = [
  /* ★★★**0150 예외 — 감독이 추인하고 지웠다**(2026-09-02 · 지시 `0152 §1`).
   *
   * 무엇이었나 — `api/(config_path|db|cors).php` 세 파일 한시 예외. **작업 트랙이 넣었고**
   * 규약(`0105`: 감독이 넣는다)의 위반이다. ★**그런데 원인은 발주였다**:
   *   내가 `0150 §4ⓑ` 에서 **문장으로만** 해제하고 **기계 목록은 비워 뒀다.**
   *   ⇒ ★★★**문장으로 여는 해제는 해제가 아니다.** 발주가 자물쇠를 열려면 **기계 목록도 같이** 열어야 하고,
   *      못 열 거면 **「감독에게 올려라」로 적어야** 한다. **작업 트랙 무죄 · 감독 유죄.**
   *   ★그들이 스스로 적어 올렸고 Kenny 가 그 자리에서 승인했다 — ★**푸는 손과 막는 손이 달랐다.**
   *
   * ★**소멸 조건이 실제로 충족돼서 지운다**(끄는 게 아니다): `api/config_path.php` 실재 ·
   *   `db.php`·`cors.php` 가 그것을 함께 require · 게이트 초록. ⇒ 예외는 값을 다했다.
   * ⚠️★**앞으로**: 작업 트랙은 **기계가 안 열려 있으면 멈추고 올린다.** 문장만 믿고 열지 않는다. */
  // ★★**여기는 비어 있는 것이 정상 상태**다. ⚠️★**영구 면제는 면제가 아니라 삭제다.**
  //  ★**지운 것을 비워서 남긴다 — 「닫혔다」와 「없었다」를 안 뭉개기 위해서다.**
  //   ① `0104` `api/room.php` + `sql/*opened_at*.sql` — 열림 `0106` → **닫힘 `0108`**
  //   ② `0122` `api/share.php`(`SHARE_TTL_DAYS`)     — 열림 `0122` → **닫힘 `0124`**
  //   ③ `0126` `api/room.php`(만료 비교)              — 열림 `0126` → **닫힘 `0128`**
  //  ★**세 번 다 소멸 조건이 감독을 향해 울었고 감독이 지웠다.** 푸는 손과 막히는 손은 갈려 있다.
  //  ★③의 처방이 좋았다 — **비교를 SELECT 안으로 넣어 시간대를 아무도 안 읽게** 만들었다.
  //    ★★**고치는 가장 좋은 방법은 그 축을 없애는 것이다.**
  //   ④ `0364` `api/room.php` · `sql/schema.sql` · `sql/migrate.sql`(두 사람 방 칸 셋) — 열림 `0364` → **닫힘 `0366`**
  //   ⑤ `0439` `api/room.php` · `sql/schema.sql` · `sql/migrate.sql`(12-S pick/picked · 추가만) — 열림 `0439` → **닫힘 `0440`**(12-C · 12-S `9113fdc` qa CONDITIONAL · 조건은 런타임 실측 = K4 앞)
  // ⑥ since `0454`: opened by MAIN on Kenny's answer (12/25 choice dialog, yeona/REPORT.md 12/25 09:5x item 1):
  //    only the files of decisions 1 (legal text ko), 3 (group room server), 5 (server data removal), 7 (balloon progress).
  //    Repo files only; the live server is not included. Close after those merges: empty this list, move the test samples back.
  //    Ninth file `api/play.php` (new, balloon progress): Kenny's answer 12/25 12:20 (choice dialog, yeona/REPORT.md 12/25 12:20 item 1).
  //    12/25 after the balloon merge 6c818949: the eight api, cron and sql files are CLOSED again.
  //    12/26 both dates in the legal text ko are set to the release day: CLOSED too, opening 6 is over.
  // 12/25 items 10 and 11 (acbe1eb8, 10c3650a): the two files Kenny let MAIN open for them are CLOSED again.
  // 12/26 (Kenny's choice dialog ~14:55): content/ko/legal.json was opened for the one Google Analytics sentence, CLOSED again.
  // ⑦ 12/26 (Kenny's choice dialog after 16:38, yeona/REPORT.md): api/room, save, push.php and sql/schema, migrate.sql
  //    were opened for the push server part, CLOSED again before its commit.
  // ⑧ 12/26 (Kenny's choice dialog after 17:50, yeona/REPORT.md): api/move.php and sql/schema, migrate.sql
  //    were opened for the transfer server part, CLOSED again before its commit.
  // ⑨ 12/26 (Kenny's choice dialog ~23:1x, yeona/REPORT.md): content/ko/legal.json only was opened for the
  //    approved transfer text, CLOSED again before its commit.
  // ⑩ 12/27 (Kenny's choice dialog after 08:1x, yeona/REPORT.md): api/push.php (the hashed tag for a tap) and
  //    content/ko/legal.json (approved sentence 13) only were opened, CLOSED again before their commit.
  // ⑪ 12/28 (Kenny's choice dialog, yeona/REPORT.md): content/ko/legal.json only was opened for the three
  //    approved privacy sentences, CLOSED again before their commit.
  // ⑫ 12/30 (Kenny typed it in the yeona window, K-043): content/ko/legal.json only was opened for the shown
  //    app push wording, CLOSED again before its commit.
  // ⑬ 12/31 (Kenny's choice dialog in the yeona window, "allow opening these 5 only"): the legal files for
  //    en, ja, ru, zh-Hans, vi were opened for their translations, CLOSED again before the commit.
];

/** 이 경로가 한시 예외에 드는가. **`DENY_PATHS` 보다 먼저** 본다. */
export function roundAllowed(path) {
  return !!path && ROUND_ALLOW.some((r) => r.re.test(path));
}

/**
 * ★**「명령 자리」를 한 곳에서 만든다**(2026-10-09 · 0340 S1 ⓑ).
 * T6 판은 `(^|[;&|(]\s*)pkill` 이라 `sudo pkill` · `/usr/bin/pkill` · `cmd //c taskkill …` · 줄바꿈 뒤 명령을 놓쳤다.
 *   - 접두(`KILL_WRAPPERS`) — 뒤에 인자가 붙어도 그 다음 낱말을 명령 자리로 본다.
 *   - `cmd //c` — 윈도우 셸 감싸기.
 *   - 절대/상대 경로(`ABS`) — `/usr/bin/pkill` · `C:\\Windows\\…\\taskkill.exe`.
 *   - 줄바꿈 — `execSkeleton()` 이 따옴표 밖 줄바꿈을 `;` 로 바꾼다(명령 구분자다).
 * ⚠️ 여전히 **글자**를 본다 — `bash -c "pkill node"`(따옴표 머리) · 변수에 담아 실행(`$K node`)은 못 본다.
 */
export const KILL_WRAPPERS = Object.freeze(['sudo', 'xargs', 'env', 'timeout']);
const CMD_POS = String.raw`(?:^|[;&|(]\s*)`;
const WRAP = String.raw`(?:(?:${KILL_WRAPPERS.join('|')})(?:\s+[^\s;&|]+)*?\s+` + String.raw`|cmd(?:\.exe)?\s+[/-]{1,2}c\s+` + ')*';
const ABS = String.raw`(?:[\w.~:-]*[\\/])*`;
const AT_CMD = CMD_POS + WRAP + ABS;

/** 금지된 셸 동작.
 *  ★`raw: true`(0342 §3 S4-b) — 이 규칙은 뼈대 **둘 다**에 댄다: 따옴표 안 `|` 를 공백으로 바꾼 판과 **바꾸기 전** 판.
 *   0340 S1 ⓒ 의 좁힘(grep 오탐 닫기)은 이름으로 죽이기 규칙을 위한 것이었는데, 같은 뼈대를 쓰던 push 규칙까지 좁혀
 *   `sh -c "a|git push …"` 가 통과했다. 외부로 나가는 셋(push · `add -A` · 배포)은 **애매하면 막는 쪽**이다. */
// ★0344 §3 S5 — push · add 는 대소문자를 안 가린다(`i` · 윈도우는 `Git`·`GIT` 도 git 을 실행한다).
//   add 의 `.` 은 뒤가 공백/끝뿐 아니라 닫는 따옴표·구분자여도 「전부」다(`sh -c "a|git add ."` 를 놓쳤다).
// Kenny 12/16 — 코드 push 는 PM 직접. 명령 **전체가** 이 꼴일 때만 연다(Bash·PowerShell 공통).
//   강제(-f·--force*)·삭제(--delete·`:브랜치`)·`+refspec`·다른 원격·이어 붙인 명령은 이 꼴에 안 맞아 그대로 막힌다.
export const PUSH_ALLOW = /^git[ \t]+push(?:[ \t]+-u)?[ \t]+origin(?:[ \t]+[A-Za-z0-9_][A-Za-z0-9_./-]*)?$/;

// Kenny 12/16 14:07 — 연아 자기 배포도 연다(개발 단계). 명령 **전체가** 이 꼴이고 cwd 가 이 저장소 루트일 때만.
//   앞에 붙인 env 변수·`cd`·이어 붙인 명령은 안 맞아 그대로 막힌다(다른 프로젝트 배포·env 바꾸기).
export const DEPLOY_ALLOW = /^(?:npm[ \t]+run[ \t]+deploy|(?:(?:sh|bash)[ \t]+)?(?:\.\/)?tools\/deploy\.sh)$/;
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..').toLowerCase();
const ownDeploy = (cmd, meta) => DEPLOY_ALLOW.test(String(cmd).trim())
  && (!meta?.cwd || resolve(String(meta.cwd)).toLowerCase() === REPO_ROOT);

// 12/16 — 전역 옵션을 끼운 꼴(`git -C <dir> push` · `npm --prefix <dir> run deploy`)도 문다.
//   허용 꼴(`PUSH_ALLOW`·`DEPLOY_ALLOW`)에는 안 맞으므로 대상이 이 저장소여도 막힌다 — 단독 꼴로 다시 치면 된다.
const OPT_VAL = String.raw`(?:"[^"\n]*"|'[^'\n]*'|[^\s;&|'"]+)`;
const BASH_GIT_PUSH = new RegExp(String.raw`(^|[;&|]\s*)git(?:\.exe)?(?:\s+(?:(?:-[Cc]|--git-dir|--work-tree|--namespace)\s+`
  + OPT_VAL + String.raw`|--?[\w-]+(?:=` + OPT_VAL + String.raw`)?))*\s+push\b`, 'i');
const NPM_OPT_DEPLOY = /\bnpm(?:\.cmd)?\s(?:[^;&|\n]*\s)?(?:run|run-script)\s(?:[^;&|\n]*\s)?deploy(?![\w.-])/i;
const NPM_OPT_WHY = '배포는 `npm run deploy` 단독 호출만 통과한다 — `--prefix`·`-C` 같은 옵션을 끼우지 마라';

export const DENY_BASH = [
  { re: BASH_GIT_PUSH, raw: true, push: true,why: '`git push` 는 `git push [-u] origin [브랜치]` 한 꼴만 통과한다 — 강제·삭제·다른 refspec/원격·이어 붙인 명령은 막는다' },
  { re: /(^|[;&|]\s*)git\s+add\s+(-A\b|--all\b|\.(?=\s|$|['";&|)]))/i, raw: true, why: '`git add -A` 는 무엇이 들어갔는지 안 보인다 — 경로를 명시해라' },
  { re: /npm\s+run\s+deploy\b/, raw: true, deploy: true, why: '배포는 이 저장소 루트의 `npm run deploy`(또는 `sh tools/deploy.sh`) 단독 호출만 통과한다' },
  { re: /tools[\\/]deploy\.sh/, raw: true, deploy: true, why: '배포 스크립트는 단독 호출만 통과한다 — 위와 같다' },
  { re: NPM_OPT_DEPLOY, raw: true, deploy: true, why: NPM_OPT_WHY },
  // 0338 §3 T6 — 이름으로 프로세스를 죽이면 남이 돌리는 node(시험 판)까지 죽는다. 자기가 띄운 PID 로만.
  // 0340 S1 ⓑ — 같은 두 규칙을 「명령 자리」(`AT_CMD`) 위로 옮겼다(접두·경로·cmd //c·줄바꿈).
  { re: new RegExp(AT_CMD + String.raw`(?:pkill|killall)\b`), why: '`pkill`/`killall` 은 이름으로 죽인다 — 남의 node 까지 죽는다. 자기가 띄운 PID 로만 멈춰라(0338 T6)' },
  { re: new RegExp(AT_CMD + String.raw`taskkill(?:\.exe)?\b[^;&|]*\bnode(?:\.exe)?\b`, 'i'), why: '`taskkill … node` 는 모든 node 를 죽인다. 자기가 띄운 PID 로만 멈춰라(0338 T6)' },
  // 0340 S1 ⓓ — 범위 옆: 이름으로 **찾아서** 죽이기. 같은 위험이다.
  { re: new RegExp(AT_CMD + String.raw`pgrep\b[^;&|]*\|\s*(?:sudo\s+)?xargs\b[^;&|]*?\s` + ABS + String.raw`kill\b`), why: '`pgrep … | xargs kill` 은 이름으로 찾아 죽인다 — 남의 node 까지 죽는다. 자기가 띄운 PID 로만(0340 S1)' },
  { re: new RegExp(AT_CMD + String.raw`kill\b[^;&|]*(?:\$\(|\x60)\s*` + ABS + String.raw`pgrep\b`), why: '`kill $(pgrep …)` 은 이름으로 찾아 죽인다 — 자기가 띄운 PID 로만(0340 S1)' },
  { re: new RegExp(AT_CMD + String.raw`(?:powershell|pwsh)(?:\.exe)?\b(?=.*\b(?:Stop-Process|spps)\b)(?=.*-(?:Process)?Name\b)`, 'i'), why: 'Bash 안 `powershell … Stop-Process -Name` 은 이름으로 죽인다 — 자기가 띄운 PID 로만(0340 S1)' },
];

/** ★`Bash` 우회의 **흔한 형태만** — 전수가 아니다(위 ⚠️②). */
export const BASH_FILE_WRITE = new RegExp([
  // ★리다이렉션 — **`=>` 화살표를 리다이렉션으로 읽지 않는다.**
  //   1판은 그냥 `>>?` 였고, 훅이 서자마자 **`node -e "…=>…"` 를 막았다**(첫날 실측 오탐 1).
  //   리다이렉션은 **공백 뒤에 오고 대상이 뒤따른다** — 그 형태만 센다.
  String.raw`(?:^|\s)>{1,2}\s*[\w./\\'"$]`,
  String.raw`sed\s+-i`, String.raw`\btee\b`, String.raw`\bcp\b`, String.raw`\bmv\b`,
  // ★파이썬은 **쓰기 모드일 때만** 쓰기다 — `open('x')` 로 읽기만 하는 것을 막으면 조회가 못 돌아간다
  //   (자기 검사가 그 자리에서 잡았다 · 오탐 4건째).
  String.raw`python[0-9.]*\b[\s\S]*?(?:open\([^)]*['"][wa]|\.write\()`,
  String.raw`writeFileSync`, String.raw`appendFileSync`,
].join('|'));

/**
 * 명령문에서 **경로처럼 생긴 토큰**을 뽑는다.
 * ★**경로 잣대를 하나만 쓰기 위해서다** — 명령문에 정규식을 직접 대면 `(^|[\/])api[\/]` 가
 *   「공백 뒤의 `api/`」를 놓친다(실측: `sed -i 's/a/b/' api/room.php` 가 그렇게 통과했다).
 *   뽑아서 **같은 `DENY_PATHS` 로** 재는 편이 두 잣대를 두는 것보다 안전하다.
 */
export function pathsInCommand(cmd) {
  const s = String(cmd);
  const withDir = s.match(/[\w.@-]*(?:[\\/][\w.@-]+)+/g) || [];
  // ★디렉터리 없는 파일 이름도 경로다 — `package.json` 을 놓쳤다(자기 검사 실측).
  //   확장자로 묶어 **아무 낱말이나 경로로 세지 않는다**.
  const bare = s.match(/(?:^|[\s'"(=])([\w.@-]+\.(?:mjs|md|json|html|php|sql|js|css|yml|yaml))\b/g) || [];
  return [...withDir, ...bare.map((t) => t.replace(/^[\s'"(=]+/, ''))]
    .map((t) => t.replace(/^['"(]+|['")]+$/g, ''));
}

/** 앞에 이런 게 붙어 있으면 그 경로는 **읽는 대상**이다(쓰는 대상이 아니다). */
// ⚠️ `open(` 는 **넣지 않는다** — 파이썬의 `open('x','w')` 는 쓰기다(모드가 뒤에 온다).
//   읽기 전용 `open('x')` 까지 막게 되지만 **애매하면 막는 쪽**이 이 가드의 정책이다.
const READ_VERB = /(?:readFileSync|readdirSync|existsSync|statSync|cat|grep|rg|head|tail|less|wc|sha256sum|md5sum|diff|sed\s+-n|import|require)\s*\(?\s*['"`]?$/;

/**
 * ★**읽기 대상과 쓰기 대상을 가른다**(2026-08-20 · 훅 첫날 실측 오탐 2건째).
 * 1판은 「명령에 쓰기 동사가 있고 + 금지 경로가 어딘가 있으면」 막았다. 그래서
 * **감독 파일을 `readFileSync` 로 읽어 다른 파일에 쓰는 명령**이 막혔다 — 그건 편집이 아니다.
 * ⚠️ 여전히 어림이다. **애매하면 막는 쪽**으로 둔다(읽기 동사가 확실할 때만 뺀다).
 */
export function writeTargets(cmd) {
  const s = String(cmd);
  const out = [];
  for (const t of pathsInCommand(s)) {
    const i = s.indexOf(t);
    if (i < 0) { out.push(t); continue; }
    if (READ_VERB.test(s.slice(Math.max(0, i - 28), i))) continue;   // 읽는 자리다
    out.push(t);
  }
  return out;
}

const supervisorOwned = (p) => SUPERVISOR_OWNED.some((re) => re.test(p));

/**
 * ★**실행되는 동사와 「글자로 실린 데이터」를 가른다**(2026-08-20 · 훅 첫날 실측 오탐 3건째).
 *
 * 히어독 본문과 `-m '…'` 메시지는 **실행되지 않는다.** 그런데 1판은 명령 전체에 정규식을 대서
 * **커밋 메시지에 `npm run deploy` 라고 적었다는 이유로 커밋을 막았다**(이 회차 실물).
 * ★**금지어를 말하는 것과 그 일을 하는 것은 다르다** — 회차 문서가 금지를 인용해야 하는 채널에서는
 * 이 구별이 특히 중요하다.
 *
 * ⚠️ **남는 구멍** — `bash <<EOF` 처럼 히어독을 **스크립트로 먹이는** 형태는 본문이 실행된다.
 *   그건 여기서 지워지므로 못 본다. 흔치 않아 남겨 두고 적는다.
 */
export function stripDataBodies(cmd) {
  let s = String(cmd);
  // 히어독 본문 — `<<'TAG' … TAG` / `<<TAG … TAG`
  s = s.replace(/<<-?\s*(['"]?)([A-Za-z_][\w]*)\1[\s\S]*?^\s*\2\s*$/gm, ' <<HEREDOC> ');
  // 닫히지 않은 히어독(명령이 잘려 들어온 경우)도 본문은 데이터다.
  s = s.replace(/<<-?\s*(['"]?)([A-Za-z_][\w]*)\1[\s\S]*$/, ' <<HEREDOC> ');
  // `-m '…'` · `-m "…"` 메시지
  s = s.replace(/-m\s+(['"])[\s\S]*?\1/g, '-m <MSG>');
  return s;
}

/**
 * ★**셸이 실제로 읽는 뼈대만 남긴다**(2026-10-09 · 0340 S1 ⓒ — 0338 qa 실측 오탐).
 *
 * T6 판은 `grep -E "x|pkill"` · `grep -n 'pkill|killall' <훅>` 을 막았다 — **따옴표 안 `|`** 를
 * 파이프로 읽었다. 그리고 `# ; pkill node` 같은 **주석**을 명령으로 읽었다.
 *   ① 따옴표 안의 `|` 는 공백으로 바꾼다(파이프가 아니다). ★`;`·`&` 는 **그대로 둔다** —
 *      `sh -c "x; pkill node"` 를 놓치지 않으려고 좁히는 폭을 `|` 하나로 묶었다.
 *   ② 따옴표 밖에서, 줄 머리나 공백 뒤의 `#` 부터 줄 끝까지는 주석이다(지운다).
 *   ③ 따옴표 밖 줄바꿈은 `;` 를 붙인다 — 줄바꿈으로 이은 명령도 명령 자리다(0340 S1 ⓑ · 모든 규칙에 걸린다).
 *      `\` 줄 잇기는 ①의 탈출 처리로 이어진 채 남는다.
 * ⚠️ **남는 구멍**(알고 남긴다): `sh -c "a|pkill node"` 는 이제 통과한다(따옴표 안 파이프 뒤의 명령).
 *   닫히지 않은 따옴표는 그 뒤 전부를 따옴표 안으로 본다 — `|` 만 잃고 `;`·`&` 는 그대로 센다.
 *   ★단 push · `add -A` · 배포(`raw: true`)는 `{ keepQuotedPipe: true }` 판에도 댄다(0342 §3 S4-b) — 그 셋에는 이 구멍이 없다.
 */
export function execSkeleton(cmd, { keepQuotedPipe = false } = {}) {
  const s = String(cmd);
  let out = '';
  let q = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (q === '"' && c === '\\' && i + 1 < s.length) {
        // ①′ 큰따옴표 안 `\|` 는 글자 `\|`(BRE 교대) — 파이프가 아니다(0342 S4-a). 탈출 쌍은 복사하되 `|` 는 좁힌 판에서 공백.
        out += c + (s[i + 1] === '|' && !keepQuotedPipe ? ' ' : s[i + 1]); i++; continue;
      }
      if (c === q) { q = null; out += c; continue; }
      out += c === '|' && !keepQuotedPipe ? ' ' : c;   // ① 따옴표 안 `|` 는 파이프가 아니다(S4-b 판은 그대로 둔다)
      continue;
    }
    if (c === '\\' && i + 1 < s.length) { out += c + s[i + 1]; i++; continue; }
    if (c === "'" || c === '"') { q = c; out += c; continue; }
    if (c === '#' && (i === 0 || /\s/.test(s[i - 1]))) {   // ② 주석 — 줄 끝까지(줄바꿈은 남긴다)
      while (i + 1 < s.length && s[i + 1] !== '\n') i++;
      continue;
    }
    if (c === '\n') { out += ';\n'; continue; }             // ③ 따옴표 밖 줄바꿈 = 명령 구분자(0340 S1 ⓑ)
    out += c;
  }
  return out;
}

/**
 * ★`읽은시각` 한 칸만 채우는 편집은 **유일한 예외**(`README §2-a`).
 * 두 조건을 다 본다 — **바꾸는 줄이 그 칸 하나**이고, **다른 줄을 안 건드린다**.
 */
export function isReadAtOnlyEdit(input) {
  const a = String(input?.old_string ?? '');
  const b = String(input?.new_string ?? '');
  if (!a || !b) return false;
  const oneLine = (s) => s.split('\n').filter((l) => l.trim()).length <= 1;
  return a.includes('읽은시각:') && b.includes('읽은시각:') && oneLine(a) && oneLine(b);
}

/**
 * ★**히어독/`-e` 안에서 저장소 파일을 고치지 마라**(2026-08-20 · 지시 0062 조건 3).
 *
 * ★**왜 기계가 드나** — `0061` 에서 내가 **같은 규율을 한 회차에 네 번 어겼다.** 셸 히어독으로
 *   정규식·한글을 써 넣다 **줄바꿈 2건 · 리터럴 백스페이스 1건**을 만들었다(전부 **조용히** 틀렸다).
 *   메모리에 「`Write`/`Edit` 도구로만」이 이미 있었다. ★**규율이 있는데 어겼으면 규율이 아니라 형식이 필요하다.**
 *
 * 대상 — 저장소 안의 `.mjs`·`.md`·`.json`. **산출물 자리는 통과**(`_workspace/`·`/tmp`·`AppData/Local/Temp`).
 * ⚠️ **못 막는 잔여**: ① **스크립트 파일을 만들어 실행**(`node tools/gen.mjs`)은 명령 글자에 대상이 없다
 *   ② **도구 선택 자체**(`Edit` 대신 `Write` 로 통째 덮기)는 훅이 볼 수 있는 축이 아니다.
 */
export const EDITOR_ONLY_EXT = /\.(mjs|md|json)$/i;
const OUTPUT_DIRS = /(^|[\\/])(_workspace|tmp|Temp|node_modules|\.git)([\\/]|$)/i;
const INLINE_SCRIPT = /<<-?\s*['"]?[A-Za-z_]|(^|\s)-e(\s|$)|--input-type=module/;

export function editorOnlyViolation(cmd) {
  const s = String(cmd);
  if (!INLINE_SCRIPT.test(s)) return null;
  if (!BASH_FILE_WRITE.test(s)) return null;
  for (const t of writeTargets(s)) {
    if (!EDITOR_ONLY_EXT.test(t)) continue;
    if (OUTPUT_DIRS.test(t)) continue;
    return t;
  }
  return null;
}

/* ══════════════════════════════════════════════════════════════════════════
 * ★**PowerShell 분기**(2026-10-09 · 0340 §3 S2 · K-017 = ①).
 *
 * ⚠️★**잠든 분기다** — `settings.json` `PreToolUse` 매처에 `PowerShell` 이 들어가기 전까지
 *   훅은 PowerShell 호출을 **받지 않는다**(S3 = Kenny 손). 잠든 동안 이 코드는 아무 호출도 안 막는다(해 0).
 * 입력 필드 — `tool_name === 'PowerShell'` · 명령 = `tool_input.command`
 *   (PowerShell 도구 스키마의 매개변수 이름이 `command` 이고, 훅 입력 `tool_input` 은 도구 매개변수 그대로다 · Bash 와 같은 칸).
 *   ⇒ 매처가 깨어난 첫 호출에서 아래 `probeOnce()` 가 키 목록을 한 번 남겨 이 가정을 실측으로 바꾼다.
 * K-017 ① — push 는 `PS_PUSH_ALLOW` **한 꼴만** 통과(명령 전체가 그 꼴이어야 한다 · `-f`·`--force*`·`+`·다른 refspec·이어 붙인 명령 = 차단).
 * ⚠️ **못 보는 것**: `Invoke-Expression 'git push -f'`·`powershell -c "…"`(따옴표 머리) · 변수에 담은 명령 ·
 *   스크립트 파일 실행(`.\x.ps1`) · 위 쓰기 동사 밖의 쓰기(.NET 스트림·`Export-*` 등). **전수가 아니다.**
 * ══════════════════════════════════════════════════════════════════════════ */
export const PS_PUSH_ALLOW = /^git[ \t]+push[ \t]+origin[ \t]+[0-9a-f]{7,40}:main$/;

/** PowerShell 문법으로 뼈대를 만든다 — `'…'`(`''` 겹침) · `"…"`(백틱 탈출) · 백틱 탈출 · `#` 줄 주석 · `<# #>` 블록 주석 · `@' '@` 히어스트링.
 *  ★백슬래시는 **탈출이 아니다**(경로 글자다). 따옴표 안 `|` 는 공백 · 따옴표 밖 줄바꿈은 `;`(Bash `execSkeleton` 과 같은 정책).
 *  ★`{ keepQuotedPipe: true }` 는 따옴표 안 `|` 를 그대로 둔 판(0342 §3 S4-b — push · `add -A` · 배포 규칙만 이 판에도 댄다). */
export function psSkeleton(cmd, { keepQuotedPipe = false } = {}) {
  const s = String(cmd);
  let out = '';
  let q = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (q === '"' && c === '`' && i + 1 < s.length) { out += c + s[i + 1]; i++; continue; }
      if (c === q) {
        if (s[i + 1] === q) { out += c + c; i++; continue; }   // `''` · `""` 겹침 = 글자
        q = null; out += c; continue;
      }
      out += c === '|' && !keepQuotedPipe ? ' ' : c;
      continue;
    }
    if (c === '@' && (s[i + 1] === "'" || s[i + 1] === '"') && /^\r?\n/.test(s.slice(i + 2))) {   // 히어스트링 = 데이터
      const end = s.indexOf('\n' + s[i + 1] + '@', i + 2);
      out += ' <HERESTRING> ';
      i = end < 0 ? s.length : end + 2;
      continue;
    }
    if (c === '<' && s[i + 1] === '#') {                    // 블록 주석
      const end = s.indexOf('#>', i + 2);
      i = end < 0 ? s.length : end + 1;
      out += ' ';
      continue;
    }
    if (c === '`' && i + 1 < s.length) { out += c + s[i + 1]; i++; continue; }
    if (c === "'" || c === '"') { q = c; out += c; continue; }
    if (c === '#' && (i === 0 || /\s/.test(s[i - 1]))) {
      while (i + 1 < s.length && s[i + 1] !== '\n') i++;
      continue;
    }
    if (c === '\n') { out += ';\n'; continue; }
    out += c;
  }
  return out;
}

const PS_CMD_POS = String.raw`(?:^|[;&|({}]\s*)`;
const PS_AT = PS_CMD_POS + String.raw`(?:cmd(?:\.exe)?\s+[/-]{1,2}c\s+)*` + ABS;
const PS_KILL = String.raw`(?:Stop-Process|spps|kill)\b`;
const PS_GETP = String.raw`(?:Get-Process|gps|ps)\b`;
/** ★0344 §3 S5 — git 실행 이름. PowerShell 은 `& 'git'` · `& "C:\…\git.exe"` 처럼 **따옴표에 든 이름**도 실행한다.
 *  대소문자는 규칙의 `i` 플래그가 맡는다(`Git` · `GIT.exe`). */
const PS_GIT = String.raw`(?:'(?:[^'\n]*[\\/])?git(?:\.exe)?'|"(?:[^"\n]*[\\/])?git(?:\.exe)?"|git(?:\.exe)?)`;

/** PowerShell 에서 막는 동작. git 이름·cmdlet 은 대소문자를 안 가린다(`i` · 0344 S5 — 윈도우는 `Git` 도 실행한다). */
export const DENY_PS = [
  { re: new RegExp(PS_AT + PS_GIT + String.raw`\s+add\s+(?:-A\b|--all\b|\.(?:\s|;|$))`, 'i'), raw: true, why: '`git add -A` 는 무엇이 들어갔는지 안 보인다 — 경로를 명시해라' },
  { re: /npm(?:\.cmd)?\s+run\s+deploy\b/i, raw: true, deploy: true, why: '배포는 이 저장소 루트의 `npm run deploy` 단독 호출만 통과한다' },
  { re: /tools[\\/]deploy\.sh/i, raw: true, deploy: true, why: '배포 스크립트는 단독 호출만 통과한다' },
  { re: NPM_OPT_DEPLOY, raw: true, deploy: true, why: NPM_OPT_WHY },
  { re: new RegExp(PS_AT + PS_KILL + String.raw`[^;|\n]*\s-(?:n|na|nam|name|processname)\b`, 'i'), why: '`Stop-Process -Name`(spps·kill) 은 이름으로 죽인다 — 남의 node 까지 죽는다. 자기가 띄운 PID 로만(0340 S2)' },
  { re: new RegExp(PS_AT + PS_GETP + String.raw`[^;\n]*\|\s*` + PS_KILL, 'i'), why: '`Get-Process … | Stop-Process` 는 이름으로 찾아 죽인다 — 자기가 띄운 PID 로만(0340 S2)' },
  { re: new RegExp(PS_AT + PS_KILL + String.raw`[^;\n]*(?:\$?\()\s*` + PS_GETP, 'i'), why: '`Stop-Process -Id (Get-Process …)` 는 이름으로 찾아 죽인다 — 자기가 띄운 PID 로만(0340 S2)' },
  { re: /(?<![$\w.-])(?:Get-Process|gps|ps)\b[^;\n]*\.Kill\s*\(/i, why: '`(Get-Process …).Kill()` 은 이름으로 찾아 죽인다 — 자기가 띄운 PID 로만(0340 S2)' },
  { re: new RegExp(PS_AT + String.raw`taskkill(?:\.exe)?\b[^;&|\n]*\bnode(?:\.exe)?\b`, 'i'), why: '`taskkill … node` 는 모든 node 를 죽인다. 자기가 띄운 PID 로만(0340 S2)' },
  { re: new RegExp(PS_AT + String.raw`(?:pkill|killall)\b`, 'i'), why: '`pkill`/`killall` 은 이름으로 죽인다 — 자기가 띄운 PID 로만(0340 S2)' },
];
const PS_GIT_PUSH = new RegExp(PS_AT + PS_GIT + String.raw`(?:\s+(?:(?:-[Cc]|--git-dir|--work-tree|--namespace)\s+`
  + OPT_VAL + String.raw`|--?[\w-]+(?:=` + OPT_VAL + String.raw`)?))*\s+push\b`, 'i');

const PS_WRITE_VERB = /^(?:set-content|sc|add-content|ac|out-file|tee-object|tee|new-item|ni|clear-content|clc|remove-item|rm|ri|del|erase|rd|rmdir|move-item|mv|mi|move|rename-item|ren|rni)$/i;
const PS_COPY_VERB = /^(?:copy-item|cp|cpi|copy)$/i;
const PS_DOTNET_WRITE = /::\s*(?:WriteAll|AppendAll|Copy|Move|Delete|Create|Replace|Open)\w*/i;

/** 따옴표를 알고 `;`·`|`·줄바꿈으로 자른다. 따옴표 밖 `>`/`>>` 뒤 낱말은 쓰기 대상으로 모은다. */
function psSegments(skel) {
  const segs = [];
  let cur = { text: '', redir: [] };
  let q = null;
  for (let i = 0; i < skel.length; i++) {
    const c = skel[i];
    if (q) { if (c === q) q = null; cur.text += c; continue; }
    if (c === '`' && i + 1 < skel.length) { cur.text += c + skel[i + 1]; i++; continue; }
    if (c === "'" || c === '"') { q = c; cur.text += c; continue; }
    if (c === ';' || c === '|' || c === '\n') { segs.push(cur); cur = { text: '', redir: [] }; continue; }
    if (c === '>') {
      let j = i;
      while (skel[j] === '>') j++;
      while (/\s/.test(skel[j] || '')) j++;
      let tok = '';
      let tq = null;
      for (; j < skel.length; j++) {
        const d = skel[j];
        if (tq) { if (d === tq) { tq = null; continue; } tok += d; continue; }
        if (d === "'" || d === '"') { tq = d; continue; }
        if (/[\s;|]/.test(d)) break;
        tok += d;
      }
      if (tok) cur.redir.push(tok);
      cur.text += ' ';
      i = j - 1;
      continue;
    }
    cur.text += c;
  }
  segs.push(cur);
  return segs;
}

/** PowerShell 명령의 **쓰기 대상** 경로 — 쓰기 동사의 인자 · `Copy-Item` 은 대상(둘째 위치 또는 `-Destination`) · 리다이렉트 대상. */
export function psWriteTargets(cmd) {
  const out = [];
  for (const seg of psSegments(psSkeleton(stripDataBodies(cmd)))) {
    out.push(...seg.redir);
    const text = seg.text.trim().replace(/^[&.]\s+/, '');
    const verb = (text.match(/^\S+/) || [''])[0].replace(/^['"]+|['"]+$/g, '');
    const ordered = pathsInCommand(text).map((p) => [text.indexOf(p), p]).sort((a, b) => a[0] - b[0]).map(([, p]) => p);
    if (PS_DOTNET_WRITE.test(text) || PS_WRITE_VERB.test(verb)) { out.push(...ordered); continue; }
    if (PS_COPY_VERB.test(verb)) {
      const dest = text.match(/(?:^|\s)-des\w*[\s:]+(['"]?)([^\s'"]+)\1/i);
      if (dest) out.push(dest[2]); else out.push(...ordered.slice(1));
    }
  }
  return out;
}

/* ══════════════════════════════════════════════════════════════════════════
 * ★**tmp-delete — `C:\tmp` 직접 삭제 차단**(2026-11-03 · 제안 `_workspace/0399/deny-guard-tmp-delete-proposal.md` · Kenny 승인 ORDERS §62 4).
 *
 * 왜 — (191) `cmd /c rd /s /q` 가 탭 섞인 경로를 `C:` 로 읽고 저장소를 지웠다 · (201) 그 뒤에도 하위 에이전트가 임시 사본을 직접 지웠다.
 *   규칙이 프롬프트에만 있으면 막히지 않는다.
 * 규칙: `C:\tmp`(posix `/tmp` · `/c/tmp`) 아래를 지우는 명령은 `node tools/tmp-rm.mjs <절대경로>` 한 꼴만 통과한다(Bash · PowerShell 둘 다).
 *   D1 `rm` 재귀(`-r`·`-R`·`--recursive`·`-rf`·`-fr`) · D2 `rmdir`·`rd`(cmd `del`·`erase` 포함) · D3 PowerShell `Remove-Item`·`ri`·`rm`·`del`·`erase`·`rd`·`rmdir`
 *   · D4 `node -e`/`--eval`/`-p` 안 `rmSync`·`rmdirSync`·`rm(`·`rimraf` · D5 `find … -delete`·`-exec rm` · D6 `git worktree remove`
 *   · D7 `cmd /c`·`powershell -Command`·`bash -c` 로 감싼 위 꼴(한 번 풀어 다시 본다 · 깊이 3).
 * ★대상 판단은 fail-closed — 경로를 모르면 막는다: 변수(`$D`·`%TMP%`·`$env:X`) · 상대경로인데 cwd 를 모름 · `cd` 대상을 모름 · 대상 없음(파이프로 받음).
 *   `C:\tmp` 의 **조상**(`C:` · `C:\` · `/` · `/c` · 글롭 `/c/t*`)도 `C:\tmp` 를 지우므로 막는다.
 * 통과: E1 정규형(인자 하나 · 절대경로 · 변수 0 · 뒤에 파이프/리다이렉트 없음 · 앞 `cd`·`export` 허용) · E4 스크래치패드
 *   (`AppData/Local/Temp/claude/…/scratchpad`) · 그 밖 경로로 **확인된** 대상(저장소 안 등).
 *   E3(파일 하나 `rm`) 은 **열지 않는다**(제안 추천) — 비재귀 `rm` 도 대상이 `C:\tmp` 로 확인되면 막는다(모름으로는 안 막는다).
 * 상대경로의 기준 = 훅 입력 `cwd`(`meta.cwd`) · 같은 명령 안의 `cd`/`pushd`/`Set-Location` 은 순서대로 따라간다.
 * ⚠️ **못 보는 것**(시험 TD5 가 문장으로 든다):
 *   - E2 Node 코드 안 삭제 — `tools/_worktree-run.mjs` 의 자기 정리 · 인자 배열 래퍼 스크립트 · `node -e` 안 `execSync('rm …')` 문자열.
 *   - 자식 프로세스가 띄우는 삭제 · 훅 밖 도구(MCP 등) · 스크립트 파일 실행(`.sh`·`.ps1`) · 변수에 담은 명령 이름(`$RM -rf x`).
 *   - `bash <<EOF` 로 먹인 히어독 본문(stripDataBodies 가 데이터로 지운다) · `$(…)` 안이 아닌 큰따옴표 안 명령 치환 · `powershell -EncodedCommand`.
 *   - .NET `[IO.Directory]::Delete` · `python -c "shutil.rmtree(…)"` 등 제안 표 밖 꼴 · 저장소 안 정션/심링크가 `C:\tmp` 를 가리키는 경로.
 *   - 훅 입력 `cwd` 가 이전 호출의 `cd` 를 반영하는지는 실측 0 — 칸이 없으면 상대 재귀 삭제는 모름 = 막힘.
 * ══════════════════════════════════════════════════════════════════════════ */
const TD_MAX_DEPTH = 3;
const TD_DEL_JS = /\b(?:rmSync|rmdirSync|rimraf)\b|\b(?:rm|rmdir)\s*\(/;
const TD_SCRATCH = /\/appdata\/local\/temp\/claude\/(?:[^/]+\/)+scratchpad(?:\/|$)/;
const TD_PREFIX_WORDS = new Set(['&', '.', '{', '}', '!', 'then', 'do', 'else', 'elif', 'if', 'while', 'until', 'time',
  'nohup', 'command', 'exec', 'builtin', 'call', 'start', 'winpty']);
const TD_WRAPPERS = new Set(['sudo', 'env', 'timeout', 'xargs', 'nice', 'ionice', 'stdbuf']);
const TD_WRAP_VALUE_OPT = /^-(?:I|n|P|L|d|a|E|s|k|u|g|C|S)$/;
const TD_DELETE_WORD = /\b(?:rm|rmdir|rd|del|erase|ri|remove-item|rmSync|rmdirSync|rimraf|worktree)\b|-delete\b/i;
const TD_ASSIGN = /^[A-Za-z_]\w*=/;

const tdBase = (v) => String(v).split(/[\\/]/).pop().toLowerCase().replace(/\.(?:exe|cmd|bat|com)$/, '');

/** 따옴표를 알고 마디로 자른다. 마디 = { words:[{v, dyn}], redirect, sep(뒤 구분자) } · dyn = 변수/치환이 든 낱말. */
function tdSegments(src, shell) {
  const ps = shell === 'ps';
  const cmdSh = shell === 'cmd';
  const segs = [];
  let seg = { words: [], redirect: false, sep: '' };
  let cur = null;
  let drop = false;   // 리다이렉트 대상 낱말은 인자가 아니다
  const word = () => (cur || (cur = { v: '', dyn: false }));
  const flush = () => { if (cur) { if (drop) drop = false; else seg.words.push(cur); cur = null; } };
  const end = (sep) => { flush(); drop = false; seg.sep = sep; segs.push(seg); seg = { words: [], redirect: false, sep: '' }; };
  let q = null;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    const n = src[i + 1];
    if (q) {
      if (c === q) {
        if (ps && n === q) { word().v += c; i++; continue; }   // '' · "" 겹침 = 글자
        q = null; continue;
      }
      if (q === '"') {
        if (ps && c === '`' && n !== undefined) { word().v += n; i++; continue; }
        if (!ps && !cmdSh && c === '\\' && n !== undefined && '"\\$`'.includes(n)) { word().v += n; i++; continue; }
        if (c === '$' || (!ps && !cmdSh && c === '`') || (cmdSh && c === '%')) word().dyn = true;
      }
      word().v += c;
      continue;
    }
    if (c === "'" || c === '"') { q = c; word(); continue; }
    if (c === '\n') { end(';'); continue; }
    if (/\s/.test(c)) { flush(); continue; }
    if (ps && c === '`') { if (n === '\n' || n === '\r') { i++; continue; } if (n !== undefined) { word().v += n; i++; } continue; }
    if (cmdSh && c === '^') { if (n !== undefined) { word().v += n; i++; } continue; }
    if (!ps && !cmdSh && c === '\\') {
      if (n !== undefined && /[\s'";&|()<>\\$`#]/.test(n)) { if (n !== '\n') word().v += n; i++; continue; }
      word().v += c; continue;   // 경로 글자(`C:\tmp`)는 그대로 둔다 — 셸이 뭉개도 막는 쪽이다
    }
    if (c === '$' && n === '(') { end('$('); i++; continue; }
    if (!ps && !cmdSh && c === '`') { end('`'); continue; }
    if (c === ';') { end(';'); continue; }
    if (c === '|') { if (n === '|') { end('||'); i++; } else end('|'); continue; }
    if (c === '&') {
      if (n === '&') { end('&&'); i++; continue; }
      if (n === '>') { flush(); seg.redirect = true; i++; if (src[i + 1] === '>') i++; drop = true; continue; }
      if (ps) { flush(); seg.words.push({ v: '&', dyn: false }); continue; }   // PowerShell 호출 연산자
      end('&'); continue;
    }
    if (c === '(' || c === ')' || (ps && (c === '{' || c === '}'))) { end(c); continue; }
    if (c === '>' || c === '<') {
      if (cur && !cur.dyn && /^\d+$/.test(cur.v)) cur = null; else flush();   // `2>` 의 2 는 인자가 아니다
      seg.redirect = true;
      let j = i + 1;
      while (src[j] === '>' || src[j] === '<' || src[j] === '|') j++;
      if (src[j] === '&' && /[\d-]/.test(src[j + 1] || '')) { j += 2; while (/\d/.test(src[j] || '')) j++; i = j - 1; continue; }
      i = j - 1; drop = true; continue;
    }
    if (c === '$' || (cmdSh && c === '%')) word().dyn = true;
    if (c === '~' && !cur && !ps) word().dyn = true;
    word().v += c;
  }
  end('');
  return segs.filter((s) => s.words.length);
}

/** 경로 글자 → { root: 'c:'|…|'posix', parts } · 상대경로인데 cwd 를 모르면 null. */
function tdAbs(p, cwd) {
  let s = String(p).replace(/\\/g, '/').replace(/^\/\/[?.]\//, '');
  let m;
  if ((m = s.match(/^([a-z]):(.*)$/i))) return tdJoin({ root: m[1].toLowerCase() + ':', parts: [] }, m[2]);
  if ((m = s.match(/^\/([a-z])(\/.*)?$/i))) return tdJoin({ root: m[1].toLowerCase() + ':', parts: [] }, m[2] || '');
  if (s.startsWith('/')) return tdJoin({ root: 'posix', parts: [] }, s);
  if (!cwd) return null;
  const base = tdAbs(cwd, null);
  return base ? tdJoin(base, s) : null;
}
function tdJoin(base, rel) {
  const parts = [...base.parts];
  for (const seg of String(rel).split('/')) {
    if (seg === '' || seg === '.') continue;
    if (seg === '..') { parts.pop(); continue; }
    const t = seg.replace(/[. ]+$/, '');   // 윈도는 마디 끝 점·공백을 버린다(`tmp.` = `tmp`)
    if (t) parts.push(t.toLowerCase());
  }
  return { root: base.root, parts };
}
const tdStr = (a) => (a.root === 'posix' ? '' : a.root) + '/' + a.parts.join('/');

/** 'tmp'(C:\tmp 아래·자신·조상) · 'unknown' · 'scratch' · 'other' */
function tdClass(w, cwd) {
  if (!w || w.dyn || !w.v || /[\x00-\x1f\x7f]/.test(w.v)) return 'unknown';
  const a = tdAbs(w.v, cwd);
  if (!a) return 'unknown';
  let parts = a.parts;
  const g = parts.findIndex((x) => /[*?[]/.test(x));
  if (g >= 0) parts = parts.slice(0, g);   // 글롭 마디부터는 무엇이든 될 수 있다
  if ((a.root === 'c:' || a.root === 'posix') && (parts.length === 0 || parts[0] === 'tmp')) return 'tmp';
  if (TD_SCRATCH.test('/' + parts.join('/') + '/')) return 'scratch';
  return 'other';
}

/** 옵션과 대상을 가른다. `slashOpts` = cmd 꼴 `/s`·`/q` 도 옵션. */
function tdSplit(args, slashOpts = false) {
  const opts = []; const targets = [];
  let dd = false;
  for (const a of args) {
    if (!dd && a.v === '--') { dd = true; continue; }
    if (!dd && a.v.length > 1 && a.v.startsWith('-') && !a.dyn) { opts.push(a.v); continue; }
    if (!dd && slashOpts && /^\/[a-z?]$/i.test(a.v)) { opts.push(a.v); continue; }
    targets.push(a);
  }
  return { opts, targets };
}

/** PowerShell `Remove-Item` 계열의 대상 — 위치 인자 · `-Path`·`-LiteralPath`(콜론 꼴 포함) · 쉼표 목록. */
function tdPsTargets(args) {
  const out = [];
  const split = (w) => w.v.split(',').filter(Boolean).map((v) => ({ v, dyn: w.dyn }));
  for (let k = 0; k < args.length; k++) {
    const a = args[k];
    const m = a.v.match(/^-([A-Za-z]+)(?::(.*))?$/);
    if (!m) { out.push(...split(a)); continue; }
    const name = m[1].toLowerCase();
    const pre = (full, min) => name.length >= min && full.startsWith(name);
    const pathP = pre('path', 1) || pre('literalpath', 1) || name === 'lp' || pre('pspath', 2);
    const valP = ['include', 'exclude', 'filter', 'credential', 'stream'].some((f) => pre(f, 2));
    if (!pathP && !valP) continue;   // 스위치(-Recurse · -Force …)
    const val = m[2] !== undefined ? { v: m[2], dyn: a.dyn } : args[++k];
    if (pathP && val) out.push(...split(val));
  }
  return out;
}

/** `node -e` 코드 안 삭제(D4) — 문자열 리터럴을 경로로 본다. JS 탈출(`\t` 등)은 글자와 값이 달라 모름이다((191)). */
function tdNodeEval(w, ctx) {
  if (!w || !TD_DEL_JS.test(w.v)) return null;
  if (w.dyn || /process\.env|tmpdir|process\.argv|\$\{/.test(w.v)) return { form: 'D4', target: '(경로가 코드 안 변수)' };
  const paths = [];
  for (const m of w.v.matchAll(/(['"`])((?:\\[\s\S]|(?!\1)[^\\])*)\1/g)) {
    const raw = m[2];
    if (/\\[^\\/'"`]/.test(raw.replace(/\\\\/g, ''))) return { form: 'D4', target: raw };
    const v = raw.replace(/\\\\/g, '\\');
    if (/[\\/]/.test(v) || /^[a-z]:/i.test(v) || v === '.' || v === '..') paths.push({ v, dyn: false });
  }
  if (!paths.length) return { form: 'D4', target: '(경로 리터럴 없음)' };
  for (const p of paths) { const k = tdClass(p, ctx.cwd); if (k === 'tmp' || k === 'unknown') return { form: 'D4', target: p.v }; }
  return null;
}

/** 한 마디를 본다. @returns {null | {form, target}} */
function tdSegment(seg, shell, ctx, depth) {
  const w = seg.words.slice();
  for (;;) {   // 접두 낱말 · 감싸개(sudo·env·timeout·xargs …)를 건너뛴다
    if (!w.length) return null;
    const h = w[0].v;
    if (shell !== 'ps' && TD_ASSIGN.test(h)) { w.shift(); continue; }
    if (TD_PREFIX_WORDS.has(h.toLowerCase())) { w.shift(); continue; }
    if (TD_WRAPPERS.has(tdBase(h))) {
      w.shift();
      while (w.length && (/^-/.test(w[0].v) || TD_ASSIGN.test(w[0].v) || /^\d+(?:\.\d+)?[smhd]?$/.test(w[0].v))) {
        const o = w.shift().v;
        if (TD_WRAP_VALUE_OPT.test(o) && w.length) w.shift();
      }
      continue;
    }
    break;
  }
  const base = tdBase(w[0].v);
  const args = w.slice(1);
  const hit = (form, list, failClosed = true, cwd = ctx.cwd) => {
    if (!list.length) return failClosed ? { form, target: '(대상 없음)' } : null;
    for (const t of list) {
      const k = tdClass(t, cwd);
      if (k === 'tmp' || (failClosed && k === 'unknown')) return { form, target: t.v || '(빈 낱말)' };
    }
    return null;
  };

  if (['cd', 'chdir', 'pushd', 'set-location', 'sl', 'push-location'].includes(base)) {
    let t = null;
    for (let k = 0; k < args.length; k++) {
      if (/^-(?:path|literalpath|lp|pspath)$/i.test(args[k].v)) { t = args[k + 1] || null; break; }
      if (args[k].v.startsWith('-') || /^\/d$/i.test(args[k].v)) continue;
      t = args[k]; break;
    }
    const a = t && !t.dyn && t.v !== '-' ? tdAbs(t.v, ctx.cwd) : null;
    ctx.cwd = a ? tdStr(a) : null;
    return null;
  }
  if (base === 'popd' || base === 'pop-location') { ctx.cwd = null; return null; }

  if (base === 'node') {
    let k = 0;
    for (; k < args.length && args[k].v.startsWith('-'); k++) {
      const o = args[k].v;
      if (/^(?:-[ep]{1,2}|--eval|--print)$/.test(o)) return tdNodeEval(args[k + 1], ctx);
      if (/^--(?:eval|print)=/.test(o)) return tdNodeEval({ v: o.replace(/^--\w+=/, ''), dyn: args[k].dyn }, ctx);
    }
    const script = args[k];
    if (script && /(?:^|[\\/])tools[\\/]tmp-rm\.mjs$/i.test(script.v)) {   // E1
      const rest = args.slice(k + 1);
      const ok = rest.length === 1 && !rest[0].dyn && !/[\x00-\x1f\x7f]/.test(rest[0].v) && !!tdAbs(rest[0].v, null)
        && !seg.redirect && seg.sep !== '|';
      return ok ? null : { form: 'E1', target: 'tmp-rm 정규형 밖(인자 하나 · 절대경로 · 변수 0 · 파이프/리다이렉트 없음)' };
    }
    return null;
  }

  if (['bash', 'sh', 'zsh', 'dash', 'ksh'].includes(base)) {   // D7
    const k = args.findIndex((a) => /^-[a-z]*c[a-z]*$/i.test(a.v));
    return k >= 0 && args[k + 1] ? tdScan(args[k + 1].v, 'bash', { ...ctx }, depth + 1) : null;
  }
  if (base === 'cmd') {   // D7
    const k = args.findIndex((a) => /^[/-]{1,2}[ck]$/i.test(a.v));
    return k >= 0 ? tdScan(args.slice(k + 1).map((a) => a.v).join(' '), 'cmd', { ...ctx }, depth + 1) : null;
  }
  if (base === 'powershell' || base === 'pwsh') {   // D7
    for (let k = 0; k < args.length; k++) {
      const o = args[k].v;
      if (/^-(?:c|co|com|comm|comma|comman|command)$/i.test(o)) return tdScan(args.slice(k + 1).map((a) => a.v).join(' '), 'ps', { ...ctx }, depth + 1);
      if (/^-(?:f|fi|fil|file|ec|en|enc|enco|encod|encode|encoded\w*)$/i.test(o)) return null;
      if (/^-(?:executionpolicy|ep|ex|windowstyle|w|inputformat|if|outputformat|of|configurationname|workingdirectory|wd|psconsolefile|version|v)$/i.test(o)) { k++; continue; }
      if (o.startsWith('-')) continue;
      return tdScan(args.slice(k).map((a) => a.v).join(' '), 'ps', { ...ctx }, depth + 1);
    }
    return null;
  }

  if (shell === 'ps' && ['remove-item', 'ri', 'rm', 'del', 'erase', 'rd', 'rmdir'].includes(base)) return hit('D3', tdPsTargets(args));
  if (base === 'rm') {
    const { opts, targets } = tdSplit(args);
    const rec = opts.some((o) => o === '--recursive' || /^-[a-zA-Z]*[rR][a-zA-Z]*$/.test(o));
    return rec ? hit('D1', targets) : hit('E3', targets, false);
  }
  if (base === 'rmdir' || base === 'rd') return hit('D2', tdSplit(args, true).targets);
  if (shell === 'cmd' && (base === 'del' || base === 'erase')) return hit('D2', tdSplit(args, true).targets);
  if (base === 'find') {   // D5
    const vals = args.map((a) => a.v);
    const del = vals.includes('-delete')
      || vals.some((v, k) => /^-(?:exec|execdir|ok|okdir)$/.test(v) && ['rm', 'rmdir', 'rd'].includes(tdBase(vals[k + 1] || '')));
    if (!del) return null;
    let k = 0;
    while (k < args.length && /^-[HLP]$/.test(args[k].v)) k++;
    const starts = [];
    for (; k < args.length && !/^[-(!),]/.test(args[k].v); k++) starts.push(args[k]);
    return hit('D5', starts.length ? starts : [{ v: '.', dyn: false }]);
  }
  if (base === 'git') {   // D6
    let k = 0;
    let gcwd = ctx.cwd;
    while (k < args.length && args[k].v.startsWith('-')) {
      const o = args[k].v;
      if (o === '-C') { const d = args[k + 1]; const a = d && !d.dyn ? tdAbs(d.v, gcwd) : null; gcwd = a ? tdStr(a) : null; k += 2; continue; }
      if (o === '-c' || o === '--git-dir' || o === '--work-tree' || o === '--namespace') { k += 2; continue; }
      k++;
    }
    if (args[k]?.v !== 'worktree' || args[k + 1]?.v !== 'remove') return null;
    return hit('D6', tdSplit(args.slice(k + 2)).targets, true, gcwd);
  }
  return null;
}

/** 명령 하나를 셸 문법으로 훑는다. `ctx.cwd` 는 `cd` 를 따라 바뀐다(감싼 꼴은 사본으로). */
function tdScan(src, shell, ctx, depth) {
  if (depth > TD_MAX_DEPTH) return { form: 'D7', target: '(감싼 깊이 초과)' };
  const pre = shell === 'ps' ? psSkeleton(stripDataBodies(src), { keepQuotedPipe: true })
    : shell === 'cmd' ? String(src) : execSkeleton(stripDataBodies(src), { keepQuotedPipe: true });
  for (const seg of tdSegments(pre, shell)) {
    const v = tdSegment(seg, shell, ctx, depth);
    if (v) return v;
  }
  return null;
}

/** @returns {null | {deny:true, rule:'tmp-delete', why:string}} — `shell` = 'bash' | 'ps'. 내부 오류는 삭제 낱말이 있을 때만 막는다. */
export function tmpDeleteViolation(cmd, shell = 'bash', meta = {}) {
  let v;
  try { v = tdScan(String(cmd), shell, { cwd: meta?.cwd ? String(meta.cwd) : null }, 0); }
  catch { v = TD_DELETE_WORD.test(String(cmd)) ? { form: '?', target: '(판정 중 내부 오류)' } : null; }
  if (!v) return null;
  return { deny: true, rule: 'tmp-delete',
    why: `\`C:\\tmp\` 아래(또는 그 조상)를 지우거나 대상 경로를 모르는 삭제다(꼴 ${v.form} · \`${v.target}\`) — `
      + `\`C:\\tmp\` 삭제는 \`node tools/tmp-rm.mjs 'C:\\tmp\\lumi-…'\` 한 꼴만 통과한다`
      + '(인자 하나 · 절대경로 · 파이프/리다이렉트 없음 · ORDERS §62 4 · 제안 0399)' };
}

/** @returns {{deny:boolean, why?:string, rule?:string}} */
export function decidePowerShell(cmd, meta = {}) {
  const exec = psSkeleton(stripDataBodies(cmd));
  // ★0342 §3 S4-b — 따옴표 안 `|` 를 그대로 둔 판. push · `add -A` · 배포(`raw`)만 이 판에도 댄다.
  const rawPipe = psSkeleton(stripDataBodies(cmd), { keepQuotedPipe: true });
  const whole = String(cmd).trim();
  if ((PS_GIT_PUSH.test(exec) || PS_GIT_PUSH.test(rawPipe)) && !PUSH_ALLOW.test(whole) && !PS_PUSH_ALLOW.test(whole)) {
    return { deny: true, rule: 'ps-push',
      why: 'PowerShell push 는 `git push [-u] origin [브랜치]` 또는 `git push origin <7~40자리 해시>:main`(K-017 ①) 만 통과한다 — 강제·삭제·다른 refspec/원격·이어 붙인 명령은 막는다' };
  }
  for (const r of DENY_PS) {
    if (r.deploy && ownDeploy(cmd, meta)) continue;
    if (r.re.test(exec) || (r.raw && r.re.test(rawPipe))) return { deny: true, why: r.why, rule: 'ps' };
  }
  const paths = psWriteTargets(cmd).filter((t) => !roundAllowed(t));
  for (const r of DENY_PATHS) {
    const hit = paths.find((t) => r.re.test(t));
    if (hit) return { deny: true, why: `${r.why} (PowerShell 쓰기 · \`${hit}\`)`, rule: 'ps-write' };
  }
  if (paths.some(supervisorOwned) && !isSupervisorAgent(meta)) {
    return { deny: true, rule: 'ps-owned', why: '감독 소유 파일 쓰기 — PowerShell (`읽은시각` 은 `Edit` 로 한 줄만)' };
  }
  const td = tmpDeleteViolation(cmd, 'ps', meta);   // tmp-delete(2026-11-03 · ORDERS §62 4)
  if (td) return td;
  return { deny: false };
}

/** @returns {{deny:boolean, why?:string, rule?:string}} */
export function decide(tool, input, meta = {}) {
  const path = String(input?.file_path || input?.filePath || '');
  const cmd = String(input?.command || '');

  if (tool === 'PowerShell' && cmd) return decidePowerShell(cmd, meta);

  if (tool === 'Bash' && cmd) {
    // ★데이터(히어독·메시지)를 뺀 뒤 **실행되는 부분만** 본다 — 금지어를 인용하는 것은 금지가 아니다.
    // ★그리고 따옴표 안 `|`·주석을 뺀 **뼈대**만 본다(0340 S1 ⓒ).
    const exec = execSkeleton(stripDataBodies(cmd));
    // ★0342 §3 S4-b — 따옴표 안 `|` 를 그대로 둔 판. push · `add -A` · 배포(`raw`)만 이 판에도 댄다.
    const rawPipe = execSkeleton(stripDataBodies(cmd), { keepQuotedPipe: true });
    for (const r of DENY_BASH) {
      if (r.push && PUSH_ALLOW.test(cmd.trim())) continue;
      if (r.deploy && ownDeploy(cmd, meta)) continue;
      if (r.re.test(exec) || (r.raw && r.re.test(rawPipe))) return { deny: true, why: r.why, rule: 'bash' };
    }
    // 셸로 금지 경로에 **쓰는** 형태 — 어림이다(못 보는 것을 적어 뒀다).
    if (BASH_FILE_WRITE.test(cmd)) {
      // ★0104 §2ⓐ 한시 예외에 든 경로는 금지 판정에서 뺀다(표 밖은 그대로 막는다).
      const paths = writeTargets(cmd).filter((t) => !roundAllowed(t));
      for (const r of DENY_PATHS) {
        const hit = paths.find((t) => r.re.test(t));
        if (hit) return { deny: true, why: `${r.why} (셸 우회 어림 탐지 · \`${hit}\`)`, rule: 'bash-write' };
      }
      if (paths.some(supervisorOwned) && !/읽은시각/.test(cmd) && !isSupervisorAgent(meta)) {
        return { deny: true, why: '감독 소유 파일 내용 편집 — 셸 우회 (`읽은시각` 칸만 예외)', rule: 'bash-owned' };
      }
    }
    // ★히어독·`-e` 안에서 저장소 파일을 고치는 것 — **도구를 쓰라**(0062 조건 3).
    const v = editorOnlyViolation(cmd);
    if (v) {
      return { deny: true, rule: 'editor-only',
        why: `\`${v}\` 를 **셸 안에서** 고치려 한다 — 히어독/\`-e\` 로 정규식·한글을 써 넣으면 `
          + '**조용히 깨진다**(0061 실측: 줄바꿈 2 · 리터럴 백스페이스 1). **`Edit`/`Write` 도구를 써라** '
          + '(산출물은 `_workspace/` 에 쓰면 통과한다)' };
    }
    const td = tmpDeleteViolation(cmd, 'bash', meta);   // tmp-delete(2026-11-03 · ORDERS §62 4)
    if (td) return td;
    return { deny: false };
  }

  if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool) && path) {
    if (QA_WRITE_AGENTS.includes(String(meta?.agentType || '')) && !qaWriteAllowed(path))
      return { deny: true, rule: 'qa-write', why: 'qa-verifier 는 `_workspace/` · `C:\\tmp\\` 아래만 쓴다(K-020)' };
    if (!roundAllowed(path))
      for (const r of DENY_PATHS) if (r.re.test(path)) return { deny: true, why: r.why, rule: 'path' };
    if (supervisorOwned(path)) {
      if (tool === 'Edit' && isReadAtOnlyEdit(input)) return { deny: false };
      if (isSupervisorAgent(meta)) return { deny: false };
      return { deny: true, rule: 'owned',
        why: '감독 소유 파일이다(`README §1-b`) — **`읽은시각` 한 칸만** 예외이고 그건 `Edit` 로 한 줄만 바꿔야 한다' };
    }
  }
  return { deny: false };
}

/**
 * ★**입력 필드 탐침**(0340 S2 · 한 번만) — PowerShell 입력 칸 이름(`tool_name`·`tool_input.command`)은 **문서·스키마로 정한 가정**이다.
 *   매처가 깨어난(S3) 첫 실제 호출에서 **키 이름만** 남겨 가정을 실측으로 바꾼다(명령 글자는 안 남긴다).
 *   조건: 도구 이름에 `powershell` · `session_id` 가 있다(= Claude Code 가 보낸 진짜 훅 입력 · 시험 호출은 안 남긴다) · 파일이 아직 없다.
 *   ⚠️ 실패는 삼킨다 — 탐침이 세션을 깨면 안 된다.
 */
function probeOnce(j) {
  try {
    if (!/powershell/i.test(String(j?.tool_name || j?.toolName || '')) || !j?.session_id) return;
    const dir = join(process.env.CLAUDE_PROJECT_DIR || process.cwd(), '_workspace', '0340', 's3');
    const file = join(dir, 'hook-input-probe.json');
    if (existsSync(file)) return;
    const ti = j.tool_input || j.toolInput || {};
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, JSON.stringify({
      at: new Date().toISOString(), tool_name: j.tool_name ?? j.toolName, keys: Object.keys(j).sort(),
      tool_input_keys: Object.keys(ti).sort(), command_type: typeof ti.command,
    }, null, 2) + '\n');
  } catch { /* 탐침은 조용히 실패한다 */ }
}

if (process.argv[1] && process.argv[1].endsWith('deny-guard.mjs')) {
  let raw = '';
  try { raw = readFileSync(0, 'utf8'); } catch { process.exit(0); }
  let j;
  try { j = JSON.parse(raw); } catch { process.exit(0); }   // 파싱 실패로 세션을 깨지 않는다
  probeOnce(j);
  const v = decide(j?.tool_name || j?.toolName || '', j?.tool_input || j?.toolInput || {},
    { agentType: j?.agent_type || j?.agentType || '', cwd: j?.cwd || '' });
  if (!v.deny) process.exit(0);
  process.stderr.write(`⛔ deny-guard: ${v.why}\n   (규칙 ${v.rule} · 필요하면 회차 지시서에 근거를 적고 감독에게 물어라)\n`);
  process.exit(2);
}
