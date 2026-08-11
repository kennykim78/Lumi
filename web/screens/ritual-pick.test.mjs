/**
 * 캡션 계약 ① — **「셋 다 같은 뒷면이에요」**. 실렌더(`_workspace/w3-ritual-render.mjs`)가 칠·상자로
 * 재는 것과 같은 주장을 **마크업 층**에서 상시로 잠근다.
 *
 * ⚠️ 안 보는 것: 실제로 칠해진 픽셀(브라우저 소관) · 마스코트 SVG 내부(mascot.js 소관) ·
 *   토큰 값(tokens.css 소관). 여기서 보는 것은 **자리마다 마크업이 갈리지 않는가** 하나다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ritualPickHtml } from './ritual-pick.js';

/** t() 가 없는 노드 환경 — i18nClient 를 스텁한다(키를 그대로 돌려준다). */
const WIRING = /\s(?:data-slot|data-slot-mascot|aria-label|aria-pressed)="[^"]*"/g;

test('뒷면 3장 — 배선 속성을 빼면 미선택끼리 마크업이 동일하다', async () => {
  const html = ritualPickHtml({ picked: 1 });
  const backs = html.split('<button type="button" data-act="pick"').slice(1)
    .map((s) => s.slice(0, s.indexOf('</button>')));
  assert.equal(backs.length, 3, '뒷면이 3장이 아니면 캡션이 성립하지 않는다');
  const shape = (s) => s.replace(WIRING, '').replace(/>[^<]*이걸로[^<]*</g, '><');
  const [a, b, c] = backs.map(shape);
  assert.equal(a, c, '미선택 두 장의 마크업이 다르다 — 「셋 다 같은 뒷면」이 거짓이 된다');
  assert.notEqual(a, b, '선택 상태가 아무 표시도 안 남기면 어느 걸 골랐는지 알 수 없다');
});

test('선택 델타는 컴프가 허용한 3종뿐이다 — 부상 · 2px 보더 · 배지', () => {
  const html = ritualPickHtml({ picked: 1 });
  const backs = html.split('<button type="button" data-act="pick"').slice(1)
    .map((s) => s.slice(0, s.indexOf('</button>')));
  const sel = backs[1], un = backs[0];
  assert.match(sel, /translateY\(-10px\)/);
  assert.match(sel, /border:2px solid var\(--ritual-accent\)/);
  assert.match(sel, /이걸로|ritual\.thisOne/);
  for (const forbidden of [/--ritual-back-from[^)]*\)\s*,\s*var\(--ritual-face/, /width:1[01][0-9]px/]) {
    assert.ok(!forbidden.test(sel) || forbidden.test(un), '선택이 뒷면 **디자인**을 바꾸면 캡션이 거짓이다');
  }
  // 그라데이션·라운드·치수는 선택 여부와 무관해야 한다(칠 동일).
  for (const same of ['--ritual-back-from', '--ritual-back-to', 'width:104px', 'height:152px', '--radius-lg']) {
    assert.ok(sel.includes(same) && un.includes(same), `칠/치수 ${same} 가 선택 상태에 따라 갈린다`);
  }
});

test('뮤테이션 — 자리마다 배경을 다르게 하면 ① 검사가 잡는다', () => {
  const fake = ['A', 'B', 'C'].map((g, i) =>
    `<button type="button" data-act="pick" data-slot="${i}" style="background:${g};"></button>`).join('');
  const backs = fake.split('<button type="button" data-act="pick"').slice(1)
    .map((s) => s.slice(0, s.indexOf('</button>'))).map((s) => s.replace(WIRING, ''));
  assert.notEqual(backs[0], backs[2], '뒷면이 실제로 다른데 검사가 통과하면 무효다');
});
