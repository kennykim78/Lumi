// W-B step3 역주입 — JOIN PAIR 2인 방 완성 대기(컴프·join-pair) 바인드 모듈. today.js 패턴 미러.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(join-pair.static.js 픽셀 진실)을 소유하고,
// 고정 UI 라벨은 t() 로, 상대 표시명만 ${ctx.partnerName}(esc) 로 주입한다. 엔진 호출 0.
// 순수 대기 화면(제출 없음 · 폴링은 라우터 소유 · W7-1 pair kind 2인 완성 UI).
//
// 변환 규칙(join-pair.static.js → 이 파일):
//   · "지현" → ${ctx.partnerName} (join.pair.body 슬롯 {name})
//   · 고정 UI 라벨 → ${t(join.pair.title|body|note)} (하드코딩 한글 0 · 불변 #2)
//   · "yeona.app/join" = 브랜드/URL 락업(리터럴 보존 · join-form.js 정합)
//   · 하트·달 페어 마스코트 = 컴프 인라인 SVG verbatim
//   · 인라인 hex 0(컴프 전량 토큰)
//
// ── ctx 계약 (step4 라우터가 채움) ──────────────────────────────
//   partnerName  string  상대 표시명(폴백 = t('people.anonymous') · 원시 생년/id 미유입)
//
// mountJoinPair(container, ctx): innerHTML 만(순수 대기 · 핸들러 0). 완성 전이는 라우터 소유(step4).

import { t } from '../i18nClient.js';

/* ── HTML 이스케이프(표시명 XSS 가드) ── */
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * 컴프 join-pair(2인 완성 대기) 아트보드 마크업.
 * @param {object} ctx ctx 계약 참조
 * @returns {string}
 */
export function joinPairHtml(ctx) {
  const c = ctx || {};
  const partner = c.partnerName != null && c.partnerName !== '' ? c.partnerName : t('people.anonymous');
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);position:relative;">
        <span style="position:absolute;left:78px;top:150px;width:6px;height:6px;background:var(--mascot-heart-antenna);transform:rotate(45deg);border-radius:1px;opacity:.5;"></span>
        <span style="position:absolute;right:84px;top:210px;width:5px;height:5px;background:var(--element-earth);transform:rotate(45deg);border-radius:1px;opacity:.5;"></span>
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:56px 32px;text-align:center;">
          <div style="display:flex;justify-content:center;margin-bottom:2px;"><span style="display:inline-flex;align-items:center;gap:7px;background:var(--color-surface);border-radius:999px;padding:6px 13px;font-family:ui-monospace,Menlo,monospace;font-size:12px;color:var(--illus-rose-label);"><span style="width:11px;height:6px;border:1.6px solid var(--mascot-heart-antenna);border-radius:99px;transform:rotate(-40deg);display:inline-block;"></span>yeona.app/join</span></div>
          <!-- pair mascots meeting -->
          <span style="position:relative;width:150px;height:88px;display:inline-block;">
            <span style="position:absolute;left:8px;top:14px;width:64px;height:64px;display:inline-block;"><svg viewBox="0 0 54 54" width="64" height="64"><circle cx="25" cy="4" r="3" fill="var(--mascot-heart-body)"/><circle cx="29" cy="4" r="3" fill="var(--mascot-heart-body)"/><rect x="24" y="4" width="6" height="6" rx="1" transform="rotate(45 27 7)" fill="var(--mascot-heart-body)"/><circle cx="27" cy="32" r="20" fill="var(--mascot-heart-body)"/><circle cx="19.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/><circle cx="34.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/><ellipse cx="15" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/><ellipse cx="39" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/><path d="M23 36 Q27 40 31 36" fill="none" stroke="var(--mascot-heart-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
            <span style="position:absolute;right:8px;top:10px;width:60px;height:60px;display:inline-block;"><svg viewBox="0 0 54 54" width="60" height="60"><rect x="46" y="0" width="8" height="8" rx="1.5" transform="rotate(45 50 4)" fill="var(--element-earth)"/><circle cx="26" cy="28" r="21" fill="var(--mascot-moon-body)"/><path d="M16 25 Q20 30 24 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><path d="M30 25 Q34 30 38 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><ellipse cx="15.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><ellipse cx="38.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><path d="M22 33 Q26 38 30 33" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
            <span style="position:absolute;left:69px;top:38px;color:var(--mascot-heart-antenna);font-size:18px;">♥</span>
          </span>
          <div>
            <h1 style="font-size:25px;font-weight:600;line-height:1.3;margin:-4.25px 0 7.75px;letter-spacing:-0.02em;">${t('join.pair.title')}</h1>
            <div style="font-size:15px;color:var(--color-text-muted);line-height:1.6;">${esc(t('join.pair.body', { name: partner }))}</div>
          </div>
          <div style="font-size:13px;color:var(--color-text-faint);line-height:1.5;margin-top:4px;">${t('join.pair.note')}</div>
        </div>
      </div>`;
}

/**
 * 컨테이너에 렌더(순수 대기 · 핸들러 0 · 전이는 라우터 소유).
 * @param {HTMLElement} container
 * @param {object} [ctx] joinPairHtml ctx 계약
 */
export function mountJoinPair(container, ctx) {
  container.innerHTML = joinPairHtml(ctx);
}
