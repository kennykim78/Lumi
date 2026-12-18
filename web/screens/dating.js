// R3 개정3 step3 — DATING(컴프 3c) 바인드 모듈. REFERENCE = web/screens/today.js(픽셀 동일 0-diff 검증).
//
// 접근 = Option B(strangler). 이 모듈이 승인된 컴프 마크업(step1 dating.static.js의 픽셀 진실)을
// 소유하고, 평범한 ctx 데이터 객체로 값만 주입한다. 기존 DOM 섹션빌더(dateChemiAxesCard,
// ChemistryCard …)는 호출하지 않는다(자체 마크업을 뿜어 레이아웃을 밀어냄 → R3 FAIL).
// 엔진/시드/freeze/퍼널·가격 경계 무접촉 — 엔진 OUTPUT shape만 읽어 ctx 계약 설계.
//
// ★ 퍼널 경계 불변: 5축 티저(공개 2행 + 블러 3행 + 잠금 오버레이 "남은 분석 N개가 기다려요")는
//   컴프 구조 그대로 = 표시(display)만. 실제 free/paid 슬라이스(공개 slice(0,2)·잠금 slice(2))·
//   가격 서버 authoritative(report.php)·결제는 step4 기존 로직 재사용. 여기선 마크업+핸들러 배선만.
//
// 변환 규칙(dating.static.js → 이 파일):
//   · 목업 텍스트 → ${ctx.*} (이름/유저텍스트는 esc() HTML 이스케이프)
//   · 고정 UI 라벨 → ${t(EXISTING_KEY)} (하드코딩 한글 0 · 불변 #2)
//   · 인라인 hex → var(--token) (tokens.css · 인라인 hex 0)
//   · 마스코트 → 컴프 3c 인라인 heart SVG(positioned spans)를 verbatim 보유 + hex→--mascot-heart-*
//     토큰화(공용 Mascot() 미사용 — R3 결과 4화면 규칙: 컴프 SVG를 토큰화해 그대로 사용)
//   · 나머지 인라인 style(위치/치수)은 컴프 그대로 보존(픽셀 동일성)
//
// ── ctx 계약 (step4 라우터가 엔진/콘텐츠에서 채움) ────────────────────────────
// [데이터: 엔진/콘텐츠 유래]
//   score        number  종합 케미 점수 (generatePairwise().score) · 컴프 76
//   band         'good'|'mid'|'caution'  점수 밴드(toBand) → 점수 dot 색
//   headline     string  상황(date) 리드 헤드라인 "오늘은 먼저\n말 걸기 좋은 날" · '\n' → <br>
//   publicRows   {label,score,band}[]  공개 2축(대화/취향) — 축 라벨·점수·밴드. width=score%
//   lockedCount  number  잠금 축 개수 (컴프 3) → 블러 행 수 + 오버레이 {n}
//   firstLine    string  첫 문장 추천 본문 (t(couple.dateFirstLine) 재사용값·컴프 정확 일치)
// [라벨 GAP: 정확 일치 i18n 키 부재 → 현재 ctx로 공급(step4가 키 결정/신설)]
//   scoreCaption   string  "오늘의 케미 점수"  (근접: couple.chemLabel="오늘의 케미" — 불일치)
//   copyLabel      string  "한 문장 복사"      (근접: signal.action.copy="복사" — 불일치)
//   reportCtaLabel string  "자세한 리포트 보기" (근접: report.cta — 불일치. ★가격/결제는 tap 시점
//                          step4에서 처리, 이 정적 라벨은 유지 — "리포트 열기 {price}"로 덮지 말 것)
//
// mountDating(container, ctx, handlers): innerHTML=datingHtml → 핸들러 배선.
//   handlers = { onBack, onCopy, onUnlock, onReport, onShare, saveCard?, pendingBlocks? }
//   saveCard = 호스트가 만든 SaveRowCard 노드(컴프 3c 저장 행) → [data-slot=save] 주입.
//   pendingBlocks = COMP-PENDING(3c) 노드 배열(온도·다가가기) → [data-slot=pending] 주입
//     (첫 문장↔저장 행 사이 · design-requests.md 요청 위치 선반영 · 미전달 시 렌더 영향 0).
//   (step4가 실제 구현 주입:
//   createResultView back / ActionMentCard onCopy+GA4 action_ment_copy /
//   teaser_unlock_tap+scrollToReportCta / reportCta createReport·mock-pay / openShareSheet).
//   여기선 호출만 — 퍼널·가격·프라이버시 로직 미포함.

import { t } from '../i18nClient.js';

/* ── HTML 이스케이프(이름/유저텍스트 XSS 가드) ── */
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* 줄바꿈 유지 이스케이프('\n' → <br>). 각 조각은 esc → 안전. */
function escLines(v) {
  return String(v == null ? '' : v)
    .split('\n')
    .map(esc)
    .join('<br>');
}

/* ── 밴드 → 토큰(데이터 색 = band·§9 색 역할 분리) ── */
const BAND_FG = { good: '--token-good-fg', mid: '--token-mid-fg', caution: '--token-caution-fg' };
function bandFg(b) {
  return `var(${BAND_FG[b] || BAND_FG.good})`;
}

/* 게이지 폭 clamp(0..100). */
function clampPct(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(100, v));
}

/**
 * 케미 5축 한 행(라벨 + 트랙+게이지 + 점수).
 * @param {string} label 축 라벨(esc)
 * @param {number} width 게이지 폭 % (공개행=score, 잠금행=컴프 폭)
 * @param {number|string} score 우측 점수 표기
 * @param {string} band 'good'|'mid'|'caution' → 게이지 색
 * @returns {string}
 */
function axisRow(label, width, score, band) {
  return (
    '<div style="display:flex;align-items:center;gap:12px;">' +
    `<span data-axis-label style="font-size:13px;color:var(--color-text-muted);width:44px;">${esc(label)}</span>` +
    '<div style="flex:1;height:8px;background:var(--color-surface-alt);border-radius:999px;overflow:hidden;">' +
    `<div style="width:${clampPct(width)}%;height:100%;background:${bandFg(band)};border-radius:999px;"></div></div>` +
    `<span style="font-size:14px;width:22px;text-align:right;">${esc(score)}</span></div>`
  );
}

/* 잠금(블러) 축 = 컴프 3c 값 그대로(에너지/가치관/거리감·폭·점수·밴드). 라벨은 t() 키 경유(한글 0).
   블러 뒤 장식이므로 표시만 — 실제 잠금/과금 슬라이스는 step4 기존 로직. lockedCount 로 slice. */
const LOCKED_AXES = [
  { key: 'signal.dateChemi.axis.energy', width: 60, score: 63, band: 'mid' },
  { key: 'signal.dateChemi.axis.values', width: 70, score: 71, band: 'good' },
  { key: 'signal.dateChemi.axis.distance', width: 55, score: 58, band: 'caution' },
];

/**
 * 컴프 3c 아트보드 마크업 문자열(heart 마스코트=컴프 인라인 SVG를 이 문자열 안에 verbatim 보유).
 * @param {object} ctx 상단 ctx 계약 참조
 * @returns {string}
 */
export function datingHtml(ctx) {
  const c = ctx || {};
  const publicRows = Array.isArray(c.publicRows) ? c.publicRows : [];
  const lockedN = Number.isFinite(Number(c.lockedCount)) ? Number(c.lockedCount) : 0;

  const publicRowsHtml = publicRows
    .map((r) => axisRow(r.label, r.score, r.score, r.band))
    .join('\n            ');

  const lockedRowsHtml = LOCKED_AXES.slice(0, Math.max(0, lockedN))
    .map((a) => axisRow(t(a.key), a.width, a.score, a.band))
    .join('\n                ');

  /* ★★0114 조건 1ⓒ — **잠금 축이 0 이면 자물쇠도 카운터도 안 그린다.**
   *   과금이 꺼지면 돈 낼 방법이 없다 ⇒ 「남은 분석 N개」는 **열 수 없는 자물쇠**다.
   *   이때 호스트가 다섯 축을 전부 `publicRows` 로 넘기므로 위에서 이미 다 그려졌다.
   *   ⚠️★**중첩 템플릿을 안 쓴다** — 본문 템플릿 안에 백틱을 또 열었더니 `silent-read` 의
   *     문자열 추적기가 그 뒤를 잘못 읽어 **멀쩡한 보간을 「가짜 보간」으로** 물었다.
   *     ⇒ 블록을 **밖에서 만들고** 한 번만 꽂는다(도구가 읽는 파일은 도구의 파서를 생각한다). */
  const lockBlockHtml = lockedN > 0
    ? `<div style="position:relative;">
              <div style="display:flex;flex-direction:column;gap:14px;filter:blur(4px);opacity:.65;">
                ${lockedRowsHtml}
              </div>
              <button type="button" data-act="unlock" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;position:absolute;inset:0;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;cursor:pointer;">
                <span style="position:relative;width:18px;height:16px;display:inline-block;"><span style="position:absolute;left:3px;top:0;width:12px;height:9px;border:2px solid var(--token-caution-fg);border-bottom:none;border-radius:6px 6px 0 0;"></span><span style="position:absolute;left:0;bottom:0;width:18px;height:11px;border-radius:3px;background:var(--token-caution-fg);"></span></span>
                <span style="font-size:13px;color:var(--date-lock-text);font-weight:600;background:var(--date-lock-badge-bg);padding:4px 12px;border-radius:999px;">${t('signal.teaser.locked', { n: lockedN })}</span>
              </button>
            </div>`
    : '';

  return `      <div data-subject="pair" style="display:flex;flex-direction:column;color:var(--color-text);margin-top:calc(-1 * var(--space-2xl));margin-inline:calc(-1 * var(--space-xl));">
        <div style="background:linear-gradient(var(--situation-date),rgba(248,227,234,0));padding:32px 24px 8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><button type="button" data-act="back" class="tap-hit" aria-label="${t('common.back')}" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</button><span style="font-size:13px;color:var(--color-text-muted);">${t('situation.date')}</span><button type="button" data-act="share" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:13px;color:var(--color-primary);font-weight:600;cursor:pointer;">${t('result.share')}</button></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:16px;margin-top:10px;">
            <span style="position:relative;width:64px;height:64px;flex:none;display:inline-block;"><span style="position:absolute;left:26px;top:2px;width:7px;height:7px;border-radius:50%;background:var(--mascot-heart-antenna);"></span><span style="position:absolute;left:31px;top:2px;width:7px;height:7px;border-radius:50%;background:var(--mascot-heart-antenna);"></span><span style="position:absolute;left:28px;top:5px;width:7px;height:7px;background:var(--mascot-heart-antenna);transform:rotate(45deg);"></span><span style="position:absolute;left:9px;top:14px;width:46px;height:46px;border-radius:50%;background:var(--mascot-heart-body);"></span><span style="position:absolute;left:21px;top:33px;width:6px;height:6px;border-radius:50%;background:var(--mascot-heart-ink);"></span><span style="position:absolute;left:38px;top:33px;width:6px;height:6px;border-radius:50%;background:var(--mascot-heart-ink);"></span><span style="position:absolute;left:14px;top:39px;width:9px;height:6px;border-radius:50%;background:var(--mascot-heart-cheek);"></span><span style="position:absolute;left:42px;top:39px;width:9px;height:6px;border-radius:50%;background:var(--mascot-heart-cheek);"></span><span style="position:absolute;left:28px;top:42px;width:9px;height:5px;border-bottom:2px solid var(--mascot-heart-ink);border-radius:0 0 10px 10px;"></span></span>
            <h1 data-anchor="hero" style="font-size:23px;font-weight:600;margin:0;letter-spacing:-0.02em;text-align:center;line-height:1.35;">${escLines(c.headline)}</h1>
          </div>
        </div>
        <div style="padding:20px 24px 28px;display:flex;flex-direction:column;gap:26px;">
          <div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
            <div style="display:flex;align-items:baseline;gap:10px;"><span style="width:10px;height:10px;border-radius:50%;background:${bandFg(c.band)};"></span><span style="font-size:56px;font-weight:300;line-height:1;">${esc(c.score)}</span></div>
            <div style="font-size:13px;color:var(--color-text-faint);">${esc(c.scoreCaption)}</div>
          </div>
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;display:flex;flex-direction:column;gap:16px;">
            <div style="display:flex;flex-direction:column;gap:4px;">
              <div style="font-size:15px;font-weight:600;">${t('signal.dateChemi.title')}</div>
              <div class="t-caption t-muted">${t('signal.dateChemi.caption')}</div>
            </div>
            ${publicRowsHtml}
            ${lockBlockHtml}
          </div>
          <div style="background:var(--situation-date);border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:14px;">
            <div style="font-size:12px;color:var(--color-text-muted);font-weight:600;">${t('couple.dateFirstTitle')}</div>
            <div style="font-size:16px;line-height:1.5;">"${esc(c.firstLine)}"</div>
            <button data-act="copy" class="tap-hit" style="align-self:flex-start;border:1px solid var(--date-firstline-btn-border);background:var(--color-surface);color:var(--illus-rose-label);font-size:14px;font-weight:600;padding:10px 18px;border-radius:999px;cursor:pointer;">${esc(c.copyLabel)}</button>
          </div>
          <!-- COMP-PENDING(3c) 슬롯 — 온도·다가가기 2블록(호스트 app.js 주입)을 **첫 문장↔저장 행 사이**에
               둔다(.Lumi_doc/design-requests.md 신축 로그 요청 위치 선반영). 컴프 회신 시 이 위치·스타일 재조정.
               미주입(다른 호출부)이면 빈 div = 렌더 영향 0. -->
          <div data-slot="pending"></div>
          <!-- 저장 행 카드 슬롯(컴프 3c) — 호스트(app.js)가 SaveRowCard(tone=date·기본 연인) 주입. -->
          <div data-slot="save"></div>
          ${/* ★★2026-08-28(지시 `0112` 조건 1) — **결제가 없으면 결제 버튼도 없다.**
               실측: `premiumEnabled` 를 꺼도 이 버튼은 그대로 떴다(VN 은 이미 false 인데도 1개).
               게이트는 `ctaBox`·친목 라벨에만 걸려 있었고 **이 자리는 플래그를 안 봤다.**
               ⇒ 라벨이 비면(호스트가 !premium 일 때 빈 문자열을 준다) **버튼 자체를 안 그린다.**
               ⚠️빈 라벨로 두면 **글자 없는 원색 버튼**이 남는다 — 그게 「빈 자리」다.
               ★새 결제 코드 0 · 가격 0 — 이미 있는 결정을 이 자리에 적용할 뿐이다. */ ''}
          ${String(c.reportCtaLabel || '').trim()
    ? `<button data-act="report" style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:15px;font-weight:600;padding:16px;border-radius:999px;cursor:pointer;">${esc(c.reportCtaLabel)}</button>`
    : ''}
        </div>
      </div>
`;
}

/**
 * 컨테이너에 렌더 + 핸들러 배선.
 * (마스코트=컴프 3c 인라인 heart SVG를 datingHtml 안에 verbatim 보유 — 공용 Mascot() 미사용.
 *  R3 규칙: 공용 컴포넌트는 컴프에서 드리프트하므로 결과 4화면은 컴프 SVG를 토큰화해 그대로 쓴다.)
 * ★ 퍼널·가격·프라이버시 로직 없음 — 주입된 핸들러만 호출(잠금 표시/슬라이스/결제=step4 기존 재사용).
 * @param {HTMLElement} container
 * @param {object} ctx  datingHtml ctx 계약
 * @param {{onBack?:Function,onCopy?:Function,onUnlock?:Function,onReport?:Function,onShare?:Function}} [handlers]
 */
export function mountDating(container, ctx, handlers = {}) {
  container.innerHTML = datingHtml(ctx);

  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="share"]', handlers.onShare);
  wire('[data-act="unlock"]', handlers.onUnlock);
  wire('[data-act="copy"]', handlers.onCopy);
  wire('[data-act="report"]', handlers.onReport);

  // 저장 행 카드 주입(호스트 소유 노드 · 저장 로직=savePerson 호스트).
  const saveSlot = container.querySelector('[data-slot="save"]');
  if (saveSlot && handlers.saveCard) saveSlot.replaceChildren(handlers.saveCard);

  // COMP-PENDING(3c): 온도·다가가기 2블록을 첫 문장↔저장 행 사이 슬롯에 주입(호스트 소유 노드).
  //   미전달이면 슬롯 비움 → 렌더 영향 0(회귀 0).
  const pendingSlot = container.querySelector('[data-slot="pending"]');
  if (pendingSlot && Array.isArray(handlers.pendingBlocks) && handlers.pendingBlocks.length) {
    pendingSlot.replaceChildren(...handlers.pendingBlocks.filter(Boolean));
    pendingSlot.style.display = 'contents'; // 주입 카드가 결과 열의 간격을 그대로 받는다(감싼 칸은 상자 0)
  }
}
