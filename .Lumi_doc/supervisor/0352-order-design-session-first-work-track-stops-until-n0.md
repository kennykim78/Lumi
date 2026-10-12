---
seq:        0352
방향:        order
트랙:        코드
선행:        0351
발신:        2026-10-10T22:50+09:00
              ↳ ★잰 방법: director 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-10-10T22:50+0900`(예상 파일을 쓰고 보고·git·원자료를 대조한 뒤 · 이 파일을 쓰기 직전 · 가산 0)
상태:        닫힘
닫힘사유:     director 0354(2026-10-12) — 보고 0353 수락 · N0 통과 · R1′ VERIFIED(report-check.mjs diff 0 → OPEN-1 (116) 1/3 확정) · N1 · D3 · D4 착지(플래그 false · 계측 0 · 프라이버시 0/24) · G 미달 9(타임아웃 · 단독 초록은 G 아님) → 0354 G′ 두 판 + 부하 원자료 · §10-4 ⓑ = 감독 수락 칸 결함(E 버킷 창) → incoming 판 +6 으로 고쳐 읽고 통과 · K-016 · K-018 = 0354 등재
다음보고:     0353
읽은시각:     2026-10-10T22:55+09:00
---

# 판정 0352 — **웨이브 0350 은 닫는다 · R1 은 시험 한 줄 모양 때문에 CONDITIONAL 로 남는다 · ★다음 세션은 N0 이 통과할 때까지 작업 트랙이 아무것도 하지 않는다**

> 트리거 B(0350 웨이브 보고 `0351` · 커밋 `317b380` + 보고 `9d72aa2` + 머리 수정 `61aa3c5`). Kenny 새 답 0.
> 잰 것(director 셸 · 쓰기 직전): `git rev-parse --short HEAD` = `61aa3c5` · 작업 트리 0 줄 · `git log --oneline 73f5a64..HEAD` = **3**(`[tool]` 1 + 보고 2) · `git diff --name-only 48ba61f..HEAD -- engine api sql cron content i18n web` = **0** · `git ls-remote origin main` = `01650fca…`(push 0) · `_workspace/0350/qa-R1/verdict.txt` 첫 줄 직접 읽음 = `CONDITIONAL · Opus 5.5 (독립 qa-verifier) · 317b380 · 2026-10-10 · push: 막음 · _workspace/0350/qa-R1/evidence.txt` · `evidence.txt` 읽음(ⓐ~ⓕ 다 섬 · 결함 = 전수 회귀 L4 · L8) · **감독 재측 `node --test tools/count-locks.test.mjs` = 12/14 · 실패 L4 · L8 · exit 1**(`_workspace/0352/count-locks-director.txt`) · **감독 재측 `node tools/report-check.mjs` = `report-check bridge 29/29 guard 4/4 exit 0`**(`_workspace/0352/report-check-director.txt`) · `report-check-before-0351.txt` 수정 시각 22:46:47 < 보고 커밋 22:47:00 · `bridge-after-0351-fix.txt` 29/29 · `guard-after-0351-fix.txt` 4/4 · `G/orphans-before.txt` · `orphans-after.txt` 직접 읽음 · `.git/worktrees` **73** · `git worktree list` **3** · 이 세션 `claude_design` 403(**네 번째 세션** · 메인이 세션 시작에 다시 확인).

## 0. 한 줄

R1(`report-check`)은 **도구는 섰고 시험 한 줄이 잣대에 걸렸다.** qa 수락 칸 ⓐ~ⓔ 는 독립으로 다 섰다. CONDITIONAL 사유는 하나다. `report-check.test.mjs` P4 의 `assert.equal(r.lines.length, 1)` 을 `count-locks` 가 절대수 잠금으로 센다(L4 · L8 · 결정론 · 감독 재측 같음). 고치는 법은 보고 추천 ⓑ 를 더 좁힌다. P4 의 두 단언을 **출력 전체를 배열로 맞추는 단언 하나**로 바꾼다. 그러면 뜻이 더 강해지고 수 잠금은 사라진다(§2-4 1). ★그러나 이 고침은 **다음 세션 N0 이 통과한 뒤**에 한다. 디자인 MCP 는 **네 번째 세션도 403** 이다. 디자인 없이 하는 코드 일은 0350 에서 R1 · G 로 끝냈다. 남은 빨강 둘(L4 · L8)은 이름이 있고 결정론이다. push 도 막혀 있다. 이 둘만 고치려고 한 웨이브를 돌리면 G 한 판과 보고 한 번이 든다. 그 값은 디자인 세션 첫 웨이브에 같이 실으면 0 이다. **그래서 N0 이 403 이면 작업 트랙은 도착 커밋만 하고 멈춘다. 보고도 쓰지 않는다.**

## 1. 예상(먼저 적음 · 스크래치 `0352-predictions.txt` · 보고 읽기 전 · 파일 이름만 봄) ↔ 실제

| # | 예상 | 실제 | 가름 |
|---|---|---|---|
| P1 | N0 = 403 네 번째 95% | 그대로 | 맞음 |
| P2 | R1 착지 · CONDITIONAL · 사유 = F2 쪽(미커밋 초안이 우는 이름) 또는 qa 지적 하나 60% | CONDITIONAL · 사유 = 전수 회귀(count-locks) · F2 는 **초록 쪽**(올바른 미커밋 초안은 안 운다) | **반쯤** · 사유를 F2 쪽에 더 걸었다 |
| P3 | G 미달 1 = count-locks 2 · 원인 = 새 시험의 등재/형태 65% | 그대로(`report-check.test.mjs` P4 `r.lines.length` · 1) | 맞음 |
| P4 | 고아 CPU 같음 → G 진행 85% | 그대로(12.8 s 간격 두 번 같음) | 맞음 |
| P5 | 보고 커밋 전 report-check 원자료 + 커밋 뒤 칸 29/29 · 4/4 60% | 그대로(22:46:47 exit 0 · 22:47:18 29/29 · 22:47:21 4/4 · fix 판 29/29 · 4/4) | 맞음 |
| P6 | push 0 · 엔진 등 0 95% | 0 · 0 | 맞음 |
| P7 | count-locks 고침은 작은 `[tool]` 행 하나로 남는다 70% | 그대로 · 단 **N0 통과 뒤**로 미룬다(§0) | 맞음 |

⚠️7 중 6 맞음 · 반쯤 1. P2 의 빈틈은 이렇다. 나는 0350 F2 를 85% 로 적었다. 그 숫자에 끌려 「R1 이 막힌다면 F2 에서 막힌다」고 생각했다. **도구 밖에서 우는 쪽**(새 시험 파일이 전수의 다른 잣대에 걸리는 쪽)은 0350 R1 수락 칸에 없었다. 메모리 「새 measure 자를 더하면 하네스 넷이 문다」와 같은 꼴이다. 그러니 이것은 **내 수락 칸 결함**이다. R1 수락 칸에 「`npm test` 전수 또는 최소 `count-locks` 단독 초록」을 안 적었다. 빌더는 R1 시험 단독만 돌렸고, 그것은 칸대로 한 것이다(§6 규율).

## 2. 판정

### 2-1. 보고 `0351` — **수락 · 닫음** · `0350` **닫음**(R1 은 CONDITIONAL 로 0352 R1′ 에 넘긴다 · G 미달 1 의 원인은 R1′ 이 지운다)

- 영수증 · 행 표 해시 · qa 판정 첫 줄 · 원자료(G 의 `npmtest.out` 2740/2738/2 · 실패 이름 L4 · L8 · `count-locks-alone` 12/2 · 고아 스냅숏 셋)를 git 과 파일에 대 보니 맞았다. `발신` 22:45 ≤ 커밋 22:47:00 이다.
- **보고 머리 결함 0.** `읽은지시서` 에 sha256 둘(도착 판 · 읽은시각 판) · `읽은스냅샷` 바이트 · sha256 · `커밋직후:` 칸이 있다. ★**보고 커밋 전 `report-check` exit 0 이 처음으로 원자료로 섰다**(수정 시각 22:46:47 · 보고 커밋 22:47:00 보다 앞).
- G 를 돌린 판단은 옳다(0350 §3 G ⓐ 대로 정지 확인 뒤 진행). 실패를 「환경」으로 돌리지 않고 결정론으로 가른 것도 옳다(단독 재현 · 0xC0000005 0). qa 사본의 V4b 를 G 판에 안 섞은 것도 옳다.

### 2-2. R1 — **CONDITIONAL 유지 · R1′ 로 닫는다**

도구 쪽 수락 칸은 다 섰다. ⓐ 실패 시험 먼저(ERR_MODULE_NOT_FOUND) · ⓑ 7/7 · `package.json` +1 · ⓒ 초안 셋(one 27/29 exit 1 C7 · C9 / two 29/29 exit 0 / none 29/29 exit 0) · ⓓ M1 4 이름 · ⓔ M2 3 이름 + qa M3 1 이름 · ⓕ 사본 제거. ★**F2 는 초록 쪽**이다. 올바른 미커밋 초안은 「미커밋」만으로 울지 않는다. 그러니 「커밋 전 디스크 판을 본다」는 원리적으로 선다. 감독 재설계는 필요 없다. 남은 결함은 시험 파일 한 줄뿐이다.

### 2-3. G — **미달 1 · 원인 하나 · 결정론**

2738/2740 · `qa-gate` 40/1/7/3 (FAIL 1 = tests) · flow-qa 0/0. 실패 둘은 같은 자리에서 온다. 고아 CPU 는 끝난 뒤 34840 · 32840 둘이 각 156,250 단위(100 ns 단위면 약 15.6 ms) 늘었다. 나머지 여섯은 그대로다. 크기로 보면 판 도중에 스케줄러가 깨운 흔적 수준이다. 그래도 측정으로 가르지는 않았다. 다음 G 는 **판 사이 스냅숏**을 하나 더 넣어 가른다(§3 G ⓐ).

### 2-4. 보고 §5 네 항목 — 처분

| # | 처분 |
|---|---|
| 1 | **ⓑ 를 좁혀 채택** — `report-check.test.mjs` 의 P4 시험(「둘 다 초록이면 한 줄 · exit 0 · 두 시험 모두 실제로 호출됨」)에서 `r.lines[0]` 문자열 단언과 `r.lines.length` 단언 **두 줄을 하나로**: `assert.deepEqual(r.lines, ['report-check bridge 29/29 guard 4/4 exit 0'])`. 이것은 「첫 줄이 이것이고 줄은 하나」를 **한 단언으로 더 세게** 말한다. 정규식으로 느슨하게 바꾸는 원안보다 낫다. ⛔`count-locks.test.mjs` 와 그 등재 목록은 손대지 않는다(ⓐ · ⓒ 기각 — 잣대가 맞게 울었다). ⚠️`count-locks` 가 배열 리터럴 `deepEqual` 도 절대수 잠금으로 센다면 **고치지 말고 그 이름을 보고**한다. 그때는 감독이 ⓐ 를 판정한다 |
| 2 | **(116) 1/3(잠정)** — 보고 0351 은 새 닫힘 조건의 두 칸(커밋 **전** `report-check` exit 0 원자료 · 커밋 **뒤** 29/29 · 4/4)을 다 채웠다. 세지 못하게 막는 것은 「R1 VERIFIED 뒤부터 센다」는 내 문구 하나다. 그런데 그 보고가 쓴 프로그램 `tools/report-check.mjs` 는 qa 가 ⓐ~ⓔ 로 확인한 바로 그 판이다. 그래서 **R1′ 이 `tools/report-check.mjs` diff 0 으로 VERIFIED 되면 0351 을 1/3 으로 확정**한다. diff 가 0 이 아니면 0/3 으로 남긴다. 내 조건을 다듬은 것이다. 뒤집은 것이 아니다 |
| 3 | **G ⓐ 에 판 사이 스냅숏 추가** — `npm test` 가 끝난 직후 · `qa-gate` 시작 전에 한 번 잰다. 시작 전 두 번이 같으면 진행한다(그대로). **판 도중에 늘어난 것은 막지 않고 수만 적는다** |
| 4 | **위생 · Kenny 손** — prune(73) |

### 2-5. OPEN-1

- (116) 1/3(잠정 · §2-4 2). (117) 닫힘 그대로. (115) 그대로(S3 대기). (113 · 112 · 114 · 110) 디자인 대기 그대로.

## 3. ★순서 — 한 커밋 한 축 · 동시 에이전트 둘 이하 · 전수 = `npm test`(직렬 · `0346 §7` 호출법 그대로)

| # | 할 일 | 모델 | 수락(관측 가능) |
|---|---|---|---|
| **N0** | **다음 세션 첫 호출** — 디자인 MCP `list_projects` 1 회 | 메인 | **403 → 재시도 0 · 아래 행 전부 안 한다**(0 만 예외) · 보고 0 · 감독 호출 0 · 원자료 `_workspace/0352/N0.txt` 한 줄(시각 · 결과) · **통과** → 아래 행 |
| 0 | 도착 커밋 — 이 파일 · `0350`(머리 닫힘) · `0351`(머리 닫힘) · STATE · KENNY · OPEN-1 · LEDGER → `읽은시각` | 메인(Sonnet) | 해시 · 커밋 직후 `npm run report-check` exit 0 원자료 `_workspace/0352/report-check-after-0352.txt`(★`report-check` 를 처음으로 도착 커밋에도 쓴다 · 이 파일의 미기입 `읽은시각` 이 C12 로 울면 그 이름 하나만 기대값이다 · 그 밖의 이름 1 개면 멈추고 보고) |
| N1 · D1~D4 | **N0 통과일 때만** — `0348 §3` 그 행들 그대로(원자료 `_workspace/0352/N1/` · D 행 판정은 director 트리거 D) | 0348 §3 대로 | 0348 §3 대로 |
| **R1′** | **N0 통과일 때만** · `[tool]` — `tools/report-check.test.mjs` P4 의 두 단언을 `assert.deepEqual(r.lines, ['report-check bridge 29/29 guard 4/4 exit 0'])` 하나로(§2-4 1) | Sonnet · Opus qa | ⓐ **실패 시험 먼저**: HEAD 에서 `node --test tools/count-locks.test.mjs` 빨강 원자료(실패 2 · 이름 L4 · L8 · 실패 수 = 이름 수) ⓑ 착지 뒤 `count-locks` 14/14 · `report-check.test` 7/7 ⓒ **diff 범위**: `git diff --stat` = `tools/report-check.test.mjs` 1 파일 · ★`tools/report-check.mjs` · `tools/count-locks.test.mjs` · 그 등재 데이터 diff **0**(§2-4 2 의 확정 조건) ⓓ **뮤테이션(유일 `C:\tmp` worktree)**: M4 = `runReportCheck` 의 초록 경로가 빈 줄 하나를 더 낸다(diff 한 줄) → `report-check.test` 빨강 · 실패 이름 P4(새 단언이 줄 수를 지킨다는 증거) · M5 = 사본에서 P4 에 옛 `r.lines.length` 단언을 되돌린다 → `count-locks` 빨강 · 이름 L4 · L8(잣대가 여전히 본다는 증거) · 원복 7/7 · 14/14 ⓔ `count-locks` 가 새 단언을 세면 **멈추고** 그 출력을 보고(등재 편집 0) ⓕ 사본 제거 · 원자료 `_workspace/0352/R1p/` |
| G | **N0 통과일 때만** · **마지막 트리**(D4 착지했으면 그 뒤 · 못 했으면 R1′ 뒤)에서 `npm test` 1 판 → `qa-gate` 1 판 → flow-qa 1 판(직렬 · 커밋 0) | Sonnet | ⓐ **시작 전**: `%TEMP%\lumi-suite.lock` 없음 + 고아 PID(`12476 32424 2544 34840 32840 20332 21012 23852`) CIM 스냅숏 **두 번 · 10 s 이상 간격** → `KernelModeTime + UserModeTime` 이 같으면 진행 · 늘었으면 돌리지 않고 그 수를 보고 · ★**`npm test` 끝난 직후 · `qa-gate` 전에 한 번 더**(`orphans-mid.txt` · 판 도중 증가는 막지 않고 수만) · 프로세스 종료 0 · 나무가 없으면 「없음」 한 줄 ⓑ fail 0 · FAIL 0 · flow-qa 0 · 요약 줄 있음 · `.exit` 셋 ⓒ 끝난 뒤 스냅숏 1 회(`orphans-after.txt`) ⓓ 0xC0000005 는 이름 + 「환경(0xC0000005)」 + 미달 1 · 원자료 `_workspace/0352/G/` |
| E | **N0 통과일 때만** — 보고 **0353** | Sonnet | ⓐ 보고 커밋 **전** `npm run report-check` exit 0 원자료 `_workspace/0352/report-check-before-0353.txt` ⓑ 머리 `커밋직후:` 칸 = `bridge-round` 29/29 · `0228-guard` 4/4 ⓒ 수정 커밋 뒤 원자료 `_workspace/0352/bridge-after-0353-fix.txt` · `guard-after-0353-fix.txt` 실재 |

★순서: **N0** → 통과면 (N1~D2 ∥ 0 · R1′ · 동시 에이전트 둘 이하) → D3 · D4(D2 수락 뒤) → G → E. **N0 이 403 이면: N0 → 0 → 멈춤.** 보고 0 · 감독 호출 0 · 새 코드 행 0.

★★**멈춤의 뜻**: 0 을 커밋하면 작업 트랙은 **아무 행도 스스로 만들지 않는다.** R1′ 도 하지 않는다(§0 사유). 다음 감독 회차는 **N0 이 통과한 세션의 보고 0353** 을 받을 때다. 그 전에 Kenny 가 고아를 정리하거나 prune 을 해도 보고하지 않는다. 다음 G 의 ⓐ 가 「없음」으로 적는다.

## 4. 글자

새 글자 **0**(키 표 없음). D4 화면 글자는 RC24-L 브리프 + D2 판정 범위.

## 5. Kenny

- **물음 0.** 열린 K 0 · K-016 = D4 턴 예고 그대로.
- ★★**디자인 세션 대기(네 번째 403) — 이제 이것이 작업 전체를 막는다.** 0350 까지는 디자인 없이 할 코드 일(R1 · G)이 남아 있었다. 이제 그 일도 0 이다. **부탁**: `wt.exe` 로 터미널 창을 띄워 `/design-login` → 그다음 세션을 새로 열기(VSCode 확장 세션 안에서는 `/design-login` 이 막힌다 · 메모리 `design-login-blocked-in-vscode.md`).
- **손 한 줄(S3 · 그대로)**: `.claude/settings.json` 6 행 매처에 `|PowerShell` 추가(19 행 무접촉).
- **손 한 줄(위생)**: 관리자 터미널 저장소 루트 `git worktree prune -v`(관리 폴더 **73** · 등록 3).
- **손 한 줄(고아 · 선택)**: PID `12476 32424 2544 34840 32840 20332 21012 23852` 를 **PID 로** 종료. G 를 막지 않는다 — 하면 좋고 안 해도 된다.

## 6. 수락 기준 · 금지

- 전수 호출법 = `0346 §7`(백그라운드 · 7,200,000 ms · `.exit` 폴링 · 원자료 `_workspace/0352/<행>/`).
- `[tool]` 마다 Opus qa `verdict.txt`(형식 · `push:` 칸 · 마지막 칸 = 경로 하나 · 산문은 `notes.txt`). 하위 에이전트 도구가 없는 빌더의 자기검증은 `verdict-<모델>-self.txt` 에만 쓴다. `verdict.txt` 가 없으면 미검증이다.
- ⛔새 토큰 0 · `engine/` 0 · 시드 · 캐시 키 0 · 새 `lumi:*` 키 0 · i18n 새 키 0(D4 예외는 D2 판정 범위) · 서버 쓰기 0 · `git push` 0 · 프로세스 종료 0 · `.claude/settings*.json` 편집 0 · `web/v2Share.js` import 0(D4 전) · `count-locks.test.mjs` · 그 등재 편집 0.
- ⛔보고 `발신` = 잰 시각 · 지시 · 보고에서 코드 자리는 심볼 이름(행 번호는 괄호 참고값).
- ★(내 쪽 규율 · 세 번째 실물) **새 시험 파일을 더하는 `[tool]` 행의 수락 칸에는 「`count-locks` 단독 초록」을 늘 적는다.** 새 시험 파일은 전수의 다른 잣대(`count-locks` · `narrow-grammar` · `0224` · strip-strings)가 읽는 데이터다. 그 칸이 없으면 빌더는 자기 시험만 돌린다(0350 R1). 이번 R1′ 에도 적었다(ⓑ).

## 7. 예상(먼저 적는다) · 틀렸다는 신호

| # | 예상 | 틀렸다는 신호 |
|---|---|---|
| F1 | 다음 세션 N0 통과 35%(Kenny 가 `wt.exe` 에서 `/design-login` 을 먼저 해야 한다 · 네 번 연속 403) | 403 다섯 번째 → 0 → 멈춤(보고 없음) |
| F2 | R1′ 의 `deepEqual` 배열 단언을 `count-locks` 가 안 센다 85%(같은 파일 P5 의 `deepEqual(r.lines.slice(1), [...])` 가 이미 안 세어진다) | 센다 → ⓔ 로 멈춤 · 감독이 ⓐ(등재) 판정 |
| F3 | R1′ VERIFIED · `report-check.mjs` diff 0 → (116) 1/3 확정 90% | diff 가 생긴다 → 0/3 |
| F4 | G fail 0 80% · 전수 540~640 s 70% | 다른 이름 → 실행 규칙 6 넷 · > 900 s → 목록 나누기 등재 |
| F5 | 고아 판 사이 스냅숏에서 증가 ≤ 1 s 분량(10,000,000 단위 이하) 90% | 더 크다 → 그 나무가 판과 같이 일한다 · 다음 회차가 G 처분을 다시 본다 |
| F6 | 보고 0353 커밋 전 `report-check` exit 0 85% | 빨강 → (116) 다시 0/3 · pre-commit 훅(설정 · Kenny 손)을 다음 회차가 본다 |

## 8. 못 본 것

- 전수 `npm test` · qa-gate · flow-qa — 감독 0 판. 본 것은 `count-locks` 단독 1 판 · `report-check` 1 판(`61aa3c5`)뿐이다.
- `count-locks` 가 무엇을 절대수 잠금으로 세는지 — 코드를 판독하지 않았다. F2 의 85% 는 같은 파일의 `deepEqual(r.lines.slice(1), …)` 이 안 세어진다는 관찰 하나에 기댄다. 그 관찰도 L4 · L8 실패 목록에 그 줄이 없다는 것으로만 본 것이다.
- `report-check.mjs` 소스 줄 단위 대조 — 안 함(qa 원자료 ⓒ~ⓔ 로 대신).
- qa-gate WARN 7 의 내용 — 0344 이후 0 판.
- 고아 증가 15.6 ms 가 판 도중이었는지 — 안 갈림(§2-3).
- 디자인 MCP 0(403) · playwright MCP 0 · 화면 캡처 0 · `render_preview` 0 — 이번 웨이브 화면 변경 0.

## 9. 지표 (`README §10-f` · 받은 것 = 보고 0351 + 커밋 1 + 보고 커밋 2)

에스컬레이션 0(트리거 B 정규) · Kenny 새 물음 **0** · Kenny 손 2 + 선택 1 + 부탁 1(디자인 로그인 · **이제 전체를 막음**) · 뒤집힘 **0**(보고 추천 ⓑ 를 좁힘 · (116) 셈 조건은 다듬음) · 감독 손 수정 0 · **감독 자기 결함 1**(R1 수락 칸에 전수 잣대 초록 없음) · 보고 머리 결함 **0**(★보고 커밋 전 `report-check` exit 0 첫 실물) · 새 글자 0 · 디자인 발주 0(N = 다음 세션 · 5 회째 이월) · 예상 7 중 맞음 6 · 반쯤 1.

## 10. ★D2 — RC24-L 판 도착 · **수락(1 회째)** · 열린 점 셋 판정 · D3 · D4 순서 (트리거 D · 2026-10-12)

> 잰 시각: director 셸 `date` = `2026-10-12T11:10+0900`(이 절을 쓰기 직전). N0 통과 = `_workspace/0352/N0.txt`(10:35:24 · `list_projects` OK). 판정 근거 `0348 §3` D2 · `0338 §9-2` D2~D5 · 브리프 `_workspace/design/RC24-L/brief.md` §6.
> 잰 것: MCP `list_files incoming` = 15 파일 · `RC24-L-share.dc.html` 38,788 B etag `1791770708715847` · `RC24-L-copy.dc.html` 5,351 B etag `1791769850742867` · RC16-D~RC23-K 13 파일 etag 는 모두 10-08 이전 값(무변경) · 로컬 `_workspace/design/RC24-L/out/*` 크기 = 라이브 크기 · 디자이너 구획 대조 `verify-remote-*.json` diffs 0 · 0. 판 DOM 은 로컬 `out/RC24-L-share.dc.html` 를 줄 단위로 읽음 · 캡처 `16a-430-full.png` · `16d-board.png` 를 눈으로 봄.

### 10-1. 예상(먼저 적음 · 스크래치 `rc24l-predictions.txt` · 판 열기 전) ↔ 실제

| # | 예상 | 실제 | 가름 |
|---|---|---|---|
| P1 | 1 회째 수락 60% | 수락 | 맞음 |
| P2 | 카드 안 「담지 않는다」 0 85% · 위험 = 16f 표 글자 오인 | 0(아래 10-2 ③) · 디자이너 자 `forbiddenHits ["일 "]` 1 건은 **문장 본문 「큰 일 없이도」**를 관계 칩 「일」로 센 오탐(스캐너가 「말하는 줄」과 「하는 줄」을 못 가른 꼴) | 맞음 |
| P3 | 8b · 13d ⓒ 바이트 그대로 + 버튼 75% | 그대로(`audit.out.json` frame8bInCanon · frame13InCanon true · 판 차례 6 · 7 자식 중 마지막만 버튼) | 맞음 |
| P4 | 버튼 색이 v2 표 밖일 수 있다 50% | 표 안 — `#C9843F` = `--v2-cta-bg` · `#8A5A34` = `--v2-accent-ink` · `#A9647A` = `--v2-compat-accent` · `#8E4A61` = `--v2-compat-ink` | 맞음(안 걸림) |
| P5 | 토스트 겹침 = 공용 크롬 무변경으로 판정 70% | 그대로(10-3 ①) | 맞음 |
| P6 | 날짜 = 새 키 하나 60% | **틀림** — 새 키 0 · `Intl.DateTimeFormat` 연월일(10-3 ②). 모형 교정: `web/app.js` 에 이미 날짜 글자를 Intl 로만 만드는 규약(`monthDayLabel` · `fullDateLabel` · 「하드코딩 0 · 불변 #2」)이 있다는 것을 판단 전에 안 떠올렸다 | 틀림 |
| P7 | 카드 치수 = v2 표에 행 더함 55% | **틀림** — 행 0 · 렌더 모듈 상수 + 판 대조 잠금(10-3 ③). 모형 교정: v2 표는 DOM CSS 변수 표다. 캔버스 기하는 그 표의 소비자가 없다 | 틀림 |

### 10-2. 수락 칸 §6 일곱

1. 파일 둘 · 다른 etag 무변경 · 정본 무변경(`Lumi v2 구조.dc.html` 쓰기 0 · 디자이너 회신) · 자리표시: 16a · 16b 안 `{final}` 등은 8b · 13d 정본이 원래 가진 슬롯(새 슬롯 0 · `audit.out.json newSlots []`) — **통과**.
2. 16a: 8b 프레임 바이트 그대로 + 작은 카드 셋 **아래** 같은 사이 16 으로 버튼 하나 · 16b: 13d ⓒ 바이트 그대로 + 「나의 오늘」 배지 줄 **아래** 버튼 하나 · 꼴 = 한 단계 낮춘 테두리(감독 기본과 같음 · 사유 한 줄 있음) · 버튼 아래 48 → 탭바 56(측정 `btnToTab 48` 넷) — **통과**.
3. 16c · 16d 네 카드의 글자 전부(디자이너 `capture.raw.json cards[].text` + 판 DOM 감독 판독 같음) = 라벨 · 문장 · `2026년 10월 12일` · `나도 보기 →` · `yena`. 브리프 §2 「담지 않는다」 항목 0 · 날짜 밖 숫자 0 · 상대 관련 0 · 관계 면 칩 0 · 긴/짧은 두 판씩 · 문장 52px/500/1.7 · 상한 4 줄(실측 3 · 2 · 3 · 3 줄 · 넘침 0) — **통과**.
4. 새 글자 「오늘의 케미 한 문장」 하나 · copy 표 대안 칸 「대안 없음」 · §5 금칙어 0 — **통과**.
5. 표 밖 값: 색 0(제품 자리 hex 14 = v2 13 + v1 `#4F9A86` 1 = 토스트 체크 원 · 9a 공용 크롬 기존값). 카드 기하 수치는 표 밖 → 10-3 ③ 으로 처분 — **통과**.
6. 430 캡처 16a · 16b · 16e(둘) + 16c · 16d 판 캡처 — **통과**.
7. 반려 0 회.

★**제품 쪽 판단(감독 관측 위치)**: 끝 문장이 주인공이고 버튼은 그 아래 조용한 보조다(16a 캡처 · v2 의례 톤 유지). 카드는 「다이어리 한 장」 꼴 — 한 문장 · 날짜 · 서명뿐이라 브랜드 인상(정갈 · 점수 0)과 프라이버시(K-014 넓힌 읽기)가 같은 결론을 낸다. 궁합 문장이 상대 없이 밖에 나가도 관계 판정으로 안 읽히는지는 「나의 오늘」 배지를 뺀 것으로 막았다(0309 §3-5).

### 10-3. 열린 점 셋 — 판정

1. **토스트가 스크롤 끝 버튼 아래쪽과 겹친다 → 공용 크롬 무변경 · 겹침 수용.** 토스트 자리(`.feedback-toast-host` 아래 88 · 컴프 9a 정식화)는 v1 · v2 공용이다. 한 면 때문에 올리면 다른 모든 면의 9a 대조가 깨진다. 겹침은 **버튼을 누른 직후 2.5 s** 에만 생기고 버튼 위 16 px 쯤만 가린다. 대신 D4 가 둘을 지킨다: ⓐ 버튼은 카드를 만드는 동안 `disabled` + `aria-busy`(두 번 눌러 이미지 둘 · 공유 시트 둘이 뜨는 길 0) ⓑ `.app` 아래 안쪽 · 탭바 · 토스트 CSS diff **0**.
2. **날짜 = 새 키 0 · `Intl.DateTimeFormat(LOCALE_TAG[lang], { year:'numeric', month:'long', day:'numeric' })`.** ko 출력 = 「2026년 10월 12일」(판 글자와 같음) · vi = 로케일 꼴. `birth.dayAria` 재사용 금지(생일 칸 aria 키 · E-4 도메인 오용). `fullDateLabel` 은 요일이 붙고 연이 없어 안 맞는다. ISO 를 `new Date(y, m-1, d)` 로 지역 날짜로 세운다(`new Date('YYYY-MM-DD')` 는 UTC 라 하루 밀릴 수 있다). Intl 실패 시 폴백 = 날짜 줄을 그리지 않는다(빈 글자 · 크래시 0 · 하드코딩 글자 0).
3. **카드 치수 = v2 표에 행 0 · 렌더 모듈 상수 + 판 대조 잠금.** `tokens-v2.css` 는 DOM 이 읽는 CSS 변수 표라 캔버스 기하(1080×1920 · 안쪽 200/96/140 · 인용 카드 둥글기 64 · 테두리 4 · 안쪽 80/56 · 라벨 30/700 · 문장 52/500/1.7 · 날짜 30/500 · CTA 32/600 · 워드마크 48/600 · 사이 44/40/28 · 물들임 길이 500)의 소비자가 없다. 행을 더하면 쓰는 사람 없는 토큰이 생긴다. 대신: 값은 렌더 모듈 머리 상수 한 객체(판 id 주석) · **잠금 시험이 재임포트된 판(`_comp-import/incoming/RC24-L-share.dc.html` 의 `data-card` 인라인 스타일)에서 같은 값을 읽어 상수와 대조**한다(코드는 디자인을 만들지 않는다 = 추출만). 색은 상수에 두지 않는다 — 전부 `getComputedStyle` 로 v2 변수에서(v1 `capture.js` 와 같은 길 · JS hex 0).

### 10-4. D3 — 재임포트 (Sonnet · Opus qa 불요 · N1 에이전트가 `_comp-import`·`tools/` 를 쓰는 중이면 **끝난 뒤** 직렬)

1. MCP `read_file` 로 `incoming/RC24-L-share.dc.html` · `incoming/RC24-L-copy.dc.html` 전체(256 KiB 아래 · 창 불요) → 엔티티 복원 → `_comp-import/incoming/` 에 같은 이름으로 쓴다(RC16-D~RC23-K 와 같은 길 · `comp-reimport` 가 `incoming/*` 를 받으면 그 도구로).
2. 수락 칸: ⓐ 로컬 바이트 = 38,788 · 5,351 · sha256 = `_workspace/design/RC24-L/out/` 둘과 같음(디자이너 `capture.raw.json localSha256` `bc51ff51…` · `626ea740…`) ⓑ 커버리지 매트릭스(`tools/comp-coverage-matrix.mjs`) E 버킷에 `16a`~`16f` 가 「미구현」으로 뜬다(개수 6 을 출력에서 읽어 적는다) ⓒ 니들 · 기존 아트보드 개수 변화 = 6 증가뿐 ⓓ 원자료 `_workspace/0352/D3/`.
3. 커밋 1 = `[comp]` 두 파일 + (매트릭스 생성물이 있으면 그것). 기존 `_comp-import/live-*.dc.html` 손대지 않음.

### 10-5. D4 — 짓기 (Opus 구현 · Opus qa · 한 커밋 한 축 · 아래 차례)

**D4-1 `[i18n]` 새 글자 1** — 키 `v2steps.coupleShareLabel` = ko 「오늘의 케미 한 문장」 · vi `[VI-TODO]`(+`_todo-manifest`) · `web/v2Share.js` `buildV2CoupleShare` 의 `labelKey` `null` → 그 키(문서 머리 주석의 「null」 문장도 같이 고침). 수락: i18n 패리티 · contract BLOCKING 0 · golden L7 0(「케미」 = 제목층 신호 어휘) · `v2Share.test.js` 의 궁합 `labelKey` 단언을 **먼저 빨갛게** 바꾸고 고친다. ⛔다른 새 키 0(나머지 다섯 = `common.share` · `v2steps.finalLabel` · `share.sheet.cardCtaAction` · `feedback.saved` · `feedback.shared`).

**D4-2 `[web]` 카드 렌더** — 새 모듈 `web/v2ShareCard.js`: `renderV2ShareCard(canvas, built, labels)` · `built` = `buildV2*Share` 출력(얼린 4 칸)만 받는다 · `labels` = `{ label, cta, date }` 미리 `t()`/Intl 로 만든 글자. 꼴 = 16c(오늘 · `--v2-surface-page` 바탕 + 물들임 시작색 · 인용 카드 `--v2-surface-card` · 테두리 `--v2-cta-bg` · 라벨 `--v2-signal-label`) / 16d(궁합 · 물들임 `--v2-compat-tint` · 테두리 `--v2-compat-accent` · 라벨 `--v2-compat-ink`) · 문장 `--v2-ink-primary` · 날짜 `--v2-ink-tertiary` · CTA `--v2-ink-secondary` · 워드마크 = `web/capture.js` 의 `drawWordmark` 를 **export 만 더해** 재사용(시그니처 · 본문 diff 0 · 크기 48).
- ⚠️오늘 물들임 시작색 `#F9E8D6` 은 단색 변수가 없고 `--v2-surface-tint` 그라데이션 글자 안에만 있다. 새 토큰 금지(§6) → 그 글자에서 첫 색 정지를 읽는 파서를 쓰되 **문자열→구조 규율** 그대로: 꼴이 아니면 던진다 · 뮤테이션 대조(변수 값을 단색/다른 꼴로 바꾼 사본 → 빨강) · 커버리지 절대수(읽은 정지 수) 출력.
- 줄바꿈 = 어절(keep-all) 단위 `measureText` · **4 줄을 넘으면 던진다**(글자 크기 줄이기 0 · 판 주석 「감독에게 돌린다」). 그래서 잠금: `content/ko/_v2/step.json` 오늘 `{final}` 14 · 궁합 `{story}` 5 = 19 문장 전수가 4 줄 안이라는 것을 **글자 수 상한으로** 든다(최장 58 자가 3 줄 · 실측 = 판 `capture.raw.json` · 상한 58 자를 넘는 문장이 생기면 빨강 → 감독). 노드엔 캔버스가 없으니 실제 줄 수는 D4-5 브라우저 판에서 19 전수를 잰다.
- 기하 상수 + 판 대조 잠금(10-3 ③). 수락: JS hex 0 · qa-gate inline-hex PASS · 판 대조 시험이 판 값 하나를 바꾼 사본에서 빨강.

**D4-3 `[web]` 버튼 + 플래그 (오늘 · 궁합 같은 커밋 · 0348 §3 「플래그는 버튼과 같은 커밋」)** — `features.v2Share` = `false` 로 `locale/kr/config.json` · `locale/vn/config.json` 둘 다 · `web/flags.js` 폴백 표에도 `false`.
- 오늘: `renderV2TodaySteps` 걸음 ④ 끝(작은 카드 셋 줄 다음 형제 · 같은 사이 16) · 궁합: `renderV2CoupleSteps` → `renderSteps` 의 ⓒ(드러남) 끝 「나의 오늘」 배지 줄 다음 형제 · **ⓐ · ⓑ 에는 DOM 0** · 같은 날 다시 열어 바로 ⓒ 이거나 새로고침 복원이어도 선다.
- DOM: `<button type="button" class="v2-share-btn" data-role="share">` 글자 `t('common.share')` · 꼴 = 16a 테두리 버튼(흰 바탕 `--v2-surface-card` · 1.5 테두리 `--v2-cta-bg` / 궁합 `--v2-compat-accent` · 글자 `--v2-accent-ink` / `--v2-compat-ink` · 최소 높이 56 · 17/600 · 둥글기 20 · 폭 100%) — CSS 는 `v2` 시트에 클래스 하나 + 궁합 수식 하나 · 인라인 스타일 0.
- 누르면: `buildV2TodayShare({ final, date })` / `buildV2CoupleShare({ story, date })` — ★`date` 는 **그 면이 그린 plan 의 날짜**(`lumi:plan:<face>:<date>` 의 날짜 · 탭 시각 `new Date()` 아님 · OPEN-1 (113) ⓐ · 자정 넘김 시험 하나) · `final`/`story` 는 화면에 이미 채워 보인 그 글자 → `renderV2ShareCard` → `shareOrDownload(canvas, { fileName })` → 결과 `'shared'` = `toast(t('feedback.shared'))` · `'downloaded'` = `toast(t('feedback.saved'))` · `'cancelled'` = 토스트 0. 실패(던짐)는 화면에 한글 throw 문구를 띄우지 않는다(OPEN-1 (113) ⓑ · 불변 #2) — 버튼만 다시 살린다.
- `shareTitle` · `shareText` 는 넘기지 않는다(공유 시트에 글자 · 링크가 같이 나가는 길 0 · 이미지 하나). `api/share.php` 호출 0 · 서버 쓰기 0.
- 수락: ⓐ `features.v2Share=false` 면 두 면 DOM 0(시험) · `true` 면 오늘 ④ · 궁합 ⓒ 에만 1 개 ⓑ 프라이버시 잠금 — 상대 이름 · 생일 · selfName · 관계 면 · `{understand}` · 풀이 · 점수가 든 결과를 띄운 상태에서 버튼 경로가 `buildV2*` 에 넘기는 인자 직렬화와 캔버스에 그린 글자(`fillText` 스파이) 둘 다에 0 · 변이(인자에 이름 한 칸) → 빨강 · 변이 사본 = `C:\tmp` worktree ⓒ `disabled`/`aria-busy` 더블탭 시험 ⓓ `.app` · 탭바 · 토스트 CSS diff 0.

**D4-4 계측 보류(K-016)** — 버튼 경로에 GA4 · `analytics.*` 호출 **0**. ⛔v1 `today_share` · `trackCardShareTap` 재사용 0(14장 §4). 잠금: 버튼 경로가 `web/analytics.js` 를 import 하지 않는다 + 클릭 시 `gtag`/`dataLayer` 스파이 0 회. 이 턴(D4 착지 보고)에 감독이 **K-016** 을 등재한다(K1 · v2 공유 버튼에 한해 계측을 켜나) — D4 는 묻지 않는다.

**D4-5 판 대조 · 전수** — 430 실렌더(플래그 켠 dev 판): 오늘 ④ 끝 · 궁합 ⓒ 끝 · 스크롤 끝(버튼 ↔ 탭바 사이 ≥ 판 48 ±4 · 겹침 0) · 카드 PNG 둘(1080×1920 · 치수만 비교 · 픽셀 바이트 비교 안 함 · 사유 = 폰트 래스터) + 19 문장 줄 수 전수(전부 ≤ 4) → `_workspace/0352/D4/`. flow-qa 0(막다른 길 · 무반응 탭 · 주어 격자: 버튼 `data-subject` 는 `meta`). 그 뒤 §3 G.

**D4 공통 금지**: `engine/` 0 · 시드 · 캐시 키 0 · 새 `lumi:*` 0 · 새 토큰 0 · 새 i18n 키 = D4-1 하나 · `api/`·`sql/` 0 · push 0. 플래그가 `false` 로 착지하므로 **문 밖 면(v2 오늘) 화면 변화 0** — 켜는 것은 push 와 함께 K-gate(K4 · D4 착지 턴에 K-016 과 한 번에 묻는다 · `0338 §9-2` D5).

### 10-6. 순서

D3(N1 끝난 뒤 직렬) → D4-1 → D4-2 → D4-3 → D4-4(D4-3 커밋 안의 잠금으로 같이 갈 수 있다 · 축이 같으면 한 커밋) → D4-5 → §3 R1′(이미 했으면 생략) → §3 G → §3 E(보고 0353 · D4 착지 · 감독은 그 보고에서 K-016 + 켜기/push 물음을 KENNY 에 묶어 등재).

### 10-7. 못 본 것

- `render_preview` 0 — 판은 로컬 사본 DOM 판독 + 디자이너 캡처 둘(16a full · 16d board)만 눈으로 봄. 16b · 16c · 16e 캡처는 측정 원자료(`capture.raw.json`)로만.
- 8b · 13d 바이트 보존은 디자이너 자(`audit.mjs` · RC16-D · RC21-I 사본 대조)를 믿었다 — 감독 독립 대조 0. D3 뒤 매트릭스가 다시 본다.
- 실기기 `navigator.share(files)` · vi 날짜 꼴 · vi 문장 줄 수(vi `_v2` 팩 없음 · OPEN-1 (113) ⓓ).
- 지금 HEAD 오늘 ④ · 궁합 ⓒ 실렌더와 판 8b · 13d 의 차이 — 안 봄(D4-5 가 본다).
