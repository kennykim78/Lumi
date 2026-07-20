#!/usr/bin/env node
/**
 * Golden Lint 자기검증 — 합성 픽스처로 L1~L6 이 실제로 발화하는지 증명한다.
 * (기존 ko 팩은 L1/L6 위반이 0이라 "검출력 0"과 "위반 0"이 구분되지 않는다.
 *  이 스크립트가 그 구분을 만든다. content/ 를 건드리지 않는 임시 디렉터리만 사용.)
 *
 * Usage: node .claude/skills/lumi-qa/golden-lint.selftest.mjs
 */
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runGoldenLint } from "./golden-lint.mjs";

const dir = mkdtempSync(join(tmpdir(), "golden-selftest-"));
const put = (f, o) => writeFileSync(join(dir, f), JSON.stringify(o, null, 2), "utf8");

// L1: hard 6종 + 반복형 2종
put("blacklist.json", {
  pool: [
    "당신의 운명이 정해져 있습니다. 그대로 흘러갑니다.",
    "이 흐름은 반드시 이렇게 됩니다. 다른 길은 없습니다.",
    "성공 가능성은 100% 입니다. 걱정하지 마세요.",
    "당신의 성격은 맺고 끊음이 확실합니다. 그런 사람입니다.",
    "오늘은 좋은 날입니다. 즐겁게 보내세요.",
    "당신은 원래 조용한 사람이었어요. 늘 그랬습니다.",
    "충동구매를 조심하세요. 지출을 조심하세요. 말실수를 조심하세요. 약속을 조심하세요.",
    "금 기운이 강합니다. 화 기운이 강합니다. 목 기운이 강합니다.",
  ],
});
// L2: 시작어 "오늘은" 편중 (6/6 = 100%)
put("startword.json", {
  pool: [
    "오늘은 마음이 조금 앞서 나가는 하루예요.",
    "오늘은 말보다 행동이 먼저 나가는 결이에요.",
    "오늘은 작은 결정이 오래 남는 날이에요.",
    "오늘은 사람 사이 온도가 달라지는 구간이에요.",
    "오늘은 정리보다 시작이 잘 붙는 흐름이에요.",
    "오늘은 짧은 연락 하나가 길게 이어져요.",
  ],
});
// L3: 라이브러리 표현 복붙 + 근사 변형(어미만 다름)
put("phrase.json", {
  pool: [
    "말이 마음에 고이는 하루예요. 두 사람의 결이 살아났어요.",
    "짧은 침묵이 편안한 자리예요. 대화의 결이 살아났어요.",
    "웃음 코드가 맞물리는 판이에요. 분위기의 결이 살아나요.",
    "먼저 꺼낸 한 마디가 길어져요. 이야기의 결이 살아났네요.",
    "가벼운 농담이 오래 남아요. 자리의 온도가 달라졌어요.",
    "약속 하나가 저절로 풀려요. 하루의 축이 이동했어요.",
  ],
});
// L4/L5: 표본 12 · surprise/rhythm 표기 채택(=접기 대상 아님) · 대역 이탈
put("share.json", {
  pool: Array.from({ length: 12 }, (_, i) => ({
    id: `s-${i}`,
    text: i < 6
      ? `의외지만 오늘의 하이라이트는 저녁이 아니라 아침일 수 있어요 (${i}).`
      : `생각보다 이미 바뀌어 있던 걸 알아차리는 하루예요 (${i}).`,
    tags: ["timing"],
    reason: "date",
    surprise: i < 6 ? "lexical" : "scene",
    rhythm: i < 6 ? "twist" : "discovery",
  })),
});
// L6: 태그 3개 · 목록 외 태그 · 목록 외 reason/surprise/rhythm
put("schema.json", {
  pool: [
    { id: "x-1", text: "마음이 몸보다 반 박자 빠른 날이에요. 한 템포만 늦춰 보세요.", tags: ["tempo", "timing", "energy"] },
    { id: "x-2", text: "결론을 말하기 직전이 가장 오래 망설여질 수 있어요. 첫 문장만 바꿔 보세요.", tags: ["vibes"] },
    { id: "x-3", text: "짧은 인사 하나가 길게 남는 자리예요. 마지막 인사만 천천히 해 보세요.", reason: "astrology", surprise: "twisty", rhythm: "poem" },
  ],
});

const res = runGoldenLint({ dir, locale: "fixture" });
const ids = (k) => res.findings[k].map((f) => `${f.sev} ${f.where} ${f.why || f.text}`);

const expect = [
  ["L1 hard 6종", res.findings.L1.filter((f) => f.sev === "FAIL").length >= 6],
  ["L1 조심하세요 ×4 반복", res.findings.L1.some((f) => f.id === "fear")],
  ["L1 기운이 강합니다 반복", res.findings.L1.some((f) => f.id === "engine")],
  ["L2 시작어 100%", res.findings.L2.some((f) => /startword/.test(f.where) && /100%/.test(f.why))],
  ["L3 라이브러리 표현 초과", res.findings.L3.some((f) => /phrase/.test(f.where) && /라이브러리/.test(f.why))],
  ["L3 근사 일치(어미 변형) 검출", res.findings.L3.some((f) => /phrase/.test(f.where) && /근사군/.test(f.why))],
  ["L4 Surprise 대역 이탈(채택 풀)", res.findings.L4.some((f) => /share/.test(f.where) && !f.unadopted)],
  ["L5 발견형 대역 이탈(채택 풀)", res.findings.L5.some((f) => /share/.test(f.where) && !f.unadopted)],
  ["L6 tags 3개", res.findings.L6.some((f) => /x-1/.test(f.where) && /3개/.test(f.why))],
  ["L6 목록 외 tag", res.findings.L6.some((f) => /x-2/.test(f.where) && /15종 목록 외/.test(f.why))],
  ["L6 목록 외 reason", res.findings.L6.some((f) => /x-3/.test(f.where) && /reason/.test(f.why))],
  ["L6 목록 외 surprise/rhythm", res.findings.L6.filter((f) => /x-3/.test(f.where)).length >= 3],
];

let bad = 0;
console.log("Golden Lint self-test (합성 픽스처)");
console.log("─".repeat(56));
for (const [name, ok] of expect) { if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${name}`); }
console.log("─".repeat(56));
console.log(`L1=${res.findings.L1.length} L2=${res.findings.L2.length} L3=${res.findings.L3.length} L4=${res.findings.L4.length} L5=${res.findings.L5.length} L6=${res.findings.L6.length}`);
if (bad) { console.log("\n-- 실패 상세 --"); for (const k of ["L1", "L2", "L3", "L4", "L5", "L6"]) ids(k).forEach((s) => console.log(`  ${k} ${s}`)); }
rmSync(dir, { recursive: true, force: true });
console.log(bad ? `${bad} 검출 실패` : "6종 전부 발화 확인 ✓");
process.exit(bad ? 1 : 0);
