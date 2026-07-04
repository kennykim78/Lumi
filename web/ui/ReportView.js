/**
 * ReportView — 유료 관계 리포트(S · 결제 후) 실본문 카드.
 * 엔진 출력(PairwiseReport)을 소비만 한다(engine 로직 재구현 금지).
 * 4섹션(summary/strengths/frictions/advice) 각 {제목(주입) + 본문 text}.
 * 헤더: score(크고 얇게·tabular) + band chip(band 색 + band 라벨 — 색만 의미전달 금지).
 * 불변 #2: 모든 노출 문자열은 opts 로 주입(t() 값) — 자체 한글/영문 리터럴 0.
 * design.md 토큰만(인라인 hex 0). text 는 이미 조사 해소·주입 완료(호출부 applyLocaleText).
 *
 * @param {object} opts
 * @param {import('../../engine/types.d.ts').PairwiseReport} [opts.report]
 * @param {string} opts.title  카드 aria-label(t('report.paid'))
 * @param {string} [opts.scoreLabel]  점수 캡션(t('couple.scoreLabel'))
 * @param {(band: string) => string} [opts.bandLabel]  band 라벨 리졸버(호출부 t() 주입)
 * @param {(sectionId: string) => string} [opts.sectionLabel]  섹션 제목 리졸버(호출부가 report.section 키로 t() 주입)
 * @param {string} [opts.reasonsTitle]  R근거 심층 블록 제목(t('report.reasons.title'))
 * @param {(axis: string) => string} [opts.reasonLabel]  축 라벨 리졸버(호출부가 relaxes.{axis} 로 t() 주입 — 신규 축 라벨 발명 금지)
 * @param {string} [opts.empty]  섹션 없음 안내(t('report.placeholder')) — 팩 404 graceful
 * @returns {HTMLElement}
 */
export function ReportView({
  report,
  title,
  scoreLabel = '',
  bandLabel,
  sectionLabel,
  reasonsTitle = '',
  reasonLabel,
  empty = '',
}) {
  const el = document.createElement('section');
  el.className = 'card report-view stack--loose stack';
  el.setAttribute('aria-label', title);

  if (!report) {
    // 리포트 부재(비정상 진입) — 크래시 없이 안내만.
    el.textContent = empty;
    return el;
  }

  // ── 헤더: 점수 + band chip ─────────────────────────────────────
  const header = document.createElement('div');
  header.className = 'report-view__header';

  const score = document.createElement('div');
  score.className = 'report-view__score num';
  score.textContent = String(report.score);

  const scoreCap = document.createElement('div');
  scoreCap.className = 'report-view__score-label';
  scoreCap.textContent = scoreLabel;

  // band chip: 색 + band 라벨(색만 의미전달 금지).
  const chip = document.createElement('span');
  chip.className = `band band--${report.band}`;
  chip.textContent = bandLabel ? bandLabel(report.band) : report.band;

  header.append(score, scoreCap, chip);
  el.appendChild(header);

  // ── 섹션 본문(엔진 순서 고정: summary/strengths/frictions/advice) ──
  const sections = Array.isArray(report.sections) ? report.sections : [];
  if (sections.length === 0) {
    // pack.report 부재 → 섹션 빈 배열. 결제는 됐으나 본문 폴백(크래시 0).
    const note = document.createElement('p');
    note.className = 'report-view__empty t-body t-muted';
    note.textContent = empty;
    el.appendChild(note);
    return el;
  }

  for (const sec of sections) {
    // text 가 빈(풀 부재) 섹션은 건너뛴다 — 빈 제목만 남는 것 방지.
    if (!sec || !sec.text) continue;
    const block = document.createElement('article');
    block.className = 'report-view__section stack--tight stack';

    const heading = document.createElement('h3');
    heading.className = 'report-view__section-title t-h2';
    heading.textContent = sectionLabel ? sectionLabel(sec.id) : sec.id;

    const body = document.createElement('p');
    body.className = 'report-view__section-body t-body-relaxed';
    body.textContent = sec.text;

    block.append(heading, body);
    el.appendChild(block);
  }

  // ── R근거(reasons) 심층 블록(P4·순수 append) ─────────────────────
  // 4섹션 뒤에 5축 근거(zodiac/element/saju/star/tarot 고정 순서·엔진 산출).
  // text==='' 축은 스킵(빈 축 미표시). reasons 부재/전부 빈 → 블록 자체 미렌더(하위호환).
  const reasons = Array.isArray(report.reasons) ? report.reasons : [];
  const shownReasons = reasons.filter((r) => r && r.text);
  if (shownReasons.length > 0) {
    const rBlock = document.createElement('section');
    rBlock.className = 'report-view__reasons stack--loose stack';

    const rTitle = document.createElement('h3');
    rTitle.className = 'report-view__reasons-title t-h2';
    rTitle.textContent = reasonsTitle;
    rBlock.appendChild(rTitle);

    for (const r of shownReasons) {
      const item = document.createElement('article');
      item.className = 'report-view__reason stack--tight stack';

      const label = document.createElement('div');
      label.className = 'report-view__reason-label t-label t-muted';
      label.textContent = reasonLabel ? reasonLabel(r.axis) : r.axis;

      const body = document.createElement('p');
      body.className = 'report-view__reason-body t-body-relaxed';
      body.textContent = r.text;

      item.append(label, body);
      rBlock.appendChild(item);
    }
    el.appendChild(rBlock);
  }

  return el;
}
