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

test('베이스라인 — 정규화 4 · 느슨 1 · 미일치 1 · 합 = 앵커총수 · FAIL 0', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { counts, fails } = summarize(ROWS);
  assert.equal(fails.length, 0, fails.join(' / '));
  assert.equal(counts['정규화일치'], 4);
  assert.equal(counts['느슨일치'], 1);
  /* ★3 → 0 (2026-09-08 · `0208` 재임포트): RC14 로 컴프가 세 문구를 따라왔고 앵커를 새 문구로 옮겼다.
   *   0 → 2 → 3 → 0 의 마지막 칸이다 — **줄어야 하는 부채였고 실제로 줄었다.**
   *   ⚠️0 이라고 「이 축이 일을 안 한다」는 뜻이 아니다: 아래 뮤테이션이 앵커 하나를 어긋내면 1 이 된다. */
  /* ★0 → 1 (2026-10-26 · `0366 §21` F1): 제품이 앵커를 바꾸면 이쪽만 는다 — 7b(PE) 가 카피동기화 대기로 등재됐다. */
  assert.equal(counts['미일치'], 1);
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

/** 카피동기화 대기 — **0 이어야 하고, 0 인 이유가 「지웠다」가 아니라 「컴프가 따라왔다」여야 한다.** */
test('카피동기화 대기 1 = 7b 하나 — 그리고 RC14 새 문구 셋이 실제로 컴프에 있다', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  /* ★2026-09-08(`0208` 재임포트) — 0 → 2 → 3 → **0**. RC14 로 컴프가 셋을 다 따라왔다.
   *   ⚠️★**목록을 비우는 것만으로는 이 테스트가 초록이 되면 안 된다** — 그러면 「부채를 지웠다」와
   *     「부채가 닫혔다」가 같은 초록이 된다. 그래서 **새 문구가 컴프 안에 있는지**를 같이 든다.
   * ★2026-10-26(`0366 §21` F1) — 0 → **1**(7b · PE). ★**부채가 스스로 운다**: v1 정본 컴프가 새 문구를
   *   따라오는 날 「옛 문장이 있고 새 문장이 없다」 단언이 빨개져 등재를 지우고 앵커를 옮기게 만든다. */
  assert.deepEqual(ANCHOR_COPY_PENDING.map(([a, t]) => `${a}|${t}`), ['7b|공유하고 나면 여기에 사람이 쌓여요']);
  assert.ok(LIVE.includes('공유하고 나면 여기에 사람이 쌓여요'), '7b: comp still carries the old copy (else drop the pending row and move the anchor)');
  assert.ok(!LIVE.includes('사람을 추가하면 여기에 모여요'), '7b: comp now carries the new copy — drop the pending row and move the anchor');
  for (const [, , why] of ANCHOR_COPY_PENDING) assert.match(why, /컴프.*미동기화|컴프 미동기화/);
  for (const s of ['내 리포트', '오늘 이 사람', '오늘 친구 케미']) {
    assert.ok(LIVE.includes(s), `comp must carry the synced copy: ${s}`);
  }
  /* and the stale copy must be gone from the layer the anchor axis reads.
   * ⚠️★**「파일에서 사라졌다」와 「앵커 층에서 사라졌다」는 다른 축이다** — 첫 판은 파일 전체를 보고
   *   빨개졌다. 실측: `오늘 온도` 가 **둘** 남아 있는데 하나는 HTML 주석(`<!-- 블록 1 · 오늘 온도 -->`)이고
   *   하나는 아트보드 UI 가 아니라 **섹션 설명 배지**("3장 구조 (오늘 온도·타이밍·한 마디…)")다.
   *   RC14 는 화면 문구를 고쳤고 **설명 층은 안 따라왔다** — 그건 앵커 부채가 아니라 별개 사실이라
   *   여기서 **세어 적는다**(예외는 목록으로 적고 개수를 찍는다). */
  const stripComments = (s) => s.replace(/<!--[\s\S]*?-->/g, '');
  const uiLayer = stripComments(LIVE);
  const count = (hay, needle) => hay.split(needle).length - 1;
  for (const s of ['구매한 리포트', '친구와의 케미']) {
    assert.equal(count(LIVE, s), 0, `comp must no longer carry the stale copy anywhere: ${s}`);
  }
  // `오늘 온도`: 0 in artboard UI copy · 1 in a comment · 1 in a section-description badge
  assert.equal(count(LIVE, '오늘 온도'), 2, 'the two registered leftovers, no more');
  assert.equal(count(uiLayer, '오늘 온도'), 1, 'comment stripped -> only the section-description badge is left');
  assert.ok(/3장 구조 \(오늘 온도/.test(uiLayer), 'the surviving one is the section-description badge, not an artboard');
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
