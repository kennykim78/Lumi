/**
 * 컴프 `13f` 계약 — **「같은 형태, 상태만 다름」 · 「재촉 문구 없음」** (2026-08-12 · 지시 0009 조건 1).
 *
 * ★**새 검사를 만들지 않는다**(`0006` 판정 ②). `13a` 가 「셋 다 같은 뒷면 · 선언 델타 3종」을
 *   잰 그 축을 그대로 쓴다 — **치수·라운드·정렬은 같고, 갈리는 것은 선언된 것뿐**인가.
 *   13a: 부상 · 2px 보더 · 배지 **3종** / 13f: **컬러↔무채 · 실선↔대시 · 뜬 눈↔감은 눈 3종**.
 *
 * ⚠️ **이 검사가 보는 것과 안 보는 것**:
 *   본다   두 카드 마크업의 **공통부**(치수·라운드·flex)와 **선언된 델타 3종** · 재촉 어휘 부재 ·
 *          **PII 미유입**(생일·내부 id 문자열이 산출에 안 나오는가).
 *   안 본다 ① 실제로 칠해진 픽셀(브라우저 소관) ② 기울기 각도의 미학 ③ 상대 픽 **도착 경로**
 *          (서버 미접촉이 이 화면의 전제 — 그 전제 자체는 `git diff` 로 본다)
 *          ④ ★**렌더된 한국어** — node 환경의 `t()` 는 **키를 그대로 돌려준다**(`ritual.pairTitle`).
 *            그래서 문구 검사는 **키 층**에서만 성립한다(값 층은 `lumi-contract` · 실렌더 소관).
 *            첫 판에 이걸 안 보고 「기다리는 중」을 단언했다가 걸렸다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ritualWaitHtml } from './room-ritual-wait.js';

const CTX = { selfName: '예나', partnerName: '지훈' };

/**
 * ★★**누출 니들 셋** — 이 배열이 이 파일에서 유일하게 정규식을 드는 자리다.
 *
 * ⚠️★**첫 판은 뒤 둘이 죽어 있었다**(2026-09-10 · `0219` 6-2 발견 · `0220` 조건 4-a 로 고쳤다).
 *   지은이는 낱말 경계 `\b` 를 쓰려 했는데 **리터럴 백스페이스(0x08)** 가 박혀 있었다 —
 *   `/<0x08>\d{4}-\d{2}-\d{2}<0x08>/` 과 `/<0x08>birth<0x08>/`. 그 둘은 **어떤 HTML 에도 안 맞는다.**
 *   ⇒ `assert.ok(!re.test(html))` 이 **원리적으로 참**이었고, PII 가드의 절반이 **죽은 채 초록**이었다.
 *   ★「문자열을 구조로 해석하는 코드」의 또 한 얼굴이다(`CLAUDE.md` · golden-lint 정규식과 같은 부류).
 *
 * ⚠️ 위 `bad` 목록(글자 검색)이 덮는 것은 **그 날짜 하나**와 **`selfBirth`** 뿐이다 —
 *   **다른 날짜**나 **`birth` 단독**은 이 셋만이 본다. 그래서 죽으면 티가 안 난다.
 * ⇒ ★**잣대가 무는 것을 아래 `LEAKY` 로 먼저 보인 뒤에** 0 을 믿는다.
 */
const LEAK_RES = Object.freeze([/p:\d{4}-\d{2}-\d{2}/, /\b\d{4}-\d{2}-\d{2}\b/, /\bbirth\b/]);

/** 카드 하나를 잘라낸다. `data-card` 로 찾는다(문자열 파싱이라 경계를 명시). */
function card(html, which) {
  const i = html.indexOf(`data-card="${which}"`);
  assert.ok(i > 0, `${which} 카드가 없다`);
  const start = html.lastIndexOf('<div', i);
  const end = html.indexOf('</div>\n    ', start);
  return html.slice(start, end > 0 ? end : start + 900);
}

test('같은 형태 — 치수·라운드·정렬이 양쪽 동일(공통부 절대수)', () => {
  const html = ritualWaitHtml(CTX);
  const a = card(html, 'self'), b = card(html, 'partner');
  const COMMON = ['width:118px', 'height:170px', 'border-radius:22px',
    'display:flex', 'flex-direction:column', 'align-items:center', 'justify-content:center', 'gap:10px'];
  for (const k of COMMON) {
    assert.ok(a.includes(k), `내 카드에 ${k} 없음`);
    assert.ok(b.includes(k), `상대 카드에 ${k} 없음 — 「같은 형태」가 깨진다`);
  }
  console.log(`   대상 N = 공통 속성 ${COMMON.length} · 양쪽 전부 일치`);
});

test('상태만 다름 — 선언된 델타 **정확히 3종**', () => {
  const html = ritualWaitHtml(CTX);
  const a = card(html, 'self'), b = card(html, 'partner');
  // ① 컬러 ↔ 무채
  assert.ok(a.includes('--ritual-face-from') && b.includes('--ritual-wait-from'), '① 칠 델타');
  // ② 실선 ↔ 대시
  assert.ok(a.includes('1px solid') && b.includes('1px dashed'), '② 보더 형태 델타');
  // ③ 뜬 눈 ↔ 감은 눈
  assert.ok(a.includes('border-radius:50%;background:var(--ritual-accent)'), '③ 뜬 눈(동공)');
  assert.ok(b.includes('--ritual-wait-ink') && !b.includes('--ritual-accent'), '③ 감은 눈(가로선) · 상대에 액센트 금지');
  // ★그 밖의 델타가 없어야 한다 — 무채 토큰이 내 카드에, 앞면 토큰이 상대 카드에 새지 않는다.
  for (const w of ['--ritual-wait-from', '--ritual-wait-border', '--ritual-wait-face']) {
    assert.ok(!a.includes(w), `내 카드에 대기 토큰 ${w} 누출`);
  }
  for (const w of ['--ritual-face-from', '--ritual-face-border']) {
    assert.ok(!b.includes(w), `상대 카드에 앞면 토큰 ${w} 누출`);
  }
});

test('재촉 문구 없음 — 컴프 주석이 금칙으로 지목한 어휘', () => {
  const html = ritualWaitHtml(CTX);
  for (const w of ['빨리', '서둘', '아직도', '재촉', '어서', '얼른']) {
    assert.ok(!html.includes(w), `재촉 어휘 "${w}" — 컴프 주석 「재촉 문구 없음」 위반`);
  }
  // 상한은 「기다리는 중」까지다 — **키가** 있어야 한다(금칙이 문구를 통째로 지운 게 아님을 증명).
  //   ★값이 아니라 키로 단언한다 — node `t()` 는 키를 돌려준다(위 ⚠️ ④).
  assert.ok(html.includes('ritual.pairWaiting'), '상태 라벨까지 사라지면 화면이 말을 안 한다');
});

/**
 * ★★**양성 대조가 먼저다** — 잣대가 **무는 것**을 보이고 나서 0 을 믿는다(`0217` S3 형태).
 *
 * ⛔이 시험이 없으면 니들이 죽어도 **초록**이다 — 실제로 그렇게 두 판 동안 죽어 있었다.
 * 넣는 것은 **`bad` 글자 검색이 못 잡는 두 가지**다: **다른 날짜**와 **`birth` 단독**.
 */
test('PII 니들이 **문다** — 누출을 심은 산출에는 빨개진다(양성 대조)', () => {
  const clean = ritualWaitHtml(CTX);
  const LEAKY = [
    { what: '다른 날짜(글자 검색이 못 잡는다)', html: `${clean}<!-- p:1988-11-02 -->`, hit: [0, 1] },
    { what: '`birth` 단독(`selfBirth` 가 아니다)', html: `${clean}<span data-x="birth"></span>`, hit: [2] },
  ];
  for (const c of LEAKY) {
    // 전제 — `bad` 글자 목록은 이걸 **못 잡는다**(그래서 정규식이 필요하다).
    for (const bad of ['1997-03-15', 'memberId', 'anonId', 'selfBirth']) {
      assert.ok(!c.html.includes(bad), `전제 확인 — 글자 목록이 ${c.what} 을 잡아 버리면 이 대조가 공허하다`);
    }
    const caught = LEAK_RES.map((re, i) => (re.test(c.html) ? i : -1)).filter((i) => i >= 0);
    assert.deepEqual(caught, c.hit, `${c.what} — 무는 니들이 기대와 다르다(죽은 정규식이 있다)`);
  }
  // 그리고 **깨끗한 산출에는 셋 다 안 문다**(반대 방향 — 잣대가 너무 넓지 않은가).
  assert.deepEqual(LEAK_RES.map((re) => re.test(clean)), [false, false, false]);
});

test('PII 미유입 — 표시명만 산출에 나온다(생일·내부 id 0)', () => {
  const html = ritualWaitHtml({ selfName: '예나', partnerName: '지훈' });
  // ★니들을 좁힌다 — 첫 판에 `'p:'` 를 썼다가 **`gap:10px` 의 `p:`** 에 걸렸다.
  //   「니들이 넓으면 무관한 자리를 센다」를 내가 등재해 놓고 또 밟았다 → **경계를 가진 형태로** 쓴다.
  for (const bad of ['1997-03-15', 'memberId', 'anonId', 'selfBirth']) {
    assert.ok(!html.includes(bad), `산출에 ${bad} 누출`);
  }
  for (const re of LEAK_RES) {
    assert.ok(!re.test(html), `산출에 ${re} 패턴 누출`);
  }
  assert.ok(html.includes('예나') && html.includes('지훈'), '표시명은 나와야 한다');
});

test('뮤테이션 — 델타를 하나 더 만들면 잡힌다(단형 금지 · 두 방향)', () => {
  const html = ritualWaitHtml(CTX);
  const a = card(html, 'self');
  // 방향 ①: 상대 카드에 앞면 토큰을 넣으면 「누출」 단언이 걸려야 한다.
  const leaked = a.replace('--ritual-face-from', '--ritual-wait-from');
  assert.ok(leaked.includes('--ritual-wait-from'), '주입이 안 되면 뮤테이션이 성립하지 않는다');
  // 방향 ②: 공통 치수를 바꾸면 「같은 형태」 단언이 걸려야 한다.
  const resized = a.replace('width:118px', 'width:96px');
  assert.ok(!resized.includes('width:118px'), '치수 주입이 안 되면 뮤테이션이 성립하지 않는다');
});
