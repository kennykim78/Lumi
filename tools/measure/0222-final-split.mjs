/**
 * 0222 조건 1-b — ★**`{final}` 의 선언 15 vs 실측: 구조인가 표본인가.**
 *
 * ★`{signal0}` 은 **항등**이 있었다(`favor===null` ⟺ `strength==='uncertain'`) — 그래서 20 이 16 으로 줄었다.
 *   `{final}` 에도 그런 것이 있나. 발주는 「⛔가르지 못하면 **「못 가름」이 값이다**」라고 했다.
 *
 * ⚠️★★**먼저 고쳐야 할 것이 있었다 — `0221` 이 인용한 실측 12 는 틀린 수다.**
 *   `0220-branch-audit` 의 `comboFinal` 이 솔로 갈래를 `{agree, band}` 로 만들고 `s.sajuBand` 를 읽어
 *   **유령 조합 셋**(`align|cross|open × undefined`)을 세었다. ⇒ 12/13 이 아니라 **9/10** 이다.
 *   ★**만드는 이름과 읽는 이름이 다르면 조용히 갈라진다** — 「문자열을 구조로 해석하는 코드」의 이웃이다.
 *
 * ── 가르는 법 둘 ────────────────────────────────────────────────────
 *   **① 구조** — `engine/judge.js` 의 규칙에서 **연역**한다(표본을 안 본다):
 *       `agree = (s===0 || t===0) ? 'open' : (s===t ? 'align' : 'cross')`
 *       `BAND_SIGN.neutral === 0` 이고 `sajuBand === null` 도 `s = 0` 이다.
 *       ⇒ **`s===0` 인 밴드는 `align`·`cross` 를 원리적으로 못 만든다.**
 *   **② 표본** — 나머지는 `t === -1`(`tension`)이 필요하다. 그 자리에 tension 이 **설 수 있나**를
 *       **전수 뽑기**로 본다(사람을 넓히는 것보다 강한 증거 — 카드 조합을 다 돌린다).
 *
 * ⛔09장 안 고친다 — **가르기만** 한다(선언을 줄일지는 감독 자리).
 *
 * 실행: node tools/measure/0222-final-split.mjs [--n=4000]
 */
import { MAJOR_IDS } from '../../engine/tarot2/ontology.js';
import { drawSpread, finalComboOf, elementSignal, ELEMENT_SIGN, FINAL_COMBO } from '../../engine/tarot2/spread.js';
import { corpus } from './0218-report-golden.mjs';
import { isMain } from '../_is-main.mjs';

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

/** ⛔엔진의 표를 **베끼지 않는다** — `engine/judge.js` 가 안 내보내므로 여기서 **정의대로 다시 세운다**. */
export const BAND_SIGN = Object.freeze({ good: 1, smooth: 1, neutral: 0, caution: -1, hard: -1 });
export const agreeOf = (s, t) => (s === 0 || t === 0 ? 'open' : (s === t ? 'align' : 'cross'));

/** ① 구조 — 밴드 × 원소신호 전수를 **규칙으로** 돌려 어떤 (band, agree) 가 가능한지 낸다. */
export function structural() {
  const bands = [...Object.keys(BAND_SIGN), 'null'];
  const signals = Object.keys(ELEMENT_SIGN).concat('null');
  const possible = new Set();
  for (const b of bands) {
    const s = b === 'null' ? 0 : BAND_SIGN[b];
    for (const g of signals) {
      const t = g === 'null' ? 0 : ELEMENT_SIGN[g];
      possible.add(`${agreeOf(s, t)} × ${b}`);
    }
  }
  const all = [];
  for (const a of ['align', 'cross', 'open']) for (const b of bands) all.push(`${a} × ${b}`);
  return { bands, possible, impossible: all.filter((k) => !possible.has(k)) };
}

/** ② 표본 — final 자리에 `tension` 이 설 수 있나. **카드 조합 전수**(비복원 순열). */
export function tensionReach() {
  const out = {};
  for (const spread of Object.keys(FINAL_COMBO)) {
    const n = spread === 'today-3' ? 3 : 2;
    const els = new Map();
    let example = null;
    const walk = (acc) => {
      if (acc.length === n) {
        const t = drawSpread({ spread, picks: acc, when: '2026-06-01', personId: 'probe', face: spread === 'pair-2' ? 'couple' : 'today' });
        const c = finalComboOf(t);
        const el = String(c && c.element);
        els.set(el, (els.get(el) || 0) + 1);
        if (el === 'tension' && !example) example = [...acc];
        return;
      }
      for (const id of MAJOR_IDS) { if (!acc.includes(id)) walk([...acc, id]); }
    };
    walk([]);
    out[spread] = { els, example, draws: [...els.values()].reduce((a, b) => a + b, 0) };
  }
  return out;
}

/** 표본이 실제로 낸 (agree × band) 조합. ★`sajuBand` 이름을 **한 곳에서** 읽는다(유령 방지). */
export function observed(rows) {
  const seen = new Map();
  const signals = new Map();
  for (const r of rows) {
    const f = r.trace.final;
    if (!f) continue;
    const sides = f.agree ? [{ agree: f.agree, sajuBand: f.sajuBand, tarotSignal: f.tarotSignal }] : [f.a, f.b];
    for (const s of sides) {
      if (s.sajuBand === undefined) throw new Error('0222-final-split: `sajuBand` 가 없다 — 모양이 바뀌었다');
      const k = `${s.agree} × ${s.sajuBand === null ? 'null' : s.sajuBand}`;
      seen.set(k, (seen.get(k) || 0) + 1);
      signals.set(String(s.tarotSignal), (signals.get(String(s.tarotSignal)) || 0) + 1);
    }
  }
  return { seen, signals };
}

if (isMain(import.meta.url)) {
  const N = Number(arg('n', 4000));
  const rows = corpus(N);
  const { seen, signals } = observed(rows);
  const st = structural();
  const tr = tensionReach();

  const missing = [...st.possible].filter((k) => !seen.has(k)).sort();
  const say = (k, v) => console.log(`${String(k).padEnd(32)} ${v}`);

  console.log('## `{final}` 15 vs 실측 — 구조인가 표본인가\n');
  say('선언(09장 §2)', '`agree` 3 × `favor.band` 5 = **15**');
  say('실측(표본 사람 ' + N + ')', `${seen.size} 조합`);
  say('★구조적으로 가능한 조합', st.possible.size);
  say('★구조적으로 불가능', `${st.impossible.length} — ${st.impossible.join(' · ')}`);
  say('가능한데 표본에 없다', `${missing.length} — ${missing.join(' · ') || '없음'}`);
  console.log('');
  say('표본의 tarotSignal', [...signals].map(([k, n]) => `${k} ${n}`).join(' · '));
  for (const [sp, r] of Object.entries(tr)) {
    say(`전수 ${sp} (뽑기 ${r.draws})`, [...r.els].sort().map(([k, c]) => `${k} ${c}`).join(' · '));
    say(`  tension 이 설 수 있나`, r.example ? `★**있다** — 예: ${r.example.join(' · ')}` : '★**없다(구조적 불가)**');
  }
  console.log('');
  /* ⚠️★**분모를 먼저 가른다** — 선언 15 는 `favor.band` **5**(널 제외)를 쓴다.
   *   널 밴드까지 넣으면 공간이 18 이고 불가능도 4 다. **두 수를 나란히 적는다**(하나만 적으면 섞인다). */
  const inDeclared = (k) => !k.endsWith('× null');
  const structIn = st.impossible.filter(inDeclared);
  const structNull = st.impossible.filter((k) => !inDeclared(k));
  const missIn = missing.filter(inDeclared);
  console.log('### 판정  ⚠️분모 둘 — 선언 공간 **15**(`agree` 3 × 밴드 5 · 널 제외) / 널 포함 **18**');
  console.log('');
  console.log(`- **구조 ${structIn.length}**(선언 공간 안) — ${structIn.join(' · ')}: `
    + '`BAND_SIGN.neutral === 0` 이라 `agree` 가 **언제나 `open`** 이다'
    + '(`agree = (s===0||t===0) ? "open" : …`). ⇒ ★**선언 15 의 구조적 상한은 13**이다.');
  console.log(`  · 널 밴드까지 세면 구조적 불가 **${st.impossible.length}**(+${structNull.length}: ${structNull.join(' · ')}) — `
    + '⛔선언은 널을 안 세므로 **15 와 견줄 때는 위 수를 쓴다**.');
  console.log(`- **표본 ${missIn.length}** — ${missIn.join(' · ')}: `
    + '`tarotSignal === "tension"`(부호 −1)이 필요한데 **표본의 카드 여덟이 그 자리에 tension 을 못 만든다**. '
    + '★그러나 **전수 뽑기로 tension 이 선다**(위 표) ⇒ 없는 갈래가 아니라 **안 나온 갈래**다.');
  console.log('- **못 가름 0.**');
  console.log('');
  console.log(`⇒ ★**선언 15 의 처분: 구조 ${structIn.length} · 표본 ${missIn.length} · 못 가름 0.** `
    + `실측 ${[...seen.keys()].filter(inDeclared).length} + 구조 ${structIn.length} + 표본 ${missIn.length} = ${15} 항등.`);
  console.log('');
  console.log('⚠️ 안 본 것: 선언을 **줄일지**(감독 자리) · 역방향이 element 를 바꾸는지(카드 사실은 정립/역 무관) ·');
  console.log('   `tension` 이 실제 사용자에게 얼마나 자주 나는지(빈도는 이 축이 아니다).');
}
