# LUMI — 운세앱 개발 스펙 (Claude Code 인수인계용)

> **앱 이름:** LUMI (언어 중립 브랜드 — 한국→베트남→동아시아 확장에도 그대로 유지)
> **이 빌드의 목적 = 검증 프로토타입.** 한국판은 "돈 버는 사업"이 아니라 **재사용 코어(엔진·광고·푸시·공유·리텐션)를 검증하는 랩**이다. 본 시장은 베트남(같은 사주 시스템 = tử vi).
> 무자본·무백엔드. 1~2주 빌드 → 소규모 공개 테스트.

---

## 0. 목적 & 성공 기준 (돈 아님, 검증임)

전체 개발의 80~90%는 국가가 바뀌어도 재사용된다(엔진/광고/푸시/공유/리텐션). 국가마다 바뀌는 건 콘텐츠·언어·문화·ASO뿐. **한국판으로 코어를 검증하면 베트남판은 "번역+ASO 교체"만 남는다.**

**한국판 성공 기준 (월 매출 ❌ → UX·리텐션 정답 찾기 ✅):**
- 테스터 ~100명 확보(지인+커뮤니티), Play **내부/비공개 테스트 트랙**
- 작은 표본에서 **읽히는 지표 우선**: 재방문 여부, 푸시 오픈율, 공유율, 정성 피드백
- 참고 지표(표본 커지면): D1/D7 리텐션, DAU, 광고 노출률, 이탈 지점
- **핵심 실험: 어떤 카드를 가장 많이 보는가** (총운 / 오늘의 행동 / 시간대별) → A/B로 계측

> ⚠️ 100명으론 D7·A/B가 통계적으로 안 나온다. 방향성 신호로만 해석. OTA로 매일 JSON 고쳐 빠르게 반복하는 게 진짜 무기.

---

## 0.1 핵심 차별점 (검증 대상)

| # | 차별점 | 효과 가설 | MVP |
|---|--------|----------|-----|
| 1 | 시간대별 운세 타임라인 | 하루 3~5회 재방문 → 노출↑ | ✅ (검증 대상) |
| 2 | 오늘의 행동 1개 | 공유·기억·재방문 | ✅ |
| 3 | 메타데이터 조합형 엔진 | 콘텐츠 노동 최소화 | ✅ |
| 4 | 하루 고정 시드(결정론적) | 신뢰·공유 정합성 | ✅ |
| 7 | 시간대 변동 로컬 푸시 | 재오픈 핵심 훅 | ✅ |
| 5/6/8 | 리워드광고 / 위젯 / 히스토리 | P2 (ROI순 ①리워드 ②위젯 ③히스토리) | ⛔ |

**페르소나(공통 기본):** 직장인/학생/공통. work 라벨 가변(직장운/학업운/일·학업운). 콘텐츠는 general 베이스 + office/student 핵심 도메인 추가.
**연령:** 만 13세+ (개인화 광고 eCPM 보호, §6.5).

---

## 1. 기술 스택 & 구조

- **React Native (Expo)** — OTA로 콘텐츠 즉시 갱신(검증 반복의 핵심)
- **분석**: Firebase Analytics (무료·무백엔드·Expo 호환) ← 검증 필수
- **광고**: `react-native-google-mobile-ads`
- **푸시**: `expo-notifications` (로컬 스케줄)
- **i18n**: `i18next` + `expo-localization` (UI 문자열) / 콘텐츠는 로케일 팩(아래)
- **저장**: `react-native-mmkv` · **상태**: Zustand · **네비**: expo-router

```
lumi-app/
├── app/                       # 화면
│   ├── onboarding.tsx
│   ├── index.tsx              # 홈
│   ├── domain/[key].tsx
│   ├── share.tsx
│   └── settings.tsx
├── src/
│   ├── engine/                # 로케일 무관 (구조만 다룸)
│   │   ├── seed.ts
│   │   ├── generate.ts
│   │   ├── timeline.ts
│   │   └── labels.ts
│   ├── content/               # ★ 로케일별 콘텐츠 팩 (네이티브 집필)
│   │   ├── ko/{fragments,actions,lucky,timeline,push}.json
│   │   └── vi/{fragments,actions,lucky,timeline,push}.json   # 베트남판
│   ├── i18n/                  # ★ UI 문자열 (1:1 번역 키)
│   │   ├── ko.json
│   │   └── vi.json
│   ├── analytics/
│   │   ├── events.ts          # 이벤트 정의/래퍼
│   │   └── experiment.ts      # A/B 변형 배정·로깅
│   ├── notifications/scheduler.ts
│   ├── ads/{AdMobConfig,useInterstitial,BannerAd}.ts
│   ├── share/ShareCard.tsx
│   ├── store/{userStore,streakStore}.ts
│   ├── components/            # 디자인은 Claude Code Design
│   └── lib/{date,deeplink}.ts
├── app.config.ts
└── package.json
```

---

## 2. i18n 아키텍처 (두 층 분리 — 베트남 확장의 핵심)

운세앱 i18n은 **성격이 다른 두 층**으로 나눈다. 인라인 `{ko, vi, en}` 방식 ❌ (콘텐츠가 부풀고 "번역" 사고에 갇힘).

**(A) UI 문자열 — 키 기반, 1:1 번역**
버튼·라벨·에러 등. `t('home.checkFortune')` → `i18n/ko.json`, `i18n/vi.json`.
```json
// i18n/ko.json
{ "home.checkFortune": "오늘의 운세 확인하기", "home.todayAction": "오늘의 행동" }
// i18n/vi.json
{ "home.checkFortune": "Xem tử vi hôm nay", "home.todayAction": "Việc nên làm hôm nay" }
```

**(B) 운세 콘텐츠 — 로케일 팩, 시장마다 네이티브 집필 (번역 아님)**
fragment/action/lucky/push는 번역하지 않고 **각 시장 관습대로 새로 쓴다**(베트남 tử vi는 한국 문장의 번역이 아님). 엔진은 로케일 무관하게 **동일 스키마**(domain/band/persona)만 다룬다.
```
content/ko/fragments.json   ← 한국어 사주 톤
content/vi/fragments.json   ← 베트남어 tử vi 톤 (음력·길흉 정서)
```
→ 베트남판 = **엔진 0수정**, 콘텐츠 팩 + i18n 파일 + ASO만 교체.

```ts
// 로케일 활성화
const locale = user.locale; // 'ko' | 'vi'
const fragments = require(`../content/${locale}/fragments.json`);
```

---

## 3. 데이터 모델

```ts
interface User {
  id: string;                 // uuid (시드 입력)
  locale: 'ko' | 'vi';        // 콘텐츠 팩/번역 선택
  mode: 'office' | 'student' | 'general';   // 기본 general
  birthYear?: number;
  ageVerified13plus: boolean;
  notify: { enabled: boolean; slots: Array<'morning'|'noon'|'evening'> };
  exp: { cardOrder: 'A' | 'B' | 'C' };      // ★ A/B 카드순서 변형
  createdAt: string;
}

interface DailyFortune {
  userId: string; date: string; seed: number;
  scores: Record<DomainKey, number>;        // 1~100
  timeline: TimelineSlot[];
  fragments: Record<DomainKey, string>;
  action: { text: string; domain: DomainKey; timeHint?: string };
  lucky: { color: string; number: number; menu: string };
}

type DomainKey = 'overall'|'work'|'money'|'love'|'health';
type Band = 'good'|'mid'|'caution';
type Persona = 'office'|'student'|'general';

interface TimelineSlot {
  slot: 'morning'|'noon'|'evening';
  score: number; level: 1|2|3|4|5; trend: 'up'|'flat'|'down'; comment: string;
}
interface Fragment { id: string; domain: DomainKey; band: Band; persona: Persona; text: string; }
interface ActionItem { id: string; domain: DomainKey; persona: Persona; text: string; timeHint?: string; }
interface Streak { current: number; longest: number; lastCheckDate: string; checkedDates: string[]; }
```

---

## 4. 운세 생성 로직 (로케일 무관 엔진)

`(userId + date)` 고정 시드 → 같은 날 같은 사람 = 같은 결과. 콘텐츠는 활성 로케일 팩에서 선택.

```ts
// seed.ts
export function hashSeed(s: string): number {
  let h = 1779033703 ^ s.length;
  for (let i=0;i<s.length;i++){ h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h=(h<<13)|(h>>>19); }
  return h>>>0;
}
export function rng(seed:number){ let s=seed; return ()=>{ s|=0; s=(s+0x6D2B79F5)|0;
  let t=Math.imul(s^(s>>>15),1|s); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; }; }
```

```ts
// generate.ts (의사코드)
export function generateDailyFortune(user, date, pack) {       // pack = content/{locale}
  const rand = rng(hashSeed(`${user.id}:${date}`));
  const persona = user.mode;
  const domains = ['overall','work','money','love','health'];
  const scores = {};
  for (const d of domains) scores[d] = Math.round(((rand()+rand())/2)*99)+1;  // 중앙 편향
  if (persona!=='general') scores.overall = Math.round(scores.overall*0.6 + scores.work*0.4);
  const timeline = buildTimeline(rand, scores.overall, pack);  // 슬롯 score/trend
  const fragments = {};
  for (const d of domains) fragments[d] = pickFragment(rand, pack, d, toBand(scores[d]), persona);
  const focus = rand()<0.5 ? lowestDomain(scores) : highestDomain(scores);
  return { userId:user.id, date, seed:hashSeed(`${user.id}:${date}`),
           scores, timeline, fragments, action:pickAction(rand,pack,focus,persona), lucky:pickLucky(rand,pack) };
}
const toBand = s => s>=67?'good':s>=34?'mid':'caution';

// 페르소나 우선, general 폴백
function pickFragment(rand, pack, domain, band, persona){
  let pool = pack.fragments.filter(f=>f.domain===domain&&f.band===band&&f.persona===persona);
  if (pool.length<5) pool = pool.concat(pack.fragments.filter(f=>f.domain===domain&&f.band===band&&f.persona==='general'));
  return pool[Math.floor(rand()*pool.length)].text;
}
```

콘텐츠 분량(ko): general ~450 + office/student 핵심도메인 ~360 + actions ~200 ≈ 1,000개. Claude 셀 단위 생성 후 사람 검수.

---

## 5. 화면 설계 (+ A/B 카드순서)

### S0. 온보딩 `onboarding.tsx`
- 모드 3카드(공통 기본) · 생년(연령 게이트) · 알림 슬롯(기본 1~2개)
- **로케일 자동 감지**(`expo-localization`) → ko/vi
- **A/B 변형 배정**: `experiment.assignCardOrder(user.id)` → A/B/C 저장·로깅
- 광고 없음

### S1. 홈 `index.tsx` — ★ 실험 화면
- 총운 게이지 / 시간대 타임라인 / 도메인 카드 5 / 오늘의 행동 / 행운템 / 하단 배너
- **카드 렌더 순서 = `user.exp.cardOrder`**:
  - A: 총운 먼저 · B: 오늘의 행동 먼저 · C: 시간대별 먼저
- 최초 진입 CTA(`t('home.checkFortune')`) → **탭 시 전면광고 → reveal**. 재진입 캐시 즉시
- 광고: 운세 reveal 전면 + 적응형 배너 (배분·전역 캡은 §5.6)

### S2. 도메인 상세 `domain/[key].tsx`
- 점수 + fragment 전문 + 행동 팁 + 스위처 · 전면(세션당 1회, 전역 캡 §5.6)

### S3. 공유카드 `share.tsx` (바이럴 + 검증)
고정 구조: `[총운 82]` 大 / `오늘의 행동 "…"` / `행운숫자 7` / `오늘의 흐름 ▲■▼` / **[친구 운세 보기]** CTA(딥링크). 광고 없음. share_tap/share_complete 로깅.

### S4. 설정 `settings.tsx`
- 모드·생년·알림·광고 개인화 동의·처리방침. (locale 전환은 베타에선 자동)

### S6. 로컬 푸시 `notifications/scheduler.ts` (차별점 #7)
- 자정 시드→슬롯 시각 로컬 알림 예약(무백엔드). 디폴트 08:30/11:50/17:30
- 문구 원칙: 방향(상승/하락)만 노출, 행동·팁 숨겨 오픈 유도, "변동"은 곡선상 상대흐름(거짓 인상 회피). 푸시 템플릿은 `content/{locale}/push.json`, trend 키로 분기
- 기본 1~2회/일, 권한 옵트인

---

## 5.5 분석 & 검증 (Firebase Analytics)

**이벤트 택소노미** (`analytics/events.ts`):
| 이벤트 | 파라미터 | 무엇을 보나 |
|--------|---------|------------|
| `fortune_reveal` | mode, cardOrder | 핵심 활성화 |
| `card_tap` | card(overall/action/timeline/work…), order_pos | **어떤 카드를 제일 보나** |
| `domain_view` | domain | 도메인 관심도 |
| `share_tap` / `share_complete` | — | 공유율(소표본 핵심 지표) |
| `push_open` | slot, trend | 푸시 오픈율(소표본 핵심) |
| `ad_impression` | placement | 노출률 |
| `session_start` | — | DAU·리텐션 파생 |
| `drop_off` | screen | 이탈 지점 |

- **A/B (카드순서 A/B/C)**: `experiment.ts`에서 userId 해시로 배정·로컬 저장, 모든 이벤트에 `cardOrder` 동봉 → Firebase에서 분해 분석
- **소표본 해석 원칙**: 100명에선 D7·A/B 유의성 ❌. 우선순위 = 재방문 여부 > 푸시 오픈율 > 공유율 > 정성 피드백. A/B는 "방향성"으로만.

---

## 5.6 광고 배분 (수익 ON · 과다 ❌ · 자연 균형)

테스트(약 1~2개월)라도 광고는 **켜고 실제 소액 수익을 받는다.** 단 과다 노출 금지 — 사용자가 가치를 받은 직후의 자연 전환에만, 전역 빈도 캡으로 균형. 이러면 **"광고 붙은 실제 경험"의 리텐션까지 함께 검증**된다(광고 끈 프로토타입보다 정직한 신호).

| 위치 | 포맷 | 트리거 | 캡 |
|------|------|--------|----|
| 홈 운세 reveal | 전면 | "운세 확인" 탭(가치 직후 자연 전환) | 1회/일 (기대된 순간) |
| 도메인 상세 진입 | 전면 | 상세 진입 | 세션당 1회 + 전역 캡 |
| 홈 하단 | 적응형 배너 | 상시 | 저강도 기본 수익 |
| (P2) 내일 운세 미리보기 | 리워드 | 자발적 | 자발적 |

**전역 빈도 캡 (`useInterstitial.ts` — 자연 균형의 핵심):**
- 전면 **하루 최대 2~3회**
- 전면 간 **최소 90~120초** 간격(연속 노출 금지)
- 직전 전면 이후 일정 화면 전환 경과 후에만 다음 전면 허용
- 전면 노출 동안 배너 일시 비표시 · preload로 지연 0
- 앱 시작/종료 시 전면 ❌ (정책 위반·게재 중단 위험)

→ 일반 사용자 체감: 하루 전면 1~2개 + 상시 배너. 운세앱으로선 자연스러운 수준.

**수익 & 검증:**
- 테스트 빌드는 **실제 AdMob unit ID**로 소액 수익 수령. **단 본인/팀 기기엔 반드시 테스트 ID** (자기 클릭=무효 트래픽=계정 정지 위험)
- `ad_impression` + AdMob↔Firebase 수익 연동으로 노출·수익 추적, **동시에 리텐션이 광고로 꺾이지 않는지 모니터**(꺾이면 캡을 더 조임)

---

## 6. 네이밍 & ASO

- **브랜드: LUMI** (전 시장 공통 유지)
  - 한국 부제: `LUMI — 시간대별 오늘의 운세`
  - 베트남 부제(P4): `LUMI — Tử vi hằng ngày`
  - ⚠️ LUMI는 흔한 이름 → **스토어·상표 중복 확인 필수**
- 설명 첫 줄(ko): "하루 한 번 보는 운세가 아닙니다. 아침·점심·저녁, 시간대별 흐름과 오늘 할 행동."
- 키워드(ko): 오늘의 운세, 일일/띠별 운세, 직장인·학생 운세, 시간대별 운세
- 카테고리: 라이프스타일/엔터테인먼트 (Kids 아님)

### 6.5 연령·아동 정책 (수익/광고 직결)
- 타깃 **13세+**, AdMob `child-directed=false`(현행 SDK는 `setAgeRestrictedTreatment` 권장, 버전 확인), Families 미등록, 애플 Kids 카테고리 금지
- under-13 포함 시 개인화·리마케팅 광고 비활성 → eCPM 급락. 학생(13+)은 전부 커버
- ⚠️ 출시 직전 AdMob/Play 최신 정책 재확인

---

## 7. 로드맵 (검증 우선)

**Phase 1 — 한국 MVP (1~2주, 프로토타입)**
- D1 스캐폴딩(Expo+Firebase+i18n+MMKV, AdMob 테스트 ID, child-directed=false)
- D2 엔진(seed/generate/timeline/labels) + 유닛테스트(결정론)
- D3 화면(온보딩 3모드·연령·알림·A/B 배정 → 홈 카드순서 변형 → 도메인)
- D4 광고+푸시(빈도 보수적) + **분석 이벤트 계측**(§5.5)
- D5 공유카드(딥링크) + Claude Code Design 머지
- D6 ko 콘텐츠 1,000개 투입 + 검수, 매핑/폴백/trend QA
- D7 Play 내부테스트 배포(타깃 13+, 처리방침), 지인·커뮤니티 ~100명

**Phase 2 — 라이브 운영 + 데이터 분석 (약 1~2개월)**
- 광고 켜둔 채(§5.6 균형) 실제 소액 수익 수령하며 운영
- 재방문/푸시오픈/공유 먼저, 그다음 D1·D7·이탈·카드별 조회·A/B 방향성
- 광고가 리텐션 꺾는지 모니터 → 필요시 캡 조정
- OTA로 JSON 수정→다음날 반영 빠른 반복

**Phase 3 — 베트남 시장조사 (병행)**
- tử vi 경쟁앱/리뷰/ASO 키워드/현지 관습(음력·길흉·văn khấn) 분석

**Phase 4 — 베트남 확장** (착수 전 3~5일 검증 게이트 필수, §11)
- ⚠️ "번역"이 아니다. VN판 = **음력 달력 데일리 허브 모듈 추가 + 운세 얹기 + 리스킨** (§11)
- 엔진/조합 구조는 재사용. `content/vi/` 네이티브 집필 + `i18n/vi.json` + 아이콘/ASO 교체
- 신 규제(Decree 342/356) 준수 사전 설계 (§11)

---

## 8. 콘텐츠 생성 가이드
Claude 셀 단위 생성: "domain=work, band=caution, persona=office, **locale=ko** fragment 30개, 1~2문장, 반복 금지, JSON". 베트남판은 동일 스키마로 **vi 네이티브 집필**(번역 아님). action은 구체적으로. general 먼저 → office/student 핵심도메인 추가.

---

## 9. 디자인 핸드오프 (Claude Code Design)
- 온보딩(모드 3카드·공통 기본·연령·알림), 홈(총운 게이지·타임라인·도메인 카드 5·행동 박스·streak·배너; **카드 순서는 A/B 변수**), 도메인 상세, 공유카드(§S3 고정구조)
- 모든 텍스트는 `t()` 키 주입 = **하드코딩 금지**(베트남 확장 대비). 도메인 라벨은 `DOMAIN_LABELS[mode]`
- band 색(good/mid/caution)·trend(▲■▼) 토큰

---

## 10. 출시 전 체크리스트
1. **LUMI** 스토어·상표 중복 확인
2. AdMob 실 ID + child-directed=false + Play 타깃 13+
3. Firebase 이벤트 발화 검증(특히 card_tap·push_open·share)
4. A/B 배정이 고르게 분포되는지 확인
5. i18n 하드코딩 텍스트 0 (베트남 확장 전제)
6. 푸시 권한 거부 케이스 정상 동작
7. 처리방침(무수집·익명) + 출시 직전 정책 재확인

---

## 11. 베트남 확장 노트 (시장 인텔 — 검증됨)

> 본 시장. 한국판 = 검증 랩, 베트남 = 캐시카우 목표. 콘텐츠 시스템이 한국과 동일(Lịch Âm 음력·12 con giáp 십이지·Tử Vi 자미두수·Kinh Dịch 주역) → 엔진 이식 용이.

**11.1 제품 모양: "음력 달력 + 운세" 하이브리드 (한국판과 다름)**
- 베트남 데일리 앵커 = **운세가 아니라 음력 달력**. 매일 음력 날짜·손 없는 날(ngày tốt/xấu)·황도/흑도 시간 확인이 일상 습관 → 이게 접속 앵커
- 구조: **음력 달력(고빈도 허브)을 전면 → 일별 셀에 생년 매핑한 개인화 운세(일진/Can-Chi) 얹기** → 세션 빈도·체류↑
- 엔진/시드/조합 파이프라인은 한국판 재사용. 추가되는 건 **달력 모듈**(음력 변환·길흉일·황도시)
- 자산 확장성: JSON 프래그먼트 교체만으로 명언·생산성·심리 콘텐츠 등으로 피봇 가능

**11.2 경쟁 구조 (블루오션 아님 → 이길 수 있는 미들티어)**
- 최상위: Lịch Vạn Niên류 1,000만 다운로드급 요새 3개(정면 승부 불가)
- 그러나 5만~10만 미들티어에 인디 다수 생존(Lich Tu Vi Purple Astrology, Thai Am 등) → 특화 기능·키워드·깨끗한 UX로 트래픽 분점 가능
- 목표는 "작아도 꾸준한" 미들티어 진입 (Kenny 목표와 부합)

**11.3 신 규제 = 무기이자 의무 (검증 완료)**
- **Decree 342/2025/ND-CP** (시행 2026-02-15): 온라인 동영상 광고는 **최대 5초 후 한 번의 동작으로 스킵/닫기 필수**, 비스킵 포맷 금지. → 리워드/동영상 광고는 반드시 5초 스킵 준수. **App Open 광고에 기대지 말 것**(런치 오버레이 = 1위 불만 + 규제 리스크). 우리 균형 모델(reveal 전면 + 적응형 배너) 유지
- **Decree 356/2025/ND-CP + PDPL(Law 91/2025/QH15)** (시행 2026-01-01): **역외 적용 → 베트남 유저 대상이면 Kenny도 적용 대상.** 강제 신분증/영상 수집 금지, 강제 로그인 금지, 명확·구체·자발 동의, 데이터 최소화, 처리방침 공개, 국경간 이전 규정. 스타트업 일부 5년 유예
- **우리 설계는 천성적 저위험**(익명·무백엔드·무로그인). 광고 개인화 동의 + 처리방침만 제대로. 반대로 레거시(강제 로그인·과도 권한·도배 광고)는 위반 노출 → 깨끗·가벼운 Material 3 앱이 반사이익

**11.4 수익화**
- eCPM(문서 기준): 전면 ~$2.2~2.34(성수기), 리워드 $1~3, 적응형 배너 $0.1~0.4. → "작은 수익" 확정, 볼륨 게임
- 스케일 단계에서 **미디에이션(AppLovin MAX/AdX)** 도입 시 동일 트래픽에 eCPM +15~35% 여지

**11.5 착수 전 검증 게이트 (3~5일, 필수)**
1. 플레이스토어 상위 30개 감사(다운로드·최근 업데이트·광고 빈도·권한 남용 분류) — 2일
2. 로컬 키워드(tử vi/lịch âm/xem bói/12 con giáp) 검색 볼륨·난이도 + 꼬리표 키워드 확보 — 1일
3. **현지인 5~10명 인터뷰: "지금 쓰는 음력/운세 앱에서 가장 지긋지긋한 단 하나의 불만"** — 2일 (대체 불가)
→ "광고·권한에 지친 오가닉 유저가 깨끗한 앱으로 이동할 의향" 가설 입증 시에만 VN 빌드 착수 (조건부 Go)
