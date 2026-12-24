// 문 하나 — #/v2 입구 · 판정 0284 §3
//
// ★왜 있나: 면들이 섰으니 **사람이 한 곳에서 다 걸어 볼 수 있어야** 한다(Kenny 결정 09-21 「흐름을 먼저 본다」).
//   ⇒ 이 한 장이 문 뒤의 면들로 가는 **유일한 입구**다.
//
// ⛔**v1 에서 이 문(#/v2)으로 오는 링크는 0 이다** — 주소를 아는 사람만 온다(0284 §3·§7).
//   ⇒ 여기서 v1 라우트로도 안 내보낸다(문은 한 방향이다).
// ★정정(0394 · 판 RC30-T) — 「문 뒤의 면」 셋은 이제 **v1 화면에 입구가 있다**: 설정 「내 리포트 ›」 → report ·
//   사람 탭 「오늘의 관계 ›」 → board · 사람 상세 「{name}의 오늘 보기 ›」 → couple/curious.
//   입구들은 주소 글자를 안 쓰고 아래 DOORS 에서 집는다(web/v2Entries.js) — 그래서 「주소 글자는 문만 든다」 는 그대로다.
//
// ★라벨: 팩에 면 이름이 있으면 그것, 없으면 **라우트 이름 그대로**(표지 · 임시로 센다).
//   ⚠️실측 — _v2 팩 어디에도 면 이름 글자가 없다(걸음 문장과 리포트 층 문장뿐) ⇒ 라우트 이름으로 섰다.
//
// ⚠️★이 파일 주석에 backtick 을 안 쓴다 — qa-gate 의 screen literal 검사가
//   backtick 을 문자열 구분자로 읽어서 주석 속 한글을 노출 리터럴로 센다.

import { t } from '../i18nClient.js';

/**
 * ★문 자신의 주소 — 문 뒤의 면이 「뒤로」 돌아올 곳(0309 §3 4 · 보드 면 뒤로 가는 손).
 * ⛔주소 글자는 **문만** 든다(v2Door V2 가 문 밖의 이 글자를 링크로 센다) — 문 뒤의 면은 이 이름으로 부른다.
 */
export const DOOR_HASH = '#/v2';

// Result-only destination; it is not a standalone door entry.
export const MEET_CALENDAR_HASH = '#/v2/meet-calendar';
// P3 keep and share: reached from the today result and from the collection; not door entries.
export const KEEP_CARDS_HASH = '#/v2/cards';
export const KEEP_WEEK_HASH = '#/v2/week';
export const KEEP_SEND_HASH = '#/v2/send';

/** ★바깥이 읽는 자리 — 문이 내놓는 링크(하네스가 이 이름으로 센다). */
export const DOOR_LINK_ATTR = 'data-door';

/**
 * ★문이 여는 것 — **면 넷과 경로 하나**(09장 §1 의 면 셋 + 리포트 면 · 「상대 보기」는 궁합의 경로).
 * ⛔라벨을 **글자로 안 적는다** — 라우트 이름이 곧 표지다(팩에 면 이름이 없다).
 */
export const DOORS = Object.freeze([
  Object.freeze({ id: 'today', hash: '#/v2/today' }),
  Object.freeze({ id: 'couple', hash: '#/v2/couple' }),
  /* ★경로는 **면 밑에** 달린다 — id 도 라우트 이름 그대로(`couple/curious`). ⛔한글 글자 0. */
  Object.freeze({ id: 'couple/curious', hash: '#/v2/curious', path: true }),
  Object.freeze({ id: 'report', hash: '#/v2/report' }),
  Object.freeze({ id: 'board', hash: '#/v2/board' }),
]);

/**
 * 화면을 그린다. ⛔라우터 말고는 아무도 안 부른다.
 * @returns {HTMLElement}
 */
export function renderV2Door() {
  const root = document.createElement('section');
  root.className = 'v2-door stack';
  /* 주어 격자 — 이 장은 **길잡이**이지 누구의 이야기도 아니다(meta). */
  root.setAttribute('data-subject', 'meta');

  /* ★제목도 링크 라벨도 글자가 없다 ⇒ 하나로 센다(`doorLabels`). */
  const title = document.createElement('h1');
  title.className = 't-h2';
  title.textContent = t('flow.doorTitle');
  root.appendChild(title);
  const help = document.createElement('p');
  help.className = 't-body t-muted';
  help.textContent = t('flow.doorBody');
  root.appendChild(help);
  const labelKeys = { today: 'flow.doorToday', couple: 'flow.doorCouple', 'couple/curious': 'flow.doorCurious', report: 'flow.doorReport', board: 'flow.doorBoard' };

  const list = document.createElement('nav');
  list.className = 'v2-door__list stack';
  for (const d of DOORS) {
    const a = document.createElement('a');
    a.className = 'btn btn--ghost btn--block tap v2-door__link';
    a.setAttribute('href', d.hash);
    a.setAttribute(DOOR_LINK_ATTR, d.id);
    if (d.path) a.setAttribute('data-door-path', '1');
    /* ★라벨 = **라우트 이름 그대로**(표지지 문구가 아니다 · 0278 §4 · 0284 §3). */
    a.textContent = t(labelKeys[d.id]);
    list.appendChild(a);
  }
  root.appendChild(list);

  /* ⚠️문 뒤라는 사실을 화면이 **말하지 않는다** — 말하려면 글자가 필요하고 그건 새 문구다.
     대신 속성으로 든다(자·하네스가 읽는다 · 사용자에게는 안 보인다). */
  // R8 approved labels replace the temporary markers.
  return root;
}

/** 문이 여는 주소들 — ⛔이 함수는 글자를 만들지 않는다(라우터·자가 읽는다). */
export const doorHashes = () => DOORS.map((d) => d.hash);
