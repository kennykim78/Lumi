// R3 개정3 묶음2 step3 역주입 — PEOPLE DETAIL(컴프 4d) 바인드 모듈. today.js 패턴을 정확히 미러.
//
// 접근 = Option B(strangler), 단 comp 4d는 기존 코드의 "self 있음·rank>=3(전체 생일)" 해피패스
// 1개 상태만 보여준다. 이 모듈은 그 해피패스 카드 4개(신호·스파크·모임·CTA)를 컴프 그대로 소유한다.
// comp에 없는 나머지 상태·블록(자기소개 게이트·해상도 사다리 잠금 표시·완성 초대·성향 태그·삭제)은
// 기존 로직 100% 그대로 재사용 — 이 모듈 마운트 지점 "아래"에 라우터가 append 한다(today.js의
// "더 보기" 트레일링 콘텐츠 보존 패턴과 동일 · 사용자 지시 "사다리 잠금 표시 유지" 충족).
// 엔진/시드/freeze 무접촉 — 엔진 OUTPUT shape만 읽어 ctx 계약 설계.
//
// 변환 규칙(people-detail.static.js → 이 파일):
//   · 목업 텍스트 → ${ctx.*} (이름/유저텍스트는 esc() HTML 이스케이프)
//   · 고정 UI 라벨 → ${t(EXISTING_KEY)} (하드코딩 한글 0 · 불변 #2)
//   · 인라인 hex → var(--token) (tokens.css · 인라인 hex 0. 신규 1개: --people-detail-action-btn-border)
//   · 아트보드 프레임(width:430px·border·border-radius:34px·overflow:hidden) 제거 +
//     margin-top/margin-inline bleed(.app 거터 상쇄) — 이번 세션 학습 반영, 처음부터 적용.
//   · 하단 3탭 목업(홈/사람/설정)은 실앱에 별도 탭바가 있어 미포함.
//   · "오늘 신호" 카드는 comp가 rank>=3(전체 궁합점수+행동멘트)만 보여주므로, 낮은 해상도(rank<3)
//     도 같은 카드 컨테이너 안에서 우아하게 축소 표시(신규 기능 발명 아님 — 기존 3단계 텍스트를
//     같은 시각 컨테이너로 재포장): ctx.signal.tier = 'full'|'zodiacOnly'|'needBirth'.
//   · "생년을 알면 띠 케미가 열려요" 배너 = comp 신규 카피(기존 정확 일치 키 없음 · 근접
//     signal.ladder.l2="생년 → 띠 케미") → personDetail.zodiacHint 신설, rank<2(생년 미보유)에서만.
//
// ── ctx 계약 (step4 라우터가 엔진/콘텐츠에서 채움) ────────────────────────────
//   header: { name, subLabel }                 이름 + "관계 · 띠"(관계만일 수도)
//   signal: { tier:'full', score, band, ment } | { tier:'zodiacOnly', text } | { tier:'needBirth' }
//   spark: null | { svgMarkup, trendCaption, weekdayLabels:[7], todayLabel, hi, lo }
//   meetups: null(섹션 생략) | { emptyLabel } | { rows:[{title,dateLabel,scoreLabel,href}] }
//   zodiacHint: null | string                    "생년을 알면 띠 케미가 열려요"(rank<2 만)
//   links: null | { coupleHref, reportEnabled }  rank>=3 만(CTA 행)
//   copyLabel: string                             라벨 GAP("복사" 근접 signal.action.copy 재사용 가능성 — step4 확인)
//   curious: null | { label }                     ★21c 「{name}의 오늘 보기 ›」(판 RC30-T · 0394 EN ⓒ) — 넘길 사람이 있을 때만
//
// mountPeopleDetail(container, ctx, handlers): innerHTML=peopleDetailHtml → 핸들러 배선.
//   handlers = { onBack, onCopyMent, onOpenCouple, onOpenReport, onOpenMeetup, onOpenCurious }

import { t } from '../i18nClient.js';
/* ★21c 상대 보기 주소 — 문의 표에서 집는다(주소 글자 0). */
import { CURIOUS_ENTRY_HASH } from '../v2Entries.js';

/* ── HTML 이스케이프(이름/유저텍스트 XSS 가드) ── */
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ── 밴드 → 토큰(데이터 색 = band·§9 색 역할 분리) ── */
const BAND_FG = { good: '--token-good-fg', mid: '--token-mid-fg', caution: '--token-caution-fg' };
function bandFg(b) {
  return `var(${BAND_FG[b] || BAND_FG.good})`;
}

/* "오늘 신호" 카드 본문 — tier 별로 같은 카드 컨테이너 안에서 분기(컨테이너=컴프 그대로 재사용). */
/* A pack that failed to load: say so and offer a retry (existing keys). */
function retryNote() {
  return (
    `<p class="form-note" role="alert">${esc(t('v2steps.packMissing'))}</p>` +
    `<button type="button" data-act="retry" class="btn btn--primary tap">${esc(t('common.retry'))}</button>`
  );
}

function signalBody(signal, copyLabel) {
  const s = signal || { tier: 'needBirth' };
  if (s.tier === 'full') {
    return (
      '<div style="display:flex;align-items:center;justify-content:space-between;">' +
      `<span style="font-size:14px;color:var(--color-text-muted);">${t('personDetail.todaySignal')}</span>` +
      `<span class="band band--${esc(s.band)}" data-role="grade">${t(`band.${s.band}`)}</span>` +
      '</div>' +
      // Grade word + bar (ScoreGauge classes); the number is not shown here.
      `<div class="score-gauge"><div class="score-gauge__track" aria-hidden="true"><div class="score-gauge__fill score-gauge__fill--${esc(s.band)}" style="width:${Number(s.score) || 0}%"></div></div></div>` +
      (s.ment
        ? `<div style="background:var(--token-good-bg);border-radius:16px;padding:14px 16px;display:flex;align-items:center;gap:12px;"><span style="font-size:14px;flex:1;line-height:1.5;min-width:0;overflow-wrap:anywhere;">${esc(s.ment)}</span><button data-act="copy" class="tap-hit" style="border:1px solid var(--people-detail-action-btn-border);background:var(--color-surface);color:var(--token-good-fg);font-size:13px;font-weight:600;padding:8px 15px;border-radius:999px;cursor:pointer;flex:none;">${esc(copyLabel)}</button></div>`
        : '') +
      (s.mentMissing ? retryNote() : '')
    );
  }
  if (s.tier === 'zodiacOnly') {
    return (
      `<div style="font-size:14px;color:var(--color-text-muted);">${t('personDetail.todaySignal')}</div>` +
      `<div style="font-size:14px;line-height:1.5;">${esc(s.text)}</div>`
    );
  }
  return `<div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">${t('personDetail.needBirthForSignal')}</div>`;
}

/**
 * ★21c 이동 한 줄 — 「오늘 이 사람과」 카드 맨 아래(판 RC30-T 21c · 7f 「상대의 오늘 보기 ›」 와 같은 꼴):
 *   13 / 600 · 장밋빛(--palette-rose · 닿는 면이 궁합 면 색) · 바탕 0 · 테두리 0 · 누르는 자리 44 · margin −4 −4 −8.
 *   새 면 0 · 새 걸음 0 · 입력 폼 0 · 버튼 묶음 0. 넘길 사람이 없으면(생일 못 씀) 안 선다.
 */
function curiousLink(curious) {
  if (!curious) return '';
  return (
    `<a data-act="curious" href="${CURIOUS_ENTRY_HASH}" style="display:flex;align-items:center;min-height:44px;margin:-4px -4px -8px;padding:0 4px;font-size:13px;font-weight:600;color:var(--palette-rose);text-decoration:none;">` +
    `${esc(curious.label)}</a>`
  );
}

/* 7일 케미 스파크라인 카드(comp 그대로) — svgMarkup 은 기존 web/ui/charts.js sparkline() 출력 재사용.
 * ★ comp 배지("이번 주 상승세")에 대응하는 짧은 배지 카피는 기존 콘텐츠에 없음 — 대신 기존
 * personDetail.sparkGrowing/sparkResting 서사 문장(브랜드 가이드 §5 상승/하락 직설 회피 · 이미
 * "하락"을 "숨 고르기"로 순화한 기존 카피)을 차트 아래 캡션으로 재사용(발명 0 · 배지 미이식).
 * ★25d(반입본 RC38-UX-person-week r3 · 판정 0443 §2 · 0444 §4) — 요일 줄 faint 10 → muted · --type-caption-size(13) /
 *   --type-caption-line(판 .dys) · 요일 줄 바로 아래 근거 한 줄 personDetail.sparkBasis(판 .bas · 사이 10 · t-caption · muted). */
function sparkCard(spark) {
  if (!spark) return '';
  return (
    '<div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;">' +
    `<div style="font-size:15px;font-weight:600;margin-bottom:6px;">${t('personDetail.sparkTitle')}</div>` +
    `<div class="chart-holder">${spark.svgMarkup || ''}</div>` +
    `<div data-role="days" style="display:flex;flex-wrap:wrap;gap:0 4px;justify-content:space-between;font-size:var(--type-caption-size);line-height:var(--type-caption-line);color:var(--color-text-muted);margin-top:8px;">${(spark.weekdayLabels || [])
      .map((d) => `<span>${esc(d)}</span>`)
      .join('')}${spark.todayLabel ? `<span style="color:var(--token-good-fg);font-weight:600;">${esc(spark.todayLabel)}</span>` : ''}</div>` +
    `<div data-role="basis" style="margin-top:10px;font-size:var(--type-caption-size);line-height:var(--type-caption-line);color:var(--color-text-muted);">${esc(t('personDetail.sparkBasis'))}</div>` +
    (spark.trendCaption
      ? `<div style="font-size:12.5px;color:var(--color-text-muted);margin-top:10px;line-height:1.5;">${esc(spark.trendCaption)}</div>`
      : '') +
    '</div>'
  );
}

/* 함께한 모임 카드(comp 그대로) — rows 있으면 목록, 없으면 빈 안내(G5 · 발명 금지). */
function meetupsCard(meetups) {
  if (!meetups) return '';
  const rows = Array.isArray(meetups.rows) ? meetups.rows : [];
  const body = rows.length
    ? rows
        .map((r) => {
          const meta = [r.dateLabel, r.scoreLabel].filter(Boolean).join(' · ');
          return `<a class="tap-hit tap-hit--row" href="${esc(r.href)}" style="display:flex;flex-wrap:wrap;align-items:center;gap:14px;color:inherit;text-decoration:none;"><span style="width:11px;height:11px;border-radius:50%;background:${bandFg(r.band || 'good')};flex:none;"></span><span style="font-size:14px;flex:1;white-space:nowrap;">${esc(r.title)}</span><span style="font-size:13px;color:var(--color-text-faint);flex:1 1 8em;min-width:0;text-align:end;overflow-wrap:anywhere;">${esc(meta)}</span></a>`;
        })
        .join('')
    : `<p style="font-size:14px;color:var(--color-text-muted);margin:0;">${esc(meetups.emptyLabel)}</p>`;
  return (
    '<div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;">' +
    `<div style="font-size:15px;font-weight:600;margin-bottom:16px;">${t('personDetail.meetupsTitle')}</div>` +
    `<div style="display:flex;flex-direction:column;gap:14px;">${body}</div>` +
    '</div>'
  );
}

/* 생년 안내 배너(comp 그대로) — rank<2(생년 미보유)에서만. 잎사귀 삽화는 컴프 인라인 SVG 토큰화. */
function zodiacHintCard(text) {
  if (!text) return '';
  return (
    '<div style="background:var(--situation-bond);border-radius:18px;padding:16px 18px;display:flex;align-items:center;gap:12px;">' +
    '<span style="position:relative;width:24px;height:24px;flex:none;display:inline-block;"><span style="position:absolute;left:11px;top:9px;width:2px;height:13px;background:var(--token-good-fg);border-radius:2px;"></span><span style="position:absolute;left:2px;top:7px;width:10px;height:7px;border-radius:0 10px 0 10px;background:var(--illus-friend-sprout);transform:rotate(-8deg);"></span><span style="position:absolute;left:12px;top:5px;width:10px;height:7px;border-radius:10px 0 10px 0;background:var(--token-good-fg);transform:rotate(8deg);"></span></span>' +
    `<span style="font-size:14px;color:var(--mascot-cloud-ink);flex:1;line-height:1.5;">${text}</span>` +
    '</div>'
  );
}

/* 궁합/리포트 CTA 행(comp 그대로) — reportEnabled=false(예: premiumEnabled off 국가)면 리포트 버튼 생략. */
function linksRow(links) {
  if (!links) return '';
  const report = links.reportEnabled
    ? `<button data-act="report" style="flex:1 1 7em;background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text);font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;">${t('report.cta')}</button>`
    : '';
  return (
    '<div style="display:flex;flex-wrap:wrap;gap:12px;">' +
    `<a data-act="couple" href="${esc(links.coupleHref)}" style="flex:1 1 7em;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;text-align:center;text-decoration:none;box-sizing:border-box;">${t('personDetail.coupleLink')}</a>` +
    report +
    '</div>'
  );
}

/**
 * 컴프 4d 아트보드 마크업 문자열.
 * @param {object} ctx 상단 ctx 계약 참조
 * @returns {string}
 */
export function peopleDetailHtml(ctx) {
  const c = ctx || {};
  const header = c.header || {};

  return `      <div style="display:flex;flex-direction:column;color:var(--color-text);margin-top:calc(-1 * var(--space-2xl));margin-inline:calc(-1 * var(--space-xl));">
        <div style="padding:32px 24px 4px;display:flex;align-items:center;justify-content:space-between;"><button type="button" data-act="back" class="tap-hit" aria-label="${t('common.back')}" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</button><span style="font-size:13px;color:var(--color-text-muted);">${t('nav.people')}</span><span style="width:18px;"></span></div>
        <div style="padding:12px 24px 28px;display:flex;flex-direction:column;gap:20px;">
          <div style="display:flex;align-items:center;gap:14px;"><div style="width:56px;height:56px;border-radius:50%;background:var(--token-good-bg);color:var(--token-good-fg);display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:600;flex:none;">${esc(header.avatarInitial)}</div><div style="min-width:0;overflow-wrap:anywhere;"><div style="font-size:22px;font-weight:600;">${esc(header.name)}</div>${header.subLabel ? `<div style="font-size:13px;color:var(--color-text-muted);margin-top:2px;">${esc(header.subLabel)}</div>` : ''}</div></div>

          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;display:flex;flex-direction:column;gap:16px;">
            ${signalBody(c.signal, c.copyLabel)}
            ${curiousLink(c.curious)}
          </div>

          ${sparkCard(c.spark)}
          ${meetupsCard(c.meetups)}
          ${zodiacHintCard(c.zodiacHint)}
          ${linksRow(c.links)}
        </div>
      </div>
`;
}

/* RC40 QA2-GRAPH-25d-R1: 레일 글자 폭은 실제 레이아웃에서만 알 수 있다.
 * 순수 charts.js는 마크업만 만들고, 이 화면이 경계 clamp/리더 충돌을 소유한다.
 * ResizeObserver는 연결/폭/글꼴 변화를 다시 재며 제거된 그래프는 관측 해제한다. */
function fitSparklineRails(container) {
  const graph = container.querySelector('.sparkline-rails');
  if (!graph) return;
  const svg = graph.querySelector('svg');
  const curve = svg.querySelector('path[stroke="var(--color-primary)"]');
  const labels = [...graph.querySelectorAll('[data-extreme]')];
  let wasConnected = false;
  const fit = () => {
    if (!graph.isConnected) {
      if (wasConnected) observer.disconnect();
      return;
    }
    wasConnected = true;
    const bounds = graph.getBoundingClientRect();
    const width = bounds.width;
    if (!width) return;
    for (const label of labels) {
      const halfWidth = label.getBoundingClientRect().width / 2;
      const x = Number(label.dataset.x) / svg.viewBox.baseVal.width * width;
      label.style.left = `${Math.max(halfWidth, Math.min(x, width - halfWidth))}px`;
      // Noto의 Range 상자는 18px 줄보다 클 수 있다. 실제 글자 상자도 그림 안에 둔다.
      label.style.top = '0px';
      const range = container.ownerDocument.createRange();
      range.selectNodeContents(label);
      const ink = range.getBoundingClientRect();
      label.style.top = `${Math.max(0, bounds.top - ink.top) - Math.max(0, ink.bottom - bounds.bottom)}px`;
    }
    for (const leader of graph.querySelectorAll('[data-leader]')) {
      const length = leader.getTotalLength();
      // SVG의 실제 stroke 영역으로 판정한다(제어점/직선 근사로 곡선을 대체하지 않는다).
      const steps = Math.max(1, Math.ceil(length / .25));
      let collision = false;
      for (let i = 0; curve && i <= steps; i++) {
        const point = leader.getPointAtLength(length * i / steps);
        // 수직 리더의 중심뿐 아니라 1px stroke 양쪽 끝도 포함한다.
        const hit = [-.5, 0, .5].some(dx => curve.isPointInStroke({ x: point.x + dx, y: point.y }));
        if (hit) {
          collision = true;
          break;
        }
      }
      leader.style.display = collision ? 'none' : '';
    }
  };
  const observer = new ResizeObserver(fit);
  observer.observe(graph);
  labels.forEach(label => observer.observe(label));
  fit();
  container.ownerDocument.fonts.ready.then(fit);
}

/**
 * 컨테이너에 렌더 + 핸들러 배선.
 * @param {HTMLElement} container
 * @param {object} ctx  peopleDetailHtml ctx 계약
 * @param {{onBack?:Function,onCopyMent?:Function,onOpenCouple?:Function,onOpenReport?:Function}} [handlers]
 */
export function mountPeopleDetail(container, ctx, handlers = {}) {
  container.innerHTML = peopleDetailHtml(ctx);
  fitSparklineRails(container);

  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="copy"]', handlers.onCopyMent);
  wire('[data-act="retry"]', handlers.onRetry);
  wire('[data-act="report"]', handlers.onOpenReport);
  // 21c 이동 줄도 실 href — onOpenCurious 는 누르는 순간 그 사람을 메모리 손에 쥐여 주는 훅(이동은 링크가 한다).
  wire('[data-act="curious"]', handlers.onOpenCurious);
  // couple 링크는 실 href(a[href])라 기본 내비는 그대로 동작 — onOpenCouple 은 선택적 계측 훅.
  if (typeof handlers.onOpenCouple === 'function') wire('[data-act="couple"]', handlers.onOpenCouple);
}
