#!/usr/bin/env node
/**
 * 0242 조건 1-c — ★**등재: `{position}` 두 라벨은 「나 = A」 전제 위에 서 있다**(⛔크게 찍는다).
 *
 * ★**왜 등재인가** — `0242` 가 두 라벨을 뒤집었고 그 판정은 **옳다**(07장 §1-b · 계산 넷).
 *   ⚠️**그러나 그 위에 전제가 하나 더 있다**: 「**나**」가 `judgePair(a, b, …)` 의 **A 쪽**이라는 것.
 *   ★**엔진은 그것을 안 정한다** — 부르는 쪽이 정하고, 제품 소비자가 **0** 이라 **정해진 적이 없다**.
 *   ⇒ ★**13장 배선이 「나」를 못 박는다.** 배선이 `self` 를 **B 로** 넣으면 **이 둘이 다시 뒤집힌다.**
 *
 * ⛔**말로 등재하지 않는다** — 전제가 **아직 안 정해졌다는 것**을 값으로 다시 확인한다:
 *   `judgePair` 를 부르는 **제품 코드**가 몇인가(0 이면 아무도 안 정했다는 뜻이다).
 *
 * ⚠️**이 자가 못 보는 것**: 배선이 **어느 쪽을 고를지** · 09장 §1 의 「이 사람이 내게」가 **옳은가**
 *   (그건 전제이지 사실이 아니다 — 07장 §1-b 가 그렇게 적었다).
 *
 * 실행: node tools/measure/0242-position-note.mjs
 */
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
/* ★주석 판별은 **한 곳**에서 온다(`0290` 이 세운 상태 잣대) — 두 벌로 적으면 언젠가 갈린다. */
import { commentMask } from './0240-score-render.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

/** ★등재 — 사유 · 무엇에 걸려 있나 · **내려갈 조건**. 셋이 다 있어야 등재가 산다. */
export const POSITION_NOTE = Object.freeze({
  id: '`{position}` 두 라벨은 「나 = A」 전제 위에 있다',
  what: '`0242` 가 `#62`(aToB)를 「그 사람이 나에게」로, `#63`(bToA)을 「내가 그 사람에게」로 **맞바꿨다**. '
    + '그 판정의 근거는 07장 §1-b(계산 넷 · `0241`)이고 **방향 자체는 옳다**.',
  onWhat: '⚠️★**그 위에 전제가 하나 더 있다** — 「나」가 `judgePair(a, b, …)` 의 **A 쪽**이라는 것. '
    + '★**엔진은 그것을 안 정한다**(07장 §1-b 가 그렇게 적었다). 09장 §1 의 「이 사람이 내게」가 그 전제를 둔 자리다.',
  retireWhen: '★**13장 배선이 「나」를 못 박으면** 이 등재를 내린다. '
    + '⛔**배선이 `self` 를 B 로 넣으면 이 두 라벨은 다시 뒤집어야 한다** — 그때는 `0242-pack-patch` 를 다시 돈다.',
  keys: Object.freeze(['step.position-cardName.4', 'step.position-cardName.5']),
  alsoOnIt: 30,   // 궁합 문구 30 이 같은 전제 위에 선다(발주 `0240` §2-b·§2-e)
});

/** 제품 코드 — ⛔도구·시험은 뺀다(그건 「제품이 정한 것」이 아니다). */
export const PRODUCT_ROOTS = Object.freeze(['web', 'engine', 'api', 'public']);

function productFiles(roots = PRODUCT_ROOTS) {
  const files = [];
  const skipped = [];
  const walk = (d) => {
    for (const e of readdirSync(d)) {
      if (e === 'node_modules' || e === '.git') continue;
      const p = join(d, e);
      if (statSync(p).isDirectory()) { walk(p); continue; }
      if (!/\.(js|mjs|php)$/.test(e)) continue;
      const rel = relative(ROOT, p).replace(/\\/g, '/');
      if (/\.static\.js$/.test(e) || /\.test\.(js|mjs)$/.test(e)) { skipped.push(rel); continue; }
      files.push(rel);
    }
  };
  for (const r of roots) { try { walk(join(ROOT, r)); } catch { /* 없는 뿌리 — 분모로 드러난다 */ } }
  return { files: files.sort(), skipped: skipped.sort() };
}

/**
 * @param {string[]} [given] ★`0248` 조건 2-b — **대조 파일**을 먹일 자리(저장소 뿌리 기준 경로).
 *   ⛔없으면 지금까지처럼 **제품 코드 전부**를 훑는다(판정 로직은 한 글자도 안 바꿨다).
 */
export function measure(given) {
  const { files, skipped } = given ? { files: given, skipped: [] } : productFiles();
  const callers = [];
  const declared = [];
  const talking = [];
  for (const f of files) {
    const body = readFileSync(join(ROOT, f), 'utf8');
    const lines = body.split('\n');
    /* ★★**주석은 상태로 가른다**(2026-09-23 · `0293` · `0240-score-render.commentMask` 를 **수입**한다).
       ⚠️앞 판은 `^\s*(//|*|/*)` **한 줄 앞머리**였다 — 이 저장소의 주석은 여러 줄을 **들여쓰기로 잇고**,
       그 이음줄이 **부르는 줄로 세어졌다**(실측: 궁합 화면의 「아래 `judgePair` 가 받는 것은…」 한 줄이
       ★**새 호출**로 잡혀 이 자가 거짓으로 울었다 — 「말하는 줄 ≠ 하는 줄」 열째).
       ⇒ 잣대를 **한 곳**에서 쓴다(⛔같은 판별을 두 벌로 적지 않는다). */
    const mask = commentMask(lines);
    lines.forEach((line, i) => {
      if (!line.includes('judgePair')) return;
      const hit = { file: f, line: i + 1, text: line.trim() };
      if (mask[i]) { talking.push(hit); return; }                          // ⛔말하는 줄
      /* ★★**선언은 호출이 아니다.** 첫 판이 `export function judgePair(…)` 를 **1 로 셌고**,
       *   그러면 「아무도 안 정했다」가 「하나가 정했다」로 뒤집힌다 — ⛔**0 을 잃는 오탐**이다. */
      if (/\b(export\s+)?(async\s+)?function\s+judgePair\b/.test(line)) { declared.push(hit); return; }
      if (/^\s*(import|export)\b/.test(line)) { declared.push(hit); return; }   // 수입·재수출도 호출이 아니다
      callers.push(hit);
    });
  }
  /* ★라벨이 실제로 그 자리에 있나 — 등재가 **허공을 가리키지 않게**. */
  const step = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
  const labels = POSITION_NOTE.keys.map((k) => ({ key: k, value: step[k] ?? null }));
  return { scanned: files.length, skipped: skipped.length, callers, declared, talking, labels };
}

export function report(m = measure()) {
  const L = [];
  L.push('# 등재 — **`{position}` 두 라벨은 「나 = A」 전제 위에 있다** (생성물 · `0242` 조건 1-c)');
  L.push('');
  L.push('> `node tools/measure/0242-position-note.mjs` 가 만든 **생성물**입니다. ⛔**장 무접촉**(읽기만).');
  L.push('');
  L.push(`## ★등재: ${POSITION_NOTE.id}`);
  L.push('');
  L.push(`- **무엇** — ${POSITION_NOTE.what}`);
  L.push(`- **무엇 위에** — ${POSITION_NOTE.onWhat}`);
  L.push(`- **내려갈 때** — ${POSITION_NOTE.retireWhen}`);
  L.push(`- **같이 걸린 것** — 궁합 문구 **${POSITION_NOTE.alsoOnIt}**(발주 \`0240\` §2-b·§2-e · 같은 전제 위에 선다)`);
  L.push('');
  L.push('## ★말이 아니라 값으로 — **아무도 안 정했다**');
  L.push('');
  L.push('| 무엇 | 값 |');
  L.push('|---|---|');
  L.push(`| 훑은 제품 파일 | **${m.scanned}** (\`${PRODUCT_ROOTS.join('\`·\`')}\` · 미러·시험 ${m.skipped} 뺌) |`);
  L.push(`| \`judgePair\` 가 글자로 나오는 줄 | ${m.callers.length + m.declared.length + m.talking.length} |`);
  L.push(`| 그중 **선언·수입**(⛔부르는 줄이 아니다) | **${m.declared.length}** |`);
  L.push(`| 그중 **말하는 줄**(주석) | ${m.talking.length} |`);
  L.push(`| ★**남은 진짜 호출** | ★**${m.callers.length}** |`);
  L.push('');
  L.push('⚠️★**선언을 호출로 세면 0 을 잃는다** — 첫 판이 `export function judgePair(…)` 를 **1** 로 셌고,');
  L.push('그러면 「**아무도 안 정했다**」가 「하나가 정했다」로 **뒤집힌다**. ⇒ 통을 갈라서 센다.');
  L.push('');
  if (m.callers.length === 0) {
    L.push('⇒ ★★**제품이 「나」를 정한 적이 없다.** 전제는 **09장 §1 이 적어 둔 것**이지');
    L.push('**코드가 지킨 것이 아니다**. ⛔그러므로 이 두 라벨은 **검증된 것이 아니라 전제 위에 서 있다**.');
  } else {
    L.push('⇒ ★**부르는 곳이 생겼다** — 그 자리가 `self` 를 어느 쪽에 넣는지 읽고 **이 등재를 내릴지** 판정해라.');
    for (const c of m.callers) L.push(`- \`${c.file}:${c.line}\` — ${c.text}`);
  }
  L.push('');
  L.push('## 라벨이 실제로 거기 있나');
  L.push('');
  L.push('| 키 | 값 |');
  L.push('|---|---|');
  for (const l of m.labels) L.push(`| \`${l.key}\` | ${l.value === null ? '⛔**없다**' : l.value} |`);
  L.push('');
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- **배선이 어느 쪽을 고를지** — 아직 없는 코드다.');
  L.push('- **09장 §1 의 「이 사람이 내게」가 옳은가** — 그건 **전제**이지 사실이 아니다(07장 §1-b).');
  L.push('- **동적으로 부르는 경우** — ⛔이름으로만 찾는다.');
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const m = measure();
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0242'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0242/position-note.md'), `${report(m)}\n`, 'utf8');

  console.log('');
  console.log('⚠️★★**등재 — `{position}` 두 라벨은 「나 = A」 전제 위에 있다**');
  console.log(`   ${POSITION_NOTE.onWhat}`);
  console.log(`   ${POSITION_NOTE.retireWhen}`);
  console.log('');
  say('훑은 제품 파일', `${m.scanned}  (미러·시험 ${m.skipped} 뺌)`);
  say('`judgePair` 가 글자로', `${m.callers.length + m.declared.length + m.talking.length}  (선언·수입 ${m.declared.length} · 주석 ${m.talking.length})`);
  say('★남은 진짜 호출', `${m.callers.length}  (0 이면 **아무도 안 정했다**)`);
  for (const l of m.labels) say(`  ${l.key}`, l.value === null ? '⛔없다' : l.value);
  say('같이 걸린 궁합 문구', POSITION_NOTE.alsoOnIt);
  say('산출', '_workspace/0242/position-note.md');
  console.log('');
  console.log('PASS');
}
