# LUMI — 2차 기획문서 v2 (Claude Code 착수용 · 관계 엔터테인먼트 플랫폼 · 웹 우선)

> **상위 문서:** `lumi-architecture-v4.md`(아키텍처·시장전략), `lumi-direction-v3-relationship.md`(제품방향), `lumi-competitor-research.md`(경쟁), `fortune-app-spec.md`·`lumi-plan-v1.md`(원 엔진 설계).
> **이 문서의 역할:** v1과 같은 **Claude Code 즉시 착수용** 구현 문서. 제품은 "데일리 운세 앱" → **"운세를 엔진으로 쓰는 관계 엔터테인먼트 플랫폼"**.
> **빌드 목표:** 1인 개발. **MLP** — 기능 폭이 아니라 *러버블 코어* 완성도. 한국=QA·안정화, 베트남=첫 성장. i18n·국가 레이어를 처음부터.

## ★ 스택 결정 (확정): 웹 먼저(Cafe24 PHP) → 네이티브 나중
- **Phase 0/1 = Cafe24 PHP 웹앱**으로 빠르게 검증(제로 인스톨 = 파티 바이럴 최적, 아는 스택). 리텐션·수익화 단계에서 **React Native 네이티브 추가**.
- **엔진은 PHP가 아니라 JS로 작성** → 브라우저에서 실행, 나중에 RN으로 **그대로 포팅**. **PHP는 방·저장·콘텐츠 서빙만 하는 얇은 백엔드.**
- 마이그레이션 경계(§9 끝): 네이티브 전환 시 엔진 JS·콘텐츠 JSON·i18n·PHP API **전부 재사용** → 추가되는 건 푸시·AdMob·스토어 래핑뿐.

## 불변 원칙 6가지 (모든 커밋에서 위반 금지)
1. **엔진은 국가·로케일 무관 + 포터블 JS.** 콘텐츠 텍스트·PHP 의존성을 엔진에 넣지 않는다(구조 domain/band/persona/element/relation만).
2. **UI 텍스트 하드코딩 0.** 모든 노출 문자열은 `t()` 키 또는 콘텐츠 팩 경유.
3. **결정론 시드.** 같은 입력은 항상 같은 결과(데일리: userId+date / 궁합: 정렬된 페어+roomId|date).
   ★self 의 person id 는 `identity.getAnonId()`(무작위·`lumi:anonId` 영속)라 **궁합 시드가 anonId 에 의존한다**(2026-08-04 등재 · 기기 내 안정 · 저장소 초기화 시 결과 변동 · **고치지 않는다** — 바꾸면 기존 결과 전부 변경).
   - ★**콘텐츠 풀 증량 표준(2026-07-21)**: 픽은 `pool[floor(rand()*pool.length)]`이라 **풀 크기가 바뀌면 같은 rand가 다른 요소를 가리킨다.** 따라서 콘텐츠 풀 증량(append-only 포함)은 **당일 픽을 이동시켜 기존 사용자의 그날 결과 텍스트를 바꾼다.** 결정론(시드/rand 시퀀스)은 유지되나 **팩 버전 간 텍스트 안정성은 없다.** → 커밋 메시지·계획·보고서에서 **"기존 결과 불변"·"기존 인덱스 보존 → 결과 동일" 표현을 쓰지 마라**(부정확). 정확한 서술 = "인덱스 순서는 보존되나 픽이 pool.length 의존이라 그날 문구는 바뀐다(엔진 결정론은 유지)". engine freeze 테스트는 시드/rand를 잠그지 팩 증량 안정성을 잠그지 않는다.
4. **상황(감정)으로 진입.** 첫 화면은 기능 메뉴가 아니라 상황(심심/친목/모임/소개팅/회사).
5. **사람 저장은 결과지 시작이 아니다.** 선입력 강요 금지 — 공유·사용의 부산물로 누적.
6. **러버블 코어 우선.** 케미 보드 루프 하나를 끝까지 완성·검증한 뒤 확장(Phase 0는 빌드와 병렬).

---

## 1. 시스템 아키텍처 (웹 우선)

### 1.1 레이어 뷰 — 얇은 PHP 백엔드 + 클라이언트 JS 엔진

```
┌──────────────────────────────────────────────────────────────┐
│  CLIENT (웹: HTML/JS · 나중에 RN으로 동일 엔진 포팅)             │
│  화면: situation(홈)·today·couple·party·share·people·settings   │
│  — 모든 텍스트 t() 키/콘텐츠 팩, 하드코딩 0                      │
│  ┌── ★ ENGINE (JS · 국가·로케일·플랫폼 무관 · 브라우저 실행) ──┐ │
│  │ seed · element(오행 상생극) · zodiac(띠) · fortune ·        │ │
│  │ relationship(궁합·N:N) · board(케미 카드)                  │ │
│  └────────────────────────────────────────────────────────┘ │
└───────────────┬───────────────────────────┬──────────────────┘
                │ HTTP (REST · 폴링)          │ load(JSON)
┌───────────────▼───────────────┐  ┌─────────▼──────────────────┐
│  PHP 백엔드 (Cafe24) — 얇게     │  │  COUNTRY LAYER (정적 JSON)   │
│  api/room  방 생성·합류·로스터  │  │  content/{locale}/ fortune· │
│  api/save  사람·히스토리(MySQL) │  │   relationship·party·chem·  │
│  api/report 유료 관계리포트(PG) │  │   actions·lucky·push        │
│  api/content 콘텐츠 JSON 서빙   │  │  i18n/{locale}.json         │
│  cron/cleanup 방 TTL 정리       │  │  zodiac/calendar/theme/config│
└────────────────────────────────┘  └────────────────────────────┘

  횡단: analytics(Firebase Web/GA4 이벤트·KPI) · ads(검증기엔 생략/AdSense)
        ※ 엔진은 클라이언트에서 실행 → 데일리·궁합·보드는 백엔드 불필요
```

### 1.2 핵심 데이터 흐름

**(A) 솔로 — "오늘" (백엔드 불필요)**
```
홈(상황) → "오늘" → 클라이언트 engine.generateDaily(user,date,pack)
  = 오늘 운세 + 오늘 케미 + 대화거리  (결정론·로컬, 광고는 네이티브 단계)
```

**(B) 파티 — "모임" (★ 러버블 코어 · PHP 폴링)**
```
호스트: api/room.create → {roomId, code, members:[]}  → QR/6자리 코드
참가자: QR → 웹 join 페이지(무설치) → 생년월일/닉네임 → api/room.join
호스트: 2~3초 폴링 api/room.get(roomId) → 인원 확정
        → 클라이언트 engine.generateBoard(members) → 케미 보드 reveal
        → 공유카드 → cron/lazy로 방 TTL 삭제(프라이버시)
```
> ⚠️ Cafe24 공유호스팅은 WebSocket 미지원 → **폴링**으로 충분(참가자는 수십 초~분 단위 합류). TTL은 cron 또는 접근 시 lazy cleanup.

**(C) 2인 궁합 — "소개팅/친목" (백엔드 불필요)**
```
나 + 상대 생년월일 → 클라이언트 engine.generatePairwise(a,b,date) → 궁합 카드 + 행동형 멘트 → 공유
```

### 1.3 폴더 구조 (웹 우선 · 구현 대상)

```
lumi/
├── public/                      # 웹 프론트 (Cafe24 document root)
│   ├── index.html               # SPA 진입 (또는 PHP 템플릿)
│   ├── join.html                # ★ 무설치 합류(QR 착지)
│   └── assets/                  # css·img (design.md 토큰)
├── web/                         # 클라이언트 JS (모듈)
│   ├── app.js                   # 라우팅·화면(situation/today/couple/party/share)
│   ├── ui/                      # SituationCard·ChemistryCard·BoardCard·ShareCard…
│   └── i18nClient.js            # t() 로더
├── engine/                      # ★ JS · 포터블(웹→RN 동일) · 국가무관
│   ├── seed.js                  # hashSeed·rng (v1 완성형 재사용)
│   ├── element.js               # 오행 상생·상극
│   ├── zodiac.js                # 간지→띠 (country별 토끼/고양이)
│   ├── fortune.js               # generateDaily
│   ├── relationship.js          # pairwise + N:N
│   ├── board.js                 # 케미 보드 카드
│   └── types.d.ts               # 데이터 계약(JSDoc/TS)
├── api/                         # ★ PHP 얇은 백엔드 (Cafe24)
│   ├── room.php                 # create·join·get(폴링)
│   ├── save.php                 # 사람·히스토리 (MySQL)
│   ├── report.php               # 유료 관계리포트 (Cafe24 PG)
│   ├── content.php              # 콘텐츠 JSON 서빙(OTA 유사 갱신)
│   └── db.php                   # MySQL 커넥션
├── content/                     # ★ 로케일별 네이티브 집필
│   ├── ko/{fortune,relationship,party,chemistry,actions,lucky,push}.json
│   └── vi/{...}.json            # Stage 3
├── i18n/{ko.json, vi.json}      # UI 문자열 키
├── locale/                      # zodiac·calendar·theme·config (country별)
├── cron/cleanup.php             # 방 TTL 정리
└── sql/schema.sql               # rooms·members·saved_people·reports
```
> 네이티브 전환 시: `engine/`·`content/`·`i18n/`·`api/`를 **그대로 재사용**, `web/`만 RN UI로 교체.

### 1.4 기술 스택 (확정)

| 영역 | Phase 0/1 (웹) | 네이티브(나중) |
|------|------|------|
| 클라이언트 | HTML/CSS/**Vanilla JS**(경량) | React Native + Expo |
| 엔진 | **JS(브라우저)** | 동일 JS 포팅 |
| 백엔드 | **Cafe24 PHP + MySQL** (방·저장·리포트·콘텐츠) | 동일 PHP API 재사용 |
| 방(멀티) | **PHP REST + 2~3s 폴링** | 동일 |
| 분석 | Firebase Web/**GA4** 이벤트 | Firebase Analytics |
| 결제 | Cafe24 PG(카드·네이버페이…) | 인앱결제 검토 |
| 광고 | 검증기엔 생략(또는 AdSense) | AdMob 전면·배너 |
| 푸시 | (약함, 미사용) | expo-notifications |
| i18n | 키 기반 + content/{locale} | 동일 |

> ⚠️ Cafe24: WebSocket·cron 제약·트래픽 한계 → 검증엔 무관, **베트남 성장기엔 이전/CDN** 필요할 수 있음(그때 결정).

---

## 2. 데이터 계약 (`engine/types.d.ts`)

```ts
type DomainKey='overall'|'work'|'money'|'love'|'health';
type Band='good'|'mid'|'caution';  type Persona='office'|'student'|'general';
type Element='wood'|'fire'|'earth'|'metal'|'water';            // 오행
type Relation='generate'|'control'|'same'|'neutral';          // 상생/상극/비화
type Country='KR'|'VN';  type Locale='ko'|'vi';
type Situation='bored'|'bond'|'party'|'date'|'work';
type CardKind='bestMatch'|'villain'|'whoPays'|'seating'|'mvp'|'leader'|'game';

interface User { id; country: Country; language: Locale; mode: Persona;
  birth: string; ageVerified13plus: boolean; createdAt: string; }
interface Person { id; nickname?: string; birth: string; zodiac: number; element: Element; }
interface SavedPerson extends Person { relation?: 'friend'|'partner'|'work'|'group'; createdAt: string; }

interface DailyFortune { userId; date; seed;
  scores: Record<DomainKey,number>; fragments: Record<DomainKey,string>;
  action: { text; domain: DomainKey; timeHint? };
  todayChemistry?: { personId; score; line }; }

interface Pairwise { a: Person; b: Person; seed; score; elementRelation: Relation; band: Band; line: string; }

interface Room { id; code; hostId; members: Person[]; createdAt: number; ttl: number; country: Country; locale: Locale; }
interface BoardCard { kind: CardKind; subjectIds: string[]; emoji; title; line; shareable: boolean; }
interface ChemistryBoard { roomId; seed; cards: BoardCard[]; pairScores: Record<string,number>; }

interface Fragment { id; domain: DomainKey; band: Band; persona: Persona; text; }
interface ChemCard { id; kind: CardKind; tone:'positive'|'spicy'; situation?: Situation; persona?: Persona; template; } // {A}{B} 치환
interface ActionItem { id; domain: DomainKey; persona: Persona; text; timeHint?; }
```
> `zodiac`(0~11)·`element`는 `birth`에서 파생. 띠 라벨은 country별(KR 토끼/VN 고양이) — §7.2.

---

## 3. 엔진 (JS · 포터블 · 국가무관)

> **엔진 로직을 PHP에 넣지 않는다.** 브라우저 JS로 실행 → 네이티브 RN에 그대로 포팅. 백엔드(api/)는 방·저장만.

### 3.1 시드 (`seed.js`) — v1 완성형 재사용
`hashSeed`·`rng(mulberry32)` 복붙. 데일리=`hashSeed(userId:date)`, 궁합=`hashSeed([a,b].sort()+':'+ctx)`(ctx=roomId|date). 정렬로 대칭 보장.

### 3.2 오행 (`element.js`) — 신뢰·대화거리 근거
생년 천간→오행. 상생(목→화→토→금→수)·상극(목→토→수→화→금)·비화(동일). 순수 난수만 쓰면 "엉터리" 체감 → 점수에 오행 관계 가중(설명 가능한 재미).

### 3.3 궁합/보드 (`relationship.js`·`board.js`)
`generatePairwise(a,b,ctx)` = 시드 난수(중앙편향) + 오행 가중 → score·band·행동형 line. `generateBoard(room)` = 전체 페어 계산 → 카드 추출: 🔥최고케미·🍺술값·🪑자리·🏆MVP·🎲게임·😂빌런(친한친구 모드 한정).

### 3.4 유닛테스트 계약 (필수)
결정론(100회 동일) · 대칭(a,b==b,a) · 오행 매핑 · **띠 현지화(1999卯→KR rabbit/VN cat)** · band 경계(33/34/66/67) · 보드 안전(2~10인, 빌런은 친한친구 모드만) · clamp[1,100].

---

## 4. 화면 플로우 (웹 라우트)

```
[최초] 언어/국가 감지 → S0 온보딩(모드·생년·연령·알림) → user 저장(로컬+선택적 api/save)
  S1 상황 홈 ── 😊심심 🤝친목 🍺모임 ❤️소개팅 💼회사
    ├ 😊/💼 → S2 오늘(운세·케미·대화거리)
    ├ ❤️/🤝 → S3 2인 궁합
    └ 🍺 → S4 파티 (호스트 create / 참가자 web join)
  S4 케미 보드 → S5 공유카드 → (공유 후) 사람 저장 제안 → S6 사람 · S7 설정
딥링크: /join?room=<id> → 무설치 합류. 단골 재진입: "지난 모임·저장한 사람" 섹션.
```

---

## 5. 와이어프레임 (핵심)

**S1 상황 홈:** "지금 어떤 순간인가요?" + 상황 카드 5(😊🤝🍺❤️💼) + (있을 때)지난 모임·저장 사람.
**S4 케미 보드(★):** 🔥최고 케미(민수❤️지훈, 행동형 한 줄) → 🍺술값·🪑자리·🏆MVP·🎲게임 가로 스와이프 → [전체 공유].
**S5 공유카드(9:16·변형금지):** 로고/🔥최고케미/행동형 줄/게임/[QR “우리도 해보기”]. share_tap→캡처, share_complete 로깅.
(S0/S2/S3/S6/S7은 v1 §5 + 본 §4 준용)

---

## 6. 수익 모델

| 레이어 | 내용 | 웹(Phase 1) | 네이티브 |
|------|------|------|------|
| 무료 | 오늘 운세·케미·파티 보드·공유카드 | ◎ 바이럴 엔진(VN=한류 풍미) | ◎ |
| 광고 | — | **검증기엔 생략**(또는 AdSense) | AdMob 전면(reveal)+배너 |
| 유료 ★ | 관계 리포트(갈등·대화스타일·피해야 할 말·이번 달 흐름) | api/report + Cafe24 PG | 인앱결제 | 
> VN 유료층은 **현지 정통성** 필수(v4 §4.5). 검증 단계 핵심은 광고 수익이 아니라 **공유율·저장률**.

---

## 7. i18n / Country Layer (처음부터)

**(A) UI 문자열:** `i18n/{ko,vi}.json` 키 1:1. **(B) 콘텐츠:** `content/{locale}/*.json` 네이티브 집필(번역❌), 도메인 분리.
**7.2 띠 현지화:** 인덱스 0~11 동일, 라벨/아이콘만 country별 — `KR:[…rabbit…ox…]`, `VN:[…cat…buffalo…]`. Mèo 유저에 '토끼' = 신뢰 붕괴.
**7.3 달력/규제:** VN 음력·길흉일(`locale/vn`), PDPL/Decree 342·356 플래그(강제로그인 금지·5초 스킵·데이터 최소화).

---

## 8. 분석 & KPI (GA4 → 네이티브 Firebase)

`situation_select(situation)` · `board_generate(memberCount)` · **`card_share_tap`/`share_complete`(kind,surface) ★ 공유율 최우선** · **`person_save`(relation) ★ 저장률** · `report_purchase` · `room_join(via:app|web)` · `fortune_reveal` · `session_start`·`drop_off`.
> 한국은 다운로드/잔존이 아니라 **안정성·정성·공유율**로 해석(v4 §0). 공유율·저장률은 콜드에서도 측정 → Phase 0 SNS와 함께 desirability 신호.

---

## 9. 구현 순서 (웹 우선 · 러버블 코어 우선 · Phase 0 병렬)

### B0 — (병렬·비개발) Phase 0 콘텐츠 검증
케미카드 10~15종(KO+VI, 긍정+매운맛 분리) → SNS → 공유율·저장률·스샷. (앱·엔진 불필요)

### B1 — 스캐폴딩 & 인프라 (웹)
- Cafe24 PHP + MySQL(`sql/schema.sql`) + 웹 프론트 스켈레톤(`public`/`web`)
- **engine/ JS 모듈 + i18n 키 + content 도메인 분리 + country/language부터** (국제화·포터블 선설계)
- GA4 이벤트 · api/content 서빙 · api/room TTL 정리(cron/lazy)
- ✅ 웹 실행 + `session_start`, 방 생성/TTL 동작

### B2 — 엔진 (UI와 병렬, JS)
- `seed`(복붙)·`element`·`zodiac`(띠 현지화)·`fortune`·`relationship`·`board` + 유닛테스트(§3.4) 통과
- ✅ 결정론·대칭·오행·띠·band·보드 안전

### B3 — ★ 러버블 코어: 케미 보드 루프 (웹)
- 2인 궁합 + 파티(api/room create·join·폴링) + 무설치 web join + 보드 카드 + 공유카드(9:16 캡처)
- KO chemistry/relationship 콘텐츠 1차 투입
- ✅ **실제 모임 QA**: 친구 술자리에서 QR→입장→보드→공유가 *재밌게* 도는지

### B4 — 솔로 레이어 + 상황 진입
- S1 상황 홈 · S2 오늘(운세·케미·대화거리) · 캐시 · 상황 라우팅
- ✅ 재진입 캐시, 상황별 분기

### B5 — 분석 계측 (+ 결제 골격)
- 전 이벤트(특히 share·person_save·room_join) · api/report + Cafe24 PG 골격
- ✅ 공유율·저장률·합류 전환 GA4 발화

### B6 — 사람(결과로 누적) + 디자인 폴리시
- 공유 후 "저장 제안" → people(선입력 강요❌). 저장 시 "오늘 잘 맞는 사람" 활성. design.md 토큰 머지, "lovable" 폴리시
- ✅ 저장이 자연 부산물로 동작

### B7 — Stage 2: 한국 공개(마케팅 최소) → 안정화
- 웹 공개·도메인. 안정성·버그·콘텐츠 품질만 확인. ✅ 출시 전 체크리스트(§10)

### B8 — Stage 3: 베트남 (검증 게이트 후)
- 현지인 인터뷰(spec §11.5) → `content/vi` + `locale/vn`(음력·테마) + 한류 포지셔닝(무료)·현지 정통(유료). ✅ 엔진 0수정

### ── 마이그레이션 경계: 네이티브 전환(리텐션·수익화 단계)
- 재사용: **engine/ JS · content/ · i18n/ · api/ 전부.** 교체: web/ → RN UI. 추가: expo-notifications(데일리 푸시)·AdMob·앱스토어. → 웹에서 검증된 코어를 *그대로* 감싸는 작업.

---

## 10. 출시 전 체크리스트
1. LUMI 상표·도메인 확인  2. (네이티브 시)AdMob·타깃13+  3. GA4 발화(card_share·person_save·room_join)
4. i18n 하드코딩 0 · 띠 현지화(KR토끼/VN고양이)  5. **방 TTL 정리 + 익명·무로그인**(VN PDPL: 강제로그인 금지)
6. **제3자(저장된 사람) 데이터 최소화·결과 비공개 기본·당사자 노출 금지**  7. 매운맛 카드 모드 분리·민감속성 금지·옵트아웃
8. 처리방침(익명·무수집) + VN 정책(PDPL/Decree) 재확인  9. 엔진 로직이 PHP가 아니라 JS에 격리됐는지(포팅 대비)

---

## 11. 가드레일 요약 (위반 시 방향 재이탈)
- **엔진 포터블·PHP 씬 백엔드:** 엔진은 JS, PHP는 방·저장·콘텐츠만. 네이티브 포팅 무손실.
- **완성 ≠ 원함:** Phase 0(B0) 빌드와 병렬. 욕망은 공유율로.
- **러버블 코어 먼저(B3):** 보드 루프 검증 전 리포트·네트워크 풀빌드 금지.
- **KO/VI만 빌드:** 태국·인니는 seam만(사주 체계 다름).
- **문화 2층:** 무료=한류 풍미(설치), 유료=현지 정통(결제).
- **사람 저장=결과:** 선입력 강요 금지.

---

## 부록 A. Claude Code 첫 프롬프트용 한 줄 요약

> `lumi-architecture-v4.md`와 `lumi-plan-v2.md`를 컨텍스트로, **B1 스캐폴딩(Cafe24 PHP + MySQL + 웹 프론트 + engine/ JS 모듈)**부터 시작한다. 불변 원칙 6가지 준수. **엔진은 PHP가 아니라 JS로 작성**해 브라우저 실행+RN 포팅 대비, **PHP(api/)는 방·저장·콘텐츠만**. 엔진(B2)은 더미 콘텐츠 팩으로 유닛테스트까지 끝낸 뒤 **러버블 코어인 케미 보드 루프(B3)**를 최우선 완성한다. country/language·i18n 키·content 도메인 분리·engine 격리는 B1부터 깔아 베트남(Stage 3)·네이티브 전환 비용을 0에 수렴시킨다.
