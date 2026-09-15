#!/usr/bin/env node
/**
 * 0252 §3 ④ — ★★**`README §10-g` 둘을 잰다** — `bridge-round --audit` 이 「order 가 먼저」를 가정하나 ·
 *   회차가 안 도는 동안 「진행 중」이 무엇을 말하나.
 *
 * ★**감독이 「안 잰 것」으로 적었다**(`§10-g`) — 이 자는 **판정부를 합성 폴더에 먹여** 값으로 잰다(⛔말로 추론하지 않는다).
 *   `chainAudit(dirn)` 은 폴더를 인자로 받는다 ⇒ `bridge-round.test C10` 과 같은 꼴(임시 폴더 · seq 9990~ = 신설 규율 **강제** 구간).
 *
 * ── 판 넷 ────────────────────────────────────────────────────────────
 *   **ⓐ 지금 꼴** — order 9990(다음보고 9991) + 그 report 9991(해시 둘 · 스냅샷).
 *   **ⓑ 에스컬레이션이 먼저** — `§10-a` 「권한 밖 → report」: **답할 order 가 없는** report 9990(`선행: —` · `읽은지시서` 없음).
 *   **ⓒ 답 없이 끝난 order** — `§10-a` 「해결됨 → 커밋 · 회차 안 돈다」: order 9990 이 9991 을 예약했는데 **report 가 영영 안 온다** · 감독이 다음 order 9992(→9993)를 낸다.
 *   **ⓓ ⓒ 뒤에 에스컬레이션이 온다** — report 9994(`선행: 9992`).
 *
 * ── ★단위(상수 ④) ─────────────────────────────────────────────────────
 *   · **결함** = `chainAudit().live` 한 건 · **진행 중** = `inFlight` 한 건 · **예약** = `reserved` seq 한 개.
 *
 * ⚠️**못 보는 것**: `도착커밋`(임시 폴더는 git 밖이라 **확인 불가**로 센다 — 결함 0 과 다르다) · 실제 채널에 그 꼴이 **올지**.
 *
 * 실행: node tools/measure/0252-audit-section10.mjs
 */
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chainAudit } from '../bridge-round.mjs';
import { isMain } from '../_is-main.mjs';

const head = (o) => ['---', ...Object.entries(o).map(([k, v]) => `${k}:        ${v}`), '---', '', '# x'].join('\n');
const HASHES = '.Lumi_doc/supervisor/x.md · 1,234 B · sha256 abcdef0123\n              ↳ 채운 뒤 sha256 0123abcdef';
const SNAP = '_comp-import/x.html · 1,000 B · sha256 fedcba9876';

export const order = (seq, next, 발신 = '2026-09-15T10:00+09:00', 읽은시각 = '2026-09-15T10:05+09:00') => head({
  seq, 방향: 'order', 트랙: '코드', 선행: '—', 발신, 상태: '열림', 닫힘사유: '—', 다음보고: next, 읽은시각,
});
export const report = (seq, 선행, { 읽은지시서 = HASHES, 읽은스냅샷 = SNAP } = {}) => head({
  seq, 방향: 'report', 트랙: '코드', 선행, 발신: '2026-09-15T11:00+09:00', 상태: '열림', 닫힘사유: '—',
  ...(읽은지시서 ? { 읽은지시서 } : {}), ...(읽은스냅샷 ? { 읽은스냅샷 } : {}),
});

/** 합성 폴더 하나를 만들고 감사한 뒤 지운다. */
export function auditOf(files) {
  const dir = mkdtempSync(join(tmpdir(), 's10-'));
  try {
    for (const [name, body] of Object.entries(files)) writeFileSync(join(dir, name), body, 'utf8');
    const a = chainAudit(dir);
    return {
      live: a.live.map((i) => `${String(i.seq).padStart(4, '0')}:${i.code}`),
      inFlight: a.inFlight.map((i) => `${String(i.seq).padStart(4, '0')}:${i.code}`),
      reserved: a.reserved,
      missing: a.missing,
    };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

export function scenarios() {
  return {
    a_now: auditOf({ '9990-order-x.md': order(9990, 9991), '9991-report-x.md': report(9991, 9990) }),
    b_escalationFirst: auditOf({ '9990-report-x.md': report(9990, '—', { 읽은지시서: null }) }),
    c_unansweredOrders: auditOf({ '9990-order-x.md': order(9990, 9991), '9992-order-y.md': order(9992, 9993) }),
    d_escalationAfterC: auditOf({ '9990-order-x.md': order(9990, 9991), '9992-order-y.md': order(9992, 9993), '9994-report-z.md': report(9994, 9992, { 읽은지시서: null }) }),
  };
}

if (isMain(import.meta.url)) {
  const s = scenarios();
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  console.log('');
  for (const [k, v] of Object.entries(s)) {
    say(k, `결함 ${v.live.length} · 진행 중 ${v.inFlight.length} · 예약 ${v.reserved.join(',') || '—'} · 결번 ${v.missing.join(',') || '—'}`);
    if (v.live.length) console.log(`     결함: ${v.live.join(' · ')}`);
    if (v.inFlight.length) console.log(`     진행 중: ${v.inFlight.join(' · ')}`);
  }
  console.log('');
  console.log('PASS(측정)');
}
