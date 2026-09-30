/**
 * `0253` 조건 ④ 의 잠금 — ★**v2 컴프 바인딩의 분모**(⛔짓지 않았다). 보는 것: 파서가 **문다** · 대응이 **빠짐없고 지어낸 것 없다** ·
 *   통이 **닫힌다**. 안 보는 것: 대응 G 행의 참 · 라이브 컴프(디스크 사본만).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boardsOf, isPhone, measure, BOARD_ROUTE, v1Routes, expandGlob } from './0253-comp-binding.mjs';
import { rowsOf } from './0214-copy-budget.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { slotSectionHeading } from '../ds-bundle.mjs';

const CHAPTER09 = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '.Lumi_doc', 'spec-v2', '09-domain-experience-projection.md');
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

test('CB5 ★★글로브를 글자로 대면 **문다** — 합만 닫는 검사는 이 갈래를 못 본다(`0256` 실물)', () => {
  /* ⚠️★실물: `0198-cell-map` 은 리포트 셀을 **`{r_*}` 한 글자**로 적고 컴프는 **열두 이름**을 쓴다.
   *   재임포트로 `{r_*}` 가 0/12 → 12/12 가 됐는데도 그 셀 **795** 가 「컴프에 자리 없음」에 그대로 남았다.
   *   ★그때 이 잠금은 **4/4 초록**이었다 — 통 넷의 **합**은 맞고 **갈래**만 틀렸기 때문이다.
   *   ⇒ 여기서는 **갈래**를 문다: 글로브가 펴지는지 · 펴는 이름이 **장에서** 오는지. */
  const reportSlots = rowsOf().report.map((r) => r.slots[0]);
  assert.equal(reportSlots.length, 12, '★09장 §2-d 이름이 12 가 아니다 — 펼 대상이 바뀌었다');
  assert.deepEqual(expandGlob('{r_*}', reportSlots), reportSlots, '★글로브가 안 펴진다');
  assert.deepEqual(expandGlob('{attract}', reportSlots), ['{attract}'], '★글로브 아닌 슬롯까지 폈다');
  assert.throws(() => expandGlob('{r_*}', []), /못 읽었다/, '★펼 이름이 없는데 조용히 넘어간다(폴백 0)');
  /* ★★값으로 — 컴프가 열둘을 다 그린 지금, `{r_*}` 셀은 **자리 없음에 남으면 안 된다**. */
  assert.equal(M.bucket.noBoard, 0,
    `★컴프가 리포트 슬롯 ${M.reportPresent.length}/12 를 그렸는데 자리 없는 셀이 ${M.bucket.noBoard} 이다 — 글로브가 글자로 대어진다`);
  assert.ok((M.byRoute['#/report'] || 0) > 1000, `★\`#/report\` 로 간 셀이 ${M.byRoute['#/report'] || 0} — 글로브가 안 펴진 꼴이다`);
});

test('CB4 ★09장 슬롯만 센다 — 걸음 슬롯 = 09장 §2 제목의 수 · 리포트 슬롯 12(분모는 장에서)', () => {
  /* ★`0329` — 옛 판은 `44` 를 박았고 `0328 §4-4` 가 `{cardMeaning}` 을 더하자(44 → 45) 거짓 빨강이 났다.
   *   이 잠금의 뜻은 「절대수 44」가 아니라 「**장이 선언한 걸음 슬롯이 전부 컴프에 앉는다**」다
   *   ⇒ 분모를 **장의 §2 제목**에서 읽는다(`slotSectionHeading` · `measure` 의 `stepRows` 와 다른 길).
   *   ⚠️제목 ↔ 표 어긋남은 `slotSection` 이 던진다(`tools/slot-heading.test.mjs` SH3). */
  const declared = slotSectionHeading(readFileSync(CHAPTER09, 'utf8')).declared;
  assert.ok(declared >= 40, `제목 수 ${declared} — 파싱이 비면 아래가 공허하다`);
  assert.equal(M.stepSlots, declared);
  assert.equal(M.reportSlots, 12);
  assert.equal(M.stepPresent.length + M.stepMissing.length, M.stepSlots);
  /* ★★상수 ⑨(`0257 §6-b`) — **합만 닫으면 통이 뒤바뀌어도 초록이다.** 위 한 줄은 두 통의 합만 본다:
   *   `stepPresent` 에 있어야 할 것이 `stepMissing` 으로 넘어가도 합은 그대로 44 다.
   *   ⇒ **통마다 닫는다** — 없는 것은 이름으로, 있는 것은 수로. (같은 병이 `CB3` 에서 795 셀을 숨겼다.) */
  assert.deepEqual(M.stepMissing, [], `★컴프에 자리가 없는 걸음 슬롯이 생겼다 — ${M.stepMissing.join(' · ')}`);
  assert.equal(M.stepPresent.length, declared, '★걸음 슬롯이 전부 컴프에 앉지 않는다');
});
