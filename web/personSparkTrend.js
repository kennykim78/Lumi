/** 0449 §4 · §5-2: 오늘을 뺀 평균과 비교한다. 7일 미만이면 「6일」 캡션을 숨긴다. */
export function personSparkTrendKey(values) {
  if (values.length < 7) return '';
  const previous = values.slice(0, -1);
  const mean = previous.reduce((sum, value) => sum + value, 0) / previous.length;
  return values[values.length - 1] >= mean
    ? 'personDetail.sparkGrowing'
    : 'personDetail.sparkResting';
}
