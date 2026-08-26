/**
 * ★★**장별 렌더 형태를 기계가 든다** (2026-08-25 · 지시 `0090` 조건 1).
 *
 * ★**왜** — `0089` 에서 `14g` 니들이 틀렸다. **낭독 모드는 본문을 두 줄로 나누는데**
 *   (「불 기운이」/「몰려 있어요」) **붙인 형태**로 니들을 썼다.
 *   ⚠️ 그런데 **직전 판 `Q3` 은 나눈 형태로 옳게 썼다** —
 *   ★★**사람의 기억은 사본이다**(그 회차엔 맞고 다음 회차에 조용히 틀린다).
 *   ⇒ **형태 지식을 사람이 아니라 기계가 든다.**
 *
 * ★**컴프에서 파생한다**(조건 1ⓐ) — 손으로 「`14g` 는 두 줄」이라고 적으면 그것도 사본이다.
 *   신호는 **글자 크기**다: 낭독 모드는 46px 라 한 문장이 **여러 텍스트 노드로 쪼개진다**.
 *
 * ⚠️ **이 도구가 보는 것 / 안 보는 것**:
 *   - **본다**: 아트보드의 **최대 font-size** 와 **텍스트 노드 목록**.
 *   - **안 본다**: 실제 브라우저 줄바꿈(폭·폰트 로딩) · CSS 로 숨겨진 노드.
 *   ★**임계값은 관측이지 법이 아니다** — 지금 컴프에서 46 ↔ 24 로 갈리고, 그 사이를 잡았다.
 */
import { artboardIds, extractArtboard } from './comp-mirror-diff.mjs';

/**
 * ★**쪼개는 장의 문턱** — 지금 컴프 실측: 낭독 `14g` **46px** · 카드면 `14c` **24px** · 주석 `14b` **14px**.
 *   ⚠️ **둘 사이**에 두되, 새 크기가 오면 **이 수를 다시 재야 한다**(`S3` 가 그 사실을 든다).
 */
export const SPLIT_FONT_PX = 40;

/** 아트보드의 텍스트 노드(중복 제거 · 순서 보존). */
export function textNodes(live, art) {
  const s = extractArtboard(live, art) || '';
  return [...new Set(s.replace(/<[^>]+>/g, '\n').split('\n').map((x) => x.trim()).filter((x) => x.length > 1))];
}

/**
 * 장의 렌더 형태 — **컴프에서 파생**한다.
 * @returns {{art:string, maxFont:number, splits:boolean, nodes:string[]}}
 */
export function artboardShape(live, art) {
  const s = extractArtboard(live, art) || '';
  const sizes = [...s.matchAll(/font-size:(\d+)px/g)].map((m) => Number(m[1]));
  const maxFont = sizes.length ? Math.max(...sizes) : 0;
  return { art, maxFont, splits: maxFont >= SPLIT_FONT_PX, nodes: textNodes(live, art) };
}

/** 전수 — 쪼개는 장이 몇이나 되나(0 이어도 찍는다). */
export function shapes(live) {
  return artboardIds(live).map((a) => artboardShape(live, a));
}

/**
 * ★★**니들을 사람이 기억해서 쓰지 않게 한다**(조건 1ⓑ).
 *
 * 문장을 주면 **그 장에 실제로 있는 형태**로 돌려준다 —
 *   · 통째로 있으면 `[문장]`
 *   · 쪼개져 있으면 **그 조각들**(`['불 기운이', '몰려 있어요']`)
 *   · **어느 쪽으로도 없으면 `null`** — ★**지어내지 않는다**(그 자체가 신호다).
 *
 * @returns {string[]|null}
 */
export function needleFor(live, art, sentence) {
  const nodes = textNodes(live, art);
  const want = String(sentence).replace(/\s+/g, '');
  if (nodes.some((n) => n === sentence)) return [sentence];
  // 인접 노드를 이어 붙여 그 문장이 되는 구간을 찾는다(쪼개진 형태).
  for (let i = 0; i < nodes.length; i += 1) {
    let acc = '';
    for (let j = i; j < nodes.length && acc.length <= want.length; j += 1) {
      acc += nodes[j].replace(/\s+/g, '');
      if (acc === want) return nodes.slice(i, j + 1);
    }
  }
  // 통째로 **포함**하는 노드가 있으면 그 노드를 쓴다(더 긴 문장의 일부).
  const host = nodes.find((n) => n.replace(/\s+/g, '').includes(want));
  return host ? [host] : null;
}

/**
 * ★**니들이 그 장의 형태를 어겼나**(조건 1ⓒ).
 *
 * 「쪼개는 장인데 **붙인 형태**를 썼다」가 정확히 `0089` 의 결함이다.
 * @returns {{art:string, needle:string, why:string, suggest:string[]}[]}
 */
export function shapeViolations(live, entries) {
  const out = [];
  for (const e of entries || []) {
    if (!e || !e.art || !e.needle) continue;
    /* ⚠️ 없는 장이면 `extractArtboard` 가 **던진다**(「모르면 터진다」). 여기서는 **형태**를 보는 축이라
     *   장 부재는 **다른 축의 일**이다(`comp-coverage-matrix` 가 든다) — 던지지 말고 넘긴다.
     *   ★그렇다고 **조용히 넘기지 않는다**: 넘긴 것은 `skippedUnknownArt` 로 센다. */
    let nodes;
    try { nodes = textNodes(live, e.art); } catch { out.unknownArt = (out.unknownArt || 0) + 1; continue; }
    if (nodes.includes(e.needle)) continue;                 // 그대로 있으면 문제없다
    const forms = needleFor(live, e.art, e.needle);
    if (!forms) continue;      // 아예 없는 것은 **다른 축**(부재 니들일 수 있다) — 여기선 판정 안 한다
    out.push({
      art: e.art, needle: e.needle, suggest: forms,
      why: forms.length > 1
        ? `${e.art} 는 문장을 ${forms.length}조각으로 나눠 그린다 — 붙인 형태는 못 잡는다`
        : `${e.art} 의 실제 노드는 「${forms[0]}」 다 — 부분 문자열로는 노드가 안 맞는다`,
    });
  }
  return out;
}

/**
 * ★**같은 지식이 필요한 다른 자리**(조건 1ⓓ) — **읽어서 등재**한다.
 *   ⚠️ 자동 탐지가 아니다. 「목록에 없다」는 「그런 자리가 없다」가 아니다.
 */
/**
 * ★**상태 어휘는 한 자리에만 둔다** — `S7` 이 이 목록을 **손으로 베껴** 갖고 있다가
 *   새 상태(`안 쓴다`)를 쓰자 깨졌다. ★**같은 형태를 이 회차에만 세 번 만났다**
 *   (`order-conflict VERDICTS` · 여기 · `bridge-round` 면제 어휘). **사본은 썩는다.**
 */
export const CONSUMER_STATUS = Object.freeze([
  '이미 안다', '⚠️미확인', '⚠️**안 쓴다 — 그래서 덜 센다**',
  /* ★2026-08-26 신설 — 「안 쓴다」에서 **고쳐서** 넘어온 자리를 담는다(지시 `0094` 조건 2).
   *   ⚠️ **「이미 안다」로 넣지 않는다** — 그건 「원래부터 알았다」이고 이건 **이 회차에 고친 것**이다.
   *   ★두 상태를 한 칸에 넣으면 「우리가 언제 무엇을 고쳤나」가 이력에서 사라진다. */
  '★**2026-08-26 부터 쓴다**(고쳤다)',
]);

export const OTHER_CONSUMERS = Object.freeze([
  {
    at: 'tools/citation-deps.mjs — 인용 축',
    needs: '두 줄로 나뉜 문장을 한 줄과 대조',
    status: '이미 안다',
    why: '★`nodeOnly` 가 **노드 단위로는 안 잡힌다**를 명시하고 `D2` 가 그 사실을 뮤테이션으로 든다 — '
      + '「`14b` 두 줄 ↔ `14e` 한 줄」이 그 축이 처음부터 다룬 문제다(감독 예상 「가」의 자리)',
  },
  {
    at: 'tools/template-literal.mjs — 틀 ↔ 값',
    needs: '쪼개진 조각도 같은 틀로 볼 것',
    status: '이미 안다',
    why: '`14g` 「다섯 중 셋이」를 **별도 등재**하고 사유에 「낭독 모드가 두 줄로 나눠 그린다」를 적어 뒀다',
  },
  {
    at: 'tools/comp-block-coverage.mjs — 블록 소유',
    needs: '앵커 문장이 쪼개져 있으면 못 찾음',
    status: '이미 안다',
    why: '★**2026-08-25 읽어서 확인**(지시 `0092` 조건 3) — 정규화 목록에 **「노드 분할」**이 명시돼 있고, '
      + '`:148` 이 「컴프와 제품이 **같은 방식으로 노드를 쪼갠다**」에 기대는 축임을 적고 `정규화-정확` 상한까지 걸어 뒀다',
  },
  {
    at: 'tools/comp-coverage-matrix.mjs — 화면 커버리지',
    needs: '아트보드 텍스트 노드 ↔ i18n 값 대조',
    status: '★**2026-08-26 부터 쓴다**(고쳤다)',
    why: '옛 상태: `texts.filter((t) => values.has(t))` 로 **노드 통째 일치**만 봐서 '
      + '쪼개는 장에서 **어느 조각도 i18n 값과 안 맞았다** — 「라벨 0」이 「그 장에 카피가 없다」로 읽혔다. '
      + '⇒ `joinedLabels()` 로 **인접 노드 창(≤4 · 공백/붙임 두 방식)**을 이어 붙여 한 번 더 본다(지시 `0094` 조건 2). '
      + '★**전후 실측**: 판정(상태) 이동 **0건** · 라벨/증거만 **+4**(`8b` 11→12 · `4b` 10→12 · `1d` 36→37). '
      + '넓힌 넷은 `태어난 시 (선택)` ×3 과 `먼저, 당신을 알려주세요` 하나다. '
      + '⚠️★**`0093` 이 적은 「15건」은 재현되지 않았다** — 그 수를 낸 명령이 안 적혀 있었고(`RULES` 10), '
      + '네 조합(창/전문 × 새 정본/옛 정본)을 돌려도 **분포가 안 맞는다**(`_workspace/0095/boundary-probe*.mjs`). '
      + '★**측정기를 안 적은 수는 다음 회차가 검증할 수 없다.** '
      + '⚠️**상한**: 창 밖(멀리 떨어진 조각)은 여전히 못 본다 · 인접의 정의는 문서 순서다',
  },
]);
