/**
 * `web/screens/v2-today-steps.js` 잠금 — ★**화면에 나간 글자 == 팩 값**(판정 `0275` ■2-④).
 *
 * ★**대조군은 로더도 화면도 안 거친다**(상수 ⑩) — `fs.readFileSync` 로 팩을 **따로** 읽고,
 *   키는 **재료표에서 다시 계산**한다. ⛔`stepTexts()` 를 불러 기대값을 만들면 0 을 잠근다.
 *
 * ⚠️★**안 보는 것**: 실제 브라우저 렌더 · CSS · 컴프와의 픽셀. 이 자가 드는 것은 **글자**다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { material } from '../tools/measure/0234-step-material.mjs';
import { keysOf } from '../tools/measure/0214-copy-budget.mjs';
/* ★★판본을 **하나로** 묶는다(2026-09-22 · `0286`) — 앞 판은 재료표는 **지금 장**, 키는
   `stepKeys()`(★`0253` **이전** 장 · 230)라 **두 판본을 섞고** 있었다. 오늘 슬롯이 그 행 앞이라
   우연히 맞았을 뿐이고, `0286` 이 `{signal}`·`{interp}` 를 접자 **오늘 `{interp}` 가 밀려** 드러났다.
   ⇒ 둘 다 **한 판본**으로 읽는다. ★★그 판본이 `0288` 에서 **지금 장**이 됐다 —
   팩이 장의 주소로 옮겨 왔으므로 박아 둔 판(`0286-chapter-pin`)을 **내렸다**(글자는 전후 바이트 동일). */
import { INSTRUMENTS, planFor } from '../engine/plan.js';
import { judgeToday } from '../engine/judge.js';
import {
  stepTexts, stepTwoReaction, stepThreeTexts, stepFourTexts, pickThree, SPREAD,
} from './screens/v2-today-steps.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/** ⛔로더를 안 거치고 디스크에서 직접 읽는다. */
const packFromDisk = () => JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));

/** ⛔지도를 안 거치고 재료표에서 다시 계산한다. */
function expectedTexts(pack, instrument) {
  const table = material(400).table;
  const keys = keysOf().filter((k) => k.startsWith('step.'));
  const rows = table.map((r, i) => ({ slot: String(r.slot), name: String(r.name), key: keys[i] }));
  const key = (slot, ends) => {
    const hit = rows.filter((r) => r.slot === slot && (ends === null || r.name.endsWith(ends)));
    assert.equal(hit.length, 1, `재료표에서 ${slot} 이 ${hit.length} 건`);
    return hit[0].key;
  };
  /* ★09장 §3 배치를 **여기서 다시 적는다** — 제품 지도를 안 본다(그게 대조의 뜻이다). */
  const q2Key = instrument === 'dice'
    ? key('{q2}', 'today')
    : key(`{q_${instrument === 'pendulum' ? 'pend' : instrument}}`, null);
  return {
    step1: { q: pack[key('{q1}', 'today')], invite: pack[key('{invite}', instrument)] },
    step2: { instrument: pack[key('{instrument}', instrument)], q: pack[q2Key] },
  };
}

test('S1 ★★도구 넷 각각 — 화면 글자가 **디스크 팩 값**과 바이트 동일', () => {
  const pack = packFromDisk();
  let checked = 0;
  for (const inst of INSTRUMENTS) {
    const got = stepTexts(pack, inst);
    const want = expectedTexts(pack, inst);
    assert.equal(got.step1.q, want.step1.q, `${inst}: 걸음 ① 질문이 다르다`);
    assert.equal(got.step1.invite, want.step1.invite, `${inst}: {invite} 가 다르다`);
    assert.equal(got.step2.instrument, want.step2.instrument, `${inst}: {instrument} 가 다르다`);
    assert.equal(got.step2.q, want.step2.q, `${inst}: 걸음 ② 질문이 다르다`);
    for (const v of [got.step1.q, got.step1.invite, got.step2.instrument, got.step2.q]) {
      assert.equal(typeof v, 'string');
      assert.ok(v.length > 0, `${inst}: 빈 글자가 나갔다`);
    }
    checked += 1;
  }
  assert.equal(checked, 4, '도구 넷을 다 안 쟀다');
});

test('S2 ★도구가 달라지면 글자가 달라진다 — 갈음이 살아 있다(양성 대조)', () => {
  const pack = packFromDisk();
  /* ⛔안 갈리면 「도구로 갈린다」는 말이 공허하다. */
  const invites = new Set(INSTRUMENTS.map((i) => stepTexts(pack, i).step1.invite));
  assert.equal(invites.size, 4, '★{invite} 가 도구 넷에서 안 갈린다');
  const instr = new Set(INSTRUMENTS.map((i) => stepTexts(pack, i).step2.instrument));
  assert.equal(instr.size, 4, '★{instrument} 가 도구 넷에서 안 갈린다');
  const q2 = new Set(INSTRUMENTS.map((i) => stepTexts(pack, i).step2.q));
  assert.equal(q2.size, 4, '★걸음 ② 질문이 도구 넷에서 안 갈린다 — 갈음 규칙이 죽었다');
  /* ★걸음 ① 질문은 **도구와 무관**하다(09장 §3: 걸음 ① = {q1}·today 하나). */
  assert.equal(new Set(INSTRUMENTS.map((i) => stepTexts(pack, i).step1.q)).size, 1,
    '★걸음 ① 질문이 도구마다 다르다 — 09장 §3 배치가 아니다');
});

test('S3 ★모르는 도구·없는 키는 던진다 — 빈 칸으로 안 때운다', () => {
  const pack = packFromDisk();
  assert.throws(() => stepTexts(pack, 'nope'), /unknown instrument/);
  assert.throws(() => stepTexts({}, 'dice'), /pack key missing/);
  assert.throws(() => stepTexts(null, 'dice'), /pack is required/);
});

test('S5 ★★걸음 ② 반응 — 신호·해석이 **디스크 팩 값**과 바이트 동일(0277 ■3)', () => {
  const pack = packFromDisk();
  const table = material(400).table;
  const keys = keysOf().filter((k) => k.startsWith('step.'));
  const rows = table.map((r, i) => ({ slot: String(r.slot), name: String(r.name), key: keys[i] }));
  /* ⛔지도를 안 거치고 **재료표에서 다시 계산**한다(상수 ⑩). */
  const byName = (slot, name) => {
    const hit = rows.filter((r) => r.slot === slot && r.name === name);
    assert.equal(hit.length, 1, `재료표에서 ${slot} · ${name} 이 ${hit.length} 건`);
    return hit[0].key;
  };
  let seen = 0;
  for (const person of [{ birth: '1990-05-17', hour: 9 }, { birth: '1985-12-24', hour: undefined }]) {
    for (const when of ['2026-01-05', '2026-02-11', '2026-03-01', '2026-04-20']) {
      const trace = judgeToday({ birth: person.birth, hour: person.hour, when }, {});
      const inst = planFor(person, when).instrument.id;
      let r;
      try { r = stepTwoReaction(pack, trace, inst); } catch { continue; }  // 수정구 「중 하나」 미규정은 던진다
      /* 해석 — {interp} · 오늘 ② · <band> */
      assert.equal(r.interp, pack[byName('{interp}', `{interp} · 오늘 ② · ${trace.today.favor.band}`)],
        `${inst}/${when}: 해석이 팩 값과 다르다`);
      if (inst === 'dice') {
        const b = trace.flow.day.pillar.branch;
        assert.equal(r.signal, pack[byName('{flow}', `지지 ${b}`)], `dice/${when}: {flow} 가 지지와 안 맞는다`);
      }
      if (inst === 'pendulum') {
        assert.ok(['yes', 'no'].includes(r.badge));
        assert.equal(r.signal, null, '★펜듈럼에 채울 문구가 생겼다 — 컴프는 배지 상태만 그렸다');
      }
      seen += 1;
    }
  }
  assert.ok(seen > 0, '★반응이 선 판이 0 — 위 단언이 공허하다');
});

test('S6 ★규칙 없는 자리는 **던진다** — 수정구 「중 하나」·모르는 도구·없는 밴드', () => {
  const pack = packFromDisk();
  const base = (ctx, band = 'smooth', value = 2) => ({
    today: { favor: { value, band }, context: ctx },
    flow: { day: { pillar: { stem: 0, branch: 3 } } },
    calendar: { pillars: {} },
  });
  const opp = (layer, v) => ({ layer, favor: { value: v } });
  /* ★★09장 §3(0280): 반대 부호 층이 둘이면 **|favor| 큰 쪽** · 같으면 **daeun**. ⛔던지지 않는다. */
  const two = stepTwoReaction(pack, base([opp('daeun', -1), opp('year', -2)]), 'crystal');
  assert.equal(two.revealedLayer, 'year', '★|favor| 큰 쪽(year 2)을 안 골랐다');
  const tie = stepTwoReaction(pack, base([opp('daeun', -2), opp('year', -2)]), 'crystal');
  assert.equal(tie.revealedLayer, 'daeun', '★같을 때 daeun 을 안 골랐다(09장 §3)');
  /* 0 개 — 후보표 결함(수정구가 서면 안 되는 날) ⇒ ⛔지어내지 말고 운다. */
  assert.throws(() => stepTwoReaction(pack, base([opp('daeun', 1)]), 'crystal'),
    /no opposing layer/);
  assert.throws(() => stepTwoReaction(pack, base([], 'nope'), 'dice'), /no interp for band/);
  assert.throws(() => stepTwoReaction(pack, base([]), 'nope'), /unknown instrument/);
});

test('S7 ★만세력 — 시주를 모르면 **그 칸만** 빈다(⛔잠그지 않는다 · 컴프 4d)', () => {
  const pack = packFromDisk();
  const withHour = judgeToday({ birth: '1990-05-17', hour: 9, when: '2026-09-21' }, {});
  const noHour = judgeToday({ birth: '1990-05-17', hour: undefined, when: '2026-09-21' }, {});
  const a = stepTwoReaction(pack, withHour, 'almanac');
  const b = stepTwoReaction(pack, noHour, 'almanac');
  assert.ok(a.pillars.hour, '★생시가 있는데 시주 칸이 비었다');
  assert.equal(b.pillars.hour, null, '★생시를 모르는데 시주 칸이 찼다');
  for (const k of ['year', 'month', 'day']) {
    assert.ok(b.pillars[k], `★시주를 모른다고 ${k} 까지 잠갔다 — 컴프는 「잠기지 않습니다」라 적었다`);
  }
});

test('S8 ★★걸음 ③·④ — 카드 이름·한 문장·배지가 **디스크 팩 값**과 바이트 동일(0280 §2)', () => {
  const step = packFromDisk();
  const tarot = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/tarot.json'), 'utf8'));
  const person = { birth: '1990-05-17', hour: 9 };
  const when = '2026-01-02';
  const full = judgeToday({ birth: person.birth, hour: person.hour, when },
    { tarot: { spread: SPREAD, picks: pickThree(person, when) } });

  const three = stepThreeTexts(step, tarot, full);
  assert.equal(three.length, 3, '★자리가 셋이 아니다');
  for (const c of three) {
    /* ⛔지도를 안 거치고 **팩에서 직접** 댄다. */
    assert.equal(c.cardName, tarot[`tarot.${full.tarot.positions.find((p) => p.id === c.id).card.id}.display.name`]);
    assert.ok(c.position.length > 0);
  }
  const four = stepFourTexts(step, full);
  assert.equal(four.band, full.today.favor.band);
  assert.equal(four.agree, full.final.agree);
  assert.ok(four.final.length > 0 && four.signal.length > 0 && four.interp.length > 0);
  /* ★★`{score}` 는 오늘 면에 **없다**(2026-09-28 · 09장 §2 `{score}` 면 = couple · 컴프 8b 점수 0).
     앞 판은 여기서 밴드 배지를 댔다. 키 짝(재료표 ↔ 지도)은 `v2StepKeys.test.js` K5 가 든다. */
  assert.equal('score' in four, false, '★걸음 ④ 가 다시 `{score}` 를 낸다');
});

test('S9 ★구조적 불가 칸은 **던진다** — align|cross × neutral(09장 §2)', () => {
  const step = packFromDisk();
  const fake = { today: { favor: { band: 'neutral' } }, final: { agree: 'align' } };
  assert.throws(() => stepFourTexts(step, fake), /structurally impossible/);
  assert.throws(() => stepFourTexts(step, { ...fake, final: { agree: 'nope' } }), /unknown agree/);
});

/* ★★걸음 ① 요약 줄의 풀이(2026-09-28 · `0311 §5` 2-a · 컴프 4a 「{q1} · {interp}」).
   ⛔지도를 안 거치고 재료표 이름 「{interp} · 오늘 ① · <strength>」 에서 다시 계산한 키로 디스크 팩과 댄다. */
test('S10 ★★걸음 ① 풀이 = 재료표 오늘 ① × strength · 모르는 갈래는 던진다', async () => {
  const { stepOneInterp } = await import('./screens/v2-today-steps.js');
  const pack = packFromDisk();
  const table = material(400).table;
  const keys = keysOf().filter((k) => k.startsWith('step.'));
  const rows = table.map((r, i) => ({ slot: String(r.slot), name: String(r.name), key: keys[i] }));
  const seen = new Set();
  for (const birth of ['1990-05-17', '1985-12-24', '2001-03-03', '1978-08-30', '1995-11-11']) {
    for (const hour of [undefined, 10]) {
      const tr = judgeToday({ birth, hour, when: '2026-01-02' }, {});
      const s = tr.judgment.strength.band;
      const hit = rows.filter((r) => r.slot === '{interp}' && r.name.endsWith(`오늘 ① · ${s}`));
      assert.equal(hit.length, 1, `재료표에서 오늘 ① · ${s} 가 ${hit.length} 건`);
      assert.equal(stepOneInterp(pack, tr), pack[hit[0].key], `★${birth}/${hour}: 걸음 ① 풀이가 팩 값과 다르다`);
      seen.add(s);
    }
  }
  assert.ok(seen.size >= 2, `★표본의 strength 가 ${seen.size} 갈래뿐 — 한 갈래로 초록 금지`);
  assert.throws(() => stepOneInterp(pack, { judgment: { strength: { band: 'nope' } } }), /no step-1 interp/);
});

/* ★★만세력 기둥 라벨 ↔ 값 짝(2026-09-28 · `0311 §5` 2-e · T5).
   ⛔`v2Ganji` 를 안 거치고 **디스크 간지 팩**에서 천간+지지 두 자를 직접 잇는다(04장 표기).
   ★시각 **있는** 판은 화면에 못 선다(후보표: 만세력 = birthTime unknown · `engine/plan.js`) ⇒ 이 함수 수준에서만 잰다. */
test('S11 ★★만세력 — 라벨 수 = 값 수 · 값 = 디스크 간지 · 시주 없으면 빈 자리 + {precisionNote} birthTime', () => {
  const pack = packFromDisk();
  const ganji = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/ganji.json'), 'utf8'));
  const name = (p) => ganji[`ganji.stem.${p.stem}`] + ganji[`ganji.branch.${p.branch}`];
  const table = material(400).table;
  const keys = keysOf().filter((k) => k.startsWith('step.'));
  const pRow = table.findIndex((r) => String(r.slot) === '{precisionNote}' && String(r.name).endsWith('birthTime'));
  assert.ok(pRow >= 0, '재료표에 {precisionNote} · birthTime 이 없다');
  for (const hour of [9, undefined]) {
    const tr = judgeToday({ birth: '1990-05-17', hour, when: '2026-09-21' }, {});
    const r = stepTwoReaction(pack, tr, 'almanac', ganji);
    const labels = Object.values(r.pillars).filter(Boolean);
    const values = Object.values(r.pillarValues).filter(Boolean);
    assert.equal(values.length, labels.length, `★hour=${hour}: 라벨 ${labels.length} ↔ 값 ${values.length}`);
    assert.equal(labels.length, hour === undefined ? 3 : 4);
    for (const k of ['year', 'month', 'day']) assert.equal(r.pillarValues[k], name(tr.calendar.pillars[k]), `★${k} 기둥 값이 간지 팩과 다르다`);
    if (hour === undefined) {
      assert.equal(r.pillarValues.hour, null);
      assert.equal(r.precisionNote, pack[keys[pRow]], '★시주 빈 자리 한 줄이 {precisionNote} · birthTime 이 아니다');
    } else {
      assert.equal(r.pillarValues.hour, name(tr.calendar.pillars.hour));
      assert.equal('precisionNote' in r, false, '★시주가 있는데 빈 자리 한 줄이 섰다');
    }
  }
  /* 간지 팩을 안 주면 값을 **지어내지 않는다**(값 칸 자체가 없다 — 화면이 그 사실로 멈춘다). */
  const bare = stepTwoReaction(pack, judgeToday({ birth: '1990-05-17', when: '2026-09-21' }, {}), 'almanac');
  assert.equal(bare.pillarValues, undefined);
});

/* ★★uncertain 날(2026-09-29 · `0315 §12-3`·`§12-5 3`) — `today.favor === null` 은 **「모른다」라는 값**이다(헌법 제3조 · 09장 §2 규약 7).
   엔진 `f86a0c5` 뒤 이 날의 도구는 **만세력 하나**다 — 화면이 favor 를 읽다 던지면 안 된다.
   ⛔비슷한 밴드로 채우지 않는다 — ★`0317 §5 A` 가 장에 null 칸 둘을 열었다(`{interp}` 오늘 ② (uncertain × null) · `{final}` open × null).
   ⇒ 그 두 값은 **그 null 칸의 팩 글자**다(앞 판은 null = 빈 칸 · uncertain 걷기 빈 노드 3 의 뿌리) · 밴드는 null 그대로.
   ⛔null favor 로 만세력 밖의 도구가 서면 후보표 결함이다 — 운다. */
test('S12 ★★uncertain 날(favor null) — 만세력 ②·④ 가 던지지 않고 · null 칸 둘은 재료표 null 칸의 팩 값 · 밴드는 null', () => {
  const pack = packFromDisk();
  const ganji = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/ganji.json'), 'utf8'));
  const tarot = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/tarot.json'), 'utf8'));
  const person = { birth: '1980-01-06' };                 // 생시 모름 · 절입일
  const when = '2026-01-02';
  const tr = judgeToday({ birth: person.birth, when }, {});
  assert.equal(tr.judgment.strength.band, 'uncertain', '★표본이 uncertain 이 아니다');
  assert.equal(tr.today.favor, null, '★uncertain 인데 favor 가 섰다 — 전제가 바뀌었다');

  /* ⛔지도를 안 거치고 재료표 이름에서 다시 계산한 키로 댄다. */
  const table = material(400).table;
  const keys = keysOf().filter((k) => k.startsWith('step.'));
  const keyOf = (slot, name) => {
    const i = table.findIndex((row) => String(row.slot) === slot && String(row.name) === name);
    assert.ok(i >= 0, `재료표에 ${name} 이 없다`);
    return keys[i];
  };
  const r = stepTwoReaction(pack, tr, 'almanac', ganji);
  assert.equal(r.band, null, '★favor 가 없는데 밴드가 섰다(비슷한 밴드로 채웠다)');
  assert.equal(r.interp, pack[keyOf('{interp}', '{interp} · 오늘 ② · null')], '★② 풀이가 null 칸 팩 값이 아니다(0317 §5 A)');
  assert.ok(r.interp, '★② 풀이가 비었다(빈 칸)');
  assert.equal(Object.values(r.pillarValues).filter(Boolean).length, 3, '★만세력 세 기둥 값이 안 섰다');
  assert.equal(typeof r.precisionNote, 'string', '★시주 빈 자리 한 줄이 없다');

  const full = judgeToday({ birth: person.birth, when }, { tarot: { spread: SPREAD, picks: pickThree(person, when) } });
  assert.equal(stepThreeTexts(pack, tarot, full).length, 3, '★걸음 ③ 카드가 셋이 아니다');
  const four = stepFourTexts(pack, full);
  assert.equal(four.agree, 'open', '★favor null 인데 agree 가 open 이 아니다(mergeFinal)');
  assert.equal(four.band, null);
  assert.equal(four.final, pack[keyOf('{final}', 'open × null')], '★④ 한 문장이 open × null 칸 팩 값이 아니다(0317 §5 A)');
  assert.ok(four.final, '★④ 한 문장이 비었다(빈 칸)');
  assert.equal(four.signal, pack[keyOf('{signal}', '{signal} · 오늘 ④ · open')], '★④ 신호가 open 칸 팩 값이 아니다');
  assert.equal(four.interp, pack[keyOf('{interp}', '{interp} · 오늘 ④ · open')], '★④ 풀이가 open 칸 팩 값이 아니다');

  /* 음성 대조 — favor null 에 만세력 밖 도구 · open 밖 agree 는 운다. */
  assert.throws(() => stepTwoReaction(pack, tr, 'dice'), /favor is null/);
  assert.throws(() => stepTwoReaction(pack, tr, 'crystal'), /favor is null/);
  assert.throws(() => stepFourTexts(pack, { ...full, final: { ...full.final, agree: 'align' } }), /favor is null/);
});

test('S4 ⛔`why` 는 글자에 안 섞인다(제4조 · 10장 §7-3)', () => {
  const pack = packFromDisk();
  for (const inst of INSTRUMENTS) {
    const text = JSON.stringify(stepTexts(pack, inst));
    for (const banned of ['candidates', 'rotation:', 'fallback:', 'picked']) {
      assert.equal(text.includes(banned), false, `★\`why\` 조각 '${banned}' 가 화면 글자에 들었다`);
    }
  }
});
