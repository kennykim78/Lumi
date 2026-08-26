/**
 * **장별 렌더 형태 잠금**(2026-08-25 · 지시 `0090` 조건 1).
 *
 * ★★**사람의 기억은 사본이다** — `Q3` 은 옳게 썼고 `S2` 는 같은 것을 잊었다.
 *   ⇒ 형태 지식을 **기계가 든다.** 이 파일은 그 기계가 실제로 무는지 본다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  artboardShape, shapes, textNodes, needleFor, shapeViolations, SPLIT_FONT_PX, OTHER_CONSUMERS,
  CONSUMER_STATUS,
} from './artboard-shape.mjs';
import { needleHygiene } from './request-probe.mjs';
// ★S9 가 **선언만이 아니라 도구도** 보게 하려고 들여온다(선언 부패를 등재 문장으로 못 막는다).
import { joinedLabels } from './comp-coverage-matrix.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const LIVE_PATH = join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html');
const MISSING = !existsSync(LIVE_PATH) && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가';
const live = () => readFileSync(LIVE_PATH, 'utf8');

test('S1 ★원래 결함 — `14g` 는 두 줄로 나눠 그린다(컴프에서 파생한다)', { skip: MISSING }, () => {
  const g = artboardShape(live(), '14g');
  assert.equal(g.splits, true, '낭독 모드를 「쪼개는 장」으로 못 보면 니들이 또 틀린다');
  assert.ok(g.maxFont >= SPLIT_FONT_PX, `14g 최대 글자 ${g.maxFont}px`);
  assert.ok(g.nodes.includes('불 기운이') && g.nodes.includes('몰려 있어요'),
    '두 조각이 실제로 별개 노드여야 이 판정이 성립한다');
  assert.equal(g.nodes.includes('불 기운이 몰려 있어요'), false, '붙은 형태는 이 장에 없다');
});

test('S2 ★대조군 — 카드면은 한 줄이다(오탐 0)', { skip: MISSING }, () => {
  const c = artboardShape(live(), '14c');
  assert.equal(c.splits, false, `14c 최대 글자 ${c.maxFont}px — 쪼개는 장으로 잡히면 목록이 부푼다`);
  assert.ok(c.nodes.includes('불 기운이 몰려 있어요'), '카드면은 한 노드로 그린다');
});

test('S3 ★임계값은 관측이지 법이 아니다 — 실측 분포를 든다', { skip: MISSING }, () => {
  /* ★지금 컴프에서 46(낭독) ↔ 24(카드면)로 갈리고 그 사이를 잡았다.
   *   ⚠️ **새 크기가 오면 이 수를 다시 재야 한다** — 그 사실을 여기서 든다. */
  const all = shapes(live());
  const split = all.filter((s) => s.splits);
  assert.ok(split.length > 0, '쪼개는 장이 0 이면 판정기가 죽은 것이다');
  assert.ok(split.length < all.length / 2, `쪼개는 장 ${split.length}/${all.length} — 절반을 넘으면 문턱을 의심해라`);
  // 문턱 바로 아래·위에 실제 값이 있어야 「그 사이를 잡았다」가 참이다.
  assert.ok(all.some((s) => s.maxFont >= SPLIT_FONT_PX), '문턱 위 실측이 없다');
  assert.ok(all.some((s) => s.maxFont > 0 && s.maxFont < SPLIT_FONT_PX), '문턱 아래 실측이 없다');
});

test('S4 ★★사람이 기억하지 않게 — 문장을 주면 그 장의 형태로 돌려준다', { skip: MISSING }, () => {
  const L = live();
  assert.deepEqual(needleFor(L, '14g', '불 기운이 몰려 있어요'), ['불 기운이', '몰려 있어요'],
    '쪼개는 장에는 조각을 돌려줘야 한다');
  assert.deepEqual(needleFor(L, '14c', '불 기운이 몰려 있어요'), ['불 기운이 몰려 있어요'],
    '한 줄 장에는 그대로 돌려준다');
  // ★없으면 지어내지 않는다 — `null` 자체가 신호다.
  assert.equal(needleFor(L, '14g', '이 문장은 컴프에 없다 zz9'), null);
});

test('S5 ★★뮤테이션 — 형태를 어긴 니들이 등록 시점에 잡힌다(조건 1ⓒ)', { skip: MISSING }, () => {
  const L = live();
  // `0089` 가 실제로 쓴 그 형태 — 붙인 문장을 `14g` 니들로.
  const [v] = shapeViolations(L, [{ art: '14g', needle: '불 기운이 몰려 있어요' }]);
  assert.ok(v, '★이걸 못 잡으면 `0089` 의 결함이 그대로 되풀이된다');
  assert.deepEqual(v.suggest, ['불 기운이', '몰려 있어요'], '쓸 형태를 같이 줘야 사람이 안 헤맨다');
  assert.match(v.why, /나눠 그린다/);
  // 반대 방향 — 옳은 형태는 안 잡힌다(오탐 0).
  assert.deepEqual(shapeViolations(L, [{ art: '14g', needle: '불 기운이' }]), []);
  assert.deepEqual(shapeViolations(L, [{ art: '14c', needle: '불 기운이 몰려 있어요' }]), []);
});

test('S6 ★위생 규율에 한 줄로 들어갔다 — 그리고 현행 니들은 0 위반', { skip: MISSING }, () => {
  const h = needleHygiene(undefined, live());
  assert.equal(h.rules, 7, '규율 수가 안 늘면 ⑨ 가 안 걸린 것이다');
  const shapeProblems = (h.problems || []).filter((p) => /장 형태를 어긴/.test(p));
  assert.deepEqual(shapeProblems, [], '현행 니들 중 형태를 어긴 것');
});

test('S7 ★같은 지식이 필요한 다른 자리를 등재했다(조건 1ⓓ)', () => {
  assert.ok(OTHER_CONSUMERS.length >= 3);
  for (const c of OTHER_CONSUMERS) {
    // ★어휘는 **정본에서 가져온다**(손으로 베낀 목록이 새 상태에서 썩었다 — 이 회차 세 번째다).
    assert.ok(CONSUMER_STATUS.includes(c.status), `${c.at}: 알 수 없는 상태 ${c.status}`);
    assert.ok(c.needs && c.why.length > 25, `${c.at}: 사유가 없다`);
  }
  /* ★★`0092` 조건 3 — 셋을 **읽어서** 답했다. `comp-block-coverage` 는 **이미 알고 있었고**,
   *   `comp-coverage-matrix` 는 **안 쓴다 → 덜 센다**(실측 15건). ⇒ 「미확인」이 하나도 안 남았다.
   *   ⚠️ 그러니 여기서는 **「미확인이 있어야 한다」를 요구하지 않는다** — 요구하면
   *   ★**확인을 끝낸 것에 벌을 주는 검사**가 된다. 대신 **상태 어휘를 다 아는지**만 문다. */
  const kinds = new Set(OTHER_CONSUMERS.map((c) => c.status));
  assert.ok(kinds.size >= 2, '전부 같은 상태면 이 등재가 판정을 안 하고 있는 것이다');
});

/**
 * S9 — **눈먼 자리를 닫았다**(2026-08-26 · 지시 `0094` 조건 2).
 *
 * ★★**옛 판은 등재 문장만 봤다.** 그래서 도구를 실제로 고친 뒤에도 **초록인 채로 남았다** —
 *   상위 조항(관측 대상이 대상보다 좁으면 통과가 아무것도 보장하지 않는다)의 **작은 실물**이다.
 * ⇒ 이제 **문장과 도구를 같이** 본다. 선언만 고치고 도구를 안 고치면(또는 그 반대면) 여기서 터진다.
 */
test('S9 ★★커버리지 축의 눈먼 자리 — 선언과 도구를 **같이** 본다', () => {
  const c = OTHER_CONSUMERS.find((x) => /comp-coverage-matrix/.test(x.at));
  assert.ok(c, '커버리지 축을 등재하지 않았다');
  assert.match(c.status, /쓴다/, '고쳤으면 등재도 그렇게 말해야 한다');
  assert.match(c.why, /인접 노드 창/, '무엇으로 고쳤는지가 문장에 있어야 한다');
  assert.match(c.why, /상한/, '★넓힌 뒤에도 **못 보는 것**을 적어야 「전부 본다」로 안 읽힌다');
  // ★★그리고 **도구가 실제로 그렇게 하는지** 본다 — 선언만 고치면 여기서 터진다.
  const html = '<div><span>부를 이름</span><span>(선택)</span></div>';
  const values = new Set(['부를 이름 (선택)']);
  assert.deepEqual(joinedLabels(html, values).joined, ['부를 이름 (선택)']);
  // 대조군 — 창을 1 로 좁히면(= 옛 동작) 아무것도 안 나온다.
  assert.deepEqual(joinedLabels(html, values, 1).joined, []);
});

test('S8 텍스트 노드 추출이 살아 있다 — 0 이면 모든 판정이 공허하다', { skip: MISSING }, () => {
  const n = textNodes(live(), '14g');
  assert.ok(n.length >= 5, `14g 노드 ${n.length}`);
  /* ★**없는 장은 빈 배열이 아니라 예외다** — `extractArtboard` 가 던진다(「모르면 터진다」 규율).
   *   ⚠️ 나는 처음에 **빈 배열을 기대**했다 — 그러면 「그 장에 아무것도 없다」와
   *   「그런 장이 없다」가 **같은 0** 이 된다(이 리포지터리가 반복해 만난 그 형태).
   *   ⇒ 던지는 것이 옳고, **그 사실을 여기서 든다.** */
  assert.throws(() => textNodes(live(), '없는아트보드zz9'), /없음/,
    '없는 장이 빈 배열로 오면 「없다」와 「비었다」가 같은 0 이 된다');
});
