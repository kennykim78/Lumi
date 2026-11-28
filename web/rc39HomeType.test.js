/** RC39 QA2-HOME-TYPE 2a-r2. 문자열 잠금 + tools 선언 판독기의 실제 제품 관측.
 * 브라우저 줄바꿈/겹침은 rc39HomeTypeBrowser.test.js. 새 문구/토큰 없이 소비처만 바꾼다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homeHtml } from './screens/home.js';
import { declarations, loadTokens, diffDecls } from '../tools/comp-mirror-diff.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const css = read('public/assets/base.css');
const tokens = loadTokens(read('public/assets/tokens.css'));
const base = { categoryTiles:['bored','bond','date','work'], recentMeetup:null };
const warm = { ...base, dailyPeople:[{nickname:'A',score:86,band:'good',line:'line'}] };
const label = 'font-size:var(--type-label-size);line-height:var(--type-label-line);font-weight:600;color:var(--color-text);';

test('H1 타일 이름 4/4 = label 14/18 600 ink · 완료 원 8/8 · 보조 줄 유지', () => {
  for (const todayDone of [false,true]) {
    const html = homeHtml({...base,todayDone});
    assert.equal(html.split(label).length - 1,4,'켜짐/꺼짐 이름 넷 모두');
    if (todayDone) {
      assert.match(html,/data-role="done-mark"[^>]*left:8px;top:8px;width:16px;height:16px/);
      assert.match(html,/data-role="todayDone" style="font-size:var\(--type-caption-size\);line-height:var\(--type-caption-line\);color:var\(--color-text-muted\);text-align:center;"/);
    }
  }
});

test('H2 더보기 label 14/18 help · tap-hit 보존', () => {
  assert.match(homeHtml(warm),/class="act-reset tap-hit" data-act="morePeople" style="font-size:var\(--type-label-size\);line-height:var\(--type-label-line\);color:var\(--action-help-fg\);cursor:pointer;"/);
});

test('H3 콜드 0/1 · 생일 예외 CTA 48 · 보조/빈 기록 caption 13/18 muted', () => {
  for (const state of [{},{coldSavedCount:1},{coldNeedsSelf:true}]) {
    const html = homeHtml({...base,...state});
    assert.match(html,/data-act="(?:addPerson|addBirth)"[^>]*min-height:48px/);
    assert.match(html,/<span style="font-size:var\(--type-caption-size\);line-height:var\(--type-caption-line\);color:var\(--color-text-muted\);">/);
    assert.match(html,/padding:16px 18px;font-size:var\(--type-caption-size\);line-height:var\(--type-caption-line\);color:var\(--color-text-muted\);/);
  }
});

test('H4 방 만들기/코드 입력 48 · 코드 ink 14/600 · 테두리 유지', () => {
  const html = homeHtml(base);
  assert.match(html,/data-act="createRoom"[^>]*min-height:48px/);
  assert.match(html,/data-act="enterCode"[^>]*color:var\(--color-text\);font-size:14px;font-weight:600;[^>]*min-height:48px;[^>]*border:1px solid var\(--home-hero-border\)/);
});

test('H5 공용 탭 caption 13/18 · 미선택 muted(help 아님) · 높이 56', () => {
  const item = css.match(/^\.tabbar__item \{([^}]+)\}/m);
  const cap = css.match(/^\.tabbar__label \{([^}]+)\}/m);
  assert.ok(item && cap,'선택자 2/2');
  assert.match(item[1],/color: var\(--color-text-muted\)/);
  assert.doesNotMatch(item[1],/--action-help/);
  assert.match(item[1],/min-height: 56px/);
  assert.match(cap[1],/font-size: var\(--type-caption-size\)/);
  assert.match(cap[1],/line-height: var\(--type-caption-line\)/);
});

test('H6 봤어요 꺼짐 = 미지정/false 바이트 동일 · 다른 세 타일 불변 · hex 0', () => {
  for (const ctx of [base,warm]) {
    assert.equal(homeHtml({...ctx,todayDone:false}),homeHtml(ctx));
    const off = homeHtml(ctx).split('data-act="category"');
    const on = homeHtml({...ctx,todayDone:true}).split('data-act="category"');
    assert.equal(on.length,5);
    for (let i=2;i<5;i++) assert.equal(on[i],off[i]);
    assert.doesNotMatch(homeHtml(ctx),/#[0-9a-f]{3,8}\b/i);
  }
});

test('H7 tools 판독기가 실제 새 바인드 선언을 읽고 옛 크기 뮤테이션을 잡는다', () => {
  const html = homeHtml(warm);
  const got = declarations(html,tokens);
  assert.equal(got.filter(d=>d==='font-size:14px').length >= 6,true);
  const mutant = html.replaceAll('font-size:var(--type-label-size)','font-size:12.5px');
  const diff = diffDecls(got,declarations(mutant,tokens));
  assert.equal(diff.onlyLive.filter(d=>d==='font-size:14px').length,5,'이름 4 + 더보기 1');
  assert.equal(diff.onlyMirror.filter(d=>d==='font-size:12.5px').length,5);
});
