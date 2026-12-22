/**
 * 검사 인벤토리 **뮤테이션 잠금**.
 * 상한은 "걸린다는 것"을 보여야 상한이다 — 넘겨서 FAIL 하는지 실제로 돌린다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, sep } from 'node:path';
import { inventory, TOOLS, KINDS, REQUIRES_BLINDSPOT, UNDECLARED_MAX, FLIPPED_MAX, BLINDSPOT_PLACE } from './check-inventory.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/* ────────────────────────────────────────────────────────────────
 * 고정 입력 — ★**그릇은 `tools/measure/fixtures/` 하나다**(판정 `0267` 2).
 *
 * ★왜 이 자가 드나 — `0265` 2 는 「고정 입력은 하나뿐」이라는 **받은 수** 위에서
 *   「축을 안 연다」로 판정했는데 실측은 **셋**이었고 그릇은 **이미 서 있었다.**
 *   ⇒ 없던 것은 그릇이 아니라 **세는 자**다. 그래서 여기에 둔다.
 *
 * ★**범위 한 줄**(상수 ③): `tools/measure/`(재귀). ⛔`tools/` 직하(`deploy.sh`·`smoke.sh`)는 **밖**이고,
 *   `tests/fixtures/external/`·`derived/` 는 **다른 그릇**이라 이 자가 원리적으로 안 본다.
 *
 * ⚠️**안 보는 것**: 행의 **유무**만 본다 — 행의 내용(주인 자·잠금)이 참인지는 안 본다.
 * ──────────────────────────────────────────────────────────────── */
const MEASURE_DIR = join(ROOT, 'tools', 'measure');
const FIXTURES_DIR = join(MEASURE_DIR, 'fixtures');
/** ⛔코드로 치는 확장자. 이 둘이 아니면 고정 입력 후보다. */
const CODE_EXT = ['.mjs', '.js'];
/** ★제외는 **목록으로 적고 센다** — 지금 하나(`README.md`)뿐이다. 늘리려면 여기에 적고 나서 늘린다. */
const NON_CODE_ALLOWED = ['README.md'];

/**
 * `dir` 아래 파일을 재귀로 모은다 — `skip` 에 든 디렉터리는 안 내려간다(`base` 기준 상대 경로).
 * ★`base` 를 인자로 둔 이유는 **뮤테이션 대조** 때문이다 — 같은 코드를 **다른 나무**에 대야
 *   「이 단언이 실제로 우는가」가 보인다(⛔베껴 쓰면 같은 코드로 같은 답이 나와 0 을 잠근다).
 */
function walk(dir, skip = [], base = ROOT) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { if (!skip.includes(p)) out.push(...walk(p, skip, base)); continue; }
    out.push(p.slice(base.length + 1).replaceAll(sep, '/'));
  }
  return out;
}

test('베이스라인 — 분모 33 · 선언 19 · 미선언 14 · 뒤집힘 1', () => {
  const rows = inventory();
  const req = rows.filter((r) => REQUIRES_BLINDSPOT.includes(r.kind));
  // +1 = tools/lead-sim.mjs(2026-08-09 · 만들면서 한계를 출력에 적음)
  // +1 = .claude/skills/lumi-qa/token-role-lint.mjs(2026-08-10 · 헤더에 "안 보는 것" 4항 선언)
  // +1 = tools/verify-w3-lead.mjs(2026-08-10 R1 W3 C3 · 실렌더 하네스 — 한계를 출력 말미에 찍는다)
  // +1 = tools/measure/0257-sum-locks.mjs(2026-09-17 `0257 §6-b` · 상수 ⑨ 전수 —
  //      ★한계를 `LIMITS` 한 상수에서 **헤더와 출력 양쪽**으로 낸다(일회성검증의 검문소는 출력이다).
  //      ⛔미선언 상한 14 는 **안 밀렸다** — 새 자는 선언 쪽으로 들어갔다.
  // +2 = tools/measure/0259-write-default.mjs · 0259-plan-fixture.mjs(2026-09-18 `0259 §6-b`)
  //      앞은 **제품에 쓰는 자 전수**(한계를 헤더와 `report()` 양쪽에), 뒤는 **`plan` 픽스처**(한계를 `LIMITS` 한 상수에서).
  //      ⛔미선언 상한 14 는 **안 밀렸다** — 새 자 둘 다 선언 쪽으로 들어갔다(30→32 · 16→18).
  //      ⚠️같은 회차에 `tools/_pack-write-gate.mjs` 가 **인프라**로 등재됐지만 그건 분모 밖이다(아래 시험이 든다).
  // +1 = tools/copy-plain.mjs(0451 W5 · 헤더에 관측 범위와 못 보는 것 선언). 상한은 그대로다.
  assert.equal(req.length, 33);
  assert.equal(req.filter((r) => r.선언).length, 19);
  assert.equal(req.filter((r) => !r.선언).length, UNDECLARED_MAX);
  assert.equal(rows.filter((r) => r.뒤집힘).length, FLIPPED_MAX);
});

test('선언 경로가 전부 실재한다 — "모르면 터진다"', () => {
  for (const [p] of TOOLS) {
    assert.ok(existsSync(join(ROOT, p.replaceAll('/', sep))), `경로 부재: ${p}`);
  }
});

test('copy-plain은 한계를 선언한 상시검사로 정확히 한 번 등재된다', () => {
  const listed = inventory().filter((r) => r.path === 'tools/copy-plain.mjs');
  assert.equal(listed.length, 1);
  assert.equal(listed[0].kind, '상시검사');
  assert.equal(listed[0].선언, true);
});

test('종류는 목록 안 · 분모는 상시검사+일회성검증만', () => {
  for (const [p, k] of TOOLS) assert.ok(KINDS.includes(k), `${p} 종류 '${k}' 목록 외`);
  assert.deepEqual(REQUIRES_BLINDSPOT, ['상시검사', '일회성검증']);
  // 대상 아닌 셋은 판정을 안 내므로 분모에 들어가면 안 된다(분모 오염 재발 방지)
  const 대상아님 = inventory().filter((r) => !REQUIRES_BLINDSPOT.includes(r.kind));
  // 2026-08-10: `tools/_is-main.mjs`(진입점 판정 헬퍼 · 인프라) 등재로 6 → 7.
  //   판정을 내지 않으므로 분모(상시검사+일회성검증)는 그대로 29 다.
  // 2026-09-18(`0259 §6-e`): `tools/_pack-write-gate.mjs`(쓰기 **자리** 게이트 · 인프라) 등재로 7 → 8.
  //   ★이 자도 **판정을 내지 않는다** — 자리를 주거나 거절할 뿐이고 「무엇이 옳은가」는 안 본다.
  //   같은 회차에 분모 쪽은 둘 늘었다(`0259-write-default`·`0259-plan-fixture` = 일회성검증).
  // 2026-10-15(`0360` L2): `tools/lunar-table-gen.mjs`(KASI 원표 → `locale/kr/lunarTable.js` · 생성기) 등재로 8 → 9.
  //   판정을 내지 않는다(답 보존은 `engine/lunar.test.js` 가 잰다) — 분모 32 그대로.
  // 2026-11-01(`0390` RM): `tools/tmp-rm.mjs`(임시 폴더 지우개 · 인프라) 등재로 9 → 10.
  //   판정을 내지 않는다(거부하거나 지울 뿐 · 잠금은 `tools/tmp-rm.test.mjs` T1~T7) — 분모 32 그대로.
  // 2026-11-22(`0442`): `tools/preload-gen.mjs`(web/app.js 정적 import 그래프 → index.html modulepreload · 생성기) 등재로 10 → 11.
  //   판정을 내지 않는다(최신성은 `tools/preload-gen.test.mjs` G1) — 분모 32 그대로.
  // 2026-12-22: `tools/play-bank.mjs`(content bank md → content/ko/_play/*.json · 생성기) 등재로 11 → 12.
  //   판정을 내지 않는다(번호 보존은 `tools/play-bank.test.mjs`) — 분모 32 그대로.
  assert.equal(대상아님.length, 12);
});

test('★상한이 실제로 걸린다 — 한계 없는 새 검사를 넣으면 미선언이 상한을 넘는다', () => {
  const rows = inventory();
  const req = rows.filter((r) => REQUIRES_BLINDSPOT.includes(r.kind));
  const und = req.filter((r) => !r.선언).length;
  // 뮤테이션: 한계 미선언 상시검사 1개 추가
  const mutated = und + 1;
  assert.ok(mutated > UNDECLARED_MAX, `상한 ${UNDECLARED_MAX} 이 새 미선언을 안 막는다`);
});

test('한계를 적는 위치가 종류마다 다르다 — 일회성은 출력', () => {
  assert.equal(BLINDSPOT_PLACE['상시검사'], '헤더');
  assert.equal(BLINDSPOT_PLACE['일회성검증'], '출력');
});

test('★ⓐ 고정 입력은 전부 `fixtures/README.md` 에 행이 있다 (0267 2-③)', () => {
  const readme = join(FIXTURES_DIR, 'README.md');
  assert.ok(existsSync(readme), '★등재 자리가 없다 — `tools/measure/fixtures/README.md`');
  const text = readFileSync(readme, 'utf8');
  const files = walk(FIXTURES_DIR, [], ROOT).map((p) => p.split('/').pop())
    .filter((n) => !NON_CODE_ALLOWED.includes(n));
  assert.ok(files.length > 0, '★그릇이 비었다 — 셀 것이 없으면 이 단언은 공허하다');
  for (const n of files) {
    assert.ok(text.includes(n), `★등재 없는 고정 입력: ${n} — \`fixtures/README.md\` 표에 행을 더해라`);
  }
});

test('★ⓑ `tools/measure/` 안, `fixtures/` 밖의 비코드 파일 = 0 (0267 2-③)', () => {
  const stray = walk(MEASURE_DIR, [FIXTURES_DIR], ROOT).filter((p) => {
    const name = p.split('/').pop();
    if (NON_CODE_ALLOWED.includes(name)) return false;
    return !CODE_EXT.some((ext) => name.endsWith(ext));
  });
  assert.deepEqual(stray, [],
    `★그릇 밖의 고정 입력 — \`tools/measure/fixtures/\` 로 옮기고 README 에 행을 더해라: ${stray.join(' · ')}`);
});

test('★ⓑ 의 제외는 목록이고 **개수를 찍는다** — 지금 `README.md` 하나', () => {
  // ⛔목록에 없는 걸 눈감으면 그건 비교가 아니다(CLAUDE.md 실행 규칙 5).
  assert.deepEqual(NON_CODE_ALLOWED, ['README.md']);
  const readmes = walk(MEASURE_DIR, [], ROOT).filter((p) => p.endsWith('/README.md'));
  // `tools/measure/README.md`(자 색인) + `tools/measure/fixtures/README.md`(고정 입력 등재) = 2
  assert.equal(readmes.length, 2, `★면제된 README 가 ${readmes.length} — 늘렸으면 위 목록과 이 수를 같이 고쳐라`);
});
