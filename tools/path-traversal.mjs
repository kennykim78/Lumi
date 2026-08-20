/**
 * **실데이터 통과 이력** 축 (2026-08-20 신설 · 지시 0054 조건 2).
 *
 * ★**왜** — `0053` 에서 갈랐다: **「유닛 테스트가 있다」와 「실데이터가 그 경로로 지나간 적이 있다」는 다른 축**이다.
 *   `untilKind:날짜` 는 유닛은 통과하는데 **면제가 0건**이라 실데이터가 날짜 비교 경로로 **한 번도 안 갔다.**
 *   유닛만 보고 안심하면 **실데이터가 처음 오는 날이 초행길**이 된다.
 *
 * ★**합성 대조군으로 경로를 한 번 돌린다** — 실선언은 **한 글자도 안 건드린다**(주입 전후를 나란히 찍는다).
 *   ⚠️ **이건 「실데이터 통과」가 아니다.** 합성 통과는 **로직이 도는지**만 말한다 —
 *   그래서 `real` 과 `synthetic` 을 **다른 칸**에 적는다. 뭉치면 유닛과 같은 착각을 다시 만든다.
 *
 * ⚠️ **이 검사가 보지 않는 것**:
 *   · 여기 **등재한 경로**만 본다. 등재는 손으로 한다 — 코드에서 「경로」를 전수 파생할 방법이 없다.
 *   · 「통과했다」는 **분기에 들어갔다**는 뜻이지 **결과가 맞다**는 뜻이 아니다.
 *
 *   node tools/path-traversal.mjs
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

function liveSnapshot() {
  const dir = join(ROOT, '_comp-import');
  if (!existsSync(dir)) return null;
  const f = readdirSync(dir).find((x) => x === 'live-Yeona-Redesign.dc.html');
  return f ? readFileSync(join(dir, f), 'utf8') : null;
}

/**
 * ★**죽은 가지 ↔ 미도달 가지** (2026-08-20 · 지시 0056 조건 2ⓑ) — **둘은 처방이 다르다.**
 *
 * | 부류 | 뜻 | 처방 |
 * |---|---|---|
 * | **죽음** | **아무도 안 부른다** — 호출자가 0이거나, 합성으로도 발화 못 시킨다 | **지운다**(살릴 이유를 못 대면) |
 * | **미도달** | **부르는데 실데이터가 그 모양으로 온 적이 없다** | **합성으로 한 번 돌려 보고 초행길 표시를 유지** |
 *
 * ★**잣대를 둘 쓴다** — 정적(호출자 수)만 보면 「호출은 되는데 조건이 원리적으로 거짓」인 가지를
 *   미도달로 잘못 부른다. 그래서 **합성 발화**(동적)를 같이 본다. 둘 다 있어야 「부를 수 있다」가 선다.
 *   ⚠️ 합성 발화 칸이 `null` 이면 **아직 대조군을 안 만든 것**이다 — 「못 시킨 것」과 갈라 적는다.
 */
export const BRANCH_KIND = Object.freeze({ DEAD: '죽음', UNREACHED: '미도달', UNKNOWN: '미판정' });

/**
 * 그 함수를 **부르는 자리가 있나** — 정적 잣대.
 *
 * ⚠️ **1판이 틀렸다(자기 결함 · 기록 · 2026-08-20)** — 두 가지를 빼먹어 **호출자 0** 이 나왔다:
 *   ① **자기 파일 안의 호출을 뺐다** — `comp-coverage-matrix` 의 CLI 블록이 `expiryWatch()` 를 부른다.
 *      「정의한 파일」과 「부르지 않는 파일」은 다르다.
 *   ② **`m.expiryWatch(` 같은 멤버 호출을 뺐다** — 앞 글자가 `.` 이라 정규식이 걸러 냈다.
 *   ★**세 회차 연속 같은 자리다** — `0 을 보면 대상이 아니라 잣대를 먼저 연다`.
 *   그래서 정의 줄만 지우고 **남은 호출을 전부 센다**(멤버 형태 포함).
 */
export function callersOf(fnName) {
  const dirs = [join(ROOT, 'tools'), join(ROOT, '.claude', 'skills')];
  const out = [];
  const walk = (d) => {
    if (!existsSync(d)) return;
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      if (!/\.mjs$/.test(e.name)) continue;
      if (/\.test\.mjs$|\.selftest\.mjs$/.test(e.name)) continue;   // 유닛은 「부른다」의 근거가 아니다(그게 다른 축이다)
      // 정의한 **줄**만 지운다 — 파일째 빼면 자기 파일 안의 CLI 호출이 안 보인다.
      const src = readFileSync(p, 'utf8')
        .split('\n')
        .filter((ln) => !new RegExp(`export\\s+(?:async\\s+)?(?:function\\s+${fnName}\\b|const\\s+${fnName}\\s*=)`).test(ln))
        .join('\n');
      const rel = p.slice(ROOT.length + 1).split('\\').join('/');
      // 멤버 호출(`m.expiryWatch(`)도 호출이다 — 앞 글자가 `.` 이라고 빼면 수입해 쓰는 자리를 전부 놓친다.
      const hits = (src.match(new RegExp(`(?<![\\w$])${fnName}\\s*\\(`, 'g')) || []).length;
      if (hits) out.push(`${rel}×${hits}`);
    }
  };
  dirs.forEach(walk);
  return out;
}

/**
 * 등재된 경로. `unit` = 유닛 테스트가 덮나 · `probe` = 실데이터로 몇 번 지나갔나(0 이면 초행길).
 * ★그리고 초행길은 **죽음 ↔ 미도달**로 한 번 더 갈린다(`BRANCH_KIND`).
 */
export async function traversal() {
  const m = await import('./comp-coverage-matrix.mjs');
  const rp = await import('./request-probe.mjs');
  const live = liveSnapshot();
  if (!live) return { skip: '컴프 스냅샷 부재', paths: [] };
  const { rows } = m.matrix(live);
  const ew = m.expiryWatch(rows, '2026-08-20');
  const sa = m.standingAudit(rows, live);
  const pr = rp.probe(live);

  const paths = [
    { id: 'expiry:날짜 비교', unit: true, real: ew.date.length, fn: 'exemptionExpired', synth: 'injectDateExemption',
      why: '`exemptionExpired` 의 `untilKind === 날짜` 가지 — 면제가 0건이라 실데이터가 안 지난다' },
    { id: 'expiry:사건 회수', unit: true, real: ew.event.length, fn: 'expiryWatch', synth: 'injectEventExemption',
      why: '사건형 면제 목록 — 지금 0건' },
    { id: 'expiry:만료 회수됨', unit: true, real: ew.expired.length, fn: 'exemptionExpired', synth: 'injectDateExemption',
      why: '`untilMet` 이 찍혀 다시 막히는 가지 — 실데이터 1건 통과 이력 있음' },
    { id: 'standing:대리 지표', unit: true, real: sa.proxied, fn: 'standingAudit', synth: null,
      why: '`standing.proxy` 평가 — `14f` 하나가 지난다' },
    { id: 'standing:기계 판정', unit: true, real: sa.machineSeen, fn: 'standingAudit', synth: 'injectStandingMachine',
      why: '`standing.machine === true` 가지 — 실데이터 0(선언 0건) · 유닛 2026-08-20(조건 2ⓐ) · '
        + '**평가기 없는 선언은 이제 터진다**(0058 조건 5ⓑ — 첫 실선언이 조용히 통과하지 않는다)' },
    { id: 'probe:구간 계측', unit: true, real: pr.filter((r) => r.meter === '구간').length, fn: 'probe', synth: null,
      why: '앵커가 아트보드 id 라 구간으로 세는 가지' },
    { id: 'probe:전역 계측', unit: true, real: pr.filter((r) => r.meter === '전역').length, fn: 'probe', synth: null,
      why: '앵커 없는 등록 — 전역으로 센다' },
    { id: 'probe:앵커 실패', unit: true, real: pr.filter((r) => r.anchored === false).length, fn: 'probe', synth: 'injectAnchorFailure',
      why: '앵커가 컴프에 없어 **판정하지 않는** 가지 — 실데이터 0(표 ㉓ 의 그 자리)' },
    { id: 'probe:발신 전', unit: true, real: rp.pendingOf(pr).length, fn: 'pendingOf', synth: null,
      why: '`pending` 제외 가지 — 이번 회차부터 6건 지난다' },
  ];
  // ★합성 발화 실측 — 「부를 수 있나」를 **돌려서** 확인한다(선언을 읽는 것이 아니다).
  const fired = await synthFirings();
  for (const p of paths) {
    p.firstTime = p.real === 0;
    p.callers = callersOf(p.fn);
    p.fired = p.synth ? (fired[p.synth] ?? null) : null;
    // 실데이터가 지났으면 이 분류는 필요 없다(살아 있는 경로다).
    if (!p.firstTime) { p.kind = null; continue; }
    if (!p.callers.length) p.kind = BRANCH_KIND.DEAD;             // 아무도 안 부른다
    else if (p.fired === true) p.kind = BRANCH_KIND.UNREACHED;    // 부르고, 합성으로 발화한다
    else if (p.fired === false) p.kind = BRANCH_KIND.DEAD;        // 부르는데 합성으로도 발화 못 시켰다
    else p.kind = BRANCH_KIND.UNKNOWN;                            // ★대조군 미작성 — 「못 시킨 것」과 갈라 적는다
  }
  return { skip: null, paths };
}

/**
 * ★**합성 대조군** — 날짜 비교 경로를 실제로 통과시킨다(조건 2ⓐ). 실선언은 **안 건드린다.**
 * @returns {{before:object, after:object, injected:object, defects:string[]}}
 */
export async function injectDateExemption(today = '2026-08-20') {
  const m = await import('./comp-coverage-matrix.mjs');
  const live = liveSnapshot();
  if (!live) return { skip: '컴프 스냅샷 부재' };
  const { rows } = m.matrix(live);
  const before = m.expiryWatch(rows, today);

  // 합성 행 — **복사본에만** 얹는다(원본 `rows` 는 그대로다).
  const future = { closed: false, blocking: false, untilKind: '날짜', until: '2099-01-01',
    note: '합성 대조군 — 아직 안 지난 날짜(만료 아님)' };
  const past = { closed: false, blocking: false, untilKind: '날짜', until: '2020-01-01',
    note: '합성 대조군 — 이미 지난 날짜(만료 회수돼야 한다)' };
  const injected = [...rows, { art: 'SYNTH', conflicts: [future, past] }];
  const after = m.expiryWatch(injected, today);

  const defects = [];
  if (after.date.length - before.date.length !== 1) {
    defects.push(`미래 날짜형이 \`date\` 칸에 안 들어왔다 — 전 ${before.date.length} · 후 ${after.date.length}`);
  }
  if (after.expired.length - before.expired.length !== 1) {
    defects.push(`지난 날짜형이 \`expired\` 로 **회수되지 않았다** — 전 ${before.expired.length} · 후 ${after.expired.length}`);
  }
  // 경계 — `until === today` 는 **만료**여야 한다(`<=` 로 적혀 있다).
  const edge = m.exemptionExpired({ closed: false, blocking: false, untilKind: '날짜', until: today }, today);
  if (edge !== true) defects.push(`경계(until === today)가 만료로 안 잡힌다 — \`<=\` 인데 ${edge}`);
  // 오늘을 안 주면 날짜형은 **판정하지 않는다**(추측으로 만료시키지 않는다).
  const noToday = m.exemptionExpired({ closed: false, blocking: false, untilKind: '날짜', until: '2020-01-01' }, null);
  if (noToday !== false) defects.push(`\`today\` 없이 만료로 판정했다 — 추측으로 회수하면 안 된다(${noToday})`);

  return { before, after, injected: { future, past }, defects, today };
}

/**
 * ★**합성 대조군 — 사건형 면제와 그 회수**(2026-08-20 · 지시 0056 조건 2ⓒ).
 * 사건형은 **기계가 못 본다**(선언 `untilMet` 만 본다) — 그 「못 봄」이 실제로 그렇게 도는지 돌려 본다.
 * ⚠️ 실선언은 안 건드린다. 결함이 나오면 **고치지 않고 적는다**(조건 2ⓒ).
 */
export async function injectEventExemption(today = '2026-08-20') {
  const m = await import('./comp-coverage-matrix.mjs');
  const live = liveSnapshot();
  if (!live) return { skip: '컴프 스냅샷 부재' };
  const { rows } = m.matrix(live);
  const before = m.expiryWatch(rows, today);

  const pending = { closed: false, blocking: false, untilKind: '사건', until: '합성 — 첫 배포',
    note: '합성 대조군 — 사건이 아직 안 일어났다(감시 목록에 남아야 한다)' };
  const met = { closed: false, blocking: false, untilKind: '사건', until: '합성 — 첫 배포',
    untilMet: { at: '2026-08-20', by: '합성 대조군' },
    note: '합성 대조군 — 사건이 일어났다고 선언됐다(회수돼 다시 막혀야 한다)' };
  const after = m.expiryWatch([...rows, { art: 'SYNTH-EVENT', conflicts: [pending, met] }], today);

  const defects = [];
  if (after.event.length - before.event.length !== 1) {
    defects.push(`사건형 미도래가 \`event\` 감시 칸에 안 들어왔다 — 전 ${before.event.length} · 후 ${after.event.length}`);
  }
  if (after.expired.length - before.expired.length !== 1) {
    defects.push(`\`untilMet\` 선언이 **회수되지 않았다** — 전 ${before.expired.length} · 후 ${after.expired.length}`);
  }
  // ★사건형은 **날짜와 무관**하다 — 100년 뒤를 줘도 선언 없이는 만료가 아니다(추측 금지).
  if (m.exemptionExpired(pending, '2099-12-31') !== false) defects.push('사건형이 날짜로 만료됐다 — 선언 없이 회수하면 안 된다');
  // ★회수되면 **다시 막는다**. 이게 「만료가 회수되면 초록이 빨개진다」의 실물이다.
  if (m.conflictBlocks(met, today) !== true) defects.push('회수된 면제가 다시 막지 않는다 — 영구 면제는 면제가 아니라 삭제다');
  if (m.conflictBlocks(pending, today) !== false) defects.push('미도래 사건형이 막고 있다 — 면제가 면제로 안 선다');
  return { before, after, defects, fired: after.event.length > before.event.length, today };
}

/**
 * ★**합성 대조군 — 앵커 실패**(2026-08-20 · 지시 0056 조건 2ⓒ · 표 ㉓ 「대상 부재 ↔ 조건 충족」).
 * 앵커가 문서에 없으면 **판정하지 않는다**(`met=false`)가 선언이다 — 그 선언대로 도는지 본다.
 * ★그리고 **앵커를 안 걸었을 때**(`anchored === null`)와 갈라 본다 — 이 둘이 섞이면 표 ㉓ 이 무너진다.
 */
export async function injectAnchorFailure() {
  const rp = await import('./request-probe.mjs');
  const live = liveSnapshot();
  if (!live) return { skip: '컴프 스냅샷 부재' };
  const NEEDLE = '오늘';   // 컴프에 실재하는 흔한 낱말(실측 135회)이면 족하다(니들 충족 여부와 앵커를 가르는 것이 요지다)
  const synth = [
    { id: 'SYNTH-A1', anchor: 'id="존재하지-않는-아트보드-zz9"', needle: NEEDLE, expect: 'present', sent: '2026-08-20', kind: '요청', kindWhy: '합성' },
    { id: 'SYNTH-A2', anchor: null, needle: NEEDLE, expect: 'present', sent: '2026-08-20', kind: '요청', kindWhy: '합성' },
    { id: 'SYNTH-A3', anchor: 'id="존재하지-않는-아트보드-zz9"', needle: '이 문자열은 컴프에 없다 zz9', expect: 'absent', sent: '2026-08-20', kind: '요청', kindWhy: '합성' },
  ];
  const [a1, a2, a3] = rp.probe(live, synth);
  const defects = [];
  if (a1.anchored !== false) defects.push(`없는 앵커가 \`anchored=false\` 로 안 잡힌다 — ${a1.anchored}`);
  if (a1.met !== false) defects.push('앵커가 없는데 **판정했다** — 「대상 부재」를 「조건 미충족」과 섞으면 안 된다');
  if (a2.anchored !== null) defects.push(`앵커를 안 건 항목이 \`null\` 이 아니다 — ${a2.anchored}(안 걸었다 ↔ 없다 가 섞인다)`);
  if (a2.met !== true) defects.push('앵커 없는 전역 계측이 니들을 못 셌다(합성 니들이 컴프에 없다면 이 검사 자체가 헛것이다)');
  // ★`absent` 기대 + 앵커 부재 = **거짓 초록의 자리**(표 ㉓ 의 원 사고). 여기서 `met=false` 여야 한다.
  if (a3.met !== false) defects.push('★`absent` 기대인데 앵커가 없는 채로 **반영됨**이 떴다 — 표 ㉓ 의 그 사고가 되살아났다');
  return { rows: [a1, a2, a3], defects, fired: a1.anchored === false };
}

/**
 * ★**합성 대조군 — 상시 조건의 「기계가 본다」 가지**(2026-08-20 · 지시 0056 조건 2ⓐ).
 * ⚠️ **여기서 나온 것을 고치지 않는다**(조건 2ⓒ) — 적기만 한다.
 */
export async function injectStandingMachine() {
  const m = await import('./comp-coverage-matrix.mjs');
  const live = liveSnapshot();
  if (!live) return { skip: '컴프 스냅샷 부재' };
  const { rows } = m.matrix(live);
  const before = m.standingAudit(rows, live);
  // ★2026-08-20(지시 0058 조건 5) — **평가기 없는 `machine: true` 는 이제 터진다.**
  //   `0057` 이 「선언인데 보는 코드가 없다」를 적어 뒀고, 감독이 **ⓑ(선언을 막는다)** 를 골랐다.
  const bare = { closed: true, blocking: false, verdict: '합성',
    standing: { condition: '합성 — 평가기 없는 기계 선언', machine: true } };
  let blocked = null;
  try { m.standingAudit([...rows, { art: 'SYNTH-BARE', conflicts: [bare] }], live); blocked = false; }
  catch (e) { blocked = /보는 코드/.test(e.message); }

  // 평가기를 동반한 선언은 **실제로 본다**(`held` 가 참/거짓으로 찬다).
  const k = { closed: true, blocking: false, verdict: '합성',
    standing: { condition: '합성 — 기계가 보는 조건', machine: true, check: (src) => String(src).includes('id="14f"') } };
  const after = m.standingAudit([...rows, { art: 'SYNTH-STANDING', conflicts: [k] }], live);

  const defects = [];
  if (after.machineSeen - before.machineSeen !== 1) {
    defects.push(`\`machine:true\` 가 기계 칸에 안 들어왔다 — 전 ${before.machineSeen} · 후 ${after.machineSeen}`);
  }
  if (after.proxied !== before.proxied) defects.push('기계 선언이 대리 지표 칸으로 샜다(두 칸이 안 갈린다)');
  const item = after.items.find((x) => x.art === 'SYNTH-STANDING');
  if (!item) defects.push('합성 상시 조건이 목록에 안 실렸다');
  const verified = !!(item && item.held !== null);
  if (!verified) defects.push('평가기를 줬는데도 `held` 가 비었다 — 기계 판정이 안 돈다');
  if (!blocked) defects.push('★평가기 없는 `machine:true` 가 **안 막힌다** — 첫 실선언이 조용히 통과한다');
  return { before, after, defects, blocked, fired: after.machineSeen > before.machineSeen, verified };
}

/** 합성 대조군을 한 번씩 돌려 **발화 여부만** 모은다(경로 분류가 이 수를 쓴다). */
export async function synthFirings() {
  const out = {};
  const runs = [['injectDateExemption', injectDateExemption], ['injectEventExemption', injectEventExemption],
    ['injectAnchorFailure', injectAnchorFailure], ['injectStandingMachine', injectStandingMachine]];
  for (const [name, fn] of runs) {
    try {
      const r = await fn();
      out[name] = r.skip ? null : (name === 'injectDateExemption' ? r.after.date.length > r.before.date.length : !!r.fired);
    } catch { out[name] = false; }   // 합성으로도 못 돌면 발화 못 하는 것이다(그렇게 적힌다)
  }
  return out;
}

if (isMain(import.meta.url)) {
  (async () => {
    const t = await traversal();
    if (t.skip) { console.log(`SKIP — ${t.skip}`); return; }
    const first = t.paths.filter((p) => p.firstTime);
    console.log(`실데이터 통과 이력 — 등재 경로 **${t.paths.length}개** · **관측 0(초행길) ${first.length}개**`
      + ` · 유닛 없음 ${t.paths.filter((p) => !p.unit).length}`);
    for (const p of t.paths) {
      const kind = p.kind ? ` · **${p.kind}**(호출자 ${p.callers.length} · 합성 발화 ${p.fired === null ? '대조군 없음' : (p.fired ? 'O' : '**X**')})` : '';
      console.log(`    ${p.firstTime ? '◇' : '✔'} ${p.id.padEnd(18)} 유닛 ${p.unit ? 'O' : '**X**'} · 실데이터 ${p.real}${kind}`
        + `${p.firstTime ? '  ← ★**초행길**' : ''}  — ${p.why}`);
    }
    console.log('  ★**유닛 있음 ↔ 실데이터 통과 있음은 다른 축이다** — 나란히 찍는 것이 이 표의 전부다.');
    console.log(`  ★**초행길은 다시 갈린다**(조건 2ⓑ) — 죽음 ${t.paths.filter((p) => p.kind === BRANCH_KIND.DEAD).length}`
      + ` · 미도달 ${t.paths.filter((p) => p.kind === BRANCH_KIND.UNREACHED).length}`
      + ` · 미판정 ${t.paths.filter((p) => p.kind === BRANCH_KIND.UNKNOWN).length}(대조군 미작성)`
      + ` · **유닛 없음 ${t.paths.filter((p) => !p.unit).length}**`);
    console.log('    죽음 = 아무도 안 부른다(합성으로도 발화 못 시킨다) → 지운다 · 미도달 = 부르는데 실데이터가 그 모양으로 온 적 없다 → 합성으로 돌려 둔다.');

    const inj = await injectDateExemption();
    console.log(`\n합성 대조군(날짜 경로) — 주입 전 date ${inj.before.date.length}·expired ${inj.before.expired.length}`
      + ` → 주입 후 date ${inj.after.date.length}·expired ${inj.after.expired.length}`
      + ` · **결함 ${inj.defects.length}건**`);
    for (const d of inj.defects) console.log(`    ⛔ ${d}`);
    if (!inj.defects.length) console.log('  ★경로는 돈다 — 미래 날짜는 감시로, 지난 날짜는 회수로, 경계는 만료로, `today` 없으면 판정 보류.');

    // ★나머지 초행길 3(조건 2ⓒ) — **한 번씩 돌리고, 결함이 나오면 고치지 않고 적는다.**
    const ev = await injectEventExemption();
    console.log(`\n합성 대조군(사건 회수) — 주입 전 event ${ev.before.event.length}·expired ${ev.before.expired.length}`
      + ` → 후 event ${ev.after.event.length}·expired ${ev.after.expired.length} · **결함 ${ev.defects.length}건**`);
    for (const d of ev.defects) console.log(`    ⛔ ${d}`);

    const af = await injectAnchorFailure();
    console.log(`\n합성 대조군(앵커 실패) — 없는 앵커 anchored=${af.rows[0].anchored}/met=${af.rows[0].met}`
      + ` · 앵커 미선언 anchored=${af.rows[1].anchored}/met=${af.rows[1].met}`
      + ` · absent 기대+앵커 부재 met=${af.rows[2].met} · **결함 ${af.defects.length}건**`);
    for (const d of af.defects) console.log(`    ⛔ ${d}`);

    const sm = await injectStandingMachine();
    console.log(`\n합성 대조군(기계 판정) — machineSeen ${sm.before.machineSeen} → ${sm.after.machineSeen}`
      + ` · 조건 평가됨 ${sm.verified ? 'O' : '**X**'} · **결함 ${sm.defects.length}건**`);
    for (const d of sm.defects) console.log(`    ⛔ ${d}`);

    console.log('\n  ⚠️ **합성 통과는 실데이터 통과가 아니다** — 로직이 도는 것만 봤다(칸을 갈라 적는 이유).');
    console.log('  ⚠️ **결함은 고치지 않는다**(조건 2ⓒ) — 적는 것이 이번 회차의 일이다.');
  })();
}
