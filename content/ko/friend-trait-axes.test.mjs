/**
 * `friend.trait` **두 축** — 세로(풀 안 시작어)와 **가로(제목↔본문 자리)** (2026-08-12 · 지시 `0012` 조건 9).
 *
 * ★왜 가로가 따로 필요한가 — `0010` 표본 2셀에서 내가 이렇게 적었다:
 *   *"표본 2개로는 가로 축을 못 봅니다(2셀뿐) → 전량 집필 시 `column-skew` 형태의 가로 검사를 같이 돌립니다."*
 *   **적었으니 결박한다.**
 *
 * `friend.trait` 은 `splitTitleBody()` 가 **첫 줄을 제목으로 승격**한다 → 셀마다 **자리가 둘**이다.
 * `column-skew`(22카드 × 8줄)와 **같은 검사를 다른 격자에** 적용한다 — 10셀 × 2자리.
 *
 * ⚠️ 안 보는 것: 뜻의 중복(사람) · 어미 근사(골든 L3) · 제목 층 어휘(골든 L7) · 렌더 결과.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { startWord, columnSkew } from '../../tools/column-skew.test.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..', '..'));
const MAX_RATIO = 0.30;

function cells() {
  const pack = JSON.parse(readFileSync(join(ROOT, 'content', 'ko', 'scenario.json'), 'utf8'));
  return pack.friend.trait;
}
/** 셀 → [제목, 본문]. `splitTitleBody()` 규약과 같은 경계(첫 줄). */
function grid(list) {
  return list.map((s) => {
    const i = String(s).indexOf('\n');
    return { lines: i > 0 ? [s.slice(0, i), s.slice(i + 1)] : [String(s), ''] };
  });
}

test('세로 — 모든 셀이 제목/본문 두 자리를 갖는다(격자가 성립하는가)', () => {
  const list = cells();
  assert.equal(list.length, 10);
  for (const [i, s] of list.entries()) {
    assert.ok(String(s).includes('\n'), `${i}번 셀에 줄바꿈이 없다 — 제목 승격이 본문까지 먹는다`);
    const [title, body] = String(s).split('\n');
    assert.ok(title.length >= 6 && title.length <= 24, `${i}번 제목 길이 ${title.length}`);
    assert.ok(body.length >= 10, `${i}번 본문이 너무 짧다`);
    assert.ok(!/[.!?]$/.test(title), `${i}번 제목이 종결부호로 끝난다 — 제목 층 규약`);
  }
  console.log(`   대상 N = 셀 ${list.length} × 자리 2`);
});

test('★가로 — 같은 자리끼리 시작어가 몰리지 않는다(≤30%)', () => {
  const rows = columnSkew(grid(cells()), MAX_RATIO);
  const over = rows.filter((r) => r.over);
  assert.deepEqual(over.map((r) => `자리${r.col} "${r.word}" ${r.count}/10`), [],
    '같은 자리에 같은 시작어가 몰리면 카드가 바뀌어도 같은 말로 읽힌다');
  console.log(`   가로 = ${rows.map((r) => `자리${r.col} 최다 "${r.word}" ${r.count}/10`).join(' · ')}`);
});

test('제목 전건이 서로 다르다(완전중복 0)', () => {
  const titles = cells().map((s) => String(s).split('\n')[0]);
  assert.equal(new Set(titles).size, titles.length, '제목 중복');
  const words = titles.map(startWord);
  const top = Object.entries(words.reduce((a, w) => ({ ...a, [w]: (a[w] || 0) + 1 }), {}))
    .sort((a, b) => b[1] - a[1])[0];
  assert.ok(top[1] / titles.length <= MAX_RATIO, `제목 시작어 "${top[0]}" ${top[1]}/10 초과`);
});

test('뮤테이션 — 한 자리의 시작어를 몰면 가로 검사가 잡는다', () => {
  const g = grid(cells()).map((c, i) => ({ lines: c.lines.map((l, j) => (j === 0 && i < 5 ? `함께 ${l}` : l)) }));
  const over = columnSkew(g, MAX_RATIO).filter((r) => r.over);
  assert.ok(over.length >= 1, '5/10 을 같은 시작어로 몰았는데 안 잡히면 무효다');
  assert.equal(over[0].word, '함께');
});
