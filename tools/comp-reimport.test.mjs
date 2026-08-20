/**
 * `comp-reimport` 자기 검사 — ★**파일이 오기 전에 도구가 도는지 본다**(지시 0062 조건 2·4ⓐ).
 *
 * ★**「도구를 세웠다」는 실행 없이는 주장일 뿐이다.** 새 export 는 아직 없으므로
 *   ① **없을 때의 경로**(조용히 성공하지 않는다)를 실제 프로세스로 보고,
 *   ② **있을 때의 경로**는 **옛 백업을 새 export 인 척** `--dry` 로 태워 본다(정본은 안 건드린다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { measure, checkPredictions, unexpectedChanges, backupName, findNewExport,
  PREDICTIONS, IMPORT_DIR, CANON } from './comp-reimport.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const TOOL = join(ROOT, 'tools', 'comp-reimport.mjs');
const CANON_PATH = join(IMPORT_DIR, CANON);
const MISSING = !existsSync(CANON_PATH) && '컴프 스냅샷 부재';
const OLD = join(IMPORT_DIR, 'live-Yeona-Redesign.jul21-backup.dc.html');

const run = (...args) => spawnSync(process.execPath, [TOOL, ...args], { encoding: 'utf8', cwd: ROOT });

test('R1 ★새 export 가 없으면 **조용히 성공하지 않는다** — exit 1 + 사유', { skip: MISSING }, () => {
  const r = run();
  assert.equal(r.status, 1, '없는데 0 으로 끝나면 「했다」와 구별이 안 된다');
  assert.match(r.stderr, /새 export 없음/);
  // ★뺀 후보를 **목록으로** 찍는다 — 안 찍으면 「없다」와 「걸러졌다」가 같아진다.
  assert.match(r.stderr, /뺀 후보 \d+/);
  assert.match(r.stderr, /백업/);
});

test('R2 ★「새」는 이름이 아니라 시계로 정한다 — 옛 사본은 후보가 아니다', { skip: MISSING }, () => {
  const f = findNewExport();
  assert.equal(f.path, null, `새 export 가 없어야 한다: ${f.path}`);
  const names = f.skipped.map((x) => x.f);
  // 1판이 새 export 로 잘못 잡았던 둘이 **사유와 함께** 빠져 있어야 한다.
  assert.ok(names.includes('prev-live-baseline.dc.html'));
  assert.ok(names.includes('Yeona Redesign.dc.html'));
  const old = f.skipped.find((x) => x.f === 'Yeona Redesign.dc.html');
  assert.match(old.why, /정본보다 오래됐다/);
  assert.ok(f.skipped.filter((x) => x.why === '백업').length >= 10);
});

test('R3 ★있을 때의 경로 — 옛 백업을 새 export 인 척 `--dry`(정본 무접촉)', { skip: MISSING || !existsSync(OLD) }, () => {
  const before = statSync(CANON_PATH);
  const r = run(OLD, '--dry');
  assert.match(r.stdout, /회계\(전 → 후\)/);
  assert.match(r.stdout, /예측 대조\(7자리\)/);
  assert.match(r.stdout, /예상 밖 변화/);
  assert.match(r.stdout, /--dry.*교체하지 않았다/s);
  // ★정본은 **한 바이트도 안 건드렸다** — dry 가 dry 인지 파일로 확인한다.
  const after = statSync(CANON_PATH);
  assert.equal(after.size, before.size);
  assert.equal(after.mtimeMs, before.mtimeMs);
  // 옛 백업이니 예측은 당연히 **틀림**이 나온다 — 그게 이 경로가 살아 있다는 증거다.
  assert.match(r.stdout, /맞음 0 · 틀림 7/);
  assert.equal(r.status, 1, '예측이 틀리면 exit 1');
  // ★그리고 「예상 밖」이 제 구실을 한다 — 옛 판본이라 사라진 장이 많이 잡혀야 한다.
  assert.match(r.stdout, /사라진 장 \d+/);
});

test('R4 예측 판정 — 맞음 · 틀림 · **원래도 없던 것**을 갈라 적는다', () => {
  const mk = (txt) => ({ byArt: new Map([['14b', txt]]) });
  const p = [{ id: 'T', art: '14b', what: 't', gone: ['민수님이'], came: ['이 중 한 명은'] }];
  assert.equal(checkPredictions(mk('민수님이'), mk('이 중 한 명은'), p)[0].verdict, '맞음');
  const bad = checkPredictions(mk('민수님이'), mk('민수님이'), p)[0];
  assert.equal(bad.verdict, '틀림');
  assert.match(bad.detail, /안 사라진 것: 민수님이/);
  assert.match(bad.detail, /안 생긴 것: 이 중 한 명은/);
  // ★원래 없던 것이 여전히 없는 것은 **관측이 아니다** — 맞음이어도 그 사실을 적는다.
  const weak = checkPredictions(mk('다른 문장'), mk('이 중 한 명은'), p)[0];
  assert.equal(weak.verdict, '맞음');
  assert.match(weak.detail, /원래도 없던 것/);
  // 그 장이 통째로 없으면 「틀림」이 아니라 「장부재」다(다른 사건이다).
  assert.equal(checkPredictions(mk('x'), { byArt: new Map() }, p)[0].verdict, '장부재');
});

test('R5 예상 밖 변화 — **예측이 틀린 것과 예측을 안 한 것은 다르다**', () => {
  const b = { byArt: new Map([['14b', 'a'], ['13a', 'x'], ['9z', 'q']]) };
  const a = { byArt: new Map([['14b', 'b'], ['13a', 'y'], ['7n', 'new']]) };
  const u = unexpectedChanges(b, a);
  assert.deepEqual(u.changed, ['13a'], '14b 는 예측 목록 안이라 「예상 밖」이 아니다');
  assert.deepEqual(u.added, ['7n']);
  assert.deepEqual(u.removed, ['9z']);
});

test('R6 백업 이름은 **덮지 않는다** · 예측 7자리가 실재한다', { skip: MISSING }, () => {
  const n = backupName(IMPORT_DIR, 'jul21');   // 이미 있는 날짜
  assert.equal(n, 'live-Yeona-Redesign.jul21-backup-2.dc.html', '같은 이름이면 접미를 붙인다');
  assert.equal(backupName(IMPORT_DIR, '9999'), 'live-Yeona-Redesign.9999-backup.dc.html');
  // 예측은 7자리이고 **전부 검사 가능한 형태**여야 한다(문자열의 있고 없음).
  assert.equal(PREDICTIONS.length, 7);
  for (const p of PREDICTIONS) {
    assert.ok(p.art && p.what);
    assert.ok(p.gone.length + p.came.length > 0, `${p.id}: 검사할 문자열이 없다 — 그건 예측이 아니라 감상이다`);
  }
});

test('R7 회계 — 현 정본을 재면 아트보드·노드 수가 실측과 맞는다', { skip: MISSING }, () => {
  // ★2026-08-20 재임포트 — 434,640 → **437,246**(+2,606) · 아트보드 71 불변 · 노드 1407 → **1419**.
  const m = measure(readFileSync(CANON_PATH, 'utf8'));
  assert.equal(m.arts, 71);
  assert.equal(m.bytes, 437246);
  assert.equal(m.nodes, 1419);
  assert.match(m.sha, /^[0-9a-f]{64}$/);
});
