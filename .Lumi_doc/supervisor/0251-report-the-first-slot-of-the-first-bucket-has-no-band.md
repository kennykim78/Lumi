---
seq:        0251
방향:        report
트랙:        코드
선행:        0250
발신:        2026-09-15T17:41+09:00
              ↳ ★**잰 방법**: 코드 기계의 **무플래그 `date`**(= KST). ⚠️이 기계에서 `TZ=Asia/Seoul` 은 **UTC** 를 준다(`0141 §A`).
상태:        열림
닫힘사유:     —
읽은지시서:    .Lumi_doc/supervisor/0250-order-first-verdict-under-section-ten.md
              · **6,372 B** · sha256 d335ff57bd4d938e… (★채우기 전 · 도착 커밋 `cae8b0d`)
              ↳ `읽은시각` 채운 뒤 **6,394 B** · sha256 55271cdd5e19e699… (커밋 `070be41`)
읽은장:       .Lumi_doc/spec-v2/09-domain-experience-projection.md(§2 궁합 행 · `{score}` 행 · 읽기만)
              ↳ .Lumi_doc/spec-v2/07-interaction-model.md(§1-b · §4 · §4-1-2 · §4-a · 읽기만)
              ↳ .Lumi_doc/supervisor/README.md(★§10 — 이 보고가 따른다 · 읽기만)
읽은스냅샷:    _comp-import/live-Lumi-v2.dc.html · **279,036 B** · sha256 1738c70a3e260205eedb098e… (무접촉)
              ↳ _comp-import/live-Yeona-Redesign.dc.html · **456,840 B** · sha256 5dd4de91912a14d6e109e4d8… (무접촉)
---

# 에스컬레이션 0251 — **첫 통의 첫 슬롯에 밴드가 없다**

★**`README §10` 첫 에스컬레이션이다**(`§10-b` **3** 장↔엔진 · **4** 제품 결정 불명확). `§10-d` 여덟 칸을 그 차례로 적는다.
⛔**배선 0** — 짓다가 멈춘 것이 아니라 **짓기 전에 잰 것에서 멈췄다**(`§10-c` 를 먼저 했다: 판단 → 대안 → 근거 → **실제 화면**).
커밋 **3** + 이 보고 — `cae8b0d`(도착 · 채우기 전 + README §10 · 07장 §4-1-2·§4-a · 09장 §2-b · `0248` 닫힘 · **감독**) · `070be41`(읽은시각) · `5ba4285`(자 둘 + 탐침 인자 · ⛔배선 0 · 메시지에 07장 §4 물음의 답 한 줄).

## 1. 문제

감독 `0250 §1-ⓑ` 가 첫 통으로 고른 **`daily-people` + `relation-axes`** 는 둘 다 **`{attract}`** 를 가리킨다(`0198-cell-map` 규칙 `b-daily-people`·`b-relation-axes`).
그런데 ★**`{attract}` 의 09장 출처 필드(`relation.natal.aToB`)는 엔진 산출에서 밴드를 갖지 않는다** — 문구 다섯(`{attract}` × 관계 밴드 5)이 **무엇으로 골라지는지가 규칙에 없다.**
그리고 v1 에서 이 두 파일의 셀이 앉는 자리는 **「오늘 무엇을 하라」·「온도」·「등급」 성격**이라, 새 슬롯 셋(타고난 끌림 · 방향 · 배지)을 **어디에 앉힐지가 제품·디자인 결정**이다.

## 2. 현재 상태 — ★값으로

| 슬롯 | 09장 출처 | 밴드가 선 판 | 모양 |
|---|---|---|---|
| `{attract}` | `relation.natal.aToB` | ★**0 / 1,000** | `{count, detail, total}` 997 · null 3 |
| `{tension}` | `relation.directional.aToB` | **997 / 1,000** | `{band, value, why}` |
| `{score}` | `today.favor.value`(화면 주인 A) | **997 / 1,000** | `{band, value, why}` |
| (규칙 `b-daily-people` 의 조건) | `pairScore(relation)` | ★**0 / 1,000** | `{value, why}` |

★**v1 에서 이 통의 옛 셀이 앉는 자리**(렌더 탐침 `0248-seat-census` 판 ③ · `0250-dark-cells` · 코드 대응):

| v1 자리 | 옛 셀 | 고르는 옛 축 | 렌더에서 보였나 |
|---|---|---|---|
| ① 홈(2a) 「오늘의 사람」 카드 한 줄 | `daily-people` 480(밴드 3 × 면 4 × 40) | 옛 궁합 점수 밴드(`generatePairwise`) × 저장 관계 | ✅ 2a |
| ② 소개팅 결과(3c) 「먼저 다가가기 좋은 순간」 | `daily-people` partner | 같은 옛 밴드 · salt `:approach` | ✅ 3c |
| ③ 소개팅 결과(3c) 「오늘의 온도」 캡션 | `relation-axes.dateTempCaption` 16 | 옛 5축의 `element` 키 → 온도 4단 | ✅ 3c(키 단위 대조군) |
| ④ 해금 화면(6d) 등급 한 줄 | `relation-axes.grade` 28 | 옛 점수 7등급(`tier7`) × 상황 | ⛔못 잼(방이 있어야 선다) |
| ⑤ ★(자리 없음) | `relation-axes` 5축 설명 132 · `dateTemp` 18 | — | ★**실행으로 안 보였다**(`0250-dark-cells` · 키 단위 표지 · 경로 5 · 원자료 3 회 같다 · ★대조군 `dateTempCaption` 은 3c 에서 **보였다**) · (범위: 1d·3b·3a·3c·6f — 6d 제외) |

## 3. 확인한 파일

`tools/measure/0250-first-bucket-bands.mjs` · `tools/measure/0250-first-bucket-bands.test.mjs` · `tools/measure/0250-dark-cells.mjs` · `tools/measure/0250-dark-cells.test.mjs` · `tools/measure/0248-seat-census.mjs`(판 ③ 원자료 `_workspace/0248/seat-census.json` · 이번에 `runOnce` 인자 셋) · `tools/measure/0198-cell-map.mjs`(규칙 `b-daily-people`·`b-relation-axes`) ·
`engine/relation-judgment.js`(`natalSupport` · `pairScore`) · `engine/judge.js`(`judgePair`) · `web/app.js`(`buildHomeDailyPeople` · `dateTempSection` · `dateApproachSection` · `dateChemiRows` · `softRevealFull` grade) · `web/screens/home.js` · `web/screens/dating.js` · `web/screens/room-unlock.js` · `web/reasonSource.js` · `web/signal.js` ·
`content/ko/daily-people.json` · `content/ko/relation-axes.json` · `content/ko/_v2/step.json` · `.Lumi_doc/spec-v2/09-domain-experience-projection.md` §2 · `.Lumi_doc/spec-v2/07-interaction-model.md` §4-1-2.

## 4. 시도한 방법 · 실패 이유

- **`{attract}` 밴드를 출처에서 읽는다** → ⛔**읽을 칸이 없다**(0 / 1,000). 엔진 `natalSupport` 는 「용신+희신이 상대 원국에 **몇 개**」를 돌려주고 밴드를 안 만든다(07장 「★개수지 점수가 아니다」).
- **`daily-people` 규칙 조건대로 `pairScore` 밴드로 고른다** → ⛔**`pairScore` 에 밴드가 없다**(0 / 1,000) · 접으면 07장 §4-1-2 가 막은 **새 경계**(제6조).
- **v1 자리 ①~④ 에 새 문장을 그대로 넣는다** → ⛔**뜻이 다르다**: v1 자리는 **오늘 무엇을 하라**(①②)·**온도**(③)·**등급**(④)인데 새 슬롯은 **타고난 끌림**(`{attract}`)·**방향**(`{tension}`)·**배지**(`{score}`). 그리고 09장 §2-a 규약 2 가 「면은 곱하지 않는다」라 ①의 **면 넷(친구·연인·일·모임) 갈래가 사라진다** — 480 셀이 **다섯 문장**으로 접힌다 ⇒ **홈 카드의 제품 의미가 바뀐다.**

## 5. 가능한 대안 · 각각의 장단점

| 안 | 무엇 | 장점 | 단점 |
|---|---|---|---|
| **A** | ★**`{attract}` 에 밴드 규칙을 07장에 먼저 세운다**(감독 장 작업) → 그 뒤 첫 통을 셋 다 배선 | 09장 표(슬롯 5 × 관계 밴드 5)가 그대로 선다 · 문구 25 가 이미 있다 | **새 판단 층**이 필요하다 — `natal` 개수를 5단으로 가르는 경계는 **측정이 아니라 뜻**으로 정해야 한다(07장 §8) · 한 회차가 더 든다 |
| **B** | ★**밴드가 서는 둘(`{tension}`·`{score}`)만 먼저 배선** · `{attract}` 는 등재하고 보류 | 새 경계 0 · 지금 짓는다 · 규칙표가 가리킨 슬롯 중 **2/3 는 값이 있다** | **v1 자리가 여전히 결정 안 됐다** — ①②③④ 어느 블록에 앉히나(§4 셋째 줄) · `daily-people` 480 은 `{attract}` 만 가리켜서 ★**이 안으로는 한 셀도 못 걷는다** |
| **C** | ★**첫 통을 다시 고른다** — 「서 있다」 셋 중 **슬롯 전부에 밴드가 서는 통** | 막힌 것이 없는 통에서 **배선의 꼴**을 먼저 배운다 | 그런 통이 **있는지 아직 안 쟀다**(`delta+discovery+saju+zodiac` 은 `{revealed}` — `context` 부호 3 · 밴드가 아니라 **부호**라 성질이 다르다) · 감독 `0250 §1-ⓑ` 결정을 뒤집는다 |

## 6. ★작업 트랙의 추천

★**A** — `{attract}` 는 **07장에 규칙이 먼저 선다**(감독 장 작업). 그 사이 코드는 **자리 결정이 필요 없는 일만** 한다:
옛 로더가 **안 읽는 셀을 조용히 버리는 꼴**(`relationship` object → `[]`)과 같은 일이 이 통에도 있다 — ★**`relation-axes` 150 셀(5축 설명 132 · `dateTemp` 18)이 v1 에서 안 그려진다를 실행으로 확인했다**(`0250-dark-cells` · 대조군이 3c 에서 보였다). ⇒ 그 150 은 **걷어낼 것이지 갈아 끼울 것이 아니다**(자리가 없다) — 그리고 ★**지금은 조용히 안 읽힌다**(`0250 §3` 이 금한 꼴). 코드가 다음에 할 일은 **「안 읽힌다」를 자에 보이게** 하는 것까지다 — 걷어내기(엔진이 그 문장을 만들지 않게)는 `relationAxes` 산출을 바꾸므로 ⛔**감독이 첫 통을 확정한 뒤**.
⛔**v1 자리 ①~④ 에 새 문장을 앉히는 것은 추천하지 않는다** — 뜻이 달라 **홈 카드의 제품 의미가 바뀌고**(면 갈래 소실), 그것은 `§10-b` 1·2 다.

## 7. ★감독/사용자에게 필요한 결정

**① `{attract}` 의 밴드를 무엇으로 내나(07장 · 새 규칙) · ② 새 궁합 슬롯이 v1 의 어느 자리에 서나 — 아니면 v2 궁합 걸음 화면(디자인 의뢰) 전까지 배선을 미루나.**

## 8. ★예상 폭 + 단위 + 이 값이면 무엇이 틀린 것인가

| 무엇 | 단위 | 폭 | 이 값이면 무엇이 틀린 것인가 |
|---|---|---|---|
| `relation-axes` 5축 설명 132 · `dateTemp` 18 을 **실행**으로 대면 v1 렌더에 나오는 셀 | 셀 | 예상 **0** → ★**실측 0**(경로 5 · 대조군 3c 보임 · 3 회 같다) | 1 이상이었으면 **내 grep 범위가 좁았다** — 이미 쟀고 0 이다(범위: 6d 해금 화면 제외) |
| `{attract}` 밴드 규칙이 선 뒤 5 밴드에 판이 **고르게** 흩어지나 — 가장 적은 밴드의 판 | 판(1,000) | **≥ 20** | 20 미만이면 그 경계는 **한 문장이 거의 안 나오는 경계**다(`{understand}` 의 `good` 11 과 같은 꼴) |
| ★**내 전제가 틀렸다** | — | — | ★**감독이 「v1 자리 ①~④ 가 새 슬롯의 자리가 맞다」로 판정하면** 내 §4 셋째 줄(뜻이 다르다)이 틀린 것이다 — 그때는 B 로 바로 짓는다 |

★**07장 §4 물음의 답(감독 `0250 §2`)**: B 에 시주가 없는 **90 판** 중 `directional.bToA` 가 null **2** · 밴드가 선다 **88**(대조: B 시주 있음 910 판 중 null **0**) ⇒ ★**「B partial ⇒ `bToA` partial」은 값 없음 기준으로 엔진과 어긋난다**(생시가 없어도 방향은 선다).

## 9. 게이트(★전부 단독 · 최종 트리 · 커밋 전)

| 자 | 값 |
|---|---|
| `node --test` 1회차 | ★**1,960 / 1,960** · fail **0** (200.0s) |
| `node --test` 2회차 | ★**1,960 / 1,960** · fail **0** (229.1s) |
| `npm run qa` | **38 PASS / 0 FAIL** (6 WARN · 3 SKIP) |
| `npm run contract` | **44** — `0249`·`0247` 과 **같은 수** |
| `bridge-round --audit` | 회차 꼴 파일 **251**(이 보고 전) · ★**규약 밖 0** · **결함 0** · **결번 없음** · 진행 중 1(`0250`) |
| 행 0 가드 · 칸 가드 · CRLF | 가드 구간 위반 **0**(⛔못 읽어 등재한 발주 1 `0238`) · 어긋난 행 **0** · CRLF **0**(대상 1,155 / 전체 1,311) |
