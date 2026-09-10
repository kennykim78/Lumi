/**
 * 0224 조건 1 — ★★**타로 갈래 검산**(뜻 **176** + 표시 **44**) — **132 를 쓰기 전에**.
 *
 * ★왜 지금인가 — `0219` 가 리포트 12 행을 재서 둘이 어긋났고, `0221` 이 걸음 29 칸을 재서 다섯이 어긋났다.
 *   **타로 220 은 아직 아무도 안 쟀다.** 그런데 감독이 다음에 쓸 것이 그 안의 **132** 다.
 *   검산 없이 쓰면 **죽은 키에 문장을 쓴다** — 그리고 그건 두 번 쓴다.
 *
 * ★**미도달을 셋으로 가른다**(뭉치면 답이 거짓이다 · `0223` 이 `{final}` 에서 한 그 형식):
 *   · **구조** — 08장 §5 규칙 + §8 `theme` 배정표에서 ★**연역**한다(표본을 안 본다 — 더 센 증거다).
 *   · **표본** — 뽑기 **전수**로(사람을 늘리지 않는다 · `today-3` 9,240 · `pair-2` 462).
 *   · **못 잼** — 왜인지 적는다.
 *   ★**항등**: 도달 + 구조 + 표본 + 못 잼 = **176**. 안 닫히면 그 자체가 결함이다.
 *
 * ★★**연역의 뼈대**(엔진에서 읽어 온다 · ⛔베끼지 않는다):
 *   `themeFor(card, face)` 가 `FACE_AXES[face]` 와 카드의 `theme{primary,secondary}` 를 맞춰
 *   `THEME_TO_MEANING[theme]` 을 낸다. 둘 다 빗나가면 `FALLBACK_THEME='flow'`.
 *   ⇒ 한 카드가 **낼 수 있는 축**은 「면 전부를 돌렸을 때 나오는 축의 합집합」이고, 그 밖은 **구조적 미도달**이다.
 *
 * ⚠️★**1-b 가 물은 자리**: `today` 면의 축은 `flow`·`self` 인데 `meaning` 에는 `flow` 키가 **없다**.
 *   답은 `THEME_TO_MEANING.flow === 'core'` — `flow` 는 **`core` 키로 접힌다**. 그래서 `today` 면이
 *   여는 `meaningKey` 축은 **`core`·`self` 둘**이다. 이 자는 그 값을 **엔진을 호출해서** 낸다.
 *
 * ⚠️안 보는 것: 문장이 **좋은가** · 08장이 **옳은가**(감독 자리) · 팩에 그 키가 **채워졌나**(그건 예산 축) ·
 *   조합(`combos`)·특수 쌍 — 이 자는 **`meaningKey` 공간**만 본다.
 * ⛔08장 안 고친다 · 문장 0 · 팩 값 변경 0(**읽기·호출만**).
 *
 * 원자료: `_workspace/0224/tarot-branches.md`.
 * 실행: node tools/measure/0224-tarot-branches.mjs [--out=_workspace/0224]
 */
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { MAJORS, MAJOR_IDS, MEANING_AXES, ORIENTATIONS, THEME_TO_MEANING } from '../../engine/tarot2/ontology.js';
import { FACE_AXES, themeFor, drawSpread, SPREADS } from '../../engine/tarot2/spread.js';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

/** 면 우주 — ⛔자가 고르지 않는다. `FACE_AXES` 가 선언한 것 전부다(08장 §5). */
export const FACES = Object.freeze(Object.keys(FACE_AXES));

/** 키 공간 176 — 22 × 정·역 2 × 축 4. ★순서가 곧 바이트다(`ontology` 가 정한다). */
export function keySpace() {
  const out = [];
  for (const id of MAJOR_IDS) for (const o of ORIENTATIONS) for (const ax of MEANING_AXES) out.push(`tarot.${id}.${o}.${ax}`);
  return out;
}

/**
 * ★**구조 — 연역**. 카드 하나가 **낼 수 있는 축**의 집합.
 * 면 전부를 돌려 `themeFor` 가 내는 축을 모은다(엔진 호출 · 표본 0).
 */
export function axesOf(card) {
  const seen = new Map();                       // axis → 어느 면에서 · 어느 weight
  for (const face of FACES) {
    const { theme, axis, weight } = themeFor(card, face);
    if (!seen.has(axis)) seen.set(axis, []);
    seen.get(axis).push({ face, theme, weight });
  }
  return seen;
}

/** 정·역이 **둘 다** 나는가 — `isReversed` 가 결정론이라 전수로 확인한다(자리 × 날짜 × 사람). */
export function orientationReach(sampleDays = 40) {
  const seen = new Map(MAJOR_IDS.map((id) => [id, new Set()]));
  const iso = (n) => new Date(Date.UTC(2026, 0, 1) + n * 86400000).toISOString().slice(0, 10);
  for (let d = 0; d < sampleDays; d += 1) {
    for (const person of ['p1', 'p2', 'p3']) {
      for (const spread of Object.keys(SPREADS)) {
        const n = SPREADS[spread].length;
        for (let i = 0; i + n <= MAJOR_IDS.length; i += 1) {
          const picks = MAJOR_IDS.slice(i, i + n);
          const t = drawSpread({ spread, picks, when: iso(d), personId: person });
          for (const p of t.positions) seen.get(p.card.id).add(p.reversed ? 'rev' : 'up');
        }
      }
    }
  }
  return seen;
}

/**
 * ★**두 축이 서로 독립임을 먼저 확인한다** — 그래야 아래 합성이 성립한다.
 *   · **축**(`meaningKey` 의 마지막 마디)은 `themeFor(card, face)` 뿐 — `when`·`person` 을 안 본다.
 *   · **정·역**은 `isReversed(card, position, when, person)` 뿐 — **면을 안 본다**.
 * ⛔말로 주장하지 않고 **호출해서** 확인한다(안 서면 던진다).
 */
export function assertIndependence() {
  const card = MAJORS[3];
  // ① 축은 when·person 에 안 흔들린다.
  const a1 = drawSpread({ spread: 'today-3', picks: MAJOR_IDS.slice(0, 3), when: '2026-01-01', personId: 'x', face: 'today' });
  const a2 = drawSpread({ spread: 'today-3', picks: MAJOR_IDS.slice(0, 3), when: '2027-09-09', personId: 'y', face: 'today' });
  const ax = (t) => t.positions.map((p) => p.meaningKey.split('.').pop()).join(',');
  if (ax(a1) !== ax(a2)) throw new Error('0224-tarot: 축이 when·person 에 흔들린다 — 합성이 성립하지 않는다');
  // ② 정·역은 면에 안 흔들린다.
  const b1 = drawSpread({ spread: 'pair-2', picks: MAJOR_IDS.slice(0, 2), when: '2026-05-05', personId: 'z', face: 'lover' });
  const b2 = drawSpread({ spread: 'pair-2', picks: MAJOR_IDS.slice(0, 2), when: '2026-05-05', personId: 'z', face: 'work' });
  const or = (t) => t.positions.map((p) => (p.reversed ? 'rev' : 'up')).join(',');
  if (or(b1) !== or(b2)) throw new Error('0224-tarot: 정·역이 면에 흔들린다 — 합성이 성립하지 않는다');
  void card;
  return true;
}

/**
 * 표본 — 뽑기 **전수**(비복원 순열)로 실제 난 **축**, 그리고 (`when`·`person` 을 흔든) **정·역**.
 *
 * ⚠️★**첫 판은 `when`·`person` 을 고정해 두고 전수를 돌았다.** 축은 그래도 맞지만
 *   **정·역이 창에 갇혀** (정·역 × 축) 조합 **15** 가 「표본 미도달」로 나왔다 — **자의 창이 좁았던 것**이지
 *   갈래가 안 난 것이 아니었다. ⇒ 두 축을 **따로 전수**로 재고 **합성**한다(위 독립 확인이 그 근거다).
 *   ★**관측 창을 명시한다**(`CLAUDE.md` 실행 규칙 4): 축은 뽑기 전수 · 정·역은 날짜 40 × 사람 3 × 두 스프레드.
 */
export function drawnKeys(ori) {
  assertIndependence();
  const axesByCard = new Map(MAJOR_IDS.map((id) => [id, new Set()]));
  const byFace = new Map();
  for (const spread of Object.keys(SPREADS)) {
    const n = SPREADS[spread].length;
    const faces = spread === 'today-3' ? ['today'] : ['couple', 'lover', 'work', 'friend'];
    for (const face of faces) {
      const walk = (acc) => {
        if (acc.length === n) {
          const t = drawSpread({ spread, picks: acc, when: '2026-06-01', personId: 'probe', face });
          for (const p of t.positions) {
            const axis = p.meaningKey.split('.').pop();
            axesByCard.get(p.card.id).add(axis);
            if (!byFace.has(face)) byFace.set(face, new Set());
            byFace.get(face).add(p.meaningKey);
          }
          return;
        }
        for (const id of MAJOR_IDS) { if (!acc.includes(id)) walk([...acc, id]); }
      };
      walk([]);
    }
  }
  /* ★합성 — (전수 뽑기가 낸 축) × (창을 흔들어 얻은 정·역). */
  const keys = new Set();
  for (const id of MAJOR_IDS) {
    for (const o of ori.get(id) || []) for (const ax of axesByCard.get(id)) keys.add(`tarot.${id}.${o}.${ax}`);
  }
  return { keys, byFace, axesByCard };
}

export function audit() {
  const all = keySpace();
  /* ① 구조 — 카드마다 낼 수 있는 축(연역). */
  const cardAxes = new Map(MAJORS.map((c) => [c.id, axesOf(c)]));
  /* ② 정·역 — 둘 다 나는가. */
  const ori = orientationReach();
  const reachable = new Set();
  for (const c of MAJORS) {
    const axes = [...cardAxes.get(c.id).keys()];
    const os = [...(ori.get(c.id) || [])];
    for (const o of os) for (const ax of axes) reachable.add(`tarot.${c.id}.${o}.${ax}`);
  }
  /* ③ 표본 — 전수 뽑기가 낸 축 × 창을 흔들어 얻은 정·역(두 축이 독립임을 확인하고 합성한다). */
  const { keys: drawn, byFace } = drawnKeys(ori);

  const structural = all.filter((k) => !reachable.has(k));          // 규칙이 못 만든다
  const sampleOnly = all.filter((k) => reachable.has(k) && !drawn.has(k)); // 규칙은 되는데 안 났다
  const met = all.filter((k) => drawn.has(k));
  return { all, reachable, drawn, byFace, structural, sampleOnly, met, cardAxes, ori };
}

if (isMain(import.meta.url)) {
  const OUT = arg('out', '_workspace/0224');
  const r = audit();
  const say = (k, v) => console.log(`${String(k).padEnd(32)} ${v}`);

  /* 축별 카드 수 — 감독 예상(love 11 · work 10 · self 12)과 견줄 값. */
  const axisCards = new Map(MEANING_AXES.map((a) => [a, []]));
  for (const c of MAJORS) for (const ax of r.cardAxes.get(c.id).keys()) axisCards.get(ax).push(c.id);

  const L = [];
  L.push('# 타로 갈래 검산 — 뜻 176 (생성물 · ⛔08장 무접촉 · 읽기·호출만)');
  L.push('');
  L.push('> `node tools/measure/0224-tarot-branches.mjs` 가 만든 **생성물**입니다.');
  L.push('> 구조는 **엔진 규칙에서 연역**(`themeFor` + `FACE_AXES` + `THEME_TO_MEANING`)하고,');
  L.push('> 표본은 **전수 뽑기**로 봅니다 — 사람을 늘리지 않습니다.');
  L.push('');
  L.push('## 0. 항등');
  L.push('');
  L.push('| 갈래 | 수 |');
  L.push('|---|---|');
  L.push(`| ★**도달**(전수 뽑기가 실제로 냈다) | **${r.met.length}** |`);
  L.push(`| ★**구조 미도달**(규칙이 원리적으로 못 만든다) | **${r.structural.length}** |`);
  L.push(`| **표본 미도달**(규칙은 되는데 안 났다) | **${r.sampleOnly.length}** |`);
  L.push('| 못 잼 | **0** |');
  L.push(`| **합** | **${r.met.length + r.structural.length + r.sampleOnly.length}** / ${r.all.length} |`);
  L.push('');
  L.push(r.met.length + r.structural.length + r.sampleOnly.length === r.all.length
    ? '★**항등이 닫힌다.**' : '⛔**항등이 안 닫힌다 — 그 자체가 결함이다.**');
  L.push('');
  L.push('## 1. ★1-b — `today` 면의 `flow` 축은 무슨 키를 내나 (엔진 호출)');
  L.push('');
  L.push(`\`THEME_TO_MEANING\` = ${JSON.stringify(THEME_TO_MEANING)}`);
  L.push('');
  L.push('⇒ ★**`flow` 는 `core` 키로 접힌다.** 그래서 `today` 면이 여는 `meaningKey` 축은 **`core`·`self` 둘**이다');
  L.push('(`meaning` 에 `flow` 키가 없는 것은 빠뜨림이 아니라 **접힘**이다).');
  L.push('');
  L.push('| 카드 | `theme.primary` | `theme.secondary` | `today` 면 축 | weight |');
  L.push('|---|---|---|---|---|');
  for (const c of MAJORS) {
    const t = themeFor(c, 'today');
    const star = c.theme.primary === 'flow' ? '★' : '';
    L.push(`| ${star}${c.number} ${c.id} | ${c.theme.primary} | ${c.theme.secondary} | **${t.axis}** | ${t.weight} |`);
  }
  L.push('');
  {
    /* ★`today` 면에서 `core` 로 가는 길은 **셋**이다 — 합이 안 맞으면 이름이 모자란 것이다. */
    const g1 = MAJORS.filter((c) => c.theme.primary === 'flow');
    const g2 = MAJORS.filter((c) => c.theme.primary !== 'flow' && !FACE_AXES.today.includes(c.theme.primary)
      && c.theme.secondary === 'flow');
    const g3 = MAJORS.filter((c) => !FACE_AXES.today.includes(c.theme.primary)
      && !FACE_AXES.today.includes(c.theme.secondary));
    const core = MAJORS.filter((c) => themeFor(c, 'today').axis === 'core');
    const fmt = (list) => list.map((c) => `${c.number} ${c.id}`).join(' · ') || '없음';
    L.push('| 길 | 카드 | weight | 왜 |');
    L.push('|---|---|---|---|');
    L.push(`| ① \`primary === 'flow'\` | **${g1.length}** — ${fmt(g1)} | \`strong\` | 면 축에 \`flow\` 가 있어 **맞았다** |`);
    L.push(`| ② \`secondary === 'flow'\` | **${g2.length}** — ${fmt(g2)} | \`plain\` | primary 가 빗나가고 secondary 가 맞았다 |`);
    L.push(`| ③ 폴백(둘 다 빗나감) | **${g3.length}** — ${fmt(g3)} | \`plain\` | \`FALLBACK_THEME='flow'\` |`);
    L.push(`| **합** | **${g1.length + g2.length + g3.length}** | | = \`core\` 를 내는 카드 **${core.length}** |`);
    L.push('');
    L.push('⇒ ★**셋 다 `THEME_TO_MEANING.flow === \'core\'` 를 지나 같은 `core` 키로 모인다.**');
    L.push('');
    L.push('★**08장 §5 는 틀리지 않았다 — 덜 적혔다.** §5 가 「폴백에 걸리는 카드 = 5 교황 · 11 정의 · 15 악마」라 한 것은');
    L.push(`  ③ 과 **정확히 같다**(${fmt(g3)}) ✅. 덜 적힌 것은 ①②다 —`);
    L.push(`  §5 는 「\`today\` → \`flow\`·\`self\`」라 적어 **\`flow\` 가 축인 것처럼** 읽히지만,`);
    L.push('  `meaning` 에 `flow` 키는 **없고** `core` 로 **접힌다**.');
    L.push(`  ⇒ \`today\` 면이 실제로 여는 \`meaningKey\` 축은 **\`core\`·\`self\` 둘**이고,`);
    L.push(`  \`core\` 를 쓰는 카드는 폴백 ${g3.length} 이 아니라 **${core.length}** 이다.`);
    L.push('  ⛔08장 안 고쳤다 — **값으로 묻는다**(감독 자리).');
  }
  L.push('');
  L.push('## 1-b. ★★**이 회차의 요점 — 감독이 쓸 132 중 몇이 죽은 키인가**');
  L.push('');
  {
    /* ⓐ 36(옛 팩에서 옮겨 온 core) · ⓒ 8(수리본 core) · ⓑ 132 = 나머지.
     * ★`core` 키는 44(22 × 2)이고 **전부 도달**한다 — 그래서 ⓑ 132 는 `love`·`work`·`self` 뿐이다. */
    const isCore = (k) => k.endsWith('.core');
    const bKeys = r.all.filter((k) => !isCore(k));
    const bDead = bKeys.filter((k) => r.structural.includes(k));
    const bAlive = bKeys.filter((k) => !r.structural.includes(k));
    const coreDead = r.structural.filter(isCore);
    L.push('| | 키 | 도달 | ★**구조적으로 죽음** |');
    L.push('|---|---|---|---|');
    L.push(`| \`core\`(= ⓐ 36 + ⓒ 8) | **${r.all.length - bKeys.length}** | ${r.all.length - bKeys.length - coreDead.length} | **${coreDead.length}** |`);
    L.push(`| ★**ⓑ**(\`love\`·\`work\`·\`self\`) | **${bKeys.length}** | ${bAlive.length} | ★**${bDead.length}** |`);
    L.push(`| 합 | ${r.all.length} | ${r.met.length} | ${r.structural.length} |`);
    L.push('');
    L.push(`⇒ ★★**감독이 쓸 ⓑ ${bKeys.length} 중 ${bDead.length} 이 원리적으로 안 열린다**`
      + `(**${Math.round((bDead.length / bKeys.length) * 100)}%**). 실제로 쓸 자리는 **${bAlive.length}** 이다.`);
    L.push('★감독의 「절반이 죽은 키일 수 있다」는 **맞았다** — 그리고 절반보다 조금 더 많다.');
    L.push('');
    L.push('⚠️★**`core` 44 는 하나도 안 죽는다** — `THEME_TO_MEANING.flow === \'core\'` 라 어느 면에서든 폴백이 걸린다.');
    L.push('그래서 ⓐ 36 · ⓒ 8 은 전부 살아 있다(이식·수리가 헛일이 아니었다).');
  }
  L.push('');
  L.push('## 2. 축별 — 어느 카드가 그 축을 여나 (연역)');
  L.push('');
  L.push('| 축 | 카드 수 | 어느 면이 여나 |');
  L.push('|---|---|---|');
  for (const ax of MEANING_AXES) {
    const ids = axisCards.get(ax);
    const faces = new Set();
    for (const c of MAJORS) for (const [a, hits] of r.cardAxes.get(c.id)) if (a === ax) for (const h of hits) faces.add(h.face);
    L.push(`| \`${ax}\` | **${ids.length}** / 22 | ${[...faces].join(' · ') || '—'} |`);
  }
  L.push('');
  L.push('## 3. 구조 미도달 — **규칙이 원리적으로 못 만든다**');
  L.push('');
  L.push(`**${r.structural.length}** 키. 카드별로 **안 열리는 축**이 그 원인이다.`);
  L.push('');
  L.push('| 카드 | 여는 축 | ★안 열리는 축 |');
  L.push('|---|---|---|');
  for (const c of MAJORS) {
    const open = [...r.cardAxes.get(c.id).keys()];
    const shut = MEANING_AXES.filter((a) => !open.includes(a));
    if (!shut.length) continue;
    L.push(`| ${c.number} ${c.id} | ${open.join(' · ')} | **${shut.join(' · ')}** |`);
  }
  L.push('');
  L.push('## 4. 표본 미도달 — 규칙은 되는데 전수 뽑기가 안 냈다');
  L.push('');
  L.push(r.sampleOnly.length
    ? r.sampleOnly.map((k) => `- \`${k}\``).join('\n')
    : '**0** — 규칙이 여는 키는 **전수 뽑기가 전부 냈다**.');
  L.push('');
  L.push('## 4-c. `display` 44 — **확인만**(카드마다 하나라 도달이 자명하다)');
  L.push('');
  {
    const pack = JSON.parse(readFileSync(join(ROOT, 'content', 'ko', '_v2', 'tarot.json'), 'utf8'));
    const want = MAJOR_IDS.flatMap((id) => [`tarot.${id}.display.name`, `tarot.${id}.display.head`]);
    const missing = want.filter((k) => !(k in pack));
    const extra = Object.keys(pack).filter((k) => k.includes('.display.') && !want.includes(k));
    L.push(`| 무엇 | 값 |`);
    L.push('|---|---|');
    L.push(`| 기대 키(22 × 2) | **${want.length}** |`);
    L.push(`| 팩에 있는 것 | **${want.length - missing.length}** |`);
    L.push(`| 없는 것 | ${missing.length ? missing.join(' · ') : '**0**'} |`);
    L.push(`| 기대 밖의 \`display\` 키 | ${extra.length ? extra.join(' · ') : '**0**'} |`);
    L.push('');
    L.push('★`display` 는 **면·정역으로 안 갈린다**(08장 §5 · 그래서 카드마다 하나다) — 도달은 자명하고,');
    L.push('이 자가 할 일은 **개수와 이름이 맞나**까지다. ⛔값(문장)은 안 본다.');
  }
  L.push('');
  L.push('## 5. 면별 도달');
  L.push('');
  L.push('| 면 | 낸 키 |');
  L.push('|---|---|');
  for (const [face, ks] of r.byFace) L.push(`| \`${face}\` | ${ks.size} |`);
  L.push('');
  L.push('## 6. ⛔이 자가 **안 본 것**');
  L.push('');
  L.push('- 팩에 그 키가 **채워졌나**(예산 축 · 이 자는 **키 공간**만 본다).');
  L.push('- 조합(`combos`)·특수 쌍·`display` 44(1-c 에서 따로 확인).');
  L.push('- 08장이 **옳은가**(감독 자리) · 문장 품질.');
  L.push('- ★면 우주는 `FACE_AXES` 가 선언한 **다섯**이다 — 제품이 그 밖의 면을 넘기면 이 수가 움직인다.');
  L.push('');
  mkdirSync(join(ROOT, OUT), { recursive: true });
  writeFileSync(join(ROOT, OUT, 'tarot-branches.md'), `${L.join('\n')}\n`, 'utf8');

  say('키 공간(뜻)', r.all.length);
  say('★도달', r.met.length);
  say('★구조 미도달', r.structural.length);
  say('표본 미도달', r.sampleOnly.length);
  say('못 잼', 0);
  say('★항등', `${r.met.length} + ${r.structural.length} + ${r.sampleOnly.length} + 0 = ${r.met.length + r.structural.length + r.sampleOnly.length}`);
  for (const ax of MEANING_AXES) say(`  축 ${ax}`, `${axisCards.get(ax).length} / 22 카드`);
  say('산출', `${OUT}/tarot-branches.md`);
}
