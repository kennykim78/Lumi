/**
 * DomainCard — 세부 도메인 카드 1장(work/love/money/health) — design.md §4.3.
 * 둥근 사각형(.card) · 내부 여백 · 미니멀: 좌상단 라벨 + 점수 + band + fragment 라인.
 * .row-scroll 안에서 가로 스와이프(부모가 담당). 여기선 고정폭 카드만.
 * 엔진 출력(DailyFortune.scores[d]·fragments[d]) 소비만 — band 는 toBand(call-only).
 * 색만으로 의미 전달 금지(§7.4): band=색 chip + band 라벨 + 점수 숫자 병행.
 * 불변 #2: 노출 문자열(도메인 라벨·band 라벨) 전부 opts 로 t() 주입(자체 리터럴 0).
 *
 * @param {object} opts
 * @param {import('../../engine/types.d.ts').DomainKey} opts.domain  도메인 키(구조 토큰)
 * @param {number} [opts.score]      도메인 점수(1~100). 결측 시 점수/band 생략.
 * @param {string} [opts.fragment]   도메인 fragment 텍스트(콘텐츠 팩 산출). 결측 시 라인 생략.
 * @param {string} opts.label        도메인 라벨(t() 주입 — 하드코딩 금지)
 * @param {(band: string) => string} [opts.bandLabel]  band 라벨 리졸버(호출부 t() 주입)
 * @param {string|Node} [opts.emoji]  도메인 아이콘 — 이모지 문자열 또는 SVG 노드(F2 sectionIcon). 구조 토큰·국가무관.
 * @returns {HTMLElement}
 */
import { toBand } from '../../engine/score.js';

export function DomainCard({ domain, score, fragment, label, bandLabel, emoji = '' }) {
  const el = document.createElement('article');
  el.className = 'card domain-card';
  el.setAttribute('data-domain', domain);
  el.setAttribute('aria-label', label);

  const hasScore = typeof score === 'number' && Number.isFinite(score);
  const band = hasScore ? toBand(score) : null;
  if (band) el.setAttribute('data-band', band);

  // 헤더: 아이콘(구조 토큰 · 문자열 또는 F2 SVG 노드) + 도메인 라벨(t()).
  const head = document.createElement('div');
  head.className = 'domain-card__head';
  if (emoji) {
    const ic = document.createElement('span');
    ic.className = 'domain-card__emoji';
    ic.setAttribute('aria-hidden', 'true');
    if (typeof emoji === 'string') ic.textContent = emoji;
    else ic.appendChild(emoji); // F2: sectionIcon SVG 노드
    head.appendChild(ic);
  }
  const name = document.createElement('span');
  name.className = 'domain-card__label t-label t-muted';
  name.textContent = label;
  head.appendChild(name);
  el.appendChild(head);

  // 점수(크게) + band chip(색+라벨). 결측이면 통째 생략(크래시 0).
  if (hasScore) {
    const meta = document.createElement('div');
    meta.className = 'domain-card__meta';

    const value = document.createElement('span');
    value.className = 'domain-card__score num t-score';
    value.textContent = String(score);
    meta.appendChild(value);

    const chip = document.createElement('span');
    chip.className = `band band--${band}`;
    chip.textContent = bandLabel ? bandLabel(band) : band;
    meta.appendChild(chip);

    el.appendChild(meta);
  }

  // fragment 라인(콘텐츠 팩). 결측(팩 404)이면 라인 생략(크래시 0).
  if (fragment) {
    const line = document.createElement('p');
    line.className = 'domain-card__fragment t-body-relaxed';
    line.textContent = fragment;
    el.appendChild(line);
  }

  return el;
}
