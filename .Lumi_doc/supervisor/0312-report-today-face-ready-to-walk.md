---
seq:        0312
방향:        report
트랙:        코드
선행:        0311
발신:        2026-09-28T21:35+09:00
              ↳ ★**잰 방법**: 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-09-28T21:32+0900`(보고 쓰기 시작) · 이 파일을 든 커밋의 작성 시각 `21:35:11 +0900`(`git log -1 --format=%ad --date=iso -- <이 파일>` · `--amend` 는 작성 시각을 안 바꾼다) — 첫 판에 적은 21:40 은 안 잰 값이라 잰 값으로 바꿨다(푸시 전 `--amend` 둘 · 옛 해시 ad0516c 는 이력에 없다).
상태:        닫힘
닫힘사유:     0313 판정(2026-09-28 · director) — 감독자리 16행 처분(Kenny 0) · 감독칸결함(§12-4 6 E버킷 = 못 움직이는 자) 수락 = 내 발주 결함 · 2차 걷기 오늘 면 30장에서 새 결함 일곱(D1~D7) → K-001 아직 · 0313
판단:        0311 §5 1~8 · §11-2 · §12-4 는 이 웨이브 커밋 **29**(감독 문서 3 제외)로 이행됐다 — **예외 둘**: §5 6 qa-2(고정 포트 셋)는 **미이행**(4191 둘 · 4193 하나 그대로 · `88abfef` 는 SKILL 문장만) · qa-1(부하 흔들림)은 **이 회차에 다시 났다**(r2 RW2) · 나란한 장은 0310 스크립트를 고친 판(`openReport` 핀 · 시각 기본값 제거)으로 47장 · 게이트 두 회차의 **유일한 차이 = RW2 하나**(대기 예산 2500ms 를 2517ms 로 17ms 넘김 · 단독 3/3 초록 11s) ⇒ 네 원인 중 **측정 흔들림**(스위트 안 병렬 부하) · qa-gate tests 축은 **335·357초**로 600초 상한과 멀다(이중 발견 해소 뒤 전수 289·313초) · 죽은 CSS 는 게이트 두 회차를 3f92e3a 에 묶으려고 **안 지웠다**(감독자리로).
감독칸결함:    §12-4 6 「E버킷 전·후」는 RC17-E 가져오기로 **원리적으로 못 움직이는 자**다 — E버킷은 v1 정본 아트보드 74 의 미구현 수이고 RC17-E 는 incoming 판이라 **15 → 15** 가 계산 전에 정해져 있다 · 움직인 자는 incoming 행(판 6 → 10 · 착지 3 → 7 · 미구현 0 → 0)이다(원자료 `_workspace/0311/ebucket/` 두 파일 diff 2줄).
Kenny자리:    **없다** — 0311 §7 ③(director 가 `_workspace/0311/compare/today-*.png` 로 다시 걷고 결함 0)이 먼저다 · ④ 게이트 두 회차는 섰다(RW2 흔들림 1 · 오늘 면 축 무관). K-001 은 ③ 판정 뒤.
읽은지시서:    .Lumi_doc/supervisor/0311-order-finish-today-before-the-walk.md · **18,416 B** · sha256 4b19ee4e3036a0101dc46f2817b9ab181d539474e33060ae18517890771ffb07 (★도착 판 · 커밋 8bf9a83)
              ↳ 지금 판 **36,572 B** · sha256 e95fd237ccbd0609a001959222a75a20604701fcdaa5756ff71a538f6362f898 (§10 9d8c562 · §11 69d6fc1 · §12 2c34020 뒤 · HEAD 3f92e3a 와 같다)
읽은스냅샷:    `_comp-import/live-Lumi-v2.dc.html` **695,034 B** · sha256 e96c83cb7663ebf6… · `_comp-import/incoming/RC16-D-today-steps.dc.html` **72,417 B** · sha256 ee77ff06e9790d7a… · `RC17-E-steps.dc.html` **26,093 B** · sha256 1ac8a2e420ebc12e… · `RC17-E-copy.dc.html` **5,904 B** · sha256 722275444c842f53… (⛔이 보고 회차 재임포트 0 · RC17-E 가져오기는 609a4dc)
---

# 보고 0312 — **오늘 면은 걸을 준비가 됐다 · 게이트 두 회차 · 나란한 장 47**

## 0. 영수증

**① 발견**
- 나란한 장 **47 / 47** · 화면 캡처 42 · 캡처 없음 0 · ★**같은 바이트 캡처 2** — 둘 다 align 표본(펜듈럼 01-18) ↔ 펜듈럼 표본(01-01)의 걸음 ①·② · 화면 글자도 **같다**(`_workspace/0311/compare-dup-probe.txt` · same text true 2/2) ⇒ 하네스 인공물(상태 누수)이 아니라 **날이 달라도 ①·② 글자가 안 바뀐다**는 제품 사실 · align 을 빼면 0.
- 리포트 날글자 `{…}`·`[{` = **0**(표본 다섯 · 앱 길 핀 · `face report … rawSlots=0` 5줄) — 0310 캡처의 `{when}` 은 하네스(손 핀) 인공물이었다(`b098adc` 가 가름).
- 리포트 성별 모름 표본 셋의 「모르는 것」 층 문장 「10년 운은 방향을 정하지 않고 **두 경우를 다 적었어요**」 ↔ 같은 화면의 대운 **한 줄** — 말과 부품이 어긋난다(`_workspace/0311/compare/report-hour-nogender-daeun.png` 오른쪽 아래 · P1 KNOWN_FALSE 1키로 묶여 초록).
- `_workspace/noop-test.mjs` 가 경로 없는 `node --test` 에 **발견된다**(11s · 두 회차 다 · 시험 수 2304 에 안 들어가고 파일 줄만 뜬다).

**② 수(분자/분모)**

| 무엇 | r1 21:01~21:14 | r2 21:14~21:28 |
|---|---|---|
| `node --test` | **2304 / 2304 · fail 0** · 289s | **2303 / 2304 · fail 1**(RW2) · 313s |
| `qa-gate` | 40 PASS · 0 FAIL · 7 WARN · 3 SKIP · 335s | 39 PASS · **1 FAIL(tests 2303/2304 · RW2)** · 7 WARN · 3 SKIP · 357s |
| 완주 오늘 | 4/4 · 새로고침 복귀 4/4 | 같다(파일 바이트 동일) |
| 면 완주 `0282-faces-walk` | 멈춤 0/9 · 빈 값 0 · 흔들림 0/9 · 임시 2 | 같다(바이트 동일) |
| 톱니 v2 · v1 | 금지어 문장 0/451 · 핀 0 · 같다 / 핀 977 · 같다 | 같다(바이트 동일) |

- E버킷(§12-4 6): 전 **15** / 74(6345b5c = 609a4dc~1 · worktree `C:\tmp`) → 후 **15** / 74(3f92e3a) · incoming 판 6 → 10 · 착지 3 → 7 · 미구현 0 → 0.
- 커밋 `43da711..HEAD` **32** = 감독 문서 3 + 작업 29(§5 21 · §11-2 4 · §12-4 3 · 하네스 위생 1).

**③ 지시서와 충돌**: §5 6 qa-2 미이행(`tools/measure/0282-faces-walk.mjs:34`·`tools/comp13-render-probe.mjs:27` = 4191 · `tools/measure/0303-compare.mjs:37` = 4193) — 이 회차에 안 고쳤다(게이트가 그 도구를 돌리는 중이었다 · 커밋하면 두 회차의 대상이 갈린다).

**④ 판단**: r1↔r2 차이 = RW2 하나 · 네 원인 — 전사 ✗(원자료 파일에서 셈) · 측정기 변경 ✗(같은 `_workspace/0311/gate.sh`) · 대상 변경 ✗(같은 HEAD 3f92e3a · status 0 둘 다) · 시점 — 같은 날 13분 차 · 남는 것 **스위트 안 병렬 부하**: RW2 가 전수 안에서 73s(r1)·123s(r2) · 단독 10.7~12.2s · 실패 원문 「"모임에 합류하기" 2517ms / 예산 2500ms」 · 단독 3/3 초록(`_workspace/0311/gate-r2/round-walk-solo-{1,2,3}.txt` · 최악 336~410ms). 0310 의 RW5 와 같은 부류(`round-walk.test.mjs` 대조군 대기 예산) — 다른 에이전트 부하 없이도 난다.

**⑤ 게이트**: 위 표. 원자료 `_workspace/0311/gate-r1/`·`gate-r2/`(파일 전문 + `exit-codes.txt`).

**0311 §6 예상 ↔ 실측**: 커밋 12~18 → **21**(§5 만)/29(전체) 폭 밖 · 라벨만·값 없음 HEAD 울림 8~20 → **7**(밖 · 감독 §11-5 가 이미 셈) · `{…}` 표본 2 → **2** 맞음 · 대운 트레이스 「이미 든다」 → **안 든다**(§11) · T4 팩에 없음 → **없음** 맞음 · 렌즈 버튼이 걸음으로 세어져 울 것 → **안 울었다**(결과 카드에 `data-step` 0 · 170f36e).

**못 본 것**: 색·크기·여백 판정(범위: 나란한 장 47 — 판정 아님) · 궁합 리포트 화면(범위: 코드에 화면 없음 · 장은 「화면에 없다」) · worktree 네 조합(범위: 같은 HEAD 두 회차 + RW2 단독 3판) · vi(범위: ko 만) · 시각 있는 만세력 화면(범위: 후보표 almanac = birthTime unknown · 함수 수준 S11 만).

**감독자리** — §5 표(16행 · 오늘 7 · 리포트 3 · 보드·궁합 3 · 하네스 3).

## 1. 조건 표

| # | 0311 이 시킨 것 | 이행 증거 위치 | 확인 |
|---|---|---|---|
| §5 0 | 도착 커밋 · `읽은시각` | 43da711(`읽은시각 17:01`) | ☑ |
| §5 1 | 장 읽는 자 전수(06·09 개정 뒤) | `_workspace/0311/chapter-readers.txt`(44 파일) · `_workspace/0311/chapter-readers-run.txt` 353/353 | ☑ |
| §5 2-a | 걸음 ① = 4a · 빈 알약 0 · 한 글자 0 · 「오늘의 도구」 1 | bb209e1 · 0c5d4a3 · dbc638b · `web/v2TodayPairs.test.js:213` L1 | ☑ |
| §5 2-b | ③ 뽑기 전 따로 선 화면 · 3/4 · 걸음 2 요약 줄 1 | ca544ac · `web/v2TodayPairs.test.js:230` A2 · `web/v2TodayFace.test.js` F3 | ☑ |
| §5 2-c | 정방향 알약 · 뒷면 셋 · 알약 3(섞임 + 전부 정방향 표본) | 8420a23 · e720479 · `web/v2TodayPairs.test.js:267` A3(crystal = allUp) | ☑ |
| §5 2-d | T4 — 팩에 없으면 멈추고 적는다 | 안 지었다 · `_workspace/0311/probe-combo-0312.txt`(트레이스 combos 3 · 팩 다섯 combo/between 키 0 — 범위: 키 이름만 · 값 글자 미확인) → 감독자리 | ☑ |
| §5 2-e | 만세력 기둥 값 · 라벨 수 = 값 수 | cc9a0be · 3631385 · `web/v2TodaySteps.test.js` S11 | ☑ |
| §5 2-f | 8-4 여백 토큰 · 8-5 align 표본 | bfc158a · `web/v2TodayPairs.test.js:297` A4 · align = 펜듈럼 1990-05-17 10시 2026-01-18(`_workspace/0311/shots.mjs` · 캡처 `_workspace/0311/compare/today-align-pendulum-*.png` · ④ 「같은 쪽을 가리켜요」) | ☑ |
| §5 2 새 잠금 | 「라벨만 있고 값이 없다」 · HEAD 빨강 먼저 | a3d9639 · `_workspace/0311/pairs-HEAD-red.txt`(7) · `_workspace/0311/mut-*.txt` | ☑ |
| §5 3-a | 날글자 잠금 · 앱 길/하네스 가름 | b098adc · `web/v2RawSlots.test.js:242` RS0 · `:250` RS1 | ☑ |
| §5 3-b | R2·R3·3b-1·3b-3(§11 로 좁힘) | 1f2c795 · 3eed533 · f24acc1 · 1126725 → 64a0ce3 | ☑ |
| §5 3-c | 표본 뽑음 넷 + 안 뽑음 하나 | f1bf9e2 · `web/v2ReportParts.test.js:616` P6 | ☑ |
| §5 4 | 렌즈 7g 모양 · 액션 무관 · 줄 나눔 · 이름 대비 | 170f36e · eff6cf0 · `web/v2BoardLensPick.test.js:199-275` L0~L5 · `web/v2BoardDress.test.js:177-224` W0~W4(최저 대비 5.38:1) | ☑ |
| §5 5 | 상대 보기 7f 옷 · 입력 칸 숨김 · 뒤로 단추 · 「나의 오늘」 토큰 · 「오늘 고정」 삭제 | 6345b5c · 358819d · `web/v2CoupleBack.test.js:208-246` K0~Q2 · `web/v2CoupleDress.test.js:224-258` V0~V4 | ☑ |
| §5 6 qa-1 | 흔들림 — 고치든 등재하든 수로 | **안 고쳤다** · 이 보고 r2 RW2 1회 · 단독 3/3 | ☐ 수만 |
| §5 6 qa-2 | 고정 포트 셋 → OS 할당 | **미이행** — `tools/measure/0282-faces-walk.mjs:34` · `tools/comp13-render-probe.mjs:27`(4191) · `tools/measure/0303-compare.mjs:37`(4193) | ☐ |
| §5 7 | 나란한 장 · 게이트 두 회차 | `_workspace/0311/compare-0312.mjs` · `_workspace/0311/compare-run.txt` · `_workspace/0311/compare/`(47) · `_workspace/0311/gate.sh` · `_workspace/0311/gate-r1/` · `_workspace/0311/gate-r2/` | ☑ |
| §5 8 | RC17-E 등재·가져오기·예외 표 | 609a4dc · 95c6b45 · 3f92e3a | ☑ |
| §11-2 0 | 장 읽는 자 + ds-bundle | b339fd0(583/0 · 어긋남 1 → 0) | ☑ |
| §11-2 1 | 글자 커밋 — 두 줄·`DAEUN_DIR_ORDER`·i18n 둘 삭제 | 64a0ce3 · grep `DAEUN_DIR_ORDER\|reportDaeunDir` web·i18n = 2줄 · 둘 다 부재 단언(`web/v2ReportWords.test.js:236-237`) · 코드·i18n 0(범위: 두 폴더) | ☑ |
| §11-2 2 | 수락 정정 — 한 줄 · 모양 == 시각 모름 | e320344 · `web/v2ReportParts.test.js:436` P5 · `:506` P7 | ☑ |
| §11-2 3 | 잠금 · 뮤테이션 검출력 | 06d114c · `web/v2ReportParts.test.js:549` P8(변이 6/6) | ☑ |
| §12-4 1·2·5 | 가져오기 · 등재 · 이식 대조 | 609a4dc(sha256 대조 · 새로 지을 것 0) | ☑ |
| §12-4 3 | design-requests 등재 + 니들 | 95c6b45(니들 9/9 · 원천 20/20) | ☑ |
| §12-4 4 | 카피 예외 7행 절대수 | 3f92e3a(대조됨 4 · 대조 불가 2 · 없음 1) | ☑ |
| §12-4 6 | E버킷 전·후 | `_workspace/0311/ebucket/pre-609a4dc~1.txt` · `_workspace/0311/ebucket/post-HEAD.txt`(15 → 15) | ☑ |

## 2. 감독 예상 대조(0311 §6)

| 예상 | 실측 | 가름 |
|---|---|---|
| 커밋 12~18 | **21**(§5) · 29(전체) | 폭 밖(위) — §8 「한 커밋 한 축」으로 글자/옷이 둘씩 갈렸고(2-a 3 · 2-c 2 · 2-e 2 · 3-b 4 · 4 2 · 5 2) · 3b-5 두 줄 3 커밋이 §11 로 되돌려졌다(1f2c795·3eed533·f24acc1 의 두 줄 몫 → 64a0ce3) |
| 라벨만·값 없음 HEAD 8~20 | **7** · 빈 알약 요소 0 | 폭 밖(§11-5 ⓐ 가 이미 적음) |
| `{…}` 표본 2 | **2**(손 핀 꼴) · 앱 길 0 | 맞음 |
| 대운 트레이스 이미 든다 | **안 든다** | 틀림(§11) |
| T4 팩에 없다 | 없다(키 이름 기준) | 맞음 |
| 렌즈 버튼이 걸음으로 세어져 울 것 | 안 울었다 — 결과 카드 `data-step` 0 · 걸음 세는 자 무접촉 | 틀림 — 전제 충돌이 생기지 않았다 |

## 3. 계측

- 게이트 명령 = 0310 `_workspace/0309/gate.sh` 그대로(경로만 `_workspace/0311/`) · 단독 · 차례(전수 → qa-gate → 완주 → 면 → 톱니 둘).
- 원자료 대조(요약 줄 아님): `walk-today`·`walk-faces`·`saw-v2`·`saw-v1` 네 파일 **바이트 동일** · qa 행 50 → ms 뺀 뒤 **다른 행 1**(tests) · `node --test` 시험 이름 집합 **2304 = 2304 동일**(r2 는 RW2 가 실패 요약에 한 번 더 뜬다).
- qa-gate tests 축 시간: qa 전체 335 / 357s(tests 축 단독 시간은 qa 출력에 없다 — 상한 = qa 전체) · 전수 단독 289 / 313s · 앞 회차 `_workspace/0311/gate-45/` 의 710s·9m26s 는 worktree 이중 발견(4577) 때 값 — ⇒ 600s 상한과의 거리는 **시험 자체 시간 약 300s** 가 지금 원인의 전부다.
- 가장 긴 시험(r1 · 시험 단위): RW2 73.0s · L0(오늘 짝) 64.4s · RS0 63.4s · L0 51.8s · F0 49.4s · W1 47.1s · RW5 45.4s · P4 42.5s — 브라우저 걷기들.
- E버킷: 두 실행 stdout diff **2줄**(incoming 판 줄 · 컴프 부재 니들 15 → 17종) · 나머지 바이트 동일 · 종료 0 둘.
- 나란한 장: 표 47행 = 오늘 24 + align 6 + 궁합 2 + 상대 보기 1 + 보드 4 + 리포트 5 + 대운 한 줄(9c) 4 + 궁합 리포트 1(화면 없음) · 핀 = `openReport` 가 지음(`trace.when` 단언 · 표본 원문 글자 대조 — 어긋나면 던진다) · 리포트 핀 상태 stored 4 · fresh 1 · 대운 이유: gender-unknown 3 · hour-unknown 1 · 없음 1(hour+gender).
- 스크립트 종료 코드 1 = 같은 바이트 2 때문(align 쌍) — 규칙대로 적는다.

## 4. 못 본 것

- 색·크기·여백이 컴프와 맞나(범위: 나란한 장 47 — 사람/감독 눈 · 이 보고는 대응표만).
- fullPage 캡처의 `position:fixed` 탭바가 문서 중간에 찍힌다(범위: `report-*.png` 눈으로 · 0310 과 같은 캡처 인공물로 봤다 · 실기기 미확인).
- RW2 흔들림의 원인이 대기 예산인가 앞 걸음 지연인가(범위: 실패 원문 한 줄 「2517ms / 2500ms」 · 로그 안 파고듦).
- 리포트 트랙의 `compare-0310` 결함 보고 원문(범위: `b098adc` 커밋 본문만 · 트랙 보고 파일 미확인).
- T4 조합 문장 — 팩 값 글자(범위: 다섯 팩 키 이름 `combo|between` · 값 안의 문장 미확인).
- 궁합 걸음 ① 7e ④ 두 카드 — 캡처로 봄(범위: `_workspace/0311/compare/couple-step1.png` · DOM 미확인).

## 5. `감독자리:`

| # | 자리 | 무엇 | 근거 |
|---|---|---|---|
| 오늘-1 | T4 조합 한 줄 | 트레이스 `tarot.combos` 3 인데 팩 문장 0 → 새 글자 = 감독 | `_workspace/0311/probe-combo-0312.txt` · `today-*-4-step3.png` ↔ 9b 「조합 한 줄」 |
| 오늘-2 | 4a 설명 줄 · 「일」 알약 | 컴프 4a 「오늘 무엇으로 볼지는…」 한 줄 · 요약 알약 「일」 — 화면 0 | `_workspace/0311/compare/today-*-1-step1.png` |
| 오늘-3 | 5a ① 카드 뒷면 아래 자리 이름 | 옮기면 「라벨만·값 없음」 잠금과 부딪힌다(8420a23 본문) | `today-dice-3p-step3-pre.png` |
| 오늘-4 | ③전 알약 둘 | 화면은 「타로 · 걸음 3 / 4」 머리 + 「걸음 2」 요약 **두 줄** · 컴프 4b~4d ③ 은 요약 한 줄(+ YES/partial 배지) · 9a 머리 줄 해석(§12-2)이 ③전까지 미치나 | `today-almanac-3p-step3-pre.png` · `today-pendulum-3p-step3-pre.png` |
| 오늘-5 | 토큰 이름 없는 컴프 값 | `--v2-accent-soft`(`public/assets/v2-report.css:82`) · 그 밖 목록은 각 옷 커밋 본문 | 3b-6 |
| 오늘-6 | 요약 줄 「 · 」 | 요약 값이 「{instrument} · {신호} · {interp}」 로 이어지며 말줄임에 잘린다 | `today-*-3p-step3-pre.png` |
| 오늘-7 | ①·② 가 날과 무관 | 같은 사람·도구 01-01 ↔ 01-18 에서 ①·② 글자 동일 — 의도인가 | `_workspace/0311/compare-dup-probe.txt` |
| 리포트-1 | ★팩 `report.r_precision.gender` | 「두 경우를 다 적었어요」 ↔ 대운 한 줄(§11) · P1 KNOWN_FALSE 1키로 묶음 · 「같은 말 두 번」(09장 규약 7) — 문장 교체 = 글자 결정 | `content/ko/_v2/report.json:25` · `web/v2ReportParts.test.js:316` |
| 리포트-2 | 죽은 CSS | 두 줄 배치 규칙 · `--own` 규칙 — 만드는 쪽 0(grep `web/`) · 이 회차 안 지움(게이트 대상 고정) | `public/assets/v2-report.css:196-201` · `:211-212` |
| 리포트-3 | 리포트 카드 정방향 알약 없음 | 코드가 역방향일 때만 배지를 단다(오늘 면 T3 와 같은 꼴) · ⚠️이 장의 뽑음 표본 넷은 카드 셋이 **전부 역방향**이라 장으로는 못 가른다 | `web/screens/v2-report-sections.js:418` · `report-hour-nogender.png` 「카드」 층 |
| 보드·궁합-1 | 7e ④ 걸음 ① | 「나의 오늘 / {상대}의 오늘」 두 카드 · 굴리기 · 「상대의 오늘 보기 ›」 입구 — 안 지음(S1 충돌 · 규칙 없음) | `couple-step1.png` · 6345b5c 본문 |
| 보드·궁합-2 | 렌즈 ③ 주의 쌍 둘 이상 | 쌍 알약을 안 세운다(장이 안 고름) | `web/screens/v2-board-lenses.js:436` |
| 보드·궁합-3 | 토큰 없는 숫자값 | 결과 카드 안쪽 16/18 · 18 · 점 7 | `public/assets/v2-board.css:179` · `:182` · `:223` · `public/assets/v2-couple.css:117` · `:163` · `:179` |
| 하네스-1 | RC17-E 반입 에이전트 중단 | API 사용량 한도로 전수 게이트 도중 종료 — 커밋 셋(609a4dc·95c6b45·3f92e3a)은 들어감 · 그 에이전트의 게이트 미관측 → 이 보고 두 회차가 그 커밋들을 포함한 첫 전수 | `_workspace/0311/gate-r1/` |
| 하네스-2 | 고정 포트 단독 도구 | 4191 둘 · 4193 하나(§5 6 qa-2 미이행) | 위 §1 |
| 하네스-3 | `_workspace/noop-test.mjs` | 경로 없는 `node --test` 가 발견한다(11s) | `_workspace/0311/gate-r1/node-test.txt` 첫 줄들 |

<!-- ─────────────── 상세 ─────────────── -->

## A. 원자료

| 명령 | 산출 | 종료 |
|---|---|---|
| worktree `C:\tmp\lumi-wt-ebucket-pre` @6345b5c → `node tools/comp-coverage-matrix.mjs` · 뒤 `git worktree remove` | `_workspace/0311/ebucket/pre-609a4dc~1.txt` | 0 |
| `node tools/comp-coverage-matrix.mjs`(HEAD) | `_workspace/0311/ebucket/post-HEAD.txt` | 0 |
| `node _workspace/0311/frames-probe.mjs` | 판별 프레임 목록(대응표 근거 · stdout) | 0 |
| `node _workspace/0311/compare-0312.mjs` | `_workspace/0311/compare-run.txt` · `_workspace/0311/compare/` | 1(같은 바이트 2) |
| `node _workspace/0311/dup-probe.mjs` | `_workspace/0311/compare-dup-probe.txt` | 0 |
| `node _workspace/0311/probe-combo.mjs` | `_workspace/0311/probe-combo-0312.txt` | 0 |
| `sh _workspace/0311/gate.sh r1` · `r2` | `gate-r1/` · `gate-r2/` | 표 §0 |
| `node --test tools/round-walk.test.mjs` × 3 | `_workspace/0311/gate-r2/round-walk-solo-{1,2,3}.txt` · 7/7 × 3 | 0 × 3 |

### A-1. RW2 실패 원문(r2)

`tools\round-walk.test.mjs:106` — `끊었는데 진입 에서 멈췄다 — 갈래 화면없음 · 사유 합류 폼이 안 뜬다` · `'진입' !== '개시'` · 123,223 ms · 대기 실측 「"모임에 합류하기" 2517ms / 예산 2500ms」. 같은 r2 의 qa-gate 안 전수에서도 같은 시험이 빨강(110,324 ms) — **두 번 연속** 부하 아래에서 졌다 · r1 에선 두 번 다 초록(최악 495ms).

### A-2. compare-0310 에서 고친 것

① 리포트 핀 = `web/v2ReportPin.js openReport` 가 짓는다(판단자만 주입 · `trace.when` 단언) ② 시각 기본값 인자 제거(표본 시각 그대로) ③ 표본 = `web/v2ReportParts.test.js` SAMPLES 다섯(원문 글자 대조) ④ 궁합·보드·상대 보기 온보딩 타이핑 + 옷 파일 대기 ⑤ 컴프 = 정본 + RC16-D + RC17-E(9a 펜듈럼 ② 반응 · 9b ③후 · 9c 대운 한 줄 · 9d n=3·4) ⑥ 같은 바이트 판정 md5 → sha256 · 있으면 종료 1.
