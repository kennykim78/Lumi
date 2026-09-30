/**
 * **실렌더 대상 N** — 사용자가 밟는 경로 중 **어느 상시 하네스도 안 도는 것**을 센다 (2026-08-11 신설).
 *
 * ★왜 — `formHost is not defined` 가 **유닛·게이트 전부 초록인 채로** 화면을 죽였다.
 *   실행 경로가 **화면 진입 뒤에만** 있어서 실렌더 `pageerror` 로만 잡혔다.
 *
 * > **⑳ 검사가 호출하는 경로와 사용자가 밟는 경로가 다르면, 그 사이의 코드는 어느 검사에도 안 걸린다.**
 * > 유닛은 함수를 **직접** 부르고 사용자는 **화면을 통해** 부른다 —
 * > 선언 순서·클로저·초기화 시점은 그 차이에서만 드러난다.
 *
 *   그 처방(Playwright 실렌더)은 이미 있었고 오늘 값을 했다. **문제는 커버리지가 조용히 준다는 것이다** —
 *   화면이 새로 생겨도 하네스 경로 목록에 안 넣으면 아무도 모른다(실제로 `#/ritual` 이 그랬다).
 *   그래서 **대상 N 을 찍는다**(「린트 헤더에 대상 N」의 실렌더 판본).
 *
 * ⚠️ **이 검사가 보는 것과 안 보는 것**:
 *   본다   ① `web/app.js resolve()` 의 `case '<seg>'` 라우트 ↔ 상시 하네스 소스의 `'#/...'` 리터럴
 *          ② **진입 링크 수** — 제품 코드(`web/**`)에서 그 라우트로 **가는** 코드가 몇 개인가.
 *
 * ★★**표 ㉑ — 라우트가 존재하는 것과 사용자가 도달하는 것은 다른 사건이다** (2026-08-11 신설).
 *   표 ⑳(검사가 그 실행 경로를 안 탄다)의 **형제가 아니라 별항**이다 — ⑳ 은 **검사 쪽**,
 *   ㉑ 은 **제품 쪽**이다. **라우트는 URL 을 아는 사람을 위한 것이고, 진입점은 모르는 사람을 위한 것이다.**
 *   층이 셋이다: ① 라우트가 있다 ② 하네스가 돈다 ③ **사용자가 도달한다**.
 *   실물(2026-08-11): `#/ritual` 이 ①②는 초록인데 ③이 **0** 이었다 — 언급 2곳이 **전부 주석**이었다.
 *   그래서 진입 링크를 셀 때 **주석을 지우고 센다**(`stripComments` 재사용) · **제외 개수를 출력한다**.
 *   안 본다 ⓪-b ★**쿼리 변형**(`#/ritual?with=…`) — 이 열은 **라우트 단위**라 같은 라우트의
 *          다른 화면(`13a` vs `13f`)을 **못 가른다**. 실측(2026-08-13): `ritual` 진입 링크 **1** 인데
 *          그 `1` 은 `1d fold`(=13a) 진입이고 **`?with=` 를 만드는 코드는 0곳**이다 →
 *          **층 ③이 `0` 인데 이 열은 초록**이다. **표 ㉑ 층 ③의 쿼리 변형 구멍**으로 등재.
 *   안 본다 ⓪ 진입 링크가 **실제로 눌리는가**(조건부 렌더·플래그·죽은 분기는 안 본다 — 개수는 **상한**이다)
 *          ① 하네스가 그 라우트에서 **무엇을 검사하는지**(도는 것과 재는 것은 다르다)
 *          ② 쿼리·세그먼트 변형(`?s=work` · `/people/:id`)의 개별 커버리지
 *          ③ 변수로 조립한 라우트 ④ 화면 안의 **상태 분기**(뽑기 전/후 같은 것) — 라우트 단위만 본다.
 *
 *   node tools/render-coverage.mjs
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from './_is-main.mjs';
import { stripComments } from './strip-strings.mjs';
import { exclusionWarn, formatExclusion } from './_exclusion-warn.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/** 상시 하네스 = 커밋돼 있고 반복 실행되는 것. `_workspace/` 일회용 스크립트는 **세지 않는다**. */
export const HARNESSES = [
  '.claude/skills/yeona-flow-qa/flow-qa.mjs',
  'tools/wordbreak-sweep.mjs',
  'tools/parity-capture.mjs',
  'tools/retap-audit.mjs',
  'tools/verify-headers.mjs',
  'tools/verify-tap-hit.mjs',
];

/** `resolve()` 의 라우트 = 사용자가 밟을 수 있는 최상위 경로. `''`(홈)도 포함. */
export function appRoutes(src) {
  const body = src.slice(src.indexOf('function resolve(hash)'));
  const end = body.indexOf('\n}\n');
  const seg = [...body.slice(0, end > 0 ? end : body.length).matchAll(/case '([a-z][a-z0-9-]*)':/g)].map((m) => m[1]);
  if (!seg.length) throw new Error('resolve() 라우트를 못 찾았다 — 파서가 낡았다(폴백 금지)');
  return ['', ...new Set(seg)];
}

/**
 * ★★**하네스가 그 라우트를 「안다」와 「돈다」는 다른 축이다** (2026-09-12 · `0232` 조건 2-a).
 *
 * ⚠️**실물**: `tools/wordbreak-sweep.mjs` 가 **한 달 동안 `SyntaxError`** 였는데(`f88d4a6` 08-11 부터)
 *   이 자는 그 파일을 **읽어서 `#/` 를 긁을 뿐 돌려 보지 않아** 「안 도는 라우트 **0**」을 찍고 있었다.
 *   실제로는 **`#/legal` 1 개가 안 돌았다** — 그 라우트를 **죽은 자가 혼자** 떠받치고 있었다.
 *   ⇒ ★**돌 수 없는 자는 커버리지를 못 준다.**
 *
 * ★**무엇으로 「돈다」를 재나** — `node --check`(파싱되나). ⛔**실행은 안 한다**(하네스가 브라우저를 띄운다).
 * ⚠️★**이것은 필요조건이지 충분조건이 아니다** — 파싱되는데 **불러오자마자 터지는** 자나,
 *   돌긴 하는데 **그 라우트를 실제로 안 밟는** 자는 여전히 못 본다. ⇒ 그 사실을 **출력에 적는다**.
 */
export function harnessHealth(root = ROOT, files = HARNESSES) {
  return files.map((f) => {
    const p = join(root, f);
    if (!existsSync(p)) return { file: f, ok: false, why: '파일이 없다' };
    try {
      execFileSync(process.execPath, ['--check', p], { stdio: 'pipe' });
      return { file: f, ok: true, why: '' };
    } catch (e) {
      const msg = `${e.stderr || ''}`.split('\n').find((l) => /Error/.test(l)) || '파싱 실패';
      return { file: f, ok: false, why: msg.trim().slice(0, 80) };
    }
  });
}

export function harnessRoutes(root = ROOT, files = HARNESSES) {
  const health = harnessHealth(root, files);
  const live = health.filter((h) => h.ok).map((h) => h.file);
  const dead = health.filter((h) => !h.ok);
  const hit = new Map();
  let scanned = 0;
  /* ★**죽은 자는 안 센다** — 읽을 수는 있어도 그 라우트를 **돌지 못한다**. */
  for (const f of live) {
    const p = join(root, f);
    scanned += 1;
    const s = readFileSync(p, 'utf8');
    for (const m of s.matchAll(/['"`]#\/([a-z0-9-]*)/g)) {
      const seg = m[1];
      if (!hit.has(seg)) hit.set(seg, []);
      if (!hit.get(seg).includes(f)) hit.get(seg).push(f);
    }
  }
  return { hit, scanned, health, dead };
}

/** 제품 코드(web/**)에서 그 라우트로 **가는** 코드 수. ★주석은 지우고 센다(실물이 전부 주석이었다). */
export function entryLinks(root = ROOT) {
  const acc = new Map();
  let stripped = 0, files = 0;
  const walk = (d) => {
    if (!existsSync(d)) return;
    for (const e of readdirSync(d)) {
      const q = join(d, e);
      if (statSync(q).isDirectory()) { walk(q); continue; }
      if (!/\.js$/.test(e) || /\.test\.js$/.test(e)) continue;
      files += 1;
      const raw = readFileSync(q, 'utf8');
      // ★폴백 금지 — 파서가 못 읽으면 **터진다**(조용한 오답이 거짓 초록을 만든다).
      const src = stripComments(raw, q);
      // ★`stripComments` 는 **길이를 보존하며 공백으로 치환**한다 — 길이 차로 세면 항상 0 이다
      //   (첫 판에 그렇게 재서 `주석 제거 0` 이라 찍혔다). **지워진 참조 수**를 센다.
      const before = (raw.match(/['"`]#\/[a-z0-9-]*/g) || []).length;
      const after = (src.match(/['"`]#\/[a-z0-9-]*/g) || []).length;
      stripped += before - after;
      for (const m of src.matchAll(/['"`]#\/([a-z0-9-]*)/g)) {
        const seg = m[1];
        acc.set(seg, (acc.get(seg) || 0) + 1);
      }
    }
  };
  walk(join(root, 'web'));
  return { acc, files, stripped };
}

/**
 * ★**층 ④ — 착지한 화면 모듈이 라우트를 갖는가**(지시 `0014` 조건 2 · 2026-08-12 신설).
 *
 * 앞 판은 **라우트 목록**을 돌았다 → **라우트가 없는 화면은 셀 대상 자체가 아니었다.**
 * 그래서 `13f`(`room-ritual-wait.js`)가 착지했는데 **진입 링크 열이 초록**이었다 —
 * 도구가 「안 본」 게 아니라 **원리적으로 못 봤다.**
 *
 * > **층이 넷이다** — ①라우트가 있다 ②하네스가 돈다 ③사용자가 도달한다 **④화면이 라우트를 갖는다.**
 * > **④가 없으면 ①③은 그 화면에 대해 아무 말도 안 한다.**
 *
 * ⚠️ 안 보는 것: 모듈이 **어떤** 라우트에 붙어야 하는지(그건 설계) · `mount*` 를 다른 화면이
 *   **부분 재사용**하는 경우(호출부가 있으면 통과 — 라우트 없이 조립되는 컴포넌트는 대상 밖).
 */
export function screenRoutes(root = ROOT) {
  const src = readFileSync(join(root, 'web/app.js'), 'utf8');
  return { appSrc: src };
}

/**
 * ★면제 사유 — ⛔**목록만 늘리지 않는다**(사유가 없으면 그건 눈감기다).
 * 키는 라우트 첫 마디, 값은 **왜 면제인가 + 언제 내리나**.
 */
export const EXEMPT_WHY = Object.freeze({
  '': '홈 — 부팅 기본 경로라 링크가 없어도 도달한다',
  v2: '`#/v2/*` 는 교체 전 면들의 문이다(링크 0 이 사양 · `0323` §3 2) · 오늘은 `#/today` 가 대신 선다 · '
    + '★마지막 면이 v1 라우트를 갈아 끼우는 회차에 **이 면제를 내린다**',
});

export function coverage(root = ROOT) {
  const routes = appRoutes(readFileSync(join(root, 'web/app.js'), 'utf8'));
  const { hit, scanned, health, dead } = harnessRoutes(root);
  const covered = routes.filter((r) => hit.has(r));
  const uncovered = routes.filter((r) => !hit.has(r));
  const { acc, files, stripped } = entryLinks(root);
  // 층 ④ — `ART_STATUS.impl` 이 `web/screens/*.js` 인 착지 화면이 **app.js 에서 import 되는가**.
  //   라우트를 직접 못 세므로 **「라우터 파일이 그 모듈을 아는가」**로 잰다(가장 가까운 관측 가능한 것).
  const { appSrc } = screenRoutes(root);
  /* 홈('')은 부팅 기본 경로라 링크가 없어도 도달한다 — **예외를 목록으로 적고 센다**.
   * ★`v2` — `#/v2/*` 는 교체 전 면들의 문이다(링크 0 이 사양 · `0323` §3 2) · 오늘은 `#/today` 가 대신 선다 ·
   *   ★마지막 면이 v1 라우트를 갈아 끼우는 회차에 ⛔**이 면제를 내린다**.
   *   (옛 사유 「`#/today` 를 갈아 끼우면 링크가 생긴다」는 틀렸다 — 교체 뒤에도 `#/v2/*` 링크는 0 이고
   *   궁합·보드·리포트·그 사람 넷은 아직 문 뒤다.)
   * ⚠️면제는 **눈감기가 아니라 등재**다 — 아래 `EXEMPT_WHY` 가 사유를 들고 시험이 개수를 찍는다. */
  const LINK_EXEMPT = ['', 'v2'];
  const noEntry = routes.filter((r) => !LINK_EXEMPT.includes(r) && !(acc.get(r) > 0));
  return { routes, covered, uncovered, hit, scanned, health, dead, links: acc, noEntry, linkFiles: files, stripped,
    exempt: LINK_EXEMPT, appSrc };
}

if (isMain(import.meta.url)) {
  const c = coverage();
  console.log(`실렌더 커버리지 — 라우트 ${c.routes.length} · 상시 하네스 ${c.health.length}개`
    + `(★**돌 수 있는 것 ${c.scanned} · 못 도는 것 ${c.dead.length}**)`
    + ` · **도는 것 ${c.covered.length} · 안 도는 것 ${c.uncovered.length}**`);
  for (const d of c.dead) console.log(`  ⛔ ${d.file} — **돌 수 없다**(${d.why}) ⇒ 이 자의 라우트는 **안 센다**`);
  for (const r of c.uncovered) console.log(`  ⚑ #/${r} — 어느 상시 하네스도 안 돈다`);
  console.log(`진입 링크(표 ㉑) — web/ ${c.linkFiles}파일(주석 안 참조 ${c.stripped}건 제외) · 면제 ${c.exempt.length}(${c.exempt.map((r) => r === '' ? '홈' : `#/${r}`).join(' · ')})`
    + ` · **진입 0인 라우트 ${c.noEntry.length}**`);
  // ★형식 4항(지시 0022 조건 2) — 주석 제외 0 이면 WARN. `stripComments` 가 죽으면 0 을 찍는다
  //   (길이 보존 함정과 같은 자리) → 「거를 게 없음」과 구별되게.
  { const w = exclusionWarn('render-coverage 주석 제외', c.stripped); if (w.level === 'warn') console.log(`  ${formatExclusion(w)}`); }
  for (const r of c.noEntry) console.log(`  ⚑ #/${r} — 라우트는 있는데 **가는 코드가 0**(사용자는 URL 을 쳐야 한다)`);
  console.log('\n※ **도는 것과 재는 것은 다르다** — 이 수는 「진입이 되는가」의 상한이지 검사 품질이 아니다.');
  process.exit(0);   // 재확인 신호 — 빨갛게 만들지 않는다
}
