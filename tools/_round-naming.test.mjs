/**
 * `_round-naming` 잠금 — ★**자가 「못 본 것」을 말하는지**(지시 `0238` 조건 1-b).
 *
 * ★이 자가 있는 이유는 **한 번 조용히 당했기 때문**이다(`0236` · `0237 §0`).
 *   ⇒ 잠그는 것은 「지금 0 이다」가 아니라 ★**「0 이어도 찍는다」**이다 —
 *   안 찍는 쪽으로 돌아가면 같은 병이 **다시 조용해진다**.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { offConventionOf, offConventionLine, ROUND_FILE_RE, CONVENTION_RE } from './_round-naming.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const SUP = join(ROOT, '.Lumi_doc', 'supervisor');

test('R1 ★분모와 규약 밖을 **둘 다** 센다(0 은 분모 없이 못 읽는다 · 상수 ③)', () => {
  const r = offConventionOf(['0001-order-a.md', '0002-report-b.md', '0003-c.md', 'README.md', 'STATE.md']);
  assert.equal(r.all, 3, '★회차 꼴이 아닌 파일이 분모에 들어갔다');
  assert.equal(r.strict, 2);
  assert.deepEqual(r.off, ['0003-c.md']);
});

test('R2 ★★**0 이어도 찍는다** — 규약 밖이 없을 때도 줄이 나온다', () => {
  const line = offConventionLine(offConventionOf(['0001-order-a.md']));
  assert.match(line, /규약 밖 \*\*0\*\*/, '★0 일 때 줄이 사라지면 같은 병이 다시 조용해진다');
  assert.match(line, /회차 꼴 파일 1/, '분모를 안 찍는다');
  // 있을 때는 **이름을 대고**, 「안 훑는다」를 말해야 한다.
  const bad = offConventionLine(offConventionOf(['0001-order-a.md', '0002-x.md']));
  assert.match(bad, /0002-x\.md/);
  assert.match(bad, /안 훑는다/);
});

test('R3 ★규약은 `order|report` 두 마디뿐이다(양성·음성)', () => {
  for (const ok of ['0236-order-x.md', '0237-report-y.md', '0001-order-a-b-c.md']) {
    assert.ok(CONVENTION_RE.test(ok), `규약인데 안 걸린다 — ${ok}`);
    assert.ok(ROUND_FILE_RE.test(ok));
  }
  for (const no of ['0236-the-marker.md', '0236-orders-x.md', 'D0001-order-x.md', 'README.md']) {
    assert.ok(!CONVENTION_RE.test(no), `규약이 아닌데 걸린다 — ${no}`);
  }
  // ★`D0001` 계열은 **회차 꼴이 아니다**(분모 밖) — 규약 밖으로 세면 매회 가짜 적색이 선다.
  assert.deepEqual(offConventionOf(['D0001-order-x.md']).off, []);
});

test('R4 ★★지금 저장소에 규약 밖 **0**(`0236` 때는 1 이었다)', () => {
  const r = offConventionOf(readdirSync(SUP));
  assert.deepEqual(r.off, [], '★규약 밖 회차 파일이 생겼다 — 세 자가 그 파일을 못 본다');
  assert.ok(r.all > 200, `회차 꼴 파일이 ${r.all} 뿐이다 — 이 확인이 공허하다`);
});

test('R5 ★★고치기 **전** 판본에는 규약 밖이 **1** 이었다(같은 자로 재서 증거를 남긴다)', () => {
  /* ⛔「전」을 말로 적지 않는다 — `git` 이 들고 있는 **그때의 이름 목록**에 **같은 자**를 댄다.
   *   ★이것이 「대상이 변했나 · 측정기가 변했나」를 가르는 유일한 방법이다(`0199 §6`). */
  const names = execFileSync('git', ['ls-tree', '--name-only', 'a789f55', '.Lumi_doc/supervisor/'],
    { cwd: ROOT, encoding: 'utf8' }).split('\n').map((p) => p.split('/').pop()).filter(Boolean);
  const before = offConventionOf(names);
  assert.equal(before.off.length, 1, `★고치기 전 규약 밖이 1 이 아니다 — ${before.off.join(' ')}`);
  assert.match(before.off[0], /^0236-/, '★그 하나가 0236 이 아니다');
  assert.ok(before.all > 200);
});

test('R7 ★★**분모 밖으로 뺀 것을 세고 적는다** — 합본 생성물(`NNNN.md`)', () => {
  /* ⚠️★이 저장소에는 이름이 `0030.md` 인 **합본 생성물**이 있다(`bridge-round --merge` 산출).
   *   하이픈이 없어 **분모(회차 꼴)에도 안 들어온다** — 원본이 아니라 읽기용이라 그것이 맞다.
   *   ⛔그러나 **말없이 빼면 「없다」로 읽힌다** ⇒ 수를 같이 낸다(실행 규칙 5). */
  const r = offConventionOf(readdirSync(SUP));
  assert.ok(r.merged.length > 0, '★합본이 0 — 이 제외가 공허하다(규칙이 바뀌었으면 주석을 고쳐라)');
  assert.ok(r.merged.every((n) => /^\d{4}\.md$/.test(n)));
  assert.match(offConventionLine(r), /분모 밖: 합본 생성물 \d+/, '★제외를 안 찍는다');
  // 합본은 **규약 밖으로 세면 안 된다**(매회 가짜 적색이 선다).
  assert.deepEqual(r.off.filter((n) => /^\d{4}\.md$/.test(n)), []);
});

test('R6 ★세 자가 **전부** 이 줄을 찍는다 — 하나라도 빠지면 그 자가 다시 조용해진다', () => {
  for (const f of ['tools/order-conflict.mjs', 'tools/bridge-round.mjs', 'tools/measure/0230-order-copy.mjs']) {
    const src = readFileSync(join(ROOT, f), 'utf8');
    assert.match(src, /offConventionLine/, `★${f} 이 「규약 밖 N」을 안 찍는다`);
    assert.match(src, /_round-naming/, `★${f} 이 공용 자를 안 쓴다(두 벌이 갈라진다)`);
  }
});
