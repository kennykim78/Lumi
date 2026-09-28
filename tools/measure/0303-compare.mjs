#!/usr/bin/env node
/**
 * 0303 ② — ★**컴프와 화면을 나란히**(`_workspace/<회차>/compare/` · 왼쪽 컴프 · 오른쪽 화면).
 *
 * ★**왜 나란히인가**: 「입혔다」는 **두 그림을 같이 놓아야** 판정이 된다. 한쪽만 찍으면
 *   보는 사람이 머릿속에서 옛 그림을 불러와야 하고, 그건 **기억으로 대조**하는 것이다.
 *
 * ★**왼쪽 = 컴프 프레임 그대로** — 정본(`_comp-import/live-Lumi-v2.dc.html`)에서 그 아트보드의
 *   **430px 폰 프레임**을 도려내 브라우저에 그대로 그린다(⛔다시 그리지 않는다 · 마크업 그대로).
 * ★**오른쪽 = 진짜 화면** — 온보딩을 **타이핑으로** 지나 그 걸음까지 걸어가 찍는다(완주 정의 그대로).
 *
 * ⚠️★**이 자가 못 보는 것**: 픽셀이 같은가(⛔같을 수 없다 — 컴프는 **자리표시**를 그리고 화면은 **팩 글자**를
 *   그린다) · 색이 맞는가(사람이 본다) · 컴프 프레임 **밖**(보드 주석).
 *   ⇒ 이 자가 내는 것은 **판정이 아니라 나란한 그림**이다. 판정은 감독이 한다.
 *
 * 실행: node tools/measure/0303-compare.mjs [--round=NNNN]
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { writeFileSync, mkdirSync, readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { isMain } from '../_is-main.mjs';
import { strictKeys } from '../_strict-keys.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const COMP = join(ROOT, '_comp-import/live-Lumi-v2.dc.html');
/**
 * ★**산출 자리는 회차마다 바뀐다** — ⛔파일 이름(회차)과 묶지 않는다.
 * 기본은 **마지막으로 낸 회차**이고, 다른 회차는 `--round=NNNN` 으로 준다.
 * (⚠️앞 판은 경로를 코드에 박아 둬서 회차가 바뀔 때마다 이 줄을 고쳐야 했다.)
 */
const ROUND = (process.argv.find((a) => a.startsWith('--round=')) || '--round=0305').slice(8);
export const OUT = join(ROOT, `_workspace/${ROUND}/compare`);
/** 걸음 캡처가 있는 자리 — `0282-browser-walk` 의 산출(⛔두 번 걷지 않는다). */
export const SHOTS = join(ROOT, '_workspace/0299/screens');
/* ★포트는 OS 가 고른다(`0313 §5 1` · 커밋 232450c 꼴) — 고정 포트는 동시 실행 시 EADDRINUSE 로 죽는다.
   `serve()` 가 `listen(0)` + error→reject 로 받은 `base` 를 돌려준다. */
const die = (m) => { throw new Error(`0303-compare: ${m}`); };

/**
 * ★**걸음 ↔ 컴프 아트보드** — ⛔손으로 고른 것이 아니라 **컴프가 스스로 붙인 이름**이다.
 * 오늘 면은 `4a`(초대 = 걸음 ①) · `4b`~`4d`(도구 걸음 ②) · `5a`(걸음 ③).
 * ⚠️걸음 ④ 는 **오늘 면 프레임이 컴프에 없다**(`0300` 감독자리 ⓑ · `0301 §1-ⓑ` 로 받아들여졌다)
 *   ⇒ 그 줄은 **오른쪽만** 놓고 왼쪽에 「컴프에 없다」를 적는다(⛔빈칸을 그럴듯하게 안 채운다).
 */
/**
 * ★**incoming 판**(2026-09-28 · `0309 §9-4`) — RC16-D 의 `8a`(주사위 ②)·`8b`(걸음 ④)는 정본이 아니라
 *   `_comp-import/incoming/` 에 앉는다(designer 는 정본을 못 다시 쓴다). ⛔정본만 읽던 앞 판은 두 줄에
 *   「컴프에 없다」를 냈다(`_workspace/0309/compare/tool-before-fix.txt`) ⇒ 줄이 `src` 를 들면 그 파일에서 도려낸다.
 */
export const INCOMING_TODAY = '_comp-import/incoming/RC16-D-today-steps.dc.html';
export const MAP = Object.freeze([
  { tool: 'dice', step: '1-step1', board: '4a', frame: 0 },
  { tool: 'dice', step: '2-step2', board: '8a', frame: 0, src: INCOMING_TODAY },
  { tool: 'dice', step: '4-step3', board: '5a', frame: 0 },
  { tool: 'dice', step: '5-step4', board: '8b', frame: 0, src: INCOMING_TODAY },
  { tool: 'pendulum', step: '2-step2', board: '4b', frame: 0 },
  { tool: 'pendulum', step: '3-step2-reaction', board: '4b', frame: 2 },
  { tool: 'crystal', step: '2-step2', board: '4c', frame: 0 },
  { tool: 'crystal', step: '3-step2-reaction', board: '4c', frame: 2 },
  { tool: 'almanac', step: '2-step2', board: '4d', frame: 0 },
  { tool: 'almanac', step: '3-step2-reaction', board: '4d', frame: 2 },
]);

/**
 * ★**면 판**(2026-09-27 · `0307 §2` 3) — 오늘 면 **밖** 세 면은 걸음이 아니라 **끝 화면 한 장**이다
 *   (`0282-faces-walk` 의 산출). ⛔걸음 표를 억지로 늘리지 않고 **다른 표**로 둔다 —
 *   면마다 「끝」이 다르고(리포트는 걸음이 0 이다) 가로로 비교할 수 없기 때문이다.
 */
export const FACE_SHOTS = join(ROOT, '_workspace/0295/screens');
export const FACE_MAP = Object.freeze([
  { tool: 'couple', step: 'couple', board: '7e', frame: 1 },
  { tool: 'couple', step: 'couple-path', board: '7f', frame: 0 },
  { tool: 'board', step: 'board', board: '7g', frame: 1 },
  { tool: 'report', step: 'report', board: '6a', frame: 0 },
]);

/** 덩이를 **괄호 짝**으로 도려낸다(⛔어림 0). */
export function cutBoard(src, id) {
  const at = src.indexOf(`<div id="${id}"`);
  if (at < 0) die(`컴프에 아트보드 \`${id}\` 가 없다`);
  let depth = 0;
  let end = at;
  const tag = /<\/?div\b/g;
  tag.lastIndex = at;
  for (let t = tag.exec(src); t; t = tag.exec(src)) {
    depth += src[t.index + 1] === '/' ? -1 : 1;
    if (depth === 0) { end = t.index + 6; break; }
  }
  if (end === at) die(`\`${id}\` 의 닫는 자리를 못 찾았다`);
  return src.slice(at, end);
}

/**
 * 그 아트보드의 **430px 폰 프레임**들 — 설명 카드 열과 가른다.
 *
 * ⚠️★**잣대가 좁아서 없는 것을 「없다」고 말했다**(2026-09-27 실측 · `0307`): 앞 판은 `min-height` 를
 *   든 것만 프레임으로 봤는데, **리포트 아트보드(`6a`~`6c`)의 프레임에는 `min-height` 가 없다**
 *   (본문이 길어 안 넣었다) ⇒ 프레임 **0** 이 나왔고 나는 그걸 「컴프에 프레임이 없다」로 적을 뻔했다.
 * ⇒ 프레임의 **또 하나의 표식**을 같이 본다: `border-radius:34px`(폰 틀의 모서리 · 설명 열엔 없다).
 *   ⛔둘 중 **하나라도** 들면 프레임이다 — 초록을 만들려고 넓힌 것이 아니라 **안 보이던 것을 보려고** 넓혔다.
 */
export function phoneFrames(block) {
  const out = [];
  const re = /<div style="([^"]*width:430px[^"]*)"/g;
  for (let m = re.exec(block); m; m = re.exec(block)) {
    if (!/min-height:\s*\d/.test(m[1]) && !/border-radius:34px/.test(m[1])) continue;
    let depth = 0;
    let end = m.index;
    const tag = /<\/?div\b/g;
    tag.lastIndex = m.index;
    for (let t = tag.exec(block); t; t = tag.exec(block)) {
      depth += block[t.index + 1] === '/' ? -1 : 1;
      if (depth === 0) { end = t.index + 6; break; }
    }
    out.push(block.slice(m.index, end));
  }
  return out;
}

/** 이 자가 내주는 것은 **두 가지뿐**이다 — 만든 장(HTML) · 걸음 캡처(PNG). ⛔목록을 두 곳에 안 적는다. */
const MIME_EXT = Object.freeze(['.html', '.png']);
/** ★없는 키를 읽으면 **터진다**(`strictKeys`) — 「모르면 조용히 octet-stream」이 되던 자리다. */
const MIME = strictKeys(
  { '.html': 'text/html; charset=utf-8', '.png': 'image/png' },
  MIME_EXT,
  '0303-compare: MIME',
);
function serve(pages) {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    if (pages.has(path)) {
      res.writeHead(200, { 'content-type': MIME['.html'] });
      res.end(pages.get(path));
      return;
    }
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    /* ⚠️★확장자 판정을 **try 밖**에 둔다 — 안에 두면 「모르는 확장자」가 404 로 뭉개져
       **안 내준 것**과 **못 찾은 것**이 구별되지 않는다(조용한 폴백의 다른 얼굴이다). */
    const ext = extname(file);
    if (!MIME_EXT.includes(ext)) { res.writeHead(415).end(`0303-compare: 안 내주는 확장자 ${ext}`); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[ext] });
      res.end(body);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve({ server, base: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

/** 나란한 한 장의 HTML — 왼쪽 컴프(마크업 그대로) · 오른쪽 화면(캡처 png). */
export function pageHtml(row, frameHtml, shotUrl) {
  const left = frameHtml
    || '<div style="width:430px;min-height:520px;border:1px dashed #DED9D0;border-radius:34px;'
      + 'display:flex;align-items:center;justify-content:center;color:#A6A199;font-size:14px;'
      + `padding:26px;text-align:center;">컴프에 이 프레임이 없다<br><span style="font-size:12px;">${row.why || ''}</span></div>`;
  return '<!DOCTYPE html><html><head><meta charset="utf-8">'
    + '<style>body{margin:0;background:#EFEBE4;font-family:-apple-system,BlinkMacSystemFont,system-ui,sans-serif;}'
    + '.wrap{display:flex;gap:24px;padding:24px;align-items:flex-start;}'
    + '.col{display:flex;flex-direction:column;gap:9px;}'
    + '.cap{font-size:12px;font-weight:700;color:#8C877F;}'
    + '.shot{width:430px;border:1px solid #DED9D0;border-radius:34px;display:block;}</style></head><body>'
    + `<div class="wrap"><div class="col"><div class="cap">컴프 ${row.board || '—'} · ${row.tool} ${row.step}</div>${left}</div>`
    + `<div class="col"><div class="cap">화면 · ${row.tool} ${row.step}</div>`
    + `<img class="shot" src="${shotUrl}"></div></div></body></html>`;
}

if (isMain(import.meta.url)) {
  const src = readFileSync(COMP, 'utf8');
  /* ★`--faces` 면 **면 판**(끝 화면 한 장씩) · 없으면 **걸음 판**(오늘 면 도구 넷 × 걸음). */
  const faces = process.argv.includes('--faces');
  const table = faces ? FACE_MAP : MAP;
  const shotDir = faces ? FACE_SHOTS : SHOTS;
  if (!existsSync(shotDir)) {
    die(faces
      ? `면 캡처가 없다 — \`node tools/measure/0282-faces-walk.mjs\` 를 먼저 돌려라(${shotDir})`
      : `걸음 캡처가 없다 — \`node tools/measure/0282-browser-walk.mjs\` 를 먼저 돌려라(${shotDir})`);
  }
  mkdirSync(OUT, { recursive: true });

  const pages = new Map();
  const rows = [];
  for (const row of table) {
    /* 면 판은 `<면>.png` 한 장 · 걸음 판은 `<도구>/<걸음>.png` 다(자리 꼴이 다르다). */
    const rel = faces ? `${row.step}.png` : join(row.tool, `${row.step}.png`);
    if (!existsSync(join(shotDir, rel))) die(`캡처가 없다 — ${rel}`);
    let frameHtml = null;
    if (row.board) {
      const frames = phoneFrames(cutBoard(row.src ? readFileSync(join(ROOT, row.src), 'utf8') : src, row.board));
      if (!frames[row.frame]) die(`\`${row.board}\` 에 프레임 #${row.frame} 이 없다(프레임 ${frames.length})`);
      frameHtml = frames[row.frame];
    }
    /* ★오른쪽은 **전체 화면**이다 — 블록만 찍으면 프레임(바탕·테두리·여백)이 잘려 옷을 못 본다.
       `1-step1` 은 walk 가 애초에 전체로 찍는다(`full-` 접두가 없다 · 면 판도 애초에 전체다). */
    const full = join(shotDir, row.tool, `full-${row.step}.png`);
    const name = !faces && existsSync(full) ? `full-${row.step}` : row.step;
    const url = faces
      ? `/_workspace/0295/screens/${name}.png`
      : `/_workspace/0299/screens/${row.tool}/${name}.png`;
    const path = `/${row.tool}-${row.step}.html`;
    pages.set(path, pageHtml(row, frameHtml, url));
    rows.push({ ...row, path, out: `${row.tool}-${row.step}.png` });
  }

  const { chromium } = await import('playwright');
  const { server, base } = await serve(pages);
  let browser;
  try { browser = await chromium.launch(); } catch (e) { server.close(); throw e; }
  const made = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 1100 }, deviceScaleFactor: 2, locale: 'ko-KR' });
    const page = await ctx.newPage();
    for (const r of rows) {
      await page.goto(`${base}${r.path}`, { waitUntil: 'networkidle' });
      await page.locator('.wrap').screenshot({ path: join(OUT, r.out) });
      made.push(r.out);
    }
    await ctx.close();
  } finally {
    await browser.close();
    server.close();
  }

  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  console.log('');
  console.log('  === 컴프 대조 — 왼쪽 컴프 · 오른쪽 화면 (`0303 §2-2`) ===');
  console.log('');
  console.log('  | 도구 | 걸음 | 컴프 | 나란한 장 |');
  console.log('  |---|---|---|---|');
  for (const r of rows) console.log(`  | ${r.tool} | ${r.step} | ${r.board || `⛔없다 — ${r.why}`} | \`${r.out}\` |`);
  console.log('');
  say('★나란한 장', `${made.length} / ${table.length}`);
  say('산출', OUT.replace(ROOT, '').replace(/\\/g, '/'));
  /* ★같은 그림이 둘이면 한 자리를 못 찍은 것이다(`0282` 의 규율을 그대로 쓴다). */
  const seen = new Map();
  const dups = [];
  for (const f of readdirSync(OUT).filter((n) => n.endsWith('.png')).sort()) {
    const h = Buffer.from(readFileSync(join(OUT, f))).length;
    if (seen.has(h)) dups.push(`${seen.get(h)} == ${f}`);
    else seen.set(h, f);
  }
  say('같은 크기의 장', `${dups.length}  (0 이라야 한다)`);
  for (const d of dups) console.log(`   ⚠️ ${d}`);
  console.log('');
  console.log('  ⚠️안 보는 것: **픽셀이 같은가**(⛔같을 수 없다 — 컴프는 자리표시를, 화면은 팩 글자를 그린다) ·');
  console.log('     색이 맞는가(사람이 본다) · 컴프 프레임 **밖**(보드 주석).');
  console.log('');
  console.log(made.length === table.length ? 'PASS(산출)' : '⛔FAIL');
  process.exit(made.length === table.length ? 0 : 1);
}
