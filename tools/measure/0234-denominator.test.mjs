/**
 * `0234` 조건 3 의 자 잠금 — ★**분모를 읽는 자가 무엇을 못 읽는가**를 기계가 들게 한다.
 *
 * ★이 자는 **출력 문자열을 구조로 읽는다**(수·단위·이름/자세히 경계) ⇒ 뮤테이션 대조가 필요하다.
 * ★★그리고 **옛 자를 안 고쳤다는 것**도 잠근다 — 옛 측정기가 바뀌면 「대상이 변했나 ·
 *   측정기가 변했나」를 못 가른다(`0199 §6`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { denominatorOf, parseGate, STALE_NOTE } from './0232-gate-audit.mjs';
import {
  denominatorWide, hasAnyCount, fullText, audit, report, VERDICT, BUCKETS, verifyVerdict, matchRows,
} from './0234-gate-denominator.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
/* ★`0336 §3 B4`(결정 7 (A)) — 그 회차 qa 출력(`_workspace/0234/qa-arrival.txt` · gitignore)의
 *   **바이트 그대로 추적 사본**(sha256 은 `fixtures/README.md` 행). 깨끗한 사본에서 D5·D6·D7 이 빨갰고
 *   D9 는 `existsSync` 로 **조용히 통과**했다 — 이제 입력이 늘 있으니 그 우회로도 뺐다. */
const QA = join(ROOT, 'tools', 'measure', 'fixtures', '0234-qa-arrival.txt');

test('D1 ★어순 둘 다 읽는다 — 「13 라우트」와 「라우트 13」(양성·음성)', () => {
  assert.equal(denominatorWide('13 라우트 · 위반 0').n, 13);
  assert.equal(denominatorWide('라우트 13 · 하네스 6 · 안 도는 것 0').n, 13);
  assert.equal(denominatorWide('875 keys match').n, 875);
  // ⓑ 음성 — 단위가 없으면 `null`(**「0」이 아니라 「모른다」**).
  assert.equal(denominatorWide('none outside token files'), null);
  assert.equal(denominatorWide('매핑표 최신 (마진 0.2 미만은 표에 플래그)'), null);
});

test('D2 ★★옛 자는 **자세히만 · 한 어순만** 본다 — 대조군을 그대로 둔다', () => {
  // ★이 두 줄이 「33」이 왜 나왔는지의 전부다. 옛 자를 고치면 이 잠금이 운다.
  assert.equal(denominatorOf('라우트 13 · 하네스 6'), null, '★옛 자가 단위+수를 읽게 바뀌었다 — 대조군이 사라졌다');
  assert.equal(denominatorOf('13 라우트'), 13);
  assert.equal(denominatorOf('875 keys match'), null, '★옛 자의 단위 목록에 `keys` 가 없어야 한다');
});

test('D3 ★이름이 자세히를 삼키는 줄이 실제로 있다 — 그래서 **이름+자세히**를 읽는다', () => {
  const rows = parseGate('[PASS] ✓ render coverage 라우트 13 · 안 도는 것 0\n[PASS] ✓ tests  1794/1794 pass');
  const swallowed = rows.find((r) => r.name.startsWith('render coverage'));
  assert.equal(swallowed.detail, '', '★이 줄은 자세히가 이름에 붙는다(공백 하나)');
  assert.equal(denominatorOf(swallowed.detail), null, '★옛 자는 빈 자세히를 읽어 `null` 을 낸다');
  assert.equal(denominatorWide(fullText(swallowed)).n, 13, '★이름까지 읽으면 나온다');
});

test('D4 ★ⓐ 후보는 **단위에 안 기댄다** — 「센 수가 하나라도 있나」', () => {
  assert.equal(hasAnyCount('none outside token files'), false);
  assert.equal(hasAnyCount('engine locale-pure'), false);
  assert.equal(hasAnyCount('토큰 216 · 소비 199'), true, '★단위 목록에 없는 말이어도 수는 수다');
  assert.equal(hasAnyCount('매핑표 최신 (마진 0.2 미만)'), true, '★문턱도 수다 — 그래서 읽어서 가른다');
});

test('D5 ★등재는 근거가 실재해야 한다 — 유령 이름이면 **던진다**', () => {
  const rows = parseGate('[PASS] ✓ tests  1794/1794 pass');
  assert.throws(() => verifyVerdict(rows), /하나로 안 걸린다/);
  // 앞자리 일치가 **하나**로 걸려야 한다(모호하면 던진다).
  const real = parseGate(readFileSync(QA, 'utf8'));
  for (const v of VERDICT) assert.equal(matchRows(real, v.name).length, 1, `\`${v.name}\` 이 하나로 안 걸린다`);
});

test('D6 ★통 셋이 옛 33 을 **겹침 없이** 덮고, 판정 안 한 것이 0 이다', () => {
  const rows = audit(readFileSync(QA, 'utf8'));
  const old33 = rows.filter((r) => r.status !== 'SKIP' && r.old === null);
  assert.ok(old33.length > 0, '옛 자가 아무것도 못 읽으면 이 비교가 공허하다');
  const sum = BUCKETS.reduce((a, b) => a + old33.filter((r) => r.bucket === b).length, 0);
  assert.equal(sum, old33.length, '★판정 안 한 항목이 있다 — 읽지 않았다는 뜻이다');
  assert.equal(new Set(VERDICT.map((v) => v.name)).size, VERDICT.length, '등재에 중복 이름이 있다');
});

test('D7 ★ⓐ 는 **형태가 낸 후보 ⊆ 확정**이 아니다 — 읽어서 더하고 뺀 것을 적었다', () => {
  const rows = audit(readFileSync(QA, 'utf8'));
  const old33 = rows.filter((r) => r.status !== 'SKIP' && r.old === null);
  const form = old33.filter((r) => r.formA);
  const judged = old33.filter((r) => r.bucket === BUCKETS[0]);
  // ★형태 후보는 **전부** ⓐ 여야 한다(수가 하나도 없는데 ⓑ 로 갔다면 사유가 필요하다).
  for (const r of form) {
    assert.equal(r.bucket, BUCKETS[0], `★수가 하나도 없는데 ⓐ 가 아니다 — ${r.name}`);
  }
  assert.ok(judged.length >= form.length, '읽어서 뺀 것이 있으면 사유가 등재에 있어야 한다');
});

test('D8 ⛔이 자는 **옛 자를 안 고친다** — 파일을 건드렸는지 본다', () => {
  const src = readFileSync(join(ROOT, 'tools', 'measure', '0234-gate-denominator.mjs'), 'utf8');
  assert.ok(/import \{[^}]*denominatorOf[^}]*\} from '\.\/0232-gate-audit\.mjs'/.test(src),
    '★옛 자를 **불러서** 쓴다(베껴 쓰면 대조군이 아니다)');
  assert.ok(!/writeFileSync\([^)]*0232/.test(src), '⛔옛 자의 산출을 덮어쓴다');
});

test('D10 ★★옛 자가 **자기가 무엇인지 말한다**(`0236` 조건 2-b · 수는 그대로)', () => {
  /* ★대조군은 남기되 **인용되면 거짓이 되는 상태**를 막는다 — 자기 입으로 「옛 잣대」라 적게 했다.
   *   ⛔수·잣대는 안 건드렸다: 아래가 **옛 잣대 그대로인지**도 같이 든다(D2 와 같은 방향). */
  assert.match(STALE_NOTE, /옛 잣대/, '★옛 자의 머리말이 사라졌다');
  assert.match(STALE_NOTE, /0234-gate-denominator/, '★지금 값을 내는 자를 안 가리킨다');
  const src = readFileSync(join(ROOT, 'tools', 'measure', '0232-gate-audit.mjs'), 'utf8');
  assert.ok(src.includes('${STALE_NOTE}') || src.includes('STALE_NOTE'), '머리말이 산출에 안 실린다');
  assert.equal(denominatorOf('라우트 13 · 하네스 6'), null, '★머리말을 달면서 잣대를 같이 고쳤다');
});

test('D9 ★산출이 「자2 의 수 = 그 항목의 분모」로 읽히지 않게 **경고를 달았다**', () => {
  assert.ok(existsSync(QA), `★고정 입력이 없다: ${QA} — 조용히 통과하지 않는다`);
  const { L } = report(readFileSync(QA, 'utf8'));
  const md = L.join('\n');
  assert.ok(/증거이지 그 항목의 분모가 아니다/.test(md),
    '★이 경고가 빠지면 다음 사람이 이 수를 분모로 인용한다(이 회차가 고치려던 그 잘못)');
});
