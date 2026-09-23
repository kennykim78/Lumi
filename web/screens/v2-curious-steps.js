// 뼈대 — 궁합 면의 경로 「상대 보기」 · 판정 0284 §1-ⓑ(← 0282 §3)
//
// ★문 뒤에 세운다 — 링크 없는 별도 라우트(#/v2/curious). ⛔v1 #/curious 무접촉.
//
// ★★**이것은 면이 아니다 — 궁합 면 안의 「상대 보기」다**(09장 §2-b · 0248 · 감독 0284 §1-ⓑ).
//   그 줄이 「새 면 아님 · {signal0} 에 상대 트레이스」라고 적어 뒀다 ⇒ ★**끝은 그 한 줄이 맞다.**
//   ⚠️0278·0280 이 이것을 「면」으로 센 것은 발주 결함이었다(감독이 그렇게 적었다) —
//   ⇒ 완주 표에서도 **couple 의 경로**로 선다. 걸음도 질문도 **없는 것이 맞다**(못 지은 게 아니다).
//
// ★주어는 **그 사람**이다(2인칭 관찰) — v1 #/curious 와 같은 격자(data-subject="target").
//   ⇒ 화면의 값은 전부 **상대 트레이스**에서 온다. ⛔내 트레이스를 섞지 않는다(섞으면 관계 판단이 된다).
//
// ⚠️★이 파일 주석에 backtick 을 안 쓴다 — qa-gate 의 screen literal 검사가
//   backtick 을 문자열 구분자로 읽어서 주석 속 한글을 노출 리터럴로 센다.

import { t } from '../i18nClient.js';
import { loadV2Pack } from '../v2Pack.js';
import { judgeToday } from '../../engine/judge.js';
import { digitsToISO } from '../ui/birthField.js';
/* ★부르는 이름 — 기기 안에만 · ⛔계산 인자로 안 간다(03장 한 줄). */
import { saveCallName } from '../callName.js';
import { signal0KeyOf } from '../v2CuriousKeys.js';
import { SKELETON_ATTR, STEP_ATTR, line, targetForm } from './v2-skeleton-bits.js';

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

  /* ★★머리 글자가 왔다(2026-09-23 · `0293` · 7판 7f) — 「{상대 이름}의 오늘」.
     ⛔이름은 **부르는 말**이다(03장) — 비면 자리 글자 「상대」가 서고, 계산에는 **안 들어간다**. */
  const head = line('t-h2 v2-steps__title', t('v2steps.theirToday').replace('{name}', t('v2steps.namePlaceholder')));
  root.appendChild(head);

  const body = document.createElement('div');
  body.className = 'v2-steps__body';
  root.appendChild(body);

  const out = document.createElement('div');

  body.appendChild(targetForm('v2cur-target', (digits, rawName) => {
    const birth = digitsToISO(digits);
    if (!birth) { out.appendChild(line('t-caption v2-step__note', t('v2steps.birthLabel'))); return; }
    /* ★부르는 이름 — **기기 안에만** · ⛔아래 `judgeToday` 는 **생일만** 받는다(03장 한 줄). */
    const name = saveCallName(birth, rawName) || t('v2steps.namePlaceholder');
    head.textContent = t('v2steps.theirToday').replace('{name}', name);
    loadV2Pack(PACK).then((pack) => {
      if (!pack) { out.appendChild(line('t-body', t('v2steps.packMissing'))); return; }
      /* ★그 사람의 오늘 — ⛔생시는 **안 받는다**(제3자 미수집 · 07장 §4 「제3자는 항상 시주가 없다」). */
      const trace = judgeToday({ birth, when }, {});
      const s0 = curiousSignal0(pack, trace);

      const step = document.createElement('div');
      step.className = 'v2-step v2-step--1';
      step.setAttribute(STEP_ATTR, '1');
      step.setAttribute('data-signal0', s0.key);
      /* ★★**한 줄이 끝이다**(09장 §2-b · 0284 §1-ⓑ) — 걸음도 질문도 **없는 것이 맞다**.
         ⇒ 앞 회차의 표지 둘(curiousSignal0 · curiousSteps)은 내려갔다: 못 지은 게 아니라 지을 것이 없었다. */
      /* ★7판 7f: 카드 라벨(부르는 이름) · 한 줄 · 그리고 **돌아가는 길** 글자. */
      step.appendChild(line('t-caption v2-step__card-label', name));
      step.appendChild(line('t-h2 v2-step__signal0', s0.text));
      step.appendChild(line('t-caption v2-step__note', t('v2steps.curiousLine')));
      step.appendChild(line('t-caption v2-step__back', t('v2steps.curiousBack')));
      out.appendChild(step);
    });
  }));

  out.className = 'v2-steps__steps';
  body.appendChild(out);

  return root;
}
