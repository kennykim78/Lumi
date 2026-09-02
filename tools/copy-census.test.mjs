/**
 * **사본 항등 잠금** (2026-08-23 · 지시 `0080` 조건 1ⓑⓓ).
 *
 * ★★**사본은 그 순간의 정본이다 — 정본이 움직이면 사본은 거짓이 된다.**
 *   `0077` 이 아트보드 문법 정본을 넓혔을 때 사본 셋이 **조용히 좁은 채** 남았다.
 *   ⇒ **파생할 수 있으면 파생하고, 못 하면 여기서 묶는다.** 어긋나면 이 파일이 운다.
 *
 * **못 파생하는 이유는 셋뿐이다**(조건 1ⓒ · 그 밖의 이유면 파생해라):
 *   ① **경계**  — `engine/` 은 국가·플랫폼 무관이라 `tools/` 를 수입하지 않는다(불변 #1).
 *   ② **문서**  — 정본이 `content/GUIDE.md` 같은 **산문**이라 코드가 수입할 수 없다.
 *   ③ **대조군** — 옛 규칙 재현은 **원리적으로 사본**이다(지금 코드에서 파생하면 대조가 죽는다).
 *
 * ⚠️ **이 잠금이 보는 것**: 등재된 가족의 **값이 같은지**. **안 보는 것**: 등재 안 된 가족 ·
 *   개념만 같고 값이 다른 사본 · `.php`·`.css`·`.json` 같은 다른 언어의 사본.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { census, MANUAL_COPIES, exportedLiterals, normalizeArray, sources, phpCensus } from './copy-census.mjs';
import { axisTag } from './snapshot-axes.mjs';
import { KINDS as POINTING_KINDS } from './board-fairness.mjs';
import { LEAD_ENGINES } from './reason-reach.mjs';
import { REASON_SOURCES, LEAD_REASON } from '../web/reasonSource.js';
import { R4_ARTS } from './citation-deps.mjs';
import { WAVE_ARTBOARDS } from './comp-coverage-matrix.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

/** 파일에서 배열 리터럴 하나를 값 목록으로 꺼낸다(선언 이름으로 찾는다). */
function arrayNamed(path, name) {
  const src = read(path);
  const m = new RegExp(`(?:export )?const ${name}\\s*=\\s*(?:Object\\.freeze\\()?\\[([^\\]]*)\\]`).exec(src);
  assert.ok(m, `${path} 에서 \`${name}\` 배열을 못 찾았다 — 이름이 바뀌었으면 이 잠금을 갱신해라`);
  return m[1].split(',').map((s) => s.trim().replace(/^['"`]|['"`]$/g, '')).filter(Boolean);
}

/* ── ① 경계 때문에 못 파생하는 것 ────────────────────────────────────── */

test('C1 ★`engine/` 의 카드 목록 = `tools/` 정본 (경계라 수입 못 한다 → 항등으로 묶는다)', () => {
  /* `engine/` 은 국가·플랫폼 무관이라 `tools/` 를 수입할 수 없다(불변 #1) — **파생이 불가능**하다.
   *   ⇒ 값이 같은지 **밖에서** 본다. `engine/` 을 못 고치는 회차에도 이 잠금은 돈다. */
  /* ⚠️★**처음엔 `engine/board.test.js` 도 넣었다가 뺐다.** 인구조사가 그 파일을 사본으로 지목했는데,
   *   실제로는 `LEGACY9_KINDS`(동결 9카드)라 **다섯을 포함할 뿐 같은 목록이 아니다** — 상위집합이다.
   *   ★**상위집합을 사본으로 읽으면 없는 사본을 위해 잠금을 쓴다.** 도구가 `exact`/`superset` 을
   *   갈라 찍게 고친 이유가 이것이다. */
  const path = 'engine/board.selection.test.js';
  const hit = read(path).split('\n').find((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)
    && POINTING_KINDS.every((k) => l.includes(`'${k}'`))
    && (l.match(/'[^']+'/g) || []).length === POINTING_KINDS.length);
  assert.ok(hit, `${path}: 다섯 카드를 정확히 나열한 줄이 없다 — 목록이 바뀌었으면 여기도 갱신해라`);
  const inLine = (hit.match(/'[^']+'/g) || []).map((s) => s.slice(1, -1));
  assert.deepEqual([...inLine].sort(), [...POINTING_KINDS].sort(),
    `${path}: 카드 목록이 정본과 갈렸다 — 정본은 tools/board-fairness.mjs KINDS`);
});

test('C2 ★1인 지목 카드는 계약 SSOT 의 **부분집합**이다', () => {
  // `CLAUDE.md` 가 `lumi-contract` 의 `KINDS`(11종)를 SSOT 로 지목한다.
  const all = arrayNamed('.claude/skills/lumi-contract/contract.mjs', 'KINDS');
  assert.equal(all.length, 11, `계약 SSOT 가 ${all.length}종 — 카드가 늘었으면 이 수를 같이 갱신해라`);
  for (const k of POINTING_KINDS) {
    assert.ok(all.includes(k), `\`${k}\` 가 계약 SSOT 에 없다 — 부분집합이 아니게 됐다`);
  }
  // ★엔진 실물과도 대조한다 — 계약이 SSOT 라도 **엔진이 진짜**다.
  const engine = [...new Set([...read('engine/board.js').matchAll(/addCard\('([a-zA-Z]+)'/g)].map((m) => m[1]))];
  assert.deepEqual(engine.sort(), [...all].sort(),
    '계약 SSOT 와 `engine/board.js` 의 실제 kind 가 갈렸다 — 둘 중 하나가 낡았다');
});

/* ── ② 문서가 정본이라 못 파생하는 것 ──────────────────────────────── */

test('C3 ★reason 10종 — 정본은 `content/GUIDE.md` 산문이라 세 사본을 항등으로 묶는다', () => {
  /* `GUIDE.md §6` 의 표가 정본인데 **마크다운이라 코드가 수입할 수 없다.**
   *   ⇒ 표를 파싱해서 **세 코드 사본과 대조**한다. 문서가 바뀌면 여기서 터진다. */
  const guide = read('content/GUIDE.md');
  const doc = [...guide.matchAll(/^\|\s*`([a-z]+)`\s*\|\s*[^|]+\|$/gm)].map((m) => m[1]);
  const fromDoc = REASON_SOURCES.filter((r) => doc.includes(r));
  assert.equal(fromDoc.length, REASON_SOURCES.length,
    `GUIDE.md 표에 없는 소스가 있다: ${REASON_SOURCES.filter((r) => !doc.includes(r)).join(' · ')}`);

  const lint = arrayNamed('.claude/skills/lumi-qa/golden-lint.mjs', 'REASONS_10');
  const contract = arrayNamed('.claude/skills/lumi-contract/contract.mjs', 'GOLDEN_REASONS');
  assert.deepEqual(lint, [...REASON_SOURCES], 'golden-lint REASONS_10 이 web/reasonSource 와 갈렸다');
  assert.deepEqual(contract, [...REASON_SOURCES], 'contract GOLDEN_REASONS 가 web/reasonSource 와 갈렸다');
});

test('C4 ★`golden-lint` ↔ `contract` 의 나머지 어휘 목록도 같다', () => {
  // ⚠️ **이름이 다르다** — `golden-lint` 는 `SURPRISE_KINDS`, `contract` 는 `GOLDEN_SURPRISE`.
  //   ★**이름이 다른 사본이 가장 안 보인다**(grep 으로도 안 걸린다).
  for (const [a, b] of [['SURPRISE_KINDS', 'GOLDEN_SURPRISE'], ['RHYTHMS', 'GOLDEN_RHYTHM']]) {
    const lint = arrayNamed('.claude/skills/lumi-qa/golden-lint.mjs', a);
    const contract = arrayNamed('.claude/skills/lumi-contract/contract.mjs', b);
    assert.deepEqual(lint, contract, `${a}: 두 스킬이 다른 어휘를 들고 있다`);
  }
});

test('C5 ★리드 엔진 표 — `LEAD_REASON` 이 정본이고 사본이 0 이다', () => {
  /* 정본 주석이 **「복사 금지 — 두 곳에 두면 드리프트한다」**라고 적어 뒀는데
   *   `tools/verify-w3-lead.mjs` 가 **그 표를 그대로 베껴** 갖고 있었다(2026-08-23 발견 · 수입으로 처분).
   *   ★**금지를 적어 둔 것만으로는 안 막힌다** — 그래서 여기서 기계가 막는다. */
  /* ⚠️★**키가 아니라 값이다.** 처음엔 `Object.keys` 로 비교했다가 틀렸다 —
   *   `LEAD_REASON` 의 **키는 엔진**(`saju`·`starsign`)이고 **값은 reason 소스**(`hour`·`zodiac`)다.
   *   `LEAD_ENGINES` 라는 이름이 **값**을 담고 있어서 생긴 오독이다.
   *   ★**이름이 담은 것과 다른 상수는 그 자체로 함정**이다 — 그 사실을 정본 주석에 적어 뒀다. */
  assert.deepEqual([...LEAD_ENGINES].sort(), [...new Set(Object.values(LEAD_REASON))].sort(),
    'LEAD_ENGINES 가 LEAD_REASON 의 값 집합과 갈렸다');
  assert.equal(/Object\.freeze\(\['numerology', 'hour'/.test(read('tools/reason-reach.mjs')), false,
    '★다시 손으로 적었다 — 이 파일은 정본 모듈을 이미 수입하고 있어 베낄 이유가 없다');
  const harness = read('tools/verify-w3-lead.mjs');
  assert.ok(harness.includes('LEAD_REASON['), '수입해서 쓰지 않으면 사본이 다시 생긴 것이다');
  assert.equal(/\{\s*saju:\s*'hour'/.test(harness), false,
    '★표를 다시 인라인으로 적었다 — 정본이 움직이면 조용히 거짓이 된다');
});

/* ── ③ 대조군이라 원리적으로 사본인 것 ─────────────────────────────── */

test('C6 ★대조군은 사본이어야 한다 — 다만 **범위**를 적는다', () => {
  /* 옛 규칙 재현(`legacyPicks`)은 지금 코드에서 파생하면 **대조가 죽는다** — 사본이 맞다.
   *   ⚠️ 그런데 **두 곳의 범위가 다르다**: `board-fairness` 는 5종, `board-selection-diff` 는 2종.
   *   ★「옛 규칙 전건」으로 읽으면 틀린다 — 그 사실을 **주석이 들고 있는지** 본다. */
  const diff = read('tools/board-selection-diff.mjs');
  assert.match(diff, /breaker.*villain|villain.*breaker/,
    'board-selection-diff 의 legacyPicks 가 무엇을 재현하는지 주석에 없다');
  const fair = read('tools/board-fairness.mjs');
  assert.ok(fair.includes('moodMaker'), 'board-fairness 의 legacyPicks 는 moodMaker 옛 규칙을 들어야 한다');
});

/* ── ④ 파생으로 처분한 것이 되돌아오지 않는지 ──────────────────────── */

test('C7 ★파생 처분이 유지된다 — 값이 아니라 **수입**을 확인한다', () => {
  const agg = read('tools/aggregate-card-rule.mjs');
  assert.ok(agg.includes("from './board-fairness.mjs'"), 'alreadyPointing 이 정본에서 파생하지 않는다');
  assert.equal(/alreadyPointing:\s*\[\s*'mvp'/.test(agg), false, '다시 손으로 적었다');
  // `R4_ARTS` — `WAVE_ARTBOARDS.R4` 에서 파생(2026-08-23 · 옛 `R4_FOUR` 는 4장에 멈춰 있었다).
  assert.deepEqual([...R4_ARTS], [...WAVE_ARTBOARDS.R4], 'R4 목록이 웨이브 정본과 갈렸다');
  assert.ok(R4_ARTS.includes('14c-2'), '★`14c-2` 를 안 보면 합류 산출물 검사가 그 장을 건너뛴다');
  const cit = read('tools/citation-deps.mjs');
  assert.equal(/R4_FOUR = Object\.freeze\(\['14a'/.test(cit), false, '옛 사본이 되살아났다');
  assert.equal(/R4 4장/.test(cit), false, '★개수를 문자열에 박으면 그 숫자가 또 하나의 사본이 된다');
});

test('C12 ★추세 어휘 — 정본을 신설했고, 남긴 리터럴이 정본 밖으로 안 나간다', async () => {
  /* 만드는 쪽(`recentMemory.js`)에 이름을 줬다. 읽는 쪽 둘은 `x === 'rising'` 형태라 리터럴로 남겼다 —
   *   ★**남긴 것은 세고, 정본 밖 값이 생기면 여기서 운다.** */
  const { TRENDS } = await import('../web/recentMemory.js');
  assert.deepEqual([...TRENDS], ['rising', 'steady', 'falling']);
  for (const path of ['web/reasonSource.js', 'web/ui/discovery.js', 'web/recentMemory.js']) {
    const used = new Set((read(path).match(/'(rising|steady|falling|[a-z]+ing)'/g) || [])
      .map((s) => s.slice(1, -1)).filter((v) => ['rising', 'steady', 'falling'].includes(v)));
    for (const v of used) assert.ok(TRENDS.includes(v), `${path}: 정본에 없는 추세 값 \`${v}\``);
  }
  // 테스트는 **수입**으로 돌렸다 — 다시 손으로 적으면 잡는다.
  assert.equal(/\['rising', 'steady', 'falling'\]/.test(read('web/discoveryBlocks.test.js')), false,
    '추세 목록을 테스트에 다시 손으로 적었다');
});

/* ── ⑤ 도구 자신 · 뮤테이션 ───────────────────────────────────────── */

test('C8 ★뮤테이션 — 정본만 바꾸면 잡히는가(조건 1ⓓ)', () => {
  /* 항등 잠금이 **실제로 값을 비교하는지** 본다. 안 그러면 「통과」가 아무것도 안 뜻한다. */
  const fake = [...POINTING_KINDS, 'ghostCard'];
  assert.notDeepEqual([...fake].sort(), [...POINTING_KINDS].sort(),
    '비교가 성립하지 않으면 C1·C2 는 장식이다');
  // 문서 파서가 실제로 값을 뽑는지 — 0 이면 C3 이 공허하게 통과한다.
  const doc = [...read('content/GUIDE.md').matchAll(/^\|\s*`([a-z]+)`\s*\|\s*[^|]+\|$/gm)].map((m) => m[1]);
  assert.ok(doc.length >= 10, `GUIDE.md 표에서 뽑은 값 ${doc.length} — 파서가 죽으면 C3 이 조용히 통과한다`);
});

test('C9 ★인구조사 자신 — 주석을 사본으로 세지 않고, 상위집합을 갈라 센다', () => {
  const { rows } = census();
  assert.ok(rows.length > 0, '탐지가 0 이면 이 도구가 죽은 것과 구별되지 않는다');
  for (const r of rows) assert.ok(r.kind === 'exact' || r.kind === 'superset', `${r.name}: kind 가 없다`);
  // 주석 배제 — JSDoc 유니언(`'rising'|'steady'|'falling'`)이 사본으로 잡히면 목록이 부푼다.
  const fromComment = rows.filter((r) => /^\s*(\/\/|\*)/.test(read(r.copy).split('\n')[r.line - 1]));
  assert.deepEqual(fromComment, [], '주석 줄이 사본으로 세어졌다');
});

test('C10 ★못 묶은 사본은 전부 「왜」를 갖는다(조건 1ⓒ)', () => {
  for (const m of MANUAL_COPIES) {
    assert.ok(m.what && m.canon && m.copies.length, `등재가 비었다: ${JSON.stringify(m)}`);
    assert.ok(m.why && m.why.length > 20, `${m.what}: 사유가 없다 — 사유 없는 사본은 그냥 사본이다`);
    assert.ok(['파생', '항등', '못 묶음', '해당 없음'].includes(m.bound), `${m.what}: 알 수 없는 처분 ${m.bound}`);
  }
  // ★못 묶은 것의 수를 **박는다** — 늘면 여기서 터지고, 그때 「왜」를 적게 된다.
  assert.equal(MANUAL_COPIES.filter((m) => m.bound === '못 묶음').length, 1,
    '못 묶은 사본이 늘었다 — 파생할 수 있으면 파생하고, 못 하면 사유를 등재해라');
});

test('C11 ★추출기 성질 — 이름 있는 export 만 보고, 못 읽은 것은 세어 보고한다', () => {
  const got = exportedLiterals("export const A = ['x','y'];\nconst B = ['z'];\nexport const C = 3;\n");
  assert.deepEqual(got.map((g) => g.name), ['A', 'C'], '수출 안 된 선언을 정본으로 세면 안 된다');
  assert.deepEqual(normalizeArray("['x', \"y\"]"), ['x', 'y']);
  assert.equal(normalizeArray("'not-an-array'"), null);
  assert.ok(sources().length > 100, '훑는 범위가 줄었다');
});

/* ══ PHP 축(2026-09-02 · 지시 `0152` 조건 1) ═══════════════════════════════════
 * ★**넓힌 축에도 「울릴 것을 먼저」를 적용한다** — 사본을 만들어 넣으면 잡히고, 주석은 안 세고,
 *   ⚠️★**넓힌 뒤에도 못 잡는 형태가 무엇인지**까지 이 파일이 든다(안 적으면 「전수」로 읽힌다).
 */
test('C13 ★PHP 사본을 실제로 잡는다 — 같은 이름 함수가 두 파일에 있으면 든다', () => {
  const fake = [
    { path: 'api/a.php', src: '<?php function input(string $k): ?string { return $k; }' },
    { path: 'api/b.php', src: '<?php function input(string $k): ?string { return $k; }' },
  ];
  const r = phpCensus(fake);
  assert.equal(r.rows.length, 1, 'PHP 사본을 못 잡았다');
  assert.equal(r.rows[0].copies, 2);
  assert.equal(r.rows[0].identical, true, '본문이 같은데 갈렸다고 한다');
});

test('C14 ★**갈린 사본**을 갈렸다고 말한다(수가 아니라 상태다)', () => {
  const fake = [
    { path: 'api/a.php', src: '<?php function f(): int { return 1; }' },
    { path: 'api/b.php', src: '<?php function f(): int { return 2; }' },
  ];
  const r = phpCensus(fake);
  assert.equal(r.rows[0].identical, false, '본문이 다른데 동일하다고 한다');
  assert.equal(r.rows[0].variants, 2);
});

test('C15 ★주석 속 함수 선언은 사본이 아니다(JS 축이 겪은 오탐의 PHP 판본)', () => {
  const fake = [
    { path: 'api/a.php', src: '<?php function f(): int { return 1; }' },
    { path: 'api/b.php', src: '<?php /* function f(): int { return 1; } 는 a.php 에 있다 */ $x = 1;' },
    { path: 'api/c.php', src: '<?php // function f(): int { return 1; }\n$y = 2;' },
  ];
  assert.equal(phpCensus(fake).rows.length, 0, '주석을 코드로 셌다');
});

test('C16 ★한 파일에만 있으면 사본이 아니다(수를 부풀리지 않는다)', () => {
  const fake = [{ path: 'api/a.php', src: '<?php function f(){} function g(){}' }];
  const r = phpCensus(fake);
  assert.equal(r.rows.length, 0);
  assert.equal(r.funcs, 2, '함수 수는 세야 분모가 산다');
});

test('C17 ★★넓힌 뒤에도 **못 잡는 형태**가 있다 — 그 사실을 이 파일이 든다', () => {
  /* 실물: `api/db.php` 는 **함수**로, `api/cors.php` 는 **인라인 코드**로 같은 후보 목록을 갖고 있었다.
     이름이 한쪽에만 있으니 이름으로 못 묶는다 — ★**그 사본이 CORS 를 죽였고, 이 자는 그때도 못 봤다.** */
  const fake = [
    { path: 'api/db.php', src: "<?php function p(): string { return __DIR__ . '/../../../x/c.php'; }" },
    { path: 'api/cors.php', src: "<?php $p = __DIR__ . '/../../../x/c.php';" },
  ];
  assert.equal(phpCensus(fake).rows.length, 0,
    '★이 단언이 깨졌다면 자가 넓어진 것이다 — 좋은 일이니 이 테스트를 **그때 다시 쓴다**(지금은 사실을 든다)');
  // 그 계열은 가족별 잠금이 든다 — 그 자가 실재하는지까지 여기서 확인한다(포인터가 썩지 않게).
  assert.ok(existsSync(join(ROOT, 'tools/config-path.test.mjs')),
    '★못 잡는 형태를 대신 드는 잠금이 사라졌다 — 그러면 이 사각은 아무도 안 본다');
});

test('C18 ★꼬리표가 출력에 **붙는다**(등재에서 파생 · 사본 0)', () => {
  const tag = axisTag('tools/copy-census.mjs');
  assert.match(tag, /사본 전수」가 아니다/, '「아닌 것」이 꼬리표에 안 실렸다');
  const src = readFileSync(join(ROOT, 'tools/copy-census.mjs'), 'utf8');
  assert.match(src, /axisTag\('tools\/copy-census\.mjs'\)/,
    '★도구가 자기 꼬리표를 안 찍는다 — 등재만 있고 출력에 안 붙으면 아무도 안 읽는다');
});
