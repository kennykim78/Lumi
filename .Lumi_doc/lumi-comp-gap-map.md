# lumi-comp-gap-map.md — V6-0 컴프 인벤토리 & 갭 매핑

> 작성: 2026-07-08 · 근거: `lumi-workorder-v6.md` V6-0 · 방식: **diff 기반**(이미 일치분 재작업 금지)
> 대상 컴프(SSOT): `Yeona Redesign.dc.html` — 14 화면(2b=레퍼런스 제외 시 13)

## ⚠️ 컴프 소스 = 로컬 스냅샷 폴백 (버전 대조 불가)

- **폴백 사용 기록:** claude-design MCP 라이브 접근이 이 세션 권한 모드에서 **두 인터랙티브 게이트**로 막힘 —
  ① `.mcp.json` 서버 신뢰 승인 미로드(`hasTrustDialogAccepted:false`, 설정 파일에 `enabledMcpjsonServers` 추가했으나 세션 재시작 필요),
  ② 디자인 API 접근 동의(`/design consent`) 미승인("can't be approved automatically in this permission mode").
  → 사용자 결정(2026-07-08): **로컬 폴백 진행**.
- **SSOT 확정:** `.Lumi_doc/Yeona Claude 디자인 제작-handoff/yeona-claude/project/Yeona Redesign.dc.html` (Jul 7, 785줄). `_comp-import/`에 스테이징 복사.
- **버전 대조 결과:** ❌ **불가** — 라이브가 더 최신일 가능성 배제 못 함. **추후 라이브 연결 시(재시작+consent) 재대조 필요.** (라이브 turn 인덱스가 로컬보다 많을 수 있음 — 로컬엔 turn-1에 1a/1b/1c가 없고 1d/1e만 존재, 상위 turn 헤더가 `1b`를 참조 → 초기 turn 일부가 이 스냅샷에 누락됐을 수 있음.)

## 색 매핑 상태 (SSOT 위계 3조)

- **컴프 팔레트 ≈ tokens.css 완전 커버** (P1에서 바이트 정렬 완료 확인). base/text/border · primary `#5A6BC4` · band good/mid/caution(`#4F9A86`/`#C9A14B`/`#B98BB0`) · situation 5색 · mascot 15색 전부 매핑.
- **미매핑 2건:**
  | hex | 컴프 용도 | 판정 |
  |---|---|---|
  | `#DED9D0` | 컴프 목업 **폰 프레임 테두리**(`.dc.html` 캔버스 장식) | ❌ 앱 색 아님 — 무시 |
  | `#D98BA6` | 소개팅/curious **하트 ♥ 딥 로즈 액센트** | ⚠️ 기존 `--mascot-heart-cheek #DE8AA6`에 근접 — **매핑 검토(신규 색 승인 불요 전망)** |
- **결론: V6 신규 색 부담 ≈ 0.** 인라인 hex 이식 금지 유지(토큰 참조).

---

## 화면 × 라우트 × 현행 × 갭 인벤토리

상태 범례: ✅ 정렬됨(재작업 금지) · 🟡 부분(배치/구성 갭) · 🔵 컴프 부재(시안 필요) · ⚪ 레퍼런스

| 컴프 | 화면 | 앱 라우트 / 함수 | 상태 | 핵심 갭 | V6 웨이브 |
|---|---|---|---|---|---|
| **2a** | 홈(캐릭터) | `#/` `renderHome` | ✅ | 인사헤더+오늘의사람 가로카드+상황 2열그리드+party행+지난모임 — P5 정렬분. 미세 문구/리듬만 | (V6-3 점검) |
| **1d** | 오늘 결과(라벤더) | `#/today` `renderToday`(bored/null) | 🟡 | ①결과 뷰 헤더에 **무드 그라데이션+moon 마스코트 미표시**(reveal 후 마스코트 숨김) ②히어로 상이(컴프=간결 점수 64/100, 현행=ScoreGauge+도메인카드) ③**공유 버튼 부재**. 오행도넛·만나면좋을사람·방향칩=정렬 | **V6-1** |
| **3a** | 친구 결과(세이지) | `#/couple`(bond) `renderCouple`+`bondFriendshipSections` | 🟡 | ①헤더에 **상대 주인공("오늘 제일 웃길 사람 / 민수") 배치** vs 현행 타이틀+리드 ②성별 프롬프트 섹션은 컴프 미표현(현행 추가 UI — 존치) . 우정지수·트레이트카드2·행동카드·소환=정렬 | **V6-1** |
| **3b** | 회사 결과(슬레이트) | `#/today`(work) `renderToday`(work) | 🟡 | ①헤더 **가로 마스코트+h1**("오늘 회의, 지훈님 옆이 답") vs 현행 표준 moodHeader+별도 리드 ②**사주 업무기질 섹션이 컴프엔 없음**(현행 랭킹 앞 비중 큼 — 순서/비중 조정) . 동료랭킹표·할일/아껴둘것 2열·상사시그널·행동=정렬 | **V6-1** |
| **3c** | 소개팅 결과(로즈) | `#/couple`(date) `renderCouple` | ✅→V6-2 | 컴프 3c는 **블러 3축+"남은 분석 3개가 기다려요"** — 현행 `axesBarsSection` 블러락과 거의 동일. **⚠️ V6-2 §E-2 지시(칩 3개+요약 1카드)와 컴프(블러 3축)가 상충** → 결정 필요. 무료 6블록 중 "오늘 온도(오행관계)"·"공개 2축 근거" 미배선 | **V6-2 ★** |
| **3d** | 모임 보드(피치) | `#/party/:id` `renderParty`→`BoardView` | 🟡 | ①헤더 **sun 마스코트+피치 그라데이션+방이름/인원**("홍대 모임 5명") 부재(현행 screen-header--mood 밑줄, 마스코트 0) ②구성 상이(컴프=1위 카드 강조→seating→role 2카드 세로 / 현행=가로 스크롤 카드열→랭킹→seating) . seating ring·공유=정렬 | **V6-1** |
| **4a** | 스플래시 | `showSplash` | ✅ | moon 96px+워드마크+태그라인 — 정렬 | (없음) |
| **4b** | 온보딩·내정보 | `renderOnboardingProfile` | 🟡 | 컴프는 성별/생시를 **그룹 카드 행으로 노출**(1997.03.15 hero + 부르는이름/성별/태어난시간 행); 현행은 성별·생시가 **`<details>` 접힘**. → 노출 방식 갭(경미) | **V6-4** |
| **4c** | People 목록 | `#/people` `renderPeople` | ✅ | 헤더+`+`·검색·관계필터칩·행(아바타 틴트+이름+관계칩+밴드닷+점수) — P3/P5 정렬분. 정렬 | (V6-3 점검) |
| **4d** | People 상세 | `#/people/:id` `renderPersonDetail` | 🟡 | **섹션 순서 상이**: 컴프=신호→7일스파크→함께한모임→띠케미사다리→CTA / 현행=신호→사다리→초대→태그→스파크→모임→CTA. 헤더 부제 "친구·말띠"(띠) . 스파크라인·오늘신호·CTA=정렬 | **V6-3** |
| **4e** | 설정 | `#/settings` `renderSettings` | 🟡 | ①**데이터 내보내기 행 부재**(컴프엔 있음 — 기능 미구현/시안) ②**이용약관 링크 부재**(현행 개인정보만 — legal LEGAL-REVIEW=B7 게이트) ③**"yeona 1.0.0" 버전 푸터 부재** . 내정보/앱/데이터 그룹=정렬 | **V6-3** |
| **4f** | 공유카드 5장 | `web/capture.js` | ✅ | renderShareCard(오늘moon/친구cloud/소개팅heart/회사block) + renderSeatingCard(모임 seating) — 마스코트+점수+헤드라인+ye●na/QR 푸터. 정렬 | (없음) |
| **1e** | 유료 리포트(코치) | `web/ui/ReportView.js` | 🟡 | TL;DR 쌍마스코트+행동복사·3줄요약·접힘그룹·발신CTA=정렬. 갭: 컴프 접힘그룹(총평/시간흐름/다섯신호/대화가이드/기록)과 현행(overview/strengths/phases/advice/forecast) **매핑 상이** + 컴프 TL;DR **progress bar** vs 현행 ScoreGauge | **V6-4** |
| **2b** | 캐릭터 시트 | — | ⚪ | 디자인 레퍼런스(마스코트 5+폼 3) — 화면 아님. tokens/mascot.js에 이미 반영 | (없음) |

### 컴프 부재(🔵 시안 필요 — 임의 재구성 금지, 스타일만 통일)

| 화면 | 라우트 / 함수 | 처리 |
|---|---|---|
| 그 사람, 궁금해(일방향) | `#/curious` `showCuriousResult` | 컴프 없음 → **시안 필요**. 현행(아바타 주인공+3카드+시각화0, v5 §D) **구성 유지**, 파스텔/카드 리듬만 통일 |
| 모임 대기실·생성 | `renderPartyCreate`/`renderPartyResume` | 컴프 없음(3d는 결과 보드만) → 스타일 통일 |
| join 게스트(무설치) | `web/join.js` | 컴프 없음 → **무설치 30초 마법 보존**, 플로우 변경 금지·스타일만 |
| 리포트 티저 잠금(free) | `reportTeaserLock` | 컴프 3c에 블러락은 있으나 리포트 진입 티저 별도 → 스타일 통일 |
| 히스토리·법적·notFound | `renderHistory`/`renderPrivacyPolicy`/`renderNotFound` | 컴프 없음 → 스타일 통일, 구성 변경 최소 |

---

## 결정 완료 (2026-07-08 사용자 승인)

1. **[V6-2] 소개팅 티저 = §E-2 엄격 채택** — 블러 3축을 **축 이름 칩 3개 + 잠금 요약 1카드**로 교체(컴프 3c 블러 오버라이드). 엔진 0수정·표시 계층만·격리 salt `date:approach:`·퍼널/가격/시드 회귀 0 테스트 증명.
2. **[4e 설정] 세 항목 모두 구현** — ①데이터 내보내기(로컬 저장 데이터 JSON 내보내기 신규·서버 미전송·PII 로컬) ②이용약관 페이지/링크(content/legal terms · LEGAL-REVIEW B7 게이트는 문구 검토용 주석 유지) ③"yeona 1.0.0" 버전 푸터(`engine/version.js` ENGINE_VERSION 재사용).
3. **[1d·3b] 간결 히어로 + 더보기 접기** — 컴프대로 상단은 간결 점수 블록, 현행 TodayCard 도메인카드·게이지·상세는 `<details>` "더 보기"로 이동. **정보 손실 0**(기존 콘텐츠 전량 접힘에 보존).

## 불변 준수 확인 (전 웨이브 공통)

- 로직·퍼널·시드·가격 **무접촉**(1조) — V6는 **표시 계층만**. 엔진 diff 0.
- V6-2는 엔진 0수정·격리 salt `date:approach:`·퍼널/가격/시드 회귀 0을 **테스트로 증명**.
- 문구 = t()/콘텐츠 팩 경유(하드코딩 0), vi [VI-TODO] 등록.
- 단계마다 [컴프|구현] 430px 나란히 캡처 + qa-gate 0 FAIL + i18n 패리티.

## V6 실행 결과 (2026-07-08 · 커밋 트레인)

| 웨이브 | 커밋 | 결과 |
|---|---|---|
| V6-0 | (239a7eb 동봉) | 갭맵·컴프 폴백 기록·결정 3건 |
| V6-1 | `239a7eb` | 결과 4종(1d·3a·3b·3d) 무드헤더+마스코트·간결히어로·재배치. qa 9/9 |
| V6-2 | `a282b79` | 소개팅 무료 6블록 + §E-2 칩+요약 티저. 엔진0·퍼널 회귀0. qa 9/9 |
| V6-3 | `29b5612` | People 상세 순서·띠칩 · 설정 3항목(내보내기·약관·버전푸터). qa 9/9 |
| V6-4 | `0d086c0` | 온보딩 성별/생시 행 노출 · 리포트 progress bar(본문 freeze). qa 7/7 |
| V6-5 | (코드 0) | **콘텐츠 감사 완료** — daily-people :approach 12·friend.trait 10·dateTemp 6×3·dateLock·welcome/empty 전부 목표 충족(P8/P9+V6-2/V6-4). **증량 불필요**·vi 스텁 등록·brand §5 린트 통과 |

- **불변 준수:** engine/ diff = `b6831dd..HEAD` **공백**(전 웨이브 무변경) · 퍼널/시드/가격 회귀 0 · 인라인 hex 0 · 시각화 전속 유지 · 각 웨이브 qa-verifier 적대검증 통과.
- **잔여 부채:** vi [VI-TODO] 신규 셀(B8) · 약관 본문 LEGAL-REVIEW 초안(B7) · 3d 모임보드·리포트·api 픽셀은 배포 스모크(로컬 php 부재) · softRevealFull(멀티 date) 6블록 미적용(후속) · **라이브 컴프 재대조**(MCP 재연결 시).
- **[컴프|구현] 캡처:** `_workspace/v6-1-captures/` — comp/impl 1d·3a·3b·3c·4b·4d·4e (+comp 3d·1e).

## 완료 판정 (V6-0)

- ✅ MCP 임포트 — 폴백 사용 기록(`_comp-import/README.md` + 본 헤더)
- ✅ 전 라우트가 표에 존재(13 화면 + 컴프부재 5)
- ✅ 갭 항목마다 컴프 섹션 참조(1d/3a/3b/…) 표기
- ⏸ 버전 대조 — 라이브 접근 불가로 폴백 확정(재대조는 라이브 연결 시)
