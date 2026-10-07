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

test('T1 ★7i = 정본 7i + 이어(append 전부) — 절대수를 찍고 합이 맞는다', { skip: MISSING }, () => {
  /* ★★2026-10-02(`0334 §10-3` · RC22-J) — 7i 로 가는 append 이어가 `8c` 하나에서 **셋**(8c·14a·14b)으로 늘었다.
     ⛔`CONTINUATIONS[0]`(= 8c) 하나만 더하면 14a·14b 가 「새거나 겹친」 것처럼 보여 이 잠금이 울어버린다 —
     그래서 **7i 로 가는 append 전부**를 훑어 더한다(replace 14c 는 행을 늘리지 않으니 0으로 빠진다). */
  const canon = readFileSync(CANON, 'utf8');
  const main = tableOf(canon, '7i').length;
  const appends = CONTINUATIONS.filter((c) => c.board === '7i' && (c.mode || 'append') === 'append');
  assert.ok(appends.length > 0, '7i 로 가는 append 이어가 없으면 이 시험은 공허하다');
  const cont = appends.reduce((n, c) => n + tableOf(readFileSync(incomingPath(c.file), 'utf8'), c.from).length, 0);
  const b = build();
  const seven = b.rows.filter((r) => r.board === '7i');
  console.log('   7i 정본 ' + main + ' + 이어(' + appends.map((c) => c.from).join('·') + ') ' + cont + ' = ' + seven.length + ' · 표 전체 ' + b.rows.length);
  assert.ok(cont > 0, '이어 판에서 한 행도 못 읽었으면 이 시험은 공허하다');
  assert.equal(seven.length, main + cont, '★7i 행 = 정본 + 이어 — 한 행도 새거나 겹치지 않는다');
  for (const c of appends) {
    const n = tableOf(readFileSync(incomingPath(c.file), 'utf8'), c.from).length;
    assert.equal(seven.filter((r) => r.from === c.from).length, n, '이어 행(' + c.from + ')에 출처(`from`)가 붙는다');
  }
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
  /* ★★2026-10-02(`0334 §10-3` · RC22-J r2) — `replace` 등재가 **둘**로 늘었다(7j ← RC19G-copy · 7i ← 14c).
     이 시험은 **RC19G-copy 축만** 본다 — `noMode` 를 전체 replace 에 걸면 14c 도 이어 붙이기로 떨어져(7i 「글자
     크기」 구획은 이미 있어 던지지 않는다 · 조용히 중복 행만 생긴다) band-soft 축과 무관한 잡음이 섞인다. */
  const rep = CONTINUATIONS.filter((c) => c.mode === 'replace');
  assert.deepEqual(rep.map((c) => [c.board, c.from, c.file]), [
    ['7j', 'RC19G-copy', RC19G],
    ['7i', '14c', 'RC22-J-tokens.dc.html'],
  ], '★replace 등재가 7j ← RC19G-copy · 7i ← 14c(RC22-J) 둘이 아니다');
  // 대조군 — 진짜 등재 · 진짜 판은 신 칸 · 교정 1.
  const ok = build(canon, readWith(real));
  assert.equal(soft(css(ok)), neu);
  assert.equal(ok.rows.filter((r) => r.corrected === 'RC19G-copy').length, 1, '교정 행 1');
  // ① mode 를 지우면(= 이어 붙이기) band-soft 행이 둘이 되고 css 는 옛 주석을 남긴다 — 잠금이 운다.
  /* ★지우는 것은 **RC19G-copy 교정 등재의 mode 만**(2026-10-02 · `0332 §9-1 D6` · 범위를 좁힌 이유는 위 주석) —
     13f(`overwrite`)까지 지우면 13f 가 이어 붙이기로 떨어져 「7j 에 없는 구획」으로 먼저 던지고 이 뮤테이션은 교정 축을 못 본다. */
  const noMode = CONTINUATIONS.map((c) => (c.mode === 'replace' && c.from === 'RC19G-copy' ? { board: c.board, from: c.from, file: c.file } : c));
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

/* ── ★★7j 덮어쓰기 `13f`(2026-10-02 · `0332 §9-1 D6` · RC21-I) — **같은 이름 행은 덮어쓴다** ─────────────
   13f 는 7j 표 꼴(다섯 칸)로 `text-input` 15 → 16 을 제안하고, 날짜 두 행(30 · 18)을 「그대로」 다시 적었다.
   ⛔이어 붙이면 같은 이름 행이 둘이 되고 `build` 의 `seen` 이 먼저 온 옛 행(15)만 남긴다 — 예외 0 · 초록(T9 ① 과 같은 꼴).
   ★기대값 출처: `16px` 은 지시(D6 「`--v2-text-input-size: 16px`」) · 바뀌는 이름 = **정본 7j 와 13f 를 `tableOf` 로 따로 읽어
   값이 다른 행**(생성기의 덮어쓰기 코드를 거치지 않는다 — 베끼지 않는다) · 그 밖의 줄 = 13f 를 안 읽은 대조군 그대로.
   ⚠️안 보는 것: 그 토큰을 **쓰는 화면**의 계산된 글자 크기(실렌더 · `_workspace/0332/d6/` 측정이 든다). */
const RC21I = 'RC21-I-couple.dc.html';
const MISSING_I = !existsSync(incomingPath(RC21I)) && 'RC21-I-couple 부재';
const OW = CONTINUATIONS.find((c) => c.from === '13f');
/** 13f 를 뺀 등재 = 「생성기가 incoming 13f 를 안 읽는다」 대조군. */
const no13f = () => CONTINUATIONS.filter((c) => c.from !== '13f');
/** 13f 판 덩이 안에서만 바꾼다 — 바늘이 덩이 안에 **정확히 1** 이 아니면 던진다(조용한 무작동 금지). */
const mut13f = (text, from, to) => {
  const at = text.indexOf('<div id="13f"');
  assert.ok(at > 0, '13f 판을 못 찾았다');
  const head = text.slice(0, at);
  const block = text.slice(at);
  assert.equal(block.split(from).length - 1, 1, '바늘 「' + from + '」 이 13f 안에 1 이 아니다');
  const out = head + block.replace(from, to);
  assert.notEqual(out, text, '고착 — 뮤테이션이 입력을 안 바꿨다');
  return out;
};
const tokenLines = (text, name) => text.split('\n').filter((l) => l.trim().startsWith(name + ':'));

test('T10 ★★13f 덮어쓰기 — 등재 · 절대수(읽음 · 덮음 · 같음 · 새 이름 0) · text-input-size 16 · 디스크 한 줄', { skip: MISSING || MISSING_I }, () => {
  assert.ok(OW, '★CONTINUATIONS 에 7j ← 13f 가 없다(생성기가 incoming 13f 를 안 읽는다)');
  assert.deepEqual([OW.board, OW.file, OW.mode], ['7j', RC21I, 'overwrite']);
  const canon = readFileSync(CANON, 'utf8');
  const main = tableOf(canon, '7j');
  const inc = tableOf(readFileSync(incomingPath(RC21I), 'utf8'), '13f');
  assert.ok(inc.length >= 1, '13f 에서 한 행도 못 읽었으면 이 잠금은 공허하다');
  /* 독립 재계산 — 정본 행과 값이 다른 13f 행(생성기 덮어쓰기 코드를 거치지 않는다). */
  const changed = inc.filter((r) => { const o = main.find((x) => x.role === r.role); return o && (o.value !== r.value || o.css !== r.css); }).map((r) => r.role);
  assert.deepEqual(changed, ['text-input'], '★13f 가 값을 바꾸는 행은 text-input 하나여야 한다(지시 D6)');
  assert.deepEqual([...OW.changes], changed, '★등재 changes 가 실제로 값이 바뀌는 행과 다르다');
  const b = build();
  const ow = b.overwrites.find((o) => o.from === '13f');
  console.log('   13f 읽음 ' + ow.read + ' · 덮음 ' + ow.overwritten.length + ' · 같음(no-op) ' + ow.noop.length + ' · 새 이름 ' + ow.added);
  assert.equal(ow.read, inc.length);
  assert.deepEqual(ow.overwritten, changed);
  assert.equal(ow.noop.length, inc.length - changed.length);
  assert.equal(ow.added, 0);
  /* 덮어쓰기는 행을 늘리지 않는다 — 대조군(13f 안 읽음)과 행 수 같다. */
  const ctl = build(canon, undefined, no13f());
  assert.equal(b.rows.length, ctl.rows.length, '★덮어쓰기가 행을 늘렸다(이어 붙인 것이다)');
  /* ★절대수가 아니라 **대조군과 같은 수**로 문다(count-locks L4 · 덮어쓰기는 같은 이름 행을 늘리지 않는다). */
  const tiRows = (x) => x.rows.filter((r) => r.role === 'text-input' && r.board === '7j');
  assert.equal(tiRows(b).length, tiRows(ctl).length, '★text-input 행 수가 대조군과 다르다(이어 붙인 것이다)');
  assert.equal(b.out.find((t) => t.name === '--v2-text-input-size').val, '16px');
  assert.equal(ctl.out.find((t) => t.name === '--v2-text-input-size').val, '15px', '대조군(13f 안 읽음)이 15 가 아니면 이 잠금은 공허하다');
  const disk = readFileSync(OUT, 'utf8');
  const hit = tokenLines(disk, '--v2-text-input-size');
  assert.equal(hit.length, 1, '--v2-text-input-size 디스크 ' + hit.length + ' 줄');
  assert.ok(hit[0].includes(': 16px;'), '디스크 값이 16 이 아니다: ' + hit[0]);
  /* 이름 중복 0 — 디스크 선언 이름이 모두 한 번. */
  const names = disk.split('\n').map((l) => /^\s*(--v2-[A-Za-z0-9-]+):/.exec(l)).filter(Boolean).map((m) => m[1]);
  assert.equal(new Set(names).size, names.length, '★디스크에 같은 토큰 이름이 둘 이상');
});

test('T11 ★★다른 토큰 바이트 0 변경 — 대조군(13f 안 읽음)과 다른 줄은 text-input 두 줄뿐 · 날짜 두 행 그대로', { skip: MISSING || MISSING_I }, () => {
  const canon = readFileSync(CANON, 'utf8');
  const got = css(build()).split('\n');
  const ctl = css(build(canon, undefined, no13f())).split('\n');
  assert.equal(got.length, ctl.length, '줄 수가 다르다');
  const diff = [];
  got.forEach((l, i) => { if (l !== ctl[i]) diff.push([ctl[i], l]); });
  console.log('   대조군과 다른 줄 ' + diff.length + ' / ' + got.length);
  assert.deepEqual(diff.map(([o]) => /^\s*(--v2-[A-Za-z0-9-]+):/.exec(o)?.[1]), ['--v2-text-input-size', '--v2-text-input-weight'],
    '★text-input 두 줄 밖이 바뀌었다');
  assert.ok(diff[0][0].includes(': 15px;') && diff[0][1].includes(': 16px;'), '크기 15 → 16 이 아니다');
  assert.equal(diff[1][0].split('/*')[0], diff[1][1].split('/*')[0], 'weight 값이 바뀌었다(주석 = 쓰는 자리 칸만 바뀌어야 한다)');
  for (const n of ['--v2-text-input-date-size', '--v2-text-input-date-weight', '--v2-text-input-date-tracking',
    '--v2-text-input-date-s-size', '--v2-text-input-date-s-weight', '--v2-text-input-date-s-tracking']) {
    assert.deepEqual(tokenLines(got.join('\n'), n), tokenLines(ctl.join('\n'), n), n + ' 가 바뀌었다(「그대로」 행)');
  }
});

test('T12 ★뮤테이션 — 13f 값 칸 망가짐(CSS 값 반쪽 · 값 ↔ CSS 값 어긋남) → 던진다', { skip: MISSING || MISSING_I }, () => {
  const canon = readFileSync(CANON, 'utf8');
  const real = readFileSync(incomingPath(RC21I), 'utf8');
  const readWith = (text) => (f) => (f === RC21I ? text : readFileSync(incomingPath(f), 'utf8'));
  assert.ok(build(canon, readWith(real)).out.length > 0, '대조군 — 진짜 판은 선다');
  const half = mut13f(real, '<span>font-size: 16px; font-weight: 400;</span>', '<span>font-size: 16px; font-weight 400;</span>');
  assert.throws(() => build(canon, readWith(half)), /반만 읽었다|못 읽었다/);
  const skew = mut13f(real, '<span>16px · 400</span>', '<span>17px · 400</span>');
  assert.throws(() => build(canon, readWith(skew)), /값 칸과 CSS 값 칸이 다르다/);
  const junk = mut13f(real, '<span>16px · 400</span>', '<span>16px · 400 · 크게</span>');
  assert.throws(() => build(canon, readWith(junk)), /값 칸/);
});

test('T13 ★뮤테이션 — 13f 안에 같은 이름 행이 둘 → 던진다', { skip: MISSING || MISSING_I }, () => {
  const canon = readFileSync(CANON, 'utf8');
  const real = readFileSync(incomingPath(RC21I), 'utf8');
  const readWith = (text) => (f) => (f === RC21I ? text : readFileSync(incomingPath(f), 'utf8'));
  const dup = mut13f(real, '>text-input-date-s</div>', '>text-input-date</div>');
  assert.throws(() => build(canon, readWith(dup)), /같은 이름 행이 2/);
});

test('T14 ★뮤테이션 — 13f 에 7j 에 없는 이름 → 던진다(조용히 새 토큰으로 붙이지 않는다)', { skip: MISSING || MISSING_I }, () => {
  const canon = readFileSync(CANON, 'utf8');
  const real = readFileSync(incomingPath(RC21I), 'utf8');
  const readWith = (text) => (f) => (f === RC21I ? text : readFileSync(incomingPath(f), 'utf8'));
  const unknown = mut13f(real, '>text-input-date-s</div>', '>text-input-date-xs</div>');
  assert.throws(() => build(canon, readWith(unknown)), /7j 에 없는 이름/);
});

test('T15 ★뮤테이션 — 「그대로」 날짜 행 값이 바뀜 → 던진다 · 등재 changes 행이 안 바뀜 → 던진다', { skip: MISSING || MISSING_I }, () => {
  const canon = readFileSync(CANON, 'utf8');
  const real = readFileSync(incomingPath(RC21I), 'utf8');
  const readWith = (text) => (f) => (f === RC21I ? text : readFileSync(incomingPath(f), 'utf8'));
  /* 값 칸·CSS 값 칸을 **같이** 바꾼다(어긋남 검사가 아니라 「그대로」 검사가 울어야 한다). */
  let moved = mut13f(real, '<span>30px · 300 · .02em</span>', '<span>31px · 300 · .02em</span>');
  moved = mut13f(moved, '<span>font-size: 30px; font-weight: 300; letter-spacing: .02em;</span>', '<span>font-size: 31px; font-weight: 300; letter-spacing: .02em;</span>');
  assert.throws(() => build(canon, readWith(moved)), /그대로/);
  let stale = mut13f(real, '<span>16px · 400</span>', '<span>15px · 400</span>');
  stale = mut13f(stale, '<span>font-size: 16px; font-weight: 400;</span>', '<span>font-size: 15px; font-weight: 400;</span>');
  assert.throws(() => build(canon, readWith(stale)), /바꾼다고 등재/);
});

/* ── ★★RC22-J(2026-10-02 · director r1 반려 1(표 꼴) → r2 수락 · `0334 §9`·`§10` · 가져오기 `§10-3`) ─────────────
 * 7i 이어 `14a`(space-card-s 18px 20px) · `14b`(space-card-pair 16px 15px) · 7i 교정 `14c`(text-body-s 용도 += 입력 칸
 * 라벨 · 궁합 걸음 이름 칸 라벨 · 값/CSS 값 그대로) · 7j 이어 `14e`(control-h-min 44px · text-input-choice 15px/400).
 * ★**울릴 것 먼저**(`0334 §10-3` 3) — 이 아래 셋은 `CONTINUATIONS` 에 14a·14b·14c·14e 를 더하기 **전**에는 빨갛다:
 *   T16 은 `text-body-s.where` 가 옛 값 그대로라 교정 전 문구와 어긋나 던지고, T17 은 `b.out` 에 새 이름이 없어 던진다.
 *   (T18 ⓒ 은 손대지 않는 값이라 등재 전에도 이미 푸르다 — 「안 바뀐 축도 독립 재현으로 같이 잰다」.) */
const RC22J = 'RC22-J-tokens.dc.html';
const MISSING_J = !existsSync(incomingPath(RC22J)) && 'RC22-J-tokens 부재';

test('T16 ★RC22-J 14c 교정(ⓐ) — text-body-s 쓰는 자리(where) 용도 확장 · 값 · CSS 값은 그대로(교정은 글자 칸만)', { skip: MISSING || MISSING_J }, () => {
  assert.ok(CONTINUATIONS.some((c) => c.board === '7i' && c.from === '14c' && c.file === RC22J && c.mode === 'replace'),
    '★CONTINUATIONS 에 7i ← 14c(replace) 가 없다');
  const b = build();
  const row = b.rows.find((r) => r.board === '7i' && r.role === 'text-body-s');
  assert.ok(row, 'text-body-s 행이 없다');
  assert.equal(row.where, '첫 신호 {signal0} · 입력 칸 라벨 · 궁합 걸음 이름 칸 라벨', '★14c 교정 where 가 다르다');
  assert.equal(row.value, '13px · 1.5', '★교정은 글자 칸만 — 값이 바뀌면 안 된다');
  assert.equal(row.css, '합성 font-size: 13px; line-height: 1.5;', '★교정은 글자 칸만 — CSS 값이 바뀌면 안 된다');
  assert.equal(row.corrected, '14c', '★출처(corrected)가 14c 로 안 남는다');
});

test('T17 ★RC22-J 새 이름 넷(ⓑ) — space-card-s · space-card-pair · control-h-min · text-input-choice 값 바이트', { skip: MISSING || MISSING_J }, () => {
  assert.ok(CONTINUATIONS.some((c) => c.board === '7i' && c.from === '14a' && c.file === RC22J), '★CONTINUATIONS 에 7i ← 14a 가 없다');
  assert.ok(CONTINUATIONS.some((c) => c.board === '7i' && c.from === '14b' && c.file === RC22J), '★CONTINUATIONS 에 7i ← 14b 가 없다');
  assert.ok(CONTINUATIONS.some((c) => c.board === '7j' && c.from === '14e' && c.file === RC22J), '★CONTINUATIONS 에 7j ← 14e 가 없다');
  const b = build();
  const got = Object.fromEntries(b.out.filter((t) => ['14a', '14b', '14e'].includes(t.from)).map((t) => [t.name, t.val]));
  assert.deepEqual(got, {
    '--v2-space-card-s': '18px 20px 18px 20px',
    '--v2-space-card-pair': '16px 15px 16px 15px',
    '--v2-control-h-min': '44px',
    '--v2-text-input-choice-size': '15px',
    '--v2-text-input-choice-weight': '400',
  }, '★RC22-J 가 세운 새 토큰이 표(14a·14b·14e)와 다르다 — text-input-choice 는 글자 묶음이라 두 줄(-size·-weight)로 편다');
  const names = new Set(Object.keys(got).map((n) => n.replace(/-(size|weight)$/, '')));
  assert.equal(names.size, 4, '★이름 접두 기준 4 이름(space-card-s·space-card-pair·control-h-min·text-input-choice) 이 아니다');
});

test('T18 ★RC22-J ⓒ — space-card 20 · text-final 15/1.7 그대로(값 · CSS 값 · 출처 무변경)', { skip: MISSING || MISSING_J }, () => {
  const b = build();
  const card = b.rows.find((r) => r.board === '7i' && r.role === 'space-card');
  assert.ok(card, 'space-card 행이 없다');
  assert.equal(card.value, '20px');
  assert.equal(card.css, '--space-card: 20px;');
  assert.equal(card.from, undefined, '★space-card 는 정본 행 — 이어·교정 출처가 붙으면 안 된다');
  assert.equal(card.corrected, undefined, '★space-card 는 교정 대상이 아니다');
  const finalSize = b.out.find((t) => t.name === '--v2-text-final-size');
  const finalLine = b.out.find((t) => t.name === '--v2-text-final-line');
  assert.ok(finalSize && finalLine, 'text-final 토큰이 없다');
  assert.equal(finalSize.val, '15px');
  assert.equal(finalLine.val, '1.7');
});

/* ── ★★RC23-K(2026-10-07 · director r1 수락 · `0336 §9` · 반입 `§9-4` R1) ─────────────────────────────────────
 * 7i 이어 `15c` — 새 행 셋(radius-two-card 18px · space-two-card 10px · text-two-card-arrow 20px/600).
 * ★**울릴 것 먼저**(`0336 §9-4` R1) — T19 는 `CONTINUATIONS` 에 `15c` 를 더하기 **전**에는 빨갛다(`b.out` 에 새 이름이 없다).
 *   T20(ⓑ 옛 행 불변)은 손대지 않는 값이라 등재 전에도 푸르다 — 「안 바뀐 축도 독립 재현으로 같이 잰다」(대조군).
 * ⚠️안 보는 것: 쓰는 자리 배선(빌림 풀기 = R4 · `web/v2CoupleCompLiterals.test.js`). 15a·15e(v1 판)는 이 생성기가 안 읽는다. */
const RC23K = 'RC23-K-values.dc.html';
const MISSING_K = !existsSync(incomingPath(RC23K)) && 'RC23-K-values 부재';

test('T19 ★RC23-K 새 이름 셋(ⓐ) — radius-two-card · space-two-card · text-two-card-arrow 값 바이트 · 출처 15c', { skip: MISSING || MISSING_K }, () => {
  assert.ok(CONTINUATIONS.some((c) => c.board === '7i' && c.from === '15c' && c.file === RC23K && (c.mode || 'append') === 'append'),
    '★CONTINUATIONS 에 7i ← 15c 가 없다');
  const b = build();
  const got = Object.fromEntries(b.out.filter((t) => t.from === '15c').map((t) => [t.name, t.val]));
  assert.deepEqual(got, {
    '--v2-radius-two-card': '18px',
    '--v2-space-two-card': '10px',
    '--v2-text-two-card-arrow-size': '20px',
    '--v2-text-two-card-arrow-weight': '600',
  }, '★RC23-K 가 세운 새 토큰이 표(15c)와 다르다 — text-two-card-arrow 는 글자 묶음이라 두 줄(-size·-weight)로 편다');
  assert.equal(new Set(Object.keys(got).map((n) => n.replace(/-(size|weight)$/, ''))).size, 3, '★이름 접두 기준 3 이름이 아니다');
});

test('T20 ★RC23-K ⓑ — radius-bar 18 · text-question-s 20 그대로(값이 같아도 행은 따로 · 옛 행 출처 무변경)', { skip: MISSING || MISSING_K }, () => {
  const b = build();
  const bar = b.out.find((t) => t.name === '--v2-radius-bar');
  const qs = b.out.find((t) => t.name === '--v2-text-question-s-size');
  assert.ok(bar && qs, 'radius-bar · text-question-s 토큰이 없다');
  assert.equal(bar.val, '18px');
  assert.equal(qs.val, '20px');
  assert.equal(bar.from, undefined, '★radius-bar 는 정본 행 — 이어 출처가 붙으면 안 된다');
  assert.equal(qs.from, undefined, '★text-question-s 는 정본 행 — 이어 출처가 붙으면 안 된다');
});

test('T21 ★RC23-K 15c 는 표 한 뜻(새 행) — 교정·그대로 행 0 · 구획이 7i 정본 이름(반경 · 간격 · 글자 크기 · 굵기 · 행간)', { skip: MISSING || MISSING_K }, () => {
  const b = build();
  const rows = b.rows.filter((r) => r.board === '7i' && r.from === '15c');
  /* ★행 순서는 7i 안 구획 순서를 따른다(글자 → 반경 → 간격) — 이어 행은 자기 구획 끝에 서지 판 순서가 아니다. 순서 말고 짝(이름 ↔ 구획)을 잠근다. */
  assert.deepEqual(Object.fromEntries(rows.map((r) => [r.role, r.section])), {
    'radius-two-card': '반경',
    'space-two-card': '간격',
    'text-two-card-arrow': '글자 크기 · 굵기 · 행간',
  }, '★15c 행이 새 셋이 아니거나 구획이 7i 정본 이름이 아니다');
  assert.deepEqual(rows.map((r) => r.role).sort(), ['radius-two-card', 'space-two-card', 'text-two-card-arrow'], '★같은 이름 행이 겹쳐 서면 안 된다');
  assert.ok(rows.every((r) => r.corrected === undefined), '★15c 는 교정 표가 아니다');
});
