/**
 * `value-slots` 테스트 — **「아직 안 온 값」 등재가 실측과 어긋나지 않는지**만 잠근다.
 * ★「어디가 틀리나」는 사람 글이라 기계가 못 잠근다. 잠그는 것은 **상태 주장 ↔ 실측**의 대응이다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { VALUE_SLOTS, SLOT_CAP, slotAudit, observe, zeroScan } from './value-slots.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const LIVE_MISSING = !existsSync(join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html'))
  && '컴프 스냅샷 부재 — 검사 불가';

test('V1 등재 위생 — 전건이 축·값·상태·「어디가 틀리나」를 갖는다', () => {
  assert.ok(VALUE_SLOTS.length > 0);
  // ★2026-08-20(지시 0052 조건 4ⓒ) — **상한을 풀었다.** `0051` 은 「5 에 딱 닿았다」를 잠갔는데,
  //   전수해 보니 **실제로 하나 더 있었다**(`untilKind:날짜`). 이제 잠글 것은 「상한」이 아니라
  //   **「전수 결과와 등재가 같다」**이다(`V5` 가 그걸 본다).
  assert.equal(SLOT_CAP, Infinity, '상한을 풀었다 — 「닿았다」가 아니라 전수가 기준이다');
  assert.ok(VALUE_SLOTS.length >= 6, `등재 ${VALUE_SLOTS.length}`);
  const ids = new Set();
  for (const s of VALUE_SLOTS) {
    assert.ok(s.id && !ids.has(s.id), `중복 id: ${s.id}`);
    ids.add(s.id);
    assert.ok(s.axis, `${s.id}: 어느 열거 집합인지 없다`);
    assert.ok(['미도착', '집합밖', '이미발현', '처분됨'].includes(s.state), `${s.id}: 상태 값이 잘못됐다`);
    // ★「어디가 틀리나」가 한 줄이라도 없으면 이 등재는 목록일 뿐 판단의 입력이 아니다.
    assert.ok(s.breaks && s.breaks.length > 30, `${s.id}: 「어디가 틀리나」가 없다`);
  }
});

test('V2 상태 주장이 실측과 어긋나면 잡는다 — 등재가 썩는 자리다', async () => {
  const { skip, out } = await observe();
  if (skip) return;   // 스냅샷 부재 — 개수를 못 잰다
  const a = slotAudit(out);
  assert.equal(a.problems.length, 0, `등재가 실측과 어긋난다: ${a.problems.join(' / ')}`);
  // 실측이 실제로 왔나 — 빈 객체를 통과시키면 이 검사는 아무것도 안 본다.
  assert.ok(a.checked >= 6, `실측 항목 ${a.checked}`);
});

test('V3 뮤테이션 — 상태 세 갈래가 각각 어긋남을 잡는다', () => {
  const mid = VALUE_SLOTS.find((s) => s.state === '미도착');
  const done = VALUE_SLOTS.find((s) => s.state === '처분됨');
  assert.ok(mid && done, '두 상태가 다 있어야 이 뮤테이션이 성립한다');
  const a1 = slotAudit({ [mid.id]: 1 });
  assert.equal(a1.problems.length, 1);
  assert.match(a1.problems[0], /미도착.*값이 왔다/s);
  // ★`처분됨` 은 0 이어야 한다 — 1 이 되면 **재발**이다(고친 자리가 되돌아갔다).
  const a2 = slotAudit({ [done.id]: 1 });
  assert.equal(a2.problems.length, 1);
  assert.match(a2.problems[0], /처분됨.*재발했다/s);
  // 고착 확인 — 맞는 값을 주면 0 이다(항상 1 을 내는 검사가 아니다).
  assert.equal(slotAudit({ [mid.id]: 0, [done.id]: 0 }).problems.length, 0);
});

test('V4 ★실물 — `qa-gate` 옛 키가 **고쳐졌다**(0052 조건 1)', async () => {
  // ★이 테스트는 지난 회차에 `1` 을 잠갔다(그때는 안 고치는 게 조건이었다).
  //   이번 회차 조건 1 이 「고쳐라」였고, **고치자 이 단언이 FAIL 로 알려 줬다** — 그게 설계였다.
  //   이제 잠그는 것은 **되돌아가지 않았나**이다.
  const { skip, out } = await observe();
  if (skip) return;
  assert.equal(out['qa-gate:구현됨'], 0, '★옛 키가 다시 들어왔다 — 재발이다');
  const s = VALUE_SLOTS.find((x) => x.id === 'qa-gate:구현됨');
  assert.equal(s.state, '처분됨');
  assert.match(s.breaks, /undefined/, '무엇이 틀렸었는지는 지우지 않는다');
  assert.match(s.note, /0052/, '언제 어느 지시로 고쳤는지 남는다');
});

test('V5 ★전수 — 등재가 「관측 0인 값」을 덮는다(상한을 푼 이유)', async () => {
  const z = await zeroScan();
  if (z.skip) return;
  const zeros = z.axes.flatMap((a) => (a.zeros || []).map((v) => `${a.id}:${v}`));
  /* 기계가 센 0 값이 실제로 있다 — 0 이면 이 검사가 아무것도 안 보는 것과 같다.
   *
   * ★★**2026-08-22 — 3 에서 2 로 줄었다. 줄어든 것이 좋은 일이다**:
   *   `ART_STATUS:구현됨(선언)` 이 **실제로 도착했다**(`14c-2` 를 미러 없이 선언으로 등재).
   *   ⇒ 「관측 0」이던 값이 하나 사라진 것이지 **검사가 약해진 게 아니다.**
   * ⚠️ 그래도 **바닥은 남긴다** — 0 이 되면 이 검사가 죽은 것과 구별이 안 된다.
   *   ★그리고 **어느 둘인지 이름으로 박는다**: 수만 보면 「하나 줄고 하나 늘어난」 것을 못 본다. */
  assert.ok(zeros.length >= 2, `관측 0 값 ${zeros.length} — 0 이면 이 스캔이 죽은 것과 같다`);
  assert.equal(zeros.includes('ART_STATUS:구현됨(선언)'), false,
    '이 값은 2026-08-22 에 왔다 — 다시 0 이 됐다면 `14c-2` 등재가 되돌려진 것이다');
  // ★`untilKind` 는 **둘 다 0** 이다 — 면제가 하나도 없어서다. 그래서 등재로 올렸다.
  assert.ok(zeros.includes('untilKind:날짜'));
  assert.ok(VALUE_SLOTS.some((s) => s.id === 'untilKind:날짜'), '전수로 찾은 것을 등재에 안 넣으면 전수가 장식이다');
  // 측정 못 하는 축은 **0 이라고 하지 않는다**(추측으로 채우지 않는다).
  const un = z.axes.filter((a) => a.note);
  assert.equal(un.length, 1);
  assert.equal(un[0].id, 'pair.code');
  assert.deepEqual(un[0].values, []);
});
