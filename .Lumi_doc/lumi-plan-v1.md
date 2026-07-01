# LUMI — 1차 기획문서 (Claude Code 착수용)

> **상위 문서:** `fortune-app-spec.md` (제품 스펙·시장 인텔). 본 문서는 그 스펙을 **Claude Code가 바로 구현 착수할 수 있는 형태**로 구체화한 것이다. 아키텍처 → 데이터/엔진 계약 → 화면 플로우/와이어프레임 → 구현 순서 순으로 읽으면 된다.
>
> **빌드 목표:** 무자본·무백엔드·1~2주 MVP. React Native (Expo). OTA로 콘텐츠 즉시 갱신. 한국판으로 재사용 코어(엔진·광고·푸시·공유·리텐션·분석)를 검증.
>
> **불변 원칙 3가지** (모든 구현에서 위반 금지):
> 1. **엔진은 로케일 무관.** 콘텐츠 텍스트를 절대 엔진 코드에 넣지 않는다. 엔진은 구조(domain/band/persona/slot)만 다룬다.
> 2. **UI 텍스트 하드코딩 0.** 모든 노출 문자열은 `t()` 키 또는 콘텐츠 팩 경유. (베트남 확장 전제)
> 3. **하루 고정 시드(결정론적).** `(userId + date)` → 같은 날 같은 사람은 항상 같은 결과.

---

## 1. 시스템 아키텍처

### 1.1 전체 구조 (레이어 뷰)

```
┌──────────────────────────────────────────────────────────────┐
│  UI 레이어 (app/ · expo-router 화면)                            │
│  onboarding · index(홈) · domain/[key] · share · settings      │
│  — 모든 텍스트는 t() 키 / 콘텐츠 팩 경유, 하드코딩 0            │
└───────────────┬──────────────────────────────────────────────┘
                │ reads
┌───────────────▼──────────────────────────────────────────────┐
│  상태/도메인 레이어 (src/store · Zustand)                       │
│  userStore (프로필·로케일·A/B변형) · streakStore (연속방문)     │
│  todayStore (오늘의 DailyFortune 캐시)                          │
└───────────────┬──────────────────────────────────────────────┘
                │ calls
┌───────────────▼──────────────────────────────────────────────┐
│  엔진 레이어 (src/engine) ★ 로케일 무관 — 재사용 코어          │
│  seed → generate → timeline → labels                          │
│  입력: user + date + contentPack  출력: DailyFortune           │
└───────────────┬──────────────────────────────────────────────┘
                │ selects text from
┌───────────────▼──────────────────────────────────────────────┐
│  콘텐츠 레이어 (src/content/{locale}) ★ 시장별 네이티브 집필    │
│  fragments · actions · lucky · timeline · push (JSON)         │
│  i18n/{locale}.json (UI 문자열, 1:1 번역 키)                   │
└──────────────────────────────────────────────────────────────┘

  ┌─ 횡단 관심사 (cross-cutting) ────────────────────────────┐
  │ analytics/ (Firebase 이벤트·A/B 로깅)                      │
  │ ads/ (AdMob 전면·배너·전역 빈도 캡)                        │
  │ notifications/ (로컬 푸시 스케줄러)                        │
  │ lib/ (date·deeplink) · 저장: MMKV                          │
  └──────────────────────────────────────────────────────────┘
```

### 1.2 핵심 데이터 흐름 — "오늘의 운세 1회 사이클"

```
앱 실행
  │
  ├─ userStore 로드 (MMKV) ──┐
  │                          │  없으면 → 온보딩 플로우 (§4.1)
  │                          ▼
  │                    온보딩 완료 → user 저장 + A/B 변형 배정
  │
  ▼
홈 진입 (index.tsx)
  │
  ├─ todayStore.get(date) 캐시 확인
  │     ├─ HIT  → reveal 상태로 즉시 표시 (광고·재생성 없음)
  │     └─ MISS → CTA "오늘의 운세 확인하기" 노출 (아직 미생성)
  │                    │
  │                    ▼ (탭)
  │            전면광고 1회 (전역 캡 통과 시) ──→ 광고 닫힘
  │                    │
  │                    ▼
  │            generateDailyFortune(user, date, pack)
  │              = rng(hashSeed(userId:date)) → scores·timeline·
  │                fragments·action·lucky  (결정론적)
  │                    │
  │                    ▼
  │            todayStore.set(date, fortune)  (MMKV 캐시)
  │            streakStore.checkIn(date)
  │            analytics: fortune_reveal {mode, cardOrder}
  │                    │
  │                    ▼
  │            홈 카드 렌더 (순서 = user.exp.cardOrder A/B/C)
  │
  ▼
사용자 상호작용
  ├─ 카드 탭        → analytics: card_tap {card, order_pos}
  ├─ 도메인 상세    → domain/[key] (전면 세션당 1회 + 전역 캡)
  ├─ 공유           → share.tsx (광고 없음, 딥링크 CTA)
  └─ 푸시 수신/오픈 → push_open {slot, trend} → 홈 재진입
```

핵심: **생성은 reveal 시점 1회뿐.** 이후 같은 날 재진입은 전부 캐시. 푸시·타임라인은 이미 생성된 곡선을 "들여다보는" 행위이지 재생성이 아니다.

### 1.3 폴더 구조 (구현 대상)

```
lumi-app/
├── app/                          # expo-router 화면
│   ├── _layout.tsx               # 루트 레이아웃 · i18n/store 초기화 · 폰트
│   ├── onboarding.tsx            # S0
│   ├── index.tsx                 # S1 홈 (★ A/B 실험 화면)
│   ├── domain/[key].tsx          # S2 도메인 상세
│   ├── share.tsx                 # S3 공유카드
│   └── settings.tsx              # S4 설정
├── src/
│   ├── engine/                   # ★ 로케일 무관
│   │   ├── seed.ts               # hashSeed · rng (결정론)
│   │   ├── generate.ts           # generateDailyFortune (조합 엔진)
│   │   ├── timeline.ts           # buildTimeline (슬롯 score/trend)
│   │   └── labels.ts             # toBand · DOMAIN_LABELS · trend 토큰
│   ├── content/                  # ★ 로케일별 네이티브 집필
│   │   ├── ko/{fragments,actions,lucky,timeline,push}.json
│   │   └── vi/{...}.json         # P4 (스키마 동일, 텍스트만 교체)
│   ├── i18n/                     # ★ UI 문자열 (1:1 번역 키)
│   │   ├── index.ts              # i18next 초기화
│   │   ├── ko.json
│   │   └── vi.json
│   ├── analytics/
│   │   ├── events.ts             # 이벤트 정의/타입 안전 래퍼
│   │   └── experiment.ts         # A/B 변형 배정·로깅
│   ├── notifications/
│   │   └── scheduler.ts          # 로컬 푸시 예약 (무백엔드)
│   ├── ads/
│   │   ├── AdMobConfig.ts        # unit ID (테스트/실 분기)
│   │   ├── useInterstitial.ts    # 전면 + 전역 빈도 캡 ★
│   │   └── BannerAd.tsx          # 적응형 배너
│   ├── share/
│   │   └── ShareCard.tsx         # 고정 구조 공유 이미지
│   ├── store/
│   │   ├── userStore.ts          # 프로필·로케일·A/B (Zustand+MMKV)
│   │   ├── streakStore.ts        # 연속방문
│   │   └── todayStore.ts         # 오늘의 DailyFortune 캐시
│   ├── components/               # 디자인 핸드오프 (Claude Code Design)
│   │   ├── ScoreGauge.tsx · Timeline.tsx · DomainCard.tsx
│   │   ├── ActionBox.tsx · LuckyItems.tsx · StreakBadge.tsx
│   └── lib/
│       ├── date.ts               # 로컬 자정 기준 날짜 키 (YYYY-MM-DD)
│       └── deeplink.ts           # 공유 딥링크 생성/파싱
├── app.config.ts                 # Expo 설정 · 환경별 ID
└── package.json
```

### 1.4 기술 스택 결정 (확정)

| 영역 | 선택 | 이유 |
|------|------|------|
| 프레임워크 | React Native + **Expo** | OTA 콘텐츠 즉시 갱신 = 검증 반복의 핵심 |
| 네비게이션 | **expo-router** | 파일 기반 라우팅, 딥링크 용이 |
| 상태 | **Zustand** | 경량, 보일러플레이트 최소 |
| 저장 | **react-native-mmkv** | 동기 KV, 빠름, 무백엔드 |
| 분석 | **Firebase Analytics** | 무료·Expo 호환·A/B 분해 분석 |
| 광고 | **react-native-google-mobile-ads** | AdMob 전면/배너/리워드 |
| 푸시 | **expo-notifications** | 로컬 스케줄, 서버 불필요 |
| i18n | **i18next + expo-localization** | UI 문자열 키 관리 + 로케일 자동 감지 |

> ⚠️ Expo 호환성: `react-native-google-mobile-ads`, `react-native-mmkv`는 네이티브 모듈이므로 **Expo Dev Client / EAS Build** 필요 (Expo Go 불가). D1 스캐폴딩에서 dev client 설정.

---

## 2. 데이터 계약 (타입)

엔진과 UI가 공유하는 단일 진실. `src/engine/types.ts`에 정의하고 전 레이어가 import.

```ts
// ── 도메인 원시 타입 ──────────────────────────────
type DomainKey = 'overall' | 'work' | 'money' | 'love' | 'health';
type Band      = 'good' | 'mid' | 'caution';        // 점수 구간
type Persona   = 'office' | 'student' | 'general';  // = user.mode
type Slot      = 'morning' | 'noon' | 'evening';
type Trend     = 'up' | 'flat' | 'down';
type Locale    = 'ko' | 'vi';
type CardOrder = 'A' | 'B' | 'C';                   // A/B 실험 변형

// ── 유저 ─────────────────────────────────────────
interface User {
  id: string;                  // uuid (시드 입력값)
  locale: Locale;              // 콘텐츠 팩/번역 선택
  mode: Persona;               // 기본 'general'
  birthYear?: number;
  ageVerified13plus: boolean;
  notify: { enabled: boolean; slots: Slot[] };
  exp: { cardOrder: CardOrder };   // ★ 온보딩에서 1회 배정·고정
  createdAt: string;           // ISO
}

// ── 오늘의 운세 (엔진 출력) ───────────────────────
interface DailyFortune {
  userId: string;
  date: string;                // 'YYYY-MM-DD' (로컬 자정 기준)
  seed: number;                // hashSeed(userId:date)
  scores: Record<DomainKey, number>;   // 1~100
  timeline: TimelineSlot[];            // morning/noon/evening
  fragments: Record<DomainKey, string>;// 선택된 콘텐츠 텍스트
  action: { text: string; domain: DomainKey; timeHint?: string };
  lucky: { color: string; number: number; menu: string };
}

interface TimelineSlot {
  slot: Slot;
  score: number;
  level: 1 | 2 | 3 | 4 | 5;    // 게이지 단계
  trend: Trend;                // 직전 슬롯 대비 상대 흐름
  comment: string;             // 콘텐츠 팩에서 선택
}

// ── 콘텐츠 팩 스키마 (로케일 무관 구조) ────────────
interface Fragment  { id: string; domain: DomainKey; band: Band; persona: Persona; text: string; }
interface ActionItem{ id: string; domain: DomainKey; persona: Persona; text: string; timeHint?: string; }

// ── 연속 방문 ─────────────────────────────────────
interface Streak { current: number; longest: number; lastCheckDate: string; checkedDates: string[]; }
```

### 2.1 콘텐츠 팩 JSON 형식 (`content/{locale}/*.json`)

엔진은 이 스키마만 안다. 텍스트는 시장별 네이티브 집필(번역 ❌).

```jsonc
// fragments.json — 도메인×band×persona 조합 풀
[
  { "id": "f_work_caution_office_01", "domain": "work", "band": "caution",
    "persona": "office", "text": "오전 회의는 결론을 미루세요. 오후에 흐름이 풀립니다." }
]
// actions.json — 오늘의 행동 1개 후보 풀
[ { "id": "a_money_general_03", "domain": "money", "persona": "general",
    "text": "충동구매 장바구니는 하루 묵혔다 결정", "timeHint": "저녁" } ]
// lucky.json — 색/숫자/메뉴 후보
{ "colors": ["청록","살구"], "numbers": [3,7,9], "menus": ["비빔밥","국수"] }
// timeline.json — 슬롯 comment 풀 (trend별)
{ "up": ["흐름이 오릅니다"], "flat": ["잔잔합니다"], "down": ["잠시 숨 고르기"] }
// push.json — 푸시 문구 (trend 키로 분기, 방향만 노출)
{ "morning": { "up": "오늘 아침 기운이 오르네요 ☀️", "down": "차분히 시작해요" } }
```

콘텐츠 분량 목표(ko): general ~450 + office/student 핵심도메인 ~360 + actions ~200 ≈ **1,000개**. Claude 셀 단위 생성 후 사람 검수.

---

## 3. 엔진 (로케일 무관 — 재사용 코어)

### 3.1 결정론 시드 (`seed.ts`) — 완성형, 그대로 사용

```ts
export function hashSeed(s: string): number {
  let h = 1779033703 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}
export function rng(seed: number) {            // mulberry32
  let s = seed;
  return () => {
    s |= 0; s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
```

### 3.2 생성 파이프라인 (`generate.ts`) — 의사코드

```ts
// 입력: user, date('YYYY-MM-DD'), pack(=content/{locale} 로드한 객체)
// 출력: DailyFortune  ·  순수함수(동일 입력 → 동일 출력)
export function generateDailyFortune(user, date, pack): DailyFortune {
  const seed = hashSeed(`${user.id}:${date}`);
  const rand = rng(seed);
  const persona = user.mode;
  const domains: DomainKey[] = ['overall','work','money','love','health'];

  // 1) 점수: 두 난수 평균 → 중앙 편향(극단값 억제, 신뢰감)
  const scores = {} as Record<DomainKey, number>;
  for (const d of domains) scores[d] = Math.round(((rand()+rand())/2)*99)+1;

  // 2) 페르소나 보정: office/student는 총운에 work 가중
  if (persona !== 'general')
    scores.overall = Math.round(scores.overall*0.6 + scores.work*0.4);

  // 3) 타임라인(슬롯별 score/trend) — §3.3
  const timeline = buildTimeline(rand, scores.overall, pack);

  // 4) 각 도메인 fragment 선택 (페르소나 우선, general 폴백)
  const fragments = {} as Record<DomainKey,string>;
  for (const d of domains)
    fragments[d] = pickFragment(rand, pack, d, toBand(scores[d]), persona);

  // 5) 오늘의 행동: 50% 약점 도메인 / 50% 강점 도메인 포커스
  const focus = rand() < 0.5 ? lowestDomain(scores) : highestDomain(scores);

  return { userId: user.id, date, seed, scores, timeline, fragments,
           action: pickAction(rand, pack, focus, persona),
           lucky:  pickLucky(rand, pack) };
}

const toBand = (s:number): Band => s>=67 ? 'good' : s>=34 ? 'mid' : 'caution';

// 페르소나 우선 + 풀 부족 시 general 폴백 (반복 회피 위해 최소 5개 확보)
function pickFragment(rand, pack, domain, band, persona): string {
  let pool = pack.fragments.filter(f =>
    f.domain===domain && f.band===band && f.persona===persona);
  if (pool.length < 5)
    pool = pool.concat(pack.fragments.filter(f =>
      f.domain===domain && f.band===band && f.persona==='general'));
  return pool[Math.floor(rand()*pool.length)].text;
}
```

### 3.3 타임라인 (`timeline.ts`) — 의사코드

```ts
// 총운을 앵커로 morning→noon→evening 곡선 생성.
// trend는 "직전 슬롯 대비 상대 흐름" — 절대 거짓 인상 만들지 않음(푸시 정직성).
function buildTimeline(rand, overall, pack): TimelineSlot[] {
  const base = [overall + jitter(rand,-15,15),   // morning
                overall + jitter(rand,-15,15),   // noon
                overall + jitter(rand,-15,15)];   // evening (clamp 1~100)
  return base.map((score, i, arr) => {
    const prev = i===0 ? overall : arr[i-1];
    const trend: Trend = score>prev+5 ? 'up' : score<prev-5 ? 'down' : 'flat';
    return { slot: SLOTS[i], score: clamp(score),
             level: toLevel(score), trend,
             comment: pick(rand, pack.timeline[trend]) };
  });
}
```

### 3.4 라벨/토큰 (`labels.ts`)

```ts
// 페르소나별 도메인 라벨 (work 라벨 가변) — UI는 DOMAIN_LABELS[mode][key] 사용
export const DOMAIN_LABELS: Record<Persona, Record<DomainKey,string>> = {
  office:  { overall:'총운', work:'직장운', money:'재물운', love:'애정운', health:'건강운' },
  student: { overall:'총운', work:'학업운', money:'재물운', love:'애정운', health:'건강운' },
  general: { overall:'총운', work:'일·학업운', money:'재물운', love:'애정운', health:'건강운' },
};
// 단, 위 한국어 라벨도 최종적으로는 i18n 키 경유 권장(베트남 대비).
export const TREND_TOKEN = { up:'▲', flat:'■', down:'▼' };
export const BAND_COLOR  = { good:'token.good', mid:'token.mid', caution:'token.caution' };
```

### 3.5 유닛테스트 계약 (D2 필수)

- **결정론:** `generateDailyFortune(u, '2026-07-01', pack)`를 100회 호출 → 전부 동일 객체.
- **다른 날 다른 결과:** 연속 7일 시드 → scores 분포가 고르게 변함(전부 동일/단조 ❌).
- **폴백:** persona 풀이 비어도 general에서 선택, throw 없음.
- **band 경계:** 점수 33/34/66/67 → caution/mid/mid/good 정확히 분기.
- **clamp:** 모든 score·slot.score ∈ [1,100].

---

## 3.6 분석 이벤트 (`analytics/events.ts`)

타입 안전 래퍼로만 발화(문자열 오타 방지). 모든 이벤트에 A/B `cardOrder` 동봉.

| 이벤트 | 파라미터 | 보는 것 |
|--------|---------|---------|
| `fortune_reveal` | mode, cardOrder | 핵심 활성화 |
| `card_tap` | card, order_pos, cardOrder | ★ 어떤 카드를 제일 보나 |
| `domain_view` | domain | 도메인 관심도 |
| `share_tap` / `share_complete` | — | 공유율(소표본 핵심) |
| `push_open` | slot, trend | 푸시 오픈율(소표본 핵심) |
| `ad_impression` | placement | 노출률 |
| `session_start` | — | DAU·리텐션 파생 |
| `drop_off` | screen | 이탈 지점 |

A/B 배정(`experiment.ts`): `assignCardOrder(userId)` = userId 해시 → A/B/C 균등 배정, 온보딩 1회 저장. **소표본(100명) 해석 원칙:** 재방문 여부 > 푸시 오픈율 > 공유율 > 정성 피드백. D7·A/B 유의성은 ❌ → "방향성"으로만.

---

## 4. 화면 플로우 & 네비게이션

### 4.1 유저 플로우 (생애 첫 실행 → 일상 루프)

```
[최초 실행]
  expo-localization → locale 감지(ko/vi)
        │
        ▼
  ┌─────────────────────────────────────────────┐
  │ S0 온보딩 (광고 없음)                          │
  │  ① 모드 선택 3카드 (직장인/학생/공통)          │
  │  ② 생년 입력 → 13세+ 연령 게이트              │
  │  ③ 알림 슬롯 선택 (기본 1~2개)                │
  │  ④ experiment.assignCardOrder() → A/B/C 저장 │
  └───────────────┬─────────────────────────────┘
                  │ user 저장(MMKV) · 푸시 권한 옵트인
                  ▼
  ┌─────────────────────────────────────────────┐
  │ S1 홈 (첫 진입 = 미생성 상태)                  │
  │  CTA "오늘의 운세 확인하기"                    │
  └───────────────┬─────────────────────────────┘
                  │ 탭 → [전면광고 1회] → 생성 → reveal
                  ▼
       ┌──── 홈 (reveal 완료) ◄────────────┐
       │                                    │ (재진입: 캐시 즉시)
       ├─→ S2 도메인 상세 (전면 세션1회)    │
       ├─→ S3 공유카드 (광고X, 딥링크)      │
       └─→ S4 설정                          │
                  ▲                          │
                  │   [로컬 푸시] slot 시각 ─┘
                  │   "방향만" 노출 → 탭 → 홈 재진입
            [일상 루프: 하루 3~5회 재방문 목표]
```

### 4.2 네비게이션 그래프 (expo-router)

```
app/_layout.tsx (Stack)
  ├─ onboarding         (user 없으면 강제 진입, 헤더 숨김)
  ├─ index              (홈, 기본 진입점)
  ├─ domain/[key]       (push, 헤더 도메인명)
  ├─ share              (modal presentation)
  └─ settings           (push)

가드: _layout에서 userStore.hydrated && user==null → redirect('/onboarding')
딥링크: lumi://fortune?ref=<userId> → index (친구 운세 보기 CTA 착지)
```

---

## 5. 화면별 와이어프레임 + 컴포넌트 트리

> 와이어프레임은 레이아웃 의도 전달용. 실제 비주얼·토큰은 Claude Code Design 핸드오프(§7). 모든 텍스트는 `t()` 키.

### S0. 온보딩 `onboarding.tsx`

```
┌───────────────────────────────┐
│  LUMI                          │   ← 브랜드 (i18n: app.name)
│  시간대별 오늘의 운세           │   ← t('onboarding.tagline')
│                                │
│  당신은?                        │   ← t('onboarding.modeQ')
│  ┌────┐ ┌────┐ ┌────┐         │
│  │직장 │ │학생 │ │공통 │  ◄ 3카드 선택 (기본 공통)
│  │ 인 │ │    │ │    │         │
│  └────┘ └────┘ └────┘         │
│                                │
│  태어난 해   [ 1995 ▾ ]        │   ← 연령 게이트(13+)
│                                │
│  알림 받을 시간                 │
│  [✓아침] [✓점심] [ 저녁]       │   ← 슬롯 토글(기본 1~2)
│                                │
│        [  시작하기  ]          │   ← CTA → 권한요청 → 홈
└───────────────────────────────┘
```
```
<OnboardingScreen>
 ├─ <Brand/>
 ├─ <ModeSelector value mode onChange/>      // 3 카드
 ├─ <BirthYearPicker/>  → ageVerified13plus
 ├─ <SlotToggles slots/>
 └─ <PrimaryButton onPress={submit}>          // assignCardOrder + 권한 + save
```

### S1. 홈 `index.tsx` — ★ A/B 실험 화면

```
미생성 상태:                    reveal 상태 (cardOrder=A 예시):
┌─────────────────────┐        ┌─────────────────────┐
│ 2026.07.01  화       │        │ 2026.07.01  화  🔥3  │ ← 날짜 + StreakBadge
│                     │        │ ┌─────────────────┐ │
│                     │        │ │   총운  82      │ │ ← ScoreGauge (A: 최상단)
│      ☀️             │        │ │   ◍◍◍◍◍ good    │ │
│   오늘의 운세를      │        │ └─────────────────┘ │
│   확인해보세요       │        │ 아침 ▲ 점심 ■ 저녁▼ │ ← Timeline (가로 3슬롯)
│                     │        │ ┌───┬───┬───┬───┬─┐│
│                     │        │ │총운│직장│재물│애정│건│← DomainCard ×5 (가로 스크롤)
│  [오늘의 운세 확인] │        │ └───┴───┴───┴───┴─┘│
│                     │        │ ┌─────────────────┐ │
│                     │        │ │ 오늘의 행동      │ │ ← ActionBox
│                     │        │ │ "점심 산책 10분"│ │
│─────────────────────│        │ └─────────────────┘ │
│   [ 배너 광고 ]      │        │ 행운: 청록·7·비빔밥 │ ← LuckyItems
└─────────────────────┘        │   [친구에게 공유]   │
                               │─────────────────────│
                               │   [ 배너 광고 ]      │
                               └─────────────────────┘

카드 렌더 순서 = user.exp.cardOrder:
  A: 총운 먼저   B: 오늘의 행동 먼저   C: 시간대별 먼저
```
```
<HomeScreen>
 ├─ <Header date streak/>
 ├─ if !revealed → <RevealCTA onPress={reveal}/>     // 탭→전면→generate
 └─ if revealed:
     └─ <CardStack order={user.exp.cardOrder}>       // ★ 순서가 실험 변수
         ├─ <ScoreGauge score band/>          card="overall"
         ├─ <Timeline slots/>                 card="timeline"
         ├─ <DomainCardRow domains onTap/>    card="work|money|love|health"
         ├─ <ActionBox action/>               card="action"
         └─ <LuckyItems lucky/> + <ShareButton/>
     └─ <BannerAd/>  // 전면 노출 중엔 숨김
```
각 카드 탭 → `card_tap {card, order_pos}` 로깅. order_pos = 해당 변형에서의 렌더 위치.

### S2. 도메인 상세 `domain/[key].tsx`

```
┌─────────────────────┐
│ ‹  직장운            │  ← 헤더 DOMAIN_LABELS[mode]
│                     │
│      74             │  ← 큰 점수
│   ◍◍◍◍◍  good       │
│                     │
│ fragment 전문…       │  ← 선택된 콘텐츠 (band 톤)
│ 오전 회의는 결론을   │
│ 미루세요. 오후에…    │
│                     │
│ 💡 행동 팁           │  ← timeHint 있으면 표시
│ ◀ 총운  재물운 ▶    │  ← 도메인 스위처
└─────────────────────┘
진입 시 전면광고 (세션당 1회 + 전역 캡 §6)
```
```
<DomainDetailScreen key=useLocalSearchParams>
 ├─ <ScoreHeader score band label/>
 ├─ <FragmentBody text/>
 ├─ <ActionTip action? />
 └─ <DomainSwitcher prev next/>     // domain_view 로깅
```

### S3. 공유카드 `share.tsx` (바이럴 + 검증, 광고 없음)

```
┌─────────────────────┐   고정 구조 (변형 금지):
│       총운           │    · [총운 82] 大
│        82           │    · 오늘의 행동 "…"
│    ◍◍◍◍◍            │    · 행운숫자 7
│                     │    · 오늘의 흐름 ▲■▼
│ 오늘의 행동          │    · [친구 운세 보기] 딥링크 CTA
│ "점심 산책 10분"    │
│                     │   share_tap → 캡처/공유 시트
│ 행운숫자 7           │   share_complete → 완료 로깅
│ 흐름  ▲ ■ ▼         │
│ ───────────────     │
│  LUMI · lumi.app    │
│  [친구 운세 보기]    │  ← deeplink.build(userId)
└─────────────────────┘
```
```
<ShareScreen>
 ├─ <ViewShot ref>            // 이미지 캡처 대상
 │   └─ <ShareCard fortune/>  // 고정 레이아웃
 ├─ <ShareButton onPress={capture+share}/>  // share_tap
 └─ deeplink CTA
```

### S4. 설정 `settings.tsx`

```
┌─────────────────────┐
│ 설정                 │
│ 모드          공통 ▾ │
│ 태어난 해     1995 ▾ │
│ 알림   [✓아침 점심…] │
│ 광고 개인화 동의 [⊙] │ ← 동의/철회 (eCPM·정책 직결)
│ 개인정보 처리방침 ›  │
│ 버전 1.0.0          │
└─────────────────────┘
(베타에선 locale 전환 자동, 수동 토글 없음)
```

### S6. 로컬 푸시 `notifications/scheduler.ts` (차별점 #7)

```
자정 → 오늘 시드 계산 → 슬롯별 trend 산출 → 슬롯 시각에 로컬 알림 예약(무백엔드)
디폴트 시각: 아침 08:30 / 점심 11:50 / 저녁 17:30
문구 원칙(push.json, trend 키 분기):
  · 방향(상승/하락)만 노출, 행동·팁은 숨겨 오픈 유도
  · "변동"은 곡선상 상대 흐름 → 거짓 인상 금지(정직성)
  · 권한 옵트인, 기본 1~2회/일
탭 → push_open {slot, trend} → 홈 재진입
```

---

## 6. 광고 배분 (수익 ON · 과다 ❌ · 자연 균형)

테스트 기간에도 광고를 **켜고 실제 소액 수익**을 받는다. 단 가치 제공 직후의 자연 전환에만, 전역 빈도 캡으로 균형 → "광고 붙은 실제 경험"의 리텐션까지 검증.

| 위치 | 포맷 | 트리거 | 캡 |
|------|------|--------|-----|
| 홈 운세 reveal | 전면 | "운세 확인" 탭 | 1회/일 |
| 도메인 상세 진입 | 전면 | 상세 진입 | 세션당 1회 + 전역 캡 |
| 홈 하단 | 적응형 배너 | 상시 | 저강도 기본 수익 |
| (P2) 내일 운세 미리보기 | 리워드 | 자발적 | 자발적 |

**전역 빈도 캡 (`useInterstitial.ts` — 자연 균형의 핵심):**

```ts
// 전역 가드 — 모든 전면 노출은 이 훅을 거친다
const CAP = { perDay: 3, minGapSec: 100 };  // 90~120초 사이
function canShowInterstitial(state, now): boolean {
  if (state.todayCount >= CAP.perDay) return false;          // 하루 2~3회
  if (now - state.lastShownAt < CAP.minGapSec*1000) return false; // 연속 금지
  return true;
}
// 규칙: 앱 시작/종료 시 전면 ❌ (정책 위반·게재중단 위험)
//       전면 노출 동안 배너 일시 숨김 · preload로 지연 0
```
→ 체감: 하루 전면 1~2개 + 상시 배너. 운세앱으로선 자연스러운 수준.

**수익 & 안전:**
- 테스트 빌드도 **실제 AdMob unit ID**로 소액 수익. **단 본인/팀 기기엔 반드시 테스트 ID** (자기 클릭=무효 트래픽=계정 정지).
- `ad_impression` + AdMob↔Firebase 연동으로 노출·수익 추적, **동시에 리텐션이 광고로 꺾이는지 모니터** → 꺾이면 캡을 더 조임.

**연령/정책 (6.5):** 타깃 13세+, `child-directed=false`(현행 SDK는 `setAgeRestrictedTreatment` 권장, 버전 확인), Families 미등록, 애플 Kids 금지. 출시 직전 AdMob/Play 최신 정책 재확인.

---

## 7. 디자인 핸드오프 (Claude Code Design)

- 대상 화면: 온보딩 · 홈(카드 순서는 A/B 변수) · 도메인 상세 · 공유카드(§S3 고정구조)
- **모든 텍스트는 `t()` 키 주입 = 하드코딩 금지.** 도메인 라벨은 `DOMAIN_LABELS[mode]`
- 토큰: band 색(good/mid/caution) · trend(▲■▼) · 게이지 레벨(1~5)
- 톤: 깨끗·가벼운 Material 3 (베트남 시장의 "도배광고·과권한 레거시" 대비 반사이익 설계)

---

## 8. 구현 순서 (Claude Code 착수 — Phase 1, 1~2주)

각 단계는 **이전 단계 산출물 위에서만** 진행. 엔진(D2)은 UI(D3)와 독립이므로 병렬 가능.

### D1 — 스캐폴딩 & 인프라
- [ ] Expo 앱 생성 + **Dev Client / EAS Build** 설정(네이티브 모듈용)
- [ ] expo-router · Zustand · MMKV · i18next · expo-localization 설치/초기화
- [ ] Firebase Analytics 연결, `app.config.ts` 환경 분기(테스트/실 ID)
- [ ] AdMob **테스트 ID** + `child-directed=false` 설정
- [ ] `_layout.tsx` 라우팅 가드(user 없으면 온보딩)
- ✅ 검증: 빈 앱 실행, `session_start` 이벤트 Firebase 콘솔 확인

### D2 — 엔진 (UI와 병렬 가능)
- [ ] `types.ts` 데이터 계약 확정
- [ ] `seed.ts`(완성형 복붙) · `generate.ts` · `timeline.ts` · `labels.ts`
- [ ] **유닛테스트(§3.5)**: 결정론·날짜변화·폴백·band경계·clamp
- ✅ 검증: 테스트 전부 통과 = 엔진 신뢰 확보

### D3 — 화면
- [ ] S0 온보딩(3모드·연령게이트·슬롯·`assignCardOrder`)
- [ ] S1 홈: 미생성 CTA → reveal → `<CardStack order>` (A/B/C 분기)
- [ ] S2 도메인 상세 + 스위처
- [ ] 컴포넌트(ScoreGauge·Timeline·DomainCard·ActionBox·LuckyItems·StreakBadge)
- ✅ 검증: 같은 날 재진입 시 캐시 즉시 표시, 카드 순서가 변형별로 다름

### D4 — 광고 + 푸시 + 분석 계측
- [ ] `useInterstitial.ts`(전역 캡) · `BannerAd.tsx`
- [ ] reveal 전면 1회/일 · 도메인 전면 세션1회 연결
- [ ] `scheduler.ts` 로컬 푸시(슬롯 시각·trend 분기·권한 옵트인)
- [ ] `events.ts` 전 이벤트 계측 + 모든 이벤트에 `cardOrder` 동봉
- ✅ 검증: card_tap·push_open·share·ad_impression Firebase에서 발화 확인, 전역 캡 동작

### D5 — 공유 + 디자인 머지
- [ ] `ShareCard.tsx` 고정구조 + ViewShot 캡처 + 딥링크
- [ ] `deeplink.ts` 생성/파싱(친구 운세 보기 착지)
- [ ] Claude Code Design 비주얼/토큰 머지
- ✅ 검증: 공유 이미지 캡처, 딥링크 재진입 정상

### D6 — 콘텐츠 투입
- [ ] `content/ko/*.json` ~1,000개 생성(§2.1 셀 단위) + 사람 검수
- [ ] 매핑/폴백/trend QA (빈 풀·반복·오톤 없는지)
- ✅ 검증: 7일 시뮬레이션에서 반복·누락·band 불일치 0

### D7 — 배포
- [ ] Play **내부테스트** 트랙 배포(타깃 13+, 처리방침)
- [ ] 출시 전 체크리스트(§9) 통과
- [ ] 지인·커뮤니티 ~100명 모집
- ✅ 검증: 실기기에서 전체 플로우 + 이벤트 + 광고(테스트 ID) 정상

### Phase 2~4 (요약 — `fortune-app-spec.md` §7 참조)
- **P2** 라이브 운영 1~2개월: 재방문/푸시/공유 먼저, OTA로 JSON 매일 반복
- **P3** 베트남 시장조사(병행): tử vi 경쟁앱·키워드·음력 관습
- **P4** 베트남 확장: 엔진 0수정, `content/vi/`+`i18n/vi.json`+ASO 교체 + **음력 달력 허브 모듈 추가**. 착수 전 3~5일 검증 게이트(현지인 인터뷰) 필수.

---

## 9. 출시 전 체크리스트
1. **LUMI** 스토어·상표 중복 확인 (흔한 이름)
2. AdMob 실 ID + `child-directed=false` + Play 타깃 13+
3. Firebase 이벤트 발화 검증(특히 card_tap·push_open·share)
4. A/B 배정이 A/B/C 고르게 분포되는지
5. **i18n 하드코딩 텍스트 0** (베트남 확장 전제)
6. 푸시 권한 거부 케이스 정상 동작
7. 처리방침(무수집·익명) + 출시 직전 정책 재확인

---

## 10. 베트남 확장 시 추가되는 것만 (P4 미리보기)

> 한국판과 **제품 모양이 다름** — "번역"이 아니다. 자세한 시장 인텔은 `fortune-app-spec.md` §11.

- 데일리 앵커가 운세가 아니라 **음력 달력**. → `app/calendar.tsx` + 음력 변환·길흉일(ngày tốt/xấu)·황도시 모듈 **추가**.
- 구조: 음력 달력(고빈도 허브) 전면 → 일별 셀에 개인화 운세(일진/Can-Chi) 얹기.
- 엔진/시드/조합 파이프라인 **재사용(0수정)**. 추가분은 달력 모듈뿐.
- 규제 준수 설계(이미 천성적 저위험): 익명·무백엔드·무로그인. 광고 개인화 동의 + 처리방침만 정확히.
  - Decree 342(2026-02-15): 동영상/리워드 광고 **5초 후 1동작 스킵 필수**, App Open 광고 지양.
  - Decree 356 + PDPL(2026-01-01, 역외 적용): 강제 로그인/신분증 금지, 자발 동의, 데이터 최소화.

---

## 부록 A. "지금 바로 시작" 한 줄 요약 (Claude Code 첫 프롬프트용)

> `fortune-app-spec.md`(스펙)와 `lumi-plan-v1.md`(본 문서)를 컨텍스트로,
> **D1 스캐폴딩**부터 시작한다. 불변 원칙 3가지(엔진 로케일 무관 / UI 텍스트 하드코딩 0 / 하루 고정 시드)를 모든 커밋에서 준수.
> 엔진(D2)은 콘텐츠 없이 더미 팩으로 유닛테스트까지 끝낸 뒤 화면(D3)에 연결한다.
