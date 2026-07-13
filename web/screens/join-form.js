// R3(V6-6 배선) — JOIN FORM 무설치 합류(컴프·join-form 5a) 바인드 모듈.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(join-form.static.js 픽셀 진실)을 소유하되,
// step3 역주입 = 표시 카드를 **기능형 필드**로 배선한다(참여코드·생일 오버레이·닉네임 입력).
// 고정 UI 라벨은 t() 로, 값은 ${ctx.*}(esc) 로 주입. 엔진 호출 0(폼).
// 게스트 무설치 합류 진입(불변 #4 게스트 온보딩 면제 · public/join.html 규약).
//
// 상호작용(컴프 탭편집 → 기능형):
//   · 참여코드: 딥링크(코드 알려짐)=텍스트 표시 · 수동입력(showCodeInput)=input
//   · 생일: 표시 span + 투명 <input type=date> 오버레이(friend-entry birthOverlay 선례 · 탭=네이티브 피커)
//   · 닉네임(선택): 카드형 input
//
// ── ctx 계약 ──────────────────────────────────────────────────
//   code           string   참여 코드 표시(딥링크 · 예 "482619"). showCodeInput 면 무시.
//   showCodeInput  boolean  코드 수동입력 필드 노출(딥링크 아님)
//   min / max      string   생일 범위 'YYYY-MM-DD'(미래·비정상 차단 · 호출자 주입)
//
// mountJoinForm(container, ctx, handlers): innerHTML → 배선.
//   handlers = { onJoin(read) }. onJoin = api/room.php join(호출자 소관).
//   반환 { read: () => ({code, birth, nickname}), showError(msg), busy(bool) }.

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

const SUN_SVG = `<svg viewBox="0 0 54 54" width="64" height="64" role="img" aria-hidden="true"><line x1="27" y1="10.5" x2="27" y2="3" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="15.33" x2="43.97" y2="10.03" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="43.5" y1="27" x2="51" y2="27" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="38.67" x2="43.97" y2="43.97" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="27" y1="43.5" x2="27" y2="51" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="38.67" x2="10.03" y2="43.97" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="10.5" y1="27" x2="3" y2="27" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="15.33" x2="10.03" y2="10.03" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><circle cx="27" cy="27" r="16" fill="var(--mascot-sun-body)"/><circle cx="21.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><circle cx="32.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><ellipse cx="19" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><ellipse cx="35" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><path d="M22 27 Q27 33 32 27" fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2" stroke-linecap="round"/></svg>`;

/**
 * 컴프 join-form(무설치 합류) 아트보드 마크업(기능형 필드).
 * @param {object} ctx ctx 계약 참조
 * @returns {string}
 */
export function joinFormHtml(ctx) {
  const c = ctx || {};
  const rangeAttr = `${c.min ? ` min="${esc(c.min)}"` : ''}${c.max ? ` max="${esc(c.max)}"` : ''}`;
  // 코드: 수동입력 or 딥링크 표시.
  const codeField = c.showCodeInput
    ? `<div style="background:var(--color-surface);border:1.5px solid var(--color-border);border-radius:18px;padding:16px 20px;">
        <input data-role="code" inputmode="numeric" autocomplete="off" aria-label="${esc(t('join.codeInput'))}" placeholder="${esc(t('join.codeHint'))}" style="width:100%;border:none;background:transparent;font-family:ui-monospace,Menlo,monospace;font-size:30px;font-weight:500;letter-spacing:0.12em;text-align:center;color:var(--color-text);outline:none;">
      </div>`
    : `<div style="background:var(--color-surface);border:1.5px solid var(--color-border);border-radius:18px;padding:16px 20px;display:flex;justify-content:center;gap:12px;">
        <span style="font-family:ui-monospace,Menlo,monospace;font-size:30px;font-weight:500;letter-spacing:0.12em;color:var(--color-text);">${esc(c.code)}</span>
      </div>`;
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-party),rgba(249,232,214,0));padding:16px 24px 6px;">
          <div style="display:flex;justify-content:center;margin-bottom:8px;"><span style="display:inline-flex;align-items:center;gap:7px;background:var(--color-surface);border-radius:999px;padding:6px 13px;font-family:ui-monospace,Menlo,monospace;font-size:12px;color:var(--color-text-muted);"><span style="width:11px;height:6px;border:1.6px solid var(--element-earth);border-radius:99px;transform:rotate(-40deg);display:inline-block;"></span>yeona.app/join</span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:12px;margin-top:6px;">
            <span style="position:relative;width:64px;height:64px;display:inline-block;">${SUN_SVG}</span>
            <div style="text-align:center;"><h1 style="font-size:24px;font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">${t('join.title')}</h1><div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">${t('join.intro')}</div></div>
          </div>
        </div>
        <div style="padding:22px 24px 26px;display:flex;flex-direction:column;gap:18px;">
          <div style="display:flex;align-items:center;justify-content:center;gap:8px;font-size:12px;color:var(--color-text-faint);text-align:center;"><span style="width:5px;height:5px;border-radius:50%;background:var(--element-earth);flex:none;"></span>${t('party.ttlNotice')}</div>
          ${
            c.showCodeInput || c.code
              ? `<div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">${t('join.codeInput')}</div>
            ${codeField}
          </div>`
              : ''
          }
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">${t('birth.label')}</div>
            <div style="position:relative;background:var(--color-surface);border:1.5px solid var(--color-primary);border-radius:18px;padding:18px 20px;display:flex;align-items:baseline;gap:8px;">
              <span data-role="birthText" style="font-size:30px;font-weight:300;letter-spacing:0.02em;color:var(--color-text-faint);">YYYY.MM.DD</span>
              <span style="font-size:13px;color:var(--color-text-faint);margin-left:auto;">${t('onboarding.edit')}</span>
              <input type="date" data-role="birth"${rangeAttr} aria-label="${esc(t('birth.label'))}" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;border:none;cursor:pointer;">
            </div>
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">${t('birth.nickname')} <span style="color:var(--color-text-faint);">${t('common.optional')}</span></div>
            <div style="background:var(--color-surface);border-radius:18px;padding:15px 20px;">
              <input data-role="nick" autocomplete="off" aria-label="${esc(t('birth.nickname'))}" placeholder="${esc(t('birth.nicknameShort'))}" style="width:100%;border:none;background:transparent;font-size:16px;color:var(--color-text);outline:none;">
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:14px;margin-top:4px;">
            <div data-role="note" style="font-size:12px;color:var(--token-caution-fg);text-align:center;" hidden></div>
            <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">${t('join.privacyNote')}</div>
            <button data-act="join" style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">${t('join.submit')}</button>
          </div>
        </div>
      </div>`;
}

/**
 * 컨테이너에 렌더 + 필드 배선.
 * @param {HTMLElement} container
 * @param {object} ctx joinFormHtml ctx 계약
 * @param {{onJoin?:Function}} [handlers] onJoin(read) — 합류 버튼 클릭 시 호출.
 * @returns {{read:()=>{code:string,birth:string,nickname:string}, showError:(msg:string)=>void, busy:(b:boolean)=>void}}
 */
export function mountJoinForm(container, ctx, handlers = {}) {
  container.innerHTML = joinFormHtml(ctx);
  const q = (sel) => container.querySelector(sel);
  const birthInput = q('[data-role="birth"]');
  const birthText = q('[data-role="birthText"]');
  const nickInput = q('[data-role="nick"]');
  const codeInput = q('[data-role="code"]'); // 수동입력 모드만 존재
  const note = q('[data-role="note"]');
  const joinBtn = q('[data-act="join"]');

  // 생일 오버레이: 네이티브 date 값 → 표시 갱신(friend-entry 선례).
  if (birthInput && birthText) {
    birthInput.addEventListener('change', () => {
      const v = birthInput.value.trim();
      birthText.textContent = v ? v.replace(/-/g, '.') : 'YYYY.MM.DD';
      birthText.style.color = v ? 'var(--color-text)' : 'var(--color-text-faint)';
    });
  }

  const api = {
    read: () => ({
      code: codeInput ? codeInput.value.trim() : String((ctx && ctx.code) || '').trim(),
      birth: birthInput ? birthInput.value.trim() : '',
      nickname: nickInput ? nickInput.value.trim() : '',
      valid: !!(birthInput && typeof birthInput.checkValidity === 'function' ? birthInput.checkValidity() : true),
    }),
    showError: (msg) => {
      if (!note) return;
      note.hidden = false;
      note.textContent = msg;
    },
    busy: (b) => {
      if (joinBtn) joinBtn.disabled = !!b;
    },
  };

  if (joinBtn && typeof handlers.onJoin === 'function') {
    joinBtn.addEventListener('click', () => {
      if (note) note.hidden = true;
      handlers.onJoin(api.read());
    });
  }
  return api;
}
