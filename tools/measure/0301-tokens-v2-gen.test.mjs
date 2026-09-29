/**
 * `0301-tokens-v2-gen` — ★**7i 이어 판(`8c` · incoming)을 7i 로 읽는가**(2026-09-28 · `0309 §9-4 (b)`).
 *
 * ★왜 — designer 는 정본을 못 다시 써서 7i 표의 새 행 넷을 **`incoming/` 의 `8c`** 로 그렸다(`0309 §9-1` 기준 4).
 *   생성기가 정본만 읽으면 그 넷은 **어느 토큰에도 안 간다**. 그리고 r2 판 `8c` 에는 구획 셀이 **0** 이라
 *   `tableOf` 가 격자를 못 찾았다(감독 실측) — 이 시험이 그 두 자리를 잠근다(뮤테이션 대조 포함).
 * ★디스크와 같은가는 T5 가 본다(`0309 §9-4 (c)` · `--write` 회차에 세웠다).
 * ⚠️안 보는 것: 그 토큰을 **쓰는 자리**(배선은 `web/v2TodayGlassTokens.test.js` 가 본다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { build, css, OUT, tableOf, CONTINUATIONS, withContinuations } from './0301-tokens-v2-gen.mjs';
import { incomingPath, parseCopyTable, knownOf } from '../_comp-incoming.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const CANON = join(ROOT, '_comp-import/live-Lumi-v2.dc.html');
const CONT = CONTINUATIONS[0];
const MISSING = (!existsSync(CANON) || !existsSync(incomingPath(CONT.file))) && '정본 또는 incoming 부재';

test('T1 ★7i = 정본 7i + 이어 8c — 절대수를 찍고 합이 맞는다', { skip: MISSING }, () => {
  const canon = readFileSync(CANON, 'utf8');
  const main = tableOf(canon, '7i').length;
  const cont = tableOf(readFileSync(incomingPath(CONT.file), 'utf8'), CONT.from).length;
  const b = build();
  const seven = b.rows.filter((r) => r.board === '7i');
  console.log('   7i 정본 ' + main + ' + 이어 ' + CONT.from + ' ' + cont + ' = ' + seven.length + ' · 표 전체 ' + b.rows.length);
  assert.ok(cont > 0, '이어 판에서 한 행도 못 읽었으면 이 시험은 공허하다');
  assert.equal(seven.length, main + cont, '★7i 행 = 정본 + 이어 — 한 행도 새거나 겹치지 않는다');
  assert.equal(seven.filter((r) => r.from === CONT.from).length, cont, '이어 행에 출처(`from`)가 붙는다');
});

test('T2 ★이어 행은 **자기 구획 안**에 선다 — 7i 에 없는 구획이면 던진다', { skip: MISSING }, () => {
  const b = build();
  const seven = b.rows.filter((r) => r.board === '7i');
  const secs = [];
  for (const r of seven) if (secs[secs.length - 1] !== r.section) secs.push(r.section);
  assert.equal(new Set(secs).size, secs.length, '★같은 구획 머리가 두 번 서면 이어 행이 구획 밖(끝)에 붙은 것이다');
  // 뮤테이션 — 이어 판의 구획 이름을 7i 에 없는 이름으로 바꾸면 던진다.
  const canon = readFileSync(CANON, 'utf8');
  const inc = readFileSync(incomingPath(CONT.file), 'utf8');
  const bad = inc.split('>색 · 선</div>').join('>색 · 없는 구획</div>');
  assert.notEqual(bad, inc, '고착 — 뮤테이션이 입력을 안 바꿨다');
  assert.throws(() => withContinuations(canon, () => bad), /7i 에 없는 구획/);
});

test('T3 ★★뮤테이션 — `8c` 의 구획 셀을 지운 사본에서 **터진다**(r2 판의 실제 결함)', { skip: MISSING }, () => {
  const canon = readFileSync(CANON, 'utf8');
  const inc = readFileSync(incomingPath(CONT.file), 'utf8');
  const cellRe = /<div style="grid-column:1\/-1;[^"]*">[^<]*<\/div>/g;
  const at = inc.indexOf('<div id="' + CONT.from + '"');
  const end = inc.indexOf('<!-- ', at + 10);
  const block = inc.slice(at, end);
  const cells = block.match(cellRe) || [];
  assert.equal(cells.length, 2, '★구획 셀이 둘이 아니면 이 뮤테이션은 성립하지 않는다(audit-r3 R3-3)');
  const stripped = inc.slice(0, at) + block.replace(cellRe, '') + inc.slice(end);
  assert.notEqual(stripped, inc, '고착 — 뮤테이션이 입력을 안 바꿨다');
  /* ★읽기는 **파일별**이다(2026-09-28 · `0313 §12-3 3` — 이어 판이 둘이 됐다 · 한 글자를 모든 파일에 돌려주면 10d 가 8c 글자를 읽는다). */
  const readWith = (text) => (f) => (f === CONT.file ? text : readFileSync(incomingPath(f), 'utf8'));
  assert.throws(() => withContinuations(canon, readWith(stripped)), /표 격자를 하나로 못 찾았다/);
  // 대조군 — 원본은 선다.
  assert.ok(withContinuations(canon, readWith(inc)).length > 0);
});

test('T4 ★이어 판 파일이 없으면 던진다 — 정본만으로 조용히 옛 수를 내지 않는다', { skip: MISSING }, () => {
  const canon = readFileSync(CANON, 'utf8');
  assert.throws(() => withContinuations(canon, () => null), /이어 판/);
});

/* ★★2026-09-28 · `0309 §9-4 (c)` — 이어 넷이 **디스크에 섰다**(`--write`). 이제 위 머리의 「안 보는 것」 하나가 닫힌다:
   `tokens-v2.css` 는 생성물 그대로여야 하고, 이어 넷이 그 안에 **값 그대로** 있어야 한다(⛔손으로 쓴 줄 0). */
test('T5 ★★디스크 `tokens-v2.css` == 생성물 · 이어 넷이 값 그대로 선다', { skip: MISSING }, () => {
  const disk = readFileSync(OUT, 'utf8');
  assert.equal(disk, css(build()), '★디스크가 생성물과 다르다 — `--write` 로 다시 만들어라(⛔손으로 맞추지 않는다)');
  const want = {
    '--v2-object-glass-shell': 'linear-gradient(150deg, rgba(255,255,255,.88), rgba(246,230,207,.72))',
    '--v2-object-glass-streak-a': 'rgba(255,255,255,.75)',
    '--v2-object-glass-streak-b': 'rgba(255,255,255,.6)',
    '--v2-tarot-card-line': '1.5px solid #7C74A8',
  };
  let seen = 0;
  for (const [name, val] of Object.entries(want)) {
    const hit = disk.split('\n').filter((l) => l.trim().startsWith(name + ':'));
    assert.equal(hit.length, 1, name + ' 이 ' + hit.length + ' 줄 — 1 이어야 한다');
    assert.ok(hit[0].includes(': ' + val + ';'), name + ' 값이 표와 다르다: ' + hit[0]);
    seen += 1;
  }
  console.log('   이어 토큰 디스크 ' + seen + '/4');
});

/* ── ★★7j 이어 `10d`(2026-09-28 · `0313 §12-3 3` · RC18-F-copy) — 새 이름 넷이 **표에서** 선다 ─────────────
   기대 = designer `gen-check-r2.raw.txt` 가 낸 「더해진 줄 4」(판정 §12-3 3 「줄 단위 동일」) — 이름·값을 이 시험이 적는다.
   ★space-cta 는 7i 것 그대로(10d 교정 행은 같은 값 17×4 라 겹쳐 안 선다 · 출처 7i). */
const RC18F = 'RC18-F-copy.dc.html';
const MISSING_F = !existsSync(incomingPath(RC18F)) && 'RC18-F-copy 부재';
const NEW_10D = Object.freeze({
  '--v2-band-soft': '#FBEEDC',
  '--v2-space-board-result': '16px 18px 16px 18px',
  '--v2-space-board-result-solo': '18px',
  '--v2-size-dot': '7px',
});
test('T6 ★★7j 이어 10d — 행 7 · 새 토큰 넷(이름·값) · 디스크에 한 줄씩 · space-cta 출처 7i', { skip: MISSING || MISSING_F }, () => {
  assert.ok(CONTINUATIONS.some((c) => c.board === '7j' && c.from === '10d' && c.file === RC18F), '★CONTINUATIONS 에 7j ← 10d 가 없다');
  const b = build();
  const cont = b.rows.filter((r) => r.board === '7j' && r.from === '10d');
  assert.equal(cont.length, 7, `★10d 이어 행 ${cont.length} — 7 이어야 한다`);
  const got = Object.fromEntries(b.out.filter((t) => t.from === '10d').map((t) => [t.name, t.val]));
  assert.deepEqual(got, NEW_10D, '★10d 가 세운 새 토큰이 넷(이름·값)이 아니다');
  const cta = b.out.find((t) => t.name === '--v2-space-cta');
  assert.ok(cta && cta.board === '7i' && !cta.from, '★space-cta 출처가 7i 가 아니다(10d 가 덮었다)');
  const disk = readFileSync(OUT, 'utf8').split('\n');
  for (const [name, val] of Object.entries(NEW_10D)) {
    const hit = disk.filter((l) => l.trim().startsWith(name + ':'));
    assert.equal(hit.length, 1, `${name} 디스크 ${hit.length} 줄`);
    assert.ok(hit[0].includes(': ' + val + ';'), `${name} 디스크 값이 다르다: ${hit[0]}`);
  }
});

test('T7 ★뮤테이션 — 10d 한 행(space-board-result-solo)을 지운 사본이면 이어 행 6 · 새 토큰 셋', { skip: MISSING || MISSING_F }, () => {
  const real = readFileSync(incomingPath(RC18F), 'utf8');
  const a = real.lastIndexOf('<div', real.indexOf('>space-board-result-solo</div>'));
  const z = real.lastIndexOf('<div', real.indexOf('>size-dot</div>'));
  assert.ok(a > 0 && z > a, '뮤테이션 자리를 못 찾았다');
  const cut = real.slice(0, a) + real.slice(z);
  assert.notEqual(cut, real, '고착 — 뮤테이션이 입력을 안 바꿨다');
  const read = (f) => (f === RC18F ? cut : readFileSync(incomingPath(f), 'utf8'));
  const b = build(readFileSync(CANON, 'utf8'), read);
  const from10d = (rows) => rows.filter((r) => r.from === '10d').length;
  /* ★절대수가 아니라 **대조군 − 1** 로 문다(count-locks L4 — 훑은 결과의 절대수 잠금 금지 · 대조군은 진짜 판). */
  assert.equal(from10d(b.rows), from10d(build().rows) - 1, '한 행을 지웠는데 이어 행이 하나 줄지 않았다');
  assert.deepEqual(b.out.filter((t) => t.from === '10d').map((t) => t.name).sort(),
    ['--v2-band-soft', '--v2-size-dot', '--v2-space-board-result']);
});

/* ── ★★10d 교정 `RC19G-copy`(2026-09-29 · `0315 §11-2 ③`·`§11-3 2` · RC19-G-copy) — **글자 칸만 갈아 끼운다** ─────────
   band-soft 「쓰는 자리 · 요소」 칸이 거짓 현재형(「지금 … 대신 씀」 · 코드가 d8a96f3 에서 옮겼다)이었다.
   ★잠금은 생성기를 베끼지 않는다 — 기대 글자 = 교정 표 **신 칸**을 `parseCopyTable`(가져오기 회계의 자)로 읽은 것.
   ★이어 붙이기로 넣으면 `withContinuations` 가 같은 역할 행을 **하나 더** 끼우고 `build` 의 `seen` 이 먼저 온 것(옛 주석)만
   남긴다 — 예외 0 · 초록 · 문법 성공·의미 틀림(`§11-2 ③`). 그래서 뜻은 `mode:'replace'` 하나다. */
const RC19G = 'RC19-G-copy.dc.html';
const MISSING_G = !existsSync(incomingPath(RC19G)) && 'RC19-G-copy 부재';
const soft = (text) => {
  const hit = text.split('\n').filter((l) => l.trim().startsWith('--v2-band-soft:'));
  assert.equal(hit.length, 1, '--v2-band-soft 가 ' + hit.length + ' 줄 — 1 이어야 한다');
  const m = /\/\* (.*) \*\/\s*$/.exec(hit[0]);
  assert.ok(m, '--v2-band-soft 줄에 주석이 없다: ' + hit[0]);
  return m[1];
};
const newCell = () => {
  const rows = parseCopyTable(readFileSync(incomingPath(RC19G), 'utf8'));
  /* 행 수는 **등재에서** 댄다(count-locks L4 — 훑은 결과를 리터럴로 잠그지 않는다). */
  assert.equal(rows.length, knownOf(RC19G).copyRows, '교정 표 행 ' + rows.length + ' ≠ 등재 copyRows');
  assert.ok(rows.length >= 1, '교정 표에서 한 행도 못 읽었으면 이 잠금은 공허하다');
  return rows[0];
};

test('T8 ★★디스크 `--v2-band-soft` 주석 == 10d 교정 신 칸 글자 · 옛 칸 글자 0', { skip: MISSING || MISSING_F || MISSING_G }, () => {
  const { old, neu } = newCell();
  const disk = readFileSync(OUT, 'utf8');
  assert.equal(soft(disk), neu, '★band-soft 주석이 교정 신 칸이 아니다');
  assert.equal(disk.includes(old), false, '★옛 칸 글자(거짓 현재형)가 생성물에 남아 있다');
});

test('T9 ★뮤테이션 — mode 지움(이어 붙이기) → 옛 주석 생존 · 역할 틀림 → 던짐 · 값 1 바이트 → 던짐', { skip: MISSING || MISSING_F || MISSING_G }, () => {
  const canon = readFileSync(CANON, 'utf8');
  const real = readFileSync(incomingPath(RC19G), 'utf8');
  const readWith = (text) => (f) => (f === RC19G ? text : readFileSync(incomingPath(f), 'utf8'));
  const { old, neu } = newCell();
  const rep = CONTINUATIONS.filter((c) => c.mode === 'replace');
  assert.deepEqual(rep.map((c) => [c.board, c.from, c.file]), [['7j', 'RC19G-copy', RC19G]], '★replace 등재가 7j ← RC19G-copy 하나가 아니다');
  // 대조군 — 진짜 등재 · 진짜 판은 신 칸 · 교정 1.
  const ok = build(canon, readWith(real));
  assert.equal(soft(css(ok)), neu);
  assert.equal(ok.rows.filter((r) => r.corrected === 'RC19G-copy').length, 1, '교정 행 1');
  // ① mode 를 지우면(= 이어 붙이기) band-soft 행이 둘이 되고 css 는 옛 주석을 남긴다 — 잠금이 운다.
  const noMode = CONTINUATIONS.map((c) => (c.mode ? { board: c.board, from: c.from, file: c.file } : c));
  const appended = build(canon, readWith(real), noMode);
  /* ★절대수가 아니라 **대조군 + 1** 로 문다(count-locks L4 · T7 과 같은 꼴). */
  const softRows = (b) => b.rows.filter((r) => r.board === '7j' && r.role === 'band-soft');
  assert.equal(softRows(appended).length, softRows(ok).length + 1, '이어 붙이기 = 같은 역할 행이 하나 더');
  assert.equal(soft(css(appended)), old, '★mode 를 지웠는데 옛 주석이 안 살았다 — 뮤테이션이 무작동');
  assert.notEqual(soft(css(appended)), neu);
  // ② 대상 역할 이름을 틀리면 7j 에 같은 역할 행이 0 → 던진다.
  const badRole = real.split('>band-soft</div>').join('>band-softx</div>');
  assert.notEqual(badRole, real, '고착 — 뮤테이션이 입력을 안 바꿨다');
  assert.throws(() => build(canon, readWith(badRole)), /같은 역할 행이 0/);
  // ③ 값 칸 1 바이트를 바꾸면 옛 행과 다르다 → 던진다(교정 표는 글자 칸만 고친다).
  const badVal = real.split('<span>#FBEEDC</span>').join('<span>#FBEEDD</span>');
  assert.notEqual(badVal, real, '고착 — 뮤테이션이 입력을 안 바꿨다');
  assert.throws(() => build(canon, readWith(badVal)), /값 .* 옛 행과 다르다/);
});
