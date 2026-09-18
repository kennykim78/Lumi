/**
 * 0214 조건 1 — **팩 뼈대 재생성**(선언된 축으로 · 값 0).
 *
 * ★`0212-pack-skeleton.mjs` 를 **고치지 않고 새로 만들었다** — 그 자의 수(403)를 `0213` 이 인용한다.
 *   ⇒ **디스크의 뼈대는 이제 이 자가 소유한다**(`0212` 판은 자기 산출과의 일관성만 잠근다).
 *
 * 키 이름은 **행 단위**다(`0214-copy-budget.mjs` 머리 참조) — 09장 §2 가 갈래를 **행 총계**로
 * 선언하므로 슬롯별로 쪼개면 그것이 추론이다. ⇒ `step.<행의 슬롯들>.<1..N>`.
 *
 * ⛔값은 전부 빈 문자열 · 옛 팩 무접촉 · 소비자 0 · `contract` 는 이 디렉터리를 아직 안 본다(13장 §6-1).
 *
 * 실행: node tools/measure/0214-pack-skeleton.mjs [--write --out=<빈 디렉터리>]
 *   ⛔**무인자 실행은 「기준 없음」이다**(`0259 §6-d` 2) — 디스크를 **검사하지 않고** 종료 **2**.
 *   ★디스크 주인은 `content/ko/_v2/` 를 쥔 `0253-pack-seat` 하나다 — 이 자는 **자기 산출의 결정론**만 든다.
 *   ★쓰려면 **빈 자리**를 받아야 한다(`--out` 이 주인 자리와 겹치면 거절된다).
 */
import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { keysOf } from './0214-copy-budget.mjs';
import { writeOrExit, noBasisOrContinue } from '../_pack-write-gate.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
export const DIR = join(ROOT, 'content', 'ko', '_v2');

const GENERATED = '이 파일은 `tools/measure/0214-pack-skeleton.mjs` 가 만든 **생성물**입니다 — 손으로 키를 더하지 마세요(09장 §2·§2-a·§2-d 와 08장 §1 이 정본).';

export function buildSkeleton() {
  const keys = keysOf();
  const buckets = { step: {}, report: {}, tarot: {} };
  for (const k of [...keys].sort()) {
    const head = k.split('.')[0];
    if (!(head in buckets)) throw new Error(`0214-pack-skeleton: 모르는 접두 — ${k}`);
    buckets[head][k] = '';
  }
  const files = Object.entries(buckets).map(([name, obj]) => ({
    path: `${name}.json`,
    body: `${JSON.stringify(obj, null, 2)}\n`,
    count: Object.keys(obj).length,
  }));
  files.push({
    path: 'README.md',
    body: `# 새 팩 키 공간 뼈대 (생성물 · 값 0)\n\n> ${GENERATED}\n\n`
      + `- 키 **${keys.length}** = ${files.map((f) => `${f.path.replace('.json', '')} ${f.count}`).join(' · ')}\n`
      + '- 값은 **전부 빈 문자열**입니다 — 채우는 것은 감독 문구 회차(`0216`~)입니다.\n'
      + '- ★키 이름은 **행 단위**입니다(`step.<행의 슬롯들>.<자리번호>`) — 09장 §2 가 갈래를\n'
      + '  **행 총계**로 선언하므로 슬롯별로 쪼개면 그것이 추론입니다(§2-a 규약).\n'
      + '- 타로만 08장 §1 의 키 꼴 그대로입니다(`tarot.<id>.<up|rev>.<축>`).\n\n'
      + '⚠️`contract` 는 이 디렉터리를 **아직 보지 않습니다**(`content/<locale>/*.json` 한 층만 스캔).\n\n'
      + '⚠️`vi` 뼈대는 **아직 없습니다** — 키 공간은 로케일 무관이고, 빈 파일을 두 벌 두면 갈릴 자리만 늘어납니다.\n',
    count: 0,
  });
  return { files, keys };
}

if (process.argv[1] && process.argv[1].endsWith('0214-pack-skeleton.mjs')) {
  const { files, keys } = buildSkeleton();
  const say = (k, v) => console.log(`${k.padEnd(24)} ${v}`);

  /* ★★**기준 없음**(`0259 §6-d` 2) — 이 자는 주인의 디스크를 **검사하지 않는다**. 한 줄 + 종료 2. */
  noBasisOrContinue('0214-pack-skeleton');

  /* ★자리를 받아야 쓴다(`0259 §6-d`) — 주인 자리와 겹치면 거절 · **빈 자리**만 받으므로 `rmSync` 가 없어졌다. */
  const outDir = writeOrExit({ self: '0214-pack-skeleton', files: files });
  say('키', `${keys.length} (유일 ${new Set(keys).size})`);
  for (const f of files) if (f.count) say(`  ${f.path}`, f.count);
  say('산출', outDir);
}
