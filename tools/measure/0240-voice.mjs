/**
 * 0240 조건 2-e — ★**앉힌 115 에 잣대를 돌린다**(⛔후보만 · 고치지 않는다).
 *
 * ★★**이번엔 통이 다르다**(`0238` 과 갈래 이름이 갈린다):
 *   **문장 100** · **질문 10** · ★**배지 5**(`{score}` · 낱말 · ⛔숫자 금지).
 *   ⇒ **A 잣대는 105 에**(문장 + 배지) 걸린다 — 발주가 그렇게 정했다.
 *
 * ★★**질문 10 의 「면제」가 공허한지 먼저 묻는다** — ⛔면제라고 적어 두고 **아무 일도 안 하면**
 *   그것은 잣대가 아니라 **장식**이다. ⇒ **도로 대면 몇이 걸리나**를 값으로 낸다.
 *   **0 이면 면제가 공허하다** ⇒ ★그 사실을 크게 적고 **면제를 지운다**(발주 §4 가 시킨 처분).
 *   ⚠️`0238` 의 라벨 면제와 **반대 결과**일 수 있다 — 거긴 9/9 가 걸려서 뜻이 있었다.
 *
 * ★후보는 **두 통으로**(`0238` 과 같다): 「**등재된 꼴**」(수만) · 「**새 꼴**」(전문).
 *
 * ⚠️**안 보는 것**: 문장이 **좋은가**(감독 자리) · 뜻이 겹치나 · `vi` ·
 *   ★**보드 렌즈 셋의 이름**(09장이 안 준다 — `0240-lens-note` 가 등재한다).
 *
 * 실행: node tools/measure/0240-voice.mjs [--out=_workspace/0240]
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { sentences, hasPredicate, isImperative, words, predicateRisk as coreRisk } from './0234-core-voice.mjs';
import { shapeOf, REGISTERED_SHAPES } from './0238-voice.mjs';
import { copy, stepKeys, KINDS } from './0240-order-copy.mjs';
import { material } from './0234-step-material.mjs';
import { CHAPTER09_BEFORE_0253 } from './0253-chapter-pin.mjs';
import { strictKeys } from '../_strict-keys.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

const die = (msg) => { throw new Error(`0240-voice: ${msg}`); };

/** ★**A 잣대를 대는 갈래** — 발주가 정했다(문장 + 배지). ⛔손으로 안 고른다. */
export const RULED_KINDS = Object.freeze(['문장', '배지']);

/**
 * ★**질문 면제** — 물음표로 끝나고 **답이 아니라 물음**이라 A 축이 안 선다.
 * ⚠️★**이 면제는 공허할 수 있다** — 도로 대도 걸리는 것이 없으면 **아무 일도 안 한 것**이다.
 *   그때는 ⛔등재로 남기지 말고 **지운다**(발주 §4).
 */
export const ASK_EXEMPT = Object.freeze({
  kind: '질문',
  why: '물음표로 끝나고 **답이 아니라 물음**이라 「첫 문장이 서술어 없이 끝나나」가 물어지지 않는다',
});

const registered = (shape) => REGISTERED_SHAPES.some((r) => r.shape === shape);

/** 발주 115 → 잰 행. `kind` 는 발주 표의 머리가 정했다(⛔손으로 안 나눈다). */
export function rows(order = copy()) {
  const keys = stepKeys();
  const table = material(400, CHAPTER09_BEFORE_0253).table;   // ★`#` 는 옛 장의 차례(`0253`)
  return [...order.byN.values()].sort((a, b) => a.n - b.n).map((r) => {
    const ss = sentences(r.text);
    const first = ss[0];
    return {
      ...r,
      key: keys[r.n - 1],
      slot: table[r.n - 1].slot,
      sentences: ss,
      A: !hasPredicate(first),
      B: isImperative(ss[ss.length - 1]),
      n1: words(first),
      shape: shapeOf(first),
      risk: hasPredicate(first) && words(first) <= 2,
      hasMark: /\?/.test(r.text),
    };
  });
}

export function report() {
  const list = rows();
  /* ★**없는 키를 읽으면 터지게** 씌운다(`0056` 규율) — 갈래 이름의 정본은 **발주 표 머리**(`KINDS`)다. */
  const byKind = strictKeys(
    Object.fromEntries(KINDS.map((k) => [k, list.filter((r) => r.kind === k)])),
    KINDS, '0240-voice.byKind',
  );
  const [SENT, ASK, BADGE] = KINDS;
  const ruled = list.filter((r) => RULED_KINDS.includes(r.kind));
  if (ruled.length !== byKind[SENT].length + byKind[BADGE].length) die('잣대를 대는 통이 안 맞는다');
  if (!ruled.length) die('잣대를 대는 통이 비었다 — 잣대가 공허하다');

  /* ★면제가 **공허한가** — 질문을 **도로 대면** 몇이 A 로 걸리나. */
  const askWouldCatch = byKind[ASK].filter((r) => r.A);
  const askMarks = byKind[ASK].filter((r) => /\?$/.test(r.text.trim()));
  const exemptVacuous = askWouldCatch.length === 0;
  /* ⛔물음표는 **질문 통에만** 있어야 한다(발주 2-f 의 `?` 0). */
  const strayMarks = ruled.filter((r) => r.hasMark);

  const a = ruled.filter((r) => r.A);
  const b = ruled.filter((r) => r.B);
  const cand = ruled.filter((r) => r.risk);
  const known = cand.filter((r) => registered(r.shape));
  const fresh = cand.filter((r) => !registered(r.shape));

  const coreCand = coreRisk().map((r) => shapeOf(sentences(r.first)[0]));
  const stale = REGISTERED_SHAPES
    .filter((x) => !cand.some((r) => r.shape === x.shape) && !coreCand.includes(x.shape))
    .map((x) => x.shape);
  const elsewhere = REGISTERED_SHAPES
    .filter((x) => !cand.some((r) => r.shape === x.shape) && coreCand.includes(x.shape))
    .map((x) => x.shape);

  const L = [];
  L.push('# 앉힌 **115** 에 잣대를 돌린다 (생성물 · `0240` 조건 2-e)');
  L.push('');
  L.push('> `node tools/measure/0240-voice.mjs` 가 만든 **생성물**입니다 — 손으로 고치지 마세요.');
  L.push('> ⛔**후보만 냅니다** · ⛔**한 자도 안 고쳤습니다**.');
  L.push('');
  L.push('## 먼저 — **무엇을 재고 무엇을 안 재나**');
  L.push('');
  L.push('| 갈래 | 수 | 잣대를 대나 |');
  L.push('|---|---|---|');
  L.push(`| **문장** | **${byKind[SENT].length}** | ★**A/B 를 따로 잰다** |`);
  L.push(`| ★**배지** | **${byKind[BADGE].length}** | ★**댄다** — 발주가 「A 잣대는 105 에」라고 정했다 |`);
  L.push(`| **질문** | **${byKind[ASK].length}** | ⛔면제 — 아래(물음표로 끝나는 것 **${askMarks.length}/${byKind[ASK].length}**) |`);
  L.push(`| **합** | **${list.length}** | 잣대를 대는 것 **${ruled.length}** |`);
  L.push('');
  L.push('### ★★질문 면제 — **공허한가**');
  L.push('');
  L.push(`> ${ASK_EXEMPT.why}`);
  L.push('');
  if (exemptVacuous) {
    L.push(`⛔★★**면제가 공허하다** — 그 ${byKind[ASK].length} 을 **도로 잣대에 대도 걸리는 것이 0** 이다.`);
    L.push('⇒ ★**면제가 아무 일도 안 한다.** `0238` 의 라벨 면제와 **반대다**(거긴 9/9 가 걸려서 뜻이 있었다).');
    L.push('★**그래서 등재로 남기지 않는다** — 잣대를 115 전부에 대도 **값이 같다**(아래 표가 그 사실을 든다).');
  } else {
    L.push(`★**면제가 공허하지 않다** — 그 ${byKind[ASK].length} 중 **${askWouldCatch.length}** 이 잣대에 대면 A 로 걸린다.`);
  }
  L.push('');
  L.push('| # | 슬롯 | 질문 | 도로 대면 A 인가 |');
  L.push('|---|---|---|---|');
  for (const r of byKind[ASK]) L.push(`| ${r.n} | \`${r.slot}\` | ${r.text} | ${r.A ? '✔ 걸린다' : '⛔안 걸린다'} |`);
  L.push('');
  L.push(`## 잣대를 댄 **${ruled.length}**(문장 ${byKind[SENT].length} + 배지 ${byKind[BADGE].length}) — 축을 **따로** 센다`);
  L.push('');
  L.push('| 축 | 값 | (문장만) | (배지만) |');
  L.push('|---|---|---|---|');
  L.push(`| **A** 명사구 종결 | ★**${a.length}** | ${a.filter((r) => r.kind === SENT).length} | ${a.filter((r) => r.kind === BADGE).length} |`);
  L.push(`| **B** 권유·명령 | **${b.length}** | ${b.filter((r) => r.kind === SENT).length} | ${b.filter((r) => r.kind === BADGE).length} |`);
  L.push(`| 2×2 A∧B | ${ruled.filter((r) => r.A && r.B).length} | | |`);
  L.push(`| 2×2 ¬A∧¬B | ${ruled.filter((r) => !r.A && !r.B).length} | | |`);
  L.push('');
  L.push(`★**115 전부에 대면** — A **${list.filter((r) => r.A).length}** · B **${list.filter((r) => r.B).length}**`
    + `${exemptVacuous ? '(⇒ 105 와 **같다** — 면제가 공허하다는 뜻이다)' : ''}.`);
  L.push('');
  if (a.length) {
    L.push('### ⛔★**A 인 것**(0 이어야 한다)');
    L.push('');
    for (const r of a) L.push(`- #${r.n} \`${r.slot}\` (${r.kind}) — ${r.text}`);
    L.push('');
  } else {
    L.push('★**A 인 것 0** — 잣대를 댄 105 중 명사구로 끝나는 첫 문장이 없다.');
    L.push('');
  }
  if (b.length) {
    L.push('### **B 인 것**(권유·명령 — 0 이어야 하는 축이 아니다)');
    L.push('');
    for (const r of b) L.push(`- #${r.n} \`${r.slot}\` — ${r.text}`);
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
    L.push('| # | 슬롯 | 갈래 | 꼴 | 전문 |');
    L.push('|---|---|---|---|---|');
    for (const r of fresh) L.push(`| ${r.n} | \`${r.slot}\` | ${r.kind} | \`${r.shape}\` | ${r.text.replace(/\|/g, '\\|')} |`);
    L.push('');
    L.push('⚠️★**배지는 원래 낱말이다** — 짧다는 것이 **결함이 아니다**. 이 통에 드는 것이 맞고,');
    L.push('읽어야 할 물음은 **「명사구로 끝나나」**뿐이다(위 A 표가 그 답이다).');
    L.push('');
  } else {
    L.push('★**새 꼴 0** — 후보가 전부 등재된 꼴이다.');
    L.push('');
  }
  if (strayMarks.length) {
    L.push(`⛔★**물음표가 질문 통 밖에 ${strayMarks.length}** — ${strayMarks.map((r) => `#${r.n}`).join(' · ')}`);
    L.push('');
  } else {
    L.push('★**물음표는 질문 통에만 있다**(문장·배지 105 안에 `?` **0**).');
    L.push('');
  }
  if (elsewhere.length) {
    L.push(`★**이번 115 에는 없지만 \`core\` 44 에서 살아 있는 꼴 ${elsewhere.length}** — `
      + `${elsewhere.map((s) => `\`${s}\``).join(' · ')}`);
    L.push('⛔**「썩었다」가 아니다** — 등재는 **`core` 축**의 것이고 이 115 에 **안 나올 뿐**이다.');
    L.push('');
  }
  if (stale.length) {
    L.push(`⚠️★**어디에도 안 나오는 등재 ${stale.length}** — ${stale.map((s) => `\`${s}\``).join(' · ')}`);
    L.push('★**이것이 썩은 등재다** — 지울지는 감독 자리다.');
    L.push('');
  }
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- **문장이 좋은가 · 뜻이 겹치나** — 형태로는 못 본다(감독 자리).');
  L.push('- **질문 10** — 축이 안 선다(그리고 그 면제는 **공허하다** · 위).');
  L.push('- ★**보드 렌즈 셋의 이름** — 09장이 안 준다(`0240-lens-note` 가 등재한다).');
  L.push('- `vi` — 뼈대 없음.');
  return {
    L, list, byKind, ruled, a, b, cand, known, fresh, stale, elsewhere,
    askWouldCatch, askMarks, exemptVacuous, strayMarks,
  };
}

if (isMain(import.meta.url)) {
  const out = arg('out', '_workspace/0240');
  const r = report();
  mkdirSync(join(ROOT, out), { recursive: true });
  writeFileSync(join(ROOT, out, 'voice-115.md'), `${r.L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  const [, ASK] = KINDS;
  console.log('');
  say('앉힌 자리', r.list.length);
  for (const k of KINDS) say(`  ${k}`, r.byKind[k].length);
  console.log('');
  say(`★잣대를 댄 것(${RULED_KINDS.join('+')})`, r.ruled.length);
  say('   그중 A', r.a.length);
  say('   그중 B', r.b.length);
  console.log('');
  say('★질문 면제가 공허한가', `${r.askWouldCatch.length}/${r.byKind[ASK].length} 이 A 로 걸린다 → ${r.exemptVacuous ? '⛔**공허하다**(면제를 안 남긴다)' : '**공허하지 않다**'}`);
  say('질문이 물음표로 끝나나', `${r.askMarks.length}/${r.byKind[ASK].length}`);
  say('물음표가 105 안에', `${r.strayMarks.length}  (0 이라야 한다)`);
  console.log('');
  say('후보', `${r.cand.length} = 등재된 꼴 ${r.known.length} + ★새 꼴 ${r.fresh.length}`);
  if (r.elsewhere.length) say('등재된 꼴(core 에 살아 있다)', r.elsewhere.join(' '));
  if (r.stale.length) say('⚠️★썩은 등재(어디에도 없다)', r.stale.join(' '));
  say('산출', `${out}/voice-115.md`);
  console.log('');
  console.log('⛔**후보만 냈다 — 한 자도 안 고쳤다.**');
  console.log('');
  const bad = r.a.length || r.strayMarks.length;
  console.log(bad ? 'FAIL' : 'PASS');
  process.exit(bad ? 1 : 0);
}
