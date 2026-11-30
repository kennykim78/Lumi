# lumi-comp-parity-audit.md — V6-6 컴프↔구현 패리티 전수 감사 (양방향)

> **작업지시서:** `.Lumi_doc/lumi-workorder-v6.md` §V6-6 · 실행 2026-07-13
> **SSOT 컴프:** `_comp-import/live-Yeona-Redesign.dc.html` — **라이브 재임포트(claude-design MCP `931f4ef6…`)**, 265,036B / **35 아트보드**. Jul 11 스냅샷(262,147B) 대비 **화면 증감 0**, 유일 변경 = **1e(유료 리포트)에 collapsed rows 3줄 추가** + BOM 제거.
> **캡처:** `_workspace/v66-captures/comp-<id>.png`(35 전량) · `_workspace/v66-captures/impl-<id>.png`(대응 라우트) — 430px·seed(예시 1990-01-01 예시값 + 저장 3인).
> **구조 백본:** `_workspace/v66_coverage_matrix.md`(architect 231줄 전수 대조).

---

## 0. 요약 (한눈에)

- **커버리지 매트릭스 공란 0** — 35개 컴프 화면 전부 최소 부분 대응 존재. **화면 전체 E(route=NONE)는 없음.** 유일 근접 = **7c**(모듈 존재하나 미배선 = 라이브 라우트 없음).
- **지배적 발견 = "14개 컴프 충실 모듈이 빌드됐지만 한 번도 import 되지 않음"** → 해당 라이브 화면은 **R3 이전 인라인 마크업**이 나가는 중(패리티 드리프트 시한폭탄). → **Kenny 결정 #1**(교살자 완성 vs 되돌림)이 ~14화면의 A/B 귀속을 좌우.
- **A(즉시 수정) 3건 커밋 완료**(`36a7f39`): 궁합 프리필 회귀·오행도넛 허브 오버플로·상태 부제.
- **E 최우선**: 8e 회의 진입의 "오늘 신경 쓰이는 것" focus-chip 그룹 전무 · 7c 미배선.
- **C(불변코어·컴프에 추가 요청)**: 결과 화면 저장 rows·리포트 진입·소환 CTA·프라이버시 고지 등.
- **Kenny 결정 필요 4건**(§5).

---

## 1. 커버리지 매트릭스 (전 35 · 공란 0)

마운트 상태: **R3**=컴프충실 `screens/*.js` 배선 · **inline**=구 renderX 인라인 · **other**=라이브 글루(boardView/ReportView/ConnectionBanner) · **unwired**=포트 존재하나 미import · **spec**=디자인 시트(라우트 아님).

| comp | 캡션 | 진입 경로 | 마운트 | 서빙 모듈 | 주 버킷 |
|---|---|---|---|---|---|
| 1d | 오늘 결과·라벤더 | `#/today` reveal | R3 | today.js | **A(수정완료)** |
| 1e | 유료 리포트·코치 | 결제 후 리포트 | other | ui/ReportView.js | A(뷰 검증) |
| 2a | 홈·warm | `#/`(저장≥1) | R3 | home.js | 일치(minor 카피) |
| 2b | 캐릭터 일러 방향 | — | **spec** | ui/mascot.js | — (시트) |
| 3a | 친구 결과·세이지 | `#/couple?s=bond` reveal | R3 | friend.js | 일치+**C** |
| 3b | 회사 결과·슬레이트 | `#/today?s=work` reveal | R3 | work.js | A(검증) |
| 3c | 소개팅 결과·로즈 | `#/couple?s=date` reveal | R3 | dating.js | 일치+**C** |
| 3d | 모임 보드·피치 | 대기실→보드 | other | boardView.js | A(seating 검증) |
| 4a | 스플래시 | 첫 실행 boot | inline | showSplash | **D**(splash.js 중복) |
| 4b | 온보딩·내 정보 | 첫 실행 boot | R3 | onboarding.js | 일치 |
| 4c | People·목록 | `#/people`(≥1) | R3 | people-list.js | A(가족칩 검증) |
| 4d | People·상세 | `#/people/:id` | R3 | people-detail.js | 일치+**C** |
| 4e | 설정 | `#/settings` | R3 | settings.js | 일치 |
| 4f | 9:16 공유카드 5장 | 결과 공유→canvas | **spec** | capture.js | **Kenny**(§5-4) |
| 5a | 무설치 합류 폼 | join 게스트 착지 | inline | join.js | **A/Kenny**(join-form.js unwired) |
| 5b | 합류 완료·로스터 | 게스트 합류 후 | R3 | join-waiting.js | 일치 |
| 5c | 지난 모임 상세 | `#/history/:roomId` | R3 | history-detail.js | 일치 |
| 6a | 방 만들기(호스트) | `#/party`(방 없음) | R3 | room-create.js | **D**(8a와 동일 모듈) |
| 6b | 대기실·코드·QR·소환 | 방 생성 후 | inline | mountHostRoom | **A/Kenny**(room-waiting.js unwired)+**C** |
| 6c | 혼자 시작·반쪽결과 | couple 혼자 시작 | inline | softRevealFull | **A/Kenny**(room-solo.js unwired)+**C** |
| 6d | 합류 순간·해금 | 소프트잠금 상대 합류 | inline | softRevealFull | **A/Kenny**(room-unlock.js unwired) |
| 6e | join·pair 변형 | 게스트 딥링크 pair | R3 | join-pair.js | 일치 |
| 6f | 그 사람 궁금해·결과 | `#/curious?p=` | R3 | curious-result.js | 일치+**C** |
| 6g | 결제 전 미리보기 | couple 결과→리포트 CTA | inline | report preview inline | **A/Kenny**(report-preview.js unwired)+**C** |
| 6h | 아카이브 재열람 | 구매 리포트 재열람 | other | ui/ReportView.js | A(펼침/버전 검증) |
| 7a | 홈·콜드 | `#/`(저장0) | R3 | home.js | 일치 |
| 7b | People·0명 | `#/people`(0) | R3 | people-empty.js | A(검색/필터 검증) |
| 7c | 만나면 좋을 사람·0명(G2) | (라우트 없음) | **unwired** | daily-people-empty.js | **E/Kenny**(§5-2) |
| 7d | 연결 불안정 배너 | 파티 폴링 3실패 | other | ui/ConnectionBanner.js | **D**(connection-banner.js 중복) |
| 7e | 로딩 스켈레톤 | 팩 로드 중 | inline | loadingSkeleton() | **D**(loading-skeleton.js 중복) |
| 8a | 케미보드 진입(모임·해) | 홈 케미보드 CTA→`#/party` | R3 | room-create.js | **D**(6a와 동일·§5-3) |
| 8b | 오늘 진입(오늘·달) | 홈 오늘 타일→`#/today` | inline | renderToday entry | **A/Kenny**(today-entry.js unwired) |
| 8c | 친구 진입(친구·구름) | 홈 친구 타일→`#/couple?s=bond` | R3 | friend-entry.js | 일치 |
| 8c2 | 친구끼리(A/B) | bond 모드탭 친구와친구 | R3 | friend-entry.js(pair) | 일치(제3자 displayOnly) |
| 8d | 소개팅 진입(하트) | 홈 소개팅 타일→`#/couple?s=date` | R3 | dating-entry.js | A(여성 배지 검증) |
| 8e | 회의 진입(회사·블록) | 홈 회의 타일→`#/today?s=work` | inline(부분) | renderToday work branch | **E**(focus-chip 전무·최우선) |

**미배선 컴프충실 모듈(빌드됐으나 import 0):** `today-entry · work-entry · room-waiting · room-solo · room-unlock · join-form · report-preview · report-archive · report-coach.static · daily-people-empty · loading-skeleton · connection-banner · splash · board.static` + 전 `*.static.js`.

---

## 2. 화면별 대조표 (육안 확인 완료분 + 구조 대조)

> **육안 캡처 확인 완료:** 1d·2a·3a·3c·8e(+comp 35 전량). 나머지는 구조 대조(architect) + 컴프 아트보드 판독. 표기: ✅일치 · ⚠️차이 · ⛔누락 · ➕구현전용.

### 1d 오늘 결과 (today.js·R3) — viz=오행도넛 ✅ + **A 수정완료**
`[comp-1d.png | impl-1d.png]`
| 블록 | 대조 | 버킷·처분 |
|---|---|---|
| 헤더 ‹·오늘·달 마스코트 | ✅ | — |
| eyebrow 날짜 | ⚠️ 컴프 "6월 30일 수요일", 구현 "월요일"(요일만) | **A-보류**(로케일 날짜포맷 필요·§4) |
| h1·점수·/100·밴드 | ✅ | — |
| 오행도넛 허브 텍스트 | ⚠️→✅ 긴 문장 오버플로 → **짧은 상태어(안정적/섞임/치우침)로 수정, 문장은 부제로 이동** | **A 수정완료(`36a7f39`)** |
| 만나면 좋을 사람·방향칩·생각·럭키3·행동카드·공유 | ✅ | — |
| "오늘의 다른 흐름 더 보기" 푸터 | ➕ 구현전용(컴프 없음) | **C**(더보기 접기=콘텐츠 밀도 seam·기능성) |

### 2a 홈 warm (home.js·R3) ✅
`[comp-2a.png | impl-2a.png]`
| 블록 | 대조 | 버킷 |
|---|---|---|
| 인사+워드마크·케미보드 hero·카테고리4·오늘의사람 가로카드·더보기·탭바 | ✅ | — |
| 케미보드 부제 "코드·QR"(comp) vs "코드나 QR"(impl) | ⚠️ 1토큰 카피 | **A-minor / Kenny**(문맥상 "코드나 QR"가 자연스러움 — 컴프 우선 원칙 vs 카피 품질) |
| 지난모임 | 캡처는 빈상태(seed 미투입) — 구조 정상 | — |

### 3a 친구 결과 (friend.js·R3) — viz=성향카드2 ✅ + **C**
`[comp-3a.png | impl-3a.png]` (프리필 수정 후 reveal 성공)
| 블록 | 대조 | 버킷 |
|---|---|---|
| 헤더·마스코트·성별칩·우정지수·성향카드2·함께하면좋을것·행동카드(복사)·"불러서 확인" | ✅ | — |
| 주인공 이름 "친구"(구현) vs 이름(컴프 "민수") | ⚠️ 닉네임 미스레딩(friend-entry는 birth만 수집) | **A-minor**(?p= 저장인 닉네임 스레딩 여지) |
| 하단 **저장 rows(민수/친구 + 관계 드롭다운 + 저장하기)** | ➕ 구현전용 | **C**(불변 #5 사람저장=결과 부산물) |
| 하단 **관계 리포트 티저 + 리포트 받기** | ➕ 구현전용 | **C**(BM 핵심·리포트 진입) |

### 3c 소개팅 결과 (dating.js·R3) — viz=5축블러 ✅ + **C**
`[comp-3c.png | impl-3c.png]`
| 블록 | 대조 | 버킷 |
|---|---|---|
| 헤더·마스코트·h1·점수·케미5축(2공개+3블러+잠금배지)·첫문장추천(복사)·자세한 리포트 보기 | ✅ 시각화 전속(5축=소개팅) 정상 | — |
| 오늘의 온도·먼저 다가가기·우리 케미 신호·케미 신호 공유하기 | ➕ 구현전용(V6-2a 이후 증축) | **C**(카테고리 고유 시나리오·유지) |
| 저장 rows | ➕ | **C**(불변 #5) |

### 8e 회의 진입 (renderToday work branch·inline) — **E 최우선** ⛔
`[comp-8e.png | impl-8e.png]`
| 블록 | 대조 | 버킷 |
|---|---|---|
| h1 "오늘의 업무 흐름" | ⚠️ 구현 "오늘"(제네릭) | **A/E**(work-entry.js 배선 시 해소) |
| 내 정보 카드 | ⚠️ rich 카드(comp) vs compact selfChip(impl) | A |
| **"오늘 신경 쓰이는 것 (선택)" focus-chip 4종(발표·보고/협업·회의/결정·판단/집중 작업)** | ⛔ **전무** | **E(최우선)** — work-entry.js(unwired)에 존재 |
| mood 헤더(work slate) | ⚠️ 구현 제네릭 lavender | A |

> **구조 대조(육안 미캡처, architect 판독)**: 6b·6c·6d·6g·5a(inline vs unwired 드리프트) · 4c(가족칩) · 7b(검색/필터) · 6h/1e(리포트 시각화) · 3b(랭킹표) · 3d(seating링) · 4f(공유카드 5종) — 상세는 `_workspace/v66_coverage_matrix.md` §2.

---

## 3. 버킷 롤업

### A. 오차 수정 (컴프에 있는데 구현이 다름)
| # | 위치 | 차이 | 상태 |
|---|---|---|---|
| A1 | friend-entry ?p= 프리필 | 표시만·input 미세팅→reveal 실패 | ✅ **수정완료 `36a7f39`** |
| A2 | 1d 오행도넛 허브 | 긴 문장 오버플로 | ✅ **수정완료(짧은 상태어)** |
| A3 | 1d 오행 부제 | 문장을 부제로 이동 | ✅ **수정완료** |
| A4 | 1d eyebrow 날짜 | 요일만(컴프 M월D일 요일) | ⏸ **A-보류**(로케일 날짜포맷 — §4) |
| A5 | 2a 케미보드 부제 | "코드나 QR" vs "코드·QR" | ⏳ Kenny(카피 판단) |
| A6 | 3a 주인공 이름 | 닉네임 미스레딩 | ⏳(후속·minor) |
| A7~ | 8d 여성배지·4c 가족칩·7b 검색필터·3b 랭킹표·3d seating·6h/1e 리포트 viz | 존재/정렬 검증 | ⏳ 대부분 Kenny #1에 종속 |

### B. 구현 제외 (컴프 없음 + 불변코어 아님 = 삭제 후보)
**전량 Kenny 결정 #1에 종속.** 되돌림(keep-inline) 선택 시 아래 미배선 포트 삭제:
`today-entry.js · work-entry.js · room-waiting.js · room-solo.js · room-unlock.js · join-form.js · report-preview.js · report-archive.js · report-coach.static.js · daily-people-empty.js · loading-skeleton.js · connection-banner.js · splash.js · board.static.js` + 전 `*.static.js`.
→ **교살자 완성(배선) 선택 시 이들은 B가 아니라 A/E로 재분류**(구 인라인 삭제).

### C. 컴프에 추가 요청 (구현전용 + 불변코어 → design-requests.md)
| # | 블록 | 화면 | 근거 |
|---|---|---|---|
| C1 | 저장 rows(관계+저장하기) | 3a·3c 결과 | 불변 #5 |
| C2 | 관계 리포트 티저+받기 | 3a 결과 | BM 리포트 진입 |
| C3 | 소환 CTA(summonBtn) | 6b 대기실 | 바이럴 코어 |
| C4 | 소프트잠금 프라이버시/대기 | 6c·6d | 프라이버시 |
| C5 | 프라이버시 고지 | 6f 그사람궁금 | 제3자 미노출 |
| C6 | 가격 서버-SSOT(₩4900)+deviceNoticeBinding | 6g | 결제 무결성 |
| C7 | report-coach-send 최하단 | 1e·6h | 행동 종결 |
| C8 | "다른 흐름 더 보기" 접기 | 1d | 콘텐츠 밀도 |
→ **처분: design-requests.md V6-6 C섹션 등재 + 컴프 도착까지 COMP-PENDING 유지(삭제 금지).**

### D. 병합 (동일 목적 중복)
| # | 중복 | 처분 |
|---|---|---|
| D1 | ui/ConnectionBanner.js(라이브) ↔ screens/connection-banner.js(dead) | 라이브 유지·dead 제거 |
| D2 | loadingSkeleton()(라이브) ↔ loading-skeleton.js(dead) | 라이브 유지·dead 제거 |
| D3 | showSplash(라이브) ↔ splash.js(dead) | 라이브 유지·dead 제거(Kenny #1 되돌림 시) |
| D4 | room-create.js 가 8a·6a 양쪽 서빙 | 단일 소스 확인(정상)·컴프 2변형 조정은 §5-3 |
> D1~D3은 Kenny #1(되돌림)과 동일 방향이면 B와 함께 일괄.

### E. 미구현 (컴프에만 · 우선순위 제안)
| 우선 | # | 블록/화면 | R3 4단계 대상 |
|---|---|---|---|
| **P0** | E1 | 8e 회의 "오늘 신경 쓰이는 것" focus-chip | work-entry.js 배선(정적이식 이미 존재) |
| P1 | E2 | 8b 오늘 진입 rich 내정보+생시 row | today-entry.js 배선 |
| P1 | E3 | 6b 대기실 컴프 카드/로스터/소환 | room-waiting.js 배선 |
| P1 | E4 | 6c·6d 소프트잠금 반쪽/해금 | room-solo/unlock.js 배선 |
| P2 | E5 | 6g 결제 전 미리보기 컴프 정렬 | report-preview.js 배선 |
| P2 | E6 | 5a 무설치 합류 폼 컴프 정렬 | join-form.js 배선 |
| P3 | E7 | 7c 만나면 좋을 사람 0명 | daily-people-empty.js 배선 **or** 폴드(§5-2) |
> **전부 Kenny 결정 #1(교살자 완성)에 종속** — "배선" 선택 시 E1~E7이 착수 대기열. "되돌림" 선택 시 E는 인라인 패치 + 포트 삭제(B).

---

## 4. A-보류 사유 (임의 처분 금지 항목)
- **A4 eyebrow 날짜**: 컴프 "6월 30일 수요일"은 ko 특정 포맷. `weekdayLabel()`은 로케일 안전(요일만). full-date는 vi("30 tháng 6")와 파리티 위해 **로케일 날짜 포맷터** 필요 → ko-only 하드코딩은 불변 #2 위반. **후속 배치에서 로케일 포맷터로 구현 권장.**

---

## 5. Kenny 결정 필요 (임의 처분 금지)

1. **★교살자 완성 vs 되돌림** — 미배선 컴프충실 모듈 ~14개(6b·6c·6d·6g·8b·8e·5a·7c…)를 **배선(R3 완성)**할지, **구 인라인 유지 + 포트 삭제**할지. → ~14화면의 A/B/E 귀속을 좌우하는 핵심 결정. **권장: 배선(교살자 완성)** — 이미 정적이식 존재·컴프 충실도↑·인라인 드리프트 영구 제거.
2. **7c(만나면 좋을 사람 0명)** — 독립 라우트로 배선 vs 7a/today 빈상태로 폴드. **권장: 폴드**(별도 라우트 사용자 여정 약함).
3. **8a vs 6a 방 만들기** — 컴프 2변형(8a 마스코트 헤더 vs 6a 평문). 단일 폼 vs 2변형 중 택1. **권장: 8a(마스코트 헤더) 단일화.**
4. **4f 공유카드 5종** — 5개 상황 변형 전부 지금 패리티 요구 vs 현 board 카드로 충분. **권장: 후속**(공유율 KPI 확인 후).

---

## 6. 검수 기준 대비
- ✅ 커버리지 매트릭스 공란 0(전 35 대응/버킷).
- ✅ 결과4종·홈·사람2·설정·온보딩·join·history + 라이브 신규분 감사표.
- ✅ A 즉시수정 3건 커밋(`36a7f39`) · 재캡처 1d/3a GREEN.
- ⏳ B 삭제/D 병합/E 착수 = **Kenny 승인 후**(§5 결정 선행).
- ✅ 기존 게이트: engine 505/0 · i18n parity 720/720 · 인라인 hex 0.

---

## 7. 실행 로그 (Kenny 승인 후 · 2026-07-13)

**Kenny 결정 4건:** ①배선(R3 완성) ②7c=today 폴드 ③8a 마스코트 단일화 ④4f 5종 지금.

### 진입 모듈 배선 (검증 완료·커밋)
- **E1/P0 회사 진입(8e)** `5e35300` — work-entry.js 배선. "오늘 신경 쓰이는 것" focus-chip 그룹 + "오늘의 업무 흐름" h1 도착(구 제네릭 "오늘" 인라인 대체). renderToday 진입폼을 `doReveal()`+`formHost` 로 리팩터.
- **E2/P1 오늘 진입(8b)** `d88e745` — today-entry.js 배선. rich 내정보 카드 + "태어난 시각(선택)" row. 검증: 재캡처 GREEN·bored 무회귀·engine 505/0.

### 프론트엔드 웨이브 = 검증 결과 **선행 웨이브서 이미 충족**(신규 코드 0)
- **8a(결정 ③)** — room-create.js 가 이미 태양 마스코트 그라데이션 헤더 렌더(`web/screens/room-create.js:45-49`). 단일 소스가 8a/6a 양쪽 서빙. **충족.** 캡처 `impl-8a.png`(다같이 케미 보드·해 마스코트·호스트 카드) 컴프 8a 일치.
- **7c(결정 ②)** — "만나면 좋을 사람 0명" 빈상태가 이미 today.js meetEmpty(`today.js:180-187`)에 존재. 별도 라우트 불요. **충족(폴드 이미 반영).**
- **4f(결정 ④)** — capture.js `renderShareCard` 가 이미 5 상황 파스텔 배경 + 마스코트(mascotForSituation) + **band-색 점수**(gold-고정 아님·`capture.js:176`) + eyebrow(`data.title`) + 헤드라인/서브 + yeona/QR 푸터 렌더(P4b). 실 caller(shareTodayCard·date share·buildShareData) 전부 title 전달. 하네스 렌더 확인 GREEN. **충족.**

### 배포 후 백엔드 계열 (Kenny 결정: 6g/5a 컴프충실 · 6b/6c/6d 재설계 등재)
- **✅ 6g report-preview** `8fcc71f` — reportCta 를 mountReportPreview(모듈)로 렌더(컴프충실 페이월). **결제 시퀀스 바이트 불변**(btn.click→doPay·버튼 참조만 모듈 pay). 프리뷰 표시 로컬 검증 GREEN(3a 하단). **pay-success 경로=배포 스모크**(로컬 백엔드 부재).
- **✅ 5a join-form** `f3890f1` — join-form 모듈 역주입(정적 포트→기능형: 코드 input/딥링크 생략·생일 오버레이·닉네임 카드)+renderForm 배선. **합류 로직(검증·joinRoom·dedup) 불변**. join.html 캡처 컴프충실 GREEN. **submit 경로=배포 스모크**(실 방 필요).

### ★ 재설계 필요 E항목 (전용 웨이브 · 실백엔드 검증 필수)
> 컴프충실 모듈은 존재하나 **현행 인라인과 상호작용/구조가 근본적으로 상이** + **파티/방 상태(실 PHP 백엔드) 필요** → 기계적 스왑 불가·블라인드 배선 시 러버블 코어(불변 #6)/멀티플레이 회귀 위험. 각각 설계 확정 + 프로덕션 드라이브 검증 웨이브로 진행.

| E항목 | 컴프 | 현행 | 재설계 포인트 | 상태 |
|---|---|---|---|---|
| **6b room-waiting** | 대기실(코드·QR·로스터·친한친구 토글·소환·보드열기) | mountHostRoom 대형 인라인(app.js~4541) | 로스터 **2~3초 폴링**·소환 CTA(바이럴)·ConnectionBanner·close-friends 토글 전부 보존하며 모듈로 이관. 실 방 생성 후 프로덕션 드라이브 검증. | **✅ 배선 완료** |
| **6c room-solo** | 혼자 시작 반쪽결과+상대대기 | startSoftLock(app.js~2435) | 반쪽 결과·프라이버시·상대 대기 폴링 보존. 실 방 필요. | 대기 |
| **6d room-unlock** | 상대 합류 순간 해금 | softRevealFull(app.js~2435) | 합류 폴링→풀버전 해금 전이·5축 bars·첫문장. 실 상대 합류 필요. | 대기 |

**우선순위 제안:** 6b(대기실=파티 코어·최다 사용) > 6c/6d(소프트잠금=2인 서브플로우). 각 웨이브 = ①모듈 상호작용 스펙 확정 ②배선(폴링/소환/프라이버시 보존) ③프로덕션 실방 드라이브 검증 ④구 인라인 삭제.

#### ✅ 6b room-waiting 재설계 완료 (2026-07-13 · 프론트 전용)
- **셸 교체**: `mountHostRoom`(app.js)의 애드혹 `RoomCode`/`rosterFor`/`toggleRow`/`openBtn`/`summonBtn` 구성 → **컴프충실 `mountRoomWaiting` 모듈**로 배선. `web/screens/room-waiting.js` 를 반응형(`update({members,count,summon})`)+상호작용 토글(`setSpicy`)+refs(`qrHost`/`openBtn`/`toggleEl`)+이벤트 위임으로 강화(소환 재렌더 후 핸들러 유실 0).
- **로직 바이트 보존**(qa-verifier 9/9 CONFIRMED): 폴링(`startPolling`→`getRoom`·`setCleanup(handle.stop)` 누수0)·openBoard(`toggle.checked`→`spicyOn` 1:1·setRoomFlags 최종동기화·computeBoard·saveHistory)·매운맛 옵트아웃 3중 격리(UI숨김+early return+false초기값)·소환 가드(host.birth)·ConnectionBanner·저장·랭킹·좌석·재소집 전부 불변. **engine/ diff 0**·505 test.
- **강화**: 초대 링크 공유(navigator.share→clipboard 폴백)·실 QR canvas 주입(플레이스홀더 SVG 제거)·소환 line(호스트 최고 케미 `bestChemistryType`→zodiac/element 라벨) 실시간.
- **정리(교살자 ④)**: 구 `rosterFor` 함수 + `Roster` import + `web/ui/Roster.js`(dead·repo 참조 0) 삭제.
- **의도된 변화**: 구 `Roster` 는 0명일 때 `party.waitingMembers` 안내를 렌더했으나 신규 모듈은 빈 로스터. 호스트는 항상 member#1(createRoom 등록)이라 첫 폴링 즉시 ≥1 → 빈 상태 실질 미도달 + 컴프 6b 자체가 populated 로스터 → **컴프충실 의도**(회귀 아님).
- **검증**: 로컬 실DOM 스모크 12/12(room API mock·컴프 셸 렌더·폴링→update 로스터/카운트/소환·openBoard 게이트·QR canvas·spicy 토글 aria/knob) `_workspace/smoke-6b.mjs`·`smoke-6b.png`. **부채: 실 방 2기기 폴링 E2E(호스트↔게스트 로스터 동기·closeFriends 전파·보드 동시열기)=프로덕션 드라이브**(로컬 백엔드 부재).

### D 포트 정리(연기)
splash.js(tracked)·daily-people-empty/connection-banner/loading-skeleton.js(untracked orphan)·전 `*.static.js`. preview.html(dev 하네스)가 .static 전량 참조 → **E-큐 배선 완료 후 최종 일괄 스윕**(preview 하네스 함께 제거)이 조각 삭제보다 안전. untracked 삭제 비가역이라 보류.

---
_다음: ✅6b 배선 완료(로컬 스모크 12/12·qa 9/9·engine freeze) → 프로덕션 실방 2기기 드라이브(호스트↔게스트 폴링 동기) 검증 후 6c/6d 소프트잠금 웨이브._
