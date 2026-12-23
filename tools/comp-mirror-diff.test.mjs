/**
 * 아트보드 추출기 회귀 잠금 (2026-08-01 신설).
 *
 * ★왜 테스트로 두는가 — 이 추출기는 **조용한 오답**을 세 번 냈다(프레임 폭 고정 · 폭 사이 height ·
 *   파선 주석 블록 오인). 셋 다 예외 없이 결과가 나와서, 그 결과로 닫은 판정이 근거를 잃었다.
 *   같은 부류가 다시 나면 즉시 빨간불이 켜져야 한다.
 *
 * ★특히 주석 블록 위험은 **앞으로 커진다.** RC3·RC4·RC5 를 전부 파선 주석 블록으로 보냈으므로
 *   요청을 보낼 때마다 컴프의 주석 블록이 는다. 6h 하나에서 확인한 것으로는 부족해서,
 *   **모든 파선 블록을 각자 아트보드 프레임 바로 앞으로 옮겨 보는** 뮤테이션으로 잠근다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { extractArtboard, mapRows, MARGIN_WARN, artboardIds, bindOwnedHtml, mirrorHtml, declarations, loadTokens, compareBind, applyBindDeclarationExceptions } from './comp-mirror-diff.mjs';
import { BLOCKS, appliesTo } from './comp-block-manifest.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const LIVE_PATH = join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html');

test('B4: 6b 로스터 두 앵커만 신 정본으로 대체 — 나머지 선언은 전부 대조', () => {
  const anchors = BLOCKS.filter(b => appliesTo(b, '6b'));
  assert.deepEqual(BLOCKS.filter(b => b.supersededBy).map(b => [b.art, b.anchor, b.owner, b.supersededBy]),
    ['지금 모인 사람', '호스트'].map(anchor => ['6b', anchor, 'bind', 'tests/fixtures/design/RC39/RC39-B4-birth-roster.dc.html']));
  assert.equal(anchors.find(b => b.anchor === '호스트').src, 'web/ui/partyRoster.js');
  const path = 'web/screens/room-waiting.static.js';
  const html = mirrorHtml(readFileSync(join(ROOT, path), 'utf8'));
  const tokens = loadTokens(readFileSync(join(ROOT, 'public/assets/tokens.css'), 'utf8'));
  const start = html.indexOf('<!-- 로스터 -->'), end = html.indexOf('<!-- 친한친구 토글 -->');
  assert.ok(start > 0 && end > start);
  const scoped = bindOwnedHtml(html, anchors, 'web/screens/room-waiting.js');
  assert.deepEqual(declarations(scoped, tokens), declarations(html.slice(0, start) + html.slice(end), tokens));
  // 소환 캡션 선언은 추출에 남고, PM이 승인한 선언 예외에서만 해소된다.
  assert.ok(declarations(scoped, tokens).includes('color:#96835F'));
  // Approved waiting-room mock 167/168 (97fb6552 · bd2c17eb): the code label lost its 13px style and
  // the flame picture brought two fills. Exact list, so any other difference still fails.
  assert.deepEqual(compareBind(path, 'web/screens/room-waiting.js', tokens, anchors),
    { onlyLive: ['font-size:13px'], onlyMirror: ['fill:#E39A6A', 'fill:var(--wood)'] });
  const old = anchors.map(({ supersededBy, src, ...a }) => a);
  assert.equal(compareBind(path, 'web/screens/room-waiting.js', tokens, old).onlyLive.length, 16); // +1 = the 13px code label above
});

test('6b 선언 예외: 미러 color:#96835F 한 건만 소비하고 다른 차이는 보존', () => {
  const diff = {
    onlyLive: ['color:#96835F', 'color:#96835F', 'color:#123456', 'background:#96835F', 'padding:9px'],
    onlyMirror: ['color:#96835F', 'color:#654321', 'gap:7px'],
  };
  const before = structuredClone(diff);
  assert.deepEqual(applyBindDeclarationExceptions('6b', diff), {
    onlyLive: diff.onlyLive.slice(1), onlyMirror: diff.onlyMirror,
  });
  assert.deepEqual(diff, before, '입력 불일치 목록을 변형하지 않는다');
  for (const art of ['6c', '6d', '6b-2', undefined]) {
    assert.deepEqual(applyBindDeclarationExceptions(art, diff), before, `${art}: 예외 적용 금지`);
  }
});

test('6b 선언 예외: 대상 불일치 소멸·색 변경·반대 방향은 stale 실패', () => {
  for (const diff of [
    { onlyLive: [], onlyMirror: [] },
    { onlyLive: ['color:#968360'], onlyMirror: [] },
    { onlyLive: ['padding:9px'], onlyMirror: ['color:#96835F'] },
  ]) assert.throws(() => applyBindDeclarationExceptions('6b', diff), /stale declaration exception: 6b mirror color:#96835F/);
});

test('B4: supersededBy는 소유/src를 바꾸지 않고 해당 구간만 제외하며 정본 부재는 실패', () => {
  const canon = 'tests/fixtures/design/RC39/RC39-B4-birth-roster.dc.html';
  const html = '<div style="padding:1px"><p style="gap:2px">A</p><p style="gap:3px">B</p><p style="gap:4px">C</p></div>';
  const anchors = ['A', 'B', 'C'].map(anchor => ({ anchor, owner: 'bind' }));
  const scoped = bindOwnedHtml(html, anchors.map(a => a.anchor === 'B' ? { ...a, supersededBy: canon } : a), 'screen.js');
  assert.match(scoped, /padding:1px/); assert.match(scoped, /gap:2px/); assert.match(scoped, /gap:4px/);
  assert.doesNotMatch(scoped, /gap:3px/);
  assert.doesNotMatch(bindOwnedHtml(html, anchors.map(a => a.anchor === 'B' ? { ...a, src: 'other.js' } : a), 'screen.js'), /gap:3px/);
  for (const invalid of [{ owner: 'app', supersededBy: canon }, { owner: 'bind', supersededBy: '' }, { owner: 'bind', supersededBy: 'missing.dc.html' }]) {
    assert.throws(() => bindOwnedHtml(html, [{ anchor: 'B', ...invalid }], 'screen.js'), /supersededBy/);
  }
});

let live = '';
try { live = readFileSync(LIVE_PATH, 'utf8'); } catch { /* 임포트 미보유 환경(CI)에서는 스킵 */ }
/* ★**정본에서 얻는다**(2026-08-22 · 지시 0078 조건 2). 앞 판은 `/<span id="(\d+[a-z])"/` 라는
 *   **사본**이었고 — 정본보다도 좁아서 `8c2` 조차 못 물었다 — 이 파일의 순회가 **조용히 일부만** 돌았다.
 *   ★같은 문법의 사본은 **넓힐 때 같이 안 넓혀진다.** 사본을 없앤다. */
const ids = live ? artboardIds(live) : [];

/** 균형 잡힌 닫힘까지 잘라 요소 하나를 통째로 얻는다. */
function sliceElement(src, start) {
  const TAG = /<(\/?)div\b[^>]*>/g;
  TAG.lastIndex = start;
  let depth = 0, m;
  while ((m = TAG.exec(src))) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return src.slice(start, m.index + m[0].length);
  }
  return src.slice(start, start + 400);
}

/** 아트보드의 프레임 시작 오프셋(주석 블록 건너뛴 값). */
function frameStart(src, id) {
  const at = src.indexOf(`id="${id}"`);
  const RE = /<div style="width:\d+px;[^"]*?flex:none;([^"]*)"/g;
  RE.lastIndex = at;
  let h = RE.exec(src);
  while (h && /dashed/.test(h[1])) h = RE.exec(src);
  return h ? h.index : -1;
}

test('아트보드 추출 — 68개 전부 성공(조용한 실패 0)', { skip: !live }, () => {
  const bad = [];
  for (const id of ids) { try { extractArtboard(live, id); } catch (e) { bad.push(`${id}: ${e.message}`); } }
  assert.equal(bad.length, 0, bad.join(' / '));
  assert.ok(ids.length >= 60, `아트보드 ${ids.length}개 — 임포트가 잘렸는지 확인`);
});

test('아트보드 추출 — 프레임 폭을 가정하지 않는다(410·430·560·250·202px 공존)', { skip: !live }, () => {
  const widths = new Set();
  for (const id of ids) {
    const w = extractArtboard(live, id).match(/^<div style="width:(\d+)px/);
    if (w) widths.add(w[1]);
  }
  assert.ok(widths.size >= 3, `추출된 프레임 폭 종류 ${widths.size} — 폭 고정 회귀 의심`);
  assert.ok(widths.has('410'), '410px(진입 화면 8a~8e) 프레임을 못 집고 있다');
});

test('★파선 블록 전수 — 아트보드 밖(주석)은 프레임 앞에 둬도 오인 0 · 아트보드 안(카드)은 보존', { skip: !live }, () => {
  const dashedDivs = [...live.matchAll(/<div style="[^"]*dashed[^"]*"/g)];
  const allDashed = (live.match(/border:[^;"]*dashed/g) || []).length;
  // div 가 아닌 파선(span·button 등)은 FRAME 정규식이 `<div style="width:` 를 요구하므로 원리적으로 무관.
  assert.ok(dashedDivs.length >= 9, `파선 div ${dashedDivs.length} — 임포트 확인`);
  assert.ok(allDashed >= dashedDivs.length, `파선 총 ${allDashed} · div ${dashedDivs.length}`);

  const ownerOf = (pos) => {
    let o = null;
    for (const id of ids) { const at = live.indexOf(`id="${id}"`); if (at < pos) o = id; }
    return o;
  };
  let outside = 0, inside = 0;
  for (const d of dashedDivs) {
    const owner = ownerOf(d.index);
    if (!owner) continue;
    const fs0 = frameStart(live, owner);
    if (fs0 < 0) continue;
    const baseline = extractArtboard(live, owner);
    const isInside = d.index > fs0 && d.index < fs0 + baseline.length;
    if (isInside) {
      // 아트보드 **안**의 파선 카드는 화면의 일부다 — 건너뛰기가 이걸 지워버리면 안 된다.
      assert.ok(baseline.includes(sliceElement(live, d.index)),
        `${owner}: 아트보드 안의 파선 카드가 추출 결과에서 사라졌다`);
      inside += 1;
      continue;
    }
    // 아트보드 **밖**의 주석 블록 → 가장 위험한 자리(프레임 바로 앞)로 옮겨도 결과가 같아야 한다.
    const block = sliceElement(live, d.index);
    const without = live.slice(0, d.index) + live.slice(d.index + block.length);
    const fs1 = frameStart(without, owner);
    if (fs1 < 0) continue;
    const mutated = without.slice(0, fs1) + block + without.slice(fs1);
    assert.equal(extractArtboard(mutated, owner), baseline,
      `${owner}: 주석 블록을 프레임 앞에 두자 추출이 바뀌었다(오인)`);
    outside += 1;
  }
  assert.ok(outside + inside >= 9, `판정한 파선 div ${outside + inside}건`);
  assert.ok(outside >= 1, '아트보드 밖 주석 블록을 하나도 못 돌렸다 — 통제 미성립');
});

test('★건너뛰기는 자식까지 넘어간다 — 주석 블록 안의 `flex:none` 자식이 프레임이 되면 안 된다', { skip: !live }, () => {
  // 14f 의 파선 카드에는 `width:56px;height:74px;…flex:none;` 자식이 들어 있다.
  // 여는 태그만 건너뛰던 초기 구현은 **그 자식**을 프레임으로 집었다(실측으로 발견).
  const nested = [...live.matchAll(/<div style="[^"]*dashed[^"]*"/g)]
    .map((d) => sliceElement(live, d.index))
    .find((b) => /<div style="width:\d+px;[^"]*?flex:none;/.test(b.slice(b.indexOf('>') + 1)));
  assert.ok(nested, '중첩 flex:none 자식을 가진 파선 블록이 없다 — 이 테스트가 지키는 게 없어졌다');

  const id = '6c';
  const baseline = extractArtboard(live, id);
  const fs = frameStart(live, id);
  const mutated = live.slice(0, fs) + nested + live.slice(fs);
  assert.equal(extractArtboard(mutated, id), baseline,
    '주석 블록 안의 자식이 프레임으로 잡혔다 — 건너뛰기가 서브트리를 안 넘어간다');
});

test('★뮤테이션 통제 — 주석 건너뛰기를 끄면 위 검증이 실패해야 한다', { skip: !live }, () => {
  // 건너뛰기 없는 구 로직 재현
  const naive = (src, id) => {
    const at = src.indexOf(`id="${id}"`);
    const RE = /<div style="width:\d+px;[^"]*?flex:none;/g;
    RE.lastIndex = at;
    const h = RE.exec(src);
    return h ? sliceElement(src, h.index) : '';
  };
  const at6h = live.indexOf('id="6h"');
  assert.ok(at6h > 0);
  const got = naive(live, '6h');
  assert.ok(/dashed/.test(got), '구 로직이 6h 에서 주석 블록을 집지 않는다 — 통제가 성립 안 함');
  assert.notEqual(got, extractArtboard(live, '6h'), '신·구 로직 결과가 같다면 이 테스트는 아무것도 안 지킨다');
});

/**
 * ★★**매핑표의 「최선」은 측정이지 출처가 아니다** (2026-08-22 · RC13 도착이 드러냈다).
 *
 * `join-waiting.static.js` 는 **`5b` 에서 생성한 미러**다(출처 = 사실).
 * 그런데 RC13 이 `5b` 에 블록 2개를 더하자 **미러가 낡아** `5b` 와의 유사도가 0.979 → **0.813** 으로 떨어졌고,
 * 새로 온 `5b-2` 가 **0.823** 으로 **1% 차이**로 앞질렀다 ⇒ 표가 `5b` → `5b-2` 로 뒤집혔다.
 *
 * ★**뒤집힘의 원인은 미러가 낡은 것이지, 미러가 `5b-2` 를 그린 것이 아니다.**
 *   같은 회차의 `comp-mirror-gen` T4 가 그 결손(`5b` 2건)을 수로 들고 있다 — **두 축이 같은 사실을 가리킨다.**
 *
 * ⚠️ 도구 자신이 `gap < MARGIN_WARN(0.20)` 을 **「모호 · 짐작 금지」**로 찍는다.
 *   ⇒ **이 행을 판정 근거로 쓰지 마라.** 미러를 재생성하면(구현 회차) 뒤집힘은 저절로 풀린다.
 *   여기서는 **그 사실이 조용히 사라지지 않게** 못 박는다 — 마진이 커지면(= 진짜로 갈렸으면) 여기서 터진다.
 */
test('★매핑표 — `5b-2` 뒤집힘은 **모호**하고, 원인은 미러가 낡은 것이다', { skip: !live }, () => {
  const row = mapRows().find((r) => r.path.endsWith('join-waiting.static.js'));
  assert.ok(row, '미러가 매핑 대상에서 사라졌다');
  assert.equal(row.best, '5b-2');
  assert.equal(row.runnerUp, '5b', '2위가 출처(`5b`)가 아니면 이 해석 자체가 무효다');
  assert.ok(row.gap < MARGIN_WARN,
    `마진 ${row.gap.toFixed(4)} 이 ${MARGIN_WARN} 이상이 됐다 — 「모호」가 아니게 됐으니 **해석을 다시 해라**`);
  assert.ok(row.gap < 0.05, `마진 ${row.gap.toFixed(4)} — 1% 대의 뒤집힘이었다는 사실이 이 수에 걸려 있다`);
});
