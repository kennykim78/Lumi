// W-C step3 역주입 — REPORT ARCHIVE 구매 리포트 다시 보기(컴프·report-archive) 바인드 모듈.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(report-archive.static.js 픽셀 진실)을 소유하고,
// 고정 UI 라벨은 t() 로, 동적 리포트 메타·본문은 ${ctx.*}(esc) 로 주입한다. 엔진 호출 0.
// 리포트는 저장된 JSON(reportsStore 로컬) — 이 화면은 이미 결제·저장된 리포트를 전 섹션 펼쳐 보여준다.
// (아카이브 = 접혀 있던 15섹션이 전부 펼쳐진 열람 모드 · 결제 게이트 뒤 · 재열람 훅으로 진입.)
//
// 변환 규칙(report-archive.static.js → 이 파일):
//   · 목업 값(민수·82·즐거운 관계·본문·engine 1.4) → ${ctx.*}(esc) — 본문 리터럴 기본값 없음(불변 #2)
//   · 고정 UI 라벨(섹션 제목·복사·버전 스탬프) → ${t(EXISTING_KEY)}
//   · 인라인 hex(아이콘 흰 마크 white) → var(--color-on-primary)
//   · TL;DR 그림자 rgba → var(--elevation-float)(컴프 "유일한 그림자" 토큰)
//   · 페어 마스코트·스파크라인 = 컴프 인라인 SVG verbatim(장식)
//
// ── ctx 계약 (step4 라우터가 reportsStore 에서 채움) ──────────────
//   targetName    string  상대 표시명 (report.coach.pairCaption/review.eyebrow 슬롯)
//   score         number  관계 점수
//   tierLabel     string  등급 라벨
//   bandColor     string  점수 밴드 토큰 var (미지정 시 var(--element-wood))
//   summaryLine   string  hero 한 줄 요약
//   weekAction    string  이번 주 행동(복사 대상)
//   bullets       string[] 3줄 요약(미지정 시 생략)
//   overviewText  string  총평 본문
//   phasesText    string  시간의 흐름 본문
//   signals       Array<{label,pct,colorVar}>  다섯 신호 막대(미지정 시 생략)
//   dialogRecommend / dialogAvoid  string  대화 가이드 본문
//   recordText    string  기록 본문
//   engineVersion / reportPack  string|number  버전 스탬프
//
// mountReportArchive(container, ctx, handlers): innerHTML → data-act 배선.
//   handlers = { onBack, onShare, onCopyWeek }. 여기선 호출만.
//   (재열람 진입/삭제는 이 아카이브 마크업 밖 목록 화면 소관 — 갭 기록.)
//
// ⚠️ i18n 갭(step4/i18n-agent 가 ko·vi 동시 추가):
//   report.review.eyebrow = "이번 주 흐름 다시 보기 · {target}님"

import { t } from '../i18nClient.js';

/* ── HTML 이스케이프(값 XSS 가드) ── */
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* 3줄 요약 dot 색 순환. */
const BULLET_DOTS = ['var(--element-wood)', 'var(--element-earth)', 'var(--element-wood)'];

function bulletRow(text, i) {
  return `<div style="display:flex;gap:11px;align-items:flex-start;"><span style="width:7px;height:7px;border-radius:50%;background:${BULLET_DOTS[i % BULLET_DOTS.length]};margin-top:7px;"></span><span style="font-size:14.5px;line-height:1.5;flex:1;">${esc(text)}</span></div>`;
}

function signalRow(s) {
  const pct = Math.max(0, Math.min(100, Number(s && s.pct) || 0));
  return `<div style="display:flex;align-items:center;gap:10px;"><span style="font-size:12px;color:var(--color-text-muted);width:52px;">${esc(s && s.label)}</span><span style="flex:1;height:6px;background:var(--color-surface-alt);border-radius:999px;position:relative;"><span style="position:absolute;left:0;top:0;bottom:0;width:${pct}%;background:${(s && s.colorVar) || 'var(--element-wood)'};border-radius:999px;"></span></span></div>`;
}

/**
 * 컴프 report-archive(구매 리포트 전 섹션 열람) 아트보드 마크업.
 * @param {object} ctx ctx 계약 참조
 * @returns {string}
 */
export function reportArchiveHtml(ctx) {
  const c = ctx || {};
  const band = c.bandColor || 'var(--element-wood)';
  const score = Math.max(0, Math.min(100, Number(c.score) || 0));
  const bullets = (Array.isArray(c.bullets) ? c.bullets : []).map(bulletRow).join('');
  const signals = (Array.isArray(c.signals) ? c.signals : []).map(signalRow).join('');
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="padding:32px 24px 4px;display:flex;align-items:center;justify-content:space-between;"><span data-act="back" style="font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</span><span style="font-size:13px;color:var(--color-text-muted);">${t('report.review.title')}</span><span data-act="share" style="font-size:13px;color:var(--color-primary);font-weight:600;cursor:pointer;">${t('result.share')}</span></div>
        <div style="padding:14px 24px 26px;display:flex;flex-direction:column;gap:14px;">
          <div style="background:var(--color-surface);border-radius:24px;padding:24px;box-shadow:var(--elevation-float);display:flex;flex-direction:column;gap:18px;">
            <div style="display:flex;flex-direction:column;align-items:center;gap:8px;"><span style="position:relative;width:118px;height:74px;display:inline-block;"><span style="position:absolute;left:52px;top:0;width:7px;height:7px;border-radius:50%;background:var(--mascot-heart-antenna);"></span><span style="position:absolute;left:59px;top:0;width:7px;height:7px;border-radius:50%;background:var(--mascot-heart-antenna);"></span><span style="position:absolute;left:55px;top:3px;width:8px;height:8px;background:var(--mascot-heart-antenna);transform:rotate(45deg);border-radius:2px;"></span><span style="position:absolute;left:18px;top:22px;width:48px;height:48px;border-radius:50%;background:var(--mascot-moon-body);"></span><span style="position:absolute;left:33px;top:40px;width:4.5px;height:4.5px;border-radius:50%;background:var(--mascot-moon-ink);"></span><span style="position:absolute;left:44px;top:40px;width:4.5px;height:4.5px;border-radius:50%;background:var(--mascot-moon-ink);"></span><span style="position:absolute;left:37px;top:46px;width:8px;height:5px;border-bottom:2px solid var(--mascot-moon-ink);border-radius:0 0 9px 9px;"></span><span style="position:absolute;left:28px;top:45px;width:6px;height:4px;border-radius:50%;background:var(--mascot-moon-cheek);opacity:.7;"></span><span style="position:absolute;left:52px;top:18px;width:52px;height:52px;border-radius:50%;background:var(--element-water);"></span><span style="position:absolute;left:69px;top:37px;width:4.5px;height:4.5px;border-radius:50%;background:var(--color-text-muted);"></span><span style="position:absolute;left:82px;top:37px;width:4.5px;height:4.5px;border-radius:50%;background:var(--color-text-muted);"></span><span style="position:absolute;left:73px;top:43px;width:9px;height:5px;border-bottom:2px solid var(--color-text-muted);border-radius:0 0 10px 10px;"></span><span style="position:absolute;left:90px;top:43px;width:6px;height:4px;border-radius:50%;background:var(--illus-friend-sprout);opacity:.6;"></span></span><span style="font-size:12px;color:var(--color-text-faint);">${t('report.coach.pairCaption', { target: esc(c.targetName) })}</span></div>
            <div style="font-size:12px;color:var(--color-primary);font-weight:700;letter-spacing:0.02em;">${t('report.review.eyebrow', { target: esc(c.targetName) })}</div>
            <div style="display:flex;align-items:baseline;gap:11px;">
              <span style="width:10px;height:10px;border-radius:50%;background:${band};"></span>
              <span style="font-size:50px;font-weight:300;line-height:1;">${esc(c.score)}</span>
              <span style="font-size:15px;color:var(--color-text-muted);font-weight:500;">${esc(c.tierLabel)}</span>
            </div>
            <p style="margin:0;font-size:16px;line-height:1.6;color:var(--color-text);">${esc(c.summaryLine)}</p>
            <div>
              <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--color-text-faint);margin-bottom:7px;"><span>0</span><span>100</span></div>
              <div style="height:8px;background:var(--color-surface-alt);border-radius:999px;position:relative;">
                <div style="position:absolute;left:0;top:0;bottom:0;width:${score}%;background:var(--element-wood);border-radius:999px;"></div>
              </div>
            </div>
            <div style="background:var(--token-good-bg);border-radius:16px;padding:15px 16px;display:flex;align-items:center;gap:12px;">
              <div style="flex:1;"><div style="font-size:12px;color:var(--element-wood);font-weight:600;margin-bottom:3px;">${t('report.coach.weekLabel')}</div><div style="font-size:15px;font-weight:600;">${esc(c.weekAction)}</div></div>
              <button data-act="copyWeek" style="background:var(--color-surface);color:var(--element-wood);font-size:13px;font-weight:600;padding:9px 16px;border-radius:999px;cursor:pointer;">${t('signal.action.copy')}</button>
            </div>
          </div>
          <div style="background:var(--color-surface);border-radius:20px;padding:20px;display:flex;flex-direction:column;gap:14px;">${bullets}</div>
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="background:var(--color-surface);border-radius:18px;padding:18px 20px;">
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:9px;"><span style="width:22px;height:22px;border-radius:50%;background:var(--situation-bored);display:inline-flex;align-items:center;justify-content:center;"><span style="width:9px;height:11px;border-radius:2px;background:var(--color-on-primary);"></span></span><span style="font-size:15px;font-weight:600;">${t('report.group.overview')}</span></div>
              <p style="margin:0;font-size:13.5px;line-height:1.65;color:var(--color-text-muted);">${esc(c.overviewText)}</p>
            </div>
            <div style="background:var(--color-surface);border-radius:18px;padding:18px 20px;">
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:9px;"><span style="width:22px;height:22px;border-radius:50%;background:var(--token-good-bg);display:inline-flex;align-items:center;justify-content:center;"><span style="display:flex;align-items:flex-end;gap:1.5px;"><span style="width:2px;height:5px;background:var(--element-wood);"></span><span style="width:2px;height:8px;background:var(--element-wood);"></span><span style="width:2px;height:11px;background:var(--element-wood);"></span></span></span><span style="font-size:15px;font-weight:600;">${t('report.group.phases')}</span></div>
              <p style="margin:0 0 8px;font-size:13.5px;line-height:1.6;color:var(--color-text-muted);">${esc(c.phasesText)}</p>
              <svg width="100%" height="46" viewBox="0 0 320 46" preserveAspectRatio="none" style="overflow:visible;"><polyline points="10,32 60,34 110,26 160,20 210,22 260,14 310,8" fill="none" stroke="var(--element-wood)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="310" cy="8" r="4" fill="var(--element-wood)"/></svg>
            </div>
            <div style="background:var(--color-surface);border-radius:18px;padding:18px 20px;">
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:9px;"><span style="width:22px;height:22px;border-radius:50%;background:var(--token-mid-bg);display:inline-flex;align-items:center;justify-content:center;"><span style="display:grid;grid-template-columns:repeat(2,2.5px);gap:1.5px;"><span style="width:2.5px;height:2.5px;border-radius:50%;background:var(--element-earth);"></span><span style="width:2.5px;height:2.5px;border-radius:50%;background:var(--element-earth);"></span><span style="width:2.5px;height:2.5px;border-radius:50%;background:var(--element-earth);"></span><span style="width:2.5px;height:2.5px;border-radius:50%;background:var(--element-earth);"></span></span></span><span style="font-size:15px;font-weight:600;flex:1;">${t('report.group.strengths')}</span></div>
              <div style="display:flex;flex-direction:column;gap:9px;">${signals}</div>
            </div>
            <div style="background:var(--color-surface);border-radius:18px;padding:18px 20px;">
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:11px;"><span style="width:22px;height:22px;border-radius:50%;background:var(--situation-bored);display:inline-flex;align-items:center;justify-content:center;"><span style="width:12px;height:8px;border-radius:4px;background:var(--color-on-primary);"></span></span><span style="font-size:15px;font-weight:600;">${t('report.group.advice')}</span></div>
              <div style="background:var(--situation-bond);border-radius:12px;padding:11px 14px;margin-bottom:9px;"><div style="font-size:11px;color:var(--element-wood);font-weight:600;margin-bottom:3px;">${t('report.dialog.recommend')}</div><div style="font-size:13.5px;line-height:1.5;">${esc(c.dialogRecommend)}</div></div>
              <div style="background:var(--token-caution-bg);border-radius:12px;padding:11px 14px;"><div style="font-size:11px;color:var(--illus-rose-label);font-weight:600;margin-bottom:3px;">${t('report.dialog.avoid')}</div><div style="font-size:13.5px;line-height:1.5;">${esc(c.dialogAvoid)}</div></div>
            </div>
            <div style="background:var(--color-surface);border-radius:18px;padding:18px 20px;">
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:9px;"><span style="width:22px;height:22px;border-radius:50%;background:var(--token-caution-bg);display:inline-flex;align-items:center;justify-content:center;"><span style="width:9px;height:11px;border-radius:2px;background:var(--color-on-primary);border-left-width:2px;border-left-color:var(--color-text-muted);"></span></span><span style="font-size:15px;font-weight:600;">${t('report.group.forecast')}</span></div>
              <p style="margin:0;font-size:13.5px;line-height:1.65;color:var(--color-text-muted);">${esc(c.recordText)}</p>
            </div>
          </div>
          <div style="font-size:11px;color:var(--friend-gender-unset-ring);text-align:center;margin-top:2px;">${t('report.version.stamp', { engine: esc(c.engineVersion), report: esc(c.reportPack) })}</div>
        </div>
      </div>`;
}

/**
 * 컨테이너에 렌더 + data-act 배선.
 * @param {HTMLElement} container
 * @param {object} ctx reportArchiveHtml ctx 계약
 * @param {{onBack?:Function,onShare?:Function,onCopyWeek?:Function}} [handlers]
 */
export function mountReportArchive(container, ctx, handlers = {}) {
  container.innerHTML = reportArchiveHtml(ctx);
  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="share"]', handlers.onShare);
  wire('[data-act="copyWeek"]', handlers.onCopyWeek);
}
