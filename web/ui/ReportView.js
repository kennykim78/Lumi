/**
 * ReportView — 유료 관계 리포트(S · 결제 후) 실본문 카드.
 * 엔진 출력(PairwiseReport)을 소비만 한다(engine 로직 재구현 금지).
 *
 * P9 15섹션 렌더(부재 필드는 섹션 생략 — 하위호환·구 리포트/vi 스텁 크래시 0):
 *   header(점수+band chip) → hero(큰 총평) → breakdown(축 기여 바) →
 *   4섹션(summary/strengths/frictions/advice) → phases(love/friend/work) →
 *   dialog(추천/피할 말) → reasons(5축) → hourHabit(생시 有만·시주 정밀 배지) →
 *   numPair(생명수) → forecast(week/month).  긴 스크롤 대응 sticky TOC 앵커.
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
 * @param {Record<string,string>} [opts.labels]  신규 섹션 제목 맵(t 주입) — hero·breakdown·phaseLove·phaseFriend·phaseWork·dialog·forecastWeek·forecastMonth·hourHabit·numPair
 * @param {{recommend:string, avoid:string}} [opts.dialogLabels]  대화 처방 하위 라벨
 * @param {(direction:string)=>string} [opts.breakdownDirLabel]  기여 방향 라벨(up/flat/down)
 * @param {string} [opts.hourBadge]  시주 정밀 배지(t('report.hourHabit.badge'))
 * @param {string} [opts.tocTitle]  목차 제목(t('report.toc.title'))
 * @param {string} [opts.lensTitle]  카테고리 렌즈 콜아웃 제목(t('report.lens.title',{category})) — report.lens 있을 때만 렌더
 * @param {string} [opts.focusBadge]  핵심 국면 배지(t('report.lens.focusBadge')) — lens.focus 매칭 phase 헤더에 1개
 * @returns {HTMLElement}
 */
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
    tocTitle = '',
    lensTitle = '',
    focusBadge = '',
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
  const toc = []; // { id, label }
  const body = []; // 순서대로 append 할 섹션 노드

  /**
   * 제목 + 본문 문단 1개짜리 섹션(text 빈 → null). TOC 에 등록.
   * badgeText 주어지면 제목 옆 배지 1개(핵심 국면 강조 등) — 색만 의미전달 금지(텍스트 병기).
   */
  function textSection(key, labelText, text, badgeText) {
    if (!text) return;
    const anchor = `${uid}-${key}`;
    const block = document.createElement('article');
    block.className = 'report-view__section stack--tight stack';
    block.id = anchor;

    const heading = document.createElement('h3');
    heading.className = 'report-view__section-title t-h2';
    heading.textContent = labelText;

    if (badgeText) {
      // hourHabit 과 동일한 head 래핑 규약(제목 + 배지) 재사용 — 토큰 일관.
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

    const p = document.createElement('p');
    p.className = 'report-view__section-body t-body-relaxed';
    p.textContent = text;

    block.appendChild(p);
    body.push(block);
    if (labelText) toc.push({ id: anchor, label: labelText });
  }

  // ── 카테고리 렌즈 콜아웃(2b) — 리포트 최상단. report.lens 있을 때만(부재 → 미렌더·회귀 0).
  //    상황(bond/date/work…) 프레이밍 제목 + 프레이밍 문장 1개. 기존 카드 토큰 재사용(인라인 hex 0).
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
    el.appendChild(lensBox);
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

  const chip = document.createElement('span');
  chip.className = `band band--${report.band}`;
  chip.textContent = bandLabel ? bandLabel(report.band) : report.band;

  header.append(score, scoreCap, chip);
  el.appendChild(header);

  // ── hero(서두 큰 총평) — 헤더 바로 아래, 프로미넌트 문단 ──────────
  if (report.hero) {
    const heroBlock = document.createElement('div');
    heroBlock.className = 'report-view__hero';
    heroBlock.id = `${uid}-hero`;
    heroBlock.textContent = report.hero;
    el.appendChild(heroBlock);
  }

  // ── breakdown(점수 분해) — header 서술 + 5축 기여 바(색+기호+라벨) ──
  const breakdown = Array.isArray(report.breakdown) ? report.breakdown : [];
  if (report.header || breakdown.length > 0) {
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
      const list = document.createElement('ul');
      list.className = 'report-breakdown';
      for (const item of breakdown) {
        if (!item) continue;
        const dir = item.direction === 'up' || item.direction === 'down' ? item.direction : 'flat';
        const li = document.createElement('li');
        li.className = 'report-breakdown__item';

        const axisLabel = document.createElement('span');
        axisLabel.className = 'report-breakdown__axis t-label';
        axisLabel.textContent = reasonLabel ? reasonLabel(item.axis) : item.axis;

        // 색만 의미전달 금지: 기호(▲■▼ CSS content) + 방향 라벨 텍스트 병기.
        const mark = document.createElement('span');
        mark.className = `report-breakdown__mark trend--${dir} trend--glyph--${dir}`;
        mark.setAttribute('aria-hidden', 'true');

        const dirLabel = document.createElement('span');
        dirLabel.className = 'report-breakdown__dir t-label t-muted';
        dirLabel.textContent = breakdownDirLabel ? breakdownDirLabel(dir) : dir;

        li.append(axisLabel, mark, dirLabel);
        list.appendChild(li);
      }
      bd.appendChild(list);
    }
    el.appendChild(bd);
    if (labels.breakdown) toc.push({ id: `${uid}-breakdown`, label: labels.breakdown });
  }

  // ── 4섹션 본문(엔진 순서 고정: summary/strengths/frictions/advice) ──
  const sections = Array.isArray(report.sections) ? report.sections : [];
  const hasLegacy = sections.some((s) => s && s.text);
  for (const sec of sections) {
    if (!sec || !sec.text) continue; // 빈 풀 섹션 스킵(빈 제목 방지)
    textSection(sec.id, sectionLabel ? sectionLabel(sec.id) : sec.id, sec.text);
  }

  // ── phases(연애/우정/일 국면) ────────────────────────────────────
  //    렌즈 focus(love/friend/work)에 해당하는 국면 헤더에만 "핵심" 배지 1개(과하지 않게).
  //    focus 없거나 focusBadge 라벨 없으면 배지 미부착(기존 렌더 동일).
  if (report.phases) {
    const focus = lens && focusBadge ? lens.focus : '';
    textSection('phaseLove', labels.phaseLove, report.phases.love, focus === 'love' ? focusBadge : '');
    textSection('phaseFriend', labels.phaseFriend, report.phases.friend, focus === 'friend' ? focusBadge : '');
    textSection('phaseWork', labels.phaseWork, report.phases.work, focus === 'work' ? focusBadge : '');
  }

  // ── dialog(대화 처방: 추천/피할 말 — 대비 스타일) ────────────────
  if (report.dialog && (report.dialog.recommend || report.dialog.avoid)) {
    const anchor = `${uid}-dialog`;
    const dlg = document.createElement('section');
    dlg.className = 'report-view__section report-dialog stack--tight stack';
    dlg.id = anchor;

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

    body.push(dlg);
    if (labels.dialog) toc.push({ id: anchor, label: labels.dialog });
  }

  // ── R근거(reasons) 심층 블록(P4·5축 고정 순서) ──────────────────
  const reasons = Array.isArray(report.reasons) ? report.reasons : [];
  const shownReasons = reasons.filter((r) => r && r.text);
  if (shownReasons.length > 0) {
    const anchor = `${uid}-reasons`;
    const rBlock = document.createElement('section');
    rBlock.className = 'report-view__section report-view__reasons stack--loose stack';
    rBlock.id = anchor;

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

      const p = document.createElement('p');
      p.className = 'report-view__reason-body t-body-relaxed';
      p.textContent = r.text;

      item.append(label, p);
      rBlock.appendChild(item);
    }
    body.push(rBlock);
    if (reasonsTitle) toc.push({ id: anchor, label: reasonsTitle });
  }

  // ── hourHabit(시주 관계 습관) — 생시 有만·"시주 정밀" 배지 ───────
  if (report.hourHabit) {
    const anchor = `${uid}-hourHabit`;
    const hh = document.createElement('article');
    hh.className = 'report-view__section stack--tight stack';
    hh.id = anchor;

    const hHead = document.createElement('div');
    hHead.className = 'report-view__section-head';
    const heading = document.createElement('h3');
    heading.className = 'report-view__section-title t-h2';
    heading.textContent = labels.hourHabit || '';
    hHead.appendChild(heading);
    if (hourBadge) {
      const badge = document.createElement('span');
      badge.className = 'report-view__badge t-label';
      badge.textContent = hourBadge;
      hHead.appendChild(badge);
    }

    const p = document.createElement('p');
    p.className = 'report-view__section-body t-body-relaxed';
    p.textContent = report.hourHabit;

    hh.append(hHead, p);
    body.push(hh);
    if (labels.hourHabit) toc.push({ id: anchor, label: labels.hourHabit });
  }

  // ── numPair(생명수 페어) ─────────────────────────────────────────
  if (report.numPair) textSection('numPair', labels.numPair, report.numPair);

  // ── forecast(이번 주/이번 달 흐름) ──────────────────────────────
  if (report.forecast) {
    textSection('forecastWeek', labels.forecastWeek, report.forecast.week);
    textSection('forecastMonth', labels.forecastMonth, report.forecast.month);
  }

  // 4섹션·신규 전부 빈(팩 부재) → 안내만.
  if (!hasLegacy && body.length === 0) {
    const note = document.createElement('p');
    note.className = 'report-view__empty t-body t-muted';
    note.textContent = empty;
    el.appendChild(note);
    return el;
  }

  // ── TOC(목차 앵커) — breakdown 뒤·본문 앞. 긴 스크롤 대응 ─────────
  if (toc.length > 1) {
    const nav = document.createElement('nav');
    nav.className = 'report-toc';
    nav.setAttribute('aria-label', tocTitle);
    if (tocTitle) {
      const tTitle = document.createElement('div');
      tTitle.className = 'report-toc__title t-label t-muted';
      tTitle.textContent = tocTitle;
      nav.appendChild(tTitle);
    }
    const ul = document.createElement('ul');
    ul.className = 'report-toc__list';
    for (const entry of toc) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.className = 'report-toc__link tap';
      a.href = `#${entry.id}`;
      a.textContent = entry.label;
      li.appendChild(a);
      ul.appendChild(li);
    }
    nav.appendChild(ul);
    el.appendChild(nav);
  }

  for (const node of body) el.appendChild(node);
  return el;
}

/** 앵커 id 유일화용 인스턴스 시퀀스(모듈 스코프). */
ReportView._seq = 0;
