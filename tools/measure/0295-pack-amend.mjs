/**
 * 0295 조건 ① — ★★**뒤 발주의 같은 번호·슬롯이 앞 발주를 대체한다**(⛔조용한 덮기 0 · 파싱만).
 *
 * ★**왜 새 층인가**(`0294` 감독자리 ⓐ): 팩 값은 **발주 파싱**에서 온다. 09장 §2-e 가 `{q_pend}` 글자를
 *   고쳤지만 장은 **규칙**이지 팩 원본이 아니다(`0295 §1`) ⇒ 원본은 **뒤 발주의 표**다.
 *   앞선 층이 셋인데 **하나도 이 일을 못 한다**:
 *   · `0238-pack-seat` = **빈 자리에만** 앉힌다(값이 있으면 던진다) ⇒ 정정을 못 한다.
 *   · `0242-pack-patch` = 갈아 끼우지만 발주가 **옛 글자를 같이 적어야** 한다(표 머리 `# · 키 · 옛 · 새`) ·
 *     `0295` 의 표는 `# · 슬롯 · 글자` 뿐이다 ⇒ 그 문법이 아니다.
 *   · `0253-pack-seat` = **자리**를 옮긴다(글자는 안 만진다).
 *   ⇒ 이 자가 **네 번째 층**으로 선다: 앞 발주가 앉힌 자리에 **뒤 발주가 적은 글자**를 덮되,
 *     **덮은 목록을 산출에 찍는다**(⛔조용한 덮기 0 · `0295 §7`).
 *
 * ★★**무엇이 열쇠인가 — 번호 **와** 슬롯 둘 다다.**
 *   번호만 보면 장이 갈래를 하나 내렸을 때 **다른 행을 덮는다**(`0295 §4` 틀리면 ①).
 *   ⇒ 발주가 적은 슬롯이 **재료표 그 번호의 슬롯과 같아야** 덮는다. 다르면 ⛔**던진다**(폴백 0).
 *   ⚠️번호의 자리 공간은 **옛 장**이다(`0253-chapter-pin` · `0238-order-copy.stepKeys()` 와 같은 공간).
 *
 * ★**정정은 쌓인다** — `AMEND_ORDERS` 는 **차례**다. 같은 (번호 · 슬롯)을 두 발주가 적으면
 *   **뒤가 이긴다**(앞의 정정도 목록에 남는다 — 덮인 사실이 사라지지 않는다).
 *
 * ⚠️★**안 보는 것**: 문장이 **좋은가**(감독 자리) · 오탈자(⛔안 고친다 · 값으로 묻는다) ·
 *   발주가 **적어야 했는데 안 적은** 정정 · `vi` · 제품 배선(13장).
 *
 * 실행: node tools/measure/0295-pack-amend.mjs
 *   ⛔이 자는 디스크에 **안 쓴다** — 디스크 주인은 `content/ko/_v2/` 를 쥔 `0253-pack-seat` 하나다.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { buildPatched as build0242, plain, DIR } from './0242-pack-patch.mjs';
import { orderPath, stepKeys } from './0238-order-copy.mjs';
import { material } from './0234-step-material.mjs';
import { CHAPTER09_BEFORE_0253 } from './0253-chapter-pin.mjs';
import { tablesOf } from './0226-table-cells.mjs';
import { markupIn } from './0222-order-copy.mjs';
import { isMain } from '../_is-main.mjs';

export { DIR };

const die = (msg) => { throw new Error(`0295-pack-amend: ${msg}`); };

/**
 * ★**정정을 내는 발주 — 차례대로**(⛔글자를 여기 적지 않는다 · 발주 파일에서 파싱한다).
 *
 * ★★**가운데를 건너뛰지 않는다**(2026-09-23 · `0297 §1`): 같은 (번호 · 슬롯)을 두 발주가 적으면
 *   **둘 다 목록에 남는다** — `0238 → 0295 → 0297` 이 **사슬로** 보인다. 뒤가 이기지만
 *   앞이 **무엇을 무엇으로 바꿨는지**가 사라지면 그게 곧 「조용한 덮기」다.
 */
export const AMEND_ORDERS = Object.freeze(['0295', '0297']);

/**
 * ★★**두 번째 표 꼴 — 「키 · 새 글자」**(2026-09-24 · `0301 §3`).
 *
 * ⚠️★**자리 공간이 다르다**: `AMEND_ORDERS` 의 표는 `# · 슬롯 · 글자`(발주 번호 = **옛 장** 230 자리)이고,
 *   이 표는 **지금 팩 키**(`step.flow.1` — `0253` 이 옮긴 뒤의 219 자리)를 그대로 쓴다.
 *   ⇒ 그래서 **붙는 자리가 다르다**: 번호 표는 `0253` **앞**(옛 공간) · 키 표는 `0253` **뒤**(새 공간).
 *   ⛔한 통에 섞으면 같은 이름이 두 자리를 가리켜 **조용히 다른 줄을 덮는다**.
 *
 * ★키로 적으면 번호·슬롯 짝을 댈 일이 없다 — **키가 곧 자리**다(장이 갈래를 내려도 안 밀린다).
 */
/* ★`0315 §4` 표(2026-09-29) — 「키 · 지금 · 새 글자 · 참의 근거」 · 키 칸 주석 · 팩 밖 줄 0 — `0313` 과 같은 꼴(파서 무변경).
   ★같은 판정 `§12-1` 이 **둘째 키 표**(「키 · 지금 · 새 글자」 · `tarot.*` 6)를 더했다 — 한 발주 안의 표 둘을 다 읽는다(파서 무변경 · `routeKeyAmend` 가 tarot.json 으로 보낸다). */
/* ★`0317 §4-2`·`§4-3`(2026-09-29) — 표 둘: 「키 · 지금 · 새 글자 · 참의 근거」(step 넷) · 「키 · 새 글자」(tarot 서른일곱) — 두 꼴 다 기존 파서가 읽는다(파서 무변경).
   같은 판정의 「칸 · 새 글자」 표(§4-1 새 칸 둘)는 이 층이 아니다 — 머리가 「키」가 아니라 건너뛴다 · 그 표는 `0253-pack-seat` `NEW_SEAT_ORDERS` 가 앉힌다. */
/* ★`0319 §4-1`·`§4-2`·`§4-3`(2026-09-29) — 표 셋 다 「키 · 지금 · 새 글자」(step 둘 · tarot 넷 = 여섯) — 기존 파서가 읽는다(파서 무변경).
   `step.signal-interp.54` 는 `0315 → 0317 → 0319` 세 번째 갈음이다(사슬로 남는다 · 뒤가 이긴다). */
/* ★`0342 §4`(2026-10-09) — 표 하나 「키 · 지금 · 새 글자」(step 한 셀 · `.17`) — 기존 파서가 읽는다(파서 무변경). */
/* ★`0360 §11-8`(2026-10-15) — 표 하나 「키 · 지금 · 새 글자」(step 한 셀 · `step.precisionNote-fillLater.3`) — 기존 파서가 읽는다(파서 무변경). */
/* ★`0364 §11-3`(2026-10-20) — 표 하나 「키 · 지금 · 새 글자」(report 한 셀 · `report.r_precision.3`) — 기존 파서가 읽는다(파서 무변경).
   같은 판정 §11-4 의 「칸 · 새 글자」(걸음 새 칸 · `0253-pack-seat` `NEW_SEAT_ORDERS`) · 「더할 키 · 파일 · 글자」(리포트 새 키 · 아래 `KEY_ADD_ORDERS`)는
   머리 첫 칸이 「키」가 아니라 이 층이 안 집는다(⛔이 층은 **대체만** — 팩에 없는 키는 `applyKeyAmend` 가 던진다). */
/* ★`0366 §18-3`(2026-10-26) — 표 하나 키 · 지금 · 새 글자 · step 한 셀 · 파서 무변경(`step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1.1`). */
/* ★`0440 §3-4`(2026-11-22) — 표 하나 키 · 지금 · 새 글자 · step 네 셀 · 첫 줄 = 0332 핀 주소 .53(디스크 .38) · 파서 무변경. */
/* ★`0447 §3`(2026-11-24) — 표 하나 키 · 지금 · 새 글자 · step 한 셀(`step.position-cardName.3` 「다음」→「앞으로」 · 0445 §1) · 핀 주소 = 디스크 키(밀림 0) · 파서 무변경. */
/* 0449 §3 · cross 총평 4 셀 · 지금 · 새 글자 · 파서 무변경 */
// W1은 .Lumi_doc 불변 지시로 docs의 정정표를 사용한다. 현재 키 공간임을 명시한다.
export const CURRENT_KEY_ORDERS = Object.freeze(['0451-today', '0451-couple', '0451-w3', '0451-w8', '0478', '0480']);
export const keyAmendPath = (seq) => seq === '0480' ? new URL('../../docs/copy-113o-amend.md', import.meta.url) : seq === '0478' ? new URL('../../docs/copy-113m-amend.md', import.meta.url) : seq === '0451-w8' ? new URL('../../docs/copy-w8-1201-amend.md', import.meta.url) : seq === '0451-today'
  ? new URL('../../docs/copy-today-1201-amend.md', import.meta.url)
  : seq === '0451-w3' ? new URL('../../docs/copy-today-1201-r3-amend.md', import.meta.url) : seq === '0451-couple' ? new URL('../../docs/copy-couple-1201-amend.md', import.meta.url) : orderPath(seq);
export const KEY_AMEND_ORDERS = Object.freeze(['0301', '0303', '0309', '0313', '0315', '0317', '0319', '0342', '0360', '0364', '0366', '0440', '0447', '0449', '0451-today', '0451-couple', '0451-w3', '0451-w8', '0478', '0480']);

/**
 * ★★**더할 키를 내는 발주 — 차례대로**(2026-10-20 · `0364 §11-4`).
 *
 * ⚠️★**바꾸는 출처와 더하는 출처는 다른 자리다**(`0364 §11-1` B): 키 표(`KEY_AMEND_ORDERS`)는 **대체만** 하고
 *   (팩에 없는 키 → 던진다), 걸음 새 칸은 재료표가 앉히는 자리(`0253-pack-seat` `NEW_SEAT_ORDERS`)다.
 *   리포트 새 키는 그 둘 어디에도 못 앉는다 ⇒ 발주의 **「더할 키 · 파일 · 글자」** 표가 출처다
 *   (`0220-pack-skeleton.mjs:80` 「넣을 자리가 이미 있다」 넣기 규율을 발주 파일에서 읽는 꼴로).
 * ⛔글자를 여기 적지 않는다 — 발주 파일에서 파싱한다.
 */
export const KEY_ADD_ORDERS = Object.freeze(['0364']);

/**
 * 발주의 **「더할 키 · 파일 · 글자」 표** — 머리 첫 칸이 「더할 키」(「키」가 아니어서 키 표 파서가 안 집는다).
 * ⛔절 제목을 안 믿는다 — **표 머리**를 본다. 표를 못 찾으면 **부르는 쪽**(`keyAddRows`)이 던진다.
 * ⚠️이것은 「문자열을 구조로 해석하는 코드」다(CLAUDE.md 규율) — 뮤테이션 대조는 `0295-amend.test.mjs` A20.
 * @param {string} md 발주 본문
 */
export function keyAddTables(md) {
  const out = [];
  for (const t of tablesOf(md).tables) {
    if (strip(t.header[0]) !== '더할 키') continue;
    if (strip(t.header[1] || '') !== '파일' || strip(t.header[2] || '') !== '글자') {
      die(`「더할 키」 표 머리가 「더할 키 · 파일 · 글자」 가 아니다 — ${t.header.map(strip).join(' · ')}`);
    }
    const rows = [];
    for (const r of t.rows.slice(2)) {
      const tick = /^\s*\*{0,2}`([^`]+)`/.exec(String(r.cells[0]));
      const key = tick ? tick[1].trim() : strip(r.cells[0]);
      const file = strip(r.cells[1]);
      const text = plain(r.cells[2]);
      if (!/^[a-z][A-Za-z0-9_.-]*$/.test(key)) die(`팩 키 꼴이 아니다 — 「${key}」(줄 ${r.line})`);
      if (!/^[a-z0-9_-]+\.json$/.test(file)) die(`파일 칸이 팩 파일 꼴이 아니다 — 「${file}」 ${key}(줄 ${r.line})`);
      if (!text) die(`글자가 비었다 — ${key}(줄 ${r.line})`);
      rows.push({ key, file, text, line: r.line });
    }
    out.push({ at: t.at, rows });
  }
  return out;
}

/**
 * 더할 키 전수 — 발주 차례대로. ⛔표를 못 찾으면 던진다 · ⛔한 발주 안 같은 키 둘이면 던진다.
 * @param {string[]} orders 발주 번호
 * @param {(seq: string) => string} read 발주 본문 읽기(뮤테이션 대조가 갈아 끼운다)
 */
export function keyAddRows(orders = KEY_ADD_ORDERS, read = (seq) => readFileSync(orderPath(seq), 'utf8')) {
  const out = [];
  for (const seq of orders) {
    const tables = keyAddTables(read(seq));
    if (!tables.length) die(`발주 ${seq} 에서 더할 키 표(\`더할 키 · 파일 · 글자\`)를 못 찾았다`);
    const seen = new Set();
    for (const r of tables.flatMap((t) => t.rows)) {
      if (seen.has(r.key)) die(`발주 ${seq} 안에서 더할 키가 두 번 나온다 — ${r.key}`);
      seen.add(r.key);
      out.push({ ...r, order: seq });
    }
  }
  return out;
}

/**
 * ★더할 키를 **생성 파일**에 넣는다 — ⛔파일 칸이 생성 파일이 아니면 던진다(손으로 앉힌 팩 포함) ·
 *   ⛔키가 이미 있으면 던진다(대체는 키 표의 일이다 · 조용한 덮기 0) · ⛔어느 팩 파일에든 이미 있으면 던진다(주인 둘 0).
 * @param {Map<string, object>} genObjs 생성 파일 → 객체(제자리에서 바뀐다)
 * @param {Array} rows `keyAddRows()`
 * @param {string[]} handFiles 손으로 앉힌 팩 파일 이름(`HAND_SEATED`)
 * @returns {Array} 더한 줄(`{order, key, file, text}`)
 */
export function applyKeyAdd(genObjs, rows, handFiles = []) {
  const done = [];
  for (const r of rows) {
    if (handFiles.includes(r.file)) die(`★손으로 앉힌 팩에는 더하지 않는다 — ${r.file} ${r.key}(발주 ${r.order} · 그 파일은 생성물이 아니다)`);
    const obj = genObjs.get(r.file);
    if (!obj) die(`★파일 칸이 생성 파일이 아니다 — ${r.file} ${r.key}(발주 ${r.order})`);
    const owner = [...genObjs].filter(([, o]) => r.key in o).map(([p]) => p);
    if (owner.length) die(`★키가 이미 있다 — ${r.key}(${owner.join(', ')} · 발주 ${r.order} · 더할 키는 빈 이름에만 선다)`);
    obj[r.key] = r.text;
    done.push({ ...r });
  }
  return done;
}

/**
 * ★★**키 표 안의 팩 밖 줄**(2026-09-28 · `0313 §4`) — 그 표는 팩 키 9 에 **팩이 아닌 줄 둘**을 같이 적었다:
 *   `v2steps.crystalFrame`(i18n 틀 · 층 슬롯) · 「도구 이름 넷」(09장 154행 글자 · i18n).
 *   ⇒ 이 자는 **팩만** 덮는다. 팩 밖 줄은 **이름으로 적고 개수를 센다**(⛔조용한 건너뜀 0 · 상위 조항 5):
 *   ⛔목록에 없는 팩 밖 줄은 `routeKeyAmend` 가 「팩에 없는 키」로 던진다 · 목록에 있는데 표에 없으면 던진다(썩은 예외 0).
 *   `head` = 키 칸의 첫 백틱 토막(없으면 칸 글자 전체)의 **앞머리**다.
 */
export const KEY_AMEND_NOT_PACK = Object.freeze({
  '0313': Object.freeze([
    Object.freeze({ head: 'v2steps.crystalFrame', why: 'i18n 틀(층 슬롯 {layer}) — 팩 아님 · web 이 LAYER_KEY 로 채운다' }),
    Object.freeze({ head: '도구 이름 넷', why: '09장 154행 글자 — 팩 아님 · i18n 키' }),
  ]),
  // 0449 §4 두 줄은 i18n 문장으로 팩 밖에서 처리한다(행 1 범위 제외 · 파서 무변경).
  '0449': Object.freeze([
    Object.freeze({ head: 'personDetail.sparkGrowing', why: '0449 §4 i18n 캡션 — 팩 아님' }),
    Object.freeze({ head: 'personDetail.sparkResting', why: '0449 §4 i18n 캡션 — 팩 아님' }),
  ]),
});

/**
 * ★★**키 표는 이제 `step.json` 밖으로도 간다**(2026-09-26 · `0303 §3`) — 그 표에는
 *   `board.pairNone` · `report.r_today.*` · `tarot.*` 가 섞여 있다.
 *
 * ⛔**키 첫 마디로 파일을 짐작하지 않는다** — `board.pairNone` 이 `board.json` 인 것은 **우연**이고
 *   `step.signal-interp.18` 이 `step.json` 인 것도 규약이 아니다(파일 이름과 키 이름은 다른 축이다).
 *   ⇒ **누가 그 키를 가지고 있나**로 가른다. 주인이 **없으면 던지고**, **둘이어도 던진다**.
 * @param {string} dir 팩 디렉터리
 * @returns {Map<string, Set<string>>} 파일 → 그 파일이 가진 키
 */
export function packKeyOwners(dir = DIR) {
  const out = new Map();
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.json'))) {
    out.set(f, new Set(Object.keys(JSON.parse(readFileSync(join(dir, f), 'utf8')))));
  }
  if (!out.size) die(`팩에서 파일을 하나도 못 읽었다 — ${dir}`);
  return out;
}

/**
 * ★정정 줄을 **주인 파일**로 가른다 — ⛔짐작 0 · ⛔조용한 누락 0.
 * @param {Array} rows `keyAmendRows()`
 * @param {Map<string, Set<string>>} owners 파일 → 키 집합
 * @returns {Map<string, Array>} 파일 → 그 파일에 붙는 줄
 */
export function routeKeyAmend(rows, owners) {
  const byFile = new Map();
  for (const r of rows) {
    const mine = [...owners.entries()].filter(([, keys]) => keys.has(r.key)).map(([p]) => p);
    if (!mine.length) die(`팩에 없는 키다 — ${r.key}(발주 ${r.order} · 표 결함이면 적고 올려라)`);
    if (mine.length > 1) die(`키가 파일 ${mine.length} 곳에 있다 — ${r.key}(${mine.join(', ')})`);
    if (!byFile.has(mine[0])) byFile.set(mine[0], []);
    byFile.get(mine[0]).push(r);
  }
  return byFile;
}

/**
 * ★**발주 산문에서 낫표 글자를 집는다** — ⛔글자를 코드에 베껴 적지 않는다.
 *
 * ⚠️★**이것은 「문자열을 구조로 해석하는 코드」다**(CLAUDE.md 규율) ⇒ ① 뮤테이션 대조를 같은 커밋에
 *   넣고 ② **모르면 터진다**(못 찾거나 둘이면 던진다 · 폴백 0).
 * @param {string} md 발주 본문
 * @param {string} needle 그 낫표 안에 반드시 들어 있어야 하는 토막
 */
export function pickQuote(md, needle) {
  const hits = [...String(md).matchAll(/「([^「」]+)」/g)].map((m) => m[1]);
  const mine = [...new Set(hits.filter((h) => h.includes(needle)))];
  if (!mine.length) die(`발주에서 「…${needle}…」 낫표를 못 찾았다`);
  if (mine.length > 1) die(`낫표가 ${mine.length} 개다 — 「${mine.join('」 · 「')}」`);
  return mine[0];
}

const strip = (s) => String(s).replace(/[*★⛔⚠️`]/g, '').trim();

/**
 * 뒤 발주의 **정정 표** — 머리가 `# · 슬롯 · 글자`.
 * ⛔절 제목을 안 믿는다 — **표 머리**를 본다(`0238`·`0242` 와 같은 규율).
 */
export function amendTables(md) {
  const out = [];
  for (const t of tablesOf(md).tables) {
    if (strip(t.header[0]) !== '#') continue;
    if (strip(t.header[1]) !== '슬롯') continue;
    if (strip(t.header[2]) !== '글자') continue;
    const rows = [];
    for (const r of t.rows.slice(2)) {
      const n = Number(String(r.cells[0]).trim());
      if (!Number.isInteger(n) || n < 1 || n > 230) die(`번호가 1..230 이 아니다 — ${r.cells[0]}(줄 ${r.line})`);
      const slot = strip(r.cells[1]);
      const text = plain(r.cells[2]);
      if (!slot) die(`슬롯 칸이 비었다 — #${n}(줄 ${r.line})`);
      if (!text) die(`글자가 비었다 — #${n}(줄 ${r.line})`);
      rows.push({ n, slot, text, line: r.line });
    }
    out.push({ at: t.at, rows });
  }
  return out;
}

/**
 * ★**번호 · 슬롯 둘 다** 재료표와 맞는가 — 맞으면 정정 한 줄, 아니면 **던진다**.
 *   ⛔하나라도 어긋나면 폴백 없이 던진다(틀린 행을 조용히 덮는 것이 이 자가 막으려는 병이다).
 */
export function amendRows(orders = AMEND_ORDERS, table = material(400, CHAPTER09_BEFORE_0253).table) {
  if (table.length !== 230) die(`재료표가 230 행이 아니다 — ${table.length}`);
  const out = [];
  for (const seq of orders) {
    const md = readFileSync(orderPath(seq), 'utf8');
    const tables = amendTables(md);
    if (!tables.length) die(`발주 ${seq} 에서 정정 표(\`# · 슬롯 · 글자\`)를 못 찾았다`);
    const rows = tables.flatMap((t) => t.rows);
    const seen = new Set();
    for (const r of rows) {
      if (seen.has(r.n)) die(`발주 ${seq} 안에서 번호가 두 번 나온다 — #${r.n}`);
      seen.add(r.n);
      const want = table[r.n - 1].slot;
      if (r.slot !== want) die(`★번호와 슬롯이 안 맞는다 — #${r.n}(줄 ${r.line}) 발주 \`${r.slot}\` ≠ 재료표 \`${want}\``);
      out.push({ ...r, order: seq });
    }
  }
  return out;
}

/**
 * 뒤 발주의 **키 표** — 머리가 `키 · 새 글자`(`0301 §3`).
 * ⛔절 제목을 안 믿는다 — **표 머리**를 본다.
 */
export function keyAmendTables(md, skip = null) {
  const out = [];
  for (const t of tablesOf(md).tables) {
    if (strip(t.header[0]) !== '키') continue;
    /* ★★**세 번째 표 꼴 — 「키 · 지금 · 바꿀 글자」**(2026-09-28 · `0309 §2-2-3`).
       옛 글자를 **같이** 적은 표다 ⇒ 덮기 전에 팩 값이 그 「지금」 칸과 **같아야** 한다(`was`).
       ⛔다르면 `applyKeyAmend` 가 던진다 — 표를 쓴 뒤 팩이 움직였으면 그 사실을 조용히 덮지 않는다. */
    /* ★`0313 §4` 는 셋째 칸 머리를 「새 글자」로 적었다(`0309` 는 「바꿀 글자」) — 둘 다 같은 꼴이다. */
    const withWas = strip(t.header[1]) === '지금' && /^(바꿀|새)/.test(strip(t.header[2] || ''));
    if (!withWas && !/^새/.test(strip(t.header[1]))) continue;
    const rows = [];
    for (const r of t.rows.slice(2)) {
      /* ★키 칸에 **주석이 붙는다**(`0313`: 「`step.invite-instrument.4`(만세력 ① 초대)」) — 첫 백틱 토막이 키다.
         백틱이 없으면 옛 꼴(칸 전체가 키). ⛔괄호를 정규식으로 깎지 않는다(주석 꼴이 바뀌면 조용히 틀린다). */
      const tick = /^\s*\*{0,2}`([^`]+)`/.exec(String(r.cells[0]));
      const key = tick ? tick[1].trim() : strip(r.cells[0]);
      if (skip && skip(key, r)) continue;
      const text = plain(r.cells[withWas ? 2 : 1]);
      /* 키에는 **대문자가 섞인다**(`step.precisionNote-fillLater.2`) — 꼴만 보고 뜻은 안 본다. */
      if (!/^[a-z][A-Za-z0-9_.-]*$/.test(key)) die(`팩 키 꼴이 아니다 — 「${key}」(줄 ${r.line})`);
      if (!text) die(`글자가 비었다 — ${key}(줄 ${r.line})`);
      if (withWas) {
        const was = plain(r.cells[1]);
        if (!was) die(`「지금」 칸이 비었다 — ${key}(줄 ${r.line})`);
        rows.push({ key, text, was, line: r.line });
      } else rows.push({ key, text, line: r.line });
    }
    out.push({ at: t.at, rows });
  }
  return out;
}

/**
 * ★**키 표가 덮은 키 집합** — 앞 회차 잠금들이 **소유권을 넘길 때** 이 이름으로 받는다.
 * ⛔키 목록을 잠금 파일에 손으로 베껴 적지 않는다(사본이 썩는다 · `TAKEN_0236` 선례).
 * @param {string[]} orders 어느 발주의 표인가(기본은 전부)
 */
export const keyAmendedKeys = (orders = KEY_AMEND_ORDERS) => new Set(keyAmendRows(orders).map((r) => r.key));

/**
 * ★★**생성물 ↔ 디스크** — 키 표가 **덮은 자리는 빼고** 견준다(소유권이 넘어갔다).
 *
 * ★**왜 파일 통째 바이트가 아닌가**(2026-09-26 · `0303 §3`): 앞 판의 앞선 층 잠금 여섯은
 *   `report.json`·`tarot.json` 을 **통째 바이트**로 물었다. 키 표가 `step.json` 밖으로 나가자
 *   여섯이 한꺼번에 빨개졌다 — 그런데 그건 **결함이 아니라 소유권 이동**이다.
 *   ⇒ **키마다** 대고, 넘긴 자리와 든 자리를 **따로 센다**(합만 닫으면 둘이 뒤바뀌어도 초록이다).
 *
 * ⚠️**이 자가 안 보는 것**: 값이 **왜** 달라졌나(표가 맞는지는 부르는 쪽이 `notEqual` 로 문다) ·
 *   `.json` 이 아닌 산출(README 등).
 * @param {Array} files 생성물 `{path, body}`
 * @param {object} opt `dir` 팩 자리 · `taken` 넘어간 키 집합 · `skip` 견주지 않을 경로(사유는 부르는 쪽 주석)
 */
export function diskHandoff(files, { dir = DIR, taken = keyAmendedKeys(), skip = [], addedKeys = keyAddedKeys() } = {}) {
  const held = [];
  const handed = [];
  const diff = [];
  /* ★★**더한 키**(2026-10-20 · `0364 §11-4`) — 앞 판 생성물에는 **없고** 디스크에만 있는 키 중 「더할 키」 표가 넣은 것.
     키 표(대체)와 같은 소유권 이동이다 ⇒ 키 공간 대조에서 빼고 **이름으로 따로 센다**(⛔조용히 빼지 않는다 · 반환 `added`).
     ⛔표에 없는 키가 디스크에만 있으면 여전히 「키 공간이 다르다」로 던진다. */
  const added = [];
  let compared = 0;
  for (const f of files) {
    if (skip.includes(f.path) || !f.path.endsWith('.json')) continue;
    compared += 1;
    const mine = JSON.parse(f.body);
    const onDisk = JSON.parse(readFileSync(join(dir, f.path), 'utf8'));
    const keysMine = Object.keys(mine).sort();
    const addedHere = Object.keys(onDisk).filter((k) => !(k in mine) && addedKeys.has(k));
    added.push(...addedHere.map((k) => ({ file: f.path, key: k, now: onDisk[k] })));
    const keysDisk = Object.keys(onDisk).filter((k) => !addedHere.includes(k)).sort();
    /* ⛔가름자를 **타이핑한 이스케이프로 적지 않는다** — 실측으로 두 번 진짜 바이트가 박혔다. */
    const SEP = String.fromCharCode(1);
    if (keysMine.join(SEP) !== keysDisk.join(SEP)) die(`키 공간이 디스크와 다르다 — ${f.path}`);
    for (const [k, v] of Object.entries(mine)) {
      if (taken.has(k)) { handed.push({ file: f.path, key: k, was: v, now: onDisk[k] }); continue; }
      if (onDisk[k] === v) held.push(k);
      else diff.push({ file: f.path, key: k, mine: v, disk: onDisk[k] });
    }
  }
  return { held, handed, diff, compared, added };
}

/** ★「더할 키」 표가 넣은 키 집합 — 앞 회차 잠금이 소유권을 넘길 때 이 이름으로 받는다(⛔손 사본 0 · `keyAmendedKeys` 짝). */
export const keyAddedKeys = (orders = KEY_ADD_ORDERS) => new Set(keyAddRows(orders).map((r) => r.key));

/** 키 표 전수 — 차례가 곧 우선순위(뒤가 이긴다). */
export function keyAmendRows(orders = KEY_AMEND_ORDERS) {
  const out = [];
  for (const seq of orders) {
    const notPack = KEY_AMEND_NOT_PACK[seq] || [];
    const hit = new Map(notPack.map((x) => [x.head, 0]));
    const skip = notPack.length
      ? (key) => { const x = notPack.find((n) => key.startsWith(n.head)); if (!x) return false; hit.set(x.head, hit.get(x.head) + 1); return true; }
      : null;
    const tables = keyAmendTables(readFileSync(keyAmendPath(seq), 'utf8'), skip);
    if (!tables.length) die(`발주 ${seq} 에서 키 표(\`키 · 새 글자\`)를 못 찾았다`);
    for (const [head, n] of hit) if (n !== 1) die(`★팩 밖 줄 「${head}」 이 발주 ${seq} 표에 ${n} 번 있다(1 이어야 한다 · 썩은 예외 또는 겹침)`);
    const rows = tables.flatMap((t) => t.rows);
    const seen = new Set();
    for (const r of rows) {
      if (seen.has(r.key)) die(`발주 ${seq} 안에서 키가 두 번 나온다 — ${r.key}`);
      seen.add(r.key);
      out.push({ ...r, order: seq });
    }
  }
  return out;
}

/**
 * ★키 표 정정 — **지금 팩 키 공간**에서. 같은 잣대(⛔조용한 덮기 0 · 빈 자리 0).
 * @param {object} step 팩 파일 하나의 객체(제자리에서 바뀐다 · `routeKeyAmend` 가 고른 주인)
 */
export function applyKeyAmend(step, rows) {
  const done = [];
  for (const r of rows) {
    if (!(r.key in step)) die(`팩에 없는 키다 — ${r.key}(발주 ${r.order} · 표 결함이면 적고 올려라)`);
    if (step[r.key] === '') die(`**빈 자리**다 — ${r.key}(이 층은 **대체**다)`);
    if (step[r.key] === r.text) die(`★덮을 것이 없다 — ${r.key}(글자가 이미 같다)`);
    /* ★「지금」 칸이 있는 표(`0309`)는 **팩 값이 그 글자일 때만** 덮는다. */
    if (r.was !== undefined && step[r.key] !== r.was) {
      die(`★표의 「지금」이 팩과 다르다 — ${r.key}(발주 ${r.order}) 팩 「${step[r.key]}」 ≠ 표 「${r.was}」`);
    }
    done.push({ ...r, n: null, slot: null, from: step[r.key], to: r.text });
    step[r.key] = r.text;
  }
  return done;
}

/**
 * ★정정 — **값이 있는 자리에만**. 앞 발주가 앉힌 글자를 **목록과 함께** 덮는다.
 * @param {object} step `step.json` 객체(제자리에서 바뀐다)
 * @param {Array} rows `amendRows()` — **차례**가 곧 우선순위(뒤가 이긴다)
 * @param {string[]} keys `step.*` 키 230(옛 장 차례)
 */
export function applyAmend(step, rows, keys) {
  const done = [];
  for (const r of rows) {
    const key = keys[r.n - 1];
    if (!key) die(`번호 #${r.n} 에 맞는 \`step.*\` 키가 없다`);
    if (!(key in step)) die(`팩에 없는 키다 — ${key}(발주 ${r.order} #${r.n})`);
    if (step[key] === '') die(`**빈 자리**다 — ${key}(발주 ${r.order} #${r.n} · 이 층은 **대체**다 · 채우기는 \`0238\`)`);
    if (step[key] === r.text) die(`★덮을 것이 없다 — ${key}(발주 ${r.order} #${r.n} · 글자가 이미 같다)`);
    done.push({ ...r, key, from: step[key], to: r.text });
    step[key] = r.text;
  }
  return done;
}

export function buildAmended(stage = 'full', rows = amendRows()) {
  const base = build0242(stage);
  const stepFile = base.files.find((f) => f.path === 'step.json') || die('뼈대에 `step.json` 이 없다');
  const before = JSON.parse(stepFile.body);
  const keysBefore = Object.keys(before).length;

  const step = JSON.parse(JSON.stringify(before));
  const amended = applyAmend(step, rows, stepKeys());

  if (Object.keys(step).length !== keysBefore) die('걸음 키 수가 움직였다');
  const touched = Object.keys(step).filter((k) => step[k] !== before[k]);
  const wanted = new Set(amended.map((a) => a.key));
  const stray = touched.filter((k) => !wanted.has(k));
  if (stray.length) die(`발주 밖의 자리가 움직였다 — ${stray.join(', ')}`);
  /* ★같은 키를 두 발주가 덮으면 `amended` 는 둘, 움직인 자리는 하나다 ⇒ **키 집합**으로 견준다. */
  if (touched.length !== wanted.size) die(`움직인 자리가 ${wanted.size} 이 아니다 — ${touched.length}`);
  const emptied = Object.keys(step).filter((k) => step[k] === '' && before[k] !== '');
  if (emptied.length) die(`빈 자리가 생겼다 — ${emptied.join(', ')}`);
  /* ★★**행 수와 자리 수는 다른 축이다**(2026-09-23 · `0297` 이 같은 자리를 두 번 고쳤다) —
     사슬이 길어져도 **바뀐 자리**는 하나다. ⛔한 수로 뭉치면 산수가 조용히 음수가 된다(실측 −1). */
  const places = wanted.size;

  const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
  const files = base.files.filter((f) => f.path.endsWith('.json')).map((f) => {
    if (f.path !== 'step.json') return f;
    const body = `${JSON.stringify(sorted(step), null, 2)}\n`;
    return { path: f.path, body, count: Object.keys(step).length, filled: Object.values(step).filter((v) => v !== '').length };
  });
  const keys = files.reduce((n, f) => n + f.count, 0);
  const filled = files.reduce((n, f) => n + f.filled, 0);
  /* ★**415 가 바이트 동일인가** — 덮은 하나 말고는 한 글자도 안 움직였다는 것을 **수로** 낸다.
     ⚠️`before` 는 걸음 230 뿐이다 ⇒ 걸음 **밖** 파일(416 − 230)을 더해야 분모가 팩 전체가 된다
     (⛔안 더하면 「그 밖에 바뀐 키」가 186 이라는 **거짓 수**가 나온다 — 첫 판이 그랬다). */
  const untouched = Object.keys(before).filter((k) => step[k] === before[k]).length
    + (keys - Object.keys(before).length);
  return { files, keys, filled, empty: keys - filled, stage, before, step, amended, places, untouched };
}

/**
 * ★stdout 용 — 서식 글자를 뗀다.
 * ⛔**정규식에 백틱을 타이핑하지 않는다** — `tools/strip-strings.mjs` 가 템플릿 리터럴 안의 백틱에서
 *   **「템플릿이 안 닫힌다」로 터진다**(2026-09-23 실측 · `qa` 의 `stripComments` 가 울었다).
 */
export const bare = (s) => String(s).split('*').join('').split(String.fromCharCode(96)).join('');

/** ★산출에 찍는 **대체 목록** 한 줄씩(⛔조용한 덮기 0) — 팩 README 와 stdout 이 같은 글자를 쓴다. */
export function amendLines(amended) {
  /* ★키 표 줄은 번호·슬롯이 **없다**(키가 곧 자리다) — 빈 칸을 「#null」로 찍지 않는다. */
  return amended.map((a) => `\`${a.order}\` ${a.n === null ? '' : `#${a.n} \`${a.slot}\` `}`
    + `\`${a.key}\` — 「${a.from}」 → ★「${a.to}」`);
}

if (isMain(import.meta.url)) {
  const r = buildAmended();
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  console.log('');
  say('정정을 낸 발주', AMEND_ORDERS.join(' · '));
  say('★바뀐 자리(키)', `${r.places}  (정확히 1 이라야 한다 — \`0295 §1\`)`);
  say('★대체 사슬(행)', `${r.amended.length}  (⛔가운데를 안 건너뛴다 — \`0297 §1\`)`);
  for (const line of amendLines(r.amended)) console.log(`   ${bare(line)}`);
  say('⛔그 밖에 바뀐 키', `${r.keys - r.untouched - r.places} → **0**`);
  say('   바이트 동일한 자리', r.untouched);
  say('키', r.keys);
  say('★항등', `${r.keys} = 값 ${r.filled} + 빈 ${r.empty} → ${r.filled + r.empty === r.keys ? '닫힌다' : '⛔안 닫힌다'}`);
  say('서식', markupIn(r.step).length);
  console.log('');
  console.log('⚠️ 안 본 것: 문장이 **좋은가**(감독 자리) · 오탈자(⛔안 고친다) · 발주가 **안 적은** 정정 · `vi`.');
  console.log('');
  /* ★판정은 **자리**로 한다(행이 아니라) — 사슬이 길어지는 것은 정상이고, 자리가 늘면 사건이다. */
  const ok = r.places === 1 && r.amended.length >= r.places;
  console.log(ok ? 'PASS' : '⛔FAIL');
  process.exit(ok ? 0 : 1);
}
