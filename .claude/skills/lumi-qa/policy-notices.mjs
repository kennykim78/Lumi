/**
 * 정책 문구 보호 축 (2026-08-01 신설).
 *
 * ★왜 필요한가 — 이번 회차에 실제로 벌어질 뻔한 일이다. `room-create` 의 컴프 정본을 6a 로
 *   짐작했는데, 6a 에는 **방 6시간 TTL 고지가 없다**(8a 에만 있다). 그대로 "컴프에 맞췄다면"
 *   법적·정책 고지를 지웠을 것이다. 컴프는 목업이라 정책 문구를 담을 의무가 없고,
 *   **컴프 정합 작업은 구조적으로 정책 문구를 삭제할 수 있다.**
 *   지워지면 사용자가 아니라 회사가 다친다.
 *
 * ★왜 린트인가(대조 도구 예외 목록이 아니라) — 셋 다 대조 도구로는 원리적으로 못 막는다:
 *   (1) 대조 도구는 **등록된 쌍**만 본다. 정책 문구는 미등록 화면에서도 지워질 수 있다.
 *   (2) 대조 도구가 재는 것은 **style 선언**이다. 문장이 사라진 것을 볼 수 없다.
 *   (3) 위험이 컴프 작업에만 있는 것도 아니다 — 아무 리팩터나 문구를 떨어뜨릴 수 있다.
 *   → 제품 전역·텍스트 기반·컴프 무관해야 하므로 게이트 린트가 맞다.
 *
 * 판정: 아래 등록분이 (a) i18n 에 비지 않은 값으로 있고 (b) 명시된 렌더 지점이 그 키를
 *   실제로 호출하면 PASS. 하나라도 어긋나면 **FAIL**(경고 아님 — 되돌릴 수 없는 종류다).
 */
/* ═══════════════════════════════════════════════════════════════════════
 * ⚠️ **이 검사의 관측 대상**(2026-08-10 명시 · 상위 조항 「검사의 관측 대상」)
 *
 *   이 검사는 `t('key')` 호출이 **소스에 존재하는지만** 본다. 그 호출이 실제로 **실행되는지**,
 *   고지가 **화면에 뜨는지**는 보지 않는다.
 *
 *   구체적으로 안 보는 것 셋:
 *   · **죽은 코드** — `if (false) { … t('party.ttlNotice') … }` 나 한 번도 호출되지 않는 함수
 *     안에 있어도 통과한다. 주석은 제외하지만(아래 ①) 실행 가능성은 판별하지 않는다.
 *   · **조건 분기** — 특정 상태에서만 렌더되는 고지가 그 상태에 도달 불가여도 통과한다.
 *   · **CSS·DOM 제거** — `display:none` 이나 렌더 직후 제거는 이 창 밖이다.
 *   → 렌더 실측(Playwright 등)은 **별건 웨이브**다. 여기서 하지 않은 것을 여기 적어 둔다.
 *     `qa-gate` 의 `policy notice` 행도 스스로 `(정적)` 이라고 말한다.
 *
 * ★ 2026-08-10 결함 수정 2건(같은 조항의 두 얼굴):
 *   ① 렌더 지점 판정이 **소스 원문 정규식**이라 **주석 처리된 호출도 통과**했다
 *      → `stripComments`(tools/strip-strings.mjs)로 주석을 지우고 본다.
 *      · `stripStrings` 를 그대로 쓸 수 **없다** — 그건 문자열을 지우는 도구고, 여기서 필요한
 *        키(`t('party.ttlNotice')`)는 **바로 그 문자열 안에** 있다. 방향이 반대라 형제 함수를
 *        같은 파일(`tools/strip-strings.mjs`)에 신설해 붙였다 — 같은 일을 두 번 만들지 않는다.
 *   ② legal 조항 판정이 **파일 원문 부분 문자열**이라 **어느 키에 있든** 통과했다
 *      → `JSON.parse` 후 **선언된 키 경로**에서만 찾는다. 조항이 다른 절로 옮겨지거나
 *        주석·버전 필드에 남아만 있으면 이제 FAIL 이다.
 *      (형태 기반 표 ② 「`includes` 접두사 오통과」가 법적 고지 검사 안에 살아 있었다.)
 * ═══════════════════════════════════════════════════════════════════════ */
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { stripComments } from '../../../tools/strip-strings.mjs';

/** 정책 근거는 `.Lumi_doc/lumi-policy-flow-review-v1.md` §D P0 A1·A2·A3. */
export const POLICY_NOTICES = [
  {
    key: 'party.ttlNotice',
    why: '§D P0 A3 — 방 6시간 자동 삭제 고지(게스트 합류·호스트 대기실)',
    sites: ['web/screens/join-form.js', 'web/screens/room-waiting.js'],
  },
  // RC39 5a-r1(11/28): 없는 방·만료 화면(join.js)과 코드 없는 합류 폼은 일반 TTL 문장으로 갈렸다.
  //   고지 자리를 줄이지 않고 새 키로 옮겨 지킨다.
  {
    key: 'join.ttlGeneral',
    why: '§D P0 A3 — 방 6시간 자동 삭제 고지(방을 모르는 손님: 사라진 방 · 코드 없는 합류)',
    sites: ['web/join.js', 'web/screens/join-form.js'],
  },
  {
    key: 'party.hostTtlHint',
    why: '§D P0 A3 — 방 만들기 화면 TTL 고지 (★컴프 6a 에는 없다. 8a 에만 있다)',
    sites: ['web/screens/room-create.js'],
  },
  {
    key: 'report.deviceNoticeBinding',
    why: '§D P0 A2 — 기기 변경 시 구매 리포트 미이전 고지(구매 화면)',
    sites: ['web/screens/report-preview.js'],
  },
  // ── 2026-08-10 분모 확장 ──────────────────────────────────────────────
  // ★왜: 등재 목록이 `§D P0 A1·A2·A3` **한 문서에서만** 유도돼 있었다. 그래서 다른 웨이브가 만든
  //   정책급 고지는 **위반 0 이 아니라 관측 0** 이었다(「`0 위반` 과 `0 관측` 은 다르다」의 목록 판).
  //   i18n 전수에서 프라이버시 문구를 스캔해 5건을 찾아 등재한다 — 근거는 각 why 에 웨이브로 적는다.
  {
    key: 'curious.privacyNote',
    why: 'P7(그 사람, 궁금해) — **일방향 계약의 본체**. 상대 무통지·당사자 노출 금지가 이 한 줄로 고지된다. '
      + '이게 지워지면 제3자에게 안 알린다는 약속만 남고 사용자는 그 사실을 모른다',
    // ★`web/screens/curious-result.js` 는 **렌더 지점이 아니다** — 그 파일의 등장은 prop 설명 **주석**이고
    //   실렌더는 `web/app.js:4105`(+`:4343` prop 주입)다. grep 이 주석을 잡았고 내가 그대로 선언했다가
    //   **강화된 ①(주석 제외)이 그 자리에서 FAIL 로 잡았다**(2026-08-10). 검사가 자기 등재자를 잡은 사례.
    sites: ['web/app.js'],
  },
  {
    key: 'entry.friend.pairNote',
    why: '제3자 데이터 최소화(불변 · 8c2 친구 A×B) — 두 친구 생년월일 미저장 고지',
    sites: ['web/screens/friend-entry.js'],
  },
  {
    key: 'onboarding.trust',
    why: 'W6 온보딩 — 로컬 전용 고지(첫 입력 화면 · 익명·무로그인 신뢰의 근거)',
    sites: ['web/screens/onboarding.js'],
  },
  {
    key: 'signal.tags.note',
    why: 'W4-2 성향 태그 — 로컬 전용 + **케미 계산 미사용** 고지(엔진 미진입 약속의 표시면)',
    sites: ['web/app.js'],
  },
  {
    key: 'settings.selfNameHint',
    why: 'P10 ③ 이름 = PII 로컬 전용(서버·엔진·GA4 미유입)의 표시면',
    sites: ['web/app.js'],
  },
];

/**
 * ★등재 못 한 후보 — **차이를 세서 적는다**(눈감지 않는다 · 2026-08-10).
 *
 * · `settings.exportHint`("… 서버로 보내지 않아요") — **렌더 사용처 0**(`web/**` 참조 없음).
 *   고지 문구인데 어느 화면도 안 그린다 → 등재하면 `sites` 가 비어 검사가 공회전한다.
 *   **orphan 후보**이지 통과가 아니다. 처분(렌더 배선 또는 키 제거)은 별건.
 *
 * 이 목록이 비어 있지 않다는 것이 곧 **분모가 아직 닫히지 않았다**는 표시다.
 */
export const POLICY_UNREGISTERED = ['settings.exportHint'];

/**
 * ⚠️ 추가 관측 한계 — **한 파일 안 다중 등장은 구별하지 못한다**(2026-08-10 · 뮤테이션이 드러냄).
 *
 * 검사는 `sites` 파일에 `t('key')` 가 **하나라도** 있으면 통과다. 그런데 `curious.privacyNote` 는
 * `web/app.js` 에 두 번 있다 — `:4105`(실렌더 `appendChild`) · `:4343`(prop 주입).
 * **실렌더만 지우고 prop 만 남겨도 통과한다.**
 *
 * 처음 뮤테이션이 **첫 등장만 치환**해서 통과했고, 그 통과가 "결함 없음"이 아니라
 * **"주입이 대상에 안 닿음"** 이었다(전량 치환하니 FAIL). ★조항의 두 번째 실물이다.
 * 좁히려면 등장 종류(호출 vs prop)를 갈라야 하는데 그건 ③(실행/렌더 관측)의 일부다 — 여기 적어 둔다.
 *
 * ★**노출 크기 = 2**(「한계 있음」이 아니라 **개수**를 적는다 · 2026-08-10 실측):
 *   키 8 중 `sites` 안에서 2회 이상 등장하는 것 —
 *     · `curious.privacyNote` @`web/app.js` ×2   (`:4105` 렌더 · `:4343` prop)
 *     · `signal.tags.note`    @`web/app.js` ×2
 *   **수가 작으면 이름이 더 낫다.** 분모를 6→11 로 늘렸더니 한계도 같이 커졌고, 그 크기가 이 둘이다.
 *   ⚠️ 이 수는 `POLICY_NOTICES` 가 늘 때마다 다시 재야 한다(자동 계수 아님).
 */

/**
 * legal 본문에서 사라지면 안 되는 조항.
 *
 * ★ `path` 는 **필수**다(2026-08-10 ②) — 조항은 "파일 어딘가"가 아니라 **그 절 본문에** 있어야
 *   의미가 있다. 절이 바뀌면 사용자가 읽는 맥락이 바뀌므로, 경로 이동은 조용한 통과가 아니라
 *   **FAIL 로 드러나야 하는 사건**이다(이동이 의도라면 여기 경로를 같이 고친다 = 승인 흔적).
 *   경로 문법: `a.b[0].c` (배열 인덱스 포함).
 */
export const LEGAL_CLAUSES = [
  {
    path: 'privacy.sections[0].body',
    needle: '익명 식별자 기준으로 백업',
    why: '§D P0 A1 — 저장한 사람 서버 백업 고지(§1↔§4 모순 해소분 · §1 수집 항목 절)',
  },
  {
    path: 'privacy.sections[3].body',
    needle: '저장한 사람과 기록을 되살릴 수 없습니다',
    why: '§D P0 A2 — 옮기지 않은 기기 변경·저장소 초기화 시 복원 불가 고지(§4 보관·파기 절 · 12/26 transfer text)',
  },
  {
    path: 'privacy.sections[1].body',
    needle: '리추얼에서 고른 카드와 저널에 적은 문장은 이 기기에만 저장되며',
    why: 'DW-2R R0 — lumi:ritual/lumi:journal 로컬 전용·서버 미전송·분석은 여부만(§2 수집 방법 절). '
      + '저널은 **사용자가 적은 문장**이라 가장 민감하고, 컴프 정합 작업에 조용히 지워지면 안 된다',
  },
];

/**
 * 로케일별 legal 판정 강도.
 * · `ko` = **정본**. 선언된 키 경로에서 문구까지 대조한다.
 * · `vi` = **구조 존재만**. 번역 대기([VI-TODO] 스텁)라 한국어 문구 대조는 원리적으로 불가 —
 *   대신 "그 절 자체가 통째로 사라지는 것"은 잡는다. **한계를 좁혀서 적고 검사한다**
 *   (안 보면 vi 쪽 절 삭제가 영영 안 보인다).
 */
export const LEGAL_LOCALES = Object.freeze([
  { locale: 'ko', mode: 'needle' },
  { locale: 'vi', mode: 'present' },
]);

const leaf = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);

/** `a.b[0].c` 키 경로 해석. 없으면 `undefined`. */
export function atPath(obj, path) {
  return path
    .replace(/\[(\d+)\]/g, '.$1')
    .split('.')
    .reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

/**
 * Does the source call t() with this key? One more form counts: the notice gives way to 'error.storageBlocked'
 * only while storage is blocked (Kenny decision 9). Exactly that condition and key: any other ternary fails.
 */
export function callsNotice(src, key) {
  const blocked = `(?:isStorageBlocked\\(\\)\\s*\\?\\s*'error\\.storageBlocked'\\s*:\\s*)?`;
  return new RegExp(`t\\(\\s*${blocked}['"\`]${key.replace(/\./g, '\\.')}['"\`]`).test(src);
}

export function checkPolicyNotices(root) {
  const fails = [];
  const ko = JSON.parse(readFileSync(join(root, 'i18n', 'ko.json'), 'utf8'));
  for (const n of POLICY_NOTICES) {
    const v = leaf(ko, n.key);
    if (typeof v !== 'string' || !v.trim()) {
      fails.push(`i18n ko 에 '${n.key}' 없음/빈값 — ${n.why}`);
      continue;
    }
    for (const s of n.sites) {
      const p = join(root, s);
      if (!existsSync(p)) { fails.push(`${s} 없음 — '${n.key}' 렌더 지점 소실 (${n.why})`); continue; }
      // ① 주석을 지운 뒤 본다 — 주석 처리된 호출은 "렌더한다"가 아니다.
      const src = stripComments(readFileSync(p, 'utf8'), s);
      // t('key') · t("key") · t(`key`) 어느 표기든 잡는다.
      if (!callsNotice(src, n.key)) {
        fails.push(`${s} 가 '${n.key}' 를 더 이상 렌더하지 않음 — ${n.why}`);
      }
    }
  }
  // ② 원문 부분 문자열이 아니라 **파싱 후 키 경로**로 본다.
  for (const { locale, mode } of LEGAL_LOCALES) {
    const rel = `content/${locale}/legal.json`;
    const legalPath = join(root, 'content', locale, 'legal.json');
    if (!existsSync(legalPath)) { fails.push(`${rel} 없음 — 법적 고지 원본 소실`); continue; }
    let doc;
    try { doc = JSON.parse(readFileSync(legalPath, 'utf8')); }
    catch (e) { fails.push(`${rel} 파싱 불가(${e.message}) — 조항 확인 불가`); continue; }
    for (const c of LEGAL_CLAUSES) {
      const v = atPath(doc, c.path);
      if (typeof v !== 'string' || !v.trim()) {
        fails.push(`${rel} 의 '${c.path}' 가 없음/빈값 — ${c.why}`);
        continue;
      }
      if (mode === 'needle' && !v.includes(c.needle)) {
        fails.push(`${rel} '${c.path}' 에 '${c.needle}' 조항 소실 — ${c.why}`);
      }
    }
  }
  return fails;
}

export const POLICY_COUNT = POLICY_NOTICES.length + LEGAL_CLAUSES.length;

/**
 * **스캔 대상**(관측 창을 출력에 남긴다 — 실행 규칙 4·5).
 * 개수는 등재분에서 정적으로 나온다. `qa-gate` 의 `policy notice` 행이 이 수를 같이 찍는다.
 */
export const POLICY_SCAN = Object.freeze({
  keys: POLICY_NOTICES.length,
  siteFiles: [...new Set(POLICY_NOTICES.flatMap((n) => n.sites))].length,
  clauses: LEGAL_CLAUSES.length,
  legalFiles: LEGAL_LOCALES.length,
  needleLocales: LEGAL_LOCALES.filter((l) => l.mode === 'needle').length,
});

/* ═══════════════════════════════════════════════════════════════════════
 * ★★★**약속 한 줄마다 「무엇으로 재나」**(2026-08-31 · 지시 `0128` 조건 1).
 *
 * `0126 §2ⓑ` 가 이름 붙였다 — 「약속이 코드보다 앞서 있다」가 **세 번**이었다
 * (`premiumEnabled` · 삭제 · 방 만료). ⇒ ★**같은 형태가 세 번이면 사고가 아니라 일하는 방식이다.**
 * 처방은 **문안을 쓸 때 그 한 줄을 재는 자를 같이 세우는 것**이고, 이 표가 그 첫 실물이다.
 *
 * ⚠️★**이 표가 보는 것 / 안 보는 것**:
 *   · **본다** — ① 등재한 문장이 방침에 **아직 있나**(사라졌으면 등재가 낡았다) ·
 *     ② 잣대로 적은 파일이 **실재하나** · ③ **방침 문장 수**가 등재 수와 맞나(늘면 운다).
 *   · ⛔**안 본다** — 그 잣대가 **정말 그 약속을 재는지**. 파일 이름이 맞다는 것뿐이다.
 *     ⇒ 「자가 있다」는 **자가 있다**는 뜻이지 **약속이 참**이라는 뜻이 아니다.
 *   · ⛔**안 본다** — `vi` 방침(1차 오픈 범위 밖 · 옛 문장 그대로).
 *
 * `instrument: null` = **잴 자가 없다**. `measurable: false` = ★**원리적으로 못 잰다**
 * (의도·평가어라 잴 대상이 없다) ⇒ 그건 **문안 쪽 후보**다(감독 자리 · 우리가 안 고친다).
 * ═══════════════════════════════════════════════════════════════════════ */

/** @type {{id:string, needle:string, claim:string, instrument:string|null, measurable:boolean, note?:string}[]} */
export const PROMISE_INSTRUMENTS = [
  { id: 'collect-minimal', needle: '정보를 최소한으로 수집합니다', claim: '최소한의 정보만 수집한다',
    instrument: null, measurable: false, note: '「최소한」의 기준이 문안에 없다 — 잴 대상이 없다' },
  { id: 'birth-use', needle: '운세·궁합·함께노는 궁합 계산에 사용', claim: '생년월일은 계산에 쓴다',
    instrument: 'engine/fortune.test.js', measurable: true },
  { id: 'nickname-optional', needle: '입력하지 않아도 이용할 수 있습니다', claim: '닉네임 없이도 이용 가능',
    instrument: 'web/policyClaims.test.js', measurable: true, note: '★`0132` 신설(`PC1` — 목 백엔드에 닉네임 없이 join)' },
  { id: 'people-backup', needle: '익명 식별자 기준으로 백업', claim: '저장한 사람은 서버에도 익명 백업',
    instrument: 'web/savedPeople.test.js', measurable: true },
  { id: 'no-account', needle: '로그인을 요구하지 않습니다', claim: '계정·전화번호·실명 미수집 · 로그인 없음',
    instrument: 'web/policyClaims.test.js', measurable: true, note: '★`0132` 신설(`PC2` — 입력 타입 전수)' },
  { id: 'anon-generated', needle: '익명으로 생성·기록됩니다', claim: '나머지는 익명으로 생성된다',
    instrument: 'web/anonId.test.js', measurable: true,
    note: '★`0130` 신설. 그전에는 `web/storageKeys.test.js` 로 적혀 있었는데 **그 파일은 삭제 접두를 본다**'
      + ' — 익명 생성이 아니다(이름만 붙은 것은 **자 없음과 같은 칸** · 지시 `0130` 조건 1ⓓ)' },
  { id: 'ritual-local-only', needle: '서버로 전송되지 않습니다', claim: '리추얼 카드·저널은 기기에만',
    instrument: 'tools/true-for-now.mjs', measurable: true,
    note: '★그 기능이 아직 없어서 참이다(등재 `ritual-journal-no-send`) — 붙는 날 다시 잰다' },
  { id: 'purpose-limited', needle: '목적으로만 이용됩니다', claim: '목적 셋으로만 이용한다',
    instrument: null, measurable: false, note: '「목적」은 의도라 코드에서 잴 대상이 없다' },
  { id: 'no-ad-profiling', needle: '개인 식별 활용은 하지 않습니다', claim: '광고·마케팅 개인식별 활용 0',
    instrument: 'tools/true-for-now.mjs', measurable: true,
    note: '★광고가 아직 없어서 참이다(등재 `third-party-only-ga4`)' },
  { id: 'room-6h', needle: '방 유효기간(6시간)이 지나면 파기', claim: '방은 6시간 뒤 파기된다',
    instrument: 'tools/expiry-clock.test.mjs', measurable: true, note: '★`0126` 신설' },
  { id: 'purge-on-access', needle: '서비스 접속이 있을 때 함께 처리', claim: '파기는 접속이 있을 때 함께 처리된다',
    instrument: 'tools/expiry-clock.test.mjs', measurable: true,
    note: '★`EC5` 가 전역 스윕·접근 경로·CLI 게이트를 든다(`0128`). `tools/true-for-now.mjs` 의'
      + ' `room-purge-on-traffic` 은 **트래픽 축**을 따로 등재한다. ⚠️`cron/` 이 실서버에서 도는지는 **모른다**' },
  /* ── 두 사람 방 카드·상대 정보(K-023-a ① · 2026-10-27 · 0366 §25) ──────────────
   * ⚠️안 본다: 상대 시 · 음력이 있는 판(B1 은 게스트 시 · 음력 0 — PI-0 `L` 판이 사본에서 쟀다) · 실서버 · 서버 쪽 값. */
  { id: 'room-other-calc', needle: '상대가 직접 입력한 정보는 그 방의 계산에 쓰입니다', claim: '두 사람 방에서 상대 입력은 그 방의 계산에 쓰인다',
    instrument: null, measurable: false, note: '「쓰인다」는 목적 진술이라 코드에서 잴 대상이 없다(`purpose-limited` 꼴)' },
  { id: 'room-card-record', needle: '이 기록에 상대의 생년월일이 함께 담기며', claim: '카드 기록에 상대 생년월일이 담긴다(그 밖에 상대 이름은 안 남고, 상대 시는 이 판이 잰 한쪽만 안 남는다)',
    instrument: 'web/v2Room.test.js', measurable: true,
    note: '`B1` 덧 `PR1`(상대 생일 = `lumi:action:couple:` 키 이름에만 · 값·다른 키 0) · `PR3`(상대 이름 0 · 상대 시 **값** 10 이 게스트 기기 저장 어디에도 0 — 0368 PR′ L1 로 키 철자 `hour` 묶임 해소) — localStorage + sessionStorage 전수.'
      + ' ★0368 PR′ L2 **좁힘**(사실에 맞는 쪽 = 좁힘: B1 은 게스트 시 · 음력이 null 이고 음력 입력 화면을 안 거쳐 상시 판을 만들려면 음력 확정 UI 걸음이 새로 든다):'
      + ' **안 잰다** = 호스트 기기에 남는 게스트 시(null) · 양쪽 음력(`PR3` 음력 정규식은 잴 값이 없는 방어용). 시·음력 있는 게스트 판의 근거는 PI-0 `L` 판 한 번뿐(상시 잠금 아님)' },
  { id: 'room-card-delete', needle: "담기며 '내 데이터 삭제'로 지워집니다", claim: '카드 기록은 「내 데이터 삭제」로 지워진다',
    instrument: 'web/deleteData.test.js', measurable: true,
    note: '`DD3` 훅 이름 잠금(`clearActions`) + 0368 PR′ L3 `DD3e`(clearActions 뒤 localStorage `lumi:action:couple:` 키 **실제 0** · 가짜 저장소) —'
      + ' 인메모리 폴백 쪽은 `web/deleteMemoryFallback.test.js` M1(:242 궁합 폴백 키 앉음) · M2(:270 삭제 뒤 폴백 0)가 본다(instrument 는 한 파일이라 note 로 병기).'
      + ' ⚠️안 본다: 진짜 브라우저 localStorage · `clearAllLocal` 이 clearActions 를 실제로 부르는 실렌더(DD3 은 소스 꼴)' },
  { id: 'room-card-no-send', needle: '두 사람 방에서 고른 카드는 서버로 보내지 않고 그 기기에만 남습니다', claim: '두 사람 방 카드는 서버로 안 보낸다',
    instrument: 'web/v2Room.test.js', measurable: true,
    note: '`B1` 덧 `PR2`(카드 장면 손질 뒤 /api/ 호출 = room.php create·join·get 밖 0 · 몸 키 ⊆ ROOM_BODY_KEYS)' },
  /* ── 두 사람 방 「골랐다」 한 비트(K-035 · legal v9 · 커밋 `82b166f` · Kenny 승인 · 판정 `0446`) ──────
   * 잣대 = `tools/room-pair-cols.test.mjs` RP1~RP6(12-S 서버 정적 잠금 · sql + room.php **소스 글자**).
   * ⛔안 본다: PHP 실행 · DB · 실서버(그 파일 머리 그대로) · 「6시간 동안」의 시계(= `room-6h` 자 `tools/expiry-clock.test.mjs` 를 빌린다 —
   *   members 는 rooms 에 `ON DELETE CASCADE` · 이 표식은 그 사슬을 안 문다) · 비트가 서는 **사건**이 「카드를 골랐다」와 같은 뜻인지(`0417` 덧 · 화면 글자 몫).
   * ⚠️`room-card-no-send`(위)의 「고른 카드는 서버로 보내지 않고」는 이제 「카드 **내용**」으로 읽힌다 — 비트는 이 두 줄이 든다. */
  { id: 'room-picked-bit', needle: '카드를 골랐는지 여부(예/아니오)만 방 유효기간(6시간) 동안 서버에 남습니다', claim: '두 사람 방은 「골랐다」 예/아니오 한 비트만 서버에 남긴다',
    instrument: 'tools/room-pair-cols.test.mjs', measurable: true,
    note: '`RP1`(migrate 에 picked 문장 정확히 하나 · `TINYINT(1) NOT NULL DEFAULT 0`) · `RP2`(schema 같은 칸) · `RP4`(쓰기 SQL = `SET picked = 1` 리터럴 하나 · 0→1 한 방향) · `RP5`(파티 방 `not_pair`).'
      + ' ⚠️「6시간 동안」은 이 자가 안 잰다(위 주석)' },
  { id: 'room-picked-no-card-no-time', needle: '어떤 카드를 골랐는지는 남지 않으며, 고른 시각도 따로 저장하지 않습니다', claim: '어떤 카드인지 · 고른 시각은 서버에 안 남는다',
    instrument: 'tools/room-pair-cols.test.mjs', measurable: true,
    note: '시각 = `RP1`(members ALTER 에 시각성 칸 · ON UPDATE · `picked_at` 0) · `RP2`(members 시각 칸 = created_at 하나 · ON UPDATE 0).'
      + ' 카드 = `RP4`(picked 를 바인딩으로 안 쓴다 · 쓰기 SQL 이 picked 하나뿐). 클라 몸 `{roomId, memberId}` 정확히는 `web/v2RoomPick.test.js` `CL2`(instrument 는 한 파일이라 note 로 병기).'
      + ' ⚠️안 본다: 접근 로그 · `created_at` 이 합류 시각이라 「고른 시각」과 갈린다는 것(RP2 는 칸 수만 센다)' },
  /* ── 공유 링크(`0332 §3 A1` · 2026-10-01) ──────────────────────────────
   * ⚠️★이 다섯 줄의 잣대는 **시험이 아니라 약속을 지키는 코드 자체**(`api/share.php`)다 — 공유 링크를
   *   실행해서 재는 시험이 없다(`api/` 잠김 · 실서버 행 수는 `true-for-now` `share-ttl-lazy` 가 「모른다」로 든다).
   *   그래서 표식이 「언급」이 아니라 **값·모양까지** 박는다 — 값이 바뀌면 운다(뮤테이션 `TTL 7 → 30` 이 운다).
   *   ⛔안 본다: 그 코드가 **실서버에서 실행되는지** · 이미 만든 행의 `expires_at`. */
  { id: 'share-fields', needle: '두 사람의 표시 이름·점수·등급이', claim: '공유 링크는 표시 이름 둘·점수·등급만 서버에 남긴다',
    instrument: 'api/share.php', measurable: true,
    note: '`api/share.php:271` INSERT 열 목록(`name_a, name_b, score, tier` + 내부 `id·code·expires_at`)' },
  { id: 'share-7d', needle: '서버에 7일 동안 보관된 뒤 파기됩니다', claim: '공유 링크 기록은 7일 뒤 파기된다',
    instrument: 'api/share.php', measurable: true,
    note: '`api/share.php:61` `SHARE_TTL_DAYS = 7` → `:273` `DATE_ADD(NOW(), INTERVAL ? DAY)` · 조회는 `:298` `expires_at > NOW()`' },
  { id: 'share-purge-lazy', needle: '함께 처리되므로 조금 늦어질 수 있습니다', claim: '공유 링크 파기는 접속이 있을 때 함께(늦을 수 있다)',
    instrument: 'api/share.php', measurable: true,
    note: '`api/share.php:262-263` create 때마다 `DELETE … expires_at < NOW()` (+ `cron/cleanup.php:50` 백업 · 실서버 미가동).'
      + ' ⚠️**방아쇠는 「공유 생성」뿐**이다 — 방의 `cleanup_expired_rooms` 처럼 아무 접근이나 쓸어 가지 않는다.'
      + ' 만료 행은 `:298` 에서 즉시 안 보인다. 실서버 잔존량은 `true-for-now` `share-ttl-lazy`' },
  { id: 'share-no-birth', needle: '이 기록에는 생년월일이 담기지 않으며', claim: '공유 링크 기록에 생년월일 없음',
    instrument: 'api/share.php', measurable: true,
    note: '`api/share.php:271` INSERT 열에 birth 없음 · 입력은 `:234-237` 화이트리스트 4키만(`:13` 은 주석 계약)' },
  { id: 'share-not-user-deleted', needle: "'내 데이터 삭제'로는 지워지지 않습니다", claim: '「내 데이터 삭제」는 공유 링크를 안 지운다',
    instrument: 'api/share.php', measurable: true,
    note: '`api/share.php:82-91` switch 가 `create`·`get` 둘뿐(삭제 action 없음) · 클라 `web/app.js:7272` `clearAllLocal()` 은'
      + ' `share` 를 부르지 않는다(이 표식은 서버 쪽만 본다)' },
  /* ── 궁합 상대의 부르는 이름·태어난 시(K-013 Q1 · 2026-10-07 · 1번 (7)) ──────────
   * ⚠️안 본다: vi([VI-TODO]) · 「화면 표시에만」(부르는 이름이 계산에 안 들어간다)은 표식이 없다 — 이름은 시드에 안 들어가는
   *   계약(불변 #3)이 따로 든다. 「계산에만」은 쓰는 자리 둘(`judgePair` · `judgeToday` · `web/partnerHour.js` 머리)까지. */
  { id: 'partner-device-only', needle: '같은 상대를 다시 넣을 때 채워 주기 위해 이 기기에만 저장되며', claim: '상대 부르는 이름·시는 다시 채우기용으로 기기에만',
    instrument: 'web/v2CoupleHourRefill.test.js', measurable: true, note: '다시 채우기(`partnerHourOf`·`callNameOf`) 실렌더' },
  { id: 'partner-no-send', needle: '서버로 보내지 않습니다', claim: '상대 부르는 이름·시는 서버로 안 보낸다',
    instrument: 'web/v2CoupleHour.test.js', measurable: true, note: "H0 모듈 네트워크 0 + 실렌더 `page.on('request')`" },
  { id: 'partner-hour-use', needle: '태어난 시는 궁합과 그 상대의 오늘 보기 계산에만', claim: '상대 시는 궁합·상대의 오늘 계산에만',
    instrument: 'web/v2CoupleHour.test.js', measurable: true,
    note: '★`0340 §3 L2` 이동 — 옛 자 `v2PartnerDoor.test.js` PA 는 「만」을 못 쟀다(qa M1 시드 누수 = PA 통과). H4 = 궁합 걸음의 시드 자리 · H9 = 시를 수입하는 web/ 비시험 파일 허용 목록(**파일 단위** · 새 파일 소비처 = 빨강). 안 보는 것: 허용된 `web/app.js` 안에 새로 생기는 시 읽기(H9 도 H1~H4 도 못 본다 · 0342 §3 L2′) · `v2-couple-steps.js` 안의 궁합 걸음 밖 흐름 · web/ 밖' },
  { id: 'partner-delete-together', needle: "두 값 모두 '내 데이터 삭제'로 함께 지워집니다", claim: '삭제가 상대 이름·시도 지운다',
    instrument: 'web/deleteData.test.js', measurable: true, note: 'DD3 훅 목록(`clearPartnerHours`·`clearCallNames`)' },
  /* ── 성별(선택)(K-031 · 2026-11-03 · 커밋 `9180df3` · Kenny 승인 §62-1) ──────────
   * ★등재 시 확인(2026-11-08): `gender` 를 서버로 보내지 않는다는 것을 **실행해서 재는 시험이 없다**
   *   (`web/gender-removed.test.js` 는 「묻는 자리」·저장 함수 잠금이지 네트워크가 아니고, `api/share.php` 의 gender 언급은 주석 계약뿐).
   *   ⇒ `instrument: null`. 아래 `measurable: false` 는 「원리적으로 못 잰다」가 아니라 **「지금 잴 자가 없다」**의 칸이다 —
   *   ★잴 수는 있다(`partner-no-send` 꼴로 실렌더 `page.on('request')` 에 gender 값 0). 자를 세우면 `instrument` 로 올려라.
   *   ⛔안 본다: 설정에서 고른 성별이 실제로 기기 밖으로 나가는지 · 「이 기기에만 저장」(저장 위치). */
  { id: 'gender-device-only', needle: '성별(선택) — 이 기기에만 저장되며 서버로 보내지 않습니다', claim: '성별(선택)은 이 기기에만 저장하고 서버로 안 보낸다',
    instrument: null, measurable: false, note: '잴 자 없음(위 주석) — 네트워크 실렌더 시험이 생기면 올린다' },
  { id: 'delete-local', needle: "'내 데이터 삭제' 기능으로 이용자가 직접 삭제", claim: '기기 데이터는 직접 삭제할 수 있다',
    instrument: 'web/deleteData.test.js', measurable: true },
  { id: 'delete-server-now', needle: '저장한 사람 정보는 서버에도 지워 달라고 요청합니다', claim: '저장한 사람은 서버에도 삭제를 요청한다',
    instrument: 'web/deleteSync.test.js', measurable: true, note: '★`0128` 신설 — 전에는 「보냈다」였다' },
  { id: 'no-transfer', needle: '저장한 사람과 기록을 되살릴 수 없습니다', claim: 'without a transfer, a new phone or an emptied storage starts empty',
    instrument: 'web/policyClaims.test.js', measurable: true,
    note: '★`0132` 신설(`PC3`) — ⚠️**클라 쪽까지**다(저장소를 비우면 목록 0 · 새 익명 id · 주인을 실어 보낸다).'
      + ' 「서버가 새 주인에게 옛 데이터를 안 준다」는 `api/` 잠김이라 **안 든다**' },
  { id: 'result-may-differ', needle: '이전과 달라질 수 있습니다', claim: '새 익명 id 라 결과가 달라질 수 있다',
    instrument: 'web/policyClaims.test.js', measurable: true,
    note: '★`0132` 신설(`PC4`) — ⚠️**시드가 갈린다**까지다. 「사용자가 체감할 만큼 다르다」는 별개 축' },
  { id: 'no-sale', needle: '외부에 판매하거나 제공하지 않습니다', claim: '외부 판매·제공 0',
    instrument: 'web/noThirdParty.test.js', measurable: true },
  { id: 'processors', needle: '아래 업체에 처리를 위탁합니다', claim: '위탁은 Google·Cafe24·Vercel 뿐',
    instrument: 'web/noThirdParty.test.js', measurable: true },
  { id: 'right-access', needle: '열람하고 삭제할 수 있습니다', claim: '언제든 열람·삭제할 수 있다',
    instrument: 'web/deleteData.test.js', measurable: true },
  { id: 'delete-both', needle: "'저장한 사람' 정보는 서버에 지워 달라고 요청합니다", claim: '기기에서 지우고 서버에는 삭제를 요청한다',
    instrument: 'web/deleteSync.test.js', measurable: true },
  { id: 'room-purge-again', needle: '방 유효기간이 지나면 파기됩니다', claim: '방 데이터는 유효기간 후 파기(§5 재진술)',
    instrument: 'tools/expiry-clock.test.mjs', measurable: true },
  { id: 'age-13', needle: '만 15세 이상', claim: '만 15세 이상',
    instrument: 'web/ageGate.test.js', measurable: true },
  { id: 'age-16-vn', needle: '만 16세 이상', claim: '베트남은 만 16세 이상',
    instrument: 'web/ageGate.test.js', measurable: true,
    note: '★`0130` 신설(`AG-VN1`~`4`) — 그전에는 **이름만 붙어 있었다**(그 파일이 16 을 안 봤다)' },
  // The approved privacy text of 12/25 (Kenny decision 1, commits 4f82f394 and e3c9b103).
  { id: 'delete-retry', needle: '그 안내에서 다시 시도할 수 있습니다', claim: 'a failed server delete is shown and can be retried',
    instrument: 'web/deleteSync.test.js', measurable: true },
  { id: 'people-1-year', needle: '마지막으로 저장하거나 수정한 날부터 1년이 지나면', claim: 'saved people leave the server 1 year after the last save or edit',
    instrument: 'tools/server-data-removal.test.mjs', measurable: true },
  { id: 'invite-30-days', needle: '답이 없는 초대 링크는 30일 뒤에 만료하고 지웁니다', claim: 'unanswered invite links expire and are removed after 30 days',
    instrument: 'tools/server-data-removal.test.mjs', measurable: true,
    note: 'T5 reads the PHP text only (no database); the cap of 30 open invites is checked there too, the policy text does not state it' },
  { id: 'ip-2-hours', needle: '이 기록은 두 시간이 지나면 지우는 대상이 되며', claim: 'request-limit rows (IP and count) are removed after 2 hours',
    instrument: 'tools/server-data-removal.test.mjs', measurable: true },
  { id: 'tab-record', needle: "탭을 닫거나 '내 데이터 삭제'를 누르면 지워집니다", claim: 'the tab record of a result goes with delete-my-data',
    instrument: 'web/deleteData.test.js', measurable: true,
    note: 'measures the delete button only; closing the tab is the browser\'s own sessionStorage rule' },
  { id: 'play-key-hashed', needle: '서버에는 이 값을 알아볼 수 없게 바꾼 형태', claim: 'the server keeps the room play key only as a hash',
    instrument: 'tools/play-php.test.mjs', measurable: true },
  { id: 'invited-birth-saved', needle: '그 생년월일도 초대한 이용자의 저장한 사람 정보로 서비스 서버에 저장되고 초대한 이용자에게 보입니다',
    claim: 'a birth date typed by an invited person is saved under the inviter and shown to the inviter',
    instrument: 'tools/mock-save-share-parity.test.mjs', measurable: true,
    note: 'measures the mock that follows api/save.php (invite, upgrade, list), not the live server' },
  { id: 'ga-visitor-region', needle: 'Google Analytics는 임의의 방문자 번호를 만들고, 접속 주소로 대략적인 지역을 추정합니다',
    claim: 'Google Analytics makes a random visitor number and guesses a rough region from the address',
    instrument: null, measurable: false, note: 'happens inside Google Analytics; no test here can see it' },
  { id: 'ga-usage-events', needle: '어떤 화면과 기능을 이용했는지(예: 저장한 사람 수 구간 등)를 Google Analytics로 보냅니다',
    claim: 'which screens and features were used (for example a saved-person count bucket) is sent to Google Analytics',
    instrument: 'web/analytics.test.js', measurable: true, note: 'measures the count bucket only, not the list of events' },
  { id: 'error-report-fields', needle: '오류 내용, 오류가 난 파일 이름과 줄 번호, 보고 있던 화면의 이름도 Google Analytics로 보냅니다',
    claim: 'an error report sends the message, file name, line number and screen name to Google Analytics',
    instrument: 'web/errorReport.test.js', measurable: true, note: 'measured in node, not against Google Analytics' },
  { id: 'error-report-scrubbed', needle: '오류 내용은 숫자와 한글을 지우고 보냅니다',
    claim: 'digits and Hangul are removed from the error message before it is sent',
    instrument: 'web/errorReport.test.js', measurable: true },
  { id: 'no-exact-location', needle: '정확한 위치는 수집하지 않습니다', claim: 'the exact location is not collected',
    instrument: 'web/policyClaims.test.js', measurable: true, note: 'web source text only, not the Android shell' },
  { id: 'move-locked', needle: '기록을 휴대폰에서 먼저 잠근 뒤 서비스 서버에 잠시 보관합니다',
    claim: 'the records are locked on the phone before they are sent',
    instrument: 'web/moveData.test.js', measurable: true, note: 'measured against the mock that follows api/move.php' },
  { id: 'move-code-not-sent', needle: '옮기기 번호는 서버로 보내지 않습니다',
    claim: 'the transfer code is not sent to the server',
    instrument: 'web/moveData.test.js', measurable: true, note: 'measured against the mock that follows api/move.php' },
  { id: 'move-once', needle: '새 휴대폰에서 한 번 받으면 바로 지워집니다',
    claim: 'a transferred record can be taken once',
    instrument: 'web/moveData.test.js', measurable: true, note: 'measured against the mock that follows api/move.php' },
  { id: 'move-10-min', needle: '받지 않은 기록은 10분이 지나면 받을 수 없으며',
    claim: 'an untaken record stops working after 10 minutes and goes with a later code',
    instrument: 'web/moveData.test.js', measurable: true, note: 'measured against the mock that follows api/move.php' },
  { id: 'move-used-30-days', needle: '번호를 사용했다는 표시만 30일 동안 남으며',
    claim: 'only the used mark stays, for 30 days',
    instrument: 'web/moveData.test.js', measurable: true, note: 'measured against the mock that follows api/move.php' },
  { id: 'move-from-settings', needle: "설정 화면의 '휴대폰 바꾸기'로 기록을 옮길 수 있습니다",
    claim: 'the transfer starts from settings',
    instrument: 'web/movePhone.test.js', measurable: true, note: 'measured against the mock that follows api/move.php' },
  { id: 'move-old-delete', needle: '서버의 저장한 사람 정보는 지우지 않습니다',
    claim: 'delete-my-data on the old phone after a move keeps the people on the server',
    instrument: 'web/movePhone.test.js', measurable: true, note: 'measured against the mock that follows api/move.php' },
  { id: 'room-record-kept', needle: '친한 친구 모드 선택이 이 휴대폰의 앱에 저장됩니다',
    claim: 'the app keeps the room record on the phone', instrument: null, measurable: false,
    note: 'Android app only (Rooms.java, branch wip/android-shell); seen on the emulator on 12/27, no test in this branch can see it' },
  { id: 'room-record-6-hours', needle: '그 뒤 앱을 처음 열 때 지워집니다',
    claim: 'the room record is not used after 6 hours and goes at the next start', instrument: null, measurable: false,
    note: 'Android app only (Rooms.java, branch wip/android-shell); seen on the emulator on 12/27, no test in this branch can see it' },
  { id: 'room-record-delete', needle: "'내 데이터 삭제'를 누르면 바로 지워집니다",
    claim: 'delete-my-data removes the room record at once', instrument: null, measurable: false,
    note: 'Android app only (Rooms.java, branch wip/android-shell); seen on the emulator on 12/27, no test in this branch can see it' },
  { id: 'push-token-saved', needle: '알림을 보내는 데 쓰는 임의의 값(알림 주소)이 서비스 서버에 저장됩니다',
    claim: 'the push token goes to the server after a room is made or an invite link is sent',
    instrument: 'web/push.test.js', measurable: true, note: 'measured against the mock that follows api/push.php; the phone permission is not seen' },
  { id: 'push-install-number', needle: '이 앱 설치를 구분하는 임의의 번호가 만들어집니다',
    claim: 'Firebase makes a random number for this app installation', instrument: null, measurable: false,
    note: 'inside the Firebase library of the Android app (branch wip/android-shell); no test in this branch can see it' },
  { id: 'push-to-google', needle: '이름과 생년월일은 보내지 않습니다',
    claim: 'Google gets the token, the sentence kind and a hashed tag, no name and no birthday',
    instrument: 'api/push.php', measurable: true, note: 'the message is read as code text, not on the wire' },
  { id: 'push-tap-hours', needle: '방은 6시간, 초대는 30일까지만 쓰입니다',
    claim: 'the page a tap opens stays on the phone, for 6 hours (room) or 30 days (invite)',
    instrument: 'web/push.test.js', measurable: true, note: 'only the hours the page hands over; the Android side (Push.java, branch wip/android-shell) is not seen' },
  { id: 'push-tap-erased', needle: "새 기록을 저장할 때나 '내 데이터 삭제'를 누를 때 지워집니다",
    claim: 'the kept page address goes at the next save or with delete-my-data', instrument: null, measurable: false,
    note: 'Android app only (Push.java, branch wip/android-shell); no test in this branch can see it' },
  { id: 'push-room-token-gone', needle: '방 유효기간(6시간)이 지나면 방 데이터와 함께 파기됩니다',
    claim: 'the room token is a column of the member row, which goes with the room',
    instrument: 'sql/schema.sql', measurable: true, note: 'schema text only; the sweep itself is room-6h and purge-on-access' },
  { id: 'push-invite-token-gone', needle: '상대가 생년월일을 입력하거나, 이용자가 그 사람을 지우거나, 초대한 지 30일이 지나면 파기됩니다',
    claim: 'the invite token goes when the birthday is entered, the person is removed, or after 30 days',
    instrument: 'tools/server-data-removal.test.mjs', measurable: true, note: 'the 30-day sweep only, as source text; birthday and removal are in api/push.php and api/save.php without a test here' },
  { id: 'contact', needle: '문의는 아래로 연락해 주세요', claim: '문의 연락처를 준다',
    instrument: null, measurable: false, note: 'contact details are in the text since 12/25; whether mail is answered cannot be measured here' },
];

/**
 * ★★**그 자가 이 주장을 **언급하나**** — 잣대의 잣대(2026-08-31 · 지시 `0130` 조건 1).
 *
 * `0129` 가 「자 있는 것 16」이라 했는데, 그중 **베트남 16세**의 자는 **16 을 한 번도 안 봤다**.
 * > ★★★**「자가 있다」는 「그 약속을 재고 있다」가 아니다.**
 * ⇒ 주장마다 **표식**을 정하고, 잣대 파일 텍스트에 그 표식이 나오는지 본다.
 *
 * ⚠️★**이 자의 문턱은 「언급」이다** — 표식이 나온다고 **옳게 잰다**는 뜻이 아니다.
 *   ⛔안 본다: 그 단언이 참인지 · 실행되는지 · 표식이 **주석에만** 있는지(주석도 언급으로 센다).
 *   ★표식이 **없는** 주장은 `undecidable` 로 센다 — ★**「못 가른다」를 「잰다」에 넣지 않는다**(조건 1ⓑ).
 */
export const PROMISE_PROBES = Object.freeze({
  'birth-use': /birth/,
  'ga-usage-events': /bucketSavedCount/,
  'error-report-fields': /sent\.route/,
  'error-report-scrubbed': /sanitize/,
  'anon-generated': /getAnonId/,
  'nickname-optional': /nickname/,
  'no-account': /password|tel|email/,
  'no-transfer': /ownerId|getAnonId/,
  'result-may-differ': /pairSeed/,
  'people-backup': /ownerId|action=create/,
  'ritual-local-only': /ritual-journal-no-send/,
  'no-ad-profiling': /third-party-only-ga4/,
  'room-6h': /expires_at/,
  'purge-on-access': /cleanup_expired_rooms/,
  // 공유 링크(`0332 §3 A1`) — 잣대가 코드 자체라 **값·모양**을 박는다(언급이 아니다).
  'share-fields': /INSERT INTO lumi_shares \(id, code, name_a, name_b, score, tier, expires_at\)/,
  'share-7d': /const SHARE_TTL_DAYS = 7;/,
  'share-purge-lazy': /rate_limit\('share_create', 20, 3600\);[\s\S]*?\n    q\('DELETE FROM lumi_shares WHERE expires_at < NOW\(\)'\);/,
  'share-no-birth': /INSERT INTO lumi_shares \(id, code, name_a, name_b, score, tier, expires_at\)/,
  'share-not-user-deleted': /switch \(\$action\) \{\s*case 'create':\s*share_create\(\);\s*break;\s*case 'get':\s*share_get\(\);\s*break;\s*default:/,
  'partner-device-only': /partnerHourOf/,
  'partner-no-send': /page\.on\('request'/,
  'partner-hour-use': /PARTNER_HOUR_CONSUMERS/,
  'partner-delete-together': /clearPartnerHours[\s\S]*clearCallNames|clearCallNames[\s\S]*clearPartnerHours/,
  'room-card-record': /PR1 \$\{dn\} 기기 상대 생일이 lumi:action:couple: 키 이름 밖/,
  'room-card-delete': /DD3e ★clearActions 뒤 localStorage/,
  'room-card-no-send': /PR2 \$\{dn\} 기기 손질 뒤 방 셋 밖 호출/,
  // K-035 비트(`0446`) — 자가 sql·room.php 소스 글자 잠금이라 **그 잠금 상수·단언 문장**을 박는다(언급보다 좁다).
  'room-picked-bit': /const PICK_COL_LINE = 'ALTER TABLE members ADD COLUMN IF NOT EXISTS picked TINYINT\(1\) NOT NULL DEFAULT 0';[\s\S]*SET picked = 1 리터럴 문장이 정확히 하나가 아니다/,
  'room-picked-no-card-no-time': /'picked_at 이 어딘가에 있다'[\s\S]*picked 를 바인딩으로 쓴다\(값을 요청이 정한다\)/,
  'delete-local': /clearAllLocal/,
  'delete-retry': /retryDeleteSync\(sync\.failed\)/,
  'people-1-year': /WHERE updated_at < NOW\(\) - INTERVAL 1 YEAR/,
  'ip-2-hours': /2 HOUR/,
  'push-token-saved': /assert\.equal\(room\.pushTokens\.get\(room\.hostId\), TOKEN\)[\s\S]*assert\.equal\(await pushForPerson\(OWNER, PERSON\), true\)/,
  'push-to-google': /'token' => \$token,\n\s*'data' => \['about' => \$tag\],[^\n]*\n\s*'android' => \[\n\s*'priority' => 'HIGH', 'ttl' => \$seconds \. 's',\n\s*'notification' => \['channel_id' => 'friend', 'tag' => \$tag, 'body_loc_key' => 'push_' \. \$sentence\],\n\s*\],\n\s*\]\];/,
  'push-tap-hours': /hours: 6 \}[\s\S]*hours: 720 \}/,
  'push-room-token-gone': /CREATE TABLE IF NOT EXISTS members \([^;]*?\n  push_token  VARCHAR\(512\) NULL,[\s\S]*?FOREIGN KEY \(room_id\) REFERENCES rooms \(id\) ON DELETE CASCADE/,
  'push-invite-token-gone': /push_token = NULL\\s\+WHERE upgrade_token IS NOT NULL AND invited_at < NOW\\\(\\\) - INTERVAL 30 DAY/,
  'invite-30-days':/WHERE upgrade_token IS NOT NULL AND invited_at < NOW\\\(\\\) - INTERVAL 30 DAY/,
  'tab-record': /sessionStorage/,
  'invited-birth-saved': /save\('upgrade'[\s\S]*people\[0\]\.birth, '1992-03-04'/,
  'play-key-hashed': /hash\\\('sha256', \\\$key\\\)/,
  'no-exact-location': /geolocation/,
  'move-locked': /the server gets neither the code nor a readable record/,
  'move-code-not-sent': /the server gets neither the code nor a readable record/,
  'move-once': /a code works once/,
  'move-10-min': /after 10 minutes the code is gone, and a new code removes the one before/,
  'move-used-30-days': /the old phone learns that its code was used, for 30 days/,
  'move-from-settings': /old phone to new phone, from settings to home/,
  'move-old-delete': /people leave the server before a move, not after it/,
  'delete-server-now': /action=delete|ownerId/,
  'no-sale': /origin|출처|제3자/,
  'processors': /GA4|gtag|googletagmanager|analytics/i,
  'right-access': /삭제/,
  'delete-both': /ownerId/,
  'room-purge-again': /expires_at/,
  'age-13': /\b15\b/,
  'age-16-vn': /\b16\b/,
});

/**
 * ★**방침 문장 수**를 기계로 센다 — 손 숫자를 안 믿는다.
 * ⚠️`0127` 보고가 「방침 12줄」이라고 적었는데 그건 **내가 손으로 묶은 주장 수**였다.
 *   기계로 세면 **문장 24개**다. ⇒ 표의 분모는 **기계가 세는 쪽**으로 고정한다.
 * @param {object} legal 파싱된 legal.json
 * @returns {number}
 */
export function countPolicySentences(legal) {
  const secs = (legal && legal.privacy && legal.privacy.sections) || [];
  return secs.reduce((a, s) => a + String(s.body || '').split(/(?<=[다요]\.)\s+/).filter((x) => x.trim()).length, 0);
}

/** 등재가 방침을 따라잡고 있는지의 기준선. ★방침이 늘면 이 수를 **같이** 올려야 한다. */
export const PROMISE_SENTENCE_BASELINE = 65;
// 59 to 65 (2026-12-30, K-043, Kenny opened the legal file once): app push messages. Registered: the seven push-* rows.
// 58 to 59 (2026-12-29, commit 276ceab1): unanswered invite links expire after 30 days. Registered: invite-30-days.
// 55 to 58 (2026-12-28, Kenny approved the three privacy sentences): usage events and error reports. Registered: ga-usage-events, error-report-fields, error-report-scrubbed.
// 52 to 55 (2026-12-27, Kenny approved sentence 13): the room record on the phone. Registered: the three room-record-* rows.
// 43 to 52 (2026-12-26, Kenny turned the transfer on): the approved transfer text. Registered: the seven move-* rows.
// 41 to 43 (2026-12-26, Kenny's answer 3): the Google Analytics text. Registered: ga-visitor-region, no-exact-location.
// 40 to 41 (2026-12-25, Kenny item 11): the birth date an invited person types. Registered: invited-birth-saved.
// 30 to 40 (2026-12-25, Kenny decision 1 and the balloon sentence; counted by countPolicySentences): request limit, tab record,
//   room play key, delete request and retry, the 1-year rule. Registered: delete-retry, people-1-year, ip-2-hours, tab-record, play-key-hashed.
// ★28 → 30(K-035 · legal v9 · 2026-11-23 · 커밋 `82b166f` · 판정 `0446`) — §4 두 사람 방 「골랐다」 비트 두 문장이 **+2**(기계가 센 수). 등재 `room-picked-bit` · `room-picked-no-card-no-time`(잰다 · `tools/room-pair-cols.test.mjs`).
// ★27 → 28(K-031 · 2026-11-03 · 커밋 `9180df3`) — §1 (8) 성별(선택) 한 문장이 **+1**(기계가 센 수). 등재 `gender-device-only`(잴 자 없음).
// ★24 → 27(K-023-a ① · 2026-10-27 · 0366 §25) — 두 사람 방 세 문장이 **+3**(기계가 센 수): §1 (7) 둘(상대 입력은 방 계산에 · 카드 기록에 상대 생일) + §4 한 문장(카드는 서버로 안 보낸다). 합쳐진 덩어리 없음.
// ★23 → 24(K-013 Q1 · 2026-10-07) — 1번 (7) 두 문장이 **+1**: 앞 문장이 (6) 끝 「…등).」 뒤에 붙어 한 덩어리(위 22→23 과 같은 까닭).
// ★22 → 23(`0332 §3 A1` · 2026-10-01) — §4 에 공유 링크 두 문장이 들어왔는데 **+1** 로 센다:
//   분할 정규식 `(?<=[다요]\.)` 이 「…있습니다).」의 `)` 뒤에서 안 자른다 → 두 문장이 한 덩어리.
//   등재는 그 덩어리를 약속 **다섯**(`share-*`)으로 나눴다 — 기준선은 「문장 수」지 「약속 수」가 아니다.

/**
 * 약속↔잣대 표를 검사한다.
 * @param {string} root 리포 루트
 * @returns {{fails:string[], total:number, withInstrument:number, unmeasurable:number, sentences:number}}
 */
export function checkPromiseInstruments(root) {
  const fails = [];
  let legal = null;
  try { legal = JSON.parse(readFileSync(join(root, 'content/ko/legal.json'), 'utf8')); } catch {
    return { fails: ['content/ko/legal.json 을 못 읽었다 — 이 표의 좌표가 깨졌다'], total: 0, withInstrument: 0, unmeasurable: 0, sentences: 0 };
  }
  const body = JSON.stringify(legal.privacy || {});
  for (const p of PROMISE_INSTRUMENTS) {
    // ① 등재한 문장이 방침에 아직 있나(사라졌으면 등재가 낡았다).
    if (!body.includes(p.needle)) {
      fails.push(`[${p.id}] 등재한 문장이 방침에 없다 — 「${p.needle}」. 문안이 바뀌었으면 이 줄도 고쳐라`);
      continue;
    }
    // ② 잣대로 적은 파일이 실재하나(이름만 적고 없는 파일이면 조용한 통과가 된다).
    if (p.instrument && !existsSync(join(root, p.instrument))) {
      fails.push(`[${p.id}] 잣대 파일이 없다 — ${p.instrument}`);
    }
    if (p.instrument && p.measurable === false) {
      fails.push(`[${p.id}] 「원리적으로 못 잰다」인데 잣대가 붙어 있다 — 둘 중 하나가 틀렸다`);
    }
  }
  // ③ 방침이 늘었는데 등재가 안 늘면 운다(조건 1ⓔ).
  const sentences = countPolicySentences(legal);
  if (sentences !== PROMISE_SENTENCE_BASELINE) {
    fails.push(`방침 문장이 ${PROMISE_SENTENCE_BASELINE} → ${sentences} 로 바뀌었다 —`
      + ' **약속이 늘었으면 재는 자도 같이** 등재해라(`PROMISE_INSTRUMENTS` + `PROMISE_SENTENCE_BASELINE`)');
  }
  /* ④ ★**「자가 있다」를 「그 자가 이 주장을 언급한다」로 좁힌다**(조건 1ⓑ) — 세 칸으로 센다. */
  let measures = 0; let nameOnly = 0; let undecidable = 0;
  const nameOnlyIds = []; const undecidableIds = [];
  for (const p of PROMISE_INSTRUMENTS) {
    if (!p.instrument || p.measurable === false) continue;
    const probe = PROMISE_PROBES[p.id];
    if (!probe) {
      /* 표식을 못 정했다 — 「잰다」에 안 넣는다. ★그리고 **조용히 넘어가지도 않는다**:
         뮤테이션이 가르쳐 줬다 — 표식을 지우면 `잰다` 가 조용히 하나 줄었다.
         ★**수가 소리 없이 새는 자리**가 바로 이 회차가 고치는 형태다. */
      undecidable += 1;
      undecidableIds.push(`${p.id}→${p.instrument}`);
      continue;
    }
    let src = '';
    try { src = readFileSync(join(root, p.instrument), 'utf8'); } catch { src = ''; }
    if (probe.test(src)) measures += 1;
    else { nameOnly += 1; nameOnlyIds.push(`${p.id}→${p.instrument}`); }
  }
  if (nameOnly) {
    fails.push(`★**이름만 붙은 자 ${nameOnly}개** — ${nameOnlyIds.join(' · ')}.`
      + ' 그 파일이 이 주장의 표식을 **한 번도 안 본다**. 자를 세우거나 `instrument: null` 로 내려라'
      + '(★「이름만 붙었다」는 「자 없음」과 같은 칸이다 · 지시 `0130` 조건 1ⓓ)');
  }
  if (undecidable) {
    fails.push(`★**표식이 없는 자 ${undecidable}개** — ${undecidableIds.join(' · ')}.`
      + ' 잣대를 적었으면 **그 자가 이 주장을 본다는 표식**도 적어라(`PROMISE_PROBES`).'
      + ' 안 적으면 `잰다` 가 **소리 없이 하나 줄어든다**');
  }
  return {
    fails,
    total: PROMISE_INSTRUMENTS.length,
    withInstrument: PROMISE_INSTRUMENTS.filter((p) => p.instrument).length,
    unmeasurable: PROMISE_INSTRUMENTS.filter((p) => p.measurable === false).length,
    measures,
    nameOnly,
    undecidable,
    sentences,
  };
}
