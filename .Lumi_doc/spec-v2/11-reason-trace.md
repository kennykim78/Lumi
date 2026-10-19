# 11 Reason Trace — 결과에는 「왜」가 데이터로 붙어 나간다

> **필자** 감독 · **회차** `0194` 초안(2026-09-07) · **헌법** 제7조(트레이스) · 제1·2·4조(사실/판단/표현 분리) · 제5조(랜덤은 표현만)
> ★**확정 6/7** — `픽스처` 는 `0194` 조건 2 의 결정론 잠금(같은 입력 → 바이트 동일 JSON)이 이 장의 픽스처다. ★**이 장이 정본이다**(`0195 §7-④` · 발주 `0194` 의 스케치와 델타 셋 — `input` 에 `leapMonth·confidence` · `input` 부터 · `daeun` 필드명 — 은 **이 장 쪽이 맞다** · 코드 `judge.js` 가 이 장을 따랐다 · 앞으로 구조 변경은 **이 장을 먼저** 고치고 발주가 그것을 가리킨다).

| 칸 | 내용 |
|---|---|
| **입력** | 02·04·05·06·07 의 출력 전부 |
| **출력** | `trace` 하나 — 사람 하나(`judgeToday`) 또는 둘(`judgePair`) |
| **규칙** | §1 층 이름 여섯 · §2 각 층의 필드 · §3 세 불변 · §4 사실/판단/표현 표지 |
| **의존** | 전부 — 이 장은 다른 장의 **출력 계약**이다 |
| **미지** | `precision` 은 **원인 층에서만** 붙고 **덮어쓰지 않는다**(전파) |
| **픽스처** | 결정론 잠금(2회 바이트 동일) · 난수 호출 grep 0 · 골든 = `trace` JSON 자체(12장 — 문구 골든이 아니라 **트레이스 골든**이 이 엔진의 골든이다) |
| **트레이스** | 이 장이 트레이스다 |

---

## 1. 층 여섯 — 이름은 고정이다

```
trace = {
  input,      // 03 · 사용자가 준 것 + confidence
  calendar,   // 02 · 사실 · 간지 · 절기 · 앵커(규약 표지)
  natal,      // 04 · 사실 · 일간 · 십성 · 십이운성 · 지장간
  judgment,   // 05 · 판단 · 신강약 · 용신 체계 · method
  flow,       // 06 · 운 · day/month/year/daeun 각 {pillar, favor, precision?}
  today,      // 06 §3 ⓐ · favor = flow.day.favor · context = [month, year, daeun] · method:'day-decides'
  relation?   // 07 · judgePair 에서만 · {natal:{aToB,bToA}, directional:{aToB,bToA}, current:{a,b}, why}
}
```
★**층 이름 = 경험 모델의 걸음 이름**(헌법 9-e: 「각 걸음이 트레이스의 한 층을 연다」). 09장이 이 이름으로 슬롯을 묶는다. 이름을 바꾸면 09장·디자인 슬롯 합본이 같이 움직인다 — 그래서 고정.

## 2. 필드 (코드 = `engine/judge.js` · `0194` 조건 2)

| 층 | 필드 | 종류 | 비고 |
|---|---|---|---|
| `input` | `birthDate` `birthTime` `birthPlace` `calendar` `leapMonth` `gender` `confidence{…}` · ★음력일 때만 `lunarDate` · 윤달 모름 ∧ 두 후보일 때만 `birthCandidates[평달양력, 윤달양력]`(`0360` 덧판정 L1) | 사실(입력) | 03장 · 음력이면 `birthDate` = 변환한 양력 · 두 후보면 `birthDate: null`(정해지지 않았다) · ⛔양력 사용자에게 새 키 0(바이트 동일) |
| `calendar` | `pillars{year,month,day,hour?}`(각 `{stem,branch}`) `termYear` `anchor:'ipchun(convention)'` `precision{month,day,reason}` | 사실 · ★`anchor` 는 **규약 표지** | 02장 · 자정 절입은 `month` 축 · 야자시는 `day` 축 |
| `natal` | `dayStem` `elements{counts,dominant,lacking}` `tenGods[]` `twelveStages[]` `hidden[]` | 사실 | 04장 · 본기만 · 火土同宮 · ★윤달 모름 ∧ 두 후보 = `natal: {}`(층 이름은 남고 필드 0 · §2-b) |
| `judgment` | `strength{score,band,parts[],rooted[],hourMissing}` `yongshin{el,hee,gi,gu,han,method,why}` | ★판단 | 05장 · `method ∈ eokbu/johu/jeonwang-strong/jeonwang-weak` · `band:'uncertain'` 이면 `yongshin:null` |
| `flow` | `day{pillar,favor}` `month{…}` `year{…}` `daeun{direction,ageRaw,age,sequence[],current,currentReason,precision?}` | 운 | 06장 · `favor{value,band,why}` · `gender null` → `daeun.direction:[…둘]` · ★**`current = {index, pillar, favor, startAge, endAge}`**(`0195 §7-①` · 만나이 = `when` − 생일 · `gender null` 이면 `current: null`(★방향별 `current` 를 **두지 않는다** — 2026-09-28 `0311 §11` 감독 판정 B: 가정 방향의 밴드 둘 중 하나는 반드시 거짓이고 팩 `step.daeun.1~5` 는 단정문이다 · 제3조) · 생시 없음이면 `age` 가 없어 `current: null` + partial) · ★**`currentReason ∈ 'leap-unknown' \| 'gender-unknown' \| 'hour-unknown' \| 'before-first' \| null`**(`0197 §3-③` · 셋째 「첫 대운 전」은 미지가 아니라 **사실** — partial 을 안 붙인다 · `current` 가 있으면 `null` · ★`'leap-unknown'`(2026-10-15 `0360` 덧판정 L3) = 윤달 모름 ∧ 두 후보 — 생일이 하나로 안 서서 나이가 없다 · 원인이 여럿이면 **이 순서의 앞 것 하나**(가장 윗단 원인 · 생일 > 성별 > 생시)) · 윤달 모름 ∧ 두 후보 꼴 = §2-b |
| `today` | `favor` `context[]` `method:'day-decides'` | 판단(합류) | 06장 §3 ⓐ · **합산 0** · `context` 의 `daeun` 칸은 `flow.daeun.current.favor`(없으면 `null` — 09장 도구 선택은 null 을 「후보 아님」으로 읽는다) |
| `relation` | `natal{aToB,bToA}` `directional{aToB,bToA}` `current{a,b}` `why` | 판단 | 07장 · 점수 없음(2급 점수는 제안 단계) |

### 2-b. 후보 두 벌을 한 벌로 (윤달 모름 · 2026-10-15 `0360` 덧판정 L1)

★**트레이스는 하나다** — `candidates:[a,b]` 로 두 벌을 펼치지 않는다(두 벌이면 표현층이 둘 중 하나를 고르게 되고, 그것이 평달 가정이다).
★★**규칙 두 줄**(2026-10-15 `0360` 덧판정 L3 · 실측 `_workspace/0360/L3/probe-*.txt` 로 옛 「필드마다 깊은 비교」를 바꿨다 — 그 규칙은 `natal.dayStem` 은 남기고 `calendar.pillars.day` 는 빼는 판을 669 쌍에서 냈다(트레이스 자기모순 · `probe-pillars.txt` natalSurvivors 의 dayStem 포함 칸 합 622+42+5 · 생시 12 시도 620+42+7) · `natal.elements` 가 **우연히** 같은 쌍을 남겼다 — 생시 없음 66(19+42+5) · 12 시 50(1+42+7)):
1. **1차 사실만 깊은 비교** — `calendar.pillars` 의 **기둥 단위**(`{stem,branch}` 통째 · 반쪽 기둥 0) · `calendar.termYear`. 같으면 남고 다르면 키가 없다.
2. **나머지는 원천을 따른다** — 값을 비교하지 않고, **그 값이 나온 자리가 다 남았나**로 정한다. 우연히 같은 값은 사실이 아니다(같은 숫자가 다른 이유로 나왔다).

| 자리 | 원천 | 두 후보일 때 | 모양 |
|---|---|---|---|
| `calendar.pillars.<k>` | 그 기둥 | 기둥마다 깊은 비교(규칙 1) | 다르면 **키 없음**(시주 없음 꼴) |
| `calendar.termYear` · `anchor` | 연 · 규약 | 같으면 남김 · 다르면 키 없음 | — |
| `calendar.precision` | — | `{month:'partial', day:'partial', reason}` · `reason` = 맨 앞 `'leap-unknown'` 하나 + 두 후보 사유의 합집합(기존 `+` 이음 · 차례 = `engine/saju.js` `precisionAt` 이 잇는 차례 `out-of-range` → `term-day-no-hour` → `midnight-term` → `late-ja-hour` · 후보 순서 무관) | partial 이 이긴다(§3-2 · 덮어쓰기 아님 — 원인이 하나 더 붙는다) |
| `natal.*` 전부 | 기둥 전부(일간 · 오행 수 · 십성 · 운성 · 지장간) | **기둥이 하나라도 빠지면 통째로 비운다** | `natal: {}`(층 이름 고정 §1 · 필드 0) |
| `judgment.strength` | 기둥 전부 | `band:'uncertain'` · `score:null` · `parts:null` · `rooted:null` · `hourMissing` = 입력 그대로 | **키 집합 = 기존 uncertain 판**(값만 null — 판단층은 키를 빼지 않는다 · 선례 `yongshin:null` · `current:null`) |
| `judgment.yongshin` | 밴드 | `null` | — |
| `flow.day/month/year` | `when` | `pillar` 그대로(사람과 무관) · `favor` = 용신 null 이 내는 그대로(`null`) | — |
| `flow.daeun.direction` | 연간 + 성별 | 연주가 남으면 그대로 · 빠지면 `null` | 키 집합 그대로 |
| `flow.daeun.sequence` | 월주 + 방향 | 월주가 남으면 그대로(성별 null 이면 두 배열 그대로) · 빠지면 `null` | 〃 |
| `flow.daeun.ageRaw` · `age` | **생일 날짜**(절입까지 거리) | `null`(성별 null 이면 `[null,null]` · 생시 없음 선례와 같은 꼴) | 〃 |
| `flow.daeun.current` · `currentReason` · `precision` | 나이 | `current:null` · `currentReason:'leap-unknown'` · `flow.daeun.precision:'partial'` | 〃 |
| `today` | `flow.day` · `current` | 그대로 흐른다(`favor:null` · `context` 의 daeun 칸 `null`) | — |
| `input` | 사용자 | `calendar:'lunar'` · `leapMonth:null` · `lunarDate` · `birthCandidates[평달, 윤달]` · `birthDate:null` · `confidence.calendar:'partial'` | §2 `input` 행 |

- ⛔**판단층·운층에 어느 한 후보의 숫자를 내지 않는다** — 그것이 평달 가정이다(03장 §1 「⛔평달로 가정하지 않는다」). 기존 05장 §6 uncertain 판은 `score`·`parts` 를 한 후보 숫자로 낸다 — 그건 05장 §6 의 몫이고(OPEN-1 (125)) 이 갈래는 그 꼴을 **키 이름 집합만** 빌린다.
- **엔진 입력 계약(모르면 터진다)**: `birthCandidates` 는 길이 2 · 서로 다른 날 · `calendar:'lunar'` ∧ `leapMonth:null` 일 때만 — 어긋나면 `TypeError`(조용히 한 후보로 떨어지지 않는다). 사실 필드가 없는 트레이스를 받아야 값을 내는 함수(`personFromTrace` · `dayElementOf` 같은 일간 소비처)는 **채우지 말고 던진다** — 화면이 그 갈래를 부르기 전에 길을 갈라야 한다(그 결정은 그 면의 문을 여는 회차 · OPEN-1 (125)).
- **잠금**: ① **합치기 함수**(엔진 안 · 입력 계약은 같은 날 둘을 막으니 `judgeToday` 가 아니라 그 함수 단위로)에 같은 날의 한 벌 트레이스 둘을 주면 사실 층(`calendar.pillars` · `termYear` · `natal`) = 그 한 벌과 바이트 동일(빠진 기둥 0 ⇒ 규칙 2 가 아무것도 안 뺀다 · 합치기의 항등원 · 판단 층은 규칙대로 uncertain/null — 실제 두 후보는 일지가 늘 달라 이 경우가 안 난다) ② 양력 입력 · 메타 없음 = HEAD 바이트 동일 ③ 결정론(같은 입력 → 같은 JSON) ④ 키 이름 집합: `judgment`·`flow` = 기존 uncertain 판과 기계 대조 · `natal` = `{}` ⑤ 규칙 2 를 값 비교로 바꾸면 빨강(우연 일치 쌍 픽스처 하나 — 오행 수가 같은 쌍).

## 3. 불변 셋 (잠금 자리)

1. **결정론** — 같은 `input` + 같은 `when` → 바이트 동일 JSON. 난수 호출 0(`Math.random`·`hashSeed` grep 0 · 제5조). 표현층이 난수를 쓰더라도 **이 객체 밖**이다.
2. **전파, 덮어쓰기 금지** — `precision` 은 원인 층에 한 번 붙고 위로 **그대로** 흐른다. `today` 가 `day: partial` 을 `full` 로 바꾸는 코드는 없다. 표현층은 트레이스의 partial 을 **말해야** 한다(제3조 · 03장 §4).
3. **사실 객체에 판단 없음** — `calendar`·`natal` 에 `favor`·`band`·`yongshin` 필드가 있으면 결함(제1·2조 분리 · `0188` 조건 3 「`sajuProfile` 에 얹지 말고」의 그 규칙). 검사는 필드 이름 목록으로 기계가 한다.

## 4. 사실 / 판단 / 표현 표지

트레이스의 값은 셋 중 하나이고 **표현은 트레이스 안에 없다**:
- **사실**(제1조): `calendar` `natal` `input` — 유파 무관 · 1차 출처 또는 규약 표지(`anchor`).
- **판단**(제2조): `judgment` `flow.*.favor` `today` `relation` — `method`·`why` 동반 · 유파 = 05장.
- **표현**(제4조): 문장·문구·카드 그림 — **여기 없다.** 09장 `Experience Plan` 이 트레이스를 읽어 슬롯을 채운다. 콘텐츠 팩(13장)은 트레이스 **필드 값**에 매달린다(옛 `saju:d:` 시드가 아니라).

## 5. 크기·저장

- 사람 하나 트레이스 ≈ 2~4 KB(JSON) · 둘 ≈ 6~9 KB. 방(n인)은 **사람 n 트레이스만** 저장한다 — `relation` 은 트레이스의 순수 함수라 **저장하지 않고 다시 세운다**(`0199 §5` · 저장하면 12인 = 102 KB 로 제곱 증가 · 안 하면 12 × 3.4 ≈ 41 KB) · 방 상한 = `PARTY_MAX_MEMBERS` 12 · ≈ 45 KB 상한(15장 §1).
- **리포트 핀**(15장 §0): 구매 레코드에 `engine_version` + **그 시점의 `trace` JSON 전부**를 저장한다 — 재열람은 재계산이 아니라 **저장된 트레이스 재렌더**. 그러면 「62→38 조용히」가 원리적으로 사라진다(엔진이 바뀌어도 옛 트레이스는 옛 트레이스). ⇒ 15장 개정 요청(감독 → 다음 회차).

## 6. 미지 · 안 만드는 것

- `why` 의 **문장화**는 표현이다 — 트레이스에는 구조(`{band, score, candidates, picked}`)만 · 「그래서 좋다」는 09/13장.
- 트레이스 **비교**(어제 vs 오늘 · 나 vs 너)는 07·06 이 값을 낸다 — 트레이스에 diff 필드 없음.
- 사용자 액션 상태(고른 카드 · 주사위 결과)는 **트레이스 밖**(10장 · 액션은 렌즈이지 사실이 아니다 — 제5조-b · 단 **타로 카드**는 사실이라 `tarot` 층이 여기 들어온다 — ★**08장 §6 이 정본**(`spread` · `positions[]{card, reversed, meaningKey, weight}` · `combos[]` · `method:'rws-major-22'` · `picked.locked`) · 합류는 `final{sajuBand, tarotSignal, agree}`(08장 §7 · `0206`) · 선택 없으면 `tarot:null`·`final` 없음).
