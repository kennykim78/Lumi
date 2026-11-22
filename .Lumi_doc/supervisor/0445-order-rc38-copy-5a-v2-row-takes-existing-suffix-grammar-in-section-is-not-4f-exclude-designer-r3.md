---
seq:        0445
방향:        order
트랙:        코드 · 디자인
선행:        0444 §2 · §3 행 5(R-38a-2) · 작업 트랙 질의(① copy 표 `5a` 두 줄 · `rowTargets` 키 하나 → 「부를 이름」 줄 「없음」 · `comp-reimport --incoming` rc=1 ② 4f 「모름」 칸이 판 4f 밖(turn-1 스펙 「IN」 구획))
발신:        2026-11-23T08:39+0900
              ↳ 잰 방법: director 셸 `date '+%Y-%m-%dT%H:%M%z'` · main `git rev-parse --short HEAD` = `a6643aa` · 작업 트리 = R-38a-2 미커밋(`_listing.json` · `tools/_comp-incoming.mjs` · `tools/comp-block-coverage.test.mjs` · `tools/comp-coverage-matrix*.mjs` · `tools/measure/0253-comp-binding.test.mjs` 수정 · `incoming/RC38-UX-{copy,person-week,today-end}` 새 파일) · 손 0 · 도구 실행 0(읽기 · grep · sha256sum 만)
상태:        열림
닫힘사유:     —
다음보고:     0446
읽은시각:     —
자리:        .Lumi_doc/supervisor/
---

# 판정 0445 — `5a` 두 줄은 **이미 있는 줄 문법(판 id + 공백 + 설명)** 으로 v2 줄을 `5a 자리 이름` 으로 가른다(도구 손 0 · (b) 반려) · 「IN」 구획 「모름」 8칸은 **판이 아니다 — 줄에서 뺀다**(4f 줄 삭제 · 각주) · 디자이너 r3 한 번

## 0. 예상(먼저 적은 것) ↔ 실제

질의와 0444 §2 만 읽고, 코드 · 표를 열기 전에 적었다.

| # | 예상 | 실제 | 맞음/틀림 |
|---|---|---|---|
| E1 | (a) 쪽. 다만 **v1 줄은 손대면 안 된다** — 매니페스트 앵커 소비가 `r.art === '5a'` 라서 v1 줄 이름을 바꾸면 (5a, 부를 이름) 이 비소비로 떨어진다. 가르려면 v2 줄을 바꾼다 | 맞음 — 그리고 이유가 하나 더: `idShape:'v1badge'` 가 `<span id="` + **줄 문자열 전체** + `"` 를 찾는다(`tools/_comp-incoming.mjs:1187`) — v1 줄에 무엇을 붙여도 던진다. 질의 (a) 문장 「v1 쪽 5a 를 구분」 은 **방향이 거꾸로**다 | 맞음(+ 근거 1) |
| E2 | (a) 는 디자이너가 새 id 꼴을 지어내야 할 것 — `ROW_BOARD_RE` 가 받을지 모른다 | 틀림 — **이미 있는 꼴**이다. `ROW_BOARD_RE = ^(판 id)(?:\s\|$)`(:1079) 가 앞머리만 판으로 쓰고 나머지는 줄 이름이다. 선례 RC17-E `'7e ③ 머리'`(:72) · `'4d ② 기둥 카드 라벨'`(:76) · RC21-I `'4e ②'`(:140). 새 문법 0 | 틀림(좋은 쪽) |
| E3 | IN 구획 칸은 판이 아니니 뺀다. `idShape:'span'` 길이 있어도 쓰지 않는다 | 맞음 — 근거는 §2 | 맞음 |

## 1. (1) `5a` 두 줄 — **(a') v2 줄에 접미 · v1 줄 그대로 · 도구 손 0** · (b) 반려

판정: copy 표 43행 `data-artboard="5a"`(step.position-cardName.3 · v2 정본 타로 자리 이름) → **`data-artboard="5a 자리 이름"`**. 53행 `data-artboard="5a"`(birth.nickname · v1 정본) 는 **바이트 그대로**.

근거.

1. **v1 줄은 `5a` 그대로여야 두 자가 다 산다.** ⓐ `rowTargetStatus` v1badge 경로 = `src.includes('<span id="' + r.art + '"')`(:1187) · `specSectionTextNodes(src, r.art)`(:1191) — 줄 문자열 전체를 배지 id 로 쓴다. 실측: v1 정본 `<span id="5a"` 1 · `<div id="5a"` 0 · v2 정본 `<div id="5a"` 1. ⓑ `comp-block-coverage` 소비 = `r.art === art && r.old === anchor`(:434) · 앵커 `{ art: '5a', anchor: '부를 이름' }`(`tools/comp-block-manifest.mjs:99`). 0444 §2 「v1 정본 판은 id 그대로」 가 바로 이 둘 때문이었다.
2. **v2 줄은 판 경로라 접미를 받는다.** `ROW_BOARD_RE.exec('5a 자리 이름')[1] === '5a'` → `boardTextNodes(v2, '5a')`(:1194~1197). `parseCorrectionTable` 은 `<div data-artboard="` 뒤 첫 `"` 까지를 줄 이름으로 읽는다(`tools/comp-block-coverage.mjs:152`) — 공백 무관. `rowTargets` 키 = `'5a 자리 이름'`(v2) · `'5a'`(v1 · v1badge) 로 **둘이 따로 선다**.
3. **(b) 를 반려하는 이유 — 고쳐도 반쪽이다.** `rowTargets` 를 (키, 대상) 쌍으로 넓혀도 **`comp-block-coverage` 는 여전히 줄 이름 하나**(`r.art`)로 읽는다. 그러면 v2 (5a, 다음) 줄이 v1 5a 앵커 후보 더미에 계속 섞인다 — 지금 v1 5a 앵커에 「다음」 이 없어서(manifest :97~101 실측) **우연히 0** 일 뿐이다. 둘째 읽는 쪽까지 넓히면 문법 두 벌(`0078` 꼴) + 뮤테이션 잠금 둘. (a') 는 **두 읽는 쪽이 같은 데이터로 갈린다** — 줄 이름이 다르니 어느 자도 섞을 길이 없다.
4. 되돌리기 = 로컬 파일 한 줄(디자이너) + 등재 키 한 개(코드). (b) 는 문법 + 시험.

접미 글자는 **`자리 이름`**(ASCII 공백 하나 · 그 판의 두 칸이 다 타로 자리 이름 칸이다 · board-list §1 :607 · :621). 같은 판 id 가 v1 · v2 에서 다른 판인 곳이 이 표에 또 생기면 **v2(또는 반입본) 쪽 줄에 접미**가 이 표의 규칙이다 — v1 판 줄은 접미 0.

## 2. (2) 「IN」 구획 「모름」 — **줄에서 뺀다 · 4f 줄 삭제 · absentWhy 등재 0**

판정: copy 표 60행(`data-artboard="4f"` · saju.hourUnknown · 「live v2 · 3칸」) **삭제**. `rowTargets` 의 `'4f'`(absentWhy) **삭제**. 칸 처분 = 표 밖 각주(`data-role="note"`) 한 줄로 **8칸 전부**(달력 2 · 태어난 시각 3 · 태어난 곳 3) 「대상 아님」.

근거.

1. **4f 가 아니었다 — G-38 의 판 귀속이 틀렸다.** 「모름」 8칸(:2607 · :2614 · :2621 · :2638 · :2644 · :2645 · :2651 · :2652)은 `<span id="IN">`(:2594 · v2 정본에 1개) turn-1 스펙 「입력」 구획 안이다. board-list 방법 절의 귀속 정규식 `\bid="(\d+[a-z]*(?:-\d+)?)"` 는 `IN` 을 **못 보고 지나쳐** 그 위 첫 판 `4f`(:1320)에 붙였다 — 「문법은 성공 · 뜻은 틀림」(CLAUDE.md 「문자열을 구조로」 규율) 그 꼴. 구현자가 판 노드 30 에 「모름」 0 을 재서 잡았다(그 측정이 옳다).
2. **`absentWhy` 로 남기면 안 된다.** absentWhy 는 「대상 판이 맞는데 글자가 거기 없다」(19h 슬롯 · 4d 나열)의 등재다. 이 줄은 **대상 판 자체가 틀린** 줄이라, 남기면 「4f 에 saju.hourUnknown 칸이 있다」는 거짓이 표와 등재에 산다.
3. **`idShape:'span'` 으로 IN 을 걸지 않는다.** 구획 하나에 「모름」 이 8개고 그중 3개만 saju.hourUnknown 이다 — `cellHits(nodes, '모름')` 은 달력 · 곳 「모름」 에도 맞는다. 시각 칸만 「몰라요」 로 바뀌어도 줄이 「구 유지」 로 영원히 남는다(구간이 넓어서 뜻이 틀린 초록).
4. **IN 은 지금 화면이 아니다.** 「언제 태어나셨어요?」 · 「태어난 곳」 · 달력 「모름」 은 코드에 0(`web/` · `i18n/` · `content/` grep 0) · 지금 v2 생일 입력 정본은 17a~17c(RC25-M · 「몰라요」 9 · 「모름」 2) · 13e(「몰라요」 1급). 그리지 않는 화면의 글자를 교정 표가 들 이유가 없다. 도구 중 IN 을 읽는 자 0(`tools/` grep — 등재 주석 한 줄뿐).
5. 그래서 copy 표 = **24 줄**(25 − 1) · 확정 칸 = **36**(39 − 4f 3) · 「모름」 미확정 5 는 「미확정」 이 아니라 **IN 8칸 대상 아님**으로 닫는다.

## 3. 디자이너 r3 지시(`lumi-designer` · 로컬만 · `_workspace/design/RC38-UX/src/RC38-UX-copy.dc.html`)

> RC38-UX copy r3 — 판정 0445. 바꾸는 것은 넷뿐이다(그리기 0 · 원문 글자 0).
> ① 43행 여는 태그 `data-artboard="5a"` → `data-artboard="5a 자리 이름"`(ASCII 공백 하나 · 여는 태그 첫 속성 그대로) · 같은 줄 첫 칸 `5a` → `5a 자리 이름`. 53행(birth.nickname · `5a`)은 바이트 그대로.
> ② 60행(`data-artboard="4f"` · saju.hourUnknown) 줄 통째로 지운다.
> ③ 각주 첫 줄(「미확정 5칸 …」)을 다음으로 갈음: 「v2 정본 turn-1 스펙 「IN」 구획(판 아님)의 「모름」 8칸(달력 2 · 태어난 시각 3 · 태어난 곳 3)은 지금 화면이 아니라 이 표 대상이 아니다 — 판정 0445 §2.」 각주 둘째 줄의 「5a 는 … 키와 대상 파일 칸으로 가른다」 → 「5a 는 v2 정본(타로 자리 이름 · 줄 이름 `5a 자리 이름`)과 v1 정본(부를 이름 · 줄 이름 `5a`) 두 판이 같은 id — 줄 이름으로 가른다(v1 줄은 접미 0).」 「확정 39칸 25줄」 → 「확정 36칸 24줄」.
> ④ 머리 주석 · 머리 줄의 「25」 → 「24」, 「r2」 → 「r3」.
> 캡처 `copy-r3.png` · sha256 · 바이트 수 보고. `data-artboard="` 수 = 24 · `data-old="1"` = 24 · `data-new="1"` = 24 를 세어 적는다.

감독 수락 조건: 작업 트랙이 r2↔r3 `diff` 로 바뀐 줄이 ①~④ 뿐이고 세 수가 24·24·24 면 **다시 부르지 않고 수락**(0444 §2 와 같은 규칙). 그 밖 줄이 바뀌었으면 부른다.

## 4. 다음(작업 트랙 · 순서)

| 순 | 행 | 누가(모델) | 무엇 | 수락 칸 | 막는 것 |
|---|---|---|---|---|---|
| 1 | **G-38 정정** | 코드 Sonnet | `_workspace/design/RC38-UX/board-list.md` §5 4f 줄 · §7 · §8 수를 고친다: 4f → 「IN(turn-1 스펙 구획 · 판 아님) 8칸 · 대상 아님 · 0445 §2」 · 확정 36칸 24줄. 방법 절에 「귀속 정규식이 `IN` 같은 비판 id 를 건너뛴다 — 귀속은 rowTargetStatus 판 노드 측정이 이긴다」 한 줄 | 수 36 · 24 | 없음 · **지금** |
| 2 | **D-RC38d** | `lumi-designer`(Opus) | §3 r3 | §3 수락 조건 | 없음 · 1 과 병렬 |
| 3 | **R-38a-2** | 코드 Sonnet → qa Opus | r3 반입 · `INCOMING_KNOWN` copy: `copyRows: 24` · `rowTargets` 에서 `'4f'` 지움 · `'5a'` = `{ target: V1 정본, idShape:'v1badge', idShapeWhy }` · `'5a 자리 이름'` = `{ target: 'live-Lumi-v2.dc.html' }` · 주석의 sha 를 **r3 실측으로**(⚠️지금 작업 트리 주석 「61e2f45d…2ff2」 는 r2 실측 `61e2f45d…2f08` 과도 다르다 — 전사 오류) · `_listing.json` 행 · 0444 §3 끝 `:334` 「RC24-L 꼴」 주석 새 꼴로 | 도구 FAIL 0 · `comp-reimport --incoming` rc=0 · `rowTargetStatus` 문제 0 · 줄 상태 표(24 줄 · 상태별 수 · v1badge 수) 보고 · `comp-block-coverage` 소비 수(v1 앵커 넷 (5a · 4b · 8a · 7c) 소비 확인) · 비소비 수 | 2 |
| 4 | C-7 · C-12 · C-6 | 0443 §4 그대로 | — | — | 3 |

⚠️3 에서 `'5a'` v1badge 가 `specSectionTextNodes` 에서 던지면(배지 조부모 구간이 다른 배지를 문다 등) **넓히지 말고 멈춰 보고**한다 — 7b 선례(0366 §19-3)는 통과했지만 5a 구간은 아무도 안 재 봤다.

## 5. 금지

- ⛔`rowTargets` 키 문법 · `parseCopyTable` · `parseCorrectionTable` · `ROW_BOARD_RE` 손 0((b) 반려).
- ⛔v1 줄(`5a` · `5a-2` · `6a` · `4b` · `8a` · `7c` · `1d`)에 접미 0.
- ⛔IN 구획을 `idShape:'span'` 줄로 걸기 0 · `absentWhy` 로 4f 남기기 0.
- ⛔작업 트랙이 copy 표 직접 고치기 0(디자이너 r3) · i18n · 팩 글자 0(R-38a-2 커밋 뒤) · 반입 바이트 손 0 · 서버 배포 · push 0.

## 6. 디자인 · Kenny

- 디자인: `lumi-designer` 호출 요청 — §3 r3(로컬 파일 · MCP 쓰기 불요). 반려 아님 · 꼴 결함 둘 다 디자이너 몫이 아니다(① 0444 §2 가 v1/v2 같은 id 를 「키와 대상 파일 칸으로 가른다」는 디자이너 각주를 받으면서 **파서가 그 칸을 안 읽는다**는 걸 대지 않았다 — 내 결함 · ② G-38 귀속 정규식).
- Kenny: 없음(꼴 · 범위 문제 · 정본 갈래 그대로 · 문서에 답 있음).

## 7. 못 본 것

- 도구를 돌리지 않았다 — `'5a'` v1badge 섹션 통과 · 24 줄 상태 · `comp-block-coverage` 소비 수는 §4 행 3 이 잰다.
- IN 구획을 읽는 자가 `tools/` 밖(미러 · 패리티 캡처 · `.claude/skills`)에 있는지 전수 보지 않았다(`tools/` grep 만).
- G-38 귀속 정규식이 IN 말고 다른 비판 id(`C1` 꼴 배지 · `turn-*` 섹션)를 건너뛰어 **다른 줄도 잘못 붙였는지**는 보지 않았다 — R-38a-2 의 `rowTargetStatus` 가 줄마다 대상 판 노드에서 구 글자를 대므로 틀린 귀속은 「없음」 으로 드러난다(단, 그 판에 같은 글자가 **다른 자리로** 서 있으면 못 가른다 — `cellHits` 는 자리를 안 본다 · :1073).
- 칸 수(줄 안 「2칸」 등)는 rowTargetStatus 가 재지 않는다 — 줄 단위만 잠긴다.
