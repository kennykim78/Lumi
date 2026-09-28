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
