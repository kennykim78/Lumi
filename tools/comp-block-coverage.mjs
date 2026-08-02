/**
 * 컴프 블록 소유 커버리지 (2026-08-01 신설).
 *
 * 매니페스트(`comp-block-manifest.mjs`)가 선언한 소유를 **실제 소스와 대조**한다.
 *
 * 재는 것 — 컴프 아트보드의 한글 텍스트를 블록별로 나눠, 각 블록이
 *   · 선언대로 그려지는가(bind 는 바인드 모듈에, app 은 app.js 에)
 *   · pending 은 정말 아직 아무 데도 없는가(있으면 편입이 끝난 것 → 상태 갱신 필요)
 *   · **미분류** 블록이 있는가 ← 이게 진짜 갖고 싶은 신호다.
 *     지금까지는 bind 도 app 도 pending 도 아닌 블록이 있어도 보이지 않았다.
 *
 *   node tools/comp-block-coverage.mjs
 */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { extractArtboard } from './comp-mirror-diff.mjs';
import { BLOCKS, appliesTo } from './comp-block-manifest.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const LIVE = join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html');

/** 매니페스트가 다루는 (아트보드 → 미러) — comp-mirror-diff 의 PAIRS 와 별개로 여기서 선언. */
export const ART_MIRROR = {
  // 매핑표(lumi-comp-mirror-map.md) 기준. 규약 밖 8개(4a·2a·7a·7e·7d·3d·1e·4b)는
  // bind 소스 경로가 `<x>.static.js → <x>.js` 를 안 따르고 증거도 갈려 **별도 결정 대기**.
  '6h': 'web/screens/report-archive.static.js',
  '6g': 'web/screens/report-preview.static.js',
  '6c': 'web/screens/room-solo.static.js',
  '6d': 'web/screens/room-unlock.static.js',
  '6b': 'web/screens/room-waiting.static.js',
  '3b': 'web/screens/work.static.js',
  '7b': 'web/screens/people-empty.static.js',
  '6e': 'web/screens/join-pair.static.js',
  '4c': 'web/screens/people-list.static.js',
  '5c': 'web/screens/history-detail.static.js',
  '5b': 'web/screens/join-waiting.static.js',
  '7c': 'web/screens/daily-people-empty.static.js',
  '4e': 'web/screens/settings.static.js',
  '5a': 'web/screens/join-form.static.js',
  '6f': 'web/screens/curious-result.static.js',
  '8d': 'web/screens/dating-entry.static.js',
  '3a': 'web/screens/friend.static.js',
  '4d': 'web/screens/people-detail.static.js',
  '8b': 'web/screens/today-entry.static.js',
  '8a': 'web/screens/room-create.static.js',
  '8e': 'web/screens/work-entry.static.js',
  '3c': 'web/screens/dating.static.js',
  '8c': 'web/screens/friend-entry.static.js',
  '1d': 'web/screens/today.static.js',
};

/** 컴프 아트보드에서 (텍스트, 위치) 목록. */
function textTokens(html) {
  const out = [];
  const RE = />([^<>]*[가-힣][^<>]*)</g;
  let m;
  while ((m = RE.exec(html))) {
    const t = m[1].trim();
    if (t) out.push({ t, at: m.index });
  }
  return out;
}

/**
 * ★ 소스에서 한글 리터럴을 찾으면 안 된다 — 제품은 불변 #2 로 **전부 `t()` 키**를 쓴다.
 *   리터럴로 재면 멀쩡히 렌더되는 블록이 전부 "선언인데 없다"로 잡힌다(첫 구현에서 11 FAIL).
 *   → 컴프 문구 → i18n/content 값 역인덱스 → 키 → 소스가 그 키를 호출하는지.
 */
function buildKeyIndex() {
  const idx = new Map();  // 값 → 키 목록
  const walk = (obj, path) => {
    for (const [k, v] of Object.entries(obj || {})) {
      const p = path ? `${path}.${k}` : k;
      if (typeof v === 'string') { if (!idx.has(v)) idx.set(v, []); idx.get(v).push(p); }
      else if (v && typeof v === 'object') walk(v, p);
    }
  };
  walk(JSON.parse(readFileSync(join(ROOT, 'i18n', 'ko.json'), 'utf8')), '');
  return idx;
}
const KEY_INDEX = buildKeyIndex();
/** i18n 에 실재하는 값 목록 — 앵커 선정 규칙(강제)의 기준. */
const I18N_VALUES = [...KEY_INDEX.keys()];

const allKeysStartingValue = (a) => { const out = []; for (const [v, ks] of KEY_INDEX) if (v === a) out.push(...ks); return out; };

/** 컴프 문구가 이 소스에서 렌더되는가 — 리터럴 · t() 키 · 근사 일치(접두) 순으로. */
export function renders(src, anchor) {
  if (src.includes(anchor)) return true;
  const keys = KEY_INDEX.get(anchor) || [];
  for (const k of keys) if (new RegExp(`t\\(\\s*['"\`]${k.replace(/\./g, '\\.')}['"\`]`).test(src)) return true;
  // 컴프는 목업 값이라 i18n 과 완전 일치하지 않을 수 있다 → 값이 anchor 로 시작하는 키도 본다.
  for (const [v, ks] of KEY_INDEX) {
    if (!v.startsWith(anchor) && !anchor.startsWith(v)) continue;
    for (const k of ks) if (new RegExp(`t\\(\\s*['"\`]${k.replace(/\./g, '\\.')}['"\`]`).test(src)) return true;
  }
  // ★ 동적 키 — `t('signal.dateTemp.level.' + level)` 처럼 조립되는 호출은 **정적으로 매칭 불가**다.
  //   `따뜻함`(signal.dateTemp.level.warm)이 "아무도 안 그린다"로 잡혔던 원인이 이것이다.
  //   → 마지막 세그먼트를 뗀 **접두 네임스페이스**로 열린 호출을 찾는다.
  for (const k of [...(KEY_INDEX.get(anchor) || []), ...allKeysStartingValue(anchor)]) {
    const prefix = k.slice(0, k.lastIndexOf('.') + 1);
    if (!prefix) continue;
    if (new RegExp(`t\\(\\s*['"\`]${prefix.replace(/\./g, '\\.')}['"\`]?\\s*\\+`).test(src)) return true;
    // ★ 키를 **변수로 조립**하는 경우 — `t(` 안에 키가 아예 없다. 실제로 두 형태를 봤다:
    //     const ax = 'signal.dateChemi.axis';  …  t(`${ax}.talk`)
    //     SITUATION_HEAD = { date: { tagKey: 'couple.titleDate' } }  …  t(head.tagKey)
    //   이걸 못 보면 같은 5축 라벨이 `대화`만 bind, 나머지는 app 으로 **갈려서** 제안된다(실측).
    //   → 키 전체 또는 **2세그먼트 이상** 접두가 소스에 문자열로 있으면 렌더로 본다.
    //     (1세그먼트는 `couple` 처럼 너무 흔해 오탐이 난다.)
    if (src.includes(`'${k}'`) || src.includes(`"${k}"`)) return true;
    const ns = prefix.replace(/\.$/, '');
    if (ns.split('.').length >= 2 && (src.includes(`'${ns}'`) || src.includes(`"${ns}"`))) return true;
  }
  return false;
}
const has = (src, t) => renders(src, t);

/** owner 별 렌더 소스. bind 는 엔트리의 `src` 가 있으면 그걸 쓰고, 없으면 규약을 쓴다. */
function sourcesFor(entry, mirrorPath) {
  if (entry.owner === 'app') return ['web/app.js'];
  if (entry.owner === 'pending') return [];
  return [entry.src || mirrorPath.replace('.static.js', '.js')];
}

export function coverage(live) {
  const rows = [];
  for (const [art, mirrorPath] of Object.entries(ART_MIRROR)) {
    const declared = BLOCKS.filter((b) => appliesTo(b, art));
    // ★ SOURCE-MISSING 은 **앵커 유무와 무관**하게 먼저 판정한다.
    //   web/screens/connection-banner.js 가 없는데 도구가 터지지 않고 0 매치로 조용히 넘어갔다.
    //   그때는 앵커가 있어서 11 FAIL 로 드러났지만, **앵커가 0개인 화면이었다면 조용히 통과**한다.
    //   "모르면 터진다" 규율의 적용점이다.
    // (1) 앵커 0개 화면을 먼저 막는다. 이게 있어야 "앵커 유무와 무관"이 자동으로 성립한다 —
    //     앵커가 없으면 어떤 축도 판정할 게 없어 무조건 조용히 통과한다.
    if (!declared.length) {
      rows.push({ art, anchor: mirrorPath, owner: '-', verdict: 'NO-ANCHOR' });
      continue;
    }
    // (2) bind 소스 실재 — **선언된 경로마다** 본다.
    //     7d 는 화면 전체가 app 소유(표시 전용 컴포넌트)라 bind 소스가 없는 게 **정상**이다.
    //     그래서 "규약 경로가 없다"가 아니라 "**bind 앵커가 있는데** 그 소스가 없다"로 판정한다.
    for (const p of new Set(declared.filter((b) => b.owner === 'bind')
      .map((b) => b.src || mirrorPath.replace('.static.js', '.js')))) {
      if (!existsSync(join(ROOT, p))) rows.push({ art, anchor: p, owner: 'bind', verdict: 'SOURCE-MISSING' });
    }

    const html = extractArtboard(live, art);
    const toks = textTokens(html);
    const anchors = declared.map((b) => {
      const i = html.indexOf(`>${b.anchor}`) >= 0 ? html.indexOf(`>${b.anchor}`) : html.indexOf(b.anchor);
      return { ...b, at: i };
    });
    for (const a of anchors) {
      // ★ 앵커도 썩는다 — SOURCE 라인 범위와 같은 실패다.
      //   앵커는 컴프 텍스트이고 컴프 텍스트는 재임포트마다 바뀐다(그것도 **우리가** 바꾼다 —
      //   RC3·RC4·RC5·RC6 이 전부 카피 교정 요청이다). 앵커가 사라지면 그 블록 토큰이
      //   조용히 앞 블록에 흡수되므로, **미분류와 별개 축**으로 즉시 터뜨린다.
      if (a.at < 0) rows.push({ art, anchor: a.anchor, owner: a.owner, verdict: 'ANCHOR-STALE' });
      // 앵커는 **i18n 에 실재하는 문자열**에서 고른다(목업 값 금지의 일반형).
      //   컴프 목업만 있는 문구를 앵커로 삼으면 카피가 바뀔 때마다 썩는다. 현재 24/24 만족이라
      //   문서 권고가 아니라 강제로 둔다.
      else if (!I18N_VALUES.some((v) => v === a.anchor || v.includes(a.anchor))) {
        rows.push({ art, anchor: a.anchor, owner: a.owner, verdict: 'ANCHOR-NOT-IN-I18N' });
      }
    }
    const found = anchors.filter((a) => a.at >= 0).sort((x, y) => x.at - y.at);
    const byText = new Map(found.map((a) => [a.anchor, a]));
    /**
     * ★ owner 는 **앵커 단위**다 — 텍스트가 명시 앵커면 그 owner 가 이기고, 아니면 직전 앵커를 따른다.
     *   `4c "전체" 3/12 · 미렌더 친구·연인·회사` 는 리스트 **항목 라벨을 app.js 가 넘기는데**
     *   블록 owner(bind)로 뭉뚱그려져 난 것이다. 앵커를 하나 더 두면 풀린다 —
     *   복합 owner 나 labelOwner 같은 특수 필드가 아니라.
     */
    const ownerOf = (text, at) => {
      if (byText.has(text)) return byText.get(text);
      let o = null;
      for (const a of found) if (a.at <= at) o = a;
      return o;
    };
    // ★ 텍스트 기준 **중복 제거** — 앵커는 문서 내 유일할 필요가 없다(반복 항목).
    const distinct = new Map();
    for (const tk of toks) if (!distinct.has(tk.t)) distinct.set(tk.t, tk.at);
    for (const [text, at] of distinct) {
      if (!ownerOf(text, at)) rows.push({ art, anchor: '(앵커 앞)', owner: '미분류', verdict: 'UNCLASSIFIED', sample: text });
    }
    for (const a of found) {
      const srcs = sourcesFor(a, mirrorPath);
      const bodies = srcs.filter((p) => existsSync(join(ROOT, p))).map((p) => readFileSync(join(ROOT, p), 'utf8'));
      const rendered = bodies.some((b) => has(b, a.anchor));
      let verdict = 'OK';
      if (a.owner === 'pending' && bodies.length === 0) {
        // pending 은 bind·app 어디에도 없어야 한다.
        const all = ['web/app.js', mirrorPath.replace('.static.js', '.js')]
          .filter((p) => existsSync(join(ROOT, p))).map((p) => readFileSync(join(ROOT, p), 'utf8'));
        if (all.some((b) => has(b, a.anchor))) verdict = 'PENDING-BUT-SHIPPED';
      } else if (!rendered) verdict = 'DECLARED-NOT-RENDERED';
      rows.push({ art, anchor: a.anchor, owner: a.owner, verdict });

      // ★ 블록 내부 100% 규칙 — 앵커만 보면 **중간 앵커 누락**을 못 잡는다.
      //   앵커를 지워도 토큰이 앞 블록에 흡수돼 미분류 0 으로 통과했다(뮤테이션으로 발견).
      //   대상은 **i18n 에 실재하는 라벨만**이다. 전체 토큰으로 재면 목업 값(민수·86·남/여)이
      //   섞여 분수가 25~100% 로 흩어지고 **임계값이 존재하지 않는다**(실측 후 기각).
      //   라벨로 좁히면 24블록 중 20이 100% 로 갈렸고, 남은 4건은 전부 원인이 규명됐다 →
      //   "non-pending 블록은 100%" 를 규칙으로 세울 수 있다.
      if (a.owner === 'pending' || verdict !== 'OK') continue;
      const end = found[found.indexOf(a) + 1] ? found[found.indexOf(a) + 1].at : Infinity;
      // 이 블록에 **귀속된** 라벨만(명시 앵커로 다른 owner 에 넘어간 것은 제외) · 텍스트 중복 제거.
      const labels = [...distinct].filter(([t, at]) => at >= a.at && at < end && KEY_INDEX.has(t))
        .filter(([t, at]) => ownerOf(t, at) === a).map(([t]) => ({ t }));
      const missed = labels.filter((x) => !bodies.some((b) => has(b, x.t)));
      if (missed.length) {
        rows.push({
          art, anchor: a.anchor, owner: a.owner, verdict: 'BLOCK-PARTIAL',
          sample: `${labels.length - missed.length}/${labels.length} · 미렌더 ${missed.slice(0, 3).map((x) => `"${x.t}"`).join(' ')}`,
        });
      }
    }
  }
  return rows;
}

/**
 * 등급 분리 — **통과 조건은 "미분류 0"**이다.
 *   FAIL  미분류 · 앵커 소실 · 선언과 소스 불일치 → 매니페스트나 코드가 틀렸다(우리가 고칠 것)
 *   WARN  pending 인데 이미 구현됨 → **컴프 라벨이 낡은 것**이라 우리 쪽에서 못 닫는다.
 *         RC 로 라벨 제거를 요청해야 하고, 그때까지 게이트를 영구히 빨갛게 두면 안 된다.
 *         대신 개수를 항상 찍어 잊히지 않게 한다(= 편입 대기열의 반대 방향 불일치).
 */
export function summarize(rows) {
  // 앵커소실은 **미분류와 별개 카운터**다 — 두 수치가 섞이면 원인이 안 갈린다.
  const c = { bind: 0, app: 0, pending: 0, 미분류: 0, 앵커소실: 0, 앵커총수: 0 };
  const fails = [], warns = [];
  for (const r of rows) {
    if (r.verdict === 'UNCLASSIFIED') { c['미분류'] += 1; fails.push(`${r.art} 미분류 텍스트: "${r.sample}"`); continue; }
    // BLOCK-PARTIAL 은 앵커 행이 아니라 **추가 소견**이라 앵커 카운트에 넣지 않는다(이중 계수 방지).
    if (r.verdict !== 'BLOCK-PARTIAL') { c['앵커총수'] += 1; if (r.owner in c) c[r.owner] += 1; }
    if (r.verdict === 'ANCHOR-STALE') {
      c['앵커소실'] += 1;
      fails.push(`${r.art} 앵커 소실: "${r.anchor}" — 컴프가 바뀌었다(라인 범위와 같은 부류)`);
    }
    if (r.verdict === 'ANCHOR-NOT-IN-I18N') fails.push(`${r.art} 앵커 "${r.anchor}" — i18n 에 없다(컴프 목업만 있는 문구는 앵커 금지)`);
    if (r.verdict === 'NO-ANCHOR') fails.push(`${r.art} 앵커 0개(${r.anchor}) — 판정할 게 없어 조용히 통과한다`);
    if (r.verdict === 'SOURCE-MISSING') fails.push(`${r.art} bind 소스 부재: ${r.anchor} — 규약 경로가 없으면 src 로 명시하거나 owner 를 고쳐라`);
    if (r.verdict === 'DECLARED-NOT-RENDERED') fails.push(`${r.art} "${r.anchor}" — ${r.owner} 선언인데 그 소스에 없다`);
    if (r.verdict === 'BLOCK-PARTIAL') fails.push(`${r.art} "${r.anchor}" 블록 미완 — ${r.sample}`);
    if (r.verdict === 'PENDING-BUT-SHIPPED') warns.push(`${r.art} "${r.anchor}" — pending 인데 이미 구현됨 → 컴프 라벨 제거 RC 대상`);
  }
  return { counts: c, fails, warns };
}

/**
 * `--suggest <아트보드…>` — 앵커 **후보**를 뽑는다(생성물은 이 목록뿐 · 매니페스트는 손이 쓴다).
 *
 * 250개를 손으로 고르는 건 사람이 할 일이 아니지만, `owner` 판단은 사람 몫이다. 그래서 갈랐다.
 * 후보 = 컴프 텍스트 ∩ i18n 실재 값 → **ANCHOR-NOT-IN-I18N 부류가 집필 시점에 원천 차단**된다
 * (게이트에서 잡는 것보다 싸다).
 *
 * 출현 횟수를 같이 찍는다 — **2회 이상이면 리스트 렌더이거나 앵커로 부적합**하다.
 */
export function suggest(live, art) {
  const html = extractArtboard(live, art);
  const toks = textTokens(html);
  const seen = new Map();
  for (const tk of toks) {
    if (!KEY_INDEX.has(tk.t)) continue;
    const e = seen.get(tk.t) || { n: 0, at: tk.at, keys: KEY_INDEX.get(tk.t) };
    e.n += 1;
    seen.set(tk.t, e);
  }
  return [...seen].map(([t, e]) => ({ text: t, count: e.n, at: e.at, keys: e.keys }))
    .sort((a, b) => a.at - b.at);
}

if (process.argv[2] === '--suggest') {
  const live = readFileSync(LIVE, 'utf8');
  for (const art of process.argv.slice(3)) {
    console.log(`\n══ ${art} — 앵커 후보(컴프 텍스트 ∩ i18n)`);
    for (const s of suggest(live, art)) {
      const flag = s.count > 1 ? `  ← ${s.count}회(리스트 렌더? 앵커 부적합)` : '';
      console.log(`  { art: '${art}', anchor: '${s.text}', owner: '?' },  // ${s.keys[0]}${flag}`);
    }
  }
  process.exit(0);
}

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const live = readFileSync(LIVE, 'utf8');
  const rows = coverage(live);
  const { counts, fails, warns } = summarize(rows);
  for (const r of rows.filter((x) => x.verdict !== 'OK' && x.verdict !== 'UNCLASSIFIED')) {
    console.log(`  ${r.verdict.padEnd(22)} ${r.art} · ${r.anchor} (${r.owner})`);
  }
  console.log(`\n앵커 ${counts['앵커총수']} · bind ${counts.bind} / app ${counts.app} / pending ${counts.pending}`
    + ` / 미분류 ${counts['미분류']} / 앵커소실 ${counts['앵커소실']}`);
  for (const f of fails.slice(0, 12)) console.log(`  FAIL ${f}`);
  for (const w of warns.slice(0, 12)) console.log(`  WARN ${w}`);
  console.log(fails.length ? `\n${fails.length} FAIL · ${warns.length} WARN` : `\n통과 — 미분류 0 · ${warns.length} WARN`);
  process.exit(fails.length ? 1 : 0);
}
