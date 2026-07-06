# LUMI — 신호 명명 계층 (Signal Naming Map) · SSOT

> 작성: 2026-07-06 (W0-2) · 근거: [lumi-review-v1-full-feedback.md](lumi-review-v1-full-feedback.md) §7.2·§7.6 · [lumi-workorder-v2.md](lumi-workorder-v2.md) 계약 4·W0-2
> **이 문서는 i18n 키 네이밍의 단일 진실원이다.** 신규 관계 화면의 제목·섹션명·버튼 키는 여기 정의된 `signal.*` 어휘를 따른다. 위반은 계약 4 위반.

## 왜 (배경)

외부 리뷰의 "엔진을 Relationship Signals로 재추상화" 제안은 **기각**하고 **대체 채택**한 것이 이 문서다(feedback §7.2). 신호 레이어는 이미 엔진에 존재한다(relationAxes 5축·시나리오 지수·보드 역할). 문제는 엔진이 아니라 **명명**이었다 — "모든 카테고리가 같은 엔진"이라는 사용자 인식을, 재작성(freeze·결정론 회귀 규율 파괴) 없이 **어휘 통일**로 해소한다. 비용 0.

## 어휘 2층 규칙 (feedback §7.6)

| 층 | 어디에 | 어휘 | i18n 키 |
|----|--------|------|---------|
| **신호층 (제목)** | 화면 제목·섹션명·버튼·탭·카드 헤더 | 관계 신호 어휘 — **케미·시그널·인사이트·흐름·타이밍** | `signal.*` (신규 SSOT) |
| **근거층 (각주)** | "왜냐하면" 근거 문장·해설 본문 | 정통 운세 어휘 — **오행·띠·사주·별자리·타로** | 기존 `element.·zodiac.·saju.·sign.·tarot.·relaxes.·badge.` |

**규칙:**
- 신규 **제목/섹션/버튼** 키는 반드시 `signal.*` 아래. 제목 키에 `fortune.` 접두 신설 **금지**(계약 4).
- 근거 문장(왜 이 등급인지)에는 오행·띠·사주 어휘 **유지** — VN tử vi·thần số học 후크 보존, 정통성이 신뢰를 만든다.
- 확률 단정 표현 금지(계약 6) — "성공 확률" 류 ✗, "타이밍 신호" 프레임까지만 ✓.

## 매핑 표 (엔진 산출물 → 신호 어휘 → i18n 키)

> 좌측(엔진 구조 키)은 **불변** — 이 표는 우측(UI 노출 어휘)만 정의한다. 엔진은 국가·로케일 무관(불변 #1) 유지.

| 엔진 산출물 (근거층·구조) | 관계 신호 (신호층·제목) | i18n 키 접두 | 등장 카테고리 | 시각화(계약 3-②) |
|---|---|---|---|---|
| `score`/`band` (generatePairwise 종합) | **오늘의 케미 / 케미 지수** | `signal.chemistry.*` | 소개팅·친목·모임·리포트 | 게이지 |
| `zodiacHarmony` (samhap/yukhap/chung/hyung/hae/none) | **케미 신호** (띠 케미) | `signal.chemistry.axis.*` | 소개팅·친목·모임 | 정렬막대 1축 |
| `elementDirection`·`relation` (aToB/bToA) | **흐름 신호** (에너지 흐름) | `signal.flow.*` | 소개팅·리포트 | 정렬막대 1축·관계 다이어그램 |
| `sajuComplement` (complement/partial/amplify/neutral) | **보완 신호** | `signal.complement.*` | 소개팅·리포트·회사 | 정렬막대 1축 |
| `starElementRelation` (same/synergy/tension/neutral) | **결 신호** (성향 결) | `signal.temperament.*` | 소개팅·친목 | 정렬막대 1축 |
| `drawPairTarot` (upright/reversed) | **타이밍 신호** | `signal.timing.*` | 소개팅·리포트 | 정렬막대 1축 |
| `bossForecast` (rel: generate/control/same/neutral) | **충돌 신호 / 상생 신호** | `signal.clash.*` | 회사 | 상생·상극 배지 |
| `coworkerIndex` (1..100) | **동료 케미 지수** | `signal.coworker.*` | 회사 | 게이지·랭킹 |
| `workLuckIndex` (1..100) | **업무 흐름 지수** | `signal.workluck.*` | 회사 | 게이지 |
| 우정 렌즈 (5축·bond 프레이밍) | **우정 케미 / 티키타카 신호** | `signal.friend.*` | 친목 | 정렬막대(우정 렌즈) |
| board `mvp`/`moodMaker`/`breaker` | **분위기 메이커 / 브레이커** (역할 신호) | `signal.role.*` | 모임 | 좌석맵 배지 |
| board `seatingPlan` | **자리 케미** | `signal.seating.*` | 모임 | 좌석맵(전속) |
| numerology `lifePath`/numPair | **수비학 코드** | `signal.numcode.*` | 리포트·솔로 | 칩 |
| 솔로 시나리오(luckyPlace·goodDirection·personToMeet…) | **오늘의 신호** (연결 신호) | `signal.today.*` | 심심 | 오행 휠 / 바이오리듬 곡선 |

## 시각화 전속 규칙 (계약 3-② 요약)

같은 시각화를 3개 카테고리 이상 쓰지 않는다:
- **정렬막대(sorted bar)** = 소개팅 히어로 + 리포트 (2곳) — 5축이 범주형이라 레이더 불가(W0-1). 축별 방향(강→약) 정렬.
- **오행 휠** = 심심(솔로) 전속.
- **좌석맵(원형)** = 모임 전속.
- **게이지** = 케미 지수(카테고리 무관 종합점수 1개) — 단일 수치라 전속 규칙 예외(막대·휠·좌석맵과 다른 형태).
- **바이오리듬 곡선/스파크라인** = People 추이·리포트 forecast·심심 대안.

## 카테고리 리드 동사 (계약 3-① · 리드 블록 전속)

| 카테고리 | 리드 동사 | i18n 리드 키 |
|----------|-----------|--------------|
| 회사 | **결정한다** | `signal.lead.work` |
| 친구(친목) | **논다** | `signal.lead.bond` |
| 연애(소개팅) | **다가간다** | `signal.lead.date` |
| 모임 | **함께한다** | `signal.lead.party` |
| 오늘(심심) | **연결한다** | `signal.lead.bored` |

행동 카드 문구(계약 3-③)도 이 동사를 따른다.

## 사용 규율

1. 신규 관계 화면을 만들 때, 제목/섹션/버튼 키를 이 표에서 골라 `signal.*` 아래 신설한다.
2. 엔진 구조 키(좌측)는 절대 UI 제목에 직접 노출하지 않는다 — 근거 문장에서만.
3. 이 표에 없는 신규 신호가 필요하면 **이 문서를 먼저 갱신**하고 키를 추가한다(코드 TODO 아님).
4. types.d.ts 상단 "신호 명명 계층" 주석이 이 문서를 가리킨다(코드↔문서 SSOT 연결).
