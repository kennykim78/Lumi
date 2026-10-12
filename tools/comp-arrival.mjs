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
// ★0026 재임포트로 재기준(지시 0026 조건 1). 옛 기준선(0007·`09af0262…`·434,324 B)은
//   132KB 옛 사본 시절의 정본이었고, 읽기 3종 승인 후 실제 원본(`434,640 B`·turn-16)을 내려받아 재기준했다.
//   RC9-1(13g) 이 이 재임포트로 `미반영→반영` 됐다(trip-wire 가 의도대로 발동해 갱신을 요구).
/* ★★2026-08-20 **재임포트로 기준선을 갱신했다**(옛 기준선은 아래 `PREVIOUS` 에 남긴다 — 지우지 않는다).
 *   라이브를 Claude Code 가 MCP `read_file` 4창으로 가져와 조립했고, **조립본 바이트가 라이브가 말한
 *   437,246 과 정확히 일치**해서 정본으로 삼았다(안 맞으면 쓰지 않게 돼 있다). */
/* ★★2026-08-21 **두 번째 재임포트**(RC12 회신 산출물) — 라이브 437,331 B 를 MCP `read_file` **3창**으로
 *   가져와 조립했고 **겹침 1,080줄이 전부 일치**한 뒤 조립본 바이트가 라이브 값과 정확히 맞았다.
 *   ⚠️ **바뀐 것은 문구뿐이다** — 아트보드 71 불변 · **텍스트 노드 1419 불변**(줄을 더하거나 빼지 않았다). */
/* ★★2026-08-22 **세 번째 재임포트**(RC13 ①②③) — 라이브 448,448 B 를 MCP `read_file` **3창**으로,
 *   ★**이번엔 창을 겹치게** 잡아 **두 이음매(A∩B·B∩C) 각 100줄을 모두 대조**했다
 *   (`0073` 은 `B|C` 가 맞닿아 검증하지 못했고 그 규약을 도구 안내문에 박아 뒀다).
 *   ★★**아트보드 수가 처음 움직였다: 71 → 73** · 텍스트 노드 1419 → **1457**.
 *   ⚠️ 그런데 **첫 판정은 71 → 71 이었다** — `ARTBOARD_ID_RE` 가 **하이픈 id(`5b-2`·`14c-2`)를 못 봤다.**
 *   문법을 넓히고서야 보였다(**두 번째로 문법이 좁았다** · `8c2` 끝자리 이후). */
/* ★★2026-08-25 **네 번째 재임포트**(RC15 회신) — 라이브 448,426 B 를 MCP `read_file` **3창**으로,
 *   겹치게 잡아 **두 이음매(A∩B·B∩C) 각 100줄 전부 대조**했다.
 *   ★★**「늦게 자는」이 사라졌다** — 디자인이 **우리가 만들 수 없는 입력**(수면 시각)을 쓰던 자리를
 *   **만들 수 있는 것**(오행)으로 바꿔 보냈다: 「이 판은 **불 기운이 몰려 있어요**」/「다섯 중 셋이 **화(火)**예요」.
 *   ⇒ **디자인 문장**: 「지어낸 자리를 컴프에 남겨 두면 다음 회차에 또 근거를 찾게 된다」
 *   (`0083` 의 「지어내지 말고 자리만 남긴다」를 **반대편에서** 말한 것).
 *   ⚠️ **아트보드 73 불변 · 텍스트 노드 1457 불변** — 바뀐 것은 **문구뿐**이고 −22 B 다. */
/* ★★2026-08-26 **다섯 번째 재임포트**(RC16+RC17 **한 판본**) — 라이브 456,841 B 를 MCP `read_file` **3창**
 *   (1-1150 · 1051-2200 · 2101-3106)으로 겹치게 잡아 **두 이음매 각 100줄 전부 대조**했다.
 *   ★**아트보드 73 → 74**(`5a-2` 신규 · 「이 기기를 돌려 쓰기」) · 텍스트 노드 1457 → **1484**.
 *   ★★**디자인이 자기 주석을 뒤집어 보냈다** — `14d` 주석이 원래 「희귀함은 "12번 중 1번" 같은 **확률 말투**로만」
 *   이라 **다음 사람이 그 문구를 다시 그릴 근거**였는데, 이번 판은 「**빈도·확률·모집단 표현 금지**(R5 % 금지 린트)
 *   — 그 판의 구성만 서술」로 **반대편에 선다.**
 *   ⇒ ★**문구를 고치고 그것을 정당화하던 주석을 남겨 두면, 다음 사람이 그 주석을 근거로 되돌린다.** */
/* ★2026-10-12 재임포트(`0352 §3 N1` = `0336 §10-3` R0③) — 456,840 → **456,850**(+10) · 아트보드 74 불변 · 노드 1484 불변.
 *   바뀐 줄 = **1824 한 줄**(`4b` 성별 셋째 칩 「기타」→「말하지 않음」 · +16 −6 B). 장 `03-input-unknown-policy.md:28` 쪽으로 판이 왔다.
 *   3창(1-1100 · 1100-2200 · 2200-3106)을 **줄 번호로** 겹쳐 이음매 두 줄을 대조해 조립 — 0336 원자료의 빈 줄 두 덩이(1100a·2200a)는
 *   그때의 이어 붙이기 산물이었다(이번 조립본엔 없다 · 바이트 = 라이브). */
export const BASELINE = {
  sha256: '14768c534b2266dd576baf97f96c23ad95c238349a3662e373501c1f840788a5',
  size: 456850,
  remoteEtag: '1790126114524418',  // 디자인 서비스 원본 (MCP list_files · 2026-10-12)
  localMtime: '1791769186035927',  // 우리 로컬 사본 (조립 시각 · 2026-10-12)
  path: 'windows',        // ★기준선을 「잰 때」의 경로 — **관측값**이지 기본값이 아니다
  readAt: '2026-10-12',
};

/** 옛 기준선 — **수가 바뀌어도 이력은 안 지운다**(`WAVE_MOVES_RESOLVED` 선례). */
export const PREVIOUS_BASELINES = Object.freeze([
  { sha256: '5dd4de91912a14d6e109e4d8f6673aabebab2fff23dcf3f25c01f0e58534ab07', size: 456840,
    remoteEtag: '1788831496903367', localMtime: '1788835661979316', readAt: '2026-09-08',
    retiredBy: '2026-10-12 재임포트(**+10 B**) — `0352 §3 N1`(R0③). ★**아트보드 74 · 노드 1484 불변** · '
      + '바뀐 줄 1(`4b` 성별 셋째 칩 「기타」→「말하지 않음」 · 장 03:28) · 미러 diff = `onboarding-info.static.js:20` 한 단어' },
  { sha256: '6f239930a553cdd92b90b2fa750d75342570398ac2b9451cd72028f0a51fcab1', size: 456841,
    remoteEtag: '1787705810795291', localMtime: '1787706416000000', readAt: '2026-08-26',
    retiredBy: '2026-09-08 재임포트(**−1 B**) — **RC14 회신**(코드 트랙이 DesignSync 읽기로 직접 받았다 · Kenny 손 0). '
      + '★**아트보드 74 · 노드 1484 불변** · 바뀐 장 **3**(`8c` 「친구와의 케미」→「오늘 친구 케미」 · '
      + '`6f` 「오늘 온도」→「오늘 이 사람」 · `6h` 「구매한 리포트」→「내 리포트」) — `ANCHOR_COPY_PENDING` **3 → 0**. '
      + '★−1 B 는 세 교체의 합이다(−6 +4 +1) — **가장 작은 갱신이 부채 셋을 닫았다**' },
  { sha256: '3411306c343d3eeaa4082cc800c894deb9656ae525f8121332df805b72e88b02', size: 448426,
    remoteEtag: '1787618827487263', localMtime: '1787620000000000', readAt: '2026-08-25',
    retiredBy: '2026-08-26 재임포트(**+8,415 B**) — RC16+RC17 **한 판본**. '
      + '★**아트보드 73 → 74**(`5a-2` — 합류 「이 기기를 돌려 쓰기」) · 노드 1457 → 1484. '
      + '방 코드 `4B2K` → `482619`(6자리 통일) · `14d`/`14e` 라벨 `이번 판 구성` · '
      + '★**`14d` 주석 뒤집힘**(확률 말투 허용 → 빈도·확률·모집단 표현 금지)' },
  { sha256: '7cc9ad649d8d5305291c250784b6a6699a9fea0d73221005feb98c8f24fccf6e', size: 448448,
    remoteEtag: '1787376703350421', localMtime: '1787378706000000', readAt: '2026-08-22',
    retiredBy: '2026-08-25 재임포트(**−22 B**) — RC15 회신. ★**「늦게 자는」 → 「불 기운」** '
      + '(디자인이 **우리가 만들 수 없는 입력**을 만들 수 있는 것으로 바꿨다). 아트보드 73·노드 1457 **불변**' },
  { sha256: '323293efa272cdbc9be50f57882365f32a7706c8dd90d45d816f4abb252ad0d7', size: 434640,
    remoteEtag: '1786502183764809', localMtime: '1786668024554686', readAt: '2026-08-14',
    retiredBy: '2026-08-20 재임포트(+2,606 B) — R4 회신 6건 + RC10 ①② + RC8-1 산출물 도착' },
  { sha256: '2cb835d5c0cf9d66a13b5f6024fe7b844c056609dbe4333f5d79006e4c585933', size: 437246,
    remoteEtag: '1787191498248810', localMtime: '1787213027000000', readAt: '2026-08-20',
    retiredBy: '2026-08-21 재임포트(**+85 B**) — RC12 회신 산출물(1/N 지목 → 판 전체 서술 · `14b`·`14c`·`14e`·`14g`). '
      + '★**가장 작은 갱신**이었는데 **충돌 넷을 닫을 조건**을 채웠다 — 바이트 크기와 파장은 무관하다' },
  { sha256: '379e6cfce676f11793c1a01be1fa9f8763303ccd59cadc09bbb9091f501d761b', size: 437331,
    remoteEtag: '1787277984830789', localMtime: '1787281027000000', readAt: '2026-08-21',
    retiredBy: '2026-08-22 재임포트(**+11,117 B**) — RC13 ①②③(매운맛 동의 화면). '
      + '★**아트보드가 처음 늘었다: 71 → 73**(`5b-2` 예측 · **`14c-2` 예측 밖**). '
      + '⚠️ 첫 판정은 **71 → 71** 이었다 — 문법이 하이픈 id 를 못 봤다(보고 0077 §1)' },
]);

/**
 * ★**경로는 기록해야 할 축이다 — 기본값 상수로 채우면 기록이 아니라 장식이다**(지시 `0014` §3).
 *
 * 앞 판은 `pathLabel = 'windows'` 가 **기본값**이라 감독이 마운트에서 돌렸는데도 `경로 windows` 가 찍혔다.
 * **「잘못 라벨된 계측」 때문에 만든 축이 기본값 때문에 다시 거짓이 됐다** — 이번엔 감독 손에서.
 *
 * > **모르면 `unknown` 을 찍는다.** 「모르면 터진다」의 계측 판본이다.
 *
 * 자동 감지는 **약한 신호만** 쓴다(확실할 때만 라벨하고, 아니면 `unknown`):
 *   `CI`/`GITHUB_ACTIONS` → `ci` · 절대경로가 UNC(`//`) 또는 `/mnt/`·`/media/`·`/Volumes/` → `mount`
 *   그 밖 → **`unknown`**(플랫폼 이름을 지어내지 않는다 — `win32` 라고 해서 마운트가 아닌 건 아니다)
 */
export function detectPath(abs, env = process.env) {
  if (env.CI || env.GITHUB_ACTIONS) return 'ci';
  // ★정규식을 안 쓴다 — 백슬래시가 도구 체인을 여러 번 통과하며 망가진다(이 함수에서 실제로 겪었다).
  const p = String(abs).split(String.fromCharCode(92)).join('/');
  if (p.startsWith('//')) return 'mount';
  for (const m of ['/mnt/', '/media/', '/Volumes/']) if (p.startsWith(m)) return 'mount';
  return 'unknown';
}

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

/**
 * ★**로컬 검증의 상한**(지시 `0028` 조건 4). **판정과 함께 매번 출력한다** —
 * 선언 문서에 적으면 **검사가 없어 부패해도 초록**이기 때문이다.
 *
 * 원격(디자인 서비스)은 **`sha256` 을 안 준다** — `list_files` 가 주는 것은 `etag`(mtime)·`size` 뿐이다.
 * 그래서 「우리 로컬 사본 == 디자인 서비스의 그 파일」은 **증명할 수 없다.**
 * 우리가 실제로 증명하는 것은 **「이 로컬 파일이 기준선과 같은 바이트인가」 + 「크기 하한 · 앵커 · 니들」**까지다.
 */
export const LOCAL_VERIFY_CEILING =
  '※ **검증 상한** — 원격 `sha256` 을 못 얻으므로 「로컬 == 원격」은 **증명 불가**다. '
  + '여기서 증명되는 것은 ①로컬 바이트가 기준선과 같은가(`sha256`) ②크기 하한 ③앵커 존재 ④니들 횟수 **까지**다. '
  + '앵커가 있어도 **내용이 딴판인 경우**는 못 본다(앵커는 존재 증명이지 동일성 증명이 아니다).';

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
export function inspect(file = DEFAULT_TARGET, pathLabel = null) {
  const abs = normalize(file.startsWith(ROOT) ? file : join(ROOT, file));
  if (!existsSync(abs)) {
    return { ok: false, fails: [`파일 부재: ${relative(ROOT, abs)}`], file: relative(ROOT, abs) };
  }
  const buf = readFileSync(abs);
  const src = buf.toString('utf8');
  const st = statSync(abs);
  const m = {
    file: relative(ROOT, abs).replace(/\\/g, '/'),
    // ★인자가 있으면 그 값(관측자가 적은 것) · 없으면 **감지** · 감지도 확실치 않으면 `unknown`.
    //   **기본값 상수를 두지 않는다** — 기록해야 할 축을 상수로 채우면 기록이 아니라 장식이다.
    path: pathLabel || detectPath(abs),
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
  const r = inspect(file, pathArg || null);   // ★기본값 상수 없음 — 미지정이면 감지·unknown
  if (r.fails.length && !r.rows) { console.log(`FAIL — ${r.fails.join(' / ')}`); process.exit(1); }

  console.log(`컴프 도착 검증 — ${r.file}`);
  console.log(`  계측 3종 + 경로 : sha256 ${r.sha256.slice(0, 16)}… · size ${r.size} B`
    + ` · **로컬 mtime** ${r.localMtime} · 경로 ${r.path}`
    + `${r.path === 'unknown' ? '  ⚑ **경로 미지정** — `--path=` 로 적어라(기본값을 지어내지 않는다)' : ''}`);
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
  // ★조건 4(지시 0028) — **동일성의 상한을 출력에 적는다.** 선언 문서에 적으면 검사가 없어 부패해도 초록이다.
  console.log(LOCAL_VERIFY_CEILING);
  process.exit(0);
}
