// R3 개정3 묶음3 step3 — CURIOUS RESULT(컴프 6f "그 사람 궁금해") 바인드 모듈.
// today.js/people-detail.js 패턴 미러 — Option B(strangler): 이 모듈이 승인된 컴프 마크업
// (step1 curious-result.static.js 픽셀 진실)을 소유, ctx 데이터만 주입. showCuriousResult의
// DOM 빌더는 대체(로직·시드·프라이버시는 100% 라우터가 소유 — 이 모듈은 순수 표시).
//
// ★ 프라이버시(불변): 이 화면은 room/report/신규 POST 호출 0(일방향 조회). 표시명 폴백·
//   시드 계약은 라우터(showCuriousResult)가 전담 — 이 모듈은 완성된 텍스트만 받는다.
//
// 변환 규칙(curious-result.static.js → 이 파일):
//   · 목업 텍스트 → ${ctx.*} (esc())
//   · 고정 UI 라벨 → ${t(EXISTING_KEY)}(전부 GAP 0 — curious.* 기존 키 바이트 일치)
//   · 인라인 hex → var(--token)
//   · 카드3 복사 버튼 = 다른 R3 화면과 동일하게 정적 라벨(토글 상태는 모듈 밖 · today.js 선례)
//   · 프레임/하단탭 드롭
//
// ── ctx 계약 (step4 라우터가 showCuriousResult 로직에서 채움) ──────────────────
//   header      {avatarInitial,name,band,scoreLabel}  scoreLabel="좋아요 78"(bandLabel+score)
//   privacyNote string  t('curious.privacyNote')
//   temp        {title,body}   title=t('curious.tempTitle',{name})·body=flowLine(조사 해소됨)
//   timing      {title,body}   title=t('curious.timingTitle')·body=approachLine||flowLine
//   word        {title,body,copyLabel}  body=wordLine||approachLine||flowLine·copyLabel=t(signal.action.copy)
//   toCoupleLabel string  t('curious.toCouple')
//   saveNudgeLabel string|null  t('curious.saveNudge')(fromSaved=true면 null — 넛지 생략)
//
// mountCurious(container, ctx, handlers): innerHTML=curiousResultHtml → 핸들러 배선.
//   handlers = { onBack, onCopyWord, onToCouple }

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

/**
 * 컴프 6f 아트보드 마크업 문자열.
 * @param {object} ctx 상단 ctx 계약 참조
 * @returns {string}
 */
export function curiousResultHtml(ctx) {
  const c = ctx || {};
  const h = c.header || {};
  const temp = c.temp || {};
  const timing = c.timing || {};
  const word = c.word || {};

  return `      <div style="display:flex;flex-direction:column;color:var(--color-text);margin-top:calc(-1 * var(--space-2xl));margin-inline:calc(-1 * var(--space-xl));">
        <div style="padding:32px 24px 4px;display:flex;align-items:center;justify-content:space-between;"><span data-act="back" style="font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</span><span style="font-size:13px;color:var(--color-text-muted);">${t('curious.title')}</span><span style="width:18px;"></span></div>
        <div style="padding:14px 24px 26px;display:flex;flex-direction:column;gap:16px;">
          <!-- 헤더: 상대가 주인공 -->
          <div style="display:flex;align-items:center;gap:14px;">
            <div style="width:56px;height:56px;border-radius:50%;background:${bandBg(h.band)};color:${bandFg(h.band)};display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:600;">${esc(h.avatarInitial)}</div>
            <div><div style="font-size:22px;font-weight:600;">${esc(h.name)}</div><div style="font-size:13px;color:var(--color-text-muted);margin-top:2px;">${t('curious.chemLabel')} · <span style="color:${bandFg(h.band)};font-weight:600;">${esc(h.scoreLabel)}</span></div></div>
          </div>
          <div style="font-size:12px;color:var(--color-text-faint);">${esc(c.privacyNote)}</div>
          <!-- 카드 3장 -->
          <div style="background:var(--color-surface-alt);border-radius:18px;padding:18px;">
            <div style="font-size:12px;color:var(--color-text-faint);font-weight:600;margin-bottom:8px;">${esc(temp.title)}</div>
            <div style="font-size:15px;line-height:1.6;">${esc(temp.body)}</div>
          </div>
          <div style="background:var(--color-surface-alt);border-radius:18px;padding:18px;">
            <div style="font-size:12px;color:var(--color-text-faint);font-weight:600;margin-bottom:8px;">${esc(timing.title)}</div>
            <div style="font-size:15px;line-height:1.6;">${esc(timing.body)}</div>
          </div>
          <div style="background:var(--curious-word-bg);border-radius:18px;padding:18px;display:flex;align-items:center;gap:12px;">
            <div style="flex:1;"><div style="font-size:12px;color:var(--curious-word-fg);font-weight:600;margin-bottom:6px;">${esc(word.title)}</div><div style="font-size:15px;line-height:1.5;font-weight:500;">"${esc(word.body)}"</div></div>
            <button data-act="copy" style="border:1px solid var(--curious-word-fg);background:var(--color-surface);color:var(--curious-word-fg);font-size:13px;font-weight:600;padding:9px 15px;border-radius:999px;cursor:pointer;flex:none;">${esc(word.copyLabel)}</button>
          </div>
          <button data-act="toCouple" style="width:100%;background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text);font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;">${esc(c.toCoupleLabel)}</button>
          ${c.saveNudgeLabel ? `<div style="font-size:12px;color:var(--color-text-faint);text-align:center;">${esc(c.saveNudgeLabel)}</div>` : ''}
        </div>
      </div>
`;
}

/**
 * 컨테이너에 렌더 + 핸들러 배선.
 * @param {HTMLElement} container
 * @param {object} ctx  curiousResultHtml ctx 계약
 * @param {{onBack?:Function,onCopyWord?:Function,onToCouple?:Function}} [handlers]
 */
export function mountCurious(container, ctx, handlers = {}) {
  container.innerHTML = curiousResultHtml(ctx);
  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="copy"]', handlers.onCopyWord);
  wire('[data-act="toCouple"]', handlers.onToCouple);
}
