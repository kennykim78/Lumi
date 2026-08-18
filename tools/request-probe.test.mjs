/**
 * 요청 확인 문자열 — **검사가 살아 있는가**. 뮤테이션은 **단형으로 넣지 않는다**(실패 모드 ④).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { probe, REQUESTS, SNAPSHOT, KINDS, kindCounts } from './request-probe.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const P = join(ROOT, SNAPSHOT);
const MISSING = !existsSync(P) && '컴프 스냅샷 부재 — 검사 불가';

test('등록 위생 — 모든 요청에 확인 문자열이 있다(대상 N 을 찍는다)', () => {
  assert.ok(REQUESTS.length >= 16);
  for (const r of REQUESTS) {
    assert.ok(r.needle && r.needle.length >= 2, `${r.id}: 확인 문자열이 없다`);
    // ★짧은 니들은 **위험하다** — 실제로 RC1-b-2(`기록` 2자)가 무관한 빈상태 문구를 셌다.
    //   길이를 낮추는 대신 **조건**을 건다: 3자 미만이면 `exclude` 를 반드시 갖는다.
    assert.ok(r.needle.length >= 3 || (r.exclude || []).length > 0,
      `${r.id}: 니들이 ${r.needle.length}자인데 exclude 가 없다 — 무관한 자리를 셀 것이다`);
    assert.ok(['present', 'absent'].includes(r.expect), `${r.id}: expect 값이 잘못됐다`);
    assert.ok(r.sent && r.asOf, `${r.id}: 보낸 날/실측 날이 없으면 **나이를 못 잰다**`);
  }
  const stale = REQUESTS.filter((r) => r.sent < '2026-08-01');
  console.log(`   대상 N = ${REQUESTS.length} · 8월 이전 발송 ${stale.length}건(나이 감시 대상)`);
});

test('베이스라인 — 반영 14 / 미반영 2(RC8-1·RC8-3) · RC9-1 은 0026 재임포트로 반영됨', { skip: MISSING }, () => {
  const rows = probe(readFileSync(P, 'utf8'));
  const unmet = rows.filter((r) => !r.met).map((r) => r.id);
  assert.deepEqual(unmet, ['RC8-1', 'RC8-3'], `미반영이 바뀌었다 — 재임포트 후라면 대장을 갱신해라: ${unmet}`);
});

test('뮤테이션 A — present 요청의 문자열을 지우면 미반영으로 뒤집힌다', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const t = REQUESTS.find((r) => r.id === 'RC2-b');
  const rows = probe(src.split(t.needle).join('※'), [t]);
  assert.equal(rows[0].met, false, 'present 니들을 지웠는데 반영으로 읽히면 무효다');
});

test('뮤테이션 B — absent 요청의 문자열을 넣으면 미반영으로 뒤집힌다', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const t = REQUESTS.find((r) => r.id === '13e-1');
  const rows = probe(`<div>${t.needle}</div>` + src, [t]);
  assert.equal(rows[0].met, false, 'absent 니들을 넣었는데 반영으로 읽히면 무효다');
});

test('뮤테이션 C — exclude 를 빼면 넓은 니들이 무관한 자리를 센다(제외가 일한다는 증명)', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const t = REQUESTS.find((r) => r.id === 'RC1-b-2');
  assert.ok(t.exclude && t.exclude.length, 'RC1-b-2 는 exclude 를 가져야 한다');
  const withEx = probe(src, [t])[0];
  const without = probe(src, [{ ...t, exclude: [] }])[0];
  assert.equal(withEx.met, true);
  assert.equal(without.met, false, 'exclude 없이도 통과하면 제외가 아무 일도 안 한 것이다');
  assert.equal(withEx.excluded, 1, '제외 적용 개수를 세지 않으면 눈감기와 구별이 안 된다');
});

test('★absent 니들 전수에 앵커가 걸려 있다 — 표 ㉓(지시 0012 조건 2)', () => {
  const ab = REQUESTS.filter((r) => r.expect === 'absent');
  const noAnchor = ab.filter((r) => !r.anchor).map((r) => r.id);
  assert.deepEqual(noAnchor, [],
    `absent 니들에 앵커가 없으면 **대상이 통째로 없는 파일도 「반영」으로 읽힌다**: ${noAnchor}`);
  console.log(`   대상 N = absent ${ab.length}건 · 앵커 보유 ${ab.length}`);
});

test('뮤테이션 — 앵커가 없는 파일에서 absent 가 「반영」으로 안 읽힌다(실사고 재현)', { skip: MISSING }, () => {
  const t = REQUESTS.find((r) => r.id === 'RC9-1');
  assert.ok(t.anchor, 'RC9-1 앵커 필수');
  // 옛 사본을 합성: 앵커도 없고 옛 문구도 없다 → **앵커 없이는 met=true 가 됐던 상태**
  const fake = '<html><body>옛 사본이라 13g 가 없다</body></html>';
  const [row] = probe(fake, [t]);
  assert.equal(row.count, 0, '옛 문구가 없어야 이 뮤테이션이 성립한다');
  assert.equal(row.anchored, false);
  assert.equal(row.met, false, '★앵커가 없는데 「반영」으로 읽히면 이 검사는 무효다');
  // 대조 — 앵커를 넣으면 같은 입력이 「반영」이 된다(앵커가 실제로 판정을 가른다는 증명)
  const [row2] = probe(fake + '<span id="13g"></span>', [t]);
  assert.equal(row2.met, true, '앵커만 넣었는데 판정이 안 바뀌면 앵커가 아무 일도 안 한 것이다');
});

/* ══ `kind` 축 (2026-08-18 신설 · 지시 0030 조건 3) ══════════════════════════
 * 「미반영 2」가 **부채 1 + 정상 1** 이었는데 요약이 뭉쳐 찍었다. 갈라 세는지 잠근다. */

test('kind 위생 — 전건이 축을 선언하고 판정 근거를 갖는다(unknown 은 허용하되 센다)', () => {
  for (const r of REQUESTS) {
    assert.ok(KINDS.includes(r.kind), `${r.id}: kind 가 ${KINDS.join('|')} 중 하나여야 한다 — 없으면 축이 아니라 공백이다`);
    assert.ok(r.kindWhy && r.kindWhy.length > 5, `${r.id}: kindWhy(판정 근거)가 없다 — **근거 없는 분류는 장식이다**`);
  }
  const unknown = REQUESTS.filter((r) => r.kind === 'unknown');
  // ★0 을 강제하지 않는다. 강제하면 근거 없이 채우게 되고 그 순간 축이 거짓말을 시작한다.
  console.log(`   kind — 요청 ${REQUESTS.filter((r) => r.kind === '요청').length}`
    + ` · 통보 ${REQUESTS.filter((r) => r.kind === '통보').length} · unknown ${unknown.length}`
    + `${unknown.length ? ` (${unknown.map((r) => r.id).join(', ')})` : ''}`);
});

test('★원래 결함 — 미반영을 성격으로 가른다(부채 1 · 통보 1)', { skip: MISSING }, () => {
  const rows = probe(readFileSync(P, 'utf8'));
  const kc = kindCounts(rows);
  // 뭉친 수 = 2. **갈라 보면 부채는 1 뿐이다** — 감독이 2 를 부채로 읽고 재요청을 낼 뻔했다.
  assert.equal(rows.filter((r) => !r.met).length, 2);
  assert.equal(kc.미반영요청, 1, '요청 미반영(부채)');
  assert.equal(kc.미반영통보, 1, '통보 미반영(안 와도 정상)');
  assert.equal(kc.미반영unknown, 0);
  // 합 항등 — 성격 합이 전체와 같다(어느 하나가 조용히 빠지지 않는다).
  assert.equal(kc['요청'] + kc['통보'] + kc.unknown, REQUESTS.length);
});

test('kind 뮤테이션 — 통보를 요청으로 바꾸면 부채 수가 늘어난다(축이 실제로 일한다)', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const flipped = REQUESTS.map((r) => (r.id === 'RC8-3' ? { ...r, kind: '요청' } : r));
  assert.notDeepEqual(flipped, REQUESTS, '고착 — 주입이 입력을 안 바꿨다');
  assert.equal(kindCounts(probe(src, flipped)).미반영요청, 2, '분류를 바꿨는데 부채 수가 그대로면 축이 죽은 것이다');
});
