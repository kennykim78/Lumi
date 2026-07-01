#!/usr/bin/env node
/**
 * Lumi edit-time guard (PostToolUse hook for Edit|Write|MultiEdit).
 *
 * Catches Lumi 불변 원칙 / 디자인 규칙 위반 on the SINGLE file just edited, at
 * write-time — instead of waiting for the QA gate (lumi-qa). The rules mirror
 * that gate (lumi-qa/qa-gate.mjs is the single source of truth) so the hook can
 * never disagree with it.
 *
 * Web-first layout (lumi-plan-v2 §1.3):
 *   engine/   포터블 JS 엔진 — 한글·DOM·PHP·네트워크 리터럴 금지(불변 #1, 포팅 보존)
 *   web/ public/  웹 클라이언트(JS/CSS/HTML) — 인라인 hex 금지(design.md 토큰)
 *   api/ cron/  PHP 백엔드 — 한글 OK(콘텐츠 서빙), hex/console 규칙 비대상
 *
 * Behavior: 위반 시 exit 2 + stderr 메시지(편집은 이미 적용됨 → 즉시 수정 유도).
 * 입력 오류엔 절대 throw 금지 — 가드가 세션을 깨면 안 됨 → 파싱/읽기 실패 시 exit 0.
 */
import { readFileSync } from "node:fs";

function readStdin() {
  try { return readFileSync(0, "utf8"); } catch { return ""; }
}
function filePathFromHook(raw) {
  try {
    const j = JSON.parse(raw);
    return j?.tool_input?.file_path || j?.tool_input?.filePath || "";
  } catch { return ""; }
}
// Strip // line and /* */ block comments so Korean *comments* in engine code
// don't trip the purity check (only string literals should fail).
function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/[^\n]*/g, "$1");
}

const raw = readStdin();
const file = filePathFromHook(raw);
const norm = file.replace(/\\/g, "/");

// Scope: only files under engine/ web/ public/ (the JS/CSS/HTML client + engine).
// PHP (api/, cron/) and everything else → silent pass.
const inScope = /\/(engine|web|public)\//.test(norm) && /\.(jsx?|tsx?|css|html)$/.test(norm);
if (!file || !inScope) process.exit(0);

let text;
try { text = readFileSync(file, "utf8"); } catch { process.exit(0); }

// --- rules (mirror the lumi-qa gate) ----------------------------------------
// Token/theme/design files own raw color values → exempt from hex check.
const TOKEN_FILES = /(theme|tokens|design)/i;
const isEngine = /\/engine\//.test(norm);
const isCss = /\.css$/.test(norm);
const violations = [];

// console.log leak — JS files only (engine + web client).
if (!isCss) {
  const consoleLogs = (text.match(/console\.log\(/g) || []).length;
  if (consoleLogs) violations.push(`console.log ×${consoleLogs} — 프로덕션 로그 누수. 제거하거나 logger 경유.`);
}

// inline hex — web/public UI (not token files, not engine which has no color).
if (!TOKEN_FILES.test(norm) && !isEngine) {
  const hexes = text.match(/#[0-9a-fA-F]{6}\b/g) || [];
  if (hexes.length) {
    const sample = [...new Set(hexes)].slice(0, 5).join(", ");
    violations.push(`인라인 hex ×${hexes.length} (${sample}) — design.md 토큰(public/assets CSS 변수) 사용. 인라인 색상 금지.`);
  }
}

// 불변 #1: engine/ 는 포터블·국가무관 — 한글 리터럴·DOM·PHP·네트워크 의존 금지.
if (isEngine) {
  const code = stripComments(text);
  const hangul = code.match(/[가-힣]/g) || [];
  if (hangul.length) violations.push(`엔진 한글 ×${hangul.length} — 불변 #1 위반(엔진 국가·로케일 무관). 텍스트는 content/{locale}, 라벨은 i18n/locale.`);
  const leaks = [];
  if (/\b(document|window)\b/.test(code)) leaks.push("DOM(document/window)");
  if (/\bfetch\s*\(|XMLHttpRequest/.test(code)) leaks.push("네트워크(fetch)");
  if (/\blocalStorage\b|require\(['"]react-native-mmkv/.test(code)) leaks.push("저장(localStorage/mmkv)");
  if (/Math\.random\s*\(|Date\.now\s*\(|new Date\s*\(\s*\)/.test(code)) leaks.push("비결정 소스(Math.random/Date.now)");
  if (leaks.length) violations.push(`엔진 포팅/결정론 누수: ${leaks.join(", ")} — engine/는 순수 JS(입력→반환만). 불변 #1·#3.`);
}

if (!violations.length) process.exit(0);

const rel = norm.replace(/^.*\/(engine|web|public)\//, "$1/");
process.stderr.write(
  `Lumi edit-guard — ${rel} 에 불변 원칙/디자인 규칙 위반:\n` +
    violations.map((v) => `  • ${v}`).join("\n") +
    `\n(lumi-qa 게이트가 동일하게 잡습니다. 지금 고치고 진행하세요.)\n`,
);
process.exit(2);
