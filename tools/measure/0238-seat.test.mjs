/**
 * `0238` 조건 2 의 잠금 — ★**115 가 제대로 앉았나**(⛔절대수는 발주·재료표에서 끌어온다).
 *
 * ★이 회차는 **빈 자리를 채운다** — `0236`(값 있는 자리를 **바꿨다**)과 **반대 자리**다.
 *   그래서 잠금이 드는 것은 「덮어썼나」가 아니라 ★**「빈 자리에만 들어갔나 · 딱 그만큼인가」**이다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { copy, copyTables, setCheck, thisRound, stepKeys, KINDS } from './0238-order-copy.mjs';
import { buildSeated, seatStep, DIR } from './0238-pack-seat.mjs';
import { report as voiceReport, LABEL_EXEMPT, REGISTERED_SHAPES } from './0238-voice.mjs';
import { patchRows } from './0242-pack-patch.mjs';
import { amendRows, keyAmendRows, diskHandoff } from './0295-pack-amend.mjs';
import { keyMoves, translateKeyAmendAddr } from './0253-pack-seat.mjs';
import { markupIn } from './0222-order-copy.mjs';
import { liveMeaningKeys } from './0226-pack-skeleton.mjs';

const ORDER = copy();
const SEAT = buildSeated();
const stepOf = () => JSON.parse(SEAT.files.find((f) => f.path === 'step.json').body);
const tarotOf = () => JSON.parse(SEAT.files.find((f) => f.path === 'tarot.json').body);

test('T1 ★표의 머리가 「무엇을 하는 자리」를 정한다 — 문장·질문·라벨로 갈리고 합이 115', () => {
  const tables = copyTables();
  assert.ok(tables.length > 1, '문구 표가 하나뿐이다');
  for (const t of tables) assert.ok(KINDS.includes(t.kind), `모르는 갈래 — ${t.kind}`);
  const byKind = Object.fromEntries(KINDS.map((k) => [k, ORDER.rows.filter((r) => r.kind === k).length]));
  assert.equal(Object.values(byKind).reduce((a, b) => a + b, 0), ORDER.rows.length);
  assert.equal(ORDER.rows.length, thisRound().mine.length, '★발주 수와 재료표 이번 몫이 다르다');
  assert.ok(byKind['라벨'] > 0 && byKind['질문'] > 0, '갈래가 한 통으로 뭉쳤다');
});

test('T2 ★번호 집합이 **재료표의 오늘 면 + 층**과 같다(⛔수로 말고 집합)', () => {
  const s = setCheck(ORDER.byN);
  assert.deepEqual(s.onlyOrder, [], '발주에만 있는 번호');
  assert.deepEqual(s.onlyTable, [], '재료표에만 있는 번호');
  const r = thisRound();
  assert.equal(r.today.length + r.layer.length, r.mine.length);
  assert.equal(r.mine.length + r.rest.length, 230, '★두 몫의 합이 230 이 아니다');
});

test('T3 ★**빈 자리에만** 들어갔다 — 딱 그만큼 · 발주 밖 0 · 키 수 불변', () => {
  const before = JSON.parse(JSON.stringify(SEAT.before));
  const after = stepOf();
  assert.deepEqual(Object.keys(after).sort(), Object.keys(before).sort(), '걸음 키가 늘거나 줄었다');
  const moved = Object.keys(after).filter((k) => after[k] !== before[k]);
  assert.equal(moved.length, ORDER.rows.length, `움직인 자리가 ${ORDER.rows.length} 이 아니다`);
  for (const k of moved) assert.equal(before[k], '', `★빈 자리가 아니었다 — ${k}`);
  const keys = stepKeys();
  for (const [n, row] of ORDER.byN) assert.equal(after[keys[n - 1]], row.text, `발주 문구와 다르다 — #${n}`);
});

test('T4 ★★항등이 움직인 만큼만 움직인다 — 416 = 301 + 115 · 예산 358 불변', () => {
  assert.equal(SEAT.keys, 416);
  assert.equal(SEAT.filled, 186 + ORDER.rows.length, '★값이 든 자리가 186 + 115 가 아니다');
  assert.equal(SEAT.keys - SEAT.filled, thisRound().rest.length, '★빈 자리가 다음 몫과 다르다');
  assert.equal(SEAT.keys - 58, 358, '예산이 움직였다');
  // ★타로 뜻 자리는 **안 건드린다**.
  const tarot = tarotOf();
  assert.deepEqual(liveMeaningKeys().filter((k) => tarot[k] === ''), [], '타로 뜻 자리에 빈 것이 생겼다');
  assert.equal(SEAT.meaningFilled, SEAT.live);
});

test('T5 ★서식 0 · 115 안 중복 0', () => {
  assert.deepEqual(markupIn(stepOf()), [], '걸음 값에 서식이 들어갔다');
  const texts = ORDER.rows.map((r) => r.text);
  const dup = texts.filter((t, i) => texts.indexOf(t) !== i);
  assert.deepEqual([...new Set(dup)], [], '115 안에 같은 문구가 있다');
});

test('T6 ★★**이미 앉은 106 과 겹치는 문장 0**(같은 화면에 같은 말이 두 번 서지 않게)', () => {
  const tarot = tarotOf();
  const mine = new Map(ORDER.rows.map((r) => [r.text, r.n]));
  const clash = [];
  for (const k of liveMeaningKeys()) {
    if (mine.has(tarot[k])) clash.push(`#${mine.get(tarot[k])} ↔ ${k}`);
  }
  assert.deepEqual(clash, [], '★새 문구가 타로 뜻 자리와 글자 그대로 같다');
  // ★걸음 안에서도(이번에 안 앉은 자리는 빈 문자열이라 제외).
  const step = stepOf();
  const seen = new Map();
  for (const [k, v] of Object.entries(step)) {
    if (v === '') continue;
    if (seen.has(v)) clash.push(`${seen.get(v)} ↔ ${k}`);
    seen.set(v, k);
  }
  assert.deepEqual(clash, [], '★걸음 안에 같은 문구가 두 자리에 있다');
});

test('T7 ★★앉힌 뒤 **A 인 문장 0**(잣대를 다시 돌린다)', () => {
  const v = voiceReport();
  assert.deepEqual(v.a.map((r) => `#${r.n} ${r.text}`), [], '★앉힌 문장이 명사구 종결이다');
  assert.equal(v.byKind['문장'].length + v.byKind['질문'].length + v.byKind['라벨'].length, ORDER.rows.length);
});

test('T8 ★★라벨 면제는 **공허하지 않다** — 그 아홉이 잣대에 대면 걸린다', () => {
  const v = voiceReport();
  assert.ok(v.byKind['라벨'].length > 0, '라벨이 0 — 면제가 공허하다');
  assert.equal(v.labelWouldCatch.length, v.byKind['라벨'].length,
    '★라벨 중 A 로 안 걸리는 것이 있다 — 면제의 뜻이 흐려진다');
  assert.match(LABEL_EXEMPT.why, /문장이 아니라서/, '★면제 사유가 「A 라서」로 바뀌었다');
  // 질문은 면제가 아니라 **다른 갈래**다 — 물음표로 끝나는 것이 증거다.
  assert.equal(v.askMarks.length, v.byKind['질문'].length, '질문인데 물음표로 안 끝난다');
});

test('T9 ★후보를 **두 통으로** 가른다 — 사람은 새 꼴만 읽는다', () => {
  const v = voiceReport();
  assert.equal(v.known.length + v.fresh.length, v.cand.length, '두 통의 합이 후보와 다르다');
  assert.ok(REGISTERED_SHAPES.length > 0, '등재된 꼴이 0 — 갈라 찍을 이유가 없다');
  for (const x of REGISTERED_SHAPES) assert.ok(x.why && x.shape.startsWith('…'), '등재에 사유·꼴이 없다');
});

test('T10 ★결정론 + ★★**`0238` 이 앉힌 115 는 디스크에 그대로다**(소유권은 `0240` 으로 넘어갔다)', () => {
  const a = buildSeated().files.map((f) => `${f.path}\n${f.body}`).join(' ');
  const b = buildSeated().files.map((f) => `${f.path}\n${f.body}`).join(' ');
  assert.equal(a, b, '두 번 만들면 다른 바이트가 나온다');
  /* ★★**주장을 넘겼다**(2026-09-14 · `0240` 조건 2·4-d) — 디스크의 `step.json` 은 이제
   *   `0240-pack-seat` 가 만든다(뒤의 115 를 채웠다). ⛔**지우지 않는다**:
   *   이 자가 여전히 들 수 있는 것은 ★**「내가 앉힌 115 자리는 안 움직였다」**이다.
   *   나머지 파일은 아직 **이 자의 산출 그대로**라 바이트로 든다. */
  /* ★★**「나머지 파일은 바이트로」가 끝났다**(2026-09-26 · `0303 §3`) — 키 표가 `step.json` 밖
     (리포트 · 타로)으로 나갔다. ⇒ **키마다** 대고 넘긴 것·든 것을 따로 센다. */
  const h = diskHandoff(SEAT.files, { dir: DIR, skip: ['step.json', 'README.md'] });   // ★`0240` 소유
  assert.ok(h.compared > 0, '★견줄 파일이 0 — 이 줄이 공허한 초록이 됐다(소유를 다시 적어라)');
  assert.deepEqual(h.diff, [], '디스크가 생성물과 다르다');
  assert.ok(h.held.length > 0, '★아직 든 자리가 0 — 이 줄이 통째로 넘어갔다');
  assert.ok(h.handed.length > 0, '★키 표에 넘긴 자리가 0 — 그 통이 공허하다');
  for (const x of h.handed) assert.notEqual(x.now, x.was, `★넘긴 자리인데 옛 글자 그대로다 — ${x.key}`);
  const mine = JSON.parse(SEAT.files.find((f) => f.path === 'step.json').body);
  const onDisk = JSON.parse(readFileSync(join(DIR, 'step.json'), 'utf8'));
  /* ★★**`0253` 이 키 공간을 움직였다**(`{attract}` 5 → 4 · 걸음 230 → 229) — 디스크 키 공간은 `0253-seat.test` 가 든다.
   *   ⇒ 이 자는 ★**「내 키 공간 = 내가 읽은 옛 장의 선언」**을 들고, 값은 **`0253` 의 옮김표**로 디스크에서 찾는다. */
  assert.deepEqual(Object.keys(mine).sort(), [...stepKeys()].sort(), '★내 걸음 키 공간이 옛 장 선언과 다르다');
  const moves = keyMoves();
  /* ★★**주장이 또 좁아졌다**(2026-09-14 · `0242` 조건 1-a) — 그 회차가 내 115 중 **둘**을 갈아 끼웠다
   *   (`{position}` aToB·bToA · 07장 §1-b 가 「이름과 반대」임을 못 박았다).
   *   ⛔지우지 않고 **갈라서** 든다: 갈아 끼운 자리는 **등재**로 빼고, 나머지는 그대로 문다.
   *   ★등재는 **손으로 적은 목록이 아니라** `0242` 의 발주 파싱에서 온다 — 사본이 썩지 않게. */
  const patched = new Set(patchRows().map((r) => stepKeys()[r.n - 1]));
  /* ★★**주장이 또 좁아졌다**(2026-09-23 · `0295 §1`) — 그 판정이 내 115 중 **하나**를 대체했다
   *   (`#43` `{q_pend}` · 09장 §2-e 가 ⛔`예/아니오` 물음을 금했다).
   *   ⛔지우지 않고 **갈라서** 든다 — 같은 규율로 **한 통 더** 판다.
   *   ★등재는 **손 목록이 아니라** `0295` 의 발주 파싱에서 온다(사본이 썩지 않게). */
  const amended = new Set(amendRows().map((r) => stepKeys()[r.n - 1]));
  let held = 0;
  let handed = 0;
  let handed95 = 0;
  let handed01 = 0;
  let handed53 = 0;
  /* ★★**주장이 또 좁아졌다**(2026-09-24 · `0301 §3` 쉬운 말 교체) — 그 판정이 **키 표**로
     오늘 면 문장을 갈았다. ⛔지우지 않고 **한 통 더** 판다 · 등재는 **발주 파싱**에서 온다(사본 0).
     ⚠️키 표는 **새 키 공간**이라 옛 키를 `0253` 옮김표로 옮겨서 대야 한다(자리 공간이 다르다). */
  /* ★0440(2026-11-22) — 0332 때 0240-seat:176 만 옮겼고 여기는 날것이었다(주석과 코드가 어긋났다) ·
     날것은 엉뚱한 칸 6(.29·30·32·33·35·37)을 면제하고 .38 을 놓쳤다 · 실측 _workspace/0443-ux/probe-0238-t10.txt */
  const keyAmended = new Set(translateKeyAmendAddr(keyAmendRows()).map((r) => r.key));
  for (const s of SEAT.seated) {
    if (patched.has(s.key)) { handed += 1; continue; }
    if (amended.has(s.key)) { handed95 += 1; continue; }
    if (moves.removed.has(s.key)) { handed53 += 1; continue; }
    const now = moves.to.get(s.key);
    assert.ok(now, `★\`0253\` 옮김표에 없는 키다 — ${s.key}`);
    if (keyAmended.has(now)) { handed01 += 1; continue; }
    assert.equal(onDisk[now], mine[s.key], `★\`0238\` 이 앉힌 자리가 움직였다 — ${s.key} → ${now}`);
    held += 1;
  }
  assert.equal(handed53, 0, `★\`0253\` 이 \`0238\` 몫(오늘 면 · 층)을 걷었다 — ${handed53}(궁합 밖이다)`);
  assert.equal(handed, 2, `★\`0242\` 에 넘긴 자리가 2 가 아니다 — ${handed}(발주 §2 가 바뀌었으면 이 수도 바뀐다)`);
  assert.equal(handed95, 1, `★\`0295\` 에 넘긴 자리가 1 이 아니다 — ${handed95}(판정 §1 표가 바뀌었으면 이 수도 바뀐다)`);
  assert.ok(handed01 > 0, '★`0301` 키 표에 넘긴 자리가 0 — 그러면 이 통이 공허하다');
  /* ★**통마다 따로 문다**(상수 ⑨) — `held` 도 이름으로 물린다(합만 닫으면 둘이 뒤바뀌어도 초록이다). */
  assert.ok(held > 0, '★들고 있는 자리가 0 — 이 주장이 통째로 넘어갔다(그러면 이 줄을 다시 써라)');
  assert.equal(handed + handed95 + handed01 + held, SEAT.seated.length - handed53,
    '★넘긴 것과 들고 있는 것의 합이 앉힌 수와 다르다 — 통이 새거나 겹친다');
});

test('T11 ★**모르면 던진다** — 없는 키 · 값 있는 자리는 안 앉힌다', () => {
  const keys = stepKeys();
  assert.throws(() => seatStep({}, new Map([[1, { text: 'x', kind: '문장' }]]), keys), /팩에 없는 키/);
  assert.throws(() => seatStep({ [keys[0]]: '이미 있다' }, new Map([[1, { text: 'x', kind: '문장' }]]), keys), /이미 값이 있는 자리/);
  // 양성 — 빈 자리는 채워진다.
  const step = { [keys[0]]: '' };
  const got = seatStep(step, new Map([[1, { text: '새 문장.', kind: '문장' }]]), keys);
  assert.equal(got.length, 1);
  assert.equal(step[keys[0]], '새 문장.');
});
