import { afterCoupleCopy } from './0451-couple-copy-expectations.mjs';
/**
 * `0253` 조건 ① 의 잠금 — ★**키 공간이 움직이는 회차**: 걷은 것 · 앉은 것 · 그 밖 값 바이트 동일 · 이름 당김은 **수로**.
 * ★★디스크의 주인은 이제 이 자다(`0242-pack-patch` → `0253-pack-seat`).
 *
 * ★★**2026-09-22 `0288` — 이 자가 **두 번째 이사**를 쟀다.**
 *   `0253` 때는 `{attract}` 한 슬롯(5 → 4)이었고, `0286` 이 장에서 궁합 ① 끌림의
 *   `{signal}`·`{interp}` **열 줄**을 접었다 ⇒ 걷은 것 **5 → 15** · 키 **415 → 405** · 걸음 **229 → 219**.
 *   ⛔수를 지우지 않고 **옮겨 적는다** — 옛 수가 무엇이었는지 줄마다 남긴다(측정기와 대상을 가른다).
 * ★★**2026-09-29 `0317 §5 A` — 세 번째 이사는 **더하기**다**: 장이 uncertain null 칸 둘을 **행 끝에** 붙였다
 *   (`{interp}` 오늘 ② null · `{final}` open × null) ⇒ 키 **405 → 407** · 걸음 **219 → 221** · 앉은 키 **4 → 6**
 *   (출처 둘: `{attract}` = 발주 `0253` · 새 칸 = 발주 `0317` 「칸 · 새 글자」 표) · ⛔기존 키 번호 이동 0(이름 당김 **92** 그대로).
 * ★★**2026-10-01 `0332 §3` B3 — 네 번째 이사는 ⛔끌림만이 아니다**: 09장 §2 49행이 궁합 **②③④**
 *   (긴장·흐름·이해 — 끌림은 애초에 없었다) 의 `{signal}` 15 칸을 화면에서 내린다(「`{interp}` 가 같은
 *   밴드 갈래를 든다 · 빼도 잃는 층 0」 — 0329 §3 B6 층 표가 확인했다). ⇒ 걷은 것 **15 → 30**(누적) ·
 *   키 **407 → 392** · 걸음 **221 → 206**. `COUPLE_SIGNAL` 지도(`web/v2CoupleKeys.js`) 자체도 걷었다.
 *   `retiredRows()` 의 「지금 디스크 주소」는 이제 **핀 사슬**(`DISK_PINS` · 최신 → 과거)로 찾는다 —
 *   `0286` 핀 하나만 보면 이번에 막 떠난 자리(궁합 ②③④)를 ①이 아직 있던 **옛 좌표**로 잘못 읽는다.
 * ★★**2026-10-20 `0364 §11` — 다섯 번째는 다시 **더하기**다**: 09장 `{daeun}` 행 끝에 `currentReason = leap-unknown`
 *   한 칸(발주 `0364 §11-4` 「칸 · 새 글자」 · 앉은 키 `step.daeun.9`) + 리포트 새 키 둘(같은 절 「더할 키」 표) ⇒
 *   키 **392 → 395** · 걸음 **206 → 207** · 리포트 **36 → 38**(09장 §2-a :75 · `0364 §11-2`) · 앉은 키 **6 → 7** ·
 *   ⛔기존 키 번호 이동 0(이름 당김 **77** 그대로).
 */
/** 앉은 갈래를 출처로 가른다 — `{attract}`(발주 `0253`) · 행 끝 새 칸(발주 `0317`). */
const isAttract = (x) => x.slot === '{attract}';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { buildSeated, seatPlan, attractRows, declaredDrift, retiredRows, HAND_SEATED, DIR, newSeatRows, splitKeyAmendAddr, retiredNames } from './0253-pack-seat.mjs';
import { keyAmendRows, KEY_AMEND_ORDERS } from './0295-pack-amend.mjs';
import { CHAPTER09_BEFORE_0332 } from './0332-chapter-pin.mjs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { duplicatePairs } from './0242-pack-patch.mjs';
import { keysOf } from './0214-copy-budget.mjs';
import { material } from './0234-step-material.mjs';
import { markupIn } from './0222-order-copy.mjs';
import { CHAPTER09_BEFORE_0253 } from './0253-chapter-pin.mjs';
/* ★팩이 **서 있던** 판본 — 이 회차에 내려간 수를 **판본 차**로 다시 세는 데 쓴다(⛔절대수 0). */
import { CHAPTER09_BEFORE_0286 } from './0286-chapter-pin.mjs';

const OLD_T = material(400, CHAPTER09_BEFORE_0253).table;
const NEW_T = material(400).table;
const PLAN = seatPlan(OLD_T, NEW_T);
const R = buildSeated('full', attractRows(), PLAN);

test('Z1 ★걷은 키 **30**(누적) — 궁합 끌림 신호·해석 열(`0286`) + 궁합 ②③④ `{signal}`(`0332`) + 옛 `{attract}` 다섯(`0253`) · 글자는 옛 팩 그대로', () => {
  /* ★5 → 15(`0288`) → **30**(2026-10-01 `0332` — 궁합 ②③④ `{signal}` 15 칸이 또 걷혔다). */
  assert.deepEqual(R.removed.map((x) => x.oldN), [
    76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95,
    123, 124, 125, 126, 127, 186, 187, 188, 189, 190,
  ]);
  const bySlot = R.removed.reduce((m, x) => m.set(x.slot, (m.get(x.slot) || 0) + 1), new Map());
  /* ★`{signal}` 5 → **20**(`0332` — 궁합 ①(5·`0286`) + ②③④(15·`0332`)) · `{interp}` 는 끌림 5 그대로. */
  assert.deepEqual([...bySlot.entries()].sort(), [['{attract}', 5], ['{interp}', 5], ['{signal}', 20]]);
  /* ★걷히는 신호·해석 열은 **전부 「궁합」** 이어야 한다(끌림·긴장·흐름·이해 — 다른 면이 섞이면 이사가 잘못됐다). */
  for (const x of R.removed.filter((r) => r.slot !== '{attract}')) {
    assert.match(x.name, /궁합 (끌림|긴장|흐름|이해)/, `★궁합이 아닌 갈래가 걷힌다 — ${x.name}`);
  }
  /* ★`{interp}` 는 끌림만, `{signal}` 은 끌림+긴장+흐름+이해 전부 — 섞이면 이사가 잘못됐다. */
  for (const x of R.removed.filter((r) => r.slot === '{interp}')) {
    assert.match(x.name, /궁합 끌림/, `★interp 가 끌림 아닌 것을 걷는다(0332 는 signal 만 걷는다) — ${x.name}`);
  }
  for (const x of R.removed) assert.equal(x.text, R.before[x.key]);
  const onDisk = new Set(Object.values(JSON.parse(readFileSync(join(DIR, 'step.json'), 'utf8'))));
  for (const x of R.removed) assert.ok(!onDisk.has(x.text), `★걷은 글자가 디스크에 남았다 — 「${x.text}」`);
});

test('Z1-b ★★내린 글자를 **버리지 않았다** — 보존 파일이 열을 들고 주소를 둘 다 적는다(`0288 §1-ⓐ-2`)', () => {
  const rows = retiredRows(PLAN);
  /* ★수를 **손으로 박지 않는다** — 걷은 것과 **같아야** 하고(관계), 이 회차 몫은
     **판본 차**(팩이 서 있던 장 229 − 지금 장 219)로 다시 센다(⛔절대수 잠금 0). */
  assert.equal(rows.length, PLAN.removed.length, `★보존 줄이 ${rows.length} — 걷은 것과 수가 다르다`);
  const stepOf = (md) => keysOf(md ? { md } : undefined).filter((k) => k.startsWith('step.')).length;
  /* ★`0317` 이 장에 칸을 **더했다** — 판본 차에서 더한 만큼을 되돌려야 「`0286` 때 내려간 수」가 된다(⛔절대수 0). */
  const addedSince = R.seated.filter((x) => !isAttract(x)).length;
  const droppedNow = stepOf(CHAPTER09_BEFORE_0286) - stepOf() + addedSince;
  const thisRound = rows.filter((r) => r.디스크키);
  assert.equal(thisRound.length, droppedNow, '★이 회차에 디스크에서 내려간 수가 판본 차와 다르다');
  /* ★★**번호로 본 고아와 자리로 본 내려감은 다르다** — 번호로는 `85~94` 가 짝이 없었지만
     실제로 자리를 잃은 것은 `13~17`·`60~64` 다(85~94 의 글자는 다른 주소로 **살아서** 옮겨 갔다).
     ★★**주소가 핀마다 다시 쓰인다**(2026-10-01 `0332`) — `13~17`은 `0286` 핀(궁합 ① · 그때 디스크 주소)과
     `0332` 핀(궁합 ②③④ 긴장 · **지금** 디스크 주소)에서 **우연히 같은 번호**를 쓴다(다른 핀 · 다른 때 ·
     다른 글자 — `글자` 칸으로 가른다). ⇒ 25 줄: `0286` 몫 10(`13~17`·`60~64`) + `0332` 몫 15(`13~27`). */
  assert.deepEqual(thisRound.map((r) => r.디스크키.split('.').pop()), [
    '13', '14', '15', '16', '17',                               // 0286 핀 — 궁합 끌림 {signal}(5)
    '13', '14', '15', '16', '17',                               // 0332 핀 — 궁합 긴장 {signal}(5)
    '18', '19', '20', '21', '22',                               // 0332 핀 — 궁합 흐름 {signal}(5)
    '23', '24', '25', '26', '27',                               // 0332 핀 — 궁합 이해 {signal}(5)
    '60', '61', '62', '63', '64',                               // 0286 핀 — 궁합 끌림 {interp}(5)
  ]);
  for (const r of thisRound) assert.ok(r.글자 && r.글자.length > 5, `★보존된 글자가 비었다 — ${r.옛키}`);
  /* ⛔`{attract}` 옛 다섯은 **이 회차 것이 아니다**(`0253` 때 내려갔다) — 0 으로 뭉개지 않고 **나머지**로 든다. */
  assert.equal(rows.filter((r) => !r.디스크키).length, rows.length - thisRound.length);
  for (const r of rows.filter((x) => !x.디스크키)) assert.equal(r.슬롯, '{attract}', `★이 회차 밖 줄이 끌림이 아니다 — ${r.갈래}`);
});

test('Z2 ★앉은 키 **7** — `{attract}` 넷(발주 `0253` · #163~166) + 행 끝 새 칸 셋(발주 `0317` · #133 · #147 · 발주 `0364` · #207) · 발주 표 글자 그대로', () => {
  /* ★#186~189 → #176~179(`0288`) → #178~181(`0317`) → **#163~166**(2026-10-01 `0332` — 궁합 ②③④
     `{signal}` 15 칸이 걷히며 **표 자리**가 열다섯 칸 더 당겨졌다) — ⚠️키 이름은 식구 안 번호라 **안
     움직였다**(끌림 식구 .1~.4 그대로 · Z3 이름 당김 92 가 든다). */
  const rows = attractRows();
  const att = R.seated.filter(isAttract);
  assert.deepEqual(att.map((x) => x.newN), [163, 164, 165, 166]);
  assert.deepEqual(att.map((x) => x.text), rows.map((r) => r.text));
  assert.deepEqual(att.map((x) => x.label), rows.map((r) => r.label));
  /* ★새 칸 — 글자는 발주 `0317 §4-1` 표에서 파싱한 것 그대로 · 키는 그 행의 **마지막 번호**.
     ★148·162 → **133·147**(2026-10-01 `0332` — 같은 열다섯 칸). */
  const fresh = R.seated.filter((x) => !isAttract(x));
  const src = newSeatRows();
  assert.equal(fresh.length, src.length, '★새 칸 수가 발주 표 줄 수와 다르다');
  /* ★+207 · `step.daeun.9`(2026-10-20 `0364 §11-4` — `{daeun}` 행 끝 · 09장 §2 표 마지막 행이라 표 자리도 끝 207 = 걸음 예산(09장 :75)). */
  assert.deepEqual(fresh.map((x) => x.newN), [133, 147, 207]);
  assert.deepEqual(fresh.map((x) => x.key), ['step.signal-interp.70', 'step.final.14', 'step.daeun.9']);
  assert.deepEqual(fresh.map((x) => x.order), ['0317', '0317', '0364']);
  /* ★`0364 §11-4` — `0234-step-material` 명시 예외 1 이 그 갈래를 `{daeun}` 행 **끝**에 낸다(기존 여덟 차례 그대로). */
  const daeunRows = NEW_T.filter((r) => r.slot === '{daeun}').map((r) => r.name);
  assert.equal(daeunRows.length, 9, `★{daeun} 갈래가 9 가 아니다(09장 §2) — ${daeunRows.length}`);
  assert.equal(daeunRows[daeunRows.length - 1], 'currentReason = leap-unknown', `★명시 예외가 행 끝이 아니다 — ${daeunRows.join(' · ')}`);
  for (const x of fresh) {
    const hit = src.filter((r) => r.name === x.name || r.name === x.slot + ' · ' + x.name);
    assert.equal(hit.length, 1, '★새 칸 글자의 출처가 하나가 아니다 — ' + x.name);
    assert.equal(x.text, hit[0].text);
  }
});

test('Z3 ★★항등 **395 = 395 + 0** · 걸음 예산 **207** 는 지금 장이 다시 센다 · 그 밖 값 **186 − 0319 이후 새 자리** 바이트 동일 · 이름 당김 **77**', () => {
  /* ★415 → **405** · 229 → **219** · 411 → **401** · 20 → **92**(`0288` · 09장 §2 72행이 적은 수와 같다). */
  /* ★★**405 → 407** · **219 → 221**(2026-09-29 · `0317 §5 A` — 새 칸 둘 · 09장 §2 72행이 적은 수와 같다). */
  /* ★★**407 → 392** · **221 → 206**(2026-10-01 `0332 §3` B3 — 궁합 ②③④ `{signal}` 15 칸 내림 · 09장
     §2 74행이 적은 수와 같다). */
  /* ★★**392 → 395** · **206 → 207**(2026-10-20 · 09장 §2-a :75 「키 자리 = 207 + 38 + 150 = 395」 · `0364 §11-2`). */
  assert.equal(R.keys, 395);
  assert.equal(R.filled, 395);
  assert.equal(R.empty, 0);
  assert.equal(R.stepBudget, keysOf().filter((k) => k.startsWith('step.')).length);
  assert.equal(R.stepBudget, 207);
  /* ★★**401 → 332**(2026-09-24 · `0301 §3` 쉬운 말 교체) — 키 표가 **69 자리**의 글자를 갈았다.
     ⛔수를 그냥 내리지 않는다 — **항등으로** 든다: 바이트 동일 + 앉은 것 + **키 표로 갈린 것** = 키.
     그래야 다음에 한쪽만 움직이면 **여기가 운다**. */
  /* ★★**332 → 266**(2026-09-26 · `0303 §3`) — 키 표가 `step.json` **밖**으로 나가 리포트 9 · 타로 15 를
     더 갈았다. 앞 판의 「그 밖 파일은 통째로 바이트 동일」이 **거짓**이 됐다(움직인 자리를 안 움직였다고 셌다).
     ⛔수를 그냥 내리지 않는다 — **항등으로** 든다. ★그리고 앉은 자리 하나가 **키 표에도 있다**
     (`{attract}` 첫 갈래) ⇒ 항등에서 **한 번만** 센다(안 빼면 합이 1 크다 · 그 1 이 미아가 된다). */
  /* ★★**266 → 253**(2026-09-28 · `0309 §2-3`) — 새 표 꼴(`키 · 지금 · 바꿀 글자`)로 리포트 **13** 자리가
     더 갈렸다. 항등은 아래 줄이 그대로 문다(키 표 줄 수가 같이 늘어야 닫힌다). */
  /* ★★**253 → 247**(2026-09-28 · `0313 §4`) — 키 표가 10 줄을 더 갈았다(step 9 · report 1). 그중 셋은
     앞 표가 이미 간 자리다(`step.invite-instrument.8`·`step.q_pend-q_crystal-q_almanac.3` ← `0301` ·
     `report.r_precision.gender` ← `0303`·`0309`) ⇒ 걸음 쪽에서 새로 빠지는 자리 **7**.
     ★그리고 옛 253 은 **줄**로 뺐다 — `report.r_precision.gender` 를 두 번(0303·0309) 빼서 1 작았고,
     항등도 줄로 더해 그 1 이 상쇄돼 **초록이었다**(`0313` 이 걸음 쪽에 겹침을 만들자 407 ≠ 405 로 드러났다).
     ⇒ 빼기·항등을 **자리(파일·키)** 로 고쳤다: 253 −7 +1 = **247**. 겹침(줄 − 자리) = **4**(gender 2 · 걸음 2). */
  /* ★★**247 → 243**(2026-09-29 · `0315 §4`) — 키 표가 걸음 6 줄을 더 갈았다. 그중 둘(`step.revealed.4`·`.5`)은
     `0301` 이 이미 간 자리다 ⇒ 새로 빠지는 자리 **4** · 겹침(줄 − 자리) 4 → **6**. */
  /* ★★**243 → 238**(2026-09-29 · `0315 §12-1`) — 키 표가 tarot 6 줄을 더 갈았다. 그중 하나(`tarot.high_priestess.rev.core`)는
     `0303` 이 이미 간 자리다 ⇒ 새로 빠지는 자리 **5** · 겹침(줄 − 자리) 6 → **7**. */
  /* ★★**238 → 199**(2026-09-29 · `0317 §4-2`·`§4-3`) — 키 표가 41 줄(step 4 · tarot 37)을 더 갈았다. 그중 둘
     (`step.signal-interp.54` ← `0315` · `tarot.justice.up.core` ← 앞 표)은 이미 간 자리다 ⇒ 새로 빠지는 자리 **39** ·
     겹침(줄 − 자리) 7 → **9**. ⚠️`0317 §6 4` 의 새 칸 둘은 **앉은 것**(Z2)이라 이 수에 안 든다. */
  /* ★★**199 → 196**(2026-09-29 · `0319 §4`) — 키 표가 6 줄(step 2 · tarot 4)을 더 갈았다. 그중 셋은 이미 간 자리다
     (`step.signal-interp.54` ← `0315`·`0317` · `tarot.devil.up.love` ← `0303` · `step.signal0.8` ← `0301`) ⇒ 새로 빠지는 자리 **3**
     (`tarot.lovers.up.self` · `tarot.lovers.display.head` · `tarot.world.up.work`) · 겹침(줄 − 자리) 9 → **12**. */
  /* ★★**196 → 186** · 겹침 12 → **17**(2026-10-01 `0332 §3` B3) — 키 표(`0301`~`0319`)는 **지금
     (= `0332` 직전) 주소**로 적혀 있는데 그 주소가 이사로 움직였다 ⇒ `0253-pack-seat.mjs
     translateKeyAmendAddr()` 가 핀(`0332-chapter-pin`)의 **이름**으로 다시 찾아 옮긴다(자리로 짝짓는다 ·
     번호로 짝짓지 않는다 — `0288` 규율 그대로). ⛔이 둘(196→186·12→17)은 **자가 센 값**이다 — 다음 이사가
     또 이 수를 흔들면 그때 다시 재고, **왜**는 `R.keyAmended`/`R.keyPlaces` 원자료를 펴서 본다(여기서
     추정하지 않는다). 항등(아래)이 닫히면 둘의 **합**은 맞는 것이다. */
  /* ★★**186 은 `0319` 까지의 표 기준이다 — 그 뒤 발주(`0342 §4`)가 새로 간 자리만큼 관계로 줄인다**(2026-10-09 · `0342` C1).
     `0342` 가 `step.…understand-story.17` 한 셀을 키 표로 갈자 그 밖 값이 186 → 185 로 움직였다(그 자리는 이전
     표들이 안 간 자리다). ⛔185 로 숫자만 고치지 않는다 — 다음 키 표 발주마다 또 운다. 대신 **`0319` 이후 발주 행이
     새로 가른 자리(파일·키) 수**를 같은 원자료(`R.keyAmended`)에서 세어 186 에서 뺀다(항등 `same + 앉은 것 + 키 표 = 키`
     가 아래서 따로 닫는다 — 이 줄은 그 항등의 한 변을 **독립으로** 못 박는 줄이다). */
  const FROZEN_ORDERS = ['0301', '0303', '0309', '0313', '0315', '0317', '0319'];
  const placeOfRow = (a) => `${a.file}|${a.key}`;
  const oldPlaces = new Set(R.keyAmended.filter((a) => FROZEN_ORDERS.includes(a.order)).map(placeOfRow));
  const newPlaces = new Set(R.keyAmended.filter((a) => !FROZEN_ORDERS.includes(a.order)).map(placeOfRow).filter((p) => !oldPlaces.has(p) && !R.seated.some((a) => p === `step.json|${a.key}`)));
  assert.ok(newPlaces.size >= 1, '★0319 이후 발주가 새로 간 자리가 0 — 이 관계 줄이 공허하다');
  assert.equal(R.same, 186 - newPlaces.size, `★그 밖 바이트 동일이 186 − (0319 이후 새 자리 ${newPlaces.size}) 가 아니다 — ${R.same}`);
  /* ★★**17 → 12**(2026-10-01 · `0332 §3` B3 qa) — 17 중 5 는 **거짓 겹침**이었다: `0303` 의 「궁합 흐름 {signal}」
     다섯 줄이 이름이 지금 장에 없는데도 옛 키(`step.signal-interp.18~22`)로 통과해 **보드 렌즈 2 {signal}** 자리를
     먼저 덮었고, 그 자리를 진짜 줄(옛 `33~37` → 지금 `18~22`)이 다시 덮었다(최종 값이 맞은 것은 줄 차례 덕).
     번역기가 그 다섯을 **버리고 센다**(`R.keyDropped` · Z7) ⇒ 겹침 12 · 자리(`keyPlaces`)는 그대로(같은 다섯 자리였다). */
  /* ★**12 → 16**(`0449 §3` · 총괄 12/01 승인) — `step.final.5`~`.8` 네 셀을 다시 갈았고 넷 다 `0301` 이 간 자리다(겹침 +4). */
  // W1: 16 + 78 = 94. W2 +82, W3 +91 =267. W8 끌림 4셀 재정정으로 271. 기존 267을 따로 복원한다.
  const w8 = R.keyAmended.filter(a=>a.order==='0451-w8');
  assert.deepEqual(w8.map(a=>a.key), [1,2,3,4].map(n=>'step.attract-tension-flow_couple-understand-story.'+n));
  for(const a of w8)assert.ok(R.keyAmended.some(old=>old.order!=='0451-w8'&&old.file===a.file&&old.key===a.key));
  // 0478(11-3m): 리포트·걸음 8줄. 일곱은 앞 표(0301·0303·0309)가 이미 간 자리, report.r_pin.1 하나가 새 자리다(겹침 +7).
  const m = R.keyAmended.filter(a=>a.order==='0478');
  assert.equal(m.length, 8);
  const before478 = m.filter(a=>R.keyAmended.some(old=>old.order!=='0478'&&old.file===a.file&&old.key===a.key));
  assert.deepEqual(m.filter(a=>!before478.includes(a)).map(a=>a.key), ['report.r_pin.1']);
  assert.equal(R.keyAmended.length - R.keyPlaces - w8.length - before478.length, 267, 'W8 이전 겹침 사슬 보존');
  assert.equal(R.keyAmended.length - R.keyPlaces, 278, `★키 표 사슬 겹침(같은 자리 두 번 이상 갈음)이 278 이 아니다 — ${R.keyAmended.length - R.keyPlaces}`);
  assert.ok(R.keyAmended.length > 0, '★키 표로 갈린 자리가 0 — 그러면 아래 항등이 옛 꼴로 돌아간 것이다');
  assert.ok(R.handAmended.length > 0, '★손 팩으로 내려간 정정이 0 — 그 통이 공허하다');
  assert.equal(R.seatedAmended, 6, `★앉은 자리 가운데 키 표가 덮은 것이 6 이 아니다 — ${R.seatedAmended}`);
  /* ★★더한 키(`0364 §11-4` 「더할 키」 표)는 옛 값이 없다 — 항등의 넷째 변(키 표가 덮은 것은 키 표 쪽에서 한 번만). */
  assert.deepEqual(R.keyAdded.map((a) => a.key), ['report.r_calendar.3', 'report.r_judgment.leap'], '★더한 키가 0364 §11-4 표와 다르다');
  assert.equal(R.keyAddedFresh, R.keyAdded.length, '★더한 키를 키 표가 덮었다 — 이 회차엔 없어야 한다');
  assert.equal(R.same + (R.seated.length - R.seatedAmended) + R.keyPlaces + R.keyAddedFresh, R.keys,
    '★바이트 동일 + 앉은 것(겹친 것 빼고) + 키 표로 갈린 것 + 더한 키가 키와 안 닫힌다');
  /* ★**손 팩 줄은 디스크가 답이다** — 이 뼈대가 안 쓰니 **표 글자와 같은지**를 여기서 문다
     (상수 ⑩ — 잠그려는 것 **밖**의 글자, 즉 발주 표와 디스크를 맞댄다). */
  for (const a of R.handAmended) {
    const onDisk = JSON.parse(readFileSync(join(DIR, a.file), 'utf8'));
    assert.equal(onDisk[a.key], afterCoupleCopy(a.key, a.text), `★손 팩이 표 글자와 다르다 — ${a.file} ${a.key}`);
  }
  /* ★92 → **77**(2026-10-01 `0332 §3` B3) — 궁합 ②③④ 15 칸이 걷히며 그 뒤 자리가 당겨지는 **폭**(5 →
     20·25)은 늘었지만 걷힌 자리만큼 **당겨지는 키 수 자체**는 줄었다(이름이 **이미 제자리**가 된 끝쪽 칸들이
     있다 — 걷히는 범위 바로 다음 칸들은 당김 폭이 달라질 뿐 당김 자체는 여전하다. 자가 다시 센 수가 77). */
  assert.equal(R.renamed.length, 77, `★이름이 당겨진 키가 77 이 아니다 — ${R.renamed.length}`);
  /* ★★**당김은 식구 안에서만 · 늘 앞으로** — 식구를 넘어가면 그건 이사가 아니라 **뒤섞임**이다.
     ⇒ 식구별 당김 폭을 **수로** 든다(앞 판의 「한 칸」은 `0253` 한 판의 사실이었다). */
  const byFamily = new Map();
  for (const x of R.renamed) {
    const family = x.from.split('.').slice(0, 2).join('.');
    assert.equal(x.to.split('.').slice(0, 2).join('.'), family, `★식구를 넘어 옮겨 갔다 — ${x.from} → ${x.to}`);
    const delta = Number(x.from.split('.').pop()) - Number(x.to.split('.').pop());
    assert.ok(delta > 0, `★뒤로 밀렸다 — ${x.from} → ${x.to}`);
    const at = byFamily.get(family) || new Map();
    at.set(delta, (at.get(delta) || 0) + 1);
    byFamily.set(family, at);
  }
  /* ★★[5,42]·[10,30] → **[20,27]·[25,30]**(2026-10-01 `0332 §3` B3) — 궁합 ②③④ `{signal}` 15 칸이
     또 걷히며(0286 의 10 + 0332 의 15 = 누적 25) 당김 폭이 **더 벌어졌다**: `{signal}` 쪽(오직 한 번
     걷힌 범위 뒤)은 20 칸 당겨지는 자리 27 개 · `{interp}` 쪽(끌림·②③④ **둘 다** 지나는 뒤쪽 자리)은
     25 칸 당겨지는 자리 30 개(자가 다시 센 수 — 다음 이사가 또 흔들면 여기서 운다). */
  assert.deepEqual([...byFamily].map(([f, at]) => [f, [...at.entries()].sort((a, b) => a[0] - b[0])]), [
    ['step.signal-interp', [[20, 27], [25, 30]]],
    /* 끌림 식구 — `0253` 이 다섯을 넷으로 바꾼 그 한 칸(20 자리) — `0332` 는 이 식구를 안 건드렸다. */
    ['step.attract-tension-flow_couple-understand-story', [[1, 20]]],
  ]);
});

test('Z4 ★서식 0 · 앉힌 뒤 A 0 · 숫자 0 · 두 마디(`{attract}`) · 395 안 같은 글자 0(뮤테이션으로 문다)', () => {
  assert.deepEqual(markupIn(R.step), []);
  assert.deepEqual(R.aAfter, []);
  for (const x of R.seated) {
    /* ★★「숫자 0」도 「두 마디」와 **같은 줄**의 규칙이다 — 발주 `0253` §1-ⓑ 끌림 표(:42 「⛔숫자 0 · 서술 종결 · … · 두 마디」).
       행 끝 새 칸(`0317` · `0364`)은 감독 글자라 그 규칙 밖이다 — `0364 §11-4` 「윤달 생일인지 몰라서 10년 운을…」은
       `0360 §11-4` 글자 그대로이고 같은 식구 `step.daeun.6`·`.7`·`.8` 도 「10년」을 든다(2026-10-20 · 좁힘 = 끌림만).
       새 칸 글자는 Z2 가 발주 표와 바이트로 문다. */
    if (isAttract(x)) assert.ok(!/[0-9０-９]/.test(x.text), `★숫자가 들어갔다 — ${x.text}`);
    /* ★「두 마디」는 발주 `0253` 끌림 표의 규칙이다 — `0317` 새 칸은 감독 글자(한 마디일 수 있다)라 그 규칙 밖. */
    if (isAttract(x)) assert.equal(x.text.split(/(?<=[.?!])\s+/).length, 2, `★두 마디가 아니다 — ${x.text}`);
  }
  const d = duplicatePairs(R);
  assert.equal(d.scanned, 395);   // ★392 → 395(`0364 §11` · 09장 :75)
  assert.deepEqual(d.pairs, []);
  const faked = { ...R, files: R.files.map((f) => {
    if (f.path !== 'step.json') return f;
    const o = JSON.parse(f.body);
    const ks = Object.keys(o);
    o[ks[1]] = o[ks[0]];
    return { ...f, body: JSON.stringify(o) };
  }) };
  assert.equal(duplicatePairs(faked).pairs.length, 1, '★같게 만들었는데 안 걸린다');
});

test('Z5 ★★이름으로 잇는다 — 갈래가 새 표에서 사라지면 **던진다**(폴백 0)', () => {
  assert.equal(PLAN.moved.length, 200);        // ★225 → 215(`0288`) → 200(`0332` — 궁합 ②③④ {signal} 15 걷힘)
  /* ★이름만 바꾼 판 — 걷기 1 · 앉기 1 이라 **수는 안 움직인다** ⇒ 선언 대조로는 안 잡힌다.
     그 자리를 **앉히는 쪽 잣대**(글자의 출처가 없다)가 문다. ⇒ 두 잣대가 서로를 메운다. */
  const broken = NEW_T.map((r) => (r.name === '{tension} · good' ? { ...r, name: '{tension} · 딴이름' } : r));
  assert.throws(() => seatPlan(OLD_T, broken), /앉힐 글자의 출처가 없다/);
  const doubled = NEW_T.map((r) => (r.name === '{tension} · smooth' ? { ...r, name: '{tension} · good' } : r));
  assert.throws(() => seatPlan(OLD_T, doubled), /두 번/);
  /* ★`0317` — 행 끝 새 칸도 **출처가 있어야** 선다(발주 표를 빼면 운다) · 표에 있는데 장에 안 선 줄도 운다(썩은 줄 0). */
  assert.throws(() => seatPlan(OLD_T, NEW_T, []), /앉힐 글자의 출처가 없다/);
  assert.throws(() => seatPlan(OLD_T, NEW_T, [...newSeatRows(), { name: '{final} · 없는 칸', text: '가', order: 'x', line: 0 }]), /장에 안 섰다/);
});

test('Z5-b ★★거부 규칙은 **장이 선언한 수**와 댄다 — 슬롯 이름을 박지 않는다(`0288 §1-ⓐ-3`)', () => {
  /* ★앞 판은 `{attract}` 를 **글자로 박아** 뒀다 ⇒ `0286` 이 다른 슬롯을 줄이자 **옳은 이사를 거부**했다.
     ⇒ 이제 칸마다 「선언이 줄어든 만큼 행이 줄었나」를 묻는다 — **두 문법이 서로를 확인한다**. */
  const drift = declaredDrift(OLD_T, NEW_T);
  const moving = drift.filter((d) => d.declDelta || d.rowDelta);
  /* ★`0317` — 신호·해석 10 → 9(열 내리고 null 한 칸 더함) · `{final}` **−1**(행 끝 null 칸 · 음수 = 늘었다).
     ★`0332` — 신호·해석 9 → **24**(궁합 ②③④ `{signal}` 15 칸이 더 걷혔다 · 9 + 15 = 24). */
  assert.deepEqual(moving.map((d) => [d.cell, d.declDelta, d.rowDelta]), [
    ['signal+interp', 24, 24],
    ['final', -1, -1],
    ['attract+tension+flow_couple+understand+story', 1, 1],
    /* ★`0364 §11` — `{daeun}` 8 → 9(`currentReason` 3 → 4 · leap-unknown · 행 끝 한 칸 · 음수 = 늘었다 · 09장 §2 `{daeun}` 행). */
    ['daeun', -1, -1],
  ], '★움직인 칸이 장의 선언과 다르다');
  for (const d of drift) assert.equal(d.rowDelta, d.declDelta, `★${d.cell}: 행과 선언이 갈렸다`);
  /* ★뮤테이션 — **선언은 그대로 두고 행만** 하나 지우면 **운다**(자가 공허하지 않다). */
  const oneLess = NEW_T.filter((r) => r.name !== '{q1} · today');
  assert.throws(() => seatPlan(OLD_T, oneLess), /장이 선언하지 않은/,
    '★행만 줄였는데 안 운다 — 거부 규칙이 죽었다');
});

test('Z6 ★결정론 + **디스크가 이 자의 산출이다**(소유권이 `0242` 에서 넘어왔다) · 뼈대 밖 파일은 **등재된 둘뿐**', () => {
  const again = buildSeated('full', attractRows(), PLAN);
  assert.equal(again.files.map((f) => f.body).join(' '), R.files.map((f) => f.body).join(' '), '두 번 만들면 다른 바이트가 나온다');
  for (const f of R.files) assert.equal(readFileSync(join(DIR, f.path), 'utf8'), f.body, `디스크가 생성물과 다르다: ${f.path}`);
  /* ★★**손으로 앉힌 팩 둘은 이 자가 안 만들고 ⛔안 지운다**(`0288` · `HAND_SEATED`) — 셋째가 생기면 운다. */
  const extra = readdirSync(DIR).filter((p) => !R.files.some((f) => f.path === p));
  assert.deepEqual(extra.sort(), HAND_SEATED.map((h) => h.file).sort(), '★등재에도 뼈대에도 없는 파일이 디스크에 있다');
  for (const h of HAND_SEATED) assert.ok(h.why.length > 20, `★등재에 사유가 없다 — ${h.file}`);
});

/* ── 0332 §3 B3 qa — 번역기 · 보존 글자 잠금 ──────────────────────────────── */
const ROOT = join(DIR, '..', '..', '..');
/** 키 → 재료표 이름(공간 하나). 번역기를 안 부르고 **다시 잰다**(구현을 베끼지 않는다). */
const nameAt = (md) => {
  const keys = keysOf(md ? { md } : undefined).filter((k) => k.startsWith('step.'));
  const table = material(400, md).table;
  assert.equal(table.length, keys.length, '재료표와 키 수가 다르다');
  return new Map(keys.map((k, i) => [k, table[i].name]));
};

test('Z7 ★★번역기는 이름이 지금 장에 없는 줄을 **버리고 센다** — 옛 키로 통과 0 · 차례를 바꿔도 같다 · 모르면 던진다(`0332 §3` B3 qa · M2g)', () => {
  const rows = keyAmendRows().map((r) => ({ ...r, src: r.key }));
  const retired = retiredNames(PLAN);
  const { kept, dropped } = splitKeyAmendAddr(rows, CHAPTER09_BEFORE_0332, retired);
  /* ★버린 줄 = 이름이 지금 장에 없고 장이 내린 갈래인 줄 — 손 목록이 아니라 **다시 잰 이름**으로 대조한다. */
  const pre = nameAt(CHAPTER09_BEFORE_0332);
  const cur = nameAt();
  const curNames = new Set(cur.values());
  const wantDropped = rows.filter((r) => !['0451-today', '0451-couple', '0451-w3'].includes(r.order) && pre.has(r.key) && !curNames.has(pre.get(r.key)));
  assert.ok(wantDropped.length > 0, '★지금 장에 없는 이름의 키 표 줄이 0 — 이 시험이 공허하다(대조군 사라짐)');
  assert.deepEqual(dropped.map((d) => d.src), wantDropped.map((r) => r.key), '★버린 줄이 다시 잰 것과 다르다');
  for (const d of dropped) assert.ok(retired.has(d.name), `★버린 줄이 장이 내린 갈래가 아니다 — ${d.name}`);
  assert.equal(kept.length + dropped.length, rows.length, '★들어간 줄 = 남긴 줄 + 버린 줄 이 안 닫힌다');
  /* ★★남긴 걸음 줄은 **옛 이름 == 새 자리 이름** — 옛 키로 통과하면(앞 판) 여기서 운다. */
  const bad = kept.filter((r) => r.src.startsWith('step.') && cur.get(r.key) !== (['0451-today', '0451-couple', '0451-w3'].includes(r.order) ? cur : pre).get(r.src))
    .map((r) => `${r.order} ${r.src} 「${pre.get(r.src)}」 → ${r.key} 「${cur.get(r.key)}」`);
  assert.deepEqual(bad, [], '★남긴 줄이 다른 이름의 자리로 갔다');
  /* ★생성기가 같은 다섯을 버렸고 README·반환값에 센다(Z6 이 디스크 README 를 문다). */
  assert.deepEqual(R.keyDropped.map((d) => d.key), wantDropped.map((r) => r.key));
  /* ★M2g — 차례를 뒤집어도 남긴 줄·버린 줄의 **집합**이 같다(차례에 기대는 값이 없다). */
  const flip = splitKeyAmendAddr([...rows].reverse(), CHAPTER09_BEFORE_0332, retired);
  const asSet = (xs) => xs.map((x) => JSON.stringify([x.order, x.src, x.key, x.text])).sort();
  assert.deepEqual(asSet(flip.kept), asSet(kept), '★차례를 뒤집자 남긴 줄이 달라졌다');
  assert.deepEqual(asSet(flip.dropped), asSet(dropped), '★차례를 뒤집자 버린 줄이 달라졌다');
  /* ★모르면 던진다 — 내린 갈래 목록이 비면(= 그 이름을 아무도 모른다) 통과시키지 않는다 · 핀에 없는 걸음 키도. */
  assert.throws(() => splitKeyAmendAddr(rows, CHAPTER09_BEFORE_0332, new Set()), /내린 갈래에도 없다/);
  assert.throws(() => splitKeyAmendAddr([{ key: 'step.없는-식구.1', order: 'x' }], CHAPTER09_BEFORE_0332, retired), /핀\(0332\) 공간에 없다/);
});

/**
 * Z8 — ★★보존 글자는 **내려가기 직전 팩 글자와 바이트 같다**(`0332 §3` B3 qa · M2c — 앞 판은 아무도 안 물었다).
 * ★대조군 = 고정 입력 `fixtures/0288-retired-at-retirement.json`(`git show <rev>:content/ko/_v2/step.json` 사본 ·
 *   해시를 박는다) · git 이 있으면 **커밋 블롭과 다시 댄다**(없으면 그 사실을 적고 건너뛴다 — 해시가 든다).
 * ⚠️안 보는 것: 글자가 **좋은가** · `vi` · 보존 파일의 `_` 머리 설명문.
 */
const RETIRED_FIXTURE = new URL('./fixtures/0288-retired-at-retirement.json', import.meta.url);
const RETIRED_FIXTURE_SHA256 = '79de5fcaf8e0962b5ca80adde523fd4aa18b2fb9de6a012fcec70465f70b2cbc';
const FROZEN = JSON.parse(readFileSync(RETIRED_FIXTURE, 'utf8'));

test('Z8 ★고정 입력은 박은 해시 그대로 · 줄마다 내린 회차가 있다(`0253` 5 · `0288` 10 · `0332` 15)', () => {
  assert.equal(createHash('sha256').update(readFileSync(RETIRED_FIXTURE)).digest('hex'), RETIRED_FIXTURE_SHA256, '★고정 입력이 흔들렸다');
  assert.equal(FROZEN.행.length, PLAN.removed.length, '★고정 입력 줄 수 ≠ 걷은 갈래 수');
  const by = FROZEN.행.reduce((m, r) => m.set(r.내린회차, (m.get(r.내린회차) || 0) + 1), new Map());
  assert.deepEqual([...by].sort(), [['0253', 5], ['0288', 10], ['0332', 15]]);
  assert.equal(new Set(FROZEN.행.map((r) => r.갈래)).size, FROZEN.행.length, '★같은 갈래가 두 번');
});

test('Z8-git ★git 이 있으면 고정 입력 == 커밋 블롭의 글자(30/30) — 없으면 그 사실을 적고 넘어간다', (t) => {
  const packs = {};
  for (const rev of new Set(FROZEN.행.map((r) => r.rev))) {
    try {
      packs[rev] = JSON.parse(execFileSync('git', ['show', `${rev}:${FROZEN.path}`], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
    } catch {
      t.skip(`git 에 ${rev} 가 없다(얕은 체크아웃) — 해시(Z8)만 든다`);
      return;
    }
  }
  const bad = FROZEN.행.filter((r) => packs[r.rev][r.key] !== r.글자).map((r) => `${r.rev}:${r.key} ${r.갈래}`);
  assert.deepEqual(bad, [], '★고정 입력이 커밋 블롭과 다르다');
  t.diagnostic(`git 대조 ${FROZEN.행.length - bad.length}/${FROZEN.행.length}`);
});

test('Z8-b ★★생성기(`retiredRows`)와 디스크 보존 파일의 글자가 고정 입력과 바이트 같다(30/30 · M2c 가 운다)', () => {
  const want = new Map(FROZEN.행.map((r) => [r.갈래, r.글자]));
  const check = (rows, where) => {
    assert.equal(rows.length, want.size, `${where}: 줄 수 ${rows.length} ≠ ${want.size}`);
    const bad = rows.filter((r) => want.get(r.갈래) !== r.글자).map((r) => `${r.갈래}: 「${r.글자}」 ≠ 「${want.get(r.갈래)}」`);
    assert.deepEqual(bad, [], `★${where} 보존 글자가 내려가기 직전 팩과 다르다`);
  };
  check(retiredRows(PLAN), '생성기');
  check(JSON.parse(readFileSync(join(ROOT, '.Lumi_doc', 'retired', '0288-step-keys.json'), 'utf8')).행, '디스크');
});

test('R1 ★README 의 발주 열거는 `KEY_AMEND_ORDERS` 에서 나온다 — 키 표 발주가 하나 늘면 열거도 는다(0344 §3 R1)', () => {
  const orders = [...KEY_AMEND_ORDERS];
  const line = (body) => body.split('\n').find((l) => l.includes('가운데를 안 건너뛴다'));
  const gen = buildSeated().files.find((f) => f.path === 'README.md').body;
  const disk = readFileSync(join(DIR, 'README.md'), 'utf8');
  for (const [where, body] of [['생성기', gen], ['디스크', disk]]) {
    const l = line(body);
    assert.ok(l, `${where}: 열거 줄이 없다`);
    const missing = orders.filter((o) => !l.includes(o));
    assert.deepEqual(missing, [], `★${where} README 열거에 없는 키 표 발주: ${missing.join(' ')}`);
  }
  assert.ok(orders.includes('0342'), '0342 가 키 표 발주에 있어야 한다');
});
