// 걸음 B — 오늘 면의 걸음 ① + ②(컴프 4a · 4b~4d) · 판정 0275 ■2
//
// ★문 뒤에 세운다 — 링크 없는 별도 라우트(#/v2/today). ⛔v1 #/today 무접촉.
//   걸음 ③(타로)·④(결론)가 없어 반쪽 흐름이라, ①~④ 가 다 서는 회차에 #/today 를 한 번에 바꾼다.
//
// ★문구는 전부 팩 값(content/ko/_v2/step.json · web/v2Pack.js 로더 경유).
//   ⛔새 문구 0 — 이 파일에 노출 리터럴 0(고정 라벨은 t()).
//   ⛔plan.instrument.why 는 화면에 안 나간다(제4조 · 10장 §7-3) — id 만 쓴다.
//
// ★도구는 고르는 것이 아니다 — 컴프 4a 가 적어 뒀다: 고르는 버튼이 없는 자리이고
//   도구 목록·미리보기·바꾸기가 모두 없으며 instrument 한 칸만 채워진다.
//   ⇒ planStore.readPlan() 이 한 자리에서 정하고 화면은 알려주기만 한다.
//
// ⚠️★이 회차가 안 지은 것과 그 이유(⛔지어내지 않았다 · 0276 보고 §A):
//   · 컴프 4b~4d 의 ②행동중·③반응·④다음 — revealed·pillar 슬롯은 팩에 있지만
//     ★펜듈럼 YES/NO 를 정하는 규칙이 장에도 엔진에도 없다(09장 §1 은 층만 적고 규칙을 안 적었다).
//     ⇒ 지어내면 제4조다.
//   · ★UI 글자 여섯은 0277 §1 이 **컴프 글자 그대로 승인**했다(v2steps.* · 임시 표현은 내렸다).
//     ⛔글자는 한 자도 바꾸지 않는다 — web/v2StepChrome.test.js 가 **컴프 파일**과 댄다(i18n 아님).
//
// ⚠️★이 파일 주석에 backtick 을 안 쓴다 — qa-gate 의 screen literal 검사가
//   backtick 을 문자열 구분자로 읽어서 주석 속 한글을 노출 리터럴로 센다(실측 16).

import { t } from '../i18nClient.js';
import { loadV2Pack } from '../v2Pack.js';
import { readPlan } from '../planStore.js';
import { stepKeysFor } from '../v2StepKeys.js';

/** 이 화면이 쓰는 팩 이름 하나. */
export const PACK = 'step';

/**
 * 걸음 ①·② 에 나갈 글자를 고른다 — ⛔DOM 없음(그래서 시험이 이 함수를 바로 잰다).
 *
 * @param {Record<string,string>} pack loadV2Pack('step') 결과
 * @param {string} instrument plan.instrument.id
 * @returns {{instrument:string, step1:{q:string, invite:string}, step2:{instrument:string, q:string}}}
 */
export function stepTexts(pack, instrument) {
  if (!pack || typeof pack !== 'object') throw new TypeError('v2-today-steps: pack is required');
  const keys = stepKeysFor(instrument);                    // ⛔모르는 도구면 여기서 던진다
  const pick = (key) => {
    const v = pack[key];
    /* ★모르면 터진다 — 팩에 없는 키를 빈 칸으로 때우지 않는다(조용한 오답 금지). */
    if (typeof v !== 'string') throw new Error(`v2-today-steps: pack key missing '${key}'`);
    return v;
  };
  return {
    instrument,
    step1: { q: pick(keys.step1.q), invite: pick(keys.step1.invite) },
    step2: { instrument: pick(keys.step2.instrument), q: pick(keys.step2.q) },
  };
}

/**
 * 걸음 표시 — ★컴프의 「걸음 2 / 4」가 틀이고 ⛔숫자만 갈아 끼운다(0277 §1).
 * @param {number} n 지금 걸음
 * @param {number} total 전체 걸음
 */
export function stepCountText(n, total) {
  return t('v2steps.stepCount').replace('{n}', String(n)).replace('{total}', String(total));
}

/** 한 줄 블록 — 값은 팩에서 온 글자다(textContent 라 마크업이 안 실린다). */
function line(cls, value) {
  const p = document.createElement('p');
  p.className = cls;
  p.textContent = value;
  return p;
}

/**
 * 화면을 그린다. ⛔라우터 말고는 아무도 안 부른다(링크 0).
 *
 * @param {{birth:string, hour?:number}} person
 * @param {string} when 'YYYY-MM-DD'
 * @returns {HTMLElement}
 */
export function renderV2TodaySteps(person, when) {
  const root = document.createElement('section');
  root.className = 'v2-steps';
  root.setAttribute('data-subject', 'self');            // 주어 격자 — 오늘 면은 1인칭

  const head = document.createElement('h1');
  head.className = 't-h1';
  head.textContent = t('v2steps.title');
  root.appendChild(head);

  const body = document.createElement('div');
  body.className = 'v2-steps__body';
  root.appendChild(body);

  loadV2Pack(PACK).then((pack) => {
    if (!pack) {                                        // 팩을 못 실었다 — ⛔빈 화면으로 두지 않는다
      body.appendChild(line('t-body', t('v2steps.packMissing')));
      return;
    }
    /* ★도구는 한 자리에서 정해진다(저장 경유 · 같은 날 같은 도구 · 10장 §7-2). */
    const plan = readPlan(person, when);
    const texts = stepTexts(pack, plan.instrument.id);
    body.setAttribute('data-instrument', texts.instrument);

    /* ── 걸음 ① — q1 + invite(① 화면 안 · 걸음 안 셈) ──────────────── */
    const s1 = document.createElement('div');
    s1.className = 'v2-step v2-step--1';
    s1.setAttribute('data-step', '1');
    s1.appendChild(line('t-h2 v2-step__q', texts.step1.q));
    s1.appendChild(line('t-body v2-step__invite', texts.step1.invite));
    body.appendChild(s1);

    /* ── 걸음 ② — instrument + 배치대로 질문 ──────────────────────── */
    const s2 = document.createElement('div');
    s2.className = 'v2-step v2-step--2';
    s2.setAttribute('data-step', '2');
    s2.hidden = true;                                   // ① 에서 넘어가야 보인다
    /* ★0277 §1 승인 — 컴프의 도구 칸 라벨과 걸음 표시. 글자는 컴프와 바이트 동일. */
    s2.appendChild(line('t-caption v2-step__count', stepCountText(2, 4)));
    s2.appendChild(line('t-caption v2-step__label', t('v2steps.instrumentLabel')));
    s2.appendChild(line('t-body v2-step__instrument', texts.step2.instrument));
    s2.appendChild(line('t-h2 v2-step__q', texts.step2.q));
    body.appendChild(s2);

    /* ★①→② 이동 — 0277 §1 이 컴프 글자를 승인했다(걸음 2로). 앞 회차의 임시 표현은 내렸다.
       ⛔글자는 컴프와 바이트 동일이어야 한다 — web/v2StepChrome.test.js 가 컴프 파일과 댄다. */
    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'btn btn--primary v2-step__next';
    next.textContent = t('v2steps.toStep2');
    next.addEventListener('click', () => {
      s1.hidden = true;
      s2.hidden = false;
      next.hidden = true;
    });
    body.appendChild(next);
  });

  return root;
}
