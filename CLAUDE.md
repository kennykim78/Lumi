# LUMI (루미)

**"운세를 엔진으로 쓰는 관계 엔터테인먼트 플랫폼(Relationship Experience Platform)."** Forest·Finch·MUJI·Apple 감성의 매일 열고 싶은 라이프스타일 앱. 결정론 운세 엔진(오행 상생상극·간지) 위에 관계(2인 궁합·N:N 케미 보드) 엔터테인먼트를 얹는다. 한국=QA·안정화, 베트남=첫 성장 시장. **국가 레이어(Country Layer)를 처음부터** 깔아 베트남 확장을 콘텐츠 교체 수준으로. 1인 개발, 목표는 MVP가 아니라 **MLP**(코어 완성도).

## ★ 스택 결정 (확정): 웹 먼저(Cafe24 PHP) → 네이티브 나중

- **Phase 0/1 = Cafe24 PHP 웹앱**으로 빠르게 검증(제로 인스톨 = 파티 바이럴 최적). 리텐션·수익화 단계에서 **React Native 네이티브 추가**.
- **엔진은 PHP가 아니라 JS로 작성** → 브라우저 실행, 나중에 RN으로 **그대로 포팅**. **PHP(`api/`)는 방·저장·콘텐츠 서빙만 하는 얇은 백엔드.**
- **파티 멀티플레이어: Firestore 아님 → PHP REST + 2~3초 폴링**(Cafe24 WebSocket 미지원). 방 TTL은 cron/lazy cleanup.
- **광고: 검증기엔 생략**(또는 AdSense). 공유율·저장률이 핵심 KPI. 유료 = 관계 리포트(Cafe24 PG). AdMob은 네이티브 단계.
- **마이그레이션 경계:** 네이티브 전환 시 `engine/`·`content/`·`i18n/`·`api/`를 **그대로 재사용**, `web/`만 RN UI로 교체. 추가되는 건 푸시·AdMob·스토어 래핑뿐.

- **아키텍처·시장 전략(상위):** `.Lumi_doc/lumi-architecture-v4.md`
- **구현 착수 단일 진실원(현행):** `.Lumi_doc/lumi-plan-v2.md` — 웹 우선·B0~B8·마이그레이션 경계. **이 문서가 v1을 대체.**
- **디자인 단일 진실원:** `.Lumi_doc/design.md` — 모든 색/타입/간격/컴포넌트 토큰. **모든 UI 작업은 여기에만.** 토큰은 `public/assets`(CSS 변수/토큰 모듈)에 정의하고 전 UI가 참조(인라인 hex 금지). 국가 리스킨은 `locale/{country}` theme.
- 참고: `.Lumi_doc/lumi-plan-v1.md`·`fortune-app-spec.md`·`lumi-direction-v3-relationship.md`·경쟁조사.

## 불변 원칙 6가지 (모든 커밋에서 위반 금지)

1. **엔진은 국가·로케일 무관 + 포터블 JS.** 콘텐츠 텍스트·PHP 의존성·DOM을 엔진(`engine/`)에 넣지 않는다. 구조(domain/band/persona/element/relation)만. (RN 무손실 포팅 전제)
2. **UI 텍스트 하드코딩 0.** 모든 노출 문자열은 `t()` 키 또는 콘텐츠 팩(`content/{locale}/*.json`) 경유.
3. **결정론 시드.** 데일리 = `hashSeed(birth:date)`(생일 기반·오행 상생상극 가중; 생일 없으면 anonId 폴백), 궁합 = `hashSeed(정렬페어:ctx)`(ctx=roomId 또는 date, 정렬로 대칭). 생성 1회 후 캐시. **상황(situation) 축 = optional salt(`seed.withSituation(ctx, situation)` → `ctx:sit:<situation>`): 상황 부재/neutral이면 시드 문자열이 레거시와 바이트 동일(freeze 보존·북마크 진입 동결), 명명 상황이면 salt로 종합점수·전 도메인·내용까지 완전 분기 + 상황→도메인 가중(SITUATION_WEIGHT). 결정론은 (birth·date·situation) 튜플 단위로 유지. 웹 캐시키에 situation 필수 포함.**
4. **상황(감정)으로 진입.** 첫 화면은 기능 메뉴가 아니라 상황 카드(😊심심 🤝친목 🍺모임 ❤️소개팅 💼회사). 단골 빠른 재진입 병행.
5. **사람 저장은 결과지 시작이 아니다.** 선입력 강요 금지 — 공유·사용의 부산물로 누적.
6. **러버블 코어 우선.** 케미 보드 루프(B3) 하나를 끝까지 완성·검증한 뒤 확장. 코어 검증 전 유료 리포트·네트워크 풀빌드 금지. (Phase 0 콘텐츠 검증은 빌드와 병렬.)

## 스택 / 제약

- **클라이언트(웹, Phase 0/1):** HTML/CSS/**Vanilla JS**(경량) — `public/`(document root)·`web/`(클라 JS 모듈). 무설치 합류 `public/join.html`.
- **엔진:** **포터블 JS**(`engine/*.js`) — 브라우저 실행, 국가·로케일·플랫폼 무관. 데일리·궁합·보드는 **클라이언트에서 계산**(백엔드 불필요).
- **백엔드:** **Cafe24 PHP + MySQL**(`api/`) — 얇게: `room.php`(방 create·join·get 폴링)·`save.php`(사람·히스토리)·`report.php`(유료 리포트·PG)·`content.php`(콘텐츠 JSON 서빙)·`db.php`. `cron/cleanup.php`(방 TTL). 스키마 `sql/schema.sql`.
- **방(멀티):** PHP REST + **2~3초 폴링**(WebSocket 미지원). TTL cron/lazy.
- **i18n:** 키 기반 `i18n/{ko,vi}.json` + `content/{locale}` 도메인 분리. **country/language를 처음부터**(콘텐츠 로케일 ≠ 분석/규제/달력 라우팅).
- **분석:** Firebase Web / **GA4** 이벤트(공유율·저장률 최우선). **광고: 검증기엔 생략.**
- **네이티브(나중):** React Native + Expo, 동일 엔진 JS 포팅, expo-notifications·AdMob·인앱결제 추가.
- ⚠️ Cafe24: WebSocket·cron 제약·트래픽 한계 → 검증엔 무관, 베트남 성장기엔 이전/CDN 검토.
- **배포 docroot = repo 루트**(public/만 분리 ❌). web/·engine/·i18n/·content/ 가 같은 docroot 아래 정적 서빙돼야 클라 fetch가 동작. 진입 `/`→`/public/index.html`(루트 `index.php` 리다이렉트). 클라 경로는 `import.meta.url` 기준 해석(문서 깊이 무관). (B1 qa gap#1)
- **법적/정책:** 타깃 13세+ · 익명·무로그인(VN PDPL 강제로그인 금지) · 방 TTL 정리. **제3자(저장된 사람) 데이터 최소화·결과 비공개 기본·당사자 노출 금지.** 매운맛 카드 친한친구 모드 한정·민감속성 금지·옵트아웃. VN: Decree 342/356·띠 현지화(KR 토끼/VN 고양이).

## 폴더 구조 (웹 우선 — `lumi-plan-v2.md` §1.3)

```
public/   웹 프론트(Cafe24 document root): index.html · join.html(무설치 합류) · assets/(css·img·design.md 토큰)
web/      클라이언트 JS 모듈: app.js(라우팅·화면) · ui/(SituationCard·ChemistryCard·BoardCard·ShareCard…) · i18nClient.js
engine/   ★ 포터블 JS(웹→RN 동일)·국가무관: seed·element·zodiac·fortune·relationship·board·types.d.ts
api/      ★ PHP 얇은 백엔드: room·save·report·content·db.php
content/  ★ 로케일별 네이티브 집필: ko/·vi/ {fortune,relationship,party,chemistry,actions,lucky,push}.json
i18n/     UI 문자열 키: ko.json·vi.json      locale/  zodiac·calendar·theme·config (country별)
cron/cleanup.php (방 TTL)    sql/schema.sql (rooms·members·saved_people·reports)
```
> 네이티브 전환 시 `engine/`·`content/`·`i18n/`·`api/` 그대로 재사용, `web/`만 RN UI로 교체.

## 구현 순서 (웹 우선·러버블 코어 우선 — `lumi-plan-v2.md` §9)

B0(병렬·비개발: 케미카드 SNS 검증) · **B1 스캐폴딩**(Cafe24 PHP+MySQL+웹 스켈레톤+engine JS 모듈+i18n/content 도메인 분리+country/language+GA4+방 TTL) · **B2 엔진**(JS, 더미 팩 유닛테스트, UI와 병렬) · **B3 ★러버블 코어: 케미 보드 루프**(2인 궁합+파티 api/room 폴링+무설치 web join+보드+공유카드, 실제 모임 QA) · B4 솔로+상황 진입 · B5 분석 계측+결제 골격 · B6 사람(결과 누적)+디자인 폴리시 · B7 Stage2 한국 공개 · B8 Stage3 베트남(엔진 0수정) · **마이그레이션 경계: 네이티브 전환**.

## 하네스: Lumi 빌드/검증 팀

**목표:** 기획(`lumi-plan-v2.md`·`lumi-architecture-v4.md`) + 디자인(`design.md`)에 맞춰 구현하고, 모든 "done"을 실제 빌드/테스트 증거로 적대적으로 입증한다. **불변 6원칙**을 모든 변경에서 강제한다.

**트리거:** Lumi의 기능 구현·수정·리팩터·화면 디자인·출시 작업, "다시/재실행/업데이트/보완/이번엔 엔진만" 등 후속 요청 시 **`lumi-build`** 스킬을 사용하라. 단순 질문·단일 자명 편집·읽기 전용 조회는 직접 응답 가능.

**BMAD = 기획 전용** (`docs/bmad/`): PRD/아키텍처/에픽·스토리는 `bmad-*` 스킬로. 구현·QA 게이트는 이 하네스가 담당(BMAD `bmad-dev-story`/`bmad-quick-dev`로 코딩 금지).

**파이프라인:** idea → `superpowers:brainstorming` → BMAD plan(`docs/bmad/`) → 스토리별 구현(`lumi-build`) → 완료 전 검증.

**변경 이력:**
| 날짜 | 변경 내용 | 대상 | 사유 |
|------|----------|------|------|
| 2026-06-30 | 기반 셋업 (BMAD bmm + Playwright MCP + edit-guard + CLAUDE.md) | 전체 | edurun 하네스 패턴 이식 |
| 2026-06-30 | 하네스 초기 구성 — 에이전트 6 + lumi-* 스킬 7 | `.claude/` | 하네스 이식 |
| 2026-06-30 | v2/v4 피벗 정렬 (데일리→관계 플랫폼, 불변 3→6) | `CLAUDE.md` | 기획 v2/v4 진화 |
| 2026-06-30 | **웹-우선 PHP 스택 확정 정렬** — RN+Expo+Firestore → Cafe24 PHP+MySQL 웹 우선, 포터블 JS 엔진, Firestore→PHP REST 폴링, 폴더 재구성(public/web/engine/api/content/i18n/locale/cron/sql), 광고 검증기 생략. backend-engineer(PHP) 추가 | `CLAUDE.md`·`.claude/agents/*`·edit-guard·lumi-* | lumi-plan-v2 스택 결정 확정 |
| 2026-07-03 | **P0 운세 엔진 수정** — 솔로 데일리 시드 `userId:date`→`birth:date`(생일 실반영) + `generateDaily` 오행 상생상극 가중(REL_WEIGHT) 배선 + `dayElement(date)` 추가 + 생년월일 검증(min/max·isValid, 미래 차단). 불변 #3 데일리 시드 계약 갱신 | `engine/*`·`web/*`·`i18n/*` | 생일이 운세를 안 바꾸던 결함(솔로 운세 오행 미사용) 수정 |
| 2026-07-04 | **P1 관계 엔진 다축화** — 궁합 오행 1축→R1 띠합·R2 오행방향·R3 사주합·R4 별자리원소·R5 관계타로 5축 + 3층 출력(점수·7등급 tier7·근거). 기존 `generatePairwise`/`generateReport` 산식·시드 **동결**, 별도 스트림(relaxes:/reltarot:) 가산. `content/{ko,vi}/relation-axes.json` + renderCouple 축 섹션. 불변 무변경(순수 가산) | `engine/*`(relationAxes·zodiacHarmony 신규, element·starsign·tarot·score 증축)·`content/*`·`web/*`·`i18n/*`·`api/content.php` | 개인 운세 6축인데 궁합 1축이던 정체성 격차 해소(경쟁 리서치 §3) |
| 2026-07-04 | **P2 상황 레시피 + 보드 배지·역할** — (A)보드 bestMatch 근거 배지(reasons zodiac·element, 순수·rng미소비) + 역할 카드 moodMaker·breaker(villain 뒤 append, 기존 7카드 동결) (B)renderToday 심심≠회사 섹션 순서·workTip, renderCouple 친목≠소개팅 축 순서. lumi-contract KINDS SSOT += moodMaker·breaker | `engine/board.js`·`types.d.ts`·`content/*/chemistry.json`·`web/*`·`i18n/*`·`lumi-contract` | "심심=회사 같은 형태(카테고리 특성 없음)" 사용자 지적 해소(재설계 §2.2·§3.4) |
| 2026-07-04 | **P3 바이럴 루프 강화** — (F1)소환 카드: `engine/summon.js` `bestChemistryType`(육합 파트너 띠 + 나를 생하는 오행, 순수·rng0) → 공유카드 headline/sub 주입(방QR 동반)·친목 couple teaser (F2)2인 소프트 상호 잠금: renderCouple "혼자 시작"→본인만 방생성·반쪽결과 즉시(페이월 아님)→폴링 상대 합류시 풀버전 해금(익명 폴백 유지, 재진입 poller 누수 가드) (F3)페어 랭킹: `board.ranking` 노출(기존 sorted 재사용·rng0)→boardView 리더보드(모임 한정). 기존 산식·시드·KINDS SSOT·`api/` **무변경**(순수 가산) | `engine/`(summon 신규·board·element·zodiacHarmony·types.d.ts)·`web/*`(share·app·boardView·join)·`i18n/*` | 심장(궁합·케미) 완성 후 바이럴 루프 강화 — 공유율 KPI 직결(재설계 §7 P3·§2.2·§3.4) |
| 2026-07-04 | **P4 BM 확정 반영** — (A)리포트 가격 `REPORT_PRICE_KRW` 3900→**4900원**(서버 authoritative SSOT 1줄, 클라 amount 미신뢰) (B)`generateReport` 4섹션 **동결**(freeze 테스트) 위에 **R근거 `reasons` 순수 가산** — R1~R5 축(P1 relationAxes)별 2~4문장 심층 산문("왜 이 등급인지"+국면), 제3 격리 시드 `reportaxes:`. 순환 절단 위해 `fillTemplate`→`engine/template.js` 분리 + `relationAxisKeys`(키 전용) export. content/{ko,vi}/report.json `reasons` 풀(22키)·`_versions.json` report 2 범프. lumi-qa 6 PASS·162 test·i18n 287 parity | `api/report.php`·`engine/`(template 신규·relationAxes·relationship·types)·`content/*/report.json`·`content/*/_versions.json`·`web/ui/ReportView.js`·`web/app.js`·`i18n/*` | "결과 무료·깊이 과금" BM 확정 반영(재설계 §6.3·§7 P4). **⚠️ 부채(사용자 수용): 리포트 본문=클라 계산 + report.json 공개 서빙(content.php) → 유료 reasons 페이월 서버 미강제. 현 웹 검증기 단계는 공유율 KPI 우선(불변 #6·§6.3), 서버 강제는 네이티브/성장 단계로 연기.** |
| 2026-07-05 | **P5 L1 생시(시주) 수집 + 4주 사주** — (A)`sajuProfile(birth, hour?)` 시주 가산: 생시 부재→3주 **바이트 동일(freeze)**, 0..23→시주(五鼠遁 `HOUR_STEM_BASE`·시지 `((h+1)>>1)%12`) 더해 4주(counts 6→8). `Person.birthHour?` optional·`personFromRaw` 통과·R3(relationAxes)에 생시 전달. **데일리/궁합/보드 시드 전면 동결**(birth에 병합 금지·별도 필드, generateDaily 미참조), self 생시 present 시에도 star/tarot rand 소비 불변(saju 축만 정밀화). (B)생시=**로컬 전용**(`identity.js lumi:selfBirthHour`, 서버 미전송)·BirthInput `showHour`(기본off)·솔로 사주카드 3주↔4주+인라인 프롬프트·설정 편집·리포트 self 스레딩(`withSelfHour`=self birth 일치 시만). **성별=완전 defer**(엔진 소비처 0·PDPL 데드속성 회피). `api/`·content 팩 **무변경**. 175 test(freeze append-only)·QA 엔진9/9·프론트9/9·i18n 294·브라우저 렌더 GREEN(3주합6↔4주합8·모름1급) | `engine/`(saju·person·relationAxes·types + relationAxes.hour.test 신규)·`web/*`(identity·BirthInput·app)·`i18n/*` | L1 단계적 수집(재설계 §5.2·§7 P5) — 심화 결과의 대가로 생시 자발 제공(불변 #5 확장). **부채: 야자시/절기 근사(Tier3 유지)·성별→대운 미배선·제3자 생시 미수집(양측 4주 리포트는 별도 P)** |
| 2026-07-05 | **P6 N1 수비학 + L2 이름(선택)** — **2계층 분리**(불변 #1): `engine/numerology.js`(순수·digit 배열만·이름 문자열 미진입·rng0) `lifePathNumber`(생일 자릿수 합산 1-9·11·22, 마스터넘버 11/22 유지·33→6)·`nameNumbers(all,vowels)` + `locale/{vi,ko}/nameMap.js`(이름→digit, particles.js 선례) — VN 라틴 피타고라스+NFD 성조제거(`Nguyễn≡Nguyen`)·`supportsName=true`, **KR 스텁 `supportsName=false`**(자모표준 부재→주도수만). 이름=**PII 로컬 전용**(`identity.js lumi:selfName`, 서버 미전송·엔진 미진입·제3자 미수집), skip 1급(재프롬프트 억제). 솔로 today 허브 `numerologySection`(생명수 칩·마스터 배지·이름 푸터는 supportsName만). **데일리/궁합/보드 시드 무접촉**(seed.js 미접촉·189 test 회귀0). `content/{vi,ko}/numerology.json`+`_versions` 범프·`content.php` 화이트리스트. QA 엔진 치명4 PASS·프론트9/9·i18n 303·브라우저 렌더 GREEN(ko 생명수11 마스터·vi 이름수 영혼8/사명5·성조정규화) | `engine/`(numerology 신규·types)·`locale/{vi,ko}/nameMap`(신규)·`web/*`(numerology 신규·app·identity·contentClient)·`content/*/numerology.json`(신규)·`api/content.php`·`i18n/*` | N1 수비학 = ★VN Thần số học 붐 필수·KR 라이트(재설계 §4 N1·§7 P6·§5.2 L2). **스코프 제외: 이름궁합(2인=제3자 PII)·수비학→리포트 스레딩·성별. 부채: KR 이름수 미노출(B8 자모표 승격 여지)** |
| 2026-07-05 | **P7 💭 "그 사람, 궁금해"(일방향 관계 카드)** — 상대 참여 없이 보는 관계운. **신규 엔진 0**(전부 재사용): `generatePairwise(self,target,date)`·`relationAxes`·`relationAxesSection`·`daily-people.json`(흐름+다가가는 법 2픽, salt `:approach`)·`grade.default[tier7]`. 진입=**서브 진입**(6번째 카테고리 신설 아님·불변 #4 유지·§2.3 권장): renderToday(bored) 하단·PersonCard "오늘의 흐름" 액션(`?p=<id>`)→`#/curious`. self 게이트(인라인 생일·강요0)·타깃 선택(저장된 사람/즉석 BirthInput·저장0명도 진행). **프라이버시(일방향)**: room.php/report.php/신규 POST **호출 0**·방 생성 0·폴링 0→상대 무통지, 공유 버튼 없음(당사자 노출 금지), 타깃 생일/내부 id 미노출. 표시명 폴백(self=`curious.selfLabel` "나"/"Tôi"·타깃=`people.anonymous`, **id 불변**→시드 계약 무변경). **engine/ diff 0줄**·189 test·QA 치명3(프라이버시·엔진무변경·회귀) PASS·i18n 318·브라우저 렌더 GREEN(프라이버시 고지·5축·anon-id 노출 수정) | `web/*`(app·PersonCard actionLabel opt-in·analytics)·`i18n/*` | 헬로우봇 속마음형 검증 수요·참여 마찰0(소개팅·짝사랑·서먹동료). 불변 #5 사람 저장 활용처↑(재설계 §2.3·§7 P7). **재설계 P1~P7 완료. 부채: self 라벨 "나"+이 조사 동음("나이") minor 폴리시** |
| 2026-07-05 | **P8 모임 플레이 레이어 + 콘텐츠 충만화 + P1~P7 교차 재검토** — (A)**교차 재검토**(3트랙 감사): CRITICAL/HIGH/MED **0건**. LOW-1 couple↔curious 타로 축 상이(self id 규약 차이 — **의도로 문서화**: 상호 2인 vs 일방향은 별개 스트림, 시드 통일은 회귀 위험)·LOW-2 vi [VI-TODO]=B8 수용 부채. (B)**콘텐츠 충만화 ko +137줄**(append-only·기존 인덱스 보존): party intro/outro 1→5·saju 키당 2→4·numerology 2→4·report.reasons 2→3·chemistry meetup kind당 4·zodiac 3→5·timeline 4→6. vi party 3/3. `_versions` ko7·vi2 범프. (C)**모임 플레이**: `engine/seating.js` `seatingPlan`(인접 페어 점수 합 최대화 원형 좌석 그리디·순수·**rng0**, `ChemistryBoard.seatingPlan` 가산=자리바꾸기) + **미션 카드 2종** `missionPair`(top 페어)·`missionRole`(breaker 재사용) — breaker 뒤 append(**legacy 9-card byte-identical 잠금 테스트**), spicy=closeFriends 게이트(음주·신체접촉 강요 금지 톤 가드), ko/vi 템플릿 14+14. 프론트: boardView `seatingSection`+KIND_KEY/CARD_KIND_KEY(host·guest 대칭, +기존 누락 moodMaker/breaker 공유 라벨 보정)·미션 기존 공유 경로 shareable. **209 test**·QA wave1 9/9(실팩 emit 교차·append-only·rng 동결)·i18n 322·lumi-qa 6 PASS·브라우저 렌더 GREEN(11카드·spicy 게이팅·좌석맵·id 누출 0) | `engine/`(seating 신규·board·types)·`lumi-contract` KINDS SSOT·`content/*`(7+2 도메인)·`web/*`(boardView·app·join)·`i18n/*` | 사용자 요청: 전체 재검토+콘텐츠 다양성+보드 이후 놀이(자리바꾸기)·바이럴. 룰렛 앱 "근거 있는 배정" 공백 공략(R3). **바이럴 레버 잔여(후속): 좌석맵 9:16 캡처·미합류 소환 CTA·재소집 훅·라이브 투표(연기). vi 대량 번역 693줄=B8** |
| 2026-07-05 | **P9 유료 리포트 값어치 재구축 + 콘텐츠 스케일업** — 사용자 피드백("돈 낸 만큼의 특별성·어휘 다양성") 대응. (A)**유료 리포트 1,410자(9문단·구조 고정)→표시 4,031~4,365자(15섹션)**: `generateReport`에 hero(총평)·breakdown+header(점수 축별 분해)·phases(연애/우정/일 국면)·dialog(추천/피할 말)·forecast(주/월·asOf 주키)·hourHabit(시주 정밀·생시有만)·numPair(수비학 페어)·facts(인덱스/키만—한글0) **순수 가산**, 전부 격리 스트림(`reporthero:`등 7종)·**레거시 4섹션/reasons/시드 바이트 freeze**(테스트 잠금). **합성 조립**(intro/core/action 3파트 독립 픽)=조합 4²⁷≈1.8×10¹⁶ — 사실상 유일무이. 콘텐츠 신규 7키 543줄(증량 패스 90~130자/줄). 프론트: `resolveSlots`(facts→t() 라벨, KR토끼/VN고양이 보존)·ReportView 15섹션+TOC+분해 바·**결제 전 목차 미리보기**(본문0)·i18n 349. (B)**무료 스케일업**: fortune 6→12/밴드+**2파트 조립**(observe/advise, 밴드당 36변형·contentClient 어댑터)·daily-people 8→12·timeline 6→10·zodiac 5→8·saju 4→8·relation-axes 3→6·chemistry 98→174카드·numerology 4→8 — 전부 append-only(기존 인덱스 보존)·`_versions` ko9·vi1 범프. 235 engine test·web 28·최종 QA 7/7(freeze·실팩 조립·슬롯 잔존0·게이트·append-only)·qa-gate 6 PASS·브라우저 렌더 GREEN | `engine/`(relationship·fortune·saju·types + p9 테스트 2)·`content/*`(10파일)·`web/*`(app·localeText·ReportView·contentClient)·`public/assets/base.css`·`i18n/*` | 리포트가 "점수 잠금해제"가 아니라 **분량·깊이·개인화·유일성**으로 값어치 입증(§6.3 심화). grade tier7 다변화는 인덱스 주소 방식이라 보류(엔진 변경 필요). **부채: vi 신규 풀 전부 스텁(B8)·표시 분량은 닉네임 길이 의존** |
| 2026-07-05 | **P8 잔여 바이럴 레버 3종**(순수 가산·web/ 전용·engine·api·content 무변경) — (FP-V1)**좌석맵 9:16 캡처**: `capture.js renderSeatingCard`(원형 좌석 링·등각 `cos/sin` 결정론·rng0·인접선=border 토큰·번호 배지=primary·표시명 truncate) + `share.js buildSeatingShareData`(plan→nameOf 표시명 배열만·**id 미유입**·plan<2→null) + `boardView.seatingSection` optional 공유 버튼(shareLabel/onShareSeating 미주입=기존 그대로·회귀0) + host(app)·guest(web) 대칭 배선·`trackCardShareTap('seating')`. board.seatingPlan 재사용. (FP-V2)**미합류 소환 CTA**: 대기실(mountHostRoom)에 host self 최고케미(`buildSummonShareData`·score 없음) + 방 QR 9:16 카드 → 안 온 친구 소환(host birth 없으면 버튼 숨김). (FP-V3)**재소집 훅**(호스트 전용): 보드에 "다음에 또" CTA=소환 카드 재사용(재소집 headline). **라이브 투표=연기 유지.** i18n 신규 6키 ko/vi 실번역(패리티 355). **프라이버시(security-auditor 0 CRIT/HIGH/MED·7 CLEAR+1 INFO)**: 공유 이미지에 birth·원시 id·selfName·selfBirthHour 유입 0(표시명·좌석순서만·자발 co-present 모임 맥락). qa-verifier 9/9·qa-gate 6 PASS·contract 355·브라우저 렌더 GREEN(원형 5좌석·익명폴백·소환 headline·id누출0) | `web/*`(capture·share·boardView·app·join)·`i18n/*` | 보드 이후 "놀이→공유" 바이럴 루프 강화 — 좌석맵=P8 "근거 있는 배정" 차별점 스크린샷화(§7 P8 잔여). **부채: 재소집=익명 한계로 멤버 자동복원 불가(재입장 벡터만)·좌석카드 픽셀은 실브라우저 확인(Node canvas 부재)·GA4 `summon_share`/`reconvene_share`(+`_done`) 이벤트 스키마 문서화 필요** |
| 2026-07-05 | **P10 ①상황 완전차등 + ②정보 프리필**(사용자 지적: "심심=회사, 소개팅=친목 결과가 동일") — (①**불변 #3 시드 계약 확대**) `engine/seed.js withSituation(ctx, situation)`(신규 순수 export·`situation ? ctx:sit:situation : ctx`) → **situation 부재=레거시 바이트 동일(freeze·북마크 동결), 명명 상황=완전 분기**. `generateDaily(user,date,pack,savedPeople,situation)` 5번째 optional + `SITUATION_WEIGHT`(bored/bond/party/date/work→도메인 가중·`situationDelta` 순수 산술·rand 미소비)로 종합점수·전 도메인·fragment·lucky·timeline 상황별 상이 + **의미 적합**(회사→work/money, 소개팅→love 등). `generatePairwise(a,b,ctx,pack,situation)`·`relationAxes(...,situation)`(텍스트/타로 salt만·구조 등급=birth-fact 불변). `generateReport` **미변경**(유료 리포트 상황 렌즈=scope 제외). `result.situation` truthy시만 세팅. 웹: renderToday/renderCouple/softRevealFull 캐시키에 `:${situation||''}` 필수 포함 + 엔진 5번째 인자. (②**프리필**·엔진무관) renderToday/renderCouple/curiousSelfGate 진입 폼 `getSelfBirth()`/`getSelfBirthHour()` 프리필(불변 #5 강요0·프리필이 setSelfBirth/savePerson 미트리거) + 궁합 상대 `listPeople` 저장지인 빠른선택 칩 + self 발견성 힌트(#/settings). BirthInput value/hourValue optional prop + fill(). **256 engine test(235+21 신규·freeze 전량 GREEN)·qa-verifier 8/8(레거시 HEAD 바이트 교차대조로 freeze 독립검증·rand순서 불변·대칭 보존)+Wave B qa 캐시키/프리필저장 반증실패·qa-gate 6 PASS·i18n 358·브라우저 렌더 GREEN(같은 생일/날짜 종합점수 6상황 전부 상이 48/54/61/49/62/42·궁합 친목85≠소개팅33·neutral==legacy·상황 결정론)** | `engine/`(seed·fortune·relationship·relationAxes·types + 상황 테스트 4)·`web/`(app·ui/BirthInput)·`i18n/*`·`CLAUDE.md`(불변 #3) | 상황(불변 #4 진입)이 순서/제목만 바꾸고 결과값·내용은 동일하던 정체성 격차 해소 — 이제 상황이 결과를 실제로 바꾼다. **부채: SITUATION_WEIGHT에 social 도메인 부재로 love=관계 proxy(bored/party 가중 방향 동일·seed는 분기)·curious/daily-people/todaymatch는 date 기반 유지(과차등 회피)·유료 리포트 상황 렌즈 후속** |
