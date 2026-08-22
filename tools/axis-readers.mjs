/**
 * **축 ↔ 읽는 쪽 감사** — 「축을 갈랐는데 읽는 쪽을 안 고친 자리」 (2026-08-20 신설 · 지시 0052 조건 2).
 *
 * ★**왜** — `0040` 이 `구현됨` 을 `구현됨(미러)`/`구현됨(선언)` 으로 갈랐는데
 *   **`qa-gate` 의 읽는 줄을 안 고쳤다.** 선언은 한 파일이고 읽는 쪽은 **다른 파일**이라
 *   선언을 고칠 때 눈에 안 들어왔다. 우리는 축을 **여러 번** 늘렸다 —
 *   `kind`·`root`·`hold`·`출처`·`pair.code`·`untilKind`·`review` 4값·`구현됨` 2값.
 *   **늘릴 때마다 읽는 쪽을 같이 고친 기억이 매번 있지 않다.**
 *
 * ★**두 가지를 센다**:
 *   ① **낡은 읽기** — 읽는 쪽이 **폐기된 키**를 대괄호 색인으로 쓰고 있다(= `undefined` 의 원천).
 *   ② **읽는 쪽 0** — 아무도 안 읽는 축은 **장식**이다(`0037` 「계측기가 없어진 자리의 계측값」의 판본).
 *
 * ⚠️ **이 검사가 보지 않는 것**(관측 대상을 먼저 적는다):
 *   · **대괄호 문자열 색인**(`c["키"]`)만 본다. `c.키`·구조분해·변수 색인(`c[k]`)은 **원리적으로 못 본다.**
 *   · `retired`(폐기된 키)는 **손으로 적는다** — 코드에 「예전에 이런 키가 있었다」가 안 남기 때문이다.
 *     ★그래서 **축을 가를 때 여기 `retired` 를 적는 것이 이 검사의 입력**이다. 안 적으면 못 잡는다.
 *   · 읽는 쪽 탐색 범위는 아래 `READER_GLOBS` 뿐이다(`web/`·`engine/` 은 안 본다 — 축이 거기 없다).
 *
 *   node tools/axis-readers.mjs
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const AXIS_CAP = 8;

/** 읽는 쪽을 찾는 범위 — **범위를 적어 둔다**(밖은 원리적으로 못 본다). */
export const READER_GLOBS = Object.freeze(['tools', join('.claude', 'skills')]);

/**
 * 축 등재. `values` = 지금 값 · `retired` = **갈리면서 사라진 옛 키**(손으로 적는다) ·
 * `declaredIn` = 선언한 파일.
 */
export const AXES = Object.freeze([
  { id: 'STATUSES', declaredIn: 'tools/comp-coverage-matrix.mjs',
    values: ['구현됨(미러)', '구현됨(선언)', '미이식', '미구현', 'superseded', '비화면', '미등재'],
    retired: ['구현됨'], since: '2026-08-19(0040)' },
  { id: 'REVIEWS', declaredIn: 'tools/comp-coverage-matrix.mjs',
    values: ['미검토', '통과', '통과(테스트 고정)', '충돌'], retired: [], since: '2026-08-12' },
  { id: 'KINDS', declaredIn: 'tools/request-probe.mjs',
    values: ['요청', '통보', 'unknown'], retired: [], since: '2026-08-18(0030)' },
  { id: 'kindCounts 파생', declaredIn: 'tools/request-probe.mjs',
    values: ['미반영요청', '미반영통보', '미반영unknown', '회신옴', '재임포트대기', '무회신부채'],
    retired: [], since: '2026-08-18(0032)' },
  { id: 'pair.code', declaredIn: 'tools/bridge-round.mjs',
    values: ['있음', '아직 없음', '원리적으로 없음', '선언 없음'], retired: [], since: '2026-08-18(0034)' },
  { id: 'STATES(회차 상태)', declaredIn: 'tools/bridge-round.mjs',
    values: ['열림', '닫힘', '폐기'], retired: [], since: '2026-08-18(0034)' },
  { id: 'release 출처', declaredIn: 'tools/release-gate.mjs',
    values: ['토큰', 'Kenny 지목'], retired: [], since: '2026-08-19(0046)' },
  { id: 'untilKind', declaredIn: 'tools/comp-coverage-matrix.mjs',
    values: ['사건', '날짜'], retired: [], since: '2026-08-19(0040)' },
  { id: '뿌리 root', declaredIn: 'tools/comp-coverage-matrix.mjs',
    values: ['사실낭독-민감속성', 'L7-제목층-비유', '모션-값-불일치', '지목-긍정프레임'],
    retired: ['제3자-지목-낭독'], since: '2026-08-19(0050)' },
  { id: '값 자리 state', declaredIn: 'tools/value-slots.mjs',
    values: ['미도착', '집합밖', '이미발현', '처분됨'], retired: [], since: '2026-08-20(0052)' },
]);

const listFiles = (dir) => {
  const out = [];
  const walk = (d) => {
    if (!existsSync(d)) return;
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) { if (f !== 'node_modules') walk(p); }
      else if (/\.mjs$/.test(f)) out.push(p);
    }
  };
  walk(dir);
  return out;
};

/**
 * 대괄호 문자열 색인 — `c["구현됨"]` 형태만 본다.
 * ★**두 번 좁혔다**(첫 판이 오탐 3건을 냈다 · 실측):
 *   ① `retired: ['구현됨']` 같은 **한 원소 배열 리터럴**이 색인과 글자가 같다 →
 *      **앞 글자가 식별자/`)`/`]`** 일 때만 색인으로 본다(배열 리터럴은 `=`·`(`·`,`·`:` 뒤에 온다).
 *   ② 문자열 **안에 인용된** 색인(`'c["구현됨"]'` — `value-slots` 가 결함을 인용한 자리) →
 *      **닫는 `]` 바로 뒤가 따옴표면** 인용으로 본다.
 * ⚠️ 이 둘은 **형태로 가른 것**이라 완전하지 않다 — 파서가 아니라 정규식이다(규율: 문자열을 구조로 해석하는 코드).
 */
export function bracketKeys(src) {
  const out = [];
  const re = /\[\s*(["'])((?:(?!\1)[^\\\r\n])*)\1\s*\]/g;
  let m;
  while ((m = re.exec(src))) {
    const before = src.slice(0, m.index).replace(/\s+$/, '').slice(-1);
    const after = src[m.index + m[0].length] || '';
    if (!/[A-Za-z0-9_$)\]]/.test(before)) continue;   // ① 배열 리터럴
    if (after === '"' || after === "'" || after === '`') continue;   // ② 문자열/코드스팬 안의 인용
    out.push(m[2]);
  }
  return out;
}

/** 값 어휘를 **따옴표 리터럴**로 쓰는 자리 — 대괄호 색인이 아닌 소비 경로(`b.source === '토큰'` 등). */
export function valueMentions(src, values) {
  // ★따옴표 형태를 가리지 않는다 — 템플릿 리터럴 안(`출처: 토큰 ${n}`)이 실제 소비 경로인 자리가 있다.
  //   넓어 보이지만 **수입 게이트를 이미 통과한 파일**만 들어오므로 우연 일치가 아니다.
  return values.filter((v) => src.includes(v));
}

/**
 * ★**등재부 목록** — 축을 **인용**할 뿐 **소비**하지 않는 파일. 읽는 쪽에서 뺀다.
 *   ⚠️ 늘어나면 「읽는 쪽 0」이 그만큼 쉬워진다 — **개수를 출력에 찍어** 조용히 늘지 않게 한다.
 */
export const REGISTRY_FILES = Object.freeze([
  'tools/axis-readers.mjs',      // 이 파일 자신(축 선언부)
  'tools/absence-claims.mjs',    // 「없다」 단정 자리 등재(2026-08-22 · 지시 0078 조건 3)
]);

export function audit(cap = AXIS_CAP) {
  const files = READER_GLOBS.flatMap((g) => listFiles(join(ROOT, g)));
  const perFile = files.map((p) => {
    const src = readFileSync(p, 'utf8');
    return { path: relative(ROOT, p).split(String.fromCharCode(92)).join('/'), keys: bracketKeys(src), src };
  })
    // ★**등재부는 읽는 쪽이 아니다** — 축을 **이름으로 부르는** 파일이지 **값을 쓰는** 파일이 아니다.
    //   안 빼면 자기 `retired` 목록을 낡은 읽기로 센다.
    // ⚠️★2026-08-22 실측: `absence-claims.mjs`(신규 등재부)를 넣자 **`값 자리 state` 의 고아 판정이
    //   조용히 뒤집혔다**(고아 3 → 2). 그 파일은 `value-slots.mjs` 와 `미도착` 을 **인용**했을 뿐이다.
    //   ★**등재부를 하나 늘렸을 뿐인데 다른 축의 수가 움직였다** — 네 원인 중 **측정기 변경**이다.
    //   ⇒ 목록으로 세우고 **세어서 적는다**(면제는 숨기지 않는다).
    .filter((f) => !REGISTRY_FILES.includes(f.path));
  const rows = [];
  for (const ax of AXES) {
    const readers = [], stale = [];
    for (const f of perFile) {
      if (f.path === ax.declaredIn) continue;                       // 선언한 파일은 읽는 쪽이 아니다
      // ★★**선언 모듈을 가져오는 파일만 읽는 쪽이다.** 안 걸면 `통과`·`있음` 같은 흔한 낱말이
      //   무관한 파일에서 걸려 「읽는 쪽 6」 같은 거짓 수가 나온다(첫 판 실측). 수입 없는 일치는 우연이다.
      const decl = ax.declaredIn.split('/').pop();
      if (!f.src.includes(decl)) continue;
      if (/\.test\.mjs$/.test(f.path)) continue;                    // 테스트는 읽는 쪽이 아니라 잠그는 쪽이다
      // ★읽는 경로가 둘이다 — **대괄호 색인**과 **값 어휘 리터럴**(`b.source === 토큰` 형태).
      //   앞엣것만 세면 「읽는 쪽 0」이 **장식이 아니라 측정 한계**를 뜻하게 된다(첫 판이 그랬다).
      const byKey = ax.values.some((v) => f.keys.includes(v));
      const byLit = valueMentions(f.src, ax.values).length > 0;
      if (byKey || byLit) readers.push(f.path + (byKey ? '' : '(어휘)'));
      for (const r of ax.retired) if (f.keys.includes(r)) stale.push({ file: f.path, key: r });
    }
    rows.push({ ...ax, readers, readerCount: readers.length, stale });
  }
  const staleAll = rows.flatMap((r) => r.stale.map((s) => ({ axis: r.id, ...s })));
  const orphan = rows.filter((r) => r.readerCount === 0);
  return { rows, staleAll, orphan, files: files.length, cap, atCap: rows.length >= cap, over: Math.max(0, rows.length - cap) };
}

if (isMain(import.meta.url)) {
  const a = audit();
  console.log(`축 ↔ 읽는 쪽 — 축 **${a.rows.length}개** · 스캔 ${a.files}파일`
    + ` · **낡은 읽기 ${a.staleAll.length}건** · **읽는 쪽 0인 축 ${a.orphan.length}개**`
    + `${a.atCap ? ` · ⚠️상한 ${a.cap} 을 넘겼다(초과 ${a.over}) — **자르지 않고 다 찍는다**(0052 조건 4ⓒ)` : ''}`);
  for (const r of a.rows) {
    const mark = r.stale.length ? '⛔' : r.readerCount ? '✔' : '◇';
    console.log(`    ${mark} ${r.id.padEnd(16)} 값 ${r.values.length} · 폐기 ${r.retired.length} · 읽는 쪽 ${r.readerCount}`
      + `${r.readerCount ? `(${r.readers.join(', ')})` : ' — ★**선언 파일 밖에서 아무도 안 읽는다**'}`);
    for (const s of r.stale) console.log(`        ⛔ 낡은 읽기 — ${s.file} 이 폐기된 키 \`${s.key}\` 를 읽는다`);
  }
  console.log('  ★**「선언 파일 밖에서 안 읽는다」는 「장식」과 다르다** — 자기 CLI 가 찍으면 소비는 된다.'
    + ' 다만 **상비 요약(qa-gate)에 안 올라온다**는 뜻이고, 그러면 매 회차 눈에 안 띈다.');
  console.log('  ★**폐기된 키(`retired`)는 손으로 적는다** — 축을 가를 때 여기 적는 것이 이 검사의 입력이다. 안 적으면 못 잡는다.');
  console.log('  ⚠️ 대괄호 문자열 색인만 본다 — `c.키`·구조분해·변수 색인은 **원리적으로 못 본다**.');
  process.exit(a.staleAll.length ? 1 : 0);
}
