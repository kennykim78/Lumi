#!/usr/bin/env node
/**
 * 한국어 문구 게이트. 실행: node tools/copy-plain.mjs [--json]
 * 원자료: --json stdout의 findings(파일, JSON Pointer 키, 규칙, 횟수, 실제 문구).
 * 범위: content/ko 아래 모든 JSON(_v2 포함), i18n/ko.json. JSON.parse로만 구조를 읽는다.
 * 분류/사전/기준선 정본: copy-plain.baseline.json. 신규 키는 명시 분류 전까지 실패한다.
 * 라벨은 ending/length만 면제한다. dot/arrow/metaphor는 모든 표시 문자열에 적용한다.
 * 기준선은 파일×키×규칙별 발생 횟수 상한. 감소는 통과하며 자동 갱신하지 않는다.
 * strict: [{file, keyPrefix: '/step.final.'}] 또는 파일 전체 {file, keyPrefix: ''}.
 * exact: true이면 키 전체가 일치해야 한다(.1이 .10까지 검사하는 범위 누출 방지).
 * strict에 맞는 키는 기준선과 관계없이 위반 0. 빈 매치/메타데이터만 매치하면 실패한다.
 * 독립 잠금: 필수 strict/파일은 부분집합, 파일×키×규칙 허용 횟수는 상한 이하.
 * 잠금은 measure/fixtures/0451-copy-plain-{required,ceilings}.json. 자동 갱신하지 않는다.
 * 못 보는 것: JS 조립/변수 치환 결과, 저장된 옛 문구, JSON 밖 콘텐츠, 실제 화면 도달,
 * 사전 밖 비유와 문맥에 따른 비유/일상어 구분, 한국어 문법의 의미적 완결성.
 * 문장 경계는 ICU 한국어 Segmenter + 줄바꿈. 글자 수는 NFC 코드포인트 수이며
 * 공백/문장부호/미치환 자리표시자도 센다. 라벨의 길이는 이 문장 규칙 대상이 아니다.
 * 어미는 해요체(~요), 합쇼체(~니다/~니까)만 인정한다. ~죠/~다/~합시다는 위반이다.
 * 기존 측정기는 실행/수입하지 않는다. 이 파일은 읽기만 하며 자식 프로세스가 없다.
 * 놀이 묶음(content/ko/_play/)은 기준선 대신 copy-plain.play.json의 bucket/field 분류를 쓴다.
 * game/next/n은 메타데이터(타입 확인). 목록에 없는 파일/bucket/field, 타입 변경, 빠진 파일은 실패.
 * caps는 file×bucket×field×rule 합계 상한(기본 0)이다. 키별 기준선보다 약하다: 같은 bucket 안에서
 * 한 위반을 고치고 다른 위반을 새로 넣어도 통과한다. how-alike의 조각 질문("~는?")은
 * 그 문제 묶음을 전환할 때(job C3) 다시 쓰고 caps를 낮춘다.
 * falseHits는 오탐 한 건씩의 등록이다: file+key+rule+text(문구 전체)가 모두 같을 때만 세지 않는다.
 * 문구를 한 글자라도 바꾸면 등록이 풀려 다시 센다. 쓰이지 않는 등록은 감소로 나온다. why에 오탐 근거를 적는다.
 * _play 문서가 하나도 없으면 play.json을 읽지 않으므로, 전부 삭제된 경우는 여기서 못 본다.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const RULES = Object.freeze(['ending', 'dot', 'arrow', 'metaphor', 'length']);
export const LIMIT = 45;
export const BLINDSPOTS = '미확인: 화면 도달/JS 조립/변수 치환/저장된 옛 문구/JSON 밖 콘텐츠/사전 밖 비유/의미적 완결성';
const own = (o, k) => Object.hasOwn(o, k);
const fail = (m) => { throw new Error(`copy-plain: ${m}`); };
const record = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const pointerPart = (s) => s.replaceAll('~', '~0').replaceAll('/', '~1');
const typeOf = (v) => v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v;
const identity = (file, key, rule) => JSON.stringify([file, key, rule]);

/** 점이 든 flat 키와 실제 중첩 키, /와 ~를 충돌 없이 구분한다(RFC 6901). */
export function leaves(value, key = '') {
  if (value !== null && typeof value === 'object' && Object.keys(value).length) {
    return Object.entries(value).flatMap(([k, v]) => leaves(v, `${key}/${pointerPart(k)}`));
  }
  return [{ key, value, type: typeOf(value) }];
}

export function readDocuments(root = ROOT) {
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
      const p = join(dir, entry.name);
      if (entry.isSymbolicLink()) fail(`심볼릭 링크는 범위를 확인할 수 없음: ${relative(root, p)}`);
      if (entry.isDirectory()) walk(p);
      else if (entry.name.endsWith('.json')) files.push(p);
    }
  };
  walk(join(root, 'content/ko'));
  files.push(join(root, 'i18n/ko.json'));
  if (files.length < 2) fail('콘텐츠 JSON이 없음');
  return files.map((file) => {
    const name = relative(root, file).split(sep).join('/');
    try { return { file: name, value: JSON.parse(readFileSync(file, 'utf8')) }; }
    catch { fail(`${name}: JSON 읽기/구조 해석 실패`); }
  });
}

export function loadBaseline() {
  return JSON.parse(readFileSync(join(ROOT, 'tools/copy-plain.baseline.json'), 'utf8'));
}

export function loadLocks() {
  const read = (name) => JSON.parse(readFileSync(join(ROOT, `tools/measure/fixtures/0451-copy-plain-${name}.json`), 'utf8'));
  return { required: read('required'), ceilings: read('ceilings') };
}

const scopeIdentity = (s) => JSON.stringify([s.file, s.keyPrefix, s.exact === true]);

/** 기준선과 별개인 잠금. 누락·손상은 검사 불가, 유효한 잠금 위반은 FAIL이다. */
export function lockErrors(baseline, locks) {
  const { required, ceilings } = locks ?? {};
  if (!record(required) || required.version !== 1 || !Array.isArray(required.files) || !required.files.length
      || !Array.isArray(required.strict) || !required.strict.length
      || !record(ceilings) || ceilings.version !== 1 || !Array.isArray(ceilings.violations)) fail('독립 잠금 형식 오류');
  const files = new Set(required.files);
  if (files.size !== required.files.length || required.files.some((file) => typeof file !== 'string'
      || !/^(?:content\/ko\/.+\.json|i18n\/ko\.json)$/.test(file) || file.includes('..'))) fail('필수 파일 잠금 오류');
  const scopes = new Set();
  for (const scope of required.strict) {
    if (!record(scope) || !files.has(scope.file) || typeof scope.keyPrefix !== 'string'
        || (scope.keyPrefix !== '' && !scope.keyPrefix.startsWith('/'))
        || (scope.exact !== undefined && typeof scope.exact !== 'boolean')
        || scopes.has(scopeIdentity(scope))) fail('필수 strict 잠금 오류');
    scopes.add(scopeIdentity(scope));
  }
  const caps = new Map();
  for (const row of ceilings.violations) {
    if (!record(row) || !files.has(row.file) || typeof row.key !== 'string'
        || (row.key !== '' && !row.key.startsWith('/')) || !RULES.includes(row.rule)
        || !Number.isSafeInteger(row.count) || row.count < 1
        || caps.has(identity(row.file, row.key, row.rule))) fail('허용 상한 잠금 오류');
    caps.set(identity(row.file, row.key, row.rule), row.count);
  }
  const errors = [];
  const actual = new Set(baseline.strict.map(scopeIdentity));
  for (const scope of required.strict) if (!actual.has(scopeIdentity(scope))) {
    errors.push({ ...scope, error: '필수 strict 누락' });
  }
  for (const file of required.files) if (!own(baseline.files, file)) {
    errors.push({ file, error: '필수 대상 파일 누락' });
  }
  for (const row of baseline.violations) {
    const cap = caps.get(identity(row.file, row.key, row.rule)) ?? 0;
    if (row.count > cap) errors.push({ ...row, cap, error: '허용 횟수 잠금 상한 초과' });
  }
  return errors;
}

export function validateBaseline(b) {
  if (!record(b) || b.version !== 1 || !record(b.classes) || !record(b.files)
      || !Array.isArray(b.lexicon) || !b.lexicon.length || !Array.isArray(b.strict)
      || !Array.isArray(b.violations) || !Object.keys(b.files).length) fail('기준선 형식 오류');
  for (const [id, c] of Object.entries(b.classes)) {
    if (!record(c) || !['sentence', 'label', 'metadata'].includes(c.kind) || !c.why
        || !['string', 'number', 'boolean', 'null', 'object', 'array'].includes(c.type)
        || (c.kind !== 'metadata' && c.type !== 'string')) fail(`분류 정의 오류: ${id}`);
  }
  for (const [file, keys] of Object.entries(b.files)) {
    if (!/^(?:content\/ko\/.+\.json|i18n\/ko\.json)$/.test(file) || file.includes('..') || !record(keys)) fail(`파일 목록 오류: ${file}`);
    for (const [key, cls] of Object.entries(keys)) {
      if ((key !== '' && !key.startsWith('/')) || !own(b.classes, cls)) fail(`분류 목록 오류: ${file}#${key}`);
    }
  }
  const ids = new Set();
  for (const entry of b.lexicon) {
    if (!entry.id || ids.has(entry.id) || !entry.pattern || !entry.comment) fail('사전 ID/오탐 근거 오류');
    ids.add(entry.id);
    const re = new RegExp(entry.pattern, 'gu');
    if (re.test('')) fail(`빈 문자열에 적중하는 사전: ${entry.id}`);
  }
  const seen = new Set();
  for (const v of b.violations) {
    const id = identity(v.file, v.key, v.rule);
    if (!own(b.files, v.file) || !own(b.files[v.file], v.key) || !RULES.includes(v.rule)
        || !Number.isSafeInteger(v.count) || v.count < 1 || seen.has(id)) fail(`위반 기준선 오류: ${id}`);
    const kind = b.classes[b.files[v.file][v.key]].kind;
    if (kind === 'metadata' || (kind === 'label' && ['ending', 'length'].includes(v.rule))) fail(`면제 칸의 기준선: ${id}`);
    seen.add(id);
  }
  const scopes = new Set();
  for (const s of b.strict) {
    const id = JSON.stringify(s);
    if (!record(s) || !own(b.files, s.file) || typeof s.keyPrefix !== 'string'
        || (s.keyPrefix !== '' && !s.keyPrefix.startsWith('/'))
        || (s.exact !== undefined && typeof s.exact !== 'boolean') || scopes.has(id)) fail('strict 목록 오류');
    scopes.add(id);
  }
}

const segmenter = new Intl.Segmenter('ko', { granularity: 'sentence' });
export function sentences(text) {
  return text.normalize('NFC').split(/\r?\n/u)
    .flatMap((line) => [...segmenter.segment(line)].map((s) => s.segment.trim())).filter(Boolean);
}

/** 어미 뒤의 문장부호/닫는 인용부호만 정규화. 임의 괄호 설명/HTML은 숨기지 않는다. */
export function complete(sentence) {
  const tail = sentence.replace(/[.!?…。！？\s”’"'」』)\]]+$/gu, '');
  return /[가-힣](?:요|니다|니까)$/u.test(tail);
}

export function inspect(text, kind, lexicon) {
  const normalized = text.normalize('NFC');
  const result = [];
  const add = (rule, matches) => { if (matches.length) result.push({ rule, count: matches.length, matches }); };
  const parts = sentences(normalized);
  if (kind === 'sentence') {
    add('ending', parts.length ? parts.filter((p) => !complete(p)) : ['(빈 문장)']);
    add('length', parts.filter((p) => [...p].length > LIMIT));
  }
  add('dot', [...normalized.matchAll(/·/gu)].map((m) => ({ at: m.index, text: m[0] })));
  // 유니코드 화살표 블록 + 기호 화살표/이모지 + ASCII ->, =>, <-, <->.
  add('arrow', [...normalized.matchAll(/<[-=]+>|[-=]+>|<[-=]+|[\u2190-\u21ff\u27f0-\u27ff\u2900-\u297f\u2794-\u27be\u2b00-\u2b11\u2b30-\u2b4c\u2b60-\u2bff\u{1f800}-\u{1f8ff}]/gu)]
    .map((m) => ({ at: m.index, text: m[0] })));
  add('metaphor', lexicon.flatMap((entry) => [...normalized.matchAll(new RegExp(entry.pattern, 'gu'))]
    .map((m) => ({ id: entry.id, at: m.index, text: m[0] }))));
  return result.sort((a, b) => RULES.indexOf(a.rule) - RULES.indexOf(b.rule));
}

/** Exceptions recorded one by one: the same file, key, rule and whole text, nothing wider. */
export function excused(exceptions, file, key, rule, text) {
  return (exceptions ?? []).some((e) => e.file === file && e.key === key && e.rule === rule && e.text === text);
}

export function audit(documents, baseline, locks = loadLocks()) {
  validateBaseline(baseline);
  const errors = lockErrors(baseline, locks);
  const result = auditDocuments(documents, baseline);
  result.errors.unshift(...errors);
  result.ok = result.ok && errors.length === 0;
  return result;
}

const PLAY_PREFIX = 'content/ko/_play/';
const PLAY_META = { game: 'string', next: 'number', n: 'number' };

const falseHitId = (h) => JSON.stringify([h.file, h.key, h.rule, h.text]);

export function loadPlay() {
  return JSON.parse(readFileSync(join(ROOT, 'tools/copy-plain.play.json'), 'utf8'));
}

export function validatePlay(p) {
  if (!record(p) || !record(p.files) || !Object.keys(p.files).length || !Array.isArray(p.caps)) fail('놀이 목록 형식 오류');
  for (const [file, fields] of Object.entries(p.files)) {
    if (!file.startsWith(PLAY_PREFIX) || !file.endsWith('.json') || file.includes('..') || !record(fields)
        || !Object.keys(fields).length) fail(`놀이 파일 목록 오류: ${file}`);
    for (const [name, kind] of Object.entries(fields)) {
      if (!/^[^/]+\/[^/]+$/.test(name) || !['sentence', 'label'].includes(kind)) fail(`놀이 분류 오류: ${file}#${name}`);
    }
  }
  const ids = new Set();
  for (const c of p.caps) {
    const kind = p.files[c?.file]?.[`${c?.bucket}/${c?.field}`];
    const id = JSON.stringify([c?.file, c?.bucket, c?.field, c?.rule]);
    if (!kind || !RULES.includes(c.rule) || !Number.isSafeInteger(c.count) || c.count < 1 || ids.has(id)
        || (kind === 'label' && ['ending', 'length'].includes(c.rule))) fail(`놀이 상한 오류: ${id}`);
    ids.add(id);
  }
  if (p.falseHits !== undefined && !Array.isArray(p.falseHits)) fail('놀이 오탐 목록 형식 오류');
  const hits = new Set();
  for (const h of p.falseHits ?? []) {
    const id = falseHitId(h ?? {});
    if (!own(p.files, h?.file) || typeof h.key !== 'string' || !h.key.startsWith('/') || !RULES.includes(h.rule)
        || typeof h.text !== 'string' || !h.text || typeof h.why !== 'string' || !h.why.trim() || hits.has(id)) fail(`놀이 오탐 등록 오류: ${id}`);
    hits.add(id);
  }
  return p;
}

/** JSON Pointer 한 잎의 bucket/field. 배열 번호는 뺀다. 모르는 모양은 error로 돌려준다. */
function playCell(fields, row) {
  const meta = (field, bucket) => row.type === PLAY_META[field]
    ? { kind: 'metadata', bucket, field }
    : { error: `분류 타입 변경: ${PLAY_META[field]} → ${row.type}` };
  if (row.key === '/game') return meta('game', '');
  // 빈 buckets({}): 화면 문구만 있는 묶음. 표시 문자열이 없다.
  if (row.key === '/buckets' && row.type === 'object') return { kind: 'metadata', bucket: '', field: 'buckets' };
  // 화면 문구 /ui/{label|sentence}/{key}. 목록에는 ui/label, ui/sentence로 올린다.
  const ui = /^\/ui\/([^/]+)\/[^/]+$/.exec(row.key);
  if (ui) {
    const name = `ui/${ui[1]}`;
    if (!own(fields, name)) return { error: '미분류 field' };
    if (row.type !== 'string') return { error: '분류 타입 변경' };
    return { kind: fields[name], bucket: 'ui', field: ui[1] };
  }
  const m = /^\/buckets\/([^/]+)\/(?:next|items\/\d+\/([^/]+)(\/\d+)?)$/.exec(row.key);
  if (!m) return { error: '미분류 키' };
  const [, bucket, field = 'next', index] = m;
  if (!Object.keys(fields).some((name) => name.startsWith(`${bucket}/`))) return { error: '미분류 bucket' };
  if (field === 'next' || field === 'n') {
    return index === undefined ? meta(field, bucket) : { error: '미분류 키' };
  }
  const kind = fields[`${bucket}/${field}`];
  if (!own(fields, `${bucket}/${field}`)) return { error: '미분류 field' };
  // options만 배열이다. 다른 field가 배열이 되거나 options가 문자열이 되면 타입 변경이다.
  if (row.type !== 'string' || (field === 'options') !== (index !== undefined)) return { error: '분류 타입 변경' };
  return { kind, bucket, field };
}

/** 합성 단위 시험용 문구 판정. CLI/제품 검사는 독립 잠금을 포함한 audit만 사용한다. */
export function auditDocuments(documents, baseline, playMap) {
  validateBaseline(baseline);
  const play = documents.some((d) => d.file.startsWith(PLAY_PREFIX)) ? validatePlay(playMap ?? loadPlay()) : null;
  const errors = [];
  const findings = [];
  const exemptions = [];
  const seenFiles = new Set();
  const strictMatches = baseline.strict.map(() => 0);
  const falseHits = new Set((play?.falseHits ?? []).map(falseHitId));
  const usedFalseHits = new Set();
  const counts = { files: documents.length, leaves: 0, classified: 0, sentence: 0, label: 0, metadata: 0 };
  for (const { file, value } of documents) {
    if (seenFiles.has(file)) fail(`중복 입력 파일: ${file}`);
    seenFiles.add(file);
    if (file.startsWith(PLAY_PREFIX)) {
      const fields = play.files[file];
      if (!fields) errors.push({ file, error: '미분류 파일' });
      for (const row of leaves(value)) {
        counts.leaves++;
        if (!fields) continue;
        const cell = playCell(fields, row);
        if (cell.error) { errors.push({ file, key: row.key, error: cell.error }); continue; }
        counts.classified++;
        counts[cell.kind]++;
        const { kind, bucket, field } = cell;
        if (kind !== 'sentence') exemptions.push({ file, key: row.key, class: `play-${kind}`, why: 'copy-plain.play.json' });
        if (row.type !== 'string') continue;
        for (const hit of inspect(row.value, kind === 'sentence' ? 'sentence' : 'label', baseline.lexicon)) {
          const id = falseHitId({ file, key: row.key, rule: hit.rule, text: row.value });
          if (falseHits.has(id)) { usedFalseHits.add(id); continue; }
          findings.push({ file, key: row.key, text: row.value, strict: false, bucket, field, ...hit });
        }
      }
      continue;
    }
    if (!own(baseline.files, file)) errors.push({ file, error: '미분류 파일' });
    for (const row of leaves(value)) {
      counts.leaves++;
      const id = baseline.files[file]?.[row.key];
      if (!own(baseline.files, file) || !own(baseline.files[file], row.key)) {
        errors.push({ file, key: row.key, error: '미분류 키' });
        continue;
      }
      const cls = baseline.classes[id];
      if (row.type !== cls.type) {
        errors.push({ file, key: row.key, error: `분류 타입 변경: ${cls.type} → ${row.type}` });
        continue;
      }
      counts.classified++;
      counts[cls.kind]++;
      if (cls.kind !== 'sentence') exemptions.push({ file, key: row.key, class: id, why: cls.why });
      if (cls.kind === 'metadata') continue;
      const strict = baseline.strict.reduce((yes, scope, i) => {
        if (scope.file === file && (scope.exact ? row.key === scope.keyPrefix : row.key.startsWith(scope.keyPrefix))) { strictMatches[i]++; return true; }
        return yes;
      }, false);
      for (const hit of inspect(row.value, cls.kind, baseline.lexicon)) {
        if (!excused(baseline.exceptions, file, row.key, hit.rule, row.value)) findings.push({ file, key: row.key, text: row.value, strict, ...hit });
      }
    }
  }
  for (const file of Object.keys(baseline.files)) if (!seenFiles.has(file)) errors.push({ file, error: '기준선 파일 누락' });
  strictMatches.forEach((n, i) => { if (!n) errors.push({ ...baseline.strict[i], error: 'strict 표시 문자열 매치 0' }); });
  const allowed = new Map(baseline.violations.map((v) => [identity(v.file, v.key, v.rule), v.count]));
  const current = new Map(findings.map((v) => [identity(v.file, v.key, v.rule), v.count]));
  const regressions = findings.filter((v) => v.bucket === undefined
    && v.count > (v.strict ? 0 : allowed.get(identity(v.file, v.key, v.rule)) ?? 0));
  const reductions = baseline.violations.filter((v) => (current.get(identity(v.file, v.key, v.rule)) ?? 0) < v.count);
  if (play) {
    for (const file of Object.keys(play.files)) if (!seenFiles.has(file)) errors.push({ file, error: '놀이 파일 누락' });
    const cellId = (v) => JSON.stringify([v.file, v.bucket, v.field, v.rule]);
    const sums = new Map();
    for (const v of findings.filter((f) => f.bucket !== undefined)) {
      const sum = sums.get(cellId(v))
        ?? { file: v.file, bucket: v.bucket, field: v.field, rule: v.rule, count: 0, matches: [] };
      sum.count += v.count;
      sum.matches.push({ key: v.key, text: v.text });
      sums.set(cellId(v), sum);
    }
    const caps = new Map(play.caps.map((c) => [cellId(c), c.count]));
    for (const [id, sum] of sums) {
      const cap = caps.get(id) ?? 0;
      if (sum.count > cap) regressions.push({ ...sum, cap });
    }
    for (const h of play.falseHits ?? []) if (!usedFalseHits.has(falseHitId(h))) reductions.push(h);
    for (const c of play.caps) if ((sums.get(cellId(c))?.count ?? 0) < c.count) reductions.push(c);
  }
  const totals = Object.fromEntries(RULES.map((r) => [r, findings.filter((v) => v.rule === r).reduce((n, v) => n + v.count, 0)]));
  const cells = Object.fromEntries(RULES.map((r) => [r, findings.filter((v) => v.rule === r).length]));
  return { ok: !errors.length && !regressions.length, counts, totals, cells, errors, regressions, reductions,
    strictMatches, findings, exemptions, blindspots: BLINDSPOTS };
}

export function main(args = process.argv.slice(2)) {
  try {
    if (args.some((a) => a !== '--json')) fail('허용 옵션: --json (기준선 자동 재생성 없음)');
    const result = audit(readDocuments(), loadBaseline());
    if (args.includes('--json')) console.log(JSON.stringify(result, null, 2));
    else {
      console.log(`파일 ${result.counts.files}; 분류 ${result.counts.classified}/${result.counts.leaves}; 문장 ${result.counts.sentence}; 라벨 ${result.counts.label}; 메타데이터 ${result.counts.metadata}`);
      for (const rule of RULES) console.log(`${rule}: ${result.totals[rule]}회 / ${result.cells[rule]}셀`);
      console.log(`strict ${result.strictMatches.length}범위; 증가 ${result.regressions.length}; 감소 ${result.reductions.length}; 분류/범위 오류 ${result.errors.length}`);
      console.log('면제 목록/사전 적중/위반 문구 원자료: --json stdout; 감소분은 검토 후 기준선을 낮춰야 재증가를 막습니다.');
      console.log(BLINDSPOTS);
      for (const e of result.errors) console.error(JSON.stringify(e));
      for (const e of result.regressions) console.error(JSON.stringify(e));
      console.log(result.ok ? 'PASS (기준선 대비 증가 없음)' : 'FAIL');
    }
    return result.ok ? 0 : 1;
  } catch (e) { console.error(e.message); return 2; }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main();
