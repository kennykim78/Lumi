/**
 * v2 글꼴 적재 확인 — **공유 몸**(0329 §3 B3 · 판정 `0330 §2-7`·§3-3 · `0328 §15` r1 교훈 「글꼴 적재 확인 없음」).
 *
 * ★왜 여기로 옮겼나 — `web/v2CoupleCardFrame.test.js` 가 먼저 이 셋을 지었다(M3·M4). 그런데 그 파일은
 *   `node:test` 의 `test(...)` 를 최상위에서 부른다 — **`import` 만 해도 그 파일의 모든 시험(실브라우저
 *   3 회 포함)이 돈다**(`node:test` 는 CLI `--test` 없이도 즉시 실행 + TAP 출력 · 실측 확인됨).
 *   `tools/measure/0329-couple-meaning-linecap.mjs` 는 **다른 표본**(전 셀 352 개)에 **같은 방법**을
 *   써야 하므로, 시험 파일을 통째로 불러오지 않고 **몸만** 공유한다 — 그래서 이 파일은 **순수**다
 *   (`node:test` 미참조 · 부르면 그냥 함수가 돈다).
 * ⛔이 파일이 하지 않는 것: 어느 자리에 어떤 글자가 **있어야 하는가**(스냅숏별 자기검증) — 그건 부르는
 *   쪽의 일이다(`v2CoupleCardFrame.test.js` 의 `fontProblems` 가 이 파일의 `fontCoverageProblems` 위에
 *   스냅숏 자기검증을 얹어 **같은 이름 · 같은 서명**으로 계속 내보낸다 — 바깥에서 보면 아무것도 안 바뀌었다).
 */

/**
 * ★글꼴 적재 대기 + 탐침(판정 `0330 §2-7`·§3-3) — 이 함수는 **자료만** 돌려준다(판정은 밖에서 ·
 *   페이지 안에는 파서가 없다). `page.evaluate(fontsInPage)` 로 그대로 부른다(함수 몸이 직렬화되어
 *   페이지 컨텍스트에서 돈다 — 바깥 클로저 변수를 안 쓴다).
 *
 * 실측(`_workspace/0330/fonts/probe-before-*.txt`): woff2 를 막거나 1.5초 늦추면 이 시험의 원자료가
 * 흔들린다(폴백 글꼴로 잰 값). 그래서 재기 전에 ① 레이아웃을 한 번 강제해 보이는 글자의 글꼴 적재를
 * 걸고 ② `document.fonts.ready` 를 기다리고 ③ 잴 **글자 하나하나**(코드포인트)마다 그 글자를 덮는
 * 면이 실제로 적재됐는지 단언한다.
 * ⚠️`document.fonts.check` 는 공허하게 참이다(면이 전부 `error` 여도 참). ⚠️「같은 굵기 면이 하나라도
 *   loaded」도 공허하다 — `fonts.css` 는 Noto Sans KR 를 **124 개 unicode-range 조각**으로 나눠서,
 *   잰 글자를 덮는 조각만 실패해도 다른 조각이 loaded 라 초록인 채 폴백으로 잴 수 있다.
 *
 * @returns {Promise<{family:string, step:string|null, probes:object[], faces:object[]}>}
 */
export async function fontsInPage() {
  const FAMILY = 'Noto Sans KR';
  const step = [...document.querySelectorAll('[data-couple-step]')].find((e) => !!e.offsetParent);
  document.body.getBoundingClientRect();                  // 레이아웃 강제 → 보이는 글자의 글꼴 적재가 걸린다
  await document.fonts.ready;
  const probes = [];
  const probe = (el, cls, text) => {
    const cs = getComputedStyle(el);
    probes.push({ cls, text, first: cs.fontFamily.split(',')[0].trim().replace(/["']/g, ''),
      style: cs.fontStyle, weight: String(cs.fontWeight), size: cs.fontSize });
  };
  if (step) {
    const sel = '.v2-step__position, .v2-step__pair-label, .v2-step__card, .v2-step__upright, .v2-step__reversed, .v2-step__mean';
    for (const el of step.querySelectorAll(sel)) {
      probe(el, [...el.classList].find((k) => k.startsWith('v2-step__')), el.textContent);
    }
    const a = step.querySelector('.v2-step__pair-arrow');
    if (a) probe(a, 'v2-step__pair-arrow', getComputedStyle(a, '::before').content.replace(/^"|"$/g, ''));
  }
  const faces = [...document.fonts].filter((f) => f.family.replace(/["']/g, '') === FAMILY)
    .map((f) => ({ style: f.style, weight: String(f.weight), range: f.unicodeRange, status: f.status }));
  return { family: FAMILY, step: step ? step.getAttribute('data-couple-step') : null, probes, faces };
}

/**
 * CSS `unicode-range` 값 → `[시작, 끝]` 구간 목록. 범위(`U+AC00-D7A3`) · 한 점(`U+20`) · 와일드카드(`U+4??` =
 * U+400-4FF) · 대소문자 무관 · 쉼표 구분. ★모르는 꼴이면 **던진다**(0 매치로 조용히 통과하지 않게).
 * @param {string} s
 * @returns {Array<[number, number]>}
 */
export function parseUnicodeRange(s) {
  if (typeof s !== 'string' || !s.trim()) throw new Error(`unicode-range 빈 값: ${JSON.stringify(s)}`);
  const HEX = '[0-9a-fA-F]';
  const one = new RegExp(`^[uU]\\+(${HEX}{1,6})(?:-(${HEX}{1,6}))?$`);
  const wild = new RegExp(`^[uU]\\+(${HEX}{0,5})(\\?{1,6})$`);
  return s.split(',').map((raw) => {
    const part = raw.trim();
    let lo; let hi;
    const w = wild.exec(part);
    const m = one.exec(part);
    if (w && w[1].length + w[2].length <= 6) {
      lo = parseInt(w[1] + '0'.repeat(w[2].length), 16);
      hi = parseInt(w[1] + 'F'.repeat(w[2].length), 16);
    } else if (m) {
      lo = parseInt(m[1], 16);
      hi = m[2] === undefined ? lo : parseInt(m[2], 16);
    } else throw new Error(`unicode-range 조각을 못 읽는다: 「${part}」 (전체 「${s}」)`);
    if (!(lo <= hi) || hi > 0x10FFFF) throw new Error(`unicode-range 조각이 뒤집혔거나 범위 밖: 「${part}」`);
    return [lo, hi];
  });
}

/**
 * ★글꼴 **커버리지** 판정 — 원자료만(순수). 글자마다: 같은 굵기·모양이고 `unicodeRange` 가 그 글자를
 *   덮는 Noto 면 중 `loaded` 가 하나 이상 · `error` 는 0(겹치는 조각 — 공백·마침표는 조각 2 개가 덮는다 —
 *   중 하나라도 404 면 운다). 덮는 면이 0 이면 그것도 운다(모르면 터진다).
 * ⛔**스냅숏 자기검증(어느 자리에 무슨 글자가 있어야 하나)은 안 한다** — 그건 호출부 전용 모양이라
 *   호출부가 이 함수 **위에** 얹는다(`v2CoupleCardFrame.test.js` 의 `fontProblems` 가 그 예).
 * @param {{family:string, probes:object[], faces:object[]}} f
 * @returns {{problems:string[], glyphs:number, summary:{family:string, probes:number, glyphs:number}}}
 */
export function fontCoverageProblems(f) {
  const p = [];
  const faces = f.faces.map((x) => ({ ...x, ranges: parseUnicodeRange(x.range) }));
  if (!faces.length) p.push(`${f.family} 면 0`);
  let glyphs = 0;
  for (const pr of f.probes) {
    if (pr.first !== f.family) { p.push(`글꼴 ${pr.first} ≠ ${f.family} 「${pr.text}」`); continue; }
    for (const ch of pr.text) {
      const cp = ch.codePointAt(0);
      glyphs += 1;
      const cover = faces.filter((x) => x.weight === pr.weight && x.style === pr.style
        && x.ranges.some(([lo, hi]) => cp >= lo && cp <= hi));
      const tag = `U+${cp.toString(16).toUpperCase().padStart(4, '0')} 「${ch}」 ${pr.style} ${pr.weight} (${pr.cls})`;
      if (!cover.length) p.push(`덮는 면 0 — ${tag}`);
      else if (!cover.some((x) => x.status === 'loaded')) p.push(`덮는 면 loaded 0 (${cover.map((x) => x.status).join(',')}) — ${tag}`);
      const bad = cover.filter((x) => x.status === 'error').length;
      if (bad) p.push(`덮는 면 error ${bad} — ${tag}`);
    }
  }
  return { problems: p, glyphs, summary: { family: f.family, probes: f.probes.length, glyphs } };
}

/*
 * ★★실제로 **그려진** 글꼴 — CDP `CSS.getPlatformFontsForNode`(0329 §3 B3 qa 구멍 mutF · mutH).
 *
 * ★왜 위 커버리지 판정만으로는 모자랐나(qa 실측 `_workspace/0330/qa-877eac5/pf-*.txt`):
 *   · **mutF** — 덮는 조각 woff2 를 **다른 조각의 바이트**(유효한 woff2 · 엉뚱한 글자)로 갈아도 그 면은
 *     `status = loaded` 다. 커버리지는 「덮는 면이 loaded」만 보므로 초록인데, 실제 글자는 시스템 글꼴
 *     (Malgun Gothic · Segoe UI)로 그려졌다.
 *   · **mutH** — `fonts.css` 에 `@font-face { font-family: 'Noto Sans KR'; src: local(Malgun Gothic) }` 를
 *     덧대면 계산 스타일의 `font-family` 첫 이름도 · 면 상태도 다 맞는데 그려진 글꼴은 시스템 글꼴이다.
 *   두 경우 모두 `document.fonts`(선언 층)는 맞고 **렌더 층**만 틀렸다 — 그래서 렌더 층을 직접 묻는다.
 * ★판정: 잰 노드마다 글리프 런(run)이 **전부** `isCustomFont === true` 이고 `familyName` 이
 *   `Noto Sans KR` 로 **시작**해야 한다(woff2 의 내부 이름이 「Noto Sans KR Thin」 — 가변 글꼴의 기본
 *   인스턴스 이름이라 「같다」가 아니라 「시작한다」 · qa 실측). 글자가 있는데 런이 0 이면 그것도 운다.
 * ⚠️이 판정이 안 보는 것: 글리프 **수**가 글자 수와 같은가(공백·줄바꿈이 런 셈에 들어가고 빠지는 규칙이
 *   렌더러 몫이라 대지 않는다) · 의사 요소(`::before` 화살표 — 노드가 아니라 CDP 로 따로 못 집는다).
 */

/** 그려진 글꼴 판정의 기준 — 런의 `familyName` 머리. */
export const PLATFORM_FAMILY_PREFIX = 'Noto Sans KR';

/**
 * CDP 세션을 연다(`DOM`·`CSS` 도메인 켬). playwright `page` 를 받는다(크로미움 전용).
 * @param {import('playwright').Page} page
 */
export async function openPlatformFontProbe(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  return cdp;
}

/**
 * 선택자에 맞는 노드마다 그려진 글꼴 런을 문서 차례로 돌려준다(자료만 · 판정은 `platformFontProblems`).
 * 매번 `DOM.getDocument` 로 뿌리를 새로 받는다(DOM 이 바뀐 뒤 옛 nodeId 를 쓰지 않게).
 * @param {{send:Function}} cdp `openPlatformFontProbe` 결과
 * @param {string} selector
 * @returns {Promise<Array<{runs:Array<{familyName:string,isCustomFont:boolean,glyphCount:number}>}>>}
 */
export async function platformFontsFor(cdp, selector) {
  const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
  const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector });
  const out = [];
  for (const nodeId of nodeIds) {
    const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
    out.push({ runs: fonts.map((f) => ({ familyName: f.familyName, isCustomFont: f.isCustomFont, glyphCount: f.glyphCount })) });
  }
  return out;
}

/**
 * ★그려진 글꼴 판정 — 순수. `texts[i]` 는 `nodes[i]` 가 담은 글자(호출부가 같은 선택자 · 같은 차례로 뜬 값).
 *   개수가 다르면 운다(선택자가 조용히 줄거나 는 것). 글자(공백 아님)가 있는데 런 0 → 운다.
 *   런 하나라도 시스템 글꼴이거나 이름 머리가 다르면 운다.
 * @param {string[]} texts @param {Array<{runs:object[]}>} nodes @param {string[]} [tags] 문제 줄에 붙일 이름
 * @returns {{problems:string[], runs:number, glyphs:number}}
 */
export function platformFontProblems(texts, nodes, tags = []) {
  const p = [];
  if (!Array.isArray(texts) || !Array.isArray(nodes)) throw new Error('platformFontProblems: 배열이 아니다');
  if (texts.length !== nodes.length) p.push(`그려진 글꼴 노드 ${nodes.length} ≠ 잰 노드 ${texts.length}`);
  let runs = 0; let glyphs = 0;
  const n = Math.min(texts.length, nodes.length);
  for (let i = 0; i < n; i += 1) {
    const tag = tags[i] || `#${i}`;
    const text = String(texts[i] ?? '');
    const rs = nodes[i].runs || [];
    if (text.trim() && !rs.length) p.push(`그려진 글꼴 런 0 — ${tag} 「${text}」`);
    for (const r of rs) {
      runs += 1; glyphs += r.glyphCount || 0;
      if (r.isCustomFont !== true || typeof r.familyName !== 'string' || !r.familyName.startsWith(PLATFORM_FAMILY_PREFIX)) {
        p.push(`그려진 글꼴 ${r.familyName}(${r.isCustomFont ? 'custom' : 'system'})×${r.glyphCount} ≠ ${PLATFORM_FAMILY_PREFIX}*(custom) — ${tag} 「${text}」`);
      }
    }
  }
  return { problems: p, runs, glyphs };
}
