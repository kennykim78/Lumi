/**
 * 앵커 매칭 강도 · 두 축 차집합 **뮤테이션 잠금** (2026-08-06 신설).
 *
 * 원래 결함을 첫 테스트로(조항) — 오늘 새로 넣은 `태어난 시` 앵커 3건이
 * i18n 의 **다른 키**(`성별·태어난 시 더하기 (선택)`) 안에 우연히 들어 있어 **통과하고 있었다.**
 * 앵커는 "제품에 이 문구가 실재한다"를 증명하는 축인데, 그 축이 부분 문자열 판정 위에 서 있었다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  coverage, summarize, LOOSE_ANCHOR_KNOWN, LOOSE_ANCHOR_MAX, ANCHOR_COPY_PENDING,
  ANCHOR_NORMALIZERS, normalizedMatch, NORMALIZED_EXACT_MAX,
} from './comp-block-coverage.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
let LIVE = '';
try { LIVE = readFileSync(join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html'), 'utf8'); }
catch { /* 스냅샷 부재(CI·타 기계) — 아래 test 들이 보이게 skip 된다 */ }
const LIVE_MISSING = !LIVE;
const ROWS = LIVE_MISSING ? null : coverage(LIVE);

test('베이스라인 — 정규화 4 · 느슨 1 · 미일치 3 · 합 = 앵커총수 · FAIL 0', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { counts, fails } = summarize(ROWS);
  assert.equal(fails.length, 0, fails.join(' / '));
  assert.equal(counts['정규화일치'], 4);
  assert.equal(counts['느슨일치'], 1);
  /* ★2 → 3 (2026-09-07 · `0204`): `report.review.title` 「구매한 리포트」 → 「내 리포트」.
   *   주석에 적힌 대로 **「제품이 앵커를 바꾸면 이쪽만 는다」** — 그래서 늘어난 것이 맞다.
   *   같은 건이 `카피동기화대기` 에도 잡힌다(두 축은 정의가 달라 **합치지 않는다**). */
  assert.equal(counts['미일치'], 3);
  // 네 버킷은 서로소이고 합이 모집단이다(합이 안 맞으면 분류가 틀린 것).
  assert.equal(counts['정확일치'] + counts['정규화일치'] + counts['느슨일치'] + counts['미일치'], counts['앵커총수']);
  assert.equal(LOOSE_ANCHOR_KNOWN.length, LOOSE_ANCHOR_MAX);
});

/**
 * ★ 정규화 규칙별 뮤테이션 — 규칙 하나를 끄면 **그 건이 느슨으로 떨어져야** 한다.
 * 규칙이 아무것도 안 하고 있으면 여기서 드러난다.
 */
const NORM_CASES = [
  ['slot', '관계 리포트 보기', []],
  ['line', '오늘은 먼저', []],
  ['ellipsis', '불러오는 중', []],
  ['join', '먼저,', ['당신을 알려주세요']],
];
for (const [rule, anchor, neighbors] of NORM_CASES) {
  test(`정규화 ${rule} — 켜면 일치 · 끄면 미일치(뮤테이션)`, { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
    assert.equal(normalizedMatch(anchor, neighbors), rule);
    const off = ANCHOR_NORMALIZERS.map(([k]) => k).filter((k) => k !== rule);
    assert.equal(normalizedMatch(anchor, neighbors, off), null, `${rule} 를 꺼도 통과한다 — 다른 규칙이 대신 잡고 있다`);
  });
}

/**
 * ★★ **버린 규칙의 기록 — 되돌리지 마라.**
 *
 * `join` 은 **`prefix` 규칙을 대체한 것**이다. `prefix`("값의 접두이고 다음 문자가 공백")는
 * 더 간단하고 `4b 먼저,` 를 구제한다 — 그래서 다음에 누가 "이게 더 간단하다"며 되돌리려 할 것이다.
 * **측정하고 버렸다: `prefix` 는 진짜 부채인 `1e 리포트` 도 같이 통과시킨다**(부채 세탁).
 * `join` 은 컴프 문맥(인접 노드)을 써서 둘을 가른다.
 *
 * 이 테스트가 **②방향 잠금**이다 — 구제 대상이 구제되는가(위 NORM_CASES)뿐 아니라
 * **비대상이 구제되지 않는가**까지 봐야 과잉 규칙을 잡는다. 한 방향만 잠그면 못 잡는다.
 */
test('join 은 1e 를 구제하지 않는다 — 부채 세탁 금지', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  assert.equal(normalizedMatch('먼저,', ['당신을 알려주세요']), 'join');
  assert.equal(normalizedMatch('리포트', ['공유']), null);
});

/** 느슨 매칭이 **등재된 다섯 건과 같은 집합**인가 — 개수만 보면 구성 변화를 놓친다. */
test('느슨 집합 = 등재 집합 (개수 아닌 집합 비교)', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const loose = ROWS.filter((r) => r.verdict === '_MATCH' && r.sample === 'loose')
    .map((r) => `${r.art}|${r.anchor}`).sort();
  const known = LOOSE_ANCHOR_KNOWN.map(([a, t]) => `${a}|${t}`).sort();
  assert.deepEqual([...new Set(loose)], known);
});

/** M — 미등재 느슨 매칭이 생기면 FAIL. 상한 서랍이 조용히 커지는 것을 막는다. */
test('M 미등재 느슨 매칭 → FAIL', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const mutated = [...ROWS, { art: '9z', anchor: '가짜', owner: 'bind', verdict: '_MATCH', sample: 'loose' }];
  const { fails } = summarize(mutated);
  assert.equal(fails.filter((f) => f.includes('느슨 매칭 미등재')).length, 1, fails.join(' / '));
});

/**
 * ★ 두 축은 **지금 같은 집합**이지만 정의가 다르다. 갈리는 순간을 방향과 함께 낸다.
 * 합치면 안 된다 — 같은 것을 쓰는 두 검사는 하나의 검사다.
 */
test('축 차집합 — 지금은 0/0, 갈리면 방향이 나온다', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { axisDelta } = summarize(ROWS);
  assert.deepEqual(axisDelta, { onlyNone: [], onlyPend: [] });

  // 제품이 앵커를 바꾼 형태 → 미일치만 는다
  const m1 = [...ROWS, { art: '9z', anchor: '새문구', owner: 'bind', verdict: '_MATCH', sample: 'none' }];
  assert.deepEqual(summarize(m1).axisDelta.onlyNone, ['9z|새문구']);
  assert.deepEqual(summarize(m1).axisDelta.onlyPend, []);
});

/** 카피동기화 대기는 전부 **"컴프가 제품을 안 따라옴"** 부류다(성격 판정). */
test('카피동기화 대기 3건의 성격 — 6f · 6h · 8c', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  /* ★2026-09-07(`0204`) — **세 번째가 들어왔다**: `report.review.title` 「구매한 리포트」 → 「내 리포트」
   *   (과금 해제 뒤 그 문구가 거짓말이 됐다). 셋 다 **제품이 먼저 옳아지고 컴프가 뒤에 있는** 형태다.
   *   ⚠️이 목록은 **줄어야 하는 부채**다 — 컴프가 동기화되면 지운다. */
  assert.deepEqual(ANCHOR_COPY_PENDING.map(([a]) => a).sort(), ['6f', '6h', '8c']);
  for (const [, , why] of ANCHOR_COPY_PENDING) assert.match(why, /컴프.*미동기화|컴프 미동기화/);
});

/**
 * ★ 통과 축에도 뚜껑 — `join` 이 "컴프가 **더 쪼개는**" 방향의 어긋남을 흡수하므로,
 * 그 방향은 `ANCHOR-STALE` 로 안 터진다. 5건째는 보고 대상이어야 한다.
 */
test('M 정규화-정확이 상한을 넘으면 FAIL', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const extra = Array.from({ length: NORMALIZED_EXACT_MAX + 1 }, (_, i) => ({
    art: '9z', anchor: `가짜${i}`, owner: 'bind', verdict: '_MATCH', sample: 'norm',
  }));
  const { fails } = summarize([...ROWS, ...extra]);
  assert.equal(fails.filter((f) => f.includes('정규화-정확')).length, 1, fails.join(' / '));
});
