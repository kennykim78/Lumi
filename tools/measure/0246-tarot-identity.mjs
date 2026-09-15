#!/usr/bin/env node
/**
 * 0246 조건 3 — ★**선언에서 죽은 70 을 내리고 항등을 자로 세운다**.
 *
 * ★**3-a** — `0214-copy-budget.keysOf()` 가 타로 뜻 키를 **`liveMeaningKeys` 축으로** 거른다(⛔손 목록 0).
 *   던질 것: 내린 키 **수** · 남은 선언 **수** · ★항등 **`팩 150 = 선언 + 표시 44 + ⓐ 36`** 이 닫히는가.
 *   ★**내린 수를 손으로 안 적는다** — `keysOf({ dropDead: false })` 가 **옛 선언을 다시 낸다**(옛 측정기를 남긴다).
 * ★**3-b** — 항등이 어긋나는 **세 길**을 **각각** 묻는다:
 *   ① 죽은 축이 되살아난다(선언에 `deadMeaningKeys` 가 든다) ·
 *   ② `display` 를 뜻으로 센다(선언에 `display.*` 가 든다) ·
 *   ③ ⓐ 가 예산 안으로 들어온다(선언에 옮겨 오는 `core` 가 든다).
 *   ⚠️★**합만 보면 한 길이 들어오고 다른 것이 나가도 닫힌다** — 그래서 길마다 자가 **따로** 있다(시험이 뮤테이션으로 보인다).
 * ★**3-c** — 남은 이름 축(`tarot`)이 이 뒤에 어떻게 되는지 **값으로**.
 *
 * ── ★단위(상수 ④) ─────────────────────────────────────────────────────
 *   · **키** 하나 = `tarot.<카드>.<up|rev>.<축>` 또는 `tarot.<카드>.display.<name|head>` 한 개.
 *   · **선언** = 「써야 하는 자리」(`keysOf`) · **팩** = 「있는 키」(`content/ko/_v2/tarot.json` 디스크).
 *
 * ⚠️**못 보는 것**: 뜻이 좋은가 · `vi` · 08장 §1 표가 옳은가(감독 장) · ⓐ 36 을 **실제로 옮겼나**(이식 회차의 일).
 *
 * 실행: node tools/measure/0246-tarot-identity.mjs
 */
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { keysOf } from './0214-copy-budget.mjs';
import { packKeys } from './0242-wiring-denominator.mjs';
import { liveMeaningKeys, deadMeaningKeys } from './0226-pack-skeleton.mjs';
import { CONFIRMED_C } from './0210-tarot-keymap.mjs';
import { MAJORS } from '../../engine/tarot2/ontology.js';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const isTarot = (k) => k.startsWith('tarot.');
const partOf = (k) => k.split('.')[2];             // up | rev | display

/** ⓐ `core` — 옛 팩에서 **옮겨 오는** 자리(ⓒ 여덟을 뺀 `core`). ⛔손 목록 0: `CONFIRMED_C` 에서 읽는다. */
export function aCoreKeys() {
  const c = new Set(CONFIRMED_C.map(([id, axis]) => `tarot.${id}.${axis === 'upright' ? 'up' : 'rev'}.core`));
  const out = [];
  for (const card of MAJORS) {
    for (const side of ['up', 'rev']) {
      const k = `tarot.${card.id}.${side}.core`;
      if (!c.has(k)) out.push(k);
    }
  }
  return out;
}

/**
 * ★★**항등과 세 길.**
 * @param {{declared?:string[], pack?:string[]}} [o] 시험은 **합성 선언**을 먹여 길마다 뮤테이션한다.
 */
export function identity({ declared = keysOf().filter(isTarot), pack = packKeys().filter(isTarot) } = {}) {
  const P = new Set(pack);
  const dead = new Set(deadMeaningKeys());
  const aCore = new Set(aCoreKeys());
  const display = pack.filter((k) => partOf(k) === 'display');
  const aCorePack = pack.filter((k) => aCore.has(k));
  const sum = declared.length + display.length + aCorePack.length;
  const paths = {
    deadRevived: declared.filter((k) => dead.has(k)),
    displayAsMeaning: declared.filter((k) => partOf(k) === 'display'),
    aInBudget: declared.filter((k) => aCore.has(k)),
  };
  return {
    pack: pack.length,
    declared: declared.length,
    display: display.length,
    aCore: aCorePack.length,
    sum,
    closes: sum === pack.length,
    declaredInPack: declared.filter((k) => P.has(k)).length,
    declaredOnly: declared.filter((k) => !P.has(k)),
    packOnly: pack.filter((k) => !declared.includes(k)),
    live: liveMeaningKeys().length,
    dead: dead.size,
    paths,
    pathsOpen: Object.entries(paths).filter(([, v]) => v.length).map(([k]) => k),
  };
}

/** ★**3-a** — 내린 키. `keysOf({ dropDead: false })` 가 옛 선언(모양 그대로)을 다시 낸다. */
export function dropped() {
  const before = keysOf({ dropDead: false }).filter(isTarot);
  const after = keysOf().filter(isTarot);
  const A = new Set(after);
  const B = new Set(before);
  const dead = new Set(deadMeaningKeys());
  const gone = before.filter((k) => !A.has(k));
  return {
    before: before.length,
    after: after.length,
    gone: gone.length,
    goneNotDead: gone.filter((k) => !dead.has(k)),
    addedBack: after.filter((k) => !B.has(k)),
    goneAxes: [...new Set(gone.map((k) => k.split('.')[3]))].sort(),
  };
}

/**
 * ★**3-c** — 이름 축. 선언과 팩이 **같은 뿌리**에서 나오는가를 **소스로** 묻는다(⛔실행 결과가 아니라 **수입 줄**).
 *   ⚠️그 판정은 「이 두 파일이 `liveMeaningKeys` 를 **수입한다**」까지다 — 그 수입을 **어떻게 쓰는지**는 안 본다.
 */
export function nameAxis(id = identity()) {
  const src = (p) => readFileSync(join(ROOT, p), 'utf8');
  const budgetUses = /import\s*\{[^}]*liveMeaningKeys[^}]*\}\s*from\s*'\.\/0226-pack-skeleton\.mjs'/.test(src('tools/measure/0214-copy-budget.mjs'));
  const seatUses = /import\s*\{[^}]*liveMeaningKeys[^}]*\}\s*from\s*'\.\/0226-pack-skeleton\.mjs'/.test(src('tools/measure/0240-pack-seat.mjs'));
  const packOnlyTails = id.packOnly.reduce((b, k) => { const t = k.split('.').slice(2).join('.'); b[t] = (b[t] || 0) + 1; return b; }, {});
  return {
    declaredOnly: id.declaredOnly.length,
    packOnly: id.packOnly.length,
    packOnlyTails,
    packOnlyIsDisplayPlusA: id.packOnly.length === id.display + id.aCore,
    sameRoot: budgetUses && seatUses,
  };
}

export function report(id = identity(), d = dropped(), n = nameAxis(id)) {
  const L = [];
  L.push('# 타로 — 죽은 70 을 내리고 항등을 세운다 (생성물 · `0246` 조건 3)');
  L.push('');
  L.push('> `node tools/measure/0246-tarot-identity.mjs` 가 만든 **생성물**입니다.');
  L.push('');
  L.push('## 3-a 내린 키');
  L.push('');
  L.push('| 무엇 | 키 |');
  L.push('|---|---|');
  L.push(`| 옛 선언(\`keysOf({dropDead:false})\` · 모양 그대로) | ${d.before} |`);
  L.push(`| ★**내린 키** | ★**${d.gone}** (축: ${d.goneAxes.join(' · ')}) · 죽은 축이 아닌 것 **${d.goneNotDead.length}** · 되살아난 것 ${d.addedBack.length} |`);
  L.push(`| ★**남은 선언** | ★**${d.after}** |`);
  L.push('');
  L.push('## 3-a·3-b ★항등 `팩 = 선언 + 표시 + ⓐ`');
  L.push('');
  L.push(`**${id.pack}** ${id.closes ? '=' : '≠'} 선언 ${id.declared} + 표시 ${id.display} + ⓐ ${id.aCore} = **${id.sum}** ⇒ ${id.closes ? '★**닫힌다**' : '⛔**안 닫힌다**'}`);
  L.push('');
  L.push('| 길 | 무엇이 들면 여나 | 지금 든 키 |');
  L.push('|---|---|---|');
  L.push(`| ① 죽은 축 부활 | 선언 ∩ \`deadMeaningKeys\` | **${id.paths.deadRevived.length}** |`);
  L.push(`| ② \`display\` 를 뜻으로 셈 | 선언 ∩ \`display.*\` | **${id.paths.displayAsMeaning.length}** |`);
  L.push(`| ③ ⓐ 가 예산 안으로 | 선언 ∩ 옮겨 오는 \`core\` | **${id.paths.aInBudget.length}** |`);
  L.push('');
  L.push('⚠️★**합만 보면 한 길이 들어오고 다른 것이 나가도 닫힌다** — 그래서 길마다 자가 **따로** 있다.');
  L.push('');
  L.push('## 3-c 남은 이름 축 `tarot`');
  L.push('');
  L.push(`선언에만 **${n.declaredOnly}** · 팩에만 **${n.packOnly}**(${Object.entries(n.packOnlyTails).map(([t, c]) => `\`${t}\` ${c}`).join(' · ')}) · 팩에만 = 표시 + ⓐ ${n.packOnlyIsDisplayPlusA ? '**같다**' : '⛔**다르다**'}`);
  L.push(`선언과 팩의 뜻 키가 **같은 뿌리**(\`liveMeaningKeys\`)를 수입하나: **${n.sameRoot ? '그렇다' : '아니다'}**`);
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const id = identity();
  const d = dropped();
  const n = nameAxis(id);
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0246'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0246/tarot-identity.md'), `${report(id, d, n)}\n`, 'utf8');
  console.log('');
  say('3-a 옛 선언(모양 그대로)', d.before);
  say('    ★내린 키', `${d.gone}  (축 ${d.goneAxes.join('·')} · 죽은 축 아닌 것 ${d.goneNotDead.length} · 되살아난 것 ${d.addedBack.length})`);
  say('    ★남은 선언', d.after);
  say('3-b ★항등', `팩 ${id.pack} ${id.closes ? '=' : '≠'} 선언 ${id.declared} + 표시 ${id.display} + ⓐ ${id.aCore} = ${id.sum}  ${id.closes ? '닫힌다' : '⛔안 닫힌다'}`);
  say('    ① 죽은 축 부활', id.paths.deadRevived.length);
  say('    ② display 를 뜻으로', id.paths.displayAsMeaning.length);
  say('    ③ ⓐ 가 예산 안으로', id.paths.aInBudget.length);
  say('3-c 선언에만 · 팩에만', `${n.declaredOnly} · ${n.packOnly}  (팩에만 = 표시+ⓐ ${n.packOnlyIsDisplayPlusA ? '같다' : '⛔다르다'})`);
  say('    같은 뿌리를 수입하나', n.sameRoot ? '그렇다' : '아니다');
  say('산출', '_workspace/0246/tarot-identity.md');
  console.log('');
  const ok = id.closes && id.pathsOpen.length === 0 && d.goneNotDead.length === 0 && d.addedBack.length === 0;
  console.log(ok ? 'PASS' : '⛔FAIL — 항등이 안 닫히거나 길이 열려 있다');
  process.exit(ok ? 0 : 1);
}
