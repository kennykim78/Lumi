/**
 * ChemistryCard — 2인 궁합(S3) 결과 카드.
 * 엔진 출력(Pairwise)을 소비만 한다(engine 로직 재구현 금지).
 * 색+숫자·색+텍스트 병행(§7.4): band 는 chip 색 + band 라벨, 근거는 relation 텍스트.
 * 불변 #2: 모든 노출 문자열은 t() 값으로 주입(labels/placeholder — 자체 리터럴 0).
 *
 * @param {object} opts
 * @param {import('../../engine/types.d.ts').Pairwise} [opts.pairwise]
 * @param {string} opts.title  t() 라벨(aria-label)
 * @param {string} [opts.placeholder]  미배선 상태 안내(t())
 * @param {string} [opts.scoreLabel]  점수 캡션(t('couple.scoreLabel'))
 * @param {string} [opts.noLine]  라인 폴백(t('couple.noLine')) — 팩 404 graceful
 * @param {(band: string) => string} [opts.bandLabel]  band 라벨 리졸버(호출부 t() 주입)
 * @param {(relation: string) => string} [opts.relationLabel]  relation 라벨 리졸버(호출부 t() 주입)
 * @returns {HTMLElement}
 */
export function ChemistryCard({
  pairwise,
  title,
  placeholder = '',
  scoreLabel = '',
  noLine = '',
  bandLabel,
  relationLabel,
}) {
  const el = document.createElement('section');
  el.className = 'card chemistry-card';
  el.setAttribute('aria-label', title);

  if (!pairwise || !pairwise.a || !pairwise.b) {
    // 미입력/불완전(a·b 누락) 골격(placeholder). band 색 없이 텍스트만(크래시 0).
    el.textContent = placeholder;
    return el;
  }

  // 두 사람 표시명. 닉네임만 노출 — 내부 id(p:birth:nick)는 절대 표시하지 않는다(V1).
  // 닉네임 없으면 호출부가 슬롯 라벨을 person.nickname 에 주입(app.js) → 여기선 그대로 사용.
  const names = document.createElement('div');
  names.className = 'chemistry-card__names';
  const an = pairwise.a.nickname || '';
  const bn = pairwise.b.nickname || '';
  names.textContent = `${an} · ${bn}`;

  // 점수(크고 얇게 + tabular).
  const score = document.createElement('div');
  score.className = 'chemistry-card__score num';
  score.textContent = String(pairwise.score);

  const scoreCap = document.createElement('div');
  scoreCap.className = 'chemistry-card__score-label';
  scoreCap.textContent = scoreLabel;

  // band chip: 색 + band 라벨(색만 의미전달 금지).
  const chip = document.createElement('span');
  chip.className = `band band--${pairwise.band}`;
  chip.textContent = bandLabel ? bandLabel(pairwise.band) : pairwise.band;

  // 오행 관계 근거(신뢰·대화거리).
  const relation = document.createElement('div');
  relation.className = 'chemistry-card__relation';
  relation.textContent = relationLabel
    ? relationLabel(pairwise.elementRelation)
    : pairwise.elementRelation;

  // 행동형 라인(콘텐츠 팩). 팩 404 → line '' → noLine 폴백(크래시 0).
  const line = document.createElement('p');
  line.className = 'chemistry-card__line';
  line.textContent = pairwise.line || noLine;

  el.append(names, score, scoreCap, chip, relation, line);
  return el;
}
