/**
 * 궁합 걸음 ③ 흐름의 「오늘」 잠금 — ★07장 §4-1-3(2026-10-02 · 판정 `0334 §2-1` · §3 C1ⓑ).
 *
 *   앞 판: 흐름 밴드 = `directional.bToA.band` 직독 ⇒ 같은 두 사람의 궁합 면은 카드 줄 말고는 **날마다 같았다**
 *   (09장 34 행 미배선 등재). 이제 흐름 밴드 = 엔진 `relation.flowStep.to`(bToA 를 두 사람의 오늘 합으로 한 단 옮김).
 *
 *   W1 ★★`coupleStepTexts` 의 흐름 줄(밴드 · `{flow_couple}` 본문 · `{interp}`)이 **장 글자대로 다시 잰 밴드**와 같다 —
 *      대조군은 화면도 엔진 필드도 안 거친다(차례·단계·문턱을 이 파일이 적는다) · 팩은 디스크 바이트.
 *   W2 ★★같은 두 사람 · 30 일 — 흐름 본문의 서로 다른 값 = 재계산 밴드 수(갈린 쌍 3/4 · 끝 단에 막힌 1 쌍은 까닭을 단언) · 나머지 걸음(①②④)은 30 일 내내 **같다**
 *      (그 걸음들의 여는 층은 날짜를 안 본다 — 흐름만 움직였다는 증거).
 *   W3 화면 소스가 흐름 밴드를 bToA 에서 직접 고르지 않는다(주석 걷고 식으로 본다 · 판단은 엔진에).
 *
 * ⚠️★**이 자가 못 보는 것**: 실브라우저 DOM(그건 `_workspace/0334/c1b/` 실렌더 하네스가 날짜별로 쟀다 · 날짜를
 *   바꿔 여는 실렌더 시험은 상주시키지 않았다 — 무겁다) · 카드 줄(③ 타로 · 무변경) · 보드 · vi.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { judgePair } from '../engine/judge.js';
import { coupleStepTexts } from './screens/v2-couple-steps.js';
import { FLOW_COUPLE_BY_BAND, COUPLE_INTERP } from './v2CoupleKeys.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
/** ⛔로더를 안 거친다 — 디스크 바이트가 대조군이다. */
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
const SCREEN = readFileSync(join(ROOT, 'web/screens/v2-couple-steps.js'), 'utf8');

/* ── 대조기(장 글자 · 엔진 코드를 안 빌린다) ── */
const ORDER = ['hard', 'caution', 'neutral', 'smooth', 'good'];
const STAGE = { hard: -2, caution: -1, neutral: 0, smooth: 1, good: 2 };
function flowBand(relation) {
  const d = relation.directional.bToA;
  if (!d) return null;
  let s = 0;
  if (relation.current.a) s += STAGE[relation.current.a.band];
  if (relation.current.b) s += STAGE[relation.current.b.band];
  const i = ORDER.indexOf(d.band) + (s >= 2 ? 1 : s <= -2 ? -1 : 0);
  return ORDER[Math.min(4, Math.max(0, i))];
}

const PAIRS = Object.freeze([
  { me: { birth: '1990-05-17', hour: 10 }, them: { birth: '1985-12-24' } },
  { me: { birth: '1990-05-17', hour: 10 }, them: { birth: '1960-01-22' } },
  { me: { birth: '1970-01-14', hour: 10 }, them: { birth: '1960-04-20' } },
  { me: { birth: '1984-05-12', hour: 21 }, them: { birth: '1992-12-31', hour: 7 } },
]);
const DAY = 86400000;
const DAYS = Array.from({ length: 30 }, (_, i) => new Date(Date.parse('2026-08-05T00:00:00Z') + i * DAY).toISOString().slice(0, 10));

test('W1 ★★흐름 줄 = 장 글자대로 다시 잰 밴드의 팩 글자(본문 · 풀이) — 4 쌍 × 30 일', (t) => {
  let rows3 = 0;
  for (const p of PAIRS) for (const when of DAYS) {
    const { relation } = judgePair(p.me, p.them, when, null);
    const want = flowBand(relation);
    const flow = coupleStepTexts(PACK, relation).find((r) => r.step === 'flow');
    if (!want) { assert.equal(flow, undefined, `${when}: bToA 없는데 흐름이 섰다`); continue; }
    assert.equal(flow.band, want, `${p.me.birth}x${p.them.birth}@${when}`);
    assert.equal(flow.body, PACK[FLOW_COUPLE_BY_BAND[want]]);
    assert.equal(flow.interp, PACK[COUPLE_INTERP.flow[want]]);
    rows3 += 1;
  }
  t.diagnostic(`W1 흐름 줄 ${rows3} / ${PAIRS.length * DAYS.length}`);
  assert.equal(rows3, PAIRS.length * DAYS.length, '★표본에 흐름이 안 서는 판이 있다 — 표본을 바꿔라');
});

test('W2 ★★같은 두 사람 30 일 — 흐름 본문은 갈리고 ①②④ 는 30 일 내내 같다', (t) => {
  let pairsVaried = 0;
  for (const p of PAIRS) {
    const flowBodies = new Set();
    const others = new Set();
    for (const when of DAYS) {
      const rows = coupleStepTexts(PACK, judgePair(p.me, p.them, when, null).relation);
      flowBodies.add(rows.find((r) => r.step === 'flow').body);
      others.add(JSON.stringify(rows.filter((r) => r.step !== 'flow')));
    }
    /* 대조군 — 장 글자대로 다시 잰 밴드로 같은 30 일의 「서로 다른 값」을 센다(화면 값과 수가 같아야 한다). */
    const wantBands = new Set(DAYS.map((when) => flowBand(judgePair(p.me, p.them, when, null).relation)));
    t.diagnostic(`W2 ${p.me.birth}x${p.them.birth}: 흐름 본문 서로 다른 값 ${flowBodies.size}(재계산 밴드 ${wantBands.size}) · 나머지 걸음 서로 다른 값 ${others.size}`);
    assert.equal(others.size, 1, `★${p.me.birth}x${p.them.birth}: 흐름 밖 걸음이 날짜로 움직였다`);
    assert.equal(flowBodies.size, wantBands.size, `★${p.me.birth}x${p.them.birth}: 흐름 본문 수 ≠ 재계산 밴드 수`);
    if (flowBodies.size > 1) pairsVaried += 1;
  }
  /* 0334 §9-2: 창 안에서 바뀐 조합 92.76%(60 일 · 3,228/3,480) — 7% 남짓은 **끝 단에 막혀** 안 바뀐다.
     이 표본의 셋째 쌍(bToA = hard)이 그 꼴이다: 30 일 동안 오늘 합이 +2 에 한 번도 안 닿아 위로 못 가고
     아래로는 끝이라 멈춘다. ⇒ 3/4 를 **값으로** 잠그고, 안 바뀐 쌍은 그 까닭을 따로 단언한다. */
  assert.equal(pairsVaried, 3, `★30 일 동안 흐름이 갈린 쌍 ${pairsVaried}/${PAIRS.length} — 3 이어야 한다`);
  const stuck = PAIRS[2];
  for (const when of DAYS) {
    const { relation } = judgePair(stuck.me, stuck.them, when, null);
    assert.equal(relation.directional.bToA.band, 'hard');
    assert.equal(flowBand(relation), 'hard', `${when}: 막힌 쌍이 움직였다`);
  }
});

test('W3 화면은 흐름 밴드를 bToA 에서 직접 고르지 않는다 — relation.flowStep 을 읽는다', () => {
  const code = SCREEN.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  assert.equal(/bandOf\(\s*relation\.directional\.bToA/.test(code), false, '★흐름 밴드를 화면이 bToA 에서 고른다');
  assert.equal(/relation\.flowStep/.test(code), true, '★화면이 relation.flowStep 을 안 읽는다');
});
