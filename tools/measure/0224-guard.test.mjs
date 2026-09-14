/**
 * **자의 잔여 셋 잠금** (`0224` 조건 3).
 *
 * ★여기서 재는 것:
 *   3-a **「만드는 이름 ≠ 읽는 이름」** 잣대가 **아는 병을 물고**(양성 대조) 그 밖은 안 문다 ·
 *   3-b **행 0 가드**가 가짜 발주를 **물고**, 옛 9 는 **등재로 남아 있나**(⛔0 으로 안 적는다) ·
 *   3-c `{final}` 표본 4 의 근거가 **자에 한 줄로** 남아 있나.
 *
 * ★안 보는 것: 그 자리가 **고쳐야 하나**(감독 자리) · 문장.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { scan, mismatches, BUILTIN, isSelfScan } from './0224-name-mismatch.mjs';
import { sweep, blindGuard, blindGuardAll, BLIND_LEGACY, GUARD_FROM_SEQ, GUARD_REGISTERED } from '../order-conflict.mjs';
import { WAVE_ARTBOARDS } from '../comp-coverage-matrix.mjs';

/** 훑기는 순수하고 무겁다 — 한 번만 돌려 나눠 쓴다(검사는 각자 다시 센다). */
let _rows = null;
const rowsAll = () => (_rows ||= sweep(WAVE_ARTBOARDS));

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const SUP = join(ROOT, '.Lumi_doc', 'supervisor');

/* ── 3-a ──────────────────────────────────────────────────────────── */

test('N1 — ★양성 대조: 잣대가 **아는 병을 문다**(`comboFinal` 의 유령)', () => {
  const bent = [
    'export function probe(rows) {',
    '  const sides = f.agree ? [{ agree: f.agree, band: f.sajuBand }] : [f.a, f.b];',
    '  for (const s of sides) { out.add(s.sajuBand); }',
    '}',
  ].join('\n');
  const hits = mismatches(bent, 'probe.mjs');
  /* ★수가 아니라 **목록**으로 든다 — 합성 입력이라 수는 정의지만, 절대수 잠금은 `count-locks` 가 문다.
   *   목록이 더 낫기도 하다: **무엇을 물었는지**까지 말한다. */
  assert.deepEqual(hits.map((h) => h.read), ['sajuBand'], '★아는 병을 안 문다 — 이 자가 죽었다');
  assert.deepEqual(hits[0].made.sort(), ['agree', 'band']);
  assert.equal(hits[0].mixed, true, '갈래가 섞였다는 사실을 안 낸다');
});

test('N2 — 반대 방향: **이름이 맞으면** 안 문다(잣대가 너무 넓지 않다)', () => {
  const ok = [
    'export function probe(rows) {',
    '  const sides = [{ agree: 1, sajuBand: 2 }];',
    '  for (const s of sides) { out.add(s.sajuBand); }',
    '}',
  ].join('\n');
  assert.deepEqual(mismatches(ok, 'ok.mjs'), []);
});

test('N3 — ★좁힌 둘이 **좁은 채로** 있다(멤버 순회 · 전개)', () => {
  // ① 멤버를 돌면 그 항목을 만든 자리가 아니다 — 안 문다.
  const member = [
    'function probe() {',
    '  const t = drawSpread({ spread: 1, picks: 2 });',
    '  for (const p of t.positions) { use(p.card); }',
    '}',
  ].join('\n');
  assert.deepEqual(mismatches(member, 'm.mjs'), [], '★멤버 순회가 물렸다 — 오탐 7 이 돌아온다');
  // ② 전개가 있으면 만든 키를 다 모른다 — 안 문다.
  const spread = [
    'function probe() {',
    '  const rows = list.map((d) => ({ ...d, extra: 1 }));',
    '  for (const r of rows) { use(r.whatever); }',
    '}',
  ].join('\n');
  assert.deepEqual(mismatches(spread, 's.mjs'), [], '★전개가 물렸다 — 오탐 3 이 돌아온다');
});

test('N4 — 전수: 걸린 것은 **아는 하나뿐**이고 그 하나가 어디인지 값으로 남는다', () => {
  const r = scan();
  assert.ok(r.files > 50, `훑은 자 ${r.files} — 스캔이 비었다`);
  assert.deepEqual(r.hits.map((h) => `${h.file}:${h.fn}.${h.read}`), ['0220-branch-audit.mjs:comboFinal.sajuBand'],
    '★새로운 「이름 어긋남」이 생겼다 — 또는 아는 하나가 사라졌다(둘 다 보고할 일이다)');
  assert.ok(BUILTIN.length > 20, '내장 제외 목록이 비면 전건에 뜬다');
  /* ★제외를 **세고 적는다** — 시험 파일은 합성 입력이라 훑으면 자기 대조군(N1 의 `bent`)을 문다.
   *   실제로 첫 판이 그렇게 걸렸다(이 저장소의 **여섯 번째** 자기 참조). */
  assert.ok(r.skippedTests > 0, '★시험 파일을 하나도 안 뺐다면 자기 참조가 돌아온다');
  assert.equal(isSelfScan('0224-guard.test.mjs'), true);
  assert.equal(isSelfScan('0224-name-mismatch.mjs'), false, '자 자신은 훑는다');
});

/* ── 3-b ──────────────────────────────────────────────────────────── */

test('G1 — ★행 0 가드가 **가짜 발주를 문다**(합성 · 파일 안 만든다)', () => {
  const blind = { seq: 999, file: '0999-order-fake.md', conditions: 0, noProhibition: true };
  const ok = { seq: 999, file: '0999-order-ok.md', conditions: 3, noProhibition: false };
  const old = { seq: 10, file: '0010-order-old.md', conditions: 0, noProhibition: true };
  assert.deepEqual(blindGuard([blind]).map((g) => g.seq), [999], '★새 발주가 행 0 인데 안 문다');
  assert.deepEqual(blindGuard([ok]), [], '읽히는 발주를 문다');
  assert.deepEqual(blindGuard([old]), [], `★옛 회차(seq < ${GUARD_FROM_SEQ})는 등재로 남긴다 — 가드가 물면 안 된다`);
});

test('G2 — ★지금 저장소에서 가드 위반 **0**(새 발주는 전부 읽힌다)', () => {
  const rows = rowsAll();
  assert.deepEqual(blindGuard(rows).map((g) => g.file), []);
  // 그리고 `0224` 자신이 읽힌다(이 회차의 발주가 가드를 통과하는지).
  const me = rows.find((r) => r.seq === 224);
  assert.ok(me, '`0224` 를 못 찾았다');
  assert.ok(me.conditions > 0, '`0224` 의 조건 절을 못 읽는다');
  assert.equal(me.noProhibition, false, '`0224` 의 금지 절을 못 읽는다');
});

test('G3 — ★등재가 **실측과 같다**(⛔0 으로 안 적고, 사본이 썩지도 않는다)', () => {
  const rows = rowsAll();
  const all = rows.filter((r) => r.conditions === 0 && r.noProhibition).map((r) => r.seq).sort((a, b) => a - b);
  /* ★★**통이 둘이 됐다**(2026-09-14 · `0238` 도착) — 옛 회차 등재(`BLIND_LEGACY`)와
   *   ★**가드 구간의 새 등재**(`GUARD_REGISTERED`)는 **다른 것**이다.
   *   ⛔한 통으로 견주면 새 위반이 「사본이 썩었다」로 읽힌다 — 그건 **다른 사건**이다. */
  const registered = GUARD_REGISTERED.map((x) => x.seq).sort((a, b) => a - b);
  const actual = all.filter((s) => !registered.includes(s));
  assert.deepEqual([...BLIND_LEGACY].sort((a, b) => a - b), actual,
    '★등재 목록이 실측과 다르다 — 손 사본이 썩었다(첫 판에 28 을 30 으로 적었다)');
  assert.deepEqual(registered.filter((s) => all.includes(s)), registered,
    '★가드 등재에 있는데 실제로는 안 걸린다 — 고쳐졌으면 등재를 내려라');
  for (const x of GUARD_REGISTERED) {
    assert.ok(x.seq >= GUARD_FROM_SEQ, `${x.seq} 는 가드 구간이 아니다 — 옛 회차는 BLIND_LEGACY 다`);
    assert.ok(x.why && x.why.length > 20, `${x.seq} 의 등재에 사유가 없다`);
  }
  assert.ok(actual.length > 0, '★0 이면 「전부 본다」는 거짓말이 된다 — 값을 확인해라');
  for (const s of actual) assert.ok(s < GUARD_FROM_SEQ, `${s} 는 가드 구간인데 등재에 있다`);
});

/* ── 3-c ──────────────────────────────────────────────────────────── */

test('S1 — `{final}` 표본 4 의 근거가 **자에 한 줄로** 남아 있다', () => {
  const src = readFileSync(join(ROOT, 'tools/measure/0222-final-split.mjs'), 'utf8');
  assert.match(src, /안 나온 갈래/, '★「안 나온 갈래이지 없는 갈래가 아니다」가 사라졌다');
  assert.match(src, /전수 뽑기/, '전수 뽑기라는 근거가 사라졌다');
  // 그 수(오늘 2,400/9,240 · 짝 120/462)가 자가 **낼 수 있는** 형태로 남아 있다.
  assert.match(src, /tensionReach/, '전수 뽑기 자가 사라졌다');
});

test('S2 — 발주가 남긴 경로가 실재한다(등재가 허공을 가리키지 않는다)', () => {
  const names = readdirSync(join(ROOT, 'tools', 'measure'));
  for (const f of ['0222-final-split.mjs', '0224-name-mismatch.mjs', '0224-tarot-branches.mjs']) {
    assert.ok(names.includes(f), `${f} 가 없다`);
  }
  assert.ok(readdirSync(SUP).some((f) => f.startsWith('0224-order-')), '발주 파일이 없다');
});

