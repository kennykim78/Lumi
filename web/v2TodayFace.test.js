/**
 * 오늘 면(v2 · 문 뒤 라우트) 옷 셋 잠금 — ★판정 `0309 §3` 2 의 수락 셋을 **진짜 브라우저**로 잰다.
 *
 *   ① 도구 넷 × 걸음 ②·③ 머리 카드 — **한 덩어리 알약 안에** 글자가 다 있고 빈 칸이 0 이다(DOM 텍스트).
 *   ② 펜듈럼 표본 +1 하나 · −1 하나 — 추의 computed transform 회전 부호 = `today.favor` 부호.
 *      ⛔같은 부호 둘로 초록 금지 — 두 표본의 부호가 **서로 다른지**부터 단언한다.
 *   ③ 걸음 ③ **뽑기 전** 상태 — `{q3}` 문장과 「뽑기」가 보인다(09장 §3 배치: 걸음 ③ = `{q3}`).
 *
 * ★**대조군은 화면 밖이다**(상수 ⑩): 팩 값은 디스크에서 **재료표로 다시 계산한 키**로 읽고,
 *   「타로」는 **판정 파일의 낫표**에서 집는다. ⛔화면 함수로 기대값을 만들지 않는다.
 * ★**걸음은 사람의 입력으로만 간다** — `0282-browser-walk` 를 그대로 타고 `onStep` 으로 듣기만 한다.
 *
 * ⚠️★**이 자가 안 보는 것**: 색·크기·여백(사람이 캡처로 본다) · vi(스텁) · 다른 면 ·
 *   걸음 ④(머리 카드가 컴프에 없다) · 회전의 **크기**(부호만 잰다 — 12deg 는 컴프 4b ② 값).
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
    const texts = [...document.querySelectorAll('.v2-steps p')].filter(vis).map((p) => p.textContent.trim());
    const buttons = [...document.querySelectorAll('.v2-steps button')].filter(vis).map((b) => b.textContent.trim());
    return { texts, buttons };
  });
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
        if (!['2-step2', '3-step2-reaction', '4-step3'].includes(name)) return;
        const inst = await page.locator('[data-instrument]').first().getAttribute('data-instrument');
        /* 시계는 표본의 날에 고정돼 있다(walk) — 로컬 날짜로 판을 가른다. */
        const day = await page.evaluate(() => {
          const d = new Date();
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        });
        const key = `${inst}@${day}`;
        const got = seen.get(key) || {};
        if (name === '2-step2') got.head2 = await headCard(page, 2);
        if (name === '3-step2-reaction') {
          got.pre = await visibleState(page);
          if (inst === 'pendulum') got.tilt = await pendulumSign(page);
        }
        if (name === '4-step3') got.head3 = await headCard(page, 3);
        seen.set(key, got);
      },
    });
    return { SAMPLES, samples, rows, seen };
  })();
  return walked;
}

const OPTS = { skip: SKIP, timeout: 240000 };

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

test('F2 ★펜듈럼 기울기 = favor 부호 — +1·−1 표본 각각(⛔같은 부호 둘 금지)', OPTS, async () => {
  const { samples, seen } = await walk();
  const pend = samples.filter((s) => s.instrument === 'pendulum').map((s) => {
    const fav = Math.sign(judgeToday({ birth: s.birth, hour: s.hour, when: s.when }, {}).today.favor.value);
    return { when: s.when, fav, tilt: (seen.get(`pendulum@${s.when}`) || {}).tilt };
  });
  assert.deepEqual(pend.map((p) => p.fav).sort(), [-1, 1], `★펜듈럼 표본이 +1·−1 한 쌍이 아니다 — ${JSON.stringify(pend)}`);
  for (const p of pend) {
    assert.ok(p.tilt && p.tilt.found, `펜듈럼 ${p.when}: 추를 못 찾았다`);
    assert.equal(p.tilt.sign, p.fav, `★펜듈럼 ${p.when}: 회전 부호 ${p.tilt.sign}(${p.tilt.tf}) ≠ favor ${p.fav}`);
  }
});

test('F3 ★걸음 ③ 뽑기 전 — {q3} 문장과 「뽑기」가 보인다(도구 넷)', OPTS, async () => {
  const { SAMPLES, seen } = await walk();
  const q3 = packValue('{q3}', 'today');
  const drawCta = ko.v2steps.drawCta;
  let checked = 0;
  for (const s of SAMPLES) {
    const pre = (seen.get(`${s.instrument}@${s.when}`) || {}).pre;
    assert.ok(pre, `${s.instrument}: 뽑기 전 상태를 못 들었다`);
    assert.ok(pre.texts.includes(q3), `★${s.instrument}: 뽑기 전에 {q3} 가 안 보인다`);
    assert.ok(pre.buttons.includes(drawCta), `★${s.instrument}: 뽑기 전에 「${drawCta}」가 안 보인다`);
    checked += 1;
  }
  assert.equal(checked, 4);
});
