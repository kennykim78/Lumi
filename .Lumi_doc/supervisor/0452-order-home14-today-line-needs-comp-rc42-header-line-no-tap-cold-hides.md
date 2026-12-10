---
seq:        0452
방향:        order
트랙:        디자인(RC42 · lumi-designer) → 코드(web/homeTodayLine.js 새 파일 · web/screens/home.js · web/app.js 두 줄 · i18n/ko.json · i18n/vi.json · tools/measure/0461-home14-copy.mjs 층)
선행:        0451(21번 · 「소유 장부 한 곳(층)」 정본 §1-1) · 12/08 보완 계획 14번(`_workspace/0454-review/fable.md:146`) · K-040 ⓔ(「다른 운세 앱에 비해 얻는 게 적다」) · 총괄 순서 확정(REPORT 「범위 실측 12/10 18:4x」 · 21 → 14 → 11)
발신:        2026-12-11T02:26+0900
              ↳ 잰 방법: director 셸 `date '+%Y-%m-%dT%H:%M%z'` · `git rev-parse --short HEAD` = `f9c83afe` · `git status --short` 0줄(이 파일과 브리프를 쓰기 전) · 읽은 것 = 0451 전문 · `node tools/comp-coverage-matrix.mjs`(쓰기 없이 · rc=0 · 아트보드 74 · 2a/7a/7c = 구현됨(미러) `web/screens/home.js`) · `web/screens/home-warm.static.js` · `home-cold.static.js` 글자 전수 · `_comp-import/incoming/` 판 중 「홈」 글자가 든 11 파일(RC28-R 2a-2 · RC38-UX 25b · RC41 등) · `web/screens/home.js:240-403` · `web/app.js:799-873` · `web/homeResumeRow.test.js:101-130`(H1) · `tools/measure/0456-copy21-copy.mjs` 전문 · `0451-w12-copy.mjs:43-48` · `0451-w13-copy.mjs:26-29` · `0451-w14-copy.mjs:35-56` · `tools/comp-block-manifest.mjs:353` · `engine/judge.js:108-140` · `web/v2StepKeys.js:62-71` · `content/ko/_v2/step.json` signal-interp 32~36 · 70 · 헌법 제3조 · 제4조 · 제5조-b · 09장 §1 · Brand Bible §1~§7 · `design.md` §5 S1
상태:        열림
닫힘사유:     —
다음보고:     0453
읽은시각:     
자리:        .Lumi_doc/supervisor/
---

# 0452 — 14번 「홈 오늘 한 줄」: 컴프가 먼저다(RC42) · 인사 머리 두 번째 줄 · 누르는 자리 아님 · 생일 없으면 줄 0 · favor 없으면 줄 0 · 층 사슬은 `afterCopy21` 끝에

## 0. 예상(먼저 적은 것) ↔ 실제

예상: ① 2a 웜 컴프에 「오늘」 자리가 이미 있어(25b 봤음 표시가 붙는 타일) 그 부제 자리를 재사용하면 코드만으로 될 것 ② 생일 없는 콜드는 줄을 숨길 것 ③ 0451 이 「14번은 11번 끝」이라 적었으니 순서를 고쳐 적어야 할 것 ④ Kenny 없음.

실제: ① **틀림.** 2a · 7a · 2a-2 · 25b 어디에도 「내 오늘 운」 글자 자리가 없다. 「오늘」 타일 아래 보조 글자(25b `home.todayDone`)는 타일 폭(4칸 격자)이라 문장이 들어가지 않고, 두 줄이 되면 격자가 타일 넷을 같이 키운다(`home.js:250-253` 주석 그대로). 내 모형이 틀린 곳 = 「오늘을 표시하는 자리」와 「오늘을 말하는 자리」를 같은 것으로 셌다. ② 맞음 — 그리고 **여섯째 상태가 있다**: `today.favor === null`(헌법 제3조 · `v2StepKeys.js:68-71` uncertain 칸). PM 사실의 「5등급」은 모자란다. ③ 맞음 — 총괄 순서가 21 → 14 → 11 로 확정됐다(바뀐 것 = 시점 · 0451 은 순서 확정 전 판정). ④ 맞음. 그리고 **PM 이 안 올린 것 하나**: 14번 원문(`fable.md:146`)에는 「"지금 인기" 문구는 뺀다」가 같이 있다. 이 글자(`home.board.eyebrow`)는 컴프 2a · 7a 의 글자이고 `tools/comp-block-manifest.mjs:353` 앵커다 — 그래서 이것도 컴프를 거친다.

## 1. 판정

### 1-1. (a) 디자인 의뢰가 먼저다 — **무거움**(첫 화면 · 모든 사용자 · 컴프 정본이 있는 화면)

- 아트보드 전수(`tools/comp-coverage-matrix.mjs` · 74 · E버킷 0): 홈 = 2a · 7a · 7c(미러) + 2a-2(RC28-R) + 25b(RC38-UX). 「내 오늘 운 한 문장」 자리 0. ⇒ 새 자리 = 「코드는 디자인을 만들지 않는다」에 걸린다.
- **브리프 = `_workspace/design/RC42/brief.md`**(이 판정서와 같이 씀). 판 다섯(2a-3 · 2a-3b · 7a-3 · 7a 대조 · 2a-3c) × 360 · 390 · 430. 반입 = RC41 선례(로컬 `_comp-import/incoming/RC42/`) · MCP 403 이라 MCP 쓰기 0.
- 되돌리는 비용: 컴프 없이 코드로 자리를 만들면 컴프 대조(comp-mirror · rc39HomeType · comp-block)가 「코드에만 있는 요소」로 잡고, 수락 뒤 다시 짜야 한다. 그래서 디자인이 먼저다. **단 화면과 무관한 순수 모듈(1-3 ①)은 지금 시작해도 된다.**

### 1-2. (b) 자리 · 콜드 · 문구 — 방향과 금지선

**자리 = 인사 머리의 두 번째 줄(왼쪽 열 · 인사 아래) · 누르는 자리가 아니다.**
- 이유 ① 케미 보드가 홈의 첫 덩어리로 남는다(불변 6 · Brand Bible §1 「관계 앱」 — 운 한 줄이 보드 위 카드가 되면 첫 화면의 주인이 바뀐다). ② 「오늘 운 더 보기」 길은 바로 아래 「오늘」 타일이 이미 맡는다 — 같은 뜻의 손잡이를 둘 두지 않는다(헌법 제5조-b 「걸음마다 행동 하나」 · 21번이 「누르면 이동해요」 안내를 지운 것과 같은 방향). ③ 인사 머리에는 `[data-act]` 가 없어야 한다는 H1(`web/homeResumeRow.test.js:109-110`)과 「다시 열기 행 = 본문 첫 자식 · 다음 형제 = 케미 보드」(:111 · :121)를 **둘 다 그대로** 지킨다 — 본문 묶음 순서를 안 건드리니 삽입 위치 충돌(PM ②)이 사라진다.
- 「자세히 보기」(12/08 계획 원문)는 **택하지 않는다** — 위 ②.

**보이는 조건(전부 기계로 판정 · 새 저장 0 · 새 시드 0):**

| 상태 | 줄 |
|---|---|
| 내 생일 있음 ∧ `today.favor.band` ∈ 5등급 | 한 문장(아래 표) |
| 내 생일 없음(`coldNeedsSelf`) | **0** — 7a 그대로(빈 자리 · 생일 넣으라는 안내 0 · 불변 5. 「내 생일 넣기」는 사람 카드가 이미 든다) |
| `today.favor === null`(윤달 몰라요 두 후보 등) | **0** — ⛔비슷한 밴드로 채우지 않는다(헌법 제3조). 「모른다」 설명은 오늘 면 걸음 ②(`step.signal-interp.70`)가 맡는다 |
| 「오늘」 타일 봤음(`todayDone`) | 그대로(봤다고 바뀌지 않는다) |

**계산 = 오늘 면과 같은 손.** 밴드는 오늘 면(`#/` → 「오늘」 → v2 오늘)이 같은 날 쓰는 것과 **같은 함수 · 같은 입력 · 같은 날짜 값**에서 나와야 한다(`v2PersonOf()` 재사용 · 날짜 = `renderHome` 의 `todayStr()` — `_homeRenderedDate` 와 같은 값). 홈 한 줄과 걸음 ② 풀이가 다른 밴드를 말하면 신뢰가 깨진다(K-040 ⓔ). 엔진 변경 0 · `engine/` diff 0 · `hashSeed` 호출 0(불변 3 — 읽기만).

**문구(감독 확정 · ko · 새 키 5 + 바뀌는 키 1):**

| 키 | 글자 | 메모 |
|---|---|---|
| `home.todayLine.good` | 오늘 운은 새로운 일을 시작하기 좋은 편이에요. | 걸음 ② `step.signal-interp.32` 와 같은 방향 · 다른 문장 |
| `home.todayLine.smooth` | 오늘 운은 하던 일을 이어 가기 좋은 편이에요. | .33 |
| `home.todayLine.neutral` | 오늘 운은 좋고 나쁨이 크지 않은 편이에요. | .34 |
| `home.todayLine.caution` | 오늘 운은 서두르지 않고 한 번 더 확인하면 좋은 편이에요. | .35 · 「조심하세요」 0(Brand §5) |
| `home.todayLine.hard` | 오늘 운은 무리하지 않고 꼭 필요한 일부터 하면 좋은 편이에요. | .36 · 「나쁜 날」 0(Brand §2-1) |
| `home.board.eyebrow` | 여럿이 함께 봐요 | 옛 「다같이 · 지금 인기」 = 근거 없는 주장(fable.md:30) · 「·」 나열 제거 |

금지선: 한 문장 · 한 뜻 · 「오늘 운은」으로 시작(무엇에 대한 말인지 첫 세 낱말에서 알게) · 점수 · 등급 이름(좋음/나쁨 단어 단독) · 「반드시 · 확실」 · 비유 0 · 자리표시자 0 · 이름 넣기 0(인사 줄이 이미 이름을 부른다). vi = 작업 트랙이 번역해 넣는다(`[VI-TODO]` 꼬리표 없이 실제 문장 — 홈은 vi 사용자도 매번 본다) · 원어민 검토는 못 본 것.

### 1-3. (c) 잠금 인계 순서와 시험 — 0451 §1-1 정본 형태 그대로

**사슬 순서를 고친다**: 0451 §1-1 「14번은 11번 끝」 → **14번은 `afterCopy21` 끝 · 11번은 14번 끝**(바뀐 것 = 총괄 순서 확정 · 시점). 사슬은 여전히 한 줄기다.

**층 = 도구 회차 `0461`**(판정서 번호와 따로 센다 · 0451 §3-b): `tools/measure/fixtures/0461-home14.json`(행 `file · key · before · after` — 새 키는 `before: null`) + `tools/measure/0461-home14-copy.mjs`:
- `afterHome14Copy(key, text)` — 앞으로 가기. 등록 키: before(새 키면 「없음」) → after · after → after · 그 밖 → assert 실패.
- `beforeHome14Copy(file, value)` — 되돌리기. ko · vi 둘 다. 새 키는 값이 after 일 때만 **지운다**(다른 값이면 터진다) · eyebrow 는 after|before → before.
- `beforeHome14Source(file, source)` — `web/app.js` 에 넣은 조각(import 한 줄 · ctx 필드 한 줄 — **두 조각 이하**)을 하나씩 정확히 1회 찾아 걷어낸다(0회 · 2회 = 터짐). `web/screens/home.js` 는 원본 해시 잠금 대상이 아니므로 층에 넣지 않되, `todayLine` 이 없을 때 `homeHtml` 출력이 HEAD 와 **바이트 동일**함을 시험이 든다(`todayDone` 선례).
- 이음(각 한 줄): ⓐ `0456-copy21-copy.mjs` `afterCopy21` 의 두 반환을 `afterHome14Copy(key, …)` 로 감싼다 ⓑ `beforeCopy21` 첫 줄에 `value = beforeHome14Copy(file, value)` ⓒ `0451-w14-copy.mjs` `beforeW14Source` 첫 줄에 `source = beforeHome14Source(file, source)`(W12 → W13 → W14 사슬의 머리라 W10 · W12 · W13 · W14 가 한 번에 받는다). 앞 회차 fixture · `*-source-lock.json` · 승인 대장 = 0 바이트.
- 키 겹침: `home.board.eyebrow` 가 앞 회차 before 스냅숏(W3~W14 `*-before.json`)에 들어 있다 — fixture 에 겹침 목록을 적고 길이 단언(0451 §1-1 「키 겹침」). 새 키 5 = 겹침 0 단언.
- 컴프 대응표: `tools/comp-block-manifest.mjs:353` 앵커 「다같이 · 지금 인기」 → RC42 반입 뒤 새 판 글자로. `grep -rn "지금 인기"` 로 시험 · 도구의 리터럴을 전수(memory: 흐름 · 팩 글자 변경은 시험을 grep) — 남은 리터럴은 층을 거치게 바꾼다(리터럴 복사 금지).

**시험 목록(먼저 → 전수 → 게이트):**
1. 새 `web/homeTodayLine.test.js` — 5 밴드 → 5 키 · null favor → null · 생일 없음 → null · **같은 입력에서 오늘 면이 쓰는 밴드와 같다**(같은 함수를 부른다는 단언 — 복사한 계산 아님) · 날짜 격자(365일 × 생일 여럿 · 음력 · 윤달 몰라요 두 후보 · 시 모름)에서 던짐 0 · 모듈이 `seed`/`hashSeed` 를 import 하지 않음 · `engine/` diff 0. 뮤테이션 1회(밴드 표 한 칸 뒤바꾼 사본 → 빨강 · 이름으로 확인 · 사본 삭제).
2. `0461-home14-copy.test.mjs` — 엄격(낯선 값 → 앞 · 뒤 둘 다 거부) · 새 키 지우기 · 소스 조각 0회/2회 거부 · 겹침 단언. 뮤테이션 1회.
3. `web/homeResumeRow.test.js`(H1 그대로 통과 + **한 줄 있음 ∧ 행 있음** 한 건 추가) · `rc39HomeType.test.js` · `rc39HomeTypeBrowser.test.js` · `b5Hierarchy` · `b5ScoreLabel` · `a11yKeyboardActions` · `a11yTapHit` · `actionLabelLarge` · `actionLabelLiveScreens` · `rc38uxTodayEnd`.
4. 0451 W3~W14 copy · render 시험 전부 · `0455-rc41-copy.test.mjs` · `0456-copy21-copy.test.mjs` · 0451 §3-4 의 감싼 시험 9곳.
5. 컴프: `comp-coverage-matrix`(RC42 판 등재 · E버킷 0 유지) · comp-mirror-diff 2a/7a · `comp-block-coverage` · `tests/fixtures/design/` 영수증(RC41 선례 · CRLF→LF).
6. `tools/copy-plain.mjs` 감사(새 6문장) · i18n ko/vi 키 짝 · Brand O3 금칙어 린트.
7. 전수(HEAVY_TEST.lock 0 · CR 0 확인) → 게이트(`gate-run.mjs`).

### 1-4. (d) Kenny — **없음**

K1~K6 어디에도 안 걸린다: 법무 문언 0 · 배포 · push 0(총괄 몫) · 데이터 · 저장 0 · 제품 철학은 K-040 ⓔ(Kenny 지시)와 총괄 승인 계획 14번이 이미 정했다. 자리 · 문구는 감독 소관이다.

## 2. 증거

- 컴프 전수: `node tools/comp-coverage-matrix.mjs` stdout 요약 — 「아트보드 74 — 구현됨 45(미러 32 · 선언 13) · 미이식 23 · 미구현(E버킷) 0 · superseded 5 · 비화면 1」 · 2a/7a/7c 행 = `web/screens/home.js`.
- 2a 글자(미러 `home-warm.static.js`): 인사 · 「다같이 · 지금 인기」 · 케미 보드 · 「오늘은 어떤 걸 볼까요?」 · 타일 넷 · 오늘의 사람(상대 줄) · 지난 모임 · 탭바 — 「내 오늘 운」 0. 7a(`home-cold.static.js`) 같음.
- 줄 자리 근거: `home.js:308-312`(인사 머리 = 인사 span + 워드마크 · `[data-act]` 0) · `:371-380`(다시 열기 행 = 본문 첫 자식) · `homeResumeRow.test.js:109-121`.
- favor null: `web/v2StepKeys.js:68-71` · `engine/luck.js:196`.
- 층 원형: `tools/measure/0456-copy21-copy.mjs`(엄격 반영본) · 소스 사슬 머리 `0451-w13-copy.mjs:27` → `beforeW14Source`.

## 3. 다음(작업 트랙 · 순서 · 모델)

1. **지금 · 병렬 둘**
   - D-RC42: lumi-designer 에 `_workspace/design/RC42/brief.md` 로 시안 · 캡처(360 · 390) — Opus.
   - P-1: `web/homeTodayLine.js`(순수 · DOM 0 · 입력 = 사람 · 날짜 → 키 또는 null) + 시험 1 — Opus(밴드 일치 단언이 판단 자리). app.js · home.js · i18n 은 아직 손 0.
2. 케빈이 RC42 캡처로 수락/반려(재호출).
3. 수락 뒤: RC42 반입(incoming · tests/fixtures/design 영수증) → i18n 6키(ko · vi) + 층 0461(fixture · 모듈 · 이음 세 줄) → `home.js`(ctx `todayLine` · 없으면 바이트 동일) → `app.js` 두 조각 — Sonnet 가능, 층 모듈은 Opus.
4. 시험 1-3 목록 순서대로 → 전수 → 게이트 → 커밋 한 묶음(메시지에 「판정서 0452 반영」 · 수치는 로그에서 대고).
5. 그 다음 11번은 `afterHome14Copy` 끝에 붙는다.

병렬 상한: 1 의 둘만(서로 다른 파일 · 커밋은 3 에서 한 번). 3~4 는 한 트리 · 한 사슬 · 병렬 0.

## 4. 디자인 · Kenny · 커밋

- 디자인: 브리프 `_workspace/design/RC42/brief.md` · lumi-designer 호출 요청.
- Kenny: 없음.
- 커밋: 이 판정서 · 브리프 도착 커밋은 오케스트레이터가 따로(0224-guard 같이 돌린다).

## 6. 금지

- ⛔컴프 수락 전에 홈 화면 코드 · i18n 을 바꾸지 않는다(1-3 ①의 순수 모듈만 예외).
- ⛔한 줄을 버튼 · 링크로 만들지 않는다 · 「자세히 보기」 0 · 인사 머리에 `[data-act]` 0.
- ⛔`engine/` · 시드 · 캐시키 · anonId 를 건드리지 않는다. 밴드를 홈에서 따로 계산하지 않는다(오늘 면과 같은 손).
- ⛔favor null · 생일 없음에서 줄을 지어내지 않는다(비슷한 밴드 · 「생일을 넣으면…」 안내 둘 다 0).
- ⛔앞 회차 fixture · `*-source-lock.json` · 승인 대장 · 컴프 정본 글자를 고치지 않는다. 시험에 새 문장을 리터럴로 복사하지 않는다(층을 거친다).
- ⛔밴드 색 · 점수 · 등급 이름을 홈 한 줄에 붙이지 않는다.

## 7. 못 본 것

- 실제 렌더 · 줄바꿈(다섯 문장이 360 폭 두 줄 인사 머리에서 몇 줄인지 · 워드마크와 겹치는지) — 캡처 안 봄. RC42 캡처가 덮는다.
- `judgeToday` 를 홈 렌더마다 부르는 비용 — 재지 않았다. P-1 이 한 번 재서 보고에 적는다(느리면 `_homeRenderedDate` 날짜 하나로 메모).
- 오늘 면이 실제로 부르는 입력 조립 함수의 이름 · 자리(`app.js` 안 어디인지) — W14 조각(`getSelfBirthCal() }), todayStr()`)으로 짐작만 했다. P-1 이 그 함수를 찾아 **그 함수를 부르게** 한다. 없으면 조립을 새로 만들지 말고 감독에 다시 올린다.
- vi 문장 품질 · 50대 첫 사용자 실측 — 관측 밖.
- 「오늘의 사람」 카드 줄(상대와의 오늘)과 새 한 줄이 한 화면에서 같은 말투로 겹쳐 읽히는지 — RC42 2a-3 캡처로 본다.
