// 컴프 **13e 결과 직전 3~5초 · 질문 칩 + 건너뛰기** 바인드 모듈 (DW-2R W3 · 2026-08-11).
//
// 충돌 판정(컴프 실측으로 2건 소멸 · 하나는 **내 판정을 정정**):
//   ① 3번째 선택지 `그냥 오늘 하루 전체` → **컴프가 이미 2택으로 교정**(0회). 충돌 소멸.
//      ★그리고 컴프 주석이 `alone` 문제까지 스스로 푼다 — *"칩은 2택 — 「전체」는 스킵 버튼이
//      담당하므로 중복 항목 없음"*. 실제로 **스킵 = 상황 미선택 = `bored` = 배포의 `alone`** 이라
//      `alone` 칩은 스킵과 중복이다. 칩을 지우는 게 아니라 **이 화면에서 안 그린다**(정의는 보존).
//   ④ `조금 더 자세히 해요` → **컴프가 이미 `고른 쪽으로 이야기가 달라져요`**(0회). 충돌 소멸.
//   ② 칩 표면이 셋 → **진입 8b 칩의 승격**으로 구현한다(신규 3번째 표면 금지).
//   ③ 하루 고정 계약 → **카드 전속**(질문 칩엔 「숨은 정보」 근거가 없다). After Context 존치.
//   ⑤ 라벨 형식 → ★**정정.** 앞서 「상태문 하나로」라 적었는데 **컴프가 마스터**이고 컴프는
//      질문문(`사람 사이에서 오늘 어떨까`)에 h1 도 `오늘 궁금한 건?` 이다. **질문문 채택** —
//      ②의 승격이라 두 형식이 **공존하지 않으므로** ⑤는 ②의 귀결로 닫힌다.
//   ⑥ `읽는 중이에요` 펄스 → **인위적 지연 없음**. 계산은 0.1ms 급이라 전환 프레임 1회만
//      보이고 바로 넘어간다(재현 창에 타이밍 변수를 안 늘린다 · reduced-motion 은 펄스 정지).
//
// ctx: { chips: [{key, label}] }   handlers: { onPick(key), onSkip }

import { t } from '../i18nClient.js';

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function contextStageHtml(ctx) {
  const c = ctx || {};
  const chips = Array.isArray(c.chips) ? c.chips : [];
  const sel = c.picked;
  const chip = (x) => {
    const on = x.key === sel;
    return `<button type="button" data-act="chip" data-key="${esc(x.key)}" aria-pressed="${on ? 'true' : 'false'}"
      style="width:100%;text-align:left;background:var(--color-surface);cursor:pointer;
      border:${on ? '2px solid var(--ritual-accent)' : '1px solid var(--color-border)'};
      border-radius:18px;padding:${on ? '15px 17px' : '16px 18px'};font-size:15px;font-weight:${on ? '600' : '500'};
      color:var(--color-text);display:flex;align-items:center;justify-content:space-between;gap:10px;">
      <span>${esc(x.label)}</span>${on ? '<span style="color:var(--ritual-accent);font-weight:700;">✓</span>' : ''}</button>`;
  };
  return `<div data-subject="self" style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
    <div style="padding:34px 24px 28px;display:flex;flex-direction:column;gap:22px;">
      <div style="text-align:center;">
        <h1 style="font-size:23px;font-weight:600;margin:0 0 8px;letter-spacing:-0.02em;">${esc(t('stage.title'))}</h1>
        <div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">${esc(t('stage.sub'))}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px;">${chips.map(chip).join('')}</div>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <button type="button" data-act="go" ${sel ? '' : 'disabled'} style="width:100%;
          background:var(--ritual-accent);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;
          padding:17px;border-radius:var(--radius-pill);cursor:pointer;opacity:${sel ? '1' : '.45'};">${esc(t('stage.go'))}</button>
        <button type="button" data-act="skip" style="width:100%;background:var(--color-surface);
          border:1px solid var(--color-border);color:var(--color-text);font-size:16px;font-weight:600;
          padding:16px;border-radius:var(--radius-pill);cursor:pointer;">${esc(t('stage.skip'))}</button>
      </div>
    </div>
  </div>`;
}

export function mountContextStage(container, ctx, handlers = {}) {
  const c = ctx || {};
  let picked = null;
  const render = () => { container.innerHTML = contextStageHtml({ ...c, picked }); };
  render();
  container.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-act]');
    if (!b || !container.contains(b) || b.disabled) return;
    const act = b.getAttribute('data-act');
    if (act === 'chip') { picked = b.getAttribute('data-key'); render(); return; }
    if (act === 'go') { if (picked) handlers.onPick && handlers.onPick(picked); return; }
    if (act === 'skip') { handlers.onSkip && handlers.onSkip(); }
  });
}
