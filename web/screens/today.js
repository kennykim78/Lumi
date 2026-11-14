// R3 개정3 step3 — TODAY(컴프 1d) 바인드 모듈 (REFERENCE · 다른 3화면 패턴의 기준).
//
// 접근 = Option B(strangler). 이 모듈이 승인된 컴프 마크업(step1 today.static.js의 픽셀 진실)을
// 소유하고, 평범한 ctx 데이터 객체로 값만 주입한다. 기존 DOM 섹션빌더(todayElementSection,
// todayMeetSection, todayLuckyGrid, actionMentSection …)는 호출하지 않는다(자체 마크업을 뿜어
// 레이아웃을 밀어냄 → R3 FAIL). 엔진/시드/freeze 무접촉 — 엔진 OUTPUT shape만 읽어 ctx 계약 설계.
//
// 변환 규칙(today.static.js → 이 파일):
//   · 목업 텍스트 → ${ctx.*} (이름/유저텍스트는 esc() HTML 이스케이프)
//   · 고정 UI 라벨 → ${t(EXISTING_KEY)} (하드코딩 한글 0 · 불변 #2)
//   · 인라인 hex → var(--token) (tokens.css · 인라인 hex 0)
//   · 마스코트 → 컴프 1d 인라인 moon SVG를 verbatim 보유 + hex→--mascot-moon-* 토큰화
//     (공용 Mascot()는 컴프에서 드리프트 → R3 결과 4화면 규칙: 컴프 SVG 그대로 사용)
//   · 나머지 인라인 style(위치/치수)은 컴프 그대로 보존(픽셀 동일성)
//
// ── ctx 계약 (step4 라우터가 엔진/콘텐츠에서 채움) ────────────────────────────
// [데이터: 엔진/콘텐츠 유래]
//   score          number  종합점수 (daily.scores.overall)
//   band           'good'|'mid'|'caution'  점수 밴드(toBand) → 점수 dot 색
//   bandLabel      string  밴드 라벨 "보통" (bandLabel())
//   fragment       string  대표 문장 (daily.fragments.overall) · '\n' → <br>
//                  ★DW-2R R1 W3 C3: lead 가 있으면 **본문 ④** 로 내려간다(제거 아님 —
//                  fortune.json 의 reason 보유 120셀이 사장되지 않게). lead 부재(팩 404)면
//                  종전대로 히어로 h1 이다.
//   lead           {engine,badgeLabel,badgeSuffix,reasonLine,heroText,poolCaption,
//                   pool:[{engine,label}]}|null   web/leadBlock.js buildLead() 결과
//                  · null = 리드 블록 전체 생략(현행 렌더와 동일) · **오늘 1d 전속**(3b 미전달)
//   weekdayCaption string  "6월 30일 수요일 · 오늘의 흐름" (weekdayLabel()+t(situation.boredVerb))
//   counts         {wood,fire,earth,metal,water}  오행 분포 (sajuProfile(birth).counts)
//   balanceWord    string  도넛 허브 강조어 "안정적" (wheelStatusKey 파생)
//   balanceSub     string  밸런스 카드 부제 "오늘 기운이 골고루 안정적이에요"
//   meet           {name,score,band,zodiacBadge,avatarInitial}|null  오늘 만나면 좋을 사람
//                  (null=저장 0명 · 7c 컴프 빈 상태 카드로 대체 · data-act="addPerson")
//   meetEmptyLabel string  "사람을 저장하면 오늘 가장 잘 맞는 사람을 알려드려요"(t('today.meetEmpty')
//                  · meet=null 일 때만 사용 · 컴프 문구는 "생년월일을 넣으면"이나 TODAY 진입 시점엔
//                  self 생일이 이미 있으므로(항상 birth 필요) 실제 갭인 "저장된 사람 0명"에 맞는
//                  기존 키로 대체 — comp 근사 문구보다 정확한 기존 키 우선 원칙)
//   directionChip  string  "동쪽" (goodDirection → t(scenario.dir.*))
//   placeChips     string[] 장소 칩 (scenario.bored.place[i].chip)
//   timeChip       string  "오후 2–4시" (daily.timeline best → slotLabel)
//   mindsetBody    string  가지면 좋을 생각 본문 (scenario.bored.mindset[*])
//   lucky          {color,number,menu}  오늘의 럭키 값
//   ment           string  오늘의 행동 멘트 (scenario.bored.ment[*])
// [라벨 GAP: 정확 일치 i18n 키 부재 → 현재 ctx로 공급(step4가 키 결정/신설)]
//   wheelTitle     string  "오행 밸런스"   (근접: signal.wheel.title="오늘의 기운 밸런스" — 불일치)
//   wheelHub       string  "균형"         (일치 키 없음)
//   copyLabel      string  "한 문장 복사"  (근접: signal.action.copy="복사" — 불일치)
//
// mountToday(container, ctx, handlers): innerHTML=todayHtml → 마스코트 주입 → 핸들러 배선.
//   handlers = { onBack, onCopyMent, onShare }  (step4가 실제 구현 주입: createResultView back /
//   ActionMentCard onCopy+GA4 action_ment_copy / shareTodayCard+GA4 today_share). 여기선 호출만.

import { t } from '../i18nClient.js';
import { leadBadgeHtml, leadBadgePoolHtml } from '../ui/leadBadge.js';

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
const BAND_BG = { good: '--token-good-bg', mid: '--token-mid-bg', caution: '--token-caution-bg' };
function bandFg(b) {
  return `var(${BAND_FG[b] || BAND_FG.mid})`;
}
function bandBg(b) {
  return `var(${BAND_BG[b] || BAND_BG.good})`;
}

/* ── 오행 도넛(G-T1): 컴프 5색 conic-gradient 를 ctx.counts 로 파라미터화 ──
   색 = --element-* 토큰(tokens.css, 컴프 값). elementWheel(모노크롬) 미사용. */
const ELEMENT_ORDER = ['wood', 'fire', 'earth', 'metal', 'water'];
const ELEMENT_TOKEN = {
  wood: '--element-wood',
  fire: '--element-fire',
  earth: '--element-earth',
  metal: '--element-metal',
  water: '--element-water',
};
function trimPct(n) {
  return String(Math.round(n * 100) / 100);
}
function donutGradient(counts) {
  const c = counts || {};
  const total = ELEMENT_ORDER.reduce((s, e) => s + (Number(c[e]) || 0), 0) || 1;
  let acc = 0;
  const stops = ELEMENT_ORDER.map((e) => {
    const start = (acc / total) * 100;
    acc += Number(c[e]) || 0;
    const end = (acc / total) * 100;
    return `var(${ELEMENT_TOKEN[e]}) ${trimPct(start)}% ${trimPct(end)}%`;
  });
  return `conic-gradient(${stops.join(',')})`;
}

/* 오행 범례 한 줄(dot 토큰색 + 라벨 t() + 값). */
function legendRow(el, token, value) {
  return (
    '<div style="display:flex;align-items:center;gap:9px;">' +
    `<span style="width:9px;height:9px;border-radius:50%;background:var(${token});"></span>` +
    `<span style="font-size:14px;flex:1;">${t('element.' + el)}</span>` +
    `<span style="font-size:14px;color:var(--color-text-muted);">${esc(value)}</span>` +
    '</div>'
  );
}

/**
 * 컴프 1d 아트보드 마크업 문자열(moon 마스코트=컴프 인라인 SVG를 이 문자열 안에 verbatim 보유).
 * @param {object} ctx 상단 ctx 계약 참조
 * @returns {string}
 */
export function todayHtml(ctx) {
  const c = ctx || {};
  const counts = c.counts || {};
  const meet = c.meet || {};
  const lucky = c.lucky || {};
  const chips = [c.directionChip, ...(c.placeChips || []), c.timeChip].filter(
    (v) => v != null && v !== ''
  );

  /* ── 리드 블록(컴프 13d 471-488) — 순서 ① 배지 행 ② 이유 1줄 ③ 히어로 ④ 본문 ──
     하단 풀은 `border-top` 으로 분리된 **별도 섹션**(캡션 + 후보 전체 칩 · 활성 표시 없음).
     lead 부재(팩 404 등)면 네 조각 전부 빈 문자열 → 기존 렌더와 동일하다. */
  const lead = c.lead || null;
  const heroText = lead && lead.heroText ? lead.heroText : c.fragment;
  const bodyText = lead && lead.heroText ? c.fragment : '';
  // h1 하단 여백: 본문이 붙으면 본문이 그 여백을 갖는다(컴프 h1 margin:6px 0 0 · 본문 margin-top:8px).
  const heroMargin = bodyText ? '0' : '0 0 18px';
  const leadBadgeRow = lead
    ? `<div class="lead-badge-row" style="margin-bottom:10px;">`
      + leadBadgeHtml({ engine: lead.engine, label: lead.badgeLabel, emphasis: true })
      + `<span class="lead-badge-suffix">${esc(lead.badgeSuffix)}</span></div>`
    : '';
  const leadReason = lead && lead.reasonLine
    ? `<div class="lead-reason" style="margin-bottom:16px;">${esc(lead.reasonLine)}</div>`
    : '';
  const leadBody = bodyText
    ? `<div style="font-size:14.5px;color:var(--color-text-muted);line-height:1.7;margin:8px 0 18px;">${escLines(bodyText)}</div>`
    : '';
  const leadPool = lead && Array.isArray(lead.pool) && lead.pool.length
    ? `<div class="lead-pool lead-pool--bleed">`
      + `<div class="lead-pool__caption">${esc(lead.poolCaption)}</div>`
      + leadBadgePoolHtml(lead.pool)
      + `</div>`
    : '';

  return `      <div data-subject="self" style="display:flex;flex-direction:column;color:var(--color-text);margin-top:calc(-1 * var(--space-2xl));margin-inline:calc(-1 * var(--space-xl));">
        <div style="background:linear-gradient(var(--situation-bored),rgba(237,234,247,0));padding:32px 24px 10px;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <button type="button" data-act="back" class="tap-hit" aria-label="${t('common.back')}" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</button>
            <span style="font-size:13px;color:var(--color-text-muted);">${t('result.catToday')}</span>
            <span style="width:16px;"></span>
          </div>
          <div style="display:flex;justify-content:center;margin-top:8px;">
            <span style="position:relative;width:64px;height:64px;flex:none;display:inline-block;"><span style="position:absolute;right:2px;top:2px;width:9px;height:9px;background:var(--mascot-star);border-radius:2px;transform:rotate(45deg);"></span><span style="position:absolute;left:8px;top:10px;width:48px;height:48px;border-radius:50%;background:var(--mascot-moon-body);"></span><span style="position:absolute;left:22px;top:31px;width:9px;height:6px;border-bottom:2px solid var(--mascot-moon-ink);border-radius:0 0 10px 10px;"></span><span style="position:absolute;left:37px;top:31px;width:9px;height:6px;border-bottom:2px solid var(--mascot-moon-ink);border-radius:0 0 10px 10px;"></span><span style="position:absolute;left:17px;top:38px;width:8px;height:5px;border-radius:50%;background:var(--mascot-moon-cheek);"></span><span style="position:absolute;left:42px;top:38px;width:8px;height:5px;border-radius:50%;background:var(--mascot-moon-cheek);"></span><span style="position:absolute;left:28px;top:40px;width:9px;height:6px;border-bottom:2px solid var(--mascot-moon-ink);border-radius:0 0 10px 10px;"></span></span>
          </div>
        </div>
        <div style="padding:12px 24px 28px;display:flex;flex-direction:column;gap:24px;">
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:10px;">${esc(c.weekdayCaption)}</div>
            ${leadBadgeRow}${leadReason}
            <h1 data-anchor="hero" style="font-size:27px;font-weight:600;margin:${heroMargin};letter-spacing:-0.02em;line-height:1.3;">${escLines(heroText)}</h1>
            ${leadBody}
            <div style="display:flex;align-items:baseline;gap:11px;">
              <span style="width:10px;height:10px;border-radius:50%;background:${bandFg(c.band)};display:inline-block;"></span>
              <span style="font-size:54px;font-weight:300;line-height:1;">${esc(c.score)}</span>
              <span style="font-size:14px;color:var(--color-text-faint);">/100 · ${esc(c.bandLabel)}</span>
            </div>
          </div>
${leadPool}
          <!-- element balance donut -->
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;">
            <div style="font-size:15px;font-weight:600;margin-bottom:4px;">${esc(c.wheelTitle)}</div>
            <div style="font-size:12.5px;color:var(--color-text-faint);margin-bottom:18px;">${esc(c.balanceSub)}</div>
            <div style="display:flex;align-items:center;gap:22px;">
              <div style="width:126px;height:126px;border-radius:50%;flex:none;background:${donutGradient(counts)};display:flex;align-items:center;justify-content:center;">
                <div style="width:84px;height:84px;border-radius:50%;background:var(--color-surface);display:flex;flex-direction:column;align-items:center;justify-content:center;"><span style="font-size:11px;color:var(--color-text-faint);">${esc(c.wheelHub)}</span><span style="font-size:15px;font-weight:600;">${esc(c.balanceWord)}</span></div>
              </div>
              <div style="flex:1;display:flex;flex-direction:column;gap:9px;">
                ${legendRow('wood', ELEMENT_TOKEN.wood, counts.wood)}
                ${legendRow('fire', ELEMENT_TOKEN.fire, counts.fire)}
                ${legendRow('earth', ELEMENT_TOKEN.earth, counts.earth)}
                ${legendRow('metal', ELEMENT_TOKEN.metal, counts.metal)}
                ${legendRow('water', ELEMENT_TOKEN.water, counts.water)}
              </div>
            </div>
          </div>

          <!-- meet-today person — v7 §A 위반 V1 처분: 관계 본문 금지 · 요약 행 전체가 #/people/:id(4d) 링크(data-subject="link") -->
          ${
            c.meet
              ? `<div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;display:flex;flex-direction:column;gap:14px;">
            <div style="font-size:15px;font-weight:600;">${t('scenario.sec.person')}</div>
            <a href="#/people/${encodeURIComponent(meet.id || '')}" data-subject="link" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit;">
              <div style="width:40px;height:40px;border-radius:50%;background:${bandBg(meet.band)};color:${bandFg(meet.band)};display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:600;">${esc(meet.avatarInitial)}</div>
              <span style="font-size:15px;font-weight:600;flex:1;">${esc(meet.name)}</span>
              <div style="display:flex;align-items:center;gap:6px;"><span style="width:8px;height:8px;border-radius:50%;background:${bandFg(meet.band)};"></span><span style="font-size:22px;font-weight:300;">${esc(meet.score)}</span></div>
              <span style="font-size:18px;color:var(--color-text-faint);" aria-hidden="true">›</span>
            </a>
          </div>`
              : `<div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:22px;padding:32px 24px;display:flex;flex-direction:column;align-items:center;gap:18px;text-align:center;">
            <span style="position:relative;width:70px;height:70px;display:inline-block;">
              <svg viewBox="0 0 54 54" width="70" height="70" aria-hidden="true"><rect x="46" y="0" width="8" height="8" rx="1.5" transform="rotate(45 50 4)" fill="var(--mascot-star)"/><circle cx="26" cy="28" r="21" fill="var(--mascot-moon-body)"/><path d="M16 25 Q20 30 24 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><path d="M30 25 Q34 30 38 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><ellipse cx="15.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><ellipse cx="38.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><path d="M22 33 Q26 38 30 33" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/></svg>
              <span style="position:absolute;right:-4px;bottom:2px;width:22px;height:22px;border-radius:50%;background:var(--color-surface);border:1px solid var(--color-border);display:inline-flex;align-items:center;justify-content:center;color:var(--color-text-faint);font-size:15px;font-weight:300;">+</span>
            </span>
            <div style="font-size:15px;color:var(--color-text-muted);line-height:1.55;">${esc(c.meetEmptyLabel)}</div>
            <button type="button" class="act-reset" data-act="addPerson" style="background:var(--color-primary);color:var(--color-on-primary);font-size:15px;font-weight:600;padding:14px 26px;border-radius:999px;cursor:pointer;">${esc(t('people.addLabel'))}</button>
          </div>`
          }

          <!-- direction / place chips -->
          <div style="display:flex;flex-direction:column;gap:11px;">
            <div style="font-size:14px;color:var(--color-text-muted);padding-left:2px;">${t('today.directionPlace')}</div>
            <div style="display:flex;flex-wrap:wrap;gap:9px;">
              ${chips
                .map(
                  (chip) =>
                    `<span style="background:var(--color-surface-alt);border:1px solid var(--color-border);border-radius:999px;padding:9px 15px;font-size:14px;">${esc(chip)}</span>`
                )
                .join('\n              ')}
            </div>
          </div>

          <!-- mindset -->
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;display:flex;align-items:flex-start;gap:16px;">
            <span style="position:relative;width:48px;height:48px;flex:none;display:inline-block;">
              <span style="position:absolute;left:4px;top:2px;width:38px;height:30px;border-radius:16px;background:var(--situation-bored);"></span>
              <span style="position:absolute;left:8px;top:34px;width:9px;height:9px;border-radius:50%;background:var(--situation-bored);"></span>
              <span style="position:absolute;left:4px;top:42px;width:5px;height:5px;border-radius:50%;background:var(--situation-bored);"></span>
              <span style="position:absolute;left:15px;top:9px;width:3px;height:12px;background:var(--token-mid-fg);border-radius:2px;"></span>
              <span style="position:absolute;left:15px;top:19px;width:10px;height:3px;background:var(--token-mid-fg);border-radius:2px;transform:rotate(20deg);"></span>
              <span style="position:absolute;left:26px;top:11px;width:6px;height:6px;background:var(--mascot-moon-body);border-radius:2px;transform:rotate(45deg);"></span>
            </span>
            <div><div style="font-size:15px;font-weight:600;margin-bottom:6px;">${t('scenario.sec.mindset')}</div><div style="font-size:14px;color:var(--color-text-muted);line-height:1.6;">${esc(c.mindsetBody)}</div></div>
          </div>

          <!-- lucky (3 cells) -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="font-size:15px;font-weight:600;padding-left:2px;">${t('scenario.sec.lucky')}</div>
            <div style="display:flex;gap:10px;">
              <div style="flex:1;background:var(--situation-date);border-radius:18px;padding:16px 8px 14px;display:flex;flex-direction:column;align-items:center;gap:9px;text-align:center;">
                <span style="position:relative;width:40px;height:34px;display:inline-block;"><span style="position:absolute;left:2px;top:5px;width:24px;height:24px;border-radius:50%;background:var(--illus-rose-body);"></span><span style="position:absolute;left:16px;top:9px;width:20px;height:20px;border-radius:50%;background:var(--illus-rose-light);"></span><span style="position:absolute;left:8px;top:10px;width:6px;height:5px;border-radius:50%;background:var(--color-bg);opacity:.8;"></span></span>
                <div style="font-size:11px;color:var(--illus-rose-label);">${t('today.luckyColors')}</div>
                <div style="font-size:15px;font-weight:600;">${esc(lucky.color)}</div>
              </div>
              <div style="flex:1;background:var(--situation-bored);border-radius:18px;padding:16px 8px 14px;display:flex;flex-direction:column;align-items:center;gap:9px;text-align:center;">
                <span style="position:relative;width:40px;height:34px;display:inline-block;"><span style="position:absolute;left:6px;top:0;width:28px;height:28px;border-radius:9px;background:var(--color-surface);border:1.5px solid var(--illus-number-frame);"></span><span style="position:absolute;left:16px;top:6px;width:4px;height:16px;background:var(--illus-number-mark);border-radius:2px;"></span><span style="position:absolute;left:11px;top:9px;width:14px;height:4px;background:var(--illus-number-mark);border-radius:2px;"></span><span style="position:absolute;left:11px;top:9px;width:14px;height:4px;background:var(--illus-number-mark);border-radius:2px;transform:rotate(90deg);transform-origin:center;"></span></span>
                <div style="font-size:11px;color:var(--illus-number-label);">${t('today.luckyNumbers')}</div>
                <div style="font-size:15px;font-weight:600;">${esc(lucky.number)}</div>
              </div>
              <div style="flex:1;background:var(--situation-party);border-radius:18px;padding:16px 8px 14px;display:flex;flex-direction:column;align-items:center;gap:9px;text-align:center;">
                <span style="position:relative;width:40px;height:34px;display:inline-block;"><span style="position:absolute;left:2px;top:20px;width:36px;height:9px;border-radius:50%;background:var(--illus-curry-plate);"></span><span style="position:absolute;left:8px;top:8px;width:24px;height:16px;border-radius:14px 14px 4px 4px;background:var(--illus-curry-body);"></span><span style="position:absolute;left:18px;top:2px;width:2px;height:6px;background:var(--illus-curry-steam);border-radius:2px;"></span><span style="position:absolute;left:24px;top:3px;width:2px;height:5px;background:var(--illus-curry-steam);border-radius:2px;"></span></span>
                <div style="font-size:11px;color:var(--color-accent-warm);">${t('today.luckyMenus')}</div>
                <div style="font-size:15px;font-weight:600;">${esc(lucky.menu)}</div>
              </div>
            </div>
          </div>

          <!-- action card -->
          <div style="background:var(--situation-bored);border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:14px;">
            <div style="font-size:12px;color:var(--color-text-muted);font-weight:600;">${t('today.action')}</div>
            <div style="font-size:16px;line-height:1.55;">${esc(c.ment)}</div>
            <button data-act="copy" class="tap-hit" style="align-self:flex-start;border:none;background:var(--color-primary);color:var(--color-on-primary);font-size:14px;font-weight:600;padding:11px 20px;border-radius:999px;cursor:pointer;">${esc(c.copyLabel)}</button>
          </div>

          <button data-act="share" style="width:100%;background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text);font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;">${t('today.share')}</button>
        </div>
      </div>
`;
}

/**
 * 컨테이너에 렌더 + 핸들러 배선.
 * (마스코트=컴프 1d 인라인 moon SVG를 todayHtml 안에 verbatim 보유 — 공용 Mascot() 미사용.
 *  R3 규칙: 공용 컴포넌트는 컴프에서 드리프트하므로 결과 4화면은 컴프 SVG를 토큰화해 그대로 쓴다.)
 * @param {HTMLElement} container
 * @param {object} ctx  todayHtml ctx 계약
 * @param {{onBack?:Function,onCopyMent?:Function,onShare?:Function,onAddPerson?:Function}} [handlers]
 */
export function mountToday(container, ctx, handlers = {}) {
  container.innerHTML = todayHtml(ctx);

  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="copy"]', handlers.onCopyMent);
  wire('[data-act="share"]', handlers.onShare);
  wire('[data-act="addPerson"]', handlers.onAddPerson);
}
