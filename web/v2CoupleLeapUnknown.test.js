/**
 * v2 궁합 × 윤달 「몰라요」 ∧ 두 후보인 나 — **평달로 조용히 채우지 않는다** 잠금(판정 `0362 §9-3` L4 · 03장 §1 :24 · :38 · 11장 §2-b).
 *
 * 앞 판: 화면이 `me = {birth, hour}` 로 후보 · 달력 칸을 버려 평달 후보 하나의 양력 결과가 **노트 없이** 섰다(D0 ⓐ-5).
 *
 * 자(화면 draw 가 부르는 바로 그 함수 `judgeCouple` 을 노드에서 잰다 · DOM 0):
 *   CL1 ★두 후보인 나 × 상대 3 × 면 4 — ① 노트 `v2steps.coupleNullMe` ② `relation.directional.bToA` null
 *       ③ 선 걸음 0(평달 후보만의 걸음 글자가 안 선다) · 던짐 0.
 *       대조: 같은 자리에 평달 후보 양력 한 벌을 넣으면 노트가 안 서고 걸음이 선다(자가 실제로 무는지).
 *   CL2 ★양력 나 · 윤달 확정(예 · 아니요) 나 — `judgeCouple` = 앞 판 식 `judgePair({birth, hour}, …)` 바이트 동일.
 *   CL3 ★덱 시드 무접촉 — 카드는 `pickTwo(person.birth, …)`(저장 양력 = 평달 · 사람 id) 그대로라 두 판의 타로 트레이스가 같다.
 *   CL4 ★배선 — 화면 파일의 코드 줄(주석 뺀)에서 `judgeCouple(` 부르는 줄 = 1(draw) · `judgePair(` 부르는 줄 = 1(judgeCouple 안).
 *
 * ⚠️★**이 자가 못 보는 것**: DOM(renderSteps · 노트 줄의 실제 렌더) · 959 쌍 전수(원자료 `_workspace/0362/L4/` sweep) ·
 *   시 있는 판 · vi · 다른 날.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { judgePair } from '../engine/judge.js';
import { lunarToSolar } from '../engine/lunar.js';
import { LUNAR_TABLE } from '../locale/kr/lunarTable.js';
import { judgeInputOf } from './lunarJudgeInput.js';
import {
  judgeCouple, coupleNullNote, coupleStepTexts, cardTexts, pickTwo, SPREAD, COUPLE_NULL_KEY,
} from './screens/v2-couple-steps.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
const TAROT = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/tarot.json'), 'utf8'));
const WHEN = '2026-10-15';
const J = (x) => JSON.stringify(x);
const PARTNERS = [{ birth: '1990-05-15' }, { birth: '1985-12-24', hour: 10 }, { birth: '2000-01-01' }];
const FACES = [null, 'friend', 'lover', 'work'];

/* 음력 1941-06-01 — 윤달 몰라요 = 두 후보(표에 묻는다). 나 = v2PersonOf 꼴(judgeInputOf + cal). */
const LUNAR = '1941-06-01';
const both = lunarToSolar(LUNAR_TABLE, { y: 1941, m: 6, d: 1, leap: null });
const personOf = (leap, birth, hour) => {
  const cal = { cal: 'lunar', lunar: LUNAR, leap };
  return { ...judgeInputOf({ birth, hour, cal }, LUNAR_TABLE), cal };
};
const ME_UNKNOWN = personOf(null, both.dates[0], undefined);

const draw = (person, them, face) => {
  const tarot = { spread: SPREAD, picks: pickTwo(person.birth, them.birth, WHEN), face };
  const paired = judgeCouple(person, them, WHEN, { tarot });
  const myBand = paired.a.today.favor ? paired.a.today.favor.band : null;
  return { paired, note: coupleNullNote(paired), steps: coupleStepTexts(PACK, paired.relation, cardTexts(PACK, TAROT, paired.tarot), myBand, face) };
};

test('CL0 fixture — 두 후보인 나(birthCandidates 둘 · birth = 평달 후보)', () => {
  assert.equal(both.dates.length, 2);
  assert.deepEqual(ME_UNKNOWN.birthCandidates, both.dates);
  assert.equal(ME_UNKNOWN.birth, both.dates[0]);
});

test('CL1 ★두 후보인 나 — 노트 coupleNullMe · bToA null · 선 걸음 0 (상대 3 × 면 4)', () => {
  let n = 0;
  for (const them of PARTNERS) for (const face of FACES) {
    const { paired, note, steps } = draw(ME_UNKNOWN, them, face);
    assert.equal(note && note.key, COUPLE_NULL_KEY.me, `노트가 안 섰다 — ${J(them)} ${face}`);
    assert.equal(paired.relation.directional.bToA, null, '★나 쪽 일주(평달 후보)를 읽는 방향이 섰다');
    assert.equal(paired.relation.natal.bToA, null, '★나 쪽 원국(평달 후보)을 세는 방향이 섰다');
    assert.deepEqual(steps, [], '★평달 후보만의 걸음이 섰다');
    n += 1;
  }
  assert.equal(n, PARTNERS.length * FACES.length);
  // 대조 — 평달 후보 양력 한 벌(앞 판이 실제로 넘기던 꼴)이면 노트가 없고 걸음이 선다
  const ctl = draw({ birth: both.dates[0] }, PARTNERS[0], null);
  assert.equal(ctl.note, null, '대조가 무너졌다 — 평달 후보 한 벌도 노트를 낸다');
  assert.ok(ctl.steps.length > 0, '대조가 무너졌다 — 평달 후보 한 벌도 걸음 0');
});

test('CL2 ★양력 나 · 윤달 확정 나 — judgeCouple = judgePair({birth, hour}) 바이트 동일', () => {
  const people = [
    { birth: '1990-05-12' }, { birth: '1990-05-12', hour: 10 },
    personOf(false, both.dates[0], undefined), personOf(true, both.dates[1], undefined), personOf(true, both.dates[1], 7),
  ];
  for (const person of people) for (const them of PARTNERS) for (const face of FACES) {
    const tarot = { spread: SPREAD, picks: pickTwo(person.birth, them.birth, WHEN), face };
    const want = judgePair({ birth: person.birth, hour: person.hour }, them, WHEN, null, { tarot });
    assert.equal(J(judgeCouple(person, them, WHEN, { tarot })), J(want), `바이트가 달라졌다 — ${J(person)} ${J(them)} ${face}`);
  }
});

test('CL3 ★덱 시드 무접촉 — 카드는 저장 양력(평달) 시드 그대로', () => {
  const picks = pickTwo(ME_UNKNOWN.birth, PARTNERS[0].birth, WHEN);
  assert.deepEqual(picks, pickTwo(both.dates[0], PARTNERS[0].birth, WHEN));
  const a = draw(ME_UNKNOWN, PARTNERS[0], 'lover').paired.tarot;
  const b = draw({ birth: both.dates[0] }, PARTNERS[0], 'lover').paired.tarot;
  assert.equal(J(a), J(b), '★타로 트레이스(덱 · 자리 · 뜻 키)가 움직였다');
});

test('CL4 ★배선 — draw 는 judgeCouple 을 부르고, judgePair 는 judgeCouple 안 한 자리', () => {
  const src = readFileSync(join(ROOT, 'web/screens/v2-couple-steps.js'), 'utf8');
  const code = src.split('\n').filter((l) => {
    const s = l.trim();
    return !(s.startsWith('*') || s.startsWith('/*') || s.startsWith('//'));
  });
  const calls = (name) => code.filter((l) => l.includes(`${name}(`) && !l.includes(`function ${name}(`) && !l.trim().startsWith('import'));
  assert.equal(calls('judgeCouple').length, 1, `judgeCouple 부르는 줄 ${calls('judgeCouple').length}`);
  assert.ok(calls('judgeCouple')[0].includes('judgeCouple(person,'), '★draw 가 나(person 통째)를 넘기지 않는다');
  assert.equal(calls('judgePair').length, 1, `judgePair 부르는 줄 ${calls('judgePair').length}`);
});
