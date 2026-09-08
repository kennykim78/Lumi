/**
 * 0210 조건 1 — **하위호환 자**: 옛 트레이스 → 오늘 엔진 → 같은 `relation`.
 *
 * 세는 것 (쌍 **1,000** · 200명에서 결정론으로 고른다):
 *   ① **어긋남** — `relationFromTraces(옛 트레이스 둘)` 과
 *      `relationFromTraces(오늘 엔진이 새로 만든 트레이스 둘)` 의 `relation`·`pairScore` **JSON 바이트**.
 *   ② **제외**(판정 불가) — 한쪽이라도 용신이 없어(`밴드 uncertain`) `pairScore` 가 `null` 인 쌍. **센다.**
 *   ③ **어댑터 자체** — 새 트레이스 경로 vs `judgePair` 가 원국을 다시 계산한 경로가 같은가
 *      (같아야 「어댑터가 트레이스를 옳게 읽는다」가 선다 · 안 재면 ①이 두 어댑터의 자기일관성일 뿐이다).
 *   ④ **없는 필드** — 옛 트레이스에 `flow.daeun.current`·`currentReason`·`tarot`·`final` 이 있나(없다) ·
 *      그래도 던지는 곳이 **0** 인가.
 *
 * 쌍 고르기(결정론 · 자의 일부다): `k = 0..999` → `a = k % 200` · `b = (a + 1 + (k % 199)) % 200`
 *   (자기 자신 제외 · 200×199 중 1,000 을 고르게 훑는다).
 *
 * ★안 보는 것: 관계 **값이 옳은지**는 안 본다(그건 07장이 봤다) — 「옛 것과 새 것이 같은가」만 잰다.
 *
 * 실행: node tools/measure/0210-trace-compat.mjs
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname, normalize } from 'node:path';
import { judgeToday, judgePair } from '../../engine/judge.js';
import { relationFromTraces, personFromTrace, pairScore } from '../../engine/relation-judgment.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
export const FIXTURE = join(ROOT, 'tests', 'fixtures', 'derived', 'traces-golden-pre-0196.json');

export const rows = readFileSync(FIXTURE, 'utf8').trim().split('\n').map((l) => JSON.parse(l));

/** 쌍 1,000 — 결정론(난수 0). */
export function pairsOf(n = 1000, size = rows.length) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const a = k % size;
    const b = (a + 1 + (k % (size - 1))) % size;
    out.push([a, b === a ? (a + 1) % size : b]);
  }
  return out;
}

const CTX = { date: '2026-03-03', context: 'friend' };
const bytes = (rel) => JSON.stringify({ relation: rel, score: pairScore(rel) });

export function audit() {
  const fresh = rows.map((r) => judgeToday({
    birth: r.input.birth, hour: r.input.hour, gender: r.input.gender, when: r.input.when,
  }));
  const res = { pairs: 0, mismatch: [], excluded: 0, adapterMismatch: [], threw: [] };
  for (const [ia, ib] of pairsOf()) {
    res.pairs += 1;
    let oldB;
    let newB;
    try {
      oldB = bytes(relationFromTraces(rows[ia].trace, rows[ib].trace, CTX));
      newB = bytes(relationFromTraces(fresh[ia], fresh[ib], CTX));
    } catch (e) {
      res.threw.push(`${ia}×${ib}: ${e.message}`);
      continue;
    }
    if (pairScore(relationFromTraces(rows[ia].trace, rows[ib].trace, CTX)) === null) res.excluded += 1;
    if (oldB !== newB) res.mismatch.push(`${ia}×${ib}`);
    // ③ 어댑터 자체 — `judgePair` 는 원국을 **다시 계산**한다(트레이스를 안 읽는다).
    const direct = judgePair(
      { birth: rows[ia].input.birth, hour: rows[ia].input.hour, gender: rows[ia].input.gender },
      { birth: rows[ib].input.birth, hour: rows[ib].input.hour, gender: rows[ib].input.gender },
      CTX.date, CTX.context,
    ).relation;
    if (bytes(direct) !== newB) res.adapterMismatch.push(`${ia}×${ib}`);
  }
  return res;
}

if (process.argv[1] && process.argv[1].endsWith('0210-trace-compat.mjs')) {
  const say = (k, v) => console.log(`${k.padEnd(28)} ${v}`);
  const t0 = rows[0].trace;
  say('픽스처 사람', rows.length);
  say('옛 트레이스 층', Object.keys(t0).join(','));
  say('옛 flow.daeun 키', Object.keys(t0.flow.daeun).join(','));
  say('옛 것에 없는 필드', ['flow.daeun.current', 'flow.daeun.currentReason', 'tarot', 'final']
    .map((f) => `${f}=${f.startsWith('flow') ? (f.split('.')[2] in t0.flow.daeun) : (f in t0)}`).join(' · '));
  const a = audit();
  say('쌍', a.pairs);
  say('★어긋남', `${a.mismatch.length} / ${a.pairs}${a.mismatch.length ? ` — ${a.mismatch.slice(0, 5).join(' ')}` : ''}`);
  /* ⚠️「제외」는 **분모에서 뺀 것이 아니다** — 점수가 `null` 인 쌍도 `null === null` 로 **비교는 된다**.
   *   그래서 1,000 을 다 재고, 그중 점수가 없는 수를 따로 찍는다(뺐다고 적으면 분모가 거짓이 된다). */
  say('점수 있는 쌍', `${a.pairs - a.excluded} · 용신 미정 ${a.excluded}(비교는 했다 · 분모에서 안 뺐다)`);
  say('어댑터 ↔ judgePair', `${a.adapterMismatch.length} 어긋남`);
  say('던진 곳', a.threw.length);
  const fail = [];
  if (a.mismatch.length) fail.push(`어긋남 ${a.mismatch.length}`);
  if (a.adapterMismatch.length) fail.push(`어댑터 어긋남 ${a.adapterMismatch.length}`);
  if (a.threw.length) fail.push(`던진 곳 ${a.threw.length}`);
  console.log('');
  console.log(fail.length === 0 ? 'PASS' : `FAIL\n  - ${fail.join('\n  - ')}`);
  process.exit(fail.length === 0 ? 0 : 1);
}
