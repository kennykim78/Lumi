/**
 * **컴프 재임포트 도착 검증** — 임포트한 파일이 **정본인가 · 요청이 반영됐는가** (2026-08-12 신설 · 지시 `0012` 조건 1).
 *
 * ★왜 — `RC9-1` probe 니들(`두 장 동시` · `absent`)이 **옛 사본에서도 PASS** 한다.
 *   저장소 실측: `_comp-import/Yeona Redesign.dc.html`(7월 초 · 132,042 B)에는
 *   **`두 장 동시` 0회 · `id="13g"` 자체가 0회**다. **13g 가 통째로 없는데 「반영됐다」로 읽힌다.**
 *
 * > **★표 ㉓ — 부재 검사는 「대상 부재」와 「조건 충족」을 구분하지 못한다.**
 * > 「`두 장 동시` 가 없다」는 **「새 카피로 바뀌었다」**와 **「그 아트보드가 통째로 없다」** 둘 다와 양립한다.
 * > **부재 니들은 단독으로 증거가 아니다** — **상위 조항 ②의 검사 판본**이다.
 *
 * **처방 = 셋을 쌍으로 건다.**
 * ```
 * 앵커   id="13g"                  ← 대상이 이 파일에 있는가   (없으면 판정하지 않고 FAIL)
 * 부재   두 장 동시      absent    ← 옛 문구가 사라졌는가
 * 존재   같은 순간에 열려요 present ← 새 문구가 들어왔는가
 * ```
 *
 * ⚠️ **이 도구가 보는 것과 안 보는 것**:
 *   본다   ⓐ 계측 3종 + **경로**(`sha256`·`size`·`etag`·path) ⓑ **크기 하한**(옛 사본 오임포트)
 *          ⓒ **앵커 존재** ⓓ 새 카피 후보의 **등장 횟수** ⓔ 미반영 판정.
 *   안 본다 ① 시안의 품질 ② **파일이 어디서 왔는가**(경로는 인자로 받은 값을 적을 뿐이다)
 *          ③ 앵커가 있는데 **내용이 딴판인 경우**(앵커는 존재 증명이지 동일성 증명이 아니다)
 *          ④ 요청 대장 전체(그건 `request-probe` 소관 — 이 도구는 **한 파일의 도착**만 본다)
 *
 *   node tools/comp-arrival.mjs [파일경로] [--path=<windows|mount|ci>]
 */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const DEFAULT_TARGET = '_comp-import/live-Yeona-Redesign.dc.html';

/**
 * **크기 하한** — 옛 사본(`132,042 B`)과 정본(`434,324 B`) 사이. 이 아래면 **오임포트**다.
 * ★상한은 안 건다 — 시안이 늘어나는 것은 정상이고, **줄어드는 것만 사고**다.
 */
export const MIN_SIZE = 400000;

/**
 * 현재 기준선(지시 `0007` 조건 5). 재임포트 후 `sha256` 이 달라지면 **내용이 바뀐 것**이다.
 *
 * ★★**`etag` 가 둘이다 — 경로가 아니라 「다른 객체」였다**(지시 `0012` §1-1 진단 정정 · 2026-08-12 실측).
 *   `0012` 는 「`mtime` 이 **경로에 의존**한다(마운트가 materialize 한 시각)」로 읽었는데,
 *   실측은 **같은 객체의 두 경로가 아니라 서로 다른 두 객체**다:
 *
 *   | 값 | 무엇의 시계인가 | ISO |
 *   |---|---|---|
 *   | `1786412088430036` | **디자인 서비스의 원본**(MCP `list_files` etag) | `2026-08-11T01:34:48Z` |
 *   | `1786425798194081` | **우리 로컬 사본**(`statSync().mtimeMs`) | `2026-08-11T05:23:18Z` |
 *
 *   **로컬이 3h48m 늦은 것은 당연하다 — 우리가 그때 내려받아 저장했으니까.**
 *   → **`etag` 를 적을 때는 경로가 아니라 「무엇의 시계인가」를 적는다.**
 *   `sha256` 이 두 관측자에게 같았던 이유도 이걸로 설명된다 — **둘 다 같은 로컬 파일을 해시했다.**
 */
export const BASELINE = {
  sha256: '09af026243c21eec099a86ff8f5b173ad1f08b84ae2f2758f86db97bab44b9ee',
  size: 434324,
  remoteEtag: '1786412088430036',  // 디자인 서비스 원본 (MCP list_files)
  localMtime: '1786425798194081',  // 우리 로컬 사본 (statSync)
  path: 'windows',
  readAt: '2026-08-12T00:20Z',
};

/**
 * 도착을 판정할 요청. **앵커·부재·존재 셋을 쌍으로** 건다.
 * `absent`/`present` 는 **앵커가 있을 때만** 판정한다 — 없으면 `대상 부재`로 FAIL.
 */
export const ARRIVALS = [
  {
    id: 'RC9-1',
    what: '13g 동시 플립 — 상대 카드 전송 불가',
    anchor: 'id="13g"',
    absent: ['두 장 동시'],
    // 새 카피 후보 3종(지시 0012 조건 1ⓓ) — **각각 몇 회인지 센다**. 0이면 미반영.
    present: ['같은 순간에 열려요', '내 카드만', '기기 밖으로'],
  },
];

export function sha256Of(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

function countAll(hay, needle) {
  let n = 0, i = hay.indexOf(needle);
  while (i >= 0) { n += 1; i = hay.indexOf(needle, i + needle.length); }
  return n;
}

/**
 * @param {string} file 검사할 파일(절대 또는 ROOT 기준 상대)
 * @param {string} pathLabel 계측 경로 라벨 — **`etag` 를 적으면 경로도 적는다**(README §2)
 */
export function inspect(file = DEFAULT_TARGET, pathLabel = 'windows') {
  const abs = normalize(file.startsWith(ROOT) ? file : join(ROOT, file));
  if (!existsSync(abs)) {
    return { ok: false, fails: [`파일 부재: ${relative(ROOT, abs)}`], file: relative(ROOT, abs) };
  }
  const buf = readFileSync(abs);
  const src = buf.toString('utf8');
  const st = statSync(abs);
  const m = {
    file: relative(ROOT, abs).replace(/\\/g, '/'),
    path: pathLabel,
    size: buf.length,
    chars: src.length,
    sha256: sha256Of(buf),
    // ★이건 **로컬 사본의 mtime** 이다. 디자인 서비스의 `etag` 와는 **다른 객체의 시계**다(BASELINE 주석).
    localMtime: String(Math.round(st.mtimeMs * 1000)),
  };
  const fails = [];

  // ⓑ 크기 하한 — 옛 사본 오임포트 차단. **정본보다 작으면 판정 자체를 안 한다.**
  if (m.size < MIN_SIZE) {
    fails.push(`크기 하한 미달 — ${m.size} B < ${MIN_SIZE} B. **옛 사본 오임포트로 본다**`
      + `(실측 선례: '_comp-import/Yeona Redesign.dc.html' = 132,042 B · id="13g" 0회)`);
  }

  // ⓒ~ⓔ 요청별 앵커→부재/존재
  const rows = ARRIVALS.map((r) => {
    const anchored = src.includes(r.anchor);
    const absent = r.absent.map((n) => ({ needle: n, count: countAll(src, n) }));
    const present = r.present.map((n) => ({ needle: n, count: countAll(src, n) }));
    let verdict;
    if (!anchored) {
      verdict = '대상 부재';
      fails.push(`${r.id}: 앵커 \`${r.anchor}\` 가 없다 — **부재 니들을 판정하지 않는다**(표 ㉓)`);
    } else if (absent.some((a) => a.count > 0)) {
      verdict = '미반영(옛 문구 잔존)';
    } else if (present.every((p) => p.count === 0)) {
      // ⓔ 옛 문구는 사라졌는데 새 문구가 하나도 없다 → **판정 보류**(다른 표현일 수 있다)
      verdict = '미반영(새 카피 0)';
    } else {
      verdict = '반영';
    }
    return { ...r, anchored, absent, present, verdict };
  });

  return { ok: fails.length === 0, fails, ...m, rows, baseline: BASELINE };
}

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  const pathArg = (args.find((a) => a.startsWith('--path=')) || '').slice(7);
  const file = args.find((a) => !a.startsWith('--')) || DEFAULT_TARGET;
  const r = inspect(file, pathArg || 'windows');
  if (r.fails.length && !r.rows) { console.log(`FAIL — ${r.fails.join(' / ')}`); process.exit(1); }

  console.log(`컴프 도착 검증 — ${r.file}`);
  console.log(`  계측 3종 + 경로 : sha256 ${r.sha256.slice(0, 16)}… · size ${r.size} B`
    + ` · **로컬 mtime** ${r.localMtime} · 경로 ${r.path}`);
  console.log(`  ※ 디자인 서비스 원본 etag 는 **다른 객체의 시계**다(기준선 ${BASELINE.remoteEtag}) — 두 값을 빼지 않는다.`);
  const same = r.sha256 === BASELINE.sha256;
  console.log(`  기준선 대조     : ${same ? '**동일** — 새 파일이 아니다' : '**다르다** — 내용이 바뀌었다'}`
    + `  (기준선 ${BASELINE.sha256.slice(0, 16)}… · ${BASELINE.size} B · 경로 ${BASELINE.path})`);
  console.log(`  ★정본은 **sha256** 이다 — mtime 은 「언제 저장했나」이고 내용 변화를 못 센다.`);
  console.log(`  크기 하한       : ${r.size} B ${r.size < MIN_SIZE ? `< ${MIN_SIZE} **FAIL**` : `≥ ${MIN_SIZE} ok`}`);
  for (const row of r.rows) {
    console.log(`\n  [${row.id}] ${row.what}`);
    console.log(`    앵커 ${row.anchor} : ${row.anchored ? '있음' : '**없음 → 대상 부재**'}`);
    for (const a of row.absent) console.log(`    부재 "${a.needle}" : ${a.count}회 ${a.count === 0 ? '(사라짐)' : '**(잔존)**'}`);
    for (const p of row.present) console.log(`    존재 "${p.needle}" : ${p.count}회`);
    console.log(`    → **${row.verdict}**`);
  }
  if (r.fails.length) {
    console.log(`\n**FAIL ${r.fails.length}**`);
    for (const f of r.fails) console.log(`  ✗ ${f}`);
    console.log('\n※ **정지한다** — 앵커가 없거나 크기가 미달이면 이 파일로는 반영 여부를 판정할 수 없다.');
    process.exit(1);
  }
  const unmet = r.rows.filter((x) => x.verdict !== '반영');
  console.log(`\n${unmet.length ? `**미반영 ${unmet.length}** — ${unmet.map((x) => x.id).join(', ')} · 재임포트가 필요하거나 아직 안 왔다` : '**전건 반영**'}`);
  console.log('※ **이 도구는 한 파일의 도착만 본다** — 요청 대장 전체는 `request-probe` 소관이다.');
  process.exit(0);
}
