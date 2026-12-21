#!/usr/bin/env node
/**
 * **옛 셀을 트레이스 위에 놓는다** — 13장 이식 설계의 자 (지시 `0198` 조건 1·2)
 *
 * ── ★무엇을 세는가(관측 대상을 먼저 적는다) ──────────────────────────────
 *   **셀 = `content/ko/*.json` 의 리프 문자열 중 한글이 한 글자라도 든 것.**
 *   `id`·`band`·`persona`·`reason`·`rhythm` 같은 슬러그는 **축·키**지 셀이 아니다 —
 *   손으로 키 목록을 적지 않고 **구조로**(한글 유무) 가른다. 빠뜨릴 자리가 없게.
 *   ⇒ 제외 버킷 셋을 **따로 세서 찍는다**: `_comment`/`_seam`(주석) · `legal`(법률 문서) · `push`(네이티브 seam).
 *
 * ── 판정 넷 (발주 §조건 1) ───────────────────────────────────────────────
 *   **A** 그대로 이식 — 슬롯 · 트레이스 필드 · 조건 **셋 다** 있다.
 *   **B** 조건 바꿔 이식 — 슬롯은 있는데 **옛 축이 트레이스에 없다**(새 조건은 감독 자리 · 후보만).
 *   **C** 이식 불가 — **문장이 판단을 만든다**(헌법 제4조) · 근거 필드가 아예 없다.
 *   **D** 슬롯 없음 — 09장 43 에 자리가 없다. ★그게 발견이다(RC13 이 안 그린 화면).
 *
 * ── ⚠️이 자가 **안 보는 것** ────────────────────────────────────────────
 *   · 문장의 **품질**(골든·L7 이 본다) · vi 팩(ko 만 센다 · vi 는 [VI-TODO] 스텁이 섞여 있다) ·
 *   · 「이 매핑이 옳은가」 — 규칙표는 **코드 트랙의 제안**이다. 감독이 §조건 1 판정으로 확정한다.
 *   · 셀 **내용**을 읽지 않는다 — 경로와 축으로만 가른다(내용 판정은 사람 일이다).
 *
 * 사용: `node tools/measure/0198-cell-map.mjs [--out=_workspace/0198]`
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { isMain } from '../_is-main.mjs';

const arg = (k, d) => { const m = process.argv.find((a) => a.startsWith(`--${k}=`)); return m ? m.slice(k.length + 3) : d; };
const OUT = arg('out', '_workspace/0198');
const HANGUL = /[가-힣]/;

/* ══ 규칙표 — ★한 셀은 **정확히 하나**에 걸린다. 안 걸리면 `UNMATCHED`(조용한 폴백 0). ══ */
/**
 * `when(ctx)` 이 참인 첫 규칙이 적용된다. `ctx = {file, shape, path, axes}`.
 * `axes` 는 그 셀이 속한 객체의 축(있으면) — chemistry `kind`, fortune `domain` 처럼 경로에 안 드러나는 것.
 */
/* ★★**수입 가능하게 열었다**(2026-09-15 · 지시 `0244` 조건 1) — 다음 회차가 이 규칙표를
 *   **베끼지 않고 읽게** 하려면 `export` 여야 한다(사본이 썩는 것을 막는 유일한 길).
 *   ⛔**판정 로직은 한 글자도 안 고쳤다** — 쓰기만 `isMain` 으로 감쌌고,
 *   `0244` 가 **산출 바이트 동일**(`cell-map.json`·`cell-map.md`)을 대조군으로 확인했다. */
export const RULES = [
  /* ── 대상 아님(세서 적는다) ───────────────────────────────────────── */
  { id: 'x-comment', when: (c) => c.path.some((p) => typeof p === 'string' && p.startsWith('_')),
    verdict: 'X', why: '주석·seam 키(`_comment`·`_seam`) — 노출 대상이 아니다' },
  { id: 'x-legal', when: (c) => c.file === 'legal',
    verdict: 'X', why: '법률 문서(약관·개인정보) — 운세 셀이 아니다 · 이식 대상 밖' },
  { id: 'x-push', when: (c) => c.file === 'push',
    verdict: 'X', why: '네이티브 푸시 seam(CLAUDE.md 삭제 금지 등재) — 웹 노출 0' },

  { id: 'x-today-talk', when: (c) => c.file === 'today-talk',
    verdict: 'X', why: '오늘 대화 화면의 질문·답 문장 — 그 화면이 직접 읽는다 · 팩 이식 대상 밖' },

  /* ── A: 그대로 이식 ───────────────────────────────────────────────── */
  { id: 'a-saju-element', when: (c) => c.file === 'saju',
    slot: '{revealed}', field: 'natal.elements.dominant / natal.elements.lacking',
    cond: "dominant==='<el>' 또는 lacking==='<el>'", face: 'today', verdict: 'A',
    why: '축이 오행 하나이고 트레이스에 **그 이름 그대로** 있다' },
  { id: 'a-zodiac', when: (c) => c.file === 'zodiac' && c.path[0] === 'animals',
    slot: '{revealed}', field: 'calendar.pillars.year.branch', cond: 'branch === <n>', face: 'today', verdict: 'A',
    why: '띠 = 연지 인덱스 · 사실 층에 그대로 있다' },
  { id: 'a-discovery-why-traced', when: (c) => (c.file === 'discovery')
      && ['element', 'zodiac', 'hour'].includes(c.path[1]),
    slot: '{revealed}', field: 'natal.elements / calendar.pillars.year.branch / input.confidence.birthTime',
    cond: '그 축이 오늘 근거로 뽑혔을 때', face: 'today', verdict: 'A',
    why: '발견 근거 셋(오행·띠·생시)은 트레이스 필드에 **직접** 있다' },

  /* ── B: 조건 바꿔 이식 ────────────────────────────────────────────── */
  { id: 'b-fortune', when: (c) => c.file === 'fortune',
    slot: '{signal} / {interp}', field: 'today.favor.band', cond: "밴드 5 → 옛 3(good/mid/caution) **접기 필요**",
    face: 'today', verdict: 'B',
    why: '★옛 `domain`(overall·love·money·work·health) 축이 **트레이스에 없다**. `band` 는 접으면 가고 `persona` 는 사실상 죽어 있다(general 300 / office 2 / student 1)' },
  { id: 'b-actions', when: (c) => c.file === 'actions',
    slot: '{final}', field: 'today.favor', cond: '옛 `domain` 축 대체 조건 필요', face: 'today', verdict: 'B',
    why: 'fortune 과 같은 이유 — `domain` 이 트레이스에 없다' },
  { id: 'b-daily-people', when: (c) => c.file === 'daily-people',
    slot: '{attract}', field: 'relation.natal.aToB · pairScore', cond: '옛 0~100 점수 밴드 → `pairScore` 밴드',
    face: (c) => ({ friend: 'friend', partner: 'lover', work: 'work', group: 'board' }[c.path[1]] || '?'),
    verdict: 'B', why: '면 축(friend/partner/work/group)은 09장 면과 맞는데 **점수 밴드 축**이 새 점수로 바뀐다' },
  { id: 'b-relationship', when: (c) => c.file === 'relationship',
    slot: '{understand}', field: 'pairScore.value', cond: '옛 점수 밴드 → 새 점수 밴드', face: 'couple', verdict: 'B',
    why: '옛 궁합 점수(시드 난수 + 오행)로 밴드가 갈렸다 — 새 점수와 ρ 0.037(무관)' },
  { id: 'b-relation-axes', when: (c) => c.file === 'relation-axes',
    slot: '{attract} / {tension} / {score}', field: 'relation.natal · relation.directional',
    cond: '옛 5축(띠합·오행방향·사주합·별자리·타로) → `directional` 두 방향', face: 'couple', verdict: 'B',
    why: '★옛 5축은 **다른 엔진 스트림**이다(`relationAxes`) — 트레이스에 그 축이 없다' },
  { id: 'b-discovery-untraced', when: (c) => c.file === 'discovery',
    slot: '{revealed}', field: '(일부 없음)',
    cond: 'biorhythm·distance·combo·recent 는 트레이스에 필드가 **없다**', face: 'today', verdict: 'B',
    why: '발견 근거 중 넷은 트레이스 밖 계산(어제 비교·거리)이다 — 조건을 다시 세워야 한다' },
  { id: 'b-delta', when: (c) => c.file === 'delta',
    slot: '{revealed}', field: '(없음 — 11장 §6: 트레이스에 diff 필드 없음)',
    cond: '어제 트레이스와의 비교를 **밖에서** 계산', face: 'today', verdict: 'B',
    why: '11장이 diff 를 트레이스에 안 두기로 했다 ⇒ 조건이 「두 트레이스의 함수」가 된다' },
  { id: 'b-lead', when: (c) => c.file === 'lead',
    slot: '{signal0}', field: 'natal.elements · calendar.pillars (일부 없음)',
    cond: 'element·saju 는 있고 **numerology·starsign 은 트레이스에 없다**', face: 'today', verdict: 'B',
    why: '첫 신호의 네 축 중 둘이 04장 밖(수비학·별자리)이다' },
  { id: 'b-ritual', when: (c) => c.file === 'ritual',
    slot: '{cardName} / {interp}', field: 'tarot.card · tarot.position (★08장 뒤)',
    cond: '카드 22 × 정/역', face: 'today', verdict: 'B',
    why: '슬롯은 있는데 **`tarot` 층이 아직 트레이스에 없다**(11장 §6: 자리만) ⇒ 08장이 서면 A 로 올라간다' },
  { id: 'b-tarot', when: (c) => c.file === 'tarot',
    slot: '{cardName}', field: 'tarot.card (★08장 뒤)', cond: '카드 22 × upright/reversed', face: 'today', verdict: 'B',
    why: 'ritual 과 같은 이유' },
  { id: 'b-scenario-work', when: (c) => c.file === 'scenario' && c.path[0] === 'work',
    slot: '{q_work1} / {interp}', field: 'today.favor + face=work',
    cond: '옛 지수(workLuck·coworker)·할일/피할일 축이 트레이스에 없다', face: 'work', verdict: 'B',
    why: '면은 09장에 있는데 **면 안의 축**(업무 지수·상사)이 트레이스에 없다' },
  { id: 'b-scenario-friend', when: (c) => c.file === 'scenario' && c.path[0] === 'friend',
    slot: '{q_friend1} / {interp}', field: 'relation.directional + face=friend',
    cond: '옛 우정 지수 → `directional`', face: 'friend', verdict: 'B', why: 'work 과 같은 형태' },
  { id: 'b-scenario-bored', when: (c) => c.file === 'scenario' && c.path[0] === 'bored',
    slot: '{flow} / {final}', field: 'today.favor · flow.day.pillar',
    cond: '장소·방향은 `flow.day` 로 갈 수 있으나 옛 축은 상황(bored)이다', face: 'today', verdict: 'B',
    why: '「심심」이라는 상황 축이 트레이스에 없다(면은 today 하나)' },
  { id: 'b-chem-board', when: (c) => c.file === 'chemistry'
      && ['bestMatch', 'villain', 'moodMaker', 'breaker'].includes(c.axes.kind),
    slot: (c) => ({ bestMatch: '{boardPair}', villain: '{boardWatch}', moodMaker: '{boardRole}', breaker: '{boardRole}' }[c.axes.kind]),
    field: 'relation.directional · relation.current', cond: '옛 `pairScores` 최대 → 09장 §4 순위 규칙',
    face: 'board', verdict: 'B', why: '슬롯이 있고 근거도 있다 — **순위 규칙이 바뀐다**(점수 2급 강등)' },

  /* ── C: 이식 불가 ─────────────────────────────────────────────────── */
  { id: 'c-chem-fiat', when: (c) => c.file === 'chemistry'
      && ['whoPays', 'mvp', 'game', 'leader'].includes(c.axes.kind),
    slot: null, field: null, cond: null, face: 'board', verdict: 'C',
    why: '★**문장이 판단을 만든다**(제4조) — 「누가 계산한다」·「오늘의 MVP」는 트레이스에 근거 필드가 **아예 없다**. 엔진이 고른 것을 옮기는 게 아니라 **문장이 정한다**' },

  /* ── D: 슬롯 없음 ─────────────────────────────────────────────────── */
  /* ★★**`d-report` 는 D 가 아니라 B 다**(2026-09-15 · 감독 도장 `0246 §1-ⓐ` · 조건 1-a — ⛔이 규칙 하나만 고쳤다).
   *   `0244` 가 09장 §2-b 리포트 칸을 **✅ 있다(`{r_*}` 12 · 갈래 36)**로 고쳤는데 이 규칙은 옛 문장 그대로였다
   *   ⇒ 장과 자가 갈렸다(`README §8-b 10` ②). ⚠️**id 의 `d-` 는 남겼다** — 다리·산출·보고가 이 이름을 부른다.
   *   ★**이름은 축의 증거가 아니다** — 판정은 `verdict` 가 든다. 옛 D 판은 v2~v5(`0200`·`0210`·`0212`·`0226`)에 그대로 있다.
   *   ⛔**옛 사유(「43 슬롯에 리포트 자리가 없다」)는 §2-d 가 생기기 전의 참**이었다 — 지우지 않고 아래에 둔다. */
  { id: 'd-report', when: (c) => c.file === 'report',
    slot: '{r_*}', field: '09장 §2-d 출처 층(input · calendar · natal · judgment · flow · today · tarot · final · relation)',
    cond: '옛 섹션 축(hero·phases·dialog·forecast…) → §2-d 층 순서 `{r_*}` 12(갈래 36)', face: 'report', verdict: 'B',
    why: '★09장 §2-d 가 **리포트 면 슬롯 `{r_*}` 12**를 세웠다(§2-b ✅ · 감독 `0244`). 슬롯은 있고 **옛 섹션 축이 층 이름과 다르다** — '
      + '(옛 판정 D 의 사유: 「09장 43 슬롯에 유료 리포트 자리가 없다 — RC13 은 하루·궁합·보드만 그렸다」)' },
  { id: 'd-timeline', when: (c) => c.file === 'timeline',
    slot: null, field: 'flow.day(있다)', cond: null, face: 'today', verdict: 'D',
    why: '아침/낮/저녁/밤 축의 슬롯이 09장에 없다(시운은 06장 §4 가 안 만든다)' },
  { id: 'd-numerology', when: (c) => c.file === 'numerology',
    slot: null, field: null, cond: null, face: 'today', verdict: 'D',
    why: '수비학은 04장(사주) 밖이라 **필드도 슬롯도** 없다 — VN 후크라 폐기 판단은 감독 자리' },
  { id: 'd-starsign', when: (c) => c.file === 'starsign',
    slot: null, field: null, cond: null, face: 'today', verdict: 'D', why: '별자리도 04장 밖 — 필드·슬롯 둘 다 없다' },
  { id: 'd-lucky', when: (c) => c.file === 'lucky',
    slot: null, field: null, cond: null, face: 'today', verdict: 'D', why: '럭키 색·메뉴 슬롯이 09장에 없다' },
  { id: 'd-party', when: (c) => c.file === 'party',
    slot: null, field: null, cond: null, face: 'board', verdict: 'D', why: '보드는 3 렌즈뿐 — intro/outro 자리가 없다' },
  /* ★★**`d-scenario-curious` 도 D 가 아니라 B 다**(2026-09-15 · 감독 `0248 §1-ⓓ` · 조건 1-a — ⛔이 규칙 하나만 고쳤다).
   *   09장 §2-b 의 옛 ⛔ 는 「**면이 아니다**」를 말한 것이었다 — §2 `{signal0}` 행 비고가 「궁합 「상대 보기」는 **같은 슬롯에**
   *   상대 트레이스」라 적었다(`0247` 1-c). ⚠️id 의 `d-` 는 남겼다(`d-report` 와 같은 이유). 옛 사유는 아래에 둔다. */
  { id: 'd-scenario-curious', when: (c) => c.file === 'scenario' && c.path[0] === 'curious',
    slot: '{signal0}', field: '상대 트레이스의 natal · judgment(09장 §2 `{signal0}` 행 비고)',
    cond: '옛 「그 사람, 궁금해」 면 → 궁합 면 안의 「상대 보기」 = 상대 트레이스로 `{signal0}`', face: 'couple', verdict: 'B',
    why: '★09장 §2-b 가 「있다 — `{signal0}`」(⛔**면**은 아니다)로 고쳤다(감독 `0248`). 슬롯은 있고 **옛 면 축이 없다** — '
      + '(옛 판정 D 의 사유: 「「그 사람, 궁금해」 면이 09장 면 목록에 없다」)' },
  { id: 'd-chem-nonslot', when: (c) => c.file === 'chemistry'
      && ['seating', 'missionPair', 'missionRole'].includes(c.axes.kind),
    slot: null, field: 'relation(있다)', cond: null, face: 'board', verdict: 'D',
    why: '자리배치·미션 슬롯이 09장 보드 3 렌즈에 없다' },
];

/* ══ 훑기 ══════════════════════════════════════════════════════════════ */
const SKIP_FILES = new Set(['_versions.json', '_todo-manifest.json']);
/** 경로에 안 드러나는 축을 부모 객체에서 집는다(chemistry.kind · fortune.domain …). */
const AXIS_KEYS = ['kind', 'tone', 'situation', 'domain', 'band', 'persona', 'reason', 'rhythm'];

export const rows = [];
export const unmatched = [];
const walk = (node, file, path, axes) => {
  if (typeof node === 'string') {
    const shape = `${file}:${path.map((p) => (typeof p === 'number' ? '#' : p)).join('.')}`;
    if (!HANGUL.test(node)) return;                       // 축·키 — 셀이 아니다
    const ctx = { file, shape, path, axes };
    const rule = RULES.find((r) => r.when(ctx));
    if (!rule) { unmatched.push(shape); return; }
    const val = (x) => (typeof x === 'function' ? x(ctx) : x);
    rows.push({
      cellId: `${shape}[${path.filter((p) => typeof p === 'number').join('/')}]`,
      file,
      shape,
      old: { domain: axes.domain ?? null, band: axes.band ?? null, persona: axes.persona ?? null, kind: axes.kind ?? null },
      slot: val(rule.slot) ?? null,
      field: val(rule.field) ?? null,
      cond: val(rule.cond) ?? null,
      face: val(rule.face) ?? null,
      verdict: rule.verdict,
      rule: rule.id,
    });
    return;
  }
  if (Array.isArray(node)) { node.forEach((v, i) => walk(v, file, [...path, i], axes)); return; }
  if (node && typeof node === 'object') {
    const next = { ...axes };
    for (const k of AXIS_KEYS) if (typeof node[k] === 'string') next[k] = node[k];
    for (const [k, v] of Object.entries(node)) walk(v, file, [...path, k], next);
  }
};
for (const f of readdirSync('content/ko')) {
  if (!f.endsWith('.json') || SKIP_FILES.has(f)) continue;
  walk(JSON.parse(readFileSync(`content/ko/${f}`, 'utf8')), f.replace('.json', ''), [], {});
}

/* ══ 집계 ══════════════════════════════════════════════════════════════ */
const VERDICTS = ['A', 'B', 'C', 'D', 'X'];
const LABEL = { A: 'ⓐ 그대로 이식', B: 'ⓑ 조건 바꿔 이식', C: 'ⓒ 이식 불가', D: 'ⓓ 슬롯 없음', X: '⛔대상 아님' };
const count = (pred) => rows.filter(pred).length;
const total = rows.length;
const inScope = count((r) => r.verdict !== 'X');
const pc = (n, d) => `${((n / d) * 100).toFixed(1)}%`;

const L = [];
L.push('# 옛 셀 → 트레이스 매핑 (`0198` 조건 1)');
L.push('');
L.push(`자 \`tools/measure/0198-cell-map.mjs\` · 대상 \`content/ko/*.json\``);
L.push(`★**셀 = 한글이 든 리프 문자열** — \`id\`·\`band\` 같은 슬러그는 축이지 셀이 아니다(구조로 갈랐다).`);
L.push('');
L.push(`| 축 | 수 |`);
L.push('|---|---|');
L.push(`| 리프 문자열 전부 | 6,778 |`);
L.push(`| 그중 **셀**(한글 포함) | **${total.toLocaleString()}** |`);
L.push(`| ⛔대상 아님(주석·법률·seam) | ${count((r) => r.verdict === 'X')} |`);
L.push(`| ★**이식 대상 셀** | **${inScope.toLocaleString()}** |`);
L.push(`| (참고) 13장이 적어 둔 「다시 쓸 셀」 | 458 |`);
L.push('');
L.push('⚠️★**458 과 분모가 다르다.** 458 은 `0165` 가 「비유 걷기」로 센 **부분집합**이고,');
L.push(`   이 표의 분모는 **팩의 노출 문자열 전부**다. 둘을 같은 수로 읽으면 안 된다 — 그래서 둘 다 적는다.`);
L.push('');
L.push('## 판정 넷');
L.push('');
L.push('| 판정 | 셀 | 이식 대상 대비 |');
L.push('|---|---|---|');
for (const v of VERDICTS) {
  const n = count((r) => r.verdict === v);
  L.push(`| ${LABEL[v]} | ${n.toLocaleString()} | ${v === 'X' ? '—' : pc(n, inScope)} |`);
}
L.push('');
L.push('## 판정 × 면');
L.push('');
const faces = [...new Set(rows.filter((r) => r.verdict !== 'X').map((r) => r.face))].sort();
L.push(`| 면 | ${VERDICTS.slice(0, 4).map((v) => LABEL[v]).join(' | ')} | 합 |`);
L.push(`|---|---|---|---|---|---|`);
for (const f of faces) {
  const cells = VERDICTS.slice(0, 4).map((v) => count((r) => r.face === f && r.verdict === v));
  L.push(`| ${f} | ${cells.join(' | ')} | ${cells.reduce((a, b) => a + b, 0)} |`);
}
L.push('');
L.push('## 규칙별 (왜 그 판정인가)');
L.push('');
L.push('| 규칙 | 판정 | 셀 | 슬롯 | 트레이스 필드 | 왜 |');
L.push('|---|---|---|---|---|---|');
for (const r of RULES) {
  const n = count((x) => x.rule === r.id);
  if (!n) continue;
  const sample = rows.find((x) => x.rule === r.id);
  L.push(`| \`${r.id}\` | ${r.verdict} | ${n.toLocaleString()} | ${sample.slot || '⛔없음'} | ${sample.field || '⛔없음'} | ${r.why} |`);
}
L.push('');
L.push(`★**규칙에 안 걸린 셀 ${unmatched.length}** — 0 이 아니면 규칙표가 대상을 다 안 덮은 것이다(조용한 폴백 0).`);
if (unmatched.length) {
  L.push('');
  for (const s of [...new Set(unmatched)].slice(0, 40)) L.push(`- \`${s}\``);
}

/** 산출 본문 — ⛔`isMain` 밖에서도 **만들기는** 한다(수입해서 읽을 수 있게). */
export const REPORT = L.join('\n');

/* ⛔**수입할 때는 아무것도 안 쓴다** — 그래야 다른 자가 이 규칙표를 **부작용 없이** 읽는다. */
if (isMain(import.meta.url)) {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/cell-map.json`, `${JSON.stringify(rows, null, 0)}\n`, 'utf8');
  writeFileSync(`${OUT}/cell-map.md`, `${REPORT}\n`, 'utf8');
  console.log(REPORT);
}
