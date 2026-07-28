# LUMI — 작업지시서 v4 "운영 계층" (Claude Code 실행용)

> 작성: 2026-07-06 · 근거: 외부 의견(운영 7항목+W9) 판정 · 실행 순서: **O1·O2는 v3와 병행 가능(문서·린트 중심), O3~O5는 v3 완료 후, W9는 B7 직전**
> 실행 전 계약: [lumi-workorder-v2.md](lumi-workorder-v2.md) 10조항 승계. 스택 전제: 무빌드 Vanilla JS·Cafe24 PHP — **TS·Firebase·외부 SaaS 의존 도입 금지.**

---

## 판정 요약 (외부 의견 → 이 문서의 번역)

| 외부 제안 | 판정 | 근거 |
|---|---|---|
| Feature Flag 시스템 | **채택(경량)** — 기존 `locale/{country}/config.json`을 SSOT로 승격 + `web/flags.js` 리더. 신규 TS 모듈·선제 플래그 8종은 기각(YAGNI·무빌드) | O1 |
| Remote Config | **채택(통합)** — 가격(report.php 서버 정본)·nextPollMs·콘텐츠 버전 OTA가 이미 존재. 국가 스코프 config 서빙으로 묶기만 | O1 |
| Analytics Dictionary | **채택** — SSOT 문서 부재가 실제 갭 | O2 |
| 콘텐츠 QA(재노출 금지 등) | **재정의 채택** — 런타임 이력 회피는 불변 #3 위반 → **풀 깊이·중복 린트**로 확률적 보장 | O3 |
| Brand Guard | **채택** — 금칙어 기계 강제(린트)가 새 가치. GUIDE.md와 통합 | O3 |
| Accessibility | **채택** — 체크리스트+감사 태스크 | O4 |
| Offline 전략 | **채택(정의 중심)** — Firestore 아님(사실 교정). 클라 계산 구조라 팩 캐시 폴백+에러 계약이면 충분, 오프라인 퍼스트 재설계 기각 | O5 |
| W9 Release Readiness | **채택(웹 조정)** — 스토어/푸시/광고ID 제외, 웹 출시 표면으로 대체 | W9 |

---

## O1. 플래그 & 런타임 설정 통합 (country SSOT) ★★★★★

- **원칙:** 화면·기능 코드에 `country === 'VN'` 류 직접 분기 **금지**. 모든 국가·실험 분기는 플래그 경유.
- **작업:**
  1. `locale/{country}/config.json`에 `features` 블록 신설 — **지금 실제로 갈리는 것만**: `premiumEnabled`(KR true/VN false), `spicyDefault`, `lunarCalendar`(KR false/VN true 예정), `installPrompt`. 선제 플래그 남발 금지.
  2. `web/flags.js` — config 로드+캐시+**하드코딩 기본값 폴백**(네트워크 실패 시 안전측). API: `flag('premiumEnabled')`.
  3. `api/config.php`(신규·얇게) 또는 content.php 확장 — country 스코프 런타임 값 서빙: 리포트 가격(report.php SSOT 위임·중복 정의 금지), nextPollMs 기본, 무료 잠금 노출 축 수(N2 티저). 클라 상수 금지 대상 목록화.
  4. 기존 코드 감사: country/locale 직접 분기 산재 여부 grep → 플래그 경유로 치환(보고 후).
- **완료 판정:** VN에서 premiumEnabled=false 시 리포트 CTA·티저 잠금 미노출(코드 수정 0) · 네트워크 차단 시 기본값 동작 · 직접 분기 grep 0.

## O2. Analytics Event Dictionary ★★★★★ (문서 — 즉시)

- `.Lumi_doc/lumi-analytics-dictionary.md` 신설 = **이벤트 SSOT**. analytics.js 기존 이벤트 전수 인벤토리(situation_select·room_join·card_share_tap·share_complete·person_save·report_*·drop_off…) + v2 W5-4 신규분 + v3 신규분(onboarding_complete·pair_room_full 등).
- **규약 명문화:** snake_case · 공통 파라미터 `{situation, country, locale, kind, surface, premium}` · 신규 이벤트는 딕셔너리 등재 전 코드 반입 금지(lumi-qa 훅으로 강제 — analytics.js의 이벤트명이 딕셔너리에 없으면 WARN).
- **완료 판정:** 딕셔너리 커밋 + 기존 이벤트와 100% 대조표 + 규약 위반 0.

## O3. 콘텐츠 QA & Brand Guard 린트 ★★★★ (결정론 호환형)

- **풀 깊이 린트:** 셀(도메인×밴드×persona 등)당 최소 줄 수 기준표 — 데일리 노출 셀 ≥10(연속 일 중복 확률 <1%), 저빈도 셀 ≥6. 미달 셀 목록 리포트.
- **중복 린트:** 팩 내 완전 중복 + 유사 문장(공백·조사 제거 후 n-gram 유사도) 검출.
- **금칙어 린트(Brand Guard):** `content/GUIDE.md`에 금칙·허용 어휘 명문화 후 기계 검사 — 금지: "반드시·100%·확실·운명을 바꿉·절대(단정)·불행·저주" 류 단정·공포 표현 / 지향: "흐름·추천·힌트·가능성" + 친구 톤·긍정·단정 금지. **확률 단정("성공 확률") 포함**(feedback §7.4 계승).
- **런타임 재노출 회피는 구현 금지**(불변 #3 위반) — 품질은 풀 깊이로 보장한다는 원칙을 GUIDE에 명시.
- **완료 판정:** 린트 3종이 lumi-qa에 편입, 현행 ko 팩 위반 목록 산출→수정 or 예외 사유 기록.

## O4. 접근성 체크리스트 ★★★

- 체크리스트를 design.md에 신설 후 전 화면 감사: 터치 타깃 ≥44px · 대비(토큰 검증) · 폰트 rem 스케일(OS 글자 크기 반영) · 포커스 상태 가시성 · 차트/캔버스 aria-label(v2 계약 재확인) · reduced-motion(기존) · 색+숫자 병기(기존 §7.4).
- **완료 판정:** 감사 결과표(`.Lumi_doc/lumi-a11y-audit.md`) + 위반 수정. Lighthouse a11y ≥90.

## O5. 오프라인·에러 계약 ★★★ (정의 중심)

- **화면별 계약 명문화 후 구현:** 오늘/궁합/People = 팩·로컬 캐시로 **오프라인 열람 가능**(stale-while-revalidate — sw.js 캐시와 콘텐츠 OTA 버전 충돌 주의: 팩은 버전 키로만 캐시) · 파티 = 네트워크 필수 → 통일된 오프라인 안내+재시도 버튼(폴링 실패 N회 시 "연결이 불안정해요" 배너, 복구 시 자동 재개) · 공유 = 캡처는 로컬이므로 오프라인 가능.
- VN 네트워크 품질 전제: 폴링 백오프(실패 시 간격 증가)와 O1 nextPollMs 연동.
- **완료 판정:** 네트워크 차단 상태에서 오늘(캐시 有) 열람 가능 · 파티 실패→복구 시나리오 GREEN.

## W9. Release Readiness (B7 직전 · 원샷 체크 웨이브)

웹 출시 표면으로 조정(스토어 스크린샷·푸시·광고 ID·Crashlytics = 네이티브 단계 제외):

| 영역 | 항목 |
|---|---|
| 발견/공유 | OG 태그(카테고리별 이미지 포함)·favicon 세트·manifest 아이콘·robots.txt·sitemap.xml·canonical·**카카오 공유 SDK**(v3 발견 사항 승격)·트위터 카드 |
| 계측/모니터링 | GA4 실 ID 발화 전수(O2 딕셔너리 대조)·`window.onerror`/`unhandledrejection` → GA4 exception 이벤트(웹판 crash 리포트)·404 페이지 |
| 법/정책 | 처리방침·이용약관 라우트 최종화(Tier2 산출물 확인)·13+ 게이트(W6-1)·사업자 표기(유료 시)·데이터 삭제 경로 동작 |
| 품질 게이트 | lumi-qa 0 FAIL·전 테스트·O3 린트·O4 a11y ≥90·Lighthouse 성능 예산(모바일 LCP <2.5s)·i18n 패리티 |
| 운영 | 버저닝 규칙(표시 버전+config 캐시 무효화 연동)·롤백 절차 1페이지(Vercel revert + Cafe24 api 이전 버전)·레이트리밋 동작 재확인 |
| 결정 게이트 | 네이밍(Tier2 T5) 최종 확정 — **W9 진입 전 필수**(OG·manifest·카카오 공유에 이름이 박힘) |

- **완료 판정:** 전 항목 체크표(`.Lumi_doc/lumi-release-checklist.md`)에 증거 링크(스크린샷/커밋)와 함께 기록, 미충족 항목 0 또는 명시적 수용 사유.

---

## O6. Content Composition Layer — Rule Composer 파일럿 (외부 의견 4차 판정, 2026-07-06)

- **판정:** AI Writer Layer는 외부 의견 스스로 철회(무료 표면 AI 호출 = 비용·속도·결정론 상실) — 동의. 대체안 Rule Composer는 채택하되 **절반은 기존재**(P9 합성 조립·fortune 2파트·SITUATION_WEIGHT가 이미 규칙 조합층). 신규분은 **교차 신호 조건 규칙**뿐.
- **작업(파일럿 2곳 한정 — 규칙 매트릭스 폭발 방지):** 행동 카드(N1)·대화 스타일(N4)에 조건 규칙 도입 — 콘텐츠 팩에 `when` 메타(예: `{axis1:'high', axis3:'low'}`) + 순수 매칭 함수(엔진 신호값 → 조건 만족 풀 → 시드 픽). 결정론 유지(이력 의존 0)·격리 salt·조건 불일치 시 기존 밴드 풀 폴백.
- **AI 원칙 명문화:** ① 무료 = AI 호출 0 ② AI는 운영자 Content Studio(초벌 생성→검수→린트→배포)와 유료 표면(B7 이후 검토)만 ③ AI 프롬프트는 Brand Bible §8 준수. → [lumi-brand-bible.md](lumi-brand-bible.md) §8이 SSOT.
- **완료 판정:** 파일럿 2곳에서 같은 밴드라도 축 조합에 따라 다른 문장 · freeze 회귀 0 · 폴백 동작.

## O7. 결과 버전 스탬프 (경량)

- 유료 리포트 결과 객체에 `meta: {engineVersion, packVersions}` 가산(격리·표시는 아카이브 뷰 하단 작게). 4종 분리(promptVersion 등)는 AI 도입 시점으로 유보. content `_versions.json` 기존 체계 재사용.
- **완료 판정:** 리포트 재열람 시 생성 당시 버전 확인 가능.

## O8. 공유 체계 문서화

- 이미 5종 공유 표면 존재(9:16 결과 카드·좌석맵·소환·재소집·방 QR) — `.Lumi_doc/lumi-share-system.md`로 인벤토리화: 표면별 `목적(Result/Invite/Story/Report/Party) × 규격 × 프라이버시 게이트 × GA4 kind`. 신규 공유물은 이 표에 등재 후 제작. 리포트 공유는 티저만(유료 본문·2인 프라이버시).
- **완료 판정:** 문서 커밋 + 기존 표면과 100% 대조.

## O9. Country Policy 1페이지

- `.Lumi_doc/lumi-country-policy.md` — 국가별 운세 배합(KR 은은/VN 강하게)·법 게이트·결제·채널·금기(각 문서에 흩어진 결정 요약). JP/TW/TH는 행만 예약(빌드 금지 — 가드레일 "KO/VI만" 유지).
- **완료 판정:** 문서 커밋. B8 착수 시 첫 입력 문서로 사용.

## 기각·보류 기록 (외부 의견 4차)

- **사람 저장 한도 유료화 기각** — 저장 사람 수 = 북극성 KPI. 북극성에 과금 = 성장 루프 과세. 대량 저장은 UX(정렬·검색·접기·렌더 페이지네이션)로 해결. 한도 없음.
- **Relationship Graph 보류** — "기능 추가 한계" 진단과 모순되는 기능 크리프. 관계 대시보드(v3 W4-1)·스파크라인 검증 후, 저장 15명+ 유저 실재 시 재검토.
- **Notification Layer 별도 문서 기각(통합)** — O2 딕셔너리에 "future push trigger" 열 추가로 갈음(person_saved·party_completed·report_purchased 등).

## 우선순위·순서
1. **지금(v3와 병행):** O2(문서)·O3(린트)·**Brand Bible 배포(완료 — lumi-brand-bible.md)**·O8·O9(문서) — 코드 충돌 없음.
2. **v3 완료 후:** O1(플래그·config) → O5(오프라인) → O4(a11y) → O6(파일럿) → O7.
3. **B7 직전:** W9 (네이밍 확정이 선행 조건).

## 발견 사항 기록란
- (비어 있음)

## 비목표
Mixpanel/Firebase RC/외부 SaaS · TS 도입 · 오프라인 퍼스트 재설계 · 런타임 콘텐츠 재노출 회피(불변 #3) · A/B 테스트 프레임워크(플래그 seam까지만 — 실험 러너는 수요 확인 후).
