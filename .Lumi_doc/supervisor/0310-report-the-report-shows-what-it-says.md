---
seq:        0310
방향:        report
트랙:        코드
선행:        0309
발신:        2026-09-28T16:50+09:00
              ↳ ★**잰 방법**: 셸 `date` = `Mon Sep 28 16:44:16 2026`(로컬 KST) · `date -u` = `07:44:16 UTC` — 9시간 차로 맞다.
상태:        닫힘
닫힘사유:     0311 판정(2026-09-28 · director) — 21행 전부 처분(Kenny 0 · 뒤집힘 1: 「글자 없어 안 지었다」 3b-1·4-5) · director 캡처 걷기에서 오늘 면 결함 다섯(T1~T5) + 리포트 날글자 `{when}` + 상대 보기 옷 0 → 0311
판단:        0309 §3 1~8 은 **이 회차 커밋 12**로 이행됐고, 이 보고 회차는 **정리 3 커밋 + 나란한 장 + 게이트 두 회차**만 더했다 · 나란한 장은 도구를 늘리지 않고 `_workspace/0309/compare-0310.mjs` 한 벌로 찍었다(`0282-browser-walk` 의 `onStep` 이음매로 fullPage) · `0303-compare` 는 incoming 을 못 읽는 것을 **먼저 원자료로 남기고** 한 줄로 고쳤다 · 게이트 두 회차의 **유일한 차이(RW5 한 개)**는 같은 HEAD·같은 명령·같은 날이라 대상·측정기·전사를 빼고 **시험 자체의 타이밍 흔들림**으로 가른다(단독 3/3 초록) · 8d·8e 는 나란한 장이 섰지만 **판정은 감독 몫**이라 `미대조` 그대로 뒀다.
감독칸결함:    `0309 §3-6` 「리포트 … 궁합 하나」는 **화면이 없는 면**을 찍으라 했다 — 궁합 리포트는 코드에 화면이 없다(`web/v2ReportParts.test.js` 머리 「궁합 리포트(면이 아직 없다)」) ⇒ 컴프 `8e` ③ 만 놓고 오른쪽은 「화면에 없다」로 적었다.
Kenny자리:    **없다** — `0309 §1 ⓕ` 대로 director 가 나란한 장(`_workspace/0309/compare/` 36장)으로 먼저 걷고, K-001 걷기는 그 판정 뒤 한 번에 묶는다.
읽은지시서:    .Lumi_doc/supervisor/0309-order-the-report-must-show-what-it-says.md · **15,625 B** · sha256 5a3bb0d3c5a3860e46e753bc1113e9985a50b2f51b0ec243bf55a30c0eaf6ea5 (★도착 판 · 커밋 4447a53 · `읽은시각` 전)
              ↳ 지금 판 **24,960 B** · sha256 cb9ddc01941b03374216a37b621e009cc5c6276dd901c98b33c0e419a071d12f (§8 a3d7258 · §9 d86362d 뒤 · HEAD 와 같다)
읽은스냅샷:    `_comp-import/live-Lumi-v2.dc.html` **695,034 B** · sha256 e96c83cb7663ebf6… · `_comp-import/incoming/RC16-D-today-steps.dc.html` **72,417 B** · sha256 ee77ff06e9790d7a… · `RC16-D-copy.dc.html` **12,089 B** · sha256 a47a70680180f502… (⛔이 회차 재임포트 0)
---

# 보고 0310 — **리포트는 말한 것을 보인다 · 오늘 면은 걸음 ④ 가 따로 섰다**

## 0. 영수증

**커밋**(오래된 순 · 0309 이행 12 + 이 회차 정리 3 · 목록 밖 하네스 1 = `936525b` designer)

| 해시 | 0309 | 무엇 |
|---|---|---|
| c3bd4b5 | §3 1 | 09장 옛 어휘 핀 2 → 0 |
| b0cfc32 | §3 2 | 오늘 옷 셋 — 머리 카드 한 덩어리 · 「타로」 · 펜듈럼 기울기 = favor 부호 · `{q3}` 결함 수정 |
| aa4f20d · af1e650 | §3 3-a · 3-b | 리포트 글자(바꿈표 13 · 층 머리 · 십성 10·십이운성 12) · 옷·부품(네 기둥 · 오행·십성 · 운 네 줄 · 대운 두 벌 · 카드) |
| 232450c | qa gap | 브라우저 걷기 고정 포트 → OS 할당 |
| 763e630 · ecde430 | §9-4 (a)(b) | RC16-D 등재 · 니들 11 · incoming 가져오기 · 8c 이어 표 · 카피 예외 20 |
| 3687167 | §3 5 | 궁합 `{score}` 틀 라벨 「나의 오늘」 |
| 24ea57f | §3 4 | 보드 얼굴 줄 · 인원 ± · 뒤로 가는 손 |
| 9f3a059 · 9343723 · 3d3dac7 | §3 8 (c) | 토큰 넷(생성기) · 「오늘과 카드」 · 8a 주사위 ② 두 상태 · 8b 걸음 ④ 따로 선 화면 |
| **5b34114** | §3 6 | `0303-compare` 가 incoming 8a·8b 를 읽는다(「컴프에 없다」 2 → 0) |
| **f0e1ee4** | 정리 | 오늘 글자 지문 재핀 — 서로 다른 줄 **사라짐 4 · 생김 24** |
| **d7ee773** | 정리 | incoming 8f 미구현 → 착지(IN3 착지 2→3 · 미구현 1→0) |

**조건**(0309 §3 · 증거 = 루트 기준 경로 · 전부 §1 표)

| # | 한 줄 | 증거 |
|---|---|---|
| 1 | 핀 0 | `web/v2BoardLenses.test.js:239` `CH09_STALE_PIN = 0` |
| 2 | 빈 칸 0 · 기울기 부호 · `{q3}` | `web/v2TodayFace.test.js` F1~F3 |
| 3 | 13키 · 04장 이름 · 문장↔부품 | `web/v2ReportWords.test.js` W1~W6 · `web/v2ReportParts.test.js` P0~P4 |
| 4 | 얼굴 = 구성원 · 강조 = 쌍 · 바이트 동일 | `web/v2BoardFaces.test.js` F0~F6 |
| 5 | 「나의 오늘」 | `web/v2CoupleScoreLabel.test.js` S0~S3 |
| 6 | 나란한 장 fullPage | `_workspace/0309/compare/`(36장) · `_workspace/0309/compare-run.txt` |
| 7 | 게이트 두 회차 | `_workspace/0309/gate-r1/` · `_workspace/0309/gate-r2/` |
| 8 | RC16-D 이식 | `web/v2TodayFace.test.js` F4·F5 · `tools/comp-coverage-matrix.test.mjs` IN3 |

**0309 §4 예상 ↔ 실측**: 커밋 6~7 → **12**(§9-4 가 (a)(b)(c) 셋 + 축 가름으로 다섯이 됐다) · 우는 문장 4~6(팩 키) → **12줄 / 5키** ✅(키 단위로 폭 안 · 뮤테이션 6줄/2키) · 트레이스 대운 두 벌 → **이미 든다** ✅(engine 무접촉) · 펜듈럼 수직 → **실제로 수직이었다**(HEAD F2 「회전 0 ≠ favor −1」 · 캡처 순간 문제 아님) · 십성·십이운성 팩 0 → ✅(22 옮김) · 렌즈 질문 이미 있음 → ✅(`F4` · 잘린 캡처 밖이었다).

**계측**(HEAD d7ee773 · 단독 · 원자료 `_workspace/0309/gate-r{1,2}/`)

| 무엇 | r1(16:16~16:28) | r2(16:29~16:41) |
|---|---|---|
| `node --test` | **2252 / 2253 · fail 1**(RW5) | **2253 / 2253 · fail 0** |
| `qa-gate` | 40 PASS · 0 FAIL · 7 WARN · 3 SKIP(안의 tests 2253/2253) | 같다(행 바이트 동일 · ms 제외) |
| 완주 오늘 · 면 | 4/4 · 9/9 · 멈춤 0 | 같다(파일 바이트 동일) |
| 흔들림(3판) · 빈 값 | 0/9 · 0 | 같다 |
| 톱니 v2 · v1 | 0 · 977(같다) | 같다(파일 바이트 동일) |

⇒ 다른 것은 **RW5 하나**. 네 원인: 전사 ✗(원자료 파일에서 셌다) · 측정기 변경 ✗(같은 명령·같은 도구) · 대상 변경 ✗(같은 HEAD) · 시점 — 같은 날 13분 차, RW5 는 날짜 무관 · 남는 것 = **측정 흔들림**: 대조군이 30초에 「홈의 「방 만들기」를 못 눌렀다」 · `node --test` 안 병렬 부하 · **단독 3/3 초록**(`gate-r1/round-walk-solo-{1,2,3}.txt`).

**못 본 것**: 색·크기·여백 판정(범위: 나란한 장 36 — 판정 아님) · 궁합 리포트 화면(범위: `web/` grep `r_relation` = 키·시험 3파일 · 화면 모듈 0) · 보드 n=3·4(범위: n=2·5) · worktree 네 조합(범위: 같은 HEAD 두 회차 + 단독 3판만) · vi(범위: ko 만) · 성별 표본은 핀 주입(앱이 성별을 안 묻는다).

**감독자리** — §5 표(21행 · 받은 후보 19 + 나란한 장에서 새로 본 2).

## 1. 조건 표

| # | 판정이 시킨 것 | 이행 증거 위치 | 확인 |
|---|---|---|---|
| 1 | `CH09_STALE_PIN` 2 → 0 · 장 stale 0 | c3bd4b5 · `web/v2BoardLenses.test.js:239` | ☑ |
| 2 | 네 도구 × ②·③ 머리 빈 칸 0 · +1/−1 표본 회전 부호 = favor · 뽑기 전 `{q3}`·뽑기 | b0cfc32 · `web/v2TodayFace.test.js` F1·F2·F3 · 캡처 `_workspace/0309/compare/today-*-predraw.png` · `today-dice-3p-step3-pre.png` | ☑ |
| 3-a | 바꿈표 13 · 층 머리 §2-2(+§8-2 「관계」) · 십성·십이운성 04장 | aa4f20d · `content/ko/_v2/report.json` · `content/ko/_v2/ganji.json` · `web/v2ReportWords.test.js` W1~W6 | ☑ |
| 3-b | 문장↔부품 잠금(HEAD 빨강 먼저) · 층 번호 0 · 점수 0 · 없는 층 노드 0 | af1e650 · `web/v2ReportParts.test.js` P1(HEAD 우는 줄 12 · 키 5 → 0) · P2~P4 | ☑ |
| 4 | 얼굴 수 = 구성원(n=2·5) · 강조 = 렌즈 쌍 · 얼굴 바이트 동일 · 뒤로 손 | 24ea57f · `web/v2BoardFaces.test.js` F0~F6 · 캡처 `_workspace/0309/compare/board-n2.png` · `board-n5.png` | ☑ |
| 5 | 궁합 `{score}` 라벨 「나의 오늘」 · 상대 두 줄 0 | 3687167 · `web/v2CoupleScoreLabel.test.js` S0~S3 · `_workspace/0309/compare/couple-step4.png` | ☑ |
| 6 | 전 면 전체 페이지 → `_workspace/0309/compare/` | `_workspace/0309/compare-0310.mjs` · `_workspace/0309/compare-run.txt` · 장 36 · fullPage 32 · 같은 바이트 0 · 5b34114 | ☑(궁합 리포트 = 화면 없음) |
| 7 | 게이트 전수 두 회차 · 완주 · 흔들림 3판 · 톱니 v2 0 | `_workspace/0309/gate.sh` · `_workspace/0309/gate-r1/` · `_workspace/0309/gate-r2/` | ☑ |
| 8 | RC16-D 이식(주사위 ② · 걸음 ④ · 토큰 넷 · 글자 둘) | 763e630 · ecde430 · 9f3a059 · 9343723 · 3d3dac7 · `web/v2TodayFace.test.js` F4·F5 · `tools/measure/0301-tokens-v2-gen.test.mjs` T5 · `web/v2CompGlyphs.test.js` G8 | ☑ |
| 정리 a | 글자 지문 재핀 · 변화 목록을 수로 | f0e1ee4 · `_workspace/0309/glyph-delta-distinct.txt` · `_workspace/0309/glyphs-before-repin.txt` | ☑ |
| 정리 b | INCOMING_STATUS 8f 착지 · 절대수 시험 | d7ee773 · `tools/comp-coverage-matrix.mjs:2052` · `tools/comp-coverage-matrix.test.mjs` IN3(55/55) | ☑ |

## 2. 감독 예상 대조

| 0309 §4 | 실측 | 가름 |
|---|---|---|
| 커밋 6~7 | **12** | 폭 밖 — §9 가 판정 뒤에 (a)(b)(c) 셋을 더했고 (c) 는 옷·글자·토큰 세 축으로 갈렸다 · qa gap 1 |
| 우는 문장 4~6(팩 키) | **5키 / 12줄** | 폭 안(키 단위). 0 이 아니었다 ⇒ 감독의 화면 읽기가 맞았다 |
| 대운 두 벌 이미 든다 | ✅ | engine 무접촉(af1e650 · 트레이스 `sequence`·`age` 2-배열) |
| 펜듈럼 수직 확률 중간 | **수직이었다** | 캡처 순간 문제가 아니라 결함(HEAD F2 빨강) — 고쳤다 |
| 십성·십이운성 팩 0 | ✅ 0 → 22 | 04장에서 옮김 · W3 가 04장을 직접 읽는다 |
| 렌즈 질문 셋 이미 있음 | ✅ | 잘린 캡처 밖이었다 · 이번 fullPage 장에 보인다 |

## 3. 계측

- 게이트 표는 §0. 원자료 = 파일 전문(`node-test.txt` · `qa-gate.txt` · `walk-today.txt` · `walk-faces.txt` · `saw-v2.txt` · `saw-v1.txt`) + `exit-codes.txt`(종료 코드·초).
- 원자료 대조(요약 줄 아님): `walk-*`·`saw-*` 네 파일 **바이트 동일** · qa 행 50 → ms 뺀 뒤 동일 · `node --test` 시험 이름 목록 동일(RW5 상태만 다름).
- `node --test` 2,201(0308) → **2,253**(+52 · 이 웨이브의 새 시험).
- 글자 지문(재핀 전 · `0297-today-glyphs`): 전후 동일 **0 / 4** · 완주 4/4 → 재핀 뒤 **4 / 4 · PASS**. 도구별 서로 다른 줄: 주사위 30→35 · 펜듈럼 30→35 · 수정구 31→36 · 만세력 31→36.
- 나란한 장: 장 **36**(오늘 24 · 궁합 3 · 보드 4 · 리포트 5) · 화면 fullPage **32** · 같은 바이트 **0**(첫 판 3쌍 동일 → 내 스크립트 결함 — 기본 인자가 `undefined` 시각을 10시로 채웠다 · 고쳐 다시 찍음).
- `0303-compare` 고치기 전 원자료: `_workspace/0309/compare/tool-before-fix.txt`(dice 2-step2 · 5-step4 = 「⛔없다」) → 후 8a · 8b · 10/10.

## 4. 못 본 것

- 색·크기·여백이 컴프와 맞나(범위: 나란한 장 36 — 판정 아님 · 사람/감독 눈).
- 궁합 리포트(범위: `web/` grep `r_relation` → `web/v2ReportKeys.js` · `web/v2ReportParts.test.js` · `web/v2ReportWords.test.js` 3파일 · 화면 모듈 0 · v2 라우트 `#/v2/report` 는 나 혼자만 받는다 `web/app.js:7479`).
- fullPage 캡처에서 `position:fixed` 탭바가 문서 중간(뷰포트 바닥 자리)에 찍힌다 — 캡처 인공물(범위: `report-*.png` 4장·`board-n5.png` 눈으로 확인 · 화면 결함 아님으로 봤다 · 실기기 미확인).
- 보드 n=3·4 줄 나눔(범위: n=2·5 만 찍었다).
- 네 원인 가름의 worktree 네 조합(범위: 같은 HEAD 두 회차 + RW5 단독 3판 — 옛 대상 조합 미실행).
- 리포트 성별 두 표본은 핀 주입(범위: 앱이 성별을 안 묻는다 `0164` — 화면 길로 못 만든다).
- vi 화면(범위: ko 만).

## 5. `감독자리:`

| # | 자리 | 무엇 | 근거 |
|---|---|---|---|
| 3b-1 | 받은 것 줄 라벨(생일·시각·곳·달력) | 컴프 8e 에 있으나 글자 없어 안 지었다 | `_workspace/0309/compare/report-*.png` 왼쪽 |
| 3b-2 | 세기 배지(`strength 4` · 고름/못 가름) | 같다 | 같은 장 「어떻게 봤나」 |
| 3b-3 | 모르는 것 칩(시각 모름 · 곳 모름) | 같다 | 같은 장 「모르는 것」 |
| 3b-4 | 대운 이유 한 줄 | 같다 | 같은 장 「시기별 운」 |
| 3b-5 | ★**대운 두 벌 방향 이름** | 두 줄이 서지만 어느 쪽이 어느 방향인지 글자 0(성별 null) · 빈 밴드 알약이 두 줄 | `report-*-nogender.png` 오른쪽 |
| 3b-6 | 밴드 배지 바탕 토큰 대체 | `--v2-accent-soft` 로 섰다(토큰 밖 값) | `public/assets/v2-report.css:63` |
| 4-1 | 흐린 이름 opacity .5 | AA 대비 충돌 가능 | `public/assets/v2-board.css:105` |
| 4-2 | n=3·4 줄 나눔 | 컴프는 n=5 만 | 7g |
| 4-3 | 머리 규칙 두 면 중복 | 궁합·보드 머리 → 공용 층으로 올릴지 | 24ea57f F6 |
| 4-4 | 궁합 뒤로 손이 `<p>` | 누를 수 없음 | `web/screens/v2-couple-steps.js:218` → `web/screens/v2-skeleton-bits.js:19` |
| 4-5 | 렌즈 고르는 버튼 | 7h 에 글자 없어 안 지었다 | `board-n5.png` 왼쪽(컴프엔 버튼 셋) |
| 8-1 | ★③→④ 「다음」 손이 컴프에 없다 | 코드는 「다음」으로 ④ 에 간다 | `tools/comp-coverage-matrix.mjs` 8b note |
| 8-2 | 주사위만 뽑기 전이 걸음 ③ 화면 | 셋은 ② 반응 자리 | `today-dice-3p-step3-pre.png` · `today-pendulum-predraw.png` |
| 8-3 | 5a ① 카드 뒷면 셋 미이식 | 화면은 문장·뽑기만 | `today-dice-3p-step3-pre.png` |
| 8-4 | 8b 여백 26/22 토큰 없음 | 한 문장 카드 padding | incoming 8b `padding:26px 22px` |
| 8-5 | align 표본 0 | ④ 신호 갈래: 열림 3 · 엇갈림 1 · 「같은 쪽」 **0**(표본 넷) | `_workspace/0309/glyph-delta-distinct.txt` |
| 5-1 | 라벨 12px vs 8f 11.5px | 「나의 오늘」 크기 | `couple-step4.png` |
| qa-1 | round-walk RW2·RW5 · v2BoardFaces 부하 흔들림 | 이 회차 RW5 1회(단독 3/3 초록) | `gate-r1/node-test.txt:2311` |
| qa-2 | 고정 포트 단독 도구 목록 | 4191 고정 둘 — `tools/measure/0282-faces-walk.mjs:34` · `tools/comp13-render-probe.mjs`(동시에 돌면 충돌) · `0303-compare` 4193 | grep `4191` `tools`·`web` |
| 새 1 | ★궁합 결과 장에 상대 입력 칸이 남는다 | 걸음 ①·④ 위에 생년월일 칸·「다음」 · 7e ④·8f 엔 없다(보드는 24ea57f 에서 숨김) · 내 권한 안 — 다음 회차 후보 | `couple-step1.png` · `couple-step4.png` |
| 새 2 | 궁합 걸음 ① 「오늘 고정」 | 「고정」 = 오늘 면에서 3초 테스트 불합격으로 뺀 낱말(0309 §1) · 컴프 7e ④ 에도 있다 | `couple-step1.png` |

<!-- ─────────────── 상세 ─────────────── -->

## A. 원자료

### A-1. 이 회차에 돌린 것

| 명령 | 산출 | 종료 |
|---|---|---|
| `node tools/measure/0303-compare.mjs --round=0310-probe`(고치기 전) | `_workspace/0309/compare/tool-before-fix.txt` | 0 |
| `node _workspace/0309/compare-0310.mjs` | `_workspace/0309/compare-run.txt` · `_workspace/0309/compare/` | 0 |
| `node tools/measure/0297-today-glyphs.mjs` → `node _workspace/0309/glyph-delta.mjs` → `--save --why=…` → 무인자 | `glyphs-before-repin.txt`(exit 1) · `glyph-delta-distinct.txt` · `glyphs-repin.txt` · PASS | 1 · 0 · 0 · 0 |
| `node tools/comp-coverage-matrix.test.mjs` | 55/55 | 0 |
| `sh _workspace/0309/gate.sh r1` · `r2` | `gate-r1/` · `gate-r2/` | 표 §0 |
| `node tools/round-walk.test.mjs` × 3 | `gate-r1/round-walk-solo-{1,2,3}.txt` · 7/7 ×3 | 0 ×3 |

### A-2. 글자 지문 — 서로 다른 줄 델타(재핀 전)

- 사라짐 4 = 도구마다 걸음 ④ `{score}` 배지 한 줄(주사위·펜듈럼 「조심할 때예요」 · 수정구 「좋아요」 · 만세력 「아주 좋아요」) — 3d3dac7 이 오늘 면에서 내렸다(8b 점수 0).
- 생김 24 = 도구마다 6 — 「타로」 · 「이걸 알면 무엇을 정할 수 있어요?」(`{q3}`) · 「걸음 4 / 4」 · 「오늘과 카드」 · ④ 신호 한 줄 · ④ 풀이 한 줄.
- 걸음 수: 주사위 5 → 6(`3p-step3-pre`) · 셋 5 그대로.

### A-3. RW5 실패 원문(r1)

`tools\round-walk.test.mjs:114` — `AssertionError: 대조군이 이미 멈춘다: 합류 · 홈의 「방 만들기」를 못 눌렀다` · 30,261 ms. 같은 r1 안 `qa-gate` 의 tests 행은 2253/2253(같은 시험이 같은 트리에서 초록).
