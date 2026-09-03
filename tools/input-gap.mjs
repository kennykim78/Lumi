/**
 * ★★**컴프가 요구하는데 우리가 안 받는 입력** 전수 (2026-08-24 · 지시 `0084` 조건 1).
 *
 * ★**왜** — `0083` 에서 정본 `14c` 의 성향(**「늦게 자는」**)을 만들 수 없었다. **수면 시각**인데
 *   우리는 안 받는다. 지어내지 않고 오행 집계로 대체했지만, ★**그 자리가 하나뿐인지 몰랐다.**
 *   ⇒ **컴프 73장이 무엇을 알아야 쓸 수 있나**를 세고, **우리가 받는 것**과 대조한다.
 *
 * ★★**세 가지를 가른다 — 다른 결함이다**(조건 1ⓒ):
 *   · `안받음`      우리 어디에도 그 값이 없다. **입력을 늘려야** 쓸 수 있다(= 제품 결정).
 *   · `받는데안씀`  받아서 저장까지 하는데 **화면이 그 값을 안 쓴다.** 입력은 그대로 두고 **배선만** 하면 된다.
 *   · `부분만받음`  본인 것만 받고 **상대 것은 안 받는다**(프라이버시 규약) — 문구가 양쪽을 말하면 **못 만든다**.
 *
 * ⚠️ **판정하지 않는다**(조건 1ⓓ) — **무엇을 더 받을지는 제품 결정이고 Kenny 자리**다.
 *   이 파일은 **목록**이고, 각 항목에 **갈 수 있는 대체가 있나**(조건 1ⓔ)를 같이 적는다.
 *
 * ⚠️ **이 도구가 보는 것 / 안 보는 것**:
 *   - **본다**: 컴프 문구가 **어떤 값을 전제하는지**(사람이 읽어서 등재) · 우리 입력 스키마(실측).
 *   - **안 본다**: 그 값을 **받을 만한가**(제품·프라이버시 판단) · 문구가 **필수인지 장식인지**.
 *   ★**「목록에 없다」는 「갭이 없다」가 아니다** — 73장을 사람이 읽었고, 읽은 범위를 아래에 적는다.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { artboardIds, extractArtboard } from './comp-mirror-diff.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const LIVE = join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html');

/**
 * ★**우리가 실제로 받는 것** — 실측(스키마·로컬 키). 손으로 적되 `INPUTS_SEEN` 이 실재를 확인한다.
 *   `scope`: `wire`(서버로 간다) · `local`(기기에만) · `derived`(받은 값에서 파생).
 */
export const INPUTS_WE_TAKE = Object.freeze([
  { key: 'birth', scope: 'wire', where: 'sql/schema.sql members·saved_people · join-form', what: '생년월일 YYYY-MM-DD' },
  { key: 'nickname', scope: 'wire', where: 'sql/schema.sql members·saved_people', what: '방에서 부르는 이름' },
  { key: 'code', scope: 'wire', where: 'api/room.php', what: '방 참여 코드' },
  { key: 'relation', scope: 'wire', where: 'sql/schema.sql saved_people', what: 'friend·partner·work·group 4택' },
  { key: 'closeFriends', scope: 'wire', where: 'api/room.php · rooms', what: '매운맛 게이트(방 단위)' },
  { key: 'createdAt', scope: 'wire', where: 'api/room.php get → roomClient', what: '방 생성 시각(ms epoch)' },
  { key: 'selfBirthHour', scope: 'local', where: 'web/identity.js lumi:selfBirthHour', what: '생시(본인만 · 서버 미전송)' },
  { key: 'selfName', scope: 'local', where: 'web/identity.js lumi:selfName', what: '실명(본인만 · PII 로컬 전용)' },
  // ⛔ selfGender 는 **더 이상 받지 않는다**(지시 `0164` §3 처분) — 목록에서 뺐다.
  //    남은 `lumi:selfGender` 문자열은 `identity.purgeSelfGender()` 가 **지우려고** 들고 있는 것뿐이다.
  { key: 'element/zodiac', scope: 'derived', where: 'engine/person.js', what: '생년월일에서 파생' },
]);

/**
 * ★**갭 등재** — 컴프 문구가 전제하는 값 ↔ 우리 입력. **읽어서 등재**한다(자동 판정 아님).
 *   `alt`: 갈 수 있는 대체(조건 1ⓔ). 없으면 `null` — ★**없는 것을 「있다」로 적지 않는다.**
 */
export const GAPS = Object.freeze([
  {
    /* ★★★**2026-08-25 RC15 로 해소됐다 — 우리가 고친 게 아니라 디자인이 바꿨다.**
     *   「늦게 자는」은 **채워 넣은 예시**였고 **우리가 만들 수 없는 입력**이었다.
     *   디자인이 **만들 수 있는 것**(오행)으로 바꿔 재업로드했다: 「불 기운이 몰려 있어요」.
     *   ⇒ ★**갭을 지우지 않고 `resolved` 로 남긴다** — 지우면 「그런 갭은 없었다」가 되고,
     *   **왜 우리가 오행 집계를 쓰는지**의 근거가 사라진다. */
    id: 'sleep', arts: ['14c', '14e', '14g'], quote: '불 기운이 몰려 있어요 / 다섯 중 셋이 화(火)예요',
    needs: '(옛) 수면 시각(취침 시각)', kind: '안받음', resolved: '2026-08-25 RC15',
    alt: '★**오행 집계로 대체함**(`engine/aggregate.js topElementTally`) — 컴프도 `14d` 에 같은 형태를 그렸다'
      + '(「나무 기운이 4명」). **틀은 정본 그대로 · 성향 축만 우리 것.**',
    note: '★`0083` 이 만난 첫 실물. 지어내지 않고 자리를 남겼다. '
      + '★★**2026-08-25 RC15 가 그 자리를 없앴다** — 디자인 문장: '
      + '**「지어낸 자리를 컴프에 남겨 두면 다음 회차에 또 근거를 찾게 된다」**. '
      + '⇒ **우리가 만들 수 없다고 적어 둔 것이 컴프를 고치게 했다**(정직이 값을 한 자리)',
  },
  {
    id: 'meetTime', arts: ['14e'], quote: '5명 · 어젯밤 10시쯤',
    needs: '모임 시각', kind: '받는데안씀',
    alt: '★**대체가 필요 없다 — 이미 있다.** `rooms.created_at` → `api/room.php` 가 `createdAt`(ms epoch)로 '
      + '**내보내고** `web/roomClient.js` 문서에도 적혀 있는데 **쓰는 화면이 0** 이다(grep 실측).',
    /* ★★2026-08-24(지시 0086 조건 1) — **절반 배선.** 값 → 구조 규칙은 만들었고
     *   (`web/dateUtil.js approxMeetTime` · 유닛 7) **소비 화면은 안 만들었다.**
     *   ⚠️ 이 값을 쓰는 자리는 정본 `14e` 하나인데 **`14e` 는 R6** 이고
     *   같은 발주 `§5` 가 **R6 착수를 금한다** — ★**발주가 스스로와 어긋난 자리**다(`§7-4`).
     *   ⇒ 「받는데 안 쓴다」는 **아직 참**이다. 지어낸 소비처를 만들지 않았다. */
    wired: 'partial',
    note: '★★감독 예상 「나」의 실물 — **입력을 늘릴 필요 없이 배선만** 하면 된다. '
      + '⚠️ **2026-08-24 절반 배선**: 어림 규칙은 섰고(`approxMeetTime`) **소비 화면 `14e` 는 R6 라 못 만든다**',
  },
  {
    id: 'pairHour', arts: ['6h'], quote: '시주로 본 관계 습관까지 담겨 있어요',
    needs: '**양쪽** 생시', kind: '부분만받음',
    alt: '★**본인 생시만 있다**(`lumi:selfBirthHour` · 로컬). 제3자 생시는 **일부러 안 받는다**'
      + '(PDPL 제3자 최소화 · `CLAUDE.md`). ⇒ 문구가 「관계 습관」을 말하면 **한쪽만으로 만든 것**이다.',
    note: '⚠️ **프라이버시 규약이 원인**이라 「더 받으면 된다」로 풀 수 없다 — 문구 쪽을 봐야 한다',
  },
  {
    id: 'likes', arts: ['13j', '13k'], quote: '좋아하는 것 두 개(만)',
    needs: '취향 2픽', kind: '안받음',
    alt: '★**컴프가 수집 화면까지 그렸다** — `13k`(취향 입력 시트)가 **그 입력을 받는 자리**다. '
      + '⇒ 「받는 법을 모른다」가 아니라 **「그 화면을 아직 안 만들었다」**이다(둘 다 `미구현`).',
    note: '⚠️ `13j` 는 **Kenny 자리**(지시 0084 §5 금지) — 등재만 한다',
  },
  {
    id: 'dwell', arts: ['13i'], quote: '이번 주 가장 오래 남은 문장 / 다른 날보다 오래 붙잡고 있었던 말',
    needs: '카드 체류 시간', kind: '안받음',
    alt: null,
    note: '★**대체가 없다.** 체류 시간은 **행동 로그**라 파생으로 만들 수 없고, 받으려면 계측을 새로 깔아야 한다. '
      + '⚠️ 그리고 그건 **분석 이벤트 성격**이라 프라이버시 판단이 따로 붙는다',
  },
  {
    id: 'place', arts: ['4d', '14i'], quote: '강남 저녁 / 천천히 들어준 저녁',
    needs: '장소(모임 지명)', kind: '안받음',
    alt: '⚠️ **부분 대체만 가능** — `engine/scenario.js` 의 `luckyPlace` 는 **추천 장소**를 만들지만 '
      + '컴프의 「강남」은 **실제로 모인 곳**이다. ★**만드는 값과 있었던 값은 다르다.**',
    note: '방 이름(`홍대 모임`)이 `3d` 에 있는데 **우리는 방 이름을 안 받는다**(코드만 받는다)',
  },
  {
    id: 'firstMet', arts: ['14j'], quote: '오늘 처음 본 사람에게',
    needs: '알고 지낸 기간', kind: '안받음',
    alt: '★**`relation` 4택으로는 못 만든다** — `friend`·`partner`·`work`·`group` 은 **관계 종류**이지 '
      + '**기간**이 아니다. ⚠️ 「처음 본」은 **오늘 처음**이라는 시점 정보다.',
    note: '⚠️ `saved_people.created_at`(저장 시각)은 **우리가 안 날**이지 **둘이 만난 날**이 아니다',
  },
]);

/**
 * ★★**경계를 넘는데 아무도 안 읽는 필드**(2026-08-24 · 지시 `0086` 조건 2).
 *
 * ⚠️★**앞 판의 잣대가 좁았다.** `0085` 는 **컴프 쪽에서** 봤다 — 「컴프 문구가 요구하는데 안 쓰는 값」.
 *   그 자는 `createdAt` 하나를 냈다. **경계 쪽에서** 보면 다르다 —
 *   **서버가 보내는데 화면이 한 번도 안 읽는 필드**가 더 있다.
 *   ★**「무엇이 필요한가」로 세는 것과 「무엇이 나가는가」로 세는 것은 다른 축**이다.
 *
 * ⚠️ **불변 6(데이터 최소화)과 마주 본다** — 안 읽히는 값이 경계를 넘는 것은
 *   **그 자체가 물음**이다(「왜 나가나」). ★**판정하지 않는다 · 목록만**(조건 2ⓓ).
 *
 * `reads`: `web/` 에서 **값으로 읽는** 파일 수(주석·문서 언급은 안 센다).
 */
export const UNREAD_ON_WIRE = Object.freeze([
  { field: 'createdAt', from: 'api/room.php', reads: 0,
    why: '★정본 `14e` 「어젯밤 10시쯤」이 쓰는 자리인데 **그 화면이 R6 라 못 만든다**(0086 §5). '
      + '어림 규칙만 섰다(`web/dateUtil.js approxMeetTime`)' },
  { field: 'paidAt', from: 'api/report.php', reads: 0,
    why: '⚠️**결제 시각**이 나가는데 읽는 화면이 0 이다. 아카이브가 「언제 산 리포트인가」를 '
      + '말할 자리가 있을 법한데 **지금은 없다.** ★불변 6 과 마주 보는 자리 — **판정은 감독**' },
  { field: 'idempotent', from: 'api/report.php', reads: 0,
    why: '**멱등 재사용 여부** — 서버 내부 사정이지 화면이 알 일이 아닐 수 있다. '
      + '★그렇다면 **안 보내는 것이 맞다**(최소화). **판정은 감독**' },
  { field: 'reused', from: 'api/report.php', reads: 0,
    why: '`reportClient.js` **주석에만** 있고 값으로 읽는 곳이 0 이다. '
      + '⚠️★**문서에 적혀 있으면 「쓴다」로 착각하기 쉽다** — `0085` 의 `createdAt` 이 그랬다' },
]);

/** 등재가 실재를 가리키는가 — 입력 키가 그 파일에 실제로 있나(선언 부패 방지). */
export function inputsSeen(inputs = INPUTS_WE_TAKE) {
  return inputs.map((i) => {
    const files = i.where.split('·').map((s) => s.trim().split(' ')[0]).filter((s) => s.includes('/'));
    let seen = false;
    for (const f of files) {
      try { if (readFileSync(join(ROOT, f), 'utf8').includes(i.key.split('/')[0])) seen = true; } catch { /* 없으면 못 봄 */ }
    }
    return { ...i, seen, files };
  });
}

/** 갭이 가리키는 아트보드가 스냅샷에 실재하는가 · 인용 문구가 그 장에 있나. */
export function gapsSeen(live = readFileSync(LIVE, 'utf8'), gaps = GAPS) {
  const ids = new Set(artboardIds(live));
  return gaps.map((g) => {
    const missing = g.arts.filter((a) => !ids.has(a));
    // 인용은 요약이라 **부분 일치**로 본다 — 첫 조각이 그 장에 있으면 실재로 친다.
    const probe = g.quote.split(/[\/·(]/)[0].trim();
    const found = g.arts.some((a) => (extractArtboard(live, a) || '').includes(probe));
    return { ...g, missing, found, probe };
  });
}

if (process.argv[1] && process.argv[1].endsWith('input-gap.mjs')) {
  const live = readFileSync(LIVE, 'utf8');
  const by = { 안받음: [], 받는데안씀: [], 부분만받음: [] };
  for (const g of GAPS) by[g.kind].push(g);
  console.log('\n=== 컴프가 요구하는데 우리가 안 받는 입력(지시 0084 조건 1) ===\n');
  console.log(`  컴프 아트보드 ${artboardIds(live).length}장 · 우리가 받는 것 ${INPUTS_WE_TAKE.length}종`
    + `(전송 ${INPUTS_WE_TAKE.filter((i) => i.scope === 'wire').length} · 로컬 ${INPUTS_WE_TAKE.filter((i) => i.scope === 'local').length}`
    + ` · 파생 ${INPUTS_WE_TAKE.filter((i) => i.scope === 'derived').length})`);
  console.log(`  갭 등재 ${GAPS.length}건 — ★**안 받음 ${by['안받음'].length}** · 받는데 안 씀 ${by['받는데안씀'].length}`
    + ` · 부분만 받음 ${by['부분만받음'].length}\n`);
  for (const k of ['안받음', '받는데안씀', '부분만받음']) {
    console.log(`  ── ${k === '안받음' ? '★' : ''}${k} (${by[k].length}건) ──`);
    for (const g of by[k]) {
      console.log(`   ${g.arts.join('·')}  「${g.quote}」`);
      console.log(`      필요한 값: ${g.needs}`);
      console.log(`      대체: ${g.alt || '★**없다**'}`);
      console.log(`      ${g.note}`);
    }
    console.log('');
  }
  console.log(`  ── ★경계를 넘는데 아무도 안 읽는 필드 ${UNREAD_ON_WIRE.length}건(지시 0086 조건 2) ──`);
  for (const u of UNREAD_ON_WIRE) {
    console.log(`   ${u.field}  ← ${u.from}  (읽는 파일 ${u.reads})`);
    console.log(`      ${u.why}`);
  }
  console.log('  ⚠️ **판정하지 않는다** — 「왜 나가나」는 **불변 6(최소화)** 물음이고 감독 자리다.');
  console.log('  ★**「무엇이 필요한가」로 세는 것과 「무엇이 나가는가」로 세는 것은 다른 축**이다'
    + '(앞 판은 앞쪽만 봐서 1 이었다).\n');

  const noAlt = GAPS.filter((g) => !g.alt);
  console.log(`  ⇒ **갈 수 있는 대체가 없는 자리 ${noAlt.length}건**: ${noAlt.map((g) => g.id).join(' · ') || '없음'}`);
  const seen = inputsSeen();
  const unseen = seen.filter((s) => !s.seen);
  console.log(`  ⇒ 입력 등재 실재 확인 — 못 찾은 것 **${unseen.length}**${unseen.length ? `: ${unseen.map((s) => s.key).join(' · ')}` : ''}`);
  const gs = gapsSeen(live);
  const bad = gs.filter((g) => g.missing.length || !g.found);
  console.log(`  ⇒ 갭 인용 실재 확인 — 어긋난 것 **${bad.length}**${bad.length ? `: ${bad.map((g) => g.id).join(' · ')}` : ''}`);
  console.log('\n⚠️ **판정하지 않는다** — 무엇을 더 받을지는 **제품 결정(Kenny)**이다. 이 파일은 목록이다.');
  console.log('★**「목록에 없다」는 「갭이 없다」가 아니다** — 사람이 읽어 등재했고, 자동 탐지가 아니다.\n');
}
