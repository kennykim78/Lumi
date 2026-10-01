#!/usr/bin/env node
/**
 * 0248 조건 2 — ★★**「나 = A」를 지키는 자**(07장 §1-b · 감독이 못 박았다).
 *
 * ★**못 박는 것과 지키는 것은 다른 축이다** — 지금 제품의 `judgePair` 호출은 **0** 이라 「아무도 안 어겼을 뿐」이다.
 *   ⇒ 이 자는 ★**첫 호출이 생기는 순간 운다**(`{score}` 자와 같은 꼴 — **0 에서 움직이면 판정을 요구한다**).
 *   ⛔자동 판정은 안 한다 — 부르는 줄과 **첫 인자**를 나열하고 「그것이 화면의 주인인가」는 **사람이 읽는다**.
 *
 * ★**2-b** — 지금 0 은 「자가 산다」의 증거가 아니다 ⇒ **대조 파일**(`tools/measure/fixtures/0248-judgepair-caller.fixture.txt`)을
 *   같은 판별(`0242-position-note.measure`)에 먹여 **부르는 줄 둘 · 선언 하나 · 주석 하나**를 무는지 본다.
 * ★**2-c** — 「나 = B」로 뒤집히면 **같이 뒤집히는 것**: `{position}` 라벨 **2** + 방향을 타는 궁합 문구 **30**.
 *   ⛔손 목록 0 — 라벨은 `POSITION_NOTE.keys`, 문구는 `0240-order-copy` 의 `directional` 번호에서 **읽는다**.
 *
 * ── ★단위(상수 ④) ─────────────────────────────────────────────────────
 *   · **부르는 줄** 하나 = 제품 코드에서 `judgePair` 가 **선언·수입·주석이 아닌** 줄 한 개.
 *   · **첫 인자** = 그 줄의 `judgePair(` 다음 첫 `,` 앞 글자(⚠️**이름**이지 값이 아니다).
 *
 * ⚠️**못 보는 것**: 동적 호출(`fn = judgePair` 뒤 `fn(…)`) · 첫 인자 **이름**이 정말 자기 자신인가(이름은 축의 증거가 아니다) · 서버 쪽.
 *
 * 실행: node tools/measure/0248-self-is-a.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { measure as posMeasure, POSITION_NOTE } from './0242-position-note.mjs';
import { copy } from './0240-order-copy.mjs';
import { stepKeys } from './0238-order-copy.mjs';
/* ★★`keys[n-1]` 은 **옛(0238) 장 주소**다 — 그 뒤로 두 번 자리가 움직였다
 *   (`0286` 궁합 ① 신호·해석 · `0332` 궁합 ②③④ `{signal}`). `keyMoves()` 로 **지금** 주소를 찾고,
 *   옮김표에 없으면(`removed`) 그 자리는 **걷혔다**는 뜻이다(⛔조용히 빈 글자로 안 읽는다). */
import { keyMoves } from './0253-pack-seat.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
export const FIXTURE = 'tools/measure/fixtures/0248-judgepair-caller.fixture.txt';

/** 부르는 줄의 **첫 인자 이름** — `judgePair(` 다음 첫 `,` 앞. 못 찾으면 `null`(⛔추측 0). */
export function firstArg(text) {
  const i = String(text).indexOf('judgePair(');
  if (i < 0) return null;
  const rest = String(text).slice(i + 'judgePair('.length);
  const j = rest.indexOf(',');
  return j < 0 ? null : rest.slice(0, j).trim();
}

/**
 * ★**2-c** — 「나 = B」로 뒤집히면 같이 뒤집히는 키(읽어서 만든다).
 *
 * ★★**30 → 10 + 걷힌 20**(2026-10-01 · `0332 §3` B3): 이 30 은 애초에 「궁합 ①②③ × (signal·interp)」
 *   였다. `0286` 이 ① 의 신호·해석(10) 을 걷었고, `0332` 가 ②③ 의 **신호**(10)를 **더** 걷었다
 *   (④ 는 이 목록 밖 · interp ②③ 는 **안 걷혔다** — 그래서 10 이 산다). ⇒ ⛔조용히 30 을 유지하지 않는다 —
 *   `moves.to` 에 없는 자리는 **걷힌 것**으로 갈라 `retired` 통에 담는다(옛키 그대로 · 글자는 0288 꼴
 *   보존 파일에 있다).
 */
export function flipsIfB() {
  const step = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
  const keys = stepKeys();
  const moves = keyMoves();
  const labels = POSITION_NOTE.keys.map((k) => ({ key: k, text: step[k] ?? null, what: '`{position}` 라벨' }));
  const all = copy().directional.map((n) => {
    const oldKey = keys[n - 1];
    const nowKey = moves.to.get(oldKey) || null;
    return {
      oldKey, n, key: nowKey, text: nowKey ? (step[nowKey] ?? null) : null,
      retired: !nowKey, what: '방향을 타는 궁합 문구',
    };
  });
  const copies = all.filter((x) => !x.retired);
  const retired = all.filter((x) => x.retired);
  return { labels, copies, retired, total: labels.length + copies.length };
}

export const FLIP_HEADER = '⚠️★★**「나 = B」로 뒤집으면 같이 뒤집히는 것** — `{position}` 라벨 2 + 방향을 타는 궁합 문구 '
  + '**10**(`#76~90 · #123~137` 중 **20** 은 걷혔다 — `0286` 궁합 ① 10 + `0332` 궁합 ②③ `{signal}` 10). '
  + '⛔그 대가를 모르고 뒤집지 마라 — 뒤집으려면 `0242-pack-patch` 로 **12 자리를 다시 갈아 끼우는 발주**가 먼저다.';

export function measureAll() {
  const live = posMeasure();
  const fx = posMeasure([FIXTURE]);
  return {
    live: { scanned: live.scanned, callers: live.callers.map((c) => ({ at: `${c.file}:${c.line}`, first: firstArg(c.text) })), declared: live.declared.length, talking: live.talking.length },
    fixture: { callers: fx.callers.map((c) => firstArg(c.text)), declared: fx.declared.length, talking: fx.talking.length },
    flips: flipsIfB(),
  };
}

export function report(m = measureAll()) {
  const L = [];
  L.push('# 「나 = A」를 지키는 자 (생성물 · `0248` 조건 2)');
  L.push('');
  L.push('> `node tools/measure/0248-self-is-a.mjs` 가 만든 **생성물**입니다.');
  L.push('');
  L.push(`> ${FLIP_HEADER}`);
  L.push('');
  L.push('## 2-a 제품의 부르는 줄');
  L.push('');
  L.push(`훑은 제품 파일 **${m.live.scanned}** · 선언·수입 ${m.live.declared} · 주석 ${m.live.talking} · ★**부르는 줄 ${m.live.callers.length}**`);
  if (m.live.callers.length) {
    L.push('');
    L.push('⚠️★★**부르는 곳이 생겼다 — 첫 인자가 화면의 주인인지 읽고 판정해라**(07장 §1-b):');
    for (const c of m.live.callers) L.push(`- \`${c.at}\` — 첫 인자 \`${c.first}\``);
  }
  L.push('');
  L.push('## 2-b 대조 파일 — 자가 무나');
  L.push('');
  L.push(`\`${FIXTURE}\` — 부르는 줄 **${m.fixture.callers.length}**(첫 인자 ${m.fixture.callers.map((x) => `\`${x}\``).join(' · ')}) · 선언·수입 ${m.fixture.declared} · 주석 ${m.fixture.talking}`);
  L.push('');
  L.push(`## 2-c 뒤집히면 같이 뒤집히는 것 — **${m.flips.total}**`);
  L.push('');
  L.push('| 무엇 | 키 | 지금 글자 |');
  L.push('|---|---|---|');
  for (const x of [...m.flips.labels, ...m.flips.copies]) L.push(`| ${x.what} | \`${x.key}\` | ${x.text ?? '⛔없다'} |`);
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const m = measureAll();
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0248'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0248/self-is-a.md'), `${report(m)}\n`, 'utf8');
  console.log('');
  console.log(`  ${FLIP_HEADER}`);
  console.log('');
  say('2-a 훑은 제품 파일', m.live.scanned);
  say('    ★부르는 줄', `${m.live.callers.length}  (선언·수입 ${m.live.declared} · 주석 ${m.live.talking})`);
  for (const c of m.live.callers) console.log(`     ⚠️★★부르는 곳 — ${c.at} 첫 인자 ${c.first} — 화면의 주인인지 판정해라`);
  say('2-b 대조 파일 부르는 줄', `${m.fixture.callers.length}  (첫 인자 ${m.fixture.callers.join(' · ')} · 선언 ${m.fixture.declared} · 주석 ${m.fixture.talking})`);
  say('2-c 뒤집히면 같이 뒤집히는 것', `${m.flips.total}  (라벨 ${m.flips.labels.length} · 문구 ${m.flips.copies.length})`);
  say('산출', '_workspace/0248/self-is-a.md');
  console.log('');
  console.log(m.live.callers.length ? '⛔FAIL — 부르는 곳이 생겼다(판정을 요구한다)' : 'PASS');
  process.exit(m.live.callers.length ? 1 : 0);
}
