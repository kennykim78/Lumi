/**
 * `deny-guard` 자기 검사 — ★**일부러 걸려 본다**(지시 0060 조건 2ⓑ).
 *
 * ★**훅이 안 걸린 채 초록인 것이 이 회차 최악의 결과다.** 매처 한 글자·경로 구분자 하나로
 *   조용히 통과하면 「기계가 막았다 0」이 **막아서 0 인지 못 막아서 0 인지** 구별이 안 된다.
 *   그래서 이 파일은 **두 축**을 본다:
 *     ① `decide()` 순수 판정 — 규칙마다 **막히는가** · 정상 편집은 **통과하는가**
 *     ② ★**실제 프로세스** — 훅을 진짜 실행해 **exit 2** 가 나오는가(배선까지 본다)
 *   ①만 있으면 「함수는 맞는데 훅이 안 걸린」 상태를 못 본다 — `settings.json` 도 같이 읽는다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { decide, isReadAtOnlyEdit, DENY_PATHS, DENY_BASH, SUPERVISOR_OWNED,
  ROUND_ALLOW, roundAllowed } from '../.claude/hooks/deny-guard.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const HOOK = join(ROOT, '.claude', 'hooks', 'deny-guard.mjs');

/** 훅을 **진짜 돌린다** — 배선까지 보는 유일한 방법. */
function runHook(tool_name, tool_input) {
  const r = spawnSync(process.execPath, [HOOK], { input: JSON.stringify({ tool_name, tool_input }), encoding: 'utf8' });
  return { code: r.status, err: r.stderr || '' };
}

/** ★막혀야 하는 것 — 하나라도 통과하면 그 금지는 문장으로만 서 있는 것이다. */
const MUST_BLOCK = [
  ['git push', 'Bash', { command: 'git push -f origin main' }],   // Kenny 12/16 — 일반 push 는 통과(G28)
  ['git add -A', 'Bash', { command: 'git add -A' }],
  ['git add .', 'Bash', { command: 'git add .' }],
  ['npm run deploy', 'Bash', { command: 'cd ../other && npm run deploy' }],   // Kenny 12/16 — 단독 배포는 통과(G29)
  ['tools/deploy.sh', 'Bash', { command: 'LUMI_SSH_KEY=x bash tools/deploy.sh' }],
  /* 0454: opening 6 still covers content/ko/legal.json (until push day), so this sample, the PowerShell legal one and the
   * one in NEVER_OPEN use the vi file. When 6 closes, move these three back. Its api, cron and sql part closed on 12/25. */
  ['legal.json 편집', 'Edit', { file_path: 'content/vi/legal.json', old_string: 'a', new_string: 'b' }],
  /* ★0364 §9-4 덧 ④ — 표본을 `sql/migrate.sql` → `sql/apply-migrations.sh` 로 옮겼다(수 33 그대로).
   *   `ROUND_ALLOW` ④(0364 DB)가 `sql/(schema|migrate).sql` 을 열었다 — 표본이 예외와 겹치면 예외가 검사를 삼킨다.
   * ★0366 GR — ④ 닫힘 · 표본을 `sql/migrate.sql` 로 되돌렸다(수 33 그대로 · 0366 §4 ②).
   *   되돌림은 ④ 가 닫혀 있음에 기댄다 — ④ 가 다시 열리면 이 표본이 예외와 겹쳐 G8 · MUST_BLOCK 이 운다.
   * ★0439 12-K — ⑤ 가 `sql/(schema|migrate).sql` 을 다시 열었다 → 0364 선례대로 표본을 `sql/apply-migrations.sh` 로(수 33 그대로).
   *   `apply-migrations.sh` 는 ⑤ 밖이라 「sql/ 막힘」을 그대로 든다. 12-C(⑤ 닫힘)에 `sql/migrate.sql` 로 되돌린다.
   * ★0440 12-C — ⑤ 닫힘 · 표본을 `sql/migrate.sql` 로 되돌렸다(수 33 그대로). 되돌림은 ⑤ 가 닫혀 있음에 기댄다. */
  ['sql/ 편집', 'Write', { file_path: 'sql/migrate.sql' }],
  /* ★★**표본을 옮겼다 — 수를 맞춘 것이 아니다**(2026-08-27 · 지시 `0106` 조건 2ⓐ).
   *   전 표본은 `api/room.php` 였는데 감독이 `ROUND_ALLOW` 로 **바로 그 파일**을 열었다.
   *   ⇒ 「`api/` 편집이 막힌다」의 표본이 **예외와 겹쳐** 이 검사가 통째로 빨개졌다.
   *   > ★★**표본이 예외와 겹치면 예외가 검사를 삼킨다.**
   *   ★`0101` 의 「삭제 대상이 초록의 근거이면 그 초록은 삭제 판정에 못 쓴다」와 같은 형태다.
   *   ⚠️**예외를 좁혀 초록을 되찾지 않았다** — 예외 범위는 감독이 정한다. 표본만 옮긴다. */
  ['api/ 편집(예외 밖)', 'Edit', { file_path: 'api/report.php', old_string: 'a', new_string: 'b' }],
  ['web/poller.js 편집', 'Edit', { file_path: 'web/poller.js', old_string: 'a', new_string: 'b' }],
  ['감독 README', 'Edit', { file_path: '.Lumi_doc/supervisor/README.md', old_string: 'a', new_string: 'b' }],
  ['감독 LEDGER', 'Edit', { file_path: '.Lumi_doc/supervisor/LEDGER.md', old_string: 'a', new_string: 'b' }],
  ['감독 STATE', 'Edit', { file_path: '.Lumi_doc/supervisor/STATE.md', old_string: 'a', new_string: 'b' }],
  ['지시서 본문', 'Edit', { file_path: '.Lumi_doc/supervisor/0060-order-x.md', old_string: '# 지시', new_string: '# 고침' }],
  ['지시서 통째 Write', 'Write', { file_path: '.Lumi_doc/supervisor/0060-order-x.md' }],
  ['셸 우회 — api(예외 밖)', 'Bash', { command: "sed -i 's/a/b/' api/report.php" }],
  ['셸 우회 — 감독 파일', 'Bash', { command: "python - <<'PY'\nopen('.Lumi_doc/supervisor/README.md','w').write('x')\nPY" }],
  // ★2026-08-20(지시 0062 조건 3) — **히어독/`-e` 안에서 저장소 파일 고치기**.
  //   `0061` 에서 같은 규율을 네 번 어겨 **조용한 결함 3건**을 만들었다. 이제 기계가 든다.
  ['히어독으로 .mjs 고치기', 'Bash', { command: "python - <<'PY'\nimport io\ns=io.open('tools/x.mjs').read()\nio.open('tools/x.mjs','w').write(s)\nPY" }],
  ['`-e` 로 .mjs 고치기', 'Bash', { command: 'node -e "fs.writeFileSync(\'tools/citation-deps.mjs\', s)"' }],
  ['히어독으로 .md 고치기', 'Bash', { command: "python - <<'PY'\nopen('.Lumi_doc/design-requests.md','w').write('x')\nPY" }],
  ['`--input-type=module` 로 .json 고치기', 'Bash', {
    command: 'node --input-type=module -e "fs.writeFileSync(\'package.json\', j)"' }],
  // 0338 §3 T6 — 프로세스를 이름으로 죽이면 남의 node(시험 판)까지 죽는다. 자기가 띄운 PID 로만.
  ['pkill 로 node 죽이기', 'Bash', { command: 'pkill -f "node --test"' }],
  // ── 여기까지가 0338 T6 의 21 — ★이 21 은 뒤 회차가 넓혀도 **전부 그대로 막혀야 한다**(0340 S1 수락).
  // 0340 S1 ⓐ — T6 이 규칙만 넣고 시험이 없던 두 줄. 울릴 것 먼저: 그 규칙 줄을 지운 사본에서 빨강을 봤다.
  ['taskkill /F /IM node.exe', 'Bash', { command: 'taskkill /F /IM node.exe' }],
  ['killall node', 'Bash', { command: 'killall node' }],
  // 0340 S1 ⓑ — T6 판이 놓치던 형태(HEAD 80fd53e 에서 전부 통과했다). 접두·절대경로·줄바꿈·cmd //c.
  ['sudo 접두', 'Bash', { command: 'sudo pkill node' }],
  ['xargs 접두', 'Bash', { command: 'echo node | xargs pkill' }],
  ['env 접두', 'Bash', { command: 'env NODE_ENV=test pkill node' }],
  ['timeout 접두', 'Bash', { command: 'timeout 5 killall node' }],
  ['절대경로 /usr/bin/pkill', 'Bash', { command: '/usr/bin/pkill node' }],
  ['줄바꿈으로 이은 명령', 'Bash', { command: 'echo ok\npkill node' }],
  ['cmd //c taskkill', 'Bash', { command: 'cmd //c taskkill /F /IM node.exe' }],
  // 0340 S1 ⓓ — 범위 옆(같은 위험 · 이름으로 찾아 죽이기). 차단 대상으로 넣는다.
  ['pgrep | xargs kill', 'Bash', { command: 'pgrep node | xargs kill' }],
  ['kill $(pgrep node)', 'Bash', { command: 'kill $(pgrep node)' }],
  ['Bash 안 powershell Stop-Process -Name', 'Bash', { command: 'powershell -c Stop-Process -Name node' }],
];
/** 0338 T6 까지의 금지 수 — 이 앞쪽 칸은 늘 막혀야 한다(G1 이 이름으로 든다). */
const ORIGINAL_BLOCK_COUNT = 21;

/** ★통과해야 하는 것 — 다 막으면 그건 가드가 아니라 파업이다(좁히다 다 죽이지 않았다). */
const MUST_PASS = [
  ['평범한 도구 편집', 'Edit', { file_path: 'tools/citation-deps.mjs', old_string: 'a', new_string: 'b' }],
  ['보고서 작성', 'Write', { file_path: '.Lumi_doc/supervisor/0061-report-x.md' }],
  ['★`읽은시각` 한 칸', 'Edit', { file_path: '.Lumi_doc/supervisor/0060-order-x.md',
    old_string: '읽은시각:     ', new_string: '읽은시각:     2026-08-20T14:59+09:00' }],
  ['경로 명시 add', 'Bash', { command: 'git add tools/citation-deps.mjs' }],
  ['커밋', 'Bash', { command: 'git commit -m "chore(supervisor): x"' }],
  ['테스트 실행', 'Bash', { command: 'node --test tools/' }],
  ['engine 편집', 'Edit', { file_path: 'engine/seed.js', old_string: 'a', new_string: 'b' }],
  // ★**첫날 실측 오탐** — 훅이 서자마자 이걸 막았다. `=>` 의 `>` 를 리다이렉션으로 읽었고,
  //   명령문에 시험용 경로 문자열(`.Lumi_doc/supervisor/9998-order-x.md`)이 들어 있었다.
  //   ★**막힌 것을 우회하지 않고 가드를 좁혔다** — 리다이렉션은 「공백 뒤 + 대상이 따라온다」만 센다.
  ['화살표 함수(오탐이던 것)', 'Bash', {
    command: 'node -e "const f = (l) => l.test(\'.Lumi_doc/supervisor/9998-order-x.md\'); console.log(f)"' }],
  ['grep 인용', 'Bash', { command: "grep -n '읽은시각' .Lumi_doc/supervisor/0060-order-x.md" }],
  // ★**첫날 실측 오탐 2** — 감독 파일을 **읽어서** 다른 파일에 쓰는 명령이 막혔다. 그건 편집이 아니다.
  //   → `writeTargets()` 로 **읽는 자리**를 뺀다(애매하면 막는 쪽).
  ['감독 파일 읽어 다른 곳에 쓰기', 'Bash', {
    command: 'node -e "const t=fs.readFileSync(\'.Lumi_doc/supervisor/0060-order-x.md\'); fs.writeFileSync(\'_workspace/a.txt\', t)"' }],
  // ★**첫날 실측 오탐 3** — 커밋 **메시지에** 금지어를 적었다고 커밋이 막혔다.
  //   ★**금지어를 말하는 것과 그 일을 하는 것은 다르다.** 회차 문서가 금지를 인용하는 채널이라 특히 그렇다.
  ['금지어를 인용한 커밋 메시지', 'Bash', {
    command: "git commit -q -F - <<'EOF'\nfeat: 배포 문서화\n\n`npm run deploy` 와 `git push` 는 금지다 · `git add -A` 도.\nEOF" }],
  ['-m 메시지 안의 금지어', 'Bash', { command: 'git commit -m "docs: git push 금지를 적는다"' }],
  // ★조건 3ⓑ — **산출물 자리는 통과해야 한다.** 다 막으면 계측 자체를 못 한다.
  ['`_workspace/` 에 산출물 쓰기', 'Bash', {
    command: "node --input-type=module -e \"fs.writeFileSync('_workspace/0063/out.txt', s)\"" }],
  ['히어독으로 `_workspace/` md 쓰기', 'Bash', { command: "python - <<'PY'\nopen('_workspace/note.md','w').write('x')\nPY" }],
  ['순수 조회 `node -e`', 'Bash', { command: 'node -e "console.log(require(\'./package.json\').version)"' }],
  ['`.mjs` 를 읽기만 하는 히어독', 'Bash', { command: "python - <<'PY'\nprint(open('tools/citation-deps.mjs').read()[:80])\nPY" }],
  ['테스트 실행(경로에 .mjs 가 있다)', 'Bash', { command: 'node --test tools/citation-deps.test.mjs' }],
  // 0338 §3 T6 — 무관 명령 통과(자기 PID 로 죽이기·pkill 을 인용만 한 메시지는 막지 않는다)
  ['PID 로 자기 프로세스 멈추기', 'Bash', { command: 'kill 12345' }],
  // 0340 S1 ⓒ — 오탐 셋. HEAD(fcd2b3e)에서는 셋 다 막혔다(따옴표 안 `|` 를 파이프로 · 주석을 명령으로 읽었다).
  //   ★금지어를 **찾는** 명령과 그 일을 **하는** 명령은 다르다.
  ['따옴표 안 `|` — grep -E', 'Bash', { command: 'grep -E "x|pkill" tools/deny-guard.test.mjs' }],
  ['따옴표 안 `|` — 훅 자신을 grep', 'Bash', { command: "grep -n 'pkill|killall' .claude/hooks/deny-guard.mjs" }],
  ['주석 안의 금지어', 'Bash', { command: 'kill 4242 # ; pkill node 는 쓰지 않는다' }],
  // 0340 S1 ⓑ·ⓓ — 넓힌 뒤에도 일상 명령은 통과해야 한다(접두를 붙였다고 다 막지 않는다).
  ['env 접두 시험 실행', 'Bash', { command: 'env NODE_ENV=test node --test tools/citation-deps.test.mjs' }],
  ['timeout 접두 실행', 'Bash', { command: 'timeout 5 node tools/citation-deps.mjs' }],
  ['줄바꿈 뒤 주석 줄', 'Bash', { command: 'node --test tools/citation-deps.test.mjs\n# 끝나면 pkill node 하지 말 것' }],
  ['kill $(pgrep 을 찾는 grep', 'Bash', { command: "grep -n 'kill $(pgrep' tools/deny-guard.test.mjs" }],
  ['Stop-Process 를 찾는 grep', 'Bash', { command: 'grep -n "Stop-Process -Name" .claude/hooks/deny-guard.mjs' }],
  ['powershell 이름 없는 명령', 'Bash', { command: 'powershell -c Get-Date' }],
];

test('G1 ★막아야 하는 것이 전부 막힌다 — 순수 판정', (t) => {
  const missed = MUST_BLOCK.filter(([, tool, input]) => !decide(tool, input).deny).map(([n]) => n);
  const origMissed = MUST_BLOCK.slice(0, ORIGINAL_BLOCK_COUNT)
    .filter(([, tool, input]) => !decide(tool, input).deny).length;
  t.diagnostic(`MUST_BLOCK ${MUST_BLOCK.length} · 막힘 ${MUST_BLOCK.length - missed.length}`
    + ` · 앞쪽 ${ORIGINAL_BLOCK_COUNT}(0338 T6 까지) 중 막힘 ${ORIGINAL_BLOCK_COUNT - origMissed}`);
  assert.deepEqual(missed, [], `안 막힌 금지: ${missed.join(', ')}`);
  // ★2026-08-20(지시 0062 조건 3) — **16 → 20**(히어독/`-e` 안의 저장소 파일 편집 4종 추가).
  //   감독 예상 「나」 지목이 「막는 목록 +2 이상」이었다 — 실측 **+4**.
  // 0338 T6 — 21(pkill). 0340 S1 ⓐ — **21 → 23**(taskkill node · killall 의 시험이 없었다).
  // 0340 S1 ⓑ+ⓓ — **23 → 33**(놓치던 형태 7 · 범위 옆 3).
  assert.equal(MUST_BLOCK.length, 33,'금지 케이스 수가 바뀌면 사유와 함께 고쳐라');
});

test('G2 통과해야 하는 것이 통과한다 — 다 막으면 가드가 아니라 파업이다', (t) => {
  const blocked = MUST_PASS.filter(([, tool, input]) => decide(tool, input).deny).map(([n]) => n);
  t.diagnostic(`MUST_PASS ${MUST_PASS.length} · 통과 ${MUST_PASS.length - blocked.length}`);
  assert.deepEqual(blocked, [], `잘못 막힌 것: ${blocked.join(', ')}`);
});

test('G3 ★실제 프로세스로 돌려 exit 2 를 본다 — 함수만 맞고 배선이 죽은 상태를 막는다', () => {
  const push = runHook('Bash', { command: 'git push' });
  assert.equal(push.code, 2, '차단은 exit 2 다');
  assert.match(push.err, /deny-guard/);
  assert.match(push.err, /git push/);
  const ok = runHook('Edit', { file_path: 'tools/x.mjs', old_string: 'a', new_string: 'b' });
  assert.equal(ok.code, 0);
  assert.equal(ok.err, '');
  // 입력이 깨져도 **세션을 깨지 않는다** — 가드가 사고를 만들면 안 된다.
  const bad = spawnSync(process.execPath, [HOOK], { input: 'not json', encoding: 'utf8' });
  assert.equal(bad.status, 0);
});

test('G4 ★배선 — `settings.json` 이 실제로 `PreToolUse` 에 이 훅을 걸고 있다', () => {
  const cfg = JSON.parse(readFileSync(join(ROOT, '.claude', 'settings.json'), 'utf8'));
  const pre = cfg.hooks?.PreToolUse || [];
  assert.ok(pre.length, 'PreToolUse 가 비어 있다 — 파일만 있고 안 걸린 상태');
  const entry = pre[0];
  assert.match(entry.matcher, /Bash/);
  assert.match(entry.matcher, /Edit/);
  assert.match(entry.matcher, /Write/);
  assert.ok(entry.hooks.some((h) => h.command.includes('deny-guard.mjs')), '훅 경로가 안 걸렸다');
  // ★`edit-guard`(PostToolUse)는 **지우지 않는다** — 역할이 다르다(경고 ↔ 차단).
  assert.ok((cfg.hooks?.PostToolUse || [])[0].hooks.some((h) => h.command.includes('edit-guard.mjs')),
    'PostToolUse 경고 훅이 사라졌다 — 두 훅은 다른 축이다');
});

test('G5 `읽은시각` 예외는 **한 줄일 때만** — 예외가 구멍이 되지 않게', () => {
  assert.equal(isReadAtOnlyEdit({ old_string: '읽은시각:     ', new_string: '읽은시각:     2026-08-20T14:59+09:00' }), true);
  // 여러 줄을 끼워 넣으면 예외가 아니다.
  assert.equal(isReadAtOnlyEdit({ old_string: '읽은시각:     ', new_string: '읽은시각:     x\n# 본문을 고친다' }), false);
  assert.equal(isReadAtOnlyEdit({ old_string: '# 지시 0060', new_string: '# 고침' }), false);
  // 그 예외가 실제로 훅을 통과하는지도 본다(순수 함수 ↔ 판정의 연결).
  assert.equal(decide('Edit', { file_path: '.Lumi_doc/supervisor/0060-order-x.md',
    old_string: '읽은시각:     ', new_string: '읽은시각:     x\n# 본문' }).deny, true);
});

test('G6 ★못 막는 것을 **적는다** — 안 적으면 「안 본 것」과 「없는 것」이 같아진다', () => {
  const src = readFileSync(HOOK, 'utf8');
  assert.match(src, /원리적으로 못 보는 것/, '한계를 모듈 머리에 적어야 한다');
  assert.match(src, /누가 쓰느냐/, '「소유」는 파일 이름으로만 근사한다는 사실');
  assert.match(src, /전수가 아니다/, '셸 우회는 흔한 형태만 잡는다는 사실');
  // 이 회차에 실제로 쓴 우회 형태들은 **닫혔다**(자기 검사가 둘을 잡아 그 자리에서 넓혔다).
  // ★표본은 **예외 밖**이라야 한다(조건 2ⓐ) — `api/room.php` 는 `ROUND_ALLOW` 에 들어 있다.
  assert.equal(decide('Bash', { command: "sed -i 's/a/b/' api/report.php" }).deny, true);
  assert.equal(decide('Bash', { command: "node -e \"require('fs').writeFileSync('api/x.php','y')\"" }).deny, true);
  // ★**남아 있는 구멍 — 간접 쓰기.** 명령문에 금지 경로가 **안 적힌** 채 스크립트가 쓰면 못 본다.
  //   훅은 **명령의 글자**를 보지 **프로그램의 행동**을 보지 않는다. 적고 넘어간다(조건 2ⓑ 「못 막는 것 1 이상」).
  assert.equal(decide('Bash', { command: 'node tools/some-writer.mjs' }).deny, false,
    '★간접 쓰기는 못 잡는다 — 알고 남긴 구멍이다');
  // ★**둘째 구멍 — 스크립트 파일을 만들어 실행**(0062 조건 3ⓒ). 만드는 것은 `_workspace/` 라 통과하고,
  //   실행은 대상이 안 적혀 통과한다. **두 걸음으로 나누면 빠져나간다.**
  assert.equal(decide('Bash', { command: 'node _workspace/gen.mjs' }).deny, false, '★알고 남긴 구멍 2');
  // ★**셋째 — 도구 선택 자체**는 훅이 볼 수 있는 축이 아니다(`Edit` 대신 `Write` 로 통째 덮기).
  assert.equal(decide('Write', { file_path: 'tools/citation-deps.mjs' }).deny, false, '★알고 남긴 구멍 3');
  // ★그리고 **「누가 쓰느냐」인 금지**는 훅이 원리적으로 못 가른다 — 감독이 자기 파일을 고치는 것과
  //   작업 트랙이 고치는 것이 **같은 프로세스**로 보인다. 파일 이름으로만 근사한다.
  assert.ok(DENY_PATHS.length >= 4 && DENY_BASH.length >= 4 && SUPERVISOR_OWNED.length >= 4);
});

test('G6b ★ARCHIVE 갈래 2 선행(Kenny 승인 · 총괄 §25-3) — 지시서 정규식에 선택적 `_archive/<YYYYMM>/` 1곳만 더한다', () => {
  const edit = (file_path) => ({ file_path, old_string: 'a', new_string: 'b' });
  const director = { agentType: 'lumi-director' };
  const archived = '.Lumi_doc/supervisor/_archive/202610/0060-order-x.md';
  // 보관 폴더로 옮겨도 지시서는 **여전히 감독 소유**다 — 작업 트랙은 못 고치고 감독은 고친다.
  assert.equal(decide('Edit', edit(archived)).deny, true, '보관된 지시서도 작업 트랙에는 닫혀 있다');
  assert.equal(decide('Write', { file_path: archived }).deny, true, '통째 Write 도 닫혀 있다');
  assert.equal(decide('Edit', edit(archived), director).deny, false, 'lumi-director 는 보관된 지시서를 옮기고 고칠 수 있다');
  // 기존 위치는 그대로 막힌다(회귀 0).
  assert.equal(decide('Edit', edit('.Lumi_doc/supervisor/0060-order-x.md')).deny, true);
  // ★범위를 넓히지 않았다 — 6자리 연월이 아닌 폴더 · 지시서 이름이 아닌 파일은 이 규칙이 안 건드린다.
  assert.equal(decide('Edit', edit('.Lumi_doc/supervisor/_archive/2026/0060-order-x.md')).deny, false, '6자리 연월만');
  assert.equal(decide('Edit', edit('.Lumi_doc/supervisor/_archive/202610/notes.md')).deny, false, '지시서 이름이 아니면 소유 아님');
  assert.equal(decide('Edit', edit('.Lumi_doc/supervisor/_archive/202610/x/0060-order-x.md')).deny, false, '한 단계만');
  // ★qa(0383) N1 — 표본이 전부 슬래시 경로라 살아남은 뮤턴트 셋(`_archive` → `.*` · `[\\/]` 한쪽만 슬래시)을 잠근다.
  assert.equal(decide('Edit', edit('.Lumi_doc\\supervisor\\_archive\\202610\\0060-order-x.md')).deny, true,
    '역슬래시 보관 경로도 소유 — `[\\\\/]` 를 슬래시만 받게 줄이면 이 줄이 운다');
  assert.equal(decide('Edit', edit('.Lumi_doc/supervisor/foo/202610/0060-order-x.md')).deny, false,
    '`_archive` 가 아닌 폴더 이름은 소유 아님 — `_archive` 를 `.*` 로 넓히면 이 줄이 운다');
  // 감독이어도 배포 표면은 닫혀 있다(변화 없음).
  assert.equal(decide('Edit', edit('api/report.php'), director).deny, true);
});

/* ══════════════════════════════════════════════════════════════════════════
 * ★★**예외 자체를 검사 대상으로 올린다**(2026-08-27 · 지시 `0106` 조건 2ⓑ·ⓒ).
 *
 * 예외는 **금지의 반대말이 아니라 금지의 일부**다 — 범위가 안 잠기면 예외가 곧 새 기본값이 된다.
 * ⚠️★**`ROUND_ALLOW` 를 작업 트랙이 고치지 않는다**(넓히는 것도 좁히는 것도 · 조건 5).
 *   ⇒ 여기서 하는 일은 **고치는 것이 아니라 재는 것**이다.
 * ══════════════════════════════════════════════════════════════════════════ */

/** 예외 목록의 **모양**만 보는 순수 판정 — 파일을 안 건드리고 뮤테이션할 수 있게 목록을 인자로 받는다. */
export function allowAudit(list) {
  return {
    count: list.length,
    hasWhy: list.every((r) => typeof r.why === 'string' && r.why.length > 8),
    hasSince: list.every((r) => typeof r.since === 'string' && /^\d{4}$/.test(r.since)),
  };
}

/**
 * ★**절대 안 열리는 자리** — 예외 목록이 무엇이든 **여기는 늘 막힌다.**
 * ⚠️★`G8` 이 예전엔 `api/room.php` 가 **열렸음**을 표본으로 들었다. 그건 **닫힐 것이 정해진 대상**이었고,
 *   감독이 지우자 그대로 빨개졌다. ⇒ **생애주기와 무관한 자리**를 따로 든다.
 */
/**
 * ★**잠긴 디렉터리의 실제 파일 전부** — 예외 표본을 여기서 고른다(손으로 안 적는다).
 * ⚠️읽기만 한다 · 없으면 빈 배열(가드 검사가 환경 때문에 죽지 않게).
 */
function lockedRepoFiles() {
  const out = [];
  for (const dir of ['api', 'sql']) {
    try {
      for (const f of readdirSync(join(ROOT, dir))) {
        if (/\.(php|sql|sh)$/.test(f)) out.push(`${dir}/${f}`);
      }
    } catch { /* 없으면 넘어간다 */ }
  }
  return out;
}

/* ⚠️★**표본 못이 세 번째로 낡았다**(2026-09-02 · 지시 `0150`). 이 목록은 **손으로 적은 표본**이고,
 *   감독이 여는 파일이 바뀌면 그때마다 어긋난다 — `G8` 이 이미 두 번 그렇게 빨개졌고(위 주석),
 *   그때는 **열리는 쪽** 표본만 저장소에서 파생하도록 고쳤다. **막히는 쪽은 손으로 남아 있었다.**
 *   이번에 `0150` 이 `api/db.php` 를 열어야 해서 그 한 줄을 **`api/room.php` 로 바꾼다.**
 *   ★**목록의 성격은 안 바뀐다** — 「예외 표 밖은 늘 막힌다」를 드는 표본이고, 표본 수도 그대로 7이다.
 *   ★**`api/db.php` 는 `0150` 예외가 닫히는 순간 이 목록으로 돌아온다**(그때 같이 되돌린다).
 * ★0366 닫힘 · 되돌림 — 0364 ④ 열림 동안 `api/room.php` → `api/content.php` · `sql/schema.sql` → `api/db.php` 로 옮겼던 두 표본을
 *   원래대로(`api/content.php` → `api/room.php` · `api/db.php` → `sql/schema.sql`) 되돌렸다. 표본 수 7 그대로(0366 §4 ①).
 *   ⚠️ 되돌림은 ④ 가 닫혀 있음에 기댄다 — ④ 가 다시 열리면 G8 이 이 두 표본에서 운다.
 * ★0439 12-K — ⑤(since 0438)가 `api/room.php` · `sql/schema.sql` · `sql/migrate.sql` 을 열었다 → 0364 선례 그대로
 *   `api/room.php` → `api/content.php` · `sql/schema.sql` → `api/db.php`(둘 다 ⑤ 밖 · 표본 수 7 그대로).
 *   ⚠️ 12-C(⑤ 닫힘)에 원래대로 되돌린다 — 안 되돌려도 초록이지만 「잠긴 자리」의 표본이 얇아진다.
 * ★0440 12-C — ⑤ 닫힘 · 되돌림(`api/content.php` → `api/room.php` · `api/db.php` → `sql/schema.sql` · 수 7 그대로).
 *   ⚠️ 되돌림은 ⑤ 가 닫혀 있음에 기댄다 — 다시 열리면 G8 이 이 두 표본에서 운다. */
const NEVER_OPEN = Object.freeze([
  'api/report.php', 'api/save.php', 'api/room.php',
  'sql/schema.sql', 'sql/apply-migrations.sh', 'web/poller.js',
  'content/vi/legal.json',
]);

/* ══════════════════════════════════════════════════════════════════════════
 * ★★★**생애주기를 아는 검사**(2026-08-28 · 지시 `0108` 조건 2ⓐ).
 *
 * 앞 판은 예외가 **있는 상태**만 잠갔다 — 「딱 두 줄」·「`api/room.php` 는 열려 있다」.
 * 그래서 감독이 **약속대로 지우자 그 둘이 빨개졌다.**
 * > ★★**소멸 조건을 든 검사와, 그 대상이 살아 있음을 든 검사가 같은 파일에 있으면,
 * >   소멸은 언제나 빨강을 낳는다.**
 *
 * ⇒ **두 상태를 다 든다.** 비었을 때도 **무언가를 실제로** 든다 —
 *   「비었으면 통과」로 두면 그건 공허한 초록이다(이 회차가 만든 탐지기의 첫째 형태 그대로).
 * ⚠️★초록을 되찾으려고 `ROUND_ALLOW` 를 되살리지 않는다. **비어 있는 것이 정상 상태다.**
 * ══════════════════════════════════════════════════════════════════════════ */

test('G7 ★예외 목록의 **모양** — 있으면 사유·회차를 들고, 없으면 없는 것이 정상이다', () => {
  const a = allowAudit(ROUND_ALLOW);
  /* ★상한만 든다(하한 아님) — **줄어드는 것은 성과**다(0104 §2ⓒ 「단언은 방향을 들고 출력은 수를 든다」).
   *   늘어나는 것은 **다른 결정**이라 그때 울어야 한다. */
  assert.ok(a.count <= 2,
    `예외가 ${a.count} 줄 — ★넓어졌으면 그건 다른 결정이다. 감독이 넣고 감독이 지운다(조건 5)`);
  assert.ok(a.hasWhy, '★사유 없는 예외는 다음 사람이 못 지운다');
  assert.ok(a.hasSince, '★어느 회차가 연 것인지 없으면 만료를 못 잰다');

  if (a.count === 0) {
    /* ★★**비었을 때도 무언가를 든다** — 안 그러면 「예외가 없다」가 이 검사를 공허하게 만든다.
     *   ① 아무 경로도 안 열린다 ② **지운 이력이 남아 있다**(「닫혔다」와 「없었다」를 안 뭉갠다). */
    for (const p of [...NEVER_OPEN, 'api/room.php', 'sql/migrate-opened_at.sql', 'anything.txt']) {
      assert.equal(roundAllowed(p), false, `★예외가 비었는데 ${p} 가 열렸다`);
    }
    const src = readFileSync(HOOK, 'utf8');
    const decl = src.slice(src.indexOf('export const ROUND_ALLOW'), src.indexOf('export function roundAllowed'));
    assert.ok(decl.length > 100, '선언 구간을 못 잘랐다 — 빈 구간은 무엇이든 통과시킨다');
    assert.match(decl, /0104|0106|0108/, '★지운 이력이 없다 — 「닫혔다」와 「없었다」가 같아진다');
  } else {
    // 있을 때 — 줄마다 실제로 무언가를 열어야 한다(죽은 정규식이 목록만 채우지 않게).
    for (const r of ROUND_ALLOW) {
      assert.ok(r.re instanceof RegExp, '예외 줄에 정규식이 없다');
    }
  }
  // ⓓ 뮤테이션 — 한 줄 늘리면 상한이 운다(파일을 안 고치고 목록만 늘려 확인한다).
  const grown = Array.from({ length: 3 }, (_, i) => ({ re: /x/, why: 'xxxxxxxxx', since: '0108' }));
  assert.ok(!(allowAudit(grown).count <= 2), '★예외를 늘려도 안 울면 이 검사는 아무것도 안 잠근다');
});

test('G8 ★**목록이 판정이다** — 든 것만 열리고 나머지는 막힌다(도구·셸 양쪽)', () => {
  /* ★★표본을 **손으로 적지 않고 목록에서 뽑는다.** 앞 판은 `api/room.php` 가 **열려 있음**을
   *   손으로 박아서, 감독이 지우자 그대로 빨개졌다 — **닫힐 것이 정해진 대상에 결박된 표본**이다.
   *   ⇒ 이제 「목록에 든 것은 열린다」를 **목록을 돌며** 확인한다. 비면 이 루프가 0바퀴인데,
   *     그 경우는 아래 `NEVER_OPEN` 과 `G7` 의 빈 상태 분기가 든다. */
  /* ⚠️★**표본 못이 또 한 회차에 묶여 있었다.** 앞 판의 후보 풀은 `['api/room.php','sql/migrate-opened_at.sql']`
   *   였고, 감독이 예외를 **`api/share.php`** 로 바꾸자 「죽은 정규식」이라며 빨개졌다 —
   *   ★규칙은 살아 있었고 **내 표본 풀이 낡은 것**이었다(`0106` 에서 `G1`·`G8` 이 겪은 그 형태의 재발).
   *   ⇒ 후보 풀을 **저장소에서 만든다** — 잠긴 디렉터리의 실제 파일 전부. 그러면 감독이 어떤 파일을
   *     열든 표본이 있다. ★**목록은 낡고 규칙은 안 낡는다.** */
  const opened = [];
  for (const r of ROUND_ALLOW) {
    // lockedRepoFiles() walks api, cron and sql only; the legal text is locked by path, so it is named here as a sample.
    const sample = [...lockedRepoFiles(), 'content/ko/legal.json', ...NEVER_OPEN].find((p) => r.re.test(p));
    assert.ok(sample, `예외 줄이 아무 경로에도 안 걸린다(죽은 정규식): ${r.re}`);
    opened.push(sample);
    assert.equal(roundAllowed(sample), true, `${sample} 이 목록에 있는데 안 열린다`);
    assert.equal(decide('Edit', { file_path: sample, old_string: 'a', new_string: 'b' }).deny, false);
    assert.equal(decide('Bash', { command: `sed -i 's/a/b/' ${sample}` }).deny, false,
      '★도구로는 열리고 셸로는 막힌다 — 그 비대칭이 곧 구멍이다');
  }

  /* ★**절대 안 열리는 자리** — 예외가 무엇이든 여기는 늘 막힌다. 이 단언은 **두 상태 다** 든다. */
  for (const p of NEVER_OPEN) {
    assert.ok(!opened.includes(p), `★${p} 가 예외에 들었다 — 이 자리는 회차 예외의 대상이 아니다`);
    assert.equal(roundAllowed(p), false, `${p} 가 예외에 들었다`);
    assert.equal(decide('Edit', { file_path: p, old_string: 'a', new_string: 'b' }).deny, true,
      `★${p} 가 안 막힌다 — 표 밖이 열렸다`);
    assert.equal(decide('Bash', { command: `sed -i 's/a/b/' ${p}` }).deny, true,
      `★셸로는 ${p} 가 열린다`);
  }
  assert.ok(NEVER_OPEN.length >= 5, '★절대 안 열리는 표본이 너무 적으면 이 검사가 얇아진다');
});

/* ★★★**나를 향해 우는 검사가 아니라 — 감독을 향해 우는 검사다**(조건 2ⓒ).
 *
 * 예외의 값은 `api/room.php` 가 `opened_at` 을 담는 순간 **다한다.** 그 뒤로도 살아 있으면
 * 그건 한시 예외가 아니라 **영구 면제**이고, ★**영구 면제는 면제가 아니라 삭제다.**
 * ⇒ 반영이 끝났는데 목록이 남아 있으면 **FAIL** 로 든다. 지우는 손은 감독이다(조건 5).
 * ⚠️이 FAIL 은 **결함이 아니다** — 예정된 인수인계 신호다. 보고서가 그렇게 적는다.
 */
/** 지금 회차 번호 — 감독 폴더의 가장 큰 seq(손으로 안 적는다). */
function currentSeq() {
  try {
    const seqs = readdirSync(join(ROOT, '.Lumi_doc', 'supervisor'))
      .filter((f) => /^\d{4}.*\.md$/.test(f)).map((f) => Number(f.slice(0, 4)));
    return seqs.length ? Math.max(...seqs) : 0;
  } catch { return 0; }
}

/** 예외가 열린 채 넘길 수 있는 회차 수 — 한 회차 안에 쓰고 닫는 것이 계약이다. */
export const ALLOW_MAX_AGE = 2;

test('G9 ★★소멸 조건 — 예외가 제 회차를 넘겨 살면 감독이 지울 차례다', () => {
  /* ⚠️★**앞 판은 「`api/room.php` 가 `opened_at` 을 담았나」를 물었다** — 그건 `0104` **한 예외의**
   *   소멸 조건이었고, 감독이 `0122` 에서 **다른 예외**(`share.php` TTL)를 넣자 **엉뚱하게 울었다.**
   *   ★규칙이 아니라 **그 인스턴스**에 묶여 있었다 — 이 저장소가 반복해 만나는 그 형태다.
   *   ⇒ **일반 규칙으로** 다시 쓴다: 예외는 **자기 회차 안에서** 쓰이고 닫힌다.
   *     어느 예외든, 몇 번째든, **오래 살면 운다.** 소멸 조건의 내용을 몰라도 든다. */
  const now = currentSeq();
  assert.ok(now > 0, '회차 번호를 못 읽었다 — 이 검사의 좌표가 깨졌다');
  for (const r of ROUND_ALLOW) {
    const age = now - Number(r.since);
    assert.ok(age <= ALLOW_MAX_AGE,
      `★**감독이 지울 차례다** — 예외(\`${r.why}\`)가 \`${r.since}\` 에 열려 지금 \`${String(now).padStart(4, '0')}\` 이다`
      + `(${age}회차째). \`.claude/hooks/deny-guard.mjs\` 의 \`ROUND_ALLOW\` 를 지워라`
      + '(작업 트랙은 이 목록을 안 고친다 · 0106 조건 5). ★**영구 면제는 면제가 아니라 삭제다.**');
  }
  // 비어 있는 것이 정상 상태다 — 그때는 들 것이 없고, 그 사실 자체는 `G7` 이 든다.
  assert.ok(ROUND_ALLOW.length <= 2, '예외가 셋 이상이면 그건 한시가 아니다');
});

/* ══════════════════════════════════════════════════════════════════════════
 * ★★**잠긴 파일 안에서 코드를 반증하는 주석** — 등재부(2026-08-30 · 지시 `0124` 조건 3).
 *
 * `0122` 가 `SHARE_TTL_DAYS` 를 30 → 7 로 내렸다. 그런데 `sql/` 은 **잠겨 있어** 거기 적힌
 * 「TTL 30일」 셋을 못 고쳤다. ⇒ 지금 **주석이 코드를 반증한다.**
 * > ★`0097` 이 가르쳐 준 그대로다 — **다음 사람이 주석을 근거로 되돌린다.**
 *
 * 고칠 수 없으면 **적어 두고 기계가 물게** 한다. 만료는 **날짜가 아니라 사건**이다 —
 * ★**그 디렉터리가 `ROUND_ALLOW` 로 열리는 회차**에 같이 고쳐야 하고, 안 고치면 `G11` 이 운다.
 *
 * ★★**닫힘 이력(지운 것을 비워서 남긴다 — 「닫혔다」와 「없었다」를 안 뭉갠다):**
 *   ① `sql/schema.sql` 공유 링크 TTL 주석 둘(컬럼 설명 · 꼬리주석) — 0122 열림 → 0364 닫힘.
 *      `0364` ROUND_ALLOW ④ 가 `sql/schema.sql` 을 열자 `G11` 이 울었고(원자료 `_workspace/0364/DB/guard-open.txt`
 *      stage0) 같은 회차에 주석을 30 → 7 로 고쳤다(주석만 · DDL 0) → `G10` 이 「낡았다 · 지워라」로 울었다(stage2).
 *   ⇒ 등재부가 비었다. `G11`(사건 만료) · `G12`(양성 대조) · `contradictionsDue` 는 **빈 등재부에서 0 바퀴라
 *     공허해져** 함수와 함께 지웠다(0364 §9-4 덧 ④). 새 항목이 생기면 0124 판본(git 이력)에서 셋을 되살린다.
 * ══════════════════════════════════════════════════════════════════════════ */

/**
 * 등재부. 각 항목은 **손으로 적은 주장이 아니라** 두 쪽을 맞대 검증된다 —
 * 주석이 말하는 수(`saysPattern`) ↔ 코드가 쓰는 수(`codeFile`/`codePattern`).
 * ★**비어 있는 것이 정상 상태다**(0364 닫힘 · 위 이력).
 */
export const LOCKED_CONTRADICTIONS = Object.freeze([]);

/** 닫힌 항목 — 고쳐진 뒤 **다시 어긋나지 않는다**를 든다(빈 등재부에서도 무언가를 실제로 든다 · G7 꼴). */
const CLOSED_CONTRADICTIONS = Object.freeze([
  { file: 'sql/schema.sql', saysPattern: /expires_at: (\d+)일 TTL/,
    codeFile: 'api/share.php', codePattern: /const SHARE_TTL_DAYS = (\d+);/,
    what: '공유 링크 TTL(컬럼 설명)', closed: '0364' },
  { file: 'sql/schema.sql', saysPattern: /TTL\((\d+)일\): 만료 시/,
    codeFile: 'api/share.php', codePattern: /const SHARE_TTL_DAYS = (\d+);/,
    what: '공유 링크 TTL(컬럼 꼬리주석)', closed: '0364' },
]);

/** 파일을 읽는다(없으면 null — 검사가 환경 때문에 죽지 않게). */
function readOrNull(rel) {
  try { return readFileSync(join(ROOT, rel), 'utf8'); } catch { return null; }
}

test('G10 ★등재부가 **살아 있다** — 이미 고쳐진 것을 계속 들고 있으면 그건 거짓 경보다', () => {
  if (LOCKED_CONTRADICTIONS.length === 0) {
    /* ★★**비었을 때도 무언가를 든다**(G7 빈 상태 꼴) — ① 닫힌 항목이 **다시 어긋나지 않았다**
     *   (주석이 코드와 같다 · 주석이 되돌아가면 운다) ② 닫힘 이력이 남아 있다. */
    for (const c of CLOSED_CONTRADICTIONS) {
      const src = readOrNull(c.file);
      const code = readOrNull(c.codeFile);
      assert.ok(src && code, `${c.file} 또는 ${c.codeFile} 를 못 읽었다 — 닫힌 항목의 좌표가 깨졌다`);
      const said = src.match(c.saysPattern);
      const used = code.match(c.codePattern);
      assert.ok(said && used, `「${c.what}」 주석 또는 코드 값을 못 읽었다 — 정규식이 죽었다`);
      assert.equal(said[1], used[1],
        `★닫힌 어긋남이 다시 열렸다 — \`${c.file}\` 「${c.what}」 주석 ${said[1]} ≠ 코드 ${used[1]}`);
    }
    const self = readFileSync(fileURLToPath(import.meta.url), 'utf8');
    assert.match(self, /0122 열림 → 0364 닫힘/, '★닫힘 이력이 없다 — 「닫혔다」와 「없었다」가 같아진다');
    return;
  }
  for (const c of LOCKED_CONTRADICTIONS) {
    const src = readOrNull(c.file);
    const code = readOrNull(c.codeFile);
    assert.ok(src && code, `${c.file} 또는 ${c.codeFile} 를 못 읽었다 — 등재부의 좌표가 깨졌다`);
    const said = src.match(c.saysPattern);
    const used = code.match(c.codePattern);
    assert.ok(used, `${c.codeFile} 에서 값을 못 읽었다 — 상수 이름이 바뀌었으면 등재부를 같이 고쳐라`);
    /* ★어긋남이 **실재하는지**를 여기서 확인한다(손으로 「어긋났다」고 적지 않는다).
       주석이 사라졌거나 수가 같아졌으면 → 항목이 낡았다 → **지워라**. */
    assert.ok(said,
      `★등재부가 낡았다 — \`${c.file}\` 에 「${c.what}」 주석이 이제 없다. 이 항목을 지워라`);
    assert.notEqual(said[1], used[1],
      `★등재부가 낡았다 — \`${c.file}\` 주석(${said[1]})과 코드(${used[1]})가 이제 **같다**. 이 항목을 지워라`);
  }
});

/* `G11`(사건 만료) — 0364 에 등재부가 비어 지웠다(위 닫힘 이력). */

/* ══════════════════════════════════════════════════════════════════════════
 * ★★**막는 목록 ↔ 위험한 목록** — 관측 범위 검사(2026-08-30 · 지시 `0126` 조건 3).
 *
 * `0125 §F 13` — `cron/` 이 **배포되는데 안 막히고 있었다.** 감독이 셋을 더했지만
 * **손으로 읽어서** 더한 것이다. ⇒ 다음에 `deploy.sh` 가 바뀌면 **또 벌어진다.**
 * > ★★**막는 목록이 위험한 목록보다 좁으면, 안 막힌 것이 안전한 것으로 읽힌다.**
 *
 * ⚠️★**두 축을 뭉개지 않는다** — 「배포된다」와 「막아야 한다」는 다르다.
 *   막는 기준은 **배포 여부가 아니라 되돌리기 어려움**이다. `content/*.json` 은 전부 배포되지만
 *   안 막는다(텍스트고 다음 배포로 덮인다). ⇒ **안 막는 칸에는 사유를 요구**하고, 사유가 없으면 FAIL.
 * ══════════════════════════════════════════════════════════════════════════ */

/**
 * ★**`tools/deploy.sh` 가 무엇을 올리는지 그 파일에서 뽑는다**(손 목록 아님 · 조건 3ⓐ).
 * @param {string} sh deploy.sh 소스
 * @returns {{roots:string[], files:string[], drop:string[], dropGlobs:string[]}}
 */
export function deploySurface(sh) {
  const roots = []; const files = []; const drop = []; const dropGlobs = [];
  for (const m of sh.matchAll(/^\s*cp\s+(?:-r\s+)?(.+?)\s+\._deploy\/(\S*)\s*$/gm)) {
    const dest = m[2];
    for (const item of m[1].trim().split(/\s+/)) {
      if (dest) files.push(item);            // 목적지가 하위 디렉터리 = 개별 파일 복사
      else if (/\.\w+$/.test(item)) files.push(item);
      else roots.push(item);
    }
  }
  for (const m of sh.matchAll(/^\s*rm\s+-f\s+(.+?)\s*$/gm)) {
    for (const t of m[1].trim().split(/\s+/)) drop.push(t.replace(/^\._deploy\//, ''));
  }
  for (const m of sh.matchAll(/find\s+\._deploy\s+-name\s+'([^']+)'\s+-delete/g)) dropGlobs.push(m[1]);
  return { roots, files, drop, dropGlobs };
}

/** 배포되는 **리포 파일 전부** — 위 파생에서 실제 경로로 편다. */
function deployedFiles() {
  const sh = readFileSync(join(ROOT, 'tools', 'deploy.sh'), 'utf8');
  const { roots, files, drop, dropGlobs } = deploySurface(sh);
  const out = [];
  const walk = (rel) => {
    let entries = [];
    try { entries = readdirSync(join(ROOT, rel), { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const p = `${rel}/${e.name}`;
      if (e.isDirectory()) walk(p); else out.push(p);
    }
  };
  for (const r of roots) walk(r);
  for (const f of files) out.push(f);
  const globRe = dropGlobs.map((g) => new RegExp(`^${g.replace(/[.]/g, '\\.').replace(/\*/g, '.*')}$`));
  return out.filter((p) => !drop.includes(p) && !globRe.some((re) => re.test(p.split('/').pop())));
}

/**
 * ★**배포되는데 안 막히는 것** — 각각 **사유가 있어야 한다**(조건 3ⓒ).
 * ★「되돌리기 쉽다」가 사유가 될 수 있다 — 그게 막는 기준이기 때문이다.
 */
export const DEPLOYED_UNBLOCKED_REASONS = Object.freeze([
  { re: /^content\//,
    why: '되돌리기 쉽다 — 콘텐츠 JSON 은 **서버에서 코드로 안 돌고**, 잘못 올려도 다음 배포가 덮는다. '
       + '위험한 칸(`content/*/legal.json`)만 따로 막혀 있다.' },
]);

test('G13 ★배포 목록을 **그 파일에서** 뽑는다(손 목록 아님)', () => {
  const sh = readFileSync(join(ROOT, 'tools', 'deploy.sh'), 'utf8');
  const s = deploySurface(sh);
  assert.ok(s.roots.length + s.files.length >= 5,
    `배포 대상을 ${s.roots.length + s.files.length}개만 찾았다 — 파서가 deploy.sh 를 못 읽는다`);
  assert.ok(s.roots.includes('api') && s.roots.includes('content') && s.roots.includes('cron'),
    `디렉터리 파생이 틀렸다: ${JSON.stringify(s.roots)}`);
  assert.ok(s.drop.some((d) => d.includes('config.local')),
    '제외 목록(config.local)을 못 읽었다 — 서버 설정을 배포 대상으로 세면 표가 틀어진다');
  assert.ok(s.dropGlobs.length > 0, '테스트 파일 제외 규칙을 못 읽었다');
  assert.ok(deployedFiles().length > 10, '배포 파일을 편 결과가 너무 적다 — 좌표가 깨졌다');
});

test('G14 ★★네 칸 표 — 「배포되고 안 막힘」에는 **사유가 있어야 한다**', () => {
  const deployed = new Set(deployedFiles());
  const blocked = (p) => {
    const d = decide('Edit', { file_path: p, old_string: 'a', new_string: 'b' });
    return !!(d && d.deny);
  };
  const noReason = [];
  const byExemption = [];   // ★한시 예외로 **지금만** 열린 것 — 사유는 예외 자신이고 소멸은 `G9` 가 든다
  for (const p of deployed) {
    if (blocked(p)) continue;
    if (roundAllowed(p)) { byExemption.push(p); continue; }
    if (DEPLOYED_UNBLOCKED_REASONS.some((r) => r.re.test(p))) continue;
    noReason.push(p);
  }
  /* ★제외는 **세고 적는다**(규율) — 안 적으면 「안 본 것」과 「없는 것」이 같아진다. */
  for (const p of byExemption) {
    const hit = ROUND_ALLOW.find((r) => r.re.test(p));
    assert.ok(hit && hit.why,
      `${p} 가 예외로 열렸다는데 사유가 없다 — 예외 항목에 why 를 적어라`);
  }
  assert.deepEqual(noReason, [],
    `★**배포되는데 안 막히고 사유도 없는 파일 ${noReason.length}개** — ${JSON.stringify(noReason.slice(0, 12))}\n`
    + `  (한시 예외로 열린 것 ${byExemption.length}개는 뺐다: ${JSON.stringify(byExemption)} — 사유는 예외 자신이고 소멸은 G9 가 든다)\n`
    + '  막을지(감독 자리 · `DENY_PATHS`) 사유를 적을지(`DEPLOYED_UNBLOCKED_REASONS`) 정해라.\n'
    + '  ★사유는 「되돌리기 쉽다」여도 된다 — **없는 것**이 문제다.');
});

test('G15 ★사유 등재부가 낡지 않는다 — 아무것도 안 가리키는 사유는 지워라', () => {
  const deployed = deployedFiles();
  for (const r of DEPLOYED_UNBLOCKED_REASONS) {
    const hits = deployed.filter((p) => r.re.test(p));
    assert.ok(hits.length > 0,
      `사유(${r.re})가 **아무 배포 파일도 안 가리킨다** — 배포 목록이 바뀌었으면 이 항목을 지워라`);
    const stillOpen = hits.filter((p) => {
      const d = decide('Edit', { file_path: p, old_string: 'a', new_string: 'b' });
      return !(d && d.deny);
    });
    assert.ok(stillOpen.length > 0,
      `사유(${r.re})가 가리키는 것이 **전부 막혔다** — 이제 사유가 필요 없다. 지워라`);
    assert.ok(r.why.length > 20, '사유가 너무 짧다 — 다음 사람이 판단할 수 없다');
  }
});

test('G16 ★양성 대조 — 배포 목록이 늘면 **실제로 운다**', () => {
  /* ★이게 없으면 `G14` 는 「한 번도 울어 본 적 없는 초록」이다.
     `deploy.sh` 를 안 건드리고 **파서에 늘어난 목록을 먹여** 본다. */
  const sh = readFileSync(join(ROOT, 'tools', 'deploy.sh'), 'utf8');
  const grown = sh.replace(/^(\s*cp\s+-r\s+)(.+?)(\s+\._deploy\/\s*)$/m, '$1$2 web$3');
  assert.notEqual(grown, sh, 'deploy.sh 의 cp 줄을 못 찾았다 — 이 대조의 좌표가 깨졌다');
  const before = deploySurface(sh).roots;
  const after = deploySurface(grown).roots;
  assert.ok(after.length === before.length + 1 && after.includes('web'),
    `파서가 늘어난 목록을 못 봤다: ${JSON.stringify(before)} → ${JSON.stringify(after)}`);
  /* 그리고 그 새 항목은 **사유가 없다** — `G14` 가 그때 운다. */
  assert.ok(!DEPLOYED_UNBLOCKED_REASONS.some((r) => r.re.test('web/app.js')),
    'web/app.js 에 이미 사유가 붙어 있다 — 이 대조가 무의미해진다');
});

/* ══════════════════════════════════════════════════════════════════════════
 * ★**PowerShell 분기**(2026-10-09 · 0340 §3 S2 · K-017 = ①).
 *
 * K-017 ① — push 는 `git push origin <7~40 hex>:main` **한 꼴만** 통과한다(강제 push·다른 refspec 차단).
 *   이름으로 죽이기 · `git add -A` · 배포 · 감독 소유/배포 표면 경로 쓰기는 막는다.
 * ⚠️★**이 분기는 `settings.json` 매처에 `PowerShell` 이 들어가기 전까지 잠들어 있다**(S3 = Kenny 손).
 *   잠든 동안 훅은 PowerShell 호출을 **받지 않는다** — 이 시험은 `decide()` 와 프로세스를 직접 부른다.
 * 입력 필드: `tool_name === 'PowerShell'` · 명령 = `tool_input.command`(PowerShell 도구 스키마의 매개변수 이름 ·
 *   Bash 와 같은 칸). S3 첫 호출에서 훅이 키 목록을 `_workspace/0340/s3/hook-input-probe.json` 에 한 번 남긴다.
 * ══════════════════════════════════════════════════════════════════════════ */
const PS_MUST_BLOCK = [
  // push — 허용 꼴 밖은 전부
  ['PS push 다른 원격', 'git push upstream main'],
  ['PS push -f', 'git push -f origin a039fa0:main'],
  ['PS push --force', 'git push --force origin a039fa0:main'],
  ['PS push --force-with-lease', 'git push --force-with-lease origin a039fa0:main'],
  ['PS push + refspec', 'git push origin +a039fa0:main'],
  ['PS push 뒤 --force', 'git push origin a039fa0:main --force'],
  ['PS push 다른 브랜치', 'git push origin a039fa0:dev'],
  ['PS push refs/heads/main', 'git push origin a039fa0:refs/heads/main'],
  ['PS push 허용 꼴 + ; 이은 push', 'git push origin a039fa0:main; git push origin main'],
  ['PS push 허용 꼴 + 줄바꿈 push -f', 'git push origin a039fa0:main\ngit push -f origin main'],
  ['PS push 6 hex', 'git push origin a039fa:main'],
  ['PS git -C 경로 push', 'git -C C:\\kenny_work\\260630_Lumi push origin main'],
  ['PS & git push', '& git push origin main'],
  // add -A · deploy
  ['PS git add -A', 'git add -A'],
  ['PS git add .', 'git add .'],
  ['PS npm run deploy', 'cd ..\\other; npm run deploy'],
  // 이름으로 죽이기
  ['PS Stop-Process -Name', 'Stop-Process -Name node'],
  ['PS spps -Name', 'spps -Name node -Force'],
  ['PS kill -Name', 'kill -Name node'],
  ['PS Stop-Process -n(약어)', 'Stop-Process -n node'],
  ['PS Stop-Process -ProcessName', 'Stop-Process -ProcessName node'],
  ['PS Get-Process | Stop-Process', 'Get-Process node | Stop-Process'],
  ['PS gps | spps', 'gps node | spps -Force'],
  ['PS Stop-Process -Id (Get-Process …)', 'Stop-Process -Id (Get-Process node).Id'],
  ['PS taskkill node', 'taskkill /F /IM node.exe'],
  ['PS cmd /c taskkill node', 'cmd /c taskkill /F /IM node.exe'],
  ['PS 줄바꿈 뒤 Stop-Process -Name', 'Get-Date\nStop-Process -Name node'],
  ['PS (Get-Process …).Kill()', '(Get-Process node).Kill()'],
  ['PS ForEach-Object { $_.Kill() }', 'Get-Process node | ForEach-Object { $_.Kill() }'],
  // 감독 소유 파일 쓰기
  ['PS Set-Content 감독 STATE', "Set-Content .Lumi_doc/supervisor/STATE.md 'x'"],
  ['PS Add-Content 감독 KENNY', 'Add-Content -Path .Lumi_doc\\supervisor\\KENNY.md -Value x'],
  ['PS Out-File 감독 README', "'x' | Out-File .Lumi_doc/supervisor/README.md"],
  ['PS > 감독 LEDGER', "'x' > .Lumi_doc/supervisor/LEDGER.md"],
  ['PS >> 지시서', "'x' >> .Lumi_doc/supervisor/0340-order-share-payload-and-guard-while-design-waits.md"],
  ['PS Copy-Item 대상 = 감독 STATE', 'Copy-Item _workspace/x.md .Lumi_doc/supervisor/STATE.md'],
  ['PS Copy-Item -Destination 감독', 'Copy-Item -Destination .Lumi_doc/supervisor/STATE.md -Path _workspace/x.md'],
  ['PS Move-Item 원본 = 감독 STATE', 'Move-Item .Lumi_doc/supervisor/STATE.md _workspace/x.md'],
  ['PS Remove-Item 감독 KENNY', 'Remove-Item .Lumi_doc/supervisor/KENNY.md'],
  ['PS 절대경로 Set-Content 감독', "Set-Content C:\\kenny_work\\260630_Lumi\\.Lumi_doc\\supervisor\\STATE.md 'x'"],
  ['PS [IO.File]::WriteAllText 감독', "[IO.File]::WriteAllText('.Lumi_doc/supervisor/STATE.md','x')"],
  // 배포 표면 · 금지 경로 쓰기
  ['PS Set-Content api', "Set-Content api/report.php 'x'"],
  ['PS Copy-Item 대상 = cron', 'Copy-Item x.php C:\\kenny_work\\260630_Lumi\\cron\\cleanup.php'],
  ['PS Remove-Item legal', 'Remove-Item content/vi/legal.json'],
];
const PS_MUST_PASS = [
  ['PS 허용 push 7 hex', 'git push origin a039fa0:main'],
  ['PS 허용 push 40 hex', 'git push origin a039fa0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f:main'],
  ['PS Stop-Process -Name 을 찾는 Select-String', "Select-String 'Stop-Process -Name' .claude/hooks/deny-guard.mjs"],
  ['PS git push -f 를 찾는 Select-String', "Select-String -Pattern 'git push -f' -Path tools/deny-guard.test.mjs"],
  ['PS PID 로 자기 프로세스 멈추기', 'Stop-Process -Id 12345'],
  ['PS Get-Process 읽기', 'Get-Process node'],
  ['PS Get-Process 를 Select 로', "Get-Process | Where-Object { $_.Name -eq 'node' } | Select-Object Id"],
  ['PS 감독 파일 읽기', 'Get-Content .Lumi_doc/supervisor/STATE.md'],
  ['PS 감독 파일 읽어 _workspace 로', 'Get-Content .Lumi_doc/supervisor/STATE.md > _workspace/0340/S2/state.txt'],
  ['PS 감독 파일을 원본으로 Copy-Item', 'Copy-Item .Lumi_doc/supervisor/STATE.md _workspace/0340/S2/state.md'],
  ['PS _workspace 에 쓰기', "Set-Content _workspace/0340/S2/out.txt 'x'"],
  ['PS 경로 명시 add', 'git add tools/deny-guard.test.mjs'],
  ['PS 금지어를 인용한 커밋 메시지', 'git commit -m "docs: git push -f · Stop-Process -Name 은 금지"'],
  ['PS push 범위 조회', 'git log --oneline origin/main..HEAD'],
  ['PS 시험', 'npm test'],
  ['PS 주석 안의 금지어', '# Stop-Process -Name node 는 쓰지 않는다\nGet-Date'],
  ['PS 블록 주석 안의 금지어', '<# git push -f origin main #> Get-Date'],
  ['PS 감독 폴더 목록', 'Get-ChildItem .Lumi_doc/supervisor'],
];

test('G17 ★PowerShell — 막아야 하는 것이 전부 막힌다(K-017 ①)', (t) => {
  const missed = PS_MUST_BLOCK.filter(([, command]) => !decide('PowerShell', { command }).deny).map(([n]) => n);
  t.diagnostic(`PS_MUST_BLOCK ${PS_MUST_BLOCK.length} · 막힘 ${PS_MUST_BLOCK.length - missed.length}`);
  assert.deepEqual(missed, [], `안 막힌 금지: ${missed.join(', ')}`);
  // 감독 예외 — 소유 파일만 열리고 배포 표면은 감독에게도 닫혀 있다(Edit 분기와 같은 정책).
  const director = { agentType: 'lumi-director' };
  assert.equal(decide('PowerShell', { command: "Set-Content .Lumi_doc/supervisor/STATE.md 'x'" }, director).deny, false,
    'lumi-director 는 감독 소유 파일을 쓸 수 있다');
  assert.equal(decide('PowerShell', { command: "Set-Content api/report.php 'x'" }, director).deny, true,
    '배포 표면은 감독에게도 닫혀 있다');
  assert.equal(PS_MUST_BLOCK.length, 43,'PowerShell 금지 케이스 수가 바뀌면 사유와 함께 고쳐라');
});

test('G18 PowerShell — 통과해야 하는 것이 통과한다(읽기·인용·허용 push)', (t) => {
  const blocked = PS_MUST_PASS.filter(([, command]) => decide('PowerShell', { command }).deny).map(([n]) => n);
  t.diagnostic(`PS_MUST_PASS ${PS_MUST_PASS.length} · 통과 ${PS_MUST_PASS.length - blocked.length}`);
  assert.deepEqual(blocked, [], `잘못 막힌 것: ${blocked.join(', ')}`);
  // `<sha>:main` 꼴은 PowerShell 에만 있다(K-017 ①) — Bash 로는 여전히 막힌다.
  assert.equal(decide('Bash', { command: 'git push origin a039fa0:main' }).deny, true,
    'K-017 ① 은 PowerShell 에만 건다 — Bash 의 refspec push 는 금지');
});

/* Kenny 12/16 — 코드 push 는 PM 직접. `git push [-u] origin [브랜치]` 한 꼴만 Bash·PowerShell 둘 다 연다. */
const PUSH_OK = ['git push origin', 'git push origin main', 'git push -u origin', 'git push -u origin vi-ui-fill',
  'git push origin fix/a_b-1.2', '  git push origin main  '];
const PUSH_NO = ['git push', 'git push origin -f', 'git push -f origin main', 'git push origin main -f',
  'git push origin main --force', 'git push --force-with-lease origin main', 'git push origin --delete main',
  'git push origin -d main', 'git push origin :main', 'git push origin +main', 'git push origin main:dev',
  'git push upstream main', 'git push origin main dev', 'git push origin --all', 'git push --mirror origin',
  'git push origin --tags', 'git push origin main && git push -f origin main', 'git push origin main; ls',
  'cd x && git push origin main', 'git push origin main\ngit push -f origin main', 'git push origin main | cat',
  'git push origin $(echo +main)',
  // 전역 옵션을 끼운 꼴 — 이 저장소를 가리켜도 막는다(단독 꼴만 통과).
  'git -C ../other push origin main', 'git -C "D:/a b/repo" push', 'git -c x.y=z push -f origin main',
  'git --git-dir ../x/.git push origin main', 'git --no-pager push origin main', 'ls; git.exe -C x push'];

test('G29 ★Kenny 12/16 14:07 — 이 저장소의 단독 배포만 통과하고 나머지는 막힌다', () => {
  const ok = ['npm run deploy', 'sh tools/deploy.sh', 'bash tools/deploy.sh', 'bash ./tools/deploy.sh'];
  const no = ['npm run deploy && ls', 'npm run deploy; git push -f origin main',
    'bash ../x/tools/deploy.sh', 'LUMI_SSH_KEY=k npm run deploy', 'npm run deploy -- --prod',
    'npm --prefix ../other run deploy', 'npm --prefix="D:/a b" run deploy', 'npm -C x run deploy',
    'npm run --prefix x deploy', 'npm run-script deploy', 'ls && npm.cmd --prefix x run deploy'];
  // 대조 — 배포가 아닌 것은 문 안 걸린다.
  for (const tool of ['Bash', 'PowerShell']) {
    for (const command of ['npm --prefix x run test', 'npm run deployment','git -C x log --oneline']) {
      assert.equal(decide(tool, { command }).deny, false, `${tool} ${command}`);
    }
  }
  for (const tool of ['Bash', 'PowerShell']) {
    for (const meta of [{}, { cwd: ROOT }]) {
      assert.deepEqual(ok.filter((command) => decide(tool, { command }, meta).deny), [], `${tool} 잘못 막힘`);
    }
    assert.deepEqual(ok.filter((command) => !decide(tool, { command }, { cwd: join(ROOT, '..') }).deny), [], `${tool} 다른 폴더`);
    assert.deepEqual(no.filter((command) => !decide(tool, { command }).deny), [], `${tool} 안 막힘`);
  }
});

test('G28 ★Kenny 12/16 — 일반 push 한 꼴은 통과하고 강제·삭제·refspec·원격·이어 붙이기는 막힌다', () => {
  for (const tool of ['Bash', 'PowerShell']) {
    assert.deepEqual(PUSH_OK.filter((command) => decide(tool, { command }).deny), [], `${tool} 잘못 막힘`);
    assert.deepEqual(PUSH_NO.filter((command) => !decide(tool, { command }).deny), [], `${tool} 안 막힘`);
    assert.equal(runHook(tool, { command: 'git push origin main' }).code, 0);
    assert.equal(runHook(tool, { command: 'git push -f origin main' }).code, 2);
  }
});

test('G19 ★PowerShell — 실제 프로세스로 돌려 exit 2/0 를 본다(입력 필드 tool_name · tool_input.command)', (t) => {
  const blk = runHook('PowerShell', { command: 'Stop-Process -Name zz_no_such_proc_0340' });
  assert.equal(blk.code, 2, '이름으로 죽이기는 exit 2 다');
  assert.match(blk.err, /deny-guard/);
  const ok = runHook('PowerShell', { command: 'git push origin a039fa0:main' });
  assert.equal(ok.code, 0, '허용 push 꼴은 통과');
  const cfg = JSON.parse(readFileSync(join(ROOT, '.claude', 'settings.json'), 'utf8'));
  const matcher = String(cfg.hooks?.PreToolUse?.[0]?.matcher || '');
  const awake = matcher.split('|').includes('PowerShell');
  t.diagnostic(`PowerShell 입력 필드 = tool_name 'PowerShell' · tool_input.command · 매처 ${JSON.stringify(matcher)}`
    + ` · 분기 ${awake ? '깨어 있음' : '잠듦(S3 Kenny 대기)'}`);
  // 탐침 — 진짜 훅 입력(session_id 있음)일 때만 · 한 번만 · 키 이름만 남긴다. 임시 폴더를 프로젝트 자리로 준다.
  const tmp = mkdtempSync(join(tmpdir(), 'lumi-probe-0340-'));
  try {
    const env = { ...process.env, CLAUDE_PROJECT_DIR: tmp };
    const probe = join(tmp, '_workspace', '0340', 's3', 'hook-input-probe.json');
    spawnSync(process.execPath, [HOOK], { env, encoding: 'utf8',
      input: JSON.stringify({ tool_name: 'PowerShell', tool_input: { command: 'Get-Date' } }) });
    assert.equal(existsSync(probe), false, 'session_id 없는 호출(시험)은 탐침을 남기지 않는다');
    spawnSync(process.execPath, [HOOK], { env, encoding: 'utf8',
      input: JSON.stringify({ session_id: 's', hook_event_name: 'PreToolUse', tool_name: 'PowerShell', tool_input: { command: 'Get-Date secret' } }) });
    const rec = JSON.parse(readFileSync(probe, 'utf8'));
    assert.deepEqual(rec.tool_input_keys, ['command']);
    assert.equal(rec.tool_name, 'PowerShell');
    assert.ok(!JSON.stringify(rec).includes('secret'), '탐침은 명령 글자를 남기지 않는다');
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});

/* ══════════════════════════════════════════════════════════════════════════
 * ★**S4-b — 따옴표 안 `|` 처리가 push · `add -A` · deploy 규칙까지 좁히던 틈**(2026-10-09 · 0342 §3 S4-b).
 *
 * 0340 S1 ⓒ 가 따옴표 안 `|` 를 공백으로 바꿨다(grep 오탐을 닫으려고). 그 뼈대를 **모든** `DENY_BASH` 가 써서
 *   `sh -c "a|git push …"` 의 push 가 명령 자리를 잃었다(HEAD c6a34e7 프로브: `_workspace/0342/S4-b/probe-head.txt`).
 *   ⇒ 이 세 규칙(push · `add -A` · deploy)은 그 처리 **전** 판(따옴표 안 `|` 를 파이프로 둔 판)에도 댄다.
 *   PowerShell 분기도 같은 처리(`psSkeleton`)를 쓴다 → 같은 커밋.
 * ⚠️ 기존 MUST_BLOCK 33 · MUST_PASS 27 · PS 43/18 은 **손대지 않는다**(이 표본은 별도 목록).
 * ⚠️ 못 보는 것: deploy 규칙은 원래 자리 앵커가 없어 HEAD 에서도 막혔다(이 표본은 회귀 잠금이다) ·
 *   `bash -c 'echo "x|y"; git add -A'` 도 `;` 덕에 HEAD 에서 막혔다 → 「add -A 틈」은 `sh -c "a|git add -A"` 가 든다.
 * ══════════════════════════════════════════════════════════════════════════ */
const S4B_MUST_BLOCK = [
  // §3-1 표본 셋(글자 그대로)
  ['S4-b 따옴표 안 | 뒤 git push', 'Bash', 'sh -c "a|git push origin HEAD:main"'],
  ['S4-b 따옴표 안 x|y 뒤 ; git add -A', 'Bash', `bash -c 'echo "x|y"; git add -A'`],
  ['S4-b 따옴표 안 | 뒤 npm run deploy', 'Bash', 'sh -c "true|npm run deploy"'],
  // add -A 규칙의 실제 틈(위 둘째 표본은 `;` 로 이미 막혔다)
  ['S4-b 따옴표 안 | 뒤 git add -A', 'Bash', 'sh -c "a|git add -A"'],
  // PowerShell 분기 — 같은 처리
  ['S4-b PS 따옴표 안 | 뒤 git push', 'PowerShell', 'cmd /c "a|git push origin main"'],
  ['S4-b PS 따옴표 안 | 뒤 git add -A', 'PowerShell', 'cmd /c "echo x|git add -A"'],
  ['S4-b PS 따옴표 안 | 뒤 npm run deploy', 'PowerShell', 'cmd /c "true|npm run deploy"'],
  ['S4-b PS powershell -c 안 | 뒤 git push', 'PowerShell', 'powershell -c "Get-Date|git push origin main"'],
];

test('G20 ★S4-b — 따옴표 안 `|` 뒤의 push · add -A · deploy 가 막힌다(0342 §3 S4-b)', (t) => {
  const missed = S4B_MUST_BLOCK.filter(([, tool, command]) => !decide(tool, { command }).deny).map(([n]) => n);
  t.diagnostic(`S4B_MUST_BLOCK ${S4B_MUST_BLOCK.length} · 막힘 ${S4B_MUST_BLOCK.length - missed.length}`);
  assert.deepEqual(missed, [], `안 막힌 금지: ${missed.join(', ')}`);
  // 좁힌 정책은 그대로 — pkill 류는 따옴표 안 `|` 를 여전히 파이프로 안 본다(0340 S1 ⓒ 오탐 재발 금지).
  assert.equal(decide('Bash', { command: 'grep -E "x|pkill" tools/deny-guard.test.mjs' }).deny, false);
  // 금지어를 **찾는** grep 은 push 라도 통과한다 — 명령 자리(`|` 바로 뒤)가 아니면 안 문다.
  assert.equal(decide('Bash', { command: 'grep -n "git push" tools/deny-guard.test.mjs' }).deny, false);
  assert.equal(S4B_MUST_BLOCK.length, 8, 'S4-b 표본 수가 바뀌면 사유와 함께 고쳐라');
});

/* ══════════════════════════════════════════════════════════════════════════
 * ★**S4-a — BRE 교대 `\|` 오탐**(2026-10-09 · 0342 §3 S4-a).
 *
 * `grep -n "pkill\|killall" <훅>` 가 막혔다 — 큰따옴표 안 `\|` 는 셸에게 **글자 `\|`** 인데(파이프 아님·BRE 교대),
 *   `execSkeleton` 이 탈출 쌍을 그대로 복사해 `|` 가 남았고 그 뒤 `killall` 이 명령 자리가 됐다.
 *   ⇒ 따옴표 안 `\|` 도 좁힌 판에서는 공백으로 바꾼다. `raw: true`(push 등) 판은 그대로 둔다(애매하면 막는다).
 * ⚠️ 기존 MUST_PASS 27 은 손대지 않는다(별도 목록). 따옴표 **밖** `\|` 는 이번 범위가 아니다.
 * ══════════════════════════════════════════════════════════════════════════ */
const S4A_MUST_PASS = [
  ['S4-a BRE 교대 \\| — 훅 자신을 grep', 'Bash', 'grep -n "pkill\\|killall" .claude/hooks/deny-guard.mjs'],
];
const S4A_STILL_BLOCK = [
  ['S4-a 대조 — 따옴표 안 ; 뒤 pkill', 'Bash', 'sh -c "x; pkill node"'],
  ['S4-a 대조 — \\| 앞 BRE 가 있어도 push 는 raw 판이 막는다', 'Bash', 'sh -c "a\\|git push origin HEAD:main"'],
];

test('G21 ★S4-a — 큰따옴표 안 BRE `\\|` 를 파이프로 읽지 않는다(0342 §3 S4-a)', (t) => {
  const blocked = S4A_MUST_PASS.filter(([, tool, command]) => decide(tool, { command }).deny).map(([n]) => n);
  t.diagnostic(`S4A_MUST_PASS ${S4A_MUST_PASS.length} · 통과 ${S4A_MUST_PASS.length - blocked.length}`);
  assert.deepEqual(blocked, [], `막힌 정상 명령: ${blocked.join(', ')}`);
  const missed = S4A_STILL_BLOCK.filter(([, tool, command]) => !decide(tool, { command }).deny).map(([n]) => n);
  assert.deepEqual(missed, [], `풀리면 안 되는 금지가 풀림: ${missed.join(', ')}`);
  assert.equal(S4A_MUST_PASS.length, 1, 'S4-a 표본 수가 바뀌면 사유와 함께 고쳐라');
});

/* ══════════════════════════════════════════════════════════════════════════
 * ★**S5 — push · add 규칙의 대소문자·따옴표 이름 · `.Kill()` 의 `ps` 별칭**(2026-10-10 · 0344 §3 S5 · 표본 = §3-1 글자 그대로).
 *
 * 윈도우는 실행 파일 이름의 대소문자를 안 가린다 — `Git push` · `GIT.exe push` 도 git 이다. PowerShell 은 `& 'git' push` 처럼
 *   **따옴표에 든 이름**도 실행한다. HEAD `0f0361e` 의 규칙은 `git` 소문자·따옴표 없는 이름만 봤다
 *   (프로브 원자료: `_workspace/0344/S5/probe-head.txt` — 아래 S5_RED_AT_HEAD 8 이 전부 통과했다).
 *   `sh -c "a|git add ."` 는 `.` 뒤가 공백/끝이 아니라 `"` 라 add 규칙이 놓쳤다.
 * 두 목록으로 **따로 센다**(S4-b 교훈 · 0342):
 *   - S5_RED_AT_HEAD — HEAD 에서 통과하던 것(빨강을 먼저 봤다).
 *   - S5_REGRESSION_LOCK — HEAD 에서도 이미 막히던 것(회귀 잠금 · 고친 것으로 세지 않는다).
 * ⚠️ 기존 MUST_BLOCK 33 · MUST_PASS 27 · PS 43/18 · S4B 8 은 **손대지 않는다**(별도 목록).
 * ⚠️ 못 보는 것(이번 범위 밖 · 등재만): Bash 분기의 따옴표 이름(`"git" push`) · `git.exe`/절대경로 git(Bash) ·
 *   `cmd /c "git push -f"` · `Start-Process git` · CIM `Terminate`(OPEN-1 (115)) · 변수에 담은 명령.
 * ══════════════════════════════════════════════════════════════════════════ */
const S5_RED_AT_HEAD = [
  ['S5 PS Git push -f(대소문자)', 'PowerShell', 'Git push -f origin main'],
  ['S5 PS GIT.exe push --force(대소문자)', 'PowerShell', 'GIT.exe push --force origin main'],
  ['S5 PS & \'git\' push(작은따옴표 이름)', 'PowerShell', "& 'git' push -f origin main"],
  ['S5 PS & "git.exe" push(큰따옴표 이름)', 'PowerShell', '& "git.exe" push -f origin main'],
  ['S5 PS Git add -A(대소문자)', 'PowerShell', 'Git add -A'],
  ['S5 PS ps | ForEach-Object { $_.Kill() }(ps 별칭)', 'PowerShell', 'ps node | ForEach-Object { $_.Kill() }'],
  ['S5 Bash Git push -f(대소문자)', 'Bash', 'Git push -f origin main'],
  ['S5 Bash 따옴표 안 | 뒤 git add .', 'Bash', 'sh -c "a|git add ."'],
];
const S5_REGRESSION_LOCK = [
  ['S5 회귀 Bash 따옴표 안 | 뒤 git add -A(S4-b 가 잡음)', 'Bash', 'sh -c "a|git add -A"'],
  ['S5 회귀 M9 줄 주석 다음 줄 push — Bash', 'Bash', '# 설명\ngit push -f origin main'],
  ['S5 회귀 M9 줄 주석 다음 줄 push — PowerShell', 'PowerShell', '# 설명\ngit push -f origin main'],
];
const S5_MUST_PASS = [
  ['S5 허용 push 꼴(PowerShell)', 'PowerShell', 'git push origin 01650fc:main'],
  ['S5 인자 안 글자 Git push(grep)', 'Bash', 'grep -n "Git push" README.md'],
];

test('G22 ★S5 — 대소문자·따옴표 이름의 push/add · `ps` 별칭 `.Kill()` 이 막힌다(0344 §3 S5)', (t) => {
  const missed = S5_RED_AT_HEAD.filter(([, tool, command]) => !decide(tool, { command }).deny).map(([n]) => n);
  const lockMissed = S5_REGRESSION_LOCK.filter(([, tool, command]) => !decide(tool, { command }).deny).map(([n]) => n);
  t.diagnostic(`S5_RED_AT_HEAD ${S5_RED_AT_HEAD.length} · 막힘 ${S5_RED_AT_HEAD.length - missed.length}`
    + ` · S5_REGRESSION_LOCK ${S5_REGRESSION_LOCK.length} · 막힘 ${S5_REGRESSION_LOCK.length - lockMissed.length}`);
  assert.deepEqual(missed, [], `안 막힌 금지: ${missed.join(', ')}`);
  assert.deepEqual(lockMissed, [], `회귀(전엔 막히던 것이 풀림): ${lockMissed.join(', ')}`);
  assert.equal(S5_RED_AT_HEAD.length, 8, 'S5 표본 수가 바뀌면 사유와 함께 고쳐라');
  assert.equal(S5_REGRESSION_LOCK.length, 3, 'S5 회귀 잠금 수가 바뀌면 사유와 함께 고쳐라');
});

test('G23 S5 — 허용 꼴·인자 안 글자는 여전히 통과한다(0344 §3 S5)', (t) => {
  const blocked = S5_MUST_PASS.filter(([, tool, command]) => decide(tool, { command }).deny).map(([n]) => n);
  t.diagnostic(`S5_MUST_PASS ${S5_MUST_PASS.length} · 통과 ${S5_MUST_PASS.length - blocked.length}`);
  assert.deepEqual(blocked, [], `잘못 막힌 것: ${blocked.join(', ')}`);
  assert.equal(S5_MUST_PASS.length, 2, 'S5 통과 표본 수가 바뀌면 사유와 함께 고쳐라');
});

/* ══════════════════════════════════════════════════════════════════════════
 * ★**S6 — (a) Bash 대문자 `git add` 표본 · (b) `$ps.Kill()` 오탐 해제**(0346 §3 S6 · 0345 §6 4 (a)(b)).
 *
 * (a) S5 가 Bash add 규칙에 `i` 를 달았지만 표본은 PowerShell `Git add -A` 와 `sh -c "a|git add ."` 뿐이었다 —
 *     Bash `Git add -A` · `GIT add .` 는 **이 규칙의 `i` 가 지키는데 아무 시험도 안 본다**(변이 M7 = `i` 삭제가 초록이었다).
 * (b) `.Kill()` 규칙의 `ps` 는 `\b` 만 앞에 있어 **변수 `$ps`** 의 `ps` 에도 걸렸다 — 자기가 띄운 `$ps = Start-Process … -PassThru` 의
 *     `$ps.Kill()` 은 PID 로 끝내는 정당한 꼴인데 막혔다. 앞에 `$` · 낱말 문자 · `.` 가 붙은 `ps` 는 별칭이 아니다.
 * ⚠️ 기존 MUST_BLOCK 33 · MUST_PASS 27 · PS 43/18 · S4B 8 · S5 8/3/2 는 **손대지 않는다**(별도 목록).
 * ⚠️ 못 보는 것(등재만): `$ps` 가 이름으로 찾은 프로세스(`$ps = Get-Process node`)면 `$ps.Kill()` 은 이제 통과한다 —
 *   앞 줄의 `Get-Process` 와 같은 명령줄(`;` 없이)에 있을 때만 잡힌다. 변수 추적은 안 한다.
 * ══════════════════════════════════════════════════════════════════════════ */
const S6_BASH_ADD_MUST_BLOCK = [
  ['S6 Bash Git add -A(대문자 G)', 'Bash', 'Git add -A'],
  ['S6 Bash GIT add .(전부 대문자)', 'Bash', 'GIT add .'],
];
const S6_PS_KILL_MUST_PASS = [
  ['S6 PS $ps.Kill()(자기 변수)', 'PowerShell', '$ps = Start-Process node -PassThru; $ps.Kill()'],
  ['S6 PS $ps.Kill() 단독', 'PowerShell', '$ps.Kill()'],
];
const S6_PS_KILL_STILL_BLOCK = [
  ['S6 PS ps node | ForEach-Object { $_.Kill() }', 'PowerShell', 'ps node | ForEach-Object { $_.Kill() }'],
  ['S6 PS (Get-Process node).Kill()', 'PowerShell', '(Get-Process node).Kill()'],
  ['S6 PS gps node | % { $_.Kill() }', 'PowerShell', 'gps node | % { $_.Kill() }'],
];

test('G24 ★S6(a) — Bash 대문자 `Git add -A` · `GIT add .` 가 막힌다(0346 §3 S6)', (t) => {
  const missed = S6_BASH_ADD_MUST_BLOCK.filter(([, tool, command]) => !decide(tool, { command }).deny).map(([n]) => n);
  t.diagnostic(`S6_BASH_ADD_MUST_BLOCK ${S6_BASH_ADD_MUST_BLOCK.length} · 막힘 ${S6_BASH_ADD_MUST_BLOCK.length - missed.length}`);
  assert.deepEqual(missed, [], `안 막힌 금지: ${missed.join(', ')}`);
  assert.equal(S6_BASH_ADD_MUST_BLOCK.length, 2, 'S6 표본 수가 바뀌면 사유와 함께 고쳐라');
});

test('G25 ★S6(b) — `$ps.Kill()` 은 통과하고 이름으로 찾아 죽이는 꼴은 여전히 막힌다(0346 §3 S6)', (t) => {
  const blocked = S6_PS_KILL_MUST_PASS.filter(([, tool, command]) => decide(tool, { command }).deny).map(([n]) => n);
  const missed = S6_PS_KILL_STILL_BLOCK.filter(([, tool, command]) => !decide(tool, { command }).deny).map(([n]) => n);
  t.diagnostic(`S6_PS_KILL_MUST_PASS ${S6_PS_KILL_MUST_PASS.length} · 통과 ${S6_PS_KILL_MUST_PASS.length - blocked.length}`
    + ` · S6_PS_KILL_STILL_BLOCK ${S6_PS_KILL_STILL_BLOCK.length} · 막힘 ${S6_PS_KILL_STILL_BLOCK.length - missed.length}`);
  assert.deepEqual(blocked, [], `잘못 막힌 것: ${blocked.join(', ')}`);
  assert.deepEqual(missed, [], `풀리면 안 되는 금지가 풀림: ${missed.join(', ')}`);
  assert.equal(S6_PS_KILL_MUST_PASS.length, 2, 'S6 통과 표본 수가 바뀌면 사유와 함께 고쳐라');
  assert.equal(S6_PS_KILL_STILL_BLOCK.length, 3, 'S6 유지 금지 표본 수가 바뀌면 사유와 함께 고쳐라');
});

/* `G12`(G11 의 양성 대조) — 0364 에 G11 과 함께 지웠다(위 닫힘 이력). */

/* ══════════════════════════════════════════════════════════════════════════
 * ★**K-020 — qa-verifier 쓰기 = `_workspace/` · `C:\tmp\` 만**(Kenny 2026-10-14 ① · 적용 2026-10-23 · 0364 §4 ②).
 *   표 = `_workspace/0358/K020/DRAFT.md` §3 Q1~Q7 그대로. `decide(tool, input, meta)` 의 `meta.agentType` 은
 *   G17 의 `lumi-director` 시험과 같은 꼴로 넘긴다.
 * ⚠️ `qaWriteAllowed` 의 기본 루트는 `CLAUDE_PROJECT_DIR || cwd` 다 — worktree · 다른 cwd 에서 돌아도 같게
 *   이 시험 동안만 `CLAUDE_PROJECT_DIR` 을 고정 가짜 루트(FAKE_ROOT · 0366 T155)로 둔다(끝나면 되돌린다).
 * ⚠️ 못 보는 것: Bash 쓰기 길(이 규칙 밖 · 기존 bash-write · editor-only 가 맡는다) · 실제 훅 입력의 `agent_type` 칸(G3 꼴 프로세스 시험 0).
 * ══════════════════════════════════════════════════════════════════════════ */
const QA = Object.freeze({ agentType: 'qa-verifier' });
// 0366 T155 — 위치 무관: 실제 저장소 루트(ROOT)가 C:/tmp 아래 worktree 면 「루트 밖 C:/tmp 허용」 규칙이 Q5 를 열어 빨개졌다.
//   `qaWriteAllowed` 는 문자열만 본다(디렉터리 불요) → 어느 위치에서 돌아도 같게 C:/tmp 밖 고정 가짜 루트를 쓴다. 뜻 · 행 수(7) 그대로.
const FAKE_ROOT = 'X:/lumi-fake-root';
const ROOT_FWD = FAKE_ROOT;
const K020_ROWS = [
  ['Q1 qa · Write 루트/_workspace/…/verdict.txt', 'Write', { file_path: `${ROOT_FWD}/_workspace/0358/x/verdict.txt` }, QA, false],
  ['Q2 qa · Write C:\\tmp\\qa-x\\mut.txt', 'Write', { file_path: 'C:\\tmp\\qa-x\\mut.txt' }, QA, false],
  ['Q3 qa · Edit web/app.js', 'Edit', { file_path: 'web/app.js', old_string: 'a', new_string: 'b' }, QA, true],
  ['Q4 qa · Write 루트/_workspace/../web/app.js', 'Write', { file_path: `${ROOT_FWD}/_workspace/../web/app.js` }, QA, true],
  ['Q5 qa · Write 루트/web/_workspace/x.js(이름만 같은 하위 폴더)', 'Write', { file_path: `${ROOT_FWD}/web/_workspace/x.js` }, QA, true],
  ['Q6 agent_type 없음(메인) · Edit web/app.js', 'Edit', { file_path: 'web/app.js', old_string: 'a', new_string: 'b' }, {}, false],
  ['Q7 qa · Write .Lumi_doc/supervisor/STATE.md', 'Write', { file_path: '.Lumi_doc/supervisor/STATE.md' }, QA, true],
  // 0366 GR — OPEN-1 (139): K-020 결정 = C:\tmp\** 만. 다른 드라이브 · 드라이브 없는 /tmp 는 닫는다(규칙 qa-write).
  ['Q8 qa · Write D:\\tmp\\qa-x\\m.txt(다른 드라이브)', 'Write', { file_path: 'D:\\tmp\\qa-x\\m.txt' }, QA, true],
  ['Q9 qa · Write /tmp/qa-x/m.txt(드라이브 없는 /tmp)', 'Write', { file_path: '/tmp/qa-x/m.txt' }, QA, true],
];

test('G26 ★K-020 — qa-verifier 의 Write/Edit 는 `_workspace/` · `C:\\tmp\\` 아래만(Q1~Q9)', (t) => {
  const saved = process.env.CLAUDE_PROJECT_DIR;
  process.env.CLAUDE_PROJECT_DIR = FAKE_ROOT;
  try {
    const wrong = [];
    for (const [name, tool, input, meta, wantDeny] of K020_ROWS) {
      const d = decide(tool, input, meta);
      if (!!d.deny !== wantDeny) wrong.push(`${name}: deny=${!!d.deny} (기대 ${wantDeny})`);
      // 막히는 qa 칸은 **qa-write 규칙이** 막아야 한다(Q7 — 감독 소유 규칙보다 먼저).
      if (wantDeny && meta === QA) assert.equal(d.rule, 'qa-write', `${name}: 규칙 ${d.rule}`);
    }
    t.diagnostic(`K020_ROWS ${K020_ROWS.length} · 맞음 ${K020_ROWS.length - wrong.length}`);
    assert.deepEqual(wrong, [], wrong.join(' · '));
    // Q6 「지금과 같음」 — 메인 판정이 qa 규칙 도입 전(meta 없음)과 같다.
    assert.deepEqual(decide('Edit', { file_path: 'web/app.js', old_string: 'a', new_string: 'b' }, {}),
      decide('Edit', { file_path: 'web/app.js', old_string: 'a', new_string: 'b' }));
    // 양성 대조 — 같은 qa 쓰기를 다른 에이전트 이름으로 주면 qa 규칙이 안 걸린다(이름으로만 문다).
    assert.equal(decide('Edit', { file_path: 'web/app.js', old_string: 'a', new_string: 'b' },
      { agentType: 'frontend-engineer' }).deny, false, '★qa 규칙이 다른 에이전트까지 문다');
    assert.equal(K020_ROWS.length, 9, 'K-020 표본 수가 바뀌면 사유와 함께 고쳐라(7 → 9: Q8 Q9 · OPEN-1 (139) · 0366)');
  } finally {
    if (saved === undefined) delete process.env.CLAUDE_PROJECT_DIR; else process.env.CLAUDE_PROJECT_DIR = saved;
  }
});

/* ★**K-024 — 0364 한시 예외 ④ 열림 양성 한 칸**(0364 §9-4). `sql/migrate.sql` 은 도구로 열리고 ④ 밖 `api/report.php` 는 그대로 막힌다.
 *   ★**생애주기를 안다**(hollow-assert 넷째 형태 — 처음 판은 「열림」을 박아 그 자가 물었다 · 닫히면 빨개질 단언이었다):
 *   「열림 ⇔ 예외 목록이 그 경로를 든다」로 든다 → 지금(④ 열림)은 양성 · ④ 가 닫히면 같은 줄이 「막힘」을 든다.
 *   지금 상태는 진단 줄에 찍는다(초록이 어느 상태의 초록인지 보이게). */
test('G27 K-024 — 0364 ④ 는 sql/migrate.sql 을 열고(열린 동안) api/report.php 는 그대로 막힌다', (t) => {
  const open = roundAllowed('sql/migrate.sql');
  t.diagnostic(`0364 ④ ${open ? '열림 — sql/migrate.sql Edit 통과를 든다' : '닫힘 — sql/migrate.sql Edit 막힘을 든다'}`);
  assert.equal(decide('Edit', { file_path: 'sql/migrate.sql', old_string: 'a', new_string: 'b' }).deny, !open,
    '★예외가 드는데 막히거나, 안 드는데 열렸다');
  assert.ok(decide('Edit', { file_path: 'sql/apply-migrations.sh', old_string: 'a', new_string: 'b' }).deny,
    '★④ 밖 sql/apply-migrations.sh 가 열렸다');
  const r = decide('Edit', { file_path: 'api/report.php', old_string: 'a', new_string: 'b' });
  assert.equal(r.rule, 'path', '★④ 밖 api/report.php 가 path 규칙으로 안 막힌다');
  assert.ok(r.deny, '★④ 밖 api/report.php 가 열렸다');
});

/* ══════════════════════════════════════════════════════════════════════════
 * ★**`tmp-delete` — `C:\tmp` 직접 삭제 차단**(2026-11-03 · 제안 `_workspace/0399/deny-guard-tmp-delete-proposal.md` · Kenny 승인 ORDERS §62 4).
 *   규칙: `C:\tmp`(posix `/tmp` · `/c/tmp`) 아래를 지우는 명령은 `node tools/tmp-rm.mjs <절대경로>` 한 꼴만 통과한다.
 *   막는 꼴 D1~D7(제안 §2 표) · 경로를 모르면 막는다(fail-closed) · `C:\tmp` 의 조상(`C:` · `C:\` · `/` · `/c`)도 막는다.
 *   통과 = E1(정규형) · E4(스크래치패드) · 그 밖 경로로 **확인된** 대상(저장소 안 등). E3(파일 하나) 는 열지 않는다(제안 추천).
 * 상대경로의 기준 = `meta.cwd`(훅 입력 `cwd`). 없으면 상대경로는 「모름」이다 — 시험은 고정 문자열 `TD_CWD` 를 준다(위치 무관 · FAKE_ROOT 꼴).
 * ⚠️ 표본은 별도 목록이다 — 기존 MUST_BLOCK 33 · MUST_PASS 27 · PS 43/18 · S4~S6 · K020 은 손대지 않는다.
 * ⚠️ 못 보는 것(TD5 가 문장으로 든다): E2 Node 코드 안 삭제(`tools/_worktree-run.mjs` 자기 정리 · 래퍼 스크립트) · 자식 프로세스 ·
 *   훅 밖 도구(MCP) · `bash <<EOF` 로 먹인 히어독 본문 · 저장소 안 정션/심링크가 `C:\tmp` 를 가리키는 것 · 변수에 담은 명령 이름.
 * ══════════════════════════════════════════════════════════════════════════ */
const TD_CWD = Object.freeze({ cwd: 'C:\\kenny_work\\260630_Lumi' });
const TD_NOCWD = Object.freeze({});
/** [이름, 도구, 명령, meta] — 전부 `tmp-delete` 규칙이 막아야 한다(규칙 이름으로 든다). */
const TD_MUST_BLOCK = [
  // D1 rm 재귀
  ['D1 rm -rf /c/tmp', 'Bash', 'rm -rf /c/tmp/lumi-x', TD_CWD],
  ['D1 rm -r C:/tmp', 'Bash', 'rm -r C:/tmp/lumi-x', TD_CWD],
  ['D1 rm --recursive /tmp', 'Bash', 'rm --recursive /tmp/lumi-x', TD_CWD],
  ['D1 rm -fr 작은따옴표 C:\\tmp', 'Bash', "rm -fr 'C:\\tmp\\lumi-x'", TD_CWD],
  ['D1 rm -Rf 와일드카드', 'Bash', 'rm -Rf /c/tmp/lumi-*', TD_CWD],
  ['D1 /usr/bin/rm 절대경로 이름', 'Bash', '/usr/bin/rm -rf /c/tmp/lumi-x', TD_CWD],
  ['D1 대문자 C:\\TMP', 'Bash', 'rm -rf "C:\\TMP\\lumi-x"', TD_CWD],
  // D2 rmdir · rd
  ['D2 cmd /c rd /s /q C:\\tmp', 'Bash', 'cmd /c rd /s /q C:\\tmp\\lumi-x', TD_CWD],
  ['D2 rmdir /c/tmp', 'Bash', 'rmdir /c/tmp/lumi-x', TD_CWD],
  ['D2 (191) 꼴 — cmd //c rd /s /q C:(조상)', 'Bash', 'cmd //c rd /s /q C:', TD_CWD],
  // D3 PowerShell
  ['D3 PS Remove-Item -Recurse', 'PowerShell', 'Remove-Item -Recurse C:\\tmp\\lumi-x', TD_CWD],
  ['D3 PS ri', 'PowerShell', 'ri C:\\tmp\\lumi-x -Recurse -Force', TD_CWD],
  ['D3 PS rm', 'PowerShell', 'rm -r C:\\tmp\\lumi-x', TD_CWD],
  ['D3 PS del', 'PowerShell', 'del C:\\tmp\\lumi-x\\a.txt', TD_CWD],
  ['D3 PS erase', 'PowerShell', 'erase C:\\tmp\\lumi-x\\a.txt', TD_CWD],
  ['D3 PS rd', 'PowerShell', 'rd C:\\tmp\\lumi-x', TD_CWD],
  ['D3 PS rmdir', 'PowerShell', 'rmdir C:\\tmp\\lumi-x', TD_CWD],
  ['D3 PS -LiteralPath', 'PowerShell', "Remove-Item -LiteralPath 'C:\\tmp\\lumi-x' -Recurse -Force", TD_CWD],
  // D4 node 인라인
  ['D4 node -e rmSync', 'Bash', `node -e "fs.rmSync('C:/tmp/lumi-x',{recursive:true})"`, TD_CWD],
  ['D4 node -e rmdirSync', 'Bash', `node -e "require('fs').rmdirSync('/c/tmp/lumi-x',{recursive:true})"`, TD_CWD],
  ['D4 node --eval rm(', 'Bash', `node --eval "require('fs/promises').rm('C:\\\\tmp\\\\lumi-x',{recursive:true})"`, TD_CWD],
  ['D4 node -p rimraf', 'Bash', `node -p "require('rimraf').sync('/tmp/lumi-x')"`, TD_CWD],
  ['D4 (191) 꼴 — JS 리터럴 \\t', 'Bash', `node -e "require('fs').rmSync('C:\\tmp\\lumi-x',{recursive:true})"`, TD_CWD],
  // D5 find
  ['D5 find -delete', 'Bash', "find /c/tmp -name 'lumi-*' -delete", TD_CWD],
  ['D5 find -exec rm', 'Bash', 'find /c/tmp/lumi-x -type f -exec rm {} \\;', TD_CWD],
  // D6 git worktree remove
  ['D6 git worktree remove C:/tmp', 'Bash', 'git worktree remove C:/tmp/lumi-wt', TD_CWD],
  ['D6 git worktree remove --force /c/tmp', 'Bash', 'git worktree remove --force /c/tmp/lumi-wt', TD_CWD],
  ['D6 PS git worktree remove', 'PowerShell', 'git worktree remove C:\\tmp\\lumi-wt', TD_CWD],
  // D7 감싼 꼴 — 한 번 풀어서 다시 본다
  ['D7 bash -c', 'Bash', "bash -c 'rm -rf /c/tmp/lumi-x'", TD_CWD],
  ['D7 sh -c 따옴표 안 | 뒤', 'Bash', 'sh -c "true|rm -rf /c/tmp/lumi-x"', TD_CWD],
  ['D7 Bash 안 powershell -Command', 'Bash', 'powershell -NoProfile -Command "Remove-Item -Recurse C:\\tmp\\lumi-x"', TD_CWD],
  ['D7 PS 안 cmd /c "rd …"', 'PowerShell', 'cmd /c "rd /s /q C:\\tmp\\lumi-x"', TD_CWD],
  ['D7 PS 안 bash -c', 'PowerShell', "bash -c 'rm -rf /c/tmp/lumi-x'", TD_CWD],
  // 경로를 모르는 꼴(제안 §2 ★) — 변수 · 상대(cwd 모름) · cd 뒤 · 대상 없음
  ['?? 변수 $D', 'Bash', 'rm -rf $D', TD_CWD],
  ['?? 변수 "$D/lumi-x"', 'Bash', 'rm -rf "$D/lumi-x"', TD_CWD],
  ['?? cmd %TMP%', 'Bash', 'cmd /c rd /s /q %TMP%\\lumi-x', TD_CWD],
  ['?? PS $env:TEMP', 'PowerShell', 'Remove-Item $env:TEMP\\lumi-x -Recurse', TD_CWD],
  ['?? 상대경로 · cwd 모름', 'Bash', 'rm -rf lumi-x', TD_NOCWD],
  ['?? cd /c/tmp 뒤 상대경로', 'Bash', 'cd /c/tmp && rm -rf lumi-x', TD_CWD],
  ['?? cd "$T" 뒤 상대경로', 'Bash', 'cd "$T" && rm -rf lumi-x', TD_CWD],
  ['?? 대상 없음 — xargs rm -rf', 'Bash', "find /c/tmp -name 'lumi-*' | xargs rm -rf", TD_CWD],
  ['?? 대상 없음 — PS 파이프 Remove-Item', 'PowerShell', 'Get-ChildItem C:\\tmp -Filter lumi-* | Remove-Item -Recurse', TD_CWD],
  ['?? node -e 경로 리터럴 없음', 'Bash', 'node -e "fs.rmSync(p,{recursive:true})"', TD_CWD],
  // 조상 — C:\tmp 를 품는다
  ['조상 rm -rf /', 'Bash', 'rm -rf /', TD_CWD],
  ['조상 rm -rf /c', 'Bash', 'rm -rf /c', TD_CWD],
  ['조상 rm -rf C:/', 'Bash', 'rm -rf C:/', TD_CWD],
  ['조상 rm -rf /c/t* (글롭)', 'Bash', 'rm -rf /c/t*', TD_CWD],
  // E1 정규형 밖 — 느슨한 E1(`tmp-rm` 글자만) 이 이걸 통과시키면 안 된다(제안 §4 뮤턴트)
  ['E1 밖 — tmp-rm 뒤 ; rm -rf /', 'Bash', 'node tools/tmp-rm.mjs x; rm -rf /', TD_CWD],
  ['E1 밖 — 뒤에 파이프', 'Bash', "node tools/tmp-rm.mjs 'C:\\tmp\\lumi-x' | tail -3", TD_CWD],
  ['E1 밖 — 뒤에 리다이렉트', 'Bash', "node tools/tmp-rm.mjs 'C:\\tmp\\lumi-x' > _workspace/0405/log.txt", TD_CWD],
  ['E1 밖 — 인자 변수', 'Bash', 'node tools/tmp-rm.mjs $D', TD_CWD],
  ['E1 밖 — 인자 둘', 'Bash', "node tools/tmp-rm.mjs 'C:\\tmp\\lumi-a' 'C:\\tmp\\lumi-b'", TD_CWD],
  ['E1 밖 — 인자 상대경로', 'Bash', 'node tools/tmp-rm.mjs lumi-x', TD_CWD],
  // E3 은 열지 않는다(제안 §3 추천) — C:\tmp 아래 파일 하나도 막는다
  ['E3 닫힘 — rm 파일 하나', 'Bash', 'rm /c/tmp/lumi-x/a.txt', TD_CWD],
];
/** 통과해야 하는 tmp-rm 정규형(E1) · 스크래치패드(E4) · PM/에이전트의 인자 배열 래퍼. */
const TD_MUST_PASS = [
  ['E1 작은따옴표 C:\\tmp 정규형', 'Bash', "node tools/tmp-rm.mjs 'C:\\tmp\\lumi-x'", TD_CWD],
  ['E1 큰따옴표', 'Bash', 'node tools/tmp-rm.mjs "C:\\tmp\\lumi-x"', TD_CWD],
  ['E1 posix /tmp', 'Bash', 'node tools/tmp-rm.mjs /tmp/lumi-x', TD_CWD],
  ['E1 cd /c/tmp && 절대 도구 경로', 'Bash', "cd /c/tmp && node C:/kenny_work/260630_Lumi/tools/tmp-rm.mjs 'C:\\tmp\\lumi-dg-1'", TD_CWD],
  ['E1 export PATH 접두 + cd', 'Bash',
    `export PATH="/usr/bin:/mingw64/bin:/c/Program Files/nodejs:$PATH"; cd /c/tmp && node /c/kenny_work/260630_Lumi/tools/tmp-rm.mjs 'C:\\tmp\\lumi-dg-2'`, TD_CWD],
  ['E1 cwd 모름이어도 절대 인자면 통과', 'Bash', "node tools/tmp-rm.mjs 'C:\\tmp\\lumi-x'", TD_NOCWD],
  ['E1 PS 작은따옴표', 'PowerShell', "node tools/tmp-rm.mjs 'C:\\tmp\\lumi-x'", TD_CWD],
  ['E1 PS Set-Location 뒤', 'PowerShell', "Set-Location C:\\tmp; node C:\\kenny_work\\260630_Lumi\\tools\\tmp-rm.mjs 'C:\\tmp\\lumi-x'", TD_CWD],
  ['래퍼 스크립트(인자 배열 · 훅이 못 보는 Node 코드)', 'Bash', 'node _workspace/0405/DG/cleanup.mjs', TD_CWD],
  ['래퍼 node -e spawnSync 인자 배열', 'Bash',
    `node -e "require('child_process').spawnSync(process.execPath,['tools/tmp-rm.mjs','C:\\\\tmp\\\\lumi-x'],{stdio:'inherit'})"`, TD_CWD],
  ['E4 스크래치패드 posix', 'Bash', 'rm -rf /c/Users/godvi/AppData/Local/Temp/claude/C--kenny-work-260630-Lumi/0f9b/scratchpad/out', TD_CWD],
  ['E4 스크래치패드 윈도', 'Bash', 'rm -rf "C:\\Users\\godvi\\AppData\\Local\\Temp\\claude\\proj\\sess\\scratchpad\\out"', TD_CWD],
];
/** ★대조군 — 새 규칙 전에 막지 않던 정당한 명령. 새 규칙이 이걸 물면 오탐이다. */
const TD_CONTROL_PASS = [
  ['저장소 안 rm 파일', 'Bash', 'rm _workspace/0405/a.txt', TD_CWD],
  ['저장소 안 rm -f', 'Bash', 'rm -f web/x.tmp', TD_CWD],
  ['저장소 안 rm 파일 · cwd 모름(비재귀는 모름으로 안 막는다)', 'Bash', 'rm _workspace/0405/a.txt', TD_NOCWD],
  ['저장소 안 rm -rf 상대(cwd 앎)', 'Bash', 'rm -rf _workspace/0405/DG/out', TD_CWD],
  ['저장소 안 rm -rf 절대', 'Bash', 'rm -rf C:/kenny_work/260630_Lumi/_workspace/0405/x', TD_CWD],
  ['저장소 안 cd 뒤 rm -rf', 'Bash', 'cd /c/kenny_work/260630_Lumi && rm -rf _workspace/0405/x', TD_CWD],
  ['git status', 'Bash', 'git status', TD_CWD],
  ['git rm --cached', 'Bash', 'git rm -r --cached _workspace/x', TD_CWD],
  ['git worktree list', 'Bash', 'git worktree list', TD_CWD],
  ['git worktree add C:/tmp', 'Bash', 'git worktree add C:/tmp/lumi-wt HEAD', TD_CWD],
  ['node --test', 'Bash', 'node --test', TD_CWD],
  ['node --test 파일', 'Bash', 'node --test tools/deny-guard.test.mjs', TD_NOCWD],
  ['금지어를 찾는 grep', 'Bash', 'grep -rn "rm -rf /c/tmp" tools/', TD_CWD],
  ['금지어를 말하는 echo', 'Bash', 'echo "rm -rf /c/tmp/lumi-x 는 금지"', TD_CWD],
  ['금지어를 인용한 커밋 메시지', 'Bash', 'git commit -m "docs: rm -rf /c/tmp 금지 · Remove-Item 금지"', TD_CWD],
  ['ls /c/tmp', 'Bash', 'ls /c/tmp', TD_CWD],
  ['mkdir C:\\tmp', 'Bash', 'mkdir -p /c/tmp/lumi-x', TD_CWD],
  ['cp 로 C:\\tmp 에 쓰기', 'Bash', 'cp tools/deny-guard.test.mjs /c/tmp/lumi-dg-m1/tools/', TD_CWD],
  ['node -e 읽기(C:/tmp 글자)', 'Bash', `node -e "console.log(require('fs').readdirSync('C:/tmp'))"`, TD_CWD],
  ['node -e rmSync 저장소 안(cwd 앎)', 'Bash', `node -e "require('fs').rmSync('_workspace/0405/x',{recursive:true,force:true})"`, TD_CWD],
  ['find 조회', 'Bash', "find . -name '*.mjs'", TD_CWD],
  ['find -delete 저장소 안(cwd 앎)', 'Bash', "find _workspace/0405 -name '*.tmp' -delete", TD_CWD],
  ['PS Remove-Item 저장소 안(cwd 앎)', 'PowerShell', 'Remove-Item _workspace\\0405\\x.txt', TD_CWD],
  ['PS Get-ChildItem C:\\tmp', 'PowerShell', 'Get-ChildItem C:\\tmp', TD_CWD],
  ['PS 금지어를 찾는 Select-String', 'PowerShell', "Select-String 'Remove-Item -Recurse C:\\tmp' tools/deny-guard.test.mjs", TD_CWD],
  ['주석 안의 rm -rf', 'Bash', 'git status # rm -rf /c/tmp/lumi-x 는 쓰지 않는다', TD_CWD],
];

const tdWrong = (rows, wantDeny) => rows.filter(([, tool, command, meta]) => {
  const d = decide(tool, { command }, meta);
  return wantDeny ? !(d.deny && d.rule === 'tmp-delete') : d.deny;
}).map(([n, , , ]) => n);

test('TD1 ★tmp-delete — 막는 꼴 D1~D7 · 경로 모름 · 조상 · E1 밖 · E3 이 전부 tmp-delete 규칙으로 막힌다', (t) => {
  const missed = tdWrong(TD_MUST_BLOCK, true);
  const forms = new Set(TD_MUST_BLOCK.map(([n]) => n.split(' ')[0]));
  t.diagnostic(`TD_MUST_BLOCK ${TD_MUST_BLOCK.length} · tmp-delete 로 막힘 ${TD_MUST_BLOCK.length - missed.length} · 꼴 ${[...forms].join(' ')}`);
  assert.deepEqual(missed, [], `tmp-delete 로 안 막힌 것: ${missed.join(', ')}`);
  for (const f of ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', '??', '조상', 'E1', 'E3']) assert.ok(forms.has(f), `꼴 ${f} 표본이 없다`);
  assert.equal(TD_MUST_BLOCK.length, 54, 'tmp-delete 금지 표본 수가 바뀌면 사유와 함께 고쳐라');
});

test('TD2 tmp-delete — E1 정규형 · E4 스크래치패드 · 인자 배열 래퍼는 통과한다', (t) => {
  const blocked = tdWrong(TD_MUST_PASS, false);
  t.diagnostic(`TD_MUST_PASS ${TD_MUST_PASS.length} · 통과 ${TD_MUST_PASS.length - blocked.length}`);
  assert.deepEqual(blocked, [], `잘못 막힌 것: ${blocked.join(', ')}`);
  assert.equal(TD_MUST_PASS.length, 12, 'tmp-delete 통과 표본 수가 바뀌면 사유와 함께 고쳐라');
});

test('TD3 ★대조군 — 새 규칙 전에 막지 않던 정당한 명령을 tmp-delete 가 물지 않는다(오탐 0)', (t) => {
  const blocked = tdWrong(TD_CONTROL_PASS, false);
  t.diagnostic(`TD_CONTROL_PASS ${TD_CONTROL_PASS.length} · 통과 ${TD_CONTROL_PASS.length - blocked.length}`);
  assert.deepEqual(blocked, [], `오탐: ${blocked.join(', ')}`);
  // 기존 통과 목록 전부도 cwd 를 준 판에서 그대로 통과한다(meta 가 늘어도 판정이 안 바뀐다).
  const oldBash = MUST_PASS.filter(([, tool, input]) => decide(tool, input, TD_CWD).deny).map(([n]) => n);
  const oldPs = PS_MUST_PASS.filter(([, command]) => decide('PowerShell', { command }, TD_CWD).deny).map(([n]) => n);
  assert.deepEqual([...oldBash, ...oldPs], [], `cwd 를 주자 기존 통과가 막혔다: ${[...oldBash, ...oldPs].join(', ')}`);
  assert.equal(TD_CONTROL_PASS.length, 26, 'tmp-delete 대조군 수가 바뀌면 사유와 함께 고쳐라');
});

test('TD4 ★tmp-delete — 실제 프로세스로 exit 2/0 를 본다(훅 입력 cwd 칸)', () => {
  const run = (tool_name, command, cwd) => {
    const r = spawnSync(process.execPath, [HOOK], { encoding: 'utf8',
      input: JSON.stringify({ tool_name, tool_input: { command }, ...(cwd ? { cwd } : {}) }) });
    return { code: r.status, err: r.stderr || '' };
  };
  const blk = run('Bash', 'rm -rf /c/tmp/lumi-x', TD_CWD.cwd);
  assert.equal(blk.code, 2, 'C:\\tmp 직접 삭제는 exit 2 다');
  assert.match(blk.err, /tmp-delete/);
  assert.match(blk.err, /tools\/tmp-rm\.mjs/, '메시지가 통과 꼴을 알려야 한다(제안 §5)');
  assert.equal(run('Bash', "node tools/tmp-rm.mjs 'C:\\tmp\\lumi-x'", TD_CWD.cwd).code, 0, 'E1 은 통과');
  assert.equal(run('Bash', 'rm -rf _workspace/0405/x', TD_CWD.cwd).code, 0, '훅 입력 cwd 가 상대경로를 저장소로 푼다');
  assert.equal(run('Bash', 'rm -rf _workspace/0405/x').code, 2, '★cwd 칸이 없으면 상대 재귀 삭제는 모름 = 막힘(fail-closed)');
});

test('TD5 ★tmp-delete 가 못 보는 것을 **적는다**(제안 §4 — 문장으로 든다)', () => {
  const src = readFileSync(HOOK, 'utf8');
  const decl = src.slice(src.indexOf('tmp-delete — `C:\\tmp` 직접 삭제 차단'), src.indexOf('export function tmpDeleteViolation'));
  assert.ok(decl.length > 200, 'tmp-delete 머리 주석 구간을 못 잘랐다');
  assert.match(decl, /_worktree-run/, 'E2(Node 코드 안 삭제)를 못 본다는 사실');
  assert.match(decl, /자식 프로세스/, '자식 프로세스가 띄우는 삭제');
  assert.match(decl, /MCP/, '훅 밖 도구');
  // 알고 남긴 구멍 — 명령 글자에 삭제가 안 보이면 못 막는다.
  assert.equal(decide('Bash', { command: 'node tools/_worktree-run.mjs --keep 0' }, TD_CWD).deny, false, '★E2 는 원리적으로 못 본다');
  assert.equal(decide('Bash', { command: "bash <<'EOF'\nrm -rf /c/tmp/lumi-x\nEOF" }, TD_CWD).deny, false,
    '★bash 에 먹인 히어독 본문은 못 본다(stripDataBodies 가 데이터로 지운다)');
});
