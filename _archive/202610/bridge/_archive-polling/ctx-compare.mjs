#!/usr/bin/env node
/**
 * 회차 비교표 — HISTORY.jsonl 의 ctx 기록을 표로 찍는다.
 *   node .edu_plan/bridge/ctx-compare.mjs
 * ★실험 A(-c 제거) · B(발주 분할) · C(MCP 다이어트) 의 효과를 이 한 표로 가른다.
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const rows = readFileSync(join(HERE, "HISTORY.jsonl"), "utf8")
  .split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } })
  .filter((h) => h && h.ctx);
const k = (n) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(n ?? 0));
const mins = (h) => h.endedAt && h.startedAt ? Math.round((h.endedAt - h.startedAt) / 60000) : "?";
console.log("회차      시작    새로쓴   정점    종료    사고   도구   분   보고");
console.log("─".repeat(70));
for (const h of rows) {
  const c = h.ctx;
  console.log(
    `${String(h.id).padEnd(9)} ${k(c.start).padStart(6)} ${k(c.startWrite).padStart(7)} ` +
    `${k(c.peak).padStart(7)} ${k(c.end).padStart(7)} ${k(c.thinking).padStart(6)} ` +
    `${String(c.tools ?? "?").padStart(5)} ${String(mins(h)).padStart(4)}   ${h.report ? "✔" : "✖"}`
  );
}
if (!rows.length) console.log("(아직 ctx 기록이 없다 — v25 로 한 회차 돌린 뒤 다시 봐라)");
