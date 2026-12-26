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
// ★★장이 채운 것(2026-09-22 · 0284·0286) — ⇒ 임시 다섯이 내려갔다:
//   · 끌림 걸음에는 {signal}·{interp} 가 **서지 않는다**(09장 §2-a 규약 5 꼬리) — 임시가 아니라 규칙이다.
//   · 흐름 = directional.bToA · current 는 {flow_couple} 몫(같은 줄).
//     ★2026-10-02(07장 §4-1-3 · 0334 §3 C1ⓑ): 흐름 밴드 = 엔진 relation.flowStep.to(bToA 를 두 사람의 오늘 합으로 한 단 옮김).
//   · pair-2 덱 시드 = **두 사람 id 정렬해 이음** + dayIndex(08장) ⇒ 긴장·흐름에 카드가 선다.
//   · 저장 키 = lumi:action:couple:<pairId>:<date>(10장 §3) ⇒ **첫 선택 고정이 궁합에도 선다**.
//   · {score} = **A(나)의 오늘 favor**(09장 §2 48행) ⇒ 이해 걸음 뒤 배지.
//
// ⚠️★남은 임시(⛔지어내지 않았다 · 전부 skeletonTemp 에 등재):
//   · 면(friend·lover·work) 고르는 자리 — 컴프가 안 그렸다. ⇒ 공용 {q_couple1} 로 서고 표지를 단다.
//   · 제목·다음·시작 글자 · 상대 받는 칸 — 컴프·팩에 글자가 없다.
//
// ⚠️★이 파일 주석에 backtick 을 안 쓴다 — qa-gate 의 screen literal 검사가
//   backtick 을 문자열 구분자로 읽어서 주석 속 한글을 노출 리터럴로 센다.

import { backTo } from '../backTo.js';
import { t, getLanguage } from '../i18nClient.js';
import { tomorrowNoteFor } from '../discoveryBlocks.js';
import { honorificTail } from '../../locale/ko/particles.js';
import { loadV2Pack, loadTomorrowPack, loadFriendTalkPack, loadLoverTalkPack, loadFrameTalkPack, loadWordingsPack } from '../v2Pack.js';
import { WORDING_GROUPS, rowsOf, withDayWordings } from '../dayWordings.js';
import { mountFriendTalk } from './v2-friend-talk.js';
import { mountLoverTalk } from './v2-lover-talk.js';
import { judgePair } from '../../engine/judge.js';
import { deckOrder, pairDeckId } from '../../engine/tarot2/spread.js';
import { setPicksOnce, setScene, readAction } from '../actionStore.js';
import { getSelfName } from '../identity.js';

/* The saved own name, '' when none was saved or the question was skipped (lover result, Kenny 12/24 10:35). */
const ownName = () => { const name = getSelfName(); return name && name !== 'skip' ? name : ''; };
import { stampOf } from '../selfStamp.js';
import { digitsToISO, isoToDisplay, isEligibleBirth, birthReason, birthErrorKey, birthInvalidDayInfo } from '../ui/birthField.js';
/* ★상대 생일 칸의 달력 고르기(판정 0364 덧 ② · 0362 §9-4 D-h) — 「나」와 같은 피커 · 달력 옵션은 라우트가 준다(표 있는 나라만). */
import { BirthPicker } from '../ui/BirthPicker.js';
import { foldOptional, textFieldValue } from '../ui/OptionalFold.js';
/* ★음력 상대 → 판단 입력 하나(「나」와 같은 손 · 0360 §9 Q-4) — 윤달 「몰라요」 ∧ 두 후보면 후보를 싣는다. */
import { judgeInputOf } from '../lunarJudgeInput.js';
/* ★부르는 이름 — **기기 안에만** · ⛔계산 인자로 안 간다(03장 한 줄 · `web/callName.js` 머리). */
import { saveCallName, callNameOf } from '../callName.js';
/* ★상대의 태어난 시 — **기기 안에만** · 시 단위 0..23 · 계산 자리는 judgePair 의 상대 hour 하나(0332 §9-1 D5 · 13e). */
import { savePartnerHour, partnerHourOf, normalizeHour, HOURS } from '../partnerHour.js';
import { POSITION_KEYS, cardNameKey, PRECISION_BIRTHTIME, ACTION_LABEL_KEY } from '../v2StepKeys.js';
import { SKELETON_ATTR, STEP_ATTR, line, mark, targetForm, backButton, ensureV2Styles, stepBar, NAME_MAX, focusStepHeading } from './v2-skeleton-bits.js';
/* ★뒤로 가는 손이 상대 칸에서 돌아갈 문의 주소 — 문이 든다(보드와 같다). */
import { DOOR_HASH, DOORS } from './v2-door.js';
/* ★걸음 ① 두 카드의 {signal0} — 「상대 보기」와 **같은 함수**(같은 슬롯 · 다른 트레이스 · 09장 §2-e · 13b 주석). */
import { curiousSignal0 } from './v2-curious-steps.js';
/* ★상대 보기 왕복 동안 연 자리를 드는 손(0334 §2-13 G6 · 7f) — 메모리만 · 저장 0. */
import { holdCoupleScene, takeCoupleScene } from '../v2CoupleHold.js';
/* ★걸음 ① 주사위 그림(7e ④ 굴리기 전 · 13b 굴린 뒤) — 값을 안 받는다(눈 = 그림 · 0332 §9 결정 1). */
import { coupleDiceShape, coupleCrystalShape } from './v2-shapes.js';
import {
  COUPLE_STEPS, COUPLE_FACES, Q_COUPLE, Q_FIRST_BY_FACE, ATTRACT, TENSION_BY_BAND, FLOW_COUPLE_BY_BAND,
  UNDERSTAND_BY_BAND, STORY_BY_BAND, COUPLE_INTERP, SCORE_BY_BAND,
} from '../v2CoupleKeys.js';
/* ★같은 판정의 문장을 날마다 번갈아 고른다(2026-12-14 (f) · 화면 층 · 엔진 시드 무접촉). */
import { ALT_PACK, rotateLine } from '../v2CoupleRotate.js';
import { v2ShareButton } from './v2-share-button.js';
/* ★두 사람 방 진입 손잡이(0364 DR3 · 판 RC27-Q 19i) — 플래그 + 방 주소. v2-room.js 는 이 파일의 partnerOf 를 불러 서로 물린다 →
   ROOM_HASH 는 그리는 순간에만 읽는다(모듈 위쪽 0). */
import { flag, v2ArtRun } from '../flags.js';
import { SOUND_HZ, effect, playSound, unlockSound } from '../sound.js';
import { ROOM_HASH } from './v2-room.js';
/* ★12-M(판 RC34-X) — 걸음 ② 입구의 카드 같이 열기. room.reveal 이 있을 때만 닿는다(플래그 v2PairReveal 켜짐 ∧ 두 사람 방). */
import { mountRevealStep } from './v2-room-reveal-view.js';
import { fillPairResult } from '../pairGroupResult.js';
import { coupleEntry, showCoupleEntryResult } from '../coupleEntry.js';
// Calendar code is optional and loaded only for an enabled, local pair result.
let meetCalendarApi = null;
async function loadMeetCalendar() {
  try {
    const [calendar, pair] = await Promise.all([import('../meetCalendar.js'), import('../meetCalendarPair.js')]);
    meetCalendarApi = calendar;
    return pair;
  } catch (error) {
    console.error('meetCalendar: load failed', error);
    return null;
  }
}
export function dropMeetCalendar() { meetCalendarApi?.dropMeetCalendar(); }
export function syncMeetCalendarRoute(hash) { meetCalendarApi?.syncMeetCalendarRoute(hash); }
export function takeMeetCalendarResult() { return meetCalendarApi?.takeMeetCalendarResult() || null; }
export function renderMeetCalendarRoute(today, onMissing) {
  return meetCalendarApi ? meetCalendarApi.renderMeetCalendarRoute(today, onMissing) : onMissing();
}

/** 이 화면이 쓰는 팩 이름 하나(카드 이름만 `tarot` 팩에서 온다). */
export const PACK = 'step';

/** 궁합 면의 스프레드 — 자리 둘(08장 §2 · 위치 `aToB`·`bToA`). */
export const SPREAD = 'pair-2';

/* ★표지 규약은 **공용 조각**이 든다(`./v2-skeleton-bits.js`) — 면마다 갈리면 세는 자가 면마다 달라진다. */
export { SKELETON_ATTR, STEP_ATTR };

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
 * @param {{alt:object|null, pairId:string, date:string}|null} [rotation] 날마다 번갈아 서는 다른 표현
 *   (web/v2CoupleRotate.js · 2026-12-14 (f)). null 이면 팩의 원래 문장. 배지({score})는 번갈지 않는다.
 */
export function coupleStepTexts(pack, relation, cards = null, myFavorBand = null, face = null, rotation = null) {
  if (!pack || typeof pack !== 'object') throw new TypeError('v2-couple-steps: pack is required');
  const pick = (key) => {
    const v = pack[key];
    /* ★모르면 터진다 — 팩에 없는 키를 빈 칸으로 때우지 않는다(조용한 오답 금지). */
    if (typeof v !== 'string') throw new Error(`v2-couple-steps: pack key missing '${key}'`);
    return v;
  };
  const say = (key) => rotateLine(pick(key), key, rotation);

  /* ★★**여는 층이 null 인 걸음은 서지 않는다**(2026-09-30 · 판정 0328 §4-1 · 09장 §2-a 규약 7).
     앞 판은 null 에서 **걸음 전체를 던져** 화면이 뒤로·제목 두 줄만 남았다(막다른 길).
     ⇒ 선 걸음만 차례로 서고 번호도 **선 걸음 수로** 센다. ⛔비슷한 밴드로 채우지 않는다(제3조). */
  const stood = COUPLE_STEPS.filter((step) => stepStands(step, relation));

  /* ★09장 §2-a 규약 5 꼬리(`0284`)가 둘을 박았다 — 긴장 = `aToB` · 흐름 = **`bToA`**(카드 위치 B→A 와 같은 방향).
     `current` 는 `{flow_couple}` 몫이라 밴드로 안 쓴다 ⇒ 앞 회차의 임시(`flowBand`)가 내려갔다.
     ⛔안 선 걸음의 밴드는 **묻지도 않는다**(묻는 자는 null 에서 여전히 던진다).
     ★★흐름 밴드 = 엔진 relation.flowStep.to(2026-10-02 · 07장 §4-1-3 · 0334 §3 C1ⓑ) — bToA 밴드를 두 사람의
     오늘 합으로 한 단 옮긴 값이다(헌법 제6조 「정적 궁합만으로 지금을 말하지 않는다」). 화면은 **읽기만** 한다
     (불변 #1 — 판단을 web 에 두지 않는다 · 앞 판의 bToA 직독 줄이 내려갔다). 필드가 없으면 던진다(모르면 터진다). */
  const has = (step) => stood.includes(step);
  const tensionBand = has('tension') ? bandOf(relation.directional.aToB, 'tension') : null;
  const flowBand = has('flow') ? bandOf(relation.flowStep ? { band: relation.flowStep.to } : null, 'flow') : null;
  const understand = has('understand') ? understandBand(relation.directional) : null;

  const band = { attract: null, tension: tensionBand, flow: flowBand, understand };
  const body = {
    attract: has('attract') ? say(ATTRACT[attractKeyOf(relation.natal.aToB)]) : null,
    tension: has('tension') ? say(TENSION_BY_BAND[tensionBand]) : null,
    flow: has('flow') ? say(FLOW_COUPLE_BY_BAND[flowBand]) : null,
    understand: has('understand') ? say(UNDERSTAND_BY_BAND[understand]) : null,
  };

  return stood.map((step, i) => ({
    step,
    n: i + 1,
    band: band[step],
    /* ★★**면을 고르면 걸음 ① 의 질문이 갈린다**(2026-09-23 · 09장 §2-e · 7판 7e):
       면은 셋(friend·lover·work) · **고르지 않는 길**이 있고 그때는 공용 `{q_couple1}` 이다.
       ★면은 **파라미터**다(09장 §1 정정 줄 · 판정 0329 §2-4) — 걸음·층·도구·카드(`picks`)·밴드는 같고 **다른 것은 둘**:
       ① 이 질문 슬롯 ② 카드 뜻 축(08장 §5 `FACE_AXES` · `work` → work · `friend`·`lover`·`couple` → love · 빗나가면 core).
       ②는 여기가 아니라 **트레이스**가 든다(`cards` 의 `meaning` = `positions[].meaningKey` · 화면이 면을 `judgePair` 에 넘긴다).
       ⛔이 함수의 나머지 값(밴드·본문·신호·해석·배지)은 `face` 를 안 본다. */
    q: step === 'attract' && face ? say(Q_FIRST_BY_FACE[face]) : say(Q_COUPLE[step]),
    body: body[step],
    /* ★★**끌림에는 신호·해석이 서지 않는다**(09장 §2-a 규약 5 꼬리 · `0284`) — 임시가 아니라 **규칙**이다.
       그 걸음의 내용은 `{q_couple1}` + `{attract}` 뿐이다. ⇒ 앞 회차의 표지(`attractBand`)가 내려갔다.
       ★★**`{signal}` 은 궁합 걸음 전체에서 지운다**(2026-10-01 · `0332 §3` B3) — `{interp}` 가 같은 밴드
       갈래를 들어 빼도 잃는 층이 없다(09장 §2-e · 층 표로 확인). `COUPLE_SIGNAL` 지도·팩 키 둘 다 걷었다. */
    interp: COUPLE_INTERP[step] ? say(COUPLE_INTERP[step][band[step]]) : null,
    /* ★이해 걸음만 `{story}` 가 따라붙는다(09장 §1 — 합류 걸음). */
    story: step === 'understand' ? say(STORY_BY_BAND[understand]) : null,
    /* ★긴장 = 위치 `aToB` · 흐름 = 위치 `bToA`(09장 §1 「카드 위치가 방향」). 없으면 `null`. */
    card: cards ? cards[CARD_POSITION_OF[step]] || null : null,
    /* ★★`{score}` 배지 — **A(나)의 오늘 favor**(09장 §2 48행 · `0286` §1-ⓕ) · 자리는 **합류 걸음 뒤**(규약 8).
       ⛔상대의 날이 아니다 · ⛔다른 걸음에는 안 붙는다. */
    score: step === 'understand' && myFavorBand ? pick(scoreKeyOf(myFavorBand)) : null,
    /* ★고른 면 — 걸음 ① 에서만 칩으로 선다(⛔값을 바꾸지 않는다 · 렌즈다). */
    face: step === 'attract' ? face : null,
  }));
}

/**
 * 면 → 칩 글자 키(7판 7e 「친구 · 연인 · 일」).
 * ⛔여기 한글을 적지 않는다 — 글자는 i18n 이고 그 값이 컴프와 같은지는 `web/v2CompGlyphs.test.js` 가 문다.
 */
export const FACE_LABEL_KEY = Object.freeze({
  friend: 'v2steps.faceFriend', lover: 'v2steps.faceLover', work: 'v2steps.faceWork',
});

/**
 * ★★걸음 ②③④ 라벨 키(2026-10-02 · 판정 0332 §9-1 D2 · §2-1 ③ 감독 글자 · 컴프 RC21-I 13a · 13c · 13d) —
 *   라벨 = 걸음 이름 하나(조사 0) · 둘째 줄 라벨은 기존 v2steps.interpLabel(풀이) 하나를 같이 쓴다.
 *   ★★끌림(①) = 「끌림」(2026-10-02 · 판정 0332 §9-1 D3 · 컴프 RC21-I 13b) — **굴린 뒤에만** 선다 · 짝 하나(풀이 0).
 *   잠금: web/v2CoupleStepLabel.test.js(②③④ 글자 = ko 키 = 컴프 · 자리 · 옷) · web/v2CoupleRoll.test.js R3(①).
 */
export const STEP_LABEL_KEY = Object.freeze({
  attract: 'v2steps.coupleStepLabel.attract',
  tension: 'v2steps.coupleStepLabel.tension',
  flow: 'v2steps.coupleStepLabel.flow',
  understand: 'v2steps.coupleStepLabel.understand',
});

/**
 * ★★두 사람 방 머리 칩(판 RC26-P 19b · 19c · 19d · 19e · 19h · 글자 v2room.headChip 「함께 보는 방 · {name}」).
 *   규칙 ⑧(0362 §13-2) — 칩은 한 줄이고 넘치면 **이름만** 말줄임: 글자를 {name} 앞 · 이름 · 뒤 셋으로 갈라 이름 칸만 줄어든다(옷 = v2-couple.css).
 *   누르는 것이 아니다(손잡이 아님) · 말줄임은 그림뿐이고 글자 노드는 이름 전체를 든다(읽기 = 칩 전체 글자).
 * @param {string} name 상대 부르는 이름(조사 없이 · 비면 부르는 쪽이 자리 글자를 준다)
 * @returns {HTMLElement}
 */
export function roomChipEl(name) {
  const tpl = t('v2room.headChip');
  const slot = '{name}';
  const at = tpl.indexOf(slot);
  const wrap = document.createElement('span');
  wrap.className = 'v2-room__chip-wrap';
  const chip = document.createElement('span');
  chip.className = 'v2-room__chip';
  chip.setAttribute('data-role', 'roomChip');
  if (at < 0) {
    chip.textContent = tpl;
  } else {
    const pre = document.createElement('span');
    pre.className = 'v2-room__chip-pre';
    pre.textContent = tpl.slice(0, at);
    const nm = document.createElement('span');
    nm.className = 'v2-room__chip-name';
    nm.textContent = name;
    chip.appendChild(pre);
    chip.appendChild(nm);
    const tail = honorificTail(name, tpl.slice(at + slot.length));
    if (tail) {
      const post = document.createElement('span');
      post.className = 'v2-room__chip-pre';
      post.textContent = tail;
      chip.appendChild(post);
    }
  }
  wrap.appendChild(chip);
  return wrap;
}

/** 걸음 → 그 걸음의 카드 자리(08장 `PAIR_POSITIONS` 이름 그대로). ⛔글자를 두 곳에 안 적는다. */
export const CARD_POSITION_OF = Object.freeze({ tension: 'aToB', flow: 'bToA' });

/**
 * ★★걸음 → 카드를 **든 틀**(주는 쪽 · 판정 0328 §15-1 3 · 컴프 12a · 07장 §1-b).
 *   aToB 는 이름과 반대로 「그 사람이 나에게」(나 = A · 0248) ⇒ ② 긴장 = **상대 틀** · 화살표 ←(상대 → 나).
 *   bToA = 「내가 그 사람에게」 ⇒ ③ 흐름 = **나 틀** · 화살표 →. 5b 의 A→B 표기는 12a 가 대신한다.
 *   ⛔5b 방향(A 틀 → B)으로 짓지 않는다 — 그러면 틀 안 자리 글자와 화살표가 반대를 말한다(0328 §14 ①).
 *   잠금: web/v2CoupleCardFrame.test.js F1~F4(대조군 = 자리 글자 머리 · 이 줄을 맞바꾼 사본이 운다).
 */
export const CARD_HOLDER_OF = Object.freeze({ tension: 'them', flow: 'me' });

/** 두 틀의 차례 — 왼쪽 = 나 · 오른쪽 = 상대(7e #3 「나의 오늘」·「{상대 이름}의 오늘」 순서 · 12a). */
export const PAIR_SIDES = Object.freeze(['me', 'them']);

/**
 * ★두 사람의 카드 둘 — **엔진이 늘어놓은 쌍의 덱**의 앞 둘(08장 · `0284`).
 *
 * 시드는 `pairDeckId`(두 사람 id 를 **정렬해 이음**) + 날이라 ★**누가 열어도 같은 배치**다.
 * ⛔판단 값을 보지 않는다(`deckOrder` 가 받을 수 없게 돼 있다).
 */
export function pickTwo(meBirth, targetBirth, when) {
  return deckOrder(pairDeckId(`p:${meBirth}`, `p:${targetBirth}`), when).slice(0, 2);
}

/**
 * 트레이스의 카드 자리 → 글자(위치 이름은 걸음 팩 · 카드 이름은 타로 팩).
 * ⛔카드를 여기서 고르지 않는다 — 트레이스를 옮길 뿐이다.
 */
export function cardTexts(stepPack, tarotPack, tarot) {
  const out = {};
  for (const p of tarot.positions) {
    const posKey = POSITION_KEYS[p.id];
    if (!posKey) throw new Error(`v2-couple-steps: unknown tarot position '${p.id}'`);
    const nameKey = cardNameKey(p.card.id);
    const position = stepPack[posKey];
    const cardName = tarotPack[nameKey];
    if (typeof position !== 'string') throw new Error(`v2-couple-steps: pack key missing '${posKey}'`);
    if (typeof cardName !== 'string') throw new Error(`v2-couple-steps: pack key missing '${nameKey}'`);
    /* ★★{cardMeaning} — 그 자리 카드의 뜻 한 줄(판정 0328 §15-1 4 · 09장 §2-e · 컴프 12a 틀 안).
       키는 **트레이스가 든다**(positions[].meaningKey · 정역 · 면 축 · 08장 §5) — ⛔화면이 키를 고르지 않는다.
       ⛔키가 없거나 팩에 없으면 **던진다** — 비슷한 뜻·카드 이름으로 채우지 않는다(모르면 터진다). */
    if (typeof p.meaningKey !== 'string' || !p.meaningKey) {
      throw new Error(`v2-couple-steps: tarot position '${p.id}' has no meaningKey (09 §2-e cardMeaning)`);
    }
    const meaning = tarotPack[p.meaningKey];
    if (typeof meaning !== 'string' || !meaning) throw new Error(`v2-couple-steps: pack key missing '${p.meaningKey}'`);
    out[p.id] = { position, cardName, reversed: !!p.reversed, meaning };
  }
  return out;
}

/** 밴드 → `{score}` 키 — 모르는 밴드는 **던진다**(⛔비슷한 배지로 안 때운다). */
function scoreKeyOf(band) {
  const key = SCORE_BY_BAND[band];
  if (!key) throw new Error(`v2-couple-steps: no {score} for band '${band}'`);
  return key;
}

/**
 * ★걸음이 서는가 — 여는 층(09장 §1)이 있는가(판정 0328 §4-1 · 09장 §2-a 규약 7).
 *   ① 끌림 natal.aToB · ② 긴장 directional.aToB · ③ 흐름 directional.bToA · ④ 이해 = 두 방향 중 하나라도(07장 §4-1-2).
 */
function stepStands(step, relation) {
  const d = relation.directional;
  if (step === 'attract') return !!relation.natal.aToB;
  if (step === 'tension') return !!d.aToB;
  if (step === 'flow') return !!d.bToA;
  if (step === 'understand') return !!(d.aToB || d.bToA);
  throw new Error(`v2-couple-steps: unknown step '${step}'`);
}

/** 빠진 까닭 한 줄의 키 — i18n(화면 소유 글자 · 판정 0328 §4-1 · ⛔step 팩 예산 무접촉). */
export const COUPLE_NULL_KEY = Object.freeze({
  me: 'v2steps.coupleNullMe', them: 'v2steps.coupleNullThem', both: 'v2steps.coupleNullBoth',
});

/**
 * ★걸음이 빠진 까닭 — **어느 사람의 strength.band 가 uncertain 인가**로 고른다(판정 0328 §4-1 ⚠️).
 * ⛔걸음 이름으로 고르지 않는다(방향 모형이 틀리면 필드가 이긴다).
 * precision = 상대 쪽이 걸렸고 상대의 태어난 시각이 없다 — 그 미지가 이 층을 실제로 바꾸는 판이라
 * 기존 {precisionNote} 시각 줄(03장 §4 · 새 글자 아님)을 붙인다.
 * @param {{a:object, b:object}} paired judgePair 결과
 * @returns {{key:string, precision:boolean}|null} 둘 다 정해졌으면 null
 */
export function coupleNullNote(paired) {
  const a = paired.a.judgment.strength.band === 'uncertain';
  const b = paired.b.judgment.strength.band === 'uncertain';
  if (!a && !b) return null;
  const key = a && b ? COUPLE_NULL_KEY.both : (a ? COUPLE_NULL_KEY.me : COUPLE_NULL_KEY.them);
  return { key, precision: b && !!paired.b.judgment.strength.hourMissing };
}

/** 윤달 「몰라요」 ∧ 두 후보일 때 `judgeToday` 로 넘기는 음력 칸(`v2PersonOf` → `judgeInputOf` 꼴 · v2-today-steps.js 의 LUNAR_KEYS 와 같은 이름). */
const LEAP_UNKNOWN_KEYS = Object.freeze(['calendar', 'leapMonth', 'lunarDate', 'birthCandidates']);

/**
 * ★draw(face) 의 판단 한 번 — 나 × 상대 → `judgePair`(⛔DOM 0 · 그래서 시험이 바로 잰다).
 *
 * ★★**나 = A**(07장 §1-b · 09장 §1) — 첫 인자는 **화면의 주인**이다.
 *   끌림이 `relation.natal.aToB` 「이 사람이 **내게**」로 읽히려면 A 가 나여야 한다.
 *   ⛔뒤집으면 라벨 둘과 궁합 문구 서른이 **같이** 뒤집힌다(`0248-self-is-a` A3).
 * ★★윤달 「몰라요」 ∧ 두 후보(`birthCandidates`)면 후보 · 달력 칸을 **버리지 않는다**(판정 `0362 §9-3` L4 · 03장 §1) —
 *   앞 판은 `{birth, hour}` 만 넘겨 평달 후보 하나의 결과가 노트 없이 섰다. 엔진이 한 벌로 합친다(11장 §2-b).
 *   그 밖(양력 · 윤달 확정)은 앞 판 그대로 `{birth, hour}`(판단 출력 바이트 동일).
 *   ⛔덱 시드(`pairDeckId` · `pickTwo` 의 `person.birth`)는 여기 없다 — 사람 id 이지 사실이 아니라 그대로다.
 * ★★**상대도 같은 꼴**(판정 0364 §3 DD 덧 ① · 0362 §9-4 D-h): 상대가 윤달 「몰라요」 ∧ 두 후보면 후보 · 달력 칸을 싣는다
 *   → 상대 쪽 일주를 읽는 방향(aToB)이 null · 노트 = coupleNullThem(둘 다면 coupleNullBoth). 그 밖은 앞 판 그대로
 *   {birth} 또는 {birth, hour}(판단 출력 바이트 동일 · 부르는 이름 같은 다른 칸은 판단에 안 간다).
 * @param {{birth:string, hour?:number, birthCandidates?:string[]}} person 나(`v2PersonOf` 결과)
 * @param {{birth:string, hour?:number, birthCandidates?:string[]}} them 상대(폼 · 주입 · partnerOf 결과)
 * @param {string} when
 * @param {object} [options] `judgePair` 의 다섯째 인자 그대로(`{tarot:{spread, picks, face}}`)
 */
export function judgeCouple(person, them, when, options) {
  const me = { birth: person.birth, hour: person.hour };
  if (person.birthCandidates !== undefined) for (const k of LEAP_UNKNOWN_KEYS) me[k] = person[k];
  const other = them.hour === undefined || them.hour === null ? { birth: them.birth } : { birth: them.birth, hour: them.hour };
  if (them.birthCandidates !== undefined) for (const k of LEAP_UNKNOWN_KEYS) other[k] = them[k];
  return judgePair(me, other, when, null, options);
}

/** ★고르지 않는 길을 방 왕복이 들고 나가는 표지(면 글자가 아니다 · 화면에 안 나온다) — 메모리 손 안에서만 쓴다. */
const FACE_NONE = 'none';

/** ★문 플래그 이름(web/flags.js · locale config features) — 라우터 · 홈 카드 · v1 링크 둘이 이 이름 하나로 묻는다. */
export const COUPLE_DOOR_FLAG = 'v2CoupleDoor';

/**
 * ★두 사람 방 진입 손잡이 한 묶음(0364 §17-7 DR3 · 판 RC27-Q 19i · 19i-2) — 캡션 한 줄 + 링크 하나(사이 0).
 *   링크 = 방 주소 그대로(쿼리 0 · 면은 안 싣는다 = §17-5) · 이동은 href 하나(클릭 처리기 0 · 저장 0).
 *   서는 조건 · 자리는 부르는 쪽이 정한다(renderV2CoupleSteps). 글자는 t() 두 키뿐.
 */
function roomEntryEl() {
  const wrap = document.createElement('div');
  wrap.className = 'v2-steps__entry';
  wrap.setAttribute('data-role', 'roomEntry');
  wrap.setAttribute('data-subject', 'link');            // 주어 격자 — 이동 링크
  wrap.appendChild(line('v2-steps__entry-note', t('v2room.openHint')));
  const a = document.createElement('a');
  a.className = 'v2-steps__face-skip v2-steps__entry-link';   // 꼴 = face-skip 그대로 · entry-link 는 표지(CSS 규칙 0)
  a.setAttribute('href', ROOM_HASH);
  a.textContent = t('v2room.openCta');
  wrap.appendChild(a);
  return wrap;
}

/** ★상대 칸 묶음의 클래스(판정 0366 §2-2 (153) · 정본 7e ①) — 옷(v2-couple.css 끝)과 시험이 이 이름으로 읽는다. */
export const FIELD_GROUP_CLASS = 'v2-couple__field';

/**
 * ★폼의 이어진 직계 형제(라벨 · 칸 · 덧)를 한 묶음 요소로 싼다 — 첫 노드 자리에 묶음이 서고 노드는 차례 그대로 옮겨진다.
 *   null 은 건너뛴다(달력 피커가 없는 나라). ⛔모르면 터진다: 노드가 없거나 · 폼 직계가 아니거나 · 이어져 있지 않으면 던진다
 *   (조용히 일부만 싸면 묶음 경계가 판과 또 어긋난다). 던지는 글자에 한글 0(screen literal 검사).
 * @param {HTMLElement} form
 * @param {Array<HTMLElement|null>} nodes
 * @returns {HTMLElement} 묶음
 */
function fieldGroup(form, nodes) {
  const ns = nodes.filter((n) => n !== null);
  if (!ns.length || ns.some((n) => !n)) throw new Error('v2-couple-steps: field group — node missing');
  for (const n of ns) if (n.parentNode !== form) throw new Error('v2-couple-steps: field group — node is not a direct form child');
  for (let i = 1; i < ns.length; i += 1) {
    if (ns[i - 1].nextElementSibling !== ns[i]) throw new Error('v2-couple-steps: field group — nodes are not adjacent');
  }
  const group = document.createElement('div');
  group.className = FIELD_GROUP_CLASS;
  form.insertBefore(group, ns[0]);
  for (const n of ns) group.appendChild(n);
  return group;
}

/** ★v1 상황 → v2 면(판정 0362 §9-4 D-b · K-022 Q2 ①) — 친목 = 친구 · 소개팅 = 연인. 그 밖 상황 = 면 없음(고르지 않는 길). */
export const FACE_OF_SITUATION = Object.freeze({ bond: 'friend', date: 'lover' });

/** v2 라우트가 받는 면 — friend · lover 둘(D-a). ⛔work 는 주소로 안 받는다(v1 에서 오는 길이 없다). */
const DOOR_FACES = Object.freeze(['friend', 'lover']);

/**
 * ★v1 궁합 주소의 쿼리 → v2 궁합 주소(판정 0362 §9-4 D-a · D-b · D-c). 순수 · DOM 0.
 * @param {{s?:string|null, p?:string|null}} q v1 라우터의 parseQuery 결과(s · p 만 본다 · r 은 버린다)
 * @returns {string} 예 '#/v2/couple?face=friend&p=p2'
 */
export function coupleDoorHash({ s = null, p = null } = {}) {
  const params = new URLSearchParams();
  const face = Object.prototype.hasOwnProperty.call(FACE_OF_SITUATION, s) ? FACE_OF_SITUATION[s] : null;
  if (face) params.set('face', face);
  if (p) params.set('p', p);
  const qs = params.toString();
  return qs ? `${COUPLE_FACE_HASH}?${qs}` : COUPLE_FACE_HASH;
}

/**
 * ★v2 궁합 주소의 쿼리 읽기(D-a) — face = friend|lover 아니면 null · p = 저장된 사람 id(없으면 null). 순수.
 * @param {string} queryStr 해시의 물음표 뒤
 * @returns {{face:string|null, p:string|null}}
 */
export function v2CoupleQueryOf(queryStr) {
  let params;
  try { params = new URLSearchParams(queryStr || ''); } catch { return { face: null, p: null }; }
  const f = params.get('face');
  return { face: DOOR_FACES.includes(f) ? f : null, p: params.get('p') || null };
}

/**
 * ★상대 하나 — 생일 칸 읽기(양력 하나 + 음력 메타) · 시 → judgeCouple 이 받는 꼴(D-h · 덧 ①). 순수(표는 인자).
 *   메타 없음 = {birth} 또는 {birth, hour}(폼 앞 판과 같은 꼴) · 음력 윤달 「몰라요」 ∧ 두 후보 = 후보 · 달력 칸을 싣는다 ·
 *   음력 확정(예 · 아니요 · 한 후보) = 양력 그대로(나 쪽 L4 와 같은 규칙 — 저장 양력이 곧 그 날).
 * @param {{birth:string, hour?:number|null, meta?:object|null}} read
 * @param {object|null} table 음력 표(메타가 있을 때만 쓴다)
 */
export function partnerOf({ birth, hour = null, meta = null }, table = null) {
  const base = hour === null || hour === undefined ? { birth } : { birth, hour };
  if (!meta) return base;
  const j = judgeInputOf({ birth, hour: base.hour, cal: meta }, table);
  if (j.birthCandidates === undefined) return base;
  for (const k of LEAP_UNKNOWN_KEYS) base[k] = j[k];
  return base;
}

/**
 * ★?p= 로 온 저장된 사람 → 주입 상대(D-a · D-c) — **폼에 같은 생일을 친 것과 같은 판단 입력**(시 = 그 생일로 이 기기에 남은 시 ·
 *   폼의 시 칸 다시 채우기와 같은 값). 이름은 틀 라벨뿐(부르는 이름 → 별명 → 자리 글자 · ⛔판단 인자 아님).
 *   생일이 YYYY-MM-DD 실재 날이 아니면 null(⇒ 폼으로 · 부분 생일 사다리 사람).
 * ⛔저장 0 — 읽기만 한다(부르는 이름 · 시를 새로 쓰지 않는다 · 불변 #5).
 * @param {{birth?:string, nickname?:string}|null} saved
 * @returns {{birth:string, hour?:number, name:string}|null}
 */
export function partnerFromSaved(saved) {
  const birth = saved && typeof saved.birth === 'string' ? saved.birth : '';
  if (birth.length !== 10 || digitsToISO(birth) !== birth) return null;
  /* 실재 날만(1994-02-30 같은 글자는 폼으로) — 달력으로 한 번 돌려 같은 글자인가. */
  const real = new Date(`${birth}T00:00:00Z`);
  if (Number.isNaN(real.getTime()) || real.toISOString().slice(0, 10) !== birth) return null;
  const hour = partnerHourOf(birth);
  const nick = typeof saved.nickname === 'string' ? saved.nickname.trim().slice(0, NAME_MAX) : '';
  const name = callNameOf(birth) || nick;
  return hour == null ? { birth, name } : { birth, hour, name };
}

/** 방향 하나의 밴드 — 없으면 던진다(⛔비슷한 밴드로 안 채운다 · 제3조). */
function bandOf(direction, what) {
  if (!direction || !direction.band) {
    throw new Error(`v2-couple-steps: ${what} needs a band, got none (03 §4 — say it, do not fill it)`);
  }
  return direction.band;
}

/**
 * 화면을 그린다. ⛔라우터 말고는 아무도 안 부른다(링크 0).
 *
 * ★★주입(판정 0364 §3 DD · 0362 §10-4 · P1 section.md §7 넷째 줄) — 상대를 폼 말고 **인자로도** 받는다:
 *   ?p= 저장된 사람(D-a · D-c)과 다음 행 DR 의 두 사람 방이 **같은 길**을 쓴다. 주입 상대는 폼을 건너뛰고 관계 고르기에서 선다 ·
 *   ⛔주입 길은 저장 0(부르는 이름 · 시를 쓰지 않는다 — 방에서 받은 상대 정보를 기기에 남기지 않는다 · section.md §1-d).
 *   뒤로 가면 상대 칸(양력 상대는 생일이 채워진 채 · 입력 보존과 같은 꼴).
 * @param {{birth:string, hour?:number}} person 나
 * @param {string} when 'YYYY-MM-DD'
 * @param {{
 *   face?: 'friend'|'lover'|null,
 *   partner?: {birth:string, hour?:number, name?:string, birthCandidates?:string[]}|null,
 *   partnerCalendar?: object|null,
 *   pickerLabels?: object,
 *   room?: {chipName:string, frame?:{me:string, them:string}|null, dayChip?:string|null, ttl:string,
 *     onLeave:()=>void, onPicker?:(q:HTMLElement)=>void, curiousBack?:string|null, resumeFace?:string|null,
 *     reveal?:object|null}|null
 * }} [opts] face = 관계 고르기에서 미리 골라 둘 면(저장 0 · 다시 고를 수 있다) · partner = 주입 상대(partnerOf 꼴 + 틀 라벨 이름) ·
 *   partnerCalendar = 상대 생일 칸의 달력 옵션(「나」 칸과 같은 BirthPicker calendar 옵션 · 표 없는 나라 = null = 달력 칸 0) ·
 *   pickerLabels = 그 피커의 글자(라우트가 t() 로 준다 · 이 모듈 리터럴 0) ·
 *   ★room = 두 사람 방 안(판정 0364 §3 DR · 09장 §2-f · 판 RC26-P 19c · 19d · 19e · 19h) — 걸음은 그대로 쓰고(다시 그리기 0) 더하는 것은
 *   머리 방 칩(chipName · 규칙 ⑧ 한 줄 · 이름만 말줄임) · 방의 날 ≠ 기기 오늘이면 걸음 ① 두 틀 라벨(frame)과 구분선 위 날짜 칩(dayChip · G4) ·
 *   저장 안내 자리 = ttl(방에서는 생일이 서버를 6 시간 지난다 · storageNote 0) · 뒤로 = 걸음 → 관계 고르기 → onLeave(방에는 상대 칸이 없다) ·
 *   onPicker = 관계 고르기가 선 순간(해금 자동 전환의 포커스 착지 · 19d) ·
 *   curiousBack = 「상대의 오늘 보기 ›」의 돌아올 방 주소(호스트 앱만 · 0364 §16 DR2 ② · 없으면 링크 0 = 게스트 문서) ·
 *   resumeFace = 방 왕복에서 돌아올 때 떠난 면(0366 RB — 'friend'|'lover'|'work'|'none') — 있으면 관계 고르기를 건너뛰고 그 면의 걸음 ① 로 선다.
 * @returns {HTMLElement}
 */
export function renderV2CoupleSteps(person, when, opts = {}) {
  const initialFace = DOOR_FACES.includes(opts.face) ? opts.face : null;
  const calOpt = opts.partnerCalendar && opts.partnerCalendar.table ? opts.partnerCalendar : null;
  const room = opts.room && typeof opts.room === 'object' ? opts.room : null;
  const entryEnabled = !room && flag('v2Category4') === true && flag('v2EntryScreens') === true;
  let entry = null;
  /* ★★상대 보기에서 돌아오면 **연 자리 그대로**(2026-10-06 · 판정 0334 §2-13 G6 · §3 B4 · 컴프 7f
     「둘 다 연 자리(걸음 ①)로 돌아가고 걸음 진행은 그대로입니다」) — 링크를 누른 순간의 이 면을 다시 붙인다.
     앞 판은 두 길 다 새로 그려 상대 칸(빈 칸)으로 떨어졌다(굴린 장면은 같은 상대를 다시 넣어야 복원).
     ⛔새로 계산 0 · 저장 0 · 같은 나 · 같은 날일 때만(열쇠가 다르면 새로 그린다). 잠금 web/v2CoupleCuriousReturn.test.js. */
  const holdKey = sceneKeyOf(person, when);
  /* ★방 안은 잡아 둔 면을 받지 않는다 — 방의 「상대의 오늘 보기 ›」 왕복은 면(DOM)을 잡지 않고 방이 서버 값으로 다시 선다
     (같은 나 · 같은 날 직접 궁합 면을 방에 붙이지 않게 · 0364 §16 DR2 ②). */
  const kept = room ? null : takeCoupleScene(holdKey);
  /** 방에서 돌아온 면 — 없거나 꼴 밖이면 undefined(관계 고르기 · 앞 판 그대로) · FACE_NONE 이면 null(고르지 않는 길). */
  const resumeFace = room && (COUPLE_FACES.includes(room.resumeFace) || room.resumeFace === FACE_NONE)
    ? (room.resumeFace === FACE_NONE ? null : room.resumeFace) : undefined;
  if (kept) return kept;
  const root = document.createElement('section');
  root.className = 'v2-steps v2-steps--couple';
  root.setAttribute('data-subject', 'pair');            // 주어 격자 — 궁합 면은 둘
  ensureV2Styles(document, 'couple');                   // ★v2 옷(토큰 + 공용 + 이 면의 로즈)

  /* ★★면 머리 글자가 왔다(2026-09-23 · `0293` · 7판 7e 「‹ (뒤로) · 궁합」) ⇒ 표지가 내려갔다.
     ★★**뒤로 가는 손 = 누를 수 있는 요소**(2026-09-28 · `0311 §3 4-4`) — 앞 판은 글자만 든 문단이라 눌러도 아무 일이
     없었다(막다른 길). ⇒ 보드 면(`24ea57f`)과 **같은 부품**(`backButton` · 머리 옷은 공용 `v2-head.css`). */
  const head = document.createElement('div');
  head.className = 'v2-steps__head';
  const back = backButton();
  back.classList.add('tap-hit');
  if (entryEnabled) back.setAttribute('data-act', 'back');
  head.appendChild(back);
  head.appendChild(line('t-h2 v2-steps__title', t(entryEnabled ? 'result.pair.title' : 'v2steps.coupleTitle')));
  /* ★방 칩(판 RC26-P 19c · 19e · 19h) — 「궁합」 바로 뒤 · 면 칩은 오른쪽 끝 그대로(setHeadChip). 규칙 ⑧ = 옷(v2-couple.css). */
  if (room) {
    head.classList.add('v2-steps__head--room');
    head.appendChild(roomChipEl(room.chipName));
  }
  root.appendChild(head);

  /* ★★걸음 레일(2026-10-01 · 판정 0332 §3 B2 · B7 ① · 컴프 7e ④ · 12b · RC21-I 13a) — 머리 **위** · 칸 수 = **선 걸음 수**
     (12b 칸 2 · 칸 3 · 선 걸음 0 이면 레일 0) · 찬 칸 = 지금 걸음까지. 상대 칸 · 관계 고르기 화면엔 없다(7e 첫 세 판).
     부품은 오늘 면과 같은 stepBar(글자 0 · aria-hidden) · 자리와 색은 옷(v2-couple.css). 잠금 web/v2CoupleRail.test.js. */
  const setRail = (at, total) => {
    if (flag('v2Category4') === true) {
      root.setAttribute('data-pair-result-screen', String(at === total && total > 0));
      head.querySelector('.v2-steps__title').textContent = entryEnabled || at === total && total > 0
        ? t('result.pair.title') : t('v2steps.coupleTitle');
    }
    const old = root.querySelector(':scope > .v2-step__bar');
    if (old) old.remove();
    if (total > 0) root.insertBefore(stepBar(at, total), head);
  };

  const body = document.createElement('div');
  body.className = 'v2-steps__body';
  root.appendChild(body);

  const steps = document.createElement('div');
  /* ★면 고르는 자리 — 상대를 받은 **뒤**, 걸음 ① **앞**에 선다(7판 7e). */
  const picker = document.createElement('div');
  picker.className = 'v2-steps__picker';
  picker.hidden = true;

  /** 지금 상대(생일 · 시) — 「상대의 오늘 보기 ›」를 누를 때 연 자리와 같이 잡힌다(⛔저장 0 · 주소 0). */
  let current = null;
  /** 지금 상대의 틀 라벨 이름 — 두 사람 방에서만 상대 보기 머리로 같이 넘긴다(방 칩과 같은 글자 · 0364 §16 DR2 ②). */
  let currentName = null;
  /** 지금 걸음이 서 있는 면 — 'friend'|'lover'|'work'|FACE_NONE(고르지 않는 길). 방의 「상대의 오늘 보기 ›」 왕복이 이 글자를 들고 나간다(0366 RB · 저장 0). */
  let drawnFace = null;
  /* Friend, lover or work chat, same day: the pair whose chat was open last, so a reload starts from that chat instead of an empty form.
     Kept on this device under the friend face of the action store: the pair key it already has (and `lover` or `work`), gone the next day. */
  const talkOn = {
    friend: !room && flag('v2FriendTalk') === true && ['ko', 'vi'].includes(getLanguage()),
    lover: !room && flag('v2LoverTalk') === true && getLanguage() === 'ko',
    work: !room && flag('v2CoworkerTalk') === true && getLanguage() === 'ko',
  };
  let resumed = null;                                   // face of the chat to reopen
  const lastTalk = () => readAction('friend', when, null, stampOf(person, person.cal)).progress ?? null;
  const keepTalkPair = (pairId, face) => {
    if (!talkOn.friend && !talkOn.lover && !talkOn.work) return;
    const last = lastTalk(), next = pairId ? { pairId, ...(face !== 'friend' ? { face } : {}) } : null;
    if ((last?.pairId ?? null) === pairId && (!pairId || last.face === next.face)) return;
    try { setScene('friend', when, { progress: next }, null, stampOf(person, person.cal)); } catch { /* storage blocked: the chat still stands */ }
  };
  const talkToday = () => {
    const { pairId, face = 'friend' } = lastTalk() || {};
    if (!talkOn[face] || typeof pairId !== 'string') return null;
    const record = readAction('couple', when, pairId, stampOf(person, person.cal));
    if (!(face === 'friend' ? record.talk : record.progress?.talk?.[face === 'work' ? 'coworker' : face])) return null;
    const mine = `p:${person.birth}`, [a, b] = pairId.split('|');
    const them = a === mine || b === mine ? partnerFromSaved({ birth: (a === mine ? b : a).slice(2) }) : null;
    return them && { face, them };
  };
  /* ★★상대가 정해진 뒤의 길 하나 — 폼 제출과 주입(?p= · 두 사람 방)이 **같은 손**을 쓴다(0364 §3 DD 상대 주입).
     them = judgeCouple 이 받는 꼴(partnerOf · partnerFromSaved) · labels = 틀 라벨(나 · 상대). ⛔이 안에서 저장하는 것은
     액션 키(picks · 장면)뿐이다 — 앞 판 그대로. 덱 시드 · 액션 키의 상대 자리 = them.birth(저장 양력 · 사람 id · L4 와 같은 규칙). */
  const begin = (them, labels, retried = false) => {
    const targetBirth = them.birth;
    current = them;                                     // ★「상대의 오늘 보기 ›」가 넘길 상대(메모리만 · 0336 §2-2 ①)
    currentName = labels.them;
    const again = resumed;                              // only the first start of this screen can be the kept chat
    const byItself = atMount;
    resumed = null;
    Promise.all([loadV2Pack(PACK), loadV2Pack('tarot'), loadV2Pack(ALT_PACK),
      /* 내일 예고 문장 팩 — 한국어만 · 두 사람 방 안에서는 안 쓴다. 못 실으면 그 한 줄만 빠진다. */
      !room ? loadTomorrowPack(getLanguage()) : null,
      !room && flag('v2Category4') === true && flag('v2MeetCalendar') === true ? loadMeetCalendar() : null
    ]).then(([pack, tarotPack, altPack, discoveryPack, calendarPair]) => {
      /* ★다른 표현 팩을 못 실은 날은 원래 문장이 선다(rotateLine — alt null). 걸음 팩 · 타로 팩은 앞 판 그대로 필수. */
      if (!pack || !tarotPack) {
        /* One message with a retry (failed packs are not cached). While the form stands, the retry reads it again;
           a hidden form (kept chat, a room, an address with a partner) starts the same person again. */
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
          resumed = again;
          begin(them, labels, true);
        });
        steps.replaceChildren(missing, retry);
        /* The pressed retry button is gone: with the form hidden, focus goes to the new one. */
        if (retried) retry.focus({ preventScroll: true });
        retry.scrollIntoView?.({ block: 'center' });
        return;
      }
      /* Keyboard: the focused control is about to be hidden, so focus moves to what replaces it. */
      const fromForm = typeof document !== 'undefined' && !!form.contains?.(document.activeElement);
      /* ★★**결과 걸음에서는 입력 칸을 숨긴다**(2026-09-28 · `0311 §3` 새 1 · 보드 `24ea57f` 꼴) —
         앞 판은 관계 고르기·걸음 위에 상대 칸이 그대로 남았다(컴프 7e ①→③→④ 는 다른 장). 뒤로 가면 되돌린다(입력 보존). */
      form.hidden = true;
      holdBrowserBack(byItself);
      /* New start (v2CoupleStart): the relation choices stand above the form and leave with it. */
      for (const node of Array.from(body.children)) if (node.getAttribute?.('data-couple-inline') === 'true') node.hidden = true;
      steps.textContent = '';
      /* ★★**나 = A** · 윤달 「몰라요」 후보를 버리지 않는다 — 판단은 `judgeCouple`(위 · 0362 §9-3 L4)이 한 번 한다. */
      /* ★★**첫 선택 고정이 궁합에도 선다**(2026-09-22 · 10장 §3 개정 · `0286` §1-ⓓ):
         키가 `lumi:action:couple:<pairId>:<date>` 가 됐다 ⇒ **같은 날 다른 상대는 다른 키**다.
         ⇒ 앞 회차의 임시(`couplePicksStore`)가 내려갔다 — 「저장하면 앞사람 카드가 뜬다」가 풀렸다.
         ⛔부르는 쪽은 **돌려받은 값**을 쓴다(내가 보낸 것이 아니라 · 10장 §2). */
      const pairId = pairDeckId(`p:${person.birth}`, `p:${targetBirth}`);
      /* ★도장은 **이 화면이 그리는 나**다(`0290` §2-② · (104)) — 상대는 이미 키(`pairId`)에 있다. */
      const drawn = setPicksOnce('couple', when,
        { spread: SPREAD, cards: pickTwo(person.birth, targetBirth, when) }, pairId, stampOf(person, person.cal));
      /* ★★**면 고르기**(7판 7e · 09장 §2-e): 걸음 ① **앞**에서 한 번 · 셋 + **고르지 않는 길**.
         ★★면은 **고른 뒤** 타로 트레이스에 들어간다(2026-10-01 · 판정 0329 §2-4 · §3 B2 · 09장 §1 정정 줄 · 08장 §5 `FACE_AXES`):
         앞 판은 `judgePair` 를 면을 고르기 **전에** 불러 `work` 면 뜻 셀이 닿지 않았다. ⇒ 트레이스를 `draw(face)` 안에서 짓는다.
         ⛔카드(`picks`)는 그대로다 — 위 `setPicksOnce` 가 돌려준 값(10장 §2 첫 선택 고정) · **뜻 키만** 면을 따른다(렌즈 · 제5조-b).
         고르지 않는 길(`null`) = 엔진이 스프레드 기본 면 `couple` 로 짓는다(08장 `DEFAULT_FACE` · `none` → love 축).
         ⛔면은 **저장하지 않는다** — 다시 고르면 같은 카드에 다른 렌즈(잠금 web/v2CoupleFace.test.js FA1~FA4).
         ★★고른 면 칩은 **머리 오른쪽**에 선다(컴프 7e ④ 「걸음 화면에서는 오른쪽에 고른 렌즈 칩」) — 앞 판은 걸음 카드 안에서
         가로 막대로 늘었다(C2). 「오늘 고정」 글자는 **지웠다**(`0311 §3` 새 2 — 「그날 고정」은 겪는 규칙이지 말할 글자가 아니다). */
      let friendRevision = 0;
      const draw = (face) => {
        const revision = ++friendRevision;
        /* ★12-M · D1 — 「골랐다」 한 비트는 면 고르기 확정(걸음 시작 · 고르지 않기 · 방 왕복 복귀 모두 이 한 길)에서 한 번 선다.
           공개 문이 없으면(플래그 꺼짐 · 파티 · 방 밖) 이 줄은 아무 일도 안 한다. 걸음 ① 은 기다리지 않는다. */
        if (room && room.reveal) room.reveal.markPicked();
        drawnFace = face || FACE_NONE;                      // ★방 왕복이 이 면으로 돌아온다(takeHeldFace) — 메모리뿐
        const fromPicker = typeof document !== 'undefined' && !!picker.contains?.(document.activeElement);
        picker.hidden = true;
        steps.textContent = '';
        setRail(0, 0);
        setHeadChip(face);
        /* An unsure leap month is not kept in the pair key, so that pair is asked for again. */
        keepTalkPair(talkOn[face] && them.birthCandidates === undefined ? pairId : null, face);
        const paired = judgeCouple(person, them, when,
          { tarot: { spread: drawn.picks.spread, picks: drawn.picks.cards, face } });
        /* ★A(나)의 오늘 favor — 배지의 출처다(09장 §2 48행). ⛔상대()의 날이 아니다. */
        const myBand = paired.a.today.favor ? paired.a.today.favor.band : null;
        /* ★★빠진 걸음이 있으면 까닭을 **한 번** 말한다(판정 0328 §4-1 · 03장 §4 「말한다 · 채우지 않는다」) —
           머리 아래 첫 걸음 위 한 줄. 설 걸음이 0 이어도 이 줄 + 머리 뒤로 가기가 남는다(막다른 길 0). */
        const nullNote = coupleNullNote(paired);
        if (nullNote) {
          const note = line('t-caption v2-step__note', t(nullNote.key));
          note.setAttribute('data-role', 'coupleNull');
          steps.appendChild(note);
          if (nullNote.precision) {
            const pv = pack[PRECISION_BIRTHTIME];
            if (typeof pv !== 'string') throw new Error(`v2-couple-steps: pack key missing '${PRECISION_BIRTHTIME}'`);
            steps.appendChild(line('t-caption v2-step__precision', pv));
          }
        }
        /* ★걸음 ① 두 카드의 {signal0}(7e ④ · 13b) — 나 = paired.a · 상대 = paired.b(같은 슬롯 · 다른 트레이스).
           ⛔끌림 걸음이 안 서면 **묻지 않는다**(카드는 그 걸음의 장이다 — 0332 §9-1 D3 「끌림 걸음 0 이면 이 블록 0」). */
        const todays = () => ({ me: curiousSignal0(pack, paired.a).text, them: curiousSignal0(pack, paired.b).text });
        /* ★★굴린 장면(ⓑ)을 **picks 와 같은 키 안**에 남기고 되읽는다(2026-10-03 · 판정 0334 §2-3 G1 (A) · §3 B1 ·
           10장 §1 ⓑ 「같은 날 다시 열었을 때 같은 장면」 · §3 「같은 키 안」 · §5 「저장에서 온다(재계산 아님)」).
           ⛔새 키 0 · ⛔시드·픽·{attract}·카드 무접촉 — 남는 것은 `tool.rolled` 하나다. 날이 바뀌면 키의 날짜가 달라 굴리기 전.
           도장은 위 setPicksOnce 와 **같은** stampOf(person) — 다르면 readAction 이 그 키(picks 포함)를 버린다.
           잠금 web/v2CoupleRollRestore.test.js.
           ★★걸음 ④ 드러낸 장면도 **같은 키 같은 tool** 안 revealed 하나(2026-10-06 · 판정 0334 §2-6 「진행도 저장은 2-3 과 같은 키」 · §3 B2 ·
           10장 §1 ⓑ 수정구 = 렌즈 액션). 저장은 **합친다** — 굴린 장면(rolled)과 드러낸 장면(revealed)이 서로를 지우지 않게.
           잠금 web/v2CoupleReveal.test.js V4. */
        const savedTool = readAction('couple', when, pairId, stampOf(person, person.cal)).tool;
        const scene = {
          date: when,                                    // ★공유 카드 날짜 = 이 면이 그린 날(탭 시각 아님 · 0352 §10-5 D4-3)
          rolled: !!(savedTool && savedTool.rolled === true),
          revealed: !!(savedTool && savedTool.revealed === true),
          save: (patch) => {
            try {
              const cur = readAction('couple', when, pairId, stampOf(person, person.cal)).tool;
              setScene('couple', when, { tool: { ...(cur || {}), ...patch } }, pairId, stampOf(person, person.cal));
            } catch { /* 막혀도 선다 */ }
          },
        };
        if (entryEnabled && (again || entry.ready)) {
          scene.rolled = true;
          scene.revealed = true;
          scene.save({ rolled: true, revealed: true });
        }
        const onLegacy = () => {
        renderSteps(steps, coupleStepTexts(pack, paired.relation,
          cardTexts(pack, tarotPack, paired.tarot), myBand, face, { alt: altPack, pairId, date: when }), labels, setRail, todays, scene,
          { ...(room ? { frame: room.frame || null, dayChip: room.dayChip || null, noLink: !room.curiousBack, reveal: room.reveal ? { gate: room.reveal, themName: labels.them } : null }
            : { tomorrow: tomorrowNoteFor({ pack: discoveryPack, date: when }) }),
            ...(flag('v2Category4') === true ? { result: paired, face } : {}),
            ...(entryEnabled && (again || entry.ready) ? { entryReady: true } : {}),
            ...(!room && calendarPair && flag('v2Category4') === true && flag('v2MeetCalendar') === true && paired.relation.flowStep
              ? { openCalendar: () => meetCalendarApi.openMeetCalendar({ result: root,
                calculate: calendarPair.createMeetCalculator({ person, them, pack, altPack, pairId }) }) } : {}) });
          if (fromForm || fromPicker || retried) {
            const heading = ['.v2-today-result__heading', '.v2-step__q']
              .flatMap((sel) => Array.from(steps.querySelectorAll?.(sel) || []))
              .find((node) => !node.closest?.('[hidden]'));
            focusStepHeading(heading);
            heading?.scrollIntoView?.({ block: 'nearest' });
          }
        };
        if (face === 'friend' && !room && flag('v2FriendTalk') === true && ['ko', 'vi'].includes(getLanguage())) {
          const loading = line('t-body', t('v2friendtalk.loading'));
          steps.appendChild(loading);
          loadFriendTalkPack(getLanguage()).then(friendPack => {
            if (revision !== friendRevision || !Array.from(steps.children).includes(loading)) return;
            steps.removeChild(loading);
            if (!friendPack) { onLegacy(); return; }
            const rows = coupleStepTexts(pack, paired.relation,
              cardTexts(pack, tarotPack, paired.tarot), myBand, face, { alt: altPack, pairId, date: when });
            mountFriendTalk({ body: steps, steps: rows, paired, labels, pairId, when,
              self: stampOf(person, person.cal), scene, onLegacy, pack: friendPack,
              resultExtras: () => {
                const story = rows.find(row => row.step === 'understand')?.story;
                return [story ? v2ShareButton('couple', story, when) : null,
                  tomorrowNoteFor({ pack: discoveryPack, date: when })].filter(Boolean);
              } });
          });
        } else if (face === 'lover' && !room && flag('v2LoverTalk') === true && getLanguage() === 'ko') {
          const loading = line('t-body', t('common.loading'));
          steps.appendChild(loading);
          Promise.all([loadLoverTalkPack(), loadFrameTalkPack(), loadFriendTalkPack('ko')]).then(([loverPack, frame, shared]) => {
            if (revision !== friendRevision || !Array.from(steps.children).includes(loading)) return;
            steps.removeChild(loading);
            const mounted = loverPack && frame
              && mountLoverTalk({ body: steps, person, when, pairId, paired, pack: loverPack, frame, tarot: tarotPack,
                labels: { ...labels, me: ownName() || labels.me }, shared: shared || {} });
            if (!mounted) { onLegacy(); return; }
            /* The chat uses this screen's head row (back, title, tag) instead of drawing a second one. */
            const chip = head.querySelector?.('.v2-step__face-chip');
            if (chip) { chip.textContent = loverPack.tag; head.className += ' v2-steps__head--talk'; }
          });
        } else if (face === 'work' && !room && flag('v2CoworkerTalk') === true && getLanguage() === 'ko') {
          const loading = line('t-body', t('common.loading'));
          steps.appendChild(loading);
          /* Loaded on demand: with the flag off nothing more is requested. */
          import('./v2-coworker-talk.js').then(async talk => {
            const [basePack, frame, wordings] = await Promise.all([talk.loadCoworkerTalkPack(), loadFrameTalkPack(), loadWordingsPack()]);
            // The day picks one of the wordings of a sentence; without the list the chat reads its base sentences.
            const talkPack = withDayWordings(basePack, when, rowsOf(wordings, WORDING_GROUPS.coworker));
            return { talk, talkPack, frame };
          }).catch(() => null).then(loaded => {
            if (revision !== friendRevision || !Array.from(steps.children).includes(loading)) return;
            steps.removeChild(loading);
            const mounted = loaded && loaded.talkPack && loaded.frame && loaded.talk.mountCoworkerTalk(
              { body: steps, person, when, pairId, paired, labels, pack: loaded.talkPack, frame: loaded.frame });
            if (!mounted) { onLegacy(); return; }
            /* This screen's head row carries the drawn title and tag. */
            const chip = head.querySelector?.('.v2-step__face-chip');
            const title = head.querySelector?.('.v2-steps__title');
            if (!chip || !title) return;
            plainTitle = title.textContent;
            title.textContent = loaded.talkPack.title;
            chip.textContent = loaded.talkPack.tag;
            chip.className += ' talk__tag';
            head.className += ' v2-steps__head--talk';
          });
        } else onLegacy();
      };
      /* ⛔뒤로 갔다 다시 「다음」을 누르면 이 자리가 또 불린다 — 고르는 자리를 **새로** 짓는다(쌓이지 않게). */
      picker.replaceChildren();
      /* ★★**DS-2b1 ④(2026-11-15 · 0432 §3-2 · 정본 = 반입본 RC36-Z 7e) — 차례 개정:** 질문 → 설명 두 줄(기존 글자 그대로) → 선택지(줄 셋) → 「걸음 시작」 → 건너뛰기.
         아래 옛 판 꼴(질문 → 줄 → 링크 → 캡션 → 시작)의 **위치만** 바뀐다 — 글자 · 선택 의미 · 기본 선택(`?face=`) · 건너뛰기 동작 불변. 맥락 없는 진입 = 미선택 유지.
         초점 순서 = 보이는 순서(줄 셋 → 걸음 시작 → 건너뛰기). 라이브 컴프 7e 와의 차례 차이는 더 이상 예외가 아니다 — F2 예외는 F2R/F2R2(`78c6174` · `a694463`)로 28 → 0 해제됐고, 비교 판은 `tools/_comp-incoming.mjs` 의 칸 단위 갈음 선언(`canonCellSource`)이 정한다.
         ★★**7e ③ 판 꼴**(2026-10-06 · 판정 0334 §2-7 (A) · §3 B3): 질문 → 줄 셋(라디오 점 + 이름) → 글자 링크 → 캡션 → 「걸음 시작」.
         줄을 누르면 **고르기만** 한다(판 = 고른 줄 하나 · 라디오) · 「걸음 시작」이 고른 면으로 선다 ·
         아무것도 안 고르고 「걸음 시작」 = 고르지 않는 길(막다른 길 0 · 링크와 같은 길) · 링크 = 바로 고르지 않는 길.
         ⛔새 글자 0(i18n 키 그대로) · ⛔면은 여전히 저장하지 않는다(draw 무변경). 잠금 web/v2CoupleFacePicker.test.js. */
      const q = line('v2-steps__face-q', t('v2steps.faceQuestion'));
      q.id = 'v2c-face-q';
      picker.appendChild(q);
      /* RC39 7e-r2 — 질문 아래 첫 설명만 남긴다. */
      const note = line('v2-steps__face-note', t('v2steps.faceNote1'));
      picker.appendChild(note);
      const group = document.createElement('div');
      group.className = 'v2-steps__faces';
      group.setAttribute('role', 'radiogroup');
      group.setAttribute('aria-labelledby', q.id);
      /* ★주소가 준 면(?face= · 홈 카드 bond → friend · date → lover · 0362 §9-4 D-b)은 **미리 골라 두기만** 한다 —
         걸음은 「걸음 시작」을 눌러야 서고(같은 손) · 다른 줄 · 링크로 다시 고를 수 있다 · 저장 0. 없으면 앞 판 그대로(모두 false). */
      let chosen = initialFace;
      for (const face of COUPLE_FACES) {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'v2-steps__face';
        row.setAttribute('data-face', face);
        row.setAttribute('role', 'radio');
        row.setAttribute('aria-checked', String(face === chosen));
        const dot = document.createElement('span');
        dot.className = 'v2-steps__face-dot';
        dot.setAttribute('aria-hidden', 'true');
        const name = document.createElement('span');
        name.className = 'v2-steps__face-name';
        name.textContent = t(FACE_LABEL_KEY[face]);
        row.append(dot, name);
        row.addEventListener('click', () => {
          chosen = face;
          for (const r of group.children) r.setAttribute('aria-checked', String(r === row));
        });
        group.appendChild(row);
      }
      picker.appendChild(group);
      const start = document.createElement('button');
      start.type = 'button';
      start.className = 'v2-steps__face-start';
      start.textContent = t('v2steps.coupleStart');
      start.addEventListener('click', () => draw(chosen));  // 안 고르면 null = 고르지 않는 길
      picker.appendChild(start);
      const skip = document.createElement('button');
      skip.type = 'button';
      skip.className = 'v2-steps__face-skip tap-hit';
      skip.setAttribute('data-face', 'none');
      skip.textContent = t('v2steps.faceSkip');
      skip.addEventListener('click', () => draw(null));     // ⛔안 고른 길 — 공용 질문으로 선다
      picker.appendChild(skip);
      /* ★★방 「상대의 오늘 보기 ›」 갔다 돌아왔다(0366 RB · 09장 §2-e 「상대 보기 = 이동」 — 돌아오면 떠난 자리) — 떠날 때 서 있던 면의
         걸음 ① 로 바로 선다(관계 고르기는 건너뛴다 · 머리 뒤로 = 관계 고르기 그대로). 면은 주소 · 저장 · 서버 어디에도 안 갔다(메모리 손). */
      if (again) { draw(again); return; }
      if (entryEnabled) { draw(entry.face); return; }
      if (resumeFace !== undefined) { draw(resumeFace); return; }
      picker.hidden = false;
      if ((fromForm && !room) || retried) focusStepHeading(q);
      /* ★방 안 — 관계 고르기가 선 순간을 알린다(해금 자동 전환: 위치 → 포커스(질문 줄) → 토스트 · 19d · 19d-2).
         포커스 착지는 실제 질문 줄이어야 한다(tabindex -1 · 비포커스 요소면 focus 가 조용히 실패한다). */
      if (room) {
        q.setAttribute('tabindex', '-1');
        if (typeof room.onPicker === 'function') room.onPicker(q);
      }
    });
  };
  /* ── 상대를 받는 자리 — 7판 7e 가 글자를 줬다(제목 · 생년월일 · 부르는 이름 · 다음 · 저장 안내).
       ⛔상호작용은 여전히 **가장 단순한 한 가지**다(칸 둘 + 버튼 하나 · 0278 §4). ── */
  const form = targetForm('v2c-target', (digits, rawName) => {
    /* ★★상대 생일 칸 읽기 — 달력 칸이 있으면(표 있는 나라 · D-h) 「나」 칸과 같은 읽기 하나(readBirthEntry · 음력 글자를
       양력으로 바로 읽지 않는다) · 없으면 앞 판 그대로 digitsToISO. 음력 오류 둘은 칸 바로 아래 인라인(피커가 세운다 · 노트 0). */
    const read = readPartnerBirth(digits);
    if (read.status === 'lunarInvalid' || read.status === 'lunarOutOfRange') {
      form.hideBirthNote();                                  // ★한 칸 한 문장 — 음력 오류는 피커가 같은 fieldError 노드에 쓴다
      if (birthPicker.validate() === 'error') form.revealBirth();   // ★제출이 피커 오류를 본 순간 그 칸을 창 안으로 · 포커스(0366 §19-2 D1′)
      return;
    }
    const targetBirth = read.birth;
    /* ⛔막다른 길로 두지 않는다 — 안 읽힌 것 · 없는 날 · 미래를 **그 칸 fieldError** 로 말한다(판정 0366 §16-2 1 · 1′ · 2 · design.md §10 계층 1).
       판정 = v1 짝(app.js isPlausibleBirth = isEligibleBirth(v,{minAge:10}) · 같은 인자 · 새 하한 0) · 글자 = v1 짝(빈칸 · 덜 적음 = birth.fillAll ·
       읽힌 여덟 자리가 판정에 떨어지면 birth.invalid) · 피커가 이미 오류를 냈으면 피커 문장이 이긴다(v1 :3863 순서). 쌓임 0 · 칸 입력이 걷는다(아래 input). */
    if (!targetBirth || !isEligibleBirth(targetBirth, { minAge: 10 })) {
      form.hideBirthNote();
      if (birthPicker && birthPicker.validate() === 'error') { form.revealBirth(); return; }   // ★피커 오류가 이긴다 · 제출이 본 순간 그 칸을 창 안으로(0366 §19-2 D1′)
      const dayInfo = targetBirth ? birthInvalidDayInfo(targetBirth) : null; // 0443 #15 — 없는 날은 그 달 일수까지
      form.showBirthNote(dayInfo ? t('birth.invalidDay', dayInfo) : t(targetBirth ? birthErrorKey(birthReason(targetBirth, { minAge: 10 })) : 'birth.fillAll')); // C199 — 사유별(invalid · future · underMin)
      return;
    }
    form.hideBirthNote();
    /* ★★**부르는 이름은 기기 안에만**(03장 한 줄 · 7판 7e) — ⛔계산 인자에 **안 넣는다**.
       아래 judgePair 가 받는 것은 **생일뿐**이고, 이름은 **틀 라벨**로만 간다. */
    /* ★틀 라벨(12a) — 부르는 이름이 없으면 칸의 자리표시 글자(「상대」 · 상대 보기 면과 같은 폴백 · 새 글자 0). */
    const labels = {
      me: t('me'),
      them: saveCallName(targetBirth, rawName) || t('v2steps.namePlaceholder'),
    };
    /* ★★**상대의 태어난 시**(0332 §9-1 D5 · 13e · K-002) — 엔진에 가는 값은 0..23 또는 **없음** 둘뿐.
       없음(빈 칸 · 몰라요) = 상대 객체에 hour 열쇠 자체가 없다 ⇒ 이 칸이 오기 전과 **같은 입력**(바이트 동일).
       ⛔시드 자리(pairDeckId · pickTwo · setPicksOnce · stampOf · 부르는 이름 키)에는 **안 간다** — 그 자리들은 생일만 받는다.
       잠금 web/v2CoupleHour.test.js. */
    const targetHour = savePartnerHour(targetBirth, hour.value());
    /* ★★음력 윤달 「몰라요」 ∧ 두 후보면 후보를 싣는다(partnerOf · 0364 덧 ①) · 그 밖 = {birth} · {birth, hour}(앞 판 꼴). */
    begin(partnerOf({ birth: targetBirth, hour: targetHour, meta: read.meta }, calOpt ? calOpt.table : null), labels);
  }, (text) => readPartnerBirth(text).birth, 'v2steps.coupleTargetHelp');   // ★이름 다시 채우기 읽개 = 제출과 같은 읽기(0364 §12-8 · 피커가 이 뒤에 서므로 늦게 묶는다)
  /* ★★상대 칸 자리표시(2026-10-01 · 판정 0329 §3 B7 · 0328 §5-B 2 · §2 S6 · 컴프 7e 첫 판) — 앞 판은 생년월일 칸이
     **빈 상자**였다. 글자는 i18n 의 생년월일 꼴 키(온보딩과 같은 키 · 새 글자 0) · 색은 옷(v2-couple.css 의 placeholder 토큰).
     ⛔공용 targetForm 은 안 바꾼다(상대 보기 면의 같은 칸은 이 회차 밖). 잠금: web/v2CouplePartnerCell.test.js C1·C2. */
  form.querySelector('.v2-skeleton__target-input').placeholder = t('birth.hintFormat');
  /* ★★태어난 시 칸(0332 §9-1 D5 · 컴프 13e) — 부르는 이름 아래 · 저장 안내 위(13e 순서). 공용 targetForm 은 안 바꾼다
     (그 사람 보기 면에는 이 칸이 없다). ⛔성별 칸 0(K-011 · 2026-10-01 Kenny 결정 ① 뺀다). */
  const hour = hourCell('v2c-target');
  const storageNote = form.querySelector('.v2-skeleton__storage-note');
  if (!storageNote) throw new Error('v2-couple-steps: storage note missing — the hour row has no place (13e order)');
  form.insertBefore(hour.el, storageNote);
  /* ★방 안 — 「이 기기에만 저장돼요」는 거짓이다(생일이 서버를 6 시간 지난다 · 09장 §2-f · 제3조) ⇒ 그 자리 = party.ttlNotice. */
  if (room) {
    storageNote.textContent = room.ttl;
    storageNote.setAttribute('data-role', 'ttlNotice');
  }
  /* ★★저장된 시 다시 채우기(0332 D5 qa 틈 1 · K-002 「이 기기에만 저장」 = 다시 쓴다) — 생년월일 칸이 여덟 자리가 되면
     그 생일로 저장된 시를 읽어 시 칸을 채운다. 저장 값이 없으면 **아무것도 안 한다**(빈 칸 판 = HEAD 와 바이트 동일).
     ⛔사람이 고른 시 · 「몰라요」는 덮지 않는다(hourCell.refill 규칙) · 읽기만 한다(네트워크 0 · 시드 무접촉).
     잠금 web/v2CoupleHourRefill.test.js. */
  const birthInput = form.querySelector('.v2-skeleton__target-input');
  /* ★★상대 생일 칸의 달력 고르기(2026-10-20 · 판정 0364 §3 DD 덧 ② · 0362 §9-4 D-h · (124)) — 「나」 칸과 **같은 피커 옵션**
     (양력 · 음력 · 음력 달 · 윤달 줄 「몰라요」 1급). 칸 보임 = 그 나라 음력 표가 있다(라우트가 주는 calendar 옵션 · VN = null = 피커 0 ·
     이 판 그대로). 텍스트 칸이 SoT 이고 피커는 컨트롤러다(BirthPicker 머리) — 칸 · 다음 버튼 · 이름 칸 자리 무변경 · 피커는 칸 바로 뒤.
     ⛔저장 0(상대 달력 메타는 기기에 안 남는다 · 새 lumi 키 0) · 새 글자 0(피커 글자 = 「나」 칸과 같은 키 · 라우트 주입). */
  const birthPicker = calOpt
    /* ★foldOnDone(판 RC29-S 20a · 0394 §2-1) — 생일 입력 뒤 패널은 「달력으로 고르기」 한 줄로 접힌다(판 20a 생일 입력 뒤 틀). */
    ? BirthPicker({ input: birthInput, labels: opts.pickerLabels || {}, calendar: calOpt, foldOnDone: true })
    : null;
  if (birthPicker) {
    birthInput.after(birthPicker.el);
    /* 양력 · 음력 · 윤달 고름은 input 사건을 안 낸다 — 제출 읽기가 달라지는 그 순간 이름도 같은 키로 다시 채운다(0364 §12-8). */
    birthPicker.el.addEventListener('click', () => { form.refreshNameRefill(); refillHour(); });
  }
  /* ★★두 사람 방 진입 손잡이(0364 DR3 · 판 RC27-Q 19i) — 상대 생일을 모를 때 상대가 자기 폰에서 직접 넣는 길.
     서는 조건 = 플래그 켜짐 ∧ 방 밖(방 안 상대 칸에는 0) · 생일 칸 상태와 무관하게 늘 선다(19i-2 · 상태 분기 0).
     자리 = 생년월일 묶음(칸 + 달력 피커 el) 바로 뒤 · 부르는 이름 칸 바로 앞. ⛔배치 규칙 · 저장 안내 · 「다음」 무변경. */
  if (!room && flag(COUPLE_DOOR_FLAG) === true) {
    form.appendChild(roomEntryEl());   // 0451③ F4 — 「다음」 아래(첫 화면 밖)로 옮김 · 문구 0 변경(총괄 04:5x ②)
  }
  /* ★★상대 칸 묶음(판정 0366 §2-2 (153) · 정본 7e ①) — 판은 라벨 + 상자를 한 묶음으로 싸서 묶음 안 9 · 묶음 사이 16 이다.
     앞 판은 라벨 · 칸 · 피커가 폼의 한 층 형제라 묶음 경계도 9 였다(사이 숫자만 바꾸면 묶음 안까지 16 = 판과 또 다름) ⇒ 구조로 싼다.
     생년월일 묶음 = 라벨 + 칸 + 달력 피커 el(있으면) · 부르는 이름 묶음 = 라벨 + 칸 + 도움말 줄 · 태어난 시 = hourCell 이 이미 한 묶음.
     손잡이 묶음(위)은 생년월일 묶음 밖 · 바로 뒤에 남는다(판 19i). 노드는 옮기기만 한다(사건 · id · 글자 · 차례 그대로).
     ⛔공용 targetForm 은 안 바꾼다(그 사람 보기 면은 이 회차 밖) · 새 글자 0. 사이 값 = v2-couple.css 끝(묶음 규칙). 잠금 web/v2CouplePartnerGroups.test.js. */
  fieldGroup(form, [form.querySelector('.v2-skeleton__target-label'), birthInput, birthPicker ? birthPicker.el : null]);
  const nameGroup = fieldGroup(form, [form.querySelector('.v2-skeleton__name-label'), form.querySelector('.v2-skeleton__name-input'), form.querySelector('.v2-skeleton__name-help')]);
  /* ★★선택 칸 접힘(판 RC29-S 20a ⓐ collapsible · 판정 0394 §2-1) — 부르는 이름 · 태어난 시를 접힌 두 행(4e 설정 행 꼴)으로 시작한다.
     행을 누르면 그 행 자리에 위 묶음이 그대로 펼쳐진다 · 생일을 채워도 저절로 안 편다(ⓑ auto 아님 · 손잡이 그대로 = 19i-2).
     글자 = 기존 키(onboarding.nameRow · onboarding.hourRow + common.optional · 새 글자 0). 칸은 옮기기만 한다(읽기 · 다시 채우기 손 그대로).
     ⛔하단 고정 0 · 받침 0(D-20a = 음력 + 윤달 줄 판은 이름 붙은 차이로 받는다 · 0394 §2-1). 잠금 web/v2SmallScreenFold.test.js.
     ★값 든 접힘(판 RC31-U 20c · 0396 §2-3) — 다시 채운 · 넣은 값이 접힌 행 › 앞에 흐리게 선다(이름 = 칸 값 그대로 · 시 = hour.foldValue).
     잠금 web/v2SmallScreenStructure.test.js SE. */
  const nameInputEl = form.querySelector('.v2-skeleton__name-input');
  foldOptional([
    { key: 'name', label: t('onboarding.nameRow'), optional: t('common.optional'), field: nameGroup, value: () => textFieldValue(nameInputEl) },
    { key: 'hour', label: t('onboarding.hourRow'), optional: t('common.optional'), field: hour.el, value: hour.foldValue },
  ]);
  /** 상대 칸 → 양력 하나 + 음력 메타(달력 칸 없음 = 앞 판 digitsToISO 그대로 · 메타 0). */
  const readPartnerBirth = (text) => {
    if (!birthPicker) return { status: 'ok', birth: digitsToISO(text), meta: null };
    const r = calOpt.lunar.readBirthEntry(birthPicker.entry(), calOpt.table);
    return r.status === 'ok' ? r : { status: r.status, birth: '', meta: null };
  };
  /** 시 다시 채우기 — 제출과 같은 읽기(readPartnerBirth)의 양력 키로 읽는다. input 사건과 피커 고름(양력 · 음력 · 윤달) 둘이 부른다(0364 §13 DD3). */
  const refillHour = () => {
    /* 다시 채우는 열쇠 = 칸을 **고른 달력대로** 읽은 양력(음력 칸 글자를 양력으로 읽지 않는다 · 시는 양력 생일로 저장된다). */
    const b = readPartnerBirth(birthInput.value).birth;
    hour.refill(b ? partnerHourOf(b) : null);
  };
  birthInput.addEventListener('input', () => {
    form.hideBirthNote();                                    // ★칸에 글자가 오면 그 칸 오류(이 면이 세운 문장)가 걷힌다(0366 §16-2 1′ · 피커 문장은 피커 몫)
    refillHour();
    /* ★★저장된 부르는 이름 다시 채우기(0334 §3 A3)는 공용 칸이 든다(targetForm → wireNameRefill · 0336 §2-2 ② —
       상대 보기 · 보드와 **한 손**). 잠금 web/v2CoupleNameRefill.test.js · web/v2PartnerDoor.test.js. */
  });
  body.appendChild(form);

  /** 머리 오른쪽의 고른 면 칩 — 고르지 않은 길이면 칩 0. */
  let plainTitle = null;                               // screen title replaced while the work person chat is open
  const setHeadChip = (face) => {
    if (plainTitle !== null) {
      head.querySelector('.v2-steps__title').textContent = plainTitle;
      head.className = head.className.replace(' v2-steps__head--talk', '');
      plainTitle = null;
    }
    const old = head.querySelector('.v2-step__face-chip');
    if (old) old.remove();
    if (!face) return;
    const chip = line('v2-step__face-chip', t(FACE_LABEL_KEY[face]));
    chip.setAttribute('data-face', face);
    head.appendChild(chip);
  };

  /* The result steps back to where this screen starts (relation choices or the form), with the input kept. */
  const toStart = () => {
    if (entryEnabled) { entry.el.hidden = false; form.hidden = true; } else form.hidden = false;
    picker.hidden = true;
    steps.textContent = '';
    setRail(0, 0);
    setHeadChip(null);
  };
  /* The browser's Back does the same as the head button. While steps show, one extra history entry with the same
     address stands above the form: Back pops it and no route changes. A room has its own way back. */
  const marked = () => history.state?.coupleSteps === true;
  let stepsHash = null;
  const onPop = () => {
    if (marked() || !root.isConnected || location.hash !== stepsHash) return;
    window.removeEventListener('popstate', onPop);
    toStart();
  };
  /* A start the screen makes by itself (partner in the address, the chat kept over a reload) adds no entry, so
     Back still leaves to the screen before; after a reload the entry is already there and is only listened for. */
  let atMount = true;
  const holdBrowserBack = (byItself) => {
    // A pressed start whose cards arrive after the screen was left adds no entry (at mount the root may not be attached yet).
    if (room || typeof history === 'undefined' || !history.pushState || (byItself ? !marked() : root.isConnected === false)) return;
    stepsHash = location.hash;
    if (!marked()) history.pushState({ coupleSteps: true }, '');
    window.addEventListener('popstate', onPop);
  };
  const dropBrowserBack = () => {
    if (stepsHash === null) return;
    window.removeEventListener('popstate', onPop);
    if (marked()) history.back();
  };

  /* ★뒤로 — 결과 걸음(고르기 · 걸음)이면 상대 칸으로(입력은 그대로) · 칸이면 문으로. */
  back.addEventListener('click', () => {
    /* ★방 안 — 상대 칸이 없다: 걸음 → 관계 고르기(다시 고를 수 있다 · 면 저장 0) → 방을 떠난다(onLeave · 막다른 길 0). */
    if (room) {
      if (picker.hidden && picker.childElementCount > 0) {
        steps.textContent = '';
        setRail(0, 0);
        setHeadChip(null);
        picker.hidden = false;
        return;
      }
      room.onLeave();
      return;
    }
    if (entryEnabled ? entry.el.hidden : form.hidden) {
      toStart();
      dropBrowserBack();
      return;
    }
    backTo(COUPLE_BACK_HASH);
  });

  body.appendChild(picker);
  steps.className = 'v2-steps__steps';
  body.appendChild(steps);

  /* ★「상대의 오늘 보기 ›」를 누르는 순간 이 면을 잡는다(7f 왕복 · 위 takeCoupleScene 의 짝) — 이동은 링크가 그대로 한다. */
  root.addEventListener('click', (ev) => {
    const a = ev.target && typeof ev.target.closest === 'function' ? ev.target.closest('.v2-couple__today-link') : null;
    if (!a) return;
    /* ★두 사람 방(호스트 · 0364 §16 DR2 ②) — 면(DOM)은 잡지 않는다(null · 방 면이 방 밖 궁합 면으로 붙는 길 0 · 돌아오면 방이 서버 값으로 다시 선다) ·
       상대 = 서버 get 값(current) · 이름 = 방 칩 글자 · 돌아갈 자리 = 방 주소(curiousBack). ⛔저장 0 — 메모리 손 하나. */
    if (room) {
      holdCoupleScene(holdKey, null, room.curiousBack, COUPLE_CURIOUS_HASH,
        current ? { ...current, name: currentName, back: room.curiousBack } : null, drawnFace);
      return;
    }
    holdCoupleScene(holdKey, root, COUPLE_FACE_HASH, COUPLE_CURIOUS_HASH, current);
  });

  /* ★★주입 상대(0364 §3 DD · ?p= · 두 사람 방) — 폼을 건너뛰고 관계 고르기에서 선다(폼 제출과 같은 begin).
     양력 상대(후보 없음)는 칸에 생일을 채워 둔다 — 뒤로 가면 같은 사람이 든 칸(입력 보존 꼴 · 시 · 이름은 칸의 다시 채우기가 읽는다).
     ⛔저장 0(saveCallName · savePartnerHour 를 안 부른다). 이름은 틀 라벨뿐. */
  const injected = opts.partner && typeof opts.partner.birth === 'string' && opts.partner.birth ? opts.partner : null;
  /* Today's friend, lover or work chat stands first after a reload; an address that names another person or relation goes first. */
  const found = talkToday();
  const last = found && (found.face === 'lover' ? !initialFace || initialFace === 'lover' : found.face === 'work' ? !initialFace : initialFace !== 'lover') ? found.them : null;
  resumed = last && (!injected || injected.birth === last.birth && injected.birthCandidates === undefined) ? found.face : null;
  if (entryEnabled) {
    entry = coupleEntry({ face: resumed ? null : initialFace, onContinue: () => {
      if (injected) {
        const { name, ...them } = injected;
        begin(them, { me: t('me'), them: name || t('v2steps.namePlaceholder') });
      } else {
        form.hidden = false;
        birthInput.focus();
      }
    } });
    body.insertBefore(entry.el, form);
    if (resumed) entry.el.hidden = true;
    form.hidden = true;
  }
  if (injected) {
    const { name, ...them } = injected;
    if (!room && them.birthCandidates === undefined) {     // ★방 안은 상대 칸으로 안 돌아간다 — 칸을 안 채운다(읽기도 0)
      birthInput.value = isoToDisplay(them.birth);
      birthInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
    form.hidden = true;
    if (!entryEnabled || resumed) begin(them, { me: t('me'), them: name || t('v2steps.namePlaceholder') });
  } else if (resumed) {
    const { name, ...them } = last;
    if (!room) {     // Back from the reopened chat keeps the other birth in the cell, like the address path above.
      birthInput.value = isoToDisplay(them.birth);
      birthInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
    form.hidden = true;
    begin(them, { me: t('me'), them: name || t('v2steps.namePlaceholder') });
  }

  atMount = false;
  return root;
}

/** 연 자리 열쇠 — 나(생일 · 시) · 날. ⛔상대는 넣지 않는다(잡힌 면이 이미 든다). */
function sceneKeyOf(person, when) {
  return [person.birth, person.hour == null ? '' : String(person.hour), when].join('|');
}

/** ★궁합 면 주소 — 문의 표가 든다(상대 보기에서 돌아오는 자리 · 없으면 터진다). */
export const COUPLE_FACE_HASH = (() => {
  const d = DOORS.find((x) => x.id === 'couple');
  if (!d) throw new Error('v2-couple-steps: no couple door');
  return d.hash;
})();

/** ★태어난 시 칸의 상태 속성 — 옷(v2-couple.css)과 시험이 이 이름으로 읽는다. 값 = empty · set · unknown. */
export const HOUR_STATE_ATTR = 'data-hour-state';

/**
 * ★★상대의 태어난 시 칸(0332 §9-1 D5 · 컴프 RC21-I 13e ⓞⓐⓑ).
 *   · 한 줄 = 왼쪽 「몰라요」 단추 + 오른쪽 시 고르기(기기 기본 고르기 · 0시 ~ 23시 스물넷 · 24시 꼴 한 가지).
 *   · ⛔분 칸 0(엔진은 시만 쓴다 · 쓰지 않는 제3자 정보는 받지 않는다 · 14장).
 *   · 「몰라요」는 1급 — 누르면 고른 시를 **지우고** 시 칸이 점선 빈 칸으로 물러난다(ⓑ) · 시 칸을 다시 누르면 풀린다.
 *   · 값 = 0..23 또는 null(빈 칸 · 몰라요) — 둘 다 null 이라 엔진 입력이 같다(03장: 「모름」 = null).
 * 글자: 라벨 birth.hourLabel · 단추 onboarding.hourUnknownValue · 자리 글자 v2steps.hourPlaceholder · 보기 v2steps.hourValue.
 * @param {string} inputId 상대 칸 id(고르기 칸 id = 그 뒤에 -hour)
 * ★refill(h) — 저장된 시로 칸을 채운다(0332 D5 qa 틈 1). 사람이 고른 시 · 「몰라요」는 안 덮는다 ·
 *   다시 채운 시가 서 있는데 생일이 바뀌어 저장 값이 없으면 빈 칸으로 되돌린다 · 그 밖의 null 은 아무것도 안 한다.
 * @returns {{el:HTMLElement, value:()=>number|null, refill:(h:number|null)=>void}}
 */
export function hourCell(inputId) {
  const row = document.createElement('div');
  row.className = 'v2-couple__hour';
  row.setAttribute('data-role', 'hourRow');
  const label = t('birth.hourLabel');
  row.appendChild(line('t-caption v2-couple__hour-label', label));

  const strip = document.createElement('div');
  strip.className = 'v2-couple__hour-line';
  const unknown = document.createElement('button');
  unknown.type = 'button';
  unknown.className = 'v2-couple__hour-unknown';
  unknown.textContent = t('onboarding.hourUnknownValue');
  strip.appendChild(unknown);

  const pick = document.createElement('div');
  pick.className = 'v2-couple__hour-pick';
  const select = document.createElement('select');
  select.id = `${inputId}-hour`;
  select.className = 'v2-couple__hour-select';
  select.setAttribute('aria-label', label);
  const none = document.createElement('option');
  none.value = '';
  none.textContent = t('v2steps.hourPlaceholder');
  select.appendChild(none);
  const fmt = t('v2steps.hourValue');
  for (let h = 0; h < HOURS; h += 1) {
    const o = document.createElement('option');
    o.value = String(h);
    o.textContent = fmt.replace('{h}', String(h));
    select.appendChild(o);
  }
  pick.appendChild(select);
  strip.appendChild(pick);
  row.appendChild(strip);

  const setState = (s) => {
    row.setAttribute(HOUR_STATE_ATTR, s);
    unknown.setAttribute('aria-pressed', s === 'unknown' ? 'true' : 'false');
  };
  setState('empty');
  /* ★지금 서 있는 시가 **다시 채운 값**인가(사람이 고른 값과 가른다 — 사람 손은 덮지 않는다). */
  let refilled = false;
  unknown.addEventListener('click', () => {
    select.value = '';                                   // ★몰라요 = 고른 시를 지운다(값이 남지 않는다)
    refilled = false;
    setState('unknown');
  });
  /* 시 칸을 다시 누르면 몰라요가 풀린다(13e 둘째 주석) — 누르기 · 키보드 둘 다. */
  select.addEventListener('focus', () => {
    if (row.getAttribute(HOUR_STATE_ATTR) === 'unknown') setState('empty');
  });
  select.addEventListener('change', () => {
    refilled = false;
    setState(select.value === '' ? 'empty' : 'set');
  });

  const refill = (h) => {
    const st = row.getAttribute(HOUR_STATE_ATTR);
    if (st === 'unknown' || (st === 'set' && !refilled)) return;   // ⛔사람이 정한 것은 안 덮는다
    const v = normalizeHour(h);
    if (v == null) {
      if (!refilled) return;                             // ★저장 값 없음 + 손 안 댄 칸 = 아무것도 안 한다(바이트 동일)
      select.value = '';
      refilled = false;
      setState('empty');
      return;
    }
    select.value = String(v);
    refilled = true;
    setState('set');
  };

  /* ★접힌 행 값 요약(판 RC31-U 20c · 판정 0396 §2-3) — set = 칸의 기존 보기 꼴(v2steps.hourValue 「{h}시」) ·
     unknown(「몰라요」 누름 = 명시적 모름) = saju.hourUnknown(18a 설정 행 값 · 흐린 unset) · empty(손 안 댐) = 값 0. 새 글자 0. */
  const foldValue = () => {
    const st = row.getAttribute(HOUR_STATE_ATTR);
    if (st === 'unknown') return { text: t('saju.hourUnknown'), unset: true };
    const h = st === 'set' ? normalizeHour(select.value) : null;
    return h == null ? null : { text: fmt.replace('{h}', String(h)) };
  };

  return {
    el: row,
    value: () => (row.getAttribute(HOUR_STATE_ATTR) === 'set' ? normalizeHour(select.value) : null),
    refill,
    foldValue,
  };
}

/**
 * ★뒤로 가는 손이 **상대 칸에서** 가는 곳 — 문 하나(보드와 같다 · 문이 제 주소를 든다 · v2Door V2).
 */
export const COUPLE_BACK_HASH = DOOR_HASH;

/**
 * ★★카드 걸음의 **두 틀**(컴프 12a · 판정 0328 §15-1 3) — 왼쪽 나 · 오른쪽 상대 · 카드는 주는 쪽 틀에 · 받는 쪽은 빈 틀.
 *   틀 안 = 자리 → 카드 이름 → 정역 알약(오늘 면 걸음 ③ 카드와 같은 부품 · 5b 「모양은 오늘 면과 같습니다」).
 *   화살표는 글자가 아니라 옷이 든다(data-dir · ⛔JS 에 기호 글자 0). 받는 틀 안 「받는 자리 · 카드 없음」은
 *   컴프 글자인데 i18n 키가 없어 **빈 틀만** 선다(0328 §7 새 글자 0 · 보고에 올림).
 * @param {'tension'|'flow'} step
 * @param {{position:string, cardName:string, reversed:boolean, meaning:string}} card
 * @param {{me:string, them:string}} labels
 *
 * ★2026-10-01(`0329 §3` B3) — **내보냈다**(여기만 몸이고 복제본 0) · `tools/measure/0329-couple-meaning-linecap.mjs`
 *   가 전 셀(면 4 × 카드 22 × 정역 2 × 자리 2)을 **합성 카드로** 이 틀에 직접 그려 뜻 줄 수를 잰다 ·
 *   화면 흐름(`draw`)은 **무변경** — 이 함수의 동작·서명·호출부는 그대로다.
 */
export function cardPair(step, card, labels) {
  const holder = CARD_HOLDER_OF[step];
  if (!holder) throw new Error(`v2-couple-steps: no card holder for step '${step}'`);
  const row = document.createElement('div');
  row.className = 'v2-step__deck v2-step__pair';
  for (const side of PAIR_SIDES) {
    const col = document.createElement('div');
    col.className = 'v2-step__pair-side';
    col.setAttribute('data-side', side);
    col.appendChild(line('t-caption v2-step__pair-label', labels[side]));
    if (side === holder) {
      col.setAttribute('data-holds', '1');
      const frame = document.createElement('div');
      frame.className = 'v2-step__pair-frame';
      frame.appendChild(line('t-caption v2-step__position', card.position));
      frame.appendChild(line('t-h2 v2-step__card', card.cardName));
      /* 정역 둘 다 알약(12a · 오늘 면 T3 와 같은 글자 키 · 새 키 0). */
      if (card.reversed) frame.appendChild(line('v2-step__reversed', t('v2steps.reversed')));
      else frame.appendChild(line('v2-step__upright', t('tarot.upright')));
      /* ★{cardMeaning} 한 줄 — 정역 알약 **아래** · 라벨 0(12a) · keep-all · 말줄임 0(오늘 면 뜻 줄과 같은 부품). */
      frame.appendChild(line('t-caption v2-step__mean', card.meaning));
      col.appendChild(frame);
    } else {
      const empty = document.createElement('div');
      empty.className = 'v2-step__pair-empty';
      col.appendChild(empty);
    }
    row.appendChild(col);
    if (side === PAIR_SIDES[0]) {
      const arrow = document.createElement('span');
      arrow.className = 'v2-step__pair-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      /* 카드 틀 → 받는 틀: 상대가 들면 ←(나에게) · 내가 들면 →(그 사람에게). */
      arrow.setAttribute('data-dir', holder === 'them' ? 'to-me' : 'to-them');
      row.appendChild(arrow);
    }
  }
  return row;
}

/** ★걸음 ① 두 카드의 그 사람 보기 주소 — 문의 표가 든다(⛔주소 글자를 여기 안 적는다 · 없으면 터진다). */
export const COUPLE_CURIOUS_HASH = (() => {
  const d = DOORS.find((x) => x.id === 'couple/curious');
  if (!d) throw new Error('v2-couple-steps: no couple/curious door');
  return d.hash;
})();

/**
 * ★★걸음 ① 의 두 카드(정본 7e ④ · 컴프 RC21-I 13b 「두 카드 — 남습니다」) — 왼쪽 「나의 오늘」 · 오른쪽 「{상대 이름}의 오늘」.
 *   두 틀이 **같은 슬롯 {signal0}** 을 하나씩 든다(같은 슬롯 · 다른 트레이스 · 09장 §2-e 「상대 보기」) ·
 *   오른쪽 틀만 「상대의 오늘 보기 ›」(이동이지 걸음 행동이 아니다 · 7f). 굴리기 전·뒤 **같은 자리**에 남는다.
 *   ⛔글자는 i18n 키뿐(v2steps.myToday · theirToday · curiousEnter) — 새 글자 0. 옷 = v2-couple.css.
 * @param {{me:string, them:string}} signal0 두 사람의 {signal0} 글자
 * @param {{me:string, them:string}} labels 틀 라벨의 이름(부르는 이름 · 비면 자리 글자)
 */
export function todayPair(signal0, labels, opts = {}) {
  /* ★두 사람 방(0364 DR · G4) — 방의 날 ≠ 기기 오늘이면 틀 라벨 = 「그날의 나」·「그날의 {name}」(frame · 이미 t 로 채운 글자).
     ★방 안 「상대의 오늘 보기 ›」(0364 §16 DR2 ②) — 호스트(앱)만 선다: 돌아올 주소 = 방 주소 · 상대 = 서버 get 값 · 후보까지(curiousInputOf).
     게스트 문서(join)는 앱 면이 없다 ⇒ noLink(없음이 정답 · OPEN-1 (142)). */
  const frame = opts.frame || null;
  const row = document.createElement('div');
  row.className = 'v2-couple__today';
  for (const side of PAIR_SIDES) {
    const card = document.createElement('div');
    card.className = 'v2-couple__today-card';
    card.setAttribute('data-side', side);
    const label = frame ? frame[side]
      : side === 'me' ? t('v2steps.myToday') : t('v2steps.theirToday').replace('{name}', labels.them);
    card.appendChild(line('v2-couple__today-label', label));
    card.appendChild(line('v2-couple__today-signal', signal0[side]));
    if (side === 'them' && !opts.noLink) {
      const a = document.createElement('a');
      a.className = 'v2-couple__today-link';
      a.setAttribute('href', COUPLE_CURIOUS_HASH);
      a.textContent = t('v2steps.curiousEnter');
      card.appendChild(a);
    }
    row.appendChild(card);
  }
  return row;
}

/**
 * ★이해 걸음 드러내기 상태 속성 — 옷(v2-couple.css)과 시험이 이 이름으로 읽는다.
 *   값 = idle(ⓐ 누르기 전) · busy(ⓑ 진행 중) · done(ⓒ 드러난 뒤) · 컴프 RC21-I 13d.
 */
export const REVEAL_ATTR = 'data-reveal';

/**
 * ★ⓑ 진행 중이 머무는 시간(ms) — 출처 **RC23-K 15d**(ⓑ「두 사람 운을 합치는 중이에요」 → ⓒ = 1200ms · reduced-motion 도 1200ms).
 *   (13d 는 세 상태의 그림만 그렸고 시간이 없었다 — 15d 가 그 칸을 채웠다 · 판 값 = 이 값 · 값 바꾼 것 0.)
 *   ★움직임이 아니라 **상태가 머무는 시간**이다 — reduced-motion 에서도 줄이지 않는다(차례 ⓐ → ⓑ → ⓒ 도 같다 · 움직임은 원래 0).
 *   ⛔이 값을 `matchMedia('(prefers-reduced-motion…)')` 로 가르지 않는다 — 잠금: web/v2CoupleReveal.test.js V8.
 */
export const REVEAL_DWELL_MS = 1200;

/** 걸음 넷을 얹는다 — ①만 보이고 나머지는 **다음** 으로 열린다(0278 §4 「가장 단순한 한 가지」). */
function renderSteps(host, rows, labels, onStep, todays, scene = { rolled: false, revealed: false, save: () => {} }, extra = {}) {
  /** 굴린 장면으로 바꾸는 손 — 버튼과 복원이 **같은 손**을 쓴다(장면이 두 벌로 갈라지지 않게). */
  let applyRolled = null;
  /** 드러낸 장면(ⓒ)으로 바꾸는 손 — ⓑ 끝과 복원이 **같은 손**을 쓴다. */
  let applyRevealed = null;
  /** 걸음 뒤 줄(배지 줄)이 지금 숨어야 하나 — 걸음이 숨었거나 이해 걸음이 아직 안 드러났으면 숨는다(13d ⓐⓑ 에 배지 줄 0). */
  const tailHidden = (s) => s.hidden || (s.hasAttribute(REVEAL_ATTR) && s.getAttribute(REVEAL_ATTR) !== 'done');
  /* ★레일 — 걸음 ① 을 열 때 한 번 · 「다음」 마다 다시(선 걸음 0 이면 total 0 = 레일 0). */
  onStep(1, rows.length);
  /** 걸음 → 그 걸음 **뒤에 붙는 줄**(카드 밖) — 걸음이 열릴 때 같이 연다. */
  const tails = new Map();
  /* 내일 예고 한 줄 — 마지막 걸음의 꼬리. 배지 줄과 같은 규칙으로 숨고 열린다. */
  const tomorrow = extra.tomorrow || null;
  let lastNode = null;
  const syncTomorrow = () => { if (tomorrow && lastNode) tomorrow.hidden = tailHidden(lastNode); };
  /** 걸음 → ⓒ 끝 공유 버튼(판 RC24-L 16b · 0352 §10-5 D4-3) — 배지 줄과 **같이** 숨고 같이 열린다 · ⓐⓑ 엔 DOM 0. */
  const shares = new Map();
  const nodes = rows.map((r) => {
    const s = document.createElement('div');
    s.className = `v2-step v2-step--${r.n}`;
    s.setAttribute(STEP_ATTR, String(r.n));
    s.setAttribute('data-couple-step', r.step);
    if (r.band) s.setAttribute('data-band', r.band);
    s.hidden = r.n !== 1;
    /* ★★걸음 ① 끌림 = **굴리기**(2026-10-02 · 판정 0332 §9-1 D3 · 정본 7e ④ → 컴프 RC21-I 13b).
       굴리기 전(7e ④): 두 카드 → 가름선 → 질문 → 주사위(마름모) → 「굴리기」. 라벨 · {attract} · 「다음」 숨음.
       굴린 뒤(13b): 주사위는 **멈춘 그림**으로 그 자리(눈 다섯) · 아래 라벨 「끌림」 + {attract} 한 줄 · 「굴리기」 → 「다음」 ·
       두 카드 · 질문은 자리를 지킨다. ⛔풀이 0 · 풀이 위 가름선 0(끌림에는 {interp} 가 안 선다 · 09장 §2-a 규약 5 꼬리).
       ★{attract} 는 이미 정해진 값이다(coupleStepTexts · 결정론) — 굴리기는 **여는 방식**이지 새 값이 아니다.
       ★★굴린 상태는 **저장한다**(2026-10-03 · 판정 0334 §2-3 G1 (A) · §3 B1 · 10장 §1 ⓑ·§3) — picks 와 같은 키 안 `tool.rolled` ·
       같은 날 다시 열면 굴린 장면 · 날이 바뀌면 굴리기 전 · 시드·캐시 키 무접촉. 잠금 web/v2CoupleRoll.test.js · web/v2CoupleRollRestore.test.js. */
    const rollGate = r.step === 'attract';
    if (rollGate) {
      if (!extra.result) s.appendChild(todayPair(todays(), labels, { frame: extra.frame || null, noLink: !!extra.noLink }));
      const rule = document.createElement('div');
      rule.className = 'v2-couple__today-rule';
      rule.setAttribute('aria-hidden', 'true');
      /* ★두 사람 방 · 자정 넘은 방(19h r1) — 날짜 칩 = 이 구분선 위 라벨(가운데 · 선 높이 1 그대로 · 머리 줄 아님 · G4).
         칩은 읽히는 글자라 선의 aria-hidden 을 걷는다(선 자체는 장식 — 칩 하나만 읽힌다). */
      if (extra.dayChip) {
        rule.removeAttribute('aria-hidden');
        rule.classList.add('v2-room__divider');
        const chip = document.createElement('span');
        chip.className = 'v2-room__day-chip';
        chip.setAttribute('data-role', 'dayChip');
        chip.textContent = extra.dayChip;
        rule.appendChild(chip);
      }
      s.appendChild(rule);
    }
    /* ★★걸음 ① 의 질문은 **고른 면**이 정한다(2026-09-23 · 7판 7e) — 고르는 자리가 걸음 ① **앞**에 섰다
       ⇒ 앞 회차의 표지(`coupleFace`)가 내려갔다. 고른 면 칩은 **머리 오른쪽**(7e ④ · `setHeadChip`)이다. */
    s.appendChild(line('t-h2 v2-step__q', r.q));
    /* ★★걸음 ④ 이해 = **드러내기 세 상태**(2026-10-06 · 판정 0334 §2-6 · §3 B2 · 컴프 RC21-I 13d ⓐⓑⓒ).
       ⓐ 질문 · 구(오늘 면 수정구 부품 · 장밋빛) · 「구를 만지기」(v2steps.actCrystal = 오늘 면 수정구 손과 같은 키) — ⛔안내 글자 0.
       ⓑ 구 = 고리 둘 · 받침 아래 「두 사람 운을 합치는 중이에요」(v2steps.mergeProgress) · 버튼은 그 자리에 잠긴다.
       ⓒ 멈춘 구(112) + 지금 있는 것(D4 615534a 차례 · 8f 배지 줄 그대로) · 버튼 0 · 진행 글자 0.
       ★결과 글자는 ⓐ 부터 DOM 에 **이미 있다**(숨음) — 드러내기는 여는 방식이지 새 값이 아니다(10장 §1 ⓑ · 엔진·시드·팩 무접촉).
       ★드러낸 장면은 **같은 키 안 tool.revealed**(B1 과 같은 저장 · 같은 날 다시 열면 바로 ⓒ · 날이 바뀌면 ⓐ).
       ⛔구 안 글자 0(장 09 §2-e). 잠금 web/v2CoupleReveal.test.js. */
    const revealGate = r.step === 'understand';
    let orb = null;
    let reveal = null;
    let progress = null;
    if (revealGate) {
      reveal = document.createElement('div');
      reveal.className = 'v2-couple__reveal';
      orb = coupleCrystalShape('idle');
      reveal.appendChild(orb);
      progress = line('t-caption v2-step__progress', t('v2steps.mergeProgress'));
      progress.setAttribute('role', 'status');
      progress.hidden = true;
      reveal.appendChild(progress);
      s.appendChild(reveal);
    }
    let die = null;
    let roll = null;
    let diceHint = null;
    if (rollGate) {
      die = coupleDiceShape('idle');
      s.appendChild(die);
      diceHint = line('v2-step__dice-hint', t('v2steps.coupleDiceHint'));
      s.appendChild(diceHint);
      roll = document.createElement('button');
      roll.type = 'button';
      roll.className = 'btn btn--primary v2-step__act v2-step__act--dice';
      roll.textContent = t('v2steps.coupleDice');
      s.appendChild(roll);
    }
    /* ★긴장·흐름은 카드 자리다(09장 §1 · 위치 `aToB`·`bToA`) — 08장이 `pair-2` 시드를 박아 섰다.
       ★★두 틀(12a · 0328 §15-1 3) — 앞 판은 자리·이름·역방향 알약이 걸음 카드에 맨몸으로 쌓였다(0328 §2 S3).
       ★★자리 = 질문 **바로 뒤 · 흰 카드 틀 앞**(2026-10-07 · 판정 0334 §2-4 · §3 B5 · 컴프 RC21-I 13a ② · 13c ③) —
       앞 판은 {interp} 뒤(카드 틀이 없던 판)였다. 잠금 web/v2CoupleWhiteCard.test.js W2. */
    if (r.card) s.appendChild(cardPair(r.step, r.card, labels));
    /* ★★흰 카드 틀(2026-10-07 · 판정 0334 §2-4 · §3 B5 · 컴프 RC21-I 13b ① · 13a ② · 13c ③ · 13d ⓒ ④) —
       라벨 → 본문 → ({story}) → 풀이 라벨 → {interp} 를 **한 카드**가 든다(흰 · 1px line-subtle · 반경 24 · 안쪽 space-card-s 18/20 ·
       사이 gap-12). ① 은 라벨 + {attract} 만(풀이 0). 옷 = v2-couple.css `.v2-couple__card`. 잠금 web/v2CoupleWhiteCard.test.js. */
    const card = document.createElement('div');
    card.className = 'v2-couple__card';
    /* ★★두 짝 라벨(0332 §9-1 D2 · 13a · 13c · 13d) — 걸음 라벨은 본문 **바로 앞** · 풀이 라벨은 {interp} **바로 앞**.
       글자는 i18n 키뿐(STEP_LABEL_KEY · v2steps.interpLabel) · 점·가름선·사이는 옷(v2-couple.css). */
    const stepLabel = STEP_LABEL_KEY[r.step] ? line('t-caption v2-step__step-label', t(STEP_LABEL_KEY[r.step])) : null;
    if (stepLabel) card.appendChild(stepLabel);
    const bodyLine = line('t-body v2-step__body', r.body);
    card.appendChild(bodyLine);
    s.appendChild(card);
    if (rollGate) {
      card.hidden = true;                                      // ★굴리기 전(7e ④)엔 카드 틀째 없다
      if (stepLabel) stepLabel.hidden = true;
      bodyLine.hidden = true;
      s.setAttribute('data-rolled', '0');
      let keyedRoll = false;   // the dice button had focus when pressed; it is hidden afterwards
      applyRolled = () => {
        const acted = coupleDiceShape('acted');
        if (typeof s.replaceChild === 'function') {           // 최소 DOM 대역(0278-walk)에는 없다 — 그 판은 흐름만 잰다
          s.replaceChild(acted, die);
          die = acted;
        }
        card.hidden = false;
        if (stepLabel) stepLabel.hidden = false;
        bodyLine.hidden = false;
        roll.hidden = true;
        diceHint.hidden = true;
        s.setAttribute('data-rolled', '1');
        const nx = s.querySelector(':scope > .v2-step__next');
        if (nx) nx.hidden = false;
        if (keyedRoll) { focusStepHeading(card); card.scrollIntoView?.({ block: 'nearest' }); }
      };
      roll.addEventListener('click', () => {
        keyedRoll = typeof document !== 'undefined' && document.activeElement === roll;
        unlockSound();
        const rolledLive = () => { applyRolled(); if (s.isConnected !== false) effect(SOUND_HZ.die); };   // 복원은 소리 0
        if (flag('v2Art')) {
          // 저장은 누른 때에 한다 — 연출 중 새로고침·이탈에도 장면이 남고, 늦은 저장이 다른 탭 기록을 덮지 않는다.
          scene.save({rolled:true}); v2ArtRun(roll,die,'dice',rolledLive); return;
        }
        rolledLive();
        scene.save({ rolled: true });                          // ★ⓑ 장면을 남긴다(같은 키 안 · 0334 §3 B1)
      });
    }
    /* ★★{story} 자리 = 이해 칸 안 · {understand} **바로 뒤** · 새 라벨 0(2026-10-02 · 판정 0332 §9-1 D4 · §9 네 자리 결정 2 ·
       컴프 RC21-I 13d ⓒ r2 · 09장 §1 「이해 = 넷의 합류 → {understand} · {story}」 = 한 칸의 한 몸).
       앞 판은 {interp} 뒤였다 — 풀이는 ②③④ 두 짝 꼴대로 **카드 마지막**에 남는다. 잠금: web/v2CoupleRevealLayout.test.js R1. */
    if (r.story) card.appendChild(line('t-body v2-step__story', r.story));
    /* ⛔끌림에는 신호·해석이 **없다**(09장 §2-a 규약 5 꼬리) — 표지도 안 단다(임시가 아니라 규칙이다). */
    /* ★★{signal} 렌더 안 함(2026-10-01 · 0329 §3 B8 · 0328 §5-B 3) → **값 계산 자체를 걷었다**(2026-10-01 ·
       0332 §3 B3) — 층 표(`.Lumi_doc/gap-evidence/0329-couple-layer-table.md`)가 3/3 걸음에서 {signal} 과
       {interp} 가 **같은 밴드 필드**를 읽는다는 전제를 확인해 09장 §2 49행이 궁합 ②③④ 의 {signal} 을
       예산에서 뺐다(85 → 70). `coupleStepTexts` 의 `signal` 필드·팩 키 `step.signal-interp.13~27`
       둘 다 이 커밋에서 걷혔다(0288 꼴 보존 — `.Lumi_doc/retired/0288-step-keys.json`). {interp} 만 선다. */
    if (r.interp) card.appendChild(line('t-caption v2-step__interp-label', t('v2steps.interpLabel')));
    if (r.interp) card.appendChild(line('t-body v2-step__interp', r.interp));
    if (revealGate && extra.result) {
      s.setAttribute('data-pair-result', 'true');
      fillPairResult(card, extra.result, rows, labels, { art: extra.face === 'friend' || extra.face === 'lover' });
      if (extra.openCalendar) {
        const entry = meetCalendarApi.meetCalendarEntry(extra.result.relation.flowStep, extra.openCalendar);
        if (entry) card.appendChild(entry);
      }
    }
    if (revealGate) {
      /* ★「구를 만지기」 — 13d ⓐ 버튼 자리(구 아래 · 걸음 맨 끝).
         결과 글자(라벨 · {understand} · {story} · 풀이 · {interp})는 ⓒ 까지 **옷이 숨긴다**(v2-couple.css 의 data-reveal 규칙 ·
         ⓐⓑ = display none) — 노드는 ⓐ 부터 그대로 있다(같은 글자 · 같은 차례 · D4 잠금의 앵커 줄 무변경). */
      const touch = document.createElement('button');
      touch.type = 'button';
      touch.className = 'btn btn--primary v2-step__act';
      touch.textContent = t(ACTION_LABEL_KEY.crystal);
      s.appendChild(touch);
      s.setAttribute(REVEAL_ATTR, 'idle');
      const swapOrb = (variant) => {
        const next = coupleCrystalShape(variant);
        if (typeof reveal.replaceChild === 'function') {      // 최소 DOM 대역(0278-walk)에는 없다 — 그 판은 흐름만 잰다
          reveal.replaceChild(next, orb);
          orb = next;
        }
      };
      applyRevealed = () => {
        if (s.getAttribute(REVEAL_ATTR) === 'busy' && s.isConnected !== false) playSound('result'); // a press only, never a restored result
        swapOrb('acted');
        progress.hidden = true;
        touch.hidden = true;
        touch.disabled = false;
        s.setAttribute(REVEAL_ATTR, 'done');
        if (tails.has(s)) tails.get(s).hidden = tailHidden(s);
        syncTomorrow();
        /* ★★공유 버튼 — ⓒ 에서만 짓는다(「나의 오늘」 배지 줄 **다음 형제** · 판 16b) · 플래그 꺼지면 DOM 0.
           넘기는 것 = 이 칸이 이미 보인 {story} 한 문장 + 이 면이 그린 날 — 상대 · 면 · {understand} · 풀이 · 배지는 안 넘긴다. */
        if (!shares.has(s) && r.story) {
          const btn = v2ShareButton('couple', r.story, scene.date);
          if (btn) {
            const after = tails.get(s) || s;
            host.insertBefore(btn, after.nextSibling);
            btn.hidden = tailHidden(s);
            shares.set(s, btn);
          }
        }
      };
      touch.addEventListener('click', () => {
        if (s.getAttribute(REVEAL_ATTR) !== 'idle') return;   // ⛔ⓑ·ⓒ 에서 두 번 안 탄다
        swapOrb('busy');
        progress.hidden = false;
        touch.disabled = true;                                  // ★ⓑ 버튼은 그 자리에 잠긴다(13d ⓑ)
        s.setAttribute(REVEAL_ATTR, 'busy');
        scene.save({ revealed: true });                         // ★드러낸 장면을 남긴다(같은 키 안 · 0334 §3 B2)
        if (flag('v2Art')) v2ArtRun(orb,orb,'crystal',()=>{},{duration:REVEAL_DWELL_MS});
        setTimeout(applyRevealed, REVEAL_DWELL_MS);
      });
    }
    host.appendChild(s);
    if (r.n === rows.length) lastNode = s;
    /* ★★이해 걸음 뒤의 배지 `{score}` — **A(나)의 오늘 favor**(09장 §2 48행 · `0286` §1-ⓕ).
       ⇒ 앞 회차의 표지(`coupleScore`)가 내려갔다. ⛔숫자 0 — 밴드 낱말뿐이다(헌법 제8조).
       ★★틀 라벨 「나의 오늘」이 앞에 선다(`0309 §3-5`·§8-1 · 컴프 8f = C4 ④ 틀 + 배지 줄) — 라벨이 없으면
       두 사람 이야기 바로 밑에서 **관계 판정으로 읽혔다**. ⇒ 줄은 걸음 카드 **밖**(8f 배치 · 판정 문장과 안 섞인다).
       ⛔글자는 7e ④·7f 에 이미 있는 `v2steps.myToday` 하나뿐(새 글자 0) · 걸음과 **같이** 숨고 같이 열린다. */
    if (r.score && !extra.result) {
      const row = document.createElement('div');
      row.className = 'v2-step__score-row';
      /* ★두 사람 방 · 자정 넘은 방(G4) — 배지는 방의 날의 나다 ⇒ 「나의 오늘」 대신 「그날의 나」(frame.me · 거짓 라벨 0). */
      row.appendChild(line('t-caption v2-step__badge-frame v2-step__score-frame', extra.frame ? extra.frame.me : t('v2steps.myToday')));
      row.appendChild(line('v2-step__score', r.score));
      row.hidden = tailHidden(s);
      host.appendChild(row);
      tails.set(s, row);
    }
    return s;
  });

  /* 내일 예고 — 걸음 · 배지 줄 뒤 맨 끝(공유 버튼은 나중에 이 줄 앞에 끼워진다). */
  if (tomorrow && nodes.length) host.appendChild(tomorrow);
  syncTomorrow();

  /* ★12-M(판 RC34-X 24b~24d) — 카드가 **처음 서는** 걸음(보통 ② 긴장)의 입구에 공개 문을 입힌다. 공개 문이 없으면 이 블록은 0(바이트 동일).
     enter 는 그 걸음이 보이는 순간 한 번 — 앞 걸음 「다음」 이 부른다(첫 걸음이면 바로). */
  let revealIdx = -1;
  let revealEnter = null;
  /* ★걸음 넘김 — 컴프 글자가 없어서 표지를 단 버튼 하나다(`coupleChrome`). */
  nodes.forEach((s, i) => {
    if (i === nodes.length - 1) return;
    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'btn btn--primary v2-step__next';
    next.textContent = t('v2steps.next');           // ★7판 7e 「다음」 — 표지가 내려갔다
    if (s.getAttribute('data-rolled') === '0') next.hidden = true;   // ★걸음 ① 은 굴린 뒤에 「다음」(13b)
    next.addEventListener('click', () => {
      s.hidden = true;
      if (tails.has(s)) tails.get(s).hidden = true;
      if (shares.has(s)) shares.get(s).hidden = true;
      nodes[i + 1].hidden = false;
      if (flag('v2Art') && !(extra.reveal && extra.reveal.gate)) v2ArtRun(nodes[i+1],nodes[i+1],'fade');
      if (tails.has(nodes[i + 1])) tails.get(nodes[i + 1]).hidden = tailHidden(nodes[i + 1]);
      if (shares.has(nodes[i + 1])) shares.get(nodes[i + 1]).hidden = tailHidden(nodes[i + 1]);
      next.hidden = true;
      if (revealEnter && i + 1 === revealIdx) revealEnter();   // ★12-M — 카드가 처음 서는 걸음이 보이는 순간
      syncTomorrow();
      onStep(i + 2, nodes.length);
      focusStepHeading(nodes[i + 1].querySelector('.v2-step__q'));
      nodes[i + 1].querySelector('.v2-step__q')?.scrollIntoView?.({ block: 'nearest' });
    });
    s.appendChild(next);
  });
  /* ★12-M — 「다음」 버튼이 붙은 **뒤**에 입힌다(공개 전 「다음」 을 숨겨야 한다). 카드가 처음 서는 걸음이 첫 걸음이면 바로 입구다. */
  if (extra.reveal && extra.reveal.gate) {
    revealIdx = rows.findIndex((r) => r.card);
    if (revealIdx >= 0) {
      revealEnter = mountRevealStep(nodes[revealIdx], extra.reveal.gate, { themName: extra.reveal.themName }).enter;
      if (revealIdx === 0) revealEnter();
    }
  }
  /* ★복원 — 「다음」이 붙은 **뒤**에 같은 손을 누른다(멈춘 눈 · 「끌림」 · {attract} · 「다음」 · 「굴리기」 0).
     ⛔버튼을 누르지 않는다(저장을 다시 쓰지 않는다) · 움직임 0(멈춘 그림을 바로 앉힌다). */
  if (scene.rolled && applyRolled) applyRolled();
  /* ★드러낸 장면 복원 — 같은 손(멈춘 구 · 결과 글자 · 배지 줄 · 버튼 0 · 진행 글자 0) · ⛔ⓑ 를 안 지난다 · 저장을 다시 쓰지 않는다. */
  if (scene.revealed && applyRevealed) applyRevealed();
  if (extra.entryReady) showCoupleEntryResult(nodes, { tails, shares, tailHidden, syncTomorrow, onStep });
}
