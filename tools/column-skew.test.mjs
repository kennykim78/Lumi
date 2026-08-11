/**
 * **열 축 시작어 편중** — 세로(카드 안) 검사를 **90도 돌려** 같은 자리끼리 본다 (2026-08-11 신설).
 *
 * ★왜 — 골든 L2 는 **한 카드 안** 시작어 편중(30%)을 본다. 그런데 `ritual.json` 은
 *   `22종 × 8` 격자라 **같은 열끼리**도 읽힌다(매일 이 자리를 보는 사람의 시점).
 *   실측(2026-08-11): 세로는 **깨끗한데**(30% 초과 0 · 완전중복 0) 가로는
 *   `열2 「먼저」 5/22 = 23%` · `열5 「남의」 4/22` · `열7 「밤에」 4/22` 였다.
 *   원인은 문장이 아니라 **배치** — 영역을 카드마다 같은 자리에 뒀다.
 *
 * ★**12셀을 고친 것은 증상이고, 이 검사가 원인이다.** 배치가 그대로면 카드를 추가하거나
 *   영역을 늘릴 때 같은 일이 난다. 섞는 것보다 검사가 낫다 — **검사는 형태를 안 가린다.**
 *
 * > 「여러 검사가 같은 파서를 공유하면 하나의 검사다」의 **역** —
 * > **같은 검사를 다른 축에 적용하면 새 검사다.**
 *
 * ⚠️ 안 보는 것: 어미·문형 근사(골든 L3 소관) · 뜻의 중복(사람) · 카드 수가 적을 때의 통계 무의미
 *   (`minPoolForRatio` 선례에 맞춰 **12종 미만이면 판정하지 않는다** — 그 사실을 단언 메시지에 적는다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const MAX_RATIO = 0.30;   // 골든 L2 와 같은 임계(같은 검사·다른 축)
const MIN_CARDS = 12;

/** 시작어 정규화 — 골든 `startWord` 와 같은 규약(첫 어절 · 뒤 조사 제거). */
export function startWord(s) {
  const first = String(s).replace(/[^가-힣A-Za-z0-9 ]/g, ' ').trim().split(/\s+/)[0] || '';
  return first.replace(/(은|는|이|가|도|만|을|를|에|의|과|와|에서|으로|로)$/, '') || first;
}

export function columnSkew(cards, maxRatio = MAX_RATIO) {
  const n = cards.length;
  const cols = cards[0].lines.length;
  const rows = [];
  for (let i = 0; i < cols; i += 1) {
    const h = {};
    for (const c of cards) { const w = startWord(c.lines[i]); h[w] = (h[w] || 0) + 1; }
    const [word, count] = Object.entries(h).sort((a, b) => b[1] - a[1])[0];
    rows.push({ col: i + 1, word, count, ratio: count / n, over: count / n > maxRatio });
  }
  return rows;
}

test('열 축 시작어 편중 ≤30% — 세로 검사를 90도 돌린 축', () => {
  const pack = JSON.parse(readFileSync(join(ROOT, 'content', 'ko', 'ritual.json'), 'utf8'));
  const cards = pack.cards;
  assert.ok(cards.length >= MIN_CARDS,
    `카드 ${cards.length} — ${MIN_CARDS} 미만이면 비율 판정이 무의미하다(골든 minPoolForRatio 선례)`);
  assert.ok(cards.every((c) => c.lines.length === cards[0].lines.length), '열 길이가 균일해야 축이 성립한다');
  const rows = columnSkew(cards);
  assert.equal(rows.length, cards[0].lines.length, `대상 N — 열 ${rows.length}개를 전부 봤다`);
  const over = rows.filter((r) => r.over);
  assert.deepEqual(over.map((r) => `열${r.col} "${r.word}" ${r.count}/${cards.length}`), [],
    '같은 자리에 같은 시작어가 몰리면 매일 그 자리를 보는 사람에게 카드가 바뀌어도 같은 말로 읽힌다');
});

test('뮤테이션 — 한 열의 시작어를 몰면 잡힌다(검사가 살아 있다는 증명)', () => {
  const pack = JSON.parse(readFileSync(join(ROOT, 'content', 'ko', 'ritual.json'), 'utf8'));
  const cards = pack.cards.map((c, i) => ({ ...c, lines: c.lines.map((l, j) => (j === 0 && i < 10 ? `먼저 ${l}` : l)) }));
  const over = columnSkew(cards).filter((r) => r.over);
  assert.ok(over.length >= 1, '10/22 를 같은 시작어로 몰았는데 안 잡히면 이 검사는 무효다');
  assert.equal(over[0].word, '먼저');
});
