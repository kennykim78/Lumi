# 카테고리별 시나리오 재설계 (P11) — 설계 스펙

**날짜:** 2026-07-06
**상태:** 설계 승인 대기 → writing-plans
**배경:** 사용자 지적 — "상황(카테고리)마다 특징을 살린 **시나리오별 형태**가 필요하다. 같은 구성에 점수만 다른 게 아니라, 각 카테고리마다 **겹치지 않는 고유 항목**으로 재구성돼야 한다. 회사인데 연애운 같은 범용 운세는 불필요. 친목은 연애가 아닌 친구 관계성(성별로 동성/이성)으로 소개팅(궁합)과 차별."

> P10 ①(상황별 점수 가중)은 "같은 화면·다른 숫자"였다. P11은 **화면 구성 자체를 카테고리별로 다르게** 한다.

---

## 1. 목표와 비목표

**목표**
- 5개 카테고리(심심·회사·친목·소개팅·모임) 각각이 **고유 항목 세트**를 가진다(겹침 최소).
- 회사 화면에서 연애운 등 무관 범용 운세를 제거한다.
- 친목 = 친구 관계성(우정), 소개팅 = 이성 궁합 — **성별(로컬·선택)**로 동성/이성 프레이밍 차별.
- 기존 결정론 엔진(오행·일진·todayChemistry·relationAxes·lucky·board)을 **블록으로 재사용**.

**비목표(YAGNI)**
- 성별을 대운/사주에 배선(연기 유지).
- 제3자(저장된 지인) 성별 수집(불변 #5·PDPL — 하지 않음).
- 유료 리포트 카테고리 시나리오(후속 P).
- 새 라우트/상황 카테고리 신설(불변 #4 — 기존 5종 유지).

---

## 2. 구조: 블록 라이브러리 + 카테고리 레시피 (승인된 접근 A)

**핵심 아이디어:** 엔진이 결정론적 **블록**들을 계산해 제공하고, 각 카테고리의 **레시피**(web 렌더 순서 정의)가 어떤 블록을 보여줄지 고른다.

```
engine/ (포터블·결정론·구조만)
  기존 재사용: generateDaily(일진·오행·lucky), bestChemistryType(오늘의 사람 유형),
              generatePairwise/relationAxes(관계 축), board
  신규 블록(engine/scenario.js — 순수·격리 시드):
    luckyPlace(person, date)        → 장소유형 키       (심심)
    goodDirection(person, date)     → 방위 키(오행→방위) (심심)
    personToMeet(person, date)      → {zodiac,element}  (심심; bestChemistryType 재사용/래핑)
    mindsetHint(person, date)       → 마음가짐 키        (심심)
    workTasks(person, date)         → {do,avoid} 키     (회사)
    bossForecast(person, date)      → 조언 키(self 오행 vs 일진 관계) (회사)
    coworkerIndex(person, date)     → 지수 0..100       (회사)
    workLuckIndex(person, date)     → 지수 0..100(일진·오행) (회사)
    friendshipScore(a, b, ctx)      → 우정 지수·성향(pairwise 재사용, 우정 프레이밍) (친목)

web/ (레시피·렌더)
  CATEGORY_RECIPE[situation] = [블록ID...]  → 순서대로 섹션 렌더
  각 블록ID → 렌더러(제목 t() · 콘텐츠 팩 픽 · design 토큰)

content/ko/scenario.json (신규): 블록별 로케일 텍스트 풀
i18n/ko.json: 섹션 제목·라벨 키
```

**왜 이 구조인가:** 엔진은 국가·로케일 무관 구조만 유지(불변 #1), 카테고리 특색은 레시피(web)+콘텐츠로 표현 → 베트남 확장 시 콘텐츠 교체만. 신규 블록은 전부 **격리 시드 스트림**으로 가산 → 기존 데일리/궁합/보드 출력 **freeze**(불변 #3).

---

## 3. 카테고리별 항목(레시피)

### 😊 심심 (bored) — 일상+운세·솔로 (route #/today)
1. **오늘의 흐름 한 줄** — 기존 generateDaily overall fragment 재사용
2. **들르면 좋은 장소** — `luckyPlace` (오행 방위·장소유형)
3. **오늘 만나면 좋을 사람** — `personToMeet` → "○띠·○기운의 사람"(bestChemistryType)
4. **나에게 좋은 방향** — `goodDirection` (오행→방위: 동/서/남/북/중앙)
5. **가지면 좋을 생각** — `mindsetHint` (밴드·오행 기반 마음가짐)
6. **오늘의 럭키** — 기존 lucky(색·숫자·메뉴) 재사용

### 💼 회사 (work) — 업무 시나리오·솔로 (route #/today)
1. **오늘 하면 좋을 일** — `workTasks.do`
2. **피하면 좋을 일** — `workTasks.avoid`
3. **상사와의 예측** — `bossForecast` (self 오행 vs 일진 관계 → 처세 조언)
4. **동료 케미 지수** — `coworkerIndex` (0..100 지수 + 한 줄)
5. **업무운 지수** — `workLuckIndex` (P10 SITUATION_WEIGHT work 가중을 이 지수로 재배치)
- ❌ 연애·건강·범용 종합점수 미노출

### 🤝 친목 (bond) — 친구 관계성 (route #/couple, 우정 프레이밍)
1. **우정 지수** — `friendshipScore` (generatePairwise 재사용, **연애 아닌 우정** 라벨)
2. **동성/이성 친구 프레이밍** — self 성별(+선택적 상대 성별)로 "동성 친구/이성 친구" 톤
3. **성향 궁합** — relationAxes 축을 우정 관점 텍스트로(별도 콘텐츠 픽)
4. **오늘 친구와 하면 좋을 것** — 우정 액션
- ❌ "연인 궁합" 프레이밍 미사용 → 소개팅과 차별

### ❤️ 소개팅 (date) — 이성 궁합 (route #/couple, 기존 강화)
- 기존 generatePairwise + relationAxes(5축) **연애 프레이밍 유지**
- self 성별로 **이성** 프레이밍(상대는 이성 가정 또는 선택)
- 친목과 동일 엔진, **다른 레시피/콘텐츠 렌즈**로 차별

### 🍺 모임 (party) — 케미 보드 (route #/party, 기존 유지)
- 기존 보드+좌석+미션+랭킹 유지(이미 카테고리 고유)

---

## 4. 성별 (선택·로컬 전용)

- **저장:** `identity.js lumi:selfGender` — 이름/생시 3상태 패턴 계승: `'male'|'female'|'other'|'skip'|null`. **localStorage 로컬 전용·서버 미전송·엔진 미진입(프레이밍 텍스트 선택에만)·제3자 미수집.**
- **수집 지점:** 친목/소개팅 진입 시 인라인 선택(강요 0·skip 1급·설정에서 편집). 불변 #5.
- **활용:** self 성별 → 친목=동성/이성 **친구** 톤, 소개팅=이성 프레이밍. **상대 성별**은 저장 안 함 — 필요 시 진입 세션에서 임시 선택(비저장) 또는 카테고리 기본(친목=친구·소개팅=이성)으로 프레이밍.
- **PDPL:** 민감속성 강제 수집 아님·익명 유지. 성별 부재 시 중립 "관계" 톤으로 graceful(전 기능 동작).

---

## 5. 결정론·시드 (불변 #3 — freeze 보존)

- 신규 블록은 전부 **격리 시드 스트림**(가산·기존 미소비):
  - `hashSeed('bored:place:'+birth+':'+date)` 등 블록별 salt.
  - 우정 지수는 `generatePairwise(a,b,ctx)` 재사용(기존 시드·회귀 0) + 우정 콘텐츠는 별도 salt 픽.
- 기존 generateDaily/generatePairwise/board 출력 **바이트 동일 freeze**(신규 블록은 순수 가산·기존 rand 스트림 미소비). freeze 테스트로 잠금.
- **P10 ① 재배치:** 범용 5도메인 점수 카드는 카테고리 화면에서 미노출. SITUATION_WEIGHT의 work 가중은 회사 `workLuckIndex`로 이관(또는 그대로 내부 계산에 활용). 직접 진입(#/today 북마크·상황 부재)은 기존 범용 화면 유지(레거시 동결).
- 캐시(memo) 키에 블록·카테고리 반영.

---

## 6. 콘텐츠·i18n

- `content/ko/scenario.json`(신규): 블록별 텍스트 풀 — place/direction/mindset/workDo/workAvoid/boss/coworker/friendship 등. 밴드/유형별 다양 풀(어휘 다양성). `_versions scenario:1` + `content.php` ALLOWED_DOMAINS 등록.
- `content/vi/scenario.json`: 스텁(B8) — 구조만·[VI-TODO].
- `i18n/{ko,vi}.json`: 섹션 제목·지수 라벨·성별 라벨·방위 라벨 키(패리티).
- 방위(동/서/남/북/중앙)·띠·오행은 기존 locale zodiac/element 라벨 재사용(KR토끼/VN고양이 보존).

---

## 7. 불변 6원칙 준수

1. **엔진 포터블:** 신규 블록 engine/scenario.js 순수·한글 0·DOM/네트워크/저장 0·rng는 hashSeed만.
2. **UI 하드코딩 0:** 전 문자열 t()/콘텐츠 팩.
3. **결정론:** 격리 시드·freeze·성별/이름 시드 미접촉.
4. **상황 진입:** 기존 5 카테고리 유지·강화(신규 라우트 0).
5. **사람 저장=부산물:** 성별도 선택·강요 0·제3자 미수집.
6. **러버블 코어:** 케미 보드(모임) 유지, 신규는 가산.

---

## 8. 리스크·완화

- **성별 = P5 defer 되살림:** 로컬 전용·선택·프레이밍 텍스트에만 → PDPL 리스크 최소.
- **블록 다수 신규:** 격리 시드·freeze 테스트로 회귀 차단. 카테고리별 웨이브로 분할 구현(심심→회사→친목→소개팅 렌즈→모임 확인).
- **P10 ① 부분 폐기 논란:** work 가중은 회사 지수로 재활용(완전 폐기 아님). 범용 점수 카드는 북마크 진입에만 유지.
- **콘텐츠 볼륨:** 블록별 풀 신규 집필(ko) — 어휘 다양성 요구 반영. vi 스텁=B8.

---

## 9. 구현 웨이브(제안)

- **W1** 엔진 블록(engine/scenario.js) + 격리 시드 + freeze 테스트
- **W2** 심심 레시피·렌더 + content/scenario.json 심심 블록 + i18n
- **W3** 회사 레시피·렌더 + 회사 블록 콘텐츠 (연애/건강 제거)
- **W4** 성별(identity.selfGender) + 친목 우정 프레이밍(동성/이성) + 소개팅 이성 렌즈 차별
- **W5** 모임 확인 + 교차 검증(카테고리 겹침 0·freeze·성별 PII 경계·브라우저 렌더)

각 웨이브 = lumi-build 하네스(구현 → qa-verifier 적대 검증 → security-auditor(성별 PII) → lumi-qa/contract 게이트).
