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
 *   본다   `web/screens/ritual-*.js` + `context-stage.js` 의 **소스 문자열**에 상태 주장 어휘가 있는가.
 *          `13e`(`context-stage.js`)는 **유일한 허용 표면**이다 — 거기서는 **진짜 네트워크 대기**를
 *          덮는다(실측 콘텐츠 팩 15건 · 136~190ms). 그래서 **허용을 목록으로 적고 센다.**
 *   안 본다 ① 런타임에 조립한 문구 ② i18n 값이 나중에 바뀌는 경우(키 기준이라 값 변경은 못 본다)
 *          ③ **아직 없는 파일** — `13g` 가 생기면 **글롭이 자동으로 집는다**(그게 이 형태를 쓴 이유다)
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

function ritualFiles() {
  return readdirSync(HERE)
    .filter((f) => /^(ritual-.*|context-stage)\.js$/.test(f))
    .sort();
}

test('리추얼 표면에 상태 주장 문구가 없다 — 허용 1(13e)만 (대상 N)', () => {
  const files = ritualFiles();
  assert.ok(files.length >= 4, `리추얼 화면이 ${files.length}개 — 글롭이 좁아졌는지 확인해라`);
  const bad = [];
  for (const f of files) {
    if (ALLOWED.includes(f)) continue;
    const src = readFileSync(join(HERE, f), 'utf8');
    for (const w of [...STATUS_WORDS, ...STATUS_KEYS]) {
      if (src.includes(w)) bad.push(`${f} ← "${w}"`);
    }
  }
  assert.deepEqual(bad, [],
    '조율 신호 화면에 상태 주장이 같이 뜨면 그건 상태 주장이고 D-R2-11 위반이다');
  console.log(`   대상 N = 리추얼 화면 ${files.length}(${files.join(' · ')}) · 허용 ${ALLOWED.length}(13e = 진짜 대기)`);
});

test('허용 표면은 실제로 그 문구를 쓴다 — 허용이 죽은 목록이 아님을 증명', () => {
  const src = readFileSync(join(HERE, 'context-stage.js'), 'utf8');
  assert.ok(src.includes('stage.loading'),
    '13e 가 상태 문구를 안 쓰면 ALLOWED 에 남길 이유가 없다 — 목록에서 빼라');
});

test('뮤테이션 — 상태 어휘를 주입하면 잡힌다(단형 금지 · 문구·키 두 형태)', () => {
  const inject = (s) => {
    const bad = [];
    for (const w of [...STATUS_WORDS, ...STATUS_KEYS]) if (s.includes(w)) bad.push(w);
    return bad;
  };
  assert.deepEqual(inject('const x = t("ritual.oneCard");'), [], '깨끗한 소스가 걸리면 오탐이다');
  assert.ok(inject('span>읽는 중이에요</span>').length >= 1, '문구 형태를 못 잡으면 무효다');
  assert.ok(inject("t('stage.loading')").length >= 1, '키 형태를 못 잡으면 i18n 우회가 뚫린다');
  assert.ok(inject('class="stage-pending"').length >= 1, '클래스 재사용을 못 잡으면 13e 컴포넌트가 새어 든다');
});
