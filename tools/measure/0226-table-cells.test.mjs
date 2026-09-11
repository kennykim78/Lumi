/**
 * ★★**상시 잠금 — 감독 장의 표는 칸 수가 맞는다** (`0226` 조건 1-a).
 *
 * ★왜 상시인가 — `|` 하나가 그 행을 **칸 8**(헤더 6)로 만들었고, **비고를 끝에서 읽는 `ds-bundle`** 이
 *   **조각**을 집었다. 감독 장은 회차마다 온다 ⇒ **다음 개정이 또 넣으면 여기서 빨개진다.**
 *   ★**표 안에서 `|` 는 글자가 아니라 칸 경계다 — 백틱 안이어도 그렇다.**
 *
 * ★여기서 재는 것: 감독 장 어긋난 행 **0** · ★**잣대가 무는가**(가짜 `|` 를 넣으면 빨개진다) ·
 *   이스케이프(`\|`)는 **글자로 본다** · 코드 펜스는 **표가 아니다** · 표 잡기가 **구조**인가(손 목록 0).
 * ★안 보는 것: 표가 **옳은가**(감독 자리) · 발주·보고(세기만 · 지난 문서는 안 고친다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { cellsOf, tablesOf, badRows, scan, SPEC_DIR, DOC_DIRS } from './0226-table-cells.mjs';

test('C1 — ★감독 장(spec-v2)의 표에 **칸 수가 어긋난 행 0**', () => {
  const r = scan([SPEC_DIR]);
  assert.ok(r.tables > 50, `표 ${r.tables} — 표 잡기가 비었으면 이 시험이 공허하다`);
  assert.deepEqual(r.bad.map((b) => `${b.file}:${b.line} ${b.got}≠${b.want}`), [],
    '★감독 장의 표에 칸 수가 어긋난 행이 있다 — 기계가 **틀린 칸**을 읽는다(`|` 를 `\\|` 로)');
});

test('C2 — ★뮤테이션: 가짜 `|` 를 넣으면 **빨개진다**(C1 이 공허하지 않다)', () => {
  const ok = ['| 칸 | 내용 |', '|---|---|', '| 입력 | `gender` 는 `M` 또는 `F` |'].join('\n');
  assert.deepEqual(badRows(ok, 'ok.md').bad, [], '멀쩡한 표를 문다 — 잣대가 너무 넓다');
  // 실물 그대로의 모양 — 백틱 **안**의 `|` 도 칸 경계다.
  const bent = ['| 칸 | 내용 |', '|---|---|', "| 입력 | **`'M'|'F'|null`** 이다 |"].join('\n');
  const r = badRows(bent, 'bent.md');
  assert.equal(r.bad.length, 1, '★백틱 안의 `|` 를 안 문다 — 이 잠금이 죽었다');
  assert.equal(r.bad[0].got, 4);
  assert.equal(r.bad[0].want, 2);
  // 칸이 **모자란** 행도 문다(09장이 아니라 10장에서 났던 모양).
  const short = ['| a | b | c |', '|---|---|---|', '| 하나 | 둘 |'].join('\n');
  assert.equal(badRows(short, 's.md').bad.length, 1, '칸이 모자란 행을 안 문다');
});

test('C3 — ★이스케이프 `\\|` 는 **글자**다(규약을 지킨 표는 정상)', () => {
  const esc = ['| 칸 | 내용 |', '|---|---|', "| 입력 | **`'M'\\|'F'\\|null`** 이다 |"].join('\n');
  assert.deepEqual(badRows(esc, 'e.md').bad, [], '★이스케이프를 경계로 봤다 — 규약을 지켜도 빨개진다');
  assert.deepEqual(cellsOf('| a\\|b | c |'), [' a|b ', ' c ']);
});

test('C4 — 표 잡기는 **구조**다(손 목록 0 · 구분선이 있어야 표다)', () => {
  // 구분선이 없으면 표가 아니다 — 파이프 줄이라고 다 표가 아니다.
  const notTable = ['| 그냥 | 파이프 |', '| 줄 | 둘 |'].join('\n');
  assert.equal(tablesOf(notTable).tables.length, 0);
  const yes = ['| a | b |', '|---|---|', '| 1 | 2 |'].join('\n');
  assert.equal(tablesOf(yes).tables.length, 1);
  assert.deepEqual(tablesOf(yes).tables[0].header, [' a ', ' b ']);
  // 코드 펜스 안은 표가 아니다 — 그리고 **센다**.
  const fenced = ['```', '| a | b | c |', '```'].join('\n');
  const t = tablesOf(fenced);
  assert.equal(t.tables.length, 0);
  assert.equal(t.fencedLines, 1, '펜스 안 파이프 줄을 안 센다 — 제외는 세고 적는다');
});

test('C5 — 훑는 곳이 **손 목록이 아니다**(디렉터리를 돈다)', () => {
  const files = readdirSync(SPEC_DIR).filter((f) => f.endsWith('.md'));
  assert.ok(files.length >= 15, `감독 장 ${files.length} — 장이 줄었으면 확인해라`);
  assert.ok(DOC_DIRS.length >= 1);
  // 새 장을 더해도 자동으로 훑힌다(목록을 안 적었다는 증거).
  assert.equal(scan([SPEC_DIR]).files, files.length);
});
