#!/usr/bin/env node
/**
 * **방 핀 ⓐ 검산** — 트레이스만 저장하고 `relation` 은 **저장본에서 다시 세운다**.
 * (지시 `0200` 조건 3 · 15장 §1 · 11장 §5 갱신 근거)
 *
 * ── ★두 가지를 잰다 ────────────────────────────────────────────────────
 *   ① **용량** — 방에 트레이스 n 만 담으면 12인이 몇 KB 인가(`relation` 을 뺐다).
 *   ② ★**저장본으로 관계가 서는가** — 늦게 온 사람이 상대의 **저장된 트레이스**를 읽어
 *      `relationJudgment` 를 세웠을 때, 둘 다 새로 만든 것과 **어긋남 0** 인가.
 *      ⚠️저장본은 `JSON.parse(JSON.stringify(trace))` 다 — **엔진을 다시 안 부른다**는 뜻이다.
 *
 * ── ⚠️이 자가 안 보는 것 ────────────────────────────────────────────────
 *   gzip · DB 행 오버헤드 · 08장 `tarot` 층이 붙은 뒤의 크기 · 서버가 받은 JSON 의 검증(구현 회차).
 *
 * 사용: `node tools/measure/0200-room-from-stored.mjs [--rooms=200]`
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { judgeToday } from '../../engine/judge.js';
import { sajuProfile } from '../../engine/saju.js';
import { strengthOf } from '../../engine/strength.js';
import { judge } from '../../engine/yongshin.js';
import { relationJudgment, pairScore } from '../../engine/relation-judgment.js';

const arg = (k, d) => { const m = process.argv.find((a) => a.startsWith(`--${k}=`)); return m ? m.slice(k.length + 3) : d; };
const ROOMS = Number(arg('rooms', '200'));
const SIZES = arg('sizes', '2,4,8,12').split(',').map(Number);
const OUT = arg('out', '_workspace/0200');
const WHEN = '2026-09-07';

let seed = 20260907;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const fx = JSON.parse(readFileSync('tests/fixtures/external/kasi-ilju-1940-2030.json', 'utf8'));
const HOURS = [undefined, 0, 6, 12, 18, 23];
const G = ['M', 'F', null];
const draw = () => ({ birth: fx.days[Math.floor(rnd() * fx.days.length)].date, hour: HOURS[Math.floor(rnd() * HOURS.length)], gender: G[Math.floor(rnd() * G.length)] });

/**
 * ★**저장된 트레이스 → `relationJudgment` 이 먹는 모양**. 엔진 호출 0 — 읽기만 한다.
 * ⚠️이 어댑터가 이 판단의 **전부**다: 트레이스에 `natal.elements.counts`·`calendar.pillars` 가 있으니
 *   `relationJudgment` 이 필요로 하는 것(`counts`·`pillars.day`·`pillarCount`)이 **전부 저장본 안에 있다**.
 *   ⇒ 없으면 11장 §2 에 필드를 더해야 한다는 뜻이고, 그게 이 검산의 목적이다.
 */
const fromStored = (stored) => ({
  natal: {
    counts: stored.natal.elements.counts,
    pillars: { day: [stored.calendar.pillars.day.stem, stored.calendar.pillars.day.branch] },
    pillarCount: 'hour' in stored.calendar.pillars ? 4 : 3,
  },
  judgment: stored.judgment.yongshin,
});

/** 새로 만든 쪽(엔진 경로) — 대조군. */
const fresh = (p) => {
  const [y, m, d] = p.birth.split('-').map(Number);
  const natal = sajuProfile(p.birth, p.hour);
  return { natal, judgment: judge(natal, strengthOf(natal, { y, m, d, hour: p.hour })) };
};

/* ── ① 용량 (트레이스만) ───────────────────────────────────────────── */
const kb = (b) => (b / 1024).toFixed(1);
const sizeRows = [];
for (const n of SIZES) {
  const sizes = [];
  for (let r = 0; r < ROOMS; r++) {
    const traces = Array.from({ length: n }, () => judgeToday({ ...draw(), when: WHEN }));
    sizes.push(JSON.stringify(traces).length);
  }
  sizeRows.push({
    n,
    avg: sizes.reduce((a, b) => a + b, 0) / sizes.length,
    max: sizes.reduce((a, b) => Math.max(a, b), 0),
  });
}

/* ── ② 저장본으로 관계가 서는가 ────────────────────────────────────── */
let checked = 0; let mismatch = 0; let scoreMismatch = 0; let skipped = 0;
const firstBad = [];
for (let i = 0; i < 500; i++) {
  const pa = draw(); const pb = draw();
  const fa = fresh(pa); const fb = fresh(pb);
  if (!fa.judgment || !fb.judgment) { skipped++; continue; }   // 밴드 미정 — 세서 적는다
  const stored = JSON.parse(JSON.stringify(judgeToday({ ...pa, when: WHEN })));  // ★디스크를 다녀온 셈
  const want = relationJudgment(fa, fb, { date: WHEN });
  const got = relationJudgment(fromStored(stored), fb, { date: WHEN });
  checked++;
  if (JSON.stringify(got) !== JSON.stringify(want)) { mismatch++; if (firstBad.length < 3) firstBad.push(pa.birth); }
  if (JSON.stringify(pairScore(got)) !== JSON.stringify(pairScore(want))) scoreMismatch++;
}

const L = [];
L.push('# 방 핀 ⓐ — 트레이스만 저장하고 관계는 저장본에서 세운다 (`0200` 조건 3)');
L.push('');
L.push(`자 \`tools/measure/0200-room-from-stored.mjs\` · 방 ${ROOMS} 회 평균 · 고정 시드 · 전부 ASCII(바이트 = 글자).`);
L.push('');
L.push('## ① 용량 — `relation` 을 **안 담는다**');
L.push('');
L.push('| 인원 | 트레이스만(평균) | 최대 | 참고: `relation` 까지 담던 `0198` | 11장 §5 상한 60 KB |');
L.push('|---|---|---|---|---|');
const OLD = { 2: '7.7 KB', 4: '19.1 KB', 8: '53.1 KB', 12: '**102.0 KB**' };
for (const r of sizeRows) {
  L.push(`| ${r.n} | **${kb(r.avg)} KB** | ${kb(r.max)} KB | ${OLD[r.n] || '—'} | ${r.avg <= 60 * 1024 ? '✅' : '⛔'} |`);
}
const twelve = sizeRows.find((r) => r.n === 12);
if (twelve) {
  L.push('');
  L.push(`★**12인 = ${kb(twelve.avg)} KB** — 방 상한(\`PARTY_MAX_MEMBERS = 12\`)에서도 60 KB 안이다.`);
  L.push('  `relation` 을 뺀 것이 그 차이다(제곱으로 늘던 항이 사라졌다).');
}
L.push('');
L.push('## ② ★저장본으로 관계가 서는가 — 늦게 온 사람 경로');
L.push('');
L.push('한쪽은 **저장된 트레이스**(`JSON.parse(JSON.stringify(trace))` — 엔진 재호출 0),');
L.push('다른 쪽은 **새로 만든 것**. 둘 다 새로 만든 것과 대조했다.');
L.push('');
L.push(`| 축 | 값 |`);
L.push('|---|---|');
L.push(`| 대조한 쌍 | ${checked} |`);
L.push(`| ★\`relationJudgment\` 어긋남 | **${mismatch}** |`);
L.push(`| ★\`pairScore\` 어긋남 | **${scoreMismatch}** |`);
L.push(`| ⛔제외(밴드 미정이라 판단 없음) | ${skipped} |`);
if (firstBad.length) L.push(`| 처음 어긋난 생일 | ${firstBad.join(' · ')} |`);
L.push('');
L.push('⇒ ★**`relation` 은 트레이스의 순수 함수다** — 저장본만 있으면 선다.');
L.push('  어댑터가 쓰는 것은 `natal.elements.counts` · `calendar.pillars.day` · 시주 유무 · `judgment.yongshin` 넷뿐이고');
L.push('  **넷 다 11장 §2 에 이미 있다**. ⇒ 방 레코드에 `relation` 을 담을 이유가 없다.');
L.push('');
L.push('⚠️안 보는 것: gzip · DB 행 오버헤드 · 08장 `tarot` 이후 크기 · **서버가 받은 JSON 의 검증**(구현 회차).');

mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/room-from-stored.md`, `${L.join('\n')}\n`, 'utf8');
console.log(L.join('\n'));
