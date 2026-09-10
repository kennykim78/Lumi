/**
 * **`order-conflict` 넓히기 잠금** (`0222` 조건 3).
 *
 * ★여기서 재는 것: 산문 절을 **정말 읽나**(합성 발주로) · 새 축이 **`0220` 을 무나**(안 물면 축이 좁다) ·
 *   **예외를 적은 발주는 안 무나**(`0222` — 양방향) · 좁힌 규칙이 **넓어지지 않았나**(장 ↔ 산출 원본) ·
 *   그리고 ★**「못 봄」이 값으로 남아 있나**(0 을 「없다」로 읽지 않게).
 *
 * ★안 보는 것: 뜻으로만 어긋나는 것(문장 해석) · 그 충돌이 **옳은가**(감독 자리 — 이 자는 경고다).
 * ⛔발주를 **고치지 않는다**(합성 문서로만 흔든다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  parseOrder, parseProse, sections, derivedConflict, editedChapters, forbidsRegen, BLIND, DERIVED,
  COND_HEAD_RE, BAN_HEAD_RE,
} from '../order-conflict.mjs';
import { widenReport, parseTableOnly, WIDEN_FALSE } from './0222-order-conflict-widen.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const SUP = join(ROOT, '.Lumi_doc', 'supervisor');
const order = (name) => readFileSync(join(SUP, name), 'utf8');

const O0220 = '0220-order-verify-the-branches-before-i-write-one-hundred-ninety-eight.md';
const O0222 = '0222-order-my-denominator-was-wrong-and-my-ruler-could-not-see.md';

test('W1 — ★산문 절을 **읽는다**(합성 발주 · 표가 하나도 없어도)', () => {
  const md = [
    '# 지시 9999',
    '## 3. 조건 넷',
    '### 조건 1 — 무언가',
    '`13f` 를 배선하라.',
    '### 조건 2 — 다른 것',
    '아무 말.',
    '### 게이트 · 금지',
    '⛔**R3 착수** 금지 · `web/` 편집 0.',
  ].join('\n');
  const p = parseOrder(md);
  assert.equal(p.shape, '산문', '표가 없는데 「산문」으로 안 읽었다');
  assert.equal(p.conditions.length, 2);
  assert.equal(p.prohibition.length, 1, '금지 절을 못 읽었다');
  // 옛 자(표만)는 **아무것도** 못 읽는다 — 그것이 이 넓히기의 출발점이다.
  const old = parseTableOnly(md);
  assert.equal(old.conditions.length + old.prohibition.length, 0, '대조군이 이미 읽으면 이 잠금이 공허하다');
});

test('W2 — 제목 문법: 조건 절과 금지 절을 **가른다**', () => {
  assert.ok(COND_HEAD_RE.test('### 조건 1 — 갈래 전수 검산'));
  /* ★**묶음 제목은 조건이 아니다** — `## 3. 조건 넷` 은 그릇이고 알맹이는 `### 조건 1..4` 다.
   *   둘 다 물면 **같은 본문을 두 번 센다**(그릇 본문이 자식을 통째로 담는다). ⇒ **번호가 있는 것만** 문다. */
  assert.equal(COND_HEAD_RE.test('## 3. 조건 넷'), false, '묶음 제목을 조건으로 읽으면 두 번 센다');
  assert.ok(COND_HEAD_RE.test('## 3. 조건 1'), '번호가 있으면 `##` 도 문다(옛 발주 모양)');
  assert.equal(COND_HEAD_RE.test('### 게이트 · 금지'), false, '금지를 조건으로 읽었다');
  assert.ok(BAN_HEAD_RE.test('### 게이트 · 금지'));
  assert.ok(BAN_HEAD_RE.test('## 5. 금지'));
  assert.equal(BAN_HEAD_RE.test('### 조건 4 — 따라오기'), false);
  // 절 자르기 — 제목 사이만 담는다.
  const s = sections('## 가\n1\n## 나\n2\n');
  assert.deepEqual(s.map((x) => x.head), ['## 가', '## 나']);
});

test('W3 — ★★새 축이 **`0220` 을 문다**(안 물면 축이 아직 좁다 — 그것이 값이다)', () => {
  const hits = derivedConflict(order(O0220));
  assert.ok(hits.length >= 1, '★`0220` 의 DS 자기충돌을 못 문다 — 이 회차의 요점을 못 잡은 것이다');
  assert.ok(hits.some((h) => h.target === 'design-system/'), 'DS 번들 축이 아니다');
  assert.match(hits[0].why, /09장/, '어느 장을 고쳤는지 안 적었다');
});

test('W4 — ★★반대 방향: **예외를 적은 발주는 안 문다**(`0222`)', () => {
  const hits = derivedConflict(order(O0222));
  assert.deepEqual(hits, [], '★예외(「`ds-bundle.mjs` 재생성만」)를 못 읽었다 — 그러면 전건에 뜨는 소음이 된다');
  // 전제 확인 — `0222` 도 감독 장을 같은 도착으로 고쳤고 `design-system/` 를 금지 절에 적었다.
  assert.ok(editedChapters(order(O0222)).length > 0, '전제가 안 선다 — 「같은 도착」이 없다');
  assert.ok(order(O0222).includes('design-system/'), '전제가 안 선다 — 금지 절에 이름이 없다');
});

test('W5 — 좁힌 규칙이 **넓어지지 않았다**(고친 장 ↔ 산출의 원본)', () => {
  // 16장만 고친 합성 발주 — DS 번들의 원본이 아니므로 **안 물어야** 한다.
  const md = ['## 조건', '### 조건 1 — x', 'y', '### 게이트 · 금지',
    '⛔`design-system/` 편집 0 · 번들 재생성 0.', '', '16장 §2 를 고쳤다(같은 도착).'].join('\n');
  assert.deepEqual(derivedConflict(md), [], '★16장 신설에 DS 번들이 물렸다 — `0218` 오탐이 돌아왔다');
  // 09장을 고친 합성 발주는 **문다**(잣대가 죽지 않았다).
  const md2 = md.replace('16장 §2 를 고쳤다', '09장 §2 를 고쳤다');
  assert.ok(derivedConflict(md2).length >= 1, '09장을 고쳐도 안 문다 — 잣대가 죽었다');
});

test('W6 — 예외 단서를 읽는다(`재생성만`·`예외`) · 없으면 문다', () => {
  assert.ok(forbidsRegen('⛔`design-system/` 편집 0 · 번들 재생성 0').length >= 1);
  assert.deepEqual(forbidsRegen('★`design-system/` 은 `ds-bundle.mjs` 재생성만 — 손 편집 0'), []);
  assert.deepEqual(forbidsRegen('아무 금지도 없다'), []);
});

test('W7 — ★넓힌 값이 **셋으로** 남아 있다(ⓐ 실물 · ⓑ 오탐 · ⓒ 못 봄)', () => {
  const rows = widenReport();
  assert.ok(rows.length > 100, `발주 ${rows.length} — 스캔이 비었다`);
  const oldBlind = rows.filter((r) => r.oldCond === 0 && r.oldBan === 0).length;
  const nowBlind = rows.filter((r) => r.nowCond === 0 && r.nowBan === 0).length;
  assert.ok(nowBlind < oldBlind, `넓혔는데 못 읽는 발주가 안 줄었다(${oldBlind} → ${nowBlind})`);
  // ★**0 이 아니다** — 0 으로 적으면 「못 봄」이 사라진다.
  assert.ok(nowBlind > 0, '★못 읽는 발주가 0 이면 「전부 본다」는 거짓말이 된다 — 값을 확인해라');
  // ⓑ 오탐은 **등재돼 있다**(끄지 않았다).
  assert.ok(WIDEN_FALSE.length >= 1, '오탐 등재가 비었다 — 넓히면 반드시 시끄러워진다');
  for (const f of WIDEN_FALSE) assert.ok(f.why && f.why.length > 20, '오탐 사유가 비었다');
  // ⓒ 못 보는 형태가 **적혀 있다**.
  assert.ok(BLIND.length >= 3, '못 보는 형태 셋이 사라졌다');
});

test('W8 — 아는 파생 산출이 **목록으로** 있다(늘리면 사유를 적는다)', () => {
  assert.ok(DERIVED.length >= 3);
  for (const d of DERIVED) {
    assert.ok(d.what && d.gen && d.out && Array.isArray(d.from) && d.from.length, `${d.what}: 칸이 비었다`);
  }
  assert.ok(DERIVED.some((d) => d.out === 'design-system/'));
});

test('W9 — 산문 발주에서도 **옛 축**(아트보드·경로)이 계속 돈다', () => {
  const md = ['### 조건 1 — x', '`14e` 에 잇고 `api/` 를 배선하라.', '### 게이트 · 금지',
    '⛔**R6 착수** 금지 · `api/` 편집 0.'].join('\n');
  const p = parseOrder(md);
  assert.equal(p.conditions.length, 1);
  assert.equal(p.prohibition.length, 1);
  // 산문으로 읽혔으니 옛 축도 대상이 된다(넓히기가 옛 축을 살렸다).
  assert.equal(p.shape, '산문');
});

test('W10 — `parseProse` 는 조건도 금지도 없으면 **빈 것을 돌려준다**(던지지 않는다)', () => {
  const p = parseProse('# 제목만 있다\n본문.');
  assert.deepEqual(p, { conditions: [], prohibition: [] });
  assert.equal(parseOrder('아무 구조 없음').shape, '못 읽음');
});
