/**
 * `0242` 조건 2 의 잠금 — ★**배선의 분모**(⛔짓지 않고 재기만 한 것).
 *
 * ⚠️이 시험들이 **보는 것**: 통이 **갈려 있나** · 합이 **닫히나** · **못 센 것을 적었나**.
 *    **안 보는 것**: 그 배선이 **옳은가**(아직 없는 코드다) · 화면 렌더 · `vi`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  oldStream, i18nBucket, codeBucket, screenSplit, contention, packKeys, declaredGap,
  CONTRACT_TODO, UNMEASURED, PRODUCT_ROOTS,
} from './0242-wiring-denominator.mjs';
import { reportNames, keysOf } from './0214-copy-budget.mjs';

test('W1 ★2-a 통이 **갈려 있다** — 하나로 뭉치면 또 섞인다', () => {
  const old = oldStream();
  const i18n = i18nBucket();
  const code = codeBucket();
  assert.ok(old.files > 10, `옛 스트림 파일이 ${old.files} 뿐이다`);
  assert.ok(old.inScope > 1000, `옛 스트림 자리가 ${old.inScope} 뿐이다 — 분모가 얇다`);
  assert.ok(i18n.keys > 100, `i18n 키가 ${i18n.keys} 뿐이다`);
  assert.ok(code.files > 50, `코드 파일이 ${code.files} 뿐이다`);
  assert.ok(code.skipped > 0, '★미러·시험을 한 개도 안 뺐다 — 분모가 오염된다');
  /* ★네 통이 **서로 다른 수**여야 갈라 센 뜻이 있다. */
  const ns = [old.inScope, i18n.keys, code.literals, packKeys().length];
  assert.equal(new Set(ns).size, 4, `★통의 수가 겹친다 — ${ns.join(' / ')}`);
  assert.deepEqual([...PRODUCT_ROOTS].sort(), ['public', 'web'], '코드 통의 뿌리가 바뀌었다');
});

test('W2 ★★옛 스트림은 **베끼지 않고 그 자를 돌려서** 읽는다', () => {
  const a = oldStream();
  const b = oldStream();
  /* ★결정론 — 두 번 돌려 같은 수(그 자가 산출을 바이트 동일로 낸다). */
  assert.deepEqual(a.byVerdict, b.byVerdict, '두 번 돌리면 다른 수가 나온다');
  assert.equal(a.rows, b.rows);
  /* ★판정 넷이 **전부 값을 낸다** — 하나라도 0 이면 규칙표가 대상을 다 안 덮은 것이다. */
  for (const v of ['A', 'B', 'C', 'D']) assert.ok((a.byVerdict[v] || 0) > 0, `★판정 ${v} 가 0 — 규칙표가 얇다`);
  assert.equal(a.rows, a.inScope + (a.byVerdict.X || 0), '★대상 아님을 빼면 합이 안 맞는다');
  assert.ok(a.slots.length > 5, `가리킨 슬롯이 ${a.slots.length} 뿐이다`);
  for (const s of a.slots) assert.match(s, /^\{.+\}$/, `슬롯 꼴이 아니다 — ${s}`);
});

/* ★`0253` — 박아 둔 416·230 이 `{attract}` 5 → 4 에 낡았다 ⇒ 걸음 수는 **09장 선언**에서, 팩은 **디스크**에서 읽는다. */
const DECLARED_STEP = keysOf().filter((k) => k.startsWith('step.')).length;

test('W3 ★★2-b 는 **장이 정한다** — N + M 이 팩 키로 닫힌다', () => {
  const ss = screenSplit();
  assert.equal(ss.total, packKeys().length);
  assert.equal(ss.N + ss.M, ss.total, `★N(${ss.N}) + M(${ss.M}) 이 ${ss.total} 이 아니다 — 통이 샌다`);
  assert.ok(ss.N > 0 && ss.M > 0, '★한쪽이 0 — 갈라 센 뜻이 없다');
  /* ★「✅ 슬롯이 산다」고 적힌 화면이 **0 이 아니어야** 이 축이 선다. */
  assert.ok(ss.liveScreens.length >= 2, `★✅ 화면이 ${ss.liveScreens.length} — 이 축이 얇다`);
  /* ★리포트·타로는 §2-b 에 **행이 없다** — 0 으로 안 뭉개고 갈라 센 것을 든다. */
  assert.equal(ss.report, 38);   // ★36 → 38(09 §2-d 갈래 합 · `0364 §11`)
  assert.equal(ss.tarot, 150);
  assert.equal(ss.other, 0, `★분류 밖 키가 생겼다 — ${ss.other}`);
});

test('W4 ★★2-c 다투는 자리 — **슬롯 단위**로만 셌고 그 사실을 적었다', () => {
  const c = contention();
  assert.ok(c.keys > 0 && c.keys < DECLARED_STEP, `다투는 키가 ${c.keys} — 0 이거나 전부면 잣대가 공허하다`);
  assert.equal(c.keys + c.free, DECLARED_STEP, `★다투는 것 + 안 다투는 것이 걸음 선언 ${DECLARED_STEP} 이 아니다`);
  assert.ok(c.oldCells > 1000, `옛 셀이 ${c.oldCells} 뿐이다 — 이 수가 배선의 크기다`);
  /* ★★**걸음 표에 행이 없는 슬롯을 0 으로 뭉개지 않는다.** `{cardName}` 이 그 실물이고,
   *   그 슬롯을 가리킨 옛 셀은 **`tarot.*` 키와 다툰다**(다른 통) — ⛔빼 버리면 그 셀들이 사라진다. */
  /* ★★**`0246` 조건 1-a 가 하나를 더했다** — `d-report` 가 B(`{r_*}`)로 올라가자 `{r_*}` 도 걸음 표에 행이 없다.
   *   ⛔**결함이 아니라 셋째 통이다** — `{r_*}` 를 가리킨 옛 셀 795 는 걸음도 타로도 아니라 **`report.*` 36 과 다툰다**(09장 §2-d).
   *   ⇒ 목록을 넓힌 것이 아니라 **통을 이름으로 적은 것**이다. 여기에 또 늘면 **읽고 등재해라**. */
  assert.deepEqual(c.noStepRow, ['{cardName}', '{r_*}'],
    `★걸음 표에 행이 없는 슬롯이 바뀌었다 — ${c.noStepRow.join(' · ')}(읽고 등재해라)`);
  assert.equal(c.tarotKeys, 150, '타로 키가 150 이 아니다');
  /* ★36 → 38(09 §2-d 갈래 합 · `0364 §11`). */
  assert.equal(packKeys().filter((k) => k.startsWith('report.')).length, 38, '★`{r_*}` 가 다투는 리포트 통이 38 이 아니다');
  /* ★**칸 단위는 못 센다** — 그 사실이 등재에 있어야 한다(안 적으면 0 으로 읽힌다). */
  const cell = UNMEASURED.find((u) => u.id.includes('칸 단위'));
  assert.ok(cell, '★「칸 단위로 못 센다」가 등재에 없다');
  assert.ok(cell.next.length > 20, '★언제 세는지가 없다 — 그러면 영원히 안 센다');
});

test('W5 ★2-d·2-e — 목록만 냈고, **못 센 통을 적었다**', () => {
  assert.ok(CONTRACT_TODO.length >= 2 && CONTRACT_TODO.length <= 12, `항목이 ${CONTRACT_TODO.length}`);
  for (const t of CONTRACT_TODO) assert.ok(t.length > 20, `항목이 너무 짧다 — ${t}`);
  assert.ok(UNMEASURED.length > 0, '★못 센 통이 0 — 「전부 셌다」는 거의 언제나 거짓이다');
  for (const u of UNMEASURED) {
    assert.ok(u.why.length > 30, `왜 못 셌는지가 없다 — ${u.id}`);
    assert.ok(u.next.length > 10, `언제 세는지가 없다 — ${u.id}`);
  }
});

test('W6 ★★선언(406)과 팩(416)이 다르다 — **수가 아니라 이름으로** 갈라 센다', () => {
  const g = declaredGap();
  /* ★`0253` — 박아 둔 416 이 낡았다(걸음 −1). 드는 것은 **차이**다: 팩에만 = 표시 44 + ⓐ 36 = **80**(걸음 수와 무관 · 아래 꼬리가 든다). */
  assert.equal(g.pack, packKeys().length);
  assert.equal(g.pack - g.declared, 80, `★팩 − 선언이 80(표시 44 + ⓐ 36)이 아니다 — ${g.pack - g.declared}`);
  assert.notEqual(g.declared, g.pack, '★선언과 팩이 같아졌다 — 그러면 이 축을 내려라');
  /* ★★**수 차이(10)만 보면 「10 개가 더 있다」로 읽힌다** — 실제로는 **이름이 다르다**. */
  assert.ok(g.packOnly.length > 10, `팩에만 있는 키가 ${g.packOnly.length} — 수 차이보다 커야 「이름이 다르다」가 선다`);
  /* ★★**주장이 또 좁아졌다**(2026-09-15 · `0246` 조건 3-a) — 선언에서 **죽은 70 을 내렸다** ⇒ **선언에만 0**.
   *   남은 차이는 **팩에만**(표시 44 + ⓐ 36)이고 그것은 **다른 물음의 답**이다(선언 = 써야 하는 자리 · 팩 = 있는 키).
   *   ⇒ 항등과 세 길은 ★`0246-tarot-identity.test.mjs` 소유 · 이 시험은 **방향**만 든다. */
  assert.deepEqual(g.declaredOnly, [], `★선언에만 있는 키가 다시 생겼다 — ${g.declaredOnly.slice(0, 3).join(' · ')}`);
  assert.equal(g.packOnly.length - g.declaredOnly.length, g.pack - g.declared,
    '★두 방향의 차이가 수 차이와 안 맞는다');
  /* ★★**주장이 좁아졌다**(2026-09-15 · `0244` 조건 3-a) — 감독이 「선언 쪽 이름을 팩에 맞춘다」로 판정했고
   *   `keysOf()` 가 리포트 이름을 **팩에서 읽는다**. ⇒ ★**리포트 축은 이제 공허하다**(언제나 같다).
   *   ⛔**지우지 않는다**: 그 축은 **수**로 남는다(36 ↔ 36) — 그것이 원래 이 선언의 일이다.
   *   ★남은 **이름 축**은 `tarot` 하나다. */
  const pre = (ks) => ks.reduce((b, k) => { const p = k.split('.')[0]; b[p] = (b[p] || 0) + 1; return b; }, {});
  const packBy = pre(g.packOnly);
  assert.deepEqual(Object.keys(packBy).sort(), ['tarot'], '★타로 밖에서도 이름이 갈렸다 — 더 큰 일이다');
  /* ★팩에만 있는 타로 = **표시 + ⓐ 뿐**(뜻 자리가 끼면 선언이 뜻을 빠뜨린 것이다). */
  const tails = [...new Set(g.packOnly.map((k) => k.split('.').slice(2).join('.')))].sort();
  assert.deepEqual(tails, ['display.head', 'display.name', 'rev.core', 'up.core'], `★팩에만 있는 타로 꼬리가 표시·ⓐ 밖이다 — ${tails.join(' · ')}`);
  /* ★리포트 축이 **공허해진 것을 값으로 든다** — 이름은 같고 **수**가 36 으로 서 있다. */
  const declReport = new Set([...g.packOnly, ...g.declaredOnly].filter((k) => k.startsWith('report.')));
  assert.equal(declReport.size, 0, '★리포트 이름이 또 갈렸다 — 그러면 팩에서 안 읽고 있다');
  const rn = reportNames();
  assert.equal(rn.from, '팩', `★리포트 이름의 출처가 팩이 아니다 — ${rn.from}(그러면 위 0 이 다른 뜻이다)`);
  /* ★36 → 38(09 §2-d 갈래 합 · `0364 §11`) · ⚠️:93 의 「ⓐ 36」은 타로 `core` ⓐ(08장 항등)라 리포트 수가 아니다 — 그대로 80. */
  assert.equal(rn.keys.length, 38, '리포트 수가 38 이 아니다');
});
