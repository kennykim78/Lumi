// 뼈대 — 「그 사람」 면 · 판정 0282 §3 · 규칙 0278 §4
//
// ★문 뒤에 세운다 — 링크 없는 별도 라우트(#/v2/curious). ⛔v1 #/curious 무접촉.
//
// ⚠️★★**이 면은 09장 §1 걸음 뼈대에 없다.** 표의 면은 오늘 · 궁합 · 보드 셋이다.
//   가장 가까운 자리가 {signal0} 의 「couple(상대 보기)」이고, 비고가 「같은 슬롯에 상대 트레이스」라 적었다.
//   ⇒ 이 면은 **첫 신호 한 줄**로 서고, 그 한 줄조차 **빌려 온 자리**라 표지를 단다(curiousSignal0).
//   ⛔걸음 ②③④ 를 짓지 않는다 — 없는 것은 없다고 적고 감독에게 올린다(0278 §4).
//
// ★주어는 **그 사람**이다(2인칭 관찰) — v1 #/curious 와 같은 격자(data-subject="target").
//   ⇒ 화면의 값은 전부 **상대 트레이스**에서 온다. ⛔내 트레이스를 섞지 않는다(섞으면 관계 판단이 된다).
//
// ⚠️★이 파일 주석에 backtick 을 안 쓴다 — qa-gate 의 screen literal 검사가
//   backtick 을 문자열 구분자로 읽어서 주석 속 한글을 노출 리터럴로 센다.

import { loadV2Pack } from '../v2Pack.js';
import { judgeToday } from '../../engine/judge.js';
import { digitsToISO } from '../ui/birthField.js';
import { signal0KeyOf } from '../v2CuriousKeys.js';
import { SKELETON_ATTR, STEP_ATTR, line, mark, targetForm } from './v2-skeleton-bits.js';

/** 이 화면이 쓰는 팩 이름 하나. */
export const PACK = 'step';

export { SKELETON_ATTR, STEP_ATTR };

/**
 * 첫 신호 한 줄 — ⛔DOM 없음(그래서 시험이 이 함수를 바로 잰다).
 *
 * @param {Record<string,string>} pack loadV2Pack('step') 결과
 * @param {object} targetTrace **그 사람**의 트레이스(⛔내 것이 아니다)
 */
export function curiousSignal0(pack, targetTrace) {
  if (!pack || typeof pack !== 'object') throw new TypeError('v2-curious-steps: pack is required');
  const key = signal0KeyOf(targetTrace);
  const v = pack[key];
  /* ★모르면 터진다 — 팩에 없는 키를 빈 칸으로 때우지 않는다. */
  if (typeof v !== 'string') throw new Error(`v2-curious-steps: pack key missing '${key}'`);
  return { key, text: v };
}

/**
 * 화면을 그린다. ⛔라우터 말고는 아무도 안 부른다(링크 0).
 *
 * ⚠️**나(self)를 안 받는다** — 이 면은 그 사람만 본다. 그래서 라우트도 `getSelfBirth()` 를 안 묻는다.
 * @param {string} when 'YYYY-MM-DD'
 * @returns {HTMLElement}
 */
export function renderV2CuriousSteps(when) {
  const root = document.createElement('section');
  root.className = 'v2-steps v2-steps--curious';
  root.setAttribute('data-subject', 'target');          // 주어 격자 — 그 사람(2인칭 관찰)

  /* ★면 제목 글자가 컴프·팩에 없다 ⇒ 표지(`curiousChrome`). */
  root.appendChild(mark('curiousChrome', 'curiousTitle'));

  const body = document.createElement('div');
  body.className = 'v2-steps__body';
  root.appendChild(body);

  const out = document.createElement('div');

  body.appendChild(targetForm('curiousTarget', 'v2cur-target', (digits) => {
    const birth = digitsToISO(digits);
    if (!birth) { out.appendChild(mark('curiousTarget', 'targetBirthInvalid')); return; }
    loadV2Pack(PACK).then((pack) => {
      if (!pack) { out.appendChild(mark('curiousChrome', 'packMissing')); return; }
      /* ★그 사람의 오늘 — ⛔생시는 **안 받는다**(제3자 미수집 · 07장 §4 「제3자는 항상 시주가 없다」). */
      const trace = judgeToday({ birth, when }, {});
      const s0 = curiousSignal0(pack, trace);

      const step = document.createElement('div');
      step.className = 'v2-step v2-step--1';
      step.setAttribute(STEP_ATTR, '1');
      /* ★이 한 줄은 **빌려 온 자리**다 — 그 사람 면의 걸음 뼈대가 장에 없다. */
      step.setAttribute(SKELETON_ATTR, 'curiousSignal0');
      step.setAttribute('data-signal0', s0.key);
      /* ★질문 슬롯이 없다 — `{q1..3}` 의 면 칸은 **today·board** 뿐이다(09장 §2). */
      step.appendChild(mark('curiousSteps', 'q'));
      step.appendChild(line('t-h2 v2-step__signal0', s0.text));
      out.appendChild(step);

      /* ⛔걸음 ②③④ 를 안 짓는다 — 장에 없다. 있어야 할 자리를 **표지로** 남긴다. */
      out.appendChild(mark('curiousSteps', 'step2to4'));
    });
  }, 'curiousChrome'));

  out.className = 'v2-steps__steps';
  body.appendChild(out);

  return root;
}
