/**
 * `etag` 시계 — claude-design MCP 의 etag 를 **라이브 파일 수정 시각**으로 읽는다 (2026-08-06 신설).
 *
 * ★ 무엇을 발견한 게 아니라 **이미 갖고 있던 값의 의미를 찾은 것**이다.
 *   디자이너는 "파일 버전 이력이 없어 날짜를 특정할 수 없다"고 했고, 우리는 그 날짜를
 *   요청 문서에 etag 로 **이미 적어 두고 있었다.**
 *   → 필요한 값이 없다고 판단하기 전에, **이미 수집 중인 값이 그 정보를 담고 있는지** 먼저 본다.
 *
 * 해석: etag = **마이크로초 epoch**. `new Date(Number(etag)/1000)`.
 * ★ 이것은 **디자이너 쪽 수정 시각**이다 — 우리가 임포트한 시각도, 우리가 판단한 세션 날짜도 아니다.
 *   인과("이 요청 때문에 생겼다")에 쓸 수 있는 시계는 셋 중 이것 하나뿐이다.
 *
 * ⚠️ 이 해석은 **검증된 것이지 자명한 것이 아니다.** 의심되면 아래 앵커로 다시 대조해라
 *   (`node tools/etag-clock.mjs`). 앵커가 어긋나면 이 값을 쓴 판정 전체를 다시 봐야 한다.
 *
 *   node tools/etag-clock.mjs                 # 등재 앵커 대조
 *   node tools/etag-clock.mjs 1785981698778073 …   # 임의 etag 변환
 */
import { createRequire } from 'node:module';
import { isMain } from './_is-main.mjs';
import { KNOWN_CANONS } from './comp-reimport.mjs';

const require0 = createRequire(import.meta.url);

const KST = 9 * 3600e3;
export const toKst = (etag) =>
  new Date(Number(etag) / 1000 + KST).toISOString().replace('T', ' ').slice(0, 19);

/**
 * 검증 앵커 — **우리가 만들지 않은 시각**과 대조한다(자기 기록끼리 맞춰 보는 건 검증이 아니다).
 * [etag, 기대 날짜, 그 날짜를 어떻게 아는가]
 */
export const ANCHORS = [
  ['1783476562549397', '2026-07-08', 'uploads/chrome-capture-**2026-07-08** (1).png — 파일명에 날짜가 박혀 있다(크롬이 붙인 이름)'],
  ['1783476563786757', '2026-07-08', 'chrome-capture-2026-07-08 (7).png — 1초 뒤 연속 캡처'],
  ['1783477999197001', '2026-07-08', 'chrome-capture-2026-07-08 (2)-3bef5054.png — 같은 날 사본'],
  ['1783410161872864', '2026-07-07', 'uploads/yeona-claude-design-prompt.md — 프로젝트 개설기(핸드오프 웨이브 = 07-07)'],
  ['1783410578702667', '2026-07-07', 'support.js — 개설 직후, 이후 불변'],
];

/** 라이브 컴프의 관측 이력 — 요청 문서에 인용된 값들(인과 판정의 근거). */
export const COMP_HISTORY = [
  ['1785305577630035', '420,297 B', 'RC3 전송 전(신 문구 0회)'],
  ['1785369778998000', '422,121 B', 'RC3 반영 — ★백업 결번(산술로만 복원 가능)'],
  ['1785501589091876', '423,555 B', 'RC4 반영(발송 07-31 19:56:13 → +1h43m)'],
  ['1785920725487552', '434,182 B', 'turn-16 신규 아트보드 14i·14j'],
  ['1785981698778073', '434,537 B', 'RC5-1·RC6 반영(1d 표식 제거·카피 동기화·채우면 좋은 기운)'],
  // ★4번째 칸 = **읽은 시각**(2026-08-11 신설). `etag` 는 **대상의 시계**이고 이건 **관측자의 시계**다.
  //   인과에는 둘 다 필요하다 — 8/11 에 `H5(자기 기록을 라이브로 읽음)` 와
  //   `H6(읽기가 저장보다 일렀음)` 를 못 가른 이유가 **앞선 읽기의 시각을 안 적어서**였다.
  //   ⚠️ `RC5–7` 에는 이 칸이 **없다** — 계측기에 필드가 없었으므로 **소급 불가**(추정으로 채우지 않는다).
  ['1786063467351186', '434,544 B', '08-07 스냅샷(재임포트 기준선)', '2026-08-11T02:00:12Z(직전 읽기는 시각 미기록)'],
  ['1786412088430036', '434,324 B', 'D-R2-4·D-R2-7 교정 반영 — 회계 −220 B 정확', '2026-08-11T02:00:12Z'],
  // R3 착수 확인(지시 0001 조건 1) — **라이브 etag 가 직전과 동일** = 재임포트 불요.
  //   ★`etag` 는 **대상의 시계**이고 아래 넷째 칸이 **관측자의 시계**다. 둘을 같이 적는다.
  ['1786412088430036', '434,324 B', 'R3 착수 확인 — etag 불변(신규 시안 0) · 추적 스냅샷 그대로 사용', '2026-08-11T15:41:00Z'],
  ['1786502183764809', '434,640 B', '0026 재임포트 기준선(RC9-1 반영)', '2026-08-14T00:40:00Z'],
  // ★★2026-08-20 재임포트 — **R4 회신 6건 + RC10 ①② + RC8-1 산출물이 한꺼번에 도착**했다(+2,606 B).
  //   Claude Code 가 MCP `read_file` 4창으로 가져와 조립했고 **바이트가 라이브 값과 정확히 일치**해서 정본으로 삼았다.
  ['1787191498248810', '437,246 B', '재임포트 — R4 6건 + RC10 ①② + RC8-1 도착 · 예측 7/7 적중 · 예상 밖 3장(13a·13f·3c)',
    '2026-08-20T08:01:24Z'],
];

/** 읽은 시각이 없는 이력 행 — **거부가 아니라 계수**다(RC5–7 은 원리적으로 못 채운다). */
export const MISSING_READ_AT = COMP_HISTORY.filter((r) => !r[3]).length;

/**
 * ★D-4 — **추적 시작으로 새로 생긴 실패 경로**: 재임포트하고 **커밋을 잊으면 CI 가 옛 컴프로 돈다.**
 * 어제까지 없던 조용한 실패다. 작업 트리 ↔ `HEAD` 의 스냅샷 blob 을 대조한다.
 * ⚠️ 안 보는 것: 라이브와의 최신성(그건 `etag` 소관) · 추적 밖 백업 파일.
 */
export function snapshotDrift(root = '.', rel = '_comp-import/live-Yeona-Redesign.dc.html') {
  const { execFileSync } = require0('node:child_process');
  const run = (a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
  /* ★**「없다」와 「못 물어봤다」를 가른다**(2026-08-22 · 실측이 시켰다).
   *   앞 판은 `git rev-parse` 가 **어떤 이유로든** 실패하면 「HEAD 에 없다 — 추적 설정을 확인하라」로 찍었다.
   *   실물: 게이트가 **테스트 스위트와 동시에** 돌던 회차에 이 축이 FAIL 을 냈는데,
   *   같은 명령을 혼자 돌리면 **통과**한다(`81c7bfee` 동기) — **락 경합의 일시 실패**였다.
   *   ⇒ 「추적이 안 됐다」는 **손대야 하는 결함**이고 「잠깐 못 물어봤다」는 **재시도할 일**이다.
   *   그 둘을 같은 문장으로 찍으면 **없는 결함을 쫓게 된다.**
   *   ★**모르면 모른다고 답한다** — 「없다」로 단정하지 않는다. */
  let head, work;
  try { head = run(['rev-parse', `HEAD:${rel}`]); }
  catch (e) {
    const msg = String(e && e.stderr ? e.stderr : e.message || '');
    // git 이 「그런 경로 없음」이라고 말할 때만 **없다**고 단정한다.
    const missing = /does not exist|not a valid object name|unknown revision|exists on disk, but not in/i.test(msg);
    return missing
      ? { ok: false, why: `${rel} 이 HEAD 에 없다 — 추적 설정을 확인하라` }
      : { ok: null, why: `${rel} 의 HEAD blob 을 **못 물어봤다**(추적 여부는 미판정) — git 호출 실패: ${msg.split('\n')[0].slice(0, 80)}` };
  }
  try { work = run(['hash-object', rel]); }
  catch (e) {
    const msg = String(e && e.stderr ? e.stderr : e.message || '');
    return /No such file|cannot open|does not exist/i.test(msg)
      ? { ok: false, why: `${rel} 이 작업 트리에 없다` }
      : { ok: null, why: `${rel} 의 작업 트리 blob 을 **못 물어봤다**(미판정) — ${msg.split('\n')[0].slice(0, 80)}` };
  }
  return head === work
    ? { ok: true, why: `스냅샷 동기(${head.slice(0, 8)})` }
    : { ok: false, why: `**스냅샷 미커밋** — ${rel.split('/').pop()} 작업 ${work.slice(0, 8)} ≠ HEAD ${head.slice(0, 8)} · 재임포트 후 커밋을 잊으면 CI 가 옛 컴프로 돈다` };
}

/**
 * ★**정본이 둘이다** — 하나만 보면 나머지 하나가 조용히 흘러도 게이트가 초록이다
 * (2026-09-06 · `0184` 조건 5 · 상위 조항 「검사의 관측 대상이 대상보다 좁으면」).
 * ⚠️실물: 이 회차에 Yeona 정본이 v2 내용으로 **덮였고**, 그것을 잡은 것이 바로 이 검사다.
 *   그때 v2 정본은 **아직 아무도 안 보고 있었다.**
 * @param {string} root
 * @param {string[]} rels 볼 정본들 — 기본은 `_comp-import/` 의 등재 정본 둘
 */
export function snapshotDriftAll(root = '.', rels = COMP_CANONS) {
  const each = rels.map((rel) => ({ rel, ...snapshotDrift(root, rel) }));
  const bad = each.filter((e) => e.ok === false);
  const unknown = each.filter((e) => e.ok === null);
  if (bad.length) return { ok: false, why: bad.map((e) => e.why).join(' / '), each };
  if (unknown.length) return { ok: null, why: unknown.map((e) => e.why).join(' / '), each };
  return { ok: true, why: `정본 ${each.length}개 동기(${each.map((e) => `${e.rel.split('/').pop().replace('.dc.html', '')} ${e.why.match(/\(([0-9a-f]{8})\)/)?.[1] ?? '?'}`).join(' · ')})`, each };
}

/**
 * 등재 정본 목록 — ★**`tools/comp-reimport.mjs` 의 `KNOWN_CANONS` 하나에서 온다.**
 * ⚠️여기에 배열을 다시 적으면 **사본이 되고, 사본은 갈라진다**(정본을 늘렸을 때 한쪽만 늘어난다).
 */
export const COMP_CANONS = Object.freeze(KNOWN_CANONS.map((f) => `_comp-import/${f}`));
if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length) {
    for (const a of args) console.log(`${a} → KST ${toKst(a)}`);
    process.exit(0);
  }
  let bad = 0;
  console.log('앵커 대조 — etag 를 날짜로 읽는 해석이 외부에서 온 시각과 맞는가\n');
  for (const [etag, expect, why] of ANCHORS) {
    const got = toKst(etag);
    const ok = got.startsWith(expect);
    if (!ok) bad += 1;
    console.log(`  ${ok ? '✓' : '✗'} ${got}  (기대 ${expect})  ${why}`);
  }
  console.log('\n라이브 컴프 이력');
  for (const [etag, size, note] of COMP_HISTORY) console.log(`  ${toKst(etag)}  ${size.padStart(9)}  ${note}`);
  console.log(`\n앵커 ${ANCHORS.length} · 일치 ${ANCHORS.length - bad} · 불일치 ${bad}`);
  console.log(bad ? 'FAIL — 해석이 흔들린다. 이 값을 쓴 날짜 판정을 전부 다시 봐라.' : '통과 — etag = 라이브 mtime 해석 유효');
  process.exit(bad ? 1 : 0);
}
