---
seq:        0390
방향:        order
트랙:        코드
선행:        0389
발신:        2026-11-01T22:07+0900
              ↳ ★잰 방법: director 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-11-01T22:07+0900`(총괄 `REPORT.md` 맨 위 9 항목(21:50 ~ 10:30) · `ORDERS.md` §35~§40 전문 · 판정서 0389 전문 · STATE · README §8-b 1~26 · §11-e · OPEN-1 (183)(190) 블록 · LEDGER 끝 · KENNY 열린 표 · `_workspace/0389/qa/verdict.txt` N1~N9 · `_workspace/0389/G20/meta.txt` · `p1-names.txt`↔`p2-names.txt` diff · `G20/run.sh:62` · `sql/apply-migrations.sh` 전문 · `tools/deploy.sh` 전문 · `api/ratelimit.php:216-253` · `api/db.php:118-128` · `.github/workflows/health.yml:35-44` · `ci.yml:145-157` · `tools/_proc-tree.mjs:76-164` · `tools/suite-run.test.mjs:150-200` · skip 5 시험 머리(`comp-reimport.test.mjs:23-63` · `comp-arrival.test.mjs:10-33` · `web/v2CoupleCompLiterals.test.js:39 · 379-385`) · `git log --all` 옛 사본 셋 0 · scratchpad `rm.mjs` 바이트(`od -c`) · 그 문자열 리터럴만 eval · `gh run list --workflow health.yml -L 12` 를 본 뒤 · 이 파일 쓰기 직전). HEAD `5917d48`(트리 `4f731baa`) · 로컬 = origin/main
상태:        닫힘
닫힘사유:     감독 0391(2026-11-02T10:28+0900) — 웨이브 통과: RM 066eaec · BT c68a2c3 · S8n 5b059ad · G22 두 판 3169 중 pass 3164 · skip 5(닫힌 집합) · push 5917d48..5b059ad(K-028) · CI unit 단계 success → (192) 닫힘
다음보고:     0391
읽은시각:     2026-11-01T22:16+0900 (메인 PM 이 감독 보고를 받은 뒤 · 셸 date · 도착 커밋 f9feaeb 다음 커밋에서 채움)
---

# 판정 0390 — 저장소 삭제 사고 **원인 = JS 문자열 리터럴의 `\t`(탭) → `rd /s /q C:`**(바이트로 섬) · 삭제 규칙 README §8-b 27 + 위임 문장 고정 + 도구 `tmp-rm` · skip 5 = **사실로 받음 · 되살리지 않음**(§8-b 28) · N7 = **fail-closed 유지 · 서버 배포 K4 체크 줄** · B183 시험 틈 N1~N3 = 이번 웨이브 · **S8n = 이번 웨이브**(`_proc-tree.mjs:157`) · G21 · 새 K = **K-028**(push · 비블로킹)

> 트리거 = A(총괄 §36~§40 · 메인 요청 · 사고 후속) + B(0389 웨이브 받음). **0389 는 이 판정으로 닫는다.**

## 1. 받은 사실 · 예상 ↔ 실제

- **0389 웨이브 받음.** 커밋 `7594c63` X2 · `f5643dd` Q3W · `5917d48` B183 · G20 두 판 = `npm test` **3159 중 pass 3154 · fail 0 · cancelled 0 · skip 5** · qa 안 칸 같은 수(원문 줄 · 신선도 yes) · flow exit 0 · t170 초록 · 새 잔여 worktree 0 · 임시 인덱스 트리 `4f731baa` = `5917d48^{tree}`(director 셸에서 댐). 기준 3150 + n₁ 9 = **3159 맞음.** 이름 「다름 diff 10 줄」 = skip(﹣) 줄 5 × 두 판의 ms 값만 다름(director 가 `diff p1-names.txt p2-names.txt` 원자료로 댐 · 이름 · 사유 글자 같음) → **받음**(하네스 결함 · §2-2).
- **0389 §1 예상 대조**: GitHub unit `not ok` **1**(S8n) → 실제 1(run 41258315505 · 41305894937 두 판) = **맞음**. health C4 → `20d181d` 뒤 첫 판 success(06:50Z) = **맞음 · 한 판뿐**(그 뒤 새 판 0 — `gh run list` 실측 · 확정 근거는 연속 초록). push `20d181d..5917d48`(K-027 → 결정 표) · 라이브 legal version 7 · 「5. 면책」 화면 캡처는 못 함(Playwright 연결 실패 · 0389 §2-1 캡처 칸 미달 = 이월 · §6).
- **예상 표**(패킷을 읽은 뒤 · 코드를 열기 전에 적은 것 → 실제):

| # | 물음 | 예상 | 실제 | 내 모형의 어디가 |
|---|---|---|---|---|
| E1 | 사고 원인 | 총괄 추정 그대로(「cmd 에 넘긴 경로가 다르게 해석」) · 확정 못 함 | **바이트로 섬.** scratchpad `rm.mjs`(353 B · sha256 `91fea4ef53bf…` · mtime 10:16:30.04 · 지금도 있음) 2 행 `const d='C:\tmp\lumi-0389-x2';` — JS 가 `\t` 를 **탭**으로, `\l` 을 `l` 로 바꿔 값 = `C:` + TAB + `mplumi-0389-x2`(17 자 · 리터럴만 eval · 실행 0). `cmd /c rd /s /q <그 값>` → cmd 가 탭을 구분자로 읽어 **`rd /s /q C:`**(= C 드라이브의 현재 폴더 = spawnSync 가 물려받은 cwd = 저장소) + 없는 상대 경로 하나. 쓰던 폴더라 루트만 남고 속이 비었다 · 같은 이유로 **`C:\tmp\lumi-0389-x2` 는 지금도 있다**(mtime 10:15:45 · 실측) | 「cmd 가 바꿨다」 가 아니라 **JS 가 먼저 바꿨다.** CLAUDE.md 「문자열을 구조로 해석하는 코드」 규율의 **일곱 번째** · 메모리 「정규식 리터럴의 백슬래시가 실제 바이트로 굳는다」(4 회)가 **정규식 밖으로** 나온 첫 실물 — 문법은 성공하고 뜻이 틀렸다(예외 0 · 종료 0) |
| E2 | skip 5 입력을 되살릴 수 있나 | git 이력에서 되살린다 | **틀림.** 옛 사본 셋(`Yeona Redesign.dc.html` · `prev-live-baseline.dc.html` · `live-Yeona-Redesign.jul21-backup.dc.html`)은 `git log --all` **0** — 추적된 적이 없다 · 백업 `*-backup*` ≥ 10 도 같음 · `_workspace/0334/comp-literals.txt` 는 그 회차 손 산출(생성 도구 `grep -rln comp-literals tools` **0**) | 「한 번 있던 것은 이력에 있다」 는 추적 파일에만 참이다 |
| E3 | N7 서버에 표가 있나 | 모른다 | **반쯤.** `lumi_rate_limits` = **간접 증거 있음**: health 06:50Z success = `tools/smoke.sh` room.php create(`health.yml:40-44`) → `rate_limit('room_create')`(`api/room.php:269`) → `INSERT INTO lumi_rate_limits`(`api/ratelimit.php:229`) · 표가 없으면 `q()` 가 `db_error` 500(`api/db.php:124-127`) → smoke ✗. ⚠️`vars.LUMI_API_ORIGIN` 값은 안 봄(기본값 = Cafe24). ★**qa 가 안 든 둘째: `reports`** 도 `migrate.sql` 손 0 · smoke 길 0 → **증거 0** | N7 의 분모가 하나가 아니라 둘(`migrate.sql` 이 안 만지는 연아 표 = `reports` · `lumi_rate_limits`) |
| E4 | S8n 원인 | 0386 추정 그대로 | **코드 읽기로 섬 · 리눅스 관측 0.** `tools/_proc-tree.mjs:157` `readProcTable()` 기본 인자 = `procTableTimeoutMs()`(:77-80) = 시험 손잡이 `LUMI_PROC_TABLE_TIMEOUT_MS=1` 을 그대로 읽음 → 1 ms → 표 null → 뿌리만 SIGKILL(:162). 윈도 갈래(:152-154)는 `taskkill /T` 라 표를 안 읽음 → **윈도에서 원리적으로 안 운다** | 맞음 — 「울릴 것」 은 리눅스에서만 선다(§2-5) |
| E5 | 감독 결함 | — | **1**: director 가 22:00 께 node 버전을 보려고 **떠 있지 않던 WSL Ubuntu 를 띄웠다**(0385 C2-L 「이미 떠 있을 때만 · 새로 띄우지 않는다」 위반) → `wsl --terminate Ubuntu` 로 내림 · 지금 떠 있는 배포판 0(실측). 본 것 = `/usr/bin/node v18.19.1` · `ps` 있음 · 커널 6.6.87.2 | 「읽기만 한다」 는 상태를 안 바꾼다는 뜻이 아니다 — 기동이 상태 변경이다 |

## 2. 처분 · 못 박는 글자

### 2-1. 사고 후속 — 원인 · 규칙 · 기록 자리 · 신뢰 범위

- **원인** = §1 E1(바이트로 섬 · 재실행 0 · 재실행 금지 ⛔98). 「가장 유력」 이 아니라 **기계로 재구성된 원인**으로 적는다 — 반증 조건: 같은 시각 다른 프로세스가 저장소를 지운 기록이 나오면 다시 연다.
- **규칙** = README §8-b **27**(이 판정이 씀). 총괄 §36-3 을 받아 넓힌다 — §36-3 의 「cwd = `C:\tmp`」 는 **혼자서는 안전이 아니다**: 같은 스크립트를 cwd `C:\tmp` 에서 돌렸으면 `rd /s /q C:` 가 **`C:\tmp` 전체**(`lumi-recover` 포함)를 지웠다. 막는 것은 ⓐ 셸 삭제 명령 금지 ⓑ 경로 글자 단언(제어 문자 · 접두 · realpath) 둘이고, cwd 는 셋째 겹이다.
- **위임 문장(고정 · 메인은 저장소 밖 · `C:\tmp` · worktree 를 만들거나 지울 수 있는 모든 위임 글 머리에 아래 상자를 바이트 그대로 붙인다 — qa · G · 측정 · 반입 전부 · 고쳐 쓰지 않는다)**:

```
[삭제 규칙 · 판정 0390 §2-1 · README §8-b 27 — 그대로 지킨다]
이 일에서 지울 수 있는 것은 C:\tmp\lumi- 로 시작하는 임시 폴더뿐이다.
지울 때는 node C:/kenny_work/260630_Lumi/tools/tmp-rm.mjs <절대경로> 만 쓴다.
그 도구가 아직 없으면 Node 스크립트 안에서 fs.rmSync(abs, { recursive: true, force: false }) 를 쓰되,
그 앞에 넷을 단언한다: ① abs 에 제어 문자(탭 · 줄바꿈) 0 ② path.resolve(abs) === abs
③ abs 와 fs.realpathSync(abs) 가 둘 다 C:\tmp\lumi- 로 시작(대소문자 무시)
④ process.cwd() 와 C:\kenny_work\260630_Lumi 가 abs 안에 있지 않다. 그리고 cwd 는 C:\tmp 로 둔다.
금지: cmd /c rd · rmdir /s · del /s · rm -rf · Remove-Item -Recurse · 셸 문자열에 삭제 경로를 끼워 넘기는 모든 꼴.
금지: 코드 문자열 리터럴에 경로를 백슬래시로 적기. 'C:\tmp' 의 \t 는 탭이다 —
      2026-11-01 사고에서 그 탭 때문에 rd /s /q C: 가 되어 cwd(저장소)가 지워졌다.
      경로는 명령 인자로 넘기거나 C:/tmp/... 처럼 / 로 쓴다.
정션은 README §8-b 12 대로 먼저 푼다(/s 없는 rmdir · 풀린 것은 fsutil 로 확인).
C:\tmp\lumi-recover 는 지우지 않는다.
저장소(C:\kenny_work\260630_Lumi) 안은 어떤 방법으로도 폴더째 지우지 않는다 — 저장소 안 파일은 판정서가 이름으로 시킨 것만 하나씩.
이 규칙으로 안 되는 삭제가 필요하면 지우지 말고 멈춰서 메인에 올린다.
```

- **기록 자리** = ① **OPEN-1 (191)**(이 판정이 등재 · 사실 · 원인 · 잃은 것 · 닫는 칸) ② README §8-b 27 · 28 · 29(규칙) ③ LEDGER 0390 행(지표) ④ 메인: `_archive/202610/CLAUDE_변경이력.md` 끝에 한 행(「2026-11-01 · 저장소 삭제 사고 → 삭제 규칙 README §8-b 27 · 원인 = JS 리터럴 `\t` · OPEN-1 (191)」) ⑤ 메인: `_workspace/_DELETED-0390-incident.txt` 묘비 한 장(§8-b 15 · 19 꼴 — 「2026-11-01 10:16 · `_workspace/` 의 추적 밖 전부 소실 · 목록도 소실 · 원인 (191) · 인용 문서는 고치지 않는다 · 남은 추적 7 은 그대로」). ⑥ 메모리는 메인 판단(감독 몫 아님).
- **복원본 신뢰 범위**(무엇이 무엇으로 증명됐나 — 갈라 적는다):

| 대상 | 근거 | 신뢰 |
|---|---|---|
| 추적 트리 `20d181d` 까지 | GitHub `origin/main` clone(총괄 §39 robocopy · 정션 제외) | **바이트 같음**(원격이 정본) |
| X1 두 파일(OPEN-1 · `OPEN-1-closed.md`) | 소실 전 sha 를 0389 §2-3-덧 에 적어 둠 → 재현 sha `d398d94ddf3e` · `e49379e44c42` 일치 | **바이트 같음**(독립 기준) |
| B183 세 파일 · Q3W 두 파일 | scratchpad 사본 sha · 안 1 문장 sha `d07006b9…` · 총괄 §38 `cmp` ×4 | **바이트 같음** |
| 0389 판정서 · 읽은시각 · §2-3 덧 · KENNY/STATE/LEDGER 몫 | 감독 트랜스크립트의 Write/Edit 재생 · KENNY 는 scratchpad `kenny-edit.mjs` | **「감독이 쓴 것과 같음」 까지** — 소실 전 바이트의 독립 기준 0 · 커밋 id 는 다르다(`c2a5641`→`fccd284` 등 · 내용 재생이지 커밋 재생이 아니다) |
| G20 의 수 | 복원된 트리에서 두 판 · 하네스 `probe.ps1` · `selfroot.mjs` · `probe.mjs` = 트랜스크립트 바이트 복원 · `run.sh` = **대화 기록에서 다시 씀**(sha256 앞 16 `b9735a956342334b`) | 추적 트리의 시험 초록까지 · ⚠️**측정기 변경 1**(run.sh 재작성 — 실행 규칙 6) · 기준 3159 를 그대로 맞혔으니 수 칸은 G19 와 같은 자로 읽힌다 · skip 5 칸은 G19 와 **다른 입력** |
| 미추적 전부(`_workspace/` 옛 증거 · `_workspace/design/**` 브리프 · `api/config.local.php` · `.env*` · `public/config.js` · `_bmad/`) | — | **없음** — 옛 판정서가 인용한 `_workspace/…` 경로는 이제 허공(묘비가 대신 말한다 · 인용 문서는 안 고친다) |

- ★**감독 소유물이 미추적 자리에 있었다** — `_workspace/design/<REQ>/brief.md`(README §1-b 감독 소유) 가 `.gitignore` 36 행 `_workspace/` 아래라 **RC29-S 브리프가 같이 사라졌다.** ⇒ README §8-b 29: 브리프는 쓴 회차 도착 커밋에 `git add -f _workspace/design/<REQ>/brief.md` 로 **추적한다**(추적된 `_workspace` 7 파일과 같은 꼴 · `.gitignore` 손 0 · 가드가 막으면 그 한 줄만 총괄). RC29-S 브리프는 D1(`/design-login` 뒤) 때 감독이 다시 쓴다 — 지금 손 0.

### 2-2. skip 5 — 사실로 받는다 · 되살리지 않는다 · 닫힌 집합 · 덫 하나

- **처분: 되살리지 않는다.** 근거 = §1 E2 — 원본 바이트가 어디에도 없으므로 무엇을 만들든 **합성**이다. 합성 입력으로 다섯을 초록으로 돌리면 R2(「새는 이름이 아니라 시계로」)는 내가 정한 mtime 을, S3′ 는 CSS 에서 뽑은 목록을 CSS 와 대는 것(같은 코드로 같은 답 · CLAUDE.md 「잠금은 구현을 베끼지 말고」)이 된다 — **잣대가 0 을 잠근다.** 그리고 이 다섯은 원래 「깨끗한 사본 skip」 으로 설계됐다(`0336 §3 B4` 결정 7(B) · `comp-reimport.test.mjs:26-33` 「⚠️못 보는 것」 · 0339 깨끗한 worktree 판 skip 4 = R1-b · R2 · R3 · S3′). 이 PC 는 이제 깨끗한 사본이다 — 다섯째(`comp-arrival` 뮤테이션 A)는 옛 사본 `Yeona Redesign.dc.html` 이 사라져 더해진 것.
- **이제 안 재는 것(문장으로 잠금 · 상위 조항)**: ⓐ `comp-reimport` 의 **실제 백업 경로**(R1-b · R2 · R3 — 합성 픽스처 R6 · R0-b 는 그대로 돈다) ⓑ 실사고 재현(뮤테이션 A — 합성 뮤테이션 B 가 대신) ⓒ `_workspace` 목록 파일 ↔ CSS 꼬리(S3′ — 저장소 안 목록 `COMP_LITERALS` 는 S1~S4 가 잰다). 셋 다 **제품 바이트를 안 지키는 칸**이다(도구 자기 시험 · 회차 산출 대조) — push · 닫힘 판단을 막지 않는다.
- **닫힌 집합**(G21 부터 · README §8-b 28): skip 이름 = 아래 다섯 **정확히**(사유 글자까지) — 하나라도 더 · 덜 · 바뀜 = 멈춤 칸.
  1. `R1-b ★뺀 후보 목록에 **백업**이 사유와 함께 찍힌다`
  2. `R2 ★「새」는 이름이 아니라 시계로 정한다 — 옛 사본은 후보가 아니다`
  3. `R3 ★있을 때의 경로 — 옛 백업을 새 export 인 척 \`--dry\`(정본 무접촉)`
  4. `S3′ 목록 파일(_workspace) ② 행 수 = CSS 꼬리 수 · 행 = 목록`
  5. `★뮤테이션 A — 옛 사본은 「반영」이 아니라 「대상 부재」로 FAIL 한다(실사고 재현)`
- **run.sh 정규화(G21 행에서 고친다)**: `_workspace/0389/G20/run.sh:62` 의 `s/ \([0-9.]+m?s\)[[:space:]]*$//` 는 줄 끝에 닻을 내려 `… (0.2856ms) # 사유` 꼴을 못 지운다. 새 식 = 시간 괄호를 **사유 앞에서도** 지우고 사유는 남긴다(예: `s/ \([0-9.]+m?s\)([[:space:]]*(#.*)?)$/\1/`). ★실행 규칙 5: meta 에 **정규화한 줄 수를 상태별로**(✔ n · ✖ n · ﹣ n) 찍고, 뮤테이션 대조 둘 — ① 두 판의 ms 만 다른 합성 줄 → 같음 ② 사유 글자 한 자 다른 합성 줄 → **다름**(정규화가 사유까지 먹으면 운다). 그리고 skip 이름 목록을 따로 `pN-skips.txt` 로 떼어 위 다섯과 대조한 줄을 meta 에.
- ★**덫(할 일을 못 볼 뻔한 것)**: `comp-reimport.test.mjs:44-63` 은 백업이 **0 장일 때만** skip 이고 1~9 장은 `partial` = **FAIL** 이다(0336 Kenny 결정 A7/B4). ⇒ **다음 실제 재임포트**(D1 · RC29-S 등)가 백업 1 장을 만드는 순간 R1-b · R2 가 **결정론으로 빨개진다.** 그 웨이브 판정서가 재임포트 **전에** 처분을 적는다(선택지: 백업 문턱 기준선 재설정 = 0336 Kenny 결정 칸을 건드리므로 감독 판정 + 필요하면 K · 또는 재임포트 직후 백업을 묘비로 옮겨 `none` 유지). 지금 손 0 · OPEN-1 (191) ⓕ.

### 2-3. N7 · N6 · N8 — fail-closed 유지 · 표 목록 규칙 그대로 · 서버 배포 K4 체크 줄

- **정책(0378 §5 를 넓힌다 · 뒤집지 않는다)**: ⓐ 덤프 대상 = 로컬 린트 연아 집합 **그대로**(지금 6 · `tools/deploy.sh:39`) ⓑ 서버에 없는 표가 있으면 mysqldump 실패 → exit 3 → migrate 0 = **옳은 동작으로 둔다** — ⛔「없는 표는 건너뛴다」(조용한 좁힘 · 상위 조항) ⛔서버에서 목록 만들기(0378 §5) ⓒ 그 실패가 만드는 **창**을 같이 적는다: 업로드(`deploy.sh:85`)가 덤프(`:88`)보다 앞이라 덤프 실패 = **새 코드 + 옛 스키마**로 남는다 — 이 창이 해로운 것은 그 배포의 `migrate.sql` 에 서버보다 새 문장이 있을 때뿐이다.
- ⇒ **다음 서버 배포 K4 문안 체크 줄**(OPEN-1 (183) 덧 · 지금 묻지 않음): ① `git diff <서버판>..HEAD -- sql/migrate.sql` 이 **비었을 때만** 이 길로 배포(비지 않았으면 그 배포 전에 감독 — 덤프를 싣기 앞으로 당기는 설계가 그때 필요) ② 서버 명령(SSH 읽기): `command -v mysqldump gzip mktemp date grep sed chmod mkdir rm` 전부 · `sh -c 'X=1 sh -c "[ \"\$X\" = 1 ]"'` 종료 0(qa-0389 N8 · `VAR=x sh …` 꼴) ③ 첫 실행이 exit 3/4 면 **정상 차단** — 재시도 0 · stderr 원문 · 감독 ④ 6 표 존재 증거 현황 = `lumi_rate_limits` 간접(health · §1 E3) · `lumi_shares` = `migrate.sql:41` 이 만든다 · `rooms` `members` `saved_people` = `migrate.sql` ALTER 대상(지난 배포가 그 줄을 지났다면 있음 · 기록 미확인) · **`reports` = 증거 0** — 첫 실행이 잰다.
- **N6**(`ci.yml:156` 배포 잡이 인자 · `LUMI_BACKUP_REV` 없이 러너 호출 → exit 1): **기록 · 손 0.** fail-closed 쪽으로 틀렸고, 그 잡은 `vars.CAFE24_DEPLOY_ENABLED=='true'` 일 때만 돌며 GitHub 러너는 Cafe24 IP 화이트리스트에 막혀 원래 못 돈다(`tools/deploy.sh:4-5`). 켜는 결정 = K4 · 켜기 전 조건 = 그 잡이 `deploy.sh` 와 같은 표 목록 · REV 를 넘긴다. (183) 덧.
- **N8** = 위 ② 줄.

### 2-4. B183 시험 틈 N1~N3 — 이번 웨이브(행 BT) · N4 · N5 · N9 = 기록

- N1 docroot 거부(`apply-migrations.sh:82-84`) · N2 표 이름 꼴(`:57-61`) · N3 옵션 파일 이스케이프(`:101`) — 셋 다 **지워도 초록**(qa-0389 m8 · m9 · m10 생존). 셋 다 「막는 줄」 이라 시험 없는 막는 줄은 규율 「바꿔서 아무것도 안 울면 잣대가 없는 것」 그대로다 → **이번에 잠근다**(싸다 · 쓰는 파일 = `tools/apply-migrations.test.mjs` 하나 · 에이전트가 쓴다).
  - **N1**: `HOME` 을 lumi 루트의 부모(= WEBROOT)로 둔 픽스처 → exit 1 · 「docroot」 글자 · 가짜 `mysqldump` · `mysql` 호출 0 · `$HOME/lumi_backup` 안 생김.
  - **N2**: 인자 넷(`'rooms;x'` · `'a b'`(한 인자) · `''` · `'ro$oms'`) 각각 → exit 1 · 가짜 명령 호출 0.
  - **N3**: config 비번 = `a"b\c#d e` → 가짜 `mysqldump` 가 받은 `--defaults-extra-file` 의 `password=` 줄 = `password="a\"b\\c#d e"`(바이트) · argv 에 비번 글자 0(기존 ⓕ 그대로). **탐침**(결과만 적음 · 받는 칸 아님): 로컬에 XAMPP `mysql` 클라이언트가 **이미 있으면** 그 파일로 `mysql --defaults-extra-file=<파일> --print-defaults` 의 `--password=` 값이 원 비번과 같은지(접속 0 · 실 파서 대조 = qa N3 「실 MySQL 파서 미확인」 을 좁힌다) · 없으면 「못 함」.
  - **수락 뮤턴트**(빨강이어야 받음): m8(docroot case 지움) → N1 이 그 이름으로 · m9(표 이름 for 지움) → N2 · m10(`optval` 을 `printf '%s'` 로) → N3. HEAD 원출력은 기록(새 시험이 HEAD 에서 초록이어도 됨 — 막는 줄은 HEAD 에 있다 · README §8-b 25 ⓐ).
  - 선언 +3(n₂ = 3 · 다르면 출력에 이름).
- N4(Git Bash 모드 흉내 한계 · 시험 머리에 적힘) · N5(동치 뮤턴트 2 · 종료 코드만 3→4) · N9(Q3 초안 파일 소실 — 안 1 정본 = 0389 §2-1 상자) = **기록 · 손 0**.

### 2-5. S8n — 이번 웨이브(행 S8) · 울릴 것 = 리눅스에서만

- **고침(한 곳)**: `tools/_proc-tree.mjs` `killTree` 의 posix 갈래가 표를 읽을 때 **시험 손잡이를 안 물려받는 고정 한도**를 넘긴다(예: 모듈 상수 `KILL_TABLE_TIMEOUT_MS = 15000` → `readProcTable(KILL_TABLE_TIMEOUT_MS)` · 주석 한 줄 「손잡이는 suite-run 첫 읽기만 겨눈다 — 0390 S8n」). 윈도 갈래 · `suite-run.mjs` · 시험 파일 손 0 · 새 시험 0(울리는 잠금 = 기존 S8n 자신 · 리눅스에서).
- **울릴 것 먼저 — 순서대로, 앞 것이 되면 뒤로 안 간다:**
  1. **WSL Ubuntu**(director 가 이 판정으로 기동을 연다 — 0385 C2-L 「이미 떠 있을 때만」 을 **이 행 하나에 한해** 푼다): 조건 = 빈 메모리 ≥ 3 GB(기동 전에 찍는다) · 끝나면 `wsl --terminate Ubuntu` · `wsl -l --running` 0 을 찍는다. 사본 = `C:\tmp\lumi-0390-s8n`(`git worktree add` 또는 clone · 저장소 쓰기 0) · WSL 안에서 `/mnt/c/tmp/lumi-0390-s8n` 을 cwd 로 `node --test --test-name-pattern "^S8n? " tools/suite-run.test.mjs` — **HEAD 3 판 → 고친 판 3 판**(S8 = 대조군 · 같이 돈다). ⚠️측정기 차이를 적는다: WSL node **18.19.1** ≠ CI node **20**(`ci.yml:21`) · 9P 파일 시스템. WSL 안에서 지우기 0(시험이 자기 `mkdtemp` 를 치우는 것만).
  2. 1 이 안 서면(메모리 부족 · node 18 에서 시험이 못 돎 — 「없어서 못 돈다」 와 「깨져서 못 돈다」 를 갈라 적는다): Docker Desktop 은 **띄우지 않는다**(데몬 꺼짐 실측 · 무거움) → HEAD 빨강 원자료 = CI 원로그 두 판(`C:\tmp\ci-unit-fail.log` · `C:\tmp\ci2-fail.log` · run 41258315505 · 41305894937 · 트리 = 지금 HEAD 와 같은 S8n 경로 · 「이 회차 실행이 아님」 을 같은 줄에) · 초록의 첫 관측 = push 뒤 CI.
- **받는 칸**: 고친 판 리눅스 S8n **3/3 ✔**(1 이 섰을 때) · HEAD 원출력 기록(3/3 ✖ 기대 · 예상일 뿐 칸 아님 — §8-b 25 ⓐ) · 윈도 `node --test tools/suite-run.test.mjs` 1 판 전부 ✔(윈도 갈래 무변경 확인) · push 뒤 CI unit `not ok` **0**(그때 관측 · 1 이면 내 원인이 틀림 → 감독).
- ★측정기 메모(G21): `_proc-tree.mjs` 는 **G 를 내는 러너의 부품**이다 — G21 은 고친 러너로 돈다. 윈도에서 바뀐 줄은 원리적으로 안 돈다(:152 가 먼저 반환) → G21 수 칸은 G20 과 같은 자로 읽는다. 그 사실을 G21 meta 에 한 줄.

## 3. 순서 · 병렬 · 모델 · G21

| 행 | 누구 · 모델 | 받는 기준 | 멈춤 칸 |
|---|---|---|---|
| **Y0** | 메인 Sonnet · 이 판정 도착 커밋(0390 · 0389 머리 닫음 · README §8-b 27~29 · OPEN-1 (183) 덧 · (191) · (192) · STATE · LEDGER · KENNY · `읽은시각` 공란) → 채움 [doc] 커밋 | `report-check` · `0224-guard` · `0228-guard` · `bridge-round` exit 0 | 빨강 |
| **WS** | 메인 Sonnet · 묘비 `_workspace/_DELETED-0390-incident.txt`(§2-1 ⑤) + `C:\tmp\lumi-*` 목록(이름 · 바이트 · mtime · 정션 여부 `fsutil`) 을 `_workspace/0390/WS/tmp-list.txt` 에 · **지우기 0** · 변경이력 한 행(§2-1 ④) | 파일 둘 · 행 하나 | — |
| **RM** | **Opus** · `tools/tmp-rm.mjs` + `tools/tmp-rm.test.mjs` + 새 도구 등재(메모리 「새 자를 더하면 하네스 다섯」 중 해당하는 것 · 같은 커밋) | 아래 RM 칸 전부 · 선언 n₃ 출력 · 단독 3 판 동일(원자료) | Node `rmSync` 가 정션을 따라간다는 관측(설계를 바꿔야 함) · 등재 시험 빨강을 등재로 못 푼다 |
| **BT** | Sonnet · `tools/apply-migrations.test.mjs` | §2-4 · 수락 뮤턴트 3 이 그 이름으로 · 기존 9 그대로 · 단독 3 판 | 기존 시험 빨강 · 스크립트를 고쳐야 통과 |
| **S8** | Sonnet · `C:\tmp\lumi-0390-s8n` 사본만 · 패치로 넘김 · 저장소 쓰기 0 | §2-5 | WSL 에서 S8(대조군)도 빨강 → 원인 모형이 틀림 · 감독 |
| (메인) | S8 패치 적용(게이트 창 밖) | 패치 바이트 = 사본 diff | — |
| **qa** | **Opus** · 혼자 · RM + BT + S8 · 본 바이트 = 커밋 바이트 · 울림 재현 + 행마다 자체 뮤턴트 ≥ 1(RM 은 넷 이상 · 아래) · ★**RM 뮤턴트는 `C:\tmp\lumi-0390-qa\…` 사본에서 · cwd = 그 아래 보초 폴더 · 저장소를 cwd 로 둔 뮤턴트 실행 0** | 블로킹 0 · hash 일치 | 블로킹 ≥ 1 |
| **G21** | 메인 Sonnet · 혼자 · 출발판 = `_workspace/0389/G20/run.sh` 복사 + §2-2 정규화 고침 + skip 집합 대조 줄 + 「러너 부품 변경 · 윈도 무영향」 한 줄 · **기준 = G20 이름 3159 + n₃(RM) + 3(BT) + 0(S8)** | 두 판 fail 0 · cancelled 0 · 이름 = 기준 · 두 판 이름 목록 **같음**(정규화 뒤) · skip 이름 = §2-2 다섯 정확히 · 잔여 0 · 트리 = 마지막 `HEAD^{tree}`(임시 인덱스) | fail ≥ 1 · skip 집합 다름(재실행 말고 감독) |
| 커밋 | `[tool]` RM · `[test]` BT · `[tool]` S8n(메시지에 「리눅스 관측 = <1 또는 2> · 윈도 무영향」) · 메시지에 「push 승인 밖(K-028)」 | 마지막 트리 = G21 트리 | 불일치 |
| **K-028** | 메인 · G21 뒤 한 번 · 선택창 | §4 | — |
| (그 뒤) | push 되면 CI 한 판 관측 → REPORT · health 둘째 판 관측 | unit `not ok` 0 · e2e · php-lint 그대로 | `not ok` ≥ 1 → 이름 들고 감독 |

- **RM 칸**(도구 · 시험 · Opus): 도구 = 인자로 받은 절대경로만(문자열 리터럴 0) · 플랫폼 접두 = 윈도 `C:\tmp\lumi-`(대소문자 무시) · posix `/tmp/lumi-`(CI) · 단언 = §2-1 상자 ①~④ + 대상 자신이 링크면 거부 + `lumi-recover` 거부(상수 · 사유 · (191) 닫히면 내림) + 접두만 있는 이름(`C:\tmp\lumi-`)·`C:\tmp` 자신·드라이브 루트·`C:` 맨몸 거부 · 지우기 전 `lstat` 훑기로 안쪽 링크 수를 세고 `rmSync(…, { recursive: true, force: false })` · 뒤에 `existsSync` false 단언 · 출력 = 절대수(「지움 1 · 안쪽 링크 n · 파일 m」) · 실패는 종료 ≠ 0 + 사유 이름. 시험(이름은 RM 이 짓되 칸은 이것): T1 **이번 사고 꼴**(값에 탭이 든 경로 · `'C:\tmp\…'` 리터럴을 eval 한 값) → 거부 · cwd 보초 무손상 T2 상대 · 맨 `C:` · `C:\tmp` · 접두만 → 거부 T3 안쪽 정션(윈도 `junction` · posix 디렉터리 심링크) → 바깥 보초 무손상 T4 대상 자신이 바깥을 가리키는 정션 → 거부 · 바깥 무손상 T5 cwd 가 대상 안 → 거부 T6 `lumi-recover` 이름 → 거부(실제 폴더를 만들지 않는 합성 이름으로) T7 정상 삭제 · 출력 수. **수락 뮤턴트**: M1 제어 문자 · 접두 단언 지움 → T1 · M2 `lstat` 대신 `stat` 로 직접 재귀(링크를 따라감) → T3 · M3 realpath 단언 지움 → T4 · M4 cwd 단언 지움 → T5 — 넷 다 그 이름으로 빨강. ★모든 픽스처 · 보초는 `C:\tmp\lumi-tmprm-<무작위>` 아래 · 시험 정리도 이 도구 또는 상자 꼴 · **시험이 저장소 안에 폴더를 만들지 않는다.**
- **병렬(README §11-e)**: Y0 · WS → [**RM Opus** ∥ **BT Sonnet** ∥ **S8 Sonnet(저장소 쓰기 0 · `C:\tmp` 사본 · 패치)**] = 셋 · Opus 1 → 메인 패치 적용 → qa(Opus 혼자) → G21 혼자 → 커밋 → K-028. 쓰는 파일 겹침 0(RM = `tools/tmp-rm*` + 등재 파일 · BT = `tools/apply-migrations.test.mjs` · S8 = 사본). ⚠️RM 의 등재 파일이 BT 와 겹치면 BT 를 RM 뒤로.
- **예상 시험 수**: G21 = **3159 + n₃ + 3**(감독 예상 n₃ = 7~9 · 하나 = `test(` 선언 하나). S8 은 0.
- **이 웨이브에 안 넣는 것**: (190)(smoke 값 대조 · health 가 **한 판** 초록뿐 — 0386 「한 번에 한 변수」 · 둘째 연속 초록 뒤 다음 웨이브) · (189)(2월 29일 · 다음 웨이브 후보) · RC29-S(D1 · `/design-login` 나중).

### 3-덧. G21 P1 멈춤 칸(fail 1 = SR1) 처분 (2026-11-01T23:36+0900 · 메인 보고 · 재실행 0)

- **사실(메인)**: G21(23:01 · 기준 3169) P1 = tests 3169 · pass 3163 · fail 1 · skip 5 · flow 0. 빨강 = `tools/silent-return.test.mjs` **SR1**(목록 밖 파일 `tools/tmp-rm.test.mjs`). 걸린 줄 = `tools/tmp-rm.test.mjs:70` `after(() => { if (!FX || !fs.existsSync(FX)) return; … })`(director 가 읽어 댐). qa 둘은 이 시험을 안 돌렸다. **G 가 잡으라고 둔 것을 G 가 잡았다** — 설계대로.
- **판정: 메인 권고 ① 을 받되 꼴을 바꾼다(①′).** ⛔`if (FX && fs.existsSync(FX)) { … }` 여러 줄 꼴은 받지 않는다. 그 꼴은 탐지기 머리(`silent-return.test.mjs:7-8`)에 적힌 **「안 보는 것: 여러 줄에 걸친 꼴」** 로 옮겨 가는 것이다. 뜻은 같고 자만 못 보게 되는 **꼴 피하기**다(「자를 넓혀 초록으로 만들지 마라」의 거울). ⛔② OPEN 등재도 받지 않는다. OPEN 은 「입력이 없으면 조용히 통과하는 시험」 목록이고, 정리 훅은 그런 시험이 아니다. 거기 넣으면 이름표가 틀린 등재가 된다.
- **①′ = `existsSync` 가드를 지운다.** 남기는 것은 `before()` 가 실패했을 때의 `if (!FX) return;` 하나다. 이 조건은 입력 부재가 아니라 픽스처가 아예 안 섰다는 뜻이고, 탐지기 GUARD 에도 안 맞는다. FX 가 사라진 채 `after()` 에 왔다면 누군가 픽스처를 지운 것이다. 그때는 `tmpRm`(force:false)이 터지는 것이 옳다. CLAUDE.md 「모르면 터진다」 와 0390 RM 칸 「실패는 종료 ≠ 0」 그대로다. 바뀌는 것은 시험 바이트 1곳 · 그 파일 하나뿐이고 선언 수는 그대로다.
- **qa 재확인(Opus · 같은 qa 또는 새 qa · 그 파일만)**: ⓐ `node --test tools/silent-return.test.mjs` 단독 ✔(SR1 · SR2) ⓑ `tools/tmp-rm.test.mjs` 단독 3판 동일(원자료) ⓒ 수락 뮤턴트(M1~M4, RM 이 더 단 M5 포함) 다시 → 전부 그 이름으로 빨강 ⓓ 탐침 하나(결과만 적음 · 받는 칸 아님): `after()` 직전에 FX 를 지우는 뮤턴트를 넣고 `after` 가 터지는지(정리 훅 실패가 node 요약에 빨강으로 오르는지) 본다 ⓔ RM 뮤턴트 자리 규칙 그대로(`C:\tmp` 사본 · 보초 cwd). 블로킹 0 이면 G22.
- **G22**: 기준 = **3169 그대로**(선언 변화 0). 받는 칸 = G21 표 칸 그대로(두 판 fail 0 · cancelled 0 · 이름 3169 · 정규화 뒤 두 판 이름 목록 같음 · skip = §2-2 다섯 정확히 · 트리 = 마지막 `HEAD^{tree}`). 출발판 = G21 run.sh. G21 P2 는 끝까지 돌게 두고 증거만 남긴다(재실행 아님 · 정규화 고침이 작동했는지와 skip 집합 대조는 P2 원자료로 미리 본다). G21 = 멈춤으로 닫는다 · 그 트리로는 커밋하지 않는다.
- **커밋 순서 변동 0**: `[tool]` RM(고친 `tmp-rm.test.mjs` 포함) · `[test]` BT · `[tool]` S8n. 모두 G22 뒤 · 마지막 트리 = G22 트리 → K-028. RM 커밋 메시지에 「G21 SR1 → 0390 §3-덧 ①′」 한 줄.
- **고칠 습관(규칙 아님 · 메인 위임 글 한 줄)**: 새 `*.test.*` 파일을 더하는 행은 qa 범위에 **「저장소의 시험 파일을 훑는 자」** 를 넣는다. 지금 아는 것은 `silent-return` · `check-inventory` · `narrow-grammar` · `README.test` 다. 메모리 「새 measure 자를 더하면 하네스 다섯」 은 `tools/measure/` 만 말했고, 이번에 `tools/` 의 일반 시험 파일도 같은 그물에 걸린다는 것을 처음 봤다. 감독 결함은 아니다(RM 칸이 「해당하는 것」으로 넘겼고 G 가 잡았다).

## 4. 디자인 · Kenny

- 디자인: 없음. RC29-S 브리프 소실(§2-1) — D1 때 감독이 다시 쓴다.
- Kenny: **새 K-028**(K4 · 이 웨이브 push · 비블로킹 · G21 뒤 한 번 · ★법무 문언 **없음** · 화면 바뀜 0 · 문안 = KENNY.md). K-027 → 결정 표(push `20d181d..5917d48` · 총괄 §40). K-025 = Q2 만 그대로. 서버 배포 = 별도 K4(일정 없음 · 체크 줄 = (183) 덧). 손(질문 아님 · 이미 총괄 §39 가 알림): `api/config.local.php` · `.env*`(KASI 키) · `public/config.js` 재배치 — 지금 그것 때문에 skip 된 시험 0(G20 skip 5 는 전부 comp 입력). **블로킹 0.**

## 5. 금지

| ⛔ | 무엇 |
|---|---|
| 98 | 사고 스크립트(`rm.mjs`) · 그 꼴을 **다시 돌리기**(재현 실험 포함) · §2-1 상자 밖 삭제 · `C:\tmp\lumi-0389-x2` 와 `C:\tmp\lumi-recover` 손(WS 는 목록만) · 저장소 안 폴더째 삭제 |
| 99 | skip 5 입력 합성 · 되살리기 · skip 사유 글자 손 · `comp-reimport.test.mjs` 의 `partial` 규칙 손(0336 Kenny 결정) |
| 100 | B183 에서 `sql/apply-migrations.sh` · `tools/deploy.sh` · `ci.yml` 손 · 서버 · SSH · 실 DB · `npm run deploy` · 「없는 표 건너뛰기」 |
| 101 | S8 에서 윈도 갈래 · `suite-run.mjs` · 시험 파일 손 · 새 시험 · 저장소 쓰기 · Docker Desktop 기동 · WSL 안 삭제 명령 · 끝난 뒤 WSL 을 띄운 채 두기 |
| 102 | G21 빨강 재실행 · G 창 안 감독 파일 · 도착 커밋에 `읽은시각` 채우기 · `git add -A` · `git stash -u` · push(K-028 전) |
| (그대로) | 0389 ⛔94~97 중 아직 사는 것(Q2 자리 · vi legal · 과금 · 광고 · 결제 · 환불) · (189)(190) 손(이 웨이브 밖) |

## 6. 못 본 것 · 지표

- 못 본 것: 사고 시각 다른 프로세스 기록(Drive 로그 원문 · 총괄이 본 것만 인용) · `rm.mjs` 를 만든 X2 에이전트의 의도 문장(트랜스크립트 안 읽음 · 바이트만) · `vars.LUMI_API_ORIGIN` 실제 값(E3 간접 증거의 전제) · 서버 6 표 실재(`reports` 0) · health 둘째 판 · 「5. 면책」 화면(캡처 미달 · 이월 — 다음에 Playwright 가 붙는 회차의 첫 캡처 칸) · 리눅스 S8n(관측 0) · `_proc-tree.mjs` 의 다른 posix 호출이 손잡이를 물려받는지(`readProcTable` 호출 자리 전수는 S8 행이 `grep` 으로 찍는다 · 칸 아님) · Node `rmSync` 의 윈도 정션 처리(RM T3 이 잰다) · 0389 판정서 등 재생 문서의 소실 전 바이트(독립 기준 0).
- 지표: 트리거 A+B · 닫음 1(0389) · 새 번호 2((191)(192)) · 덧 1((183)) · K 새 1(K-028) · K 결정 이동 1(K-027) · 블로킹 0 · 감독 결함 1(E5 · WSL 기동) · 예상 5 중 맞음 1(E4) · 반쯤 1(E3) · 틀림 2(E1 원인 층 · E2) · 해당 없음 1(E5). OPEN-1 셈(정규식 `✅[^\n]*(닫힘|닫음)` · 블록 머리 `/^## \d+(?:-b)?\. .*?\((\d+)\)/`): 89/36/53 → **91/36/55**.
