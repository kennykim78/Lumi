# 궁합 걸음별 층 표 — 0329 §3 B6 (전제: `0328 §4-3` · 수락 기준: `0328 §5-B 1` · `0328 §10`)

> 자리: 감독 소유 파일(`.Lumi_doc/spec-v2/09-...md`, `.Lumi_doc/supervisor/*`)이 아니므로 작업 트랙 산출물로 여기 둔다.
> 반입(이 표를 09장·감독 문서에 옮기는 일)은 director 몫 — 이 파일은 그 전 단계의 원자료 + 완성 표다.
>
> 표 모양(`0328 §10` 수락 기준): **②③④(세 걸음) × {step}·{signal}·{interp}·{story}(네 칸) = 12 칸, 빈 칸 0**.
> 칸 내용 = 슬롯 이름 · 필드(트레이스 경로) · 밴드 갈래 · 팩 키(`0328 §4-3` 요구).

## 요약 — 바로 보는 결론

- **12/12 칸 채움. 「모름」 칸 0.**
- **`{interp}` ≠ `{signal}` 필드인 걸음: 0/3 (없음).** 세 걸음(②긴장·③흐름·④이해) 전부 `{signal}`과 `{interp}`가 **같은 필드**(`band[step]`, 즉 그 걸음의 밴드 값 그 자체)에서 나온다. → `0328 §4-3`의 전제 ③("`{interp}`가 `{signal}`과 같은 밴드 갈래를 든다")은 **3/3 걸음 모두 성립**. 전제가 틀린 걸음은 없다 — `{signal}`을 화면에서 내리는 `0328 §4-3` 결정은 코드 사실과 맞다.
- ★**화면은 아직 안 내렸다** — `web/screens/v2-couple-steps.js:494`가 지금도 `if (r.signal) s.appendChild(...)`로 `{signal}`을 그린다. `{signal}` 15칸을 화면에서 빼는 일(`0328` §5-B 3 / `0329 §3` B8)은 **별도 미완료 커밋**이고 이 표가 그 전제를 확인해 준 것뿐이다. (`git log`에서 B8 해당 커밋 확인 안 됨 — 2026-10-01 현재.)
- ★**발견(표 밖 관찰, 보고용)**: 09장 §1(스펙)은 ③흐름의 여는 층을 "`relation.directional.bToA` + `relation.current`"라 적지만(`09-domain-experience-projection.md:52`), 실제 코드(`web/screens/v2-couple-steps.js:119`)는 `flowBand`를 `relation.directional.bToA.band`에서만 뽑고 `relation.current`는 읽지 않는다. 화면 주석 자신도 이를 인정한다(`:19` "current 는 {flow_couple} 몫이라 밴드로 안 쓴다"). 즉 `current`는 ③걸음의 **밴드 계산에는 관여하지 않는다** — 스펙의 "+current"는 ③ 슬롯 묶음의 소속 표기일 뿐, 밴드 필드는 아니다. 이 표의 {step}/{signal}/{interp} 필드 칸은 모두 **실제로 밴드를 계산하는 필드**만 적었다(`directional.bToA.band`).

---

## 본표 — 12칸

### ② 긴장 (tension)

| 칸 | 슬롯 | 필드(트레이스 경로) | 밴드 갈래 | 팩 키 |
|---|---|---|---|---|
| `{step}` | `{tension}` | `relation.directional.aToB.band` | good·smooth·neutral·caution·hard (5) | `step.attract-tension-flow_couple-understand-story.5`~`.9` (`TENSION_BY_BAND`) |
| `{signal}` | `COUPLE_SIGNAL.tension` | `relation.directional.aToB.band` (= `{step}`과 동일 필드) | 동일 5단 | `step.signal-interp.13`~`.17` |
| `{interp}` | `COUPLE_INTERP.tension` | `relation.directional.aToB.band` (= `{signal}`과 동일 필드) | 동일 5단 | `step.signal-interp.55`~`.59` |
| `{story}` | 없음 — 구조상 이 걸음엔 `{story}` 슬롯이 없다 | — | — | — (`{story}`는 ④이해 전용) |

- 출처: `web/screens/v2-couple-steps.js:118`(`tensionBand = has('tension') ? bandOf(relation.directional.aToB, 'tension') : null`) · `:125`(`body.tension = ... pick(TENSION_BY_BAND[tensionBand])`) · `:144-145`(`signal: COUPLE_SIGNAL[step] ? pick(COUPLE_SIGNAL[step][band[step]]) : null`, `interp: COUPLE_INTERP[step] ? pick(COUPLE_INTERP[step][band[step]]) : null` — `step==='tension'`이면 `band[step]===tensionBand`, 즉 `{signal}`·`{interp}` 둘 다 같은 `tensionBand` 값으로 인덱싱) · `:147`(`story: step === 'understand' ? ... : null` → tension엔 항상 `null`).
- 팩 키 정의: `web/v2CoupleKeys.js:76`(`TENSION_BY_BAND = byBand(ATTRACT_FAMILY, 5)`) · `:105-106`(`COUPLE_SIGNAL = { tension: byBand(SI_FAMILY, 13), ... }`) · `:113-114`(`COUPLE_INTERP = { tension: byBand(SI_FAMILY, 55), ... }`).
- 필드 정의(엔진): `engine/relation-judgment.js:59`(`directional.aToB = a.judgment ? favorOf(a.judgment, b.natal.pillars.day[0], b.natal.pillars.day[1]) : null`) · `engine/yongshin.js:190-196`(`favorOf` → `{value, band}`, `band`는 `FAVOR_BANDS`(`:59-62`) 5단).
- 방향 뜻: `relation.directional.aToB` = "이 사람(상대)이 나에게"(07장 §1-b · `web/screens/v2-couple-steps.js:171` 주석) — ②긴장 걸음의 카드 자리도 같은 방향(`CARD_POSITION_OF.tension = 'aToB'`, `:167`).

### ③ 흐름 (flow)

| 칸 | 슬롯 | 필드(트레이스 경로) | 밴드 갈래 | 팩 키 |
|---|---|---|---|---|
| `{step}` | `{flow_couple}` | `relation.directional.bToA.band` (스펙 09장 §1은 `+current`도 적지만 코드는 밴드 계산에 `current`를 쓰지 않는다 — 위 "발견" 참조) | good·smooth·neutral·caution·hard (5) | `step.attract-tension-flow_couple-understand-story.10`~`.14` (`FLOW_COUPLE_BY_BAND`) |
| `{signal}` | `COUPLE_SIGNAL.flow` | `relation.directional.bToA.band` (= `{step}`과 동일 필드) | 동일 5단 | `step.signal-interp.18`~`.22` |
| `{interp}` | `COUPLE_INTERP.flow` | `relation.directional.bToA.band` (= `{signal}`과 동일 필드) | 동일 5단 | `step.signal-interp.60`~`.64` |
| `{story}` | 없음 — 구조상 이 걸음엔 `{story}` 슬롯이 없다 | — | — | — (`{story}`는 ④이해 전용) |

- 출처: `web/screens/v2-couple-steps.js:119`(`flowBand = has('flow') ? bandOf(relation.directional.bToA, 'flow') : null`) · `:126`(`body.flow = ... pick(FLOW_COUPLE_BY_BAND[flowBand])`) · `:144-145`(`step==='flow'`이면 `band[step]===flowBand` — `{signal}`·`{interp}` 동일 값으로 인덱싱) · `:147`(flow엔 항상 `null`).
- 팩 키 정의: `web/v2CoupleKeys.js:78`(`FLOW_COUPLE_BY_BAND = byBand(ATTRACT_FAMILY, 10)`) · `:107`(`COUPLE_SIGNAL.flow = byBand(SI_FAMILY, 18)`) · `:115`(`COUPLE_INTERP.flow = byBand(SI_FAMILY, 60)`).
- 필드 정의(엔진): `engine/relation-judgment.js:60`(`directional.bToA = b.judgment ? favorOf(b.judgment, a.natal.pillars.day[0], a.natal.pillars.day[1]) : null`) · `:64-66`(`current = date ? { a: luckAt(a.judgment, date).day, b: luckAt(b.judgment, date).day } : { a: null, b: null }` — `current`는 각자의 오늘 흐름이지 관계 밴드가 아니다).
- 방향 뜻: `relation.directional.bToA` = "내가 그 사람에게"(07장 §1-b) — ③흐름 걸음의 카드 자리(`CARD_POSITION_OF.flow = 'bToA'`, `:167`)도 같은 방향, 카드를 쥔 쪽은 나(`CARD_HOLDER_OF.flow = 'me'`, `:176`).
- 코드 주석 자기 확인: `web/screens/v2-couple-steps.js:14`(스펙 인용) vs `:19`·`:115`("`current` 는 `{flow_couple}` 몫이라 밴드로 안 쓴다") — 같은 파일 안에서 "연다"(여는 층 주석)와 "안 쓴다"(실제 계산)가 같이 적혀 있다. 모순은 아니다(스펙은 슬롯 소속, 코드는 밴드 산식) — 다만 표를 만들 때 필드 칸에 `current`를 넣지 않은 이유를 분명히 밝혀 둔다.

### ④ 이해 (understand)

| 칸 | 슬롯 | 필드(트레이스 경로) | 밴드 갈래 | 팩 키 |
|---|---|---|---|---|
| `{step}` | `{understand}` | `understandBand(relation.directional)` = `directional.aToB`·`directional.bToA` 중 **나쁜 쪽**(값이 더 작은 쪽의 `.band`, 한쪽이 null이면 남은 쪽) | good·smooth·neutral·caution·hard (5) | `step.attract-tension-flow_couple-understand-story.15`~`.19` (`UNDERSTAND_BY_BAND`) |
| `{signal}` | `COUPLE_SIGNAL.understand` | 위와 동일한 `understandBand(...)` 값(= `{step}`과 동일 필드) | 동일 5단 | `step.signal-interp.23`~`.27` |
| `{interp}` | `COUPLE_INTERP.understand` | 위와 동일한 `understandBand(...)` 값(= `{signal}`과 동일 필드) | 동일 5단 | `step.signal-interp.65`~`.69` |
| `{story}` | `{story}` | 위와 동일한 `understandBand(...)` 값(`{understand}`와 **같은 걸음이라 같은 밴드를 쓴다** — 코드 주석 명시) | 동일 5단 | `step.attract-tension-flow_couple-understand-story.20`~`.24` (`STORY_BY_BAND`) |

- 출처: `web/screens/v2-couple-steps.js:82-89`(`understandBand` 함수 정의 — "나쁜 쪽" 규칙, 07장 §4-1-2) · `:120`(`understand = has('understand') ? understandBand(relation.directional) : null`) · `:127`(`body.understand = ... pick(UNDERSTAND_BY_BAND[understand])`) · `:144-145`(`step==='understand'`이면 `band[step]===understand` — `{signal}`·`{interp}` 동일 값) · `:147`(`story: step === 'understand' ? pick(STORY_BY_BAND[understand]) : null` — `{story}`도 같은 `understand` 변수).
- 팩 키 정의: `web/v2CoupleKeys.js:80`(`UNDERSTAND_BY_BAND = byBand(ATTRACT_FAMILY, 15)`) · `:82`(`STORY_BY_BAND = byBand(ATTRACT_FAMILY, 20)` — 주석: "⛔`{understand}` 와 **같은 걸음**이라 같은 밴드를 쓴다") · `:108`(`COUPLE_SIGNAL.understand = byBand(SI_FAMILY, 23)`) · `:116`(`COUPLE_INTERP.understand = byBand(SI_FAMILY, 65)`).
- 널 규약: 양쪽 방향이 모두 null이면 이 걸음 자체가 서지 않는다(`web/screens/v2-couple-steps.js:85` `throw` · `stepStands('understand', ...)` `:234` `!!(d.aToB || d.bToA)`) — "값이 없는데 슬롯만 비는" 경우가 아니라 걸음 자체가 안 선다(`0328 §4-1` 규칙과 일치).

---

## 검증 방법(이 표를 만든 방법 — 재현 가능)

1. `web/screens/v2-couple-steps.js`를 직접 읽어 `coupleStepTexts()`(걸음 넷의 글자를 만드는 유일한 함수, `:100-156`)의 `signal`·`interp`·`story`·`body` 대입식에서 각 슬롯이 **어느 변수**(`band[step]`, `tensionBand`, `flowBand`, `understand`)를 읽는지 줄 단위로 대조했다.
2. `band[step]`은 `:122`에서 `{ attract: null, tension: tensionBand, flow: flowBand, understand }`로 정의된다 — `{signal}`(`:144`)과 `{interp}`(`:145`)는 **같은 식**(`pick(COUPLE_SIGNAL[step][band[step]])`, `pick(COUPLE_INTERP[step][band[step]])`)으로 같은 `band[step]` 키를 쓴다. 이것이 "필드가 같다"는 결론의 근거다(소스 조회이지 실행 트레이스 덤프는 아니다 — 함수가 순수하고 분기 1개뿐이라 코드 읽기로 충분하다고 판단했다. 실행 트레이스로 재확인하려면 `node --test web/v2CoupleKeys.test.js web/v2CoupleSteps.test.js` 참조).
3. 팩 키 범위(숫자)는 `web/v2CoupleKeys.js`의 `byBand(family, start)`(`:68-72`) 정의와 각 상수의 `start` 인자를 손으로 더했다(`start`..`start+4`, `COUPLE_BANDS` 5개 순서 `good,smooth,neutral,caution,hard` 그대로, `:32`).
4. 엔진 필드(`directional.aToB`/`bToA`/`current`)는 `engine/relation-judgment.js:54-66`을 직접 읽었다 — `relationJudgment()`가 반환하는 유일한 정의처다.
5. `{signal}`이 아직 화면에 그려지는지는 `web/screens/v2-couple-steps.js:494`(`if (r.signal) s.appendChild(...)`)를 읽어 확인했다(렌더 함수 `renderSteps`, `:479-513`).

## 「모름」 칸

없음. 12칸 전부 코드·스펙에서 직접 찾았다(추정 0).

## `{interp}` ≠ `{signal}` 필드인 걸음 — 걸음별 보고

| 걸음 | `{signal}` 필드 | `{interp}` 필드 | 같은가 |
|---|---|---|---|
| ② 긴장 | `relation.directional.aToB.band` | `relation.directional.aToB.band` | **같음** |
| ③ 흐름 | `relation.directional.bToA.band` | `relation.directional.bToA.band` | **같음** |
| ④ 이해 | `understandBand(relation.directional)` | `understandBand(relation.directional)` | **같음** |

→ **0/3 걸음**에서 다르다. `0328 §4-3`이 "하나라도 다르면 그 걸음은 `{signal}`을 남기고 0329에 적어 올린다"고 한 조건은 발동하지 않는다 — 올릴 걸음 없음.
