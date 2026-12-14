#!/usr/bin/env node
/**
 * 0253 조건 ① — ★★**`{attract}` 5 를 걷고 4 를 앉힌다**(⛔옮겨 적기 0 · 발주 `0253 §1-ⓑ` 표를 파싱한다).
 *
 * ★**이 자는 「채우기」도 「갈아 끼우기」도 아니다 — 키 공간이 움직인다**(첫 실물).
 *   09장 §2 표가 궁합 행을 **25 → 24** 로 고쳤다 ⇒ 걸음 키가 **230 → 229** 다.
 *   키 이름은 `step.<행의 슬롯들>.<1..N>` — **자리 번호**다(`0214-copy-budget` 머리). ⇒ 한 칸이 빠지면
 *   ★**같은 행의 뒤 자리는 이름이 한 칸씩 당겨진다**(값은 그대로). ⛔그 사실을 숨기지 않고 **수로** 낸다(`renamed`).
 *
 * ★**어떻게 옮기나** — 옛 자리 → 새 자리를 **번호가 아니라 갈래 이름**으로 잇는다.
 *   옛 재료표(`0253-chapter-pin` 의 옛 장) 행 이름 `{tension} · good` 이 새 재료표(지금 장)에 **정확히 한 번** 있어야 한다.
 *   ⛔없거나 둘이면 던진다(폴백 0). `{attract}` 옛 다섯(`good`…`hard`)만 **이름이 새 장에 없다** — 그것이 걷는 다섯이다.
 *
 * ★★**소유권이 옮겨온다**(`0242-pack-patch` → 이 자) — 옛 잠금은 ⛔지우지 말고 좁힌다.
 *   ⚠️재생 사슬(`0216`~`0242`)은 **옛 장**으로 번호를 매긴다(`0253-chapter-pin`) — 그래서 `0242` 산출은
 *   **이 회차 직전 디스크와 바이트가 같다**(이 자의 시험이 든다).
 *
 * ⚠️**안 보는 것**: 문장이 **좋은가**(감독 자리) · `vi` · 제품 배선(⛔0 · 13장) · 걷은 다섯을 **읽는 자가 있나**(팩은 아직 배선 0).
 *
 * 실행: node tools/measure/0253-pack-seat.mjs [--write]
 *   ⛔**기본은 검사다**(`0259 §6-b`) — 제품(`content/ko/_v2/`)에 쓰려면 `--write` 를 준다.
 *   (옛 판은 기본이 쓰기였고 `0258` 회차에 `0226-pack-skeleton` 을 재는 자로 알고 돌려 팩 셋이 덮어써졌다.)
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join, normalize } from 'node:path';
import { duplicatePairs, plain, DIR } from './0242-pack-patch.mjs';
/* ★★**사슬에 네 번째 층이 끼었다**(2026-09-23 · `0295 §1`) — 앞 발주가 앉힌 글자를
   **뒤 발주가 대체**한다. ⛔`0242` 를 직접 부르지 않는다 — 부르면 정정이 **건너뛰어진다**. */
import {
  buildAmended as build0295, amendLines, bare, keyAmendRows, applyKeyAmend, KEY_AMEND_ORDERS,
  routeKeyAmend, pickQuote, keyAddRows, applyKeyAdd, KEY_ADD_ORDERS, CURRENT_KEY_ORDERS,
} from './0295-pack-amend.mjs';
import { liveMeaningKeys } from './0226-pack-skeleton.mjs';
import { orderPath, stepKeys as oldStepKeys } from './0238-order-copy.mjs';
import { keysOf } from './0214-copy-budget.mjs';
import { material } from './0234-step-material.mjs';
import { sentences, hasPredicate } from './0234-core-voice.mjs';
import { tablesOf } from './0226-table-cells.mjs';
import { declarations } from './0220-branch-audit.mjs';
import { declaredOfV2 } from './0222-branch-audit.mjs';
import { markupIn } from './0222-order-copy.mjs';
import { CHAPTER09_BEFORE_0253 } from './0253-chapter-pin.mjs';
import { CHAPTER09_BEFORE_0286 } from './0286-chapter-pin.mjs';
import { CHAPTER09_BEFORE_0332, STEP_BEFORE_0332 } from './0332-chapter-pin.mjs';
import { ATTRACT_BRANCHES } from './0253-attract-rule.mjs';
import { isMain } from '../_is-main.mjs';

export { DIR };

const die = (msg) => { throw new Error(`0253-pack-seat: ${msg}`); };
const SLOT = '{attract}';

/* ★README 의 「뒤 발주가 대체한 자리」 발주 열거 — 키 표 쪽은 `KEY_AMEND_ORDERS` 에서 **만든다**(0344 §3 R1).
   발주를 키 표에 더하면 열거도 는다(손으로 늘리지 않는다). 절 번호는 **꾸밈**일 뿐이라 이 지도에 없으면 발주 번호만 적는다.
   앞 둘(`0295`·`0297`)은 번호 표 쪽(옛 공간) 고정 머리다. */
const AMEND_HEAD = Object.freeze(['0295 §1', '0297 §1']);
const AMEND_SECTIONS = Object.freeze({
  '0301': ['§3'], '0303': ['§3'], '0309': ['§2-3'], '0313': ['§4'], '0315': ['§4', '§12-1'],
  '0317': ['§4'], '0319': ['§4'], '0342': ['§4'], '0360': ['§11-8'], '0364': ['§11-3'], '0366': ['§18-3'], '0440': ['§3-4'], '0447': ['§3'], '0449': ['§3'],
});
export const amendOrderList = (orders = KEY_AMEND_ORDERS) => [
  ...AMEND_HEAD,
  ...orders.flatMap((o) => (AMEND_SECTIONS[o] || ['']).map((s) => (s ? `${o} ${s}` : o))),
].map((x) => `\`${x}\``).join(' · ');

/**
 * ★**보존 파일이 앉는 자리**(2026-09-23 · `0290` §1-ⓕ) — `.Lumi_doc/retired/`.
 *
 * ⚠️앞 판은 `_workspace/0288/` 이었다(무시 규칙 안 → `git add -f` 로 강제 추적).
 * ⇒ **문서 트리로 옮겼다**: ⛔`content/` 밑에 두면 **팩을 세는 자가 먹는다**(`0287 ①라` 와 같은 병) ·
 *   `_workspace/` 는 생성물 자리라 **지우는 손**이 언제든 지나간다(보존이 아니다).
 * `DIR` = `<root>/content/ko/_v2` 에서 뿌리를 되짚는다(⛔새 경로 상수 0).
 */
const RETIRED_DIR = normalize(join(DIR, '..', '..', '..', '.Lumi_doc', 'retired'));
const RETIRED_FILE = '0288-step-keys.json';

/**
 * ★★**손으로 앉힌 팩 — 이 뼈대가 만들지 않지만 ⛔지우지도 않는다**(2026-09-22 · `0288`).
 *
 * ⚠️★**실물**: 앞 판의 `--write` 는 `content/ko/_v2/` 를 **통째로 지우고** 다시 썼다 ⇒
 *   `0286` 이 손으로 앉힌 팩 둘(감독 승인 글자)을 **말없이 날릴 뻔했다**(⛔파일 지우기 금지 · `0288 §5`).
 * ⇒ **등재하고 건너뛴다** — 셋째가 생기면 `--check` 가 「뼈대에 없는 파일」로 **운다**(등재가 방패지 면제가 아니다).
 */
export const HAND_SEATED = Object.freeze([
  Object.freeze({ file: 'ganji.json', why: '04장 **간지 표기** 스물둘(천간 10 · 지지 12) — 감독 승인 글자 · 생성기 산출이 아니다' }),
  Object.freeze({ file: 'board.json', why: '09장 §4 **후보 0 문구** 한 줄 — 감독 승인 글자 · 생성기 산출이 아니다' }),
  Object.freeze({ file: 'couplealt.json', why: '궁합 화면 문장 번갈아 고르기의 **다른 표현**(design_1213b (f)) — 전후표 docs/copy-couplealt-1214.md · 생성기 산출이 아니다' }),
]);
const isHandSeated = (p) => HAND_SEATED.some((h) => h.file === p);

const GENERATED = '이 파일은 `tools/measure/0253-pack-seat.mjs` 가 만든 **생성물**입니다 — 손으로 키를 더하거나 '
  + '문장을 고치지 마세요(키는 09장 §2·§2-d 와 **08장 §1·§5** · 문장은 발주 `0216`~`0242` 와 **`0253`** 이 정본).';

/**
 * 발주 §1-ⓑ 의 **`{attract}` 문구 표** — 머리가 `갈래 · 문장`.
 * ★갈래 칸 글자가 `ATTRACT_BRANCHES.label` 과 **차례까지** 같아야 한다(⛔다르면 던진다).
 */
export function attractRows(md = readFileSync(orderPath('0253'), 'utf8')) {
  const strip = (s) => String(s).replace(/[*★⛔⚠️]/g, '').trim();
  const found = [];
  for (const t of tablesOf(md).tables) {
    if (strip(t.header[0]) !== '갈래' || strip(t.header[1]) !== '문장') continue;
    found.push(t.rows.slice(2).map((r) => ({ label: strip(r.cells[0]), text: plain(r.cells[1]), line: r.line })));
  }
  if (found.length !== 1) die(`발주에서 「갈래 · 문장」 표를 하나로 못 찾았다 — ${found.length}`);
  const rows = found[0];
  if (rows.length !== ATTRACT_BRANCHES.length) die(`문구 행이 ${ATTRACT_BRANCHES.length} 이 아니다 — ${rows.length}`);
  rows.forEach((r, i) => {
    if (r.label !== ATTRACT_BRANCHES[i].label) die(`갈래 칸이 규칙 차례와 다르다 — 줄 ${r.line}: 「${r.label}」 ≠ 「${ATTRACT_BRANCHES[i].label}」`);
    if (!r.text) die(`문구가 비었다 — 줄 ${r.line}`);
  });
  return rows.map((r, i) => ({ ...r, id: ATTRACT_BRANCHES[i].id }));
}

/**
 * ★★**새 칸을 앉히는 발주 — 차례대로**(2026-09-29 · `0317 §4-1`). 장이 **행 끝에** 갈래를 붙이면
 *   (`{interp}` 오늘 ② null · `{final}` open × null) 그 자리에 **앉힐 글자의 출처**가 발주의 「칸 · 새 글자」 표다.
 *   ⛔글자를 여기 적지 않는다 — 발주 파일에서 파싱한다.
 */
/* ★`0364 §11-4`(2026-10-20) — `{daeun}` 행 끝에 `currentReason = leap-unknown` 한 칸(앉은 키 `step.daeun.9` · 기존 번호 이동 0). */
export const NEW_SEAT_ORDERS = Object.freeze(['0317', '0364']);

/** 칸 이름 — 서식(굵게 · 백틱 · 별)을 떼고 공백을 하나로. ⛔정규식에 백틱을 타이핑하지 않는다(strip-strings). */
const seatName = (s) => String(s).split(String.fromCharCode(96)).join('').replace(/[*★⛔⚠️]/g, '').replace(/\s+/g, ' ').trim();

/**
 * 발주의 **「칸 · 새 글자」 표** — 한 줄 = 새 갈래 하나(`{name, text, order, line}`).
 * ★칸 칸 = 재료표 갈래 이름(`{interp} · 오늘 ② · null`) 또는 `슬롯 · 갈래 이름`(`{final} · open × null`).
 * ⛔표를 못 찾으면 던진다 · 칸이 비거나 글자가 비면 던진다 · 같은 칸이 두 번이면 던진다.
 */
export function newSeatRows(orders = NEW_SEAT_ORDERS) {
  const strip = (s) => String(s).replace(/[*★⛔⚠️]/g, '').trim();
  const out = [];
  for (const seq of orders) {
    const md = readFileSync(orderPath(seq), 'utf8');
    const found = tablesOf(md).tables.filter((t) => strip(t.header[0]) === '칸' && /^새/.test(strip(t.header[1] || '')));
    if (found.length !== 1) die(`발주 ${seq} 에서 「칸 · 새 글자」 표를 하나로 못 찾았다 — ${found.length}`);
    for (const r of found[0].rows.slice(2)) {
      const name = seatName(r.cells[0]);
      const text = plain(r.cells[1]);
      if (!name) die(`칸이 비었다 — 발주 ${seq} 줄 ${r.line}`);
      if (!text) die(`글자가 비었다 — 발주 ${seq} ${name}`);
      if (out.some((o) => o.name === name)) die(`같은 칸이 두 번 — ${name}`);
      out.push({ name, text, order: seq, line: r.line });
    }
  }
  return out;
}

/** 재료표 갈래(`{slot, name}`) → 새 칸 줄. 칸 이름은 갈래 이름 그대로이거나 `슬롯 · 갈래 이름`. ⛔없거나 둘이면 던진다. */
export function newSeatFor(s, rows) {
  const hit = rows.filter((r) => r.name === s.name || r.name === `${s.slot} · ${s.name}`);
  if (hit.length !== 1) die(`새 갈래 「${s.name}」 의 글자가 ${hit.length} 줄이다(1 이어야 한다 · 앉힐 글자의 출처)`);
  return hit[0];
}

/** ★옛 자리 → 새 자리 — **갈래 이름**으로 잇는다. 걷는 것 · 앉히는 것 · 옮기는 것을 가른다. */
export function seatPlan(oldTable = material(400, CHAPTER09_BEFORE_0253).table, newTable = material(400).table, extra = newSeatRows()) {
  const count = (t) => t.reduce((m, r) => m.set(r.name, (m.get(r.name) || 0) + 1), new Map());
  const oldN = count(oldTable);
  const newN = count(newTable);
  for (const [name, n] of [...oldN, ...newN]) if (n > 1) die(`갈래 이름이 한 표에 두 번 있다 — ${name}`);
  const moved = [];
  const removed = [];
  oldTable.forEach((r, i) => {
    const j = newTable.findIndex((x) => x.name === r.name);
    if (j < 0) removed.push({ oldN: i + 1, name: r.name, slot: r.slot });
    else moved.push({ oldN: i + 1, newN: j + 1, name: r.name, slot: r.slot });
  });
  const seated = newTable.map((r, j) => ({ newN: j + 1, name: r.name, slot: r.slot }))
    .filter((r) => !oldN.has(r.name));
  /* ★★**거부 규칙 — 「장이 선언한 갈래만 걷힌다」**(2026-09-22 · `0288` §1-ⓐ-3).
     ⚠️앞 판은 `{attract}` **한 슬롯을 글자로 박아** 뒀다 — 그건 `0253` **한 판용**이었고,
       `0286` 이 `{signal}`·`{interp}` 를 줄이자 **옳은 옮김을 거부**했다(빨강 열넷의 뿌리).
     ⇒ 슬롯 이름을 빼고 **장이 스스로 적은 수**와 댄다(대조군 = 09장 §2 표의 `= **N**` 칸). */
  /* ⚠️★**앉히는 쪽 잣대는 남는다** — 이 자가 글자를 **집어 올 수 있는 곳**이 발주 `0253` 의
     `{attract}` 문구 표뿐이기 때문이다(다른 슬롯에 새 갈래가 서면 **앉힐 글자가 없다**).
     ⇒ ⛔이것은 「슬롯을 박은 것」이 아니라 **출처의 한계**다 — 좁힌 것은 **걷는 쪽**이었다.
     ★그리고 이 줄이 「갈래 이름만 바뀐 판」(걷기 1 · 앉기 1 · 수는 그대로)을 **문다**. */
  /* ★★`0317 §4-1` — `{attract}` 밖의 새 갈래는 **발주의 「칸 · 새 글자」 표에 있을 때만** 선다(출처가 둘이 됐다).
     ⛔표에도 없으면 예전처럼 던진다 · ⛔표에 있는데 장에 안 선 줄도 던진다(썩은 줄 0). */
  const outside = seated.filter((r) => r.slot !== SLOT);
  const noSource = outside.filter((r) => !extra.some((x) => x.name === r.name || x.name === `${r.slot} · ${r.name}`));
  if (noSource.length) {
    die(`\`${SLOT}\` 밖에서 새로 서는 갈래가 있다(앉힐 글자의 출처가 없다) — ${noSource.map((r) => r.name).join(', ')}`);
  }
  const unused = extra.filter((x) => !outside.some((r) => x.name === r.name || x.name === `${r.slot} · ${r.name}`));
  if (unused.length) die(`발주 새 칸 줄이 장에 안 섰다 — ${unused.map((x) => x.name).join(', ')}`);
  const drift = declaredDrift(oldTable, newTable);
  const wrong = drift.filter((d) => d.rowDelta !== d.declDelta);
  if (wrong.length) {
    die(`장이 선언하지 않은 갈래가 움직인다 — ${wrong.map((d) => `${d.cell}: 행 ${d.rowDelta} ≠ 선언 ${d.declDelta}`).join(' · ')}`);
  }
  return { moved, removed, seated, oldRows: oldTable.length, newRows: newTable.length, drift };
}

/**
 * ★**두 판본의 §2 선언과 행 수를 칸마다 댄다** — ⛔슬롯 이름을 박지 않는다.
 *
 * ★★**왜 이것이 독립 축인가**: 행(`material`)은 표를 **펼친 것**이고 선언(`= **N**`)은 표에 **적힌 글자**다.
 *   둘이 같은 파일에서 오지만 **서로 다른 문법**으로 읽는다 ⇒ 한쪽만 고친 장은 여기서 운다.
 * ⚠️★**못 보는 것**: 행 수가 맞아도 **어느 갈래인지** 바뀐 경우(이름으로 짝지은 `moved`·`removed` 가 그 축이다).
 */
export function declaredDrift(oldTable = material(400, CHAPTER09_BEFORE_0253).table, newTable = material(400).table) {
  /* ⚠️★**두 자가 슬롯을 다른 꼴로 적는다** — 선언은 `signal`, 재료표는 `{signal}` ⇒ **여기서 맞춘다**.
     ⛔안 맞추면 행 수가 늘 0 이 되어 이 자가 **조용히 아무것도 안 본다**(첫 판이 그랬다). */
  const braced = (s) => (String(s).startsWith('{') ? String(s) : `{${s}}`);
  const cells = (md) => declarations(md).filter((d) => d.where === '§2')
    .map((d) => ({ cell: d.slots.join('+'), slots: d.slots.map(braced), n: declaredOfV2(d.axis) }));
  const oldCells = cells(CHAPTER09_BEFORE_0253);
  const newCells = new Map(cells().map((c) => [c.cell, c.n]));
  const rowsIn = (table, slots) => table.filter((r) => slots.includes(r.slot)).length;
  return oldCells.map((c) => {
    if (!newCells.has(c.cell)) die(`선언 칸이 지금 장에 없다 — ${c.cell}`);
    return {
      cell: c.cell,
      declDelta: c.n - newCells.get(c.cell),
      rowDelta: rowsIn(oldTable, c.slots) - rowsIn(newTable, c.slots),
    };
  });
}

/**
 * ★옛 걸음 키 → 새 걸음 키 · 걷힌 옛 키 — ★**옛 잠금이 「내가 앉힌 자리」를 디스크에서 찾게** 준다(사본 0).
 *   `to` 는 옮긴 225 전부(이름이 안 바뀐 것도 제 이름으로)를 담는다 ⇒ 없으면 걷힌 것이다.
 */
export function keyMoves(plan = seatPlan()) {
  const oldKeys = oldStepKeys();
  const newKeys = keysOf().filter((k) => k.startsWith('step.'));
  return {
    to: new Map(plan.moved.map((m) => [oldKeys[m.oldN - 1], newKeys[m.newN - 1]])),
    removed: new Set(plan.removed.map((r) => oldKeys[r.oldN - 1])),
  };
}

/**
 * ★★**디스크 핀 사슬**(2026-10-01 · `0332` — 둘째 이사가 생기자 **핀 하나로는 모자랐다**).
 *
 * ⚠️`CHAPTER09_BEFORE_0286` 하나만 보면 **이번 회차에 내려가는 갈래**(궁합 ②③④ `{signal}`)의
 *   「지금 디스크 주소」를 **그 핀이 서 있던(①도 아직 안 내려간) 옛 좌표**로 잘못 읽는다 —
 *   ①이 그 핀 안에서는 아직 13~17 을 차지하고 있어 ②③④ 가 뒤로 밀려 있기 때문이다.
 * ⇒ **최신 핀부터** 본다 — 이번에 막 떠난 자리는 최신 핀(`0332`, 「떠나기 직전」)이 정확하고,
 *   그보다 먼저 떠난 자리(0286·0253)는 최신 핀에 **이름 자체가 없어** 자연히 더 옛 핀으로 내려간다.
 *   순서가 틀리면 틀린 핀이 먼저 먹어 **엉뚱한 주소**를 내므로 핀은 반드시 **최신 → 과거**.
 */
export const DISK_PINS = Object.freeze([
  { order: '0332', md: CHAPTER09_BEFORE_0332, step: STEP_BEFORE_0332 },
  { order: '0286', md: CHAPTER09_BEFORE_0286, step: null },
]);

/**
 * ★★**내리는 글자를 버리지 않는다**(2026-09-22 · `0288` §1-ⓐ-2 · §5 「고아 글자 버리기 0」).
 *
 * 걷히는 갈래의 글자를 **옛 주소와 함께** 적어 둔다 — 되살릴 일이 생기면 여기서 집는다.
 * ★주소가 **둘**인 이유: 걷히는 것 중 일부는 **지금 디스크 팩**(가장 가까운 핀 주소)에 서 있고,
 *   그보다 먼저 내려간 것(`{attract}` 옛 갈래 · `0286` 전 핀에도 없는 궁합 ① 등)은
 *   **그 핀에도 없어** 디스크에 없다(생성 사슬에만 있다).
 *   ⇒ `onDisk` 가 `null` 이면 「이 회차에 내려간 것이 아니다」라는 뜻이다(⛔0 으로 뭉개지 않는다).
 */
export function retiredRows(plan = seatPlan()) {
  const oldKeys = oldStepKeys();
  const beforeStep = JSON.parse(build0295('full').files.find((f) => f.path === 'step.json').body);
  /* ★핀마다 재료표·키를 한 번씩 계산해 둔다(최신 → 과거 차례 그대로). */
  const pins = DISK_PINS.map((p) => {
    const table = material(400, p.md).table;
    const keys = keysOf({ md: p.md }).filter((k) => k.startsWith('step.'));
    if (table.length !== keys.length) die(`디스크 핀 ${p.order} 재료표 ${table.length} ≠ 키 ${keys.length}`);
    return { ...p, table, keys };
  });
  /* ⚠️★**글자는 (옛) 생성 사슬에서 집지 않는다 — 핀이 들고 있으면 핀의 글자를 쓴다**(2026-10-01 · `0332`).
       `beforeStep`(`0242` 생성 사슬)은 **키 표(`0301`~`0319`) 정정 이전** 글자라 그 뒤 고쳐진 문장을
       못 담는다(실측 — 「궁합 흐름 · smooth」가 `beforeStep` 에선 옛 문장, 실제 디스크는 다른 문장이었다).
       최신 핀(`0332`)은 **`--write` 가 디스크를 덮기 직전**의 실제 문장 사본(`STEP_BEFORE_0332`)을
       들고 있으니 그 자리는 **그 사본**에서 집는다. 핀에 `step` 사본이 없으면(= 더 옛 핀) 예전 그대로
       `beforeStep`(생성 사슬 · 옛 주소)에서 집는다 — ⛔디스크에서 안 집는 것은 그 핀만의 사정이다. */
  return plan.removed.map((r) => {
    let 디스크키 = null;
    let pin = null;
    for (const p of pins) {
      const j = p.table.findIndex((x) => x.name === r.name);
      if (j >= 0) { 디스크키 = p.keys[j]; pin = p; break; }
    }
    const 글자 = (pin && pin.step && 디스크키 in pin.step) ? pin.step[디스크키] : beforeStep[oldKeys[r.oldN - 1]];
    return {
      갈래: r.name,
      슬롯: r.slot,
      옛키: oldKeys[r.oldN - 1],
      디스크키,
      글자,
    };
  });
}

/**
 * ★★**키 표(`KEY_AMEND_ORDERS`)의 주소를 지금 공간으로 옮긴다**(2026-10-01 · `0332`).
 *
 * ⚠️`0301`~`0319` 가 적은 `step.*` 키는 **그 발주가 쓰일 때 서 있던 주소**다(`0295-pack-amend`
 *   머리 — 「키 표는 `0253` 뒤(새 공간)」). 그 발주들은 전부 `0286` **이후**에 쓰였으니 그 공간은
 *   `CHAPTER09_BEFORE_0332`(이번 이사 **직전**)의 주소이지, 이번 이사가 끝난 **지금** 주소가 아니다.
 *   ⇒ 그 핀의 재료표에서 **이름**을 찾고, 지금 재료표에서 **같은 이름**의 자리를 다시 찾아 키를 바꾼다
 *   (★자리로 짝짓는다, 번호로 짝짓지 않는다 — `0288` 규율 그대로). `report.*`·`tarot.*`·`board.*` 처럼
 *   `step.` 로 시작 안 하는 자리(`report.*`·`tarot.*`·`board.*`)는 **그대로**.
 *
 * ★★**이름이 지금 장에 없는 줄은 버린다 — 통과시키지 않는다**(2026-10-01 · `0332 §3` B3 qa · 원자료
 *   `_workspace/0332/qa-b3/13-build-M2g.txt`). 앞 판은 그런 줄을 **옛 키 그대로** 돌려줬다
 *   (「다른 데서 던진다」고 주석에 적었지만 **어디서도 안 던졌다**). 그 옛 키(`step.signal-interp.18~22` ·
 *   `0303` 「궁합 흐름 {signal}」)는 이사 뒤 **보드 렌즈 2 {signal}** 의 주소라 남의 자리에 글자를 덮었고,
 *   최종 값이 맞은 것은 **줄 차례 덕**(뒤 줄이 다시 덮었다)이었다 — 차례만 바꾸면(M2g) 팩이 틀렸다.
 *   ⇒ 이름이 지금 장에 없으면 **장이 내린 갈래(`retired`)인지** 확인하고 `dropped` 로 따로 낸다 ·
 *     내린 갈래도 아니면 **던진다**(모르면 터진다). `step.*` 인데 핀에 없는 키도 던진다(폴백 0).
 * @param {Array} rows 키 표 줄(`{key, …}`)
 * @param {string} from 키 표가 적힌 공간의 장(핀)
 * @param {Set<string>} retired 장이 내린 갈래 이름(`seatPlan().removed` 의 `name`)
 * @returns {{kept: Array, dropped: Array}} `kept` = 지금 주소로 옮긴 줄 · `dropped` = 내린 갈래에 붙어 버린 줄(`name` 포함)
 */
export function splitKeyAmendAddr(rows, from = CHAPTER09_BEFORE_0332, retired = retiredNames()) {
  const preKeys = keysOf({ md: from }).filter((k) => k.startsWith('step.'));
  const preTable = material(400, from).table;
  if (preTable.length !== preKeys.length) die(`핀 재료표 ${preTable.length} ≠ 키 ${preKeys.length}`);
  const curKeys = keysOf().filter((k) => k.startsWith('step.'));
  const curTable = material(400).table;
  if (curTable.length !== curKeys.length) die(`지금 재료표 ${curTable.length} ≠ 키 ${curKeys.length}`);
  const curKeyByName = new Map(curTable.map((r, i) => [r.name, curKeys[i]]));
  const kept = [];
  const dropped = [];
  for (const r of rows) {
    if (!String(r.key).startsWith('step.')) { kept.push(r); continue; }
    if (CURRENT_KEY_ORDERS.includes(r.order)) {
      if (!curKeys.includes(r.key)) die(`현재 키 공간에 없는 정정 키 — ${r.key}`);
      kept.push(r);
      continue;
    }
    const idx = preKeys.indexOf(r.key);
    if (idx < 0) die(`키 표의 걸음 키가 핀(${from === CHAPTER09_BEFORE_0332 ? '0332' : '주어진 장'}) 공간에 없다 — ${r.key}(발주 ${r.order ?? '?'})`);
    const name = preTable[idx].name;
    const now = curKeyByName.get(name);
    if (now) { kept.push(now === r.key ? r : { ...r, key: now }); continue; }
    if (!retired.has(name)) die(`이름이 지금 장에도 내린 갈래에도 없다 — ${r.key} 「${name}」(발주 ${r.order ?? '?'})`);
    dropped.push({ ...r, name });
  }
  return { kept, dropped };
}

/** 장이 내린 갈래 이름 — `seatPlan().removed`(옛 장 → 지금 장 · 이름으로 짝지은 결과). */
export function retiredNames(plan = seatPlan()) {
  return new Set(plan.removed.map((r) => r.name));
}

/** `splitKeyAmendAddr` 의 `kept` 만 — ⚠️버린 줄은 **세지 않는다**(세려면 `splitKeyAmendAddr` 를 불러라). */
export function translateKeyAmendAddr(rows, from = CHAPTER09_BEFORE_0332, retired = retiredNames()) {
  return splitKeyAmendAddr(rows, from, retired).kept;
}

export function buildSeated(stage = 'full', rows = attractRows(), plan = seatPlan()) {
  const base = build0295(stage);
  const stepFile = base.files.find((f) => f.path === 'step.json') || die('뼈대에 `step.json` 이 없다');
  const before = JSON.parse(stepFile.body);
  const oldKeys = oldStepKeys();
  const newKeys = keysOf().filter((k) => k.startsWith('step.'));
  if (newKeys.length !== plan.newRows) die(`지금 장 걸음 키 ${newKeys.length} ≠ 새 재료표 ${plan.newRows}`);
  if (oldKeys.length !== plan.oldRows) die(`옛 장 걸음 키 ${oldKeys.length} ≠ 옛 재료표 ${plan.oldRows}`);
  if (Object.keys(before).length !== oldKeys.length) die('옛 팩 걸음 키 수가 옛 장과 다르다');

  const step = {};
  const renamed = [];
  for (const m of plan.moved) {
    const from = oldKeys[m.oldN - 1];
    const to = newKeys[m.newN - 1];
    if (!(from in before)) die(`옛 팩에 없는 키다 — ${from}`);
    if (before[from] === '') die(`옛 자리가 비었다 — ${from}`);
    step[to] = before[from];
    if (from !== to) renamed.push({ from, to, name: m.name });
  }
  const removed = plan.removed.map((r) => ({ ...r, key: oldKeys[r.oldN - 1], text: before[oldKeys[r.oldN - 1]] }));
  const byId = new Map(rows.map((r) => [r.id, r]));
  const extra = newSeatRows();
  const seated = plan.seated.map((s) => {
    /* ★`0317 §4-1` — `{attract}` 밖 새 갈래는 발주 「칸 · 새 글자」 표에서 집는다(행 끝 자리 · 기존 키 번호 이동 0). */
    if (s.slot !== SLOT) {
      const x = newSeatFor(s, extra);
      const key = newKeys[s.newN - 1];
      step[key] = x.text;
      return { ...s, key, text: x.text, label: `${x.order} ${x.name}`, order: x.order };
    }
    const id = s.name.slice(`${SLOT} · `.length);
    const r = byId.get(id) || die(`앉힐 갈래의 문구가 발주에 없다 — ${s.name}`);
    const key = newKeys[s.newN - 1];
    step[key] = r.text;
    return { ...s, key, text: r.text, label: r.label };
  });
  if (Object.keys(step).length !== newKeys.length) die(`새 걸음 키 ${Object.keys(step).length} ≠ ${newKeys.length}`);
  for (const k of newKeys) if (!(k in step)) die(`새 키가 안 찼다 — ${k}`);

  /* ★★**키 표 정정은 자리를 옮긴 뒤에 온다**(2026-09-24 · `0301 §3`) —
     그 표는 **지금 팩 키**(`step.flow.1`)로 적혀 있어 `0253` 이 옮긴 **새 공간**에서만 자리가 맞는다.
     ⛔번호 표(`0295`·`0297`)와 한 통에 섞지 않는다 — 자리 공간이 다르다(`0295-pack-amend` 머리).

     ★★**이제 그 표가 `step.json` 밖으로도 간다**(2026-09-26 · `0303 §3`) — 리포트 · 타로 · 보드.
     ⇒ 줄마다 **주인 파일**을 찾고(⛔키 첫 마디로 짐작 0), **손으로 앉힌 팩**에 붙는 줄은
       이 뼈대가 **안 쓴다**(그 파일은 생성물이 아니다 · `HAND_SEATED`) — 대신 **세어서 목록으로 넘긴다**.
       ⛔조용히 빼지 않는다: 안 쓴 줄이 있다는 사실이 README 와 반환값에 남고, 잠금이 디스크를 문다. */
  const genObjs = new Map([['step.json', step]]);
  for (const f of base.files.filter((f) => f.path.endsWith('.json') && f.path !== 'step.json')) {
    genObjs.set(f.path, JSON.parse(f.body));
  }
  /* ★★**더할 키는 키 표 앞에 넣는다**(2026-10-20 · `0364 §11-4`) — 그래야 키 표가 더한 키도 덮을 수 있다
     (주인 지도 `owners` 를 더한 뒤에 짓는다). ⛔손 팩 · 생성 밖 파일 · 이미 있는 키 = 던진다(`applyKeyAdd`). */
  const keyAdded = applyKeyAdd(genObjs, keyAddRows(), HAND_SEATED.map((h) => h.file));
  const addedFiles = new Set(keyAdded.map((a) => a.file));
  const owners = new Map([...genObjs].map(([p, o]) => [p, new Set(Object.keys(o))]));
  for (const h of HAND_SEATED) {
    owners.set(h.file, new Set(Object.keys(JSON.parse(readFileSync(join(DIR, h.file), 'utf8')))));
  }
  /* ★★`0332 §3` B3 qa — 내린 갈래에 붙은 키 표 줄은 **버리고 센다**(⛔옛 키로 통과 0 · `splitKeyAmendAddr` 머리). */
  const split = splitKeyAmendAddr(keyAmendRows(), CHAPTER09_BEFORE_0332, retiredNames(plan));
  const keyDropped = split.dropped;
  const routed = routeKeyAmend(split.kept, owners);
  const keyAmended = [];
  const handAmended = [];
  for (const [path, rs] of routed) {
    if (isHandSeated(path)) { handAmended.push(...rs.map((r) => ({ ...r, file: path, n: null, slot: null }))); continue; }
    const obj = genObjs.get(path) || die(`주인 파일을 못 찾았다 — ${path}`);
    keyAmended.push(...applyKeyAmend(obj, rs).map((a) => ({ ...a, file: path })));
  }

  const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
  const files = base.files.filter((f) => f.path.endsWith('.json')).map((f) => {
    const obj = genObjs.get(f.path) || die(`뼈대 파일의 주인이 없다 — ${f.path}`);
    const body = `${JSON.stringify(sorted(obj), null, 2)}\n`;
    /* ★**안 건드린 파일은 바이트 동일이라야 한다** — 다시 써서 서식이 달라지면 그 자체가 결함이다
       (`step.json` 은 이 뼈대가 **새로 짓는** 파일이라 대조 대상이 아니다). */
    if (f.path !== 'step.json' && !routed.has(f.path) && !addedFiles.has(f.path) && body !== f.body) die(`★안 건드린 파일이 움직였다 — ${f.path}`);
    return { path: f.path, body, count: Object.keys(obj).length, filled: Object.values(obj).filter((v) => v !== '').length };
  });
  const keys = files.reduce((n, f) => n + f.count, 0);
  const filled = files.reduce((n, f) => n + f.filled, 0);
  const empty = keys - filled;
  const live = liveMeaningKeys();
  const tarot = JSON.parse(files.find((f) => f.path === 'tarot.json').body);
  /* ★**그 밖이 바이트 동일한가** — 옮긴 걸음(값 그대로) + 걸음 밖 파일 전부. */
  const carried = plan.moved.filter((m) => step[newKeys[m.newN - 1]] === before[oldKeys[m.oldN - 1]]).length;
  const otherFiles = files.filter((f) => f.path !== 'step.json');
  /* ★★**걸음 밖 파일도 이제 글자가 움직인다**(2026-09-26 · `0303 §3`) — 앞 판은 그 파일들의 키를
     **통째로** 「바이트 동일」에 더했다. 키 표가 리포트·타로로 나간 지금 그건 **거짓 수**다
     (움직인 자리를 안 움직였다고 세운다) ⇒ **갈린 자리를 뺀다**(⛔뺀 수를 조용히 두지 않는다 —
     아래 항등 `same + 앉은 것 + 키 표로 갈린 것 = 키` 가 한쪽만 움직이면 운다). */
  /* ★★**줄 ≠ 자리**(2026-09-28 · `0313 §4`) — 키 표 사슬이 **같은 키를 두 번** 갈 수 있다
     (`0313` 이 `0309`·`0301` 이 간 자리 셋을 다시 갈았다: `step.invite-instrument.8` ·
     `step.q_pend-q_crystal-q_almanac.3` · `report.r_precision.gender`). 앞 판은 **줄 수**로 빼고 더해
     항등이 407 ≠ 405 로 깨졌다(걸음 쪽 둘이 두 번 세졌다) ⇒ 빼기·항등은 **자리(파일·키)** 로 센다 ·
     줄 수(`keyAmended.length`)는 사슬 목록으로 그대로 남는다(⛔조용한 덮기 0). */
  const placeOf = (a) => `${a.file}|${a.key}`;
  const keyPlaces = new Set(keyAmended.map(placeOf)).size;
  const amendedOther = new Set(keyAmended.filter((a) => a.file !== 'step.json').map(placeOf)).size;
  /* ★★더한 키(`0364 §11-4`)는 **옛 값이 없다** — 「바이트 동일」에 세면 거짓 수다 ⇒ 뺀다
     (항등 `same + 앉은 것 + 키 표 + 더한 키 = 키` 가 따로 닫는다 · 더한 키를 키 표가 덮으면 한 번만 센다). */
  const addedPlaces = new Set(keyAdded.map((a) => `${a.file}|${a.key}`));
  const addedAmended = new Set(keyAmended.map(placeOf).filter((p) => addedPlaces.has(p))).size;
  const same = carried + otherFiles.reduce((n, f) => n + f.count, 0) - amendedOther - (addedPlaces.size - addedAmended);
  /* ★★**앉은 자리도 키 표가 덮는다**(2026-09-26 · `0303 §3`) — `{attract}` 첫 갈래가 그랬다.
     그 한 자리는 `seated` 와 `keyAmended` **양쪽에** 있다 ⇒ 항등에서 **한 번만** 세야 한다
     (⛔안 빼면 합이 키보다 **1** 크고, 그 1 이 어디서 왔는지 다음 사람이 못 찾는다). */
  const seatedAmended = new Set(keyAmended.filter((a) => a.file === 'step.json'
    && seated.some((s) => s.key === a.key)).map(placeOf)).size;
  const aAfter = seated.filter((s) => !hasPredicate(sentences(s.text)[0]));
  /* ★앉은 갈래를 출처별로 가른다 — `{attract}`(발주 `0253`) · 행 끝 새 칸(발주 `0317 §4-1`). */
  const seatedAttract = seated.filter((s) => s.slot === SLOT);
  const seatedNew = seated.filter((s) => s.slot !== SLOT);
  /* ⛔중첩 템플릿 금지(아래 README 주석) — 발주 번호 열거는 밖에서 만든다 · 백틱은 글자 코드로. */
  const TICK = String.fromCharCode(96);
  const tickList = (xs) => xs.map((o) => TICK + o + TICK).join(' · ');

  files.push({
    path: 'README.md',
    body: `# 새 팩 키 공간 (생성물 · 걸음 ${stage})\n\n> ${GENERATED}\n\n`
      + `- 키 **${keys}** = ${files.map((f) => `${f.path.replace('.json', '')} ${f.count}`).join(' · ')}\n`
      + `- 값이 든 자리 **${filled}** · 빈 자리 **${empty}**\n`
      + `- ★**타로 뜻 자리 ${live.length} 이 전부 찼습니다**(\`core\` 44 · ⓑ 62).\n`
      + '- ★★**걸음이 다 찼습니다 — 빈 자리 0.** 다음은 제품 배선(13장)입니다.\n'
      + '- ★발주 `0242` 가 문구 3 을 갈아 끼웠습니다(#22 `{q3}` · #62·#63 `{position}`).\n'
      + `- ★★**발주 \`0253\` 이 \`{attract}\` 를 ${removed.length} → ${seatedAttract.length} 으로 바꿨습니다**(용신 有無 × 희신 有無) — `
      + `걷은 키 **${removed.length}** · 앉은 키 **${seatedAttract.length}** · ⛔그 밖의 **${same}** 자리는 **값이 바이트 동일**하고 `
      + `그중 **${renamed.length}** 은 같은 행 뒤 자리라 **이름이 한 칸 당겨졌습니다**.\n`
      + `- ★★**발주 ${tickList(NEW_SEAT_ORDERS)} 이 새 칸 ${seatedNew.length} 을 행 끝에 앉혔습니다**(기존 키 번호 이동 0):\n`
      + seatedNew.map((s) => `  - \`${s.order}\` \`${s.key}\` \`${s.slot}\` ${s.name} — ★「${s.text}」\n`).join('')
      + `- ★★**발주 ${tickList(KEY_ADD_ORDERS)} 의 「더할 키」 표가 더한 키 ${keyAdded.length}**(빈 이름에만 · 대체는 키 표의 일):\n`
      + keyAdded.map((a) => `  - \`${a.order}\` \`${a.file}\` \`${a.key}\` — ★「${a.text}」\n`).join('')
      + `- 예산(써야 하는 것) = 키 − ⓐ58 = **${keys - 58}** · 걸음 예산 **${newKeys.length}**\n`
      + `- ★★**뒤 발주가 앞 발주를 대체한 자리 ${base.places + keyPlaces}** · `
      + `번호 표 사슬 **${base.amended.length}** 줄 + 키 표 **${keyAmended.length}** 줄`
      + `(⛔조용한 덮기 0 · ⛔가운데를 안 건너뛴다 · ${amendOrderList()}):\n`
      /* ⛔**중첩 템플릿 금지** — `tools/strip-strings.mjs` 가 `${…}` 안의 백틱에서 **터진다**
         (2026-09-23 실측 · `qa` 의 `stripComments` 가 「템플릿이 안 닫힌다」로 울었다). */
      + amendLines(base.amended).map((l) => `  - ${l}\n`).join('')
      + amendLines(keyAmended).map((l) => `  - ${l}\n`).join('')
      + `- ★**손으로 앉힌 팩에 붙는 정정 ${handAmended.length} 줄은 이 뼈대가 쓰지 않습니다**`
      + '(그 파일은 생성물이 아닙니다 · ⛔조용히 뺀 것이 아니라 **세어서 적습니다** · 값은 잠금이 뭅니다):\n'
      + handAmended.map((a) => `  - \`${a.order}\` \`${a.file}\` \`${a.key}\` — ★「${a.text}」\n`).join('')
      + `- ★**장이 내린 갈래에 붙은 키 표 ${keyDropped.length} 줄은 버렸습니다**`
      + '(그 갈래는 지금 장에 자리가 없습니다 · 글자는 `.Lumi_doc/retired/0288-step-keys.json` 이 듭니다 · '
      + '⛔옛 키로 남의 자리에 덮지 않습니다 · `0332 §3` B3 qa):\n'
      + keyDropped.map((a) => `  - \`${a.order}\` \`${a.key}\`(0332 직전 주소) ${a.name} — ★「${a.text}」\n`).join('')
      + '- 문장은 전부 발주에서 **파싱**해 왔습니다 — 코드가 만든 문장 0.\n'
      + `- 팩 값에 마크다운 서식 **${markupIn(tarot).length + markupIn(step).length}** — 팩 값은 화면에 그대로 나갑니다.\n\n`
      + '⚠️`contract` 는 이 디렉터리를 **아직 보지 않습니다**(13장 §6-1).\n'
      + '⚠️`vi` 뼈대는 **아직 없습니다**.\n',
    count: 0,
    filled: 0,
  });
  return {
    files, keys, filled, empty, stage, before, step, removed, seated, renamed, same, carried, aAfter,
    amended: base.amended, places: base.places, keyAmended, keyPlaces, handAmended, seatedAmended, keyDropped,
    keyAdded, keyAddedFresh: addedPlaces.size - addedAmended,
    stepBudget: newKeys.length, oldKeys, newKeys, plan,
  };
}

if (isMain(import.meta.url)) {
  const r = buildSeated();
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);

  /* ★기본은 **검사**다(0259 §6-b) — 제품에 쓰려면 `--write` 를 준다. */
  if (!process.argv.includes('--write')) {
    const bad = [];
    for (const f of r.files) {
      const p = join(DIR, f.path);
      if (!existsSync(p)) bad.push(`없다: ${f.path}`);
      else if (readFileSync(p, 'utf8') !== f.body) bad.push(`다르다: ${f.path}`);
    }
    const onDisk = existsSync(DIR) ? readdirSync(DIR) : [];
    for (const p of onDisk) {
      if (r.files.some((f) => f.path === p) || isHandSeated(p)) continue;
      bad.push(`뼈대에 없는 파일: ${p}`);
    }
    console.log(`0253 seat --check · 파일 ${r.files.length} · 디스크 ${onDisk.length} · `
      + `손으로 앉힌 팩 ${onDisk.filter(isHandSeated).length}(${HAND_SEATED.map((h) => h.file).join(' · ')}) · 어긋남 ${bad.length}`);
    if (bad.length) console.log(bad.map((b) => `  - ${b}`).join('\n'));
    process.exit(bad.length ? 1 : 0);
  }

  /* ⛔**폴더를 통째로 지우지 않는다**(`HAND_SEATED` 머리 참조) — 내가 만든 것만 갈아 끼우고,
     등재에도 없고 뼈대에도 없는 파일만 지운다(그런 파일은 `--check` 가 이미 운다). */
  mkdirSync(DIR, { recursive: true });
  for (const p of (existsSync(DIR) ? readdirSync(DIR) : [])) {
    if (r.files.some((f) => f.path === p) || isHandSeated(p)) continue;
    rmSync(join(DIR, p), { recursive: true, force: true });
  }
  for (const f of r.files) writeFileSync(join(DIR, f.path), f.body, 'utf8');

  /* ★내리는 글자를 **보존 파일**에 적는다(`0288 §1-ⓐ-2`) — ⛔버리지 않는다. */
  const retired = retiredRows(r.plan);
  mkdirSync(RETIRED_DIR, { recursive: true });
  writeFileSync(join(RETIRED_DIR, RETIRED_FILE), `${JSON.stringify({
    _생성: '`node tools/measure/0253-pack-seat.mjs --write` 가 만든 **생성물** — 손으로 고치지 마세요.',
    _무엇: '09장이 갈래를 내리면서 **자리를 잃은 글자**. 되살릴 일이 생기면 여기서 집는다(⛔버리지 않는다).',
    _주소가둘: '`디스크키` = **가장 가까운 디스크 핀**(`tools/measure/0253-pack-seat.mjs DISK_PINS` · 최신 → 과거) '
      + '주소(팩이 그 핀이 서 있던 순간 서 있던 자리) · `옛키` = `0253` 전 판본 주소. '
      + '`디스크키` 가 `null` 이면 어느 핀에도 없다(`{attract}` 옛 다섯은 `0253` 때 내려갔다 — 핀 자체가 없다).',
    _번호와자리: '★**번호로 본 고아와 자리로 본 내려감은 다르다** — 번호로는 `step.signal-interp.85~94` 가 '
      + '짝이 없지만, **자리로 보면** `0286` 회차에 내려간 것은 `13~17`(`{signal}` 궁합 끌림)·`60~64`(`{interp}` 궁합 '
      + '끌림)다. 85~94 의 글자는 **다른 주소로 옮겨 가 살아 있다**(⛔번호는 열쇠가 아니다).',
    _둘째이사: '★★**`0332`(2026-10-01) — 둘째 이사.** 궁합 ②③④ 의 `{signal}` 15 칸(`step.signal-interp.13~27`'
      + ' · 긴장·흐름·이해 각 5)이 **화면에 안 선다**(09장 §2 49행)고 장이 정해 내려갔다. 이 파일은 **누적**이다 — '
      + '`내린수`·`이전회차에내려간수`·`행`은 매 회차 **전수 다시 계산**된다(0253 전부터 지금까지 걷힌 전부 · '
      + '조용한 덮기 0). `디스크키` 가 `13~27` 인 줄이 이번 회차 몫 · `13~17`·`60~64` 가 둘(0286·0332)인 것은 '
      + '**우연한 번호 겹침**이다(다른 때 다른 뜻으로 그 번호를 썼다 — `글자` 칸이 서로 다르다).',
    내린수: retired.filter((x) => x.디스크키).length,
    이전회차에내려간수: retired.filter((x) => !x.디스크키).length,
    행: retired,
  }, null, 2)}\n`, 'utf8');

  const d = duplicatePairs(r);
  console.log('');
  say('★걷은 키', r.removed.length);
  for (const x of r.removed) console.log(`   #${x.oldN} ${x.key}  「${x.text}」`);
  say('★앉은 키', r.seated.length);
  for (const x of r.seated) console.log(`   #${x.newN} ${x.key}  ${x.label} → 「${x.text}」`);
  say('★대체 자리 · 사슬', `자리 ${r.places} · 사슬 ${r.amended.length} 줄`);
  for (const line of amendLines(r.amended)) console.log(`   ${bare(line)}`);
  say('⛔그 밖 값 바이트 동일', r.same);
  say('   이름이 한 칸 당겨진 키', r.renamed.length);
  say('키', r.keys);
  say('★항등', `${r.keys} = 값 ${r.filled} + 빈 ${r.empty} → ${r.filled + r.empty === r.keys ? '닫힌다' : '⛔안 닫힌다'}`);
  say('걸음 예산(지금 장이 다시 센다)', r.stepBudget);
  say('서식', markupIn(r.step).length);
  say('앉힌 뒤 A(첫 문장 서술어 없음)', r.aAfter.length);
  say('★1-d 전수 — 훑은 값', d.scanned);
  say('   글자가 같은 쌍', `${d.pairs.length}  (0 이라야 한다)`);
  for (const p of d.pairs) console.log(`   ⛔ ${p.keys.join(' ↔ ')}  「${p.text}」`);
  say('산출', 'content/ko/_v2/');
  console.log('');
  console.log(d.pairs.length || r.aAfter.length || r.empty ? '⛔FAIL' : 'PASS');
}
