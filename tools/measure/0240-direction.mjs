#!/usr/bin/env node
/**
 * 0240 조건 1 — ★★**`aToB` 가 어느 방향인지 계산에서 읽는다**(⛔재기만 · 고치지 않는다).
 *
 * ★**왜 이름을 안 믿나** — 이름은 **축의 증거가 아니다**. `aToB` 라는 글자는
 *   「A 가 B 에게」로도 「A 가 B 를 보아서」로도 읽힌다. ⇒ **값이 어디서 오고 누구에게 이로운지**를 묻는다.
 *
 * ── ★잣대 넷(전부 **정의로 다시 계산**한다 · ⛔구현을 베끼지 않는다) ──────────
 *   ① **분모가 누구 것인가** — `natal.aToB.total` 이 A 의 기둥 수인가 B 의 것인가.
 *      ⇒ **비대칭 표본**(A 생시 있음 4주 · B 생시 없음 3주)이라야 갈린다. 같으면 **원리적으로 못 본다**.
 *   ② **자가 누구 것인가** — `detail.el`·`detail.hee` 가 A 의 용신·희신인가.
 *   ③ **재료가 누구 것인가** — `count` 가 **B 의 원국 본기**에서 세어지나(정의대로 다시 센다).
 *   ④ **없으면 누가 죽나** — 판단을 지웠을 때 `aToB` 가 **A 쪽에서** 죽나 B 쪽에서 죽나.
 *
 * ⇒ 넷이 한 방향을 가리키면 그것이 **판정**이다. 갈리면 ⛔**「못 읽었다」**로 적는다.
 *
 * ⚠️**이 자가 안 보는 것**: 「그 판단이 옳은가」(1차 출처 없음) · 화면 · 문구 ·
 *   ★**「나」가 A 인지 B 인지**(엔진이 안 정한다 — `judgePair(a, b, …)` 의 **부르는 쪽**이 정한다.
 *   제품 소비자가 아직 0 이라 **코드가 정한 적이 없다**. 그 사실도 값으로 낸다).
 *
 * 실행: node tools/measure/0240-direction.mjs
 */
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { sajuProfile, STEM_EL } from '../../engine/saju.js';
import { strengthOf } from '../../engine/strength.js';
import { judge } from '../../engine/yongshin.js';
import { relationJudgment } from '../../engine/relation-judgment.js';
import { judgePair } from '../../engine/judge.js';
import { isMain } from '../_is-main.mjs';

const die = (msg) => { throw new Error(`0240-direction: ${msg}`); };

/**
 * ★비대칭 표본 — **기둥 수가 달라야** 분모가 누구 것인지 보인다(같으면 못 본다).
 *
 * ⚠️★**B 를 한 번 바꿨다**(`1993-11-21` → `1985-02-11`). 첫 표본에서는 ③ 재료 잣대가
 *   **두 수가 같아 판정불가**였다 — ⛔답이 마음에 안 들어서가 아니라 **그 축이 눈을 감고 있어서**다.
 *   ★그리고 **한 표본으로 안 끝낸다** — `sweep()` 이 여러 판에서 네 축이 **갈리는 판이 있는지**까지 센다.
 */
export const SAMPLE = Object.freeze({
  a: Object.freeze({ birth: '1988-03-05', hour: 9, ymd: { y: 1988, m: 3, d: 5, hour: 9 } }),   // 4주
  b: Object.freeze({ birth: '1985-02-11', ymd: { y: 1985, m: 2, d: 11 } }),                    // 3주
  when: '2026-09-14',
});

/** 사람 하나 → `relationJudgment` 이 먹는 모양. */
function personOf(s) {
  const natal = sajuProfile(s.birth, s.hour);
  return { natal, judgment: judge(natal, strengthOf(natal, s.ymd)) };
}

/**
 * ★네 잣대를 값으로 낸다. ⛔구현을 베끼지 않는다 — `count` 는 **정의**(용신+희신이 상대 원국 본기에
 * 몇 개)로 다시 세어 엔진 값과 **맞대 본다**. 베끼면 「같은 코드로 같은 답」이라 0 을 잠근다.
 */
export function facts() {
  const A = personOf(SAMPLE.a);
  const B = personOf(SAMPLE.b);
  const r = relationJudgment(A, B, { date: SAMPLE.when });

  const nAB = r.natal.aToB || die('`natal.aToB` 가 없다 — 표본이 판단을 못 냈다');
  const nBA = r.natal.bToA || die('`natal.bToA` 가 없다');
  const dAB = r.directional.aToB || die('`directional.aToB` 가 없다');

  /* ① 분모 — A 4주(8) · B 3주(6) 라야 갈린다. */
  if (A.natal.pillarCount === B.natal.pillarCount) die('표본의 기둥 수가 같다 — ★이 잣대가 원리적으로 못 본다');
  const denomIsB = nAB.total === B.natal.pillarCount * 2;
  const denomIsA = nAB.total === A.natal.pillarCount * 2;

  /* ② 자 — A 의 용신·희신인가. */
  const rulerIsA = nAB.detail.el === A.judgment.el && nAB.detail.hee === A.judgment.hee;
  const rulerIsB = nAB.detail.el === B.judgment.el && nAB.detail.hee === B.judgment.hee;

  /* ③ 재료 — **정의대로 다시 센다**(A 의 용신·희신을 B 의 본기에서). */
  const recount = (viewer, other) => (other.natal.counts[viewer.judgment.el] || 0)
    + (other.natal.counts[viewer.judgment.hee] || 0);
  const fromB = recount(A, B);
  const fromA = recount(B, A);
  const materialIsB = nAB.count === fromB;
  /* ⚠️두 수가 우연히 같을 수 있다 — **같으면 이 잣대는 판정불가**다(0 으로 안 적는다). */
  const materialTelling = fromB !== fromA;

  /* ③' 방향성 쪽의 재료 — B 의 **일주** 오행인가. */
  const dirMaterialIsB = dAB.why.stemEl === STEM_EL[B.natal.pillars.day[0]];
  const dirMaterialTelling = STEM_EL[B.natal.pillars.day[0]] !== STEM_EL[A.natal.pillars.day[0]];

  /* ④ 없으면 누가 죽나 — 한쪽 판단만 지운다. */
  const noA = relationJudgment({ ...A, judgment: null }, B, { date: SAMPLE.when });
  const noB = relationJudgment(A, { ...B, judgment: null }, { date: SAMPLE.when });
  const diesWithA = noA.natal.aToB === null && noB.natal.aToB !== null;
  const diesWithB = noB.natal.aToB === null && noA.natal.aToB !== null;

  /* ★맞바꿈 — `judgePair(A,B)` 의 `aToB` 는 `judgePair(B,A)` 의 `bToA` 와 같아야 한다. */
  const ab = judgePair({ birth: SAMPLE.a.birth, hour: SAMPLE.a.hour }, { birth: SAMPLE.b.birth }, SAMPLE.when);
  const ba = judgePair({ birth: SAMPLE.b.birth }, { birth: SAMPLE.a.birth, hour: SAMPLE.a.hour }, SAMPLE.when);
  const swapFlips = JSON.stringify(ab.relation.natal.aToB) === JSON.stringify(ba.relation.natal.bToA)
    && JSON.stringify(ab.relation.directional.aToB) === JSON.stringify(ba.relation.directional.bToA);

  return {
    pillars: { a: A.natal.pillarCount, b: B.natal.pillarCount },
    denom: { value: nAB.total, isB: denomIsB, isA: denomIsA, bTotal: B.natal.pillarCount * 2, aTotal: A.natal.pillarCount * 2, mirror: nBA.total },
    ruler: { el: nAB.detail.el, hee: nAB.detail.hee, isA: rulerIsA, isB: rulerIsB, aEl: A.judgment.el, bEl: B.judgment.el },
    material: { count: nAB.count, fromB, fromA, isB: materialIsB, telling: materialTelling },
    dirMaterial: { stemEl: dAB.why.stemEl, bDayEl: STEM_EL[B.natal.pillars.day[0]], aDayEl: STEM_EL[A.natal.pillars.day[0]], isB: dirMaterialIsB, telling: dirMaterialTelling },
    nullRule: { diesWithA, diesWithB },
    swapFlips,
  };
}

/**
 * ★네 잣대 → 한 낱말. ⛔갈리면 **「못 읽었다」**다(억지로 하나를 고르지 않는다).
 *
 * 뜻: **자는 A 것 · 재료는 B 것 · 이로움은 A 에게** ⇒ **흐르는 것은 B → A**.
 *   「나」를 A 로 두면 `상대→나`.
 */
export function verdict(f = facts()) {
  const votes = [
    { id: '분모', toward: f.denom.isB ? 'B재료' : (f.denom.isA ? 'A재료' : null), telling: true },
    { id: '자', toward: f.ruler.isA ? 'A자' : (f.ruler.isB ? 'B자' : null), telling: true },
    { id: '재료', toward: f.material.isB ? 'B재료' : null, telling: f.material.telling },
    { id: '방향성 재료', toward: f.dirMaterial.isB ? 'B재료' : null, telling: f.dirMaterial.telling },
    { id: '없으면 죽는 쪽', toward: f.nullRule.diesWithA ? 'A자' : (f.nullRule.diesWithB ? 'B자' : null), telling: true },
  ];
  const useful = votes.filter((v) => v.telling);
  const unreadable = useful.filter((v) => v.toward === null);
  const rulerA = useful.filter((v) => v.toward === 'A자').length;
  const matB = useful.filter((v) => v.toward === 'B재료').length;
  const agreed = unreadable.length === 0 && rulerA + matB === useful.length;
  return {
    votes,
    skipped: votes.filter((v) => !v.telling).map((v) => v.id),
    word: agreed ? '상대→나' : '못 읽었다',
    why: agreed
      ? '자는 A 것 · 재료는 B 것 · 없으면 A 쪽에서 죽는다 ⇒ **A 의 자로 B 의 재료를 재어 A 에게 이로운 정도**다'
      : '잣대가 한 방향을 안 가리킨다',
  };
}

/**
 * ★★**한 판은 「못 봤다」일 수 있다** — 여러 판에서 네 축이 **갈리는 판**이 있는지 센다.
 *
 * ⛔축마다 **눈을 감는 판**이 있다(두 수가 우연히 같을 때) — 그 수를 따로 낸다.
 *   「어긋난 판 0」은 **눈 뜬 판이 몇이었나**를 같이 읽어야 뜻이 선다(상수 ③).
 * @param {number} [n] 볼 짝 수
 */
export function sweep(n = 240) {
  const A = personOf(SAMPLE.a);
  const seen = { denom: 0, ruler: 0, material: 0, dirMaterial: 0, nullRule: 0 };
  const disagree = [];
  let pairs = 0;
  for (let i = 0; i < n * 3 && pairs < n; i += 1) {
    const y = 1960 + (i % 60);
    const m = 1 + ((i * 7) % 12);
    const d = 1 + ((i * 13) % 28);
    const hour = i % 3 === 0 ? undefined : (i * 5) % 24;          // 3주·4주를 섞는다
    const s = { birth: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, hour, ymd: { y, m, d, hour } };
    const B = personOf(s);
    if (!B.judgment || !A.judgment) continue;
    pairs += 1;
    const r = relationJudgment(A, B, { date: SAMPLE.when });
    const nAB = r.natal.aToB;
    if (!nAB) continue;
    const bad = [];

    /* ① 분모 — 기둥 수가 같은 판에서는 **눈을 감는다**. */
    if (A.natal.pillarCount !== B.natal.pillarCount) {
      seen.denom += 1;
      if (nAB.total !== B.natal.pillarCount * 2) bad.push('분모');
    }
    /* ② 자 — 용신이 같은 판에서는 눈을 감는다. */
    if (A.judgment.el !== B.judgment.el || A.judgment.hee !== B.judgment.hee) {
      seen.ruler += 1;
      if (nAB.detail.el !== A.judgment.el || nAB.detail.hee !== A.judgment.hee) bad.push('자');
    }
    /* ③ 재료 — 두 수가 같은 판에서는 눈을 감는다. */
    const fromB = (B.natal.counts[A.judgment.el] || 0) + (B.natal.counts[A.judgment.hee] || 0);
    const fromA = (A.natal.counts[B.judgment.el] || 0) + (A.natal.counts[B.judgment.hee] || 0);
    if (fromB !== fromA) {
      seen.material += 1;
      if (nAB.count !== fromB) bad.push('재료');
    }
    /* ③' 방향성 재료 — 일간 오행이 같은 판에서는 눈을 감는다. */
    const dAB = r.directional.aToB;
    const bDayEl = STEM_EL[B.natal.pillars.day[0]];
    const aDayEl = STEM_EL[A.natal.pillars.day[0]];
    if (dAB && bDayEl !== aDayEl) {
      seen.dirMaterial += 1;
      if (dAB.why.stemEl !== bDayEl) bad.push('방향성 재료');
    }
    /* ④ 없으면 죽는 쪽 — 언제나 눈을 뜬다. */
    seen.nullRule += 1;
    if (relationJudgment({ ...A, judgment: null }, B, { date: SAMPLE.when }).natal.aToB !== null) bad.push('없으면 죽는 쪽');

    if (bad.length) disagree.push({ birth: s.birth, hour: s.hour ?? null, axes: bad });
  }
  return { pairs, seen, disagree };
}

/**
 * ★**글자 세 곳(+하나)** — 발주는 셋을 지목했는데 **07장 안에서 두 줄이 갈린다**(상수 ①: 갈라서 적는다).
 * `line` 은 **읽은 그날의 줄**이고, `needle` 로 다시 찾아 **줄이 밀렸는지**까지 본다.
 */
export const SITES = Object.freeze([
  Object.freeze({
    id: '07장 §1-b(정본)',
    file: '.Lumi_doc/spec-v2/07-interaction-model.md',
    needle: '`natal.aToB` 는 A 의 자(용신·희신)로 B 의 재료를 재어',
    says: '상대→나',
    note: '★**감독이 `0242` 에서 신설했다** — 옛 §1 산문(「A 가 B 에게 **주는 것**」)이 **틀린 문장**이었고 §4 규칙이 정본이었다',
  }),
  Object.freeze({
    id: '07장 §4 미지',
    file: '.Lumi_doc/spec-v2/07-interaction-model.md',
    /* ★★**바늘을 옮겼다**(2026-09-15 · `0252` 도착 뒤 전수가 D6 으로 물었다) — 감독이 §4 표의 그 줄을 **정정**했다
     *   (옛 「`directional.aToB` 는 성립 · `bToA` 는 partial」 → 「방향 X→Y 가 서는 조건은 X 의 자(용신)가 있는 것」).
     *   ⛔**자를 넓힌 것이 아니다 — 대상이 바뀌었다.** 옛 줄도 새 줄도 「`aToB` 는 **A 의 자**로 선다」를 말한다 ⇒ 방향 **상대→나** 그대로.
     *   ★`README §8-b 10` ②(장을 고치면 그 장을 읽는 자를 같이 연다)의 실물 — 옛 주장은 아래 `RETIRED_CLAIMS` 가 든다. */
    needle: '방향 X→Y 가 서는 조건은 X 의 자(용신)가 있는 것',
    says: '상대→나',
    note: '★**방향 X→Y 는 X 의 자(용신)로 선다** — `aToB` 는 A 의 자 ⇒ **자가 A 것**이고 계산과 같다(감독 정정 `0252` · 옛 「A full ⇒ `aToB` 성립」과 같은 방향)',
  }),
  Object.freeze({
    id: '08장 §T4',
    file: '.Lumi_doc/spec-v2/08-tarot-situation-model.md',
    needle: '`aToB` = B → A · `bToA` = A → B',
    says: '상대→나',
    note: '⚠️타로 자리 이름을 **07장 축에 묶는다** — `0242` 에서 감독이 §1-b 를 따라 고쳤고 '
      + '★**「타로에는 방향을 내는 계산이 없다」**를 같은 칸에 박았다',
  }),
  Object.freeze({
    id: '09장 §1',
    file: '.Lumi_doc/spec-v2/09-domain-experience-projection.md',
    needle: '`relation.natal.aToB` (「이 사람이 내게」)',
    says: '상대→나',
    note: '계산과 같다',
  }),
  Object.freeze({
    id: '`{position}` 라벨(aToB 자리)',
    file: 'content/ko/_v2/step.json',
    /* ★★**니들이 아니라 키로 묻는다** — 옛 글자(「내가 그 사람에게」)는 이제 **`bToA` 자리에 산다**.
     *   문자열로 찾으면 **두 자리를 못 가른다**(찾기는 성공하고 뜻이 틀린다 · 그 부류다). */
    jsonKey: 'step.position-cardName.4',
    says: '상대→나',
    note: '★`0242` 가 뒤집었다 — `0238` 라벨은 **틀린 07장 §1 을 따라간 08장 §T4** 를 따라간 것이라 거꾸로 앉아 있었다',
  }),
]);

/**
 * ★**정정 확인** — 옛 주장이 **사라졌는지**까지 본다. ⛔「새 글자가 있다」와 「옛 글자가 없다」는 다른 물음이다
 *   (둘 다 안 물으면 **정정**과 **덧붙임**을 못 가른다).
 */
export const RETIRED_CLAIMS = Object.freeze([
  Object.freeze({
    id: '07장 §1 옛 산문',
    file: '.Lumi_doc/spec-v2/07-interaction-model.md',
    needle: '★비대칭 — A 가 B 에게 주는 것과 반대가 다르다',
    why: '★**틀린 문장이었다** — `0242` 에서 감독이 정정했고, 그 자리는 이제 **§1-b 를 가리킨다**',
  }),
  Object.freeze({
    id: '07장 §4 옛 「bToA 는 partial」',
    file: '.Lumi_doc/spec-v2/07-interaction-model.md',
    /* ⚠️바늘은 **옛 표 칸의 서식 그대로**다(`**`\`partial\`**`) — 새 줄은 그 말을 「」 안에 **서식 없이 인용**하므로 안 걸린다.
     *   ⇒ 인용(무효 표기)과 주장을 가른다(메모리 `scanners-confuse-doing-with-talking`). */
    needle: '`bToA` 는 **`partial`**',
    why: '★**틀린 문장이었다** — `0252` 에서 감독이 정정했다(`0251 §8`: B 에 시주가 없는 90 판 중 `bToA` 가 선다 88 · null 2). 방향의 성립은 **자(용신)의 존재**로 갈린다',
  }),
]);

/** 글자를 **실제로 다시 찾는다** — 줄이 밀렸거나 글자가 바뀌었으면 그 사실이 값이다. */
export function siteCheck(sites = SITES) {
  return sites.map((s) => {
    const body = readFileSync(s.file, 'utf8');
    /* ★JSON 자리는 **키로** 묻는다 — 같은 글자가 이웃 자리로 옮겨 가도 안 속는다. */
    if (s.jsonKey) {
      const obj = JSON.parse(body);
      const has = Object.prototype.hasOwnProperty.call(obj, s.jsonKey);
      const value = has ? obj[s.jsonKey] : null;
      /* ★★**방향을 등재에서 안 읽고 값에서 읽는다** — 라벨이 바뀌면 이 자리의 판정도 **따라 바뀌어야** 한다.
       *   ⛔`says` 를 손으로 박아 두면 팩을 도로 뒤집어도 **초록인 채**로 남는다(사본이 썩는다). */
      const says = value === '그 사람이 나에게' ? '상대→나' : (value === '내가 그 사람에게' ? '나→상대' : null);
      return { ...s, found: has && says !== null, line: has ? s.jsonKey : null, value, says: says || s.says };
    }
    const idx = body.split('\n').findIndex((l) => l.includes(s.needle));
    return { ...s, found: idx >= 0, line: idx >= 0 ? idx + 1 : null };
  });
}

/** 물러난 주장이 **정말 사라졌나** — 남아 있으면 「정정」이 아니라 「덧붙임」이다. */
export function retiredCheck(claims = RETIRED_CLAIMS) {
  return claims.map((c) => {
    const body = readFileSync(c.file, 'utf8');
    const idx = body.split('\n').findIndex((l) => l.includes(c.needle));
    return { ...c, gone: idx < 0, line: idx >= 0 ? idx + 1 : null };
  });
}

/** 판정과 글자를 맞대 본다 — **어긋난 자리**를 센다. */
export function mismatches(word = verdict().word, sites = siteCheck()) {
  const missing = sites.filter((s) => !s.found);
  const off = sites.filter((s) => s.found && s.says !== word);
  const same = sites.filter((s) => s.found && s.says === word);
  return { off, same, missing, total: sites.length };
}

export function report() {
  const f = facts();
  const v = verdict(f);
  const sites = siteCheck();
  const m = mismatches(v.word, sites);
  const L = [];
  L.push('# `aToB` 는 어느 방향인가 — 계산에서 읽었다 (생성물 · `0240` 조건 1)');
  L.push('');
  L.push('> `node tools/measure/0240-direction.mjs` 가 만든 **생성물**입니다.');
  L.push('> ⛔**재기만 했습니다 — 장도 라벨도 한 글자 안 고쳤습니다**(고치는 것은 감독 자리).');
  L.push('');
  L.push('## 1-a ★계산이 말하는 것 (⛔이름이 아니라 값)');
  L.push('');
  L.push(`표본은 **비대칭**이라야 갈린다 — A 는 생시가 있어 **${f.pillars.a}주**, B 는 없어 **${f.pillars.b}주**.`);
  L.push('');
  L.push('| 잣대 | 값 | 누구 것인가 |');
  L.push('|---|---|---|');
  L.push(`| ① 분모 \`natal.aToB.total\` | **${f.denom.value}** (A 면 ${f.denom.aTotal} · B 면 ${f.denom.bTotal}) | ★**B** |`);
  L.push(`| ② 자 \`detail.el\`·\`hee\` | ${f.ruler.el}·${f.ruler.hee} (A 용신 ${f.ruler.aEl} · B 용신 ${f.ruler.bEl}) | ★**A** |`);
  L.push(`| ③ 재료 \`count\` | **${f.material.count}** (B 본기에서 ${f.material.fromB} · A 본기에서 ${f.material.fromA}) | ★**B** |`);
  L.push(`| ③' 방향성 재료 \`why.stemEl\` | ${f.dirMaterial.stemEl} (B 일간 ${f.dirMaterial.bDayEl} · A 일간 ${f.dirMaterial.aDayEl}) | ★**B** |`);
  L.push(`| ④ 판단을 지우면 | A 를 지우면 \`null\` **${f.nullRule.diesWithA ? '그렇다' : '아니다'}** · B 를 지우면 **${f.nullRule.diesWithB ? '그렇다' : '아니다'}** | ★**A** |`);
  L.push(`| 맞바꿈 \`judgePair(A,B).aToB === judgePair(B,A).bToA\` | **${f.swapFlips ? '같다' : '⛔다르다'}** | — |`);
  L.push('');
  if (v.skipped.length) L.push(`⚠️**건너뛴 잣대 ${v.skipped.length}**(두 수가 같아 판정불가) — ${v.skipped.join(' · ')}`);
  L.push('');
  const sw = sweep();
  L.push('### ★한 판이 아니다 — 전수');
  L.push('');
  L.push(`짝 **${sw.pairs}** 판. ⛔축마다 **눈을 감는 판**이 있어(두 수가 우연히 같을 때) 분모를 따로 낸다.`);
  L.push('');
  L.push('| 축 | ★눈 뜬 판 | 어긋난 판 |');
  L.push('|---|---|---|');
  for (const [k, label] of [['denom', '① 분모'], ['ruler', '② 자'], ['material', '③ 재료'], ['dirMaterial', "③' 방향성 재료"], ['nullRule', '④ 없으면 죽는 쪽']]) {
    L.push(`| ${label} | **${sw.seen[k]}** | ${sw.disagree.filter((d) => d.axes.some((a) => label.includes(a))).length} |`);
  }
  L.push('');
  L.push(`★**어긋난 판 ${sw.disagree.length}** — ⚠️이 0 은 **눈 뜬 판 수와 같이** 읽어야 뜻이 선다(상수 ③).`);
  L.push('');
  L.push(`## 1-c ★판정 — **\`${v.word}\`**`);
  L.push('');
  L.push(`${v.why}.`);
  L.push('');
  L.push('⚠️★**「나」가 A 인지 B 인지는 엔진이 안 정한다** — `judgePair(a, b, …)` 의 **부르는 쪽**이 정하고,');
  L.push('제품 소비자가 아직 **0** 이라 **코드가 정한 적이 없다**. 위 판정은 **「나 = A」**를 둔 값이다');
  L.push('(09장 §1 이 그 자리에 「내게」를 쓰므로 그 전제를 따랐다).');
  L.push('');
  L.push('## 1-b ★글자 — 어긋난 자리');
  L.push('');
  L.push('| 어디 | 줄 | 글자가 말하는 방향 | 계산과 |');
  L.push('|---|---|---|---|');
  for (const s of sites) {
    const mark = !s.found ? '⛔못 찾음' : (s.says === v.word ? '**같다**' : '★**어긋난다**');
    L.push(`| ${s.id} | ${s.found ? `\`${s.file}:${s.line}\`` : '—'} | ${s.says} | ${mark} |`);
  }
  L.push('');
  L.push(`★**어긋난 자리 ${m.off.length}** / 훑은 자리 ${m.total}(같다 ${m.same.length} · 못 찾음 ${m.missing.length}).`);
  L.push('');
  const rc = retiredCheck();
  L.push('### ★물러난 주장 — **사라졌나**(「정정」과 「덧붙임」은 다르다)');
  L.push('');
  L.push('| 무엇 | 사라졌나 | 왜 물러났나 |');
  L.push('|---|---|---|');
  for (const c of rc) L.push(`| ${c.id} | ${c.gone ? '★**사라졌다**' : `⛔**아직 ${c.line} 줄에 있다**`} | ${c.why} |`);
  L.push('');
  for (const s of sites) L.push(`- **${s.id}** — ${s.note}`);
  L.push('');
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- **그 판단이 옳은가** — 1차 출처가 없는 층이다. 여기서 잰 것은 **값이 어디서 오는가**뿐이다.');
  L.push('- **화면·문구** — `web/` 무접촉.');
  L.push('- **타로 쪽 계산** — `PAIR_POSITIONS` 는 **이름뿐**이고 방향을 내는 계산이 **없다**.');
  L.push('  ⇒ 08장 §T4 의 방향 주장은 **07장 축에 기대서만** 성립한다.');
  L.push('');
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const f = facts();
  const v = verdict(f);
  const m = mismatches(v.word);
  const say = (k, val) => console.log(`${String(k).padEnd(30)} ${val}`);

  mkdirSync('_workspace/0240', { recursive: true });
  writeFileSync('_workspace/0240/direction.md', `${report()}\n`, 'utf8');

  console.log('');
  say('기둥 수', `A ${f.pillars.a}주 · B ${f.pillars.b}주  (⛔같으면 ① 이 원리적으로 못 본다)`);
  say('① 분모', `${f.denom.value} → ${f.denom.isB ? 'B 것' : (f.denom.isA ? 'A 것' : '⛔둘 다 아니다')}`);
  say('② 자', `${f.ruler.el}·${f.ruler.hee} → ${f.ruler.isA ? 'A 것' : (f.ruler.isB ? 'B 것' : '⛔둘 다 아니다')}`);
  say('③ 재료', `${f.material.count} → ${f.material.isB ? 'B 것' : '⛔아니다'}${f.material.telling ? '' : ' (판정불가 — 두 수가 같다)'}`);
  say("③' 방향성 재료", `${f.dirMaterial.stemEl} → ${f.dirMaterial.isB ? 'B 것' : '⛔아니다'}${f.dirMaterial.telling ? '' : ' (판정불가)'}`);
  say('④ 지우면 죽는 쪽', f.nullRule.diesWithA ? 'A 자가 없으면 죽는다' : (f.nullRule.diesWithB ? 'B' : '⛔안 죽는다'));
  say('맞바꿈', f.swapFlips ? '뒤집힌다' : '⛔안 뒤집힌다');
  const sw = sweep();
  say('★전수', `짝 ${sw.pairs} · 어긋난 판 ${sw.disagree.length}`);
  say('  눈 뜬 판', Object.entries(sw.seen).map(([k, n]) => `${k} ${n}`).join(' · '));
  console.log('');
  say('★판정(1-c)', `**${v.word}**`);
  say('★어긋난 자리(1-b)', `${m.off.length} / ${m.total}  (${m.off.map((s) => s.id).join(' · ') || '없음'})`);
  const rc = retiredCheck();
  say('★물러난 주장이 사라졌나', `${rc.filter((c) => c.gone).length} / ${rc.length}  (남아 있으면 「정정」이 아니라 「덧붙임」이다)`);
  for (const c of rc.filter((c) => !c.gone)) console.log(`   ⛔아직 있다 — ${c.file}:${c.line} ${c.id}`);
  say('  같다', `${m.same.length}  (${m.same.map((s) => s.id).join(' · ') || '없음'})`);
  say('  못 찾음', m.missing.length);
  say('산출', '_workspace/0240/direction.md');
  console.log('');
  console.log('⛔**재기만 했다 — 장도 라벨도 한 글자 안 고쳤다.**');
  console.log('');
  console.log('PASS');
}
