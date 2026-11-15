/**
 * LUMI — 데이터 계약 (Single Source of Truth)
 * lumi-plan-v2.md §2 전사. 타입 전용(실행 코드 0).
 *
 * 엔진(engine/*.js)·웹(web/)·백엔드(api/) 가 공유하는 단일 진실원.
 * 불변 #1: 엔진은 국가·로케일 무관 — 구조(domain/band/persona/element/relation)만.
 * 텍스트는 content/, 띠 라벨은 locale/ 에만 존재한다.
 *
 * ── 신호 명명 계층 (Signal Naming Map · W0-2) ──────────────────────────────
 * 아래 구조 키(zodiacHarmony·bossForecast·coworkerIndex 등)는 "근거층" — UI 제목에
 * 직접 노출하지 않는다. UI 제목·섹션·버튼은 관계 "신호층" 어휘(케미·흐름·타이밍)를
 * 쓰며 i18n 키는 signal.* 아래에 둔다. 매핑 SSOT: .Lumi_doc/lumi-signal-map.md
 * (예: bossForecast→"충돌/상생 신호" signal.clash.* · zodiacHarmony→"케미 신호"
 *  signal.chemistry.axis.* · coworkerIndex→"동료 케미 지수" signal.coworker.*).
 * 제목 키에 fortune. 접두 신설 금지(작업지시서 계약 4).
 */

/* ── 원시 도메인 타입 ───────────────────────────────────────────── */

/** 운세 도메인 키. */
export type DomainKey = 'overall' | 'work' | 'money' | 'love' | 'health';

/** 점수 구간 밴드. */
export type Band = 'good' | 'mid' | 'caution';

/** 페르소나(= user.mode). 콘텐츠 풀 선택 + 폴백 기준. */
export type Persona = 'office' | 'student' | 'general';

/** 오행(五行). 생년 천간에서 파생. */
export type Element = 'wood' | 'fire' | 'earth' | 'metal' | 'water';

/** 오행 관계: 상생(generate)·상극(control)·비화(same)·중립(neutral). */
export type Relation = 'generate' | 'control' | 'same' | 'neutral';

/** 국가. 띠 라벨·달력·규제 플래그를 가른다. */
export type Country = 'KR' | 'VN';

/** 로케일. UI 문자열·콘텐츠 팩 선택. */
export type Locale = 'ko' | 'vi';

/** 진입 상황(감정). 첫 화면은 기능 메뉴가 아니라 상황. */
export type Situation = 'bored' | 'bond' | 'party' | 'date' | 'work';

/** 오늘의 운세 타임라인 슬롯 키. 순서 고정(구조 토큰·국가무관). */
export type SlotKey = 'morning' | 'afternoon' | 'evening' | 'night';

/** 케미 보드 카드 종류. */
export type CardKind =
  | 'bestMatch'
  | 'villain'
  | 'whoPays'
  | 'seating'
  | 'mvp'
  | 'leader'
  | 'game'
  | 'moodMaker'
  | 'breaker'
  | 'missionPair'
  | 'missionRole';

/* ── 유저 / 사람 ────────────────────────────────────────────────── */

/** 앱 사용자. 시드 입력값(id)·국가·로케일·페르소나·생년 보유. */
export interface User {
  id: string;
  country: Country;
  language: Locale;
  mode: Persona;
  birth: string;
  /** 선택 생시(0..23·시각 정수). 데일리/궁합/보드 시드 미포함 — 사주 축·리포트 정밀화 전용. birth 에 병합 금지. */
  birthHour?: number;
  ageVerified13plus: boolean;
  createdAt: string;
}

/** 궁합/보드 계산 단위. zodiac(0~11)·element 는 birth 에서 파생. */
export interface Person {
  id: string;
  nickname?: string;
  birth: string;
  /** 선택 생시(0..23·시각 정수). 데일리/궁합/보드 시드 미포함 — 사주 축·리포트 정밀화 전용. birth 에 병합 금지. */
  birthHour?: number;
  zodiac: number;
  element: Element;
}

/**
 * 와이어/PHP shape 의 원시 멤버. zodiac·element 가 아직 파생되지 않은 입력 형태.
 * api/room·web 가 이 shape 로 멤버를 전달하면, 엔진 호출 전에
 * personFromRaw 로 Person 으로 변환해야 한다(계약을 코드로 명시 — engine/person.js).
 */
export interface RawMember {
  id: string;
  nickname?: string;
  birth: string;
  // birthHour 없음 — 제3자(저장된 사람/파티 멤버)의 생시는 수집하지 않는다(데이터 최소화·PDPL).
}

/** 결과의 부산물로 누적되는 저장된 사람(선입력 강요 금지). */
export interface SavedPerson extends Person {
  relation?: 'friend' | 'partner' | 'work' | 'group';
  createdAt: string;
}

/* ── 솔로: 오늘의 운세 (엔진 출력) ──────────────────────────────── */

/**
 * 타임라인 슬롯 1칸. 결정론 score 만 저장(band 는 UI 가 toBand 로 파생).
 * fragment 는 pack.timeline[slot][band] 풀에서 시드로 선택된 텍스트('' 폴백 가능).
 */
export interface TimelineSlot {
  slot: SlotKey;
  score: number;
  fragment: string;
}

/** generateDaily 출력. 결정론(userId+date 시드). */
export interface DailyFortune {
  userId: string;
  date: string;
  seed: number;
  scores: Record<DomainKey, number>;
  fragments: Record<DomainKey, string>;
  action: { text: string; domain: DomainKey; timeHint?: string };
  lucky?: { colors: string[]; numbers: number[]; menus: string[] };
  todayChemistry?: { personId: string; score: number; line: string };
  /**
   * (optional·하위호환) 4슬롯 시간대 흐름 [morning,afternoon,evening,night] 순서 고정.
   * pack.timeline 이 없으면 이 필드 자체가 반환되지 않는다.
   */
  timeline?: TimelineSlot[];
  /**
   * (optional·①상황 완전차등) 이 운세를 생성한 상황 축(bored·bond·party·date·work).
   * situation 을 전달해 생성했을 때만 present — 부재/직접진입(#/today) 경로는 이 필드 자체가
   * 반환되지 않는다(레거시 deep-equal 동결). 시드는 hashSeed(`birth:date[:sit:<situation>]`).
   */
  situation?: Situation;
}

/* ── 2인 궁합 (엔진 출력) ───────────────────────────────────────── */

/** generatePairwise 출력. 정렬된 페어+ctx 시드 → 대칭. */
export interface Pairwise {
  a: Person;
  b: Person;
  seed: number;
  score: number;
  elementRelation: Relation;
  band: Band;
  line: string;
  /**
   * (optional·①상황 완전차등) 궁합을 생성한 상황 축. situation 전달 시에만 present —
   * 부재 시 필드 생략(레거시 deep-equal 동결). 시드는 pairSeed(정렬페어, `ctx[:sit:<situation>]`).
   */
  situation?: Situation;
}

/* ── 2인 관계 리포트 (엔진 출력 · 유료 심화) ────────────────────── */

/** 리포트 섹션 id. 순서 고정(구조 토큰·국가무관). */
export type ReportSectionId = 'summary' | 'strengths' | 'frictions' | 'advice';

/**
 * 리포트 섹션 1개. text 는 pack.report[id][band] 풀에서 시드로 픽 후
 * fillTemplate({A}{B}) 치환된 결과(조사쌍 마커는 보존 — web localeText 가 해소).
 */
export interface ReportSection {
  id: ReportSectionId;
  text: string;
}

/**
 * 리포트 R근거 1축(reasons[]). "왜 이 등급인지"를 5개 설명 축으로 심층 서술.
 * axis/key 는 relationAxisKeys(engine/relationAxes) 가 산출하는 구조 키(국가무관):
 *   zodiac  : samhap|yukhap|chung|hyung|hae|none
 *   element : aFeedsB|bFeedsA|aControlsB|bControlsA|same|neutral
 *   saju    : complement|partialComplement|amplify|neutral
 *   star    : same|synergy|tension|neutral
 *   tarot   : upright|reversed (card·reversed 동봉)
 * text 는 pack.report.reasons[axis][key] 심층 풀에서 시드('reportaxes:'+ctx)로 픽 후
 * fillTemplate({A}{B}) — 무료 relation-axes 1줄과 분리된 유료 2~4문장 풀. 풀 부재 → text=''.
 */
export interface ReportReasonSection {
  axis: 'zodiac' | 'element' | 'saju' | 'star' | 'tarot';
  key: string;
  text: string;
  card?: string;
  reversed?: boolean;
}

/**
 * generateReport 출력. 두 사람의 깊은 페어 분석.
 * score/band 는 generatePairwise 산식 재사용(오행 산식 동결). 정렬페어+ctx 시드 → 대칭.
 * element.aToB/bToA 는 element.js relation(정렬상 a→b, b→a). same/neutral 은 대칭이나
 * generate/control 방향성 표현을 위해 양방향 모두 담는다.
 * pack.report 가 없으면 sections 는 빈 배열(하위호환).
 * reasons 는 5축 R근거(순수 가산·P4). pack.report.reasons 부재 → reasons 는 빈 배열.
 * sections 계약(4개·고정 순서)은 불변 — reasons 는 별도 필드로 append.
 */
export interface PairwiseReport {
  score: number;
  band: Band;
  element: { aToB: Relation; bToA: Relation };
  sections: ReportSection[];
  reasons: ReportReasonSection[];

  /* ── P9 신규 섹션(전부 optional·하위호환) ────────────────────────────
   * 전부 pack.report 하위 신규 키가 있을 때만 present(부재 → 필드 자체 생략).
   * 각 텍스트 섹션은 자기 격리 시드 스트림 1개로 intro/core/action 조립(레버 2) — 레거시
   * sections/reasons 바이트 동결. 개인화 슬롯({ZODIAC_*} 등)은 web localeText 가 해소(불변 #1). */

  /** 개인화 facts(레버 7) — 순수 인덱스/키만(한글 0). pack.report 있을 때 present. */
  facts?: ReportFacts;
  /** 점수 분해(레버 6) — 5축 기여 방향. pack.report 있을 때 present. */
  breakdown?: ReportBreakdownItem[];
  /** header 서술(점수 분해 문단). pack.report.breakdown(lead·synth) 풀 있을 때. */
  header?: string;
  /** hero 관계 한 줄 정의. pack.report.hero 있을 때. */
  hero?: string;
  /** 국면 문단(연애·우정·일). pack.report.phases 있을 때. */
  phases?: { love: string; friend: string; work: string };
  /** 대화 처방. pack.report.dialog 있을 때. */
  dialog?: { recommend: string; avoid: string };
  /** 관계 흐름 예보(주·달). pack.report.forecast 있을 때(asOf 주면 시간 재생성). */
  forecast?: { week: string; month: string };
  /** 시주 관계 습관. self(정렬상 first) 생시 有(pillarCount===4) + pack.report.hourHabit 있을 때만. */
  hourHabit?: string;
  /** 생명수 페어 문단. pack.report.numPair 있을 때. */
  numPair?: string;
  /**
   * 카테고리 렌즈(순수 가산 프레이밍). generateReport 6번째 인자 situation truthy +
   * pack.report.lens[situation] 존재 시만 present(부재 → 필드 자체 생략·deep-equal freeze).
   * 본문(sections/reasons/score/전 P9 섹션)을 바꾸지 않고 위에 얹는 상황 관점.
   * focus = 강조할 phase 키(web 이 phases[focus] 하이라이트).
   */
  lens?: { situation: Situation; focus: 'love' | 'friend' | 'work'; text: string };
}

/**
 * 개인화 facts(레버 7) — 순수 데이터(인덱스·키). 한글·로케일 텍스트 0.
 * web applyLocaleText 가 {ZODIAC_A}(KR토끼/VN고양이)·{ELEMENT_*}·{STAR_*}·{LIFEPATH_*} 슬롯 해소.
 */
export interface ReportFacts {
  zodiacA: number;
  zodiacB: number;
  elementA: Element;
  elementB: Element;
  elementDir: 'aFeedsB' | 'bFeedsA' | 'aControlsB' | 'bControlsA' | 'same' | 'neutral';
  starA: string;
  starB: string;
  lifePathA: number;
  lifePathB: number;
}

/**
 * 점수 분해(레버 6) 1축. reasons 축키 파생 정성 방향(정확 점수 산식 재구성 아님).
 * direction: 'up' 상승 기여 · 'flat' 중립 · 'down' 하락 기여. web 가 축 라벨 t() 병기.
 */
export interface ReportBreakdownItem {
  axis: 'zodiac' | 'element' | 'saju' | 'star' | 'tarot';
  direction: 'up' | 'flat' | 'down';
  key: string;
}

/**
 * content/{locale}/report.json 구조. section × band 문자열 풀.
 * band 키는 pack.report[sectionId][band] 로 접근(good/mid/caution).
 * 각 배열 항목은 {A}{B} 치환 토큰 + 조사쌍 마커를 포함한 템플릿.
 * 특정 band 풀이 비면 general 폴백, general 도 없으면 해당 섹션 text=''.
 *
 * shape 예:
 *   pack.report = {
 *     summary:   { good: string[], mid: string[], caution: string[], general?: string[] },
 *     strengths: { ... }, frictions: { ... }, advice: { ... },
 *     reasons?:  { zodiac:{...}, element:{...}, saju:{...}, star:{...}, tarot:{upright,reversed} }
 *   }
 * reasons 는 유료 R근거 심층 풀(2~4문장). 축×키는 relationAxisKeys 반환 키셋 전수.
 * 무료 relation-axes.json(1줄)과 분리된 별도 풀 — 부재 시 generateReport reasons=[].
 */
export interface ReportPack {
  summary?: Partial<Record<Band | 'general', string[]>>;
  strengths?: Partial<Record<Band | 'general', string[]>>;
  frictions?: Partial<Record<Band | 'general', string[]>>;
  advice?: Partial<Record<Band | 'general', string[]>>;
  reasons?: {
    zodiac?: Partial<Record<'samhap' | 'yukhap' | 'chung' | 'hyung' | 'hae' | 'none', string[]>>;
    element?: Partial<Record<'aFeedsB' | 'bFeedsA' | 'aControlsB' | 'bControlsA' | 'same' | 'neutral', string[]>>;
    saju?: Partial<Record<'complement' | 'partialComplement' | 'amplify' | 'neutral', string[]>>;
    star?: Partial<Record<'same' | 'synergy' | 'tension' | 'neutral', string[]>>;
    tarot?: Partial<Record<'upright' | 'reversed', string[]>>;
  };

  /* ── P9 신규 조립 풀(append-only·상호 배타 키). 부재 → 해당 신규 섹션 생략(graceful). ──
   * 3파트 조립: { intro, core, action } · 2파트: { observe, advise } / { lead, synth }.
   * band 노드({good|mid|caution|general}) 아래 파트 배열. 각 항목은 {A}{B} 토큰 + 개인화 슬롯. */

  /** header 서술(점수 분해) — band 무관 lead+synth 2파트. */
  breakdown?: Partial<Record<'lead' | 'synth', string[]>>;
  /** hero 관계 한 줄 정의 — band × intro/core/action. */
  hero?: Partial<Record<Band | 'general', AssembledParts3>>;
  /** 국면 문단 — phase × band × intro/core/action. */
  phases?: Partial<Record<'love' | 'friend' | 'work', Partial<Record<Band | 'general', AssembledParts3>>>>;
  /** 대화 처방 — recommend/avoid × band × intro/core/action. */
  dialog?: Partial<Record<'recommend' | 'avoid', Partial<Record<Band | 'general', AssembledParts3>>>>;
  /**
   * (O6 대화 스타일 파일럿·append-only) 교차 신호 조건 셀 풀. 부재/미매치 → dialog base 픽 폴백(freeze).
   * generateReport 가 relationAxisKeys+band → Signals 로 매치 셀을 격리 스트림으로 픽. DialogWhenCell 참조.
   */
  dialogWhen?: DialogWhenCell[];
  /** 흐름 예보 — week/month × band × observe/advise. */
  forecast?: Partial<Record<'week' | 'month', Partial<Record<Band | 'general', AssembledParts2>>>>;
  /** 시주 습관 — 시주 오행 키 × intro/core/action(band 무관). */
  hourHabit?: Partial<Record<Element, AssembledParts3>>;
  /** 생명수 페어 — 공명키 × intro/core/action. */
  numPair?: Partial<Record<'resonance' | 'harmony' | 'tension' | 'master', AssembledParts3>>;
  /**
   * 카테고리 렌즈(순수 가산) — 상황 × band 단순 문자열 풀({A}{B} 토큰 1문단).
   * situation(bond·date·work…) 아래 good|mid|caution|general 배열에서 단순 시드 픽.
   * 조립(intro/core/action) 아님 — 렌즈는 1문단이면 충분. 부재 상황 → 렌즈 생략(graceful).
   */
  lens?: Partial<Record<Situation, Partial<Record<Band | 'general', string[]>>>>;
}

/** 3파트 조립 노드. 파트 풀 부재 → 그 파트 skip(rng 미소비). */
export interface AssembledParts3 {
  intro?: string[];
  core?: string[];
  action?: string[];
}
/** 2파트 조립 노드(forecast). */
export interface AssembledParts2 {
  observe?: string[];
  advise?: string[];
}

/* ── 파티: 방 / 케미 보드 ───────────────────────────────────────── */

/**
 * PHP 백엔드가 소유하는 방. 멤버는 Person 또는 RawMember.
 * generateBoard 는 RawMember 면 내부에서 personFromRaw 로 방어적 변환한다.
 */
export interface Room {
  id: string;
  code: string;
  hostId: string;
  members: (Person | RawMember)[];
  createdAt: number;
  ttl: number;
  country: Country;
  locale: Locale;
}

/** 케미 보드 카드 1장. shareable=공유카드 노출 여부. */
export interface BoardCard {
  kind: CardKind;
  subjectIds: string[];
  emoji: string;
  title: string;
  line: string;
  shareable: boolean;
  /**
   * (optional·bestMatch 전용) top 페어의 구조적 근거 배지. 순수 파생(rng 미소비).
   * axis=zodiac 은 zodiacHarmony 키(samhap|yukhap|chung|hyung|hae|none),
   * axis=element 는 relation 키(generate|control|same|neutral). 라벨은 프론트 i18n.
   */
  reasons?: { axis: 'zodiac' | 'element'; key: string }[];
}

/** generateBoard 출력. 전체 페어 점수 + 추출된 카드 목록. */
export interface ChemistryBoard {
  roomId: string;
  seed: number;
  cards: BoardCard[];
  pairScores: Record<string, number>;
  /**
   * (optional·하위호환) 전체 페어 랭킹. 점수 내림차순, 동점은 pairKey 안정 정렬.
   * 내부 sorted(카드 추출에 이미 쓰는 정렬)를 그대로 노출 — 순수·rng 미소비.
   * 2인 미만이면 빈 배열. aId/bId 는 정렬된 내부 id(pw.a.id<pw.b.id).
   */
  ranking?: { aId: string; bId: string; score: number }[];
  /**
   * (optional·하위호환) 인접 페어 점수 합을 최대화하는 원형 좌석 순서(id 배열).
   * seatingPlan(members, pairScores) 그리디 산출 — 순수·결정론·rng 미소비.
   * 전 멤버 정확히 1회 포함하는 순열. 2인 미만이면 id 목록 그대로(0/1개). 라벨·좌석도는 프론트.
   */
  seatingPlan?: string[];
  /**
   * (optional·하위호환) 마지막 카드의 주인 — 공개된 짝 카드에서 서로 다른 상대 수가 **유일하게** 가장 큰 사람.
   * 동점이거나 최댓값 1 이하면 shown=false(타이브레이크 0). code: ok|tie|low. 순수·rng 미소비(engine/lastCard.js).
   * ⚠️ 이 필드는 전부 공개된 판 기준 — 화면은 공개된 카드만 모아 lastCardOwner 를 다시 부른다.
   */
  lastCard?: { shown: boolean; ownerId: string | null; links: number; code: 'ok' | 'tie' | 'low' };
}

/**
 * 소환(engine/summon.js bestChemistryType) 출력. 한 사람의 "최고 케미 유형".
 * 인덱스/키만(텍스트 0) — 순수·결정론(rng 미소비). 라벨은 locale/{country}·i18n.
 * zodiac = 육합 파트너 띠(0~11) · element = 나를 생(生)해주는 오행.
 */
export interface SummonType {
  zodiac: number;
  element: Element;
}

/* ── 카테고리 시나리오 블록 (P11 W1 · engine/scenario.js 출력) ──────
 * 솔로 카테고리(심심·회사)별 결정론 블록. 순수·격리 시드(가산)·구조 키/인덱스만.
 * 콘텐츠 텍스트는 반환 안 함 — content/·web 이 인덱스/키로 로케일 텍스트를 픽(불변 #1).
 * 기존 generateDaily/generatePairwise/board 출력 무접촉(신규 파일·격리 rand 스트림).
 */

/** 오행 방위(5). ELEMENT_DIRECTION 매핑: wood=east·fire=south·earth=center·metal=west·water=north. */
export type ScenarioDirection = 'east' | 'west' | 'south' | 'north' | 'center';

/** workTasks 반환. 오늘 하면 좋을 일 / 피하면 좋을 일 인덱스(서로 다른 격리 salt). */
export interface WorkTasks {
  doIndex: number;
  avoidIndex: number;
}

/**
 * bossForecast 반환. rel = self 오행 vs 일진(dayElement) 관계 구조 키(Relation),
 * index = 조언 풀 픽 인덱스(poolSize 유효 시 0..poolSize-1, 무효 시 0).
 */
export interface BossForecast {
  rel: Relation;
  index: number;
}

/**
 * engine/scenario.js 블록 시그니처 요약(타입 전용 참조). 각 함수는 순수·결정론·격리 시드.
 * - luckyPlace(person,date,poolSize?)  → number 0..poolSize-1 (심심; 오행 편향 salt)
 * - goodDirection(person,date)         → ScenarioDirection (심심; rng-free)
 * - personToMeet(person,date)          → SummonType (심심; bestChemistryType 재사용·rng-free)
 * - mindsetHint(person,date,poolSize?) → number 0..poolSize-1 (심심; 오행관계 편향 salt)
 * - workTasks(person,date,doSize?,avoidSize?) → WorkTasks (회사; 2 격리 salt)
 * - bossForecast(person,date,poolSize?) → BossForecast (회사; self↔일진 관계 rel)
 * - coworkerIndex(person,date)         → number 1..100 (회사; REL_WEIGHT 가중)
 * - workLuckIndex(person,date)         → number 1..100 (회사; elementDirection 가중)
 * 지수는 engine score 규약 clamp[1,100] 를 따른다(0 미포함).
 */
export interface ScenarioBlocks {
  luckyPlace: (person: Person, date: string, poolSize?: number) => number;
  goodDirection: (person: Person, date: string) => ScenarioDirection;
  personToMeet: (person: Person, date: string) => SummonType;
  mindsetHint: (person: Person, date: string, poolSize?: number) => number;
  workTasks: (person: Person, date: string, doSize?: number, avoidSize?: number) => WorkTasks;
  bossForecast: (person: Person, date: string, poolSize?: number) => BossForecast;
  coworkerIndex: (person: Person, date: string) => number;
  workLuckIndex: (person: Person, date: string) => number;
}

/* ── 콘텐츠 팩 스키마 (로케일 무관 구조) ────────────────────────── */

/** content/{locale}/fortune.json 항목. domain×band×persona 풀. */
export interface Fragment {
  id: string;
  domain: DomainKey;
  band: Band;
  persona: Persona;
  text: string;
}

/**
 * content/{locale}/chemistry.json 항목.
 * template 에 {A}{B} 치환 토큰 포함. tone 으로 매운맛 분리.
 */
export interface ChemCard {
  id: string;
  kind: CardKind;
  tone: 'positive' | 'spicy';
  situation?: Situation;
  persona?: Persona;
  template: string;
}

/** content/{locale}/actions.json 항목. 오늘의 행동 후보 풀. */
export interface ActionItem {
  id: string;
  domain: DomainKey;
  persona: Persona;
  text: string;
  timeHint?: string;
}

/**
 * content/{locale}/timeline.json (또는 fortune 팩의 `timeline` 필드) 구조.
 * slot × band 문자열 풀. 엔진이 slot score → toBand → 이 풀에서 시드로 픽한다.
 * band 풀이 비면 general 폴백. general 도 없으면 fragment='' (하위호환).
 * `pack.timeline` 자체가 없으면 DailyFortune.timeline 필드는 반환되지 않는다.
 *
 * shape 예:
 *   pack.timeline = {
 *     morning:   { good: string[], mid: string[], caution: string[], general?: string[] },
 *     afternoon: { ... }, evening: { ... }, night: { ... }
 *   }
 */
export interface TimelinePack {
  morning?: Partial<Record<Band | 'general', string[]>>;
  afternoon?: Partial<Record<Band | 'general', string[]>>;
  evening?: Partial<Record<Band | 'general', string[]>>;
  night?: Partial<Record<Band | 'general', string[]>>;
}

/**
 * (P9 E5) fortune 팩의 `overallParts` — 총운(overall) 2파트 조립 풀. band × { observe, advise }.
 * 있으면 generateDaily 가 별도 격리 스트림(`${seed}:overall`)으로 관찰+조언을 조립해 fragments.overall
 * 을 덮어쓴다(데일리 시드 hashSeed(birth:date) 불변). 부재 시 기존 단일 fragment 픽 폴백(출력 불변).
 * band 풀 부재 → general 폴백. 파트 풀 부재 → 그 파트 skip. 조립 불가('') → 단일 픽 유지.
 */
export interface OverallPartsPack {
  good?: AssembledParts2;
  mid?: AssembledParts2;
  caution?: AssembledParts2;
  general?: AssembledParts2;
}

/* ── 관계 다축 (P1 R1~R5) ──────────────────────────────────────────
 * 가산적 설명 축. 기존 Pairwise/PairwiseReport 는 수정 없음.
 * relationAxes(a,b,ctx,pack) 의 반환 shape 과 content/{locale}/relation-axes.json 스키마.
 */

/** 관계 축 식별자. zodiac=띠합 · element=오행방향 · saju=사주합 · star=별자리원소 · tarot=관계타로. */
export type RelationAxisId = 'zodiac' | 'element' | 'saju' | 'star' | 'tarot';

/**
 * 한 관계 축의 결과. key 는 그 축의 관계 분류(콘텐츠 풀 키), text 는 시드 픽 후 {A}{B} 치환된 라인.
 * pack 이 없으면 text=''(하위호환·크래시0). tarot 축만 card·reversed 를 추가로 실는다.
 */
export interface RelationAxis {
  axis: RelationAxisId;
  key: string;
  text: string;
  /** tarot 축 전용 — 뽑힌 메이저 아르카나 키. */
  card?: string;
  /** tarot 축 전용 — 역방향 여부. */
  reversed?: boolean;
}

/** relationAxes(a,b,ctx,pack) 반환. 축 순서 고정: zodiac→element→saju→star→tarot. */
export interface RelationAxesResult {
  axes: RelationAxis[];
}

/* ── 수비학 (P6 N1/L2) ─────────────────────────────────────────────
 * engine/numerology.js 출력. 순수 숫자만 — 엔진은 이름 문자열을 절대 보지 않는다.
 * 이름→digit 배열 매핑은 locale/{language}/nameMap.js 소유(불변 #1·PII 격리).
 * User/Person 에 name 필드는 없다(추가 금지) — birthHour 와 달리 이름은 엔진 미진입.
 */

/**
 * 수비학 결과. lifePath(생명수)는 생일만으로 항상 산출. expression(사명수)·soulUrge(영혼수)는
 * 이름수 — locale nameMap 이 이름을 digit 배열로 매핑해준 경우에만 존재(없으면 undefined).
 * 값 범위: 1..9 및 마스터넘버 11·22(33 은 6 으로 축약·P6 규약).
 */
export interface Numerology {
  lifePath: number;
  expression?: number;
  soulUrge?: number;
}

/* ── 한글 성명 수리(數理) — 81수리 ★ WAVE C1 (P10 ③) ────────────────
 * engine/numerology.js reduce81/sagyeokTiers 출력. 숫자만 — 이름·한글 미진입.
 * 획수 계산(nameToStrokes·strokeGrids·JAMO_STROKES)은 locale/ko/nameMap.js 소유(불변 #1).
 * reduce81(n:number)→1..81 ; sagyeokTiers(grids:StrokeGrids)→SagyeokTiers.
 */

/** 81수리 길흉 등급. content/ko/numerology.json suri 풀이 이 키로 픽된다. */
export type SuriTier = 'good' | 'mid' | 'caution';

/** locale/ko strokeGrids 출력. 성명 4격의 raw 획수 합(원·형·이·정). sagyeokTiers 입력. */
export interface StrokeGrids {
  won: number;
  hyeong: number;
  i: number;
  jeong: number;
}

/** 격 하나의 81수리 결과: n(1..81) + 길흉 tier. */
export interface Sagyeok {
  n: number;
  tier: SuriTier;
}

/** sagyeokTiers 반환. 4격(원·형·이·정) 각각의 81수리 수 + tier. */
export interface SagyeokTiers {
  won: Sagyeok;
  hyeong: Sagyeok;
  i: Sagyeok;
  jeong: Sagyeok;
}

/**
 * content/{locale}/relation-axes.json 구조. 각 풀은 최소 3개 라인.
 * grade[situation][tier7] 는 7등급 라벨(index 0..6), 나머지는 축별 관계 키 → 라인 풀.
 * element/tarot 등 템플릿은 {A}{B} 치환 토큰 사용 가능(fillTemplate).
 */
export interface RelationAxesPack {
  grade: Record<'default' | 'date' | 'work' | 'bond', string[]>;
  zodiac: Record<'samhap' | 'yukhap' | 'chung' | 'hyung' | 'hae' | 'none', string[]>;
  element: Record<'aFeedsB' | 'bFeedsA' | 'aControlsB' | 'bControlsA' | 'same' | 'neutral', string[]>;
  saju: Record<'complement' | 'partialComplement' | 'amplify' | 'neutral', string[]>;
  star: Record<'same' | 'synergy' | 'tension' | 'neutral', string[]>;
  tarot: Record<'upright' | 'reversed', string[]>;
}

/* ── Content Composition (Rule Composer 파일럿) ★ O6 · engine/composer.js ──────
 * 교차 신호 조건 규칙. AI 호출 0 — 순수 매칭만. 파일럿 2곳 한정:
 *   ① 대화 스타일(report.dialogWhen · generateReport) ② 행동 카드(scenario.friend.mentWhen · web 소비).
 * freeze-safe: 조건 셀은 기존 base 풀(report.dialog·scenario.friend.ment)과 별개 `*When` 풀.
 * 매치 셀이 있으면 사용, 없으면 base 픽 폴백(바이트 동일) → `*When` 부재/미매치 시 출력 100% 레거시.
 */

/**
 * 조건 메타. 관계 축(또는 band) → 기대 키. 지정한 축만 검사(부분 지정 허용).
 * 값이 배열이면 그 중 하나만 일치해도 통과. 빈 객체/부재 → 무조건 매치(무조건 셀).
 *   zodiac : samhap|yukhap|chung|hyung|hae|none
 *   element: aFeedsB|bFeedsA|aControlsB|bControlsA|same|neutral
 *   saju   : complement|partialComplement|amplify|neutral
 *   star   : same|synergy|tension|neutral
 *   tarot  : upright|reversed
 *   band   : good|mid|caution
 */
export interface WhenMeta {
  zodiac?: string | string[];
  element?: string | string[];
  saju?: string | string[];
  star?: string | string[];
  tarot?: string | string[];
  band?: Band | Band[];
}

/**
 * 현재 축 신호값(엔진 산출). matchesWhen/pickConditional 입력.
 * relationAxisKeys 로 축 키를 채우고 band 를 곁들인다(generateReport 배선).
 */
export interface Signals {
  zodiac?: string;
  element?: string;
  saju?: string;
  star?: string;
  tarot?: string;
  band?: Band;
}

/**
 * ① 대화 스타일 파일럿 조건 셀(content/{locale}/report.json `dialogWhen[]`).
 * 기존 dialog 노드(band 해소 후)와 동형 + when. recommend/avoid 는 intro/core/action 3파트 조립 풀.
 * generateReport 가 relationAxisKeys+band → Signals 로 매치되는 셀을 격리 스트림으로 픽(있으면 사용,
 * 없으면 report.dialog base 픽 폴백·freeze). dialogWhen 부재 → dialog 출력 레거시 deep-equal.
 */
export interface DialogWhenCell {
  when?: WhenMeta;
  recommend: AssembledParts3;
  avoid: AssembledParts3;
}

/**
 * ② 행동 카드 파일럿 조건 셀(content/{locale}/scenario.json `friend.mentWhen[]`).
 * 기존 friend.ment 셀({line,copy})과 동형 + when. web(frontend)이 composer 로 소비 —
 * 엔진 미배선(이 배치는 스키마·타입만). 미매치/부재 시 friend.ment base 픽 폴백(freeze).
 */
export interface MentWhenCell {
  when?: WhenMeta;
  line: string;
  copy?: string;
}
