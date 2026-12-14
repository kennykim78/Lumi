import { afterCoupleCopy } from './0451-couple-copy-expectations.mjs';
import { afterW3Copy, beforeW3Copy } from './0451-w3-copy-expectations.mjs';
import { afterTodayCopy as afterW1Copy } from './0451-today-copy-expectations.mjs';
const afterTodayCopy = (key, text) => afterCoupleCopy(key, afterW1Copy(key, text));
/**
 * 0295 조건 ① 잠금 — ★**뒤 발주가 앞 발주를 대체한다**(`0295 §1`).
 *
 * ★★**상수 ⑩ — 잠그는 것 밖의 글자와 댄다.** 잠그는 것은 **디스크 팩**이다 ⇒ 대조 글자는
 *   **판정 파일 `0295` 의 표**에서 온다. 그리고 그 표를 ⛔**생성기의 파서로 읽지 않는다** —
 *   이 시험은 **제 눈(정규식 한 줄)** 으로 같은 줄을 읽는다. 파서가 틀리면 둘이 같이 틀릴 테니까.
 *
 * ⚠️**안 보는 것**: 문장이 **좋은가**(감독 자리) · 화면 배선(13장) · `vi` ·
 *   발주가 **적어야 했는데 안 적은** 정정(적힌 것만 잰다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildPatched as build0242 } from './0242-pack-patch.mjs';
import {
  buildAmended, amendRows, amendTables, applyAmend, AMEND_ORDERS, DIR,
  routeKeyAmend, pickQuote, diskHandoff, keyAmendTables, applyKeyAmend,
  keyAmendRows, KEY_AMEND_NOT_PACK, keyAddRows, keyAddTables, applyKeyAdd, KEY_ADD_ORDERS,
} from './0295-pack-amend.mjs';
import { orderPath, stepKeys } from './0238-order-copy.mjs';
import { material } from './0234-step-material.mjs';
import { CHAPTER09_BEFORE_0253 } from './0253-chapter-pin.mjs';
/* ★★**이 자의 키는 `0332` 직전 주소다 — 지금 디스크와 다르다**(2026-10-01).
 *   `0301`~`0319` 의 키는 「그 발주가 쓰일 때 서 있던 주소」(`0295-pack-amend` 머리)이고,
 *   그건 궁합 ②③④ `{signal}` 15 칸이 걷히기 **직전** 주소다. 디스크는 이미 걷힌 뒤(지금) 주소라
 *   `step.signal-interp.*` 류 키를 **그대로** 디스크에 대면 딴 자리를 묻는다.
 *   ⇒ `0253-pack-seat.mjs` 의 같은 번역기로 대조 전에 옮긴다(자리로 짝짓는다 · `0288` 규율). */
import { translateKeyAmendAddr } from './0253-pack-seat.mjs';

const PACK_KEY = 'step.q_pend-q_crystal-q_almanac.1';

/**
 * ★이 발주들의 키를 **지금** 디스크 주소로 옮긴다(위 `0332` 메모 참조) — 이름 없이 디스크를 못 댄다.
 * ⚠️**한 번에 묶어 옮긴다** — `translateKeyAmendAddr` 는 호출마다 재료표를 다시 펴므로(가볍지 않다),
 *   키 하나씩 부르면 시험이 10 초대로 느려진다(실측). `eye` 전체를 한 번에 번역해 **맵으로** 쓴다.
 */
/* ★★짝은 **줄이 들고 간 원래 키**(`src`)로 짓는다 — 자리(인덱스)로 짓지 않는다(2026-10-01 · `0332 §3` B3 qa).
   번역기가 내린 갈래의 줄을 **버리게** 되어 들어간 줄과 나온 줄의 차례가 어긋날 수 있다. 버린 키는 맵에 없다(→ `undefined` 로 운다). */
const toNowMap = (keys) => new Map(translateKeyAmendAddr(keys.map((key) => ({ key, src: key }))).map((r) => [r.src, r.key]));

/**
 * ★**제 눈으로 읽는다** — 그 판정 §1 표의 43행 세 번째 칸. ⛔생성기 파서 수입 0.
 * ★★**어느 발주인가는 사슬의 끝**이다(2026-09-23 · `0297`) — ⛔`'0295'` 를 글자로 박아 두면
 *   다음 정정이 와도 **옛 발주를 계속 읽어** 잠금이 조용히 거짓이 된다.
 */
function glyphFromOrderFile(seq = AMEND_ORDERS[AMEND_ORDERS.length - 1]) {
  const md = readFileSync(orderPath(seq), 'utf8');
  /* ⛔「하나다」를 **절대수로 잠그지 않는다**(`count-locks` L4) — 구조로 말한다.
     ★이쪽이 더 정확하기도 하다: 「1 이다」가 아니라 **「하나뿐이다」**가 조건이다. */
  const [only, ...extra] = md.split('\n')
    .map((line) => /^\|\s*43\s*\|\s*`\{q_pend\}`\s*\|\s*(\S.*?)\s*\|\s*$/.exec(line))
    .filter(Boolean);
  assert.ok(only && !extra.length, `판정 ${seq} 에서 「43 · {q_pend}」 행을 하나로 못 찾았다`);
  return only[1];
}

const diskStep = () => JSON.parse(readFileSync(join(DIR, 'step.json'), 'utf8'));

test('A1 — ★**바뀐 자리는 하나 · 사슬은 발주 수만큼**(`0295 §1` · `0297 §1`)', () => {
  const r = buildAmended();
  /* ★자리는 **하나뿐**이다 — 「1 이다」가 아니라 구조로 말한다. */
  const [onlyKey, ...extraKeys] = [...new Set(r.amended.map((a) => a.key))];
  assert.ok(onlyKey === PACK_KEY && !extraKeys.length, '★바뀐 자리가 하나가 아니다');
  assert.equal(r.places, 1);
  /* ★★사슬은 **가운데를 안 건너뛴다** — 발주마다 한 줄씩이고 차례가 `AMEND_ORDERS` 다. */
  assert.deepEqual(r.amended.map((a) => a.order), [...AMEND_ORDERS]);
  assert.deepEqual(amendRows().map((a) => a.order), [...AMEND_ORDERS]);
  /* ★그리고 **이어져 있다** — 앞 줄의 `to` 가 뒷 줄의 `from` 이다(끊기면 덮인 사실이 사라진다). */
  for (let i = 1; i < r.amended.length; i += 1) {
    assert.equal(r.amended[i].from, r.amended[i - 1].to, `★사슬이 끊겼다 — ${r.amended[i].order}`);
  }
});

test('A2 — ★상수 ⑩: 디스크 팩의 `{q_pend}` == **사슬 끝** 판정 파일의 표 글자(따로 읽어 대조)', () => {
  const want = glyphFromOrderFile();
  assert.equal(diskStep()[PACK_KEY], afterTodayCopy(PACK_KEY, want));
  /* ★대조군 — 옛 글자는 **더 이상 어디에도 없다**(덮였다는 것을 값으로 낸다). */
  assert.notEqual(want, build0242().step[stepKeys()[42]]);
  /* ★★사슬 가운데 발주의 글자도 **지금 값이 아니다** — 뒤가 이겼다는 것을 값으로 낸다. */
  for (const seq of AMEND_ORDERS.slice(0, -1)) {
    assert.notEqual(diskStep()[PACK_KEY], glyphFromOrderFile(seq), `★${seq} 글자가 아직 팩에 있다`);
  }
});

test('A3 — ★옛 글자가 팩에서 사라졌다 · 09장 ⛔YES/NO 금칙과 맞는다', () => {
  const v = diskStep()[PACK_KEY];
  for (const banned of ['예 아니오', '예/아니오', 'YES', 'NO', '?']) {
    assert.ok(!v.includes(banned), `팩 글자에 ⛔「${banned}」 가 남아 있다 — 「${v}」`);
  }
});

test('A4 — ★열쇠는 번호 **와** 슬롯 둘 다다(뮤테이션: 슬롯만 틀리면 던진다)', () => {
  const table = material(400, CHAPTER09_BEFORE_0253).table;
  /* 번호는 맞고 슬롯만 다른 행 — 「번호만 보는」 생성기는 **조용히 다른 행을 덮는다**. */
  const wrong = [{ n: 43, slot: '{signal}', text: '어떤 글자', line: 0, order: 'TEST' }];
  assert.throws(() => applyAmend({}, wrong, stepKeys()), /팩에 없는 키|번호/);
  const bad = table.map((r, i) => (i === 42 ? { ...r, slot: '{signal}' } : r));
  assert.throws(() => amendRows(AMEND_ORDERS, bad), /번호와 슬롯이 안 맞는다/);
  /* 대조군 — 안 건드린 재료표로는 **선다**(이 시험이 늘 던지는 게 아니라는 증거).
     ⛔수를 박지 않는다 — 사슬은 발주가 늘면 는다(`0297` 에서 실제로 늘었다). */
  assert.deepEqual(amendRows(AMEND_ORDERS, table).map((a) => a.order), [...AMEND_ORDERS]);
});

test('A5 — ⛔조용한 덮기 0: 글자가 이미 같으면 · 빈 자리면 **던진다**', () => {
  const keys = stepKeys();
  const rows = amendRows();
  assert.throws(() => applyAmend({ [keys[42]]: rows[0].text }, rows, keys), /덮을 것이 없다/);
  assert.throws(() => applyAmend({ [keys[42]]: '' }, rows, keys), /빈 자리/);
});

test('A6 — ★그 밖은 한 글자도 안 움직였다(앞 층과 키 대 키로 댄다)', () => {
  const before = build0242().step;
  const after = buildAmended().step;
  assert.equal(Object.keys(after).length, Object.keys(before).length);
  const moved = Object.keys(after).filter((k) => after[k] !== before[k]);
  assert.deepEqual(moved, [stepKeys()[42]]);
});

test('A7 — 정정 표를 **표 머리로** 집는다(절 제목을 안 믿는다)', () => {
  const md = readFileSync(orderPath('0295'), 'utf8');
  const [only, ...extra] = amendTables(md).flatMap((t) => t.rows);
  assert.ok(only && !extra.length, '정정 표 행이 하나가 아니다');
  /* 머리가 다른 표는 **안 집힌다** — `0238` 의 문구 표(`# · 갈래 · 문장`)를 먹으면 안 된다. */
  assert.equal(amendTables(readFileSync(orderPath('0238'), 'utf8')).length, 0);
});

/**
 * ★★**여기서부터는 `0303 §3` — 키 표가 `step.json` 밖으로 나갔다.**
 *
 * 아래 둘은 **문자열을 구조로 해석하는 코드**다(라우팅 · 낫표 집기) ⇒ CLAUDE.md 규율대로
 * **뮤테이션 대조**를 같은 자리에 둔다: 결함을 **실제로 잡는지** 보이고, 정상에서 0 을 보인다.
 */
test('A8 — ★라우팅: 주인이 **없거나 둘이면 던진다**(⛔키 첫 마디로 짐작 0 · 뮤테이션)', () => {
  const owners = new Map([
    ['step.json', new Set(['step.a', 'both.k'])],
    ['report.json', new Set(['report.x', 'both.k'])],
  ]);
  const row = (key) => ({ key, text: 'x', order: '0303' });
  /* 정상 — 제 주인으로 간다(파일 이름과 키 첫 마디가 **같을 필요가 없다**). */
  const ok = routeKeyAmend([row('step.a'), row('report.x')], owners);
  assert.deepEqual([...ok.keys()].sort(), ['report.json', 'step.json']);
  assert.deepEqual([...ok.get('step.json')].map((r) => r.key), ['step.a']);
  /* 뮤테이션 ① — 아무도 안 가진 키(옛 판은 `step[key] = undefined` 로 **조용히** 지나갔다). */
  assert.throws(() => routeKeyAmend([row('nobody.k')], owners), /팩에 없는 키다/);
  /* 뮤테이션 ② — 둘이 가진 키(어느 쪽을 덮었는지 모르는 채 성공하면 그게 조용한 오답이다). */
  assert.throws(() => routeKeyAmend([row('both.k')], owners), /파일 2 곳에 있다/);
  /* ★거꾸로도 — 키 이름이 파일 이름과 **어긋나도** 제 주인을 찾는다(짐작하지 않는다는 증거). */
  const odd = new Map([['board.json', new Set(['step.looksLikeStep'])]]);
  assert.deepEqual([...routeKeyAmend([row('step.looksLikeStep')], odd).keys()], ['board.json']);
});

test('A9 — ★낫표 집기: 못 찾거나 둘이면 **던진다**(⛔폴백 0 · 뮤테이션)', () => {
  const md = ['머리말 「첫 문장이에요.」 꼬리', '다른 줄 「둘째 문장이에요.」 끝'].join('\n');
  assert.equal(pickQuote(md, '첫 문장'), '첫 문장이에요.');
  /* 뮤테이션 ① — 없는 토막(폴백으로 빈 문자열을 주면 잠금이 조용히 공허해진다). */
  assert.throws(() => pickQuote(md, '없는 토막'), /낫표를 못 찾았다/);
  /* 뮤테이션 ② — 둘에 걸리는 토막(어느 것을 골랐는지 모르는 채 성공하면 안 된다). */
  assert.throws(() => pickQuote(md, '문장이에요'), /낫표가 2 개다/);
  /* ★같은 글자가 **두 번** 나오는 것은 하나로 본다(자리가 아니라 **글자**를 집는 자다). */
  assert.equal(pickQuote(`${md}\n또 「첫 문장이에요.」`, '첫 문장'), '첫 문장이에요.');
  /* ★중첩은 **안 먹는다** — 여는 낫표 안에 또 여는 낫표가 있으면 안쪽만 집힌다(경계로 문다). */
  assert.equal(pickQuote('바깥 「안쪽 「속살이에요.」 뒤', '속살'), '속살이에요.');
});

test('A10 — ★생성물↔디스크는 **키마다** 댄다(넘긴 것·든 것을 갈라 센다)', () => {
  const h = diskHandoff([{ path: 'board.json', body: `${JSON.stringify(JSON.parse(readFileSync(join(DIR, 'board.json'), 'utf8')), null, 2)}\n` }]);
  assert.equal(h.compared, 1, '★견준 파일이 하나가 아니다');
  assert.deepEqual(h.diff, [], '★같은 글자를 댔는데 다르다고 한다');
  assert.ok(h.handed.length > 0, '★키 표가 보드에서 가져간 자리가 0 — 이 통이 공허하다');
  /* 뮤테이션 — 값을 한 글자 바꾸면 **넘긴 통이 아닌 곳**에서 어긋남으로 잡힌다. */
  const pack = JSON.parse(readFileSync(join(DIR, 'board.json'), 'utf8'));
  const [, evenKey] = Object.keys(pack).sort();
  const bent = { ...pack, [evenKey]: `${pack[evenKey]}!` };
  const h2 = diskHandoff([{ path: 'board.json', body: `${JSON.stringify(bent, null, 2)}\n` }]);
  assert.deepEqual(h2.diff.map((d) => d.key), [evenKey], '★값을 바꿨는데 안 문다');
  /* 뮤테이션 — 키를 하나 더하면 **키 공간이 다르다**고 던진다(값만 보고 지나가지 않는다). */
  assert.throws(() => diskHandoff([{ path: 'board.json', body: `${JSON.stringify({ ...pack, 'board.새키': 'x' }, null, 2)}\n` }]),
    /키 공간이 디스크와 다르다/);
});

/**
 * ★★**세 번째 표 꼴 — 「키 · 지금 · 바꿀 글자」**(2026-09-28 · `0309 §2-3`).
 * 문자열을 구조로 해석하는 코드를 넓혔다 ⇒ 뮤테이션 대조를 같은 커밋에 둔다(CLAUDE.md 규율 1).
 * 실측(고치기 전): `keyAmendTables(0309)` = **0 표** → `keyAmendRows([…,'0309'])` 가 「키 표를 못 찾았다」로 던졌다.
 */
test('A11 — ★「지금」 칸 표: 읽고 · 팩 값이 「지금」과 다르면 **던진다**(뮤테이션)', () => {
  const md = ['| 키 | 지금 | 바꿀 글자 |', '|---|---|---|', '| `k.a` | 옛 | 새 |', ''].join('\n');
  const [t] = keyAmendTables(md);
  assert.ok(t, '★세 칸 표를 못 읽었다');
  assert.deepEqual(t.rows.map((r) => [r.key, r.was, r.text]), [['k.a', '옛', '새']]);
  /* 정상 — 팩이 「지금」과 같으면 덮는다. */
  const ok = { 'k.a': '옛' };
  assert.equal(applyKeyAmend(ok, t.rows.map((r) => ({ ...r, order: 'T' }))).length, 1);
  assert.equal(ok['k.a'], '새');
  /* 뮤테이션 — 팩이 이미 다른 글자면 조용히 덮지 않는다. */
  assert.throws(() => applyKeyAmend({ 'k.a': '딴 글자' }, t.rows.map((r) => ({ ...r, order: 'T' }))), /「지금」이 팩과 다르다/);
  /* 머리 셋째 칸이 「바꿀…」이 아니면 안 집힌다(다른 표를 먹지 않는다). */
  assert.equal(keyAmendTables(md.replace('바꿀 글자', '비고')).length, 0);
  /* 옛 꼴(`키 · 새 글자`)은 그대로 — `was` 없이 읽힌다. */
  const [old] = keyAmendTables(['| 키 | 새 글자 |', '|---|---|', '| `k.b` | 새 |', ''].join('\n'));
  assert.deepEqual(old.rows.map((r) => [r.key, r.text, r.was]), [['k.b', '새', undefined]]);
  /* 실물 — 0309 §2-3 표. ★대조군은 **제 눈** — `| \`report.` 로 시작하는 줄의 첫 백틱 칸(파서 수입 0). */
  const md0309 = readFileSync(orderPath('0309'), 'utf8');
  const [real, ...more] = keyAmendTables(md0309);
  assert.ok(real && !more.length, '★0309 에서 키 표가 하나가 아니다');
  const eye = md0309.split('\n').filter((l) => l.startsWith('| `report.')).map((l) => l.split('`')[1]);
  assert.ok(eye.length > 0, '★제 눈 대조군이 비었다');
  assert.deepEqual(real.rows.map((r) => r.key), eye, '★파서가 읽은 키가 줄 목록과 다르다');
  assert.ok(real.rows.every((r) => r.was && r.was !== r.text), '★「지금」 칸을 못 들었거나 새 글자와 같다');
});

test('A12 — ★`0313 §4` 표: 머리 「새 글자」 · 키 칸 주석 · 팩 밖 줄은 이름으로 세고 넘긴다(뮤테이션)', () => {
  const md0313 = readFileSync(orderPath('0313'), 'utf8');
  /* 제 눈 — §4 표의 줄 가운데 **백틱으로 시작하고 `step.`/`report.` 로 시작하는** 키(파서 수입 0). */
  const eye = md0313.split('\n').filter((l) => /^\| `(step|report)\./.test(l)).map((l) => l.split('`')[1]);
  assert.equal(eye.length, 10, `★제 눈 대조군 ${eye.length}(팩 키 9 + 리포트 1 이어야 한다)`);
  const rows = keyAmendRows(['0313']);
  assert.deepEqual(rows.map((r) => r.key), eye, '★파서가 읽은 팩 키가 줄 목록과 다르다');
  assert.ok(rows.every((r) => r.was && r.was !== r.text), '★「지금」 칸을 못 들었거나 새 글자와 같다');
  /* ★팩 밖 줄 둘 — 이름으로 적혀 있다(⛔조용한 건너뜀 0). */
  assert.deepEqual(KEY_AMEND_NOT_PACK['0313'].map((x) => x.head), ['v2steps.crystalFrame', '도구 이름 넷']);
  /* 뮤테이션 ① — 셋째 칸 머리가 「새…」·「바꿀…」이 아니면 안 집힌다. */
  const tiny = ['| 키 | 지금 | 새 글자 |', '|---|---|---|', '| `k.a`(주석) | 옛 | **새** |', ''].join('\n');
  const [t] = keyAmendTables(tiny);
  assert.deepEqual(t.rows.map((r) => [r.key, r.was, r.text]), [['k.a', '옛', '새']], '★주석 붙은 키 칸을 못 읽었다');
  assert.equal(keyAmendTables(tiny.replace('새 글자', '비고')).length, 0);
  /* 뮤테이션 ② — 팩 밖 줄을 건너뛰지 않으면 키 꼴 검사에서 던진다(목록이 실제로 일한다). */
  const withForeign = ['| 키 | 지금 | 새 글자 |', '|---|---|---|', '| 도구 이름 넷(조각) | — | 가 |', ''].join('\n');
  assert.throws(() => keyAmendTables(withForeign), /팩 키 꼴이 아니다/);
  assert.equal(keyAmendTables(withForeign, (k) => k.startsWith('도구 이름 넷'))[0].rows.length, 0);
});

test('A13 — ★`0315 §4` 표: 팩 여섯 키 바이트 == 표 「새 글자」(제 눈 · 디스크 팩)', () => {
  const md0315 = readFileSync(orderPath('0315'), 'utf8');
  /* 제 눈 — 「| `step.」 로 시작하는 줄 · 첫 백틱 토막 = 키 · 셋째 칸(「새 글자」)에서 굵게 표시만 벗긴다(파서 수입 0). */
  const eye = md0315.split('\n').filter((l) => /^\| `step\./.test(l)).map((l) => {
    const c = l.split('|').slice(1, -1).map((x) => x.trim());
    return [c[0].split('`')[1], c[2].replace(/^\*\*/, '').replace(/\*\*$/, '')];
  });
  assert.equal(eye.length, 6, `★제 눈 대조군 ${eye.length}(§4 여섯 키여야 한다)`);
  /* ★같은 판정 `§12-1` 이 **둘째 키 표**(`tarot.*` 여섯)를 더했다(2026-09-29) — 파서는 표 둘을 다 읽는다.
     ⇒ 이 시험은 §4 몫(`step.*`)만 견준다 · tarot 몫은 A14 가 문다(⛔한 시험이 두 표를 뭉쳐 세지 않는다). */
  const parsed = keyAmendRows(['0315']).filter((r) => r.key.startsWith('step.'));
  assert.deepEqual(parsed.map((r) => [r.key, r.text]), eye, '★파서가 읽은 줄이 제 눈과 다르다');
  const step = JSON.parse(readFileSync(join(DIR, 'step.json'), 'utf8'));
  /* ★★소유권 이동(2026-09-29 · `0317 §4-2`) — 뒤 판정이 다시 간 자리(`step.signal-interp.54`)는 디스크 대조에서 빼고
     **뒤 판정 잠금(A16)** 이 문다. ⛔조용히 빼지 않는다 — 넘긴 수를 따로 든다(0 이면 이 줄이 공허하다). */
  const later = new Set(keyAmendRows(['0317']).map((r) => r.key));
  const handed = eye.filter(([k]) => later.has(k));
  assert.deepEqual(handed.map(([k]) => k), ['step.signal-interp.54'], '★0317 로 넘어간 0315 §4 자리가 달라졌다');
  const now13 = toNowMap(eye.map(([k]) => k));
  const bad = eye.filter(([k]) => !later.has(k)).filter(([k, v]) => step[now13.get(k)] !== afterTodayCopy(now13.get(k), v)).map(([k, v]) => `${k}: 팩 「${step[now13.get(k)]}」 ≠ 표 「${v}」`);
  assert.deepEqual(bad, [], `★디스크 팩이 0315 §4 와 다르다 ${bad.length}/${eye.length - handed.length}`);
});

test('A14 — ★`0315 §12-1` 표: tarot 여섯 키 바이트 == 표 「새 글자」(제 눈 · 디스크 팩)', () => {
  const md0315 = readFileSync(orderPath('0315'), 'utf8');
  /* 제 눈 — 「| `tarot.」 로 시작하는 줄 · 첫 백틱 토막 = 키 · 셋째 칸(「새 글자」)에서 굵게 표시만 벗긴다(파서 수입 0). */
  const eye = md0315.split('\n').filter((l) => l.startsWith('| `tarot.')).map((l) => {
    const c = l.split('|').slice(1, -1).map((x) => x.trim());
    return [c[0].split('`')[1], c[2].replace(/^\*\*/, '').replace(/\*\*$/, '')];
  });
  assert.equal(eye.length, 6, `★제 눈 대조군 ${eye.length}(§12-1 여섯 키여야 한다)`);
  const parsed = keyAmendRows(['0315']).filter((r) => r.key.startsWith('tarot.'));
  assert.deepEqual(parsed.map((r) => [r.key, r.text]), eye, '★파서가 읽은 줄이 제 눈과 다르다');
  const tarot = JSON.parse(readFileSync(join(DIR, 'tarot.json'), 'utf8'));
  const bad = eye.filter(([k, v]) => tarot[k] !== afterTodayCopy(k, v)).map(([k, v]) => `${k}: 팩 「${tarot[k]}」 ≠ 표 「${v}」`);
  assert.deepEqual(bad, [], `★디스크 팩이 0315 §12-1 과 다르다 ${bad.length}/6`);
});

/**
 * A15 — ★★`_v2` 셀에 golden `forbid`·`ought` **0**(`0315 §12-5 2` · 울릴 것 먼저 · HEAD 빨강 6).
 *
 * ★자는 **golden 자신**이다(`runGoldenLint` 에 `_v2` 디렉터리를 뿌리로 준다) — ⛔정규식을 여기 베끼지 않는다
 *   (베끼면 golden 이 넓어지거나 좁아져도 이 시험은 모른다).
 * ★공허 방지: ① 파일 5 를 실제로 읽었는가 ② `_v2` 사본 한 칸에 「잊지 마세요」를 넣으면 **1** 로 우는가(양성 대조).
 * ⚠️안 보는 것: 규범 단정 밖 L1(운명·100%…)은 이 시험의 몫이 아니다(golden `_v2` 넓힘 = `§12-5 4`) · 풀 규칙 L2~L5.
 */
test('A15 — W3 확정본 적중 5를 따로 검증 · 미승인 forbid·ought 0 · 위반/승인셀 변조 검출', async () => {
  const { runGoldenLint } = await import('../../.claude/skills/lumi-qa/golden-lint.mjs');
  const { mkdtempSync, readdirSync, writeFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const NORM = new Set(['forbid', 'ought']);
  // W3 사용자 확정본을 옛 어휘 금지로 다시 쓰지 않는다. 전체 셀 정확 일치만 승인한다.
  // golden 검출기는 그대로 실행하며 원시 적중 5개와 나머지 위반 0을 따로 검증한다.
  const approved = JSON.parse(readFileSync(new URL('../../docs/copy-today-1201-r3-approved.json', import.meta.url), 'utf8'));
  const reviews = JSON.parse(readFileSync(new URL('../../docs/copy-w3-1201-lint-review.json', import.meta.url), 'utf8'));
  const normOf = (dir) => {
    const res = runGoldenLint({ dir, locale: 'ko', i18n: false });
    const raw = res.findings.L1.filter((f) => f.sev === 'FAIL' && NORM.has(f.id));
    const accepted = raw.filter(f => {
      const [, file, line] = f.where.match(/^ko\/([^:]+):(\d+)$/) || [];
      if (!file) return false;
      const source = readFileSync(join(dir, file), 'utf8').split('\n')[Number(line)-1].trim().replace(/,$/, '');
      let cell; try { cell = JSON.parse('{' + source + '}'); } catch { return false; }
      const [[key,value]] = Object.entries(cell);
      return reviews.some(r => r.file === file && r.key === key && r.id === f.id && r.text === f.text)
        && value === approved['content/ko/_v2/' + file]?.[key];
    });
    return { files: res.stats.files, accepted, rows: raw.filter(f => !accepted.includes(f)) };
  };
  const now = normOf(DIR);
  /* 0451③ — temperance.rev.core 는 설명체 재작성(2123789)으로 「바꿔야 한다」가 사라져 6→5. 대장(copy-w3-1201-lint-review.json)에서도 그 줄을 뺐다. */
  assert.equal(now.accepted.length, 5, 'W3 승인된 원시 검출도 사라지면 실패');
  // 2026-12-14 — `couplealt.json` 이 더해져 5→6(새 팩도 같은 golden 자를 받는다).
  assert.equal(now.files, 6, `★\`_v2\` 파일 6 을 읽어야 한다 — ${now.files}`);
  assert.deepEqual(now.rows.map((f) => `${f.where} ${f.id} ⟨${f.text}⟩`), [], `★\`_v2\` 규범 단정 ${now.rows.length}`);

  // W1 실행기는 TEMP/TMP를 작업 폴더로 한정한다. 일반 실행은 OS 임시 폴더를 쓴다.
  const tmp = mkdtempSync(join(tmpdir(), 'v2-norm-'));
  try {
    for (const f of readdirSync(DIR).filter((n) => n.endsWith('.json'))) {
      writeFileSync(join(tmp, f), readFileSync(join(DIR, f), 'utf8'));
    }
    const t = JSON.parse(readFileSync(join(tmp, 'tarot.json'), 'utf8'));
    t['tarot.sun.rev.core'] = `${t['tarot.sun.rev.core']} 잊지 마세요.`;
    writeFileSync(join(tmp, 'tarot.json'), `${JSON.stringify(t, null, 2)}\n`);
    const mut = normOf(tmp);
    /* ★수가 아니라 **내용**으로 문다 — 넣은 한 칸이 그 글자로 · 그 규칙으로 울어야 한다(자가 `_v2` 를 안 보면 빈 배열). */
    assert.deepEqual(mut.rows.map((f) => `${f.id} ⟨${f.text}⟩`), ['forbid ⟨잊지 마세요⟩'],
      '★뮤테이션 한 칸이 그 글자로 안 운다(자가 `_v2` 를 안 본다)');
    // 승인된 셀도 한 글자라도 바뀌면 예외가 아니며, 원시 ought 검출을 숨기지 않는다.
    t['tarot.empress.up.core'] += ' 추가 설명이에요.';
    writeFileSync(join(tmp, 'tarot.json'), `${JSON.stringify(t, null, 2)}\n`);
    const alteredApproved = normOf(tmp);
    assert.equal(alteredApproved.accepted.length, 4);
    assert.ok(alteredApproved.rows.some(f=>f.id==='ought' && f.text==='해야 할'));
  } finally {
    const allowed = join(tmpdir(), 'v2-norm-');
    assert.ok(tmp.startsWith(allowed), '임시 경로가 작업 폴더 밖이다');
    rmSync(tmp, { recursive: true, force: true });
  }
});

/**
 * A16 — ★`0317 §4-2`·`§4-3` 표: step 넷 + tarot 서른일곱 = 마흔하나 키 바이트 == 표 「새 글자」(제 눈 · 파서 · 디스크 팩).
 * ★제 눈 — 「| `step.」·「| `tarot.」 로 시작하는 줄 · 첫 백틱 토막 = 키 · 새 글자 칸 = 칸이 넷(키·지금·새·근거)이면 셋째 ·
 *   둘(키·새)이면 둘째 — 굵게 표시만 벗긴다(⛔생성기 파서 수입 0 · 파서는 따로 불러 댄다).
 * ⚠️안 보는 것: 새 글자가 **좋은가**(감독 자리 · golden·L7·plain-words 가 먼저 본다) · §4-1 새 칸 둘(그건 0253-seat Z2 · 발주 표 꼴이 다르다).
 */
test('A16 — ★`0317 §4` 표: 마흔하나 키 바이트 == 표 「새 글자」(제 눈 · 파서 · 디스크 팩)', () => {
  const md = readFileSync(orderPath('0317'), 'utf8');
  const eye = md.split('\n').filter((l) => l.startsWith('| `step.') || l.startsWith('| `tarot.')).map((l) => {
    const c = l.split('|').slice(1, -1).map((x) => x.trim());
    const text = c.length >= 4 ? c[2] : c[1];
    return [c[0].split('`')[1], text.replace(/^\*\*/, '').replace(/\*\*$/, '')];
  });
  const stepN = eye.filter(([k]) => k.startsWith('step.')).length;
  const tarotN = eye.filter(([k]) => k.startsWith('tarot.')).length;
  assert.equal(stepN + tarotN, eye.length);
  assert.ok(stepN > 0 && tarotN > 0, `★제 눈 대조군이 한쪽이 비었다 — step ${stepN} · tarot ${tarotN}`);
  const parsed = keyAmendRows(['0317']);
  assert.deepEqual(parsed.map((r) => [r.key, r.text]), eye, '★파서가 읽은 줄이 제 눈과 다르다');
  const packs = { step: JSON.parse(readFileSync(join(DIR, 'step.json'), 'utf8')), tarot: JSON.parse(readFileSync(join(DIR, 'tarot.json'), 'utf8')) };
  /* ★★소유권 이동(2026-09-29 · `0319 §4-1`) — 뒤 판정이 다시 간 자리(`step.signal-interp.54` · X1)는 디스크 대조에서 빼고
     **뒤 판정 잠금(A18)** 이 문다. ⛔조용히 빼지 않는다 — 넘긴 자리를 이름으로 든다(0 이면 이 줄이 공허하다). */
  const later = new Set(keyAmendRows(['0319']).map((r) => r.key));
  const handed = eye.filter(([k]) => later.has(k));
  assert.deepEqual(handed.map(([k]) => k), ['step.signal-interp.54'], '★0319 로 넘어간 0317 §4 자리가 달라졌다');
  const now16 = toNowMap(eye.map(([k]) => k));
  const bad = eye.filter(([k]) => !later.has(k)).filter(([k, v]) => packs[k.split('.')[0]][now16.get(k)] !== afterTodayCopy(now16.get(k), v)).map(([k, v]) => `${k}: 팩 「${packs[k.split('.')[0]][now16.get(k)]}」 ≠ 표 「${v}」`);
  assert.deepEqual(bad, [], `★디스크 팩이 0317 §4 와 다르다 ${bad.length}/${eye.length - handed.length}`);
});

/**
 * A17 — ★★타로 뜻 `core`·`self`(오늘 면이 읽는 층 · `engine/tarot2/spread.js` today 축)에 「자리」 0 · 「니다」 0
 *   (`0317 §4-3` 규칙 ⓑ「~자리예요」 틀 0 · ⓒ 해요체 · §6 5 ① · 울릴 것 먼저 = HEAD 빨강 28 = 자리 20 · 니다 8 합집합).
 * ★자는 키 이름 `.(up|rev).(core|self)` 끝(판정서가 쓴 그 자) · 분모를 찍는다(0 이면 공허).
 * ★뮤테이션: 한 칸 끝에 「자리예요.」 → 그 한 칸이 운다.
 * ⚠️안 보는 것: `love`·`work`·`display.head`(궁합·리포트 면 · 이월 · `0317 §2-3`) · 「자리」의 다른 뜻(자리 = 좌석 등 · 기계는 안 가른다 — 지금 0).
 */
test('A17 — ★★타로 뜻 core·self 에 「자리」 0 · 「니다」 0(+ 한 칸 뮤테이션 → 1)', () => {
  const tarot = JSON.parse(readFileSync(join(DIR, 'tarot.json'), 'utf8'));
  const hitsOf = (o) => Object.entries(o)
    .filter(([k]) => /\.(up|rev)\.(core|self)$/.test(k))
    .filter(([, v]) => v.includes('자리') || v.includes('니다'))
    .map(([k, v]) => `${k} ⟨${v}⟩`);
  const cells = Object.keys(tarot).filter((k) => /\.(up|rev)\.(core|self)$/.test(k));
  assert.ok(cells.length > 0, '★core·self 칸 0 — 자가 공허하다');
  const now = hitsOf(tarot);
  assert.deepEqual(now, [], `★core·self ${cells.length} 칸 중 「자리」·「니다」 ${now.length}`);
  const k0 = cells[0];
  const mut = hitsOf({ ...tarot, [k0]: `${tarot[k0]} 자리예요.` });
  assert.equal(mut.length, 1, '★뮤테이션 한 칸이 안 운다');
});

/**
 * A18 — ★`0319 §6 2` L3: `0319 §4` 표 여섯 칸 바이트 == 표 「새 글자」(제 눈 · 파서 · 디스크 팩).
 * ★제 눈 — 「| `step.」·「| `tarot.」 로 시작하는 줄 · 칸 셋(키 · 지금 · 새 글자) · 셋째 칸 굵게만 벗긴다(⛔생성기 파서 수입 0 · 파서는 따로 불러 댄다).
 * ★울릴 것 먼저: HEAD(5731384) 팩에서 6/6 빨강.
 * ⚠️안 보는 것: 새 글자가 **좋은가**(golden `--strict`·L7·`0301-plain-words` 가 먼저 본다) · 「지금」 칸 == 옛 팩(그건 `applyKeyAmend` 가 덮기 전에 문다).
 */
test('A18 — ★`0319 §4` 표: 여섯 키 바이트 == 표 「새 글자」(제 눈 · 파서 · 디스크 팩)', () => {
  const md = readFileSync(orderPath('0319'), 'utf8');
  const eye = md.split('\n').filter((l) => l.startsWith('| `step.') || l.startsWith('| `tarot.')).map((l) => {
    const c = l.split('|').slice(1, -1).map((x) => x.trim());
    assert.equal(c.length, 3, `★칸이 셋(키 · 지금 · 새 글자)이 아니다 — ${l}`);
    return [c[0].split('`')[1], c[2].replace(/^\*\*/, '').replace(/\*\*$/, '')];
  });
  assert.ok(eye.some(([k]) => k.startsWith('step.')) && eye.some(([k]) => k.startsWith('tarot.')),
    `★제 눈 대조군이 한쪽이 비었다 — ${eye.map(([k]) => k).join(', ')}`);
  const parsed = keyAmendRows(['0319']);
  assert.deepEqual(parsed.map((r) => [r.key, r.text]), eye, '★파서가 읽은 줄이 제 눈과 다르다');
  const packs = {};
  const packOf = (k) => (packs[k.split('.')[0]] ||= JSON.parse(readFileSync(join(DIR, `${k.split('.')[0]}.json`), 'utf8')));
  const now18 = toNowMap(eye.map(([k]) => k));
  const bad = eye.filter(([k, v]) => packOf(k)[now18.get(k)] !== afterTodayCopy(now18.get(k), v)).map(([k, v]) => `${k}: 팩 「${packOf(k)[now18.get(k)]}」 ≠ 표 「${v}」`);
  assert.deepEqual(bad, [], `★디스크 팩이 0319 §4 와 다르다 ${bad.length}/${eye.length}`);
});

/**
 * A19 — ★★`0319 §6 2` L1 · §4-1 규칙: **④ open 풀이는 행동을 말하지 않는다** — 결정을 권하지도 미루지도 않는다
 *   (위 `{final}` open 여섯 줄은 밴드마다 권하는 행동이 반대라 어느 행동 글자든 누군가와 부딪힌다 · X1).
 * ★칸은 **지도에서** 집는다(`INTERP_STEP4_BY_AGREE.open` · ⛔키 이름을 글자로 박지 않는다).
 * ★행동 동사는 **어간 + 활용형**으로 본다 — 판정서가 적은 어간(`정하`·`고르`·`미루`·`서두르`·`넘기`·`하세요`)만
 *   글자로 찾으면 「서둘러」(르 불규칙)·「골라」·「미뤄」·「넘겨」를 **원리적으로 못 본다**(golden ought 와 같은 병 · `0319 §6 1`).
 *   ⇒ HEAD 「아직 어느 쪽도 아니니 **서둘러 정하**지 않아도 돼요.」 = 동사 **둘**(판정서 어간 글자 그대로면 「정하」 하나만 선다).
 * ★공허 방지: 새 글자 끝에 「지금 골라 보세요.」 → 운다.
 * ⚠️안 보는 것: 목록 밖 행동 동사(「기다리」·「해 보」 등) · 뜻으로 행동을 권하는 문장(기계는 어휘만).
 */
test('A19 — ④ open의 이전 행동 동사 0 · W3 전후표 대조 · 현재/이전 변조 모두 검출', async () => {
  const { INTERP_STEP4_BY_AGREE } = await import('../../web/v2StepKeys.js');
  const key = INTERP_STEP4_BY_AGREE.open;
  assert.ok(key, '★지도에 open 풀이 칸이 없다');
  const ACTION = [
    ['정하', /정하|정해|정했/], ['고르', /고르|골라|골랐/], ['미루', /미루|미뤄|미뤘/],
    ['서두르', /서두르|서둘러|서둘렀/], ['넘기', /넘기|넘겨|넘겼/], ['하세요', /하세요/],
  ];
  const verbsOf = (s) => ACTION.filter(([, re]) => re.test(s)).map(([n]) => n);
  const current = diskStep();
  const step = beforeW3Copy('content/ko/_v2/step.json', current);
  assert.equal(current[key], afterW3Copy(key, step[key]), 'W3 open 풀이 변경은 전후표로만 허용');
  assert.throws(() => beforeW3Copy('content/ko/_v2/step.json', {...current, [key]: current[key] + ' 지금 골라 보세요.'}), /현재 문구/);
  assert.equal(typeof step[key], 'string', `★팩에 ${key} 가 없다`);
  assert.deepEqual(verbsOf(step[key]), [], `★${key} 「${step[key]}」 에 행동 동사`);
  assert.deepEqual(verbsOf(`${step[key]} 지금 골라 보세요.`), ['고르'], '★뮤테이션 한 칸이 안 운다');
});

/**
 * A20 — ★★`0364 §11-4` 「더할 키 · 파일 · 글자」 표: 파서 · 넣기 규율 + **뮤테이션 셋**(표 머리 깨기 · 이미 있는 키 · 손 팩 파일).
 * ★제 눈 — 「| `report.」 로 시작하고 둘째 칸이 `report.json` 인 줄(칸 셋) · 첫 백틱 토막 = 키 · 셋째 칸 굵게만 벗긴다(⛔파서 수입 0).
 *   (같은 발주 §11-3 키 표 줄 「| `report.r_precision.3` |」 은 칸 셋째가 「새 글자」·둘째가 「지금」이라 이 눈에 안 걸린다.)
 * ★원판 = 초록(두 줄을 읽고 · 빈 이름에 넣는다) · 뮤테이션 셋 = 각각 던진다(빨강).
 * ⚠️안 보는 것: 글자가 **좋은가**(감독 자리) · 생성 사슬 안 자리(그건 `0253-seat` Z3 항등 · Z6 디스크).
 */
test('A20 — ★★`0364 §11-4` 더할 키 표: 제 눈 == 파서 · 원판 넣기 초록 · 뮤테이션 셋 각각 던진다', async () => {
  const { HAND_SEATED } = await import('./0253-pack-seat.mjs');
  const hand = HAND_SEATED.map((h) => h.file);
  const md = readFileSync(orderPath('0364'), 'utf8');
  const eye = md.split('\n').filter((l) => l.startsWith('| `report.')).map((l) => l.split('|').slice(1, -1).map((x) => x.trim()))
    .filter((c) => c.length === 3 && c[1] === '`report.json`')
    .map((c) => [c[0].split('`')[1], c[2].replace(/^\*\*/, '').replace(/\*\*$/, '')]);
  assert.equal(eye.length, 2, `★제 눈 대조군 ${eye.length}(§11-4 더할 키 둘이어야 한다)`);
  assert.deepEqual([...KEY_ADD_ORDERS], ['0364']);
  const rows = keyAddRows();
  assert.deepEqual(rows.map((r) => [r.key, r.text]), eye, '★파서가 읽은 줄이 제 눈과 다르다');
  assert.ok(rows.every((r) => r.file === 'report.json' && r.order === '0364'));
  /* 원판 — 디스크 팩에서 두 키를 뺀 것(= 생성 사슬이 넣기 전 모양)에 넣으면 선다 · 넣은 뒤 == 디스크. */
  const disk = JSON.parse(readFileSync(join(DIR, 'report.json'), 'utf8'));
  const before = Object.fromEntries(Object.entries(disk).filter(([k]) => !rows.some((r) => r.key === k)));
  const gen = new Map([['report.json', { ...before }], ['step.json', {}]]);
  assert.equal(applyKeyAdd(gen, rows, hand).length, 2);
  for (const r of rows) assert.equal(gen.get('report.json')[r.key], disk[r.key], `★넣은 글자가 디스크와 다르다 — ${r.key}`);
  /* 뮤테이션 ① — 표 머리 깨기: 「더할 키」 → 「더 키」 ⇒ 표를 못 찾는다(조용한 0 줄 아님). */
  const broken = md.split('| 더할 키 | 파일 | 글자 |').join('| 더 키 | 파일 | 글자 |');
  assert.notEqual(broken, md, '★뮤테이션 ① 이 표 머리를 못 바꿨다(무작동)');
  assert.throws(() => keyAddRows(['0364'], () => broken), /더할 키 표.*못 찾았다/);
  /* 뮤테이션 ①-b — 머리 첫 칸은 맞는데 나머지가 다르면(「글자」 → 「비고」) 조용히 건너뛰지 않고 던진다. */
  const brokenTail = md.split('| 더할 키 | 파일 | 글자 |').join('| 더할 키 | 파일 | 비고 |');
  assert.throws(() => keyAddTables(brokenTail), /표 머리가/);
  /* 뮤테이션 ② — 이미 있는 키: 디스크 팩(두 키가 이미 있다)에 넣으면 던진다(대체는 키 표의 일). */
  assert.throws(() => applyKeyAdd(new Map([['report.json', { ...disk }]]), rows, hand), /키가 이미 있다/);
  /* 뮤테이션 ③ — 손 팩 파일: 파일 칸을 `board.json`(HAND_SEATED)으로 바꾸면 던진다 · 생성 밖 이름도 던진다. */
  const toFile = (f) => md.split('\n').map((l) => (l.startsWith('| `report.') && l.includes('| `report.json` |') ? l.split('| `report.json` |').join(`| \`${f}\` |`) : l)).join('\n');
  const handRows = keyAddRows(['0364'], () => toFile('board.json'));
  assert.deepEqual(handRows.map((r) => r.file), ['board.json', 'board.json'], '★뮤테이션 ③ 이 파일 칸을 못 바꿨다(무작동)');
  assert.throws(() => applyKeyAdd(new Map([['report.json', { ...before }], ['board.json', {}]]), handRows, hand), /손으로 앉힌 팩/);
  assert.throws(() => applyKeyAdd(new Map([['report.json', { ...before }]]), keyAddRows(['0364'], () => toFile('nothing.json')), hand), /생성 파일이 아니다/);
  /* 덧 — 한 발주 안 같은 키 둘 · 글자 빈 칸도 던진다. */
  const dup = md.split('\n').flatMap((l) => (l.startsWith('| `report.r_calendar.3` | `report.json`') ? [l, l] : [l])).join('\n');
  assert.throws(() => keyAddRows(['0364'], () => dup), /두 번 나온다/);
});

/**
 * A21 — ★`0364 §11-3` 키 표(대체 한 줄): 파서 == 제 눈 · 디스크 `report.r_precision.3` == 표 「새 글자」 · 「지금」 ≠ 「새」.
 * ⚠️안 보는 것: 글자가 좋은가(감독) · 화면 배선(web/v2ReportSections · v2ReportLeapUnknown 시험).
 */
test('A21 — ★`0364 §11-3` 키 표: 한 줄 · 디스크 바이트 == 표 「새 글자」', () => {
  const md = readFileSync(orderPath('0364'), 'utf8');
  const eye = md.split('\n').filter((l) => l.startsWith('| `report.')).map((l) => l.split('|').slice(1, -1).map((x) => x.trim()))
    .filter((c) => c.length === 3 && c[1] !== '`report.json`')
    .map((c) => [c[0].split('`')[1], c[1], c[2].replace(/^\*\*/, '').replace(/\*\*$/, '')]);
  assert.equal(eye.length, 1, `★제 눈 대조군 ${eye.length}(§11-3 키 표 한 줄이어야 한다)`);
  const parsed = keyAmendRows(['0364']);
  assert.deepEqual(parsed.map((r) => [r.key, r.was, r.text]), eye, '★파서가 읽은 줄이 제 눈과 다르다');
  const report = JSON.parse(readFileSync(join(DIR, 'report.json'), 'utf8'));
  assert.equal(report[eye[0][0]], eye[0][2], '★디스크 팩이 0364 §11-3 과 다르다');
  assert.notEqual(eye[0][1], eye[0][2]);
});
