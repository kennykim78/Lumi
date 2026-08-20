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
 * 등재된 경로. `unit` = 유닛 테스트가 덮나 · `probe` = 실데이터로 몇 번 지나갔나(0 이면 초행길).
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
    { id: 'expiry:날짜 비교', unit: true, real: ew.date.length,
      why: '`exemptionExpired` 의 `untilKind === 날짜` 가지 — 면제가 0건이라 실데이터가 안 지난다' },
    { id: 'expiry:사건 회수', unit: true, real: ew.event.length,
      why: '사건형 면제 목록 — 지금 0건' },
    { id: 'expiry:만료 회수됨', unit: true, real: ew.expired.length,
      why: '`untilMet` 이 찍혀 다시 막히는 가지 — 실데이터 1건 통과 이력 있음' },
    { id: 'standing:대리 지표', unit: true, real: sa.proxied,
      why: '`standing.proxy` 평가 — `14f` 하나가 지난다' },
    { id: 'standing:기계 판정', unit: false, real: sa.machineSeen,
      why: '`standing.machine === true` 가지 — **유닛도 없고 실데이터도 0**(선언만 있다)' },
    { id: 'probe:구간 계측', unit: true, real: pr.filter((r) => r.meter === '구간').length,
      why: '앵커가 아트보드 id 라 구간으로 세는 가지' },
    { id: 'probe:전역 계측', unit: true, real: pr.filter((r) => r.meter === '전역').length,
      why: '앵커 없는 등록 — 전역으로 센다' },
    { id: 'probe:앵커 실패', unit: true, real: pr.filter((r) => r.anchored === false).length,
      why: '앵커가 컴프에 없어 **판정하지 않는** 가지 — 실데이터 0(표 ㉓ 의 그 자리)' },
    { id: 'probe:발신 전', unit: true, real: rp.pendingOf(pr).length,
      why: '`pending` 제외 가지 — 이번 회차부터 6건 지난다' },
  ];
  for (const p of paths) p.firstTime = p.real === 0;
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

if (isMain(import.meta.url)) {
  (async () => {
    const t = await traversal();
    if (t.skip) { console.log(`SKIP — ${t.skip}`); return; }
    const first = t.paths.filter((p) => p.firstTime);
    console.log(`실데이터 통과 이력 — 등재 경로 **${t.paths.length}개** · **관측 0(초행길) ${first.length}개**`
      + ` · 유닛 없음 ${t.paths.filter((p) => !p.unit).length}`);
    for (const p of t.paths) {
      console.log(`    ${p.firstTime ? '◇' : '✔'} ${p.id.padEnd(18)} 유닛 ${p.unit ? 'O' : '**X**'} · 실데이터 ${p.real}`
        + `${p.firstTime ? '  ← ★**초행길**(유닛만 있다)' : ''}  — ${p.why}`);
    }
    console.log('  ★**유닛 있음 ↔ 실데이터 통과 있음은 다른 축이다** — 나란히 찍는 것이 이 표의 전부다.');

    const inj = await injectDateExemption();
    console.log(`\n합성 대조군(날짜 경로) — 주입 전 date ${inj.before.date.length}·expired ${inj.before.expired.length}`
      + ` → 주입 후 date ${inj.after.date.length}·expired ${inj.after.expired.length}`
      + ` · **결함 ${inj.defects.length}건**`);
    for (const d of inj.defects) console.log(`    ⛔ ${d}`);
    if (!inj.defects.length) console.log('  ★경로는 돈다 — 미래 날짜는 감시로, 지난 날짜는 회수로, 경계는 만료로, `today` 없으면 판정 보류.');
    console.log('  ⚠️ **합성 통과는 실데이터 통과가 아니다** — 로직이 도는 것만 봤다(칸을 갈라 적는 이유).');
  })();
}
