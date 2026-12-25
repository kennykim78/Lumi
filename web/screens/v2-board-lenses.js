import { backTo } from '../backTo.js';
import { flag, v2ArtRun } from '../flags.js';
// 뼈대 — 보드 면(n인) 렌즈 셋 · 판정 0282 §3 · 규칙 0278 §4
//
// ★문 뒤에 세운다 — 링크 없는 별도 라우트(#/v2/board). ⛔v1 #/board 무접촉.
//
// ★걸음 셋 = 렌즈 셋(09장 §1): 먼저 볼 사이 · 내 역할 · 챙길 사이.
//   ★액션 무관 — 보드는 관계판이라 눌러서 값이 바뀌지 않는다(그래서 뽑기도 행동도 없다).
//
// ★값은 09장 §4 가 **값으로 적어 둔 규칙**에서 온다(web/v2BoardKeys.js) — 난수 0 · 결정론.
//
// ⚠️★안 지은 것(⛔지어내지 않았다 · 전부 skeletonTemp 에 등재):
//   · (내려갔다 · 0309 §3 4) 사람 넣는 칸 — 이제 7g ① 의 빼기 · 「+ 한 사람 더」로 2~5명을 받는다.
//   · 렌즈의 signal·interp 밴드 — 여는 층이 「쌍 여럿의 directional·current」라 어느 것인지 장에 없다.
//   · 사람을 가리키는 글자 — 09장 §2 가 이름 슬롯을 갈래 0 으로 두고 「이름은 입력이지 문구가 아니다」라 적었다.
//     그런데 이 칸은 생일만 받는다 ⇒ 「이 사이」가 **어느 사이인지** 화면이 말하지 못한다.
//
// ⚠️★이 파일 주석에 backtick 을 안 쓴다 — qa-gate 의 screen literal 검사가
//   backtick 을 문자열 구분자로 읽어서 주석 속 한글을 노출 리터럴로 센다.

import { t } from '../i18nClient.js';
import { isStorageBlocked } from '../identity.js';
import { loadV2Pack } from '../v2Pack.js';
import { judgePair } from '../../engine/judge.js';
import { digitsToISO, isEligibleBirth, birthReason, birthErrorKey, birthInvalidDayInfo } from '../ui/birthField.js';
import { fieldError, revealFieldError } from '../ui/feedback/fieldError.js';
/* ★부르는 이름 — 기기 안에만 · ⛔계산 인자로 안 간다(03장 한 줄). */
import { saveCallName, trimName } from '../callName.js';
import {
  BOARD_LENSES, Q_BOARD, BOARD_PAIR, BOARD_ROLE, BOARD_WATCH, topPair, myPair, roleOf, watchPairs,
  BOARD_PACK, BOARD_PAIR_NONE, BOARD_ROLE_EVEN, BOARD_ROLE_LEAP_UNKNOWN, BOARD_SIGNAL, BOARD_INTERP, lensBand,
} from '../v2BoardKeys.js';
/* ⛔`mark` 를 더 이상 안 쓴다 — 이 면의 표지 둘(`boardChrome`·`boardLensBand`)이 이 회차에 내려갔다. */
import { SKELETON_ATTR, STEP_ATTR, NAME_MAX, line, backButton, ensureV2Styles, wireNameRefill, focusStepHeading } from './v2-skeleton-bits.js';
/* ★뒤로 가는 손이 돌아갈 문의 주소 — 문이 든다(0309 §3 4). */
import { DOOR_HASH } from './v2-door.js';

/** 이 화면이 쓰는 팩 이름 하나. */
export const PACK = 'step';

/** ★바깥이 읽는 자리 — 렌즈 하나(하네스가 이 이름으로 센다). */
export const LENS_ATTR = 'data-lens';

export { SKELETON_ATTR, STEP_ATTR };

/** 윤달 「몰라요」 ∧ 두 후보일 때 `judgePair` 로 넘기는 음력 칸(v2-couple-steps.js 의 LEAP_UNKNOWN_KEYS · v2-today-steps.js 의 LUNAR_KEYS 와 같은 이름). */
const LEAP_UNKNOWN_KEYS = Object.freeze(['calendar', 'leapMonth', 'lunarDate', 'birthCandidates']);

/**
 * ★보드의 0 번 = 나. 윤달 「몰라요」 ∧ 두 후보(`birthCandidates`)면 후보 · 달력 칸을 **버리지 않는다**(판정 `0364 §2-2` L5 · 03장 §2 · L4 `judgeCouple` 꼴) —
 * 엔진이 한 벌로 합친다(11장 §2-b). 그 밖(양력 · 윤달 확정)은 앞 판 그대로 `{birth, hour}`(바이트 동일).
 * @param {{birth:string, hour?:number, birthCandidates?:string[]}} person
 */
export function boardMe(person) {
  const me = { birth: person.birth, hour: person.hour };
  if (person.birthCandidates !== undefined) for (const k of LEAP_UNKNOWN_KEYS) me[k] = person[k];
  return me;
}

/**
 * 쌍 전부 — 입력 순서 그대로(⛔정렬 0 · 09장 §4 의 「구성원 입력 순」이 여기 기댄다).
 * @param {Array<{birth:string, hour?:number}>} people 나를 0 번으로
 * @param {string} when
 */
export function allPairs(people, when) {
  const out = [];
  for (let i = 0; i < people.length; i += 1) {
    for (let j = i + 1; j < people.length; j += 1) {
      const pair = { i, j, relation: judgePair(people[i], people[j], when, null).relation };
      /* ★입력 사실 — 이 쌍에서 윤달 「몰라요」 두 후보(`birthCandidates`)인 사람의 번호(0393 C (135) · qa-BD 반려).
         ⛔방향 null 로 윤달을 **추론하지 않는다** — 절입일 · 시 없음도 null 을 낸다. 없으면 칸을 안 단다(앞 판 꼴 그대로). */
      const leap = [i, j].filter((k) => people[k] && people[k].birthCandidates !== undefined);
      if (leap.length) pair.leapUnknownOf = leap;
      out.push(pair);
    }
  }
  return out;
}

/**
 * 렌즈 셋의 글자 — ⛔DOM 없음(그래서 시험이 이 함수를 바로 잰다).
 *
 * ★나(0 번)의 역할을 본다 — 팩 글자가 「**내가** 주는 쪽」이라 주어가 나다.
 * @param {Record<string,string>} pack loadV2Pack('step') 결과
 * @param {Array<{i:number, j:number, relation:object}>} pairs
 */
export function boardLensTexts(pack, pairs, boardPack = null, me = 0) {
  if (!pack || typeof pack !== 'object') throw new TypeError('v2-board-lenses: pack is required');
  const pick = (key) => {
    const v = pack[key];
    /* ★모르면 터진다 — 팩에 없는 키를 빈 칸으로 때우지 않는다. */
    if (typeof v !== 'string') throw new Error(`v2-board-lenses: pack key missing '${key}'`);
    return v;
  };

  /** 다른 팩에서 한 줄 — ⛔없으면 **터진다**(빈 칸으로 안 때운다). */
  const pickFrom = (p, key) => {
    const v = p && p[key];
    if (typeof v !== 'string') throw new Error(`v2-board-lenses: pack key missing '${key}'`);
    return v;
  };

  const top = topPair(pairs);
  /* ★★역할은 **「내가 낀 쌍」**에서 난다(2026-09-22 · 09장 §4 개정 · `0288 §1-ⓒ`) —
     ⚠️앞 판은 **1위 쌍**이었고, 그 쌍이 **남들끼리**인 날 화면이 「**내가** 주는 쪽」이라고 말했다.
     ⇒ 글자의 주어가 나이므로 쌍도 나여야 한다 · 1위 쌍이 나를 포함하면 **같은 쌍**이다.
     ⛔「둘 다 0 이상」 조건은 여기 없다 — 역할은 순위가 아니다(후보 0 인 날에도 선다). */
  const mine = myPair(pairs, me);
  const role = roleOf(mine.pair);
  const watch = watchPairs(pairs);

  /* ★★**렌즈의 신호·해석이 섰다**(2026-09-23 · 09장 §2-e · `0295 §2`) — 어느 값에서 밴드를 집는지
     장이 채웠다(`lensBand`). ⇒ 앞 회차의 표지(`boardLensBand`)가 내려갔다.
     ⛔**그 렌즈가 안 서면 밴드도 안 선다**(규약 7) — 후보 0 · 차 0 · 주의 쌍 없음. */
  const ctx = { top, mine, me, watch };
  const withBand = (row) => {
    const band = lensBand(row.lens, ctx);
    if (!band) return row;
    row.band = band;
    row.signal = pick(BOARD_SIGNAL[row.lens][band]);
    row.interp = pick(BOARD_INTERP[row.lens][band]);
    return row;
  };

  return BOARD_LENSES.map((lens, idx) => {
    const row = {
      lens, n: idx + 1, q: pick(Q_BOARD[lens]), body: null, unruled: null, standsNot: null,
      band: null, signal: null, interp: null,
    };
    if (lens === 'pair') {
      /* ★★**후보가 없으면 「없다」를 말한다**(09장 §4 꼬리 · `0286` §1-ⓒ · 감독 승인 문구).
         「주의할 조합」과 **같은 꼴**이다 ⇒ 앞 회차의 임시(`boardRules`)가 내려갔다.
         ⚠️그 날 `{signal}`·`{interp}` 는 렌즈 ① 에 **서지 않는다**(규약 7 · 아래에서 안 붙인다). */
      if (!top.pair) {
        row.body = boardPack ? pickFrom(boardPack, BOARD_PAIR_NONE) : null;
        row.pairNone = true;
        return row;
      }
      row.body = pick(BOARD_PAIR);
      row.pair = [top.pair.i, top.pair.j];
      return withBand(row);
    }
    if (lens === 'role') {
      /* ★**장이 답한 둘**(09장 §4 꼬리): **차가 정확히 0 이면 문장이 서지 않는다** ·
         **내가 낀 쌍이 없으면**(n = 1) 그건 보드가 아니다. ⇒ 임시가 아니라 **규칙대로 안 서는 것**이다.
         ⚠️★`noTopPair` 는 이제 **안 난다**(후보 0 이어도 내가 낀 쌍은 있다 · `0288`). */
      /* W2: 차이 0만 동점이다. 값이 없으면 입력 사실에 맞춰 윤달 사유 또는 판정 불가를 안내한다. */
      if (!role.role) {
        const meLeap = !!mine.pair && Array.isArray(mine.pair.leapUnknownOf) && mine.pair.leapUnknownOf.includes(me);
        row.standsNot = !mine.pair ? 'noPairWithMe' : (role.value === 0 ? 'zeroDifference' : (meLeap ? 'leapUnknown' : 'unavailable'));
        return row;
      }
      row.body = pick(BOARD_ROLE[role.role]);
      row.role = role.role;
      row.pair = [mine.pair.i, mine.pair.j];
      return withBand(row);
    }
    /* ★「없으면 **「없다」를 말한다**」 — 빈 자리를 말로 채우는 것이 09장 §4 의 규칙이다.
       ⚠️그 날은 밴드가 **안 선다**(§2-e 「주의 쌍 없음」) — 「없다」 한 줄만 남는다. */
    row.body = pick(watch.length ? BOARD_WATCH.yes : BOARD_WATCH.no);
    row.watch = watch.length;
    return withBand(row);
  });
}

/**
 * ★뒤로 가는 손이 **구성원 칸에서** 가는 곳 — 문 하나(v2-door 가 이 면으로 오는 유일한 입구다).
 * ⚠️결과 장에서 누르면 구성원 칸으로 돌아간다(컴프 7g ① 과 ② 는 다른 장이다).
 * ⛔주소 글자를 여기 안 적는다 — 문이 제 주소를 든다(v2Door V2).
 */
export const BOARD_BACK_HASH = DOOR_HASH;

/**
 * ★구성원 칸 수 = 나를 뺀 사람 수 — 7h 한도 「나 포함 5명」 ⇒ 나 밖 1~4.
 * 처음은 둘(앞 회차 판 그대로 · 완주 하네스가 칸 둘을 전제한다).
 */
export const OTHERS_MIN = 1;
export const OTHERS_MAX = 4;
export const OTHERS_START = 2;

/** ★바깥이 읽는 자리 — 얼굴 하나 · 강조(하네스가 이 이름으로 센다). */
export const MEMBER_ATTR = 'data-member';
export const PICKED_ATTR = 'data-picked';

function span(cls) {
  const s = document.createElement('span');
  s.className = cls;
  return s;
}

/**
 * ★얼굴 하나 — 컴프 7g ② 의 루미 얼굴(타일 · 얼굴 · 눈 둘 · 입 하나).
 * ⛔인자를 안 받는다 — 표정은 **모두 같다**(헌법 제4조 · 표정 차이는 판단을 만든다).
 *   강조는 이 노드 **밖**(감싸는 자리의 속성)에서 옷으로만 선다 ⇒ 이 마크업은 구성원마다 바이트 동일이다.
 */
export function faceGlyph() {
  const tile = span('v2-board__face');
  tile.setAttribute('aria-hidden', 'true');
  const disc = span('v2-board__face-disc');
  disc.appendChild(span('v2-board__eye v2-board__eye--l'));
  disc.appendChild(span('v2-board__eye v2-board__eye--r'));
  disc.appendChild(span('v2-board__mouth'));
  tile.appendChild(disc);
  return tile;
}

/**
 * ★줄 나눔 — 컴프 7g ② 는 다섯을 **둘 · 셋** 두 줄로 놓았다(앞 줄 = 내림 절반).
 * ⚠️컴프가 그린 것은 다섯뿐이다 — 넷은 같은 꼴(둘 · 둘), 셋 이하는 한 줄로 둔다(보고 목록).
 * @param {number} n 얼굴 수(나 포함)
 */
export function faceRows(n) {
  if (n <= 3) return [n];
  const first = Math.floor(n / 2);
  return [first, n - first];
}

/**
 * ★얼굴 줄 — 구성원마다 얼굴 하나 · 이름 하나(입력 순 · 나 = 0 번).
 * ★강조 = **렌즈 ① 이 고른 쌍**만(0309 §1 ⓑ) — 고른 쌍이 없는 날(후보 0)은 강조 0.
 * @param {string[]} labels 부르는 말(나 · 부르는 이름 · 사람 N) — ⛔계산에 안 들어간다
 * @param {number[]|null} picked 렌즈 ① 의 쌍(입력 순 두 자리)
 */
export function boardFaces(labels, picked) {
  const card = document.createElement('div');
  card.className = 'v2-board__faces';
  const on = new Set(picked || []);
  let at = 0;
  for (const count of faceRows(labels.length)) {
    const row = document.createElement('div');
    row.className = 'v2-board__face-row';
    for (let k = 0; k < count; k += 1, at += 1) {
      const m = span('v2-board__member');
      m.setAttribute(MEMBER_ATTR, String(at));
      if (on.has(at)) m.setAttribute(PICKED_ATTR, '1');
      m.appendChild(faceGlyph());
      const nm = span('v2-board__name');
      nm.textContent = labels[at];
      m.appendChild(nm);
      row.appendChild(m);
    }
    card.appendChild(row);
  }
  return card;
}

/**
 * 화면을 그린다. ⛔라우터 말고는 아무도 안 부른다(링크 0).
 * @param {{birth:string, hour?:number}} person 나
 * @param {string} when 'YYYY-MM-DD'
 */
export function renderV2BoardLenses(person, when) {
  const root = document.createElement('section');
  root.className = 'v2-steps v2-steps--board';
  root.setAttribute('data-subject', 'group');           // 주어 격자 — 보드는 여럿
  ensureV2Styles(document, 'board');                    // ★v2 옷(토큰 + 공용 + 이 면의 인디고)

  /* ★★**보드 머리 글자가 왔다**(2026-09-23 · 09장 §2-e · 컴프 7g 도장 · `0295` 판정정정):
     `{boardTitle}` =「오늘의 사이」 — ⚠️앞 제안 「오늘의 관계판」은 **무효**가 됐다(디자인 대안 채택).
     ⇒ 앞 회차의 표지(`boardChrome`)가 내려갔다.
     ★★**뒤로 가는 손**(2026-09-28 · 0309 §1 ⓓ) — 궁합 머리와 **같은 부품**(v2-steps__head · __back · __title).
     ⛔컴프 머리 오른쪽의 boardTitle mono 는 **주석**이라 안 짓는다. */
  const head = document.createElement('div');
  head.className = 'v2-steps__head';
  const back = backButton();                            // ★공용 부품(궁합 · 상대 보기와 같은 단추 · 0311 §3 4-4)
  head.appendChild(back);
  head.appendChild(line('t-h2 v2-steps__title', t('v2steps.boardTitle')));
  root.appendChild(head);

  const body = document.createElement('div');
  body.className = 'v2-steps__body';
  root.appendChild(body);

  /* ★결과 장 — 컴프 7g ② 는 구성원 칸(①)과 **다른 장**이다 ⇒ 결과가 서면 칸을 숨기고, 뒤로 가면 되돌린다. */
  const out = document.createElement('div');
  out.className = 'v2-steps__steps';
  out.hidden = true;

  /* ★★구성원 칸에 글자가 왔다(2026-09-23 · 0293 · 7판 7g): 나 · 사람 N · 부르는 이름 · 안내.
     ⇒ 앞 회차의 표지(boardTarget)가 내려갔다.
     ★★인원을 늘리고 줄이는 자리가 이 회차에 섰다(0309 §3 4 · 컴프 7g ① 의 − · 「+ 한 사람 더」) —
     앞 판이 「다음 회차 몫」이라 글자만 두던 것이다. ⚠️칸의 옷(회색 묶음 카드 · 2/6 세기)은 안 옮겼다(보고 목록). */
  const form = document.createElement('div');
  form.className = 'v2-skeleton__target';
  form.appendChild(line('t-body v2-board__input-help', t('v2steps.boardInputHelp')));
  form.appendChild(line('t-caption v2-board__me', `${t('v2steps.boardMe')} · ${t('v2steps.boardMeNote')}`));
  /* ★★**인원을 늘리고 줄인다**(2026-09-28 · 0309 §3 4 — 얼굴 수 = 구성원 수 · 2~5) —
     7g ① 의 빼기(−) · 「+ 한 사람 더」. 글자는 둘 다 이미 있다(7h 확정 · 새 글자 0).
     ★자리 글자 「사람 N」의 N 은 **나를 1 로 센 자리**다(7g ① 「나 · 지원 · 사람 3 · 사람 4」).
     ⚠️칸이 빠지면 뒤 칸의 N 과 id 가 앞으로 당겨진다(id 는 하네스가 차례로 찾는다). */
  const list = document.createElement('div');
  list.className = 'v2-board__rows';
  form.appendChild(list);
  const rows = [];
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'v2-board__add';
  add.textContent = t('v2steps.boardAdd');
  const renumber = () => {
    rows.forEach((r, k) => {
      r.birth.id = `v2b-member${k + 1}`;
      r.name.id = `v2b-name${k + 1}`;
      const personLabel = t('v2steps.boardPerson').replace('{n}', String(k + 2));
      r.label.textContent = personLabel;
      /* ★★자리글자(0334 §2-8 B6 3 · 컴프 7g ① 「YYYY.MM.DD」·「사람 N」) — 생년월일 칸은 늘 같은 꼴(새 글자 0 ·
         `birth.hintFormat` 재사용) · 부르는 이름 칸은 **바로 옆 라벨과 같은 말**(비우면 그 자리 글자로 불린다는 뜻 ·
         `v2steps.boardNameHelp` 「비우면 넣은 순서대로 불러요」와 같은 값). 색은 표 `--v2-ink-placeholder`(v2-board.css). */
      r.birth.placeholder = t('birth.hintFormat');
      r.name.placeholder = personLabel;
      /* ⛔마지막 한 칸은 못 뺀다(나 혼자는 보드가 아니다) — 누를 수 없는 단추는 **안 그린다**. */
      r.remove.hidden = rows.length <= OTHERS_MIN;
    });
    add.hidden = rows.length >= OTHERS_MAX;
  };
  const addRow = () => {
    const wrap = document.createElement('div');
    wrap.className = 'v2-board__row';
    const label = line('t-caption v2-board__person', '');
    const el = document.createElement('input');
    el.type = 'text';
    el.inputMode = 'numeric';
    el.maxLength = 10;
    el.className = 'v2-skeleton__target-input';
    const nm = document.createElement('input');
    nm.type = 'text';
    nm.maxLength = NAME_MAX;
    nm.className = 'v2-skeleton__name-input';
    /* ★저장된 부르는 이름 다시 채우기(0336 §2-2 ② · 궁합 · 상대 보기와 한 손) — 제출 때 빈 칸 = 사람이 지웠다. */
    wireNameRefill(el, nm);
    el.addEventListener('input', () => { fieldError(el, null); });   // ★그 줄 칸 입력 = 그 줄 오류만 걷음(0366 §16-2 1′ · 다른 줄은 남는다)
    const rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'v2-board__remove';
    rm.textContent = t('v2steps.boardRemove');
    rm.setAttribute('aria-label', t('feedback.delete'));
    wrap.appendChild(label);
    wrap.appendChild(el);
    wrap.appendChild(nm);
    wrap.appendChild(rm);
    const r = { wrap, label, birth: el, name: nm, remove: rm };
    rm.addEventListener('click', () => {
      if (rows.length <= OTHERS_MIN) return;
      rows.splice(rows.indexOf(r), 1);
      wrap.remove();
      renumber();
    });
    rows.push(r);
    list.appendChild(wrap);
    renumber();
  };
  for (let k = 0; k < OTHERS_START; k += 1) addRow();
  add.addEventListener('click', () => { if (rows.length < OTHERS_MAX) addRow(); });
  form.appendChild(add);
  form.appendChild(line('t-caption v2-board__name-help', t(isStorageBlocked() ? 'error.storageBlocked' : 'v2steps.boardNameHelp')));
  /* ★★안 읽힌 줄을 말하는 자리 = **그 줄 생일 칸의 fieldError**(판정 0366 §16-2 1 · 1′ · design.md §10 계층 1) — 폼 끝 한 줄(v2-step__note)은 철회.
     줄마다 칸 바로 아래 · 글자 birth.fillAll(궁합 · 그 사람 보기와 같은 문장 · 새 글자 0) · 쌓임 0(같은 칸 = 같은 노드) ·
     그 줄 칸 input 이 그 줄 오류만 걷는다(addRow). ⛔무엇을 안 읽힘으로 보나(digitsToISO 빈 글자)는 앞 판 그대로 — 판정 손 0. */
  const go = document.createElement('button');
  go.type = 'button';
  go.className = 'btn btn--primary v2-skeleton__go';
  go.textContent = t('v2steps.boardStart');          // `{start}` =「사이 보기」(09장 §2-e · 7g 도장)
  form.appendChild(go);
  body.appendChild(form);
  body.appendChild(out);

  /* ★뒤로 — 결과 장이면 구성원 칸으로(입력은 그대로) · 칸이면 문으로. */
  back.addEventListener('click', () => {
    if (form.hidden) {
      form.hidden = false;
      out.hidden = true;
      return;
    }
    backTo(BOARD_BACK_HASH);
  });

  /* The answer is for the form as it was sent: a later tap or an edit while the packs load drops it. */
  let taps = 0;
  const typedRows = () => JSON.stringify(rows.map((r) => [r.birth.value, r.name.value]));
  go.addEventListener('click', () => {
    const tap = (taps += 1);
    const sent = typedRows();
    const births = rows.map((r) => digitsToISO(r.birth.value));
    /* The couple screen's rule and sentences: a date that does not exist, is in the future or is under 10 is refused too. */
    const refused = births.map((b) => {
      if (!b) return t('birth.fillAll');
      if (isEligibleBirth(b, { minAge: 10 })) return null;
      const day = birthInvalidDayInfo(b);
      return day ? t('birth.invalidDay', day) : t(birthErrorKey(birthReason(b, { minAge: 10 })));
    });
    rows.forEach((r, i) => { fieldError(r.birth, refused[i]); });   // 줄마다 그 칸 · 읽힌 줄은 걷음
    if (refused.some(Boolean)) { revealFieldError(rows[refused.findIndex(Boolean)].birth); return; }   // ★첫 오류 줄 칸을 창 안으로 · 포커스(0366 §17-2 1)
    /* ★부르는 이름 — 기기 안에만 · ⛔아래 `allPairs` 는 **생일만** 받는다(03장 한 줄). */
    /* Names are stored by birth date: rows sharing a date must not wipe each other, and each face keeps its own row's name. */
    const typed = rows.map((r) => trimName(r.name.value));
    births.forEach((day) => saveCallName(day, typed.findLast((name, i) => name && births[i] === day) ?? null));
    /* ★부를 말 — 비면 자리 글자 「사람 N」(7g · N = 나를 1 로 센 자리). 「나」는 늘 「나」다. */
    const label = [t('v2steps.boardMe'),
      ...typed.map((name, i) => name || t('v2steps.boardPerson').replace('{n}', String(i + 2)))];
    Promise.all([loadV2Pack(PACK), loadV2Pack(BOARD_PACK)]).then(([pack, boardPack]) => {
      if (tap !== taps || sent !== typedRows()) return;
      out.replaceChildren();
      out.hidden = false;
      if (!pack || !boardPack) {
        /* The form stays with its input; retry presses its button again (failed packs are not cached). */
        const missing = line('t-body', t('v2steps.packMissing'));
        missing.setAttribute('role', 'alert');
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'btn btn--ghost tap';
        retry.setAttribute('data-act', 'v2-pack-retry');
        retry.textContent = t('common.retry');
        retry.addEventListener('click', () => { go.focus({ preventScroll: true }); go.click(); });
        out.append(missing, retry);
        retry.scrollIntoView?.({ block: 'center' });
        return;
      }
      form.hidden = true;
      /* ★나를 0 번으로 — 「내가 주는 쪽」이 나를 가리키려면 입력 순의 첫째가 나여야 한다. */
      const people = [boardMe(person), ...births.map((birth) => ({ birth }))];
      /* ★★**계산은 여기서 한 번**이다(0311 §5 4 · 헌법 5-b 액션 무관) — 아래 렌즈 버튼은 **이미 난 값**을
         골라 보여 줄 뿐이고 엔진을 다시 부르지 않는다(⇒ 버튼을 바꿔도 트레이스가 바이트 동일). */
      const pairs = allPairs(people, when);
      const lensRows = boardLensTexts(pack, pairs, boardPack);
      const watchOne = watchPairs(pairs);
      const cards = new Map(lensRows.map((row) => [row.lens, lensCard(row, label, boardPack, watchOne)]));

      /* ★★**7g 모양**(0311 §3 4-5 · 컴프 7g ②~⑦): 제목 「무엇이 궁금해요?」 · 얼굴 줄 · 렌즈 버튼 셋 · 결과 카드 **하나**.
         ⚠️앞 판은 세 렌즈를 질문 제목으로 **전부 쌓았다** — 렌즈 ② 제목 「그 관계에서…」가 렌즈 ① 쌍을 가리키는
         것처럼 읽혔다(B1). ⇒ 쌓은 세 카드는 **지웠다** · 질문 글자(`{q}`)는 값으로만 남는다. */
      const ask = line('t-h2 v2-board__ask', t('v2steps.boardAsk'));
      out.appendChild(ask);
      out.appendChild(line('t-body v2-board__lens-help', t('v2steps.boardLensHelp')));

      /* ★★**얼굴 줄**(컴프 7g ②~⑦) — 강조 = **고른 렌즈의 쌍**(7g ③ 「나 · 사람 3」 · ④ 「사람 3 · 사람 5」).
         처음 = 렌즈 ① 이라 처음 강조는 렌즈 ① 쌍 그대로다(0309 §1 ⓑ) · 쌍이 없는 렌즈는 강조 0(7g ⑤~⑦). */
      const faces = boardFaces(label, null);
      out.appendChild(faces);

      const picks = document.createElement('div');
      picks.className = 'v2-board__lenses';
      out.appendChild(picks);
      const slot = document.createElement('div');
      slot.className = 'v2-board__slot';
      out.appendChild(slot);

      let artSwitching = false;
      const show = (lens) => {
        for (const b of picks.children) b.setAttribute('aria-pressed', String(b.getAttribute(LENS_PICK_ATTR) === lens));
        const card = cards.get(lens);
        slot.replaceChildren(card);
        markPicked(faces, card.pair);
      };
      for (const lens of BOARD_LENSES) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'v2-board__lens';
        b.setAttribute(LENS_PICK_ATTR, lens);
        b.textContent = t(LENS_LABEL_KEY[lens]);
        b.addEventListener('click', () => {
          if (artSwitching) return;
          show(lens);
          if (flag('v2Art')) {
            artSwitching=true;
            for (const button of picks.children) button.disabled=true;
            v2ArtRun(slot,slot,'fade',()=>{
              for (const button of picks.children) button.disabled=false;
              artSwitching=false;
            },{duration:160});
          }
        });
        picks.appendChild(b);
      }
      show(BOARD_LENSES[0]);
      // The form is hidden now, so keyboard focus moves to the result heading instead of dropping to <body>.
      focusStepHeading(ask);
    });
  });

  return root;
}

/** ★렌즈 → 버튼 글자 키(컴프 7g 버튼 셋 · ①·③ 은 7g/BD · ② 는 7h 도장). ⛔한글을 여기 안 적는다. */
export const LENS_LABEL_KEY = Object.freeze({
  pair: 'v2steps.boardLensPair', role: 'v2steps.boardRoleCta', watch: 'v2steps.boardLensWatch',
});

/** ★바깥이 읽는 자리 — 렌즈 고르는 버튼(하네스가 이 이름으로 누른다). */
export const LENS_PICK_ATTR = 'data-lens-pick';

/** 얼굴 줄의 강조를 **한 쌍**으로 다시 건다(없으면 0). ⛔얼굴 마크업은 안 건드린다(표정 동일). */
function markPicked(faces, pair) {
  const on = new Set(pair || []);
  for (const m of faces.querySelectorAll(`[${MEMBER_ATTR}]`)) {
    if (on.has(Number(m.getAttribute(MEMBER_ATTR)))) m.setAttribute(PICKED_ATTR, '1');
    else m.removeAttribute(PICKED_ATTR);
  }
}

/** ★안 서는 렌즈 ② 가 드는 한 문장의 팩 키 — 차 0 은 기울지 않았다 · 윤달 몰라요 나는 사유(0393 C (135)). */
const STANDS_NOT_KEY = Object.freeze({ zeroDifference: BOARD_ROLE_EVEN, leapUnknown: BOARD_ROLE_LEAP_UNKNOWN, unavailable: 'board.roleUnavailable' });

/**
 * ★안 서는 렌즈가 카드에 드는 확정 문장 — ⛔DOM 없음(시험이 이 함수를 바로 잰다 · 화면 lensCard 가 같은 함수를 부른다).
 * 표에 없는 안 섬(noPairWithMe 등)은 null · 표에 있는데 팩에 없으면 **터진다**(빈 칸으로 안 때운다).
 * @param {{standsNot:string|null}} row boardLensTexts 의 한 줄
 * @param {Record<string,string>} boardPack loadV2Pack('board') 결과
 * @returns {string|null}
 */
export function standsNotText(row, boardPack) {
  const key = row && row.standsNot ? STANDS_NOT_KEY[row.standsNot] : undefined;
  if (key === undefined) return null;
  const v = boardPack && boardPack[key];
  if (typeof v !== 'string') throw new Error(`v2-board-lenses: pack key missing '${key}'`);
  return v;
}

/**
 * ★결과 카드 하나(컴프 7g ②~④ · ⑤~⑦) — 렌즈마다 **한 번** 짓고 버튼이 갈아 끼운다.
 *   선 렌즈: 쌍 알약 둘 · `{boardX}` · 「두 사람 운」 `{signal}` · 「풀이」 `{interp}`.
 *   안 선 렌즈: **확정 문장 한 장**뿐(두 줄 없음 · 규약 7) — ① 후보 0 · ② 차 0 · ③ 챙길 관계 없음.
 * @returns {HTMLElement & {pair: number[]|null}}
 */
function lensCard(row, label, boardPack, watch) {
  const card = document.createElement('div');
  card.className = 'v2-step v2-board__result';
  card.setAttribute(LENS_ATTR, row.lens);
  /* ★**규칙대로 안 서는 것**은 임시가 아니다 — **왜인지**를 속성으로 든다(09장 §4 꼬리). */
  if (row.standsNot) card.setAttribute('data-stands-not', row.standsNot);
  if (row.pairNone) card.setAttribute('data-pair-none', '1');
  if (row.band) card.setAttribute('data-band', row.band);

  /* ★쌍 — 렌즈 ①·② 는 규칙이 고른 쌍 · 렌즈 ③ 은 **주의 쌍이 정확히 하나일 때만**(09장 §4 가 「주의 쌍」을 홑으로 쓴다).
     ⚠️둘 이상인 날 어느 쌍을 알약으로 보일지는 장이 안 골랐다 ⇒ 알약을 안 세운다(⛔고르는 규칙을 짓지 않는다 · 보고). */
  let pair = row.pair || null;
  if (!pair && row.lens === 'watch' && watch.length === 1) pair = [watch[0].i, watch[0].j];
  card.pair = pair;
  if (pair) {
    /* ★부르는 이름이 오면 그 이름, 비면 **자리 글자**(사람 N · 나) — ⛔이름은 계산에 안 들어간다. */
    const head = document.createElement('div');
    head.className = 'v2-board__pair';
    head.setAttribute('data-pair', pair.join('-'));
    head.appendChild(line('v2-board__pill', label[pair[0]]));
    const dot = line('v2-board__pair-dot', '·');
    dot.setAttribute('aria-hidden', 'true');
    head.appendChild(dot);
    head.appendChild(line('v2-board__pill', label[pair[1]]));
    card.appendChild(head);
  }

  /* ★차 0 = 「기울지 않았다」(팩 `board.roleEven` · 컴프 7g ⑥) — 역할 값은 여전히 **안 선다**.
     ★윤달 몰라요 나 = 같은 자리에 사유 문장(0393 C (135) · 새 꼴 0) — 글자 고르기는 standsNotText 하나. */
  const text = row.lens === 'watch' && watch.length > 1
    ? t('v2steps.boardWatchManyHelp')
    : row.body || standsNotText(row, boardPack);
  if (typeof text === 'string') card.appendChild(line('t-body v2-step__body', text));

  /* ★★신호·해석(09장 §2-e · 라벨 = 7g 「두 사람 운」·「풀이」) — ⚠️그 렌즈가 안 서면 둘 다 안 선다(규약 7). */
  if (row.signal) {
    card.appendChild(line('v2-board__label v2-board__signal-label', t('v2steps.boardSignalLabel')));
    card.appendChild(line('t-body v2-step__signal', row.signal));
  }
  if (row.interp) {
    card.appendChild(line('v2-board__label v2-board__interp-label', t('v2steps.interpLabel')));
    card.appendChild(line('t-body v2-step__interp', row.interp));
  }
  return card;
}
