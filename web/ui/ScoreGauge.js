/**
 * ScoreGauge — 총운/도메인 점수 게이지(design.md §4.1).
 * "물이 차오르는 둥근 프로그레스 바" + 크고 얇은 점수 숫자 + band(색+라벨).
 * 색만으로 의미 전달 금지(§7.4): band 는 fill 색 + band 라벨 텍스트 병행.
 * 엔진 무접촉: band 는 engine/score.toBand(call-only)로 파생 — 로직 재구현 0.
 * 불변 #2: 노출 문자열(band 라벨)은 전부 opts 로 t() 주입(자체 리터럴 0).
 *
 * @param {object} opts
 * @param {number} opts.score            총운/도메인 점수(1~100). 결측 시 게이지만 비움.
 * @param {(band: string) => string} [opts.bandLabel]  band 라벨 리졸버(호출부 t() 주입)
 * @param {'score'|'display'} [opts.size]  숫자 크기 프리셋(홈=score, 상세=display)
 * @param {string} [opts.ariaLabel]       게이지 aria-label(t() 주입)
 * @returns {HTMLElement}
 */
import { toBand } from '../../engine/score.js';

export function ScoreGauge({ score, bandLabel, size = 'score', ariaLabel }) {
  const el = document.createElement('div');
  el.className = 'score-gauge';
  if (ariaLabel) el.setAttribute('aria-label', ariaLabel);

  const hasScore = typeof score === 'number' && Number.isFinite(score);
  const band = hasScore ? toBand(score) : null;
  if (band) el.setAttribute('data-band', band);

  // 물이 차오르는 트랙(둥근 프로그레스). 색만 의미전달 금지 → 아래 숫자·band 라벨 병행.
  const track = document.createElement('div');
  track.className = 'score-gauge__track';
  const fill = document.createElement('div');
  fill.className = `score-gauge__fill${band ? ` score-gauge__fill--${band}` : ''}`;
  fill.style.width = hasScore ? `${score}%` : '0%';
  track.appendChild(fill);

  // 점수 숫자: 크고 얇게 + tabular(떨림 방지).
  const value = document.createElement('div');
  value.className = `score-gauge__value num ${size === 'display' ? 't-display' : 't-score'}`;
  value.textContent = hasScore ? String(score) : '';

  el.append(value, track);

  // band chip: 색 + band 라벨(색만 의미전달 금지).
  if (band) {
    const chip = document.createElement('span');
    chip.className = `band band--${band}`;
    chip.textContent = bandLabel ? bandLabel(band) : band;
    el.appendChild(chip);
  }

  return el;
}
