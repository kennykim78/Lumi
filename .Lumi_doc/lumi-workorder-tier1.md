# LUMI — Tier 1 총괄 개선 작업지시서 (Claude Code 실행용)

> 작성: 2026-07-02 · 근거: [lumi-review-feedback-v1.md](lumi-review-feedback-v1.md) v1.3 §5 Tier 1 · 대상: 커밋 122318a 이후 코드베이스
> **이 문서는 실행 지시서다.** 전략·이유는 review-feedback 문서 참조. 여기서는 순서·범위·완료 판정만.

---

## 실행 전 계약 (모든 태스크 공통)

1. **불변 원칙 #0~#6 준수.** #0(신규): "이 기능이 '오늘 누구와 가장 잘 맞는지'라는 핵심 약속을 강화하는가." 기존 #1~#6은 lumi-plan-v2.md.
2. **엔진 수정 금지.** Tier 1 전체가 엔진 0수정으로 설계됨. engine/ 을 고치고 싶어지면 설계를 잘못 읽은 것 — 중단하고 보고.
3. 모든 신규 UI 문자열은 `t()` 키(ko+vi 동시 추가, vi는 `[VI-TODO]` 초벌 허용). 인라인 hex 금지(tokens.css 변수).
4. 태스크 1개 = 커밋 1개 이상. 각 태스크 완료 시 **lumi-qa 게이트 0 FAIL + 엔진 유닛테스트 전체 통과** 확인 후 다음 태스크.
5. **이번 스코프에서 하지 않는 것(비목표):** VN 법률 대응 구현 · MoMo/ZaloPay · vi 콘텐츠 집필 · 실 PG 개통 · RN/Zalo Mini App · CMS 어드민 UI · 네이밍 변경. 발견한 관련 TODO는 코드 주석이 아니라 이 문서 하단 "발견 사항"에 기록.

---

## 태스크 순서 (의존성 반영: 백엔드 → 클라 → 계측)

### T1. 폴링 서버 제어 `nextPollMs`
- **범위:** `api/room.php` get 응답에 `nextPollMs`(기본 2500) 필드 추가. `web/poller.js`(또는 roomClient)가 응답의 `nextPollMs`를 다음 폴링 간격으로 사용, 없으면 기존 2500 유지(하위호환).
- **서버 값 결정:** 상수로 시작하되 `config.local.php`에서 오버라이드 가능하게(긴급 감속 밸브). 멤버 수·방 수 기반 자동 조절은 이번 스코프 아님.
- **완료 판정:** 서버가 5000 반환 시 클라 폴링이 5초로 늦어지는 것을 수동 확인. 탭 숨김 정지/재개·라우트 이탈 stop 기존 동작 회귀 없음.

### T2. 레이트리밋 — `report.php create` + `room.php create/join`
- **범위:** MySQL 카운터 테이블(`rate_limits`: key, window_start, count) 기반 고정창 리밋. Redis 없음(Cafe24 공유호스팅) — DB로 충분.
- **정책(초기값, config로 조정 가능):** report.create: IP당 5/시간 · room.create: IP당 10/시간 · room.join: IP당 30/시간. 초과 시 429 + 균일 에러 봉투 `{error:"rate_limited"}`.
- **주의:** PDO prepared 유지, `FOR UPDATE` 카운터 증가(TOCTOU), 창 만료 lazy 정리. cors.php처럼 공통 include(`ratelimit.php`)로 작성해 3개 엔드포인트에서 재사용.
- **완료 판정:** sql/schema.sql 갱신 + 한도 초과 시 429 수동 확인 + 정상 요청 무영향. 클라는 429 수신 시 t() 키 기반 안내 토스트.

### T3. 콘텐츠 CMS v0 — 팩 버전 + 캐시 무효화 + 린트 훅
- **범위:**
  - 각 콘텐츠 팩 JSON에 `version` 필드(정수) 추가. `content.php` 응답에 포함.
  - 클라 콘텐츠 캐시(현행 캐시 구현 확인 후): 저장 시 version 기록, 서버 version 상이하면 재fetch. 서버 확인은 세션당 1회면 충분.
  - lumi-contract 콘텐츠 스키마 검사를 git pre-commit 훅(또는 npm script `content:lint`)으로 배선.
- **완료 판정:** 서버 JSON의 문구 1줄 + version 올리고 새 세션에서 즉시 반영 확인. 훅이 스키마 위반 커밋을 차단.

> **콘텐츠 연동:** T4·T5는 신규 콘텐츠 팩이 필요하다 — [lumi-content-plan-tier1.md](lumi-content-plan-tier1.md)의 A1(daily-people)·A2(델타 라인)·A3(헤더 카피)를 **같은 커밋 트레인**으로 집필·투입할 것. 빈 풀 배포 금지.

### T4. 지난 모임 히스토리 배선
- **범위:** 보드 리빌 시 localStorage(`lumi:history`)에 스냅샷 append: `{roomId, date, memberNicknames, topPairs(닉네임+점수), closeFriends여부}`. **생일·원시 id 저장 금지**(프라이버시 — 공유카드와 동일 원칙). 최대 20건 FIFO.
- 홈 "지난 모임" seam에 리스팅 + 상세 뷰(저장된 스냅샷 렌더, 서버 호출 없음 — 방은 TTL로 이미 소멸).
- **익일 훅:** 상세 뷰에 "오늘 다시 보면?" — 스냅샷 멤버 중 **저장된 사람과 매칭되는 경우에 한해** `generatePairwise(ctx=오늘 date)`로 오늘 점수 병기. 저장 안 된 멤버는 스냅샷 표시만(생일이 없으므로 재계산 불가 — 이것이 의도).
- **완료 판정:** 파티 1회 후 홈에 기록 노출, 다음날(또는 date 모킹) 재방문 시 오늘 점수 병기. villain 카드는 히스토리에 저장하지 않음.

### T5. 홈 상태 기계 + "오늘의 사람" (★ 이번 개정의 핵심)
- **범위:** `web/app.js` S1 홈 분기:
  - 저장 0~1명: 현행 유지(상황 카드 첫 블록).
  - 저장 2명+: **"오늘의 사람" 모듈을 첫 블록으로** — 저장 인원 전원에 대해 `generatePairwise(나, 상대, ctx=오늘 date)` 루프 → 점수순 리스트(닉네임·★밴드·한 줄). 상황 카드는 아래로 이동.
- **카피 규칙:** 부정 프레임 금지("조심해야 할 사람" 류 키 생성 금지). 낮은 점수는 중립 표현. 모든 문구 t() 키.
- **성능:** N명 루프는 메모(기존 메모 패턴 재사용, key=`daily-people:date:sortedIds`).
- **완료 판정:** 저장 2명+ 계정에서 첫 블록이 사람 리스트, 결정론(새로고침 동일), 저장 0명 회귀 없음. 불변 #5 유지(홈에 입력 폼 추가 금지).

### T6. GA4 — 실 측정 ID + 퍼널 + 북극성 계측
- **범위:**
  - `G-PLACEHOLDER` → 실 측정 ID(빌드/config 주입, 코드 하드코딩 금지). **ID가 없으면 여기서 멈추고 사용자에게 요청.**
  - 신규 이벤트: `party_to_save`(파티 후 저장 발생), `save_to_return`(저장 보유자의 익일+ 재방문), `history_view`.
  - **`saved_count` GA4 사용자 속성** — 세션 시작 시 localStorage 저장 인원 수를 버킷(0/1/2-3/4-7/8-15/16+)으로 설정. 북극성 KPI의 유일한 계측 지점.
- **완료 판정:** GA4 DebugView에서 전 이벤트+사용자 속성 발화 확인.

### T7. PWA — manifest 즉시 · 프롬프트는 조건부
- **범위:** `manifest.json`(이름·아이콘·standalone·theme color=tokens 기반) + 서비스워커는 **최소**(오프라인 캐시 야심 금지 — 콘텐츠 OTA(T3)와 충돌 위험, 정적 셸만). 방문 카운터(localStorage) 3회 이상 && `beforeinstallprompt` 수신 시에만 설치 배너(t() 키, 닫으면 14일 스누즈).
- **완료 판정:** Lighthouse PWA 설치 가능 판정, 첫 방문엔 배너 없음, 3회째 노출.

---

## 최종 검증 (전 태스크 후)

1. lumi-qa 0 FAIL · 엔진 유닛테스트 전체 통과 · lumi-contract 신규 위반 0.
2. 핵심 루프 수동 E2E: 방 생성→join→보드→공유→저장 제안→홈 "오늘의 사람"→지난 모임.
3. i18n 패리티: ko/vi 키 수 일치(신규 키 포함).
4. 회귀 확인: apiBase 빈값 상대경로 동작, 429/nextPollMs 미지원 구서버 응답에도 클라 무오류.

## 발견 사항 기록란
작업 중 발견한 스코프 밖 이슈는 여기 append (코드에 TODO 주석 남기지 말 것):
- **[T2 · 테이블명 변경 불가피]** 지시서는 리밋 테이블명을 `rate_limits`로 명시했으나, 실배포가 edurun과 **동일 Cafe24 계정의 공유 MariaDB(`<db-name>`)** 를 쓰고 그 DB에 edurun 소유 `rate_limits`·`ip_rate_limits` 가 이미 존재함(2026-07-02 SHOW TABLES 확인). `CREATE TABLE IF NOT EXISTS rate_limits` 는 edurun 스키마와 충돌/오작동. → Lumi 리밋 테이블을 **`lumi_rate_limits`** 로 네임스페이스하여 T2 구현(공존 안전). 향후 신규 Lumi 테이블은 모두 공유 DB 충돌 여부 확인 필요.
- **[T1 참고]** 폴링 감속 밸브(`poll_ms`)는 `config.local.php` 로 오버라이드 — `config.local.example.php` 에 노출 완료.
- **[T7 · 아이콘 자산 갭]** manifest 아이콘을 SVG(`public/assets/icon.svg`, any maskable)로 제공. Lighthouse "installable" 엄격 판정은 192px·512px **PNG**를 요구할 수 있음 — 실아이콘(PNG 2종) 추가 시 완전 통과. 현재 SVG 로도 Chromium 설치 다수 케이스 동작. theme-color 는 인라인 hex 금지라 HTML meta 대신 web/pwa.js 가 `--color-primary` 토큰 값을 런타임 주입.
- **[T6 · 완료 2026-07-03 · 커밋 d5b04ff]** GA4 실 측정 ID `G-3KF4PRCDJH` 수령·배선. **설계 결정:** GA4 측정 ID는 공개값(모든 페이지 네트워크 노출)이라 비밀 아님 → apiBase 와 동일 config seam(`window.LUMI_CONFIG.gaId`) 채택. index.html/join.html 이 런타임에 gtag 동적 적재(코드에 ID 리터럴 0=하드코딩 금지 충족), `vercel.json` buildCommand 가 gaId 주입(env `LUMI_GA_ID` 오버라이드, 기본 `G-3KF4PRCDJH`). 미설정(로컬/프리뷰)→GA 미적재→analytics.js 무음(회귀 0). 이벤트 party_to_save(파티→저장 북극성 퍼널)·save_to_return(저장 보유자 익일+ 재방문)·history_view 정의+실배선. saved_count 사용자 속성(버킷 0/1/2-3/4-7/8-15/16+, session_start 선행). **라이브 검증:** 브라우저 E2E 에서 gtag.js 적재 + config/session_start/user_properties{saved_count:"0"} 발화 + `/g/collect` 비콘 Google 도달, 콘솔 에러 0. qa-verifier 6/6 verified, node --test 109 pass, lumi-qa 0 FAIL. **→ Tier 1(T1~T7) 전 태스크 완료.**
- **[T2 · 보안 감사 결과]** security-auditor 감사: HIGH 1 + LOW 3. **F1(HIGH, 수정 완료)** XFF 좌측 신뢰 우회 → 우측(신뢰 프록시 hop) 사용 + `filter_var` 검증 + REMOTE_ADDR 폴백으로 수정. **F2(LOW, 수정 완료)** room_create 리밋을 입력검증 뒤로 이동. **잔여(미수정, 기록):** F3 — 초과 요청도 429 전 upsert 1회 수행(고정창 DB 리밋 본질상 부하 차단이 아니라 카운팅; F1 수정으로 키 회전 불가해져 테이블 성장은 실 IP당 1행/창으로 유계, 5% lazy 정리로 충분 판단). F4 — 공유 NAT(사무실/캐리어 CGNAT) 오탐 가능(report 5/h·room 10/h). 값은 `config.local.php ratelimit` 로 튜닝 가능 — 실사용 지표 보고 조정. **스코프 밖 후속:** `api/save.php`(사람 저장)에 리밋 없음 → 익명 쓰기 남용 표면, 별도 티켓.

## Tier 2 예고 (이번에 착수 금지)
네이밍 게이트 · 관계 우선 카피 전면 교체 · 법적 페이지 · mock 본문 E2E · 13+/옵트아웃 · PHP CI + Playwright. → 별도 지시서로.
