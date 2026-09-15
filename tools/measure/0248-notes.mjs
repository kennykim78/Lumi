#!/usr/bin/env node
/**
 * 0248 조건 4-c — ★★**등재 둘**(감독 `0248 §1-ⓔ` · ⛔이 회차에 안 고친다 · **크게 찍는다**).
 *
 *   ① **옛 `relationship` 로더** — 제품이 **안 쓰는 파일을 가져간다**(object → 빈 배열).
 *   ② **옛 판 cell-map 넷(v2~v5)의 `d-report`** — 여전히 D. 앞 보고들이 인용하므로 **그대로 둔다**.
 *
 * ★등재마다 셋이 있어야 산다: **무엇** · **값으로 다시 확인** · **내려갈 조건**.
 *   ⛔말로 등재하지 않는다 — ①은 `0246-first-bucket.loaderProbe()` 를 **돌려서**, ②는 네 파일의 규칙 블록을 **읽어서** 확인한다.
 *
 * ⚠️②는 **문자열을 구조로 읽는다**(`id: 'd-report'` 블록의 `verdict`) — 못 찾으면 **던지고**, 시험이 뮤테이션으로 잡는지 본다.
 *
 * 실행: node tools/measure/0248-notes.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { loaderProbe } from './0246-first-bucket.mjs';
import { RULES } from './0198-cell-map.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const die = (msg) => { throw new Error(`0248-notes: ${msg}`); };

export const OLD_CELLMAPS = Object.freeze(['0200-cell-map.mjs', '0210-cell-map.mjs', '0212-cell-map.mjs', '0226-cell-map.mjs']);

export const NOTES = Object.freeze({
  loader: Object.freeze({
    id: '옛 `relationship` 로더는 제품이 안 쓰는 파일을 가져간다',
    what: '`web/contentClient.js loadEnginePack` 이 `content/ko/relationship.json` 을 **가져가지만** 파일 모양이 object 라 '
      + '`Array.isArray` 에서 버려져 **빈 배열**을 넘긴다 — 쓰지 않는 요청 하나.',
    retireWhen: '★**`relationship` 통이 배선되는 회차가 로더를 고치면** 내린다 — 값으로: 로더가 그 파일을 **안 가져가거나** '
      + '넘기는 `relationship` 이 **비어 있지 않으면** 이 등재의 잠금이 운다(내려라).',
  }),
  oldCellMaps: Object.freeze({
    id: '옛 판 cell-map 넷(v2~v5)의 `d-report` 는 여전히 D 다',
    what: '`0246` 이 v1(`0198-cell-map`)의 `d-report` 만 B 로 올렸다(한 규칙만). v2~v5 는 **앞 보고들이 인용하는 수**를 들고 있어 ⛔고치지 않는다.',
    retireWhen: '★**그 네 자가 색인에서 내려가거나**(파일이 없어진다) **감독이 그 판을 고치라고 하면** 내린다 — '
      + '값으로: 네 파일의 `d-report` 판정이 D 가 아니게 되면 이 등재의 잠금이 운다.',
  }),
});

/** 규칙 블록에서 `verdict` 를 읽는다 — `id: '<id>'` 줄부터 다음 `id:` 줄 앞까지. ⛔못 찾으면 던진다. */
export function verdictIn(src, id) {
  const lines = String(src).split('\n');
  const start = lines.findIndex((l) => l.includes(`id: '${id}'`));
  if (start < 0) die(`규칙 \`${id}\` 를 못 찾았다`);
  for (let i = start; i < lines.length; i += 1) {
    if (i > start && /id:\s*'/.test(lines[i])) break;
    const m = /verdict:\s*'([A-DX])'/.exec(lines[i]);
    if (m) return m[1];
  }
  return die(`규칙 \`${id}\` 블록에서 verdict 를 못 찾았다`);
}

export async function measure() {
  const l = await loaderProbe();
  const olds = OLD_CELLMAPS.map((f) => {
    const p = join(ROOT, 'tools/measure', f);
    if (!existsSync(p)) return { file: f, exists: false, verdict: null };
    return { file: f, exists: true, verdict: verdictIn(readFileSync(p, 'utf8'), 'd-report') };
  });
  return {
    loader: { ran: l.ran, fetchesRelationship: l.ran && l.fetched.includes('content/ko/relationship.json'), passed: l.relationshipLength, live: l.ran && l.fetched.includes('content/ko/relationship.json') && l.relationshipLength === 0 },
    oldCellMaps: { rows: olds, stillD: olds.filter((o) => o.verdict === 'D').length, v1: (RULES.find((r) => r.id === 'd-report') || {}).verdict },
  };
}

if (isMain(import.meta.url)) {
  const m = await measure();
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  const L = ['# 등재 둘 (생성물 · `0248` 조건 4-c)', ''];
  for (const [k, n] of Object.entries(NOTES)) L.push(`## ${n.id}`, '', `- **무엇** — ${n.what}`, `- **내려갈 때** — ${n.retireWhen}`, '');
  L.push(`값: 로더가 relationship 을 가져간다 **${m.loader.fetchesRelationship}** · 넘긴 셀 **${m.loader.passed}** · 옛 판 넷 중 D **${m.oldCellMaps.stillD}** / ${OLD_CELLMAPS.length} · v1 \`d-report\` = **${m.oldCellMaps.v1}**`);
  mkdirSync(join(ROOT, '_workspace/0248'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0248/notes.md'), `${L.join('\n')}\n`, 'utf8');
  console.log('');
  for (const n of Object.values(NOTES)) {
    console.log(`⚠️★★**등재 — ${n.id}**`);
    console.log(`   ${n.what}`);
    console.log(`   ${n.retireWhen}`);
    console.log('');
  }
  say('① 로더가 relationship 을 가져가나', `${m.loader.fetchesRelationship} · 넘긴 셀 ${m.loader.passed}  (등재 살아 있음 ${m.loader.live})`);
  say('② 옛 판 넷 중 d-report = D', `${m.oldCellMaps.stillD} / ${OLD_CELLMAPS.length}  (v1 = ${m.oldCellMaps.v1})`);
  say('산출', '_workspace/0248/notes.md');
  console.log('');
  console.log('PASS');
}
