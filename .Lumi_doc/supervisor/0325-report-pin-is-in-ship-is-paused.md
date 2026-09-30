---
seq:        0325
방향:        report
트랙:        코드
선행:        0324
발신:        2026-09-30T11:18+09:00
              ↳ ★**잰 방법**: 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-09-30T11:17+0900`(보고 **작성 시작** 직전) — 발신은 그 뒤 · 커밋 작성 시각이 상한이다. 게이트 창(전수 원자료 mtime 10:57:57 · qa 11:08:26 · flow-qa 11:10:00) 뒤다.
상태:        닫힘
닫힘사유:     0326 판정(2026-09-30 · director) — 핀 수락 · 감독칸결함 ①~⑤ 수락(내 결함 · 0326 §2 에 ⑤ K-006 ② 대상 범위 · ⑥ manifest 문구 더함) · 판단 (나) 뒤집음: 저장 = 리포트 본문 첫 표시 · 같은 키 한 번만(답 없는 것만 덮음 · 계산 자리 그대로라 L6 무접촉) · (다) 수락 · 감독자리 7 행 처분(0326 §4) · Kenny자리 ② = K-008(추천 ⓐ) · `migrate.sql` 커밋 = K-008 답 뒤 훅 시험 한 항목 삭제와 한 커밋(재생 2 회 + 감사 먼저)
판단:        0324 §5-A 1~4 를 **이행 커밋 4**(502f650 시험 · 433ba84 구현 · 6f3abf8 글자 · f8dae31 tools 두 줄)로 닫았다. ★L1~L5 HEAD **빨강 5/5** → 구현 뒤 **18 PASS · 0 FAIL × 3회**(final-r1..r3 · 원자료 18 줄 3회 같음) · L6 첫 열람 3회 동일 + before == after(1977 자) · 「답」 **3 필드 + when = 4** · 레코드 **11,605 B**. §5-B 는 **부분**: `sql/migrate.sql` 에 `opened_at` 한 문장이 **작업 트리에만** 있다(미커밋 · 들어간 경로 = Kenny 직접 지시 · 메인 · 가드 밖) · ROUND_ALLOW 열고 닫는 커밋 **0**(메인 훅 편집 → 훅 시험 G1 빨강 → 시험 고침을 분류기가 막음 → 메인이 되돌림) · 로컬 재생·security-auditor **0**(이 보고 범위 밖 — 다음 판정). 게이트 1회차(f8dae31 + 미커밋 `migrate.sql`) = 전수 **2361/2364**(fail 2 = 훅 시험 G10·G12 · 원인 = 미커밋 `migrate.sql` · cancelled 1 = RW2 240 s 끊김) · qa **39 PASS · 1 FAIL**(같은 G10·G12) · flow-qa **0 위반**. ⛔push 0 · 배포 0 — ★**Kenny 지시(09-30): Cafe24 배포는 edurun 작업이 끝날 때까지 중단** → K-006 묶음 전체 보류 · **K-006 묻지 않았다**.
감독칸결함:    ① **§4 「sql = 한 문장」이 `migrate.sql` 에 걸린 등재 모순을 안 봤다** — `tools/deny-guard.test.mjs:348-350` `LOCKED_CONTRADICTIONS` 가 `sql/migrate.sql` 의 `TTL 30일` 주석 ↔ `api/share.php` `SHARE_TTL_DAYS = 7` 을 들고 있고, G11(사건 만료)은 **그 파일이 열리는 회차에 주석도 같이 고치라** 한다 → 주석을 고치면 G10(등재부 낡음)·G12(양성 대조 2/3)가 **훅 시험 파일 편집**(분류기 영역)을 요구한다. 한 문장이 사슬 셋(주석 · 등재부 · 훅 시험)을 끌었다. ② §5-A 1 L3 「지금은 주마다 다시 뽑는다 · `engine/relationship.js:405-406` `weekKey(asOf)`」 — v1 `reportResult` 는 `generateReport(…, undefined, situation)`(HEAD 24743c7 `web/app.js:4754`)로 **`asOf` 를 안 넘겨** `weekKey` = 고정 `'w'`(`engine/relationship.js:247`) · 본문 예보는 주마다 안 바뀌었다. +8 일에 움직인 것은 `forecastPointsFor` 7 점(HEAD 는 날짜 인자 없이 안에서 오늘을 읽음 · 스파크라인 79/20 → 73/5)과 눈썹이다 → 잠금은 유효 · 전제는 틀림. ③ §3-② 「리포트를 **처음 열 때**」 — `reportCta` 는 궁합 결과를 그릴 때 **미리** 만들어지고(`web/app.js:3617`·`:4223`) 안의 async 가 곧바로 계산·저장한다(`:4724-4744`) ⇒ **저장 시점 = 궁합 결과가 뜰 때**(리포트를 안 열어도 레코드가 생긴다 · HEAD 에서도 같았다). 새 글자 「{date}에 **연** 리포트」·「처음 **연** 모습」이 안 연 사람에게 참인지가 판정 자리. ④ 같은 날 재저장 **덮어쓰기** — `pairKey` = `pairSeed(a, b, ctx)`(`web/app.js:4659-4661` · ctx = 날짜)라 같은 두 사람·같은 날 궁합을 다시 그리면 `saveReport` 가 답·`when`·`ts` 를 **갈아 쓴다**(`web/reportsStore.js:108-110` dedupe) ↔ v2 핀은 **「한 번만 · 덮어쓰지 않는다」**(`web/v2ReportPin.js:102-104`). 같은 날 안에서 push 가 끼면 아침 핀이 새 엔진 값으로 바뀐다 — 판정 필요. ⑤ `OPEN-1 §6-b2` 두 줄 세트 예시의 `ssh -i ~/.ssh/cafe24_hevoca.pem`(= **만료 키** · 5c7dfba 뒤 낡음) — 감독 파일이라 안 고쳤다.
Kenny자리:    ① ★**Cafe24 배포 중단**(Kenny 09-30 지시 · edurun 이 Cafe24 작업 중) — K-006 묶음(프론트 push + 서버) 전체 보류 · 재개 신호 = Kenny. ② ★**G10·G12 처분 선택 대기**(K-007 뒤 생긴 것 · 블로킹은 아님 — 배포가 멈춰 있다): ⓐ Kenny 가 `tools/deny-guard.test.mjs` `LOCKED_CONTRADICTIONS` 첫 항목(`sql/migrate.sql` · `TTL (\d+)일`)을 **직접** 지운다 ⓑ 자동 모드를 끄고 메인이 지운다 ⓒ Kenny 가 고친 1번(주석 `TTL 7일` → `30일`)을 되돌린다. **작업 트랙 추천 = ⓐ** — 주석 7 은 코드와 같은 **참**이고 ⓒ 는 G 를 초록으로 만드는 대신 **거짓 주석을 되살린다** · ⓐ·ⓑ 는 결과가 같고 ⓐ 가 권한 바꿈이 없다. ⚠️어느 쪽이든 `migrate.sql` **커밋**은 따로 남는다(감독자리 1).
감독자리:    §5 표(7행) — `migrate.sql` 미커밋 상태의 배포 위험 · R3 키 · 저장 시점/덮어쓰기 판정 · 게이트 두 회차 미충족 · 원자료가 저장소 밖 · `tools/deploy.sh:78` 산문 「지워라」 · K-006 ② 의 수가 이 보고 커밋으로 +1
읽은지시서:    .Lumi_doc/supervisor/0324-order-pin-the-report-then-ship-together.md · **29,063 B** · sha256 1348039e9fe656f635899e7f650cc86fb284c0d6a19970eb46ccdbc54b02ccbb (★지금 판 = 24743c7 `읽은시각` 커밋 · HEAD 와 바이트 동일)
              ↳ 도착 판 298694e **29,001 B** · sha256 42baa094cfc52d514281fe4f32e653d9fee8c00ac663384cdfd63cc7f4c28060(`읽은시각` 빈 칸 판) · `git log -- <경로>` = 298694e · 24743c7 둘뿐
읽은스냅샷:    `_comp-import/live-Yeona-Redesign.dc.html` **456,840 B** · sha256 5dd4de91912a14d6… · `_comp-import/live-Lumi-v2.dc.html` **695,034 B** · sha256 e96c83cb7663ebf6… · ⛔이 회차 재임포트 0 · 컴프 대조 = A 3 의 `grep` 1 회뿐(v1 6h 글자)
---

# 보고 0325 — **리포트 핀은 섰다 · 서버 한 문장은 작업 트리에 · 배포는 Kenny 지시로 멈췄다**

## 0. 영수증

**① 발견**
- ★**핀(433ba84)**: `reportResult` 를 「답」 계산(`computeReportAnswers` `web/app.js:4798`)과 「옷」 입혀 그리기(`renderReportAnswers` `:4838`)로 갈랐다 · 시계 한 번(`when = todayStr()` `:4775`) → `forecastPointsFor(a, b, when)` 기준일 · 답은 그리기 **전** JSON 사본(`:4777`) → `reportCta` 가 `saveReport` 에 싣는다(`:4731-4741`). 재열람(`renderReportArchive` `:5090`) = 답 있으면 `renderReportAnswers` 만 · 답 없는 옛 레코드 = `report.archive.notKept` + 홈 링크 · `report_reopen` 안 쏨(`:5100`). 공유 카드 = 저장 점수(`shareReportSummaryCard` `:5031`) · 예전 `rebuildReportPair`(Person 재구성 → 재계산) 자리는 **판별만** 남아 `isCompleteReportPair`(`:5020`)로 이름이 바뀌었다. `saveReport` → `{saved, reason}`(`web/reportsStore.js:59-72` · Quota/차단을 이유로 돌려줌 · FIFO 20 그대로) · 판별 `storedAnswers`(`:118-121` · 답의 유무 · `meta.engineVersion` 안 봄).
- 「답」 **3 필드 + when = 4**: ① `report`(`generateReport` 출력 통째 · 키 14) ② `forecastPoints`(7 점) ③ `weekAction`(`pickSeededLine`) + `when`. 「옷」 = `t()` 정적 키 28 + 동적 패밀리 1(`relaxes.*`) + 라벨·변환 도우미 11(목록 = 433ba84 본문).
- 글자(6f3abf8): §7 세 키 그대로(`i18n/ko.json:1009-1010`·`:1016`) · vi `[VI-TODO]` 스텁 · v1 컴프 6h 어긋남 = **의도된 델타 2 키**(eyebrow·cta · 사유 「0324 핀 · v1 퇴역까지」) · 글자·컴프 대조 자 6 종은 이 키를 **안 묶음**(base 24743c7 worktree ↔ now 출력 동일 6/6 · contract 는 used 754 → 755 한 줄).
- tools(f8dae31): `tools/deploy.sh:79`·`tools/smoke.sh:59` 의 `rm` → `mv ~/www/lumi/api/config.local.php ~/lumi_config/tmp-<날짜>.php` · 2 삽입 2 삭제 · 두 스크립트 실행 0.
- ★**서버 한 문장**: `sql/migrate.sql` 끝(작업 트리 · `git diff` 51 행 뒤) `ALTER TABLE rooms ADD COLUMN IF NOT EXISTS opened_at DATETIME DEFAULT NULL;`(`AFTER` 없음 · 주석 2 줄 동반) + 40 행 주석 `TTL 30일` → `TTL 7일`. 주석은 **Kenny 가 직접**, 문장은 **Kenny 직접 지시로 메인이 가드 밖(PowerShell)에서**(LF · BOM 0 = 메인 전달). ⛔**미커밋**.
- 판정서와 다른 실측 **넷**(감독칸결함 ②③④ + `rebuildReportPair` → `isCompleteReportPair`).

**② 수(분자/분모)**

| 무엇 | 값 | 원자료 |
|---|---|---|
| HEAD(24743c7) 빨강 | **3 PASS · 14 FAIL**(exit 1) · L1~L5 **5/5** 빨강 · L6 초록 | `_workspace/0324/head/summary.json` |
| A 2 뒤(433ba84) | 15 PASS · 3 FAIL(남은 3 = 글자: 눈썹 날짜 · notKept × 2) | `_workspace/0324/a2/summary.json` |
| A 3 뒤(6f3abf8) | **18 PASS · 0 FAIL** | `_workspace/0324/a3/summary.json` |
| 마감(f8dae31) × 3회 | **18/0 · 18/0 · 18/0** · 로그 3 개 1,747 B 씩 | `_workspace/0324/final-r1.log`·`final-r2.log`·`final-r3.log` · `final-r{1,2,3}/` |
| L2 흔들기 양성 대조 | 적용 `generatePairwise+7` 2 · `report.json` 1 · 첫 열람 달라짐 **true** · 재열람 동일 **true** | 같은 로그 |
| L5 | 카드 33 = 저장 33 · 누름 동안 `generatePairwise` 0 → 0(HEAD 8 → 9) | 같은 로그 · `head/summary.json` |
| 레코드 한 건 | **11,605 B**(UTF-8) · 5,783 자(UTF-16 ≈ 11,566 B) | `_workspace/0324/final-r1/record.json` |
| 단위 | `reportsStore.pin` P1~P4 4/4(HEAD 0/4) · `reportsStore` 6/6 · `reportArchiveGate` 5/5 · JSON 왕복 deepStrictEqual 600/600 | 433ba84 · 502f650 본문 |
| 전수 `node --test` | **2361 pass / 2364** · fail 2(G10 · G12) · cancelled 1(RW2 `test timed out after 240000ms`) · 486,558 ms | ⚠️저장소 밖 — 세션 스크래치 `nodetest.txt`(240,720 B · mtime 10:57:57) |
| qa-gate | **39 PASS · 1 FAIL · 7 WARN · 3 SKIP** · tests 2362/2364(fail 2 = 같은 G10·G12 · RW2 통과) · i18n 972 키 | `_workspace/gate-log/gate-2026-09-30T02-08-25-994Z.txt`(13,311 B) |
| flow-qa | 15 라우트 · 막다른 길 0 · 주어 불일치 **0** · 위반 **0** | `_workspace/flow-qa-report.md`(mtime 11:10:00) |

**③ 지시서와 충돌**: 감독칸결함 ①~⑤(머리). 그리고 §10 B 수락 기준 **넷이 빈다**(ROUND_ALLOW 두 커밋 · 커밋된 한 문장 · 로컬 재생 · security-auditor) — 사실은 머리 `판단:`.

**④ 판단**: (가) 판별을 답의 유무로 둔 것 · 옛 레코드 재계산 0 은 판정서 그대로. (나) 저장 시점·덮어쓰기(감독칸결함 ③④)는 **HEAD 의 저장 자리를 그대로 썼다**(§3-② 가 「이미 `saveReport` 를 부르는 자리」로 지목) — 옮기면 L6(첫 열람 불변)의 축을 건드리므로 이 웨이브에서 안 옮겼다. (다) G10·G12 는 **내 코드의 빨강이 아니다** — 커밋된 HEAD(f8dae31)엔 없는 작업 트리 변경이 만든 것(`nodetest.txt:2490` 「`sql/migrate.sql` 주석(7)과 코드(7)가 이제 **같다**. 이 항목을 지워라」).

**⑤ 게이트**: 1 회차만(위 ② 끝 세 줄). 늦음 줄 = `[RW2·예산] 대조군 늦음 0` · `[RW5·예산] 대조군 늦음 0`(`nodetest.txt:1623`·`:1635`) · RW2 는 판별 줄을 다 찍은 뒤 240,011 ms 에서 끊겼다(0322 r1~r3 RW2 = 58,731~194,659 ms · 이번은 창 전체가 부하 — 메인 전달 「부하」). ⛔2 회차·완주·면·톱니 줄은 **안 돌렸다**(§5-C 미충족 · 감독자리 4).

## 1. 조건 표 (0324 §5 · §10)

| # | 0324 이 시킨 것 | 이행 증거 위치 | 확인 |
|---|---|---|---|
| A 0 | 도착 · `읽은시각` | 298694e(도착) · 24743c7(`읽은시각 2026-09-30T10:16+09:00`) | ☑ |
| A 1 | 울릴 것 먼저 · 시험만 한 커밋 · HEAD 빨강 | 502f650(`tools/measure/0324-report-pin.mjs` · `web/reportsStore.pin.test.js` · `tools/measure/README.md` 1 행) · `_workspace/0324/head/summary.json`(3/14 · exit 1) | ☑ · ⚠️첫 HEAD 판 `_workspace/0324/head-r1/`(4/13)은 `report_reopen` 칸이 빈 값 — dataLayer 스파이가 안 붙은 판으로 보인다(추론 · 다음 판 `head/` 에서 L1 `report_reopen 1` PASS = 스파이 산다) |
| A 1 | L1~L5 각각 빨강 · L6 대조군 초록 | `_workspace/0324/head/summary.json` · 502f650 본문 | ☑ 5/5 · L6 초록 |
| A 1 | L2 뮤테이션은 **사본**에서 · 집계와 이름 따로 | 서빙 사본 흔들기(저장소 편집 0 · 502f650 본문) · 로그에 적용 이름·수(`generatePairwise+7` 2 · `report.json` 1)와 판정 따로 | ☑ |
| A 2 | 구현 한 커밋 · 답 목록 개수 · 옷 목록 | 433ba84(`web/app.js` · `web/reportsStore.js` · 2 파일) · 본문 「답 3 필드 + when = 4」 · 「옷 28 + 1 + 11」 | ☑ |
| A 2 | 레코드 바이트 실측 · 옛 레코드 두 꼴 | `_workspace/0324/final-r1/record.json`(11,605 B) · `L4-now-shape.txt`·`L4-1ef58ad-paid.txt`(185 B 씩 · 엔진 호출 0 · notKept · 홈 링크) | ☑ |
| A 2 | 쓰기 실패 = 속성 · 새 글자 0 | `web/app.js:4741` `data-pin-unsaved` · `web/reportsStore.js:59-72` | ☑ · ⚠️실제 Quota 발생은 P1~P4 단위로만(실브라우저 가득 참 안 만듦) |
| A 3 | §7 세 키 · vi 스텁 · golden/L7/plain-words 0 | 6f3abf8 · golden-lint base ↔ now 차 = 미분류 545 → 546 한 줄(L7 새 FAIL/WARN 0) · plain-words 는 팩만 봄 → 새 글자 사전어 0 은 눈 확인(6f3abf8 본문) | ☑ · ⚠️`_todo-manifest` 미갱신(범위: `content/vi/_todo-manifest.json` 에 `i18n`/`report.` `grep -c` = 1 · i18n 스텁 466 이 거기 안 실린다는 추정 · 판정서 §5-A 3 문구와 다름) |
| A 3 | 컴프 대조 자가 묶나 | 안 묶음 6/6(6f3abf8 본문) · 의도된 델타 2 키 | ☑ |
| A 4 | `tools/` 두 줄만 · 실행 0 | f8dae31(2 삽입 · 2 삭제) · `sh -n` 두 파일 · `tools/config-path.test.mjs` 4/4 | ☑ · 감독자리 6 |
| B | 메인 ROUND_ALLOW 열기 커밋 | **0** — 메인이 항목을 넣자 훅 시험 **G1** 빨강 → 시험 고침을 분류기가 막음 → 메인이 훅 편집 되돌림(메인 전달 · 원자료 없음) | ☐ |
| B | K-007(§4 5) | 메인이 물음 → Kenny **「연다」** | ☑ |
| B | `migrate.sql` 한 문장(`AFTER` 없음) | 작업 트리 `sql/migrate.sql:55-58`(`git diff sql/migrate.sql`) · 가드 밖 메인 · 주석 40 행 Kenny | ◐ 미커밋 |
| B | 메인 닫기 커밋 · ④ 주석 줄 | 0(열린 적 없음) | ☐ 해당 없음 |
| B | 로컬 재생 2 회 · security-auditor 9 파일 | **0** — 이 보고 범위 밖(다음 판정 · 메인 전달) | ☐ |
| B | `deny-guard.test` 가 「살아 있는 채 반영」을 무는 것 | ROUND_ALLOW 가 안 섰다 → 보이지 못함 · 대신 **G10 이 「낡은 등재부」를 실제로 물었다**(다른 축) | ☐ |
| C | 게이트 두 회차 | **1 회차**(전수 · qa · flow-qa) | ◐ |
| C | 보고 커밋 직전 `0228-guard` | 이 보고 커밋 직전 1 회(§3 끝 줄) | ☑ |
| C | K-006 체크 표 | 아래 §1-b(빈 칸 있음 → **묻지 않음**) | ☑ 표 · 물음 0 |

### 1-b. K-006 체크 표 (`README §11-b` 일곱 줄 · ⛔**배포 중단이라 묻지 않는다** — 칸별 상태만)

| 줄 | 무엇 | 지금 값 | 상태 |
|---|---|---|---|
| ①ⓐ | 리포트 핀(09-07 「핀 없이는 배포 없음」 · 09-05 개정 「저장 버전으로 계산」은 0324 가 「답 저장」으로 대체) | L1~L6 초록 · 18/0 × 3 | ☑ |
| ①ⓑ | `config_path` 정본이 서버 묶음에 있나 | `api/config_path.php` ∈ `git diff --stat 0485dc3 HEAD -- api cron sql` | ☑ |
| ①ⓒ | 임시 설정 `mv` 줄 | f8dae31(스크립트 안내) · 서버 실행 0 | ☑ 글자 · 실행 대기 |
| ①ⓓ | `opened_at` 이 `migrate.sql` 에 엮였나 | 작업 트리에만 · **미커밋** · ⚠️`npm run deploy` 는 작업 트리에서 복사한다(`tools/deploy.sh:30` `cp sql/migrate.sql`) → 지금 돌리면 미커밋 판이 나가고 §6-5 「서버 md5 = HEAD」가 `migrate.sql` 에서 어긋난다 | ◐ |
| ①ⓔ | smoke 3/3 줄 | 묶음에 있음(§6-2·§6-4) · 실행 0 | ☑ 글자 · 실행 대기 |
| ①ⓕ | 방 핀 = 이 배포 아님 | 0324 §3-① · 15장 「그다음」 | ☑ |
| ② | push 대상 `origin/main`(8cbd66c)..HEAD | 커밋 **9** · 파일 **22**(`.Lumi_doc` 11 · `tools` 4 · `web` 3 · `i18n` 2 · `docs` 2) · +1,036 / −104 · ⚠️**이 보고 커밋이 들어가면 10 · 23** | ☑ 값 · 감독자리 7 |
| ② | 서버 대상 `0485dc3..HEAD -- api cron sql` | 커밋된 것 **8**(api 6 · cron 1 · `sql/migrate-opened_at.sql` 1) · 문안의 「sql 2」는 `migrate.sql` 이 커밋돼야 참(9) | ◐ |
| ③ | 결정 표의 배포 조건 행 | K-005 ⓒ 「핀 먼저」 = 충족(A) · K-004 = 09-30 push 로 적용 끝 · K-001 = `#/today` 교체(K-004 로 나감) · K-002 = 궁합 웨이브(이 배포 밖) | ☑ |
| ④ | 사용자에게 보이는 변화 | 리포트 재열람 = 저장본 · 옛 레코드 = notKept 한 줄 · 눈썹 「9월 30일에 연 리포트 · SY님」 · CTA 「리포트 다시 보기」 · 그 밖 화면 변화 0(`web` 3 = `app.js`·`reportsStore.js`·시험 1) · 공유 기한: 서버 배포 전까지 글자 7 ↔ 서버 30 **거짓 유지** | ☑ 값 |
| ⑤ | security-auditor CRIT/HIGH 0 · 로컬 재생 2 회 | **안 함** | ☐ |
| ⑥ | 되돌리기 R1 · R2 · R3 | 0324 §6 글자 그대로 · ⚠️R3 는 `0485dc3` 워크트리의 배포 스크립트 **기본 키가 만료 키**다(감독자리 2) | ◐ |
| ⑦ | `0323` A 1·B·C 코드 커밋이 origin..HEAD 에 0 | 위 22 파일에 A 1·B·C 코드 0 | ☑ |
| (실행) | 누가 | K4 · Kenny 직접 지시 · 지시 한 번에 행위 둘(push · deploy) — **지금은 Kenny 가 중단시킴** | — |

## 2. 감독 예상 대조 (0324 §11)

| 예상 | 실측 | 가름 |
|---|---|---|
| 이행 커밋 작업 **4~6** + 메인 **2** | 작업 **4** + 메인 **1**(5c7dfba · SSH 키 기본값) · ROUND_ALLOW 커밋 **0** | 작업 맞음 · 메인은 다른 커밋 — ⚠️5c7dfba 는 10:13:53 로 **도착(298694e 10:16:09) 전**이라 `24743c7..HEAD` 밖이다(push 범위 `origin/main..HEAD` 안) |
| L1~L5 HEAD 빨강 **5/5**(90%) | 5/5 | 맞음 |
| L6 before == after **3/3**(85%) | 3 회 동일 · before == after 1977 자 · 마감 판 3 번 모두 | 맞음 — 계산 순서 안 건드림 |
| 「답」 **4~9** 필드 | 3 필드 + when = **4** | 폭 아래 경계 — `report` 를 통째 하나로 셌다(안의 키 14) |
| 레코드 **10~30 KB** · 20 건 ≈ 0.6 MB | **11,605 B** · 20 건 ≈ 232 KB | 폭 안(아래쪽) |
| 훅 편집 분류기 거부 **30%** → K-007 | **부분 거부** — 훅 편집 자체는 됐고 그 **시험(G1) 고침**이 막혔다 → 되돌림 → K-007 → 「연다」 → 가드 밖 메인 | 예상 밖 갈래(거부 자리가 한 칸 뒤) |
| security-auditor 새 HIGH **0~1** | 미실시 | 잴 수 없음 |
| K-006 빈 칸 **0**(80%) | 빈 칸 **1**(⑤) · 반칸 **4**(①ⓓ · ② 서버 · ⑥ · ①ⓒⓔ 실행) | ✗ — 그리고 배포 자체가 Kenny 지시로 멈춤 |
| (§12) 글자·컴프 자가 `report.review.*` 를 묶나 | 안 묶음 6/6 | 새로 잼 |
| (§12) `deny-guard.test` 가 ROUND_ALLOW 반영을 무나 | 못 잼(ROUND_ALLOW 안 섬) · G1 이 **항목을 넣자마자** 울었다(메인 전달) | 방향은 「문다」 쪽 · 원자료 없음 |

## 3. 계측

- 창(작업 트랙 · 차례): head-r1 10:26:14 → head 10:27:42 → 502f650(10:32:00) → a2 10:37:15 → 433ba84(10:38:44) → a3 10:39:48 → 6f3abf8(10:45:48) → f8dae31(10:47:03) → final-r1 10:48:10 · r2 10:48:53 · r3 10:49:31 → 전수 끝 10:57:57 → qa 11:08:26 → flow-qa 11:10:00. 시계 = 파일 mtime · 커밋 작성 시각(`git log --date=iso`).
- 측정 도구 시계 고정 `2026-09-30T09:00:00+09:00` · 고정 상태 9(final 로그 머리) · 스파이 적용 5 종 × 9.
- ★**측정 시점**(실행 규칙 6): 전수·qa 는 **f8dae31 + 미커밋 `migrate.sql`** 판이다 — 커밋된 HEAD 만 재면 G10·G12 는 초록일 것이다(추론 · 커밋 판 단독 전수는 안 돌렸다).
- 전수 원자료 `nodetest.txt` 와 qa 로그는 **서로 다른 실행**이다(qa 는 자기 안에서 tests 를 다시 돈다 · 2362 vs 2361 = RW2 가 qa 판에선 통과).
- 보고 커밋 직전 `node --test tools/measure/0228-guard.test.mjs` = §A 끝 줄.

## 4. 못 본 것

- 로컬 재생 · security-auditor(범위: 이 보고 밖 · 메인 전달 · 다음 판정).
- 메인 훅 편집 때의 G1 빨강 원문(범위: 메인 전달 문장만 · 원자료 파일 없음 · 되돌린 판이라 재현 안 함).
- `migrate.sql` 문장이 가드 밖에서 들어간 뒤의 LF · BOM 0(범위: 메인 전달 · 나는 `git diff` 가 보이는 줄만 봄 · 바이트 안 셈).
- `0485dc3` 판 배포 스크립트 본문(범위: 5c7dfba diff 의 `−` 줄 = 옛 기본 키 `cafe24_hevoca.pem` 만 · 셸 `git show …:tools/…` 는 가드가 막음 — 0485dc3 → 5c7dfba 사이에 키 줄이 바뀌었는지는 추론).
- 실브라우저 가득 참(Quota) 경로(범위: 단위 P1~P4 만).
- 저장 시점(궁합 결과) 뒤 사용자가 리포트를 실제로 열었는지 가르는 신호(범위: 코드 읽기 · `data-pin=fresh` 는 저장만 표시).
- 커밋된 HEAD 단독 전수(범위: 작업 트리 판 1 회만).
- vi(범위: ko · vi 는 스텁 글자만).

## 5. `감독자리:`

| # | 자리 | 무엇 | 근거 |
|---|---|---|---|
| 1 | ★`migrate.sql` **미커밋** | 문장은 작업 트리에만 · `sql/` 커밋은 가드 영역(작업 트랙 불가 · 이 보고도 스테이징 안 함). 배포가 재개되면 `npm run deploy` 가 **작업 트리**를 복사하므로(`tools/deploy.sh:30`) 커밋 없이 나갈 수 있고, §6-5 서버 md5 = HEAD 대조가 그 파일에서 깨진다. 누가·언제 커밋하나 · G10·G12 처분(Kenny자리 ②)과 같은 커밋인가 | `git status` = ` M sql/migrate.sql` |
| 2 | ★R3 키 | R3 = `0485dc3` 워크트리에서 `npm run deploy` — 그 판 스크립트의 기본 키는 5c7dfba 이전 값 `~/.ssh/cafe24_hevoca.pem`(**만료**) ⇒ R3 문안에 `LUMI_SSH_KEY=~/.ssh/wemeetshop_key_20260930.pem` 이 붙어야 돈다(추론 · §4). `OPEN-1 §6-b2` 예시 줄도 같은 옛 키(감독칸결함 ⑤) | 5c7dfba `tools/deploy.sh` diff |
| 3 | ★저장 시점 · 덮어쓰기 | 감독칸결함 ③④ — 「연」이라는 글자와 「궁합 결과가 뜰 때 저장」의 정합 · v1 같은 날 덮어쓰기 ↔ v2 「한 번만」 중 무엇을 v1 규칙으로 할지 | `web/app.js:4724-4744` · `web/reportsStore.js:108-110` · `web/v2ReportPin.js:102-104` |
| 4 | 게이트 두 회차 미충족 | §5-C 는 두 회차 + 완주·면·톱니·늦음 줄 — 1 회차(전수·qa·flow-qa)뿐. 배포가 멈춰 있으니 G10·G12 처분 뒤 한 번에 두 회차가 값싸다 | §0 ⑤ |
| 5 | 원자료가 저장소 밖 | 전수 원자료 `nodetest.txt` 는 세션 스크래치(휘발) · 이 보고는 「저장소 쓰기 = 보고 한 파일」 지시로 `_workspace/0324/` 에 안 옮겼다 · qa 로그 · flow-qa 는 `_workspace/` 에 있다 | §0 ② |
| 6 | `tools/deploy.sh:78` 산문 | 명령 줄(`:79`)은 `mv` 인데 바로 위 안내 산문이 「임시는 **지워라**」 그대로 — 0324 §5-A 4 가 「그 밖 줄 0」이라 안 고쳤다(두 지시를 동시에 보는 꼴이 한 단계 약하게 남음) | `tools/deploy.sh:77-79` |
| 7 | K-006 ② 수가 움직인다 | 이 보고 커밋 = push 범위 +1 커밋 · +1 파일(`.Lumi_doc`). 배포 재개 때 ② 는 다시 잰다(`README §11-b` ②) | §1-b ② |

<!-- ─────────────── 상세 ─────────────── -->

## A. 원자료

| 명령 | 산출 | 종료 |
|---|---|---|
| `node tools/measure/0324-report-pin.mjs`(24743c7 · 1차) | `_workspace/0324/head-r1/` | 1(4/13) |
| 같은 자(24743c7) | `_workspace/0324/head/` | 1(3/14) |
| 같은 자(433ba84) | `_workspace/0324/a2/` | 1(15/3) |
| 같은 자(6f3abf8) | `_workspace/0324/a3/` | 0(18/0) |
| 같은 자(f8dae31) × 3 | `_workspace/0324/final-r{1,2,3}/` · `final-r{1,2,3}.log` | 0 · 0 · 0 |
| `node --test`(f8dae31 + 작업 트리) | 세션 스크래치 `nodetest.txt` | 1(2361/2364 · fail 2 · cancelled 1) |
| `node .claude/skills/lumi-qa/qa-gate.mjs`(같은 판) | `_workspace/gate-log/gate-2026-09-30T02-08-25-994Z.txt` | 1(39/1) |
| yeona-flow-qa | `_workspace/flow-qa-report.md` | 0 위반 |
| `git diff sql/migrate.sql` · `git diff --stat 0485dc3 HEAD -- api cron sql` · `git rev-list --count origin/main..HEAD` · `git diff --name-only origin/main..HEAD` | 이 보고 §1-b | 0 |
| `node --test tools/measure/0228-guard.test.mjs`(이 보고 커밋 직전) | 아래 A-3 | 아래 |

### A-1. 마감 판 로그 전문(final-r1 · r2·r3 와 바이트 동일 1,747 B)

```
0324 report pin · ROOT C:\kenny_work\260630_Lumi · 고정 상태 9 · 시계 2026-09-30T09:00:00+09:00
PASS  L6 첫 열람 3회 동일 — 1977자
PASS  L6 첫 열람 before == after — before 1977자
레코드 1건: 11605 B(UTF-8) · 5783 자(UTF-16 저장 ≈ 11566 B)
PASS  L1 재열람 엔진·픽 호출 0 — {"generateReport":0,"generatePairwise":0,"forecastPointsFor":0,"pickSeededLine":0}
PASS  L1 재열람 report_reopen 1 — session_start,report_reopen,section_expand,section_expand,section_expand,section_expand,section_expand
PASS  L5 공유 누름 동안 generatePairwise 0 — before 0 → after 0
PASS  L5 공유 카드 점수 = 저장 점수 — card 33 · stored 33
PASS  L3 +8일 재열람 글자·예보 7점·주간 행동 불변
PASS  L3 눈썹에 저장 when 의 월·일 — when 2026-09-30 · 눈썹 「9월 30일에 연 리포트 · SY님」
L2 흔들기 적용: {"generatePairwise+7":2,"report.json":1} · 첫 열람 달라짐 true
PASS  L2 흔들어도 재열람 보이는 글자 바이트 동일 — 재열람 동일 true
PASS  L4 now-shape 엔진 호출 0 — {"generateReport":0,"generatePairwise":0,"forecastPointsFor":0,"pickSeededLine":0}
PASS  L4 now-shape 새 글자 notKept
PASS  L4 now-shape 홈 링크(막다른 길 0)
PASS  L4 now-shape report_reopen 0 — session_start
PASS  L4 1ef58ad-paid 엔진 호출 0 — {"generateReport":0,"generatePairwise":0,"forecastPointsFor":0,"pickSeededLine":0}
PASS  L4 1ef58ad-paid 새 글자 notKept
PASS  L4 1ef58ad-paid 홈 링크(막다른 길 0)
PASS  L4 1ef58ad-paid report_reopen 0 — session_start
PASS  pageerror 0

18 PASS · 0 FAIL · 스파이 적용 {"pickSeededLine":9,"forecastPointsFor":9,"renderShareCard":9,"generateReport":9,"generatePairwise":9}
```

HEAD 판(`head/summary.json`)의 빨강 이유 줄: L1 `{"generateReport":1,"generatePairwise":8,"forecastPointsFor":1,"pickSeededLine":1}` · L5 `before 8 → after 9` · `card 33 · stored undefined` · L3 `T0 5729자 · T8 5722자` · `when undefined · 눈썹 「이번 주 리포트 다시 보기 · SY님」` · L2 `재열람 동일 false` · L4 두 꼴 `i18n 키 없음` · `report_reopen` 발사.

### A-2. 전수 실패 세 줄(`nodetest.txt:2481-2528`)

```
ℹ tests 2364 · pass 2361 · fail 2 · cancelled 1 · duration_ms 486558.2281
✖ G10 … AssertionError: ★등재부가 낡았다 — `sql/migrate.sql` 주석(7)과 코드(7)가 이제 **같다**. 이 항목을 지워라   (tools/deny-guard.test.mjs:402)
✖ G12 … AssertionError: 방아쇠를 켰는데 2개만 걸렸다(등재 3개) … 2 !== 3   (tools/deny-guard.test.mjs:554)
✖ RW2 ★★뮤테이션 — 한 걸음을 끊으면 그 판이 거기서 멈춘다 (240011.1486ms) 'test timed out after 240000ms'
```

남은 등재 2 항목(`sql/schema.sql` `expires_at: 30일 TTL` · `TTL(30일): 만료 시`)은 여전히 코드 7 과 어긋난다 — G12 가 2 를 잡은 까닭 · 이 파일은 이번에 안 열렸다(G11 초록).

### A-3. 보고 커밋 직전 `0228-guard`

이 파일이 작업 트리에 **있는** 판에서 돌렸다(보고가 자기 게이트 뒤에 들어오는 0322 A-2 의 꼴을 피한다): **W1~W4 4/4 · fail 0**(W1 = 가드 안 어긋난 행 0 · 이 보고 표 포함). 이 절을 채운 뒤 한 번 더 돌린 결과는 커밋 메시지에 적는다(표는 안 건드렸다).
