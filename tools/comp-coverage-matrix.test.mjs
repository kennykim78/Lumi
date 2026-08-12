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
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  matrix, counts, ART_STATUS, E_EVIDENCE_MAX,
  reviewCounts, conflictCounts, REVIEWS, ART_REVIEW, WAVE_ARTBOARDS, waveReviewGate,
} from './comp-coverage-matrix.mjs';
import { artboardIds, badgeIdentity } from './comp-mirror-diff.mjs';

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

test('베이스라인 — 아트보드 71 · FAIL 0 · 상태 개수 절대수', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const { rows, fails } = matrix(LIVE);
  assert.equal(fails.length, 0, `기준선 FAIL: ${fails.join(' / ')}`);
  assert.equal(rows.length, 71);
  const c = counts(rows);
  // 2026-08-10 델타: 13d 가 E버킷 → 미이식(DW-2R R1 W3 C2 — 컴포넌트/토큰/콘텐츠 착지).
  //   미이식 16→17 · 미구현 21→20.
  // 2026-08-11 델타: 13a·13b 가 E버킷 → 미이식(DW-2R R2 W3 — `#/ritual` 라우트 착지).
  //   미이식 17→19 · 미구현 20→18.
  // 2026-08-11 델타2: 13c·13e 착지(재방문 화면 · 질문 스테이지 승격) → 미이식 19→21 · 미구현 18→16.
  // 2026-08-12 델타3: 13f 착지(`room-ritual-wait.js` · **서버 무접촉**) → 미이식 21→22 · 미구현 16→15.
  //   ★13g 는 `RC9-1` 회신 대기라 **미구현 유지**(sql/·api/ 무접촉).
  //   **웨이브가 착지하면 이 두 수가 움직인다** — 갱신 사유를 여기 적는다.
  assert.deepEqual(
    { 구현됨: c['구현됨'], 미이식: c['미이식'], 미구현: c['미구현'], superseded: c['superseded'], 비화면: c['비화면'] },
    { 구현됨: 32, 미이식: 22, 미구현: 15, superseded: 1, 비화면: 1 },
  );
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
  const target = ART_STATUS.find((x) => x.status === '미구현');
  assert.ok(target, '미구현이 0 이면 이 뮤테이션은 성립하지 않는다 — 검사를 지워라');
  const mutated = ART_STATUS.map((s) => (s.art === target.art ? { ...s, impl: 'web/app.js' } : s));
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
  assert.equal(e.length, 15);   // W3 13a·13b·13c·13e + R3 13f 착지(20→15)
  const max = Math.max(...e.map((r) => r.hits));
  assert.equal(max, 2);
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
  assert.equal(rows.length, 71);
});

/** 항등 기준선 — 세 계수가 같고, id 없는 배지형은 등재된 1건뿐. */
test('항등 베이스라인 — 배지(id) = span id = 문법 = 71 · 미등재 배지형 0', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const bi = badgeIdentity(LIVE);
  assert.deepEqual([bi.withId, bi.spanIds, bi.matched], [71, 71, 71]);
  assert.deepEqual(bi.noId, ['상태']);          // 14i 빈 상태 칩 1건(등재됨)
  assert.deepEqual(bi.problems, []);
});

/** M10 — 배지를 `<span id>` 밖(`<div id>`)에서 그리기 시작하면 잡힌다. M9 와 막는 방향이 다르다. */
test('M10 배지가 span 밖으로 나감 → 항등 FAIL(방향 표시)', { skip: LIVE_MISSING && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가' }, () => {
  const injected = '<div id="16a" style="font-family:ui-monospace,Menlo,monospace;border-radius:999px;">16a</div>' + LIVE;
  const bi = badgeIdentity(injected);
  assert.equal(bi.withId, 72);
  assert.equal(bi.spanIds, 71);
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
  assert.equal(bi.spanIds, 72);
  assert.equal(bi.matched, 71);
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
  assert.equal(rows.length, 71);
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
  assert.deepEqual(Object.keys(ART_REVIEW), ['13d', '13f', '13g', '13a', '13b', '13c', '13e']);
  assert.equal(reviewCounts(rows)['미검토'], 71 - 7);   // 13d + R2 4장 + R3 2장(13f·13g)이 검토됨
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
  assert.equal(cc.total, 29);
  // ★열린 충돌 = R2 미판정분. 착수 회차 안에서 판정한다(웨이브당 발견 수에 포함).
  //   `--wave R2` 게이트는 **review 상태**로 열린다 — 이력은 직교 축이라 게이트를 막지 않는다.
  // 2026-08-11 델타: W3 에서 13a 3건·13b 5건을 **판정하고 구현까지 착지** → 18→10.
  //   13c·13e 10건은 **판정만 등재**하고 closed 는 유지한다 — 판정과 착지는 다른 축이고,
  //   닫는 것은 화면이 실제로 그렇게 그려진 뒤다(선언 부패 방지).
  // 2026-08-11 델타: 13c·13e 착지로 9건 · 13c④ 가 진입점 커밋에서 legal 1줄과 함께 닫혀 **전건 0**.
  //   ★13c④ 는 만료를 「없는 날짜」가 아니라 **사건**에 결박해서 닫혔다(조항: 없는 날짜에 건 만료는 만료의 모양).
  // 2026-08-12: R3 착수로 7건이 열렸다(13f 4 · 13g 3). **판정은 그 웨이브 안에서 한다.**
  // 같은 날 지시 0003 판정으로 **13g① 13g③ 이 닫혔다** → 7→5.
  //   ★13g① 은 「예외」가 아니라 **D-R2-11 이 미치지 않는 자리**로 닫혔다(주장 ↔ 조율 신호).
  // 지시 0005 조건 4 로 **13f 4건이 닫혔다** → 5→1.
  //   ★13f① 은 **충돌이 아니었다** — 컴프 6c 자신이 「반쪽 결과 + 상대 대기」였다(등재가 틀렸다).
  // 남은 1 = 13g② 동시성 보장 — **sql/·api/ 변경이라 승인 게이트 대기**(조사는 끝났다).
  assert.equal(cc.open, 1, '열린 충돌 = 13g② 동시성(승인 대기) — 승인되면 그 커밋에서 닫는다');
  assert.ok(!REVIEWS.includes('해소'), "'해소'는 검토 상태가 아니라 이력이다");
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
  assert.equal(e.length, 15);   // W3 13a·13b·13c·13e + R3 13f 착지(20→15)
  assert.deepEqual(e.filter((a) => !assigned.has(a)), [], '배정 없는 E버킷 아트보드 = 0');
  const landed = [...assigned].filter((a) => !e.includes(a));
  assert.deepEqual(landed, ['13d', '13a', '13b', '13c', '13e', '13f'], `착지분 ${landed.length}건 — 늘어나면 여기 같이 적는다`);
  for (const a of landed) {
    const r = byArt.get(a);
    assert.ok(r, `${a} 행이 없다`);
    assert.ok(r.bind, `${a} 는 E 를 떠났는데 impl/바인드가 비었다 — 착지가 아니라 선언 부패다`);
  }
});
