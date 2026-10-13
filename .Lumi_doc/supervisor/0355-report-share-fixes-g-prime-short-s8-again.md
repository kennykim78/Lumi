---
seq:        0355
방향:        report
트랙:        코드
선행:        0354
발신:        2026-10-13T15:49+0900
              ↳ ★잰 방법: 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-10-13T15:49+0900`(G′ 원자료를 다 읽은 직후 · 초안을 쓰기 직전). HEAD 0ab5214df54c242365ccd3307abb143e4b287bf6 · 작업 트리 0 줄(이 초안 제외) · `git ls-remote origin main` = 01650fc(push 0).
상태:        닫힘
닫힘사유:     director 0356(2026-10-13) — 수락 · 행 표 · qa 판정 · 원자료 대조 맞음 · §4 처분: 1 = T2(S8 결정론 재현 · 좁힌 감시) + T3 + T4 → G″ 두 판 → P · 2 COOL 남은 칸 수용(고침 0) · 3 = T3 qa-gate 이름 전부 · 4 수용(스냅숏 PID+이름+생성 시각) · 5 = T5ⓐ 창 줄 지금 · T5ⓑ 넓히기 push 뒤 · 6 수용(고침 0) · 7 = 감독 결함 → T4(`[web]` 꼬리표 · push-precheck 판정 확인) · 8 = W2 push 뒤 · (116) 3/3 닫음
판단:        `0354` 의 W1 · F · T1 은 닫혔다(Opus qa VERIFIED 셋). G′ 첫 두 판(@`163614d`)은 **F 가 만든 결정론 빨강 1**(F5 「걸음 ④ 버튼 0」)이라 그것을 고쳤고, 다중 관점 qa(개발 · 사용자 흐름 6 유형 · UI · 실브라우저 재검증)가 **결함 셋을 더 찾아 고쳤다**(게스트 대기실 키 원문 = 프로덕에도 있음 · 키보드 포커스 유실 · 그 고침이 만든 키보드 연타 2 회 실행). 새 HEAD `0ab5214` 의 G′ 는 **미달** — 판 1 fail 1(**S8 = 판정이 「또 빨갛면 멈춘다」고 정한 그 시험**) · 판 2 fail 0 · qa-gate 안 전수 fail 8(이름은 1 만 남음) · flow-qa 0. ⇒ ⓕ 대로 다시 돌리지 않았고 **P(push) 안 함**.
감독자리:    §4 결정 항목 · §5 예상 대조 · §7 못 본 것
Kenny자리:    없음(K-016 ① · K-018 ① 은 6312a23 에 기록 · push 는 G′ 초록 조건이라 아직 안 함). S3 손 한 줄은 그대로 대기.
읽은지시서:   .Lumi_doc/supervisor/0354-order-g-again-under-load-then-turn-share-on-and-push.md · 19,267 B · sha256 1e9365c0ac934d0e63ea04b7bf9db92b8d0611a3c8b02fd5d2009e53373002ad
              ↳ 두 blob id: 도착 21085db 판 blob eb686486d92e69f545c024eb2f9f3456de4452a5 · 19,248 B · sha256 871573f97d0a0919c901d35c8a90eeb72b8aa4a810f174f2e6022b4bcd255e63 · 읽은시각 채운 842c243 판 blob 96af49ff11dce6fe672c22cec68ecce428860d96 · 19,267 B · sha256 1e9365c0ac934d0e63ea04b7bf9db92b8d0611a3c8b02fd5d2009e53373002ad(= 위 디스크 값 · 내가 읽은 판)
읽은스냅샷:   _comp-import/live-Lumi-v2.dc.html · 695,034 B · sha256 e96c83cb7663ebf6fb9d9cc72e23f9cf088bac9204deff500feaa20335ac4413(0353 과 바이트 동일) · 보조 v1 _comp-import/live-Yeona-Redesign.dc.html 456,850 B · sha256 14768c534b2266dd576baf97f96c23ad95c238349a3662e373501c1f840788a5
커밋직후:     보고 커밋 9750357(2026-10-13T16:01:25+09:00) 직후 단독 둘 — `node --test tools/bridge-round.test.mjs` **29/29 · exit 0** · `node --test tools/measure/0228-guard.test.mjs` **4/4 · exit 0**(원자료 `_workspace/0354/bridge-after-0355.txt` · `guard-after-0355.txt`). 커밋 전 `npm run report-check` exit 0(`_workspace/0354/report-check-before-0355.txt`).
---

# 보고 0355 — 0354: W1 · F · T1 닫힘 · 공유 결함 넷 고침(F5 · 대기실 키 원문 · 포커스 · 연타) · G′ 미달(S8 재발 · qa-gate 8) · push 0

## 0. 영수증 — `0354` 읽은시각(`842c243`) 이후 커밋 **11**

`git log --oneline 842c243..HEAD` = 11. 감독 `[doc]` 1(6312a23 · K-016/K-018 기록) · 작업 트랙 10(`[web]` 8 · `[tool]` 2). 시계 = 커밋 시계: 6312a23 09:26:03 → 0ab5214 14:32:32. 서버 · 엔진 · 콘텐츠 · i18n 키 · `api/` · `sql/` 0.

## 1. 행 표 — 해시 · qa 판정 파일

| 행 | 해시 | 꼬리 | 무엇 | qa 판정(출처) |
|---|---|---|---|---|
| K | 6312a23 | doc | K-016 ① 계측 0 · K-018 ① 켜서 내보냄(P ①~⑨ 초록 조건) | 원문 `_workspace/0354/kenny/answers.txt` |
| W1 | 4e3c452 · a4e76ed | web | v2 공유 카드 글꼴 되읽기 · 거절 목록 12 를 0352 qa 그대로 | VERIFIED · `_workspace/0354/W1/verdict.txt` · `verdict-a4e76ed.txt` |
| F | a0745e5 | web | KR `features.v2Share=true` | VERIFIED · `_workspace/0354/F/verdict.txt` — ★그러나 수락 칸이 F 전용 시험만 돌려 F5 를 못 봤다(§2-1) |
| F 위생 | b092093 | tool | `_workspace/0354/F` 증거 6 파일 추적 해제 | qa 불요(추적 해제만) |
| T1 | 163614d | tool | 매트릭스 「E 버킷 = 라이브 N 중 미구현 M · incoming K 는 밖」 줄 | VERIFIED · `_workspace/0354/T1/verdict.txt` |
| G′-1 | 342b469 | web | F5 기대값 = KR 설정 파일에서(true → [공유하기] · 아니면 []) | VERIFIED · `_workspace/0355/qa-dev/verdict.txt`(뮤테이션 넷 m0 · mA · mB · mC 대조군) |
| 주석 | f402ee5 | web | v2Share 「둘 다 false」 주석 두 곳 교정 | qa-dev gap 처리 · 실행 diff 0 |
| J1 | 1002e7d | web | 게스트 대기실 「합류 중」 줄 키 원문 → 최상위 상수를 함수로 | VERIFIED · `_workspace/0355/qa-fix/verdict.md` A(ko · vi · waiting=false · 부모 판 양성 대조) |
| A11Y | cfb95d8 | web | 키보드로 누른 뒤 포커스를 버튼으로 돌려줌 | 포커스 복귀 VERIFIED · ★연타 회귀 발견 → COOL · `_workspace/0355/qa-fix/verdict.md` B |
| COOL | 0ab5214 | web | 끝난 뒤 500 ms 누름 무시(`performance.now`) · v2ShareFlow F3 쿨다운 대기 · 백틱 주석 제거 | 7/8 · `_workspace/0355/qa-fix/B2-verdict.md` — 남은 1 칸 = 메인 수용(§4-2) |

## 2. 게이트 — G′ **미달**(@`0ab5214`)

원자료 `_workspace/0355/G2/`(meta · load · npm-test-1/2 · qa-gate · flow-qa · 각 `.exit`). 직렬 · 시작 14:43:00 · 끝 15:47:32 · 창 시작 · 끝 `git status --short` 0 · HEAD 시작 = 끝.

| 판 | 결과 | 시간 | 실패 이름 |
|---|---|---|---|
| `npm test` 1 | 2768 / 2767 / **1** · exit 1 | 1,208 s | `tools/suite-run.test.mjs:184` **S8** 「래퍼가 죽으면 30 s 안에 잠금 0 · 자식 PID 0」(59,355 ms) |
| `npm test` 2 | 2768 / 2768 / 0 · exit 0 | 1,171 s | — |
| `qa-gate` | **39 PASS · 1 FAIL · 8 WARN · 3 SKIP** · exit 1 | (tests 단계 1,134 s) | tests 2760/2768 · **fail 8** — 상세는 마지막 하나만 남음: `web/v2NameInputSize.test.js:179` N2 `page.goto: Timeout 15000ms`(domcontentloaded · 로컬 정적 서버) |
| flow-qa | 0 blocking · 0 warn · exit 0 | — | — |

### 2-1. 먼저 돈 G′(@`163614d` · `_workspace/0354/G2/`) — 결정론 빨강 1

두 판 모두 2764 / 2763 / 1(913 s · 976 s) · 같은 이름 `web/v2TodayFace.test.js` F5 「걸음 ④ 버튼 0」 ↔ 실제 `['공유하기']`. 원인 = F(a0745e5)가 오늘 ④ 에 버튼을 세웠는데 F 수락 칸이 `v2ShareButton` · `v2ShareFlow` 만 돌렸다(**관측 대상이 좁았다** · 내 칸). 같은 꼴 단언 전수 = F5 하나(궁합 V3 는 결정 위젯 버튼만 셈). ★이 두 판에서 0353 의 타임아웃 9 는 **0**.

### 2-2. 부하 원자료(ⓐ) — 네 시점 + flow 뒤

| 시점 | chrome.exe | node.exe | headless_shell | 옛 고아 PID 8 | 잠금 |
|---|---|---|---|---|---|
| 판 1 전 14:43 | 25 · 2,508 s | 4 · 65 s | 0 | 없음 | 없음 |
| 판 1 뒤 15:04 | **54** · 2,486 s | 12 · 93 s | 0 | 34840 = **msedge.exe**(PID 재사용 · 고아 아님) | 없음 |
| 판 2 뒤 15:24 | 18 · 2,783 s | 3 · 75 s | 0 | 없음 | 없음 |
| qa 뒤 15:45 | 43 · 3,187 s | 27 · 132 s | 0 | 32424 = **bash.exe**(PID 재사용) | 없음 |
| flow 뒤 15:47 | 38 · 3,221 s | 26 · 132 s | 0 | 없음 | 없음 |

- ★**S8 이 빨간 판 1 은 chrome.exe 가 54 로 판 전후 중 최대**였다(판 2 는 18 → 초록). 같은 HEAD · 같은 시험 목록에서 판 1 빨강 · 판 2 초록 = **부하 의존**(F4 의 「같은 세 파일」은 아니다 — 이번엔 S8 하나).
- ⚠️chrome.exe 는 누구 것인지 안 갈랐다(사용자 브라우저 · MCP 확장 · 시험 브라우저가 섞임). CPU 누계는 프로세스 수명이라 판 사이 **증분**으로 읽으면 안 된다(판 1 뒤 누계가 줄었다 = 죽은 프로세스 몫이 빠짐).
- ⚠️스냅숏의 「옛 고아」 열은 **PID 만** 본다 — 두 번 다른 이름이 같은 PID 를 재사용했다. 이 자는 이름도 같이 봐야 한다(§4-4).

### 2-3. 시간 상위 10(ⓒ · 최상위 시험 · ms)

판 1: P1 279,415 · RS0 199,127 · F0 194,221 · G1 193,720 · L2 189,344 · V0 169,327 · H0b 154,169 · P4 136,687 · RW5 125,566 · PA 121,975.
판 2: L2 296,636 · P1 213,014 · G1 139,267 · P4 129,750 · V0 125,547 · RW2 115,449 · P8 114,974 · F0 113,993 · P1(두 축) 113,210 · RW5 106,211.
⇒ 위는 전부 실렌더 · 뮤테이션 묶음이고 같은 시험이 판마다 1.5~2 배 흔들린다(F0 194 ↔ 114 s · RS0 199 s → 상위 10 밖). 판 전체 1,208 / 1,171 s 는 0353 의 1,452 s 와 0354 G2 의 913 / 976 s 사이 — **D4 새 시험 몫이 아니라 기계 부하 몫**으로 읽힌다(ⓑ 세 파일 개별 시간은 이 리포터 출력에서 파일 단위로 안 나온다 — 미측정).

### 2-4. qa-gate WARN 전부(ⓓ)

data-act keyboard 17 베이스라인 · ignore audit 전제 깨진 것 9 · TODO/FIXME 2 · display stub 15 · golden lint 123 FAIL-class / 55 WARN-class · dark cells 150 · **untagged commits 15**(이 웨이브 `[web]` 커밋이 꼬리표 목록 `[live]`/`[tool]`/`[doc]`/`[door]` 밖으로 세어진다) · request probe 미반영 1(RC8-3). SKIP 3 = eslint · tsc · php -l.

## 3. 다중 관점 qa(Kenny 지시 10-13 「단방향이 아니라 유형별 흐름 · UI · 개발」)

- **개발**(`_workspace/0355/qa-dev/`): 넷 다 verified — F5 뮤테이션 4 판 · 숨은 절대수 단언 = F5 하나 · push 범위 74 커밋 · 서버 · 엔진 diff 0 · 새 api/action 0 · 문 밖 변화 = KR v2 오늘 ④ 공유 버튼(+ v1 요일 라벨 이동 · 값 동일) · CSS = `public/assets/v2-today.css` 하나 · `must-revalidate` · 공유 카드 프라이버시(두 칸 · 자리표시 0 · gtag/dataLayer 0).
- **사용자 흐름 6 유형 + UI**(`_workspace/0355/qa-flow/verdict.md`): 처음 온 사람 · 단골(연타 · 뒤로/앞으로) · 궁합 · VN/꺼짐 · 무설치 게스트 · v1 딥링크 = **전부 PASS** · 탭바 겹침 0(430 · 360) · 터치 61 px · 앱 글꼴 · reduced-motion · 다크. FAIL 1 = 키보드 포커스 유실 → cfb95d8.
- **실브라우저 재검증**(`_workspace/0355/qa-fix/`): J1 verified · 포커스 복귀 verified · ★**연타 2 회 실행 회귀**(포커스를 돌려주자 쌓인 Enter 가 버튼에 닿음) → 0ab5214 → B2 7/8.

## 4. 감독 결정 항목 (문제 · 추천 · 예상 범위)

1. **G′ 미달 → push 근거 없음.** 같은 HEAD 에서 판 1 S8 빨강 · 판 2 초록 · qa-gate 안 fail 8. 추천: **(117) S8 을 「부하에서 30 s」 문제로 따로 연다** — 시험 쪽 한도가 부하에 민감한지(래퍼 감시 간격 2,000 ms × 조상 8 + 시험 대기) 아니면 실제로 잠금이 늦게 풀리는지 가르는 단독 부하 재현 1 회(전수와 겹치지 않게). 예상: 시험 한도 쪽 60%. 그동안 push 는 보류.
2. **COOL 남은 칸(Enter 3 회 · 400 ms 간격 → 2 회 실행) — 메인이 수용함.** 셋째 누름은 작업 끝 0.8 s 뒤 · 토스트를 본 뒤의 새 의도다. 「무시된 누름이 쿨다운을 늘린다」로 바꾸면 꾹 누르는 사람에게 버튼이 계속 죽는다. 「3 회 = 1 회」 기준은 메인이 qa 지시에 좁게 쓴 것(내 칸 결함). 감독이 다르게 보면 되돌리기 쉽다(상수 하나 · 시험 S9).
3. **qa-gate 가 FAIL 상세를 마지막 하나만 남긴다** — fail 8 중 7 의 이름을 잃었다(상위 조항: 요약이 원자료를 대신했다). 추천: `[tool]` qa-gate tests 단계가 `✖` 이름 전부를 찍게(번호 없이 이름만). 다시 돌려 이름을 얻는 것은 ⓕ 가 막아 안 했다.
4. **부하 스냅숏의 고아 열이 PID 만 본다** — 재사용 PID 둘이 「고아 있음」처럼 찍혔다. 추천: 이름 · 생성 시각을 같이 대조(이번 원자료는 이름을 찍어 둬서 가를 수 있었다).
5. **flow-qa 의 관측 창**(qa-dev gap): `SUBJECT_GRID` 의 `#/today` · `#/v2/today` · `#/v2/couple` 에 `meta` 가 없고 flow-qa 는 진입 직후만 봐서 걸음 ④/ⓒ 에 안 닿는다 · `SAFE_TAP` 에 「공유」가 있어 창을 넓히면 실제 내려받기를 일으킨다. 추천: 넓힐 때 둘을 같이(meta 허용 · 공유 탭 제외).
6. **궁합 ⓒ 공유 버튼은 실사용자 길이 0** — `#/v2/couple` 은 링크 0 인 문 뒤. a0745e5 커밋 문구 「궁합 ⓒ 문 열기」는 KR 실사용자에겐 오늘 ④ 만 연다. 0354 P ④ 의 「문 밖 = v2 오늘 공유 버튼」과는 맞다 — 문구만 부정확.
7. **untagged commits WARN 15** — 이 웨이브 `[web]` 8 이 꼬리표 목록 밖으로 세어진다. 꼬리표 규약(`[live]`/`[door]`)을 내가 안 따랐는지, 목록이 `[web]` 을 몰라서인지 감독 판단.
8. **W2(4c 검색 칸 글꼴)는 「P 뒤」라 하지 않았다.**

## 5. 예상 대조 (0354 §7)

| # | 예상 | 실제 |
|---|---|---|
| F1 | K-016 = ① 70% | ① — 맞음 |
| F2 | K-018 = ① 65% | ① — 맞음 |
| F3 | W1 이 12 중 12 80% | 12/12(W1 verdict) — 맞음 |
| F4 | G′ 두 판 fail 0 60% · 600~900 s 60% | **틀림** — 첫 G′ 는 F5 결정론 1 · 둘째 G′ 는 S8 1 · 0 · 시간 913~1,208 s |
| F5 | 판 전 chrome 남은 것 ≥ 1 이 판 시간과 같이 움직인다 40% | 반쯤 — S8 빨강 판 뒤 chrome 54(최대) · 판 2 뒤 18 · 소유자 안 가름 |
| F6 | W2 = Arial 70% | 안 함(P 뒤) |
| F7 | 이 보고 커밋 전 report-check exit 0 75% | 아래 머리 `커밋직후:` 에 적는다 |

## 6. 위생

- 동시 에이전트 ≤ 2 · 전수와 qa 에이전트는 겹치지 않게(qa 둘 → 재검증 → G′ 순서). qa 에이전트 서버는 각자 PID 트리만 종료 · 포트 해제 확인(`server-cleanup-*.txt`).
- 서브 에이전트 둘이 셸 히어독에 저장소 경로 글자를 넣다가 deny-guard 에 막혔다(우회 0) — qa-dev 평결은 메인이 Write 로 옮겨 적음.
- 메인 위반 1: f402ee5 가 `v2-share-button.js` 주석에 백틱을 넣었다(파일 머리말 금지) → 0ab5214 에서 제거.
- 메모리 1: 「플래그 켜기는 전수 시험이 수락 칸」.

## 7. 못 본 것

- qa-gate fail 8 중 7 의 이름(§4-3).
- S8 빨강의 원인(시험 한도 vs 실제 늦은 해제) — 미측정.
- chrome.exe 소유자 · 판별 CPU 증분.
- ⓑ 세 파일 개별 시간(리포터가 파일 단위로 안 냄).
- 실기기 iOS/Android 공유 시트 · Safari 포커스 · 스크린리더 · 실 GA4 전송 · VN 카드 렌더(꺼짐).
- J1 같은 꼴 스캐너는 휴리스틱 토크나이저(알려진 양성 1/1 · web 128 파일 · 문자열 연결 꼴은 안 봄).

## 8. 수 (`README §10-f`)

받은 커밋 11(작업 10 + 감독 1) · 이 보고 커밋 1 · `[web]` 8 · `[tool]` 2 · qa 판정 7(VERIFIED 5 · 회귀 발견 1 · 7/8 1) · `npm test` 4 판(@163614d 2764/2763/1 × 2 · @0ab5214 2768/2767/1 · 2768/2768/0) · qa-gate 1 판(39/1/8/3) · flow-qa 1 판 0 · push 0.
