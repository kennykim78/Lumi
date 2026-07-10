// W-E step3 역주입 — SPLASH(컴프 4a) 바인드 모듈. today.js 패턴 미러(Layer E=상태/시스템).
//
// 접근 = Option B(strangler). 이 모듈이 승인된 컴프 마크업(splash.static.js 픽셀 진실)을 소유하고,
// 고정 UI 라벨만 t() 로 해소한다. 엔진 호출 0(Layer E)·데이터 슬롯 0(순수 표시).
//
// 변환 규칙(splash.static.js → 이 파일):
//   · 태그라인 "오늘, 누구와 잘 맞을까" → ${t('app.splashTagline')} (하드코딩 한글 0 · 불변 #2)
//   · ye●na 워드마크 = 고정 브랜드 락업(HTML 인라인 style verbatim 보존 · 로고 = 텍스트 아님)
//   · 인라인 hex 0(컴프 전량 --color-*/--element-*/--mascot-* 토큰) — 신규 토큰 0
//   · 마스코트 moon = 컴프 인라인 SVG(96px) verbatim
//
// mountSplash(container): innerHTML 만. 스플래시 전이(탭/타임아웃)는 라우터 소유(step4).

import { t } from '../i18nClient.js';

/**
 * 컴프 4a 스플래시 아트보드 마크업.
 * @returns {string}
 */
export function splashHtml() {
  return `<div style="min-height:100dvh;background:var(--color-bg);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;color:var(--color-text);position:relative;">
        <span style="position:absolute;left:88px;top:150px;width:6px;height:6px;background:var(--element-earth);transform:rotate(45deg);border-radius:1px;opacity:.45;"></span>
        <span style="position:absolute;right:96px;top:200px;width:4px;height:4px;background:var(--token-caution-fg);transform:rotate(45deg);border-radius:1px;opacity:.45;"></span>
        <span style="position:absolute;right:120px;top:150px;width:5px;height:5px;background:var(--element-wood);transform:rotate(45deg);border-radius:1px;opacity:.4;"></span>
        <span style="position:relative;width:96px;height:96px;display:inline-block;"><span style="position:absolute;right:4px;top:2px;width:12px;height:12px;background:var(--element-earth);border-radius:2px;transform:rotate(45deg);"></span><span style="position:absolute;left:12px;top:14px;width:72px;height:72px;border-radius:50%;background:var(--mascot-moon-body);"></span><span style="position:absolute;left:33px;top:46px;width:12px;height:8px;border-bottom:3px solid var(--mascot-moon-ink);border-radius:0 0 12px 12px;"></span><span style="position:absolute;left:55px;top:46px;width:12px;height:8px;border-bottom:3px solid var(--mascot-moon-ink);border-radius:0 0 12px 12px;"></span><span style="position:absolute;left:26px;top:56px;width:11px;height:7px;border-radius:50%;background:var(--mascot-moon-cheek);"></span><span style="position:absolute;left:63px;top:56px;width:11px;height:7px;border-radius:50%;background:var(--mascot-moon-cheek);"></span><span style="position:absolute;left:42px;top:59px;width:12px;height:8px;border-bottom:3px solid var(--mascot-moon-ink);border-radius:0 0 12px 12px;"></span></span>
        <div style="font-size:44px;font-weight:600;letter-spacing:-0.03em;color:var(--color-text);display:inline-flex;align-items:center;">ye<span style="width:28px;height:28px;margin:0 3px;border-radius:50%;border:2.5px solid var(--color-text);box-shadow:inset -8px 0 0 var(--color-text);display:inline-block;"></span>na</div>
        <div style="font-size:16px;color:var(--color-text-muted);">${t('app.splashTagline')}</div>
      </div>`;
}

/**
 * 컨테이너에 렌더(순수 표시 · 전이는 라우터 소유).
 * @param {HTMLElement} container
 */
export function mountSplash(container) {
  container.innerHTML = splashHtml();
}
