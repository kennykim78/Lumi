/**
 * 컴프 ↔ 제품 **계산된 스타일(computed style)** 대조 — 표본 실험용 (2026-08-04 신설).
 *
 * 왜: 선언 축(`comp-mirror-diff --bind`)은 마크업이 컴프와 같은 형태일 때만 성립하는 **대리 지표**다.
 *   유틸리티 클래스·공용 컴포넌트·보간을 쓰면 같은 화면이어도 선언이 안 맞는다(실측: 공용 컴포넌트
 *   4파일이 잔여 836 의 49.8%). computed 축은 **보이는 결과**를 재므로 그 차이에 무관하다.
 *
 * ★ 전면 도입용이 아니다. 비용이 크다(실브라우저 2컨텍스트). 표본 실험 도구다.
 *
 *   node tools/comp-computed-diff.mjs 3d      # 표본
 *   node tools/comp-computed-diff.mjs 4c      # 대조군
 */
/**
 * ★원자료(재현성 비교 대상): stdout(도구가 --repeat 로 원자료 자체를 비교한다)
 *
 * 규칙(CLAUDE.md 상위 조항) — 실렌더 하네스는 **원자료가 N회(≥3) 동일**해야 한다.
 *   · stdout 이 원자료가 아닌 하네스는 **산출 파일**을 비교한다(flow-qa 가 그랬다 — stdout 73B).
 *   · **PNG 규칙**: 픽셀 바이트는 비교하지 않는다(폰트 래스터라이즈가 빌드·환경에 따라 미세하게 다르다).
 *     캡처 하네스는 **산출 개수·치수**와 **동반 stdout 수치**를 비교 대상으로 삼는다.
 *     조용히 빼지 않고 여기 적는 이유: 안 적으면 다음에 "캡처는 어차피 다르니까"로 빠진다.
 *   · **정규화·제외는 목록으로 적고 개수를 찍는다.** 목록에 없는 걸 눈감으면 그건 비교가 아니다.
 *     (현재 정규화 2종: 소요시간 `NNms`/`N.Ns` · ISO 타임스탬프)
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { extractArtboard } from './comp-mirror-diff.mjs';

import { fixedContextOptions, fixClock, clockBanner, FIXED_DATE } from './harness-clock.mjs';
const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PORT = 5247;
const BASE = `http://127.0.0.1:${PORT}`;

/**
 * §3 속성 화이트리스트 — **정적 속성만** 비교한다.
 *
 * 컴프는 정적 목업이고 제품은 실데이터다. 콘텐츠 길이가 다르면 박스 치수가 다른 게 당연하므로,
 * 치수를 재면 불일치가 콘텐츠 차이로 가득 차고 **표본이 안 줄어드는 것처럼 보인다**(= 결론이 뒤집힌다).
 */
const PROPS = [
  'color', 'background-color',
  'font-size', 'font-weight', 'line-height', 'letter-spacing', 'text-align',
  'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'row-gap', 'column-gap',
  'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
  'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
  'border-top-left-radius', 'border-top-right-radius', 'border-bottom-left-radius', 'border-bottom-right-radius',
];
/**
 * 제외한 것과 이유 — 적어두지 않으면 다음에 누가 "왜 width 를 안 보나" 하고 다시 넣는다.
 *   width·height·min/max-*   콘텐츠 길이 의존(컴프 목업 vs 실데이터). 가장 큰 오염원.
 *   top·left·right·bottom    레이아웃 의존. 절대배치 장식이 대부분이라 의미가 없다.
 *   flex-basis·flex-grow     위와 같음.
 *   transform·opacity        상태(애니메이션·reduced-motion) 의존.
 *   display·position         구조 축이라 markup-wellformed·실렌더 캡처가 본다(중복).
 */
export const EXCLUDED = 'width/height/min·max-* · top·left·right·bottom · flex-* · transform·opacity · display·position';

/**
 * §4 실렌더 상태 고정 — 시드·라우트·펼침을 명시한다.
 *
 * ★ `lumi:anonId` 를 반드시 고정한다. 이걸 빼면 **측정이 재현되지 않는다**(실측: 같은 명령 3회에
 *   불일치 7·7·13). `identity.getAnonId()` 가 `Math.random()` 으로 만들고,
 *   `getSelfPerson()` 이 그걸 **person id 로 쓰며**, 궁합 시드는 정렬된 페어 id 라
 *   → self id 가 시드에 들어간다 → 점수·밴드색이 실행마다 달라진다.
 *   (제품 결함이 아니다 — anonId 는 localStorage 에 남아 **기기 안에서는 안정**하다.
 *    브라우저 컨텍스트를 새로 만드는 하네스에서만 매번 새로 생긴다.)
 *   고정하면 DOM 이 바이트 동일해진다(4회 실측 확인).
 */
const SEED = {
  'lumi:anonId': 'anon_fixed_harness',
  'lumi:selfBirth': '1993-05-21', 'lumi:selfName': '민수', 'lumi:selfGender': 'male',
  'lumi:selfBirthHour': '9', 'lumi:ageConfirmed': '1',
  'lumi:people': JSON.stringify([
    { id: 'p1', nickname: '지훈', birth: '1995-08-15', relation: 'friend' },
    { id: 'p2', nickname: '서연', birth: '1994-03-02', relation: 'date' },
    { id: 'p3', nickname: '민준', birth: '1992-11-30', relation: 'work' },
  ]),
};

const DRIVE = {
  /** 3d 모임 보드 — 방 생성 → 게스트 2명 합류 → 보드 열기. */
  async '3d'(page) {
    await page.goto(`${BASE}/public/index.html#/party`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    const mk = page.getByRole('button', { name: /방 만들기|모임 시작/ });
    if (await mk.count().catch(() => 0)) await mk.first().click({ timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(1200);
    const code = await page.evaluate(() => (document.body.innerText.match(/\b[A-Z0-9]{4,8}\b/) || [])[0] || '');
    await page.evaluate(async (c) => {
      for (const [n, b] of [['지훈', '1995-08-15'], ['서연', '1994-03-02']]) {
        await fetch('/api/room.php?action=join', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: c, nickname: n, birth: b }),
        }).catch(() => {});
      }
    }, code);
    await page.waitForTimeout(4000);
    const open = page.getByRole('button', { name: /보드 열기|케미 보기|결과 보기/ });
    if (await open.count().catch(() => 0)) await open.first().click({ timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(2500);
  },
  /** 4c People 목록 — 저장된 사람 3명(시드). */
  async '4c'(page) {
    await page.goto(`${BASE}/public/index.html#/people`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1200);
  },
};

/** 텍스트를 직접 가진 노드만 수확한다(매칭 기준이 텍스트라서). 보이지 않는 노드는 제외한다. */
const HARVEST = (props) => {
  const out = [];
  const all = document.querySelectorAll('*');
  for (const el of all) {
    let own = '';
    for (const n of el.childNodes) if (n.nodeType === 3) own += n.nodeValue;
    own = own.replace(/\s+/g, ' ').trim();
    if (!own || !/[가-힣]/.test(own)) continue;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    // ★ 안 보이는 노드의 computed 는 의미가 없다 — 별도로 표시해 계수에서 가른다.
    const visible = r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
    const style = {};
    for (const p of props) style[p] = cs.getPropertyValue(p);
    out.push({ text: own, tag: el.tagName.toLowerCase(), visible, style });
  }
  return out;
};

/**
 * ★ 제품 쪽에 **텍스트 노드가 아닌 형태로** 존재하는 문자열 — placeholder·aria-label·value·alt·title.
 *   텍스트만 보는 분류기는 이걸 못 봐서 `이름으로 검색`(input placeholder)을 **"진짜 누락"**으로
 *   올렸다. `(c)` 는 "컴프에 있는데 제품에 없다" = **기능 누락 주장**이라 가장 비싼 판정이다.
 *   부풀리면 안 된다.
 */
const HARVEST_ATTRS = () => {
  const out = new Set();
  for (const el of document.querySelectorAll('*')) {
    for (const a of ['placeholder', 'aria-label', 'value', 'alt', 'title']) {
      const v = el.getAttribute && el.getAttribute(a);
      if (v && /[가-힣]/.test(v)) out.add(v.replace(/\s+/g, ' ').trim());
    }
  }
  return [...out];
};

/** 컴프 아트보드를 실제로 렌더해 computed 를 뽑는다(토큰·base.css 를 같은 오리진에서 로드). */
async function harvestComp(browser, art) {
  const live = readFileSync(join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html'), 'utf8');
  const html = extractArtboard(live, art);
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  const page = await ctx.newPage();
  await page.goto(`${BASE}/public/index.html`, { waitUntil: 'domcontentloaded' });
  await page.setContent(
    `<link rel="stylesheet" href="${BASE}/public/assets/tokens.css">`
    + `<link rel="stylesheet" href="${BASE}/public/assets/base.css">`
    + `<div style="width:430px;margin:0;">${html}</div>`,
    { waitUntil: 'networkidle' },
  );
  await page.waitForTimeout(400);
  const nodes = await page.evaluate(HARVEST, PROPS);
  await ctx.close();
  return nodes;
}

async function harvestImpl(browser, art) {
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, SEED);
  const page = await ctx.newPage();
  await DRIVE[art](page);
  const nodes = await page.evaluate(HARVEST, PROPS);
  const attrs = await page.evaluate(HARVEST_ATTRS);
  await ctx.close();
  nodes.attrStrings = attrs;
  return nodes;
}

/**
 * §2 노드 매칭 — **텍스트 앵커 1차 · 태그 일치 2차**.
 *   구조 경로(부모 체인)는 쓰지 않는다: 컴프는 목업 마크업이라 래퍼 깊이가 제품과 다르고,
 *   깊이로 매칭하면 같은 노드가 안 붙는다(선언 축 오귀속과 같은 부류의 오답이 된다).
 * ★ 매칭 실패는 "일치"로도 "불일치"로도 세지 않는다 — **셋째 칸**으로 센다(판정불가 12 와 같은 논리).
 */
export function match(compNodes, implNodes) {
  const pool = implNodes.filter((n) => n.visible);
  const used = new Set();
  const pairs = [], unmatched = [];
  for (const c of compNodes.filter((n) => n.visible)) {
    let hit = pool.findIndex((n, i) => !used.has(i) && n.text === c.text && n.tag === c.tag);
    if (hit < 0) hit = pool.findIndex((n, i) => !used.has(i) && n.text === c.text);
    if (hit < 0) { unmatched.push(c); continue; }
    used.add(hit);
    pairs.push([c, pool[hit]]);
  }
  return { pairs, unmatched, implOnly: pool.filter((_, i) => !used.has(i)) };
}

/**
 * ★ 분모 재정의 — 매칭률이 낮은 게 아니라 **분모가 틀렸을 수 있다.**
 *
 * 컴프의 `민수` 와 제품의 `{name}` 렌더 결과는 **원리적으로 텍스트로 붙을 수 없다.**
 * 그건 매처의 실패가 아니라 **비교 대상이 아닌 것**이다. 그래서 실패를 성격별로 가른다:
 *
 *   (a) 목업 데이터 — i18n 에 없는 문자열(또는 템플릿이 채워진 값). 텍스트 매칭 불가 → **분모에서 뺀다**
 *   (b) 장식·조각   — 한글 1자 이하 등 라벨로 볼 수 없는 것. 별도 취급
 *   (c) 진짜 누락   — **i18n 실재 라벨인데 제품에 대응 노드가 없다.** ★이게 진짜 신호다
 *
 * (c) 는 지금까지 어디에도 세어지지 않았다.
 */
function i18nIndex() {
  const idx = new Set(); const tpl = [];
  const walk = (o) => { for (const v of Object.values(o || {})) { if (typeof v === 'string') { idx.add(v); if (v.includes('{')) tpl.push(v); } else if (v && typeof v === 'object') walk(v); } };
  walk(JSON.parse(readFileSync(join(ROOT, 'i18n', 'ko.json'), 'utf8')));
  const res = tpl.map((v) => {
    const parts = v.split(/\{[^}]*\}/);
    if (!parts.some((p) => p.trim().length >= 2)) return null;
    return new RegExp(`^${parts.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+')}$`);
  }).filter(Boolean);
  return { idx, res };
}

export function classifyUnmatched(unmatched, { idx, res }, attrStrings = []) {
  const a = [], b = [], c = [], d = [];
  const attrs = new Set(attrStrings);
  for (const n of unmatched) {
    const t = n.text;
    if ((t.match(/[가-힣]/g) || []).length <= 1) { b.push(n); continue; }
    // ★ (c) 판정 전에 **제품 쪽 속성**을 먼저 본다 — 있으면 누락이 아니다.
    if (attrs.has(t) || [...attrs].some((v) => v.includes(t))) { d.push(n); continue; }
    const isLabel = idx.has(t) || [...idx].some((v) => v.includes(t) && t.length >= 4);
    const isFilledTpl = res.some((r) => r.test(t));
    if (isLabel && !isFilledTpl) c.push(n);          // 정적 라벨인데 제품에 텍스트로도 속성으로도 없다
    else a.push(n);                                   // 목업 데이터(템플릿 채움 포함)
  }
  return { mockup: a, decor: b, missing: c, attrOnly: d };
}

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const art = process.argv[2];
  if (!DRIVE[art]) { console.error(`도달 경로 미정의: ${art} (정의된 것: ${Object.keys(DRIVE).join(' ')})`); process.exit(2); }
  /** 목 API 결정론 모드 — 멤버 id 가 궁합 시드에 들어가 무작위면 방 화면이 재현되지 않는다. */
  const startDev = () => new Promise((res, rej) => {
    const p = spawn(process.execPath, [join(ROOT, 'tools', 'dev-server.mjs'), '--port', String(PORT)],
      { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, LUMI_MOCK_DETERMINISTIC: '1' } });
    const t = setTimeout(() => rej(new Error('dev timeout')), 20000);
    p.stdout.on('data', (b) => { if (String(b).includes(String(PORT))) { clearTimeout(t); res(p); } });
  });
  /**
   * ★ 재현성 요구 — 실렌더 하네스는 **N회 동일**해야 한다. 다르면 그 자체가 FAIL 이다.
   *   지금까지는 1회 실행 결과만 보고했고, 그래서 4c 가 7·7·13 으로 흔들리는 걸 여러 회차 동안 못 봤다.
   *   ★ 서버를 **반복마다 새로 띄운다** — 방 기반 화면(3d)은 같은 프로세스에서 반복하면 방 id 가
   *     증가해(det…1 → det…2) 궁합 시드가 달라진다. 결정론 id 만으로는 안 닫힌다.
   */
  const REPEAT = Math.max(1, Number((process.argv.find((a) => a.startsWith('--repeat=')) || '--repeat=3').split('=')[1]) || 3);
  const browser = await chromium.launch();
  let comp = [], impl = [];
  const sigs = [];
  try {
    for (let k = 0; k < REPEAT; k += 1) {
      const dev = await startDev();
      try {
        if (!k) comp = await harvestComp(browser, art);
        const got = await harvestImpl(browser, art);
        sigs.push(JSON.stringify(got));
        if (!k) impl = got;
      } finally { dev.kill(); }
    }
  } finally { await browser.close(); }
  if (new Set(sigs).size > 1) {
    console.log(clockBanner());
    console.log(`${art} — ★재현 실패: ${REPEAT}회 중 ${new Set(sigs).size}가지 결과.`
      + ' 고정하지 않은 상태 변수가 있다(무작위 식별자·시각 등). 수치를 근거로 쓰지 마라.');
    process.exit(4);
  }
  console.log(`  재현성 ${REPEAT}/${REPEAT} 동일 ✓`);

  // ★ 기준선 — 제품 쪽이 안 잡히면 "불일치 0"이 아니라 **측정 불가**다.
  if (!impl.filter((n) => n.visible).length) {
    console.log(`${art} — 제품 실렌더에서 보이는 한글 노드 0 → **측정 불가**(도달 실패). 불일치 0 아님.`);
    process.exit(3);
  }

  const { pairs, unmatched, implOnly } = match(comp, impl);
  let mism = 0;
  const byProp = new Map();
  const samples = [];
  for (const [c, i] of pairs) {
    for (const p of PROPS) {
      if (c.style[p] === i.style[p]) continue;
      mism += 1;
      byProp.set(p, (byProp.get(p) || 0) + 1);
      if (samples.length < 14) samples.push(`${p}  컴프 ${c.style[p]} ↔ 제품 ${i.style[p]}   "${c.text.slice(0, 18)}"`);
    }
  }
  const compVis = comp.filter((n) => n.visible).length;
  const cls = classifyUnmatched(unmatched, i18nIndex(), impl.attrStrings || []);
  const comparable = pairs.length + cls.missing.length;   // 분모 = 비교 가능한 것만(목업·장식 제외)
  console.log(`\n══ ${art}  computed 축`);
  console.log(`  컴프 노드(보임) ${compVis} · 제품 노드(보임) ${impl.filter((n) => n.visible).length}`);
  console.log(`  매칭 ${pairs.length} · 매칭 실패 ${unmatched.length} · 제품에만 ${implOnly.length}`);
  console.log(`  매칭 실패 분해 — (a)목업데이터 ${cls.mockup.length} · (b)장식·조각 ${cls.decor.length} · (d)속성으로 존재 ${cls.attrOnly.length} · **(c)진짜 누락 ${cls.missing.length}**`);
  console.log(`  ★분모 재정의 — 비교 가능 ${comparable}(매칭+진짜누락) · **매칭률 ${comparable ? (100 * pairs.length / comparable).toFixed(1) : 0}%**`
    + ` (원시 ${compVis ? (100 * pairs.length / compVis).toFixed(1) : 0}%)`);
  if (cls.missing.length) console.log(`     (c) 진짜 누락: ${cls.missing.map((n) => `"${n.text.slice(0, 20)}"`).join(' ')}`);
  if (cls.mockup.length) console.log(`     (a) 목업: ${cls.mockup.slice(0, 8).map((n) => `"${n.text.slice(0, 16)}"`).join(' ')}`);
  if (cls.attrOnly.length) console.log(`     (d) 속성 존재(placeholder·aria-label·value·alt·title): ${cls.attrOnly.map((n) => `"${n.text.slice(0, 20)}"`).join(' ')}`);
  if (cls.decor.length) console.log(`     (b) 장식: ${cls.decor.slice(0, 8).map((n) => `"${n.text.slice(0, 8)}"`).join(' ')}`);
  console.log(`  비교 속성 ${PROPS.length}종(제외: ${EXCLUDED})`);
  console.log(`  노드×속성 비교 ${pairs.length * PROPS.length} · 불일치 ${mism}`
    + ` · ★주 지표 **매칭 노드당 불일치 ${pairs.length ? (mism / pairs.length).toFixed(2) : '-'}**`);
  if (byProp.size) console.log(`  속성별: ${[...byProp].sort((a, b) => b[1] - a[1]).map(([p, n]) => `${p} ${n}`).join(' · ')}`);
  for (const s of samples) console.log(`     ${s}`);
  process.exit(0);
}
