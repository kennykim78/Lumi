#!/usr/bin/env node
/**
 * 0250 — ★★**`relation-axes` 의 5축 설명 132 · `dateTemp` 18 이 v1 에서 정말 안 그려지나 — 실행으로**(⛔grep 아님).
 *
 * ★**왜** — 에스컬레이션 `0251` 의 추천이 「이 150 셀은 v1 에 자리가 없다」 위에 선다. 그 판단은 **web 에 소비처가 안 보인다**(grep)였고,
 *   ⛔**grep 은 「안 읽는다」의 증거가 아니다**(`0247`: 옛 `relationship` 도 실행으로 증명했다).
 *   ⇒ 렌더 탐침(`0248-seat-census.runOnce`)을 **키 단위 표지**로 돌린다:
 *   · 표지 **A** = 그 150 셀(5축 설명 `element`·`saju`·`star`·`tarot`·`zodiac` + `dateTemp`) — ★**어디서도 안 보여야** 한다.
 *   · 표지 **B**(대조군) = v1 에 앉는 셀(`dateTempCaption`·`grade`) — ★**3c 에서 보여야** 한다(안 보이면 탐침이 눈을 감은 것이다).
 *   ⛔디스크 팩 무접촉(가로채기만) · 나머지 파일은 가로채지 않는다.
 *
 * ── ★단위(상수 ④) ─────────────────────────────────────────────────────
 *   · **셀** 하나 = `relation-axes.json` 의 한글 리프 문자열 한 개 · **표지** = 그 셀 자리에 넣은 글자.
 *   · **보였다** = 그 경로를 연 뒤 `document.body.innerText` 에 표지가 한 번 이상.
 *
 * ⚠️**못 보는 것**: 해금 화면(6d · 방이 있어야 선다 — `grade` 가 앉는 자리)· 모임 보드 · 공유 카드.
 *   ⇒ `grade` 는 대조군 **B 에 넣되** 3c 에서 보이는 것은 `dateTempCaption` 이다(`grade` 는 이 경로들에서 안 보여도 결함이 아니다).
 *
 * 실행: node tools/measure/0250-dark-cells.mjs [--runs=3]
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { runOnce, ROUTES } from './0248-seat-census.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

export const DARK = 'ZQDARKQ';
export const SEATED = 'ZQSEATQ';
/** 표지 A 를 받는 첫 마디 — 5축 설명과 `dateTemp`(⛔`dateTempCaption` 은 아니다). */
export const DARK_HEADS = Object.freeze(['element', 'saju', 'star', 'tarot', 'zodiac', 'dateTemp']);
/** 대조군 B — v1 에 앉는 셀. */
export const SEATED_HEADS = Object.freeze(['dateTempCaption', 'grade']);

/** 셀 경로 → 표지(첫 마디가 **정확히** 같아야 한다 · `dateTemp` 가 `dateTempCaption` 을 먹지 않게). */
export function pickFor(file, path) {
  if (file !== 'relation-axes') return null;
  const head = path.find((p) => typeof p === 'string');
  if (DARK_HEADS.includes(head)) return DARK;
  if (SEATED_HEADS.includes(head)) return SEATED;
  return null;
}

/** ★관련 경로만 — `relation-axes` 를 가져가는 결과 화면(`0248-seat-census` 판 ③ 원자료: 3a · 3c). 나머지도 **대조로** 같이 돈다. */
export const ROUTE_IDS = Object.freeze(['3a', '3c', '1d', '3b', '6f']);

export async function measure(runs = 3) {
  const routes = ROUTES.filter(([id]) => ROUTE_IDS.includes(id));
  const raws = [];
  for (let i = 0; i < runs; i += 1) raws.push(await runOnce(['relation-axes'], { routes, pick: pickFor, marks: [DARK, SEATED] }));
  const same = raws.every((r) => JSON.stringify(r) === JSON.stringify(raws[0]));
  const rows = raws[0].map((r) => ({ id: r.id, opened: r.opened, fetched: r.fetched, dark: r.marksSeen.includes(DARK), seated: r.marksSeen.includes(SEATED) }));
  return { runs, same, routes: routes.length, rows, darkOn: rows.filter((r) => r.dark).map((r) => r.id), seatedOn: rows.filter((r) => r.seated).map((r) => r.id) };
}

if (isMain(import.meta.url)) {
  const runsArg = process.argv.find((a) => a.startsWith('--runs='));
  const m = await measure(runsArg ? Number(runsArg.slice('--runs='.length)) : 3);
  mkdirSync(join(ROOT, '_workspace/0250'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0250/dark-cells.json'), `${JSON.stringify(m, null, 2)}\n`, 'utf8');
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  console.log('');
  say('경로 · 원자료 N회 같은가', `${m.routes} · ${m.same ? '같다' : '⛔다르다'}(${m.runs} 회)`);
  for (const r of m.rows) say(`  ${r.id}`, `열림 ${r.opened} · 가져감 ${r.fetched.join(',') || '—'} · A(안 그려질 150) ${r.dark ? '⛔보였다' : '안 보임'} · B(대조) ${r.seated ? '보였다' : '안 보임'}`);
  say('★A 가 보인 경로', m.darkOn.join(' · ') || '없음');
  say('★B(대조군)가 보인 경로', m.seatedOn.join(' · ') || '⛔없음 — 탐침이 눈을 감았다');
  say('산출', '_workspace/0250/dark-cells.json');
  console.log('');
  const ok = m.same && m.seatedOn.length > 0;
  console.log(ok ? 'PASS(측정)' : '⛔FAIL — 원자료가 다르거나 대조군이 안 보였다(인용하지 마라)');
  process.exit(ok ? 0 : 1);
}
