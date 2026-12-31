/**
 * `0240` 조건 3 의 잠금 — ★**반증 기회 · 등재 하나 · 꼴 자 하나**.
 *
 * ⚠️이 시험들이 **보는 것**: 자가 **무엇을 훑었고 무엇을 뺐는지**가 값으로 남아 있나.
 *    **안 보는 것**: 그 줄이 실제로 애매한가(사람이 읽는다) · 브라우저 렌더.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
import {
  measure as renderMeasure, SLOT_EXCLUDED, RENDER_ROOTS, REOPEN_WHEN,
  SCORE_VERDICT, SCORE_VERDICT_COUPLE, commentMask,
} from './0240-score-render.mjs';
import { measure as lensMeasure, LENS_NOTE } from './0240-lens-note.mjs';
import { sweep as shapeSweep, shapeRe, PLACE_WORDS, GRAMMAR_EXCLUDED, SCOPES, BASELINE } from './0240-count-shape.mjs';
import { BANNED_COUNT_PHRASE } from './0234-step-material.mjs';

test('N1 ★★3-a — **반증 기회가 없다**는 것을 분모와 함께 든다(⛔0 으로 안 적는다)', () => {
  const m = renderMeasure();
  assert.ok(m.scanned > 100, `★훑은 제품 파일이 ${m.scanned} 뿐이다 — 이 0 이 얇다`);
  assert.ok(m.skipped > 0, '★뺀 파일(미러·시험)이 0 — 뺀 것을 세지 않으면 분모를 못 읽는다');
  /* ★★**2026-09-21 `0273` ■1-④ — 나르기와 그리기를 갈랐다.**
     걸음 **C**(팩 로더 `web/v2Pack.js`)가 서면서 `packRead`·`wired` 가 **의도대로** 0 에서 움직였다.
     ⛔덫을 내리지 않는다 — `packRead` 는 **파일 집합**으로 잠그고(새 소비자가 생기면 운다),
     이 자의 진짜 물음(「`{score}` 가 **그려지나**」)은 `rendered` 로 잠근다. */
  /* ★★**2026-09-21 `0275` ■2 — 걸음 B 가 서면서 또 한 번 좁혔다.**
     `stepRead`·`packRead` 가 **의도대로** 0 에서 움직였다(걸음 ①·② 화면이 팩 키를 읽는다).
     ⇒ ⛔덫을 내리지 않는다 — **3-a 가 묻는 것은 `{score}`** 이고 그 축은 `slotRead` 다.
     ★`slotRead` 는 **여전히 0** 이므로 「반증 기회가 없다」는 그대로 참이다. */
  /* ★★**한 이름이 둘을 가리키고 있었다**(2026-09-22 · `0284` 실측 — 「말하는 줄 ≠ 하는 줄」 여덟째).
     앞 판의 `packFiles` 는 **글자 `_v2` 가 있는 파일**이었다(열넷 중 **하나만** 읽기 · 나머지는
     주석과 **등재 산문**). ⇒ 자를 둘로 갈랐다:
       `packFiles`     — 팩 **경로**를 만지는 파일 = **로더 하나**여야 한다(늘면 두 경로가 생긴 것이다).
       `consumerFiles` — **로더를 부르는** 파일 = ★이 축이 원래 물으려던 「새 소비자」.
     판단: 소비자 **다섯**(면 다섯의 화면)을 등재한다 · 근거: 면마다 제 팩을 읽는 것이 뼈대의 꼴이고,
     여섯째가 생기면 여기가 **다시 운다**. */
  assert.deepEqual(m.packFiles, ['web/v2Pack.js'],
    '★팩 **경로**를 만지는 파일이 늘었다 — 로더 말고 또 누가 읽나(두 경로는 조용히 갈린다)');
  assert.deepEqual(m.consumerFiles, [
    'web/screens/v2-board-lenses.js', 'web/screens/v2-couple-steps.js',
    'web/screens/v2-curious-steps.js',
    'web/screens/v2-keep.js', // P3 card collection (frozen mock 2026-12-24-p3-keep-share): card names from the tarot pack only
    'web/screens/v2-report-sections.js',
    'web/screens/v2-room-view.js', // 여섯째 = 궁합 면 방 화면 19a · `0364 §20-4` · 같은 PACK · 같은 슬롯 함수
    'web/screens/v2-today-steps.js',
  ], '★`_v2` 팩 **소비자**가 달라졌다 — 새 소비자가 생겼으면 **판정을 받아라**(⛔목록만 늘리지 마라)');
  // v2-keep reads one _v2 pack, the tarot pack of the screen language (batch D, ko-gated plan). Any other call shape fails here.
  const keepCode = readFileSync(join(ROOT, 'web/screens/v2-keep.js'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).replace(/^\s*\/\/.*$/gm, '');
  assert.deepEqual([...keepCode.matchAll(/\bloadV2Pack\(\s*([^)]*?)\s*\)/g)].map((x) => x[1]), ["'tarot'"],
    'v2-keep.js may load only the tarot pack, in the screen language');
  /* ★T1 `0364 §20-4` — 여섯째를 등재한 같은 커밋의 울릴 것: `v2-room-view.js` 의 `loadV2Pack(` 인자는 전부 가져온 식별자 `PACK`
     (따옴표 팩 이름 0). 주석을 걷고 잰다(주석의 `loadV2Pack('x')` 예시는 호출이 아니다). 호출 0 이면 던진다(모르면 터진다). */
  const roomSrc = readFileSync(join(ROOT, 'web/screens/v2-room-view.js'), 'utf8');
  const roomCode = roomSrc.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).replace(/^\s*\/\/.*$/gm, '');
  const callArgs = [...roomCode.matchAll(/\bloadV2Pack\(\s*([^)]*?)\s*\)/g)].map((x) => x[1]);
  assert.ok(callArgs.length >= 1, '★v2-room-view.js 에서 loadV2Pack( 호출을 하나도 못 찾았다(자가 눈이 멀었다)');
  assert.deepEqual(callArgs.filter((a) => a !== 'PACK'), [],
    '★v2-room-view.js 가 팩 이름을 **글자로** 적었다 — 같은 면은 가져온 PACK 을 쓴다(면마다 제 팩 · 글자 이름 0)');
  /* ★★**2026-09-21 `0282` §3 — 궁합 면 뼈대가 서면서 지도가 **둘**이 됐다.**
     판단: `web/v2CoupleKeys.js` 를 등재한다 · 근거: 이 축이 막는 것은 「**지도 밖에서** 키를 읽는 것」이고
     새 파일은 **지도 그 자체**다(오늘 면 지도와 같은 꼴 · 재료표와 대는 잠금 `web/v2CoupleKeys.test.js` 동반).
     ⛔목록만 늘린 것이 아니다 — 세 번째가 생기면 여기가 **다시 운다**. */
  /* ★「그 사람」 면(`0282` §3)이 서면서 지도가 **셋**이 됐다 — 전부 **지도 그 자체**다.
     ⚠️같은 회차에 이 자를 **따옴표 안**으로 좁혔다: `step` 이라는 **변수**를 쓰는 화면이
     「걸음 키를 읽는 곳」으로 잡히고 있었다(식별자 ≠ 문자열). 안 좁혔으면 여기 화면 둘이 섞인다. */
  /* 12/24: the chats read flow band words of a _talk pack (`step.hard` .. `step.good`). Those are not v2 step map keys:
     no v2 step key has that name. A line leaves this list only when every quoted `step.` text on it is a band word or a
     whole `step.${band}` template, and its file never touches the v2 loader or key maps. Anything else still counts. */
  const bandWords = Object.keys(JSON.parse(readFileSync(join(ROOT, 'content/ko/_talk/friend-result.json'), 'utf8')))
    .filter((k) => k.startsWith('step.')).map((k) => k.slice('step.'.length));
  const v2Step = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
  assert.deepEqual([...bandWords].sort(), ['caution', 'good', 'hard', 'neutral', 'smooth']);
  assert.deepEqual(bandWords.filter((w) => `step.${w}` in v2Step), [], 'a v2 step key now has a band word name');
  const isBandLine = (text) => {
    const literals = [...text.matchAll(/(['"`])step[.](.*?)\1/g)].map((x) => x[2]);
    return literals.length > 0 && literals.length === text.split(/['"`]step[.]/).length - 1
      && literals.every((x) => bandWords.includes(x) || /^[$][{](?:band|(?:favor|step)[.](?:band|from|to))[}]$/.test(x));
  };
  const usesV2 = (file) => /loadV2Pack|v2(?:Pack|StepKeys|BoardKeys|CoupleKeys|CuriousKeys)[.]js/.test(readFileSync(join(ROOT, file), 'utf8'));
  assert.equal(isBandLine("say(`step.${favor.band}`)"), true);
  assert.equal(isBandLine("say('step.hard') + say('step.score.1')"), false);
  assert.equal(isBandLine("say(`step.${family}`)"), false);
  assert.equal(isBandLine("const F = 'step.q1-q2-q3'"), false);
  const mapRead = m.stepRead.filter((h) => !isBandLine(h.text) || usesV2(h.file));
  assert.deepEqual([...new Set(mapRead.map((h) => h.file))].sort(),
    ['web/v2BoardKeys.js', 'web/v2CoupleKeys.js', 'web/v2CuriousKeys.js', 'web/v2StepKeys.js'],
    '★걸음 키를 읽는 파일이 달라졌다 — 지도 밖에서 키를 읽기 시작했으면 **판정을 받아라**');
  /* ★★**2026-09-21 `0280` — 반증 기회가 **열렸고 답했다**.**
     걸음 ④ 가 서면서 `{score}` 가 제품에 그려진다(`slotRead` 0 → 2 · 팩 키 경로).
     ⇒ ⛔0 으로 되돌리지 않는다. 대신 ★**판정이 적혀 있는가**를 잠근다 —
     이 자의 일은 「0 을 지키기」가 아니라 「열리면 판정을 받기」였다. */
  assert.ok(m.slotRead.length > 0, '★`{score}` 가 다시 0 이 됐다 — 걸음 ④ 가 사라졌나(판정과 같이 읽어라)');
  assert.ok(SCORE_VERDICT && SCORE_VERDICT.verdict,
    '★`{score}` 가 그려지는데 **판정이 없다** — `0240-score-render` 를 돌려 「합류 걸음 뒤」인지 적어라');
  assert.match(SCORE_VERDICT.drawnAt, /합류/, '★판정이 **어느 걸음**인지를 안 말한다');
  assert.equal(SCORE_VERDICT.face, 'today', '★판정이 어느 면인지 안 적혔다(면마다 다시 판정한다)');
  /* ★★**면이 둘이 됐다**(2026-09-22 · `0286` §1-ⓕ) — 궁합 면에도 `{score}` 가 그려진다.
     ⇒ 앞 판정의 `pending`(「궁합 면은 아직 안 그린다」)이 **거짓이 됐다** ⇒ 판정을 하나 더 받는다.
     판단: 궁합의 합류 걸음은 **④ 이해**이고 배지는 거기에만 붙는다 · 근거: 09장 §1 이 그 걸음을
     「넷의 합류」로 적었다 · ⛔값은 **A(나)의 오늘 favor**(§2 48행)이지 상대의 날이 아니다. */
  assert.equal(SCORE_VERDICT_COUPLE.face, 'couple', '★궁합 면 판정이 없다');
  assert.match(SCORE_VERDICT_COUPLE.drawnAt, /합류/, '★궁합 판정이 **어느 걸음**인지를 안 말한다');
  assert.match(SCORE_VERDICT_COUPLE.source, /favor/, '★궁합 배지의 **출처**가 안 적혔다');
  assert.match(SCORE_VERDICT.pending, /0286/, '★앞 판정의 `pending` 이 아직 「안 그린다」로 남아 있다');
  /* ★★오늘 면 판정은 **거뒀다**(2026-09-28 · `0309 §9-4 (c)` · 컴프 8b 점수 0) — 거둔 사유가 적혀 있어야 한다. */
  assert.match(SCORE_VERDICT.withdrawn || '', /0309/, '★오늘 면 {score} 판정을 거둔 기록이 없다');
  assert.equal(readFileSync(join(ROOT, 'web/screens/v2-today-steps.js'), 'utf8').includes('SCORE_BY_BAND'), false,
    '★오늘 면이 다시 `{score}` 지도를 읽는다 — 거둔 판정과 어긋난다');
  /* ★옛 스트림은 **살아 있다** — 0 이면 「배선이 없다」와 「제품이 없다」를 못 가른다. */
  assert.ok(m.legacy.length > 10, '★옛 스트림 호출이 0 — 대조군이 죽었다');
});

test('N2 ★3-a 의 오탐 등재는 **살아 있고 사유가 있다**(⛔조용히 좁히지 않았다)', () => {
  const m = renderMeasure();
  /* ★★`0280` 로 셋이 움직였다 — ① 주석 줄을 **구조적으로** 뺐고 ② **팩 키 경로**를 같이 세고
     ③ 그 결과 공허해진 손 등재 하나를 내렸다(`slotStale` 이 물었다).
     ⇒ 슬롯 줄 3 → **4**(팩 키 2 늘고 주석 1 빠짐) · 등재 2 → **1**. */
  /* ★★`0282` §3 로 셋이 늘었다 — **전부 `web/skeletonTemp.js` 의 산문**이다(임시를 적는 목록).
     ⇒ 슬롯 줄 4 → **7** · 등재 1 → **2**(파일째 하나) · ⛔`slotRead` 는 **그대로 2**(v2StepKeys 의 팩 키).
     ★늘어난 셋이 「그린다」가 아니라 「말한다」였다는 것이 이 회차의 발견이다. */
  /* ★★**7 → 10**(2026-09-22 · `0286`) — 셋이 움직였다:
       ⓐ **아홉째 얼굴**: 블록 주석의 **이음줄**이 앞머리 잣대를 빠져나가고 있었다(`commentMask` 신설)
          ⇒ `web/skeletonTemp.js` 의 산문 줄이 **빠졌다**(슬롯 −1 · 그 손 등재는 **내렸다**).
       ⓑ 궁합 면 배선이 서면서 `SCORE_BY_BAND` **다섯 줄**이 팩 키 경로로 들어왔다(+5).
       ⓒ `scoreKeyOf` 의 **던지는 문구** 한 줄이 들어왔다(+1 · ⛔그리는 줄이 아니라 **등재**했다).
     ⇒ 슬롯 줄 **10** · 보간 1 · 등재 오탐 **2**(ReportView 1 + 던지는 줄 1) · 진짜 읽기 **7**. */
  /* ★★**10 → 12**(2026-12-17 · 오늘 결과 화면 새 시안) — `web/screens/v2-today-steps.js` 의 `RESULT_SLOTS` 두 줄
     (morning/afternoon · evening/night → `today.slot.*` t() 키 짝)이 슬롯 이름을 글자로 든다. 그리는 줄이 아니라 **키 이름표**다(등재 오탐 아님 · 진짜 읽기 아님). */
  assert.equal(m.slotAll.length, 12, `슬롯 이름이 글자로 있는 줄이 12 가 아니다 — ${m.slotAll.length}`);
  /* ★★**1 → 2**(2026-12-17 · 오늘 결과 화면 새 시안) — 점수 막대 칠하기 `style.width = \`${score}%\`` 한 줄이 늘었다.
     보이는 글자가 아니라 **CSS 너비**다(점수 글자는 `t('personDetail.todayScore')` 의 `{score}` 치환으로 간다). */
  assert.equal(m.interp.length, 2, '★보간(`${score}`) 이 2 가 아니다');
  assert.equal(m.slotExcluded.length, 2, '★등재로 걸러진 줄이 2 가 아니다(ReportView 1 + 던지는 줄 1)');
  /* ★★**7 → 8**(2026-12-17 · 오늘 결과 화면 새 시안) — 늘어난 한 줄은 `web/screens/v2-today-steps.js:466` 의
     `t('personDetail.todayScore').replace('{score}', …)` — 히어로 카드의 「N점」을 **실제로 그리는** 줄이다(오탐 아님). */
  assert.equal(m.slotRead.length, 8, '★실제로 그리는 줄이 8 이 아니다 — 오탐이 새로 섞였나');
  /* ★★**자가 주석을 주석으로 보는지** 양성·음성으로 문다(⛔안 물으면 `commentMask` 가 조용히 죽는다). */
  const mask = commentMask([
    '/* 여는 줄 */',
    'const a = 1;',
    '/* 여기서 열고',
    '   이음줄 — 앞머리에 별이 없다',
    '   닫는다 */',
    'const b = 2;',
  ]);
  assert.deepEqual(mask, [true, false, true, true, true, false],
    '★블록 주석의 **이음줄**을 코드로 센다 — 아홉째 얼굴이 돌아왔다');
  assert.deepEqual(m.slotStale, [], '★썩은 등재가 있다 — 그 줄이 사라졌다');
  for (const x of SLOT_EXCLUDED) assert.ok(x.why.length > 30, `등재에 사유가 없다 — ${x.at}`);
  assert.ok(RENDER_ROOTS.includes('web'), '★`web/` 를 안 훑으면 이 축이 공허하다');
});

test('N3 ★★3-b 등재 — 「렌즈」를 말하면서 **이름은 0**, 그리고 **대조가 0 이 아니다**', () => {
  const m = lensMeasure();
  assert.ok(m.board >= 3, `보드 맥락 줄이 ${m.board} — 「세 번 말한다」가 안 선다`);
  assert.equal(m.named.length, 0, '★이름을 주는 줄이 생겼다 — 그러면 이 등재를 내려야 한다');
  /* ★대조 — 같은 장이 **다른 보드 슬롯의 이름은 준다**. 0 이면 「이 장이 원래 이름을 안 쓴다」가 된다. */
  assert.ok(m.namesElsewhere > 0, '★대조가 0 — 「렌즈만 이름이 없다」를 말할 수 없다');
  assert.equal(LENS_NOTE.count, 30, '묶인 문구가 30 이 아니다');
  assert.ok(LENS_NOTE.retireWhen.length > 20, '★등재에 **내려갈 조건**이 없다 — 그러면 영원히 남는다');
});

test('N4 ★3-c 꼴 자가 **문다** — 양성·음성 둘 다', () => {
  const re = () => shapeRe();
  const hit = (s) => { const r = re(); return [...s.matchAll(r)].length; };
  /* 양성 — 자리 이름 + 수. ⛔**금지어를 글자로 타이핑하지 않는다**(`M17` 이 그 줄을 문다) —
   *   ★등재 상수에서 **조립**한다. 그러면 이 자가 **그 금지어를 실제로 문다**는 것도 같이 든다. */
  assert.ok(hit(`질문 ${BANNED_COUNT_PHRASE}는 13 이다`) > 0, '★양성이 안 걸린다 — 자가 죽었다');
  assert.ok(hit('자리 수를 적어라') > 0);
  assert.ok(hit('칸수') > 0, '공백 없는 꼴도 문다');
  // 음성 — 뒤에 한글이 붙으면 다른 말이다.
  assert.equal(hit('슬롯 수정'), 0, '★`수정` 을 물었다 — 잣대가 너무 넓다');
  assert.equal(hit('화면 수직 정렬'), 0);
  assert.ok(PLACE_WORDS.length >= 5, '자리 이름 목록이 얇다');
});

test('N5 ★★3-c 문법 오탐을 **갈라서 뺐고 그 수를 찍는다**', () => {
  const rows = shapeSweep();
  const total = rows.reduce((n, r) => n + r.cand.length, 0);
  assert.ok(total > 0, '후보가 0 — 이 자가 아무것도 안 본다');
  for (const g of GRAMMAR_EXCLUDED) {
    const n = rows.reduce((a, r) => a + (r.grammar[g.id] || 0), 0);
    assert.ok(n > 0, `★\`${g.id}\` 를 한 번도 안 뺐다 — 썩은 등재다(내려라)`);
    assert.ok(g.why.length > 20, `사유가 없다 — ${g.id}`);
    /* ★양성·음성 둘 다 — 표본을 **규칙 옆에** 둔다(줄 번호로 못 박지 않는다). */
    assert.equal(g.test(g.sample.line, g.sample.at), true, `★\`${g.id}\` 가 제 표본을 안 문다 — 규칙이 무작동이다`);
    assert.equal(g.test(g.counter.line, g.counter.at), false, `★\`${g.id}\` 가 진짜 쓰임까지 문다 — 너무 넓다`);
  }
});

test('N6 ★3-c 는 **통을 갈라서** 센다 — 감독 문서는 불변이라 따로 든다(상수 ④)', () => {
  const rows = shapeSweep();
  assert.deepEqual(rows.map((r) => r.id), SCOPES.map((s) => s.id));
  for (const r of rows) assert.ok(r.files > 0, `★통 \`${r.id}\` 이 파일 0 을 훑었다 — 그 0 은 「없다」가 아니다`);
  const docs = rows.find((r) => r.id === '감독 문서');
  const code = rows.find((r) => r.id === '코드');
  assert.ok(docs.cand.length > 0 && code.cand.length > 0, '★한 통이 0 — 갈라 센 뜻이 없다');
  /* ★★「합 하나」로 답하지 않는다 — 고칠 수 있는 통과 불변 통이 **다른 수**여야 한다. */
  assert.notEqual(docs.cand.length, 0);
  assert.ok(rows.reduce((n, r) => n + r.talking, 0) > 0, '★「말하는 줄」을 한 번도 안 뺐다 — 그 축이 공허하다');
});

/* ══ `0242` 조건 3 — 등재 둘을 **산 채로** 둔다 ═══════════════════════════ */

test('N7 ★★3-a — **배선이 붙으면 스스로 시끄러워진다**(⛔조용한 0 으로 안 끝난다)', () => {
  const m = renderMeasure();
  assert.ok(REOPEN_WHEN.length > 60, '★다시 열릴 조건이 한 줄도 없다 — 그러면 다음 사람이 0 을 「없다」로 읽는다');
  /* ⚠️★문장도 같이 좁혔다(`0273` ■1-④) — 「배선 합」은 **나르기까지** 세는 말이라
     로더 하나만 서도 참이 된다. 이 자가 묻는 것은 **그리기**라 문장을 그 축으로 고쳤다. */
  assert.match(REOPEN_WHEN, /그리는 배선이 0 에서 움직이면/, '★조건이 **무엇이 움직이면**인지를 안 말한다');
  assert.match(REOPEN_WHEN, /합류/, '★무엇을 판정하는지가 없다');
  /* ★지금은 0 이고, 0 인 동안에도 **그 문장이 출력에 실린다**(등재가 산다).
     ⚠️축은 `{score}`(=`slotRead`)다 — 걸음 키를 읽는 것(`stepRead`)과 다르다(`0275` ■2). */
  /* ★★`0280` — 열렸고 **답했다**. 등재의 목적은 「0 지키기」가 아니라 **판정을 받는 것**이었다. */
  assert.ok(m.slotRead.length > 0 && SCORE_VERDICT.verdict,
    '★`{score}` 가 그려지는데 판정이 없다 — 이 자를 돌려 「합류 걸음 뒤」인지 적어라(그것이 이 등재의 목적이다)');
});

test('N8 ★3-b — 렌즈 등재에 **`#22` 가 들었다**(⛔30 에 더하지 않는다 · 다른 통이다)', () => {
  assert.ok(LENS_NOTE.alsoRewrite, '★`0242` 가 고친 `#22` 가 등재에 없다');
  assert.equal(LENS_NOTE.alsoRewrite.n, 22);
  assert.equal(LENS_NOTE.alsoRewrite.slot, '{q3}');
  assert.equal(LENS_NOTE.count, 30, '★30 에 더해서 31 로 만들었다 — 질문은 **다른 통**이다');
  assert.match(LENS_NOTE.alsoRewrite.why, /다른 통/, '★왜 30 에 안 더하는지가 없다');
  /* ★등재가 **허공을 안 가리킨다** — 렌즈 이름은 여전히 09장에 없다. */
  assert.equal(lensMeasure().named.length, 0, '★렌즈 이름이 생겼다 — 그러면 이 등재를 내리고 31 을 다시 써라');
});

test('N9 ★3-c — **번다운 기준선**이 잣대 판과 함께 남는다', () => {
  assert.equal(BASELINE.round, '0241');
  assert.ok(BASELINE.total > 0 && BASELINE.fixable > 0, '기준선이 0');
  assert.ok(BASELINE.fixable < BASELINE.total, '★고칠 수 있는 통이 합과 같다 — 불변 통을 안 뺀 것이다');
  /* ★★**잣대 판을 같이 적는다** — 판이 다르면 두 수를 못 견준다(`0241` 이 60→151→118 로 움직였다). */
  assert.ok(BASELINE.ruler.length > 0, '★잣대 판이 없다 — 그러면 다음 회차가 다른 자의 수와 견준다');
  assert.match(BASELINE.note, /줄어드는지만/, '★늘어나면 빨개지는 것으로 오독될 수 있다 — 그 사실을 적어라');
  /* ★지금 수가 기준선과 **견줄 수 있게** 나온다(둘 다 같은 판). */
  const rows = shapeSweep();
  const fixable = rows.filter((r) => r.id !== '감독 문서').reduce((n, r) => n + r.cand.length, 0);
  assert.ok(fixable > 0, '후보가 0 — 견줄 것이 없다');
});
