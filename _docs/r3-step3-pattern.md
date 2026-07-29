# R3 Step3 설계 — 정적 이식본 역주입(바인딩) 패턴

> **목표:** 26개 정적 화면 파일(web/screens/*.static.js)을 기능하는 화면으로 변환.
> **불변:** 구조(HTML)/픽셀 동결, 데이터/로직만 추가 (Strangler 패턴)
> **결과 기준:** Playwright 픽셀 비교로 Step2 승인본과 동일 — 로직이 레이아웃을 밀어내면 FAIL

---

## 1. Today 화면 역주입 패턴 (상세 설명용)

### 1.1 구조 개요

현재 `web/screens/today.static.js`:
- 114줄
- 마크업: 컴프 아트보드 1d 목업 verbatim
- 텍스트: "오늘의 흐름", "오행 밸런스" 등 하드코딩
- 색상: 인라인 hex(`#C9A14B`, `#EDEAF7` 등)
- 동작: 버튼들이 아무 함수도 호출 안 함

기존 `renderToday()` (app.js 1870+):
- 입력 폼 (생일/생시)
- 결과 뷰 구조 (moodHeader, TodayCard)
- 엔진 호출 (generateDaily)
- 팩 로드 (fortune, saju, star, zodiac, tarot, numerology, scenario)
- 이벤트 핸들러 (reveal, share, copy, save)

**Step3 작업:**
1. today.static.js의 하드코딩 텍스트 → t() 키 추출
2. 인라인 hex → CSS 변수 토큰 교체
3. 목업 데이터(점수 "64", 사람 "민수") → 엔진 슬롯 바인딩
4. 버튼들 → 기존 핸들러 연결
5. 라우터 전환 + 구 렌더 함수 삭제

---

### 1.2 텍스트 추출 (선택) - 상세는 패턴 문서 참고

**신규 i18n 키:**
- `today.flow: "오늘의 흐름"`
- `today.elementBalance: "오행 밸런스"`

**기존 i18n 재사용:**
- `today.title`, `today.chemistry`, `today.lucky`, `today.action`
- `today.luckyColors`, `today.luckyNumbers`, `today.luckyMenus`
- `today.directionPlace`
- `scenario.sec.mindset`

**엔진 공급:**
- `result.summary` → h1 ("오늘은 잔잔하게...")
- `result.overall.score` → 점수 ("64")
- `result.elementCounts` → 오행 도넛 데이터
- `result.luckyPerson` → 사람 카드

---

### 1.3 토큰 교체 (인라인 hex → CSS 변수)

| hex | 토큰 | 비고 |
|-----|------|------|
| #C9A14B | var(--element-earth) | 오행 흙 |
| #EDEAF7 | var(--situation-bored) | 상단 배경 |
| #ECE8E1 | var(--border-default) | 테두리 |
| #6E6A63 | var(--text-secondary) | 섹션 라벨 |
| #4F9A86 | var(--element-wood) | 오행 목 |
| ... | ... | (모두 기존 tokens.css 재사용) |

---

## 2. Friend/Work/Dating 결과 화면 주요 차이

### 2.1 Friend (3a) - 친목/우정 프레이밍
- 2인 궁합 (self + target)
- 성향 카드 2장 (트레이트 기반)
- 우정 렌즈 (5축 relationAxes 숨김)
- 라벨: `couple.partnerBond: "친구"`

### 2.2 Work (3b) - 회사 시나리오  
- Solo (self 비교 아님)
- work scenario: 할일/피할일/상사/동료 케미/업무운
- health/love 도메인 미노출
- 라벨: `scenario.sec.workDo`, `workAvoid`, `boss`, `coworker`

### 2.3 Dating (3c) - 소개팅
- 2인 궁합 + 상대 선택
- 무료 6블록 (온도/타로/추천/타이밍/한마디/행동)
- 5축 블러 (유료 티저)
- 퍼널: 무료 → 티저 → 유료 리포트

---

## 3. 26개 화면 Step3 병렬 전략

### 3.1 순서 (의존성 고려)

**Phase 1 (순차):**
1. today (1d)
2. friend (3a) — today 헬퍼 재사용
3. work (3b) — today 팩 로드 재사용  
4. dating (3c) — friend/work 스타일 통합

**Phase 2 (병렬):**
5. home-cold/warm, people-list/detail, settings

**Phase 3 (병렬):**
- onboarding, room-*, join, history, report, curious, splash, connection-banner, loading-skeleton

### 3.2 각 화면 분류

결과 4종: today, friend, work, dating
홈/네비: home-cold, home-warm, people-list, people-detail, settings
멀티/보드: room-create, room-waiting, room-pair, room-solo, boardView, join-form, join-waiting
기타: onboarding-info, history-detail, report-preview, report-archive, curious-result, splash, connection-banner, loading-skeleton

---

## 4. 텍스트·토큰·로직 규칙 (일반화)

### 4.1 하드코딩 판정 (불변 #2)

**FAIL:**
- `<span>오늘의 흐름</span>` ← 하드코딩
- `style="color: #C9A14B"` ← 인라인 hex

**PASS:**
- `<span>${t('today.flow')}</span>` ← i18n
- `style="color: var(--element-earth)"` ← 토큰

### 4.2 콘텐츠팩 연결

장문(운세, 행동카드): `contentClient.slot(pack.scenario.*, {band, domain})`
단문(제목): `t('key')`

### 4.3 엔진 슬롯 바인딩

패턴: 목업값 → 동적 `${result.field}` 또는 엔진 함수 호출

---

## 5. 불변 6가지 Step3 체크리스트

1. **엔진 포터블성** — engine/ 파일 미수정, 로직 미이동
2. **텍스트 하드코딩 0** — 모든 문자열 t()/contentClient 경유
3. **결정론 시드** — memo 키 형식 불변, rng 순서 동일
4. **상황 진입** — 첫 화면 상황 카드 유지
5. **사람 저장** — 선입력 강요 없음
6. **러버블 코어** — B3 케미 보드 루프 완결

### 추가 불변
- [ ] GA4 이벤트명 미변경
- [ ] localStorage 키 미변경 (lumi:*)
- [ ] 생일·id 미노출
- [ ] 페이월 경계 유지

---

## 6. 픽셀 동일성 검증

### 캡처 방법
```bash
npm run test -- _workspace/r3-capture.test.js
# 또는 수동: DevTools → 430px → 스크린샷
```

### FAIL 조건
- 버튼/링크 이동
- 텍스트 줄바꿈 변경
- 색상 오타
- 섹션 순서 변경
- 로딩 상태 변경

**통과:** Step2 승인본과 Perceptual diff < 2%

---

## 7. 커밋 단위 (화면 묶음별)

1. 정적 이식 → "feat(r3-step1): 화면명 정적 이식"
2. 캡처 보고 → approval wait
3. 역주입 → "feat(r3-step3): 화면명 바인딩·로직"
4. 라우터·정리 → "refactor(r3-step4): 화면명 전환·삭제"

---

## 8. 다음 단계

- Phase 1 완료 → qa-gate(엔진·퍼널·i18n)
- Phase 2 완료 → 라우팅·저장소
- Phase 3 완료 → E2E(room 폴링, join 멀티, 결제 mocking)
- 최종 → 브라우저 렌더 Playwright + 배포
