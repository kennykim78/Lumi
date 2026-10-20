/**
 * 리포트 면 뼈대 잠금 — ★**가볍게**(`0278` §4 꼬리 · 판정 `0282` §3).
 *
 * ★**대조군은 셋 다 지도 밖이다**(상수 ⑩):
 *   · 키 목록은 **장이 펴는 것**(`keysOf`)과 댄다 — ⛔지도가 지도를 확인하지 않는다.
 *   · 글자는 **디스크 팩**에서 직접 읽는다(⛔로더를 안 거친다).
 *   · 용신 체계 이름은 **엔진 소스**에서 뽑아 댄다(⛔지도에 적힌 넷을 믿지 않는다).
 *
 * ⚠️★**이 자가 못 보는 것**: 섹션 **차례가 옳은지**(09장 §2-d 표는 사람이 읽는다) ·
 *   못 채운 자리표시가 **어떻게 보여야 하는지**(디자인 자리).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { keysOf } from '../tools/measure/0214-copy-budget.mjs';
import { md09 } from '../tools/measure/0234-step-material.mjs';
import { judgeToday } from '../engine/judge.js';
import { FAVOR_BANDS } from '../engine/yongshin.js';
import {
  R_SECTIONS, R_JUDGMENT, R_TODAY, R_FLOW, R_CALENDAR, R_PRECISION, R_PIN, R_FINAL, R_RELATION,
  R_HEAD, R_INPUT, R_NATAL, R_TAROT, reportSections, fillOrMark,
} from './v2ReportKeys.js';
import { reportTexts } from './screens/v2-report-sections.js';
import { SKELETON_TEMPS } from './skeletonTemp.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/report.json'), 'utf8'));
/** ★간지 이름 표(04장 · `0286` §1-ⓑ) — 이것도 **디스크 바이트**다. */
const GANJI = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/ganji.json'), 'utf8'));
/** ★오행 한 자 — 디스크 i18n(⛔`t()` 는 브라우저 밖에서 키를 그대로 돌려준다). */
const I18N = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const EL = (el) => I18N.element[el];
const SCREEN = readFileSync(join(ROOT, 'web/screens/v2-report-sections.js'), 'utf8');
const YONGSHIN_SRC = readFileSync(join(ROOT, 'engine/yongshin.js'), 'utf8');

const ME = { birth: '1990-05-17', hour: 10 };
const NO_HOUR = { birth: '1985-12-24' };
const WHEN = '2026-01-02';

/** 장이 펴는 리포트 키 서른여섯 — ⛔지도를 안 본다. */
const CHAPTER_KEYS = keysOf({ md: md09() }).filter((k) => k.startsWith('report.'));

test('T1 ★★지도의 모든 키가 **장이 펴는 목록**에 있고, 팩에도 있다', () => {
  /* 36 → 38: 09장 §2-d 갈래 합 38(0364 §10 · r_calendar +1 · r_judgment +1) — 장 인용. */
  assert.equal(CHAPTER_KEYS.length, 38, `★장이 펴는 리포트 키가 ${CHAPTER_KEYS.length} — 09장 §2-d 는 38 이다`);
  const mine = [
    R_HEAD, R_INPUT, R_NATAL, R_TAROT, ...Object.values(R_CALENDAR), ...Object.values(R_JUDGMENT),
    ...R_FLOW, ...Object.values(R_TODAY), ...Object.values(R_FINAL), ...Object.values(R_RELATION),
    ...Object.values(R_PRECISION), ...Object.values(R_PIN),
  ];
  assert.equal(mine.length, 38, `★지도가 든 키가 ${mine.length} — 서른여덟을 다 들어야 한다`);
  assert.equal(new Set(mine).size, 38, '★같은 키를 두 자리에 적었다');
  for (const k of mine) {
    assert.ok(CHAPTER_KEYS.includes(k), `★${k} 는 장이 펴는 키가 아니다`);
    assert.equal(typeof PACK[k], 'string', `★${k} 가 팩에 없다`);
  }
});

test('T2 ★★용신 체계 넷이 **엔진 소스**와 같다 — 지도만 따로 늘지 않는다', () => {
  /* ⛔지도에 적힌 넷을 믿지 않는다. 엔진이 실제로 내는 `method` 문자열을 **소스에서** 뽑는다. */
  const found = [...YONGSHIN_SRC.matchAll(/method:\s*'([a-z-]+)'/g)].map((m) => m[1]);
  assert.ok(found.length >= 4, `★엔진에서 뽑은 체계 이름이 ${found.length} — 뽑기가 비었다`);
  const engineMethods = [...new Set(found)].sort();
  /* method 넷 + 엔진 method 가 아닌 둘(uncertain · leap = 윤달 몰라요로 용신이 빈 자리 · 09장 §2-d 갈래 6 · 0364 §10). */
  const mapMethods = Object.keys(R_JUDGMENT).filter((k) => k !== 'uncertain' && k !== 'leap').sort();
  assert.deepEqual(mapMethods, engineMethods,
    '★지도의 용신 체계와 `engine/yongshin.js` 가 갈렸다 — 한쪽만 고쳤다');
});

test('T3 ★밴드 이름·차례가 **엔진**과 같다 · `uncertain` 은 여섯째 칸이다', () => {
  const bands = Object.keys(R_TODAY).filter((k) => k !== 'uncertain');
  assert.deepEqual(bands, FAVOR_BANDS.map((b) => b.band), '★이날 밴드가 엔진과 갈렸다');
  assert.equal(Object.keys(R_TODAY).length, 6, '★여섯째(판단 없음) 칸이 없다');
});

test('T4 ★★섹션이 **차례대로** 서고, 글자가 디스크 팩 값이다', () => {
  const trace = judgeToday({ ...ME, when: WHEN }, {});
  trace.when = WHEN;
  const rows = reportTexts(PACK, trace);
  assert.deepEqual(rows.map((r) => r.id), [...R_SECTIONS], '★섹션 차례가 09장 §2-d 와 다르다');

  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
  /* 시주가 있는 사람 → 네 기둥 갈래. */
  assert.equal(byId.calendar.lines[0].key, R_CALENDAR.withHour);
  assert.equal(byId.calendar.lines[0].text, PACK[R_CALENDAR.withHour], '★달력 줄이 팩 값이 아니다');
  /* ★★운은 **넷 다** 서되, **대운 줄은 「지금 선 대운」이 있을 때만** 선다(`0284` §2-나).
     이 표본은 **성별 미지**라 방향이 둘이고 `daeun.current` 가 `null` 이다 ⇒ **세 줄**.
     ⛔그 줄을 맨 중괄호(`{pillar}`·`{startAge}`)로 내보내는 것이 감독이 캡처에서 잡은 결함이다. */
  assert.equal(trace.flow.daeun.current, null, '★표본의 대운이 섰다 — 이 축의 전제가 바뀌었다');
  assert.equal(trace.flow.daeun.currentReason, 'gender-unknown');
  assert.equal(byId.flow.lines.length, 3, '★대운이 안 서는데 운이 네 줄이다 — 빈 자리가 나간다');
  /* ★양성 대조 — 성별을 주면 대운이 서고 **네 줄**이 된다(안 그러면 「언제나 셋」을 잠근다).
     ⚠️엔진이 받는 값은 **`'M'`·`'F'`** 다(`'male'` 은 **모름으로 떨어진다** — 실측으로 찾았다). */
  const gendered = judgeToday({ ...ME, gender: 'M', when: WHEN }, {});
  assert.ok(gendered.flow.daeun.current, '★성별을 줬는데 대운이 안 선다 — 대조군이 죽었다');
  const four = reportTexts(PACK, gendered).find((r) => r.id === 'flow');
  assert.equal(four.lines.length, 4, '★대운이 섰는데 운이 세 줄이다');
  /* 용신 체계는 트레이스가 고른다. */
  assert.equal(byId.judgment.lines[0].key, R_JUDGMENT[trace.judgment.yongshin.method]);
  /* 이날은 favor 밴드로 고른다. */
  assert.equal(byId.today.lines[0].key, R_TODAY[trace.today.favor.band]);
});

test('T5 ★★없는 섹션은 **섹션째 없다** — 빈 칸으로 안 그린다(09장 §2-d)', () => {
  const trace = judgeToday({ ...ME, when: WHEN }, {});
  const rows = reportTexts(PACK, trace);
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
  for (const id of ['tarot', 'final', 'relation', 'pin']) {
    assert.equal(byId[id].skipped, true, `★${id} 가 섰다 — 이 면엔 그 층이 없다`);
    assert.equal(byId[id].lines.length, 0, `★${id} 가 빈 줄을 그렸다`);
    assert.ok(byId[id].why, `★${id} 가 **왜 없는지**를 안 말한다`);
  }
  /* 양성 대조 — 서야 할 섹션은 **실제로 섰다**(안 그러면 위가 「전부 없다」를 잠근다). */
  for (const id of ['head', 'input', 'calendar', 'natal', 'judgment', 'flow', 'today']) {
    assert.equal(byId[id].skipped, false, `★${id} 가 없다 — 이 면의 뼈대가 무너졌다`);
  }
  /* ★★**카드가 없으면 합류는 섹션째 없다**(09장 §2-d · `0284 §1-ⓓ` — 내가 올린 것에 감독이 답했다).
     ⚠️엔진은 **여전히** `final{agree:'open'}` 을 낸다 — 층이 나오는 것과 **섹션이 서는 것**은 다른 축이다.
     ⇒ 그 둘을 같이 든다: 엔진은 낸다 · 화면은 안 그린다. 안 그러면 다음 사람이 「엔진이 안 낸다」로 읽는다. */
  assert.equal(trace.tarot, null, '★표본에 카드가 생겼다 — 이 축의 전제가 바뀌었다');
  assert.ok(trace.final, '★엔진이 `final` 을 안 낸다 — 이 축이 말하는 것은 **화면**이 안 그린다는 것이다');
  assert.equal(trace.final.agree, 'open', '★카드가 없는데 `open` 이 아니다 — 합류 규칙이 바뀌었다');
  assert.equal(trace.final.tarotSignal, null, '★카드가 없는데 카드 신호가 있다');
  /* ★양성 대조 — 카드가 **있으면** 합류가 선다(안 그러면 위가 「언제나 없다」를 잠근다). */
  const withCards = judgeToday({ ...ME, when: WHEN },
    { tarot: { spread: 'today-3', picks: ['fool', 'magician', 'sun'] } });
  const drawn = Object.fromEntries(reportTexts(PACK, withCards).map((r) => [r.id, r]));
  assert.equal(drawn.final.skipped, false, '★카드가 있는데도 합류가 없다 — 그러면 이 자는 아무것도 안 본다');
  assert.equal(drawn.final.lines[0].key, R_FINAL[withCards.final.agree]);
  assert.equal(drawn.tarot.skipped, false, '★카드가 있는데 타로 섹션이 없다');
});

test('T6 ★★시주가 없으면 **그 갈래**로 가고, 미지가 한 줄 는다(⛔잠그지 않는다)', () => {
  const trace = judgeToday({ ...NO_HOUR, when: WHEN }, {});
  const byId = Object.fromEntries(reportTexts(PACK, trace).map((r) => [r.id, r]));
  assert.equal(byId.calendar.lines[0].key, R_CALENDAR.noHour, '★시주가 없는데 네 기둥 갈래로 갔다');
  const keys = byId.precision.lines.map((l) => l.key);
  assert.ok(keys.includes(R_PRECISION.birthTime), '★생시 미지가 안 섰다');
  /* 시주가 있는 사람은 그 줄이 **없어야** 한다 — 안 그러면 위 단언이 공허하다. */
  const withHour = reportTexts(PACK, judgeToday({ ...ME, when: WHEN }, {}));
  const k2 = withHour.find((r) => r.id === 'precision').lines.map((l) => l.key);
  assert.equal(k2.includes(R_PRECISION.birthTime), false, '★시주가 있는데 생시 미지가 섰다');
});

test('T7 ★★못 채우는 자리표시는 **이름을 돌려준다** — ⛔지어 넣지 않는다', () => {
  const one = fillOrMark('{a} 와 {b}', { a: '갑' });
  assert.equal(one.text, '갑 와 {b}', '★못 채운 자리를 지웠거나 채웠다');
  assert.deepEqual(one.unfilled, ['b']);
  /* ★★**실물 — 빈 값 0**(2026-09-22 · `0286` §1-ⓑ · 앞 판은 여기서 `{pillar}` 가 **남아 있었다**).
     04장이 간지 표기를 박아서 운 네 줄과 일간이 **다 채워진다** ⇒ 표지 밖 `{…}` 가 **0** 이어야 한다. */
  const trace = judgeToday({ ...ME, when: WHEN }, {});
  trace.when = WHEN;
  const rows = reportTexts(PACK, trace, GANJI, EL);
  const unfilled = rows.flatMap((r) => r.lines.flatMap((l) => l.unfilled));
  assert.deepEqual(unfilled, [], `★빈 값이 남았다 ${unfilled.length} — ${unfilled.join(' · ')}`);
  /* ★줄마다 **다른 기둥**이다(대운·세운·월운·일진) — 한 값으로 네 줄을 채우면 네 줄이 같은 말을 한다. */
  const gendered = judgeToday({ ...ME, gender: 'M', when: WHEN }, {});
  gendered.when = WHEN;
  const flow = reportTexts(PACK, gendered, GANJI, EL).find((r) => r.id === 'flow');
  const names = flow.lines.map((l) => (l.text.match(/[가-힣]{2}(?=예요)/) || [])[0]).filter(Boolean);
  assert.equal(new Set(names).size, names.length, `★기둥 이름이 겹친다 — ${names.join(' · ')}`);
  assert.ok(names.length >= 3, `★기둥 이름을 ${names.length} 개만 집었다 — 훑기가 얇다`);
  /* 채울 수 있는 것은 **채웠다** — 안 그러면 「아무것도 안 채운다」를 잠근다. */
  const head = rows.find((r) => r.id === 'head');
  assert.ok(head.lines[0].text.includes(trace.input.birthDate), '★생일을 안 채웠다(사실인데)');
  /* ★★**팩 없이 부르면 여전히 이름을 돌려준다** — 자리표시 기계는 살아 있다(공허한 0 아님). */
  const noGanji = reportTexts(PACK, trace).flatMap((r) => r.lines.flatMap((l) => l.unfilled));
  assert.ok(noGanji.includes('pillar') && noGanji.includes('dayStem'),
    '★간지 팩을 빼도 빈 값이 0 이다 — 그러면 위 단언이 공허하다');
});

test('T8 ★★임시 넷이 목록에 있고 화면·지도에 표지가 서 있다(`reportFinalOpen`·`reportFills` 는 내려갔다)', () => {
  const report = SKELETON_TEMPS.filter((t) => t.face === 'report');
  /* ★6 → **5**(2026-09-22 · `0284` §1-ⓓ): 09장 §2-d 가 「카드 없으면 **섹션째 없다**」로 답했다.
     ★4 → **3**(2026-09-23 · `0290` §2-①): 15장 §0 의 **핀**이 서면서 `reportStored` 가 내려갔다.
     ★3 → **2**(2026-09-23 · `0293` · 7판 7h 판정 1): 머리는 `{r_head}` 였다 ⇒ `reportChrome` 이 내려갔다.
     ★2 → **1**(2026-09-23 · `0295` §2): `reportEmpty` 가 **규칙 위반이라** 내려갔다 —
       09장 §2-d 는 처음부터 「없는 층은 섹션째 없다」였는데 표지가 **캡처에 보였다**.
       ⇒ 그 축의 잠금은 `web/v2ReportEmpty.test.js` 가 따로 든다(노출 글자 `{`·`[` 0). */
  assert.equal(report.length, 1, `★리포트 면 임시가 ${report.length} — 목록과 화면을 같이 고쳐라`);
  /* ⛔내려간 것들의 표지가 화면에 남아 있지 않다 — **주석을 걷고** 묻는다(말하는 줄 ≠ 하는 줄). */
  const codeOnly = SCREEN
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
  for (const gone of ['reportFinalOpen', 'reportStored', 'reportChrome', 'reportEmpty']) {
    assert.equal(codeOnly.includes(`'${gone}'`), false, `★내려간 임시 ${gone} 의 표지가 화면에 남았다`);
  }
  /* ⚠️★`reportFills` **기계는 화면에 남아 있다** — 자리표시가 또 안 채워지면 그때 표지를 단다.
     ⇒ 지금 축은 「**안 뜬다**」다(빈 값 0 · `T7`). 뜨는 날이 오면 임시를 **다시 등재**해야 한다. */
  assert.ok(SCREEN.includes('reportFills'), '★자리표시 기계를 지웠다 — 다음에 빈 값이 나면 조용히 새 나간다');
  const MAP = readFileSync(join(ROOT, 'web/v2ReportKeys.js'), 'utf8');
  for (const t of report) {
    assert.ok(SCREEN.includes(t.id) || MAP.includes(t.id), `★${t.id}: 목록에 있는데 자리에 표지가 없다`);
  }
});

test('T9 ⛔새 문구 0 — 화면에 **노출 한글 리터럴**이 없다', () => {
  const code = SCREEN
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
  const strings = code.match(/'[^']*'|"[^"]*"|`[^`]*`/g) || [];
  const hangul = strings.filter((s) => /[가-힣]/.test(s));
  /* ★★**자리표시 이름조차 코드가 안 든다**(2026-09-22 · qa-gate `screen literal` 이 물었다).
     `{r_input}` 의 자리 이름은 한글(`받은 항목`)이라 코드에 적으면 **노출 리터럴로 잡힌다** ⇒
     이름을 **팩 문장에서 읽어** 채운다. ⛔불변 #2 를 예외로 뚫지 않았다. */
  assert.deepEqual(hangul, [], `★화면이 한글을 **직접** 들고 있다 ${hangul.length} 개 — ${hangul.join(' · ')}`);
  assert.match(SCREEN, /match\(\/\\\{\(\[\^\{\}\]\+\)\\\}\//,
    '★자리 이름을 팩에서 읽지 않는다 — 그러면 언젠가 코드가 한글을 들게 된다');
  assert.ok(strings.length >= 15, `★문자열 ${strings.length} 개 — 훑기가 비었다`);
});
