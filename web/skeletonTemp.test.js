/**
 * `web/skeletonTemp.js` 잠금 — ★**임시가 세어지고, 목록이 허공을 안 가리킨다**(`0278` §4 · `0280` §1-ⓒ).
 *
 * ★**이 자가 막는 것**: ① 임시가 **조용히 늘거나 줄기** ② 등재가 **썩기**(가리키는 자리가 사라짐)
 *   ③ `retireWhen` **빈 칸**(그러면 임시가 영구가 된다).
 * ⚠️★**못 보는 것**: 목록에 **안 적힌** 임시 — 자가 코드를 훑어 발견하지는 못한다(손으로 유지).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { SKELETON_TEMPS, tempCountByFace, tempCount } from './skeletonTemp.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

test('K1 ★임시 수 — 늘면 알고 줄면 안다(⛔조용히 안 움직인다)', () => {
  /* ⚠️이 수는 **지금의 사실**이다. 뼈대가 서면 늘고, 정본이 오면 준다 — 그때 이 줄을 같이 고친다. */
  /* ★2 → **1**(2026-09-21 · `0282` §1-ⓐ): `skeletonDeckOrder` 가 `retireWhen` 대로 내려갔다.
     ★1 → **8**(2026-09-21 · `0282` §3): 궁합 면 뼈대가 서면서 **일곱**이 올라왔다 —
     셋은 **글자가 없어서**(`coupleChrome`·`coupleTarget`·`coupleFace`) · 넷은 **규칙이 없어서**
     (`attractBand`·`flowBand`·`coupleCards`·`coupleScore`). ⛔줄어든 게 아니라 **드러난** 것이다.
     ★8 → **12**(2026-09-21 · `0282` §3): 「그 사람」 면이 서면서 **넷**이 올라왔다 —
     ★그 면은 **09장 §1 걸음 뼈대에 아예 없다**(표의 면은 오늘·궁합·보드 셋). 그래서 한 줄만 서고
     나머지가 표지다. ⇒ **면이 얇을수록 임시가 많다**는 것이 이 수의 뜻이다.
     ★12 → **17**(2026-09-21 · `0282` §3): 리포트 면이 서면서 **다섯**이 올라왔다 —
     그중 `reportStored` 는 **성질이 아직 안 선 것**이고(리포트는 재렌더인데 저장 자리가 없다),
     `reportFinalOpen` 은 **뼈대를 세우다 발견한 것**이다(카드가 없어도 합류가 「열림」으로 선다).
     ★18 → **23**(2026-09-21 · `0282` §3): 보드 면이 서면서 **다섯**이 올라왔다 —
     ★보드는 **규칙이 가장 많이 적힌 면**이다(09장 §4 가 순위·역할·주의를 값으로 적었다) ⇒
     다섯 중 **둘만**이 글자·상호작용이고 나머지 셋은 **그 규칙이 안 덮는 가장자리**다. */
  /* ★★23 → **20**(2026-09-22 · `0284` · 장이 빈칸을 채웠다): ★**내려간 여섯 · 올라온 셋**이다.
       내림 — `attractBand`·`flowBand`(09장 §2-a 규약 5 꼬리) · `coupleCards`(08장 `pair-2` 시드) ·
              `curiousSignal0`·`curiousSteps`(★「그 사람」은 **면이 아니라 궁합의 경로**였다 · §1-ⓑ) ·
              `reportFinalOpen`(09장 §2-d: 카드 없으면 **섹션째 없다**).
              그리고 `boardRules` 의 **둘째 가장자리**가 규칙이 됐다(§4 꼬리 · 등재는 하나로 남는다).
       올림 — `pendulumFrame`·`crystalFrame`(★감독이 **캡처를 보고** 잡았다 · ⛔코드 잘못 아님) ·
              `couplePicksStore`(카드 저장 키에 **쌍이 안 들어간다**).
     ★그리고 `curious` **면이 사라졌다** — 그 둘은 `couple` 의 경로로 옮겨갔다. */
  /* ★20 → **21**(같은 회차 · `0284` §3): 문 하나(`#/v2`)가 서면서 `doorLabels` 가 올라왔다 —
     ★**팩에 면 이름 글자가 없어서**(실측 12칸 전부 다른 것) 라우트 이름을 표지로 세웠다. */
  /* ★21 → **20**(2026-09-22 · `0286` §1-ⓑ): `reportFills` 가 내려갔다 —
     04장이 **간지 표기**를 박아서 리포트 빈 값이 **4 → 0** 이 됐다(오행 글자는 i18n 에 이미 있었다). */
  /* ★★20 → **17**(2026-09-22 · `0286` §1): 장이 셋을 더 채웠다 ⇒ **넷이 내려갔다** —
       `couplePicksStore`(10장 §3 궁합 키에 쌍) · `coupleScore`(09장 §2 48행 = A 의 favor) ·
       `boardRules`(09장 §4 후보 0 문구) · `reportFills`(04장 간지 표기 · §1-ⓑ).
     ★감독 예상이 **17** 이었고 같다. */
  /* ★★17 → **16**(2026-09-23 · `0290` §2-①): `reportStored` 가 **적어 둔 조건 그대로** 내려갔다 —
     15장 §0 의 저장(트레이스 핀)이 섰고 `{r_pin}` 두 갈래가 실제로 갈린다. ⛔면이 줄지는 않았다.
     ★★★16 → **5**(2026-09-23 · `0293` · 7판 7a~7h 도장): **글자가 왔다** ⇒ 열하나가 한꺼번에 내려갔다.
       today 셋(`signalLabel`·`pendulumFrame`·`crystalFrame`) · couple 다섯(면 셋 + 경로 둘) ·
       report 하나(`reportChrome` — 머리는 `{r_head}` 였다) · board 둘(`boardTarget`·`boardNames`).
     ★**남은 다섯은 「글자가 없는 것」이 아니다**: 문(입구 컴프 0) · 리포트 미지 셋·빈 섹션(규칙 몫) ·
       보드 제목·시작(7판에 그 칸 없음) · 렌즈 밴드(어느 값인지 장에 없음). ⇒ ⛔컴프에 없는 칸은 **남긴다**. */
  /* ★★★5 → **2**(2026-09-23 · `0295` §2 + 판정정정): 셋이 내려갔다 —
       `boardChrome`(09장 §2-e 머리 글자 「오늘의 사이」·「사이 보기」) ·
       `boardLensBand`(§2-e 가 **어느 값에서** 밴드를 집는지 적었다) ·
       `reportEmpty`(⚠️**약속대로가 아니라 규칙 위반이라** — 09장 §2-d 는 처음부터 「섹션째 없다」였다).
     ★**남은 둘은 성질이 다르다**: `doorLabels` = 입구 컴프 0(감독이 그리면 내려간다) ·
       `reportPrecision` = 09장이 미지 다섯을 **트레이스 필드로** 안 적었다(규칙 몫).
     ⇒ ★**감독 예상(`0295 §4`)이 「5 → 2」였고 같다.** */
  assert.equal(tempCount(), 2, `★임시 수가 ${tempCount()} — 목록과 이 줄을 같이 고쳐라`);
  assert.deepEqual([...tempCountByFace().entries()], [['door', 1], ['report', 1]]);
  /* ★★**보드 면도 임시가 0 이 됐다** — 남은 둘은 문과 리포트뿐이다. */
  assert.equal(tempCountByFace().has('board'), false, '★보드 면에 임시가 남았다');
  /* ★★**today·couple 면에 임시가 0 이다** — 그 면들은 글자가 다 왔다(7판 7b~7f). */
  for (const face of ['today', 'couple']) {
    assert.equal(tempCountByFace().has(face), false, `★${face} 면에 임시가 남았다 — 7판이 덮은 칸이다`);
  }
  /* ⛔「그 사람」은 면이 아니다(`0284` §1-ⓑ) — 면으로 다시 세면 여기가 운다. */
  assert.equal(tempCountByFace().has('curious'), false,
    '★`curious` 가 면으로 돌아왔다 — 09장 §2-b 는 그것을 **궁합의 경로**로 적었다');
});

test('K2 ★등재가 허공을 안 가리킨다 — 자리가 실재하고 글자가 그 안에 있다', () => {
  for (const t of SKELETON_TEMPS) {
    const p = join(ROOT, t.where.split(' ')[0]);
    assert.ok(existsSync(p), `★${t.id}: 자리가 없다 — ${t.where}`);
    const src = readFileSync(p, 'utf8');
    /* `id` 가 그 파일 안에 글자로 있어야 「그 자리」가 맞다(썩은 등재 방지). */
    assert.ok(src.includes(t.id), `★${t.id}: 그 자리에 그 이름이 없다 — 등재가 썩었다`);
  }
});

test('K3 ★★`retireWhen` 이 비면 임시가 영구가 된다', () => {
  for (const t of SKELETON_TEMPS) {
    assert.ok(t.retireWhen && t.retireWhen.length > 15, `★${t.id}: 언제 내리는지가 없다`);
    assert.ok(t.why && t.why.length > 20, `★${t.id}: 왜 임시인지가 없다`);
    assert.ok(t.face && t.where && t.what, `★${t.id}: 면·자리·무엇 중 빈 칸이 있다`);
  }
  const ids = SKELETON_TEMPS.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length, '★같은 임시가 두 번 등재됐다');
});

test('K4 ⛔면제가 아니다 — 자의 WARN 을 끄지 않는다(0280 §1-ⓒ)', () => {
  /* ★`signalLabel` 은 `L7` 이 **계속 물어야** 한다. 이 목록은 **세는 것**이지 **끄는 것**이 아니다.
     ⇒ `golden-lint` 의 면제 목록에 이 id 가 들어가면 그건 규율 위반이다. */
  const lint = readFileSync(join(ROOT, '.claude/skills/lumi-qa/golden-lint.mjs'), 'utf8');
  for (const t of SKELETON_TEMPS) {
    assert.equal(lint.includes(`v2steps.${t.id}`), false,
      `★${t.id} 가 golden-lint 면제에 들어갔다 — 임시는 세는 것이지 끄는 것이 아니다`);
  }
});
