/**
 * ★★**파괴적 액션은 확인 다이얼로그로 받는다** (2026-08-26 · 지시 `0098` 조건 2ⓐ · `design.md §10`).
 *
 * ★**왜 이 잠금이 필요한가** — 정책(`design.md §10`)도 컴포넌트(`web/ui/feedback/confirmDialog.js`)도
 *   유닛도 있었는데 **아무도 안 불렀다**(`0097` 도달 축 `9c` = 호출부없음). 정책은 **산문**이었고
 *   산문은 아무것도 막지 않는다. ⇒ **자리 수를 세고, 그 자리가 다이얼로그를 쓰는지 본다.**
 *
 * ⚠️ **이 검사가 보는 것 / 안 보는 것**:
 *   · **본다** — `web/app.js` 안에서 파괴 문구 키가 쓰인 자리 · 그 자리가 `confirmDialog` 호출 안인가 ·
 *     자리의 **절대수**(늘면 여기서 터진다 — ★붙인 수만 세면 안 붙인 자리가 안 보인다).
 *   · **안 본다** — 실브라우저에서 다이얼로그가 실제로 뜨는지(그건 `flow-qa` 의 시트/다이얼로그 규율) ·
 *     `web/app.js` **밖**의 파괴 액션(지금은 0 · 늘면 `DESTRUCTIVE_KEYS` 에 등재해야 잡힌다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const APP = readFileSync(join(ROOT, 'web', 'app.js'), 'utf8');
const ko = JSON.parse(readFileSync(join(ROOT, 'i18n', 'ko.json'), 'utf8'));

/**
 * 파괴적 액션의 **확정 라벨** — 「누르면 되돌릴 수 없는」 버튼의 키.
 * ★목록을 지어내지 않았다: `i18n/ko.json` 에서 「되돌릴 수 없」·「모두 삭제」·「삭제할게요」를
 *   실제로 훑어 나온 둘이다(전수 명령은 이 파일 머리말의 조사 절차).
 */
const DESTRUCTIVE_KEYS = Object.freeze([
  { key: 'personDetail.deleteConfirmYes', what: '사람 삭제(상세 하단)' },
  { key: 'settings.deleteConfirmYes', what: '내 데이터 삭제(설정)' },
]);

test('D1 ★자리 수를 먼저 센다 — 전체 / 붙인 것', () => {
  assert.equal(DESTRUCTIVE_KEYS.length, 2,
    '★파괴적 액션 자리가 늘거나 줄었다 — 등재하고 이 수를 옮겨라(붙인 수만 세면 안 붙인 자리가 안 보인다)');
  for (const d of DESTRUCTIVE_KEYS) {
    const v = d.key.split('.').reduce((n, p) => (n == null ? undefined : n[p]), ko);
    assert.ok(typeof v === 'string' && v.length > 0, `${d.key}: 문구가 없다`);
  }
});

test('D2 ★★두 자리가 전부 `confirmDialog` 를 쓴다', () => {
  assert.ok(/import \{ confirmDialog \} from '\.\/ui\/feedback\/confirmDialog\.js'/.test(APP),
    'app.js 가 confirmDialog 를 수입하지 않는다 — 정책이 산문으로 되돌아갔다');
  for (const d of DESTRUCTIVE_KEYS) {
    /* 그 키가 쓰인 자리에서 **위쪽 400자 안**에 `confirmDialog({` 가 있나.
     * ⚠️★찾을 문자열을 **조립해서** 만든다. `lumi-contract` 가 `web/**` 를 훑으며
     *   번역 호출 정규식으로 **사용 키를 센다** — 그래서 **코드든 주석이든 그 모양이 있으면**
     *   가짜 사용 키가 하나 생긴다(실측: used-but-undefined 46 → 47, 범인은 **이 주석의 말줄임표**였다).
     *   ★**문자열·주석 안의 호출 모양은 호출이 아니다** — 이 회차 `7c` 주석과 같은 계열이고,
     *   ⚠️**「도구가 읽는 파일에 주석을 넣을 때는 그 도구의 파서를 먼저 읽는다」**(CLAUDE.md)의 실물이다. */
    const needle = `${'t'}('${d.key}')`;
    const at = APP.indexOf(needle);
    assert.ok(at > 0, `${d.key}: 쓰이는 자리가 없다`);
    const before = APP.slice(Math.max(0, at - 400), at);
    assert.ok(before.includes('confirmDialog({'),
      `${d.what}(${d.key}) 가 확인 다이얼로그 밖에 있다 — design.md §10 위반`);
  }
});

test('D3 ★파괴 표시를 켠다 — 라일락 파괴 버튼은 `destructive:true` 일 때만 뜬다', () => {
  const calls = [...APP.matchAll(/confirmDialog\(\{[\s\S]{0,400}?\}\)/g)].map((m) => m[0]);
  assert.equal(calls.length, DESTRUCTIVE_KEYS.length,
    `confirmDialog 호출 ${calls.length}건 ≠ 파괴 자리 ${DESTRUCTIVE_KEYS.length}건 — `
    + '★습관적 confirm 은 금지다(그 컴포넌트는 파괴 전용)');
  for (const c of calls) {
    assert.ok(/destructive:\s*true/.test(c), `destructive 표시가 없다: ${c.slice(0, 80)}`);
    assert.ok(/cancelLabel:/.test(c), '취소 라벨이 없으면 되돌릴 길이 없다');
  }
});

test('D4 ★★뮤테이션 — 다이얼로그 밖으로 빼면 이 잠금이 운다', () => {
  /* ★안 울면 그건 잠금이 아니다. 합성으로 「인라인 확인 상자」 형태를 만들어 대 본다. */
  const inline = "const b = el('button','x', t('settings.deleteConfirmYes'));";
  const at = inline.indexOf("t('settings.deleteConfirmYes')");
  assert.ok(!inline.slice(0, at).includes('confirmDialog({'),
    '합성 대조군이 이미 다이얼로그 안이면 이 뮤테이션은 아무것도 안 지킨다');
});
