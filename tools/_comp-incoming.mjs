/**
 * **라이브 `incoming/` 의 로컬 자리** — 정본 밖으로 온 디자인 파일(2026-09-28 · 지시 `0309 §9-4 (b)`).
 *
 * ★**왜** — designer 는 정본(`Lumi v2 구조.dc.html`)을 **다시 못 쓴다**(`lumi-design-studio` §쓰기 · 256 KiB 캡).
 *   새 판은 라이브 `incoming/<REQ>-*.dc.html` 로 **따로** 온다(첫 실물 `RC16-D` 두 파일). 병합 전까지는
 *   그것도 정본 ①의 일부다. 그런데 도구들은 정본 두 파일만 봤다 — **`incoming/` 은 어느 자에도 안 걸렸다.**
 *   ⇒ 로컬 자리 `_comp-import/incoming/` 과 **등재표**를 여기 **한 곳**에 둔다(잎 모듈 · 사본 0).
 *   읽는 쪽: `comp-reimport --incoming`(가져오기 회계) · `request-probe`(니들 원천) ·
 *   `comp-coverage-matrix`(아트보드 축) · `measure/0301-tokens-v2-gen`(7i 이어 판) · `measure/0301-comp-text-diff`(카피 예외).
 *
 * ★**가져오기는 이 모듈이 안 한다** — MCP(`mcp__claude_design__list_files`/`read_file`)는 **메인/에이전트가** 부르고
 *   받은 바이트를 디스크에 놓는다(`comp-reimport.mjs` 머리 ①~④ 와 같다). 이 모듈은 **놓인 것을 검증·회계**한다:
 *   라이브 목록(`_listing.json` · 크기·etag)과 디스크 바이트가 같은가 · **모르는 파일이면 터진다**.
 *
 * ⚠️**안 보는 것**: 그림·배치(글자와 마크업 개수만) · 라이브가 **지금도** 그 etag 인가(목록을 받은 순간까지만) ·
 *   교정 표의 줄이 **서술형**이면 정본 글자와 댈 수 없다(`exceptionStatus` 가 「대조 불가」로 **센다**).
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { ARTBOARD_ID_BODY, elementEnd } from './comp-mirror-diff.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const INCOMING_REL = '_comp-import/incoming';
/** 라이브 목록 영수증 — `list_files` 결과(크기·etag)를 받은 쪽이 적는다. ⛔등재표 밖에서 `incoming/` 에 있어도 되는 **유일한** 파일. */
export const LISTING = '_listing.json';

/**
 * ★**등재표** — 여기 없는 파일이 `incoming/` 에 있거나 라이브 목록에 있으면 **터진다**.
 *   `boards`·`copyRows` 는 **도착 판의 절대수**(`audit-r3.txt` · 감독 수락 `0309 §9-3`) — 실측이 다르면 문제로 낸다.
 *   `canon` = 이 파일이 **어느 정본의 부분**인가(병합 전까지 그 정본 ①에 딸린다).
 */
export const INCOMING_KNOWN = Object.freeze([
  Object.freeze({ file: 'RC16-D-today-steps.dc.html', req: 'RC16-D', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['8a', '8b', '8c', '8d', '8e', '8f']) }),
  Object.freeze({ file: 'RC16-D-copy.dc.html', req: 'RC16-D', role: 'copy', canon: 'live-Lumi-v2.dc.html',
    copyRows: 20 }),
  /* ★RC17-E(2026-09-28 · 감독 수락 `0311 §12` · 반려 1회 · 가져오기 `§12-4 1`) — 9a 반응 뒤 「다음」 · 9b 뽑은 뒤 「다음」 ·
   *   9c 대운 한 줄(성별 모름 · 시각 모름) · 9d 보드 얼굴 줄 n=3·4 · 교정 표 7행(`§12-3`). 절대수 = designer r3 `audit-r3.raw.txt`. */
  Object.freeze({ file: 'RC17-E-steps.dc.html', req: 'RC17-E', role: 'boards', canon: 'live-Lumi-v2.dc.html',
    boards: Object.freeze(['9a', '9b', '9c', '9d']) }),
  Object.freeze({ file: 'RC17-E-copy.dc.html', req: 'RC17-E', role: 'copy', canon: 'live-Lumi-v2.dc.html',
    copyRows: 7 }),
]);

export const incomingPath = (file, root = ROOT) => join(root, INCOMING_REL, file);
export const knownOf = (file) => INCOMING_KNOWN.find((k) => k.file === file) || null;
/** 한 요청의 파일들(등재 순서). */
export const filesOfReq = (req) => INCOMING_KNOWN.filter((k) => k.req === req).map((k) => k.file);
/** 한 요청의 교정 표 파일(없으면 `null`). */
export const copyFileOf = (req) => (INCOMING_KNOWN.find((k) => k.req === req && k.role === 'copy') || {}).file || null;

const sha = (b) => createHash('sha256').update(b).digest('hex');

/* ★**구 칸 · 신 칸 문법은 여기 한 곳**이다 — 가리기(`maskCopyOld`)와 읽기(`parseCopyTable`)가 **같은 자**를 쓴다.
 *   (두 벌이면 한쪽만 넓어진다 · `0078` 의 문법 사본 사고와 같은 형태) */
const OLD_CELL = /(<div\b[^>]*\bdata-old="1"[^>]*>)([\s\S]*?)(<\/div>)/g;
const NEW_CELL = /(<div\b[^>]*\bdata-new="1"[^>]*>)([\s\S]*?)(<\/div>)/g;

/**
 * ★copy 교정 표의 **구 칸**(`data-old="1"`)을 비운다 — 표는 정의상 옛 글자를 든다(니들이 그걸 세면 영원히 빨갛다).
 * ⛔칸 안에 태그가 있으면 모양을 모르므로 **던진다**(폴백 0).
 * @returns {{text:string, masked:number}}
 */
export function maskCopyOld(src) {
  let masked = 0;
  const text = String(src).replace(new RegExp(OLD_CELL.source, 'g'), (m, open, body, close) => {
    if (body.includes('<')) throw new Error('maskCopyOld: 구 칸 안에 태그가 있다 — 모양을 모른다(「' + body.slice(0, 40) + '」)');
    masked += 1;
    return open + close;
  });
  return { text, masked };
}

/**
 * ★v2 판 id 전수 — `<div id="8a" data-screen-label="8a"` (v1 의 `<span id>` 배지와 **다른 형태**다).
 *   ★**항등 셋**: 판 앞 주석 `<!-- 8a -->` · `<div id … data-screen-label>` · 문법 일치 — 셋이 같아야 「다 봤다」.
 *   ⛔문법은 `comp-mirror-diff` 정본에서 조립한다(사본을 두면 한쪽만 넓어진다 · `0078`).
 */
export function v2Boards(src) {
  const text = String(src);
  const re = new RegExp('<div id="(' + ARTBOARD_ID_BODY + ')" data-screen-label="([^"]*)"', 'g');
  const ids = [...text.matchAll(re)].map((m) => ({ id: m[1], label: m[2] }));
  const divIds = (text.match(/<div id="[^"]*" data-screen-label=/g) || []).length;
  const comments = (text.match(new RegExp('\\n[ \\t]*<!-- (' + ARTBOARD_ID_BODY + ') -->', 'g')) || []).length;
  const problems = [];
  if (divIds !== ids.length) problems.push('판 문법이 좁다 — data-screen-label 판 ' + divIds + ' > 문법 일치 ' + ids.length);
  if (comments !== ids.length) problems.push('판 주석 ' + comments + ' ≠ 판 ' + ids.length + ' — 주석 없는 판이나 판 없는 주석이 있다');
  for (const b of ids) if (b.id !== b.label) problems.push('판 id ' + b.id + ' ≠ 라벨 ' + b.label);
  return { ids: ids.map((b) => b.id), divIds, comments, problems };
}

/**
 * ★**v2 판 하나의 구간** — `<div id="9a" data-screen-label="9a"` 여는 태그부터 **div 균형 닫힘**까지(`elementEnd`).
 *   ★왜: 니들 구간(`request-probe.anchorSpan`)은 v1 배지(`<span id>`) 문법만 알았다 — v2 판에는 배지가 없어
 *   「다음 배지까지」가 **문서 끝**이 됐다(`id="9a"` 앵커가 9b·9c·9d·교정 표까지 물었다 · 2026-09-28 실측).
 *   id 가 라벨과 다르면(v2 판 문법이 아니면) `null` — 추측으로 자르지 않는다.
 * @returns {{start:number, end:number}|null}
 */
export function v2BoardSpan(src, id) {
  const text = String(src);
  const start = text.indexOf('<div id="' + id + '" data-screen-label="' + id + '"');
  if (start < 0) return null;
  return { start, end: elementEnd(text, start) };
}

/**
 * ★**copy 교정 표를 읽는다** — `data-artboard` 한 줄 = 아트보드 칸 · **구 칸 하나** · **신 칸 하나**.
 *   ⛔「문자열을 구조로 해석하는 코드」다: 줄 모양이 다르면(구·신이 하나씩이 아니거나 칸 안에 태그) **던진다**.
 *   ★항등: `data-artboard=` 등장 수 = 읽은 줄 수(조용히 한 줄을 못 읽고 넘어가지 않게).
 * @returns {{art:string, old:string, neu:string}[]}
 */
export function parseCopyTable(src) {
  const text = String(src);
  const rows = [];
  const starts = [...text.matchAll(/<div data-artboard="([^"]*)"[^>]*>/g)];
  for (let i = 0; i < starts.length; i += 1) {
    const from = starts[i].index + starts[i][0].length;
    const to = i + 1 < starts.length ? starts[i + 1].index : text.length;
    const body = text.slice(from, to);
    const olds = [...body.matchAll(new RegExp(OLD_CELL.source, 'g'))].map((x) => x[2]);
    const news = [...body.matchAll(new RegExp(NEW_CELL.source, 'g'))].map((x) => x[2]);
    if (olds.length !== 1 || news.length !== 1) {
      throw new Error('parseCopyTable: 「' + starts[i][1] + '」 줄의 구 ' + olds.length + ' · 신 ' + news.length + ' — 하나씩이어야 한다');
    }
    for (const c of [olds[0], news[0]]) {
      if (c.includes('<')) throw new Error('parseCopyTable: 「' + starts[i][1] + '」 칸 안에 태그가 있다 — 모양을 모른다');
    }
    rows.push({ art: starts[i][1], old: olds[0].trim(), neu: news[0].trim() });
  }
  const declared = (text.match(/data-artboard="/g) || []).length;
  if (declared !== rows.length) {
    throw new Error('parseCopyTable: data-artboard ' + declared + ' 중 ' + rows.length + ' 줄만 읽었다 — 모양이 다른 줄이 있다');
  }
  return rows;
}

/** 로컬 `incoming/` 의 파일 목록(영수증 제외). 디렉터리가 없으면 `null`(「없음」과 「비었음」을 가른다). */
export function localFiles(root = ROOT) {
  const dir = join(root, INCOMING_REL);
  if (!existsSync(dir)) return null;
  return readdirSync(dir).filter((f) => f !== LISTING).sort();
}

/** 라이브 목록 영수증. 없으면 `null`. */
export function readListing(root = ROOT) {
  const p = join(root, INCOMING_REL, LISTING);
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null;
}

/**
 * ★**가져온 것의 회계** — 크기·etag·sha256 · 판 수 · 교정 표 행 수를 **절대수**로.
 * ⛔**모르는 파일이면 던진다**(디스크에 있든 라이브 목록에 있든) — 등재 없이 조용히 먹지 않는다.
 * @returns {{listing:object, rows:object[], problems:string[]}}
 */
export function incomingAudit(root = ROOT) {
  const local = localFiles(root);
  if (local === null) throw new Error('`' + INCOMING_REL + '/` 가 없다 — 가져온 것이 없다(조용히 성공하지 않는다)');
  const listing = readListing(root);
  if (!listing || !Array.isArray(listing.files)) {
    throw new Error('`' + INCOMING_REL + '/' + LISTING + '` 가 없다 — 라이브 크기·etag 영수증 없이 받은 바이트는 대조할 상대가 없다');
  }
  for (const f of local) if (!knownOf(f)) throw new Error('모르는 파일: `' + INCOMING_REL + '/' + f + '` — `INCOMING_KNOWN` 에 먼저 등재하라');
  const live = new Map();
  for (const e of listing.files) {
    const name = String(e.path || '').replace(/^incoming\//, '');
    if (!knownOf(name)) throw new Error('모르는 라이브 파일: `' + e.path + '` — `INCOMING_KNOWN` 에 먼저 등재하라');
    live.set(name, e);
  }
  const problems = [];
  const rows = [];
  for (const k of INCOMING_KNOWN) {
    const e = live.get(k.file);
    const p = incomingPath(k.file, root);
    if (!e) { problems.push('`' + k.file + '` 가 라이브 목록에 없다(영수증 누락 또는 라이브에서 사라짐)'); continue; }
    if (!existsSync(p)) { problems.push('`' + k.file + '` 를 안 가져왔다(라이브 ' + e.size + ' B)'); continue; }
    const buf = readFileSync(p);
    const src = buf.toString('utf8');
    const row = { file: k.file, req: k.req, role: k.role, canon: k.canon,
      bytes: buf.length, liveBytes: e.size, etag: e.etag, sha: sha(buf),
      liveSha: e.sha256 || null, fetchedVia: e.fetchedVia || null };
    if (buf.length !== e.size) problems.push('`' + k.file + '` 바이트 ' + buf.length + ' ≠ 라이브 ' + e.size + ' — 조립이 틀렸다(쓰지 마라)');
    /* ★영수증에 sha256 이 있으면 그것까지 댄다(RC17-E 부터 · 원격 serve 원문과 IDENTICAL 로 잰 값) —
     *   크기만 같고 글자가 다른 조립을 크기 자는 못 본다. 영수증에 없으면 「안 댔다」로 남는다(`liveSha: null`). */
    if (e.sha256 && e.sha256 !== row.sha) problems.push('`' + k.file + '` sha256 ' + row.sha.slice(0, 16) + '… ≠ 영수증 ' + String(e.sha256).slice(0, 16) + '… — 바이트가 다르다(쓰지 마라)');
    if (!src.startsWith('<!-- REQ:' + k.req + ' ')) problems.push('`' + k.file + '` 머리 주석이 `REQ:' + k.req + '` 가 아니다');
    if (k.role === 'boards') {
      const b = v2Boards(src);
      row.boards = b.ids;
      for (const x of b.problems) problems.push('`' + k.file + '` ' + x);
      if (b.ids.join(',') !== k.boards.join(',')) problems.push('`' + k.file + '` 판 ' + b.ids.join('·') + ' ≠ 등재 ' + k.boards.join('·'));
    }
    if (k.role === 'copy') {
      row.copyRows = parseCopyTable(src).length;
      if (row.copyRows !== k.copyRows) problems.push('`' + k.file + '` 교정 표 행 ' + row.copyRows + ' ≠ 등재 ' + k.copyRows);
    }
    rows.push(row);
  }
  return { listing, rows, problems };
}

/**
 * ★**카피 비교의 예외 목록** — 등재된 copy 파일 전부의 교정 줄(없는 파일은 **센다** · 조용히 0 이 아니다).
 * @returns {{rows:{req:string, art:string, old:string, neu:string}[], files:number, missing:string[]}}
 */
export function copyExceptions(root = ROOT) {
  const out = [];
  const missing = [];
  const copies = INCOMING_KNOWN.filter((k) => k.role === 'copy');
  for (const k of copies) {
    const p = incomingPath(k.file, root);
    if (!existsSync(p)) { missing.push(k.file); continue; }
    for (const r of parseCopyTable(readFileSync(p, 'utf8'))) out.push({ req: k.req, canon: k.canon, ...r });
  }
  return { rows: out, files: copies.length, missing };
}

/**
 * ★예외를 **정본 글자에 대 본다** — 줄마다 셋 중 하나:
 *   `구 유지`(정본에 옛 글자가 있다 = **예외가 일하는 자리** · 정본이 아직 옛 글자를 들고 코드는 새 글자를 쓴다) ·
 *   `신 도착`(옛 글자는 없고 새 글자가 있다 = 정본이 따라왔다 · 그 줄은 은퇴 후보) ·
 *   `대조 불가`(둘 다 없다 = 서술형 줄 「(걸음 ④ 결론)」 · 「대체 → 8b」 · ⛔조용히 빼지 않고 **센다**).
 */
export function exceptionStatus(canonText, rows) {
  const t = String(canonText);
  return rows.map((r) => {
    /* ★**서술형 줄은 글자로 대지 않는다** — 구·신 어느 쪽에 괄호 주석(「(두 사람 줄 자리 글자)」)이나 「대체 →」·「지움」이
     *   있으면 그 칸은 글자가 아니라 **설명**이다. 첫 판은 그대로 `includes` 해서 `6c` 줄이 「신 도착」으로 떴다
     *   (새 칸 「한 줄 자리」가 정본의 **다른 자리**에 있었을 뿐 — 문법은 성공하고 뜻은 틀린 자리). */
    if (DESCRIPTIVE.test(r.old) || DESCRIPTIVE.test(r.neu)) return { ...r, state: '대조 불가' };
    const hasOld = r.old.length > 0 && t.includes(r.old);
    const hasNew = r.neu.length > 0 && t.includes(r.neu);
    const state = hasOld ? '구 유지' : (hasNew ? '신 도착' : '대조 불가');
    return { ...r, state };
  });
}
/** 서술형 칸 표지 — 괄호 주석 · 「대체 →」 · 「지움」. ⚠️글자 칸의 짧은 말(「판단」)은 정본의 **다른 자리**에서도 맞는다(구간 미한정). */
export const DESCRIPTIVE = /[()]|대체 →|지움/;

/**
 * ★**카피 비교(텍스트 노드 다중집합 차)에서 예외를 가른다** — 사라진 글자가 교정 줄의 **구**와 같으면,
 *   생긴 글자가 **신**과 같으면 「교정 표가 설명한다」로 옮긴다. ⛔지우지 않는다 — **따로 세어** 돌려준다.
 * @param {{gone:{text:string,n:number}[], came:{text:string,n:number}[]}} d
 */
export function splitByExceptions(d, rows) {
  const olds = new Set(rows.map((r) => r.old));
  const news = new Set(rows.map((r) => r.neu));
  return {
    gone: d.gone.filter((g) => !olds.has(g.text)), came: d.came.filter((c) => !news.has(c.text)),
    goneExcepted: d.gone.filter((g) => olds.has(g.text)), cameExcepted: d.came.filter((c) => news.has(c.text)),
  };
}
