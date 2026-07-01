/**
 * TodayCard — 오늘의 운세 종합(홈 S1) — design.md §5 S1.
 * ScoreGauge(총운) + DomainCard 들(가로 스와이프) + 오늘의 행동 + lucky + 오늘의 케미.
 * 엔진 출력(DailyFortune) 소비만 — band 파생은 자식(toBand call-only). 로직 재구현 0.
 * 불변 #2: 노출 문자열 전부 opts 로 t() 주입(자체 리터럴 0).
 * 불변 #5: 오늘의 케미는 결과 부산물 — 여기선 표시만(저장 강요 없음).
 *
 * @param {object} opts
 * @param {import('../../engine/types.d.ts').DailyFortune} [opts.daily]  엔진 출력
 * @param {string} opts.title                 화면/카드 타이틀(t())
 * @param {string} [opts.placeholder]         미생성 상태 안내(t())
 * @param {(band: string) => string} [opts.bandLabel]     band 라벨 리졸버(t())
 * @param {(domain: string) => string} [opts.domainLabel]  도메인 라벨 리졸버(t())
 * @param {(domain: string) => string} [opts.domainEmoji]  도메인 이모지 리졸버(구조 토큰)
 * @param {string} [opts.overallLabel]        총운 라벨(t())
 * @param {string} [opts.actionLabel]         '오늘의 행동' 섹션 라벨(t())
 * @param {string} [opts.luckyColorsLabel]    행운 색 라벨(t())
 * @param {string} [opts.luckyNumbersLabel]   행운 숫자 라벨(t())
 * @param {string} [opts.luckyMenusLabel]     행운 메뉴 라벨(t())
 * @param {string} [opts.chemistryLabel]      오늘의 케미 섹션 라벨(t())
 * @param {string} [opts.timelineLabel]       시간대 흐름 섹션 라벨(t())
 * @param {(slot: string) => string} [opts.slotLabel]  슬롯 라벨 리졸버(t())
 * @param {string[]} [opts.emphasis]          강조 도메인 키(상황 진입 — 상단/하이라이트, 표시만)
 * @returns {HTMLElement}
 */
import { ScoreGauge } from './ScoreGauge.js';
import { DomainCard } from './DomainCard.js';
import { toBand } from '../../engine/score.js';

/** 도메인 카드 순서(구조 토큰·국가무관). overall 은 게이지로 별도 노출. */
const DOMAIN_ORDER = ['work', 'love', 'money', 'health'];

export function TodayCard({
  daily,
  title,
  placeholder = '',
  bandLabel,
  domainLabel,
  domainEmoji,
  overallLabel = '',
  actionLabel = '',
  luckyColorsLabel = '',
  luckyNumbersLabel = '',
  luckyMenusLabel = '',
  chemistryLabel = '',
  timelineLabel = '',
  slotLabel,
  emphasis,
}) {
  const el = document.createElement('section');
  el.className = 'today-card stack';
  el.setAttribute('aria-label', title);

  if (!daily || !daily.scores) {
    // 미생성 상태(placeholder). 색 없이 텍스트만(크래시 0).
    el.textContent = placeholder;
    return el;
  }

  // ── 총운 게이지 ────────────────────────────────────────────────
  const overall = document.createElement('div');
  overall.className = 'today-card__overall';
  if (overallLabel) {
    const oh = document.createElement('h2');
    oh.className = 'today-card__section-label t-label t-muted';
    oh.textContent = overallLabel;
    overall.appendChild(oh);
  }
  overall.appendChild(
    ScoreGauge({
      score: daily.scores.overall,
      bandLabel,
      size: 'score',
      ariaLabel: overallLabel || title,
    }),
  );
  el.appendChild(overall);

  // ── 도메인 카드(가로 스와이프) ─────────────────────────────────
  //   상황 진입 강조(emphasis): 표시만 — 해당 도메인을 앞으로 재배치 + 하이라이트 속성.
  //   결정론·데이터 불변(점수/fragment 그대로) — 순서·표식만 바뀐다.
  const emphasized = Array.isArray(emphasis) ? emphasis.filter((d) => DOMAIN_ORDER.includes(d)) : [];
  const order = emphasized.length
    ? [...emphasized, ...DOMAIN_ORDER.filter((d) => !emphasized.includes(d))]
    : DOMAIN_ORDER;

  const row = document.createElement('div');
  row.className = 'row-scroll today-card__domains';
  for (const d of order) {
    if (!(d in daily.scores)) continue;
    const card = DomainCard({
      domain: d,
      score: daily.scores[d],
      fragment: daily.fragments ? daily.fragments[d] : undefined,
      label: domainLabel ? domainLabel(d) : d,
      bandLabel,
      emoji: domainEmoji ? domainEmoji(d) : '',
    });
    // 색만으로 의미전달 금지 → 데이터 속성만(스타일은 hairline/톤차, 별도 표식 없이도 순서로 강조).
    if (emphasized.includes(d)) card.setAttribute('data-emphasis', 'true');
    row.appendChild(card);
  }
  el.appendChild(row);

  // ── 시간대별 흐름(Timeline) — pack.timeline 있을 때만(하위호환) ──
  if (Array.isArray(daily.timeline) && daily.timeline.length > 0) {
    const section = document.createElement('div');
    section.className = 'today-card__timeline stack--tight';
    if (timelineLabel) {
      const tl = document.createElement('div');
      tl.className = 'today-card__section-label t-label t-muted';
      tl.textContent = timelineLabel;
      section.appendChild(tl);
    }
    const track = document.createElement('div');
    track.className = 'row-scroll today-card__slots';
    for (const slot of daily.timeline) {
      if (!slot || typeof slot.slot !== 'string') continue;
      track.appendChild(timelineSlot(slot, { slotLabel, bandLabel }));
    }
    section.appendChild(track);
    el.appendChild(section);
  }

  // ── 오늘의 행동(보조 박스·낮은 대비) ───────────────────────────
  if (daily.action && daily.action.text) {
    const action = document.createElement('div');
    action.className = 'box-alt today-card__action';
    if (actionLabel) {
      const al = document.createElement('div');
      al.className = 'today-card__section-label t-label t-muted';
      al.textContent = actionLabel;
      action.appendChild(al);
    }
    const at = document.createElement('p');
    at.className = 't-body';
    at.textContent = daily.action.text;
    action.appendChild(at);
    el.appendChild(action);
  }

  // ── lucky(색/숫자/메뉴) — 결측 필드 개별 가드 ──────────────────
  if (daily.lucky) {
    const lucky = document.createElement('div');
    lucky.className = 'today-card__lucky stack--tight';
    appendLuckyRow(lucky, luckyColorsLabel, daily.lucky.colors);
    appendLuckyRow(lucky, luckyNumbersLabel, daily.lucky.numbers, true);
    appendLuckyRow(lucky, luckyMenusLabel, daily.lucky.menus);
    if (lucky.childElementCount > 0) el.appendChild(lucky);
  }

  // ── 오늘의 케미(부산물·표시만) ─────────────────────────────────
  if (daily.todayChemistry && daily.todayChemistry.line) {
    const chem = document.createElement('div');
    chem.className = 'box-alt today-card__chemistry';
    if (chemistryLabel) {
      const cl = document.createElement('div');
      cl.className = 'today-card__section-label t-label t-muted';
      cl.textContent = chemistryLabel;
      chem.appendChild(cl);
    }
    if (typeof daily.todayChemistry.score === 'number') {
      const cs = document.createElement('span');
      cs.className = 'today-card__chemistry-score num t-label';
      cs.textContent = String(daily.todayChemistry.score);
      chem.appendChild(cs);
    }
    const cline = document.createElement('p');
    cline.className = 't-body';
    cline.textContent = daily.todayChemistry.line;
    chem.appendChild(cline);
    el.appendChild(chem);
  }

  return el;
}

/**
 * 시간대 슬롯 카드 1장: 슬롯 라벨(t()) + 점수 + band chip(색+라벨) + fragment 라인.
 * band 는 engine/score.toBand(call-only)로 파생 — 로직 재구현 0. 색만 의미전달 금지(band 라벨 병행).
 * @param {import('../../engine/types.d.ts').TimelineSlot} slot {slot,score,fragment}
 * @param {object} opts
 * @param {(slot: string) => string} [opts.slotLabel]  슬롯 라벨 리졸버(t())
 * @param {(band: string) => string} [opts.bandLabel]  band 라벨 리졸버(t())
 * @returns {HTMLElement}
 */
function timelineSlot(slot, { slotLabel, bandLabel }) {
  const card = document.createElement('article');
  card.className = 'card today-card__slot';
  card.setAttribute('data-slot', slot.slot);

  const hasScore = typeof slot.score === 'number' && Number.isFinite(slot.score);
  const band = hasScore ? toBand(slot.score) : null;
  if (band) card.setAttribute('data-band', band);

  const head = document.createElement('div');
  head.className = 'today-card__slot-head';
  const name = document.createElement('span');
  name.className = 'today-card__slot-label t-label t-muted';
  name.textContent = slotLabel ? slotLabel(slot.slot) : slot.slot;
  head.appendChild(name);
  card.appendChild(head);

  if (hasScore) {
    const meta = document.createElement('div');
    meta.className = 'today-card__slot-meta';
    const value = document.createElement('span');
    value.className = 'today-card__slot-score num t-score';
    value.textContent = String(slot.score);
    meta.appendChild(value);
    const chip = document.createElement('span');
    chip.className = `band band--${band}`;
    chip.textContent = bandLabel ? bandLabel(band) : band;
    meta.appendChild(chip);
    card.appendChild(meta);
  }

  if (slot.fragment) {
    const line = document.createElement('p');
    line.className = 'today-card__slot-fragment t-body-relaxed';
    line.textContent = slot.fragment;
    card.appendChild(line);
  }

  return card;
}

/**
 * lucky 한 줄(라벨 + 값 칩들). 값 배열이 비었으면 아무것도 추가하지 않는다.
 * @param {HTMLElement} parent
 * @param {string} label   섹션 라벨(t())
 * @param {(string|number)[]} [values]
 * @param {boolean} [numeric]  숫자(tabular) 여부
 */
function appendLuckyRow(parent, label, values, numeric = false) {
  if (!Array.isArray(values) || values.length === 0) return;
  const row = document.createElement('div');
  row.className = 'today-card__lucky-row';
  if (label) {
    const l = document.createElement('span');
    l.className = 'today-card__lucky-label t-caption t-muted';
    l.textContent = label;
    row.appendChild(l);
  }
  const chips = document.createElement('span');
  chips.className = 'today-card__lucky-values';
  for (const v of values) {
    const chip = document.createElement('span');
    chip.className = `today-card__lucky-chip t-label${numeric ? ' num' : ''}`;
    chip.textContent = String(v);
    chips.appendChild(chip);
  }
  row.appendChild(chips);
  parent.appendChild(row);
}
