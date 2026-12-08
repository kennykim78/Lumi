/**
 * 커버리지 매트릭스 **뮤테이션 잠금**.
 *
 * 규율(문자열을 구조로 해석하는 코드 §1) — 고치기 전에 그 결함을 실제로 잡는지 보이고, 고친 뒤 0 을 보인다.
 * 이 도구가 존재하는 이유는 딱 하나다: **라이브에 새 아트보드가 와도 어느 표에도 안 나타나던 것**.
 * 그러니 그 형태(M2)를 먼저 잠근다. 나머지는 선언이 썩는 경로들이다.
 *
 * 커버리지는 **절대수로 찍는다**("통과"만 찍으면 예외 하나 없이 결과가 나온 상태와 구별이 안 된다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  matrix, counts, ART_STATUS, E_EVIDENCE_MAX,
  reviewCounts, conflictCounts, REVIEWS, ART_REVIEW, WAVE_ARTBOARDS, waveReviewGate,
  waveOpenConflicts, waveConflictGate, closeWhenAudit, evalCloseWhen, evalCodeRule, defaultReadFile,
  staleDeclAudit, bundleCandidates, expiryWatch, exemptionExpired,
  WAVE_CONFLICTS, WAVE_CONFLICTS_RESOLVED, WAVE_DECL_GAPS, WAVE_RATIONALE_UNKNOWN, WAVE_RATIONALE_KNOWN,
  rootCounts, waveStatus, standingAudit, declGaps, codeOnlyGaps, DECL_GAP_CAP, WAVE_GAP_VERDICTS,
  WAVE_MOVES_RESOLVED, CODE_CONFLICTS, proseAnchorCensus,
  joinedLabels, MAX_JOIN_WINDOW, incomingMatrix, INCOMING_STATUS,
  premiseWatch, PREMISE_HOLD_MARK, closedNeedlesAudit,
} from './comp-coverage-matrix.mjs';
import { SCOPE_CONTRACT, anchorScopes } from './_scope-contract.mjs';
import { artboardIds, badgeIdentity, extractArtboard } from './comp-mirror-diff.mjs';
import { REQUESTS, scopedCountOf } from './request-probe.mjs';
import { INCOMING_KNOWN, incomingOverlap, canonIdOverlap, assertCanonShape, v2Boards, incomingPath } from './_comp-incoming.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
let LIVE = '';
try { LIVE = readFileSync(join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html'), 'utf8'); }
catch { /* 스냅샷 부재(CI·타 기계) — 아래 test 들이 보이게 skip 된다 */ }
const LIVE_MISSING = !LIVE;

/** 현행 등재본 = 기준선. 여기서 FAIL 이 나면 뮤테이션 결과를 해석할 수 없다. */
/**
 * **고착 가드**(뮤테이션 실패 모드 ⑤ · 2026-08-11). 주입이 **실제로 입력을 바꿨는지** 먼저 단언한다.
 *
 * ★왜 — 고정 id 로 값을 지정하는 뮤테이션은 **그 대상이 그 값이 되는 순간 no-op** 이 된다.
 *   그러면 FAIL 이 뮤테이션이 아니라 **베이스라인에서** 오고, 검사는 지키는 척만 한다.
 *   실측(2026-08-11): 13d×5 는 **5/5 유효**(고착 0)였다. 그런데 그중 **셋은 값을 지정하는 형태라
 *   원리적으로 no-op 이 될 수 있다** — 13d 가 '미구현'이 되면 M6 이, review 가 '미검토'가 되면
 *   R3·R4 가 조용히 죽는다. **아직 안 났을 뿐 조건은 서 있었다.**
 *   그리고 이번에 M3 가 FAIL 로 드러난 건 **우연이다** — 같은 커밋에서 절대수가 같이 깨진 덕이고,
 *   13a 만 조용히 착지했으면 통과한 채로 남았다. **고착은 그렇게 안 드러난다.**
 */
function mutate(src, fn, why) {
  const out = fn(src);
  assert.notDeepEqual(out, src, `고착 — 주입이 입력을 안 바꿨다(no-op): ${why}`);
  return out;
}

/* ★★2026-08-22 — **아트보드 수가 처음 움직였다: 71 → 73**(RC13 재임포트 · `5b-2` 예측 · **`14c-2` 예측 밖**).
 *   ⚠️ 첫 판정은 **71 → 71** 이었다 — `ARTBOARD_ID_RE` 가 **하이픈 id 를 못 봤다**(문법이 두 번째로 좁았다).
 *   ★그래서 아래 절대수들이 한꺼번에 움직인다. **수를 박아 둔 자리가 이렇게 드러난다.** */
test('베이스라인 — 아트보드 74 · FAIL 0 · 상태 개수 절대수', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows, fails } = matrix(LIVE);
  assert.equal(fails.length, 0, `기준선 FAIL: ${fails.join(' / ')}`);
  assert.equal(rows.length, 74);   // ★2026-08-26 — 73 → 74(`5a-2` 도착 · RC16 ①)
  const c = counts(rows);
  // 2026-08-10 델타: 13d 가 E버킷 → 미이식(DW-2R R1 W3 C2 — 컴포넌트/토큰/콘텐츠 착지).
  //   미이식 16→17 · 미구현 21→20.
  // 2026-08-11 델타: 13a·13b 가 E버킷 → 미이식(DW-2R R2 W3 — `#/ritual` 라우트 착지).
  //   미이식 17→19 · 미구현 20→18.
  // 2026-08-11 델타2: 13c·13e 착지(재방문 화면 · 질문 스테이지 승격) → 미이식 19→21 · 미구현 18→16.
  // 2026-08-12 델타3: 13f 착지(`room-ritual-wait.js` · **서버 무접촉**) → 미이식 21→22 · 미구현 16→15.
  //   ★13g 는 `RC9-1` 회신 대기라 **미구현 유지**(sql/·api/ 무접촉).
  //   **웨이브가 착지하면 이 두 수가 움직인다** — 갱신 사유를 여기 적는다.
  // 2026-08-19 델타(지시 0040 조건 3): `구현됨` 이 **출처별로 둘**이 됐다 —
  //   `구현됨(미러)` = 미러 실측(컴프 대조 축 안) · `구현됨(선언)` = ART_STATUS 선언만(축 밖).
  //   합은 그대로 32 다. **수가 바뀐 게 아니라 두 가지를 세던 한 칸이 갈렸다.**
  assert.deepEqual(
    { '구현됨(미러)': c['구현됨(미러)'], '구현됨(선언)': c['구현됨(선언)'],
      미이식: c['미이식'], 미구현: c['미구현'], superseded: c['superseded'], 비화면: c['비화면'] },
    /* ★2026-08-22 도착 2장 — `5b-2` **미이식**(기반 6/8 을 이미 그린다 · 델타 2만 미구현) ·
     *   `14c-2` **미구현**(빈 자리 카드) ⇒ 미이식 22→23 · 미구현 15→16.
     * ★★같은 날 늦게 — `14c-2` **배선 완료**(지시 0078 조건 1ⓓ·4ⓑ · `boardView.renderEmptySlotCard`)
     *   ⇒ **미구현 16→15 · 구현됨(선언) 0→1.** ★**미러가 아니라 선언으로 `구현됨` 이 된 첫 행**이다
     *   (`0040` 이 이 칸을 가른 뒤 **처음으로 오른쪽에 값이 들어왔다** — `value-slots` 의
     *   `ART_STATUS:구현됨(선언)` 이 「미도착」이던 자리이고, 도착하자 `V2` 가 울었다). */
    /* ★2026-08-26 도착 1장(RC16 ①) — `5a-2` **미이식**(기반 7/21 · 돌려쓰기 고유 4가 미구현 본체).
     *   ⇒ 미이식 23→24 · 아트보드 73→74. ★**`미구현` 으로 적었다가 선언 부패 FAIL 이 강제로 고쳤다**
     *   (제품이 이 장 문구 6건을 그린다 · 상한 2) — `5b-2`·E버킷에 이어 **세 번째 같은 경로**다. */
    /* ★2026-08-26(지시 0096 조건 3) — `5a-2` **배선 완료** ⇒ 미이식 24→**23** · 구현됨(선언) 1→**2**.
     *   ★**발주 예상 「다」가 맞았다**(미이식 24 → 23). 움직인 것은 제품이고 미러는 안 만들었다. */
    /* ★2026-11-14 `0429` §4 행 8 R4-14a — 14a 가 **미구현 → 구현됨(선언)** 착지(`web/boardQueue.js` · 선언 부패 FAIL 이 미구현을 막았다 · 증거 9 > 상한 2)
     *   ⇒ 구현됨(선언) 2 → 3 · 미구현 13 → 12(미러 32 · 미이식 23 · superseded 3 · 비화면 1 불변). */
    /* ★2026-11-14 `0429` §4 행 9 · 10 R4-14b · 14c — 14b(`web/boardFlip.js`) · 14c(`web/boardEcho.js`)가 **미구현 → 구현됨(선언)** 착지
     *   ⇒ 구현됨(선언) 3 → 5 · 미구현 12 → 10(미러 32 · 미이식 23 · superseded 3 · 비화면 1 불변). 수는 ART_STATUS 선언을 따로 세어 맞춘 값이다. */
    /* ★2026-11-14 `0429` §4 행 11 R4-14g — 14g(`web/boardRecital.js`)가 **미구현 → 구현됨(선언)** 착지
     *   ⇒ 구현됨(선언) 5 → 6 · 미구현 10 → 9(미러 32 · 미이식 23 · superseded 3 · 비화면 1 불변). 수는 ART_STATUS 선언을 따로 세어 맞춘 값이다(구현됨 6 · 미구현 9 · 42 행). */
    /* ★2026-11-14 `0430` §4-3 행 6 R6b — 14d · 14j(`web/boardEvent.js`)가 **미구현 → 구현됨(선언)** 착지
     *   ⇒ 구현됨(선언) 6 → 8 · 미구현 9 → 7(미러 32 · 미이식 23 · superseded 3 · 비화면 1 불변). 수는 ART_STATUS 선언을 따로 세어 맞춘 값이다(구현됨 8 · 미구현 7 · 42 행). */
    /* ★2026-11-14 `0430` §4-3 행 7 R6c — 14e · 14i(`web/boardReplay.js`)가 **미구현 → 구현됨(선언)** 착지
     *   ⇒ 구현됨(선언) 8 → 10 · 미구현 7 → 5(미러 32 · 미이식 23 · superseded 3 · 비화면 1 불변). 수는 ART_STATUS 선언을 따로 세어 맞춘 값이다(구현됨 10 · 미구현 5 · 42 행). */
    /* ★2026-11-14 `0430` §4-3 행 8 R6d — 14f(`web/boardSeal.js`)가 **미구현 → 구현됨(선언)** 착지
     *   ⇒ 구현됨(선언) 10 → 11 · 미구현 5 → 4(미러 32 · 미이식 23 · superseded 3 · 비화면 1 불변). 수는 ART_STATUS 선언을 노드로 따로 세어 맞춘 값이다(구현됨 11 · 미구현 4 {13g 13j 13k 14h} · 42 행). */
    /* ★2026-11-15 `0433` 웨이브 F 행 6 TBL — 13g 가 **미구현 → superseded**(12-M 이 K-034 ② 로 두 사람 방 공개 순간 3 · 2 · 1 을 지었고 그 판이 RC34-X 24b · 24c 다 ·
     *   795c9f7 · 24b696e · 0c41c39 · e0985da · 감독 근거 `0413 §3` 「옛 2인 방(13f) 판을 옮기는 게 아니라 v2 두 사람 방 위에 다시 그린다」 + `_workspace/0413/R3v2-design.md:86-87` 13g ⓐ=waiting · ⓑ=both).
     *   ⇒ 미구현 4 → 3 {13j 13k 14h — K-036 답 대기 · 코드 0} · superseded 3 → 4(미러 32 · 구현됨(선언) 11 · 미이식 23 · 비화면 1 불변 · 42 행 → 합 불변). */
    // 0449 §5-5 · b2b22e5(13j·14h 착지) · K-036(13k 폐기): E 3→0 · 선언 11→13 · superseded 4→5.
    { '구현됨(미러)': 32, '구현됨(선언)': 13, 미이식: 23, 미구현: 0, superseded: 5, 비화면: 1 },
  );
  /* ★TBL 잠금 — 남은 E 버킷 셋의 이름을 **목록으로** 못박는다(수만 박으면 「13g 가 돌아오고 13j 가 나갔다」를 못 본다). 남은 셋이 구현 0 이라는 것은 이 시험이 **못 본다**(선언 부패 FAIL 의 증거 상한만 문다 — 코드가 생기면 그게 울린다). */
  assert.deepEqual(rows.filter((r) => r.status === '미구현').map((r) => r.art).sort(), [], '★E 버킷 목록');   // 0450(총괄 12/01 07:3x 승인) — 셋이 떠나 빈 목록
  const r13g = rows.find((r) => r.art === '13g');
  assert.equal(r13g.status, 'superseded', '★13g 는 12-M 이 지었다(RC34-X 24b · 24c)');
  assert.equal(r13g.bind, 'web/screens/v2-room-reveal-view.js');
  assert.ok(existsSync(join(ROOT, r13g.bind)), '13g impl 이 디스크에 없다');
  assert.ok(/795c9f7/.test(r13g.note) && /24b696e/.test(r13g.note), '13g note 가 근거 커밋을 든다');
  /* ★2026-11-13 `0428 §5` R5-23a — 13h 가 컴프 갈음 판 23a 로 **착지**(선언 부패 FAIL 이 미구현을 막았다 · 증거 5 > 상한 2) ⇒ 미구현 15 → 14.
   * ★0428 qa D3 — 13h 는 미이식(구현은 있으나 미러만 없다)이 아니라 갈음이라 `superseded` ⇒ 미이식 24 → 23 · superseded 1 → 2(E 14 불변).
   * ★0429 RV5 — 13i 가 23b · 23c 갈음으로 superseded ⇒ 미구현 14 → 13 · superseded 2 → 3(미이식 23 불변). */
  assert.equal(c['구현됨(미러)'] + c['구현됨(선언)'], 45,   // ★0450 — 13j · 14h 착지(위 합계 객체 32 + 13) · R6d — 14f 착지
    '★합이 38 → 40 — 14d · 14j 착지(R6b · 미러가 아니라 선언 쪽이 늘었다)');
  assert.equal(rows.filter((r) => r.status === '미등재').length, 0);
});

/** M1 — 선언을 지우면 그 아트보드가 "미등재"로 터진다(표에서 조용히 사라지지 않는다). */
test('M1 선언 제거 → 미등재 FAIL', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const mutated = mutate(ART_STATUS, (a) => a.filter((s) => s.art !== '13d'), 'M1 13d 선언 제거');
  const { fails } = matrix(LIVE, mutated);
  assert.equal(fails.filter((f) => f.includes('13d') && f.includes('미등재')).length, 1, fails.join(' / '));
});

/**
 * M2 — **이번 사고의 형태.** 라이브에 새 아트보드가 prepend 됐는데 어느 표에도 없다.
 * 예전 표(미러→아트보드)는 행이 미러라 이 상황에서 **아무 신호도 내지 않았다.**
 */
test('M2 신규 아트보드 도착 → 미등재 FAIL (사고 재현)', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const injected = '<span id="16a"></span><div style="width:430px;flex:none;"><div>새 시안</div></div>' + LIVE;
  const base = matrix(LIVE);
  const { rows, fails } = matrix(injected);
  assert.equal(rows.length, base.rows.length + 1);
  assert.equal(fails.filter((f) => f.startsWith('16a') && f.includes('미등재')).length, 1, fails.join(' / '));
});

/** M3 — '미구현' 선언인데 impl 이 붙어 있다(선언 자체가 모순). */
test('M3 미구현 + impl → 선언 모순 FAIL', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  // ★대상은 **지금 미구현인** 아트보드여야 한다 — 13a 는 W3 에서 미이식으로 올라갔다(고정 id 금지).
  // 0450 — E 버킷이 비었으므로 모순 선언 한 줄을 합성한다(단언은 그대로).
  const fixture = ART_STATUS.some((x) => x.status === '미구현') ? ART_STATUS
    : ART_STATUS.map((x) => (x.art === '13k' ? { ...x, status: '미구현', impl: '' } : x));
  const target = fixture.find((x) => x.status === '미구현');
  assert.ok(target, '미구현이 0 이면 이 뮤테이션은 성립하지 않는다 — 검사를 지워라');
  const mutated = fixture.map((s) => (s.art === target.art ? { ...s, impl: 'web/app.js' } : s));
  const { fails } = matrix(LIVE, mutated);
  assert.equal(fails.filter((f) => f.includes(target.art) && f.includes('선언 모순')).length, 1, fails.join(' / '));
});

/** M4 — impl 경로가 실재하지 않는다("모르면 터진다" — 조용한 0 매치 금지). */
test('M4 impl 경로 부재 → FAIL', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const mutated = mutate(ART_STATUS, (a) => a.map((s) => (s.art === '9a' ? { ...s, impl: 'web/ui/feedback/없는파일.js' } : s)), 'M4 9a impl 부재');
  const { fails } = matrix(LIVE, mutated);
  assert.equal(fails.filter((f) => f.includes('9a') && f.includes('impl 경로 부재')).length, 1, fails.join(' / '));
});

/** M5 — 미러가 있는 아트보드를 ART_STATUS 에도 선언(두 소스가 갈린다). */
test('M5 이중 선언 → FAIL', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const mutated = [...ART_STATUS, { art: '6c', status: '미구현', impl: '', note: '중복' }];
  const { fails } = matrix(LIVE, mutated);
  assert.equal(fails.filter((f) => f.includes('6c') && f.includes('이중 선언')).length, 1, fails.join(' / '));
});

/**
 * M6 — 구현이 끝났는데 '미구현'으로 남아 있다(선언 부패).
 * `6i` 는 실제로 제품이 그리는 화면이라 증거가 상한을 넘는다.
 */
test('M6 구현된 화면을 미구현으로 선언 → 선언 부패 FAIL', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const mutated = mutate(ART_STATUS, (a) => a.map((s) => (s.art === '6i' ? { ...s, status: '미구현', impl: '' } : s)), 'M5 6i 이중 선언');
  const { fails } = matrix(LIVE, mutated);
  const hit = fails.filter((f) => f.includes('6i') && f.includes('선언 부패'));
  assert.equal(hit.length, 1, fails.join(' / '));
  assert.match(hit[0], new RegExp(`상한 ${E_EVIDENCE_MAX}`));
});

/** M7 — 반대 방향. ART_MIRROR 가 가리키는 아트보드가 라이브에서 사라졌다. */
test('M7 아트보드 소실 → 반대 방향 FAIL', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const removed = LIVE.replace('<span id="6c"', '<span id="6zz"');
  const { fails } = matrix(removed);
  assert.equal(fails.filter((f) => f.includes('6c') && f.includes('라이브에 없다')).length, 1, fails.join(' / '));
});

/**
 * M8 — 증거 축의 **맹점을 명시적으로 잠근다.** 흔한 크롬 단어 충돌 때문에 미구현 아트보드도
 * 1~2건이 뜬다. 상한이 이 실측값 위에 있다는 것을 테스트로 못박아 둔다(상한을 낮추면 여기서 터진다).
 */
test('M8 미구현 20개의 증거 최대치가 상한 이하 — 자동분류 기각의 근거', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  const e = rows.filter((r) => r.status === '미구현');
  // 2026-08-10: 21→20(13d 착지). ★이 축이 **실제로 발동해서** 옮긴 것이다 —
  //   i18n 에 엔진 표시명 4 + 풀 캡션 1 이 들어오자 13d 증거가 5 로 상한 2를 넘어 FAIL 했다.
  //   즉 이 숫자 갱신은 "테스트를 맞춘 것"이 아니라 **검사가 일을 한 결과**다.
  // ★2026-08-22 — `14c-2`(빈 자리 카드) 도착으로 **15 → 16**. `5b-2` 는 `미이식`이라 여기 안 들어온다.
  // W3 13a·13b·13c·13e + R3 13f 착지(20→15) · 0076 도착 +1(16) · ★0078 `14c-2` 배선 −1(15)
  assert.equal(e.length, 0);   // 0449 §5-5 · b2b22e5 · K-036: 13j·13k·14h 가 E를 떠났다(3→0).
  const max =Math.max(...e.map((r) => r.hits));
  assert.equal(max, -Infinity);   // 0450 — 빈 집합의 최대치. 상한 검출력은 아래 13d 되돌림이 잰다.
  assert.ok(max <= E_EVIDENCE_MAX, `실측 최대 ${max} > 상한 ${E_EVIDENCE_MAX}`);
  // ★ 착지한 13d 는 여전히 상한 위다 — 되돌려 놓으면 다시 터진다(검출력이 살아 있다는 증명).
  const back = mutate(ART_STATUS, (a) => a.map((s) => (s.art === '13d' ? { ...s, status: '미구현', impl: '' } : s)), 'M6 13d 선언 부패');
  const f = matrix(LIVE, back).fails.filter((x) => x.includes('13d') && x.includes('선언 부패'));
  assert.equal(f.length, 1, matrix(LIVE, back).fails.join(' / '));
});

/**
 * M9 — **id 문법 잠금.** 배지 id 는 `8c2`(표시 `8c·2`)처럼 **끝자리 숫자**를 가질 수 있다.
 * 원래 문법 `\d+[a-z]` 는 그 하나를 못 봤고, 그 아트보드는 07-11 스냅샷부터 있었는데도
 * 26일 동안 미러 매핑·커버리지·프레임 가드 어디에도 안 나타났다.
 * 문법을 도로 좁히면 여기서 터진다.
 */
test('M9 배지 id 문법 — 끝자리 숫자를 포함한다(8c2 실사고)', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  assert.deepEqual(artboardIds('<span id="8c2" style="x">8c·2</span>'), ['8c2']);
  assert.deepEqual(artboardIds('<span id="14j" style="x">14j</span>'), ['14j']);
  const { rows } = matrix(LIVE);
  assert.ok(rows.some((r) => r.art === '8c2'), '8c2 행이 없다 — 문법이 좁아졌다');
  // ★2026-08-22 — **하이픈 파생 id** 도 같은 이유로 잡아야 한다(문법이 좁았던 **두 번째** 실물).
  assert.ok(rows.some((r) => r.art === '5b-2'), '5b-2 행이 없다 — 하이픈 문법이 좁아졌다');
  assert.ok(rows.some((r) => r.art === '14c-2'), '14c-2 행이 없다 — 하이픈 문법이 좁아졌다');
  // ★2026-08-26 — `5a-2` 가 **세 번째 하이픈 파생 id** 다. 같은 문법이 세 번 쓰였다.
  assert.ok(rows.some((r) => r.art === '5a-2'), '5a-2 행이 없다 — 하이픈 문법이 좁아졌다');
  assert.equal(rows.length, 74);
});

/** 항등 기준선 — 세 계수가 같고, id 없는 배지형은 등재된 1건뿐. */
test('항등 베이스라인 — 배지(id) = span id = 문법 = 74 · 미등재 배지형 0', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const bi = badgeIdentity(LIVE);
  /* ★★**항등이 깨진 자리에 새 아트보드가 있었다.** 문법을 넓히기 전엔 span id **73** ↔ 문법 **71** 이었고,
   *   그 **2 의 차이가 곧 `5b-2`·`14c-2`** 다. 이 항등 검사가 **이번에도 제 일을 했다** —
   *   도구는 「`5b-2` 가 없다」고 단정했지만 **이 축은 「두 수가 다르다」고 정확히 말했다.** */
  assert.deepEqual([bi.withId, bi.spanIds, bi.matched], [74, 74, 74]);   // ★2026-08-26 73 → 74
  assert.deepEqual(bi.noId, ['상태']);          // 14i 빈 상태 칩 1건(등재됨)
  assert.deepEqual(bi.problems, []);
});

/** M10 — 배지를 `<span id>` 밖(`<div id>`)에서 그리기 시작하면 잡힌다. M9 와 막는 방향이 다르다. */
test('M10 배지가 span 밖으로 나감 → 항등 FAIL(방향 표시)', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const injected = '<div id="16a" style="font-family:ui-monospace,Menlo,monospace;border-radius:999px;">16a</div>' + LIVE;
  const bi = badgeIdentity(injected);
  assert.equal(bi.withId, 75);      // 74 + 주입 1
  assert.equal(bi.spanIds, 74);
  assert.ok(bi.problems.some((p) => p.includes('밖에서 그린')), bi.problems.join(' / '));
});

/** M11 — 등재되지 않은 id 없는 배지형이 나오면 사람이 판정하도록 터뜨린다. */
test('M11 미등재 배지형 요소 → FAIL', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const injected = '<span style="font-family:ui-monospace,Menlo,monospace;border-radius:999px;">변형</span>' + LIVE;
  const bi = badgeIdentity(injected);
  assert.ok(bi.problems.some((p) => p.includes('미등재 배지형')), bi.problems.join(' / '));
});

/** M12 — 문법이 못 무는 `<span id>` 가 생기면(8c2 재발형) 방향까지 찍는다. */
test('M12 문법 밖 span id → 문법이 좁다 FAIL', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const injected = '<span id="8cx" style="font-family:ui-monospace,Menlo,monospace;border-radius:999px;">8c·x</span>' + LIVE;
  const bi = badgeIdentity(injected);
  assert.equal(bi.spanIds, 75);     // 74 + 주입 1
  assert.equal(bi.matched, 74);     // 주입한 것은 문법 밖이라 안 잡힌다 — 그게 이 검사의 요지다
  assert.ok(bi.problems.some((p) => p.includes('문법이 좁다')), bi.problems.join(' / '));
});

/* ══ 계약 검토 축 (2026-08-07 신설) — 뮤테이션 대조 ═══════════════════════════
 * 이 축은 **선언 데이터**라 파서 결함이 아니라 **선언 부패**가 위험이다.
 * 그래서 잠그는 것은 ①합 항등 ②기본값 ③웨이브 게이트 발동 ④선언 오타 검출 넷이다. */

test('R1 계약 검토 — 합이 아트보드 수와 같다(항등)', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  const rc = reviewCounts(rows);
  const sum = REVIEWS.reduce((n, k) => n + rc[k], 0);
  assert.equal(sum, rows.length);
  assert.equal(rows.length, 74);   // ★2026-08-26 — 73 → 74(`5a-2`) · 앞서 71 → 73(`5b-2`·`14c-2`)
});

test('R2 기본값은 미검토 — 선언 없는 아트보드는 전부 미검토', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  for (const r of rows) {
    if (ART_REVIEW[r.art]) continue;
    assert.equal(r.review, '미검토', `${r.art} 가 선언 없이 ${r.review}`);
  }
  // 현재 선언은 13d 하나 — 늘어나면 이 수를 같이 올려라(조용히 늘지 않게).
  // 2026-08-11 R2 등재 — 13a·13b·13c·13e 계약 검토 '통과'(라이브 재임포트로 재확인 후).
  // 2026-08-12 R3 등재 — 13f·13g(지시 0001 조건 2 · etag 불변 확인 후 전 문장 검토).
  // 2026-08-19 R4·14f 등재 — 14a·14b·14c·14f·14g(지시 0048 조건 2 · 전 문장 검토 후 `충돌`).
  //   ★**`충돌` 도 검토됨이다** — 「안 읽었다」가 아니라 「읽었더니 걸린다」라서 미검토에서 빠진다.
  /* ★★2026-08-21(지시 0068 조건 1ⓑ) — **선언이 있는데 미검토인 첫 장이 생겼다**: `14e`.
   *   뿌리 범위에 넣으려고 **충돌 이력만** 달았고 **검토 상태는 안 올렸다** —
   *   ★**한 줄만 읽고 「읽었다」로 올리면 그게 거짓말**이다(`partialRead` 로 무엇을 읽었는지 적었다).
   *   ⇒ 「선언 있음」과 「검토됨」이 **더는 같은 집합이 아니다.** 그 사실을 여기서 잠근다. */
  assert.deepEqual(Object.keys(ART_REVIEW),
    ['13d', '13f', '13g', '13a', '13b', '13c', '13e', '14a', '14b', '14c', '14e', '14f', '14g',
      '14c-2', '13h', '13j', '13k', '14i', '14j', '14d', '14h', '13i']);
  /* ★2026-11-10(0411 RV) — 선언 13 → 22: §5 표 그대로 통과 6(14c-2·13h·13j·13k·14i·14j) + 충돌 3 신설(14d·14h·13i) · 14e 는 미검토 → 충돌. */
  // ★2026-08-22 — 73장 중 검토됨 12 는 그대로(`5b-2`·`14c-2` 는 도착만 했고 **읽지 않았다**) ⇒ 미검토 61.
  // ★2026-08-26 — `5a-2` 도 **도착만 했고 계약 검토는 안 했다** ⇒ 74 − 12 = 미검토 62.
  //   ⚠️ 「도착했으니 읽은 것」으로 자동 승격하지 않는다 — 읽지 않은 것을 읽었다고 적으면 그게 거짓말이다.
  assert.equal(reviewCounts(rows)['미검토'], 74 - 22, '선언 22 전부 검토됨(0411 RV — `14e` 도 충돌로 올랐다) ⇒ 미검토 52');
  /* ★2026-11-13(RV4 · 0428 §5 행 2) — 충돌 8 → 1 · 통과 13 → 20: 갈음 판 반입(RC32-V·RC33-W)으로 열린 충돌 11 이 닫혀
   *   14b·14c·14d·14e·14f·14g·13i 일곱이 `충돌 → 통과`. 남은 충돌 = `14h` 하나(K-036 · 비생일 소스 계약). 합 22 불변. */
  assert.equal(ART_REVIEW['14e'].review, '통과');
  assert.equal(ART_REVIEW['14h'].review, '충돌', '남은 충돌 장 = 14h 하나 — K-036 답 뒤 B4');
  assert.equal(reviewCounts(rows)['충돌'], 1, '검토됨 중 1장만 충돌(14h) — RV4 가 일곱을 통과로 옮겼다(8 → 1)');
  assert.equal(reviewCounts(rows)['통과'], 20, '통과 20 = 옛 13 + RV4 일곱(14b·14c·14d·14e·14f·14g·13i) · 통과(테스트 고정) 1 은 따로');
});

test('R3 웨이브 게이트 — 통과가 아니면 전부 막는다(미검토·충돌 둘 다)', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  // 2026-08-11 — R2 4장이 '통과'가 되어 **게이트가 열렸다**(0 막힘).
  //   이 수를 0으로 내리면서 아래 뮤테이션이 살아 있는지 같이 본다 —
  //   게이트가 '열렸다'는 것과 '검사가 죽었다'는 것은 구별돼야 한다.
  const r2 = waveReviewGate('R2', rows);
  assert.equal(r2.length, 0);
  assert.ok(r2.every((m) => m.includes('착수 불가')));
  // 13d 는 전 문장 검토 완료 + 충돌 3건 전부 닫힘 → '통과' → R1 열림.
  assert.deepEqual(waveReviewGate('R1', rows), []);
  // ★ 뮤테이션 — '통과'가 아닌 어떤 값이어도 막힌다(미검토·충돌 양쪽 방향).
  for (const bad of ['미검토', '충돌']) {
    const m = mutate(rows, (a) => a.map((r) => (r.art === '13d' ? { ...r, review: bad } : r)), `R3 13d review=${bad}`);
    const f = waveReviewGate('R1', m);
    assert.equal(f.length, 1, `review='${bad}' 인데 게이트가 열렸다`);
    assert.ok(f[0].includes(`'${bad}'`), f[0]);
  }
  assert.equal(waveReviewGate('R9', rows).length, 1); // 알 수 없는 웨이브도 통과시키지 않는다
});

test('R4 이력은 게이트를 열지 않는다 — 닫힌 충돌이 있어도 통과가 아니면 FAIL', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  const d = rows.find((r) => r.art === '13d');
  assert.equal(d.conflicts.length, 4, '충돌 이력 4건이 남아 있어야 한다(닫혀도 지우지 않는다 · ④=CW-C 앵커 × 확정2, 시각 그룹으로 해소)');
  assert.ok(d.conflicts.every((k) => k.closed));
  assert.equal(d.review, '통과(테스트 고정)');
  // ★ 직교 실증 — 이력을 그대로 두고 review 만 되돌리면 게이트가 닫힌다(이력이 게이트를 열지 않는다)
  const back = mutate(rows, (a) => a.map((r) => (r.art === '13d' ? { ...r, review: '미검토' } : r)), 'R4 13d review=미검토');
  assert.equal(waveReviewGate('R1', back).length, 1);
});

test('R5 이력 축은 검토 합에 섞이지 않는다(직교 항등)', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  const rc = reviewCounts(rows), cc = conflictCounts(rows);
  assert.equal(REVIEWS.reduce((n, k) => n + rc[k], 0), rows.length); // 검토 합 = 71
  assert.equal(cc.total, cc.closed + cc.open);
  // 4 → 22: R2 4장의 충돌 이력 18건이 등재됐다. **이력은 지워지지 않는다**(닫혀도 total 유지).
  // 22 → 29: R3 2장(13f 4 · 13g 3). 착수 시점이라 **전건 열림**이 정상이다.
  // ★열린 충돌 = R2 미판정분. 착수 회차 안에서 판정한다(웨이브당 발견 수에 포함).
  //   `--wave R2` 게이트는 **review 상태**로 열린다 — 이력은 직교 축이라 게이트를 막지 않는다.
  // 2026-08-11 델타: W3 에서 13a 3건·13b 5건을 **판정하고 구현까지 착지** → 18→10.
  //   13c·13e 10건은 **판정만 등재**하고 closed 는 유지한다 — 판정과 착지는 다른 축이고,
  //   닫는 것은 화면이 실제로 그렇게 그려진 뒤다(선언 부패 방지).
  // 2026-08-11 델타: 13c·13e 착지로 9건 · 13c④ 가 진입점 커밋에서 legal 1줄과 함께 닫혀 **전건 0**.
  //   ★13c④ 는 만료를 「없는 날짜」가 아니라 **사건**에 결박해서 닫혔다(조항: 없는 날짜에 건 만료는 만료의 모양).
  // 2026-08-12: R3 착수로 7건이 열렸다(13f 4 · 13g 3) → 지시 0003·0005 판정으로 1 남음.
  // 지시 0012: total 29→**30**(13c⑤ `vi` 한국어 2셀 신설 · **상시 노출**용) · 열림 1→**2**.
  //   · 13g② = **재임포트 확인 대기**(판단 끝 · 도착 확인만 남음 · `comp-arrival.mjs` 가 판정)
  //   · 13c⑤ = `vi` 처리방침 한국어 2셀 — **만료를 사건에 건다**(다음 legal 회차 ∥ vi 첫 공지 배포)
  // 지시 0030: total 30→**31** · 열림 2 **유지**(수는 같은데 **내용물이 바뀌었다** — 요약만 보면 안 보인다).
  //   · `13g②` **닫힘** — 소멸 조건(`closeWhen: 두 장 동시 absent @ id="13g"`)이 기계로 충족.
  //   · `13g⑥` **신설** — ②가 질문 둘을 묶고 있었고 그중 **개시 시각 동기**는 소멸하지 않았다
  //     (컴프 신판본이 「지키려는 것은 「같은 순간」」으로 **명시**). 닫은 것과 남은 것을 갈라 적는다.
  //   · `13c⑤` 유지(면제 · 사건 결박 · `blocking:false`).
  // 지시 0048: total 31→**40**(R4 4장 + 14f 의 계약 검토 충돌 **9건 신설**) · 열림 2→**11**.
  //   ★수가 크게 뛰는 것이 정상이다 — **다섯 장을 처음 읽었다.** 열림이 9 늘어난 만큼
  //   `--wave R4`·`R6` 가 막힌다(그게 등재의 목적이다).
  //   ★**개수와 뿌리는 다른 축**이다 — 9건은 **뿌리 3개**다(`rootCounts`). 개수만 보면
  //   「아홉 번 고칠 일」로 읽히는데 실제 처방 단위는 셋이다(X5 가 잠근다).
  /* ★2026-08-20(지시 0064 §1) — **총계가 40 → 43 으로 늘었다.** 지금까지 「총계는 안 움직이고 칸만 옮긴다」였는데
   *   이번엔 **새 항목 3건**(`소집단-잔여재식별` · `14b`·`14c`·`14g`)이 **열렸다.**
   *   ★**닫는 판정이 여는 판정을 동반할 수 있다** — 「닫는 일이 아니라 무엇이 남는지를 말하는 일」. */
  /* ★2026-08-21(지시 0068 §1) — **43 → 44 · 닫힘 34 → 39 · 열림 9 → 5.**
   *   닫은 것 넷(`14b③`·`14b⑪`·`14c⑥`·`14g⑩`) + **새로 넣자마자 닫힌 것 하나**(`14e⑫`).
   *   ★`14e` 는 **닫으려고 넣은 게 아니다** — 뿌리가 3장만 덮던 동안 같은 문장이 **네 장**에 있었고,
   *   다음에 같은 계열이 그 장에 오면 **누가 보는지**를 정해 두려고 넣었다. 그래서 총계가 는다. */
  /* ★2026-08-21(지시 0070 §1) — `14g③` 을 닫아 **열림 5 → 4 · 닫힘 39 → 40**. 총계는 그대로.
   *   닫은 근거는 **구간이 정본**이라는 계약(`SCOPE_CONTRACT`)이고, 그 장 안에서 니들은 0회다. */
  /* ★2026-11-10(0411 RV) — **44 → 51 · 열림 4 → 11 · 닫힘 40 그대로.** 새 열린 충돌 7건: 0411 §5 충돌 확정 5(14d·14e·14f·14h·13i) +
   *   RV 재독이 찾은 2(`14b⑬`·`14c⑦` — 환호/Echo 카드 제목의 `기운`·`판`). 닫힌 이력은 안 지웠다. */
  assert.equal(cc.total, 54, '총계 = 옛 44 + 0411 RV 신설 7 + 0415 RV3 신설 3(14c⑧·14f⑨·14g⑪)');
  /* ★2026-11-10(0413 RV2) — **열림 11 → 10 · 닫힘 40 → 41 · 총계 51 그대로.** `13g⑥` 하나가 열림에서 닫힘으로 옮겨 갔다
   *   (K-034 ② · 판정 0413 §4-1b — 한 충돌이 이동했을 뿐 신설·삭제 0 이라 합은 그대로). */
  /* ★2026-11-13(RV4 · 0428 §5 행 2) — **열림 13 → 2 · 닫힘 41 → 52 · 총계 54 그대로.** 반입본 글자로 열한 충돌이 닫혔다
   *   (14b⑬ · 14c⑦⑧ · 14e⑬ · 14f⑦⑧⑨ · 14g⑨⑪ · 14d⑬ · 13i⑬). 남은 열림 둘 = `13c`#0(처리방침 vi · 고치지 않는다) · `14h`#0(K-036). */
  assert.equal(cc.open, 2, '열림 = 13c#0 + 14h#0 — RV4 가 열한 충돌을 닫았다(13 → 2)');
  assert.equal(cc.closed, 52, '닫힘 = 옛 41 + RV4 11');
  assert.ok(!REVIEWS.includes('해소'), "'해소'는 검토 상태가 아니라 이력이다");

  /* ★★**코드 충돌은 이 합에 안 섞인다**(2026-08-21 신설) — `conflictCounts(rows)` 는 **아트보드 행만** 센다.
   *   ⇒ 「열림 4」는 **컴프의 열림**이지 판 전체가 아니다. **관측 대상을 여기 적어 둔다.**
   *   ★2026-08-21 2차 — 엔진 5종 판정으로 코드 충돌 **2 → 5**(통과 1 + 선정축 2 + 옵트인 1 + 규칙배선 1). */
  /* ★2026-08-22(지시 0074 §1) — 코드 충돌 **5 → 7**: 선정 축 2건 **닫힘** · 옵트인 항목이 **둘로 갈리며 +1**
   *   (거부 도착 **닫힘** / 동의 주체 **열림**) · `독립축이라던-것이-타이브레이크였다` **신규 열림**. */
  const withCode = conflictCounts([...rows, ...CODE_CONFLICTS]);
  assert.equal(withCode.total, 61, '컴프 54 + 코드 7(0415 RV3 가 컴프 +3)');
  /* ★2026-08-26(지시 `0098` §2ⓐ) — `집계카드-규칙-미배선` **닫힘** ⇒ 코드 열림 3 → 2, 합 7 → **6**.
   *   ⚠️ `total` 은 안 준다(51 그대로) — ★**이력은 안 줄어든다**. 닫혀도 칸만 옮긴다. */
  assert.equal(withCode.open, 4, '컴프 열림 2 + 코드 열림 2'); // ★2026-11-13(RV4) 15 → 4 // ★2026-11-10(0413 RV2) 13 → 12 — 13g⑥ 닫힘
  // ★2026-08-26 — `집계카드-규칙-미배선` 이 닫혀 **4 → 5**(통과 1 + 선정 축 2 + 거부 도착 1 + 규칙배선 1).
  assert.equal(withCode.closed, cc.closed + 5, '코드 충돌 5건이 닫혔다(통과 1 + 선정 축 2 + 거부 도착 1 + 규칙배선 1)');
});

/**
 * R6 — 웨이브 배정이 E버킷을 전부 덮는가.
 *
 * ★2026-08-10 관측 범위 정정: 원안은 **양방향 완전 일치**(배정 ⊆ E ⊇ 배정)를 요구했는데,
 *   그 불변식은 **웨이브가 하나라도 착지하는 순간 반드시 깨진다**(착지한 아트보드는 E 를 떠난다).
 *   원안대로 두면 다음 착지 때 "이 테스트를 어떻게 통과시키지"가 되고, 그러면 상태 선언을
 *   미루는 압력이 된다 — 검사가 진실 대신 자기 자신을 지키게 된다.
 *   → **강한 방향(미배정 E = 0)은 그대로 두고**, 반대 방향은 "배정됐는데 E 를 떠난 것 = 착지"로
 *   분류해 **절대수로 찍는다.** 조용히 사라지지 않게 impl 존재까지 같이 확인한다.
 */
test('R6 웨이브 배정이 E버킷을 전부 덮는가 — 미배정 0 · 착지분은 절대수로', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  const assigned = new Set(Object.values(WAVE_ARTBOARDS).flat());
  const byArt = new Map(rows.map((r) => [r.art, r]));
  const e = rows.filter((r) => r.status === '미구현').map((r) => r.art);
  // ★2026-08-22 — `14c-2`(빈 자리 카드) 도착으로 **15 → 16**. `5b-2` 는 `미이식`이라 여기 안 들어온다.
  // W3 13a·13b·13c·13e + R3 13f 착지(20→15) · 0076 도착 +1(16) · ★0078 `14c-2` 배선 −1(15)
  assert.equal(e.length, 0);   // ★0450 — 3 → 0(13j · 14h 착지 · 13k 폐기) · ★0433 TBL — 13g 갈음(12-M · RC34-X 24b · 24c) 4 → 3 {13j 13k 14h} · ★0430 행 8 R6d — 14f 착지 5 → 4 ·★0430 행 7 R6c — 14e · 14i 착지 7 → 5 · ★0430 행 6 R6b — 14d · 14j 착지 9 → 7 · ★0429 행 11 — 14g 착지 10 → 9 · ★2026-11-13 R5-23a — 13h 착지 15 → 14 · ★0429 RV5 — 13i 갈음(superseded) 14 → 13 · ★0429 행 8 — 14a 착지 13 → 12 · ★0429 행 9 · 10 — 14b · 14c 착지 12 → 10
  assert.deepEqual(e.filter((a) => !assigned.has(a)), [], '배정 없는 E버킷 아트보드 = 0');
  const landed = [...assigned].filter((a) => !e.includes(a));
  // ★2026-08-22 — `14c-2` 가 **착지분에 합류**(빈 자리 카드 배선 · 지시 0078 조건 1ⓓ).
  //   ★E 를 떠난 행은 아래 루프가 **바인드 실재**를 확인한다 — 「선언만 고치고 안 만든 것」을 가른다.
  assert.deepEqual(landed, ['13d', '13a', '13b', '13c', '13e', '13f', '13g', '14a', '14b', '14c', '14c-2', '14g', '13h', '13i', '13j', '13k', '14h', '14d', '14e', '14f', '14i', '14j'],   // ★0450 — 13j · 14h 착지(b2b22e5) · 13k 폐기(K-036) ·★0430 행 8 R6d — 14f 합류(봉인 · impl 실재 · R6 선언 순서 — 14e 다음 · 14i 앞) · ★0430 행 7 R6c — 14e · 14i 합류(Replay · impl 실재 · R6 선언 순서) · ★0430 행 6 R6b — 14d · 14j 합류(Event · impl 실재 · R6 선언 순서) · ★0429 행 11 — 14g 합류(낭독 · impl 실재 · R4 선언 순서) · ★0429 행 9 · 10 — 14b · 14c 합류(플립 · Echo · impl 실재 · R4 선언 순서) · ★0429 행 8 — 14a 합류(큐 · impl 실재) · ★2026-11-13 R5-23a — 13h 합류(갈음 판 23a 착지 · impl 실재) · ★0429 RV5 — 13i 합류(갈음 판 23b · 23c · impl 실재)
    `착지분 ${landed.length}건 — 늘어나면 여기 같이 적는다`);
  for (const a of landed) {
    const r = byArt.get(a);
    assert.ok(r, `${a} 행이 없다`);
    assert.ok(r.bind, `${a} 는 E 를 떠났는데 impl/바인드가 비었다 — 착지가 아니라 선언 부패다`);
  }
});

/* ══ 소멸 조건 축 · 열린 충돌 × 웨이브 게이트 (2026-08-18 신설 · 지시 0030 조건 1·2) ═════
 * ★**새 검사를 만들면 그 검사를 만들게 한 원래 결함을 첫 테스트 케이스로 넣는다.**
 *   원래 결함 = 「`review` 전부 통과 **+** 그 웨이브에 열린 충돌 1」인데 게이트가 `exit 0` 을 낸 것.
 *   그래서 C1 이 **그 합성 입력**을 만들고 주입 **전후를 나란히** 단언한다.
 */

/** 합성 입력 도우미 — rows 의 한 아트보드에 열린 충돌 하나를 주입한다(review 는 손대지 않는다). */
function injectOpenConflict(rows, art, extra = {}) {
  return mutate(rows, (a) => a.map((r) => (r.art === art
    ? { ...r, conflicts: [...(r.conflicts || []), { closed: false, note: '합성 — 결정 필요', ...extra }] }
    : r)), `열린 충돌 주입 ${art}`);
}

test('C1 원래 결함 — review 전부 통과 + 열린 충돌 1 이면 갈린다(주입 전후)', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  // ── 주입 전: R1(13d) 은 review '통과(테스트 고정)' · 충돌 전건 닫힘 → 두 축 모두 0.
  assert.equal(rows.find((r) => r.art === '13d').review, '통과(테스트 고정)');
  assert.deepEqual(waveReviewGate('R1', rows), []);
  assert.deepEqual(waveConflictGate('R1', rows), []);
  assert.equal(waveOpenConflicts('R1', rows).open, 0);

  // ── 주입 후: **review 는 그대로 '통과'인데** 충돌 축만 열린다.
  const inj = injectOpenConflict(rows, '13d', { closeWhenNone: '합성 — 기계가 못 본다' });
  assert.equal(inj.find((r) => r.art === '13d').review, '통과(테스트 고정)');
  assert.deepEqual(waveReviewGate('R1', inj), [], '★review 축은 이걸 원리적으로 못 본다 — 그게 원래 결함이다');
  const g = waveConflictGate('R1', inj);
  assert.equal(g.length, 1, '충돌 축이 갈라야 한다');
  assert.match(g[0], /R1 착수 불가/);
  assert.match(g[0], /13d/);
  // ⓐ 분모를 같이 낸다 — 「열림 1」만으로는 크기를 모른다.
  const c = waveOpenConflicts('R1', inj);
  assert.deepEqual({ open: c.open, blocking: c.blocking, total: c.total }, { open: 1, blocking: 1, total: 5 });
  assert.match(g[0], /열림 1\/5/);
});

test('C2 면제(blocking:false)는 막지 않는다 — 다만 `until`·`why` 없으면 그 자체가 FAIL', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  // ★2026-08-19(지시 0040 조건 2) — `13c⑤` 의 면제는 **만료 회수됐다**(사건: 다음 legal 회차).
  //   그래서 R2 는 이제 **막힌다.** 「면제가 안 막는다」는 **면제가 살아 있을 때만** 참이다.
  //   ⚠️이 뒤집힘이 정상이라는 것이 이 회차의 요지다 — 회수하면 초록이 빨개진다.
  const r2 = waveOpenConflicts('R2', rows);
  assert.deepEqual({ open: r2.open, blocking: r2.blocking, exempt: r2.exempt }, { open: 1, blocking: 1, exempt: 0 });
  assert.equal(waveConflictGate('R2', rows).length, 1);
  assert.deepEqual(r2.problems, []);
  // 살아 있는 면제는 여전히 안 막는다 — 규칙 자체는 그대로임을 합성 입력으로 잠근다.
  const alive = rows.map((r) => ({ ...r,
    conflicts: (r.conflicts || []).map((k) => (k.untilMet ? { ...k, untilMet: undefined } : k)) }));
  assert.deepEqual(waveConflictGate('R2', alive), []);
  // ★영구 면제 금지 — `until`(사건 결박) 없는 면제는 FAIL 이다.
  const bad = injectOpenConflict(rows, '13d', { blocking: false, why: '사유만 있음', closeWhenNone: 'x' });
  const g = waveConflictGate('R1', bad);
  assert.equal(g.length, 1, g.join(' / '));
  assert.match(g[0], /until/);
  const bad2 = injectOpenConflict(rows, '13d', { blocking: false, until: '사건', closeWhenNone: 'x' });
  assert.match(waveConflictGate('R1', bad2)[0], /why/);
});

test('C3 소멸 조건 — 「충족됐는데 closed:false」를 잡는다(13g② 실사고 재현)', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  /* ★★2026-08-20 **재임포트로 소멸 조건 3건이 충족됐다** — `14a`(`한 장 뒤집기`) · `14b`(`250ms 크로스페이드`) ·
   *   `14c`(`한 명만 반박해 봐요`). ★**이것이 `13g②` 사고의 재발 방지 기제가 실제로 발화한 첫 순간**이다.
   *   ⚠️ **여기서 닫지 않는다** — 닫는 것은 불변 6·7 에 대한 **판정**이고 감독 몫이다(`14b③` note 가
   *   「가르는 것은 감독 몫」이라고 적어 뒀다). 검사는 **「닫든지 왜 안 닫는지 적든지」**를 계속 외친다.
   *   ★그래서 이 단언은 **0 이 아니라 3** 이다 — 초록으로 덮으면 그 외침이 사라진다. */
  /* ★★2026-08-20 **지시 0064 §1 이 넷을 판정했다** — 셋은 닫고(`14a` L7 · `14b` 250ms · `14c` 반박 유도),
   *   `14a②` 는 **니들을 고쳐서**(`비밀이 5개 있어요` absent → `친한 친구` present) 닫았다.
   *   ⇒ **충족 3 → 0.** 게이트가 조용해진 것은 **덮어서가 아니라 판정이 와서**다. */
  /* ★★2026-08-21 **재임포트로 다시 넷이 충족됐다** — `14b`(`제일 늦게 자요`) · `14b`·`14c`·`14g`(`소집단-잔여재식별` 복합).
   *   RC12 회신(③ 지목 자체를 뺌)이 컴프에 도착하면서 **문구가 통째로 사라졌다.**
   *   ⚠️ **여기서 닫지 않는다** — 닫는 것은 불변 6 에 대한 **판정**이고 감독 몫이다(0064 선례).
   *   ★그래서 이 단언은 **0 이 아니라 4** 다 — 초록으로 덮으면 「닫든지 왜 안 닫는지 적든지」라는 외침이 사라진다.
   *   ★**그중 하나(`14b` `사실낭독-민감속성`)는 우리가 겨눈 것이 아니다** — RC12 는 `소집단-잔여재식별` 을
   *     겨눴는데 **같은 문장을 지우면서 옆 뿌리까지 닫았다.** 한 답이 뿌리 둘을 건드린 실물이다. */
  /* ★★2026-08-21 **판정이 왔다**(지시 0068 §1) — 넷을 닫았다. ⇒ 충족 4 → **0**.
   *   ★게이트가 조용해진 것은 **덮어서가 아니라 판정이 와서**다(0064 때와 같은 형태 · 두 번째).
   *   그리고 **닫지 않은 넷째 축**이 여기 남는다: `14g③`(`자는 사람`)은 **자가 갈려서** 판정을 미뤘다
   *   — 전역 3회(미충족) ↔ 구간 0회(충족). `meterDiverges` 가 그것을 든다(아래 `C3b`). */
  /* ★★2026-08-21 3차(지시 0072 조건 3) — **선정 축을 실제로 교체했다.**
   *   `breaker`(합 최저 → 분산 최소) · `villain`(최저 페어 → 시드 배정) ⇒ `notLowestPick` **두 건이 찼다.**
   *   ⚠️ **여기서 닫지 않는다** — 조건 4ⓐ 가 「찼으면 **적어라** · 닫기는 감독」이다.
   *   ★그래서 이 단언은 **0 이 아니라 2** 다. 초록으로 덮으면 「닫든지 왜 안 닫는지 적든지」가 사라진다. */
  /* ★2026-08-22(지시 0074 §1ⓐ) — **판정이 왔다.** 선정 축 2건을 닫아 충족 **2 → 0**.
   *   ★게이트가 조용해진 것은 **덮어서가 아니라 판정이 와서**다(0064·0068 에 이어 **세 번째**). */
  /* ★★2026-08-26(지시 0096 조건 2) — **니들을 고치자 하나가 충족으로 뒤집혔다.**
   *   `engine/board.js` 소멸 조건이 `canShowAggregateCard`(= `tools/` 이름)를 겨누고 있었고,
   *   `engine/` 은 **불변 #1 로 `tools/` 를 못 수입한다** → **원리적으로 영원히 미충족**이었다.
   *   실제 배선은 `0082`(2026-08-24)에 끝나 있었다(`engine/board.js:321` `aggregateCard(...)`).
   *   ⚠️**여기서 닫지 않는다** — 닫는 것은 감독(`§2-d` · 조건 2ⓑ). 대신 `pendingClose` 로
   *   **사유와 회차를 달아** 세고, 이 단언은 **0 이 아니라 그 하나**를 든다.
   *   ★초록으로 덮으면 「닫든지 왜 안 닫는지 적든지」가 사라진다(`0072` 때와 같은 판단). */
  /* ★★2026-08-26(지시 `0098` §2ⓐ) — **판정이 왔다. 감독이 닫았다** ⇒ 충족 **1 → 0**.
   *   ★게이트가 조용해진 것은 **덮어서가 아니라 판정이 와서**다
   *   (`0064`·`0068`·`0072`·`0074` 에 이어 **다섯 번째** 왕복이고, 이번엔 왕복이 **두 회차** 걸렸다:
   *   `0096` 이 니들을 고쳐 충족을 드러내고 `0098` 이 닫았다). */
  const now = closeWhenAudit(rows, LIVE);
  assert.deepEqual(now.satisfied.map((s) => s.art), [],
    '충족 목록이 달라졌다 — 늘었으면 사유를 달고, 줄었으면 누가 닫은 것이다');
  assert.deepEqual(now.pendingClose.map((s) => s.art), [],
    '★판정이 왔으면 판정 대기도 비어야 한다(대기 칸이 남으면 그게 뚜껑이다)');
  assert.equal(now.problems.length, 0, now.problems.join(' / '));
  assert.equal(now.undeclared, 0, '열린 충돌은 closeWhen 이든 closeWhenNone 이든 반드시 선언한다');

  // ★실사고 재현 — `13g②` 를 도로 열면(=2026-08-18 이전 상태) 이 검사가 **주입 니들 없이** 잡는다.
  //   니들은 실물(`두 장 동시` absent @ id="13g")이고 컴프도 실물이다. 잡히는 것이 이 회차의 산출물이다.
  const back = mutate(rows, (a) => a.map((r) => (r.art === '13g'
    ? { ...r, conflicts: r.conflicts.map((k) => (k.closeWhen ? { ...k, closed: false } : k)) }
    : r)), 'C3 13g② 되돌리기');
  const then = closeWhenAudit(back, LIVE);
  // ★현행 + 주입 1. **주입분이 실제로 더해지는지**가 이 뮤테이션의 요지다(현행 수에 묻히면 검출력이 0 이다).
  assert.equal(then.satisfied.length, now.satisfied.length + 1, '소멸 조건이 충족됐는데 열려 있는 것을 못 잡았다');
  assert.ok(then.satisfied.some((s) => s.art === '13g'), '주입한 `13g②` 가 현행 2건에 묻히면 안 된다');
  const g = then.satisfied.find((s) => s.art === '13g');
  assert.ok(g, '주입한 `13g②` 를 못 잡았다');
  assert.equal(g.needle, '두 장 동시');
  assert.equal(g.count, 0);
  assert.ok(then.problems.some((p) => /13g/.test(p) && /소멸 조건이 충족됐는데/.test(p)));
});

test('C4 absent 니들은 앵커 없이 증거가 아니다(표 ㉓) — 선언 자체를 FAIL', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  const base = closeWhenAudit(rows, LIVE);
  const bad = injectOpenConflict(rows, '13d', { closeWhen: { needle: '있을 리 없는 문자열', expect: 'absent' } });
  const a = closeWhenAudit(bad, LIVE);
  /* ★**현행 수에 절대값을 박지 않는다** — 2026-08-20 엔 현행 0 이라 「1」로 적었고, RC12 도착으로 현행이 4 가 되자
   *   이 단언이 깨졌다. **재는 것은 주입분이 더해지는가**이지 총계가 몇인가가 아니다. */
  assert.equal(a.problems.length, base.problems.length + 1, a.problems.join(' / '));
  assert.ok(a.problems.some((p) => /앵커 없이 증거가 아니다/.test(p)));
  assert.equal(a.satisfied.length, base.satisfied.length, '앵커 없는 absent 를 「충족」으로 세면 안 된다');
  // 앵커가 선언됐는데 라이브에 없으면 **판정하지 않는다**(대상 부재 ↔ 조건 충족을 안 섞는다).
  const gone = evalCloseWhen({ needle: 'x', expect: 'absent', anchor: 'id="없는아트보드"' }, LIVE);
  assert.equal(gone.ok, false);
  assert.equal(gone.anchored, false);
});

test('C5 열린 충돌은 closeWhen / closeWhenNone 중 하나를 반드시 선언한다 — 안 보는 것 ↔ 못 보는 것', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  const bare = injectOpenConflict(rows, '13d');   // 둘 다 없음
  const a = closeWhenAudit(bare, LIVE);
  assert.equal(a.undeclared, 1);
  assert.ok(a.problems.some((p) => /안 보는 것과 못 보는 것이 안 갈린다/.test(p)));
  // 닫힌 이력에는 **소급하지 않는다** — 요구하면 과거 29건이 전부 FAIL 이 된다.
  // ★2026-08-20 — 현행 충족 3건은 남는다(그건 소급이 아니라 **지금 열려 있는 것**이다).
  const closedBare = mutate(rows, (x) => x.map((r) => (r.art === '13d'
    ? { ...r, conflicts: [...r.conflicts, { closed: true, note: '합성 — 닫힌 이력' }] } : r)), 'C5 닫힌 이력 주입');
  const after = closeWhenAudit(closedBare, LIVE);
  assert.equal(after.undeclared, 0, '닫힌 이력은 선언을 요구하지 않는다');
  // ★현행 4건(RC12 도착으로 충족 · 판정 대기)은 **남는다** — 그건 소급이 아니라 **지금 열려 있는 것**이다.
  assert.equal(after.problems.length, closeWhenAudit(rows, LIVE).problems.length,
    '닫힌 이력 주입이 현행 외침의 수를 바꾸면 안 된다');
});

/* ★**도착 직전 판본**을 대조군으로 쓴다. 없으면 그 블록만 건너뛰는데 — **건너뛴 것을 말한다.**
 *   (`_comp-import/` 는 gitignore 라 새 클론엔 없다. 조용히 넘기면 「검사했다」와 구별이 안 된다.) */
const PREV_LIVE = join(ROOT, '_comp-import', 'live-Yeona-Redesign.0821-backup.dc.html');
const prevLive = () => (existsSync(PREV_LIVE) ? readFileSync(PREV_LIVE, 'utf8') : null);

test('C5b ★조건이 둘인 소멸 조건 — **하나만 충족해도 안 닫힌다**(지시 0066 조건 3ⓐ)', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, (t) => {
  const { rows } = matrix(LIVE);
  /* ★★**이 단언이 한 회차 안에서 두 번 뒤집혔다.** 승격 직후엔 셋 다 **부분 충족**(코드 1/2)이었고,
   *   재임포트로 **전부 충족**이 됐고, 판정(지시 0068 §1)으로 **전부 닫혔다.**
   *   ⇒ 라이브 데이터로는 이 기제가 **더 이상 안 돈다**(닫힌 항목은 감사가 건너뛴다).
   *   ★**닫혔다고 검사를 지우면 검출력이 0 이 된다** — 그래서 **되돌린 사본**으로 기제를 계속 돌린다.
   *   (`C3` 이 `13g②` 를 되돌려 돌리는 것과 같은 수법.) */
  const reopened = mutate(rows, (a) => a.map((r) => ({
    ...r,
    conflicts: (r.conflicts || []).map((k) => (k.closeWhenAll ? { ...k, closed: false } : k)),
  })), 'C5b 복합 조건 3건 되돌리기');

  // ⓐ **승격이 실제로 일어났나** — 산문(`closeWhenNone`)에서 니들로 옮긴 3건이 등재부에 살아 있나.
  const live3 = rows.flatMap((r) => (r.conflicts || []).filter((k) => k.closeWhenAll));
  assert.equal(live3.length, 3, '`소집단-잔여재식별` 3건이 `closeWhenAll` 로 승격돼 있어야 한다');
  assert.ok(live3.every((k) => k.closed && k.closedWhy), '★닫혔으면 사유가 있어야 한다 — 승격 이력은 안 지운다');
  assert.ok(live3.every((k) => k.closeWhenAllWas && k.closeWhenAllWasWhy), '옛 산문과 승격 사유는 남는다');

  // ⓑ **되돌린 사본 · 현재 컴프** — 두 조건이 다 찼으니 외쳐야 한다.
  const a = closeWhenAudit(reopened, LIVE);
  assert.equal(a.multi, 3);
  assert.equal(a.partial.length, 0, '현재 컴프에서는 부분 충족이 없다 — 문구가 빠졌다');
  /* ★2026-08-21 3차 — 선정 축 교체로 **코드 충돌 2건이 상시 충족**이 됐다.
   *   이 뮤테이션이 재는 것은 **되돌린 3건이 더해지는가**이지 총계가 아니다(현행 수에 묻히면 검출력 0). */
  assert.equal(a.problems.filter((p) => /2종이 전부 충족/.test(p)).length, 3, a.problems.join(' / '));
  assert.equal(a.satisfied.length, 3 + closeWhenAudit(rows, LIVE).satisfied.length,
    '되돌린 3건이 현행 충족 위에 더해져야 한다');

  /* ⓒ **역뮤테이션 — 대조군은 합성이 아니라 실물이다.**
   *   `_comp-import/live-Yeona-Redesign.0821-backup.dc.html` 이 **도착 직전 판본**이다.
   *   ★합성 문자열 치환보다 이쪽이 낫다 — 「내가 지운 문구」가 아니라 **실제로 있던 문구**를 쓴다. */
  const prev = prevLive();
  if (!prev) t.diagnostic('⚠️ 도착 직전 판본 부재 — ⓒ 대조군을 **안 돌렸다**(검사한 것은 ⓐ·ⓑ·ⓓ 뿐)');
  else {
    const b = closeWhenAudit(reopened, prev);
    assert.equal(b.partial.length, 3, '도착 직전 판본에서는 셋 다 **부분 충족**이어야 한다');
    for (const p of b.partial) {
      assert.equal(p.met, 1, `${p.art} — 그때는 코드 조건만 충족이었다`);
      assert.equal(p.of, 2);
      assert.ok(p.remain.some((s) => /^컴프/.test(s)), `${p.art} — 남아 있던 축이 컴프여야 한다`);
    }
    // ★부분 충족은 **문제가 아니다** — 아직 안 닫힐 뿐이다. 복합 3건은 그때 외치지 않았다.
    assert.equal(b.problems.filter((p) => /2종이 전부 충족/.test(p)).length, 0);
  }

  // ⓓ **코드 축 뮤테이션** — 테스트가 규칙을 안 잠그면 **컴프가 깨끗해도 안 닫힌다.**
  //    ★이것이 「문구만 지우고 코드로 되살리는」 회피를 막는 자리다.
  const noLock = (rel) => (rel.endsWith('aggregate-card-rule.test.mjs') ? '// 잠금 없음' : defaultReadFile(rel));
  const c = closeWhenAudit(reopened, LIVE, noLock);
  assert.equal(c.partial.length, 3, '테스트가 규칙을 안 잠그면 복합 3건이 다시 부분 충족으로 내려와야 한다');
  assert.ok(c.partial[0].remain.some((s) => /잠금 단언이 없다|부르지 않는다/.test(s)), c.partial[0].remain.join(' / '));

  // ⓓ 규칙 파일 자체가 없으면 — **빈 문자열로 폴백하지 않고** 사유를 돌려준다.
  const gone = evalCodeRule({ file: '없는파일.mjs', symbol: 'x' }, () => null);
  assert.equal(gone.ok, false);
  assert.match(gone.why, /규칙 파일이 없다/);
  // 실물 경로는 살아 있어야 한다(등재가 실물을 가리키는지 — 「없는 파일 → 0 매치 조용히 통과」 표 ③).
  assert.ok(defaultReadFile('tools/aggregate-card-rule.mjs'), '규칙 파일 경로가 등재와 다르다');
});

test('C5d ★선정 축 조건 — **문구가 아니라 고르는 자를 본다**(지시 0070 조건 1ⓑ)', { skip: LIVE_MISSING && '컴프 스냅샷 부재' }, () => {
  const eng = defaultReadFile('engine/board.js');
  assert.ok(eng, '`engine/board.js` 를 못 읽었다');
  const brk = { file: 'engine/board.js', symbol: 'sumById', mode: 'notLowestPick',
    marker: 'const breaker = [...members].sort((a, b) => {\n      const d = sumById.get(a.id) - sumById.get(b.id);' };

  /* ★★2026-08-21 3차(지시 0072 조건 3) — **교체가 끝났다.** 이제 조건이 **찬다**.
   *   ⚠️ 조건 4ⓐ 는 「찼으면 적어라 · 닫기는 감독」이라 **등재는 아직 열려 있다.** */
  const v = evalCodeRule(brk);
  assert.equal(v.ok, true, '최저 선정 줄이 사라졌으니 조건이 찬다');
  assert.match(v.why, /리팩터로 줄만 바뀐 것일 수 있다/, '★조용한 통과를 막는 경고가 사유에 있어야 한다');

  /* ⓑ ★**역뮤테이션 — 옛 규칙을 되돌리면 다시 열린다.** 이것이 이 조건의 검출력이다.
   *   (교체가 끝난 뒤에도 잠금이 살아 있는지를 여기서 본다.) */
  const revert = (rel) => (rel === 'engine/board.js'
    ? eng.split('const d = spreadOf(a.id) - spreadOf(b.id);')
      .join('const d = sumById.get(a.id) - sumById.get(b.id);')
      .split('const breaker = [...members].sort((a, b) => {\n      const d = sumById')
      .join('const breaker = [...members].sort((a, b) => {\n      const d = sumById')
    : defaultReadFile(rel));
  const back = evalCodeRule(brk, revert);
  assert.equal(back.ok, false, '★옛 최저 선정을 되돌리면 다시 열려야 한다 — 안 울면 잠금이 아니다');
  assert.match(back.why, /최저를 고른다/);

  /* ⓒ ★**문구를 아무리 바꿔도 판정이 안 흔들린다.** 이 조건은 **선정 축**이지 문구 축이 아니다. */
  const copyOnly = (rel) => (rel === 'engine/board.js'
    ? eng.split('균형추').join('아주 긍정적인 사람') : defaultReadFile(rel));
  assert.equal(evalCodeRule(brk, copyOnly).ok, true, '★문구를 바꿔도 선정 축 판정은 그대로다');

  // ⓓ `marker` 없이 걸면 **거절한다** — 무엇이 사라져야 닫히는지 모르면 조건이 아니다.
  assert.match(evalCodeRule({ file: 'engine/board.js', symbol: 'x', mode: 'notLowestPick' }).why, /marker/);
});

test('C5e ★구간 계약은 **한 곳**이 든다(지시 0070 조건 3ⓐ) · 산문 앵커 전수', { skip: LIVE_MISSING && '컴프 스냅샷 부재' }, () => {
  assert.equal(SCOPE_CONTRACT.canonical, '구간', '★정본은 구간이다');
  assert.equal(SCOPE_CONTRACT.fallback, '전역');
  assert.ok(SCOPE_CONTRACT.notObserved.length >= 2, '이 계약이 **안 보는 것**을 적어 둬야 한다');
  assert.equal(anchorScopes('id="14g"'), true);
  assert.equal(anchorScopes('큰 글씨 낭독 모드'), false, '산문 앵커는 구간을 특정하지 못한다');

  /* ★**전수 — 몇 개가 전역으로 폴백하나.** ⚠️ 고치지 않는다(고치면 판정이 뒤집힌다) · **목록과 수만** 낸다. */
  const { rows } = matrix(LIVE);
  const pa = proseAnchorCensus(rows, LIVE);
  assert.equal(pa.total, pa.prose + pa.scoped + pa.noAnchor, '합 항등');
  /* ★★2026-08-21 3차(지시 0072 조건 4ⓑ) — **통일했다.** `0071` 이 「뒤집히는 자리 0」을 실측했고
   *   그 수가 통일 비용을 말해 줬다(그 1건 `14g③` 은 `0070` 판정으로 **이미 닫혀** 있었다).
   *   ⇒ 산문 앵커 **12 → 0** · 갈림 **1 → 0**. */
  assert.equal(pa.prose, 0, '★산문 앵커가 남아 있으면 통일이 덜 된 것이다');
  /* ★2026-11-13(RV4) — 22 → **12**: 닫은 열 개의 `closeWhen`(라이브 판정)을 `closeWhenWas` 로 내렸다 — 라이브가 아직 옛 글자라
   *   그 니들은 더는 「겨누는 자」가 아니다(원천은 반입본 `closedNeedles` · 별도 축 `closedNeedlesAudit`). 이 census 는 `closeWhenWas` 를 안 센다. */
  assert.equal(pa.scoped, 12, '니들 전건이 id 앵커다(0411 RV 13 → 19 · 0415 RV3 → 22 · RV4 가 열 개를 `closeWhenWas` 로 내려 → 12)');
  assert.equal(pa.noAnchor, 0);
  assert.equal(pa.flips.length, 0, '★통일 뒤 두 자가 갈리는 자리는 없다');

  /* ★**산문을 지운 게 아니라 옮겼다** — 앵커가 **어디를** 가리키는지는 사람이 읽어야 하는 정보다.
   *   `anchorNote` 로 보존한다(통일이 뜻을 잃는 교환이 되지 않게). */
  const anchored = rows.flatMap((r) => (r.conflicts || []).flatMap((k) =>
    [k.closeWhen, ...(k.closeWhenAll || []), k.closeWhenWas, k.standing && k.standing.proxy]
      .filter((c) => c && c.needle && c.anchor)));
  assert.ok(anchored.length >= 13, `앵커를 가진 니들 ${anchored.length}건`);
  for (const c of anchored) assert.match(c.anchor, /^id="/, `앵커가 id 형태가 아니다 — ${c.anchor}`);
  /* ⚠️ **`anchorNote` 를 전건에 요구하면 안 된다** — `13g②`(`두 장 동시`)처럼 **처음부터 id 앵커로 태어난** 것은
   *   옮길 산문이 없다. 요구는 **변환된 것에만** 걸린다. ⇒ 「전부」가 아니라 **개수**로 잠근다.
   *   (1판이 전건에 요구했다가 그 한 건에 걸렸다 — **없는 것을 잃었다고 말할 뻔했다**.) */
  const withNote = anchored.filter((c) => c.anchorNote).length;
  assert.ok(withNote >= 12, `산문에서 옮겨온 앵커 ${withNote}건 — 12건이 변환 대상이었다`);
});

test('C5c ★`14g` 는 발주의 니들을 안 쓴다 — **아트보드마다 자기 문자열**(§7-4)', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, (t) => {
  /* 지시 0066 은 소멸 조건 ①을 「컴프에 `이 중 한 명` 부재(3장)」로 적었다. 실측은 다르다:
   *   `이 중 한 명` = `14b`·`14c`·**`14e`** · `14g` 는 **「이 모임에 한 명」**.
   * ⇒ 발주의 니들 하나로 통일하면 `14g` 는 **태어나자마자 충족**된다(`RC12-3` 과 같은 사고). */
  const count = (hay, n) => { let c = 0, i = hay.indexOf(n); while (i >= 0) { c += 1; i = hay.indexOf(n, i + n.length); } return c; };
  /* ★**도착 직전 판본**에서 재야 이 발견이 보존된다 — 지금 판본에서는 전부 0 이라
   *   「니들이 좁았다」는 사실 자체가 안 보인다(사라진 것의 자리는 사라진 뒤에 못 잰다). */
  const prev = prevLive();
  if (!prev) t.diagnostic('⚠️ 도착 직전 판본 부재 — **좁았던 니들의 실물을 못 쟀다**(도착 뒤 상태만 검사)');
  else {
    assert.equal(count(prev, '이 중 한 명'), 3);
    assert.equal(count(prev, '이 모임에 한 명'), 1);
    assert.equal(count(extractArtboard(prev, '14g') || '', '이 중 한 명'), 0,
      '`14g` 에 발주 니들이 있었다면 이 정정이 무의미하다');
    assert.equal(count(extractArtboard(prev, '14g') || '', '이 모임에 한 명'), 1);
    // ★그리고 **네 번째 아트보드**가 같은 문자열을 들고 있었다 — `14e`(R6 · **review 미실시**).
    //   충돌 뿌리는 `14b`·`14c`·`14g` 3장만 덮었다 ⇒ **뿌리의 관측 대상이 문자열의 도달 범위보다 좁았다.**
    assert.equal(count(extractArtboard(prev, '14e') || '', '이 중 한 명'), 1);
  }
  // ★도착 뒤 — 네 장 전부에서 사라졌다. **회신이 `14e` 까지 고쳤다**(우리 뿌리는 3장만 덮었는데도).
  assert.equal(count(LIVE, '이 중 한 명'), 0, '도착 뒤엔 0 이어야 한다');
  assert.equal(count(LIVE, '이 모임에 한 명'), 0);
  assert.equal(count(extractArtboard(LIVE, '14e') || '', '이 판은 불 기운이 몰려 있어요'), 1,
    '`14e` 인용구가 새 문장으로 동기화돼 있어야 한다(Q4 → S4 예측 자리 · ★요청 밖 예고 3연속)');
  /* ★★2026-08-21(지시 0068 조건 1ⓑ) — **`14e` 를 뿌리 범위에 넣었다.** 위 발견의 처분이다.
   *   ⚠️ **`review` 는 여전히 `미검토`다** — 한 줄(인용구)만 읽었지 전 문장 검토를 안 했다.
   *   ★**넣자마자 닫혔다**(회신이 그 장까지 고쳤다). 그래도 넣는 이유는 닫기 위해서가 아니라
   *   **다음에 같은 계열이 이 장에 오면 누가 보는지**를 정해 두기 위해서다. */
  const e = ART_REVIEW['14e'];
  assert.ok(e, '`14e` 가 뿌리 범위에 들어와 있어야 한다');
  /* ★2026-11-10(0411 RV) — `14e` 는 0411 §5 W2 판독(제목층·라벨층 전 문장)으로 `충돌` 이 됐다 → `partialRead` 는 걷었다. */
  assert.equal(e.review, '통과', '0411 §5 가 충돌로 올렸고 RV4(2026-11-13)가 22d 반입 뒤 통과로 옮겼다');
  assert.equal(e.partialRead, undefined, '부분 판독 표지는 전 문장 판독이 오면 걷는다');
  const k = e.conflicts.find((x) => x.root === '소집단-잔여재식별');
  assert.ok(k && k.closed, '`14e` 의 뿌리 항목이 닫혀 있어야 한다(문구가 이미 고쳐졌다)');
  assert.match(k.closedWhy, /Q4|예측/, '★이 장은 니들이 없었다 — **예측으로** 확인했다는 사실이 사유에 있어야 한다');
  assert.match(k.note, /네 번째 집/, '왜 늦게 들어왔는지가 기록에 남아야 한다');
});

/* ══ 선언 신선도 · 묶임 후보 (2026-08-18 신설 · 지시 0032 조건 1·2) ═══════════
 * ★**원래 결함 4건을 첫 테스트 케이스로**(조건 1ⓕ) — `13c`(`6:00`·`아침 8시`) · `13e`(`그냥 오늘
 *   하루 전체`·`조금 더 자세히`). 이 넷은 `request-probe` 가 **이미 ✅ 반영으로 세고 있는데**
 *   `ART_REVIEW` 는 아직 인용한다. 두 도구가 같은 문자열을 반대로 알고 있었다.
 */

test('S1 원래 결함 4건 — 컴프에 없다고 선언한 문자열이 정본에 살아 있다(주입 없음)', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  const a = staleDeclAudit(rows, REQUESTS, LIVE);
  // 원래 결함 4건이 전부 잡히는가 — 니들 이름으로 확인한다(항목 수가 바뀌어도 이건 남아야 한다).
  const live = a.hits.filter((h) => !h.exempt).map((h) => `${h.art}:${h.needle}`);
  for (const want of ['13c:6:00', '13c:아침 8시', '13e:그냥 오늘 하루 전체', '13e:조금 더 자세히']) {
    assert.ok(live.includes(want), `원래 결함을 못 잡았다: ${want} — 잡힌 것: ${live.join(' / ')}`);
  }
  // ⓒ 갈라 센다 — `note`(review 근거)는 판정의 근거가 썩은 것이다.
  assert.ok(a.noteRot.length >= 1, 'review 근거 부패가 0 이면 이 검사는 아무것도 안 본 것이다');
  assert.deepEqual(a.noteItems.sort(), ['13c·note', '13g·note']);
});

test('S2 이력 인용은 면제 — `13g②` 의 갱신 이력이 실제로 면제된다(조건 1ⓑ)', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  const a = staleDeclAudit(rows, REQUESTS, LIVE);
  const g = a.hits.filter((h) => h.art === '13g' && h.needle === '두 장 동시');
  // ★같은 아트보드 안에서 갈려야 한다 — 이력은 면제되고, review 근거(note)는 안 된다.
  const hist = g.filter((h) => h.field === 'conflicts[1]');
  assert.ok(hist.length >= 1, '13g② 안에 갱신 이력 인용이 있어야 한다');
  assert.ok(hist.every((h) => h.exempt), `13g② 갱신 이력이 면제되지 않았다 — 면제 형식이 틀린 것이다: ${JSON.stringify(hist)}`);
  const note = g.filter((h) => h.field === 'note');
  assert.equal(note.length, 1);
  assert.equal(note[0].exempt, false, 'review 근거까지 면제되면 형식이 너무 넓다 — 정확히 놓치는 자리다');
});

test('S3 면제 형식의 방향 — 표지가 인용보다 **뒤**에 있으면 면제되지 않는다', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  const n = [{ id: 'T', needle: '없는문자열zz', expect: 'absent' }];
  const mk = (text) => [{ art: 'X', reviewNote: text, conflicts: [] }];
  // 표지가 앞 → 면제
  assert.equal(staleDeclAudit(mk('★판정 = 이러이러 · 옛 문구 "없는문자열zz"'), n, 'live')[
    'hits'][0].exempt, true);
  // 표지가 뒤 → 면제 아님(이력은 덧붙는다 — 앞에 오지 않는다)
  assert.equal(staleDeclAudit(mk('"없는문자열zz" 를 읽고 통과 · 나중에 ★판정 = 붙음'), n, 'live')
    .hits[0].exempt, false);
});

test('S4 니들이 아직 컴프에 남아 있으면 세지 않는다 — 맞는 인용은 부패가 아니다', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  const a = staleDeclAudit(rows, REQUESTS, LIVE);
  // `기록`(RC1-b-2)은 라이브에 아직 있다(빈상태 문구) → 부재 니들에서 빠져야 한다.
  assert.ok(a.needlesSkipped >= 1, '아직 남은 니들을 안 걸러내면 맞는 인용을 부패로 센다');
  assert.equal(a.hits.filter((h) => h.needle === '기록').length, 0);
  // live 를 안 주면 아무것도 안 센다(추측으로 세지 않는다).
  assert.equal(staleDeclAudit(rows, REQUESTS, undefined).total, 0);
});

test('S5 묶임 **후보** — 닫힌 이력에서 판정 표지 2개 이상 · 13g③ 이 실물로 잡힌다', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  const b = bundleCandidates(rows);
  // 지시 0050: 29 → **30** — `14f⑥` 이 판정으로 닫히면서 **묶임 후보의 분모**도 같이 늘었다.
  //   ★분모를 안 고치면 「후보 비율」이 조용히 틀린다(분자만 보는 검사가 되는 자리).
  // ★2026-08-20(지시 0064 §1) — 넷을 닫아 분모가 30 → **34**.
  // ★2026-08-21(지시 0068 §1) — 넷을 더 닫고 `14e` 를 넣자마자 닫아 **34 → 39**.
  // ★2026-08-21(지시 0070 §1) — `14g③` 을 닫아 **39 → 40**.
  // ★2026-11-10(0413 RV2) — `13g⑥` 을 닫아 **40 → 41**(분모가 하나 늘었다).
  // ★2026-11-13(RV4) — 열한 충돌을 닫아 **41 → 52**.
  assert.equal(b.closedTotal, 52);
  assert.ok(b.candidates >= 1, '후보가 0 이면 13g② 는 단발이고 이 축은 값이 없다');
  // 감독이 지목한 실물 — 「둘 다 유지」로 닫았다가 0012 에서 「180ms 로 통일」로 정정된 13g③.
  assert.ok(b.shown.some((i) => i.art === '13g' && i.idx === 3), JSON.stringify(b.shown.map((i) => `${i.art}#${i.idx}`)));
  // ⓒ 상한 5 — 넘치면 수만 남긴다(조용히 자르지 않는다).
  assert.ok(b.shown.length <= 5);
  assert.equal(b.candidates, b.shown.length + b.overflow);
  // 열린 충돌은 대상이 아니다(닫힌 이력만 본다).
  // ★2026-11-10(0413 RV2) — 옛 단언은 `13g#2` 를 이름으로 못 박았다(그때 열려 있었다). `13g⑥` 이 닫힌 지금은 후보가 될 수 있으니
  //   **이름이 아니라 성질로** 쓴다: 보인 후보 전부가 실제로 닫힌 충돌이어야 한다.
  for (const i of b.shown) {
    const c = rows.find((r) => r.art === i.art).conflicts[i.idx];
    assert.equal(c.closed, true, `${i.art}#${i.idx} 는 닫힌 이력이어야 후보다`);
  }
});

/* ══ 만료 회수 · 구현됨 분리 · 웨이브 불일치 (2026-08-19 · 지시 0040 조건 2·3·5) ══ */

test('X1 만료 회수 — 사건이 선언되면 면제가 다시 막는다', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  const w = expiryWatch(rows);
  // 13c⑤ 의 사건(다음 legal 회차)이 0040 에서 일어났다고 선언됐다.
  assert.equal(w.expired.length, 1, `회수된 면제: ${JSON.stringify(w.expired)}`);
  assert.equal(w.expired[0].art, '13c');
  assert.ok(w.expired[0].met && w.expired[0].met.at === '2026-08-19');
  // ★그리고 R2 가 빨개진다 — **그게 정상이다**(안 빨개지면 면제가 애초에 아무것도 안 덮고 있었다).
  const c = waveOpenConflicts('R2', rows);
  assert.deepEqual({ open: c.open, blocking: c.blocking, exempt: c.exempt }, { open: 1, blocking: 1, exempt: 0 });
  assert.equal(waveConflictGate('R2', rows).length, 1);
});

test('X2 회수 규칙 — 사건형/날짜형/미선언을 가른다 · 원 선언은 안 지운다', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  // 사건 선언이 없으면 면제가 유지된다(회수는 선언으로만).
  assert.equal(exemptionExpired({ blocking: false, untilKind: '사건', until: 'x' }), false);
  assert.equal(exemptionExpired({ blocking: false, untilKind: '사건', until: 'x', untilMet: { at: 'y' } }), true);
  // 날짜형은 기계가 본다.
  assert.equal(exemptionExpired({ blocking: false, untilKind: '날짜', until: '2026-01-01' }, '2026-08-19'), true);
  assert.equal(exemptionExpired({ blocking: false, untilKind: '날짜', until: '2099-01-01' }, '2026-08-19'), false);
  // 면제가 아닌 것은 회수 대상이 아니다.
  assert.equal(exemptionExpired({ untilMet: { at: 'y' } }), false);
  // ★원 선언 보존 — `until`·`why` 가 그대로 있어야 만료가 이력이 된다(삭제가 아니라).
  const { rows } = matrix(LIVE);
  const k = rows.find((r) => r.art === '13c').conflicts.find((x) => x.untilMet);
  assert.ok(k.until && k.why, '원 선언을 지우면 만료가 삭제가 된다');
  assert.equal(k.blocking, false, '`blocking:false` 선언도 남는다 — 회수는 파생 판정이다');
});

test('X3 `구현됨` 이 두 출처를 갈라 센다(표 ⑩ 재발 처방)', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  const c = counts(rows);
  assert.equal(c['구현됨(미러)'], 32);
  /* ★★2026-08-22 — **0 → 1.** `14c-2`(빈 자리 카드)를 미러 없이 **선언**으로 등재했다.
   *   `0040` 이 이 칸을 가른 뒤 **오른쪽에 값이 들어온 첫 사례**다. 앞 판 주석은
   *   「지금은 선언만으로 구현됨인 행이 없다」였고 — 그 「지금」이 끝났다. */
  /* ★2026-08-26 — **1 → 2.** `5a-2`(돌려 쓰기)를 배선하고 **미러 없이 선언**으로 올렸다.
   *   ⚠️**미러를 다시 만들어 만든 「구현됨」이 아니다**(지시 0096 조건 3ⓕ) — 움직인 것은 제품이다.
   *   ★이 칸이 늘어난다는 것은 **컴프 대조 축 밖의 구현이 는다**는 뜻이기도 하다 — 좋은 일만은 아니다. */
  /* ★2026-11-14 — **2 → 3.** `14a`(큐 · R4-14a)를 `web/boardQueue.js` 로 **미러 없이 선언**으로 올렸다(선언 부패 FAIL 이 미구현을 막았다). */
  /* ★2026-11-14 — **3 → 5.** `14b`(플립 · R4-14b · `web/boardFlip.js`) · `14c`(Echo · R4-14c · `web/boardEcho.js`)도 **미러 없이 선언**으로 올렸다. */
  /* ★2026-11-14 — **5 → 6.** `14g`(낭독 · R4-14g · `web/boardRecital.js`)도 **미러 없이 선언**으로 올렸다. */
  /* ★2026-11-14 — **6 → 8.** `14d` · `14j`(Event · R6b · `web/boardEvent.js`)도 **미러 없이 선언**으로 올렸다. */
  /* ★2026-11-14 — **8 → 10.** `14e` · `14i`(Replay · R6c · `web/boardReplay.js`)도 **미러 없이 선언**으로 올렸다. */
  /* ★2026-11-14 — **10 → 11.** `14f`(봉인 · R6d · `web/boardSeal.js`)도 **미러 없이 선언**으로 올렸다. */
  assert.equal(c['구현됨(선언)'], 13,'미러 없이 선언으로 구현됨인 행 — `14c-2`(첫) · `5a-2`(둘째) · `14a`(셋째) · `14b`(넷째) · `14c`(다섯째) · `14g`(여섯째) · `14d`(일곱째) · `14j`(여덟째) · `14e`(아홉째) · `14i`(열째) · `14f`(열한째)');
  assert.deepEqual(rows.filter((r) => r.status === '구현됨(선언)').map((r) => r.art).sort(),
    ['13j', '14a', '14b', '14c', '14c-2', '14d', '14e', '14f', '14g', '14h', '14i', '14j', '5a-2'].sort(),
    '★어느 행인지 이름으로 박는다 — 수만 보면 다른 행으로 바뀌어도 모른다');
  assert.ok(!('구현됨' in c), '옛 이름이 남아 있으면 두 출처가 다시 뭉친다');
  // ★선언으로 `구현됨` 을 적으면 **다른 값**으로 잡힌다(0039 의 32→33 이 이제 갈린다).
  const mutated = ART_STATUS.map((s) => (s.art === '13f' ? { ...s, status: '구현됨' } : s));
  const c2 = counts(matrix(LIVE, mutated).rows);
  assert.equal(c2['구현됨(미러)'], 32, '미러 실측은 안 움직인다');
  assert.equal(c2['구현됨(선언)'], 14, '선언은 선언 칸으로 간다(`14c-2`·`5a-2`·`14a`·`14b`·`14c`·`14g`·`14d`·`14j`·`14e`·`14i`·`14f`·`13j`·`14h` + 뮤테이션한 `13f`)');   // ★0450 — 11 → 13 + 1
  // 13f 는 승격 안 함(조건 3ⓓ)
  assert.equal(rows.find((r) => r.art === '13f').status, '미이식');
});

test('X4 웨이브 불일치가 해소돼도 근거는 안 지운다 — 그리고 다른 축이 드러난다', () => {
  // ★2026-08-19(지시 0048 §1) — 감독이 `14f` 정본을 **R6** 로 판정했다.
  //   옛 판은 「불일치 1건 · 멤버십 무접촉」을 잠갔다. 이제 **해소**가 정본이므로
  //   잠글 것은 「0이 됐다」가 아니라 **「0이 됐는데 근거가 남아 있다」**이다.
  assert.equal(WAVE_CONFLICTS.length, 0, '감독 판정으로 해소됐다');
  assert.equal(WAVE_CONFLICTS_RESOLVED.length, 1, '수가 0이 됐다고 근거까지 지우면 다음 회차가 다시 묻는다');
  const c = WAVE_CONFLICTS_RESOLVED[0];
  assert.equal(c.art, '14f');
  assert.equal(c.was, 'R4');
  assert.equal(c.now, 'R6');
  assert.ok(c.frozenCite && c.compCite, '양쪽 원문이 없으면 이력이 아니다');
  assert.match(c.by, /0048/);
  // 멤버십이 실제로 옮겨졌다 — 등재만 하던 옛 규율과 갈리는 지점이다.
  // ★2026-08-20(지시 0062 §1) — `0058` 이 옮겼던 합류 3부작을 **되돌렸다**(반증: 도착 0). 선언은 원래 자리다.
  // ★2026-08-22 — `14c-2`(빈 자리 카드) 도착으로 R4 가 넷 → 다섯. **판정이 아니라 id·내용 파생**이다.
  assert.deepEqual(WAVE_ARTBOARDS.R4, ['14a', '14b', '14c', '14c-2', '14g']);
  assert.ok(WAVE_ARTBOARDS.R6.includes('14f'));
  assert.equal(WAVE_ARTBOARDS.R6.length, 8);
  // 이동 이력은 **수가 바뀌어도 근거를 안 지운다**(WAVE_CONFLICTS_RESOLVED 선례).
  assert.equal(WAVE_MOVES_RESOLVED.length, 1);
  assert.deepEqual(WAVE_MOVES_RESOLVED[0].arts, ['13j', '13k', '14h']);
  assert.equal(WAVE_MOVES_RESOLVED[0].was, 'R6');
  assert.equal(WAVE_MOVES_RESOLVED[0].now, 'R4');
  assert.equal(WAVE_MOVES_RESOLVED[0].approximate, true, '★어림이라고 적혀 있어야 한다(인용 선언이 아니다)');
  assert.ok(WAVE_MOVES_RESOLVED[0].evidence.length >= 3, '인용 근거 3줄');
  assert.ok(WAVE_MOVES_RESOLVED[0].counterEvidence.length >= 2, '★반대 재료도 같이 남긴다(14d 로스터·13f 예시 이름)');
  // ★★**이동 → 반증 → 되돌림**이 한 항목이다 — 이동을 지우면 다음 회차가 같은 이동을 또 한다.
  const rv = WAVE_MOVES_RESOLVED[0].reverted;
  assert.ok(rv, '되돌림이 기록돼 있어야 한다');
  assert.equal(rv.to, 'R6');
  assert.match(rv.by, /0062/);
  assert.match(rv.refutedBy, /도착 0/, '반증 근거는 0061 의 도착 관측이다');
  assert.match(rv.why, /자리가 아니라/, '틀린 것이 자리가 아니라 근거였다는 문장');
  // 근거 미상은 **안 지워진다** — 14f 하나만 동결이 아트보드 수준으로 짚었다.
  assert.deepEqual([...WAVE_RATIONALE_UNKNOWN], ['R6']);
  // ★2026-08-20(지시 0056 §2) — 감독이 `14d` 의 근거를 확인했다(동결 `:188` 「G-5 판 구성 진단」 ↔
  //   컴프 「나무 기운이 4명 — 숲 같은 판이에요」 · **낱말이 아니라 동작**). **공백 1 해소.**
  assert.deepEqual(WAVE_RATIONALE_KNOWN.R6, ['14f', '14d']);
  // ★불일치를 0 으로 만들었더니 **공백** 축이 드러났다(조건 1ⓓ 「아니면 다른 게 있다」).
  assert.equal(WAVE_DECL_GAPS.length, 1);
  assert.equal(WAVE_DECL_GAPS[0].wave, 'R7');
  assert.ok(!('R7' in WAVE_ARTBOARDS), '코드엔 R7 이 없다 — 그게 공백의 실체다');
});

test('X5 뿌리 축 — 개수가 아니라 뿌리로 센다 · 판정 난 뿌리도 남는다', { skip: LIVE_MISSING && '컴프 스냅샷 부재' }, () => {
  const { rows } = matrix(LIVE);
  const rt = rootCounts(rows);
  // ★2026-08-19(지시 0050 조건 1) — 감독이 뿌리 「제3자 지목 낭독」을 **둘로 갈랐다**:
  //   A `지목-긍정프레임`(14f · **통과(조건부)**) ↔ B `사실낭독-민감속성`(14a·14b·14c·14g · 충돌).
  //   근거 = 동결 `:170` 의 주어가 **봉인 카드**라 마지막 카드에 안 닿고, `:171` 이 **긍정 프레임 중심 지목을 조건부 허용**한다.
  const b = rt.roots.find((r) => r.root === '사실낭독-민감속성');
  assert.ok(b, 'B 뿌리가 없으면 이 축을 만든 뜻이 없다');
  assert.deepEqual(b.arts, ['14a', '14b', '14c', '14g']);
  /* ★2026-08-20(지시 0064 §1) — B 뿌리의 열림 4 → **2**(`14a②`·`14c⑤` 닫힘). **아트보드 목록은 그대로다** —
   *   닫힌 자리도 그 뿌리의 이력이기 때문이다.
   * ★2026-08-21(지시 0068 §1) — 열림 2 → **1**(`14b③` 닫힘).
   * ★2026-08-21(지시 0070 §1) — 열림 1 → **0**(`14g③` 닫힘). ★**뿌리 B 가 전건 닫혔다** —
   *   자가 갈렸던 그 자리를 **「구간이 정본」**으로 판정해서 닫았다(`SCOPE_CONTRACT`). */
  assert.equal(b.open, 0);
  assert.equal(b.closed, 4);
  const a = rt.roots.find((r) => r.root === '지목-긍정프레임');
  assert.ok(a, '★판정이 난 뿌리는 **없어진 뿌리가 아니다** — 사라지면 「갈랐다」는 사실이 안 보인다');
  assert.deepEqual(a.arts, ['14f']);
  assert.equal(a.open, 0);
  assert.equal(a.closed, 1);
  assert.deepEqual(a.verdicts, ['통과(조건부)']);
  // 갈랐더니 뿌리가 하나 늘었다(3 → 4) · 2026-08-20 에 **신규 뿌리 `소집단-잔여재식별`** 로 **5**.
  /* ★2026-11-10(0411 RV) — 컴프 뿌리 5 → **7**(신규 `소스-어휘-갈림`(14h) · `회고-단정-기간`(13i)) · 열린 뿌리 1 → **4**
   *   (L7 · 소집단-잔여재식별(14d 가 다시 열었다) · 신규 둘). ★닫힌 뿌리가 다시 열릴 수 있다 — 14d 가 같은 뿌리의 새 장이다. */
  assert.equal(rt.rootCount, 8, '0415 RV3 — `회고-단정-기간` 개명(→ `관측-밖-단정`) + 신규 `적중-확인-질문` = 7 − 1 + 2 · 컴프 행만 세면 8 — 코드 뿌리는 다른 행에 산다(아래)');
  // ★2026-08-21 2차(지시 0070 §1) — `사실낭독-민감속성` 도 전건 닫혀 열린 뿌리 2 → **1**(`L7-제목층-비유` 만 남는다).
  /* ★2026-11-13(RV4) — 열린 뿌리 5 → **1**: L7-제목층-비유 · 소집단-잔여재식별(14d) · 관측-밖-단정(13i·14f⑨) · 적중-확인-질문(14c⑧)이
   *   반입본 글자로 전건 닫혀 **`소스-어휘-갈림`(14h · K-036)만** 남는다(`13c`#0 은 뿌리 미선언 — 아래 미선언 수가 든다). */
  assert.equal(rt.openRootCount, 1, '컴프에 열린 뿌리 1 — 소스-어휘-갈림(14h)');
  assert.deepEqual(rt.roots.filter((r) => r.open > 0).map((r) => r.root), ['소스-어휘-갈림'], '열린 뿌리의 이름까지 잠근다(수만 보면 다른 뿌리로 바뀌어도 모른다)');
  const n = rt.roots.find((r) => r.root === '소집단-잔여재식별');
  assert.ok(n, '★닫힌 뿌리는 **없어진 뿌리가 아니다** — 사라지면 「무엇을 닫았는지」가 안 보인다');
  /* ★**아트보드 목록이 늘었다**(3 → 4) — `14e` 를 뿌리 범위에 넣었다(지시 0068 조건 1ⓑ).
   *   ★넣자마자 닫혔지만 **목록에는 남는다** — 그 장이 이 뿌리의 관할이라는 사실이 기록이다. */
  assert.deepEqual(n.arts, ['14b', '14c', '14d', '14e', '14g']);
  assert.equal(n.open, 0, '0411 RV 가 `14d` 이름 칩(B1)으로 다시 열었고 RV4(2026-11-13)가 22f 반입으로 닫았다');
  assert.equal(n.closed, 5);

  /* ★★**코드 뿌리 둘이 새로 섰다**(2026-08-21 · 지시 0068 조건 1ⓒ) — `집계카드-규칙-미배선` · `엔진-지목카드-프레임미판정`.
   *   ⚠️ **`rootCounts(rows)` 는 이 둘을 못 본다** — 아트보드 행만 받기 때문이다.
   *   ★그 사실이 이 회차의 본체다: **등재부가 컴프에만 매달려 있어서 엔진 쪽 위험을 담을 자리가 없었다.** */
  const withCode = rootCounts([...rows, ...CODE_CONFLICTS]);
  /* ★2026-08-21 2차(지시 0070 §1) — 엔진 판정이 코드 뿌리를 **2 → 4** 로 늘렸다:
   *   `엔진-지목카드-프레임미판정`(최고값 3종 · **닫힘**) · **`지목-선정축-결핍`**(신규 · `breaker`·`villain`) ·
   *   **`옵트인-주체가-당사자가-아니다`**(신규 · `villain`) · `집계카드-규칙-미배선`(잠복).
   *   ★**하나를 닫으면서 둘을 열었다** — 판정이 「닫는 일」이 아니라 **「무엇이 남는지 말하는 일」**인 자리. */
  /* ★2026-08-22(지시 0074 §1) — 코드 뿌리 **4 → 6**: `거부가-도착하지-않는다`(분할 · 닫힘) ·
   *   `독립축이라던-것이-타이브레이크였다`(신규 · 열림). ⇒ 전체 뿌리 **9 → 11**. */
  assert.equal(withCode.rootCount, 14, '컴프 8 + 코드 6(0415 RV3)');
  /* ★2026-08-26 — `집계카드-규칙-미배선` 뿌리가 닫혀 열린 뿌리 4 → **3**.
   *   ⚠️ `rootCount` 는 11 그대로 — **판정 난 뿌리도 남는다**(이 검사 이름이 그 말이다). */
  assert.equal(withCode.openRootCount, 3, '컴프 열림 1(소스-어휘-갈림) + 코드 열림 2'); // ★2026-11-13(RV4) 7 → 3
  // ★**닫힌 뿌리도 장부에 남는다** — 사라지면 「무엇을 닫았는지」가 안 보인다.
  // ★2026-08-26 — `집계카드-규칙-미배선` 이 **닫힌 뿌리 쪽으로** 옮겨 왔다(지시 0098 §2ⓐ).
  for (const [r, closedN] of [['엔진-지목카드-프레임미판정', 1], ['지목-선정축-결핍', 2],
    ['거부가-도착하지-않는다', 1], ['집계카드-규칙-미배선', 1]]) {
    const cr = withCode.roots.find((x) => x.root === r);
    assert.ok(cr && cr.open === 0 && cr.closed === closedN, `${r}: 닫힘 ${closedN} 이어야 한다`);
  }
  /* ★**분할의 흔적** — 「거부」와 「동의」가 **다른 뿌리**로 서 있다. 한 뿌리로 되돌아가면 여기서 터진다.
   *   ★한 항목이 두 축을 담고 있으면 절반만 닫히고 **그 닫힘은 거짓이다**(지시 0074 §1ⓑ). */
  assert.ok(withCode.roots.some((x) => x.root === '거부가-도착하지-않는다' && x.open === 0),
    '거부 축은 닫혔다');
  assert.ok(withCode.roots.some((x) => x.root === '옵트인-주체가-당사자가-아니다' && x.open === 1),
    '★동의 축은 **열려 있다** — 거부 수리가 이걸 닫은 것처럼 읽히면 안 된다');
  // ★`집계카드-규칙-미배선` 은 **여기서 뺐다** — 2026-08-26 에 닫혔고 위 닫힘 목록으로 옮겼다.
  for (const r of ['옵트인-주체가-당사자가-아니다', '독립축이라던-것이-타이브레이크였다']) {
    const cr = withCode.roots.find((x) => x.root === r);
    assert.ok(cr, `${r} 뿌리가 없다`);
    assert.ok(cr.open >= 1, `${r} 는 열려 있어야 한다`);
    assert.ok(cr.arts.every((a) => a.startsWith('engine/') || a.startsWith('web/')),
      `${r} 는 코드에 산다 — ${cr.arts.join(',')}`);
  }
  // 걸침·가로지름이 **출력이 말하게** 되어 있나(0048 조건 3ⓑ).
  assert.ok(rt.spanning.some((r) => r.root === '사실낭독-민감속성'));
  // ★갈랐더니 **B 는 웨이브를 안 가로지른다**(넷 다 R4) — 가로지름은 **덜 갈라서 생긴 것**이었다.
  assert.deepEqual(b.waves, ['R4']);
  assert.ok(!rt.crossWave.some((r) => r.root === '사실낭독-민감속성'));
  assert.ok(rt.crossWave.some((r) => r.root === 'L7-제목층-비유'), 'L7 은 여전히 R4·R6 를 가로지른다');
  // 개수 ≠ 뿌리. 이 부등호가 깨지면 축이 무의미해진다.
  // ★2026-08-21 — 열림 9 → **5** 로 줄면서 이 부등호가 **아슬아슬해졌다**(뿌리 5 < 열림 5 가 아니다).
  //   ⇒ 부등호가 아니라 **관계를 적는다**: 뿌리는 열림보다 많을 수 없다(한 뿌리에 여러 충돌이 붙으므로).
  assert.ok(rt.openRootCount <= rt.open, `열림 ${rt.open} · 열린 뿌리 ${rt.openRootCount}`);
  assert.equal(rt.open, 2); // ★2026-11-13(RV4) 13 → 2 — 열한 충돌이 반입본 글자로 닫혔다(남은 둘 = 13c#0 · 14h#0)
  /* ★소급 안 했다는 것을 **수로** 남긴다 — 옛 29 는 그대로 root 없음이고,
   *   **root 를 가진 닫힘은 10 → 11**(+`14g③`). 소급분은 여전히 0. */
  assert.equal(rt.closedTotal, 52); // ★2026-11-13(RV4) 41 → 52 — 열한 충돌 닫힘
  assert.equal(rt.closedRooted, 22, '옛 29 는 root 가 없다 — 소급은 여전히 0 (RV4 의 열하나는 전부 root 를 가진다: 11 → 22)');
  assert.equal(rt.unrooted, 1, '열린 이력 중 root 미선언 1건(13c⑤) — 세고 있다'); // ★2026-11-10(0413 RV2) 2 → 1 — 13g⑥ 이 닫혀 열린 이력에서 빠졌다
});

test('X6 읽고 찾은 충돌은 「미검토」가 아니다 — 막힘으로 뜬다', { skip: LIVE_MISSING && '컴프 스냅샷 부재' }, () => {
  // ★0046 조건 3 이 가르려던 둘이 정확히 여기서 뭉칠 뻔했다:
  //   `충돌` 을 `통과 계열이 아님` 으로만 보면 **읽고 등재한 직후에도 「아직 안 열었다」**로 찍힌다.
  const { rows } = matrix(LIVE);
  /* ★2026-08-20(지시 0062 §1) — **되돌림 뒤 상태가 원래대로 복귀한다.**
   *   `0058` 이 합류 3부작을 R4 로 옮기자 R4 가 **「막힘」 → 「미검토」**가 됐고(안 읽은 3장),
   *   `0062` 가 되돌리자 **「막힘」으로 복귀**했다. ★이 왕복이 **되돌림이 완전했다는 증거**다 —
   *   상태 계산에 흔적이 남았다면 여기서 「미검토」로 남았을 것이다(감독 예상 「가」의 그 자리). */
  /* ★★2026-08-22 — **R4 가 `막힘` → `미검토` 로 돌아갔다.** `14c-2` 가 도착했는데 **아직 안 읽었다.**
   *   ★이것이 이 축의 값이다 — 「읽었더니 걸린다(막힘)」와 「아직 안 열었다(미검토)」를 가르는 자리이고,
   *   **새 장이 오면 웨이브는 다시 미검토로 내려간다**(0058→0062 의 왕복과 같은 형태 · 그때는 이동, 이번엔 도착).
   *   ⚠️ **충돌 4는 그대로다** — 읽은 넷의 이력은 안 지워진다. */
  /* ★★2026-11-10(0411 RV) — **R4·R6 이 `미검토` → `막힘`.** `14c-2` 를 포함해 R4 5장·R6 8장을 **전부 읽었다**(미검토 0).
   *   ★「안 읽었다」가 사라지고 남은 것은 **읽었더니 걸리는 것**뿐이다 — 이 축이 갈라 보여 주려던 그 상태다.
   *   R4 막힘 = 14b·14c(RV 재독이 찾은 `기운`·`판`) · 14g(`장`) → 충돌 3 / R6 막힘 = 14d·14e·14f·14h 4장 충돌(열린 충돌 5). */
  /* ★★2026-11-13(RV4 · 0428 §5 행 2) — **R4 가 `막힘` → `착수 가능`.** 갈음 판(22a·22b·22c) 반입으로 14b·14c·14g 의 열린 충돌이 닫혔다.
   *   R6 은 막힘 유지 — 충돌 4장 → **1장(14h 하나 · K-036)**. R6b·c·d 가 14h 때문에 R6 전체 게이트에 막히는 갈라 열기는 R4 끝 감독 회차 몫. */
  const r4 = waveStatus('R4', rows);
  assert.equal(r4.state, '착수 가능', '★충돌이 전부 닫혔다 — 읽었고 걸리는 것이 없다');
  assert.equal(r4.unreviewed, 0, '`14c-2` 도 읽었다(§5 표 통과)');
  assert.equal(r4.conflicted, 0, '충돌 0');
  const r6 = waveStatus('R6', rows);
  assert.equal(r6.state, '막힘');
  assert.equal(r6.unreviewed, 0);
  assert.equal(r6.conflicted, 1, '충돌 1장 = 14h 하나(K-036 · 열린 충돌 1건)');
  // 뮤테이션 — `14c-2` 를 도로 `미검토` 로 바꾸면 R4 가 「미검토」로 간다(검출력 확인).
  const back = rows.map((r) => (r.art === '14c-2' ? { ...r, review: '미검토' } : r));
  assert.equal(waveStatus('R4', back).state, '미검토');
});

test('X7 R4·14f 충돌은 정본을 인용한다 — 새 계약을 쓰지 않는다', { skip: LIVE_MISSING && '컴프 스냅샷 부재' }, () => {
  const { rows } = matrix(LIVE);
  const arts = ['14a', '14b', '14c', '14f', '14g'];
  for (const a of arts) {
    const r = rows.find((x) => x.art === a);
    /* ★2026-11-10(0411 RV) — `14a` 는 전 문장 재독으로 `통과`(이력 둘 전부 닫힘 · 열린 0). 이력은 안 지운다 — 아래 검사가 그대로 돈다. */
    /* ★2026-11-13(RV4) — 다섯 장 전부 `통과`(열린 충돌 0). 이력은 안 지운다 — 아래 검사가 그대로 돈다. */
    assert.equal(r.review, '통과', `${a}: 상태가 기대와 다르다`);
    assert.ok(r.conflicts.length, `${a}: 충돌이 비었다`);
    for (const k of r.conflicts) {
      assert.ok(k.root, `${a}: root 미선언`);
      if (k.closed) {
        /* ★★**닫힘에는 두 종류가 있다**(2026-08-20 · 지시 0064 §1 이 넷을 닫으면서 드러났다):
         *   ① **판정으로 닫음** — 조건부 통과라 `standing`(유지되는 동안만 통과)이 따라붙는다(`14f⑥`).
         *   ② **소멸 조건 충족으로 닫음** — `closeWhen` 이 실제로 충족돼 닫혔다. 그때는 `standing` 이
         *      아니라 **`closedWhy`**(회신 원문 + 니들 id)가 근거다.
         *   ★1판은 ①만 알아서 ②를 「상시 조건이 없다」로 잡았다 — **분류가 하나 모자랐던 것**이다. */
        assert.ok(k.verdict, `${a}: 닫혔는데 판정이 없다`);
        /* ★★**닫힘 종류가 셋이 됐다**(2026-08-21 · 지시 0068 §1). 1판은 둘(판정 `standing` / 소멸 조건 `closeWhen`),
         *   2판에서 **복합 조건(`closeWhenAll`)으로 닫힌 것**이 생겼다.
         *   ★또 **분류를 늘린다 — 느슨하게 하지 않는다**(`X7` 이 이 수법으로 두 번째 살아난다).
         *   어느 경우든 **`closedWhy` 는 반드시 있다** — 그것이 이 단언의 본체다. */
        /* ★2026-11-13(RV4) — **닫힘 종류가 넷이 됐다**: ④ 반입본 글자로 닫음(`closedNeedles` — 원천이 라이브가 아니라 반입본이라 `closeWhen` 이 없다).
         *   분류를 늘리되 `closedWhy` 는 여전히 필수다 — 그리고 `closedNeedles` 는 별도 축(`closedNeedlesAudit`)이 반입본에서 다시 잰다. */
        assert.ok(k.standing || ((k.closeWhen || k.closeWhenAll || k.closedNeedles) && k.closedWhy),
          `${a}: 닫힘 근거가 없다 — 판정이면 \`standing\`, 소멸 조건이면 \`closedWhy\` 가 있어야 한다`);
        if (k.closedWhy) assert.ok(/니들|R4-|RC/.test(k.closedWhy), `${a}: 닫힌 사유에 니들 id 가 없다`);
        continue;
      }
      /* §4 규율 — 열린 충돌은 소멸 조건을 **반드시** 선언한다. 종류는 **셋**이다
       *   (2026-08-21 · 지시 0066 조건 3 에서 셋째가 생겼다 — 1판은 둘만 알아서 승격을 「미선언」으로 잡았다.
       *    ★**넓히는 것이지 푸는 것이 아니다**: 아래에서 `closeWhenAll` 도 앵커·산문 요건을 똑같이 받는다). */
      assert.ok(k.closeWhen || k.closeWhenNone || k.closeWhenAll, `${a}: 소멸 조건 미선언`);
      // 표 ㉓ — absent 니들은 앵커 없이는 증거가 아니다.
      if (k.closeWhen && k.closeWhen.expect === 'absent') assert.ok(k.closeWhen.anchor, `${a}: absent 앵커 없음`);
      if (k.closeWhenAll) {
        assert.ok(k.closeWhenAll.length >= 2, `${a}: \`closeWhenAll\` 인데 조건이 둘 미만이다 — 그러면 \`closeWhen\` 을 써라`);
        for (const c of k.closeWhenAll) {
          if (c.code) { assert.ok(c.code.file && c.code.symbol && c.code.testFile, `${a}: 코드 조건이 덜 찼다`); continue; }
          if (c.expect === 'absent') assert.ok(c.anchor, `${a}: closeWhenAll absent 앵커 없음`);
        }
        // ★**승격은 이력을 남긴다** — 산문으로 「못 본다」고 적었던 근거와, 그것이 왜 바뀌었나.
        assert.ok(k.closeWhenAllWas && k.closeWhenAllWasWhy,
          `${a}: 승격했는데 옛 \`closeWhenNone\` 과 승격 사유가 없다 — 「못 본다」가 왜 「보인다」가 됐는지가 근거다`);
      }
    }
  }
  // 인용이 실제로 정본을 가리키나 — 동결 :170 · 불변 6·7 계열 낱말이 본문에 있어야 한다.
  const all = arts.map((a) => rows.find((x) => x.art === a).conflicts.map((k) => k.note).join(' ')).join(' ');
  assert.match(all, /:170/);
  assert.match(all, /불변 6/);
  assert.match(all, /불변 7/);
  assert.match(all, /lumi-plan-v2\.md:277/);
  // ★0050 §1 판정의 **세 근거**가 note 에 그대로 있나 — 요약하면 다음 회차가 다시 원문을 연다.
  assert.match(all, /:165/);
  assert.match(all, /:171/);
  assert.match(all, /:167/);
  assert.match(all, /주어가 봉인 카드/);
  // ★컴프 원문을 요약하지 않고 그대로 들고 있나(0048 조건 4ⓑ 의 코드측 잠금).
  assert.match(all, /민수님 덕분에 완성됐네요/);
  assert.match(all, /250ms 크로스페이드/);
});

test('X8 등재한 소멸 조건이 실제로 컴프를 겨눈다 — ★닫힌 것은 빼고 본다', { skip: LIVE_MISSING && '컴프 스냅샷 부재' }, () => {
  /* ★`closeWhen` 이 오타면 「부재 = 충족」으로 **조용히 닫힌 것처럼** 보인다. 그래서 **앵커가 실제로 있는지**를
   *   먼저 잠근다(그건 재임포트와 무관하게 늘 참이어야 한다).
   * ★★2026-08-20 재임포트 — 니들 셋이 **실제로 사라졌다**(충족). 「전부 미충족」은 이제 거짓이므로
   *   **어느 셋이 충족됐는지**를 이름으로 잠근다. 초록으로 덮지 않고 **뒤집힌 자리를 적는다.** */
  /* ★2026-08-20(지시 0064 §1) — 그 셋은 **닫혔다**. 닫힌 항목은 `closeWhenAudit` 가 안 세므로
   *   여기 남는 것은 **열린 것뿐**이고, 열린 것은 전부 **미충족**이어야 한다(다시 「전부 미충족」이다).
   *   ★수가 아니라 **상태가 돌아온 것**이다 — 판정이 왔기 때문이지 컴프가 되돌아간 게 아니다. */
  const { rows } = matrix(LIVE);
  /* ★★**버킷이 둘이었는데 셋이 됐다**(2026-08-21). 1판은 「닫힘(충족)」과 「열림(미충족)」만 알았다.
   *   RC12 도착으로 **열려 있는데 충족된 것**이 생겼다 — 판정이 아직 안 온 자리다.
   *   ★그 셋째를 안 만들면 이 검사는 「니들이 컴프에 없다」로 **정상 상태를 결함이라 부른다.**
   *   (`X7` 이 닫힘 분류를 하나 늘려 살아난 것과 **같은 형태**다.) */
  let openUnmet = 0, closedMet = 0, openMet = 0, meterClosed = 0;
  for (const a of ['14a', '14b', '14c', '14f', '14g']) {
    for (const k of rows.find((x) => x.art === a).conflicts) {
      if (!k.closeWhen) continue;
      const v = evalCloseWhen(k.closeWhen, LIVE);
      assert.equal(v.anchored, true, `${a}: 앵커가 컴프에 없다 — ${k.closeWhen.anchor}`);
      if (k.closed) {
        /* ★★**닫힘에 넷째 경우가 생겼다**(2026-08-21 · 지시 0070 §1). 1판은 「닫혔으면 이 자로도 충족」이었고
         *   그건 **두 도구가 같은 자를 쓸 때만** 참이다.
         *   `14g③` 은 **구간 자로 충족**(그 장 안 0회)이라 닫혔는데, 이 감사는 **앵커가 산문이라 전역으로 폴백**해
         *   3회로 읽는다. ⇒ **닫힘 ≠ 이 자로 충족.**
         *   ★**느슨하게 하지 않는다** — 그런 닫힘은 **`closedWhy` 가 구간 계약을 인용해야** 통과시킨다.
         *   (`X7` 이 두 번 쓴 수법과 같다: 분류를 늘리고, 늘린 분류에 **더 무거운 요구**를 붙인다.) */
        if (!v.ok) {
          const scoped = scopedCountOf(LIVE, `id="${a}"`, k.closeWhen.needle);
          const sOk = scoped === null ? null : (k.closeWhen.expect === 'absent' ? scoped === 0 : scoped > 0);
          assert.equal(sOk, true,
            `${a}: 닫혔는데 **어느 자로도** 충족이 아니다 — 닫은 근거가 뭔가(전역 ${v.count} · 구간 ${scoped})`);
          assert.match(k.closedWhy || '', /구간/,
            `${a}: **자가 갈린 채 닫았으면** \`closedWhy\` 가 「구간이 정본」을 인용해야 한다`);
          assert.match(k.closedWhy || '', /0034|SCOPE_CONTRACT/,
            `${a}: 구간이 정본이라는 **근거 출처**(0034/계약 선언)를 사유에 적어라`);
          meterClosed += 1;
          continue;
        }
        // ★닫힌 것은 **충족돼서 닫힌 것**이다 — 니들이 없는 게 정상이고, 그 사실을 여기서 확인한다.
        closedMet += 1;
        continue;
      }
      if (v.ok) { openMet += 1; continue; }          // ← 셋째 버킷: 판정 대기(`C3` 가 외친다)
      assert.ok(v.count > 0, `${a}: 니들이 컴프에 없다 — ${k.closeWhen.needle}`);
      openUnmet += 1;
    }
  }
  /* ★2026-08-21(지시 0068 §1) — `14b③` 이 **열린 채 충족** → **닫힘**. 닫힌 소멸 조건 4 → **5**.
   * ★2026-08-21 2차(지시 0070 §1) — `14g③` 닫힘. **이 자로는 미충족**이라 넷째 칸(`meterClosed`)으로 간다. */
  /* ★★2026-08-25 RC15 재임포트 — **자가 갈린 닫힘이 스스로 풀렸다**(`meterClosed` 1 → 0 · `closedMet` 5 → 6).
   *   `14g③` 은 앵커가 산문이라 **전역으로 폴백**해 3회로 읽혔는데, RC15 가 그 장의 문구를
   *   「늦게 자는」 → 「불 기운」으로 바꾸면서 **전역 계수도 0 이 됐다.**
   *   ★**우리가 자를 고친 게 아니라 대상이 바뀌어 두 자가 같은 답을 내게 됐다** —
   *   ⚠️ 그러니 **「자가 갈리는 문제가 해결됐다」로 읽으면 안 된다**(산문 앵커의 폴백은 그대로다).
   *   ★자가 다시 갈릴 수 있고, 그때 `meterClosed` 가 다시 선다. */
  assert.equal(closedMet, 6, '이 자로도 충족된 닫힘 6건(RC15 로 `14g③` 이 합류)');
  assert.equal(meterClosed, 0, '★자가 갈린 채 닫힌 것 0 — **문구가 바뀌어** 두 자가 같은 답을 낸다(자를 고친 게 아니다)');
  /* ★2026-11-10(0411 RV) — 열린 미충족 **2 → 5**: `14b⑬`·`14c⑦`(환호/Echo 카드 제목 `불 기운이 몰려 있어요`) · `14f⑧`(`한 장은 안 열었어요`).
   *   니들은 전부 컴프에 **있다**(앵커 실재 · 아직 안 고쳐진 것이 정상). `14e`·`14d`·`14h`·`13i` 는 이 감사 대상 5장 밖이다(좁힌 범위). */
  /* ★2026-11-13(RV4 · 0428 §5 행 2) — 열린 미충족 **8 → 0**: 그 여덟(14b⑬ · 14c⑦⑧ · 14f⑦⑧⑨ · 14g⑨⑪)이 반입본 글자로 닫혀
   *   `closeWhen` → `closeWhenWas` 로 내려갔다(라이브는 아직 옛 글자라 이 자의 「충족」이 아니다 — 닫힘의 원천은 반입본 `closedNeedles`).
   *   ⚠️ **이 감사의 관측 범위는 라이브 자뿐이다** — 반입본으로 닫은 11 은 여기 안 센다(`closedNeedlesAudit` 가 따로 잰다 · 아래 RV4 시험). */
  assert.equal(openUnmet, 0, '열린 미충족 0 — RV4 가 여덟을 닫았다(8 → 0) · 절대수로 찍는다');
  assert.equal(openMet, 0, '판정이 와서 「열린 채 충족」이 0 이 됐다');
  assert.equal(openUnmet + openMet + closedMet + meterClosed, 6,
    '합 항등 — 열린 0 + 닫힌 6. 어느 하나가 조용히 빠지지 않는다');
});

test('X9 상시 조건은 `closeWhen` 과 다른 축이다 — 그리고 대리 지표라는 것을 말한다', { skip: LIVE_MISSING && '컴프 스냅샷 부재' }, () => {
  const { rows } = matrix(LIVE);
  const sa = standingAudit(rows, LIVE);
  assert.equal(sa.items.length, 1);
  const it = sa.items[0];
  assert.equal(it.art, '14f');
  assert.equal(it.verdict, '통과(조건부)');
  assert.equal(it.condition, '긍정 프레임 유지');
  // ★기계가 조건 자체를 보지 **못한다**는 것을 선언이 말해야 한다 — 안 말하면 초록이 보증으로 읽힌다.
  assert.equal(it.machine, false, '「긍정이냐」는 뜻이지 문자열이 아니다');
  assert.equal(it.proxy, true, '대리 지표는 있다 — 판정의 대상이 그대로인가');
  assert.equal(it.held, true, '지금은 근거 문장이 그대로다');
  assert.equal(sa.problems.length, 0);
  // 뮤테이션 — 근거 문장을 지우면 **재검토 신호**가 뜬다(「깨졌다」가 아니라 「근거가 사라졌다」).
  const gone = standingAudit(rows, LIVE.split('민수님 덕분에 완성됐네요').join('민수님 덕분이었어요'));
  assert.equal(gone.items[0].held, false);
  assert.equal(gone.problems.length, 1);
  assert.match(gone.problems[0], /근거 문장이 바뀌었다/);
});

test('X10 선언 공백은 양방향이다 — 한 방향만 보면 침묵이 같아진다', () => {
  const g = declGaps();
  // 동결에만 있다 — R7(코드에 키가 없다).
  assert.equal(g.frozenOnly.length, 1);
  assert.equal(g.frozenOnly[0].wave, 'R7');
  assert.ok(!('R7' in WAVE_ARTBOARDS));
  // 코드에만 있다 — R6 8장 중 동결이 짚은 것은 `14f`·`14d` 둘이다(0056 §2 에서 `14d` 해소).
  // ★되돌림 뒤에도 **공백 수는 그대로다**(0062 조건 1ⓓ) — 옮긴 것은 자리였지 근거가 아니었다.
  assert.equal(g.codeOnly.total, 6, '★자리를 옮겨도 공백은 남는다(0058 조건 2ⓓ)');
  // ★2026-08-20(0052 조건 4ⓐ·ⓒ) — **상한을 풀었다.** 잘려 있던 2건은 `14i`·`14j` 였다.
  assert.equal(DECL_GAP_CAP, Infinity);
  assert.equal(g.codeOnly.shown.length, 6, '전수다 — 자르지 않는다');
  assert.equal(g.codeOnly.overflow, 0);
  assert.ok(g.codeOnly.shown.some((x) => x.art === '14i') && g.codeOnly.shown.some((x) => x.art === '14j'),
    '★잘려 있던 둘이 이제 보인다 — 상한을 푼 것이 실제로 무언가를 드러냈다');
  // ★자르는 기제는 **죽이지 않았다** — 유한 상한을 주면 그대로 센다(검출력 보존).
  assert.equal(codeOnlyGaps(3).shown.length, 3);
  assert.equal(codeOnlyGaps(3).overflow, 3);
  // ★되돌린 뒤엔 여섯이 다시 R6 한 곳이다 — 그래도 **판정 이력은 남는다**(X10-b).
  assert.deepEqual([...new Set(g.codeOnly.shown.map((x) => x.wave))].sort(), ['R6']);
  assert.ok(!g.codeOnly.shown.some((x) => x.art === '14f'), '동결이 짚은 14f 는 공백이 아니다');
  assert.ok(!g.codeOnly.shown.some((x) => x.art === '14d'), '★근거가 확인된 14d 도 이제 공백이 아니다(0056 §2)');
  assert.equal(g.total, 7);
  // ★파생이다 — 손 목록이면 `WAVE_RATIONALE_KNOWN` 을 바꿔도 안 움직인다(그러면 썩는다).
  assert.equal(codeOnlyGaps(99).total, 6);
});

test('X10-b ★감독 판정이 근거 칸에 남는다 — 수는 안 줄고 상태가 갈린다(지시 0056 조건 4)', () => {
  const g = declGaps();
  // 「아직 안 봤다」·「봤고 근거가 없더라」·「보류」가 같은 칸에 있으면 다음 회차가 다시 묻는다.
  // ★2026-08-20(지시 0058 §1) — 보류 3건이 **판정 완료**로 닫혔다(자리는 R4 로 · 공백은 남는다).
  assert.deepEqual(g.judged, { '확정·근거미상': 6, 보류: 0, 미판정: 0 });
  const by = Object.fromEntries(g.codeOnly.shown.map((x) => [x.art, x.verdict]));
  assert.deepEqual(by, { '13j': '확정·근거미상', '13k': '확정·근거미상', '14h': '확정·근거미상',
    '14e': '확정·근거미상', '14i': '확정·근거미상', '14j': '확정·근거미상' });
  // ★`moved` 표시는 **지우지 않는다** — 한 번 옮겼다 돌아온 사실이 근거 칸에 남아야 한다.
  for (const a of ['13j', '13k', '14h']) assert.equal(WAVE_GAP_VERDICTS[a].moved, 'R6 → R4');
  assert.ok(WAVE_MOVES_RESOLVED[0].reverted, '되돌림이 같은 자리에 적혀 있다');
  // 판정마다 **누가·언제** 가 붙는다 — 안 붙으면 다음 회차가 출처를 다시 찾는다.
  for (const x of g.codeOnly.shown) {
    assert.match(x.judgment.by, /005[68]/);
    assert.ok(x.judgment.why && x.judgment.why.length > 10, `${x.art}: 사유가 없다`);
  }
  // 한 몸으로 묶인 짝은 **짝을 적는다** — `14e`↔`14i`, `14j`→`14d`.
  assert.equal(WAVE_GAP_VERDICTS['14e'].pairedWith, '14i');
  assert.equal(WAVE_GAP_VERDICTS['14i'].pairedWith, '14e');
  assert.equal(WAVE_GAP_VERDICTS['14j'].pairedWith, '14d');
  // ★긴장은 **판정이 아니다** — 적어만 둔다(여기서 정하지 않는다).
  assert.match(WAVE_GAP_VERDICTS['13j'].tension, /서버 0/);
  // ★옮겼다가 되돌렸다(0058 §1 → 0062 §1) — 선언은 원래 자리, **이력은 남는다**.
  assert.deepEqual(WAVE_ARTBOARDS.R6, ['13j', '13k', '14h', '14d', '14e', '14f', '14i', '14j']);
});

/* ══ 니들이 대상을 겨눌 수 있나 (2026-08-26 신설 · 지시 0096 조건 2) ═══════════════
 *
 * ★★**실물**: `engine/board.js` 의 소멸 조건이 `canShowAggregateCard` 를 겨누고 있었다.
 *   그 이름은 `tools/aggregate-card-rule.mjs` 에 살고, **`engine/` 은 불변 #1 때문에 `tools/` 를
 *   수입할 수 없다** — 즉 그 니들은 **원리적으로 영원히 미충족**이었다.
 *   배선은 `0082`(2026-08-24)에 끝났는데 축은 두 회차 동안 「안 부른다」고 말했고,
 *   **발주 하나가 그 읽기 위에 세워졌다.**
 *
 * > ★★**검사가 겨눈 이름이 대상이 쓸 수 없는 이름이면, 그 미충족은 관측이 아니다.**
 */
test('N1 ★★코드 소멸 조건의 심볼은 대상 파일이 **쓸 수 있는 이름**이어야 한다', () => {
  /* ★2026-08-26 — **닫힌 것도 본다.** 처음엔 `!k.closed` 로 열린 것만 봤는데,
   *   그 하나를 닫자 **대상이 0 이 되어 이 잠금이 아무것도 안 지키게** 됐다.
   *   ★**닫힌 니들도 이력으로 남고 다음 사람이 그것을 본뜬다** — 겨눔이 틀린 채로 남으면 안 된다. */
  const rules = CODE_CONFLICTS.flatMap((r) => r.conflicts
    .filter((k) => k.closeWhen && k.closeWhen.code)
    .map((k) => ({ art: r.art, closed: Boolean(k.closed), ...k.closeWhen.code })));
  assert.ok(rules.length >= 1, '코드 소멸 조건이 0 이면 이 잠금이 아무것도 안 지킨다');
  for (const c of rules) {
    const src = defaultReadFile(c.file);
    assert.ok(src != null, `${c.file}: 규칙 파일이 없다`);
    // 그 심볼이 이 파일에서 **정의되거나 수입되는가** — 둘 다 아니면 부를 방법이 없다.
    const reachable = new RegExp(`(?:function|const|class)\\s+${c.symbol}\\b`).test(src)
      || new RegExp(`import[^;]*\\b${c.symbol}\\b[^;]*from`).test(src);
    assert.ok(reachable,
      `${c.file} 은 \`${c.symbol}\` 를 정의하지도 수입하지도 않는다 — `
      + '★대상이 쓸 수 없는 이름을 겨눈 니들은 **영원히 미충족**이고, 그 미충족은 관측이 아니다');
  }
});

test('N2 ★판정 대기는 사유와 회차가 **둘 다** 있어야 한다 — 없으면 그냥 FAIL 이다', () => {
  const pend = CODE_CONFLICTS.flatMap((r) => r.conflicts.filter((k) => k.pendingClose));
  for (const k of pend) {
    assert.ok(k.pendingClose.since, '판정 대기에 회차가 없다 — 언제부터 대기인지 모르면 영구 뚜껑이 된다');
    assert.ok(k.pendingClose.why && k.pendingClose.why.length > 30, '사유가 없으면 면제가 아니라 삭제다');
  }
  // ★뮤테이션 — 사유가 없으면 `closeWhenAudit` 이 다시 FAIL 로 낸다(뚜껑이 아니다).
  const fake = [{ art: 'x', conflicts: [{ closed: false, root: 'r', note: 'n',
    closeWhen: { code: { file: 'engine/board.js', symbol: 'aggregateCard', mode: 'called' } },
    pendingClose: { since: '', why: '' } }] }];
  // 시그니처 = (rows, live, readFile, codeRows) — ★인자 자리를 틀리면 이 뮤테이션이 아무것도 안 지킨다.
  const a = closeWhenAudit([], '', defaultReadFile, fake);
  assert.equal(a.pendingClose.length, 0);
  assert.equal(a.problems.length, 1, '사유 없는 판정 대기가 조용히 통과하면 그건 뚜껑이다');
  // 대조군 — 사유·회차를 채우면 판정 대기로 넘어간다(문제 0).
  const good = [{ art: 'x', conflicts: [{ ...fake[0].conflicts[0],
    pendingClose: { since: '0096', why: '사유가 충분히 길게 적혀 있으면 판정 대기로 센다(뚜껑이 아니다)' } }] }];
  const b = closeWhenAudit([], '', defaultReadFile, good);
  assert.equal(b.pendingClose.length, 1);
  assert.equal(b.problems.length, 0);
});

/* ══ 노드 경계 ↔ 문구 경계 (2026-08-26 신설 · 지시 0094 조건 2) ═══════════════════
 *
 * > ★★**노드 경계가 문구 경계와 다르다.** 컴프는 한 문구를 여러 노드로 그리고(굵기 span ·
 * > 낭독 줄바꿈 · 라벨+부연), 그때 **어느 조각도 i18n 값과 같지 않다.**
 * > 노드 통째 일치만 보는 축은 그것을 **원리적으로 못 본다** — 「라벨 0」이 「카피가 없다」로 읽힌다.
 *
 * ★이 축은 **틀/값**(`template-literal`)의 사촌이다 — 둘 다 문자열을 구조로 해석하면서
 *   **구조를 안 본 것**이고, 둘 다 **조용히 통과**한다.
 */

test('J1 ★원래 결함 재현 — 쪼개면 노드 통째로는 안 맞는다(창을 1 로 좁힌 대조군)', () => {
  const html = '<div><span>태어난 시</span><span>(선택)</span></div>';
  const values = new Set(['태어난 시 (선택)']);
  // 옛 동작(창 1 = 노드 통째만) — **못 본다**. 이 줄이 이 검사의 본체다.
  assert.deepEqual(joinedLabels(html, values, 1).joined, []);
  // 새 동작 — 이어 붙여 본다.
  assert.deepEqual(joinedLabels(html, values).joined, ['태어난 시 (선택)']);
});

test('J2 붙이는 방법이 둘이다 — 공백(낭독 줄바꿈) · 붙임(굵기 span 이 문장 중간을 끊음)', () => {
  const sp = joinedLabels('<p><b>불 기운이</b><b>몰려 있어요</b></p>', new Set(['불 기운이 몰려 있어요']));
  assert.deepEqual(sp.detail.map((d) => d.how), ['공백']);
  /* ★첫 판은 `<i>확률</i><i> 말투</i>` 로 썼는데 **공백**으로 잡혔다 — 추출기가 노드마다 `trim()` 을
   *   하므로 앞뒤 공백은 이미 사라진다. ⇒ **붙임이 필요한 자리는 조사·어미가 이어지는 곳**이다
   *   (컴프 `14d` 주석이 실물: 「…같은」/「확률 말투」/「로만, 등급…」). 실물 형태로 고쳤다. */
  const no = joinedLabels('<p><b>확률 말투</b><b>로만</b></p>', new Set(['확률 말투로만']));
  assert.deepEqual(no.detail.map((d) => d.how), ['붙임']);
});

test('J3 ★이미 통째로 맞는 것은 다시 세지 않는다 — 넓힘이 중복을 만들면 수가 부푼다', () => {
  const html = '<div><span>오늘의 나</span><span>홈</span></div>';
  const values = new Set(['오늘의 나', '홈', '오늘의 나 홈']);
  const r = joinedLabels(html, values);
  assert.deepEqual(r.joined, ['오늘의 나 홈'], '통째로 맞던 둘이 다시 들어오면 안 된다');
});

test('J4 ★창은 유한하다 — 그 사실을 수로 든다(상한을 안 적으면 「전부 본다」로 읽힌다)', () => {
  const html = '<p><b>가</b><b>나</b><b>다</b><b>라</b><b>마</b></p>';
  // 5조각을 이어야 맞는 값 — 창 4 로는 **못 본다**. 이것이 이 축의 관측 상한이다.
  assert.equal(MAX_JOIN_WINDOW, 4);
  assert.deepEqual(joinedLabels(html, new Set(['가나다라마'])).joined, []);
  assert.deepEqual(joinedLabels(html, new Set(['가나다라마']), 5).joined, ['가나다라마']);
});

test('J5 ★실측 잠금 — 넓혀서 늘어난 자리는 셋이고 상태 이동은 0 이다', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows } = matrix(LIVE);
  const moved = rows.filter((r) => r.joined > 0).map((r) => [r.art, r.joined]);
  /* ★2026-08-26 전후 실측(`_workspace/0095/matrix-before.txt` ↔ `matrix-after.txt`):
   *   `8b` 라벨 11→12 · `4b` 10→12 · `1d` 36→37. 넓힌 넷 = `태어난 시 (선택)` ×3 + `먼저, 당신을 알려주세요`.
   * ★★**상태는 하나도 안 움직였다** — 셋 다 이미 `구현됨(미러)` 였다.
   *   ⇒ 감독 예상 「가」(**미이식 → 구현됨 3 이상**)는 **반증**이다. 눈먼 자리는 실재했지만
   *   **판정을 가를 수 없는 자리에 있었다** — E버킷 장에는 애초에 i18n 값이 없어서(안 만든 화면이라)
   *   쪼개졌든 아니든 맞을 것이 없다. ★**눈먼 자리의 크기와 그 자리가 판정에 닿는지는 다른 축이다.** */
  // 2026-12-02 (0451③): 4b 2 → 1 — onboarding.title no longer matches the split comp headline.
  assert.deepEqual(moved.sort(), [['1d', 1], ['4b', 1], ['8b', 1]].sort());
  for (const [art] of moved) {
    assert.equal(rows.find((r) => r.art === art).status, '구현됨(미러)',
      '넓힘이 상태를 움직였다면 전후 표를 다시 내고 사유를 하나씩 적어라');
  }
});

/* ══ incoming 축 (2026-09-28 · 0309 §9-4 (b)) ══════════════════════════════════════════
 * ★정본 밖으로 온 판(`_comp-import/incoming/` · 첫 실물 RC16-D `8a`~`8f`)도 **한 행씩** 선다.
 *   v1 컴프에도 `8a`~`8f` 가 있다(**글자가 같은 다른 판**) ⇒ 키는 `요청:판`(`RC16-D:8a`)으로 갈라 둔다. */

const INC_MISSING = !existsSync(join(ROOT, '_comp-import', 'incoming')) && '`_comp-import/incoming/` 부재 — 검사 불가';

test('IN1 ★incoming 판 전수가 선언과 **양방향**으로 맞는다 — 절대수', { skip: INC_MISSING }, () => {
  const m = incomingMatrix();
  assert.deepEqual(m.missingFiles, []);
  assert.deepEqual(m.fails, []);
  console.log('   incoming 판 ' + m.rows.length + ' · 선언 ' + Object.keys(INCOMING_STATUS).length
    + ' · ' + m.rows.map((r) => r.key + '=' + r.status).join(' '));
  assert.equal(m.rows.length, Object.keys(INCOMING_STATUS).length, '★판 수 = 선언 수(양방향)');
  assert.ok(m.rows.every((r) => r.key.includes(':')), 'v1 id 와 섞이지 않게 요청 이름이 붙는다');
});

/* ★★절대수 — 상태별(Phase 2 절차 · 착지하면 이 수가 움직인다 · 사유를 여기 적는다).
 *   2026-09-28 `0309 §9-4 (c)` — `8a`(주사위 걸음 ② 두 상태) · `8b`(걸음 ④ 따로 선 화면)가 **미구현 → 착지**
 *   (`web/screens/v2-today-steps.js` · 잠금 `web/v2TodayFace.test.js` F4·F5). 미구현 3 → 1(`8f` 만 남음 — 대조는 보고에).
 *   ⚠️`착지` 는 「이 판을 코드가 옮겼고 **DOM 시험이 문다**」이다 — 캡처 대조(색·크기)는 별 축이다.
 *   2026-09-28 `0310` — `8f`(궁합 `{score}` 틀 「나의 오늘」)도 **미구현 → 착지**(이행 3687167 · 잠금
 *   `web/v2CoupleScoreLabel.test.js` S1~S3). 착지 2 → 3 · 미구현 1 → 0. */
/* ★2026-09-28 `0311 §12-4` — RC17-E 넷(9a·9b·9c·9d)이 들어오자마자 **착지**(코드가 먼저 섰고 DOM 시험이 문다 ·
 *   이식 대조 = 판 마크업 사실 ↔ 잠금 기대값 · 새로 지을 것 0). 착지 3 → 7 · 판 6 → 10 · 미구현 0 그대로. */
/* ★2026-09-29 `0315 §11-3 1` — RC19-G `11a` 도착 = **미구현**(코드는 아직 `{q1}` · `{interp}` 한 줄 말줄임 · N1 옮김 = §11-3 3).
 *   판 13 → 14 · 미구현 0 → 1. */
/* ★2026-09-29 `0317` 덤 — `11a` **미구현 → 착지**: 도착 때 선언이 틀렸다(N1 은 380a672 로 이미 섰다 · 판 「걸음 1 | {interp}」 ↔
 *   코드 summaryText([stepOneInterp]) · 잠금 web/v2TodayStepOneSummary.test.js M1·M2). 착지 10 → 11 · 미구현 1 → 0. */
/* ★2026-09-30 `0328 §15-1 1` — RC20-H `12a`·`12b` 도착 = **미구현**(카드 틀·{cardMeaning}·캡션 모양 = §15-1 3·4·5).
 *   판 14 → 16 · 미구현 0 → 2. */
/* ★2026-10-01 `0332 §10-2 D1` — RC21-I `13a`~`13f` 여섯 도착 = **미구현**(레일·라벨·드러내기·태어난 시·입력 글자 크기 =
 *   `0332 §3` B2·§9-1 D2~D6 이행 대기). 판 16 → 22 · 미구현 2 → 8. */
/* ★2026-10-01 `0332 §10-2` ⑤ — RC21-I `13a` **미구현 → 착지**(B2 19fc60f · 레일 머리 앞 · 레일→머리 16 · 잠금
 *   `web/v2CoupleRail.test.js` R1~R5). 착지 11 → 12 · 미구현 8 → 7. */
/* ★2026-10-02 `0332 §9-1 D6` — RC21-I `13f` **미구현 → 비화면**(8c 와 같은 꼴 · 7j 덮어쓰기 표 · 읽는 자 = 생성기 ·
 *   잠금 = `tools/measure/0301-tokens-v2-gen.test.mjs` T10~T15). 비화면 1 → 2 · 미구현 7 → 6. */
/* ★2026-10-02 `0332 D5 qa` 틈 5 — RC21-I `13b`(D3 26e371e) · `13c`(D2 6b37faf) · `13e`(D5 4b2d052) **미구현 → 착지**
 *   (셋 다 컴프를 직접 렌더해 잰 값과 대조하는 DOM 잠금 · Roll R0~R7 · StepLabel L0~L4 · Hour H0~H8). `13d` 는 ⓒ 만 섰고
 *   ⓐⓑ 미구현이라 **미구현 그대로**(이 표에 부분 상태가 없다 · note 가 ⓒ 착지를 든다). 착지 12 → 15 · 미구현 6 → 3. */
/* ★2026-10-02 `0334 §10-3` 6 — RC22-J 다섯(14a~14e) 도착 = **비화면**(토큰 생성기가 읽는 표/주석 · 화면 구현 축 밖 ·
 *   13f 와 같은 꼴). 판 22 → 27 · 비화면 2 → 7. */
/* ★2026-10-06 `0334 §3` A2 — RC20-H `12a`·`12b`(코드는 b1852ae·194d69d·4b189fd·b83e783 로 이미 섰다 · 표가 안 따라왔다) +
 *   RC21-I `13d`(ⓒ 615534a · ⓐⓑ f31bbc8) **미구현 → 착지**. 착지 15 → 18 · 미구현 3 → 0(판 27 · 미대조 2 · 비화면 7 불변). */
/* ★2026-10-07 `0336 §9-4` R0 — RC23-K 여섯(15a~15f) 도착: 15c = 비화면(생성기 표) · 나머지 다섯 = **미구현**(값 배선 R2~R6).
 *   판 27 → 33 · 비화면 7 → 8 · 미구현 0 → 5. */
/* ★2026-10-08 `0336 §9-4` R4 — RC23-K 15b(④ 처분 · 판 값 다섯 꼬리 · 둘 지움) · 15c(쓰는 자리 배선 · 빌림 넷 풀림) **→ 착지**
 *   (impl = public/assets/v2-couple.css). 착지 20 → 22 · 비화면 8 → 7 · 미구현 3 → 2. */
/* ★2026-10-12 `0352 §10-4` D3 — RC24-L 여섯(16a~16f) 도착 = 전부 **미구현**(D4 이행 대기). 판 33 → 39 · 미구현 2 → 8(+6). */
/* ★2026-10-14 `0358` C1 — 선언이 낡았다(「한 일을 못 본 것」 · 0334 A2 와 같은 꼴 두 번째): RC23-K `15a`(10ab482·25072b4) · `15e`(00ad76c·25072b4) +
 *   RC24-L `16a`~`16f`(D4 · a9a41f1·245256c·979cd60·48b5d69) 여덟이 코드에 이미 섰고 잠금 시험이 문다 → **미구현 → 착지**.
 *   각 행 note 에 착지 커밋·잠금 시험 이름·430 실렌더 대조(`_workspace/0358/C1/`)를 적었다. 착지 22 → 30 · 미구현 8 → 0
 *   (판 39 · 미대조 2 · 비화면 7 불변 · E 버킷 15 는 라이브 아트보드 쪽이라 이 이동과 무관). */
/* ★2026-10-19 `0361` N-web — RC25-N 두 판(18a·18b) **미구현 → 착지**(.settings-editor 바탕 surface + 위 hairline · 잠금 `web/settingsEditorSlot.test.js`). 착지 30 → 32 · 미구현 6 → 4(판 45 · 미대조 2 · 비화면 7 불변).
 * ★2026-10-19 `0360 §14-4` N-imp — RC25-N 두 판(18a·18b) 도착 = 전부 **미구현**(구현 대기). 판 43 → 45 · 미구현 4 → 6(착지 30 · 미대조 2 · 비화면 7 불변).
 * ★2026-10-15 `0360 §10-10` — RC25-M 네 판(17a·17b·17c·17c-6) 도착 = 전부 **미구현**(O1 이행 대기). 판 39 → 43 · 미구현 0 → 4(착지 30 · 미대조 2 · 비화면 7 불변). */
/* ★2026-10-19 `0362 §2-2` M1 — RC25-M 네 판(17a·17b·17c·17c-6) **미구현 → 착지**(O1 0450f8a·55c40b9 · 잠금 `web/selfBirthField.test.js` · `web/birthPickerFix0360.test.js` · 원자료 `_workspace/0360/O1/qa/A/`). 착지 32 → 36 · 미구현 13 → 9(판 54 · 미대조 2 · 비화면 7 불변 · RC26-P 아홉은 미구현 그대로). */
/* ★2026-10-19 `0362 §13-5` — RC26-P 아홉 판(19a·19b·19b-2·19c·19d·19e·19f·19g·19h) 도착 = 전부 **미구현**(구현 대기). 판 45 → 54 · 미구현 4 → 13(착지 32 · 미대조 2 · 비화면 7 불변).
 *   `13b-ref` 는 `data-vp` 대조 판일 뿐 `<div id>` 판이 아니라 세지 않는다. */
/* ★2026-10-23 `0364 §19-2` — RC27-Q 두 판(19i·19i-2) 도착 = **미구현**(DR3 대기). 판 54 → 56 · 미구현 9 → 11(착지 36 · 미대조 2 · 비화면 7 불변).
 *   `7e-ref` 는 대조 판(측정용 복사) — `INCOMING_KNOWN.refs` 로 이름 선언 · 판이 아니라 세지 않는다(판 문법 무변경). */
/* ★2026-10-23 `0364 §17-7` DR3 — RC27-Q 두 판(19i·19i-2) **미구현 → 착지**(impl `web/screens/v2-couple-steps.js` · 잠금 `web/v2CoupleRoomEntry.test.js`).
 *   착지 36 → 38 · 미구현 11 → 9(판 56 · 미대조 2 · 비화면 7 불변 · RC26-P 아홉은 미구현 그대로). */
/* ★2026-10-26 `0366 §18-2` RX — RC28-R 한 판(2a-2) 도착 = **미구현**(RO 대기). 판 56 → 57 · 미구현 9 → 10(착지 38 · 미대조 2 · 비화면 7 불변). */
/* ★2026-11-02 `0394 §3-1` R3 — RC29-S(20a·20b) + RC30-T(21a·21b·21c·21d) 여섯 판 도착 = **미구현**(EN · SS 대기). 판 57 → 63 · 미구현 10 → 16(착지 38 · 미대조 2 · 비화면 7 불변). */
/* ★2026-11-02 `0396 §3` RI — RC31-U 두 판(20c·20d) 도착 = **미구현**(SS-r2 대기). 판 63 → 65 · 미구현 16 → 18(착지 38 · 미대조 2 · 비화면 7 불변). */
/* ★2026-11-12 `0427` · 0425 §5 — RC33-W 세 판(23a~23c) 도착 = **미구현**(R5 대기). 판 65 → 68 · 미구현 18 → 21(착지 38 · 미대조 2 · 비화면 7 불변). */
/* ★2026-11-13 `0428 §5` R5-23a — RC33-W 23a **미구현 → 착지**(impl `web/screens/v2-revisit-card.js` · 잠금 `web/v2Revisit.test.js` A1~A12). 착지 38 → 39 · 미구현 37 → 36(판 84 · 미대조 2 · 비화면 7 불변). */
/* ★2026-11-13 `0428 §5` R5-23b — RC33-W 23b **미구현 → 착지**(impl `web/screens/v2-revisit-card.js` · 잠금 `web/v2Revisit.test.js` B1~B4). 착지 39 → 40 · 미구현 36 → 35(판 84 · 미대조 2 · 비화면 7 불변). */
/* ★2026-11-13 `0428 §5` R5-23c — RC33-W 23c **미구현 → 착지**(impl `web/screens/v2-revisit-card.js` · 잠금 `web/v2Revisit.test.js` C1~C5). 착지 40 → 41 · 미구현 35 → 34(판 84 · 미대조 2 · 비화면 7 불변). */
/* ★2026-11-12 `0427` · 0425 §5 커밋 2 — RC32-V 아홉 판(22a~22i) + RC34-X 일곱 판(24a~24g) 도착 = **미구현**. 판 68 → 84 · 미구현 21 → 37(착지 38 · 미대조 2 · 비화면 7 불변). */
/* ★2026-11-14 `0429 §4` 행 3 12-M — RC34-X 일곱 판(24a~24g) **미구현 → 착지**(impl `web/screens/v2-room-reveal-view.js` · `v2-room-reveal.js` · `v2-room-view.js` · 잠금 `web/v2RoomPick.test.js` CL1~CL13 ·
 *   `web/v2RoomPickBrowser.test.js` BR1~BR4 · `tools/room-pick.test.mjs` MK1~MK9 · 플래그 v2PairReveal 꺼짐). 착지 41 → 48 · 미구현 34 → 27(판 84 · 미대조 2 · 비화면 7 불변). 수는 목록 길이로 다시 센다. */
/* ★2026-11-15 `0432 §4-3` 웨이브 E 행 5 IM — RC36-Z(Codex 로컬 사본 · 통합본) 열 판(2a·7e·4a·4e·22c·22d·22f·22h·22i·14b) 도착 = **미구현**(화면 반영은 DS 행). 판 84 → 94 · 미구현 27 → 37(착지 48 · 미대조 2 · 비화면 7 불변).
 *   판 94 중 **고유 id 88** — 겹친 여섯 id 는 선언으로 처분된다(OV2: 갈음 5 = RC32-V 22c·22d·22f·22h·22i · 동명이판 1 = RC22-J 14b). 「미구현 37」 에는 **갈음당한 RC32-V 5 행이 그대로 든다**(안 지웠다 — 유효 미구현 = 32). */
/** 0433 TBL 이전에 이미 착지였던 48(IN3 의 옛 목록 그대로 — 손으로 안 바꿨다). */
const TBL_OLD_LANDED_48 = ['RC16-D:8a', 'RC16-D:8b', 'RC16-D:8f', 'RC17-E:9a', 'RC17-E:9b', 'RC17-E:9c', 'RC17-E:9d',
  'RC18-F:10a', 'RC18-F:10b', 'RC18-F:10c', 'RC19-G:11a', 'RC20-H:12a', 'RC20-H:12b', 'RC21-I:13a', 'RC21-I:13b', 'RC21-I:13c', 'RC21-I:13d', 'RC21-I:13e', 'RC23-K:15a', 'RC23-K:15b', 'RC23-K:15c', 'RC23-K:15d', 'RC23-K:15e', 'RC23-K:15f',
  'RC24-L:16a', 'RC24-L:16b', 'RC24-L:16c', 'RC24-L:16d', 'RC24-L:16e', 'RC24-L:16f', 'RC25-M:17a', 'RC25-M:17b', 'RC25-M:17c', 'RC25-M:17c-6', 'RC25-N:18a', 'RC25-N:18b', 'RC27-Q:19i', 'RC27-Q:19i-2', 'RC33-W:23a', 'RC33-W:23b', 'RC33-W:23c',
  'RC34-X:24a', 'RC34-X:24b', 'RC34-X:24c', 'RC34-X:24d', 'RC34-X:24e', 'RC34-X:24f', 'RC34-X:24g'];
/** 0433 TBL 이 미구현 → 착지로 올린 29 — 행마다 근거 커밋 · 시험은 IN5 의 `TBL_PROOF` 가 따로 든다. */
const TBL_LANDED_29 = ['RC26-P:19a', 'RC26-P:19b', 'RC26-P:19c', 'RC26-P:19d', 'RC26-P:19e', 'RC26-P:19f', 'RC26-P:19g', 'RC26-P:19h', 'RC28-R:2a-2',
  'RC29-S:20a', 'RC29-S:20b', 'RC30-T:21a', 'RC30-T:21b', 'RC30-T:21c', 'RC30-T:21d', 'RC31-U:20c', 'RC31-U:20d',
  'RC32-V:22a', 'RC32-V:22b', 'RC32-V:22e', 'RC32-V:22g',
  'RC36-Z:14b', 'RC36-Z:22c', 'RC36-Z:22d', 'RC36-Z:22f', 'RC36-Z:22i', 'RC36-Z:2a', 'RC36-Z:4a', 'RC36-Z:4e'];

/* ★2026-11-15 `0433` 웨이브 F 행 6 TBL — 「미구현 37」 이 낡았다(RC26-P 9 · RC28-R 1 · RC29-S 2 · RC30-T 4 · RC31-U 2 · RC32-V 9 · RC36-Z 10 중 대부분이 이미 지어졌다 — 표가 안 따라왔다 · 「표가 안 따라오면 한 일이 할 일로 보인다」 네 번째).
 *   근거는 행마다 커밋 해시 + 시험 파일이다(IN5 가 note 에서 다시 읽는다 · 원자료 `_workspace/0433/TBL/rows.md`).
 *   ⇒ 착지 48 → 77(+29) · 미대조 2 → 3(+1 = 19b-2) · superseded 0 → 5(RC32-V 22c·22d·22f·22h·22i = RC36-Z 갈음당한 행) · 미구현 37 → 2(RC36-Z 7e · 22h) · 비화면 7 불변 · 판 94 불변.
 *   ⚠️새 상태 `superseded` 를 이 축에 더했다(`INCOMING_STATUSES`) — IN4 가 그 집합을 **선언(INCOMING_KNOWN.supersedes)에서 다시 뽑아** 묶는다. */
/** ★0434 IM2 — RC37-Z 가 RC36-Z 22c · 22f · 22h 를 칸 단위로 갈음 → 그 세 행이 superseded(IN4 가 선언에서 다시 뽑는다). 22c · 22f 는 TBL 이 올린 착지 29 에 들어 있었다(옛 사실은 그대로 · 이 두 행만 착지 → superseded). */
const IM_SUPERSEDED_3 = ['RC36-Z:22c', 'RC36-Z:22f', 'RC36-Z:22h'];
/** ★0435 TBL2(§5 ②) — `superseded` = **통째 갈음 전용**. 칸 단위로 갈음된 8행(RC32-V 5 + RC36-Z 3)은 원래 상태(착지 · 미구현)로 돌아간다:
 *   RC32-V 5 + RC36-Z 22c · 22f = 착지(구현은 선 적이 있다 — 근거 TBL_PROOF 그대로) · RC36-Z:22h = 미구현(개봉 전 상태만 섰다 — TBL 의 원래 상태) · RC37-Z:22f = EV5 로 착지. */
const TBL2_BACK_LANDED_7 = ['RC32-V:22c', 'RC32-V:22d', 'RC32-V:22f', 'RC32-V:22h', 'RC32-V:22i', 'RC36-Z:22c', 'RC36-Z:22f'];
const TBL2_LANDED_NOW = [...TBL_OLD_LANDED_48, ...TBL_LANDED_29, 'RC32-V:22c', 'RC32-V:22d', 'RC32-V:22f', 'RC32-V:22h', 'RC32-V:22i', 'RC37-Z:22f', 'RC38-UX:25a', 'RC38-UX:25b', 'RC38-UX:25c', 'RC38-UX:25d'].sort();
test('IN3 ★incoming 상태별 절대수 — 착지 87 · 미대조 29 · 비화면 7 · superseded(통째) 0 · 미구현 4 (0433 TBL → 0434 IM2 → 0435 TBL2 → 0443 R-38a: 75·8·4 → 83·0·4 → 83·0·7)', { skip: INC_MISSING }, () => {
  const m = incomingMatrix();
  const by = (s) => m.rows.filter((r) => r.status === s).map((r) => r.key).sort();
  assert.equal(m.rows.length, 127, '★incoming 판 = RC41 26(0455 신규 등록·실렌더 미대조) + RC38-UX 4(0443 R-38a·R-38b · 25a~25d) + RC37-Z 3(0434 IM2) + RC36-Z 10(0432 §4-3 IM) + RC32-V 9 + RC34-X 7(0427 · 0425 §5 커밋 2) + RC33-W 3(0427 · 0425 §5) + RC31-U 2(0396 §3 RI) + RC29-S 2 + RC30-T 4(0394 §3-1 R3) + RC28-R 1(0366 §18-2 RX · 2a-2) + RC16-D 6 + RC17-E 4 + RC18-F 3 + RC19-G 1 + RC20-H 2 + RC21-I 6 + RC22-J 5 + RC23-K 6(0336 §9-4 R0) + RC24-L 6(0352 §10-4 D3) + RC25-M 4(0360 §10-10) + RC25-N 2(0360 §14-4) + RC26-P 9(0362 §13-5) + RC27-Q 2(0364 §19-2)');
  assert.deepEqual(by('착지'), TBL2_LANDED_NOW,
    '★착지 판 = 옛 48(8a·8b·8f + 9a~9d + 10a~10c + 11a + 12a·12b + 13a~13e + 15a~15f + 16a~16f + 17a·17b·17c·17c-6 + 18a·18b + 19i·19i-2 + 23a~23c + 24a~24g) + TBL 29 + 0435 TBL2 가 칸 갈음 행에서 원래 상태로 돌린 RC32-V 5 + RC37-Z:22f(EV5 착지) 1 = 83');
  assert.deepEqual(by('미대조'), ['RC16-D:8d', 'RC16-D:8e', 'RC26-P:19b-2', ...Array.from({ length: 26 }, (_, i) => 'RC41:RC41-' + String(i + 1).padStart(2, '0'))]);
  assert.deepEqual(by('비화면'), ['RC16-D:8c', 'RC21-I:13f', 'RC22-J:14a', 'RC22-J:14b', 'RC22-J:14c', 'RC22-J:14d', 'RC22-J:14e']);
  assert.deepEqual(by('superseded'), [], '★통째 갈음 선언(whole)이 0 이라 superseded 는 0 이다(0435 §5 ②) — 칸 갈음 8행은 원래 상태');
  assert.deepEqual(by('미구현'), ['RC36-Z:22h', 'RC36-Z:7e', 'RC37-Z:22c', 'RC37-Z:22h']);
  // 절대수를 정의대로 다시 센다 — 판 97 = 착지 + 미대조 + 비화면 + superseded + 미구현(다섯 상태 밖 0)
  assert.equal(TBL_OLD_LANDED_48.length, 48);
  assert.equal(TBL_LANDED_29.length, 29);
  assert.equal(TBL2_BACK_LANDED_7.length, 7);
  assert.equal(new Set([...TBL_OLD_LANDED_48, ...TBL_LANDED_29]).size, 77, '★옛 48 · TBL 29 가 겹친다');
  assert.equal(new Set(TBL2_LANDED_NOW).size, 87, '★착지 목록에 겹침이 있다');
  assert.equal(by('착지').length, 87);
  assert.equal(by('미대조').length, 29); // RC41 26 상태는 브라우저 대조 미확인
  assert.equal(by('superseded').length, 0);
  assert.equal(by('미구현').length, 4);
  assert.equal(by('착지').length + by('미대조').length + by('비화면').length + by('superseded').length + by('미구현').length, m.rows.length, '★다른 상태가 끼었다 — 합이 판 수와 다르다');
  for (const r of m.rows.filter((x) => x.status !== '미구현')) {
    assert.ok(existsSync(join(ROOT, r.impl)), `${r.key} ${r.status}인데 impl 이 없다`);
  }
  // 뮤테이션 — 착지 선언의 impl 을 비우면 운다(착지 = 경로가 선다).
  const bad = { ...INCOMING_STATUS, 'RC16-D:8a': { ...INCOMING_STATUS['RC16-D:8a'], impl: '' } };
  assert.ok(incomingMatrix(bad).fails.some((f) => f.includes('RC16-D:8a') && /impl/.test(f)));
  // ★뮤테이션 — RC17-E 선언을 통째로 빼면 넷 다 「미등재」로 운다(새 판이 어느 표에도 없는 상태 = 이 축의 존재 이유).
  const noE = Object.fromEntries(Object.entries(INCOMING_STATUS).filter(([k]) => !k.startsWith('RC17-E:')));
  assert.notEqual(Object.keys(noE).length, Object.keys(INCOMING_STATUS).length, '고착 — 뮤테이션이 입력을 안 바꿨다');
  assert.deepEqual(incomingMatrix(noE).fails.filter((f) => /미등재/.test(f)).map((f) => f.split(' ')[0]).sort(),
    ['RC17-E:9a', 'RC17-E:9b', 'RC17-E:9c', 'RC17-E:9d']);
});

/* ★0433 TBL — 착지·갈음의 **근거 잠금**. 「통과」를 근거로 쓰기 전에 무엇을 안 보는지부터 적는다:
 *   이 자는 note 가 **인용한** 커밋 해시가 실재하고 impl 파일을 건드렸는지 · 인용한 시험 파일이 디스크에 있는지만 본다.
 *   그 시험이 **그 판의 값을 실제로 무는지**(= 시험 내용)는 안 본다 · 시험이 지금 초록인지도 안 본다(그건 파일 단위 rc 몫). */
/** 옛 착지 중 note 가 시험 파일 경로를 **백틱으로 인용하지 않는** 5(시험 이름 F4 · A2 같은 글자로만 댔다) — 이름 붙여 센다(예외는 세고 적는다). */
const TBL_NO_TEST_PATH_LEGACY = ['RC16-D:8a', 'RC16-D:8b', 'RC16-D:8f', 'RC17-E:9b', 'RC25-N:18b'];
/** TBL 이 움직인 35행(착지 29 + superseded 5 + 미대조 1)의 근거 — 해시는 **이 시험이 따로** 든다(note 와 대조). impl 은 그 해시 중 하나가 건드린 파일이다. */
const TBL_PROOF = {
  'RC26-P:19a': { impl: 'web/screens/v2-room-view.js', hashes: ['436f2d6'] },
  'RC26-P:19b': { impl: 'web/screens/v2-room-view.js', hashes: ['436f2d6', '76ed18c'] },
  'RC26-P:19b-2': { impl: 'web/screens/v2-room-view.js', hashes: ['436f2d6'] },
  'RC26-P:19c': { impl: 'web/screens/v2-room-view.js', hashes: ['436f2d6'] },
  'RC26-P:19d': { impl: 'web/screens/v2-room-view.js', hashes: ['436f2d6'] },
  'RC26-P:19e': { impl: 'web/screens/v2-couple-steps.js', hashes: ['436f2d6'] },
  'RC26-P:19f': { impl: 'web/screens/v2-room-view.js', hashes: ['436f2d6'] },
  'RC26-P:19g': { impl: 'web/screens/v2-room-view.js', hashes: ['436f2d6'] },
  'RC26-P:19h': { impl: 'web/screens/v2-couple-steps.js', hashes: ['436f2d6'] },
  'RC28-R:2a-2': { impl: 'web/screens/home.js', hashes: ['cc616fc'] },
  'RC29-S:20a': { impl: 'web/screens/v2-couple-steps.js', hashes: ['5452ae7'] },
  'RC29-S:20b': { impl: 'web/screens/onboarding.js', hashes: ['5452ae7'] },
  'RC30-T:21a': { impl: 'web/screens/settings.js', hashes: ['69aeab3'] },
  'RC30-T:21b': { impl: 'web/screens/people-list.js', hashes: ['69aeab3'] },
  'RC30-T:21c': { impl: 'web/screens/people-detail.js', hashes: ['69aeab3'] },
  'RC30-T:21d': { impl: 'web/screens/settings.js', hashes: ['69aeab3'] },
  'RC31-U:20c': { impl: 'web/screens/v2-couple-steps.js', hashes: ['5452ae7'] },
  'RC31-U:20d': { impl: 'web/screens/onboarding.js', hashes: ['5452ae7'] },
  'RC32-V:22a': { impl: 'web/boardFlip.js', hashes: ['7f7fed4'] },
  'RC32-V:22b': { impl: 'web/boardEcho.js', hashes: ['25fd549'] },
  'RC32-V:22c': { impl: 'web/boardRecital.js', hashes: ['d6cb55b'] },
  'RC32-V:22d': { impl: 'web/boardReplay.js', hashes: ['bf7dd82'] },
  'RC32-V:22e': { impl: 'web/boardView.js', hashes: ['3596276'] },
  'RC32-V:22f': { impl: 'web/boardEvent.js', hashes: ['910faad'] },
  'RC32-V:22g': { impl: 'web/boardEvent.js', hashes: ['910faad'] },
  'RC32-V:22h': { impl: 'web/boardSeal.js', hashes: ['9bea6e7'] },
  'RC32-V:22i': { impl: 'web/boardReplay.js', hashes: ['bf7dd82'] },
  'RC36-Z:2a': { impl: 'web/screens/home.js', hashes: ['0bdcefe', '0445d8b', '587ef78', '9ff5f5e'] },
  'RC36-Z:4a': { impl: 'web/screens/v2-today-steps.js', hashes: ['0445d8b'] },
  'RC36-Z:4e': { impl: 'web/screens/settings.js', hashes: ['b521c3e'] },
  'RC36-Z:22c': { impl: 'web/boardRecital.js', hashes: ['268badb'] },
  'RC36-Z:22d': { impl: 'public/assets/base.css', hashes: ['17a347b'] },
  'RC36-Z:22f': { impl: 'web/boardEvent.js', hashes: ['19e8eb4', '17a347b'] },
  'RC36-Z:22i': { impl: 'web/boardReplay.js', hashes: ['9a2e791', '36ebd22'] },
  'RC36-Z:14b': { impl: 'web/boardFlip.js', hashes: ['8685319'] },
  /* ★0435 TBL2 — RC37-Z:22f 가 미구현 → 착지(EV5 `c50617f` 이 14d 제목 다섯 · 구성 줄 · 캡션 삭제를 지었고 FX-G `1b8e639` 가 서는 조건(`majority`)을 묶었다 · 잠금 `web/boardEventElements.test.js`).
   *   RC36-Z:22h 는 이 표에서 빠진다 — 미구현으로 돌아가(0435 §5 ②: 칸 갈음 행은 원래 상태) impl 이 비므로 근거를 대지 않는다(4317c7f 는 행 note 에 그대로). */
  'RC37-Z:22f': { impl: 'web/boardEvent.js', hashes: ['c50617f', '1b8e639'] },
  /* ★2026-11-25 RC38-UX 25a~25d 착지(0443 R-38a·R-38b) — 근거는 WIP 커밋(2b11fb7 · 69c2e6f). WIP 를 amend/rebase 하면 해시가 바뀌므로 그때 이 표와 행 note 를 같이 고친다. */
  'RC38-UX:25a': { impl: 'web/screens/v2-today-steps.js', hashes: ['2b11fb7'] },
  'RC38-UX:25b': { impl: 'web/screens/home.js', hashes: ['2b11fb7'] },
  'RC38-UX:25c': { impl: 'web/screens/v2-today-steps.js', hashes: ['2b11fb7'] },
  'RC38-UX:25d': { impl: 'web/screens/people-detail.js', hashes: ['69c2e6f'] },
};
const TBL_SUPERSEDED_5 = ['RC32-V:22c', 'RC32-V:22d', 'RC32-V:22f', 'RC32-V:22h', 'RC32-V:22i'];
const GIT_MEMO = new Map();   // 같은 인자는 한 번만 — 뮤테이션 사본이 같은 해시를 반복해 물어 git 프로세스가 수백 번 떴다(180 s)
const gitOut = (...args) => {
  const k = args.join('\0');
  if (!GIT_MEMO.has(k)) { const r = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' }); GIT_MEMO.set(k, r.status === 0 ? r.stdout : null); }
  return GIT_MEMO.get(k);
};
const GIT_OK = gitOut('cat-file', '-e', '436f2d6^{commit}') !== null;   // 이력이 없는 사본(임시 clone 의 얕은 복제)이면 해시 축만 건너뛴다 — 이름 붙여 센다
const testPathsOf = (note) => [...note.matchAll(/`((?:web|tools)\/[^`\s]+\.test\.(?:js|mjs))`/g)].map((x) => x[1]);
/** 순수 — 착지·superseded 행의 근거 문제 목록(행 수정 뮤테이션이 이 함수에 사본을 넣는다). `useGit` 이 거짓이면 해시 실재·impl 접촉 축은 안 본다. */
function tblProofProblems(rows, useGit) {
  const out = [];
  for (const r of rows) {
    const claims = r.status === '착지' || r.status === 'superseded';
    if (!claims && !TBL_PROOF[r.key]) continue;
    const legacy = TBL_NO_TEST_PATH_LEGACY.includes(r.key);
    const ok = testPathsOf(r.note).some((p) => existsSync(join(ROOT, p)));
    if (!ok && !legacy && claims) out.push(`${r.key} ${r.status} — note 가 디스크에 있는 시험 파일을 인용하지 않는다`);
    if (ok && legacy) out.push(`${r.key} 예외 목록(옛 5)에 있는데 이제 시험 파일을 인용한다 — 목록에서 지워라`);
    const p = TBL_PROOF[r.key];
    if (!p) { if (!TBL_OLD_LANDED_48.includes(r.key)) out.push(`${r.key} ${r.status} — 근거 표(TBL_PROOF)에도 옛 48 에도 없다(근거 없는 착지)`); continue; }
    if (r.impl !== p.impl) out.push(`${r.key} impl ${r.impl} ≠ 근거 표 ${p.impl}`);
    for (const h of p.hashes) if (!r.note.includes(h)) out.push(`${r.key} note 가 근거 커밋 ${h} 를 인용하지 않는다`);
    if (useGit) {
      for (const h of p.hashes) if (gitOut('cat-file', '-e', `${h}^{commit}`) === null) out.push(`${r.key} 커밋 ${h} 가 저장소에 없다`);
      const touched = new Set(p.hashes.flatMap((h) => (gitOut('show', '--name-only', '--format=', h) || '').split('\n')));
      if (!touched.has(p.impl)) out.push(`${r.key} impl ${p.impl} 를 근거 커밋 ${p.hashes.join('·')} 어느 것도 건드리지 않았다`);
    }
  }
  return out;
}

/** ★0435 TBL2(§5 ②) — 갈음 선언에서 **직접** 다시 뽑는다(매트릭스 도구의 `cellSup` 을 안 읽는다 · 독립 구현): 짝(앞 판 키 ← 뒤 반입) · 통째 여부 · 칸 수. 앞 판 = 배열이면 첫 원소(체인에서 바로 앞). */
function tbl2Pairs(known = INCOMING_KNOWN) {
  const out = [];
  for (const k of known) {
    for (const [id, target] of Object.entries(k.supersedes || {})) {
      const scope = (k.supersedesScope || {})[id];
      assert.ok(scope, `${k.req}.supersedesScope[${id}] 가 없다`);
      const whole = Object.hasOwn(scope, 'whole');
      out.push({ key: `${[].concat(target)[0]}:${id}`, by: k.req, whole, cells: whole ? 0 : scope.cells.length });
    }
  }
  return out;
}

test('IN4 ★superseded = 통째(whole) 갈음 전용 — 상태 이름이 갈음 선언의 범위에서 다시 뽑은 값과 같다 · 칸 갈음 8행 = 원래 상태(착지 · 미구현) + 칸 갈음 15 · 위반 뮤턴트 4 가 FAIL 로 운다 (0435 §5 ②)', { skip: INC_MISSING }, (t) => {
  const m = incomingMatrix();
  assert.deepEqual(m.fails, [], `기준선 FAIL: ${m.fails.join(' / ')}`);
  const pairs = tbl2Pairs();
  const wholeKeys = [...new Set(pairs.filter((p) => p.whole).map((p) => p.key))].sort();
  const cellKeys = [...new Set(pairs.filter((p) => !p.whole).map((p) => p.key))].sort();
  const stated = m.rows.filter((r) => r.status === 'superseded').map((r) => r.key).sort();
  assert.equal(pairs.length, 8, '갈음 짝(칸 범위 선언 단위)이 8(RC32-V ← RC36-Z 5 + RC36-Z ← RC37-Z 3)이 아니다');
  assert.deepEqual(wholeKeys, [], '통째 갈음 행 0 — 이 수가 늘면 그 행만 superseded');
  assert.deepEqual(cellKeys, [...TBL_SUPERSEDED_5, ...IM_SUPERSEDED_3].sort(), '칸 갈음 행 8(RC32-V 5 + RC36-Z 3)');
  assert.deepEqual(stated, wholeKeys, '★상태 superseded ↔ 통째 갈음 선언이 어긋난다');
  // 칸 갈음 행은 원래 상태 — 착지 7 + 미구현 1(RC36-Z:22h) · superseded 0
  const sts = Object.fromEntries(cellKeys.map((k) => [k, m.rows.find((r) => r.key === k).status]));
  assert.deepEqual(Object.values(sts).filter((s) => s === 'superseded'), []);
  assert.deepEqual(cellKeys.filter((k) => sts[k] === '착지'), [...TBL2_BACK_LANDED_7].sort());
  assert.deepEqual(cellKeys.filter((k) => sts[k] === '미구현'), ['RC36-Z:22h']);
  // 칸 갈음 절대수 — 행마다 도구가 든 `supersede`(칸 n)가 독립 재계산과 같다 · 합 15
  let cellSum = 0;
  for (const p of pairs) {
    const row = m.rows.find((r) => r.key === p.key);
    assert.deepEqual(row.supersede, { by: p.by, mode: 'cells', cells: p.cells }, `${p.key} 칸 갈음`);
    cellSum += p.cells;
  }
  assert.equal(cellSum, 15);
  assert.deepEqual(m.rows.filter((r) => r.supersede).map((r) => r.key).sort(), cellKeys, '칸 갈음을 든 행 = 칸 갈음 행');
  // 갈음 짝 11(선언 · 겹침) 은 칸 갈음 행 8 과 다른 수다 — 한 행을 둘이 갈음하면 짝은 둘 · 행은 하나(0434 IM2)
  assert.equal(m.overlap.superseded.length, 11);
  assert.equal(new Set(m.overlap.superseded.map((s) => s.key)).size, 8);
  // ── 뮤턴트 4 — INVALID 감시: 각각 입력을 실제로 바꿨는지(고착)와 FAIL 이 그 문장으로 나는지를 둘 다 본다
  const failsOf = (res) => res.fails.filter((f) => /통째 갈음|superseded/.test(f));
  // M1 칸 갈음 행을 superseded 로 되돌리면 운다(상태 이름이 남은 칸을 가림)
  const m1 = incomingMatrix({ ...INCOMING_STATUS, 'RC32-V:22c': { ...INCOMING_STATUS['RC32-V:22c'], status: 'superseded' } });
  assert.ok(m1.fails.some((f) => f.startsWith('RC32-V:22c') && /superseded 는 통째 갈음 전용/.test(f)), `M1: ${m1.fails.join(' / ')}`);
  // M2 갈음 안 당한 행을 superseded 로 쓰면 운다
  const m2 = incomingMatrix({ ...INCOMING_STATUS, 'RC32-V:22a': { ...INCOMING_STATUS['RC32-V:22a'], status: 'superseded' } });
  assert.ok(m2.fails.some((f) => f.startsWith('RC32-V:22a') && /superseded 는 통째 갈음 전용/.test(f)), `M2: ${m2.fails.join(' / ')}`);
  // M3 22d 선언을 통째로 바꾸면(선언 mutated) 그 행이 superseded 가 아니라 FAIL — 상태 ↔ 선언 어긋남
  const known3 = INCOMING_KNOWN.map((k) => (k.req === 'RC36-Z'
    ? Object.freeze({ ...k, supersedesScope: { ...k.supersedesScope, '22d': { whole: { why: '시험 합성 — 통째 갈음' } } } }) : k));
  assert.notDeepEqual(tbl2Pairs(known3).filter((p) => p.whole).map((p) => p.key), wholeKeys, '고착 — M3 가 선언을 안 바꿨다');
  const m3 = incomingMatrix(undefined, { known: known3 });
  assert.ok(m3.fails.some((f) => f.startsWith('RC32-V:22d') && /통째 갈음인데 상태가 superseded 가 아니다/.test(f)), `M3: ${m3.fails.join(' / ')}`);
  // M4 선언을 통째로 맞추고 상태도 superseded 로 맞추면 (통째 갈음 행 = superseded) FAIL 이 이 규칙에서는 안 난다 — 규칙이 통째를 막는 게 아니라 이름을 가르는 것임을 보인다
  const m4 = incomingMatrix({ ...INCOMING_STATUS, 'RC32-V:22d': { ...INCOMING_STATUS['RC32-V:22d'], status: 'superseded' } }, { known: known3 });
  assert.equal(failsOf(m4).filter((f) => f.startsWith('RC32-V:22d')).length, 0, `M4: 통째 + superseded 는 통과해야 한다 — ${failsOf(m4).join(' / ')}`);
  t.diagnostic(`IN4 갈음 짝 ${pairs.length}(선언 ${m.overlap.superseded.length}) · 칸 갈음 행 ${cellKeys.length} = 칸 ${cellSum} · 통째 ${wholeKeys.length} · superseded ${stated.length} · 뮤턴트 4/4(M1 M2 M3 FAIL · M4 통과 대조)`);
});

test('IN4b ★갈음 범위(칸/통째)를 도구가 재서 정한다 — 앞 판에만 있는 글자(주석 밖)가 0 이면 통째 · 1 이상이면 칸 · 어긋난 선언은 FAIL (0435 §5 ②)', { skip: INC_MISSING }, (t) => {
  const base = CNI.incomingSupersedeScopes();
  assert.deepEqual(base.problems, []);
  // 현재 선언 8 짝 전부 앞 판 전용 글자 ≥ 1 이라 칸이 맞다(6 · 20 · 7 · 9 · 46 · 1 · 6 · 1) — 독립 재계산(주석 제거 + 태그 쪼개기)과 같다
  const strip = (s) => s.replace(/<!--[\s\S]*?-->/g, '');
  const per = {};
  for (const p of base.pairs) {
    const id = p.key.split(':')[1];
    const nk = INCOMING_KNOWN.find((k) => k.req === p.by); const ok = INCOMING_KNOWN.find((k) => k.req === p.older);
    const nt = ccTokens(strip(ccBoard(readFileSync(incomingPath(nk.file), 'utf8'), id)));
    const ot = ccTokens(strip(ccBoard(readFileSync(incomingPath(ok.file), 'utf8'), id)));
    const only = ot.filter((x) => !nt.includes(x)).length;
    assert.equal(p.olderOnly, only, `${p.key} 앞 판에만 있는 글자(주석 밖 · 독립 재계산)`);
    assert.ok(only >= 1, `${p.key} 앞 판 전용 글자 0 인데 칸 선언 — 통째여야 한다`);
    per[p.key] = only;
  }
  assert.deepEqual(per, { 'RC32-V:22c': 6, 'RC32-V:22d': 20, 'RC32-V:22f': 7, 'RC32-V:22h': 9, 'RC32-V:22i': 46, 'RC36-Z:22c': 1, 'RC36-Z:22f': 6, 'RC36-Z:22h': 1 });
  // 뮤턴트 A — 통째 선언인데 앞 판 전용 글자가 남아 있다(22d = 20) → 문제
  const wholeBad = INCOMING_KNOWN.map((k) => (k.req === 'RC36-Z' ? Object.freeze({ ...k, supersedesScope: { ...k.supersedesScope, '22d': { whole: { why: '시험 합성' } } } }) : k));
  const a = CNI.incomingSupersedeScopes(wholeBad);
  assert.ok(a.problems.some((x) => /갈음 범위 어긋남/.test(x) && x.includes('22d') && /통째 선언인데 앞 판에만 있는 글자 20/.test(x)), JSON.stringify(a.problems));
  // 뮤턴트 B — 칸 선언인데 앞 판 전용 글자가 0(뒤 판이 앞 판의 글자를 전부 가졌다) → 문제. 앞 판 구간(RC36-Z 22c)을 뒤 판(RC37-Z 22c) 구간으로 갈아 끼운다.
  const t36 = readFileSync(incomingPath('RC36-Z-codex-r3.dc.html'), 'utf8');
  const t37 = readFileSync(incomingPath('RC37-Z-codex-r4.dc.html'), 'utf8');
  const s36 = CNI.v2BoardSpan(t36, '22c'); const s37 = CNI.v2BoardSpan(t37, '22c');
  const swapped = t36.slice(0, s36.start) + t37.slice(s37.start, s37.end) + t36.slice(s36.end);
  assert.notEqual(swapped, t36, '고착 — B 가 앞 판을 안 바꿨다');
  const b = CNI.incomingSupersedeScopes(INCOMING_KNOWN, ROOT, { incoming: { 'RC36-Z-codex-r3.dc.html': swapped } });
  assert.ok(b.problems.some((x) => /갈음 범위 어긋남/.test(x) && x.includes('22c') && /칸 선언인데 앞 판에만 있는 글자가 0/.test(x)), JSON.stringify(b.problems));
  // 뮤턴트 C — 주석 안 글자는 세지 않는다: 앞 판에만 `<!-- … -->` 로 한글 주석을 얹어도 olderOnly 가 안 는다
  const board36 = t36.slice(s36.start, s36.end);
  const withComment = t36.slice(0, s36.start) + board36.slice(0, board36.indexOf('>') + 1) + '<!-- >주석 안 글자는 안 센다< -->' + board36.slice(board36.indexOf('>') + 1) + t36.slice(s36.end);
  assert.notEqual(withComment, t36, '고착 — C 가 앞 판을 안 바꿨다');
  const c = CNI.incomingSupersedeScopes(INCOMING_KNOWN, ROOT, { incoming: { 'RC36-Z-codex-r3.dc.html': withComment } });
  assert.equal(c.pairs.find((p) => p.key === 'RC36-Z:22c').olderOnly, 1, '주석 안 글자가 앞 판 전용 글자로 샜다');
  t.diagnostic(`IN4b 앞 판 전용 글자(주석 밖) 8 짝 합 ${Object.values(per).reduce((n, x) => n + x, 0)} · 뮤턴트 A B 문제 · C 주석 무시`);
});

test('IN6 ★처분 절대수 한 줄 — 판 127 = 착지 87 · 미대조 29 · 비화면 7 · superseded(통째) 0 · 미구현 4 · 갈음 짝 11 · 칸 갈음 행 8 = 칸 15 · CLI 에 정확히 1 번 (0435 TBL2 · 이전 75·8·4 → 83·0·4)', { skip: INC_MISSING }, async () => {
  const { dispositionLine } = await import('./comp-coverage-matrix.mjs');
  const im = incomingMatrix();
  const line = dispositionLine(im);
  assert.equal(line, 'incoming 처분 — 판 127 = 착지 87 · 미대조 29 · 비화면 7 · superseded(통째 갈음) 0 · 미구현 4 (합 127) · 갈음 짝 11 · 칸 갈음 행 8 = 칸 15 · 통째 갈음 행 0');
  // 정의대로 다시 센다 — 같은 줄을 상태표가 아니라 갈음 선언 + 행 상태에서 따로 짠다
  const pairs = tbl2Pairs();
  const st = (s) => im.rows.filter((r) => r.status === s).length;
  const re = `incoming 처분 — 판 ${im.rows.length} = 착지 ${st('착지')} · 미대조 ${st('미대조')} · 비화면 ${st('비화면')} · superseded(통째 갈음) ${st('superseded')} · 미구현 ${st('미구현')} (합 ${['착지', '미대조', '비화면', 'superseded', '미구현'].reduce((n, s) => n + st(s), 0)})`
    + ` · 갈음 짝 ${im.overlap.superseded.length} · 칸 갈음 행 ${new Set(pairs.filter((p) => !p.whole).map((p) => p.key)).size} = 칸 ${pairs.reduce((n, p) => n + p.cells, 0)} · 통째 갈음 행 ${new Set(pairs.filter((p) => p.whole).map((p) => p.key)).size}`;
  assert.equal(line, re);
  const r = spawnSync(process.execPath, [join(ROOT, 'tools', 'comp-coverage-matrix.mjs')], { encoding: 'utf8', cwd: ROOT });
  assert.equal(r.status, 0, `CLI rc ${r.status}\n${r.stderr}`);
  assert.deepEqual(r.stdout.split('\n').filter((l) => l === line), [line], 'CLI 출력에 그 줄이 정확히 1 번');
  // 뮤턴트 — 갈음 행 하나를 superseded 로 올리면 줄의 수가 바뀐다(줄이 상태를 실제로 읽는다)
  const mut = incomingMatrix({ ...INCOMING_STATUS, 'RC32-V:22c': { ...INCOMING_STATUS['RC32-V:22c'], status: 'superseded' } });
  assert.notEqual(dispositionLine(mut), line, '고착 — 줄이 상태를 안 읽는다');
});

/** ★0435 TBL2 ① 조건 — `RC36-Z:4e` ⑤ 칸(`spicy-switch`)을 **판별(`canonCellSource`)로 읽는 소비처** 수. 소스 글자에서 주석을 걷고 직접 호출(`canonCellSource('4e', 정본, 'spicy-switch')`)만 센다.
 *   ⚠️안 보는 것: 변수로 칸 이름을 넘기는 호출(문자열 리터럴이어야 센다) · 호출이 실제로 실행되는지(글자만) · 이 시험 파일의 헬퍼(`q(...)`) 경유 호출. */
function consumers4eFive(files) {
  const strip = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '');
  const re = /canonCellSource\(\s*['"]4e['"]\s*,[^)]*?['"]spicy-switch['"]\s*\)/;
  return Object.entries(files).filter(([, src]) => re.test(strip(src))).map(([f]) => f).sort();
}

test('IN7 ★RC36-Z:4e ⑤ 칸(spicy-switch) 판별 소비처 ≥ 1 — 판별이 반입본을 고르고 제품 라벨(i18n settings.spicyShow)이 그 칸 바늘과 같다 · 소비처 수를 절대수로 찍는다 (0435 §5 ① 조건)', { skip: INC_MISSING }, (t) => {
  const read = (p) => readFileSync(join(ROOT, p), 'utf8');
  const files = {};
  for (const f of readdirSync(join(ROOT, 'web')).filter((x) => x.endsWith('.test.js'))) files[`web/${f}`] = read(`web/${f}`);
  for (const f of readdirSync(join(ROOT, 'tools')).filter((x) => x.endsWith('.test.mjs'))) files[`tools/${f}`] = read(`tools/${f}`);
  const found = consumers4eFive(files);
  // ── 이 시험이 소비처다: 판별이 고른 소스를 읽어 제품 라벨과 대조한다(이 호출 한 줄이 소비처 셈에 든다)
  const src = CNI.canonCellSource('4e', 'live-Yeona-Redesign.dc.html', 'spicy-switch');
  assert.deepEqual([src.source, src.req, src.mode], ['incoming', 'RC36-Z', 'cells'], '4e ⑤ 의 정본 소스는 반입본 RC36-Z(칸 목록 안)');
  const decl = INCOMING_KNOWN.find((k) => k.req === 'RC36-Z').canonSupersedes.find((d) => d.id === '4e');
  const cell = decl.cells.find((c) => c.name === 'spicy-switch');
  assert.ok(cell, '4e 선언에 spicy-switch 칸이 있다');
  const text = readFileSync(incomingPath(src.file), 'utf8');
  const sp = CNI.v2BoardSpan(text, '4e');
  assert.ok(sp, '반입본에 판 4e');
  const board = text.slice(sp.start, sp.end);
  const label = JSON.parse(read('i18n/ko.json')).settings.spicyShow;
  assert.equal(label, cell.needle, '제품 라벨(i18n settings.spicyShow) = 칸 바늘 — 정본 글자');
  assert.equal(ccCount(board, label), cell.count, '판별이 고른 반입본 4e 안 라벨 개수 = 선언 개수(독립 재계산)');
  // 다른 칸은 라이브가 정본 — 앵커(판을 찾는 위치)는 칸 값이 아니다(0435 ① : 옮기지 않고 닫는다)
  assert.equal(CNI.canonCellSource('4e', 'live-Yeona-Redesign.dc.html', 'anchors.내 정보').source, 'live');
  // 소비처 셈: 이 시험 파일의 위 직접 호출(주석 아닌 줄) 포함 — 파일 목록을 절대수로
  const total = found.length;
  assert.ok(total >= 1, `★소비처 0 — 4e ⑤ 칸을 판별로 읽는 시험이 하나도 없다(시험 구멍). 찾은 파일: ${JSON.stringify(found)}`);
  assert.ok(found.includes('tools/comp-coverage-matrix.test.mjs'), '이 시험이 셈에 든다');
  // 뮤턴트 — 호출을 주석으로 바꾸면 셈에서 빠진다(주석 안 호출은 소비처가 아니다) · 칸 이름이 다르면 안 센다
  const mine = files['tools/comp-coverage-matrix.test.mjs'];
  const call = ['canonCellSource(', "'4e', 'live-Yeona-Redesign.dc.html', 'spicy-switch')"].join('');   // 조각으로 만든다 — 글자 그대로 두면 이 문자열이 소비처로 셈에 든다(하는 줄 ≠ 말하는 줄)
  assert.ok(mine.includes(call), '이 시험 파일에 직접 호출이 있다');
  assert.equal(consumers4eFive({ a: `// ${call}\n/* ${call} */`, b: call.replace('spicy-switch', 'spicy-x'), c: call }).join(), 'c', '주석 · 다른 칸은 안 센다');
  t.diagnostic(`IN7 4e ⑤ 소비처 ${total}(${found.join(' · ')}) · 이전 0 (판별 함수 단위 시험 CC2 는 헬퍼 q() 경유라 소비처가 아니다)`);
  console.log(`   IN7 RC36-Z:4e ⑤ 칸 판별 소비처 ${total} = ${found.join(' · ')} · 반입본 4e 안 라벨 ${ccCount(board, label)}/${cell.count}`);
});

test('IN5 ★TBL 근거 잠금 — 움직인 36행(TBL 34 + TBL2 RC37-Z:22f 1 + 미대조 19b-2 1) = 해시 실재 · impl 접촉 · 시험 파일 인용 · 근거 없는 착지 뮤테이션이 운다', { skip: INC_MISSING }, (t) => {
  const m = incomingMatrix();
  const moved = m.rows.filter((r) => TBL_PROOF[r.key]);
  assert.equal(Object.keys(TBL_PROOF).length, 40, '근거 표가 40(TBL 34 + TBL2 RC37-Z:22f 1 + 19b-2 1 + RC38-UX 25a~25d 4 — RC36-Z:22h 는 미구현 복귀로 빠졌다)이 아니다');
  assert.equal(moved.length, 40, '근거 표의 행이 incoming 에 40 다 있어야 한다');
  assert.deepEqual(moved.map((r) => r.key).sort(),
    [...TBL_LANDED_29, ...TBL_SUPERSEDED_5, 'RC37-Z:22f', 'RC26-P:19b-2', 'RC38-UX:25a', 'RC38-UX:25b', 'RC38-UX:25c', 'RC38-UX:25d'].sort(), '근거 표 ↔ IN3 목록이 어긋난다');
  const base = tblProofProblems(m.rows, GIT_OK);
  assert.deepEqual(base, [], `근거 문제: ${base.join(' / ')}`);
  const lands = m.rows.filter((r) => r.status === '착지' || r.status === 'superseded').length;
  t.diagnostic(`근거 잠금 — 착지+superseded ${lands} 행 중 근거 표 ${moved.filter((r) => r.status !== '미대조').length} · 옛 48(시험 인용 예외 ${TBL_NO_TEST_PATH_LEGACY.length}) · 해시 축 ${GIT_OK ? '실행' : '⚠️건너뜀(이력 없는 사본)'}`);
  const mut = (key, patch) => m.rows.map((r) => (r.key === key ? { ...r, ...patch } : r));
  // 뮤테이션 ① 근거 없는 착지 — 미구현 행(7e)을 시험 인용 없이 착지로 → 운다
  const p1 = tblProofProblems(mut('RC36-Z:7e', { status: '착지', impl: 'web/screens/v2-couple-steps.js', note: '착지라고 적었다' }), GIT_OK);
  assert.ok(p1.some((x) => x.startsWith('RC36-Z:7e')), `① 7e 근거 없는 착지가 안 울었다: ${p1.join(' / ')}`);
  // ② 착지 행 note 에서 근거 커밋을 지우면 운다
  const p2 = tblProofProblems(mut('RC26-P:19a', { note: m.rows.find((r) => r.key === 'RC26-P:19a').note.replaceAll('436f2d6', 'xxxxxxx') }), GIT_OK);
  assert.ok(p2.some((x) => x.includes('RC26-P:19a') && x.includes('436f2d6')), `② ${p2.join(' / ')}`);
  // ③ impl 을 근거 커밋이 안 건드린 파일로 바꾸면(git 축) 운다
  if (GIT_OK) {
    const p3 = tblProofProblems(mut('RC28-R:2a-2', { impl: 'web/screens/people-list.js' }), true);
    assert.ok(p3.some((x) => x.includes('RC28-R:2a-2')), `③ ${p3.join(' / ')}`);
    const p4 = tblProofProblems(mut('RC28-R:2a-2', { note: m.rows.find((r) => r.key === 'RC28-R:2a-2').note.replaceAll('cc616fc', 'deadbee') }), true);
    assert.ok(p4.some((x) => x.includes('RC28-R:2a-2')), `④ ${p4.join(' / ')}`);
  }
  // ⑤ 인용한 시험 파일이 사라지면(존재하지 않는 경로) 운다
  const row = m.rows.find((r) => r.key === 'RC30-T:21a');
  const p5 = tblProofProblems(mut('RC30-T:21a', { note: row.note.replace(/`web\/[^`\s]+\.test\.js`/g, '`web/없는시험.test.js`') }), GIT_OK);
  assert.ok(p5.some((x) => x.startsWith('RC30-T:21a')), `⑤ ${p5.join(' / ')}`);
});

test('IN2 ★뮤테이션 — 선언 하나를 빼면 「미등재」 · 없는 판을 선언하면 「판 없음」', { skip: INC_MISSING }, () => {
  const keys = Object.keys(INCOMING_STATUS);
  const less = Object.fromEntries(keys.slice(1).map((k) => [k, INCOMING_STATUS[k]]));
  assert.notDeepEqual(Object.keys(less), keys, '고착 — 뮤테이션이 입력을 안 바꿨다');
  assert.ok(incomingMatrix(less).fails.some((f) => f.includes(keys[0]) && /미등재/.test(f)));
  const more = { ...INCOMING_STATUS, 'RC16-D:9z': { status: '미구현', impl: '', note: '없는 판' } };
  assert.ok(incomingMatrix(more).fails.some((f) => f.includes('RC16-D:9z') && /판 없음/.test(f)));
});

/* ★0354 T1 — E 버킷 범위 줄. 「미구현 M」 만 찍으면 분모(라이브 N)와 정본 밖 incoming 판(K)이 안 보인다 —
 *   incoming 판 안의 미구현은 M 에 안 들어간다(정본 순회 밖). 세 수는 전부 계산이다(박지 않는다). */
test('T1a E 버킷 범위 줄 — 순수 함수 · 세 수는 입력에서 계산', async () => {
  const { eBucketLine } = await import('./comp-coverage-matrix.mjs');
  assert.equal(typeof eBucketLine, 'function', 'eBucketLine 이 export 돼야 한다');
  const rows = [{ status: '미구현' }, { status: '구현됨(미러)' }, { status: '미구현' }, { status: '비화면' }];
  const im = { rows: [{}, {}, {}, {}, {}] };
  assert.equal(eBucketLine(rows, im), 'E 버킷 = 라이브 아트보드 4 중 미구현 2 · incoming 판 5 는 E 버킷 밖');
  assert.equal(eBucketLine([], { rows: [] }), 'E 버킷 = 라이브 아트보드 0 중 미구현 0 · incoming 판 0 는 E 버킷 밖');
});

test('T1b 현재 값 74 · 0 · 127가 CLI 출력에 한 줄로 찍힌다(0433 TBL: E 4 → 3 · 0434 IM2: incoming 94 → 97)', { skip: LIVE_MISSING && '컴프 스냅샷 부재 — 검사 불가' }, async () => {
  const { eBucketLine } = await import('./comp-coverage-matrix.mjs');
  const { rows } = matrix(LIVE);
  const line = eBucketLine(rows, incomingMatrix());
  // 0449 §5-5 · b2b22e5 · K-036: 옛 판 E 절대수 3→0(incoming 은 그대로).
  assert.equal(line, 'E 버킷 = 라이브 아트보드 74 중 미구현 0 · incoming 판 127 는 E 버킷 밖');
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync(process.execPath, [join(ROOT, 'tools', 'comp-coverage-matrix.mjs')], { encoding: 'utf8', cwd: ROOT });
  const hits = r.stdout.split('\n').filter((l) => l === line);
  assert.deepEqual(hits, [line], 'CLI 출력에 그 줄이 정확히 1 번');
});

/* ★2026-10-23 `0364 §19-2` — 대조 판 선언(refs). 판 id 문법은 화면 판 문법이고, 7e-ref 처럼 **화면이 아닌 대조 판**은 문법을 넓히지 않고
 *   **이름으로 선언**한다(13b-ref 와 같은 뜻). 규칙: ⓐ 선언 id 가 판 문법에 맞으면 문제(화면 판을 숨길 수 없다) ⓑ 선언 여는 태그가 정확히 1 회가 아니면 문제
 *   ⓒ 항등 divIds === ids + 유효 refs ⓓ 기본값 [] = 선언 없는 호출부는 그대로 「판 문법이 좁다」(모르면 터진다). */
test('IN4 ★v2Boards refs — 선언된 대조 판만 항등에 든다 · 선언 없음/화면 판 꼴/없음/둘 = 문제', async () => {
  const { v2Boards, INCOMING_KNOWN: KNOWN } = await import('./_comp-incoming.mjs');
  const board = (id) => `\n<!-- ${id} -->\n<div id="${id}" data-screen-label="${id}">x</div>`;
  const refDiv = (id) => `\n<!-- ${id} 대조 판 -->\n<div id="${id}" data-screen-label="${id}">r</div>`;
  const base = board('19i') + board('19i-2') + refDiv('7e-ref');
  const ok = v2Boards(base, ['7e-ref']);
  assert.deepEqual(ok.problems, [], '선언된 대조 판 하나 = 문제 0');
  assert.deepEqual(ok.ids, ['19i', '19i-2']);
  assert.deepEqual(ok.refs, ['7e-ref']);
  assert.ok(v2Boards(base).problems.some((p) => /판 문법이 좁다/.test(p)), '선언 없음(기본 []) = 「판 문법이 좁다」 그대로');
  assert.ok(v2Boards(base, ['7f-ref']).problems.length > 0, '없는 id 선언(꼴은 맞음) = 문제(낡은 선언)');
  // ★0366 T157 ⓐ — 이름 꼴은 `<판 id>-ref` 만. 밖이면 던진다(뮤턴트 19I · x · 7e-zzz — 본문에 정확히 1 회 있어도 던진다).
  const loose = base + refDiv('x') + refDiv('19I') + refDiv('7e-zzz');
  for (const bad of ['19I', 'x', '7e-zzz', 'ref', '-ref', '7e-REF'])
    assert.throws(() => v2Boards(loose, [bad]), /이름 꼴 밖/, '꼴 밖 선언 ' + bad + ' = 던짐');
  assert.deepEqual(v2Boards(loose, ['7e-ref']).refs, ['7e-ref'], '꼴 안(7e-ref) 은 그대로 초록');
  assert.ok(v2Boards(base, ['19i']).problems.some((p) => /화면 판 id 꼴/.test(p)), '화면 판 id 꼴 선언 = 문제(숨길 수 없다)');
  assert.ok(v2Boards(base + refDiv('7e-ref'), ['7e-ref']).problems.length > 0, '여는 태그 둘 = 문제(모호)');
  // 실제 등재: RC27-Q 행은 refs 7e-ref 를 선언한다 · 다른 행은 선언 0.
  const q = KNOWN.find((k) => k.req === 'RC27-Q');
  assert.deepEqual(q && q.refs, ['7e-ref'], 'RC27-Q 등재 행에 refs 7e-ref');
  assert.deepEqual(KNOWN.filter((k) => k.refs && k.req !== 'RC27-Q').map((k) => k.req), [], '다른 행은 refs 선언 0');
});

// ★PW(판정 0409 §3) — premiseWatch 잠금. 도구 게이트·출력은 바꾸지 않는다.
test('premiseWatch 잠금 — 지금 값 · 소스 표지 수와 일치 (이 잠금은 표지의 있고 없음만 본다 — 근거가 약해짐 · 문서 밖 결정은 사람이 본다)',
  { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
    const { rows } = matrix(LIVE);
    const pw = premiseWatch(rows);
    // ① 지금 값 리터럴(head 는 본문 발췌라 제외 — 필드 셋만)
    assert.deepEqual(pw.map(({ art, idx, closed }) => ({ art, idx, closed })), [{ art: '13g', idx: 2, closed: true }]); // ★2026-11-10(0413 RV2) false → true — ⑥ 이 닫혔다. 표지(근거 보류)는 K-035 답까지 남는다
    // ② 독립 계산: 도구 소스에서 표지가 든 note 문자열 줄을 센다(주석 줄 · 상수 정의 줄 제외)
    const src = readFileSync(join(ROOT, 'tools', 'comp-coverage-matrix.mjs'), 'utf8');
    const mark = '【근거 보류';   // 【근거 보류
    assert.equal(PREMISE_HOLD_MARK, mark, '표지 상수가 바뀌었다');
    const noteLines = src.split('\n').filter((l) => l.includes(mark)
      && !/^\s*\*/.test(l) && !/PREMISE_HOLD_MARK\s*=/.test(l));
    assert.equal(noteLines.length, 1, '소스의 표지 든 note 줄 수');
    assert.equal(pw.length, noteLines.length, '함수 결과 길이 = 소스에서 센 표지 수');
  });

/* ══ RV4 닫힘 니들 축 (2026-11-13 · 0428 §5 행 2) — 반입본 글자로 닫은 충돌을 반입본에서 다시 잰다 ═══════════
 * ★관측 대상: `_comp-import/incoming/` 의 RC32-V · RC33-W 원문(판 구간 = div 균형). ⚠️**안 보는 것**: 라이브 병합 여부 · 구현 · 그림.
 *   이 시험의 초록은 「반입본 글자가 계약과 맞다」이지 「화면이 고쳐졌다」가 아니다(R4·R5 구현이 따로 닫는다). */
const INC = (f) => join(ROOT, '_comp-import', 'incoming', f);
const RV4_MISSING = !existsSync(INC('RC32-V-board-fixes.dc.html')) || !existsSync(INC('RC33-W-today-revisit.dc.html'));
const readInc = (f) => readFileSync(INC(f), 'utf8');

test('RV4-1 닫힘 니들 전수 — 닫힌 충돌 11 · 판 구간 12 · 니들 판정 33 · 실패 0 (절대수)', { skip: (LIVE_MISSING || RV4_MISSING) && '컴프·반입본 스냅샷 부재' }, () => {
  const { rows } = matrix(LIVE);
  const a = closedNeedlesAudit(rows);
  assert.equal(a.closed, 11, '반입본 글자로 닫은 충돌 11(14b 1 · 14c 2 · 14d 1 · 14e 1 · 14f 3 · 14g 2 · 13i 1)');
  assert.equal(a.parts, 12, '판 구간 12 = 14b 1 · 14c 2 · 14d 1 · 14e 1 · 14f 3 · 14g 2 · 13i 2(23b·23c 두 판)');
  assert.equal(a.checks, 33, '니들 판정 33(있음 + 없음)');
  assert.deepEqual(a.fails, [], '실패 0');
  assert.equal(a.items.filter((i) => i.expect === 'present' && i.count < 1).length, 0, '새 글자는 전부 있다');
  assert.equal(a.items.filter((i) => i.expect === 'absent' && i.count > 0).length, 0, '옛 글자는 전부 0');
  // 열린 충돌은 둘뿐 — 13c#0 · 14h#0 (RV4 가 닫지 않는다).
  const cc = conflictCounts(rows);
  assert.equal(cc.open, 2);
  const open = rows.flatMap((r) => (r.conflicts || []).map((k, i) => ({ art: r.art, i, k })).filter((x) => !x.k.closed)).map((x) => `${x.art}#${x.i}`);
  assert.deepEqual([...open].sort(), ['13c#0', '14h#0'],'열린 충돌 이름까지 잠근다 — 수만 보면 다른 둘로 바뀌어도 모른다');
});

test('RV4-2 뮤테이션 — 반입본 사본에서 새 글자를 옛 글자로 되돌리면 그 충돌이 다시 빨강 · 옛 글자를 판 안에 더해도 빨강', { skip: (LIVE_MISSING || RV4_MISSING) && '컴프·반입본 스냅샷 부재' }, () => {
  const { rows } = matrix(LIVE);
  const base = closedNeedlesAudit(rows, readInc);
  assert.equal(base.fails.length, 0, '기준선이 초록이어야 뮤테이션을 해석할 수 있다');
  const NEW = '비슷한 사람이<br>많이 모였어요';
  const OLD = '이 판은<br>불 기운이 몰려 있어요';
  const f32 = 'RC32-V-board-fixes.dc.html';
  const orig = readInc(f32);
  // ⓐ 22a 구간의 새 제목을 옛 제목으로 — 14b 만 빨강(22b·22c 의 같은 글자는 건드리지 않는다 → 구간 단위로 바꾼다).
  const at = orig.indexOf('id="22a"');
  const end = orig.indexOf('id="22b"');
  assert.ok(at > 0 && end > at);
  const seg = orig.slice(at, end);
  assert.ok(seg.includes(NEW), '고착 가드 — 22a 구간에 새 제목이 실제로 있다');
  const mutated = orig.slice(0, at) + seg.split(NEW).join(OLD) + orig.slice(end);
  assert.notEqual(mutated, orig, '고착 가드 — 주입이 입력을 바꿨다');
  const m = closedNeedlesAudit(rows, (f) => (f === f32 ? mutated : readInc(f)));
  assert.ok(m.fails.length >= 2, `14b 가 다시 빨강 — 새 글자 없음 + 옛 글자 남음 (실측 ${m.fails.length})`);
  assert.ok(m.fails.every((x) => x.includes('`14b`')), '빨강은 14b 하나에서만 난다(다른 충돌은 초록 그대로): ' + JSON.stringify(m.fails));
  assert.ok(m.fails.some((x) => x.includes('새 글자가 **없다**')) && m.fails.some((x) => x.includes('옛 글자가')));
  // ⓑ 옛 글자만 더하기 — 22h 구간의 「다음 모임 훅」 앞에 「다음 판 훅」 을 넣으면 14f⑦ 만 빨강.
  const at8 = orig.indexOf('다음 모임 훅');
  assert.ok(at8 > orig.indexOf('id="22h"'), '고착 가드 — 22h 구간 안의 「다음 모임 훅」');
  const m2src = orig.replace('다음 모임 훅', '다음 판 훅 다음 모임 훅');
  assert.notEqual(m2src, orig);
  const m2 = closedNeedlesAudit(rows, (f) => (f === f32 ? m2src : readInc(f)));
  assert.equal(m2.fails.length, 1, JSON.stringify(m2.fails));
  assert.ok(m2.fails[0].includes('`14f`') && m2.fails[0].includes('다음 판 훅'));
});

test('RV4-3 터지는 경로 — 파일 부재 · 판 구간 부재는 조용히 통과하지 않는다', { skip: (LIVE_MISSING || RV4_MISSING) && '컴프·반입본 스냅샷 부재' }, () => {
  const { rows } = matrix(LIVE);
  assert.throws(() => closedNeedlesAudit(rows, () => { throw new Error('반입본 부재'); }), /반입본 부재/);
  assert.throws(() => closedNeedlesAudit(rows, () => '<div>판 없음</div>'), /구간을 못 잡았다|판/);
});

/* ═══ OV — incoming 같은 판 id 겹침(2026-11-15 · RC36-Z 반입 · 지시 `0432 §4-3`) ═══════════════════════════════════
 *   옛 도구는 겹침을 조용히 둘 다 셌다(키 `요청:판` · 판 94 ↔ 고유 id 88 이어도 안 울었다). 규율(문자열을 구조로 해석하는 코드):
 *   뮤테이션 대조 + 절대수 + 모르면 던짐. ⚠️이 잠금이 **안 보는 것**: 라이브 정본과의 id 병존(세기만 · 처분 0) · 그림·배치. */
const OVK = (extra = {}) => [{ req: 'A' }, { req: 'B', ...extra }, { req: 'C' }];
const OVE = () => [{ file: 'a', req: 'A', boards: ['1a', '2a'] }, { file: 'b', req: 'B', boards: ['2a', '3a'] }, { file: 'c', req: 'C', boards: ['4a'] }];

test('OV1 ★겹침 처분 — 갈음 · 동명이판 · 선언 없음/낡음/양쪽/뒤 · 모르는 요청 = 던짐 · 절대수', () => {
  // 기준선 — 겹침 1(2a) = 갈음 1 · 문제 0
  const ok = incomingOverlap(OVE(), OVK({ supersedes: { '2a': 'A' } }));
  assert.deepEqual(ok.problems, []);
  assert.deepEqual(ok.overlaps, [{ id: '2a', reqs: ['A', 'B'] }]);
  assert.deepEqual(ok.superseded, [{ key: 'A:2a', by: 'B' }]);
  assert.equal(ok.sameName.length, 0);
  // 뮤테이션 1 — 선언을 빼면 「선언 없는 겹침」 하나(옛 도구는 0 = 조용히 통과)
  const none = incomingOverlap(OVE(), OVK());
  assert.equal(none.problems.length, 1, JSON.stringify(none.problems));
  assert.match(none.problems[0], /선언 없는 겹침: 판 2a/);
  // 뮤테이션 2 — 동명이판 선언 = 문제 0 · 갈음 0 · 동명 1
  const same = incomingOverlap(OVE(), OVK({ sameIdOther: { '2a': 'A' } }));
  assert.deepEqual([same.problems.length, same.superseded.length, same.sameName.length], [0, 0, 1]);
  assert.deepEqual(same.sameName, [{ id: '2a', reqs: ['A', 'B'] }]);
  // 뮤테이션 3 — 겹치지 않는 판(3a)을 선언 = 낡은 선언
  const stale = incomingOverlap(OVE(), OVK({ supersedes: { '2a': 'A', '3a': 'A' } }));
  assert.equal(stale.problems.length, 1, JSON.stringify(stale.problems));
  assert.match(stale.problems[0], /낡은 선언: B\.supersedes 의 판 3a/);
  // 뮤테이션 4 — 같은 (판, 요청)을 두 갈래에 선언
  const both = incomingOverlap(OVE(), OVK({ supersedes: { '2a': 'A' }, sameIdOther: { '2a': 'A' } }));
  assert.ok(both.problems.some((p) => /양쪽에/.test(p)), JSON.stringify(both.problems));
  // 뮤테이션 5 — 모르면 던진다: 모르는 요청 · 뒤 파일 · 같은 파일 · 문자열 아님 · 파일 항목 없음
  assert.throws(() => incomingOverlap(OVE(), OVK({ supersedes: { '2a': 'Z' } })), /모르는 요청 Z/);
  assert.throws(() => incomingOverlap(OVE(), [{ req: 'A', supersedes: { '2a': 'B' } }, { req: 'B' }, { req: 'C' }]), /앞\*\* 반입/);
  assert.throws(() => incomingOverlap(OVE(), OVK({ supersedes: { '2a': 'B' } })), /앞\*\* 반입/);
  assert.throws(() => incomingOverlap(OVE(), OVK({ supersedes: { '2a': 7 } })), /문자열이 아니다/);
  assert.throws(() => incomingOverlap(OVE().slice(0, 1), [{ req: 'A' }, { req: 'B', supersedes: { '2a': 'A' } }]), /모르는 요청 A|항목에 없다/);
  // 셋이 겹치면 짝마다 선언 — 하나만 선언하면 나머지 짝이 문제로 남는다
  const e3 = [{ file: 'a', req: 'A', boards: ['2a'] }, { file: 'b', req: 'B', boards: ['2a'] }, { file: 'c', req: 'C', boards: ['2a'] }];
  const part = incomingOverlap(e3, [{ req: 'A' }, { req: 'B', supersedes: { '2a': 'A' } }, { req: 'C', supersedes: { '2a': ['B'] } }]);
  assert.equal(part.problems.length, 1, '3 파일 겹침 — A↔C 짝이 선언 없음: ' + JSON.stringify(part.problems));
  const full = incomingOverlap(e3, [{ req: 'A' }, { req: 'B', supersedes: { '2a': 'A' } }, { req: 'C', supersedes: { '2a': ['A', 'B'] } }]);
  assert.deepEqual([full.problems.length, full.overlaps.length, full.superseded.length], [0, 1, 3]);
  // 고착 가드 — 뮤테이션 입력이 기준선과 실제로 달랐다
  assert.notDeepEqual(OVK(), OVK({ supersedes: { '2a': 'A' } }));
});

test('OV2 ★등재된 반입 전체 — 겹침을 정의대로 다시 세고 선언이 전부 맞는다(고유 id · 겹침 수)', { skip: INC_MISSING }, () => {
  const entries = INCOMING_KNOWN.filter((k) => k.role === 'boards')
    .map((k) => ({ file: k.file, req: k.req, boards: v2Boards(readFileSync(incomingPath(k.file), 'utf8'), k.refs || []).ids }));
  const o = incomingOverlap(entries);
  assert.deepEqual(o.problems, []);
  // ★절대수(2026-11-15 RC36-Z) — 판 94 · 고유 id 88 · 겹침 id 6 = 갈음 5(RC32-V 22c·22d·22f·22h·22i ← RC36-Z) + 동명이판 1(RC22-J 14b ≠ RC36-Z 14b)
  /* ★0434 IM2 — 판 97(RC37-Z 3 = 22c·22f·22h 가 RC36-Z 를 칸 단위로 갈음 · 체인 RC32-V ← RC36-Z ← RC37-Z) · 고유 id 88 불변 · 겹침 id 6 불변 · 갈음 짝 5 → 11
   *   (RC36-Z ← RC37-Z 3 + 맨 앞 RC32-V ← RC37-Z 3 — 셋이 겹치면 짝마다 선언하는 옛 계약 OV1 · 간접 처분 0) · 갈음당한 행(고유)은 5 → 8. */
  assert.deepEqual(o.superseded.map((s) => s.key + '←' + s.by).sort(),
    ['RC32-V:22c←RC36-Z', 'RC32-V:22c←RC37-Z', 'RC32-V:22d←RC36-Z', 'RC32-V:22f←RC36-Z', 'RC32-V:22f←RC37-Z', 'RC32-V:22h←RC36-Z', 'RC32-V:22h←RC37-Z', 'RC32-V:22i←RC36-Z', 'RC36-Z:22c←RC37-Z', 'RC36-Z:22f←RC37-Z', 'RC36-Z:22h←RC37-Z']);
  assert.deepEqual(o.sameName, [{ id: '14b', reqs: ['RC22-J', 'RC36-Z'] }]);
  assert.deepEqual(o.overlaps.map((x) => x.id).sort(), ['14b', '22c', '22d', '22f', '22h', '22i']);
  // 독립 재계산 — 구현(Map 누적)을 베끼지 않고 id 별로 파일을 거른다
  const all = [...new Set(entries.flatMap((e) => e.boards))];
  const multi = all.filter((id) => entries.filter((e) => e.boards.includes(id)).length > 1);
  assert.equal(o.overlaps.length, multi.length, '겹침 id 수');
  assert.deepEqual(o.overlaps.map((x) => x.id).sort(), multi.slice().sort());
  const total = entries.reduce((n, e) => n + e.boards.length, 0);
  assert.equal(total - all.length, o.overlaps.reduce((n, x) => n + x.reqs.length - 1, 0), '판 수 − 고유 id 수 = 겹친 만큼');
  console.log('   incoming 판 ' + total + ' · 고유 id ' + all.length + ' · 겹침 id ' + multi.length + ' = 갈음 ' + o.superseded.length + ' + 동명이판 ' + o.sameName.length);
  // 뮤테이션 — 모든 선언을 지우면 겹침 하나당 문제 하나(겹침 id 수와 같다 = 이 자가 실제 겹침을 본다)
  const stripped = INCOMING_KNOWN.map((k) => ({ req: k.req }));
  const m = incomingOverlap(entries, stripped);
  assert.equal(m.problems.length, o.overlaps.reduce((n, x) => n + (x.reqs.length * (x.reqs.length - 1)) / 2, 0), '선언 0 → 겹친 짝마다 문제');
  assert.equal(m.superseded.length + m.sameName.length, 0);
});

test('OV3 라이브 정본과의 id 병존 — 세기만 한다(처분 0) · 정의대로 다시 센다 · 없는 정본이면 던진다', { skip: (INC_MISSING || LIVE_MISSING) && '반입본·컴프 스냅샷 부재' }, () => {
  /* ★G1(0433 §4-4) — 기대값은 도구의 바늘을 베끼지 않고 **판 정의**로 센다.
   *   판 정의(v2) = 라이브 파일에서 **줄 머리에 오는 `<div id="X" style=`**(`<section>` · `<span>` 배지 · `<template>` 은 판이 아니다 · 파일을 읽고 정한 정의 · 줄 단위로 읽어 도구의 includes 와 다른 길).
   *   옛 바늘(`<div id data-screen-label>`)은 이 파일에서 0 매치였는데 옛 OV3 가 같은 바늘로 기대값을 다시 세서 0 = 0 으로 통과했다. */
  const v1 = readFileSync(join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html'), 'utf8');
  const v2 = readFileSync(join(ROOT, '_comp-import', 'live-Lumi-v2.dc.html'), 'utf8');
  const v2Ids = [];
  for (const line of v2.split('\n')) { const m = /^\s*<div id="([^"]+)" style=/.exec(line); if (m) v2Ids.push(m[1]); }
  assert.equal(new Set(v2Ids).size, v2Ids.length, 'v2 판 id 가 겹친다 — 정의 재검토');
  assert.ok(v2Ids.length >= 28, `v2 판 ${v2Ids.length} — 정의가 판을 놓친다(28 이상이어야 한다)`);
  const v1Ids = [...v1.matchAll(/<span id="([^"]+)"/g)].map((m) => m[1]);
  const ids = [...new Set([...v2Ids, '8a', '2a', '22c', '99z'])];
  const got = canonIdOverlap(ids);
  const expect = ids.map((id) => ({ id, in: [v1Ids.includes(id) && 'v1', v2Ids.includes(id) && 'v2'].filter(Boolean) }))
    .filter((x) => x.in.length);
  const v2Hit = v2Ids.filter((id) => got.some((x) => x.id === id && x.in.includes('v2'))).length;
  console.log(`OV3 v2 판 ${v2Hit}/${v2Ids.length} · v1 배지 ${v1Ids.length}`);
  assert.equal(v2Hit, v2Ids.length, `v2 판 ${v2Hit}/${v2Ids.length} — 도구가 v2 판을 놓친다`);
  assert.deepEqual(got, expect);
  assert.ok(got.some((x) => x.id === '8a') && !got.some((x) => x.id === '99z'), '대조군 — 있는 id 는 잡히고 없는 id 는 안 잡힌다');
  assert.deepEqual(canonIdOverlap(['7e']), [{ id: '7e', in: ['v1', 'v2'] }], '같은 id 7e 는 v1(로딩 스켈레톤) · v2 에서 서로 다른 판이다 — (정본 파일, 판 id) 쌍으로 센다');
  assert.throws(() => canonIdOverlap(['8a'], join(ROOT, 'tools')), /라이브 정본 부재/);
});

test('OV3b 정본에서 판 꼴이 0 매치면 던진다 — 조용히 0 금지(옛 꼴 · 빈 글자 · 판 아닌 요소만)', () => {
  assert.throws(() => assertCanonShape('v2', '<div id="7e" data-screen-label="7e">옛 꼴</div>\n'), /판 꼴 0 매치/);
  assert.throws(() => assertCanonShape('v2', ''), /판 꼴 0 매치/);
  assert.throws(() => assertCanonShape('v1', '<div id="7e" style="x">v2 꼴은 v1 판이 아니다</div>'), /판 꼴 0 매치/);
  assert.equal(assertCanonShape('v2', '  <div id="7e" style="x">\n  <div id="7f" style="y">'), 2);
  assert.equal(assertCanonShape('v1', '<span id="2a" class="b">'), 1);
  /* 도구가 실제로 부르는지 — 정본 글자를 옛 꼴로 바꿔 끼우면 canonIdOverlap 자신이 던진다(호출을 지운 뮤턴트 M2 를 문다) */
  assert.throws(() => canonIdOverlap(['7e'], undefined, { v2: '<div id="7e" data-screen-label="7e">' }), /판 꼴 0 매치/);
  assert.throws(() => canonIdOverlap(['7e'], undefined, { v1: '<b id="7e">' }), /판 꼴 0 매치/);
});

/* ═══ CN — 정본 갈음 선언(2026-11-15 · 감독 `0433 §3-2` 단계 2 · 웨이브 F 행 CN · Kenny (b)) ═══════════════════════════════════
 *   반입 판이 라이브 정본의 같은 id 판과 겹칠 때, 선언은 **(정본 파일, 판 id) 쌍**이다(같은 id 가 v1 · v2 에서 다른 판 — 7e·4a·4e 실측).
 *   세 갈래: 갈음(`canonSupersedes` · 라이브 판 구간 sha256 을 박는다) · 동명이판(`canonSameIdOther`) · 병존 미처분(`canonPending` · 사유).
 *   ★규율(문자열을 구조로 해석하는 코드): 판 구간 자르기는 **이 시험이 독립 구현**(글자 오프셋)으로 다시 센다 — 도구는 줄 단위.
 *   ★총괄 정정(0433 위): 갈음 4(2a·4e ← v1 · 7e·4a ← v2) · 14b 는 병존 미처분으로 남는다(수로 찍는다).
 *   ⚠️안 보는 것: 판의 그림·배치 · 갈음 판이 코드에 반영됐는가(F2R 몫) · 반입본 자체가 정본 글자와 같은가. */
import * as CNI from './_comp-incoming.mjs';

const CN_ZFILE = 'RC36-Z-codex-r3.dc.html';
const CN_V1 = 'live-Yeona-Redesign.dc.html';
const CN_V2 = 'live-Lumi-v2.dc.html';
const CN_MISSING = INC_MISSING || LIVE_MISSING || (!existsSync(join(ROOT, '_comp-import', CN_V2)) && '라이브 v2 부재');
const cnLive = (tag) => readFileSync(join(ROOT, '_comp-import', tag === 'v1' ? CN_V1 : CN_V2), 'utf8');
const cnEntries = () => INCOMING_KNOWN.filter((k) => k.role === 'boards')
  .map((k) => ({ file: k.file, req: k.req, boards: v2Boards(readFileSync(incomingPath(k.file), 'utf8'), k.refs || []).ids }));
/** 독립 구현 — 글자 오프셋으로 판 시작 줄(v1 `<span id>` 가 든 줄 · v2 줄 머리 `<div id style=`)을 찾고 다음 시작 줄 앞까지(마지막 개행 뺌)를 자른다. */
function cnRefSeg(text, tag, id) {
  const re = tag === 'v1' ? /^.*<span id="([^"]+)".*$/gm : /^[ \t]*<div id="([^"]+)" style=.*$/gm;
  const hits = [...text.matchAll(re)].map((m) => ({ id: m[1], at: m.index }));
  const k = hits.findIndex((h) => h.id === id);
  assert.ok(k >= 0, `ref: ${tag} 판 ${id} 없음`);
  /* 중복 검사 = 「처음 위치 = 마지막 위치」 — 훑은 개수를 절대수로 못박지 않는다(count-locks 가 `.length, 1` 꼴을 개수 잠금으로 읽는다). */
  assert.equal(hits.findLastIndex((h) => h.id === id), k, `ref: ${tag} 판 ${id} 중복`);
  const next = k + 1 < hits.length ? hits[k + 1].at : text.length;
  return { text: text.slice(hits[k].at, next).replace(/\n$/, ''), at: hits[k].at, next };
}
const cnSha = (s) => createHash('sha256').update(s).digest('hex');
const cnWith = (patch) => INCOMING_KNOWN.map((k) => (k.file === CN_ZFILE ? Object.freeze({ ...k, ...patch(k) }) : k));
const cnDrop = (field, id, canon) => cnWith((k) => ({ [field]: k[field].filter((d) => !(d.id === id && d.canon === canon)) }));
/** 판 구간 안 글자 하나를 바꾼 정본 사본(구간 첫 글자 · 구간 마지막 줄 · 중간). */
function cnFlip(tag, id, where) {
  const text = cnLive(tag);
  const seg = cnRefSeg(text, tag, id);
  // first = 시작 줄의 마지막 글자(줄 머리 꼴을 안 깬다) · last = 구간의 마지막 글자 · middle = 가운데
  const at = where === 'first' ? seg.at + seg.text.indexOf('\n') - 1 : where === 'last' ? seg.at + seg.text.length - 1 : seg.at + Math.floor(seg.text.length / 2);
  const out = text.slice(0, at) + (text[at] === 'X' ? 'Y' : 'X') + text.slice(at + 1);
  assert.notEqual(out, text, `고착 — ${tag} ${id} ${where} 변경이 입력을 안 바꿨다`);
  return out;
}

test('CN1 ★정본 겹침 처분 절대수 — 갈음 4 · 동명이판 3 · 병존 미처분 26(14b 1 + 이전 반입 25) · 선언 없음 0 · 독립 재계산', { skip: CN_MISSING }, () => {
  const d = CNI.canonDisposition(cnEntries());
  assert.deepEqual(d.problems, []);
  assert.deepEqual(d.replaced.map((x) => x.key).sort(), ['RC36-Z:2a@v1', 'RC36-Z:4a@v2', 'RC36-Z:4e@v1', 'RC36-Z:7e@v2']);
  assert.deepEqual(d.sameName.map((x) => x.key).sort(), ['RC36-Z:4a@v1', 'RC36-Z:4e@v2', 'RC36-Z:7e@v1']);
  assert.deepEqual(d.pending.map((x) => x.key), ['RC36-Z:14b@v1']);
  assert.equal(d.legacy.length, 25);
  // ★총괄 정정 — 14b 는 갈음에 없다
  assert.ok(!d.replaced.some((x) => x.id === '14b'));
  // 독립 재계산 — 판 시작 줄에서 직접 id 를 읽어 (요청, id, 정본) 쌍을 센다(도구의 includes 와 다른 길)
  const heads = { v1: [...cnLive('v1').matchAll(/^.*<span id="([^"]+)".*$/gm)].map((m) => m[1]),
    v2: [...cnLive('v2').matchAll(/^[ \t]*<div id="([^"]+)" style=.*$/gm)].map((m) => m[1]) };
  let pairs = 0;
  for (const e of cnEntries()) for (const id of e.boards) for (const tag of ['v1', 'v2']) if (heads[tag].includes(id)) pairs++;
  assert.equal(pairs, 33, '정본 겹침 쌍(요청 · 판 · 정본)');
  assert.equal(d.counts.pairs, pairs);
  assert.equal(d.counts.replaced + d.counts.sameName + d.counts.pending + d.counts.legacy, pairs, '쌍 = 갈음 + 동명이판 + 미처분(14b) + 이전 반입');
  assert.deepEqual([d.counts.replaced, d.counts.sameName, d.counts.pending, d.counts.legacy], [4, 3, 1, 25]);
  console.log(`   CN1 정본 겹침 쌍 ${pairs} = 갈음 ${d.counts.replaced} · 동명이판 ${d.counts.sameName} · 병존 미처분 ${d.counts.pending + d.counts.legacy}(14b ${d.counts.pending} + 이전 반입 ${d.counts.legacy})`);
});

test('CN2 ★갈음 선언의 sha256 = 라이브 판 구간을 독립 구현으로 잘라 다시 계산한 값(4/4) · 구간 정의', { skip: CN_MISSING }, () => {
  const k = CNI.knownOf(CN_ZFILE);
  assert.equal(k.canonSupersedes.length, 4);
  const want = [['2a', CN_V1, 'v1'], ['4e', CN_V1, 'v1'], ['7e', CN_V2, 'v2'], ['4a', CN_V2, 'v2']];
  assert.deepEqual(k.canonSupersedes.map((d) => [d.id, d.canon]).sort(), want.map(([id, c]) => [id, c]).sort());
  let n = 0;
  for (const [id, canon, tag] of want) {
    const d = k.canonSupersedes.find((x) => x.id === id && x.canon === canon);
    assert.equal(d.sha256, cnSha(cnRefSeg(cnLive(tag), tag, id).text), `${canon} 판 ${id} 구간 sha`);
    n++;
  }
  // 구간 정의 — 도구 쪽 자르기와 독립 구현이 4/4 같은 글자를 자른다
  for (const [id, , tag] of want) assert.equal(CNI.canonSegments(tag, cnLive(tag)).get(id).text, cnRefSeg(cnLive(tag), tag, id).text);
  assert.equal(CNI.canonSegments('v1', cnLive('v1')).size, 74);
  assert.equal(CNI.canonSegments('v2', cnLive('v2')).size, 29);
  console.log(`   CN2 갈음 sha ${n}/4 일치 · 판 구간 v1 74 · v2 29`);
});

test('CN3 ★뮤턴트 — 선언 한 줄 지우면 빨강(갈음 4 · 동명이판 3 · 병존 미처분 1 · 전부) — 선언 없는 정본 겹침', { skip: CN_MISSING }, () => {
  const E = cnEntries();
  const cases = [
    ['canonSupersedes', '2a', CN_V1], ['canonSupersedes', '4e', CN_V1], ['canonSupersedes', '7e', CN_V2], ['canonSupersedes', '4a', CN_V2],
    ['canonSameIdOther', '7e', CN_V1], ['canonSameIdOther', '4a', CN_V1], ['canonSameIdOther', '4e', CN_V2],
    ['canonPending', '14b', CN_V1],
  ];
  for (const [field, id, canon] of cases) {
    const d = CNI.canonDisposition(E, cnDrop(field, id, canon));
    const tag = canon === CN_V1 ? 'v1' : 'v2';
    assert.equal(d.problems.length, 1, `${field} ${id}@${tag} 를 지웠는데 문제 ${d.problems.length}: ${JSON.stringify(d.problems)}`);
    assert.match(d.problems[0], new RegExp('선언 없는 정본 겹침.*RC36-Z:' + id + '@' + tag));
  }
  const none = CNI.canonDisposition(E, cnWith(() => ({ canonSupersedes: [], canonSameIdOther: [], canonPending: [] })));
  assert.equal(none.problems.length, 8, '선언 전부 지우면 RC36-Z 쌍 8 이 전부 선언 없음');
  console.log(`   CN3 한 줄씩 지운 뮤턴트 ${cases.length}/${cases.length} 빨강 · 전부 지움 ${none.problems.length}/8`);
});

test('CN4 ★뮤턴트 — 갈음된 라이브 판 구간이 한 글자라도 바뀌면 FAIL(「갈음된 판이 라이브에서 다시 바뀌었다 — 감독」) · 구간 밖은 안 운다', { skip: CN_MISSING }, () => {
  const E = cnEntries();
  let hit = 0;
  for (const [id, tag] of [['2a', 'v1'], ['4e', 'v1'], ['7e', 'v2'], ['4a', 'v2']]) {
    for (const where of ['first', 'middle', 'last']) {
      const d = CNI.canonDisposition(E, INCOMING_KNOWN, ROOT, { [tag]: cnFlip(tag, id, where) });
      assert.equal(d.problems.length, 1, `${tag} ${id} ${where}: ${JSON.stringify(d.problems)}`);
      assert.match(d.problems[0], /갈음된 판이 라이브에서 다시 바뀌었다 — 감독/);
      assert.ok(d.problems[0].includes(id) && d.problems[0].includes(tag === 'v1' ? CN_V1 : CN_V2), d.problems[0]);
      hit++;
    }
  }
  // 대조군 — 처분이 갈음이 아닌 판(동명이판 · 미처분)이나 구간 밖의 변경은 안 운다(sha 는 갈음된 판 구간만 본다)
  const quiet = [['v1', '14b', 'middle'], ['v1', '7e', 'middle'], ['v1', '4a', 'middle'], ['v2', '4e', 'middle'], ['v1', '8a', 'middle'], ['v2', '7f', 'middle'], ['v1', '2b', 'first']];
  for (const [tag, id, where] of quiet) {
    const d = CNI.canonDisposition(E, INCOMING_KNOWN, ROOT, { [tag]: cnFlip(tag, id, where) });
    assert.deepEqual(d.problems, [], `${tag} ${id} ${where} 변경은 갈음된 구간 밖인데 울었다`);
  }
  // 경계 — 구간 마지막 글자는 이 판 것(울림) · 다음 판 시작 줄 첫 글자는 다음 판 것(안 울림)
  const seg2a = cnRefSeg(cnLive('v1'), 'v1', '2a');
  const t = cnLive('v1');
  const edit = (at) => t.slice(0, at) + (t[at] === 'X' ? 'Y' : 'X') + t.slice(at + 1);
  assert.equal(CNI.canonDisposition(E, INCOMING_KNOWN, ROOT, { v1: edit(seg2a.next) }).problems.length, 0, '다음 판 시작 줄은 2a 구간이 아니다');
  assert.equal(CNI.canonDisposition(E, INCOMING_KNOWN, ROOT, { v1: edit(seg2a.next - 2) }).problems.length, 1, '2a 구간 마지막 글자는 2a 구간이다');
  console.log(`   CN4 구간 안 변경 ${hit}/12 빨강 · 구간 밖·갈음 아닌 판 변경 ${quiet.length}/${quiet.length} 안 움`);
});

test('CN5 ★모르면 던진다 — 모르는 정본 파일 · 그 판이 없는 정본 · 판 없는 요청 · 형식 틀린 sha · 정본 부재 · 판 id 중복', { skip: CN_MISSING }, () => {
  const E = cnEntries();
  const sup = CNI.knownOf(CN_ZFILE).canonSupersedes;
  const withDecl = (field, list) => cnWith(() => ({ [field]: list }));
  assert.throws(() => CNI.canonDisposition(E, withDecl('canonSupersedes', [{ ...sup[0], canon: 'live-Other.dc.html' }])), /모르는 정본 파일/);
  assert.throws(() => CNI.canonDisposition(E, withDecl('canonSameIdOther', [{ id: '2a', canon: CN_V2 }])), /그 판이 없는 정본/);
  assert.throws(() => CNI.canonDisposition(E, withDecl('canonPending', [{ id: '99z', canon: CN_V1, why: 'x' }])), /RC36-Z 의 판이 아니다/);
  assert.throws(() => CNI.canonDisposition(E, withDecl('canonSupersedes', [{ ...sup[0], id: '8a' }])), /RC36-Z 의 판이 아니다/);
  assert.throws(() => CNI.canonDisposition(E.filter((e) => e.req !== 'RC36-Z'), INCOMING_KNOWN), /판 파일이 항목에 없다/);
  assert.throws(() => CNI.canonDisposition(E, withDecl('canonSupersedes', [{ ...sup[0], sha256: 'abc' }])), /sha256 형식/);
  assert.throws(() => CNI.canonDisposition(E, withDecl('canonSupersedes', [{ id: '2a', canon: CN_V1 }])), /sha256 형식/);
  assert.throws(() => CNI.canonDisposition(E, INCOMING_KNOWN, join(ROOT, 'tools')), /라이브 정본 부재/);
  const dup = cnLive('v2') + '\n    <div id="7e" style="x">\n';
  assert.throws(() => CNI.canonDisposition(E, INCOMING_KNOWN, ROOT, { v2: dup }), /판 id 7e 가 둘/);
  // 라이브에서 갈음된 판의 시작 줄이 사라지면(디자인이 그 판을 지웠거나 꼴을 바꿨다) = 그 판이 없는 정본 → 던짐
  const gone = cnLive('v2').replace('\n    <div id="7e" style=', '\n    <div id="7e-x" style=');
  assert.notEqual(gone, cnLive('v2'), '고착 — 7e 시작 줄을 못 바꿨다');
  assert.throws(() => CNI.canonDisposition(E, INCOMING_KNOWN, ROOT, { v2: gone }), /그 판이 없는 정본/);
  assert.throws(() => CNI.canonSegments('v1', '<span id="a" style="x"></span><span id="b" style="y"></span>\n'), /한 줄에 판 시작이 둘/);
  assert.throws(() => CNI.canonSegments('v2', '<div id="7e" data-screen-label="7e">'), /판 꼴 0 매치/);
  // 같은 (판, 정본)을 두 갈래에 선언 = 문제(던짐 아님)
  const both = CNI.canonDisposition(E, cnWith((k) => ({ canonSameIdOther: [...k.canonSameIdOther, { id: '2a', canon: CN_V1 }] })));
  assert.ok(both.problems.some((p) => /두 갈래|두 번/.test(p)), JSON.stringify(both.problems));
  // 낡은 이전 반입 목록 — 겹치지 않는 쌍을 올리면 문제
  const stale = CNI.canonDisposition(E, INCOMING_KNOWN, ROOT, {}, [...CNI.CANON_LEGACY_PENDING, 'RC16-D:99z@v1']);
  assert.ok(stale.problems.some((p) => /낡은/.test(p) && p.includes('RC16-D:99z@v1')), JSON.stringify(stale.problems));
});

test('CN6 ★이전 반입 병존 목록 — 25 쌍 · 닫힌 목록(새 반입의 겹침은 선언 없으면 FAIL)', { skip: CN_MISSING }, () => {
  assert.equal(CNI.CANON_LEGACY_PENDING.length, 25);
  assert.equal(new Set(CNI.CANON_LEGACY_PENDING).size, 25);
  assert.ok(CNI.CANON_LEGACY_PENDING.every((s) => /^RC\d+-[A-Z]:\d+[a-z]@v[12]$/.test(s) && !s.startsWith('RC36-Z:')));
  // 새 요청이 정본과 겹치는 판을 들고 오면(선언 0) 문제 — 이전 반입 목록은 닫힌 목록이다
  const E = [...cnEntries(), { file: 'RC99-Q.dc.html', req: 'RC99-Q', boards: ['2a'] }];
  const known = [...INCOMING_KNOWN, { file: 'RC99-Q.dc.html', req: 'RC99-Q', role: 'boards', boards: ['2a'] }];
  const d = CNI.canonDisposition(E, known);
  assert.equal(d.problems.length, 1, JSON.stringify(d.problems));
  assert.match(d.problems[0], /선언 없는 정본 겹침.*RC99-Q:2a@v1/);
});

test('CN7 ★도구 출력 — incomingMatrix FAIL 0 · 한 줄에 처분 절대수 · 뮤턴트는 matrix FAIL 로 새어 나온다', { skip: CN_MISSING }, async () => {
  const { overlapLine } = await import('./comp-coverage-matrix.mjs');
  const im = incomingMatrix();
  assert.deepEqual(im.fails, []);
  const line = overlapLine(im);
  assert.match(line, /정본 겹침 처분 33 쌍\(정본 파일, 판 id 단위\) = 갈음 4\(RC36-Z:2a@v1·RC36-Z:4a@v2·RC36-Z:4e@v1·RC36-Z:7e@v2\) · 동명이판 3\(/);
  assert.match(line, /병존 미처분 26\(RC36-Z 14b 1 · 이전 반입 25\)/);
  assert.match(line, /선언 없음 0/);
  const k1 = incomingMatrix(undefined, { known: cnDrop('canonSupersedes', '2a', CN_V1) });
  assert.ok(k1.fails.some((f) => /^incoming 정본 겹침 — 선언 없는 정본 겹침.*RC36-Z:2a@v1/.test(f)), JSON.stringify(k1.fails));
  assert.match(overlapLine(k1), /선언 없음 1/);
  const k2 = incomingMatrix(undefined, { textOverride: { v2: cnFlip('v2', '7e', 'middle') } });
  assert.ok(k2.fails.some((f) => /갈음된 판이 라이브에서 다시 바뀌었다 — 감독/.test(f)), JSON.stringify(k2.fails));
  console.log('   CN7 ' + line.slice(line.indexOf('정본 겹침 처분')));
});

/* ═══ CC — 갈음은 **칸 단위**다(2026-11-16 · 감독 `0434 §3-1` · 웨이브 F 뒤 절반 행 CN2) ═══════════════════════════════════
 *   CN(`92ca3fc`)의 갈음은 판 통째였다 — 거짓이다. 반입본(RC36-Z) 판은 **브리프가 고치라 한 칸**만 그렸고 그 밖 칸의 정본은 갈음 전 판(라이브 판 · 앞 반입 판)이 그대로다.
 *   선언은 칸 목록(`cells`) 또는 명시 통째(`whole`) · 칸 셀렉터는 반입본 판 구간 글자 바늘 + 개수 · 근거는 판정서 `경로:줄`. 소비처는 칸을 도구에게 묻는다(`canonCellSource`).
 *   ★규율: 바늘 개수 · 글자 노드 토큰은 **이 시험이 독립 구현**(indexOf 순회 · `<` 쪼개기)으로 다시 센다 — 도구는 split · 정규식.
 *   ⚠️이 잣대가 **안 보는 것**: 바늘이 그 칸의 요소를 **정확히** 가리키는지(글자 바늘 — 같은 글자가 다른 요소에도 있으면 개수로만 잠긴다) · 반입본이 칸을 옳게 그렸는지 ·
 *   글자 노드 수는 한글 든 `>…<` 만(속성 글자 · 그림 · 배치 못 봄). */
const ccSup = (id, canon) => CNI.knownOf(CN_ZFILE).canonSupersedes.find((d) => d.id === id && d.canon === canon);
const ccInc = () => readFileSync(incomingPath(CN_ZFILE), 'utf8');
/** 독립 구현 — 판 여는 태그부터 **다음 판 여는 태그 앞**(없으면 끝)까지. 도구는 `elementEnd`(div 균형). */
function ccBoard(text, id) {
  const open = `<div id="${id}" data-screen-label="${id}"`;
  const at = text.indexOf(open);
  assert.ok(at >= 0, `ref: 판 ${id} 없음`);
  assert.equal(text.indexOf(open, at + 1), -1, `ref: 판 ${id} 중복`);
  /* 끝 = 다음 판 여는 태그 · `</x-dc>` · `<script` 중 가장 이른 것(마지막 판 뒤 파일 꼬리 스크립트의 한글이 판 글자로 새지 않게 — 실측: 22i 가 1 개 새었다) */
  const tail = text.slice(at + open.length);
  const cuts = [tail.search(/<div id="[^"]+" data-screen-label="/), tail.indexOf('</x-dc>'), tail.indexOf('<script')].filter((n) => n >= 0);
  return text.slice(at, cuts.length ? at + open.length + Math.min(...cuts) : text.length);
}
const ccCount = (hay, needle) => { let n = 0; for (let i = hay.indexOf(needle); i >= 0; i = hay.indexOf(needle, i + needle.length)) n++; return n; };
/** 독립 구현 — 태그 쪼개기(`<` 로 자르고 각 조각의 첫 `>` 뒤). 도구는 `>…<` 정규식. */
const ccTokens = (html) => [...new Set(String(html).split('<').slice(1).map((p) => p.slice(p.indexOf('>') + 1).trim()).filter((s) => /[가-힣]/.test(s)))];
const ccReplaceDecl = (id, canon, next) => cnWith((k) => ({ canonSupersedes: k.canonSupersedes.map((d) => (d.id === id && d.canon === canon ? Object.freeze({ ...next(d) }) : d)) }));
const ccOmit = (o, key) => { const { [key]: _drop, ...rest } = o; return rest; };
const ccOverrideInc = (fn) => ({ incoming: { [CN_ZFILE]: fn(ccInc()) } });

test('CC1 ★갈음 칸 절대수 — 정본 갈음 4 = 칸 10 · 바늘 개수 10/10 독립 재계산 · 판 구간 글자 노드 중 반입본에 없는 글자 = 2a 20 · 4a 8 · 4e 18 · 7e 30(합 76)', { skip: CN_MISSING }, () => {
  const d = CNI.canonDisposition(cnEntries());
  assert.deepEqual(d.problems, []);
  const inc = ccInc();
  let cells = 0; let hitsOk = 0; let liveOnlySum = 0;
  const per = {};
  for (const r of d.replaced) {
    const decl = ccSup(r.id, r.canon);
    const board = ccBoard(inc, r.id);
    for (const c of decl.cells) { cells++; if (ccCount(board, c.needle) === c.count) hitsOk++; assert.equal(ccCount(board, c.needle), r.cellInfo.hits[c.name], `${r.key} ${c.name} 개수`); }
    const live = cnRefSeg(cnLive(r.tag), r.tag, r.id).text;
    const incTok = ccTokens(board);
    const liveOnly = ccTokens(live).filter((t) => !incTok.includes(t)).length;
    assert.equal(r.cellInfo.liveOnly, liveOnly, `${r.key} 라이브에만 있는 글자(독립 재계산)`);
    per[`${r.id}@${r.tag}`] = liveOnly; liveOnlySum += liveOnly;
  }
  assert.equal(cells, 10); assert.equal(hitsOk, cells, '바늘 개수 어긋남');
  assert.equal(d.counts.cells, cells); assert.equal(d.counts.whole, 0); assert.equal(d.counts.liveOnly, liveOnlySum);
  assert.deepEqual(per, { '2a@v1': 20, '4a@v2': 8, '4e@v1': 18, '7e@v2': 30 }, '판 구간 글자 노드(독립 재계산) — F2R `boards-size.mjs` 실측과 같다');
  assert.equal(liveOnlySum, 76);
  // 판 쌍 수는 칸 단위로 바뀌지 않는다(갈음 4 · 동명이판 3 · 병존 미처분 26 · 33 쌍) — 새로 나오는 수는 칸 10 · 글자 76
  assert.deepEqual([d.counts.pairs, d.counts.replaced, d.counts.sameName, d.counts.pending + d.counts.legacy], [33, 4, 3, 26]);
  console.log(`   CC1 정본 갈음 4 판 = 칸 ${cells}(바늘 개수 ${hitsOk}/${cells} 독립 재계산 일치) · 라이브 판에만 남은 글자 ${liveOnlySum}(${JSON.stringify(per)}) · 쌍 33 불변`);
});

test('CC2 ★칸 판별 — 목록 안 = 반입본 · 목록 밖 = 갈음 전 라이브 판 · 갈음 아닌 쌍 = 라이브 · 모르면 던짐', { skip: CN_MISSING }, () => {
  const Z = CN_ZFILE;
  const q = (id, canon, cell) => CNI.canonCellSource(id, canon, cell);
  // 7e(v2): 목록 = order · caption.color · start · gaps(그리고 그 하위 경로)
  for (const p of ['order', 'caption.color', 'start', 'start.size', 'start.weight', 'start.h', 'gaps', 'gaps.qToNote', 'gaps.noteToRows']) assert.equal(q('7e', CN_V2, p).file, Z, `7e ${p}`);
  // 목록 밖(판이 그리지 않았거나 파일 공용 리셋이 값을 만든 칸) = 라이브 판
  for (const p of ['q.line', 'q.track', 'q.marginTop', 'link.line', 'rows.0.padL', 'rows.0.label.line', 'rows.1.dot.border', 'rowsGap', 'caption.line', 'caption.h', 'caption', 'orders']) {
    const r = q('7e', CN_V2, p);
    assert.deepEqual([r.source, r.file], ['live', CN_V2], `7e ${p}`);
  }
  assert.equal(q('4a', CN_V2, 'step-label').file, Z);
  assert.equal(q('4a', CN_V2, 'body').file, CN_V2);
  assert.equal(q('2a', CN_V1, 'cta').file, Z);
  assert.equal(q('2a', CN_V1, 'hero').file, CN_V1);
  assert.equal(q('4e', CN_V1, 'spicy-switch').file, Z);
  assert.equal(q('4e', CN_V1, 'anchors.내 정보').file, CN_V1);
  // 갈음 선언이 안 다루는 쌍 = 라이브 그대로(7e 의 v1 판은 동명이판 · 7f 는 반입본이 없다)
  assert.deepEqual([q('7e', CN_V1, 'order').source, q('7f', CN_V2, 'order').source], ['live', 'live']);
  assert.throws(() => q('7e', 'live-Other.dc.html', 'order'), /모르는 정본 파일/);
  assert.throws(() => q('7e', CN_V2, ''), /칸 경로가 비었다/);
  const dup = [...INCOMING_KNOWN, Object.freeze({ file: 'RC99-Q.dc.html', req: 'RC99-Q', role: 'boards', boards: ['7e'], canonSupersedes: [ccSup('7e', CN_V2)] })];
  assert.throws(() => CNI.canonCellSource('7e', CN_V2, 'order', dup), /선언이 2 개 — 모호/);
  // 반입 ↔ 반입 갈음
  const i = (id, cell) => CNI.incomingCellSource(id, cell);
  assert.deepEqual([i('22h', 'unopened').source, i('22h', 'opened').file], ['incoming', Z]);
  const old = i('22h', 'sealed-pair');
  assert.deepEqual([old.source, old.req, old.file], ['older', 'RC32-V', 'RC32-V-board-fixes.dc.html'], '개봉 둘 상태 밖(마지막 카드 + 봉인 카드 한 쌍) = 앞 반입본(RC32-V)');
  assert.throws(() => i('22a', 'x'), /정확히 1 개/);
  assert.throws(() => i('22h', ''), /칸 경로가 비었다/);
  console.log('   CC2 7e 목록 안 9/9 반입본 · 목록 밖 12/12 라이브 판 · 4a·2a·4e 8/8 · 반입 갈음 22h 안/밖 · 던짐 5');
});

test('CC3 ★뮤턴트 — 선언 한 줄을 바꾸면 빨강: 칸 목록 없음 · 둘 다 · 사유 없는 통째 · 빈 목록 · 0 매치 · 개수 · 근거 줄 · 겹친 이름', { skip: CN_MISSING }, () => {
  const E = cnEntries();
  const base = ccSup('7e', CN_V2);
  const run = (next) => CNI.canonDisposition(E, ccReplaceDecl('7e', CN_V2, next));
  const cases = [
    ['칸 목록도 통째도 없음(CN 의 옛 선언 꼴)', (d) => ccOmit(d, 'cells'), /칸 목록\(cells\)도 통째 선언\(whole: \{ why \}\)도 없다/],
    ['칸 목록 + 통째 둘 다', (d) => ({ ...d, whole: { why: 'x' } }), /둘 다 있다/],
    ['통째 사유 없음', (d) => ({ ...ccOmit(d, 'cells'), whole: { why: ' ' } }), /사유\(whole\.why\)가 없다/],
    ['빈 목록', (d) => ({ ...d, cells: [] }), /비었다/],
    ['셀렉터 0 매치', (d) => ({ ...d, cells: [{ ...d.cells[0], needle: 'data-capture="없는-프레임-' }] }), /0 매치/],
    ['count 0', (d) => ({ ...d, cells: [{ ...d.cells[0], count: 0 }] }), /count 가 1 이상의 정수가 아니다/],
    ['칸 이름 꼴', (d) => ({ ...d, cells: [{ ...d.cells[0], name: 'a b' }] }), /칸 이름 꼴이 아니다/],
    ['근거 꼴(줄 없음)', (d) => ({ ...d, cells: [{ ...d.cells[0], basis: '0432' }] }), /basis 가 `판정서번호:줄`/],
    ['근거 꼴(경로)', (d) => ({ ...d, cells: [{ ...d.cells[0], basis: 'README.md:5' }] }), /basis 가 `판정서번호:줄`/],
    ['근거 줄 0', (d) => ({ ...d, cells: [{ ...d.cells[0], basis: '0432:0' }] }), /1 이상이 아니다/],
    ['겹친 칸 이름(caption · caption.color)', (d) => ({ ...d, cells: [...d.cells, { ...d.cells[1], name: 'caption' }] }), /서로를 덮는다/],
  ];
  for (const [why, next, re] of cases) assert.throws(() => run(next), re, `뮤턴트 「${why}」 가 안 울었다`);
  // 개수 어긋남 = 던짐이 아니라 문제(반입본이 바뀐 것 — 감독)
  const off = run((d) => ({ ...d, cells: d.cells.map((c, i) => (i === 0 ? { ...c, count: c.count + 1 } : c)) }));
  assert.equal(off.problems.length, 1, JSON.stringify(off.problems));
  assert.match(off.problems[0], /갈음 칸 셀렉터 개수 어긋남: 판 7e 칸 order 선언 3 ≠ 지금 2/);
  // 명시 통째 = 허용(조용한 기본값이 아니다): 문제 0 · 통째 1 · 모든 칸이 반입본
  const whole = CNI.canonDisposition(E, ccReplaceDecl('7e', CN_V2, (d) => ({ ...ccOmit(d, 'cells'), whole: { why: '시험 합성 — 통째 선언 허용 경로' } })));
  assert.deepEqual(whole.problems, []);
  assert.equal(whole.counts.whole, 1);
  assert.equal(CNI.canonCellSource('7e', CN_V2, 'q.line', ccReplaceDecl('7e', CN_V2, (d) => ({ ...ccOmit(d, 'cells'), whole: { why: 'x' } }))).file, CN_ZFILE);
  assert.equal(base.cells.length, 4);
  console.log(`   CC3 뮤턴트 ${cases.length}/${cases.length} 던짐 + 개수 어긋남 문제 1 + 명시 통째 허용 1(통째 ${whole.counts.whole})`);
});

test('CC4 ★칸 단위 — 선언된 칸 밖 바이트가 바뀌어도 갈음은 안 흔들림 · 선언된 칸이 바뀌면 FAIL · 갈음된 라이브 판 구간 sha 는 그대로', { skip: CN_MISSING }, () => {
  const E = cnEntries();
  // (a) 7e 판 안 칸 밖 글자(머리 「궁합」)를 바꾼다 — 바늘 개수 불변 → 문제 0
  const outside = CNI.canonDisposition(E, INCOMING_KNOWN, ROOT, ccOverrideInc((t) => {
    const b = ccBoard(t, '7e'); const at = t.indexOf(b);
    return t.slice(0, at) + mutate(b, (x) => x.replace('<h2>궁합</h2>', '<h2>궁합 바깥</h2>'), '칸 밖 글자') + t.slice(at + b.length);
  }));
  assert.deepEqual(outside.problems, [], '칸 밖 바이트 변경이 갈음을 흔들었다');
  // (b) 목록 칸(start)의 바늘 하나가 사라진다 — 개수 어긋남 = 문제
  const inside = CNI.canonDisposition(E, INCOMING_KNOWN, ROOT, ccOverrideInc((t) => {
    const b = ccBoard(t, '7e'); const at = t.indexOf(b);
    return t.slice(0, at) + mutate(b, (x) => x.replace(' data-start', ' data-begin'), '칸 안 바늘') + t.slice(at + b.length);
  }));
  assert.equal(inside.problems.length, 1, JSON.stringify(inside.problems));
  assert.match(inside.problems[0], /칸 start 선언 4 ≠ 지금 3/);
  // (c) 목록 칸의 바늘이 전부 사라진다 — 던짐(조용히 0 이 아니다)
  assert.throws(() => CNI.canonDisposition(E, INCOMING_KNOWN, ROOT, ccOverrideInc((t) => {
    const b = ccBoard(t, '4a'); const at = t.indexOf(b);
    return t.slice(0, at) + mutate(b, (x) => x.split('<p class="label">걸음 1</p>').join('<p class="label">걸음 하나</p>'), '4a 라벨 전부') + t.slice(at + b.length);
  })), /step-label.*0 매치/);
  // (d) 갈음된 **라이브** 판 구간은 칸과 무관하게 한 글자라도 바뀌면 FAIL(CN4 와 같다 · 칸 선언이 그 잠금을 풀지 않는다)
  const live = CNI.canonDisposition(E, INCOMING_KNOWN, ROOT, { v2: cnFlip('v2', '7e', 'middle') });
  assert.equal(live.problems.filter((p) => /갈음된 판이 라이브에서 다시 바뀌었다 — 감독/.test(p)).length, 1);
  console.log('   CC4 칸 밖 변경 0 문제 · 칸 안 바늘 1 개 사라짐 1 문제 · 칸 바늘 전부 사라짐 던짐 · 라이브 구간 변경 1 FAIL');
});

test('CC5 ★반입 ↔ 반입 갈음(RC36-Z → RC32-V)도 칸 단위 — 5/5 칸 범위 · 앞 판에만 남은 글자 6·20·7·9·46(합 88) · 범위 없음 · 낡은 범위 = 던짐', { skip: CN_MISSING }, () => {
  const all = CNI.incomingSupersedeScopes();
  assert.deepEqual(all.problems, []);
  /* ★0434 IM2 — 체인으로 쌍이 8 이 됐다(RC36-Z 가 RC32-V 를 5 · RC37-Z 가 RC36-Z 를 3). 이 시험은 CN2 때의 앞 묶음(RC36-Z ← RC32-V)을 그대로 문다 — 뒤 묶음은 IM3 가 문다. */
  assert.deepEqual(all.pairs.map((p) => p.by + '>' + p.key).sort(), ['RC36-Z>RC32-V:22c', 'RC36-Z>RC32-V:22d', 'RC36-Z>RC32-V:22f', 'RC36-Z>RC32-V:22h', 'RC36-Z>RC32-V:22i', 'RC37-Z>RC36-Z:22c', 'RC37-Z>RC36-Z:22f', 'RC37-Z>RC36-Z:22h']);
  const s = { problems: all.problems, pairs: all.pairs.filter((p) => p.by === 'RC36-Z') };
  s.counts = { pairs: s.pairs.length, cells: s.pairs.reduce((n, p) => n + p.cells, 0), whole: s.pairs.filter((p) => p.mode === 'whole').length, olderOnly: s.pairs.reduce((n, p) => n + p.olderOnly, 0) };
  assert.deepEqual(s.pairs.map((p) => p.key), ['RC32-V:22c', 'RC32-V:22d', 'RC32-V:22f', 'RC32-V:22h', 'RC32-V:22i']);
  const inc = ccInc(); const old = readFileSync(incomingPath('RC32-V-board-fixes.dc.html'), 'utf8');
  const want = {};
  for (const p of s.pairs) {
    const id = p.key.split(':')[1];
    const nt = ccTokens(ccBoard(inc, id));
    want[id] = ccTokens(ccBoard(old, id)).filter((t) => !nt.includes(t)).length;
    assert.equal(p.olderOnly, want[id], `${p.key} 앞 판에만 있는 글자(독립 재계산)`);
    for (const c of CNI.knownOf(CN_ZFILE).supersedesScope[id].cells) assert.equal(ccCount(ccBoard(inc, id), c.needle), c.count, `${p.key} ${c.name} 개수`);
  }
  assert.deepEqual(want, { '22c': 6, '22d': 20, '22f': 7, '22h': 9, '22i': 46 });
  assert.deepEqual([s.counts.pairs, s.counts.cells, s.counts.whole, s.counts.olderOnly], [5, 10, 0, 88]);
  const withScope = (fn) => INCOMING_KNOWN.map((k) => (k.file === CN_ZFILE ? Object.freeze({ ...k, ...fn(k) }) : k));
  assert.throws(() => CNI.incomingSupersedeScopes(withScope((k) => ({ supersedesScope: ccOmit(k.supersedesScope, '22h') }))), /22h 의 칸 범위가 없다|supersedesScope\[22h\]/);
  assert.throws(() => CNI.incomingSupersedeScopes(withScope((k) => ({ supersedesScope: { ...k.supersedesScope, '22z': { whole: { why: 'x' } } } }))), /낡은 칸 범위/);
  assert.throws(() => CNI.incomingSupersedeScopes(withScope((k) => ({ supersedesScope: { ...k.supersedesScope, '22h': {} } }))), /칸 목록\(cells\)도 통째/);
  assert.throws(() => CNI.incomingSupersedeScopes(withScope((k) => ({ supersedesScope: { ...k.supersedesScope, '22h': { cells: [{ ...k.supersedesScope['22h'].cells[0], needle: '없는-바늘-xyz' }] } } }))), /0 매치/);
  const drift = CNI.incomingSupersedeScopes(INCOMING_KNOWN, ROOT, ccOverrideInc((t) => {
    const b = ccBoard(t, '22h'); const at = t.indexOf(b);
    return t.slice(0, at) + mutate(b, (x) => x.replace('data-capture="opened-390"', 'data-capture="opend-390"'), '22h 칸 바늘 하나') + t.slice(at + b.length);
  }));
  /* 0434 IM2 — RC36-Z 22h 판을 바꾸면 ① 그 판 칸 바늘 개수 어긋남(CN2) ② RC37-Z 가 갈음하던 앞 판 구간 sha 어긋남(IM2) — 둘이 같이 울어야 한다. */
  assert.equal(drift.problems.length, 2, JSON.stringify(drift.problems));
  assert.ok(drift.problems.some((p) => /셀렉터 개수 어긋남/.test(p)) && drift.problems.some((p) => /갈음된 앞 반입 판이 바뀌었다/.test(p)), JSON.stringify(drift.problems));
  // 통째 선언은 명시했을 때만 허용
  const wholeOk = CNI.incomingSupersedeScopes(withScope((k) => ({ supersedesScope: { ...k.supersedesScope, '22c': { whole: { why: '시험 합성' } } } })));
  assert.deepEqual([wholeOk.counts.whole, wholeOk.counts.cells], [1, 13], '칸 = RC36-Z 갈음 10 − 22c 2 + RC37-Z 갈음 5(0434 IM2 전에는 8)');
  console.log(`   CC5 반입 갈음 5 = 칸 ${s.counts.cells} · 통째 ${s.counts.whole} · 앞 판에만 남은 글자 ${s.counts.olderOnly}(${JSON.stringify(want)}) · 뮤턴트 던짐 4 + 개수 문제 1 + 명시 통째 1`);
});

test('CC6 ★도구 출력 — 한 줄에 칸 절대수(정본 갈음 4 = 칸 10 · 글자 76 · 반입 갈음 5 = 칸 10 · 글자 88) · 옛 수 불변 · 칸 어긋남은 matrix FAIL 로 새어 나온다', { skip: CN_MISSING }, async () => {
  const { overlapLine } = await import('./comp-coverage-matrix.mjs');
  const im = incomingMatrix();
  assert.deepEqual(im.fails, []);
  const line = overlapLine(im);
  // 옛 수 불변(CN7 이 따로 문다) + 새 수
  assert.match(line, /갈음 4\(RC36-Z:2a@v1·RC36-Z:4a@v2·RC36-Z:4e@v1·RC36-Z:7e@v2\)/);
  assert.match(line, /병존 미처분 26\(RC36-Z 14b 1 · 이전 반입 25\)/);
  assert.match(line, /갈음 칸 단위: 정본 갈음 4 = 칸 10\(2a@v1 4·4a@v2 1·4e@v1 1·7e@v2 4\) · 통째 0 · 라이브 판에만 남은 글자 76\(2a@v1 20·4a@v2 8·4e@v1 18·7e@v2 30\)/);
  assert.match(line, /반입 갈음 5 = 칸 10\(22c 2·22d 1·22f 3·22h 2·22i 2\) · 통째 0 · 앞 판에만 남은 글자 88\(22c 6·22d 20·22f 7·22h 9·22i 46\)/);
  const k1 = incomingMatrix(undefined, { textOverride: ccOverrideInc((t) => {
    const b = ccBoard(t, '7e'); const at = t.indexOf(b);
    return t.slice(0, at) + mutate(b, (x) => x.replace(' data-start', ' data-begin'), '7e start') + t.slice(at + b.length);
  }) });
  assert.ok(k1.fails.some((f) => /^incoming 정본 겹침 — 갈음 칸 셀렉터 개수 어긋남: 판 7e 칸 start/.test(f)), JSON.stringify(k1.fails));
  const k2 = incomingMatrix(undefined, { scopeOverride: ccOverrideInc((t) => {
    const b = ccBoard(t, '22i'); const at = t.indexOf(b);
    return t.slice(0, at) + mutate(b, (x) => x.replace('data-capture="history-list-390"', 'data-capture="hist-list-390"'), '22i 칸') + t.slice(at + b.length);
  }) });
  assert.ok(k2.fails.some((f) => /^incoming 갈음 칸 — 갈음 칸 셀렉터 개수 어긋남: 판 22i 칸 history-list/.test(f)), JSON.stringify(k2.fails));
  console.log('   CC6 ' + line.slice(line.indexOf('갈음 칸 단위')));
});

test('CC7 ★13g 처분 근거 — 매트릭스 note 에 근거 두 경로(`_workspace/0413/R3v2-design.md:86-87` · 판정 0413)가 **필수 칸**으로 있다(판 파일 안 「13g」 글자는 2건 — 머리 주석 1 + 24c 판 안 1 · 매핑 13g → 24b·24c 의 주 근거는 감독 문서)', () => {
  const row = ART_STATUS.find((r) => r.art === '13g');
  assert.ok(row, '13g 행이 없다');
  assert.equal(row.status, 'superseded');
  for (const need of ['`_workspace/0413/R3v2-design.md:86-87`', '판정 0413', '24b', '24c', '판 파일 안에 「13g」 글자는 2건', '0413 §3', '머리 주석', '옛 13g 의 뒤집기는 버린다']) {
    assert.ok(row.note.includes(need), `13g note 에 근거 「${need}」 가 없다 — 근거 없는 매트릭스 착지 금지(0434 §5)`);
  }
  // ★옛 note 「판 파일 안에 「13g」 글자는 0」 은 측정이 좁았다(TBL `bf9a52c`) — 독립 재계산 파일 전체 2 = 머리 주석(1행 「B8 · 13g 를 v2 두 사람 방 위로 다시 그림」 · 판 밖) 1 + 24c 판 안 설명 줄(「옛 13g 의 뒤집기는 버린다」) 1.
  //   note 는 이제 사실대로 적는다 — 「글자는 0」 을 되돌리면 아래가 빨갛다. 수는 판 파일을 직접 세어 맞춘다(구현 베끼기 0).
  assert.ok(!/글자는 0/.test(row.note), '13g note 에 틀린 「글자는 0」 이 남았다');
  const x = readFileSync(incomingPath('RC34-X-pair-reveal.dc.html'), 'utf8');
  const inBoards = ['24a', '24b', '24c', '24d', '24e', '24f', '24g'].map((id) => { const sp = CNI.v2BoardSpan(x, id); assert.ok(sp, `판 ${id}`); return ccCount(x.slice(sp.start, sp.end), '13g'); });
  assert.equal(inBoards.length, 7);
  assert.equal(ccCount(x, '13g'), 2, '판 파일 전체 「13g」 글자 수 — note 「2건」 의 근거');
  assert.equal(inBoards.reduce((q, w) => q + w, 0), 1, '판 안 1(24c) — 나머지 1 은 1행 머리 주석');
  assert.ok(x.split('\n')[0].includes('13g'), '1행 머리 주석에 13g');
  console.log(`   CC7 「13g」 글자 실측: 판 안 ${inBoards.reduce((a, b) => a + b, 0)}(${inBoards.join(',')}) · 파일 전체 ${ccCount(x, '13g')} — note 「2건」 과 일치 · note 근거 필수 칸 9/9`);
});

/* ═══ IM — Codex 4회차 RC37-Z 반입(2026-11-16 · 감독 `0434 §6-3 · §6-5 · §8` 행 5 IM2) ═════════════════════════════════
 *   RC37-Z = RC36-Z 22c · 22h 의 집계 줄 글자 + 22f 14d 판(제목 다섯 · 구성 줄 · 캡션 삭제) 의 **고친 칸만** 정본이다(CN2 꼴 칸 단위 갈음).
 *   체인 = RC32-V ← RC36-Z ← RC37-Z — 칸 판별은 **뒤에서부터** 훑는다(목록 안 = 뒤 반입본 · 밖 = 그 앞 반입본이 다시 가른다).
 *   ★규율: 바늘 개수 · 글자 노드는 위 CC 의 독립 구현(`ccCount` · `ccBoard` · `ccTokens`)으로 다시 센다. 제목 다섯 · 구성 줄은 판정서 0434 §6-3 표의 글자다 —
 *   **이 시험은 감독 문서를 읽지 않는다**(supervisor-readers 불변) · 표와의 바이트 대조는 반입 검수(`_workspace/0434/IM2/im2-accept.mjs` 가 판정서를 읽어 10/10)가 했다 — 아래 글자는 그 검수가 확인한 사본이다.
 *   ⚠️이 잣대가 **안 보는 것**: 실브라우저 줄 수 · 넘침(IM2 검수가 Playwright 로 쟀다 · 이 시험은 안 잰다) · 시각 품질 · 화면(코드) 반영(EV5 몫 — 행 상태 미구현). */
const IM_FILE = 'RC37-Z-codex-r4.dc.html';
const IM_AGG = '셋이 분위기를 밝히는 편이에요';
const IM_OLD_AGG = '셋이 화(火)예요';
const IM_TITLES = ['오늘은 앞장서는\n사람이 많은 날', '오늘은 분위기를 밝히는\n사람이 많은 날', '오늘은 든든히 챙기는\n사람이 많은 날', '오늘은 깔끔히 정리하는\n사람이 많은 날', '오늘은 마음을 잘 읽는\n사람이 많은 날'];
const IM_ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];
const imKnown = () => INCOMING_KNOWN.find((k) => k.file === IM_FILE);
const imInc = () => readFileSync(incomingPath(IM_FILE), 'utf8');
const imR36 = () => readFileSync(incomingPath(CN_ZFILE), 'utf8');
const imSha = (s) => createHash('sha256').update(s.replace(/\r\n/g, '\n')).digest('hex');
const imKnownWith = (patch) => INCOMING_KNOWN.map((k) => (k.file === IM_FILE ? Object.freeze({ ...k, ...patch(k) }) : k));

test('IM1 ★RC37-Z 반입 — 파일 = 영수증(크기 · sha256) · 판 셋 22c·22f·22h · 갈음 선언 모양(칸 5 · 구간 sha 3)', () => {
  assert.ok(existsSync(incomingPath(IM_FILE)), `반입본 ${IM_FILE} 이 incoming 에 없다`);
  const buf = readFileSync(incomingPath(IM_FILE));
  const listed = JSON.parse(readFileSync(join(ROOT, '_comp-import', 'incoming', '_listing.json'), 'utf8')).files.find((f) => f.path === `incoming/${IM_FILE}`);
  assert.ok(listed, '_listing.json 에 영수증이 없다');
  assert.equal(listed.size, buf.length, '영수증 크기 = 디스크 바이트');
  assert.equal(listed.sha256, createHash('sha256').update(buf).digest('hex'), '영수증 sha256 = 디스크 바이트');
  const k = imKnown();
  assert.ok(k, 'INCOMING_KNOWN 에 RC37-Z 가 없다');
  assert.deepEqual([k.req, k.role], ['RC37-Z', 'boards']);
  assert.deepEqual([...k.boards], ['22c', '22f', '22h']);
  assert.deepEqual(v2Boards(imInc(), k.refs || []).ids, ['22c', '22f', '22h'], '판 파일의 판 = 선언 판(주석 3 · 중복 0)');
  assert.deepEqual(JSON.parse(JSON.stringify(k.supersedes)), { '22c': ['RC36-Z', 'RC32-V'], '22f': ['RC36-Z', 'RC32-V'], '22h': ['RC36-Z', 'RC32-V'] }, '첫 원소 = 바로 앞 반입 · 짝마다 선언(OV1)');
  const names = Object.fromEntries(Object.entries(k.supersedesScope).map(([id, s]) => [id, s.cells.map((c) => c.name)]));
  assert.deepEqual(names, { '22c': ['aggregate-line'], '22f': ['title', 'composition', 'caption-removed'], '22h': ['aggregate-line'] });
  for (const id of ['22c', '22f', '22h']) assert.match(k.supersedesScope[id].olderSha256, /^[0-9a-f]{64}$/, `${id} 갈음된 앞 판 구간 sha256`);
  const inc = imInc();
  const want = { '22c': { 'aggregate-line': 6 }, '22f': { title: 10, composition: 10, 'caption-removed': 0 }, '22h': { 'aggregate-line': 4 } };   /* 0435 F4 — 삭제 칸 = 새 판 0(앞 판 캡션 글자 바늘) */
  for (const [id, cells] of Object.entries(want)) for (const c of k.supersedesScope[id].cells) {
    assert.equal(ccCount(ccBoard(inc, id), c.needle), want[id][c.name], `${id} ${c.name} 바늘 개수(독립 재계산)`);
    assert.equal(c.count, want[id][c.name], `${id} ${c.name} 선언 개수`);
  }
  console.log(`   IM1 RC37-Z ${buf.length} B · 판 3 · 갈음 칸 5(22c 1 · 22f 3 · 22h 1) · 바늘 개수 5/5 독립 재계산 · 구간 sha 3/3 선언`);
});

test('IM2 ★칸 판별은 체인(RC37-Z → RC36-Z → RC32-V) — 목록 안 = 뒤 반입본 · 밖 = 앞 반입본이 다시 가른다 · 모르면 던짐', () => {
  const i = (id, cell) => CNI.incomingCellSource(id, cell);
  for (const [id, cell] of [['22c', 'aggregate-line'], ['22h', 'aggregate-line'], ['22f', 'title'], ['22f', 'composition'], ['22f', 'caption-removed'], ['22f', 'title.line2']]) {
    assert.deepEqual([i(id, cell).req, i(id, cell).source], ['RC37-Z', 'incoming'], `${id} ${cell}`);
  }
  // 22f 의 저장 상태 셋 = RC36-Z 가 정본(RC37-Z 가 안 고친 칸)
  for (const cell of ['default', 'kept', 'limit', 'default.button']) assert.deepEqual([i('22f', cell).req, i('22f', cell).source], ['RC36-Z', 'incoming'], `22f ${cell}`);
  for (const cell of ['entry', 'recital']) assert.deepEqual([i('22c', cell).req, i('22c', cell).source], ['RC36-Z', 'incoming'], `22c ${cell}`);
  for (const cell of ['unopened', 'opened']) assert.deepEqual([i('22h', cell).req, i('22h', cell).source], ['RC36-Z', 'incoming'], `22h ${cell}`);
  // 두 반입 모두 안 그린 칸 = 가장 앞 반입본(RC32-V)
  assert.deepEqual([i('22h', 'sealed-pair').req, i('22h', 'sealed-pair').source, i('22h', 'sealed-pair').file], ['RC32-V', 'older', 'RC32-V-board-fixes.dc.html']);
  assert.deepEqual([i('22f', 'legacy-caption').req, i('22f', 'legacy-caption').source], ['RC32-V', 'older']);
  assert.deepEqual([i('22d', 'row-rule').req, i('22d', 'row-rule').source], ['RC36-Z', 'incoming'], '22d 는 RC37-Z 가 안 건드린다');
  assert.throws(() => i('22a', 'x'), /정확히 1 개/);
  assert.throws(() => i('22f', ''), /칸 경로가 비었다/);
  // 체인 머리가 둘이면(두 요청이 같은 앞 판을 각각 갈음) 모호 — 던진다
  const dup = [...INCOMING_KNOWN, Object.freeze({ file: 'RC99-Q.dc.html', req: 'RC99-Q', role: 'boards', boards: ['22f'], supersedes: { '22f': 'RC36-Z' }, supersedesScope: { '22f': { whole: { why: '시험 합성' } } } })];
  assert.throws(() => CNI.incomingCellSource('22f', 'title', dup), /체인 머리|모호/);
  // 체인이 도는 합성(머리 H → A → B → A …) — 무한 루프 대신 던진다
  const sc = Object.freeze({ '22f': Object.freeze({ cells: Object.freeze([Object.freeze({ name: 'zz', needle: 'x', count: 1, basis: '0434:1' })]) }) });
  const cyc = ['A', 'B', 'H'].map((r) => Object.freeze({ file: r + '.html', req: r, role: 'boards', boards: ['22f'], supersedes: { '22f': r === 'A' ? 'B' : r === 'B' ? 'A' : 'A' }, supersedesScope: sc }));
  assert.throws(() => CNI.incomingCellSource('22f', 'title', cyc), /체인이 돈다/);
  console.log('   IM2 RC37-Z 칸 6/6 · RC36-Z 칸 9/9 · RC32-V 칸 3/3 · 22d 1/1 · 던짐 3');
});

test('IM3 ★갈음 선언을 지우면 빨강 · 구간 sha 가 어긋나면 FAIL · 모르는 판 · 칸 · 0 매치는 던짐 · 처분 절대수', () => {
  const E = cnEntries();
  const o = incomingOverlap(E);
  assert.deepEqual(o.problems, []);
  /* 갈음 짝 11 = RC36-Z 가 RC32-V 를 5 + RC37-Z 가 RC36-Z 를 3 + RC37-Z 가 RC32-V 를 3(체인이어도 짝마다 선언 — 옛 계약 OV1 · 간접 처분 0). 갈음당한 행(고유 키)은 8. */
  assert.deepEqual(o.superseded.map((s) => `${s.key}←${s.by}`).sort(), [
    'RC32-V:22c←RC36-Z', 'RC32-V:22c←RC37-Z', 'RC32-V:22d←RC36-Z', 'RC32-V:22f←RC36-Z', 'RC32-V:22f←RC37-Z', 'RC32-V:22h←RC36-Z', 'RC32-V:22h←RC37-Z', 'RC32-V:22i←RC36-Z',
    'RC36-Z:22c←RC37-Z', 'RC36-Z:22f←RC37-Z', 'RC36-Z:22h←RC37-Z']);
  assert.equal(new Set(o.superseded.map((s) => s.key)).size, 8, '갈음당한 행(고유) 8');
  // 선언 지우면 빨강 — RC37-Z 의 supersedes 를 통째로 빼면 겹친 짝 6(22c·22f·22h × RC36-Z · RC32-V)이 문제
  const noDecl = incomingOverlap(E, imKnownWith(() => ({ supersedes: {} })));
  assert.equal(noDecl.problems.length, 6, JSON.stringify(noDecl.problems));
  assert.ok(noDecl.problems.every((p) => /선언 없는 겹침/.test(p) && p.includes('RC37-Z')), JSON.stringify(noDecl.problems));
  // 한 판만 지워도 그 판이 빨갛다(22f 두 짝)
  const one = incomingOverlap(E, imKnownWith(() => ({ supersedes: { '22c': ['RC36-Z', 'RC32-V'], '22h': ['RC36-Z', 'RC32-V'] } })));
  assert.deepEqual([one.problems.length, one.problems.every((p) => p.includes('판 22f'))], [2, true], JSON.stringify(one.problems));
  // 바로 앞(RC36-Z)만 선언하면 맨 앞(RC32-V)과의 짝이 남는다 — 체인이어도 간접 처분 0(옛 계약 OV1)
  const imm = incomingOverlap(E, imKnownWith(() => ({ supersedes: { '22c': 'RC36-Z', '22f': 'RC36-Z', '22h': 'RC36-Z' } })));
  assert.deepEqual([imm.problems.length, imm.problems.every((p) => p.includes('RC32-V') && p.includes('RC37-Z'))], [3, true], JSON.stringify(imm.problems));
  // 구간 sha 가 맞는 기준선
  const base = CNI.incomingSupersedeScopes();
  assert.deepEqual(base.problems, []);
  const rows = base.pairs.filter((p) => p.by === 'RC37-Z');
  assert.deepEqual(rows.map((p) => p.key), ['RC36-Z:22c', 'RC36-Z:22f', 'RC36-Z:22h']);
  assert.deepEqual(rows.map((p) => p.shaChecked), [true, true, true]);
  // 앞 판(RC36-Z 22f) 구간 바이트가 바뀌면 FAIL(감독) — 독립: 파일 사본에서 22f 판 안 글자 하나를 바꾼다
  const t36 = imR36();
  const sp = CNI.v2BoardSpan(t36, '22f');
  const drift = CNI.incomingSupersedeScopes(INCOMING_KNOWN, ROOT, { incoming: { [CN_ZFILE]: t36.slice(0, sp.start) + mutate(t36.slice(sp.start, sp.end), (b) => b.replace('이 결과 저장', '이 결과 저장 '), '22f 앞 판 글자') + t36.slice(sp.end) } });
  assert.ok(drift.problems.some((p) => /갈음된 앞 반입 판이 바뀌었다 — 감독/.test(p) && p.includes('22f')), JSON.stringify(drift.problems));
  // 선언 sha 자체를 틀리게 해도(앞 판 그대로) 같은 FAIL · 모양이 틀리면 던짐
  const badSha = imKnownWith((k) => ({ supersedesScope: { ...k.supersedesScope, '22h': { ...k.supersedesScope['22h'], olderSha256: '0'.repeat(64) } } }));
  assert.ok(CNI.incomingSupersedeScopes(badSha).problems.some((p) => /갈음된 앞 반입 판이 바뀌었다/.test(p) && p.includes('22h')));
  const malformed = imKnownWith((k) => ({ supersedesScope: { ...k.supersedesScope, '22h': { ...k.supersedesScope['22h'], olderSha256: 'xyz' } } }));
  assert.throws(() => CNI.incomingSupersedeScopes(malformed), /olderSha256/);
  // 모르는 판 · 칸 범위 없음 · 0 매치 = 던짐
  assert.throws(() => CNI.incomingSupersedeScopes(imKnownWith((k) => ({ supersedesScope: { ...k.supersedesScope, '22z': { whole: { why: 'x' } } } }))), /낡은 칸 범위/);
  assert.throws(() => CNI.incomingSupersedeScopes(imKnownWith((k) => ({ supersedesScope: { '22c': k.supersedesScope['22c'], '22h': k.supersedesScope['22h'] } }))), /22f.*칸 범위가 없다/);
  assert.throws(() => CNI.incomingSupersedeScopes(imKnownWith((k) => ({ supersedesScope: { ...k.supersedesScope, '22f': { cells: [{ ...k.supersedesScope['22f'].cells[0], needle: '없는-바늘-xyz' }], olderSha256: k.supersedesScope['22f'].olderSha256 } } }))), /0 매치/);
  console.log(`   IM3 갈음 짝 11(RC32-V←RC36-Z 5 · RC36-Z←RC37-Z 3 · RC32-V←RC37-Z 3) = 고유 8 · 선언 0 → 문제 6 · 한 판 빼면 22f 두 짝 · 바로 앞만 선언 → 3 · 구간 sha 3/3 · 앞 판 변경 FAIL · 던짐 4`);
});

test('IM4 ★RC37-Z 판 = RC36-Z 22c·22h 에서 집계 줄 글자만 바뀐 것(6 · 4 자리) · 22f 14d = 제목 다섯 · 구성 줄 · 캡션 0 · 오행 이름 0 · 22d 판 없음', () => {
  const inc = imInc();
  const r36 = imR36();
  const seg = (t, id) => { const s = CNI.v2BoardSpan(t, id); return t.slice(s.start, s.end); };
  const six = {};
  for (const [id, n] of [['22c', 6], ['22h', 4]]) {
    const a = seg(r36, id), b = seg(inc, id);
    assert.equal(ccCount(a, IM_OLD_AGG), n, `${id} RC36-Z 옛 자리`);
    assert.equal(ccCount(b, IM_OLD_AGG), 0, `${id} RC37-Z 옛 글자`);
    assert.equal(ccCount(b, IM_AGG), n, `${id} RC37-Z 새 글자`);
    assert.equal(a.split(IM_OLD_AGG).join(IM_AGG), b, `${id}: 바뀐 바이트 = 집계 줄 글자뿐(치환 재현)`);
    six[id] = n;
  }
  const b22f = seg(inc, '22f');
  // 제목 다섯 × 2 폭 — h1 글자(LF 한 곳)가 표 글자와 바이트 동일
  const h1 = [...b22f.matchAll(/<h1 class="r4-title">([\s\S]*?)<\/h1>/g)].map((m) => m[1]);
  assert.equal(h1.length, 10);
  IM_TITLES.forEach((t, e) => { assert.equal(h1[e * 2], t, `${IM_ELEMENTS[e]} 360`); assert.equal(h1[e * 2 + 1], t, `${IM_ELEMENTS[e]} 390`); assert.equal(t.split('\n').length - 1, 1, 'LF 한 곳'); });
  const cnt = [...b22f.matchAll(/<p class="r4-count">([^<]*)<\/p>/g)].map((m) => m[1]);
  assert.equal(cnt.length, 10);
  assert.ok(cnt.every((c) => /^\d+명 중 \d+명이에요$/.test(c)), JSON.stringify(cnt));
  assert.equal(ccCount(b22f, '나무 기운'), 0);
  assert.equal(ccCount(b22f, '숲 같은 판'), 0, '캡션 줄 삭제(옛 캡션 0)');
  for (const w of ['목(木)', '화(火)', '토(土)', '금(金)', '수(水)', '기운']) assert.equal(ccCount(b22f, w), 0, `22f 판 안 「${w}」 0`);
  assert.ok(ccCount(readFileSync(incomingPath('RC32-V-board-fixes.dc.html'), 'utf8'), '나무 기운이 4명 — 숲 같은 판이에요') >= 1, '대조군: 옛 판(RC32-V)에는 그 캡션이 있다');
  assert.ok(!inc.includes('data-screen-label="22d"'), '22d 는 RC37-Z 에 없다(변경 0)');
  assert.equal((b22f.match(/type="radio"/g) || []).length, 0, '네이티브 라디오 0');
  console.log(`   IM4 22c ${six['22c']} · 22h ${six['22h']} 자리 치환 재현 2/2 · 22f 제목 10/10 바이트 동일 · 구성 줄 10 · 옛 캡션 0 · 오행 이름 0 · 22d 없음`);
});

test('IM5 ★매트릭스 — RC37-Z 세 판 = 22f 착지(EV5 · 0435 TBL2) · 22c · 22h 미구현 · RC36-Z 갈음당한 세 행 = 칸 갈음(상태는 원래 상태) · 판 100 · 도구 출력 한 줄에 절대수', async () => {
  const { overlapLine } = await import('./comp-coverage-matrix.mjs');
  const im = incomingMatrix();
  assert.deepEqual(im.fails, []);
  const by = (s) => im.rows.filter((r) => r.status === s).map((r) => r.key).sort();
  assert.equal(im.rows.length, 127); // RC41 새 상태 26판 등록(기존 갈음 판정 불변)
  assert.deepEqual(['RC37-Z:22c', 'RC37-Z:22f', 'RC37-Z:22h'].map((k) => im.rows.find((r) => r.key === k) && im.rows.find((r) => r.key === k).status), ['미구현', '착지', '미구현']);
  assert.deepEqual(by('미구현'), ['RC36-Z:22h', 'RC36-Z:7e', 'RC37-Z:22c', 'RC37-Z:22h']);
  assert.deepEqual(by('superseded'), [], '통째 갈음 0 → superseded 0(0435 §5 ②)');
  assert.deepEqual(['RC36-Z:22c', 'RC36-Z:22f', 'RC36-Z:22h'].map((k) => im.rows.find((r) => r.key === k).status), ['착지', '착지', '미구현']);
  const line = overlapLine(im);
  assert.match(line, /= 갈음 11\(/);
  for (const s of ['RC36-Z:22c←RC37-Z', 'RC36-Z:22f←RC37-Z', 'RC36-Z:22h←RC37-Z']) assert.ok(line.includes(s), `출력에 ${s}`);
  assert.match(line, /RC37-Z 의 반입 갈음 3 = 칸 5\(22c 1·22f 3·22h 1\) · 통째 0 · 앞 판에만 남은 글자 \d+\(22c \d+·22f \d+·22h \d+\) · 구간 sha 3\/3/);
  console.log('   IM5 ' + line.slice(line.indexOf('갈음 칸 단위')));
});

/* ═══ F4 · T-11 — 칸 이름 ↔ 바늘 묶기(0435 §4 · qa-F 생존 뮤턴트 T-11) ═══════════════════════════════════════════
 *   옛 칸 검사는 「새 판 구간 개수 = 선언 개수」 만 봤다 — 22f `caption-removed` 칸 바늘을 뜻 없는 `data-element=`(새 판 10 개)로 바꿔도 87/87 통과했다(이름과 바늘이 안 묶임).
 *   규칙: 이름이 `-removed` 로 끝나는 칸 = 새 판 구간 0 · 앞 판 구간 ≥ 1 · 그 밖 칸 = 새 판 개수 = 선언 개수 + 앞 판 구간 개수와 다름.
 *   ⚠️이 잣대가 **안 보는 것**: 바늘이 그 칸의 요소를 **옳게** 가리키는지(글자 바늘 — 앞 판 개수가 다르다는 것뿐) · 삭제 칸 바늘이 정말 「캡션」 글자인지(이름만 믿는다) ·
 *   이름이 `-removed` 로 안 끝나는 삭제 칸(이름 규약을 어기면 바뀐 칸으로 읽는다). 정의대로 다시 계산한다 — 개수는 `ccCount`(독립), 도구 구현을 베끼지 않는다. */
test('IM6 ★칸 이름 ↔ 바늘 묶기 — 현재 선언은 묶여 있다 · T-11(바늘을 data-element= 로) · 옛 바늘 · 앞 판에 없는 바늘 · 앞 판과 같은 개수 바늘 = 빨강', () => {
  const base = CNI.incomingSupersedeScopes();
  assert.deepEqual(base.problems, []);
  // 정의대로 다시 계산 — 선언된 칸 전부(RC36-Z 10 + RC37-Z 5 = 15)가 이름 규약을 지킨다
  const inc37 = imInc(); const r36 = imR36(); const r32 = readFileSync(incomingPath('RC32-V-board-fixes.dc.html'), 'utf8');
  let cells = 0; let removed = 0; let boundOk = 0;
  const judge = (newT, oldT, c) => {
    cells++;
    const nIn = ccCount(newT, c.needle); const oIn = ccCount(oldT, c.needle);
    if (c.name.endsWith('-removed')) { removed++; assert.equal(nIn, 0, `${c.name} 새 판 0`); assert.ok(oIn >= 1, `${c.name} 앞 판 ≥ 1`); assert.equal(c.count, 0); }
    else { assert.equal(nIn, c.count, `${c.name} 새 판 = 선언`); assert.notEqual(oIn, nIn, `${c.name} 앞 판과 개수가 달라야`); }
    boundOk++;
  };
  for (const id of ['22c', '22f', '22h']) for (const c of imKnown().supersedesScope[id].cells) judge(ccBoard(inc37, id), ccBoard(r36, id), c);
  for (const id of ['22c', '22d', '22f', '22h', '22i']) for (const c of CNI.knownOf(CN_ZFILE).supersedesScope[id].cells) judge(ccBoard(r36, id), ccBoard(r32, id), c);
  assert.deepEqual([cells, removed, boundOk], [15, 1, 15], '선언 칸 15 · 삭제 칸 1 · 묶임 15/15(독립 재계산)');
  assert.deepEqual([base.counts.cells, base.pairs.reduce((n, p) => n + p.bound, 0), base.pairs.reduce((n, p) => n + p.removed, 0)], [15, 15, 1], '도구가 센 칸 · 묶인 칸 · 삭제 칸');
  // ── T-11 재현: 삭제 칸 바늘을 data-element=(새 판 10 개)로. 개수 선언을 10 으로 맞춰도(옛 구멍) 빨강이어야 한다
  const mutCell = (patch) => imKnownWith((k) => ({ supersedesScope: { ...k.supersedesScope, '22f': { ...k.supersedesScope['22f'], cells: k.supersedesScope['22f'].cells.map((c) => (c.name === 'caption-removed' ? Object.freeze({ ...c, ...patch }) : c)) } } }));
  assert.equal(ccCount(ccBoard(inc37, '22f'), 'data-element='), 10, 'T-11 바늘은 새 판에 10 개(옛 구멍 재현 전제)');
  assert.throws(() => CNI.incomingSupersedeScopes(mutCell({ needle: 'data-element=', count: 10 })), /삭제 칸.*count 는 0/, 'T-11(옛 구멍): 바늘 data-element= + 개수 10 → 던진다');
  const t11 = CNI.incomingSupersedeScopes(mutCell({ needle: 'data-element=', count: 0 }));
  assert.ok(t11.problems.some((p) => /이름↔바늘 어긋남.*caption-removed.*삭제 칸인데 새 판 구간에 바늘이 10 개/.test(p)), JSON.stringify(t11.problems));
  // 옛 바늘(class="r4-card" · 새 판 10) 도 같은 이유로 빨강
  const oldNeedle = CNI.incomingSupersedeScopes(mutCell({ needle: 'class="r4-card"', count: 0 }));
  assert.ok(oldNeedle.problems.some((p) => /삭제 칸인데 새 판 구간에 바늘이 10 개/.test(p)), JSON.stringify(oldNeedle.problems));
  // 새 판에도 앞 판에도 없는 바늘(0 · 0) = 삭제된 게 아니라 원래 없던 글자
  const ghost = CNI.incomingSupersedeScopes(mutCell({ needle: '없는-바늘-xyz', count: 0 }));
  assert.ok(ghost.problems.some((p) => /삭제 칸인데 앞 판 구간에도 바늘이 0 개/.test(p)), JSON.stringify(ghost.problems));
  // 이름 규약을 지키면서 삭제 칸을 바뀐 칸으로 둔갑시킨 합성(이름만 바꿈 → count 0 이 바뀐 칸 규칙에 걸린다)
  assert.throws(() => CNI.incomingSupersedeScopes(mutCell({ name: 'caption-gone' })), /count 가 1 이상의 정수가 아니다/);
  // 삭제 칸은 앞 판 글자 없이는 못 읽는다
  assert.throws(() => CNI.checkCellDecl('w', { cells: [{ name: 'x-removed', needle: 'A', count: 0, basis: '0434:1' }] }, 'B', '22f'), /앞 판 구간 글자\(olderText\) 없이는/);
  // ── 바뀐 칸: 앞 판 구간에도 같은 개수인 바늘 = 바뀐 것을 못 본다
  const syn = (needle, count) => ({ cells: [{ name: 'zz', needle, count, basis: '0434:1' }] });
  assert.deepEqual(CNI.checkCellDecl('w', syn('AB', 2), 'ABxAB', '22f', ROOT, 'ABxAB').problems.length, 1, '앞 판에도 2 개 = 문제 1');
  assert.match(CNI.checkCellDecl('w', syn('AB', 2), 'ABxAB', '22f', ROOT, 'ABxAB').problems[0], /바뀐 칸만 칸이다/);
  assert.deepEqual(CNI.checkCellDecl('w', syn('AB', 2), 'ABxAB', '22f', ROOT, 'ABx').problems, [], '앞 판 1 개 = 다름 · 문제 0');
  assert.deepEqual(CNI.checkCellDecl('w', syn('AB', 2), 'ABxAB', '22f', ROOT, 'xx').problems, [], '앞 판 0 개 = 다름 · 문제 0');
  assert.deepEqual(CNI.checkCellDecl('w', syn('AB', 2), 'ABxAB', '22f').problems, [], 'olderText 없으면 묶지 않는다(기존 계약)');
  // 현재 선언의 바뀐 칸 바늘을 앞 판에도 같은 개수로 있는 글자로 바꾸면(22f title 을 앞 판 구간에 같은 개수로 있는 글자로) 빨강 — 새 판 22f 구간 = 앞 판 구간 공통 글자 한 개를 고른다
  const nT = ccBoard(inc37, '22f'); const oT = ccBoard(r36, '22f');
  const common = 'data-screen-label';   /* 두 판 구간에 같은 개수(1)로 있는 글자 — 바뀐 칸을 못 보는 바늘의 실물 */
  assert.ok(ccCount(nT, common) > 0 && ccCount(nT, common) === ccCount(oT, common), `공통 바늘 전제 — 새 ${ccCount(nT, common)} · 앞 ${ccCount(oT, common)}`);
  const same = CNI.incomingSupersedeScopes(imKnownWith((k) => ({ supersedesScope: { ...k.supersedesScope, '22f': { ...k.supersedesScope['22f'], cells: k.supersedesScope['22f'].cells.map((c) => (c.name === 'title' ? Object.freeze({ ...c, needle: common, count: ccCount(nT, common) }) : c)) } } })));
  assert.ok(same.problems.some((p) => /판 22f 칸 title.*바뀐 칸만 칸이다/.test(p)), JSON.stringify(same.problems));
  // ★T-7(0435 F4 · 문서로 닫는다) — 근거 줄(`basis`)은 **꼴만** 본다. 이 시험이 그 「못 보는 축」을 문장으로 든다: 도구 주석이 그 사실을 적고 있고, 실제로 아무 줄이나 통과한다.
  //   (감독 문서를 읽게 하면 supervisor-readers 간접 독자가 는다 — 그래서 꼴 검사에 머문다. 바꾸려면 이 단언과 주석을 같이 바꾼다.)
  const src = readFileSync(join(ROOT, 'tools', '_comp-incoming.mjs'), 'utf8');
  assert.ok(src.includes('`basis` 줄이 **정말 그 칸을 말하는지**(꼴만 본다)'), 'T-7 도구 주석의 「못 보는 축」 문장이 사라졌다 — 근거 줄이 정말 그 칸을 말하는지는 안 본다는 사실을 지우지 마라');
  for (const basis of ['0434:1', '0001:99999', '9999:1']) {
    const r = CNI.checkCellDecl('w', { cells: [{ name: 'zz', needle: 'AB', count: 2, basis }] }, 'ABxAB', '22f', ROOT, 'x');
    assert.deepEqual(r.problems, [], `T-7 근거 ${basis} — 꼴만 맞으면 통과한다(그 줄이 그 칸을 말하는지는 안 본다)`);
  }
  console.log(`   IM6 칸 이름↔바늘 묶기 ${boundOk}/${cells}(삭제 칸 ${removed} · 독립 재계산 · 도구 ${base.pairs.reduce((n, p) => n + p.bound, 0)}/${base.counts.cells}) · T-11 data-element=(10) 빨강 · 옛 바늘 빨강 · 유령 바늘 빨강 · 같은 개수 바늘 빨강(공통 글자 ${JSON.stringify(common)}) · T-7 근거 꼴만 3/3`);
});
