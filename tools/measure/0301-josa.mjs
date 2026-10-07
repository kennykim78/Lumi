#!/usr/bin/env node
/**
 * 0301 ④ 잠금 — ★**바꾼 문장마다 조사가 앞말 받침에 맞나**(`0301 §1-ⓓ` · `plain-words.md §2-2`).
 *
 * ★**왜 이 자가 있나**(실물): 디자인 2판에서 「흐름은」을 「요즘 관계**은**」으로 바꿨다.
 *   받침이 **없는 말**(흐름 ✗… 아니, 흐름은 받침 ○)에서 **있는 말**로 가면 조사가 틀린다.
 *   ⇒ 낱말 치환은 금지고(문장째 표로만), 그래도 **표를 쓴 사람이 틀릴 수 있다** ⇒ 기계가 본다.
 *
 * ★**어떻게 보나**: 한국어 조사는 앞 글자의 **받침 유무**로 갈린다.
 *   받침 ○ → 은 · 이 · 을 · 과 · 으로   ·   받침 ✗ → 는 · 가 · 를 · 와 · 로
 *   ⇒ 문장에서 `한글+조사` 꼴을 찾아 **앞 글자의 받침**과 **쓴 조사**가 맞는지 본다.
 *
 * ⚠️★**이 자가 원리적으로 못 보는 것**:
 *   · 「로/으로」는 **ㄹ 받침이 예외**다(「서울로」가 맞다) — 그 예외를 넣었다.
 *   · 「와/과」는 **이름 뒤**에도 붙어 외래어·숫자에서 흔들린다.
 *   · 조사처럼 보이는 **명사 첫 글자**(「이」「가」「는」으로 시작하는 낱말)는 못 가른다
 *     ⇒ **뒤에 공백·문장부호가 오는 것만** 조사로 본다(그래도 완전하지 않다).
 *   · 자리표시(`{...}`) 뒤의 조사는 **값이 정해져야** 알 수 있다 ⇒ **세고 건너뛴다**.
 *
 * 실행: node tools/measure/0301-josa.mjs [--all]
 *   기본은 **이 회차가 바꾼 문장**만(발주 `0301 §3` 키 표 + 라벨). `--all` 은 v2 팩 전부.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';
import { keyAmendRows, packKeyOwners } from './0295-pack-amend.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const I18N = join(ROOT, 'i18n/ko.json');
const die = (m) => { throw new Error(`0301-josa: ${m}`); };

/** 받침이 있나 — 한글 음절의 종성 자리. */
export function hasBatchim(ch) {
  const c = String(ch).charCodeAt(0);
  if (c < 0xac00 || c > 0xd7a3) return null;          // 한글 음절이 아니다(판정 안 함)
  return (c - 0xac00) % 28 !== 0;
}

/** ㄹ 받침인가 — 「로/으로」의 예외다(서울**로**). */
export function isRieul(ch) {
  const c = String(ch).charCodeAt(0);
  if (c < 0xac00 || c > 0xd7a3) return false;
  return (c - 0xac00) % 28 === 8;                     // 종성 ㄹ
}

/** 짝 — `[받침○, 받침✗]`. */
export const PAIRS = Object.freeze([
  ['은', '는'], ['이', '가'], ['을', '를'], ['과', '와'], ['으로', '로'],
]);

const ALL = PAIRS.flat().sort((a, b) => b.length - a.length);

/**
 * ★★**「는」은 조사도 되고 관형형 어미도 된다** — 실측 오탐 셋(「않**는**」 · 「있**는**」 ×2).
 *   조사 「는」은 **이름 뒤**에 붙고, 어미 「-는」은 **용언 어간 뒤**에 붙는다. 기계는 그 둘을
 *   형태소 분석기 없이 못 가른다 ⇒ **용언 꼬리 목록**으로 좁히고 **건너뛴 수를 찍는다**
 *   (⛔조용히 빼면 「어긋남 0」이 거짓이 된다 · 규율 「예외는 세고 적는다」).
 * ⚠️**이 목록 밖의 용언은 여전히 오탐**이다 — 그래서 어긋남은 **사람이 한 번 읽는다**.
 */
export const VERB_TAIL = Object.freeze([
  '않', '있', '없', '되', '하', '지', '리', '드', '오', '가', '주', '보', '쓰', '내', '나',
  /* ★`--all` 이 더 물어 온 것(2026-09-24 실측) — 전부 같은 갈래다: 잘 **맞는** · 내가 **받는** · 다르게 **듣는**. */
  '맞', '받', '듣', '먹', '걷', '읽', '앉', '살', '놀', '울', '웃', '찾', '넣', '얻',
  /* ★★**창을 넓히자 여섯이 더 나왔다**(2026-09-26 · `0303 §3`) — `--all` 이 앞 판에는 `step.json` 만
     훑었다. 리포트·타로까지 훑으니 서로를 **돕는** · 못 **놓는** · **묻는** · 붙**잡는** · **참는** · **섞는**.
     ⛔이 아홉은 **이 회차가 바꾼 글자가 아니다** — 넓어진 창이 옛 팩에서 찾은 **잣대의 구멍**이다. */
  '돕', '놓', '묻', '잡', '참', '섞',
]);
/**
 * 조사로 보는 자리 = 한글 뒤 + 조사 + **공백·문장부호·끝**(명사 속 음절 오탐을 줄인다).
 * ⚠️★**앵커를 `^` 로 박고 남은 문자열 전체를 준다** — 첫 판은 `/…|$/` 를 **한 글자**에 물려
 *   `$` 가 그 한 글자의 끝에 맞아 **늘 통과**했다(그래서 「사이가」의 `이` 를 조사로 셌다 · 실측 43건).
 */
const TAIL = /^([\s.,!?·」)\]]|$)/;
const tailOk = (rest) => TAIL.test(rest);

/** 한 문장의 조사 어긋남 — `{word, used, want}[]`. */
export function check(text) {
  const s = String(text);
  const out = [];
  const skipped = [];
  for (let i = 0; i < s.length; i += 1) {
    const prev = s[i - 1];
    if (!prev || hasBatchim(prev) === null) continue;   // 앞이 한글 음절이 아니면 판정 안 함
    for (const j of ALL) {
      if (!s.startsWith(j, i)) continue;
      if (!tailOk(s.slice(i + j.length))) break;
      /* ★관형형 어미 「-는」은 조사가 아니다 — 용언 꼬리 뒤면 **건너뛰고 센다**. */
      if (j === '는' && VERB_TAIL.includes(prev)) { skipped.push(prev + j); break; }
      const pair = PAIRS.find((p) => p.includes(j));
      const want = hasBatchim(prev) ? pair[0] : pair[1];
      /* ★「로/으로」는 **ㄹ 받침이 예외** — 받침이 있어도 「로」가 맞다. */
      const ok = (pair[0] === '으로' && isRieul(prev)) ? j === '로' : j === want;
      if (!ok) out.push({ at: i, word: s.slice(Math.max(0, i - 4), i + j.length), used: j, want: (pair[0] === '으로' && isRieul(prev)) ? '로' : want });
      break;
    }
  }
  out.skipped = skipped;
  return out;
}

/**
 * ★**팩 전부를 한 통으로** — 파일마다 키가 갈려 있다(`step` · `report` · `tarot` · `board` · `ganji`).
 *
 * ⚠️★**여기가 조용할 뻔한 자리다**(2026-09-26 · `0303 §3`): 앞 판은 `step.json` **하나만** 읽고
 *   `pack[key]` 로 집었다 ⇒ `0303` 표의 `report.*`·`tarot.*`·`board.*` 25 줄이 **`undefined`** 가 되고,
 *   `String(undefined)` 에는 한글이 없어 **어긋남 0 으로 조용히 통과**했다.
 *   ⇒ **주인을 찾고, 없으면 던진다**(⛔폴백 0).
 */
export function packAll() {
  const out = new Map();
  for (const [file, keys] of packKeyOwners()) {
    const j = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2', file), 'utf8'));
    for (const k of keys) {
      if (out.has(k)) die(`키가 파일 둘에 있다 — ${k}`);
      out.set(k, j[k]);
    }
  }
  if (!out.size) die('팩에서 키를 하나도 못 읽었다 — 잣대가 죽었다');
  return out;
}

/** 이 회차가 바꾼 문장 — 키 표(팩) + 라벨(i18n `v2steps`). */
export function changed() {
  const pack = packAll();
  const rows = keyAmendRows().map((r) => {
    if (!pack.has(r.key)) die(`팩에 없는 키다 — ${r.key}(발주 ${r.order})`);
    return { where: `pack ${r.key}`, text: pack.get(r.key) };
  });
  const i18n = JSON.parse(readFileSync(I18N, 'utf8')).v2steps;
  for (const k of ['layerSignal', 'crystalFrame', 'crystalOuter', 'crystalInner', 'interpLabel',
    'badgeYes', 'badgeNo', 'faceQuestion', 'faceNote1', 'faceNote2','boardRoleCta', 'boardTitle', 'boardStart', 'layerDaeun']) {
    if (!(k in i18n)) die(`i18n 에 없는 키 — v2steps.${k}`);
    rows.push({ where: `i18n v2steps.${k}`, text: i18n[k] });
  }
  return rows;
}

/** ★`--all` 은 **v2 팩 전부**다 — 앞 판은 이름과 달리 `step.json` 만 훑었다(같은 좁음). */
export function all() {
  return [...packAll()].filter(([, v]) => /[가-힣]/.test(v)).map(([k, v]) => ({ where: `pack ${k}`, text: v }));
}

if (isMain(import.meta.url)) {
  const rows = process.argv.includes('--all') ? all() : changed();
  if (!rows.length) die('훑을 문장이 0 — 잣대가 죽었다');
  let slots = 0;
  let skipped = 0;
  const bad = [];
  for (const r of rows) {
    if (/\{[^}]+\}/.test(r.text)) slots += 1;           // 자리표시 뒤 조사는 값이 정해져야 안다
    const hits = check(r.text);
    skipped += hits.skipped.length;
    for (const h of hits) bad.push({ ...r, ...h });
  }
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  console.log('');
  console.log('  === 조사 자 — 바꾼 문장마다 받침이 맞나(`0301 §1-ⓓ`) ===');
  console.log('');
  say('훑은 문장', `${rows.length}${process.argv.includes('--all') ? ' (v2 팩 전부)' : ' (이 회차가 바꾼 것)'}`);
  say('  자리표시가 든 문장', `${slots}  (그 뒤 조사는 **값이 정해져야** 안다)`);
  say('  관형형 「-는」으로 건너뜀', `${skipped}  (조사가 아니라 어미다 · ⛔조용히 안 뺀다)`);
  say('★어긋난 조사', bad.length);
  for (const b of bad) console.log(`   ⛔ ${b.where} — 「${b.word}」 ${b.used} → ${b.want}`);
  console.log('');
  console.log('  ⚠️원리적으로 못 보는 것: 조사처럼 보이는 **명사 첫 글자** · 외래어·숫자 뒤 「와/과」 ·');
  console.log('     자리표시 뒤 조사 · 문장부호 없이 이어 붙은 자리.');
  console.log('');
  console.log(bad.length ? '⛔FAIL' : 'PASS');
  process.exit(bad.length ? 1 : 0);
}
