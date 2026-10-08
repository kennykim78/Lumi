---
seq:        0337
방향:        report
트랙:        코드
선행:        0336
발신:        2026-10-08T16:37+0900
              ↳ ★잰 방법: 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-10-08T16:37+0900`(커밋 해시·수를 git 에 다시 대고 적은 뒤). HEAD 995bb67 · 작업 트리 0 줄 · `git ls-remote origin main` = 9e869c8.
상태:        닫힘
닫힘사유:     director 0338(2026-10-08) — 수락 · §5 열한 항목 처분 = 0338 §2-4 · §4 Kenny 10-08 결정 넷 = KENNY 결정 표 · 감독 문서 네 줄 = 0338 §2-3
판단:        `0336` §3·§9·§10 의 일 — 0 · A1~A8 · K · R0~R6 · B4 · D1 · E — 은 **R0 ③(v1 라이브 재임포트) 한 칸만 남기고 전부 커밋 또는 측정으로 닫혀 있다**(`2ed0eef`..HEAD 35 커밋 · [live] 15 · [tool] 17 · [doc] 3 · 무표 0). K-012 는 ③ 「걷지 않고 다음으로」, K-013 은 Q1 「이 문장을 넣는다」 · Q2 「지금 내보낸다」 로 답이 났고 push 는 한 번 나갔다(`69cb46d..9e869c8`). Kenny 가 10-08 에 고른 네 결정(A6 창 · A7 정본 명령 · V4b · B4 부분 백업)은 코드로 착지했다. 최종 게이트(HEAD 995bb67): `npm test` 3 판 = 2663 중 fail 1 / 0 / 0(fail 1 = recentMemory 비용 비율 시험 · 단독 2/2 초록) · 깨끗한 사본 2663 중 pass 2660 · fail 0 · skipped 3 · `qa-gate` 40 PASS / 0 FAIL / 8 WARN / 3 SKIP. 못 한 것 = 프로덕 화면 실물 확인(push 뒤) · 디자인 MCP 403 으로 라이브 컴프 재조회.
감독자리:    §5 결정 항목 열한 개(문제·추천·예상 폭) · §4 Kenny 10-08 결정 반영 요청 · §6 예상 대조 · §7 위생
Kenny자리:    없음(K-012 · K-013 둘 다 답이 났다 — `KENNY.md` 열린 표의 K-013 행을 결정 표로 옮기는 일만 director 몫)
읽은지시서:   .Lumi_doc/supervisor/0336-order-fix-the-partner-door-then-kenny-walks.md · 41,423 B · sha256 9f09c95bfba544d0fd8bedf16499e4b41c8efea0dbb1e7c9520a59bdf2e5adc3
              ↳ 두 해시(0335 선례 · 판본을 git blob 에서 직접 계산 — 파일 경로를 셸 인자로 넘기지 않고 `git ls-tree -r <커밋>` 이 준 blob id 로 `git cat-file blob`): 도착 725ef8a 판 blob a3be3e298090f06bb5ffc65cb4e1b68a063b75f8 · 19,778 B · sha256 8be1c1cadd41a5159dddc98842a174a933c9e7bd838f4d00509c048316799ebd · 읽은시각 채운 2ed0eef 판 blob f60120c8f68065b7509e5af980e309dcc968d953 · 19,797 B · sha256 da2edf6b3802b37709a8296e9598b2b28e8c202acc4240952f5074a81d6bcf56 — 위 41,423 B 는 §9(02ddc20)·§10(aea3fdb)·§10-7(94911f9)이 더해진 뒤 보고가 실제로 읽은 판(HEAD 995bb67 의 blob f16b9d935e23dfd1ad4da93f8cd8b331ac337798 과 같음)
읽은스냅샷:   _comp-import/live-Lumi-v2.dc.html · 695,034 B · sha256 e96c83cb7663ebf6fb9d9cc72e23f9cf088bac9204deff500feaa20335ac4413 — 0335 때와 바이트 동일(이 창 정본 재임포트 0 · 디자인 MCP 403 이라 라이브 재조회도 0)
              ↳ 반입 1: _comp-import/incoming/RC23-K-values.dc.html · 25,729 B · sha256 e65b75eb82b1d2896b313f48af6343dd66c11bba4bff63430dae5bb28e98b746 — `0336 §9-1` 이 고정한 값(커밋 7f2b245 본문의 MCP list 실측 etag 1791333898658752 · 크기 일치. 단 read_file 전문은 인라인 결과라 sha256 바이트 대조는 못 했다고 그 커밋이 적었다)
---

# 보고 0337 — 0336 웨이브 착지 · K-012 ③ · K-013 이행(push 1 회) · Kenny 10-08 결정 넷 · R0 ③ 만 남음

## 0. 영수증 — `2ed0eef`(0336 읽은시각) 이후 **35 커밋**

재계산(쓰기 직전): `git log --oneline 2ed0eef..HEAD | wc -l` = 35 · 꼬리표 [live] 15 · [tool] 17 · [doc] 3 · 무표 0 · `git diff --shortstat 2ed0eef..HEAD -- engine api sql cron` = **빈 출력** · `git rev-list --count origin/main..HEAD` = **30**(push 되지 않은 쪽 · §3 참조) · `git ls-remote origin main` = 9e869c8. 해시는 `git log` 로 다시 맞췄다.

qa 칸 규칙: 파일로 남은 **판정 문구**가 있는 곳만 「verified」라 적는다. 나머지는 qa 원자료 디렉터리 경로와, 그 qa 가 낸 틈을 닫는 **후속 커밋**을 적는다(후속 커밋이 있다 = qa 가 틈을 냈다는 뜻이지 최종 판정이 아니다). 판정 문구가 파일로 없는 곳은 「문구 없음」이라 쓴다 — 추측으로 채우지 않는다. 경로는 모두 `_workspace/0336/` 아래.

| 해시 | 꼬리 | 무엇 | 0336 행 | qa 판정(출처) |
|---|---|---|---|---|
| c0f8211 | [live] | 상대 보기 문이 상대를 넘긴다 + 부르는 이름은 사람이 비웠을 때만 지운다 | A1 | `qa-a1/`(19 파일) — K-012 결정 표가 「A1 qa verified」로 옮김 · 틈 G1·G3 → 3af957c |
| 02ddc20 | [doc] | 감독 §9 — RC23-K r1 수락·닫음 · R0~R6 | 0(감독) | — |
| 7f2b245 | [tool] | RC23-K 반입 — 값 판 15a~15f 등재 · 커버리지 6판 | R0 ①② | 문구 없음(`r0r1/qa-r0.txt` 는 게이트 출력 · 배포 파일 변경 0) |
| 3715fb0 | [tool] | RC23-K 15c 생성기 — 7i 이어 새 토큰 넷 | R1 | `qa-r0r1/qa-verdict-3715fb0.txt` — **verified = true**(7 항 · 7 은 RB2 환경 귀속 단서) |
| 3af957c | [tool] | PF — 잡은 상대는 돌아오면 놓인다 · partnerHour 헤더 계산 자리 둘 | A1 qa | 면제(0336 §2-1 조건 셋 · 배포 파일 diff = 주석뿐 · 시험은 PF 추가 · 변이 원자료 `a1-g1/mutant-q2.txt`) — `k013/check5-opus-qa-paths.txt` 가 면제 2 번째로 셈 |
| aea3fdb | [doc] | 감독 §10 — K-012 결정 · K-013 등재 · v1 성별 칩 수락 | 0(감독) | — |
| 10ab482 | [live] | RC23-K 15a — v1 입력 칸 type.input 16/24/400 | R2 | `qa-r2r3/` → 후속 25072b4(G1·G3) |
| d56dc46 | [live] | 개인정보 처리방침 1번 (7) 궁합 상대 이름·태어난 시 — K-013 Q1 | (K-013) | Opus qa 없음 — 증거는 커밋 본문의 게이트(contract --content-strict 0 blocking · 약속 새 4 · 기준선 23→24)와 가드 밖 PowerShell 실행. 이 커밋은 9e869c8 의 cherry-pick(`git patch-id --stable` 둘 다 68e3aa2b…) |
| 94911f9 | [doc] | 감독 §10-7 — K-013 체크 ⑤ 환경 귀속 수락 | 0(감독) | — |
| 00ad76c | [live] | RC23-K 15e — 생일 피커 일 격자 48 · 폭 ÷ 7 | R3 | `qa-r2r3/` → 후속 25072b4(G6·G7·G9) |
| f06b589 | [live] | RC23-K 15d — 이해 걸음 ⓑ 머묾 1200ms 잠금 | R5 | `qa-r5r6/` → 후속 75df028(G1·G2) |
| 909f277 | [live] | RC23-K 15f — 7e 3 캡션 두 줄 키 둘 | R6 | `qa-r5r6/` → 후속 4a20133(G3) |
| 25072b4 | [live] | RC23-K 15a/15e qa 갭 폐쇄 | R2/R3 qa | (qa 후속 · 변이 M1/M2/M5/M8 빨강) |
| ef0addb | [live] | 삭제 범위 — engineCache invalidate 연결 · Q5 생시 값 잠금 · DD3 필드별 | A2 | `qa-batch/a2/` → 후속 3601778 · 재검증 `qa-fix-a2/` |
| 75df028 | [tool] | V8 머묾 — 타이머 콜백 진입 때 아직 busy | R5/R6 qa | (qa 후속 · 원자료 `r5r6-fix/`) |
| 4a20133 | [live] | vi v2steps.faceNote2 에 [VI-TODO] 표지 | R5/R6 qa G3 | (qa 후속) |
| 33315ca | [tool] | RB2 가 깨끗한 checkout 에서 통과 — server-only 는 .example 짝 | §10-7 RB2 | `qa-batch/rb2/` → 후속 de5ba23 · 재검증 `qa-fix-a8rb2/` |
| 145ec97 | [tool] | 분류 자 rem/em→px 환산 · right:18 · line-height:1 → ④ | A3 | `qa-batch/a3/` → 후속 a17eafa · 재검증 `qa-fix-a3a4/` |
| 204a004 | [live] | 설정 내 생일 = 온보딩과 같은 연령 상수(KR 13 · VN 16) | A5 | `qa-batch/a5/` → 후속 52cd068 · 재검증 `qa-fix-a5/` |
| 3548ce6 | [live] | 12b 널 안내 표지 → 영구 훅 data-role="coupleNull" · 장부 ✅ | A4 | `qa-batch/a4/` → 후속 a17eafa |
| 1a0dd99 | [live] | 설정 생일 저장 탭을 동기로 되돌림(경합 수정) | A5 | (A5 안 후속) |
| d970e6a | [live] | 7e 1 상대 칸 제목 자간 판 값 -0.02em 리터럴 + 꼬리 | A8 | `qa-batch/a8/` → 후속 de5ba23 |
| 3601778 | [tool] | A2 잠금 보강 — 필드 명시표 · engineCache 전체 비움 실행 단언 | A2 qa | (qa 후속) |
| 52cd068 | [live] | 설정 연령 미달 문구 = onboarding.tooYoung{age} · 국가 경계 시험 | A5 qa | (qa 후속 · 변이 M1a/M1b/M2 빨강) |
| de5ba23 | [tool] | A8 goto 타임아웃 · RB2 SERVER_ONLY 면제 단언 | A8·RB2 qa | (qa 후속) |
| a17eafa | [tool] | A3/A4 잠금 보강 — em 환산 0 · 단위 없는 셈 · 널 훅 이름 = 컴프 12b | A3/A4 qa | (qa 후속) |
| 6397789 | [live] | RC23-K 15b 판 값 다섯 꼬리 + 두 줄 지움 · 15c 토큰 배선 | R4 | `qa-r4/` 변이 M1~M9 + 양성 대조 P0(`mutations.summary.txt`) — 판정 문구 없음 |
| cb930b4 | [tool] | A6 꼬리표 자 창을 넓힌다 | A6 | `qa-a6/` |
| 92e544c | [tool] | A6 이월 — 낡은 주석 · DD3c 제목 · _held_day · engineCache 기준 크기 | A6 | (A6 안 이월) |
| e68045d | [tool] | A7 겹침 잠금 + V4 정리 판정 분리 + 고정 이름 CLI 유일화 | A7 | `qa-a7/` |
| 1aed264 | [tool] | B4 미추적 입력 시험 12 — 고정 입력 3 추적 + 백업 SKIP 이유 | B4 | `qa-b4/` → 후속 995bb67(Kenny 결정) |
| 2a09c53 | [tool] | 전수는 git 이 아는 시험만 돈다 | Kenny 10-08 · A7/B4 | `qa-kenny-fix/` |
| b4e9820 | [tool] | 하네스 문서의 전수 = npm test | Kenny 10-08 · A7 | `qa-kenny-fix/` |
| a9a4990 | [tool] | V4b 정리 판정을 따로 잠근다 | Kenny 10-08 · A7 | `qa-kenny-fix/` |
| 995bb67 | [tool] | B4 백업 SKIP 은 「없음」 때만 — 일부만 있으면 FAIL | Kenny 10-08 · B4 | `qa-kenny-fix/` |

※ `qa-kenny-fix/` 와 위 `qa-*` 디렉터리의 **판정 문구**는 이 보고가 받은 자료에 없다(원자료·변이 출력만 있다). 위 「verified」 두 곳(qa-a1 은 KENNY.md 결정 표 인용 · 3715fb0 은 파일)을 뺀 나머지 qa 의 최종 판정은 메인 영수증(2차 자료)에 있고 이 보고는 그것을 판정으로 옮기지 않았다.

## 1. `0336` 조건 표 — §3 · §9-4 · §10-4

| # | 지시 | 상태 | 증거(저장소 루트 기준) |
|---|---|---|---|
| 0 | 도착 커밋 | 완료 | 도착 725ef8a(2026-10-07 09:26:19) · 읽은시각 2ed0eef(09:26:40) · 읽은지시서 머리 세 판 |
| A1 | 상대 보기 문 + 부르는 이름 비움 | 완료(qa 후속 1) | c0f8211 · 7 파일 +344/−29(그중 시험 263) · HEAD 2ed0eef 에서 `web/v2PartnerDoor.test.js` PA~PE **5/5 빨강** → 초록 · 변이: hold 읽기 제거 → PA 빨강 · 다시 채우기 제거 → PC·PD·PE · 요청 1 넣기 → PA · 시 버리기 → PA · 대조 5/5 초록 · 주소에 생일 0 · 새 `lumi:*` 키 0 · 네트워크 0 · 7e ① 차이 목록 커밋 본문(같다 4 · 판 근거 없어 맞춤 2 · 다르다 2 = 태어난 시 줄·머리 제목) · qa 틈 G1(링크→상대 보기→궁합 걸음으로 뒤 Q2 변이가 24 시험을 살아 넘음) → 3af957c PF · G3(partnerHour 헤더 주석). `qa-a1/` · `a1/` · `a1-g1/` |
| K | K-012 묻기 | 완료 | 기계 확인 다섯 초록 뒤 물음 → 답 ③(§2). ① A1 qa verified `qa-a1/` ② 전수 단독 2603/0 @3715fb0(K-012 결정 표 인용) ③ qa-gate 41/0 ④ flow-qa 0 ⑤ walk 재실행 `walk/walk.md`: 패스 A·B 합계 막다른 길 0 · pageerror 0 · console.error 0 · 상대 보기 단언 `{"title":"하늘의 오늘","formVisible":false,"pass":true}` 두 패스 모두(`walk/` PNG 42 장) |
| A2 | 삭제 범위 | 완료(qa 후속 1) | ef0addb · 3601778 · 변이 qa 1 판(`qa-batch/a2/mutations-summary.txt`): M1~M5 빨강 · **M6(`_memorySelfBirth=[]`) 초록(exit 0)** → 3601778 로 필드 명시표를 세운 뒤 재판(`fix-a2/mutations-summary.txt`): M1·M2·M3·M4·**M6 빨강** · M5(`_memoryAge=false`)는 BOOLEAN_FIELDS 면제라 **초록이 설계**(§5-9) · 재검증 `qa-fix-a2/summary.jsonl`. ★측정 정정: A2 의 첫 「삭제 전후 같은 상대 궁합 결과가 다르다」 측정은 anonId 를 self id 로 쓴 것이었다 — `#/couple` 의 self id 는 `p:${birth}:` 라 **삭제 전후 불변**(5/5 동일), anonId-self 면(홈·People·상세·curious)만 5/5 상이. 원자료 `qa-batch/a2/measure-two-self-ids.out.txt` · 정정문 `fix-a2/measurement-correction.md`. 관측 범위: 생일 5 · 날짜 1 · 상대 1(전 면 전수 아님) |
| A3 | 분류 자 넓히기 + 재분류 | 완료(qa 후속 1) | 145ec97 · a17eafa · Q2(`gap: 0.75rem`)가 옛 자에서 생존(exit 0) → 새 자 S1 빨강(exit 1) · 분류 전 → 후: ① 0 → 0 · ② 55 → 54 · ③ 0 → 0 · ④ 2 → 4(= CSS 표지 4) · 출력 SCOPE 줄 「단위 없는 값 범위 밖」 · qa 가 em 환산이 거짓 판정을 만든다고 짚어(MED) em 은 환산 0 으로 걷음 · `a3/` · `qa-batch/a3/` · `qa-fix-a3a4/` |
| A4 | 12b 장부·표지 정리 | 완료 | 3548ce6 · 코드·CSS·시험의 `couple-null-note` 0 · 훅 이름 = 컴프 12b(a17eafa 의 N5 가 컴프에서 읽음) · 변이 M1(CSS 훅 제거)·M2(JS·CSS 일괄 개명) 빨강 · `qa-batch/a4/` · `fix-a3a4/` |
| A5 | 설정 내 생일 연령 상수 + 문구 | 완료(qa 후속 2) | 204a004 · 1a0dd99 · 52cd068 · 정의처 1(`settingsStore`) · 판정 공용 `birthField.selfBirthVerdict` · 경계 시험 T6a/T6b(KR 2013.08.05 통과·08.06 거절 · VN 2010.08.05 통과·2010.08.06·2013.08.05 거절) · 문구는 새 글자 0(`onboarding.tooYoung{age}` 재사용 — `feedback.birthTooYoung` 의 「만 10세」 가 거짓이라 메인이 copy RC 대신 이 길을 골랐다) · 변이 M1a·M1b·M2 빨강 · `a5/` · `qa-batch/a5/` · `qa-fix-a5/` |
| A6 | 꼬리표 자 창 + 「아직」 반복 셈 | 완료 | cb930b4 · 92e544c · 기본 창 = 앵커 3 개 앞부터 누적(DEFAULT_BACK 3) · `--since` · 확인 불가 WARN(FAIL 경로 0) · 첫 실행(HEAD a17eafa) WARN **3**(4b189fd · 0d368f6 · 870c012) / 창 안 코드 커밋 68 · 시험 W1~W5 13/13 × 3 · 변이 M1·M3·M4 일치, **M2(throw 삭제)는 처음 생존** → W5 에 이유 문구 단언을 더해 잡음 · 「아직」 셈: 이해 키 셀 24 중 시작 2(.17 · .22) · step.json 206 중 5 · 화면(A-17)에서 두 문장이 함께 보임 · `a6/` · `qa-a6/` |
| A7 | 겹침 막기 + V4 정리 판정 분리 + 고정 이름 유일화 + prune | 완료 | e68045d · 겹친 두 판 → B 가 「겹침 · 이 판의 FAIL 은 근거 아님」 출력 exit **75**(`a7/overlap-B.txt`) · 변이 M1~M6 일치 · 직렬 `0232-coverage` 5/5 × 3(`a7/cov-1~3`) · `git worktree prune` 전 7 → 후 **7**(권한 Permission denied 로 4 개 남음 · `a7/prune.txt`) · 이후 Kenny 가 `.git/worktrees` 를 정리 → 지금 2(§7) |
| A8 | 7e① 제목 자간 판 값 | 완료(qa 후속 1) | d970e6a · de5ba23 · 컴프 7e 1 h1 직접 렌더 −0.52px = 코드 계산값 · HEAD 에서 −0.78px ≠ −0.52px 빨강 · 토큰으로 되돌린 사본도 빨강 · COMP_LITERALS 54 → 55(판별 7e 18 → 19) · qa 후속: goto 타임아웃 45 s · OPTS 240 s |
| R0 | RC23-K 반입 · 등재 · v1 재임포트 | **부분**(①② 완료 · ③ 미착수) | ①② 7f2b245(etag 1791333898658752 · 25,729 B · sha256 e65b75eb… 디자이너 로컬 사본 일치 · MCP read_file 바이트 대조는 못 함) · IN3 판 27 → 33 · 미구현 0 → 5. **③ v1 라이브 재임포트 = 디자인 MCP 403 이라 이 세션에서 못 함**(Kenny 가 `/design-login` 을 다시 돌렸으나 새 세션이 필요). 증거: `r0r1/v1-diff.txt`(1824 행 성별 칩 `기타` → `말하지 않음`) · 수락 조건 ⓐ~ⓓ 는 `0336 §10-3` 그대로 대기 |
| R1 | 생성기 15c | 완료 | 3715fb0 · 행 120 → **123** · 토큰 159 → **163** · 합성 대조 29 → **30**(새 1 = text-two-card-arrow) · `tokens-v2.css` diff = 새 줄 넷 + 헤더 집계 1 줄(50 → 51 · 74a13af 선례) · `qa ds bundle` 카드 16 · 어긋남 0 · qa **verified**(변이 M1·M2 로 `--check` 가 문다) |
| R2 | 15a v1 입력 16 | 완료(qa 후속 1) | 10ab482 · 25072b4 · iOS 전수 **68 → 0**(3 회 바이트 동일 sha 2d19f715… → a01c6dfe…) · v2 12/0 그대로 · `--type-body-*` 값 diff 0 · `design.md §7.5` 예외 줄 §9-3 글자 그대로 · 크기 변화 둘: 검색 칸 높이 38 → 46 · 별명 시트 칸 19 → 28 · `.input` 치수 변화 0 · qa 틈: 저장 행 select 인라인 14px(결과 뷰) 잔존 → 25072b4 로 토큰화 · `r2/` · `qa-r2r3/` |
| R3 | 15e 일 격자 | 완료(qa 후속 1) | 00ad76c · 25072b4 · 칸 높이 48 · 열 폭 = 패널 안 폭 ÷ 7 · 가로 사이 0 · 세로 사이 6 · 6 호스트 × 폭 360/430 에서 넘침 0(`qa-r2r3/r3-raw-summary.txt` 예: settings@360 안 폭 248 · 열 35.43) · qa 가 `.tap` min-height 에 가려 48 줄이 죽던 것(G6)을 잡아 25072b4 로 유효화 |
| R4 | 15b+15c 배선 | 완료 | 6397789 · 판 값 다섯 리터럴 + 꼬리 `comp-literal RC23-K 15b (13e 또는 7e)` · 지운 둘(화살표 line-height 1 · 세모 margin-top −3) · 분류 전 → 후 ④ 4 → **0** · 같은 값·다른 용도 5 → **1**(14b 주사위) · 판 증거 없음 3 → **0** · 실렌더 세모 상자 x 271..280 y 26..31 = 전후 같음 · 화살표 가운데 (164, 275) 같음 · **화살표 상자 높이 20 → 24**(가운데·글리프 불변 — §5-1) · 변이 M1~M9 전부 빨강, 양성 P0 10/10 초록 · `r4/` · `qa-r4/` |
| R5 | 15d | 완료(qa 후속 1) | f06b589 · 75df028 · `REVEAL_DWELL_MS = 1200` 은 이미 판과 같음(값 변경 0) · V8 정적+실렌더(두 motion × 3 회: 지연값 [1200]) · 변이 1200→1000 · reduced-motion 분기 삽입 빨강 · qa 가 M1(마이크로태스크 early-done)·M1b 를 못 잡던 V8 을 짚어 → 콜백 진입 때 busy · 콜백 뒤에야 done 으로 조임 · 비고 정정: 1200 ms 실경과는 재지 않는다 |
| R6 | 15f | 완료(qa 후속 1) | 909f277 · 4a20133 · `v2steps.faceNote` → `faceNote1` + `faceNote2` · 두 줄 `<br>` · F2 비교 97 칸 불일치 0(예외 0) · F6 이은 값 = 옛 값 바이트 동일 · 변이 br→공백 · br 뒤 공백 삽입 빨강 · 옛 키 삭제 · vi 표지 누락(`faceNote2`)을 qa 가 잡아 4a20133 |
| B4 | 미추적 입력 시험 | 완료(Kenny 결정으로 한 번 더) | 1aed264 · 995bb67 · 깨끗한 worktree @92e544c 전수 **2645 중 fail 12 · skipped 1** → 고친 뒤 **2646 중 pass 2643 · fail 0 · skipped 3**(R1-b · R2 · R3 이유 출력) · (A)로 고친 것 10 / 12 · 변이 5/5 · 지시의 「13」 중 RB2 는 33315ca 가 먼저 닫음 · 995bb67: 백업 0 = SKIP · 일부 = FAIL(R0-b 순수 표 신설) · 변이 HEAD 시험 · 백업 3 → skipped 3(안 울림) vs 새 시험 → fail 3 · `b4/` · `qa-b4/` · `kenny-fix/4-*` |
| D1 | RC23-K 발주 | 완료 | 디자이너 회신 r1 을 감독이 §9 에서 수락(반려 0 · K3 0) — 이 웨이브 안에 새 디자인 발주 0 |
| E | 보고 0337 | 이 파일 | 조건 표 · K 답 · Kenny 10-08 · §6 대조 · 감독 결정 · 위생 · 못 본 것 |

## 2. K-012 · K-013 — 답 그대로와 이행 기록

### 2-1. K-012 답(`KENNY.md` 결정 표 K-012 행 글자 그대로 — 표의 칸 구분선만 문단 구분으로 바꿨다)

> **K-012** · 날짜 2026-10-07 · 결정 칸:
>
> **③ 「걷지 않고 다음으로」**(Kenny 글자 그대로) — ⚠️director 추천 ① 과 **다름** · 물은 때 = `0336 §3` K 행 기계 확인 다섯 **다 초록** 뒤(① A1 qa verified `_workspace/0336/qa-a1/` ② 전수 단독 2603/0 @`3715fb0` ③ qa-gate 41/0 ④ flow-qa 0 ⑤ walk 재실행 `_workspace/0336/walk/` 두 패스 막다른 길 0 · curious = 「하늘의 오늘」 폼 0)
>
> 적용 칸: ★**사람이 궁합 면을 걸은 적 0 인 채로 간다** — 걷기로 가를 두 물음은 **답 없음으로 남는다**: ① 관계를 바꿔도 둘째~넷째 걸음 글이 같다(08장 §5) ↔ v1 「카테고리마다 고유한 경험」(Kenny) — **장이 기본값**(08장 §5 그대로 · 다시 열지 않는다) · ② 내일 다시 열 때의 체감 = 미관측. 둘 다 **궁합 면을 메뉴에 여는 결정**(문 열기 · K1/K5 · 그때 걷기를 다시 붙인다 — 문 뒤라 지금은 닿는 사람 0)에서 다시 산다 · OPEN-1 (113) 끝 행동은 「걷기 답과 같이 본다」 근거가 사라져 **장 먼저**로 진행(director 다음 회차) · B4(미추적 입력 시험 13) 잠금 풀림 · K-013 = 이 답 뒤 같은 턴에 등재(`0336 §10`) · 예상 E6(45%)은 관측 불가

### 2-2. K-013 이행 기록(메인 전달 + 이 보고가 git 에서 다시 댄 값)

- 답(메인 전달 · 선택 대화 · 2026-10-07): **Q1 ① 「이 문장을 넣는다」 · Q2 ① 「지금 내보낸다」.** `KENNY.md` 열린 표의 K-013 행은 아직 열린 표에 있다 — 결정 표로 옮기는 일은 director 몫(§5-10).
- legal 커밋: **9e869c8**(부모 3af957c — K-013 체크 ①~⑩ 의 잰 해시 · `git log -1 --format=%p` 로 확인) · 2026-10-07 13:49 · 5 파일 +23/−7(`content/{ko,vi}/legal.json` · `content/{ko,vi}/_versions.json` · `.claude/skills/lumi-qa/policy-notices.mjs`) · privacy §1 (7) · `updatedAt` 2026-10-07 · `_versions legal` 4 → 5 · 약속 새 4(`partner-device-only` · `partner-no-send` · `partner-hour-use` · `partner-delete-together`) · 문장 기준선 23 → 24 · 확인은 별도 worktree 에서(contract `--content-strict` 0 blocking · policy notice 0 · strip-strings·_is-main·release-gate·policyClaims·deleteData 40/0).
- push: 메인이 가드 밖 PowerShell 에서 `git push origin 9e869c8:main`, 범위 **69cb46d..9e869c8** · exit 0. 지금 `git ls-remote origin main` = 9e869c8 이고 `git rev-list --count 69cb46d..9e869c8` = **58** · `git diff --stat 69cb46d..9e869c8` = **128 파일 +13,456/−588**. 체크 ②에서 물을 때 잰 57 에 legal 1 이 더해진 수와 같다.
- main 쪽: 같은 변경을 **d56dc46** 으로 cherry-pick(`git patch-id --stable` 두 해시 모두 68e3aa2b64b57fc49dd393796b8349c5bf5c63bc — 같은 패치). 그래서 `git rev-list --count origin/main..HEAD` = **30** 은 「push 가 안 된 30 커밋」이며 그중 d56dc46 은 내용상 이미 나간 패치의 복제다.
- 서버 접촉: `git diff --stat 2ed0eef..HEAD -- api cron sql` 빈 출력 · Cafe24 접촉 0.
- ★**못 본 것: push 뒤 프로덕(Vercel) 렌더를 확인하지 않았다**(메인 전달). 따라서 「프로덕에 (7) 문장이 보인다」 · 「R2 이전 커밋의 화면이 정상이다」는 이 보고의 관측이 아니다.
- 실행 규칙 확인: 체크 에이전트는 읽기만 · push 는 Kenny 직접 지시 + 메인 1 회(`0334 §2-14` 그대로).

## 3. 범위 확인

- `engine/` · `api/` · `sql/` · `cron/` 변경 0(`2ed0eef..HEAD`) · push 1 회(9e869c8) · 배포 0 · 새 `lumi:*` 키 0(A1 은 읽기만 · 쓰기 호출 0) · 새 글자 0(A5 는 기존 키 재사용 · R6 은 키를 둘로 나눔 — 이은 값 = 옛 값 바이트 동일).
- 새 글자 예외 하나: legal (7) 문장(K-013 Q1 — Kenny 가 고른 글자).

## 4. Kenny 2026-10-08 결정(선택 대화 · 메인 전달 · `KENNY.md` 결정 표에는 아직 없음)

근거: 커밋 본문 2a09c53 · b4e9820 · a9a4990 · 995bb67 이 「Kenny 결정(2026-10-08)」을 직접 적는다.

| # | 결정 | 착지 |
|---|---|---|
| 1 | A6 창 = **앵커 3 개 앞**(그대로 유지 — 지시서 「두 개 이전」은 0335 도착 전 기준 읽기) | cb930b4(첫 실행 WARN 3 = 인수 기준 ≥ 3 충족 · 「2 로 읽으면 무표 2 건이라 못 채운다」는 커밋 본문) |
| 2 | A7 전수의 정본 명령 = **`npm test`**(`tools/suite-run.mjs` · 잠금 + git 이 아는 시험 목록) | 2a09c53 · b4e9820. ★근본 원인: 인자 없는 `node --test` 는 Node 24 기본 탐색이 `.gitignore` 를 몰라 `_workspace/0336/qa-fix-a8rb2/old-runbook-test.mjs`(증거 사본)를 시험으로 돌려 **RB1~RB5 가짜 빨강**을 냈다 — 지금은 `.txt` 로 개명됨 |
| 3 | V4 정리 판정은 **따로 잠근다** | a9a4990 V4b(사본 worktree 가 새면 빨강 · 변이: `git worktree remove` 줄 삭제 → 새 시험 fail 1 = V4b · 옛 시험은 같은 변이에서 fail 0) |
| 4 | B4 백업 **부분 = FAIL · 없음 = SKIP** | 995bb67(classifyBackupInputs none/partial/full · R0-b 순수 표) |

- 미정리: 감독 소유 문서 넷이 아직 옛 명령을 적는다 — `.Lumi_doc/supervisor/README.md:585`(「전수 `node --test`」) · `RULES.md:21`(규칙 17) · `STATE.md:26` · `LEDGER.md:109`. b4e9820 이 이 넷을 「director 소유 · 넘긴다」라고 손대지 않았다(`grep -n 'node --test'` 로 지금도 네 줄 존재 확인).

## 5. 감독 결정 항목(README §10-d 칸 · 추천은 작업 트랙)

각 항목: **문제 · 현재** → **확인한 파일** → **대안** → ★**추천** → **필요한 결정** → ★**예상 폭(단위) · 이 값이면 틀린 것**.

**1. R4 — 화살표 상자 높이 20 → 24(가운데·글리프 불변) 수락.**
- 현재: 지운 `line-height: 1` 때문에 상자가 줄 높이 normal 로 커졌다. 실렌더(430 · DPR 1) 전후: 화살표 가운데 (164, 275) 같음 · 글리프 상자 13..31 × 100..108 같음 · 상자 높이 20 → 24.
- 확인: `qa-r4/mutations.summary.txt`(ARROW 줄) · 6397789 본문.
- 대안: (A) 수락 — 판 15b 가 「판에 넣지 않음」으로 정한 것을 지운 결과 (B) 상자 높이를 20 으로 묶는 별도 규칙 — 판에 없는 값을 코드가 만드는 일.
- ★추천 **(A)**. 결정: 한 줄 수락.
- ★예상 폭: 수락 85%. 이 값이면 틀린 것: 다음 재임포트에서 판 15c 화살표 상자 높이가 20 으로 나오고 인접 요소가 4px 밀려 보일 때.

**2. 꼬리 문법이 RC 접두·판 id 를 일반으로는 검증하지 않는다.**
- 현재: `qa-r4` 의 프로브 M6(판 id `(zz)`)·M7(`RC99-Z`)는 빨강이지만 빨간 시험이 S6·S7 — 곧 **15b 다섯 줄을 개별로 못 박은 단언**이다. 그 밖의 줄에 잘못된 접두·판 id 가 붙은 꼬리는 이 두 프로브로는 증명되지 않는다(메인 노트의 「정규식은 접두·id 를 검증하지 않는다」를 이 보고가 변이 이름으로만 확인했고 정규식 본문은 다시 읽지 않았다).
- 대안: (A) `[tool]` 한 커밋 — 꼬리 접두를 `design-requests.md` 등재 RC 목록에서 읽어 검증 (B) 그대로 두고 출력에 「꼬리 접두는 개별 단언만」을 적는다.
- ★추천 **(A)**(상위 조항: 관측 대상이 좁은 초록). 필요한 결정: 없음(작업 트랙 처리 가능) — 감독은 「이월로 둔다」만 확인.
- ★예상 폭: 1 커밋 · 새 글자 0. 이 값이면 틀린 것: 목록 대조가 기존 꼬리 7 개 중 하나라도 빨갛게 만든다면 이 보고의 확인이 틀렸다.

**3. 걸음 ④ 이해 카드 두 문장이 모두 「아직」으로 시작(A6 셈).**
- 현재: 이해 키 셀 24 중 시작 2(`step.…understand-story.17` · `.22`) · 화면 A-17 에서 함께 보임. `_v2` 는 골든 린트 L1·L8·L7 제목층만 걸고 L2(시작어 동일 30%)는 `V2_POOL_RULES_OFF` 로 꺼져 있다 → 이 반복은 린트가 못 본다(`a6/ajik-count.txt`).
- 대안: (A) 글자는 그대로 · L2 를 `_v2` 이해 풀에만 켜는 측정(코드 0 · 수만 셈) (B) copy RC 로 한 셀 교체 (C) 둔다.
- ★추천 **(A)** 후 수가 나오면 (B)/(C) 판정 — 글자는 감독 소유라 코드가 정하지 않는다. 필요한 결정: (A) 허용.
- ★예상 폭: L2 를 켜도 이해 풀 24 셀 중 위반 셀 2~4. 이 값이면 틀린 것: 0 이면 반복이 풀 문제가 아니라 두 문장이 한 화면에 같이 뜨는 조합 문제 → 조합 측정으로 바꾼다.

**4. A7 잠금의 범위 — `npm test` 와 `qa-gate` 의 tests 단계만 지난다.**
- 현재: 잠금(`os.tmpdir/lumi-suite.lock`)은 `suite-run.mjs` 경유만 지난다. 직접 `node --test <파일>` 은 의도대로 밖이다. 그러나 `npm test -- --test-name-pattern=X` 처럼 **플래그만** 주면 `suite-run` 이 그대로 넘겨 Node 기본 탐색이 다시 쓰이고 → ignored 사본을 다시 돈다(2a09c53 본문의 「안 보는 것」).
- 대안: (A) 플래그만 올 때도 명시 목록 + 플래그를 합쳐 넘긴다 (B) 문서에 한 줄 금지.
- ★추천 **(A)**. 필요한 결정: 없음(`[tool]` 이월 승인).
- ★예상 폭: 1 커밋 · 시험 +1~2. 이 값이면 틀린 것: 플래그와 파일 목록을 합친 호출이 Node 24 에서 다르게 해석돼 목록이 무시될 때.

**5. 감독 소유 문서 네 줄의 옛 전수 명령.**
- 현재: §4 끝 참조. 규칙 17 이 「전수 `node --test`」라 규칙대로 하면 ignored 사본까지 돈다.
- ★추천: director 가 한 커밋에 네 줄을 `npm test` 로. 필요한 결정: 문구 동의.
- ★예상 폭: 4 줄 · 새 규칙 0. 틀린 값: 규칙 17 이 `node --test` 의 다른 뜻(경로 인자 단독 실행)을 겸하고 있어 줄을 둘로 나눠야 한다면 5 줄 이상.

**6. 12b 널 훅 이름은 incoming 에만 있다.**
- 현재: a17eafa 의 N5 가 훅 이름을 컴프 12b(`incoming`)에서 읽는다. 정본 갈래상 라이브 컴프로 다시 읽어야 확정된다. 이 세션은 MCP 403 이라 재조회 0.
- ★추천: 다음 라이브 재임포트(R0 ③과 같은 세션)에서 한 번 확인 · 다르면 N5 가 빨갛게 알려 준다. 필요한 결정: 없음.
- ★예상 폭: 훅 이름 일치 90%. 틀린 값: N5 빨강.

**7. S3′ 목록 파일 시험은 깨끗한 checkout 에서 조용히 통과한다.**
- 현재: `web/v2CoupleCompLiterals.test.js:333-335` — `_workspace` 목록이 없으면 `t.diagnostic` 만 찍고 `return`. 시험 수에는 pass 로 센다(깨끗한 사본 pass 2660 에 들어 있음). 이 시험이 보는 것은 「목록 파일 행 수 = CSS 꼬리 수」인데 깨끗한 사본에서는 **안 본다**. 건 수 출력도 skipped 로 안 세고 pass 로 센다.
- 대안: (A) 없으면 `t.skip` 으로 바꿔 skipped 에 센다 (B) 목록을 추적 파일로 승격.
- ★추천 **(A)**(B4 의 「입력 없음은 SKIP 으로 센다」와 같은 규율). 필요한 결정: 없음.
- ★예상 폭: skipped +1(깨끗한 사본 3 → 4). 틀린 값: 같은 꼴이 더 있어 +2 이상.

**8. recentMemory 비용 비율 시험이 부하에서 흔들린다(3 판 중 1 판).**
- 현재: `npm-test-1` 에서 `비용 — 7일 재계산이 대조군(같은 7일 직접 계산) 대비 안에 있다` 한 건 실패(`final-gate2/npm-test-1.txt:2163` · `RATIO_MAX = 3`) · 단독 2/2 17/17 초록(`rerun-recentMemory-a/b`) · 이 시험은 「같은 판에서 잰 비율이라 부하 탓이 아니다」라고 쓰여 있으나 실제로는 부하에서 한 번 넘었다. 비율 값은 출력에서 잘려 이 보고는 못 읽었다.
- 대안: (A) 반복 N 회 중앙값 비율 (B) 상한 완화(허용 폭 확대) (C) 이월.
- ★추천 **(A)** — 가설: 대조군과 측정 대상이 같은 틱에 섞이지 않는다. 필요한 결정: 없음.
- ★예상 폭: 전수 3 판 중 fail 0 이 안정. 틀린 값: (A) 뒤에도 3 판 중 1 판 이상 빨강이면 가설(부하 지터)이 틀렸다.

**9. A2 잠금이 못 보는 꼴 하나 — 불리언 필드의 `false`(M5).**
- 현재: 3601778 이후 변이 M6(`_memorySelfBirth=[]`)은 빨강으로 바뀌었다. 남은 초록은 M5(`_memoryAge=false`) — BOOLEAN_FIELDS 가 `false` 를 비움으로 면제하는 설계다(`fix-a2/mutations-summary.txt`). 「지웠다」가 「false 로 바꿨다」로 통과해도 안 운다는 뜻이고, 그 필드가 실제로 `false` 를 유효값으로 쓰는지 이 보고는 코드에서 다시 읽지 않았다.
- ★추천: 면제 필드 목록을 시험 출력에 개수와 이름으로 찍는다(상위 조항: 목록으로 적고 개수를 찍는다) — `[tool]` 한 커밋. 필요한 결정: 없음(작업 트랙 처리).
- ★예상 폭: 면제 필드 1~2 개. 틀린 값: 면제 필드가 3 개 이상이면 「설계」가 아니라 구멍이 자랐다.

**10. `KENNY.md` 처리 · 후속 순서.**
- K-013 행을 열린 표에서 결정 표로(§2-2 이행 기록 그대로) · Kenny 10-08 결정 넷(§4)을 결정 표로 · 「예고 K-013」 문장들(KENNY.md 34~37 행)을 닫는다.
- OPEN-1 (113) 끝 행동은 `0336 §10-1` 대로 **장 먼저** — director 다음 회차.
- ★예상 폭: 3 행 갱신. 틀린 값: 없음.

**11. R2 가 바꾼 칸 크기 둘(검색 38 → 46 · 별명 시트 19 → 28)의 시각 승인.**
- 현재: 줄높이 24 를 명시한 결과(10ab482 본문). 판 15a 는 입력 글자 16/24/400 을 정했고 칸 높이 자체는 정하지 않았다. 판 직접 대조 없이 계산값만 있다.
- ★추천: 수락 — 다음 라이브 재임포트에서 4c 검색·별명 시트 판 높이와 대조. 필요한 결정: 한 줄 수락.
- ★예상 폭: 판 높이와 ±4px 안 80%. 틀린 값: 판 검색 칸 높이가 46 보다 8px 이상 작으면 줄높이 명시가 과하다.

## 6. 예상 대조(`0336 §6` — 증거 전에 적은 예상 ↔ 이 보고가 원자료에서 다시 댄 값)

| # | 예상 | 실제 | 가름 |
|---|---|---|---|
| E1 | A1 이 diff ≤ 60 줄 · 한 커밋에 선다 65% / 틀린 신호 = hold 가 curious 까지 상대를 못 넘긴다 | **한 커밋**(c0f8211)은 섰지만 diff 는 7 파일 **+344/−29**(시험 263 · 제품 +81/−29) → 줄 수 예상 틀림. hold 는 상대를 넘겼다(PA 초록 · 신호 안 켜짐). qa 틈으로 후속 커밋 1(3af957c) | **반쯤**(커밋 수 맞음 · 줄 수 틀림 — 모형 교정: 「폼 없이 열기」는 호출부 3 곳(couple · curious · board) + 공용 손 1 개를 같이 건드려 제품 diff 가 한 파일에 안 갇힌다) |
| E2 | K 다섯 가지가 이 턴 안에 다 초록 60% / 틀린 신호 = walk 재실행에서 curious 가 여전히 폼 | 다섯 다 초록(KENNY K-012 결정 표 인용 + `walk/walk.md` 단언 두 패스 `formVisible:false`) | **맞음** |
| E3 | A3 넓힌 뒤 ① 해당이 0 → 1~3 으로 는다 55% / 틀린 신호 = 0 그대로 | ① **0 → 0** · ④ 2 → 4 · ② 55 → 54 | **틀림**(신호 켜짐) — 해석: rem/em 으로 쓴 같은 값 자리가 실제로는 없었고, Q2 는 사본에만 있던 꼴. 대신 새 자가 Q2 를 잡아 「자를 넓힌 값」 자체는 있다 |
| E4 | A6 넓힌 창 WARN 3~6 70% / 틀린 신호 = < 3 | 첫 실행 WARN **3** | **맞음**(하한 — 「앵커 두 개 이전」을 0335 도착 전 기준 3 으로 읽어야 3 이 나온다 · 2 로 읽으면 못 채운다는 커밋 본문) |
| E5 | RC23-K 반려 0~1 · v1 입력 16 수락 75% | 반려 **0** · 수락 r1 · 15a 판 자리 6 곳 값 변경 수용 | **맞음** |
| E6 | K-012 답에서 ① 「관계마다 같은 글」이 불만으로 나온다 45% | 걷지 않아 **관측 불가** — ①·② 모두 답 없음으로 문 열기 결정에 이월 | 가름 불가(센다) |

- `0336 §9` 의 RC23-K 예상(수락 70%): 맞음(반려 0). `0336 §1` P1~P6 은 director 가 같은 문서에서 이미 대조했다(여기서 다시 하지 않는다).
- 이 보고의 자기 예상(작성 전에 적음): 「R0 ③ 외 모든 행이 닫혀 있고, 전수 3 판 중 fail 이 나온다면 비용·부하 쪽 시험일 것」 — 맞음(§1 · recentMemory 1 건). 「프로덕 확인을 하지 않았다는 사실이 가장 큰 구멍」 — §8 에서 그대로.

## 7. 위생

- 인증·속도 제한 오류가 에이전트를 **여러 번** 중단시켰다(정확한 횟수 메인 전달 없음 — 세지 않음). 이어받기로 복구.
- ★한 에이전트가 `pkill -f "node --test"` 를 실행했다(메인 전달). 이 웨이브의 절대 규칙(pkill 금지) 위반이다. 영향 범위는 이 보고가 모른다 — 같은 시각 도는 전수가 있었다면 그 판은 무효다(A7 의 겹침 잠금이 막으려는 바로 그 사건). 이 보고는 **어느 판이 영향받았는지 확인하지 않았다.** 최종 게이트 `final-gate2/` 는 그 이후 3 판이고 서로 겹치지 않는다(파일 시각 15:33 → 15:46 → 16:00 · 완료 16:16 · 겹침 없음).
- `deny-guard` 가 일부 변경을 막았다(config 최소 연령 · sql/api 경로). **보고했고 우회하지 않았다**(메인 전달).
- `.git/worktrees`: A7 의 `git worktree prune` 전 7 → 후 7(권한 Permission denied 4 개). 이후 Kenny 가 정리. **지금(쓰기 직전)** `ls .git/worktrees` = 2(`lumi-b2-lock` · `lumi-base-036ded1`) · `git worktree list` = 3 줄(본체 포함) · `C:\tmp` 최상위 항목 52(그중 lumi 와 무관한 것이 섞여 있어 lumi 몫은 따로 세지 않았다). 0336 §2-9 의 「남은 수가 5 를 넘으면 안내 한 줄」 기준으로는 `.git/worktrees` 가 5 이하다.
- 전수가 겹쳐 생긴 빨강: 최종 게이트 이전 `final-gate/`(HEAD 1aed264 · exit 1 세 판 + qa-gate exit 1)가 있었다 — 원인이 `old-runbook-test.mjs` 였고 2a09c53 가 닫았다. 근거로 쓰지 않는다(`RB1~RB5` 가짜 빨강).
- 내 위생: 감독 소유 경로를 셸 인자로 넘기지 않았다(해시는 `git ls-tree -r` 가 준 blob id) · 히어독 + `git add` 한 호출 없음 · `git add -A` 없음.

## 8. 못 본 것(이 보고의 관측 범위)

- **프로덕(Vercel) 화면** — push(9e869c8) 뒤 렌더 0. (7) 문장이 실제로 보이는지 · 58 커밋 화면이 정상인지 확인하지 않았다.
- 라이브 컴프 재조회 0(디자인 MCP 403) — R0 ③ 미착수 · 12b 훅(§5-6) · 15a 판 높이(§5-11) 대조 불가. `claude_design` 과 `playwright` MCP 모두 이번 세션에 연결 실패.
- qa 에이전트의 **판정 문구**(위 §0 표 규칙) — 3715fb0 외에는 원자료만 봤다. `qa-kenny-fix/` · `qa-a6` · `qa-a7` · `qa-b4` 도 같다.
- K-013 의 Kenny 선택 대화 원문 — 메인 전달만(Q1 · Q2 글자). 시각도 모른다(답은 2026-10-07 로 전달됨).
- 사람이 걸은 화면 0(K-012 ③) — 궁합 면은 닿는 사람이 0 인 문 뒤.
- `php -l`(PATH 에 php 없음 — qa-gate SKIP 3 의 하나) · eslint · tsc(설정 없음).
- 메인이 적은 「R4 화살표 박스」「S3′」 등 열린 점의 코드 현재 값 중 이 보고가 직접 읽은 것: `web/v2CoupleCompLiterals.test.js:333-335`(S3′) · `web/recentMemory.test.js:258`(RATIO_MAX) · `qa-r4/mut.mjs`(M6·M7 정의). 나머지는 커밋 본문·원자료 인용.
- 최종 게이트 `qa-gate` WARN 8 의 목록은 원자료(`final-gate2/qa-gate.txt`)에만 있다: data-act keyboard 17 · ignore audit(전제 깨진 것 9) · TODO/FIXME 2 · display stub 15 · golden lint 123 FAIL-class / 55 WARN-class · dark cells 150 · untagged commits 3 / 창 안 70 · request probe 61 / 60 / 미반영 1(RC8-3). 이 WARN 은 FAIL 이 아니라 통과에 안 들어가지만 0 이 아니다.
- vi 로케일.

## 9. 최종 게이트 수치(HEAD 995bb67 · 작업 트리 0 줄 · 원자료 `final-gate2/`)

| 무엇 | 값 | 원자료 |
|---|---|---|
| `npm test` 주 트리 1 판 | tests 2663 · pass 2662 · **fail 1**(`비용 — 7일 재계산…` · §5-8) · 781 s · 실행 목록 314 · 제외한 ignored 매치 0 | `npm-test-1.txt` |
| 2 판 | 2663 / 2663 · fail 0 · 771 s | `npm-test-2.txt` |
| 3 판 | 2663 / 2663 · fail 0 · 820 s | `npm-test-3.txt` |
| 깨끗한 worktree `npm test` | tests 2663 · pass **2660** · fail 0 · **skipped 3**(백업 없음 → R1-b · R2 · R3) · 751 s | `clean-worktree-npm-test.txt` |
| V4 / V4b | 세 판 모두 초록 | `npm-test-{1,2,3}.txt` |
| `recentMemory` 단독 | 17/17 × 2 | `rerun-recentMemory-{a,b}.txt` |
| `qa-gate` | **40 PASS · 0 FAIL · 8 WARN · 3 SKIP** | `qa-gate.txt` |

- 이 판들은 직렬이다(파일 시각 겹침 0). 이전 판 `final-gate/`(HEAD 1aed264)는 §7 의 이유로 근거에서 뺀다.
- 못 본 것: flow-qa 는 이번 최종 게이트에서 다시 돌리지 않았다(K 체크 ④ 이후 변경 = 위 커밋들 — 라우트 흐름을 바꾼 것은 A5 설정 생일 · R2~R6 이라 한 회전을 권한다 · 승인 없이 내가 돌리지는 않음).

## 10. 지표

에스컬레이션 0(트리거 B 정규 보고) · 커밋 35(태그 누락 0) · Kenny 새 물음 2(K-012 · K-013 — 둘 다 이 웨이브 안에 답) · Kenny 결정 6(K-012 · K-013 Q1·Q2 · 10-08 넷은 §4 에 따로) · 예상 대조 6 중 맞음 3 · 반쯤 1 · 틀림 1 · 가름 불가 1 · 규칙 위반 사건 1(`pkill` · §7) · qa 면제 1(3af957c — 0336 §2-1 조건 셋 공개) · 보고서 이후 director 몫 3(KENNY 행 이동 · 문서 네 줄 · OPEN-1 (113) 장 먼저).
