/**
 * `0240` 조건 1 잠금 — ★**방향은 이름이 아니라 계산에서 나온다**.
 *
 * ⚠️이 시험이 **보는 것**: `aToB` 의 **자·재료·분모·죽는 쪽**이 어느 사람 것인가.
 *    **안 보는 것**: 그 판단이 옳은가 · 「나」가 A 인지(엔진 밖) · 화면.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sajuProfile, STEM_EL } from '../../engine/saju.js';
import { strengthOf } from '../../engine/strength.js';
import { judge } from '../../engine/yongshin.js';
import { relationJudgment } from '../../engine/relation-judgment.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { facts, verdict, sweep, siteCheck, mismatches, retiredCheck, SITES, SAMPLE } from './0240-direction.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

test('D1 ★표본이 비대칭이다 — 기둥 수가 같으면 분모 잣대가 **원리적으로 못 본다**', () => {
  const f = facts();
  assert.notEqual(f.pillars.a, f.pillars.b, '★표본이 대칭이면 ① 이 눈을 감는다');
  assert.equal(f.denom.value, f.denom.bTotal);
  assert.notEqual(f.denom.bTotal, f.denom.aTotal, '두 분모가 같으면 이 단언이 공허하다');
});

test('D2 ★★네 축이 한 방향을 가리킨다 — 자는 A · 재료는 B', () => {
  const f = facts();
  assert.ok(f.denom.isB && !f.denom.isA, '분모가 B 것이 아니다');
  assert.ok(f.ruler.isA && !f.ruler.isB, '자가 A 것이 아니다');
  assert.ok(f.material.telling, '★재료 축이 눈을 감았다 — 표본을 바꿔라(0 이 「없다」가 된다)');
  assert.ok(f.material.isB, '재료가 B 것이 아니다');
  assert.ok(f.dirMaterial.telling && f.dirMaterial.isB, '방향성 재료가 B 것이 아니다');
  assert.ok(f.nullRule.diesWithA && !f.nullRule.diesWithB, '★`aToB` 가 A 의 판단에 매여 있지 않다');
  assert.ok(f.swapFlips, '맞바꿈이 방향을 안 뒤집는다');
});

test('D3 ★판정은 한 낱말이고 **갈리면 「못 읽었다」**다', () => {
  const v = verdict();
  assert.equal(v.word, '상대→나');
  assert.deepEqual(v.skipped, [], '★건너뛴 축이 있으면 판정이 그만큼 얇다');
  /* ★뮤테이션 — 축 하나를 뒤집으면 판정이 **「못 읽었다」**가 되어야 한다(안 되면 잠금이 아니다). */
  const broken = verdict({ ...facts(), ruler: { ...facts().ruler, isA: false, isB: false } });
  assert.equal(broken.word, '못 읽었다', '★축이 깨져도 판정이 살아 있다 — 이 자는 잣대가 아니다');
});

test('D4 ★★한 판이 아니다 — 전수에서 어긋난 판 0, 그리고 **눈 뜬 판이 0 이 아니다**', () => {
  const s = sweep();
  assert.ok(s.pairs >= 200, `짝이 ${s.pairs} 뿐이다 — 이 확인이 얇다`);
  assert.deepEqual(s.disagree, [], '★어긋난 판이 있다 — 방향 판정이 표본 의존이다');
  /* ⛔「어긋난 판 0」은 **눈 뜬 판 수와 같이** 읽어야 한다(상수 ③). 0 이면 그 축은 **안 본 것**이다. */
  for (const [k, n] of Object.entries(s.seen)) assert.ok(n > 0, `★축 \`${k}\` 이 한 판도 눈을 안 떴다 — 0 은 「없다」가 아니다`);
  assert.ok(s.seen.denom > 20 && s.seen.material > 50, `눈 뜬 판이 얇다 — ${JSON.stringify(s.seen)}`);
});

test('D5 ★전수가 **틀린 주장은 문다** — 뮤테이션 대조(분모를 A 것이라고 하면 걸린다)', () => {
  const A = { natal: sajuProfile(SAMPLE.a.birth, SAMPLE.a.hour) };
  A.judgment = judge(A.natal, strengthOf(A.natal, SAMPLE.a.ymd));
  let opened = 0;
  let wouldFail = 0;
  for (let i = 0; i < 200; i += 1) {
    const y = 1960 + (i % 60);
    const m = 1 + ((i * 7) % 12);
    const d = 1 + ((i * 13) % 28);
    const hour = i % 3 === 0 ? undefined : (i * 5) % 24;
    const natal = sajuProfile(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, hour);
    const judgment = judge(natal, strengthOf(natal, { y, m, d, hour }));
    if (!judgment || natal.pillarCount === A.natal.pillarCount) continue;
    opened += 1;
    const r = relationJudgment(A, { natal, judgment }, { date: SAMPLE.when });
    // ⛔틀린 주장: 「분모는 **A** 것이다」 — 눈 뜬 판마다 걸려야 한다.
    if (r.natal.aToB.total !== A.natal.pillarCount * 2) wouldFail += 1;
  }
  assert.ok(opened > 20, `눈 뜬 판 ${opened} — 이 뮤테이션이 얇다`);
  assert.equal(wouldFail, opened, '★틀린 주장이 한 판도 안 걸렸다 — 그러면 참인 주장도 안 걸린다');
});

test('D6 ★글자 다섯 자리를 **다시 찾아서** 센다 — ★★어긋난 자리 **0**', () => {
  const sites = siteCheck();
  assert.equal(sites.length, 5);
  for (const s of sites) assert.ok(s.found, `★글자를 못 찾았다 — ${s.id}(줄이 밀렸거나 글자가 바뀌었다)`);
  const m = mismatches('상대→나', sites);
  /* ★★**`0240` 에서는 3 이었다**(07장 §1 산문 · 08장 §T4 · `{position}` 라벨).
   *   `0242` 에서 **감독이 셋을 다 고쳤고**(장 둘은 감독이 · 라벨은 이 회차 코드가) ⇒ **0** 이다.
   *   ⛔**대상이 바뀐 것이지 잣대가 바뀐 것이 아니다** — 잣대(계산 넷)는 `D2` 가 그대로 든다. */
  assert.equal(m.off.length, 0, `★어긋난 자리가 남았다 — ${m.off.map((s) => `${s.id}(${s.says})`).join(' · ')}`);
  assert.equal(m.same.length, 5);
  /* ★07장은 **두 자리**로 남는다 — 이제 **둘 다 같은 방향**이어야 한다(산문이 규칙을 따라왔다). */
  const ch07 = SITES.filter((s) => s.file.includes('07-interaction-model'));
  assert.equal(ch07.length, 2);
  assert.equal(ch07[0].says, ch07[1].says, '★07장 두 줄이 또 갈렸다');
});

test('D7 ★★「정정」과 「덧붙임」을 가른다 — 물러난 옛 주장이 **사라졌다**', () => {
  const rc = retiredCheck();
  assert.ok(rc.length > 0, '★물러난 주장이 0 — 이 축이 공허하다');
  for (const c of rc) {
    assert.equal(c.gone, true, `★옛 주장이 아직 산다 — ${c.file}:${c.line} ${c.id}(그러면 정정이 아니라 덧붙임이다)`);
    assert.ok(c.why.length > 20, `사유가 없다 — ${c.id}`);
  }
  /* ★뮤테이션 — 있는 글자를 물으면 **안 사라졌다**고 말해야 한다(자가 죽지 않았다). */
  const alive = retiredCheck([{ id: '대조', file: '.Lumi_doc/spec-v2/07-interaction-model.md', needle: 'directional', why: '살아 있는 글자로 반대 방향을 확인한다' }]);
  assert.equal(alive[0].gone, false, '★살아 있는 글자를 「사라졌다」고 했다 — 이 자는 잣대가 아니다');
});

test('D8 ★★`{position}` 자리의 방향은 **등재가 아니라 팩 값에서** 읽는다', () => {
  const sites = siteCheck();
  const pos = sites.find((s) => s.jsonKey);
  assert.ok(pos, '★JSON 키로 묻는 자리가 없다 — 문자열로 찾으면 두 자리를 못 가른다');
  assert.equal(pos.value, '그 사람이 나에게');
  assert.equal(pos.says, '상대→나');
  /* ★**옛 글자는 사라진 게 아니라 이웃 자리로 갔다** — 그래서 니들이 아니라 키로 묻는다. */
  const step = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
  assert.equal(step['step.position-cardName.5'], '내가 그 사람에게',
    '★`bToA` 자리가 옛 글자를 안 받았다 — 두 라벨은 **맞바꾼 것**이다');
});
