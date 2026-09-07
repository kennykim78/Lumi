#!/usr/bin/env node
/**
 * **(99) 궁합 문장 처분** — `pickChemLine` 이 고르는 문장 전수를 트레이스 위에 놓는다.
 * (지시 `0198` 조건 2 · ⛔코드 무접촉 · 새 문장 0)
 *
 * ── ★무엇을 세는가 ──────────────────────────────────────────────────────
 *   `engine/relationship.js: pickChemLine` 의 **실제 풀**(읽기만 했다):
 *     1차 `tone==='positive' && kind==='bestMatch'` → 없으면 2차 `positive` → 없으면 3차 전부.
 *   실팩에서는 1차가 비지 않으므로 **2인 궁합이 쓰는 문장은 그 1차 풀 전부**다.
 *   ⇒ 분모를 셋 다 찍는다(1차/2차/3차) — 어느 것을 봤는지 헷갈리지 않게.
 *
 * ── 판정 (조건 1 과 같은 넷) ────────────────────────────────────────────
 *   **B** 조건 바꿔 이식 — `relation` 필드로 조건을 붙일 수 있다(쌍을 **묘사**하는 문장).
 *   **C** 이식 불가 — 문장이 **없는 판단을 만든다**(제4조). 여기서는 두 갈래다:
 *        ① **최상급/순위 선언**(「제일」·「1등」·「최고봉」) — 2인 화면엔 비교할 **집단이 없다**.
 *        ② 근거 필드가 아예 없는 것.
 *
 * ── ⚠️이 자가 **안 보는 것** ────────────────────────────────────────────
 *   · 문장의 품질·톤 · 한국어 조사 처리 · vi 팩 · 「이 판정이 옳은가」(감독 자리).
 *   · **키워드 목록으로 최상급을 가른다** — 목록은 아래에 다 적혀 있고, 걸린 문장을 **전부 출력**한다
 *     (집계만 내면 목록이 좁은지 넓은지 알 수 없다).
 *
 * 사용: `node tools/measure/0198-chemline-map.mjs [--out=_workspace/0198]`
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const arg = (k, d) => { const m = process.argv.find((a) => a.startsWith(`--${k}=`)); return m ? m.slice(k.length + 3) : d; };
const OUT = arg('out', '_workspace/0198');

const pack = JSON.parse(readFileSync('content/ko/chemistry.json', 'utf8'));
const tier1 = pack.filter((c) => c.tone === 'positive' && c.kind === 'bestMatch');
const tier2 = pack.filter((c) => c.tone === 'positive');
const tier3 = pack;

/** ★최상급·순위 선언 표지 — **목록을 여기 다 적는다**(걸린 문장도 전부 찍는다). */
const SUPERLATIVE = ['제일', '1등', '일등', '최고', '최고봉', '가장', '골든', '오늘의 짝', '베스트', '탑'];
/** 쌍을 **묘사**하는 표지(관계 방향·오행 생극이 문장 안에 이미 있다 → `relation` 으로 조건이 붙는다). */
const DESCRIPTIVE = ['물을 대', '싹을 틔', '바람', '나무', '불이 붙', '운을 떼', '이야기를 열', '말끝', '거울'];

const hit = (t, list) => list.filter((w) => t.includes(w));

const rows = tier1.map((c) => {
  const sup = hit(c.template, SUPERLATIVE);
  const des = hit(c.template, DESCRIPTIVE);
  const verdict = sup.length ? 'C' : 'B';
  return {
    id: c.id,
    situation: c.situation,
    template: c.template,
    superlative: sup,
    descriptive: des,
    verdict,
    slot: verdict === 'B' ? '{attract} / {tension}' : null,
    field: verdict === 'B'
      ? 'relation.directional.aToB / bToA · relation.natal'
      : null,
    why: verdict === 'C'
      ? `최상급·순위 선언(${sup.join('·')}) — ★2인 화면엔 비교할 **집단이 없다**. 문장이 없는 판단을 만든다(제4조)`
      : `쌍을 묘사한다 — ${des.length ? `표지(${des.join('·')})가 ` : ''}\`relation\` 방향/오행으로 조건을 붙일 수 있다`,
  };
});

const nB = rows.filter((r) => r.verdict === 'B').length;
const nC = rows.length - nB;
const pc = (n) => `${((n / rows.length) * 100).toFixed(1)}%`;

const L = [];
L.push('# (99) 궁합 문장 처분 제안 (`0198` 조건 2 · ⛔구현 0)');
L.push('');
L.push('자 `tools/measure/0198-chemline-map.mjs` · `engine/relationship.js` **읽기만**.');
L.push('');
L.push('## 분모 — `pickChemLine` 의 세 단계');
L.push('');
L.push('| 단계 | 조건 | 문장 |');
L.push('|---|---|---|');
L.push(`| 1차(실제로 쓰인다) | \`tone='positive' && kind='bestMatch'\` | **${tier1.length}** |`);
L.push(`| 2차(1차가 비면) | \`tone='positive'\` | ${tier2.length} |`);
L.push(`| 3차(그마저 비면) | 전부 | ${tier3.length} |`);
L.push('');
L.push(`⇒ 실팩에서는 1차가 안 비므로 **2인 궁합이 쓰는 문장은 ${tier1.length} 개뿐**이다.`);
L.push(`   (팩에 ${tier3.length} 개가 있지만 ${tier3.length - tier1.length} 개는 **보드 전용**이라 이 경로로 안 나온다.)`);
L.push('');
L.push('## ★발견 — 2인 화면이 **모임 1등 문장**을 쓰고 있다');
L.push('');
L.push(`| 판정 | 문장 | 비율 |`);
L.push('|---|---|---|');
L.push(`| ⓑ 조건 바꿔 이식(쌍 묘사) | **${nB}** | ${pc(nB)} |`);
L.push(`| ⓒ 이식 불가(최상급·순위 선언) | **${nC}** | ${pc(nC)} |`);
L.push('');
L.push('★`kind = bestMatch` 는 **보드에서 「오늘 1등 짝」을 뽑을 때** 쓰라고 쓴 문장인데,');
L.push('  `generatePairwise`(2인)가 같은 풀을 쓴다. 2인 화면에는 **비교할 집단이 없으므로**');
L.push('  「제일」·「1등」·「이 모임에서 가장」은 **참이 아닌 판단**이다(헌법 제4조 정면 위반).');
L.push('  ⇒ 이식이 아니라 **그 자리에서 이미 결함**이다. 13장이 아니라 지금 고칠 자리일 수 있다(감독 판정).');
L.push('');
L.push('## 문장 전수 — 원자료 (집계만 보면 키워드 목록이 좁은지 알 수 없다)');
L.push('');
L.push(`최상급 표지 목록: ${SUPERLATIVE.map((w) => `\`${w}\``).join(' · ')}`);
L.push(`묘사 표지 목록: ${DESCRIPTIVE.map((w) => `\`${w}\``).join(' · ')}`);
L.push('');
L.push('| id | 상황 | 판정 | 걸린 표지 | 문장 |');
L.push('|---|---|---|---|---|');
for (const r of rows) {
  L.push(`| \`${r.id}\` | ${r.situation} | **${r.verdict}** | ${[...r.superlative, ...r.descriptive].join('·') || '—'} | ${r.template} |`);
}
L.push('');
L.push('## 제안 (⛔결정은 감독)');
L.push('');
L.push(`1. **ⓒ ${nC} 개는 2인 경로에서 뺀다** — 보드(\`{boardPair}\`)에서는 **맞는 문장**이라 폐기가 아니라 **자리 이동**이다.`);
L.push(`2. **ⓑ ${nB} 개는 조건을 \`relation\` 에 붙여 남긴다** — 「물을 대면 싹을 틔우는」류는 이미 오행 방향을 말하고 있다`);
L.push('   ⇒ `relation.directional.why.stemEl` · `natal` 로 **조건이 붙는다**(지금은 시드 난수로 뽑힌다).');
L.push(`3. **빈 자리** — 2인 전용 문장이 ${nB} 개뿐이라 09장 \`{attract}\`·\`{tension}\`·\`{flow_couple}\`·\`{understand}\``);
L.push('   네 슬롯을 채우기엔 **모자란다**. 새 문장은 **감독 문구 슬롯**이다(이 회차는 새 문장 0).');
/* ★키워드 판정의 **경계**를 스스로 드러낸다 — 둘 다 걸린 문장은 「폐기」가 아니라 「수리」 후보다. */
const both = rows.filter((r) => r.verdict === 'C' && r.descriptive.length);
L.push('');
L.push(`4. ★**ⓒ ${nC} 중 ${both.length}(${both.map((r) => `\`${r.id.slice(-2)}\``).join('·')})는 묘사 표지도 같이 걸렸다** —`);
L.push('   최상급 구절 한 조각만 빼면 **ⓑ 가 된다**. ⇒ 「폐기」가 아니라 **문장 수리** 후보다.');
L.push(`   ⇒ 실제 폐기 후보는 ${nC - both.length} 개, 수리 후보 ${both.length} 개, 그대로 쓸 것 ${nB} 개로 갈린다.`);
L.push('   ⚠️이 갈래는 **키워드 목록의 넓이에 달렸다** — 위 전수 표를 보고 목록을 늘리거나 줄이면 수가 바뀐다.');

mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/chemline-map.json`, `${JSON.stringify(rows, null, 1)}\n`, 'utf8');
writeFileSync(`${OUT}/chemline-map.md`, `${L.join('\n')}\n`, 'utf8');
console.log(L.join('\n'));
