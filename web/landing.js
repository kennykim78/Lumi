/**
 * LUMI — 공유 딥링크 랜딩 (/c/<code> · "나도 우리 케미 보기" · 빌드리스 ESM)
 *
 * 무설치 착지 표면(join.html 선례). 보낸 사람이 만든 공유 카드(표시명·점수·등급 4필드)를
 * 그대로 보여주고, 받는 사람이 **본인도 해보게** 홈(온보딩)으로 잇는다.
 *
 * ★ 프레이밍(security-auditor 지정): 이 카드는 **"보낸 사람이 만든 카드"**다 — 누구나 위조할 수
 *   있는 값이므로 "검증된 엔진 결과"처럼 보이게 하지 않는다(t('landing.fromSender') 출처 고지 상시).
 *   여기서 엔진을 돌리지 않는다(궁합 재계산 0 · 상대 생일 없음 · 방/폴링/POST 0).
 *
 * ★ XSS(서버 응답은 신뢰 대상 아님): 서버는 저장된 표시명을 **그대로** 돌려준다(설계상 정상).
 *   → 표시명·등급은 전부 **textContent** 로만 주입한다(innerHTML/JSON 인라인 스크립트 0).
 *     점수는 Number 강제 + 0..100 클램프. URL 자동 링크화 0.
 *
 * ★ 막다른 길 금지: 404(만료/부재)·429(레이트리밋·CGNAT 정상 사용자 포함)·네트워크 실패 →
 *   전부 친절 화면 + 홈 CTA.
 *
 * @module web/landing
 */

import { initI18n, t, getLanguage } from './i18nClient.js';
import { getShare, isError } from './shareClient.js';
import { shareCardPreviewHtml, tierLabel } from './screens/share-sheet.js';
import { toBand } from '../engine/score.js';
import { Mascot } from './ui/mascot.js';

/** 코드 형식(서버 valid_share_code 미러 — 형식 불량은 네트워크 왕복 없이 not_found 취급). */
const CODE_RE = /^[0-9a-hjkmnp-tv-z]{4,12}$/;

/**
 * 착지 URL → 공유 코드. 1순위 경로(/c/<code> · 컴프 외형), 2순위 ?code=(로컬/폴백).
 * @param {Location|{pathname:string, search:string}} [loc]
 * @returns {string} 코드(없거나 형식 불량이면 '')
 */
export function parseShareCode(loc = typeof location !== 'undefined' ? location : null) {
  if (!loc) return '';
  const m = /\/c\/([^/?#]+)/.exec(loc.pathname || '');
  let code = m ? decodeURIComponent(m[1]) : '';
  if (!code) {
    try {
      code = new URLSearchParams(loc.search || '').get('code') || '';
    } catch {
      code = '';
    }
  }
  code = String(code).toLowerCase();
  return CODE_RE.test(code) ? code : '';
}

/** el 헬퍼(app.js 동형 · 문자열은 textContent 로만). */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** 홈(앱) CTA — 받는 사람이 본인 케미를 보러 가는 유일한 출구. */
function homeCta(labelKey) {
  const a = el('a', 'btn btn--primary btn--block tap', t(labelKey));
  a.setAttribute('href', '/'); // 루트 → SPA(온보딩/홈)
  return a;
}

/** 상태 화면(404·429·에러) — 제목/본문/홈 CTA. 막다른 길 0. */
function stateScreen(titleKey, bodyKey) {
  const wrap = el('section', 'stack--loose stack');
  // Only "could not open" has the moon (mock 12/25 screen 1); "gone" and "busy" were not drawn.
  if (titleKey === 'landing.errorTitle') {
    const face = Mascot({ kind: 'moon', size: 96 });
    face.classList.add('mascot--start');
    wrap.appendChild(face);
  }
  wrap.appendChild(el('h1', 't-h1', t(titleKey)));
  wrap.appendChild(el('p', 't-body t-muted', t(bodyKey)));
  wrap.appendChild(homeCta('landing.home'));
  return wrap;
}

/**
 * 카드 화면(6i 프리뷰 재사용). 동적 값은 **전부 textContent**(서버 문자열 → DOM 텍스트).
 * @param {{nameA:string|null, nameB:string|null, score:number, tier:string}} card 서버 응답(비신뢰)
 * @returns {HTMLElement}
 */
export function landingCardScreen(card) {
  const score = clampScore(card.score);
  const wrap = el('section', 'stack--loose stack landing');

  // 출처 고지 — "보낸 사람이 만든 카드"(검증된 결과처럼 보이지 않게).
  wrap.appendChild(el('p', 't-caption t-muted', t('landing.fromSender')));

  const cardHost = el('div', 'landing__card');
  cardHost.style.display = 'flex';
  cardHost.style.justifyContent = 'center';
  // 마크업은 정적(신뢰) — 동적 슬롯은 빈 값으로 렌더 후 textContent 주입(아래).
  cardHost.innerHTML = shareCardPreviewHtml({
    pairLabel: '',
    score: '',
    tierLabel: '',
    band: toBand(score),
    width: 260,
  });
  const setText = (region, value) => {
    const node = cardHost.querySelector(`[data-region="${region}"]`);
    if (node) node.textContent = value; // ★ innerHTML 금지(서버 값 = 비신뢰)
  };
  setText('pair', pairLabelOf(card));
  setText('score', String(score));
  // ★ 서버 tier 문자열은 화이트리스트(share-sheet.tierLabel) 통과분만 — 모르는 값은 '' (미표시).
  setText('tier', tierLabel(card.tier));
  wrap.appendChild(cardHost);

  wrap.appendChild(homeCta('landing.cta'));
  return wrap;
}

/** 점수 정규화: 숫자 강제 + 0..100 클램프(서버/위조 값 방어). */
function clampScore(v) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, n));
}

/** 표시명 쌍 라벨. 비면 익명 라벨 폴백(서버 null 허용 계약). */
function pairLabelOf(card) {
  const a = (card.nameA || '').trim() || t('me');
  const b = (card.nameB || '').trim() || t('people.anonymous');
  return t('share.sheet.pair', { a, b });
}

/** 부팅: 코드 파싱 → get → 카드/404/429/에러. */
export async function bootLanding() {
  const root = document.getElementById('app');
  if (!root) return;
  await initI18n();
  document.documentElement.lang = getLanguage();

  const code = parseShareCode();
  if (!code) {
    root.replaceChildren(stateScreen('landing.notFoundTitle', 'landing.notFoundBody'));
    return;
  }

  root.replaceChildren(el('p', 't-body t-muted', t('landing.loading')));

  let res;
  try {
    res = await getShare(code);
  } catch (_e) {
    root.replaceChildren(stateScreen('landing.errorTitle', 'landing.errorBody'));
    return;
  }

  if (isError(res)) {
    if (res.error === 'rate_limited') {
      root.replaceChildren(stateScreen('landing.busyTitle', 'landing.busyBody'));
    } else if (res.error === 'not_found') {
      // not_found = 부재·만료·형식불량 동일(서버 계약) → 만료 안내 + 홈 CTA.
      root.replaceChildren(stateScreen('landing.notFoundTitle', 'landing.notFoundBody'));
    } else {
      // A server error says nothing about the card: do not claim it is gone.
      root.replaceChildren(stateScreen('landing.errorTitle', 'landing.errorBody'));
    }
    return;
  }

  root.replaceChildren(landingCardScreen(res));
}

// 정적 진입(public/c.html). 테스트 import 시엔 자동 부팅 방지(join.js/app.js 선례).
if (typeof document !== 'undefined' && document.getElementById('app')) {
  bootLanding();
}
