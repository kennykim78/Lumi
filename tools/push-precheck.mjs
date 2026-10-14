#!/usr/bin/env node
/**
 * push 사전 체크 자 — `node tools/push-precheck.mjs <해시> [--base <rev>]` (0340 §3 L4).
 *
 * 출력만 한다. **push 0** — git 은 읽기 하위명령(rev-parse·merge-base·rev-list·diff·log·cat-file)만 부른다.
 *
 * 보는 것:
 *   1. `origin/main` 이 <해시> 의 조상인가 (아니면 non-fast-forward 가 된다) — RED
 *   2. 범위(`base..해시`) 커밋 수 · 파일 수 · <해시>^{tree}
 *   3. 서버·엔진·콘텐츠 디렉터리(api·sql·cron·engine·content) 별 변경 파일 수
 *   4. 꼬리표별 커밋 수 (`[tool]` `[live]` `[doc]` … · 꼬리표 없으면 「무표」)
 *   5. 범위 안 `[live]` · `[web]` 커밋마다(0356 T4 — `[web]` 추가 · 줄은 `web …` 으로 따로) verdict.txt 가 있는가 — 없으면 커밋 이름을 RED 로 찍는다
 *      단 경계 커밋(기본 `c292500` · `--format-boundary <rev>`)의 조상인 `[live]` 는 RED 가 아니라
 *      「형식 이전」(verdict.txt 형식이 생기기 전)으로 **따로** 센다 — RED 와 합치지 않는다(0342 §3 L4′ · 소급 0).
 *      경계는 git 조상 관계로 정한다(문자열 날짜 아님). 기본 경계가 이 사본에 없으면 아무것도 형식 이전으로 세지 않는다(엄격 쪽).
 *   6. 제목 **끝**에 `[live]` (또는 `[live] (…)`)가 달렸는데 앞머리가 아닌 커밋(경계 뒤 · 산문 속 언급은 제외 · 앞머리가 `[live]` 면 끝 꼬리표도 위반 아님)은 「꼬리표 자리 위반」 줄로 센다 — RED·형식 이전과 합치지 않고
 *      exit 도 바꾸지 않는다(0344 §3 L6). 앞머리 꼬리표만 읽는 4·5 는 이 꼴을 원리적으로 못 본다.
 *
 * ⚠️ 못 보는 것(출력 끝에도 찍는다):
 *   · verdict.txt 의 내용(VERIFIED/CONDITIONAL/REFUTED · push 막음/안 막음)은 읽지 않는다 — 해시를 언급하는 파일이 있는지만 본다.
 *   · `origin/main` 은 로컬 추적 참조다 — 원격의 실제 현재 값이 아니다(`git ls-remote` 로 따로 대라).
 *   · `[live]` · `[web]` 이 아닌 꼬리표(`[tool]` · `[doc]` · `[door]`)의 qa 유무는 안 본다.
 *   · `[web]` 커밋 제목 끝에 `[live]` 가 같이 달리면 `[web]` 으로만 센다(꼬리표 자리 위반에 안 셈 · 판정 파일은 요구한다).
 *
 * 종료: 0 전부 초록 · 1 RED 있음 · 2 모르는 해시/인자 부족/base 를 모름(모르면 터진다).
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { isMain } from './_is-main.mjs';

export const DEFAULT_FORMAT_BOUNDARY = 'c292500';
export const SERVER_DIRS = ['api', 'sql', 'cron', 'engine', 'content'];
const MAX_DEPTH = 5;
/** 제목 **끝** 꼬리표 — `… [live]` 또는 `… [live] (…)` 로 끝난다. 산문 속 언급(`… [live] 는 …`)은 세지 않는다(0346 §3 L6′). */
export const TAIL_LIVE = /\[live\](?:\s*\([^()]*\))?\s*$/;

const defaultGit = (cwd) => (...a) => execFileSync('git', a, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

/** `_workspace` 아래 verdict.txt 전부 → [{path, text}] (node_modules·.git 제외 · 깊이 상한). */
export function readVerdicts(cwd) {
  const root = join(cwd, '_workspace');
  const out = [];
  const walk = (dir, depth) => {
    let ents;
    try { ents = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      const p = join(dir, e.name);
      if (e.isDirectory()) { if (depth < MAX_DEPTH && e.name !== 'node_modules' && e.name !== '.git') walk(p, depth + 1); }
      else if (e.name === 'verdict.txt') { try { out.push({ path: relative(cwd, p).replace(/\\/g, '/'), text: readFileSync(p, 'utf8') }); } catch { /* 못 읽으면 없는 것으로 센다 */ } }
    }
  };
  try { statSync(root); } catch { return out; }
  walk(root, 0);
  return out;
}

export class PrecheckError extends Error {}

/**
 * @returns {{lines:string[], red:number}}
 */
export function precheck({ hash, base, git, cwd = process.cwd(), verdicts, formatBoundary }) {
  if (!hash) throw new PrecheckError('해시 인자가 없다');
  git = git || defaultGit(cwd);
  const rp = (rev) => {
    try { return git('rev-parse', '--verify', '--quiet', rev + '^{commit}').trim(); }
    catch { throw new PrecheckError('모르는 rev: ' + rev); }
  };
  const full = rp(hash);
  const baseRev = base || 'origin/main';
  const baseFull = rp(baseRev);
  const lines = [];
  let red = 0;
  // 형식 이전 경계 — 명시한 값을 모르면 터진다 · 기본값이 없으면 엄격(형식 이전 0)
  let boundaryFull = null;
  let boundaryNote = '';
  if (formatBoundary) boundaryFull = rp(formatBoundary);
  else {
    try { boundaryFull = rp(DEFAULT_FORMAT_BOUNDARY); }
    catch (e) { if (e instanceof PrecheckError) boundaryNote = ` · 경계 ${DEFAULT_FORMAT_BOUNDARY} 없음 — 형식 이전으로 세지 않았다`; else throw e; }
  }
  const isPreFormat = (h) => {
    if (!boundaryFull) return false;
    try { git('merge-base', '--is-ancestor', h, boundaryFull); return true; }
    catch (e) { if (e && e.status === 1) return false; throw e; }
  };

  // 1. 조상 여부 (status 1 = 아니다 · 그 밖의 오류는 터진다)
  let isAnc;
  try { git('merge-base', '--is-ancestor', baseFull, full); isAnc = true; }
  catch (e) { if (e && e.status === 1) isAnc = false; else throw e; }
  if (isAnc) lines.push(`OK ancestor ${baseRev}(${baseFull.slice(0, 7)}) -> ${full.slice(0, 7)}`);
  else { red++; lines.push(`RED ancestor ${baseRev}(${baseFull.slice(0, 7)}) 는 ${full.slice(0, 7)} 의 조상이 아니다 — non-fast-forward`); }

  // 2. 범위
  const range = `${baseFull}..${full}`;
  const revs = git('rev-list', range).split('\n').map((s) => s.trim()).filter(Boolean);
  const names = git('diff', '--name-only', baseFull, full).split('\n').map((s) => s.trim()).filter(Boolean);
  lines.push(`base ${baseFull.slice(0, 7)}`);
  lines.push(`commits ${revs.length}`);
  lines.push(`files ${names.length}`);
  lines.push(`tree ${git('rev-parse', full + '^{tree}').trim()}`);

  // 3. 서버·엔진·콘텐츠
  for (const d of SERVER_DIRS) lines.push(`dir ${d} ${names.filter((n) => n.split('/')[0] === d).length}`);

  // 4. 꼬리표 + 5. [live] verdict
  const subjects = revs.length ? git('log', '--no-walk=unsorted', '--format=%H%x09%s', ...revs).split('\n').filter(Boolean).map((l) => { const i = l.indexOf('\t'); return [l.slice(0, i), l.slice(i + 1)]; }) : [];
  const tags = new Map();
  const lives = [];
  const webs = []; // 0356 T4 — `[web]` 도 `[live]` 와 같게 판정 파일을 요구한다(옛엔 비켜 갔다)
  const misplaced = []; // 제목 끝 꼬리표 [live] 가 달렸는데 앞머리가 [live] 가 아닌 것(산문 속 언급 제외) — 앞머리 꼬리표만 읽는 위 집계에는 안 잡힌다
  for (const [h, s] of subjects) {
    const m = /^\[([^\]]+)\]/.exec(s);
    const tag = m ? `[${m[1]}]` : '무표';
    tags.set(tag, (tags.get(tag) || 0) + 1);
    if (tag === '[live]') lives.push([h, s]);
    else if (tag === '[web]') webs.push([h, s]);
    else if (TAIL_LIVE.test(s)) misplaced.push([h, s]);
  }
  for (const [t, n] of [...tags].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))) lines.push(`tag ${t} ${n}`);
  const vs = verdicts || readVerdicts(cwd);
  const preFormat = [];
  const postLives = [];
  for (const l of lives) (isPreFormat(l[0]) ? preFormat : postLives).push(l);
  for (const [h, s] of preFormat) lines.push(`live 형식이전 ${h.slice(0, 7)} ${s}`);
  let liveRed = 0;
  for (const [h, s] of postLives) {
    const hit = vs.find((v) => v.text.includes(h) || v.text.includes(h.slice(0, 7)));
    if (hit) lines.push(`live OK ${h.slice(0, 7)} ${hit.path}`);
    else { red++; liveRed++; lines.push(`live RED ${h.slice(0, 7)} verdict.txt 없음 — ${s}`); }
  }
  lines.push(`live ${lives.length}개 · RED ${liveRed}개 · 형식 이전 ${preFormat.length}개${boundaryNote}`);
  // `[web]` — 형식·경계 규칙은 `[live]` 와 같다(경계 조상은 형식 이전 · RED 아님). 줄은 합치지 않고 따로 낸다.
  const preWeb = [];
  const postWebs = [];
  for (const w of webs) (isPreFormat(w[0]) ? preWeb : postWebs).push(w);
  for (const [h, s] of preWeb) lines.push(`web 형식이전 ${h.slice(0, 7)} ${s}`);
  let webRed = 0;
  for (const [h, s] of postWebs) {
    const hit = vs.find((v) => v.text.includes(h) || v.text.includes(h.slice(0, 7)));
    if (hit) lines.push(`web OK ${h.slice(0, 7)} ${hit.path}`);
    else { red++; webRed++; lines.push(`web RED ${h.slice(0, 7)} verdict.txt 없음 — ${s}`); }
  }
  lines.push(`web ${webs.length}개 · RED ${webRed}개 · 형식 이전 ${preWeb.length}개`);
  // 꼬리표 자리 위반 — 경계 뒤(형식 이전 아님)만 센다 · RED·형식 이전과 합치지 않고 exit 도 바꾸지 않는다(0344 §3 L6)
  const badTail = misplaced.filter(([h]) => !isPreFormat(h));
  for (const [h, s] of badTail) lines.push(`꼬리표 자리 위반 ${h.slice(0, 7)} ${s}`);
  lines.push(`꼬리표 자리 위반 ${badTail.length}개 (제목 끝에 단 [live] · 앞머리 아님 · 산문 언급 제외 · 경계 뒤만 · RED 아님)`);
  lines.push('못 봄: verdict 내용(VERIFIED/CONDITIONAL) · 원격 실제 상태(ls-remote 로 따로) · [live]·[web] 외 꼬리표의 qa');
  return { lines, red };
}

function main(argv) {
  let hash; let base; let formatBoundary;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--base') base = argv[++i];
    else if (argv[i] === '--format-boundary') { formatBoundary = argv[++i]; if (!formatBoundary) { console.error('--format-boundary 값이 없다'); return 2; } }
    else if (argv[i].startsWith('--')) { console.error('모르는 플래그: ' + argv[i]); return 2; }
    else if (!hash) hash = argv[i];
    else { console.error('위치 인자가 하나가 넘는다: ' + argv[i]); return 2; }
  }
  if (base === undefined && argv.includes('--base')) { console.error('--base 값이 없다'); return 2; }
  try {
    const { lines, red } = precheck({ hash, base, formatBoundary });
    console.log(lines.join('\n'));
    return red ? 1 : 0;
  } catch (e) {
    if (e instanceof PrecheckError) { console.error('push-precheck: ' + e.message); return 2; }
    throw e;
  }
}

if (isMain(import.meta.url)) process.exitCode = main(process.argv.slice(2));
