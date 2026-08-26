/**
 * **틀 ↔ 값 잠금**(2026-08-24 · 지시 `0082` 조건 1).
 *
 * ★**「문자열을 구조로 해석하는 코드」의 거울**이다 — 그 규율은 **구조를 문자열로** 읽어 틀리는 것을
 *   막고, 이번 결함은 **틀을 값으로** 읽었다. 둘 다 **문법적으로 성공하고 의미적으로 틀린다.**
 *   ⇒ 처방도 같다: **뮤테이션 · 절대수 · 모르면 터진다.**
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  toTemplate, sameTemplate, NUMERIC_RE, COMP_STRINGS, numericStrings, lockedTemplates, uncovered, KO_NUM,
} from './template-literal.mjs';
import { checkPredictions, measure } from './comp-reimport.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const LIVE_PATH = join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html');
const MISSING = !existsSync(LIVE_PATH) && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가';

test('T1 ★원래 결함 — 「다섯 중 셋」과 「넷 중 둘」은 **같은 틀**이다', () => {
  assert.equal(toTemplate('다섯 중 셋이 자정을 넘겨요'), '{T} 중 {N}이 자정을 넘겨요');
  assert.ok(sameTemplate('다섯 중 셋이 자정을 넘겨요', '넷 중 둘이 자정을 넘겨요'),
    '값이 달라도 틀이 같으면 같다고 봐야 한다 — 이걸 못 보면 「안 생겼다」로 오판한다');
  // 반대 방향 — 틀이 다르면 같다고 하면 안 된다(오탐 0).
  assert.equal(sameTemplate('다섯 중 셋이 자정을 넘겨요', '다섯 중 셋이 일찍 자요'), false);
});

test('T2 ★아라비아 판본도 같은 자리다', () => {
  assert.equal(toTemplate('3 / 5'), '{N}/{T}');
  assert.ok(sameTemplate('3 / 5', '2 / 6'));
  assert.equal(toTemplate('3번째 카드'), '{N}번째 카드');
  assert.equal(toTemplate('3개 남았어요'), '{N}개 남았어요');
  assert.equal(toTemplate('5명이 함께 보는 중'), '{N}명이 함께 보는 중');
});

test('T3 ★수가 있다고 다 틀은 아니다 — 반대 방향 오독을 막는다', () => {
  /* 「오늘의 케미 1위」는 **순위 이름**이고 「하나 열기」는 **버튼이 하는 일**이다.
   *   ★틀로 읽으면 반대 방향의 조용한 오답이 된다. 등재가 그 둘을 `값` 으로 든다. */
  const vals = COMP_STRINGS.filter((c) => c.kind === '값').map((c) => c.text);
  assert.ok(vals.includes('오늘의 케미 1위'));
  assert.ok(vals.includes('하나 열기'));
  for (const c of COMP_STRINGS) {
    assert.ok(['틀', '값', '미판정'].includes(c.kind), `${c.text}: 알 수 없는 분류 ${c.kind}`);
    assert.ok(c.why && c.why.length > 15, `${c.text}: 사유가 없다`);
    if (c.kind === '틀') assert.ok(c.slots.length, `${c.text}: 틀인데 자리표시를 안 적었다`);
  }
});

test('T4 ★수사 판정이 낱말 안쪽을 물지 않는다(첫 판의 실패)', () => {
  /* 첫 판은 `[하둘셋넷]` 이라 **「질문하기」의 「하」**를 수사로 물었고 등재 밖이 254건으로 부풀었다.
   *   ★좁아서 못 보는 것과 넓어서 묻히는 것은 **대칭**이다. */
  assert.equal(NUMERIC_RE.test('질문하기'), false, '「하기」의 하를 수사로 물면 목록이 부푼다');
  assert.equal(NUMERIC_RE.test('계속하기'), false);
  assert.equal(NUMERIC_RE.test('넷플릭스'), false, '「넷」이 낱말 안쪽이면 수사가 아니다');
  // 반대 방향 — 진짜 수사는 물어야 한다.
  for (const s of ['다섯 중 셋', '3개 남았어요', '5명이 함께', '3번째 카드', '2 / 6']) {
    assert.ok(NUMERIC_RE.test(s), `${s}: 수를 담았는데 못 물었다`);
  }
});

test('T3b ★★미판정은 대기 표시를 갖는다 — 안 보낸 것을 「물어봤다」로 적지 않는다', () => {
  /* 지시 `0084` 조건 3ⓑⓒ. ★**RC15 발신은 Kenny 자리**이고 **니들 등재는 발신 뒤**다.
   *   ⇒ 등재에는 **대기 표시만** 두고 `request-probe` 에는 **안 넣는다** —
   *   안 보낸 것을 물어봤다고 적으면 **그 자체가 거짓**이 된다. */
  /* ★★**2026-08-25 — RC15 가 답했다.** 「① **성향 이름(틀)**이다」 ⇒ 미판정 **1 → 0**.
   *   그리고 디자인이 **「늦게 자는」은 채워 넣은 예시였고 우리가 만들 수 없는 입력이었다**며
   *   **오행으로 바꿔** 재업로드했다 — 문구까지 같이 왔다.
   *   ★**대기 표시는 답이 오면 지운다** — 남겨 두면 「아직 기다린다」가 거짓이 된다. */
  const undecided = COMP_STRINGS.filter((c) => c.kind === '미판정');
  assert.equal(undecided.length, 0, 'RC15 로 미판정이 해소됐다 — 다시 생기면 무엇을 기다리는지 적어라');
  for (const c of COMP_STRINGS) {
    assert.equal(c.pending, undefined, `${c.text}: 답이 온 뒤에도 대기 표시가 남아 있다`);
  }
  // ★회신이 온 뒤에도 **니들 등재는 감독 소관**이다(발신을 우리가 안 했다).
  const probe = readFileSync(join(ROOT, 'tools', 'request-probe.mjs'), 'utf8');
  assert.equal(/RC15/.test(probe), false, 'RC15 니들 등재는 감독 자리다 — 우리가 넣지 않는다');
  // 답이 온 자리는 **틀**로 바뀌어 있어야 한다(등재가 회신을 반영했는지).
  const trait = COMP_STRINGS.find((c) => c.text === '불 기운이 몰려 있어요');
  assert.ok(trait && trait.kind === '틀', '성향 이름이 틀로 안 바뀌었다 — RC15 답이 등재에 안 들어갔다');
});

test('T4b ★★수사 목록이 한 곳에서만 판다 — 세 번 적으면 두 번은 틀린다', () => {
  /* ★**이 회차의 축이 이 파일에 그대로 나왔다**(2026-08-24). 첫 판은 수사 목록을 세 번 손으로 적고
   *   한 군데에만 `넷` 을 빠뜨려 「넷 중 둘이」가 정규화되지 않았다 — `T1` 이 잡았다.
   *   ⇒ `KO_NUM` 에서 파생한다. 여기서 **목록이 갈리는지**를 잠근다. */
  assert.ok(KO_NUM.noun.includes('넷'), '첫 판이 빠뜨린 그 값 — 다시 빠지면 여기서 터진다');
  for (const n of KO_NUM.noun) {
    assert.ok(NUMERIC_RE.test(n), `명사형 수사 「${n}」 를 못 문다`);
    assert.equal(toTemplate(`다섯 중 ${n}`), '{T} 중 {N}', `「다섯 중 ${n}」 가 정규화 안 된다`);
    assert.equal(toTemplate(`${n} 중 둘`), '{T} 중 {N}', `「${n} 중 둘」 이 정규화 안 된다`);
  }
  for (const d of KO_NUM.det) {
    for (const u of KO_NUM.unit) assert.ok(NUMERIC_RE.test(`${d} ${u}`), `「${d} ${u}」 를 못 문다`);
  }
  // ★소스에 목록이 **다시 손으로 적히지 않았는지** — 사본이 되살아나면 잡는다.
  const src = readFileSync(join(ROOT, 'tools', 'template-literal.mjs'), 'utf8');
  const handWritten = (src.match(/한\|두\|세\|네\|다섯/g) || []).length;
  assert.equal(handWritten, 0, '수사 목록을 정규식에 다시 손으로 적었다 — KO_NUM 에서 파생해라');
});

test('T5 ★★뮤테이션 — 값만 바뀐 컴프를 「안 생겼다」로 오판하지 않는다', { skip: MISSING }, () => {
  /* 조건 1ⓒ 의 본체. **틀 대조가 실제로 일하는지** 보인다.
   *   합성 스냅샷을 만들어 `다섯 중 셋` → `넷 중 둘` 로만 바꾼다. */
  const live = readFileSync(LIVE_PATH, 'utf8');
  const before = measure(live);
  const mutated = live.split('다섯 중 셋').join('넷 중 둘');
  assert.notEqual(mutated, live, '치환이 안 됐으면 이 뮤테이션은 아무것도 안 지킨다');
  const after = measure(mutated);

  const pred = [{ id: 'X', art: '14c', what: 'test', gone: [],
    came: ['다섯 중 셋이 화(火)예요', '이 판은'] }];
  const [row] = checkPredictions(before, after, pred);
  assert.equal(row.verdict, '맞음', '틀이 지켜졌는데 「틀림」이면 값 이동을 결함으로 오판한 것이다');
  assert.deepEqual(row.shifted, ['다섯 중 셋이 화(火)예요'],
    '★값이 바뀐 사실은 **세어서 남겨야** 한다 — 조용히 넘기면 그것도 결함이다');
  assert.match(row.detail, /값이 바뀐 것/);
});

test('T6 ★대조군 — 틀까지 바뀌면 여전히 「틀림」이다', { skip: MISSING }, () => {
  const live = readFileSync(LIVE_PATH, 'utf8');
  const before = measure(live);
  const after = measure(live.split('화(火)예요').join('물(水)예요'));
  const pred = [{ id: 'Y', art: '14c', what: 'test', gone: [], came: ['다섯 중 셋이 화(火)예요'] }];
  const [row] = checkPredictions(before, after, pred);
  assert.equal(row.verdict, '틀림', '틀이 달라졌는데 「맞음」이면 정규화가 너무 헐겁다');
  assert.deepEqual(row.shifted, []);
});

test('T7 ★★터질 수 있는 자리를 절대수로 든다 — 「잠근 것 중 수가 든 것」', { skip: MISSING }, () => {
  /* ★컴프에 수가 든 문자열은 많지만(193건) 대부분 **우리가 잠근 적이 없어 안 틀렸다.**
   *   그건 안전이 아니라 **아직 안 건드린 것**이다. 위험은 **교집합**에 있다. */
  const lt = lockedTemplates();
  const texts = lt.map((r) => r.text).sort();
  /* ★★2026-08-26 — **4 → 7**. 늘어난 셋은 도착이 만든 것이 아니라 **내 RC16 예측 니들이 만든 것**이다
   *   (`나무 기운이 4명이에요`=T7 · `482619`=T4 · `(2번째 사람)`=T2). 셋 다 **틀**이고 등재했다.
   *   ⇒ ★**이 검사는 「컴프가 뭘 그렸나」가 아니라 「우리가 뭘 못 박았나」를 본다** — 그래서 예측을
   *   쓰는 순간 늘어난다. 늘어난 것을 보고 등재하는 것이 이 축이 설계된 방식이다. */
  assert.deepEqual(texts, ['3개 남았어요', '다섯 중 셋이', '다섯 중 셋이 화(火)예요', '하나 열기',
    '나무 기운이 4명이에요', '482619', '(2번째 사람)'].sort(),
    '잠근 것 중 수가 든 문자열이 바뀌었다 — 늘었으면 등재하고 틀인지 값인지 갈라라');
  // 그 넷이 전부 등재돼 있다 — 전수가 찾은 것을 등재에 안 넣으면 전수가 장식이다.
  const reg = new Set(COMP_STRINGS.map((c) => c.text));
  for (const t of texts) assert.ok(reg.has(t), `전수가 찾은 「${t}」 가 등재에 없다`);
});

test('T8 ★전수의 크기를 찍는다 — 등재 밖이 많다는 사실 자체가 관측이다', { skip: MISSING }, () => {
  const all = numericStrings();
  const un = uncovered(readFileSync(LIVE_PATH, 'utf8'));
  assert.ok(all.length > 100, `수를 담은 컴프 문자열 ${all.length} — 추출기가 죽으면 여기서 터진다`);
  assert.ok(un.length > 0, '등재 밖 0 이면 등재가 전수를 덮은 것 — 그때는 이 단언을 바꿔라');
  // ★등재 밖은 **잠그지 않은 것**이어야 한다. 잠긴 것이 등재 밖이면 그게 결함이다.
  const lockedSet = new Set(lockedTemplates().map((r) => `${r.art}|${r.text}`));
  for (const r of un) {
    assert.equal(lockedSet.has(`${r.art}|${r.text}`), false,
      `「${r.text}」 는 잠겨 있는데 등재 밖이다 — 틀인지 값인지 갈라 적어라`);
  }
});
