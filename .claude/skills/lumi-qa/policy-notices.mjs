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
    sites: ['web/join.js', 'web/screens/join-form.js', 'web/screens/room-waiting.js'],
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
    needle: '새 기기로 이전되지 않습니다',
    why: '§D P0 A2 — 기기 변경·저장소 초기화 시 미이전 고지(§4 보관·파기 절)',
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
      if (!new RegExp(`t\\(\\s*['"\`]${n.key.replace(/\./g, '\\.')}['"\`]`).test(src)) {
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
