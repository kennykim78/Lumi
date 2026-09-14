/**
 * 0234 조건 4-b — ★**라우트 단일 지점 전수**(⛔고치지 않는다 · 목록만).
 *
 * ★**왜** — `0233` 조건 2 가 `#/legal` 을 **죽은 자 하나가 혼자 떠받치고 있었다**는 것을 드러냈다.
 *   그 자가 고쳐져 지금은 돌지만, ★**떠받치는 자가 하나뿐인 라우트는 그 하나가 깨지면 곧바로 0 이 된다.**
 *   ⇒ 라우트마다 **몇 개의 상시 하네스가 도는지** 세어 **단일 지점**을 목록으로 낸다.
 *
 * ⚠️★**이 자가 못 보는 것**(먼저 적는다 — `render-coverage` 의 한계를 그대로 물려받는다):
 *   · 「돈다」의 잣대가 **`node --check`(파싱)** 이다 — 불러오자마자 터지는 자는 못 본다.
 *   · 하네스가 그 라우트 문자열을 **들고 있다**는 것이지 **실제로 밟는다**는 뜻이 아니다.
 *   · **상시 하네스 목록은 손 등재**(`HARNESSES`)다 — 등재 밖의 자는 원리적으로 안 보인다.
 *   · 라우트 모집단은 `web/app.js` 의 `resolve()` 가 정한다(그 파서가 낡으면 **던진다**).
 *
 * 실행: node tools/measure/0234-route-single-point.mjs [--out=_workspace/0234]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { HARNESSES, appRoutes, harnessRoutes } from '../render-coverage.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

export function census(root = ROOT) {
  const routes = appRoutes(readFileSync(join(root, 'web', 'app.js'), 'utf8'));
  const { hit, scanned, health, dead } = harnessRoutes(root);
  const rows = routes.map((r) => ({
    route: r === '' ? '#/(홈)' : `#/${r}`,
    seg: r,
    harnesses: (hit.get(r) || []).slice().sort(),
  })).map((x) => ({ ...x, n: x.harnesses.length }));
  return { rows, scanned, health, dead, routes };
}

export function report(root = ROOT) {
  const c = census(root);
  const zero = c.rows.filter((r) => r.n === 0);
  const single = c.rows.filter((r) => r.n === 1);
  const many = c.rows.filter((r) => r.n > 1);
  const byHarness = new Map(HARNESSES.map((h) => [h, c.rows.filter((r) => r.harnesses.includes(h)).length]));

  const L = [];
  L.push('# 라우트 **단일 지점** 전수 (생성물 · `0234` 조건 4-b)');
  L.push('');
  L.push('> `node tools/measure/0234-route-single-point.mjs` 가 만든 **생성물**입니다.');
  L.push('> ⛔**세기만 했습니다 — 하나도 안 고쳤습니다.**');
  L.push('');
  L.push('## 값');
  L.push('');
  L.push('| 무엇 | 수 |');
  L.push('|---|---|');
  L.push(`| 라우트 | **${c.rows.length}** |`);
  L.push(`| 상시 하네스(등재) | **${HARNESSES.length}** · 돌 수 있는 것 **${c.scanned}** · 못 도는 것 **${c.dead.length}** |`);
  L.push(`| ★**떠받치는 자가 0 인 라우트** | **${zero.length}** |`);
  L.push(`| ★**단일 지점(하나뿐)** | **${single.length}** |`);
  L.push(`| 둘 이상 | **${many.length}** |`);
  L.push('');
  if (c.dead.length) {
    L.push(`⛔**못 도는 하네스 ${c.dead.length}** — ${c.dead.map((d) => `\`${d.file}\`(${d.why})`).join(' · ')}`);
    L.push('★그 자의 라우트는 **안 센다**(돌 수 없는 자는 커버리지를 못 준다).');
    L.push('');
  }
  L.push('## 라우트별');
  L.push('');
  L.push('| 라우트 | 떠받치는 하네스 | 수 | 갈래 |');
  L.push('|---|---|---|---|');
  for (const r of c.rows.slice().sort((a, b) => a.n - b.n || a.route.localeCompare(b.route))) {
    L.push(`| \`${r.route}\` | ${r.harnesses.map((h) => `\`${h.split('/').pop()}\``).join(' ') || '⛔**없다**'} `
      + `| ${r.n} | ${r.n === 0 ? '⛔**0**' : r.n === 1 ? '★**단일 지점**' : '둘 이상'} |`);
  }
  L.push('');
  L.push('## 하네스별 — 몇 라우트를 떠받치나');
  L.push('');
  L.push('| 하네스 | 돈다 | 떠받치는 라우트 |');
  L.push('|---|---|---|');
  for (const h of HARNESSES) {
    const ok = c.health.find((x) => x.file === h);
    L.push(`| \`${h}\` | ${ok && ok.ok ? '✅' : '⛔'} | ${byHarness.get(h)} |`);
  }
  L.push('');
  if (single.length) {
    L.push(`★**단일 지점 ${single.length}** — ${single.map((r) => `\`${r.route}\`(\`${r.harnesses[0].split('/').pop()}\`)`).join(' · ')}.`);
    L.push('⚠️**지금은 돈다.** 다만 그 자 하나가 깨지면 **곧바로 0 이 된다** — `0233` 이 `#/legal` 에서 실제로 겪은 그 모양이다.');
    L.push('⛔**고치지 않았다**(발주: 목록).');
  }
  L.push('');
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- 「돈다」의 잣대는 **`node --check`(파싱)** — 불러오자마자 터지는 자는 못 본다.');
  L.push('- 라우트 문자열을 **들고 있다**는 것이지 **실제로 밟는다**는 뜻이 아니다.');
  L.push('- 상시 하네스 목록은 **손 등재**(`HARNESSES`) — 등재 밖은 원리적으로 안 보인다.');
  return { L, ...c, zero, single, many };
}

if (isMain(import.meta.url)) {
  const out = arg('out', '_workspace/0234');
  const r = report();
  mkdirSync(join(ROOT, out), { recursive: true });
  writeFileSync(join(ROOT, out, 'route-single-point.md'), `${r.L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${String(k).padEnd(26)} ${v}`);
  console.log('');
  say('라우트', r.rows.length);
  say('상시 하네스', `${HARNESSES.length} (돌 수 있는 것 ${r.scanned} · 못 도는 것 ${r.dead.length})`);
  say('★0 인 라우트', r.zero.length);
  say('★단일 지점', `${r.single.length}  ${r.single.map((x) => x.route).join(' ')}`);
  say('둘 이상', r.many.length);
  say('산출', `${out}/route-single-point.md`);
  console.log('');
  console.log('⛔**세기만 했다 — 하나도 안 고쳤다.**');
  console.log('');
  console.log('PASS');
}
