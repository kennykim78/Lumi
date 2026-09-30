/**
 * 0212 조건 1 — ★**문구 예산표**: 「한 사람이 한 문장을 써야 하는 자리」가 전부 몇 개인가.
 *
 * ★세는 것은 **슬롯 × 조건**이지 슬롯이 아니다. 그리고 ⛔**축을 추론하지 않는다** —
 *   09장 §2 의 **「출처 필드」 칸에 적힌 것**만 축으로 쓰고, 읽히지 않으면 **`?`** 로 두고 그 수를 찍는다
 *   (`0209` 의 「면 18/43 을 추론으로 채우지 않았다」와 같은 규율).
 *
 * ── 축 사전(`AXES`)의 규율 ────────────────────────────────────────────
 *   등재는 **손으로 하지만 수는 손으로 적지 않는다** — 가능한 것은 **엔진 상수에서 가져온다**
 *   (`FAVOR_BANDS.length`). 상수가 아닌 것은 **어느 장 어느 절이 그 수를 말하는지**를 같이 적는다.
 *   ⇒ 사전에 없는 필드는 **`?`** 다. 사전을 늘리는 것은 「읽었다」는 뜻이므로 근거를 같이 적어야 한다.
 *
 * ── 면 칸(`0210` 신설) ────────────────────────────────────────────────
 *   09장 §2 표 밑 선언이 스스로 정의한다: `all` = 오늘·궁합·보드 공통 · `couple(…)` = **궁합 계열 넷**.
 *   ⚠️★그 정의의 **알갱이가 섞여 있다** — `couple(…)` 은 면 **넷**인데 `all` 은 「셋(오늘·궁합·보드)」로도
 *     읽힌다. 그래서 **두 값을 다 낸다**(`all`=6 과 `all`=3) — 하나를 골라 적으면 그것이 곧 추론이다.
 *
 * ── ⚠️이 자가 **안 보는 것** ──────────────────────────────────────────
 *   · **풀 깊이** — 한 자리에 문장이 몇 벌 필요한지는 안 본다(골든 규칙은 `content/GUIDE.md`).
 *     이 표는 **자리 수**이고 「최소 한 문장」 기준이다.
 *   · **문장 품질 · 로케일(vi)** · 이미 있는 문장이 **쓸 만한지**(ⓐ 36 도 「옮길 수 있다」까지다).
 *   · 09장 §2 **비고 칸** — 조건이 비고에만 적힌 슬롯은 `?` 로 떨어진다(그것도 실측이다).
 *
 * 실행: node tools/measure/0212-copy-budget.mjs [--out=_workspace/0212]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { FAVOR_BANDS } from '../../engine/yongshin.js';
import { MAJORS, MEANING_AXES } from '../../engine/tarot2/ontology.js';
import { mdTable, expandSlots, declaredSlots } from '../ds-bundle.mjs';
import { CONFIRMED_C } from './0210-tarot-keymap.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');
const OUT = arg('out', '_workspace/0212');

const md09 = readFileSync(join(ROOT, '.Lumi_doc', 'spec-v2', '09-domain-experience-projection.md'), 'utf8');

/** 밴드 이름 — ★엔진 상수에서 가져온다(손으로 적으면 갈린다). */
const FAVOR_NAMES = FAVOR_BANDS.map((b) => b.band);
/** 신강약 밴드 — `engine/strength.js bandOf` 셋 + 05장 §6 `uncertain`. */
const STRENGTH_NAMES = ['strong', 'balanced', 'weak', 'uncertain'];
/** 08장 §7 합류 — 이름이 장에 있다. */
const AGREE_NAMES = ['align', 'cross', 'open'];

/**
 * ★축 사전 — 키는 「출처 필드」 칸에 **글자로 나타나는 것**. 값의 근거를 같이 든다.
 * `values` 가 있으면 뼈대 키를 **그 이름**으로 짓고, `null` 이면 **자리값**(`c1`…)으로 짓는다
 * — 이름이 장에 없으면 지어내지 않는다는 뜻이고, 그 수를 따로 센다.
 */
export const AXES = Object.freeze({
  'today.favor.band': { n: FAVOR_NAMES.length, values: FAVOR_NAMES, why: 'engine/yongshin.js `FAVOR_BANDS`' },
  'today.favor.value': { n: FAVOR_NAMES.length, values: FAVOR_NAMES, why: '09장 §2 비고 「밴드로만」 → 같은 5' },
  'today.favor': { n: FAVOR_NAMES.length, values: FAVOR_NAMES, why: 'engine/yongshin.js `FAVOR_BANDS`' },
  'judgment.strength.band': { n: STRENGTH_NAMES.length, values: STRENGTH_NAMES, why: 'engine/strength.js `bandOf` 3 + 05장 §6 `uncertain`' },
  'judgment.strength': { n: STRENGTH_NAMES.length, values: STRENGTH_NAMES, why: 'engine/strength.js `bandOf` 3 + 05장 §6 `uncertain`(위와 같은 축 · 짧은 표기)' },
  'flow.day.favor': { n: FAVOR_NAMES.length, values: FAVOR_NAMES, why: '일진 favor — 같은 밴드 표' },
  'relation.directional': { n: FAVOR_NAMES.length, values: FAVOR_NAMES, why: '`favorOf` 출력 — 같은 밴드 표' },
  // ⚠️도구 **이름**은 09장 §1 이 한글로만 준다(id 없음) ⇒ 뼈대 키는 자리값 `c1`…`c4` 로 짓고 그 수를 센다.
  'plan.instrument': { n: 4, values: null, why: '09장 §1 도구 넷(주사위·펜듈럼·수정구·만세력) — ★id 없음' },
  /* ⚠️★키를 `합류` 한 낱말로 두면 **궁합 4걸음 행의 「합류」**까지 문다(실측: `{attract}` 다섯 줄이
   *   agree=3 을 곱해 버렸다 — 그 「합류」는 08장 §7 이 아니라 걸음 넷의 합류다).
   *   ⇒ `{final}` 행의 **실제 글자**(`` `tarot` 합류 ``)로 좁힌다. */
  '`tarot` 합류': { n: AGREE_NAMES.length, values: AGREE_NAMES, why: '08장 §7 `agree` 셋(align·cross·open)' },
  // ⚠️중복 방지 — 이 축들은 **다른 갈래가 이미 센다**. 0 이면 그 슬롯은 예산에서 빠진다.
  'tarot.': { n: 0, why: '★타로 갈래(176)가 따로 센다 — 두 번 세지 않는다' },
  face: { n: 1, why: '★면 칸이 이미 센다 — 두 번 곱하지 않는다' },
});

/** 면 칸 → 면 수. 09장 §2 표 밑 선언이 스스로 정의한 것만 쓴다. */
/** 면 이름들 — 뼈대 키가 이 이름을 쓴다. `all` 의 알갱이는 부르는 쪽이 정한다(6 또는 3). */
export function facesOf(cell, allIs = 6) {
  const ALL6 = ['today', 'couple', 'friend', 'lover', 'work', 'board'];
  const ALL3 = ['today', 'couple', 'board'];
  const flat = String(cell || '').replace(/\([^)]*\)/g, '');
  const out = [];
  for (const p of flat.split('·').map((s) => s.trim()).filter(Boolean)) {
    if (/^all$/i.test(p)) out.push(...(allIs === 3 ? ALL3 : ALL6));
    else if (/^couple/i.test(p)) out.push('couple', 'friend', 'lover', 'work');
    else if (/^board/i.test(p)) out.push('board');
    else if (/^today/i.test(p)) out.push('today');
    else if (/^friend/i.test(p)) out.push('friend');
    else if (/^lover/i.test(p)) out.push('lover');
    else if (/^work/i.test(p)) out.push('work');
  }
  return [...new Set(out)];
}

export function faceCount(cell, allIs = 6) {
  /* ⚠️★괄호 안을 **먼저 지운다.** `couple(friend·lover·work)` 를 `·` 로 쪼개면 조각이 넷이 되고,
   *   더한 뒤 빼는 방식으로 되돌리면 **하나가 어긋난다**(실측: 4 여야 할 것이 3 이 나왔다).
   *   선언이 그 묶음을 「궁합 계열 **넷**」이라 부르므로 괄호째 지우고 `couple` 하나로 센다. */
  const flat = String(cell || '').replace(/\([^)]*\)/g, '');
  let n = 0;
  for (const p of flat.split('·').map((s) => s.trim()).filter(Boolean)) {
    if (/^all$/i.test(p)) n += allIs;
    else if (/^couple/i.test(p)) n += 4;          // 선언: 「궁합 계열 넷」
    else if (/^(board|today|friend|lover|work)/i.test(p)) n += 1;
  }
  return n;
}

/**
 * 한 칸에서 알아볼 수 있는 축을 뽑는다. 없으면 `null`(= `?`).
 *
 * ⚠️★**긴 키가 이긴다.** `today.favor.band` 는 `today.favor` 도 품고 있어서 그냥 세면 **두 번 곱한다**
 *   (실측: `{signal0}` 이 5×5×4×4 = 2,000 이 됐다). ⇒ 긴 키부터 물고, 이미 문 자리를 **가린 뒤** 다음을 본다.
 */
export function axesOf(cell) {
  const keys = Object.keys(AXES).sort((a, b) => b.length - a.length);
  let rest = String(cell);
  const hits = [];
  for (const key of keys) {
    if (!rest.includes(key)) continue;
    hits.push({ key, ...AXES[key] });
    rest = rest.split(key).join(' ');           // 문 자리를 가린다(짧은 키가 같은 글자를 다시 물지 않게)
  }
  return hits.length ? hits : null;
}

const product = (hits) => hits.reduce((n, h) => n * h.n, 1);

/* ── ① 걸음 슬롯 44 ──────────────────────────────────────────────────── */
function stepSlots(allIs) {
  const t = mdTable(md09, '## 2. 슬롯');
  const rows = [];
  for (const r of t.body) {
    for (const name of expandSlots(r[0])) {
      const faces = faceCount(r[3], allIs);
      const hits = axesOf(r[1]);
      rows.push({
        name,
        field: r[1],
        faces,
        axes: hits ? product(hits) : null,
        axisWhy: hits ? hits.map((h) => `${h.key}=${h.n}`).join(' × ') : '?',
        budget: hits ? faces * product(hits) : null,
      });
    }
  }
  return rows;
}

/* ── ② 리포트 `{r_*}` 12 ─────────────────────────────────────────────── */
function reportSlots() {
  const t = mdTable(md09, '## 2-d.');
  return t.body.map((r) => {
    const name = (r[0].match(/\{[^}]+\}/) || ['?'])[0];
    const hits = axesOf(r[1]);
    return {
      name,
      field: r[1],
      faces: 1,                       // 리포트는 면 하나(걸음 0 · §2-b)
      axes: hits ? product(hits) : null,
      axisWhy: hits ? hits.map((h) => `${h.key}=${h.n}`).join(' × ') : '?',
      budget: hits ? product(hits) : null,
    };
  });
}

/* ── 표 조립 ─────────────────────────────────────────────────────────── */
function render(allIs) {
  const step = stepSlots(allIs);
  const rep = reportSlots();
  const tarotKeys = MAJORS.length * 2 * MEANING_AXES.length;
  const tarotC = CONFIRMED_C.length;
  const tarotA = MAJORS.length * 2 - tarotC;      // upright·reversed 중 ⓒ 를 뺀 것
  const tarotB = tarotKeys - tarotA - tarotC;

  const sum = (rows) => rows.reduce((n, r) => n + (r.budget || 0), 0);
  const unk = (rows) => rows.filter((r) => r.budget === null);

  const L = [];
  L.push('# 문구 예산표 — 써야 할 문장 자리 (생성물)');
  L.push('');
  L.push('> `node tools/measure/0212-copy-budget.mjs` 가 만든 **생성물**입니다 — 손으로 고치지 마세요.');
  L.push('> 세는 것 = **슬롯 × 조건**. ⛔축은 09장 §2「출처 필드」칸에 **적힌 것만** 씁니다 — 읽히지 않으면 `?`.');
  L.push('> 안 보는 것: 풀 깊이(한 자리에 몇 벌) · 문장 품질 · vi · 비고 칸에만 적힌 조건.');
  L.push('');
  L.push(`★면 칸의 \`all\` 을 **${allIs}** 로 셌다(09장 §2 선언 「\`all\` = 오늘·궁합·보드 공통」 · \`couple(…)\` = 넷).`);
  L.push('');
  L.push('## 갈래별 합계');
  L.push('');
  L.push('⚠️「지금 있는 것」 = **새 키 공간에 든 문장 수**다. 옛 팩(`content/ko/*.json`)에 문장이 있느냐는');
  L.push('**다른 축**이고 `cell-map`(A/B/C/D)이 센다 — 그 셀들이 새 키로 옮겨 갈 수 있는지는 13장의 일이다.');
  L.push('');
  L.push('| 갈래 | 자리 | 지금 있는 것 | 써야 하는 것 | 읽을 수 없는 축(`?`) |');
  L.push('|---|---|---|---|---|');
  L.push(`| 걸음 슬롯(09장 §2) | ${step.length} 슬롯 | 0 | **${sum(step)}** | ${unk(step).length} 슬롯 |`);
  L.push(`| 리포트 \`{r_*}\`(§2-d) | ${rep.length} 슬롯 | 0 | **${sum(rep)}** | ${unk(rep).length} 슬롯 |`);
  L.push(`| 타로 키(08장 §1) | ${tarotKeys} 키 | ${tarotA}(ⓐ) | **${tarotB + tarotC}**(ⓑ ${tarotB} + ⓒ 수리 ${tarotC}) | 0 |`);
  L.push('| (99) 궁합 2인(`0204`) | 12 셀 | 12 | 0 | 0 |');
  L.push(`| **합** | | **${tarotA + 12}** | **${sum(step) + sum(rep) + tarotB + tarotC}** | **${unk(step).length + unk(rep).length}** |`);
  L.push('');
  L.push(`## 걸음 슬롯 ${step.length} — 슬롯별`);
  L.push('');
  L.push('| 슬롯 | 면 | 조건 축(읽힌 것) | 자리 |');
  L.push('|---|---|---|---|');
  for (const r of step) L.push(`| \`${r.name}\` | ${r.faces} | ${r.axisWhy} | ${r.budget === null ? '**?**' : r.budget} |`);
  L.push('');
  L.push('## 리포트 `{r_*}` 12 — 슬롯별');
  L.push('');
  L.push('| 슬롯 | 조건 축(읽힌 것) | 자리 |');
  L.push('|---|---|---|');
  for (const r of rep) L.push(`| \`${r.name}\` | ${r.axisWhy} | ${r.budget === null ? '**?**' : r.budget} |`);
  L.push('');
  L.push('## ★읽을 수 없는 축 — `?` 슬롯 목록 (지어내지 않고 남긴다)');
  L.push('');
  L.push('> 09장 §2·§2-d 의 **출처 필드 칸이 필드 이름만 말하고 「몇 갈래인지」를 안 말한** 슬롯들이다.');
  L.push('> ⛔여기를 추측으로 채우면 예산표가 **지어낸 수**가 된다. 채우는 길은 두 가지 —');
  L.push('> 감독이 09장에 조건 축을 적거나(권장), 이 자의 축 사전에 **근거를 달아** 등재한다.');
  L.push('');
  L.push('| 슬롯 | 출처 필드(원문) |');
  L.push('|---|---|');
  for (const r of [...step, ...rep]) if (r.budget === null) L.push(`| \`${r.name}\` | ${r.field} |`);
  L.push('');
  L.push('## 축 사전 (수의 출처)');
  L.push('');
  L.push('| 축 | 수 | 근거 |');
  L.push('|---|---|---|');
  for (const [k, v] of Object.entries(AXES)) L.push(`| \`${k}\` | ${v.n} | ${v.why} |`);
  L.push('');
  return { md: `${L.join('\n')}\n`, step, rep, totals: { step: sum(step), rep: sum(rep), tarotA, tarotB, tarotC, tarotKeys, unknown: unk(step).length + unk(rep).length } };
}

export function budget(allIs = 6) { return render(allIs); }

/**
 * ★**예산표의 자리를 키 이름으로** 펼친다 — 조건 2 의 팩 뼈대가 이것을 그대로 쓴다.
 *
 * 이름 규칙: `step.<슬롯>.<면>.<축값…>` · `report.<슬롯>.<축값…>` · 타로는 08장 키 그대로.
 * ⚠️축에 **이름이 없으면**(`values: null`) 자리값 `c1`… 을 쓴다 — ⛔지어내지 않는다는 뜻이고
 *   그 수(`positional`)를 같이 돌려준다.
 * ⚠️`?` 슬롯은 **키가 없다** — 조건을 모르면 자리를 못 만든다(그 수도 돌려준다).
 */
export function keysOf(allIs = 6) {
  const bare = (s) => s.replace(/[{}]/g, '');
  const combos = (hits) => hits.reduce((acc, h) => {
    const vals = h.values || Array.from({ length: h.n }, (_, i) => `c${i + 1}`);
    return acc.flatMap((prefix) => vals.map((v) => [...prefix, v]));
  }, [[]]);

  const keys = [];
  let positional = 0;
  let unknownSlots = 0;

  const t = mdTable(md09, '## 2. 슬롯');
  for (const r of t.body) {
    const hits = axesOf(r[1]);
    for (const name of expandSlots(r[0])) {
      if (!hits) { unknownSlots += 1; continue; }
      if (product(hits) === 0) continue;                  // 다른 갈래가 세는 슬롯(타로)
      if (hits.some((h) => !h.values)) positional += 1;
      for (const face of facesOf(r[3], allIs)) {
        for (const c of combos(hits)) keys.push(['step', bare(name), face, ...c].join('.'));
      }
    }
  }

  const rt = mdTable(md09, '## 2-d.');
  for (const r of rt.body) {
    const hits = axesOf(r[1]);
    const name = bare((r[0].match(/\{[^}]+\}/) || ['?'])[0]);
    if (!hits) { unknownSlots += 1; continue; }
    if (product(hits) === 0) continue;
    if (hits.some((h) => !h.values)) positional += 1;
    for (const c of combos(hits)) keys.push(['report', name, ...c].join('.'));
  }

  /* 타로 — **써야 하는 것**만(ⓑ 132 + ⓒ 8). ⓐ 36 은 옛 팩에서 옮겨 오는 자리라 뼈대가 아니다. */
  const cSet = new Set(CONFIRMED_C.map(([id, axis]) => `tarot.${id}.${axis === 'upright' ? 'up' : 'rev'}.core`));
  for (const card of MAJORS) {
    for (const side of ['up', 'rev']) {
      for (const ax of MEANING_AXES) {
        const k = `tarot.${card.id}.${side}.${ax}`;
        if (ax === 'core' && !cSet.has(k)) continue;      // ⓐ — 이미 있는 문장이 옮겨 온다
        keys.push(k);
      }
    }
  }
  return { keys, positional, unknownSlots };
}

if (process.argv[1] && process.argv[1].endsWith('0212-copy-budget.mjs')) {
  const six = render(6);
  const three = render(3);
  mkdirSync(join(ROOT, OUT), { recursive: true });
  writeFileSync(join(ROOT, OUT, 'copy-budget.md'),
    `${six.md}\n---\n\n## ⚠️\`all\` 을 3 으로 세면 (알갱이가 섞여 있어 둘 다 낸다)\n\n`
    + `걸음 슬롯 합 **${three.totals.step}** · 총 써야 하는 것 **${three.totals.step + three.totals.rep + three.totals.tarotB + three.totals.tarotC}**\n`,
    'utf8');
  const say = (k, v) => console.log(`${k.padEnd(26)} ${v}`);
  const t = six.totals;
  say('걸음 슬롯', `${six.step.length} 슬롯 · 자리 ${t.step} · ? ${six.step.filter((r) => r.budget === null).length}`);
  say('리포트 {r_*}', `${six.rep.length} 슬롯 · 자리 ${t.rep} · ? ${six.rep.filter((r) => r.budget === null).length}`);
  say('타로 키', `${t.tarotKeys} = ⓐ ${t.tarotA} + ⓒ ${t.tarotC} + ⓑ ${t.tarotB}`);
  say('(99) 궁합 2인', '12 (이미 있음)');
  say('★총 써야 하는 것', t.step + t.rep + t.tarotB + t.tarotC);
  say('★지금 있는 것', t.tarotA + 12);
  say('★읽을 수 없는 축', `${t.unknown} 슬롯`);
  say('all=3 으로 세면', `걸음 ${three.totals.step} · 총 ${three.totals.step + three.totals.rep + three.totals.tarotB + three.totals.tarotC}`);
  say('산출', `${OUT}/copy-budget.md`);
}
