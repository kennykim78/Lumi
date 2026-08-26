/**
 * ★★**보류 전수 — 사유·결정자·권고, 그리고 얼마나 오래 섰나** (2026-08-25 · 지시 `0090` 조건 3).
 *
 * ★`A14` 가 「성향 사유가 남아 있는지」를 단언한 것을 **모든 `pending` 으로 넓힌다.**
 *
 * > ★★**오래 선 보류는 결정이 아니라 방치다.**
 *
 * ★★**첫 판을 버렸다 — 그게 이 파일의 요지다.**
 *   처음엔 보류 7건을 **손으로 등재**하고 사유·결정자·권고를 **내가 채웠다.**
 *   그러자 「빠진 것 **0건**」이 나왔다 — ★**조건 3ⓑ 가 「고치지 마라 · 사유는 감독이 쓴다」인데
 *   내가 채워 넣어서 잴 것이 없어진 것이다.** 자기가 쓴 것을 자기가 검사하면 언제나 통과한다.
 *   ⇒ **정본을 읽는다**: 실제 등재(`TRAITS`·`KENNY_ITEMS`·`PENDING_VALUE_FLOWS`·`GAPS`·`HOLD`)를
 *   **import 해서** 그 안에 세 칸이 있는지 본다. 없으면 **없다고 적고 안 채운다.**
 *
 * ⚠️ **이 도구가 보는 것 / 안 보는 것**:
 *   - **본다**: 코드에 **선언된** 보류 등재 5종의 필드.
 *   - **안 본다**: 주석의 「나중에」 · 회차 문서 산문에만 있는 보류 · 사람 머릿속.
 *   ★**「목록에 없다」는 「보류가 없다」가 아니다.**
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { TRAITS } from '../engine/aggregate.js';
import { TRAIT_WHY } from './aggregate-card-rule.mjs';
import { HOLD, KENNY_ITEMS, PENDING_VALUE_FLOWS } from './release-gate.mjs';
import { GAPS } from './input-gap.mjs';
import { WAVE_GAP_VERDICTS } from './comp-coverage-matrix.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const DIR = join(ROOT, '.Lumi_doc', 'supervisor');

/** 지금 회차 — **최신 문서 번호**에서 구한다(손으로 적으면 그게 사본이다). */
export function currentSeq(dir = DIR) {
  if (!existsSync(dir)) return 0;
  const seqs = readdirSync(dir)
    .filter((f) => /^\d{4}.*\.md$/.test(f))
    .map((f) => Number(f.slice(0, 4)));
  return seqs.length ? Math.max(...seqs) : 0;
}

/**
 * ★**어느 필드가 어느 칸인가** — 등재마다 이름이 다르다(`why`·`what`·`reason`·`note`).
 *   ⚠️ 이건 **필드 이름의 사본**이다. 그래서 `P2` 가 「그 이름이 실제로 있나」를 문다.
 */
export const FIELD_MAP = Object.freeze({
  HOLD: { why: 'reason', decider: 'by', recommend: null },
  KENNY_ITEMS: { why: 'what', decider: 'source', recommend: null },
  PENDING_VALUE_FLOWS: { why: 'why', decider: null, recommend: null },
  TRAITS: { why: '(TRAIT_WHY — 별 파일)', decider: null, recommend: null },
  GAPS: { why: 'note', decider: null, recommend: null },
  WAVE_GAP_VERDICTS: { why: 'tension', decider: null, recommend: null },
});

/**
 * ★**나이를 재는 탐침은 항목 자신에게서 뽑는다** — 손으로 적으면 그것도 사본이다.
 *
 * ★★**첫 판은 등재마다 탐침 하나**였다. 그러니 **입력 갭 6건이 전부 같은 나이**로 나왔다
 *   (`meetTime` 과 `dwell` 이 같은 회차에 섰을 리 없는데). ⇒ **자가 굵으면 다른 것이 같아 보인다.**
 *   ⚠️ 탐침이 회차 문서에서 **0건**이면 `null` 로 둔다 — ★**「안 나왔다」를 「0회차」로 적지 않는다.**
 */
export function probeOf(registry, rec) {
  const strip = (s) => String(s || '').replace(/\*\*/g, '').replace(/[(),]/g, ' ').trim();
  if (registry === 'HOLD') return '전면 보류|정책 부분 전면';
  if (registry === 'KENNY_ITEMS') return strip(rec.key).split(/\s+/)[0];   // 「과금(가격·결제)」→ 「과금」
  if (registry === 'PENDING_VALUE_FLOWS') return rec.key;                   // `paidAt`·`report_purchase`
  if (registry === 'TRAITS') return rec.key;                               // `zodiacEra`·`likeShared`
  /* ★`장소(모임 지명)` 를 통째로 쓰면 **회차 문서에 0건**이 나온다 — 괄호 앞까지만 쓴다.
   *   ⚠️ 처음엔 통째로 썼고 `place` 가 「0건」으로 나왔다. **그건 부재가 아니라 탐침 오류였다.** */
  if (registry === 'GAPS') return strip(String(rec.needs).split('(')[0]);
  if (registry === 'WAVE_GAP_VERDICTS') return rec.art;
  return null;
}

/**
 * ★**여섯 번째 등재** — 아트보드 긴장표(`WAVE_GAP_VERDICTS`)의 `tension` 에도 **Kenny 대기**가 산다.
 *   ⚠️ 손으로 「`13j` 도 있다」고 적지 않는다 — **`tension` 에 Kenny 가 있는 것을 훑어서** 뽑는다.
 */
export function tensionPendings(table = WAVE_GAP_VERDICTS) {
  return Object.entries(table)
    /* ★2026-08-26(지시 `0100` §2ⓓ) — **닫힌 긴장은 보류가 아니다.** `tensionClosed` 가 있으면 뺀다.
     *   ⚠️ `tension` 문장은 **남아 있다**(무엇이 어떻게 정리됐는지의 이력) — 지우지 않고 **거른다.**
     *   ★그래야 「닫혔다」와 「없었다」가 안 뭉개진다. */
    .filter(([, v]) => v && !v.tensionClosed
      && typeof v.tension === 'string' && /Kenny/.test(v.tension))
    .map(([art, v]) => ({ art, ...v }));
}

/**
 * ★★**이 도구가 원리적으로 못 보는 보류** — 회차 **금지 절에만** 살고 코드 등재가 없는 것.
 *
 * ⚠️ 이건 목록이지 탐지가 아니다. 그래서 `P6` 이 **「정말 코드에 없나」를 grep 으로 문다** —
 *   나중에 누가 등재를 만들면 그 테스트가 **빨개져서** 이 목록을 지우라고 말한다.
 *   ★**「보이는 것이 전부다」로 읽히지 않게 여기 적는다.**
 */
export const OUTSIDE_REGISTRY = Object.freeze([
  { id: 'card.leader 라벨', probe: 'card\\.leader',
    why: '★코드에는 **키 참조 3곳**(`web/app.js`·`boardView.js`·`join.js`)뿐 — '
      + '어디에도 「보류」로 안 적혀 있다. **회차 금지 절이 유일한 기록**이다' },
]);

/** 등재 5종을 **한 형태로** 편다. 값은 **정본에서 가져온다**(내가 안 쓴다). */
export function readPendings() {
  const out = [];
  const push = (registry, id, what, rec, raw) => {
    out.push({
      registry, id, what,
      why: rec.why, decider: rec.decider, recommend: rec.recommend, since: rec.since,
      fields: FIELD_MAP[registry], probe: probeOf(registry, raw),
    });
  };
  push('HOLD', 'hold:policy', 'legal·과금·광고 전면 보류',
    { why: HOLD.reason, decider: HOLD.by, recommend: HOLD.recommend, since: HOLD.sinceSeq }, HOLD);
  for (const k of KENNY_ITEMS) {
    push('KENNY_ITEMS', `kenny:${k.key}`, k.key,
      { why: k.what, decider: k.source, recommend: k.recommend, since: k.sinceSeq }, k);
  }
  for (const f of PENDING_VALUE_FLOWS) {
    push('PENDING_VALUE_FLOWS', `flow:${f.key}`, `${f.key} — ${f.flow}`,
      { why: f.why, decider: f.decider, recommend: f.recommend, since: f.sinceSeq }, f);
  }
  for (const t of TRAITS.filter((x) => x.pending)) {
    push('TRAITS', `trait:${t.key}`, `성향 ${t.key}(${t.pending})`,
      { why: TRAIT_WHY[t.key], decider: t.decider, recommend: t.recommend, since: t.sinceSeq }, t);
  }
  for (const g of GAPS.filter((x) => !x.resolved)) {
    push('GAPS', `gap:${g.id}`, `입력 갭 ${g.id} — ${String(g.needs).replace(/\*\*/g, '')}`,
      { why: g.note, decider: g.decider, recommend: g.recommend, since: g.sinceSeq }, g);
  }
  for (const v of tensionPendings()) {
    push('WAVE_GAP_VERDICTS', `tension:${v.art}`, `아트보드 긴장 ${v.art}`,
      { why: v.tension, decider: v.decider, recommend: v.recommend, since: v.sinceSeq }, v);
  }
  return out;
}

/**
 * ★★**이력에서 뽑을 수 있는 것을 사람이 적게 하지 않는다** (2026-08-25 · 지시 `0092` 조건 2ⓓ).
 *
 * ★**앞 회차에 내가 틀린 자리다.** `0091` 은 「시작 회차 칸이 18/18 비어 있다」를 **결함으로 세고**
 *   감독에게 **`sinceSeq` 필드를 만들지** 물었다. 감독의 답은 **아니다** —
 *   `pending` 이 처음 등장한 회차는 **회차 파일이 안다.**
 *
 * > ★사람에게 적게 하면 **틀리고, 썩고, 두 곳이 갈린다**(이 저장소가 사본에서 겪은 그대로).
 *   ⇒ **사람 칸**과 **기계 칸**을 갈라 둔다. 기계 칸을 「빠졌다」로 세는 것은 **검사의 결함**이다.
 */
export const HUMAN_FIELDS = Object.freeze(['사유', '결정자', '권고']);
export const DERIVED_FIELDS = Object.freeze(['시작회차']);

/**
 * ★**사람 칸 중 빠진 것**(조건 3ⓐⓑ · `0092` 조건 2ⓒ) — **고치지 않는다. 감독이 쓴다.**
 *   ⚠️ 「사유가 문장 안에 섞여 있다」는 **있다로 안 센다** — 기계가 못 읽으면 없는 것과 같다.
 *   ⚠️ **`시작회차` 는 여기서 안 센다** — 기계가 뽑는다(`ages().firstMention`).
 */
export function incomplete(rows = readPendings()) {
  const miss = [];
  for (const r of rows) {
    const gaps = [];
    if (!r.why || String(r.why).length < 15) gaps.push('사유');
    if (!r.decider) gaps.push('결정자');
    if (!r.recommend) gaps.push('권고');
    if (gaps.length) miss.push({ registry: r.registry, id: r.id, gaps });
  }
  return miss;
}

/**
 * ★★**한글 경계를 물린다** — 「장소」가 **「저**장소**」**에 걸렸다(실측: `0007` 첫 언급 = 오탐).
 *
 * ★이 리포지터리가 여섯 번 만난 그 형태 — **문자열을 구조로 해석하는 코드**.
 *   한글엔 `\b` 가 없으니 **앞뒤에 한글이 오면 배제**한다(`golden-lint` L7 의 「결」 처리와 같은 자).
 */
export function hangulBounded(probe) {
  return probe.split('|')
    .map((p) => (/^[가-힣]+$/.test(p) ? `(?<![가-힣])${p}(?![가-힣])` : p))
    .join('|');
}

/**
 * ★**탐침이 흔한 낱말이면 첫 언급이 그 보류의 시작이 아닐 수 있다.**
 *   경계를 물려도 「과금」처럼 **매 회차 나오는 낱말**은 시작을 못 짚는다.
 *   ⇒ **수를 지우지 않고 「낮음」으로 표시**한다 — 지우면 재려던 것까지 사라진다.
 */
export function probeConfidence(probe, hitDocs, totalDocs) {
  if (!probe) return '없음';
  if (totalDocs && hitDocs / totalDocs > 0.4) return '낮음';
  return '보통';
}

/** 회차 문서 목록(번호 · 본문) — 나이 축의 정본. */
function docs(dir = DIR) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => /^\d{4}.*\.md$/.test(f)).sort()
    .map((f) => ({ seq: Number(f.slice(0, 4)), file: f, text: readFileSync(join(dir, f), 'utf8') }));
}

/**
 * ★★**나이는 자에 따라 다르다 — 세 자를 다 찍는다**(조건 3ⓒ).
 *
 * `firstMention` : 그 말이 **처음 나온** 회차 — 「언제부터 이야기됐나」
 * `firstBlocked` : **금지 절에 처음 실린** 회차 — 「언제부터 못 하게 됐나」
 * `declared`     : 등재가 **스스로 적은** 시작 회차 — 지금은 **아무도 안 적는다**
 *
 * ★★**셋이 갈리는 것 자체가 발견이다.** `13j` 는 첫 언급 `0016` · 첫 금지 `0056` 인데
 *   발주 `0090` 은 「`0069` 부터」라고 적었다 — **세 값이 다 다르다.**
 *   ⇒ **하나를 골라 「이게 나이다」로 적지 않는다**(고르면 나머지 둘이 조용히 사라진다).
 */
export function ages(rows = readPendings(), all = docs(), seq = currentSeq()) {
  const BLOCK = /(금지|⛔|스스로 안 한 것)/;
  return rows.map((r) => {
    if (!r.probe) return { ...r, firstMention: null, firstBlocked: null, declared: r.since, now: seq, ageByMention: null, ageByBlock: null, docs: 0 };
    const re = new RegExp(hangulBounded(r.probe));
    const hit = all.filter((d) => re.test(d.text));
    const blocked = hit.filter((d) => d.text.split('\n').some((ln) => re.test(ln) && BLOCK.test(ln)));
    const firstMention = hit.length ? hit[0].seq : null;
    const firstBlocked = blocked.length ? blocked[0].seq : null;
    return {
      ...r, firstMention, firstBlocked, declared: r.since, now: seq,
      ageByMention: firstMention === null ? null : seq - firstMention,
      ageByBlock: firstBlocked === null ? null : seq - firstBlocked,
      docs: hit.length, confidence: probeConfidence(r.probe, hit.length, all.length),
    };
  }).map((r) => {
    /* ★**읽어서 확인한 것이 있으면 그 값으로 순위를 매긴다** — 자동값은 지우지 않고 옆에 남긴다
     *   (지우면 「자가 맞았다」로 읽힌다). 확인 안 한 것은 **확인 안 했다고 표시**한다. */
    const c = confirmedOf(r.id);
    const startSeq = c ? c.realFirst : r.firstMention;
    return { ...r, confirmed: c, startSeq,
      age: startSeq === null ? null : seq - startSeq };
  }).sort((a, b) => (b.age ?? -1) - (a.age ?? -1));
}

/**
 * ★★**읽어서 확인한 나이** — 자동 탐침의 첫 언급이 **그 보류 이야기였나**를 사람이 확인한 것.
 *
 * ★**낱말 일치는 주제 일치가 아니다.** 확인 없이 순위를 발표하면 **오탐이 1등**을 한다
 *   (실측: `place` 가 `0010` 로 **82회차 1등**이었는데, 그 줄은 **카피 논의**였다).
 *
 * ⚠️ **여기 없는 항목은 「확인 안 한 것」이다** — 「맞다」가 아니다. 출력이 그렇게 표시한다.
 */
export const AGE_CONFIRMED = Object.freeze([
  {
    id: 'gap:place', verdict: '오탐', autoFirst: 10, realFirst: 85,
    why: '`0010` 은 **카피 논의**(「뭔가를 벌여 보세요를 장소 하나로」)다. '
      + '입력 갭으로서의 첫 등장은 **`0085`**(「안 받는 입력 5종」 표) — `0086` 이 「모임 장소 · `14i` 행」으로 잇는다',
  },
  /* ★**자동값이 맞은 것도 등재한다** — 「확인했더니 맞더라」와 「확인 안 했다」는 다르다.
   *   근거는 `0044` 의 인용 한 줄이다:
   *   「배포에 필요한 정책 부분은 모두 보류. 전체 시스템 및 테스트가 완료 후 진행. **과금 및 광고 역시 이후에 지정.**」 */
  { id: 'hold:policy', verdict: '실물', autoFirst: 44, realFirst: 44,
    why: '`0044` 에 **Kenny 원문**이 있다 — 그 줄이 이 보류가 선 자리다(자동값과 일치)' },
  { id: 'kenny:과금(가격·결제)', verdict: '실물', autoFirst: 44, realFirst: 44,
    why: '같은 `0044` 원문의 「과금 … 이후에 지정」 — 탐침 신뢰는 낮았지만 **읽어 보니 맞았다**' },
  { id: 'kenny:광고', verdict: '실물', autoFirst: 44, realFirst: 44,
    why: '같은 `0044` 원문의 「광고 역시 이후에 지정」' },
  {
    id: 'tension:13j', verdict: '실물(주제 다름)', autoFirst: 16, realFirst: 69,
    why: '`0016` 은 **아트보드 `13j` 자체**를 말한 것이고, **「서버 긴장 · Kenny 확인 대기」라는 보류**가 선 것은 '
      + '`0069` 다(발주 `0092` 도 그렇게 적었다). ★**같은 이름의 다른 것** — 장(章)과 그 장의 보류는 다르다',
  },
]);
const confirmedOf = (id) => AGE_CONFIRMED.find((c) => c.id === id) || null;

/** ★**오래 선 보류** — 문턱은 관측이지 법이 아니다(발주 예상이 「10회차」를 지목했다). */
export const STALE_ROUNDS = 10;

if (process.argv[1] && process.argv[1].endsWith('pending-audit.mjs')) {
  const rows = ages();
  const stale = rows.filter((r) => (r.age ?? 0) >= STALE_ROUNDS);
  const split = rows.filter((r) => r.firstMention !== null && r.firstBlocked !== null
    && r.firstMention !== r.firstBlocked);
  console.log('\n=== 보류 전수 — 사유·결정자·권고·나이(지시 0090 조건 3) ===\n');
  console.log(`  지금 회차 ${rows[0] ? rows[0].now : '?'} · **선언된 보류 ${rows.length}건**`
    + ` · ★**${STALE_ROUNDS}회차 이상 ${stale.length}건**\n`);
  console.log('   나이(회차)          등재                 보류');
  for (const r of rows) {
    const mark = (r.age ?? 0) >= STALE_ROUNDS ? '★' : ' ';
    const a = (v) => (v === null || v === undefined ? ' —' : String(v).padStart(3));
    console.log(`  ${mark} **${a(r.age)}회차**  ${r.registry.padEnd(20)} ${r.what}`
      + (r.confirmed ? `  [읽어서 확인 · ${r.confirmed.verdict}]` : '  [⚠️확인 안 함]'));
    if (r.confirmed) {
      console.log(`        ★자동 첫 언급 ${String(r.confirmed.autoFirst).padStart(4, '0')}`
        + ` → **읽어서 ${String(r.confirmed.realFirst).padStart(4, '0')}** — ${r.confirmed.why}`);
    }
    console.log(`        첫 언급 ${r.firstMention === null ? '—' : String(r.firstMention).padStart(4, '0')}`
      + ` · 첫 금지 ${r.firstBlocked === null ? '—' : String(r.firstBlocked).padStart(4, '0')}`
      + ` · ★시작 회차 = **기계가 뽑는다**(사람 칸 아님) · 회차문서 ${r.docs}건`
      + (r.confidence === '낮음' ? ' · ⚠️**탐침 신뢰 낮음**(흔한 낱말 — 시작을 못 짚는다)' : ''));
  }
  const miss = incomplete();
  console.log(`\n  ── ★**사람 칸**(${HUMAN_FIELDS.join('·')})이 빠진 것 **${miss.length}/${rows.length}건** `
    + '(★고치지 않는다 — 감독이 쓴다) ──');
  const tally = {};
  for (const m of miss) {
    console.log(`   ${m.registry.padEnd(20)} ${m.id.padEnd(26)} ${m.gaps.join(' · ')} 없음`);
    for (const g of m.gaps) tally[g] = (tally[g] || 0) + 1;
  }
  if (!miss.length) console.log('   (없음) ⚠️ 0 이면 **내가 채운 것은 아닌지** 의심해라');
  console.log(`\n   칸별: ${Object.entries(tally).map(([k, v]) => `${k} ${v}건`).join(' · ') || '없음'}`);
  console.log(`\n  ── ★★나이가 자마다 갈린 것 ${split.length}건 ──`);
  for (const r of split) {
    console.log(`   ${r.what} — 첫 언급 ${String(r.firstMention).padStart(4, '0')}`
      + ` ≠ 첫 금지 ${String(r.firstBlocked).padStart(4, '0')}`);
  }
  console.log(`\n  ── 이 도구가 못 보는 보류 ${OUTSIDE_REGISTRY.length}건(코드 등재 없음 · 회차 금지 절에만 산다) ──`);
  for (const o of OUTSIDE_REGISTRY) console.log(`   ${o.id} — ${o.why}`);
  console.log(`\n  ── 권고 대기 ${rows.filter((r) => !r.recommend).length}건 —`
    + ' ★**감독 입력 대기**(`0092` 조건 2ⓒ · Kenny 결정 4건 회신 후 채워진다). 내가 안 채운다 ──');
  console.log('\n★★**이력에서 뽑을 수 있는 것을 사람이 적게 하지 않는다.**');
  console.log(`   사람 칸 ${HUMAN_FIELDS.join('·')} / 기계 칸 ${DERIVED_FIELDS.join('·')}`
    + ' — ★기계 칸을 「빠졌다」로 세면 그건 **검사의 결함**이다(`0091` 이 그랬다).');
  console.log('★★**오래 선 보류는 결정이 아니라 방치다.**');
  console.log('★**나이는 자에 따라 다르다** — 하나를 골라 적으면 나머지 둘이 조용히 사라진다.');
  console.log('⚠️ **첫 언급은 낱말 일치다** — 같은 낱말이 다른 이야기일 수 있다');
  console.log('   (실측: `place` 의 `0010` 은 **입력 갭이 아니라 카피 논의**였다 · 「저장소」 오탐은 경계로 막았다).');
  console.log('⚠️ **선언된 보류만 본다** — 주석의 「나중에」·회차 산문에만 있는 보류는 안 본다.\n');
}
