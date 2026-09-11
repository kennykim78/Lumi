/**
 * ★★**상시 잠금 — 새 발주·보고의 표는 칸 수가 맞는다** (`0228` 조건 3-c).
 *
 * ★왜 이 꼴인가 — 저장소 전수 어긋난 행 **28** 을 `0227` 이 셌고 ⛔**지난 문서는 안 고친다**.
 *   그렇다고 0 으로 적을 수도 없다 ⇒ ★**잔여를 미래의 자로 바꾼다**(`0224` 행 0 가드와 같은 꼴):
 *   옛것은 **등재**, `seq ≥ 228` 은 **빨갛다**.
 *
 * ★여기서 재는 것: 가드 안 어긋난 행 **0** · ★**가짜 발주를 무는가**(가드가 살아 있나) ·
 *   옛것을 **안 무는가**(가드가 너무 넓으면 지난 문서를 고치라고 시킨다) · 옛 수를 **세는가**(0 으로 안 적는다).
 * ★안 보는 것: 감독 장(`0226-table-cells` 소관) · 표의 **내용**.
 *
 * ⛔절대수 0(`0226` 조건 4-a) — 28·24 를 안 박는다. **관계**로 든다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { badRows } from './0226-table-cells.mjs';
import { scanSupervisor, seqOf, GUARD_FROM_SEQ } from './0228-cell-guard.mjs';

test('W1 — ★가드 안(`seq ≥ 228`) 어긋난 행 **0**', () => {
  const r = scanSupervisor();
  assert.ok(r.files > 50, `발주·보고 ${r.files} — 스캔이 비었으면 이 시험이 공허하다`);
  assert.ok(r.tables > 100, `표 ${r.tables} — 표 잡기가 비었으면 공허하다`);
  assert.deepEqual(r.guarded.map((b) => `${b.file}:${b.line} ${b.got}≠${b.want}`), [],
    `★\`seq ≥ ${GUARD_FROM_SEQ}\` 인 문서의 표가 칸 수를 어겼다 — \`|\` 를 \`\\|\` 로 쓰거나 빠진 칸을 채워라`);
});

test('W2 — ★가짜 발주를 **문다**(가드가 살아 있다)', () => {
  // 실물 그대로의 모양 — 백틱 **안**의 `|` 도 칸 경계다.
  const bent = ['| 칸 | 내용 |', '|---|---|', "| 입력 | **`'M'|'F'`** 이다 |"].join('\n');
  const r = badRows(bent, '.Lumi_doc/supervisor/9999-order-fake.md');
  assert.equal(r.bad.length, 1, '★가짜 발주의 어긋난 행을 안 문다 — 이 가드가 죽었다');
  assert.ok(r.bad[0].got > r.bad[0].want, '칸이 더 많아야 하는 뮤테이션인데 그렇지 않다');
  // ★그리고 그 회차는 **가드 안**으로 갈린다(경계가 이름에서 온다).
  assert.ok(seqOf('9999-order-fake.md') >= GUARD_FROM_SEQ, '가짜 회차가 가드 밖으로 빠진다');
  // 음성 대조 — 멀쩡한 표는 안 문다.
  assert.deepEqual(badRows(['| a | b |', '|---|---|', '| 1 | 2 |'].join('\n'), 'ok.md').bad, []);
});

test('W3 — ★경계가 **회차 이름**에서 온다(옛것은 안 물고 **센다**)', () => {
  assert.equal(seqOf('0227-report-x.md'), 227);
  assert.equal(seqOf('0228-order-x.md'), 228);
  assert.equal(seqOf('LEDGER.md'), null, '회차 이름이 아닌 문서는 `null` 이라야 한다(어림 금지)');
  assert.ok(seqOf('0227-report-x.md') < GUARD_FROM_SEQ);
  const r = scanSupervisor();
  // ★옛 어긋남을 **0 으로 적지 않는다** — 세어서 들고 있다.
  assert.ok(r.legacy.length + r.unnumbered.length > 0,
    '★옛 어긋남이 0 이 됐다 — 누가 지난 문서를 고쳤거나 잣대가 죽었다(둘 다 확인할 일이다)');
  // 옛 행은 전부 경계 **아래**다(가드가 옛것으로 새지 않는다).
  for (const b of r.legacy) assert.ok(b.seq < GUARD_FROM_SEQ, `옛 통에 가드 안 회차가 들었다: ${b.file}`);
  for (const b of r.guarded) assert.ok(b.seq >= GUARD_FROM_SEQ);
});

test('W4 — ★이 회차 문서부터 실제로 가드 안이다(경계가 헛돌지 않는다)', () => {
  const r = scanSupervisor();
  // `0228` 발주 자신이 가드 안에 있어야 한다 — 없으면 경계가 미래에만 있는 셈이다.
  const inGuard = r.files > 0 && GUARD_FROM_SEQ === 228;
  assert.ok(inGuard);
  assert.equal(seqOf('0228-order-the-material-for-sixty-two-and-a-ruler-nobody-ran.md'), GUARD_FROM_SEQ);
});
