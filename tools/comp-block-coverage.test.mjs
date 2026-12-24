/**
 * 앵커 매칭 강도 · 두 축 차집합 **뮤테이션 잠금** (2026-08-06 신설).
 *
 * 원래 결함을 첫 테스트로(조항) — 오늘 새로 넣은 `태어난 시` 앵커 3건이
 * i18n 의 **다른 키**(`성별·태어난 시 더하기 (선택)`) 안에 우연히 들어 있어 **통과하고 있었다.**
 * 앵커는 "제품에 이 문구가 실재한다"를 증명하는 축인데, 그 축이 부분 문자열 판정 위에 서 있었다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  coverage, summarize, LOOSE_ANCHOR_KNOWN, LOOSE_ANCHOR_MAX, ANCHOR_COPY_PENDING,
  ANCHOR_NORMALIZERS, normalizedMatch, NORMALIZED_EXACT_MAX,
  parseCorrectionTable, loadCorrections, CORRECTION_DIR, __withSources, stripJsComments, COPY_0451_ANCHORS, COPY_0481_ANCHORS, COPY_1213_ANCHORS,
} from './comp-block-coverage.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
let LIVE = '';
try { LIVE = readFileSync(join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html'), 'utf8'); }
catch { /* 스냅샷 부재(CI·타 기계) — 아래 test 들이 보이게 skip 된다 */ }
const LIVE_MISSING = !LIVE;
const ROWS = LIVE_MISSING ? null : coverage(LIVE);

test('B4: 구 스타일 대조 제외 후에도 로스터 제목/호스트의 렌더 소스는 검사한다', { skip: LIVE_MISSING }, () => {
  for (const anchor of ['지금 모인 사람', '호스트']) {
    assert.ok(ROWS.some(r => r.art === '6b' && r.anchor === anchor && r.owner === 'bind' && r.verdict === 'OK'));
  }
  // The host badge is drawn by seatRow since mock-group 167/168.
  const rows = __withSources({ 'web/screens/join-waiting.js': '' }, () => coverage(LIVE));
  assert.ok(rows.some(r => r.art === '6b' && r.anchor === '호스트' && r.verdict === 'DECLARED-NOT-RENDERED'));
});

test('베이스라인 — 정규화 3 · 느슨 1 · 미일치 39 · 합 = 앵커총수 · FAIL 0', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { counts, fails } = summarize(ROWS);
  assert.equal(fails.length, 0, fails.join(' / '));
  assert.equal(counts['정규화일치'], 3); // 0451③: 4b 「먼저,」 join 상대 문장이 바뀌어 4 → 3
  assert.equal(counts['느슨일치'], 1);
  /* ★3 → 0 (2026-09-08 · `0208` 재임포트): RC14 로 컴프가 세 문구를 따라왔고 앵커를 새 문구로 옮겼다.
   *   0 → 2 → 3 → 0 의 마지막 칸이다 — **줄어야 하는 부채였고 실제로 줄었다.**
   *   ⚠️0 이라고 「이 축이 일을 안 한다」는 뜻이 아니다: 아래 뮤테이션이 앵커 하나를 어긋내면 1 이 된다. */
  /* ★0 → 1 (2026-10-26 · `0366 §21` F1): 제품이 앵커를 바꾸면 이쪽만 는다 — 7b(PE) 가 카피동기화 대기로 등재됐다. */
  /* ★1 → 2 (2026-11-15 · DS-2b1 ⑤): 4e 「매운맛 카드 끄기」(제품이 「매운맛 카드 보기」 로 선행 · 감독 수락) 가 카피동기화 대기로 등재됐다 — 7b 와 같은 부류. */
  /* ★2 → 6 (2026-11-23 · RC38-UX 글자 표): 제품이 교정 표를 따라 넷을 바꿨다(5a·4b 「부를 이름」 · 8a 「이 방에서 부를 이름」 ·
   *   7c 「…열려요」 → 「…열려요 · 생일을 넣은 사람만…」) — 넷 다 표가 인정한다(_COPYACCEPTED). 7c 는 신 문장이 옛 문장을 품어
   *   부분 문자열로는 「있다」지만 인정 앵커는 느슨으로 세지 않는다(아래 m-loose). */
  // 6 → 39 (2026-12-02 · 0451③): 확정 문구가 컴프보다 먼저 바뀐 앵커 33 줄(COPY_0451_ANCHORS)이 더해졌다.
  // 39 → 63 (2026-12-14 · 0481): 「케미」 낱말 정리가 컴프보다 먼저 나간 앵커 24 줄(COPY_0481_ANCHORS).
  // 63 → 68 (2026-12-16 · design_1213 시안 4건): 제품이 컴프보다 먼저 바꾼 앵커 5 줄(COPY_1213_ANCHORS).
  // 68 → 69 (2026-12-19 · job 131): the 6g device notice became two plain sentences before the comp.
  // 69 → 70 (2026-12-23 · 173b9756): 5b 「합류 완료!」 became 「모임에 들어왔어요!」 (approved mock-group 167/168).
  assert.equal(counts['미일치'], 70);
  // 네 버킷은 서로소이고 합이 모집단이다(합이 안 맞으면 분류가 틀린 것).
  assert.equal(counts['정확일치'] + counts['정규화일치'] + counts['느슨일치'] + counts['미일치'], counts['앵커총수']);
  assert.equal(LOOSE_ANCHOR_KNOWN.length, LOOSE_ANCHOR_MAX);
});

/** 의도적 차이(총괄 2026-11-25) — 둘은 확인 강도에 안 세고 따로 센다 · 컴프에서 그 글자가 사라지면 등재가 낡았다고 운다. */
test('의도적 차이 2 — 「구현됨」에 안 세고, 컴프 글자가 사라지면 FAIL', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { counts } = summarize(ROWS);
  assert.equal(counts['의도차이'], 2);
  for (const key of ['5a|참여 코드', '1e|리포트']) {
    assert.equal(ROWS.filter((r) => r.verdict === '_HOW' && `${r.art}|${r.anchor}` === key).length, 0, `${key} 가 구현으로 세어졌다`);
  }
  const needle = 'margin-left:auto;">수정</span>';
  assert.ok(LIVE.includes(needle), '뮤턴트 치환 대상이 없다');
  const { fails } = summarize(coverage(LIVE.split(needle).join('margin-left:auto;">고치기</span>')));
  assert.ok(fails.some((f) => f.startsWith('5a 의도적 차이 등재가 낡았다')), fails.join(' / ') || '(FAIL 0)');
});

/**
 * ★ 정규화 규칙별 뮤테이션 — 규칙 하나를 끄면 **그 건이 느슨으로 떨어져야** 한다.
 * 규칙이 아무것도 안 하고 있으면 여기서 드러난다.
 */
const NORM_CASES = [
  ['slot', '관계 리포트 보기', []],
  ['line', '오늘은 먼저', []],
  ['ellipsis', '불러오는 중', []],
  ['join', '내', ['생일을 입력해요']], // = onboarding.title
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
  assert.equal(normalizedMatch('내', ['생일을 입력해요']), 'join');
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
test('카피동기화 대기 0 — 7b 는 교정 표가 인정한다 — 그리고 RC14 새 문구 셋이 실제로 컴프에 있다', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  /* ★2026-09-08(`0208` 재임포트) — 0 → 2 → 3 → **0**. RC14 로 컴프가 셋을 다 따라왔다.
   *   ⚠️★**목록을 비우는 것만으로는 이 테스트가 초록이 되면 안 된다** — 그러면 「부채를 지웠다」와
   *     「부채가 닫혔다」가 같은 초록이 된다. 그래서 **새 문구가 컴프 안에 있는지**를 같이 든다.
   * ★2026-10-26(`0366 §21` F1) — 0 → **1**(7b · PE). ★**부채가 스스로 운다**: v1 정본 컴프가 새 문구를
   *   따라오는 날 「옛 문장이 있고 새 문장이 없다」 단언이 빨개져 등재를 지우고 앵커를 옮기게 만든다. */
  /* ★2026-10-31(`0383` 행 CB · (167)) — 1 → **0**, 이유는 「컴프가 따라왔다」가 아니라 「수락된 교정 표가 인정한다」.
   *   서랍이 비었다는 사실만으로는 초록이 못 되도록 아래 둘을 같이 든다: ① 컴프는 **여전히 옛 문장**이다(표가 일을 하고 있다는 증거)
   *   ② 7b 가 `_COPYACCEPTED` 로 **표에서** 인정됐다(표 파일·신 문장까지). 컴프가 따라오는 날 ① 이 빨개져 표 인정을 걷게 한다. */
  /* ★2026-11-15(DS-2b1 ⑤) — 0 → **1**(4e 「매운맛 카드 끄기」 → 「매운맛 카드 보기」 · 제품 선행). ★**부채가 스스로 운다**: v1 정본 컴프가 새 문구를 따라오는 날
   *   「옛 문장이 있고 새 문장이 없다」 단언이 빨개져 등재를 지우고 앵커를 옮기게 만든다(서랍이 1 이라는 사실만으로는 초록이 못 된다). */
  assert.deepEqual(ANCHOR_COPY_PENDING, [['4e', '매운맛 카드 끄기']]);
  assert.ok(LIVE.includes('매운맛 카드 끄기'), '4e: comp still carries the old label (else the pending entry is moot — move the anchor)');
  assert.ok(!LIVE.includes('매운맛 카드 보기'), '4e: comp now carries the new label — move the anchor to the new sentence and drop the pending entry');
  assert.ok(LIVE.includes('공유하고 나면 여기에 사람이 쌓여요'), '7b: comp still carries the old copy (else the correction-table acceptance is moot — move the anchor)');
  assert.ok(!LIVE.includes('사람을 추가하면 여기에 모여요'), '7b: comp now carries the new copy — move the anchor to the new sentence');
  const acc = ROWS.filter((r) => r.verdict === '_COPYACCEPTED' && !/^(0451③|0481|1213)/.test(r.sample));
  /* ★2026-11-23(RC38-UX 글자 표) — 1 → 5. 같은 두 단언을 새 넷에도 든다: 컴프는 **여전히 옛 문장**이고 새 문장은 없다(8a · 7c).
   *   5a·4b 의 새 문장 「부르는 이름」 은 컴프에 이미 1 곳 있다(v2 판 글자) — 그래서 그 둘은 「옛 문장이 있다」만 든다. */
  assert.deepEqual(acc.map((r) => `${r.art}|${r.anchor}|${r.sample}`), [
    '7b|공유하고 나면 여기에 사람이 쌓여요|RC28-R-copy.dc.html → "사람을 추가하면 여기에 모여요"',
    '7c|한 명 더 저장하면 매일 케미 순위가 열려요|RC38-UX-copy.dc.html → "한 명 더 저장하면 매일 궁합 순위가 열려요. 생일을 넣은 사람만 순위에 들어가요."', // 0481: 신 문장의 「케미」 → 「궁합」 · job 127: plain sentences
    '5a|부를 이름|RC38-UX-copy.dc.html → "부르는 이름"',
    '8a|이 방에서 부를 이름|RC38-UX-copy.dc.html → "이 방에서 부르는 이름"',
    '4b|부를 이름|RC38-UX-copy.dc.html → "부르는 이름"',
  ]);
  assert.ok(LIVE.includes('부를 이름'), '5a/4b: comp still carries the old label');
  assert.ok(LIVE.includes('이 방에서 부를 이름') && !LIVE.includes('이 방에서 부르는 이름'), '8a: comp caught up — move the anchor');
  assert.ok(!LIVE.includes('생일을 넣은 사람만 순위에 들어가요'), '7c: comp caught up — move the anchor');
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

test('0451③ 대응표 — 줄마다 소비되고, 컴프는 아직 옛 문장이다', { skip: LIVE_MISSING && '컴프 스냅샷 부재 — 검사 불가' }, () => {
  const used = ROWS.filter((r) => r.verdict === '_COPYACCEPTED' && r.sample.startsWith('0451③'));
  assert.deepEqual(used.map((r) => `${r.art}|${r.anchor}`).sort(), COPY_0451_ANCHORS.map(([art, old]) => `${art}|${old}`).sort());
  const text = LIVE.replace(/<[^>]*>/g, ' ');
  for (const [art, old] of COPY_0451_ANCHORS) assert.ok(text.includes(old), `${art} 컴프에 옛 문장이 없다 — 따라왔으면 줄을 지우고 앵커를 옮겨라: ${old}`);
});

test('0481 대응표 — 줄마다 소비되고, 컴프는 아직 옛 문장이다', { skip: LIVE_MISSING && '컴프 스냅샷 부재 — 검사 불가' }, () => {
  const used = ROWS.filter((r) => r.verdict === '_COPYACCEPTED' && r.sample.startsWith('0481'));
  assert.deepEqual(used.map((r) => `${r.art}|${r.anchor}`).sort(), COPY_0481_ANCHORS.map(([art, old]) => `${art}|${old}`).sort());
  const text = LIVE.replace(/<[^>]*>/g, ' ');
  for (const [art, old, neu] of COPY_0481_ANCHORS) {
    assert.ok(text.includes(old), `${art} 컴프에 옛 문장이 없다 — 따라왔으면 줄을 지우고 앵커를 옮겨라: ${old}`);
    assert.ok(!neu.includes('케미'), neu);
  }
});

test('1213 대응표 — 줄마다 소비되고, 컴프는 아직 옛 문장이다', { skip: LIVE_MISSING && '컴프 스냅샷 부재 — 검사 불가' }, () => {
  const used = ROWS.filter((r) => r.verdict === '_COPYACCEPTED' && r.sample.startsWith('1213'));
  assert.deepEqual(used.map((r) => `${r.art}|${r.anchor}`).sort(), COPY_1213_ANCHORS.map(([art, old]) => `${art}|${old}`).sort());
  const text = LIVE.replace(/<[^>]*>/g, ' ');
  for (const [art, old, neu] of COPY_1213_ANCHORS) {
    assert.ok(text.includes(old), `${art} 컴프에 옛 문장이 없다 — 따라왔으면 줄을 지우고 앵커를 옮겨라: ${old}`);
    assert.ok(!neu.includes('케미'), neu);
  }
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

/**
 * ★★ 교정 표 읽기 (`0383` 행 CB · (167)) — 문자열을 구조로 해석하는 코드라 CLAUDE.md 규율 1~4 를 같은 커밋에 넣는다.
 *
 *  · 절대수: 표 파일 7 · 줄 50 · 아트보드 키 줄 10 · 인정 1 · 비소비 49 (파일 꼴: 행 표 5 · 신만 1 · 표지 없음 1).
 *  · 뮤테이션은 **실제 RC28-R 표 바이트**에서 문자열 하나를 바꿔 만든다 — 바꾼 곳이 정확히 1 곳인지 먼저 단언한다
 *    (치환이 0 곳이면 뮤턴트가 원본과 같아 「안 울린다」가 조용히 초록이 된다 · mutation-harness-silent-noop).
 *  · 양성 대조(원본)가 먼저 초록이어야 뮤턴트의 빨강이 뜻을 가진다.
 *  · ★이 시험이 **못 보는 것**: 구 칸이 선언 앵커 문장이 아닌 비소비 49 줄(걸음·슬롯 설명 등)은 읽지 않는다 —
 *    「표에 있는데 앵커가 아니다」는 오류가 아니라 세어 적는 대상이다. 초록을 「표 전 줄이 제품에 반영됐다」로 읽지 마라.
 */
const SKIP_TBL = { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' };
const RC28 = LIVE_MISSING ? '' : readFileSync(join(CORRECTION_DIR, 'RC28-R-copy.dc.html'), 'utf8');
const OLD7B = '<div class="c" data-old="1">공유하고 나면 여기에 사람이 쌓여요</div>';
const NEW7B = '<div class="c" data-new="1">사람을 추가하면 여기에 모여요</div>';
/** html 에서 needle 을 정확히 한 곳 바꾼다 — 0 곳이면 던진다(조용한 무작동 금지). */
const mutate = (html, needle, repl) => {
  assert.equal(html.split(needle).length - 1, 1, `뮤턴트 치환 대상이 정확히 1 곳이 아니다: ${needle}`);
  const out = html.replace(needle, repl);
  assert.notEqual(out, html);
  return out;
};
const withRC28 = (html) => loadCorrections().map((t) => (t.file === 'RC28-R-copy.dc.html' ? parseCorrectionTable(t.file, html) : t));
const failsFor = (tables) => summarize(coverage(LIVE, tables)).fails;

/* ★2026-11-23 R-38a-2: RC38-UX-copy 등재로 파일 7→8 · 행 표 5→6 · 줄 50→74(r3 = +24 · 판마다 한 줄 · new-key 3 줄은 줄 아님) ·
 *   아트보드 키 10→19(+9 = ART_MIRROR 키 줄: 5a(v1) · 8b · 8d · 4b · 8a · 7c · 1d · 6b · 8e — 정의대로 다시 셈 · v2 줄 「5a 자리 이름」 은 키 밖) · 인정 1 그대로 · 비소비 49→73(+24 · 새 줄은 구 칸이 앵커 문장이 아니거나 v1 자가 안 읽는 v2 판). */
/* ★2026-11-23(RC38-UX 글자 표 구현) — 인정 1 → 5 · 비소비 73 → 69(+4 = 7c · 5a · 8a · 4b 줄이 이제 소비된다 · 제품이 신 문장을 들였다). */
test('교정 표 읽기 절대수 — 파일 8 · 줄 74 · 키 19 · 인정 5 · 비소비 69', SKIP_TBL, () => {
  const { corrections: c } = summarize(ROWS);
  const from0451 = new Set([...COPY_0451_ANCHORS, ...COPY_0481_ANCHORS, ...COPY_1213_ANCHORS].map(([art, old]) => `${art}|${old}`));
  assert.deepEqual(
    { files: c.files, kinds: c.byKind, rows: c.rows, keyRows: c.keyRows, accepted: c.accepted, unconsumed: c.unconsumed, keys: c.acceptedKeys.filter((k) => !from0451.has(k)) },
    { files: 8, kinds: { rows: 6, 'new-only': 1, 'no-table': 1 }, rows: 74, keyRows: 19, accepted: 5, unconsumed: 69,
      keys: ['7b|공유하고 나면 여기에 사람이 쌓여요', '7c|한 명 더 저장하면 매일 케미 순위가 열려요', '5a|부를 이름', '8a|이 방에서 부를 이름', '4b|부를 이름'] },
  );
});

/**
 * ★2026-11-23(RC38-UX 글자 표) — 인정 앵커의 두 축 뮤테이션 잠금. 표 바이트가 아니라 **읽은 행 객체**를 바꾼다(파서는 위 시험들이 잠근다).
 *   · m-render: 인정 앵커의 렌더 확인은 **신 문장**으로 한다 — 5a 신 문장을 join-form.js 가 안 그리는 i18n 문장으로 바꾸면 5a 가 빨개진다.
 *     (고치기 전 자는 옛 문장으로 렌더를 봐서 원본 표에서 5a·8a 가 DECLARED-NOT-RENDERED 였다 — 그 빨강이 이 시험의 「전」이다.)
 *   · m-loose: 인정이 느슨을 덮는 근거가 **표**인지 — 7c 줄을 표에서 빼면 7c 가 「느슨 매칭 미등재」로 돌아온다.
 *   ★(qa M12 로 정정) 첫 판은 「4b 는 간접 판정이라 못 잠근다」고 적었는데 틀렸다 — 실제 길은 ① onboarding.js 주석 글자 ② app.js 의
 *     같은 값 다른 키 + 인자 밖 호출 = 'unverifiable' 를 렌더로 센 것이었다. 둘 다 닫고 아래 m-comment 로 잠갔다.
 */
const RC38UX = 'RC38-UX-copy.dc.html';
const editRC38 = (fn) => loadCorrections().map((t) => (t.file === RC38UX ? { ...t, rows: fn(t.rows.map((r) => ({ ...r }))) } : t));

test('m-render — 5a 인정 앵커의 신 문장을 소스가 안 그리는 문장으로 바꾸면 DECLARED-NOT-RENDERED', SKIP_TBL, () => {
  let n = 0;
  const bad = editRC38((rows) => rows.map((r) => (r.art === '5a' && r.old === '부를 이름' ? (n += 1, { ...r, neu: '사람을 추가하면 여기에 모여요' }) : r)));
  assert.equal(n, 1, '뮤턴트 치환 대상이 정확히 1 줄이 아니다');
  const fails = failsFor(bad);
  assert.deepEqual(fails, ['5a "부를 이름" — bind 선언인데 그 소스에 없다']);
});

test('m-loose — 7c 줄을 표에서 빼면 7c 가 다시 빨개진다(인정의 근거 = 표)', SKIP_TBL, () => {
  let n = 0;
  const bad = editRC38((rows) => rows.filter((r) => (r.art === '7c' && r.old === '한 명 더 저장하면 매일 케미 순위가 열려요' ? (n += 1, false) : true)));
  assert.equal(n, 1, '뮤턴트 제거 대상이 정확히 1 줄이 아니다');
  const fails = failsFor(bad);
  // 0481: 옛 문장은 제품에서 아예 사라졌다(「케미」 → 「궁합」) — 표를 빼면 느슨이 아니라 「i18n 에 없다」로 돌아온다.
  assert.deepEqual(fails, [
    '7c 앵커 "한 명 더 저장하면 매일 케미 순위가 열려요" — i18n 에 없다(컴프 목업만 있는 문구는 앵커 금지)',
    '7c "한 명 더 저장하면 매일 케미 순위가 열려요" — bind 선언인데 그 소스에 없다',
  ]);
});

/**
 * ★2026-11-23(qa M12) — 4b 구멍 잠금. onboarding.js 머리 **주석**에 신 문장 「부르는 이름」 글자가 있어서
 *   `t('onboarding.nameRow')` 를 다른 키로 바꿔도 렌더 확인이 주석 글자로 통과했다(고치기 전 이 시험 = 빨강).
 *   → 렌더 확인은 주석을 뺀 소스로 본다. 뮤턴트는 실제 onboarding.js 바이트에서 두 곳을 바꾼다(정확히 2 곳 단언).
 *   양성 대조: 원본 소스에서 4b 는 FAIL 0(위 베이스라인 · 아래 첫 단언).
 */
const ONB = 'web/screens/onboarding.js';
test('m-comment — onboarding.js 의 t(\'onboarding.nameRow\') 를 다른 키로 바꾸면 4b 가 DECLARED-NOT-RENDERED (주석 글자로 통과 금지)', SKIP_TBL, () => {
  assert.equal(summarize(ROWS).fails.length, 0, '양성 대조가 먼저 초록이어야 한다');
  const src = readFileSync(join(ROOT, ONB), 'utf8');
  const needle = "t('onboarding.nameRow')";
  assert.equal(src.split(needle).length - 1, 2, '뮤턴트 치환 대상이 정확히 2 곳이 아니다');
  const bad = src.split(needle).join("t('onboarding.hourRow')");
  const fails = __withSources({ [ONB]: bad }, () => summarize(coverage(LIVE)).fails);
  assert.ok(fails.includes('4b "부를 이름" — bind 선언인데 그 소스에 없다'), fails.join(' / ') || '(FAIL 0 — 주석 글자로 통과했다)');
});

/** stripJsComments — 문자열을 구조로 해석하는 새 코드라 규율 1~4: 형태별 단언 · 모르면 던짐 · 전수 절대수. */
test('stripJsComments — 주석만 뺀다(문자열 · 템플릿 ${} · 정규식 안의 // /* 는 남긴다) · 안 닫히면 던진다', () => {
  const s = [
    "const a = 'x // y'; // 줄 주석 부르는 이름",
    '/* 블록\n주석 */ const b = "/* 아님 */";',
    'const c = `t ${f(/* 안 */ 1)} // 남는다`;',
    'const d = /https?:\\/\\/[^/]*/g; const e = x / 2; // 끝',
  ].join('\n');
  const out = stripJsComments(s);
  assert.equal(out, [
    "const a = 'x // y'; ",
    '\n const b = "/* 아님 */";',
    'const c = `t ${f( 1)} // 남는다`;',
    'const d = /https?:\\/\\/[^/]*/g; const e = x / 2; ',
  ].join('\n'));
  assert.ok(!out.includes('부르는 이름'));
  assert.equal(out.split('\n').length, s.split('\n').length, '줄 수 보존');
  for (const bad of ['/* 안 닫힘', "const a = 'x", 'const t = `a ${b', 'const r = (/ab']) assert.throws(() => stripJsComments(bad), /stripJsComments/);
});

test('stripJsComments 전수 — web/ JS 소스 전부가 던지지 않고 줄 수를 지킨다(절대수)', () => {
  const files = ['web/app.js', 'web/join.js', 'web/boardView.js',
    ...['screens', 'ui'].flatMap((d) => readdirSync(join(ROOT, 'web', d)).filter((f) => f.endsWith('.js') && !f.includes('.static.') && !f.includes('.test.')).map((f) => `web/${d}/${f}`))];
  let ok = 0;
  for (const f of files) {
    const raw = readFileSync(join(ROOT, f), 'utf8');
    const out = stripJsComments(raw, f);
    assert.equal(out.split('\n').length, raw.split('\n').length, f);
    ok += 1;
  }
  assert.equal(ok, files.length);
  assert.ok(files.length >= 50, `대상 ${files.length} — 너무 적다(목록이 비었나)`);
  console.log(`stripJsComments 전수 ${ok}/${files.length}`);
});

test('양성 대조 — 원본 표에서 7b 는 FAIL 0 으로 인정된다', SKIP_TBL, () => {
  assert.equal(failsFor(withRC28(RC28)).length, 0);
});

test('m-dropcol — 7b 줄의 「신」 칸을 지우면 던진다(조용한 0 줄 금지)', SKIP_TBL, () => {
  const bad = mutate(RC28, NEW7B, '');
  assert.throws(() => parseCorrectionTable('RC28-R-copy.dc.html', bad), /구 칸 2 ≠ 신 칸 1|신 칸 0/);
});

test('m-dropcol(구) — 7b 줄의 「구」 칸을 지워도 던진다', SKIP_TBL, () => {
  const bad = mutate(RC28, OLD7B, '');
  assert.throws(() => parseCorrectionTable('RC28-R-copy.dc.html', bad), /구 칸 1 ≠ 신 칸 2|구 칸 0/);
});

test('m-wrongart — 7b 줄의 아트보드를 7c 로 바꾸면 7b 앵커가 빨개진다', SKIP_TBL, () => {
  const bad = mutate(RC28, '<div data-artboard="7b"', '<div data-artboard="7c"');
  const fails = failsFor(withRC28(bad));
  assert.ok(fails.some((f) => f.startsWith('7b ') && f.includes('공유하고 나면')), fails.join(' / '));
});

test('m-extra — 표에 없는 구 문장(표의 구 칸이 앵커와 다름)이면 7b 가 빨개진다 · 표 수락은 조용히 0 이 아니다', SKIP_TBL, () => {
  const bad = mutate(RC28, OLD7B, '<div class="c" data-old="1">표에 없는 구 문장</div>');
  const fails = failsFor(withRC28(bad));
  assert.ok(fails.some((f) => f.startsWith('7b ') && f.includes('공유하고 나면')), fails.join(' / '));
  /* ★2026-11-23: 0 → 「7b 가 인정 목록에 없다」(RC38-UX 넷이 따로 인정되므로 총수 0 은 더는 7b 를 뜻하지 않는다). */
  const acc = summarize(coverage(LIVE, withRC28(bad))).corrections;
  assert.equal(acc.accepted, 4);
  assert.ok(!acc.acceptedKeys.some((k) => k.startsWith('7b|')), acc.acceptedKeys.join(' · '));
});

test('m-extra(신) — 신 문장이 제품 i18n 에 없으면 이유를 따로 낸다', SKIP_TBL, () => {
  const bad = mutate(RC28, NEW7B, '<div class="c" data-new="1">제품에 없는 새 문장</div>');
  const fails = failsFor(withRC28(bad));
  assert.ok(fails.some((f) => f.includes('신 문장이 제품 i18n 에 없다') && f.includes('제품에 없는 새 문장')), fails.join(' / '));
});

test('모순 — 같은 (아트보드, 구)에 신 문장이 둘이면 던진다', SKIP_TBL, () => {
  const dup = RC28.replace('<div data-artboard="19h"', `<div data-artboard="7b" style="display:contents;"><div class="c" data-old="1">공유하고 나면 여기에 사람이 쌓여요</div><div class="c" data-new="1">다른 신 문장</div></div>\n<div data-artboard="19h"`);
  assert.notEqual(dup, RC28);
  assert.throws(() => coverage(LIVE, withRC28(dup)), /교정 표 모순/);
});

test('꼴을 모르면 던진다 — data-old 가 있는데 data-artboard 행이 0', () => {
  assert.throws(() => parseCorrectionTable('X-copy.dc.html', '<td data-old="1">가</td><td data-new="1">나</td>'), /꼴을 모른다/);
});

test('표 디렉터리가 없으면 던진다(0 파일 ≠ 표 없음)', () => {
  assert.throws(() => loadCorrections(join(ROOT, '_comp-import', 'no-such-dir')), /교정 표 디렉터리 없음/);
});
