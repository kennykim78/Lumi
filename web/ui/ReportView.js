import { v2ArtFold } from '../flags.js';
/**
 * ReportView — 유료 관계 리포트(S · 결제 후) 실본문 카드.
 * 엔진 출력(PairwiseReport)을 소비만 한다(engine 로직 재구현 금지).
 *
 * V6-4b 코치 모드(콤프 1e "유료 리포트 · 코치 모드" 구조 그대로):
 *   ① 코치 TL;DR 히어로(최상단·유일 elevation.float) = 페어 마스코트 + "나 × 상대" 캡션 → eyebrow
 *      "이번 주 코치 · {상대}님" → 점수행(밴드닷+큰숫자+등급) → 요약 문단(hero) → progress →
 *      이번 주 행동 콜아웃(good bg + [복사]·report_coach_send 복사경로 재사용).
 *   ② 3줄 요약 = 흰 카드 · 밴드닷 + reasons 상위 3의 첫 문장(발명 0 · reasons 부재 시 단일 문단 폴백).
 *   ③ 그 아래 15섹션을 5그룹 <details> 접기(총평·시간의 흐름 2그룹 펼침) — 전 섹션 접근(아카이브).
 *      그룹(콤프 매핑·KEY 보존): overview→총평(hero) · phases→시간의 흐름(스파크라인+주/달) ·
 *      strengths→다섯 신호(breakdown·오행·근거) · advice→대화 가이드(advice·dialog) ·
 *      forecast→기록(summary·strengths·frictions·국면·hourHabit·numPair).
 *   콘텐츠 삭제 0 — 기존 15섹션 본문은 그룹에 전량 보존, 재구성/접기만.
 *
 * W3-2 차트 3종(charts.js 순수 SVG · 리포트 전속): breakdown 5축=sortedBars ·
 *   오행 관계=elementDiagram(report.element aToB/bToA) · forecast 7일=sparkline(opts.forecastPoints).
 *
 * 불변 #2: 모든 노출 문자열은 opts 로 주입(t() 값) — 자체 한글/영문 리터럴 0.
 * design.md 토큰만(인라인 hex 0). 신규 섹션 text 는 호출부가 슬롯 해소(resolveSlots)
 * + 조사 해소(applyLocaleText)를 마친 값을 넣는다(엔진/콘텐츠 불변).
 *
 * @param {object} opts
 * @param {import('../../engine/types.d.ts').PairwiseReport} [opts.report]
 * @param {string} opts.title  카드 aria-label(t('report.paid'))
 * @param {string} [opts.scoreLabel]  점수 캡션(t('couple.scoreLabel'))
 * @param {(band: string) => string} [opts.bandLabel]  band 라벨 리졸버
 * @param {(sectionId: string) => string} [opts.sectionLabel]  4섹션 제목 리졸버(report.section 키)
 * @param {string} [opts.reasonsTitle]  R근거 심층 블록 제목(t('report.reasons.title'))
 * @param {(axis: string) => string} [opts.reasonLabel]  축 라벨 리졸버(relaxes.{axis})
 * @param {string} [opts.empty]  섹션 없음 안내(t('report.placeholder')) — 팩 404 graceful
 * @param {Record<string,string>} [opts.labels]  신규 섹션 제목 맵(t 주입)
 * @param {{recommend:string, avoid:string}} [opts.dialogLabels]  대화 처방 하위 라벨
 * @param {(direction:string)=>string} [opts.breakdownDirLabel]  기여 방향 라벨(up/flat/down)
 * @param {string} [opts.hourBadge]  시주 정밀 배지(t('report.hourHabit.badge'))
 * @param {string} [opts.lensTitle]  카테고리 렌즈 콜아웃 제목 — report.lens 있을 때만
 * @param {string} [opts.focusBadge]  핵심 국면 배지 — lens.focus 매칭 phase **헤더**에 1개
 * @param {string} [opts.lensPhaseBadge] 렌즈 콜아웃 안 우측 배지 = 국면 이름(연애·우정·업무 · 컴프 6h)
 * @param {boolean} [opts.archiveMode] 아카이브(재열람) 모드 — 5그룹 전부 기본 펼침(컴프 6h "15섹션 펼침").
 *   ★ 기본값 false 유지가 중요하다: openByDefault 가 GA4 `section_expand`(분석사전 #17) 발화 조건을
 *   직접 결정하므로 전 모드 펼침으로 바꾸면 토글 지표가 소리 없이 사라진다. 최초 열람(1e)은 현행 접힘.
 * @param {Record<string,string>} [opts.coachLabels]  코치 TL;DR 라벨(eyebrow="이번 주 코치 · {상대}님"·weekLabel·progressAria) + 콜아웃 본문(weekAction = 짧은 명령문) + 콜아웃 복사 라벨(copyLabel·copiedLabel·copyAriaLabel · category:'report_coach_send' 재사용)
 * @param {string} [opts.locale]  콘텐츠 로케일(조사 해소 분기용) — 발신 CTA ActionMentCard 로 전달. 본문은 이미 해소됐으므로 사실상 no-op(안전)
 * @param {Record<string,string>} [opts.groupLabels]  섹션 그룹 제목(overview·strengths·phases·advice·forecast)
 * @param {object} [opts.chartLabels]  차트 라벨(breakdownAria·elementTitle·elementAria·elementLabels·forecastTitle·forecastAria)
 * @param {Array<{value:number}>} [opts.forecastPoints]  forecast 스파크라인 시리즈(app.js 결정론 재계산)
 * @param {Array<{label:string, today:boolean}>} [opts.forecastDays]  점마다의 요일 칸(없으면 줄 생략)
 * @param {string} [opts.versionStamp]  O7 결과 버전 각주(하단·작게). 빈 문자열 → 미표시
 * @param {{self:string, target:string, selfLabel?:string, targetLabel?:string, caption?:string}} [opts.heroMascots]
 *   P4a 코치 TL;DR 히어로 페어 마스코트 — self/target=MASCOT_KINDS 문자열(신원/PII 미인지·kind만).
 *   부재(비코치 caller) → 미렌더. 라벨/캡션은 호출부가 t() 로 주입(하드코딩 0·비PII).
 * @returns {HTMLElement}
 */
import { sortedBars, elementDiagram, sparkline } from './charts.js';
// 1e 코치 TL;DR progress bar 의 band 색 파생 — 엔진 무접촉(call-only · ScoreGauge 와 동일 파생원).
import { toBand } from '../../engine/score.js';
// P4a 코치 히어로 페어 마스코트(콤프 1e) — kind 문자열만 주입받아 렌더(신원/PII 미인지).
import { Mascot } from './mascot.js';
// E-2: 코치 리포트를 "행동으로 종결"시키는 최하단 발신 CTA — 무료 플로우와 동일 복사 어포던스 재사용.
import { ActionMentCard } from './ActionMentCard.js';
// F2: 접기 그룹 아이콘을 이모지 → 컴프 톤 구조 글리프(인라인 SVG)로 이식(표시 계층만).
import { sectionIcon } from './sectionIcon.js';
import { applyLocaleText } from '../localeText.js';

/* P5→F2 코치 접기 그룹 아이콘(구조 글리프 · 번역 대상 아님 · aria-hidden).
 * 이모지(🌤🌿🌗💬🗓) → sectionIcon 도형: 총평=문서·강약=다섯신호·국면=시간흐름·대화=말풍선·예보=기록(책갈피). */
const GROUP_ICON = {
  overview: 'report-overview',
  strengths: 'report-signals',
  phases: 'report-timeline',
  advice: 'report-dialog',
  forecast: 'report-record',
};

export function ReportView(opts) {
  const {
    report,
    title,
    scoreLabel = '',
    bandLabel,
    sectionLabel,
    reasonsTitle = '',
    reasonLabel,
    empty = '',
    labels = {},
    dialogLabels = {},
    breakdownDirLabel,
    hourBadge = '',
    lensTitle = '',
    focusBadge = '',
    lensPhaseBadge = '',
    archiveMode = false,
    coachLabels = {},
    groupLabels = {},
    groupHelp = {},
    groupHelpArchive = {},
    groupHelpMore = {},
    chartLabels = {},
    forecastPoints,
    forecastDays = [],
    versionStamp = '',
    locale = 'ko',
    heroMascots = null,
  } = opts || {};

  const el = document.createElement('section');
  el.className = 'card report-view stack--loose stack';
  el.setAttribute('aria-label', title);

  if (!report) {
    // 리포트 부재(비정상 진입) — 크래시 없이 안내만.
    el.textContent = empty;
    return el;
  }

  // 앵커 id 인스턴스 유일화(같은 페이지 중복 렌더 시 충돌 방지).
  const uid = `r${++ReportView._seq}`;

  /* ── 헬퍼: 제목 + 본문 문단 1개짜리 섹션 노드 반환(text 빈 → null). ─────────────
   * badgeText 주어지면 제목 옆 배지 1개(핵심 국면 강조) — 색만 의미전달 금지(텍스트 병기).
   * captionText(선택·가산) = 제목 아래 캡션 1줄. 어휘 직관성(§4): 제목은 일상어,
   * 비유·정통어(생명수/Life Path 등) 병기는 캡션 층에서. 미전달 시 기존 렌더와 동일. */
  function sectionNode(key, labelText, text, badgeText, captionText) {
    if (!text) return null;
    const block = document.createElement('article');
    block.className = 'report-view__section stack--tight stack';
    block.id = `${uid}-${key}`;

    const heading = document.createElement('h3');
    heading.className = 'report-view__section-title t-h2';
    heading.textContent = labelText;

    if (badgeText) {
      block.className += ' report-view__section--focus';
      const head = document.createElement('div');
      head.className = 'report-view__section-head';
      head.appendChild(heading);
      const badge = document.createElement('span');
      badge.className = 'report-view__badge report-view__badge--focus t-label';
      badge.textContent = badgeText;
      head.appendChild(badge);
      block.appendChild(head);
    } else {
      block.appendChild(heading);
    }

    if (captionText) {
      const cap = document.createElement('p');
      cap.className = 't-caption t-muted';
      cap.textContent = captionText;
      block.appendChild(cap);
    }

    const p = document.createElement('p');
    p.className = 'report-view__section-body t-body-relaxed';
    p.textContent = text;
    block.appendChild(p);
    return block;
  }

  /* ── 헬퍼: 문장 1개 발췌(3줄 요약용) — 첫 종결부호까지. 부재/무종결 → 원문 그대로(발명 0). ── */
  function firstSentence(text) {
    const s = String(text || '').trim();
    if (!s) return '';
    const parts = s.split(/(?<=[.!?。])\s+/);
    return parts[0] || s;
  }

  /* ── 헬퍼: 차트 홀더(순수 SVG 문자열을 innerHTML 로 주입). ─────────────────── */
  function chartHolder(svg) {
    const holder = document.createElement('div');
    holder.className = 'chart-holder';
    holder.innerHTML = svg; // charts.js 가 라벨/aria esc(순수·토큰만)
    return holder;
  }

  // 섹션 텍스트 맵(레거시 4섹션 — id 로 접근).
  const sections = Array.isArray(report.sections) ? report.sections : [];
  const secMap = {};
  for (const s of sections) if (s && s.text) secMap[s.id] = s.text;
  const hasLegacy = Object.keys(secMap).length > 0;

  // ── 카테고리 렌즈 콜아웃(2b) — 리포트 최상단. report.lens 있을 때만(부재 → 미렌더·회귀 0).
  const lens = report.lens;
  if (lens && lens.text) {
    const lensBox = document.createElement('aside');
    lensBox.className = 'report-view__lens';
    lensBox.id = `${uid}-lens`;
    if (lensTitle) {
      const lTitle = document.createElement('div');
      lTitle.className = 'report-view__lens-title t-label t-muted';
      lTitle.textContent = lensTitle;
      lensBox.appendChild(lTitle);
    }
    const lBody = document.createElement('p');
    lBody.className = 'report-view__lens-body t-body-relaxed';
    lBody.textContent = lens.text;
    lensBox.appendChild(lBody);
    // 컴프 6h(RC3-3): 국면 배지 1개를 콜아웃 **안 우측**에 둔다. 본문 phase 헤더 배지는 그대로 —
    //   같은 focus 를 두 자리에서 보여주는 게 컴프 의도(상단=관점 요약 / 본문=해당 국면 표시).
    //   focusBadge 부재(렌즈만 있고 배지 문구 없음) → 배지 행 자체를 만들지 않는다.
    if (lensPhaseBadge) {
      const row = document.createElement('div');
      row.className = 'report-view__lens-badge-row';
      const badge = document.createElement('span');
      badge.className = 'report-view__lens-badge';
      badge.textContent = lensPhaseBadge;
      row.appendChild(badge);
      lensBox.appendChild(row);
    }
    el.appendChild(lensBox);
  }

  /* ══════════════════════════════════════════════════════════════════════
   * ① 코치 TL;DR 히어로(콤프 1e) — 리포트 유일의 elevation.float(선물처럼 살짝 떠오름).
   *   페어 마스코트 + "나 × 상대" 캡션 → eyebrow → 점수행(밴드닷+큰숫자+등급) → 요약 문단
   *   → progress → 이번 주 행동 콜아웃(good bg + 복사). 게이지(ScoreGauge)는 콤프대로 점수행으로 교체.
   * ══════════════════════════════════════════════════════════════════════ */
  const tldr = document.createElement('section');
  tldr.className = 'report-tldr card';
  tldr.id = `${uid}-tldr`;

  const hasScore = typeof report.score === 'number' && Number.isFinite(report.score);
  const band = hasScore ? toBand(report.score) : null;

  // 페어 마스코트(콤프 1e) — self+target 마스코트 + "나 × 상대" 캡션. heroMascots 있을 때만
  //   (유료 코치 리포트만 주입 · 비코치 caller → 미렌더·빈 블록 0). kind 문자열만·PII 미인지.
  if (heroMascots && heroMascots.self && heroMascots.target) {
    const pair = document.createElement('div');
    pair.className = 'report-tldr__pair';
    const mascotRow = document.createElement('div');
    mascotRow.className = 'report-tldr__pair-mascots';
    mascotRow.appendChild(
      Mascot({ kind: heroMascots.self, size: 52, label: heroMascots.selfLabel || '' }),
    );
    mascotRow.appendChild(
      Mascot({ kind: heroMascots.target, size: 52, label: heroMascots.targetLabel || '' }),
    );
    pair.appendChild(mascotRow);
    if (heroMascots.caption) {
      const cap = document.createElement('div');
      cap.className = 'report-tldr__pair-caption t-label';
      cap.textContent = heroMascots.caption;
      pair.appendChild(cap);
    }
    tldr.appendChild(pair);
  }

  // eyebrow "이번 주 코치 · {상대}님"(primary 700 · 콤프 1e). 호출부가 상대 표시명으로 이미 조립.
  if (coachLabels.eyebrow) {
    const eb = document.createElement('div');
    eb.className = 'report-tldr__eyebrow t-label';
    eb.textContent = coachLabels.eyebrow;
    tldr.appendChild(eb);
  }

  // 점수행(콤프 1e) — 밴드 닷 + 큰 점수(t-display) + 등급 라벨. 색만 의미전달 금지(닷 옆 숫자·라벨 병기).
  if (hasScore) {
    const row = document.createElement('div');
    row.className = 'report-tldr__score-row';
    if (scoreLabel) row.setAttribute('aria-label', `${scoreLabel} ${report.score}`);
    const dot = document.createElement('span');
    dot.className = `band-dot-swatch band-dot-swatch--${band}`;
    const num = document.createElement('span');
    num.className = 'report-tldr__score num t-display';
    num.textContent = String(report.score);
    const tier = document.createElement('span');
    tier.className = 'report-tldr__tier t-body t-muted';
    tier.textContent = bandLabel ? bandLabel(band) : band;
    row.append(dot, num, tier);
    tldr.appendChild(row);
  }

  // 요약 문단(콤프 1e · 16px) = hero 총평 첫 문장(한 줄 평결). 아카이브 총평 그룹은 나머지 문장(heroNode).
  if (report.hero) {
    const summary = document.createElement('p');
    summary.className = 'report-tldr__summary t-body-relaxed';
    summary.textContent = firstSentence(report.hero);
    tldr.appendChild(summary);
  }

  // progress bar(콤프 1e · 0-100 · 점수% · band 데이터 색) — 눈금 + aria(색만 의미전달 금지 → 점수행 병행).
  if (hasScore) {
    const prog = document.createElement('div');
    prog.className = 'report-tldr__progress';
    const scale = document.createElement('div');
    scale.className = 'report-tldr__progress-scale t-caption t-faint';
    const lo = document.createElement('span');
    lo.className = 'num';
    lo.textContent = '0';
    const hi = document.createElement('span');
    hi.className = 'num';
    hi.textContent = '100';
    scale.append(lo, hi);
    const track = document.createElement('div');
    track.className = 'report-tldr__progress-track';
    if (coachLabels.progressAria) {
      track.setAttribute('role', 'img');
      track.setAttribute('aria-label', coachLabels.progressAria.replace('{score}', String(report.score)));
    }
    const fill = document.createElement('div');
    fill.className = `report-tldr__progress-fill report-tldr__progress-fill--${band}`;
    fill.style.width = `${report.score}%`;
    track.appendChild(fill);
    prog.append(scale, track);
    tldr.appendChild(prog);
  }

  // 이번 주 행동 콜아웃(콤프 1e/6h · good bg 카드 + 라벨 + 행동문 + [복사]).
  //   복사 = 기존 report-coach-send/ActionMentCard 복사경로 재사용(category:'report_coach_send' 유지 →
  //   GA4 계약 무변경).
  //   ★ 정본 = coachLabels.weekAction(짧은 명령문 셀 · 캘러가 report.weekAction 팩에서 결정론 픽).
  //     컴프 6h 는 "먼저 안부 묻기" 같은 한 줄 행동이다. forecast.week(4문장 예보 문단)를 쓰면
  //     아래 "이번 주 예보" 섹션과 글자 그대로 중복되고 [복사]가 문단을 통째로 복사한다.
  //   폴백 순서는 팩 미보유(구 로케일·오프라인 캐시) 대비로만 유지 — 회귀 0.
  const weekAction = coachLabels.weekAction
    || (report.forecast && report.forecast.week)
    || (report.dialog && report.dialog.recommend) || '';
  if (weekAction) {
    const callout = document.createElement('div');
    callout.className = 'report-tldr__callout';
    if (coachLabels.weekLabel) {
      const lab = document.createElement('div');
      lab.className = 'report-tldr__callout-label t-label';
      lab.textContent = coachLabels.weekLabel;
      callout.appendChild(lab);
    }
    callout.appendChild(
      ActionMentCard({
        mentText: weekAction,
        copyText: weekAction,
        locale,
        title: '',
        copyLabel: coachLabels.copyLabel || '',
        copiedLabel: coachLabels.copiedLabel || '',
        copyAriaLabel: coachLabels.copyAriaLabel || '',
        category: 'report_coach_send',
      }),
    );
    tldr.appendChild(callout);
  }
  el.appendChild(tldr);

  /* ── 3줄 요약(콤프 1e) — 흰 카드 · 밴드닷 + 문장 3. 원문 = reasons 상위 3의 첫 문장(발명 0).
   *   닷 색 = 해당 축의 breakdown 방향(up→good·flat→mid·down→caution) 파생(없으면 총 band).
   *   reasons 부재(구 리포트) → 단일 요약 문단 폴백(하위호환). ─────────────────────── */
  const summaryReasons = (Array.isArray(report.reasons) ? report.reasons : [])
    .filter((r) => r && r.text)
    .slice(0, 3);
  if (summaryReasons.length) {
    const axisDir = {};
    for (const b of Array.isArray(report.breakdown) ? report.breakdown : []) if (b) axisDir[b.axis] = b.direction;
    const DIR_BAND = { up: 'good', flat: 'mid', down: 'caution' };
    const card = document.createElement('section');
    card.className = 'report-coach-summary card stack--tight stack';
    card.id = `${uid}-summary3`;
    for (const r of summaryReasons) {
      const rowBand = DIR_BAND[axisDir[r.axis]] || band || 'mid';
      const rowEl = document.createElement('div');
      rowEl.className = 'report-coach-summary__row';
      const dot = document.createElement('span');
      dot.className = `band-dot-swatch band-dot-swatch--${rowBand}`;
      const txt = document.createElement('span');
      txt.className = 'report-coach-summary__text t-body';
      txt.textContent = firstSentence(r.text);
      rowEl.append(dot, txt);
      card.appendChild(rowEl);
    }
    el.appendChild(card);
  } else if (secMap.summary || report.hero) {
    const sm = document.createElement('section');
    sm.className = 'report-coach-summary card stack--tight stack';
    const p = document.createElement('p');
    p.className = 'report-view__section-body t-body-relaxed';
    p.textContent = secMap.summary || report.hero;
    sm.appendChild(p);
    el.appendChild(sm);
  }

  /* ══════════════════════════════════════════════════════════════════════
   * ③ 아카이브 — 15섹션 5그룹 <details> 접기. 전 섹션 접근 가능(콘텐츠 삭제 0).
   * ══════════════════════════════════════════════════════════════════════ */

  /** 그룹 <details> 생성(children 이 전부 null 이면 그룹 자체 생략). openByDefault=기본 펼침. */
  function group(key, titleText, children, openByDefault) {
    const kids = (Array.isArray(children) ? children : []).filter(Boolean);
    if (kids.length === 0) return null;
    const d = document.createElement('details');
    d.className = 'report-group';
    d.id = `${uid}-g-${key}`;
    d.setAttribute('data-group', key); // W5-4 section_expand 계측 키(구조값 · PII 아님 · 브라우저 dataset.group 반영)
    if (openByDefault) d.open = true;
    const s = document.createElement('summary');
    s.className = 'report-group__summary t-h2 tap';
    const iconName = GROUP_ICON[key];
    if (iconName) {
      // F2: 이모지 텍스트 노드 → 컴프 톤 구조 글리프(SVG). class 는 setAttribute 로(SVG className 안전).
      s.appendChild(sectionIcon(iconName, { size: 20, className: 'report-group__icon' }));
    }
    // 제목은 span 으로(텍스트 노드 대신 — DOM 목 호환 · 렌더 동일). aria/텍스트 검사 통과.
    const titleSpan = document.createElement('span');
    titleSpan.textContent = titleText || '';
    s.appendChild(titleSpan);
    if (groupHelp[key]) {
      s.classList.add('report-group__summary--help');
      const help = document.createElement('span');
      help.className = 'report-group__help t-body-relaxed';
      help.textContent = (archiveMode && groupHelpArchive[key]) || groupHelp[key];
      s.appendChild(help);
    }
    d.appendChild(s);
    const body = document.createElement('div');
    body.className = 'report-group__body stack--loose stack';
    if (groupHelpMore[key] && !(archiveMode && groupHelpArchive[key])) {
      const more = document.createElement('p');
      more.className = 'report-group__more t-body-relaxed t-muted';
      more.textContent = groupHelpMore[key];
      body.appendChild(more);
    }
    body.append(...kids);
    d.appendChild(body);
    v2ArtFold(d);
    return d;
  }

  // ── breakdown 노드(제목 + header 서술 + 5축 sortedBars 차트) ──────────────
  function breakdownNode() {
    const breakdown = Array.isArray(report.breakdown) ? report.breakdown : [];
    if (!report.header && breakdown.length === 0) return null;
    const bd = document.createElement('section');
    bd.className = 'report-view__breakdown stack--tight stack';
    bd.id = `${uid}-breakdown`;

    const bdTitle = document.createElement('h3');
    bdTitle.className = 'report-view__section-title t-h2';
    bdTitle.textContent = labels.breakdown || '';
    bd.appendChild(bdTitle);

    if (report.header) {
      const lead = document.createElement('p');
      lead.className = 'report-view__section-body t-body-relaxed';
      lead.textContent = report.header;
      bd.appendChild(lead);
    }

    if (breakdown.length > 0) {
      // W3-2: HTML 바 → sortedBars SVG(방향 강→약 · 색+기호▲■▼+라벨 병기). 방향은 엔진 breakdown 값.
      const items = breakdown
        .filter((b) => b)
        .map((b) => ({
          label: reasonLabel ? reasonLabel(b.axis) : b.axis,
          direction: b.direction === 'up' || b.direction === 'down' ? b.direction : 'flat',
          keyLabel: breakdownDirLabel ? breakdownDirLabel(
            b.direction === 'up' || b.direction === 'down' ? b.direction : 'flat',
          ) : '',
        }));
      const c = { up: 0, flat: 0, down: 0 };
      for (const it of items) c[it.direction]++;
      const aria = (chartLabels.breakdownAria || '')
        .replace('{up}', c.up).replace('{flat}', c.flat).replace('{down}', c.down);
      bd.appendChild(chartHolder(sortedBars({ items, ariaLabel: aria })));
    }
    return bd;
  }

  // ── 오행 관계 다이어그램 노드(report.element aToB/bToA → elementDiagram). ────
  function elementNode() {
    const eRel = report.element;
    const elabels = chartLabels.elementLabels;
    if (!eRel || !elabels) return null;
    const sec = document.createElement('section');
    sec.className = 'report-view__element stack--tight stack';
    sec.id = `${uid}-element`;
    if (chartLabels.elementTitle) {
      const h = document.createElement('h3');
      h.className = 'report-view__section-title t-h2';
      h.textContent = chartLabels.elementTitle;
      sec.appendChild(h);
    }
    // 라벨(오행)을 넣은 뒤에 조사를 고른다 — ko 만(applyLocaleText).
    const aria = applyLocaleText((chartLabels.elementAria || '')
      .replace('{a}', elabels.a || '').replace('{b}', elabels.b || ''), locale);
    sec.appendChild(chartHolder(elementDiagram({
      aToB: eRel.aToB,
      bToA: eRel.bToA,
      labels: elabels,
      ariaLabel: aria,
    })));
    return sec;
  }

  // ── dialog 노드(추천/피할 말 대비) ───────────────────────────────────────
  function dialogNode() {
    if (!report.dialog || (!report.dialog.recommend && !report.dialog.avoid)) return null;
    const dlg = document.createElement('section');
    dlg.className = 'report-view__section report-dialog stack--tight stack';
    dlg.id = `${uid}-dialog`;
    const dTitle = document.createElement('h3');
    dTitle.className = 'report-view__section-title t-h2';
    dTitle.textContent = labels.dialog || '';
    dlg.appendChild(dTitle);
    const makeSide = (variant, label, text) => {
      if (!text) return;
      const side = document.createElement('div');
      side.className = `report-dialog__side report-dialog__side--${variant} stack--tight stack`;
      const l = document.createElement('div');
      l.className = 'report-dialog__label t-label';
      l.textContent = label || '';
      const p = document.createElement('p');
      p.className = 'report-view__section-body t-body-relaxed';
      p.textContent = text;
      side.append(l, p);
      dlg.appendChild(side);
    };
    makeSide('recommend', dialogLabels.recommend, report.dialog.recommend);
    makeSide('avoid', dialogLabels.avoid, report.dialog.avoid);
    return dlg;
  }

  // ── reasons 노드(P4 5축 심층) ────────────────────────────────────────────
  function reasonsNode() {
    const reasons = Array.isArray(report.reasons) ? report.reasons : [];
    const shown = reasons.filter((r) => r && r.text);
    if (shown.length === 0) return null;
    const rBlock = document.createElement('section');
    rBlock.className = 'report-view__section report-view__reasons stack--loose stack';
    rBlock.id = `${uid}-reasons`;
    const rTitle = document.createElement('h3');
    rTitle.className = 'report-view__reasons-title t-h2';
    rTitle.textContent = reasonsTitle;
    rBlock.appendChild(rTitle);
    for (const r of shown) {
      const item = document.createElement('article');
      item.className = 'report-view__reason stack--tight stack';
      const label = document.createElement('div');
      label.className = 'report-view__reason-label t-label t-muted';
      label.textContent = reasonLabel ? reasonLabel(r.axis) : r.axis;
      const p = document.createElement('p');
      p.className = 'report-view__reason-body t-body-relaxed';
      p.textContent = r.text;
      item.append(label, p);
      rBlock.appendChild(item);
    }
    return rBlock;
  }

  // ── hero 노드(아카이브 · 총평의 나머지) ──────────────────────────────────
  //   첫 문장은 TL;DR 요약이 이미 보였다 → 그 뒤만. 남는 문장이 없으면 노드 없음.
  function heroNode() {
    const rest = String(report.hero || '').trim().slice(firstSentence(report.hero).length).trim();
    if (!rest) return null;
    const heroBlock = document.createElement('div');
    heroBlock.className = 'report-view__hero';
    heroBlock.id = `${uid}-hero`;
    heroBlock.textContent = rest;
    return heroBlock;
  }

  // ── forecast 스파크라인 노드(opts.forecastPoints 있을 때만) ────────────────
  function forecastChartNode() {
    const pts = (Array.isArray(forecastPoints) ? forecastPoints : [])
      .filter((p) => p && Number.isFinite(Number(p.value)));
    if (pts.length < 2) return null;
    const sec = document.createElement('section');
    sec.className = 'report-view__forecast-chart stack--tight stack';
    sec.id = `${uid}-forecast-chart`;
    if (chartLabels.forecastTitle) {
      const h = document.createElement('h3');
      h.className = 'report-view__section-title t-h2';
      h.textContent = chartLabels.forecastTitle;
      sec.appendChild(h);
    }
    let hi = pts[0].value;
    let lo = pts[0].value;
    for (const p of pts) { if (p.value > hi) hi = p.value; if (p.value < lo) lo = p.value; }
    const aria = (chartLabels.forecastAria || '')
      .replace('{hi}', Math.round(hi)).replace('{lo}', Math.round(lo));
    // 요일 줄 = 기준일부터 7일(기준일 없으면 생략). 현재점 노드는 첫 칸이 「오늘」일 때만 — 마지막 점은 6일 뒤다.
    const days = Array.isArray(forecastDays) && forecastDays.length === pts.length ? forecastDays : [];
    const todayAt = days.findIndex((d) => d.today);
    sec.appendChild(chartHolder(sparkline({
      points: pts, ariaLabel: aria, highlightLast: false, highlightIndex: todayAt >= 0 ? todayAt : null,
    })));
    if (days.length) sec.appendChild(forecastDaysNode(days));
    return sec;
  }

  // 스파크라인 점 아래 7칸(폭·간격 = base.css .report-view__forecast-days).
  function forecastDaysNode(days) {
    const wrap = document.createElement('div');
    wrap.className = 'report-view__forecast-days-wrap';
    const row = document.createElement('div');
    row.className = 'report-view__forecast-days t-caption t-muted';
    for (const d of days) {
      const cell = document.createElement('span');
      if (d.today) cell.setAttribute('data-today', 'true');
      cell.textContent = d.label;
      row.appendChild(cell);
    }
    wrap.appendChild(row);
    return wrap;
  }

  // 렌즈 focus(love/friend/work) 국면 헤더에만 "핵심" 배지 1개.
  const focus = lens && focusBadge ? lens.focus : '';
  const phaseNodes = report.phases
    ? [
        sectionNode('phaseLove', labels.phaseLove, report.phases.love, focus === 'love' ? focusBadge : ''),
        sectionNode('phaseFriend', labels.phaseFriend, report.phases.friend, focus === 'friend' ? focusBadge : ''),
        sectionNode('phaseWork', labels.phaseWork, report.phases.work, focus === 'work' ? focusBadge : ''),
      ]
    : [];

  /* 그룹 조립(콤프 1e 접힌 섹션 그룹) — 5그룹 · 총평·시간의 흐름 기본 펼침 · 나머지 접힘.
   *   그룹 KEY(=GROUP_ICON/data-group·계측 SSOT)는 보존, LABEL/내용만 콤프 매핑으로 재배치:
   *     overview → 총평(hero 둘째 문장부터)               · report-overview(문서)
   *     phases   → 시간의 흐름(스파크라인 + 주/달 예보)    · report-timeline(오름 점)
   *     strengths→ 다섯 신호(breakdown 5축 + 오행 + 근거)  · report-signals(점 격자)
   *     advice   → 대화 가이드(조언 + 추천/피할 말)        · report-dialog(말풍선)
   *     forecast → 기록(요약·강점·마찰·국면·시주·수비 등)  · report-record(책갈피)
   *   콘텐츠 삭제 0 — 15섹션 전량 접근 가능(재배치·접기만·발명 0). */
  /* ★ 접힘 정책(2026-07-29): overview·phases 는 항상 펼침, 나머지 3그룹은 **아카이브 모드에서만** 펼침.
   *   컴프 6h 라벨이 "아카이브 모드 · 재열람 (15섹션 펼침)" 이라 재열람은 전면 펼침이 정본이고,
   *   최초 열람(1e)은 접힘을 유지해야 GA4 section_expand 토글 지표가 살아남는다(분석사전 #17). */
  const groups = [
    group('overview', groupLabels.overview, [
      heroNode(),
    ], true),
    group('phases', groupLabels.phases, [
      forecastChartNode(),
      report.forecast ? sectionNode('forecastWeek', labels.forecastWeek, report.forecast.week) : null,
      report.forecast ? sectionNode('forecastMonth', labels.forecastMonth, report.forecast.month) : null,
    ], true),
    group('strengths', groupLabels.strengths, [
      breakdownNode(),
      elementNode(),
      reasonsNode(),
    ], archiveMode),
    group('advice', groupLabels.advice, [
      sectionNode('advice', sectionLabel ? sectionLabel('advice') : 'advice', secMap.advice),
      dialogNode(),
    ], archiveMode),
    group('forecast', groupLabels.forecast, [
      sectionNode('summary', sectionLabel ? sectionLabel('summary') : 'summary', secMap.summary),
      sectionNode('strengths', sectionLabel ? sectionLabel('strengths') : 'strengths', secMap.strengths),
      sectionNode('frictions', sectionLabel ? sectionLabel('frictions') : 'frictions', secMap.frictions),
      ...phaseNodes,
      report.hourHabit
        ? sectionNode('hourHabit', labels.hourHabit, report.hourHabit, hourBadge)
        : null,
      report.numPair ? sectionNode('numPair', labels.numPair, report.numPair, '', labels.numPairCaption) : null,
    ], archiveMode),
  ].filter(Boolean);

  // 아카이브 내용이 전무(팩 부재·구 리포트) → hero 등도 없으면 empty 안내.
  const hasArchive = groups.length > 0;
  if (!hasArchive && !hasLegacy && !report.hero) {
    const note = document.createElement('p');
    note.className = 'report-view__empty t-body t-muted';
    note.textContent = empty;
    el.appendChild(note);
    return el;
  }

  for (const g of groups) el.appendChild(g);

  // O7 결과 버전 스탬프 — 아카이브 하단 각주(작게·faint). 코치 TL;DR 아님. 부재면 미표시.
  if (versionStamp) {
    const foot = document.createElement('p');
    foot.className = 'report-view__version t-caption t-faint';
    foot.textContent = versionStamp;
    el.appendChild(foot);
  }

  /* E-2 발신 CTA(코치 리포트를 "행동"으로 종결) = 콤프 1e 에서는 TL;DR 히어로의 "이번 주 행동
   *   콜아웃"으로 상단 통합됐다(별도 최하단 카드 아님). 복사경로·category:'report_coach_send'·
   *   ActionMentCard 는 그 콜아웃에서 그대로 재사용(GA4/복사 어포던스 계약 무변경). */

  return el;
}

/** 앵커 id 유일화용 인스턴스 시퀀스(모듈 스코프). */
ReportView._seq = 0;
