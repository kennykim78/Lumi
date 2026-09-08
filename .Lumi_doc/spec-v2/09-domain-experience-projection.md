# 09 Domain + Experience Projection — 트레이스가 걸음과 슬롯이 되는 곳

> **필자** 감독 · **회차** `0194` 초안(2026-09-07) · **헌법** 제4조(표현) · 제5조(랜덤은 표현만) · 제5조-b(액션) · 제5조-c(도구) · 제6조(합류) · 제7조(트레이스)
> ★**확정 5/7**(`0199` 뒤 §2-b·§2-c 추가 — 반대 방향 표 · `domain` 접기 · 리포트 면 신설) — `규칙` 의 문구 자리(B-2 시나리오)와 `픽스처`(슬롯↔필드 대조 테스트)는 13장·B-2 뒤. **슬롯의 정본은 이 표다**(`0209`: 저장소 `design-system/` 번들 = `tools/ds-bundle.mjs` 가 이 표에서 기계 생성 → DS 프로젝트 카드 · 디자인은 카드를 읽는다). 뿌리는 `live-Lumi-v2.dc.html` 43(`0185` 기계 추출)이고 **RC15 5판에서 `{daeun}` 하나가 늘어 44** 다. 이 장은 그 44 를 **11장 트레이스 필드에 하나씩 묶는다**. 묶이지 않는 슬롯이 있으면 그것이 발견이다.

| 칸 | 내용 |
|---|---|
| **입력** | 11장 `trace`(사람 하나 · 둘 · n) · 03장 `confidence` · 면(`face`: today/couple/friend/lover/work/board/**report**) · 날짜 · 사용자 액션 상태(10장) |
| **출력** | **`ExperiencePlan`** = 걸음 목록 + 걸음마다 `{question, instrument, reveal, slots{…}}` · 슬롯 값은 **트레이스 필드 참조 + 문구 키**(문장 자체는 13장 콘텐츠 팩) |
| **규칙** | §1 걸음 뼈대(면마다) · §2 슬롯 **44** ↔ 필드 · §2-b 화면→슬롯 · §2-c `domain`→면 · **§2-d 리포트 면 `{r_*}` 12** · §3 도구 선택(5-c) · §4 보드 순위 · §5 금지 |
| **의존** | 11(트레이스) · 05-c 도구 · RC13-A/B1 프레임 · 13(문구 키) · 10(액션 상태) |
| **미지** | 시나리오(어느 신호가 어느 문장) = B-2 · 도구 로테이션의 실제 신호 이름 · 4인 초과 보드의 `{p6+}` |
| **픽스처** | ⛔없음 — 13장 뒤 「슬롯 **44** + `{r_*}` 12 가 전부 채워지는 트레이스 셋」 골든 |
| **트레이스** | 이 장은 트레이스를 **읽는다** · 쓰는 것은 `plan.why`(어느 필드에서 왔나) 하나 |

---

## 1. 걸음 뼈대 (RC13-A 1~4판 그대로 · 걸음 수 불변)

| 면 | 걸음 | 여는 층(11장) | 도구 |
|---|---|---|---|
| **오늘** | ① 첫 신호(액션 0) | `natal` + `today.favor` 밴드 | 없음(`{signal0}` = 화면 소유) |
| | ② 도구 걸음 | `flow.day`(주사위) · `today.favor`(펜듈럼 예/아니오) · `judgment`(수정구) · `calendar.pillars`(만세력) | ★로테이션(§3) |
| | ③ 타로(고정) | `tarot`(08장 · 지금 자리만) | 카드 3장 |
| | ④ 한 문장 | `today` + `tarot` 합류(제6조) | 결론 카드 |
| **궁합·친구·연인·직장** | 끌림 | `relation.natal.aToB` (「이 사람이 내게」) | 주사위 |
| | 긴장 | `relation.directional.aToB` | 카드(위치 A→B) |
| | 흐름 | `relation.directional.bToA` + `relation.current` | 카드(위치 B→A) · `{flow_couple}` |
| | 이해 | 넷의 합류 → `{understand}` · `{story}` | Reveal(P0 탭 · P1 수정구) |
| **보드(n인)** | 3 질문(렌즈) | `relation` n(n−1)/2 쌍의 `directional`·`current` | 관계판 · 액션 무관 |

★면(friend/lover/work)은 **파라미터**다 — 걸음·층·도구 같고 **질문 슬롯만** 다르다(`{q_friend1}` `{q_lover1}` `{q_work1}` · 07장 `Context`).

## 2. 슬롯 44 ↔ 트레이스 필드 (★RC15 5판 뒤 43 → 44 · `{daeun}` 신설)

| 슬롯 | 출처 필드 | 종류 | 면 | 비고 |
|---|---|---|---|---|
| `{signal0}` | `today.favor.band` + `judgment.strength.band` | 판단 → 문구 키 | today · couple(상대 보기) | 화면 소유 · 액션 0 · 궁합 「상대 보기」는 같은 슬롯에 상대 트레이스(RC15 5d) |
| `{q1}` `{q2}` `{q3}` | 걸음 번호 + `face` | 문구 키 | all | 엔진이 **상태에 따라 고르는** 질문(5-c 규칙 5) |
| `{invite}` `{instrument}` | §3 로테이션 결과 `plan.instrument{id, why}` | 판단 → 문구 키 | today | 「오늘의 도구」 |
| `{flow}` | `flow.day.pillar` + `flow.day.favor` | 사실+판단 | today | 주사위 결과 = 방향·장소 문구 키 |
| `{q_pend}` `{q_crystal}` `{q_almanac}` | 도구별 질문 문구 키 | 문구 키 | today | 도구 걸음 ② 변형 |
| `{revealed}` | `judgment.yongshin.why` 또는 `flow.month/year`(배경) | 판단 | today | 수정구 「숨은 신호」= `today.context` 중 하나 |
| `{pillar_y}` `{pillar_m}` `{pillar_d}` `{pillar_h}` | `calendar.pillars.*` | ★사실 | today | 時柱 없으면 빈 자리 + `{precisionNote}` |
| `{position}` `{cardName}` | `tarot.position` `tarot.card` | 사실(카드는 사실 · 제1조) | today · couple | 08장 뒤 |
| `{signal}` `{interp}` | 걸음의 여는 층 값 + 문구 키 | 판단 → 문구 | all | 걸음마다 다른 필드 · 같은 모양 · ★걸음 ③: `{signal}` = 조합 한 줄(`tarot.combos`) · `{interp}` = 카드 뜻(`meaningKey` · 카드마다 ×3/×2 · RC15) |
| `{final}` | `today` + `tarot` 합류 | 판단(제6조) | today | 한 문장 |
| `{score}` | `today.favor.value`(−4~+4) **밴드로만** | 2급 | couple | 숫자 금지(헌법) · `{final}` 뒤 배지 |
| `{precisionNote}` `{fillLater}` | `input.confidence` · 각 층 `precision` | 미지 | all | 03장 §4 — **결과를 바꾸는 층에서만** |
| `{attract}` `{tension}` `{flow_couple}` `{understand}` `{story}` | `relation.natal.aToB` · `relation.directional.aToB` · `relation.directional.bToA`+`current` · 합류 · 합류 문단 | 판단 | couple(friend·lover·work) | 궁합 4걸음 |
| `{q_couple1..4}` `{q_friend1}` `{q_lover1}` `{q_work1}` | 면 × 걸음 문구 키 | 문구 키 | couple(friend·lover·work) | 면은 파라미터 |
| `{boardPair}` `{boardRole}` `{boardWatch}` | §4 순위 규칙의 1위 쌍 · 사람 · 주의 쌍 | 판단 | board | 보드 3 렌즈 |
| `{p1}`…`{p5}` | 방 구성원 이름(입력 · 표현) | 입력 | board | 6인 이상은 미지 |
| ★`{daeun}` | `flow.daeun.current.pillar` + `current.favor.band` · `currentReason` | 사실+판단 | today | **RC15 신설(44)** · 만세력 4d 안 「지금 흐름」 한 줄 · `gender null` → 방향 둘 = 두 줄 + `{precisionNote}` · `before-first` → 「아직 첫 대운 전」 |

**44 전부 묶였다**(RC15 5판 뒤 `{daeun}` 신설 · `면` 열 = `0209 §6-⑥` ⓑ · `all` = 오늘·궁합·보드 공통 · `couple(…)` = 궁합 계열 넷) — 묶이지 않은 슬롯 0 · 필드인데 슬롯 없는 것: `judgment.strength.score`(숫자 · 안 보인다 — 맞다) · `flow.daeun`(★**대운 걸음이 없다** — RC13 은 대운 전에 그려졌다 · B-2 에서 「만세력 펼치기」 뒤 한 줄로 붙일지 · 새 걸음은 아니다 · 미지 등재).

## 2-b. ★반대 방향 — 화면 → 슬롯 (`0199 §2` · 표는 두 방향이다)

§2 는 「슬롯 → 필드」 한 방향이었다. 지금 팩이 채우던 **화면**에 슬롯이 있는지를 반대로 센다(자 = `tools/measure/0198-cell-map.mjs` · 셀 3,621 · ⓓ 1,267):

| 지금 팩이 채우던 화면 | 셀 | 슬롯 있나 | 처분(감독 `0200`) |
|---|---|---|---|
| 오늘(fortune · actions) | 407 | ✅ 오늘 4걸음 | ⓑ — `domain` 축은 **면으로 접는다**(§2-c) |
| 궁합 2인 · 보드 | — | ✅ | 07장 `relation` 조건 |
| ★**최종 리포트**(⚠️Kenny 09-07 15:5x: **유료가 아니다** · 과금은 검수 뒤 검토) | **795** | ⛔**없다** | ★**「리포트 면」 신설** = 트레이스 **재렌더 전용 면**(15장 §0 v2 의 짝 · 걸음 없음 · 액션 0 · 도구 0 · 슬롯은 트레이스 층 여섯을 **순서대로** 펼친다) — 디자인 **B-3** 의뢰 자리(RC13 은 리포트를 안 그렸다) |
| 시간대(아침~밤) | 120 | ⛔ | **NOT BUILD v2**(16장) — 판단 없이 문장만 바꾸는 축(제4조 껍데기) · 되살리려면 `when` 의 시각 → 時支 favor 로 **판단**을 먼저 세운다(06장 §미지) |
| 수비학 · 별자리 | 180 | ⛔ | **NOT BUILD v2**(16장 · 제8조 — 별도 판단 층 없이는 껍데기 · 5-c ⓒ 와 같은 부류) |
| 「그 사람, 궁금해」 | 88 | ⛔(면 아님) | **궁합 면 안의 「상대 보기」** = 상대 트레이스의 `natal`·`judgment` 를 `{signal0}` 모양으로 — 새 면 아님 · B-2 재료 |
| 보드 자리배치 · 미션 | 54 | ⛔ | **10장(액션 상태)** — 액션은 렌즈 · 트레이스 밖 |
| 럭키 · 파티 intro/outro | 30 | ⛔ | 폐기 후보(표현 장식 · 슬롯 없음 = 없어도 된다) |

★**규율**: 매핑 표는 **두 방향 다** 센다 — 「전부 묶였다」는 한 방향의 참이다(`comp-coverage-matrix` 사고 · 세 번째).

## 2-c. `domain` 축 → 면으로 접는다 (`0199 §3`)

옛 `domain`(overall·love·money·work·health)은 트레이스에 없다. **면이 그 자리다**: `overall → today` · `love → lover` · `work → work` · `money`·`health` → ⛔**지금 면 없음**(16장 NOT BUILD v2 · 열 때는 십성 축 — 財星·官星 favor — 으로 **판단을 먼저**(05장 §미지 등재) · 문장만 옮기지 않는다).

## 2-d. 리포트 면 슬롯 `{r_*}` — **12** (RC15 5f · `0211 §7-2` 뒤 감독 신설)

리포트 면은 **걸음 0 · 액션 0 · 도구 0**(§2-b)이라 걸음 슬롯 44 를 쓰지 않는다. 층을 **순서대로 펼치는** 자리만 있고, 이름은 층 이름을 따른다(11장 §1 · 08장 §6·§7).

| 슬롯 | 출처 층 | 종류 | 비고 |
|---|---|---|---|
| `{r_head}` | `input.birthDate` + `when` | 사실 | 리포트 머리 · 이름은 표현(트레이스 밖) |
| `{r_input}` | `input` + `confidence` | 사실+미지 | 무엇을 받았나 · 「모른다고 한 것」을 그대로 |
| `{r_calendar}` | `calendar.pillars` + `termYear` + `anchor` | ★사실 | 네 기둥 · 절기월 · 규약 표지 · 時柱 없으면 빈 자리 |
| `{r_natal}` | `natal`(일간 · `elements` · `tenGods` · `twelveStages` · `hidden`) | 사실 | RC15 미지 ④ 의 자리 — 일간·십성은 **여기** |
| `{r_judgment}` | `judgment.strength` + `yongshin{method, why}` | ★판단 | 밴드 · 용신 체계 이름 · `why` 구조 · `uncertain` 이면 그 말을 한다 |
| `{r_flow}` | `flow.daeun.current` · `year` · `month` · `day` | 운 | 네 줄 · `currentReason` 있으면 그 줄에 |
| `{r_today}` | `today.favor` + `context[]` | 판단 | 합산 0 을 문장에서도 지킨다(배경은 배경으로) |
| `{r_tarot}` | `tarot.positions[]` + `combos[]` | 사실+판단 | 없으면 **섹션째 없다**(빈 섹션 0) |
| `{r_final}` | `final{sajuBand, tarotSignal, agree}` | 판단(제6조) | 한 문장 · 궁합이면 `{a,b}` 둘 |
| `{r_relation}` | `relation` + `pairScore.why` | 판단 | ★궁합 리포트에만 · 두 사람 층 아래(RC15 5f) |
| `{r_precision}` | 각 층 `precision` + `input.confidence` | 미지 | 층마다 흩어진 것을 **한 번** 모은다 — ⛔결과를 바꾸는 층만(03장 §4) |
| `{r_pin}` | `engineVersion` + 저장 시각(15장 §0) | 운영 | 「이 리포트는 그때의 계산입니다」 자리 · 재렌더의 근거 |

★**리포트는 재렌더다**(15장 §0 v2) — 이 슬롯들은 **저장된 트레이스**를 읽는다. 저장 당시 없던 층(`tarot`·`final`)은 **섹션이 없다**(나중 엔진으로 채우지 않는다 · `0211` 어댑터가 「없는 것」을 잠근 그 원리).
⛔`{r_*}` 에 **점수 숫자 0**(`{score}` 와 같은 규율) · 걸음 슬롯 이름 재사용 0(같은 값을 두 이름으로 부르면 대조가 깨진다).

## 3. 도구 선택 (헌법 5-c 규칙 2 · 결정론 · 저장)

```
instrument = pick(today.favor.band, today.context, dayIndex(when))
```
- 후보표(의미 → 도구): `flow.day` 가 이동·변화 신호(favor 절대값 ≥ 2) → **주사위** · `today.favor.band` 가 「조심/순조」 경계(값 ±1) → **펜듈럼**(예/아니오가 뜻이 있는 날) · `today.context` 에 `daeun`/`year` 가 `day` 와 부호 반대(0193: 36.9%) → **수정구**(「숨은 신호」가 실제로 있는 날) · 첫 방문·`input.confidence.birthTime = unknown` → **만세력**(신뢰 장치 + 時柱 빈 자리 보여 주기).
- 후보가 둘 이상이면 **rotation**: `dayIndex(when) mod 후보수` — 날짜 결정론 · 같은 날 같은 도구 · 시드 아님(제5조 · 5-c 규칙 2).
- `plan.instrument.why = { candidates[], rule, picked }` → 트레이스 밖 `plan` 에 남는다(11장 §6 · 액션 상태는 10장).
- P0 = 주사위·타로만이면 후보표는 「주사위」 하나 — **그래도 `why` 는 남는다**(빈 후보표가 아니라 「P0 라서 하나」).

## 4. 보드 순위 (점수 2급 · 15장)

「오늘 가장 먼저 움직이는 관계」 = 쌍 중 `relation.current.a.value + current.b.value` 가 **가장 크고** `directional` 두 방향이 **둘 다 0 이상**인 쌍 · 동점이면 `natal.aToB + bToA` 큰 쌍 · 그래도 동점이면 **구성원 입력 순**(결정론 · 난수 0). 「이 사람의 역할」 = 그 사람이 낀 쌍들의 `directional` 합 부호(주는 쪽/받는 쪽). 「주의할 조합」 = `directional` 두 방향이 둘 다 음수인 쌍 · 없으면 **「없다」를 말한다**(빈 자리 카드 `0078` 계열 · 보험).

## 5. 금지 (이 장에서)

- 슬롯에 **숫자 점수**를 넣는 것(`{score}` 는 밴드) · 걸음 추가 · 액션이 트레이스를 바꾸는 것(5-b) · 도구를 시드로 고르는 것(5-c) · 문장을 이 장에 적는 것(13장) · 면마다 다른 생성기(제8조 — 면은 파라미터).

## 6. B-2 로 넘기는 것

시나리오(어느 밴드·어느 방향이 어느 문구 키로) · 문구 키 목록(13장) · 대운 한 줄의 자리 · 도구별 ② 프레임의 `{q_*}` 실제 문구 · `{p6+}`.
