/**
 * 공유 카드 문장 풀의 **자리표시 0** 잠금 — 판정 `0340 §3 D0-3` · `0338 §9-3` 지금 3.
 *
 * 왜 필요한가: `web/v2Share.js`(D0-2)는 사람 객체를 받을 손이 없다 — 그러나 **문장 안**에 사람 이름이 들어가는지는
 *   팩이 정한다. 풀 셀에 `{name}` 같은 자리표시가 생기면 공유 카드가 호출부의 채움 단계에서 상대 이름을 품을 수 있다.
 *   이 잠금은 공유 카드로 나가는 두 풀 — 오늘 `{final}` · 궁합 `{story}` — 의 셀에 `{` `}` 가 **0** 임을 지금 값으로 단언한다.
 *
 * 풀의 정의(구현을 베끼지 않는다 — 손으로 적은 기대값 + 디스크):
 *   · `{final}` = 팩 `step.final.<n>` 전부(디스크에서 모은다) = 14 칸.
 *   · `{story}` = `step.attract-tension-flow_couple-understand-story.20 … .24`(밴드 5 · 손으로 적음) = 5 칸.
 *   두 풀의 키가 `web/v2StepKeys.js`·`web/v2CoupleKeys.js` 의 지도와 같은 집합인지도 맞대어 본다(지도가 딴 칸을 집으면 운다).
 *
 * ⚠️★**이 잠금이 안 보는 것**(상위 조항 — 관측 대상이 좁다):
 *   · 풀 **밖**의 셀(진행 글자 · 풀이 `{interp}` 등) — 공유 카드에 안 실린다.
 *   · 호출부가 **런타임에** 문장에 덧붙이는 글자(D4 에서 배선이 생기면 그때 별도 잠금).
 *   · 자리표시가 아닌 **고유명사 평문**(예: 팩 셀에 사람 이름을 그냥 적은 경우)은 못 거른다.
 *   · `content/vi/_v2/` 는 지금 **없다** — 생기면 **자리표시 축만** vi 를 읽는다(아래 VI 시험이 있으면 읽고, 없으면 「없음」을 출력한다). 셀 수·지도 단언은 vi 팩 커밋에서 건다(0344 §3 L5).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { FINAL_BY_AGREE_BAND } from '../web/v2StepKeys.js';
import { STORY_BY_BAND } from '../web/v2CoupleKeys.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const STORY_FAMILY = 'step.attract-tension-flow_couple-understand-story';

/** 손으로 적은 기대값 — 셀 수가 바뀌면 이 숫자와 이유를 함께 고친다. */
const EXPECT_FINAL = 14;
const EXPECT_STORY = 5;

const FINAL_KEY_RE = /^step\.final\.\d+$/;
const finalKeys = (pack) => Object.keys(pack).filter((k) => FINAL_KEY_RE.test(k)).sort();
const storyKeys = () => [20, 21, 22, 23, 24].map((n) => `${STORY_FAMILY}.${n}`);

function readPack(locale) {
  const p = join(ROOT, 'content', locale, '_v2', 'step.json');
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null;
}

/** 풀의 위반 셀 목록 — 비어 있어야 한다(없는 칸 · 문자열 아님 · 중괄호 포함). */
function violations(pack, keys) {
  const out = [];
  for (const k of keys) {
    const v = pack[k];
    if (typeof v !== 'string' || v.length === 0) out.push(`${k}: 셀이 없거나 문자열이 아니다`);
    else if (/[{}]/.test(v)) out.push(`${k}: 자리표시/중괄호 — ${v.slice(0, 40)}`);
  }
  return out;
}

const KO = readPack('ko');
assert.ok(KO, 'content/ko/_v2/step.json 이 있어야 한다');

test(`P1 ko {final} 풀 — 셀 수 ${EXPECT_FINAL} (디스크에서 모은 step.final.*)`, () => {
  const keys = finalKeys(KO);
  console.log(`# ko {final} 셀 수 = ${keys.length}`);
  assert.equal(keys.length, EXPECT_FINAL);
});

test(`P2 ko {story} 풀 — 셀 수 ${EXPECT_STORY} (…story.20~24)`, () => {
  const keys = storyKeys();
  console.log(`# ko {story} 셀 수 = ${keys.length} · 팩에 실제로 있는 칸 = ${keys.filter((k) => k in KO).length}`);
  assert.equal(keys.length, EXPECT_STORY);
  assert.equal(keys.filter((k) => k in KO).length, EXPECT_STORY);
});

test('P3 ko {final} 풀 — 자리표시 0', () => {
  const v = violations(KO, finalKeys(KO));
  console.log(`# ko {final} 위반 = ${v.length}`);
  assert.deepEqual(v, []);
});

test('P4 ko {story} 풀 — 자리표시 0', () => {
  const v = violations(KO, storyKeys());
  console.log(`# ko {story} 위반 = ${v.length}`);
  assert.deepEqual(v, []);
});

test('P5 풀의 키 집합 = 화면 지도가 집는 키 집합 (지도가 딴 칸을 집으면 운다)', () => {
  const mapFinal = new Set();
  for (const byBand of Object.values(FINAL_BY_AGREE_BAND)) for (const k of Object.values(byBand)) mapFinal.add(k);
  assert.deepEqual([...mapFinal].sort(), finalKeys(KO), '{final} 지도 ↔ 디스크 step.final.*');
  assert.deepEqual(Object.values(STORY_BY_BAND).sort(), storyKeys().sort(), '{story} 지도 ↔ 손으로 적은 20~24');
});

test('P6 vi _v2 팩 — 있으면 같은 풀의 자리표시 0 (없으면 「없음」을 출력)', () => {
  const vi = readPack('vi');
  if (!vi) {
    console.log('# vi _v2/step.json = 없음 (이 시험은 읽을 것이 없다 — 팩이 생기면 같은 단언이 읽는다)');
    return;
  }
  const keys = [...finalKeys(vi), ...storyKeys().filter((k) => k in vi)];
  const v = violations(vi, keys);
  console.log(`# vi 풀 셀 수 = ${keys.length} · 위반 = ${v.length}`);
  assert.deepEqual(v, []);
});
