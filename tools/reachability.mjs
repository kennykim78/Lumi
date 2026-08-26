/**
 * ★★**도달 가능성 — 「있다」와 「닿는다」는 다른 축이다** (2026-08-26 신설 · 지시 `0096` 조건 1).
 *
 * ★**왜** — 우리 축은 다섯이 전부 **문자열이 있는가**를 잰다(니들·인용·사본·틀↔값·스냅샷).
 *   **경로가 있는가**를 재는 축은 **0개**였다. 그래서 `engine/board.js` 가
 *   집계 카드 규칙을 **안 부르는데** 열다섯 회차 동안 초록이었다.
 *
 * > ★★**우리 검사는 「그 값이 맞나」만 묻고, 아무도 「그 값이 쓰이나」를 안 물었다.**
 *
 * **무엇을 하나** — HTML 진입에서 시작해 `import` 를 따라가 **닿는 모듈 집합**을 만들고,
 * 아트보드마다 그 화면을 그리는 모듈이 **집합 안에 있나 · 그 모듈의 마운트 심볼이 실제로 불리나**를 본다.
 *
 * **네 갈래**(발주 표 그대로)
 *   1 `닿는다`        진입에서 시작해 실제 라우트/호출로 이어진다
 *   2 `호출부없음`     화면은 있는데 부르는 자리가 없다      ← ★지금 「구현됨」으로 초록이다
 *   3 `조건never`     부르는데 조건이 사실상 never          ← ★지금 「구현됨」으로 초록이다
 *   4 `화면없음`       화면 자체가 없다(미구현)
 *
 * ⚠️⚠️ **이 축이 원리적으로 못 보는 것**(조건 1ⓕ · 안 적으면 「4갈래가 전부」로 읽힌다):
 *   · **동적 라우팅** — `resolve()` 의 `switch` 는 문자열 비교라 잡지만, 계산된 라우트는 못 본다.
 *   · **문자열로 부르는 자리** — `obj[name]()`·`eval` 류. 이름이 리터럴이 아니면 **호출로 안 센다.**
 *   · **이벤트 배선** — `addEventListener` 안의 핸들러가 여는 화면은 **핸들러가 그 모듈을 부르면** 잡히지만,
 *     DOM 속성(`onclick="..."`)·인라인 문자열은 못 본다.
 *   · **서버가 여는 화면** — PHP 가 내려주는 경로(`api/`)는 이 그래프 밖이다.
 *   · **CSS 로만 숨는 것** — `display:none` 은 도달로 센다(그리기는 그린다).
 *   · ★**3번(조건 never)은 추론이 아니라 등재다** — `NEVER_CONDITIONS` 에 **근거와 함께** 적힌 것만 본다.
 *     안 적힌 never 는 **1번으로 샌다.** 그 사실이 이 축의 가장 큰 상한이다.
 *
 *   node tools/reachability.mjs            # 표 + 네 갈래 절대수
 *   node tools/reachability.mjs --steps    # 걸음(진입 → … → 결과)만
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative, resolve as resolvePath } from 'node:path';
import { isMain } from './_is-main.mjs';
import { ART_MIRROR } from './comp-block-coverage.mjs';
import { ART_STATUS, bindOf } from './comp-coverage-matrix.mjs';
import { artboardIds } from './comp-mirror-diff.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const LIVE = join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html');
const rel = (p) => relative(ROOT, p).split(String.fromCharCode(92)).join('/');

/** 갈래 어휘 — **한 곳에서 판다**(읽는 쪽이 이걸로 검증한다 · `_strict-keys` 선례). */
export const VERDICTS = Object.freeze(['닿는다', '호출부없음', '조건never', '화면없음']);

/* ══ ① 진입 — HTML 에서 뽑는다(손으로 적으면 그게 사본이다) ═══════════════════ */

/**
 * `public/*.html` 의 `<script type="module" src="...">` 를 진입으로 본다.
 * ★**HTML 을 읽는 이유** — 진입 목록을 코드에 적어 두면 새 페이지가 생겨도 안 는다.
 */
export function entryModules(dir = join(ROOT, 'public')) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir)) {
    if (!f.endsWith('.html')) continue;
    const html = readFileSync(join(dir, f), 'utf8');
    for (const m of html.matchAll(/<script[^>]*type=["']module["'][^>]*src=["']([^"']+)["']/g)) {
      const p = resolvePath(dir, m[1].split('?')[0]);
      if (existsSync(p)) out.push({ html: rel(join(dir, f)), module: rel(p) });
    }
  }
  return out;
}

/* ══ ② import 그래프 ═══════════════════════════════════════════════════════ */

/** 한 모듈의 상대 import 목록 — `import ... from './x.js'` · `import './x.js'` · `import(...)`. */
export function importsOf(src, fromFile) {
  const out = new Set();
  const add = (spec) => {
    if (!spec || !spec.startsWith('.')) return;      // 패키지 수입은 이 그래프 밖이다
    const p = resolvePath(dirname(join(ROOT, fromFile)), spec);
    if (existsSync(p) && statSync(p).isFile()) out.add(rel(p));
  };
  for (const m of src.matchAll(/^\s*import\s+[^'"]*from\s*['"]([^'"]+)['"]/gm)) add(m[1]);
  for (const m of src.matchAll(/^\s*import\s*['"]([^'"]+)['"]/gm)) add(m[1]);
  // 동적 수입 — 리터럴만 잡는다(계산된 것은 위 상한에 적어 뒀다).
  for (const m of src.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)) add(m[1]);
  return [...out];
}

/** 진입에서 닿는 모듈 전체(BFS). `read` 를 주입받아 뮤테이션이 그래프까지 닿게 한다. */
export function reachableModules(entries = entryModules(), read = null) {
  const load = read || ((p) => readFileSync(join(ROOT, p), 'utf8'));
  const seen = new Map();      // path → { via }
  const queue = entries.map((e) => ({ p: e.module, via: e.html }));
  while (queue.length) {
    const { p, via } = queue.shift();
    if (seen.has(p)) continue;
    seen.set(p, { via });
    let src = '';
    try { src = load(p); } catch { continue; }
    for (const next of importsOf(src, p)) queue.push({ p: next, via: p });
  }
  return seen;
}

/* ══ ③ 심볼이 실제로 불리나 ═══════════════════════════════════════════════ */

/** 그 모듈이 내보내는 함수 이름들. */
export function exportedFunctions(src) {
  const out = new Set();
  for (const m of src.matchAll(/^\s*export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/gm)) out.add(m[1]);
  for (const m of src.matchAll(/^\s*export\s+const\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(/gm)) out.add(m[1]);
  return [...out];
}

/**
 * ★**「실려 있다」는 「쓰인다」가 아니다** — 부품 모듈(마운트류 export 가 없는 것)을 위한 자.
 *
 * ⚠️ 첫 판은 부품 모듈을 **「실리면 닿는다」**로 통과시켰고 그렇게 **16장**이 지나갔다.
 *   그런데 `import { x } from './m.js'` 만 있고 **`x` 를 아무 데서도 안 쓰면** 그 화면은 안 그려진다.
 *   ⇒ **수입 줄을 뺀 나머지**에서 그 이름이 나오는지 본다. 나오지 않으면 **호출부없음**이다.
 *   ★수입 줄을 안 빼면 「수입했으니 쓴다」가 되어 **이 자가 아무것도 못 막는다.**
 */
export function usedOutsideImports(names, files, selfPath) {
  for (const [p, src] of files) {
    if (p === selfPath) continue;
    const code = stripCommentsAndStrings(src).replace(/^\s*import\s[^\n]*$/gm, '');
    for (const n of names) {
      if (new RegExp(`(?<![\\w$.])${n}(?![\\w$])`).test(code)) return { name: n, at: p };
    }
  }
  return null;
}

/** 그 모듈이 내보내는 **모든** 이름(함수·상수·클래스). */
export function exportedNames(src) {
  const out = new Set(exportedFunctions(src));
  for (const m of src.matchAll(/^\s*export\s+(?:const|let|class)\s+([A-Za-z_$][\w$]*)/gm)) out.add(m[1]);
  for (const m of src.matchAll(/^\s*export\s*\{([^}]*)\}/gm)) {
    for (const part of m[1].split(',')) {
      const n = part.trim().split(/\s+as\s+/).pop().trim();
      if (/^[A-Za-z_$][\w$]*$/.test(n)) out.add(n);
    }
  }
  return [...out];
}

/**
 * 심볼이 **다른 닿는 모듈에서 불리나** — `name(` 형태를 센다.
 * ⚠️ 자기 파일 안의 호출은 **안 센다**(자기가 자기를 불러도 밖에서 안 부르면 못 닿는다).
 * ⚠️ 주석·문자열 안의 이름은 **뺀다**(안 빼면 「주석에 적혀 있으니 불린다」가 된다).
 */
export function callSites(name, files) {
  const re = new RegExp(`(?<![\\w$.])${name}\\s*\\(`);
  const hits = [];
  for (const [p, src] of files) {
    const code = stripCommentsAndStrings(src);
    if (re.test(code)) hits.push(p);
  }
  return hits;
}

/**
 * 주석만 공백으로 — **주석에 적힌 이름은 호출이 아니다.**
 * ★따로 두는 이유: **라우트 이름은 문자열 리터럴**(`case 'today':`)이라, 문자열까지 지우면
 *   라우트가 **0개**로 나온다(첫 판 실측). ★**「지운다」와 「무엇을 지우나」는 다른 결정이다.**
 */
export function stripComments(src) {
  return String(src)
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:])\/\/[^\n]*/g, (m, p1) => p1 + ' '.repeat(m.length - p1.length));
}

/** 주석 **과** 문자열 리터럴을 공백으로 — 호출부를 셀 때 쓴다(문자열 안의 이름은 호출이 아니다). */
export function stripCommentsAndStrings(src) {
  return stripComments(src)
    .replace(/`(?:\\[\s\S]|[^`\\])*`/g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/'(?:\\.|[^'\\\n])*'/g, (m) => ' '.repeat(m.length))
    .replace(/"(?:\\.|[^"\\\n])*"/g, (m) => ' '.repeat(m.length));
}

/* ══ ④ 조건이 never 인 자리 — ★추론이 아니라 등재다 ═══════════════════════ */

/**
 * ★★**3번 갈래는 등재 축이다.** 「조건이 사실상 never」를 일반적으로 추론하려면
 *   상수 전파·플래그 해석이 필요하고, **틀린 추론은 초록보다 나쁘다**(없는 결함을 만든다).
 *   ⇒ **근거가 코드에 남아 있는 것만** 등재하고, 도구가 **그 근거가 아직 참인지** 매번 확인한다.
 *   근거가 사라지면 **터진다** — ★「모르면 터진다」가 기본값.
 *
 * `evidence(files)` 는 「이 never 가 아직 성립하나」를 돌려준다. `true` 면 3번으로 센다.
 */
export const NEVER_CONDITIONS = Object.freeze([
  {
    art: '13f',
    what: '`renderRitual(q)` 이 `q.with` 로 상대 대기를 열지만 `parseQuery` 가 `with` 를 안 만든다',
    where: 'web/app.js — resolve() case ritual · 주석에 「⛔미배선」이라 적혀 있다',
    since: '보고 0039',
    /** 근거 — `parseQuery` 가 `with` 를 만들지 않는다. 만들기 시작하면 이 등재가 만료된다. */
    evidence(files) {
      const app = files.get('web/app.js') || '';
      const body = /function parseQuery\([\s\S]*?\n}/.exec(stripCommentsAndStrings(app));
      if (!body) throw new Error('parseQuery 를 못 찾았다 — 근거를 확인할 수 없다(등재를 다시 봐라)');
      return !/\bwith\b/.test(body[0]);
    },
  },
]);

/**
 * ★**조사해서 안 자리** — 「호출부없음」이 났을 때 **왜 그런지**를 여기 적는다(2026-08-26 · 지시 `0098` 조건 2ⓑ).
 *
 * ⚠️★**이 등재는 판정을 안 바꾼다.** 여기 적는다고 `호출부없음` 이 `닿는다` 가 되지 않는다 —
 *   ★**0 을 만들려고 등재로 밀지 않는다**(조건 2ⓓ 원문). 등재는 **다음 사람이 다시 조사하지 않게**
 *   하는 것이고, 판정은 **코드가 바뀔 때만** 바뀐다.
 */
export const UNWIRED_NOTES = Object.freeze([
  {
    art: '7c',
    module: 'web/screens/daily-people-empty.js',
    since: '한 번도 배선된 적 없다',
    /** 이력 — `git log -S "daily-people-empty" -- web/app.js` 는 **`17b0933` 한 건**이고
     *  그 커밋은 **주석만** 더했다(`todayMatchSection` 삭제 사유 문단). 즉 **끊긴 적이 없다 — 안 이어졌다.** */
    history: 'git log -S "daily-people-empty" -- web/app.js → 17b0933(2026-07-20) 한 건 · 그것도 **주석 추가**뿐',
    /** ★컴프 `7c` 가 그리는 화면을 **무엇이 대신하나**(조건 2ⓑ 가 답하라고 한 물음). */
    drawnBy: 'web/screens/home.js 콜드 분기 — `people.todayEmpty` · `dailyPeople.nudgeOne` · `people.addFirstCta` **3문구를 이미 그린다**',
    gap: '`people.todayTitle`(「오늘 잘 맞는 사람」 제목)만 **어디서도 안 그려진다** — 그 한 줄이 진짜 공백이다',
    note: '⚠️`web/app.js` 의 옛 주석은 「`daily-people-empty.js`…이 계속 사용 → 존치」였다. '
      + '그건 **키가 살아 있다**는 뜻이지 **모듈이 불린다**는 뜻이 아니었다 — 다만 '
      + '★**안 불리는 모듈이 키를 붙잡고 있는 근거는 공허하다.** 2026-08-26 에 그 주석을 고쳤다.',
    /* ★★**처분됨 — 지우지 않고 표시한다**(`GAPS.resolved` 선례 · 지시 `0100` 조건 2).
     *   지우면 「그런 자리는 없었다」가 되고, **왜 우리가 도달 축을 만들었는지의 실물**이 사라진다. */
    resolved: '2026-08-26 · 지시 `0100` §2ⓑ 감독 판정(ⓐ안) — **네 걸음 순서대로**: '
      + '① `home.js` 콜드 제목을 `people.todayTitle` 로(컴프 `7c` 것) '
      + '② **삭제 전** 앵커 넷이 다른 곳에서 그려지는지 확인(`_workspace/0101/anchors-7c-without.mjs` · 공백 **0**) '
      + '③ 모듈 삭제 ④ `comp-block-manifest` 귀속을 `web/screens/home.js` 로. '
      + '⇒ 도달 축 **호출부없음 1 → 0**. ★**삭제는 대체가 선 뒤에 했다.**',
  },
]);

/* ══ ⑤ 아트보드 → 그 화면을 그리는 모듈 ══════════════════════════════════ */

/**
 * 미러가 있으면 **커버리지 축과 같은 귀속**(`bindOf`) · 없으면 `ART_STATUS.impl`.
 * ★**미러는 컴프의 사본이지 구현이 아니다** — 도달을 볼 때는 **제품 모듈**을 본다.
 *
 * ⚠️★**규약(`<x>.static.js → <x>.js`)을 여기 베끼지 않는다.** 첫 판이 그렇게 했더니
 *   **규약 밖 8개**(`3d`·`2a`·`7a`·`4b`·`4a`·`7e`·`7d`·`1e`)가 전부 「파일 없음」으로 잡혔다 —
 *   `web/screens/board.js` 는 **존재하지 않는다**(보드는 `web/boardView.js` 다).
 *   ★**사본은 세는 것만 틀리는 게 아니라 답을 바꾼다.**
 */
export function implOf(art) {
  const mirror = ART_MIRROR[art];
  if (mirror) return { path: bindOf(art, mirror) || '', from: 'bindOf(미러)' };
  const decl = ART_STATUS.find((s) => s.art === art);
  if (decl && decl.impl) return { path: decl.impl, from: 'ART_STATUS.impl' };
  return { path: '', from: decl ? `ART_STATUS(${decl.status})` : '미등재' };
}

/* ══ ⑥ 판정 ═══════════════════════════════════════════════════════════════ */

/**
 * @param {object} [opt]
 * @param {string|null} [opt.live] 컴프 원문(테스트가 합성본을 넣는다)
 * @param {(path:string, src:string)=>string} [opt.patch] ★**뮤테이션 구멍** — 파일 내용을 갈아끼운다.
 *   ★이 구멍이 없으면 「경로를 끊으면 떨어진다」를 **증명할 방법이 없다** — 그러면 이 축도
 *   조용히 초록이 된다(`0095` §E 의 `R0` 과 같은 이유).
 */
export function audit({ live = null, patch = null } = {}) {
  const src = live || (existsSync(LIVE) ? readFileSync(LIVE, 'utf8') : '');
  const arts = src ? artboardIds(src) : [];
  const read = (p) => {
    const raw = readFileSync(join(ROOT, p), 'utf8');
    return patch ? patch(p, raw) : raw;
  };
  const entries = entryModules();
  const reach = reachableModules(entries, read);
  const files = new Map();
  for (const p of reach.keys()) {
    try { files.set(p, read(p)); } catch { /* 못 읽으면 뺀다 */ }
  }
  const neverByArt = new Map();
  for (const n of NEVER_CONDITIONS) {
    if (n.evidence(files)) neverByArt.set(n.art, n);
  }

  const rows = [];
  for (const art of arts) {
    const { path, from } = implOf(art);
    if (!path) { rows.push({ art, impl: '', from, verdict: '화면없음', why: '구현 경로가 선언에 없다' }); continue; }
    if (!existsSync(join(ROOT, path))) {
      rows.push({ art, impl: path, from, verdict: '화면없음', why: '선언된 경로에 파일이 없다' });
      continue;
    }
    if (!reach.has(path)) {
      rows.push({ art, impl: path, from, verdict: '호출부없음',
        why: '진입에서 import 로 닿지 않는다(어느 진입도 이 모듈을 안 싣는다)' });
      continue;
    }
    const mine = readFileSync(join(ROOT, path), 'utf8');
    const fns = exportedFunctions(mine).filter((n) => /^(mount|render|show|open)/.test(n));
    if (!fns.length) {
      /* 마운트류 export 가 없으면 **부품 모듈**이다. ⚠️「실린다」로 통과시키지 않는다 —
       *   수입만 되고 **아무 데서도 안 쓰이는** 모듈이 있을 수 있다(첫 판이 16장을 그렇게 통과시켰다). */
      const names = exportedNames(mine);
      const used = names.length ? usedOutsideImports(names, files, path) : null;
      if (!used) {
        rows.push({ art, impl: path, from, verdict: '호출부없음',
          why: names.length
            ? `부품 모듈이 실리지만 ${names.length}개 export 가 **수입 줄 밖에서 안 쓰인다**`
            : '내보내는 이름이 없다(어디서도 못 쓴다)' });
        continue;
      }
      rows.push({ art, impl: path, from, verdict: '닿는다',
        why: `부품 모듈 · \`${used.name}\` 을 \`${used.at}\` 이 쓴다` });
      continue;
    }
    const others = new Map([...files].filter(([p]) => p !== path));
    const called = fns.filter((n) => callSites(n, others).length);
    if (!called.length) {
      rows.push({ art, impl: path, from, verdict: '호출부없음',
        why: `모듈은 실리는데 ${fns.join('·')} 를 부르는 자리가 없다` });
      continue;
    }
    const never = neverByArt.get(art);
    if (never) {
      rows.push({ art, impl: path, from, verdict: '조건never', why: never.what, since: never.since });
      continue;
    }
    rows.push({ art, impl: path, from, verdict: '닿는다',
      why: `${called.join('·')} 를 부르는 자리가 있다` });
  }
  return { rows, entries, reach, files, arts: arts.length };
}

export function counts(rows) {
  const c = Object.fromEntries(VERDICTS.map((v) => [v, 0]));
  for (const r of rows) c[r.verdict] += 1;
  return c;
}

/* ══ ⑦ 걸음 — 산문이 아니라 코드에서 뽑는다 ═════════════════════════════ */

/**
 * ★**걸음은 라우트 표에서 뽑는다.** 발주가 준 최소 걸음
 * (`진입 → 온보딩 → 홈 → 오늘/친구/일/연애 → 방 만들기·합류 → 대기 → 개시 → 판 → 카드 → 결과·보관`)이
 * **실제 코드에 있는지**를 확인하는 것이 이 함수다 — 없는 걸음은 `미발견` 으로 낸다.
 *
 * ⚠️ **라우트 이름은 `resolve()` 에서 읽는다**(손으로 적으면 사본이다).
 */
export const STEPS = Object.freeze([
  { step: '진입', probe: (f) => entryModules().length > 0, note: 'public/*.html 의 module script' },
  { step: '온보딩', probe: (f) => /runOnboarding\s*\(/.test(strip(f, 'web/app.js')) },
  { step: '홈', probe: (f) => /renderHome\s*\(/.test(strip(f, 'web/app.js')) },
  { step: '오늘', route: 'today' },
  { step: '친구·연애', route: 'couple' },
  { step: '일', probe: (f) => /mountWork\s*\(/.test(strip(f, 'web/app.js')) },
  { step: '방 만들기', probe: (f) => /mountRoomCreate\s*\(/.test(strip(f, 'web/app.js')) },
  { step: '합류(무설치)', probe: (f) => /mountJoinForm\s*\(/.test(strip(f, 'web/join.js')) },
  { step: '대기', probe: (f) => /mountRoomWaiting\s*\(/.test(strip(f, 'web/app.js')) },
  { step: '개시·판', probe: (f) => /computeBoard\s*\(/.test(strip(f, 'web/join.js') + strip(f, 'web/app.js')) },
  { step: '카드', probe: (f) => /BoardView\s*\(/.test(strip(f, 'web/join.js') + strip(f, 'web/app.js')) },
  { step: '결과·보관', probe: (f) => /saveHistory\s*\(/.test(strip(f, 'web/join.js') + strip(f, 'web/app.js')) },
]);

const strip = (files, p) => stripCommentsAndStrings(files.get(p) || '');

export function walkSteps(files, routes) {
  return STEPS.map((s) => {
    const ok = s.route ? routes.includes(s.route) : Boolean(s.probe(files));
    return { step: s.step, ok, how: s.route ? `resolve() case '${s.route}'` : (s.note || '호출 실측') };
  });
}

/**
 * `resolve()` 의 `case '<name>':` 를 읽는다 — 라우트 목록의 정본.
 *
 * ⚠️★첫 판은 `/function resolve\([\s\S]*?\n}/` 였고 **라우트 0개**를 냈다 —
 *   함수 안의 **첫 `\n}`**(내부 블록의 닫는 괄호)에서 멈춘다. ★**「문자열을 구조로 해석하는 코드」**의
 *   교과서 형태이고, 이 저장소가 여섯 번 만난 그 부류다. ⇒ **중괄호를 세서** 본문을 잡는다.
 *   그리고 **0 이면 터진다** — 0 을 조용히 돌려주면 「라우트가 없다」가 된다.
 */
export function routesOf(appSrc) {
  // ★문자열은 **안 지운다** — 라우트 이름이 곧 문자열 리터럴이다(위 `stripComments` 주석).
  const code = stripComments(appSrc);
  const at = code.indexOf('function resolve(');
  if (at < 0) throw new Error('resolve() 를 못 찾았다 — 라우트 목록을 만들 수 없다');
  let i = code.indexOf('{', at), depth = 0, end = -1;
  for (let k = i; k < code.length; k += 1) {
    if (code[k] === '{') depth += 1;
    else if (code[k] === '}') { depth -= 1; if (depth === 0) { end = k; break; } }
  }
  if (end < 0) throw new Error('resolve() 본문의 끝을 못 찾았다');
  const routes = [...code.slice(i, end).matchAll(/case\s+'([^']+)'/g)].map((m) => m[1]);
  if (!routes.length) throw new Error('resolve() 안에서 라우트를 하나도 못 찾았다 — 문법을 의심해라');
  return routes;
}

if (isMain(import.meta.url)) {
  const a = audit();
  const routes = routesOf(a.files.get('web/app.js') || readFileSync(join(ROOT, 'web/app.js'), 'utf8'));
  const steps = walkSteps(a.files, routes);

  console.log('\n=== 도달 가능성 — 「있다」와 「닿는다」는 다른 축이다(지시 0096 조건 1) ===\n');
  console.log(`  진입 ${a.entries.length} — ${a.entries.map((e) => `${e.html} → ${e.module}`).join(' · ')}`);
  console.log(`  닿는 모듈 ${a.reach.size} · 라우트 ${routes.length}(${routes.join('·')})`);

  console.log('\n  ── 걸음(코드 실측) ──');
  for (const s of steps) console.log(`   ${s.ok ? '✅' : '⛔'} ${s.step.padEnd(8)} ${s.how}`);
  const missing = steps.filter((s) => !s.ok).length;
  console.log(`   걸음 ${steps.length - missing}/${steps.length} 확인${missing ? ` · ⛔미발견 ${missing}` : ''}`);

  if (process.argv.includes('--steps')) process.exit(0);

  const c = counts(a.rows);
  console.log(`\n  ── 네 갈래 (분모 = 아트보드 ${a.arts}) ──`);
  for (const v of VERDICTS) console.log(`   ${v.padEnd(8)} ${String(c[v]).padStart(3)} / ${a.arts}`);
  console.log(`   ★2+3(지금 「구현됨」으로 초록인 것) = **${c['호출부없음'] + c['조건never']}**`);
  // ★「화면없음」을 뭉치면 **선언이 없는 것**과 **선언은 있는데 파일이 없는 것**이 같은 칸이 된다.
  const noScreen = a.rows.filter((r) => r.verdict === '화면없음');
  const byWhy = new Map();
  for (const r of noScreen) byWhy.set(r.why, (byWhy.get(r.why) || 0) + 1);
  for (const [why, n] of byWhy) console.log(`     · 화면없음 ${n} — ${why}`);

  for (const v of ['호출부없음', '조건never']) {
    const rs = a.rows.filter((r) => r.verdict === v);
    if (!rs.length) continue;
    console.log(`\n  ── ${v} ${rs.length}장 ──`);
    for (const r of rs) {
      console.log(`   ▸ ${r.art.padEnd(6)} ${(r.impl || '—').padEnd(38)} ${r.why}`);
      const n = UNWIRED_NOTES.find((x) => x.art === r.art && !x.resolved);
      if (n) {
        console.log(`       조사(${n.since}) — ${n.history}`);
        console.log(`       대신 그리는 것: ${n.drawnBy}`);
        console.log(`       진짜 공백: ${n.gap}`);
      }
    }
  }
  // ★조사해 놓고 판정이 안 바뀐 자리를 **수로** 든다 — 「조사했으니 됐다」로 안 읽히게.
  const noted = a.rows.filter((r) => r.verdict === '호출부없음'
    && UNWIRED_NOTES.some((n) => n.art === r.art && !n.resolved));
  if (noted.length) {
    console.log(`\n  ⚠️ 조사 등재 ${noted.length}건 — ★**등재는 판정을 안 바꾼다**(0 을 만들려고 밀지 않는다).`);
  }
  /* ★처분된 등재는 **지우지 않고 세어서** 낸다 — 「그런 자리는 없었다」가 되지 않게.
   *   ⚠️ 이 수는 **판정에 안 들어간다**(네 갈래 밖이다). 이력이다. */
  const done = UNWIRED_NOTES.filter((n) => n.resolved);
  if (done.length) {
    console.log(`\n  ── 처분된 조사 ${done.length}건(이력 · 판정 밖) ──`);
    for (const n of done) console.log(`   ✔ ${n.art.padEnd(6)} ${n.resolved.slice(0, 150)}`);
  }

  console.log('\n  ⚠️ 이 축이 원리적으로 못 보는 것 — 동적 라우팅 · 문자열 호출 · 인라인 이벤트 속성 ·');
  console.log('     서버가 여는 화면 · CSS 로만 숨는 것 · ★**3번은 추론이 아니라 등재다**');
  console.log(`     (NEVER_CONDITIONS ${NEVER_CONDITIONS.length}건만 본다 — 안 적힌 never 는 1번으로 샌다)\n`);
}
