/**
 * **리추얼 표면의 상태 문구 금지** — 지시 `0005` 조건 1 (2026-08-12 신설).
 *
 * ★근거 — `13g` 3초 카운트다운은 `D-R2-11`(없는 대기를 그리지 마라)의 **예외가 아니라 미적용 자리**다.
 *   가른 것은 **대기**가 아니라 **주장**이다:
 *     `읽는 중이에요` = **시스템이 무엇을 하고 있다는 상태 주장** → 참이어야 한다
 *     `3 · 2 · 1`     = **사용자가 무엇을 할 차례인지의 조율 신호** → 참/거짓의 대상이 아니다
 *   두 개가 **같이 뜨면** 조율 신호가 상태 주장이 되고 **그건 위반이다.**
 *
 * ★**이 파일이 있는 이유** — 내가 보고서에 *"지금은 판정문의 제약일 뿐이다 …
 *   미이행 시 이 보고가 `D-R2-11` 과 같은 형태가 된다"* 라고 **스스로 적었다.**
 *   `D-R2-1` 조건 1 이 「적어라」인 채로 미이행돼 **「진입점 0」으로 돌아온** 그 자리다.
 *   **적었으니 결박한다** — 판정문이 아니라 **테스트**로.
 *
 * ⚠️ **이 검사가 보는 것과 안 보는 것**:
 *   본다   `ritual-*.js` · `context-stage.js` · **`room-*.js`** 의 소스 문자열에 상태 주장 어휘가 있는가.
 *          `13e`(`context-stage.js`)는 **유일한 허용 표면** — 거기서는 **진짜 네트워크 대기**를 덮는다
 *          (실측 콘텐츠 팩 15건 · 136~190ms). **허용은 목록으로 적고 항목별로 생존을 증명한다.**
 *   안 본다 ① 런타임에 조립한 문구 ② i18n **값** 변경(키만 본다)
 *          ③ **글롭 밖 이름** — ★그래서 **이름 규약에 기대지 않고 `ART_REVIEW` 와 대조**한다
 *          (앞 판은 *"13g 가 생기면 글롭이 자동으로 집는다"* 고 적었는데 **그건 아직 정해지지 않은
 *          파일명에 대한 예측**이었다 · 지시 0007 조건 3ⓒ). `room-*` 를 글롭에 넣은 것도 같은 이유다 —
 *          `web/screens/` 의 2인 화면은 지금 전부 `room-*` 다(`room-create`·`room-solo`·`room-unlock`·`room-waiting`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const HERE = normalize(dirname(fileURLToPath(import.meta.url)));

/** 상태 주장 어휘 — 「시스템이 무엇을 하고 있다」고 말하는 계열. */
export const STATUS_WORDS = ['읽는 중', '계산 중', '불러오', '기다려', '로딩', '처리 중'];

/** 상태 주장 **키** — i18n 경유도 같은 위반이다(값이 아니라 키를 본다). */
export const STATUS_KEYS = ['stage.loading', 'stage-pending'];

/**
 * 허용 표면 — **목록으로 적고 센다**(정규화·제외 규율).
 * `context-stage.js`(13e) = 진짜 네트워크 대기를 덮는 유일한 자리.
 */
export const ALLOWED = ['context-stage.js'];

/* ★2026-11-13(웨이브 G 고침) — **`v2-revisit-.*` 를 글롭에 넣었다.** `13h` 가 착지한 화면 `v2-revisit-card.js`(R5-23a · 다시 열기 카드)가
 *   이름 규약(`ritual-*`·`context-stage`·`room-*`) 밖이라 **아래 매트릭스 대조가 「글롭이 못 집는다」로 정확히 울었다** —
 *   이 시험이 「이름 규약이 아니라 매트릭스가 기준」이라고 스스로 적어 둔 그 자리다. 분류는 맞다: 13h 는 리추얼 표면(13a~13h)이다.
 *   넣은 뒤 **그 파일이 상태 문구 검사에 실제로 든다**(`STATUS_WORDS`·`STATUS_KEYS` 0 히트 — 소스·i18n `v2revisit.*` 값 둘 다 실측 0).
 *   ⚠️안 보는 것: 글롭을 넓혔다고 **다른** 리추얼 계열 신규 이름까지 자동으로 집는 건 아니다 — 대조(아래)가 그걸 계속 잡는다. */
/* ★2026-11-16(웨이브 G 첫 판 고침) — **`v2-room-reveal-view` 를 글롭에 넣었다.** `13g`(3·2·1 동시 플립)가 매트릭스에서 미구현 → 착지(`0c41c39`·`bf9a52c` · 상태 superseded · impl `v2-room-reveal-view.js`)로
 *   바뀌어 대조가 「글롭이 못 집는다」로 정확히 울었다. 분류는 맞다: 13g 는 리추얼 표면(13a~13h)이다. 넣은 뒤 **그 파일이 상태 문구 검사에 실제로 든다**
 *   (소스 `STATUS_WORDS`·`STATUS_KEYS` 0 히트 · 쓰는 i18n `v2room.revealWait·revealBoth·revealSolo` 값 ko 3건 실측 0 — 허용 목록은 늘리지 않았다).
 *   ⚠️글롭은 **그 한 파일**만 집는다 — `v2-room-*` 전체로 안 넓힌 것은 나머지(`v2-room.js`·`v2-room-view.js`)가 매트릭스의 리추얼 착지가 아니라서다. */
function ritualFiles() {
  return readdirSync(HERE)
    .filter((f) => /^(ritual-.*|context-stage|room-.*|v2-revisit-.*|v2-room-reveal-view)\.js$/.test(f))
    .sort();
}

/**
 * ★**판정 본체**(지시 0007 조건 3ⓐ). `test 1` 과 뮤테이션이 **같은 함수**를 쓴다.
 * 앞 판은 뮤테이션이 이 루프의 **복제본**이라 `ALLOWED` 에 파일을 더하면 **둘 다 초록**이었다 —
 * **검사는 무력화됐는데 뮤테이션이 아무것도 안 느끼는** 상태(실패 모드 「비실재」).
 * @param {string[]} files 검사 대상 파일명
 * @param {string[]} allowed 허용 목록
 * @param {(f:string)=>string} read 파일 읽기(뮤테이션이 가짜 소스를 주입할 구멍)
 */
export function violations(files, allowed, read) {
  const bad = [];
  for (const f of files) {
    if (allowed.includes(f)) continue;
    const src = read(f);
    for (const w of [...STATUS_WORDS, ...STATUS_KEYS]) if (src.includes(w)) bad.push(`${f} ← "${w}"`);
  }
  return bad;
}

const readReal = (f) => readFileSync(join(HERE, f), 'utf8');

test('리추얼·2인 표면에 상태 주장 문구가 없다 — 허용 1(13e)만 (대상 N)', () => {
  const files = ritualFiles();
  assert.deepEqual(violations(files, ALLOWED, readReal), [],
    '조율 신호 화면에 상태 주장이 같이 뜨면 그건 상태 주장이고 D-R2-11 위반이다');
  console.log(`   대상 N = 화면 ${files.length} · 허용 ${ALLOWED.length}(13e = 진짜 대기)`);
});

/**
 * ⓒ **대상 N 을 이름이 아니라 매트릭스와 대조한다**(지시 0007 조건 3ⓒ).
 * 앞 판은 *"13g 가 생기면 글롭이 자동으로 집는다"* 고 적었는데 **그건 아직 정해지지 않은 파일명에 대한 예측**이었다.
 * 실렌더 커버리지에서 쓴 형태와 같다 — **선언 > 관측이면 그 차이가 미관측이다.**
 */
test('대상 N ↔ ART_REVIEW 리추얼 아트보드 대조 — 구현된 것이 전부 잡히는가', async () => {
  const { ART_STATUS } = await import('../../tools/comp-coverage-matrix.mjs');
  const ritualArts = ART_STATUS.filter((a) => /^13[a-h]$/.test(a.art));
  const landed = ritualArts.filter((a) => a.impl && a.impl.startsWith('web/screens/'));
  const files = new Set(ritualFiles());
  const missed = landed.map((a) => a.impl.split('/').pop()).filter((f) => !files.has(f));
  assert.deepEqual(missed, [],
    `착지한 리추얼 화면인데 이 검사의 글롭이 못 집는다 — 이름 규약이 아니라 매트릭스가 기준이다: ${missed}`);
  console.log(`   대상 N 대조 = 아트보드 13a~13h ${ritualArts.length} · 착지 ${landed.length} · 글롭 매치 ${files.size} · 미관측 0`);
});

test('허용 목록 **전 항목**이 살아 있다 — 항목별 순회(지시 0007 조건 3ⓑ)', () => {
  // 앞 판은 `context-stage.js` 를 **하드코딩**해서 ALLOWED 가 둘이 되면 **두 번째는 죽어도 안 잡혔다.**
  assert.ok(ALLOWED.length >= 1);
  for (const f of ALLOWED) {
    const src = readReal(f);
    const used = [...STATUS_WORDS, ...STATUS_KEYS].filter((w) => src.includes(w));
    assert.ok(used.length > 0, `${f} 가 상태 문구를 안 쓴다 — 허용에 남길 이유가 없다(목록에서 빼라)`);
  }
  console.log(`   허용 ${ALLOWED.length}건 전부 생존 확인`);
});

test('뮤테이션 — **판정 본체 `violations()` 를 겨눈다**(복제본 금지 · 단형 금지)', () => {
  const F = ['fake-a.js', 'fake-b.js'];
  const fake = (src) => () => src;
  // 형태 셋을 각각 주입 — 하나만 넣으면 「그 형태만 잡는 검사」와 구별되지 않는다(실패 모드 ④ 단형).
  for (const [why, src] of [
    ['문구', '<span>읽는 중이에요</span>'],
    ['i18n 키', "t('stage.loading')"],
    ['클래스', 'class="stage-pending"'],
  ]) {
    assert.ok(violations(['fake-a.js'], [], fake(src)).length >= 1, `${why} 형태를 못 잡으면 무효다`);
  }
  assert.deepEqual(violations(['fake-a.js'], [], fake('const x = t("ritual.oneCard");')), [],
    '깨끗한 소스가 걸리면 오탐이다');
  // ★핵심 — **허용 목록을 넓히면 검사가 죽는다**는 것을 뮤테이션이 느껴야 한다.
  const caught = violations(F, [], fake('읽는 중이에요'));
  const silenced = violations(F, F, fake('읽는 중이에요'));
  assert.equal(caught.length, 2, '허용 없이 둘 다 잡혀야 한다');
  assert.equal(silenced.length, 0, 'ALLOWED 가 넓어지면 검사가 죽는다 — 그 사실을 뮤테이션이 보여야 한다');
});
