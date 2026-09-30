/**
 * `0282-browser-walk` 의 **goto 판별**(`0323 §6-B ③`) 잠금 — 순수 함수만(브라우저 0).
 *
 * ★무엇을 드나: 초과 순간 스냅샷 → 「늦음(탐색 미완)」 · 「늦음(화면은 섰다)」 · 「안 보임」 · 「판별 불가」
 *   네 갈래가 **서로 다른 줄**을 낸다(갈래가 뭉치면 판별이 아니다) · 판별 줄이 판마다 선다.
 * ★안 보는 것: 실제 부하에서 초과가 나는지(원리적으로 재현 불가 · 매 판 찍히는 줄이 그 관측이다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gotoVerdict, gotoLine } from './0282-browser-walk.mjs';

const T = 'http://127.0.0.1:1/public/index.html#/v2/today';

test('B1 — 네 갈래가 서로 다른 판별을 낸다', () => {
  const v = [
    gotoVerdict({ ready: 'loading', href: T, kids: 0 }, T),
    gotoVerdict({ ready: 'complete', href: 'http://127.0.0.1:1/public/index.html#/', kids: 3 }, T),
    gotoVerdict({ ready: 'complete', href: T, kids: 2 }, T),
    gotoVerdict({ ready: 'interactive', href: T, kids: 0 }, T),
    gotoVerdict(null, T),
  ];
  assert.ok(v[0].startsWith('늦음 — 탐색이 안 끝났다'));
  assert.ok(v[1].startsWith('늦음 — 탐색이 안 끝났다') && v[1].includes('미도착'));
  assert.ok(v[2].startsWith('늦음 — 문서·화면은 섰다'));
  assert.ok(v[3].startsWith('안 보임'));
  assert.ok(v[4].startsWith('판별 불가'));
  assert.equal(new Set(v).size, v.length, '갈래가 뭉쳤다 — 판별이 아니다');
});

test('B2 — 판별 줄은 판마다 선다 · goto 가 없으면 없다고 말한다', () => {
  const row = { instrument: 'dice', gotoLog: [{ where: '#/', ms: 412, verdict: '제때' }, { where: '#/v2/today', ms: 31, verdict: '제때' }] };
  assert.equal(gotoLine(row), 'dice: goto #/ 412ms 제때 · goto #/v2/today 31ms 제때');
  assert.equal(gotoLine({ instrument: 'tarot' }), 'tarot: goto 0 회 — 판별 줄 없음');
});
