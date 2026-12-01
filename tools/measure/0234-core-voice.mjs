/**
 * 0234 조건 2 — ★★**`core` 44 를 목소리로 잰다**(⛔후보만 · ⛔고치지 않는다).
 *
 * ★**왜** — `0233` 읽기표를 읽고 감독이 판정했다: 밋밋함의 원인은 **축이 아니라 목소리**다.
 *   한 자리에서 **두 목소리**가 난다 — 「**명사구. 권유문.**」 꼴과 그렇지 않은 꼴.
 *   `core` 44 는 **모든 면의 폴백**이라(08장 §5) 이 두 목소리가 **전 면에 그대로 퍼진다**.
 *
 * ★★**잣대는 형태이고 판정은 감독이 한다**(`0233` 밋밋함이 한 그대로).
 *   ⛔**「ⓐ 가 답이다」로 적지 않는다** — 몇을 다시 쓸지는 **44 를 읽고** 감독이 정한다.
 *
 * ★★**감독 판정으로 잣대가 정정됐다**(`0236 §1-ⓐ` · 이 자는 **수를 안 건드린다**):
 *   > **표지는 A 지 B 가 아니다.** 권유·명령(B)은 **감독의 목소리에도 있다** — `0230` 이 쓴 ⓑ 62 에
 *   > 「한 번은 꺼내 놓으세요」·「작은 것부터 하나만 정해 보세요」·「바뀐 쪽을 먼저 보세요」 등 **일곱**이 있다.
 *   > ⇒ **B 는 옛 꼴의 표지가 아니다.** 옛 팩의 사전투는 **A(명사구 종결)** 하나다.
 *   ⇒ 그래서 `0236` 이 다시 쓴 것은 **ⓐ 8 + ⓒ 12 = A 인 20** 이고, **ⓑ 24 는 그대로 뒀다**.
 *   ⚠️★**두 축을 계속 따로 센다** — 통(ⓐ/ⓑ/ⓒ)은 **A∧B 로 갈린 자리**라 정정 뒤에도 쓸모가 있다
 *   (감독이 **다른 선으로 다시 자를** 수 있어야 한다 · 2×2 격자를 그래서 같이 찍는다).
 *
 * ── ★**축을 둘로 갈랐다**(발주가 「명사구. 권유문.」을 한 덩어리로 줬지만 **둘이 따로 논다**) ──
 *   **A 첫 문장이 서술어 없이 끝나나**(명사구 종결 — 「의지의 승리.」·「방향을 다시 점검할 때.」)
 *   **B 둘째 문장이 권유·명령인가**(「…세요.」·「…십시오.」)
 *   ⇒ 통 셋(발주 문면 그대로 · 규칙을 글자로 적는다):
 *     **ⓐ 옛 꼴** = A ∧ B(두 짝이 다 맞는다) · **ⓑ 지금 목소리** = ¬A(첫 문장이 **말을 건다**) ·
 *     **ⓒ 못 가름** = A ∧ ¬B(첫 문장은 옛 꼴인데 둘째가 권유가 아니다 — **반반**)
 *   ★**2×2 격자를 같이 찍는다** — 감독이 다른 선으로 다시 자를 수 있게.
 *
 * ⚠️★**이 잣대가 못 보는 것**(먼저 적는다):
 *   · **뜻·품질·겹침** — 형태만 본다. 「같은 말을 하는 카드가 몇 장인가」는 **읽어야** 나온다.
 *   · **`요`·`다` 로 끝나는 체언**(「자유.」·「기대.」)이 오면 A 를 **서술어로 오독**한다.
 *     ⇒ 지금 44 에는 없다(전수로 확인해 목록을 찍는다). 새 문장이 들어오면 **다시 봐야 한다**.
 *   · 한 문장짜리 · 물음표로 끝나는 문장은 B 가 **아예 없다**(⇒ ¬B).
 *   · `vi` · `core` 밖 자리(ⓑ 62) · 다른 면의 문장.
 *
 * ⛔**팩 무접촉**(읽기만) · ⛔**한 자도 안 고친다**(이 회차는 재기만 한다).
 *
 * 실행: node tools/measure/0234-core-voice.mjs [--out=_workspace/0234]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { MAJORS, MEANING_AXES } from '../../engine/tarot2/ontology.js';
import { originOf, PACK, rows as todayRows } from './0232-today-face.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

/** 문장 나누기 — 마침표·물음표·느낌표 뒤. ⛔`…` 은 문장 끝으로 안 본다. */
export function sentences(text) {
  return String(text).split(/(?<=[.?!])\s+/).map((s) => s.trim()).filter(Boolean);
}

/**
 * ★**서술어로 끝나나** — 이 팩이 쓰는 종결은 셋뿐이다(`요`·`다`·`죠`).
 * ⚠️**체언이 그 글자로 끝나면 오독한다**(「자유.」) — 그래서 호출부가 **전수로 확인**하고 찍는다.
 */
export const PREDICATE_TAIL = /[요다죠][.?!]?$/;
export const hasPredicate = (s) => PREDICATE_TAIL.test(String(s).trim());

/** ★**권유·명령인가** — `…세요` · `…십시오` · `…자`(청유). */
export const IMPERATIVE_TAIL = /(세요|십시오|자)[.?!]?$/;
export const isImperative = (s) => IMPERATIVE_TAIL.test(String(s).trim());

/** `core` 키 44 — ⛔손으로 적지 않는다(온톨로지 × 정·역). */
export function coreKeys() {
  if (!MEANING_AXES.includes('core')) throw new Error('0234-core-voice: 온톨로지에 `core` 축이 없다');
  return MAJORS.flatMap((c) => ['up', 'rev'].map((o) => `tarot.${c.id}.${o}.core`));
}

/** 첫 문장의 **어절 수**(발주 잣대 셋 중 「두 낱말 명사구인가」). */
export const words = (s) => String(s).replace(/[.?!]$/, '').split(/\s+/).filter(Boolean).length;

export const ORDER = join(ROOT, '.Lumi_doc', 'supervisor', '0234-order-the-cause-was-voice-not-axis.md');

/**
 * ★★**대조군 — 감독이 발주에서 직접 센 아홉**. ⛔옮겨 적지 않는다(발주를 **읽는다** · `0230-order-copy` 선례).
 *   발주 §1 ⓓ→① 이 「명사구. 권유문.」 꼴이라고 **낫표로 인용한 조각들**을 그대로 뽑는다.
 */
export function supervisorQuotes(md = readFileSync(ORDER, 'utf8')) {
  /* ⚠️★★**발주 파일은 불변이 아니다 — 나중에 `닫힘사유` 가 붙는다**(2026-09-14 실측).
   *   첫 판은 `md.indexOf('명사구. 권유문.')` 로 **첫 자리**를 집었는데, 감독이 `0234` 를 닫으며
   *   **머리 블록의 `닫힘사유`** 에 같은 말을 적자 그쪽이 먼저 걸렸고, 슬라이스가 머리 블록을 훑어
   *   「38 은 항목 수였던 적이 없다.」 같은 **엉뚱한 조각**까지 인용으로 셌다.
   *   ⇒ ★**머리 블록(`---` … `---`)을 먼저 잘라 낸다** — 인용은 **본문**에서만 온다.
   *   ★이것이 이 저장소가 여러 번 겪은 「사본이 썩는다」의 **파서 판본**이다. */
  const body = String(md).replace(/^---\n[\s\S]*?\n---\n/, '');
  const i = body.indexOf('명사구. 권유문.');
  if (i < 0) throw new Error('0234-core-voice: 발주 본문에서 「명사구. 권유문.」 자리를 못 찾았다');
  const end = body.indexOf('같은 틀', i);
  if (end < 0) throw new Error('0234-core-voice: 인용 구간의 끝(「같은 틀」)을 못 찾았다');
  const seg = body.slice(i, body.indexOf('\n', end));
  const out = [...seg.matchAll(/「([^」]+)」/g)].map((m) => m[1]).filter((s) => /[.]$/.test(s));
  if (!out.length) throw new Error('0234-core-voice: 발주 인용 조각을 못 뽑았다');
  return out;
}

/**
 * @param {object} [pack] 팩 객체. ⛔기본은 **디스크**다.
 *   ★`0236` 이 **고치기 전 팩**에 같은 자를 대려고 인자를 열었다(고친 뒤엔 A 가 0 이라
 *   「키 20 이 A 20 과 같나」를 **사후에는 물을 수 없다** — 그 물음은 **사전 조건**이다).
 */
export function rows(pack = JSON.parse(readFileSync(PACK, 'utf8'))) {
  const byId = new Map(MAJORS.map((c) => [c.id, c]));
  return coreKeys().map((key) => {
    const text = pack[key];
    if (text === undefined) throw new Error(`0234-core-voice: 팩에 ${key} 가 없다`);
    if (text === '') throw new Error(`0234-core-voice: ${key} 가 비었다`);
    const [, id, ori] = key.split('.');
    const ss = sentences(text);
    const A = !hasPredicate(ss[0]);                    // 첫 문장이 명사구로 끝난다
    const B = ss.length > 1 && isImperative(ss[ss.length - 1]);
    return {
      key, id, ori, number: byId.get(id).number, name: pack[`tarot.${id}.display.name`],
      text, sentences: ss, A, B, n1: words(ss[0]),
      bucket: A && B ? 'ⓐ 옛 꼴' : (!A ? 'ⓑ 지금 목소리' : 'ⓒ 못 가름'),
      origin: originOf(key),
    };
  }).sort((a, b) => a.number - b.number || a.ori.localeCompare(b.ori));
}

export const BUCKETS = Object.freeze(['ⓐ 옛 꼴', 'ⓑ 지금 목소리', 'ⓒ 못 가름']);

/** ★**체언이 `요`/`다`/`죠` 로 끝나 A 를 오독할 자리** — 전수로 후보를 내고 **읽어서 뺀다**. */
export function predicateRisk(list = rows()) {
  return list.filter((r) => hasPredicate(r.sentences[0]) && r.sentences[0].replace(/[.?!]$/, '').split(/\s+/).length <= 2)
    .map((r) => ({ key: r.key, first: r.sentences[0] }));
}

/**
 * ★**읽어서 뺀 것** — 후보였지만 **오독이 아닌** 자리. ⛔사유를 적고 센다(`0232 READ_OUT` 선례).
 * ⚠️등재는 **근거를 확인한다** — 그 키가 실제로 후보로 잡혀야 한다(안 잡히면 던진다).
 */
/* ★★**내린 등재 둘**(2026-09-29 · `0317 §4-3`) — `tarot.high_priestess.up.core`(「직관을 믿으세요.」) ·
   `tarot.lovers.up.core`(「고르는 자리예요.」) 는 판정 `0317` 이 글자를 갈아 **더 이상 후보가 아니다**(근거가 사라졌다 ·
   썩은 등재는 두지 않는다). `READ_OUT` 은 비우고 옛 두 줄은 `READ_OUT_RETIRED_0317` 에 **기록으로만** 둔다(아무도 안 읽는다).
   ⚠️새로 후보가 된 자리(`tarot.emperor.up.core` · `tarot.death.up.core`)는 **등재하지 않았다** — 「읽어서 뺄지」는 감독 자리다
   (이 자는 보고서 `left` 로 찍는다 · 시험은 등재 ⊆ 후보만 든다). */
/* ★★**새 등재 둘**(2026-09-29 · `0319 §3 2` — 감독이 읽고 뺐다) — 둘 다 첫 마디가 **서술어**로 끝난다
   (체언 종결 아님 · 오독 없음 · 짧아서 길이 잣대에 걸렸을 뿐). 옛 두 줄 기록(`READ_OUT_RETIRED_0317`)은 그대로 둔다. */
// 0451③ 이 core 44 를 다시 써서 아래 두 등재는 후보가 아니게 됐다 — 기록으로만 둔다(아무도 안 읽는다).
export const READ_OUT = Object.freeze([]);
const READ_OUT_RETIRED_0451 = Object.freeze([
  {
    key: 'tarot.emperor.up.core',
    why: '「기준이 분명해요.」 — 서술어로 끝난다(형용사 `분명하다` + `요` · 체언 종결 아님) ⇒ ¬A 가 **맞다**(오독 아님). '
      + '★후보로 걸린 이유는 「짧고 `요` 로 끝난다」뿐이다 — `0319` 가 읽음',
  },
  {
    key: 'tarot.death.up.core',
    why: '「하나가 끝나요.」 — 서술어로 끝난다(동사 `끝나다` + `요` · 체언 종결 아님) ⇒ ¬A 가 **맞다**(오독 아님). '
      + '★후보로 걸린 이유는 「짧고 `요` 로 끝난다」뿐이다 — `0319` 가 읽음',
  },
]);
const READ_OUT_RETIRED_0317 = Object.freeze([
  {
    key: 'tarot.high_priestess.up.core',
    why: '「직관을 믿으세요.」 — `요` 로 끝나지만 **체언이 아니라 권유문**이다. ⇒ ¬A 가 **맞다**(오독 아님). '
      + '★후보로 걸린 이유는 「짧고 `요` 로 끝난다」뿐이다 — 잣대가 **길이**를 봐서 그렇다',
  },
  {
    key: 'tarot.lovers.up.core',
    why: '★**`0236` 이 다시 쓴 자리**(「고르는 자리예요.」) — 끝의 `예요` 는 **서술격 조사**라 '
      + '「자리」로 끝나는 명사구가 **아니다**. ⇒ ¬A 가 **맞다**(오독 아님). '
      + '⚠️★새 목소리가 「…자리예요.」 꼴로 모이면서 **짧고 `요` 로 끝나는 첫 문장**이 늘었다 — '
      + '길이 기반 후보는 앞으로 더 는다(잣대를 좁힐지는 감독 자리).',
  },
]);

/** 등재의 근거가 실재하나. ⛔없으면 던진다(손 등재가 썩는다 · `0232` 규율). */
export function verifyReadOut(list = rows()) {
  const cand = new Set(predicateRisk(list).map((r) => r.key));
  for (const r of READ_OUT) {
    if (!cand.has(r.key)) throw new Error(`0234-core-voice: 등재 근거가 없다 — ${r.key} 가 후보로 안 잡힌다(잣대가 바뀌었나)`);
  }
  return READ_OUT.length;
}

export function report() {
  const list = rows();
  const by = Object.fromEntries(BUCKETS.map((b) => [b, list.filter((r) => r.bucket === b)]));
  const origins = [...new Set(list.map((r) => r.origin))].sort();
  const grid = [[true, true], [true, false], [false, true], [false, false]].map(([a, b]) => ({
    a, b, n: list.filter((r) => r.A === a && r.B === b).length,
  }));
  const risk = predicateRisk(list);
  const readOut = verifyReadOut(list);
  const left = risk.filter((x) => !READ_OUT.some((r) => r.key === x.key));
  const lens = {};
  for (const r of list) lens[r.sentences.length] = (lens[r.sentences.length] || 0) + 1;
  const over2 = list.filter((r) => r.sentences.length > 2);

  const L = [];
  L.push('# `core` **44** — 목소리 재기 (생성물 · `0234` 조건 2)');
  L.push('');
  L.push('> `node tools/measure/0234-core-voice.mjs` 가 만든 **생성물**입니다 — 손으로 고치지 마세요.');
  L.push('> ⛔**후보만 냅니다.** 몇을 다시 쓸지는 **44 를 읽고 감독이 정합니다**(형태는 판정이 아닙니다).');
  L.push('> ⛔이 회차는 **한 자도 안 고쳤습니다**(팩 무접촉 · 읽기만).');
  L.push('');
  L.push('## 잣대 — ★**축이 둘이고, 둘이 따로 논다**');
  L.push('');
  L.push('| 축 | 무엇을 보나 | 어떻게 |');
  L.push('|---|---|---|');
  L.push('| **A** | 첫 문장이 **서술어 없이** 끝나나(명사구 종결) | 끝이 `요`·`다`·`죠` 가 **아니면** A |');
  L.push('| **B** | 마지막 문장이 **권유·명령**인가 | 끝이 `세요`·`십시오`·`자` 면 B(문장이 하나면 ¬B) |');
  L.push('');
  L.push('통 = **ⓐ 옛 꼴** A∧B · **ⓑ 지금 목소리** ¬A · **ⓒ 못 가름** A∧¬B(첫 문장은 옛 꼴인데 둘째가 권유가 아니다).');
  L.push('');
  L.push('★★**감독 판정(`0236 §1-ⓐ`) — 표지는 A 지 B 가 아니다.** 권유·명령(B)은 **감독의 목소리에도 있다**');
  L.push('(`0230` 의 ⓑ 62 에 일곱). ⇒ 다시 쓴 것은 **A 인 20**(ⓐ 8 + ⓒ 12)이고 **ⓑ 24 는 그대로**다.');
  L.push('⛔이 정정은 **수를 안 건드린다** — 두 축은 계속 따로 세고 격자도 그대로 찍는다(다른 선으로 다시 자를 수 있게).');
  L.push('');
  L.push(`★**문장 수** — ${Object.entries(lens).map(([k, v]) => `${k}문장 **${v}**`).join(' · ')}`
    + `(최대 ${Math.max(...Object.keys(lens).map(Number))}). `
    + (over2.length
      ? `⚠★**세 문장 이상이 ${over2.length}** — 「둘째」와 「마지막」이 **갈린다**. 이 표는 **마지막**을 봤다.`
      : '⇒ 「둘째 문장」과 「마지막 문장」이 **같은 자리**다(갈릴 일이 없다).'));
  L.push('');
  L.push('## 값');
  L.push('');
  L.push('| 통 | 자리 |');
  L.push('|---|---|');
  for (const b of BUCKETS) L.push(`| ${b} | **${by[b].length}** |`);
  L.push(`| **합** | **${list.length}** |`);
  L.push('');
  L.push('### 2×2 격자 — ★감독이 **다른 선으로 다시 자를** 수 있게');
  L.push('');
  L.push('| | B 권유·명령 | B 아님 |');
  L.push('|---|---|---|');
  L.push(`| **A 명사구 종결** | **${grid[0].n}** | **${grid[1].n}** |`);
  L.push(`| **A 아님** | **${grid[2].n}** | **${grid[3].n}** |`);
  L.push('');
  L.push('## ★출처와 목소리가 같이 가나');
  L.push('');
  L.push('| 출처 | 자리 | ' + BUCKETS.join(' | ') + ' | A 인 것 | B 인 것 |');
  L.push('|---|---|' + BUCKETS.map(() => '---|').join('') + '---|---|');
  for (const o of origins) {
    const rs = list.filter((r) => r.origin === o);
    L.push(`| ${o} | **${rs.length}** | `
      + BUCKETS.map((b) => rs.filter((r) => r.bucket === b).length).join(' | ')
      + ` | ${rs.filter((r) => r.A).length} | ${rs.filter((r) => r.B).length} |`);
  }
  L.push('');
  const cRows = list.filter((r) => r.origin.startsWith('ⓒ'));
  const aRows = list.filter((r) => r.origin.startsWith('ⓐ'));
  const pct = (rs, f) => (rs.length ? `${((rs.filter(f).length / rs.length) * 100).toFixed(0)}%` : '—');
  L.push(`★**두 축이 같은 답을 주지 않는다** — 축 A 는 ⓐ 이식 ${pct(aRows, (r) => r.A)} · ⓒ 수리 ${pct(cRows, (r) => r.A)},`);
  L.push(`축 B 는 ⓐ 이식 ${pct(aRows, (r) => r.B)} · ⓒ 수리 ${pct(cRows, (r) => r.B)}.`);
  L.push('⇒ ★**어느 축으로 보느냐에 따라 「출처와 목소리가 같이 가나」의 답이 달라진다** — 그것이 이 표의 값이다.');
  L.push('⛔**어느 쪽이 답인지는 안 적는다**(감독 자리).');
  L.push('');
  /* ══ ★대조군 — 잣대가 **감독이 직접 센 아홉**을 재현하나 ══════════════════ */
  const quotes = supervisorQuotes();
  const hitOf = (q) => list.find((r) => r.sentences[0] === q);
  const alive = quotes.filter((q) => hitOf(q));
  const gone = quotes.filter((q) => !hitOf(q));
  const quoted = new Set(alive.map((q) => hitOf(q).key));
  const aInList = list.filter((r) => r.A);
  const extra = aInList.filter((r) => !quoted.has(r.key));
  L.push('## ★대조군 — 감독이 직접 센 **아홉**이 지금 팩에 몇이나 남았나');
  L.push('');
  /* ★★**이 절의 뜻이 `0236` 에서 뒤집혔다.**
   *   `0235` 때는 「아홉이 **전부 팩에 있고 전부 A** 인가」가 물음이었다(잣대의 양성 대조).
   *   `0236` 이 그 자리를 **다시 썼으므로** 이제는 「아홉이 **사라졌는가**」가 값이다.
   *   ⛔던지지 않는다 — **사라진 것이 고침의 증거**다(`0234` 4-a 의 「되돌아간 것이 증거다」와 같은 꼴). */
  L.push(`발주 \`0234\` §1 이 낫표로 인용한 조각 **${quotes.length}** — 지금 팩에 **남은 것 ${alive.length}** · ★**사라진 것 ${gone.length}**.`);
  if (gone.length) {
    L.push('');
    L.push(`★**사라진 ${gone.length} 은 \`0236\` §2 가 다시 쓴 자리다** — ${gone.map((q) => `「${q}」`).join(' · ')}`);
    L.push('⇒ ★**그 자리가 바뀌었다는 증거**이지 잣대가 깨진 것이 아니다.');
  }
  if (alive.length) {
    L.push('');
    L.push(`남은 ${alive.length} 은 **전부 A**(${alive.every((q) => hitOf(q).A) ? '✅' : '⛔아니다'}) ·`
      + ` 그중 B 인 것 **${alive.filter((q) => hitOf(q).B).length}** · 첫 문장 어절 수 `
      + `${[...new Set(alive.map((q) => words(q)))].sort().join('·')}.`);
  }
  L.push('');
  L.push(`⚠️★**자는 44 에서 A 를 ${aInList.length} 센다** — 인용 중 살아 있는 ${alive.length} 보다 **${extra.length} 많다**.`);
  L.push('★**이것이 「형태 잣대는 후보만 낸다」의 값이다** — 감독이 읽어서 고른 것과 형태가 잡는 것은 **같지 않다**.');
  L.push('');
  L.push('| 키 | 출처 | 첫 문장 | 어절 | B | ★인용에 있나 |');
  L.push('|---|---|---|---|---|---|');
  for (const r of aInList) {
    L.push(`| \`${r.key}\` | ${r.origin} | ${r.sentences[0].replace(/\|/g, '\\|')} | ${r.n1} `
      + `| ${r.B ? '✔' : '—'} | ${quoted.has(r.key) ? '✅ 감독이 인용' : '★**자만 잡았다**'} |`);
  }
  L.push('');
  L.push(`★**자만 잡은 ${extra.length}** — ${extra.map((r) => `「${r.sentences[0]}」`).join(' · ')}.`);
  L.push('⛔이것이 **오탐이라는 뜻이 아니다** — 감독이 인용을 **다 적지 않았을 수도** 있다. ★**둘이 다르다는 사실**만 적는다.');
  L.push('');
  /* ★★**분모를 가른다** — 감독은 `0233` 의 **`today` 면 읽기표**를 보고 셌다(그 표 밖은 애초에 안 봤다).
   *   ⇒ 「자만 잡은 것」을 **그 표 안 / 밖**으로 갈라야 「감독이 놓친 것」과 「감독이 안 본 것」이 갈린다. */
  const todayCore = new Set(todayRows().filter((r) => r.axis === 'core')
    .flatMap((r) => ['up', 'rev'].map((o) => `tarot.${r.id}.${o}.core`)));
  const inView = extra.filter((r) => todayCore.has(r.key));
  const outView = extra.filter((r) => !todayCore.has(r.key));
  L.push(`⚠️★**분모를 갈라야 뜻이 선다** — 감독은 \`0233\` 의 **\`today\` 면 읽기표**를 보고 셌다(키 **${todayCore.size}**).`);
  L.push(`자만 잡은 ${extra.length} 중 **그 표 안 ${inView.length}**`
    + `${inView.length ? `(${inView.map((r) => `「${r.sentences[0]}」`).join(' · ')}) — ★**감독이 보고도 안 센 자리**다` : ''} ·`
    + ` **표 밖 ${outView.length}** — ★**감독이 애초에 안 본 자리**다(\`core\` 44 는 그 표보다 넓다).`);
  L.push(`그리고 그 표의 \`core\` 키 ${todayCore.size} 중 A 는 **${list.filter((r) => todayCore.has(r.key) && r.A).length}**.`);
  L.push('');

  for (const b of BUCKETS) {
    L.push(`## ${b} (${by[b].length}) — 목록과 원문`);
    L.push('');
    L.push('| 번호 | 키 | 이름 | 정·역 | 출처 | A | B | 문장 | 원문 |');
    L.push('|---|---|---|---|---|---|---|---|---|');
    for (const r of by[b]) {
      L.push(`| ${r.number} | \`${r.key}\` | ${r.name} | ${r.ori === 'up' ? '정' : '역'} | ${r.origin} `
        + `| ${r.A ? '✔' : '—'} | ${r.B ? '✔' : '—'} | ${r.sentences.length} | ${r.text.replace(/\|/g, '\\|')} |`);
    }
    L.push('');
  }
  L.push('## ⚠️안 본 것 · 잣대의 구멍');
  L.push('');
  L.push(`- ★**체언이 \`요\`/\`다\`/\`죠\` 로 끝나면 A 를 오독한다** — 후보 **${risk.length}** → `
    + `**읽어서 뺀 것 ${readOut}** ⇒ ★**남는 것 ${left.length}**`);
  for (const r of READ_OUT) L.push(`  - ✅ \`${r.key}\` — ${r.why}`);
  for (const r of left) L.push(`  - ⛔\`${r.key}\` — 「${r.first}」 ★**읽어서 확인해야 한다**`);
  if (!risk.length) L.push('  (오독할 자리가 지금은 없다는 뜻이지 **잣대가 옳다는 뜻이 아니다**)');
  L.push('- **뜻·품질·겹침** — 형태로는 못 본다(감독 자리).');
  L.push('- **몇을 다시 쓸까** — ⛔이 자는 답을 안 낸다.');
  L.push('- `vi` · ⓑ **62**(`core` 밖) · 다른 면의 문장.');
  return { L, list, by, grid, origins, risk };
}

if (isMain(import.meta.url)) {
  const out = arg('out', '_workspace/0234');
  const r = report();
  mkdirSync(join(ROOT, out), { recursive: true });
  writeFileSync(join(ROOT, out, 'core-voice.md'), `${r.L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${String(k).padEnd(24)} ${v}`);
  console.log('');
  say('`core` 자리', r.list.length);
  for (const b of BUCKETS) say(`  ${b}`, r.by[b].length);
  console.log('');
  say('A 명사구 종결', r.list.filter((x) => x.A).length);
  say('B 권유·명령', r.list.filter((x) => x.B).length);
  for (const o of r.origins) {
    const rs = r.list.filter((x) => x.origin === o);
    say(`  ${o}`, `${rs.length}  (A ${rs.filter((x) => x.A).length} · B ${rs.filter((x) => x.B).length})`);
  }
  console.log('');
  say('잣대 구멍 후보', r.risk.length);
  say('산출', `${out}/core-voice.md`);
  console.log('');
  console.log('⛔**후보만 냈다 — 한 자도 안 고쳤다.**');
  console.log('');
  console.log('PASS');
}
