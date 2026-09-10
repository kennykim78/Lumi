/**
 * 0218 조건 1-c — **16장 §2 모음을 원본(각 장)과 역방향으로 검산한다**(⛔16장 무접촉 · 값만).
 *
 * ★왜 역방향인가 — §2 는 **감독이 모음으로 적은 것**이고 정본은 각 장이다. 모음만 읽으면
 *   「모음에 있는데 원본에 없다」도 「원본에 있는데 모음에 없다」도 **원리적으로 안 보인다**
 *   (이 저장소가 세 번 만난 그 형태 — `comp-coverage-matrix` 미러→아트보드 한 방향).
 *
 * ★갈래 셋(발주 1-c):
 *   ⓐ 모음에 있는데 원본에 없다(**감독 결함**) · ⓑ 원본에 있는데 모음에 없다(**빠뜨림**) ·
 *   ⓒ 출처가 장이 아니다(`5-c` 헌법 · `Kenny` 결정) — ★**어긋남이 아니다**(먼저 빼고 센다).
 *
 * ⚠️★**잣대가 문자열을 구조로 해석한다**(`CLAUDE.md` 규율) — 그래서:
 *   · 정규화 목록을 **적어 둔다**(굵게·물결·백틱·괄호주석·공백·기호 제거).
 *   · 판정은 **부분 문자열이 아니라 LCS 비율**이다(감독이 바꿔 적은 자리 — 「점수 하나 요약」 ↔
 *     「점수 하나**로** 요약」 — 가 부분 문자열로는 **없음**이 된다. `0217` 규율: 글자로 걸지 마라).
 *   · **문턱 셋으로** 낸다: 같다(≥.80) · 비슷(≥.55, **사람이 본다** — 어긋남 아님) · 없다(<.55).
 *   · **뮤테이션으로 문다**(`0218-crosscheck.test.mjs` X2 — 지어낸 항목은 「없다」로 떨어져야 한다).
 *
 * ⚠️안 보는 것: 그 항목을 **정말 안 만들어도 되는지**(감독·헌법 자리) · 여는 조건이 옳은지 ·
 *   갈래(①~⑤) 배정이 맞는지 · 16장 밖 문서.
 *
 * 실행: node tools/measure/0218-notbuild-crosscheck.mjs [--out=_workspace/0218]
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const SPEC = join(ROOT, '.Lumi_doc', 'spec-v2');
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

/** 장이 아닌 출처 — ⓒ. **어긋남이 아니다**(발주 1-c ★). */
export const NOT_A_CHAPTER = Object.freeze(['5-c', 'Kenny']);

/**
 * ★★**장 칸에서 장 번호를 뽑는다 — 칸을 통째로 쓰지 않는다**(2026-09-10 · `0220` 조건 3-b).
 *
 * ⚠️★**실물**: `0220` 도착본이 10장 줄을 `| ★10 |` 로 적었다. 첫 판은 칸을 **그대로** 장 이름으로 써서
 *   `ORIGIN_HEADINGS['★10']` 을 찾다 **터졌다**. 「문자열을 구조로 해석하는 코드」의 또 한 얼굴이다 —
 *   ⛔장 번호는 **꾸밈이 붙을 수 있는 칸 안의 한 조각**이지 칸 자체가 아니다.
 *
 * ⛔장이 아닌 줄(`5-c`·`Kenny`)은 **그대로 돌려준다**(숫자가 없으면 손대지 않는다) —
 *   그래야 `NOT_A_CHAPTER` 가 계속 문다.
 * ⛔숫자가 둘 이상이면 **던진다**(어느 것인지 추측하지 않는다).
 */
export function chapterOf(cell) {
  const raw = String(cell).trim();
  /* 꾸밈만 벗긴다 — ★ · 굵게 · 백틱 · 공백. ⛔그 뒤에 **오직 1~2자리 수만** 남아야 장이다.
   *   (`5-c` 는 수가 들었지만 장이 아니다 — 숫자를 긁어 오면 `05` 로 둔갑한다.) */
  const bare = raw.replace(/[★*`\s]/g, '');
  return /^\d{1,2}$/.test(bare) ? bare.padStart(2, '0') : raw;
}

/** 각 장의 「안 만드는 것 / 금지」 절 제목(정본). ⛔못 찾으면 **터진다**(폴백 0). */
export const ORIGIN_HEADINGS = Object.freeze({
  '02': '## 5. 안 만드는 것',
  '03': '## 5. 안 만드는 것',
  '04': '## 6. 안 만드는 것',
  '05': '## 9. 안 만드는 것',
  '06': '## 4. 안 만드는 것',
  '07': '## 5. 안 만드는 것',
  '08': '## 9. 안 만드는 것',
  '09': '## 5. 금지',
  10: '## 6. 금지',
  11: '## 6. 미지 · 안 만드는 것',
  12: '## 8. 안 만드는 것',
  14: '## 6. 안 만드는 것',
  15: '## 4. 안 만드는 것',
});

/** ★정규화 목록 — **적어 두고 센다**(무엇을 지웠는지 모르면 비교가 아니다). */
export const NORMALIZE = Object.freeze([
  ['괄호 주석', /\([^)]*\)/g],
  ['굵게·물결·백틱', /[*~`]/g],
  ['기호', /[⛔★⚠️✅❌「」『』·,.…:;!?"'“”‘’\-—–\/]/g],
  ['공백', /\s+/g],
]);

export const norm = (s) => NORMALIZE.reduce((acc, [, re]) => acc.replace(re, ''), String(s || ''));

/** 최장 공통 부분수열 **길이**. */
export function lcsLen(a, b) {
  const x = norm(a);
  const y = norm(b);
  if (!x || !y) return 0;
  let prev = new Array(y.length + 1).fill(0);
  for (let i = 1; i <= x.length; i += 1) {
    const cur = new Array(y.length + 1).fill(0);
    for (let j = 1; j <= y.length; j += 1) {
      cur[j] = x[i - 1] === y[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    }
    prev = cur;
  }
  return prev[y.length];
}

/** 짧은 쪽 기준 비율(부분 문자열보다 관대하고 토큰보다 엄격하다). */
export function lcsRatio(a, b) {
  const n = Math.min(norm(a).length, norm(b).length);
  return n ? lcsLen(a, b) / n : 0;
}

export const SAME = 0.80;
export const CLOSE = 0.55;
/**
 * ★**짧은 쪽이 짧으면 비율은 부푼다** — 「트레이스 전송」(6자)은 「`actionState` 를 **트레이스**에 넣는 것」과
 * 짧은 쪽 기준 .6 이 나오지만 **같은 항목이 아니다**(첫 판 실측: 그렇게 두 줄이 「다른 장에 있다」로 잘못 붙었다).
 * ⇒ **긴 쪽도 덮는지** 같이 본다(`덮음 = LCS / 긴 쪽`). 긴 쪽을 조금밖에 못 덮으면 조각이지 항목이 아니다.
 * ⚠️첫 수리는 **절대 길이 6** 이었는데, 그러면 「스냅샷 **무조건** 승인」↔「스냅샷 **자동** 승인」(겹침 5)이
 *   빠뜨림으로 떨어졌다 — 길이는 짧은 항목을 벌한다. **덮음 비율**이 맞다.
 */
export const MIN_COVER = 0.45;
export const coverage = (a, b) => {
  const n = Math.max(norm(a).length, norm(b).length);
  return n ? lcsLen(a, b) / n : 0;
};
export const near = (a, b, floor = CLOSE) => lcsRatio(a, b) >= floor && coverage(a, b) >= MIN_COVER;

const specFile = (ch) => {
  const f = readdirSync(SPEC).find((n) => n.startsWith(`${ch}-`) && n.endsWith('.md'));
  if (!f) throw new Error(`0218-crosscheck: ${ch}장 파일이 없다`);
  return join(SPEC, f);
};

/** 절 본문 — 제목 **줄** 다음부터 다음 `## ` 직전까지. ⛔못 찾으면 터진다. */
export function sectionOf(ch) {
  const head = ORIGIN_HEADINGS[ch];
  if (!head) throw new Error(`0218-crosscheck: ${ch}장의 절 제목이 등재 안 됐다`);
  const md = readFileSync(specFile(ch), 'utf8');
  const i = md.indexOf(head);
  if (i < 0) throw new Error(`0218-crosscheck: ${ch}장에서 「${head}」 를 못 찾았다 — 절 제목이 바뀌었다`);
  /* ⚠️제목 **문자열** 뒤로 자르면 `(2026-09-05 · \`0184\` 개정)` 같은 꼬리가 본문에 남아 항목으로 세어진다
   *   (첫 판 실측 — 02장에서 `(2026-09-05` 가 항목이 됐다). ⇒ 제목 **줄** 끝에서 자른다. */
  const eol = md.indexOf('\n', i);
  return md.slice(eol + 1).split('\n## ')[0];
}

/**
 * ★**항목이 사는 자리는 「제목 바로 뒤 첫 덩어리」다** — 13장 전수로 확인한 모양이다
 * (03·04·05·06·07·08·09·10·11·12·14·15 전부 그렇고, **02 만 예외**라 아래 한 줄로 따로 받는다).
 * ⛔절 전체를 훑으면 설명 산문·표·측정 문장이 항목이 된다(첫 판 실측: ⓑ 44 중 대부분이 그것이었다).
 *
 * 제외(★세고 적는다): 빈 줄 · 표 · 인용 · 제목 · **`~~취소선~~` 줄**(= 「만들었다」로 뒤집힌 것) ·
 * 정규화 길이 3 미만 조각.
 */
export function itemsOf(body) {
  const lines = body.split('\n');
  const block = [];
  let dropped = 0;
  for (const raw of lines) {
    const l = raw.trim();
    if (!l) { if (block.length) break; continue; }        // 첫 덩어리까지만
    block.push(l);
  }
  /* 02장 예외 — 「여전히 안 만드는 것」은 첫 덩어리 뒤에 있다.
   * ⚠️그 문단은 **여러 줄로 접혀 있다**(첫 판은 첫 줄만 받아 `1900 이전 / 2050 초과` 를 통째로 놓쳤다)
   *   ⇒ 그 줄부터 **빈 줄까지** 받는다. */
  const start = lines.findIndex((l) => /여전히 안 만드는 것/.test(l));
  if (start >= 0) {
    for (let i = start; i < lines.length; i += 1) {
      const l = lines[i].trim();
      if (!l) break;
      if (!block.includes(l)) block.push(l);
    }
  }
  const kept = [];
  for (const l0 of block) {
    if (l0.startsWith('|') || l0.startsWith('>') || l0.startsWith('#') || /~~/.test(l0)) { dropped += 1; continue; }
    const l = l0.replace(/^[-*]\s+/, '').replace(/\*\*여전히 안 만드는 것\*\*\s*[:：]?/, '');
    for (const piece of splitTop(l)) {
      const s = piece.trim();
      if (norm(s).length >= 3) kept.push(s);
      else if (s) dropped += 1;
    }
  }
  dropped += lines.filter((x) => x.trim()).length - block.length;
  return { items: kept, dropped };
}

/**
 * `·` 로 쪼개되 **괄호 안에서는 안 쪼갠다**.
 * ⚠️첫 판은 그냥 `split('·')` 이라 `서머타임(한국 1948~1960·1987~1988 — … · 표현 0)` 이
 * 세 조각으로 부서져 「표현 0)」 이 항목이 됐다. 괄호는 **깊이로** 센다.
 */
export function splitTop(s) {
  const src = String(s);
  const out = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < src.length; i += 1) {
    const c = src[i];
    if (c === '(' || c === '（' || c === '「' || c === '『') depth += 1;
    else if (c === ')' || c === '）' || c === '」' || c === '』') depth = Math.max(0, depth - 1);
    /* ★★**수와 수 사이의 가운뎃점은 항목 경계가 아니다**(2026-09-10 · `0222` 조건 2-b 실측).
     *   11장 §6 의 「07·06 이 값을 낸다」에서 그 `·` 는 **장 번호를 잇는 말**인데 자가 항목 경계로 봐서
     *   한 줄을 둘로 쪼갰다 — 앞 조각은 모음과 1.00 으로 붙고 **뒤 조각(0.67)이 「빠뜨림」으로 잡혔다.**
     *   ⇒ **거짓 ⓑ 하나**가 그렇게 났다. ⛔넓히지 않는다 — **숫자↔숫자**일 때만 안 쪼갠다. */
    if (c === '·' && depth === 0 && /\d/.test(src[i - 1] || '') && /\d/.test(src[i + 1] || '')) { cur += c; continue; }
    if (c === '·' && depth === 0) { out.push(cur); cur = ''; continue; }
    cur += c;
  }
  out.push(cur);
  return out;
}

/** 16장 §2 표 → 행들(장 · 항목 목록). */
export function collectionRows() {
  const md = readFileSync(join(SPEC, '16-not-build.md'), 'utf8');
  const i = md.indexOf('## 2. 장별 모음');
  if (i < 0) throw new Error('0218-crosscheck: 16장 §2 를 못 찾았다');
  const sec = md.slice(i).split('\n## ')[0];
  const rows = sec.split('\n').filter((l) => l.trim().startsWith('|')).slice(2)
    .map((l) => l.split('|').slice(1, -1).map((s) => s.trim()));
  return rows.map((r) => ({
    ch: chapterOf(r[0]),          // ★칸이 아니라 **장 번호**를 쓴다(`★10` → `10`)
    chCell: r[0],                 // 원문 칸도 남긴다 — 무엇을 벗겼는지 보이게

    items: splitTop(r[1]).map((s) => s.trim()).filter((s) => norm(s).length >= 3),
    kind: r[2],
    open: r[3],
  }));
}

const best = (needle, hay) => hay.reduce((b, h) => {
  const r = lcsRatio(needle, h);
  return r > b.ratio ? { ratio: r, len: lcsLen(needle, h), text: h } : b;
}, { ratio: 0, len: 0, text: null });

export function crosscheck() {
  const rows = collectionRows();
  const outside = rows.filter((r) => NOT_A_CHAPTER.includes(r.ch));
  const inside = rows.filter((r) => !NOT_A_CHAPTER.includes(r.ch));

  /* ★**모음에 있는 장만 돌면 「통째로 빠진 장」이 원리적으로 안 보인다** — 첫 판이 그랬다(10장 §6 금지가
   *   모음에 한 줄도 없는데 대조 대상에서 아예 빠졌다). ⇒ **원본 쪽 목록으로 돈다.** */
  const byCh = new Map(Object.keys(ORIGIN_HEADINGS).map((ch) => [String(ch), []]));
  for (const r of inside) {
    if (!byCh.has(r.ch)) byCh.set(r.ch, []);
    byCh.get(r.ch).push(...r.items);
  }

  const a = [];      // 모음에 있는데 원본에 없다
  const b = [];      // 원본에 있는데 모음에 없다
  const close = [];  // 비슷 — 어긋남 아님
  let originItems = 0;
  let collectionItems = 0;
  let droppedLines = 0;

  for (const [ch, items] of [...byCh.entries()].sort()) {
    const { items: origin, dropped } = itemsOf(sectionOf(ch));
    droppedLines += dropped;
    originItems += origin.length;
    collectionItems += items.length;
    for (const it of items) {
      const m = best(it, origin);
      if (m.ratio >= SAME) continue;
      if (near(it, m.text)) { close.push({ dir: '모음→원본', ch, text: it, near: m.text, ratio: m.ratio }); continue; }
      /* ★★ⓐ 를 **둘로 가른다** — 「그 장 어디에도 없다」와 「그 장에 있는데 **다른 절**에 있다」는
       *   다른 결함이다(앞은 지어낸 것 · 뒤는 출처 표기). 뭉치면 감독이 지어냈다고 읽힌다.
       * ⚠️여기서도 **부분 문자열로 걸지 않는다** — `` `health` 면 `` 은 09장에 「`money`·`health` → 면 없음」
       *   으로 있는데 부분 문자열로는 **없다**가 된다(첫 판 실측). 줄 단위 LCS 로 본다. */
      const chapterSrc = readFileSync(specFile(ch), 'utf8');
      const chapterLines = chapterSrc.split('\n').filter((l) => l.trim());
      const elsewhereHit = best(it, chapterLines);
      /* ★잣대를 **항목의 모양에 따라** 가른다(그리고 그 사실을 적는다):
       *   · 항목이 **식별자**를 품으면(`money`·`health`·`legacy/`) 그 식별자가 장 안에 있나로 본다 —
       *     짧은 식별자는 LCS 덮음으로 재면 긴 줄에 묻혀 **늘 「없다」**가 된다(실측 3/3 이 그랬다).
       *   · 아니면 줄 단위 `near`. */
      const idents = (it.match(/[A-Za-z][A-Za-z0-9_]{2,}/g) || []);
      const elsewhere = idents.length
        ? idents.every((id) => chapterSrc.includes(id))
        : near(it, elsewhereHit.text);
      a.push({ ch, text: it, near: m.text, ratio: m.ratio, elsewhere, by: idents.length ? '식별자' : '줄 LCS' });
    }
    for (const it of origin) {
      const m = best(it, items);
      if (m.ratio >= SAME) continue;
      if (near(it, m.text)) { close.push({ dir: '원본→모음', ch, text: it, near: m.text, ratio: m.ratio }); continue; }
      /* ★ⓑ 도 **둘로 가른다** — 「모음 **어디에도** 없다」(진짜 빠뜨림)와 「모음에 있는데 **다른 장** 줄에
       *   붙어 있다」(장 표기)는 다른 것이다. 실측: 09장 「면마다 다른 생성기」가 모음에는 **07 줄**에 있다. */
      const all = rows.flatMap((x) => x.items.map((t) => ({ ch: x.ch, t })));
      const cross = all.filter((x) => x.ch !== ch)
        .reduce((bst, x) => (near(it, x.t) && lcsRatio(it, x.t) > bst.ratio
          ? { ratio: lcsRatio(it, x.t), ch: x.ch, text: x.t } : bst), { ratio: 0, ch: null, text: null });
      b.push({ ch, text: it, near: m.text, ratio: m.ratio, crossCh: cross.ch, crossText: cross.text });
    }
  }

  return {
    rows, outside, chapters: [...byCh.keys()].sort(),
    a, b, close, originItems, collectionItems, droppedLines,
    outsideItems: outside.reduce((n, r) => n + r.items.length, 0),
  };
}

if (isMain(import.meta.url)) {
  const OUT = arg('out', '_workspace/0218');
  const r = crosscheck();

  const L = [];
  L.push('# 16장 §2 역검산 — 모음 ↔ 원본 (생성물 · ⛔16장 무접촉)');
  L.push('');
  L.push('> `node tools/measure/0218-notbuild-crosscheck.mjs` 가 만든 **생성물**입니다.');
  L.push('> 판정은 **부분 문자열이 아니라 LCS 비율**입니다(같다 ≥.80 · 비슷 ≥.55 · 없다 <.55).');
  L.push(`> 정규화: ${NORMALIZE.map(([n]) => n).join(' · ')} 제거. 표·인용·빈 줄 **${r.droppedLines}** 줄 제외.`);
  L.push('');
  L.push('| 갈래 | 수 |');
  L.push('|---|---|');
  L.push(`| 대조한 장 | **${r.chapters.length}** (${r.chapters.join(' · ')}) |`);
  L.push(`| 모음 항목 / 원본 항목 | **${r.collectionItems}** / **${r.originItems}** |`);
  L.push(`| ⓐ 모음에 있는데 원본에 없다(**감독 결함**) | **${r.a.length}** |`);
  L.push(`| ⓑ 원본에 있는데 모음에 없다(**빠뜨림**) | **${r.b.length}** |`);
  L.push(`| ⓒ 출처가 장이 아니다(어긋남 **아님**) | **${r.outside.length}** 행 · 항목 ${r.outsideItems} |`);
  L.push(`| 비슷 — 사람이 본다(어긋남 **아님**) | **${r.close.length}** |`);
  L.push('');
  const table = (title, rowsIn, cols) => {
    L.push(`## ${title}`);
    L.push('');
    if (!rowsIn.length) { L.push('없음.'); L.push(''); return; }
    L.push(`| ${cols.join(' | ')} |`);
    L.push(`|${cols.map(() => '---').join('|')}|`);
    for (const x of rowsIn) L.push(`| ${x.ch} | ${x.text} | ${x.near || '—'} | ${x.ratio.toFixed(2)} |`);
    L.push('');
  };
  L.push('## ⓐ 모음에 있는데 그 장의 §「안 만드는 것/금지」 절에 없다');
  L.push('');
  L.push('★**둘로 갈랐다** — 「그 장 **어디에도** 없다」(지어낸 것)와 「그 장에 있는데 **다른 절**에 있다」(출처 표기)는 다른 결함이다.');
  L.push('');
  if (!r.a.length) { L.push('없음.'); L.push(''); } else {
    L.push('| 장 | 모음 항목 | 그 장 **다른 절**에 있나 | 잣대 | 그 절에서 가장 가까운 것 | 비율 |');
    L.push('|---|---|---|---|---|---|');
    for (const x of r.a) L.push(`| ${x.ch} | ${x.text} | ${x.elsewhere ? '**있다**(출처 표기)' : '**없다**(지어낸 것)'} | ${x.by} | ${x.near || '—'} | ${x.ratio.toFixed(2)} |`);
    L.push('');
  }
  L.push('## ⓑ 원본에 있는데 그 장 줄에 없다');
  L.push('');
  L.push('★여기도 **둘로 갈랐다** — 「모음 **어디에도** 없다」(진짜 빠뜨림)와 「모음에 있는데 **다른 장 줄**에 붙어 있다」(장 표기).');
  L.push('');
  if (!r.b.length) { L.push('없음.'); L.push(''); } else {
    L.push('| 장 | 원본 항목 | 모음 다른 장 줄에 있나 | 그 장 줄에서 가장 가까운 것 | 비율 |');
    L.push('|---|---|---|---|---|');
    for (const x of r.b) {
      L.push(`| ${x.ch} | ${x.text} | ${x.crossCh ? `**\`${x.crossCh}\` 줄에 있다**(${x.crossText})` : '**없다**(빠뜨림)'} | ${x.near || '—'} | ${x.ratio.toFixed(2)} |`);
    }
    L.push('');
  }
  L.push('## ⓒ 출처가 장이 아니다 — **어긋남이 아니다**');
  L.push('');
  L.push('| 출처 | 항목 |');
  L.push('|---|---|');
  for (const x of r.outside) L.push(`| \`${x.ch}\` | ${x.items.join(' · ')} |`);
  L.push('');
  L.push('★이 둘을 어긋남으로 세면 **「감독이 넷 틀렸다」로 읽힌다** — 발주 1-c 가 미리 갈라 두라고 한 자리다.');
  L.push('');
  table('비슷 — 감독이 바꿔 적은 자리(어긋남 아님)', r.close.map((x) => ({ ...x, ch: `${x.ch} ${x.dir}` })),
    ['장·방향', '이쪽', '저쪽', '비율']);
  mkdirSync(join(ROOT, OUT), { recursive: true });
  writeFileSync(join(ROOT, OUT, 'notbuild-crosscheck.md'), `${L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${k.padEnd(34)} ${v}`);
  say('대조한 장', `${r.chapters.length} (${r.chapters.join(' ')})`);
  say('모음 / 원본 항목', `${r.collectionItems} / ${r.originItems}`);
  say('★ⓐ 절에 없다', `${r.a.length} (다른 절에 있다 ${r.a.filter((x) => x.elsewhere).length} · 어디에도 없다 ${r.a.filter((x) => !x.elsewhere).length})`);
  say('★ⓑ 그 장 줄에 없다', `${r.b.length} (다른 장 줄에 있다 ${r.b.filter((x) => x.crossCh).length} · 어디에도 없다 ${r.b.filter((x) => !x.crossCh).length})`);
  say('ⓒ 장이 아님(어긋남 아님)', `${r.outside.length} 행 · 항목 ${r.outsideItems}`);
  say('비슷(어긋남 아님)', r.close.length);
  say('산출', `${OUT}/notbuild-crosscheck.md`);
}
