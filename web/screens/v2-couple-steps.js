// 뼈대 — 궁합 면의 걸음 ①~④(끌림 · 긴장 · 흐름 · 이해) · 판정 0282 §3 · 규칙 0278 §4
//
// ★문 뒤에 세운다 — 링크 없는 별도 라우트(#/v2/couple). ⛔v1 #/couple 무접촉.
//
// ★뼈대의 규칙(0278 §4)을 그대로 따른다:
//   · 글자는 **팩 키뿐** — ⛔새 문구 0. 팩·컴프에 글자가 없는 자리는 **임시 표지**를 단다.
//   · 표지는 data-skeleton 속성 + 슬롯 이름 그대로([{slot}]) — 그건 문구가 아니라 표지다.
//   · 임시는 web/skeletonTemp.js 한 목록에 모이고 **세는 자**가 있다.
//   · 규칙이 빈 자리는 **짓지 않는다** — 가장 단순한 한 가지로 잇고 임시로 센다.
//
// ★걸음의 여는 층(09장 §1):
//   ① 끌림 relation.natal.aToB   → {attract} (밴드 아님 · 용신 有無 × 희신 有無 · 09장 §2-a 규약 5)
//   ② 긴장 relation.directional.aToB → {tension} × 밴드
//   ③ 흐름 relation.directional.bToA + relation.current → {flow_couple} × 밴드
//   ④ 이해 넷의 합류 → {understand} · {story} × 밴드(07장 §4-1-2 규칙)
//
// ⚠️★이 회차가 **안 지은 것과 그 이유**(⛔지어내지 않았다 · 전부 skeletonTemp 에 등재):
//   · 끌림 걸음의 {signal}·{interp} **밴드** — 여는 층 natal.aToB 에 밴드가 없다(09장 §2-a 규약 5 가
//     그 어긋남을 이미 적었다). ⇒ 표지만 단다.
//   · 흐름 걸음의 밴드 — 여는 층이 **둘**(bToA · current)인데 장이 어느 쪽인지 안 골랐다.
//     ⇒ 가장 단순한 한 가지(bToA)로 잇고 **임시로 센다**.
//   · 타로 — 긴장·흐름 걸음은 카드 자리인데(09장 §1), pair-2 덱을 **누구 id 로** 늘어놓는지
//     08장에 못이 없다(오늘 면은 「사람 id」였다). ⇒ 걸음은 서고 카드 자리만 표지다.
//   · 면(friend·lover·work) 고르는 자리 — 컴프가 안 그렸다. ⇒ 공용 {q_couple1} 로 서고 표지를 단다.
//
// ⚠️★이 파일 주석에 backtick 을 안 쓴다 — qa-gate 의 screen literal 검사가
//   backtick 을 문자열 구분자로 읽어서 주석 속 한글을 노출 리터럴로 센다.

import { loadV2Pack } from '../v2Pack.js';
import { judgePair } from '../../engine/judge.js';
import { digitsToISO } from '../ui/birthField.js';
import {
  COUPLE_STEPS, Q_COUPLE, ATTRACT, TENSION_BY_BAND, FLOW_COUPLE_BY_BAND,
  UNDERSTAND_BY_BAND, STORY_BY_BAND, COUPLE_SIGNAL, COUPLE_INTERP,
} from '../v2CoupleKeys.js';

/** 이 화면이 쓰는 팩 이름 하나. */
export const PACK = 'step';

/** ★바깥이 읽는 자리 — 임시 표지의 속성 이름(하네스·자가 이 상수를 수입한다). */
export const SKELETON_ATTR = 'data-skeleton';

/** ★바깥이 읽는 자리 — 어느 걸음까지 섰나(완주 하네스가 이 이름으로 찾는다). */
export const STEP_ATTR = 'data-step';

/**
 * 끌림 갈래 — ★밴드가 아니라 **있다/없다 둘 × 둘**(09장 §2-a 규약 5 · `0253`).
 *
 * ⛔개수를 5단으로 접지 않는다 — 「있다」는 상대 원국에 **하나 이상**이라는 뜻이다.
 * @param {{detail:{yong:number, heeCount:number}}|null} support `relation.natal.aToB`
 * @returns {'yes:yes'|'yes:no'|'no:yes'|'no:no'}
 */
export function attractKeyOf(support) {
  /* ★null = A 의 용신이 없다 = 잴 자가 없다 ⇒ **끌림 걸음이 서지 않는다**(09장 §2-a 규약 7).
     ⛔비슷한 갈래로 채우지 않는다(제3조). */
  if (!support) throw new Error('v2-couple-steps: attract has no measure (09 §2-a rule 7 — the step does not stand)');
  const yong = support.detail.yong > 0 ? 'yes' : 'no';
  const hee = support.detail.heeCount > 0 ? 'yes' : 'no';
  return `${yong}:${hee}`;
}

/**
 * ★이해 걸음의 밴드 — **07장 §4-1-2 규칙**(감독 `0248`).
 *
 * 「`directional.aToB` 와 `directional.bToA` 중 **나쁜 쪽**」 = `pairScore.why.weakerSide` 가 가리키는 방향.
 * ⛔평균·합·`pairScore.value` 를 안 쓴다(그 장이 이유까지 적었다).
 * ⚠️한 방향이 `null` 이면 **그 방향은 안 세고** 남은 쪽을 쓴다. 둘 다 `null` 이면 **걸음이 서지 않는다**.
 * @param {{aToB:{value:number, band:string}|null, bToA:{value:number, band:string}|null}} directional
 */
export function understandBand(directional) {
  const a = directional.aToB;
  const b = directional.bToA;
  if (!a && !b) throw new Error('v2-couple-steps: understand needs a direction (07 §4-1-2 — the step does not stand)');
  if (!a) return b.band;
  if (!b) return a.band;
  return a.value <= b.value ? a.band : b.band;      // 나쁜 쪽(= weakerSide 와 같은 비교)
}

/**
 * 걸음 넷의 글자 — ⛔DOM 없음(그래서 시험이 이 함수를 바로 잰다).
 *
 * 돌려주는 줄마다 `temp` 가 붙을 수 있다 — **규칙이 없어 임시로 이은 자리**라는 뜻이고,
 * 화면은 그 자리에 표지를 단다. ⛔임시를 조용히 채우지 않는다.
 *
 * @param {Record<string,string>} pack loadV2Pack('step') 결과
 * @param {{natal:object, directional:object, current:object}} relation `judgePair(...).relation`
 */
export function coupleStepTexts(pack, relation) {
  if (!pack || typeof pack !== 'object') throw new TypeError('v2-couple-steps: pack is required');
  const pick = (key) => {
    const v = pack[key];
    /* ★모르면 터진다 — 팩에 없는 키를 빈 칸으로 때우지 않는다(조용한 오답 금지). */
    if (typeof v !== 'string') throw new Error(`v2-couple-steps: pack key missing '${key}'`);
    return v;
  };

  const tensionBand = bandOf(relation.directional.aToB, 'tension');
  /* ⚠️★임시 — 흐름 걸음의 여는 층이 **둘**이라 어느 밴드인지 장이 안 골랐다(`flowBand`). */
  const flowBand = bandOf(relation.directional.bToA, 'flow');
  const understand = understandBand(relation.directional);

  const band = { attract: null, tension: tensionBand, flow: flowBand, understand };
  const body = {
    attract: pick(ATTRACT[attractKeyOf(relation.natal.aToB)]),
    tension: pick(TENSION_BY_BAND[tensionBand]),
    flow: pick(FLOW_COUPLE_BY_BAND[flowBand]),
    understand: pick(UNDERSTAND_BY_BAND[understand]),
  };

  return COUPLE_STEPS.map((step, i) => ({
    step,
    n: i + 1,
    band: band[step],
    q: pick(Q_COUPLE[step]),
    body: body[step],
    /* ★끌림은 밴드가 없어서 `{signal}`·`{interp}` 를 **고를 수 없다** — 표지로 남긴다(`attractBand`). */
    signal: band[step] ? pick(COUPLE_SIGNAL[step][band[step]]) : null,
    interp: band[step] ? pick(COUPLE_INTERP[step][band[step]]) : null,
    /* ★이해 걸음만 `{story}` 가 따라붙는다(09장 §1 — 합류 걸음). */
    story: step === 'understand' ? pick(STORY_BY_BAND[understand]) : null,
  }));
}

/** 방향 하나의 밴드 — 없으면 던진다(⛔비슷한 밴드로 안 채운다 · 제3조). */
function bandOf(direction, what) {
  if (!direction || !direction.band) {
    throw new Error(`v2-couple-steps: ${what} needs a band, got none (03 §4 — say it, do not fill it)`);
  }
  return direction.band;
}

/** 한 줄 블록 — 값은 팩에서 온 글자다(textContent 라 마크업이 안 실린다). */
function line(cls, value) {
  const p = document.createElement('p');
  p.className = cls;
  p.textContent = value;
  return p;
}

/**
 * ★임시 표지 — 글자 대신 **슬롯 이름 그대로**(0278 §4).
 * ⛔이건 문구가 아니다. 목록(`web/skeletonTemp.js`)이 이 id 로 센다.
 */
function mark(id, slot) {
  const p = line('v2-step__temp', `[{${slot}}]`);
  p.setAttribute(SKELETON_ATTR, id);
  return p;
}

/**
 * 화면을 그린다. ⛔라우터 말고는 아무도 안 부른다(링크 0).
 *
 * @param {{birth:string, hour?:number}} person 나
 * @param {string} when 'YYYY-MM-DD'
 * @returns {HTMLElement}
 */
export function renderV2CoupleSteps(person, when) {
  const root = document.createElement('section');
  root.className = 'v2-steps v2-steps--couple';
  root.setAttribute('data-subject', 'pair');            // 주어 격자 — 궁합 면은 둘

  /* ★면 제목 글자가 컴프·팩에 없다 ⇒ 표지(`coupleChrome`). */
  root.appendChild(mark('coupleChrome', 'coupleTitle'));

  const body = document.createElement('div');
  body.className = 'v2-steps__body';
  root.appendChild(body);

  /* ── 상대를 받는 자리 — ★컴프가 안 그린 상호작용이라 **가장 단순한 한 가지**로 잇는다
       (생년월일 한 칸 + 버튼 하나 · 0278 §4). 임시로 센다(`coupleTarget`). ──────── */
  const form = document.createElement('div');
  form.className = 'v2-couple__target';
  form.setAttribute(SKELETON_ATTR, 'coupleTarget');
  const input = document.createElement('input');
  input.id = 'v2c-target';
  input.type = 'text';
  input.inputMode = 'numeric';
  input.maxLength = 10;
  input.className = 'v2-couple__target-input';
  form.appendChild(mark('coupleTarget', 'targetBirth'));
  form.appendChild(input);
  const go = document.createElement('button');
  go.type = 'button';
  go.className = 'btn btn--primary v2-couple__go';
  go.appendChild(mark('coupleChrome', 'start'));
  form.appendChild(go);
  body.appendChild(form);

  const steps = document.createElement('div');
  steps.className = 'v2-steps__steps';
  body.appendChild(steps);

  go.addEventListener('click', () => {
    const targetBirth = digitsToISO(input.value);
    if (!targetBirth) {
      /* ⛔막다른 길로 두지 않는다 — 표지 한 줄(글자는 안 짓는다). */
      steps.appendChild(mark('coupleTarget', 'targetBirthInvalid'));
      return;
    }
    loadV2Pack(PACK).then((pack) => {
      if (!pack) { steps.appendChild(mark('coupleChrome', 'packMissing')); return; }
      /* ★★**나 = A**(07장 §1-b · 09장 §1) — 첫 인자는 **화면의 주인**이다.
         끌림이 `relation.natal.aToB` 「이 사람이 **내게**」로 읽히려면 A 가 나여야 한다.
         ⛔뒤집으면 라벨 둘과 궁합 문구 서른이 **같이** 뒤집힌다(`0248-self-is-a` A3). */
      const me = { birth: person.birth, hour: person.hour };
      const paired = judgePair(me, { birth: targetBirth }, when, null);
      renderSteps(steps, coupleStepTexts(pack, paired.relation));
    });
  });

  return root;
}

/** 걸음 넷을 얹는다 — ①만 보이고 나머지는 **다음** 으로 열린다(0278 §4 「가장 단순한 한 가지」). */
function renderSteps(host, rows) {
  const nodes = rows.map((r) => {
    const s = document.createElement('div');
    s.className = `v2-step v2-step--${r.n}`;
    s.setAttribute(STEP_ATTR, String(r.n));
    s.setAttribute('data-couple-step', r.step);
    if (r.band) s.setAttribute('data-band', r.band);
    /* ★흐름 걸음의 밴드는 **임시로 고른 것**이다(여는 층이 둘 · 장이 안 골랐다) — 걸음에 표지를 단다. */
    if (r.step === 'flow') s.setAttribute(SKELETON_ATTR, 'flowBand');
    s.hidden = r.n !== 1;
    /* ★걸음 ① 의 질문은 **면마다 다르다**(09장 §1 — `{q_friend1}`·`{q_lover1}`·`{q_work1}`).
       면을 고르는 자리를 컴프가 안 그려서 **공용 `{q_couple1}`** 로 서고 표지를 단다(`coupleFace`). */
    if (r.step === 'attract') s.appendChild(mark('coupleFace', 'q_face1'));
    s.appendChild(line('t-h2 v2-step__q', r.q));
    s.appendChild(line('t-body v2-step__body', r.body));
    if (r.signal) s.appendChild(line('t-body v2-step__signal', r.signal));
    else s.appendChild(mark('attractBand', 'signal'));
    if (r.interp) s.appendChild(line('t-body v2-step__interp', r.interp));
    else s.appendChild(mark('attractBand', 'interp'));
    if (r.story) s.appendChild(line('t-body v2-step__story', r.story));
    /* ★긴장·흐름은 카드 자리다(09장 §1) — pair-2 덱의 주인이 08장에 없다 ⇒ 표지(`coupleCards`). */
    if (r.step === 'tension' || r.step === 'flow') s.appendChild(mark('coupleCards', 'cardName'));
    /* ★이해 걸음 뒤의 배지 `{score}` — 면이 couple 인데 출처가 `today.favor` 라 누구 것인지 없다. */
    if (r.step === 'understand') s.appendChild(mark('coupleScore', 'score'));
    host.appendChild(s);
    return s;
  });

  /* ★걸음 넘김 — 컴프 글자가 없어서 표지를 단 버튼 하나다(`coupleChrome`). */
  nodes.forEach((s, i) => {
    if (i === nodes.length - 1) return;
    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'btn btn--primary v2-step__next';
    next.appendChild(mark('coupleChrome', 'next'));
    next.addEventListener('click', () => {
      s.hidden = true;
      nodes[i + 1].hidden = false;
      next.hidden = true;
    });
    s.appendChild(next);
  });
}
