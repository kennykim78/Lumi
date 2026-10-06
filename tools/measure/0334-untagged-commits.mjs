#!/usr/bin/env node
/**
 * 0334 §3 D2 — ★**꼬리표 없는 코드 커밋 목록**(qa WARN 자 · 차단 아님).
 *
 * 재는 것: **마지막 보고 이후** `web/`·`public/`·`content/`·`i18n/`·`engine/` 을 건드린 커밋 중
 *   제목에 `[live]`·`[tool]`·`[doc]`·`[door]` 꼬리가 하나도 없는 것. 절대수와 목록을 찍는다.
 *
 * ★앵커(「마지막 보고」) = `.Lumi_doc/supervisor/` 에 `NNNN-report-*.md` 를 **마지막으로 추가한 커밋**.
 *   범위 = `앵커..HEAD`(앵커 자신은 빼고 그 뒤). 앵커를 못 찾으면 **모른다고 던진다**(폴백으로 전체 이력을 채우지 않는다).
 *
 * ★WARN 만 — 옛 커밋은 못 고친다. 이 자는 차단하지 않고 **세고 적는다**.
 * ⚠️안 보는 것: 꼬리표가 **맞는 뜻인지**(`[doc]` 인데 코드를 고쳤나) · 위 다섯 경로 밖 커밋 · 머지 커밋(`--no-merges`).
 *   꼬리 판정은 제목 **어디든** 대괄호 태그 하나가 있으면 통과다.
 *
 * 실행: node tools/measure/0334-untagged-commits.mjs
 */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

export const TAGS = Object.freeze(['live', 'tool', 'doc', 'door']);
export const CODE_PATHS = Object.freeze(['web', 'public', 'content', 'i18n', 'engine']);
/** README §2 이름 꼴 `NNNN-report-*.md`(숫자 4자리 + `-report-`) · `supervisor/` 최상위만(`:(glob)` 의 `*` 는 `/` 를 안 넘는다).
 *  ⚠️옛 글롭 `*-report-*.md` 는 `0324-order-pin-the-report-…md`(지시서) 같은 이름까지 앵커로 잡았다. */
export const REPORT_GLOB = ':(glob).Lumi_doc/supervisor/[0-9][0-9][0-9][0-9]-report-*.md';

const TAG_RE = new RegExp('\\[(?:' + TAGS.join('|') + ')\\]');
export const hasTag = (subject) => TAG_RE.test(subject);

const git = (cwd, args) => execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

/** 앵커 = 보고 파일을 마지막으로 추가한 커밋. 없으면 던진다. */
export function findAnchor(cwd = ROOT, glob = REPORT_GLOB) {
  const out = git(cwd, ['log', '--diff-filter=A', '--format=%H%x09%s', '-1', '--', glob]).trim();
  if (!out) throw new Error('앵커 없음 — .Lumi_doc/supervisor/NNNN-report-*.md 추가 커밋을 못 찾았다');
  const [hash, ...rest] = out.split('\t');
  return { hash, subject: rest.join('\t') };
}

/** @returns {{anchor:{hash:string,subject:string}, scanned:number, untagged:{hash:string,subject:string}[]}} */
export function untaggedSinceReport(cwd = ROOT) {
  const anchor = findAnchor(cwd);
  const out = git(cwd, ['log', '--no-merges', '--format=%H%x09%s', anchor.hash + '..HEAD', '--', ...CODE_PATHS]);
  const rows = out.split('\n').filter(Boolean).map((l) => {
    const i = l.indexOf('\t');
    return { hash: l.slice(0, i), subject: l.slice(i + 1) };
  });
  return { anchor, scanned: rows.length, untagged: rows.filter((r) => !hasTag(r.subject)) };
}

/** qa 한 줄(WARN 이하) — 앵커·절대수·목록. */
export function gateLine(cwd = ROOT) {
  const r = untaggedSinceReport(cwd);
  const a = '앵커 = ' + r.anchor.hash.slice(0, 7) + ' 「' + r.anchor.subject.slice(0, 40) + '」(마지막 보고 도착 커밋)';
  const list = r.untagged.map((c) => c.hash.slice(0, 7) + ' ' + c.subject.slice(0, 60)).join(' · ');
  const tagText = TAGS.map((t) => '[' + t + ']').join('/');
  return {
    count: r.untagged.length,
    text: '꼬리표(' + tagText + ') 없는 코드 커밋 ' + r.untagged.length + '건 / 앵커 이후 코드 커밋 ' + r.scanned + '건 · ' + a
      + (list ? ' · ' + list : '') + ' — 경로 5곳·머지 제외 · 태그 뜻은 안 본다 · 옛 커밋은 못 고쳐 WARN 만',
    ...r,
  };
}

if (isMain(import.meta.url)) {
  const g = gateLine();
  console.log('앵커: ' + g.anchor.hash + ' ' + g.anchor.subject);
  console.log('앵커 이후 코드 커밋 ' + g.scanned + ' · 꼬리표 없음 ' + g.count);
  for (const c of g.untagged) console.log('  ' + c.hash.slice(0, 7) + ' ' + c.subject);
}
