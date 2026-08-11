// 컴프 **13c 재방문 · 재선택 불가** 바인드 모듈 (DW-2R W3 · 2026-08-11).
//
// 충돌 판정(컴프 실측으로 2건이 이미 해소돼 있었다 — 요청은 회신이 아니라 산출물로 확인한다):
//   ① 자정 ↔ 06:00 → **컴프가 이미 자정 규약**(`다시 뽑는 건 내일부터` · `내일 새 카드가 열려요`).
//                    `6:00` 등장 0회. 코드·동결 문서와 정합 → 충돌 소멸.
//   ② 픽 시각 표시 → **컴프가 이미 제거**(`오늘 고른 카드예요.` · `아침 8시` 0회). 충돌 소멸.
//   ③ `오늘 카드 다시 보기` 목적지 → **13b**(같은 라우트 안에서 결과 뷰로 교체).
//   ④ 기기 초기화 = 같은 날 다른 카드 → **고지 부채**(legal 1줄 · R0 회차). 화면은 손대지 않는다.
//
// ★컴프 주석 원문: "뽑은 카드만 선명, 나머지 두 장 45% 흐림 · 차단 문구가 아니라 「이미 있다」는
//   안내 톤 · **재시도 버튼 자체를 제거**". 그래서 이 화면에는 다시 뽑기 컨트롤이 **없다** —
//   설명 없는 비활성 버튼(막다른 길)이 아니라 **아예 안 그린다**.
//
// ctx: { name, others: number }   handlers: { onReopen, onBack }

import { t } from '../i18nClient.js';
import { Mascot } from '../ui/mascot.js';

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function ritualDoneHtml(ctx) {
  const c = ctx || {};
  const dim = `width:64px;height:94px;border-radius:14px;background:var(--ritual-back-from);`
    + `border:1px solid var(--ritual-face-border);`;
  return `<div data-subject="self" style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
    <div style="padding:32px 24px 28px;display:flex;flex-direction:column;gap:20px;align-items:center;">
      <div style="display:flex;gap:10px;align-items:flex-end;opacity:.45;">
        <div style="${dim}"></div>
        <div style="width:74px;height:108px;border-radius:16px;opacity:1;
          background:linear-gradient(165deg,var(--ritual-face-from),var(--ritual-face-to));
          border:1px solid var(--ritual-face-border);display:flex;align-items:center;justify-content:center;">
          <span data-slot-mascot style="position:relative;display:inline-block;"></span>
        </div>
        <div style="${dim}"></div>
      </div>
      <div style="text-align:center;">
        <h1 style="font-size:21px;font-weight:600;margin:0 0 9px;letter-spacing:-0.02em;">${esc(t('ritual.doneTitle'))}</h1>
        <div style="font-size:14px;color:var(--color-text-muted);line-height:1.65;">${esc(t('ritual.doneSub'))}</div>
      </div>
      <div style="width:100%;background:var(--color-surface-sunken);border-radius:18px;padding:16px 18px;
        display:flex;align-items:center;gap:12px;">
        <span style="font-size:12px;font-weight:600;color:var(--ritual-accent);flex:none;">${esc(t('ritual.today'))}</span>
        <div style="min-width:0;">
          <div style="font-size:15px;font-weight:600;line-height:1.4;">${esc(c.name)}</div>
          <div style="font-size:12.5px;color:var(--color-text-faint);line-height:1.5;">${esc(t('ritual.tomorrowOpens'))}</div>
        </div>
      </div>
      <button type="button" data-act="reopen" style="width:100%;background:var(--ritual-accent);border:none;
        color:var(--color-on-primary);font-size:16px;font-weight:600;padding:16px;
        border-radius:var(--radius-pill);cursor:pointer;">${esc(t('ritual.reopen'))}</button>
      <div style="font-size:12.5px;color:var(--color-text-faint);">${esc(t('ritual.tomorrowAgain'))}</div>
    </div>
  </div>`;
}

export function mountRitualDone(container, ctx, handlers = {}) {
  container.innerHTML = ritualDoneHtml(ctx);
  const slot = container.querySelector('[data-slot-mascot]');
  if (slot) slot.appendChild(Mascot({ kind: 'moon', size: 34 }));
  container.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-act="reopen"]');
    if (b && container.contains(b)) handlers.onReopen && handlers.onReopen();
  });
}
