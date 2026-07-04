# LUMI — 전방위 검토 문서 (현행 구현·플로우·정책 종합)

> 작성: 2026-07-02 · 대상 커밋: `122318a`(하이브리드 배포) · 목적: **지금까지 완료된 모든 부분의 플로우와 정책을 한 문서에서 검토**.
> 근거: 4개 서브시스템(engine/web/api/policy) 코드 실조사 + 라이브 배포 검증. 파일:라인 인용은 근거 추적용.
> 관련 문서: 기획 [.Lumi_doc/lumi-plan-v2.md](../.Lumi_doc/lumi-plan-v2.md) · 아키텍처 [.Lumi_doc/lumi-architecture-v4.md](../.Lumi_doc/lumi-architecture-v4.md) · 디자인 [.Lumi_doc/design.md](../.Lumi_doc/design.md) · 배포 [docs/DEPLOY-hybrid.md](DEPLOY-hybrid.md).

---

## 0. 한눈에 (현재 위치)

- **제품:** 결정론 운세 엔진 위에 관계(2인 궁합·N:N 케미 보드) 엔터테인먼트를 얹은 라이프스타일 웹앱. 한국=QA, 베트남=첫 성장 시장.
- **스택:** 웹 우선(무빌드 Vanilla ESM + **포터블 JS 엔진** + 얇은 Cafe24 PHP + MySQL). 네이티브(RN)는 나중.
- **배포:** **하이브리드 라이브** — 프론트 Vercel(`lumi-three-pi.vercel.app`), 백엔드 Cafe24(`wemeetshop.mycafe24.com/lumi`), edurun과 서버·DB 공유(충돌 0). 실브라우저 E2E 통과.
- **진척:** **B0~B6 + 심화트랙 A~D 완료.** 현재 **B6↔B7 사이**(한국 출시 준비). B8(베트남)은 코드는 준비됐고 **콘텐츠(vi) 미완**으로 블록.
- **테스트:** 엔진 ~90 유닛테스트 통과. lumi-qa 게이트 0 FAIL.
- **최대 리스크 3:** ① report 생성 레이트리밋 미구현(D3, 유료 공개 전 필수) ② 실 PG 서명·금액 검증 미배선(fail-closed 상태) ③ vi 콘텐츠 스텁(VN 출시 블록).

---

## 1. 제품 개요 & 비전

- **정체성:** "운세를 엔진으로 쓰는 관계 엔터테인먼트 플랫폼(Relationship Experience Platform)." Forest·Finch·MUJI·Apple 감성.
- **코어 루프(러버블 코어 = B3):** 모임에서 **무설치 합류 → N:N 케미 보드 → 9:16 공유카드 → 재초대**. 이 바이럴 루프가 KPI(공유율·저장률)의 심장.
- **진입 철학:** 기능 메뉴가 아니라 **상황(감정) 카드**로 진입(심심/친목/모임/소개팅/회사).
- **목표:** MVP가 아니라 **MLP**(코어 완성도). 1인 개발.

---

## 2. 아키텍처 & 스택

```
public/   웹 프론트(진입 HTML·assets·design 토큰) — Vercel 정적
web/      클라 JS 모듈(app.js 라우팅·ui/·roomClient·poller·savedPeople·i18nClient…) — Vercel 정적
engine/   ★ 포터블 JS 엔진(seed·element·zodiac·fortune·relationship·board·types.d.ts) — Vercel 정적, RN 재사용
content/  로케일별 콘텐츠 팩(ko/·vi/) — Vercel 정적
i18n/     UI 문자열 키(ko·vi) — Vercel 정적
locale/   국가별(zodiac·config) — Vercel 정적
api/      ★ 얇은 PHP 백엔드(room·save·report·content·cors·db) — Cafe24
cron/     방 TTL 정리 — Cafe24
sql/      MySQL 스키마 — (배포 시 DB에만 적용, 웹 미서빙)
```

**3-레이어 경계 (마이그레이션 대비):** `engine/`·`content/`·`i18n/`·`api/`는 네이티브 전환 시 **그대로 재사용**, `web/`만 RN UI로 교체. 엔진이 순수·포터블이라 무손실 포팅 전제.

**배포 토폴로지 (하이브리드):**
- 프론트(정적 전부) → **Vercel**(CDN·git push 자동배포). `vercel.json` buildCommand가 `public/config.js`(apiBase) 자동 생성.
- 백엔드(api·cron·content) → **Cafe24 `~/www/lumi/`** 서브폴더. 클라는 `apiBase=https://wemeetshop.mycafe24.com/lumi` 경유로 CORS fetch.
- 정적 대용량은 CDN이 흡수 → Cafe24 트래픽 예산은 가벼운 API JSON만 소비(런웨이↑, 프론트/백 독립 확장). 상세 §9.

---

## 3. 6대 불변 원칙 (거버닝 정책) + 강제 수준

| # | 원칙 | 강제 |
|---|------|------|
| **1** | 엔진 국가·로케일 무관 + 포터블 JS(콘텐츠텍스트·PHP·DOM·한글 리터럴 0, 구조만) | **기계 강제** — edit-guard 훅 + lumi-qa "engine hangul/purity" (라이브 PASS). 위반 0 확인 |
| **2** | UI 텍스트 하드코딩 0(전부 `t()` 키 또는 콘텐츠 팩) | **기계 강제** — lumi-contract t()커버리지 + lumi-qa i18n parity(164키 일치). 컴포넌트 표시 리터럴 0 확인 |
| **3** | 결정론 시드(daily=`hashSeed(userId:date)`, pair=`hashSeed(정렬페어:ctx)`) | **기계 강제** — 엔진 nondeterminism 스캔(Math.random/Date.now 금지) + 결정론·대칭 유닛테스트 |
| **4** | 상황(감정)으로 진입 | **관례**(S1 홈 구현), 정적 게이트 없음 |
| **5** | 사람 저장=결과의 부산물(선입력 강요 금지) | **관례+스키마 문서화**([sql/schema.sql:40](../sql/schema.sql#L40)), 홈은 폼 없이 리스팅 seam만 |
| **6** | 러버블 코어(B3) 우선 | **로드맵 규율**(git 이력상 B3 완료 후 확장) |

> ⚠️ 기계 강제는 **#1·#2·#3에 한정**. #4·#5·#6은 관례/리뷰 의존 → 검토 시 사람이 확인해야 하는 영역.

---

## 4. 사용자 플로우 (화면별)

**라우팅:** 해시 라우터(무빌드 ESM). 진입 문서 2개 — `public/index.html`→`web/app.js`(SPA), `public/join.html`→`web/join.js`(무설치 게스트 합류).

| 라우트 | 화면 | 상태 |
|--------|------|------|
| `#/` | S1 상황 홈 | ✅ |
| `#/today` | S2 솔로 오늘의 운세 | ✅ |
| `#/couple` | S3 2인 궁합(+유료 리포트 퍼널) | ✅ |
| `#/party`·`#/party/:id` | S4 파티 호스트(생성·QR·로스터·보드) | ✅ (딥링크는 join.html로 안내) |
| `#/share` | S5 9:16 공유카드 | ✅ |
| `#/people` | S6 저장한 사람 | ✅ |
| `#/settings` | S7 설정 | ⚠️ 플레이스홀더 |

### S1 상황 홈 (불변 #4)
5개 상황 카드 → 심심😊·회사💼 → `#/today`(emphasis 전달), 친목🤝·소개팅❤️ → `#/couple`, 모임🍺 → `#/party`. 하단: "지난 모임"(⚠️ 빈 seam, 히스토리 미배선), "저장한 사람" 리스팅(폼 없음, 불변 #5), "오늘 잘 맞는 사람"(저장 2명↑일 때 결정론 best pair).

### S2 솔로 오늘의 운세
상황/북마크 진입 → **생일만** 입력(닉네임 X, 진입 후 요청=불변 #5) → CTA → 익명 id + 콘텐츠팩으로 `generateDaily` **메모(결정론: 같은 날 동일 결과)** → TodayCard: 총운 게이지 → 도메인(일/사랑/돈/건강, emphasis 재정렬) → **시간대 타임라인**(morning/afternoon/evening/night, 팩 있을 때) → 오늘의 행동 → 럭키 → 오늘의 케미(부산물).

### S3 2인 궁합
A/B 생일+닉네임 → **id=생일+닉네임 파생(순서 무관)** → `generatePairwise` 메모(결정론+대칭) → 조사 보정 → ChemistryCard(점수/밴드/오행관계). 결과에서 **부산물 저장**(재입력 없이). 하단 유료 리포트 퍼널: 서버 정본가 → createReport → (dev)mock결제/(prod)PG seam → 열람 게이트 → generateReport → ReportView. `pairKey`는 해시(원시 생일 미전송), `claimToken`은 클로저에만.

### S4 파티 N:N (러버블 코어 B3)
1. **호스트 방 생성** — 생일 입력(호스트=멤버1) → `createRoom` → `{roomId, code}`.
2. **QR/코드 공유** — 6자리 코드 + QR(`join.html?room=<id>`).
3. **무설치 게스트 합류** — `join.html`→`join.js`, `?room=` 딥링크면 코드 생략, 생일 입력 → `joinRoom`(익명·무로그인).
4. **2.5초 폴링** — 호스트·게스트 모두 `getRoom` 폴링(탭 숨김 시 정지·재개, 라우트 이탈 시 stop=누수0). 보드 열기 ≥2명 게이트.
5. **보드 리빌** — 폴링 정지 → `computeBoard` **결정론 메모**(`board:<roomId>:<sortedIds>:<cf|std>`) → 호스트·게스트가 **서버 없이 동일 보드** 독립 계산. `closeFriends` 토글(호스트)→서버 동기화→게스트 폴링 반영. villain(매운맛) 카드는 on일 때만(기본 off).
6. **9:16 공유카드 + 재초대 QR** — canvas 렌더, 재초대 QR로 **바이럴 루프**. 공유카드엔 **제3자 생일 없음**(닉네임·점수만).

### S6 저장한 사람 (불변 #5)
localStorage(`lumi:people`)가 진실원, 결과 화면에서만 부산물로 append(홈은 폼 없음). 서버(`api/save.php`)는 owner 스코프 best-effort 백업(실패해도 로컬 성공). 삭제는 로컬 후 서버 전파(PDPL). UI는 닉네임/관계만, 당사자 노출 경로 없음.

**공통 정책 준수:** 익명 id는 생일 없이 존재(불변 #5), UI 텍스트 전부 `t()`(불변 #2), 색은 전부 `tokens.css` 변수(인라인 hex 0), 색만으로 의미 전달 금지(밴드=색+숫자).

---

## 5. 엔진 (포터블 JS) — 결정론 계약

**모듈:** `seed`(해시+PRNG 단일원) · `element`(오행) · `zodiac`(띠 인덱스) · `person`(Raw→Person) · `score`(밴드/clamp 단일원) · `fortune`(데일리) · `relationship`(궁합·리포트) · `board`(N:N) · `types.d.ts`(계약 SSOT).

**결정론(불변 #3):** 단일 랜덤원 `rng(hashSeed(...))`(mulberry32). `Math.random`/`Date.now`/`new Date` **전무**(날짜는 문자열 주입).
- daily = `hashSeed("userId:date")`, pair = `hashSeed(정렬[aId,bId]:ctx)`(ctx=roomId 또는 date), board = `hashSeed("board:roomId")`.
- **대칭 2중 보장:** 시드층 id 정렬 + 출력층 Person 재정렬 → (a,b)≡(b,a).
- **결정론 격리:** timeline·report 섹션은 **별도 RNG 스트림** → 신규 기능이 기존 출력을 교란하지 않음(회귀 방지 불변). 보드는 RNG 소비 순서 고정.

**오행/띠:** 상생(+12)·같음(+6)·중립(0)·상극(−12) 가중을 궁합 점수에 반영. 띠는 **인덱스만** 반환(index 3=토끼/고양이) → 라벨은 `locale/{kr,vn}/zodiac.json`이 소유(**KR 토끼 → VN 고양이 유일 현지화 seam**).

**순수성(불변 #1) — 검증 CLEAN:** engine/ 에 DOM/fetch/localStorage/nondet/한글 리터럴 0(한글은 주석에만). RN 무손실 포팅·결정론 보장 성립.

**콘텐츠팩 스키마(엔진 소비):** fragments·actions·lucky·timeline·chemistry(`{A}{B}` 치환)·report. 모든 셀렉터가 **특정 풀→general→broader→빈값** 캐스케이드 → 부분 팩도 예외 없이 동작(vi 스텁 안전).

---

## 6. 백엔드 API & 데이터모델 (얇은 PHP + MySQL)

**설계 불변:** 백엔드는 **저장·서빙만**, 운세/궁합/보드는 전부 클라 엔진 계산(검증 CLEAN — PHP에 엔진 로직 누수 0). 전부 익명·무인증·JSON, 균일 에러 봉투 `{error, message?}`.

| 엔드포인트 | 액션 | 계약 요지 |
|-----------|------|----------|
| `room.php` | create/join/get/update | 방 TTL 6h·최대 12명. get→`{id,code,hostId,members:[{id,nickname,birth}],country,locale,createdAt,ttl,closeFriends}` (zodiac/element 미저장=클라 파생) |
| `save.php` | create/list/delete | owner 스코프(IDOR 방어), relation ENUM 화이트리스트, upsert 멱등 |
| `report.php` | create/callback/get/price | 서버 정본가 4900원, order_id 멱등·claim_token 열람게이트, mock은 dev만 |
| `content.php` | locale·domain | 화이트리스트 경로(트래버설 차단), OTA JSON 서빙, no-DB |
| `cors.php` | (공통 include) | 화이트리스트 CORS(never `*`·no credentials)·OPTIONS preflight |

**DB 스키마(프라이버시 내장):**
- `rooms`(TTL `expires_at`+idx, close_friends 기본 0) · `members`(FK CASCADE, zodiac/element 미저장) · `saved_people`(owner 스코프, 결과값 미저장, 클라 정본 id로 PDPL 삭제) · `reports`(**원시 생일 컬럼 없음=pair_key 해시**, claim_token **해시만** 저장, 서버 정본 amount, order_id UNIQUE 멱등).
- **어떤 엔진 계산값도 저장 안 함**(4테이블 전부 확인).

**결제 무결성:** 서버 정본가(클라 amount 무시), order_id 48-hex 멱등+`FOR UPDATE` TOCTOU 방어, claim_token 상수시간 대조(order_id≠열람권), 프로덕션 mock 차단(app_env 기본 production), **실 PG 서명·금액 검증 미배선→하드 리젝(fail-closed, 안전)**.

**방 수명주기:** create(코드 충돌 재시도)·join(`FOR UPDATE`로 12명 상한 TOCTOU 안전)·get(**lazy cleanup**)·update. TTL: lazy(주력)+cron(백업).

**SQL 안전:** 전 쿼리 PDO prepared(EMULATE_PREPARES=false), 문자열 보간 0 → 인젝션 우려 없음. 미처리 예외/fatal→JSON 500(스택 미노출).

---

## 7. 프라이버시 & 법적 정책

| 정책 | 구현/강제 |
|------|-----------|
| 익명·무로그인(VN PDPL 강제로그인 금지) | 전 id 익명 hex, `locale/vn/config.json` `forceLoginBanned:true`, 스키마 명시 |
| 방 TTL | 6h `expires_at` + lazy/cron cleanup + members CASCADE |
| 제3자(저장된 사람) 최소화 | localStorage 정본·서버 owner 스코프 백업, zodiac/element·궁합값 미저장, 타인 조회 API 없음 |
| 결과 비공개 기본·당사자 노출 금지 | owner 스코프만, 리포트 pair_key 해시, 보드 내부 id 미노출 |
| 매운맛(spicy)/villain closeFriends 한정 | **엔진 게이트**(`board.js` allowSpicy·villain closeFriends===true), 기본 OFF, **유닛테스트 커버** |
| 민감속성 금지 | 스키마에 민감속성 필드 자체 부재(부재로 최소화) |
| 13+ / VN Decree 342/356 | ⚠️ 타입/config **플래그만** — 런타임 강제 코드 미구현(갭) |

> ⚠️ **정책 갭:** 13+ 검증·Decree skip5s·옵트아웃 UI는 선언(타입/플래그)만 있고 강제 로직 없음. 출시 전 구현 필요.

---

## 8. i18n / 국가 레이어 / 콘텐츠

- **국가 ≠ 로케일 분리:** `country`(분석·규제·달력·띠)와 `language`(콘텐츠)를 독립 추적. 엔진/방 호출에 각각 주입.
- **i18n 패리티:** `i18n/ko.json` ↔ `vi.json` **164키 완전 일치**(0 미싱). t() 사용 85키 중 미정의 0. (contract "unused 79"는 정규식 아티팩트=노이즈.)
- **콘텐츠 팩 상태(9도메인):** **ko는 전 도메인 프로덕션 집필 완료.** **vi는 미완** — fortune/actions/lucky/party/push는 **빈 스텁**, chemistry/relationship/report/timeline은 `[VI-TODO]` 초벌. → **VN 출시(B8)는 코드가 아니라 콘텐츠 블록**(엔진 0수정 설계는 유효, 스텁도 QA 깨지 않음=ko 폴백).
- **띠 현지화:** index 3 = KR `rabbit` / VN `cat`, KR `ox`/VN `buffalo` — 같은 인덱스 라벨만 스왑. theme reskin은 약속됐으나 `theme.json` 아직 없음(config+zodiac만).

---

## 9. 배포 현황 (하이브리드 — 라이브)

- **프론트:** Vercel `https://lumi-three-pi.vercel.app` — 정적 전부 서빙(web/engine/content/i18n 실파일, SPA fallback 없음), `config.js` apiBase 자동생성 확인.
- **백엔드:** Cafe24 `https://wemeetshop.mycafe24.com/lumi` — api·content·cron·.htaccess·index.php, 공유 `wemeetshop` MariaDB(edurun과 테이블 무충돌), config.local.php 웹루트 보호(403), CORS 화이트리스트.
- **검증:** SSH 실배포 스모크 GREEN + **실 Chromium E2E 통과**(Vercel origin→방 생성/조회 cross-origin 200, 콘솔 에러 0, 홈 렌더).
- **회귀 0:** apiBase 빈값이면 상대경로(로컬/Docker/Cafe24 단독) 그대로.
- 절차/충돌회피 상세: [docs/DEPLOY-hybrid.md](DEPLOY-hybrid.md).

---

## 10. 테스트 & QA 상태

- **엔진 유닛테스트 ~90개 전부 통과**(Node `node --test`, 무의존): board(19, villain 게이트 포함)·fortune(18)·relationship(15, 대칭)·person(5)·element(4)·zodiac(4, 현지화)·particles(20)·web(cache·savedPeople).
- **lumi-qa 게이트:** 6 PASS · 0 FAIL · 1 WARN(TODO 1) · 3 SKIP(eslint/tsc/**php -l**). 엔진 순수·i18n 패리티·인라인hex·console 전부 PASS.
- **lumi-contract:** 미정의 0, 패리티 갭 0, 콘텐츠 스키마 이슈 18(전부 vi 스텁).
- ⚠️ **미검증 표면:** ① **PHP(api/cron 9파일) — 이 환경 php 미설치로 php -l SKIP + PHP 유닛테스트 0** (최대 미검증 표면; 단 하이브리드 배포 시 실서버에서 실행 검증됨) ② 웹 E2E/통합 테스트 부재(유닛 2개뿐) ③ eslint/tsconfig 없음.

---

## 11. 미해결 부채 & 리스크 (검토 핵심)

| ID | 항목 | 심각도 | 상태 |
|----|------|--------|------|
| **D3/M1** | `report.php` create 레이트리밋 미구현 | **높음** | 유료 리포트 실배포 전 필수. 현재 M2 stale 주문 TTL 정리로만 부분 완화 |
| **PG** | 실 Cafe24 PG 서명+금액 검증 미배선 | **높음** | fail-closed(하드 리젝) 상태라 안전하나 결제 개통 불가. MID/서명키는 config.local.php |
| **vi 콘텐츠** | 5/9 도메인 빈 스텁 + 4개 `[VI-TODO]` | 중(VN 한정) | VN 출시(B8) 콘텐츠 블록. 엔진 0수정 설계는 유효 |
| **정책 강제** | 13+·Decree skip5s·옵트아웃 런타임 코드 부재 | 중 | 타입/플래그만. 출시 전 구현 |
| **PHP 검증** | php -l/유닛테스트 부재(로컬) | 중 | 실서버 스모크로 커버 중이나 CI 필요 |
| **보고서 본문** | `report.get`이 placeholder | 중 | 엔진 `generateReport`는 있음, 팩 연결/본문 노출 배선 잔여 |
| **UX seam** | `#/party/:id` 딥링크는 join.html 안내만, "지난 모임" 빈 seam, `#/settings` 플레이스홀더 | 낮음 | 의도 여부 확인 필요 |
| **theme.json** | `locale/{country}` 테마 리스킨 미존재 | 낮음 | config+zodiac만 |
| **보드 동기 타이밍** | 게스트가 호스트 closeFriends 토글 1틱 전 보드 열면 순간 불일치 | 낮음 | 호스트가 열기 직전 재동기화로 대부분 커버 |

---

## 12. 로드맵 (B0~B8 현재 위치)

| 단계 | 범위 | 상태 |
|------|------|------|
| B0 | Phase-0 SNS 콘텐츠 검증(비개발) | 병렬/진행 |
| B1 | 스캐폴딩(PHP+MySQL·웹 스켈레톤·엔진·i18n/content·country/language·GA4·TTL) | ✅ |
| B2 | 엔진(seed~board + 유닛테스트) | ✅ (~90 테스트) |
| B3 | ★러버블 코어 케미 보드 루프(2인+파티+무설치 join+보드+9:16 공유) | ✅ |
| B4 | 솔로 + 상황 진입 | ✅ |
| B5 | 분석 계측 + PG 결제 골격(+보안 하드닝) | ✅ |
| B6 | 사람 누적 + 디자인 폴리시(조사) | ✅ |
| — | 심화트랙 A~D(게스트 UX·리포트 본문·타임라인·관계 콘텐츠) | ✅ |
| — | 하이브리드 배포 seam(Vercel+Cafe24) | ✅ (라이브) |
| **B7** | **Stage2 한국 공개·안정화** | **잔여** — 출시 체크리스트 미실행(실 PG·GA4 실ID·법적 페이지·레이트리밋) |
| **B8** | **Stage3 베트남(엔진 0수정)** | **미착수** — vi 콘텐츠 블록 |
| — | 네이티브(RN) 전환 | 리텐션 이후 |

**순위치: B6~심화트랙 완료, 현재 B7(한국 출시 준비) 문턱.** B8은 스캐폴딩(키 패리티·locale·띠 스왑) 완료, 콘텐츠만 남음.

---

## 13. 검토 체크리스트 (사람이 확인할 항목)

- [ ] **불변 #4·#5·#6** — 기계 강제 아님. 홈 상황진입/사람=부산물/코어우선이 실제 UX에서 지켜지는가.
- [ ] **B7 출시 게이트** — D3 레이트리밋, 실 PG 배선, GA4 실 측정ID(`G-PLACEHOLDER`), 법적/정책 페이지, 13+·옵트아웃.
- [ ] **리포트 유료화** — `report.get` placeholder → 실 본문 노출 배선 + 결제 개통.
- [ ] **UX 미완 seam** — `#/settings`, "지난 모임" 히스토리, `#/party/:id` 딥링크 UX 의도 확정.
- [ ] **PHP 검증 파이프라인** — CI에 php -l/테스트 추가(현재 로컬 미검증).
- [ ] **VN 준비(B8)** — vi 콘텐츠 집필 + Decree 강제 로직 + theme.json.
- [ ] **보안 재감사** — PG 개통 시 결제 무결성, 레이트리밋 후 재감사.

---

*이 문서는 검토용 스냅샷(2026-07-02). 코드 변경 시 갱신 필요. 파일:라인 인용은 당시 기준.*
