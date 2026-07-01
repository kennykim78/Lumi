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
 * @returns {HTMLElement}
 */
import { ScoreGauge } from './ScoreGauge.js';
import { DomainCard } from './DomainCard.js';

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
  const row = document.createElement('div');
  row.className = 'row-scroll today-card__domains';
  for (const d of DOMAIN_ORDER) {
    if (!(d in daily.scores)) continue;
    row.appendChild(
      DomainCard({
        domain: d,
        score: daily.scores[d],
        fragment: daily.fragments ? daily.fragments[d] : undefined,
        label: domainLabel ? domainLabel(d) : d,
        bandLabel,
        emoji: domainEmoji ? domainEmoji(d) : '',
      }),
    );
  }
  el.appendChild(row);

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
