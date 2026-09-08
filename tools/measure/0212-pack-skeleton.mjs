/**
 * 0212 조건 2 — **새 팩 키 공간 뼈대**(값 0 · 이름만).
 *
 * ★예산표(`0212-copy-budget.mjs keysOf()`)가 낸 **자리**를 그대로 키로 편다.
 *   ⇒ 「예산표 수 = 뼈대 키 수」가 **정의상** 맞고, 어긋나면 한쪽이 깨진 것이다(테스트가 든다).
 *
 * ⛔**값은 전부 빈 문자열**이다 — 임시 문장이 아니다(코드는 디자인을 만들지 않는다 · Kenny 09-08).
 * ⛔옛 팩 무접촉 · 런타임 소비자 0.
 * ⚠️★**`contract` 는 이 뼈대를 아직 안 본다** — `content/<locale>/*.json` **한 층만** 보므로
 *   `_v2/` 하위 디렉터리는 스캔 밖이고, 이름이 `_` 로 시작해 팩 도메인 목록에도 안 든다.
 *   그래서 빈 값 403 개가 **orphan 폭발**을 일으키지 않는다. 소비자가 생기는 회차에 그 축을 연다.
 *
 * 위치: `content/ko/_v2/` (13장 §6 에 적었다) · 파일 셋 — `step.json` · `report.json` · `tarot.json`.
 * ⚠️**vi 는 아직 안 만든다** — 키 공간은 로케일 무관이고, 빈 파일을 두 벌 두면 둘이 갈릴 자리만 는다.
 *   ko 가 채워지는 회차에 같은 자로 vi 를 편다(그 사실을 적어 둔다).
 *
 * 실행: node tools/measure/0212-pack-skeleton.mjs [--check]
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { keysOf } from './0212-copy-budget.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
export const DIR = join(ROOT, 'content', 'ko', '_v2');

const GENERATED = '이 파일은 `tools/measure/0212-pack-skeleton.mjs` 가 만든 **생성물**입니다 — 손으로 키를 더하지 마세요(09장 §2·§2-d 와 08장 §1 이 정본).';

/** 키를 갈래별 파일로 나눈다 — 접두가 곧 파일이다. */
export function buildSkeleton() {
  const { keys, positional, unknownSlots } = keysOf(6);
  const buckets = { step: {}, report: {}, tarot: {} };
  for (const k of [...keys].sort()) {
    const head = k.split('.')[0];
    if (!(head in buckets)) throw new Error(`0212-pack-skeleton: 모르는 접두 — ${k}`);
    buckets[head][k] = '';                       // ⛔값은 빈 문자열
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
      + '- 값은 **전부 빈 문자열**입니다 — 채우는 것은 감독 문구 회차(`0214`~)입니다.\n'
      + `- 이름에 **자리값**(\`c1\`…)을 쓴 슬롯 ${positional} — 축의 이름이 09장에 없어 지어내지 않았습니다.\n`
      + `- 조건을 **읽을 수 없어 자리를 못 만든** 슬롯 ${unknownSlots} — 예산표 \`?\` 목록과 같습니다.\n\n`
      + '⚠️`contract` 는 이 디렉터리를 **아직 보지 않습니다**(`content/<locale>/*.json` 한 층만 스캔).\n'
      + '소비자가 생기는 회차에 그 축을 엽니다.\n\n'
      + '⚠️`vi` 뼈대는 **아직 없습니다** — 키 공간은 로케일 무관이고, 빈 파일을 두 벌 두면 갈릴 자리만 늘어납니다.\n',
    count: 0,
  });
  return { files, keys, positional, unknownSlots };
}

if (process.argv[1] && process.argv[1].endsWith('0212-pack-skeleton.mjs')) {
  const { files, keys, positional, unknownSlots } = buildSkeleton();
  const check = process.argv.includes('--check');
  const say = (k, v) => console.log(`${k.padEnd(24)} ${v}`);

  if (check) {
    const bad = [];
    for (const f of files) {
      const p = join(DIR, f.path);
      if (!existsSync(p)) bad.push(`없다: ${f.path}`);
      else if (readFileSync(p, 'utf8') !== f.body) bad.push(`다르다: ${f.path}`);
    }
    const onDisk = existsSync(DIR) ? readdirSync(DIR) : [];
    for (const p of onDisk) if (!files.some((f) => f.path === p)) bad.push(`뼈대에 없는 파일: ${p}`);
    console.log(`skeleton --check · 파일 ${files.length} · 디스크 ${onDisk.length} · 어긋남 ${bad.length}`);
    if (bad.length) console.log(bad.map((b) => `  - ${b}`).join('\n'));
    process.exit(bad.length ? 1 : 0);
  }

  mkdirSync(DIR, { recursive: true });
  for (const f of files) writeFileSync(join(DIR, f.path), f.body, 'utf8');
  say('키', `${keys.length} (유일 ${new Set(keys).size})`);
  for (const f of files) if (f.count) say(`  ${f.path}`, f.count);
  say('자리값 슬롯', `${positional} (축 이름이 09장에 없다)`);
  say('? 슬롯(키 없음)', unknownSlots);
  say('산출', 'content/ko/_v2/');
}
