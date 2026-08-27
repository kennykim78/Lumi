/**
 * `hold-gate-material` 잠금 (2026-08-26 · 지시 `0094` 조건 3).
 *
 * ★**바꿔서 아무것도 안 울면 안전한 게 아니라 잣대가 없는 것이다**(`CLAUDE.md` 규율).
 *   그래서 이 파일은 **뮤테이션**으로 잠근다 — 값을 흔들어 보고 **빨개지는 것을 확인**한 자리만 단언한다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  candidates, conditionSplit, heldScopeCoverage, CONDITION_FIELD,
  HOLD_PHRASE, HOLD_SOURCE, MATERIAL_CEILING,
} from './hold-gate-material.mjs';
import { HOLD } from './release-gate.mjs';
import { readPendings } from './pending-audit.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const MISSING = !existsSync(join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html'))
  && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가';

test('H1 후보가 둘 이상이다 — 발주가 「후보를 2 이상」이라고 못박았다', { skip: MISSING }, async () => {
  const cs = await candidates();
  assert.ok(cs.length >= 2, `후보 ${cs.length}`);
  // ★순환 후보는 **후보 수에 안 넣는다** — 그것 하나만 남으면 재료가 없는 것이다.
  assert.ok(cs.filter((c) => !c.circular).length >= 2, '순환을 빼고도 둘 이상이어야 재료다');
});

test('H2 ★수에는 그 수를 낸 명령이 붙는다(RULES 10)', { skip: MISSING }, async () => {
  for (const c of await candidates()) {
    assert.ok(c.명령 && c.명령.length > 5, `${c.id}: 명령이 없다 — 다음 회차가 이 수를 검증할 수 없다`);
    assert.ok(c.주석 && c.주석.length > 10, `${c.id}: 이 후보가 못 보는 것을 안 적었다`);
  }
});

test('H3 ★★순환 후보 — 「전부 보류 범위 안」을 수로 든다(산문이면 다음에 안 본다)', { skip: MISSING }, async () => {
  const h = await heldScopeCoverage();
  assert.ok(h.total > 0, '차단이 0 이면 이 주장 자체가 성립하지 않는다 — 그때는 순환 표시를 지워라');
  assert.equal(h.outside, 0,
    `보류 범위 **밖** 차단이 ${h.outside}건 생겼다 — 그러면 --release 는 더는 순수한 순환이 아니다. 사유를 적고 표시를 다시 판정해라`);
  const e = (await candidates()).find((c) => c.circular);
  assert.ok(e, '순환 표시가 사라졌다 — 지우면 다음 사람이 또 후보로 올린다');
  assert.match(e.주석, /찍기만/, '★기계적 근거와 내용적 근거를 갈라 적은 문장이 남아 있어야 한다');
});

test('H4 ★열거는 정본에서 빌린다 — 두 곳에서 세면 두 수가 생긴다', () => {
  const split = conditionSplit();
  assert.equal(split.length, readPendings().length,
    '보류 수가 `pending-audit` 와 다르다 — 첫 판이 정확히 이 결함이었다(16 ≠ 18)');
  // ★등재마다 「조건을 담는 칸」이 선언돼 있다 — 새 등재가 늘면 여기서 미선언으로 터진다.
  for (const p of readPendings()) {
    assert.ok(Object.prototype.hasOwnProperty.call(CONDITION_FIELD, p.registry),
      `${p.registry}: 조건 칸이 선언 안 됐다 — 「조건 없음」과 「안 봤다」가 같은 값이 된다`);
  }
});

test('H5 ★★사유는 조건이 아니다 — 뮤테이션으로 확인한다', () => {
  /* 사유만 두툼한 가짜 보류를 넣어 본다. 「조건 있음」으로 세면 이 단언이 빨개진다 —
   * ★그 오독이 바로 **사유만 적힌 보류가 조건 있음으로 둔갑하는** 자리다. */
  const fake = [{ registry: 'KENNY_ITEMS', id: 'kenny:가짜', what: '가짜',
    why: '아주 길고 그럴듯한 사유가 여기 있다. 그러나 언제 풀리는지는 한 글자도 없다.' }];
  const [r] = conditionSplit(fake);
  assert.equal(r.hasCondition, false, '사유를 조건으로 셌다');
  // 대조군 — `HOLD` 는 `until` 이 있어서 조건 있음이다(잣대가 죽어 있지 않다는 증거).
  const hold = conditionSplit().find((x) => x.key === 'hold:policy');
  assert.equal(hold.hasCondition, true);
  assert.equal(hold.condition, HOLD.until);
});

test('H7 ★구조는 절대수로 든다 — 퍼센트는 일부러 안 잠근다', { skip: MISSING }, async () => {
  /* ★`snapshot-axes` 면제의 대가다 — 면제하면서 「자기 유닛이 든다」고 적었으니 여기서 들어야 한다.
   * ⚠️ **잠그는 것과 안 잠그는 것을 갈라 적는다**:
   *   · **잠근다** — 후보 개수 · 순환 표시 · 조건 있음/없음(이게 조건 3ⓓ 의 답이다)
   *   · **안 잠근다** — 퍼센트. 웨이브가 진행되면 매 회차 움직이는 것이 **정상**이고,
   *     그걸 잠그면 **일할 때마다 빨개지는 검사**가 된다(적색이 정보를 잃는 자리). */
  /* ★★★2026-08-27(지시 `0104` §2ⓒ) — **절대수를 방향으로 바꾼다.**
   *   전에는 `보류 === 18` · `후보 === 5` 였다. 그건 **보류가 줄면 빨개진다** —
   *   보류가 주는 것은 **좋은 일인데 벌준다.** `snapshot-axes` `S9`(이력 행 === 1)와 같은 형태다.
   *   > ★★**단언은 방향을 들고, 출력은 수를 든다.**
   *   ⇒ 절대수는 **도구 출력에 남아 있다**(`── 조건 3ⓓ — 보류 N건: 조건이 적힌 것 a · 안 적힌 것 b ──`).
   *     보고 표는 **거기서** 인용한다. 여기서는 **움직여도 되는 방향**만 잠근다. */
  const cs = await candidates();
  /* ⚠️후보는 **진척이 아니라 재료**다 — 줄어드는 것이 성과인 축이 아니라서 하한으로 든다.
   *   (지우려면 사유를 적고 이 하한을 같이 내려라 — 조용히 사라지는 것만 막는다.) */
  assert.ok(cs.length >= 5, `완료 후보가 ${cs.length} 로 줄었다 — 재료가 조용히 사라졌다`);
  assert.equal(cs.filter((c) => c.circular).length, 1,
    '★순환 표시는 **사실**이지 진척이 아니다 — 하나이고, 지우면 다음 사람이 또 후보로 올린다');

  const split = conditionSplit();
  const withCond = split.filter((s) => s.hasCondition).length;
  const noCond = split.length - withCond;
  /* ★기준선(2026-08-26 실측) — 보류 18 = 조건 있음 2 + 조건 없음 16.
   *   · **조건 있음**은 하한(적힌 것이 사라지면 안 된다)
   *   · **조건 없음**은 상한(늘어나면 방치가 늘었다는 뜻이다 · 줄면 성과라 안 벌준다) */
  const NO_CONDITION_CEILING = 16;
  assert.ok(withCond >= 2,
    `조건이 적힌 보류가 ${withCond} — \`HOLD\`(사건) + \`kenny:spicyOptOut\`(게이트) 둘은 서 있어야 한다`);
  assert.ok(noCond <= NO_CONDITION_CEILING,
    `조건 없는 보류가 ${noCond} (상한 ${NO_CONDITION_CEILING}) — 새 보류를 조건 없이 얹었다`);
});

test('H9 ★★조건이 **게이트**인 보류 — 기계가 문다(사건형과 다른 축)', () => {
  const s = conditionSplit().find((x) => x.key === 'kenny:spicyOptOut');
  assert.ok(s, '★Kenny 결정(보류 유지)을 등재 안 했다 — 결정이 회차 문서에만 살면 다음 회차가 못 본다');
  assert.equal(s.kind, '게이트', '`until` 이 사건이면 기계가 못 문다');
  assert.ok(s.gate, '게이트형인데 평가가 없다');
  assert.equal(typeof s.gate.ok, 'boolean');
  assert.ok(s.gate.why && s.gate.why.length > 10, '★미충족이면 **무엇이 없어서**인지가 있어야 다음 사람이 안다');
  // 오늘은 **미충족**이다 — 충족으로 뒤집히면 그건 일이 끝났다는 뜻이고, 그때 이 단언을 옮긴다.
  assert.equal(s.gate.ok, false,
    '★게이트가 충족됐다 — 후보 풀 하한이 엔진에 섰다는 뜻이니 이 보류를 감독에게 올려라');
  // 대조군 — `HOLD` 는 **사건형**이라 게이트가 없다(둘을 같은 칸에 넣지 않는다).
  const hold = conditionSplit().find((x) => x.key === 'hold:policy');
  assert.equal(hold.kind, '사건');
  assert.equal(hold.gate, null, '사건형을 기계가 문 것처럼 적으면 그게 거짓이다');
});

test('H10 ★★사유를 조건으로 세지 않는다 — 뮤테이션(조건 4ⓔ 가 확인하라고 한 것)', () => {
  /* 사유(`what`)만 아주 길게 적고 `until` 을 비운 가짜 Kenny 항목을 넣어 본다.
   *   ★「조건 있음」으로 세면 **사유만 적힌 보류가 조건 있음으로 둔갑**한다(`0095 §D-2`). */
  const fake = [{ registry: 'KENNY_ITEMS', id: 'kenny:가짜', what: 'x'.repeat(300) }];
  const [r] = conditionSplit(fake);
  assert.equal(r.hasCondition, false, '사유를 조건으로 셌다');
  assert.equal(r.gate, null);
  // 대조군 — `until` 을 채우면 조건 있음이 된다(잣대가 죽어 있지 않다).
  const real = conditionSplit().find((x) => x.key === 'kenny:spicyOptOut');
  assert.equal(real.hasCondition, true);
});

test('H8 ★★새 등재가 늘면 조용히 「조건 없음」이 되지 않는다 — 터진다', () => {
  assert.throws(() => conditionSplit([{ registry: '새등재', id: 'x:1', what: 'x' }]),
    /조건 칸이 선언 안 된 등재/,
    '폴백으로 넘기면 「조건 없음」과 「안 봤다」가 같은 값이 된다');
});

test('H6 원문은 등재에서 읽는다 — 여기 다시 적으면 그것이 사본이다', () => {
  assert.equal(HOLD_PHRASE, HOLD.until);
  assert.match(HOLD_SOURCE, /0044/, '출처를 적어야 다음 사람이 원문을 연다');
  assert.ok(MATERIAL_CEILING.length >= 3, '못 보는 것을 안 적으면 「전부 봤다」로 읽힌다');
  assert.ok(MATERIAL_CEILING.some((l) => /%/.test(l)),
    '★`%` 가 「완료율」이 아니라는 경고가 있어야 한다 — 없으면 후보끼리 더한다');
});
