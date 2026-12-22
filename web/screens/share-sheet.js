// 신규 6i — 공유 시트(바텀시트) + 9:16 요약 카드 프리뷰 바인드 모듈.
// 컴프 SSOT: _comp-import/segments/6i.html (라이브 재임포트본 · 픽셀 진실).
//
// 변환 규칙(다른 R3 모듈과 동일):
//   · 목업 텍스트("공유하기"·"나 × 민수"·"82"…) → t() 또는 ${ctx.*}(esc())
//   · 인라인 hex → var(--token)  (§2.12 6i seam 토큰)
//   · 프레임/아트보드 크롬 드롭 · 스크림은 position:fixed 오버레이로 승격
//
// ★ 이 모듈은 순수 표시다 — fetch·클립보드·캡처·GA4 는 전부 호스트(app.js openShareSheet)가 소유.
// ★ 프라이버시: ctx 에 들어오는 이름은 **화면에 이미 노출된 표시명**뿐(실명·원시 id·생일 유입 0).
//   렌더는 전부 esc()/textContent — 서버가 되돌려주는 값도 스크립트로 실행될 수 없다.
//
// ── ctx 계약 ─────────────────────────────────────────────────────────────
//   pairLabel  string  "나 × 민수"(표시명만)
//   score      number  0..100(엔진이 이미 계산한 값 — 신규 계산 0)
//   band       'good'|'mid'|'caution'  점수 도트 색(색만으로 의미전달 금지 → 등급 텍스트 병기)
//   tierLabel  string  등급 라벨(호스트가 tierLabel() 화이트리스트로 해소 — share.tier.* 키)
//   linkText   string  표시용 링크("yeona.app/c/8f2a · 나 × 민수") — 없으면 발급 전 placeholder
//   busy       bool    링크 발급 중(복사 버튼 비활성 표시)
// mountShareSheet(host, ctx, handlers) → { setLink, setBusy, setCopied, close }
//   handlers = { onClose, onCopyLink, onSaveImage }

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
function bandFg(b) {
  return `var(${BAND_FG[b] || '--color-text-muted'})`;
}

/**
 * 등급 키(t7-0..6) → 표시 라벨. **화이트리스트 switch**(정적 t() 리터럴):
 *   ★ 서버가 돌려주는 tier 문자열을 화면에 **그대로 쓰지 않는다** — 아는 키만 라벨로 바꾸고,
 *     모르는 값은 빈 문자열(위조·주입 문자열이 등급 라인에 실릴 경로 0).
 *   ★ 정적 t() 리터럴이라 lumi-contract 가 키 존재를 정적 검증한다(동적 키 금지).
 * @param {string} tierKey 'tier7' 인덱스 키(engine tier7 → 't7-N')
 * @returns {string} 라벨 또는 ''
 */
export function tierLabel(tierKey) {
  switch (String(tierKey || '')) {
    case 't7-0': return t('share.tier.0');
    case 't7-1': return t('share.tier.1');
    case 't7-2': return t('share.tier.2');
    case 't7-3': return t('share.tier.3');
    case 't7-4': return t('share.tier.4');
    case 't7-5': return t('share.tier.5');
    case 't7-6': return t('share.tier.6');
    default: return '';
  }
}

/**
 * 컴프 6i 9:16 요약 카드(프리뷰). 시트와 랜딩(/c/<code>)이 같은 마크업을 공유 —
 * "보낸 사람이 만든 카드"를 받는 쪽도 같은 그림으로 본다.
 * @param {{pairLabel:string, score:number|string, band:string, tierLabel:string, width?:number}} c
 * @returns {string} HTML
 */
export function shareCardPreviewHtml(c = {}) {
  const w = Number(c.width) > 0 ? Number(c.width) : 210;
  const h = Math.round((w * 16) / 9); // 9:16 고정(변형 금지)
  return `<div style="width:${w}px;height:${h}px;border-radius:22px;background:linear-gradient(160deg,var(--share-card-grad-start),var(--share-card-grad-end));overflow:hidden;display:flex;flex-direction:column;align-items:center;padding:26px 20px;box-sizing:border-box;color:var(--color-text);">
              <div style="font-size:13px;font-weight:700;letter-spacing:0.04em;color:var(--color-primary);">${esc(t('share.brand'))}</div>
              <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;">
                <span style="position:relative;width:96px;height:60px;display:inline-block;" aria-hidden="true"><span style="position:absolute;left:8px;top:8px;width:46px;height:46px;border-radius:50%;background:var(--mascot-moon-body);"></span><span style="position:absolute;left:22px;top:24px;width:4px;height:4px;border-radius:50%;background:var(--mascot-moon-ink);"></span><span style="position:absolute;left:32px;top:24px;width:4px;height:4px;border-radius:50%;background:var(--mascot-moon-ink);"></span><span style="position:absolute;left:25px;top:29px;width:8px;height:5px;border-bottom:2px solid var(--mascot-moon-ink);border-radius:0 0 9px 9px;"></span><span style="position:absolute;left:42px;top:6px;width:48px;height:48px;border-radius:50%;background:var(--share-mascot-partner-body);"></span><span style="position:absolute;left:57px;top:23px;width:4px;height:4px;border-radius:50%;background:var(--share-mascot-partner-ink);"></span><span style="position:absolute;left:68px;top:23px;width:4px;height:4px;border-radius:50%;background:var(--share-mascot-partner-ink);"></span><span style="position:absolute;left:60px;top:28px;width:9px;height:5px;border-bottom:2px solid var(--share-mascot-partner-ink);border-radius:0 0 10px 10px;"></span></span>
                <div data-region="pair" style="font-size:19px;font-weight:600;letter-spacing:-0.01em;text-align:center;max-width:100%;overflow-wrap:anywhere;">${esc(c.pairLabel)}</div>
                <div style="display:flex;align-items:baseline;gap:8px;"><span style="width:9px;height:9px;border-radius:50%;background:${bandFg(c.band)};" aria-hidden="true"></span><span data-region="score" style="font-size:64px;font-weight:300;line-height:1;font-variant-numeric:tabular-nums;">${esc(c.score)}</span></div>
                <div data-region="tier" style="font-size:15px;font-weight:600;color:var(--share-card-tier-fg);text-align:center;">${esc(c.tierLabel)}</div>
              </div>
              <div style="text-align:center;"><div style="font-size:12px;color:var(--color-text-muted);">${esc(t('share.sheet.cardCta'))}</div><div style="font-size:13px;font-weight:700;color:var(--color-primary);margin-top:2px;">${esc(t('share.sheet.cardCtaAction'))}</div></div>
            </div>`;
}

/**
 * 컴프 6i 바텀시트 마크업(스크림 + 시트).
 * @param {object} ctx ctx 계약 참조
 * @returns {string} HTML
 */
export function shareSheetHtml(ctx = {}) {
  const linkText = ctx.linkText || t('share.sheet.linkPending');
  return `<div data-act="scrim" style="position:fixed;inset:0;background:var(--sheet-scrim);z-index:50;"></div>
      <div role="dialog" aria-modal="true" aria-label="${esc(t('common.share'))}" style="position:fixed;left:0;right:0;bottom:0;z-index:51;max-width:430px;margin:0 auto;background:var(--color-bg);border-radius:28px 28px 0 0;padding:12px 24px calc(28px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:20px;box-shadow:var(--sheet-shadow);max-height:92vh;overflow-y:auto;">
          <div style="width:38px;height:4px;border-radius:999px;background:var(--sheet-handle);align-self:center;" aria-hidden="true"></div>
          <div style="display:flex;align-items:center;justify-content:space-between;"><span style="font-size:18px;font-weight:600;">${esc(t('common.share'))}</span><button data-act="close" type="button" aria-label="${esc(t('common.close'))}" style="width:26px;height:26px;border:none;border-radius:50%;background:var(--sheet-close-bg);color:var(--color-text-muted);display:flex;align-items:center;justify-content:center;font-size:15px;cursor:pointer;">×</button></div>
          <div style="display:flex;justify-content:center;">
            ${shareCardPreviewHtml(ctx)}
          </div>
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:16px;padding:13px 16px;display:flex;align-items:center;gap:12px;">
            <span data-region="link" style="font-size:14px;color:var(--color-text-muted);flex:1;font-family:ui-monospace,Menlo,monospace;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(linkText)}</span>
            <button data-act="copy" type="button" style="font-size:13px;font-weight:600;color:var(--color-primary);flex:none;background:none;border:none;cursor:pointer;padding:4px;min-height:24px;">${esc(t('signal.action.copy'))}</button>
          </div>
          <div style="background:var(--color-surface-alt);border-radius:14px;padding:13px 15px;display:flex;gap:10px;align-items:flex-start;">
            <span style="width:15px;height:15px;border-radius:50%;background:var(--sheet-info-dot-bg);color:var(--color-text-muted);display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;flex:none;margin-top:1px;" aria-hidden="true">i</span>
            <span style="font-size:12.5px;color:var(--color-text-muted);line-height:1.55;flex:1;">${esc(t('share.sheet.privacy'))}</span>
          </div>
          <div style="display:flex;gap:10px;">
            <button data-act="copyPrimary" type="button" style="flex:1;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;min-height:48px;">${esc(t('share.sheet.copyLink'))}</button>
            <button data-act="saveImage" type="button" style="flex:1;background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text);font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;min-height:48px;">${esc(t('share.sheet.saveImage'))}</button>
          </div>
      </div>`;
}

/**
 * 시트 마운트 + 핸들러 배선. host 는 호스트가 만든 빈 컨테이너(document.body 자식).
 * @param {HTMLElement} host
 * @param {object} ctx
 * @param {{onClose?:Function, onCopyLink?:Function, onSaveImage?:Function}} handlers
 * @returns {{setLink:(s:string)=>void, setCopied:(b:boolean)=>void, setBusy:(b:boolean)=>void, close:()=>void}}
 */
export function mountShareSheet(host, ctx, handlers = {}) {
  const opener = document.activeElement;
  host.innerHTML = shareSheetHtml(ctx);

  const q = (sel) => host.querySelector(sel);
  const wire = (sel, fn) => {
    const el = q(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="close"]', handlers.onClose);
  wire('[data-act="scrim"]', handlers.onClose);
  wire('[data-act="copy"]', handlers.onCopyLink);
  wire('[data-act="copyPrimary"]', handlers.onCopyLink);
  let saving = false; // one image save at a time (aria-disabled keeps focus on the button)
  wire('[data-act="saveImage"]', handlers.onSaveImage && (async (e) => {
    if (saving) return;
    const btn = e.currentTarget;
    saving = true;
    btn.setAttribute('aria-disabled', 'true');
    btn.style.opacity = '0.6';
    try {
      await handlers.onSaveImage();
    } finally {
      saving = false;
      btn.removeAttribute('aria-disabled');
      btn.style.opacity = '1';
    }
  }));

  // Keyboard: focus starts inside the dialog, Tab stays there, closing gives it back to the opener.
  const trapTab = (e) => {
    if (e.key !== 'Tab') return;
    const list = [...host.querySelectorAll('button:not([disabled])')];
    if (!list.length) return;
    e.preventDefault();
    const at = list.indexOf(document.activeElement);
    const next = at < 0 ? (e.shiftKey ? list.length - 1 : 0) : (at + (e.shiftKey ? -1 : 1) + list.length) % list.length;
    list[next].focus();
  };
  document.addEventListener('keydown', trapTab);
  q('[data-act="close"]')?.focus({ preventScroll: true });

  const linkEl = q('[data-region="link"]');
  const copyBtns = [q('[data-act="copy"]'), q('[data-act="copyPrimary"]')].filter(Boolean);

  return {
    // ★ textContent — 표시명(서버 왕복값 포함)은 절대 innerHTML 로 넣지 않는다.
    setLink: (s) => {
      if (linkEl) linkEl.textContent = s || t('share.sheet.linkPending');
    },
    setCopied: (on) => {
      const label = on ? t('signal.action.copied') : t('signal.action.copy');
      const btn = q('[data-act="copy"]');
      if (btn) btn.textContent = label;
      const primary = q('[data-act="copyPrimary"]');
      if (primary) primary.textContent = on ? t('signal.action.copied') : t('share.sheet.copyLink');
    },
    setBusy: (on) => {
      copyBtns.forEach((b) => {
        b.disabled = !!on;
        b.style.opacity = on ? '0.6' : '1';
      });
    },
    close: () => {
      document.removeEventListener('keydown', trapTab);
      host.remove();
      if (opener && opener.isConnected && typeof opener.focus === 'function') opener.focus({ preventScroll: true });
    },
  };
}
