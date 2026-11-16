#!/usr/bin/env node
/**
 * 0257 §6-b — ★★**상수 ⑨ 전수**: 「그 합이 닫는 **통들**에 대해, **통마다 갈래를 무는 단언**이 있는가」.
 *
 * ⚠️★**첫 판은 ⑨ 를 잰 자가 ⑨ 를 어겼다**(감독 `0257 §6-b`): 셸로 **파일 단위**로 훑어
 *   「같은 파일의 **다른 시험**이 갈래를 물면 통과」로 셌다 — 그게 **합(파일)으로 닫고 갈래(통)를 안 본 것**이다.
 *   ⇒ 이 자의 기준은 **통 집합**이다. ★**같은 파일인지도, 같은 시험인지도 기준이 아니다.**
 *
 * ── 술어 ──────────────────────────────────────────────────────────────
 *   **합 단언** = `assert.equal|strictEqual|deepEqual(<첫 인자에 최상위 `+` 가 있는 식>, …)`.
 *   **통** = 그 합의 **각 항**. 이름은 **꼬리 식별자**(`M.bucket.noBoard`→`noBoard` · `a.differs.length`→`differs`
 *           · `mine.size`→`mine` — `length`·`size` 는 **세는 말**이라 벗긴다).
 *   **갈래를 무는 단언** = 그 통 이름이 **이 파일의 다른 `assert` 호출 인자 안**에 나오는 것.
 *     ⛔선언·계산은 안 센다(`const present = …` 은 단언이 아니다) · ⛔합 단언 자신도 안 센다.
 *
 * ── 판정 셋 ──────────────────────────────────────────────────────────
 *   `통마다닫음` — 합이 닫는 통이 **전부** 다른 단언에 나온다.
 *   ★`합만닫음`  — **한 통이라도** 안 나온다(그 통 이름을 든다) ⇒ 상수 ⑨ 위반 후보.
 *   `못가름`     — 항에서 이름을 못 뽑았다(⛔0 으로 안 뭉갠다 · 사람이 읽을 자리).
 *
 * ⚠️★**이 자가 못 보는 것 · 잘못 셀 수 있는 것**은 `LIMITS` 에 있고 **출력에도 찍는다**
 *   (`일회성검증`은 헤더가 아니라 **출력**이 검문소다 — `check-inventory` `BLINDSPOT_PLACE`).
 *
 * ⚠️★**첫 판이 못 쓸 자였던 이유**(같은 함정을 다음 사람이 또 밟지 않게):
 *   정규식 리터럴과 문자열 이어붙이기를 **합**으로 셌다 — 안 물린 통으로 `RegExp`·`$`·`d`·`z`·`g` 가 떴다.
 *   ⇒ `stripComments`+`stripStrings`(`tools/strip-strings.mjs`)로 **주석·문자열·정규식을 먼저 지운다.**
 *   그리고 「다른 단언에 나온다」를 **앞 글자가 있어야 하는** 정규식으로 물어 줄머리 이름을 놓쳤다.
 *
 * 실행: node tools/measure/0257-sum-locks.mjs
 */
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { stripComments, stripStrings } from '../strip-strings.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const die = (msg) => { throw new Error(`0257-sum-locks: ${msg}`); };

/**
 * ★**이 자의 한계** — `일회성검증`이라 **출력에 찍는다**(`check-inventory` `BLINDSPOT_PLACE`).
 * 등재 문안과 stdout 이 **한 상수**에서 나온다(두 벌로 갈리면 한쪽이 썩는다).
 */
export const LIMITS = Object.freeze([
  '통 이름을 **꼬리 식별자**로만 본다 — `x.a + y.a` 처럼 꼬리가 같은 **다른 통**은 한 통으로 뭉친다.',
  '**정적 텍스트**만 본다 — `sum(parts)` 처럼 함수가 더한 뒤 단언하는 꼴, `assert.ok(a+b > 0)` 같은 느슨한 합은 **애초에 합으로 안 잡힌다**.',
  '「다른 단언에 나온다」는 **이름 일치까지**다 — 그 단언이 그 통을 **제대로** 무는지는 안 본다(사람이 읽을 자리).',
  '문자열은 **줄 단위**로 지운다 — 여러 줄에 걸친 템플릿 리터럴 안의 `+` 는 잘못 잡힐 수 있다.',
  '정규식 리터럴 판별은 **직전 글자 휴리스틱**이다(`stripStrings` 는 정규식을 안 지운다) — 나눗셈이 이어진 병적인 줄에서는 틀릴 수 있다.',
  '**항등식**(`a + (전체 - a)`)과 **기대값 산술**(`50 + 50*0/배율`)도 합 꼴이라 걸린다 — 통이 아니므로 `READ_OUT` 에 사유를 적고 뺀다.',
]);

/**
 * ★**읽어서 뺀 것** — 합 꼴로 걸렸지만 **통이 아닌** 자리. ⛔사유를 적고 센다(`0232`·`0212` 와 같은 규약).
 * ⚠️등재는 **근거를 확인**한다 — 실제로 걸려야 「뺐다」가 참이다(아니면 던진다).
 */
export const READ_OUT = Object.freeze([
  {
    file: 'tools/measure/0236-seat.test.mjs', expr: 'SEAT.filled + (SEAT.keys - SEAT.filled)',
    why: '★**항등식**이다 — `SEAT.filled + (SEAT.keys - SEAT.filled)` 는 두 통의 합이 아니라 **언제나 참인 산술**이다. 통이 없으니 ⑨ 대상이 아니다',
  },
  {
    file: 'engine/strength.test.js', expr: '50 + (50 * 0) / SCALE.withHour',
    why: '★**기대값 산술**이다 — `50 + (50 * 0) / SCALE.withHour` 는 손으로 다시 센 기대값이지 **통의 합이 아니다**',
  },
]);

/**
 * ★**ⓒ 이름만 안 맞는다** — 갈래를 무는 단언이 **실재하는데** 이 자의 이름 일치가 못 봤다.
 *   (루프 머리에서 통을 풀거나, 통의 내용을 **다른 이름의 지역 변수**로 받아 무는 꼴.)
 *   ⛔등재는 **그 줄을 적는다** — 「있다더라」로 남기면 다음 사람이 확인할 수 없다.
 */
export const BITTEN_ELSEWHERE = Object.freeze([
  /* ★★**줄번호를 버렸다**(2026-09-23 · `0295`) — 등재는 이제 **합 식(내용)** 으로 잡는다.
     ⚠️실물: `comp-reimport` 한 줄이 **135 → 142**(`0291` · `R0` 을 `--dry` 로) **→ 151**(`0293` ·
       `R1-0` 이 붙었다) **→ 152** 로 세 회차 연속 흔들렸고, 이번엔 `0238-seat` 둘이 **수입 한 줄** 때문에
       39 → 40 · 109 → 110 으로 밀려 **네 번째**로 울었다. ⛔셈법은 한 번도 안 바뀌었다 — **주소만** 움직였다.
     ⇒ 자리는 **주소가 아니라 그 자리가 하는 말**로 가리킨다. 식이 바뀌면 그때는 **진짜로** 울어야 한다.
     ⚠️**한계**: 한 파일에 **같은 합 식이 둘** 있으면 이 등재는 둘 다 가리킨다(지금은 없다 · `S12` 가 문다). */
  { file: 'tools/comp-reimport.test.mjs', expr: 'a + off + ret', bites: '`activePredictions` 근처',
    why: '`activePredictions`·`offCanonPredictions` 를 **합성 입력**으로 정본 둘에 대해 `deepEqual` — 어느 통으로 가는지를 물고, 은퇴는 세 술어가 배타·전수라 담길 데가 없다' },
  { file: 'tools/measure/0218-crosscheck.test.mjs', expr: 'r.outside.length + rows.filter((x) => !NOT_A_CHAPTER.includes(x.ch)).length', bites: '바로 다음 줄',
    why: '`for (const x of r.outside) assert.ok(NOT_A_CHAPTER.includes(x.ch))` — **루프 머리**에서 통을 풀어 내용을 문다' },
  { file: 'tools/measure/0218-report.test.mjs', expr: 'm.seen.size + m.unmet.length', bites: '세 줄 뒤',
    why: '`for (const k of m.seen.keys()) assert.ok(k in PACK)` — 닿은 통의 내용이 팩 키인지 문다(자가 키를 만들지 않았다)' },
  { file: 'tools/measure/0226-guard.test.mjs', expr: 's.split2Big.length + s.split2Small.length', bites: 'A9',
    why: '`ghosts`·`mine` 이라는 **다른 이름**으로 `split2Big`·`split2Small` 의 내용을 `deepEqual` 로 문다' },
  /* ★2026-11-16(웨이브 G 첫 판 · SEAL-TOP `6b70bda`·`0bed52c` 가 만든 합) — 둘 다 **읽고 ⓒ 로 판정**했다.
     통 이름 일치(`tied`·`low`·`tie`)로는 안 보이지만 **두 통 모두 판 단위 정의 재계산에 물려 있다**(합만 닫는 게 아니다). */
  { file: 'engine/lastCard.test.js', expr: 'tied + low', bites: '바로 위 `assert.deepEqual(b.lastCard, want, …)` + L1 의 `.code` 단언(`low`·`tie`)',
    why: '`tied`·`low` 는 `want.code`(= `byDefinition` — 엔진과 독립 재계산)로만 세어지고, **같은 루프 위 줄이 판마다 엔진 `b.lastCard`(code 포함) = `want` 를 `deepEqual`** 로 문다 — 한 판이 tie↔low 로 뒤바뀌면 그 판에서 먼저 운다 · 손 사례는 L1 이 `low`·`tie` 를 따로 못 박는다' },
  { file: 'tools/board-fairness.test.mjs', expr: 'row.shown + row.tie + row.low', bites: '바로 다음 줄 `row.mismatch === 0` (+ `ownerBySlot` 합 = `row.shown`)',
    why: '`row.tie`·`row.low` 는 정의 재계산 `full.code` 로 세어지고, `mismatch` 가 **판마다 엔진 `eng.code !== full.code`**(owner·shown 포함)를 센다 — 그 수를 다음 줄이 0 으로 문다 · ⚠️통별 절대수는 안 박는다(분포 값이 아니라 정의 일치를 잠근다)' },
]);

/**
 * ★**ⓑ 합이 통을 결정한다** — 같은 시험이 **다른 통을 못 박아서**(`deepEqual([])`·정확한 수)
 *   남은 통이 산술로 정해진다 ⇒ 뒤바뀔 여지가 없다. ★⑨ 가 걱정하는 병이 아니다.
 *   ⚠️단 못 박은 쪽이 느슨해지면(`> 0` 따위로 바뀌면) **이 면제는 그날 거짓이 된다** — 사유에 그 줄을 적는다.
 */
export const DETERMINED_BY_SUM = Object.freeze([
  /* ★2026-10-26(판정 `0366 §21` F2) — VN3b ⓙ 의 칸 합. NA 를 목록 단언(deepEqual · 상수에서 다시 세움)으로 못 박았다. */
  { file: 'web/v2BirthNote.test.js', expr: 'cells + na.length', pinned: '`na` = vi×음력 목록(deepEqual)',
    why: 'NA 가 목록으로 못 박혀 cells = 면×폭×경우 − na 로 정해진다 · 목록 단언이 느슨해지면 이 면제는 그날 거짓' },
  { file: 'tools/measure/0244-denominator.test.mjs', expr: 'ov.single + ov.multi + ov.none', pinned: '`ov.none === 0` · `ov.multi > 0`',
    why: '`none` 이 0 으로 못 박혀 `single = cells − multi` 로 정해진다' },
  { file: 'tools/measure/0250-first-bucket-bands.test.mjs', expr: 'M.btoa.bNoHour + M.btoa.bHour', pinned: '`bNoHour` 갈래 셋',
    why: '`bNoHour` 쪽이 세 단언으로 물려 `bHour = pairs − bNoHour` 로 정해진다' },
  { file: 'tools/measure/0226-pack.test.mjs', expr: 'liveMeaningKeys().length + removed.length', pinned: '`removed` = `deadMeaningKeys()`',
    why: '뺀 집합이 **집합으로** 못 박혀 `liveMeaningKeys = shape − removed` 로 정해진다' },
  { file: 'tools/release-gate.test.mjs', expr: 'a.reachable + a.unreachable', pinned: '`unreachable === 1` · 그 키 목록',
    why: '못 닿는 쪽이 수와 이름으로 못 박혀 `reachable` 이 정해진다' },
  { file: 'tools/release-gate.test.mjs', expr: 'o.blocking + o.notBlocking', pinned: '칸 이름 전수',
    why: '`blocking` 이 다른 단언에 물리고 칸 이름이 전수 확인되어 `notBlocking` 이 정해진다' },
  { file: 'tools/request-probe.test.mjs', expr: 'c.discriminated + c.undecided.length', pinned: '`trulyUndecided`·`outside` 목록 · 3분할',
    why: '`undecided` 를 이룬 둘이 **목록으로** 못 박히고 3분할 합까지 따로 닫는다' },
]);

/**
 * ★**ⓐ 진짜 ⑨ 위반 — 아직 안 고쳤다.** ⛔면제가 아니다. **빨간 채로 세는 자리**다.
 *   이번 회차는 배선이 본 일이라 **이 회차가 실제로 손대는 둘만** 고쳤다(`0252`·`0253`).
 *   ⚠️여기 있는 것은 「합은 맞는데 통이 뒤바뀌어도 초록」인 자리다 — 다음 회차가 이 목록에서 꺼내 간다.
 */
export const OPEN = Object.freeze([
  { file: 'tools/measure/0220-copy.test.mjs', expr: 'm.seen.size + m.unmet.length', buckets: 'seen' },
  { file: 'tools/measure/0224-tarot.test.mjs', expr: 'r.met.length + r.structural.length + r.sampleOnly.length', buckets: 'sampleOnly' },
  { file: 'tools/measure/0224-tarot.test.mjs', expr: 'g1.length + g2.length + g3.length', buckets: 'g1 · g2' },
  { file: 'tools/measure/0226-guard.test.mjs', expr: 's.bWithNote.length + s.bNoNote.length', buckets: 'bWithNote · bNoNote' },
  { file: 'tools/measure/0226-pack.test.mjs', expr: 'Object.keys(report).length + core.length + display.length', buckets: 'report' },
  { file: 'tools/measure/0238-seat.test.mjs', expr: 'r.today.length + r.layer.length', buckets: 'today · layer' },
  { file: 'tools/measure/0238-seat.test.mjs', expr: 'v.known.length + v.fresh.length', buckets: 'known · fresh' },
  { file: 'tools/measure/0240-seat.test.mjs', expr: 'v.known.length + v.fresh.length', buckets: 'known' },
  { file: 'tools/measure/0242-wiring.test.mjs', expr: 'c.keys + c.free', buckets: 'free' },
  { file: 'tools/measure/0246-tarot-identity.test.mjs', expr: 'aCoreKeys().length + CONFIRMED_C.length', buckets: 'CONFIRMED_C' },
  { file: 'tools/measure/0255-budget-units.test.mjs', expr: 'M.u.stepSeat + M.u.reportSeat + M.u.seatTarot', buckets: 'stepSeat · reportSeat' },
  { file: 'tools/mitigation-audit.test.mjs', expr: 'a.differs.length + a.expiryCandidates.length + a.retired.length + a.unmeasurable.length', buckets: 'expiryCandidates' },
  { file: 'tools/request-probe.test.mjs', expr: 'all.checked + all.grandfathered', buckets: 'checked' },
]);

/** 고친 자리 — ⛔「고쳤다」는 **뮤테이션으로** 운 것만 적는다(`_workspace/0257/sum-locks.md` 에 실측). */
export const FIXED = Object.freeze([
  { file: 'tools/measure/0252-natal-attract.test.mjs', expr: 'M.present + M.nullish', buckets: 'present · nullish',
    how: '축별 분포 합 = `present` — `dist` 는 `checkShape` 참인 판에서만 차므로 null 이 새면 어긋난다',
    note: '★앞 회차 전수가 「T2·T3 가 문다」로 적은 자리다 — **그 판정이 틀렸다**(둘은 다른 축)' },
  { file: 'tools/measure/0253-comp-binding.test.mjs', expr: 'M.stepPresent.length + M.stepMissing.length', buckets: 'stepPresent · stepMissing',
    how: '`stepMissing` 은 **이름으로**(`deepEqual([])`) · `stepPresent` 는 **수로**(45) 각각 닫는다',
    note: '같은 병이 `CB3` 에서 795 셀을 숨겼다(상수 ⑨ 가 선 근거)' },
]);

/** 훑는 자리 — 잠금 파일 전수(⛔`node_modules` 밖). */
export function lockFiles() {
  const out = [];
  const walk = (rel) => {
    for (const f of readdirSync(join(ROOT, rel), { withFileTypes: true })) {
      if (f.name === 'node_modules' || f.name.startsWith('.')) continue;
      const r = `${rel}/${f.name}`;
      if (f.isDirectory()) walk(r);
      else if (/\.test\.(mjs|js)$/.test(f.name)) out.push(r);
    }
  };
  for (const d of ['tools', 'engine', 'web']) walk(d);
  return out.sort();
}

/**
 * 정규식 리터럴 지우기 — ⚠️`stripStrings` 는 **정규식을 안 지운다**(그 헤더에 적혀 있다).
 * 첫 판이 `/:\d+$/.test(x)` 를 **합**으로 셌다 — `\d+` 의 `+` 를 더하기로 읽은 것이다.
 * 직전 글자가 식별자·`)`·`]` 면 나눗셈으로 본다(`stripComments` 의 `isRegexStart` 와 같은 휴리스틱).
 */
export const stripRegex = (line) => line.replace(
  /(^|[^\w$)\]])\/(?![/*])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n])+\/[a-z]*/g,
  (_m, pre) => `${pre}/RE/`,
);

/** 주석·문자열·정규식을 지운 소스. ⛔**줄 수는 보존**한다(자리를 줄 번호로 든다). */
export function codeOnly(src, label = '<src>') {
  return stripComments(src, label).split('\n').map((l) => stripRegex(stripStrings(l))).join('\n');
}

/** `(` 뒤 여는 괄호 위치에서 짝이 맞는 `)` **다음** 인덱스. */
function endOfCall(s, open) {
  let depth = 0;
  for (let i = open; i < s.length; i += 1) {
    if ('([{'.includes(s[i])) depth += 1;
    else if (')]}'.includes(s[i])) { depth -= 1; if (!depth) return i + 1; }
  }
  return -1;
}

/** 최상위 구분자로 자른다(괄호 안은 안 자른다). */
function splitTop(s, sep) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const c of s) {
    if ('([{'.includes(c)) depth += 1;
    if (')]}'.includes(c)) depth -= 1;
    if (c === sep && depth === 0) { out.push(cur); cur = ''; continue; }
    cur += c;
  }
  out.push(cur);
  return out;
}

/** 이 파일의 모든 `assert.*(…)` 호출 — 인자 텍스트와 줄 번호. */
export function assertCalls(code) {
  const out = [];
  const re = /\bassert(?:\.\w+)?\s*\(/g;
  for (let m = re.exec(code); m; m = re.exec(code)) {
    const open = m.index + m[0].length - 1;
    const end = endOfCall(code, open);
    if (end < 0) continue;
    out.push({
      method: m[0].replace(/\s*\($/, ''),
      args: code.slice(open + 1, end - 1),
      at: code.slice(0, m.index).split('\n').length,
      start: m.index,
      end,
    });
  }
  return out;
}

/** 한 항에서 **통 이름**을 뽑는다. 숫자 리터럴·이름 없는 항은 `null`. */
export function bucketOf(term) {
  const t = String(term).trim();
  if (!t || /^[\d.]+$/.test(t)) return null;
  const ids = t.match(/[A-Za-z_$][\w$]*/g);
  if (!ids) return null;
  const path = [];
  for (const id of ids) { if (id !== 'length' && id !== 'size') path.push(id); }
  return path.length ? path[path.length - 1] : null;
}

const SUM_METHODS = new Set(['assert.equal', 'assert.strictEqual', 'assert.deepEqual']);

/**
 * ★★**등재는 주소가 아니라 「그 자리가 하는 말」로 짝짓는다**(2026-09-23 · `0295`).
 *   ⚠️줄번호로 짝지으면 **위에 한 줄만 끼어도** 등재가 허공을 가리킨다 — 네 회차 연속 그랬다
 *   (`BITTEN_ELSEWHERE` 머리에 실물). 합 식은 **셈법이 바뀔 때만** 바뀐다 ⇒ 그때는 울어야 맞다.
 */
export const same = (entry, row) => row.file === entry.file && row.expr === entry.expr;

/** 등재 자리를 사람이 읽게 — ⛔줄번호를 쓰지 않는다(그게 썩는 쪽이다). */
export const where = (entry) => `${entry.file} 「${entry.expr}」`;

/** 한 잠금 파일의 판정. 합 단언이 없으면 `null`. */
export function auditFile(rel, src = readFileSync(join(ROOT, rel), 'utf8')) {
  const code = codeOnly(src, rel);
  const calls = assertCalls(code);
  const rows = [];
  for (const c of calls) {
    if (!SUM_METHODS.has(c.method)) continue;
    const first = splitTop(c.args, ',')[0] || '';
    const terms = splitTop(first, '+');
    if (terms.length < 2) continue;                       /* 합이 아니다 */
    const expr = first.trim().replace(/\s+/g, ' ');
    const names = terms.map(bucketOf);
    const buckets = [...new Set(names.filter(Boolean))];
    /* ★항이 **전부** 이름 없음 = 합이 아니다(`'a' + 'b'` · `1 + 2`) ⇒ 세지 않는다.
     *   ⛔「못가름」으로 흘리면 사람이 읽을 자리가 소음에 묻힌다. */
    if (!buckets.length) continue;
    if (names.some((n) => n === null)) {
      rows.push({ at: c.at, expr, buckets, missing: [], verdict: '못가름' });
      continue;
    }
    /* ★갈래는 **다른 단언 안**에서만 찾는다 — 선언·계산은 안 센다. */
    const others = calls.filter((o) => o.start !== c.start).map((o) => o.args).join('\n');
    const missing = buckets.filter((b) => !new RegExp(`(?<![\\w$])${b}(?![\\w$])`).test(others));
    rows.push({ at: c.at, expr, buckets, missing, verdict: missing.length ? '합만닫음' : '통마다닫음' });
  }
  return rows.length ? { file: rel, rows } : null;
}

export function measure() {
  const files = lockFiles();
  const audited = files.map((f) => auditFile(f)).filter(Boolean);
  const all = audited.flatMap((a) => a.rows.map((r) => ({ ...r, file: a.file })));
  if (!all.length) die('합 단언을 하나도 못 찾았다 — 자가 죽었다(잣대를 의심해라)');
  /* ⛔등재는 **근거를 확인**한다 — 실제로 걸려야 「뺐다」가 참이다. */
  for (const e of READ_OUT) {
    if (!all.some((r) => same(e, r))) {
      die(`READ_OUT 등재가 허공을 가리킨다: ${where(e)} — 이미 고쳐졌으면 등재를 지워라`);
    }
  }
  const at = (list) => (r) => list.some((e) => same(e, r));
  const isReadOut = at(READ_OUT);
  const rows = all.filter((r) => !isReadOut(r));
  const by = (v) => rows.filter((r) => r.verdict === v);
  const sumOnly = by('합만닫음');
  /* ⛔처분 등재도 **근거를 확인**한다 — 걸리지 않는 자리를 등재하면 던진다(사본이 썩는다). */
  for (const [name, list] of [['BITTEN_ELSEWHERE', BITTEN_ELSEWHERE], ['DETERMINED_BY_SUM', DETERMINED_BY_SUM], ['OPEN', OPEN]]) {
    for (const e of list) {
      if (!sumOnly.some((r) => same(e, r))) {
        die(`${name} 등재가 허공을 가리킨다: ${where(e)} — 고쳐졌으면 등재를 지워라`);
      }
    }
  }
  for (const e of FIXED) {
    if (sumOnly.some((r) => same(e, r))) {
      die(`FIXED 에 적은 자리가 아직 「합만 닫음」이다: ${where(e)} — 고친 게 아니다`);
    }
  }
  const named = [...BITTEN_ELSEWHERE, ...DETERMINED_BY_SUM, ...OPEN];
  const unfiled = sumOnly.filter((r) => !at(named)(r));
  return {
    lockFiles: files.length,
    sumFiles: audited.length,
    sums: rows.length,
    readOut: all.filter(isReadOut),
    closed: by('통마다닫음').length,
    sumOnly,
    bitten: sumOnly.filter(at(BITTEN_ELSEWHERE)),
    determined: sumOnly.filter(at(DETERMINED_BY_SUM)),
    open: sumOnly.filter(at(OPEN)),
    unfiled,                                   /* ★처분을 안 적은 자리 — 0 이 아니면 아직 안 끝났다 */
    fixed: FIXED,
    unknown: by('못가름'),
  };
}

export function report(m = measure()) {
  const L = ['# 상수 ⑨ 전수 — 합이 닫는 **통마다** 갈래를 무는가 (생성물 · `0257 §6-b`)', ''];
  L.push('> ⛔첫 판은 **파일 단위**로 세어 ⑨ 를 어겼다 — 「같은 파일의 다른 시험이 물면 통과」.', '');
  L.push('> ★이 자의 기준은 **통 집합**이다. 같은 파일인지도, 같은 시험인지도 기준이 아니다.', '');
  L.push('## 던질 것 (`0257 §6-b`)', '');
  L.push('| 축 | 수 |', '|---|---|');
  L.push(`| 훑은 잠금 파일 | **${m.lockFiles}** |`);
  L.push(`| 합 단언을 든 파일 · 합 단언 | **${m.sumFiles}** · **${m.sums}** |`);
  L.push(`| ★**통마다 닫는 것** | **${m.closed}** |`);
  L.push(`| ★**합만 닫는 것** | **${m.sumOnly.length}** |`);
  L.push(`| — 그중 ⓒ 이름만 안 맞음(갈래 단언이 **실재**) | ${m.bitten.length} |`);
  L.push(`| — 그중 ⓑ 합이 통을 **결정**(다른 통이 못 박힘) | ${m.determined.length} |`);
  L.push(`| — 그중 ★**ⓐ 진짜 위반 · 등재(안 고침)** | **${m.open.length}** |`);
  L.push(`| ★**고친 수** | **${m.fixed.length}** |`);
  L.push(`| 못 가름(사람이 읽을 자리) | ${m.unknown.length} |`);
  L.push(`| 읽어서 뺀 것(통이 아님) | ${m.readOut.length} |`);
  L.push(`| ⚠️**처분을 안 적은 자리** | ${m.unfiled.length} |`, '');

  L.push('## ★ⓐ 진짜 위반 — **빨간 채로 등재한다**(⛔면제가 아니다)', '');
  L.push('| 자리 | 합 식 | ⛔안 물린 통 |', '|---|---|---|');
  for (const r of m.open) L.push(`| \`${r.file}:${r.at}\` | \`${r.expr.slice(0, 56)}\` | **${r.missing.join(' · ')}** |`);
  L.push('');
  L.push('## ★고친 것 — ⛔「울었다」를 뮤테이션으로 본 것만 적는다', '');
  L.push('| 자리 | 통 | 어떻게 닫았나 | 비고 |', '|---|---|---|---|');
  for (const f of m.fixed) L.push(`| ${where(f)} | ${f.buckets} | ${f.how} | ${f.note} |`);
  L.push('');
  L.push('## ⓒ 이름만 안 맞는다 — 갈래를 무는 줄을 적는다', '');
  L.push('| 자리 | 무는 줄 | 무엇으로 무나 |', '|---|---|---|');
  for (const e of BITTEN_ELSEWHERE) L.push(`| ${where(e)} | ${e.bites} | ${e.why} |`);
  L.push('');
  L.push('## ⓑ 합이 통을 결정한다 — ⚠️못 박은 쪽이 느슨해지면 **이 면제는 그날 거짓이 된다**', '');
  L.push('| 자리 | 못 박은 줄 | 왜 뒤바뀔 수 없나 |', '|---|---|---|');
  for (const e of DETERMINED_BY_SUM) L.push(`| ${where(e)} | ${e.pinned} | ${e.why} |`);
  L.push('');
  if (m.unknown.length) {
    L.push('## ⚠️못 가른 자리', '', '| 자리 | 합 식 |', '|---|---|');
    for (const r of m.unknown) L.push(`| \`${r.file}:${r.at}\` | \`${r.expr.slice(0, 64)}\` |`);
    L.push('');
  }
  L.push('## 읽어서 뺀 것 — 통이 아니다', '', '| 자리 | 사유 |', '|---|---|');
  for (const e of READ_OUT) L.push(`| ${where(e)} | ${e.why} |`);
  L.push('');
  L.push('### ⚠️★이 자의 한계 — 한 줄로', '');
  L.push('> ★**「합만 닫는 것이 없다」가 아니라 「이 잣대로 본 통은 이렇다」**이다 — '
    + '통 이름을 **꼬리 식별자**로만 보고, **정적 텍스트**만 읽으며, 「다른 단언에 나온다」는 **이름 일치까지**다.', '');
  for (const l of LIMITS) L.push(`- ${l}`);
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const m = measure();
  const say = (k, v) => console.log(`${String(k).padEnd(28)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0257'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0257/sum-locks.md'), `${report(m)}\n`, 'utf8');
  console.log('');
  say('잠금 파일 · 합 단언 파일', `${m.lockFiles} · ${m.sumFiles}`);
  say('합 단언', m.sums);
  say('★통마다 닫음', m.closed);
  say('★합만 닫음', m.sumOnly.length);
  for (const r of m.sumOnly) console.log(`     ⛔ ${r.file}:${r.at}  안 물린 통 ${r.missing.join(' · ')}   ${r.expr.slice(0, 48)}`);
  say('못 가름', m.unknown.length);
  for (const r of m.unknown) console.log(`     ⚠️ ${r.file}:${r.at}  ${r.expr.slice(0, 48)}`);
  console.log('');
  console.log('⚠️이 자의 한계(일회성검증이라 출력에 찍는다):');
  for (const l of LIMITS) console.log(`  · ${l.replace(/\*\*/g, '')}`);
  console.log('');
  say('산출', '_workspace/0257/sum-locks.md');
  console.log('PASS(측정)');
}
