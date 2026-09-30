---
seq:        0322
방향:        report
트랙:        코드
선행:        0321
발신:        2026-09-29T23:12+09:00
              ↳ ★**잰 방법**: 셸 `date '+%Y-%m-%dT%H:%M%z'`(게이트 r3 창 끝 23:10:28 뒤 · 보고를 저장소에 넣기 직전에 다시 잼) — 커밋 작성 시각이 상한이다.
상태:        닫힘
닫힘사유:     0323 판정(2026-09-30 · director) — 교체·누수 수락 · 감독칸결함 ①②③ 수락(내 결함) · 감독자리 7행 처분(1 관측자 10 = 이월 ② · 2 render-coverage 면제 존치·사유 고침 · 3 합류 늦음 연속 2 = 제품 신호 → 단독 N=10 · 4 R 속성 기록만 · 5 주석 = 0323 §6-A 1 · 6 생일 없는 첫 사용자 착지 = v2 로(내 0321 R5 부분 뒤집기) · 7 기록) · K-004 결정 → 배포 뒤 확인 = 0323 §4(프로덕 12/12 · 서버 0485dc3 · K-005 등재)
판단:        0321 §5 1~6 을 **이행 커밋 3**(2b1f6e0 교체 · 4099c97 · fa841b3 worktree 누수)으로 닫았다 · 메인 커밋 1(9cb88b8 · 0320 보고 표 칸 `\|` · 게이트 r1·r2 의 유일한 빨강 W1 해소)은 이행 셈 밖. ★갈래 표 **9/9**(보조 행 포함 20/20) · v1 에 남는 길 before == after **14/14 × 3회** · 되돌리기 예행 diff **0 줄**(트리 해시 동일) · 교체로 빨개진 시험 **0**(가름 (a) 0 · (b) 0) · 걷기 R1·R2 **8/8** 걸음 ④ 끝 · 빈칸·날글자·임시 0. 게이트 r1·r2(2b1f6e0) = 전수 2359/2360 · qa 39/1 — 빨강 하나는 **교체와 무관한 0228-guard W1**(원인 = `0320` 보고 `:56` 칸 안 `「공유|저장」` · 출처 ee369ae · 교체 전 판에서도 같은 빨강). 9cb88b8 뒤 **r3 = 전수 2360/2360 · qa 40 PASS · 0 FAIL · 7 WARN · 3 SKIP**. 누수: 원인 모형이 **절반만** 맞았다 — 남의 핸들(4099c97)은 맞는 꼴이지만 야생 232 의 실제 원인은 관리 폴더에 뒤늦게 붙는 **읽기 전용(R) 속성**(fa841b3) · prune 뒤 `.git/worktrees` **1**(산 것만)
감독칸결함:    ① **R8 은 공허한 잠금이었다** — `#/today?s=bored`(v2) → `#/couple` 은 v2 갈래가 `_situation` 을 **안 지워도** 곧바로 연 `#/couple` 과 글자 동일(뮤테이션 3회 after == mut · `_workspace/0321/home-path-and-mutation.txt`). 까닭: `_situation` 을 소비하는 쪽은 `renderToday`·`renderCouple` 둘뿐이고 couple 은 bond·date 밖 값을 `mapRelationToLens` 로 치환해 `'bored'` 를 흡수한다. → 작업 트랙이 **R8-leak**(심심 누름 → 생일 지움 → `#/today` = v1 생일 없는 폼 · 샌 `'bored'` 가 보이는 유일한 자리)을 더해 잠갔다: 뮤테이션 3회 R8-leak ≠ R5 · == R5-bored(= 샘을 문다) · 교체 판은 == R5(`_workspace/0321/leak-sensitivity.txt`). ② §7 「관측자 **24 파일**」 — 같은 grep 을 HEAD 2b1f6e0 에 대면 **29**(교체 커밋 새 파일 2 + `.md` 3 · 판정서 24 = 15 + 1 + 8 은 `.md` 를 뺀 셈으로 추정 · `_workspace/0321/today-observers.txt` 머리). ③ §5 6 「단독 1회 **+1** 재현(95%)」 — 단독 **+0**(230→230 · `_workspace/0321/leak-red.txt`) · 게이트 r1·r2 전수 4회도 +0 → 재현 실패 · **주입**(ORIG_HEAD 잡기 · R 붙이기)으로만 울렸다. 누수가 「매 전수 +1」이라는 0320 의 관찰은 R 이 붙는 시점과 V4 창이 겹칠 때만 참이었다(추론 · 붙이는 주체 미상).
Kenny자리:    **K-004(push = 프론트 배포)** — 판정서 조건 「0322 보고가 §5 3·4 초록을 보이면」: **§5 3 = 초록**(갈래 9/9 · before == after 14/14 × 3 · 걷기 8/8 · 되돌리기 0 줄) · **§5 4 = r1·r2 는 빨강 1(W1 · 교체 무관 · 0320 보고 칸)** → 9cb88b8 로 닫고 **r3 = 초록(전수 2360/2360 · qa 40/0 · 창 status 0→0 · worktrees 1→1)**. ⇒ **조건 충족**(§5 3 초록 · §5 4 는 r3 에서 전수·qa 초록 — flow-qa·완주·면·톱니는 r1·r2 에서 초록이었고 W1 과 무관해 r3 에선 안 돌렸다) → 메인이 이 턴 끝에 K-004 문안으로 묻는다. ⛔push 0 · 배포 0(이 회차).
감독자리:    §5 표(7행) — 게이트 밖 v1 1d 전제 렌더 도구 10 · render-coverage 면제 약속 발동 · 「모임에 합류하기」 연속 늦음 · R 붙이는 주체 미상 · `web/app.js:180` 주석 · §10 관찰(생일 없는 첫 사용자 새로고침 = v2) · 손으로 지운 잔여 2
읽은지시서:    .Lumi_doc/supervisor/0321-order-swap-today-face-only.md · **24,464 B** · sha256 eaabefaf0dcf51c8e4cf2f8136195c2ebcee3492d8cbc911e030e07351e39d02 (★지금 판 = 86a1d36 `읽은시각` 커밋 · HEAD 와 바이트 동일)
              ↳ 도착 판 b3ce025 **24,407 B** · sha256 0b5f12afcedba44e845031cb39dd40d684804827615120ea50f842e3e34a377f(`읽은시각` 빈 칸 판) · `git log -- <경로>` = b3ce025 · 86a1d36 둘뿐
읽은스냅샷:    `_comp-import/live-Lumi-v2.dc.html` **695,034 B** · sha256 e96c83cb7663ebf6… · ⛔이 회차 재임포트 0 · 컴프 대조 0
---

# 보고 0322 — **오늘 면만 갈렸다 · 되돌리기는 0 줄 · 누수는 핸들이 아니라 읽기 전용 속성이었다**

## 0. 영수증

**① 발견**
- ★**교체(2b1f6e0)**: `web/todayShell.js`(순수 · `v2 ⇔ (q.s 없음 또는 'bored') ∧ 내 생일 있음`) + `web/app.js:7908` `case 'today'` 한 갈래(v2 면 `_situation`·`_todayEmphasis`·`_resultOpen` 먼저 지움 → `renderV2TodayStepsRoute()` · v1 줄 무변경) + 주석 둘. 파일 **넷**(§4-3 밖 0) · 새 글자·i18n·팩·엔진·백엔드 0.
- 갈래 표 **9/9**(R1~R9) · 보조 행 포함 **20/20**(홈 누름 R2·R3·R8-home · 생일 없는 R3-nobirth·R5-bored · 결과 복귀 R6-bored·R3/R4/R9-result · R8-leak) — DOM 표식(`.v2-step--1` · 3b focus 칩 · birthPicker · submit)으로 가름 · 3회 원자료 전문 동일(`_workspace/0321/after-3runs.txt`). 교체 전 판(86a1d36) 같은 자 = R1·R2·R6 **0/5**(v1 1d 가 섰다 → 바뀜 확인).
- ★v1 에 남는 길 **before == after 14/14 × 3회**(판정서가 요구한 5 칸 R3·R4·R5·R8·R9 + 보조 9) · 잠금 R8 == R8-direct · R9 == R3 · R9-result == R3-result.
- ★**R8 은 공허했다**(감독칸결함 ①) → R8-leak 이 샘을 문다(뮤테이션 대조).
- 걷기 R1·R2(`#/today` · `?s=bored` × 도구 4) **8/8** 걸음 ④ 도착 · 새로고침 복귀 4 · 임시 0 · 날글자 0 · 빈 칸 0(`_workspace/0321/walk-r1r2.txt`).
- 되돌리기 예행: worktree 에서 `git revert --no-edit 2b1f6e0` → `git diff 2b1f6e0~1 HEAD` **0 줄** · 트리 해시 `aff955e2…` 둘이 같음 · worktree 수 230 → 231 → **230**(`_workspace/0321/revert-rehearsal.txt`).
- ★**누수**: 원인 모형(남의 핸들)은 **절반** — 4099c97 이 삼키던 실패를 던지게 했고(주입 대조 +1 → 빨강), prune 이 「Removing 231」을 찍고도 **2 만** 지운 것에서 진짜 원인이 드러났다 = 관리 폴더의 **읽기 전용(R) 속성**(Git for Windows 가 못 지움 · MSYS `rm` 은 지움) → fa841b3 이 내가 만든 관리 폴더만 R 을 풀고 지운다. prune 2차 **232** 지움 → `.git/worktrees` **1**(`C:/tmp/lumi-base-036ded1` · 산 것).
- 관측자 **29 파일**(판정서 24 · 감독칸결함 ②) — 게이트 안 렌더 1(flow-qa) · 정적 4 · ★**게이트 밖에서 조용히 v2 를 v1 1d 로 믿고 잴 렌더 도구 10**(`_workspace/0321/today-observers.txt` · 고치지 않음).

**② 수(분자/분모)**

| 무엇 | 값 | 원자료 |
|---|---|---|
| §5 1 HEAD 빨강 | 모듈 없음 **1 파일**(`ERR_MODULE_NOT_FOUND` · exit 1) | `_workspace/0321/red-head.txt` |
| 뮤테이션(갈래 식 셋) | `bored` 빼기 fail 3 · 생일 조건 빼기 fail 3 · `!s` → `s === ''` fail 2 | `_workspace/0321/mutation.txt` |
| 갈래 표 | **9/9** · 보조 포함 20/20 · 교체 전 0/5 | `_workspace/0321/route-table.txt` |
| before == after | **14/14** × 3회 · 원자료 3회 동일 20/20 | `_workspace/0321/after-3runs.txt` · `before-3runs.txt` |
| 되돌리기 | diff **0 줄** · worktrees 230→231→230 | `_workspace/0321/revert-rehearsal.txt` |
| 게이트 r1·r2(2b1f6e0) | 전수 **2359/2360** × 2 · qa **39/1** × 2 · flow-qa 0 · 완주 4/4 · 면 0/9 · 흔들림 0/9 · 원자료 6 파일 r1 == r2 | `_workspace/0321/gate-compare.txt` |
| 게이트 r3(9cb88b8) | 전수 **2360/2360** · qa **40 PASS · 0 FAIL · 7 WARN · 3 SKIP** | `_workspace/0321/gate-r3/` |
| 누수 단독(옛 생산자) | **+0**(230→230) · 주입(ORIG_HEAD) **+1** · 주입(R) **+1** | `leak-red.txt` · `leak-red-injected.txt` · `leak-ro-mutation.txt` |
| 새 생산자(fa841b3) | 주입 R 초록 +0 · 주입 없음 +0 · 주입 핸들 **빨강** +1(모르는 원인은 던진다) · 전수 1회 233→233 · qa 1회 233→233 | `leak-ro-mutation.txt` · `_workspace/0321/leak-lock/exit-codes.txt` |
| prune | 1차 dry-run **231** → 실제 지운 것 2(R) · 2차 **232**/232 → 뒤 **1** · 산 것 목록 안 **0**(두 목록 모두 `lumi-base` 는 머리 주석 한 줄뿐) | `prune-list.txt` · `prune-after.txt` · `prune-list-2.txt` · `prune-after-2.txt` |
| 관측자 | 29 파일 · 게이트 안 렌더 1 + 정적 4 · 게이트 밖 v1 전제 렌더 **10** | `today-observers.txt` |

**③ 지시서와 충돌**: 감독칸결함 ①②③(머리). 그리고 판정서 §5 6 「뒤 수 = **1**(+이 회차가 살려 둔 것)」은 1차 prune 에선 **230** 이었다 — R 속성 때문에 prune 이 지우지 못했다. 2차(R 풀고)에서 1. 그 사이 **손으로 지운 잔여 2**(§5 표 7 · 이름 원자료 불완전).

**④ 판단**: (가) 교체로 빨개진 시험이 **0** 이라 (a) 옮김 커밋은 **안 만들었다**(예외 목록 0). (나) 게이트 r1·r2 의 W1 빨강은 교체 무관(교체 전 판 86a1d36·ee369ae 에서 같은 빨강 · 4f62334 에서 초록 · `_workspace/0321/guard-red-origin.txt`) → 메인이 9cb88b8 로 칸 하나 이스케이프. (다) 누수는 R 만 풀고 **재시도·대기 0** — 모르는 원인(핸들)은 여전히 던진다.

**⑤ 게이트**: r1·r2 = 위 ② · r3 = 9cb88b8 전수 **2360/2360** · qa **40/0**(7 WARN · 3 SKIP) · 314s · 345s · status 0→0 · 비Lumi 13→16 · worktrees 1→1 · **늦음 줄**(0321 §3 6): r1 `늦음 0(대조군) · 최대 9407ms / 2500(끊음 판 「모임에 합류하기」)` · r2 `늦음 1(대조군 「모임에 합류하기」 3729 / 2500) · 최대 4990ms / 2500(끊음 판 같은 걸음)` · r3 `늦음 0(대조군 RW2·RW5) · 최대 대기 431ms / 5000(RW5 「모임에 합류하기」 · 보임) · 끊음 판 안보임 20,015 · 20,005ms(설계대로)`. RW2·RW5 시험 시간 / 90% 선: r1 194,659 · 98,829 · r2 176,782 · 102,176 · r3 58,731 · 60,418 ms(선 216,000 · 270,000 — 넘은 판 0).

## 1. 조건 표 (0321 §5)

| # | 0321 이 시킨 것 | 이행 증거 위치 | 확인 |
|---|---|---|---|
| §5 0 | 도착 · `읽은시각` | b3ce025(도착) · 86a1d36(`읽은시각 2026-09-29T20:29+09:00`) | ☑ |
| §5 1 | 시험 먼저 빨강 · 교체 전 DOM 원문 3회 동일 · 430px 캡처 | `_workspace/0321/red-head.txt`(1 파일 · exit 1) · `_workspace/0321/before-3runs.txt`(11 칸 × 3회 동일 · HEAD 86a1d36) · `_workspace/0321/before-run{1,2,3}/` · `_workspace/0321/before/` | ☑ · ⚠️before 창 시작 status **1**(스크래치 밖 시험 파일이 먼저 있었다 · 창 끝 1 · 저장소 쓰기 아님) |
| §5 2 | 교체 커밋 하나 · 파일 넷 · 본문 R1~R9 · 「오늘 결과가 바뀐다」 · push 0 | 2b1f6e0(`web/todayShell.js` · `web/todayShell.test.js` · `web/app.js:190`·`:7908-7920` · `web/screens/v2-today-steps.js:3-4`) · 커밋 본문 갈래 표 9 줄 · A1 금지 문구 0 | ☑ |
| §5 3 | 갈래 표 실측 DOM 표식 · 430px | `_workspace/0321/route-table.txt`(9/9 · 20/20) · `_workspace/0321/routes/` · `_workspace/0321/after-run{1,2,3}/` | ☑ |
| §5 3 | before == after `cmp` 3회 | `_workspace/0321/after-3runs.txt`(14/14 × 3) | ☑ |
| §5 3 | R1·R2 걸음 ①→④ | `_workspace/0321/walk-r1r2.txt`(8/8 · skeleton 0 · raw 0 · empties 0) · `_workspace/0321/walk/` | ☑ |
| §5 3 | 되돌리기 예행 | `_workspace/0321/revert-rehearsal.txt`(diff 0 줄 · 230→230) | ☑ |
| §5 4 | 게이트 두 회차 · 늦음 줄 · 빨간 시험 가름 | `_workspace/0321/gate-r{1,2}/` · `_workspace/0321/gate-compare.txt` · 가름 = 교체 빨강 **0**(W1 은 교체 무관 · `_workspace/0321/guard-red-origin.txt`) | ☑ · ⚠️W1 빨강 1 × 2 → 9cb88b8 → r3 |
| §5 4 | (a) 옮김 별 커밋 | 해당 없음(교체 빨강 0) | ☑ |
| §5 5 | 관측자 목록 · 고치지 않음 | `_workspace/0321/today-observers.txt`(29 파일 표) | ☑ |
| §5 6 | 울릴 것 먼저 · 원인 원자료 · 생산자 고침 · 잠금 · prune | 단독 +0 `_workspace/0321/leak-red.txt` · 주입 +1 `leak-red-injected.txt` · 원인 `lock-probe.txt` · `leak-cause.txt` · 4099c97 · fa841b3(`tools/measure/0232-coverage.test.mjs:63-107`) · 잠금 `leak-fix-mutation.txt` · `leak-ro-mutation.txt` · `leak-lock/`·`leak-lock-4099c97/` · prune `prune-list.txt`·`prune-after.txt`·`prune-list-2.txt`·`prune-after-2.txt` | ☑ · ⚠️단독 +1 재현 실패 · 주입으로 울림 |
| §5 7 | 0322 보고 | 이 파일 | ☑ |
| (호출) | 확인 게이트 r3 단독 · 위생 ⑤ | `_workspace/0321/gate-r3/`(`exit-codes.txt` · `node-test.txt` · `qa-gate.txt` · `nonlumi-{start,end}.txt`) · 창 동안 저장소 쓰기 0 · 초안 = 세션 스크래치 | ☑ |

## 2. 감독 예상 대조(0321 §7 · §1 P7 · 발주 요약 줄)

| 예상 | 실측 | 가름 |
|---|---|---|
| 이행 커밋 **3~4** | **3**(2b1f6e0 · 4099c97 · fa841b3) · 메인 9cb88b8 은 이행 밖 | 맞음 · 누수가 1 이 아니라 2(모형 절반) · (a) 옮김 0 |
| HEAD 빨강 = 모듈 없음 **1 파일** | **1** | 맞음 |
| 갈래 표 **9/9** · before/after **5/5** | 9/9 · **14/14**(5 요구 + 보조 9) | 맞음 |
| R8 이 다르면 다른 전역이 샌다 | R8 **같음** — 그러나 공허(감독칸결함 ①) · R8-leak 으로 잠금 | 예상의 전제(R8 이 샘을 본다)가 틀렸다 |
| 게이트 교체 뒤 빨강 전수 **0~2** · qa **0 FAIL** · flow-qa **0** | 교체 빨강 **0** · 전수 빨강 1(W1 · 교체 무관) · qa **1 FAIL**(같은 W1) · flow-qa 0 | 교체 축 맞음 · qa 축은 폭 밖(원인 = 0320 보고 칸 · 감독 예상 모형 밖) |
| 관측자 **24** 중 게이트 안 **3~6** | **29** · 게이트 안 5(렌더 1 · 정적 4) · 제품 포함 6 | 폭 안 · 분모 틀림(감독칸결함 ②) |
| 누수 단독 **+1** 재현(95%) | 단독 **+0** · 전수 4회 +0 · 주입으로 +1 | ✗ — 재현 실패 · 울릴 것은 주입으로 만들었다 |
| (0320 원인 미확인 · 작업 트랙 모형 = 핸들) | 핸들은 같은 꼴을 만든다(주입) · 야생 232 의 실제 원인 = **R 속성** | 절반 |
| prune **227 ± 4** | 1차 **231** · 2차 **232** | ✗ 폭 밖 위(231 = 227 + 4 경계 · 232 는 밖) — 이 회차 주입·예행이 더했다 |
| 산 것 prune 목록 **0** | 0 / 2 목록 | 맞음 |
| 뒤 수 **1** | 1차 뒤 230(R) · 2차 뒤 **1** | 두 번 만에 |
| 되돌리기 diff **0 줄** | 0 | 맞음 |
| (§1 P7) 위험 = `_situation` 샘 · 생일 없는 고리 | 샘 0(R8-leak) · 고리 0(R5·R5-bored v1 폼) | 맞음 |

## 3. 계측

- 창(전부 단독 · 차례): before 20:38:18~20:40:17(86a1d36) → 2b1f6e0(20:42:47) → after 3회 ~20:56:04 → 되돌리기 예행 21:18:37 → 누수 단독 21:21:40 → 게이트 r1 21:22:57~21:46:38 · r2 21:46:40~22:09:31 → W1 출처 22:10:25 → 원인 탐침 22:13 → 주입 22:15 → 4099c97(22:18:05) → 잠금 22:18:18~22:32:12 → prune 1차 22:32:43 → R 주입 대조 22:36 → 원인 22:39 → fa841b3(22:40:07) → 잠금 22:40:21~22:53:50 → prune 2차 22:54:17 → 9cb88b8(22:56:57) → **r3 22:59:21~23:10:28**.
- 게이트 창 status / worktrees / 비Lumi: r1 0→0 · 230→230 · 15→14 · r2 0→0 · 230→230 · 16→18 · r3 0→0 · 1→1 · 13→16.
- 시험 수: 2345(4f62334) → **2360**(2b1f6e0 · todayShell 시험 더함) — r3 2360(r1·r2 와 같은 수 · 이름 집합 대조는 안 함).
- ★**측정기 변경**(실행 규칙 6): 누수의 「매 전수 +1」(0320) ↔ 이 회차 +0 — 전사 ✗(0320 원자료 228 · 이 회차 230) · 측정기 ✗(같은 `ls .git/worktrees`) · 대상 ✗(생산자 2b1f6e0 까지 무변경 · 단독 +0 은 옛 생산자에서) · **시점 ○** — R 이 붙는 시점(수십 분 산 폴더에 붙고 수 초 산 폴더엔 없음 · `leak-cause.txt` §7)과 V4 창(수 초)이 겹칠 때만 는다는 추론. 붙이는 주체는 모른다.

## 4. 못 본 것

- R 속성을 **누가 붙이나**(범위: `attrib` 로 결과만 · 프로세스 추적 도구 없음 · `web/`·`.git/refs`·`_workspace/0321` 에도 R 이 있다).
- 실환경에서 ORIG_HEAD 를 잡는 핸들(범위: 주입으로 같은 꼴만 · 핸들 도구 없음).
- 관측자 10 도구를 **실제로 돌려** 멈추는가 · 수가 어떻게 바뀌나(범위: 코드 읽기 추론 · ⛔고치지 않음 · 0321 §5 5 는 목록만).
- `#/today` 를 변수·조립 문자열로 여는 도구(범위: grep 리터럴 `#/today([^/]|$)` 만).
- `.md` 3 파일(`lumi-direct`·`lumi-screens` SKILL · `0286` 픽스처) 본문(범위: 파일 이름만).
- GA4 v1 ↔ v2 오늘 이벤트(범위: 안 셈 · 0321 §6 6 ④).
- 게스트 다리 `web/join.js:428` 실착지(범위: 코드 읽기 · 「연령 동의만 있고 생일 없음」 → R5 추론 · 걷지 않음).
- vi(범위: ko).
- 손으로 지운 잔여 2 의 **이름 둘**(실재: 235(22:38:49 · `leak-ro-mutation.txt`) → 233(22:40:21 · `leak-lock/exit-codes.txt`) · 원자료에 이름이 남은 것은 `lumi-cov-mut5` 손 지움 한 줄(`leak-cause.txt` §5) · 이름이 뒤 회차에 재사용돼 이름 단위 추적 불가).

## 5. `감독자리:`

| # | 자리 | 무엇 | 근거 |
|---|---|---|---|
| 1 | ★게이트 밖 v1 1d 전제 렌더 도구 **10** | `tools/choice-effect.mjs` · `tools/comp13-render-probe.mjs` · `tools/copy-reach.mjs` · `tools/measure/0248-seat-census.mjs` · `tools/parity-capture.mjs` · `tools/retap-audit.mjs` · `tools/verify-headers.mjs` · `tools/verify-tap-hit.mjs` · `tools/verify-w3-lead.mjs` · `tools/wordbreak-sweep.mjs` — 생일을 심고 `#/today`(·`?s=bored`)를 열어 v1 1d 버튼·아트보드를 기대한다. 교체 뒤 **v2 를 v1 이름으로 재거나 멈춘다** · 게이트는 안 운다(시험은 상수·순수만 import). 처분 후보: 주소를 v1 이 남는 길로 옮기기(불가 — 생일 있는 1d 는 이제 어디에도 없다) · 도구를 v2 로 다시 쓰기 · 퇴역 표시. ★특히 `wordbreak-sweep` 은 `render-coverage` 가 `#/today` 커버를 세는 자다(돈다 ≠ 맞는 껍질을 잰다) | `_workspace/0321/today-observers.txt` 행 1·3·4·5·7·9·12·13·14·15 |
| 2 | ★`tools/render-coverage.mjs:165·179` 면제 해제 약속 **발동** | 「①~④ 가 다 서서 `#/today` 를 갈아 끼우는 회차에 이 면제를 내린다(그때 링크가 생긴다)」 — 조건은 섰다. ⚠️그러나 약속의 전제(링크가 생긴다)는 **틀렸다**: 교체는 `#/today` 라우트가 v2 를 그리게 했을 뿐 **`#/v2/...` 로 가는 링크는 여전히 0** → 면제를 그대로 내리면 `noEntry` 에 `v2` 가 들어가 빨개진다. 갈래: 면제 사유를 「`#/today` 가 대신 서고 `#/v2/today` 는 옛 주소로만 남는다」로 고쳐 존치 · 또는 `#/v2/today` 를 `#/today` 로 넘기고 면제를 내린다 | `tools/render-coverage.mjs:160-179` |
| 3 | 「모임에 합류하기」 두 회차 연속 늦음(보통 게이트) | 0321 r1 끊음 판 **9407ms** / 2500 · r2 대조군 **3729** + 끊음 판 4990 · r3 **늦음 0**(RW5 대조군 「모임에 합류하기」 431ms / 5000 · 보임) → 대조군 기준 연속은 r3 에서 끊겼다. 0321 §3 6 「같은 걸음이 보통 게이트 두 회차 연속」 — r1 은 **끊음 판**의 `진입`(끊는 자리보다 앞 걸음이라 같은 측정)이라 대조군만 세면 r2 한 회차다. 셈을 어느 쪽으로 할지가 감독 자리 · 늦음이면 하네스가 아니라 제품(합류 폼) 성능 신호 | `_workspace/0321/gate-compare.txt` · `_workspace/0321/gate-r3/node-test.txt` |
| 4 | R 속성을 붙이는 주체 미상 | 이 기계에서 폴더에 R 이 뒤늦게 붙는다(`web/` · `.git` · `.git/refs` · `.git/worktrees` · `_workspace/0321`). 생산자는 제 것만 풀게 했다 — 다른 도구(worktree 쓰는 측정기 · `git stash` 류)가 같은 벽에 부딪힐 수 있다. 저장소 밖(OS·동기화·백신) 조사는 K4 성격일 수 있다 | `_workspace/0321/leak-cause.txt` §2·§7 |
| 5 | `web/app.js:180` 주석 낡음 | 「걸음 B — 문 뒤의 `#/v2/today`. ⛔v1 화면 어디서도 안 부른다」 — 이제 `#/today` 가 부른다(`:7914`). 말 한 줄 · 교체 커밋 §4-3 이 「주석 둘만」이라 안 고쳤다 | `web/app.js:180` · `:7914` |
| 6 | §10 관찰 — 생일 없는 첫 사용자 | `#/today`(v1 폼) → 생일 넣고 제출 → **v1 결과**(`#/today?r=1` · 생일이 부산물로 저장) → 새로고침·재방문 = **v2 오늘 면 걸음 ①**. 같은 날 한 사람이 v1 결과와 v2 결과를 **둘 다** 본다(다른 엔진 · 다른 문구). 막다른 길은 아니다 | `_workspace/0321/r5-revisit/R5-revisit.meta.json` · `R5-revisit.submit.json` |
| 7 | 손으로 지운 잔여 2 | prune 이 R 때문에 못 지운 사이 작업 트랙이 MSYS `rm` 으로 2 항목을 지웠다(235 → 233). 저장소 밖 행위 아님(`.git/worktrees` 관리 항목 · 폴더 없는 것) · 그러나 판정서 §5 6 은 prune 한 번만 적었다 — 사후 기록 | §4 마지막 줄 |

<!-- ─────────────── 상세 ─────────────── -->

## A. 원자료

| 명령 | 산출 | 종료 |
|---|---|---|
| `node --test web/todayShell.test.js`(86a1d36) | `_workspace/0321/red-head.txt` | 1 |
| `sh _workspace/0321/before.sh` · `after.sh`(capture.mjs × 3) | `before-run{1,2,3}/` · `after-run{1,2,3}/` · `before-3runs.txt` · `after-3runs.txt` | 0 |
| `node _workspace/0321/route-table.mjs` | `route-table.txt` | 0 |
| `node _workspace/0321/walk-today.mjs` | `walk-r1r2.txt` · `walk/` | 0 |
| worktree revert 예행 | `revert-rehearsal.txt` | 0 |
| `sh _workspace/0321/gate.sh r1`·`r2` | `gate-r{1,2}/` · `gate-compare.txt` | 전수 1 · qa 1 · 나머지 0 |
| `node --test tools/measure/0228-guard.test.mjs` × 3 판 | `guard-red-origin.txt` | 86a1d36·ee369ae 1 · 4f62334 0 |
| `lock-probe.ps1` · `lock-inject.ps1` · `lock-inject-ro.ps1` | `lock-probe.txt` · `leak-red-injected.txt` · `leak-fix-mutation.txt` · `leak-ro-mutation.txt` | 표 안 |
| `sh _workspace/0321/leak-lock.sh`(4099c97 · fa841b3) | `leak-lock-4099c97/` · `leak-lock/` | 전수 1 · qa 1(둘 다 W1) |
| `git worktree prune --dry-run` · `prune` × 2 | `prune-*` | 0 |
| `sh <스크래치>/gate-r3.sh`(9cb88b8) | `_workspace/0321/gate-r3/` | 전수 0 · qa 0 |

### A-1. r3 exit-codes 전문

```
head 9cb88b8 · start 2026-09-29T22:59:21+0900 · status 0 · .git/worktrees 1 · worktree list 2
start 비Lumi node 13 · CPU합 502.3s · Lumi node 0
node-test exit=0 sec=314
  after node-test .git/worktrees 1
qa-gate exit=0 sec=345
  after qa-gate .git/worktrees 1
end 비Lumi node 16 · CPU합 539.9s · Lumi node 0
end 2026-09-29T23:10:28+0900 · status 0 · .git/worktrees 1 · worktree list 2
```

### A-2. r1·r2 W1 빨강 전문(한 줄)

```
✖ W1 — ★가드 안(`seq ≥ 228`) 어긋난 행 **0**
  actual: [ '.Lumi_doc/supervisor/0320-report-late-is-not-stopped-kenny-said-yes.md:56 4≠3' ]
```
원인: `0320` 표 칸 안 `「공유|저장」` 의 `|` 가 칸 경계로 읽혀 칸 4 ≠ 머리 3. 출처 ee369ae(0320 보고 자신) — 0320 게이트는 그 전 판 4f62334 에서 돌아 이 빨강을 못 봤다(보고가 자기 게이트 뒤에 들어온다).
