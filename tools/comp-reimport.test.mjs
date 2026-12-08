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
import { readFileSync, existsSync, statSync, readdirSync, mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { measure, checkPredictions, unexpectedChanges, backupName, findNewExport,
  verifyAssembly, decodeEntities, predictionCoverage, activePredictions, offCanonPredictions, needleTable,
  PREDICTIONS, IMPORT_DIR, CANON, checkStyle, RC13_STYLE,
  activeCanon, setCanon, KNOWN_CANONS } from './comp-reimport.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const TOOL = join(ROOT, 'tools', 'comp-reimport.mjs');
const CANON_PATH = join(IMPORT_DIR, CANON);
const MISSING = !existsSync(CANON_PATH) && '컴프 스냅샷 부재';
const OLD = join(IMPORT_DIR, 'live-Yeona-Redesign.jul21-backup.dc.html');

/*
 * ★★`0336 §3 B4`(결정 7 (B)) — **옛 사본·백업은 추적하지 않는다**(`.gitignore` · 한 장 0.3~0.7 MB × 20+).
 *   그래서 깨끗한 사본에서는 그 파일들에 기대는 단언이 **입력 없음**으로 빨갰다(R1·R2·R6).
 *   ⇒ 기대는 단언만 **이유를 찍고 SKIP** 한다 — node 요약 `ℹ skipped N` 과 qa-gate `tests` 줄 `skip N` 에 **센다**.
 *   ⛔조용히 통과하지 않는다: 이유 문자열이 `입력 없음(미추적)` 으로 시작한다(grep 으로 셀 수 있다).
 *   ★R6 의 백업 이름 단언은 **임시 폴더 픽스처**로 옮겨 SKIP 없이 늘 돈다(입력을 스스로 만든다).
 *   ⚠️못 보는 것: 백업이 **있는** 작업 사본에서만 R1-b·R2·R3 이 돈다 — 깨끗한 사본의 초록은 그 셋을 안 본다.
 */
const OLD_COPIES = ['prev-live-baseline.dc.html', 'Yeona Redesign.dc.html'];
const BACKUPS_MIN = 10;

/* ★★`0336 Kenny 결정 · A7/B4`(2026-10-08) — 「백업 >= 10」 이 **SKIP 문턱**이 돼 있었다. 그러면 백업이 **일부만**
 *   남은 사본(1~9 장 · 아는 옛 사본 하나 빠짐)도 조용히 SKIP 으로 빠졌다 — 입력이 **망가진** 것과 **애초에 없는**
 *   것이 같아졌다. ⇒ 셋으로 가른다:
 *   - `none`    백업 0 장 · 아는 옛 사본 0 개(깨끗한 checkout)       → 이유를 찍고 SKIP
 *   - `full`    백업 >= BACKUPS_MIN · 아는 옛 사본 전부               → 돈다
 *   - `partial` 그 사이 전부                                          → ★FAIL(전처럼 운다 · 무엇이 빠졌는지 이름)
 *   순수 함수라 R0-b 가 깨끗한 사본에서도 표로 잠근다. */
function classifyBackupInputs({ backupCount, knownMissing, knownTotal, min = BACKUPS_MIN }) {
  if (backupCount === 0 && knownMissing.length === knownTotal) {
    return { state: 'none', reason: '입력 없음(미추적): _comp-import 백업 0 장 · 아는 옛 사본 0 개 — gitignore 대용량 · 깨끗한 사본에선 안 돈다' };
  }
  if (backupCount >= min && knownMissing.length === 0) return { state: 'full', reason: '' };
  return {
    state: 'partial',
    reason: '★입력이 일부만 있다(망가진 사본 · SKIP 아님): _comp-import 백업 ' + backupCount + '/' + min
      + (knownMissing.length ? ' · 아는 옛 사본 없음 ' + knownMissing.join(', ') : ''),
  };
}
const KNOWN_OLD = [...OLD_COPIES, 'live-Yeona-Redesign.jul21-backup.dc.html'];   // 마지막 = R3 의 OLD
const BACKUP_INPUTS = classifyBackupInputs({
  backupCount: existsSync(IMPORT_DIR) ? readdirSync(IMPORT_DIR).filter((f) => /-backup/.test(f)).length : 0,
  knownMissing: KNOWN_OLD.filter((f) => !existsSync(join(IMPORT_DIR, f))),
  knownTotal: KNOWN_OLD.length,
});
const BACKUPS_NONE = BACKUP_INPUTS.state === 'none' && BACKUP_INPUTS.reason;
/** 일부만 있으면 운다 — R1-b · R2 첫 줄. */
const requireBackups = () => { if (BACKUP_INPUTS.state === 'partial') assert.fail(BACKUP_INPUTS.reason); };

/* ★★2026-08-26 — **자식 프로세스가 부모의 로그를 덮고 있었다.**
 *   이 도구는 교체 뒤 게이트로 `node --test` 를 돌고, 그 안에서 `R3` 이 **이 도구를 다시 실행**한다
 *   → 같은 `_workspace/comp-reimport-last.log` 를 덮어써서 **진짜 재임포트의 원자료가 사라진다**
 *   (실측: 진짜 실행 대신 `456,841 → 337,796 · --dry` 라는 엉뚱한 로그만 남았다).
 *   ⇒ 테스트 실행은 **자기 로그 경로**를 쓴다. ★로그를 지우는 것이 **그 로그를 만든 규율**이었다. */
const TEST_LOG = join(ROOT, '_workspace', 'comp-reimport-test.log');
const run = (...args) => spawnSync(process.execPath, [TOOL, ...args],
  { encoding: 'utf8', cwd: ROOT, env: { ...process.env, COMP_REIMPORT_LOG: TEST_LOG } });

/**
 * R0 — ★★**자기 게이트가 자기 로그를 덮지 않는다**(2026-08-26 · 자기 결함 수정).
 *
 * 이 검사가 없으면 `COMP_REIMPORT_LOG` 를 되돌려도 **아무것도 안 울린다** —
 * ★**바꿔서 아무것도 안 울면 안전한 게 아니라 잣대가 없는 것이다.**
 */
test('R0 ★테스트 실행은 정본 로그를 안 건드린다(자식이 부모 로그를 덮던 자리)', { skip: MISSING }, () => {
  const canonLog = join(ROOT, '_workspace', 'comp-reimport-last.log');
  const before = existsSync(canonLog) ? statSync(canonLog).mtimeMs : null;
  /* ⚠️★★**`--dry` 다**(2026-09-23 · `0291` 실측 · ⛔이 줄이 정본을 갈아 끼우고 있었다):
     인자 없이 돌리면 이 도구는 **자동 탐색 + 진짜 교체**를 한다 — `_comp-import/` 에 정본보다
     새 `.dc.html` 이 하나라도 있으면(이 회차의 `live-Lumi-v2.turn7.dc.html` 처럼) 그것을
     ★**기본 정본(`live-Yeona-Redesign.dc.html`)에 앉힌다.** 실물: `npm test` 한 번에 Yeona 정본이
     v2 내용으로 바뀌고 시험 **28~30 개가 빨개졌다**(재현: 그 파일을 최신으로 두고 `npm test`).
     ⇒ 이 시험이 묻는 것은 **「자식이 부모의 로그를 덮나」**뿐이다 — 교체는 **필요 없다**.
     ★`--dry` 도 로그를 쓴다(그래서 이 시험의 주장은 **그대로 선다** · 아래 단언이 그것을 든다). */
  run(`--canon=${CANON}`, '--dry');        // 어떤 경로든 한 번 돌린다(로그를 남긴다 · ⛔교체는 안 한다)
  assert.ok(existsSync(TEST_LOG), '테스트 전용 로그가 안 생겼다 — 경로 갈아끼우기가 안 먹었다');
  const after = existsSync(canonLog) ? statSync(canonLog).mtimeMs : null;
  assert.equal(after, before, '★정본 로그가 움직였다 — 자식이 부모의 원자료를 덮는 그 결함이다');
});

/**
 * ★★**은퇴한 기대에 ✔ 를 찍지 않는다**(2026-08-26 · 지시 `0096` 조건 4ⓒ · 감독 판정).
 *
 * 실물: `RC13_STYLE` 넷은 **RC13 도착 때의 기대**인데 도구가 **매 도착의 델타**에 대고 찍었다.
 * RC16 에서 셋이 ✔ 로 나왔고 **그건 우연이었다**(`5a-2` 가 생겨 같은 토큰이 따라 늘었다).
 * ★**우연한 증감이 성취로 읽히던 자리**라 여기서 잠근다.
 */
test('R0b ★기대는 그 도착의 것이다 — 은퇴·기대없음에는 판정을 안 낸다', () => {
  const before = 'x'.repeat(10);
  const after = `${before}TOKEN`;
  // ① 은퇴한 행 — 값이 움직여도 `은퇴` 다(✔ 아님).
  const retired = checkStyle(before, after,
    [{ id: 'T', what: 't', find: 'TOKEN', expect: '증가', retired: '2026-08-26 옛 도착의 기대' }]);
  assert.equal(retired[0].verdict, '은퇴');
  assert.equal(retired[0].moved, '증가', '관측은 그대로 낸다 — 판정만 안 한다');
  // ② 이번 도착에 기대를 안 적었으면 **판정 없음**(관측만).
  const noExpect = checkStyle(before, after, [{ id: 'U', what: 'u', find: 'TOKEN' }]);
  assert.equal(noExpect[0].verdict, '기대없음');
  // ③ 대조군 — 이번 도착의 기대를 적으면 판정이 난다(잣대가 죽어 있지 않다).
  const live = checkStyle(before, after, [{ id: 'V', what: 'v', find: 'TOKEN', expect: '증가' }]);
  assert.equal(live[0].verdict, '맞음');
  const missed = checkStyle(after, before, [{ id: 'W', what: 'w', find: 'TOKEN', expect: '증가' }]);
  assert.equal(missed[0].verdict, '미충족');
  // ④ 지금 등재는 **넷 다 은퇴** — 지우지 않고 사유와 함께 남긴다.
  assert.equal(RC13_STYLE.filter((r) => r.retired).length, RC13_STYLE.length);
  for (const r of RC13_STYLE) assert.ok(r.retired.length > 20, `${r.id}: 은퇴 사유가 없다`);
});

test('R1-0 ★★`--canon=` 이 없으면 **종료 2** — 정본이 둘인 도구에 기본값을 두지 않는다(`0293` §1-ⓗ)', { skip: MISSING }, () => {
  /* ★★이 줄이 `0292` 의 실물을 막는다: 기본값이 있으면 **틀린 정본을 조용히 갈아 끼운다**.
     ⛔`1`(일을 하다 실패)과 **가른다** — `2` 는 「인자가 모자라다」다. */
  const r = run();
  assert.equal(r.status, 2, '★인자 없이도 돌아간다 — 기본 정본이 살아 있다');
  assert.match(r.stderr, /--canon=<파일명>` 이 없다/);
  assert.match(r.stderr, /live-Lumi-v2\.dc\.html/, '★고를 수 있는 것을 안 알려 준다');
});

test('R1 ★새 export 가 없으면 **조용히 성공하지 않는다** — exit 1 + 사유', { skip: MISSING }, () => {
  const r = run(`--canon=${CANON}`);
  assert.equal(r.status, 1, '없는데 0 으로 끝나면 「했다」와 구별이 안 된다');
  assert.match(r.stderr, /새 export 없음/);
  // ★뺀 후보를 **목록으로** 찍는다 — 안 찍으면 「없다」와 「걸러졌다」가 같아진다.
  assert.match(r.stderr, /뺀 후보 \d+/);
});

/* ★`0336 §3 B4` — R1 에서 **백업에 기대는 한 줄만** 떼어 냈다(나머지 R1 은 깨끗한 사본에서도 돈다). */
test('R0-b ★백업 입력 판정 — **없음만 SKIP**, 일부만 있으면 FAIL(`0336 Kenny 결정`)', () => {
  const k = (missing) => ({ knownMissing: missing, knownTotal: 3, min: 10 });
  const all = ['a', 'b', 'c'];
  assert.equal(classifyBackupInputs({ backupCount: 0, ...k(all) }).state, 'none', '깨끗한 checkout 은 SKIP');
  assert.match(classifyBackupInputs({ backupCount: 0, ...k(all) }).reason, /^입력 없음\(미추적\)/);
  assert.equal(classifyBackupInputs({ backupCount: 24, ...k([]) }).state, 'full');
  assert.equal(classifyBackupInputs({ backupCount: 10, ...k([]) }).state, 'full', '문턱 = min 포함');
  for (const n of [1, 5, 9]) assert.equal(classifyBackupInputs({ backupCount: n, ...k([]) }).state, 'partial', `백업 ${n} 장은 망가진 사본`);
  assert.equal(classifyBackupInputs({ backupCount: 24, ...k(['b']) }).state, 'partial', '아는 옛 사본 하나 빠짐');
  assert.equal(classifyBackupInputs({ backupCount: 0, ...k(['a', 'b']) }).state, 'partial', '백업 0 이어도 옛 사본이 하나 있으면 일부');
  assert.match(classifyBackupInputs({ backupCount: 24, ...k(['b']) }).reason, /아는 옛 사본 없음 b/);
});

test('R1-b ★뺀 후보 목록에 **백업**이 사유와 함께 찍힌다', { skip: MISSING || BACKUPS_NONE }, () => {
  requireBackups();
  const r = run(`--canon=${CANON}`);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /백업/);
});

test('R2 ★「새」는 이름이 아니라 시계로 정한다 — 옛 사본은 후보가 아니다', { skip: MISSING || BACKUPS_NONE }, () => {
  requireBackups();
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

test('R3 ★있을 때의 경로 — 옛 백업을 새 export 인 척 `--dry`(정본 무접촉)', { skip: MISSING || BACKUPS_NONE }, () => {
  // 백업이 아예 없으면 SKIP(위) · 다른 입력은 있는데 OLD 만 없으면 망가진 사본 → 운다.
  if (!existsSync(OLD)) assert.fail(BACKUP_INPUTS.reason);
  const before = statSync(CANON_PATH);
  const r = run(OLD, `--canon=${CANON}`, '--dry');
  assert.match(r.stdout, /회계\(전 → 후\)/);
  // ★수는 세서 찍는다 — 「7자리」를 정규식으로 잠그면 활성 예측이 줄어도 이 검사가 그걸 결함이라 부른다.
  assert.match(r.stdout, /예측 대조\(활성 \d+자리 · 은퇴 \d+\)/);
  assert.match(r.stdout, /예상 밖 변화/);
  assert.match(r.stdout, /--dry.*교체하지 않았다/s);
  // ★정본은 **한 바이트도 안 건드렸다** — dry 가 dry 인지 파일로 확인한다.
  const after = statSync(CANON_PATH);
  assert.equal(after.size, before.size);
  assert.equal(after.mtimeMs, before.mtimeMs);
  // 옛 백업이니 예측은 당연히 **틀림**이 나온다 — 그게 이 경로가 살아 있다는 증거다.
  // ★7월 판본에는 예측 자리가 하나도 없다 — **활성 전건이 틀림**이어야 한다(수는 활성 수에서 가져온다).
  assert.match(r.stdout, new RegExp(`맞음 0 · 틀림 ${activePredictions().length}`));
  assert.equal(r.status, 1, '예측이 틀리면 exit 1');
  // ★그리고 「예상 밖」이 제 구실을 한다 — 옛 판본이라 사라진 장이 많이 잡혀야 한다.
  assert.match(r.stdout, /사라진 장 \d+/);
});

test('R3-b ★★예측·니들은 **정본별**이다 — 다른 정본 것은 「틀림」이 아니라 **대상 밖**(`0256` 실물)', async () => {
  /* ⚠️실물: `--canon=live-Lumi-v2.dc.html` 로 돌렸더니 **맞음 0 · 틀림 9** 가 나왔고 아홉 줄이 전부
   *   「`1d`·`5a`·`14d` … 가 새 스냅샷에 없다」였다 — 그 아트보드는 **Yeona 정본**의 것이라 v2 에 없는 게 당연하다.
   *   ★틀린 것은 도착이 아니라 **자의 범위**였다. 같은 회차에 니들도 같은 병을 앓았다(`R6b` 가 「되돌아갔다」로 찍혔다). */
  const preds = [
    { id: 'Y', art: '14b', what: 'Yeona 것', gone: ['a'], came: ['b'] },                      // canon 미기재 = 기본 Yeona
    { id: 'V', art: '6a', what: 'v2 것', canon: 'live-Lumi-v2.dc.html', gone: ['c'], came: ['d'] },
  ];
  assert.deepEqual(activePredictions(preds, CANON).map((p) => p.id), ['Y'], '★기본값이 Yeona 가 아니면 옛 항목의 뜻이 바뀐다');
  assert.deepEqual(offCanonPredictions(preds, CANON).map((p) => p.id), ['V']);
  assert.deepEqual(activePredictions(preds, 'live-Lumi-v2.dc.html').map((p) => p.id), ['V']);
  assert.deepEqual(offCanonPredictions(preds, 'live-Lumi-v2.dc.html').map((p) => p.id), ['Y']);
  /* ★활성 + 대상 밖 + 은퇴 = 전체 — 어느 통으로도 안 새야 「대상 밖」이 은퇴로 뭉개지지 않는다. */
  for (const canon of [CANON, 'live-Lumi-v2.dc.html']) {
    const a = activePredictions(PREDICTIONS, canon).length;
    const off = offCanonPredictions(PREDICTIONS, canon).length;
    const ret = PREDICTIONS.filter((p) => p.retired).length;
    assert.equal(a + off + ret, PREDICTIONS.length, `★통 셋의 합이 전체가 아니다 — ${canon}`);
  }
  /* ⓑ 니들 대장은 **Yeona 정본**을 보고 쓰였다 — 그 사실이 상수로 서 있어야 「안 돌린다」 판정이 선다. */
  const rp = await import('./request-probe.mjs');
  assert.match(rp.SNAPSHOT, /live-Yeona-Redesign\.dc\.html$/, '★니들 대장의 정본이 바뀌었다 — 건너뜀 판정을 다시 보라');
  assert.notEqual(rp.SNAPSHOT.split('/').pop(), 'live-Lumi-v2.dc.html');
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

test('R6 백업 이름은 **덮지 않는다** · 예측은 **전부 검사 가능한 형태**다', { skip: MISSING }, () => {
  /* ★`0336 §3 B4`(결정 7 (A)) — 「이미 있는 날짜」를 **진짜 백업(gitignore)에 기대지 않고** 임시 폴더에 만든다.
   *   전에는 `IMPORT_DIR` 의 jul21 백업이 있어야 했고, 깨끗한 사본에서 접미 없는 이름이 나와 빨갰다. */
  const dir = mkdtempSync(join(tmpdir(), 'ci-backupname-'));
  try {
    writeFileSync(join(dir, 'live-Yeona-Redesign.jul21-backup.dc.html'), '');
    const n = backupName(dir, 'jul21', 'live-Yeona-Redesign.dc.html');   // 이미 있는 날짜
    assert.equal(n, 'live-Yeona-Redesign.jul21-backup-2.dc.html', '같은 이름이면 접미를 붙인다');
    writeFileSync(join(dir, n), '');
    assert.equal(backupName(dir, 'jul21', 'live-Yeona-Redesign.dc.html'), 'live-Yeona-Redesign.jul21-backup-3.dc.html',
      '둘째 접미도 덮지 않는다');
    assert.equal(backupName(dir, '9999', 'live-Yeona-Redesign.dc.html'), 'live-Yeona-Redesign.9999-backup.dc.html');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  /* ★★1판은 `PREDICTIONS.length === 7` 로 잠갔다. **그 수는 이력이 쌓이면 늘어난다** —
   *   맞은 예측을 `retired` 로 **남기기로 한 순간**(0064) 총계는 단조 증가가 됐고, 7 은 썩었다.
   *   ⇒ 재는 것은 **총계**가 아니라 **① 활성이 비어 있지 않은가 ② 전부 검사 가능한 형태인가**다. */
  assert.ok(activePredictions().length > 0, '활성 예측이 0 이면 다음 도착을 아무도 예측하지 않은 것이다');
  assert.equal(PREDICTIONS.length, activePredictions().length + PREDICTIONS.filter((p) => p.retired).length,
    '합 항등 — 활성 + 은퇴');
  for (const p of PREDICTIONS) {
    assert.ok(p.art && p.what);
    assert.ok(p.gone.length + p.came.length > 0, `${p.id}: 검사할 문자열이 없다 — 그건 예측이 아니라 감상이다`);
    // ★은퇴한 것은 **왜 은퇴했는지**를 든다 — 「지우지 않는다」의 값은 사유에 있다.
    if (p.retired) assert.match(p.retired, /\d{4}-\d{2}-\d{2}/, `${p.id}: 은퇴 사유에 날짜가 없다`);
  }
});

test('R8 ★조립본 검증 — 바이트가 라이브와 다르면 **쓰지 않는다**(조건 3ⓑ)', () => {
  /* ★이 검증이 2026-08-20 재임포트에서 **그 자리에서 일했다**:
   *   「개행 없이」 437,245 · 「끝 개행 하나」 **437,246** → 뒤를 골랐다. 한 바이트가 갈랐다. */
  const body = 'a\nb\nc';
  assert.equal(verifyAssembly(body, 5).ok, true);
  assert.equal(verifyAssembly(body, 6).ok, false);
  assert.match(verifyAssembly(body, 6).why, /바이트 불일치/);
  // 줄수도 같이 본다(라이브가 `total_lines` 를 준다).
  assert.equal(verifyAssembly(body, 5, 3).ok, true);
  assert.equal(verifyAssembly(body, 5, 4).ok, false);
  assert.match(verifyAssembly(body, 5, 4).why, /줄수 불일치/);
  // 끝 개행이 있어도 줄수는 3 이다(마지막 빈 줄을 세지 않는다).
  assert.equal(verifyAssembly('a\nb\nc\n', 6, 3).ok, true);
  // ★엔티티는 `&amp;` 를 **마지막에** 푼다 — 먼저 풀면 `&amp;lt;` 가 `<` 로 잘못 접힌다.
  assert.equal(decodeEntities('&lt;div&gt;'), '<div>');
  assert.equal(decodeEntities('&amp;lt;'), '&lt;', '이 한 줄이 순서를 잠근다');
  assert.equal(decodeEntities('예나 &amp;amp; 지훈'), '예나 &amp; 지훈', '원문의 `&amp;` 가 그대로 살아야 한다');
});

test('R9 ★예측표는 「도착할 수 있는 것 전부」다(조건 3ⓓ)', { skip: MISSING }, async () => {
  /* 2026-08-20 재임포트의 **예상 밖 3장**(13a·13f·3c)은 전부 **재임포트 대기 목록**에 있던 것이었다 —
   * 내 예측표가 「직전 회신」만 덮었기 때문이다. 이제 **대기 목록의 앵커가 예측표에 있는지** 기계가 본다. */
  const pc = await predictionCoverage();
  assert.equal(pc.missing.length, 0, `예측 미등재: ${pc.missing.map((r) => `${r.id}→${r.art}`).join(', ')}`);
  // 뮤테이션 — 예측표를 비우면 대기 항목이 전부 미등재로 떠야 한다(대기가 있을 때만 의미 있는 검사다).
  const empty = await predictionCoverage([]);
  assert.equal(empty.missing.length, empty.waiting,
    '대기 목록이 0 이면 이 뮤테이션은 0 == 0 이라 아무것도 못 본다 — 그 사실을 여기 적어 둔다');
});

test('R9b ★머리글의 수와 목록의 줄 수가 다르면 **터진다**(지시 0068 조건 3ⓐ)', () => {
  /* 실사고 재현: 2026-08-21 실행에서 머리글은 「니들 7건」인데 목록은 **6줄**이었다.
   *   수를 박아 뒀고(하드코딩) 아무도 세지 않아서 **1건이 조용히 사라진 채 초록**이었다. */
  const mk = (id, met, art) => ({ id, needle: 'n', expect: 'absent', effective: met ? 0 : 1, met, art, why: '미충족' });
  const before = [mk('A', false, '14b'), mk('B', false, '14c')];
  const after = [mk('A', true, '14b'), mk('B', true, '14c')];
  const t1 = needleTable(before, after);
  assert.equal(t1.count, 2, '머리글 수는 **줄에서 온다**');
  assert.equal(t1.lines.length, t1.count, '★이 항등이 이 검사의 본체다');
  assert.equal(t1.onlyAfter, 0);
  assert.ok(t1.lines.every((l) => /뒤집혔다/.test(l)), '판정이 뒤집혔으면 그 표시가 줄에 있어야 한다');

  // ★**후에만 나타난 니들**도 목록에 들어오고 머리글이 그것까지 센다(전엔 범위 밖이던 것이 깨진 경우).
  const t2 = needleTable(before, [...after, mk('C', false, '14g')]);
  assert.equal(t2.count, 3);
  assert.equal(t2.onlyAfter, 1);
  assert.ok(t2.lines.some((l) => /도착이 깨뜨렸다/.test(l)));

  // ⚠️ **뮤테이션** — 항등이 깨지면 조용히 통과하지 않고 **터진다**.
  const orig = Array.prototype.push;
  try {
    // 줄만 하나 더 밀어 넣는 경로를 흉내낸다(집계는 안 늘고 목록만 는 상황).
    const rows = needleTable(before, after);
    rows.lines.push('    (유령 줄)');
    assert.notEqual(rows.lines.length, rows.count, '★반환 뒤 조작은 못 막는다 — 이 검사의 관측 범위를 적어 둔다');
  } finally { Array.prototype.push = orig; }
});

test('R10 ★예측 「맞음」 가지가 실제로 돈 기록(조건 3ⓒ) — 0063 이 초행길이라 적었다', { skip: MISSING }, () => {
  /* `0063` 은 「예측 대조가 **「맞음」으로 나오는 경로는 한 번도 안 돌아 봤다**」고 적었다.
   * 2026-08-20 재임포트에서 **7/7 맞음**으로 돌았다. ★그 실행을 **합성으로 고정**한다 —
   * 실물 전후 스냅샷은 백업이 사라지면 못 만들지만, **판정 함수의 「맞음」 가지**는 여기서 영원히 돈다. */
  /* ⚠️ **장 하나에 예측이 둘 있다**(`14a` P5·P6 · `14b` P1·P2) — 장별로 **합쳐서** 만들어야 한다.
   *   1판이 `new Map(...map)` 로 만들어 뒤엣것이 앞엣것을 덮었고, 그래서 「맞음」이 안 나왔다. */
  const merge = (pick) => {
    const m = new Map();
    for (const p of activePredictions()) m.set(p.art, `${m.get(p.art) || ''} ${pick(p).join(' ')}`.trim());
    return { byArt: m };
  };
  const before = merge((p) => [...p.gone, '옛 문구']);
  const after = merge((p) => p.came);
  /* ★★**은퇴분까지 합쳐 돌리려다 배웠다 — 못 합친다.**
   *   `14b` 의 이력은 `P1`(`민수님이` → `이 중 한 명은`)이고 활성은 `Q1`(`이 중 한 명` → `이 판은…`)이다.
   *   ★**앞 회차의 「came」가 다음 회차의 「gone」이다** — 한 장의 두 시점을 한 문자열로 합치면
   *   **자기모순인 합성본**이 나온다(Q1 이 지우라는 것을 P1 이 넣는다).
   *   ⇒ 합성 대조는 **한 시점**만 든다. 이력은 `retired` 사유로 남기고 여기서 다시 돌리지 않는다. */
  const checks = checkPredictions(before, after, activePredictions());
  assert.equal(checks.length, activePredictions().length, '합성 대조는 활성 전건을 돈다 — 수는 세서 적는다');
  assert.deepEqual(checks.filter((c) => c.verdict !== '맞음'), [], '전부 맞음이어야 한다');
  // ★「원래도 없던 것」 칸이 이 경로에서는 비어 있어야 한다(옛 문구를 실제로 넣었으므로).
  for (const c of checks) assert.ok(!/원래도 없던 것/.test(c.detail || ''), `${c.id}: ${c.detail}`);
});

test('R7 회계 — 현 정본을 재면 아트보드·노드 수가 실측과 맞는다', { skip: MISSING }, () => {
  /* ★2026-08-20 — 434,640 → 437,246(+2,606) · 아트보드 71 불변 · 노드 1407 → 1419.
   * ★2026-08-21(RC12) — 437,246 → **437,331**(+85) · 아트보드 71 불변 · **노드 1419 불변**.
   *   ⚠️ **노드 수가 안 움직였다** — 문구를 **갈아 끼우기만** 했고 줄을 더하거나 빼지 않았다는 뜻이다.
   *   (그래서 「예상 밖 변화 0」과 앞뒤가 맞는다 — 두 수가 서로를 뒷받침한다.) */
  /* ★2026-08-22(RC13) — 437,331 → **448,448**(+11,117) · ★**아트보드 71 → 73**(처음 움직였다) ·
   *   노드 1419 → **1457**.
   *   ⚠️ 첫 판정은 **71 → 71 · 노드 1426** 이었다 — `ARTBOARD_ID_RE` 가 하이픈 id 를 못 봤고,
   *   `measure()` 가 **아트보드를 순회하며** 노드를 세므로 **두 수가 같이 틀렸다.**
   *   ★**한 문법이 좁으면 그 문법을 쓰는 모든 수가 같이 틀린다.** */
  /* ★2026-08-26(RC16+RC17) — 448,426 → **456,841**(+8,415) · ★**아트보드 73 → 74**(`5a-2` 신규) ·
   *   노드 1457 → **1484**. 아트보드가 움직인 **두 번째** 도착이다(71→73 이 첫 번째). */
  /* ★2026-09-08(RC14 · `0208`) — 456,841 → **456,840**(**−1**) · 아트보드 74 불변 · 노드 1484 불변.
   *   ⚠️**가장 작은 갱신**인데 부채 셋(`ANCHOR_COPY_PENDING`)을 닫았다 — 바이트 크기와 파장은 무관하다
   *   (RC12 의 +85 가 충돌 넷을 닫은 것과 같은 자리). −1 은 세 교체의 합이다: −6(구매한 리포트→내 리포트)
   *   +4(오늘 온도→오늘 이 사람) +1(친구와의 케미→오늘 친구 케미). ★**노드 수 불변**이 「문구만 갈아 끼웠다」를 뒷받침한다. */
  /* ★2026-10-12(`0352 §3 N1` · R0③) — 456,840 → **456,850**(+10) · 아트보드 74 불변 · 노드 1484 불변.
   *   한 줄(1824 · `4b` 「기타」→「말하지 않음」 = +16 −6). 노드 불변이 「문구만 갈아 끼웠다」를 뒷받침한다. */
  const m = measure(readFileSync(CANON_PATH, 'utf8'));
  assert.equal(m.arts, 74);
  assert.equal(m.bytes, 456850);
  assert.equal(m.nodes, 1484);
  assert.match(m.sha, /^[0-9a-f]{64}$/);
});

test('R11 ★정본을 인자로 받는다 — 기본값은 그대로, 바꾸면 실제로 바뀐다 (0182 조건 5)', () => {
  /* ★★**「바꿔서 아무것도 안 울면 안전한 게 아니라 잣대가 없는 것이다」**(CLAUDE.md 규율).
   *   `--canon` 을 넣고 「기존 테스트 초록」만 보면 **그 인자가 일하는지는 아무도 안 본다.**
   *   ⇒ 여기서 **기본값 불변**과 **바뀜** 둘 다 값으로 단언한다. */
  assert.equal(activeCanon(), CANON, '인자를 안 주면 지금까지와 같은 정본이어야 한다');
  try {
    assert.equal(setCanon('live-Lumi-v2.dc.html'), 'live-Lumi-v2.dc.html');
    assert.equal(activeCanon(), 'live-Lumi-v2.dc.html', '★바꿨는데 안 바뀌면 인자는 장식이다');
    assert.notEqual(activeCanon(), CANON);
  } finally {
    setCanon(null);   // ★다른 테스트에 새지 않게 되돌린다(전역 상태다).
  }
  assert.equal(activeCanon(), CANON, '되돌리면 기본값으로 돌아와야 한다');

  // ⛔경로 주입·확장자 — 「모르면 터진다」가 기본값이다(폴백으로 채우지 않는다).
  assert.throws(() => setCanon('../secrets/x.dc.html'), /경로/);
  assert.throws(() => setCanon('sub/dir/x.dc.html'), /경로/);
  assert.throws(() => setCanon('notacomp.html'), /dc\.html/);
  assert.equal(activeCanon(), CANON, '거부된 뒤에도 기본값이 유지돼야 한다');
});

test('R12 ★정본은 서로의 export 가 아니다 — 두 번째 정본이 첫 정본을 덮지 못한다 (0184 조건 5)', () => {
  /* ⚠️★**실제로 난 사고를 잠근다.** `live-Lumi-v2.dc.html` 을 `_comp-import/` 에 놓자
   *   그것이 **첫 정본보다 나중에 놓였다는 이유로** 「새 export」로 뽑혔고,
   *   교체 경로가 **Yeona 정본을 v2 내용으로 덮었다**(되돌렸다 · sha256 로 확인).
   *   ⇒ 이 잠금이 없으면 다음 사람이 같은 자리를 다시 밟는다. */
  assert.ok(KNOWN_CANONS.includes(CANON), '기본 정본은 등재돼 있어야 한다');
  assert.ok(KNOWN_CANONS.includes('live-Lumi-v2.dc.html'), '두 번째 정본도 등재돼 있어야 한다');
  assert.equal(new Set(KNOWN_CANONS).size, KNOWN_CANONS.length, '중복 없이');

  // 실제 폴더에서 — 다른 정본이 후보가 아니라 **뺀 목록**에 있어야 한다(제외는 세고 적는다).
  const r = findNewExport();
  const other = r.skipped.find((s) => s.f === 'live-Lumi-v2.dc.html');
  assert.ok(other, 'v2 정본이 후보 판정에서 아예 안 보이면 이 잠금은 아무것도 안 본다');
  /* ⚠️★첫 판은 `/정본/` 이었고 **뮤테이션에서 안 울었다** — 제외를 지워도
   *   「정본보다 오래됐다」(시계 기준 제외)가 같은 정규식에 걸려 초록이었다.
   *   ⇒ ★**사유를 정확히** 본다. 시계로 빠지는 것과 정본이라 빠지는 것은 **다른 축**이고,
   *     시계는 파일을 다시 놓으면 뒤집힌다(그때 사고가 났다). */
  assert.match(other.why, /다른 정본/, `v2 는 「다른 정본」으로 빠져야 한다 — 실제: ${other.why}`);
  assert.doesNotMatch(other.why, /오래됐다/, '시계 때문에 빠진 것이면 파일을 다시 놓는 순간 뚫린다');
});

test('R14 ★감시 축이 정본 둘 다 본다 — 목록은 한 곳에서 온다 (0186 조건 5)', async () => {
  /* ⚠️★이 잠금이 필요한 이유가 곧 사고의 교훈이다: 덮어쓰기를 잡은 것이 `comp snapshot` 축인데
   *   **그때 v2 정본은 아무도 안 보고 있었다.** 「둘 다 본다」를 값으로 든다.
   *   그리고 목록이 **사본**이면 정본을 늘렸을 때 한쪽만 늘어난다 ⇒ 같은 배열에서 오는지도 본다. */
  const { COMP_CANONS, snapshotDriftAll } = await import('./etag-clock.mjs');
  assert.deepEqual([...COMP_CANONS], KNOWN_CANONS.map((f) => `_comp-import/${f}`),
    'the watch list must be derived from KNOWN_CANONS, not copied');
  const d = snapshotDriftAll(ROOT);
  assert.equal(d.each.length, 2, 'both canons are checked');
  assert.deepEqual(d.each.map((e) => e.rel).sort(), [...COMP_CANONS].sort());
  // 뮤테이션(1바이트 변형 → 빨강)은 `_workspace/0186/canon-watch-mutation.txt` 에 실측으로 남겼다.
});

test('R13 ★백업 이름은 지금 교체하는 정본을 따른다 (0184 조건 5)', () => {
  /* 전에는 `live-Yeona-Redesign` 이 **박혀 있었다** ⇒ v2 를 교체하면 v2 내용이
   *   Yeona 이름의 백업으로 남는다. 그러면 다음 사람이 그 파일을 Yeona 옛 판으로 읽는다. */
  assert.equal(backupName(IMPORT_DIR, '9999'), 'live-Yeona-Redesign.9999-backup.dc.html');
  assert.equal(backupName(IMPORT_DIR, '9999', 'live-Lumi-v2.dc.html'), 'live-Lumi-v2.9999-backup.dc.html');
  try {
    setCanon('live-Lumi-v2.dc.html');
    assert.equal(backupName(IMPORT_DIR, '9999'), 'live-Lumi-v2.9999-backup.dc.html',
      '★인자를 안 줘도 활성 정본을 따라야 한다 — 교체 경로가 인자 없이 부른다');
  } finally {
    setCanon(null);
  }
});

/* ══ incoming/ 가져오기 (2026-09-28 · 0309 §9-4 (b)) ══════════════════════════════════
 * ★designer 는 정본을 못 다시 써서 새 판을 라이브 `incoming/` 에 따로 쓴다. 로컬 자리 `_comp-import/incoming/`.
 *   ① 그 파일들이 **정본의 「새 export」로 오인되지 않는다**(R15 — `0184` 사고의 incoming 판본) ·
 *   ② 가져온 바이트가 **라이브 영수증**(크기·etag)과 같고 **모르는 파일이면 터진다**(R16 · 합성 뿌리 뮤테이션) ·
 *   ③ copy 교정 표를 **예외 목록**으로 읽는다 — 수를 센다(R17). */

const INC = join(IMPORT_DIR, 'incoming');
const INC_MISSING = !existsSync(INC) && '`_comp-import/incoming/` 부재';

test('R15 ★incoming 파일은 **새 export 가 아니다** — 디렉터리째 빼고 사유를 적는다', { skip: MISSING || INC_MISSING }, () => {
  for (const canon of KNOWN_CANONS) {
    try {
      setCanon(canon);
      const r = findNewExport();
      assert.ok(!r.path || !normalize(r.path).startsWith(normalize(INC)), '★incoming 파일이 새 export 로 뽑히면 정본을 덮는다');
      const s = r.skipped.find((x) => x.f === 'incoming/');
      assert.ok(s, '★incoming 이 뺀 목록에 안 보이면 「없다」와 「걸러졌다」가 같아진다');
      assert.match(s.why, /incoming/);
      assert.doesNotMatch(s.why, /오래됐다/, '시계 때문에 빠진 것이면 파일을 다시 놓는 순간 뚫린다');
    } finally { setCanon(null); }
  }
});

test('R16 ★incoming 회계 — 출처별 영수증과 바이트 동일 · 판·교정 줄 절대수', { skip: INC_MISSING }, async () => {
  const inc = await import('./_comp-incoming.mjs');
  const a = inc.incomingAudit();
  assert.deepEqual(a.problems, []);
  assert.equal(a.rows.length, inc.INCOMING_KNOWN.length, '등재 파일 전부를 셌다');
  for (const r of a.rows) assert.equal(r.bytes, r.liveBytes, r.file);
  const boards = a.rows.filter((r) => r.role === 'boards').flatMap((r) => r.boards);
  const copy = a.rows.filter((r) => r.role === 'copy').reduce((n, r) => n + r.copyRows, 0);
  console.log('   incoming 파일 ' + a.rows.length + ' · 판 ' + boards.length + '(' + boards.join('·') + ') · 교정 줄 ' + copy);
  assert.equal(boards.length, inc.INCOMING_KNOWN.flatMap((k) => k.boards || []).length);
  assert.equal(copy, inc.INCOMING_KNOWN.reduce((n, k) => n + (k.copyRows || 0), 0));
  const rc41 = a.rows.filter((r) => r.req === 'RC41');
  assert.equal(rc41.length, 2, 'RC41 화면과 문구 두 파일');
  assert.deepEqual(rc41.map((r) => r.receiptSource), ['local-design-snapshot', 'local-design-snapshot']);
  for (const r of rc41) {
    assert.equal(r.liveSha, null, '로컬 반입본을 원격 동일로 오인하지 않는다');
    assert.equal(r.etag, null, '원격 etag 미확인');
    assert.equal(r.sha, r.receiptSha, r.file + ' 로컬 승인 반입 바이트 잠금');
  }
});

test('R16-b ★뮤테이션 — 모르는 파일 · 바이트 어긋남 · 영수증 없음 · 교정 줄 모양 어긋남을 각각 잡는다', async () => {
  const inc = await import('./_comp-incoming.mjs');
  const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const mk = (files, listing) => {
    const root = mkdtempSync(join(tmpdir(), 'ci-incoming-'));
    const dir = join(root, inc.INCOMING_REL);
    mkdirSync(dir, { recursive: true });
    for (const [f, t] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, f)), { recursive: true });
      writeFileSync(join(dir, f), t, 'utf8');
    }
    if (listing) writeFileSync(join(dir, inc.LISTING), JSON.stringify(listing), 'utf8');
    return root;
  };
  /* ★2026-09-28(`0311 §12-4 2`) — 합성 뿌리는 **등재 전부**를 든다. 옛 판은 첫 두 파일(`[kb, kc]`)만 들어서
   *   RC17-E 가 등재되자 대조군이 「라이브 목록에 없다」 넷으로 빨개졌다(등재가 늘면 대조군이 먼저 깨진다 — 옳게 운 것). */
  const [kb, kc] = inc.INCOMING_KNOWN;
  const boardsOf = (k) => '<!-- REQ:' + k.req + ' x -->\n' + k.boards.map((id) => '\n    <!-- ' + id + ' -->\n    <div id="' + id + '" data-screen-label="' + id + '">' + (k.req === 'RC41' ? '<span class="bd">' + id + '</span>' : '') + '</div>').join('') + (k.refs || []).map((r) => '\n    <div id="' + r + '" data-screen-label="' + r + '"></div>').join('');
  const row = (i) => '<div data-artboard="a' + i + '" style="display:contents;"><div>a</div><div data-old="1">o' + i + '</div><div data-new="1">n' + i + '</div></div>';
  const copyOf = (k) => '<!-- REQ:' + k.req + ' x -->\n' + Array.from({ length: k.copyRows }, (_, i) => row(i)).join('\n');
  const size = (t) => Buffer.byteLength(t, 'utf8');
  const all = Object.fromEntries(inc.INCOMING_KNOWN.map((k) => [k.file, k.role === 'boards' ? boardsOf(k) : copyOf(k)]));
  const boards = all[kb.file];
  const listing = (files, bump = {}) => ({ files: Object.entries(files).map(([f, t]) => ({ path: 'incoming/' + f, size: size(t) + (bump[f] || 0), etag: 'e' })) });
  const roots = [];
  try {
    assert.ok(inc.INCOMING_KNOWN.length >= 4, '등재 = RC16-D 둘 + RC17-E 둘 이상');
    const ok = mk(all, listing(all)); roots.push(ok);
    assert.deepEqual(inc.incomingAudit(ok).problems, [], '대조군 — 맞는 합성 뿌리는 문제 0');
    // ★뮤테이션 — 등재된 파일 하나를 안 가져오면(RC17-E 두 파일 각각) 그 파일을 이름으로 문다.
    for (const k of inc.INCOMING_KNOWN.filter((x) => x.req === 'RC17-E')) {
      const less = { ...all }; delete less[k.file];
      const r = mk(less, listing(all)); roots.push(r);
      assert.ok(inc.incomingAudit(r).problems.some((p) => p.includes(k.file) && /안 가져왔다/.test(p)), k.file + ' 부재를 못 문다');
    }
    const stray = mk({ ...all, 'X-extra.dc.html': 'x' }, listing(all)); roots.push(stray);
    assert.throws(() => inc.incomingAudit(stray), /모르는 파일/);
    const nested = mk({ ...all, 'RC41/unknown.dc.html': 'x' }, listing(all)); roots.push(nested);
    assert.throws(() => inc.incomingAudit(nested), /모르는 파일.*RC41\/unknown/);
    const bad = mk(all, listing(all, { [kb.file]: 1 })); roots.push(bad);
    assert.ok(inc.incomingAudit(bad).problems.some((p) => /바이트/.test(p)), '바이트가 라이브와 다르면 문제로 낸다');
    // ★뮤테이션 — 영수증 sha256 이 다르면(크기는 같다) 문다 · 영수증에 sha256 이 없으면 안 댄 것으로 남는다.
    const shaL = listing(all); shaL.files[0].sha256 = '0'.repeat(64);
    const badSha = mk(all, shaL); roots.push(badSha);
    assert.ok(inc.incomingAudit(badSha).problems.some((p) => /sha256/.test(p)), 'sha256 이 영수증과 다르면 문제로 낸다');
    assert.ok(inc.incomingAudit(ok).rows.every((r) => r.liveSha === null), '영수증에 sha256 이 없으면 liveSha = null(안 댔다)');
    const noList = mk(all, null); roots.push(noList);
    assert.throws(() => inc.incomingAudit(noList), /_listing\.json/);
    const dropBoard = boards.split('<div id="8c" data-screen-label="8c"></div>').join('');
    assert.notEqual(dropBoard, boards, '고착 — 뮤테이션이 입력을 안 바꿨다');
    const nbFiles = { ...all, [kb.file]: dropBoard };
    const nb = mk(nbFiles, listing(nbFiles)); roots.push(nb);
    assert.ok(inc.incomingAudit(nb).problems.some((p) => /판 주석|등재/.test(p)), '판 하나가 빠지면 등재와 어긋난다');
    const copy = all[kc.file];
    const broken = copy.replace('<div data-new="1">n3</div>', '');
    assert.notEqual(broken, copy);
    assert.throws(() => inc.parseCopyTable(broken), /신 0/);
  } finally { for (const r of roots) rmSync(r, { recursive: true, force: true }); }
});

test('R16-c RC41 요청 판 — 26/26, 라벨·배지·중복·미지 문법을 누락 없이 문다', async () => {
  const inc = await import('./_comp-incoming.mjs');
  const k = inc.INCOMING_KNOWN.find((x) => x.req === 'RC41' && x.role === 'boards');
  const src = readFileSync(inc.incomingPath(k.file), 'utf8');
  const observed = inc.v2Boards(src);
  assert.equal(observed.ids.length, 26);
  assert.deepEqual(observed.ids, k.boards);
  assert.deepEqual(observed.problems, []);
  const header = '<!-- REQ:RC41 x -->\n';
  const board = '<div id="RC41-01" data-screen-label="RC41-01"><span class="bd">RC41-01</span></div>';
  assert.deepEqual(inc.v2Boards(header + board).problems, []);
  for (const bad of [
    board.replace('data-screen-label="RC41-01"', 'data-screen-label="RC41-02"'),
    board.replace('<span class="bd">RC41-01</span>', ''),
    board.replace('<span class="bd">RC41-01', '<span class="bd">RC41-02'),
    board + board,
    board.replaceAll('RC41-01', 'unknown-01'),
    '',
  ]) assert.ok(inc.v2Boards(header + bad).problems.length, '변조가 조용히 통과했다');
  // 구형 판의 주석은 여전히 필수다. RC41 헤더만 붙여 구형 판을 면제할 수 없다.
  const old = '<div id="8a" data-screen-label="8a"></div>';
  assert.ok(inc.v2Boards(old).problems.some((x) => x.includes('판 주석')));
  assert.ok(inc.v2Boards(header + old).problems.length);
});

test('R17 ★copy 교정 표 = 카피 비교의 **예외 목록** — 수를 세고 정본에 대 본다', { skip: MISSING || INC_MISSING }, async () => {
  const inc = await import('./_comp-incoming.mjs');
  const ex = inc.copyExceptions();
  assert.deepEqual(ex.missing, []);
  const declared = inc.INCOMING_KNOWN.reduce((n, k) => n + (k.copyRows || 0), 0);
  assert.equal(ex.rows.length, declared, '★예외 수 = 등재한 교정 줄 수');
  const v2 = readFileSync(join(IMPORT_DIR, 'live-Lumi-v2.dc.html'), 'utf8');
  const st = inc.exceptionStatus(v2, ex.rows);
  const by = (s) => st.filter((r) => r.state === s).length;
  console.log('   예외 ' + st.length + ' — 구 유지 ' + by('구 유지') + ' · 신 도착 ' + by('신 도착') + ' · 대조 불가 ' + by('대조 불가'));
  assert.equal(by('구 유지') + by('신 도착') + by('대조 불가'), st.length, '세 통의 합이 전체다');
  assert.ok(by('구 유지') > 0, '★정본이 아직 옛 글자를 들고 있는 줄이 0 이면 예외가 일할 자리가 없다(표를 잘못 읽었다)');
  // 카피 비교 가르기 — 구·신이 사라지고 생긴 것은 예외 통으로 옮겨진다(지우지 않고 센다).
  const r0 = ex.rows[2];
  const d = { gone: [{ text: r0.old, n: 1 }, { text: '무관한 글자', n: 1 }], came: [{ text: r0.neu, n: 1 }] };
  const sp = inc.splitByExceptions(d, ex.rows);
  assert.deepEqual(sp.gone.map((g) => g.text), ['무관한 글자']);
  // ★통마다 문다(상수 ⑨ · `0257-sum-locks`) — 합 하나로 닫으면 구·신이 뒤바뀌어도 초록이다.
  assert.deepEqual(sp.goneExcepted.map((g) => g.text), [r0.old], '사라진 쪽 예외 = 그 줄의 구');
  assert.deepEqual(sp.cameExcepted.map((c) => c.text), [r0.neu], '생긴 쪽 예외 = 그 줄의 신');
});

/* ══ R18 — 카피 예외 **행별 대상 판** 자 (2026-09-28 · 0311 §12-3·§12-4 4) ══════════════════════
 * ★옛 자(`exceptionStatus` · 정본 한 파일 · 전역 · 칸 하나라도 서술형이면 줄 전체 불가)는 RC17-E 7 줄을 **전부 대조 불가**로 냈다.
 *   감독 예상(§12-3): ⓐ 8e ①·② 「지금」 = 배지 + 캡션 두 노드를 「 · 」로 이은 글자 · ⓑ 대조 불가 2~4(8b·7g 서술형) ·
 *   ⓒ 8b·8e 대상 = `RC16-D-today-steps`. ⇒ 기대값은 **판 마크업을 손으로 읽어** 적었다(구현을 베끼지 않는다):
 *   7e 「오늘 고정」 = 7e 노드 하나 · 4d 「오늘의 운세는 여기서 시작됩니다」 = 4d 노드 하나 · 8e ①「고름」+「strength 4 · 고름 · 셈 · 옅음 · 못 가름」 ·
 *   8e ②「못 가름」+「strength 4 · uncertain」(이음) · 4d 「年柱 · 月柱 · 日柱 · 時柱」 = 네 카드에 따로(이웃 아님 → 없음 · 사유 등재). */
const R18_EXPECT = Object.freeze({
  '7e ③ 머리': ['구 유지', '노드', 'live-Lumi-v2.dc.html'],
  '4d ② 기둥 카드 라벨': ['없음', null, 'live-Lumi-v2.dc.html'],
  '4d ② 반응 카드 라벨': ['구 유지', '노드', 'live-Lumi-v2.dc.html'],
  '8e ① 「어떻게 봤나」 배지 줄': ['구 유지', '이음', 'incoming/RC16-D-today-steps.dc.html'],
  '8b 한 문장 카드': ['대조 불가', null, 'incoming/RC16-D-today-steps.dc.html'],
  '7g 흐린 이름': ['대조 불가', null, 'live-Lumi-v2.dc.html'],
  '8e ② 「어떻게 봤나」 배지 줄': ['구 유지', '이음', 'incoming/RC16-D-today-steps.dc.html'],
});
const R18_MISSING = MISSING || INC_MISSING || (!existsSync(join(INC, 'RC17-E-copy.dc.html')) && 'RC17-E copy 부재');

test('R18 ★RC17-E 교정 7 줄 — 대조됨 4(이음 2) · 대조 불가 2 · 없음 1(사유 등재) · 줄마다 대상 판', { skip: R18_MISSING }, async () => {
  const inc = await import('./_comp-incoming.mjs');
  const all = inc.rowTargetStatus();
  assert.deepEqual(all.problems, []);
  assert.deepEqual(all.skipped, ['RC16-D-copy.dc.html'], 'rowTargets 없는 copy = RC16-D(옛 자 몫 · 센다)');
  /* ★2026-09-29(0315 §11-3 1) — 행별 대상 판 줄이 RC17-E 7 + RC19-G 1 = 8 이 됐다. 이 시험은 **RC17-E 몫만** 잰다
   *   (요청으로 좁힌다 · 좁힌 수는 아래에 찍는다). RC19-G 한 줄 = 10d(`incoming/RC18-F-copy`) · 구·신 둘 다 괄호 서술 ⇒ 대조 불가. */
  /* 줄 수는 **등재에서** 댄다(count-locks L4 — 훑은 결과를 리터럴 절대수로 잠그지 않는다 · 지금 값 7 + 1 = 8 은 R18 출력에 찍힌다). */
  const declaredRows = inc.INCOMING_KNOWN.filter((k) => k.role === 'copy' && k.rowTargets).reduce((n, k) => n + k.copyRows, 0);
  assert.equal(all.rows.length, declaredRows, '★행별 대상 판 줄 = 등재 copyRows 합(RC17-E 7 + RC18-F 0 + RC19-G 1)');
  console.log('   행별 대상 판 줄 ' + all.rows.length + ' = 등재 합 ' + declaredRows);
  assert.deepEqual(all.rows.filter((r) => r.req === 'RC19-G').map((r) => [r.art, r.state, r.board, r.target]),
    [['10d band-soft 쓰는 자리 · 요소', '대조 불가', '10d', 'incoming/RC18-F-copy.dc.html']]);
  const rt = { ...all, rows: all.rows.filter((r) => r.req === 'RC17-E') };
  const got = Object.fromEntries(rt.rows.map((r) => [r.art, [r.state, r.via, r.target]]));
  assert.deepEqual(got, R18_EXPECT);
  const n = (s) => rt.rows.filter((r) => r.state === s).length;
  assert.equal(n('구 유지') + n('신 도착'), 4);
  assert.equal(n('대조 불가'), 2);
  assert.equal(n('없음'), 1);
  assert.equal(rt.rows.length, inc.INCOMING_KNOWN.find((k) => k.file === 'RC17-E-copy.dc.html').copyRows, '줄 = 등재 copyRows');
  // 옛 자는 그대로 둔다(나란히) — 같은 7 줄을 옛 자로 재면 전부 대조 불가다(이 자를 만든 이유).
  const ex = inc.copyExceptions().rows.filter((r) => r.req === 'RC17-E');
  const old = inc.exceptionStatus(readFileSync(join(IMPORT_DIR, 'live-Lumi-v2.dc.html'), 'utf8'), ex);
  assert.equal(old.filter((r) => r.state === '대조 불가').length, 7);
  console.log('   RC17-E 행별 — 대조됨 ' + (n('구 유지') + n('신 도착')) + ' · 대조 불가 ' + n('대조 불가') + ' · 없음 ' + n('없음') + ' ↔ 옛 자 대조 불가 7/7');
});

test('R18-b ★뮤테이션 — 대상 판을 정본으로 적으면 던진다(ⓒ) · 이음이 끊기면 없음(ⓐ) · 등재 줄 어긋남·사유 없는 없음을 문다', async () => {
  const inc = await import('./_comp-incoming.mjs');
  const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const row = (art, o, n) => '<div data-artboard="' + art + '" style="display:contents;"><div>' + art + '</div><div data-old="1">' + o + '</div><div data-new="1">' + n + '</div></div>';
  const copy = '<!-- REQ:ZZ x -->\n' + row('8e ① 배지', '고름 · strength 4 · 셈', '배지 줄 지운다(문장만)') + '\n' + row('7e ③ 머리', '오늘 고정', '지운다(면 칩만)');
  const canon = '<div id="7e" style="x"><span>오늘 고정</span></div>\n';
  const steps = '<div id="8e" data-screen-label="8e" style="x"><span>고름</span><span>strength 4 · 셈</span></div>\n';
  const mk = (stepsText, canonText) => {
    const root = mkdtempSync(join(tmpdir(), 'ci-rowtarget-'));
    mkdirSync(join(root, '_comp-import', 'incoming'), { recursive: true });
    writeFileSync(join(root, '_comp-import', 'incoming', 'ZZ-copy.dc.html'), copy, 'utf8');
    writeFileSync(join(root, '_comp-import', 'incoming', 'ZZ-steps.dc.html'), stepsText, 'utf8');
    writeFileSync(join(root, '_comp-import', 'canon.dc.html'), canonText, 'utf8');
    return root;
  };
  const known = (targets) => [{ file: 'ZZ-copy.dc.html', req: 'ZZ', role: 'copy', canon: 'canon.dc.html', copyRows: 2, rowTargets: targets }];
  const good = { '8e ① 배지': { target: 'incoming/ZZ-steps.dc.html' }, '7e ③ 머리': { target: 'canon.dc.html' } };
  const roots = [];
  try {
    const ok = mk(steps, canon); roots.push(ok);
    const r0 = inc.rowTargetStatus(ok, known(good));
    assert.deepEqual(r0.rows.map((r) => [r.art, r.state, r.via]), [['8e ① 배지', '구 유지', '이음'], ['7e ③ 머리', '구 유지', '노드']], '대조군');
    assert.deepEqual(r0.problems, []);
    // ⓒ 8e 줄 대상을 정본으로 적으면 — 정본엔 8e 판이 없다 → 던진다(조용히 「없음」이 아니다).
    assert.throws(() => inc.rowTargetStatus(ok, known({ ...good, '8e ① 배지': { target: 'canon.dc.html' } })), /판 8e 가 없다/);
    // ⓐ 배지와 캡션 사이에 노드가 끼면 이음이 끊긴다 → 없음 · 사유 없으니 문제 1.
    const cut = mk(steps.replace('<span>고름</span>', '<span>고름</span><span>끼움</span>'), canon); roots.push(cut);
    const r1 = inc.rowTargetStatus(cut, known(good));
    assert.equal(r1.rows[0].state, '없음');
    assert.equal(r1.problems.length, 1);
    // 부분 문자열은 안 친다 — 구 칸 글자가 더 긴 노드의 일부면 없음.
    const part = mk(steps, '<div id="7e" style="x"><span>오늘 고정 · 칩</span></div>\n'); roots.push(part);
    assert.equal(inc.rowTargetStatus(part, known(good)).rows[1].state, '없음');
    // 등재 줄 어긋남 — 표에 있는데 등재 없음 / 등재했는데 표에 없음 → 던진다.
    assert.throws(() => inc.rowTargetStatus(ok, known({ '8e ① 배지': good['8e ① 배지'] })), /대상 판 등재가 없다/);
    assert.throws(() => inc.rowTargetStatus(ok, known({ ...good, '9z 없는 줄': { target: 'canon.dc.html' } })), /표에 없다/);
    // 사유(absentWhy)가 있는데 없음이 아니면 — 등재가 썩었다.
    const rotten = inc.rowTargetStatus(ok, known({ ...good, '7e ③ 머리': { target: 'canon.dc.html', absentWhy: '옛 사유' } }));
    assert.ok(rotten.problems.some((p) => /썩었다/.test(p)));
    // 새 copy 가 대상 판 등재 없이 오면 옛 자로 조용히 떨어지지 않는다(옛 자 목록 = RC16-D 만).
    const bare = inc.rowTargetStatus(ok, known(undefined));
    assert.deepEqual(bare.skipped, ['ZZ-copy.dc.html']);
    assert.ok(bare.problems.some((p) => /rowTargets/.test(p)), '대상 판 등재 없는 새 copy 를 못 문다');
    assert.deepEqual(inc.ROW_TARGETS_LEGACY, ['RC16-D-copy.dc.html']);
    // attr 줄은 구 칸이 글자여도 대지 않는다 → 대조 불가.
    const attr = inc.rowTargetStatus(ok, known({ ...good, '7e ③ 머리': { target: 'canon.dc.html', attr: '스타일 값' } }));
    assert.equal(attr.rows[1].state, '대조 불가');
  } finally { for (const r of roots) rmSync(r, { recursive: true, force: true }); }
});

/* ══ R19 — RC21-I 교정 표 (2026-10-01 · 0332 §10-2 D1 · qa G3·G4 닫음) ══════════════════════════════
 * ★기대값은 **원본 바이트를 손으로 읽어** 적었다(구현을 베끼지 않는다): copy 표 20 줄의 신 칸 = `data-new` 본문 글자만 —
 *   C1 해석 줄 = 빈 칸(설명 「칸째 없음 — 끌림 걸음에 {interp} 0 · 13b」 은 `title` 속성) · 7e 줄 = 「시」(설명 「분 칸 지움 · 시 고르기 — 13e」 은 `title`).
 *   행별 대상 판: 정본 5b·4e·7e · RC20-H 12a·12b 판 노드에 구 칸 글자가 **노드 하나로** 있다 · C1~C4 = 정본 turn-2 스펙 섹션
 *   (`<span id="C1">` 「궁합 · 걸음 1」 의 조부모 div)에 「발견 · 끌림」·「해석」 등이 노드 하나로 있다 ⇒ 20 줄 전부 구 유지(노드).
 * ⚠️이 자가 못 보는 것: 짧은 신 칸(「끌림」·「긴장」)은 같은 섹션의 다른 노드에도 있다 — 구 칸이 다른 글자로 바뀌어도 「신 도착」 이 뜬다.
 *   ⇒ 상태 표 전체를 여기서 잠근다(바뀌면 이 시험이 운다 · 다음 사람이 「신 도착」 을 사실로 읽기 전에 손으로 다시 읽게). */
const RC21I_COPY_EXPECT = Object.freeze([
  ['C1', '발견 · 끌림', '끌림'], ['C1', '해석', ''], ['C2', '발견 · 긴장', '긴장'], ['C2', '해석', '풀이'],
  ['C3', '발견 · 요즘 관계', '요즘 관계'], ['C3', '해석', '풀이'], ['C4', '발견 · 이해', '이해'], ['C4', '해석', '풀이'],
  ['5b', '신호 · 긴장', '긴장'], ['5b', '신호 · 요즘 관계', '요즘 관계'], ['5b', '해석', '풀이'],
  ['4e ②', '안개가 걷히는 중', '두 사람 운을 합치는 중이에요'], ['4e ③', '발견 · 이해', '이해'], ['4e ③', '해석', '풀이'],
  ['12a', '신호 · 긴장', '긴장'], ['12a', '신호 · 요즘 관계', '요즘 관계'], ['12a', '해석', '풀이'],
  ['12b', '신호 · 요즘 관계', '요즘 관계'], ['12b', '해석', '풀이'], ['7e ① 태어난 시 칸', '시 · 분', '시'],
]);
const R19_MISSING = MISSING || INC_MISSING || (!existsSync(join(INC, 'RC21-I-copy.dc.html')) && 'RC21-I copy 부재');

test('R19 ★RC21-I 교정 20 줄 — 칸 값 = data-new 글자만(C1 해석 = 「」 · 7e = 「시」 · title 0) · 행별 20 전부 구 유지 · span 줄 8', { skip: R19_MISSING }, async () => {
  const inc = await import('./_comp-incoming.mjs');
  const src = readFileSync(join(INC, 'RC21-I-copy.dc.html'), 'utf8');
  // 전제: 설명 title 이 **칸 위에 실제로 있다**(없으면 아래 「title 0」 단언이 공허하다).
  assert.ok(src.includes('data-new="1" title="칸째 없음 — 끌림 걸음에 {interp} 0 · 13b"></div>'), '전제 — C1 해석 신 칸 = 빈 본문 + title');
  assert.ok(src.includes('data-new="1" title="분 칸 지움 · 시 고르기 — 13e">시</div>'), '전제 — 7e 신 칸 = 「시」 + title');
  const rows = inc.parseCopyTable(src);
  assert.deepEqual(rows.map((r) => [r.art, r.old, r.neu]), RC21I_COPY_EXPECT.map((x) => [...x]));
  assert.equal(rows[1].neu, '', '★C1 해석 = 빈 칸 — title 을 읽으면 FAIL(0332 §10-2 D1 ③)');
  assert.equal(rows[19].neu, '시', '★7e = 「시」 — title 을 읽으면 FAIL');
  const all = inc.rowTargetStatus();
  assert.deepEqual(all.problems, []);
  const mine = all.rows.filter((r) => r.req === 'RC21-I');
  assert.deepEqual(mine.map((r) => [r.art, r.state, r.via, r.board, r.section]), RC21I_COPY_EXPECT.map(([art]) => {
    const span = /^C\d$/.test(art);
    const board = span ? null : art.split(' ')[0];
    return [art, '구 유지', '노드', board, span ? art : null];
  }));
  const sp = inc.spanRowSummary(all);
  assert.equal(sp.count, 8, '★span 줄 8(C1~C4 × 구·신 두 줄) — 바뀌면 사유를 적고 고친다');
  assert.deepEqual(sp.sections, ['C1', 'C2', 'C3', 'C4']);
  // 옛 자(전역)도 나란히 — 20 전부 구 유지.
  const old = inc.exceptionStatus(readFileSync(join(IMPORT_DIR, 'live-Lumi-v2.dc.html'), 'utf8'), inc.copyExceptions().rows.filter((r) => r.req === 'RC21-I'));
  assert.equal(old.filter((r) => r.state === '구 유지').length, 20);
  console.log('   RC21-I 행별 ' + mine.length + ' 구 유지 ' + mine.filter((r) => r.state === '구 유지').length + ' · span 줄 ' + sp.count + ' · C1 해석 신 칸 ' + JSON.stringify(rows[1].neu) + ' · 7e 신 칸 ' + JSON.stringify(rows[19].neu));
});

test('R19-b ★뮤테이션 — title 의 `>`(T3) · 따옴표 없는 값 · 같은 속성 두 번 · span 오용(R1·R3·R4·R5·R6) · 섹션 글자 바뀜(R7·R8) · 지움 · 넓은 섹션', { skip: R19_MISSING }, async () => {
  const inc = await import('./_comp-incoming.mjs');
  const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  // ── 칸 문법 (픽스처) ──
  const row = (cell) => '<div data-artboard="7e x" style="display:contents;"><div>7e</div><div data-old="1">시 · 분</div>' + cell + '</div>';
  const parse1 = (cell) => inc.parseCopyTable('<!-- REQ:ZZ x -->\n' + row(cell))[0].neu;
  assert.equal(parse1('<div data-new="1" title="분 칸 지움 · 시 고르기">시</div>'), '시', '대조군');
  assert.equal(parse1('<div data-new="1" title="분 칸 지움 > 시 고르기">시</div>'), '시', '★T3 — title 의 `>` 가 칸 글자로 새지 않는다(옛 문법은 「시 고르기">시」)');
  assert.equal(parse1('<div title="a > b" data-new="1">시</div>'), '시', 'T4 — title 이 앞에 와도 읽는다(옛 문법은 「신 0」 으로 던졌다)');
  assert.equal(parse1("<div data-new=\"1\" title='작은따옴표 > 값'>시</div>"), '시', '작은따옴표 값');
  assert.equal(parse1('<div data-new="1" title="빈 칸 설명"></div>'), '', '★빈 본문은 빈 칸 — title 로 채우지 않는다');
  assert.throws(() => parse1('<div data-new=1 title="x">시</div>'), /모호/, '따옴표 없는 값 → 던진다');
  assert.throws(() => parse1('<div data-new="1" data-new="1">시</div>'), /두 번/, '같은 속성 두 번 → 던진다');
  assert.throws(() => parse1('<div data-new="1">시">시</div>'), /모호/, '칸 글자에 `">` → 던진다(속성 꼬리가 샌 꼴)');
  // 진짜 파일 — 7e title 에 `>` 를 넣어도 7e = 「시」(qa T3 원재료).
  const real = readFileSync(join(INC, 'RC21-I-copy.dc.html'), 'utf8');
  const t3 = real.replace('title="분 칸 지움 · 시 고르기 — 13e"', 'title="분 칸 지움 > 시 고르기"');
  assert.notEqual(t3, real, '고착 — 뮤테이션이 입력을 안 바꿨다');
  assert.equal(inc.parseCopyTable(t3)[19].neu, '시');
  assert.equal(inc.maskCopyOld(t3).masked, 20, '가리기도 같은 문법(구 칸 20)');
  // ── span 줄 (진짜 파일 사본 root) ──
  const LIVE = readFileSync(join(IMPORT_DIR, 'live-Lumi-v2.dc.html'), 'utf8');
  const R20 = readFileSync(join(INC, 'RC20-H-couple.dc.html'), 'utf8');
  const base = inc.INCOMING_KNOWN.find((k) => k.file === 'RC21-I-copy.dc.html');
  const roots = [];
  const mk = (live = LIVE) => {
    const r = mkdtempSync(join(tmpdir(), 'ci-rc21i-')); roots.push(r);
    mkdirSync(join(r, '_comp-import', 'incoming'), { recursive: true });
    writeFileSync(join(r, '_comp-import', 'live-Lumi-v2.dc.html'), live, 'utf8');
    writeFileSync(join(r, '_comp-import', 'incoming', 'RC20-H-couple.dc.html'), R20, 'utf8');
    writeFileSync(join(r, '_comp-import', 'incoming', 'RC21-I-copy.dc.html'), real, 'utf8');
    return r;
  };
  const known = (patch) => { const rt = { ...base.rowTargets }; patch(rt); return [{ ...base, rowTargets: rt }]; };
  /** C1 섹션(배지 C1 ~ 배지 C2) 안에서만 바꾼다 — 바뀐 수를 단언한다. */
  const inC1 = (from, to) => {
    const a = LIVE.indexOf('<span id="C1"'); const b = LIVE.indexOf('<span id="C2"');
    const seg = LIVE.slice(a, b);
    assert.equal(seg.split(from).length - 1, 1, 'C1 섹션 안 「' + from + '」 가 하나가 아니다');
    return LIVE.slice(0, a) + seg.replace(from, to) + LIVE.slice(b);
  };
  const c1 = (rt) => rt.rows.filter((r) => r.art === 'C1').map((r) => [r.state, r.via]);
  try {
    const ok = mk();
    const r0 = inc.rowTargetStatus(ok, [base]);
    assert.deepEqual(c1(r0), [['구 유지', '노드'], ['구 유지', '노드']], '대조군');
    assert.equal(inc.spanRowSummary(r0).count, 8);
    assert.throws(() => inc.rowTargetStatus(ok, known((rt) => { rt['5b'] = { target: 'live-Lumi-v2.dc.html', idShape: 'span' }; })), /판 id 꼴/, 'R1 5b 에 span → 던진다');
    assert.throws(() => inc.rowTargetStatus(ok, known((rt) => { for (const k of Object.keys(rt)) rt[k] = { target: rt[k].target, idShape: 'span' }; })), /판 id 꼴/, 'R3 전부 span → 던진다');
    assert.throws(() => inc.rowTargetStatus(ok, known((rt) => { rt.C1 = { target: 'incoming/RC20-H-couple.dc.html', idShape: 'span' }; })), /span id="C1">` 가 없다/, 'R4 span 없는 대상 → 던진다');
    assert.throws(() => inc.rowTargetStatus(ok, known((rt) => { rt.C1 = { target: 'incoming/NOPE.dc.html', idShape: 'span' }; })), /대상 파일 부재/, 'R5 없는 대상 → 던진다');
    assert.throws(() => inc.rowTargetStatus(ok, known((rt) => { rt.C1 = { target: 'live-Lumi-v2.dc.html', idShape: 'Span' }; })), /모른다/, 'R6 철자 틀림 → 던진다');
    // R7 정본 C1 라벨이 신 칸으로 바뀜 → 신 도착 · R8 무관한 글자 → 신 도착(⚠️짧은 「끌림」 이 섹션 다른 노드에 있다 — 위 R19 상태 표가 문다).
    assert.deepEqual(c1(inc.rowTargetStatus(mk(inC1('>발견 · 끌림<', '>끌림<')), [base]))[0], ['신 도착', '노드'], 'R7');
    assert.deepEqual(c1(inc.rowTargetStatus(mk(inC1('>발견 · 끌림<', '>ZZZ<')), [base]))[0], ['신 도착', '노드'], 'R8 — 상태가 움직인다(R19 상태 표가 빨개진다)');
    // 지움 — C1 섹션의 「해석」 노드를 지우면 C1 해석 줄(신 = 「」) = 신 도착(지움).
    assert.deepEqual(c1(inc.rowTargetStatus(mk(inC1('>해석<', '><')), [base]))[1], ['신 도착', '지움']);
    // 섹션이 남의 배지를 물면 너무 넓다 · 배지가 둘이면 섹션을 모른다 → 던진다.
    assert.throws(() => inc.rowTargetStatus(mk(inC1('>발견 · 끌림<', '><span id="C9">x</span>발견 · 끌림<')), [base]), /너무 넓다/);
    assert.throws(() => inc.rowTargetStatus(mk(LIVE + '<span id="C1">x</span>'), [base]), /2 개/);
  } finally { for (const r of roots) rmSync(r, { recursive: true, force: true }); }
});

/* ★2026-10-26 `0366 §19-3` RX′ — `idShape:'v1badge'`(v1 정본의 판 = `<span id>` 배지). 판 꼴 줄(7b)을 받는 **유일한** 꼴 —
 *   파일 정체(V1_CANON) + `<span id>` 있음 + `<div id>` 없음, 셋이 다 참일 때만. 뮤테이션 M1~M6 + 대조군(진짜 RC28-R 표).
 *   ⚠️관측 대상: 이 시험은 RC28-R copy 표 2 줄(7b · 19h)과 v1 정본 7b 구간 15 노드를 본다 — 다른 배지 판 글자가 섞였는지는 raw `v1badge-nodes.txt` 로 눈으로 봤다. */
test('R20 ★v1badge — 파일 정체 + 구조 부재로 열린 꼴 · 뮤테이션 M1~M6', async () => {
  const inc = await import('./_comp-incoming.mjs');
  const { CANON } = await import('./comp-reimport.mjs');
  assert.equal(inc.V1_CANON, CANON, 'V1_CANON 이 comp-reimport CANON 과 같은 이름이다');
  const k0 = inc.INCOMING_KNOWN.find((k) => k.file === 'RC28-R-copy.dc.html');
  assert.ok(k0, 'RC28-R copy 등재');
  const copySrc = readFileSync(join(INC, 'RC28-R-copy.dc.html'), 'utf8');
  assert.equal(inc.parseCopyTable(copySrc).length, 2, '교정 표 2 줄');
  assert.equal(inc.maskCopyOld(copySrc).masked, 2, '가리기 구 칸 2');
  const r0 = inc.rowTargetStatus(ROOT, [k0]);
  const st = (rt, art) => rt.rows.filter((r) => r.art === art).map((r) => r.state);
  assert.deepEqual(st(r0, '7b'), ['구 유지'], '대조군 7b = 구 유지');
  assert.deepEqual(st(r0, '19h'), ['없음'], '대조군 19h = 없음(absentWhy)');
  assert.deepEqual(r0.problems, [], '대조군 문제 0');
  assert.equal(inc.v1badgeRowSummary(r0).count, 1, 'v1badge 줄 1');
  assert.equal(inc.spanRowSummary(r0).count, 0, 'span 줄은 v1badge 를 안 센다');
  const known = (patch) => { const rt = { ...k0.rowTargets }; patch(rt); return [{ ...k0, rowTargets: rt }]; };
  const V1 = readFileSync(join(IMPORT_DIR, inc.V1_CANON), 'utf8');
  const R26 = readFileSync(join(INC, 'RC26-P-pair-room.dc.html'), 'utf8');
  const roots = [];
  const mk = (v1) => {
    const r = mkdtempSync(join(tmpdir(), 'ci-rc28r-')); roots.push(r);
    mkdirSync(join(r, '_comp-import', 'incoming'), { recursive: true });
    writeFileSync(join(r, '_comp-import', inc.V1_CANON), v1, 'utf8');
    writeFileSync(join(r, '_comp-import', 'incoming', 'RC28-R-copy.dc.html'), copySrc, 'utf8');
    writeFileSync(join(r, '_comp-import', 'incoming', 'RC26-P-pair-room.dc.html'), R26, 'utf8');
    return r;
  };
  try {
    // M1 v1badge 를 v2 정본 대상 줄에 → 던짐.
    assert.throws(() => inc.rowTargetStatus(ROOT, known((rt) => { rt['19h'] = { target: 'live-Lumi-v2.dc.html', idShape: 'v1badge' }; })), /v1 정본/, 'M1');
    // M2 대상에 `<div id="7b">` 를 넣은 사본 → 던짐(바늘: 심은 판이 정확히 1).
    const m2 = V1 + '\n<div id="7b" data-screen-label="7b">x</div>';
    assert.equal(m2.split('<div id="7b"').length - 1, 1, 'M2 고착 — 뮤테이션이 입력을 안 바꿨다');
    assert.throws(() => inc.rowTargetStatus(mk(m2), [k0]), /판이 있다/, 'M2');
    // M3 철자 틀림 → 던짐.
    assert.throws(() => inc.rowTargetStatus(ROOT, known((rt) => { rt['7b'] = { ...rt['7b'], idShape: 'v1badg' }; })), /모른다/, 'M3');
    // M4 사본 v1 정본에서 7b 구 글자 지움 → 7b 없음 + 사유 미등재 문제 1.
    const OLD = '공유하고 나면 여기에 사람이 쌓여요';
    assert.equal(V1.split(OLD).length - 1, 1, 'M4 바늘 — 구 글자가 v1 정본에 정확히 1');
    const m4 = V1.replace(OLD, 'ZZZ');
    assert.notEqual(m4, V1, 'M4 고착');
    const r4 = inc.rowTargetStatus(mk(m4), [k0]);
    assert.deepEqual(st(r4, '7b'), ['없음'], 'M4 7b 없음');
    assert.equal(r4.problems.length, 1, 'M4 problems 1');
    // M5 7b 등재에서 idShape 빼기 → 지금의 던짐(판 7b 없음) 그대로.
    assert.throws(() => inc.rowTargetStatus(ROOT, known((rt) => { rt['7b'] = { target: inc.V1_CANON }; })), /에 판 7b 가 없다/, 'M5');
    // M6 v1 정본에 없는 배지에 붙이기(19h) → 던짐.
    assert.throws(() => inc.rowTargetStatus(ROOT, known((rt) => { rt['19h'] = { target: inc.V1_CANON, idShape: 'v1badge' }; })), /span id="19h">` 가 없다/, 'M6');
    console.log('   R20 v1badge — 뮤턴트 6 · 대조군 1 · v1badge 줄 1 · span 줄 0');
  } finally { for (const r of roots) rmSync(r, { recursive: true, force: true }); }
});

/* ★2026-10-15 `0360 §10-10` — 판 주석 꼴: `<!-- 17c-6 (덧말) -->` 괄호 덧말 **하나**까지만 센다(RC25-M 17c-6 이 그 꼴로 도착).
 *   뮤테이션: 괄호 없는 글자 덧말 · 괄호 둘 · 중첩 괄호는 여전히 안 세어져 「판 주석 ≠ 판」으로 운다(좁힘이 아니라 넓힘의 경계). */
test('IC-COMMENT ★v2Boards 판 주석 — 괄호 덧말 하나 허용 · 그 밖은 여전히 운다', async () => {
  const inc = await import('./_comp-incoming.mjs');
  const mk = (c) => '\n<div>\n    ' + c + '\n    <div id="17c-6" data-screen-label="17c-6" style="x"></div>\n</div>';
  const ok = inc.v2Boards(mk('<!-- 17c-6 (보충 · 0360 §10-4) -->'));
  assert.equal(ok.comments, 1); assert.deepEqual(ok.problems, []);
  assert.equal(inc.v2Boards(mk('<!-- 17c-6 -->')).comments, 1, '덧말 없는 꼴은 그대로 센다');
  for (const bad of ['<!-- 17c-6 보충 -->', '<!-- 17c-6 (a) (b) -->', '<!-- 17c-6 (a (b)) -->']) {
    const r = inc.v2Boards(mk(bad));
    assert.equal(r.comments, 0, bad);
    assert.ok(r.problems.some((p) => /판 주석/.test(p)), bad);
  }
});
