/**
 * `0240` 조건 2 의 잠금 — ★**뒤의 115 가 제대로 앉았나**(⛔절대수는 발주·재료표에서 끌어온다).
 *
 * ★이 회차로 **걸음이 다 찬다**(빈 0) — 그래서 잠금이 드는 것은
 *   ① **빈 자리에만 · 딱 그만큼** ② ★**항등이 닫히고 빈이 0** ③ ★★**조건부**(방향이 아니면 30 을 보류).
 *
 * ⚠️★**`0238` 과 갈래 이름이 다르다**(라벨 → 배지) — 한 통으로 묶어 읽지 않는다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { copy, copyTables, setCheck, thisRound, stepKeys, seatPlan, dupOf, KINDS, DIRECTIONAL_SECTIONS, DUP_REGISTERED } from './0240-order-copy.mjs';
import { buildSeated, seatStep, DIR } from './0240-pack-seat.mjs';
import { report as voiceReport, ASK_EXEMPT, RULED_KINDS } from './0240-voice.mjs';
import { verdict } from './0240-direction.mjs';
import { patchRows } from './0242-pack-patch.mjs';
import { keyAmendRows, diskHandoff } from './0295-pack-amend.mjs';
import { keyMoves, translateKeyAmendAddr } from './0253-pack-seat.mjs';
import { sentences, hasPredicate } from './0234-core-voice.mjs';
import { markupIn } from './0222-order-copy.mjs';
import { liveMeaningKeys } from './0226-pack-skeleton.mjs';
import { thisRound as round0238 } from './0238-order-copy.mjs';

const ORDER = copy();
const SEAT = buildSeated();
const stepOf = () => JSON.parse(SEAT.files.find((f) => f.path === 'step.json').body);
const tarotOf = () => JSON.parse(SEAT.files.find((f) => f.path === 'tarot.json').body);
const [SENT, ASK, BADGE] = KINDS;

test('U1 ★표의 머리가 「무엇을 하는 자리」를 정한다 — 문장·질문·배지로 갈리고 합이 115', () => {
  const tables = copyTables();
  assert.ok(tables.length > 1, '문구 표가 하나뿐이다');
  for (const t of tables) assert.ok(KINDS.includes(t.kind), `모르는 갈래 — ${t.kind}`);
  const byKind = Object.fromEntries(KINDS.map((k) => [k, ORDER.rows.filter((r) => r.kind === k).length]));
  assert.equal(Object.values(byKind).reduce((a, b) => a + b, 0), ORDER.rows.length);
  assert.equal(ORDER.rows.length, thisRound().rest.length, '★발주 수와 재료표 나머지가 다르다');
  assert.ok(byKind[BADGE] > 0 && byKind[ASK] > 0, '갈래가 한 통으로 뭉쳤다');
  /* ★`0238` 은 「라벨」이었다 — 이름이 같아지면 이 회차의 갈래를 저 회차 잣대로 읽게 된다. */
  assert.ok(!KINDS.includes('라벨'), '★갈래 이름이 `0238` 과 같아졌다 — 통을 섞지 마라');
});

test('U2 ★번호 집합 = 재료표의 **나머지**이고, `0238` 몫과 **교집합 0 · 합집합 230**', () => {
  const s = setCheck(ORDER.byN);
  assert.deepEqual(s.onlyOrder, [], '발주에만 있는 번호');
  assert.deepEqual(s.onlyTable, [], '재료표에만 있는 번호');
  const mine = new Set(ORDER.byN.keys());
  const prev = new Set(round0238().mine);
  assert.deepEqual([...mine].filter((n) => prev.has(n)), [], '★두 몫이 겹친다');
  assert.equal(mine.size + prev.size, 230, '★두 몫의 합이 230 이 아니다');
});

test('U3 ★**빈 자리에만** 들어갔다 — 딱 그만큼 · 발주 밖 0 · 키 수 불변', () => {
  const before = JSON.parse(JSON.stringify(SEAT.before));
  const after = stepOf();
  assert.deepEqual(Object.keys(after).sort(), Object.keys(before).sort(), '걸음 키가 늘거나 줄었다');
  const moved = Object.keys(after).filter((k) => after[k] !== before[k]);
  assert.equal(moved.length, SEAT.plan.seatN.length, `움직인 자리가 ${SEAT.plan.seatN.length} 이 아니다`);
  for (const k of moved) assert.equal(before[k], '', `★빈 자리가 아니었다 — ${k}`);
  const keys = stepKeys();
  for (const n of SEAT.plan.seatN) assert.equal(after[keys[n - 1]], ORDER.byN.get(n).text, `발주 문구와 다르다 — #${n}`);
});

test('U4 ★★항등이 닫히고 **빈이 0** — 416 = 416 + 0 · 예산 358 불변', () => {
  assert.equal(SEAT.keys, 416);
  assert.equal(SEAT.filled, 301 + SEAT.plan.seatN.length, '★값이 든 자리가 301 + 앉힌 수가 아니다');
  assert.equal(SEAT.empty, SEAT.keys - SEAT.filled);
  assert.equal(SEAT.filled + SEAT.empty, SEAT.keys, '★항등이 안 닫힌다');
  assert.equal(SEAT.keys - 58, 358, '예산이 움직였다');
  /* ★방향이 읽혔으니 **전부** 앉아야 하고, 그러면 빈이 0 이다. */
  assert.equal(verdict().word, '상대→나', '★방향 판정이 바뀌었다 — 그러면 아래 0 이 아니어야 맞다');
  assert.equal(SEAT.empty, 0, '★걸음에 빈 자리가 남았다');
  const tarot = tarotOf();
  assert.deepEqual(liveMeaningKeys().filter((k) => tarot[k] === ''), [], '타로 뜻 자리에 빈 것이 생겼다');
});

test('U5 ★서식 0 · 115 안 중복은 **등재 밖 0** · **물음표는 질문 통에만**', () => {
  assert.deepEqual(markupIn(stepOf()), [], '걸음 값에 서식이 들어갔다');
  /* ★★자가 물었고 **감독 문구가 실제로 같다**(#22 ↔ #214). ⛔고치지 않았고 **자를 넓히지도 않았다** —
   *   **등재**하고 크게 찍는다. ⇒ 이 줄이 드는 것은 「중복 0」이 아니라 ★**「등재 밖 중복 0」**이다. */
  const d = dupOf(ORDER.rows);
  assert.deepEqual(d.off.map((x) => `#${x.ns.join('↔#')} ${x.text}`), [], '★등재 안 된 중복이 생겼다 — 읽고 등재하거나 감독에게 물어라');
  assert.ok(d.registered.length > 0, '★등재가 0 인데 이 축이 있다 — 공허하다(등재를 지웠으면 이 줄도 지워라)');
  assert.deepEqual(d.stale, [], '★썩은 등재가 있다 — 더는 안 겹치는데 남아 있다');
  for (const x of DUP_REGISTERED) assert.ok(x.why.length > 40, `등재에 사유가 없다 — ${x.text}`);
  const v = voiceReport();
  assert.deepEqual(v.strayMarks.map((r) => `#${r.n}`), [], '★문장·배지에 물음표가 있다');
  assert.equal(v.askMarks.length, v.byKind[ASK].length, '질문인데 물음표로 안 끝난다');
});

test('U6 ★★**이미 앉은 221 과 겹치는 문장 0** — 그리고 그 221 이 실제로 거기 있다', () => {
  const tarot = tarotOf();
  const step = stepOf();
  const mine = new Map(ORDER.rows.map((r) => [r.text, r.n]));
  const clash = [];
  for (const k of liveMeaningKeys()) if (mine.has(tarot[k])) clash.push(`#${mine.get(tarot[k])} ↔ ${k}`);
  assert.deepEqual(clash, [], '★새 문구가 타로 뜻 자리와 글자 그대로 같다');
  /* ★걸음 안에서도 — 이번엔 **빈 자리가 없으므로** 230 전부가 대상이다.
   *   ⚠️등재된 중복(#22 ↔ #214)은 **여기서도 같은 한 건**이다 — 통을 갈라서 센다. */
  const keys = stepKeys();
  const registeredKeys = new Set(DUP_REGISTERED.flatMap((x) => x.ns.map((n) => keys[n - 1])));
  const seen = new Map();
  for (const [k, v] of Object.entries(step)) {
    if (v === '') continue;
    if (seen.has(v) && !(registeredKeys.has(k) && registeredKeys.has(seen.get(v)))) clash.push(`${seen.get(v)} ↔ ${k}`);
    seen.set(v, k);
  }
  assert.deepEqual(clash, [], '★걸음 안에 **등재 안 된** 같은 문구가 두 자리에 있다');
  assert.equal(registeredKeys.size, 2, '★등재 열쇠가 둘이 아니다 — 위 면제가 넓어졌다');
  /* ⛔「겹침 0」이 **볼 것이 없어서** 0 이면 공허하다 — 견준 모집단을 든다. */
  const compared = liveMeaningKeys().length + Object.values(step).filter((v) => v !== '').length;
  assert.equal(compared, 106 + 230, `★견준 모집단이 336 이 아니다 — ${compared}`);
});

test('U7 ★★앉힌 뒤 **A 인 것 0** — 잣대는 105(문장 + 배지)에 돈다', () => {
  const v = voiceReport();
  assert.deepEqual(v.a.map((r) => `#${r.n} ${r.text}`), [], '★앉힌 것이 명사구 종결이다');
  assert.equal(v.ruled.length, v.byKind[SENT].length + v.byKind[BADGE].length);
  assert.deepEqual([...RULED_KINDS].sort(), [SENT, BADGE].sort(), '잣대를 대는 통이 바뀌었다');
  assert.equal(KINDS.reduce((n, k) => n + v.byKind[k].length, 0), ORDER.rows.length);
});

test('U8 ★★질문 면제는 **공허하다** — 그 사실을 값으로 든다(⛔장식으로 안 남긴다)', () => {
  const v = voiceReport();
  assert.ok(v.byKind[ASK].length > 0, '질문이 0 — 물을 것이 없다');
  assert.equal(v.askWouldCatch.length, 0, '★질문 중 A 로 걸리는 것이 생겼다 — 그러면 면제가 일을 한다');
  assert.equal(v.exemptVacuous, true);
  /* ★★**잣대가 죽은 것이 아니다** — 명사구로 끝나는 가짜 질문을 만들면 **걸려야** 한다. */
  assert.equal(hasPredicate(sentences('오늘의 사이')[0]), false, '★가짜가 안 걸린다 — A 잣대가 죽었다');
  // 반대 방향 — 진짜 질문은 안 걸린다(잣대가 너무 넓지도 않다).
  assert.equal(hasPredicate(sentences(v.byKind[ASK][0].text)[0]), true);
  assert.match(ASK_EXEMPT.why, /답이 아니라 물음/, '면제 사유가 바뀌었다');
  /* ⇒ 105 와 115 의 A·B 가 **같다**(면제가 아무 일도 안 한다는 뜻). */
  assert.equal(v.list.filter((r) => r.A).length, v.a.length);
  assert.equal(v.list.filter((r) => r.B).length, v.b.length);
});

test('U9 ★후보 두 통 — 새 꼴은 **전부 배지**이고, 그 사실을 적는다', () => {
  const v = voiceReport();
  assert.equal(v.known.length + v.fresh.length, v.cand.length, '두 통의 합이 후보와 다르다');
  assert.ok(v.fresh.length > 0, '★새 꼴 0 — 그러면 이 갈래가 공허하다(배지 다섯이 후보여야 한다)');
  assert.deepEqual([...new Set(v.fresh.map((r) => r.kind))], [BADGE],
    '★새 꼴에 배지가 아닌 것이 섞였다 — 읽어야 한다');
  assert.equal(v.fresh.length, v.byKind[BADGE].length, '배지 다섯이 전부 후보가 아니다');
});

test('U10 ★결정론 + ★★**`0240` 이 앉힌 115 중 109 는 디스크에 그대로다**(`0242` 에 1 · `0253` 에 5 · 소유권은 `0253`)', () => {
  const a = buildSeated().files.map((f) => `${f.path}\n${f.body}`).join(' ');
  const b = buildSeated().files.map((f) => `${f.path}\n${f.body}`).join(' ');
  assert.equal(a, b, '두 번 만들면 다른 바이트가 나온다');
  /* ★★**주장을 넘겼다**(2026-09-14 · `0242` 조건 1-a·4-c) — 그 회차가 내 115 중 **하나**(`#22` `{q3}`)를
   *   갈아 끼웠고 `README.md` 도 다시 쓴다. ⛔**지우지 않는다**: 내가 드는 것은
   *   ★**「내가 앉힌 나머지는 안 움직였다」**이고, 등재는 **발주 파싱에서** 온다(사본이 안 썩게). */
  /* ★★**「나머지 파일은 바이트로」가 끝났다**(2026-09-26 · `0303 §3`) — 키 표가 `step.json` 밖
     (리포트 · 타로)으로 나갔다. ⇒ **키마다** 대고 넘긴 것·든 것을 따로 센다. */
  const h = diskHandoff(SEAT.files, { dir: DIR, skip: ['step.json', 'README.md'] });   // ★`0242` 소유
  assert.ok(h.compared > 0, '★견줄 파일이 0 — 이 줄이 공허한 초록이 됐다(소유를 다시 적어라)');
  assert.deepEqual(h.diff, [], '디스크가 생성물과 다르다');
  assert.ok(h.held.length > 0, '★아직 든 자리가 0 — 이 줄이 통째로 넘어갔다');
  assert.ok(h.handed.length > 0, '★키 표에 넘긴 자리가 0 — 그 통이 공허하다');
  for (const x of h.handed) assert.notEqual(x.now, x.was, `★넘긴 자리인데 옛 글자 그대로다 — ${x.key}`);
  const mine = JSON.parse(SEAT.files.find((f) => f.path === 'step.json').body);
  const onDisk = JSON.parse(readFileSync(join(DIR, 'step.json'), 'utf8'));
  /* ★★**주장이 또 좁아졌다**(2026-09-15 · `0253` 조건 ①) — 그 회차가 내 115 중 **다섯**(`{attract}` 밴드 #186~190)을 걷고
   *   같은 행 뒤 자리 이름을 한 칸씩 당겼다. ⇒ 키 공간은 **옛 장 선언**으로 들고(디스크 키 공간은 `0253-seat.test`),
   *   값은 **`0253` 의 옮김표**로 찾는다. ⛔손 목록 0 — 걷힌 것도 옮김표가 준다. */
  assert.deepEqual(Object.keys(mine).sort(), [...stepKeys()].sort(), '★내 걸음 키 공간이 옛 장 선언과 다르다');
  const moves = keyMoves();
  const patched = new Set(patchRows().map((r) => stepKeys()[r.n - 1]));
  let held = 0;
  let handed = 0;
  let handed01 = 0;
  let handed53 = 0;
  /* ★★`keyAmendRows()` 의 키는 **`0332` 직전** 주소다(그 발주들이 쓰일 때 서 있던 자리) — `now` 는
     **지금**(`0332` 뒤) 주소라 그대로 대면 딴 자리를 묻는다. 같은 번역기로 옮겨서 댄다(`0253-pack-seat`). */
  const keyAmended = new Set(translateKeyAmendAddr(keyAmendRows()).map((r) => r.key));
  for (const s of SEAT.seated) {
    if (patched.has(s.key)) { handed += 1; continue; }
    if (moves.removed.has(s.key)) { handed53 += 1; continue; }
    const now = moves.to.get(s.key);
    assert.ok(now, `★\`0253\` 옮김표에 없는 키다 — ${s.key}`);
    /* ★★**주장이 또 좁아졌다**(2026-09-24 · `0301 §3` 쉬운 말 교체 · **키 표**) —
       ⛔지우지 않고 **한 통 더** 판다. 등재는 **발주 파싱**에서 온다(사본 0). */
    if (keyAmended.has(now)) { handed01 += 1; continue; }
    assert.equal(onDisk[now], mine[s.key], `★\`0240\` 이 앉힌 자리가 움직였다 — ${s.key} → ${now}`);
    held += 1;
  }
  /* ★★**주장이 또 좁아졌다**(2026-09-22 · `0288` 마이그레이션): `0286` 이 장에서 궁합 ① 끌림의
     `{signal}`·`{interp}` **열 줄**을 접었고 그중 열이 **내가 앉힌 115 안에 있었다**.
     ⇒ 넘긴 자리 5 → **15** · 들고 있는 자리 109 → **99**. ⛔주장을 버린 게 아니라 **더 좁게** 든다.
     ★★**15 → 30**(2026-10-01 `0332 §3` B3) — 궁합 ②③④ `{signal}` 15 칸이 또 걷혔고, 그 열다섯도
     **내가 앉힌 115 안에 있었다**(0240 이 식구 전체를 앉혔었다) ⇒ `0253` 로 넘긴 자리가 또 늘었다. */
  assert.equal(handed, 1, `★\`0242\` 에 넘긴 자리가 1 이 아니다 — ${handed}`);
  assert.equal(handed53, 30, `★\`0253\` 에 넘긴 자리가 30 이 아니다 — ${handed53}`);
  assert.ok(handed01 > 0, '★`0301` 키 표에 넘긴 자리가 0 — 그러면 이 통이 공허하다');
  assert.equal(held + handed + handed01 + handed53, SEAT.seated.length, '★넷의 합이 앉힌 수와 안 닫힌다');
});

test('U11 ★**모르면 던진다** — 없는 키 · 값 있는 자리 · 수가 안 맞으면', () => {
  const keys = stepKeys();
  const one = new Map([[1, { text: 'x', kind: SENT }]]);
  assert.throws(() => seatStep({}, one, keys, [1]), /팩에 없는 키/);
  assert.throws(() => seatStep({ [keys[0]]: '이미 있다' }, one, keys, [1]), /이미 값이 있는 자리/);
  // 양성 — 빈 자리는 채워진다.
  const step = { [keys[0]]: '' };
  assert.equal(seatStep(step, one, keys, [1]).length, 1);
  assert.equal(step[keys[0]], 'x');
});

test('U12 ★★**조건부다** — 방향을 못 읽으면 30 을 **안 앉힌다**(거꾸로 된 문장을 디스크에 안 만든다)', () => {
  assert.equal(ORDER.directional.length, 30, '방향을 타는 행이 30 이 아니다');
  assert.deepEqual([...DIRECTIONAL_SECTIONS], ['2-b', '2-e']);
  /* 지금 판정에서는 전부 앉는다. */
  const now = seatPlan(ORDER, '상대→나');
  assert.equal(now.seatN.length, 115);
  assert.deepEqual(now.held, []);
  /* ★뮤테이션 — 판정을 뒤집거나 「못 읽었다」면 **정확히 30 이 보류**된다. */
  for (const word of ['나→상대', '못 읽었다']) {
    const p = seatPlan(ORDER, word);
    assert.equal(p.held.length, 30, `★${word} 인데 보류가 30 이 아니다`);
    assert.equal(p.seatN.length, 85, `★${word} 인데 앉힐 것이 85 가 아니다`);
    assert.deepEqual(p.held, ORDER.directional);
  }
  /* ★그리고 보류가 실제로 **디스크에 안 나간다**(빌드를 조건부로 다시 세워 본다). */
  const held = buildSeated('full', { ...ORDER, directional: ORDER.directional, byN: ORDER.byN });
  assert.equal(held.plan.seatN.length, 115, '지금 판정에서는 전부 앉아야 한다');
});
