---
seq:        0451
방향:        order
트랙:        코드(i18n/ko.json 6키 · fixtures/0456-copy21.json after 6칸 · tools/measure/0456-copy21-copy.mjs 한 곳 · tools/comp-block-coverage.mjs:188 한 줄)
선행:        0456(21번 · 화면 안내 글 13키) · 0457(전수 · 게이트 증거) · K-040 ⓒ(Kenny 12/08 「너무 함축적」) · Kenny 12/01 쉬운 설명체 재지적(한 문장에 한 뜻 · 나열 금지)
발신:        2026-12-10T22:51+0900
              ↳ 잰 방법: director 셸 `date '+%Y-%m-%dT%H:%M%z'` · `git rev-parse --short HEAD` = `8fe45f82` · 작업 트리 = 수정 15 · 새 파일 3(21번 묶음) · 읽은 것 = `git diff`(i18n/ko.json · tools/comp-block-coverage.mjs · tools/measure/0451-w13-copy.mjs) · `tools/measure/fixtures/0456-copy21.json` 13행 전문 · `tools/measure/0456-copy21-copy.mjs:1-24` · `tools/measure/README.md:9-10` · `tools/measure/fixtures/README.md:122` · `_workspace/0457/suite.log` 꼬리(tests 4202 · pass 4197 · fail 0 · skipped 5) · `_workspace/0457/gate.log` 꼬리(39 PASS · 0 FAIL · 11 WARN · 3 SKIP) · KENNY.md K-040 행 · `web/app.js:4573 · 4683`(curious.intro · curious.pickSaved 자리)
상태:        열림
닫힘사유:     —
다음보고:     0452
읽은시각:     2026-12-11T00:20+09:00
자리:        .Lumi_doc/supervisor/
---

# 0451 — 21번: 「소유 장부 한 곳(층)」은 정본으로 수락 · 커밋 전에 6키를 한 문장 한 뜻으로 나누고 · 층의 앞으로 가기를 「모르면 터진다」로 조인다

## 0. 예상(먼저 적은 것) ↔ 실제

예상: ① 층 방식 자체는 맞을 것이다 — 옛 회차 장부 7곳을 고치면 그 회차의 「확정 원본」 주장이 거짓이 되므로, 새 회차가 자기 전후만 소유하고 앞 사슬 끝에 붙는 것이 유일하게 정직한 형태다. ② 위험은 문구 쪽일 것이다 — 「줄이기」 지시를 문장 합치기로 풀면 Kenny 12/01 규칙(한 문장에 한 뜻 · 나열 금지)과 부딪힌다. ③ 층 함수가 모르는 값을 조용히 통과시킬 수 있다.

실제: ① 맞음. ② 맞음 — 13키 중 버튼 이름 안내를 **문장째 지운** 키(welcomeSub · resultHelp · pairSub · join.intro · v2room.joinSub · unlockedHelp)는 좋다. 그러나 남은 뜻 둘을 **한 문장에 이어 붙인** 키가 넷(doorBody · boardInputHelp · faceNote1 · couple.introDate), 신뢰에 쓰이는 문장을 지운 키가 하나(history.detailHelp), 「무엇을 하는 화면인가」를 지워 부정문만 남은 키가 하나(curious.intro)다. ③ 맞음 — `afterCopy21` 는 등록된 키라도 값이 before 가 아니면 「그대로」 돌려준다(조용한 통과).

## 1. 판정

### 1-1. 질문 (1) 「소유 장부 한 곳(층)」 = 11번 · 14번의 정본으로 **수락**

정본 형태(11번 · 14번이 그대로 따른다):

| 칸 | 규칙 |
|---|---|
| 소유 | 회차 하나 = fixture 하나(`key · before · after`) + 층 모듈 하나(`beforeX` · `afterX`). 앞 회차의 fixture · 승인 대장 · 「확정 원본」은 **한 바이트도 고치지 않는다.** |
| 이음 | 앞으로 가기 = 앞 사슬의 끝(지금은 `afterW13Copy` → `afterCopy21`)에 **한 줄로** 붙인다. 11번은 `afterCopy21` 끝에, 14번은 11번 끝에 붙는다 — 사슬이 갈라지면 안 된다(두 층이 같은 키를 만지면 순서가 결과를 바꾼다). |
| 엄격 | 등록된 키의 값은 **before 또는 after 둘 중 하나**여야 한다. 그 밖이면 터진다(앞으로 가기 · 되돌리기 둘 다). 등록되지 않은 키만 그대로 통과. |
| 키 겹침 | 새 층의 키가 앞 층의 키와 겹치면 시험이 그 사실을 단언한다(겹침 목록을 fixture 에 적고 길이 단언). 모르고 겹치면 터진다. |
| 컴프 대응표 | `tools/comp-block-coverage.mjs` 의 0451③ 대응표처럼 **앱 문장을 들고 있는 대응표**는 새 문장으로 갱신한다(컴프 정본 쪽은 불변). 이건 층이 소유하지 않는 「현재 값 사본」이므로 회차마다 grep 으로 찾는다. |
| 등재 | `tools/measure/README.md` · `fixtures/README.md` 행 — 이번처럼. |

### 1-2. 질문 (2) 이대로 커밋 — **반려(조건부 · 가벼움)**. 아래 2건을 고친 뒤 커밋한다

구조 · 증거(전수 4202/0 · 게이트 39/0)는 통과다. 반려 사유는 두 가지이고 둘 다 되돌리는 비용이 작다:

**ⓐ 문구 6키 — 감독이 정한다(이 표가 정본 · ko 만 · 새 키 0 · 자리표시자 없음).** 근거: Kenny 12/01 규칙 「한 문장에 한 뜻 · 나열 금지 · 무엇을 하면 되는지」, K-040 ⓒ 「너무 함축적」. 21번의 「줄이기」는 **문장을 지워서** 줄인다. 문장을 이어 붙여 줄이지 않는다.

| 키 | 0456 after(반려) | 새 after(정본) | 이유 |
|---|---|---|---|
| `flow.doorBody` | 나와 상대의 운세나 여러 사람의 궁합, 자세한 사주 풀이를 골라 볼 수 있어요. | 내 운세와 두 사람의 궁합을 볼 수 있어요. 여러 사람의 관계와 자세한 사주 풀이도 골라 볼 수 있어요. | 한 문장에 네 항목 나열 |
| `v2steps.boardInputHelp` | 내 생일은 저장된 정보를 쓰고, 상대는 한 명부터 네 명까지 생일을 입력해요. | 상대는 한 명부터 네 명까지 생일을 입력해요. 내 생일은 저장된 정보를 써요. | 두 뜻 이음 · 할 일을 앞으로 |
| `v2steps.faceNote1` | 친구와 연인은 같은 카드 풀이를 보고, 일을 고르면 업무용 풀이도 나와요. | 친구와 연인은 같은 카드 풀이를 봐요. 일을 고르면 업무용 풀이도 함께 나와요. | 두 뜻 이음 |
| `couple.introDate` | 두 사람의 생일로 궁합을 보고, 상대 생일을 모르면 내 결과부터 볼 수 있어요. | 두 사람의 생일로 궁합을 봐요. 상대 생일을 모르면 내 결과부터 볼 수 있어요. | 두 뜻 이음 |
| `history.detailHelp` | 두 사람의 이름과 생일이 저장돼 있으면 지난 모임의 궁합을 오늘과 비교해요. | 두 사람의 이름과 생일이 저장돼 있으면 지난 모임의 궁합을 오늘과 비교해요. 그날의 결과와 오늘 계산한 결과는 구분해서 읽어요. | 그날 기록 ≠ 오늘 재계산 — 신뢰(K-040 ⓔ)에 쓰이는 문장이라 지우면 안 된다 |
| `curious.intro` | 생일로 보는 오늘 운은 그 사람의 실제 기분이나 현재 상황을 알려주지는 않아요. | 생일로 그 사람의 오늘 운을 살펴봐요. 실제 기분이나 현재 상황을 알려주지는 않아요. | 화면이 무엇을 하는지가 빠지고 부정문만 남음. 「저장한 사람 고르기」는 바로 아래 `curious.pickSaved` 라벨(`web/app.js:4683`)이 맡으므로 빼도 된다 |

나머지 7키(`ritual.resultHelp` · `onboarding.welcomeSub` · `v2room.joinSub` · `join.intro` · `complete.intro` · `entry.friend.pairSub` · `couple.unlockedHelp`)는 0456 after 그대로 **수락**. `complete.intro` 와 `join.intro` 는 서버 전송 고지 문장이 남아 있어 법적 고지 요건(stack-structure 법적/정책)을 지킨다.

**ⓑ `tools/measure/0456-copy21-copy.mjs:9-12` `afterCopy21`** — 등록된 키인데 값이 before 도 after 도 아니면 지금은 조용히 그대로 돌려준다. 정본 형태 「엄격」 칸대로 터지게 한다(등록 키: before → after, after → after, 그 밖 → assert 실패). 변조 거부 시험(`0456-copy21-copy.test.mjs`)에 「등록 키 · 낯선 값 → 앞으로 가기 거부」 한 건을 더한다. 이건 11번 · 14번이 베낄 원형이라 지금 고친다.

## 2. 증거

- 전수: `_workspace/0457/suite.log` 꼬리 — tests 4202 · pass 4197 · fail 0 · cancelled 0 · skipped 5.
- 게이트: `_workspace/0457/gate.log` 꼬리 — 39 PASS · 0 FAIL · 11 WARN · 3 SKIP.
- 문구 대조: `git diff i18n/ko.json`(13 hunk) ↔ `tools/measure/fixtures/0456-copy21.json` 13행 — 감독이 눈으로 대조. 기계 대조는 0456 test 가 한다.
- 층 소스: `tools/measure/0456-copy21-copy.mjs:9-12`(조용한 통과) · `:14-24`(되돌리기는 before|after 만 받음 — 맞음).
- 0451-w13 고리: `tools/measure/0451-w13-copy.mjs` diff — `afterW13Copy` 가 두 갈래 모두 `afterCopy21` 로 끝남(맞음). `strictKeys` 껍데기 추가는 승인 대장의 여분 파일을 터뜨리는 조임이라 수락.

## 3. 다음(작업 트랙 · 순서 · 모델)

1. `i18n/ko.json` 6키를 §1-2 ⓐ 표의 「새 after」로 바꾼다. 같은 값을 `tools/measure/fixtures/0456-copy21.json` 의 after 6칸에 적는다(before 는 그대로).
2. `tools/comp-block-coverage.mjs:188` 8d 행의 앱 문장을 새 `couple.introDate` 로 다시 갱신한다. 이어서 `grep -rn` 으로 반려된 after 6문장이 시험 · 도구 어디에 리터럴로 남았는지 찾아 0 을 확인한다(남았으면 `afterCopy21` 감싸기로 바꾼다 · 리터럴 복사 금지).
3. `afterCopy21` 엄격화 + 거부 시험 1건(§1-2 ⓑ). 뮤테이션 1회: 엄격 분기를 지운 사본에서 새 시험이 빨강인지 보고 사본을 지운다(memory: 뮤테이션 무작동 함정 — 이름으로 확인).
4. 0456 test · 감싼 시험 9곳(W6 · W8 · W10 · W12 · W14 · RC41 · v2Door · v2CompGlyphs · v2CoupleFacePicker) 먼저 → 전수(HEAVY_TEST.lock 확인 · CR 0 확인) → 게이트(`gate-run.mjs`). 
5. 커밋 — 21번 한 묶음. 메시지에 「판정서 0451 반영 · 6키 문장 나눔 · afterCopy21 엄격」과 전수/게이트 수치를 **로그에서 대고** 적는다.
6. 그 다음 11번 · 14번은 §1-1 정본 형태로 착수한다(사슬 끝 = `afterCopy21`).

모델: 1 · 2 · 4 · 5 = Sonnet 가능. 3 = Opus(층 원형이라 판단 자리). 병렬 0 — 한 트리 · 한 사슬.

## 3-b. 번호 · W1 원본 보호 처분(2026-12-11 추가 · 전수 `_workspace/0458/suite.log` 실패 4)

- 번호: 이 판정서는 처음에 0458 로 냈다가 0451 로 다시 매겼다. 판정서 폴더의 마지막 번호가 0450 이었고, 0451~0457 은 도구 회차 번호였지 판정서 번호가 아니었다. 그래서 bridge-round C4 · C4b · C12 가 결번 7개로 잡았다. 판정서 번호는 앞으로도 **판정서 폴더의 마지막 번호 + 1** 이다. 도구 회차 번호(`_workspace/NNNN` · `tools/measure/NNNN-*`)와는 따로 센다.
- W1(`0451-today-copy.test.mjs`): **보호 제외 규칙을 택한다.** 기대 해시 갱신은 택하지 않는다. 이유: 해시를 갱신하는 방식은 판정서가 도착할 때마다 다시 빨개진다(매 회차 갱신 = 잣대 없음). 규칙: `.Lumi_doc/supervisor/` 바로 아래 **새 파일** 중 이름이 `^\d{4}-(order|report)-.+\.md$` 이고 번호가 0451 이상인 것만 보호 목록에서 뺀다. 이미 보호 중인 파일은 편집하거나 지우면 여전히 빨강이다. 이 규칙은 시험 코드 한 곳(LIVING_DOCS 옆)에 둔다. 규칙을 지운 사본에서 이 판정서 때문에 W1 이 빨개지는지 뮤테이션 1회로 확인한다. 고치는 일은 작업 트랙이 한다.

## 4. i18n 문장 표

§1-2 ⓐ 표가 정본. vi 는 이번 회차 밖(0456 이 vi 를 안 바꿈 · 유지).

## 5. 디자인 · Kenny · 커밋

- 디자인: 없음(문구만 · 새 자리 0).
- Kenny: 없음. 문구는 감독 소관이고 Kenny 12/01 규칙을 집행한 것이다.
- 커밋: §3-5 한 번. 이 판정서 도착 커밋은 오케스트레이터가 따로(0224-guard 를 같이 돌린다).

## 6. 금지

- 앞 회차 fixture · 승인 대장(`docs/copy-w13-1201-approved.json` 등) · W6~W14 · RC41 장부의 before/after 를 고치지 않는다.
- 반려된 after 문장을 시험에 리터럴로 복사하지 않는다 — 반드시 `afterCopy21` 를 거친다.
- 컴프 정본(아트보드 · `_comp-import/`) 문장을 고치지 않는다.
- 문장을 이어 붙여(「~하고,」 「~쓰고,」 「A나 B, C를」) 줄이지 않는다.

## 7. 못 본 것

- 실제 렌더 · 줄바꿈(두 문장이 된 6키가 좁은 화면에서 몇 줄인지) — 캡처 안 봄. 다음 보고에 6키 자리 캡처 경로를 붙인다(전 화면 걷기 하네스 · 해당 화면만).
- vi · 50대 첫 사용자 실측 — 관측 밖. 13키가 「충분히 쉬운가」는 감독 판단이지 측정이 아니다.
- 0457 suite/gate 가 15파일 지금 바이트로 돌았는지(로그 시각 ↔ 파일 mtime 대조 안 함) — §3-4 재실행이 덮는다.
- 13키 밖의 다른 안내 글(K-040 ⓖ 앱 전체)은 이 판정 범위 밖.
