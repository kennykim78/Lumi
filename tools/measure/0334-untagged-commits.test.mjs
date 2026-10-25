/**
 * 0334 D2 — 꼬리표 자 잠금. 합성 저장소(임시 폴더)로 앵커·경로·태그를 각각 흔들어 본다.
 * ★안 보는 것: 실제 저장소의 개수(절대수는 매 커밋 바뀐다 — 직접 센 값과 비교는 회차 보고에서 한다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { scan } from '../output-hygiene.mjs';
import { formatUntagged, hasTag, findAnchor, untaggedSinceReport, gateLine, gateVerdict, parseArgs, DEFAULT_BACK, TAGS, REPORT_GLOB } from './0334-untagged-commits.mjs';

const sh = (cwd, ...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { cwd, encoding: 'utf8' });
let n = 0;
function commit(cwd, file, subject) {
  const p = join(cwd, file);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, 'x' + (n++));
  sh(cwd, 'add', '--', file);
  sh(cwd, 'commit', '-q', '-m', subject);
}
function repo() {
  const d = mkdtempSync(join(tmpdir(), 'untag-'));
  sh(d, 'init', '-q');
  return d;
}

test('U1 태그 판정 — 네 태그 인정 · 없으면 아니다', () => {
  for (const t of TAGS) assert.equal(hasTag('feat: x [' + t + '] (0334)'), true, t);
  assert.equal(hasTag('feat: x (0334)'), false);
  assert.equal(hasTag('feat: x [live'), false);
  assert.equal(hasTag('feat: x [other]'), false);
  // 0356 T4 — `[web]` 은 판정서가 시킨 정식 꼬리표다(자가 모르면 무표로 샌다). TAGS 루프와 별개로 이름을 박는다.
  assert.equal(hasTag('[web] 4c 검색 칸'), true, '[web]');
  assert.ok(TAGS.includes('web'));
});

test('U2 앵커 없으면 던진다(전체 이력 폴백 없음)', () => {
  const d = repo();
  try {
    commit(d, 'web/a.js', 'feat: a');
    assert.throws(() => findAnchor(d), /앵커 없음/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

/** 앵커를 못 옮긴다 = 같은 해시. */
function anchorHash(d) { return findAnchor(d).hash; }
function headHash(d) { return sh(d, 'rev-parse', 'HEAD').trim(); }

test('U4 앵커 글롭 — (a) 이름에 -report- 만 든 ORDER 는 앵커를 못 옮긴다', () => {
  const d = repo();
  try {
    commit(d, '.Lumi_doc/supervisor/0001-report-a.md', 'docs: 보고 1 [doc]');
    const before = anchorHash(d);
    commit(d, '.Lumi_doc/supervisor/0324-order-pin-the-report-then-ship-together.md', 'docs: 지시서 [doc]');
    assert.equal(anchorHash(d), before, '★ORDER 파일이 앵커를 가져갔다(글롭이 -report- 만 본다)');
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('U5 앵커 글롭 — (b) NNNN 접두가 아닌 notes-report-x.md 는 못 옮긴다', () => {
  const d = repo();
  try {
    commit(d, '.Lumi_doc/supervisor/0001-report-a.md', 'docs: 보고 1 [doc]');
    const before = anchorHash(d);
    commit(d, '.Lumi_doc/supervisor/notes-report-x.md', 'docs: 메모 [doc]');
    commit(d, '.Lumi_doc/supervisor/12-report-short.md', 'docs: 2자리 접두 [doc]');
    commit(d, '.Lumi_doc/supervisor/sub/0002-report-nested.md', 'docs: 하위 폴더 [doc]');
    assert.equal(anchorHash(d), before, '★NNNN-report 가 아닌 파일이 앵커를 가져갔다');
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('U6 앵커 글롭 — (c) 진짜 NNNN-report-*.md 추가는 앵커를 옮긴다', () => {
  const d = repo();
  try {
    commit(d, '.Lumi_doc/supervisor/0001-report-a.md', 'docs: 보고 1 [doc]');
    const before = anchorHash(d);
    commit(d, '.Lumi_doc/supervisor/0002-report-b.md', 'docs: 보고 2 [doc]');
    assert.notEqual(anchorHash(d), before);
    assert.equal(anchorHash(d), headHash(d));
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('U7 앵커 글롭 — (d) 보고 파일 수정만으로는 앵커가 안 움직인다(추가만 센다)', () => {
  const d = repo();
  try {
    commit(d, '.Lumi_doc/supervisor/0001-report-a.md', 'docs: 보고 1 [doc]');
    const before = anchorHash(d);
    commit(d, '.Lumi_doc/supervisor/0001-report-a.md', 'docs: 보고 1 수정 [doc]'); // 같은 파일 덮어쓰기 = M
    assert.equal(anchorHash(d), before);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('U8 뮤테이션 — 옛 글롭(*-report-*.md)은 (a)(b) 를 못 막는다 · 새 글롭은 막는다', () => {
  const OLD = ':(glob).Lumi_doc/supervisor/*-report-*.md';
  const d = repo();
  try {
    commit(d, '.Lumi_doc/supervisor/0001-report-a.md', 'docs: 보고 1 [doc]');
    const before = headHash(d);
    commit(d, '.Lumi_doc/supervisor/0324-order-pin-the-report-then-ship-together.md', 'docs: 지시서 [doc]');
    commit(d, '.Lumi_doc/supervisor/notes-report-x.md', 'docs: 메모 [doc]');
    assert.notEqual(findAnchor(d, OLD).hash, before, '옛 글롭이 이 뮤테이션을 못 잡으면 잠금이 공허하다');
    assert.equal(findAnchor(d, REPORT_GLOB).hash, before);
    assert.match(REPORT_GLOB, /\[0-9\]\[0-9\]\[0-9\]\[0-9\]-report-/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('U3 앵커 이후 · 다섯 경로 · 무표만 센다', () => {
  const d = repo();
  try {
    commit(d, 'web/old.js', 'feat: 앵커 이전 무표');
    commit(d, '.Lumi_doc/supervisor/0001-report-a.md', 'docs: 보고 1 [doc]');
    commit(d, 'web/old2.js', 'feat: 이전 보고 뒤 무표 A');
    commit(d, '.Lumi_doc/supervisor/0002-report-b.md', 'docs: 보고 2 [doc]');
    const base = untaggedSinceReport(d, { back: 0 }); // back 0 = 옛 창(최신 앵커 뒤만)
    assert.equal(base.untagged.length, 0, '최신 앵커 뒤엔 아직 없다');
    assert.match(base.anchor.subject, /보고 2/);
    commit(d, 'web/x.js', 'feat: 무표 web');
    commit(d, 'engine/x.js', 'feat: 태그 있음 [live]');
    commit(d, 'docs/x.md', 'docs: 코드 밖 무표');
    commit(d, 'i18n/x.json', 'fix: 무표 i18n');
    commit(d, 'public/x.css', 'fix: 문 [door]');
    const r = untaggedSinceReport(d, { back: 0 });
    assert.equal(r.scanned, 4);
    assert.deepEqual(r.untagged.map((c) => c.subject).sort(), ['feat: 무표 web', 'fix: 무표 i18n']);
    // 뮤테이션: 무표 하나 더 → 정확히 +1
    commit(d, 'content/x.json', 'feat: 무표 content');
    assert.equal(untaggedSinceReport(d, { back: 0 }).untagged.length, r.untagged.length + 1);
    assert.match(gateLine(d, { back: 0 }).text, /앵커 = [0-9a-f]{7}/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

// ---- 0336 A6 — 창을 넓힌다(결정 6): 기본 = 앵커 두 개 이전부터 누적(상수 3 · 까닭은 도구 주석) · `--since <hash>` · 모르면 WARN(조용한 0 금지) ----
/** 보고 4 개 · 사이마다 무표 하나(u1~u4). 최신 앵커 r4(back 0) · r3(1) · r2(2) · r1(3). */
function fourAnchors() {
  const d = repo();
  commit(d, 'web/u1.js', 'feat: u1 무표');
  commit(d, '.Lumi_doc/supervisor/0001-report-a.md', 'docs: 보고 1 [doc]');
  const r1 = headHash(d);
  commit(d, 'web/u2.js', 'feat: u2 무표');
  commit(d, '.Lumi_doc/supervisor/0002-report-b.md', 'docs: 보고 2 [doc]');
  const r2 = headHash(d);
  commit(d, 'web/u3.js', 'feat: u3 무표');
  commit(d, '.Lumi_doc/supervisor/0003-report-c.md', 'docs: 보고 3 [doc]');
  commit(d, 'web/u4.js', 'feat: u4 무표');
  commit(d, '.Lumi_doc/supervisor/0004-report-d.md', 'docs: 보고 4 [doc]');
  return { d, r1, r2 };
}
const subj = (r) => r.untagged.map((c) => c.subject).sort();

test('W1 기본 창 = 앵커 DEFAULT_BACK(3) 개 앞부터 누적 — u2·u3·u4 · 옛 창(back 0)은 0 · back 2 는 u3·u4', () => {
  const { d, r1, r2 } = fourAnchors();
  try {
    assert.equal(DEFAULT_BACK, 3);
    const r = untaggedSinceReport(d);
    assert.deepEqual(subj(r), ['feat: u2 무표', 'feat: u3 무표', 'feat: u4 무표']);
    assert.equal(r.window.start.hash, r1, '창 시작 = 최신에서 DEFAULT_BACK 개 거슬러 올라간 앵커');
    assert.equal(untaggedSinceReport(d, { back: 0 }).untagged.length, 0, '옛 창은 이 셋을 못 본다(이 시험의 양성 대조)');
    const two = untaggedSinceReport(d, { back: 2 });
    assert.equal(two.window.start.hash, r2);
    assert.deepEqual(subj(two), ['feat: u3 무표', 'feat: u4 무표']);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('W2 --since <hash> — 그 커밋 뒤부터 · 앵커 개수와 무관(기본 창과 다른 창)', () => {
  const { d, r2 } = fourAnchors();
  try {
    const r = untaggedSinceReport(d, { since: r2 });
    assert.deepEqual(subj(r), ['feat: u3 무표', 'feat: u4 무표']);
    assert.equal(r.window.mode, 'since');
    assert.deepEqual(parseArgs(['--since', 'abc1234']), { since: 'abc1234' });
    assert.deepEqual(parseArgs(['--since=abc1234']), { since: 'abc1234' });
    assert.deepEqual(parseArgs([]), {});
    assert.throws(() => parseArgs(['--since']), /--since/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('W3 앵커가 모자라면 가장 오래된 앵커부터(조용히 줄이지 않고 short 로 적는다)', () => {
  const d = repo();
  try {
    commit(d, 'web/a.js', 'feat: a 무표');
    commit(d, '.Lumi_doc/supervisor/0001-report-a.md', 'docs: 보고 1 [doc]');
    commit(d, 'web/b.js', 'feat: b 무표');
    const r = untaggedSinceReport(d);
    assert.deepEqual(subj(r), ['feat: b 무표']);
    assert.equal(r.window.short, true);
    assert.match(gateVerdict(d).text, /앵커가 3 개 거슬러 올라갈 만큼 없어/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('W4 판정 — 무표 0 이면 PASS · 하나라도 있으면 WARN(FAIL 경로 없음)', () => {
  const { d } = fourAnchors();
  try {
    const warn = gateVerdict(d);
    assert.equal(warn.level, 'WARN');
    assert.equal(warn.count, 3);
    assert.match(warn.text, /창 = 최신에서 앵커 3 개 앞부터/);
    assert.equal(gateVerdict(d, { back: 0 }).level, 'PASS');
    assert.ok(!['FAIL'].includes(warn.level));
  } finally { rmSync(d, { recursive: true, force: true }); }
});

// ---- 0362 §15 U9 — [engine] 꼬리표 인정 · 목록의 바깥 글자(제목)는 백틱 인용(output-hygiene 규약) ----
test('U9a [engine] 은 정식 꼬리표다(자가 모르면 무표로 샌다 — 0356 T4 와 같은 꼴)', () => {
  assert.equal(hasTag('[engine] x'), true, '[engine]');
  assert.ok(TAGS.includes('engine'));
});

test('U9a2 [api] 도 정식 꼬리표다(0364 U10 — 서버 커밋이 무표로 새지 않게)', () => {
  assert.equal(hasTag('[api] x'), true, '[api]');
  assert.ok(TAGS.includes('api'));
});

test('U9a3 [test] 도 정식 꼬리표다(0366 TG — 0364 §20-4 가 시킨 꼬리표인데 TAGS 행을 안 줘 무표로 샜다)', () => {
  assert.equal(hasTag('[test] x'), true, '[test]');
  assert.ok(TAGS.includes('test'));
});

test('U9b 목록 줄 전체가 output-hygiene scan 을 통과한다 — 제목의 null · 「· 」 잘림 · 백틱이 맨몸으로 새지 않는다', () => {
  const d = repo();
  try {
    commit(d, '.Lumi_doc/supervisor/0001-report-a.md', 'docs: 보고 null 앵커 [doc]');
    // 60자에서 「· 」 로 잘리게 길이를 맞춘다(slice(0,60) 이 「· 」 로 끝난다).
    const head = '[x] a — 평달(노트 · 방향 null) ';
    const cut = head + 'z'.repeat(58 - head.length) + '· 소비처 꼬리';
    assert.equal(cut.slice(0, 60).endsWith('· '), true, '시험 자료가 잘림 꼴이 아니다');
    commit(d, 'engine/a.js', cut);
    commit(d, 'web/b.js', 'fix: `백틱` 든 제목 null');
    commit(d, 'web/c.js', 'fix: 평범한 제목');
    const g = gateLine(d, { back: 0 });
    assert.equal(g.count, 3);
    const s = scan(g.text, 'U9b');
    assert.deepEqual(s.findings, [], '맨몸 누출: ' + JSON.stringify(s.findings));
    assert.ok(s.stripped >= 4, '인용 구간 ' + s.stripped + ' < 4(제목 3 + 앵커 1)');
    assert.equal(formatUntagged([{ hash: 'abcdef123', subject: 'a`b' }]), "abcdef1 `a'b`");
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('U9c 잘림 커밋이 최신순 첫 자리여도(뒤에 「 — 경로」 없음) 목록에 「·  · 」 빈 칸이 안 생긴다 — U9b 는 null 축만 재현했다 (0364 U10 · qa-U U-1)', () => {
  // 0364 U10 (qa-U U-1) —잘림 커밋을 **최신순 첫 자리**(가장 나중 커밋)에 둔다: 뒤에 「 — 경로」 가 안 붙어 옛 서식이면 「·  · 」 빈 칸이 생긴다.
  const d2 = repo();
  try {
    commit(d2, '.Lumi_doc/supervisor/0001-report-a.md', 'docs: 보고 앵커 [doc]');
    commit(d2, 'web/b.js', 'fix: 평범한 제목');
    const head = '[x] a — 평달(노트 · 방향) ';
    const cut = head + 'z'.repeat(58 - head.length) + '· 소비처 꼬리';
    commit(d2, 'engine/a.js', cut);
    const g2 = gateLine(d2, { back: 0 });
    assert.equal(g2.count, 2);
    assert.equal(g2.untagged[0].subject, cut, '잘림 커밋이 첫 자리여야 한다');
    const oldFmt = g2.untagged.map((c) => c.hash.slice(0, 7) + ' ' + c.subject.slice(0, 60)).join(' · ');
    assert.match(oldFmt, /·\s{2}·/, '전제: 부모(옛) 서식이면 「·  · 」 빈 칸이 생긴다');
    assert.deepEqual(scan(oldFmt, 'U9b-old').findings.length > 0, true, '전제: 옛 서식은 hygiene 가 잡는다');
    assert.deepEqual(scan(g2.text, 'U9b-first').findings, [], '고친 서식 findings 0: ' + g2.text);
  } finally { rmSync(d2, { recursive: true, force: true }); }
});

test('W5 확인 불가 WARN 경로 — 앵커 없음 · 모르는 --since · git 저장소 아님 · 존재하지 않는 폴더 — 전부 WARN, 0·PASS 로 안 떨어진다', () => {
  const noAnchor = repo();
  const notGit = mkdtempSync(join(tmpdir(), 'untag-nogit-'));
  const { d } = fourAnchors();
  try {
    commit(noAnchor, 'web/a.js', 'feat: a');
    const cases = [
      ['앵커 없음', gateVerdict(noAnchor)],
      ['모르는 since', gateVerdict(d, { since: 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef' })],
      ['git 아님', gateVerdict(notGit)],
      ['폴더 없음', gateVerdict(join(notGit, 'nope'))],
    ];
    for (const [name, v] of cases) {
      assert.equal(v.level, 'WARN', name + ' → WARN 이어야 한다(조용한 PASS/0 금지)');
      assert.match(v.text, /^확인 불가: /, name);
      assert.equal(v.count, null, name + ' → 개수를 0 으로 지어내지 않는다');
    }
    // 이유를 **이름으로** 적는다 — git 이 우연히 던진 글자가 아니라 「since 를 못 찾았다」·「앵커 없음」이어야 읽는 사람이 원인을 안다.
    assert.match(cases[0][1].text, /앵커 없음/);
    assert.match(cases[1][1].text, /--since .* 못 찾았다/);
  } finally {
    for (const x of [noAnchor, notGit, d]) rmSync(x, { recursive: true, force: true });
  }
});
