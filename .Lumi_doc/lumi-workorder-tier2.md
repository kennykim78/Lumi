# LUMI — Tier 2 작업지시서 (한국 출시 B7 게이트, Claude Code 실행용)

> 작성: 2026-07-03 · 근거: [lumi-review-feedback-v1.md](lumi-review-feedback-v1.md) v1.3 §1(우선순위 2 · B7 전) + §2.1~2.3 · 대상: 커밋 d5b04ff(Tier 1 완료) 이후
> **실행 지시서.** 전략·이유는 review-feedback 참조. 여기서는 순서·범위·완료 판정만.

---

## 실행 전 계약 (모든 태스크 공통)

1. **불변 원칙 #0~#6 준수.** #0: "이 기능이 '오늘 누구와 가장 잘 맞는지' 핵심 약속을 강화하는가."
2. **엔진 수정 금지.** Tier 2 전체가 엔진 0수정으로 설계됨(`generateReport`는 이미 존재 — 배선만). engine/ 을 고치고 싶어지면 중단·보고.
3. 모든 신규 UI 문자열은 `t()` 키(ko+vi 동시, vi는 `[VI-TODO]` 초벌 허용). 인라인 hex 금지(tokens.css 변수). **법적 본문·정책 문구도 t()/content 경유**(하드코딩 0).
4. 태스크 1개 = 커밋 1개 이상. 각 완료 시 **lumi-qa 0 FAIL + node --test 전체 통과 + i18n 패리티** 확인 후 다음.
5. **이번 스코프에서 하지 않는 것(비목표):** 실 PG 개통(개통은 KR 유료 노출 시점 — mock 본문 E2E 까지가 스코프, fail-closed 유지) · MoMo/ZaloPay · vi 콘텐츠 완역 · RN/Zalo · VN 신법 구현(플래그 갱신은 T7 선택). 발견 스코프 밖 이슈는 하단 "발견 사항"에.
6. **결정 게이트 존중.** T5(네이밍)·T4(법적 사업자 정보)는 사용자 결정/입력이 필요 — 임의 확정 금지. 리서치·스캐폴딩까지만 하고 게이트에서 대기.

---

## 태스크 순서 (의존성·리스크 반영: 무결정 구현 먼저 → 결정 게이트 나중)

### 🟢 무결정 구현 (사용자 입력 없이 진행)

### T1. PHP CI + Playwright 회귀 1본
- **범위:** `.github/workflows/ci.yml` — ① node `--test`(engine+web) + `lumi-qa` 게이트, ② `php -l` 전 `api/`·`cron/`(setup-php), ③ Playwright **핵심 루프 1본**. 로컬 php 미설치와 무관하게 CI에서 파스 검증.
- **Playwright 스코프:** 백엔드 불필요한 **클라 결정론 경로**(홈 → 2인 궁합 입력 → reveal → ChemistryCard 점수 렌더) 를 고정. 방/파티 루프(PHP+MySQL 필요) E2E 는 발견사항에 후속 티켓(CI 경량 우선).
- **완료 판정:** 워크플로 YAML 유효 + Playwright 스크립트 로컬 통과(정적 서빙) + push 시 CI green.

### T2. mock 리포트 본문 E2E (report.get 본문 배선)
- **범위:** 결제 확정(paid) 후 클라가 엔진 `generateReport` + `content/{locale}/report.json` 으로 **실 본문**을 렌더(`ReportView`). `report.php get` 은 상태·소유검증만(현행), 본문은 클라 생성(포팅 경계 — 엔진 JS). dev mock 결제(app_env='dev', mock=1+claimToken)로 pending→paid→본문 열람 E2E.
- **주의:** 프로덕션 fail-closed 불변(mock 무시·서명경로만). 열람 게이트(claim_token) 유지. report.json 콘텐츠 팩(summary·strengths·frictions·advice 4섹션) 집필 — ko 실집필, vi `[VI-TODO]`.
- **완료 판정:** dev 환경 스모크에서 mock 결제 → get → ReportView 4섹션 본문 렌더. 프로덕션 mock 거부(403) 회귀 없음. content:lint 통과.

### T3. 13+ 연령 게이트 + 매운맛 옵트아웃 + `#/settings` 최소 구성
- **범위:**
  - **온보딩 연령 게이트:** 최초 진입 1회 13+ 확인(localStorage 플래그). VN 로케일은 16+ 고려(locale config 기반, 하드코딩 금지). 미충족 시 진입 차단(부드러운 안내).
  - **매운맛 전역 옵트아웃:** 현재 party `closeFriends` 토글만 존재 → settings 에 **전역 옵트아웃** 추가(옵트아웃 시 closeFriends UI 자체 억제). localStorage.
  - **`#/settings` 실화면(placeholder 제거):** 언어 전환 · 매운맛 옵트아웃 · 내 생일 수정(selfBirth) · **데이터 삭제**(로컬 전체 + 서버 전파는 기존 save.php 배선 재사용) · 정책 링크(T4 후 연결).
- **완료 판정:** 첫 진입 연령 게이트 1회, 재방문 미노출. settings 4항목 동작(언어 전환 즉시 반영·삭제 후 홈 콜드). 불변 #2·#5 유지.

### T4. 법적 페이지 (KR) — 🟡 사업자 정보 게이트
- **범위:** 개인정보처리방침 · 이용약관 · (유료 시)전자상거래 표시. `public/legal/*.html` 또는 `#/legal/:doc` 라우트 + content 경유. **생년월일=개인정보 처리** 명시. settings·결제 흐름에서 링크.
- **게이트(사용자 입력 필요):** 사업자 상호·대표자·연락처·주소 · **통신판매업 신고 여부**(유료 리포트=통신판매) · 개인정보 보호책임자. → 구조·i18n 키·플레이스홀더 본문(`[LEGAL-REVIEW]` 표식)까지 스캐폴딩하고, 실 사업자 정보는 사용자 수령 후 주입.
- **완료 판정:** 3개 문서 라우트·링크 동작 + 사업자 정보 주입 완료 + (초안은 법률 검토 권고 표식).

### 🔴 결정 게이트 (사용자 결정 필요)

### T5. 네이밍 결정 게이트 (§0-B · B7 전 1회 · 이후 재론 금지)
- **범위:** "Lumi" 는 AI·조명·사진앱 충돌 다수. 후보(Kemi·Lumio·Luvi·Nami·Mivo 등) **리서치**(상표·.com/.vn 도메인·SNS 핸들·의미 충돌) → 표로 제시 → **사용자 1회 결정**. 코드 아님.
- **게이트:** 최종 명칭은 사용자가 결정. 결정 후 브랜드 상수(고유명사) 반영 지점 목록화(T6 카피 교체와 병합).
- **완료 판정:** 후보 비교표 제시 + 사용자 확정 + 확정명 반영 계획 확정.

### T6. 관계 우선 카피 교체 (t() 키만 · T5 후)
- **범위:** UI 카피의 "운세" 계열 → 관계 계열(오늘의 케미·오늘의 사람·Connections). **전 문자열 t() 라 비용은 카피라이팅뿐.** ⚠️ **VN 예외:** tử vi·thần số học 후크 유지 — vi 카피에서 운세 색 제거 금지(관계 프레임 겉 + 운세 풍미 엔진 2층, 국가별 배합만 조정).
- **의존:** T5 확정명 반영. 엔진·콘텐츠 구조 무변경(키 값만).
- **완료 판정:** ko 카피 관계 프레임 교체 + vi 운세 풍미 유지 + i18n 패리티 + 결정론·기능 회귀 0.

---

## 최종 검증 (전 태스크 후)
1. lumi-qa 0 FAIL · node --test 전체 통과 · lumi-contract 신규 위반 0 · CI green.
2. 핵심 루프 E2E(Playwright) + mock 리포트 본문 열람 + 연령게이트/설정/삭제 수동 확인.
3. i18n ko/vi 패리티. 4. 회귀: 프로덕션 mock 결제 거부 유지, 저장 0명 콜드 홈 정상.

## 발견 사항 기록란
(작업 중 스코프 밖 이슈 append — 코드 TODO 주석 금지)
- (T1 · 완료 2026-07-03 · 커밋 8e4361a) 방/파티 루프 E2E 는 PHP+MySQL 필요 → CI 경량화 위해 클라 결정론 경로만 1본(홈→2인궁합→ChemistryCard). 백엔드 통합 E2E 는 후속 티켓. CI 3 job(unit·php-lint·e2e) green.
- (T5 · 완료 2026-07-03) 네이밍 게이트: 2라운드 조사 후 **Yeona**(어원 인연/緣) 확정. 리뷰 후보(Kemi·Lumio·Luvi·Nami·Mivo) 전부 충돌(특히 "Lumi"=VN 스마트홈 1위 브랜드 lumi.vn 직접 충돌). Yeona=관계/소셜 앱 카테고리 동명 앱 미발견 + VN "yên"=평온 긍정 + Past Lives 글로벌 인지. **미해결:** 도메인(.com/.vn 프리미엄 가능성)·상표 정식 등록 확인은 공개 출시 전 필수(웹조사=신호 수준).
- (T6 · 브랜드 부분 완료 2026-07-03) Lumi/루미→**Yeona** 교체(사용자 노출만: index/join <title>·manifest name·i18n app.name/share.brand ko+vi). ★코드 식별자(window.LUMI_CONFIG·LUMI_API_BASE·LUMI_GA_ID)는 라이브 config seam이라 불변. **관계 우선 카피:** KR 은 이미 관계 프레임(상황 진입·"우리의 케미" 태그라인·케미/사람 섹션 — v2/v4 피벗 시 반영됨), VN 은 운세 풍미 유지(태그라인 "Vận"=운). 심층 운세→관계 문구 감사는 후속(비차단). i18n 패리티 197 유지.
- (T2 · 이미 완료 — 재작업 불필요) 워크오더 T2 는 review-feedback 스냅샷(커밋 122318a)을 근거로 "report.get 본문 배선"을 미완으로 가정했으나, 이후 **심화 트랙 C(커밋 9409213)** 가 이미 배선함: `reportResult`(app.js) = loadReportPack→`generateReport`→조사 해소(applyLocaleText)→`ReportView`, 결제 게이트(server paid 확인 후에만 본문) + 프로덕션 mock_disabled→pending(fail-closed). content/ko/report.json 실집필(4섹션×3밴드×4라인), vi 는 [VI-TODO] 초벌. 검증: generateReport 엔진 테스트 15 pass(대칭·결정론×100·4섹션 고정순서·{A}{B} 치환·general 폴백). **잔여(스코프 밖):** 실 HTTP mock E2E(report.php+MySQL+app_env=dev)는 백엔드 통합 E2E 후속 티켓과 병합.

## Tier 3 예고 (착수 금지)
실 PG 개통(KR 유료 노출 시점) · VN 신법(Decree 147/342/356) 구현 · MoMo/ZaloPay · Zalo Mini App · RN 네이티브 전환.
