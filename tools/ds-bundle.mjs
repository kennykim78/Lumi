/**
 * **디자인 시스템 번들 생성기** — 저장소가 정본, 디자인은 카드를 읽는다 (지시 `0208` 조건 2).
 *
 * ★**왜 기계가 만드나** — 공유 넷(슬롯 43 · 걸음 순서 · 트레이스 층 · 컴포넌트 8종)은 지금까지
 *   「디자인 파일이 정본 · 09장이 받아 적음」이었다. 그 방향을 뒤집으면 **09·11장이 바뀔 때 카드가
 *   따라와야** 한다 — 손으로 그리면 다음 개정에서 갈라진다. 그래서 **표에서 뽑는다.**
 *
 * 원본 넷(이것 말고는 아무것도 안 읽는다):
 *   ① `.Lumi_doc/spec-v2/09-domain-experience-projection.md` §1 걸음 뼈대 · §2 슬롯 43
 *   ② `.Lumi_doc/spec-v2/11-reason-trace.md` §1 층 여섯
 *   ③ `.Lumi_doc/spec-v2/08-tarot-situation-model.md` §6 `trace.tarot`(+ §7 `final`)
 *   ④ `_comp-import/live-Lumi-v2.dc.html` turn-3 — 컴포넌트 8종 **마크업 기계 추출**(손 그림 0)
 *
 * ⚠️★**안 보는 것**(관측 대상 명시):
 *   · 카드가 **예쁜지**·컴프와 픽셀이 같은지 — 안 본다(마크업을 그대로 옮길 뿐이다).
 *   · 09장 §2 에는 **`면` 칸이 없다** — 면은 §1 에 있다. 그래서 슬롯의 면은 **이름·비고에서 읽히는 것만**
 *     채우고 나머지는 `—` 로 두고 **그 수를 찍는다**. ⛔추론해서 채우지 않는다(지어낸 칸이 표가 된다).
 *   · 추출 실패한 컴포넌트는 **「없음」으로 카드에 적는다**(조용히 빠지지 않게) · 그 수도 찍는다.
 *
 * 결정론: 같은 원본 → **바이트 동일**. 시계·난수 0(생성 시각을 안 적는다 — 적으면 매번 달라진다).
 *
 *   node tools/ds-bundle.mjs [--out=design-system] [--check]
 *     --check : 파일을 쓰지 않고 **현 번들과 바이트가 같은지**만 본다(게이트용 · 다르면 exit 1)
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (...p) => readFileSync(join(ROOT, ...p), 'utf8');

/** 카드 그룹 넷 — 이름은 `/design-sync` 의 `@dsCard group=` 값이 된다. */
export const GROUPS = Object.freeze(['Slots', 'Steps', 'Trace', 'Report', 'Components']);

/** 생성물 머리말 — ★「이 파일은 생성물」을 파일이 스스로 말한다(사람이 여기에 쓰면 다음 생성에 지워진다). */
const GENERATED = '이 파일은 `tools/ds-bundle.mjs` 가 만든 **생성물**입니다 — 손으로 고치지 마세요(다음 생성에 지워집니다).';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* ── 09장 §1 · §2 ─────────────────────────────────────────────────────── */

/** md 표 → 행 배열(셀 문자열). 표가 없으면 **터진다**(폴백으로 빈 표를 만들지 않는다). */
export function mdTable(md, headingStartsWith) {
  const i = md.indexOf(headingStartsWith);
  if (i < 0) throw new Error(`ds-bundle: 절을 못 찾았다 — ${headingStartsWith}`);
  const sec = md.slice(i).split('\n## ')[0];
  const rows = sec.split('\n').filter((l) => l.trim().startsWith('|'));
  if (rows.length < 3) throw new Error(`ds-bundle: 표가 없다 — ${headingStartsWith}`);
  const cells = (l) => l.split('|').slice(1, -1).map((s) => s.trim());
  return { head: cells(rows[0]), body: rows.slice(2).map(cells) };
}

/**
 * ★09장 §2 「슬롯 N ↔ 트레이스 필드」 절 제목 — **수를 빼고 고정된 부분으로** 찾는다(`0329`).
 *
 * ⚠️★사고: `0234-step-material`·`0220-branch-audit` 이 제목을 **수까지 통째로**(`## 2. 슬롯 44 ↔ …`)
 *   찾았다. `dbecaf0` 이 슬롯을 44 → 45 로 늘리며 제목을 고치자 두 자가 `절을 못 찾았다` 로 터져
 *   `node --test` 65 가 빨개졌다. 번들 생성기(`buildBundle`)는 `## 2. 슬롯` 앞머리만 찾아서 살았다.
 * ⇒ 절은 **`## 2.` 로 시작하고 `↔ 트레이스 필드` 를 담은 줄** 하나로 고른다.
 *   ⛔0 개·2 개 이상이면 던진다(모르면 터진다 — 첫 매치로 조용히 고르지 않는다).
 * ★수는 버리지 않는다 — 제목에서 **따로 읽어** `slotSection` 이 표를 센 수와 맞댄다.
 */
export const SLOT_HEADING = Object.freeze({ prefix: '## 2.', stable: '↔ 트레이스 필드' });

/** @returns {{ heading: string, declared: number }} heading = 제목 줄 전체 · declared = 제목의 N */
export function slotSectionHeading(md) {
  const hits = String(md).split('\n')
    .map((l) => l.replace(/\r$/, ''))
    .filter((l) => l.startsWith(SLOT_HEADING.prefix) && l.includes(SLOT_HEADING.stable));
  if (hits.length !== 1) {
    throw new Error(`ds-bundle: 슬롯 절 제목이 ${hits.length} 개다(1 이어야 한다) — 「${SLOT_HEADING.prefix} … ${SLOT_HEADING.stable}」`);
  }
  const m = hits[0].match(/^## 2\.\s*슬롯\s+(\d+)\s*↔ 트레이스 필드/);
  if (!m) throw new Error(`ds-bundle: 슬롯 절 제목에서 수를 못 읽었다 — ${hits[0].slice(0, 60)}`);
  return { heading: hits[0], declared: Number(m[1]) };
}

/** 제목의 수 ↔ 표를 센 수. ⛔어긋나면 던진다(조용히 한쪽을 믿지 않는다). */
export function assertSlotCount(declared, counted, where = '09장 §2') {
  if (!Number.isInteger(declared) || !Number.isInteger(counted) || declared !== counted) {
    throw new Error(`ds-bundle: ${where} 제목은 슬롯 ${declared} 인데 표를 세면 ${counted} — 한쪽이 낡았다`);
  }
  return counted;
}

/**
 * 09장 §2 표 — 제목을 고정 부분으로 찾고, **표를 센 슬롯 수 = 제목의 수** 를 단언한 뒤 돌려준다.
 * @param {(cell: string) => string[]} [expand] 첫 칸 → 슬롯 이름들(부르는 자의 펼치기 규칙 · 기본 `expandSlots`)
 */
export function slotSection(md, expand = expandSlots) {
  const { heading, declared } = slotSectionHeading(md);
  const t = mdTable(md, heading);
  const counted = t.body.reduce((n, r) => n + expand(r[0]).length, 0);
  assertSlotCount(declared, counted);
  return { ...t, heading, declared };
}

/**
 * 슬롯 이름 뽑기 + **범위 펼치기**. 09장 §2 는 두 곳에서 범위를 쓴다:
 *   `{q_couple1..4}`(한 이름 안의 범위) · `{p1}`…`{p5}`(두 이름 사이의 말줄임).
 * ⛔펼치지 않으면 43 이 37 로 세어진다 — 실측으로 확인한 자리다.
 */
export function expandSlots(cell) {
  const out = [];
  const raw = cell.match(/\{[^}]+\}/g) || [];
  for (const r of raw) {
    const range = r.match(/^\{([a-zA-Z_]+)(\d+)\.\.(\d+)\}$/);
    if (range) {
      for (let n = Number(range[2]); n <= Number(range[3]); n++) out.push(`{${range[1]}${n}}`);
      continue;
    }
    out.push(r);
  }
  // `{p1}`…`{p5}` — 말줄임(`…` 또는 `...`)이 두 이름 사이에 있으면 그 사이를 채운다.
  if (/[…]|\.\.\./.test(cell) && out.length === 2) {
    const a = out[0].match(/^\{([a-zA-Z_]+)(\d+)\}$/);
    const b = out[1].match(/^\{([a-zA-Z_]+)(\d+)\}$/);
    if (a && b && a[1] === b[1]) {
      out.length = 0;
      for (let n = Number(a[2]); n <= Number(b[2]); n++) out.push(`{${a[1]}${n}}`);
    }
  }
  return out;
}

/**
 * 슬롯의 **면** — ★09장 §2 에 **`면` 열이 생겼다**(`0210` 판정 ③ ⓑ). 그 칸을 **그대로 읽는다**.
 *
 * ⚠️★앞 판(`0208`)은 이 열이 없어서 **이름·비고에서 읽히는 것만** 채우고 나머지를 `—` 로 뒀다(18/43).
 *   그건 추론을 피한 것이지 옳은 값이 아니었다 — 이제 **원본이 말해 주므로 추론이 아예 없다.**
 * ⛔칸이 비면 `—` 다(지어내지 않는다).
 * @param {string} faceCell 09장 §2 표의 `면` 칸
 */
export function faceOfSlot(faceCell) {
  const v = String(faceCell || '').trim();
  return v || '—';
}

/**
 * **비고는 끝에서 읽는다.** ★열이 늘면 머리글 번호가 밀린다 —
 * 2026-09-08 `0214` 가 09장 §2 에 `조건 축` 열을 더하자 비고가 4 → 5 로 밀려 **축이 비고로 찍혔다**.
 * ⛔`조건 축` 은 카드에 안 넣는다(발주 `0214`: 예산의 자리이지 디자인이 읽을 것이 아니다).
 * ⇒ 고정 번호로 찾지 않고 **마지막 칸**을 쓴다. 회귀 잠금: `tools/measure/0216-guards.test.mjs` G3·G4.
 */
export const lastCell = (row) => row[row.length - 1] || '';

/**
 * 09장 §2 표 본문 → Slots 카드 행들(펼친 슬롯마다 한 줄) + 센 수.
 * ⚠️여기서 안 보는 것: 슬롯이 **옳은지** · 면이 맞는지 — 표가 말하는 것을 옮길 뿐이다.
 */
export function slotRowsOf(body) {
  const rows = [];
  let slots = 0;
  let faceKnown = 0;
  for (const r of body) {
    for (const n of expandSlots(r[0])) {
      slots += 1;
      const face = faceOfSlot(r[3]);
      if (face !== '—') faceKnown += 1;
      rows.push([n, r[1], r[2], face, lastCell(r)]);
    }
  }
  return { rows, slots, faceKnown };
}

/** 09장 §2-d 표 본문 → Report 카드 행들. 비고는 여기서도 **끝에서** 읽는다. */
export function reportRowsOf(body) {
  return body.map((r) => [(r[0].match(/\{[^}]+\}/) || ['?'])[0], r[1], r[2], lastCell(r)]);
}

/** 표 밑의 「**NN 전부 묶였다**」 선언 — **센 수와 맞대 본다**(선언 ↔ 실측 두 방향). */
export function declaredSlots(md) {
  const m = md.match(/\*\*(\d+)\s*전부 묶였다\*\*/);
  if (!m) throw new Error('ds-bundle: 09장 §2 의 「NN 전부 묶였다」 선언을 못 찾았다');
  return Number(m[1]);
}

/* ── 컴포넌트 8종 — v2 컴프에서 기계 추출 ─────────────────────────────── */

/**
 * `turn-3` 의 `<!-- n 이름 -->` 마다 한 덩어리. 다음 주석 직전까지가 그 컴포넌트다.
 * 실패는 **던지지 않고** `{ markup: null }` 로 돌려 카드가 「없음」을 적게 한다(조용히 빠지지 않게).
 */
export function extractComponents(comp) {
  const start = comp.indexOf('<section id="turn-3"');
  if (start < 0) throw new Error('ds-bundle: v2 컴프에 turn-3 이 없다');
  const sec = comp.slice(start).split('\n<section ')[0];
  const lines = sec.split('\n');
  const marks = [];
  lines.forEach((l, i) => {
    const m = l.match(/^\s*<!--\s*(\d+)\s+(.+?)\s*-->\s*$/);
    if (m) marks.push({ n: Number(m[1]), name: m[2], at: i });
  });
  const out = [];
  for (let i = 0; i < marks.length; i++) {
    const end = i + 1 < marks.length ? marks[i + 1].at : lines.length;
    const block = lines.slice(marks[i].at + 1, end).join('\n').trim();
    const badge = `id="K${marks[i].n}"`;
    out.push({
      n: marks[i].n,
      name: marks[i].name,
      // ★배지 id 가 그 덩어리 안에 있어야 **그 컴포넌트**다 — 없으면 추출 실패로 적는다.
      markup: block.includes(badge) ? block : null,
      why: block.includes(badge) ? '' : `배지 ${badge} 가 덩어리 안에 없다`,
    });
  }
  return out;
}

/* ── 카드 조립 ────────────────────────────────────────────────────────── */

const page = (group, title, subtitle, bodyHtml) => `<!-- @dsCard group="${group}" -->
<!-- ${GENERATED} -->
<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;background:#FBFAF7;color:#2B2A28;padding:28px 30px;">
  <div style="font-size:12px;font-weight:700;color:#5A6BC4;letter-spacing:0.04em;margin-bottom:8px;">${esc(group)}</div>
  <h1 style="font-size:21px;font-weight:600;letter-spacing:-0.02em;margin:0 0 6px;">${esc(title)}</h1>
  <div style="font-size:13px;color:#6E6A63;line-height:1.6;margin-bottom:20px;">${esc(subtitle)}</div>
${bodyHtml}
</div>
`;

const table = (head, rows) => `  <table style="border-collapse:collapse;font-size:12.5px;width:100%;max-width:980px;">
    <thead><tr>${head.map((h) => `<th style="text-align:left;background:#F6F4EF;color:#6E6A63;font-weight:700;padding:8px 10px;border:1px solid #E6E1D8;">${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>
${rows.map((r) => `      <tr>${r.map((c) => `<td style="padding:8px 10px;border:1px solid #E6E1D8;vertical-align:top;">${esc(c)}</td>`).join('')}</tr>`).join('\n')}
    </tbody>
  </table>
`;

/** 번들 파일 목록을 만든다(디스크에 안 쓴다 — `--check` 가 같은 함수를 쓴다). */
/**
 * 번들이 읽는 **원본 넷** — 여기 없는 것은 카드에 못 들어온다.
 * ★따로 뽑아 둔 이유: **「무엇이 카드에 닿는가」를 값으로 물을 수 있게**(`0216` 조건 4-c).
 *   원본을 갈아 끼워 번들 바이트가 안 움직이면 **그 원본은 안 닿는 것**이다(글자 검색이 아니라 출처로 판정).
 */
export function readSources() {
  return {
    md09: read('.Lumi_doc', 'spec-v2', '09-domain-experience-projection.md'),
    md11: read('.Lumi_doc', 'spec-v2', '11-reason-trace.md'),
    md08: read('.Lumi_doc', 'spec-v2', '08-tarot-situation-model.md'),
    comp: read('_comp-import', 'live-Lumi-v2.dc.html'),
  };
}

/** @param {ReturnType<typeof readSources>} [src] 원본 갈아 끼우기(기본은 디스크). */
export function buildBundle(src = readSources()) {
  const { md09, md11, md08, comp } = src;
  const files = [];
  const stats = { slots: 0, slotsDeclared: 0, faceKnown: 0, steps: 0, reportSlots: 0, components: 0, componentsMissing: 0 };

  /* ① Slots — 09장 §2 표 그대로 + 펼친 슬롯 이름 + (읽히는 것만) 면 */
  /* ⚠️★절 제목의 수(「슬롯 43」)는 **낡을 수 있다** — RC15 가 `{daeun}` 을 더해 44 가 됐는데
   *   제목은 43 그대로였다(실측 `0210`). ⇒ 제목이 아니라 **표를 세고**, 표 밑의 **선언**과 맞대 본다.
   * ★`0329` — 이제 제목의 수도 **표와 맞댄다**(`slotSection` · 어긋나면 던진다). 제목은 수를 빼고 찾는다. */
  const t2 = slotSection(md09);
  stats.slotsDeclared = declaredSlots(md09);
  /* ⚠️★비고는 **끝에서** 읽는다 — 이유와 잠금은 `slotRowsOf`·`lastCell` 머리말에. */
  const { rows: slotRows, slots, faceKnown } = slotRowsOf(t2.body);
  stats.slots = slots;
  stats.faceKnown = faceKnown;
  files.push({
    path: 'slots/slots.html',
    body: page('Slots', `슬롯 ${stats.slots}`,
      `09장 §2 「슬롯 ↔ 트레이스 필드」 표에서 기계 추출(면 칸 포함 · 선언 ${stats.slotsDeclared} ↔ 실측 ${stats.slots} · 면 ${stats.faceKnown}/${stats.slots}).`,
      table(['슬롯', '출처 필드', '종류', '면', '비고'], slotRows)),
  });

  /* ② Steps — 09장 §1 걸음 뼈대. 면 칸이 빈 행은 **바로 위 면에 이어진다**(md 표의 관례). */
  const t1 = mdTable(md09, '## 1. 걸음 뼈대');
  const byFace = [];
  let cur = null;
  for (const r of t1.body) {
    const face = r[0].replace(/\*/g, '').trim();
    if (face) { cur = { face, rows: [] }; byFace.push(cur); }
    if (!cur) throw new Error('ds-bundle: 첫 행에 면이 없다 — 표 모양이 바뀌었다');
    cur.rows.push([r[1], r[2], r[3]]);
  }
  /* ★리포트 면은 **걸음이 0** 이다(09장 §2-c) — 표에 행이 없다는 사실 자체가 카드다.
   *   ⛔행이 없다고 카드를 빼면 「0걸음」이 안 보인다. */
  byFace.push({ face: '리포트', rows: [] });
  const slug = { '오늘': 'today', '궁합·친구·연인·직장': 'pair', '보드(n인)': 'board', '리포트': 'report' };
  for (const f of byFace) {
    const s = slug[f.face];
    if (!s) throw new Error(`ds-bundle: 모르는 면 — ${f.face}(슬러그 표를 고쳐라)`);
    stats.steps += 1;
    files.push({
      path: `steps/${s}.html`,
      body: page('Steps', `${f.face} — 걸음 ${f.rows.length}`,
        f.rows.length ? '09장 §1 「걸음 뼈대」에서 기계 추출. 걸음 수는 불변입니다.'
          : '09장 §2-c — 리포트 면은 걸음이 0 입니다(읽는 면). 행이 없다는 사실을 카드로 남깁니다.',
        f.rows.length ? table(['걸음', '여는 층(11장)', '도구'], f.rows)
          : '  <div style="font-size:13px;color:#8C877F;">걸음 0 — 이 면에는 액션 걸음이 없습니다.</div>\n'),
    });
  }

  /* ③ Trace — 11장 §1 층 여섯 + 08장 §6 `tarot` + §7 `final` */
  const block = (md, mark) => {
    const i = md.indexOf(mark);
    if (i < 0) throw new Error(`ds-bundle: 코드블록을 못 찾았다 — ${mark}`);
    const s = md.indexOf('```', i);
    const e = md.indexOf('```', s + 3);
    if (s < 0 || e < 0) throw new Error(`ds-bundle: 코드블록이 안 닫혔다 — ${mark}`);
    return md.slice(md.indexOf('\n', s) + 1, e).replace(/\s+$/, '');
  };
  const pre = (code) => `  <pre style="background:#F6F4EF;border:1px solid #E6E1D8;border-radius:10px;padding:14px 16px;font-size:12px;line-height:1.6;overflow:auto;">${esc(code)}</pre>\n`;
  files.push({
    path: 'trace/layers.html',
    body: page('Trace', '트레이스 층',
      '11장 §1(층 여섯 · 이름 고정) + 08장 §6(tarot) 에서 기계 추출. 층 이름을 바꾸면 09장 슬롯이 같이 움직입니다.',
      `${pre(block(md11, '## 1. 층 여섯'))}  <div style="font-size:13px;color:#6E6A63;margin:18px 0 8px;font-weight:600;">08장 §6 — trace.tarot(선택이 있을 때만)</div>\n${pre(block(md08, '## 6. T6'))}`),
  });

  /* ③-b Report — 09장 §2-d 의 `{r_*}` 12(리포트 면은 **걸음 0**이라 걸음 슬롯 44 를 안 쓴다) */
  const t2d = mdTable(md09, '## 2-d.');
  // ⚠️여기도 같다 — `조건 축` 열이 끼어들어 비고가 밀렸다. **끝에서 센다**(`reportRowsOf`).
  const repRows = reportRowsOf(t2d.body);
  stats.reportSlots = repRows.length;
  files.push({
    path: 'report/slots.html',
    body: page('Report', `리포트 면 슬롯 ${repRows.length}`,
      '09장 §2-d 에서 기계 추출. 리포트 면은 걸음 0 · 액션 0 · 도구 0 — 층을 순서대로 펼치는 자리만 있습니다. 저장된 트레이스를 읽으므로 저장 당시 없던 층은 섹션째 없습니다.',
      table(['슬롯', '출처 층', '종류', '비고'], repRows)),
  });

  /* ④ Components — v2 컴프 turn-3 에서 마크업 기계 추출 */
  const comps = extractComponents(comp);
  for (const c of comps) {
    stats.components += 1;
    if (!c.markup) stats.componentsMissing += 1;
    files.push({
      path: `components/${String(c.n).padStart(2, '0')}-K${c.n}.html`,
      body: page('Components', `${c.n} ${c.name}`,
        c.markup ? 'RC13-A 3판 · Lumi v2 구조.dc.html turn-3 에서 마크업 그대로 추출(손 그림 0).'
          : `추출 실패 — ${c.why}`,
        c.markup ? `${c.markup}\n` : '  <div style="font-size:13px;color:#B5738A;">없음 — 이 컴포넌트의 마크업을 컴프에서 못 뽑았습니다.</div>\n'),
    });
  }

  /* README — 번들이 무엇인지 · 무엇을 안 보는지 */
  files.push({
    path: 'README.md',
    body: `# Lumi v2 Design System — 번들(생성물)\n\n> ${GENERATED}\n\n`
      + `- 카드 **${files.length}** · 그룹 ${GROUPS.join(' · ')}\n`
      + `- 슬롯 **${stats.slots}**(09장 §2 선언 ${stats.slotsDeclared} · 면 채워짐 ${stats.faceKnown}) · 걸음 카드 **${stats.steps}** · 리포트 슬롯 **${stats.reportSlots}** · 컴포넌트 **${stats.components}**(추출 실패 ${stats.componentsMissing})\n`
      + '- 원본: `spec-v2/09`(§1·§2·**§2-d**) · `spec-v2/11`(§1) · `spec-v2/08`(§6) · `_comp-import/live-Lumi-v2.dc.html`(turn-3)\n\n'
      + '⚠️**이 번들이 정본**입니다 — 디자인은 이 카드를 읽습니다. 09·11장이 바뀌면 `node tools/ds-bundle.mjs` 를 다시 돌리세요.\n\n'
      + '⚠️**안 보는 것**: 카드가 예쁜지 · 컴프와 픽셀이 같은지 · 09장 §2 에 없는 「면」을 채우는 것(읽히는 것만 채웁니다).\n',
  });
  return { files, stats };
}

function main() {
  const outArg = (process.argv.find((a) => a.startsWith('--out=')) || '--out=design-system').split('=')[1];
  const check = process.argv.includes('--check');
  const { files, stats } = buildBundle();
  const dir = join(ROOT, outArg);

  if (check) {
    const bad = [];
    const seen = new Set();
    for (const f of files) {
      seen.add(f.path.replace(/\\/g, '/'));
      const p = join(dir, f.path);
      if (!existsSync(p)) { bad.push(`없다: ${f.path}`); continue; }
      if (readFileSync(p, 'utf8') !== f.body) bad.push(`다르다: ${f.path}`);
    }
    const onDisk = [];
    const walk = (d) => {
      if (!existsSync(d)) return;
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const p = join(d, e.name);
        if (e.isDirectory()) walk(p);
        else onDisk.push(relative(dir, p).replace(/\\/g, '/'));
      }
    };
    walk(dir);
    for (const p of onDisk) if (!seen.has(p)) bad.push(`번들에 없는 파일: ${p}`);
    console.log(`ds-bundle --check · 카드 ${files.length} · 디스크 ${onDisk.length} · 어긋남 ${bad.length}`);
    if (bad.length) console.log(bad.map((b) => `  - ${b}`).join('\n'));
    process.exit(bad.length ? 1 : 0);
  }

  // ★생성기는 자기 산출 디렉터리를 **통째로 다시 쓴다** — 손으로 더한 파일이 남으면 정본이 둘이 된다.
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  for (const f of files) {
    const p = join(dir, f.path);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, f.body, 'utf8');
  }
  console.log(`ds-bundle → ${outArg}`);
  console.log(`  카드 ${files.length}(README 포함) · 그룹 ${GROUPS.length}`);
  console.log(`  슬롯 ${stats.slots} · 면 읽힘 ${stats.faceKnown} · 걸음 카드 ${stats.steps} · 컴포넌트 ${stats.components}(추출 실패 ${stats.componentsMissing})`);
}

if (isMain(import.meta.url)) main();
