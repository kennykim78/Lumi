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
];

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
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
