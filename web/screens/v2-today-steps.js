import { datePaging, mountDatePaging, renderDateReading } from '../datePaging.js';
import { mountTodayEntry } from '../todayEntry.js';
import { mountTodayTalk } from './v2-today-talk.js';
import { flag, V2_ART_ANIMALS, v2ArtImage, v2ArtRun, v2ArtFold } from '../flags.js';
// 걸음 B — 오늘 면의 걸음 ① + ②(컴프 4a · 4b~4d) · 판정 0275 ■2
//
// ★#/v2/today 와 #/today 둘 다 이 화면이다 — #/today 는 web/todayShell.js 가 가른다(판정 0321 §4):
//   무상황·심심 + 내 생일 = 이 화면 · 회사 3b(?s=work)·그 밖 ?s=·생일 없음 = v1.
//
// ★문구는 기존 v2 팩과 fortune 팩 값이다. 고정 라벨은 모두 t()를 거친다.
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
//
// ★★임시 셋이 내려갔다(2026-09-23 · 판정 0293 · 7판 7b·7c·7d 글자가 도장을 받았다):
//   signalLabel  — 신호 라벨이 층을 말한다: 오늘의 결 · 이번 달의 결 · 올해의 결 · 큰 흐름의 결.
//   pendulumFrame — 배지가 영어를 버리고 틀을 얻었다: 틀 오늘의 결 · 배지 순조로운 쪽 / 살필 쪽.
//     ⚠️★남은 절반은 팩이다 — q_pend 글자(예/아니오를 품은 물음)는 생성물이라 손으로 못 고친다.
//       그 자리는 보고 0294 감독자리로 올린다(09장 2-e 가 새 글자를 정했다).
//   crystalFrame — 겉/속 두 줄이 섰다: 겉 오늘의 결 / 속 그 층의 결 · 구 안은 글자 0.
//   ⇒ 글자는 전부 i18n v2steps 에 있고, 그 값이 컴프 7h 와 같은지는 web/v2CompGlyphs.test.js 가 문다.

import { t, getLanguage } from '../i18nClient.js';
import { dressTodayEntryHead } from '../todayEntry.js';
import { tomorrowNoteFor } from '../discoveryBlocks.js';
import { loadV2Pack, loadTomorrowPack } from '../v2Pack.js';
import { readPlan } from '../planStore.js';
import { pendulumTilt } from '../../engine/plan.js';
import { judgeToday } from '../../engine/judge.js';
import { generateDaily } from '../../engine/fortune.js';
import { toBand } from '../../engine/score.js';
import { zodiacIndex } from '../../engine/zodiac.js';
import { elementOf } from '../../engine/element.js';
import { loadFortunePack } from '../contentClient.js';
import { Mascot } from '../ui/mascot.js';
import { sectionIcon } from '../ui/sectionIcon.js';
import { deckOrder } from '../../engine/tarot2/spread.js';
/* ★진행도(ⓒ)는 **장이 적어 둔 칸**이다(10장 §1 표: 「걸음 ②까지 봤다」 = 화면 상태 · `actionState` 만 ·
   §3: 「그날 · **장면 복원용**」) ⇒ ⛔새 저장 자리를 짓는 것이 아니라 **있는 칸을 채우는 일**이다. */
import { setScene, readAction, appendTodayPick } from '../actionStore.js';
import { CARD_COPY_KEYS } from '../rc41CopyKeys.js';
import { selectionView, readingView, cardImage, rc41Text, RC41_POSITION_KEYS } from '../rc41Cards.js';
import { bindToolGesture, diceShape, diceFaceSequence } from '../rc41Tool.js';
import { stampOf } from '../selfStamp.js';
/* ★옷은 **v2 면에서만** 읽힌다 — ⛔`index.html` 에 심으면 v1 도 받는다(`0303 §6` v1 무접촉). */
import { ensureV2Styles, stepBar } from './v2-skeleton-bits.js';
/* ★부품 그림 — 컴프 마크업 그대로(`0305 §2` 2) · **글자 0** 이라 지문이 안 움직인다. */
import { toolShape } from './v2-shapes.js';
import {
  stepKeysFor, INTERP_STEP2_BY_BAND, FLOW_BY_BRANCH, REVEALED, PILLAR_KEYS, ACTION_LABEL_KEY,
  POSITION_KEYS, cardNameKey, FINAL_BY_AGREE_BAND, SIGNAL_STEP4_BY_AGREE, INTERP_STEP4_BY_AGREE, Q3_TODAY,
  INTERP_STEP1_BY_STRENGTH, PRECISION_BIRTHTIME, PRECISION_LEAP,
} from '../v2StepKeys.js';
import { pillarName, PACK as GANJI_PACK } from '../v2Ganji.js';
import { v2ShareButton } from './v2-share-button.js';
import { todayShareSentence } from '../v2Share.js';
import { v2CalendarButton } from '../v2Calendar.js';
import { v2RevisitCard, v2RevisitMark } from './v2-revisit-card.js';

/** 음력 칸 — 라우트가 `v2PersonOf` 로 실은 것만 `judgeToday` 로 넘긴다(`engine/plan.js planFor` 와 같은 칸 · 11장 §2 input 행). */
const LUNAR_KEYS = Object.freeze(['calendar', 'leapMonth', 'lunarDate', 'birthCandidates']);
const DICE_ANIMAL_KEYS = Object.freeze([
  'v2steps.rc41.animal.0','v2steps.rc41.animal.1','v2steps.rc41.animal.2','v2steps.rc41.animal.3',
  'v2steps.rc41.animal.4','v2steps.rc41.animal.5','v2steps.rc41.animal.6','v2steps.rc41.animal.7',
  'v2steps.rc41.animal.8','v2steps.rc41.animal.9','v2steps.rc41.animal.10','v2steps.rc41.animal.11',
]);
function diceAnimal(branch) {
  if (!Number.isInteger(branch) || branch < 0 || branch > 11) throw new TypeError('RC41: branch must be 0..11');
  return t(DICE_ANIMAL_KEYS[branch]);
}
const TOOL_TITLE_KEYS = Object.freeze({
  pendulum: 'v2steps.rc41.tool.pendulum', crystal: 'v2steps.rc41.tool.crystal', almanac: 'v2steps.rc41.tool.almanac',
});
const TOOL_ACTION_KEYS = Object.freeze({
  pendulum: 'v2steps.rc41.toolAction.pendulum', crystal: 'v2steps.rc41.toolAction.crystal', almanac: 'v2steps.rc41.toolAction.almanac',
});

/** 사람 → `judgeToday` 입력 — 양력 사용자는 옛 `{birth, hour, when}` 그대로(음력 칸이 없다). */
function judgeInput(person, when) {
  const input = { birth: person.birth, hour: person.hour, when };
  for (const k of LUNAR_KEYS) if (person[k] !== undefined) input[k] = person[k];
  return input;
}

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
    /* ★걸음 ③ = {q3}(today · 09장 §3) — 도구와 무관하다. */
    step3: { q: pick(Q3_TODAY) },
  };
}

/**
 * ★★걸음 ① 풀이 — `{interp}` · 오늘 ① 은 **strength** 로 갈린다(09장 §2 46행 「오늘 ①4」 · `0311 §5` 2-a).
 * 컴프 `4a` 머리 요약 줄 「걸음 1 · `{q1}` · `{interp}`」 의 값이다. ⛔DOM 없음 · ⛔모르는 갈래는 던진다.
 */
export function stepOneInterp(pack, trace) {
  const band = trace && trace.judgment && trace.judgment.strength ? trace.judgment.strength.band : undefined;
  const key = INTERP_STEP1_BY_STRENGTH[band];
  if (!key) throw new Error(`v2-today-steps: no step-1 interp for strength '${band}'`);
  const v = pack[key];
  if (typeof v !== 'string') throw new Error(`v2-today-steps: pack key missing '${key}'`);
  return v;
}

/** 「걸음 n」 — 요약 줄 라벨(컴프 `4a`·`4b` ④ · i18n `v2steps.stepName`). ⛔숫자만 갈아 끼운다. */
export function stepNameText(n) {
  return t('v2steps.stepName').replace('{n}', String(n));
}

/**
 * 도구 이름(요약 줄 조각 · 09장 §3 154행 · 판정 `0313 §2` D6) — ⛔모르는 도구는 던진다(키 노출로 때우지 않는다).
 * @param {string} instrument plan.instrument.id
 */
export function instrumentNameText(instrument) {
  const key = INSTRUMENT_NAME_KEY[instrument];
  /* ⛔모르는 **도구**면 던진다. 사전이 비어 키가 되돌아오는 것(`t()` 최후 폴백 · 최소 DOM 판 `0278-walk`)은
     화면의 다른 `t()` 와 같이 둔다 — 첫 판은 그것까지 던져 i18n 없는 흐름 걷기(W2·W3)를 멈췄다. */
  if (!key) throw new Error(`v2-today-steps: unknown instrument name '${instrument}'`);
  return t(key);
}
/* ⛔키를 문자열 틀로 조립하지 않는다 — contract 의 정적 사용처 스캔이 못 본다(`unused` 로 뜬다 · ACTION_LABEL_KEY 와 같은 꼴). */
const INSTRUMENT_NAME_KEY = Object.freeze({
  dice: 'v2steps.instrumentName.dice', pendulum: 'v2steps.instrumentName.pendulum',
  crystal: 'v2steps.instrumentName.crystal', almanac: 'v2steps.instrumentName.almanac',
});

/** ★요약 줄 값 — 조각을 「 · 」로 잇는다(컴프 `4a` 「{q1} · {interp}」 · `4c` ④ 「{instrument} · {revealed} · {interp}」). */
export function summaryText(parts) {
  return parts.filter((p) => typeof p === 'string' && p).join('\n');
}

/**
 * ★걸음 머리 카드 — **알약 한 덩어리**(컴프 4b·5a 의 한 줄 · 0309 §3 2).
 * 조각을 한 상자에 담는다 — 형제로 흩으면 바탕이 조각마다 갈려 두 동강으로 보인다.
 */
function headCard(...parts) {
  const h = document.createElement('div');
  h.className = 'v2-step__head';
  for (const p of parts) h.appendChild(p);
  return h;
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
export function stepTwoReaction(pack, trace, instrument, ganjiPack = null) {
  const pick = (key) => {
    const v = pack[key];
    if (typeof v !== 'string') throw new Error(`v2-today-steps: pack key missing '${key}'`);
    return v;
  };
  /* ★★favor null = 「모른다」라는 값(2026-09-29 · `0315 §12-3` · 헌법 제3조 · 09장 §2 규약 7) — 그 날의 도구는 만세력 하나다.
     ⛔비슷한 밴드로 채우지 않는다 — 장이 null 칸을 열었다(`0317 §5 A` · `{interp}` 오늘 ② (uncertain × null) 1)
     ⇒ `INTERP_STEP2_BY_BAND.null` 을 읽는다(「모른다」를 말하는 글자 · 밴드는 null 그대로).
     ⛔만세력 밖의 도구가 이 날에 서면 후보표 결함이다 — 운다. */
  const favor = trace.today.favor;
  if (!favor && instrument !== 'almanac') {
    throw new Error(`v2-today-steps: favor is null but '${instrument}' stands (0315 §12-3: only almanac)`);
  }
  const band = favor ? favor.band : null;
  const interpKey = favor ? INTERP_STEP2_BY_BAND[band] : INTERP_STEP2_BY_BAND.null;
  if (!interpKey) throw new Error(`v2-today-steps: no interp for band '${band}'`);
  const interp = pick(interpKey);
  const out = { instrument, band, interp, badge: null, signal: null, pillars: null };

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
    /* ★★09장 §3(2026-09-21 · `0280` 이 빈칸을 채웠다): 반대 부호 층 가운데
       **`favor` 절대값이 큰 쪽** · 같으면 **`daeun`**(더 긴 흐름이 「숨은」 쪽).
       ⛔0 이면 **후보표 결함**이라 지어내지 말고 운다. 난수 0 · 같은 날 같은 층. */
    if (opp.length === 0) {
      throw new Error('v2-today-steps: crystal stands but no opposing layer (09 §3 candidate-table defect)');
    }
    const chosen = opp.reduce((best, l) => {
      const a = Math.abs(l.favor.value);
      const b = Math.abs(best.favor.value);
      if (a !== b) return a > b ? l : best;
      return l.layer === 'daeun' ? l : best;             // 같으면 daeun
    });
    const sign = Math.sign(chosen.favor.value) > 0 ? '+' : '-';
    out.signal = pick(REVEALED[chosen.layer][sign]);
    out.revealedLayer = chosen.layer;
    return out;
  }
  if (instrument === 'almanac') {
    const p = trace.calendar.pillars || {};
    out.pillars = {
      /* ★★빠진 기둥 = 시주 빈 자리와 **같은 상태**(판정 `0360` §9 D-4 · 11장 §2-b) — 윤달 「몰라요」 두 후보에서
         하나로 안 정해지는 기둥은 트레이스에 **키가 없다**(일주는 늘 · 대개 월주도). ⛔라벨만 세우지 않는다 · ⛔한 후보로 채우지 않는다.
         양력 사용자는 셋 다 늘 있어 옛 꼴 그대로다. */
      year: p.year ? pick(PILLAR_KEYS.y) : null, month: p.month ? pick(PILLAR_KEYS.m) : null, day: p.day ? pick(PILLAR_KEYS.d) : null,
      /* ⚠️시주는 **없을 수 있다** — 없으면 키 자체가 없다(judge.js: 빈 칸을 안 채운다).
         컴프 4d: 「時柱를 모르면 그 칸만 빈 자리로 남고 나머지 세 기둥은 그대로 나옵니다 — 잠기지 않습니다」. */
      hour: p.hour ? pick(PILLAR_KEYS.h) : null,
    };
    /* ★★**라벨 ↔ 값 짝**(2026-09-28 · `0311 §5` 2-e · T5) — 앞 판은 기둥 **라벨만** 세웠고 간지 값이 0 이었다.
       09장 §2 44행: `{pillar_*}` = `calendar.pillars.*` **사실** · 팩 칸은 「기둥 라벨 고정」 ⇒ 값은 트레이스에서 온다.
       ★간지 이름은 04장 표기(한글 두 자 · `v2Ganji.pillarName`) — ⛔여기서 글자를 만들지 않는다.
       ⛔간지 팩이 없으면 값을 **지어내지 않는다** — 값 칸을 null 로 두고 화면이 그 사실로 멈춘다. */
    if (ganjiPack) {
      out.pillarValues = {
        year: p.year ? pillarName(ganjiPack, p.year) : null,
        month: p.month ? pillarName(ganjiPack, p.month) : null,
        day: p.day ? pillarName(ganjiPack, p.day) : null,
        hour: p.hour ? pillarName(ganjiPack, p.hour) : null,
      };
    }
    /* 時柱 없으면 빈 자리 + `{precisionNote}`(09장 §2 44행 · 컴프 4d ③). */
    /* ★윤달 「몰라요」(입력에 두 후보) = `.3` 먼저 · 시주도 없으면 `.1` 이 뒤에(D-5). 양력 = `.1` 하나(옛 꼴). */
    const notes = [];
    if (Array.isArray(trace.input && trace.input.birthCandidates)) notes.push(pick(PRECISION_LEAP));
    if (!p.hour) notes.push(pick(PRECISION_BIRTHTIME));
    if (notes.length) {
      out.precisionNote = notes[0];
      out.precisionNotes = notes;
    }
    return out;
  }
  throw new TypeError(`v2-today-steps: unknown instrument '${instrument}'`);
}

/** 걸음 ③ 스프레드 — 오늘 면은 셋(08장 §2). */
export const SPREAD = 'today-3';

/**
 * 자리 셋에 앉는 카드 셋 — ★**엔진이 늘어놓은 덱**의 앞 셋(⛔겹치지 않는다).
 *
 * ★★**임시가 내려갔다**(2026-09-21 · `0282` §1-ⓐ) — 앞 판은 `dayIndex` 회전만 쓰는
 *   `skeletonDeckOrder` 라는 **임시**였다(장엔 규칙이 있는데 엔진에 함수가 없었다).
 *   이제 `engine/tarot2/spread.js` 의 `deckOrder(personId, when)` 가 정본이다 —
 *   시드 = **사람 id + dayIndex** · 난수 0 · ⛔판단 값을 **안 본다**(08장 못 ①).
 *
 * ⚠️★그래도 **사용자가 고르는 것은 자리**다 — 자리→카드 매핑은 이 배치가 정한다.
 *   정·역은 `isReversed` 가 **고른 뒤에** 낸다(08장 §3).
 */
export function pickThree(person, when) {
  return deckOrder(personIdOf(person), when).slice(0, 3);
}

/** 덱 시드에 들어갈 사람 id — ⛔생일을 **글자 그대로** 쓰지 않는다(시드 입력일 뿐 노출 0). */
function personIdOf(person) {
  return `p:${person.birth}`;
}

/**
 * ★걸음 ③ **타로** — 고른 카드 셋의 글자(0280 §2 · 컴프 보드 04).
 *
 * ⛔카드를 **여기서 고르지 않는다** — 고르는 것은 사용자이고(액션 ⓐ · 10장 §1),
 *   정·역은 **규칙이 정한다**(08장 §3 · `drawSpread`). 이 함수는 **트레이스를 글자로 옮길 뿐**이다.
 * ⚠️카드 이름은 `step.json` 이 아니라 **`tarot.json`** 에 있다(`tarot.<id>.display.name`).
 */
export function stepThreeTexts(stepPack, tarotPack, trace) {
  if (!trace.tarot) throw new Error('v2-today-steps: step 3 needs picks (10 §1 action ⓐ)');
  return trace.tarot.positions.map((p) => {
    const posKey = POSITION_KEYS[p.id];
    if (!posKey) throw new Error(`v2-today-steps: unknown tarot position '${p.id}'`);
    const nameKey = cardNameKey(p.card.id);
    const name = tarotPack[nameKey];
    const position = stepPack[posKey];
    if (typeof name !== 'string') throw new Error(`v2-today-steps: pack key missing '${nameKey}'`);
    if (typeof position !== 'string') throw new Error(`v2-today-steps: pack key missing '${posKey}'`);
    /* ★★카드 뜻 = 트레이스가 든 키(`positions[].meaningKey` · 09장 §2 46행 · 판정 `0313 §2` D5).
       ⛔화면이 키를 고르지 않는다 · ⛔`display.head` 로 갈음하지 않는다(08장 57행 「display 는 뜻이 아니다」). */
    const meaning = tarotPack[p.meaningKey];
    if (typeof meaning !== 'string' || !meaning) throw new Error(`v2-today-steps: pack key missing '${p.meaningKey}'`);
    return { id: p.id, position, cardName: name, reversed: !!p.reversed, meaning };
  });
}

/**
 * ★걸음 ④ **결론** — 한 문장 + 반응 카드(신호 · 풀이)(컴프 8b · 0309 §9-4 c).
 *
 * `{final}` 은 **(agree × band)**, 반응 카드 `{signal}`·`{interp}` 는 **agree** 로 갈린다(09장 §2 46행 · 오늘 ④ 3 갈래).
 * ⚠️`agree` 는 `today` + `tarot` 의 **합류**(제6조 · 08장 §7)이고 엔진이 이미 냈다 — ⛔여기서 안 만든다.
 * ★★배지 `{score}` 는 **내렸다**(2026-09-28) — 09장 §2 의 `{score}` 면은 **couple** 이고 컴프 8b 는 점수 0 이다.
 *   앞 판은 여기서 favor 밴드 배지를 그렸다(0280). 궁합의 `{score}`(나의 오늘) 는 그대로다.
 */
export function stepFourTexts(stepPack, trace) {
  const favor = trace.today.favor;
  const agree = trace.final.agree;
  const byAgree = FINAL_BY_AGREE_BAND[agree];
  if (!byAgree) throw new Error(`v2-today-steps: unknown agree '${agree}'`);
  const pick = (key) => {
    const v = stepPack[key];
    if (typeof v !== 'string') throw new Error(`v2-today-steps: pack key missing '${key}'`);
    return v;
  };
  /* ★★favor null(2026-09-29 · `0315 §12-3`) — mergeFinal 은 `agree:'open'` 을 낸다. 반응 카드(agree 로 갈린다)는 선다.
     ★장이 null 칸을 열었다(`0317 §5 A` · `{final}` (open × null) 1) ⇒ `FINAL_BY_AGREE_BAND.open.null` — 비슷한 밴드로 채우지 않는다. */
  if (!favor) {
    if (agree !== 'open') throw new Error(`v2-today-steps: favor is null but agree is '${agree}' (mergeFinal gives open)`);
    const nullKey = byAgree.null;
    if (!nullKey) throw new Error('v2-today-steps: no {final} for open x null (09 §2 0317)');
    return {
      agree, band: null, final: pick(nullKey),
      signal: pick(SIGNAL_STEP4_BY_AGREE[agree]), interp: pick(INTERP_STEP4_BY_AGREE[agree]),
    };
  }
  const band = favor.band;
  const finalKey = byAgree[band];
  if (!finalKey) {
    /* ★`align|cross × neutral` 은 09장 §2 가 「구조적 불가」로 적은 칸이다 — 오면 그게 발견이다. */
    throw new Error(`v2-today-steps: no {final} for ${agree} x ${band} (09 §2 calls it structurally impossible)`);
  }
  return {
    agree, band, final: pick(finalKey),
    signal: pick(SIGNAL_STEP4_BY_AGREE[agree]), interp: pick(INTERP_STEP4_BY_AGREE[agree]),
  };
}

/**
 * 걸음 표시 — ★컴프의 「걸음 2 / 4」가 틀이고 ⛔숫자만 갈아 끼운다(0277 §1).
 * @param {number} n 지금 걸음
 * @param {number} total 전체 걸음
 */
/**
 * ★**층 이름 넷**(09장 §2-e · 7판 7b) — 사용자 화면에서는 **「큰 흐름」** 이다(「대운」은 리포트에서만).
 * ⛔여기 한글을 적지 않는다 — 키만 든다(글자는 i18n · 그 값은 컴프 7h 와 대조된다).
 */
export const LAYER_KEY = Object.freeze({
  day: 'v2steps.layerToday', month: 'v2steps.layerMonth',
  year: 'v2steps.layerYear', daeun: 'v2steps.layerDaeun',
});
export const LAYER_TODAY = 'day';

/**
 * ★★수정구 반응 줄 — 틀 한 줄 + **라벨↔값 두 짝**(09장 §2-e 138 · 컴프 `10b` · 판정 `0313 §2` D2·D3).
 *   겉(오늘) = 「오늘 운」 ↔ 풀이(`interp`) · 속(고른 층) = 「{layer} 운」 ↔ 신호(`signal`).
 * @param {{revealedLayer:string, interp:string, signal:string}} r `stepTwoReaction` 의 수정구 결과
 * @returns {{cls:string, text:string}[]} 차례 그대로(⛔DOM 0 — 시험이 같은 함수를 읽는다)
 */
export function crystalReactionLines(r) {
  if (!LAYER_KEY[r.revealedLayer]) throw new Error(`v2-today-steps: crystal needs a known layer, got ${r.revealedLayer}`);
  const layer = t(LAYER_KEY[r.revealedLayer]);
  return [
    /* ★틀의 층 낱말 = 고른 층(D2) — ⛔「올해」 고정 금지(`daeun` 이면 「10년」). */
    { cls: 't-caption v2-step__signal-frame', text: t('v2steps.crystalFrame', { layer }) },
    /* 겉 줄 — 「오늘 운」 ↔ 값 **풀이**(D3 · ⛔그 사이 「풀이」 라벨 0 — 라벨 밑 라벨이었다). */
    { cls: 't-caption v2-step__signal-outer', text: t('v2steps.crystalOuter') },
    { cls: 't-body v2-step__interp', text: r.interp },
    /* 속 줄 — 드러난 층 · 값은 **신호**다. */
    { cls: 't-caption v2-step__signal-label', text: t('v2steps.crystalInner').replace('{layer}', layer) },
    { cls: 't-body v2-step__signal', text: r.signal },
  ];
}

/** 「{layer}의 결」 한 줄 — ⛔자리표시를 코드가 채운다(문구는 통째로 i18n 에서 온다). */
export function layerLine(layer) {
  const key = LAYER_KEY[layer];
  if (!key) throw new Error(`v2-today-steps: unknown layer '${layer}'`);
  return t('v2steps.layerSignal').replace('{layer}', t(key));
}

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

// W1: 기존 셀의 첫 문장을 제목으로, 나머지를 설명으로 표시한다. 키와 문장 차례는 유지한다.
function explainedLine(cls, value) {
  const at = value.indexOf('. ');
  if (at < 0) return line(cls, value);
  const block = document.createElement('div');
  block.className = cls;
  const title = line('v2-step__copy-title', value.slice(0, at + 1));
  const detail = line('t-body v2-step__copy-detail', value.slice(at + 1));
  block.appendChild(title);
  block.appendChild(detail);
  return block;
}

const RESULT_DOMAINS = [
  ['work', 'domain.work', 'domain-work'], ['money', 'domain.money', 'domain-money'],
  ['love', 'domain.love', 'domain-love'], ['health', 'domain.health', 'domain-health'],
];
const RESULT_SLOTS = {
  morning: 'today.slot.morning', afternoon: 'today.slot.afternoon',
  evening: 'today.slot.evening', night: 'today.slot.night',
};
const RESULT_ELEMENTS = {
  wood: 'element.wood', fire: 'element.fire', earth: 'element.earth',
  metal: 'element.metal', water: 'element.water',
};
const RESULT_BANDS = { good: 'band.good', mid: 'band.mid', caution: 'band.caution' };
const hasScore = value => Number.isFinite(value) && value >= 0 && value <= 100;

// 점수는 fortune 출력 그대로다. judgeToday의 favor를 백분율로 바꾸지 않는다.
export function resultScore(parent, score, label, hero = false, meterParent = parent) {
  if (!hasScore(score)) return;
  const band = toBand(score);
  const row = document.createElement('div');
  row.className = 'v2-today-result__score-line';
  row.appendChild(line(hero ? 'v2-today-result__score v2-today-result__score--hero' : 'v2-today-result__score',
    t('personDetail.todayScore').replace('{score}', String(score))));
  const verdict = line('v2-today-result__band', t(RESULT_BANDS[band]));
  verdict.setAttribute('data-band', band);
  row.appendChild(verdict);
  parent.appendChild(row);
  const meter = document.createElement('div');
  meter.className = 'v2-today-result__meter';
  meter.setAttribute('role', 'meter');
  meter.setAttribute('aria-label', label);
  meter.setAttribute('aria-valuemin', '0');
  meter.setAttribute('aria-valuemax', '100');
  meter.setAttribute('aria-valuenow', String(score));
  const fill = document.createElement('span');
  fill.setAttribute('data-band', band);
  fill.style.width = `${score}%`;
  meter.appendChild(fill);
  meterParent.appendChild(meter);
  return meter;
}

export function resultPanel(label, icon, cls = '') {
  const panel = document.createElement('section');
  panel.className = `v2-today-result__panel ${cls}`.trim();
  const heading = document.createElement('h2');
  heading.className = 't-h2 v2-today-result__heading';
  heading.appendChild(sectionIcon(icon, { size: 28 }));
  const text = document.createElement('span');
  text.textContent = label;
  heading.appendChild(text);
  panel.appendChild(heading);
  return panel;
}

export function resultHeader(daily, person, final, { domain = 'overall', label = t('domain.overall'), kind = 'sun', sentence = daily?.fragments?.[domain] } = {}) {
  const hero = document.createElement('div');
  hero.className = 'v2-step__final-card v2-today-result__hero';
  const top = document.createElement('div');
  top.className = 'v2-today-result__hero-top';
  top.appendChild(Mascot({ kind, size: 88 }));
  const summary = document.createElement('div');
  summary.className = 'v2-today-result__hero-summary';
  const title = document.createElement('h2');
  title.className = 't-h2 v2-step__final-label';
  title.textContent = label;
  summary.appendChild(title);
  top.appendChild(summary);
  hero.appendChild(top);
  resultScore(summary, daily?.scores?.[domain], label, true, hero);
  if (daily) {
    const chips = document.createElement('div');
    chips.className = 'v2-today-result__chips';
    chips.appendChild(line('v2-today-result__chip', t(`zodiac.${zodiacIndex(person.birth)}`)));
    const element = elementOf(person.birth);
    const chip = line('v2-today-result__chip', t(RESULT_ELEMENTS[element]));
    chip.setAttribute('data-element', element);
    chips.appendChild(chip);
    hero.appendChild(chips);
    if (sentence) hero.appendChild(line('t-body', sentence));
  } else {
    hero.appendChild(explainedLine('t-h2 v2-step__final', final));
  }
  return hero;
}

function resultDomains(daily) {
  const cards = document.createElement('div');
  cards.className = 'v2-today-result__domains';
  for (const [domain, key, icon] of RESULT_DOMAINS) {
    const score = daily.scores[domain], sentence = daily.fragments[domain];
    if (!hasScore(score) && !sentence) continue;
    const card = resultPanel(t(key), icon, 'v2-today-result__domain');
    card.setAttribute('data-domain', domain);
    resultScore(card, score, t(key));
    if (sentence) card.appendChild(line('t-body', sentence));
    cards.appendChild(card);
  }
  return cards;
}

export function resultTimeline(daily, label = t('today.timeline'), { compact = false } = {}) {
  const slots = (daily?.timeline || []).filter(slot => RESULT_SLOTS[slot.slot] && hasScore(slot.score));
  if (!slots.length) return null;
  const panel = resultPanel(label, 'report-timeline', 'v2-today-result__timeline' + (compact ? ' v2-today-result__timeline--compact' : ''));
  for (const slot of slots) {
    const item = document.createElement('div');
    item.className = 'v2-today-result__slot';
    item.setAttribute('data-slot', slot.slot);
    const heading = document.createElement('h3');
    heading.textContent = t(RESULT_SLOTS[slot.slot]);
    item.appendChild(heading);
    const meter = resultScore(item, slot.score, heading.textContent);
    if (compact && meter) {
      meter.children[0].style.width = '100%';
      meter.children[0].style.height = `${slot.score}%`;
    }
    if (!compact && slot.fragment) item.appendChild(line('t-body', slot.fragment));
    panel.appendChild(item);
  }
  return panel;
}

export function resultLucky(daily) {
  if (!daily) return null;
  const slots = (daily.timeline || []).filter(slot => RESULT_SLOTS[slot.slot] && hasScore(slot.score));
  const best = slots.reduce((top, slot) => !top || slot.score > top.score ? slot : top, null);
  const values = [
    ['color', 'today.luckyColors', 'report-overview', daily.lucky?.colors?.join(', ')],
    ['time', 'today.goodTime', 'report-timeline', best ? t(RESULT_SLOTS[best.slot]) : null],
    ['number', 'today.luckyNumbers', 'report-record', daily.lucky?.numbers?.join(', ')],
    ['menu', 'today.luckyMenus', 'domain-health', daily.lucky?.menus?.join(', ')],
  ].filter(([, , , value]) => value);
  if (!values.length) return null;
  const panel = resultPanel(t('today.lucky'), 'report-overview', 'v2-today-result__lucky');
  const grid = document.createElement('div');
  grid.className = 'v2-today-result__lucky-grid';
  for (const [kind, key, icon, value] of values) {
    const tile = document.createElement('div');
    tile.className = 'v2-today-result__lucky-tile';
    tile.setAttribute('data-lucky', kind);
    tile.appendChild(sectionIcon(icon, { size: 32 }));
    tile.appendChild(line('t-caption', t(key)));
    tile.appendChild(line('t-body v2-today-result__lucky-value', value));
    grid.appendChild(tile);
  }
  panel.appendChild(grid);
  return panel;
}

export function resultAdvice(label, text, tone = 'do', icon = 'sprout', textClass = '') {
  if (!text) return null;
  const panel = resultPanel(label, icon, `v2-today-result__${tone}`);
  panel.appendChild(line(`t-body ${textClass}`.trim(), text));
  return panel;
}

/**
 * 화면을 그린다. ⛔라우터 말고는 아무도 안 부른다(링크 0).
 *
 * @param {{birth:string, hour?:number}} person
 * @param {string} when 'YYYY-MM-DD'
 * @returns {HTMLElement}
 */
export function renderV2TodaySteps(person, when, query = '') {
  const paging = datePaging(when, query);
  if (paging) when = paging.date;
  const root = document.createElement('section');
  root.className = 'v2-steps v2-steps--today';
  root.setAttribute('data-subject', 'self');            // 주어 격자 — 오늘 면은 1인칭
  ensureV2Styles();                                     // ★v2 전용 옷(토큰 + 오늘 면)

  const head = document.createElement('h1');
  head.className = 't-h1';
  head.textContent = t('v2steps.title');
  /* Same back button as every other screen (Kenny 12/17); style = base.css [data-act="back"]. */
  const headRow = document.createElement('div');
  headRow.className = 'v2-steps__head--today';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'tap-hit';
  back.setAttribute('data-act', 'back');
  back.setAttribute('aria-label', t('common.back'));
  back.textContent = t('v2steps.back');
  back.addEventListener('click', () => { location.hash = '#/'; });
  headRow.appendChild(back);
  headRow.appendChild(head);
  dressTodayEntryHead(head, headRow);
  root.appendChild(headRow);
  const pager = mountDatePaging(root, head, paging);
  pager?.show(false);

  const body = document.createElement('div');
  body.className = 'v2-steps__body';
  root.appendChild(body);

  const mountSteps = () => Promise.all([loadV2Pack(PACK), loadV2Pack('tarot'), loadV2Pack(GANJI_PACK),
    /* 내일 예고 문장 팩 — 한국어만. 못 실으면 그 한 줄만 빠진다. */
    loadTomorrowPack(getLanguage()),
    // 두 생일 후보를 지원하지 않는 fortune 엔진에는 임의의 한 후보를 넘기지 않는다.
    person.birth && !person.birthCandidates ? loadFortunePack(getLanguage()) : null,
  ]).then(([pack, tarotPack, ganjiPack, discoveryPack, fortunePack]) => {
    if (!pack || (!tarotPack && (!paging || when === paging.today)) || !ganjiPack) {   // 팩을 못 실었다 — ⛔빈 화면으로 두지 않는다
      const missing = line('t-body', t('v2steps.packMissing'));
      missing.setAttribute('role', 'alert');
      body.appendChild(missing);
      /* ★복구 행동(design.md §10 전역 금지 2) — 기존 키 common.retry · 기존 버튼 클래스(btn btn--ghost tap).
         loadV2Pack 이 실패를 캐시하지 않으므로 누르면 새로 fetch 한다. */
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'btn btn--ghost tap';
      retry.setAttribute('data-act', 'v2-pack-retry');
      retry.textContent = t('common.retry');
      retry.addEventListener('click', () => { body.replaceChildren(); mountSteps(); });
      body.appendChild(retry);
      const home = document.createElement('a');
      home.className = 'v2-step__home-link v2-pack-home';
      home.setAttribute('href', '#/');
      home.setAttribute('data-role', 'pack-home');
      home.textContent = t('common.goHome');
      body.appendChild(home);
      return;
    }
    /* ★도구는 한 자리에서 정해진다(저장 경유 · 같은 날 같은 도구 · 10장 §7-2). */
    if (paging && when !== paging.today) {
      pager.show(true);
      renderDateReading(body, person, when, pack, fortunePack, ganjiPack, {
        stepFourTexts, stepTwoReaction, resultHeader, resultDomains, resultTimeline, resultLucky, resultAdvice,
      });
      return;
    }
    const plan = readPlan(person, when);
    const texts = stepTexts(pack, plan.instrument.id);
    body.setAttribute(INSTRUMENT_ATTR, texts.instrument);
    /* 걸음 ② 반응이 읽을 트레이스 — ⛔도구는 이미 plan 이 정했다(여기서 다시 안 고른다).
       엔진은 순수·결정론이라 plan 이 본 것과 같은 값이다(10장 §7-4). */
    const trace = judgeToday(judgeInput(person, when), {});
    let entry = null;

    /* ── 걸음 ① — q1 + invite(① 화면 안 · 걸음 안 셈) ──────────────── */
    const s1 = document.createElement('div');
    s1.className = 'v2-step v2-step--1';
    s1.setAttribute('data-step', '1');
    /* ★컴프의 **걸음 표시 네 칸**(`4a`~`4d`·`5a` 머리) — ⛔글자 0 이라 지문이 안 움직인다. */
    s1.appendChild(stepBar(1));
    /* ★★**걸음 ① = 컴프 `4a` 마크업**(2026-09-28 · `0311 §5` 2-a · T1):
         머리 요약 줄 「걸음 1」(라벨) · 「{q1} · {interp}」(값) → `{invite}` → 「오늘의 도구 {instrument}」 카드 → 「걸음 2로」.
       ⚠️앞 판은 머리에 **오행 한 글자**(라벨 없음 · 「화」·「수」)와 「걸음 1 / 4」를 격자 두 동강으로 세웠다 —
         두 조각 사이 **격자 틈**이 빈 흰 알약으로 보였다(`0311 §2-1` T1 · 요소가 아니라 틈이었다).
       ⛔컴프 머리 오른쪽 「일」 알약은 **답한 선택지 배지**다(3판 K1 「답한 뒤 · 접힘」) — 오늘 면 걸음 ① 에는
         고르는 자리가 없어 **값이 없다** ⇒ 빈 알약을 세우지 않는다.
       ⛔컴프 도구 카드 아래 「오늘 무엇으로 볼지는 이미 정해져 있습니다 …」 는 옮기지 않았다(습니다체 설명 줄 · 새 i18n 키 · 보고 감독자리). */
    /* ★★요약 값 = **풀이 하나**(2026-09-29 · `0315 §2-2` N1 · `§11-3 3` · 컴프 `11a` · RC19-G 수락) — 앞 판은 「{q1} · {interp}」 한 줄
         말줄임이라 걸음 ① 의 유일한 결과(풀이)가 **어디서도 끝까지 안 읽혔다**. `{q1}` 은 오늘 면에 답할 자리가 없는 물음이다.
         두 줄 허용은 이 걸음의 요약 값 노드만(`v2-today.css` · RC40: 오늘 면 요약 줄은 모두 줄바꿈 · 잠금 `v2TodayStepOneSummary`). */
    s1.appendChild(headCard(
      line('t-caption v2-step__label', stepNameText(1)),
      explainedLine('t-caption v2-step__summary v2-step__summary--lead', summaryText([stepOneInterp(pack, trace)])),
    ));
    s1.appendChild(line('t-h2 v2-step__invite', texts.step1.invite));
    const tool = document.createElement('div');
    tool.className = 'v2-step__tool';
    tool.appendChild(line('t-caption v2-step__label', t('v2steps.instrumentLabel')));
    tool.appendChild(line('t-body v2-step__instrument', texts.step2.instrument));
    s1.appendChild(tool);
    body.appendChild(s1);

    /* ── 걸음 ② — instrument + 배치대로 질문 ──────────────────────── */
    const s2 = document.createElement('div');
    s2.className = 'v2-step v2-step--2';
    s2.setAttribute('data-step', '2');
    s2.hidden = true;                                   // ① 에서 넘어가야 보인다
    s2.appendChild(stepBar(2));
    /* ★0277 §1 승인 — 컴프의 도구 칸 라벨과 걸음 표시. 글자는 컴프와 바이트 동일.
       ★★0309 §3 2 — 값이 **알약 안**에 선다(컴프 4b: 라벨 · 값 · 빈 칸 · 걸음 수). */
    s2.appendChild(headCard(
      line('t-caption v2-step__label', t('v2steps.instrumentLabel')),
      line('t-body v2-step__instrument', texts.step2.instrument),
      line('t-caption v2-step__count', stepCountText(2, 4)),
    ));
    s2.appendChild(line('t-h2 v2-step__q', t(texts.instrument === 'dice' ? 'v2steps.rc41.diceTitle' : TOOL_TITLE_KEYS[texts.instrument])));
    /* ★★**도구 그림**(컴프 `4b-0`·`4c-0`·`4d-0` · 주사위는 `8a` 굴리기 전) — 질문 아래 · 버튼 위, 컴프 그대로의 자리다. */
    const isDice = texts.instrument === 'dice';
    const die = isDice ? diceShape() : null;
    const shapeNow = isDice ? die.die : toolShape(texts.instrument, 'idle');
    const surface = document.createElement('button');
    surface.type = 'button'; surface.className = 'rc41-tool-surface';
    surface.setAttribute('aria-label', t(isDice ? 'v2steps.rc41.dieLabel' : TOOL_ACTION_KEYS[texts.instrument]));
    surface.setAttribute('data-drag', isDice ? 'true' : 'false');
    if (shapeNow) surface.appendChild(shapeNow);
    const toolHelp = line('t-body rc41-tool-help', t(isDice ? 'v2steps.rc41.diceHelp' : 'v2steps.rc41.toolHelp'));
    const toolLive = line('t-caption rc41-tool-status', '');
    toolLive.setAttribute('role', 'status'); toolLive.setAttribute('aria-live', 'polite');

    /* ★★**네 도구 모두 반응 뒤 손은 「다음」 하나다**(2026-09-28 · `0311 §5` 2-b · T2 · §3 8-2) — {q3}·뽑기는
       걸음 ③ 화면(따로 선 뽑기 전)에 선다. ⚠️앞 판은 주사위만 그랬고(컴프 8a) 셋은 걸음 표시 2/4 인 채로
       ② 화면에서 「뽑기」를 눌렀다(`0311 §2-1` T2). 넘김 손 = 8a 와 같은 부품(브리프 RC17-E `9a`).
       ⛔반응 카드는 건드리지 않는다(`0311 §10-1` — 펜듈럼 정본 = 7c ③ 배지 경로) — 그 **아래**에 「다음」만 단다. */
    if (shapeNow) s2.appendChild(surface);
    s2.appendChild(toolHelp);
    s2.appendChild(toolLive);

    /* ★걸음 ② 행동 → 반응(0277 ■3 · 컴프 4b~4d 의 ②③). 글자는 컴프 · 값은 트레이스. */
    const react = document.createElement('div');
    react.className = 'v2-step__reaction';
    react.hidden = true;
    const act = document.createElement('button');
    act.type = 'button';
    act.className = 'btn btn--primary v2-step__act';
    act.textContent = t(isDice ? 'v2steps.rc41.roll' : TOOL_ACTION_KEYS[texts.instrument]);
    let toolOpened = false;
    let toolBusy = false;
    const saveTool = () => {
      try { setScene('today', when, { tool: { id: texts.instrument, opened: true } }, null, stampOf(person, person.cal)); } catch { /* 막혀도 선다 */ }
    };
    const revealTool = (restoring = false, saved = false) => {
      if (toolOpened) return;
      toolOpened = true;
      const r = stepTwoReaction(pack, trace, texts.instrument, ganjiPack);
      if (r.band) react.setAttribute('data-band', r.band);   // ⛔favor null 날은 밴드가 없다(문자열 「null」 금지)
      if (r.badge) {
        /* ★★펜듈럼(7판 7c · 09장 §2-e): **틀 한 줄 + 배지 한 낱말**.
           틀은 「오늘의 결」이고 배지는 「순조로운 쪽 / 살필 쪽」 — ⛔YES/NO 는 제4조에서 내려갔다.
           ⚠️배지는 **물음의 답이 아니라 오늘의 기울기**다(그래서 틀이 층을 말한다). */
        react.appendChild(line('t-caption v2-step__badge-frame', layerLine(LAYER_TODAY)));
        const b = line('v2-step__badge', r.badge === 'yes' ? t('v2steps.badgeYes') : t('v2steps.badgeNo'));
        b.setAttribute('data-tilt', r.badge);
        react.appendChild(b);
      }
      /* ★★**수정구는 라벨↔값을 짝지어 둔다**(2026-09-26 · `0305 §2` 3 · 09장 §2-e 138).
         ⚠️앞 판은 겉 줄 「오늘 운」 **아래가 비어 있었다** — 라벨 셋을 잇달아 세우고 값을 하나만 놨다.
         ⇒ 겉(오늘) = **풀이** · 속(그 층) = **신호**(장 138: 「값은 속 줄에 한 번」).
         ⛔새 글자 0 · 사라진 글자 0 — **자리만** 바꿨다. 그래서 수정구의 글자 **차례**가 바뀐다. */
      let paired = false;
      if (isDice) {
        const result = rc41Text('v2steps.rc41.diceResult', { animal: diceAnimal(trace.flow.day.pillar.branch) });
        const animalLine = line('t-body rc41-dice-result', result);
        const branch = trace.flow.day.pillar.branch;
        // Vietnamese index 3 is a cat (Mão), not a rabbit.
        if (flag('v2Art')) {
          const animal = getLanguage() === 'vi' && branch === 3 ? 'cat' : V2_ART_ANIMALS[branch];
          animalLine.appendChild(v2ArtImage('zodiac-'+animal+'.svg',32,'v2-art-zodiac'));
        }
        react.appendChild(animalLine);
        const meaning = document.createElement('div');
        meaning.appendChild(line('t-caption', t('v2steps.rc41.meaning')));
        meaning.appendChild(line('t-body v2-step__signal', r.signal));
        const action = document.createElement('div');
        action.appendChild(line('t-caption', t('v2steps.rc41.doToday')));
        action.appendChild(line('t-body v2-step__interp', r.interp));
        meaning.hidden = !restoring; action.hidden = !restoring;
        meaning.className = 'rc41-result-part'; action.className = 'rc41-result-part';
        react.appendChild(meaning); react.appendChild(action);
        if (!restoring) {
          setTimeout(() => { meaning.hidden = false; }, 400);
          setTimeout(() => { action.hidden = false; to3.hidden = false; }, 900);
        }
        paired = true;
        die.face.textContent = diceAnimal(trace.flow.day.pillar.branch);
        surface.setAttribute('aria-label', rc41Text('v2steps.rc41.dieResultLabel', { animal: diceAnimal(trace.flow.day.pillar.branch) }));
        /* 결과 문장은 카드에 한 번만 보인다 — 이 줄은 낭독용으로만 남긴다. */
        toolLive.className += ' sr-only';
        toolLive.textContent = restoring ? '' : result;
      } else if (r.signal) {
        if (r.revealedLayer) {
          for (const l of crystalReactionLines(r)) react.appendChild(line(l.cls, l.text));
          paired = true;
        } else {
          /* ★그 밖의 도구는 오늘 한 줄이다(7판 7b): 「{layer} 운」. */
          react.appendChild(line('t-caption v2-step__signal-label', layerLine(LAYER_TODAY)));
          react.appendChild(line('t-body v2-step__signal', r.signal));
        }
      }
      if (r.pillars) {
        /* ★★**기둥 카드 = 라벨 + 값 한 벌**(2026-09-28 · `0311 §5` 2-e · 컴프 4d ③ 네 칸 한 줄).
           ⚠️앞 판은 라벨 셋만 잇달아 세웠다(값 0 · T5). ⛔값이 없으면 라벨만 세우지 않는다 — 던진다(모르면 터진다).
           시주를 모르면 그 칸은 **빈 카드**(글자 0 · 장식 · aria-hidden)이고 뜻은 아래 `{precisionNote}` 한 줄이 든다. */
        const row = document.createElement('div');
        row.className = 'v2-step__pillars';
        for (const k of ['year', 'month', 'day', 'hour']) {
          const card = document.createElement('div');
          card.className = `v2-step__pillar v2-step__pillar--${k}`;
          if (!r.pillars[k]) {                        // 시주 없음 = 빈 자리(⛔잠그지 않는다)
            card.className += ' v2-step__pillar--empty';
            card.setAttribute('aria-hidden', 'true');
            row.appendChild(card);
            continue;
          }
          const value = r.pillarValues && r.pillarValues[k];
          if (typeof value !== 'string' || !value) throw new Error(`v2-today-steps: pillar '${k}' has a label but no value`);
          card.appendChild(line('t-caption v2-step__pillar-label', r.pillars[k]));
          card.appendChild(line('t-body v2-step__pillar-value', value));
          row.appendChild(card);
        }
        react.appendChild(row);
        for (const note of r.precisionNotes || []) react.appendChild(line('t-caption v2-step__precision', note));
        if (!r.pillars.hour) {
          const settings = document.createElement('a');
          settings.className = 'v2-step__home-link';
          settings.setAttribute('href', '#/settings');
          settings.textContent = t('saju.hourSettingsCta');
          react.appendChild(settings);
        }
      }
      /* ⛔수정구는 위에서 이미 짝지어 세웠다 — 두 번 세우면 같은 글자가 두 자리에 선다. */
      if (!paired) {
        react.appendChild(line('t-caption v2-step__interp-label', t('v2steps.interpLabel')));
        react.appendChild(line('t-body v2-step__interp', r.interp));
      }
      // RC40 QA2-TODAY-02: remove decoration only; restore uses this same handler.
      if (!isDice && surface.parentNode === s2) s2.removeChild(surface);
      surface.disabled = true;
      surface.setAttribute('aria-busy', 'false');
      surface.setAttribute('data-rolling', 'false');
      toolHelp.hidden = true;
      toolBusy = false;
      react.hidden = false;
      act.hidden = true;
      to3.hidden = isDice && !restoring;                               // ★네 도구 모두 — 반응 카드 아래 「다음」 하나(8a 부품)
      /* ★★걸음 ③ 뽑기 전 화면의 **걸음 2 요약 줄**(컴프 4b~4d ④ 머리) — 값 = 도구 문장 · (신호) · 풀이 (+ 펜듈럼 배지).
         조각은 컴프 그대로다: 4c ④ 「{instrument} · {revealed} · {interp}」 · 4d ④ 「{instrument} · {pillar_d} · {interp}」 ·
         4b ④ 「{instrument} · {interp}」 + 배지. 주사위는 수정구와 같은 꼴(신호 = {flow}). */
      /* ★★도구 조각 = **도구 이름**(2026-09-28 · `0313 §2` D6 · 09장 §2-e 정정) — 머리 카드의 `{instrument}` 문장을
         여기 넣으면 말줄임이 걸음 ② 결과를 늘 자른다. 이름은 09장 154행 글자(i18n `v2steps.instrumentName.*`). */
      const pieces = [instrumentNameText(texts.instrument)];
      if (r.signal) pieces.push(r.signal);
      if (r.pillarValues) pieces.push(r.pillarValues.day);
      pieces.push(r.interp);
      summaryVal.textContent = summaryText(pieces);
      if (r.badge && !summaryBadged) {
        const sb = line('v2-step__summary-badge', r.badge === 'yes' ? t('v2steps.badgeYes') : t('v2steps.badgeNo'));
        sb.setAttribute('data-tilt', r.badge);
        summaryHead.appendChild(sb);
        summaryBadged = true;
      }
      /* ⚠️복원 경로는 카드를 **먼저** 열고 이 손을 누른다 — 이미 뽑았으면 뽑기를 되살리지 않는다. */
      // RC41: card seats are already mounted; tool actions never auto-pick.              // 걸음 ③ 뽑기 전 화면의 문(화면은 「다음」이 연다)
      /* ★도구 결과(ⓑ)를 남긴다 — 10장 §1 「이미 정해진 판단을 **여는 방식**」 ·
         저장하는 이유는 **「같은 날 다시 열었을 때 같은 장면」 하나뿐**이다(§1 ★). */
      if (!saved) saveTool();
      entry?.sync(!restoring);
    };
    const runTool = () => {
      if (toolBusy || toolOpened) return;
      if (!isDice) {
        if (flag('v2Art')) {
          toolBusy=true; act.disabled=true; surface.disabled=true;
          saveTool();   // 저장은 누른 때 — 연출은 공개만 늦춘다
          v2ArtRun(surface,surface,texts.instrument,()=>{
            revealTool(false, true); v2ArtRun(react,react,'fade',()=>{},{duration:140});
          });
        } else revealTool();
        return;
      }
      toolBusy = true; act.disabled = true; surface.disabled = true;
      surface.setAttribute('aria-busy', 'true'); surface.setAttribute('data-rolling', 'true');
      toolLive.textContent = t('v2steps.rc41.rolling');
      const sequence = diceFaceSequence(trace.flow.day.pillar.branch);
      const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (!reduced) sequence.slice(0,-1).forEach((face,i) => {
        setTimeout(() => { die.face.textContent = diceAnimal(face); }, i * (1000 / 12));
      });
      setTimeout(() => { revealTool(); }, 1000);
    };
    bindToolGesture(surface, {
      allowDrag: isDice, onAction: runTool,
      onState: held => { if (!toolBusy && !toolOpened) toolLive.textContent = held ? t(isDice ? 'v2steps.rc41.hold' : 'v2steps.rc41.toolHold') : ''; },
    });
    act.addEventListener('click', runTool);
    s2.appendChild(act);
    s2.appendChild(react);
    body.appendChild(s2);

    /* ── 걸음 ③ 타로 · ④ 결론 (0280 §2 · 컴프 보드 04·06) ───────────────── */
    const s3 = document.createElement('div');
    s3.className = 'v2-step v2-step--3';
    s3.setAttribute('data-step', '3');
    s3.hidden = true;
    s3.appendChild(stepBar(3));
    /* ★걸음 ③ 머리(컴프 `5a`) — 라벨 「타로」(판정 0309 가 정한 새 글자 · i18n) + 걸음 수, 알약 한 덩어리. */
    s3.appendChild(headCard(
      line('t-caption v2-step__label', t('v2steps.tarotLabel')),
      line('t-caption v2-step__count', stepCountText(3, 4)),
    ));
    /* ★★**걸음 2 요약 줄**(2026-09-28 · `0311 §5` 2-b · 컴프 4b~4d ④) — 뽑기 전에만 선다(뽑으면 내려간다 · 5a ② 에 없다).
       값은 걸음 ② 반응이 채운다(위 act). ⛔빈 채로 보이지 않는다 — ③ 은 반응 뒤 「다음」으로만 열린다. */
    const summaryVal = line('t-caption v2-step__summary', '');
    const summaryHead = headCard(line('t-caption v2-step__label', stepNameText(2)), summaryVal);
    let summaryBadged = false;
    s3.appendChild(summaryHead);
    /* ★{q3} — 컴프 5a 두 프레임 모두 머리 아래에 선다(09장 §3 배치: 걸음 ③ = {q3}). */
    s3.appendChild(line('t-h2 v2-step__q', t('v2steps.rc41.tarotTitle')));
    /* ★★**카드 뒷면 셋**(2026-09-28 · `0311 §5` 2-c · §3 8-3 · 컴프 5a ①) — 뽑기 전에만 선다 · 글자 0 · 장식(aria-hidden).
       ⚠️5a ① 는 뒷면 아래 자리 이름(지금·움직임·다음)을 적었다 — **옮기지 않았다**: 카드가 없는 자리의 이름은
       「라벨만 있고 값이 없다」(0311 새 잠금)가 된다. 자리 이름은 뽑은 뒤 앞면 위에 선다(5a ②) · 보고 감독자리. */
    const backs = document.createElement('div');
    backs.className = 'rc41-pick-area';
    s3.appendChild(backs);

    /* 걸음 ④ — design_1215 sec-3: 점수 머리 → 분야 → 카드 셋 → 시간대 → 행운 → 할 일 → 풀이.
       기존 진행 표시와 결과 아래 기능을 유지한다. 값은 openCards가 채운다. */
    const s4 = document.createElement('div');
    s4.className = 'v2-step v2-step--4';
    s4.setAttribute('data-step', '4');
    s4.hidden = true;
    s4.appendChild(stepBar(4));

    /**
     * ★★**걸음마다 한 장 — 앞 걸음은 내려간다**(2026-09-23 · `0299 §2-1` · 컴프 `4a`~`4d`·`5a`·`8a`·`8b`).
     *
     * ★★**걸음 ④ 도 제 장이다**(2026-09-28) — 앞 판은 컴프에 ④ 프레임이 없어 ③ 과 한 장에 섰다.
     *   8b 가 ④ 를 따로 그렸으므로 ③ 에서 ④ 로 가는 손이 필요하다 ⇒ **「다음」**(v2steps.next · 8a 에 이미 있는 글자).
     *   ⚠️그 손 자체는 컴프 5a ② 에 **그려져 있지 않다** — 보고 감독자리로 올린다(새 글자 0 · 모양은 주 버튼 그대로).
     *
     * 사용자 전환만 제목으로 포커스를 옮긴다. 첫 그리기·복원은 그대로 둔다.
     */
    const STEPS = [s1, s2, s3, s4];
    /* ★다시 열기(판 RC33-W 23a) — finalSeen = ④ 에 선 그날 {final} · reopenedAtFour = ④ 에서 멈춘 면을 다시 열었다. */
    let finalSeen = '';
    let reopenedAtFour = false;
    const showStep = (n, userAction = false) => {
      STEPS.forEach((el, i) => { el.hidden = (i + 1) !== n; });
      entry?.show(n);
      pager?.show(n === 4);
      if (userAction) {
        const heading = STEPS[n - 1].querySelector('.t-h2');
        if (heading) {
          heading.setAttribute('tabindex', '-1');
          heading.style.outline = 'none';
          heading.focus({ preventScroll: true });
        }
      }
      if (n === 4 && finalSeen) v2RevisitMark(when, finalSeen);   // ④ 에 닿았다 = 그날 문장을 봤다(플래그 꺼짐이면 쓰기 0)
      /* ★진행도(ⓒ)를 남긴다 — 10장 §1 「걸음 ②까지 봤다」 · §3 「그날 · 장면 복원용」. */
      try { setScene('today', when, { progress: { step: n, ...(n === 3 ? { card: Number(readAction('today', when, null, stampOf(person, person.cal)).progress?.card) || 0 } : {}) } }, null, stampOf(person, person.cal)); } catch { /* 저장이 막혀도 화면은 선다 */ }
    };

    /* ★걸음 사이 손 둘 — 글자는 「다음」(8a 버튼 · 7h 도장 v2steps.next) · 모양은 주 버튼. */
    const nextButton = (cls, to) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn btn--primary ${cls}`;
      b.hidden = true;
      b.textContent = t('v2steps.next');
      b.addEventListener('click', () => { showStep(to, true); });
      return b;
    };
    const to3 = nextButton('v2-step__to3', 3);
    to3.textContent = t('v2steps.rc41.toCards');          // ② 반응 → ③ 뽑기 전(네 도구 · 컴프 8a 부품)
    const to4 = nextButton('v2-step__to4', 4);          // ③ 카드 연 뒤 → ④(컴프 8b)

    /* ★카드는 **사용자가 고른다**(액션 ⓐ). 뽑기 = 그 선택을 넣는 자리이고,
       ⛔첫 선택은 고정이라 두 번째는 문을 못 넘는다(actionStore 가 든다 · 10장 §2). */
    // RC41: seven explicit choices replace the automatic draw action.
    let cardsOpen = false;                              // 카드를 이미 열었나(뽑기·복원 공통 · 뽑기 되살림 막기)
    let drawnTexts = [];
    const openCards = (picks, animate = false) => {
      if (cardsOpen) return;
      cardsOpen = true;
      const full = judgeToday(judgeInput(person, when),
        { tarot: { spread: picks.spread, picks: picks.cards } });
      /* ★★**카드 세 장은 한 줄에 선다**(컴프 `5a-1`) — 자리 라벨 위 · 카드 상자 · 방향 배지.
         ⛔글자를 더하거나 빼지 않는다: 자리 · 이름 · (역방향일 때만) 배지 — **차례도 그대로**다.
         바뀐 것은 **묶음**뿐이다(셋이 형제로 흩어져 있던 것을 카드마다 한 상자로). */
      /* ★★**뽑은 뒤 = 자리 셋을 위아래로**(2026-11-23 · 판 RC38-UX `25c` · 0442 §2 C-7) — 앞 판(5a-1 · 10c)은 가로 셋이라
         해석이 약 100px 폭에 다섯 줄로 접혔다. 한 자리 = 카드 틀 하나: 머리 줄(자리 이름 · 카드 이름 · 정/역 칩) + 그 아래 해석 전폭.
         ⛔글자를 더하거나 빼지 않는다(자리 · 이름 · 칩 · 뜻 — 차례 그대로) · 뽑기 전 뒷면 셋(10c)은 그대로 가로다(위 backs). */
      const deck = document.createElement('div');
      deck.className = 'v2-step__deck v2-step__deck--stack';
      drawnTexts = stepThreeTexts(pack, tarotPack, full).map((c,i) => ({
        ...c, cardId: full.tarot.positions[i].card.id,
        position: t(RC41_POSITION_KEYS[i]),
      }));
      const savedProgress = readAction('today', when, null, stampOf(person, person.cal)).progress;
      let readingIndex = Math.min(2, Math.max(0, Number(savedProgress && savedProgress.card) || 0));
      const readCard = (index, moving) => {
        readingIndex = index;
        while (deck.children.length) deck.removeChild(deck.children[0]);
        to4.hidden = true;
        const reader = readingView(drawnTexts, index, {
          animate: moving,
          onNext: () => readCard(readingIndex + 1, true),
          onReady: () => { if (readingIndex === 2) to4.hidden = false; },
        });
        deck.appendChild(reader);
        if (moving && !entry) {
          const heading = reader.querySelector('.t-h2');
          heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true });
        }
        try { setScene('today', when, { progress: { step: 3, card: index } }, null, stampOf(person, person.cal)); } catch { /* session remains usable */ }
      };
      s3.appendChild(deck);
      s3.appendChild(to4);
      readCard(readingIndex, animate);
      const f = stepFourTexts(pack, full);
      s4.setAttribute('data-agree', f.agree);
      const daily = fortunePack ? generateDaily({ ...person, mode: person.mode || 'general' }, when, fortunePack) : null;
      s4.appendChild(resultHeader(daily, person, f.final));
      if (daily) s4.appendChild(resultDomains(daily));
      /* 컴프 8b ② 반응 카드 — 걸음 ② 와 같은 틀(라벨 · 값 · 라벨 · 값). 위 줄 라벨 = 「오늘과 카드」(0309 §8-3). */
      const card4 = document.createElement('div');
      card4.className = 'v2-step__reaction';
      card4.appendChild(line('t-caption v2-step__signal-label', t('v2steps.step4Signal')));
      card4.appendChild(line('t-body v2-step__signal', f.signal));
      card4.appendChild(line('t-caption v2-step__interp-label', t('v2steps.interpLabel')));
      card4.appendChild(line('t-body v2-step__interp', f.interp));
      const why = document.createElement('details');
      why.className = 'rc41-why';
      const whyLabel = document.createElement('summary');
      whyLabel.textContent = t('v2steps.rc41.why');
      why.appendChild(whyLabel);
      why.appendChild(line('t-body', t('v2steps.rc41.whyBody')));
      // 공유와 재방문의 기존 결론은 타로 설명 안에서 그대로 읽을 수 있다.
      if (daily) {
        why.appendChild(line('t-caption', t('v2steps.rc41.oneLine')));
        why.appendChild(explainedLine('t-h2 v2-step__final', f.final));
      }
      why.appendChild(card4);
      v2ArtFold(why);
      /* W3: 컴프 8b의 작은 카드 셋을 유지하고, 이미 뽑은 뜻과 정/역을 다시 펼친다. */
      const mini = document.createElement('div');
      mini.className = 'v2-step__mini-deck';
      for (const c of drawnTexts) {
        const m = document.createElement('div');
        m.className = 'v2-step__mini';
        m.appendChild(cardImage(c.cardId, t(CARD_COPY_KEYS[c.cardId].picture), c.reversed));
        m.appendChild(line('t-caption v2-step__position', c.position));
        m.appendChild(line('t-caption v2-step__mini-name', c.cardName));
        m.appendChild(line('t-caption rc41-orientation', t(c.reversed ? 'v2steps.rc41.reversed' : 'v2steps.rc41.upright')));
        mini.appendChild(m);
      }
      const review = document.createElement('details');
      review.className = 'v2-step__card-review';
      const reviewLabel = document.createElement('summary');
      reviewLabel.textContent = t('v2steps.rc41.readAgain');
      review.appendChild(reviewLabel);
      v2ArtFold(review);
      for (const c of drawnTexts) {
        const item = document.createElement('div');
        item.className = 'v2-step__review-card';
        item.appendChild(line('t-caption v2-step__position', c.position));
        item.appendChild(line('t-body v2-step__review-name', c.cardName));
        item.appendChild(line(c.reversed ? 'v2-step__reversed' : 'v2-step__upright',
          c.reversed ? t('v2steps.rc41.reversed') : t('v2steps.rc41.upright')));
        item.appendChild(line('v2-step__mean', c.meaning));
        review.appendChild(item);
      }
      mini.appendChild(review);
      const cardsHeading = document.createElement('h2');
      cardsHeading.className = 't-h2 v2-today-result__cards-heading';
      cardsHeading.textContent = t('v2steps.rc41.todayCards');
      s4.appendChild(cardsHeading);
      s4.appendChild(mini);
      const timeline = resultTimeline(daily);
      if (timeline) s4.appendChild(timeline);
      const lucky = resultLucky(daily);
      if (lucky) s4.appendChild(lucky);
      const doCard = resultAdvice(t('v2steps.rc41.doToday'), drawnTexts[1].meaning, 'do', 'sprout', 'rc41-do-today');
      if (doCard) s4.appendChild(doCard);
      // 오늘 결과에 전용 주의 문장이 없다. 회사용 주의 문구를 빌려 채우지 않는다.
      s4.appendChild(why);
      if (texts.instrument === 'dice') {
        s4.appendChild(line('t-body rc41-together', rc41Text('v2steps.rc41.together', {
          animal: diceAnimal(trace.flow.day.pillar.branch),
          card1: drawnTexts[0].cardName, card2: drawnTexts[1].cardName, card3: drawnTexts[2].cardName,
        })));
      }
      /* ★★다시 열기 한 장(판 RC33-W 23a · 판정 0428 §5 R5) — 결과 내용 아래(걸음 아님 · 새 슬롯 0).
         새로 뽑은 직후(fresh)에는 서지 않고 그날 문장만 남긴다 · 플래그 꺼짐 = DOM 0 · 저장 0. */
      finalSeen = f.final;
      const revisit = reopenedAtFour ? v2RevisitCard(when, f.final) : null;
      if (revisit) s4.appendChild(revisit);
      /* ★★공유 버튼(판 RC24-L 16a · 0352 §10-5 D4-3) — 결과와 재방문 카드 아래 · 플래그 꺼지면 DOM 0.
         넘기는 것 = 화면에 이미 보인 그 한 문장 + 그 면이 그린 plan 의 날짜(when · 탭 시각 아님). */
      const shareBtn = v2ShareButton('today', todayShareSentence(f.final), when);
      if (shareBtn) s4.appendChild(shareBtn);
      /* ★★맺음 한 줄 + 「홈으로」(판 RC38-UX 25a · 0442 §2 C-7) — 공유하기 **아래**(공유 꺼짐이면 작은 카드 셋 · 회수 카드 아래 그대로).
         글자 = v2steps.doneLine · common.goHome(있던 키) · 링크는 버튼이 아니라 밑줄 없는 글자 링크(#/ = 홈 라우트). */
      const doneLine = line('t-body v2-step__done-line', t('v2steps.doneLine'));
      doneLine.setAttribute('data-role', 'doneLine');
      s4.appendChild(doneLine);
      /* 내일 예고 한 줄(컴프 11d) — 옛 결과 화면에 있던 것을 v2 에도. 날짜 = 이 면이 그린 plan 의 날(when). */
      const tomorrow = tomorrowNoteFor({ pack: discoveryPack, date: when });
      if (tomorrow) { tomorrow.setAttribute('data-role', 'tomorrow'); s4.appendChild(tomorrow); }
      const calendarBtn = v2CalendarButton(when);   // 플래그 v2Calendar 꺼짐 = null
      if (calendarBtn) s4.appendChild(calendarBtn);
      const goHome = document.createElement('a');
      goHome.className = 'v2-step__home-link';
      goHome.setAttribute('href', '#/');
      goHome.setAttribute('data-role', 'goHome');
      goHome.textContent = t('common.goHome');
      s4.appendChild(goHome);
      while (backs.children.length) backs.removeChild(backs.children[0]);
      /* ★뽑은 뒤 걸음 2 요약 줄은 내려간다(5a ② 에 없다) — 머리 알약은 「타로」 하나만 남는다.
         ⚠️최소 DOM 판(`0278-walk`)의 대역에는 removeChild 가 없다 — 그 판은 숨김으로 같은 뜻을 든다. */
      if (typeof s3.removeChild === 'function' && summaryHead.parentNode === s3) s3.removeChild(summaryHead);
      else summaryHead.hidden = true;
      entry?.sync(animate);
      backs.hidden = true;                               // 뒷면은 앞면으로 넘어간다(5a ① → ②)
    };

    let localSelection = { slots: [], cards: [] };
    const chooseCard = (slot) => {
      if (cardsOpen) return { picks: true };
      let state;
      try { state = appendTodayPick(person, when, slot); }
      catch {
        if (!localSelection.slots.includes(slot)) {
          localSelection = { slots: [...localSelection.slots, slot], cards: [...localSelection.cards, deckOrder(personIdOf(person), when)[slot]] };
        }
        state = { selection: localSelection, picks: localSelection.cards.length === 3 ? { spread: SPREAD, cards: localSelection.cards } : null };
      }
      localSelection = state.selection || localSelection;
      return state;
    };
    const mountSelection = () => backs.appendChild(selectionView(localSelection, chooseCard, picks => {
      openCards(picks, true);
      showStep(3);
    }));
    s2.appendChild(to3);
    body.appendChild(s3);
    body.appendChild(s4);

    /* ★①→② 이동 — 0277 §1 이 컴프 글자를 승인했다(걸음 2로). 앞 회차의 임시 표현은 내렸다.
       ⛔글자는 컴프와 바이트 동일이어야 한다 — web/v2StepChrome.test.js 가 컴프 파일과 댄다.
       ★★**s1 안에 둔다**(2026-09-23 · `0299`) — 걸음이 내려갈 때 **그 걸음의 손도 같이** 내려가야 한다
       (밖에 두면 `hidden` 을 따로 챙겨야 하고, 한 군데 빠뜨리면 앞 걸음의 버튼만 남는다).
       ⚠️글자 차례는 안 바뀐다 — 보이는 차례가 `q · invite · 걸음 2로` 로 전과 같다(글자 지문 불변). */
    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'btn btn--primary v2-step__next';
    next.textContent = t('v2steps.toStep2');
    next.addEventListener('click', () => { showStep(2, true); });
    s1.appendChild(next);

    /* ── ★새로고침 복원 — 그날 멈춘 걸음으로(`0299 §2-2` · 10장 §1 ⓒ·§3) ─────────────
       ⛔새 저장 자리를 짓지 않았다: `progress`(ⓒ)·`tool`(ⓑ)은 **장이 적어 둔 칸**이고
         `readAction` 이 처음부터 둘 다 돌려주고 있었다(쓰는 사람이 없었을 뿐이다). */
    const saved = readAction('today', when, null, stampOf(person, person.cal));
    const at = Number(saved.progress && saved.progress.step);
    reopenedAtFour = at === 4;                          // 「④ 를 마치고 다시 연 것」 — 다시 열기 한 장의 유일한 조건(시계 0)
    if (saved.picks) {
      openCards(saved.picks);
      if (reopenedAtFour) {
        const revisit = document.createElement('div'); revisit.className = 'rc41-revisit';
        revisit.appendChild(line('t-caption', t('v2steps.rc41.todayCards')));
        const images = document.createElement('div'); images.className = 'v2-step__mini-deck';
        for (const c of drawnTexts) images.appendChild(cardImage(c.cardId, t(CARD_COPY_KEYS[c.cardId].picture), c.reversed));
        revisit.appendChild(images);
        revisit.appendChild(line('t-body', t('v2steps.rc41.revisit')));
        // 결과 내용 뒤, 기존 재방문 기능들 앞에 둔다. 점수 머리 순서를 복원 때도 유지한다.
        const rest = [...s4.children];
        while (s4.children.length) s4.removeChild(s4.children[0]);
        for (const child of rest) {
          s4.appendChild(child);
          if (child.className.split(' ').includes(texts.instrument === 'dice' ? 'rc41-together' : 'rc41-why')) s4.appendChild(revisit);
        }
      }
    } else {
      localSelection = saved.selection || localSelection;
      mountSelection();
    }            // 카드는 **고른 것이 사실**이다(첫 선택 고정)
    if (saved.tool && saved.tool.opened) revealTool(true);   // 도구를 이미 열었으면 그 장면 그대로(ⓑ)
    // Without daily numbers (birthday with two candidate dates) the earlier screen stays.
    const talkOn = flag('v2TodayTalk') === true && ['ko', 'vi'].includes(getLanguage()) && Boolean(fortunePack);
    if (!talkOn && flag('v2Category4') === true && flag('v2EntryScreens') === true) {
      entry = mountTodayEntry({ body, steps: STEPS, surface, act, react, status: toolLive, backs,
        ready: () => ({ cards: cardsOpen, tool: toolOpened }),
        preview: () => cardImage(drawnTexts[0].cardId, t(CARD_COPY_KEYS[drawnTexts[0].cardId].picture), drawnTexts[0].reversed),
        onResult: () => showStep(4, true),
      });
    }
    showStep(Number.isInteger(at) && at >= 1 && at <= 4 ? at : 1);
    if (talkOn) {
      mountTodayTalk({ body, steps: STEPS, person, when, saved,
        daily: generateDaily({ ...person, mode: person.mode || 'general' }, when, fortunePack),
        getReading: picks => {
          const full = judgeToday(judgeInput(person, when), { tarot: { spread: picks.spread, picks: picks.cards } });
          return { agree: full.final.agree, final: stepFourTexts(pack, full).final, cards: stepThreeTexts(pack, tarotPack, full).map((card, i) => ({ ...card, cardId: full.tarot.positions[i].card.id })) };
        },
        onLegacy: (picks, selection) => {
          if (picks) { openCards(picks); showStep(4, true); return; }
          // Cards chosen in the talk stay chosen on the earlier card step.
          if (selection?.slots.length) {
            localSelection = selection;
            while (backs.children.length) backs.removeChild(backs.children[0]);
            mountSelection();
          }
          showStep(1, true);
        },
        // The talk result counts as seeing today's sentence, same as step 4.
        onSeen: final => {
          const card = reopenedAtFour ? v2RevisitCard(when, final) : null;
          v2RevisitMark(when, final);
          return card;
        },
        // Same share, tomorrow and calendar parts as the foot of step 4; flags decide which appear.
        resultExtras: final => {
          const tomorrow = tomorrowNoteFor({ pack: discoveryPack, date: when });
          tomorrow?.setAttribute('data-role', 'tomorrow');
          return [v2ShareButton('today', todayShareSentence(final), when), tomorrow, v2CalendarButton(when)].filter(Boolean);
        },
      });
    }
  });
  mountSteps();

  return root;
}
