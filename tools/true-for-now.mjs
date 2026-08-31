/**
 * ★★★**「지금 참」 — 조건이 바뀌면 다시 물어야 하는 것들** (2026-08-29 신설 · 지시 `0120` 조건 2).
 *
 * ★**왜** — `0117` 5번(리추얼·저널 서버 전송 0)이 **참**이었는데 그 이유가
 *   「안 보낸다」가 아니라 **「그 기능이 아직 없다」**였다.
 * > ★★★**지금 참을 미래 참으로 쓰지 마라.**
 *   ⇒ 그런 항목을 **모아 두고**, 각각에 **「무엇이 생기면 다시 물어야 하나」**를 붙인다.
 *   ★**조건이 없으면 그건 목록이 아니라 걱정이다.**
 *
 * ★**이 목록의 쓰임** — 오픈 뒤 첫 회차의 **발주 재료**다(`0120` 조건 2ⓓ). 그래서
 *   각 줄은 **그대로 조건문**이 되게 적는다: 무엇이 참인가 · 왜 참인가 · **언제 깨지나** · 그때 무엇을 재나.
 *
 * ⚠️★**이 목록이 못 보는 것**(먼저 적는다):
 *   · **전수가 아니다** — `0120` 조건 2ⓒ 대로 **한 번** 훑었다. 못 본 것이 있다.
 *   · 「깨지는 조건」은 **우리가 아는 축**만 적는다 — 모르는 축은 여기 없다.
 *   · **깨졌는지 자동으로 못 본다** — 대부분은 사람이 봐야 한다. 기계가 볼 수 있는 것만 `guard` 를 단다.
 *
 *   node tools/true-for-now.mjs           # 표
 *   node tools/true-for-now.mjs --json    # 기계 판독
 */

/** 왜 지금 참인가 — 세 갈래(발주 조건 2ⓐ). */
export const KINDS = Object.freeze(['기능이 없어서', '트래픽이 없어서', '사용자가 적어서']);

/**
 * @typedef {{id:string, kind:string, claim:string, whyNow:string, breaksWhen:string,
 *            thenMeasure:string, guard:string|null}} Item
 */
export const ITEMS = Object.freeze([
  {
    id: 'ritual-journal-no-send',
    kind: '기능이 없어서',
    claim: '리추얼 카드·저널 문장은 이 기기에만 남고 서버 전송 0',
    whyNow: '그 기능이 **아직 없다** — 로컬 저장 키 0개 · 보낼 코드 0(`0117` 실측)',
    breaksWhen: '리추얼/저널 화면(`13x` 계열)이 붙는 날',
    thenMeasure: '선 위 요청에 저널 문장이 실리나 · 저장 키가 `lumi:` 접두인가',
    guard: 'web/storageKeys.test.js (새 키는 삭제 규칙에 걸린다)',
  },
  {
    id: 'no-payment-surface',
    kind: '기능이 없어서',
    claim: '1차 오픈에 결제가 없다(유료 흔적 0)',
    whyNow: '`premiumEnabled: false` 로 **껐다** — 화면에 뜬 유료 흔적 0(`0115` 실측)',
    breaksWhen: '과금을 켜는 날(광고 다음 단계)',
    thenMeasure: '유료 흔적 분모 13자리 재측정 · PG 실거래 · GA4 `report_*`',
    guard: 'web/premiumOff.test.js (KR false · VN 대조군 · flags 기본값 불변)',
  },
  {
    id: 'third-party-only-ga4',
    kind: '기능이 없어서',
    claim: '제3자는 GA4 하나뿐(아홉 화면에서 그 밖 0)',
    whyNow: '광고 SDK 가 **아직 없고** 구글 폰트를 자체 호스팅으로 걷었다(`0119` 실측)',
    breaksWhen: '광고 SDK · 외부 지도/결제/폰트 CDN 이 붙는 날',
    thenMeasure: '선 위 요청을 갈래 셋(우리/제3자/브라우저)으로 · 방침 제3자 목록과 대조',
    guard: 'web/noThirdParty.test.js (목록이 아니라 규칙 — 이름을 몰라도 운다)',
  },
  {
    id: 'analytics-no-content',
    kind: '기능이 없어서',
    claim: '분석에 「기록 여부」만 남고 내용은 안 남는다',
    whyNow: '자유 텍스트를 파라미터로 보내는 자리가 **아직 없다**(파라미터 이름 7종 전수 · `0117`)',
    breaksWhen: '저널·메모·검색어처럼 **사용자가 쓴 글**을 계측하려는 날',
    thenMeasure: 'GA4 로 나가려던 것의 **파라미터 값**까지(이름만 보면 못 본다)',
    guard: null,
  },
  {
    id: 'room-purge-on-traffic',
    kind: '트래픽이 없어서',
    claim: '방 데이터(닉네임·생년월일)는 유효기간이 지나면 파기된다',
    whyNow: '청소가 **전역 스윕**이라 아무 접근이든 쓸어 간다 — 그런데 **방아쇠가 접근**이다(`0119` 실측)',
    breaksWhen: '트래픽이 아주 적은 시간대 · 서비스 초기(이용자 거의 없음)',
    thenMeasure: '실서버에서 만료 행이 **얼마나 오래** 남나(시간 방아쇠 없이) — 우리는 실서버 트래픽을 모른다',
    guard: null,
  },
  {
    id: 'share-ttl-lazy',
    kind: '트래픽이 없어서',
    claim: '공유 링크는 7일 뒤 파기된다',   // ★0122 에서 30 → 7. 이 줄이 **30 인 채로 남아 있었다**(0128 실측)
    whyNow: '`share.php` 주석이 **「Cafe24 는 php CLI/crontab 부재 → cron 에만 의존하면 만료 행이 잔존」**이라 적는다',
    breaksWhen: '위와 같다 — 공유 생성이 뜸한 구간',
    thenMeasure: '만료된 `lumi_shares` 행이 실서버에 얼마나 남나',
    guard: null,
  },
  {
    id: 'rate-limit-unhit',
    kind: '사용자가 적어서',
    claim: '레이트리밋이 사용자를 막지 않는다',
    whyNow: '동시 사용자가 **아직 없어서** 한 번도 안 걸렸다 — 우리 몰이에서 429 **0건**',
    breaksWhen: '한 모임에서 여러 명이 몰리거나, 같은 IP(카페 와이파이)에서 여럿이 들어오는 날',
    thenMeasure: '실사용 QA 에서 429 가 나오나 · `api/ratelimit.php` 창과 상한',
    guard: null,
  },
  {
    id: 'server-load-unknown',
    kind: '사용자가 적어서',
    claim: '실서버가 지금 오는 만큼은 버틴다(동시 방·폴링)',
    whyNow: '**안 재 봤다** — 부하 축이 우리 게이트에 없다(`0111` §C 7)',
    breaksWhen: '동시 방이 늘거나 폴링이 겹치는 날',
    thenMeasure: '동시 방 N개 · 폴링 주기 · Cafe24 공유호스팅 한계',
    guard: null,
  },
]);

if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('tools/true-for-now.mjs')) {
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify({ kinds: KINDS, items: ITEMS }, null, 2));
  } else {
    console.log('=== 「지금 참」 — 조건이 바뀌면 다시 물어야 하는 것 ===');
    for (const k of KINDS) {
      const rows = ITEMS.filter((i) => i.kind === k);
      console.log(`\n── ${k} 참 — ${rows.length}건 ──`);
      for (const r of rows) {
        console.log(`  · ${r.claim}`);
        console.log(`      지금 참인 이유 — ${r.whyNow}`);
        console.log(`      ★깨지는 때 — ${r.breaksWhen}`);
        console.log(`      그때 잴 것 — ${r.thenMeasure}`);
        console.log(`      기계가 드나 — ${r.guard || '⬜없음(사람이 봐야 한다)'}`);
      }
    }
    const guarded = ITEMS.filter((i) => i.guard).length;
    console.log(`\n★합계 **${ITEMS.length}건** — 기계가 드는 것 ${guarded} · 사람이 봐야 하는 것 ${ITEMS.length - guarded}`);
    console.log('⚠️ **전수가 아니다** — 한 번 훑었다. 「깨지는 조건」은 **우리가 아는 축**만 적혀 있다.');
  }
}
