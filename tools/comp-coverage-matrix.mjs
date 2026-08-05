/**
 * 컴프 **커버리지 매트릭스** — 아트보드 순회(2026-08-05 신설).
 *
 * ★왜 필요한가 — 기존 매핑표(`lumi-comp-mirror-map.md`)는 **미러 → 아트보드** 한 방향뿐이다.
 *   행이 미러이므로 **코드가 없으면 행 자체가 없다.** 그 결과 라이브에 `13a~13k`·`14a~14h`
 *   19개가 도착해 있었는데도 어느 표에도 나타나지 않았고, "시안이 없다"고 판단해
 *   이미 있는 시안을 다시 발주했다(중복 요청 `15a~` → 폐기).
 *
 *   V6-6 이 요구한 방향이 정확히 이것이다 — **컴프 순회가 시작점이고, 구현 대응 유무를 표기한다.**
 *   규약은 문서에 있었고 만들지 않았다. 이 파일이 그 규약이다.
 *
 * 재는 것 = 라이브 아트보드 **전수**를 행으로, 각 행에 미러·바인드·owner·상태.
 *
 * ⚠️ **이 검사가 보지 않는 것**(상위 조항 — 관측 대상을 먼저 적는다):
 *   · 픽셀·레이아웃 충실도를 안 본다. 그건 `comp-mirror-diff`(선언 축)·실렌더 캡처가 본다.
 *   · 상태(`ART_STATUS`)는 **사람이 선언한다.** 기계는 선언을 검증할 뿐 스스로 분류하지 않는다.
 *     아래 EVIDENCE 축으로 자동 분류를 시도했다가 **기각했다** — 임계값이 존재하지 않는다:
 *       미이식군 `9b` 3일치/11텍스트(27%) ↔ 미구현군 `11b`… 가 아니라 `14e` 2/12(17%)로 겹친다.
 *       `13a`·`13c`("오늘")·`13d`("수비학")·`14e`("홈")·`14h`("호스트")는 **흔한 크롬 단어 충돌**이라
 *       비율만 보면 100% 로 뜬다. 비율을 믿었으면 미구현 5개가 구현됨으로 둔갑했다.
 *   · 따라서 EVIDENCE 는 **분류 근거가 아니라 선언의 부패 감지기**로만 쓴다(STALE-E 참조).
 *
 * 원자료 = 라이브 컴프 파일 · `i18n/ko.json` · `web/**.js` 소스. stdout 은 요약이다.
 *
 *   node tools/comp-coverage-matrix.mjs            # 표 + 요약
 *   node tools/comp-coverage-matrix.mjs --write    # .Lumi_doc/lumi-comp-coverage-matrix.md 갱신
 */
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { extractArtboard } from './comp-mirror-diff.mjs';
import { ART_MIRROR, renders } from './comp-block-coverage.mjs';
import { BLOCKS, appliesTo } from './comp-block-manifest.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const LIVE = join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html');

/**
 * 미러가 **없는** 아트보드의 상태 선언 — **소스 데이터**(손으로 관리 · 생성물 아님).
 *
 * status
 *   '미이식'      제품엔 구현돼 있으나 정적 미러를 안 만들었다 → 컴프 대조 축 **밖**이다.
 *                 (미러가 없으면 `comp-mirror-diff`·`comp-block-coverage` 어느 축도 이 화면을 안 본다.)
 *   '미구현'      제품에 대응 구현이 없다 = **E버킷**. 이 수가 이 표의 존재 이유다.
 *   'superseded'  다른 아트보드로 대체됐다(정본이 아니다). 지우지 않고 **표시**한다 — RC5-1 참조.
 *   '비화면'      화면이 아니라 사양 시안(마스코트 팔레트 등). E버킷에 세면 안 된다.
 *
 * impl — 그 구현이 사는 경로. **실재 검사 대상**이다(없으면 FAIL · "모르면 터진다").
 *        '미구현'은 impl 을 비운다(있으면 선언 모순 → FAIL).
 */
export const ART_STATUS = [
  // ── 미이식 — 구현은 있는데 미러가 없다(대조 축 밖) ─────────────────────
  { art: '6i', status: '미이식', impl: 'web/screens/share-sheet.js', note: '공유 시트' },
  { art: '4f', status: '미이식', impl: 'web/capture.js', note: '9:16 공유카드 — 캔버스 렌더라 DOM 미러가 원리적으로 불가' },
  { art: '9a', status: '미이식', impl: 'web/ui/feedback/toast.js', note: '토스트(피드백 계층)' },
  { art: '9b', status: '미이식', impl: 'web/ui/feedback/bottomSheet.js', note: '바텀시트 — 사람 저장' },
  { art: '9c', status: '미이식', impl: 'web/ui/feedback/confirmDialog.js', note: '확인 다이얼로그 — 파괴적 액션' },
  { art: '10a', status: '미이식', impl: 'web/ui/BirthPicker.js', note: '생년월일 · 접힘' },
  { art: '10b', status: '미이식', impl: 'web/ui/BirthPicker.js', note: '생년월일 · 패널 펼침' },
  { art: '10c', status: '미이식', impl: 'web/ui/BirthPicker.js', note: '온보딩 생일 패널' },
  { art: '11a', status: '미이식', impl: 'web/context.js', note: 'Context 칩(CW-C C-3)' },
  { art: '11b', status: '미이식', impl: 'web/chapter.js', note: '챕터 렌즈 5단(CW-C C-5) — 5단 라벨은 콘텐츠 팩이라 i18n 증거가 2/7' },
  { art: '11c', status: '미이식', impl: 'web/ui/discovery.js', note: '왜 이렇게 나왔나요 접기(C-2)' },
  { art: '11d', status: '미이식', impl: 'web/ui/discovery.js', note: '내일 예고(C-6) — 문구가 콘텐츠 팩이라 i18n 증거 0' },
  { art: '11e', status: '미이식', impl: 'web/ui/discovery.js', note: '앵커 문장(C-6)' },
  { art: '12a', status: '미이식', impl: 'web/recentMemory.js', note: '재계산 기억 · 점 있음(C-4) — 본문이 콘텐츠 팩이라 i18n 증거 0' },
  { art: '12b', status: '미이식', impl: 'web/recentMemory.js', note: '재계산 기억 · 미니(C-4)' },

  // ── superseded ────────────────────────────────────────────────────────
  { art: '6a', status: 'superseded', impl: 'web/screens/room-create.js', note: '→ 8a 가 정본(방 TTL 고지·수정 링크·호스트 배지가 8a 에만 있다 · RC5-1)' },

  // ── 비화면(사양 시안) ─────────────────────────────────────────────────
  { art: '2b', status: '비화면', impl: 'web/ui/mascot.js', note: '마스코트·폼 일러스트 사양 시트 — 화면이 아니다' },

  // ── 미구현 = E버킷 ────────────────────────────────────────────────────
  //   2026-07-28 재임포트로 **도착**했으나 코드가 없어 어느 표에도 안 나타났던 19개(+ 08-05 도착 2개).
  //   웨이브 배정(작업지시서 DW-2R): R1=13d · R2=13a·13b·13c·13e · R3=13f·13g
  //   R4=14a·14b·14c·14f·14g · R5=13h·13i · R6=13j·13k·14h·14d·14e·14i·14j
  { art: '13a', status: '미구현', impl: '', note: 'R2 오늘 리추얼 — 카드 덱' },
  { art: '13b', status: '미구현', impl: '', note: 'R2 — 플립 → 결과' },
  { art: '13c', status: '미구현', impl: '', note: 'R2 — 재방문 · 재선택 불가' },
  { art: '13d', status: '미구현', impl: '', note: 'R1 L1 리드 로테이션 — eyebrow 5종 + 이유 1줄' },
  { art: '13e', status: '미구현', impl: '', note: 'R2 — 질문 칩 + 건너뛰기' },
  { art: '13f', status: '미구현', impl: '', note: 'R3 카테고리 리추얼 — 두 사람의 카드 · 대기' },
  { art: '13g', status: '미구현', impl: '', note: 'R3 — 3·2·1 동시 플립' },
  { art: '13h', status: '미구현', impl: '', note: 'R5 L4 Reflection — 저녁 회수(답 3종 · 1탭 종결)' },
  { art: '13i', status: '미구현', impl: '', note: 'R5 — 주간 회고 · 30일 변화 서사' },
  { art: '13j', status: '미구현', impl: '', note: 'R6 보드 2차 — 참여 4소스' },
  { art: '13k', status: '미구현', impl: '', note: 'R6 — 취향 입력 시트' },
  { art: '14a', status: '미구현', impl: '', note: 'R4 보드 1차 — 3막 · 프로그레스 · Secret Queue' },
  { art: '14b', status: '미구현', impl: '', note: 'R4 — 플립 3박자(모션 사양)' },
  { art: '14c', status: '미구현', impl: '', note: 'R4 — Echo 캡션' },
  { art: '14d', status: '미구현', impl: '', note: 'R6 — Event(틀 1 + 내용 교체) · 3종 변형은 14j 로 도착' },
  { art: '14e', status: '미구현', impl: '', note: 'R6 — Replay 홈 버전 · 히스토리 행은 14i 로 도착' },
  { art: '14f', status: '미구현', impl: '', note: 'R4 — Completion · 봉인' },
  { art: '14g', status: '미구현', impl: '', note: 'R4 — 낭독 모드(우상단 "작게 보기" 토글)' },
  { art: '14h', status: '미구현', impl: '', note: 'R6 — 로스터 · 소스 배지' },
  // 2026-08-05 재임포트로 **도착**(turn-16 · +10,627B). 15 계열은 폐기로 결번 — 컴프가 머리말에 명시.
  { art: '14i', status: '미구현', impl: '', note: 'R6 — Replay 히스토리 목록 행(권유 톤 없음) · 14e 의 대기분' },
  { art: '14j', status: '미구현', impl: '', note: 'R6 — Event 카드 3종(같은 틀 · 문구만 교체) · 14d 의 대기분' },
];

export const STATUSES = ['구현됨', '미이식', '미구현', 'superseded', '비화면'];

/**
 * ★ 임계는 **측정값**이지 짐작이 아니다(2026-08-05 실측).
 *   미구현 19개의 i18n 라벨 일치 최대치 = **2**(`14e` 홈·오늘의 나 / `14h` 호스트·소 — 크롬 단어 충돌).
 *   그래서 3 이상이면 "선언은 미구현인데 제품이 그 문구를 그리고 있다" = 선언이 썩은 것으로 본다.
 *   근거: 불변 #2(노출 문자열 100% `t()` 경유) → 구현되면 그 화면 고유 문구가 i18n 에 들어온다.
 *   맹점: 문구가 **콘텐츠 팩**으로만 들어가면 이 축에 안 잡힌다(11b·11d·12a 가 실제로 그렇다).
 *         그래서 반대 방향(미이식인데 증거 0)은 FAIL 로 두지 않고 표에 수치로 남긴다.
 */
export const E_EVIDENCE_MAX = 2;

/** i18n 값 → 존재 여부(라벨 판정용). */
function i18nValues() {
  const set = new Set();
  const walk = (o) => { for (const v of Object.values(o || {})) { if (typeof v === 'string') set.add(v); else if (v && typeof v === 'object') walk(v); } };
  walk(JSON.parse(readFileSync(join(ROOT, 'i18n', 'ko.json'), 'utf8')));
  return set;
}

/** 제품 소스 전량(미러·테스트 제외) — 증거 축의 관측 범위. */
function productSources() {
  const dirs = ['screens', 'ui', 'ui/feedback'];
  const out = ['web/app.js', 'web/join.js', 'web/boardView.js'];
  for (const d of dirs) {
    const p = join(ROOT, 'web', d);
    if (!existsSync(p)) continue;
    for (const f of readdirSync(p)) {
      if (f.endsWith('.js') && !f.includes('.static.') && !f.includes('.test.')) out.push(`web/${d}/${f}`);
    }
  }
  for (const f of readdirSync(join(ROOT, 'web'))) {
    if (f.endsWith('.js') && !f.includes('.test.') && !out.includes(`web/${f}`)) out.push(`web/${f}`);
  }
  return out.filter((p) => existsSync(join(ROOT, p)));
}

/** 아트보드 안의 서로 다른 한글 텍스트. */
function textsOf(html) {
  const out = new Set();
  for (const m of html.matchAll(/>([^<>]*[가-힣][^<>]*)</g)) { const t = m[1].trim(); if (t) out.add(t); }
  return [...out];
}

/** 그 아트보드의 바인드 모듈 — 매니페스트 bind 앵커의 최빈 `src`, 없으면 규약 경로. */
function bindOf(art, mirrorPath) {
  const binds = BLOCKS.filter((b) => appliesTo(b, art) && b.owner === 'bind');
  if (!binds.length) return null;
  const tally = new Map();
  for (const b of binds) {
    const p = b.src || mirrorPath.replace('.static.js', '.js');
    tally.set(p, (tally.get(p) || 0) + 1);
  }
  return [...tally].sort((a, b) => b[1] - a[1])[0][0];
}

/**
 * @param {string} live 라이브 컴프 HTML
 * @param {typeof ART_STATUS} statusList 상태 선언 — 기본값은 등재본. 뮤테이션 테스트가 갈아끼운다.
 */
export function matrix(live, statusList = ART_STATUS) {
  const ids = [...live.matchAll(/<span id="(\d+[a-z])"/g)].map((m) => m[1]);
  const values = i18nValues();
  const bodies = productSources().map((p) => readFileSync(join(ROOT, p), 'utf8'));
  const byArt = new Map(statusList.map((s) => [s.art, s]));
  const rows = [];
  const fails = [];

  for (const art of ids) {
    let texts = [], labels = [], hits = [];
    try {
      const html = extractArtboard(live, art);
      texts = textsOf(html);
      labels = texts.filter((t) => values.has(t));
      hits = labels.filter((t) => bodies.some((b) => renders(b, t)));
    } catch (e) {
      // 프레임을 못 찾으면 **조용히 0 으로 세지 않는다** — 측정 불가를 측정값으로 쓰면 안 된다.
      fails.push(`${art} 아트보드 추출 실패: ${e.message}`);
    }
    const mirror = ART_MIRROR[art] || '';
    const decl = byArt.get(art);
    if (mirror && decl) fails.push(`${art} 이중 선언 — 미러가 있는데 ART_STATUS 에도 있다`);
    if (!mirror && !decl) {
      // ★ 이 게이트의 존재 이유. 라이브에 새 아트보드가 오면 **여기서 즉시 보인다.**
      fails.push(`${art} 미등재 — 라이브에 있는데 미러도 ART_STATUS 선언도 없다(신규 도착? → E버킷 분류 필요)`);
    }
    const status = mirror ? '구현됨' : (decl ? decl.status : '미등재');
    const impl = mirror ? bindOf(art, mirror) : (decl ? decl.impl : '');
    if (decl) {
      if (decl.status === '미구현') {
        if (decl.impl) fails.push(`${art} 선언 모순 — '미구현'인데 impl 이 있다(${decl.impl})`);
        if (hits.length > E_EVIDENCE_MAX) {
          fails.push(`${art} 선언 부패 — '미구현'인데 제품이 이 아트보드 문구 ${hits.length}건을 그린다`
            + `(상한 ${E_EVIDENCE_MAX}) → 구현이 끝난 것이면 상태를 갱신해라`);
        }
      } else if (!decl.impl) fails.push(`${art} '${decl.status}' 선언인데 impl 경로가 비었다`);
      else if (!existsSync(join(ROOT, decl.impl))) fails.push(`${art} impl 경로 부재: ${decl.impl}`);
    }
    if (mirror && !existsSync(join(ROOT, mirror))) fails.push(`${art} 미러 파일 부재: ${mirror}`);
    if (mirror && impl && !existsSync(join(ROOT, impl))) fails.push(`${art} 바인드 경로 부재: ${impl}`);
    rows.push({
      art, mirror, bind: impl || '', status,
      anchors: BLOCKS.filter((b) => appliesTo(b, art)).length,
      texts: texts.length, labels: labels.length, hits: hits.length,
      note: decl ? decl.note : '',
    });
  }

  // ── 반대 방향 — 아트보드 없는 미러(한 방향만 갖추면 이쪽이 안 보인다) ──
  const mapped = new Set(Object.values(ART_MIRROR));
  for (const f of readdirSync(join(ROOT, 'web', 'screens'))) {
    if (!f.endsWith('.static.js')) continue;
    const p = `web/screens/${f}`;
    if (!mapped.has(p)) fails.push(`고아 미러 — ${p} 에 대응하는 아트보드 선언이 없다(ART_MIRROR 미등재)`);
  }
  // ART_MIRROR 가 라이브에 없는 아트보드를 가리키는 경우(아트보드가 사라졌다).
  const liveSet = new Set(ids);
  for (const art of Object.keys(ART_MIRROR)) {
    if (!liveSet.has(art)) fails.push(`${art} — ART_MIRROR 가 가리키는 아트보드가 라이브에 없다(재임포트로 사라짐?)`);
  }
  return { rows, fails };
}

export function counts(rows) {
  const c = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  c['미등재'] = 0;
  for (const r of rows) c[r.status] = (c[r.status] || 0) + 1;
  return c;
}

const ORDER = (a, b) => {
  const n = (s) => [parseInt(s, 10), s.slice(String(parseInt(s, 10)).length)];
  const [an, al] = n(a.art), [bn, bl] = n(b.art);
  return an - bn || al.localeCompare(bl);
};

function render(rows, c, fails, live) {
  const total = rows.length;
  const lines = [
    '# 컴프 커버리지 매트릭스 — 아트보드 → 구현 (기계 산출)',
    '',
    '> ⚠️ **생성물이다.** 손으로 쓴 내용은 다음 생성 때 지워진다.',
    '> 갱신: `node tools/comp-coverage-matrix.mjs --write` · 상태 선언은 `tools/comp-coverage-matrix.mjs` 의 `ART_STATUS`.',
    '> 사고·판정 기록은 `.Lumi_doc/lumi-comp-extraction-incidents.md` 에.',
    '',
    '> **방향이 반대인 표가 하나 더 있다** — `lumi-comp-mirror-map.md`(미러 → 아트보드).',
    '> 한 방향만으로는 "미러 없는 아트보드"와 "아트보드 없는 미러"가 각각 한쪽에서만 보인다. 둘 다 둔다.',
    '',
    `**아트보드 ${total}개** — 구현됨 ${c['구현됨']} · 미이식 ${c['미이식']} · **미구현(E버킷) ${c['미구현']}**`
      + ` · superseded ${c['superseded']} · 비화면 ${c['비화면']}`,
    '',
    '`증거` = 이 아트보드의 한글 텍스트 중 i18n 값과 일치하는 것(라벨) / 그중 제품 소스가 실제로 그리는 것.',
    '**분류 근거가 아니다** — 흔한 크롬 단어가 충돌해 미구현 아트보드도 1~2건이 뜬다(실측 최대 2).',
    '선언 부패 감지에만 쓴다(미구현인데 3건 이상 → FAIL).',
    '',
    '| 아트보드 | 상태 | 미러 | 바인드/구현 | 앵커 | 증거(일치/라벨/텍스트) | 비고 |',
    '|---|---|---|---|---|---|---|',
    ...[...rows].sort(ORDER).map((r) => `| \`${r.art}\` | ${r.status === '미구현' ? '**미구현(E)**' : r.status} `
      + `| ${r.mirror ? `\`${r.mirror.replace('web/screens/', '')}\`` : '—'} `
      + `| ${r.bind ? `\`${r.bind.replace('web/', '')}\`` : '—'} | ${r.anchors || '—'} `
      + `| ${r.hits}/${r.labels}/${r.texts} | ${r.note || '—'} |`),
    '',
    fails.length ? `**${fails.length} FAIL**\n\n${fails.map((f) => `- ${f}`).join('\n')}` : '**FAIL 0.**',
    '',
    // 관측 창은 **바이트로** 적는다 — 라이브(MCP `list_files`)가 바이트로 크기를 보고하므로
    // 같은 단위여야 "스냅샷이 라이브와 같은가"를 눈으로 대조할 수 있다(chars 로 적으면 못 댄다).
    `> 관측 창: 라이브 스냅샷 \`_comp-import/live-Yeona-Redesign.dc.html\` · **${Buffer.byteLength(live, 'utf8').toLocaleString('en-US')} B** · 아트보드 ${rows.length}.`,
    '> 라이브가 갱신되면 재임포트 후 이 표를 다시 생성해야 한다 — 스냅샷 밖의 신규 아트보드는 이 표에도 없다.',
    '',
  ];
  return lines.join('\n');
}

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const live = readFileSync(LIVE, 'utf8');
  const { rows, fails } = matrix(live);
  const c = counts(rows);
  if (process.argv[2] === '--write') {
    const dest = join(ROOT, '.Lumi_doc', 'lumi-comp-coverage-matrix.md');
    writeFileSync(dest, render(rows, c, fails, live), 'utf8');
    console.log(`매트릭스 기록 → ${dest} (${rows.length} 아트보드)`);
  } else {
    for (const r of [...rows].sort(ORDER)) {
      console.log(`  ${r.art.padEnd(4)} ${r.status.padEnd(11)} ${(r.mirror.replace('web/screens/', '') || '—').padEnd(29)}`
        + ` ${(r.bind.replace('web/', '') || '—').padEnd(26)} 증거 ${String(r.hits).padStart(2)}/${String(r.labels).padStart(2)}/${String(r.texts).padStart(2)}`);
    }
  }
  console.log(`\n아트보드 ${rows.length} — 구현됨 ${c['구현됨']} · 미이식 ${c['미이식']} · 미구현(E버킷) ${c['미구현']}`
    + ` · superseded ${c['superseded']} · 비화면 ${c['비화면']}`);
  for (const f of fails) console.log(`  FAIL ${f}`);
  console.log(fails.length ? `\n${fails.length} FAIL` : '\n통과 — 미등재 0');
  process.exit(fails.length ? 1 : 0);
}
