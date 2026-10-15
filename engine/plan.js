/**
 * `plan` — ★**엔진이 미리 고른 것** (10장 §7 · 09장 §3 · 판정 `0267` 4).
 *
 * ★**한 줄**: `plan` 은 사용자가 하기 전에 엔진이 **결정론으로** 고른 것이다.
 *   **트레이스가 아니고**(09장 §3 이 「트레이스 밖」이라 적었다) **액션 상태도 아니다**(사용자가 한 일이 아니다).
 *   두 장 다 자기 것이 아니라고 읽어 **주인 없는 층**이었고(`0258`), 10장 §7 이 그 그릇이다.
 *
 * ★**왜 이제야 서나** — 규칙은 `0259` 에 이미 다 적혀 있었고 **픽스처**(`tools/measure/0259-plan-fixture.mjs`)
 *   도 서 있었는데 **제품에는 한 줄도 없었다**(실측: `engine/` 0 · `web/` 0). 여덟 회차가 자만 고쳤다.
 *   ⇒ 이 파일이 **생산자**이고, 픽스처는 이제 **이 파일을 수입한다**(⛔두 구현이 나란히 서면 그게 결함이다).
 *
 * ⚠️**이 파일이 드는 것과 안 드는 것**:
 *   · 드는 것 = **고른 것과 고른 이유**(10장 §7-1).
 *   · ⛔**판단값을 안 넣는다** — `favor`·`band`·`yongshin` 은 트레이스 것이다(§7-1 꼬리).
 *   · ⛔**저장을 안 한다** — `localStorage lumi:plan:<face>:<date>` 는 **`web/` 것**이다(§7-2).
 *     엔진은 **순수 함수까지**다. 저장은 정확성이 아니라 **일관성과 비용**을 위한 것이므로(§7-2 꼬리)
 *     엔진이 없어도 값은 같다 — ★그 사실이 곧 픽스처가 묻는 것이다.
 *   · ⛔**`why` 는 화면에 안 나간다**(§7-3) — 트레이스 밖의 **기록**이지 표현이 아니다. 제4조.
 *
 * ⚠️★**이 자가 못 보는 것**(상위 조항 — 재는 범위를 먼저 적는다):
 *   · ★**조건의 「뜻」은 산문에 있고 여기엔 술어로만 있다** — 09장 §3 이 뜻을 고치면 **이 파일은 안 운다**.
 *     장에서 읽어 대조하는 것은 **도구 수 4** 하나이고, 그 대조는 픽스처가 든다(엔진은 파일을 못 읽는다).
 *   · ★**조건 4 의 「첫 방문」을 못 본다** — 저장 상태는 엔진 밖이다. `birthTime unknown` 절반만 본다.
 *   · **분모는 고정이 아니다**(§7-6) — 조건 넷이 독립이라 `candidates.length` 가 날마다 **0~3** 으로 갈린다.
 *     ★**상한은 3 이다**(2026-09-21 · `0269` 가 장을 고쳤다) — 아래 `MAX_CANDIDATES` 의 근거를 봐라.
 *     ⛔「분모 N 하나」로 닫지 마라 — **통마다** 선다(상수 ⑨).
 *   · ★**후보표가 늘면 `mod` 결과가 바뀐다** — `candidates.length` 가 분모다.
 *     ⇒ **후보표(09장 §3)를 고치는 회차는 `plan` 픽스처를 같이 연다.**
 */
import { dayIndex } from './element.js';
import { judgeToday } from './judge.js';

/** ★09장 §3 이 정본인 **도구 넷** — 차례가 후보표 차례다. */
export const INSTRUMENTS = Object.freeze(['dice', 'pendulum', 'crystal', 'almanac']);

/**
 * 후보 0 인 날의 규칙(09장 §3 · 2026-09-17 감독이 정했다).
 * ★**빈 후보표를 숨기지 않는다** — `candidates: []` 를 그대로 적는다(「고른 것과 고른 이유」).
 * ⛔제4조 위반이 아니다 — 도구는 **렌즈**(무엇으로 물어볼까)지 **판단**(무엇이 사실인가)이 아니다.
 */
export const FALLBACK = Object.freeze({ id: 'dice', rule: 'fallback: no candidate' });

/** 후보가 둘 이상일 때의 규칙(10장 §4 — 시드가 아니라 **날짜 결정론**이다). */
export const ROTATION = 'rotation: dayIndex(when) mod N';

/**
 * ★★**같이 설 수 없는 짝** — 09장 §3 의 조건 1·2 는 **한 수**를 본다.
 *
 * 근거(구조 · ⛔표본 아님): `engine/judge.js` 가 `today.favor = flow.day.favor` 로 **같은 객체**를 물린다.
 * ⇒ 조건 1 `|v| >= 2` 와 조건 2 `|v| === 1` 은 같은 `v` 를 보므로 **동시에 참일 수 없다**.
 * ⚠️★**되열림 조건**: 누가 `today.favor` 를 **사본**으로 바꾸면 이 논증이 무너진다 —
 *   `engine/plan.test.js` `T6` 의 첫 줄이 그때 운다(참조 동일을 단언한다).
 */
export const EXCLUSIVE_PAIR = Object.freeze(['dice', 'pendulum']);

/**
 * ★**후보 수의 상한 = 3**(도구 넷 − 같이 못 서는 짝 하나 · 10장 §7-6 · 09장 §3 · `0269`).
 * ⚠️★**통 4 는 「이 격자에 안 나왔다」가 아니라 「구조적으로 못 난다」다** — 두 가지를 한 칸에 섞지 마라.
 * ⛔이 수를 잠글 때는 **이 상수와 대조하지 마라**(상수 ⑩ · 그러면 안 운다) — 장의 글자 `3` 과 대조한다.
 */
export const MAX_CANDIDATES = INSTRUMENTS.length - (EXCLUSIVE_PAIR.length - 1);

/**
 * ★조건 넷 — 09장 §3 **정의대로**. 차례는 `INSTRUMENTS` 와 같다.
 * ⚠️`why` 는 **이 표를 읽는 사람**을 위한 것이고 ⛔`plan` 출력에는 안 들어간다(화면에도 안 나간다 · §7-3).
 */
/*
 * ★★**day 쪽 null 도 「후보 아님」이다**(0315 §12-3 · 09장 §2 규약 7 · 헌법 제3조).
 *   `strength.band === 'uncertain'` 이면 용신이 없고 `today.favor`(= `flow.day.favor` · 같은 객체)가 `null` 이다 —
 *   그 null 은 **「모른다」라는 값**이지 0 이 아니다. 조건 1·2·3 은 그 날 **거짓**이고, 생시 모름이면
 *   조건 4(만세력)만 선다. ⛔0 으로 채우지 않는다 · ⛔`pendulumTilt` 의 throw 는 그대로다(섰다면 후보표 결함).
 *   ⚠️앞 판은 여기서 `favor.value` 를 읽다 던져 `#/v2/today` 가 빈 화면이었다(`engine/plan.test.js` `T12`).
 */
export const CONDITIONS = Object.freeze([
  Object.freeze({
    id: 'dice',
    // `flow.day` 가 이동·변화 신호(favor 절대값 >= 2)
    holds: (t) => !!t.flow.day.favor && Math.abs(t.flow.day.favor.value) >= 2,
  }),
  Object.freeze({
    id: 'pendulum',
    // `today.favor.band` 가 경계(값 +-1) — 예/아니오가 뜻이 있는 날
    holds: (t) => !!t.today.favor && Math.abs(t.today.favor.value) === 1,
  }),
  Object.freeze({
    id: 'crystal',
    // `today.context` 에 `daeun`/`year` 가 `day` 와 부호 반대 — 숨은 신호가 실제로 있는 날
    holds: (t) => {
      if (!t.today.favor) return false;                     // ⛔day null 도 「후보 아님」(위 주석)
      const day = Math.sign(t.today.favor.value);
      if (day === 0) return false;
      return (t.today.context || []).some((layer) => {
        if (layer.layer !== 'daeun' && layer.layer !== 'year') return false;
        if (!layer.favor) return false;                     // ⛔null 은 「후보 아님」이지 0 이 아니다
        const other = Math.sign(layer.favor.value);
        return other !== 0 && other !== day;
      });
    },
  }),
  Object.freeze({
    id: 'almanac',
    // 첫 방문 · `input.confidence.birthTime = unknown` — ⚠️앞 절반은 엔진 밖이다(헤더)
    holds: (t) => t.input.confidence.birthTime === 'unknown',
  }),
]);

/**
 * ★**펜듈럼의 기울기** — 09장 §3(2026-09-21 · `0277` 이 장에 박았다).
 *
 * 펜듈럼이 서는 날은 **`today.favor` 값이 ±1 인 날뿐**이다(후보표 조건 2) ⇒ ★**기울기는 그 부호다**:
 *   **+1 → `'yes'`**(순조) · **−1 → `'no'`**(조심).
 *
 * ⛔**0 인 날에는 펜듈럼이 서지 않는다** — 섰다면 **후보표 결함**이다. 기울기를 **지어내지 말고 던진다**
 *   (「모르면 터진다」 · 폴백으로 덮으면 조용한 오답이 된다).
 * ⛔난수 0 · 같은 날 같은 기울기(10장 §7-4).
 *
 * ⚠️★**제4조** — 기울기는 **오늘의 결**이지 사용자가 속으로 품은 물음(`{q_pend}`)의 **답이 아니다**.
 *   화면이 「당신 물음의 답은 예」로 읽히면 그때가 위반이다(물음은 렌즈 · 제5조-b).
 *   컴프 `4b` 는 예·아니오를 **배지 상태**로만 그리고 「채울 문구가 없습니다」라 적었다 — 그 선을 넘지 않는다.
 *
 * @param {object} trace `judgeToday(...)` 가 낸 것
 * @returns {'yes'|'no'}
 */
export function pendulumTilt(trace) {
  const v = trace && trace.today && trace.today.favor ? trace.today.favor.value : undefined;
  if (v === 1) return 'yes';
  if (v === -1) return 'no';
  throw new Error(`plan: pendulum stands only on favor +-1, got ${v} (09 §3 candidate-table defect)`);
}

/**
 * ★**핵심** — 트레이스 하나와 `when` 에서 `plan` 을 **정의대로** 짓는다(10장 §7-1 의 꼴 그대로).
 *
 * @param {object} trace `judgeToday(...)` 가 낸 것
 * @param {string} when 'YYYY-MM-DD'
 * @returns {{instrument: {id: string, why: {candidates: string[], rule: string, picked: string}}}}
 */
export function planFromTrace(trace, when) {
  const candidates = CONDITIONS.filter((c) => c.holds(trace)).map((c) => c.id);
  if (!candidates.length) {
    return { instrument: { id: FALLBACK.id, why: { candidates: [], rule: FALLBACK.rule, picked: FALLBACK.id } } };
  }
  const picked = candidates[dayIndex(when) % candidates.length];
  return { instrument: { id: picked, why: { candidates, rule: ROTATION, picked } } };
}

/**
 * 사람 + 날짜 → `plan`. ⛔저장을 안 본다 — **저장이 없어도 같은 값**이 나온다(§7-2 꼬리).
 * @param {{birth: string, hour?: number}} person
 * @param {string} when 'YYYY-MM-DD'
 */
export function planFor(person, when) {
  const input = { birth: person.birth, hour: person.hour, when };
  /* ★음력 메타를 실은 사람이면 그대로 넘긴다(판정 `0360` §11-5 · Q-4) — 없으면 옛 서명과 같은 입력이다. */
  for (const k of LUNAR_KEYS) if (person[k] !== undefined) input[k] = person[k];
  return planFromTrace(judgeToday(input, {}), when);
}

/** `planFor` 가 `judgeToday` 로 넘기는 음력 칸(11장 §2 input 행). */
const LUNAR_KEYS = Object.freeze(['calendar', 'leapMonth', 'lunarDate', 'birthCandidates']);
