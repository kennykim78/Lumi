/**
 * `tools/reason-reach.mjs` **신규 선언 축 + 배선 파서** 유닛 (DW-2R R1 W3 C4 · C6 · 2026-08-10).
 *
 * 신규 선언 축은 "미선언"의 반대편을 센다 — **한 번도 안 쓰이던 근거가 어떤 표면에 처음 선언되는 것**.
 * 도구가 스스로를 못 잡으면 위험 계수가 조용히 0이 되므로, 뮤테이션(등재 제거·풀 제거·배선 추가)에
 * 대해 값이 실제로 움직이는지를 여기서 잠근다.
 *
 * ⚠️⚠️ **2026-08-10 이 파일에서 미커밋 수정 1건이 파괴됐다.** 다른 작업자가 추적 파일인 이 파일을
 *   **신규로 알고 `Write`** 했다(세션 시작 `git status` 스냅샷의 **침묵을 부재로** 읽음).
 *   유실분 = CLI 블록 앵커를 `indexOf('if (process.argv[1]')` → `isMain` 가드로 옮기고 `-1` 이면
 *   즉시 터지게 한 단언. **재적용 완료**(현재 반영돼 있다 · 다시 찾지 마라).
 *   그 창에서 잰 `node --test 769` 는 **인용 불가**(유효값: 손상 전 776 · 복구 후 784).
 *   ★**이 고지가 `_workspace` 가 아니라 여기 있는 이유** — 유실된 사람이 다음에 여는 것은
 *   보고서 말미가 아니라 **자기가 작업하던 파일**이다. 기록은 읽을 사람의 동선에 둔다.
 *   ★재발 방지(구조): **신규라고 알고 있으면 `Edit` 을 먼저 시도한다** — 없는 파일엔 실패하므로
 *   신규/기존이 도구에 의해 자동으로 갈린다.
 *
 * C6 추가 — **배선 파서 뮤테이션 대조**(「문자열을 구조로 해석하는 코드」 규율 ①):
 *   옛 비탐욕 정규식을 `LEGACY_RE` 로 **테스트 안에 박제**해 두고, 그 매처가 실제로 잘라 먹는 입력에서
 *   신규 균형 스캐너가 0 결함임을 같은 파일에서 보인다. 커버리지는 **절대수**로 단언한다(규율 ②).
 *
 * ⚠️ 이 테스트가 **안 보는 것**: 실제 화면 렌더 · variant 값의 옳음 · 카피의 의미 ·
 *    정규식 리터럴 안의 중괄호(스캐너 미지원 · 도구 헤더에 등재).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname, normalize } from 'node:path';

import {
  surfaceMap, newReach, whyVariantPools, variantWiring, KNOWN_NEW_REACH, report,
  whyFoldCalls, wiringBySurface, scanBalanced, SURFACE_NOTES, WIRING_ANCHORS, LEAD_ENGINES,
  variantPools,
} from './reason-reach.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const R1_ENGINES = ['numerology', 'hour', 'zodiac', 'element'];

/** 2026-08-10 이전 구현. **박제** — 이 매처가 무엇을 잘라 먹었는지가 수정의 근거다. */
const LEGACY_RE = /whyFoldFor\(\{([\s\S]{0,400}?)\}\)/g;
const legacyArgs = (src) => [...src.matchAll(LEGACY_RE)].map((m) => m[1]);

test('신규 선언 — R1 리드 스왑이 1d 에 zodiac 을 처음 연다(등재 완료 · 미등재 0)', () => {
  const before = surfaceMap({ leadEngines: null });
  const after = surfaceMap({ leadEngines: R1_ENGINES });
  const { pairs, unregistered } = newReach(before, after);
  assert.deepEqual(pairs, [{ surface: '1d 오늘', source: 'zodiac' }]);
  assert.deepEqual(unregistered, [], `미등재 신규 선언: ${JSON.stringify(unregistered)}`);
});

test('신규 선언 — 등재가 없으면 미등재로 뜬다(축이 살아 있다는 반증)', () => {
  // KNOWN_NEW_REACH 를 비운 것과 같은 상태를 만들려면 판정 함수를 직접 재현할 수 없으므로,
  // **등재에 없는 쌍**을 인위로 만든다: after 에만 있는 다른 소스(biorhythm)를 6f 에 얹는다.
  const before = surfaceMap({ leadEngines: null });
  const after = { ...surfaceMap({ leadEngines: R1_ENGINES }) };
  after['6f 그사람'] = new Set([...after['6f 그사람'], 'biorhythm']);
  const { pairs, unregistered } = newReach(before, after);
  assert.ok(pairs.some((p) => p.surface === '6f 그사람' && p.source === 'biorhythm'));
  assert.deepEqual(unregistered, [{ surface: '6f 그사람', source: 'biorhythm' }]);
});

test('등재는 판정 기록이다 — 각 항목이 표면·소스·시점·사유를 갖는다', () => {
  assert.ok(KNOWN_NEW_REACH.length >= 1);
  for (const k of KNOWN_NEW_REACH) {
    assert.ok(k.surface && k.source && k.since, `불완전 등재: ${JSON.stringify(k)}`);
    assert.ok(typeof k.note === 'string' && k.note.length > 20, `사유 부재: ${k.source}`);
  }
});

test('변형 풀 재고 — ko 팩의 why.<source>.<variant> 를 셀 수까지 읽는다', () => {
  const v = whyVariantPools('ko');
  assert.ok(v.zodiac && v.zodiac.solo, 'why.zodiac.solo 미검출');
  assert.ok(v.zodiac.solo.saw >= 5 && v.zodiac.solo.read >= 5);
  assert.ok(v.hour && v.hour.solo, 'why.hour.solo 미검출');
  // base 역할 키(saw·read)는 변형으로 세지 않는다(재고가 부풀면 "준비됨"이 거짓이 된다).
  assert.equal(v.zodiac.saw, undefined);
});

test('배선 관측 — whyFoldFor 호출 수와 variant 전달 수를 가른다', () => {
  const dir = mkdtempSync(join(tmpdir(), 'reason-reach-'));
  const f = join(dir, 'caller.js');
  writeFileSync(f, [
    "whyFoldFor({ pack, source, seedKey });",
    "whyFoldFor({ pack, source: 'zodiac', seedKey, variant: 'solo' });",
    "whyFoldFor({\n  pack,\n  source,\n  seedKey,\n  slots,\n});",
  ].join('\n'));
  const w = variantWiring([f]);
  assert.equal(w.calls, 3);
  assert.equal(w.withVariant, 1);
  assert.equal(w.records.length, 3);
  // ★ 폴백 금지(규율 ④) — 없는 파일은 **예외**다. 경로 오타가 "0곳"으로 조용히 통과하던 것이
  //   이 프로젝트에 이미 등재된 사고 유형(OWNER_SOURCE 추론)이라 여기서 방향을 뒤집었다.
  assert.throws(() => variantWiring([join(dir, 'nope.js')]), /대상 파일이 없다/);
});

/* ── C6 뮤테이션 대조 — 옛 매처가 잘라 먹던 것을 신규 스캐너가 0으로 만든다 ───────────── */

test('배선 파서 ① 중첩 `})` — 옛 비탐욕 매처는 인자를 잘라 먹고, 균형 스캐너는 전부 본다', () => {
  // web/app.js:4368(6f)의 실제 모양: source 값이 먼저 `})` 를 만든다.
  const src = [
    'const curiousWhy = whyFoldFor({',
    '  pack: discoveryPack,',
    '  source: soloReasonSource({ heroText: tempBody, timelineSlot: slot }),',
    '  seedKey: `curious:${target.id}:${date}`,',
    '  slots: { ELEMENT: t(`element.${dayElement(date)}`) },',
    '});',
  ].join('\n');
  // 고치기 전 상태의 재현: 결함이 실재한다.
  const legacy = legacyArgs(src);
  assert.equal(legacy.length, 1);
  assert.ok(!legacy[0].includes('seedKey'), '옛 매처가 seedKey 를 봤다면 이 뮤테이션은 결함을 못 잡는다');
  assert.ok(!legacy[0].includes('slots'));
  // 고친 뒤: 0 결함.
  const calls = whyFoldCalls(src, 'fixture');
  assert.equal(calls.length, 1);
  assert.ok(calls[0].args.includes('seedKey'), '균형 스캐너가 seedKey 를 못 봤다');
  assert.ok(calls[0].args.includes('slots'));
  assert.equal(calls[0].hasVariant, false);
});

test('배선 파서 ② 400자 상한 — 옛 매처는 호출을 통째로 놓치고(0), 균형 스캐너는 1로 센다', () => {
  const filler = Array.from({ length: 40 }, (_, i) => `  k${i}: 'xxxxxxxxxx',`).join('\n');
  const src = `whyFoldFor({\n${filler}\n  variant: 'solo',\n});`;
  assert.ok(src.length > 400);
  assert.equal(legacyArgs(src).length, 0, '옛 매처가 잡았다면 상한 결함 재현 실패');
  const calls = whyFoldCalls(src, 'fixture');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].hasVariant, true);
});

test('배선 파서 ③ 문자열·템플릿·주석 안의 중괄호는 구조로 세지 않는다', () => {
  const src = [
    'whyFoldFor({',
    "  pack, // } 주석 안의 닫는 중괄호",
    "  seedKey: '}{',",
    '  label: `${a ? `${b}` : "}"}`,',
    '  /* 블록 } 주석 */',
    '  variant: null,',
    '});',
    'whyFoldFor({ pack, variant: "solo" });',
  ].join('\n');
  const calls = whyFoldCalls(src, 'fixture');
  assert.equal(calls.length, 2, '문자열/주석의 중괄호가 구조로 세어졌다');
  assert.equal(calls[0].hasVariant, true);
  assert.equal(calls[1].hasVariant, true);
});

test('배선 파서 ④ 안 닫히면 폴백이 아니라 예외다', () => {
  assert.throws(() => whyFoldCalls('whyFoldFor({ pack, source', 'fixture'), /닫히지 않는다/);
  assert.throws(() => scanBalanced('({ a: 1 ]})', 0, 'fixture'), /구분자 불일치/);
  assert.throws(() => scanBalanced('abc', 0, 'fixture'), /여는 구분자가 아니다/);
});

test('배선 실측 — 실제 호출부 6곳 전부가 표면에 귀속된다(절대수 · 미귀속 0)', () => {
  const { bySurface, total, attributed } = wiringBySurface();
  assert.equal(total, 6, `whyFoldFor 호출 수가 변했다(${total}) — 표면 표를 갱신해라`);
  assert.equal(attributed, 6);
  assert.deepEqual(Object.keys(bySurface).sort(), ['1d 오늘', '3a·3c 2인', '3b 회사', '3d 보드', '6f 그사람'].sort());
  // variant 를 넘기는 곳은 1d 하나뿐이다(3b·6f·보드·2인 미전달 = base 바이트 동일 계약).
  assert.equal(bySurface['1d 오늘'].withVariant, 1);
  for (const s of ['3b 회사', '3a·3c 2인', '6f 그사람', '3d 보드'])
    assert.equal(bySurface[s].withVariant, 0, `${s} 가 variant 를 넘기기 시작했다 — 계약 재판정 필요`);
  assert.equal(bySurface['3d 보드'].calls, 2, '보드는 host(app.js)·guest(join.js) 둘이다');
});

test('배선 실측 — 앵커가 0곳/2곳 매치하면 조용히 통과하지 않고 터진다', () => {
  assert.throws(
    () => wiringBySurface([{ surface: 'X', file: 'web/app.js', anchor: '존재하지-않는-앵커' }]),
    /0곳 매치/
  );
  // 남는 호출을 귀속시키지 못하면 그것도 예외(표면 표가 좁아진 상태 = 이 도구의 등재 사고 유형).
  assert.throws(
    () => wiringBySurface([{ surface: '1d 오늘', file: 'web/app.js', anchor: 'todaySource' }]),
    /귀속되지 않은 whyFoldFor 호출 5곳/
  );
});

/* ── C6 라벨 정직화 — 이름이 세는 대상과 같은가 ───────────────────────────── */

test('라벨 정직화 — 선언을 세는 열은 출력에서 `선언` 으로 적힌다(`도달` 이라 부르지 않는다)', () => {
  const src = readFileSync(join(ROOT, 'tools/reason-reach.mjs'), 'utf8');
  // CLI 블록 시작을 **엔트리 가드 문자열**로 찾는다. 가드 표기가 바뀌면 여기서 터져야 한다 —
  //   indexOf 가 -1 이면 slice(-1) 이 마지막 한 글자를 돌려주고 아래 단언이 **엉뚱한 이유로**
  //   실패한다(실제로 `isMain()` 통일 때 그렇게 났다). "모르면 터진다".
  const at = src.indexOf('if (isMain(import.meta.url))');
  assert.notEqual(at, -1, 'CLI 엔트리 가드를 못 찾았다 — 가드 표기가 바뀌었으면 이 테스트도 같이 고쳐라');
  const cli = src.slice(at);
  assert.ok(cli.includes('선언 ${String(s.size)'), '표면 행이 `선언 N/10` 으로 안 찍힌다');
  assert.ok(/선언 \$\{String\(union\.size\)/.test(cli), '합집합이 `선언 N/10` 으로 안 찍힌다');
  // 표면 수치 옆에 `도달` 어휘가 남아 있으면 라벨 정직화가 반쪽이다.
  assert.ok(!/도달 \$\{String\(/.test(cli));
  // 조항이 헤더에 등재돼 있다.
  assert.ok(src.includes('이름이 세는 대상과 다르면 그 자체가 결함이다'));
});

test('3b 행 — 신설됐고 "선언되지만 화면에 없다"가 행에 같이 등재된다', () => {
  const map = surfaceMap();
  assert.ok(map['3b 회사'], '3b 행이 없다 — 표가 표면 하나를 통째로 안 보여 준다');
  for (const r of ['date', 'biorhythm', 'recent'])
    assert.ok(map['3b 회사'].has(r), `3b 가 ${r} 을 선언하지 않는다`);
  assert.ok(map['3b 회사'].size === 7);
  const note = SURFACE_NOTES['3b 회사'];
  assert.ok(note && note.includes('렌더되지 않는다'), '수치만 늘고 정직성 주석이 사라졌다');
  assert.ok(note.includes('R1 이 만든 결함이 아니라 기존 상태'));
});

test('기본 모델 = 실제 배선(1d 만 리드) · null 이 R1 W3 이전', () => {
  assert.deepEqual([...surfaceMap()['1d 오늘']].sort(), [...LEAD_ENGINES, 'context'].sort());
  // 3b 는 W3 무접촉 — 이전·현행 동일이어야 신규 선언 축이 3b 를 오탐하지 않는다.
  assert.deepEqual([...surfaceMap()['3b 회사']].sort(), [...surfaceMap({ leadEngines: null })['3b 회사']].sort());
  assert.equal(WIRING_ANCHORS.length, 6);
});

test('기존 축 무변경 — report() 의 미선언 판정은 그대로다(등재 의미 불변)', () => {
  for (const opts of [{ leadEngines: null }, {}]) {
    const { union, unreachable, unregistered } = report(surfaceMap(opts));
    assert.equal(union.size, 10, `선언 합집합이 10 이 아니다(${[...union].join(' ')})`);
    assert.deepEqual(unreachable, []);
    assert.deepEqual(unregistered, []);
  }
});

/* ═══════════════════════════════════════════════════════════════════════
 * 변형 판별 `Array.isArray` 가드 — **뮤테이션 잠금**(2026-08-10 · 워크오더 §B).
 *
 * 결함이었던 것: `typeof [] === 'object'` 라 `why.<source>` 아래의 **배열도 변형으로 셌다.**
 * 그러면 재고표에 `only(saw 0·read 0)` 같은 **존재하지 않는 변형**이 뜨고 "변형 풀 준비됨"
 * 판독이 거짓이 된다. 양방향으로 잠근다 — ①배열은 안 센다 ②진짜 변형은 여전히 센다.
 * (한쪽만 잠그면 "아무것도 안 세기"가 통과한다. 그건 교정이 아니라 낮춤이다.)
 * ⚠️ 안 보는 것: 셀 내용의 옳음 · vi 등 다른 로케일 · 화면 렌더.
 * ═══════════════════════════════════════════════════════════════════════ */

const KO_DISCOVERY = JSON.parse(readFileSync(join(ROOT, 'content/ko/discovery.json'), 'utf8'));
/** 2026-08-10 이전 판별. **박제** — 이 술어가 무엇을 잘못 셌는지가 수정의 근거다. */
const LEGACY_VARIANTS = (why) => {
  const out = {};
  for (const [s, b] of Object.entries(why))
    for (const [k, v] of Object.entries(b)) {
      if (k === 'saw' || k === 'read' || !v || typeof v !== 'object') continue;
      (out[s] ||= {})[k] = { saw: (v.saw || []).length, read: (v.read || []).length };
    }
  return out;
};

test('변형 가드 ① 배열은 변형이 아니다 — 옛 술어는 유령 변형을 만들고 가드는 안 만든다', () => {
  const mutated = JSON.parse(JSON.stringify(KO_DISCOVERY.why));
  mutated.zodiac.only = [];                        // 결함 재현 입력
  mutated.element.only = [{ text: 'x' }];          // 비어 있지 않아도 마찬가지
  // 고치기 전: 결함이 실재한다.
  assert.ok(LEGACY_VARIANTS(mutated).zodiac.only, '옛 술어가 배열을 안 셌다면 이 뮤테이션은 결함을 못 잡는다');
  assert.ok(LEGACY_VARIANTS(mutated).element.only);
  // 고친 뒤: 0 결함(무변형 재고와 완전히 같다).
  assert.deepEqual(variantPools(mutated), variantPools(KO_DISCOVERY.why));
  assert.equal(Object.keys(variantPools(mutated).element || {}).length, 0);
});

test('변형 가드 ② 진짜 변형은 여전히 센다(교정이 낮춤이 아님)', () => {
  const pools = variantPools(KO_DISCOVERY.why);
  assert.deepEqual(pools.zodiac.solo, { saw: 5, read: 5 });
  assert.deepEqual(pools.hour.solo, { saw: 5, read: 5 });
  const injected = JSON.parse(JSON.stringify(KO_DISCOVERY.why));
  injected.date.solo = { saw: ['a', 'b'], read: ['c'] };
  assert.deepEqual(variantPools(injected).date.solo, { saw: 2, read: 1 });
});

test('변형 가드 ③ 순수 코어와 실팩 로더가 같은 값을 낸다', () => {
  assert.deepEqual(whyVariantPools('ko'), variantPools(KO_DISCOVERY.why));
});

/* ── 3층 `whyOnly` 자리 **재판정**(가드를 넣은 뒤 다시 물었다) ─────────────────
 * 결론은 「형제 유지」인데 **사유가 바뀌었다**: 도구 결함 회피 → **설계상 층 구분**.
 * 가드는 배열만 배제하고, 3층은 자체 변형(base·solo)을 품어야 해서 오브젝트다 →
 * `why.<source>.only` 로 되돌리면 가드 뒤에도 유령 변형이 된다. 그 사실 자체를 잠근다. */
test('3층 자리 — why.<source>.only 는 오브젝트라 가드 뒤에도 변형으로 잡힌다(형제 유지의 진짜 근거)', () => {
  const mutated = JSON.parse(JSON.stringify(KO_DISCOVERY.why));
  mutated.zodiac.only = { base: [{ text: 'x' }], solo: [{ text: 'y' }] };
  const after = variantPools(mutated);
  assert.ok(after.zodiac.only, '오브젝트 3층이 변형으로 안 잡혔다 — 형제 유지의 근거가 무너졌다');
  assert.deepEqual(after.zodiac.only, { saw: 0, read: 0 },
    'why 아래 3층은 saw 0·read 0 인 유령 변형이 된다(층을 슬롯 자리에 넣는 형태 충돌)');
});

test('3층 자리 — 실팩에서 3층은 형제 최상위 whyOnly 에 산다(자리 계약)', () => {
  assert.ok(KO_DISCOVERY.whyOnly && Object.keys(KO_DISCOVERY.whyOnly).length >= 10, 'whyOnly 블록이 사라졌다');
  for (const src of Object.keys(KO_DISCOVERY.whyOnly))
    assert.ok(!(KO_DISCOVERY.why[src] || {}).only, `why.${src}.only 로 되돌아갔다 — 유령 변형이 생긴다`);
  // 판정 사유가 콘텐츠 SSOT 에도 남아 있어야 한다(주석이 없으면 다음 회차가 또 도구 결함으로 읽는다).
  assert.ok(/⑨/.test(KO_DISCOVERY._comment) && /설계상 층 구분/.test(KO_DISCOVERY._comment),
    'content/ko/discovery.json _comment ⑨(자리 판정 사유)가 없다');
});
