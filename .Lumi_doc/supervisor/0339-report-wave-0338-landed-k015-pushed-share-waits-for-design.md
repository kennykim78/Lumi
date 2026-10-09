---
seq:        0339
방향:        report
트랙:        코드
선행:        0338
발신:        2026-10-09T10:00+0900
              ↳ ★잰 방법: 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-10-09T10:00+0900`(커밋 해시·수를 git 과 원자료에 다시 대고 적은 뒤). HEAD e3d1c7b · 작업 트리 0 줄 · `git ls-remote origin main` = 01650fc.
상태:        닫힘
닫힘사유:     director 0340(2026-10-09) — 수락 · §5 열한 항목 처분 = 0340 §2-3 · T4 글자 처분 = 0340 §2-4(오늘 둠 · 궁합 ⓒ .17 한 셀) · K-017 문안 개정 = 0340 §4
판단:        `0338` §3 의 일 — 0 · K · T1 · T2 · T3-a~e · T4 · T5 · T6 · K15 — 은 **N1(디자인 MCP 가 붙는 세션) 한 칸과 §9 D0(지금 할 수 있는 코드)을 남기고 커밋 또는 측정으로 닫혀 있다.** push 는 한 번 나갔다(`9e869c8..01650fc` · PowerShell · exit 0). 시험 조건부(CONDITIONAL) 판정이 **넷**(T3-a · T3-b · T6 · legal) 남았고, 그중 T6 는 감독이 **미수락**으로 잇는다(T6′). 못 한 것 = push 뒤 프로덕 렌더 재확인 · N1 전부(디자인 MCP 403) · D0.
감독자리:    §5 결정 항목 열한 개(문제·추천·예상 폭) · §6 예상 대조 · §7 위생 · §8 못 본 것
Kenny자리:    K-017(비블로킹 · PowerShell 이 가드 밖 — 열린 표에 이미 등재됨 · 이 보고가 새로 묻는 것 0)
읽은지시서:   .Lumi_doc/supervisor/0338-order-close-0336-then-the-missing-share.md · 36,322 B · sha256 b78d3fb42b4c22f310378fe26311de0e7435799db182bddc4a27f3487609dc24
              ↳ 두 해시(0337 선례 · 판본을 git blob 에서 직접 계산 — `git rev-parse <커밋>:<경로>` 가 준 blob id 로 `git cat-file blob`): 도착 899362f 판 blob 4e6d426865675e3b1aa670ed0dba0c94bee14283 · 18,922 B · sha256 1586eec749580e9862e4de76e14ed8005bcaa04244f3df7ffdfedec6c1d917ba · 읽은시각 채운 ddea3f4 판 blob a6b4a056f48616d3c5b9fa712950cbacaa116fe2 · 18,920 B · sha256 b456c1dadc7205b850a5df42bf879e832ec2b36a6664d06a0be934d1beca5d22 — 위 36,322 B 는 §9(61c1ae0 판 blob 3c6598bcd0e5499353af3b50cad023dd9ead6c37 · 27,054 B)와 §10(e3d1c7b)이 더해진 뒤 보고가 실제로 읽은 판(HEAD e3d1c7b 의 blob db6c4fedda2271ea38ec978bab9ab41d7669224c 와 같음)
읽은스냅샷:   _comp-import/live-Lumi-v2.dc.html · 695,034 B · sha256 e96c83cb7663ebf6fb9d9cc72e23f9cf088bac9204deff500feaa20335ac4413 — 0337 때와 바이트 동일(이 창 정본 재임포트 0 · 디자인 MCP 403 이라 라이브 재조회도 0)
---

# 보고 0339 — 0338 웨이브 착지 · K-014 ② · K-015 ① 이행(push `9e869c8..01650fc` 1 회) · T4 수 · N1 대기

## 0. 영수증 — `0338` 도착(`899362f`) 이후 이 웨이브의 커밋 **11**

재계산(쓰기 직전): `git log --oneline 899362f^..HEAD` = 12 줄 중 `9e869c8`(K-013 legal · 0336 웨이브 몫 · merge 로 범위에 들어옴)을 뺀 **11** · 꼬리표 `[tool]` 6 · `[doc]` 5 · `[live]` 0 · 무표 0 · `git diff --shortstat 899362f^ HEAD -- engine api sql cron` = **빈 출력** · `git diff --name-only 899362f^ HEAD` 최상위 = `.claude` 1 · `.Lumi_doc` 9 · `tools` 5 · `web` 3(웹 3 은 전부 `*.test.js`) · `git ls-remote origin main` = `01650fc`(`git rev-parse HEAD` = e3d1c7b · origin/main..HEAD = 1 = §10 도착 커밋).

qa 칸 규칙(0337 §0 그대로): **파일로 남은 판정 문구**만 옮긴다. 경로는 `_workspace/0338/` 아래 `verdict.txt`(0338 §2-7 의 T5 꼴).

| 해시 | 꼬리 | 무엇 | 0338 행 | 변경 파일(`--name-only`) | qa 판정(출처) |
|---|---|---|---|---|---|
| 899362f | [doc] | 감독 판정 0338 도착 · 0336 수락·닫음 · 0337 닫음 · K-014/K-015 등재 | 0 | `.Lumi_doc` | — |
| ddea3f4 | [doc] | 0338 읽은시각 | 0 | `.Lumi_doc` | — |
| d241208 | [tool] | 꼬리 접두 RC 는 등재 목록에서 · 판 id 는 그 RC 의 판 목록에서 검증 | T3-a | `web/v2CoupleCompLiterals.test.js` (+80/−6) | **CONDITIONAL** `qa-t3-a/verdict.txt` — 변이 8 전부 빨강(실패 수 = 이름 수) · 기존 꼬리 5/53 초록 · 단 등재 9 RC 중 **5 개**(RC13-A · RC16-D ~ RC19-G)의 판 목록이 빈 집합으로 읽히는데 출력에 안 찍힘 |
| fc4ab4e | [tool] | suite-run: 플래그만 와도 시험 목록을 합친다 · 실행 목록 개수 출력 | T3-b | `tools/{_suite-files,suite-run,suite-run.test}.mjs` (+97/−8) | **CONDITIONAL** `qa-t3-b/verdict.txt` — 수락(`npm test -- --test-name-pattern=X` 로 ignored 0 · 실행 목록 314 출력) · 단 **VALUE_FLAGS 밖 값 플래그**는 ignored 사본을 다시 돌림(실측 `gap-unlisted-value-flag.txt`) |
| 1bb12e2 | [tool] | S3′ 목록 파일 부재를 `t.skip` 으로 센다 · 같은 꼴 전수 4 곳을 목록으로 잠금 | T3-c | `tools/silent-return.test.mjs`(신규) · `web/v2CoupleCompLiterals.test.js` (+72/−1) | **VERIFIED** `qa-t3-c/verdict.txt` — 깨끗한 사본 `npm test` 직렬 1 판 exit 0 · 2671 · fail 0 · skipped 4 · 되돌림 변이 SR1·SR2 fail 2 |
| 6e9ac4d | [tool] | recentMemory 비용 비율을 라운드 짝 중앙값으로 · 비율 전체 출력 | T3-d | `web/recentMemory.test.js` (+43/−13) | **VERIFIED** `qa-t3-d/verdict.txt` — 직렬 3 판 2672/2672 fail 0 · 변이 max/mean/4x/5x/no-op 빨강 · 남은 틈: **중앙값→최솟값 변이는 살아남음** |
| d09d6f8 | [tool] | 삭제 폴백 면제 필드를 찍고 `false` 를 안 쓰는 `_memoryAge` 의 면제를 걷는다 | T3-e | `web/deleteData.test.js` (+23/−4) | **VERIFIED** `qa-t3-e/verdict.txt` — M5 가 parent 초록 → head 에서 DD3 하나만 빨강 · 면제 재도입 M6 빨강 · `EXEMPT_BOOLEAN 1 ["_memorySpicy"]` |
| fcd2b3e | [tool] | deny-guard: 이름으로 프로세스 죽이기(pkill · killall · taskkill node) 기계 차단 | T6 | `.claude/hooks/deny-guard.mjs` · `tools/deny-guard.test.mjs` (+8/−1) | **CONDITIONAL** `qa-t6/verdict.txt` — 기본형 차단 · 스위트 16/16(G1 = 21) · 단 **taskkill 줄을 지워도 스위트 초록(잠금 0)** · killall 시험 0 · PowerShell 도구 미적용 · 누락(sudo/xargs/절대경로/줄바꿈/`cmd //c`) · 오탐(`grep -E "x\|pkill"`) |
| 61c1ae0 | [doc] | 감독 §9 — K-014 ② · K-015 ① 결정 표 · RC24-L 순서 D0~D5 · K-016 예고 | 0(감독) | `.Lumi_doc` | — |
| 01650fc | [doc] | merge: origin/main(9e869c8)을 로컬 main 에 잇는다 — 트리 무변경 | K15 | (파일 0) | — · `01650fc^{tree}` = `61c1ae0^{tree}`(감독 §10-2 가 잰 값) |
| e3d1c7b | [doc] | 감독 §10 — K-015 PUSH 판정(01650fc) · ⑥ 두 건 · ⑦ merge 로 해소 | 0(감독) | `.Lumi_doc` | — |

- legal `9e869c8`(= 로컬 `d56dc46`)의 Opus qa: `qa-legal/verdict.txt` — **CONDITIONAL**. ko 문장은 KENNY K-013 행과 바이트 동일 · (6) 뒤 1 번 끝 · JSON 파싱 · 변경 = 그 두 필드 + `_versions` + 등재뿐 · 코드 대조 거짓 0 / 단 `partner-hour-use` 자(`/hour/` · `v2PartnerDoor` PA)는 「계산에만」의 「만」을 못 잰다(M1 시드 누수 = PA 통과 · H4 만 울림 · M1b 보드 누수 = 33 + 40 시험 전부 통과).
- **T3 다섯이 `tools/` 와 `*.test.js` 만 건드렸는지**(0338 §10-4 가 0339 에 요청): `git show --name-only` 로 다섯 커밋 모두 `tools/` 또는 `web/*.test.js` 뿐 — 제품 파일 0. `git diff --name-only ddea3f4 01650fc | grep -v ^.Lumi_doc/` = 9 파일(`.claude/hooks/deny-guard.mjs` · `tools/` 5 · `web/{deleteData,recentMemory,v2CoupleCompLiterals}.test.js`) → **T1(ddea3f4)과 01650fc 사이에 렌더되는 코드 변경 0.**
- qa 판정 형식: 0338 §2-7 은 `verified|refuted · 모델 · 해시 · 날짜 · 근거 파일` 한 줄이라 했다. 실제 일곱 파일은 `VERIFIED`/`CONDITIONAL · 해시 · 근거` 꼴이고 **모델·날짜 칸이 없고 `CONDITIONAL` 은 지시서 열거형 밖**이다(§7).

## 1. `0338` §3 행 표 — 0 · K · T1~T6 · K15 · N1 · E

| # | 지시 | 상태 | 증거(저장소 루트 기준) |
|---|---|---|---|
| 0 | 도착 커밋 · 읽은시각 | 완료 | 도착 899362f(2026-10-08 17:02:23) · 읽은시각 ddea3f4(17:02:38) · 머리 세 판 blob(위 머리) |
| K | 선택 대화(K-014 · K-015) | 완료 | 답 두 줄 = `_workspace/0338/kenny/answers.txt`(§2 글자 그대로) |
| T1 | flow-qa 한 바퀴 | 완료 | `_workspace/0338/t1/stdout.txt` = `flow-qa: 0 blocking · 0 warn` · `t1/flow-qa-report.md`: 순회 **15** 라우트(v1 9 + `#/v2*` 6) × {정상·탭·리로드} · 막다른길 전부 ✓ · scrollTop 전부 0 · 상태누수 전부 ✓ · 정적 스캔 네이티브 다이얼로그 0(`web/` 276 파일) · 주어 격자 불일치 0 · 위반 0. **실행 시점 = ddea3f4**(`k15/checks.txt` ① 의 기록 · 보고 쓰기 직전 `ddea3f4..01650fc` 의 비문서 변경 9 파일이 위 `tools/`·`.test.js` 뿐이라 렌더 코드 변경 0 을 다시 쟀다). 미순회 6 종류는 리포트가 그대로 적음(빈 상태 · fetch 에러 · 뒤로가기 · 더블탭 · 폼보존 · 시트 포커스트랩) |
| T2 | 프로덕 확인(읽기만) | 완료(push **전** `9e869c8` 시점) | `t2/result.json` · `a-privacy.png` · `b-today.png` · `c-onboarding.png` · `*.dom.html` · 스크립트 `t2-prod-check.mjs` · 대상 `https://lumi-three-pi.vercel.app/public/index.html`. ⓐ 처리방침 (7) 문장 `has7: true`(본문 위치 642) ⓑ `#/today` 걸음 `["1","2","3","4"]` · pageerror: 세 화면 모두 `errors` 빈 배열 ⓒ 온보딩 `#onb-birth`(text · `YYYY.MM.DD`) + 피커 `picker: true` · select 3. `result.json` 의 `blocked` 에 GA 수집 POST 6 건이 적혀 있다(스크립트가 막은 것으로 읽었고 의도는 확인 안 함) |
| T3-a | 꼬리 접두 RC · 판 id 검증 | 완료(qa 조건부) | d241208 · 기존 꼬리 접두 5 / 전체 53 전수 초록 · 변이 RC99-K → 실패 4 = 이름 4 · 15z → 실패 4 = 이름 4 · 3 회 6/6 · 원자료 `t3-a/` · `qa-t3-a/` |
| T3-b | suite-run 플래그만 올 때 | 완료(qa 조건부) | fc4ab4e · S5/S5b 는 HEAD 동작에서 빨강 2 → 초록 · S5c/S6 추가 · 3 회 8/8 · `npm test -- --test-name-pattern=ZZQA` → 위치 인자 1 개일 때 「목록을 만들지 않고 그대로 넘긴다」 출력(`qa-t3-b/gap-unlisted-value-flag.txt`) · 원자료 `t3-b/` · `qa-t3-b/` |
| T3-c | S3′ `t.skip` + 같은 꼴 전수 | 완료(VERIFIED) | 1bb12e2 · 깨끗한 사본 skipped 3 → **4** · 같은 꼴 **4 곳**(`tools/comp-arrival.test.mjs:32` · `tools/value-slots.test.mjs:36,63,73`) · qa 가 이름까지 대조: **깨끗한 사본에서 조용히 도는 것은 `comp-arrival:32` 하나**(`qa-t3-c/sr-main.txt` · `broad-return-lines.txt`) · 탐지기 변이 SR3 |
| T3-d | recentMemory 비용 비율 중앙값 | 완료(VERIFIED) | 6e9ac4d · 직렬 `npm test` 3 판 2672/2672 fail 0(`qa-t3-d/npm-test-{1,2,3}.txt`) · 중앙값 비율 1.32 · 1.63 · 0.81 · 15 라운드 비율 + `RATIO_MAX = 3` 을 `t.diagnostic` 으로 끝까지 출력 · 옛 자(최솟값 비율)가 1.80배로 빨강이던 것을 같은 자(중앙값)로 바꿔 2.14 로 멀쩡해진 것이 커밋 본문 · `qa-t3-d/` 변이 `m1-max`·`m3-mean`·`m4-subject5x`·`m5-subject-noop` 빨강 |
| T3-e | A2 면제 필드 출력 + `_memoryAge` | 완료(VERIFIED) | d09d6f8 · DD3d 가 면제 **1 개**(`_memorySpicy`)와 각 필드 우변을 출력 · `_memoryAge` 우변 = `null,null,true`(`false` 대입 0) → 면제 걷음 · M5 빨강(DD3 하나) · `qa-t3-e/mutations.summary.txt` |
| T4 | 「아직」 화면 단위 셈 | 완료 | §4 분포 표 · 원자료 `t4/run{1,2,3}/raw-*.jsonl` · `t4/count-run1.txt` · 글자 수정 0 |
| T5 | `verdict.txt` 꼴 시작 | 완료(형식 편차) | T3 다섯 + T6 + legal = **일곱 디렉터리에 각 1 줄** · 모델·날짜 칸 없음(§7) |
| T6 | pkill 기계 차단 | **착지 · 감독 미수락** | fcd2b3e · 시험 2(차단 1 · 무관 명령 통과 1) 초록 · 변이: pkill 줄 삭제 → G1 빨강(15/1) · **taskkill 줄(122) 삭제 → 스위트 16/16 초록 = 잠금 0** · `qa-t6/{verdict,findings}.txt` · 감독 §10-3 이 T6′ 로 잇는다 |
| K15 | K-015 ① 조건부 push | 완료 | §3 실행 기록 |
| N1 | 디자인 MCP 가 붙는 세션 | **미착수** | 이 세션 `claude_design` 403 (`FIRST_PARTY_AUTH_REJECTED`). ⓐ R0 ③ v1 라이브 재임포트 · ⓑ 12b 널 훅 이름 라이브 대조 · ⓒ 판 4c 검색 칸·별명 시트 높이 대조 · ⓓ RC24-L 그리기 — **네 칸 전부 못 함**(질문 아님 · 다음 세션). RC24-L 브리프는 섰다: `_workspace/design/RC24-L/brief.md` 10,051 B(`git check-ignore -v` → `.gitignore:36 _workspace/` — 추적 안 됨) |
| E | 보고 0339 | 이 파일 | |

표 밖(`0338` §9·§10 이 더한 행) 상태:

| # | 상태 |
|---|---|
| §9 D0(「지금」 코드 셋 — 등재 · 순수 조립 + 프라이버시 잠금 · 팩 자리표시 잠금) | **실행 안 됨.** `web/v2Share*` 없음 · `lumi-share-system.md` 에 #6/#7 행 없음(grep 0) · 해당 커밋 0. 사유는 메인 전달에 없다(추측 안 함) |
| §10-5 K15b(`k15b/` 원자료) | 메인이 폴더를 `k15-01650fc/` 로 불렀다(§3 참조) · 의미는 같다 |
| §10-5 T6′ · T7 | 미착수(지시는 `0338 §10-5` · 이 웨이브 안에 커밋 0) |
| §10-4 push 뒤 읽기(`k15b/after-push/` T2 재실행) | **안 함** — 폴더 없음(§8) |

## 2. K-014 · K-015 — 답 그대로(`_workspace/0338/kenny/answers.txt`)

원문 파일 전체(3 줄 · `cat` 으로 다시 읽음):

```
2026-10-08 Kenny (선택창 · 메인 AskUserQuestion)
K-014: ② 오늘·궁합 둘 다 지금 — 궁합 카드는 상대 이름 없이 (director 추천 ① 과 다름)
K-015: ① 확인 통과하면 지금 (추천)
```

- **K-014 = ②** — director 추천 ① 과 다름(파일에 그대로 적혀 있음). 감독 §9-1 은 「상대 이름 없이」를 넓혀 읽었다(상대의 무엇이든 + 내 이름 0 · 서버 공유 링크 0) · 이 읽기는 감독 몫이고 이 보고는 옮기기만 한다. 코드 착지 = 0(RC24-L 디자인 대기 · D0 미실행).
- **K-015 = ①** — 조건부. 이행 기록 = §3.
- K-017(PowerShell 이 가드 밖)은 `KENNY.md` 열린 표 11 행에 있다 — 답 없음.

## 3. K15 실행 기록

**1차 측정(해시 `fcd2b3eeca18bfcb0558ae3bca857527f2b5cc38`)** — 체커 원자료 `_workspace/0338/k15/checks.txt` · 읽기만:

| 체크 | 결과 | 비고 |
|---|---|---|
| ① T1 위반 0 | 초록(이월) | T1 은 ddea3f4. `ddea3f4..fcd2b3e` 의 변경은 렌더 코드 아님 |
| ② `npm test` 직렬 2 판 | 초록 | run1 08:20~08:33 · run2 08:34~08:50 · 각 **2673 중 pass 2673 · fail 0 · skipped 0** · exit 0 · 목록 315 · ignored 0 · 각 판 앞 `git rev-parse HEAD` = 같은 해시(`hash-before-*.txt`) |
| ③ `qa-gate` | 초록 | 40 PASS · 0 FAIL · 8 WARN · 3 SKIP · exit 0 |
| ④ T2 셋 | 초록(이월) | 체커 단서: 프로덕 빌드 해시는 노출 안 됨(`9e869c8` 동일성은 (7) 문장 외엔 증명 안 됨) · 걸음 2~4 본문 미판독 · PNG 미열람 |
| ⑤ 서버·엔진 diff 0 | 초록 | `git diff --name-only origin/main..fcd2b3e` = 76 파일 · `api engine cron sql locale` 0 · `content` 0 |
| ⑥ `[live]` 마다 qa 경로 | **빨강** | (a) fcd2b3e T6 에 qa 디렉터리 없음(측정 시점) (b) d56dc46 `[live]` 에 Opus qa 경로 없음 — 체커: push 효과 0 파일이라 감독이 범위 밖으로 판정할 수 있으나 자신은 안 함 (c) 25072b4 · 4a20133 은 qa 틈 뒤 수정이고 수정 뒤 Opus 재검 디렉터리 없음 (d) T3-a/b = CONDITIONAL |
| ⑦ 잰 해시 = push 해시 | **막힘** | `9e869c8` 이 `fcd2b3e` 의 조상이 아님(merge-base `3af957c` · `fcd2b3e..9e869c8` = 1). 로컬 main 은 `9e869c8` 을 `d56dc46` 으로 cherry-pick 해 기록이 갈라졌다. 그대로 push 하면 non-fast-forward 거절 |

**조치**(감독 §10 판정 + 메인):
1. 메인이 force 하지 않고 `git merge --no-ff origin/main` → **`01650fc`**(`git rev-parse 01650fc^{tree}` = `61c1ae0^{tree}` 가 감독 §10 의 값 · merge 는 파일 0 변경).
2. 감독 §10-2: 감독 문서를 시험이 산 채로 읽는다(`tools/order-conflict.mjs` `sweep()`) → ②·③ 을 `01650fc` 에서 다시 잼. 메인 트리 대신 worktree `C:/tmp/k15-01650fc-63156`(`head=01650fca103c56a96647d685116858e5bfa434b8`) · 판마다 `git status` 0 줄 · 원자료 `_workspace/0338/k15-01650fc/`.
3. 재측정: `suite-1.txt` exit 0 (09:34:27) · `suite-2.txt` exit 0 (09:44:38) — 각 **2673 중 pass 2669 · fail 0 · skipped 4**(깨끗한 사본이라 백업 입력 없음 → R1-b · R2 · R3 · S3′) · `qa-gate.txt` exit 0 (09:55:52) **40 PASS · 0 FAIL · 9 WARN · 3 SKIP**(9 번째 WARN = `tests skipped` skip 4 — 메인 트리 판의 8 WARN 에는 없던 줄) · worktree 제거 `yes`.
4. 감독 §10-3: ⑥ 은 충족으로 본다(T6 = 화면 0 · legal 바이트 이미 `origin` 에 있음) · ⑦ 은 merge 로 해소(`01650fc` 는 `origin/main` 의 자손 · fast-forward).
5. **push**: `_workspace/0338/k15-01650fc/push.txt` — `K-015 push 2026-10-09T09:56:34+0900` · `git push origin 01650fc:main -> 9e869c8..01650fc exit 0 (PowerShell, main, 1회)`. 쓰기 직전 `git ls-remote origin main` = `01650fca103c…` (`01650fc` 와 일치).
6. 범위(`9e869c8..01650fc` · 지금 다시 잼): 커밋 **41**(비-merge 40 = `[live]` 14 · `[tool]` 20 · `[doc]` 6, + merge 1) · `git diff --shortstat 9e869c8 01650fc` = **76 파일 +3320/−273** · 최상위 `.claude` 6 · `.Lumi_doc` 11 · `i18n` 2 · `package.json` 1 · `public` 4 · `tools` 28 · `web` 24 · **`api` · `engine` · `cron` · `sql` · `content` 0**. RC24-L/`v2Share` 코드 0(K-015 금지 사항 준수).
7. ★**push 뒤 프로덕 렌더는 확인하지 않았다**(감독 §10-4 가 요청한 T2 재실행 = 0 · §8).

## 4. T4 — 「아직」 화면 단위 분포

측정기 `t4/t4-measure.mjs`(실 브라우저 · 430 × 932 · `reducedMotion: reduce` · `Math.random` 고정) → 원자료 `t4/run{1,2,3}/raw-*.jsonl` · 센 스크립트 `t4/t4-count.mjs` → `t4/count-run1.txt`. **표본**: 생일 30(1962~2003 에서 결정 규칙으로 생성) × 날짜 7(**2026-10-02 ~ 10-08**) = **210 화면/면**; 궁합은 (내 생일 → 상대 생일) 30 쌍 × 7 날짜 × 면 3(friend · lover · work) = 630 · 오늘 210 · 합계 작업 **840 / 840 성공 / 실패 0**(`run1.log` 끝 `jobs 840 ok 840 fail 0`). 세 회 원자료 네 파일의 md5 가 **run1 = run2 = run3**(`md5sum run{1,2,3}/*.jsonl` 직접 대조 — 요약 줄이 아니라 원자료).

| 면 | 화면 | A. 「아직」으로 **시작**하는 문장 수 0 / 1 / 2 / 3+ | B. 「아직」을 **포함**하는 문장 수 0 / 1 / 2 / 3+ |
|---|---|---|---|
| 오늘 걸음 ④ | 210 | **210 (100.0%)** / 0 / 0 / 0 | 115 (54.8%) / 42 (20.0%) / **53 (25.2%)** / 0 |
| 궁합 ④ ⓒ · friend | 210 | 168 (80.0%) / 0 / **42 (20.0%)** / 0 | 같음 |
| 궁합 ④ ⓒ · lover | 210 | 같음 | 같음 |
| 궁합 ④ ⓒ · work | 210 | 같음 | 같음 |

- **오늘 면**: 「시작」 기준 2 이상 **0%**. 「포함」 기준으로 보면 2 이상 25.2% — 가장 흔한 문장 `오늘과 카드가 아직 한 방향이 아니에요.`(85 화면 = 40.5%) 와 `…카드는 아직 한쪽을 가리키지 않았어요.` 류가 한 화면에 같이 뜬다. 0309 캡처의 「아직」 셋은 이 「포함」 축의 꼴이다.
- **궁합 ⓒ**: 겹침은 **쌍이 정한다** — 쌍 6 개(30 쌍 중 · 1964-05-05>1971-04-26 · 1973-08-02>1962-01-01 · 1974-07-11>1981-06-04 · 1979-02-28>1986-01-21 · 1994-11-23>2001-10-16 · 2003-02-20>1968-01-13)가 **7 날짜 전부**에서 겹치고 나머지 24 쌍은 7 날짜 전부 안 겹친다(날짜 간 혼합 쌍 0 — 위 `node` 한 줄로 직접 셈). 두 문장은 고정 둘: `아직 서로를 알아 가는 자리예요.` · `아직 방향이 정해지지 않은 관계예요.`(각 42×). 세 면(friend · lover · work)의 수가 똑같은 것은 면이 이 겹침에 안 들어온다는 뜻으로 읽는다(수 일치만 확인 · 세 면의 쌍 집합이 같은지는 따로 안 셈).
- 관측 범위: 표본은 위 30 × 7 이다(실사용자 생일 분포 아님 · 날짜 7 일 · 걸음 ④ 본문만 — 다른 걸음의 「아직」은 안 셈). 「문장」은 화면 텍스트의 줄 단위 분할이다(문장 부호 분할 아님).
- 글자 수정 0.

## 5. 감독 결정 항목(README §10-d 칸 · 추천은 작업 트랙)

각 항목: **문제 · 현재** → **확인한 파일** → **대안** → ★**추천** → **필요한 결정** → ★**예상 폭(단위) · 이 값이면 틀린 것**.

**1. T6 미수락 — taskkill 줄이 잠기지 않았다 → T6′ 를 지금 한다.**
- 현재: `qa-t6/mut-taskkill-test.txt` — 122 행을 지워도 스위트 16 pass / 0 fail. `probe-HEAD.txt`: 49 케이스 중 불일치 20(누락 · 인접 누락 · 오탐 · PowerShell 도구 미적용을 포함 — 분류별 합은 이 보고가 다시 세지 않음).
- 확인: `qa-t6/{verdict,findings}.txt` · 이 qa 자신의 읽기 전용 `grep -n 'pkill|killall' <훅>` 이 훅에 막힌 사건(실재 오탐).
- 대안: (A) 감독 §10-5 T6′ ⓐ~ⓓ 그대로 (B) 오탐만 먼저.
- ★추천 **(A)** — 단 ⓒ(오탐: 따옴표 안 `|` 를 파이프로 안 읽기)를 ⓐ 와 같은 커밋에 넣어 **이 위생 사건이 두 번 나지 않게** 한다. 필요한 결정: 없음(이미 지시됨) — 순서만.
- ★예상 폭: 1~2 커밋 · 시험 +8~12 · 각 줄 변이 → 해당 시험 빨강. 이 값이면 틀린 것: 오탐 수정이 기존 `MUST_BLOCK` 21 개 중 하나라도 통과로 바꾸면 ⓒ 가 너무 넓다.

**2. 잔여 자 틈 다섯(조건부·변이 생존) — 한 묶음으로 닫는다.**
| 틈 | 출처 | 한 줄 처방 |
|---|---|---|
| 판 목록이 빈 RC 5/9 가 조용히 통과 | T3-a qa | 빈 판 목록 RC 이름·개수를 출력에 찍고, 빈 집합이면 접두 꼬리를 FAIL(또는 명시 면제 목록) |
| 알려지지 않은 값 플래그가 위치 인자로 오독 → ignored 사본 재실행 | T3-b qa | 위치 인자 0 판정이 확실하지 않으면 「모르면 터진다」 — 플래그 뒤 값이 목록 파일이 아니면 던진다 |
| 조용한 `return` 4 곳 중 실제로 도는 `comp-arrival:32` | T3-c qa | `t.skip` 으로 전환(깨끗한 사본 skipped 4 → 5) |
| 중앙값→최솟값 변이 생존 | T3-d qa | 중앙값과 최솟값이 갈리는 가짜 시계 시험 1 |
| `partner-hour-use` 자가 「만」을 못 잼 | legal qa | 감독 §10-5 T7 그대로 |
- ★추천: 위 다섯을 **한 커밋 한 축**으로 순서대로(T3 잔여 4 → T7). 필요한 결정: 감독은 「T3 잔여를 이월로 둔다」만 확인.
- ★예상 폭: 커밋 4~5 · 시험 +5~8 · 깨끗한 사본 skipped 5. 이 값이면 틀린 것: 깨끗한 사본 skipped 가 5 아닌 6 이상이면 `comp-arrival:32` 말고 `value-slots` 의 세 곳도 실제로 도는 것이다(qa 의 「하나」 판독이 틀렸다).

**3. T4 — 글자 처분은 감독이 정한다(글자는 감독 소유).**
- 현재: §4. 오늘 = 「시작」 0% / 「포함」 2+ 25.2% · 궁합 ⓒ = 쌍 6/30 이 두 「아직」 문장을 항상 같이 낸다.
- ★추천: **오늘은 둔다**(정의한 축 「시작」에서 0 — 0338 §6 E4 의 틀림 신호 `<3%` 쪽). **궁합 ⓒ 는 copy RC 한 셀**: 두 고정 문장 중 하나만 「아직」으로 안 시작하게. 「포함」 축의 오늘 25.2% 는 다른 질문(진단 문장 둘이 한 화면에 겹치는 조합)이라 이번 처분에서 분리해 둔다.
- 필요한 결정: 글자 처분(오늘 둠 · ⓒ 한 셀 RC) 한 줄.
- ★예상 폭: 셀 1 교체 후 ⓒ 의 「시작 2+」 20% → 0%. 이 값이면 틀린 것: 교체 뒤에도 6 쌍 중 하나가 다른 「아직」 쌍으로 겹치면 풀 문제가 아니라 두 문장이 짝으로 설계된 것.

**4. D0(「지금」 코드 셋)이 이 웨이브에서 안 돌았다.**
- 현재: 커밋 0 · 파일 0(§1 표 밖). 디자인 없이 할 수 있고 화면 변화 0 인 일이다.
- ★추천: 다음 웨이브 첫 일 — 한 커밋 한 축(등재 `[doc]` · 순수 조립 + 프라이버시 잠금 `[tool]` · 팩 `{}` 자리표시 0 잠금 `[tool]`). 필요한 결정: 없음.
- ★예상 폭: 커밋 3 · 새 글자 0 · 화면 변화 0 · 변이 → 빨강. 이 값이면 틀린 것: 순수 함수가 사람·트레이스 객체를 받는 시그니처를 요구하게 되면 「받을 손이 없다」 설계가 틀렸다.

**5. push 뒤 프로덕 재확인(T2 재실행)이 없다.**
- ★추천: 다음 세션 첫 읽기 — `_workspace/0338/k15b/after-push/` 가 아니라 이 보고가 쓴 이름대로 `_workspace/0339/after-push/`. 대상은 `01650fc` 의 화면 파일(R2 입력 16 · R3 일 격자 48 · A5 설정 생일 연령). 필요한 결정: 없음.
- ★예상 폭: 세 화면 보임 90%(T2 와 같은 셋 + 생일 피커 일 격자 칸 높이 48). 이 값이면 틀린 것: 일 격자가 7 열 아니면 `base.css` 캐시(`vercel-css-cache-poisoning` 꼴)를 먼저 의심.

**6. 기록 갈림의 재발 방지 — push 를 전제로 만드는 커밋은 push 될 해시 위에 쌓는다.**
- 현재: `9e869c8` 을 3af957c 위에 만들어 push 하고 로컬엔 cherry-pick(`d56dc46`)으로 옮긴 것이 K15 ⑦ 막힘의 원인이었다. 이번엔 merge 로 풀었다.
- 대안: (A) 규칙 한 줄(RULES 가 2 KB 상한이라 README 쪽) (B) K15 체크 ⑦ 에 `merge-base --is-ancestor` 를 기계로 넣는다.
- ★추천 **(B)** — 규칙은 지켜지지 않았고(이번이 처음 아님은 아니다) 체크는 기계다. 필요한 결정: 없음(작업 트랙).
- ★예상 폭: 1 커밋 · 시험 +1~2. 이 값이면 틀린 것: 다음 push 에서도 `is-ancestor` 가 거짓이면 체크가 아니라 만드는 쪽 습관이다.

**7. K-017 — 답이 오면 적용 방법이 두 갈래.**
- 현재: `qa-t6/findings.txt` — PowerShell 도구로 `git push` · `Stop-Process -Name node` · `taskkill /IM node.exe` 가 훅을 지난다(matcher 가 `Bash|Edit|Write|MultiEdit|NotebookEdit` · `decide()` 가 `tool==='Bash'`). 이 웨이브의 push 도 그 길로 나갔다.
- ★추천: 감독 추천 ① 에 동의 — 단 T6′ 가 Bash 쪽 구멍을 먼저 닫은 뒤에 PowerShell 분기를 붙인다(안 그러면 같은 정규식을 두 곳에서 고친다).
- ★예상 폭: 1 커밋 + Kenny 가 설정 한 줄. 이 값이면 틀린 것: 분류기가 훅 편집을 막아 Kenny 가 마지막 줄을 넣어야 하면 09-28 선례와 같다(질문 아님).

**8. 시험이 감독 문서를 산 채로 읽는다는 사실의 목록화.**
- 현재: 감독 §10-2 는 다섯 파일만 찾았고 「다섯 밖은 전수로 세지 않았다」고 적었다.
- ★추천: `[tool]` 한 커밋 — 감독 폴더(`.Lumi_doc/supervisor/*.md`)를 읽는 시험 전수를 `grep` 으로 목록화해 출력(개수·이름). 지금은 어느 문서 편집이 어느 시험을 울릴지 모른다.
- ★예상 폭: 시험 5~8 개. 이 값이면 틀린 것: 5 개 그대로면 감독 §10-2 의 부분 재측정이 맞았다.

**9. qa 판정 형식 통일(T5).**
- 현재: 일곱 파일에 모델·날짜가 없고 `CONDITIONAL` 은 열거형 밖.
- ★추천: 형식 확장 — `verified|conditional|refuted · 모델 · 해시 · 날짜 · 근거 파일` 로 열거형에 conditional 을 더한다(조건 하나를 산문 안에 같이 적게). 필요한 결정: 한 줄 수락.
- ★예상 폭: README 1 줄 · 이후 판정 파일 형식 위반 0. 틀린 값: conditional 이 refuted 와 같은 효과(push 차단)로 읽히면 이번 §10-3 처럼 감독 판단이 또 필요하다 — 그때는 열거형에 「차단 여부」 칸이 있어야 한다.

**10. 12b 널 훅 · 4c 높이 · R0 ③ — N1 한 세션에서.**
- 현재: 전부 미착수(MCP 403). 0338 §3 N1 의 ⓐ~ⓓ 그대로 + RC24-L(그리기 · 수락 · 재임포트).
- ★추천: MCP 가 붙는 첫 세션에서 ⓐ → ⓑ → ⓒ → ⓓ 순(ⓐ 가 다르면 멈춤). 필요한 결정: 없음.
- ★예상 폭: ⓐ diff = 성별 칩 한 줄 85%(0338 E6 그대로) · ⓑ 훅 이름 일치 90% · ⓒ 검색 칸 판 높이가 46 ±4 안 80%. 이 값이면 틀린 것: ⓐ 가 다른 덩이면 멈춤·재호출.

**11. 병행 항목 한 줄 — 기록 정정.**
- `0338 §10-4` 가 「T3 다섯이 `tools/` 만인지는 0339 가 적는다」 했다 → §0 에 적었다(제품 파일 0). 범위 수는 이 보고가 `git` 에 다시 댄 값(41 커밋 · 76 파일)이 감독 §10 머리 값(`rev-list --count origin/main..01650fc` = 41)과 같다.

## 6. 예상 대조(`0338 §6` — 증거 전에 적은 예상 ↔ 이 보고가 원자료에서 다시 댄 값)

| # | 예상 | 실제 | 가름 |
|---|---|---|---|
| E1 | K-014 답 = ① 50% · ② 20% · ④ 20% · ③ 10% | **②** (`answers.txt`) — 최빈 예상이 ① | **틀림**(③ 신호는 아님 · 감독 §9-5 가 이미 같은 대조를 함) |
| E2 | K-015 답 ① 80% · 체크 일곱이 웨이브 안에 초록 65% / 틀린 신호 = T2 에서 (7) 문장이 안 보임 | 답 ① 맞음 · (7) 문장은 보임(`has7: true`) → 틀린 신호 안 켜짐 · 체크는 1 차에서 ⑥ 빨강 · ⑦ 막힘 → 감독 §10 판정 + merge 후 재측정 초록 → push | **반쯤**(답 맞음 · 초록은 한 번에 못 가고 판정 한 번 + merge 한 번을 거침) |
| E3 | T3-c 같은 꼴 1~3 곳 더 70% / 틀린 신호 = 0 | **4 곳**(`comp-arrival:32` · `value-slots:36,63,73`) — 단 깨끗한 사본에서 실제로 조용히 도는 것은 `comp-arrival:32` 하나 | **반쯤**(0 은 아님 · 수는 예상 상한 3 을 넘음) |
| E4 | T4 오늘 면 「아직」 2 이상 비율 ≥ 10% 60% / 틀린 신호 = < 3% | 지시서 정의(「시작」): **0%** → 틀린 신호 켜짐 / 「포함」 축: 25.2% | **갈림**(정의를 지시서대로 읽으면 틀림 · 0309 캡처의 「포함」 꼴로 읽으면 맞음 — §5-3 에서 정의를 분리해 처분) |
| E5 | T6 이 분류기에 막힌다 40% | 막혔다는 전달 없음 · 커밋 fcd2b3e 착지 | **일어나지 않음**(전달 없음을 막힘 0 으로 읽음 · 확인한 사실이 아님) |
| E6 | N1 ⓐ diff = 성별 칩 한 줄 85% | N1 미착수 | **관측 불가** |

- 이 보고 자체의 예상은 원자료를 연 뒤에 쓰기 시작해서 사전 기록이 없다(0337 §6 말미 같은 줄을 못 적는다).

## 7. 위생

- `.git/worktrees`: 항목 **9** · `git worktree list` 등록 = 본체 + `lumi-b2-lock` + `lumi-base-036ded1` (3 줄) → **등록 안 된 잔여 7**(`qa-t3b-fc4ab4e-19097` · `qa-t3c-1bb12e2-39999` · `qa-t3d-opus-1009` · `qa-t3e-d09d6f8-7731` · `wt-0338-t3d-mut` · `wt-t3c-0338` · `wt-t3e-mut`) — 0336 §2-9 의 「5 초과 시 안내 한 줄」 기준을 넘는다(권한 잠금으로 못 지운 qa·변이 worktree 가 또 남은 꼴 · 메인 전달 일치). 지우지 않았다.
- `deny-guard` 오탐: 읽기 전용 `grep` 에 `pkill|killall` 문자열이 들어 있다는 이유로 막혔다(qa-t6 실사건 + 메인 전달) — T6′ ⓒ 의 근거.
- 셸 append 규칙 위반 1: K15 체커가 run2 래퍼에서 `>>` 로 자기 `npm-test-2.exit.txt` 에 끝 시각을 한 줄 더했다(`k15/checks.txt` 가 직접 적음 · 감독 경로 아님).
- `pkill` 사건은 0337 의 것이고 이번 웨이브에서 같은 명령 실행은 기록에 없다.
- 판 겹침: K15 재측정은 worktree 에서 직렬(suite-1 09:34:27 → suite-2 09:44:38 → qa-gate 09:55:52) — 겹침 0, 메인 트리 측정(08:20~08:50)과도 시각이 안 겹친다.
- qa 판정 형식 편차: §0 말미 · §5-9.
- 내 위생: 감독 소유 경로는 Read/Grep 으로만 읽었다 · 헤리독과 `git add` 를 한 호출에 섞지 않는다 · `git add -A` 없음 · push 없음.

## 8. 못 본 것(이 보고의 관측 범위)

- **push 뒤 프로덕(Vercel) 렌더** — 0. T2 는 push **전**(`9e869c8` 시점) 한 번뿐이고(`t2/` 파일 시각 10-08 17:10) 감독 §10-4 가 요청한 push 뒤 T2 재실행 폴더가 없다. 따라서 「`01650fc` 의 R2~R6 · A5 화면이 프로덕에서 정상」은 이 보고의 관측이 아니다. 체커 단서: 프로덕 빌드 해시가 노출되지 않아 `9e869c8` 동일성은 (7) 문장 외엔 증명 안 됨.
- T2 PNG 3 장(`a-privacy.png` · `b-today.png` · `c-onboarding.png`)은 열지 않았다 — `result.json` 의 DOM 값만 읽었다. 걸음 2~4 본문도 안 읽었다.
- T1 은 `ddea3f4` 에서 한 번 돌았다. `01650fc` 에서 다시 안 돌렸다(비문서 변경이 `tools/`·`.test.js` 뿐임을 `git diff --name-only` 로만 확인).
- N1 전부(R0 ③ · 12b 훅 · 4c 높이 · RC24-L 그리기) — 디자인 MCP 403. 이 보고 서브세션에서도 `claude_design`(403) · `playwright`(CONNECT_TIMEOUT) 가 연결 실패였다.
- D0 · T6′ · T7 — 착수 0.
- qa 원자료는 `verdict.txt` 일곱과 `qa-t6/findings.txt` · `k15/checks.txt` · `k15-01650fc/*` 를 직접 읽었다. 변이 출력 파일 수십 개(`mut-*` · `m*-*`)는 열지 않았고 판정 문구와 커밋 본문의 수로 옮겼다.
- Kenny 선택 대화 원문(질문 문안·선택지 순서) — `answers.txt` 의 3 줄뿐.
- PowerShell 우회 실재현 — `qa-t6/findings.txt` 의 인용. 이 보고는 재현하지 않았다.
- `php -l`(PATH 에 php 없음 · qa-gate SKIP 3 의 하나) · eslint · tsc.
- T4 표본 범위 밖(실사용자 생일 · 다른 날짜 · 다른 걸음) · vi 로케일.
- qa-gate WARN 8(메인 트리) / 9(깨끗한 사본)의 내용은 원자료에만 있다(`k15/qa-gate.txt` · `k15-01650fc/qa-gate.txt`) — 목록은 두 판의 `[WARN]` 줄 차이가 `tests skipped`(skip 4) 한 줄이고 `ignore audit` 무시 규칙 수가 44 → 34 로 다르다는 것까지만 대조했다.

## 9. 최종 게이트 수치

| 무엇 | 값 | 원자료 |
|---|---|---|
| `npm test` 메인 트리 fcd2b3e 1 판 | tests 2673 · pass 2673 · **fail 0** · skipped 0 · 797 s | `k15/npm-test-1.txt` |
| 2 판 | 2673 / 2673 · fail 0 · skipped 0 · 917 s | `k15/npm-test-2.txt` |
| `qa-gate` fcd2b3e | **40 PASS · 0 FAIL · 8 WARN · 3 SKIP** · exit 0 | `k15/qa-gate.txt` |
| `npm test` 깨끗한 worktree `01650fc` 1 판 | tests 2673 · pass **2669** · fail 0 · **skipped 4** · 619 s | `k15-01650fc/suite-1.txt` |
| 2 판 | 2673 · pass 2669 · fail 0 · skipped 4 · 604 s | `k15-01650fc/suite-2.txt` |
| `qa-gate` `01650fc` | **40 PASS · 0 FAIL · 9 WARN · 3 SKIP** · exit 0 | `k15-01650fc/qa-gate.txt` |
| flow-qa | 0 blocking · 0 warn(15 라우트 · `ddea3f4`) | `t1/stdout.txt` |

- 판들은 직렬이다(위 §7). 메인 트리 판(08:20~08:50)과 worktree 판(09:24~09:55)도 겹치지 않는다.

## 10. 지표

트리거 B 정규 보고 · 커밋 **11**(`[tool]` 6 · `[doc]` 5 · 무표 0) · push **1**(PowerShell · `9e869c8..01650fc` · 41 커밋 · 76 파일 +3320/−273 · 서버·엔진·콘텐츠 0) · Kenny 새 물음 **2**(K-014 · K-015 — 둘 다 이 웨이브 안에 답) + 열린 1(K-017 비블로킹) · 추천 불일치 1(K-014) · qa 판정 파일 **7**(VERIFIED 3 · CONDITIONAL 4) · 감독 미수락 1(T6) · 예상 대조 6 중 맞음 0 · 반쯤 2(E2 · E3) · 갈림 1(E4) · 틀림 1(E1) · 일어나지 않음 1(E5) · 관측 불가 1(E6) · 규칙 위반 사건 1(셸 append · 체커) · 실행 안 된 지시 3(D0 · N1 · push 뒤 T2 재실행) · 보고 뒤 director 몫 = §5 열한 항목.
