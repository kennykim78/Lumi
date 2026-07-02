#!/usr/bin/env node
/**
 * Install Lumi git hooks. Copies scripts/hooks/pre-commit -> .git/hooks/pre-commit
 * and marks it executable. Portable (Windows + POSIX); no symlink dependency.
 *
 *   npm run hooks:install
 */
import { copyFileSync, chmodSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const src = join(ROOT, "scripts", "hooks", "pre-commit");
const hooksDir = join(ROOT, ".git", "hooks");
const dest = join(hooksDir, "pre-commit");

if (!existsSync(join(ROOT, ".git"))) {
  console.error("hooks:install — no .git/ here; run inside the repo. Skipped.");
  process.exit(0);
}
if (!existsSync(src)) {
  console.error(`hooks:install — missing ${src}`);
  process.exit(1);
}
mkdirSync(hooksDir, { recursive: true });
copyFileSync(src, dest);
try { chmodSync(dest, 0o755); } catch { /* Windows: ignored, Git runs it via sh */ }
console.log(`hooks:install — installed pre-commit -> ${dest}`);
