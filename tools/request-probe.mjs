/**
 * **요청 확인 문자열** — 대장이 스스로 갱신되게 한다 (2026-08-11 신설).
 *
 * ★왜 — `RC1-b`·`RC2-b` 를 **14일간 🔴** 로 들고 있었는데 둘 다 이미 도착해 있었다.
 *   더 파니 열린 요청이 **사실상 전부** 도착해 있었다(`REQ-FEEDBACK` 은 약 3주).
 *   `design-requests.md` 는 **선언 문서인데 검사가 없어서 부패해도 초록**이었다.
 *
 * > **요청을 적을 때 「무엇이 보이면 반영된 것인가」를 같이 적는다.**
 * > 「재실행 가능한 확인은 문장이 아니라 명령으로 남긴다」의 **요청 대장 판본**이다.
 *
 * ★그리고 기본 가정을 뒤집는다 — **오래된 🔴 는 「상대가 안 했다」가 아니라
 *   「우리가 확인을 안 했다」를 먼저 의심한다.** 비용이 근거다: 재요청은 상대의 시간을 쓰고
 *   신뢰를 깎지만 **확인은 grep 한 번**이다. 싼 쪽을 먼저 한다.
 *
 * ⚠️ **이 검사가 보는 것과 안 보는 것**:
 *   본다   추적 스냅샷에서 **확인 문자열의 등장 횟수**가 기대(`present`/`absent`)와 맞는가.
 *   안 본다 ① 시안의 **품질**(문자열이 있다고 잘 그려진 건 아니다) ② 구현 착지(**다른 축**) ③
 *          문자열이 다른 아트보드에 우연히 있는 경우(→ `near` 로 문맥을 같이 찍는다) ④
 *          확인 문자열을 안 적은 요청(→ **미등재 개수를 출력한다** · 이 검사가 못 보는 자리다)
 *
 *   node tools/request-probe.mjs
 */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from './_is-main.mjs';
import { exclusionWarn, formatExclusion } from './_exclusion-warn.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const SNAPSHOT = '_comp-import/live-Yeona-Redesign.dc.html';

/**
 * 열린 요청 ↔ 확인 문자열.
 *   expect: 'present' = 이 문자열이 보이면 반영됨 · 'absent' = 이 문자열이 사라지면 반영됨
 *   asOf   = 이 등록을 실측한 날. **소급 적용 안 함** — 과거 8건은 등재만 하고 새 요청부터 규율.
 */
export const REQUESTS = [
  { id: 'RC8-1', what: '13a 스킵 컨트롤', needle: '카드 없이', expect: 'present', asOf: '2026-08-11', sent: '2026-08-11' },
  { id: 'RC8-2', what: '13b 하단 CTA 2개 유지 여부', needle: '이 카드 저장', expect: 'present', asOf: '2026-08-11', sent: '2026-08-11' },
  // ★통보(요청 아님) — 시안이 오면 present 로 뒤집힌다. 안 와도 정상이다.
  { id: 'RC8-3', what: '1d fold 리추얼 진입 카드 시안', needle: '카드 한 장 뽑기', expect: 'present', asOf: '2026-08-11', sent: '2026-08-11' },
  // ★요청(통보 아님) — 「같이 연다」가 ①같은 순간 공유인지 ②상대 카드 열람인지. 회신은 컴프 주석/문구로 온다.
  //   니들 = 지금 컴프에 있는 「두 장 동시」 — **회신이 ①이면 이 문구가 바뀌므로 `absent` 로 뒤집힌다.**
  { id: 'RC9-1', what: '13g 동시 플립 — 상대 카드 전송 불가', needle: '두 장 동시', expect: 'absent',
    anchor: 'id="13g"', present: ['같은 순간에 열려요', '내 카드만', '기기 밖으로'],
    asOf: '2026-08-12', sent: '2026-08-12' },
  // ── 아래는 **이번에 도착이 확인된 것들**(소급 등재 · 다음 재임포트부터 자동 감시) ──
  { id: 'RC1-b-1', what: '1d fold 라벨', needle: '오늘의 나, 더 자세히', expect: 'present', asOf: '2026-08-11', sent: '2026-07-28' },
  // ★니들이 넓으면 무관한 자리를 센다(형태 기반 표 ② 접두 오통과의 문자열 판). `exclude` 로 좁힌다 —
  //   그리고 **제외는 목록으로 적고 개수를 찍는다**(정규화·제외 규율).
  { id: 'RC1-b-2', what: '6h 그룹 라벨 `기록` 제거', needle: '기록', expect: 'absent', anchor: 'id="6h"', asOf: '2026-08-11', sent: '2026-07-28',
    exclude: ['모임이 끝나면 여기 기록이 남아요'] },
  { id: 'RC1-b-3', what: '6g 목차 `다섯 갈래 근거`', needle: '다섯 갈래 근거', expect: 'absent', anchor: 'id="6g"', asOf: '2026-08-11', sent: '2026-07-28' },
  { id: 'RC2-b', what: '13h 저녁 회수 어휘', needle: '오늘, 이 말이 생각났나요?', expect: 'present', asOf: '2026-08-11', sent: '2026-07-28' },
  { id: 'R6b', what: '리포트 아카이브 헤더', needle: '구매한 리포트', expect: 'present', asOf: '2026-08-11', sent: '2026-07-09' },
  { id: 'RC3-3', what: '6h 렌즈 콜아웃', needle: '관점에서 본 두 사람', expect: 'present', asOf: '2026-08-11', sent: '2026-07-28' },
  { id: 'REQ-FEEDBACK', what: '피드백 3종(9a·9b·9c)', needle: '확인 다이얼로그', expect: 'present', asOf: '2026-08-11', sent: '2026-07-18' },
  { id: '화마크', what: '오행 화 마크 #C87F6A 복구', needle: '#C87F6A', expect: 'present', asOf: '2026-08-11', sent: '2026-08-06' },
  { id: '13c-1', what: '자정 ↔ 06:00', needle: '6:00', expect: 'absent', anchor: 'id="13c"', asOf: '2026-08-11', sent: '2026-08-10' },
  { id: '13c-2', what: '픽 시각 표시 제거', needle: '아침 8시', expect: 'absent', anchor: 'id="13c"', asOf: '2026-08-11', sent: '2026-08-10' },
  { id: '13e-1', what: '3번째 선택지 제거', needle: '그냥 오늘 하루 전체', expect: 'absent', anchor: 'id="13e"', asOf: '2026-08-11', sent: '2026-08-10' },
  { id: '13e-4', what: '카피 과소 서술 교체', needle: '조금 더 자세히', expect: 'absent', anchor: 'id="13e"', asOf: '2026-08-11', sent: '2026-08-10' },
];

export function probe(src, requests = REQUESTS) {
  return requests.map((r) => {
    // 제외 문구를 먼저 지우고 센다. **지운 개수를 같이 돌려준다** — 안 세면 제외가 눈감기가 된다.
    let hay = src, excluded = 0;
    for (const ex of r.exclude || []) {
      let k = hay.indexOf(ex);
      while (k >= 0) { excluded += 1; hay = hay.slice(0, k) + hay.slice(k + ex.length); k = hay.indexOf(ex); }
    }
    const src2 = hay;
    let n = 0, i = src2.indexOf(r.needle);
    const first = i;
    while (i >= 0) { n += 1; i = src2.indexOf(r.needle, i + r.needle.length); }
    // ★★표 ㉓ — **부재 검사는 「대상 부재」와 「조건 충족」을 구분하지 못한다**(지시 0012 §2).
    //   실증: 옛 사본(`Yeona Redesign.dc.html` 132,042 B)에는 `두 장 동시` 0회 **이면서 `id="13g"` 도 0회**다.
    //   앵커 없이 `absent` 만 보면 **13g 가 통째로 없는 파일이 「반영됨」으로 읽힌다.**
    //   → **앵커가 선언됐는데 없으면 판정하지 않는다.**
    const anchored = r.anchor ? src2.includes(r.anchor) : null;
    const met = anchored === false ? false
      : (r.expect === 'present' ? n > 0 : n === 0);
    const near = first >= 0 ? src2.slice(Math.max(0, first - 60), first + 40).replace(/\s+/g, ' ') : '';
    const presentHits = (r.present || []).map((p) => ({ needle: p, count: src2.includes(p) ? 1 : 0 }));
    return { ...r, count: n, met, near, excluded, anchored, presentHits };
  });
}

if (isMain(import.meta.url)) {
  const p = join(ROOT, SNAPSHOT);
  if (!existsSync(p)) { console.log(`SKIP — 스냅샷 부재(${SNAPSHOT})`); process.exit(0); }
  const src = readFileSync(p, 'utf8');
  const rows = probe(src);
  const met = rows.filter((r) => r.met);
    // ★`src.length` 는 **문자 수**다(바이트 아님 — 한글 1자 = UTF-8 3바이트). 라벨을 정확히 적는다.
  const bytes = Buffer.byteLength(src, 'utf8');
  const ex = rows.reduce((a, r) => a + r.excluded, 0);
  console.log(`요청 확인 문자열 ${rows.length}건 · 스냅샷 ${src.length}자 / ${bytes}바이트`
    + ` · **반영 ${met.length} · 미반영 ${rows.length - met.length}** · 제외 적용 ${ex}건`);
  // ★형식 4항(지시 0022 조건 2) — 제외 적용 0 이면 WARN. `기록` 니들의 exclude 가 죽으면
  //   빈상태 문구를 다시 세어 오판한다(「거를 게 없음」 ↔ 「거르는 코드가 죽음」이 같은 0).
  { const w = exclusionWarn('request-probe 제외', ex); if (w.level === 'warn') console.log(`  ${formatExclusion(w)}`); }
  // ★`absent` 니들은 **앵커 없이는 증거가 아니다**(표 ㉓) — 개수를 같이 찍는다.
  const ab = rows.filter((r) => r.expect === 'absent');
  const abNoAnchor = ab.filter((r) => !r.anchor);
  console.log(`  absent 니들 ${ab.length}건 · **앵커 보유 ${ab.length - abNoAnchor.length}**`
    + `${abNoAnchor.length ? ` · ⚑앵커 없음 ${abNoAnchor.map((r) => r.id).join(', ')}` : ' · 앵커 없음 0'}`
    + ` · 앵커 실패 ${rows.filter((r) => r.anchored === false).length}`);
  for (const r of rows) {
    const mark = r.met ? '✅' : '⬜';
    console.log(`  ${mark} ${r.id.padEnd(13)} ${r.what.padEnd(26)} "${r.needle}" ${r.expect === 'absent' ? '없어야' : '있어야'} · 실측 ${r.count}`);
    if (!r.met && r.near) console.log(`       ↳ ${r.near}`);
    if (r.met && r.expect === 'absent' && r.count > 0) console.log(`       ↳ ${r.near}`);
  }
  console.log('\n※ **이 검사는 「시안이 도착했나」만 본다 — 「우리가 그렇게 그렸나」는 다른 축이다**(구현 착지).');
  console.log('※ 확인 문자열이 없는 요청은 **이 검사가 원리적으로 못 본다** — 새 요청에는 반드시 붙인다.');
  process.exit(0);   // 판정이 아니라 **재확인 신호**다 — 빨갛게 만들지 않는다
}
