#!/usr/bin/env node
/**
 * **옛 셀 → 트레이스 매핑 v5** — 타로 ⓑ **132 → 62** · ★**죽은 70 을 「원리적 미도달」로 등재**(`0226` 조건 2-d).
 *
 * ⚠️★**v1(`0198-`)·v2(`0200-`)·v3(`0210-`)·v4(`0212-`)를 고치지 않고 또 새로 만들었다** — 앞 보고들이 그 수를 인용한다.
 *   옛 측정기를 남겨야 「대상이 변했나 · 측정기가 변했나」를 가를 수 있다(`0199 §6` · 이번이 **다섯 번째** 판이다).
 *
 * ── v4 와 무엇이 다른가 (딱 한 줄) ────────────────────────────────────
 *   `a-tarot` — 08장 §5 가 **모양과 자리를 갈랐다**: 뜻 키 176 은 **모양**이고 실제로 열리는 **자리는 106** 이다.
 *   ⇒ ⓑ **132 → 62**(= 자리 106 − `core` 44). 빠진 **70** 은 ★**폐기가 아니라 「원리적 미도달」**이다 —
 *     `theme` 축 고르기가 **순서 규칙**이라(앞이 걸리면 뒤는 안 본다) 그 축이 **어느 면에서도 안 나온다**.
 *     08장 §5 가 `flow` 뜻 키를 열면 **일부가 돌아온다**(지금은 안 연다).
 *
 * ── ⚠️v4 에서 발견한 **사본 썩음**(⛔v4 는 안 고쳤다 · 인용이 걸려 있다) ──
 *   v4 가 찍는 마크다운 제목이 **「v2」**였고 사용법 줄이 **`0210-cell-map.mjs`** 를 가리켰다 —
 *   판을 뜰 때마다 **손으로 안 고친 자리**다. ⇒ 이 판은 제목·사용법을 **한 상수에서** 만든다(사본이 못 썩는다).
 *
 * ── ⚠️이 자가 **안 보는 것**(v1~v4 와 같다) ───────────────────────────
 *   셀 **내용**을 안 읽는다(경로와 축으로만 가른다) · 문장 품질 · vi 팩 · 「이 매핑이 옳은가」(감독 자리).
 *   ★타로 줄의 ⓐ36/ⓒ8 은 **이 자가 센 것이 아니다**(13장 §4-2-2) — 다만 `36 + 8 = core 자리` 항등은 **여기서 든다**.
 *   ★ⓑ62·죽음 70 은 **손으로 안 적는다** — `0226-pack-skeleton` 에서 **연역으로 끌어온다**.
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { MAJOR_IDS, ORIENTATIONS, MEANING_AXES } from '../../engine/tarot2/ontology.js';
import { liveMeaningKeys, deadMeaningKeys } from './0226-pack-skeleton.mjs';

const VERSION = 'v5';
const SELF = '0226-cell-map.mjs';
const arg = (k, d) => { const m = process.argv.find((a) => a.startsWith(`--${k}=`)); return m ? m.slice(k.length + 3) : d; };
const OUT = arg('out', '_workspace/0226');
const HANGUL = /[가-힣]/;

/* ══ 타로 수 — ★연역에서 끌어온다(손 사본 0) ═══════════════════════════ */
const LIVE = liveMeaningKeys();
const DEAD = deadMeaningKeys();
const SHAPE = MAJOR_IDS.length * ORIENTATIONS.length * MEANING_AXES.length;   // 모양 176
const CORE_SEATS = MAJOR_IDS.length * ORIENTATIONS.length;                    // `core` 자리 44
const TAROT_B = LIVE.length - CORE_SEATS;                                     // ⓑ 62
const OLD_A = 36;                                                             // 13장 §4-2-2 (감독 표)
const OLD_C = 8;                                                              // 13장 §4-2-2 (감독 표)
if (LIVE.length + DEAD.length !== SHAPE) throw new Error(`${SELF}: 자리 + 죽음 ≠ 모양 (${LIVE.length}+${DEAD.length}≠${SHAPE})`);
if (OLD_A + OLD_C !== CORE_SEATS) throw new Error(`${SELF}: ⓐ${OLD_A} + ⓒ${OLD_C} ≠ core 자리 ${CORE_SEATS} — 13장 표와 어긋난다`);

/** 죽은 70 을 **축별**로 가른다 — 「폐기」가 아니라 「어느 뜻 축이 어느 카드에서 안 열리나」다. */
const deadByAxis = () => {
  const m = new Map(MEANING_AXES.map((a) => [a, []]));
  for (const k of DEAD) m.get(k.split('.').pop()).push(k.split('.')[1]);
  return m;
};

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
      + ' ⇒ **여전히 B 지만 「안 읽어서 B」가 아니라 「읽어 보니 B」다**'
      + ` · ⚠️**타로 ⓑ 가 ${TAROT_B} 로 줄어도 이 줄은 안 줄었다** — 리추얼 \`lines\` 는 아직 면 축을 안 받았다(13장 §4-3)` },
  { id: 'a-tarot', when: (c) => c.file === 'tarot',
    slot: '{cardName} / {interp}', field: 'tarot.positions[].meaningKey (08장 §1·§6)',
    cond: `자리 ${LIVE.length} (모양 ${SHAPE} = 22 × {up,rev} × {core,love,work,self} 중 열리는 것)`,
    face: 'today', verdict: 'A', disposition: `★A 로 내렸다(13장 §4-2) · ⓑ **132 → ${TAROT_B}**`,
    why: `★★08장 §5 가 **모양과 자리를 갈랐다** — 뜻 키 ${SHAPE} 는 모양이고 **자리는 ${LIVE.length}** 다.`
      + ` ⓐ **${OLD_A}**(upright·reversed 그대로) · ⓒ **${OLD_C}**(날을 카드가 정한다 · 수리 후보) — 둘이 \`core\` 자리 ${CORE_SEATS} 를 채운다 ·`
      + ` ⓑ **${TAROT_B}**(= ${LIVE.length} − ${CORE_SEATS} · 면 축 love·work·self 는 옛 팩에 없다 · 감독 문구).`
      + ` ★빠진 **${DEAD.length}** 은 **폐기가 아니라 「원리적 미도달」**이다(아래 절).`
      + ' 옛 셀 110 중 **66**(`name` 22 · `keywords` 44)은 **모양 밖**이다 — 뜻 키가 아니라 다른 키 공간이다' },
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
L.push(`# 옛 셀 → 트레이스 매핑 **${VERSION}** — 타로 ⓑ 132 → ${TAROT_B} · 죽은 ${DEAD.length} 등재 (\`0226\` 조건 2-d)`);
L.push('');
L.push(`자 \`tools/measure/${SELF}\`. ★**앞 판 넷(\`0198-\`·\`0200-\`·\`0210-\`·\`0212-\`)은 그대로 남겼다** — 앞 보고들이 그 수를 인용한다.`);
L.push(`셀 정의는 v1 과 같다(한글이 든 리프 문자열) · 이식 대상 **${inScope.toLocaleString()}**.`);
L.push('');
L.push(`⚠️**셀 수는 이 회차에 안 바뀐다** — 바뀐 것은 \`a-tarot\` 이 **새 키 공간**을 어떻게 적는가다(옛 팩은 안 건드렸다).`);
L.push('');
L.push(`## 판정 — v1 → ${VERSION}`);
L.push('');
L.push(`| 판정 | v1(\`0199\`) | **${VERSION}** | 이동 |`);
L.push('|---|---|---|---|');
for (const v of VERDICTS.slice(0, 4)) {
  const n = count((r) => r.verdict === v);
  L.push(`| ${LABEL[v]} | ${V1[v].toLocaleString()} | **${n.toLocaleString()}**(${pc(n)}) | ${n - V1[v] >= 0 ? '+' : ''}${(n - V1[v]).toLocaleString()} |`);
}
L.push('');
L.push('## ★★타로 뜻 키 — **모양과 자리** (08장 §5 · `0226` 조건 2-d)');
L.push('');
L.push('| 무엇 | 키 | 어디서 |');
L.push('|---|---|---|');
L.push(`| 모양(키 공간 전체) | **${SHAPE}** | 22 × 정·역 2 × 뜻 축 4 |`);
L.push(`| ★자리(실제로 열린다) | **${LIVE.length}** | \`themeFor\` 를 면 전부에 돌려 연역 |`);
L.push(`| ★원리적 미도달 | **${DEAD.length}** | 모양 − 자리 (폐기 아님 · 아래) |`);
L.push(`| 그중 \`core\` 자리 | ${CORE_SEATS} | ⓐ ${OLD_A} + ⓒ ${OLD_C} — **이미 다 찼다** |`);
L.push(`| ★ⓑ(감독이 쓸 문구) | **${TAROT_B}** | 자리 ${LIVE.length} − \`core\` ${CORE_SEATS} · ★**132 에서 줄었다** |`);
L.push('');
L.push('### ★원리적 미도달 — 「폐기」가 아닌 이유');
L.push('');
L.push('`theme` 축 고르기는 **순서 규칙**이다(08장 §5 · ① `primary` → ② `secondary` → ③ 폴백 `core`).');
L.push('★**앞이 걸리면 뒤는 안 본다** ⇒ 어떤 카드는 `theme` 에 그 축을 **가지고 있어도** 그 뜻 키가 **어느 면에서도 안 나온다**');
L.push('(장이 이름으로 지목한 예: 12 매달린 사람 · 20 심판 — `primary` 가 `flow` 라 ①에서 걸려 `self` 를 못 쓴다).');
L.push('⇒ ★**자리를 지운 것이 아니라 「열리지 않음」을 적은 것이다.** 08장 §5 가 `flow` 뜻 키를 열면 **일부가 돌아온다**(지금은 안 연다 · 16장 §5).');
L.push('');
L.push('| 뜻 축 | 미도달 | 카드 |');
L.push('|---|---|---|');
for (const [ax, ids] of deadByAxis()) {
  if (!ids.length) { L.push(`| \`${ax}\` | **0** | — (하나도 안 죽는다) |`); continue; }
  const uniq = [...new Set(ids)].sort();
  L.push(`| \`${ax}\` | **${ids.length}** | ${uniq.map((i) => `\`${i}\``).join(' · ')} (${uniq.length} 장 × 정·역) |`);
}
L.push(`| **합** | **${DEAD.length}** | = 모양 ${SHAPE} − 자리 ${LIVE.length} |`);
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
L.push('');
L.push('⚠️**안 본 것**: 셀 내용(경로·축으로만 가른다) · 문장 품질 · vi 팩 · 「이 매핑이 옳은가」(감독 자리).');

mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/cell-map.json`, `${JSON.stringify(rows, null, 0)}\n`, 'utf8');
writeFileSync(`${OUT}/cell-map.md`, `${L.join('\n')}\n`, 'utf8');
console.log(L.join('\n'));
