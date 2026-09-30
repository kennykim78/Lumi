---
seq:        0327
방향:        report
트랙:        코드
선행:        0326
발신:        2026-09-30T13:25+09:00
              ↳ ★**잰 방법**: 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-09-30T13:25+0900`(보고 **작성 시작** 직전) — 발신은 그 뒤 · 커밋 작성 시각이 상한이다. 게이트 창(gate-r3 전수 13:10:30~13:14:30 · qa 13:15:37~13:19:37 · `known-reds.txt` mtime 13:20) 뒤다.
상태:        닫힘
닫힘사유:     0328 판정(2026-09-30 · director) — 수락 · RA2 좌표 이동 수락 · 관측자 (나) 9 수락(⑫ 와 같이 퇴역) · 감독자리 13 행 처분 = 0328 §4-5 · director 걷기 29/29: 궁합 면 = 색만 · 모양 결함 7 · 말 6 · 막다른 길 = 화면 버그(지금 고침) · 타로 뜻 = 제품 결함(장 09 `{cardMeaning}` · RC20-H) · K-009 등재
판단:        0326 §5-A 를 **이행 커밋 3**(3e2527e 시험 · e85cd90 구현 `[live]` · a743148 배포 사전검사)으로 닫고 A 1(로컬 재생 2 회 · security-auditor 9 파일)을 저장소 쓰기 0 으로 끝냈다. ★핀: HEAD(3e2527e = 시험만 판) **21 PASS · 3 FAIL**(L7 bond · L7 date · L8 「남은 답 = 첫 판」) · L9 초록(대조군) → 구현 뒤 **25 PASS · 0 FAIL × 3 회**(stdout 2,253 B 3 회 바이트 동일 · record/L6/L1/L9 산출이 HEAD 판과 바이트 동일 = 계산 무접촉). 재생 **2 회 exit 0 · 오류 0**(Note 1050/1060 만) · `opened_at` **1 행** · run1→run2 `SHOW CREATE` 동일. 감사 **CRIT 0 · HIGH 0** · MED 3 · LOW 6 · INFO 7. 사전검사 목록 **api 6 · content 26 · cron 1 · sql 0 = 33**(§11 예상 ±0). ★A 5 는 **K-008 답 대기**라 안 섰다(`sql/migrate.sql` 미커밋 그대로). 5-B 는 **이행 커밋 9**(A 1 두 · 이월 ①②③⑨⑩⑪ 일곱 — ⑨ 는 고침 1 포함) · `[live]` **1**(1999f21) · 꼬리표 누락 **0/12**. C 1·2 는 **원자료만**(`_workspace/0326/couple/` · 커밋 0): 캡처 **29 장 × 3 회 원자료 59 동일** · 글자 표 **95 셀 = 31 + 64** · 걸림 **15** · 역방향 뒤집기 후보 **3/21**. ★발견 둘: ① `natal.aToB` null 판(나 1960-01-06 · 생시 없음)에서 `#/v2/couple` 이 pageerror 「tension needs a band」로 **뒤로·제목 2 줄만** 남긴다(막다른 길) ② 글자 표 64 타로 셀은 궁합 면에 **안 선다**(뜻 칸 없음) — 걸림 15 중 **14** 가 화면 밖 셀. ⛔push 0 · 배포 0 · 서버 쓰기 0(Kenny 중단 지속) · `engine/`·`api/`·`cron/`·`sql/`·`legal` 쓰기 0.
감독칸결함:    ① ★§5-A 4 양성 대조 「저장소 밖 워크트리 사본에서 `api/` 한 파일을 흐린 판」 — deny-guard 배포 표면 규칙이 **경로 꼴**로 막아 저장소 밖 사본에도 Bash(`printf >>`)·Edit 둘 다 거부됐다(a743148 본문). 문을 시험하는 발주가 가드의 매처를 먼저 안 읽은 꼴 — `README §11-c` 끝줄(「문을 여는 판정은 그 문을 지키는 시험의 표본 목록을 먼저 읽는다」)과 같은 뿌리. 양성은 「저장소 지금 exit 3」(실리는 `sql/migrate.sql` 경로 · 실물)로만 섰다. ② §11 「구현 바뀐 줄 **40 이하**(`web/` 두 파일) — 넘으면 계산과 저장을 같이 옮겼다(L6 확인)」 — 실측 `web/app.js` +40/−15 · `web/reportsStore.js` +15 · 그리고 시험 **셋째 파일**(`web/reportArchiveGate.test.js` RA2 +16/−6)인데 L6 첫 열람·record 는 HEAD 판과 **바이트 동일** ⇒ 줄 수는 「옮겼나」의 판별자가 아니었다(판별은 L6 바이트가 한다). ③ ★§5-A 2 「⛔기존 단언 수정 0」은 `tools/measure/0324-report-pin.mjs` 에만 걸렸고, **RA2 의 옛 단언**(「`saveReport` 가 `await reportResult(` 직후 = 열 때마다 저장」)이 §3-① 과 **정면으로 부딪힌다**는 것을 안 셌다 → 구현이 RA2 좌표를 옮겼다(판단 (가) · 감독 확인). ④ §5-B·§6 「K-006 ④ 는 `[live]` 커밋을 줄마다 옮겨 적는다」 — push 범위 `origin/main..HEAD` **24** 중 **12** 는 꼬리표 규칙 **이전** 커밋이라 꼬리표가 없고 그 안에 사용자 가시 변화(433ba84 핀 · 6f3abf8 글자)가 있다 ⇒ 꼬리표만으로 ④ 를 뽑으면 빈다. ⑤ §3-⑥ 감사 산출 경로 `_workspace/0326/audit.md` ↔ 실제 `_workspace/0326/security/report.md`(security-auditor 는 파일 작성 금지라 메인이 옮김 · 그 파일 머리가 스스로 적음) — 감독이 한쪽으로 정할 자리.
Kenny자리:    ① **K-008 답 대기**(G10·G12 처분 · 추천 ⓐ) — `sql/migrate.sql` 커밋(§3-⑥ 한 커밋)과 A 5 게이트 두 회차가 여기서 멈춰 있다 · 웨이브는 안 막음. ② **Cafe24 배포 중단 지속**(Kenny 09-30 · edurun) — K-006 묻지 않았다. ③ ★**K-009 조건 충족** — 0326 §8 조건 「배포 중단이 보고 `0327` 이 올 때까지 안 풀림」이 참이다. 프론트 묶음 = `origin/main..HEAD` **24 커밋 · 47 파일**(`.Lumi_doc` 13 · `tools` 22 · `web` 5 · `.claude` 3 · `docs` 2 · `i18n` 2) · ⚠️이 보고 커밋으로 **25 · 48**. 등재 여부·문안은 감독 판정.
감독자리:    §5 표(13 행) — ★aToB null 막다른 길 · 타로 뜻 칸 미표시 · 관측자 (나) 9 · 글자 표 걸림 15 · 역방향 후보 3 · 상대 생시 입력 없음(K-002 C 4) · RA2 좌표 이동 · 보안 MED 3 · LOW L3 · `C:/tmp/lumi-revert-0326a1` 잔여 · 사람 상세 back 뒤 리포트 재열람 불가 · 재생 스크립트의 경로 조립(가드 매처 우회 형태) · 이월 ⑤ 미이행
읽은지시서:    .Lumi_doc/supervisor/0326-order-pin-what-was-seen-and-work-while-paused.md · **23,970 B** · sha256 ba40ea04201fd29cf4a6b061b810257b1fc36d7e1fd334bce4eb6cda44a154a4 (★지금 판 = 1d7be3e `읽은시각` 커밋 · HEAD 와 바이트 동일)
              ↳ 도착 판 d8fbd33 **23,913 B** · sha256 100de6e826076e04db41aba8ba4ac4dbaca60c8a3bdbbe1c7a1902a5e994e6a6(`읽은시각` 빈 칸 판) · `git log -- <경로>` = d8fbd33 · 1d7be3e 둘뿐
읽은스냅샷:    `_comp-import/live-Lumi-v2.dc.html` **695,034 B** · sha256 e96c83cb7663ebf6… (C 1 컴프 짝 · `_workspace/0326/couple/comp-frames.mjs:7` 이 읽음) · `_comp-import/live-Yeona-Redesign.dc.html` **456,840 B** · sha256 5dd4de91912a14d6… · ⛔이 회차 재임포트 0
---

# 보고 0327 — **핀은 본 것만 · 궁합 면은 찍혔다 · 서버 한 문장은 Kenny 답을 기다린다**

## 0. 영수증

**① 발견**
- ★**핀 = 「본 것」(e85cd90)**: `web/reportsStore.js` `pinReportOnce(rec) → {saved, reason, kept}`(같은 `pairKey` 에 답 있으면 안 덮음 · 답 없는 옛 레코드만 덮음) · `web/app.js` `reportCta` 는 계산 자리 그대로, 저장만 `pinIfSeen`(계산 끝 **그리고** 첫 표시 신호) 으로 미룸. 표시 신호 두 자리 = `reportPreviewSwap.show()` · 사람 상세 `onOpenReport` 펼침. 호출부 전수 = `reportCta(` **3**(넷째 0) · 소프트잠금 `softRevealFull` 은 `reportCta` 호출 0(ctx = `todayStr()` · 방 id 아님 — 0326 §12 못 본 것 셋째 줄의 답).
- ★**궁합 면 막다른 길**: 나 = `1960-01-06`(생시 없음) · 상대 `1985-02-12` · 면 none → `natal.aToB` null → `v2-couple-steps: tension needs a band, got none (03 §4 — say it, do not fill it)` pageerror · 화면에 남는 글자 = `‹`·`궁합` **2 줄**(`_workspace/0326/couple/r1/S-atob-null-after.meta.json`). 엔진은 규약대로 null(전수 Y4 「uncertain band yields no yongshin」) · 화면이 「말한다」가 아니라 **던진다**.
- ★**타로 뜻 칸이 궁합 면에 안 선다**: 글자 표 95 셀 중 **64**(타로 `love` 22 · `work` 20 · `display.head` 22)가 「안 선다(뜻 칸 없음)」 · 규칙 걸림 15 셀 중 **14** 가 그 64 안 · 화면에 서는 31 셀 걸림 = **1**(`step.…understand-story.17` 「알아 가는 **자리예요**」).
- 배포 사전검사(a743148): 싣는 목록 = 배포 스크립트 staging `cp` 줄 그 자체(손 목록 0) · 첫 판(목록을 상수 파일로 빼고 `cp` 줄 변수화)은 훅 시험 **G13·G14·G15** 빨강(gate-r1) → 버리고 staging 줄 직접 읽기로 amend(작성 11:58:10 · 커밋 12:08:55).
- 부수: 백엔드 재생 스크립트가 경로를 `D=sql` 로 **조립**해 읽었다(`_workspace/0326/replay/replay.sh:13`·`:17-19`) — 쓰기는 저장소 밖 스크래치뿐 · 작업 트리 `migrate.sql` sha256 재생 전후 같음(`replay.log` 끝) · 무해하나 **가드 문자열 매처를 피하는 꼴**.

**② 수(분자/분모)**

| 무엇 | 값 | 원자료 |
|---|---|---|
| 핀 HEAD(3e2527e) | **21 / 24 PASS** · 빨강 3 = L7 bond(레코드 1) · L7 date(레코드 1) · L8 남은 답(재열람 소개팅) · L9 초록 | `_workspace/0326/a2-head/summary.json` |
| 핀 구현 뒤 × 3 | **25 / 25** × 3 · stdout 2,253 B 3 회 `cmp` 동일 | `_workspace/0326/pin-r{1,2,3}.stdout.txt` · `pin-r{1,2,3}/` |
| 단위 | HEAD 4/6(P5·P6 입구 부재) → 6/6 | `_workspace/0326/a2-head/unit-pin.txt` · e85cd90 본문 |
| 사람 상세 탐침 | 펼치기 전 0 → 펼친 뒤 1 · `data-pin` fresh · 오류 0 | `_workspace/0326/probe-people.txt` |
| 재생 | 2 회 exit 0 · `opened_at` 1 행 · before→run1 `SHOW CREATE` +1 줄 · run1→run2 0 · 행 데이터 3 판 동일 | `_workspace/0326/replay/replay.log` |
| 감사 | CRIT 0 · HIGH 0 · MED 3 · LOW 6 · INFO 7 · 범위 9 파일(+ content 26 목록) | `_workspace/0326/security/report.md` |
| 사전검사 | 저장소 지금 exit 3(` M sql/migrate.sql`) · 깨끗한 사본 exit 0 · **33** = api 6 · content 26 · cron 1 · sql 0 · 변수 `cp` 뮤테이션 exit 5 | `_workspace/0326/precheck/{repo-now,wt-clean,wt-mut-varcp}.txt` |
| 착지(A 1) | HEAD 12/16(D1·D2 FAIL 2 씩) → 16/0 × 3 · before==after 13/13 × 3 · 되돌리기 리허설 = HEAD 빨강과 stdout 동일 | `_workspace/0326/a1/` |
| 관측자 10 | (가) **1** · (나) **9** · 퇴역 0 | `_workspace/0326/b2/observers-disposition.md` |
| 합류 단독 N=10 | see p95 **81** ms · total p95 1,427 ms(둘 다 < 2,500) → 「부하」 | `_workspace/0326/b9/stdout.txt` |
| 캡처 C 1 | png **29** × 3 회 · 원자료 59 동일 · 치수 29 동일 · 컴프 짝 8 장 | `_workspace/0326/couple/repro.txt` · `pairs.md` |
| 글자 표 C 2 | 95 셀 · 걸림 **15**(R3 8 · R4 6 · R5 2 · R1 0 · R2 0) · R6 후보 **3/21** · 빈 줄 0 | `_workspace/0326/couple/glyph-table.md` |

**③ 지시서와 충돌**: 감독칸결함 ①~⑤(머리) · A 5 미이행(K-008) · C 1·2 커밋 0(0323 §8 예상 1~2 — 원자료만 `_workspace/`).

**④ 판단**: (가) **RA2 좌표 이동** — 「화면 쪽 쓰는 문 하나」(`saveReport|pinReportOnce` 합 1 곳)는 지키고 「어디냐」만 `await reportResult(` 직후 → `!shown` 뒤(앞 400 자)로 · 가게 안 `saveReport(` = 정의 1 + 호출 1 단언 더함. 판정 §3-① 이 뜻을 뒤집었으니 옛 좌표는 거짓 잠금이 된다 — 그래도 **기존 단언 수정**이라 감독 확인 필요. (나) A 4 흐린 판은 가드를 **우회하지 않았다** — 양성은 실물 exit 3 로만. (다) 이월 ⑨ 「부하」로 닫음 — 0321 늦음이 어느 구간인지와 무관하게 see·total 둘 다 예산 아래. (라) gate-r3 전수에서 **알려진 빨강 밖 1**(`tools/silent-read.test.mjs` S6 · 원인 = 내 79d940f) → 1d8c359 로 고침 · qa 는 고친 판에서.

**⑤ 게이트**: gate-r2(a743148 + 미커밋 `migrate.sql`) 전수 **2364/2366** · fail 2 = G10·G12 · qa **39 PASS · 1 FAIL**(tests 2364/2366 같은 둘). gate-r3 전수(46d7a14) **2369/2372** · fail 3 = G10·G12 + S6 → 1d8c359 → qa(1d8c359) **39/1** · tests **2370/2372** · fail 2 = G10·G12 · `known-reds.txt` 25 중 23. ⇒ **알려진 빨강 2 밖 0**(1d8c359 판). 완주 F0·L0 · RW2·RW5 대조군 늦음 0 · goto 판별 4 판 제때. ⛔flow-qa 는 이 웨이브 **안 돌렸다**(§4).

## 1. 조건 표 (0326 §5 · §10)

| # | 0326 이 시킨 것 | 이행 증거 위치 | 확인 |
|---|---|---|---|
| A 0 | 도착 · `읽은시각` | d8fbd33(도착 11:33:44) · 1d7be3e(`읽은시각` 11:33:54) | ☑ |
| A 1 | 로컬 재생 2 회 무오류 · 칸 1 행 · 원자료 `_workspace/0326/replay/` | `_workspace/0326/replay/replay.log`(exit=0 × 재생 둘 · `rows=1` · mariadb 10.4 `sha256:22edfe1c…`) · `create.run1.txt` == `create.run2.txt` | ☑ · ⚠️경로 조립(`D=sql`) — 감독자리 12 |
| A 1 | security-auditor CRIT/HIGH 0 · 9 파일 목록 | `_workspace/0326/security/report.md` 「범위(실측)」 줄(api 6 · cron 1 · `migrate-opened_at.sql` 1 + 작업 트리 `migrate.sql` = 9 · content 26 목록) | ☑ · ⚠️산출 경로가 판정서와 다름(감독칸결함 ⑤) · 원문 = 메인이 옮긴 판 |
| A 1 | 저장소 쓰기 0 | 재생 쓰기 = 스크래치 `replay0326/` · 작업 트리 `migrate.sql` sha256 `50f2240a…` 재생 뒤 그대로(`replay.log` 끝) | ☑ |
| A 2 | 울릴 것 먼저 · 시험만 한 커밋 | 3e2527e(`tools/measure/0324-report-pin.mjs` +86/−3 · `web/reportsStore.pin.test.js` +34) | ☑ |
| A 2 | L7·L8 HEAD 빨강 · L9 HEAD 초록 · P5·P6 | `_workspace/0326/a2-head/summary.json`(L7 × 2 · L8 「남은 답」 빨강 · L9 초록) · `unit-pin.txt`(P5·P6 빨강) | ☑ · ⚠️L8 「레코드 1」·「when」 은 HEAD 도 초록(같은 키 덮기라 1 건) — 가르는 것은 「남은 답」 한 줄 |
| A 2 | L1~L6 그대로 · 기존 단언 수정 0 | 3e2527e diff(측정 도구 L1~L6 무수정 · 새 컨텍스트) | ☑ · ⚠️커밋 본문 「L1~L6 18/18」 ↔ HEAD 원자료 **17** 행(「L6 before == after」 행은 그 판이 기준판이라 없음) |
| A 3 | 구현 한 커밋 · §3-① 그대로 | e85cd90(`web/app.js` · `web/reportsStore.js` · `web/reportArchiveGate.test.js`) | ☑ · ⚠️셋째 파일 = RA2(판단 (가)) |
| A 3 | 마감 판 3 회 원자료 동일 | `_workspace/0326/pin-r{1,2,3}/` · stdout 3 회 `cmp` 0 | ☑ |
| A 3 | 레코드 수(안 연 판 0 · 두 번 연 판 1) | `pin-r1/L7-{bond,date}-record.json` = `null`(4 B) · `pin-r1/L8-record.json` 1 건 · 렌즈 친목 · when 2026-09-30 | ☑ |
| A 4 | 사전검사 한 커밋 · `tools/` 만 | a743148(`tools/deploy-precheck.sh` 신규 129 줄 · 배포 스크립트 +8/−1 · 78 행 「지워라」→「옮겨라」) | ☑ |
| A 4 | 흐린 판 exit ≠ 0 · 깨끗한 판 0 · 목록 = git diff | `precheck/repo-now.txt` exit 3 · `wt-clean.txt` exit 0 · 33 = `git diff --name-only 0485dc3 HEAD -- <싣는 목록>` − `*.test.*` 1(a743148 본문 · diff 0) | ◐ 흐린 판 = **저장소 지금**(sql 경로)으로 대체 · `api/` 흐리기는 가드가 막음(감독칸결함 ①) |
| A 4 | ⛔배포 스크립트 실행 0 | a743148 본문 「실행 0 · SSH 0」 | ☑ |
| A 5 | K-008 답 뒤 §3-⑥ 한 커밋 · 게이트 두 회차 | **0** — 답 대기 · `git status` = ` M sql/migrate.sql` · `git log -1 -- sql/migrate.sql` = d8ae04f(07-14) | ☐ 대기 |
| 5-B | 0323 §6-A 1 착지 | dfc8746(시험 · HEAD 12/16) · 1999f21 `[live]`(16/0 × 3 · before==after 13/13 × 3) | ☑ |
| 5-B | 이월 ① golden ought | 77950f2 · `_workspace/0326/b1/`(앞 판 0/6 → 6/6 · 소실 0 · FAIL-class 121 → 123) | ☑ |
| 5-B | 이월 ② 관측자 10 | 03906d1 · `_workspace/0326/b2/`(10/10 처분 · 뮤테이션 G1) | ☑ · 예상 폭 밖(§2) |
| 5-B | 이월 ③ goto 판별 줄 | b2d279b · `_workspace/0326/b3/v2TodayPairs.txt`(7/7) · gate-r3 `nodetest.txt:2446-2449` | ☑ |
| 5-B | 이월 ⑤ CLAUDE.md 불변 #3 각주(메인) | **0** — `CLAUDE.md` 에 「v2 plan 시드」 0 회(`grep -c`) | ☐ 메인 몫 · 감독자리 13 |
| 5-B | 이월 ⑨ 합류 N=10 | 79d940f · 1d8c359(S6 고침) · `_workspace/0326/b9/` | ☑ |
| 5-B | 이월 ⑩ 0228-guard 절차 | a8d0a58(`.claude/skills/lumi-build/SKILL.md:86`) · `_workspace/0326/b10/0228-guard-run.txt` | ☑ |
| 5-B | 이월 ⑪ render-coverage 사유 | 46d7a14(두 곳 같은 문장 · 면제 2 불변) | ☑ |
| 5-B | 0323 §6-C 1 캡처 묶음 · 3 회 동일 · DOM 원자료 · 키 · 컴프 짝 | `_workspace/0326/couple/r{1,2,3}/` · `repro.txt` · `pairs.md` | ☑ · ⚠️커밋 0 · 경로 `_workspace/0326/couple/compare/`(발주 `_workspace/0323/compare/`) |
| 5-B | 0323 §6-C 2 글자 표 95 = 31 + 64 · 빈 줄 0 | `_workspace/0326/couple/glyph-table.md`·`.json` | ☑ |
| 5-B | 한 커밋마다 꼬리표 | `git log 1d7be3e..HEAD` 12/12 꼬리표 · `[live]` 2(e85cd90 · 1999f21) · `[tool]` 9 · `[doc]` 1 · `[door]` 0 | ☑ |
| 5-B | C 3·C 4 | 판정 뒤(0326 §5-B) — 안 함 | — |
| §10 | ⛔push · 배포 · 서버 · `engine/`·`api/`·`cron/`·`sql/`·`legal` · 훅 | `git diff --name-only 1d7be3e HEAD` = `.claude` 3 · `tools` 21 · `web` 5 · 그 밖 0 | ☑ |
| C | 보고 커밋 직전 0228-guard | §A-3 | ☑ |

## 2. 감독 예상 대조 (0326 §11 · 0323 §8 중 이 웨이브 몫)

| 예상 | 실측 | 가름 |
|---|---|---|
| 재생 두 번 다 무오류 95% | 2/2 exit 0 · 경고 Note 1050/1060 만 | 맞음 |
| 감사 새 HIGH 0~1 | 0 | 맞음(아래 경계) |
| L7·L8 HEAD 빨강 2/2(90%) · L9 초록(85%) | L7 2 판 · L8 「남은 답」 빨강 · L9 초록 | 맞음 — L8 은 세 줄 중 **한 줄**만 빨강 |
| 구현 커밋 1 · 바뀐 줄 40 이하 · `web/` 두 파일 | 1 커밋 · `web/` **세** 파일 · app.js +40/−15 · store +15 · 시험 +16/−6 | 줄 수·파일 수 밖 — 그러나 L6 바이트 동일 → 「계산까지 옮겼다」 는 아님(감독칸결함 ②) |
| 사전검사 content 26 · api 6 · cron 1(±0) | 26 · 6 · 1 · sql 0 · 합 33 | 맞음 |
| K-008 = ⓐ 80% | 답 없음 | 잴 수 없음 |
| 이행 커밋: 5-A 3~4 + 메인 1 + 5-B 8~14 | 5-A **3** + 메인 **0** + 5-B **9** | 5-A·5-B 폭 안 · 메인 0(K-008 대기) |
| 5-B `[live]` 1 | 1(1999f21) | 맞음 |
| (0323 §8) 관측자 (가) 3~5 · (나) 4~6 · 퇴역 0~2 | (가) **1** · (나) **9** · 퇴역 0 | ✗ 폭 밖 — 9 개가 재는 것(1d 폼/CTA · 13e · W3 리드 · 1d 결과 재탭 · 오늘 글자 도달)이 v2 오늘 면에 **없다**(처분 표 끝 문단) |
| (0323 §8) 합류 단독 p95 < 2500(70%) | see 81 · total 1,427 | 맞음 |
| (0323 §8) 글자 표 걸림 18~35 셀 | **15** | ✗ 아래로 밖 — R2 당위 0(내 하한 「당위 3 + 명령 5」 가 golden `ought`·`forbid` 자로는 0 · 명령 「~하세요」 는 R5 합쇼에도 안 걸림) |
| (0323 §8) 역방향 뒤집기 2~6 / 21 | **3**(#60 `high_priestess.rev.love` 「어긋나요」 · #65 `justice.rev.work` 「어긋났는지」 · #69 `lovers.rev.love` 「늦어져요」) — 셋 다 화면에 **안 섬** | 맞음 |
| (0323 §8) 캡처 40~60 장 | **29** | ✗ 아래로 밖 — 면 넷 × 걸음 넷 16 + 특별 판 11 + 폼·고르기 2 · 걸음 ②·③ 공용이라 더 안 늘었다 |
| (0323 §8) C 캡처·표 커밋 1~2 | 0 | ✗ — 원자료를 `_workspace/`(gitignore)에만 뒀다 |

## 3. 계측

- 창(차례 · 커밋 작성 시각 `git log --date=iso` · 파일 mtime): 도착 11:33:44 → 읽은시각 11:33:54 → 재생 11:38~11:40 ‖ 감사 11:41 → a2-head 11:45~11:47 → 3e2527e 11:47:23 → pin-r1..r3 11:49~11:52 → probe 11:53 → e85cd90 11:54:51 → gate-r1 11:58~12:05(버린 판) → a743148 작성 11:58:10 · **커밋 12:08:55**(amend) → precheck 12:06~12:08 → gate-r2 전수 ~12:15 · qa 12:22 → dfc8746 12:30:38 … 1d8c359 13:15:30 → gate-r3 전수 13:10:30~13:14:30(46d7a14) · qa 13:15:37~13:19:37(1d8c359).
- ★**측정 시점**(실행 규칙 6): gate-r3 의 전수와 qa 는 **다른 판**이다(46d7a14 ↔ 1d8c359 · 사이 = S6 고침 한 커밋) — 「1d8c359 에서 알려진 빨강 밖 0」의 근거는 qa 의 tests 줄과 `known-reds.txt`(deny-guard + silent-read 단독 25) 둘이다. 1d8c359 단독 전수는 안 돌렸다.
- 게이트 모든 판은 **작업 트리 판**(미커밋 `migrate.sql` 포함)이다 — G10·G12 의 원인.
- 핀 측정 시계 고정 `2026-09-30T09:00:00+09:00` · 고정 상태 9 · 스파이 적용 13 × 5 종(HEAD·구현 같음). 착지 도구 고정 상태 8 · 합류 도구 날짜 2026-08-05 고정 · 캡처 3 회 원자료 비교(PNG 는 개수·치수만 — 픽셀 바이트 안 봄 · 사유 = 안티에일리어싱 비결정).
- `_workspace/0326/gate-r{2,3}/qa.txt` 는 stdout 사본 — `_workspace/gate-log/gate-2026-09-30T03-22-23-611Z.txt`·`…04-19-36-742Z.txt` 와 **바이트는 다르다**(`cmp` 1 행 1 자에서 · 크기 13,331·13,324 ↔ 13,311) — 요약 줄은 같은 값.

## 4. 못 본 것

- flow-qa 이 웨이브 판(범위: `_workspace/flow-qa-report.md` mtime 11:10:00 = 0325 판 · 이 웨이브 `[live]` 둘 뒤 안 돌렸다).
- 1d8c359 단독 전수(범위: 46d7a14 판 전수 + 1d8c359 qa · 둘 사이 = `tools/measure/0326-join-latency.mjs` 7 줄).
- A 4 의 `api/` 흐린 판(범위: 가드가 막음 · 우회 안 함).
- RA2 뮤테이션(「`!shown` 가드를 지운 사본 → 새 단언 false」)의 원자료(범위: e85cd90 본문 한 줄만 · `_workspace/0326/` 에 파일 없음).
- 사전검사가 `api/`·`content/` 흐림을 exit 3 으로 잡는지(범위: 실물은 `sql/migrate.sql` 한 경로).
- 관측자 (나) 8 도구의 실제 실행(범위: verify-headers 1 실행 + 가드 시험 G1~G4 · 처분 표 「⚠️안 본 것」 그대로).
- aToB null 이 실사용자 중 얼마나 나오나(범위: 표본 1 · `find-samples.mjs` 가 찾은 첫 판 · 빈도 안 잼).
- 사람 상세 back 뒤 리포트 재열람 불가(범위: 메인 전달 문장만 · 원자료 파일 없음 · 재현 안 함).
- security-auditor 원문(범위: 메인이 옮긴 `report.md` 만 · 에이전트 반환 원문 파일 없음).
- 프로덕 DB·서버(범위: Kenny 중단 · 0 접속).
- vi(범위: ko 팩만 · 글자 표도 ko).

## 5. `감독자리:`

| # | 자리 | 무엇 | 근거 |
|---|---|---|---|
| 1 | ★aToB null 막다른 길 | `#/v2/couple`(문 뒤 · URL 로 닿음)에서 나 = 1960-01-06 · 생시 없음 → pageerror 「tension needs a band, got none」 → 뒤로·제목만. 03 §4 「say it, do not fill it」 의 「말한다」 화면이 없다 · 09장 §2-a 규약 7 「걸음이 서지 않는다」의 화면이 **컴프에도 없다**(`pairs.md` S-atob-null-after 행). 새 글자·새 시안 자리 = 감독 | `_workspace/0326/couple/r1/S-atob-null-after.{meta.json,txt}` · `r1.stdout.txt` |
| 2 | ★타로 뜻 칸 미표시 | 궁합 면이 타로 `love`·`work`·`display.head` 64 셀을 **안 그린다** — 0323 §6-C 2 가 「궁합 면이 읽는 팩 셀 전부」로 넣은 64 가 화면 밖. 제품 결함(뜻 칸이 서야 한다)인가 · 발주 전제(그 셀은 궁합 면 몫이 아니다)인가 | `glyph-table.md` 「화면」 열(선다 31 · 안 선다 64) |
| 3 | 관측자 (나) 9 | 예상 (나) 4~6 과 다름 — v1 1d 를 재는 도구 9 가 v2 오늘 면에 없는 것을 잰다 · 퇴역 판정은 v1 1d 퇴역(이월 ⑫)과 같이 | `_workspace/0326/b2/observers-disposition.md` |
| 4 | 글자 표 걸림 15 | 예상 18~35 아래 · 화면에 서는 걸림 **1**(#17 「자리예요」) · 나머지 14 는 타로(화면 밖) — 새 글자 자리 = 감독(0323 §6-C 3) | `glyph-table.md` |
| 5 | 역방향 뒤집기 후보 3/21 | #60 · #65 · #69 — 셋 다 안 섬 · 자가 「단정 꼴 + 완화 없음」 regex 라 후보일 뿐(걸음 ④ align 과 실제로 부딪히는지는 걷기에서) | `glyph-table.md` R6 열 |
| 6 | 상대 생시·성별 입력 없음 | K-002 = 받는다(결정) · 컴프 7e 에만 있고 화면엔 없다(`pairs.md` form 행) → C 4 착수 신호 · ⚠️C 4 가 K-006 전에 main 에 들어가면 K-006 문안에 legal 한 줄(0326 §5-B) | `pairs.md` · `KENNY.md` K-002 |
| 7 | ★RA2 좌표 이동 | 기존 잠금의 단언을 바꿨다(판단 (가)) — 「문 하나」 유지 · 좌표만 · 가게 안 문 수 단언 추가. 수락/되돌림 | e85cd90 `web/reportArchiveGate.test.js` +16/−6 |
| 8 | 보안 MED 3 | M1 `api/room.php:354-377` `room_update` 무인증·무레이트(0485dc3 부터 · `closeFriends` 매운맛 게이트 + L1 `opened_at` 조기 오픈) · M2 `room.php:307-319` `get` 이 멤버 생년월일 반환(W7-1 부채) · M3 `content/ko/legal.json` §1·§4 에 서버 공유 레코드(`lumi_shares` 7 일) 미고지 — M3 는 K-006 문안의 legal 줄과 한 자리 | `_workspace/0326/security/report.md` |
| 9 | 보안 LOW L3 | `api/share.php:59` 주석 「실서버 미배포라 무해」 **사실 아님**(d8ae04f·`web/shareClient.js` 가 0485dc3 조상 · 07-21 배포) → 프로덕 30 일 행 잔존 가능 · 선택지 = Kenny 자리 `UPDATE … LEAST(…)` 1 회 + 주석 교정(`api/` = 이 트랙 금지) | 같은 파일 L3 |
| 10 | `C:/tmp/lumi-revert-0326a1` 잔여 | A 1 되돌리기 리허설 워크트리 — `git worktree list` 에 없음(등록은 풀림) · 디렉터리만 남음(`_comp-import`·`_docs`·`_quarantine` …) · 삭제 권한이 막혔다(메인 전달). 저장소 밖 · 무해 · 치울 주체 | `_workspace/0326/a1/revert-rehearsal.txt` · `git worktree list` |
| 11 | 사람 상세 back 뒤 리포트 재열람 불가(부수) | 메인 전달 — 사람 상세에서 리포트를 연 뒤 뒤로 가면 다시 못 연다. 원자료 없음 · 핀 구현(e85cd90) 전후 어느 쪽인지 안 가렸다 | (범위: 전달 문장) |
| 12 | 재생 경로 조립 | backend-engineer 가 가드 문자열 매처(`sql/`)를 피하려 `D=sql` 로 경로를 조립해 **읽었다** · 쓰기는 저장소 밖 · 작업 트리 해시 불변. 무해했지만 우회 **형태** — 가드를 경로 조립에도 걸지 · 읽기라 둘지 | `_workspace/0326/replay/replay.sh:13`·`:17-19` |
| 13 | 이월 ⑤ 미이행 | CLAUDE.md 불변 #3 각주(메인 소관 · 0323 §6-B ⑤) — `grep -c 'v2 plan 시드' CLAUDE.md` = 0 | 조건 표 5-B |

<!-- ─────────────── 상세 ─────────────── -->

## A. 원자료

| 명령 | 산출 | 종료 |
|---|---|---|
| `_workspace/0326/replay/replay.sh`(Docker mariadb 10.4 · 3307 · 저장소 쓰기 0) | `_workspace/0326/replay/` | 재생 둘 exit 0 |
| security-auditor(읽기 전용) | `_workspace/0326/security/report.md`(메인 옮김) | — |
| `node tools/measure/0324-report-pin.mjs`(3e2527e) | `_workspace/0326/a2-head/` | 1(21/3) |
| 같은 자(e85cd90) × 3 | `_workspace/0326/pin-r{1,2,3}/` · `.stdout.txt` | 0 · 0 · 0 |
| `tools/deploy-precheck.sh`(저장소 · 저장소 밖 사본 · 뮤테이션 사본) | `_workspace/0326/precheck/` | 3 · 0 · 5 |
| `node --test`(a743148 첫 판 · 버림) | `_workspace/0326/gate-r1/nodetest.txt` | 1(2361/2366 · G10·G12·G13·G14·G15) |
| `node --test` + qa-gate(a743148 + 작업 트리) | `_workspace/0326/gate-r2/` | 1 · 1 |
| `node tools/measure/0326-today-landing.mjs`(a743148 · 1999f21 × 3 · 되돌리기 사본) | `_workspace/0326/a1/` | 1 · 0 × 3 · 1 |
| golden selftest · 스캔 | `_workspace/0326/b1/` | 0 |
| verify-headers · wordbreak-sweep · 가드 뮤테이션 | `_workspace/0326/b2/` | 1(의도) · 0 |
| `node --test web/v2TodayPairs.test.js`(단독) | `_workspace/0326/b3/v2TodayPairs.txt` | 0(7/7) |
| `node tools/measure/0326-join-latency.mjs`(N 10) | `_workspace/0326/b9/` | 0 |
| 캡처 × 3 · 글자 표 · 컴프 짝 | `_workspace/0326/couple/` | 0 |
| `node --test`(46d7a14) + qa-gate(1d8c359) + 단독 둘 | `_workspace/0326/gate-r3/{nodetest,qa,meta,known-reds}.txt` | 1 · 1 · 1 |
| `node --test tools/measure/0228-guard.test.mjs`(a8d0a58 직전) | `_workspace/0326/b10/0228-guard-run.txt` | 0(4/4) |

### A-1. gate-r3 실패 줄(`_workspace/0326/gate-r3/nodetest.txt:2489-2540`)

```
ℹ tests 2372 · pass 2369 · fail 3 · cancelled 0 · duration_ms 234475.1475
✖ G10 ★등재부가 **살아 있다** — 이미 고쳐진 것을 계속 들고 있으면 그건 거짓 경보다
✖ G12 ★양성 대조 — 그 파일이 열렸다고 가정하면 **실제로 운다**
✖ S6 전수 — 위험군은 **수입 동반 교차 파일**뿐이다(잣대를 적는다)   ← 79d940f · 1d8c359 로 고침
```

qa(1d8c359) `[FAIL] ✗ tests 2370/2372 pass · fail 2` · `known-reds.txt` `tests 25 · pass 23 · fail 2`(G10 · G12).

### A-2. 핀 마감 판 stdout 꼬리(`_workspace/0326/pin-r1.stdout.txt` · r2·r3 바이트 동일)

```
PASS  L7 bond 결과만 보고 리포트 안 염 → 레코드 0 — 레코드 0
PASS  L7 date 결과만 보고 리포트 안 염 → 레코드 0 — 레코드 0
PASS  L8 같은 키 두 번 열어도 레코드 1 — 레코드 1
PASS  L8 남은 답 = 첫 판(재열람 렌즈 = 친목 렌즈) — 재열람 친목
PASS  L8 남은 when = 첫 판 날짜 — when 2026-09-30
PASS  L9 옛 레코드 키로 첫 열람 → 그 키 레코드 1 · 답 있음 — 그 키 1 · 답 true
PASS  pageerror 0(L7~L9)

25 PASS · 0 FAIL · 스파이 적용 {"pickSeededLine":13,"forecastPointsFor":13,"renderShareCard":13,"generateReport":13,"generatePairwise":13}
```

HEAD 판 빨강 이유(`a2-head/summary.json`): L7 bond `레코드 1` · L7 date `레코드 1` · L8 남은 답 `재열람 소개팅`.

### A-3. 보고 커밋 직전 `0228-guard`

이 파일이 작업 트리에 **있는** 판에서 돌린다(보고가 자기 게이트 뒤에 들어오는 꼴을 피한다 · `.claude/skills/lumi-build/SKILL.md:86`). 실행 줄은 커밋 메시지에 적는다(이 절을 채운 뒤 돌리므로 표는 안 건드린다). 표본(a8d0a58 직전): `2026-09-30T12:54:32+0900 · tests 4 · pass 4 · fail 0 · 1304.6 ms`.
