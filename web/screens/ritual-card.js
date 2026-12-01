// 컴프 **13b 플립 결과 · 앞면은 문장 중심** 바인드 모듈 (DW-2R W3 · 2026-08-11).
//
// 충돌 판정(2026-08-11):
//   ① 카드가 둘   → 1d fold 타로를 **리추얼 픽으로 대체**(뽑은 날만 · 안 뽑은 날은 기존 drawTarot 유지).
//                   같은 날 두 장이 뜨는 상태를 없앤다. A1급 변동 · D-4 수용 범위.
//   ② 어휘 이원화 → 제목 층 = **「오늘의 한 장」**(컴프). 타로 어휘는 각주 층으로만(v1.4 §2).
//   ③ 히어로 저자 → **별도 화면**(13a→13b→"이어서 보기"→1d). 1d 히어로는 리드 엔진 것으로 둔다.
//   ④ "이 카드 저장" → **R5 이관**(기억 저장 정본 = `lumi:journal` 앵커). 여기서 만들면 컨트롤이 둘.
//                   → 이 화면은 CTA 1개(⑤)로 렌더한다. 컴프와의 의도된 델타(design-requests 등재).
//   ⑤ "이어서 보기" → **`#/today`**.
//
// ★ reduced-motion 은 컴프가 명시한다(3D 플립·셔플 없음 → 180ms 크로스페이드 · 텍스트 즉시).
//   `.ritual-face` 의 fade 는 `prefers-reduced-motion` 에서 지속시간만 줄인다(base.css).
//
// ctx: { name: string(카드 이름 문장), line: string(관찰문) }   handlers: { onContinue }

import { t } from '../i18nClient.js';
import { Mascot } from '../ui/mascot.js';

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function ritualCardHtml(ctx) {
  const c = ctx || {};
  return `<div data-subject="self" style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
    <div style="padding:30px 24px 26px;display:flex;flex-direction:column;gap:20px;align-items:center;">
      <div class="ritual-face" style="width:196px;border-radius:24px;
        background:linear-gradient(165deg,var(--ritual-face-from),var(--ritual-face-to));
        border:1px solid var(--ritual-face-border);padding:22px 20px 24px;text-align:center;
        display:flex;flex-direction:column;gap:14px;align-items:center;box-shadow:0 14px 30px rgba(124,116,168,.16);">
        <span style="font-size:11.5px;letter-spacing:.08em;color:var(--ritual-accent);font-weight:700;">${esc(t('ritual.oneCard'))}</span>
        <span data-slot-mascot style="position:relative;display:inline-block;"></span>
        <div style="font-size:16.5px;font-weight:600;line-height:1.5;letter-spacing:-0.01em;">${esc(c.name)}</div>
      </div>
      <div style="text-align:center;">
        <h1 style="font-size:22px;font-weight:600;margin:0;line-height:1.45;letter-spacing:-0.02em;">${esc(c.line)}</h1>
      </div>
      <p class="t-body t-muted" data-copy-help="ritual.resultHelp">${esc(t('ritual.resultHelp'))}</p>
      <div style="width:100%;display:flex;gap:10px;">
        <button type="button" data-act="continue" style="flex:1;background:var(--ritual-accent);border:none;
          color:var(--color-on-primary);font-size:15px;font-weight:600;padding:14px;
          border-radius:var(--radius-pill);cursor:pointer;">${esc(t('ritual.continue'))}</button>
      </div>
    </div>
  </div>`;
}

export function mountRitualCard(container, ctx, handlers = {}) {
  container.innerHTML = ritualCardHtml(ctx);
  const slot = container.querySelector('[data-slot-mascot]');
  if (slot) slot.appendChild(Mascot({ kind: 'moon', size: 52 }));
  container.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-act="continue"]');
    if (b && container.contains(b)) handlers.onContinue && handlers.onContinue();
  });
}
