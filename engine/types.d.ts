/**
 * LUMI — 데이터 계약 (Single Source of Truth)
 * lumi-plan-v2.md §2 전사. 타입 전용(실행 코드 0).
 *
 * 엔진(engine/*.js)·웹(web/)·백엔드(api/) 가 공유하는 단일 진실원.
 * 불변 #1: 엔진은 국가·로케일 무관 — 구조(domain/band/persona/element/relation)만.
 * 텍스트는 content/, 띠 라벨은 locale/ 에만 존재한다.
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

/** 케미 보드 카드 종류. */
export type CardKind =
  | 'bestMatch'
  | 'villain'
  | 'whoPays'
  | 'seating'
  | 'mvp'
  | 'leader'
  | 'game';

/* ── 유저 / 사람 ────────────────────────────────────────────────── */

/** 앱 사용자. 시드 입력값(id)·국가·로케일·페르소나·생년 보유. */
export interface User {
  id: string;
  country: Country;
  language: Locale;
  mode: Persona;
  birth: string;
  ageVerified13plus: boolean;
  createdAt: string;
}

/** 궁합/보드 계산 단위. zodiac(0~11)·element 는 birth 에서 파생. */
export interface Person {
  id: string;
  nickname?: string;
  birth: string;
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
}

/** 결과의 부산물로 누적되는 저장된 사람(선입력 강요 금지). */
export interface SavedPerson extends Person {
  relation?: 'friend' | 'partner' | 'work' | 'group';
  createdAt: string;
}

/* ── 솔로: 오늘의 운세 (엔진 출력) ──────────────────────────────── */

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
}

/** generateBoard 출력. 전체 페어 점수 + 추출된 카드 목록. */
export interface ChemistryBoard {
  roomId: string;
  seed: number;
  cards: BoardCard[];
  pairScores: Record<string, number>;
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
