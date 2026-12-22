// R3 개정3 묶음3 step3 — HISTORY DETAIL(컴프 5c) 바인드 모듈. people-list.js/today.js 패턴 미러.
//
// 접근 = Option B(strangler). 이 모듈이 승인된 컴프 마크업(step1 history-detail.static.js의 픽셀
// 진실)을 소유하고, 평범한 ctx 데이터 객체로 값만 주입한다. 기존 renderHistory/renderHistoryReplay
// DOM 빌더는 호출하지 않는다. **표시 전용** — 스냅샷 조회·재계산(generatePairwise)은 라우터가 소유.
//
// 변환 규칙(history-detail.static.js → 이 파일):
//   · 목업 텍스트(이름/날짜/점수) → ${ctx.*} (esc() HTML 이스케이프)
//   · 고정 UI 라벨 → ${t(EXISTING_KEY)} (하드코딩 한글 0 · 불변 #2)
//   · 인라인 hex → var(--token)(tokens.css) — 밴드 색은 기존 --token-{good,mid,caution}-{fg,bg}와
//     바이트 일치(gold=mid·green=good·mauve=caution). 컴프의 4번째 "보라" 아바타 색은 스냅샷에
//     개인별 밴드 데이터가 없어(파티=제3자 최소 저장) 재현 불가 → 인덱스 로테이션(good/mid/caution)으로
//     대체(순수 장식·회귀 0). 컴프 "홍대 5명 모임" 같은 장소 타이틀도 스냅샷에 필드 없음 →
//     "{n}명 모임"(신규 키 history.memberCountTitle)으로 대체(있는 데이터만 표시 · R3-보칙 2).
//   · sun 마스코트(파티 상황) = 컴프 인라인 SVG verbatim + hex→--mascot-sun-* 토큰화
//   · 프레임(width:430px 카드 보더) + 하단 3탭 목업은 드롭(실 앱 셸이 렌더)
//
// ── ctx 계약 (step4 라우터가 history.js 스냅샷/엔진에서 채움) ────────────────────
//   header       {title,subtitle}  title=t('history.memberCountTitle',{count})·subtitle=날짜+요일
//   members      [{initial,name,band}]  band='good'|'mid'|'caution'(인덱스 로테이션 · 장식)
//   pairsTitle   string  t('history.topPairsLabel') "그날의 케미"
//   pairs        [{rank,names,band,bandLabel,score}]  snap.topPairs 그대로(a·b·score·band)
//   replayTitle  string  t('history.replayCta') "오늘 다시 보면?"
//   replay       null | {rows:[{names,thenLabel,thenScore,nowScore,band,arrow,line}]} | {emptyLabel}
//                (null=로딩 중 · rows=재계산 가능한 페어 · emptyLabel=재계산 불가 안내)
//   replayLoadingLabel string t('common.loading')
//
// mountHistory(container, ctx, handlers): innerHTML=historyHtml → 핸들러 배선.
//   handlers = { onBack }  (뒤로가기 '‹' 만 — 나머지는 표시 전용)

import { t } from '../i18nClient.js';

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const BAND_FG = { good: '--token-good-fg', mid: '--token-mid-fg', caution: '--token-caution-fg' };
const BAND_BG = { good: '--token-good-bg', mid: '--token-mid-bg', caution: '--token-caution-bg' };
function bandFg(b) {
  return `var(${BAND_FG[b] || '--color-text-muted'})`;
}
function bandBg(b) {
  return `var(${BAND_BG[b] || '--color-surface-alt'})`;
}

function memberChip(m) {
  return (
    '<div style="display:flex;flex-direction:column;align-items:center;gap:6px;">' +
    `<div style="width:44px;height:44px;border-radius:50%;background:${bandBg(m.band)};color:${bandFg(m.band)};display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:600;">${esc(m.initial)}</div>` +
    `<span style="font-size:12px;color:var(--color-text-muted);">${esc(m.name)}</span>` +
    '</div>'
  );
}

function pairRow(p) {
  return (
    '<div style="display:flex;align-items:center;gap:12px;">' +
    `<span style="font-size:12px;color:var(--color-text-faint);font-weight:600;width:16px;">${esc(p.rank)}</span>` +
    '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;flex:1;min-width:0;">' +
    `<span style="font-size:14px;flex:1 1 auto;min-width:0;overflow-wrap:anywhere;">${esc(p.names)}</span>` +
    '<div style="display:flex;align-items:center;gap:12px;margin-left:auto;">' +
    `<span style="font-size:11px;color:${bandFg(p.band)};background:${bandBg(p.band)};padding:2px 9px;border-radius:999px;font-weight:600;">${esc(p.bandLabel)}</span>` +
    `<div style="display:flex;align-items:center;gap:6px;"><span style="width:8px;height:8px;border-radius:50%;background:${bandFg(p.band)};"></span><span style="font-size:20px;font-weight:300;width:30px;text-align:right;">${esc(p.score)}</span></div>` +
    '</div>' +
    '</div>' +
    '</div>'
  );
}

/* The comparison lines failed to load: say so and offer a retry (existing keys). */
function retryNote() {
  return (
    `<p class="form-note" role="alert">${esc(t('v2steps.packMissing'))}</p>` +
    `<button type="button" data-act="retry" class="btn btn--primary tap">${esc(t('common.retry'))}</button>`
  );
}

function replayRow(r) {
  return (
    '<div style="display:flex;flex-direction:column;gap:12px;">' +
    '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px;">' +
    `<span style="font-size:14px;font-weight:600;flex:1 1 auto;min-width:0;overflow-wrap:anywhere;">${esc(r.names)}</span>` +
    `<span style="font-size:13px;color:var(--color-text-faint);margin-left:auto;">${esc(r.thenLabel)}</span>` +
    '<div style="display:flex;align-items:center;gap:12px;margin-left:auto;">' +
    '<span style="color:var(--color-text-faint);font-size:13px;">→</span>' +
    `<div style="display:flex;align-items:center;gap:5px;"><span style="width:7px;height:7px;border-radius:50%;background:${bandFg(r.band)};"></span><span style="font-size:20px;font-weight:300;">${esc(r.nowScore)}</span>${r.arrow ? `<span style="color:${bandFg(r.band)};font-size:14px;font-weight:700;">${esc(r.arrow)}</span>` : ''}</div>` +
    '</div>' +
    '</div>' +
    (r.line
      ? `<div style="height:1px;background:var(--color-border);"></div><div style="font-size:13.5px;color:var(--mascot-cloud-ink);line-height:1.55;background:var(--mascot-cloud-cheek);border-radius:12px;padding:11px 14px;">${esc(r.line)}</div>`
      : '') +
    '</div>'
  );
}

/**
 * 컴프 5c 아트보드 마크업 문자열.
 * @param {object} ctx 상단 ctx 계약 참조
 * @returns {string}
 */
export function historyHtml(ctx) {
  const c = ctx || {};
  const header = c.header || {};
  const members = c.members || [];
  const pairs = c.pairs || [];
  const replay = c.replay;

  const replayBody = !replay
    ? `<p style="font-size:13px;color:var(--color-text-faint);">${esc(c.replayLoadingLabel)}</p>`
    : Array.isArray(replay.rows) && replay.rows.length > 0
      ? `<div style="background:var(--color-surface);border-radius:16px;padding:16px 18px;display:flex;flex-direction:column;gap:16px;">
              ${replay.rows.map(replayRow).join('\n              ')}${replay.lineMissing ? retryNote() : ''}
            </div>`
      : `<p style="font-size:13px;color:var(--color-text-faint);">${esc(replay.emptyLabel || t('history.replayEmpty'))}</p>`;

  return `      <div style="display:flex;flex-direction:column;color:var(--color-text);margin-top:calc(-1 * var(--space-2xl));margin-inline:calc(-1 * var(--space-xl));">
        <div style="background:linear-gradient(var(--situation-party),rgba(249,232,214,0));padding:32px 24px 6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><button type="button" data-act="back" class="tap-hit" aria-label="${t('common.back')}" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</button><span style="font-size:13px;color:var(--color-text-muted);">${t('history.detailTitle')}</span><span style="width:18px;"></span></div>
          <div style="display:flex;align-items:center;gap:14px;margin-top:10px;">
            <span style="position:relative;width:48px;height:48px;flex:none;display:inline-block;"><svg viewBox="0 0 54 54" width="48" height="48" aria-hidden="true"><line x1="27" y1="10.5" x2="27" y2="3" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="15.33" x2="43.97" y2="10.03" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="43.5" y1="27" x2="51" y2="27" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="38.67" x2="43.97" y2="43.97" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="27" y1="43.5" x2="27" y2="51" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="38.67" x2="10.03" y2="43.97" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="10.5" y1="27" x2="3" y2="27" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="15.33" x2="10.03" y2="10.03" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><circle cx="27" cy="27" r="16" fill="var(--mascot-sun-body)"/><circle cx="21.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><circle cx="32.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><ellipse cx="19" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><ellipse cx="35" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><path d="M22 27 Q27 33 32 27" fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
            <div><div style="font-size:22px;font-weight:600;letter-spacing:-0.02em;">${esc(header.title)}</div><div style="font-size:13px;color:var(--color-text-muted);margin-top:3px;">${esc(header.subtitle)}</div></div>
          </div>
        </div>
        <div style="padding:20px 24px 24px;display:flex;flex-direction:column;gap:18px;">
          <p class="t-body history-detail__help">${esc(t('history.detailHelp'))}</p>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:12px;">${t('history.membersLabel')}</div>
            <div style="display:flex;gap:16px;flex-wrap:wrap;">
              ${members.map(memberChip).join('\n              ')}
            </div>
          </div>
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;">
            <div style="font-size:15px;font-weight:600;margin-bottom:16px;">${t('history.topPairsLabel')}</div>
            <div style="display:flex;flex-direction:column;gap:14px;">
              ${pairs.map(pairRow).join('\n              ')}
            </div>
          </div>
          <div data-role="replay" style="background:var(--color-surface-alt);border-radius:20px;padding:20px;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;"><span style="font-size:15px;font-weight:600;">${t('history.replayCta')}</span></div>
            ${replayBody}
          </div>
        </div>
      </div>
`;
}

/**
 * 컨테이너에 렌더 + 핸들러 배선.
 * @param {HTMLElement} container
 * @param {object} ctx  historyHtml ctx 계약
 * @param {{onBack?:Function}} [handlers]
 */
export function mountHistory(container, ctx, handlers = {}) {
  container.innerHTML = historyHtml(ctx);
  const back = container.querySelector('[data-act="back"]');
  if (back && typeof handlers.onBack === 'function') back.addEventListener('click', handlers.onBack);
  const retry = container.querySelector('[data-act="retry"]');
  if (retry && typeof handlers.onRetry === 'function') {
    retry.addEventListener('click', () => {
      retry.disabled = true;
      handlers.onRetry();
    });
  }
}
