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
  declaredOfV2, declarationDrift, bandDeclarations, nullVerdicts, assertParts, bindings, audit, finalSplit,
} from './0222-branch-audit.mjs';
import { structural, observed, BAND_SIGN, agreeOf } from './0222-final-split.mjs';
import { corpus } from './0218-report-golden.mjs';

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
  assert.equal(decl.get('currentReason'), 3);
  // 뮤테이션 — 줄이 바뀌면 던진다(공허하지 않다).
  assert.throws(() => bandDeclarations('규약 5 가 없는 문서'), /규약 5/);
});

test('V4 — 규약 7 판정 여섯을 §2-a 에서 파싱한다', () => {
  const { verdicts } = nullVerdicts();
  assert.equal(verdicts.size, 6);
  assert.equal(verdicts.get('r_today'), true, '`{r_today}` 는 갈래다');
  assert.equal(verdicts.get('signal0'), true, '`{signal0}` 는 갈래다');
  assert.equal(verdicts.get('r_relation'), false);
  assert.equal(verdicts.get('score'), false);
  assert.equal(verdicts.get('daeun'), false);
  assert.equal(verdicts.get('revealed'), false);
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
  assert.match(md, new RegExp(`걸음 \\*\\*${step}\\*\\* \\+ 리포트 \\*\\*${report}\\*\\*`),
    '★09장이 적은 총 예산 식이 자가 센 합과 다르다');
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

test('F2 — ★`{final}` 처분이 **항등으로 닫힌다**: 실측 + 구조 + 표본 = 선언 15', () => {
  const rows = rowsN();
  const { seen } = observed(rows);
  const st = structural();
  const inDeclared = (k) => !k.endsWith('× null');
  const got = [...seen.keys()].filter(inDeclared).length;
  const struct = st.impossible.filter(inDeclared).length;
  const sample = [...st.possible].filter((k) => inDeclared(k) && !seen.has(k)).length;
  assert.equal(got + struct + sample, 15, `항등이 안 닫힌다 — 실측 ${got} + 구조 ${struct} + 표본 ${sample}`);
  assert.equal(struct, 2, '구조가 2 가 아니다(`neutral` 이 `align`·`cross` 를 못 만든다)');
  assert.equal(sample, 4);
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

test('A1 — 개정 뒤 검산: 규약 5 어긋남 0 · `{attract}` 25 · `{signal}{interp}` 부분 합 47', () => {
  const { out } = audit(N);
  const at = out.find((r) => r.key === 'attract+tension+flow_couple+understand+story');
  assert.equal(at.declared, 25);
  assert.equal(at.measured.nonNull, 25, '슬롯 5 × 밴드 5 = 25 가 아니다');
  const si = out.find((r) => r.key === 'signal+interp');
  assert.equal(si.declared, 94);
  assert.equal(si.got.parts.reduce((n, p) => n + p.declared, 0), 47, '부분 합이 47(장이 적은 것)이 아니다');
});
