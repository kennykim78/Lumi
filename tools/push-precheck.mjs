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
 *   5. 범위 안 `[live]` · `[web]` 커밋마다(0356 T4 — `[web]` 추가 · 줄은 `web …` 으로 따로) 그 해시를 해시 칸에 든 **판정 줄 후보**(7번 규칙 ·
 *      표 안이든 표 밖이든)가 있는가 — 없으면 커밋 이름을 RED 로 찍는다. 이름에 verdict 가 든 산출물이 해시를 산문으로 언급하는 것으로는 OK 아님(0358 T6 qa2 F3).
 *      단 경계 커밋(기본 `c292500` · `--format-boundary <rev>`)의 조상인 `[live]` 는 RED 가 아니라
 *      「형식 이전」(verdict.txt 형식이 생기기 전)으로 **따로** 센다 — RED 와 합치지 않는다(0342 §3 L4′ · 소급 0).
 *      경계는 git 조상 관계로 정한다(문자열 날짜 아님). 기본 경계가 이 사본에 없으면 아무것도 형식 이전으로 세지 않는다(엄격 쪽).
 *   6. 제목 **끝**에 `[live]` (또는 `[live] (…)`)가 달렸는데 앞머리가 아닌 커밋(경계 뒤 · 산문 속 언급은 제외 · 앞머리가 `[live]` 면 끝 꼬리표도 위반 아님)은 「꼬리표 자리 위반」 줄로 센다 — RED·형식 이전과 합치지 않고
 *      exit 도 바꾸지 않는다(0344 §3 L6). 앞머리 꼬리표만 읽는 4·5 는 이 꼴을 원리적으로 못 본다.
 *
 * ⚠️ 못 보는 것(출력 끝에도 찍는다):
 *   · (5)의 live/web 줄은 판정 줄 후보가 있는지만 본다 — 낱말·값은 7번이 읽는다.
 *   · ★이름·확장자 바꾸기로 숨기는 길은 이 방식의 원리적 한계다(0358 T6 qa2 F4): 파일 이름에서 verdict 를 빼거나
 *     (`old-judgment.txt`) 뺀 확장자(png jpg jpeg gif webp json zip · `verdict.png`)로 바꾸면 그 파일은 읽지 않는다.
 *     이름 규칙으로 찾는 한 막을 수 없다 — 출력 「못 봄」 줄에도 찍는다.
 *   7. 판정 낱말(0358 T6): `_workspace/**` 의 이름에 verdict 가 든 파일(대소문자 무시 · 확장자 무관 · 바이너리·데이터 확장자 제외)의 판정 줄 `<낱말> · <모델> · <해시> · <날짜> · push: <값> · <경로>` 를 읽어
 *      낱말 ∈ {VERIFIED CONDITIONAL REFUTED} · 값 ∈ {안 막음 · 막음 · `<해시> 와 함께`} — RED = REFUTED · 막음 · 함께 해시가 범위 밖 · 표 밖(옛 꼴).
 *      여러 줄 규칙은 `judgeVerdicts` 주석(한 해시 안은 최악이 이김 · 자손 VERIFIED 가 있어야 대체됨).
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
/** 바깥 글자(커밋 제목)는 백틱 인용 — output-hygiene 규약(0334 quoteSubject 와 같은 꼴 · 제목 안 백틱은 '). 0364 U10. */
export const quoteSubject = (s) => '`' + String(s).replace(/`/g, "'") + '`';

const defaultGit = (cwd) => (...a) => execFileSync('git', a, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

/**
 * 판정 파일 이름 규칙(0358 T6 qa 후속 F3) — 이름에 `verdict` 가 들어가면(대소문자 무시 · 확장자 무관) 판정 파일이다.
 * `qa-verdict-<해시>.txt` · `B2-verdict.md` · `verdict.txt.bak` · `verdict.mjs` 도 읽는다.
 * 단 바이너리·데이터 확장자(VERDICT_SKIP_EXT)는 뺀다 — 뺀 목록은 출력 머리에 찍는다.
 * ⚠️ 이름에서 verdict 를 빼거나 뺀 확장자로 바꾸면 읽지 않는다 — 이름 규칙의 원리적 한계(숨기는 길 0 이 아니다 · 머리 주석·「못 봄」 줄).
 */
export const VERDICT_SKIP_EXT = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'json', 'zip'];
export const isVerdictName = (name) => {
  if (!name.toLowerCase().includes('verdict')) return false;
  const dot = name.lastIndexOf('.');
  const ext = dot >= 0 ? name.slice(dot + 1).toLowerCase() : '';
  return !VERDICT_SKIP_EXT.includes(ext);
};
/** 판정 낱말 표(0358 T6) — 표 밖이면 RED(추측 폴백 0). */
export const VERDICT_WORDS = ['VERIFIED', 'CONDITIONAL', 'REFUTED'];
/** push 값 표 — 이 셋 밖이면 표 밖. */
export const PUSH_VALUES = ['안 막음', '막음', '<해시> 와 함께'];
const HEX = /^[0-9a-f]{7,40}$/;
/** 줄 안 아무 데의 hex(7~40) — 더 긴 hex 의 일부는 뽑지 않는다. 정규식 리터럴의 역슬래시 함정을 피해 문자열로 세운다. */
const HEX_ANY_SRC = '(?<![0-9a-fA-F])[0-9a-f]{7,40}(?![0-9a-fA-F])';
const hexIn = (s) => s.match(new RegExp(HEX_ANY_SRC, 'g')) || [];
/** 「안 막음」이 아닌 「막음」 — 역슬래시 없는 문자열로 세운다. */
const BLOCK_SRC = '(?<!안 )막음';

/** `_workspace` 아래 이름 규칙(isVerdictName)에 맞는 파일 전부 → [{path, text}]. */
export function readVerdictFiles(cwd) {
  const root = join(cwd, '_workspace');
  const out = [];
  const walk = (dir, depth) => {
    let ents;
    try { ents = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      const p = join(dir, e.name);
      if (e.isDirectory()) { if (depth < MAX_DEPTH && e.name !== 'node_modules' && e.name !== '.git') walk(p, depth + 1); }
      else if (isVerdictName(e.name)) { try { out.push({ path: relative(cwd, p).replace(/\\/g, '/'), text: readFileSync(p, 'utf8') }); } catch { /* 못 읽으면 없는 것 */ } }
    }
  };
  try { statSync(root); } catch { return out; }
  walk(root, 0);
  return out;
}

/**
 * 판정 줄 → 범위 안 판정 낱말 집계 + RED (0358 §3 T6).
 *
 * 판정 줄 = `<낱말> · <모델> · <해시…> · <날짜> · push: <값> · <경로>` (첫 줄 꼴 · 한 파일에 여러 줄 가능).
 * 후보 줄 = ① ` · ` 또는 ` . ` 가 있고 `push:` 가 든 줄 ② `REFUTED` 로 시작하는 줄
 *          ③ 표 낱말 + 구분자(` · ` 또는 ` | `)로 시작하는 줄 — `push:` 가 없어도(0358 T6 qa 후속 F4 · `push 막음` · `… · 막음` 꼴).
 *          그 밖의 산문·`push: 0` 같은 줄은 안 본다.
 *
 * 규칙:
 *  · 해시 칸의 각 해시(7~40 hex · 공백 구분)를 범위(revs) 앞머리 일치로 푼다. 범위 안 해시가 하나라도 있으면 「범위 안 판정」.
 *  · 낱말 ∈ VERDICT_WORDS · 구분자 ` · ` · 값 ∈ PUSH_VALUES 아니면 표 밖(= 「옛 꼴」).
 *    ex) `not blocked` · `안 막음(0ab5214 와 함께일 때만 …)` · `PASS` · `SELF-CHECK` · ` . ` 구분 — 괄호 단서는 사람이 읽는 말이라 기계가 못 푼다(추측 0).
 *  · ★위치 불명(F1): 해시 칸에서 hex 를 못 뽑는 줄은 **줄 전체**에서 hex 를 뽑는다 — 그중 하나라도 범위 안이면 표 밖 RED(「위치 불명 · 범위 안」).
 *    줄 어디에도 hex 가 없으면 RED 가 아니라 「위치 불명」으로 세고 그 줄 경로를 출력에 찍는다(없는 척하지 않는다).
 *  · ★표 밖 대체(F2): 표 밖 줄(범위 안)은 같은 해시 또는 범위 안 자손 해시에 표 안 `VERIFIED · … · push: 안 막음` 줄이 있으면 「대체됨」.
 *    단 표 밖 줄이 REFUTED 로 시작하거나 본문에 「막음」(「안 막음」 아닌 것 · `단독이면 막음` 같은 괄호 안 포함)이 있으면
 *    자손으로만 대체된다(같은 해시 VERIFIED 로는 안 됨 — 최악이 이긴다 · 0358 T6 qa2 F2).
 *  · RED = REFUTED · `push: 막음` · `<해시> 와 함께` 의 해시가 범위 밖 · 표 밖(대체 안 된 것).
 *  · ★한 커밋에 판정 줄이 여럿일 때: 줄은 자기 해시의 것이다. 같은 해시 안의 줄끼리는 서로 지우지 못한다(최악이 이긴다 —
 *    같은 해시에 REFUTED 와 VERIFIED 가 같이 있으면 날짜·줄 순서를 추측하지 않고 REFUTED 가 남는다).
 *    REFUTED/막음 은 **그 해시의 자손(다른 커밋)인 범위 안 해시에 VERIFIED + `안 막음`** 줄이 있을 때만 「대체됨」으로 RED 가 아니다
 *    (실제 꼴: `_workspace/0356/T3/verdict.txt` cc3b482 REFUTED → `verdict-3a42a75.txt` 3a42a75 VERIFIED, 3a42a75 가 cc3b482 의 자손).
 *    CONDITIONAL 은 RED 가 아니다(조건은 본문 몫 · 개수만 센다).
 *
 * @param {{files:{path:string,text:string}[], revs:string[], isAncestor:(a:string,b:string)=>boolean}} p  revs = 범위 전체 해시(40 hex)
 */
export function judgeVerdicts({ files, revs, isAncestor }) {
  const resolve = (tok) => revs.filter((r) => r.startsWith(tok));
  const recs = [];
  for (const f of files) {
    f.text.split(/\r?\n/).forEach((raw, i) => {
      const line = raw.trim();
      if (!line) return;
      const startsWord = VERDICT_WORDS.some((w) => line.startsWith(w + ' · ') || line.startsWith(w + ' | '));
      const cand = ((/ [·.] /.test(line)) && line.includes('push:')) || line.startsWith('REFUTED') || startsWord;
      if (!cand) return;
      const fields = line.split(/ [·.] /);
      const where = `${f.path}:${i + 1}`;
      const word = fields[0];
      const hashField = fields[2] || '';
      const toks = hashField.trim().split(/\s+/).filter(Boolean);
      const strictHashes = toks.length > 0 && toks.every((t) => HEX.test(t));
      const fieldHex = hexIn(hashField);
      const unplacedField = !strictHashes && fieldHex.length === 0; // 해시 칸에서 hex 0 → 줄 전체에서 뽑는다(F1)
      const lineHex = unplacedField ? hexIn(line) : fieldHex;
      const inRange = [...new Set((strictHashes ? toks : lineHex).flatMap(resolve))];
      const valueRaw = (fields[4] || '').trim();
      const vm = /^push: (안 막음|막음|([0-9a-f]{7,40}) 와 함께)$/.exec(valueRaw);
      const problems = [];
      if (fields.length < 5) problems.push('칸 5개 미만');
      else if (!line.startsWith(fields.slice(0, 5).join(' · '))) problems.push('구분자가 「 · 」 가 아니다');
      if (!VERDICT_WORDS.includes(word)) problems.push(`낱말 표 밖「${word.slice(0, 30)}」`);
      if (!strictHashes) problems.push('해시 칸이 7~40 hex 만이 아니다');
      if (!vm) problems.push(`push 값 표 밖「${valueRaw.slice(0, 40)}」`);
      // 표 밖 줄 본문의 「막음」(「안 막음」 아닌 것 · 괄호 안 `단독이면 막음` 포함) — REFUTED 처럼 자손으로만 대체(0358 T6 qa2 F2)
      const blockText = new RegExp(BLOCK_SRC).test(line);
      recs.push({ where, word, vm, inRange, problems, unplacedField, refutedStart: line.startsWith('REFUTED'), blockText, anyHex: strictHashes || lineHex.length > 0 });
    });
  }
  const red = [];
  const superseded = [];
  const counts = Object.fromEntries(VERDICT_WORDS.map((w) => [w, 0]));
  let shapeRed = 0; let outOfRange = 0; const unplaced = []; let unplacedInRange = 0;
  const passers = recs.filter((r) => !r.problems.length && r.word === 'VERIFIED' && r.vm[1] === '안 막음' && r.inRange.length);
  for (const r of recs) {
    if (!r.inRange.length) { if (r.anyHex) outOfRange++; else unplaced.push(r.where); continue; }
    if (r.problems.length) {
      // 표 밖(F2) — 같은 해시 또는 자손의 표 안 VERIFIED·안 막음 이 대체한다 · REFUTED 시작 · 본문 「막음」 줄은 자손만(최악이 이긴다)
      shapeRed++;
      if (r.unplacedField) unplacedInRange++;
      const descOnly = r.refutedStart || r.blockText;
      const label = (r.unplacedField ? '위치 불명 · 범위 안' : '표 밖(옛 꼴)') + (r.blockText && !r.refutedStart ? ' · 본문에 막음' : '');
      const covers = (x) => passers.some((p) => p.inRange.some((y) => (descOnly ? y !== x : true) && (y === x || isAncestor(x, y))));
      const free = r.inRange.filter((x) => !covers(x));
      const names7 = r.inRange.map((h) => h.slice(0, 7)).join(' ');
      if (free.length) {
        const fix = descOnly
          ? '푸는 법: 자손 커밋에 표 안 VERIFIED · 안 막음 판정 줄을 새 파일로 · 또는 옛 파일을 qa 가 고침'
          : '푸는 법: 같은 해시에 표 안 판정 줄을 새 파일로 · 또는 옛 파일을 qa 가 고침';
        red.push(`${r.where} ${label} — ${r.problems.join(' · ')} — ${free.map((h) => h.slice(0, 7)).join(' ')} — ${fix}`);
      } else superseded.push(`${r.where} ${label} 대체됨 — ${names7}`);
      continue;
    }
    counts[r.word]++;
    const names = r.inRange.map((h) => h.slice(0, 7)).join(' ');
    const why = [];
    if (r.word === 'REFUTED') why.push('REFUTED');
    if (r.vm[1] === '막음') why.push('push: 막음');
    if (why.length) {
      const free = r.inRange.filter((x) => !passers.some((p) => p.inRange.some((y) => y !== x && isAncestor(x, y))));
      if (free.length) red.push(`${r.where} ${why.join(' + ')} — ${free.map((h) => h.slice(0, 7)).join(' ')}`);
      else superseded.push(`${r.where} ${why.join(' + ')} 대체됨 — ${names}`);
    }
    if (r.vm[2] && !resolve(r.vm[2]).length) red.push(`${r.where} 「${r.vm[2]} 와 함께」 인데 그 해시가 push 범위 밖 — ${names}`);
  }
  // live/web 용(F3) — 범위 안 해시 → 그 해시를 든 **표 안** 판정 줄의 첫 자리(표 안만 · 0358 §11 G1 · 표 밖 줄·캡처 파일은 「있음」 근거가 아니다)
  const byHash = new Map();
  for (const r of recs) if (!r.problems.length) for (const h of r.inRange) if (!byHash.has(h)) byHash.set(h, r.where);
  return { counts, red, superseded, shapeRed, outOfRange, unplaced, unplacedInRange, total: recs.length, byHash };
}

export class PrecheckError extends Error {}

/**
 * @returns {{lines:string[], red:number}}
 */
export function precheck({ hash, base, git, cwd = process.cwd(), formatBoundary, verdictFiles }) {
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
  // 출력 머리(F3·F5) — 판정 파일 찾는 규칙 · 뺀 확장자 · 낱말 표 · push 값 표
  const vfiles = verdictFiles || readVerdictFiles(cwd);
  lines.push(`verdict 파일 찾는 규칙: _workspace/** 안 파일 이름에 verdict(대소문자 무시 · 확장자 무관 · 깊이 ≤${MAX_DEPTH}) · 뺀 확장자 ${VERDICT_SKIP_EXT.join(' ')} · 판정 줄 = 「 · 」/「 . 」 로 나뉘고 push: 가 든 줄 · REFUTED 로 시작 · 표 낱말 + 「 · 」/「 | 」 로 시작 · 읽은 파일 ${vfiles.length}개`);
  lines.push(`verdict 표: 낱말 ${VERDICT_WORDS.join(' · ')} · push 값 ${PUSH_VALUES.join(' · ')} · 구분자 「 · 」 — 밖이면 표 밖`);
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
  // 판정 줄을 먼저 읽는다 — live/web 「있음」 = 그 해시를 든 판정 줄 후보(0358 T6 qa2 F3 · 산문 언급 파일은 OK 아님)
  const isAncestor = (a, b) => {
    try { git('merge-base', '--is-ancestor', a, b); return true; }
    catch (e) { if (e && e.status === 1) return false; throw e; }
  };
  const vj = judgeVerdicts({ files: vfiles, revs, isAncestor });
  const preFormat = [];
  const postLives = [];
  for (const l of lives) (isPreFormat(l[0]) ? preFormat : postLives).push(l);
  for (const [h, s] of preFormat) lines.push(`live 형식이전 ${h.slice(0, 7)} ${quoteSubject(s)}`);
  let liveRed = 0;
  for (const [h, s] of postLives) {
    const hit = vj.byHash.get(h);
    if (hit) lines.push(`live OK ${h.slice(0, 7)} ${hit}`);
    else { red++; liveRed++; lines.push(`live RED ${h.slice(0, 7)} 판정 줄 없음(그 해시를 든 표 안 판정 줄 0) — ${quoteSubject(s)}`); }
  }
  lines.push(`live ${lives.length}개 · RED ${liveRed}개 · 형식 이전 ${preFormat.length}개${boundaryNote}`);
  // `[web]` — 형식·경계 규칙은 `[live]` 와 같다(경계 조상은 형식 이전 · RED 아님). 줄은 합치지 않고 따로 낸다.
  const preWeb = [];
  const postWebs = [];
  for (const w of webs) (isPreFormat(w[0]) ? preWeb : postWebs).push(w);
  for (const [h, s] of preWeb) lines.push(`web 형식이전 ${h.slice(0, 7)} ${quoteSubject(s)}`);
  let webRed = 0;
  for (const [h, s] of postWebs) {
    const hit = vj.byHash.get(h);
    if (hit) lines.push(`web OK ${h.slice(0, 7)} ${hit}`);
    else { red++; webRed++; lines.push(`web RED ${h.slice(0, 7)} 판정 줄 없음(그 해시를 든 표 안 판정 줄 0) — ${quoteSubject(s)}`); }
  }
  lines.push(`web ${webs.length}개 · RED ${webRed}개 · 형식 이전 ${preWeb.length}개`);
  // 꼬리표 자리 위반 — 경계 뒤(형식 이전 아님)만 센다 · RED·형식 이전과 합치지 않고 exit 도 바꾸지 않는다(0344 §3 L6)
  const badTail = misplaced.filter(([h]) => !isPreFormat(h));
  for (const [h, s] of badTail) lines.push(`꼬리표 자리 위반 ${h.slice(0, 7)} ${quoteSubject(s)}`);
  lines.push(`꼬리표 자리 위반 ${badTail.length}개 (제목 끝에 단 [live] · 앞머리 아님 · 산문 언급 제외 · 경계 뒤만 · RED 아님)`);
  // 판정 낱말(0358 T6) — 위 live/web 줄은 「판정 줄 후보가 있는가」만 본다. 여기서 낱말·push 값을 판정한다.
  for (const w of VERDICT_WORDS) lines.push(`verdict ${w} ${vj.counts[w]}`);
  for (const m of vj.superseded) lines.push(`verdict 대체됨 ${m}`);
  for (const m of vj.unplaced) lines.push(`verdict 위치 불명 ${m} (줄에 hex 0 · RED 아님)`);
  for (const m of vj.red) { red++; lines.push(`verdict RED ${m}`); }
  const inTable = VERDICT_WORDS.reduce((s, w) => s + vj.counts[w], 0);
  lines.push(`verdict 범위 안 ${inTable + vj.shapeRed}개 (표 안 ${inTable} · 표 밖 ${vj.shapeRed} · 그중 위치 불명 · 범위 안 ${vj.unplacedInRange}) · RED ${vj.red.length}개 · 대체됨 ${vj.superseded.length}개 · 범위 밖 ${vj.outOfRange}개 · 위치 불명(줄에 hex 0) ${vj.unplaced.length}개 · 후보 줄 ${vj.total}개`);
  lines.push(`못 봄: 이름·확장자 바꾸기(이름에서 verdict 빼기 · 뺀 확장자 ${VERDICT_SKIP_EXT.join(' ')} 로 바꾸기)로 숨긴 판정 파일 — 이름 규칙의 원리적 한계 · verdict 본문(조건이 실제로 닫혔는가 · 괄호 단서는 「막음」 유무만) · 후보 줄 꼴이 아닌 판정(표 낱말로 시작 안 하고 push: 도 없는 줄) · live/web 은 표 안 판정 줄 유무만(표 밖 줄의 대체는 범위 안 자손 VERIFIED 를 아무것이나 받는다 — 같은 대상인지 안 봄 · live/web 판정은 안 바꾼다) · 표 안 CONDITIONAL/REFUTED 줄도 live/web 있음 근거다 — 시험은 VERIFIED 근거만 잠근다(낱말로 좁혀도 안 운다 · 0358 qa4 C1) · 이름에 verdict 가 든 캡처가 표 안 꼴 판정 줄을 그대로 베끼면 그 캡처가 근거가 된다(0358 qa4 O1 · 이름 규칙 한계와 같은 뿌리) · 원격 실제 상태(ls-remote 로 따로) · [live]·[web] 외 꼬리표의 qa 유무`);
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
