/**
 * 미러 텍스트 축 **뮤테이션 잠금**.
 *
 * 원래 결함을 첫 테스트로(조항) — 2026-08-06 컴프가 `태어난 시간` → `태어난 시` 로 **짧아졌는데**
 * 미러의 옛 문구가 새 문구를 **부분 문자열로 포함**해서 결손이 0으로 잡혔다.
 * `4b`·`4e` 가 통째로 안 보였고 `8b` 는 보조문 교체 덕에 겨우 1로 잡혔다(실측 결손 합 1 → 4).
 *
 * T1·T2 는 **합성 입력**이라 리포지터리 상태와 무관하다 — 미러를 재생성해도 계속 유효하다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { missingTexts, generate, svgTechniqueGap, DEFICIT_MEANS } from './comp-mirror-gen.mjs';
import { loadTokens, extractArtboard as extractFor } from './comp-mirror-diff.mjs';
import { ART_MIRROR } from './comp-block-coverage.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/** 컴프 스냅샷은 `_comp-import/` = **`.gitignore:63`** 이라 CI·타 기계에 없다.
 *  없으면 **보이게 스킵**한다(조용한 통과 아님 · 선례 `comp-mirror-diff.test.mjs:23`).
 *  ★스냅샷을 **실제로 읽는 T4·T6 에만** 건다 — 안 읽는 테스트까지 스킵하면 그게 조용한 스킵이다.
 *  실측: 2026-08-10 첫 CI push 에서 이 부재로 4건이 죽었다(`unit` 잡이 거기서 멈춰 qa-gate 미실행). */
const SKIP_NO_LIVE = !existsSync(join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html'))
  && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가';
const mirror = (inner) => `// 헤더\nexport function m() {\n  return \`${inner}\`;\n}\n`;

/** ★ 원래 결함. 부분 문자열 판정이면 `태어난 시` 가 `태어난 시간` 안에 들어 있어 통과한다. */
test('T1 짧아진 문구 — 부분 문자열 오통과를 잠근다', () => {
  const got = missingTexts('<div>태어난 시</div>', mirror('<div>태어난 시간</div>'));
  assert.deepEqual(got, ['태어난 시']);
});

test('T2 같은 문구 → 결손 0', () => {
  assert.deepEqual(missingTexts('<div>태어난 시</div>', mirror('<div>태어난 시</div>')), []);
});

/** T3 — 파일 **다른 곳**에 우연히 있는 것도 통과시키지 않는다(위치 아닌 집합 판정의 부수 효과 확인). */
/**
 * ★★**두 자가 다른 것을 잰다 — 그 사실이 출력에 있어야 한다**(2026-08-26 · 지시 `0100` 조건 3ⓑ).
 *
 * 감독이 「미러 결손」을 「제품에 없는 것」으로 **세 회차 연속**(`0095`·`0097`·`0098`) 인용했다.
 * ★**산문 주의로는 네 번째가 온다** — 그래서 문장을 **출력에 박고 여기서 잠근다.**
 * ★안 그러면 다음 사람이 그 문장을 지워도 **아무것도 안 운다**(`0095` §E `R0` 과 같은 이유).
 */
test('T7 ★★「결손」이 무엇인지 매 실행 말한다 — 지우면 여기서 터진다', () => {
  assert.ok(DEFICIT_MEANS.length >= 4, '설명이 너무 짧다');
  const all = DEFICIT_MEANS.join('\n');
  assert.match(all, /제품 렌더가 아니다/, '★이 수가 제품 렌더가 **아니라는** 말이 빠지면 또 오독한다');
  assert.match(all, /컴프 ↔ 미러/, '무엇과 무엇을 비교하는지 없다');
  assert.match(all, /comp-block-coverage/, '★제품 렌더의 **정본 자를 이름으로** 대야 갈아탈 수 있다');
  assert.match(all, /0095|0097|0098/, '★인용 오류의 이력이 없으면 다음 사람이 「왜 이 경고가 있나」를 모른다');
});

test('T8 ★두 자가 실제로 다른 대상을 읽는다 — 문장만이 아니라 코드로', () => {
  /* ★문장은 지워질 수 있고 **코드가 그 문장의 근거**다. 여기서 근거를 확인한다:
   *   `generate` 는 **미러 파일**(`prior`)을 읽고, `comp-block-coverage` 는 **제품 소스**를 읽는다. */
  const gen = readFileSync(join(ROOT, 'tools', 'comp-mirror-gen.mjs'), 'utf8');
  assert.match(gen, /missingTexts\(artHtml, prior\)/, '미러 파일과 비교하는 그 줄이 사라졌다');
  const cov = readFileSync(join(ROOT, 'tools', 'comp-block-coverage.mjs'), 'utf8');
  assert.match(cov, /productSources|renders\(/, '제품 소스를 읽는 자리가 안 보인다');
});

test('T3 주석에만 있는 문구는 렌더로 치지 않는다', () => {
  const src = `// 태어난 시\nexport function m() {\n  return \`<div>다른 것</div>\`;\n}\n`;
  assert.deepEqual(missingTexts('<div>태어난 시</div>', src), ['태어난 시']);
});

/** T4 — 회귀: 등록된 미러 전부 결손 0(컴프와 동기화 상태). 어긋나면 재생성 대상이다. */
test('T4 전 미러 결손 0 — 32개 절대수', { skip: SKIP_NO_LIVE }, () => {
  const live = readFileSync(join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html'), 'utf8');
  const tokens = loadTokens(readFileSync(join(ROOT, 'public', 'assets', 'tokens.css'), 'utf8'));
  const inv = new Map();
  for (const [name, value] of tokens) {
    const v = String(value).trim().toLowerCase();
    if (!/^#[0-9a-f]{3,8}$/.test(v)) continue;
    if (!inv.has(v)) inv.set(v, []);
    inv.get(v).push(name);
  }
  const entries = Object.entries(ART_MIRROR);
  assert.equal(entries.length, 32);
  const bad = entries.map(([art, rel]) => [art, generate(art, rel, { live, inv }).before])
    .filter(([, n]) => n > 0);
  /* ★★2026-08-22(RC13 재임포트) — **미러 결손이 0 이 아니게 됐다.** 이 축이 **제 일을 한 것**이다:
   *   「**컴프가 바뀌면 미러가 낡는다**」가 이 검사의 존재 이유고, 이번에 컴프가 바뀌었다.
   *     · `5a`(4) — 「이 방은 매운맛 카드를 씁니다」·「조금 짓궂은 질문이 섞여요…」·
   *                「좋아요, 같이 할게요」·「나는 빼 주세요」
   *     · `5b`(2) — 「매운맛 카드 — 같이 하는 중」·「언제든 나만 뺄 수 있어요」
   *   ⚠️ **미러를 다시 만들어 0 으로 만들지 않았다.** 두 장은 `구현됨(미러)` 인데
   *   **새 블록은 제품에 없다** — 미러만 갱신하면 **「구현됨」이 거짓이 되고 결손이 사라져 안 보인다.**
   *   ★**초록으로 덮는 것과 고치는 것은 다르다.** 이 회차는 **측정**이고, 채우는 것은 구현 회차다.
   *   ⇒ **아는 결손을 수로 못 박는다** — 늘거나 줄면 여기서 터진다. */
  /* ★★2026-08-26(RC16 재임포트) — `5a` 결손 **4 → 8**. 늘어난 넷은 **합류 방식 2분할 세그먼트**다:
   *   「코드로 들어가기」·「각자 자기 기기에서」·「이 기기를 돌려 쓰기」·「한자리에 같이 있어요」.
   *   ⚠️ **또 미러를 다시 만들지 않았다** — 같은 이유다(제품에 없는 블록을 미러에 넣으면
   *   「구현됨」이 거짓이 되고 결손이 사라져 안 보인다). 그리고 이번엔 **배선 자체가 금지**다
   *   (지시 0094 조건 5 — `13j` 두 방식 배선은 다음 회차). ★**측정과 구현은 다른 회차의 일이다.**
   *   ⇒ `5b`(2) 는 RC13 잔여 그대로 · `5a`(8) = RC13 매운맛 4 + RC16 세그먼트 4. */
  /* ★★2026-09-08(RC14 재임포트 · `0208`) — 결손 **셋이 늘었다**: `6f`(1) · `6h`(1) · `8c`(1).
   *   ⚠️★**앞의 둘(5a·5b)과 성격이 다르다.** 5a·5b 는 「제품에 없는 블록」이라 미러를 채우면
   *     「구현됨」이 거짓이 된다 — 그래서 **안 채운다**. 이번 셋은 반대다: **제품이 먼저 옳고**
   *     (「내 리포트」·「오늘 이 사람」·「오늘 친구 케미」는 i18n 에 이미 있다) 컴프가 이제 따라왔으며
   *     **미러만 옛 문구로 남았다** — 즉 **채우는 것이 옳고, 채우면 결손이 진짜로 0 이 된다.**
   *   ⛔그런데 이 회차는 `web/` 변경이 **0** 이다(발주 게이트) — `web/screens/*.static.js` 가 `web/` 안이다.
   *   ⇒ **초록으로 덮지 않고 수로 못 박는다.** 다음 회차에 미러 셋을 재생성하면 이 줄이 `[['5a',8],['5b',2]]`
   *     로 **줄어야** 한다(줄어야 하는 부채 · `ANCHOR_COPY_PENDING` 이 3→0 이 된 것과 같은 형태). */
  // ⚠️ **순서를 잠그지 않는다** — `ART_MIRROR` 의 나열 순서는 이 검사의 대상이 아니다(정렬해 비교).
  assert.deepEqual([...bad].sort((x, y) => (x[0] < y[0] ? -1 : 1)),
    [['5a', 8], ['5b', 2], ['6f', 1], ['6h', 1], ['8c', 1]],
    `결손이 예상과 다르다(아는 결손 = RC13 매운맛 4 + RC16 세그먼트 4 + 5b RC13 2 + RC14 카피 3): ${bad.map(([a, n]) => `${a}(${n})`).join(', ')}`);
});

/**
 * T5 — **의도된 치환 보호.** 재생성이 정식 SVG 마스코트를 컴프의 CSS div 로 되돌리는 것을 막는다.
 * 실사고: `8b` 텍스트 2줄을 고치려다 마스코트가 통째로 바뀌었고 공백 무시 diff 로 겨우 잡았다.
 */
const mirror2 = (inner) => `// 헤더
export function m() {
  return \`${inner}\`;
}
`;

test('T5 svg 기법 차이 → 재생성 보호 신호', () => {
  assert.deepEqual(svgTechniqueGap('<div>x</div>', mirror2('<svg viewBox="0 0 1 1"></svg>')), { art: 0, mirror: 1 });
  assert.equal(svgTechniqueGap('<div>x</div>', mirror2('<div>x</div>')), null);
});

/** T6 — 실제 미러 중 보호 대상 절대수. 줄면(문서화·통합) 자유, 늘면 새 치환이 생긴 것이다. */
test('T6 보호 대상 미러 5개 — 8b·8a·8e·8c·3d', { skip: SKIP_NO_LIVE }, () => {
  const live = readFileSync(join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html'), 'utf8');
  const guarded = [];
  for (const [art, rel] of Object.entries(ART_MIRROR)) {
    const gap = svgTechniqueGap(extractFor(live, art), readFileSync(join(ROOT, rel), 'utf8'));
    if (gap) guarded.push(art);
  }
  assert.deepEqual(guarded.sort(), ['3d', '8a', '8b', '8c', '8e']);
});
