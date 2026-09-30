/**
 * ★★**아카이브 이벤트는 플래그가 아니라 데이터에 걸려 있다** — 잠금 (2026-09-01 · 지시 `0140` 조건 2).
 *
 * `0139` 실측: 과금 계열 발화 **12곳** 중 `report_purchase`·`report_scroll_depth` 는
 * `premiumEnabled` 뒤라 KR 도달 0 이다(`_workspace/0112/ga4-after.txt` · 2026-08-28 11:42 · 네 표면).
 * 그런데 **`report_reopen`·`report_read_complete` 는 그 게이트 뒤가 아니다** — **아카이브 뷰**에 있고,
 * 그 뷰는 `lumi:reports` 가 **비면 안 열린다**. ⇒ `web/premiumOff.test.js` 는 **그 축을 안 본다.**
 *
 * ★**막으라는 게 아니다**(과금 코드 무접촉) — ★**「무엇에 걸려 있는지」가 바뀌면 울게** 한다.
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**(관측 대상을 먼저 적는다):
 *   · **본다** — ① `lumi:reports` 에 **쓰는 자가 하나뿐인가**(`saveReport`) ② 그 하나를 **부르는 자리가
 *     결제 완료 경로 하나뿐인가** ③ 그 경로가 **`premiumEnabled` 뒤인가** ④ 아카이브 두 진입이
 *     **기록을 요구하나**(`latestReport()` 가 없으면 되돌아가나) ⑤ 두 이벤트가 그 안에서만 나나.
 *   · ⛔**안 본다** — **실행**이다. 브라우저를 안 띄운다. 「KR 에서 안 나갔다」의 근거는 이 초록이 아니라
 *     `_workspace/0112/ga4-after.txt`(2026-08-28 11:42 · 커밋 이력은 그 파일 옆 보고 `0113`)다.
 *   · ⛔**안 본다** — **구매 이력이 이미 있는 기기**. 그런 기기에서는 **나간다**(그게 이 축의 요점이다).
 *
 * ★★★**지금 참을 미래 참으로 쓰지 마라.**
 *   1차 오픈에서 노출이 0으로 **보이는** 이유는 「결제가 없으니 구매 이력이 생길 수 없다」는 **추론**이다.
 *   ⇒ **과금이 켜지는 날 이 추론은 그날로 거짓이 된다.** 그때 이 파일이 울어야 한다(아래 `RA3`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin } from 'node:path';

const ROOT = pjoin(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(pjoin(ROOT, p), 'utf8');
const APP = read('web/app.js');
const STORE = read('web/reportsStore.js');

/** 주석을 걷는다 — 「언급」을 「쓴다」로 세지 않으려고(이 저장소가 여러 번 데인 자리). */
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|\n)([^\n]*?)(\/\/[^\n]*)/g, (m, a, b, c) => a + b + c.replace(/[^\n]/g, ' '));
}
const APP_CODE = stripComments(APP);

/** `web/**` 의 제품 소스(테스트·미러 제외). */
function productFiles() {
  const out = [];
  const walk = (rel) => {
    for (const e of readdirSync(pjoin(ROOT, rel), { withFileTypes: true })) {
      const p = `${rel}/${e.name}`;
      if (e.isDirectory()) walk(p);
      else if (/\.js$/.test(e.name) && !/\.test\.js$/.test(e.name) && !/\.static\.js$/.test(e.name)) out.push(p);
    }
  };
  walk('web');
  return out;
}

test('RA1 ★아카이브를 채우는 자는 **하나뿐**이다(쓰는 문이 늘면 운다)', () => {
  /* 저장소 키를 아는 파일이 `reportsStore.js` 하나여야 한다 — 다른 곳에서 쓰면 게이트가 무의미해진다. */
  const holders = productFiles().filter((f) => stripComments(read(f)).includes("'lumi:reports'"));
  assert.deepEqual(holders, ['web/reportsStore.js'],
    `\`lumi:reports\` 를 직접 아는 파일이 ${holders.length}개다 — ${holders.join(' · ')}. `
    + '쓰는 문이 늘면 「과금 뒤에서만 쌓인다」가 깨진다');
  /* 그리고 그 파일에서 실제로 쓰는 export 는 `saveReport` 다. */
  assert.match(STORE, /export function saveReport\(/, 'saveReport 가 사라졌다 — 이 잠금의 좌표가 깨졌다');
});

test('RA2 ★★그 하나를 부르는 자리가 **결제 완료 경로 하나**다', () => {
  /* ★★2026-09-30(판정 `0326` §3-①) — **또 뒤집혔다.** 「열 때마다 저장」은 결과만 봐도(리포트를 안 열어도)
   *   저장했다(계산을 결과 때 미리 하므로). ⇒ 저장은 **「본문이 처음 보일 때 한 번」** · 같은 키 답 있으면 안 덮는다.
   *   그 규율은 `reportsStore.pinReportOnce` 가 든다 ⇒ 화면 쪽 문은 **`saveReport` 또는 `pinReportOnce` 를 합쳐 한 곳**이다
   *   (「쓰는 문이 하나」는 그대로 지킨다 · 좌표만 옮긴다). */
  const callers = productFiles()
    .filter((f) => f !== 'web/reportsStore.js')
    .flatMap((f) => stripComments(read(f)).split('\n')
      .map((line, i) => ({ f, n: i + 1, line }))
      .filter((r) => /\b(?:saveReport|pinReportOnce)\s*\(/.test(r.line)));
  assert.equal(callers.length, 1,
    `saveReport·pinReportOnce 호출부가 ${callers.length}곳이다 — ${callers.map((c) => `${c.f}:${c.n}`).join(' · ')}. `
    + '한 곳이 아니면 「구매해야만 쌓인다」가 더 이상 참이 아니다');
  /* ★★2026-09-07(지시 `0202` · Kenny) — **뜻이 뒤집혔다.** 옛 단언은 「결제 완료 직후여야 한다」였다.
   *   결제가 없어졌으니 그 자리는 **리포트를 여는 순간**이다(15장 §0 v2 핀: 열 때마다 저장).
   *   ⇒ 「호출부가 하나」는 **그대로 지킨다**(쓰는 문이 늘면 잠금이 무너진다) · **어디냐만** 바꾼다.
   *   ~~`await reportResult(` 직후~~ ⇒ 0326: **첫 표시 신호(`shown`) 뒤**다. */
  const at = APP_CODE.indexOf('pinReportOnce(');
  assert.ok(at > 0, 'app.js 에 pinReportOnce 호출이 없다 — 좌표가 깨졌다');
  const before = APP_CODE.slice(Math.max(0, at - 400), at);
  assert.match(before, /!shown/,
    'pinReportOnce 가 **첫 표시 신호** 뒤가 아니다 — 핀은 「본 것」만 지킨다(0326 §3-①)');
  /* 가게 쪽 — `pinReportOnce` 가 `saveReport` 를 부르는 **유일한** 자리다(가게 안 문도 하나). */
  const STORE_CODE = stripComments(STORE);
  assert.equal((STORE_CODE.match(/\bsaveReport\s*\(/g) || []).length, 2,
    'reportsStore.js 의 saveReport( 는 정의 1 + pinReportOnce 안 호출 1 이어야 한다');
  // ⛔결제 계측은 이제 아무 데도 없다 — 그 사실을 값으로 든다(선언은 analytics.js 에 남아 있다).
  assert.equal(/trackReportPurchase\(/.test(APP_CODE), false,
    'app.js 에 결제 계측이 남아 있다 — 해제(0202)가 덜 됐다');
});

test('RA3 ★★★그 경로는 `premiumEnabled` 뒤에 있다(★과금이 켜지면 이 줄이 뜻을 잃는다)', () => {
  /* ★★★2026-09-07(지시 `0202` · Kenny) — **이 자가 예고한 날이 왔다.** 옛 단언은
   *   「결제 CTA 가 `premiumEnabled` 삼항 뒤에 있다」였고, 그것이 「1차 오픈에서 아카이브 이벤트 노출 0」의
   *   **유일한 근거**였다. 그런데 근거가 **추론**이었다: 결제가 없다 → 구매 이력이 안 생긴다 → 아카이브가 안 열린다.
   *   ⇒ 이제 리포트는 **누구나 연다.** 첫 칸이 사라졌으니 **그 추론은 끝났다** —
   *     「노출 0」은 더 이상 참이 아니고, 그 사실을 **여기 적어서** 다음 사람이 옛 결론을 인용하지 않게 한다.
   *   ★지키는 것이 바뀌었다: 「과금 뒤에 있나」 → **「과금이 흔적 없이 사라졌나」**. */
  assert.equal(/premiumEnabled/.test(APP_CODE.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')), false,
    'app.js 코드에 `premiumEnabled` 가 남아 있다(주석은 제외) — 해제(0202)가 덜 됐다');
  assert.equal(/const ctaBox = premium/.test(APP_CODE), false,
    '옛 과금 삼항이 남아 있다');
  /* ⛔플래그 **자체**는 지우지 않는다(발주 §1 「해제 ≠ 삭제」 · 검수 뒤 되살릴 수 있어야 한다). */
  const flags = read('web/flags.js');
  assert.match(flags, /premiumEnabled/, '플래그 정의까지 지웠다 — 되살릴 자리가 없어진다');
  const kr = JSON.parse(read('locale/kr/config.json'));
  assert.equal(kr.features.premiumEnabled, false, '로케일 config 는 손대지 않았다(읽는 곳이 0 이라 뜻이 없다)');
});

test('RA4 ★아카이브 두 진입이 **기록을 요구한다**(없으면 되돌아간다)', () => {
  for (const fn of ['function reportReviewSection()', 'function renderReportArchive()']) {
    const at = APP_CODE.indexOf(fn);
    assert.ok(at > 0, `${fn} 을 못 찾았다 — 좌표가 깨졌다`);
    const body = APP_CODE.slice(at, at + 900);
    assert.match(body, /latestReport\(\)/, `${fn}: 기록을 안 읽는다`);
    assert.match(body, /if \(!latest/, `${fn}: 기록이 없을 때 **되돌아가는 분기**가 없다`);
  }
});

test('RA5 ★두 이벤트는 **아카이브 안에서만** 난다(밖으로 새면 운다)', () => {
  for (const ev of ['report_reopen', 'report_read_complete']) {
    const hits = [...APP_CODE.matchAll(new RegExp(`['"]${ev}['"]`, 'g'))].map((m) => m.index);
    assert.equal(hits.length, 1, `${ev} 발화가 ${hits.length}곳이다 — 한 곳이어야 「아카이브 안에서만」이 참이다`);
    /* 그 자리가 아카이브 구간 안인가 — 재열람 렌더 함수의 시작 뒤. */
    const archiveAt = APP_CODE.indexOf('function renderReportArchive()');
    const reviewAt = APP_CODE.indexOf('function reportReviewSection()');
    const start = Math.min(archiveAt, reviewAt);
    assert.ok(hits[0] > start,
      `${ev} 가 아카이브 구간 **밖**에서 난다 — 구매 이력 없이도 나갈 수 있다`);
  }
});
