// 플래그 v2Category4 (design_1215 첫 조각) — 꺼진 값 · 홈 네 칸 · 회사 입구 서랍.
// 렌더 문자열만 본다. 서랍 열고 닫기와 화면 이동은 여기서 보지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { flag } from './flags.js';
import { homeHtml } from './screens/home.js';
import { workEntryHtml } from './screens/work-entry.js';

test('v2Category4 는 코드 기본값에서 꺼짐 · kr, vn 켜짐 (Kenny 2027-01-01)', () => {
  assert.equal(flag('v2Category4'), false);
  for (const [country, want] of [['kr', true], ['vn', true]]) {
    const config = JSON.parse(readFileSync(new URL(`../locale/${country}/config.json`, import.meta.url), 'utf8'));
    assert.equal(config.features.v2Category4, want, country);
  }
});

test('홈 — 켜면 모임 궁합 큰 칸과 작은 칸 셋, 안 켜면 앞 판', () => {
  const tiles = ['bored', 'work', 'date'];
  const on = homeHtml({ categoryTiles: tiles, fourCategories: true });
  for (const s of tiles) assert.ok(on.includes('home.four.' + s), s);
  assert.ok(!on.includes('home.four.party'), 'no duplicate tile');
  assert.ok(!on.includes('home.categoryQuestion') && !on.includes('home.fourHelp'));
  assert.ok(on.includes('role="group" aria-label="home.tilesName"'));
  assert.ok(on.indexOf('data-act="createRoom"') < on.indexOf('data-act="category"'));
  assert.ok(!on.includes('home.tile.'));
  assert.ok(!on.includes('todayContinue'));
  const going = homeHtml({ categoryTiles: tiles, fourCategories: true, todayContinue: 'twoCards', todayDone: true });
  assert.ok(going.includes('home.cont.twoCards') && going.includes('home.cont.action') && !going.includes('home.todayDone'));
  const noBirth = homeHtml({ categoryTiles: tiles, fourCategories: true, coldNeedsSelf: true }); // the app's two lines (Kenny 12/23)
  assert.ok(noBirth.includes('people.empty') && noBirth.includes('people.todayEmpty') && !noBirth.includes('home.emptyPeople'));

  const off = homeHtml({ categoryTiles: ['bored', 'bond', 'date', 'work'] });
  assert.ok(off.includes('home.tile.bond'));
  assert.ok(off.includes('data-copy-help="home.categoryHelp"'));
  assert.ok(!off.includes('home.four'));
  assert.equal(off, homeHtml({ categoryTiles: ['bored', 'bond', 'date', 'work'], fourCategories: false }));
});

test('회사 입구 — 서랍을 주면 서랍 넷, 안 주면 앞 판의 칩과 버튼', () => {
  const ctx = { selfInitial: '지', selfName: '지안', selfBirth: '1990. 02. 17' };
  const off = workEntryHtml(ctx);
  assert.equal(off.match(/data-focus="/g).length, 4);
  assert.ok(off.includes('data-act="submit"'));
  assert.ok(!off.includes('data-drawer'));
  assert.equal(off, workEntryHtml({ ...ctx, drawers: null }));

  const drawers = ['present', 'collab', 'decide', 'focus'].map((key) => ({ key, doText: `<do ${key}>`, avoidText: `avoid ${key}` }));
  const on = workEntryHtml({ ...ctx, drawers });
  assert.equal(on.match(/data-drawer="/g).length, 4);
  assert.equal(on.match(/data-more="/g).length, 4);
  assert.equal(on.match(/data-role="inside" hidden/g).length, 4);
  assert.ok(on.includes('&lt;do present&gt;'));
  assert.ok(!on.includes('data-focus='));
  assert.ok(!on.includes('data-act="submit"'));
});
