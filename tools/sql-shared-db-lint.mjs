#!/usr/bin/env node
/**
 * (181) **공유 Cafe24 DB 린트** — `sql/*.sql` 이 남의 표를 건드리거나 · 연아 표를 부수거나 · 못 읽는 구문을 담으면 FAIL.
 *   (판정 0377 §5-2 · 총괄 ORDERS §19 · §20)
 *
 * ★왜 — `wemeetshop` DB 하나 · 계정 하나를 연아 · 해보카 · 도란이 같이 쓴다. `DROP TABLE users` 한 줄이면
 *   남의 서비스가 되돌릴 수 없이 죽는다. 그리고 `CREATE TABLE IF NOT EXISTS 남의표` 는 조용히 no-op 되어
 *   연아 코드가 남의 표를 읽고 쓰게 된다(`sql/schema.sql` lumi_shares 머리말 · 기록된 꼴).
 *   서버엔 node 가 없다 → 로컬 배포 사전검사(`tools/deploy-precheck.sh`)가 싣기 전에 이 자를 돌린다.
 *
 * 연아 집합 = `sql/schema.sql` 의 (주석 · 문자열 밖) `CREATE TABLE` 이름 ∪ `lumi_` 접두. 손 목록을 허용 근거로 쓰지 않는다.
 *
 * 규칙
 *   R1 대상 이름(모든 자리 — RENAME 양쪽 · 여러 표 DROP · DELETE FROM · FK REFERENCES · CREATE · INSERT · UPDATE · REPLACE ·
 *      ALTER · TRUNCATE)이 연아 집합 밖 → FAIL.
 *   R2 연아 표라도 파괴(DROP TABLE · TRUNCATE · DELETE · RENAME · ALTER … DROP|CHANGE|MODIFY|RENAME) · 행 덮어쓰기
 *      (UPDATE · REPLACE · INSERT … ON DUPLICATE KEY UPDATE — 판정 0378 N1 ⓓ) → FAIL. 맨 INSERT 는 통과.
 *      ⛔우회 플래그 · 환경 변수 · 「경고만」 모드 없음(ORDERS §20 ③ · 정당한 파괴는 Kenny 결정).
 *   R3 모르면 터진다 — 아는 꼴(아래 analyze 의 갈래) 밖의 문장 · DELIMITER · 실행 주석 · DROP DATABASE · GRANT ·
 *      이름을 못 뽑은 쓰기 동사 · wemeetshop 외 DB 접두 · 닫히지 않은 문자열/주석/백틱 · 공백 없는 「--」 ·
 *      백슬래시(문자열 안 포함 — 판정 0378 N1 ⓐ · 서버 sql_mode 가 뜻을 바꾼다) · UTF-8 로 못 읽는 파일(N1 ⓒ) → FAIL.
 *   전처리 = 줄 주석(-- · #) · 블록 주석 · 따옴표 문자열(작은 · 큰)을 걷고(줄 수 보존) 백틱을 벗긴 뒤 「;」 로 나눈다.
 *
 * ⚠️이 자가 **안 보는 것**(출력 마지막 줄에도 찍는다 · NOT_SEEN):
 *   서버에서 손으로 돌리는 SQL · phpMyAdmin · 서버에서 직접 실행하는 apply-migrations.sh 길 · 저장 프로시저 본문 ·
 *   sql/ 밖 파일(PHP 안의 SQL 문자열) · schema.sql 에 새 CREATE TABLE 이 생기면 연아 집합이 자란다(그건 짝 시험의 동등 단언이 막는다).
 *
 *   node tools/sql-shared-db-lint.mjs [저장소 루트]
 * 종료: 0 FAIL 0 · 1 FAIL ≥ 1 · 2 입력을 못 읽음(sql/ 없음 · .sql 0 · schema.sql 없음 · 연아 집합 0)
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

const NL = String.fromCharCode(10);
const CR = String.fromCharCode(13);
const TAB = String.fromCharCode(9);
const BS = String.fromCharCode(92);
const SQ = String.fromCharCode(39);
const DQ = String.fromCharCode(34);
const BT = String.fromCharCode(96);
const EMPTY_STR = SQ + SQ;

export const DB_NAME = 'wemeetshop';
const IDENT = /^[A-Za-z0-9_$]+$/;
const LUMI = /^lumi_[A-Za-z0-9_$]+$/;
const TOKEN = /''|[A-Za-z0-9_$]+(?:\.[A-Za-z0-9_$]+)*|\S/g;

export const NOT_SEEN = Object.freeze([
  '서버에서 손으로 돌리는 SQL',
  'phpMyAdmin',
  '서버에서 apply-migrations.sh 를 직접 실행하는 길',
  '저장 프로시저 본문',
  'sql/ 밖 파일(PHP 안의 SQL 문자열)',
  'schema.sql 에 새 CREATE TABLE 이 생기면 연아 집합이 자람(짝 시험의 동등 단언이 막음)',
  '클라이언트 문자셋 = utf8 계열 가정',
  '서버 sql_mode 는 안 본다(백슬래시 · 큰따옴표는 R3 로 모드 무관하게 만듦)',
]);

const isWs = (ch) => ch === ' ' || ch === NL || ch === CR || ch === TAB;
const up = (t) => (t === undefined ? '' : t.toUpperCase());

/**
 * 전처리 — 주석 · 문자열을 걷고 백틱을 벗긴다. 줄 수는 보존한다(개행은 그대로 남긴다).
 * @returns {{text:string, errors:{rule:string,line:number,msg:string}[]}}
 */
export function lex(src) {
  let out = '';
  const errors = [];
  let line = 1;
  let i = 0;
  const n = src.length;
  const err = (msg, ln) => errors.push({ rule: 'R3', line: ln, msg });
  // qa-0377 B1: apply-migrations.sh 는 `mysql < migrate.sql`(--binary-mode 없음) — mysql 클라이언트가
  //   백슬래시 짧은 명령(\g \G 문장 보냄 · \! 셸 · \. 파일 실행)을 줄 어디서든 먹는다. 문자열 밖 백슬래시는
  //   코드 · 블록 주석 · 줄 주석 어디든 R3(주석 안 동작은 매뉴얼상 미정 → 닫는다). 문자열 안도 R3(판정 0378 N1 · 아래 M-str-backslash).
  const bs = (ch, ln) => {
    /* <M-backslash> */
    if (ch === BS) err('문자열 밖 백슬래시 — mysql 클라이언트 명령(\\g · \\! · \\.)이 될 수 있다', ln);
    /* </M-backslash> */
  };
  while (i < n) {
    const c = src[i];
    const d = src[i + 1];
    if (c === NL) { out += c; line++; i++; continue; }
    /* <M-comment> */
    if (c === '#' || (c === '-' && d === '-')) {
      if (c === '-' && i + 2 < n && !isWs(src[i + 2])) {
        err('「--」 뒤에 공백이 없다 — MySQL 은 주석으로 안 읽는다(모호)', line);
      }
      while (i < n && src[i] !== NL) { bs(src[i], line); out += ' '; i++; }
      continue;
    }
    if (c === '/' && d === '*') {
      const ln = line;
      if (src[i + 2] === '!' || (src[i + 2] === 'M' && src[i + 3] === '!')) err('실행 주석 「/*!」 — 서버가 안을 실행한다', ln);
      out += '  ';
      i += 2;
      let closed = false;
      while (i < n) {
        if (src[i] === '*' && src[i + 1] === '/') { out += '  '; i += 2; closed = true; break; }
        bs(src[i], line);
        if (src[i] === NL) { out += NL; line++; } else out += ' ';
        i++;
      }
      if (!closed) err('닫히지 않은 블록 주석', ln);
      continue;
    }
    /* </M-comment> */
    /* <M-string> */
    if (c === SQ || c === DQ) {
      const ln = line;
      const q = c;
      let nls = '';
      let closed = false;
      i++;
      while (i < n) {
        const ch = src[i];
        if (ch === BS) {
          // 판정 0378 N1: 문자열 안 백슬래시도 R3. 서버 sql_mode 가 NO_BACKSLASH_ESCAPES 면 「백슬래시+따옴표」 에서 문자열이 닫혀
          //   뒤가 코드가 된다(qa2 실측: users 사라짐) · ANSI_QUOTES 면 큰따옴표 이름 안 백슬래시는 이스케이프가 아니다.
          //   린트는 서버 모드를 모른다 → 뜻이 모드에 따라 갈리는 글자를 금지한다(현행 sql 비용 0). 아래 경계 추적은 기본 모드 가정 그대로.
          /* <M-str-backslash> */
          err('문자열 안 백슬래시 — 서버 sql_mode(NO_BACKSLASH_ESCAPES · ANSI_QUOTES)에 따라 문자열 끝이 갈린다', line);
          /* </M-str-backslash> */
          if (src[i + 1] === NL) { nls += NL; line++; }
          i += 2;
          continue;
        }
        if (ch === q) {
          if (src[i + 1] === q) { i += 2; continue; }
          i++;
          closed = true;
          break;
        }
        if (ch === NL) { nls += NL; line++; }
        i++;
      }
      if (!closed) err('닫히지 않은 문자열', ln);
      out += EMPTY_STR + nls;
      continue;
    }
    /* </M-string> */
    if (c === BT) {
      const ln = line;
      let name = '';
      let nls = '';
      let closed = false;
      i++;
      while (i < n) {
        if (src[i] === BT) {
          if (src[i + 1] === BT) { name += BT; i += 2; continue; }
          i++;
          closed = true;
          break;
        }
        if (src[i] === NL) { nls += NL; line++; }
        name += src[i];
        i++;
      }
      if (!closed) err('닫히지 않은 백틱', ln);
      if (IDENT.test(name)) out += name;
      else { err('백틱 이름에 이름 글자 밖 문자: ' + JSON.stringify(name), ln); out += '?'; }
      out += nls;
      continue;
    }
    bs(c, line);
    out += c;
    i++;
  }
  return { text: out, errors };
}

/** 「;」 로 나눈다(전처리 뒤라 문자열 · 주석 안 「;」 은 이미 없다). 빈 조각은 문장이 아니다. */
export function splitStatements(text) {
  const stmts = [];
  let buf = '';
  let line = 1;
  let start = 0;
  const push = () => {
    if (buf.trim()) stmts.push({ text: buf.trim(), line: start });
    buf = '';
    start = 0;
  };
  for (const ch of text) {
    if (ch === ';') { push(); continue; }
    if (start === 0 && !isWs(ch)) start = line;
    buf += ch;
    if (ch === NL) line++;
  }
  push();
  return stmts;
}

export const tokens = (s) => s.match(TOKEN) || [];

/** 괄호 짝 — T[k] 가 「(」 일 때 짝 「)」 자리 · 못 찾으면 -1 */
function matchParen(T, k) {
  let depth = 0;
  for (let j = k; j < T.length; j++) {
    if (T[j] === '(') depth++;
    else if (T[j] === ')') { depth--; if (depth === 0) return j; }
  }
  return -1;
}

/** 깊이 0 의 쉼표로 나눈다 */
function splitTop(T) {
  const parts = [];
  let cur = [];
  let depth = 0;
  for (const t of T) {
    if (t === '(') depth++;
    if (t === ')') depth--;
    if (t === ',' && depth === 0) { parts.push(cur); cur = []; continue; }
    cur.push(t);
  }
  if (cur.length) parts.push(cur);
  return parts;
}

const NAME_KEYWORDS = new Set(['IF', 'NOT', 'EXISTS', 'TABLE', 'SET', 'VALUES', 'VALUE', 'SELECT', 'FROM', 'WHERE',
  'TO', 'AS', 'INTO', 'ON', 'JOIN', 'USING', 'LIKE']);

/** 이름 한 토큰 → {name} | {err} · `wemeetshop.` 접두만 벗긴다 */
export function nameOf(tok) {
  if (tok === undefined) return { err: '이름 자리가 비었다' };
  const parts = tok.split('.');
  if (parts.some((p) => !IDENT.test(p))) return { err: '이름으로 못 읽음 「' + tok + '」' };
  if (parts.length > 2) return { err: '점이 둘 이상 「' + tok + '」' };
  if (parts.length === 2 && parts[0] !== DB_NAME) return { err: DB_NAME + ' 밖 DB 접두 「' + parts[0] + '」' };
  const nm = parts[parts.length - 1];
  if (NAME_KEYWORDS.has(up(nm))) return { err: '이름 자리에 예약어 「' + nm + '」' };
  return { name: nm };
}

export const isYeona = (name, ys) => ys.has(name) || LUMI.test(name);

/**
 * 한 문장을 읽는다. 아는 꼴만 통과한다(모르면 R3).
 * @returns {{verb:string, names:string[], v:{rule:string,name?:string,msg:string}[]}}
 */
export function analyze(text, ys) {
  const T = tokens(text);
  const U = T.map(up);
  const out = { verb: U[0] || '', names: [], v: [] };
  const r3 = (msg) => out.v.push({ rule: 'R3', msg });
  const target = (tok, verb, destroy) => {
    const r = nameOf(tok);
    if (r.err) { r3(verb + ' 대상 — ' + r.err); return null; }
    out.names.push(r.name);
    if (!isYeona(r.name, ys)) out.v.push({ rule: 'R1', name: r.name, msg: verb + ' 대상 「' + r.name + '」 은 연아 표가 아니다' });
    else if (destroy) out.v.push({ rule: 'R2', name: r.name, msg: destroy + ' 「' + r.name + '」 — 연아 표 파괴(컬럼추가 전용 약속)' });
    return r.name;
  };
  const refs = (Ts) => {
    for (let k = 0; k < Ts.length; k++) if (up(Ts[k]) === 'REFERENCES') target(Ts[k + 1], 'REFERENCES');
  };
  const STRAY = new Set(['DROP', 'TRUNCATE', 'RENAME', 'GRANT', 'REVOKE', 'DELIMITER', 'SELECT']);
  const stray = (Ts) => {
    for (let k = 0; k < Ts.length; k++) {
      const w = up(Ts[k]);
      if (STRAY.has(w) || (w === 'DELETE' && up(Ts[k - 1]) !== 'ON')) r3('문장 안쪽에 「' + Ts[k] + '」 — 이 꼴은 모른다');
    }
  };
  const noRead = (Ts, verb) => {
    if (Ts.some((t) => ['SELECT', 'FROM', 'JOIN', 'TABLE'].includes(up(t)))) r3(verb + ' 안에 SELECT/FROM/JOIN/TABLE — 읽는 표를 못 본다');
  };
  const v0 = U[0];

  if (v0 === 'SET') {
    const ok = (U.length === 3 && U[1] === 'NAMES' && IDENT.test(T[2]))
      || (U.length === 5 && U[1] === 'NAMES' && IDENT.test(T[2]) && U[3] === 'COLLATE' && IDENT.test(T[4]))
      || (U.length === 4 && U[1] === 'TIME_ZONE' && T[2] === '=' && T[3] === EMPTY_STR)
      || (U.length === 5 && U[1] === 'SESSION' && U[2] === 'TIME_ZONE' && T[3] === '=' && T[4] === EMPTY_STR);
    if (!ok) r3('SET 꼴 모름(SET NAMES · SET time_zone 만 안다)');
  } else if (v0 === 'CREATE') {
    if (U[1] !== 'TABLE') r3('CREATE ' + (T[1] || '') + ' — CREATE TABLE 만 안다');
    else {
      let i = 2;
      if (U[2] === 'IF' && U[3] === 'NOT' && U[4] === 'EXISTS') i = 5;
      target(T[i], 'CREATE TABLE');
      /* <M-like> */
      // qa-0377 B2: 괄호 LIKE 꼴 `CREATE TABLE x (LIKE y)` 도 남의 표 구조를 베낀다 — 괄호 안이든 밖이든 R3 · 대상은 R1 으로도 본다.
      const kl = U.indexOf('LIKE');
      if (kl > i) { r3('CREATE TABLE … LIKE — 다른 표를 베끼는 꼴은 모른다'); target(T[kl + 1], 'CREATE TABLE … LIKE'); }
      /* </M-like> */
      if (T[i + 1] !== '(') r3('CREATE TABLE 이름 뒤가 「(」 가 아니다(LIKE · AS SELECT 등은 모른다)');
      else {
        const j = matchParen(T, i + 1);
        if (j < 0) r3('CREATE TABLE 괄호가 안 닫힌다');
        else {
          const body = T.slice(i + 2, j);
          refs(body);
          stray(body);
          const tail = T.slice(j + 1);
          const OPT = new Set(['ENGINE', 'CHARSET', 'COLLATE', 'AUTO_INCREMENT', 'COMMENT', 'ROW_FORMAT']);
          let k = 0;
          while (k < tail.length) {
            if (up(tail[k]) === 'DEFAULT') k++;
            let key = up(tail[k]);
            if (key === 'CHARACTER' && up(tail[k + 1]) === 'SET') { k++; key = 'CHARSET'; }
            if (!OPT.has(key)) { r3('CREATE TABLE 꼬리 옵션 모름 「' + (tail[k] || '') + '」'); break; }
            k++;
            if (tail[k] === '=') k++;
            const val = tail[k];
            if (val === undefined || !(IDENT.test(val) || val === EMPTY_STR)) { r3('CREATE TABLE 꼬리 값 모름'); break; }
            k++;
          }
        }
      }
    }
  } else if (v0 === 'ALTER') {
    if (U[1] !== 'TABLE') r3('ALTER ' + (T[1] || '') + ' — ALTER TABLE 만 안다');
    else {
      const nm = target(T[2], 'ALTER TABLE');
      const own = nm !== null && isYeona(nm, ys);
      const actions = splitTop(T.slice(3));
      if (actions.length === 0) r3('ALTER TABLE 동작이 없다');
      for (const a of actions) {
        const a0 = up(a[0]);
        if (a0 === 'DROP' || a0 === 'CHANGE' || a0 === 'MODIFY') {
          if (own) out.v.push({ rule: 'R2', name: nm, msg: 'ALTER … ' + a0 + ' 「' + nm + '」 — 연아 표 파괴(컬럼추가 전용 약속)' });
        } else if (a0 === 'RENAME') {
          if (own) out.v.push({ rule: 'R2', name: nm, msg: 'ALTER … RENAME 「' + nm + '」 — 연아 표 파괴(컬럼추가 전용 약속)' });
          const a1 = up(a[1]);
          if (a1 === 'TO' || a1 === 'AS') target(a[2], 'ALTER … RENAME 새 이름');
          else if (!['COLUMN', 'INDEX', 'KEY'].includes(a1)) target(a[1], 'ALTER … RENAME 새 이름');
        } else if (a0 === 'ADD') {
          if (up(a[1]) === 'PARTITION') r3('ALTER … ADD PARTITION — 모른다');
          refs(a);
          stray(a.slice(1));
        } else {
          r3('ALTER TABLE 동작 모름 「' + (a[0] || '') + '」(ADD 만 안다)');
        }
      }
    }
  } else if (v0 === 'DROP') {
    let i = 1;
    if (U[1] === 'TEMPORARY') i = 2;
    if (U[i] === 'DATABASE' || U[i] === 'SCHEMA') r3('DROP ' + T[i] + ' — DB 통째 파괴');
    else if (U[i] !== 'TABLE') r3('DROP ' + (T[i] || '') + ' — DROP TABLE 만 안다');
    else {
      i++;
      if (U[i] === 'IF' && U[i + 1] === 'EXISTS') i += 2;
      let list = T.slice(i);
      const last = up(list[list.length - 1]);
      if (last === 'RESTRICT' || last === 'CASCADE') list = list.slice(0, -1);
      const parts = splitTop(list);
      if (parts.length === 0) r3('DROP TABLE 이름을 못 뽑았다');
      for (const p of parts) {
        if (p.length !== 1) r3('DROP TABLE 이름 자리 꼴 모름');
        target(p[0], 'DROP TABLE', 'DROP TABLE');
      }
    }
  } else if (v0 === 'TRUNCATE') {
    const i = U[1] === 'TABLE' ? 2 : 1;
    target(T[i], 'TRUNCATE', 'TRUNCATE');
    if (T.length > i + 1) r3('TRUNCATE 뒤 꼴 모름');
  } else if (v0 === 'DELETE') {
    let i = 1;
    while (['LOW_PRIORITY', 'QUICK', 'IGNORE'].includes(U[i])) i++;
    const STOP = new Set(['WHERE', 'ORDER', 'LIMIT']);
    let end = U.findIndex((w, k) => k > i && STOP.has(w));
    if (end < 0) end = T.length;
    const region = T.slice(i, end);
    const R = region.map(up);
    const simple = R[0] === 'FROM' && region.length === 2;
    if (simple) target(region[1], 'DELETE', 'DELETE');
    else {
      r3('여러 표 · JOIN · USING DELETE — 이름을 다 뽑았는지 모른다');
      let named = 0;
      for (let k = 0; k < region.length; k++) {
        const prev = R[k - 1];
        const isName = IDENT.test(region[k].split('.').pop()) && !NAME_KEYWORDS.has(R[k])
          && !['LOW_PRIORITY', 'QUICK', 'IGNORE', 'INNER', 'LEFT', 'RIGHT', 'OUTER', 'CROSS'].includes(R[k]);
        const slot = k === 0 || prev === ',' || prev === 'FROM' || prev === 'JOIN' || prev === 'USING';
        if (isName && slot) { target(region[k], 'DELETE', 'DELETE'); named++; }
      }
      if (named === 0) r3('DELETE 이름을 못 뽑았다');
    }
  } else if (v0 === 'INSERT' || v0 === 'REPLACE') {
    let i = 1;
    while (['LOW_PRIORITY', 'DELAYED', 'HIGH_PRIORITY', 'IGNORE'].includes(U[i])) i++;
    if (U[i] === 'INTO') i++;
    // 판정 0378 N1 ⓓ: 연아 표 행 덮어쓰기도 R2 — REPLACE(지우고 넣음) · INSERT … ON DUPLICATE KEY UPDATE.
    //   「DUPLICATE」 토큰이 어디든 있으면 덮어쓰기로 본다(이름 · 값 자리 구분 안 함 = 넓게 FAIL). 맨 INSERT 는 그대로 통과.
    let over;
    if (v0 === 'REPLACE') over = 'REPLACE';
    /* <M-ondup> */
    else if (U.includes('DUPLICATE')) over = 'INSERT … ON DUPLICATE KEY UPDATE';
    /* </M-ondup> */
    target(T[i], v0, over);
    const rest = T.slice(i + 1);
    noRead(rest, v0);
    const n0 = up(rest[0]);
    if (!(rest[0] === '(' || n0 === 'VALUES' || n0 === 'VALUE' || n0 === 'SET')) r3(v0 + ' 이름 뒤 꼴 모름');
    stray(rest);
  } else if (v0 === 'UPDATE') {
    let i = 1;
    while (['LOW_PRIORITY', 'IGNORE'].includes(U[i])) i++;
    /* <M-update> */
    target(T[i], 'UPDATE', 'UPDATE');
    /* </M-update> */
    if (U[i + 1] !== 'SET') r3('UPDATE 이름 뒤가 SET 이 아니다(여러 표 · JOIN UPDATE 는 모른다)');
    const rest = T.slice(i + 1);
    noRead(rest, 'UPDATE');
    stray(rest);
  } else if (v0 === 'RENAME') {
    if (U[1] !== 'TABLE') r3('RENAME ' + (T[1] || '') + ' — RENAME TABLE 만 안다');
    else {
      const pairs = splitTop(T.slice(2));
      if (pairs.length === 0) r3('RENAME TABLE 이름을 못 뽑았다');
      for (const p of pairs) {
        if (p.length !== 3 || up(p[1]) !== 'TO') { r3('RENAME TABLE 「a TO b」 꼴이 아니다'); continue; }
        target(p[0], 'RENAME TABLE(원래 이름)', 'RENAME');
        /* <M-rename-to> */
        target(p[2], 'RENAME TABLE(새 이름)', 'RENAME');
        /* </M-rename-to> */
      }
    }
  } else if (v0 === 'GRANT' || v0 === 'REVOKE') {
    r3(v0 + ' — 권한 문장');
  } else {
    /* <M-unknown> */
    r3('모르는 문장 「' + (T[0] || '') + '」');
    /* </M-unknown> */
  }
  return out;
}

/** 전처리 뒤 줄 머리 DELIMITER — 「;」 나눔이 통째로 틀어진다 */
function delimiterLines(text) {
  const hits = [];
  text.split(NL).forEach((ln, k) => { if (up(ln.trim().split(/\s+/)[0]) === 'DELIMITER') hits.push(k + 1); });
  return hits;
}

/** 연아 집합 = schema 의 (주석 · 문자열 밖) CREATE TABLE 이름 */
export function yeonaFromSchema(schemaSrc) {
  const ys = new Set();
  for (const s of splitStatements(lex(schemaSrc).text)) {
    const U = tokens(s.text).map(up);
    const T = tokens(s.text);
    if (U[0] !== 'CREATE' || U[1] !== 'TABLE') continue;
    const i = U[2] === 'IF' && U[3] === 'NOT' && U[4] === 'EXISTS' ? 5 : 2;
    const r = nameOf(T[i]);
    if (r.name) ys.add(r.name);
  }
  return ys;
}

/** 한 파일 → {statements:[{line,verb,names}], fails:[{rule,line,name?,msg}]} */
export function lintText(src, ys) {
  const { text, errors } = lex(src);
  const fails = errors.map((e) => ({ ...e }));
  for (const ln of delimiterLines(text)) fails.push({ rule: 'R3', line: ln, msg: 'DELIMITER — 문장 나눔이 바뀐다' });
  const statements = [];
  for (const s of splitStatements(text)) {
    const a = analyze(s.text, ys);
    statements.push({ line: s.line, verb: a.verb, names: a.names });
    for (const v of a.v) fails.push({ ...v, line: s.line });
  }
  fails.sort((x, y) => x.line - y.line);
  return { statements, fails };
}

/**
 * 판정 0378 N1 ⓒ: 파일을 UTF-8 **fatal** 로 읽는다. 못 읽으면 {err}(조용히 U+FFFD 로 바꿔 읽지 않는다) —
 *   sjis · gbk · big5 · cp932 는 다바이트 둘째 바이트가 백슬래시(0x5C)일 수 있어 린트와 클라이언트의 글자 경계가 갈린다.
 */
export function readUtf8(path) {
  const buf = readFileSync(path);
  // ignoreBOM: BOM 을 벗기지 않는다 — 이전 readFileSync(utf8) 와 같은 글자열(BOM 판정은 HEAD 그대로 · JS 공백이라 토큰에서 빠진다).
  /* <M-fatal> */
  const dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  /* </M-fatal> */
  try {
    return { text: dec.decode(buf) };
  } catch (e) {
    return { err: e.message };
  }
}

/** 저장소 루트 → 보고. 입력을 못 읽으면 던진다(모르면 터진다). */
export function lintRoot(root = ROOT) {
  const dir = join(root, 'sql');
  if (!existsSync(dir)) throw new Error('sql/ 이 없다: ' + dir);
  const names = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  if (names.length === 0) throw new Error('sql/*.sql 이 0 — 읽을 것이 없다(빈 목록으로 통과시키지 않는다)');
  const schemaPath = join(dir, 'schema.sql');
  if (!existsSync(schemaPath)) throw new Error('sql/schema.sql 이 없다 — 연아 집합을 못 만든다');
  const schema = readUtf8(schemaPath);
  if (schema.err) throw new Error('sql/schema.sql 을 UTF-8 로 못 읽는다 — 연아 집합을 못 만든다(' + schema.err + ')');
  const ys = yeonaFromSchema(schema.text);
  if (ys.size === 0) throw new Error('schema.sql 에서 CREATE TABLE 이름을 하나도 못 뽑았다');
  const files = names.map((f) => {
    const s = readUtf8(join(dir, f));
    if (s.err) return { file: 'sql/' + f, statements: [], fails: [{ rule: 'R3', line: 1, msg: 'UTF-8 로 못 읽는다(' + s.err + ') — 클라이언트 문자셋에 따라 글자 경계가 갈린다' }] };
    return { file: 'sql/' + f, ...lintText(s.text, ys) };
  });
  const nStmts = files.reduce((n, f) => n + f.statements.length, 0);
  const fails = files.flatMap((f) => f.fails.map((x) => ({ file: f.file, ...x })));
  const failStmts = new Set(fails.map((x) => x.file + ':' + x.line)).size;
  return { ys, files, nStmts, fails, failStmts };
}

export function format(rep) {
  const L = [];
  const ysList = [...rep.ys].sort();
  L.push('sql-shared-db-lint · 파일 ' + rep.files.length + ' · 문장 ' + rep.nStmts + ' · FAIL ' + rep.fails.length
    + '(자리 ' + rep.failStmts + ') · 연아 집합 = schema CREATE ' + ysList.length + '(' + ysList.join(' ') + ') ∪ lumi_*');
  for (const f of rep.files) {
    const verbs = {};
    for (const s of f.statements) verbs[s.verb] = (verbs[s.verb] || 0) + 1;
    L.push('  ' + f.file + ' 문장 ' + f.statements.length + ' (' + Object.entries(verbs).map(([k, n]) => k + ' ' + n).join(' · ') + ')');
  }
  for (const x of rep.fails) {
    L.push('FAIL ' + x.rule + ' ' + x.file + ':' + x.line + (x.name ? ' [' + x.name + ']' : '') + ' — ' + x.msg);
  }
  L.push('안 보는 것: ' + NOT_SEEN.join(' · '));
  return L;
}

if (isMain(import.meta.url)) {
  const root = process.argv[2] || ROOT;
  let rep;
  try {
    rep = lintRoot(root);
  } catch (e) {
    console.error('✗ sql-shared-db-lint: ' + e.message);
    process.exit(2);
  }
  console.log(format(rep).join(NL));
  process.exit(rep.fails.length > 0 ? 1 : 0);
}
