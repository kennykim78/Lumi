// R3 개정3 step3 — WORK(컴프 3b) 바인드 모듈. today.js(REFERENCE·픽셀 0-diff 통과) 패턴을 그대로 미러.
//
// 접근 = Option B(strangler). 이 모듈이 승인된 컴프 마크업(step1 work.static.js의 픽셀 진실)을
// 소유하고, 평범한 ctx 데이터 객체로 값만 주입한다. 기존 DOM 섹션빌더(coworkerRankingSection,
// workScenarioSections, bossSignalCard …)는 호출하지 않는다(자체 마크업을 뿜어 레이아웃을 밀어냄
// → R3 FAIL). step4 라우터가 엔진/콘텐츠 OUTPUT을 읽어 아래 ctx 계약을 채운다(엔진/시드/freeze 무접촉).
//
// 변환 규칙(work.static.js → 이 파일):
//   · 목업 텍스트 → ${ctx.*} (이름/유저텍스트는 esc() HTML 이스케이프, 줄바꿈은 escLines)
//   · 고정 UI 라벨(정확 일치 키 존재) → ${t(EXISTING_KEY)} (하드코딩 한글 0 · 불변 #2)
//   · 정확 일치 키 부재 라벨 → ctx.<labelField> 경유(label-GAP, today.js 선례) — 키 발명/하드코딩 금지
//   · 인라인 hex → var(--token) (tokens.css · 인라인 hex 0)
//   · 마스코트 → 컴프 3b 인라인 block(로봇) SVG를 verbatim 보유 + hex→--mascot-block-* 토큰화
//     (공용 Mascot()는 컴프에서 드리프트 → R3 4화면 규칙: 컴프 SVG 그대로 토큰화해 사용)
//   · 나머지 인라인 style(위치/치수)은 컴프 그대로 보존(픽셀 동일성)
//
// ── ctx 계약 (step4 라우터가 엔진/콘텐츠에서 채움) ────────────────────────────
// [데이터: 엔진/콘텐츠 유래]
//   headline    string  회사 헤드라인 (today.workHeadline / 콘텐츠) · '\n' → <br>
//   ranking     Array<{rank,name,line,band,score}> 동료 케미 랭킹 3행
//                 rank  number|string  순위(1..3)
//                 name  string         표시명(coworkerRankingSection · PII 로컬)
//                 line  string         한줄(daily-people[band].work 셀)
//                 band  'good'|'mid'|'caution'  케미 밴드(toBand(score)) → dot 색
//                 score number         케미 점수(generatePairwise().score)
//   workDo      string  오늘 할 일 본문 (scenario.work.workDo[workTasks().doIndex]) · '\n' → <br>
//   workAvoid   string  오늘 아껴둘 것 본문 (scenario.work.workAvoid[avoidIndex]) · '\n' → <br>
//   boss        string  상사 시그널 조언 (scenario.work.boss[bossForecast().index])
//   ment        string  오늘의 행동 멘트 (scenario.work.ment[*])
//   sectionOrder string[]? optional — 섹션 순서(rank|tasks|boss|action). 8e focus 칩이 선택한
//                 섹션을 상단 hoist(web/workFocus.js workSectionOrder). 미지정 → 기본 순서
//                 ['rank','tasks','boss','action'] = 현행 출력과 바이트 동일(freeze).
// [라벨 GAP: 정확 일치 i18n 키 부재 → 현재 ctx로 공급(step4가 키 결정/신설)]
//   rankTitle      string  "동료 케미 랭킹"  (근접: signal.coworker.rankTitle="오늘 동료 케미" — 불일치)
//   workDoLabel    string  "오늘 할 일"      (근접: scenario.sec.workDo="오늘 하면 좋을 일" — 불일치)
//   workAvoidLabel string  "오늘 아껴둘 것"  (근접: scenario.sec.workAvoid="피하면 좋을 일" — 불일치)
//   bossLabel      string  "상사 시그널"    (근접: scenario.sec.boss="상사와의 예측" — 불일치)
//
// mountWork(container, ctx, handlers): innerHTML=workHtml → 핸들러 배선.
//   handlers = { onBack, onCopyMent, onShare }
//   (step4가 실제 구현 주입: createResultView back / ActionMentCard onCopy+GA4 action_ment_copy{category:work} /
//    shareTodayCard situation=work + GA4. 여기선 호출만.)

import { t } from '../i18nClient.js';
import { resultHeader, resultPanel, resultScore, resultTimeline, resultLucky, resultAdvice } from './v2-today-steps.js';
import { ensureV2Styles, line } from './v2-skeleton-bits.js';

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
  return `var(${BAND_FG[b] || BAND_FG.mid})`;
}

/* 동료 케미 랭킹 한 행 — v7 §A 위반 3b 처분: 요약+링크만(관계 문구 블록 제거).
 * 행 전체가 #/people/:id(4d) 링크(data-subject="link") · 순위·표시명·band dot·점수 요약만. */
function rankRow(r) {
  const row = r || {};
  return (
    `<a href="#/people/${encodeURIComponent(row.id || '')}" data-subject="link" style="padding:15px 18px;display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit;">` +
    `<span style="font-size:14px;color:var(--color-text-faint);width:14px;">${esc(row.rank)}</span>` +
    `<span style="font-size:15px;font-weight:600;flex:1;">${esc(row.name)}</span>` +
    `<span style="width:8px;height:8px;border-radius:50%;background:${bandFg(row.band)};"></span>` +
    `<span style="font-size:20px;">${esc(row.score)}</span>` +
    `<span style="font-size:16px;color:var(--color-text-faint);" aria-hidden="true">›</span>` +
    '</a>'
  );
}

/* ── 섹션 빌더(각 반환 문자열 = 현행 마크업 바이트 그대로) ─────────────────
 * 8e focus 배선: ctx.sectionOrder 로 순서만 재배치한다(마크업 불변). 미지정 →
 * DEFAULT_SECTION_ORDER → 기존 출력과 바이트 동일(freeze 테스트로 잠금). */

/** 섹션 기본 순서(= 현행 컴프 3b 배치). */
const DEFAULT_SECTION_ORDER = ['rank', 'tasks', 'boss', 'action'];

/* ① 동료 케미 랭킹 */
function rankSection(c) {
  const ranking = Array.isArray(c.ranking) ? c.ranking : [];
  /* ★0170 조건 2-2 — **0명이면 이 섹션을 안 그린다.**
   *   종전에는 제목만 있는 **빈 박스**가 남았다(테두리 + 제목 + 아무것도 없음).
   *   ⛔안내 문구·CTA 를 만들지 않는다(발주) — **없는 것을 없다고 그리는 것이 아니라, 안 그린다.**
   *   호출부는 섹션 문자열을 이어 붙이므로 빈 문자열이면 자연히 빠진다. */
  if (ranking.length === 0) return '';
  const rowsHtml = ranking
    .map(rankRow)
    .join('\n            <div style="height:1px;background:var(--color-border);"></div>\n            ');
  return `          <!-- coworker chemistry ranking -->
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;overflow:hidden;">
            <div style="padding:14px 18px;font-size:14px;color:var(--color-text-muted);border-bottom:1px solid var(--color-border);">${esc(c.rankTitle)}</div>
            ${rowsHtml}
          </div>`;
}

/* ② 오늘 할 일 / 아껴둘 것(2열) */
function tasksSection(c) {
  return `          <!-- do / avoid -->
          <div style="display:flex;flex-wrap:wrap;gap:12px;">
            <div style="flex:1 1 120px;min-width:0;background:var(--token-good-bg);border-radius:18px;padding:16px;"><div style="font-size:12px;color:var(--token-good-fg);font-weight:600;margin-bottom:8px;">${esc(c.workDoLabel)}</div><div style="font-size:14px;line-height:1.5;">${escLines(c.workDo)}</div></div>
            <div style="flex:1 1 120px;min-width:0;background:var(--token-caution-bg);border-radius:18px;padding:16px;"><div style="font-size:12px;color:var(--token-caution-fg);font-weight:600;margin-bottom:8px;">${esc(c.workAvoidLabel)}</div><div style="font-size:14px;line-height:1.5;">${escLines(c.workAvoid)}</div></div>
          </div>`;
}

/* ③ 상사 시그널 */
function bossSection(c) {
  return `          <!-- boss signal -->
          <div style="background:var(--color-surface-alt);border-radius:16px;padding:15px 16px;font-size:14px;color:var(--color-text-muted);line-height:1.55;"><b style="color:var(--color-text);">${esc(c.bossLabel)}</b> — ${esc(c.boss)}</div>`;
}

/* ④ 행동 카드(복사) */
function actionSection(c) {
  return `          <!-- action card -->
          <div style="background:var(--situation-work);border-radius:20px;padding:18px;display:flex;flex-wrap:wrap;align-items:center;gap:12px;">
            <div style="flex:1 1 100px;min-width:0;"><div style="font-size:12px;color:var(--color-text-muted);font-weight:600;margin-bottom:3px;">${t('today.action')}</div><div style="font-size:16px;font-weight:600;">${esc(c.ment)}</div></div>
            <button data-act="copy" class="tap-hit" style="border:1px solid var(--action-btn-border);background:var(--color-surface);color:var(--color-primary);font-size:13px;font-weight:600;padding:9px 16px;border-radius:999px;cursor:pointer;flex:none;">${t('signal.action.copy')}</button>
          </div>`;
}

const SECTION_BUILDERS = {
  rank: rankSection,
  tasks: tasksSection,
  boss: bossSection,
  // ment 가 비면(로케일 스텁 단독 → app.js pickMentField 가 '' 반환) 카드 자체를 렌더하지 않는다.
  //   빈 카드나 `[VI-TODO]` 문자열이 화면에 남는 것보다 미표시가 옳다.
  action: (c) => (c && c.ment ? actionSection(c) : ''),
};

/* ctx.sectionOrder(부분/중복/미지정 모두 허용) → 유효 순열(누락 섹션은 기본 순서로 뒤에 보존). */
function resolveOrder(order) {
  const used = [];
  for (const k of Array.isArray(order) ? order : []) {
    if (SECTION_BUILDERS[k] && !used.includes(k)) used.push(k);
  }
  for (const k of DEFAULT_SECTION_ORDER) if (!used.includes(k)) used.push(k);
  return used;
}

/**
 * 컴프 3b 아트보드 마크업 문자열(block 로봇 마스코트=컴프 인라인 SVG를 이 문자열 안에 verbatim 보유).
 * @param {object} ctx 상단 ctx 계약 참조(+ optional sectionOrder: string[])
 * @returns {string}
 */
export function workHtml(ctx) {
  const c = ctx || {};
  const body = resolveOrder(c.sectionOrder)
    .map((k) => SECTION_BUILDERS[k](c))
    .filter(Boolean) // ★빈 섹션(예: 동료 0명 → rank='')은 빠진다 — 빈 줄도 안 남긴다
    .join('\n\n');

  return `      <div data-subject="self" style="display:flex;flex-direction:column;color:var(--color-text);margin-top:calc(-1 * var(--space-2xl));margin-inline:calc(-1 * var(--space-xl));">
        <div style="background:linear-gradient(var(--situation-work),rgba(229,232,241,0));padding:32px 24px 8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><button type="button" data-act="back" class="tap-hit" aria-label="${t('common.back')}" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</button><span style="font-size:13px;color:var(--color-text-muted);">${t('result.catWork')}</span><button type="button" data-act="share" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:13px;color:var(--color-primary);font-weight:600;cursor:pointer;">${t('result.share')}</button></div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:16px;margin-top:12px;">
            <span style="position:relative;width:64px;height:64px;flex:none;display:inline-block;"><span style="position:absolute;left:31px;top:2px;width:2px;height:10px;background:var(--mascot-block-antenna);"></span><span style="position:absolute;left:27px;top:0;width:9px;height:9px;border-radius:50%;background:var(--mascot-star);"></span><span style="position:absolute;left:10px;top:13px;width:44px;height:44px;border-radius:15px;background:var(--mascot-block-body);"></span><span style="position:absolute;left:22px;top:30px;width:6px;height:6px;border-radius:50%;background:var(--mascot-block-ink);"></span><span style="position:absolute;left:37px;top:30px;width:6px;height:6px;border-radius:50%;background:var(--mascot-block-ink);"></span><span style="position:absolute;left:26px;top:42px;width:12px;height:2.5px;border-radius:2px;background:var(--mascot-block-ink);"></span></span>
            <div style="flex:1 1 160px;min-width:0;"><h1 data-anchor="hero" style="font-size:21px;font-weight:600;margin:0;letter-spacing:-0.02em;line-height:1.35;">${escLines(c.headline)}</h1></div>
          </div>
        </div>
        <div style="padding:16px 24px 28px;display:flex;flex-direction:column;gap:20px;">
${body}
        </div>
      </div>
`;
}

/**
 * 컨테이너에 렌더 + 핸들러 배선.
 * (마스코트=컴프 3b 인라인 block 로봇 SVG를 workHtml 안에 verbatim 보유 — 공용 Mascot() 미사용.
 *  R3 규칙: 공용 컴포넌트는 컴프에서 드리프트하므로 결과 4화면은 컴프 SVG를 토큰화해 그대로 쓴다.)
 * @param {HTMLElement} container
 * @param {object} ctx  workHtml ctx 계약
 * @param {{onBack?:Function,onCopyMent?:Function,onShare?:Function}} [handlers]
 */
export function mountWork(container, ctx, handlers = {}) {
  if (ctx?.detailed) {
    ensureV2Styles();
    container.replaceChildren(workDetailView(ctx));
  } else {
    container.innerHTML = workHtml(ctx);
  }

  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="copy"]', handlers.onCopyMent);
  wire('[data-act="share"]', handlers.onShare);
}

/** Shared result components retain the today result's tokens and accessible score meters. */
export function workDetailView(c) {
  const school = c.mode === 'school';
  const root = document.createElement('div');
  root.className = 'v2-steps--today v2-work-result';
  root.setAttribute('data-subject', 'self');
  root.setAttribute('data-mode', school ? 'school' : 'work');
  const header = document.createElement('header');
  header.className = 'v2-work-result__header';
  const button = (action, label) => {
    const node = document.createElement('button');
    node.type = 'button';
    node.className = 'tap-hit';
    node.setAttribute('data-act', action);
    node.textContent = label;
    return node;
  };
  const back = button('back', '‹');
  back.setAttribute('aria-label', t('common.back'));
  header.appendChild(back);
  const title = document.createElement('h1');
  title.textContent = (school ? t('result.school.title') : t('result.work.title'));
  header.appendChild(title);
  header.appendChild(button('share', t('result.share')));
  root.appendChild(header);
  const hero = resultHeader(c.daily, c.person, '', {
    domain: 'work', label: (school ? t('result.school.score') : t('result.work.score')),
    kind: 'block', sentence: c.headline,
  });
  hero.setAttribute('data-anchor', 'hero');
  root.appendChild(hero);
  const append = node => { if (node) root.appendChild(node); };
  append(resultTimeline(c.daily, (school ? t('result.school.time') : t('result.work.time')), { compact: true }));
  if (school) {
    append(resultAdvice(t('result.school.preparation'), c.preparation, 'domain', 'domain-work'));
    append(resultAdvice(t('result.school.teacher'), c.teacher, 'domain', 'domain-love'));
  } else {
    if (Number.isFinite(c.colleagueScore) || c.colleagueLine) {
      const colleague = resultPanel(t('result.work.colleague'), 'domain-love', 'v2-today-result__domain');
      colleague.setAttribute('data-domain', 'colleague');
      resultScore(colleague, c.colleagueScore, t('result.work.colleague'));
      if (c.colleagueLine) colleague.appendChild(line('t-body', c.colleagueLine));
      append(colleague);
    }
    append(resultAdvice(t('result.work.bossLabel'), c.boss, 'domain', 'domain-work'));
  }
  append(resultAdvice(t('scenario.drawer.doLabel'), c.workDo));
  append(resultAdvice(t('scenario.drawer.avoidLabel'), c.workAvoid, 'avoid', 'report-overview'));
  append(resultLucky(c.daily));
  const why = document.createElement('details');
  why.className = 'rc41-why v2-work-result__why';
  const summary = document.createElement('summary');
  summary.textContent = t('result.work.why');
  why.appendChild(summary);
  why.appendChild(line('t-body', (school ? t('result.school.whyBody') : t('result.work.whyBody'))));
  append(why);
  if (c.ment) {
    const action = resultAdvice(t('today.action'), c.ment, 'action', 'sprout');
    action.appendChild(button('copy', t('signal.action.copy')));
    append(action);
  }
  return root;
}
