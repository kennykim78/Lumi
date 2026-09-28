/**
 * `0301-tokens-v2-gen` — ★**7i 이어 판(`8c` · incoming)을 7i 로 읽는가**(2026-09-28 · `0309 §9-4 (b)`).
 *
 * ★왜 — designer 는 정본을 못 다시 써서 7i 표의 새 행 넷을 **`incoming/` 의 `8c`** 로 그렸다(`0309 §9-1` 기준 4).
 *   생성기가 정본만 읽으면 그 넷은 **어느 토큰에도 안 간다**. 그리고 r2 판 `8c` 에는 구획 셀이 **0** 이라
 *   `tableOf` 가 격자를 못 찾았다(감독 실측) — 이 시험이 그 두 자리를 잠근다(뮤테이션 대조 포함).
 * ⚠️안 보는 것: `tokens-v2.css` 디스크와 같은가(그건 `--write` 회차 · `0309 §9-4 (c)` 몫이다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { build, tableOf, CONTINUATIONS, withContinuations } from './0301-tokens-v2-gen.mjs';
import { incomingPath } from '../_comp-incoming.mjs';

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
  assert.throws(() => withContinuations(canon, () => stripped), /표 격자를 하나로 못 찾았다/);
  // 대조군 — 원본은 선다.
  assert.ok(withContinuations(canon, () => inc).length > 0);
});

test('T4 ★이어 판 파일이 없으면 던진다 — 정본만으로 조용히 옛 수를 내지 않는다', { skip: MISSING }, () => {
  const canon = readFileSync(CANON, 'utf8');
  assert.throws(() => withContinuations(canon, () => null), /이어 판/);
});
