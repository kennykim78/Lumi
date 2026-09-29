#!/usr/bin/env node
/**
 * 0301 ③ — ★★**쉬운 말 톱니**(`plain-words.md §2-1` · `0301 §2-3`).
 *
 * ★**무엇이 새로운가**: `golden-lint` 의 `L7` 은 ① **i18n 제목층 키 + 등재 슬롯 6종**만 보고
 *   ② 전부 **WARN**(비차단)이다. 그래서 **v2 팩(`content/ko/_v2/`)은 한 번도 안 훑렸다**
 *   (실측: `--body` 파일 분포에 `_v2` 가 **아예 없다**). ⇒ 이 자가 그 창을 연다.
 *
 * ★**왜 `L7` 안에 안 넣었나**(`판단:`): `L7` 의 사전 18종과 **WARN 등급**은 v1 레거시를 **소급 금지**로
 *   두기 위한 정책이다(그 파일 머리에 적혀 있다). 거기에 FAIL 을 섞으면 **둘 중 하나가 거짓**이 된다 —
 *   v1 이 빨개지거나, v2 가 다시 자문이 되거나. ⇒ **v2 팩 전용 FAIL 채널**을 옆에 세운다.
 *
 * ★★**톱니(ratchet)** — 금지어가 든 **문장 수는 줄기만 한다**:
 *   핀(`fixtures/0301-plain-words-pin.json`)보다 **많으면 빨강** · **적으면 핀을 내리라고** 말한다.
 *   ⛔면제 목록 0 — 이 자에는 「이 셀은 봐준다」가 없다. 줄어드는 **수 하나**뿐이다.
 *
 * ★**사전은 장에서 읽는다**(⛔코드에 베껴 적지 않는다) — `plain-words.md` §1-1 한 줄이 정본이다.
 *   둘은 낱말이 아니라 **꼴**이라 따로 적는다(`SHAPES`) — 그 사실을 출력에 찍는다.
 *
 * ⚠️**안 보는 것**: 사전 밖 비유 · 화면에서 **조립되는** 문자열 · `vi` 팩 · 한 셀 안 반복(셀로 센다) ·
 *   「사이」의 **일상 용법**(「~와 ~ 사이」)은 기계가 못 가른다 — 장이 「사람이 본다」고 적었다.
 *
 * 실행: node tools/measure/0301-plain-words.mjs [--pin]
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';
/* ★검증된 경계를 **수입**한다 — ⛔같은 정규식을 두 번 적지 않는다(`FROM_L7` 머리 참조). */
import { L7_LEXICON } from '../../.claude/skills/lumi-qa/golden-lint.mjs';
/* ★면은 **재료표**가 정본이다(09장 §3) — ⛔키 이름으로 짐작하지 않는다. */
import { material } from './0234-step-material.mjs';
import { keysOf } from './0214-copy-budget.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const CHAPTER = join(ROOT, '.Lumi_doc/spec-v2/plain-words.md');
const PACK_DIR = join(ROOT, 'content/ko/_v2');
export const PIN = join(ROOT, 'tools/measure/fixtures/0301-plain-words-pin.json');
const die = (m) => { throw new Error(`0301-plain-words: ${m}`); };

/**
 * ★**낱말이 아니라 꼴인 둘** — 장이 글자로 적었지만 정규식으로는 다르게 잡아야 한다.
 * ⛔등재하고 **수를 찍는다**(조용히 다루면 사전이 둘로 갈린다).
 */
export const SHAPES = Object.freeze([
  { word: '라 해요', re: /라\s*해요/, why: '전언 꼴 — 「~라 해요」(누가 말하는지 흐려진다 · §1-3)' },
  /* ★ㄹ-불규칙 — 어간 「흐르」 한 음절 줄로는 「흘러·흐른·흐를·흐릅」을 **못 문다**(「릅」은 「르」와 다른 음절).
     첫 판 주석이 「흐릅니다를 잡는다」고 적었지만 거짓이었다 → `0317 §2-2 W7` · 잠금 `0301-plain-words.test.mjs`. */
  { word: '흐르다', re: /(?<![가-힣])(?:흐르|흐른|흐를|흐릅|흘러|흘렀)/, why: 'ㄹ-불규칙 활용 여섯(흐르는 · 흐른 · 흐를 · 흐릅니다 · 흘러요 · 흘렀다) · 「흘리다」는 다른 낱말이라 안 문다' },
  { word: '마디', re: /(?<![가-힣])마디(?![가-힣])/, why: '「큰 마디」 꼴 · 앞뒤 한글 경계로 합성어 배제' },
  { word: '바람', re: /(?<![가-힣])바람(?![가-힣])/, why: '⚠️「바람이 분다」 비유 · 「바라다」의 명사형과 겹칠 수 있다(세어서 올린다)' },
  { word: '소리를 내다', re: /소리를\s*내/, why: '「소리를 낸다 · 소리를 내요」 꼴' },
  /* ★「문이」만 물면 타동 꼴 「문을 열어요」를 못 본다(`0317 §2-2 W7` · `tarot.world.up.work`). */
  { word: '문이 열리다', re: /문[이을]\s*열/, why: '「문이 열려요 · 문을 열어요」 꼴(자동·타동 둘)' },
  { word: '사이', re: /(?<![가-힣])사이(이|가|는|은|를|를|의|에|에서|로|도)?(?![가-힣])/, why: '★**관계 뜻**만 금지인데 기계는 못 가른다 — 장이 「사람이 본다」고 적었다(세어서 올린다)' },
]);

/**
 * ★★**검증된 경계는 수입한다**(⛔같은 정규식을 두 번 적지 않는다) — `golden-lint` 의 `L7_LEXICON`.
 *   한국어는 형태소 분석기 없이 「결」이 **결과·결정·연결·해결**에 숨는다. 그 경계를 이미
 *   실측으로 좁혀 둔 자가 있으므로 **그 `re` 를 그대로 쓴다**.
 * ⚠️★`exemptKey`(예: `energy` 의 사주·오행 키 면제)는 **안 가져온다** — `0301 §2-3` 이
 *   「⛔면제 목록 금지」라 적었다. 이 자에는 봐주는 자리가 없다.
 */
export const FROM_L7 = Object.freeze({ 결: 'gyeol', 흐름: 'flow', 갈래: 'branch', 온도: 'temperature', 기운: 'energy' });

/** 장 §1-1 한 줄에서 금지어를 읽는다 — ⛔코드에 베껴 적지 않는다. */
export function lexicon(md = readFileSync(CHAPTER, 'utf8')) {
  const line = md.split('\n').find((l) => /^1-1\.\s*금지어/.test(l.trim()));
  if (!line) die('`plain-words.md` §1-1 금지어 줄을 못 찾았다');
  const body = line.slice(line.indexOf(':') + 1);
  const words = body.split('·').map((s) => s.replace(/[「」]/g, '').replace(/\(.*?\)/g, '').trim())
    .map((s) => s.replace(/^관계 뜻의\s*/, '').replace(/~/g, '').replace(/\.$/, '').trim())
    .filter(Boolean);
  if (words.length < 8) die(`금지어를 ${words.length} 개만 읽었다 — 잣대가 죽었다`);
  const byShape = new Map(SHAPES.map((s) => [s.word, s]));
  const byL7 = new Map(L7_LEXICON.map((e) => [e.id, e]));
  const out = [];
  for (const w of words) {
    const id = FROM_L7[w];
    if (id) {
      const e = byL7.get(id) || die(`\`L7_LEXICON\` 에 \`${id}\` 가 없다 — 수입이 끊겼다`);
      out.push({ word: w, re: e.re, from: `L7:${id}` });
      continue;
    }
    const shaped = byShape.get(w);
    if (shaped) { out.push({ word: w, re: shaped.re, from: '꼴' }); continue; }
    /* 낱말은 **한글 경계**로 문다 — 합성어 오탐(결정·결과·연결…)을 막는다. */
    out.push({ word: w, re: new RegExp(`(?<![가-힣])${w}(?![가-힣])`), from: '낱말' });
  }
  /* 장에 있는데 꼴로 못 적은 것이 있으면 던진다(사전이 조용히 반만 산다). */
  for (const s of SHAPES) if (!out.some((o) => o.word === s.word)) die(`등재한 꼴 「${s.word}」 가 장에 없다`);
  for (const w of Object.keys(FROM_L7)) if (!out.some((o) => o.word === w)) die(`수입한 낱말 「${w}」 가 장에 없다`);
  return out;
}

/** v2 팩의 **모든 문장** — `{file, key, text}`. */
export function cells(dir = PACK_DIR) {
  const out = [];
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.json'))) {
    const j = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    for (const [k, v] of Object.entries(j)) {
      if (typeof v !== 'string' || !/[가-힣]/.test(v)) continue;
      out.push({ file: f, key: k, text: v });
    }
  }
  if (!out.length) die('v2 팩에서 문장을 하나도 못 읽었다');
  return out;
}

/**
 * ★★**v1 팩도 같은 자로 잰다 — 다만 수만**(2026-09-26 · `0305 §2` 1 · `0303 §1-ⓓ`).
 *
 * ★**왜 v1 이 여태 안 재였나**: `golden-lint L7` 은 **i18n 제목층 키 + 등재 슬롯 6종**만 본다 ⇒
 *   `content/ko/*.json` **본문**은 한 번도 안 훑렸다. v2 쪽에 연 창과 **같은 구멍**이 v1 에 그대로 있었다.
 *
 * ⚠️★**v1 팩은 꼴이 다르다** — v2 는 **납작한 문자열 맵**이고 v1 은 **배열·중첩 객체**다
 *   (`[{id, text}, …]` · `{a: {b: […]}}`). ⇒ **깊이 훑고** 한글이 든 문자열만 집는다.
 *   ⛔`Object.entries` 한 겹만 보면 **거의 0 이 나온다**(그게 「안 재였다」의 정확한 이유다).
 *
 * ⚠️**이 자가 안 보는 것**: `_v2`(그건 위 `cells`) · `vi` · `.json` 이 아닌 것 ·
 *   화면에서 조립되는 문자열 · 한 값 안의 반복(값 하나로 센다).
 */
export const V1_DIR = join(ROOT, 'content/ko');
export function v1Cells(dir = V1_DIR) {
  const out = [];
  const walk = (node, file, path) => {
    if (typeof node === 'string') {
      if (/[가-힣]/.test(node)) out.push({ file, key: path, text: node });
      return;
    }
    if (Array.isArray(node)) { node.forEach((v, i) => walk(v, file, `${path}[${i}]`)); return; }
    if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) walk(v, file, path ? `${path}.${k}` : k);
    }
  };
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.json'))) {
    walk(JSON.parse(readFileSync(join(dir, f), 'utf8')), f, '');
  }
  if (!out.length) die('v1 팩에서 문장을 하나도 못 읽었다');
  return out;
}

/**
 * ★**오늘 면 걸음 키** — ⛔손으로 적지 않는다. **재료표 × 걸음 키**가 정본이다(09장 §3).
 * 재료표의 행마다 `faces` 가 있고, 같은 차례의 `step.*` 키가 그 행의 자리다.
 */
export function todayKeys() {
  const table = material(400).table;
  const keys = keysOf().filter((k) => k.startsWith('step.'));
  if (table.length !== keys.length) die(`재료표 ${table.length} ≠ 걸음 키 ${keys.length} — 같은 장으로 편 것이 아니다`);
  const out = new Set();
  table.forEach((r, i) => { if (r.faces && r.faces.includes('today')) out.add(keys[i]); });
  if (!out.size) die('오늘 면 키가 0 — 잣대가 죽었다');
  return out;
}

export function scan(lex = lexicon(), rows = cells()) {
  const hits = [];
  for (const c of rows) {
    const words = lex.filter((l) => l.re.test(c.text)).map((l) => l.word);
    if (words.length) hits.push({ ...c, words });
  }
  const byWord = new Map();
  for (const h of hits) for (const w of h.words) byWord.set(w, (byWord.get(w) || 0) + 1);
  /* ★**오늘 면 몫**을 따로 센다(`0301 §2-3` ④ — 이 회차 뒤 0 이라야 한다).
     ⛔면을 **키 이름으로 짐작하지 않는다** — 09장 §3 이 「팩 키 ↔ (슬롯·면) 대응은 손으로 적지 않는다 ·
     **재료표가 정본**이다」라고 못 박았다. ⚠️첫 판은 이름으로 걸러 `step.signal-interp.18~`(궁합)을
     오늘 면으로 셌다 — 판정 §3 이 그 범위를 **다음 회차 표**라고 적어 둔 바로 그 줄이다. */
  const faces = todayKeys();
  const today = hits.filter((h) => h.file === 'step.json' && faces.has(h.key));
  return { files: new Set(rows.map((c) => c.file)).size, cells: rows.length, hits, today, byWord: [...byWord.entries()].sort((a, b) => b[1] - a[1]) };
}

/**
 * ★v1 팩 훑기 — **수만** 낸다(⛔면 가르기 없음 · v1 에는 걸음 재료표가 없다).
 * 사전과 세는 법은 v2 와 **같은 자**를 쓴다(⛔두 번 적지 않는다).
 */
export function scanV1(lex = lexicon(), rows = v1Cells()) {
  const hits = [];
  for (const c of rows) {
    const words = lex.filter((l) => l.re.test(c.text)).map((l) => l.word);
    if (words.length) hits.push({ ...c, words });
  }
  const byWord = new Map();
  for (const h of hits) for (const w of h.words) byWord.set(w, (byWord.get(w) || 0) + 1);
  const byFile = new Map();
  for (const h of hits) byFile.set(h.file, (byFile.get(h.file) || 0) + 1);
  return {
    cells: rows.length,
    hits,
    byWord: [...byWord.entries()].sort((a, b) => b[1] - a[1]),
    byFile: [...byFile.entries()].sort((a, b) => b[1] - a[1]),
  };
}

/** v1 톱니의 핀 — v2 와 **따로** 둔다(두 축은 다른 팩이고 다른 회차에 줄어든다). */
export const V1_PIN = join(ROOT, 'tools/measure/fixtures/0305-plain-words-v1-pin.json');

/** ★v1 갈래 — ⛔글자는 **안 고친다**(`0305 §6`). 수만 등재하고 **늘면 운다**. */
function runV1(lex) {
  const r = scanV1(lex);
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  console.log('');
  console.log('  === 쉬운 말 톱니 — **v1 팩 본문**(`content/ko/*.json` · `0305 §2` 1) ===');
  console.log('');
  say('훑은 문장(v1 팩)', r.cells);
  say('★금지어가 든 문장', r.hits.length);
  console.log('');
  console.log('  | 금지어 | 문장 수 |');
  console.log('  |---|---|');
  for (const [w, n] of r.byWord) console.log(`  | ${w} | ${n} |`);
  console.log('');
  console.log('  | 파일 | 문장 수 |');
  console.log('  |---|---|');
  for (const [f, n] of r.byFile) console.log(`  | \`${f}\` | ${n} |`);
  console.log('');

  if (process.argv.includes('--pin')) {
    writeFileSync(V1_PIN, `${JSON.stringify({
      _무엇: '★쉬운 말 **톱니** — 금지어가 든 **v1 팩**(`content/ko/*.json`) 문장 수. ⛔늘면 빨강 · 줄면 이 수를 내린다.',
      _규칙: '⛔면제 목록 0 · ⛔이 축은 **글자를 안 고친다**(`0303 §1-ⓓ` · v1 라우트를 v2 로 바꾸는 회차에 고친다).',
      _잰날: '생성물 — `node tools/measure/0301-plain-words.mjs --v1 --pin`',
      문장: r.hits.length,
    }, null, 2)}\n`, 'utf8');
    say('★핀을 박았다', V1_PIN.replace(ROOT, '').replace(/\\/g, '/'));
    process.exit(0);
  }

  if (!existsSync(V1_PIN)) { console.log('  ⛔핀이 없다 — `--v1 --pin` 으로 먼저 박아라'); process.exit(2); }
  const pin = JSON.parse(readFileSync(V1_PIN, 'utf8'));
  const over = r.hits.length > pin.문장;
  const under = r.hits.length < pin.문장;
  say('핀(지난 수)', pin.문장);
  say('★톱니', over ? `⛔**늘었다** ${pin.문장} → ${r.hits.length}`
    : under ? `★줄었다 ${pin.문장} → ${r.hits.length} — **핀을 내려라**(\`--v1 --pin\`)` : '같다');
  console.log('');
  console.log('  ⚠️안 본 것: 사전 밖 비유 · 화면에서 **조립되는** 문자열 · `vi` 팩 · 한 값 안 반복 ·');
  console.log('     「사이」의 일상 용법 · `_v2`(그건 무플래그 갈래다).');
  console.log('  ⛔이 축은 **글자를 안 고친다** — 수만 든다(`0303 §1-ⓓ`).');
  console.log('');
  console.log(over ? '⛔FAIL' : 'PASS');
  process.exit(over ? 1 : 0);
}

if (isMain(import.meta.url)) {
  const lex = lexicon();
  if (process.argv.includes('--v1')) runV1(lex);
  const r = scan(lex);
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  console.log('');
  console.log('  === 쉬운 말 톱니 — v2 팩 본문(`plain-words §2-1`) ===');
  console.log('');
  say('사전(장 §1-1 에서 읽음)', `${lex.length} 종 — ★**`
    + `L7 수입 ${lex.filter((l) => l.from.startsWith('L7')).length}**(검증된 경계) · `
    + `꼴 ${lex.filter((l) => l.from === '꼴').length} · 낱말 ${lex.filter((l) => l.from === '낱말').length}`);
  /* ★커버리지 절대수 — 파일 수를 같이 찍는다(`0317 §6 2` · 비율·「통과」만 찍으면 빈 스캔과 구별이 안 된다). */
  say('훑은 파일(v2 팩)', r.files);
  say('훑은 문장(v2 팩)', r.cells);
  say('★금지어가 든 문장', r.hits.length);
  say('  그중 오늘 면 몫', r.today.length);
  console.log('');
  console.log('  | 금지어 | 문장 수 |');
  console.log('  |---|---|');
  for (const [w, n] of r.byWord) console.log(`  | ${w} | ${n} |`);
  console.log('');

  if (process.argv.includes('--pin')) {
    writeFileSync(PIN, `${JSON.stringify({
      _무엇: '★쉬운 말 **톱니** — 금지어가 든 v2 팩 문장 수. ⛔늘면 빨강 · 줄면 이 수를 내린다.',
      _규칙: '⛔면제 목록 0 — 「이 셀은 봐준다」가 없다. 줄어드는 **수 하나**뿐이다(`0301 §2-3` ③).',
      _잰날: '생성물 — `node tools/measure/0301-plain-words.mjs --pin`',
      문장: r.hits.length,
      오늘면: r.today.length,
    }, null, 2)}\n`, 'utf8');
    say('★핀을 박았다', PIN.replace(ROOT, '').replace(/\\/g, '/'));
    process.exit(0);
  }

  if (!existsSync(PIN)) { console.log('  ⛔핀이 없다 — `--pin` 으로 먼저 박아라'); process.exit(2); }
  const pin = JSON.parse(readFileSync(PIN, 'utf8'));
  const over = r.hits.length > pin.문장;
  const under = r.hits.length < pin.문장;
  say('핀(지난 수)', `${pin.문장}  (오늘 면 ${pin.오늘면})`);
  say('★톱니', over ? `⛔**늘었다** ${pin.문장} → ${r.hits.length}` : under ? `★줄었다 ${pin.문장} → ${r.hits.length} — **핀을 내려라**(\`--pin\`)` : '같다');
  console.log('');
  console.log('  ⚠️안 본 것: 사전 밖 비유 · 화면에서 **조립되는** 문자열 · `vi` 팩 · 한 셀 안 반복 ·');
  console.log('     「사이」의 일상 용법(장이 「사람이 본다」고 적었다 — 기계는 세기만 한다).');
  console.log('');
  console.log(over ? '⛔FAIL' : 'PASS');
  process.exit(over ? 1 : 0);
}
