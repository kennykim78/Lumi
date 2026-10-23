/**
 * **09장 §2 개정 검산 잠금** (`0222` 조건 1).
 *
 * ★여기서 재는 것: 선언을 **전부 09장에서 읽어 오나**(규약 5·7 포함 · 손 사본 0) ·
 *   선언 읽는 **문법이 꼬리말에 안 깨지나**(`declaredOfV2`) · 부분 합이 **칸 선언과 맞나**(안 맞으면 던진다) ·
 *   `{final}` 의 처분이 **항등으로 닫히나**(실측 + 구조 + 표본 = 선언) ·
 *   그리고 ★**`0220` 의 유령 조합**(`sajuBand` 이름 어긋남)이 **다시 안 나나**.
 *
 * ★안 보는 것: 09장이 **옳게** 적혔나(감독 자리) · 문장 · 화면 · 타로 176.
 * ⛔09장·팩·엔진을 **고치지 않는다**(읽기·호출만).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { declarations, CHAPTER, comboFinal } from './0220-branch-audit.mjs';
import {
  declaredOfV2, declarationDrift, bandDeclarations, nullVerdicts, assertParts, bindings, audit, finalSplit, regulation5,
} from './0222-branch-audit.mjs';
import { structural, observed, BAND_SIGN, agreeOf } from './0222-final-split.mjs';
import { corpus } from './0218-report-golden.mjs';
import { LEAP_FIXTURES } from './0220-report-golden.mjs';
import { finalCell } from './0228-chapter-nums.mjs';
import { CHAPTER_NOTES } from './0253-chapter-pin.mjs';

const N = 400;
let _rows = null;
const rowsN = () => (_rows ||= corpus(N));

test('V1 — ★선언을 읽는 문법: **마지막 `= **N**`**(마지막 굵은 수가 아니다)', () => {
  assert.equal(declaredOfV2('걸음 3 × 면 2 = **6**'), 6);
  // ★실물 — 총계 뒤에 꼬리말이 붙으면 「마지막 굵은 수」는 **꼬리말의 수**를 문다.
  const real = '… × 슬롯 2 = **94** ★`0221` 뒤 66 → 94(관계 방향이 3 이 아니라 **5**)';
  assert.equal(declaredOfV2(real), 94, '꼬리말에 걸렸다 — 94 가 5 로 둔갑한다');
  assert.throws(() => declaredOfV2('수가 없다'), /못 읽었다/);
});

test('V2 — 두 규칙이 어긋난 칸이 **값으로** 남는다(조용히 갈아타지 않았다)', () => {
  const drift = declarationDrift();
  // 지금 어긋나는 칸이 있으면 그 목록이 산출이다. 없어도 좋다 — 다만 **문법은 새 것**이어야 한다.
  for (const d of drift) assert.ok(d.old !== d.now, '드리프트 목록에 안 어긋난 칸이 들었다');
  const byKey = new Map(drift.map((d) => [d.key, d]));
  if (byKey.has('signal+interp')) {
    assert.equal(byKey.get('signal+interp').now, 94);
    assert.equal(byKey.get('signal+interp').old, 5, '옛 규칙이 꼬리말의 5 를 물던 그 자리다');
  }
});

test('V3 — ★규약 5 를 §2-a 에서 **파싱**한다(손 사본 0) · 관계 방향은 이제 5', () => {
  const { decl } = bandDeclarations();
  assert.deepEqual([...decl.keys()].sort(), ['agree', 'currentReason', 'favor', 'strength', '관계 방향'].sort());
  assert.equal(decl.get('관계 방향'), 5, '★개정이 안 읽혔다 — 3 이면 옛 값이다');
  assert.equal(decl.get('favor'), 5);
  assert.equal(decl.get('strength'), 4);
  assert.equal(decl.get('agree'), 3);
  assert.equal(decl.get('currentReason'), 4);   // ★3 → 4(09 §2-a :67 규약 5 · `0364 §11-2` 2 · 넷째 leap-unknown)
  // 뮤테이션 — 줄이 바뀌면 던진다(공허하지 않다).
  assert.throws(() => bandDeclarations('규약 5 가 없는 문서'), /규약 5/);
});

test('V4 — 규약 7 판정을 §2-a 에서 파싱한다(수를 박지 않는다)', () => {
  const { verdicts, line } = nullVerdicts();
  /* ★★**옛 판은 `6` 을 박아 뒀다.** 규약 7 이 슬롯을 더하거나 빼면 그대로 썩는다.
   *   ⇒ **같은 줄을 다른 잣대로** 센다 — 파서는 「판정 문구」를 읽고, 여기서는 **`{슬롯}` 토큰**을 센다.
   *   두 길이 만나야 참이다(한 길이면 「같은 코드로 같은 답」이다). */
  /* ★★`0253` — 감독이 `{attract}` 판정 **괄호 안에서** `{understand}` 를 **예로 들었다**(판정이 아니라 언급).
   *   ⇒ 이 대조는 **괄호를 벗긴 줄**에서 센다 — 판정은 괄호 밖에 서고, 괄호는 사유다(파서와 다른 길은 그대로다). */
  let bare = line;
  for (let prev = ''; prev !== bare;) { prev = bare; bare = bare.replace(/\([^()]*\)/g, ''); }
  const named = new Set([...bare.matchAll(/`\{([a-z_0-9]+)\}`/g)].map((m) => m[1]));
  assert.ok(named.size > 0, '★규약 7 줄에서 슬롯 토큰을 하나도 못 읽었다 — 이 대조가 공허하다');
  assert.equal(verdicts.size, named.size, '★판정 수와 줄에 적힌 슬롯 수가 다르다 — 파서가 하나를 놓쳤다');
  assert.deepEqual([...verdicts.keys()].sort(), [...named].sort(), '★판정한 슬롯과 줄에 적힌 슬롯이 다르다');
  assert.equal(verdicts.get('r_today'), true, '`{r_today}` 는 갈래다');
  assert.equal(verdicts.get('signal0'), true, '`{signal0}` 는 갈래다');
  assert.equal(verdicts.get('r_relation'), false);
  assert.equal(verdicts.get('score'), false);
  assert.equal(verdicts.get('daeun'), false);
  assert.equal(verdicts.get('revealed'), false);
  assert.equal(verdicts.get('attract'), false, '`{attract}` 는 갈래가 아니다(`0253` · null 이면 걸음 안 섬)');
  assert.throws(() => nullVerdicts('규약 7 이 없는 문서'), /규약 7/);
});

test('V5 — ★부분 선언의 합이 칸 선언과 **안 맞으면 던진다**(뮤테이션)', () => {
  const ok = assertParts();
  assert.ok(ok.length >= 1, '부분을 쓰는 칸이 하나는 있어야 이 잠금이 공허하지 않다');
  for (const p of ok) assert.equal(p.sum, p.declared);
  // 흔든다 — 부분 하나의 선언을 줄이면 합이 안 맞아 던져야 한다.
  const binds = bindings();
  const bent = { ...binds, 'signal+interp': { ...binds['signal+interp'], parts: binds['signal+interp'].parts.map((p, i) => (i === 0 ? { ...p, declared: p.declared - 1 } : p)) } };
  assert.throws(() => assertParts(declarations(), bent), /부분 선언의 합/);
});

/* ⚠️★★**내가 진단한 병을 내가 또 앓았다**(2026-09-10 · `0224`). `0223 §6` 에서 앞 회차 잠금 **다섯**을
 *   「절대수에서 장으로」 옮겨 놓고, **바로 그 회차에 새로 쓴 이 줄에 232 를 박았다.**
 *   감독이 `{final}` 을 15→13 으로 고치자 **230** 이 됐고 이 줄이 빨개졌다.
 *   ⇒ ★**들 것은 수가 아니라 「자가 센 합 == 장이 적은 합」이라는 관계**다. */
test('V6 — 09장이 스스로 적은 합과 파싱한 합이 **같다**(수가 아니라 관계)', () => {
  const md = readFileSync(CHAPTER, 'utf8');
  const d = declarations().map((x) => ({ ...x, declared: declaredOfV2(x.axis) }));
  const step = d.filter((r) => r.where === '§2').reduce((n, r) => n + r.declared, 0);
  const report = d.filter((r) => r.where === '§2-d').reduce((n, r) => n + r.declared, 0);
  assert.ok(step > 0 && report > 0, '선언이 0 이면 이 시험이 공허하다');
  assert.match(md, new RegExp(`걸음 슬롯 예산 ${step}`), '★자가 센 걸음 합이 09장이 적은 수와 다르다');
  /* ⚠️★★`0253` — 장이 **한 장 안 앞↔뒤**로 갈렸다: 「걸음 슬롯 예산 229」는 고쳤고 바로 뒤 총 예산 식은 **옛 230** 이다.
   *   ⛔자를 넓히지 않는다 — **등재**(`0253-chapter-pin.CHAPTER_NOTES`)와 **글자 그대로** 맞을 때만 넘긴다.
   *   ★장이 고쳐지면 이 줄이 **운다**(등재를 내려라). */
  const want = new RegExp(`걸음 \\*\\*${step}\\*\\* \\+ 리포트 \\*\\*${report}\\*\\*`);
  const note = CHAPTER_NOTES.find((x) => x.test === 'V6');
  if (want.test(md)) {
    assert.equal(note, undefined, '★09장 총 예산 식이 고쳐졌다 — `0253-chapter-pin.CHAPTER_NOTES` 등재를 내려라');
  } else {
    assert.ok(note && md.includes(note.seen), '★09장이 적은 총 예산 식이 자가 센 합과 다르다 — 등재 밖이다');
    assert.equal(step, note.step, `★등재는 걸음 ${note.step} 에서만 참이다 — ${step}`);
  }
});

test('F1 — ★★`0220` 의 **유령 조합**이 다시 안 난다(`sajuBand` 이름 어긋남)', () => {
  /* `0220-branch-audit.comboFinal` 은 솔로 갈래를 `{agree, band}` 로 만들고 `s.sajuBand` 를 읽어
   *   `align|cross|open × undefined` 셋을 세었다 — `0221` 이 인용한 12/13 이 그 수다. */
  const rows = rowsN();
  const oldCount = comboFinal(rows);
  const fixed = observed(rows).seen;
  const ghosts = [...fixed.keys()].filter((k) => k.endsWith('undefined'));
  assert.deepEqual(ghosts, [], '★고친 경로에서 유령이 났다 — 이름이 또 갈렸다');
  assert.ok(oldCount.withNull > fixed.size,
    `옛 경로(${oldCount.withNull})가 고친 경로(${fixed.size})보다 크지 않다 — 유령이 없으면 이 잠금이 공허하다`);
  assert.equal(oldCount.withNull - fixed.size, 3, '유령 셋이 아니다 — 값이 달라졌으면 보고에 다시 적어라');
});

test('F2 — ★`{final}` 처분이 **항등으로 닫힌다**: 실측 + 구조 + 표본 = **09장이 적은 곱**(수를 안 박는다)', () => {
  const rows = rowsN();
  const { seen } = observed(rows);
  const st = structural();
  const inDeclared = (k) => !k.endsWith('× null');
  const got = [...seen.keys()].filter(inDeclared).length;
  const struct = st.impossible.filter(inDeclared).length;
  const sample = [...st.possible].filter((k) => inDeclared(k) && !seen.has(k)).length;
  /* ★★**옛 판은 `15` 를 박아 뒀고 그것이 이미 썩었다**(`0227 §4-a` 가 잡았다 · `0228 §1-ⓑ`).
   *   `0224` 에 감독이 `{final}` 칸을 **`3 × 5 = 15 − 구조적 불가 2 = **13**`** 으로 고쳤다 —
   *   즉 장이 적은 **선언은 13** 이고 `15` 는 **빼기 전의 곱**이다. 옛 줄은 그 둘을 뭉개 놓았다.
   *   ⇒ 칸의 **산수 세 토막을 장에서 읽어**(`0228-chapter-nums.finalCell`) 각각에 매단다. */
  const fin = finalCell();
  /* ★★`0317 §5 A` — 칸에 **곱 밖 null 칸**(「+ (open × null) 1」)이 붙었다: favor null 이면 agree 는 언제나 open.
   *   ⇒ 항등은 **곱(null 없는 격자)** 위에서 그대로 닫히고, 선언은 그 위에 null 칸을 더한 수다. */
  assert.equal(fin.grid - fin.impossible + fin.nulls, fin.declared, '★09장 `{final}` 칸이 **자기 안에서** 안 닫힌다');
  assert.equal(got + struct + sample, fin.grid, `항등이 안 닫힌다 — 실측 ${got} + 구조 ${struct} + 표본 ${sample} ≠ 곱 ${fin.grid}`);
  assert.equal(struct, fin.impossible, '★구조적 불가가 09장이 뺀 수와 다르다');
  assert.equal(got + sample + fin.nulls, fin.declared, '★실측 + 표본미도달 + null 칸이 09장 선언과 다르다');
  /* null 칸은 표본에서 **실제로 선다**(uncertain 날 · 없으면 장이 없는 칸을 적은 것이다). */
  const nullSeen = [...seen.keys()].filter((k) => k.endsWith('× null'));
  assert.equal(nullSeen.length, fin.nulls, `★null 칸 선언 ${fin.nulls} ≠ 표본에 선 null 칸 ${nullSeen.join(' · ')}`);
  /* ⚠️`sample`(선언됐는데 표본에 안 나온 것)은 **장이 아니라 표본**이 정한다 —
   *   `N = 400` · 2026-09-11 실측. `N` 을 키우면 줄어들 수 있다(0 이 되면 전수 도달이다). */
  assert.equal(sample, 4, `표본 미도달이 달라졌다(N=${N} 실측 · 2026-09-11)`);
});

test('F3 — 구조 판정은 **엔진 규칙에서 연역**한다(표본을 안 본다)', () => {
  // `s === 0` 이면 t 가 무엇이든 `open`.
  for (const t of [-1, 0, 1]) assert.equal(agreeOf(0, t), 'open');
  assert.equal(BAND_SIGN.neutral, 0, '`neutral` 의 부호가 0 이 아니면 이 연역이 무너진다');
  assert.equal(agreeOf(1, 1), 'align');
  assert.equal(agreeOf(1, -1), 'cross');
  assert.equal(agreeOf(-1, 1), 'cross');
  // 그리고 그 연역이 실제 엔진과 같은 표를 쓴다.
  const src = readFileSync(new URL('../../engine/judge.js', import.meta.url), 'utf8');
  assert.ok(src.includes('good: 1, smooth: 1, neutral: 0, caution: -1, hard: -1'),
    '★엔진의 `BAND_SIGN` 이 바뀌었다 — 이 자의 사본을 맞춰라(사본이 썩는다)');
});

test('A1 — 개정 뒤 검산: 규약 5 어긋남 0 · 칸 선언은 **09장을 다시 읽어** 견준다 · 부분 합 42', () => {
  const { out } = audit(N);
  const at = out.find((r) => r.key === 'attract+tension+flow_couple+understand+story');
  /* ★★**절대수를 09장에 매단다**(`0228` 조건 2). `at.declared` 는 이미 **장에서 읽어 온 값**이라
   *   `25` 와 견주는 것은 **장이 아니라 내 기억**과 견주는 것이었다.
   *   ⇒ 같은 칸을 **`declarations()` 로 다시 읽어**(다른 길) 견주고, 실측은 **선언과 같은지**로 든다. */
  const cellOf = (key) => {
    const row = declarations().find((r) => r.slots.join('+') === key);
    if (!row) throw new Error(`0222-branch.test: 09장에 \`${key}\` 칸이 없다`);
    return declaredOfV2(row.axis);
  };
  assert.equal(at.declared, cellOf('attract+tension+flow_couple+understand+story'),
    '★자가 든 선언이 09장 칸을 다시 읽은 값과 다르다');
  assert.equal(at.measured.nonNull, at.declared, '★실측이 09장 선언과 갈렸다 — 값으로 물어라');
  const si = out.find((r) => r.key === 'signal+interp');
  assert.equal(si.declared, cellOf('signal+interp'), '★`{signal}{interp}` 선언이 09장 칸과 다르다');
  /* ⚠️★이 `5` 는 **양이 아니라 회귀 표지**다 — 칸 꼬리말 「관계 방향이 3 이 아니라 **5**」의 그 5 이고,
   *   옛 `declaredOf`(마지막 굵은 수)가 **총계로 오인하던 값**이다(`0224 §3`). 장이 움직여도 안 변한다. */
  assert.notEqual(si.declared, 5, '★꼬리말의 5 를 총계로 물었다(`declaredOfV2` 규칙이 깨졌다 · 회귀 표지 · 시점 무관)');
  /* ★47 → **42**(2026-09-22 · `0286` §1-ⓐ · 09장 §2 46행): 궁합 **①끌림이 0** 이 됐다(20 → 15).
     ⛔수를 손으로 고른 것이 아니라 **장이 적은 것**을 따라간다 — 장이 또 움직이면 여기가 또 운다. */
  assert.equal(si.got.parts.reduce((n, p) => n + p.declared, 0), 42, '부분 합이 42(장이 적은 것)이 아니다');
  /* ★★**제목 「규약 5 어긋남 0」 을 본문이 든다**(2026-10-20 · `0364 §12-2` 4) — 앞 판은 산출 표(`bad5`)에만 있었고 단언 0 이었다.
     ⇒ 표와 같은 함수(`regulation5`)로 다섯 밴드 실측(비null) == 규약 5 파싱값. 표본 = 공용 코퍼스 + 윤달 몰라요 두 후보 픽스처(`leap2`). */
  const { rows, index } = audit(N);
  /* 개수 → 픽스처 동일성(`0364 §14`) · 개수는 픽스처가 정한다. */
  assert.deepEqual(rows.filter((r) => r.kind === 'leap2').map((r) => r.trace), LEAP_FIXTURES.map((f) => f.trace), '★윤달 픽스처가 표본에 그대로 없다');
  /* ★qa-S L1 `0364 §20-4` — 개수만이 아니라 **값**: 두 판 = 시 모름(null) · 시 있음(12). 손으로 적은 리터럴(`0220-report-golden` 를 읽고 적었다 ·
     import 로 빌리지 않는다 — 빌리면 픽스처가 [undefined] 하나로 줄어도 같이 줄어 초록이다). 시는 `trace.input.birthTime`(픽스처에 `hour` 필드는 없다). */
  assert.deepEqual(LEAP_FIXTURES.map((f) => f.trace.input.birthTime), [null, 12], '★윤달 픽스처가 두 판(시 모름 · 시 있음)이 아니다');
  assert.equal(LEAP_FIXTURES.length, 2, '★윤달 픽스처가 두 판(시 모름 · 시 있음)이 아니다');
  const r5 = regulation5(rows, index);
  assert.deepEqual(r5.map((r) => r.band).sort(), ['agree', 'currentReason', 'favor', 'strength', '관계 방향'].sort());
  assert.deepEqual(r5.filter((r) => r.got.nonNull !== r.declared).map((r) => `${r.band} ${r.got.nonNull} vs ${r.declared}`), [],
    '★규약 5 다섯 중 실측이 선언과 갈렸다');
});

test('M1 — ★뮤테이션 둘(`0364 §12-2` 1 · 4): 규약 5 만 구부린 장 → `assertParts` 던짐 · 픽스처 뺌 → 규약 5 `currentReason` 3 vs 4', () => {
  const md = readFileSync(CHAPTER, 'utf8');
  /* ① 장 사본 — 규약 5 의 `currentReason` 만 **3** 으로(§2 `{daeun}` 행 칸 9 는 그대로). */
  const bent = md.split('`currentReason` **4**(비null').join('`currentReason` **3**(비null');
  assert.notEqual(bent, md, '★뮤테이션 ① 이 장을 못 바꿨다(무작동)');
  assert.equal(bandDeclarations(bent).decl.get('currentReason'), 3);
  assert.throws(() => assertParts(declarations(bent), bindings(bent)), /daeun: 부분 합 8 vs 칸 9/);
  /* 원판 — 같은 길로 초록. */
  assert.ok(assertParts(declarations(md), bindings(md)).some((p) => p.key === 'daeun' && p.sum === 9));
  /* ② 픽스처 뺌 — 공용 코퍼스만이면 `leap-unknown` 이 표본에 없다 ⇒ 어긋난 밴드 **이름** = currentReason 하나. */
  const off = audit(N, { leap: false });
  assert.equal(off.rows.filter((r) => r.kind === 'leap2').length, 0);
  const bad = regulation5(off.rows, off.index).filter((r) => r.got.nonNull !== r.declared).map((r) => `${r.band} ${r.got.nonNull} vs ${r.declared}`);
  assert.deepEqual(bad, ['currentReason 3 vs 4'], '★픽스처를 빼도 안 운다(또는 다른 밴드가 운다)');
});
