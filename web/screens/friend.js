// R3 개정3 step3 역주입 — FRIEND(컴프 3a) 바인드 모듈. today.js 패턴을 정확히 미러.
//
// 접근 = Option B(strangler). 이 모듈이 승인된 컴프 마크업(step1 friend.static.js의 픽셀 진실)을
// 소유하고, 평범한 ctx 데이터 객체로 값만 주입한다. 기존 DOM 섹션빌더(bondFriendshipSections,
// friendTraitCards, friendIndexSection, bondGenderChips …)는 호출하지 않는다(자체 마크업을 뿜어
// 레이아웃을 밀어냄 → R3 FAIL). 엔진/시드/freeze 무접촉 — 엔진 OUTPUT shape만 읽어 ctx 계약 설계.
//
// 변환 규칙(friend.static.js → 이 파일):
//   · 목업 텍스트 → ${ctx.*} (이름/유저텍스트는 esc() HTML 이스케이프)
//   · 고정 UI 라벨 → ${t(EXISTING_KEY)} (하드코딩 한글 0 · 불변 #2)
//   · 인라인 hex → var(--token) (tokens.css · 인라인 hex 0)
//   · 마스코트 → 컴프 3a 인라인 cloud SVG를 verbatim 보유 + hex→--mascot-cloud-* 토큰화
//     (공용 Mascot()는 컴프에서 드리프트 → R3 결과 4화면 규칙: 컴프 SVG 그대로 사용)
//   · 나머지 인라인 style(위치/치수)은 컴프 그대로 보존(픽셀 동일성)
//   · 컴프 삽화(성별 아이콘·성향 카드 스마일/플러스·투두 두 동물)는 전부 보존(드롭 금지)
//
// ── ctx 계약 (step4 라우터가 엔진/콘텐츠에서 채움) ────────────────────────────
// [데이터: 엔진/콘텐츠 유래]
//   partnerName  string  상대 표시명 "민수" (rawB.nickname · id/시드 미접촉)
//   score        number  우정 지수 (generatePairwise().score)
//   band         'good'|'mid'|'caution'  점수 밴드(toBand) → 지수 dot 색 (기본 good)
//   indexLine    string  "만나면 시간 순삭이에요" (scenario.friend.index[band][pick])
//   traitCards   [{title,body}×2]  성향 케미 2픽 (scenario.friend.trait, salt friend:trait:/friend:trait2:)
//                                  아이콘은 위치별 고정 컴프 삽화(index0=스마일/mid, index1=플러스/bond)
//   todoBody     string  오늘 함께하면 좋을 것 본문 (friend.todo pick) · '\n' → <br>
//   ment         string  오늘의 행동 멘트 (scenario.friend.ment pick) · '\n' → <br>
//   gender       'male'|'female'|'unset'|null  선택된 성별(로컬 lumi:* only) → 성별 칩 active 상태
// [라벨 GAP: ctx로 공급(step4가 키 결정/신설) — 하드코딩·키 발명 금지]
//   indexTitle   string  "우정 지수"        (근접 EXACT 존재: scenario.sec.friendIndex — 작업지시서가 ctx 경유 명시)
//   genderHint   string  "성별을 고르면 우정 케미를 더 정확히 풀어드려요" (근접 EXACT 존재: signal.bondGender.hint — 지시서가 ctx 경유 명시)
//   todoTitle    string  "오늘 친구와 함께하면 좋을 것" (근접 scenario.sec.friendTodo="오늘 친구와 하면 좋을 것" — 1어절 불일치)
//   copyLabel    string  "한 문장 복사"     (근접 signal.action.copy="복사" — 불일치)
//   ctaLabel     string  "민수도 불러서 같이 확인하기" ({name} 보간 · 일치 키 없음 = summon.bringPartner MISSING)
//   reportCtaLabel string "민수와의 관계 리포트 보기" (t('result.friend.reportCta') · 없으면 CTA 미출력)
//
// mountFriend(container, ctx, handlers): innerHTML=friendHtml → 핸들러 배선.
//   handlers = { onBack, onCopyMent, onSummon, onGender, onShare?, onReport?, saveCard? }
//   saveCard = 호스트가 만든 SaveRowCard 노드(저장 로직=savePerson 호스트 소유) → [data-slot=save] 주입.
//   (step4가 실제 구현 주입: createResultView back / ActionMentCard onCopy+GA4 action_ment_copy(category:friend) /
//    summonTeaser onCta→#/party / bondGenderChips setSelfGender LOCAL(GA4/서버 미유입). 여기선 호출만.)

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

/* ── 성별 칩(S7): 컴프 3칩 verbatim. active=선택된 성별(ctx.gender) → good-fg 필드 + 화이트 텍스트/아이콘.
   비선택=컴프 칩 정체성(남=good-fg 아웃라인·여=핑크 아웃라인·미선택=회색 링). 아이콘 삽화 보존. */
const GENDER_LABEL = {
  male: 'signal.bondGender.male',
  female: 'signal.bondGender.female',
  unset: 'signal.bondGender.unset',
};
function personIcon(color) {
  return (
    '<span style="position:relative;width:14px;height:13px;display:inline-block;">' +
    `<span style="position:absolute;left:4px;top:0;width:6px;height:6px;border-radius:50%;background:${color};"></span>` +
    `<span style="position:absolute;left:1px;top:6px;width:12px;height:7px;border-radius:6px 6px 0 0;background:${color};"></span>` +
    '</span>'
  );
}
function unsetIcon(ring, txt) {
  return `<span style="width:14px;height:14px;border-radius:50%;border:1.5px solid ${ring};display:inline-flex;align-items:center;justify-content:center;font-size:9px;color:${txt};">?</span>`;
}
function genderChip(kind, selected) {
  const active = kind === selected;
  const on = 'var(--color-on-primary)';
  let bg;
  let border = '';
  let text;
  let icon;
  if (active) {
    bg = 'var(--token-good-fg)';
    text = on;
    icon = kind === 'unset' ? unsetIcon(on, on) : personIcon(on);
  } else {
    bg = 'var(--color-surface)';
    border = 'border:1px solid var(--friend-chip-border);';
    if (kind === 'male') {
      text = 'var(--token-good-fg)';
      icon = personIcon('var(--token-good-fg)');
    } else if (kind === 'female') {
      text = 'var(--friend-gender-female-text)';
      icon = personIcon('var(--friend-gender-female-icon)');
    } else {
      text = 'var(--color-text-faint)';
      icon = unsetIcon('var(--friend-gender-unset-ring)', 'var(--color-text-faint)');
    }
  }
  return `<span data-act="gender" data-gender="${kind}" style="display:inline-flex;align-items:center;gap:6px;background:${bg};${border}color:${text};border-radius:999px;padding:8px 15px;font-size:13px;font-weight:600;cursor:pointer;">${icon}${t(GENDER_LABEL[kind])}</span>`;
}

/* ── 성향 케미 카드 아이콘(S9): 위치별 고정 컴프 삽화. index0=스마일(mid), index1=플러스(bond). ── */
const TRAIT_ICONS = [
  '<span style="position:relative;width:24px;height:24px;flex:none;display:inline-block;">' +
    '<span style="position:absolute;inset:0;border-radius:50%;background:var(--token-mid-bg);"></span>' +
    '<span style="position:absolute;left:6px;top:8px;width:3.5px;height:3.5px;border-radius:50%;background:var(--token-mid-fg);"></span>' +
    '<span style="position:absolute;left:14px;top:8px;width:3.5px;height:3.5px;border-radius:50%;background:var(--token-mid-fg);"></span>' +
    '<span style="position:absolute;left:7px;top:12px;width:10px;height:6px;border-bottom:2px solid var(--token-mid-fg);border-radius:0 0 10px 10px;"></span>' +
    '</span>',
  '<span style="position:relative;width:24px;height:24px;flex:none;display:inline-block;">' +
    '<span style="position:absolute;inset:0;border-radius:50%;background:var(--situation-bond);"></span>' +
    '<span style="position:absolute;left:10px;top:4px;width:4px;height:16px;background:var(--token-good-fg);border-radius:2px;"></span>' +
    '<span style="position:absolute;left:4px;top:10px;width:16px;height:4px;background:var(--token-good-fg);border-radius:2px;"></span>' +
    '</span>',
];
function traitCard(index, card) {
  const c = card || {};
  return (
    '<div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:18px;">' +
    `<div style="display:flex;align-items:center;gap:10px;font-size:15px;font-weight:600;margin-bottom:5px;">${TRAIT_ICONS[index] || ''}${esc(c.title)}</div>` +
    `<div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">${esc(c.body)}</div>` +
    '</div>'
  );
}

/**
 * 컴프 3a 아트보드 마크업 문자열(cloud 마스코트=컴프 인라인 SVG를 이 문자열 안에 verbatim 보유).
 * @param {object} ctx 상단 ctx 계약 참조
 * @returns {string}
 */
export function friendHtml(ctx) {
  const c = ctx || {};
  const traits = c.traitCards || [];
  // 8c2(친구×친구 · 제3자) displayOnly: 소환 버튼·성별 칩 미출력(불변 #5 제3자 최소화).
  //   공유(share)도 18px 스페이서로 대체(당사자 노출 금지). displayOnly falsy → 아래 마크업 바이트 동일.
  const displayOnly = c.displayOnly || false;

  return `      <div data-subject="pair" style="display:flex;flex-direction:column;color:var(--color-text);margin-top:calc(-1 * var(--space-2xl));margin-inline:calc(-1 * var(--space-xl));">
        <div style="background:linear-gradient(var(--situation-bond),rgba(230,240,226,0));padding:32px 24px 6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><button type="button" data-act="back" class="tap-hit" aria-label="${t('common.back')}" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</button><span style="font-size:13px;color:var(--color-text-muted);">${t('result.catFriend')}</span>${displayOnly ? '<span style="width:18px;"></span>' : `<button type="button" data-act="share" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:13px;color:var(--color-primary);font-weight:600;cursor:pointer;">${t('result.share')}</button>`}</div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:12px;margin-top:6px;">
            <span style="position:relative;width:64px;height:64px;flex:none;display:inline-block;"><span style="position:absolute;left:5px;top:24px;width:54px;height:28px;border-radius:16px;background:var(--mascot-cloud-body);"></span><span style="position:absolute;left:10px;top:14px;width:26px;height:26px;border-radius:50%;background:var(--mascot-cloud-body);"></span><span style="position:absolute;left:31px;top:10px;width:28px;height:28px;border-radius:50%;background:var(--mascot-cloud-body);"></span><span style="position:absolute;left:22px;top:31px;width:6px;height:6px;border-radius:50%;background:var(--mascot-cloud-ink);"></span><span style="position:absolute;left:38px;top:31px;width:6px;height:6px;border-radius:50%;background:var(--mascot-cloud-ink);"></span><span style="position:absolute;left:28px;top:37px;width:10px;height:6px;border-bottom:2px solid var(--mascot-cloud-ink);border-radius:0 0 10px 10px;"></span><span style="position:absolute;left:16px;top:37px;width:7px;height:5px;border-radius:50%;background:var(--mascot-cloud-cheek);opacity:.7;"></span><span style="position:absolute;left:43px;top:37px;width:7px;height:5px;border-radius:50%;background:var(--mascot-cloud-cheek);opacity:.7;"></span></span>
            <div style="text-align:center;"><div style="font-size:13px;color:var(--color-text-muted);margin-bottom:4px;">${t('couple.bondHeadline')}</div><div style="font-size:26px;font-weight:600;letter-spacing:-0.02em;">${esc(c.partnerName)}</div></div>
            ${displayOnly ? '' : `<div style="display:flex;flex-direction:column;align-items:center;gap:8px;">
              <div style="display:flex;gap:8px;">
                ${genderChip('male', c.gender)}
                ${genderChip('female', c.gender)}
                ${genderChip('unset', c.gender)}
              </div>
              <div style="display:flex;align-items:center;gap:7px;"><span style="position:relative;width:13px;height:13px;display:inline-block;"><span style="position:absolute;left:5px;top:0;width:3px;height:13px;background:var(--token-mid-fg);border-radius:2px;"></span><span style="position:absolute;left:0;top:5px;width:13px;height:3px;background:var(--token-mid-fg);border-radius:2px;"></span></span><span style="font-size:12px;color:var(--color-text-muted);">${esc(c.genderHint)}</span></div>
            </div>`}
          </div>
        </div>
        <div style="padding:16px 24px 28px;display:flex;flex-direction:column;gap:20px;">
          <!-- friendship index -->
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;display:flex;align-items:center;gap:16px;">
            <div style="flex:1;"><div style="font-size:13px;color:var(--color-text-muted);margin-bottom:6px;">${esc(c.indexTitle)}</div><div data-anchor="hero" style="font-size:14px;color:var(--color-text);">${esc(c.indexLine)}</div></div>
            <div style="display:flex;align-items:baseline;gap:8px;"><span style="width:10px;height:10px;border-radius:50%;background:${bandFg(c.band)};"></span><span data-testid="chem-score" style="font-size:52px;font-weight:300;line-height:1;">${esc(c.score)}</span></div>
          </div>

          <!-- trait cards (2) -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${traitCard(0, traits[0])}
            ${traitCard(1, traits[1])}
          </div>

          <!-- friend todo -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="font-size:15px;font-weight:600;padding-left:2px;">${esc(c.todoTitle)}</div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:18px;display:flex;align-items:flex-start;gap:16px;">
              <span style="position:relative;width:52px;height:42px;flex:none;display:inline-block;">
                <span style="position:absolute;left:20px;top:0;width:11px;height:10px;background:var(--illus-friend-sprout);transform:rotate(45deg);border-radius:2px;"></span>
                <span style="position:absolute;left:22px;top:2px;width:9px;height:9px;background:var(--illus-friend-sprout);border-radius:50%;"></span>
                <span style="position:absolute;left:0;top:14px;width:26px;height:16px;border-radius:11px;background:var(--mascot-cloud-body);"></span>
                <span style="position:absolute;left:3px;top:9px;width:13px;height:13px;border-radius:50%;background:var(--mascot-cloud-body);"></span>
                <span style="position:absolute;left:13px;top:7px;width:14px;height:14px;border-radius:50%;background:var(--mascot-cloud-body);"></span>
                <span style="position:absolute;left:9px;top:15px;width:3px;height:3px;border-radius:50%;background:var(--mascot-cloud-ink);"></span><span style="position:absolute;left:17px;top:15px;width:3px;height:3px;border-radius:50%;background:var(--mascot-cloud-ink);"></span>
                <span style="position:absolute;left:26px;top:18px;width:24px;height:15px;border-radius:10px;background:var(--illus-friend-animal2);"></span>
                <span style="position:absolute;left:29px;top:13px;width:12px;height:12px;border-radius:50%;background:var(--illus-friend-animal2);"></span>
                <span style="position:absolute;left:38px;top:11px;width:13px;height:13px;border-radius:50%;background:var(--illus-friend-animal2);"></span>
                <span style="position:absolute;left:34px;top:18px;width:3px;height:3px;border-radius:50%;background:var(--illus-friend-animal2-ink);"></span><span style="position:absolute;left:42px;top:18px;width:3px;height:3px;border-radius:50%;background:var(--illus-friend-animal2-ink);"></span>
              </span>
              <div style="font-size:14px;color:var(--color-text-muted);line-height:1.6;">${escLines(c.todoBody)}</div>
            </div>
          </div>

          <!-- action card -->
          <div style="background:var(--situation-bond);border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:14px;">
            <div style="font-size:12px;color:var(--color-text-muted);font-weight:600;">${t('today.action')}</div>
            <div style="font-size:16px;line-height:1.5;">${escLines(c.ment)}</div>
            <button data-act="copy" class="tap-hit" style="align-self:flex-start;border:1px solid var(--friend-action-btn-border);background:var(--color-surface);color:var(--token-good-fg);font-size:14px;font-weight:600;padding:10px 18px;border-radius:999px;cursor:pointer;">${esc(c.copyLabel)}</button>
          </div>

          <!-- 저장 행 카드 슬롯(컴프 3a) — 호스트(app.js)가 SaveRowCard 를 주입(저장 로직 소유). -->
          ${displayOnly ? '' : '<div data-slot="save"></div>'}

          <!-- 관계 리포트 CTA(컴프 3a) — 인라인 티저 대신 진입 버튼 1개(3c 패턴 통일).
               탭 → 호스트가 6g 리포트 프리뷰(mountReportPreview) 노출·스크롤. 결제/가격 로직 무접촉. -->
          ${displayOnly || !c.reportCtaLabel ? '' : `<button data-act="report" style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;">${esc(c.reportCtaLabel)}</button>`}

          ${displayOnly ? '' : `<button data-act="summon" style="width:100%;background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text);font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;">${esc(c.ctaLabel)}</button>`}
        </div>
      </div>
`;
}

/**
 * 컨테이너에 렌더 + 핸들러 배선.
 * (마스코트=컴프 3a 인라인 cloud SVG를 friendHtml 안에 verbatim 보유 — 공용 Mascot() 미사용.)
 * @param {HTMLElement} container
 * @param {object} ctx  friendHtml ctx 계약
 * @param {{onBack?:Function,onCopyMent?:Function,onSummon?:Function,onGender?:Function,onShare?:Function}} [handlers]
 */
export function mountFriend(container, ctx, handlers = {}) {
  container.innerHTML = friendHtml(ctx);

  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="copy"]', handlers.onCopyMent);
  wire('[data-act="summon"]', handlers.onSummon);
  wire('[data-act="share"]', handlers.onShare);
  wire('[data-act="report"]', handlers.onReport);

  // 저장 행 카드 주입(호스트 소유 노드 — 재마운트(성별 칩) 시에도 동일 노드 재부착).
  const saveSlot = container.querySelector('[data-slot="save"]');
  if (saveSlot && handlers.saveCard) saveSlot.replaceChildren(handlers.saveCard);

  if (typeof handlers.onGender === 'function') {
    container.querySelectorAll('[data-act="gender"]').forEach((el) => {
      el.addEventListener('click', () => handlers.onGender(el.dataset.gender));
    });
  }
}
