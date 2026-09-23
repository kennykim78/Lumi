/**
 * 리포트 **빈 섹션** 잠금 — ★`0295 §2` · 09장 §2-d · 규약 7.
 *
 * ★★**왜 이 잠금이 따로 필요한가**: 앞 판에도 「없으면 `skipped: true`」를 무는 시험이 **있었다**
 *   (`v2ReportSections T5`). 그런데 화면은 그 `skipped` 를 받아 **빈 `div` 에 표지를 달았고**,
 *   감독이 **캡처에서 그 표지를 봤다**(`[{tarot}]`·`[{final}]`·`[{relation}]`).
 *   ⇒ ★**「글자가 없다」와 「화면에 아무것도 없다」는 다른 축이다** — 앞 시험은 앞 축만 봤다.
 *   이 파일은 **뒤 축**을 문다: 글자에도, **화면 노드에도** 자국이 없다.
 *
 * ⚠️**이 자가 못 보는 것**: 진짜 브라우저의 **보이는 글자**(그 축은 `0282-faces-walk` 의
 *   `bracketLeak` 가 문다 — 이 자는 **글자 원천**과 **화면 코드의 모양**까지다).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { judgeToday } from '../engine/judge.js';
import { reportTexts } from './screens/v2-report-sections.js';
import { openReport } from './v2ReportPin.js';
import { SKELETON_TEMPS } from './skeletonTemp.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/report.json'), 'utf8'));
const GANJI = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/ganji.json'), 'utf8'));
/** ★오행 한 자 — 디스크 i18n(⛔`t()` 는 브라우저 밖에서 키를 그대로 돌려준다). */
const I18N = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const EL = (el) => I18N.element[el];
const SCREEN = readFileSync(join(ROOT, 'web/screens/v2-report-sections.js'), 'utf8');

const ME = { birth: '1990-05-17', hour: 10 };
const WHEN = '2026-01-02';

/** 주석을 걷은 화면 코드 — ⛔말하는 줄을 하는 줄로 세지 않는다. */
const codeOnly = SCREEN.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

/**
 * 카드 없는 판의 줄들 — 이 잠금의 표본.
 * ★**화면과 같은 길로 연다**(`openReport`) — ⛔`judgeToday` 를 직접 부르면 `trace.when` 이 안 서서
 *   `{when}` 이 **시험에서만** 새 나간다(실측: 첫 판이 그랬다 · 화면은 멀쩡했다).
 *   ⇒ 잠금은 **화면이 지나는 길**을 지나야 한다.
 */
function cardlessRows() {
  const opened = openReport({ birth: ME.birth, hour: ME.hour }, WHEN, {
    judge: judgeToday, packs: { report: PACK, ganji: GANJI }, savedAt: WHEN,
  });
  assert.equal(opened.trace.tarot, null, '★표본에 카드가 생겼다 — 이 잠금의 전제가 바뀌었다');
  return reportTexts(PACK, opened.trace, GANJI, EL, opened.pin);
}

test('E1 ★★카드 없는 리포트의 **노출 글자**에 `{`·`[` 가 0', () => {
  const rows = cardlessRows();
  const shown = rows.filter((r) => !r.skipped).flatMap((r) => r.lines.map((l) => l.text));
  assert.ok(shown.length > 0, '★선 줄이 0 — 그러면 아래가 공허하다');
  const bad = shown.filter((s) => s.includes('{') || s.includes('['));
  assert.deepEqual(bad, [], '★리포트 노출 글자에 자리표시가 남았다');
});

test('E2 ★없는 층은 **줄이 0** 이고, 왜 없는지는 말한다(글자 축)', () => {
  const byId = Object.fromEntries(cardlessRows().map((r) => [r.id, r]));
  for (const id of ['tarot', 'final', 'relation']) {
    assert.equal(byId[id].skipped, true, `★${id} 가 섰다`);
    assert.equal(byId[id].lines.length, 0, `★${id} 가 줄을 그렸다`);
    assert.ok(byId[id].why, `★${id} 가 왜 없는지를 안 말한다`);
  }
  /* ★대조군 — **핀 섹션은 선다**(15장 §0-1 · 화면 길로 열었으니 핀이 있다).
     ⛔이 줄이 없으면 위가 「이 면은 전부 없다」를 잠그는 셈이 된다. */
  assert.equal(byId.pin.skipped, false, '★핀 섹션이 안 섰다 — 화면 길로 안 열렸다는 뜻이다');
});

test('E3 ★★화면이 **노드를 만들지도 않는다**(뒤 축 — 앞 시험이 못 보던 자리)', () => {
  /* ★구조로 묻는다: `skipped` 를 걸러내는 줄이 `createElement` **앞**에 있어야 한다.
     ⛔「표지를 안 단다」만으로는 부족했다 — 빈 `div` 자체가 자국이다. */
  const iSkip = codeOnly.indexOf('if (s.skipped) continue;');
  const iMake = codeOnly.indexOf('createElement', codeOnly.indexOf('of reportTexts(pack'));
  assert.ok(iSkip > 0, '★`skipped` 를 거르는 줄이 화면에 없다');
  assert.ok(iMake > 0, '★섹션 노드를 만드는 줄을 못 찾았다 — 이 잠금이 공허해졌다');
  assert.ok(iSkip < iMake, '★노드를 먼저 만들고 나중에 거른다 — 빈 노드가 남는 꼴이다');
  /* ⛔내려간 표지가 화면에 되살아나지 않았다. */
  assert.equal(codeOnly.includes("'reportEmpty'"), false, '★내려간 임시 `reportEmpty` 의 표지가 돌아왔다');
  assert.equal(codeOnly.includes('data-skipped'), false, '★`data-skipped` 가 남았다 — 없는 층이 노드를 남긴다');
});

test('E4 ★양성 대조 — 카드가 **있으면** 그 섹션들이 선다(이 잠금이 「언제나 없다」를 잠그지 않는다)', () => {
  /* ★같은 길로 연다(`openReport`) — ⛔다른 날짜를 쓴다(같은 날은 앞 표본의 핀이 돌아온다). */
  const drawn = openReport({ birth: ME.birth, hour: ME.hour }, '2026-01-03', {
    judge: (p) => judgeToday(p, { tarot: { spread: 'today-3', picks: ['fool', 'magician', 'sun'] } }),
    packs: { report: PACK, ganji: GANJI }, savedAt: '2026-01-03',
  });
  const byId = Object.fromEntries(
    reportTexts(PACK, drawn.trace, GANJI, EL, drawn.pin).map((r) => [r.id, r]));
  assert.equal(byId.tarot.skipped, false, '★카드가 있는데 타로 섹션이 없다');
  assert.equal(byId.final.skipped, false, '★카드가 있는데 합류 섹션이 없다');
  /* ★그 판에도 자리표시는 0 이다(카드가 늘어난다고 새 나가면 안 된다). */
  const shown = Object.values(byId).filter((r) => !r.skipped).flatMap((r) => r.lines.map((l) => l.text));
  assert.deepEqual(shown.filter((s) => s.includes('{') || s.includes('[')), []);
});

test('E5 ★임시 목록에서도 내려갔다 — 리포트 면 임시는 하나(`reportPrecision`)', () => {
  const report = SKELETON_TEMPS.filter((t) => t.face === 'report');
  assert.deepEqual(report.map((t) => t.id), ['reportPrecision'],
    '★리포트 면 임시가 바뀌었다 — 목록과 화면을 같이 고쳐라');
});
