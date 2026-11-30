import test from 'node:test';
import assert from 'node:assert/strict';
import { personSparkTrendKey } from './personSparkTrend.js';

// 기대값은 0449 §5-2. DOM이나 app.js 초기화 없이 실제 선택 함수를 호출한다.
for (const [name, values, expected] of [
  ['평균과 같으면 Growing', [50, 50, 50, 50, 50, 50, 50], 'personDetail.sparkGrowing'],
  ['평균보다 높으면 Growing', [40, 40, 40, 40, 40, 40, 41], 'personDetail.sparkGrowing'],
  ['평균보다 낮으면 Resting', [60, 60, 60, 60, 60, 60, 59], 'personDetail.sparkResting'],
  ['첫날보다 높아도 평균보다 낮으면 Resting', [10, 90, 90, 90, 90, 90, 70], 'personDetail.sparkResting'],
  ['6일이면 캡션 없음', [50, 50, 50, 50, 50, 50], ''],
]) {
  test(name, () => assert.equal(personSparkTrendKey(values), expected));
}
