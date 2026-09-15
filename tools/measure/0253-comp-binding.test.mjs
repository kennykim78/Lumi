/**
 * `0253` 조건 ④ 의 잠금 — ★**v2 컴프 바인딩의 분모**(⛔짓지 않았다). 보는 것: 파서가 **문다** · 대응이 **빠짐없고 지어낸 것 없다** ·
 *   통이 **닫힌다**. 안 보는 것: 대응 G 행의 참 · 라이브 컴프(디스크 사본만).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boardsOf, isPhone, measure, BOARD_ROUTE, v1Routes } from './0253-comp-binding.mjs';

const M = measure();

test('CB1 ★파서 — turn 안 보드 · 폰 프레임 · 09장 밖 중괄호도 일단 줍는다(거르기는 measure) · turn 밖 보드는 던진다', () => {
  const html = [
    '<section id="turn-9">',
    '<div id="9a" style="x">',
    '  <div>제목 하나</div>',
    '  <div style="width:430px;border-radius:34px;">{attract} {tension}</div>',
    '  <div style="width:430px;display:flex;">폰 아님</div>',
    '<span id="ZZ" style="y">둘</span>',
    '  <div style="width:382px;overflow:hidden;">{flow}</div>',
  ].join('\n');
  const bs = boardsOf(html);
  assert.deepEqual(bs.map((b) => [b.key, b.phones, b.slots]), [
    ['turn-9:9a', 1, ['{attract}', '{tension}']],
    ['turn-9:ZZ', 1, ['{flow}']],
  ]);
  assert.equal(bs[0].title, '제목 하나');
  assert.throws(() => boardsOf('<div id="1a" style="x">'), /turn 밖/);
  assert.equal(isPhone('width:430px;flex:none;border-radius:34px;'), true);
  assert.equal(isPhone('width:430px;display:flex;'), false, '★둥근 모서리도 넘침 숨김도 없는 폭 430 은 폰이 아니다');
});

test('CB2 ★★대응은 빠짐없고 지어낸 것 없다 — 폰 0 인 보드에 라우트 0 · 근거 등급은 V/G 둘뿐', () => {
  const keys = M.boards.map((b) => b.key).sort();
  assert.deepEqual(keys, Object.keys(BOARD_ROUTE).sort());
  for (const b of M.boards) {
    const r = BOARD_ROUTE[b.key];
    assert.ok(['V', 'G'].includes(r.how), `근거 등급 — ${b.key}`);
    assert.ok(r.why.length > 3, `근거 사유가 비었다 — ${b.key}`);
    if (b.phones === 0) assert.equal(r.route, null, `★폰 0 인 보드에 라우트 — ${b.key}`);
  }
  assert.ok(M.guessed.length > 0, '★G 가 0 — 짐작한 대응이 없다고 적으면 거짓이다');
});

test('CB3 ★★통이 닫힌다 — 화면 보드 = v1 로 + 새 화면 · 옛 셀 = 넷의 합 · v1 라우트는 라우터에서 읽는다', () => {
  assert.equal(M.screens, M.toV1 + M.fresh.length);
  assert.equal(M.cells, M.bucket.toRoute + M.bucket.freshOnly + M.bucket.noBoard + M.bucket.noSlot);
  assert.ok(M.cells > 1000, `옛 셀 ${M.cells} — 분모가 얇다`);
  const routes = v1Routes();
  assert.ok(routes.includes('couple') && routes.includes('today') && routes.includes(''), '★라우터 갈래를 못 읽었다');
  assert.throws(() => v1Routes('no router here'), /resolve/);
  for (const t of M.targets) assert.ok(routes.includes(t.split('?')[0].replace('#/', '')), `★대응이 v1 에 없는 라우트를 가리킨다 — ${t}`);
});

test('CB4 ★09장 슬롯만 센다 — 걸음 슬롯 44 · 리포트 슬롯 12(분모는 장에서)', () => {
  assert.equal(M.stepSlots, 44);
  assert.equal(M.reportSlots, 12);
  assert.equal(M.stepPresent.length + M.stepMissing.length, M.stepSlots);
});
