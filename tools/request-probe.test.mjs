/**
 * 요청 확인 문자열 — **검사가 살아 있는가**. 뮤테이션은 **단형으로 넣지 않는다**(실패 모드 ④).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { probe, REQUESTS, SNAPSHOT, KINDS, kindCounts, awaitingReimport, kindRuleCoverage, RC2B_EVIDENCE,
  scopedCountOf, anchorSpan, scopeDivergence, needleHygiene } from './request-probe.mjs';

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

test('베이스라인 — 반영 14 / 미반영 4 · 그중 3건은 **재임포트 대기**(부채 아님)', { skip: MISSING }, () => {
  const rows = probe(readFileSync(P, 'utf8'));
  const unmet = rows.filter((r) => !r.met).map((r) => r.id);
  // 2026-08-18 델타: RC10-1·RC10-2 신규 등록(회신 도착) + RC8-1 에 repliedAt.
  //   ★수가 2→4 로 늘었지만 **부채는 늘지 않았다** — 셋 다 회신 O · 산출물 X 다.
  //   이 줄을 「미반영이 늘었다」로만 읽으면 정확히 0014~0022 의 그 오독이다.
  assert.deepEqual(unmet, ['RC8-1', 'RC8-3', 'RC10-1', 'RC10-2'], `미반영이 바뀌었다 — 재임포트 후라면 대장을 갱신해라: ${unmet}`);
});

test('뮤테이션 A — present 요청의 문자열을 지우면 미반영으로 뒤집힌다', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const t = REQUESTS.find((r) => r.id === 'RC2-b');
  const rows = probe(src.split(t.needle).join('※'), [t]);
  assert.equal(rows[0].met, false, 'present 니들을 지웠는데 반영으로 읽히면 무효다');
});

test('뮤테이션 B — absent 니들을 **구간 안에** 넣으면 미반영으로 뒤집힌다', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const t = REQUESTS.find((r) => r.id === '13e-1');
  // ★2026-08-18 갱신 — 정본이 **구간**이 되면서 문서 맨 앞 주입은 더 이상 검사를 건드리지 못한다.
  //   옛 판본은 `'<div>'+needle+'</div>' + src` 였고 **그때는 전역 카운트라 통했다.**
  //   주입 자리가 검사 대상 밖이면 그건 뮤테이션이 아니라 무관한 편집이다 → **구간 안**에 넣는다.
  const span = anchorSpan(src, t.anchor);
  assert.ok(span, '13e 구간을 못 잡으면 이 뮤테이션은 성립하지 않는다');
  const inside = src.slice(0, span.start + 200) + `<div>${t.needle}</div>` + src.slice(span.start + 200);
  assert.notEqual(inside, src, '고착 — 주입이 입력을 안 바꿨다');
  assert.equal(probe(inside, [t])[0].met, false, 'absent 니들을 구간에 넣었는데 반영으로 읽히면 무효다');
  // ★반증의 반증 — **구간 밖** 주입은 판정을 바꾸지 않아야 한다(그게 구간 한정의 값이다).
  assert.equal(probe(`<div>${t.needle}</div>` + src, [t])[0].met, true);
});

test('뮤테이션 C — exclude 는 **전역 경로에서만** 일한다 · 구간에서는 이미 불필요하다', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const t = REQUESTS.find((r) => r.id === 'RC1-b-2');
  assert.ok(t.exclude && t.exclude.length, 'RC1-b-2 는 exclude 를 가져야 한다');
  // ★2026-08-18 갱신 — 옛 판본은 「exclude 를 빼면 판정이 뒤집힌다」를 단언했다. **이제 안 뒤집힌다** —
  //   정본이 구간이라 무관한 자리(6h 밖)를 애초에 안 센다. 그건 회귀가 아니라 **exclude 가 땜질이었다는 증거**다.
  assert.equal(probe(src, [t])[0].met, true);
  assert.equal(probe(src, [{ ...t, exclude: [] }])[0].met, true, '구간 정본에서는 exclude 없이도 통과한다');
  assert.equal(probe(src, [t])[0].excluded, 1, '제외 적용 개수는 계속 센다 — 눈감기와 구별해야 한다');
  // 그래도 exclude 자체는 살아 있어야 한다 — **앵커 없는 등록은 여전히 전역**이기 때문이다.
  const noAnchor = { ...t, anchor: undefined };
  assert.equal(probe(src, [noAnchor])[0].count, 0, 'exclude 적용 후 전역 0');
  assert.equal(probe(src, [{ ...noAnchor, exclude: [] }])[0].count, 1, 'exclude 를 빼면 전역이 무관한 자리를 센다');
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

test('★원래 결함 — 미반영을 성격으로 가른다(요청 3 · 통보 1) · 부채는 도착 축이 가른다', { skip: MISSING }, () => {
  const rows = probe(readFileSync(P, 'utf8'));
  const kc = kindCounts(rows);
  // 뭉친 수 = 4. 성격으로 가르면 요청 3 · 통보 1 이고, **그 요청 3 은 전부 회신이 와 있다**
  //   → 도착 축에서 **무회신 부채 0**. 감독이 뭉친 수를 부채로 읽고 재요청을 낼 뻔했던 자리다.
  assert.equal(rows.filter((r) => !r.met).length, 4);
  assert.equal(kc.미반영요청, 3);
  assert.equal(kc.미반영통보, 1, '통보 미반영(안 와도 정상)');
  assert.equal(kc.미반영unknown, 0);
  assert.equal(kc.무회신부채, 0, '★성격만으로는 3 이 부채로 보인다 — 도착 축이 0 으로 가른다');
  // 합 항등 — 성격 합이 전체와 같다(어느 하나가 조용히 빠지지 않는다).
  assert.equal(kc['요청'] + kc['통보'] + kc.unknown, REQUESTS.length);
});

test('kind 뮤테이션 — 통보를 요청으로 바꾸면 부채 수가 늘어난다(축이 실제로 일한다)', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const flipped = REQUESTS.map((r) => (r.id === 'RC8-3' ? { ...r, kind: '요청' } : r));
  assert.notDeepEqual(flipped, REQUESTS, '고착 — 주입이 입력을 안 바꿨다');
  assert.equal(kindCounts(probe(src, flipped)).미반영요청, 4, '분류를 바꿨는데 수가 그대로면 축이 죽은 것이다');
});

/* ══ 도착 축 · 판별 기준 재료 (2026-08-18 신설 · 지시 0032 조건 3·7) ═══════════
 * ★「회신이 왔다」와 「산출물이 도착했다」는 다른 축이다. 이 수 하나가 없어서 0014~0022 가 막혔다. */

test('A1 도착 축 — 회신 온 미반영은 **부채가 아니라 재임포트 대기**다', { skip: MISSING }, () => {
  const rows = probe(readFileSync(P, 'utf8'));
  const kc = kindCounts(rows);
  const wait = awaitingReimport(rows);
  // 2026-08-18 회신 3건(RC10 ①② + RC8-1). 셋 다 회신 O · 산출물 X.
  assert.deepEqual(wait.map((r) => r.id).sort(), ['RC10-1', 'RC10-2', 'RC8-1']);
  assert.equal(kc.재임포트대기, 3);
  assert.equal(kc.무회신부채, 0, '무회신 부채가 있으면 그건 상대의 차례가 아니라 우리가 안 보낸 것이다');
  // 합 항등 — 미반영은 셋으로만 갈린다(대기 · 무회신 부채 · 통보).
  const unmet = rows.filter((r) => !r.met).length;
  assert.equal(kc.재임포트대기 + kc.무회신부채 + kc.미반영통보 + kc.미반영unknown, unmet);
});

test('A2 뮤테이션 — `repliedAt` 을 지우면 대기가 부채로 뒤집힌다(축이 실제로 일한다)', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const stripped = REQUESTS.map((r) => (r.id === 'RC10-1' ? { ...r, repliedAt: undefined } : r));
  assert.notDeepEqual(stripped, REQUESTS, '고착 — 주입이 입력을 안 바꿨다');
  const kc = kindCounts(probe(src, stripped));
  assert.equal(kc.재임포트대기, 2);
  assert.equal(kc.무회신부채, 1, 'repliedAt 을 지웠는데 부채가 안 늘면 축이 죽은 것이다');
});

test('A3 회신 3건의 니들은 **지금 0회**여야 한다 — 도착 전부터 초록이면 아무것도 안 본다', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  for (const id of ['RC8-1', 'RC10-1', 'RC10-2']) {
    const r = REQUESTS.find((x) => x.id === id);
    assert.equal(r.expect, 'present');
    assert.ok(r.anchor, `${id}: present 니들도 앵커를 갖는다(어느 아트보드에서 볼지)`);
    assert.equal(probe(src, [r])[0].count, 0, `${id}: 니들 "${r.needle}" 이 재임포트 전에 이미 있다 — 도착을 못 본다`);
  }
  // ★지시가 준 니들(`6c`·`카드`)은 이미 있다 — 그래서 안 썼다. 그 사실을 잠근다.
  assert.ok(src.includes('6c'));
  assert.ok((src.match(/카드/g) || []).length > 10, '`카드` 는 넓은 니들이다 — present 판정에 못 쓴다');
});

test('A4 판별 기준 재료 — 수를 세고, 못 가르는 것은 `unknown` 으로 남긴다(조건 7)', () => {
  const c = kindRuleCoverage();
  assert.equal(c.total, REQUESTS.length);
  assert.equal(c.discriminated + c.undecided.length, c.total, '합 항등');
  // ★기준이 못 가르는 것과 우리가 안 채운 것이 **같은 집합**이어야 한다 — 다르면 둘 중 하나가 거짓말이다.
  assert.deepEqual(c.undecided.sort(), REQUESTS.filter((r) => r.kind === 'unknown').map((r) => r.id).sort());
  // 재료는 양쪽 원문을 다 들고 있다 — 판정은 하지 않는다.
  assert.ok(RC2B_EVIDENCE.요청측.quote.includes('요청 반영'));
  assert.ok(RC2B_EVIDENCE.통보측.quote.includes('Kenny 결정'));
  assert.equal(RC2B_EVIDENCE.질문문.found, false);
  assert.match(RC2B_EVIDENCE.판정, /하지 않는다/);
});

/* ══ 앵커 구간 · 등록 위생 (2026-08-18 신설 · 지시 0034 조건 1·2) ═══════════════
 * ★원래 결함 — `0032` 가 준 `anchor:'id="13f"' + needle:'6c'` 를 읽으면 **「13f 안의 6c」**로 읽힌다.
 *   그런데 코드는 앵커를 **존재 확인**으로만 쓰고 니들을 **전역**으로 셌다. 전역 `6c` = 5회 · `카드` = 79회.
 */

test('N1 원래 결함 — 전역과 구간이 다른 것을 잰다(6c 5회 · 카드 79회 ↔ 구간 0회)', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  // 전역(옛 계측기)
  assert.equal(src.split('6c').length - 1, 5);
  assert.equal(src.split('카드').length - 1, 79);
  // 구간(새 계측기) — 같은 니들이 그 아트보드 안에서는 0 이다
  assert.equal(scopedCountOf(src, 'id="13f"', '6c'), 0);
  assert.equal(scopedCountOf(src, 'id="3c"', '카드'), 0);
  // ★그래서 `0033` 의 「도착 전부터 초록」은 **전역 계측기에서만** 참이었다.
  //   구간이 정본이 된 지금은 그 두 니들도 정상 동작한다 — 결함은 니들이 아니라 계측기였다.
});

test('N2 구간은 다음 아트보드 배지에서 끊긴다 — 못 잡으면 null(추측 금지)', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const span = anchorSpan(src, 'id="6h"');
  assert.ok(span && span.end > span.start);
  // 구간 안에 다음 아트보드 배지가 없어야 한다(끊는 지점이 맞는지의 반증).
  assert.equal(/<span id="\d+[a-z]+\d*"/.test(src.slice(span.start + 10, span.end)), false);
  // 아트보드 id 형태가 아닌 앵커 → 구간을 모른다 → null(전역으로 폴백하되 그 사실을 meter 가 든다).
  assert.equal(anchorSpan(src, 'prefers-reduced-motion'), null);
  assert.equal(scopedCountOf(src, 'prefers-reduced-motion', '없는것'), null);
  assert.equal(scopedCountOf(src, 'id="없는아트보드"', 'x'), null);
});

test('N3 `exclude` 는 구간 한정이 없어서 생긴 땜질이었다(RC1-b-2 실물)', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const r = REQUESTS.find((x) => x.id === 'RC1-b-2');
  assert.ok((r.exclude || []).length, 'RC1-b-2 는 exclude 를 갖고 있다');
  // exclude 를 벗기면 전역은 무관한 자리를 세고 판정이 뒤집힌다.
  assert.equal(probe(src, [{ ...r, exclude: [] }])[0].count, 1);
  // 구간(6h)은 exclude 없이도 0 이다 — 제외 문구가 6h 밖에 있기 때문이다.
  assert.equal(scopedCountOf(src, r.anchor, r.needle), 0);
  const span = anchorSpan(src, r.anchor);
  const at = src.indexOf(r.exclude[0]);
  assert.ok(at < span.start || at >= span.end, '제외 문구가 6h 구간 밖이어야 이 논증이 선다');
});

test('N4 전환 안전 — 정본을 구간으로 바꿔도 판정이 뒤집히는 항목 0', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const d = scopeDivergence(src);
  assert.equal(d.total, REQUESTS.length);
  // ★이 0 이 전환을 안전하게 만든 근거다. 늘어나면 그때 다시 판단해야 한다.
  assert.equal(d.verdictFlips.length, 0, `판정이 뒤집히는 항목: ${d.verdictFlips.map((x) => x.id)}`);
  assert.equal(d.countDiffers.length, 0);
  assert.equal(d.unscopable, 8, '앵커 없는 등록 8건은 전역으로 센다 — meter 가 그 사실을 든다');
});

test('N5 등록 위생 4종이 실제로 잡는다(뮤테이션) · 소급은 안 한다', { skip: MISSING }, () => {
  const src = readFileSync(P, 'utf8');
  const mk = (o) => ({ id: 'T', what: '', expect: 'present', asOf: '2026-08-18', sent: '2026-08-18', kind: '요청', kindWhy: 'x', ...o });
  const hits = (r) => needleHygiene([r], src).problems;
  // ① absent + 앵커 없음
  assert.match(hits(mk({ needle: '있을리없는문자열', expect: 'absent' }))[0], /앵커가 없다/);
  // ② 3자 미만인데 앵커도 exclude 도 없음
  assert.ok(hits(mk({ needle: '없' })).some((x) => /2자|1자/.test(x)));
  // ③ present 인데 구간에 이미 있다 = 도착을 못 보는 초록
  assert.ok(hits(mk({ needle: '오늘', anchor: 'id="13c"' })).some((x) => /이미 \d+회 있다/.test(x)));
  // 정상 등록은 통과
  assert.deepEqual(hits(mk({ needle: '배정 취소', anchor: 'id="3c"' })), []);
  // ⓓ 소급 안 함 — 옛 등록은 검사 대상이 아니고, **그 수를 찍는다**
  const all = needleHygiene(REQUESTS, src);
  assert.equal(all.problems.length, 0);
  assert.ok(all.grandfathered > 0, '소급 제외 수가 0 이면 소급을 안 한 게 아니다');
  assert.equal(all.checked + all.grandfathered, REQUESTS.length, '합 항등');
});
