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
//   · 사람 넣는 칸 — 컴프가 안 그렸다(생일 칸 둘 + 버튼 하나로 이었다).
//   · 렌즈의 signal·interp 밴드 — 여는 층이 「쌍 여럿의 directional·current」라 어느 것인지 장에 없다.
//   · 사람을 가리키는 글자 — 09장 §2 가 이름 슬롯을 갈래 0 으로 두고 「이름은 입력이지 문구가 아니다」라 적었다.
//     그런데 이 칸은 생일만 받는다 ⇒ 「이 사이」가 **어느 사이인지** 화면이 말하지 못한다.
//
// ⚠️★이 파일 주석에 backtick 을 안 쓴다 — qa-gate 의 screen literal 검사가
//   backtick 을 문자열 구분자로 읽어서 주석 속 한글을 노출 리터럴로 센다.

import { t } from '../i18nClient.js';
import { loadV2Pack } from '../v2Pack.js';
import { judgePair } from '../../engine/judge.js';
import { digitsToISO } from '../ui/birthField.js';
/* ★부르는 이름 — 기기 안에만 · ⛔계산 인자로 안 간다(03장 한 줄). */
import { saveCallName, callNameOf } from '../callName.js';
import {
  BOARD_LENSES, Q_BOARD, BOARD_PAIR, BOARD_ROLE, BOARD_WATCH, topPair, myPair, roleOf, watchPairs,
  BOARD_PACK, BOARD_PAIR_NONE, BOARD_SIGNAL, BOARD_INTERP, lensBand,
} from '../v2BoardKeys.js';
/* ⛔`mark` 를 더 이상 안 쓴다 — 이 면의 표지 둘(`boardChrome`·`boardLensBand`)이 이 회차에 내려갔다. */
import { SKELETON_ATTR, STEP_ATTR, NAME_MAX, line, ensureV2Styles } from './v2-skeleton-bits.js';

/** 이 화면이 쓰는 팩 이름 하나. */
export const PACK = 'step';

/** ★바깥이 읽는 자리 — 렌즈 하나(하네스가 이 이름으로 센다). */
export const LENS_ATTR = 'data-lens';

export { SKELETON_ATTR, STEP_ATTR };

/**
 * 쌍 전부 — 입력 순서 그대로(⛔정렬 0 · 09장 §4 의 「구성원 입력 순」이 여기 기댄다).
 * @param {Array<{birth:string, hour?:number}>} people 나를 0 번으로
 * @param {string} when
 */
export function allPairs(people, when) {
  const out = [];
  for (let i = 0; i < people.length; i += 1) {
    for (let j = i + 1; j < people.length; j += 1) {
      out.push({ i, j, relation: judgePair(people[i], people[j], when, null).relation });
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
      if (!role.role) { row.standsNot = mine.pair ? 'zeroDifference' : 'noPairWithMe'; return row; }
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
     ⇒ 앞 회차의 표지(`boardChrome`)가 내려갔다. */
  root.appendChild(line('t-h1 v2-board__title', t('v2steps.boardTitle')));

  const body = document.createElement('div');
  body.className = 'v2-steps__body';
  root.appendChild(body);

  const out = document.createElement('div');
  out.className = 'v2-steps__steps';

  /* ── 사람 받는 자리 — ★컴프가 안 그린 상호작용이라 **가장 단순한 한 가지**(생일 칸 둘 + 버튼 하나).
       ⛔n 을 늘리는 자리(더하기 버튼 등)를 지어내지 않는다 — 모양은 디자인 방향이다. */
  /* ★★구성원 칸에 글자가 왔다(2026-09-23 · `0293` · 7판 7g): 나 · 사람 N · 부르는 이름 · 안내.
     ⇒ 앞 회차의 표지(`boardTarget`)가 내려갔다. ⛔인원을 늘리는 자리는 여전히 안 지어낸다
     (7g 는 「+ 한 사람 더 · 최대 5」를 말하지만 그 상호작용은 **다음 회차 몫**이라 글자만 둔다). */
  const form = document.createElement('div');
  form.className = 'v2-skeleton__target';
  form.appendChild(line('t-caption v2-board__me', `${t('v2steps.boardMe')} · ${t('v2steps.boardMeNote')}`));
  const names = [];
  const inputs = [0, 1].map((n) => {
    const el = document.createElement('input');
    el.id = `v2b-member${n + 1}`;
    el.type = 'text';
    el.inputMode = 'numeric';
    el.maxLength = 10;
    el.className = 'v2-skeleton__target-input';
    /* ★자리 글자 = 「사람 N」(7g) — ⛔비면 **넣은 순서대로** 부른다(이름을 지어내지 않는다). */
    form.appendChild(line('t-caption v2-board__person', t('v2steps.boardPerson').replace('{n}', String(n + 1))));
    form.appendChild(el);
    const nm = document.createElement('input');
    nm.id = `v2b-name${n + 1}`;
    nm.type = 'text';
    nm.maxLength = NAME_MAX;
    nm.className = 'v2-skeleton__name-input';
    form.appendChild(nm);
    names.push(nm);
    return el;
  });
  form.appendChild(line('t-caption v2-board__name-help', t('v2steps.boardNameHelp')));
  const go = document.createElement('button');
  go.type = 'button';
  go.className = 'btn btn--primary v2-skeleton__go';
  go.textContent = t('v2steps.boardStart');          // `{start}` =「사이 보기」(09장 §2-e · 7g 도장)
  form.appendChild(go);
  body.appendChild(form);
  body.appendChild(out);

  go.addEventListener('click', () => {
    const births = inputs.map((el) => digitsToISO(el.value));
    if (births.some((b) => !b)) { out.appendChild(line('t-caption v2-step__note', t('v2steps.birthLabel'))); return; }
    /* ★부르는 이름 — 기기 안에만 · ⛔아래 `allPairs` 는 **생일만** 받는다(03장 한 줄). */
    births.forEach((b, i) => saveCallName(b, names[i].value));
    /* ★부를 말 — 비면 자리 글자 「사람 N」(7g). 「나」는 늘 「나」다. */
    const label = [t('v2steps.boardMe'),
      ...births.map((b, i) => callNameOf(b) || t('v2steps.boardPerson').replace('{n}', String(i + 1)))];
    Promise.all([loadV2Pack(PACK), loadV2Pack(BOARD_PACK)]).then(([pack, boardPack]) => {
      if (!pack || !boardPack) { out.appendChild(line('t-body', t('v2steps.packMissing'))); return; }
      /* ★나를 0 번으로 — 「내가 주는 쪽」이 나를 가리키려면 입력 순의 첫째가 나여야 한다. */
      const people = [{ birth: person.birth, hour: person.hour }, ...births.map((birth) => ({ birth }))];
      const pairs = allPairs(people, when);

      for (const row of boardLensTexts(pack, pairs, boardPack)) {
        const sec = document.createElement('div');
        sec.className = `v2-step v2-step--${row.n}`;
        sec.setAttribute(STEP_ATTR, String(row.n));
        sec.setAttribute(LENS_ATTR, row.lens);
        sec.appendChild(line('t-h2 v2-step__q', row.q));
        if (row.body) sec.appendChild(line('t-body v2-step__body', row.body));
        /* ★**규칙대로 안 서는 것**은 임시가 아니다 — 자리만 비우고 **왜인지**를 속성으로 든다(09장 §4 꼬리).
           ⇒ 후보 0 도 이제 규칙이다(문구가 섰다) ⇒ 앞 회차의 임시(`boardRules`)가 내려갔다. */
        if (row.standsNot) sec.setAttribute('data-stands-not', row.standsNot);
        if (row.pairNone) sec.setAttribute('data-pair-none', '1');
        /* ★★**「이 사이」가 어느 사이인지 이제 말한다**(2026-09-23 · 7판 7g 「이름 · 이름」) —
           부르는 이름이 오면 그 이름, 비면 **자리 글자**(사람 N · 나)로. ⇒ 표지(`boardNames`)가 내려갔다.
           ⛔이름은 **부르는 말**이라 계산에 안 들어간다(쌍은 여전히 입력 순으로 정해진다). */
        if (row.pair) {
          const pill = line('t-caption v2-step__pair-names',
            `${label[row.pair[0]]} · ${label[row.pair[1]]}`);
          pill.setAttribute('data-pair', row.pair.join('-'));
          sec.appendChild(pill);
        }
        /* ★렌즈 ② 버튼 글자(7g) — ⛔누르는 자리는 아직 없다(보드는 액션 무관 · 글자만 선다). */
        if (row.lens === 'role' && row.body) sec.appendChild(line('t-caption v2-step__role-cta', t('v2steps.boardRoleCta')));
        /* ★★**신호·해석이 섰다**(2026-09-23 · 09장 §2-e) — 밴드를 **어느 값에서** 집는지 장이 적었다.
           ⚠️★**그 렌즈가 안 서면 둘 다 안 선다**(규약 7): 후보 0(렌즈 ①) · 차 0(렌즈 ②) · 주의 쌍 없음(렌즈 ③).
           ⛔그건 임시가 아니라 **규칙대로 없는 것**이라 표지도 안 단다. */
        if (row.band) sec.setAttribute('data-band', row.band);
        if (row.signal) sec.appendChild(line('t-body v2-step__signal', row.signal));
        if (row.interp) sec.appendChild(line('t-body v2-step__interp', row.interp));
        out.appendChild(sec);
      }
    });
  });

  return root;
}
