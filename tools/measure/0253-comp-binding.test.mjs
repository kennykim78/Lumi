/**
 * `0253` 조건 ④ 의 잠금 — ★**v2 컴프 바인딩의 분모**(⛔짓지 않았다). 보는 것: 파서가 **문다** · 대응이 **빠짐없고 지어낸 것 없다** ·
 *   통이 **닫힌다**. 안 보는 것: 대응 G 행의 참 · 라이브 컴프(디스크 사본만).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boardsOf, isPhone, measure, BOARD_ROUTE, v1Routes, expandGlob, COMP } from './0253-comp-binding.mjs';
import { INCOMING_KNOWN, incomingPath } from '../_comp-incoming.mjs';
import { rowsOf } from './0214-copy-budget.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { slotSectionHeading } from '../ds-bundle.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CHAPTER09 = join(ROOT, '.Lumi_doc', 'spec-v2', '09-domain-experience-projection.md');
const M = measure();

test('CB1 ★파서 — turn 안 보드 · 폰 프레임 · 09장 밖 중괄호도 일단 줍는다(거르기는 measure) · turn 밖 보드는 던진다', () => {
  const html = [
    '<section id="turn-9">',
    '<div id="9a" style="x">',
    '  <div>제목 하나</div>',
    '  <div style="width:430px;border-radius:34px;">{attract} {tension}</div>',
    '  <div style="width:430px;display:flex;">폰 아님</div>',
    '<span id="ZZ" style="y">둘</span>',
    '  <div style="width:382px;overflow:hidden;">{flow}</div>',
  ].join('\n');
  const bs = boardsOf(html);
  assert.deepEqual(bs.map((b) => [b.key, b.phones, b.slots]), [
    ['turn-9:9a', 1, ['{attract}', '{tension}']],
    ['turn-9:ZZ', 1, ['{flow}']],
  ]);
  assert.equal(bs[0].title, '제목 하나');
  assert.throws(() => boardsOf('<div id="1a" style="x">'), /turn 밖/);
  assert.equal(isPhone('width:430px;flex:none;border-radius:34px;'), true);
  assert.equal(isPhone('width:430px;display:flex;'), false, '★둥근 모서리도 넘침 숨김도 없는 폭 430 은 폰이 아니다');
});

test('CB2 ★★대응은 빠짐없고 지어낸 것 없다 — 폰 0 인 보드에 라우트 0 · 근거 등급은 V/G 둘뿐', () => {
  const keys = M.boards.map((b) => b.key).sort();
  assert.deepEqual(keys, Object.keys(BOARD_ROUTE).sort());
  for (const b of M.boards) {
    const r = BOARD_ROUTE[b.key];
    assert.ok(['V', 'G'].includes(r.how), `근거 등급 — ${b.key}`);
    assert.ok(r.why.length > 3, `근거 사유가 비었다 — ${b.key}`);
    if (b.phones === 0) assert.equal(r.route, null, `★폰 0 인 보드에 라우트 — ${b.key}`);
  }
  assert.ok(M.guessed.length > 0, '★G 가 0 — 짐작한 대응이 없다고 적으면 거짓이다');
});

test('CB3 ★★통이 닫힌다 — 화면 보드 = v1 로 + 새 화면 · 옛 셀 = 넷의 합 · v1 라우트는 라우터에서 읽는다', () => {
  assert.equal(M.screens, M.toV1 + M.fresh.length);
  assert.equal(M.cells, M.bucket.toRoute + M.bucket.freshOnly + M.bucket.noBoard + M.bucket.noSlot);
  assert.ok(M.cells > 1000, `옛 셀 ${M.cells} — 분모가 얇다`);
  const routes = v1Routes();
  assert.ok(routes.includes('couple') && routes.includes('today') && routes.includes(''), '★라우터 갈래를 못 읽었다');
  assert.throws(() => v1Routes('no router here'), /resolve/);
  for (const t of M.targets) assert.ok(routes.includes(t.split('?')[0].replace('#/', '')), `★대응이 v1 에 없는 라우트를 가리킨다 — ${t}`);
});

test('CB5 ★★글로브를 글자로 대면 **문다** — 합만 닫는 검사는 이 갈래를 못 본다(`0256` 실물)', () => {
  /* ⚠️★실물: `0198-cell-map` 은 리포트 셀을 **`{r_*}` 한 글자**로 적고 컴프는 **열두 이름**을 쓴다.
   *   재임포트로 `{r_*}` 가 0/12 → 12/12 가 됐는데도 그 셀 **795** 가 「컴프에 자리 없음」에 그대로 남았다.
   *   ★그때 이 잠금은 **4/4 초록**이었다 — 통 넷의 **합**은 맞고 **갈래**만 틀렸기 때문이다.
   *   ⇒ 여기서는 **갈래**를 문다: 글로브가 펴지는지 · 펴는 이름이 **장에서** 오는지. */
  const reportSlots = rowsOf().report.map((r) => r.slots[0]);
  assert.equal(reportSlots.length, 12, '★09장 §2-d 이름이 12 가 아니다 — 펼 대상이 바뀌었다');
  assert.deepEqual(expandGlob('{r_*}', reportSlots), reportSlots, '★글로브가 안 펴진다');
  assert.deepEqual(expandGlob('{attract}', reportSlots), ['{attract}'], '★글로브 아닌 슬롯까지 폈다');
  assert.throws(() => expandGlob('{r_*}', []), /못 읽었다/, '★펼 이름이 없는데 조용히 넘어간다(폴백 0)');
  /* ★★값으로 — 컴프가 열둘을 다 그린 지금, `{r_*}` 셀은 **자리 없음에 남으면 안 된다**. */
  assert.equal(M.bucket.noBoard, 0,
    `★컴프가 리포트 슬롯 ${M.reportPresent.length}/12 를 그렸는데 자리 없는 셀이 ${M.bucket.noBoard} 이다 — 글로브가 글자로 대어진다`);
  assert.ok((M.byRoute['#/report'] || 0) > 1000, `★\`#/report\` 로 간 셀이 ${M.byRoute['#/report'] || 0} — 글로브가 안 펴진 꼴이다`);
});

test('CB4 ★09장 슬롯만 센다 — 걸음 슬롯 = 09장 §2 제목의 수 · 정본 ① = 정본 파일 + incoming 판 · 리포트 슬롯 12', (t) => {
  /* ★`0329` — 옛 판은 `44` 를 박았고 `0328 §4-4` 가 `{cardMeaning}` 을 더하자(44 → 45) 거짓 빨강이 났다.
   *   이 잠금의 뜻은 「절대수 44」가 아니라 「**장이 선언한 걸음 슬롯이 전부 컴프에 앉는다**」다 ⇒ 분모를 **장의 §2 제목**에서 읽는다.
   *   ⚠️★**독립이 아니다**(`0330 §2-4` 정정) — 옛 주석은 이 분모가 `measure` 의 `stepRows` 와 「다른 길」이라 적었다. 틀렸다:
   *   `slotSectionHeading` 은 `slotSection` 의 제목 반쪽이고 `stepRows`(`0234-step-material`)도 **같은 `slotSection`** 을 부른다
   *   (제목 수 = 표 수는 `slotSection` 이 이미 던져서 강제한다 · `tools/slot-heading.test.mjs` SH3) ⇒ 아래 `stepSlots === declared` 는
   *   같은 파서의 두 출구를 맞댄 것이다. **정말 다른 길로 수를 세는 다리는 `0220 B1`**(`0228-chapter-nums` 가 **다른 정규식**으로
   *   장이 스스로 적은 「§2 슬롯」 수를 긁어 `declarations()` 와 견준다) — 파서가 둘 다 같이 틀리면 여기는 초록이고 거기가 운다.
   * ★★`0330 §2-4` CB4 (b) 1 단계 — **incoming 도 정본 ①의 일부다**(`tools/_comp-incoming.mjs` 머리). 옛 판은 정본 파일 하나만 봐서
   *   RC20-H 가 들고 온 `{cardMeaning}`(12a 에 앉아 있다)을 「컴프에 자리 없음」으로 셌다 — 관측 대상이 좁았다(상위 조항). */
  const declared = slotSectionHeading(readFileSync(CHAPTER09, 'utf8')).declared;
  assert.ok(declared >= 40, `제목 수 ${declared} — 파싱이 비면 아래가 공허하다`);
  assert.equal(M.stepSlots, declared);
  assert.equal(M.reportSlots, 12);
  assert.equal(M.stepPresent.length + M.stepMissing.length, M.stepSlots);
  /* ★★상수 ⑨(`0257 §6-b`) — **합만 닫으면 통이 뒤바뀌어도 초록이다.** 위 한 줄은 두 통의 합만 본다:
   *   `stepPresent` 에 있어야 할 것이 `stepMissing` 으로 넘어가도 합은 그대로 44 다.
   *   ⇒ **통마다 닫는다** — 없는 것은 이름으로, 있는 것은 수로. (같은 병이 `CB3` 에서 795 셀을 숨겼다.) */
  assert.deepEqual(M.stepMissing, [], `★컴프에 자리가 없는 걸음 슬롯이 생겼다 — ${M.stepMissing.join(' · ')}`);
  assert.equal(M.stepPresent.length, declared, '★걸음 슬롯이 전부 컴프에 앉지 않는다');

  /* ★★incoming 다리 — **구현을 베끼지 않고** 정의대로 다시 잰다: 등재표에서 판 수를 더하고, 파일 **전문**에 슬롯 글자가 있는지 본다
   *   (`measure` 는 판 구간 `v2BoardSpan` 안만 본다 · 여기는 파일 전체 `includes` — 다른 길이다). */
  const known = INCOMING_KNOWN.filter((k) => k.role === 'boards');
  const nBoards = known.reduce((n, k) => n + k.boards.length, 0);
  assert.equal(M.incoming.files.length, known.length, '★읽은 incoming 판 파일 수가 등재와 다르다');
  assert.equal(M.incoming.boards.length, nBoards, '★읽은 incoming 판 수가 등재표의 합과 다르다');
  assert.deepEqual(M.incoming.boards, known.flatMap((k) => k.boards.map((a) => `${k.req}:${a}`)), '★판 열쇠는 req:art 다(0330 §2-4)');
  const canonText = readFileSync(join(ROOT, COMP), 'utf8');
  const incText = known.map((k) => readFileSync(incomingPath(k.file), 'utf8')).join('\n');
  const names = [...M.stepPresent, ...M.stepMissing];
  const incOnly = names.filter((s) => !canonText.includes(s) && incText.includes(s)).sort();
  assert.deepEqual([...M.stepIncomingOnly].sort(), incOnly, '★incoming 에만 앉은 슬롯이 전문 대조와 다르다');
  /* ★통마다 닫는다(상수 ⑨ · `0257`) — incoming 통은 위에서 **이름으로**, 정본 파일 통은 아래 문장의 **수로**(declared − incoming). */
  assert.deepEqual([...M.stepPresentCanon].sort(), names.filter((s) => canonText.includes(s)).sort(), '★정본 파일에 앉은 슬롯이 전문 대조와 다르다');
  assert.equal(M.seatLine,
    `걸음 슬롯 앉음 ${declared}/${declared}(정본 파일 ${declared - incOnly.length} · incoming ${incOnly.length})`
    + ` · 읽은 파일 ${1 + known.length}(정본 1 · incoming ${known.length}) · incoming 판 ${nBoards}`);

  /* ★★좁힘을 **문장과 수로** 잠근다 — 라우트 축(`BOARD_ROUTE` · 폰 · 옛 셀 통)은 정본 파일 판만 본다(2 단계 = `OPEN-1`).
   *   22 는 손 수가 아니라 등재표 합이다 — 그래도 **절대수로 한 번 더** 든다: incoming 이 새로 오면 이 줄이 울어서
   *   「안 보는 판이 늘었다」를 사람이 보고 고친다(조용히 넓어지는 좁힘을 막는다).
   *   ★2026-10-01(`0332 §10-2 D1`) — RC21-I 여섯 판(13a~13f) 도착으로 16 → 22.
   *   ★2026-10-02(`0334 §10-3` 1 · RC22-J) — 다섯 판(14a~14e) 도착으로 22 → 27.
   *   ★2026-10-07(`0336 §9-4` R0 · RC23-K) — 여섯 판(15a~15f) 도착으로 27 → 33.
   *   ★2026-10-12(`0352 §10-4` D3 · RC24-L) — 여섯 판(16a~16f) 도착으로 33 → 39.
   *   ★2026-10-15(`0360 §10-10` · RC25-M) — 네 판(17a·17b·17c·17c-6) 도착으로 39 → 43.
   *   ★2026-10-19(`0360 §14-4` N-imp · RC25-N) — 두 판(18a·18b) 도착으로 43 → 45.
   *   ★2026-10-19(`0362 §13-5` · RC26-P) — 아홉 판(19a·19b·19b-2·19c·19d·19e·19f·19g·19h) 도착으로 45 → 54.
   *   ★2026-10-23(`0364 §19-2` · RC27-Q) — 두 판(19i·19i-2) 도착으로 54 → 56(대조 판 7e-ref 는 `refs` 선언 · 판이 아니라 안 센다).
   *   ★2026-10-26(`0366 §18-2` · RC28-R RX) — 한 판(2a-2) 도착으로 56 → 57(2a-ref-* 는 `data-vp` 대조 틀 · 판 아님).
   *   ★2026-11-02(`0394 §3-1` R3 · RC29-S + RC30-T) — 여섯 판(20a·20b·21a·21b·21c·21d) 도착으로 57 → 63(21a-0 · 21c-go 는 판 안 틀 · 판 아님).
   *   ★2026-11-02(`0396 §3` RI · RC31-U) — 두 판(20c·20d) 도착으로 63 → 65.
   *   ★2026-11-12(`0427` · 0425 §5 · RC33-W) — 세 판(23a·23b·23c) 도착으로 65 → 68.
   *   ★2026-11-12(`0427` · 0425 §5 커밋 2 · RC32-V + RC34-X) — 열여섯 판(22a~22i · 24a~24g) 도착으로 68 → 84.
   *   ★2026-11-15(`0432 §4-3` · RC36-Z · 웨이브 E 행 5 IM) — 통합본 열 판(2a·7e·4a·4e·22c·22d·22f·22h·22i·14b) 도착으로 84 → 94(★판 수 — 겹친 id 6 은 갈음 5 · 동명이판 1 로 처분돼 있고 이 축은 파일별 판 수를 센다).
   *   ★2026-11-16(`0434 §8` 행 5 · RC37-Z · IM2) — Codex 4회차 판 셋(22c·22f·22h · RC36-Z 를 칸 단위로 갈음)이 도착해 94 → 97(★판 수 — 갈음 직접 짝 5 → 8 · 겹침 id 6 · 고유 id 88 불변). */
  assert.equal(M.routeAxis.line, `라우트 축 = 정본 파일 판 ${M.boards.length} · incoming 판 ${nBoards} 안 봄`);
  assert.equal(M.routeAxis.incomingUnseen, 127, '★라우트 축이 안 보는 incoming 판이 127 가 아니다(0455 RC41 26판 추가 101 → 127; 0443 R-38a·R-38b: RC38-UX 25a~25d 4판 · 97 → 101) — 새 incoming 이 왔거나 좁힘 문장이 틀렸다');
  t.diagnostic(M.seatLine);
  t.diagnostic(M.routeAxis.line);
});
