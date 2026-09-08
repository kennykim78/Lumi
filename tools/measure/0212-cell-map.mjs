#!/usr/bin/env node
/**
 * **옛 셀 → 트레이스 매핑 v4** — **리추얼 220 을 읽고** 처분을 적는다(`0212` 조건 3-a).
 *
 * ⚠️★**v1(`0198-`)·v2(`0200-`)·v3(`0210-`)을 고치지 않고 또 새로 만들었다** — 앞 보고들이 그 수를 인용한다.
 *   옛 측정기를 남겨야 「대상이 변했나 · 측정기가 변했나」를 가를 수 있다(`0199 §6` · 이번이 **네 번째** 판이다).
 *
 * ── v3 와 무엇이 다른가 (딱 한 줄) ────────────────────────────────────
 *   `b-ritual`(220) — v3 는 「층은 섰다 · **셀은 안 읽었다**」였다. 이번에 **읽었다**(`0212-ritual-read.mjs`):
 *   ⓐ **22**(`orthodox` = 카드 이름 · 사실) · ⓑ **173** · ⓒ **25**(`name` 22 전부 + `lines` 3 — 날을 카드가 정한다).
 *   ⇒ ★**여전히 B 다.** 다수(173)가 「자리는 있는데 축이 다르다」이기 때문이고, 이제 그 B 는
 *     「안 읽어서 B」가 아니라 **「읽어 보니 B」**다. 두 B 는 다른 사실이라 사유를 갈라 적는다.
 *
 * ── v2 → v3 에서 한 것(그대로 둔다) ───────────────────────────────────
 *   `b-tarot`(110) → `a-tarot`(A): 키 176 중 ⓐ 36 · ⓒ 8 · ⓑ 132 · 옛 셀 110 중 66 은 176 밖.
 *
 * ── ⚠️이 자가 **안 보는 것**(v1·v2 와 같다) ───────────────────────────
 *   셀 **내용**을 안 읽는다(경로와 축으로만 가른다) · 문장 품질 · vi 팩 · 「이 매핑이 옳은가」(감독 자리).
 *   ★타로 줄의 ⓐ/ⓑ/ⓒ 는 **이 자가 센 것이 아니라** `0210-tarot-keymap.mjs` 가 센 것을 옮겨 적은 것이다.
 *
 * 사용: `node tools/measure/0210-cell-map.mjs [--out=_workspace/0210]`
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const arg = (k, d) => { const m = process.argv.find((a) => a.startsWith(`--${k}=`)); return m ? m.slice(k.length + 3) : d; };
const OUT = arg('out', '_workspace/0212');
const HANGUL = /[가-힣]/;

/** 09장 §2-c — 옛 `domain` 이 어느 면으로 접히나. `null` = **면이 없다**. */
const DOMAIN_FACE = Object.freeze({ overall: 'today', love: 'lover', work: 'work', money: null, health: null });

const RULES = [
  /* ── 대상 아님(세서 적는다) ───────────────────────────────────────── */
  { id: 'x-comment', when: (c) => c.path.some((p) => typeof p === 'string' && p.startsWith('_')),
    verdict: 'X', disposition: '—', why: '주석·seam 키(`_comment`·`_seam`) — 노출 대상이 아니다' },
  { id: 'x-legal', when: (c) => c.file === 'legal',
    verdict: 'X', disposition: '—', why: '법률 문서(약관·개인정보) — 운세 셀이 아니다' },
  { id: 'x-push', when: (c) => c.file === 'push',
    verdict: 'X', disposition: '—', why: '네이티브 푸시 seam(삭제 금지 등재) — 웹 노출 0' },

  /* ── ★domain 접기 (09장 §2-c) — v2 의 본체 ────────────────────────── */
  { id: 'a-fortune-faced', when: (c) => (c.file === 'fortune' || c.file === 'actions')
      && DOMAIN_FACE[c.axes.domain],
    slot: (c) => (c.file === 'actions' ? '{final}' : '{signal} / {interp}'),
    field: 'today.favor.band + face', cond: '밴드 5 → 3 접기 · `domain` 은 **면이 받는다**',
    face: (c) => DOMAIN_FACE[c.axes.domain], verdict: 'A', disposition: '면으로 접힘',
    why: '★`domain` 이 면으로 접히면 슬롯·필드·조건 **셋 다** 선다(09장 §2-c)' },
  { id: 'd-fortune-nofacE', when: (c) => (c.file === 'fortune' || c.file === 'actions')
      && c.axes.domain && DOMAIN_FACE[c.axes.domain] === null,
    slot: null, field: 'today.favor(있다)', cond: null, face: '(없음)', verdict: 'D',
    disposition: 'NOT BUILD v2',
    why: '★`money`·`health` 는 **받을 면이 없다** — 열려면 십성 축(財星·官星 favor)으로 **판단을 먼저** 세운다(09장 §2-c)' },

  /* ── A: 그대로 이식 ───────────────────────────────────────────────── */
  { id: 'a-saju-element', when: (c) => c.file === 'saju',
    slot: '{revealed}', field: 'natal.elements.dominant / natal.elements.lacking',
    cond: "dominant==='<el>' 또는 lacking==='<el>'", face: 'today', verdict: 'A', disposition: '그대로',
    why: '축이 오행 하나이고 트레이스에 **그 이름 그대로** 있다' },
  { id: 'a-zodiac', when: (c) => c.file === 'zodiac' && c.path[0] === 'animals',
    slot: '{revealed}', field: 'calendar.pillars.year.branch', cond: 'branch === <n>', face: 'today',
    verdict: 'A', disposition: '그대로', why: '띠 = 연지 인덱스 · 사실 층에 그대로 있다' },
  { id: 'a-discovery-why-traced', when: (c) => c.file === 'discovery'
      && ['element', 'zodiac', 'hour'].includes(c.path[1]),
    slot: '{revealed}', field: 'natal.elements / calendar.pillars.year.branch / input.confidence.birthTime',
    cond: '그 축이 오늘 근거로 뽑혔을 때', face: 'today', verdict: 'A', disposition: '그대로',
    why: '발견 근거 셋(오행·띠·생시)은 트레이스 필드에 **직접** 있다' },

  /* ── B: 조건 바꿔 이식 ────────────────────────────────────────────── */
  { id: 'b-fortune-nodomain', when: (c) => c.file === 'fortune' || c.file === 'actions',
    slot: '{signal} / {interp}', field: 'today.favor.band', cond: '밴드 5 → 3 접기',
    face: 'today', verdict: 'B', disposition: '조건 재정의',
    why: '⚠️`domain` 축이 없는 셀(접을 대상이 없다) — 밴드만으로 조건을 다시 세운다' },
  { id: 'b-daily-people', when: (c) => c.file === 'daily-people',
    slot: '{attract}', field: 'relation.natal.aToB · pairScore', cond: '옛 0~100 점수 밴드 → `pairScore` 밴드',
    face: (c) => ({ friend: 'friend', partner: 'lover', work: 'work', group: 'board' }[c.path[1]] || '?'),
    verdict: 'B', disposition: '조건 재정의',
    why: '면 축은 09장 면과 맞는데 **점수 밴드 축**이 새 점수로 바뀐다' },
  { id: 'b-relationship', when: (c) => c.file === 'relationship',
    slot: '{understand}', field: 'pairScore.value', cond: '옛 점수 밴드 → 새 점수 밴드', face: 'couple',
    verdict: 'B', disposition: '조건 재정의', why: '옛 궁합 점수와 새 점수는 ρ 0.037(무관)' },
  { id: 'b-relation-axes', when: (c) => c.file === 'relation-axes',
    slot: '{attract} / {tension} / {score}', field: 'relation.natal · relation.directional',
    cond: '옛 5축 → `directional` 두 방향', face: 'couple', verdict: 'B', disposition: '조건 재정의',
    why: '★옛 5축은 **다른 엔진 스트림**이다 — 트레이스에 그 축이 없다' },
  { id: 'b-discovery-untraced', when: (c) => c.file === 'discovery',
    slot: '{revealed}', field: '(일부 없음)', cond: 'biorhythm·distance·combo·recent 는 필드가 **없다**',
    face: 'today', verdict: 'B', disposition: '조건 재정의',
    why: '발견 근거 중 넷은 트레이스 밖 계산이다' },
  { id: 'b-delta', when: (c) => c.file === 'delta',
    slot: '{revealed}', field: '(없음 — 11장 §6: diff 필드 없음)', cond: '두 트레이스의 함수로',
    face: 'today', verdict: 'B', disposition: '조건 재정의', why: '11장이 diff 를 트레이스에 안 두기로 했다' },
  { id: 'b-lead', when: (c) => c.file === 'lead',
    slot: '{signal0}', field: 'natal.elements · calendar.pillars (일부 없음)',
    cond: 'numerology·starsign 은 트레이스에 없다', face: 'today', verdict: 'B', disposition: '조건 재정의',
    why: '첫 신호의 네 축 중 둘이 04장 밖이다' },
  { id: 'b-ritual', when: (c) => c.file === 'ritual',
    slot: '{cardName} / {interp}', field: 'tarot.positions[] · tarot.combos[] (08장 §6)', cond: '카드 22 × 정/역',
    face: 'today', verdict: 'B', disposition: '★읽었다 — ⓐ22 · ⓑ173 · ⓒ25',
    why: '★`0212` 에 **읽었다**(`0212-ritual-read.mjs`): `orthodox` 22 = 카드 이름(ⓐ · 사실 · `{cardName}`) ·'
      + ' `name` 22 는 **전부 「오늘은 ~한 날」**(ⓒ · `wheel` 은 타로 ⓒ 와 글자까지 같다) ·'
      + ' `lines` 176 중 3 이 ⓒ(「~날이에요」) · 나머지 173 이 ⓑ(자리는 있는데 08장 축 **정역 × 면**이 리추얼에 없다).'
      + ' ⇒ **여전히 B 지만 「안 읽어서 B」가 아니라 「읽어 보니 B」다**' },
  { id: 'a-tarot', when: (c) => c.file === 'tarot',
    slot: '{cardName} / {interp}', field: 'tarot.positions[].meaningKey (08장 §1·§6)',
    cond: '키 176 = 22 × {up,rev} × {core,love,work,self}',
    face: 'today', verdict: 'A', disposition: '★A 로 내렸다(13장 §4-2)',
    why: '★08장이 섰다 — 키 176 중 ⓐ **36**(upright·reversed 그대로) · ⓒ **8**(날을 카드가 정한다 · 수리 후보)'
      + ' · ⓑ **132**(면 축 love·work·self 는 옛 팩에 없다 · 감독 문구). 옛 셀 110 중 **66**'
      + '(`name` 22 · `keywords` 44)은 **176 밖**이다 — 뜻 키가 아니라 다른 키 공간이다.'
      + ' 수는 `0210-tarot-keymap.mjs` 가 셌다(이 자가 센 것이 아니다)' },
  { id: 'b-scenario-work', when: (c) => c.file === 'scenario' && c.path[0] === 'work',
    slot: '{q_work1} / {interp}', field: 'today.favor + face=work', cond: '옛 지수 축이 트레이스에 없다',
    face: 'work', verdict: 'B', disposition: '조건 재정의', why: '면은 있는데 **면 안의 축**이 없다' },
  { id: 'b-scenario-friend', when: (c) => c.file === 'scenario' && c.path[0] === 'friend',
    slot: '{q_friend1} / {interp}', field: 'relation.directional + face=friend', cond: '옛 우정 지수 → `directional`',
    face: 'friend', verdict: 'B', disposition: '조건 재정의', why: 'work 과 같은 형태' },
  { id: 'b-scenario-bored', when: (c) => c.file === 'scenario' && c.path[0] === 'bored',
    slot: '{flow} / {final}', field: 'today.favor · flow.day.pillar', cond: '상황(bored) 축이 트레이스에 없다',
    face: 'today', verdict: 'B', disposition: '조건 재정의', why: '면은 today 하나다' },
  { id: 'b-chem-board', when: (c) => c.file === 'chemistry'
      && ['bestMatch', 'villain', 'moodMaker', 'breaker'].includes(c.axes.kind),
    slot: (c) => ({ bestMatch: '{boardPair}', villain: '{boardWatch}', moodMaker: '{boardRole}', breaker: '{boardRole}' }[c.axes.kind]),
    field: 'relation.directional · relation.current', cond: '옛 `pairScores` 최대 → 09장 §4 순위 규칙',
    face: 'board', verdict: 'B', disposition: '조건 재정의',
    why: '슬롯도 근거도 있다 — **순위 규칙이 바뀐다**(⚠️2인 경로는 `0200` 조건 1 에서 이미 끊었다)' },

  /* ── C: 이식 불가 ─────────────────────────────────────────────────── */
  { id: 'c-chem-fiat', when: (c) => c.file === 'chemistry'
      && ['whoPays', 'mvp', 'game', 'leader'].includes(c.axes.kind),
    slot: null, field: null, cond: null, face: 'board', verdict: 'C', disposition: '놀이 카드로 분리(제안)',
    why: '★문장이 판단을 만든다(제4조) — 「누가 계산하나」는 트레이스에 근거 필드가 **아예 없다**' },

  /* ── D: 슬롯 없음 (09장 §2-b 처분) ────────────────────────────────── */
  { id: 'd-report', when: (c) => c.file === 'report',
    slot: null, field: 'relation.* · judgment.*(있다)', cond: null, face: 'report', verdict: 'D',
    disposition: '★리포트 면 신설(슬롯 대기)',
    why: '★09장 43 에 **최종 리포트** 자리가 없다(RC13 미작도) — 필드는 있는데 화면이 없다 · B-3 의뢰' },
  { id: 'd-timeline', when: (c) => c.file === 'timeline',
    slot: null, field: 'flow.day(있다)', cond: null, face: 'today', verdict: 'D', disposition: 'NOT BUILD v2',
    why: '판단 없이 문장만 바꾸는 축 — 되살리려면 時支 favor 로 판단을 먼저 세운다' },
  { id: 'd-numerology', when: (c) => c.file === 'numerology',
    slot: null, field: null, cond: null, face: 'today', verdict: 'D', disposition: 'NOT BUILD v2',
    why: '04장(사주) 밖 — 필드도 슬롯도 없다' },
  { id: 'd-starsign', when: (c) => c.file === 'starsign',
    slot: null, field: null, cond: null, face: 'today', verdict: 'D', disposition: 'NOT BUILD v2',
    why: '별자리도 04장 밖' },
  { id: 'd-scenario-curious', when: (c) => c.file === 'scenario' && c.path[0] === 'curious',
    slot: null, field: 'relation(있다)', cond: null, face: 'curious', verdict: 'D',
    disposition: '궁합 면 안 「상대 보기」',
    why: '★새 면이 아니라 **궁합 면 안의 걸음**으로 접는다(09장 §2-b)' },
  { id: 'd-chem-nonslot', when: (c) => c.file === 'chemistry'
      && ['seating', 'missionPair', 'missionRole'].includes(c.axes.kind),
    slot: null, field: 'relation(있다)', cond: null, face: 'board', verdict: 'D', disposition: '10장(액션 상태)',
    why: '자리배치·미션은 **액션**이다 — 렌즈이지 트레이스가 아니다' },
  { id: 'd-lucky', when: (c) => c.file === 'lucky',
    slot: null, field: null, cond: null, face: 'today', verdict: 'D', disposition: '폐기 후보',
    why: '표현 장식 · 슬롯 없음 = 없어도 된다' },
  { id: 'd-party', when: (c) => c.file === 'party',
    slot: null, field: null, cond: null, face: 'board', verdict: 'D', disposition: '폐기 후보',
    why: '보드는 3 렌즈뿐 — intro/outro 자리가 없다' },
];

/* ══ 훑기 ══════════════════════════════════════════════════════════════ */
const SKIP_FILES = new Set(['_versions.json', '_todo-manifest.json']);
const AXIS_KEYS = ['kind', 'tone', 'situation', 'domain', 'band', 'persona', 'reason', 'rhythm'];

const rows = [];
const unmatched = [];
const walk = (node, file, path, axes) => {
  if (typeof node === 'string') {
    if (!HANGUL.test(node)) return;
    const shape = `${file}:${path.map((p) => (typeof p === 'number' ? '#' : p)).join('.')}`;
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
      disposition: rule.disposition,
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
const V1 = { A: 245, B: 2045, C: 64, D: 1267 };
const count = (p) => rows.filter(p).length;
const inScope = count((r) => r.verdict !== 'X');
const pc = (n) => `${((n / inScope) * 100).toFixed(1)}%`;

const L = [];
L.push('# 옛 셀 → 트레이스 매핑 **v2** — `domain` 접기 + ⓓ 처분 (`0200` 조건 4)');
L.push('');
L.push('자 `tools/measure/0200-cell-map.mjs`(v1 `0198-cell-map.mjs` 는 **그대로 남겼다** — `0199` 가 인용한다).');
L.push(`셀 정의는 v1 과 같다(한글이 든 리프 문자열) · 이식 대상 **${inScope.toLocaleString()}**.`);
L.push('');
L.push('## 판정 — v1 → v2');
L.push('');
L.push('| 판정 | v1(`0199`) | **v2** | 이동 |');
L.push('|---|---|---|---|');
for (const v of VERDICTS.slice(0, 4)) {
  const n = count((r) => r.verdict === v);
  L.push(`| ${LABEL[v]} | ${V1[v].toLocaleString()} | **${n.toLocaleString()}**(${pc(n)}) | ${n - V1[v] >= 0 ? '+' : ''}${(n - V1[v]).toLocaleString()} |`);
}
L.push('');
L.push('## ★`domain` 접기의 결과 (09장 §2-c)');
L.push('');
L.push('| 옛 `domain` | 접힌 면 | 셀 | 판정 |');
L.push('|---|---|---|---|');
for (const d of ['overall', 'love', 'work', 'money', 'health']) {
  const n = count((r) => r.old.domain === d);
  const f = DOMAIN_FACE[d];
  L.push(`| \`${d}\` | ${f || '⛔**없음**'} | ${n} | ${f ? 'ⓐ' : 'ⓓ(NOT BUILD v2)'} |`);
}
const noFace = count((r) => r.rule === 'd-fortune-nofacE');
L.push('');
L.push(`⇒ ★**면이 받은 셀이 ⓐ 로 올라왔고**, 받을 면이 없는 \`money\`·\`health\` **${noFace}** 셀이 ⓓ 로 내려갔다.`);
L.push('');
L.push('## ⓓ 처분별 (09장 §2-b)');
L.push('');
L.push('| 처분 | 셀 |');
L.push('|---|---|');
const disp = new Map();
for (const r of rows) if (r.verdict === 'D') disp.set(r.disposition, (disp.get(r.disposition) || 0) + 1);
for (const [k, v] of [...disp].sort((a, b) => b[1] - a[1])) L.push(`| ${k} | **${v.toLocaleString()}** |`);
L.push(`| **합** | ${count((r) => r.verdict === 'D').toLocaleString()} |`);
L.push('');
L.push('## 규칙별');
L.push('');
L.push('| 규칙 | 판정 | 셀 | 처분 | 왜 |');
L.push('|---|---|---|---|---|');
for (const r of RULES) {
  const n = count((x) => x.rule === r.id);
  if (!n) continue;
  L.push(`| \`${r.id}\` | ${r.verdict} | ${n.toLocaleString()} | ${r.disposition} | ${r.why} |`);
}
L.push('');
L.push(`★**규칙에 안 걸린 셀 ${unmatched.length}** — 0 이 아니면 규칙표가 대상을 다 안 덮은 것이다.`);
for (const s of [...new Set(unmatched)].slice(0, 20)) L.push(`- \`${s}\``);

mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/cell-map.json`, `${JSON.stringify(rows, null, 0)}\n`, 'utf8');
writeFileSync(`${OUT}/cell-map.md`, `${L.join('\n')}\n`, 'utf8');
console.log(L.join('\n'));
