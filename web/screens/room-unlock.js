// W-D step3 역주입 — ROOM UNLOCK 소프트잠금 해금(컴프·room-unlock) 바인드 모듈. room-solo.js 패턴 미러.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(room-unlock.static.js 픽셀 진실)을 소유하고,
// 고정 UI 라벨은 t() 로, 값(상대·점수·5축·첫문장)은 ${ctx.*}(esc) 로 주입한다. 엔진 호출 0(표시).
// F2 소프트잠금 완성 뷰 = 폴링으로 상대가 합류하면 반쪽 결과가 풀버전으로 해금되는 소개팅 궁합 결과.
// 폴링은 ui/poller 소관 · 이 화면은 해금된 결과(score·axes·line)를 ctx 로 받아 렌더만.
//
// 변환 규칙(room-unlock.static.js → 이 파일):
//   · 목업 값(지현·86·설레는 케미·5축 %·첫문장) → ${ctx.*}(esc)
//   · 고정 UI 라벨 → ${t(EXISTING_KEY)} (하드코딩 한글 0 · 불변 #2)
//   · 인라인 hex(체크마크 white) → var(--color-on-primary)
//   · 페어 마스코트(달·하트) = 컴프 인라인 SVG verbatim
//   · 첫 문장 기본값 = t('couple.dateFirstLine') (한글 리터럴 회피)
//
// ── ctx 계약 (step4 라우터가 채움) ──────────────────────────────
//   partnerName  string   상대 표시명 (표시명만 · 생일/id 미노출 · 불변 프라이버시)
//   score        number   케미 종합점수 (예 86)
//   tierLabel    string   등급 라벨 (예 "설레는 케미" · 콘텐츠 팩)
//   bandColor    string   점수 밴드 색 토큰 var (미지정 시 var(--element-wood))
//   line         string   오늘의 한 줄 (관계 흐름 산문)
//   axes         Array<{label,pct,colorVar}>  케미 5축(미지정 시 dateChemi.axis 라벨 + 균등)
//   firstLine    string   첫 문장 추천(미지정 시 couple.dateFirstLine)
//   situation    string?  'date'|'bond'|null — 그라데이션 토큰·상단 태그 라벨만(레이아웃 불변).
//                         미지정 = 컴프 기본(소개팅 로즈) → 회귀 0.
//   bodySlot     boolean? true 면 기본 본문(5축 카드 + 첫문장 카드) 대신 **빈 `[data-slot=body]`** 하나만
//                         렌더한다. 캘러가 그 슬롯을 채운다.
//                         ★A안 계약: 이 모듈은 **크롬만 공유**한다 — 카테고리 전용 분기를 여기에 넣지 마라.
//                         (친목 해금은 우정 섹션을 슬롯에 주입 · 소개팅은 기본 본문 사용)
//   mountRoomUnlock 반환값 `{ bodySlot, heading }` 으로 주입 대상·포커스 대상을 받는다.
//   ★ heading = 해금 배지를 **<h2 tabindex="-1">** 로 승격한 것(시각 동일 · margin:0 로 기본값 상쇄).
//     폴러가 사용자 조작 없이 뷰를 갈아끼울 때 포커스가 BODY 로 떨어지는 걸 막는 착지점이다.
//
// mountRoomUnlock(container, ctx, handlers): innerHTML → data-act 배선.
//   handlers = { onBack, onShare, onCopy }. (onCopy = 첫 문장 복사 · 로컬.) 여기선 호출만.

import { t } from '../i18nClient.js';

/* 상황별 헤더 그라데이션(--situation-* 토큰 + 컴프 페이드 tail) · 태그 라벨. 컴프 기본 = date. */
const SITUATION_HEAD = {
  date: { grad: 'linear-gradient(var(--situation-date),rgba(248,227,234,0))', tagKey: 'couple.titleDate' },
  bond: { grad: 'linear-gradient(var(--situation-bond),rgba(230,240,226,0))', tagKey: 'couple.titleBond' },
};
function headOf(situation) {
  return SITUATION_HEAD[String(situation || '')] || SITUATION_HEAD.date;
}

/* ── HTML 이스케이프(값 XSS 가드) ── */
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* 5축 기본값(컴프 %·색 · 라벨은 signal.dateChemi.axis 키). */
function defaultAxes() {
  const ax = 'signal.dateChemi.axis';
  return [
    { label: t(`${ax}.talk`), pct: 90, colorVar: 'var(--element-wood)' },
    { label: t(`${ax}.taste`), pct: 82, colorVar: 'var(--element-wood)' },
    { label: t(`${ax}.energy`), pct: 74, colorVar: 'var(--element-earth)' },
    { label: t(`${ax}.values`), pct: 68, colorVar: 'var(--element-earth)' },
    { label: t(`${ax}.distance`), pct: 78, colorVar: 'var(--element-wood)' },
  ];
}

/* 축 막대 한 줄(pct clamp 0..100). */
function axisRow(a) {
  const pct = Math.max(0, Math.min(100, Number(a && a.pct) || 0));
  return `<div style="display:flex;align-items:center;gap:12px;"><span style="font-size:13px;color:var(--color-text-muted);width:44px;">${esc(a && a.label)}</span><span style="flex:1;height:7px;background:var(--color-surface-alt);border-radius:999px;position:relative;overflow:hidden;"><span style="position:absolute;left:0;top:0;bottom:0;width:${pct}%;background:${(a && a.colorVar) || 'var(--element-wood)'};border-radius:999px;"></span></span></div>`;
}

/**
 * 컴프 room-unlock(소프트잠금 해금 결과) 아트보드 마크업.
 * @param {object} ctx ctx 계약 참조
 * @returns {string}
 */
export function roomUnlockHtml(ctx) {
  const c = ctx || {};
  const head = headOf(c.situation);
  const band = c.bandColor || 'var(--element-wood)';
  const axes = (Array.isArray(c.axes) && c.axes.length ? c.axes : defaultAxes()).map(axisRow).join('');
  const firstLine = c.firstLine != null && c.firstLine !== '' ? c.firstLine : t('couple.dateFirstLine');
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:${head.grad};padding:30px 24px 6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><button type="button" data-act="back" class="tap-hit" aria-label="${t('common.back')}" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</button><span style="font-size:13px;color:var(--color-text-muted);">${t(head.tagKey)}</span><button type="button" data-act="share" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:13px;color:var(--color-primary);font-weight:600;cursor:pointer;">${t('result.share')}</button></div>
        </div>
        <div style="padding:8px 24px 26px;display:flex;flex-direction:column;gap:18px;">
          <h2 data-region="unlock-heading" tabindex="-1" style="margin:0;font-size:13px;display:inline-flex;align-self:center;align-items:center;gap:8px;background:var(--token-good-bg);color:var(--element-wood);font-size:13px;font-weight:600;padding:8px 16px;border-radius:999px;"><span style="width:16px;height:16px;border-radius:50%;background:var(--element-wood);display:inline-flex;align-items:center;justify-content:center;"><span style="width:6px;height:3px;border-left:2px solid var(--color-on-primary);border-bottom:2px solid var(--color-on-primary);transform:rotate(-45deg);margin-top:-1px;"></span></span>${t('couple.unlocked')}</h2>
          <p class="t-body t-muted" data-copy-help="couple.unlockedHelp">${esc(t('couple.unlockedHelp'))}</p>
          <div style="display:flex;flex-direction:column;align-items:center;gap:10px;">
            <span style="position:relative;width:132px;height:74px;display:inline-block;">
              <span style="position:absolute;left:6px;top:12px;width:56px;height:56px;display:inline-block;"><svg viewBox="0 0 54 54" width="56" height="56"><rect x="46" y="0" width="8" height="8" rx="1.5" transform="rotate(45 50 4)" fill="var(--element-earth)"/><circle cx="26" cy="28" r="21" fill="var(--mascot-moon-body)"/><path d="M16 25 Q20 30 24 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><path d="M30 25 Q34 30 38 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><ellipse cx="15.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><ellipse cx="38.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><path d="M22 33 Q26 38 30 33" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
              <span style="position:absolute;right:6px;top:8px;width:60px;height:60px;display:inline-block;"><svg viewBox="0 0 54 54" width="60" height="60"><circle cx="25" cy="4" r="3" fill="var(--mascot-heart-body)"/><circle cx="29" cy="4" r="3" fill="var(--mascot-heart-body)"/><rect x="24" y="4" width="6" height="6" rx="1" transform="rotate(45 27 7)" fill="var(--mascot-heart-body)"/><circle cx="27" cy="32" r="20" fill="var(--mascot-heart-body)"/><circle cx="19.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/><circle cx="34.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/><ellipse cx="15" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/><ellipse cx="39" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/><path d="M23 36 Q27 40 31 36" fill="none" stroke="var(--mascot-heart-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
              <span style="position:absolute;left:60px;top:34px;color:var(--mascot-heart-antenna);font-size:16px;">♥</span>
            </span>
            <div style="font-size:13px;color:var(--color-text-muted);">${t('me')} <span style="color:var(--mascot-heart-antenna);">♥</span> ${esc(c.partnerName)}</div>
            <div style="display:flex;align-items:baseline;gap:10px;"><span style="width:10px;height:10px;border-radius:50%;background:${band};"></span><span style="font-size:52px;font-weight:300;line-height:1;">${esc(c.score)}</span><span style="font-size:15px;color:var(--color-text-muted);">${esc(c.tierLabel)}</span></div>
          </div>
          <p style="margin:0;font-size:15px;line-height:1.6;text-align:center;color:var(--color-text);">${esc(c.line)}</p>
${c.bodySlot
        ? `<div data-slot="body" style="display:flex;flex-direction:column;gap:18px;"></div>`
        : `          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;">
            <div style="font-size:15px;font-weight:600;margin-bottom:6px;">${t('signal.dateChemi.title')}</div>
            <div style="font-size:12.5px;color:var(--color-text-faint);line-height:1.55;margin-bottom:14px;">${t('signal.dateChemi.caption')}</div>
            <div style="display:flex;flex-direction:column;gap:12px;">${axes}</div>
          </div>
          <div style="background:var(--situation-date);border-radius:18px;padding:16px 18px;display:flex;align-items:center;gap:12px;">
            <div style="flex:1;"><div style="font-size:12px;color:var(--illus-rose-label);font-weight:600;margin-bottom:3px;">${t('couple.dateFirstTitle')}</div><div style="font-size:14.5px;font-weight:500;line-height:1.4;">${esc(firstLine)}</div></div>
            <button data-act="copy" class="tap-hit" style="border:1px solid var(--date-firstline-btn-border);background:var(--color-surface);color:var(--illus-rose-label);font-size:13px;font-weight:600;padding:9px 15px;border-radius:999px;cursor:pointer;flex:none;">${t('signal.action.copy')}</button>
          </div>`}
        </div>
      </div>`;
}

/**
 * 컨테이너에 렌더 + data-act 배선.
 * @param {HTMLElement} container
 * @param {object} ctx roomUnlockHtml ctx 계약
 * @param {{onBack?:Function,onShare?:Function,onCopy?:Function}} [handlers]
 * @returns {{bodySlot: HTMLElement|null, heading: HTMLElement|null}} 본문 슬롯 · 포커스 착지 헤딩
 */
export function mountRoomUnlock(container, ctx, handlers = {}) {
  container.innerHTML = roomUnlockHtml(ctx);
  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="share"]', handlers.onShare);
  wire('[data-act="copy"]', handlers.onCopy);
  // 캘러가 본문을 채울 슬롯(ctx.bodySlot 일 때만 존재). 없으면 null → 기본 본문 사용 중.
  return {
    bodySlot: container.querySelector('[data-slot="body"]'),
    heading: container.querySelector('[data-region="unlock-heading"]'),
  };
}
