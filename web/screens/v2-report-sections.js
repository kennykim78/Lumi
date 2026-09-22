// 뼈대 — 리포트 면(층을 순서대로 펼친다) · 판정 0282 §3 · 규칙 0278 §4
//
// ★문 뒤에 세운다 — 링크 없는 별도 라우트(#/v2/report). ⛔v1 #/report 무접촉.
//
// ★이 면은 **걸음이 없다**(09장 §2-b·§2-d): 걸음 0 · 액션 0 · 도구 0.
//   층을 **차례대로** 펼치는 자리만 있다 ⇒ 하네스가 셀 「걸음」도 없다(완주 표에서 면이 다르다).
//
// ⚠️★★**리포트는 재렌더다**(15장 §0 v2 · 09장 §2-d 꼬리) — 슬롯들은 **저장된 트레이스**를 읽어야 한다.
//   그런데 v2 에는 트레이스를 **저장하는 자리가 아직 없다**(planStore·actionStore 는 그 날의 고름만 든다).
//   ⇒ 이 뼈대는 **지금 계산한 트레이스**를 편다. 그건 「재렌더」가 아니므로 **표지를 단다**(reportStored).
//   ⛔저장 자리를 여기서 지어내지 않는다 — 15장 자리다.
//
// ⚠️★이 파일 주석에 backtick 을 안 쓴다 — qa-gate 의 screen literal 검사가
//   backtick 을 문자열 구분자로 읽어서 주석 속 한글을 노출 리터럴로 센다.

import { t } from '../i18nClient.js';
import { loadV2Pack } from '../v2Pack.js';
import { judgeToday } from '../../engine/judge.js';
import { reportSections, fillOrMark, R_INPUT, R_FLOW } from '../v2ReportKeys.js';
import { pillarName, dayStemName, PACK as GANJI_PACK } from '../v2Ganji.js';
import { SKELETON_ATTR, line, mark } from './v2-skeleton-bits.js';

/** 이 화면이 쓰는 팩 이름 하나. */
export const PACK = 'report';

/** ★바깥이 읽는 자리 — 섹션 하나의 표지(하네스가 이 이름으로 센다). */
export const SECTION_ATTR = 'data-report-section';

export { SKELETON_ATTR };

/**
 * 섹션마다의 글자 — ⛔DOM 없음(그래서 시험이 이 함수를 바로 잰다).
 *
 * 돌려주는 줄: `{id, lines:[{text, unfilled}], skipped:boolean, why}`.
 * ★`skipped` = **섹션째 없다**(09장 §2-d 「빈 섹션 0」). ⛔빈 칸으로 그리지 않는다.
 *
 * @param {Record<string,string>} pack loadV2Pack('report') 결과
 * @param {object} trace 11장 트레이스
 */
export function reportTexts(pack, trace, ganjiPack = null, elementLabel = undefined) {
  if (!pack || typeof pack !== 'object') throw new TypeError('v2-report-sections: pack is required');
  const pick = (key) => {
    const v = pack[key];
    /* ★모르면 터진다 — 팩에 없는 키를 빈 칸으로 때우지 않는다. */
    if (typeof v !== 'string') throw new Error(`v2-report-sections: pack key missing '${key}'`);
    return v;
  };
  /* ★채울 수 있는 것만 채운다 — **사실을 옮기는 것**이지 고르는 것이 아니다(제4조).
     ★★간지 이름이 **04장에 박혔다**(2026-09-22 · `0286` §1-ⓑ) ⇒ `{pillar}`·`{dayStem}` 도 채운다
     (`web/v2Ganji.js` · 팩 `ganji` · 오행 글자는 i18n 에 이미 있다). ⛔글자를 지어내지 않았다. */
  const values = { birthDate: trace.input.birthDate, when: trace.when || trace.input.when };
  /* ⚠️오행 글자는 **주입**이다(기본값 = i18n) — `t()` 는 브라우저 밖에서 키를 그대로 준다(`v2Ganji` 머리). */
  if (ganjiPack) {
    values.dayStem = elementLabel
      ? dayStemName(ganjiPack, trace.natal.dayStem, elementLabel)
      : dayStemName(ganjiPack, trace.natal.dayStem);
  }
  /* ★★자리표시 **이름을 팩에서 읽는다**(⛔코드가 한글을 들지 않는다 · 불변 #2).
     `{r_input}` 문장은 자리가 하나다 — 그 이름이 무엇이든 **받은 것**으로 채운다.
     ⚠️자리가 둘 이상이 되면 **첫 자리만** 채워지고 나머지는 「빈 값」 자가 센다(조용히 안 넘어간다). */
  const inputSlot = (String(pack[R_INPUT] || '').match(/\{([^{}]+)\}/) || [])[1];
  if (inputSlot) values[inputSlot] = receivedText(trace);

  /* ★★**운 네 줄은 줄마다 다른 기둥**이다(09장 §2-d `{r_flow}`: 대운·세운·월운·일진) ⇒
     `{pillar}` 를 **줄마다** 채운다. ⛔한 값으로 네 줄을 채우면 네 줄이 같은 것을 말한다.
     ⚠️대운 줄은 `flow.daeun.current` 가 있을 때만 서고(`reportSections` 가 건다),
     `{startAge}`·`{endAge}` 는 그때 **그 줄에서만** 쓰인다. */
  const flowValue = (key) => {
    if (!ganjiPack) return {};
    const f = trace.flow;
    const cur = f.daeun && f.daeun.current;
    if (key === R_FLOW[0] && cur) {
      return { pillar: pillarName(ganjiPack, cur.pillar), startAge: cur.startAge, endAge: cur.endAge };
    }
    if (key === R_FLOW[1]) return { pillar: pillarName(ganjiPack, f.year.pillar) };
    if (key === R_FLOW[2]) return { pillar: pillarName(ganjiPack, f.month.pillar) };
    if (key === R_FLOW[3]) return { pillar: pillarName(ganjiPack, f.day.pillar) };
    return {};
  };

  return reportSections(trace).map((s) => {
    const keys = s.keys || (s.key ? [s.key] : []);
    return {
      id: s.id,
      skipped: keys.length === 0,
      why: s.why || null,
      lines: keys.map((k) => ({ key: k, ...fillOrMark(pick(k), { ...values, ...flowValue(k) }) })),
    };
  });
}

/**
 * ★**받은 것** — `{받은 항목}` 자리에 들어갈 글자(09장 §2-d `{r_input}` 「받은 것을 그대로」).
 *
 * ⛔새 문구 0 — 라벨은 **이미 있는 키**를 쓴다(`birth.label` · `onboarding.hourRow` ·
 *   생시 이름은 `saju.hourOptions` 의 12 시진 = 사람이 **고른 그 목록**이다).
 * ⛔안 받은 것은 **안 적는다** — 「모른다고 한 것」은 `{r_precision}` 이 맡는다(같은 말을 두 곳에서 안 한다).
 * ⚠️시진 번호는 엔진 규약 `((h+1)>>1)%12` 로 낸다 — 라벨 차례가 그 차례다(`web/app.js HOUR_BRANCH_VALUES`).
 */
export function receivedText(trace) {
  const got = [`${t('birth.label')} ${trace.input.birthDate}`];
  const h = trace.input.birthTime;
  if (typeof h === 'number') {
    const names = t('saju.hourOptions');
    const name = Array.isArray(names) ? names[((h + 1) >> 1) % 12] : null;
    /* ⛔이름을 못 찾으면 **번호를 쓰지 않는다** — 그 자리는 비워 두고 자가 세게 둔다(조용한 오답 금지). */
    if (name) got.push(`${t('onboarding.hourRow')} ${name}`);
  }
  return got.join(' · ');
}

/**
 * 화면을 그린다. ⛔라우터 말고는 아무도 안 부른다(링크 0).
 *
 * @param {{birth:string, hour?:number}} person
 * @param {string} when 'YYYY-MM-DD'
 */
export function renderV2ReportSections(person, when) {
  const root = document.createElement('section');
  root.className = 'v2-report';
  root.setAttribute('data-subject', 'self');            // 주어 격자 — 혼자 보는 리포트는 1인칭

  /* ★면 제목 글자가 컴프·팩에 없다 ⇒ 표지(`reportChrome`). */
  root.appendChild(mark('reportChrome', 'reportTitle'));

  const body = document.createElement('div');
  body.className = 'v2-report__body';
  root.appendChild(body);

  Promise.all([loadV2Pack(PACK), loadV2Pack(GANJI_PACK)]).then(([pack, ganjiPack]) => {
    if (!pack || !ganjiPack) { body.appendChild(mark('reportChrome', 'packMissing')); return; }
    const trace = judgeToday({ birth: person.birth, hour: person.hour, when }, {});
    trace.when = when;

    for (const s of reportTexts(pack, trace, ganjiPack)) {
      const sec = document.createElement('div');
      sec.className = `v2-report__section v2-report__section--${s.id}`;
      sec.setAttribute(SECTION_ATTR, s.id);
      if (s.skipped) {
        /* ★**섹션째 없다**(09장 §2-d) — 그래도 **왜 없는지**는 뼈대 단계에서 보이게 둔다.
           ⛔사용자 글자가 아니라 표지다. 정본이 오면 이 표지가 내려간다. */
        sec.setAttribute('data-skipped', '1');
        sec.appendChild(mark('reportEmpty', s.id));
        body.appendChild(sec);
        continue;
      }
      for (const l of s.lines) {
        sec.appendChild(line('t-body v2-report__line', l.text));
        /* ★못 채운 자리표시는 **이름을 세어** 표지로 낸다(⛔간지 이름을 지어내지 않는다). */
        for (const name of l.unfilled) sec.appendChild(mark('reportFills', name));
      }
      body.appendChild(sec);
    }

    /* ★이 판이 **저장된 것을 읽은 게 아니다** — 리포트의 성질(재렌더)이 아직 안 섰다. */
    body.appendChild(mark('reportStored', 'r_pin'));
  });

  return root;
}
