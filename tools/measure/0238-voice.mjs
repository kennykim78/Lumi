/**
 * 0238 조건 2-c — ★**앉힌 115 에 잣대를 돌린다**(⛔후보만 · 고치지 않는다).
 *
 * ★★**먼저 두 가지를 등재하고 나서 잰다**(발주가 정한 순서):
 *   ① ★**라벨 9 면제** — `{pillar_*}` 넷 · `{position}` 다섯. ⛔**「A 라서 뺐다」가 아니라
 *      「문장이 아니라서 뺐다」**이다. 면제가 **공허하지 않은지**(그 아홉이 실제로 A 로 걸리는 꼴인지) 같이 든다.
 *   ② ★**후보를 두 통으로** — 「**등재된 꼴**」(수만) · 「**새 꼴**」(전문).
 *      ★사람이 읽는 것은 **새 꼴뿐**이다 ⇒ 후보가 늘어도 **읽는 비용은 안 는다**.
 *
 * ★그 뒤 **문장 100 에 대해서만** A/B 를 **따로** 센다(상수 ② — 한 덩어리로 안 센다):
 *   **A** 첫 문장이 **서술어 없이** 끝나나(명사구 종결) · **B** 마지막 문장이 **권유·명령**인가.
 *
 * ⚠️★**질문 6 도 문장 통이 아니다** — 물음표로 끝나고 **답이 아니라 물음**이라 A/B 축이 안 선다.
 *   ⛔면제가 아니라 **다른 갈래**다(그 사실을 수로 같이 찍는다).
 *
 * ⚠️**안 보는 것**: 문장이 **좋은가**(감독 자리) · 뜻이 겹치나 · `vi` · 걸음의 나머지 115(`0240`).
 *
 * 실행: node tools/measure/0238-voice.mjs [--out=_workspace/0238]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { sentences, hasPredicate, isImperative, words, predicateRisk as coreRisk } from './0234-core-voice.mjs';
import { copy, stepKeys, KINDS } from './0238-order-copy.mjs';
import { material } from './0234-step-material.mjs';
import { CHAPTER09_BEFORE_0253 } from './0253-chapter-pin.mjs';
import { strictKeys } from '../_strict-keys.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

const die = (msg) => { throw new Error(`0238-voice: ${msg}`); };

/**
 * ★**라벨 면제** — ⛔**「A 라서」가 아니라 「문장이 아니라서」**.
 * 기둥 넷은 **칸 이름**이고 카드 자리 다섯은 **자리 이름**이다 — 둘 다 화면에서 **제목**으로 선다.
 * ⚠️면제는 **공허하면 안 된다**: 그 아홉이 실제로 A 로 걸리는 꼴이어야 「빼 준 것」이 뜻이 있다.
 */
export const LABEL_EXEMPT = Object.freeze({
  kind: '라벨',
  why: '기둥 넷은 **칸 이름**, 카드 자리 다섯은 **자리 이름**이다 — 화면에서 **제목**으로 서고 '
    + '**두 마디 문장이 아니다**. ⛔「명사구라서」가 아니라 **「문장이 아니라서」** 뺀다. '
    + '★명사구인 것이 **맞다** — 라벨은 원래 명사구다.',
});

/**
 * ★★**후보의 「꼴」** — 첫 문장의 **종결 형태**. 후보가 늘어도 **읽는 비용이 안 늘게** 갈라 찍는 열쇠다.
 * ⛔꼴을 **좁히지 않는다**(좁히면 진짜 A 도 같이 놓친다 · 발주 §1-ⓒ).
 */
export function shapeOf(first) {
  const s = String(first).replace(/[.?!]$/, '');
  for (const tail of ['자리예요', '세요', '이에요', '예요', '에요', '해요', '어요', '아요', '나요']) {
    if (s.endsWith(tail)) return `…${tail}`;
  }
  return `…${s.slice(-2)}`;
}

/**
 * ★**등재된 꼴** — 읽어서 「A 오독이 아니다」로 확인한 종결 형태. ⛔수만 찍는다.
 * ⚠️등재는 **근거를 확인한다** — 그 꼴이 실제로 후보로 잡혀야 한다(안 잡히면 등재가 썩은 것이다).
 */
export const REGISTERED_SHAPES = Object.freeze([
  {
    shape: '…자리예요',
    why: '★`0236` 이 다시 쓴 `core` 에서 처음 나왔고 `0234-core-voice.READ_OUT` 이 등재했다 — '
      + '끝의 `예요` 는 **서술격 조사**라 명사구 종결이 **아니다**. ⇒ ¬A 가 맞다',
  },
  {
    shape: '…세요',
    why: '**권유문**이다 — `요` 로 끝나지만 체언이 아니다(`0234-core-voice.READ_OUT` 의 `high_priestess` 자리)',
  },
]);

const registered = (shape) => REGISTERED_SHAPES.some((r) => r.shape === shape);

/** 발주 115 → 잰 행. `kind` 는 발주 표의 머리가 정했다(⛔손으로 안 나눈다). */
export function rows(order = copy()) {
  const keys = stepKeys();
  const table = material(400, CHAPTER09_BEFORE_0253).table;   // ★`#` 는 옛 장의 차례(`0253`)
  return [...order.byN.values()].sort((a, b) => a.n - b.n).map((r) => {
    const ss = sentences(r.text);
    const first = ss[0];
    const A = !hasPredicate(first);
    const B = ss.length > 1 && isImperative(ss[ss.length - 1]);
    return {
      ...r,
      key: keys[r.n - 1],
      slot: table[r.n - 1].slot,
      sentences: ss,
      A,
      B,
      n1: words(first),
      shape: shapeOf(first),
      risk: hasPredicate(first) && words(first) <= 2,
    };
  });
}

export function report() {
  const list = rows();
  /* ★**없는 키를 읽으면 터지게** 씌운다(`0056` 규율) — 갈래 이름의 정본은 **발주 표 머리**(`KINDS`)다. */
  const byKind = strictKeys(
    Object.fromEntries(KINDS.map((k) => [k, list.filter((r) => r.kind === k)])),
    KINDS, '0238-voice.byKind',
  );
  const S = byKind['문장'];
  if (!S.length) die('문장 통이 비었다 — 잣대가 공허하다');

  /* ★면제가 **공허하지 않은지** — 라벨 아홉이 실제로 A 로 걸리는 꼴인가. */
  const labelWouldCatch = byKind['라벨'].filter((r) => r.A);
  /* ★질문은 물음표로 끝난다 — 그 사실도 값으로 확인한다. */
  const askMarks = byKind['질문'].filter((r) => /\?$/.test(r.text.trim()));

  const a = S.filter((r) => r.A);
  const b = S.filter((r) => r.B);
  const cand = S.filter((r) => r.risk);
  const known = cand.filter((r) => registered(r.shape));
  const fresh = cand.filter((r) => !registered(r.shape));

  /* ★**등재가 썩었나** — ⚠️첫 판은 「이번 115 의 후보에 없으면 썩었다」로 적었다가 고쳤다.
   *   그 등재는 **`core` 44 축**의 것이고, 이 115 에 안 나오는 것은 **썩음이 아니라 없음**이다.
   *   ⇒ **`core` 쪽에서 살아 있는지**를 따로 확인한다(⛔한 통으로 묻지 않는다). */
  const coreCand = coreRisk().map((r) => shapeOf(sentences(r.first)[0]));
  const stale = REGISTERED_SHAPES
    .filter((x) => !cand.some((r) => r.shape === x.shape) && !coreCand.includes(x.shape))
    .map((x) => x.shape);
  const elsewhere = REGISTERED_SHAPES
    .filter((x) => !cand.some((r) => r.shape === x.shape) && coreCand.includes(x.shape))
    .map((x) => x.shape);

  const L = [];
  L.push('# 앉힌 **115** 에 잣대를 돌린다 (생성물 · `0238` 조건 2-c)');
  L.push('');
  L.push('> `node tools/measure/0238-voice.mjs` 가 만든 **생성물**입니다 — 손으로 고치지 마세요.');
  L.push('> ⛔**후보만 냅니다** · ⛔**한 자도 안 고쳤습니다**.');
  L.push('');
  L.push('## 먼저 — **무엇을 재고 무엇을 안 재나**');
  L.push('');
  L.push('| 갈래 | 수 | 잣대를 대나 |');
  L.push('|---|---|---|');
  L.push(`| **문장** | **${S.length}** | ★**A/B 를 따로 잰다** |`);
  L.push(`| **질문** | **${byKind['질문'].length}** | ⛔안 댄다 — **답이 아니라 물음**이라 A/B 축이 안 선다`
    + `(물음표로 끝나는 것 **${askMarks.length}/${byKind['질문'].length}**) |`);
  L.push(`| ★**라벨** | **${byKind['라벨'].length}** | ⛔**면제** — 아래 |`);
  L.push(`| **합** | **${list.length}** | |`);
  L.push('');
  L.push('### ★라벨 면제 — ⛔「A 라서」가 아니라 **「문장이 아니라서」**');
  L.push('');
  L.push(`> ${LABEL_EXEMPT.why}`);
  L.push('');
  L.push(`★**면제가 공허하지 않다** — 그 아홉 중 **${labelWouldCatch.length}** 이 잣대에 대면 **A 로 걸린다**`);
  L.push(`(${labelWouldCatch.length === byKind['라벨'].length ? '전부' : '일부'}). ⇒ 빼 준 것이 **뜻이 있다**.`);
  L.push('');
  L.push('| # | 슬롯 | 라벨 | A 로 걸리나 |');
  L.push('|---|---|---|---|');
  for (const r of byKind['라벨']) L.push(`| ${r.n} | \`${r.slot}\` | ${r.text} | ${r.A ? '✔ 걸린다' : '⛔안 걸린다'} |`);
  L.push('');
  L.push('## 문장 **100** — 축을 **따로** 센다');
  L.push('');
  L.push('| 축 | 값 |');
  L.push('|---|---|');
  L.push(`| **A** 명사구 종결 | ★**${a.length}** |`);
  L.push(`| **B** 권유·명령 | **${b.length}** |`);
  L.push(`| 2×2 A∧B | ${S.filter((r) => r.A && r.B).length} |`);
  L.push(`| 2×2 A∧¬B | ${S.filter((r) => r.A && !r.B).length} |`);
  L.push(`| 2×2 ¬A∧B | ${S.filter((r) => !r.A && r.B).length} |`);
  L.push(`| 2×2 ¬A∧¬B | ${S.filter((r) => !r.A && !r.B).length} |`);
  L.push('');
  if (a.length) {
    L.push('### ⛔★**A 인 문장**(0 이어야 한다)');
    L.push('');
    for (const r of a) L.push(`- #${r.n} \`${r.slot}\` — ${r.text}`);
    L.push('');
  } else {
    L.push('★**A 인 문장 0** — 앉힌 100 중 명사구로 끝나는 첫 문장이 없다.');
    L.push('');
  }
  L.push('## ★후보를 **두 통으로** — 사람은 **새 꼴만** 읽는다');
  L.push('');
  L.push(`「짧고 서술어로 끝나는 첫 문장」 후보 **${cand.length}** = 등재된 꼴 **${known.length}** + ★**새 꼴 ${fresh.length}**`);
  L.push('');
  L.push('| 꼴 | 등재 | 수 | 왜 |');
  L.push('|---|---|---|---|');
  for (const x of REGISTERED_SHAPES) {
    L.push(`| \`${x.shape}\` | ✅ | ${cand.filter((r) => r.shape === x.shape).length} | ${x.why} |`);
  }
  const freshShapes = [...new Set(fresh.map((r) => r.shape))];
  for (const s of freshShapes) L.push(`| \`${s}\` | ★**새 꼴** | ${fresh.filter((r) => r.shape === s).length} | ⛔**읽어야 한다** |`);
  L.push('');
  if (fresh.length) {
    L.push('### ★★새 꼴 — **전문**(사람이 읽는 것은 여기뿐)');
    L.push('');
    L.push('| # | 슬롯 | 꼴 | 첫 문장 | 전문 |');
    L.push('|---|---|---|---|---|');
    for (const r of fresh) L.push(`| ${r.n} | \`${r.slot}\` | \`${r.shape}\` | ${r.sentences[0]} | ${r.text.replace(/\|/g, '\\|')} |`);
    L.push('');
  } else {
    L.push('★**새 꼴 0** — 후보가 전부 등재된 꼴이다. ⇒ 읽을 것이 없다(그래서 이 갈래가 값이다).');
    L.push('');
  }
  if (elsewhere.length) {
    L.push(`★**이번 115 에는 없지만 \`core\` 44 에서 살아 있는 꼴 ${elsewhere.length}** — `
      + `${elsewhere.map((s) => `\`${s}\``).join(' · ')}`);
    L.push('⛔**「썩었다」가 아니다** — 등재는 **`core` 축**의 것이고 이 115 에 **안 나올 뿐**이다.');
    L.push('★「이 표에 없다」와 「어디에도 없다」는 다른 말이다.');
    L.push('');
  }
  if (stale.length) {
    L.push(`⚠️★**어디에도 안 나오는 등재 ${stale.length}** — ${stale.map((s) => `\`${s}\``).join(' · ')}`);
    L.push('★**이것이 썩은 등재다**(`core` 에도 이 115 에도 없다) — 지울지는 감독 자리다.');
    L.push('');
  }
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- **문장이 좋은가 · 뜻이 겹치나** — 형태로는 못 본다(감독 자리).');
  L.push('- **질문 6** 과 **라벨 9** — 축이 안 서거나 문장이 아니다.');
  L.push('- `vi` · 걸음의 **나머지 115**(궁합 · 보드 — `0240`).');
  return { L, list, byKind, a, b, cand, known, fresh, stale, elsewhere, labelWouldCatch, askMarks };
}

if (isMain(import.meta.url)) {
  const out = arg('out', '_workspace/0238');
  const r = report();
  mkdirSync(join(ROOT, out), { recursive: true });
  writeFileSync(join(ROOT, out, 'voice-115.md'), `${r.L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${String(k).padEnd(28)} ${v}`);
  console.log('');
  say('앉힌 자리', r.list.length);
  for (const k of KINDS) say(`  ${k}`, r.byKind[k].length);
  console.log('');
  say('★문장 100 중 A', r.a.length);
  say('   문장 100 중 B', r.b.length);
  console.log('');
  /* ⛔대괄호 문자열로 읽지 않는다 — 갈래 이름은 `KINDS` 가 정본이고, 바뀌면 그 자리에서 터져야 한다. */
  const [, ASK, LABEL] = KINDS;
  say('★라벨 면제가 공허한가', `${r.labelWouldCatch.length}/${r.byKind[LABEL].length} 이 A 로 걸린다 → ${r.labelWouldCatch.length ? '**공허하지 않다**' : '⛔공허하다'}`);
  say('질문이 물음표로 끝나나', `${r.askMarks.length}/${r.byKind[ASK].length}`);
  console.log('');
  say('후보', `${r.cand.length} = 등재된 꼴 ${r.known.length} + ★새 꼴 ${r.fresh.length}`);
  if (r.elsewhere.length) say('등재된 꼴(core 에 살아 있다)', r.elsewhere.join(' '));
  if (r.stale.length) say('⚠️★썩은 등재(어디에도 없다)', r.stale.join(' '));
  say('산출', `${out}/voice-115.md`);
  console.log('');
  console.log('⛔**후보만 냈다 — 한 자도 안 고쳤다.**');
  console.log('');
  console.log(r.a.length ? 'FAIL' : 'PASS');
  process.exit(r.a.length ? 1 : 0);
}
