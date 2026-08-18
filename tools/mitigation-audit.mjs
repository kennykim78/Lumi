/**
 * **완화 제거 측정**(2026-08-18 신설 · 지시 0036 조건 1).
 *
 * ★**땜질이 잘 듣고 있으면 땜질의 필요는 계측에 안 나타난다. 벗겨 봐야 보인다.**
 *   `RC1-b-2` 의 `exclude` 가 실물이었다 — 현행 비교로는 갈림 0 인데 벗기면 갈렸다.
 *
 * ★**「결함 주입 전후를 나란히 재기」의 거울상이다.**
 *   주입은 **없던 것을 넣어** 검사가 보는지 보고, 이건 **있던 완화를 빼서** 그 완화가 아직 일하는지 본다.
 *
 * 우리는 조항을 이미 갖고 있었다 — **「제외·무시 규칙의 정당화 전제는 낡는데 규칙에는 만료가 없다」**.
 * 그런데 계측기가 **「읽는 도구 수 0→0」뿐**이라 **규칙이 무엇을 막고 있는지는 못 봤다.** 이게 그 계측기다.
 *
 * ⚠️ **이 도구가 안 보는 것**
 *   ① 완화가 **왜** 도입됐나(사유는 선언에 적혀 있고 여기서 검증하지 않는다)
 *   ② 완화를 **지워도 되는가**(만료 **후보**만 낸다 — 지우는 것은 사람 판단이다)
 *   ③ 완화 **밖**의 규칙(정본 계측기 자체는 완화가 아니다 — 예: 앵커 구간 한정)
 *   ④ 선언되지 않은 암묵적 무시(코드가 그냥 안 세는 자리 — **원리적으로 못 본다**)
 *
 *   node tools/mitigation-audit.mjs
 */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from './_is-main.mjs';
import {
  REQUESTS, SNAPSHOT, probe, needleHygiene, HYGIENE_SINCE,
} from './request-probe.mjs';
import {
  matrix, staleDeclAudit, closeWhenAudit, waveOpenConflicts, waveConflictGate,
  HISTORY_MARKERS, WAVE_ARTBOARDS,
} from './comp-coverage-matrix.mjs';
import { chainAudit, RETRO_UNTIL } from './bridge-round.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const LIVE_PATH = join(ROOT, SNAPSHOT);

/** 상한 — 넘으면 등재만 한다(지시 0036 조건 1ⓓ). */
export const RULE_CAP = 10;

/**
 * 완화 규칙 전건. 각 항목은 **현행 판정**과 **완화를 벗긴 판정**을 같은 자로 잰다.
 * `unit` 은 그 규칙이 무엇을 세는지 — **두 수를 뺄 때 단위가 같아야 한다.**
 */
export function mitigationRules(live, rows) {
  return [
    {
      id: 'probe/exclude',
      where: 'request-probe.mjs REQUESTS[].exclude',
      why: '넓은 니들이 무관한 자리를 세는 것을 막는다(RC1-b-2 `기록` 2자)',
      since: '2026-08-11',
      unit: '미반영 건수',
      run: () => {
        const cur = probe(live, REQUESTS).filter((r) => !r.met).length;
        const off = probe(live, REQUESTS.map((r) => ({ ...r, exclude: [] }))).filter((r) => !r.met).length;
        // ★ⓒ 의 답 — **조건부로 죽었다.** `exclude` 는 **앵커 없는 등록에서만** 아직 일한다(전역으로 세므로).
        //   그런데 현재 `exclude` 를 가진 등록은 `RC1-b-2` 하나이고 **그것이 앵커를 갖고 있다** →
        //   **현행 등재에서는 죽은 규칙**이다. 앵커 없는 등록에 exclude 가 붙으면 다시 살아난다.
        const noAnchor = REQUESTS.map((r) => ({ ...r, anchor: undefined }));
        const curG = probe(live, noAnchor).filter((r) => !r.met).length;
        const offG = probe(live, noAnchor.map((r) => ({ ...r, exclude: [] }))).filter((r) => !r.met).length;
        // ★적용 대상 수를 같이 낸다 — 0 이면 「만료 후보」가 아니라 **이미 처분된 것**이다.
        //   둘을 안 가르면 다음 사람이 **없는 후보를 또 처분하려 든다.**
        const applies = REQUESTS.filter((r) => (r.exclude || []).length).length;
        return { current: cur, stripped: off, applies,
          note: applies === 0
            ? `**처분 완료**(2026-08-18 · 0038 조건 4) — exclude 보유 등재 0. 규칙은 살아 있고 재도입 조건은 needleHygiene 규율 ②가 든다(앵커 없는 짧은 니들 → exclude 요구)`
            : `앵커 구간이 정본이 된 뒤 **현행 등재에서는 안 듣는다**. 단 앵커를 지우면 다시 듣는다(전역 ${curG} → ${offG}) — **죽은 것은 규칙이 아니라 이 등재에서의 필요**다` };
      },
    },
    {
      id: 'probe/hygiene-소급',
      where: `request-probe.mjs HYGIENE_SINCE = ${HYGIENE_SINCE}`,
      why: '등록 위생을 과거 등록에 소급하면 18건이 전부 빨개진다',
      since: '2026-08-18',
      unit: '위생 위반 건수',
      run: () => {
        const cur = needleHygiene(REQUESTS, live).problems.length;
        // 소급 제외를 끄는 방법 = 전건의 asOf 를 경계 뒤로 올려 검사 대상에 넣는다.
        const off = needleHygiene(REQUESTS.map((r) => ({ ...r, asOf: '2999-01-01' })), live).problems.length;
        return { current: cur, stripped: off, note: '소급 제외를 끄면 과거 등록도 검사 대상' };
      },
    },
    {
      id: 'matrix/blocking:false',
      where: 'comp-coverage-matrix.mjs conflicts[].blocking',
      why: '상시 노출용으로 연 충돌이 웨이브를 영구 적색으로 만들지 않게(13c⑤ vi legal)',
      since: '2026-08-18',
      unit: 'R2 차단 FAIL 수',
      run: () => {
        const cur = waveConflictGate('R2', rows).length;
        const off = waveConflictGate('R2', rows.map((r) => ({
          ...r, conflicts: (r.conflicts || []).map((k) => ({ ...k, blocking: undefined })),
        }))).length;
        return { current: cur, stripped: off, note: '면제를 끄면 R2 가 막히는가' };
      },
    },
    {
      id: 'matrix/closeWhenNone',
      where: 'comp-coverage-matrix.mjs conflicts[].closeWhenNone',
      why: '소멸 조건을 기계가 원리적으로 못 보는 충돌을 「미선언」과 가른다',
      since: '2026-08-18',
      unit: '소멸 조건 미선언 FAIL 수',
      run: () => {
        const cur = closeWhenAudit(rows, live).problems.length;
        const off = closeWhenAudit(rows.map((r) => ({
          ...r, conflicts: (r.conflicts || []).map((k) => ({ ...k, closeWhenNone: undefined })),
        })), live).problems.length;
        return { current: cur, stripped: off, note: '「못 본다」 선언을 끄면 미선언으로 떨어지는가' };
      },
    },
    {
      id: 'matrix/이력면제',
      where: `comp-coverage-matrix.mjs HISTORY_MARKERS (${HISTORY_MARKERS.length}종)`,
      why: '갱신 이력이 옛 컴프를 인용하는 것은 모범이지 부패가 아니다(13g② 실물)',
      since: '2026-08-18',
      unit: '선언 부패 인용 수',
      run: () => {
        const a = staleDeclAudit(rows, REQUESTS, live);
        return { current: a.total - a.exempt, stripped: a.total,
          note: '이력 면제를 끄면 갱신 이력까지 부패로 센다' };
      },
    },
    {
      id: 'matrix/남은니들제외',
      where: 'comp-coverage-matrix.mjs staleDeclAudit — 컴프에 아직 있는 니들은 안 센다',
      why: '아직 컴프에 있는 문자열을 정본이 인용하는 것은 **맞는 인용**이다',
      since: '2026-08-18',
      unit: '선언 부패 인용 수',
      run: () => {
        const a = staleDeclAudit(rows, REQUESTS, live);
        // 제외를 끄는 방법 = 부재 확인을 통과시키는 빈 라이브를 준다(전 니들이 「부재」가 된다).
        const off = staleDeclAudit(rows, REQUESTS, '');
        return { current: a.total, stripped: off.total,
          note: '⚠️ 빈 라이브로는 구간도 못 잡아 0 이 된다 — **이 규칙은 이 방식으로 못 벗긴다**(아래 미측정)',
          unmeasurable: true };
      },
    },
    {
      id: 'matrix/닫힌이력소급',
      where: 'comp-coverage-matrix.mjs closeWhenAudit — closed:true 에는 선언을 안 요구',
      why: '소급하면 닫힌 이력 29건이 전부 미선언 FAIL 이 된다',
      since: '2026-08-18',
      unit: '소멸 조건 미선언 FAIL 수',
      run: () => {
        const cur = closeWhenAudit(rows, live).problems.length;
        const off = closeWhenAudit(rows.map((r) => ({
          ...r, conflicts: (r.conflicts || []).map((k) => ({ ...k, closed: false })),
        })), live).problems.length;
        return { current: cur, stripped: off, note: '닫힌 이력을 열면 선언을 요구받는다' };
      },
    },
    {
      id: 'matrix/staleDecl-WARN',
      where: 'comp-coverage-matrix.mjs — 선언 신선도는 --strict 에서만 FAIL',
      why: '올바른 처방이 재검토라 이 회차에 해소할 경로가 없다(해소 불가능한 적색 회피)',
      since: '2026-08-18',
      unit: '선언 신선도 FAIL 수',
      run: () => {
        const a = staleDeclAudit(rows, REQUESTS, live);
        return { current: 0, stripped: a.noteRot.length,
          note: 'WARN 강등을 끄면(=--strict) FAIL 로 선다' };
      },
    },
    {
      id: 'chain/RETRO_UNTIL',
      where: `bridge-round.mjs RETRO_UNTIL = ${RETRO_UNTIL}`,
      why: '과거가 전부 빨개지면 검사가 아니라 파업이다',
      since: '2026-08-18',
      unit: '체인 감사 현행 FAIL 수',
      run: () => {
        const a = chainAudit();
        return { current: a.live.length, stripped: a.issues.length,
          note: '소급 제외를 끄면 117건이 현행으로 올라온다' };
      },
    },
  ];
}

/** 규칙 전건을 돌려 「벗기면 갈리는가」를 낸다. */
export function mitigationAudit() {
  const live = existsSync(LIVE_PATH) ? readFileSync(LIVE_PATH, 'utf8') : '';
  if (!live) return null;
  const { rows } = matrix(live);
  const all = mitigationRules(live, rows);
  const used = all.slice(0, RULE_CAP);
  const results = used.map((r) => {
    const out = r.run();
    return { ...r, ...out,
      differs: !out.unmeasurable && out.current !== out.stripped,
      // ★적용 대상 0 = 이미 처분됨. 만료 **후보**로 세면 없는 것을 또 지우러 간다.
      retired: out.applies === 0,
      expiryCandidate: !out.unmeasurable && out.applies !== 0 && out.current === out.stripped };
  });
  return {
    total: all.length, measured: results.filter((r) => !r.unmeasurable).length,
    unmeasurable: results.filter((r) => r.unmeasurable),
    overflow: Math.max(0, all.length - RULE_CAP),
    differs: results.filter((r) => r.differs),
    retired: results.filter((r) => r.retired),
    expiryCandidates: results.filter((r) => r.expiryCandidate),
    results,
  };
}

if (isMain(import.meta.url)) {
  const a = mitigationAudit();
  if (!a) { console.log(`SKIP — 스냅샷 부재(${SNAPSHOT})`); process.exit(0); }
  console.log(`완화 제거 측정 — 규칙 ${a.total}(상한 ${RULE_CAP} · 넘침 ${a.overflow})`
    + ` · 측정 ${a.measured} · **미측정 ${a.unmeasurable.length}**`
    + ` · 벗기면 갈림 **${a.differs.length}** · **만료 후보 ${a.expiryCandidates.length}** · 처분됨 ${a.retired.length}`);
  console.log('');
  console.log('규칙                      단위                  현행   벗김   판정');
  for (const r of a.results) {
    const verdict = r.unmeasurable ? '미측정(이 방식으로 못 벗긴다)'
      : (r.retired ? '✔처분됨(적용 0)' : (r.differs ? '★일한다' : '⚠만료 후보'));
    console.log(`${r.id.padEnd(26)}${r.unit.padEnd(22)}${String(r.current).padStart(4)}${String(r.stripped).padStart(7)}   ${verdict}`);
  }
  if (a.expiryCandidates.length) {
    console.log('\n⚠️ **만료 후보** — 벗겨도 판정이 같다. **지우지 않는다**(목록만 · 사람 판단):');
    for (const r of a.expiryCandidates) console.log(`   · ${r.id}  (${r.where})\n     도입 사유: ${r.why}  · 도입 ${r.since}`);
  }
  console.log('\n※ 이 도구는 **선언된 완화**만 본다 — 코드가 그냥 안 세는 암묵적 무시는 **원리적으로 못 본다**.');
  console.log('※ 만료 **후보**까지다. 지우는 것은 사람 판단이고, 도입 사유가 아직 참인지는 이 도구가 안 본다.');
  process.exit(0);   // 판정이 아니라 **재확인 신호**다 — 빨갛게 만들지 않는다
}
