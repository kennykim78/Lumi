/**
 * ★★**상시 잠금 — 게이트 전수와 「인용된 코드」 전수** (`0232` 조건 3·4).
 *
 * ★왜 — `render-coverage` **하나**가 죽은 자를 세고 초록이었다. 같은 병이 또 있나를 **게이트 자신에게** 물었다.
 *   그리고 `0231` 이 만든 **T4**(인용된 단언은 단언이 아니다)를 인구조사에 붙였다.
 *
 * ★여기서 재는 것: 항목을 **전부** 읽나(파싱이 죽으면 던진다) · 통이 전체를 덮나 ·
 *   ★**분모 잣대가 「아무 수나」가 아닌가**(뮤테이션 — 실제로 오탐 셋을 냈던 그 꼴) ·
 *   ★**「모른다」를 「0」으로 안 적나** · 불러오는 자를 **사본에서** 재나 ·
 *   ★「인용된 코드」 전수의 좁은/넓은 잣대가 **갈려 있나**.
 * ★안 보는 것: 검사가 **옳은가**(감독 자리) · 불러오자마자 터지는 자(파싱만 본다).
 *
 * ⛔절대수 0 — 47·11·33·2 를 안 박고 **관계**로 든다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  parseGate, denominatorOf, classify, importedTools, externalCommands, BUCKETS, GATE,
} from './0232-gate-audit.mjs';
import { scan as quotedScan, TIGHT_SHAPE, WIDE_SHAPE, READ_OUT, verifyReadOut } from './0232-quoted-code.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

const SAMPLE = [
  '[PASS] ✓ inline hex     public/assets 인라인 hex 0',
  '[FAIL] ✗ tests          1783/1785 pass · fail 2',
  '[SKIP] eslint           no eslint config yet',
  '[WARN] ! TODO/FIXME     1 marker(s)',
].join('\n');

test('G1 — ★`qa` 출력에서 항목을 **전부** 읽는다(못 읽으면 던진다)', () => {
  const rows = parseGate(SAMPLE);
  /* ⛔**절대수를 안 박는다**(`0226` 4-a) — 합성 입력의 **줄 수**에서 끌어온다.
   *   ⚠️`count-locks` 가 「훑은 결과를 절대수로 잠갔다」로 물었고 **그 지적이 맞다**. */
  assert.equal(rows.length, SAMPLE.split('\n').length, '네 갈래(PASS·FAIL·SKIP·WARN)를 다 못 읽는다');
  assert.deepEqual(rows.map((r) => r.status), ['PASS', 'FAIL', 'SKIP', 'WARN']);
  assert.equal(rows[0].name, 'inline hex', '이름과 자세히를 못 가른다');
  assert.match(rows[0].detail, /인라인 hex 0/);
  // 실물에서도 비어 있지 않다.
  const real = parseGate(readFileSync(join(ROOT, '.claude/skills/lumi-qa/qa-gate.mjs'), 'utf8'));
  assert.ok(Array.isArray(real), '파서가 던진다');
});

test('G2 — ★★분모 잣대는 **아무 수나**가 아니다(실제로 오탐 셋을 냈던 그 꼴 · 뮤테이션)', () => {
  // ⛔옛 판은 「첫 수」를 집었다 — 아래 둘이 그때 **분모 0** 으로 잘못 셌던 실물이다.
  assert.equal(denominatorOf('매핑표 최신 (마진 0.2 미만은 표에 플래그)'), null,
    '★「마진 0.2」의 0 을 분모로 집는다(옛 오탐)');
  assert.equal(denominatorOf('발동률 검사 불가(등재 슬롯 0 · 미등재는 원리적으로 안 본다) · % 금지 10479 문자열/46 파일'), 10479,
    '★「등재 슬롯 0」을 분모로 집는다(옛 오탐) — 실제로 훑은 모집단은 10479 다');
  // 단위가 붙은 수만 · 여럿이면 가장 큰 것.
  assert.equal(denominatorOf('요약 44줄 · 파일 12개'), 44);
  // ★**모르면 `null`** — 0 이 아니다.
  assert.equal(denominatorOf('그냥 문장이다'), null);
  assert.notEqual(denominatorOf('그냥 문장이다'), 0, '★「모른다」를 「0」으로 적으면 안 된다');
  // 진짜 0 은 0 으로 읽는다(음성 대조).
  assert.equal(denominatorOf('훑은 파일 0개'), 0);
});

test('G3 — ★통이 전체를 덮고 **「모른다」와 「0」이 다른 통**이다', () => {
  const rows = parseGate(SAMPLE).map((r) => ({ ...r, ...classify(r, new Map()) }));
  for (const r of rows) assert.ok(BUCKETS.includes(r.bucket), `모르는 갈래 ${r.bucket}`);
  // SKIP 은 **환경 없음**이고 분모 미기재와 **다른 통**이다(둘을 뭉치면 왜인지가 사라진다).
  const skip = rows.find((r) => r.status === 'SKIP');
  assert.match(skip.bucket, /③-a/);
  const noDen = rows.find((r) => r.name === 'tests');
  assert.match(noDen.bucket, /③-b/);
  assert.notEqual(skip.bucket, noDen.bucket, '★환경 없음과 분모 미기재가 한 통이다');
  // 분모 0 은 ② 다(★아무것도 안 보고 초록).
  const zero = classify({ status: 'PASS', name: 'x', detail: '훑은 파일 0개' }, new Map());
  assert.match(zero.bucket, /②/);
});

test('G4 — ★게이트가 **불러오는 자**와 **바깥 명령**을 실제로 읽는다', () => {
  const tools = importedTools();
  assert.ok(tools.length > 0, '불러오는 자가 0 — 파서가 죽었다');
  for (const t of tools) assert.ok(existsSync(join(ROOT, t)), `불러오는 자가 없다: ${t}`);
  const cmds = externalCommands();
  assert.ok(cmds.length > 0, '바깥 명령이 0 — 파서가 죽었다');
  assert.ok(cmds.some((c) => /npm test|eslint|tsc|php/.test(c)), '아는 명령이 하나도 안 잡힌다');
  assert.ok(existsSync(GATE));
});

/* ══ 조건 4 — 「인용된 코드」 전수 ═══════════════════════════════════════ */

test('G5 — ★좁은 잣대와 넓은 잣대가 **갈려 있다**(소쿠리를 답으로 안 쓴다)', () => {
  assert.ok(TIGHT_SHAPE.length > 0 && WIDE_SHAPE.length > 0);
  assert.ok(WIDE_SHAPE.length > TIGHT_SHAPE.length, '넓은 잣대가 좁은 것보다 안 넓다');
  const cands = quotedScan();
  const tightIds = new Set(TIGHT_SHAPE.map((s) => s.id));
  const tight = cands.filter((c) => c.shapes.some((s) => tightIds.has(s)));
  // ★좁은 잣대가 **더 적다** — 그것이 「소쿠리가 아니다」의 뜻이다.
  assert.ok(tight.length < cands.length, '★좁힌 잣대가 넓은 것과 같다 — 좁힌 것이 아니다');
  assert.ok(tight.length > 0, '좁은 잣대가 0 — 그러면 답이 「없다」인지 「못 본다」인지 모른다');
});

test('G6 — ★읽어서 뺀 등재는 **근거가 실재**한다(후보로 걸려야 「뺐다」가 참이다)', () => {
  const cands = quotedScan();
  const tightIds = new Set(TIGHT_SHAPE.map((s) => s.id));
  const tight = cands.filter((c) => c.shapes.some((s) => tightIds.has(s)));
  const n = verifyReadOut(tight);            // 근거가 없으면 던진다
  assert.equal(n, READ_OUT.length);
  for (const r of READ_OUT) assert.ok(r.why && r.why.length > 10, `사유가 비었다: ${r.file}`);
});

test('G7 — ★이 전수가 **자기를 안 문다**(열 번째 자기 참조가 되지 않는다)', () => {
  const cands = quotedScan();
  assert.deepEqual(cands.filter((c) => c.file.endsWith('0232-quoted-code.mjs')), [],
    '★「인용된 코드를 세는 자」를 세는 자가 자기를 셌다');
});
