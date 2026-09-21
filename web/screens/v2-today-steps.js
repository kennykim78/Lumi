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
import { pendulumTilt } from '../../engine/plan.js';
import { judgeToday } from '../../engine/judge.js';
import {
  stepKeysFor, INTERP_STEP2_BY_BAND, FLOW_BY_BRANCH, REVEALED, PILLAR_KEYS, ACTION_LABEL_KEY,
} from '../v2StepKeys.js';

/** 이 화면이 쓰는 팩 이름 하나. */
export const PACK = 'step';

/** ★화면이 고른 도구를 **바깥이 읽는 자리**(완주 하네스 `0278-walk` 가 이 이름으로 찾는다).
 *  ⛔글자를 두 곳에 적지 않는다 — 읽는 쪽이 이 상수를 수입한다. */
export const INSTRUMENT_ATTR = 'data-instrument';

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
 * ★걸음 ② **반응** — 도구별 신호 + 해석(0277 ■3 · 컴프 4b③·4c③·4d③ · 보드 03·05).
 *
 * ⛔DOM 없음 — 시험이 이 함수를 바로 잰다. 돌려주는 것은 **글자와 배지 상태**뿐이다.
 *
 * 도구별 신호가 어디서 오나(전부 트레이스 · 난수 0):
 *   · dice     flow.day.pillar.branch(지지 0~11) → FLOW_BY_BRANCH
 *   · pendulum today.favor 부호 → pendulumTilt(엔진 · 09장 §3) → 배지 상태(⛔채울 문구 없음)
 *   · crystal  today.context 중 day 와 부호가 **반대인 층** → REVEALED[층][부호]
 *   · almanac  calendar.pillars 네 기둥 → PILLAR_KEYS(틀)
 * 해석은 넷 다 today.favor.band → INTERP_STEP2_BY_BAND.
 *
 * ⚠️★수정구의 「중 하나」 — 09장 §2 는 revealed 를 「today.context 중 하나」라고만 적었다.
 *   부호가 반대인 층이 **둘 이상**이면 어느 것을 보일지 **규칙이 없다** ⇒ ⛔지어내지 말고 던진다.
 *   실측(0277): 격자 300 중 수정구가 선 102 판 전부 **정확히 하나**였다 — 다만
 *   ★그건 「이 격자에 안 나왔다」이지 「못 난다」가 아니다(층은 서로 독립이다).
 */
export function stepTwoReaction(pack, trace, instrument) {
  const band = trace.today.favor.band;
  const interpKey = INTERP_STEP2_BY_BAND[band];
  if (!interpKey) throw new Error(`v2-today-steps: no interp for band '${band}'`);
  const pick = (key) => {
    const v = pack[key];
    if (typeof v !== 'string') throw new Error(`v2-today-steps: pack key missing '${key}'`);
    return v;
  };
  const out = { instrument, band, interp: pick(interpKey), badge: null, signal: null, pillars: null };

  if (instrument === 'dice') {
    const branch = trace.flow.day.pillar.branch;
    if (!Number.isInteger(branch) || branch < 0 || branch > 11) {
      throw new Error(`v2-today-steps: dice needs a branch 0..11, got ${branch}`);
    }
    out.signal = pick(FLOW_BY_BRANCH[branch]);
    return out;
  }
  if (instrument === 'pendulum') {
    out.badge = pendulumTilt(trace);            // 'yes' | 'no' — ⛔엔진이 정한다(09장 §3)
    return out;                                 // ⛔채울 문구가 없다(컴프 4b③)
  }
  if (instrument === 'crystal') {
    const day = Math.sign(trace.today.favor.value);
    const opp = (trace.today.context || []).filter((l) => {
      if (l.layer !== 'daeun' && l.layer !== 'year') return false;
      if (!l.favor) return false;
      const o = Math.sign(l.favor.value);
      return o !== 0 && o !== day;
    });
    if (opp.length !== 1) {
      /* ★「중 하나」의 규칙이 없다 — 0 이면 후보표 결함, 2 이상이면 장의 빈칸. 둘 다 지어내지 않는다. */
      throw new Error(`v2-today-steps: crystal needs exactly one opposing layer, got ${opp.length} (09 §2 says "one of")`);
    }
    const sign = Math.sign(opp[0].favor.value) > 0 ? '+' : '-';
    out.signal = pick(REVEALED[opp[0].layer][sign]);
    return out;
  }
  if (instrument === 'almanac') {
    const p = trace.calendar.pillars || {};
    out.pillars = {
      year: pick(PILLAR_KEYS.y), month: pick(PILLAR_KEYS.m), day: pick(PILLAR_KEYS.d),
      /* ⚠️시주는 **없을 수 있다** — 없으면 키 자체가 없다(judge.js: 빈 칸을 안 채운다).
         컴프 4d: 「時柱를 모르면 그 칸만 빈 자리로 남고 나머지 세 기둥은 그대로 나옵니다 — 잠기지 않습니다」. */
      hour: p.hour ? pick(PILLAR_KEYS.h) : null,
    };
    return out;
  }
  throw new TypeError(`v2-today-steps: unknown instrument '${instrument}'`);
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
    body.setAttribute(INSTRUMENT_ATTR, texts.instrument);
    /* 걸음 ② 반응이 읽을 트레이스 — ⛔도구는 이미 plan 이 정했다(여기서 다시 안 고른다).
       엔진은 순수·결정론이라 plan 이 본 것과 같은 값이다(10장 §7-4). */
    const trace = judgeToday({ birth: person.birth, hour: person.hour, when }, {});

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

    /* ★걸음 ② 행동 → 반응(0277 ■3 · 컴프 4b~4d 의 ②③). 글자는 컴프 · 값은 트레이스. */
    const react = document.createElement('div');
    react.className = 'v2-step__reaction';
    react.hidden = true;
    const act = document.createElement('button');
    act.type = 'button';
    act.className = 'btn btn--primary v2-step__act';
    act.textContent = t(ACTION_LABEL_KEY[texts.instrument]);
    act.addEventListener('click', () => {
      const r = stepTwoReaction(pack, trace, texts.instrument);
      react.setAttribute('data-band', r.band);
      if (r.badge) {                                  // 펜듈럼 — ⛔배지 상태뿐(채울 문구 없음)
        const b = line('v2-step__badge', r.badge === 'yes' ? t('v2steps.badgeYes') : t('v2steps.badgeNo'));
        b.setAttribute('data-tilt', r.badge);
        react.appendChild(b);
      }
      if (r.signal) {
        react.appendChild(line('t-caption v2-step__signal-label', t('v2steps.signalLabel')));
        react.appendChild(line('t-body v2-step__signal', r.signal));
      }
      if (r.pillars) {
        for (const k of ['year', 'month', 'day', 'hour']) {
          if (!r.pillars[k]) continue;                // 시주 없음 = 빈 자리(⛔잠그지 않는다)
          react.appendChild(line(`t-body v2-step__pillar v2-step__pillar--${k}`, r.pillars[k]));
        }
      }
      react.appendChild(line('t-caption v2-step__interp-label', t('v2steps.interpLabel')));
      react.appendChild(line('t-body v2-step__interp', r.interp));
      react.hidden = false;
      act.hidden = true;
    });
    s2.appendChild(act);
    s2.appendChild(react);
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
