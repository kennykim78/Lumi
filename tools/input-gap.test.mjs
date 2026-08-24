/**
 * **입력 갭 잠금**(2026-08-24 · 지시 `0084` 조건 1).
 *
 * ★**컴프는 우리가 가진 것보다 많은 것을 아는 화면을 그렸다.**
 *   여기서 잠그는 것은 **그 목록이 실재를 가리키는지**다 — 등재는 손으로 쓰므로 **썩는다.**
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { GAPS, INPUTS_WE_TAKE, inputsSeen, gapsSeen, UNREAD_ON_WIRE } from './input-gap.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const LIVE_PATH = join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html');
const MISSING = !existsSync(LIVE_PATH) && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가';

test('I1 ★세 갈래가 다르다 — 「안 받음」·「받는데 안 씀」·「부분만 받음」', () => {
  /* ★**다른 결함이라 처방이 다르다**(조건 1ⓒ):
   *   안 받음 = 입력을 늘려야(제품 결정) · 받는데 안 씀 = **배선만** · 부분만 받음 = **프라이버시 규약**이 원인. */
  const kinds = new Set(GAPS.map((g) => g.kind));
  for (const k of kinds) assert.ok(['안받음', '받는데안씀', '부분만받음'].includes(k), `알 수 없는 분류 ${k}`);
  assert.ok(kinds.has('안받음') && kinds.has('받는데안씀') && kinds.has('부분만받음'),
    '세 갈래가 다 있어야 구별이 성립한다 — 하나만 남으면 갈랐다는 말이 공허하다');
  for (const g of GAPS) {
    assert.ok(g.arts.length && g.quote && g.needs, `${g.id}: 등재가 비었다`);
    assert.ok(g.note && g.note.length > 15, `${g.id}: 사유가 없다`);
    // `alt` 는 **없을 수 있다** — 다만 `undefined` 가 아니라 **명시적 null** 이어야 한다.
    assert.ok(g.alt === null || typeof g.alt === 'string', `${g.id}: 대체 칸이 비어 있다(모르면 null 로 적어라)`);
  }
});

test('I2 ★★「받는데 안 씀」은 실물이어야 한다 — 정말 받고 있는지 확인', () => {
  /* 감독 예상 「나」의 자리. **받는다고 적었는데 안 받으면** 그건 「안 받음」이고 처방이 달라진다. */
  const g = GAPS.find((x) => x.kind === '받는데안씀');
  assert.ok(g, '「받는데 안 씀」 등재가 사라졌다');
  assert.equal(g.id, 'meetTime');
  // 서버가 실제로 내보내는지 — 스키마·API·클라 문서 세 곳에서 확인한다.
  assert.match(readFileSync(join(ROOT, 'sql/schema.sql'), 'utf8'), /created_at/);
  const api = readFileSync(join(ROOT, 'api/room.php'), 'utf8');
  assert.match(api, /'createdAt'\s*=>/, 'api 가 createdAt 을 안 내보내면 「받는데 안 씀」이 아니다');
  assert.match(readFileSync(join(ROOT, 'web/roomClient.js'), 'utf8'), /createdAt/);
  /* ★★**절반 배선**(2026-08-24 · 지시 0086 조건 1). 값 → 구조 규칙은 섰다.
   *   ⚠️ **소비 화면은 없다** — 정본 `14e` 가 **R6** 이고 같은 발주 `§5` 가 R6 착수를 금한다.
   *   ⇒ 「받는데 안 쓴다」는 **아직 참**이고, 그 사실을 등재가 든다. */
  assert.equal(g.wired, 'partial', '배선 상태가 바뀌었으면 등재를 고쳐라');
  assert.match(readFileSync(join(ROOT, 'web/dateUtil.js'), 'utf8'), /approxMeetTime/,
    '어림 규칙이 사라졌다 — 절반 배선이라는 등재가 거짓이 된다');
  // ★소비처가 생기면 이 단언이 울고, 그때 `wired` 를 고치게 된다.
  const app = readFileSync(join(ROOT, 'web/app.js'), 'utf8');
  assert.equal(/approxMeetTime/.test(app), false,
    '소비 화면이 생겼다 — `wired` 를 갱신하고 「받는데 안 씀」 분류를 다시 봐라');
});

test('I2b ★★잣대를 넓히면 1 이 아니었다 — 「무엇이 나가는가」로 세면 넷', () => {
  /* 지시 `0086` 조건 2ⓒ 가 「**잣대를 넓혀도 1인지**」를 물었다. **아니다.**
   *   ★`0085` 는 **컴프 쪽**에서 봤다(「문구가 요구하는데 안 쓰는 값」) → 1.
   *   경계 쪽에서 보면(「서버가 보내는데 아무도 안 읽는 필드」) **4** 다.
   *   ★**두 축은 다른 것을 센다** — 앞의 수가 틀린 게 아니라 **다른 물음의 답**이었다. */
  assert.equal(UNREAD_ON_WIRE.length, 4, '안 읽히는 경계 필드가 바뀌었다 — 늘었으면 등재하고 줄었으면 무엇이 배선됐는지 적어라');
  for (const u of UNREAD_ON_WIRE) {
    assert.equal(u.reads, 0, `${u.field}: 읽는 곳이 생겼으면 등재에서 빼라`);
    assert.ok(u.from.startsWith('api/'), `${u.field}: 어디서 나오는지 안 적혀 있다`);
    assert.ok(u.why && u.why.length > 20, `${u.field}: 사유가 없다`);
    // ★서버가 정말 그 필드를 내보내는지 — 안 보내면 등재가 거짓이다.
    assert.match(readFileSync(join(ROOT, u.from), 'utf8'), new RegExp(`'${u.field}'`),
      `${u.field}: ${u.from} 이 그 필드를 안 내보낸다`);
  }
  // ★그리고 정말 **값으로** 안 읽는지 — 주석 언급은 「쓴다」가 아니다(그 착각이 0085 의 결함이었다).
  const readers = (f) => ['web/app.js', 'web/join.js', 'web/boardView.js', 'web/reportClient.js']
    .filter((p) => {
      const src = readFileSync(join(ROOT, p), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
      return src.includes(f);
    });
  for (const u of UNREAD_ON_WIRE) {
    assert.deepEqual(readers(u.field), [], `${u.field}: 값으로 읽는 파일이 생겼다 — 등재를 고쳐라`);
  }
});

test('I3 ★대체가 없는 자리를 **없다고** 적는다 — 지어내지 않는다', () => {
  const noAlt = GAPS.filter((g) => g.alt === null);
  assert.deepEqual(noAlt.map((g) => g.id), ['dwell'],
    '대체 없는 자리가 바뀌었다 — 늘었으면 왜 없는지 note 에 적어라');
  assert.match(noAlt[0].note, /대체가 없다/);
});

test('I4 ★입력 등재가 실재를 가리킨다(선언 부패 방지)', () => {
  const seen = inputsSeen();
  const unseen = seen.filter((s) => !s.seen);
  assert.deepEqual(unseen.map((s) => s.key), [],
    '등재한 입력을 그 파일에서 못 찾았다 — 스키마가 바뀌었거나 등재가 낡았다');
  // 세 범위가 다 있어야 한다 — 로컬 전용(프라이버시)이 사라지면 그 자체가 사건이다.
  for (const s of ['wire', 'local', 'derived']) {
    assert.ok(INPUTS_WE_TAKE.some((i) => i.scope === s), `${s} 범위 입력이 0 이다`);
  }
});

test('I5 ★★인용이 그 아트보드에 실재한다 — 컴프를 안 보고 적으면 등재가 거짓이 된다', { skip: MISSING }, () => {
  const rows = gapsSeen(readFileSync(LIVE_PATH, 'utf8'));
  const badArt = rows.filter((r) => r.missing.length);
  assert.deepEqual(badArt.map((r) => `${r.id}: ${r.missing}`), [], '등재한 아트보드가 스냅샷에 없다');
  const badQuote = rows.filter((r) => !r.found);
  assert.deepEqual(badQuote.map((r) => `${r.id}: ${r.probe}`), [],
    '인용 문구를 그 장에서 못 찾았다 — 컴프가 바뀌었거나 우리가 잘못 적었다');
});

test('I6 ★수를 절대수로 든다 — 예상과 대조할 수 있게', { skip: MISSING }, () => {
  /* 감독 예상: 「가」 안 받는 것 3 이상 · 「나」 받는데 안 씀 1 이상.
   *   ★수를 박아 두면 다음 회차가 **늘었는지 줄었는지** 안다(비율만으로는 못 읽는다). */
  const by = { 안받음: 0, 받는데안씀: 0, 부분만받음: 0 };
  for (const g of GAPS) by[g.kind] += 1;
  assert.equal(by['안받음'], 5, '안 받는 자리가 바뀌었다 — 늘었으면 등재하고 줄었으면 무엇이 배선됐는지 적어라');
  assert.equal(by['받는데안씀'], 1);
  assert.equal(by['부분만받음'], 1);
  assert.equal(GAPS.length, 7);
});
