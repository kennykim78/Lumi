// R3 개정3 묶음2 step3 — PEOPLE LIST(컴프 4c) 바인드 모듈. today.js/friend.js 패턴을 정확히 미러.
//
// 접근 = Option B(strangler). 이 모듈이 승인된 컴프 마크업(step1 people-list.static.js의 픽셀 진실)을
// 소유하고, 평범한 ctx 데이터 객체로 값만 주입한다. 기존 DOM 빌더(peopleControls·personListRow·
// personAvatar …)는 호출하지 않는다(자체 마크업을 뿜어 레이아웃을 밀어냄 → R3 FAIL). 이 모듈은
// **표시 전용** — 검색어/필터 선택 상태는 라우터가 소유하고, 필터링된 rows만 매 렌더 주입한다
// (step3 rebind 분리 원칙: 이 모듈은 "ctx가 주는 rows를 그린다"만 안다).
//
// 변환 규칙(people-list.static.js → 이 파일):
//   · 목업 텍스트(이름/이니셜/점수) → ${ctx.*} (esc() HTML 이스케이프)
//   · 고정 UI 라벨 → ${t(EXISTING_KEY)} (하드코딩 한글 0 · 불변 #2) — 전부 EXACT 기존 키 존재(GAP 0):
//     nav.people / people.addLabel / people.searchPlaceholder / people.filterAll /
//     people.empty / people.filterEmpty
//   · 인라인 hex → var(--token) (tokens.css) — 컴프 hex 전량이 기존 --color-*/--token-*-fg/bg 와
//     바이트 일치(신규 토큰 0)
//   · 프레임(width:430px 카드 보더) + 하단 3탭 목업은 드롭(실 앱 셸이 렌더) — 지시서 §5·§6
//   · 사람 없음 여부에 따라 3상태: (a) hasAnyPeople=false → 검색/필터 숨김 + emptyLabel
//     (b) hasAnyPeople=true·rows=0(검색/필터 매치 없음) → 검색/필터 유지 + filterEmptyLabel
//     (c) rows.length>0 → 목록
//
// ── ctx 계약 (step4 라우터가 상태·엔진에서 채움) ────────────────────────────
// [데이터: 라우터 상태/엔진 유래]
//   hasAnyPeople   boolean  1명이라도 저장된 적 있음(전체 무관) → 검색/필터 행 표시 여부
//   filters        [{value,label,active}]  5개(all + friend/partner/work/group,
//                   기존 personRelationOptions() 순서) · active=현재 선택된 필터
//   rows           [{id,name,relationLabel,band,score,avatarInitial}]  라우터가 이미
//                   검색어+필터 적용해 넘긴 목록. score/band 는 self 생일 없거나 해당 사람
//                   생일 없으면 null(점수 배지 생략).
// [라벨: 전부 EXACT 기존 i18n 키 — 라벨 GAP 없음]
//   title              t('nav.people')             "사람" (컴프 h1과 바이트 일치)
//   addAriaLabel       t('people.addLabel')         보이는 사람 추가 버튼
//   searchPlaceholder  t('people.searchPlaceholder')"이름으로 검색"
//   emptyLabel         t('people.empty')            "아직 저장한 사람이 없어요" (hasAnyPeople=false)
//   emptyHint          t('people.placeholder')       "사람을 추가하면 여기에 모여요" (7b 삽화 아래 서브카피 · 0366 PE · RC28-R 교정 표)
//   filterEmptyLabel   t('people.filterEmpty')       "해당하는 사람이 없어요" (검색/필터 매치 0)
//
// mountPeopleList(container, ctx, handlers): innerHTML=peopleListHtml → 핸들러 배선.
//   handlers = { onAdd, onSearchInput, onFilterSelect }
//   (step4가 실제 구현 주입: peopleAddForm 토글 / state.q=value+재렌더 / state.filter=value+재렌더.
//    행은 실 <a href="#/people/:id">라우팅 — 핸들러 불필요.) 여기선 호출만.

import { t } from '../i18nClient.js';
/* ★21b 보드 입구(판 RC30-T · 0394 EN ⓑ) — 주소는 문의 표 · 바탕 토큰은 v2 토큰 파일에 있어 그 파일을 싣는다. */
import { BOARD_ENTRY_HASH } from '../v2Entries.js';
import { ensureV2Styles } from './v2-skeleton-bits.js';
import { Mascot } from '../ui/mascot.js';

/* ── HTML 이스케이프(이름/유저텍스트 XSS 가드) ── */
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* 줄바꿈 유지 이스케이프('\n' → <br>). 각 조각은 esc → 안전. (이 화면엔 다행 텍스트 없지만 패턴 정합 유지) */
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
  return `var(${BAND_FG[b] || '--color-text-muted'})`;
}
function bandBg(b) {
  return `var(${BAND_BG[b] || '--color-surface-alt'})`;
}

/* ── 필터 칩 한 개(comp: 활성=primary 필/화이트 텍스트, 비활성=surface+border+muted 텍스트). ── */
function filterChip(f) {
  const active = !!f.active;
  const bg = active ? 'var(--color-primary)' : 'var(--color-surface)';
  const color = active ? 'var(--color-on-primary)' : 'var(--color-text-muted)';
  const border = active ? '' : 'border:1px solid var(--color-border);';
  return (
    `<button type="button" class="act-reset tap-hit tap-hit--row" data-act="filter" data-value="${esc(f.value)}" aria-pressed="${active ? 'true' : 'false'}" ` +
    `style="flex:none;background:${bg};${border}color:${color};border-radius:999px;padding:8px 15px;font-size:13px;font-weight:600;cursor:pointer;">` +
    `${esc(f.label)}</button>`
  );
}

/* ── "저장 0명" 삽화(comp 7b: 구름+달 마스코트 페어, home.js coldPeopleIllustration과 동일 토큰 · 배치만 7b 전용). ── */
function emptyPeopleIllustration() {
  return (
    '<span style="position:relative;width:104px;height:72px;display:inline-block;">' +
    '<span style="position:absolute;left:0;top:8px;width:56px;height:56px;display:inline-block;">' +
    '<svg viewBox="0 0 54 54" width="56" height="56" aria-hidden="true"><rect x="4" y="20" width="46" height="24" rx="12" fill="var(--mascot-cloud-body)"/><circle cx="19" cy="23" r="11" fill="var(--mascot-cloud-body)"/><circle cx="38" cy="21" r="12" fill="var(--mascot-cloud-body)"/><circle cx="20.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/><circle cx="34.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/><path d="M23 31 Q27.5 36 32 31" fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2" stroke-linecap="round"/><ellipse cx="17" cy="33" rx="3" ry="2" fill="var(--mascot-cloud-cheek)" opacity="0.7"/><ellipse cx="38" cy="33" rx="3" ry="2" fill="var(--mascot-cloud-cheek)" opacity="0.7"/></svg>' +
    '</span>' +
    '<span style="position:absolute;right:0;top:0;width:56px;height:56px;display:inline-block;">' +
    '<svg viewBox="0 0 54 54" width="56" height="56" aria-hidden="true"><rect x="46" y="0" width="8" height="8" rx="1.5" transform="rotate(45 50 4)" fill="var(--mascot-star)"/><circle cx="26" cy="28" r="21" fill="var(--mascot-moon-body)"/><path d="M16 25 Q20 30 24 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><path d="M30 25 Q34 30 38 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><ellipse cx="15.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><ellipse cx="38.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><path d="M22 33 Q26 38 30 33" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/></svg>' +
    '</span>' +
    '</span>'
  );
}

/* ── 사람 행 한 개(comp: 아바타 원+이름+관계칩 / 우측 밴드도트+점수). score/band null → 점수 배지 생략. ── */
function personRow(r) {
  const hasScore = r.score != null;
  return (
    `<a href="#/people/${encodeURIComponent(r.id)}" data-act="row" style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:15px 18px;display:flex;align-items:center;gap:14px;text-decoration:none;color:inherit;">` +
    `<div style="width:44px;height:44px;border-radius:50%;background:${bandBg(r.band)};color:${bandFg(r.band)};display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:600;flex:none;">${esc(r.avatarInitial)}</div>` +
    `<div style="flex:1;min-width:0;"><div style="font-size:16px;font-weight:600;">${esc(r.name)}</div>` +
    (r.relationLabel
      ? `<span style="font-size:12px;color:var(--color-text-muted);background:var(--color-surface-alt);padding:2px 8px;border-radius:999px;">${esc(r.relationLabel)}</span>`
      : '') +
    `</div>` +
    (hasScore
      ? `<div role="img" aria-label="${esc(t('people.scoreName', { score: r.score }))}" style="display:flex;align-items:center;gap:6px;flex:none;"><span style="width:8px;height:8px;border-radius:50%;background:${bandFg(r.band)};"></span><span style="font-size:22px;font-weight:300;">${esc(r.score)}</span></div>`
      : '') +
    `</a>`
  );
}

/**
 * ★21b 「오늘의 관계 ›」 한 행 — 목록 행 틀(반경 18 · 15/18) · 바탕 = 7j 보드 머리 색 토큰(--v2-board-soft) ·
 *   왼쪽 겹친 원 셋 = 점수 점 색 셋(good · mid · caution fg · 읽어 주기 숨김) · 높이 56.
 *   필터 · 검색 · 사람 수와 무관하게 늘 맨 위(0 명에도 선다 — 보드는 생일만 넣고 본다).
 * ★글자색은 물려받지 않는다(0395 §2-7 · OPEN-1 (196)) — 바탕 --v2-board-soft 는 다크 블록이 없어 늘 밝다.
 *   판 RC30-T 21b 행 글자(.ph --color-text) = --v2-ink-primary · 꺾쇠(.cv --color-text-faint) = --v2-ink-muted(값 같음 · 잠금 v2BoardEntryInk.test.js).
 */
function boardEntry() {
  const dot = (left, fg) =>
    `<span style="position:absolute;top:0;left:${left}px;width:20px;height:20px;border-radius:50%;box-sizing:border-box;border:1.5px solid var(--v2-board-soft);background:var(${fg});"></span>`;
  return (
    `<a href="${BOARD_ENTRY_HASH}" data-act="board-entry" class="tap" style="background:var(--v2-board-soft);border:1px solid var(--v2-board-soft);border-radius:18px;padding:15px 18px;display:flex;align-items:center;gap:12px;min-height:56px;box-sizing:border-box;text-decoration:none;color:var(--v2-ink-primary);">` +
    `<span aria-hidden="true" style="position:relative;width:34px;height:20px;flex:none;">` +
    dot(0, '--token-good-fg') + dot(7, '--token-mid-fg') + dot(14, '--token-caution-fg') +
    `</span>` +
    `<span style="flex:1;min-width:0;font-size:16px;font-weight:600;">${t('v2steps.boardTitle')}</span>` +
    `<span aria-hidden="true" style="color:var(--v2-ink-muted);font-size:17px;line-height:1;">›</span>` +
    `</a>`
  );
}

/**
 * 컴프 4c 아트보드 마크업 문자열.
 * @param {object} ctx 상단 ctx 계약 참조
 * @returns {string}
 */
export function peopleListHtml(ctx) {
  const c = ctx || {};
  const filters = c.filters || [];
  const rows = c.rows || [];
  const showControls = !!c.hasAnyPeople;
  const showEmpty = !c.hasAnyPeople;
  const showFilterEmpty = c.hasAnyPeople && rows.length === 0;

  const body = showEmpty
    ? `<div style="padding:18px 24px 0;">${boardEntry()}</div>
          <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding:60px 40px;text-align:center;">
            ${emptyPeopleIllustration()}
            <div style="font-size:15px;color:var(--color-text-muted);line-height:1.5;">${esc(c.emptyLabel)}<br><span style="font-size:13px;color:var(--color-text-faint);">${esc(c.emptyHint)}</span></div>
            <button type="button" class="act-reset" data-act="add" style="background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:15px;font-weight:600;padding:14px 28px;border-radius:999px;cursor:pointer;">${esc(t('people.addLabel'))}</button>
          </div>`
    : showFilterEmpty
      ? `<div style="padding:18px 24px 24px;display:flex;flex-direction:column;gap:10px;">
            ${boardEntry()}
            <div style="text-align:center;color:var(--color-text-faint);font-size:14px;">${esc(c.filterEmptyLabel)}</div>
          </div>`
      : `<div style="padding:18px 24px 24px;display:flex;flex-direction:column;gap:10px;">
            ${boardEntry()}
            ${rows.some((r) => r.score != null) ? `<div style="font-size:var(--type-caption-size);line-height:var(--type-caption-line);color:var(--action-help-fg);padding:0 2px;">${t('people.scoreLabel')}</div>` : ''}
            ${rows.map(personRow).join('\n            ')}
          </div>`;

  return `      <div data-subject="meta" style="display:flex;flex-direction:column;color:var(--color-text);margin-top:calc(-1 * var(--space-2xl));margin-inline:calc(-1 * var(--space-xl));">
        <div style="padding:34px 24px 0;display:flex;flex-direction:column;gap:18px;">
          <div class="people-header">
            <h1 class="t-h2">${t('nav.people')}</h1>
            <button type="button" class="act-reset btn btn--primary people-list__add tap" data-act="add">${esc(t('people.addLabel'))}</button>
          </div>
          ${
            showControls
              ? `<input class="people-search" data-act="search" type="search" placeholder="${esc(t('people.searchPlaceholder'))}" aria-label="${esc(t('people.searchPlaceholder'))}" style="background:var(--color-surface-alt);border:none;border-radius:14px;padding:11px 16px;font-size:var(--type-input-size);line-height:var(--type-input-line);font-weight:var(--type-input-weight);color:var(--color-text);width:100%;box-sizing:border-box;" />
          <div style="display:flex;gap:8px;overflow-x:auto;overflow-y:hidden;padding-bottom:2px;">
            ${filters.map(filterChip).join('\n            ')}
          </div>`
              : ''
          }
        </div>
        ${body}
      </div>
`;
}

/**
 * 검색 입력 중 갱신 — 머리(입력창 · 필터)는 그대로 두고 목록/빈 안내 영역만 바꾼다(입력창이 새로 서면 IME 조합이 깨진다).
 * @param {HTMLElement} container mountPeopleList 로 그린 컨테이너
 * @param {object} ctx  peopleListHtml ctx 계약(hasAnyPeople=true)
 */
export function updatePeopleRows(container, ctx) {
  const next = document.createElement('template');
  next.innerHTML = peopleListHtml(ctx);
  container.firstElementChild.lastElementChild.replaceWith(next.content.firstElementChild.lastElementChild);
}

/**
 * 컨테이너에 렌더 + 핸들러 배선.
 * @param {HTMLElement} container
 * @param {object} ctx  peopleListHtml ctx 계약
 * @param {{onAdd?:Function,onSearchInput?:Function,onFilterSelect?:Function}} [handlers]
 */
export function mountPeopleList(container, ctx, handlers = {}) {
  /* ★보드 입구 바탕 토큰(--v2-board-soft)은 v2 토큰 파일에만 있다 — v1 사람 탭이 그 파일을 싣는다(두 번 불러도 한 번). */
  ensureV2Styles(document);
  container.innerHTML = peopleListHtml(ctx);
  // With at least one saved person (mock 12/25 screen 8). The empty list has its own picture.
  if (ctx?.hasAnyPeople) container.querySelector('.people-header h1')?.after(Mascot({ kind: 'cloud', size: 40 }));

  if (typeof handlers.onAdd === 'function') {
    // 7b 빈 상태에서는 헤더 라벨 + CTA 버튼 2곳 모두 data-act="add" (둘 다 같은 동작).
    container.querySelectorAll('[data-act="add"]').forEach((elx) => {
      elx.addEventListener('click', handlers.onAdd);
    });
  }

  const search = container.querySelector('[data-act="search"]');
  /* ★입력창 = 라우터의 검색어(ctx.searchValue) — 재마운트(필터 변경 등)로 입력창이 새로 생겨도 보이는 것과 거르는 것이 같다.
     속성이 아니라 프로퍼티로 넣는다(마크업 바이트 불변). 한글 조합·캐럿은 onSearchInput 기존 경로가 맡는다. */
  if (search && typeof ctx.searchValue === 'string') search.value = ctx.searchValue;
  if (search && typeof handlers.onSearchInput === 'function') {
    search.addEventListener('input', () => handlers.onSearchInput(search.value));
  }

  if (typeof handlers.onFilterSelect === 'function') {
    container.querySelectorAll('[data-act="filter"]').forEach((chip) => {
      chip.addEventListener('click', () => handlers.onFilterSelect(chip.dataset.value));
    });
  }
}
