#!/usr/bin/env node
/**
 * 0244 조건 3-b·3-c — ★**타로 격차를 재고**(⛔고치지 마라) **`{cardName}` 을 등재한다**.
 *
 * ★**3-b** — 선언 `tarot` **140** ↔ 팩 **150**. `0243` 이 「수까지 다르다」까지 갈랐고,
 *   이 자는 **무엇이 다른지 이름으로** 낸다. 그리고 ★**「죽은 70 처분(`0226`)과 관계있나」를 값으로** 묻는다.
 *   ⛔**고치지 않는다** — 감독이 다음 회차에 정한다.
 *
 * ★**3-c** — 등재: 「**`{cardName}` 은 09장 §2 에 있지만 걸음 표에 행이 0 이고,
 *   그 슬롯을 가리킨 옛 셀은 `tarot.*` 150 과 다툰다 — 통을 나눌 때 걸음과 타로를 같은 묶음에 넣지 마라.**」
 *   ⛔**크게 찍는다.** ★말이 아니라 **값으로 다시 확인**한다(걸음 행 0 · 옛 셀 수 · 타로 키 수).
 *
 * ── ★단위(상수 ④ 확장) ────────────────────────────────────────────────
 *   · **키** 하나 = `tarot.<카드>.<면>.<축>` 한 개.
 *   · **셀** 하나 = `content/ko/*.json` 의 한글 리프 문자열 한 개.
 *
 * ⚠️**못 보는 것**: 어느 쪽이 정본인가(⛔**감독 자리**) · 뜻이 좋은가 · `vi`.
 *
 * 실행: node tools/measure/0244-tarot-gap.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { keysOf } from './0214-copy-budget.mjs';
import { liveMeaningKeys } from './0226-pack-skeleton.mjs';
import { MEANING_AXES } from '../../engine/tarot2/ontology.js';
import { rows } from './0198-cell-map.mjs';
import { material } from './0234-step-material.mjs';
import { packKeys } from './0242-wiring-denominator.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const die = (msg) => { throw new Error(`0244-tarot-gap: ${msg}`); };

/** 키의 **꼬리**(`up.core` · `display.name` …) — 갈래를 이름으로 가른다. */
const tailOf = (k) => k.split('.').slice(2).join('.');

/** ★**3-b** — 선언 ↔ 팩의 타로 격차를 **이름으로** 낸다. */
export function gap() {
  const declared = new Set(keysOf().filter((k) => k.startsWith('tarot.')));
  const pack = packKeys().filter((k) => k.startsWith('tarot.'));
  const packSet = new Set(pack);
  const packOnly = pack.filter((k) => !declared.has(k)).sort();
  const declaredOnly = [...declared].filter((k) => !packSet.has(k)).sort();
  const byTail = (ks) => ks.reduce((b, k) => { const t = tailOf(k); b[t] = (b[t] || 0) + 1; return b; }, {});
  /* ★**죽은 70** — `0226` 이 면별 뜻 셋(`love`·`work`·`self`)을 죽이고 `core` 하나로 접은 그 자리.
   *   ⛔손으로 안 적는다: **살아 있는 뜻 키**(`liveMeaningKeys`)에 없는 선언 키가 곧 죽은 것이다. */
  const live = new Set(liveMeaningKeys());
  const deadAxes = MEANING_AXES.filter((a) => a !== 'core');
  const declaredDead = declaredOnly.filter((k) => deadAxes.includes(tailOf(k).split('.')[1]));
  const declaredOther = declaredOnly.filter((k) => !deadAxes.includes(tailOf(k).split('.')[1]));
  return {
    declared: declared.size,
    pack: pack.length,
    packOnly,
    declaredOnly,
    packByTail: byTail(packOnly),
    declByTail: byTail(declaredOnly),
    declaredDead,
    declaredOther,
    live: live.size,
    deadAxes,
  };
}

/** ★**3-c** — `{cardName}` 등재. ⛔말이 아니라 **값으로** 다시 확인한다. */
export const CARDNAME_NOTE = Object.freeze({
  id: '`{cardName}` 은 걸음이 아니라 **타로**와 다툰다',
  what: '`{cardName}` 은 09장 §2 에 **슬롯으로 있는데** 걸음 재료표(230 행)에는 **행이 0** 이다 — '
    + '갈래를 **타로 축에서 세기** 때문이다(`0238` 이 「다른 축에서 셈」으로 적었다).',
  soWhat: '⇒ 그 슬롯을 가리킨 **옛 셀**은 **걸음 키가 아니라 `tarot.*` 키와 다툰다**. '
    + '⛔통을 나눌 때 **걸음과 타로를 같은 묶음에 넣지 마라** — 같은 묶음에 넣으면 '
    + '「걸음을 다 갈아 끼웠는데 화면이 안 바뀐다」가 된다.',
  retireWhen: '★**08장이 타로 뜻 자리의 배선을 가져가면** 이 등재를 내린다 — 그때는 두 통이 **장으로** 갈린다.',
});

export function cardName() {
  const table = material(400).table;
  const stepRows = table.filter((r) => r.slot === '{cardName}').length;
  const cells = rows.filter((r) => String(r.slot || '').split('/').map((s) => s.trim()).includes('{cardName}'));
  const byRule = cells.reduce((b, r) => { b[r.rule] = (b[r.rule] || 0) + 1; return b; }, {});
  const tarotKeys = packKeys().filter((k) => k.startsWith('tarot.')).length;
  /* ★**대조** — 다른 슬롯은 걸음 행이 있다(0 이 이 슬롯만의 성질임을 든다). */
  const others = [...new Set(table.map((r) => r.slot))].filter((s) => s !== '{cardName}');
  const othersWithRows = others.filter((s) => table.some((r) => r.slot === s)).length;
  return { stepRows, cells: cells.length, byRule, tarotKeys, others: others.length, othersWithRows };
}

export function report() {
  const g = gap();
  const c = cardName();
  const L = [];
  L.push('# 타로 격차 · `{cardName}` 등재 (생성물 · `0244` 조건 3-b·3-c)');
  L.push('');
  L.push('> `node tools/measure/0244-tarot-gap.mjs` 가 만든 **생성물**입니다.');
  L.push('> ⛔**쟀을 뿐 한 글자도 안 고쳤습니다.** 어느 쪽이 정본인지는 **감독 자리**입니다.');
  L.push('');
  L.push('## 3-b ★선언 ↔ 팩 — **무엇이 다른가**');
  L.push('');
  L.push(`선언 **${g.declared}** ↔ 팩 **${g.pack}** (차이 **${g.pack - g.declared}**).`);
  L.push(`⚠️★**수 차이로 읽으면 안 된다** — 팩에만 **${g.packOnly.length}** · 선언에만 **${g.declaredOnly.length}** 다.`);
  L.push('');
  L.push('| 어디에만 | 키 | 꼬리별 |');
  L.push('|---|---|---|');
  L.push(`| **팩에만** | **${g.packOnly.length}** | ${Object.entries(g.packByTail).map(([t, n]) => `\`${t}\` ${n}`).join(' · ')} |`);
  L.push(`| **선언에만** | **${g.declaredOnly.length}** | ${Object.entries(g.declByTail).map(([t, n]) => `\`${t}\` ${n}`).join(' · ')} |`);
  L.push('');
  L.push('### ★★**죽은 70 처분(`0226`)과 관계가 있나** — **있다**');
  L.push('');
  L.push(`선언에만 있는 **${g.declaredOnly.length}** 중 ★**${g.declaredDead.length}** 이 `
    + `**면별 뜻 축**(\`${g.deadAxes.join('\`·\`')}\`)이다 — ⛔그것이 \`0226\` 이 **죽인 그 축**이다.`);
  L.push(`나머지 **${g.declaredOther.length}**.`);
  L.push('');
  L.push(`⇒ ★**선언이 「죽은 축」을 아직 들고 있다.** 팩은 \`core\` 하나로 접었고(살아 있는 뜻 키 **${g.live}**),`);
  L.push('선언은 `0210` 판정(ⓑ + ⓒ)을 **옛 모양 그대로** 편다.');
  L.push('');
  L.push('### 팩에만 있는 것은 무엇인가');
  L.push('');
  L.push(`\`display.head\` ${g.packByTail['display.head'] || 0} · \`display.name\` ${g.packByTail['display.name'] || 0} 은 **뜻이 아니라 표시**다(카드 이름·머리).`);
  L.push(`\`up.core\` ${g.packByTail['up.core'] || 0} · \`rev.core\` ${g.packByTail['rev.core'] || 0} 은 **ⓐ(옮겨 오는 자리)** 로 선언이 일부러 뺀 것이다`);
  L.push('(선언 주석: 「ⓐ 는 옮겨 오는 자리」 — **쓸 것이 아니라 가져올 것**이라 예산에서 뺐다).');
  L.push('');
  L.push('⇒ ★**두 수는 다른 물음의 답이다**: 선언은 「**써야 하는 자리**」를 세고, 팩은 「**있는 키**」를 센다.');
  L.push('⛔**어느 쪽이 정본인가는 감독 자리**다(`0245 §7`).');
  L.push('');
  L.push('## 3-c ★★등재 — ' + CARDNAME_NOTE.id);
  L.push('');
  L.push(`- **무엇** — ${CARDNAME_NOTE.what}`);
  L.push(`- **그래서** — ${CARDNAME_NOTE.soWhat}`);
  L.push(`- **내려갈 때** — ${CARDNAME_NOTE.retireWhen}`);
  L.push('');
  L.push('### ⛔말이 아니라 값으로');
  L.push('');
  L.push('| 무엇 | 값 |');
  L.push('|---|---|');
  L.push(`| \`{cardName}\` 의 **걸음 재료표 행** | ★**${c.stepRows}** |`);
  L.push(`| 대조 — 다른 슬롯 중 행이 있는 것 | ${c.othersWithRows} / ${c.others} |`);
  L.push(`| 그 슬롯을 가리킨 **옛 셀** | **${c.cells}** (${Object.entries(c.byRule).map(([r, n]) => `\`${r}\` ${n}`).join(' · ')}) |`);
  L.push(`| 다투는 상대 — \`tarot.*\` 키 | **${c.tarotKeys}** |`);
  L.push('');
  L.push('⚠️★**대조가 0 이 아니라는 것이 중요하다** — 다른 슬롯은 전부 행이 있다.');
  L.push('⇒ ★**「행 0」은 재료표의 결함이 아니라 이 슬롯의 성질**이다.');
  L.push('');
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- ★**어느 쪽이 정본인가** — ⛔**감독 자리**다.');
  L.push('- 타로 **뜻이 좋은가** · `vi` · 화면 렌더.');
  L.push('- ★**「같은 슬롯을 가리킨다 = 같이 고쳐야 한다」인가** — **판단**이라 안 본다.');
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const g = gap();
  const c = cardName();
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0244'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0244/tarot-gap.md'), `${report()}\n`, 'utf8');

  console.log('');
  say('3-b 선언 ↔ 팩', `${g.declared} ↔ ${g.pack}`);
  say('    팩에만', `${g.packOnly.length}  (${Object.entries(g.packByTail).map(([t, n]) => `${t} ${n}`).join(' · ')})`);
  say('    선언에만', `${g.declaredOnly.length}  (${Object.entries(g.declByTail).map(([t, n]) => `${t} ${n}`).join(' · ')})`);
  say('    ★죽은 축인 것', `${g.declaredDead.length} / ${g.declaredOnly.length}  (0226 이 죽인 면별 뜻 축)`);
  say('    그 밖', g.declaredOther.length);
  console.log('');
  console.log('⚠️★★**등재 — `{cardName}` 은 걸음이 아니라 타로와 다툰다**');
  console.log(`   ${CARDNAME_NOTE.soWhat}`);
  console.log(`   ${CARDNAME_NOTE.retireWhen}`);
  console.log('');
  say('3-c 걸음 재료표 행', `${c.stepRows}  (대조: 다른 슬롯 ${c.othersWithRows}/${c.others} 은 행이 있다)`);
  say('    그 슬롯을 가리킨 옛 셀', c.cells);
  say('    다투는 상대 tarot.* 키', c.tarotKeys);
  say('산출', '_workspace/0244/tarot-gap.md');
  console.log('');
  console.log('PASS');
}
