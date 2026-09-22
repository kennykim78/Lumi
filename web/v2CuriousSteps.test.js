/**
 * 「그 사람」 면 뼈대 잠금 — ★**가볍게**(`0278` §4 꼬리 · 판정 `0282` §3).
 *
 * ★**대조군은 둘 다 화면 밖이다**(상수 ⑩):
 *   · 키는 **재료표**에서 다시 계산한다(⛔지도를 안 본다).
 *   · 글자는 **디스크 팩**에서 직접 읽는다(⛔로더를 안 거친다).
 *
 * ⚠️★**이 자가 못 보는 것**: 「그 사람 면이 `{signal0}` 자리를 빌려도 되는가」 — 그건 **감독 자리**다
 *   (`skeletonTemp` 의 `curiousSignal0` 에 적었고 보고의 `감독자리:` 로 올린다).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { material } from '../tools/measure/0234-step-material.mjs';
/* ★팩이 서 있는 판본(`0286-chapter-pin`) — `{signal0}` 은 안 움직였지만 **짝을 섞지 않는다**. */
import { CHAPTER09_BEFORE_0286 as PACK_CHAPTER } from '../tools/measure/0286-chapter-pin.mjs';
import { keysOf } from '../tools/measure/0214-copy-budget.mjs';
import { judgeToday } from '../engine/judge.js';
import { FAVOR_BANDS } from '../engine/yongshin.js';
import { SIGNAL0, SIGNAL0_UNCERTAIN, STRENGTH_BANDS, FAVOR_BAND_ORDER, signal0KeyOf } from './v2CuriousKeys.js';
import { curiousSignal0 } from './screens/v2-curious-steps.js';
import { SKELETON_TEMPS } from './skeletonTemp.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
const SCREEN = readFileSync(join(ROOT, 'web/screens/v2-curious-steps.js'), 'utf8');

/** 재료표에서 `{signal0}` 열여섯 줄을 **다시 계산**한다. ⛔지도를 안 본다. */
function fromMaterial() {
  const table = material(400, PACK_CHAPTER).table;
  const keys = keysOf({ md: PACK_CHAPTER }).filter((k) => k.startsWith('step.'));
  assert.equal(table.length, keys.length,
    `★재료표 ${table.length} 행 ↔ 키 ${keys.length} — 같은 장으로 편 것이 아니다`);
  return table.map((r, i) => ({ slot: String(r.slot), name: String(r.name), key: keys[i] }))
    .filter((r) => r.slot === '{signal0}');
}

test('R1 ★★`{signal0}` 열여섯 칸이 재료표와 같다 — (강약 × favor) + uncertain 하나', () => {
  const rows = fromMaterial();
  assert.equal(rows.length, 16, `★첫 신호 칸이 ${rows.length} — 09장 §2 는 16 이다`);
  for (const r of rows) {
    const [strength, favor] = r.name.split('×').map((s) => s.trim());
    const key = favor === 'null' ? SIGNAL0_UNCERTAIN : SIGNAL0[`${strength}:${favor}`];
    assert.equal(key, r.key, `★${r.name} 의 키가 다르다`);
  }
  /* 공허 방지 — 열여섯이 **서로 다른** 칸이어야 한다. */
  assert.equal(new Set([...Object.values(SIGNAL0), SIGNAL0_UNCERTAIN]).size, 16);
});

test('R2 ★밴드 이름·차례가 **엔진**과 같다 — 지도만 따로 늘지 않는다', () => {
  assert.deepEqual([...FAVOR_BAND_ORDER], FAVOR_BANDS.map((b) => b.band),
    '★지도의 favor 밴드와 `engine/yongshin.js` 가 갈렸다');
  /* ⛔`uncertain` 은 강약 목록에 **없어야** 한다 — 있으면 열일곱째 칸을 만들게 된다. */
  assert.equal(STRENGTH_BANDS.includes('uncertain'), false);
  assert.equal(STRENGTH_BANDS.length, 3);
});

test('R3 ★★한 줄이 **디스크 팩 값**과 바이트 동일 — 그 사람 트레이스로 읽는다', () => {
  const trace = judgeToday({ birth: '1985-12-24', when: '2026-01-02' }, {});
  const got = curiousSignal0(PACK, trace);
  const want = signal0KeyOf(trace);
  assert.equal(got.key, want);
  assert.equal(got.text, PACK[want], '★한 줄이 팩 값이 아니다');
  assert.ok(got.text.length > 0, '★빈 글자가 섰다');
});

test('R4 ★★맞물림이 깨지면 **던진다** — 한쪽만 믿지 않는다(09장 §2)', () => {
  /* `strength.band === 'uncertain'` ⟺ `today.favor === null` 은 **실측으로 맞물린 사실**이다.
     ⛔그 사실을 코드가 **가정**하면, 깨지는 날 조용한 오답이 된다 ⇒ 둘 다 확인하고 터뜨린다. */
  assert.throws(() => signal0KeyOf({
    judgment: { strength: { band: 'uncertain' } }, today: { favor: { band: 'good' } },
  }), /interlock/, '★uncertain 인데 favor 가 섰는데도 키를 만들어 냈다');
  assert.throws(() => signal0KeyOf({
    judgment: { strength: { band: 'balanced' } }, today: { favor: null },
  }), /interlock/, '★favor 가 없는데 키를 만들어 냈다');
  /* 양성 대조 — 맞물린 두 꼴은 **키를 낸다**(안 그러면 위 둘이 「전부 던진다」를 잠근다). */
  assert.equal(signal0KeyOf({
    judgment: { strength: { band: 'uncertain' } }, today: { favor: null },
  }), SIGNAL0_UNCERTAIN);
  assert.equal(signal0KeyOf({
    judgment: { strength: { band: 'weak' } }, today: { favor: { band: 'hard' } },
  }), SIGNAL0['weak:hard']);
});

test('R5 ★★이것은 **면이 아니라 궁합의 경로**다 — 끝은 그 한 줄이 맞다(`0284` §1-ⓑ)', () => {
  /* ★★답은 장에 이미 있었다 — 09장 §2-b: 「**궁합 면 안의 「상대 보기」** · 새 면 아님」(`0248`).
     ⇒ 앞 회차가 「걸음이 없다」로 센 임시 둘(`curiousSignal0`·`curiousSteps`)은 **내려갔다** —
     못 지은 게 아니라 **지을 것이 없었다**. 남은 둘은 면이 `couple` 이다(글자·상호작용). */
  assert.equal(SKELETON_TEMPS.some((t) => t.face === 'curious'), false,
    '★`curious` 가 **면**으로 세어지고 있다 — 09장 §2-b 는 그것을 궁합의 경로로 적었다');
  const path = SKELETON_TEMPS.filter((t) => t.where.includes('v2-curious-steps.js'));
  assert.equal(path.length, 2, `★경로 임시가 ${path.length} — 글자(Chrome)와 상호작용(Target) 둘이다`);
  for (const t of path) {
    assert.equal(t.face, 'couple', `★${t.id} 의 면이 ${t.face} — 이 경로는 궁합 면의 것이다`);
    assert.ok(SCREEN.includes(t.id), `★${t.id}: 목록에 있는데 화면에 표지가 없다`);
  }
  /* ⛔내려간 둘의 표지가 화면에 **남아 있지 않다**(남으면 「못 지었다」로 읽힌다). */
  for (const gone of ['curiousSignal0', 'curiousSteps']) {
    assert.equal(SCREEN.includes(`'${gone}'`), false, `★내려간 임시 ${gone} 의 표지가 남았다`);
  }
  /* ⛔오늘 면의 걸음을 **복사하지 않았다** — 도구·타로·결론 어휘가 이 화면에 없어야 한다. */
  for (const borrowed of ['INSTRUMENT', 'stepTwoReaction', 'pickThree', 'stepFourTexts']) {
    assert.equal(SCREEN.includes(borrowed), false, `★오늘 면의 ${borrowed} 를 끌어왔다 — 면을 지어낸 것이다`);
  }
});

test('R6 ⛔새 문구 0 — 화면에 **노출 한글 리터럴**이 없다', () => {
  const code = SCREEN
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
  const strings = code.match(/'[^']*'|"[^"]*"|`[^`]*`/g) || [];
  const hangul = strings.filter((s) => /[가-힣]/.test(s));
  assert.deepEqual(hangul, [], `★화면이 한글을 **직접** 들고 있다 ${hangul.length} 개`);
  assert.ok(strings.length >= 15, `★문자열 ${strings.length} 개 — 훑기가 비었다`);
});
