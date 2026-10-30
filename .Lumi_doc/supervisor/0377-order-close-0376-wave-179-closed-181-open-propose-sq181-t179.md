---
seq:        0377
방향:        order
트랙:        코드
선행:        0376
발신:        2026-10-30T14:09+0900
              ↳ ★잰 방법: director 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-10-30T14:09+0900`(README §8-b · §10-b · §11 · 0376 전문 · 총괄 `REPORT.md` 맨 위 세 항목 · `ORDERS.md` §17~§19 · `git log --oneline -8` · 커밋 다섯 `--stat` · `git show d495b3c -- tools/_worktree-run.mjs` 본문 · `git show ce05b4e -- CLAUDE.md .claude/skills/lumi-build/SKILL.md` · `_archive/INDEX.md` · `git ls-tree HEAD` 여섯 경로 blob · `git rev-parse HEAD^{tree}` · `git status --short` 0 줄 · `git worktree list` 1 줄 · `git diff --quiet -- .claude/hooks/` exit 0 · `_workspace/0376/qa/verdict.txt` 전문 · `G10/meta.txt` 전문 · `F179/01-red-head.txt` · `02-green.txt` · `04-mutants-summary.txt` · `05a`·`05b` 판정 줄 · `06-harness-summary.txt` · `ws-dryrun-2.txt` 머리 · `_DELETED-0376.tsv` 머리 · `0376/_DELETED-0376.txt` · `sql/apply-migrations.sh` · `sql/migrate.sql` 전문 · `sql/schema.sql` CREATE 줄 · `api/ratelimit.php:16` · `.claude/hooks/deny-guard.mjs:75-126 · :153-154` · `tools/deploy.sh` 전문(Read — Bash 문자열은 훅이 막음) · `tools/deploy-precheck.sh` 전문 · `git grep deploy-precheck` · `git grep migrate.sql -- tools` · OPEN-1 (176)~(180) · STATE 머리 · KENNY K-025 을 읽은 뒤 · 이 파일 쓰기 직전). HEAD `ce05b4e` · `HEAD^{tree}` `96e30089…` · 작업 트리 깨끗 · `.git/worktrees` 0(감독 셸 git 은 읽기만)
상태:        닫힘
닫힘사유:     director 2026-10-30T16:49+0900 · 판정 0378 §2 · 행 0~커밋 받음(SQ181 `0429f65` · T179 `77e31e3` · qa1 NOT VERIFIED B1·B2 → qa2 VERIFIED hash 6/6 · `77e31e3^{tree}` `fc722331` = G11 임시 인덱스 트리) · G11 P2 미달 1(ⓙ 대조 칸 · 멈춤 칸 판정으로 커밋 허락) → (181) 유지(G 칸만 빔) · (182) 열림 · 행 E(보고 0378) = 판정서 0378 §3 원줄 · §5 백업 설계가 받음 · 발주 밖 파일 1(`tools/narrow-grammar.mjs` · 받음) · 감독 결함 1(§5-2 관측 대상 = 서버 문법만 · 클라이언트 백슬래시 명령 누락)
다음보고:     0378
읽은시각:     2026-10-30T14:15+0900 (메인 PM 이 감독 보고를 받은 뒤 · 셸 date · 도착 커밋 c43373a 다음 커밋에서 채움)
---

# 판정 0377 — **0376 웨이브 닫음** · **(179) 닫힘** · 조용한 초록 · W14 생존 뮤턴트 = **번호 안 엶**(0376 §5-1 그대로 · 머리 ⚠️ 줄로) · (180) 유지(K-025 Q4 전) · 새 것 = **(181)** 공유 DB 린트(총괄 §19) · 다음 웨이브 = **제안**(총괄 승인 전 실행 0): SQ181(Opus) ∥ T179(Sonnet · 주석만) → qa(Opus) → G11 → 커밋 → E 0378 · push 0 · 배포 0 · 서버 0 · 실DB 0

> 트리거 B(웨이브 종료 · 0376 `다음보고: 0377` 자리에 **판정**이 온다 — `README §10-a`). 보고 파일은 없다 — 패킷 = 메인 채팅 + 총괄 REPORT + 원자료 경로.
> 직접 읽음: 위 머리 줄. 안 읽음: `G10/p1·p2-test.txt` 본문(요약 줄 · meta 만) · flow-qa 보고 본문 · qa `raw-*` 본문(판정문 · 내가 연 F179 원자료만) · W18 시험 본문 · `AR1/` 의 pre/post 원출력 본문 · `ws-apply.txt` · 백업 zip · `_archive/202610/CLAUDE_변경이력.md` 본문.

## 0. 한 줄

닫는 조건이 원자료로 다 선다. (179) 의 고친 줄도 (177) 과 같이 **실제 G 판 발현은 0**(G10 두 판 `cause=none`) — 효과 증거는 가짜 fs W18 + 실 정션 탐침 둘(빌더 `05a/05b` · qa `raw-07`)이다. 그 이름으로 받는다. AR1 은 바이트가 그대로 옮겨졌고(qa `cmp` · 30/30 R100) **효과는 새 세션부터다** — 이 감독 호출에 주입된 CLAUDE.md 는 아직 옛 117 KB 판이었다(§1 X4).

## 1. 예상 ↔ 실제

★적은 시점: 총괄 REPORT · ORDERS 를 읽고 **커밋 diff · 원자료를 열기 전**(머릿속 · 파일로 옮긴 것은 이 판정서를 쓸 때 — 사후 각색 위험을 이 줄로 적는다).

| # | 예상 | 실제 | 판 |
|---|---|---|---|
| X1 | F179 = tools 둘 · 새 시험 하나(3093 → 3094) | `d495b3c` 2 파일 50+/4- · G10 `ℹ tests 3094` 두 판 | 맞음 |
| X2 | `s0Skip` 은 분류 입력에 안 든다 · `classifyCleanupCause` · `mwErr` 뜻 손 0 | diff 에서 `mwErr` 대입은 makeWritable 던짐만 · 분류 호출 인자 그대로 · qa F3(s0Skip→mwErr 뮤턴트) W18 이 죽임 | 맞음 |
| X3 | AR1 단계 4 = 92,942 B 이력 → 보관 · CLAUDE.md ≈ 24 KB | 117,150 → 24,725 B(= 앞 24,208 B 원본 cmp + 517 B 포인터 · 09-28 요약) · 이력 바이트 cmp exit 0(qa) | 맞음 |
| X4 | 이 감독 호출의 CLAUDE.md 는 줄어든 판 | **틀림** — 주입된 CLAUDE.md 에 변경 이력 41 행이 그대로 있었다(HEAD 는 `ce05b4e` · 디스크는 24,725 B). 메인 세션이 AR1 이전에 실은 판을 서브에이전트가 물려받은 것으로 본다 | 틀림 · 내 모형이 「호출 = 디스크에서 새로 읽음」 을 가정 |
| X5 | 총괄 §19 린트는 `sql/apply-migrations.sh` 안에 바로 넣는다 | **틀림** — ① `sql/` 은 deny-guard `DENY_PATHS`(`.claude/hooks/deny-guard.mjs:75`) · `ROUND_ALLOW` 비어 있음(`:100-122`) — 열려면 Kenny 손 ② 서버에 node · php CLI 없음(`sql/apply-migrations.sh:4-5`) → 서버 쪽 린트는 sh 정규식 파서가 된다(문자열 → 구조 규율 위반 위험). 자리 = 로컬 `tools/deploy-precheck.sh`(배포 유일 길 `tools/deploy.sh:30` 이 tar · migrate **전에** 부른다) | 틀림 · §8-b 13 ⓑ(가드 표면 대고 적기)를 예상 단계에서 안 함 |
| X6 | 연아가 `rate_limits` 를 써서 해보카와 이미 겹칠 수 있다 | 아님 — `lumi_rate_limits`(`api/ratelimit.php:16` · `sql/schema.sql:144-153` 이 이유를 적음). schema CREATE 6 = `rooms` · `members` · `saved_people` · `reports` · `lumi_shares` · `lumi_rate_limits` = 총괄 §19 목록과 같다 | 틀림(좋은 쪽) |
| X7 | WS 가 `_workspace` 번호 폴더도 지운다 | 지운 것 = `C:\tmp` 사본 4(1,848,982,016 B) 뿐 · `_workspace` F 0 · B 0(후보 124 폴더 중 10 MB 이상 1 = `0206/trace-dump.jsonl` · 추적 코드가 부름 → 남김) · 손 삭제 5 = 정션(0 B · tsv H 줄) | 틀림 · 수만 다름 · 절차 맞음 |
| X8 | G10 창 others ≥ 1 은 줄어든다(위드스몰 쉼) | `others≥1 run 줄 0` · 표 읽기 609~1657 ms | 맞음 |

예상 8 중 맞음 4 · 틀림 4(X6 은 좋은 쪽). ⚠️**§10-b 8(자기 예상 폭 두 번 연속 벗어남)에 닿는지**: 0376 은 12 중 1 틀림 · 이번 4 — 틀린 넷 중 둘(X4 · X5)이 「대 보지 않은 가정」 이고 같은 꼴이다(README §8-b 13 ⓔ). 모형 결함은 「내 머릿속 가정을 가드 · 적재 경로에 안 댐」 하나로 본다 · 올릴 갈림길은 아니다(결론은 원자료가 정했다).

## 2. 판단 ① — 0376 웨이브 닫음

| 0376 행 | 받는 기준 | 실제 | 판 |
|---|---|---|---|
| 0 | report-check · 0224 · 0228 guard · 도착/채움 둘 | `2caaf84`(빈 칸) + `b74454d`(채움) — §8-b 17 정정판 첫 적용 · C12 빨강 0 | 받음 |
| F179 | 새 시험 HEAD 빨강 → 초록 · 뮤턴트 둘 이름 · 실 정션 탐침 · 하네스 다섯 + 둘 | `F179/01-red-head.txt`(25 · fail 1 · ✖ W18) → `02-green.txt`(25/25) · 빌더 M1 · M2 KILLED(W18 · 집계=이름) + qa F1~F6 KILLED · 탐침 `05a` 밖 R/R/R → R/-/- · `05b` R 그대로 · qa `raw-07` 같은 결과 + 진짜 git remove 판 · 하네스 7 초록(`06-harness-summary.txt`) · ⛔22 diff 0 | 받음 |
| AR1 | 단계별 커밋 · `git mv` 만 · 감독 파일 손 0 · 이력 바이트 cmp | `c6ff8b0` · `5bfa733` · `0550f09` · `ce05b4e` · rename 30/30 R100 · 삭제 0 · cmp exit 0 · 감독 파일 · `.gitignore` · `.vercelignore` status 0 · ★발주 밖 1 파일: `.claude/skills/lumi-build/SKILL.md:88`(「CLAUDE.md 변경 이력에」 → 보관 파일) — qa 가 적어 둠 · 단계 4 의 필연(안 고치면 다음 하네스 변경이 CLAUDE.md 로 돌아간다) · 받음 | 받음 · 덧 1 |
| WS | 매니페스트 · 묘비 둘 · 손 삭제 줄 · 인용 0 위반 | `ws-dryrun-2.txt`(커버리지 절대수 · 멈춤 검사 keep 섞임 0) · `_DELETED-0376.tsv` + `0376/_DELETED-0376.txt` · 손 삭제 5 H 줄 · 백업 zip | 받음 |
| qa | 블로킹 0 · 원자료 수 = 판정문 수 · hash 칸 · §10-d 첫 줄 | `verdict.txt` 첫 줄 = §10-d 형식(0376 §6-3 이행) · 뮤턴트 11 = 원자료 11(+대조 2) · hash 6 = 내가 `git ls-tree HEAD` 로 대 봄 6/6 · Q177′ = 옛/새 CLI stdout · stderr 6/6 SAME · 17-* 셋 재현 · Codex = 생략(근거 적음) | 받음 |
| G10 | 두 판 fail 0 · cancelled 0 · 이름 · 잔여 0 · qa 칸 수 · 신선도 · cause 진단 줄만 | 전부 충족(`G10/meta.txt` · 신선도 yes 두 판 · 뺀 제목 줄 2) · 창 12:52~14:01 · 커밋 14:05 | 받음 |
| 커밋 | `HEAD^{tree}` = G10 트리 | `96e30089…` 글자대로 · 중간 스냅숏 4 미게이트(`d495b3c` · `c6ff8b0` · `5bfa733` · `0550f09`) | 받음 |

- 절차 이탈 0 · 되돌림 0 · Opus 한도 끊김 0.
- 남는 작은 것(번호 없음 · 기록만): 빈 `_docs/` 폴더(git 무관) · `.Lumi_doc/lumi-workorder-dw2r.md` 산문 6 줄이 옛 `.bridge` 경로를 말함(보관 대상 문서 · 갈래 2 때 같이) · `tools/measure/0208-ssot-mismatch.mjs` 「컴프가 정본」 14 → 12(옮긴 이력 두 행 · 잠그는 시험 0 · 이력은 정본 문장이 아니라 줄어든 것이 맞다).

## 3. 판단 ② — (179) **닫힘** · (180) 유지

| 번호 | 닫는 조건(OPEN-1) | 실제 | 판 |
|---|---|---|---|
| (179) | `[tool]` F179 + 새 시험 빨강→초록 + 뮤턴트 둘 + 실 정션 탐침 + G10 두 판 | `d495b3c` + §2 F179 칸 + G10 | **닫힘** |
| (180) | K-025 Q4 답 + 그 방향 커밋 | 답 없음 | **유지**(손 0) |

- **(179) 좁힘 셋**: ① 실발현 0/2(G10 두 판 `cause=none`) — 효과 = 가짜 fs + 실 정션 탐침 ② 진짜 `git worktree remove --force` 가 정션 관리 폴더를 따라 지우는지 = 한 꼴만 봄(git 이 「validation failed」로 거절) ③ 상위 정션 · TOCTOU = 머리 ⚠️(안 봄 · 의도).

## 4. 판단 ③ — 새 번호 후보

| # | 무엇 | 처분 | 까닭 |
|---|---|---|---|
| 조용한 초록 | `s0Skip` 이 서고 `git worktree remove` 가 성공하면 `ok=true` → `cleanupNotice` 무음 · 사실은 `detail` 에만 | **번호 안 엶** · T179 가 머리 ⚠️ 한 줄 | 0376 §5-1 「`_worktree-run` 꼬리 번호 더 안 엶 · 같은 꼴 = 머리 ⚠️ + 보고 한 줄」 그대로. 무음인 쪽은 **해를 막은 판**이다(쓰기 0) — 다시 여는 때(실제 G 에서 대체 경로 `ok=false` 반복)에 안 닿음. 뒤집을 새 자료 없음 |
| W14 생존 둘 | qa X1(0228 기본 write 를 빈 함수로) · X2(0232 메인이 `auditInWorktree` 우회) 25/25 초록 = 출력 바이트 · 기본 sink · 메인 배선 무잠금 | **번호 안 엶** · T179 가 W14 머리 주석 한 줄 | 오늘 바이트는 옛 CLI 와 같다(qa Q177′ 6/6 SAME) · 잠금 공백은 「잣대가 없다」 규율의 3번(못 보는 축을 문장으로 잠근다)으로 처리 — 같은 사슬 꼬리라 위와 같은 규칙 |
| 분류 주석 | `classifyCleanupCause` 주석 ⓐ 「mwErr 없음 = 오류 없이 끝남」 이 s0Skip 판에서는 「안 돎」 도 뜻함 | **번호 안 엶** · T179 주석 한 줄(분류 규칙 · 본문 손 0) | 닿는 판 = 두 탐지가 다르게 답하는 TOCTOU 뿐 |
| 공유 DB 린트 | 총괄 §19 | **(181) 연다** | 「되돌릴 수 없는 것」(남의 테이블 파괴)을 막는 장치가 0 이다 · 지금 배포 길에 `migrate.sql` 을 읽는 자가 `tools/room-pair-cols.test.mjs`(두 사람 방 칸 셋 · 파괴 키워드 0) 뿐 = 관측 대상이 좁다 |

## 5. 판단 ④ — 다음 웨이브 **제안**(★총괄 승인 전 실행 0 · 행 0 만 예외)

★§19 를 태운다 — 작고(도구 하나 · 시험 하나 · 셸 한 블록) · 서버 0 · 지금 열린 일 중 유일하게 「되돌릴 수 없는 사고」 를 미리 막는다. ARCHIVE 갈래 2 = 제외(Kenny 훅 손 전 착수 0 · ORDERS §18). (180) = K-025 Q4 전 손 0.

### 5-1. 행

| 행 | 무엇 | 누가(구현 · qa) | 받는 기준 | 멈춤 칸(→ 나) |
|---|---|---|---|---|
| 0 | [doc] 0377 도착 커밋(이 파일 · ★`읽은시각` 빈 채 · 0376 머리 닫힘 · OPEN-1 (179) 닫힘 · (181) · STATE · README §8-b 20 · KENNY 한 줄) → **바로 다음 [doc] 커밋**에서 `읽은시각` 채움 · 총괄 `REPORT.md` 맨 위 항목(§6-2) — 승인 전 가능 | 메인 Sonnet | report-check · `0224-guard` · `0228-guard` exit 0 · 두 커밋 뒤 감독 파일 status 0 | 셋 중 빨강 |
| SQ181 | (181) — 새 `tools/sql-shared-db-lint.mjs` + `tools/sql-shared-db-lint.test.mjs` + `tools/deploy-precheck.sh` 한 블록(① 다음 · ② 앞 · 서버판 유무와 무관하게 늘 돎 · 새 종료 코드 6 · node 없으면 6 으로 실패 — 건너뛰기 0). 규칙은 §5-2. ★울릴 것 먼저: 시험이 **임시 git 저장소**(stub `api/` `content/` `cron/` `index.php` `.htaccess` + 배포 스크립트 두 개 + `sql/migrate.sql` 끝에 `DROP TABLE users;`)에서 `sh tools/deploy-precheck.sh` 를 실제로 돌려 **HEAD 판은 exit 0(= 안 막음 · 빨강)** 원출력 → 고친 뒤 exit 6 · 현행 `sql/*.sql` 은 0 위반. 뮤턴트 넷 이름 빨강(주석 벗기기 삭제 · 문자열 벗기기 삭제 · RENAME 대상 쪽 안 봄 · 모르는 구문을 통과로). 적용 전 덤프 백업 = **설계만**(보고 0378 의 절 하나 · 새 문서 파일 0): `mysqldump` 서버 존재 미확인(못 본 것으로) · 대상 = 연아 테이블 명시 목록만 · 저장 = docroot 밖 · 비번이 `ps` 에 안 보이는 길(지금 `apply-migrations.sh:38` 은 `-p"$PW"` 인자 — 같은 결함 기록) · 보존 · 복원 리허설. 하네스: `check-inventory` · `narrow-grammar` · `strip-strings` · `silent-return` · `supervisor-readers` 단독 초록(새 자 체크리스트 · memory) | **Opus** · qa Opus | 원출력(빨강 · 초록 · 뮤턴트 넷 · 현행 커버리지 절대수 `파일 N · 문장 M · FAIL 0`) · `sql/` diff 0 | 현행 `sql/*.sql` 에서 FAIL ≥ 1(린트 오판인지 실제 위험인지 가르기 전 커밋 0) · 문장 수가 예상 폭 밖 · `sql/` · 훅 손이 필요해짐 |
| T179 | 주석만 세 줄: `tools/_worktree-run.mjs` 머리 ⚠️(「`ok` 판의 `s0Skip` 은 `cleanupNotice` 가 안 알린다 · `detail` 에만」) · 같은 파일 `classifyCleanupCause` 주석 ⓐ 옆(「s0Skip 판에서는 『안 돎』 도 뜻함」) · `tools/_suite-lock.test.mjs` W14 머리(「출력 바이트 · 기본 sink · 메인 배선은 안 잠금 — qa-0376 X1 · X2 생존」) | 메인 Sonnet · qa Opus | 주석 걷은 본문 diff 0 · 시험 수 불변 | 주석 밖 바이트 변화 |
| qa | SQ181 사본 검증(§5-2 표본 전부 + 공격: 대소문자 · 백틱 · `db.tbl` · 여러 문장 한 줄 · `/*! */` · `DELIMITER` · 문자열 안 `DROP` · 주석 안 `DROP` · FK `REFERENCES 남의표`) + precheck 실제 실행 판 + T179 diff · ★**qa 가 본 바이트 = 커밋할 바이트**(hash 칸) · `verdict.txt` 첫 줄 §10-d · Codex 독립 1 은 총괄 §17 메모리 조건이 허락할 때만 | **Opus** | 블로킹 0 · 뮤턴트 원자료 수 = 판정문 수 · hash 일치 | 블로킹 ≥ 1 · hash 불일치 |
| G11 | 전수 두 판 · 혼자(`HEAVY_TEST.lock` what = "G11" · 여유 ≥ 3 GB · 위드스몰 쉼 = 총괄 확인) · 출발판 = `_workspace/0376/G10/run.sh` **복사**(§8-b 19 덧줄) · §8-b 18 트리 · 창마다 `.git/worktrees` 시작 · 끝 | 메인 Sonnet | 두 판 fail 0 · cancelled 0 · 이름 같음 · 잔여 0 · qa 칸 수 · 신선도 · 시험 수 = 3094 + SQ181 새 시험 수 | fail ≥ 1 · `파싱 실패` · 시험 수 다름 |
| 커밋 | `[tool]` SQ181(시험 동반) · `[tool]` T179 · 마지막 `HEAD^{tree}` = G11 임시 인덱스 트리 · 중간 스냅숏 미게이트 수 적음 | 메인 | 글자대로 | 불일치 |
| E | 보고 0378(원자료 경로 · 수 · 백업 설계 절 · 못 본 것) | 메인 Sonnet | report-check exit 0 | — |

```
0(지금 · [doc] 두 커밋) → [총괄 승인] → SQ181(Opus) ∥ T179(Sonnet) → qa(Opus) → G11(혼자) → 커밋 → E 0378 → 나
```

- 동시: Opus 1 · 전체 2 — 상한(README §11-e) 안 · 쓰는 파일 겹침 0(SQ181 = 새 두 파일 + precheck · T179 = `_worktree-run.mjs` · `_suite-lock.test.mjs`). 총괄 §17 메모리 조건이 서 있으면 한 번에 하나.
- ★`tools/deploy.sh` 는 손 0 이고 **Bash 명령 문자열에 그 경로를 쓰면 훅이 막는다**(`deny-guard.mjs:154`) — 읽기는 Read · 시험 안 복사는 node 가 한다.

### 5-2. SQ181 규칙(감독 확정 · 구현이 바꾸려면 멈춤 칸)

- **연아 집합** = `sql/schema.sql` 의 `CREATE TABLE` 이름 ∪ `lumi_` 접두. 시험이 그 집합 = `{rooms, members, saved_people, reports} ∪ lumi_*`(총괄 §19)와 같음을 따로 단언(두 원천 대조 · 손 목록을 허용 근거로 쓰지 않는다). 해보카 · 도란 이름(`users` · `level_results` · `ip_rate_limits` · `rate_limits` · `hv_*` · `doran_*`)은 **빨강 표본으로만** 쓴다.
- **R1** 대상 이름(모든 자리 — `RENAME` 양쪽 · 여러 표 `DROP` · `DELETE … FROM` · FK `REFERENCES`)이 연아 집합 밖 → FAIL. 동사는 §19 의 다섯(DROP · TRUNCATE · ALTER · RENAME · DELETE)에 **CREATE · INSERT · UPDATE · REPLACE 를 더한다** — `CREATE TABLE IF NOT EXISTS 남의표` 가 조용히 no-op 되어 남의 표를 읽고 쓰는 사고가 이 저장소의 기록된 꼴이다(`sql/schema.sql:116-117` · `sql/migrate.sql:34-36`).
- **R2** 연아 표라도 파괴(`DROP TABLE` · `TRUNCATE` · `DELETE` · `RENAME` · `ALTER … DROP|CHANGE|MODIFY|RENAME`) → FAIL(`apply-migrations.sh:8` 「컬럼추가 전용」 약속을 기계로). 정당한 파괴가 필요해지면 그건 K4 이고 그때 린트를 연다.
- **R3** 모르면 터진다 — 못 읽는 구문 · `DELIMITER` · 실행 주석 `/*! */` · `DROP DATABASE` · `GRANT` · 이름을 못 뽑은 쓰기 동사 → FAIL. `wemeetshop.` 외 DB 접두 → FAIL.
- 전처리 = `--` · `#` 줄 주석 · `/* */` 블록 · 따옴표 문자열을 걷고 백틱을 벗긴 뒤 `;` 로 나눈다. 출력 첫 줄에 커버리지 절대수 · 마지막에 **안 보는 것**(서버에서 손으로 돌리는 SQL · phpMyAdmin · `apply-migrations.sh` 를 서버에서 직접 실행하는 길 · 저장 프로시저 본문).
- ★예상 폭(대조군): 현행 = 파일 3 · 문장 14(schema CREATE 6 · migrate 7 · opened_at 1 · ± 2 = `SET` 류) · FAIL 0. 문장 ≤ 11 이면 주석 · 여러 줄 문장 분리가 틀린 것 · ≥ 17 이면 주석 안 `CREATE TABLE`(schema `:28` · `:117` · `:146`)을 센 것.

## 6. README · 총괄 문장

### 6-1. README

- §8-b 20 신설: 공유 Cafe24 DB 사실 · 연아 표 목록 · `sql/` 변경은 (181) 린트를 지나야 한다 · 서버 쪽 린트를 따로 두지 않는 까닭(파서 둘 = 진실 둘).

### 6-2. 총괄 `REPORT.md` 맨 위에 올릴 문장(행 0 이 옮긴다 · 5 줄 이내)

```
(제목 줄 · 앞에 샵 둘) 2026-10-30 14:1x · 0376 웨이브 닫힘 · (179) 닫힘 · 판정 0377 · [총괄 확인] 다음 웨이브 제안
- 커밋 d495b3c F179 · AR1 4 단계(c6ff8b0~ce05b4e) · G10 3094/3094 · 트리 96e30089 일치. 조용한 초록 · W14 생존 = 번호 없이 주석(0376 규칙). AR1 효과는 새 세션부터(지금 세션은 옛 CLAUDE.md 를 실음). 상세 .Lumi_doc/supervisor/0377-order-*.md
- [총괄 확인] 제안: SQ181 = §19 공유 DB 린트(Opus · tools 새 자 + deploy-precheck.sh 한 블록 · sql/ 손 0 — sql/ 은 훅이 막고 서버엔 node 가 없어 로컬 배포 사전검사에 둠) ∥ T179(주석 세 줄) → qa → G11 → 커밋 → 0378. §19 다섯 동사에 CREATE·INSERT·UPDATE·REPLACE 와 연아 표 파괴 금지를 더했다(이유 판정서 §5-2) — 괜찮나요?
- [총괄 확인] G11 동안 위드스몰 시험 쉬기(§18 ② 를 G11 에도). push·배포·실DB 0.
- [KENNY] 새 질문 없음 · K-025 그대로.
```

## 7. 금지

| ⛔ | 무엇 |
|---|---|
| 27 | 총괄 승인 전 SQ181 · T179 · G11 착수(행 0 만 예외) |
| 28 | `sql/` 편집(`apply-migrations.sh` · `migrate.sql` 포함) · `.claude/hooks/` · `ROUND_ALLOW` 손 |
| 29 | 배포 · SSH · 실DB 접속 · `mysqldump` 실행(설계만) |
| 30 | 린트 우회 장치(환경 변수 · 플래그 · 「경고만」 모드)를 precheck 에 넣기 |
| 31 | 남의 표 이름 목록을 허용 근거로 쓰기(허용 = 연아 집합만 · 남의 이름 = 빨강 표본) |
| 32 | T179 에서 주석 밖 바이트 · `classifyCleanupCause` · `cleanupNotice` 본문 손(0376 ⛔22 이어감) |
| 33 | (180) 코드 · legal 문안 · ARCHIVE 갈래 2 손 |
| 34 | 도착 커밋에 `읽은시각` 채우기 |

## 8. 디자인 · Kenny

- 디자인: 없음.
- Kenny: **없음.** (181) 은 로컬 코드 · 시험 · 커밋까지라 K4 아님(배포 · 실DB 는 총괄 §19 가 이미 막음). 덤프 백업을 실제로 돌리는 날은 서버 쓰기 = K4 — 그때 묻는다. K-025 그대로.

## 9. 못 본 것 · 지표

- 못 본 것: G10 시험 본문 · W18 본문 · qa `raw-*` 본문(판정문과 내가 연 F179 원자료만) · `AR1/` pre/post 본문 · 보관 파일 본문(바이트 동일은 qa `cmp` 를 믿음) · 백업 zip 내용 · 서버에 `mysqldump` 가 있는가 · 공유 DB 의 실제 표 목록(총괄 §19 문장만 · 실DB 0) · 메인 세션이 언제 CLAUDE.md 를 다시 싣는가(X4 는 이 호출 하나의 관측) · 진짜 git 이 정션 관리 폴더를 지우는 일반 판정.
- 지표: 트리거 B 1 · 뒤집힘 0 · 닫음 1((179)) · 새 번호 1((181)) · 번호 안 엶 3 · 감독 결함 0 · README 신설 1(§8-b 20) · 절차 이탈 0 · Kenny 0 · 디자인 0 · 예상 4/8 맞음(틀림 넷 중 둘 = 대지 않은 가정 · README §8-b 13 ⓔ 꼴).
