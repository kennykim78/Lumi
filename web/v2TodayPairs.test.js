/**
 * RC41 개정: 네 도구 × 12상태. 선택한 뒷면/이미지는 접근 이름을 값으로 읽는다.
 * 버튼 내부 글자는 버튼 계약으로 검증하고, 세 종류의 결함 주입으로 짝 검사가 살아 있음을 확인한다.
 * ★★오늘 면 「라벨만 있고 값이 없다」 잠금 — 판정 `0311 §5-2` 새 잠금(진짜 브라우저).
 *
 * ★**한 줄**: 도구 넷 × 걸음 넷(①·②·②반응·③전·③후·④)의 **보이는** 화면에서
 *   ⓐ 라벨마다 짝 값이 비어 있지 않다 · ⓑ 라벨 없는 한 글자 노드 0 · ⓒ 글자 없는 빈 상자(알약) 0.
 *
 * ★**왜 이 자가 있나**(`0311 §2-1` T1·T5 · 상위 조항): 걸음 ① 머리의 「화」·「수」 한 글자와
 *   만세력 ② 의 「해의 기둥 · 달의 기둥 · 날의 기둥」(값 0)은 **어떤 자도 보지 않던 축**이었다 —
 *   `v2TodayFace` F1 은 걸음 ②·③ 머리만 · `v2ReportParts` P1 은 리포트 문장↔부품만 봤다.
 *
 * ★**대조군은 화면 밖이다**(상수 ⑩): 라벨 어휘는 **디스크** i18n(`v2steps.*`)과 **재료표로 다시 계산한**
 *   팩 키(`{pillar_*}` · `{position}`)에서 뜬다. ⛔화면 모듈의 상수를 수입하지 않는다.
 *
 * ★**짝의 정의**(구조로 묻는다 · 클래스 이름을 안 본다):
 *   · 라벨 = 보이는 **글자 잎**(글자를 든 자식 요소가 없는 요소) 중 글자가 라벨 어휘인 것.
 *   · 짝 값 = 같은 부모 안에서 그 라벨 **바로 뒤에 보이는 형제** — 글자가 있고 라벨도 걸음 수도 아니어야 한다.
 *   · ★묶음 라벨(예외 목록 · 센다): **비었다**(2026-09-28 · `0313 §2` D3). 옛 판은 수정구 겉 줄 `v2steps.crystalOuter`
 *     하나를 묶음 머리로 넘겼다(「오늘 운」 → 「풀이」 → 값) — 그게 라벨 밑 라벨 결함이었다. 이제 「오늘 운」 ↔ 값 짝.
 *     ⛔규칙으로 일반화하지 않는다 — 일반화하면 만세력 「날의 기둥」 → 「풀이」 가 조용히 묶음으로 통과한다(첫 판 실측).
 *   · 라벨은 **버튼이 아니다** — 자리 이름 「다음」(`next`)과 넘김 손 「다음」이 같은 글자다(첫 판 실측 오탐 5).
 *   · 한 글자 = 글자 잎의 글자가 **한 자**이고 바로 앞 보이는 형제가 라벨이 아닌 것(버튼 제외).
 *   · 빈 상자 = 보이는 요소 중 바탕색·바탕그림·테두리가 있는데 글자 0 인 것.
 *     제외(센다): `aria-hidden` 안(장식 · 그림) · 걸음 칸(`4a` 네 칸 표시) · 버튼.
 *
 * ⚠️★**이 자가 안 보는 것**: 색·크기·여백(캡처) · 값의 **뜻**이 맞는가(배선은 F·S 시험들) · vi(스텁) ·
 *   **격자 틈**처럼 요소가 아닌 빈 자리(`0311 §6` — HEAD 의 「빈 흰 알약」은 요소가 아니라 격자 틈이었다 · 보고에 적는다) ·
 *   ★「타로」(`v2steps.tarotLabel`)는 **라벨로 안 센다** — 걸음 ③ 머리의 **도구 이름 자리**다(컴프 5a 「타로 · 고정」 =
 *   ② 의 `{instrument}` 자리 · 판정 0309 가 한 낱말로 정했다). 이 분류를 여기 적어 둔다(조용히 빼지 않는다).
 * ⚠️무겁다(브라우저 네 판). playwright 가 없으면 **건너뛴다**.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { material } from '../tools/measure/0234-step-material.mjs';
import { keysOf } from '../tools/measure/0214-copy-budget.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const pack = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
const ko = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8')).v2steps;

/** 재료표 한 슬롯의 값들 — ⛔지도(v2StepKeys)를 안 거친다. */
function slotValues(slot, names = null) {
  const table = material(400).table;
  const keys = keysOf().filter((k) => k.startsWith('step.'));
  assert.equal(table.length, keys.length, '★재료표 ↔ 키 행 수가 다르다(자리 짝이 깨진다)');
  return table.map((r, i) => ({ slot: String(r.slot), name: String(r.name), key: keys[i] }))
    .filter((r) => r.slot === slot && (!names || names.some((n) => r.name === n || r.name.endsWith(` · ${n}`))))
    .map((r) => pack[r.key]);
}

/** 라벨 어휘 — 디스크에서만 뜬다. */
function labelVocabulary() {
  const layers = [ko.layerToday, ko.layerMonth, ko.layerYear, ko.layerDaeun];
  const out = new Set([ko.instrumentLabel, ko.interpLabel, ko.rc41.oneLine, ko.step4Signal, ko.crystalOuter, ko.signalLabel]);
  for (const l of layers) {
    out.add(ko.layerSignal.replace('{layer}', l));
    out.add(ko.crystalInner.replace('{layer}', l));
  }
  /* 「걸음 n」 요약 라벨(컴프 4a · 4b ④) — i18n 에 있을 때만(없으면 그 노드도 없다). */
  if (typeof ko.stepName === 'string') for (let n = 1; n <= 4; n += 1) out.add(ko.stepName.replace('{n}', String(n)));
  for (const s of ['{pillar_y}', '{pillar_m}', '{pillar_d}', '{pillar_h}']) for (const v of slotValues(s)) out.add(v);
  for (const v of Object.values(ko.rc41.position)) out.add(v);
  for (const key of ['meaning','doToday','pictureLabel','cardMeaning','forMe']) out.add(ko.rc41[key]);
  for (const v of out) assert.equal(typeof v, 'string', '★라벨 어휘에 빈 칸이 있다');
  return [...out];
}

/** 걸음 수 글자(「걸음 n / 4」) — 값이 아니다. */
function countTexts() {
  return [1, 2, 3, 4].map((n) => ko.stepCount.replace('{n}', String(n)).replace('{total}', '4'));
}

/** 페이지 안에서 한 상태를 잰다 — ⛔클래스 이름을 안 본다(구조만). */
function measureInPage({ labels, counts, groupHeads }) {
  const LABELS = new Set(labels);
  const GROUP_HEADS = new Set(groupHeads);
  const COUNTS = new Set(counts);
  const root = document.querySelector('.v2-steps');
  const vis = (el) => {
    if (!el || !el.getClientRects || el.getClientRects().length === 0) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none';
  };
  const txt = (el) => (el.textContent || '').replace(/\s+/g, ' ').trim();
  const leaf = (el) => !!txt(el) && ![...el.children].some((c) => !!txt(c));
  const hiddenDeco = (el) => !!el.closest('[aria-hidden="true"]');
  const nextVis = (el) => { let n = el.nextElementSibling; while (n && !vis(n)) n = n.nextElementSibling; return n; };
  const prevVis = (el) => { let n = el.previousElementSibling; while (n && !vis(n)) n = n.previousElementSibling; return n; };
  const all = [...root.querySelectorAll('*')].filter(vis);
  const bad = [];
  let pairs = 0; let group = 0; let decoSkipped = 0; let namedImages = 0;
  /* ⛔버튼 글자는 라벨이 아니다 — 「다음」(자리 이름 `next`)과 「다음」(넘김 손)이 같은 글자다. */
  const isLabel = (el) => leaf(el) && el.tagName !== 'BUTTON' && !el.closest('button') && LABELS.has(txt(el));
  /* 2026-12-17 새 시안(결과 화면): 카드 제목 글자는 제목 줄(h2) 안쪽 칸이라 값은 제목 줄의 다음 형제다. */
  const hasValue = (lab) => {
    const n = nextVis(lab.closest('.v2-today-result__heading') || lab);
    if (!n) return false;
    const v = txt(n);
    /* 빈 alt = 장식 그림(v2Art 카드 뒷면) — 이름 있는 그림을 고른다. */
    const image = n.matches('img[alt]:not([alt=""]),[role=img][aria-label]') ? n : n.querySelector('img[alt]:not([alt=""]),[role=img][aria-label]');
    const namedImage = image && vis(image) && (image.getAttribute('alt') || image.getAttribute('aria-label'))?.trim();
    return !!namedImage || (!!v && !LABELS.has(v) && !COUNTS.has(v));
  };
  for (const el of all) {
    if (hiddenDeco(el)) continue;
    if (isLabel(el)) {
      if (hasValue(el)) { pairs += 1; continue; }
      const n = nextVis(el);
      if (GROUP_HEADS.has(txt(el)) && n && isLabel(n) && hasValue(n)) { group += 1; continue; }
      bad.push({ kind: 'label-no-value', text: txt(el), next: n ? txt(n) : null });
      continue;
    }
    /* 새 시안: 한 글자 띠 칩·영역/시간대 제목은 제목·값 자리 그 자체다(옛 걸음 ④ 에는 없던 것). 라벨 없는 한 글자 검사는 그 밖에만 건다. */
    if (leaf(el) && !el.closest('button') && !el.closest('.v2-today-result__chip,.v2-today-result__heading,.v2-today-result__slot h3') && [...txt(el)].length === 1) {
      const p = prevVis(el);
      if (!(p && isLabel(p))) bad.push({ kind: 'bare-one-letter', text: txt(el) });
    }
  }
  for (const el of all) {
    if (el === root || el.tagName === 'BUTTON' || el.closest('button')) continue;
    if (txt(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const cs = getComputedStyle(el);
    const bg = cs.backgroundColor;
    const painted = (bg && bg !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(bg))
      || (cs.backgroundImage && cs.backgroundImage !== 'none')
      || ['Top', 'Right', 'Bottom', 'Left'].some((s) => parseFloat(cs[`border${s}Width`]) > 0 && cs[`border${s}Style`] !== 'none');
    if (!painted) continue;
    /* 걸음 칸(네 칸 표시)의 칸 — 컴프 4a 가 그린 글자 없는 장식이다. 부모가 같은 크기 형제 넷을 든다. */
    const sibs = el.parentElement ? [...el.parentElement.children] : [];
    const isBarCell = sibs.length === 4 && sibs.every((s) => !txt(s) && s.getBoundingClientRect().height <= 4);
    // RC41 named images/back faces are content, not empty boxes; unnamed images still fail.
    /* 2026-12-17 새 시안: 점수 막대(role=meter + aria-label)는 이름 있는 그림과 같다 — 값(점수)은 줄 글자로 따로 서 있다. */
    const image = el.closest('img[alt],[role=img][aria-label],[role=meter][aria-label]');
    if (image && (image.getAttribute('alt') || image.getAttribute('aria-label'))?.trim()) { namedImages += 1; continue; }
    if (hiddenDeco(el) || isBarCell) { decoSkipped += 1; continue; }
    bad.push({ kind: 'empty-box', tag: el.tagName.toLowerCase(), w: Math.round(r.width), h: Math.round(r.height) });
  }
  return { bad, pairs, group, decoSkipped, namedImages };
}

/**
 * ★화면 사실 — 보이는 걸음 · 걸음 칸(찬 칸 / 전체) · 보이는 걸음 수 글자 · 「걸음 2」 요약 줄(라벨 · 값) · 보이는 버튼 ·
 * 뽑은 카드의 방향 알약 글자(0311 §5 2-b · 2-c 수락).
 * ⚠️걸음 칸은 `data-filled`(stepBar 의 계약)로 센다 — 색으로 세면 토큰이 바뀔 때 조용히 틀린다.
 */
function screenFacts({ stepName2, counts, cardLabels = [] }) {
  const vis = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const txt = (el) => (el.textContent || '').replace(/\s+/g, ' ').trim();
  const steps = [...document.querySelectorAll('.v2-steps [data-step]')].filter(vis);
  const step = steps[0] || null;
  const bars = step ? [...step.querySelectorAll('*')].filter((e) => vis(e) && e.children.length === 4
    && [...e.children].every((c) => !txt(c) && c.getBoundingClientRect().height <= 4)) : [];
  const leaves = step ? [...step.querySelectorAll('*')].filter((e) => vis(e) && txt(e) && ![...e.children].some((c) => txt(c))) : [];
  const summaries = leaves.filter((e) => txt(e) === stepName2).map((lab) => {
    let n = lab.nextElementSibling; while (n && !vis(n)) n = n.nextElementSibling;
    return { value: n ? txt(n) : null };
  });
  return {
    visibleSteps: steps.map((s) => Number(s.getAttribute('data-step'))),
    bar: bars.map((b) => ({ filled: [...b.children].filter((c) => c.getAttribute('data-filled') === '1').length, total: b.children.length })),
    countTexts: leaves.map(txt).filter((s) => counts.includes(s)),
    summaries,
    buttons: [...document.querySelectorAll('.v2-steps button:not([data-act="back"])')].filter(vis).map(txt),
    leaves: leaves.map(txt),
    actions: [...document.querySelectorAll('.v2-steps button:not([data-act="back"])')].filter(e => vis(e) && !e.disabled).map(txt),
    picks: [...document.querySelectorAll('.rc41-pick')].filter(vis).map(e=>({slot:e.dataset.slot,label:e.getAttribute('aria-label')})),
    reading: (() => {
      const r = document.querySelector('.rc41-reader');
      if (!r || !vis(r)) return null;
      return {index:Number(r.dataset.index),name:txt(r.querySelector('.rc41-name')),
        reversed:r.querySelector('img.rc41-card-image').dataset.reversed==='true',meaning:txt(r.querySelector('.v2-step__mean')),
        picture:txt(r.querySelector('.rc41-picture')),ordinary:txt(r.querySelector('.rc41-ordinary')),
        images:r.querySelectorAll('img:not([alt=""])').length,position:txt(r.querySelector('.rc41-read-title'))};
    })(),
    /* 라벨 잎의 **부모 카드** 안쪽 여백(계산값) — 걸음 ④ 「오늘 한 문장」 카드 ↔ 반응 카드(8-4). */
    /* 2026-12-17 새 시안: 걸음 ④ 머리 카드·영역 카드는 `.v2-today-result__hero/panel` 이다 — 계산 여백을 직접 잰다. */
    resultPadding: [...document.querySelectorAll('.v2-today-result__hero,.v2-today-result__panel')].filter(vis).map((e) => getComputedStyle(e).padding),
    cardPadding: Object.fromEntries(cardLabels.map((l) => {
      const lab = leaves.find((e) => txt(e) === l);
      return [l, lab ? getComputedStyle(lab.parentElement).padding : null];
    })),
  };
}

const STATES = Object.freeze({
  '1-step1': '①', '2-step2': '②', '3-step2-reaction': '②반응',
  '3p-step3-pre': '③전', '3p-pick-1':'③선택1', '3p-pick-2':'③선택2',
  '4-step3-card-0':'③읽기1', '4-step3-card-1':'③읽기2', '4-step3-card-2':'③읽기3',
  '4-step3': '③후', '5-step4': '④', '5-step4-why':'④근거',
});

let walked = null;
function walk() {
  walked ||= (async () => {
    const { browserWalk } = await import('../tools/measure/0282-browser-walk.mjs');
    const { SAMPLES } = await import('../tools/measure/0278-walk.mjs');
    const labels = labelVocabulary();
    const counts = countTexts();
    /* ★묶음 라벨 예외 0(2026-09-28 · `0313 §2` D3) — 수정구 「오늘 운」 → 「풀이」 → 값 이 **라벨 밑 라벨**이었다.
       「풀이」 라벨을 뺐으므로 예외 목록을 비운다(비워 둔 채 남기면 다음에 같은 꼴이 조용히 통과한다 — 목록은 빈 것으로 든다). */
    const groupHeads = [];
    const seen = [];
    const controls = [];
    const rows = await browserWalk(SAMPLES, {
      shots: false,
      outDir: mkdtempSync(join(tmpdir(), 'v2pairs-')),
      onStep: async (page, name) => {
        if (!STATES[name]) return;
        const inst = await page.locator('[data-instrument]').first().getAttribute('data-instrument');
        const got = await page.evaluate(measureInPage, { labels, counts, groupHeads });
        if (inst === 'dice' && name === '3p-step3-pre') {
          // Observe defects through the same meter, then remove only the injected node.
          for (const kind of ['bare-one-letter', 'empty-box', 'label-no-value']) {
            await page.evaluate(({kind, label}) => {
              const control = document.createElement('div'); control.id = 'rc41-pair-control';
              if (kind === 'bare-one-letter') control.textContent = 'X';
              if (kind === 'empty-box') {
                control.setAttribute('role','img');
                control.style.cssText = 'width:50px;height:50px;border:1px solid currentColor';
              }
              if (kind === 'label-no-value') {
                const p = document.createElement('p'); p.textContent = label; control.append(p);
              }
              document.querySelector('.v2-step--3').append(control);
            }, {kind, label:ko.rc41.forMe});
            try {
              const mutated = await page.evaluate(measureInPage, {labels, counts, groupHeads});
              controls.push({kind, detected:mutated.bad.some(b=>b.kind===kind)});
            } finally { await page.locator('#rc41-pair-control').evaluate(el=>el.remove()); }
          }
        }
        const screen = await page.evaluate(screenFacts, { stepName2: ko.stepName.replace('{n}', '2'), counts, cardLabels: [ko.rc41.oneLine, ko.step4Signal] });
        seen.push({ instrument: inst, state: STATES[name], ...got, screen });
      },
    });
    return { SAMPLES, rows, seen, controls };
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

test('L0 네 판 완주 — 못 걸으면 잠금이 뜻이 없다', OPTS, async (t) => {
  const { rows } = await walk();
  /* ★판마다 goto 판별 줄(`0323 §6-B ③` · RW 가족) — 부하에서 `page.goto` 가 넘치면 「늦음/안 보임」이 여기 선다.
     ⚠️단언이 아니다(판정 = 아래 완주) · 매 판 **찍기만** 한다. */
  const { gotoLine } = await import('../tools/measure/0282-browser-walk.mjs');
  for (const r of rows) t.diagnostic(`goto 판별 — ${gotoLine(r)}`);
  assert.equal(rows.length, 4);
  for (const r of rows) assert.equal(r.reached, 4, `${r.instrument}: 완주 못 함 — ${r.stop}`);
});

test('L1 ★★라벨만 있고 값이 없다 0 · 라벨 없는 한 글자 0 · 빈 상자 0 — 도구 넷 × 걸음 넷', OPTS, async (t) => {
  const { seen, controls } = await walk();
  assert.deepEqual(controls, ['bare-one-letter','empty-box','label-no-value'].map(kind=>({kind,detected:true})));
  const bad = seen.flatMap((s) => s.bad.map((b) => ({ at: `${s.instrument} ${s.state}`, ...b })));
  const tools = new Set(seen.map((s) => s.instrument));
  const states = new Set(seen.map((s) => s.state));
  t.diagnostic(`잰 상태 ${seen.length} · 도구 ${tools.size} · 걸음 상태 ${[...states].join(' ')}`);
  t.diagnostic(`짝 ${seen.reduce((a, s) => a + s.pairs, 0)} · 묶음 라벨(예외) ${seen.reduce((a, s) => a + s.group, 0)}`
    + ` · 장식 제외(예외) ${seen.reduce((a, s) => a + s.decoSkipped, 0)}`);
  t.diagnostic(`우는 자리 ${bad.length}: ${JSON.stringify(bad)}`);
  assert.equal(tools.size, 4, '★도구 넷을 다 안 쟀다');
  for (const st of Object.values(STATES)) assert.ok(states.has(st), `★걸음 상태 ${st} 를 안 쟀다`);
  assert.equal(seen.length, 4 * Object.keys(STATES).length, '네 도구의 선택·읽기·접힘/펼침 전수');
  t.diagnostic(`접근 이름 있는 이미지/뒷면 ${seen.reduce((n,s)=>n+s.namedImages,0)} · 버튼 내부 문자 제외`);
  assert.deepEqual(bad, [], `★라벨↔값 짝이 깨진 자리 ${bad.length}`);
});

/* ── ★★수락 2-b(`0311 §5` · T2 · §3 8-2) — 뽑기는 **따로 선 걸음 ③ 화면**에서만 · 네 도구 ─────────────
   「뽑기」가 보이는 화면 = 걸음 ③ 하나 · 걸음 칸 3/4 · 보이는 걸음 수 글자 = 「걸음 3 / 4」 뿐 · 「걸음 2」 요약 줄 1(값 있음).
   ② 반응 화면 = 버튼 「다음」 하나 · {q3}·「뽑기」 0. ⛔한 도구로 초록 금지 — 넷 다 잰다. */
test('A2 RC41 — 별도 걸음 ③ 일곱 선택지 · 3/4 · 요약 · ② 반응 뒤 카드 고르기', OPTS, async () => {
  const { seen } = await walk();
  const draw = ['1','2','3','4','5','6','7'];
  const count3 = ko.stepCount.replace('{n}', '3').replace('{total}', '4');
  const q3 = ko.rc41.tarotTitle;
  assert.equal(typeof q3, 'string', '재료표에서 {q3} · today 를 못 집었다');
  const withDraw = seen.filter((s) => s.state === '③전');
  assert.deepEqual([...new Set(withDraw.map((s) => s.instrument))].sort(), ['almanac', 'crystal', 'dice', 'pendulum'],
    '★「뽑기」가 선 화면을 네 도구에서 다 못 봤다');
  for (const s of withDraw) {
    const at = `${s.instrument} ${s.state}`;
    assert.equal(s.state, '③전', `★${at}: 「뽑기」가 걸음 ③ 뽑기 전 밖에 섰다`);
    assert.deepEqual(s.screen.visibleSteps, [3], `★${at}: 보이는 걸음이 ${s.screen.visibleSteps}`);
    assert.deepEqual(s.screen.bar, [{ filled: 3, total: 4 }], `★${at}: 걸음 칸이 3/4 가 아니다 — ${JSON.stringify(s.screen.bar)}`);
    assert.deepEqual(s.screen.countTexts, [count3], `★${at}: 보이는 걸음 수 글자가 「${count3}」 하나가 아니다`);
    assert.equal(s.screen.summaries.length, 1, `★${at}: 걸음 2 요약 줄이 ${s.screen.summaries.length}`);
    assert.ok(s.screen.summaries[0].value, `★${at}: 걸음 2 요약 줄 값이 비었다`);
    assert.ok(hasExplained(s.screen.leaves, q3), `★${at}: {q3} 가 안 보인다`);
    assert.deepEqual(s.screen.picks, Array.from({length:7},(_,i)=>({slot:String(i),label:ko.rc41.back.replace('{n}',String(i+1))})));
    assert.deepEqual(s.screen.buttons, draw, `★${at}: 버튼이 「뽑기」 하나가 아니다`);
  }
  const react = seen.filter((s) => s.state === '②반응');
  assert.equal(react.length, 4, '② 반응을 네 도구에서 다 못 봤다');
  for (const s of react) {
    assert.deepEqual(s.screen.actions, [ko.rc41.toCards], `★${s.instrument} ② 반응: 버튼이 「${ko.next}」 하나가 아니다 — ${s.screen.buttons}`);
    assert.equal(hasExplained(s.screen.leaves, q3), false, `★${s.instrument} ② 반응: {q3} 가 ② 화면에 섰다`);
    assert.deepEqual(s.screen.bar, [{ filled: 2, total: 4 }], `★${s.instrument} ② 반응: 걸음 칸이 2/4 가 아니다`);
  }
  /* 뽑은 뒤(③후) 요약 줄은 내려간다(5a ②). */
  for (const s of seen.filter((x) => x.state === '③후')) {
    assert.equal(s.screen.summaries.length, 0, `★${s.instrument} ③후: 걸음 2 요약 줄이 남았다`);
  }
});

/* ── ★★수락 2-c(`0311 §5` · T3 · §3 8-3) — 뽑은 뒤 방향 알약 = 3 · 정·역 섞인 표본 + 전부 정방향 표본 ─────────────
   기대 방향은 **엔진**에서 따로 다시 계산한다(덱 순서 + judgeToday · 화면 함수 0). ⛔한 표본으로 초록 금지 —
   정·역 섞인 판 하나 이상 · 전부 정방향 판 하나 이상이 표본에 있는지부터 단언한다.
   뽑기 전 = 카드 뒷면 셋(aria-hidden 줄 1) · 뽑은 뒤 = 뒷면 0 · 「다음」(③→④) 유지. */
test('A3 RC41 — 세 장을 각각 읽고 정역·그림·자리 검증 · 마지막에만 ④로', OPTS, async (t) => {
  const { SAMPLES, seen } = await walk();
  const { judgeToday } = await import('../engine/judge.js');
  const { deckOrder } = await import('../engine/tarot2/spread.js');
  const kinds = [];
  let checked = 0;
  for (const sample of SAMPLES) {
    const picks = deckOrder(`p:${sample.birth}`, sample.when).slice(0,3);
    const trace = judgeToday({birth:sample.birth,hour:sample.hour,when:sample.when}, {tarot:{spread:'today-3',picks}});
    const reversals = trace.tarot.positions.map(p=>p.reversed);
    kinds.push(reversals.every(v=>!v) ? 'allUp' : reversals.some(v=>!v) ? 'mixed' : 'allRev');
    for (const [index, position] of trace.tarot.positions.entries()) {
      const row = seen.find(s=>s.instrument===sample.instrument && s.state===`③읽기${index+1}`);
      assert.ok(row, `${sample.instrument}: reading ${index+1} missing`);
      const read = row.screen.reading;
      assert.equal(read.index,index); assert.equal(read.images,1);
      assert.equal(read.reversed,position.reversed);
      assert.equal(read.position,Object.values(ko.rc41.position)[index]);
      const copy = ko.rc41.cards[position.card.id];
      assert.equal(read.name,`${JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/tarot.json'), 'utf8'))[`tarot.${position.card.id}.display.name`]} ${position.reversed ? ko.rc41.reversed : ko.rc41.upright}`);
      assert.equal(read.picture,copy.picture);
      assert.equal(read.ordinary,position.reversed ? copy.reversed : copy.upright);
      assert.deepEqual(row.screen.actions,[index<2 ? ko.rc41.nextCard : ko.next]);
      assert.equal(row.screen.picks.length,0);
      checked++;
    }
  }
  assert.equal(checked,12);
  t.diagnostic(`방향 표본 ${kinds.join(',')}`);
  assert.ok(kinds.includes('mixed')); assert.ok(kinds.includes('allUp'));
});

/* ── ★★D5 카드 뜻(`0313 §2` · §5 2-c · 09장 §2 46행 · 컴프 `10c` 뽑은 뒤) — 카드마다 뜻 한 줄 ─────────────
   「라벨만·값 없음」 잠금의 짝: 뽑은 뒤 카드 셋 각각의 **뜻**(`positions[].meaningKey` 의 팩 글자)이 화면에 보인다.
   기대 뜻은 **엔진 + 디스크 팩**에서 따로 다시 계산한다(덱 순서 + judgeToday · 화면 함수 0 · A3 와 같은 길).
   ⛔`display.head` 로 갈음 금지(08장 57행) — 뜻 글자가 머리 글자와 같으면 운다. 「뜻」 라벨 글자 0(§11-2).
   조합 한 줄(`tarot.combos`)은 **자리째 없다**(문구 미집필) — 이 시험은 그것을 안 본다. */
test('A5 ★★걸음 ③ 뽑은 뒤 카드마다 뜻 한 줄 — 네 도구 × 카드 셋 · 뜻 = 엔진 meaningKey 의 팩 글자', OPTS, async (t) => {
  const { SAMPLES, seen } = await walk();
  const { judgeToday } = await import('../engine/judge.js');
  const { deckOrder } = await import('../engine/tarot2/spread.js');
  const tarot = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/tarot.json'), 'utf8'));
  const missing = [];
  let cards = 0;
  for (const s of SAMPLES) {
    const picks = deckOrder(`p:${s.birth}`, s.when).slice(0, 3);
    const tr = judgeToday({ birth: s.birth, hour: s.hour, when: s.when }, { tarot: { spread: 'today-3', picks } });
    for (const [index,p] of tr.tarot.positions.entries()) {
      const after = seen.find(x=>x.instrument===s.instrument && x.state===`③읽기${index+1}`);
      assert.ok(after, `${s.instrument}: card ${index+1} missing`);
      assert.equal(after.screen.leaves.includes('뜻'), false, '뜻 라벨 0');
      cards += 1;
      const mean = tarot[p.meaningKey];
      assert.equal(typeof mean, 'string', `★팩에 뜻이 없다 — ${p.meaningKey}`);
      assert.notEqual(mean, tarot[`tarot.${p.card.id}.display.head`], `★${p.meaningKey}: 뜻이 display.head 와 같다`);
      if (!after.screen.leaves.includes(mean)) missing.push(`${s.instrument} ${p.id} ${p.meaningKey}`);
    }
  }
  t.diagnostic(`카드 ${cards} · 뜻 없는 카드 ${missing.length}: ${missing.join(' | ')}`);
  assert.equal(cards, SAMPLES.length * 3, '★카드 수가 표본 × 3 이 아니다');
  assert.deepEqual(missing, [], `★뜻 없는 카드 ${missing.length}/${cards}`);
});

/* ── ★★D6 요약 줄(`0313 §2` · §5 2-d · 09장 §2-e 정정) — 걸음 2 요약 줄의 도구 조각 = **도구 이름** ─────────────
   기대 이름 = **09장 §3 154행**(「**`dice`**(주사위)」 꼴 — 장이 정본 · 화면 상수 수입 0).
   ⛔도구 설명 문장(`{instrument}` 문장 · 재료표 `{instrument}` 슬롯 값)은 요약 줄에 0 — 말줄임이 결과를 자른다. */
test('A6 ★★③전 걸음 2 요약 줄 첫 조각 = 도구 이름(09장 154행) · 도구 문장 0 — 네 도구', OPTS, async () => {
  const { seen } = await walk();
  const ch09 = readFileSync(join(ROOT, '.Lumi_doc/spec-v2/09-domain-experience-projection.md'), 'utf8');
  const idLine = ch09.split('\n').filter((l) => l.includes('**도구 id 넷**'));
  assert.equal(idLine.length, 1, `09장에서 도구 id 줄이 ${idLine.length} 개`);
  const NAME = Object.fromEntries([...idLine[0].matchAll(/\*\*`(dice|pendulum|crystal|almanac)`\*\*\(([^)]+)\)/g)].map((m) => [m[1], m[2]]));
  assert.deepEqual(Object.keys(NAME).sort(), ['almanac', 'crystal', 'dice', 'pendulum'], '★09장에서 도구 이름 넷을 못 읽었다');
  const sentences = slotValues('{instrument}');
  assert.equal(sentences.length, 4, '재료표 {instrument} 문장이 넷이 아니다');
  const pre = seen.filter((s) => s.state === '③전');
  assert.equal(pre.length, 4, '③전을 네 도구에서 다 못 봤다');
  for (const s of pre) {
    const v = s.screen.summaries[0] && s.screen.summaries[0].value;
    assert.ok(v, `★${s.instrument}: 요약 줄 값이 없다`);
    /* 0451③ 요약 조각은 줄바꿈으로 잇는다(`summaryText`) — 글자 모음에선 공백으로 접힌다. 첫 조각 = 이름 뒤에 공백(또는 끝). */
    assert.equal(v === NAME[s.instrument] || v.startsWith(`${NAME[s.instrument]} `) ? NAME[s.instrument] : v.split(' · ')[0], NAME[s.instrument], `★${s.instrument}: 요약 줄 첫 조각이 도구 이름 「${NAME[s.instrument]}」 이 아니다 — 「${v}」`);
    for (const sen of sentences) assert.equal(v.includes(sen), false, `★${s.instrument}: 요약 줄에 도구 문장이 섰다 — 「${sen}」`);
  }
});

/* ── ★★수락 2-f 8-4(`0311 §3` 8-4 · §10-4) — 걸음 ④ 「오늘 한 문장」 카드 여백 = 반응 카드 여백(20 · space-card) ─────
   계산값으로 잰다(토큰 이름이 아니라 **화면에 선 여백**). 앞 판은 26/22(space-screen)였다. */
test('A4 ★★걸음 ④ 한 문장 카드 여백 = 반응 카드 여백 — 네 도구', OPTS, async () => {
  const { seen } = await walk();
  const four = seen.filter((s) => s.state === '④근거');
  assert.equal(four.length, 4, '걸음 ④ 를 네 도구에서 다 못 봤다');
  for (const s of four) {
    const p = s.screen.cardPadding;
    const rp = s.screen.resultPadding;
    assert.ok(p[ko.step4Signal] && rp.length >= 2, `${s.instrument}: 카드를 못 찾았다 — ${JSON.stringify({ p, rp })}`);
    /* 그림 자리가 있는 카드는 왼쪽을 더 둔다(88px) — 위·오른쪽·아래 세 변만 같아야 한다. */
    for (const pad of rp) assert.equal(pad.split(' ').slice(0, 3).every((x) => x === p[ko.step4Signal]), true, `★${s.instrument}: 결과 카드 여백 ${pad} ≠ 반응 카드 ${p[ko.step4Signal]}`);
  }
});
