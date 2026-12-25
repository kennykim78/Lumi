/**
 * 앵커 61 묶음 감사(2026-11-25)의 근거 연결 — 「구현 확인 48」·「의도적 제외 4」·「의도적 차이 2」.
 *
 * `comp-block-coverage` 의 렌더 확인은 인정 앵커가 아니면 주석 글자로도 통과한다. 여기서는 전달·출력 자리를 **주석을 뺀 코드**에서 찾는다.
 * 번호 = 감사 표의 번호. 근거 = [파일, 그 파일에 있어야 하는 글자]. 행 번호는 적지 않는다(썩는다).
 * ⚠️못 보는 축: 글자가 있다는 것만 본다(실행 경로·화면 표시는 안 본다) · 번호 23 의 본문은 `web/curiousTimingBody.test.js` 가 DOM 으로 본다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { stripJsComments, INTENDED_DIFF } from './comp-block-coverage.mjs';
import { BLOCKS, appliesTo } from './comp-block-manifest.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => {
  const raw = readFileSync(join(ROOT, p), 'utf8');
  return p.endsWith('.js') ? stripJsComments(raw, p) : raw;
};

const APP = 'web/app.js';
const REPORT = 'web/ui/ReportView.js';
const WORK = 'web/screens/work.js';
const FRIEND = 'web/screens/friend.js';
const DATING = 'web/screens/dating.js';
const CURIOUS = 'web/screens/curious-result.js';
const PLIST = 'web/screens/people-list.js';
const PDETAIL = 'web/screens/people-detail.js';
const HOME = 'web/screens/home.js';
const SETTINGS = 'web/screens/settings.js';
const BOARD = 'web/boardView.js';

const pair = (app, out, line) => [[APP, app], [out, line]];
const WEEK = pair("weekLabel: (opts && opts.archiveMode) ? t('report.coach.weekLabelReview') : t('report.coach.weekLabel'),", REPORT, 'coachLabels.weekLabel');
const COPY = [[APP, "copyLabel: t('signal.action.copy')"], [REPORT, 'copyLabel: coachLabels.copyLabel'], [REPORT, 'ActionMentCard(']];
const OVERVIEW = pair("overview: t('report.group.overview')", REPORT, "group('overview', groupLabels.overview");
const ADVICE = pair("advice: t('report.group.advice')", REPORT, "group('advice', groupLabels.advice");
const SAVEROW = pair("t('save.rowHint')", 'web/ui/SaveRowCard.js', 'hintEl.textContent = hint');
const DAYS = [[APP, 'weekdayLabels.push('], [PDETAIL, 'spark.weekdayLabels']];
const TABBAR = [[APP, "labelKey: 'nav.people'"], [APP, "nav.setAttribute('aria-label', t('nav.label'))"]];
const GREETING = [[APP, "t('home.greeting', { name, day })"], [HOME, 'esc(c.greeting)']];

/** 구현 확인 47 — [번호, 아트보드, 앵커, 근거]. */
const IMPLEMENTED = [
  [1, '6h', '이번 주 행동', WEEK],
  [2, '6h', '복사', COPY],
  [3, '6h', '총평', OVERVIEW],
  [4, '6h', '대화 가이드', ADVICE],
  [5, '3b', '동료 케미 랭킹', pair("rankTitle: t('result.work.rankTitle')", WORK, 'esc(c.rankTitle)')],
  [6, '3b', '오늘 할 일', pair("workDoLabel: t('result.work.doLabel')", WORK, 'c.workDoLabel')],
  [7, '3b', '오늘 아껴둘 것', pair("workAvoidLabel: t('result.work.avoidLabel')", WORK, 'c.workAvoidLabel')],
  [8, '3b', '상사 시그널', pair("bossLabel: t('result.work.bossLabel')", WORK, 'c.bossLabel')],
  [9, '7b', '사람 추가', [['web/screens/people-empty.js', 'peopleListHtml(emptyCtx())'], [PLIST, "t('people.addLabel')"]]],
  [12, '4c', '전체', pair("label: t('people.filterAll')", PLIST, 'esc(f.label)')],
  [14, '5c', '수', [['web/screens/history-detail.js', 'esc(m.initial)']]],
  [15, '4e', '몰라요', [[APP, "t('saju.hourUnknown')"], [SETTINGS, "drillRow('hour', 'settings.rowHour', rows.hour)"]]],
  [18, '6f', '그 사람의 하루를 살짝 들여다봐요', pair("sub: t('curious.headerSub')", CURIOUS, 'esc(h.sub)')],
  [19, '6f', '이 조회는 나만 봐요. 상대에겐 아무 알림도 가지 않아요', pair("privacyNote: t('curious.privacyNote')", CURIOUS, 'esc(c.privacyNote)')],
  [20, '6f', '오늘 이 사람', pair("title: t('curious.tempTitle')", CURIOUS, 'esc(temp.title)')],
  [21, '6f', '오늘 컨디션', pair("title: t('curious.flowTitle')", CURIOUS, 'esc(flow.title)')],
  [22, '6f', '다가가기 좋은 타이밍', pair("title: t('curious.timingTitle')", CURIOUS, 'esc(timing.title)')],
  [24, '6f', '나와의 케미 보기', pair("ctaLabel: t('curious.toCouple')", CURIOUS, 'esc(c.ctaLabel)')],
  [25, '3a', '우정 지수', pair("indexTitle: t('scenario.sec.friendIndex')", FRIEND, 'esc(c.indexTitle)')],
  [26, '3a', '오늘 친구와 함께하면 좋을 것', pair("todoTitle: t('result.friend.todoTitle')", FRIEND, 'esc(c.todoTitle)')],
  [27, '3a', '저장해두면 매일 흐름을 볼 수 있어요', SAVEROW],
  [28, '4d', '복사', pair("copyLabel: t('signal.action.copy') }", PDETAIL, 'esc(copyLabel)')],
  [29, '4d', '목', DAYS],
  [30, '4d', '금', DAYS],
  [31, '4d', '토', DAYS],
  [32, '4d', '일', DAYS],
  [33, '4d', '화', DAYS],
  [34, '4d', '띠 케미', pair("t('personDetail.zodiacHint')", PDETAIL, 'zodiacHintCard(c.zodiacHint)')],
  [35, '3c', '오늘은 먼저', pair("headline: t('result.dating.headline')", DATING, 'escLines(c.headline)')],
  [36, '3c', '오늘의 케미 점수', pair("scoreCaption: t('result.dating.scoreCaption')", DATING, 'esc(c.scoreCaption)')],
  [37, '3c', '저장해두면 매일 흐름을 볼 수 있어요', SAVEROW],
  [38, '3c', '자세한 리포트 보기', pair("reportCtaLabel: t('result.dating.reportCta')", DATING, 'esc(c.reportCtaLabel)')],
  [39, '1d', '오행 밸런스', pair("wheelTitle: t('result.today.wheelTitle')", 'web/screens/today.js', 'esc(c.wheelTitle)')],
  [40, '1d', '가지면 좋을 생각', [['web/screens/today.js', "t('scenario.sec.mindset')"], ['web/screens/today.js', 'esc(c.mindsetBody)']]],
  [42, '2a', '사람', TABBAR],
  [43, '2a', '민수님, 수요일이에요', GREETING],
  [44, '2a', '수', [[HOME, "firstChar(it.nickname)"]]],
  [45, '7a', '사람', TABBAR],
  [46, '7a', '토요일, 오늘도 반가워요', [[APP, "t('home.greetingAnon', { day })"], [HOME, 'esc(c.greeting)']]],
  [48, '7d', '다시 시도', pair("retryLabel: t('offline.retry')", 'web/ui/ConnectionBanner.js', 'retry.textContent = retryLabel')],
  [49, '3d', '공유', pair("shareLabel: t('result.share')", BOARD, 'shareBtn.textContent = h.shareLabel')],
  [50, '3d', '오늘의 케미 1위', pair("label: t('board.topChemi')", BOARD, 'eLabel.textContent = tc.label')],
  [51, '3d', '수', [[BOARD, 'seatingRing('], ['web/ui/charts.js', "Array.from(String(label))[0]"]]],
  [53, '1e', '이번 주 행동', WEEK],
  [54, '1e', '복사', COPY],
  [55, '1e', '총평', OVERVIEW],
  [61, '1e', '대화 가이드', ADVICE],
];

/** 이름 첫 글자·중복 소유라서 선언을 뺀 자리 — 그 (아트보드, 앵커)에 bind 선언이 다시 생기면 FAIL. */
const UNDECLARED = new Set([14, 42, 44, 45, 51]);

/** 의도적 제외 5 — [번호, 이름, 코드 근거, 결정 문서 근거]. */
const EXCLUDED = [
  [10, '7b 전체 필터(빈 목록)', [[PLIST, 'const showControls = !!c.hasAnyPeople']], [['web/screens/people-empty.js.raw', '저장 0명일 때 검색/필터 행 숨김']]],
  [11, '7b 회사 필터(빈 목록)', [[PLIST, 'const showControls = !!c.hasAnyPeople']], [['web/screens/people-empty.js.raw', '저장 0명일 때 검색/필터 행 숨김']]],
  [16, '4e 언어', [[SETTINGS, 'toneRow(c.talkTone) +']], [['tools/comp-block-manifest.mjs', '설정에 언어 변경은 필요없다']]],
  [13, '4c 회사 → 동료', [[APP, "label: t('people.filterAll')"]], [['.Lumi_doc/lumi-comp-extraction-incidents.md', '누락이 아니라 어휘 불일치']]],
  [47, '4b 성별', [], [
    ['.Lumi_doc/supervisor/0164-order-count-what-is-picked-and-thrown-away.md', '온보딩·설정·친목 칩에서 **성별 입력을 없앤다**'],
    ['.Lumi_doc/supervisor/0394-order-rc29s-rc30t-accepted-20a-collapsible-21d-primary-chip-21c-no-bottom-r1-then-reimport-wave.md', '성별'],
  ]],
];

const readEvidence = (p) => (p.endsWith('.raw') ? readFileSync(join(ROOT, p.slice(0, -4)), 'utf8') : read(p));
const missing = (proofs) => proofs.filter(([f, needle]) => !readEvidence(f).includes(needle)).map(([f, n]) => `${f} ← ${n}`);
const declared = (art, anchor) => BLOCKS.filter((b) => b.anchor === anchor && appliesTo(b, art));

test('감사 근거 — 구현 47 · 제외 5 · 번호 중복 0', () => {
  assert.equal(IMPLEMENTED.length, 47);
  assert.equal(EXCLUDED.length, 5);
  const nums = [...IMPLEMENTED, ...EXCLUDED].map((r) => r[0]);
  assert.equal(new Set(nums).size, 52);
});

test('구현 47 — 전달·출력 자리가 주석 뺀 코드에 있다', () => {
  const bad = IMPLEMENTED.flatMap(([n, , , proofs]) => {
    assert.ok(proofs.length >= 1, `${n} 근거 0`);
    return missing(proofs).map((m) => `${n}: ${m}`);
  });
  assert.deepEqual(bad, []);
});

test('구현 47 — 선언 연결(뺀 자리 5 는 bind 선언 0)', () => {
  const bad = [];
  for (const [n, art, anchor] of IMPLEMENTED) {
    const d = declared(art, anchor);
    if (UNDECLARED.has(n)) {
      if (d.some((b) => b.owner === 'bind')) bad.push(`${n} ${art} ${anchor} — 뺀 bind 선언이 다시 있다`);
    } else if (!d.length) bad.push(`${n} ${art} ${anchor} — 선언이 없다`);
  }
  assert.deepEqual(bad, []);
  // 40번 = 앱이 아니라 today.js 소유.
  assert.deepEqual(declared('1d', '가지면 좋을 생각').map((b) => b.owner), ['bind']);
  // 23번 = 오늘 화면(discovery.js)이 아니라 6f 바인드 모듈 규약.
  assert.deepEqual(declared('6f', '오늘은').map((b) => b.src), [undefined]);
});

test('제외 5 — 코드 조건과 결정 기록이 있다', () => {
  const bad = EXCLUDED.flatMap(([n, , code, docs]) => missing([...code, ...docs]).map((m) => `${n}: ${m}`));
  assert.deepEqual(bad, []);
  assert.ok(!read('web/screens/onboarding.js').includes("t('onboarding.gender"), '47: 온보딩에 성별 칸이 돌아왔다');
});

test('의도적 차이 2(감사 17 · 52) — 등재가 그 둘이다', () => {
  assert.deepEqual(INTENDED_DIFF.map(([a, t]) => `${a}|${t}`), ['5a|참여 코드', '1e|리포트']);
});
