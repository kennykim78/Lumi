#!/usr/bin/env node
/**
 * 0334 §3 D2 — ★**꼬리표 없는 코드 커밋 목록**(qa WARN 자 · 차단 아님).
 *
 * 재는 것: **창 안에서** `web/`·`public/`·`content/`·`i18n/`·`engine/` 을 건드린 커밋 중
 *   제목에 `[live]`·`[tool]`·`[doc]`·`[door]` 꼬리가 하나도 없는 것. 절대수와 목록을 찍는다.
 *
 * ★창(0336 §2-6 결정 6 · 2026-10-08 넓힘) — **기본 = 앵커 두 개 이전부터 누적**(`DEFAULT_BACK` = 3 · 0335 도착 뒤 기준 셋째 앞 — 까닭은 상수 주석).
 *   앵커 = `.Lumi_doc/supervisor/` 에 `NNNN-report-*.md` 를 **추가한 커밋**(최신 = 0번째).
 *   창 = `앵커[DEFAULT_BACK]..HEAD`(그 앵커 자신은 빼고 그 뒤).
 *   ★왜 넓혔나: 옛 창(최신 앵커 뒤만)은 보고가 도착하면 **앵커가 앞으로 가서 무표 커밋이 창 밖으로 빠졌다**
 *   (0335 보고 §5-6 — 무표 셋이 전부 앵커 이전이라 첫 실행 WARN 0 이었다 · 신호가 켜졌다).
 *   `--since <hash>` 는 창 시작을 직접 정한다(그 커밋 자신은 빼고 그 뒤 · 앵커 개수와 무관).
 *   앵커가 모자라면(둘 거슬러 올라갈 만큼 없으면) 가장 오래된 앵커부터 — **줄였다고 출력에 적는다**(`short`).
 *
 * ★모르면 WARN — 앵커를 못 찾거나(0 개) `--since` 를 못 찾거나 git 이 실패하면 **「확인 불가」 WARN** 이다.
 *   조용히 0 이나 PASS 로 떨어지지 않는다(`gateVerdict` 는 던지지 않고 `count: null` 을 돌려준다). **FAIL 경로는 0.**
 *   `untaggedSinceReport` · `findAnchor` 는 여전히 던진다(폴백으로 전체 이력을 채우지 않는다).
 *
 * ★WARN 만 — 옛 커밋은 못 고친다. 이 자는 차단하지 않고 **세고 적는다**.
 * ⚠️안 보는 것: 꼬리표가 **맞는 뜻인지**(`[doc]` 인데 코드를 고쳤나) · 위 다섯 경로 밖 커밋 · 머지 커밋(`--no-merges`) ·
 *   창 **앞**(앵커 [DEFAULT_BACK] 이전)에 있는 무표 커밋 — 그건 `--since` 로 더 넓혀야 보인다.
 *   꼬리 판정은 제목 **어디든** 대괄호 태그 하나가 있으면 통과다.
 *
 * 출력 서식: 바깥 글자(커밋 제목·앵커 제목)는 백틱 인용(output-hygiene 규약) · 0362 §15.
 *
 * 실행: node tools/measure/0334-untagged-commits.mjs [--since <hash>]
 */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

// 0356 T4 — `web` 추가: 판정서(0352 §10 · 0354 §3)가 시킨 꼬리표인데 자가 몰라 무표로 샜다.
// 0364 U10 — `api` 추가: 서버 커밋이 `[api]` 꼬리를 달 수 있는데 자가 몰라 무표로 샌다.
// 0362 §15 U9 — `engine` 추가: 엔진 커밋이 `[engine]` 꼬리를 다는데 자가 몰라 무표로 샌 것.
// 0366 TG — `test` 추가: 0364 §20-4 가 `[test]` 를 시키며 TAGS 행을 안 줬다(감독 결함) → 2bd7b5f 가 무표로 샜다.
export const TAGS = Object.freeze(['live', 'tool', 'doc', 'door', 'web', 'engine', 'api', 'test']);
export const CODE_PATHS = Object.freeze(['web', 'public', 'content', 'i18n', 'engine']);
/** 기본 창 = 최신 앵커에서 이만큼 거슬러 올라간 앵커부터(0336 §2-6 결정 6). 0 = 옛 창(최신 앵커 뒤만).
 *  ★3 인 까닭(해석 · 숫자 하나라 뒤집기 쉽다): 지시서의 「앵커 두 개 이전」은 **0335 보고가 아직 앵커가 아니던 때**(최신 = 0333 `dbbb61e`)에서
 *  두 개 앞(= `20a5a7f`)이다. 0335(`ae744c9`)가 도착한 지금은 최신에서 **셋째** 앞이다. 2 로 읽으면(`8d5eb59`) 무표 2 건 — 알려진 무표
 *  셋(`4b189fd`·`0d368f6`·`870c012`)의 하나(`4b189fd`)가 창 밖이라 인수 기준 「WARN ≥ 3」을 못 채운다. */
export const DEFAULT_BACK = 3;
/** README §2 이름 꼴 `NNNN-report-*.md`(숫자 4자리 + `-report-`) · `supervisor/` 최상위만(`:(glob)` 의 `*` 는 `/` 를 안 넘는다).
 *  ⚠️옛 글롭 `*-report-*.md` 는 `0324-order-pin-the-report-…md`(지시서) 같은 이름까지 앵커로 잡았다. */
export const REPORT_GLOB = ':(glob).Lumi_doc/supervisor/[0-9][0-9][0-9][0-9]-report-*.md';

const TAG_RE = new RegExp('\\[(?:' + TAGS.join('|') + ')\\]');
export const hasTag = (subject) => TAG_RE.test(subject);

const git = (cwd, args) => execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });

/** 앵커 전부(최신 먼저). 보고 파일을 **추가한** 커밋. */
export function listAnchors(cwd = ROOT, glob = REPORT_GLOB) {
  const out = git(cwd, ['log', '--diff-filter=A', '--format=%H%x09%s', '--', glob]).trim();
  if (!out) return [];
  return out.split('\n').filter(Boolean).map((l) => {
    const i = l.indexOf('\t');
    return { hash: l.slice(0, i), subject: l.slice(i + 1) };
  });
}

/** 최신 앵커 = 보고 파일을 마지막으로 추가한 커밋. 없으면 던진다. */
export function findAnchor(cwd = ROOT, glob = REPORT_GLOB) {
  const a = listAnchors(cwd, glob)[0];
  if (!a) throw new Error('앵커 없음 — .Lumi_doc/supervisor/NNNN-report-*.md 추가 커밋을 못 찾았다');
  return a;
}

/** 창 시작을 정한다. `since` 가 있으면 그 커밋 · 없으면 앵커[back]. 못 정하면 던진다. */
export function resolveWindow(cwd = ROOT, { since, back = DEFAULT_BACK } = {}) {
  if (since) {
    let full;
    try { full = git(cwd, ['rev-parse', '--verify', '--quiet', since + '^{commit}']).trim(); } catch { full = ''; }
    if (!full) throw new Error('--since ' + since + ' 를 커밋으로 못 찾았다');
    const subject = git(cwd, ['log', '-1', '--format=%s', full]).trim();
    return { mode: 'since', back: null, short: false, start: { hash: full, subject } };
  }
  const anchors = listAnchors(cwd);
  if (!anchors.length) throw new Error('앵커 없음 — .Lumi_doc/supervisor/NNNN-report-*.md 추가 커밋을 못 찾았다');
  const short = anchors.length <= back;
  const start = short ? anchors[anchors.length - 1] : anchors[back];
  return { mode: 'anchor', back, short, anchors: anchors.length, start };
}

/** @returns {{window:object, anchor:{hash:string,subject:string}, scanned:number, untagged:{hash:string,subject:string}[]}} */
export function untaggedSinceReport(cwd = ROOT, opts = {}) {
  const window = resolveWindow(cwd, opts);
  const out = git(cwd, ['log', '--no-merges', '--format=%H%x09%s', window.start.hash + '..HEAD', '--', ...CODE_PATHS]);
  const rows = out.split('\n').filter(Boolean).map((l) => {
    const i = l.indexOf('\t');
    return { hash: l.slice(0, i), subject: l.slice(i + 1) };
  });
  return { window, anchor: window.start, scanned: rows.length, untagged: rows.filter((r) => !hasTag(r.subject)) };
}

/** 바깥 글자(커밋 제목)는 백틱 인용 — output-hygiene 규약(0362 §15). 제목 안 백틱은 `'` 로 바꾼다(인용 구간이 안 깨지게). */
const quoteSubject = (s) => '`' + s.replace(/`/g, "'") + '`';

/** 목록 서식 — 해시 + 백틱 인용 제목(60자 잘림). */
export function formatUntagged(commits) {
  return commits.map((c) => c.hash.slice(0, 7) + ' ' + quoteSubject(c.subject.slice(0, 60))).join(' · ');
}

export function windowText(r) {
  const w = r.window;
  const where = '앵커 = ' + w.start.hash.slice(0, 7) + ' ' + quoteSubject(w.start.subject.slice(0, 40));
  if (w.mode === 'since') return '창 = --since 지정 · ' + where;
  if (w.short) return '창 = 앵커가 ' + w.back + ' 개 거슬러 올라갈 만큼 없어 가장 오래된 앵커부터(앵커 ' + w.anchors + '개 < ' + (w.back + 1) + ') · ' + where;
  return '창 = 최신에서 앵커 ' + w.back + ' 개 앞부터(누적) · ' + where;
}

/** qa 한 줄(WARN 이하) — 창·절대수·목록. 던질 수 있다(`gateVerdict` 가 감싼다). */
export function gateLine(cwd = ROOT, opts = {}) {
  const r = untaggedSinceReport(cwd, opts);
  const list = formatUntagged(r.untagged);
  const tagText = TAGS.map((t) => '[' + t + ']').join('/');
  return {
    count: r.untagged.length,
    text: '꼬리표(' + tagText + ') 없는 코드 커밋 ' + r.untagged.length + '건 / 창 안 코드 커밋 ' + r.scanned + '건 · ' + windowText(r)
      + (list ? ' · ' + list : '') + ' — 경로 5곳·머지 제외 · 태그 뜻은 안 본다 · 창 앞 커밋은 안 본다(--since 로 넓힌다) · 옛 커밋은 못 고쳐 WARN 만',
    ...r,
  };
}

/**
 * qa-gate 용 판정 — **던지지 않는다.** 무표 0 → PASS · 1 이상 → WARN · 못 재면 WARN(확인 불가 · count null).
 * FAIL 은 어디에도 없다.
 */
export function gateVerdict(cwd = ROOT, opts = {}) {
  try {
    const g = gateLine(cwd, opts);
    return { level: g.count ? 'WARN' : 'PASS', count: g.count, text: g.text };
  } catch (e) {
    const msg = String(e && e.message ? e.message : e).split('\n')[0];
    return { level: 'WARN', count: null, text: '확인 불가: ' + msg };
  }
}

/** `--since <hash>` · `--since=<hash>` 만 안다. 모르는 인자는 던진다. */
export function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--since') {
      const v = argv[++i];
      if (!v || v.startsWith('--')) throw new Error('--since 는 커밋 해시가 필요하다');
      opts.since = v;
    } else if (a.startsWith('--since=')) {
      opts.since = a.slice('--since='.length);
      if (!opts.since) throw new Error('--since 는 커밋 해시가 필요하다');
    } else throw new Error('모르는 인자: ' + a);
  }
  return opts;
}

if (isMain(import.meta.url)) {
  const v = gateVerdict(ROOT, parseArgs(process.argv.slice(2)));
  console.log(v.level + ' · ' + v.text);
  if (v.count !== null) {
    const g = gateLine(ROOT, parseArgs(process.argv.slice(2)));
    console.log('창 시작: ' + g.window.start.hash + ' ' + quoteSubject(g.window.start.subject));
    console.log('창 안 코드 커밋 ' + g.scanned + ' · 꼬리표 없음 ' + g.count);
    for (const c of g.untagged) console.log('  ' + c.hash.slice(0, 7) + ' ' + quoteSubject(c.subject));
  }
}
