/**
 * `0259-write-default` 잠금 — ★**이 자가 「기본이 쓰기」를 정말 무는지**를 든다.
 *
 * ⛔**수를 박지 않는다.** 「기본이 쓰기인 것 12」는 고치면 **줄어드는 수**라 절대수로 박으면
 *   다음 사람이 고칠 때마다 빨개진다(`count-locks` 의 「소음위험」). 여기서 드는 것은 **성질**이다.
 *
 * ★**순서가 규율이다**(`0259 §7`): 뒤집기 **전에** `W4` 가 **빨개지는 것을 보이고**, 뒤집은 뒤 초록으로 간다.
 *   ⛔「운다」를 안 보이고 초록으로 가면 그건 **상수 ⑨ 의 가족**이다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  NO_WRITE_ROOTS, toolFiles, cliBlock, writesProduct, defaultWrites, census,
} from './0259-write-default.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
/** ⛔주석·문자열이 아니라 **수입 문장**으로 센다(스캐너는 「하는 줄」과 「말하는 줄」을 못 가른다). */
const IMPORTS_GATE = /^import \{[^}]*\} from '\.\.\/_pack-write-gate\.mjs';$/m;

/** 합성 소스 — ⛔파일을 안 만든다. 따옴표 뒤 `${…}` 를 쓰지 않는다(`strip-strings` 가 터진다). */
const src = (...lines) => lines.join('\n');
const CLI = 'if (isMain(import.meta.url)) {';

test('W1 ★양성 대조 — **기본이 쓰기**인 꼴을 문다(안 물면 이 자는 아무것도 안 본다)', () => {
  const body = src(
    "const DIR = join(ROOT, 'content', 'ko', '_v2');",
    CLI,
    "  if (process.argv.includes('--check')) {",
    '    process.exit(0);',
    '  }',
    '  rmSync(DIR, { recursive: true });',
    "  writeFileSync(join(DIR, 'a.json'), body, 'utf8');",
    '}',
  );
  assert.deepEqual(writesProduct(body, '.', 'tools/measure/x.mjs'), { root: 'content', how: 'DIR' });
  assert.equal(defaultWrites(cliBlock(body)), true);
});

test('W2 ★반대 방향 — `--write` 를 요구하면 **안 문다**(잣대가 너무 넓지 않다)', () => {
  const body = src(
    "const DIR = join(ROOT, 'content', 'ko', '_v2');",
    CLI,
    "  if (!process.argv.includes('--write')) {",
    '    process.exit(0);',
    '  }',
    "  writeFileSync(join(DIR, 'a.json'), body, 'utf8');",
    '}',
  );
  assert.equal(defaultWrites(cliBlock(body)), false, '`--write` 가 있는데 기본 쓰기로 셌다');
});

test('W3 ★`_workspace/` 전용은 **이 규칙 밖**이다', () => {
  const body = src(
    CLI,
    "  writeFileSync(join(ROOT, '_workspace/0259/x.md'), body, 'utf8');",
    '}',
  );
  assert.equal(writesProduct(body, '.', 'tools/measure/x.mjs'), null, '스크래치를 제품으로 셌다');
});

test('W3b ★쓰기가 아예 없으면 대상이 아니다', () => {
  const body = src(CLI, "  console.log('hi');", '}');
  assert.equal(writesProduct(body, '.', 'tools/measure/x.mjs'), null);
});

test('W4 ★★전수 — 제품에 쓰면서 **기본이 쓰기**인 자가 0 이다', () => {
  const m = census();
  assert.ok(m.scanned > 50, '훑은 자 ' + m.scanned + ' — 스캔이 비면 아래가 공허하다');
  assert.ok(m.product.length > 0, '★제품에 쓰는 자가 0 — 잣대가 죽었다(그럴 리 없다)');
  assert.deepEqual(m.offenders.map((row) => row.file), [],
    '★제품에 쓰는데 기본이 쓰기인 자가 있다 — `--write` 를 줘야 쓰게 고쳐라(`0259 §6-b`)');
});

test('W5 ★「모름」을 0 으로 안 뭉갠다 — 있으면 이름으로 든다', () => {
  const m = census();
  assert.deepEqual(m.unknown.map((row) => row.file), [],
    '`DIR` 수입 사슬이 한 다리보다 길다 — 자를 넓히거나 등재해라');
});

test('W7 ★★**기준 없는 자는 주인의 자리를 안 쓴다** — 게이트를 쓰는 자는 제품 쓰기 목록에 없다', () => {
  /* ★`0259 §6-d` 1 의 처분: 쓰기를 **지우지 않고** 자리를 뺏었다 ⇒ 열한 자는 이제 `--out` 을 받아야 쓴다.
     ⇒ 이 자(제품 쓰기 전수)가 그들을 더는 **제품에 쓰는 자**로 세면 안 된다.
     ⛔손 목록으로 열한을 적지 않는다 — **게이트를 수입하는가**로 고른다(등재는 썩는다 · `0228-cli-sweep` 선례). */
  const dir = join(ROOT, 'tools', 'measure');
  const gated = readdirSync(dir)
    .filter((name) => /-pack-(?:skeleton|seat|patch)\.mjs$/.test(name))
    .filter((name) => IMPORTS_GATE.test(readFileSync(join(dir, name), 'utf8')))
    .map((name) => 'tools/measure/' + name);
  assert.ok(gated.length > 1, '게이트를 쓰는 자가 ' + gated.length + ' — 사슬이 안 걸렸다(아래가 공허해진다)');

  const m = census();
  const product = new Set(m.product.map((row) => row.file));
  assert.deepEqual(gated.filter((rel) => product.has(rel)), [],
    '★게이트를 쓰는데 **아직 제품에 직접 쓴다** — 쓰기 경로가 둘이면 게이트가 우회된다');
  assert.ok(product.size > 0, '★제품에 쓰는 자가 0 — **주인까지 사라졌다**(잣대가 죽었다)');
});

test('W6 ★범위가 **감독이 준 것**과 같다(사본이 아니라 다른 축)', () => {
  assert.deepEqual([...NO_WRITE_ROOTS], ['content', 'web', 'engine']);
  assert.ok(toolFiles().every((rel) => rel.endsWith('.mjs')));
});
