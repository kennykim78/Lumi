/**
 * 0214 조건 1 — **예산 재측정**(09장 §2 `조건 축` 열 + §2-a 규약 · ⛔추론 0 · `?` 0).
 *
 * ★`0212` 판(`0212-copy-budget.mjs`)과 무엇이 다른가 — **자가 축을 읽어 곱하지 않는다.**
 *   `0213` 때는 09장이 「출처 필드」만 말해서 자가 축 사전을 들고 곱했고, 그래서
 *   **37 슬롯이 `?`** 였다. 이제 09장 §2 에 **`조건 축(갈래)` 열**이 생겼고 칸마다 `= **N**` 이 있다.
 *   ⇒ 이 자는 **그 N 을 읽는다.** 곱셈은 09장이 한다 — 자는 **읽고, 검산하고, 합친다.**
 *
 * ⚠️★**옛 자(`0212-copy-budget.mjs`)를 고치지 않고 새로 만들었다** — `0213` 이 그 수(403)를 인용한다.
 *   옛 측정기를 남겨야 「대상이 변했나 · 측정기가 변했나」를 가른다(`0199 §6` 규율).
 *
 * ── 검산 둘(자가 09장을 의심하는 자리) ────────────────────────────────
 *   ① **칸 자체의 산수** — 칸에 `A × B = N` 이 적혀 있으면 `A × B` 가 정말 `N` 인가.
 *      ⛔틀려도 **고치지 않는다**(09장이 정본) — **세어서 보고**한다.
 *   ② **선언 합 대조** — §2-a 는 「합 = 걸음 슬롯 예산」이라 했고 §2-d 는 「합 = 33」이라 적었다.
 *      자가 센 합과 다르면 그 사실을 낸다.
 *
 * ── 키 이름은 **행 단위**다 ───────────────────────────────────────────
 *   ★09장이 갈래를 **행 총계**로 선언한다(`슬롯 3 × 면 2 = 6`). 이것을 슬롯별로 쪼개면 **그것이 추론**이다.
 *   ⇒ 뼈대 키는 `step.<행의 슬롯들>.<1..N>` 꼴이다. 값 이름이 아니라 **자리 번호**인 이유가 이것이다.
 *
 * ⚠️안 보는 것: 풀 깊이(한 자리에 몇 벌) · 문장 품질 · vi · 「이 갈래가 옳은가」(09장이 정본).
 *
 * 실행: node tools/measure/0214-copy-budget.mjs [--out=_workspace/0214]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { MAJORS, MEANING_AXES } from '../../engine/tarot2/ontology.js';
import { mdTable, expandSlots } from '../ds-bundle.mjs';
import { CONFIRMED_C } from './0210-tarot-keymap.mjs';
/* ★`0246` 조건 3-a — 죽은 면별 뜻을 **이 축에서** 가른다(⛔손 목록 0). ⚠️이 수입은 고리를 만든다
 *   (`0226` → `0222` → `0220` → `0216-pack-skeleton` → 이 파일의 `rowsOf`). 둘 다 **함수만** 주고받고
 *   맨 위에서 서로를 부르지 않으므로 선다 — 어느 쪽을 먼저 불러도 도는지 `0246` 이 확인했다. */
import { liveMeaningKeys } from './0226-pack-skeleton.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');
const OUT = arg('out', '_workspace/0214');
const md09 = readFileSync(join(ROOT, '.Lumi_doc', 'spec-v2', '09-domain-experience-projection.md'), 'utf8');

/** 칸 끝의 `= **N**` — 09장이 선언한 갈래 수. 없으면 `null`(= `?`). */
export function declaredN(cell) {
  /* ⚠️★**칸 **끝**에 못 박으면 꼬리말에 깨진다**(2026-09-10 · `0222` 조건 1 실측).
   *   `0222` 도착본이 총계 뒤로 개정 메모를 붙였다 —
   *   「… × 슬롯 2 = **94** ★`0221` 뒤 66 → 94(관계 방향이 3 이 아니라 **5**)」.
   *   옛 규칙(`= **N**` **$**)은 그 칸을 **`null`** 로 읽었고, 그러면 뼈대가 그 행의 키를 **통째로 안 만든다**
   *   (실측: 걸음 합이 232 → **113** 으로 주저앉았다 — ⛔조용히, 예외 없이).
   *   ⇒ **마지막 `= **N**`** 을 총계로 읽는다(등호가 그 수를 총계로 만든다 · 꼬리말에는 등호가 없다).
   *   ★같은 형태가 같은 날 `0220-branch-audit.declaredOf`(마지막 굵은 수)에서도 났다 — **두 자가 같이 깨졌다.** */
  const all = [...String(cell).matchAll(/=\s*\*\*(\d+)\*\*/g)].map((m) => Number(m[1]));
  return all.length ? all[all.length - 1] : null;
}

/**
 * 칸 안의 곱셈을 **다시 해 본다** — `A 5 × B 4(...) = **20**` 처럼 적힌 것만.
 * `+` 가 섞인 칸(`4 + 1`)이나 서술형은 **검산 대상이 아니다**(`null`) — 못 하는 것을 안 하는 척하지 않는다.
 * @returns {{factors:number[], product:number}|null}
 */
export function recheck(cell) {
  /* ⚠️★**등호가 둘이면 그 칸은 순수한 곱이 아니다**(2026-09-10 · `0224` 조건 2 실측).
   *   `0224` 도착본이 `{final}` 을 「`agree` 3 × `favor` 5 = 15 **− 구조적 불가 2** = **13**」로 적었다.
   *   첫 판은 **첫 등호의 왼쪽**만 보고 3×5=15 를 냈고, 총계 13 과 어긋나 「09장 산수가 틀렸다」로 잡았다 —
   *   ★**틀린 것은 장이 아니라 자였다**(중간 값을 총계로 견줬다).
   *   ⇒ 이 자의 계약대로(「합·서술은 검산 대상이 아니다 — 못 하는 것을 하는 척하지 않는다」)
   *   **등호 둘 이상 · 뺄셈이 든 칸은 `null`** 로 둔다. */
  const s = String(cell);
  if ((s.match(/=/g) || []).length > 1) return null;          // 복합식은 곱이 아니다
  if (/[−–—-]\s*\*{0,2}\d/.test(s)) return null;              // 뺄셈이 섞였다
  const lhs = s.split('=')[0];
  if (/[+·]\s*\d|\+/.test(lhs)) return null;                 // 합·나열은 곱이 아니다
  const parts = lhs.split('×');
  if (parts.length < 2) return null;
  const factors = parts.map((p) => {
    const nums = [...p.matchAll(/(\d+)/g)].map((x) => Number(x[1]));
    return nums.length ? nums[0] : NaN;                       // 괄호 안 나열은 첫 수가 갈래 수다
  });
  if (factors.some((n) => !Number.isFinite(n))) return null;
  return { factors, product: factors.reduce((a, b) => a * b, 1) };
}

const slug = (names) => names.map((n) => n.replace(/[{}]/g, '')).join('-');

/** ★`md` — `0253` 부터 **옛 장**을 넘길 수 있다(재생 사슬은 발주가 읽은 장으로 번호를 매긴다 · `0253-chapter-pin`). */
export function rowsOf(md = md09) {
  const step = mdTable(md, '## 2. 슬롯').body.map((r) => ({
    group: 'step',
    slots: expandSlots(r[0]),
    axisCell: r[4],
    n: declaredN(r[4]),
    check: recheck(r[4]),
  }));
  const report = mdTable(md, '## 2-d.').body.map((r) => ({
    group: 'report',
    slots: [(r[0].match(/\{[^}]+\}/) || ['?'])[0]],
    axisCell: r[3],
    n: declaredN(r[3]),
    check: recheck(r[3]),
  }));
  return { step, report };
}

/** 타로 — `0210` 판정 그대로: 써야 하는 것 = ⓑ + ⓒ. */
export function tarotSplit() {
  const keys = MAJORS.length * 2 * MEANING_AXES.length;
  const c = CONFIRMED_C.length;
  const a = MAJORS.length * 2 - c;
  return { keys, a, c, b: keys - a - c };
}

/**
 * ★★**리포트 이름은 팩이 정본이다**(2026-09-15 · 감독 판정 `0244 §1-ⓐ`).
 *
 * ⚠️★**이 선언은 리포트 이름을 「자리값」(`.1`·`.2`·`.3`)으로 지어 왔다.** 팩은 **뜻**으로 적는다
 *   (`r_final.align` · `r_judgment.eokbu`). ⇒ **수는 같고**(21↔21) **이름만 달랐다**(`0243 §3-f`).
 *   감독 판정: ★**자리값은 문구가 아니다 · 이름은 축의 증거가 아니다** ⇒ **선언 쪽을 팩에 맞춘다.**
 *
 * ⛔**09장 §2-d 는 갈래 「수」만 주고 이름을 안 준다** — 그래서 **장에서 이름을 못 얻는다.**
 *   ⇒ 팩에서 읽는다. ★**그 대가를 적는다**: 이 뒤로 **「선언 ↔ 팩」 이름 비교는 리포트에서 공허해진다**
 *   (언제나 같다). 그 축은 **수**(36)로 남고, 그것이 원래 이 선언의 일이다.
 *   ⚠️**팩이 없으면 자리값으로 되돌아간다** — ⛔조용히가 아니라 **그 사실을 값으로** 낸다(`reportNames.from`).
 */
export function reportNames() {
  try {
    const pack = JSON.parse(readFileSync(join(ROOT, 'content', 'ko', '_v2', 'report.json'), 'utf8'));
    const keys = Object.keys(pack).filter((k) => k.startsWith('report.')).sort();
    if (keys.length) return { keys, from: '팩' };
  } catch { /* 팩이 없으면 아래로 — 그 사실을 `from` 이 말한다 */ }
  return { keys: null, from: '⛔자리값(팩을 못 읽었다)' };
}

/**
 * 뼈대 키 — 행 단위 자리 번호(§2-a 가 행 총계를 선언하므로 슬롯별로 쪼개지 않는다).
 *
 * ★★**`dropDead`**(2026-09-15 · 감독 `0246 §1-ⓕ` · 조건 3-a) — 타로 **면별 뜻**(`love`·`work`·`self`) 중
 *   `0226` 이 죽인 것을 **선언에서도 내린다**. 08장 항등: ★**팩 150 = 선언 + 표시 44 + ⓐ `core` 36**.
 *   ⛔손 목록 0 — **`liveMeaningKeys` 에 없는 뜻 키**가 곧 죽은 것이다.
 *   ⚠️`{ dropDead: false }` 는 **옛 선언(모양 그대로 · 140)** 을 다시 낸다 — `0243`·`0245` 가 그 수를 인용하고,
 *   ★내린 수를 **손으로 안 적고 두 판의 차이로** 재기 위해서다(옛 측정기를 남긴다 · `0199 §6`).
 * @param {{dropDead?: boolean, md?: string}} [o] `md` — 읽을 09장(기본 = 지금 장 · `0253`)
 */
export function keysOf({ dropDead = true, md = md09 } = {}) {
  const { step, report } = rowsOf(md);
  const keys = [];
  const rn = reportNames();
  const live = dropDead ? new Set(liveMeaningKeys()) : null;
  for (const r of step) {
    if (!r.n) continue;                                       // 0 인 행(`{p1..5}`)은 자리가 없다
    for (let i = 1; i <= r.n; i++) keys.push(`${r.group}.${slug(r.slots)}.${i}`);
  }
  /* ★★**옛 장 판본(핀)에는 리포트 이름을 안 붙인다**(2026-10-20 · `0364 §11` L5b).
     리포트 이름은 **지금 팩**에서 온다(위 `reportNames`) — 옛 장의 리포트 선언(36)에 지금 팩 이름(38)을 대면
     **두 시점을 섞은 것**이고, 장이 리포트 갈래를 처음 더한 `0364` 에서 그 섞임이 「선언 36 · 팩 38」로 던졌다.
     옛 장 판본을 넘기는 자(`0238 stepKeys` · `0253-pack-seat` 핀 · 잠금들)는 **전부 `step.` 만 거른다**(Grep 실측) ⇒
     핀이면 걸음 · 타로만 낸다(⛔옛 리포트 이름을 지어내지 않는다 · 자리값 폴백 0). 지금 장(`md === md09`)은 그대로 던진다. */
  if (md !== md09) {
    /* 리포트 키 없음 — 핀 판본의 리포트 이름을 낼 출처가 없다(팩은 지금 것뿐이다). */
  } else if (rn.keys) {
    /* ★수는 선언이 든다 — 이름만 팩에서 온다. 수가 다르면 **던진다**(폴백 0). */
    const want = report.reduce((n, r) => n + (r.n || 0), 0);
    if (rn.keys.length !== want) {
      throw new Error(`0214-copy-budget: 리포트 선언 ${want} 인데 팩 이름이 ${rn.keys.length} — 이름을 맞추기 전에 수가 어긋났다`);
    }
    keys.push(...rn.keys);
  } else for (const r of report) {
    if (!r.n) continue;
    for (let i = 1; i <= r.n; i++) keys.push(`${r.group}.${slug(r.slots)}.${i}`);
  }
  const t = tarotSplit();
  const cSet = new Set(CONFIRMED_C.map(([id, axis]) => `tarot.${id}.${axis === 'upright' ? 'up' : 'rev'}.core`));
  for (const card of MAJORS) {
    for (const side of ['up', 'rev']) {
      for (const ax of MEANING_AXES) {
        const k = `tarot.${card.id}.${side}.${ax}`;
        if (ax === 'core' && !cSet.has(k)) continue;           // ⓐ 는 옮겨 오는 자리
        if (live && ax !== 'core' && !live.has(k)) continue;   // ★죽은 면별 뜻(`0226`) — 쓸 자리가 아니다(`0246`)
        keys.push(k);
      }
    }
  }
  return keys;
}

if (process.argv[1] && process.argv[1].endsWith('0214-copy-budget.mjs')) {
  const { step, report } = rowsOf();
  const t = tarotSplit();
  const sum = (rows) => rows.reduce((n, r) => n + (r.n || 0), 0);
  const unknown = [...step, ...report].filter((r) => r.n === null);
  const badMath = [...step, ...report].filter((r) => r.check && r.check.product !== r.n);
  const keys = keysOf();

  /* `0213` 판과의 차이 — 옛 자를 그대로 불러 슬롯별로 댄다(측정기 둘을 나란히 둔다). */
  const old = { step: 254, report: 9, tarot: t.b + t.c, total: 403 };

  const L = [];
  L.push('# 문구 예산표 v2 — 선언된 축으로 (생성물)');
  L.push('');
  L.push('> `node tools/measure/0214-copy-budget.mjs` 가 만든 **생성물**입니다.');
  L.push('> ★자가 축을 **곱하지 않습니다** — 09장 §2 `조건 축` 칸의 `= **N**` 을 **읽습니다**(§2-a 규약이 정본).');
  L.push('> 안 보는 것: 풀 깊이 · 문장 품질 · vi · 「이 갈래가 옳은가」.');
  L.push('');
  L.push('## 갈래별 합계');
  L.push('');
  L.push('| 갈래 | 행 | 지금 있는 것 | 써야 하는 것 | `?` |');
  L.push('|---|---|---|---|---|');
  L.push(`| 걸음 슬롯(09장 §2) | ${step.length} 행 · 슬롯 ${step.reduce((n, r) => n + r.slots.length, 0)} | 0 | **${sum(step)}** | ${step.filter((r) => r.n === null).length} |`);
  L.push(`| 리포트 \`{r_*}\`(§2-d) | ${report.length} 행 | 0 | **${sum(report)}** | ${report.filter((r) => r.n === null).length} |`);
  L.push(`| 타로 키(08장 §1) | ${t.keys} 키 | ${t.a}(ⓐ) | **${t.b + t.c}**(ⓑ ${t.b} + ⓒ ${t.c}) | 0 |`);
  L.push('| (99) 궁합 2인(`0204`) | 12 셀 | 12 | 0 | 0 |');
  L.push(`| **합** | | **${t.a + 12}** | **${sum(step) + sum(report) + t.b + t.c}** | **${unknown.length}** |`);
  L.push('');
  L.push('## `0213`(403) 과의 차이 — 행별');
  L.push('');
  L.push(`| 갈래 | \`0213\` | 지금 | 차이 |`);
  L.push('|---|---|---|---|');
  L.push(`| 걸음 | ${old.step} | ${sum(step)} | **${sum(step) - old.step >= 0 ? '+' : ''}${sum(step) - old.step}** |`);
  L.push(`| 리포트 | ${old.report} | ${sum(report)} | **${sum(report) - old.report >= 0 ? '+' : ''}${sum(report) - old.report}** |`);
  L.push(`| 타로 | ${old.tarot} | ${t.b + t.c} | ${t.b + t.c - old.tarot} |`);
  L.push(`| **합** | **${old.total}** | **${sum(step) + sum(report) + t.b + t.c}** | **${sum(step) + sum(report) + t.b + t.c - old.total >= 0 ? '+' : ''}${sum(step) + sum(report) + t.b + t.c - old.total}** |`);
  L.push('');
  L.push('★차이의 뿌리 둘: ⓐ `0213` 은 **자가 축을 곱했고** 읽을 수 없는 37 슬롯을 **0 으로** 뒀다 ·');
  L.push('ⓑ `0213` 은 **면을 곱했다**(§2-a 규약 2 가 그것을 금지했다). 방향이 반대라 합이 크게 안 움직일 수 있다 —');
  L.push('**그래서 행별로 본다.**');
  L.push('');
  L.push('## 걸음 슬롯 — 행별 (09장 §2 선언)');
  L.push('');
  L.push('| 행(슬롯) | 09장이 선언한 갈래 | N |');
  L.push('|---|---|---|');
  for (const r of step) L.push(`| \`${r.slots.join('` `')}\` | ${r.axisCell.replace(/\|/g, '\\|')} | ${r.n === null ? '**?**' : r.n} |`);
  L.push('');
  L.push('## 리포트 `{r_*}` — 행별');
  L.push('');
  L.push('| 슬롯 | 09장이 선언한 갈래 | N |');
  L.push('|---|---|---|');
  for (const r of report) L.push(`| \`${r.slots[0]}\` | ${r.axisCell.replace(/\|/g, '\\|')} | ${r.n === null ? '**?**' : r.n} |`);
  L.push('');
  L.push('## 검산 — 09장 칸의 산수');
  L.push('');
  L.push(`곱셈이 적힌 칸 **${[...step, ...report].filter((r) => r.check).length}** 개를 다시 곱해 봤다 — **어긋남 ${badMath.length}**.`);
  L.push('⛔어긋나도 **고치지 않는다**(09장이 정본) — 세어서 보고한다.');
  for (const r of badMath) L.push(`- \`${r.slots.join(' ')}\` — 칸의 곱 ${r.check.factors.join(' × ')} = ${r.check.product} 인데 선언은 **${r.n}**`);
  L.push('');
  mkdirSync(join(ROOT, OUT), { recursive: true });
  writeFileSync(join(ROOT, OUT, 'copy-budget-v2.md'), `${L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${k.padEnd(26)} ${v}`);
  say('걸음 슬롯', `${step.length} 행 · 자리 ${sum(step)}`);
  say('리포트 {r_*}', `${report.length} 행 · 자리 ${sum(report)}  (09장 선언 33)`);
  say('타로 키', `${t.keys} = ⓐ ${t.a} + ⓒ ${t.c} + ⓑ ${t.b}`);
  say('★총 써야 하는 것', sum(step) + sum(report) + t.b + t.c);
  say('★? (읽을 수 없는 축)', unknown.length);
  say('★0213 대비', `${sum(step) + sum(report) + t.b + t.c - old.total >= 0 ? '+' : ''}${sum(step) + sum(report) + t.b + t.c - old.total} (403 → ${sum(step) + sum(report) + t.b + t.c})`);
  say('칸 산수 어긋남', badMath.length);
  say('뼈대 키', `${keys.length} (유일 ${new Set(keys).size})`);
  say('산출', `${OUT}/copy-budget-v2.md`);
  const fail = [];
  if (unknown.length) fail.push(`? ${unknown.length} !== 0`);
  /* ★`0246` 조건 3-a — 죽은 면별 뜻을 내린 만큼 뺀다(옛 모양 = `keysOf({ dropDead: false })` 가 곧 예산표의 모양이다). */
  const deadDropped = keysOf({ dropDead: false }).length - keys.length;
  say('★죽은 면별 뜻 내림(0246)', `${deadDropped}  (옛 모양 ${keys.length + deadDropped} → ${keys.length})`);
  if (keys.length + deadDropped !== sum(step) + sum(report) + t.b + t.c) fail.push('키 수 !== 예산');
  if (new Set(keys).size !== keys.length) fail.push('키 겹침');
  console.log('');
  console.log(fail.length === 0 ? 'PASS' : `FAIL\n  - ${fail.join('\n  - ')}`);
  process.exit(fail.length === 0 ? 0 : 1);
}
