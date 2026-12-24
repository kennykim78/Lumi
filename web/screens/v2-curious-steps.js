// 뼈대 — 궁합 면의 경로 「상대 보기」 · 판정 0284 §1-ⓑ(← 0282 §3)
//
// ★문 뒤에 세운다 — 별도 라우트(#/v2/curious). 들어오는 링크 둘: 걸음 ①「상대의 오늘 보기 ›」(couple-steps.js · 0334 §3 A1) ·
//   사람 상세 4d「{name}의 오늘 보기 ›」(0394 판 RC30-T 21c · 그 사람을 메모리 손으로 넘겨 폼 0 · 아래 버튼 0). ⛔v1 #/curious 무접촉.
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

import { backTo } from '../backTo.js';
import { t } from '../i18nClient.js';
import { loadV2Pack } from '../v2Pack.js';
import { judgeToday } from '../../engine/judge.js';
import { digitsToISO, isEligibleBirth, birthReason, birthErrorKey, birthInvalidDayInfo } from '../ui/birthField.js';
/* ★부르는 이름 — 기기 안에만 · ⛔계산 인자로 안 간다(03장 한 줄). */
import { saveCallName, callNameOf } from '../callName.js';
/* ★궁합 면이 넘긴 상대 — 왕복 손(메모리만 · 0336 §2-2 ①). */
import { heldPartner } from '../v2CoupleHold.js';
import { signal0KeyOf } from '../v2CuriousKeys.js';
import { SKELETON_ATTR, STEP_ATTR, line, targetForm, backButton, ensureV2Styles, focusStepHeading } from './v2-skeleton-bits.js';
/* ★돌아갈 자리 — 문의 표가 든다(궁합 면 주소). */
import { DOORS } from './v2-door.js';
/* ★사람 상세에서 열었다는 표지(0394 §2-5) — 입구 갈래 모듈이 든다. */
import { FROM_PERSON } from '../v2Entries.js';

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

/** 윤달 「몰라요」 ∧ 두 후보일 때 판단으로 넘기는 음력 칸(v2-couple-steps.js 의 LEAP_UNKNOWN_KEYS 와 같은 이름). */
const LEAP_UNKNOWN_KEYS = Object.freeze(['calendar', 'leapMonth', 'lunarDate', 'birthCandidates']);

/**
 * ★궁합 면이 넘긴 상대 → 그 사람의 오늘 판단 입력(순수 · DOM 0 · 시험이 바로 잰다 · 판정 0364 §16 DR2 ②).
 *   걸음 ① 오른쪽 카드와 **같은 입력**이다 — 생일 · 태어난 시 · 그리고 윤달 「몰라요」 ∧ 두 후보면 후보 · 달력 칸까지.
 *   앞 판은 생일 · 시 두 칸만 실어 후보가 빠졌다(그러면 판단이 평달 하나로 떨어져 카드와 다른 한 줄이 섰다).
 *   ⛔이름 · 돌아갈 주소 같은 다른 칸은 판단에 안 간다(03장 한 줄).
 * @param {{birth:string, hour?:number|null, birthCandidates?:string[]}} held
 * @param {string} when
 */
export function curiousInputOf(held, when) {
  const who = held.hour == null ? { birth: held.birth, when } : { birth: held.birth, hour: held.hour, when };
  if (held.birthCandidates !== undefined) for (const k of LEAP_UNKNOWN_KEYS) who[k] = held[k];
  return who;
}

/**
 * ★돌아갈 자리 — 잡아 둔 상대가 든 주소(두 사람 방 = 그 방 주소 · 0364 §16 DR2 ②) · 없으면 궁합 면.
 *   ⛔해시 꼴이 아니면 쓰지 않는다(조용히 이상한 곳으로 안 보낸다 · 궁합 면으로 간다).
 * @param {{back?:string}|null} held
 */
export function curiousBackOf(held) {
  const b = held && typeof held.back === 'string' ? held.back : '';
  return b.startsWith('#/') ? b : CURIOUS_BACK_HASH;
}

/**
 * ★아래 버튼(「궁합 걸음으로」)이 서나 — 사람 상세(4d)에서 열면 **안 선다**(판정 0394 §2-5 ⓐ · 판 21c-go):
 *   돌아가는 길은 머리 ‹ 하나(→ 4d). 걸음 ① · 두 사람 방 · 주소 직접 진입은 앞 판 그대로 선다.
 * @param {{from?:string}|null} held
 */
export function curiousShowsBack(held) {
  return !(held && held.from === FROM_PERSON);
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
  /* ★★v2 옷(2026-09-28 · `0311 §5` 5 · C1) — 앞 판은 이 부름이 없어 **옷 0**(맨 HTML)으로 섰다.
     상대 보기는 **궁합 면 안의 경로**다(09장 §2-b) ⇒ 궁합 면의 옷(로즈 · 머리 공용 층)을 같이 받는다. */
  ensureV2Styles(document, 'couple');

  /* ★★머리 = 컴프 7f 「‹ · {상대 이름}의 오늘」(2026-09-28 · `0311 §5` 5 · C1) — 앞 판은 제목 글자만 있었다.
     ⛔이름은 **부르는 말**이다(03장) — 비면 자리 글자 「상대」가 서고, 계산에는 **안 들어간다**.
     ★뒤로 가는 손 = 공용 부품(보드 · 궁합과 같은 단추) — 7f 「머리의 뒤로 · 아래 「궁합 걸음으로」 둘 다 연 자리로」. */
  /* ★잡아 둔 상대를 먼저 본다 — 돌아갈 자리(방에서 왔으면 그 방 주소)가 거기 든다(0364 §16 DR2 ②). */
  const held = heldPartner();
  const backHash = curiousBackOf(held);
  const head = document.createElement('div');
  head.className = 'v2-steps__head';
  const back = backButton();
  back.addEventListener('click', () => { backTo(backHash); });
  head.appendChild(back);
  const title = line('t-h2 v2-steps__title', t('v2steps.theirToday').replace('{name}', t('v2steps.namePlaceholder')));
  head.appendChild(title);
  root.appendChild(head);

  const body = document.createElement('div');
  body.className = 'v2-steps__body';
  root.appendChild(body);

  const out = document.createElement('div');

  /** 그 사람의 오늘 한 줄을 세운다 — 폼 제출 · 궁합 면이 넘긴 상대 두 길이 **같은 손**을 쓴다. */
  const show = (who, name, retried = false) => {
    title.textContent = t('v2steps.theirToday').replace('{name}', name);
    loadV2Pack(PACK).then((pack) => {
      if (!pack) {
        /* One message with a retry (failed packs are not cached). The retry reads the form again while it stands. */
        const missing = line('t-body', t('v2steps.packMissing'));
        missing.setAttribute('role', 'alert');
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'btn btn--ghost tap';
        retry.setAttribute('data-act', 'v2-pack-retry');
        retry.textContent = t('common.retry');
        retry.addEventListener('click', () => {
          const go = form.hidden ? null : form.querySelector('.v2-skeleton__go');
          if (go) { go.focus({ preventScroll: true }); go.click(); return; }
          show(who, name, true);
        });
        out.replaceChildren(missing, retry);
        /* The pressed retry button is gone: with the form hidden, focus goes to the new one. */
        if (retried) retry.focus({ preventScroll: true });
        retry.scrollIntoView?.({ block: 'center' });
        return;
      }
      const trace = judgeToday(who, {});
      const s0 = curiousSignal0(pack, trace);
      /* ★★**한 줄 화면**(컴프 7f) — 입력 칸과 **다른 장**이다 ⇒ 결과가 서면 칸을 숨긴다(보드 `24ea57f` 꼴). */
      const keyed = retried || (!!document.activeElement && !!form.contains?.(document.activeElement));
      form.hidden = true;
      out.replaceChildren();

      /* ★7f: 안내 한 줄이 카드 **위**에 선다(머리 바로 밑). */
      out.appendChild(line('t-caption v2-step__note', t('v2steps.curiousLine')));

      const step = document.createElement('div');
      step.className = 'v2-step v2-step--1';
      step.setAttribute(STEP_ATTR, '1');
      step.setAttribute('data-signal0', s0.key);
      /* ★★**한 줄이 끝이다**(09장 §2-b · 0284 §1-ⓑ) — 걸음도 질문도 **없는 것이 맞다**.
         카드 = 라벨 줄(점 + 부르는 이름) · 한 줄. */
      step.appendChild(line('t-caption v2-step__card-label', name));
      step.appendChild(line('t-h2 v2-step__signal0', s0.text));
      out.appendChild(step);

      /* ★돌아가는 길 = **누를 수 있는 테두리 버튼**(7f 「궁합 걸음으로」) — 앞 판은 글자만 든 문단이었다.
         ★사람 상세(4d)에서 열었으면 아래 버튼 0 — 머리 ‹ 하나가 4d 로 간다(0394 §2-5 ⓐ). */
      if (curiousShowsBack(held)) {
        const toCouple = document.createElement('button');
        toCouple.type = 'button';
        toCouple.className = 'v2-curious__to-couple';
        toCouple.textContent = t('v2steps.curiousBack');
        toCouple.addEventListener('click', () => { location.hash = backHash; });
        out.appendChild(toCouple);
      }

      /* Keyboard: the form that had focus is hidden, so focus moves to the result line. */
      if (keyed) {
        const result = step.querySelector('.v2-step__signal0');
        focusStepHeading(result);
        result?.scrollIntoView?.({ block: 'nearest' });
      }
    });
  };

  const form = targetForm('v2cur-target', (digits, rawName) => {
    const birth = digitsToISO(digits);
    /* ★안 읽힌 생일 · 없는 날 · 미래 = 그 칸 fieldError(targetForm · 판정 0366 §16-2 1 · 1′ · 2 · design.md §10 계층 1) ·
       판정 = v1 짝(isEligibleBirth(v,{minAge:10}) = app.js isPlausibleBirth) · 글자 = 빈칸 · 덜 적음 birth.fillAll / 읽힌 여덟 자리 birth.invalid ·
       쌓임 0 · 칸 입력이 걷는다(아래). 이 칸엔 피커가 없다. */
    if (!birth || !isEligibleBirth(birth, { minAge: 10 })) { const dayInfo = birth ? birthInvalidDayInfo(birth) : null; form.showBirthNote(dayInfo ? t('birth.invalidDay', dayInfo) : t(birth ? birthErrorKey(birthReason(birth, { minAge: 10 })) : 'birth.fillAll')); return; } // C199 — 사유별 · 0443 #15 없는 날은 그 달 일수까지
    form.hideBirthNote();
    /* ★부르는 이름 — **기기 안에만** · ⛔아래 `judgeToday` 는 **생일만** 받는다(03장 한 줄).
       ★빈 칸 = 사람이 지웠다(공용 칸이 저장된 이름을 다시 채운다 · 0336 §2-2 ②). */
    const name = saveCallName(birth, rawName) || t('v2steps.namePlaceholder');
    /* ★그 사람의 오늘 — ⛔이 폼은 생시를 **안 받는다**(제3자 미수집 · 07장 §4 「제3자는 항상 시주가 없다」). */
    show({ birth, when }, name);
  }, undefined, 'v2steps.curiousTargetHelp');
  /* ★생년월일 칸 자리 글자 = 7e ① 상대 칸과 같은 키(판정 0336 §2-2 ③ · 새 글자 0 · 색은 이미 같은 표 값 — 0332 §2-10 G1). */
  form.querySelector('.v2-skeleton__target-input').placeholder = t('birth.hintFormat');
  form.querySelector('.v2-skeleton__target-input').addEventListener('input', () => { form.hideBirthNote(); });
  body.appendChild(form);

  /* ★★궁합 면 「상대의 오늘 보기 ›」로 왔으면 **폼 없이** 그 사람의 오늘(판정 0336 §2-2 ① · 0334 §2-10 「폼은 주소 직접 진입에서만」).
     상대는 왕복 손(v2CoupleHold · 메모리만)이 든 것 — ⛔주소에 생일 0 · 새 키 0 · 네트워크 0 · 저장 호출 0(이름을 **읽기만** 한다).
     태어난 시는 궁합 면이 이미 받은 값이 있을 때만 같이 넘긴다 — 걸음 ① 오른쪽 카드와 **같은 입력**(같은 한 줄 · curiousInputOf)이다.
     ★두 사람 방에서 왔으면(0364 §16 DR2 ②) 상대 = 서버 get 값 · 이름 = 방 칩과 같은 글자(held.name) — 기기 저장소를 **읽지도 않는다**
     (부르는 이름 읽기는 저장소 탐침 쓰기를 한다 · 방에서 받은 상대 정보는 이 기기에 안 남는다 · K-023 (4)). */
  if (held) {
    form.hidden = true;
    const name = typeof held.name === 'string' && held.name ? held.name : (callNameOf(held.birth) || t('v2steps.namePlaceholder'));
    show(curiousInputOf(held, when), name);
  }

  out.className = 'v2-steps__steps';
  body.appendChild(out);

  return root;
}

/**
 * ★돌아갈 자리 = **궁합 면**(7f 「둘 다 연 자리(걸음 ①)로」 · 09장 §2-b 「궁합 면 안의 상대 보기」).
 * ⛔주소 글자를 여기 안 적는다 — 문의 표(`DOORS`)가 든다. 없으면 **터진다**(조용히 다른 곳으로 안 보낸다).
 */
export const CURIOUS_BACK_HASH = (() => {
  const d = DOORS.find((x) => x.id === 'couple');
  if (!d) throw new Error('v2-curious-steps: no couple door');
  return d.hash;
})();
