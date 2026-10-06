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
import { hasTag, findAnchor, untaggedSinceReport, gateLine, TAGS, REPORT_GLOB } from './0334-untagged-commits.mjs';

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
    const base = untaggedSinceReport(d);
    assert.equal(base.untagged.length, 0, '최신 앵커 뒤엔 아직 없다');
    assert.match(base.anchor.subject, /보고 2/);
    commit(d, 'web/x.js', 'feat: 무표 web');
    commit(d, 'engine/x.js', 'feat: 태그 있음 [live]');
    commit(d, 'docs/x.md', 'docs: 코드 밖 무표');
    commit(d, 'i18n/x.json', 'fix: 무표 i18n');
    commit(d, 'public/x.css', 'fix: 문 [door]');
    const r = untaggedSinceReport(d);
    assert.equal(r.scanned, 4);
    assert.deepEqual(r.untagged.map((c) => c.subject).sort(), ['feat: 무표 web', 'fix: 무표 i18n']);
    // 뮤테이션: 무표 하나 더 → 정확히 +1
    commit(d, 'content/x.json', 'feat: 무표 content');
    assert.equal(untaggedSinceReport(d).untagged.length, r.untagged.length + 1);
    assert.match(gateLine(d).text, /앵커 = [0-9a-f]{7}/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
