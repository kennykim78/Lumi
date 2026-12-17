/**
 * RC41 개정: 일곱 직접 선택·세 번의 개별 읽기·④ 접힘/펼침을 관측한다.
 * 아래 옛 판정의 결과·정역·머리 카드 계약은 유지하고, 달라진 화면만 RC41 문구/구조로 대조한다.
 * 오늘 면(v2 · 문 뒤 라우트) 옷 셋 잠금 — ★판정 `0309 §3` 2 의 수락 셋을 **진짜 브라우저**로 잰다.
 *
 *   ① 도구 넷 × 걸음 ②·③ 머리 카드 — **한 덩어리 알약 안에** 글자가 다 있고 빈 칸이 0 이다(DOM 텍스트).
 *   ② RC40 펜듈럼 표본 +1 하나 · −1 하나 — 그림 DOM 0 · 반응 배지 부호 = today.favor 부호.
 *      ⛔같은 부호 둘로 초록 금지 — 두 표본의 부호가 **서로 다른지**부터 단언한다.
 *   ③ 걸음 ③ **뽑기 전** 상태 — `{q3}` 문장과 「뽑기」가 보인다(09장 §3 배치: 걸음 ③ = `{q3}`).
 *
 * ★**대조군은 화면 밖이다**(상수 ⑩): 팩 값은 디스크에서 **재료표로 다시 계산한 키**로 읽고,
 *   「타로」는 **판정 파일의 낫표**에서 집는다. ⛔화면 함수로 기대값을 만들지 않는다.
 * ★**걸음은 사람의 입력으로만 간다** — `0282-browser-walk` 를 그대로 타고 `onStep` 으로 듣기만 한다.
 *
 * ⚠️★**이 자가 안 보는 것**: 색·크기·여백(사람이 캡처로 본다) · vi(스텁) · 다른 면 ·
 *   RC40은 회전 그림을 제거하므로 부호는 반응 배지에서 검증한다.
 *   ★★2026-09-28 · `0309 §9-4 (c)` — 컴프 `8a`(주사위 ② 두 상태)·`8b`(걸음 ④ 따로 선 화면)를 F4·F5 가 문다.
 * ⚠️무겁다(브라우저 다섯 판). playwright 가 없으면 **건너뛴다** — 러너가 건너뛴 사실을 찍는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { material } from '../tools/measure/0234-step-material.mjs';
import { keysOf } from '../tools/measure/0214-copy-budget.mjs';
import { judgeToday } from '../engine/judge.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

/** 디스크 팩 · ko i18n — ⛔로더를 안 거친다. */
const pack = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
const ko = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
/* 걸음 ④ 버튼 기대값 — KR 설정 파일에서 읽는다(베낀 값 0 · 0354 F 가 v2Share 를 켰다 · 끄면 [] 로 돌아간다). */
const krFeatures = JSON.parse(readFileSync(join(ROOT, 'locale/kr/config.json'), 'utf8')).features;
/* 12/15 10:4x — KR 에서 「달력에 넣기」(v2Calendar)를 켰다. 공유 아래에 선다(끄면 빠진다). */
const STEP4_BUTTONS = [
  ...(krFeatures.v2Share === true ? [ko.common.share] : []),
  ...(krFeatures.v2Calendar === true ? [ko.v2steps.calendarAdd] : []),
];

/** ⛔지도(v2StepKeys)를 안 거치고 재료표에서 키를 다시 계산한다. */
function packValue(slot, ends) {
  const table = material(400).table;
  const keys = keysOf().filter((k) => k.startsWith('step.'));
  /* ★자리 짝은 행 수 == 키 수일 때만 뜻이 선다(`v2CoupleKeys` · `v2BoardLenses` 의 `fromMaterial` 과 같은 꼴 · 0309 qa gap 2). */
  assert.equal(table.length, keys.length,
    `★재료표 ${table.length} 행 ↔ 키 ${keys.length} — 같은 장으로 편 것이 아니다(자리 짝이 깨진다)`);
  const hit = table.map((r, i) => ({ slot: String(r.slot), name: String(r.name), key: keys[i] }))
    .filter((r) => r.slot === slot && r.name.endsWith(ends));
  assert.equal(hit.length, 1, `재료표에서 ${slot}·${ends} 가 ${hit.length} 건`);
  const v = pack[hit[0].key];
  assert.equal(typeof v, 'string', `팩에 ${hit[0].key} 가 없다`);
  return v;
}

/** 「타로」 — ★판정 파일 낫표에서 집는다(글자를 시험에 베껴 적지 않는다). */
function orderedTarotLabel() {
  const src = readFileSync(join(ROOT, '.Lumi_doc/supervisor/0309-order-the-report-must-show-what-it-says.md'), 'utf8');
  /* ⚠️「… 한 낱말」은 §8-3 에도 있다(「신호」) — ⛔파일 첫 매치로 집지 않고 **걸음 ③ 라벨 줄**에서만 집는다. */
  const row = src.split('\n').filter((l) => l.includes('오늘 걸음 ③ 라벨'));
  assert.equal(row.length, 1, `★판정 0309 에서 걸음 ③ 라벨 줄이 ${row.length} 개`);
  const m = row[0].match(/「([^」]+)」 한 낱말/);
  assert.ok(m, '★판정 0309 에서 걸음 ③ 라벨을 못 찾았다');
  return m[1];
}

/** 표본 — 도구 넷(`0278` 고정 표본) + 펜듈럼 +1 한 판(같은 사람 · 다른 날). */
const PEND_PLUS = Object.freeze({ instrument: 'pendulum', birth: '1990-05-17', hour: 10, when: '2026-01-10' });

/** 걸음 머리 카드 한 벌 — 알약(`.v2-step__head`)의 수 · 그 안 자식 글자 · 보이는가. */
async function headCard(page, step) {
  return page.evaluate((n) => {
    const heads = [...document.querySelectorAll(`.v2-step--${n} .v2-step__head`)];
    if (heads.length !== 1) return { count: heads.length };
    const h = heads[0];
    const r = h.getBoundingClientRect();
    return {
      count: 1,
      visible: r.width > 0 && r.height > 0,
      parts: [...h.children].map((c) => {
        const b = c.getBoundingClientRect();
        return { cls: c.className, text: (c.textContent || '').trim(), visible: b.width > 0 && b.height > 0 };
      }),
    };
  }, step);
}

/** 보이는 글자 · 보이는 버튼 글자(뽑기 전 상태). */
async function visibleState(page) {
  return page.evaluate(() => {
    const vis = (el) => !!el.offsetParent;
    const texts = [...document.querySelectorAll('.v2-steps p,.v2-steps h2,.v2-steps h3')].filter(vis).map((p) => p.textContent.trim());
    const buttons = [...document.querySelectorAll('.v2-steps button:not([data-act="back"])')].filter(vis).map((b) => b.textContent.trim());
    const picks = [...document.querySelectorAll('.rc41-pick')].filter(vis).map(e => ({slot:e.dataset.slot,label:e.getAttribute('aria-label')}));
    return { texts, buttons, picks };
  });
}

/** ★주사위 그림 — 컴프 `8a` 두 상태(굴리기 전 눈 셋 · 굴린 뒤 눈 다섯). 장식이라 글자 0 이어야 한다. */
async function diceShape(page) {
  return page.locator('.v2-step--2 .rc41-tool-surface').evaluateAll(nodes => nodes.map(el => ({
    faces: el.querySelectorAll('.rc41-die').length,
    text: el.querySelector('.rc41-die-face')?.textContent,
    label: el.getAttribute('aria-label'), disabled: el.disabled,
    visible: !!el.offsetParent,
  })));
}

/** ★반응 카드 한 장 — 라벨·값 **차례 그대로**(보이는 p 만). */
async function reactionCard(page, scope) {
  return page.evaluate((sel) => {
    const cards = [...document.querySelectorAll(sel)].filter((el) => !!el.offsetParent);
    return cards.map((c) => [...c.querySelectorAll('p')].filter((p) => !!p.offsetParent).map((p) => ({
      cls: p.className, text: (p.textContent || '').trim(),
    })));
  }, scope);
}

/** ★걸음 ④ 한 판 — 보이는 걸음 · 머리 카드 · 버튼 · 글자 · 카드 셋 · 점수 노드. */
async function stepFour(page) {
  return page.evaluate(() => {
    const vis = (el) => !!el && !!el.offsetParent && el.checkVisibility();
    const s4 = document.querySelector('.v2-step--4');
    const pick = (sel) => [...s4.querySelectorAll(sel)].filter(vis).map((e) => (e.textContent || '').trim());
    return {
      visibleSteps: [1, 2, 3, 4].filter((n) => vis(document.querySelector(`.v2-step--${n}`))),
      buttons: [...document.querySelectorAll('.v2-steps button:not([data-act="back"])')].filter(vis).map((b) => b.textContent.trim()),
      texts: [...s4.querySelectorAll('p')].filter(vis).map((p) => ({ cls: p.className, text: (p.textContent || '').trim() })),
      finalLabel: pick('.v2-step__final-label'),
      final: pick('.v2-step__final'),
      signalLabel: pick('.v2-step__reaction .v2-step__signal-label'),
      signal: pick('.v2-step__reaction .v2-step__signal'),
      interpLabel: pick('.v2-step__reaction .v2-step__interp-label'),
      interp: pick('.v2-step__reaction .v2-step__interp'),
      miniPositions: pick('.v2-step__mini .v2-step__position'),
      miniNames: pick('.v2-step__mini .v2-step__mini-name'),
      scoreNodes: s4.querySelectorAll('.v2-step__score').length,
    };
  });
}

/** 「오늘과 카드」 — ★판정 파일 낫표에서 집는다(`0309 §8-3` 결정 줄 · 글자를 시험에 베껴 적지 않는다). */
function orderedStep4Label() {
  const src = readFileSync(join(ROOT, '.Lumi_doc/supervisor/0309-order-the-report-must-show-what-it-says.md'), 'utf8');
  const row = src.split('\n').filter((l) => l.includes('걸음 ④ 반응 카드 위 줄 라벨 ='));
  assert.equal(row.length, 1, `★판정 0309 에서 걸음 ④ 라벨 줄이 ${row.length} 개`);
  const m = row[0].match(/라벨 = \*\*「([^」]+)」\*\*/);
  assert.ok(m, '★판정 0309 에서 걸음 ④ 라벨을 못 찾았다');
  return m[1];
}

/** 재료표 한 슬롯의 (이름 → 값) 전부 — ⛔지도를 안 거친다. */
function packRows(slot) {
  const table = material(400).table;
  const keys = keysOf().filter((k) => k.startsWith('step.'));
  assert.equal(table.length, keys.length, '★재료표 ↔ 키 행 수가 다르다');
  return table.map((r, i) => ({ slot: String(r.slot), name: String(r.name), value: pack[keys[i]] }))
    .filter((r) => r.slot === slot);
}

/** 추의 회전 부호 — computed transform 의 matrix(a,b,…) 에서 b(= sin θ) 부호. none 이면 0. */
async function pendulumSign(page) {
  return page.evaluate(() => {
    const el = document.querySelector('.v2-step--2 .v2-shape--pendulum');
    if (!el) return { found: false };
    const tf = getComputedStyle(el).transform;
    const m = /^matrix\(([^)]+)\)$/.exec(tf || '');
    const b = m ? Number(m[1].split(',')[1]) : 0;
    return { found: true, tf, sign: Math.sign(Math.round(b * 1e6)) };
  });
}

/** ★한 번 걷고 세 시험이 나눠 읽는다 — ⛔세 번 걷지 않는다(「같은 걸음」 전제가 갈린다). */
let walked = null;
function walk() {
  walked ||= (async () => {
    const { browserWalk } = await import('../tools/measure/0282-browser-walk.mjs');
    const { SAMPLES } = await import('../tools/measure/0278-walk.mjs');
    const samples = [...SAMPLES, PEND_PLUS];
    const seen = new Map();                       // key = `${instrument}@${when}` → 모은 것
    const outDir = mkdtempSync(join(tmpdir(), 'v2face-'));
    const rows = await browserWalk(samples, {
      shots: false,
      outDir,
      onStep: async (page, name) => {
        if (!['2-step2', '3-step2-reaction', '3p-step3-pre', '4-step3', '5-step4', '5-step4-why', '4-step3-card-0', '4-step3-card-1', '4-step3-card-2'].includes(name)) return;
        const inst = await page.locator('[data-instrument]').first().getAttribute('data-instrument');
        /* 시계는 표본의 날에 고정돼 있다(walk) — 로컬 날짜로 판을 가른다. */
        const day = await page.evaluate(() => {
          const d = new Date();
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        });
        const key = `${inst}@${day}`;
        const got = seen.get(key) || {};
        if (name === '2-step2') {
          got.head2 = await headCard(page, 2);
          got.idle = await visibleState(page);
          if (inst === 'dice') got.diceIdle = await diceShape(page);
        }
        if (name === '3-step2-reaction') {
          got.pre = await visibleState(page);
          if (inst === 'pendulum') {
            got.tilt = await pendulumSign(page);
            got.badge = await page.locator('.v2-step--2 .v2-step__badge').getAttribute('data-tilt');
          }
          if (inst === 'dice') {
            got.diceActed = await diceShape(page);
            got.react2 = await reactionCard(page, '.v2-step--2 .v2-step__reaction');
          }
        }
        /* ★주사위만 뽑기 전이 걸음 ③ 화면에 선다(컴프 `8a` 「다음」 → `5a` ①) — 그 판의 뽑기 전은 여기서 읽는다. */
        if (name === '3p-step3-pre') got.pre3 = await visibleState(page);
        if (name.startsWith('4-step3-card-')) {
          got.head3 = await headCard(page, 3);
          (got.deck ||= []).push(await page.locator('.rc41-name').textContent());
        }
        if (name === '5-step4-why') got.why = await stepFour(page);
        if (name === '5-step4') {
          got.head4 = await headCard(page, 4);
          got.four = await stepFour(page);
        }
        seen.set(key, got);
      },
    });
    return { SAMPLES, samples, rows, seen };
  })();
  return walked;
}

const OPTS = { skip: SKIP, timeout: 240000 };

/** 0451③ 설명체 — 값에 「. 」가 있으면 화면이 첫 문장(제목)과 나머지(본문) 두 줄로 세운다(`explainedLine`). 둘 다 보여야 보인 것이다. */
function hasExplained(texts, value) {
  if (texts.includes(value)) return true;
  const at = value.indexOf('. ');
  return at >= 0 && texts.includes(value.slice(0, at + 1).trim()) && texts.includes(value.slice(at + 1).trim());
}

test('F0 다섯 판 완주 — 못 걸으면 아래 셋은 뜻이 없다', OPTS, async () => {
  const { rows } = await walk();
  assert.equal(rows.length, 5);
  for (const r of rows) assert.equal(r.reached, 4, `${r.instrument}@${r.when}: 완주 못 함 — ${r.stop}`);
});

test('F1 ★머리 카드 — 도구 넷 × 걸음 ②·③ · 알약 한 덩어리 · 빈 칸 0', OPTS, async () => {
  const { SAMPLES, seen } = await walk();
  const label2 = ko.v2steps.instrumentLabel;
  const tarot = orderedTarotLabel();
  const count = (n) => ko.v2steps.stepCount.replace('{n}', String(n)).replace('{total}', '4');
  let heads = 0;
  for (const s of SAMPLES) {
    const got = seen.get(`${s.instrument}@${s.when}`);
    assert.ok(got, `${s.instrument}: 걸음을 못 들었다`);
    const value = packValue('{instrument}', s.instrument);
    for (const [step, head, want] of [
      [2, got.head2, [label2, value, count(2)]],
      [3, got.head3, [tarot, count(3)]],
    ]) {
      assert.ok(head, `${s.instrument} 걸음 ${step}: 머리 카드를 못 쟀다`);
      assert.equal(head.count, 1, `★${s.instrument} 걸음 ${step}: 알약이 한 덩어리가 아니다(머리 ${head.count} 개)`);
      assert.ok(head.visible, `${s.instrument} 걸음 ${step}: 알약이 안 보인다`);
      const empty = head.parts.filter((p) => !p.text || !p.visible);
      assert.deepEqual(empty, [], `★${s.instrument} 걸음 ${step}: 빈 칸 ${empty.length}`);
      assert.deepEqual(head.parts.map((p) => p.text), want, `★${s.instrument} 걸음 ${step}: 머리 글자가 다르다`);
      heads += 1;
    }
  }
  assert.equal(heads, 8, '도구 넷 × 걸음 둘 = 8 을 다 안 쟀다');
});

test('F2 RC40 — 펜듈럼 장식 DOM 0 · 반응 배지 = favor 부호(+1·−1)', OPTS, async () => {
  const { samples, seen } = await walk();
  const pend = samples.filter((s) => s.instrument === 'pendulum').map((s) => {
    const fav = Math.sign(judgeToday({ birth: s.birth, hour: s.hour, when: s.when }, {}).today.favor.value);
    return { when: s.when, fav, tilt: (seen.get(`pendulum@${s.when}`) || {}).tilt, badge: (seen.get(`pendulum@${s.when}`) || {}).badge };
  });
  assert.deepEqual(pend.map((p) => p.fav).sort(), [-1, 1], `★펜듈럼 표본이 +1·−1 한 쌍이 아니다 — ${JSON.stringify(pend)}`);
  for (const p of pend) {
    assert.deepEqual(p.tilt, { found: false }, 'RC40: acted decoration removed');
    assert.equal(p.badge, p.fav > 0 ? 'yes' : 'no', 'RC40: result sign retained');
  }
});

test('F3 RC41 걸음 ③ — 선택 안내 · 접근 이름을 가진 일곱 카드(도구 넷)', OPTS, async () => {
  const { SAMPLES, seen } = await walk();
  const q3 = ko.v2steps.rc41.tarotTitle;
  let checked = 0;
  for (const s of SAMPLES) {
    const got = seen.get(`${s.instrument}@${s.when}`) || {};
    /* ★★뽑기 전은 네 도구 모두 **걸음 ③ 화면**이다(2026-09-28 · `0311 §5` 2-b — 앞 판은 주사위만 · 컴프 `8a` 「다음」 → 4b~4d ④). */
    const pre = got.pre3;
    assert.ok(pre, `${s.instrument}: 뽑기 전 상태를 못 들었다`);
    assert.ok(hasExplained(pre.texts, q3), `★${s.instrument}: 뽑기 전에 {q3} 가 안 보인다`);
    assert.deepEqual(pre.picks, Array.from({length:7}, (_,i) => ({slot:String(i),label:ko.v2steps.rc41.back.replace('{n}',String(i+1))})));
    assert.ok(pre.texts.includes(ko.v2steps.rc41.chooseNow));
    assert.deepEqual(pre.buttons, ['1','2','3','4','5','6','7']);
    checked += 1;
  }
  assert.equal(checked, 4);
});

/* ── ★★RC16-D 이식(2026-09-28 · `0309 §9-4 (c)`) — 컴프 `8a`·`8b` 를 DOM 으로 잠근다 ─────────────
   ⚠️안 보는 것: 색·크기(캡처 `_workspace/0309/screens-8/`) · 주사위 눈의 **수가 값을 싣는가**(컴프가 그린 장식이다 —
   `{flow}` 는 지지 12 갈래라 눈 1~6 과 짝이 없다 · 눈은 그림이고 값은 반응 카드가 든다). */

test('F4 RC41 — 12면 주사위 · 동물 결과 · 의미와 오늘 행동 · 카드 고르기', OPTS, async () => {
  const { SAMPLES, seen } = await walk();
  const sample = SAMPLES.find(s => s.instrument === 'dice');
  const got = seen.get(`dice@${sample.when}`);
  const tr = judgeToday({birth:sample.birth,hour:sample.hour,when:sample.when}, {});
  const animal = ko.v2steps.rc41.animal[tr.flow.day.pillar.branch];
  assert.deepEqual(got.diceIdle, [{faces:1,text:ko.v2steps.rc41.dieLabel,label:ko.v2steps.rc41.dieLabel,disabled:false,visible:true}]);
  assert.deepEqual(got.idle.buttons, [ko.v2steps.rc41.dieLabel, ko.v2steps.rc41.roll]);
  assert.deepEqual(got.diceActed, [{faces:1,text:animal,label:ko.v2steps.rc41.dieResultLabel.replace('{animal}',animal),disabled:true,visible:true}]);
  assert.deepEqual(got.pre.buttons, [animal, ko.v2steps.rc41.toCards]);
  const flow = packValue('{flow}', `지지 ${tr.flow.day.pillar.branch}`);
  const interp = packValue('{interp}', `오늘 ② · ${tr.today.favor.band}`);
  assert.equal(got.react2.length,1);
  assert.deepEqual(got.react2[0].map(p=>p.text), [ko.v2steps.rc41.diceResult.replace('{animal}',animal),ko.v2steps.rc41.meaning,flow,ko.v2steps.rc41.doToday,interp]);
  assert.deepEqual(got.pre3.buttons, ['1','2','3','4','5','6','7']);
});

test('F5 ★★걸음 ④(컴프 `8b` · 25a) — ③ 과 **다른 화면** · 머리 카드 0 ·한 문장 · 오늘과 카드 · 카드 셋 · 버튼 = KR 공유 하나 · 숫자 0', OPTS, async (t) => {
  const { SAMPLES, seen } = await walk();
  const label4 = orderedStep4Label();
  const sig = packRows('{signal}').filter((r) => r.name.includes('오늘 ④'));
  const itp = packRows('{interp}').filter((r) => r.name.includes('오늘 ④'));
  const fin = packRows('{final}');
  const pos = packRows('{position}');
  assert.equal(sig.length, 3, '★재료표 오늘 ④ {signal} 이 셋이 아니다');
  assert.equal(itp.length, 3, '★재료표 오늘 ④ {interp} 이 셋이 아니다');
  const agrees = new Set();
  let checked = 0;
  for (const s of SAMPLES) {
    const got = seen.get(`${s.instrument}@${s.when}`) || {};
    const f = got.four;
    assert.ok(f, `${s.instrument}: 걸음 ④ 를 못 들었다`);
    const why = got.why;
    assert.ok(why, '펼친 근거 설명을 읽어야 한다');
    assert.deepEqual(f.signal, [], '근거 설명은 기본 접힘');
    assert.deepEqual(f.interp, [], '근거 설명은 기본 접힘');
    // ③ 과 다른 화면
    assert.deepEqual(f.visibleSteps, [4], `★${s.instrument}: 걸음 ④ 에 보이는 걸음이 ${f.visibleSteps} — ④ 하나여야 한다`);
    // 머리 카드 — ★판 RC38-UX 25a(0442 §2 C-7)로 걸음 ④ 머리 카드 자체가 없다(끝 화면에 진행 표시 0). 옛 「걸음 4 / 4」 알약 하나 → 0.
    assert.equal(got.head4.count, 0, `★${s.instrument}: 걸음 ④ 에 머리 알약이 남아 있다(25a = 0)`);
    // 버튼 = KR 설정의 공유 하나(꺼지면 0) · 점수 0 · 숫자 0(머리 걸음 수 밖)
    assert.deepEqual(f.buttons, STEP4_BUTTONS, `★${s.instrument}: 걸음 ④ 버튼 ${JSON.stringify(f.buttons)} ≠ ${JSON.stringify(STEP4_BUTTONS)}`);
    assert.equal(f.scoreNodes, 0, `★${s.instrument}: 걸음 ④ 에 점수 배지가 있다`);
    /* 2026-12-17 새 시안(결과 화면): 총운 점수·영역 점수·시간대 점수·행운 숫자는 `v2-today-result` 안에서만 숫자를 쓴다. 그 밖의 글자엔 숫자 0 을 그대로 지킨다. */
    const digits = f.texts.filter((p) => !p.cls.includes('v2-step__count') && !p.cls.includes('v2-today-result') && /[0-9]/.test(p.text));
    const heroScore = f.texts.find((p) => p.cls.includes('v2-today-result__score--hero'));
    assert.ok(heroScore && heroScore.text === ko.personDetail.todayScore.replace('{score}', heroScore.text.replace(/[^0-9]/g, '')), `★${s.instrument}: 걸음 ④ 머리 점수가 「{score}점」 꼴이 아니다 — ${heroScore && heroScore.text}`);
    assert.deepEqual(digits, [], `★${s.instrument}: 걸음 ④ 에 숫자 글자`);
    // 한 문장 · 오늘과 카드 · 풀이 — 같은 agree 로 짝이 맞는다
    assert.deepEqual(f.finalLabel, [ko.domain.overall], `★${s.instrument}: 걸음 ④ 머리 제목이 총운이 아니다`);
    assert.deepEqual(why.signalLabel, [label4], `★${s.instrument}: ④ 신호 라벨이 「${label4}」가 아니다`);
    assert.deepEqual(why.interpLabel, [ko.v2steps.interpLabel]);
    assert.equal(why.signal.length, 1);
    const si = sig.find((r) => r.value === why.signal[0]);
    assert.ok(si, `★${s.instrument}: ④ 신호가 재료표 오늘 ④ 세 줄 밖 — '${why.signal[0]}'`);
    const agree = si.name.split(' · ').pop();
    agrees.add(agree);
    assert.deepEqual(why.interp, [itp.find((r) => r.name.endsWith(`· ${agree}`)).value], `★${s.instrument}: ④ 풀이가 신호와 짝이 안 맞는다(${agree})`);
    const band = judgeToday({ birth: s.birth, hour: s.hour, when: s.when }, {}).today.favor.band;
    const want = fin.find((r) => r.name === `${agree} × ${band}`);
    assert.ok(want, `재료표에 {final} ${agree} × ${band} 가 없다`);
    /* 새 시안: 머리 카드가 오늘 점수·문장(fortune 팩)을 보여 주므로 옛 한 문장은 이 화면에 서지 않는다(재료표 행은 남아 있다는 것만 위에서 잰다). */
    assert.deepEqual(f.final, [], `★${s.instrument}: 걸음 ④ 에 옛 한 문장이 남았다`);
    // 작은 카드 셋 — 자리 이름 · 걸음 ③ 에서 뽑은 그 카드
    assert.deepEqual(f.miniPositions, Object.values(ko.v2steps.rc41.position));
    assert.deepEqual(f.miniNames.map((n,i) => `${n} ${got.deck[i].endsWith(ko.v2steps.rc41.reversed) ? ko.v2steps.rc41.reversed : ko.v2steps.rc41.upright}`), got.deck, `★${s.instrument}: 작은 카드 셋이 걸음 ③ 카드와 다르다`);
    checked += 1;
  }
  assert.equal(checked, 4);
  t.diagnostic('④ agree 표본: ' + [...agrees].join(', '));
});
