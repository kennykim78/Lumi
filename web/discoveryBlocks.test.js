/**
 * CW-C W-B · 발견 경험 블록 조립 계층 유닛(C-2 왜? 접기 · C-6 내일 예고 · 앵커).
 *
 * 잠그는 것(지시서 ★게이트):
 *   ★ **스포일러 금지** — tomorrow 팩 전 셀에 내일의 점수·등급·구체 결과가 없다(기계 스캔)
 *   ★ **근거 일치** — reasonSource 가 낼 수 있는 10종 전부에 대해 why 풀이 비어 있지 않다
 *      (하나라도 비면 그 근거일 때 접기가 통째로 사라져 "죽은 UI" 가 된다)
 *   ★ **리포트 제외** — 유료 리포트 경로가 이 모듈을 import 하지 않는다(정적 증명)
 *   · 내일 예고는 **내일 날짜**의 오행을 쓴다(오늘 값이면 "내일 예고"가 성립하지 않는다)
 *   · 슬롯 미해소 시 셀을 건너뛴다 — `{ELEMENT}` 가 화면에 새지 않는다
 *   · 결정론: 같은 입력 반복 = 같은 문장
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { fillSlots, whyFoldFor, tomorrowNoteFor, recentNoteFor, UNRESOLVED_SLOT_RE } from './discoveryBlocks.js';
import { REASON_SOURCES, LEAD_REASON } from './reasonSource.js';
// ★추세 어휘는 만드는 쪽이 정본이다 — 여기 손으로 적으면 정본이 움직일 때 조용히 갈린다(`0080 §2ⓑ`).
import { TRENDS } from './recentMemory.js';
import { hashSeed } from '../engine/seed.js';
import { shiftDate } from './dateUtil.js';
import { dayElement } from '../engine/element.js';
// 0148 조건 4: 표면 노출 스위치를 이 유닛이 직접 흔든다(기본 true 라 나머지 테스트는 무영향).
import { _resetFlags, _setFlagsForTest } from './flags.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const readJson = (p) => JSON.parse(read(p));
const KO = readJson('content/ko/discovery.json');

/* ── 최소 DOM 스텁(web/ui/discovery.test.js 패턴) ─────────────────────── */
class Node {
  constructor(tag) {
    this.tag = tag;
    this.className = '';
    this._text = '';
    this.children = [];
    this.dataset = {};
    this.parentNode = null;
    this.open = false;
    this.classList = { add: (c) => { this.className = `${this.className} ${c}`.trim(); } };
  }
  setAttribute() {}
  appendChild(n) { n.parentNode = this; this.children.push(n); return n; }
  append(...ns) { ns.forEach((n) => this.appendChild(n)); }
  insertBefore(n, ref) {
    n.parentNode = this;
    const i = this.children.indexOf(ref);
    this.children.splice(i < 0 ? this.children.length : i, 0, n);
    return n;
  }
  set textContent(v) { this._text = v == null ? '' : String(v); }
  get textContent() { return this._text; }
}
globalThis.document = { createElement: (tag) => new Node(tag) };

const walk = (n, out = []) => { out.push(n); n.children.forEach((c) => walk(c, out)); return out; };
const textOf = (root) => walk(root).map((n) => n._text).filter(Boolean).join(' ');

/** 접기의 3층을 **행 단위 원자료**로 되꺼낸다(요약 문자열 비교는 층이 섞여 못 가른다). */
function rowsOfFold(node) {
  if (!node) return [];
  const body = node.children.find((c) => c.className.includes('why-fold__body'));
  if (!body) return [];
  return body.children.map((row) => {
    const p = row.children.find((c) => c.className.includes('__text'));
    return p ? p._text : '';
  });
}
/** whyOnly 실효 풀(변형 → 없거나 비면 base). discoveryBlocks.onlyPool 과 같은 규칙. */
const onlyPoolOf = (source, variant) => {
  const blk = (KO.whyOnly || {})[source] || {};
  const v = variant ? blk[variant] : null;
  return Array.isArray(v) && v.length ? v : blk.base || [];
};

/* ── why 팩 순회 — base 와 **변형 풀**(why.<source>.<variant>)을 한 번에 ────────
 * 역할 배열(`saw`·`read`)만 셀 풀이고, 그 외 키는 변형 이름이다. 이 구분을 한 곳에
 * 두지 않으면 검사마다 base 만 훑게 되고 변형 셀이 조용히 검사 밖으로 나간다. */
const WHY_ROLES = ['saw', 'read'];
function whyCells() {
  const out = [];
  for (const [source, block] of Object.entries(KO.why)) {
    for (const [key, val] of Object.entries(block)) {
      if (WHY_ROLES.includes(key)) {
        for (const cell of val) out.push({ source, variant: null, role: key, cell });
        continue;
      }
      for (const role of WHY_ROLES)
        for (const cell of (val && val[role]) || []) out.push({ source, variant: key, role, cell });
    }
  }
  return out;
}
/** 팩에 실제로 존재하는 변형 이름들(등재 대신 실측 — 목록을 손으로 관리하지 않는다). */
const whyVariants = () => [...new Set(whyCells().filter((c) => c.variant).map((c) => c.variant))];

/* ── whyOnly 팩 순회(3층) ──────────────────────────────────────────────
 * `why` 형제 블록이다(위치 근거는 web/discoveryBlocks.js onlyPool 주석). **별도 순회가
 * 필요하다** — whyCells() 는 `why` 만 훑으므로 여기 셀은 그 검사 밖이다. 이 헬퍼가 없으면
 * 3층 60셀이 2인 지시어 린트·스키마 검사에 한 번도 안 걸린다(상위 조항: 관측 대상 좁힘). */
function whyOnlyCells() {
  const out = [];
  for (const [source, block] of Object.entries(KO.whyOnly || {}))
    for (const [key, pool] of Object.entries(block))
      for (const cell of Array.isArray(pool) ? pool : [])
        out.push({ source, variant: key === 'base' ? null : key, role: 'only', cell });
  return out;
}

/* ── ★ 스포일러 금지(C-6 규약) ─────────────────────────────────────────── */

/** 내일 예고에 들어가면 안 되는 것들. 숫자 = 점수/등급/날짜 유출의 대표 표층. */
const SPOILER_PATTERNS = [
  { id: 'digit', re: /\d/, why: '숫자(점수·등급·날짜) 노출' },
  { id: 'score', re: /점(수|이|을|은)?\b|\/\s*100/, why: '점수 노출' },
  { id: 'grade', re: /등급|순위|\d+위|최상|최하/, why: '등급·순위 노출' },
  { id: 'band', re: /대박|최악|행운의\s*날|불운/, why: '구체 결과 단정' },
  { id: 'certain', re: /반드시|확실합니다|틀림없|분명히\s*\S+할\s*거예요/, why: '단정(브랜드 §5)' },
  { id: 'event', re: /만나게\s*됩니다|생깁니다|일어납니다|받게\s*됩니다/, why: '구체 사건 예언' },
];

test('★스포일러 금지 — tomorrow 전 셀에 점수·등급·구체 결과가 없다', () => {
  const cells = Object.entries(KO.tomorrow).flatMap(([el, pool]) =>
    pool.map((c) => ({ el, id: c.id, text: c.text }))
  );
  assert.ok(cells.length >= 20, `tomorrow 셀이 너무 적다(${cells.length}) — 스캔이 무의미해진다`);
  for (const cell of cells) {
    for (const p of SPOILER_PATTERNS) {
      assert.ok(
        !p.re.test(cell.text),
        `스포일러(${p.id}: ${p.why}) — tomorrow.${cell.el} ${cell.id}: "${cell.text}"`
      );
    }
  }
});

test('★스포일러 금지 — 렌더된 내일 예고 문자열까지 스캔(접두 포함)', () => {
  // 접두(i18n)까지 붙은 **최종 노출 문자열**을 검사한다 — 셀만 깨끗해도 접두가 더럽히면 무의미.
  for (const date of ['2026-07-20', '2026-02-28', '2026-12-31', '2028-02-28']) {
    const node = tomorrowNoteFor({ pack: KO, date });
    assert.ok(node, `블록 부재: ${date}`);
    const rendered = textOf(node);
    for (const p of SPOILER_PATTERNS) {
      assert.ok(!p.re.test(rendered), `스포일러(${p.id}) in "${rendered}"`);
    }
  }
});

test('★C-4 톤 — recent 풀에 기간 계수·수치 표현이 없다(GUIDE §14)', () => {
  // ★ W-C 에서 정규식 1곳을 조인다: 구 패턴 `/지난\s*\d*\s*(일|주)/` 은 숫자가 **선택**이라
  //   "지난주보다"(비교 화법)까지 잡았다. 그런데 지시서 v7 C-4 는 바로 그 "지난주보다~"를
  //   요구한다(그래프 대신 문장). 금지 대상은 **계수**("지난 7일 동안")이므로 \d+ 로 바꿔
  //   의도를 좁힌다 — 규칙이 느슨해진 게 아니라, 감시 톤 어휘 스캔이 web/recentMemory.test.js
  //   ("★감시 톤 금지")에서 훨씬 넓게(관찰 동사·기록·패턴·며칠째) 추가돼 순증했다.
  const cells = Object.values(KO.recent).flat();
  for (const c of cells) {
    assert.ok(!/\d/.test(c.text), `수치 노출: ${c.id} "${c.text}"`);
    assert.ok(!/지난\s*\d+\s*(일|주|주간|개월)/.test(c.text), `기간 계수 노출: ${c.id}`);
  }
});

test('★C-4 승격 — recentNoteFor 는 추세로 팩을 열고 결정론으로 뽑는다', () => {
  const seedKey = '1994-03-11:2026-07-20:bored';
  for (const trend of TRENDS) {
    const a = recentNoteFor({ pack: KO, trend, seedKey });
    const b = recentNoteFor({ pack: KO, trend, seedKey });
    assert.ok(a, `블록 부재: ${trend}`);
    assert.equal(textOf(a), textOf(b), '같은 입력 2회 = 같은 문장(결정론)');
    assert.equal(a.dataset.trend, trend, '추세는 data 속성으로만 기록(비노출)');
    // 뽑힌 문장이 실제로 그 추세 풀의 셀이어야 한다(풀을 잘못 열면 "좋아졌다/나빠졌다"가 뒤집힌다).
    assert.ok(KO.recent[trend].some((c) => c.text === textOf(a)), `${trend} 풀 밖 문장`);
  }
  // 추세별로 서로 다른 문장(죽은 UI 아님)
  const texts = TRENDS.map((tr) => textOf(recentNoteFor({ pack: KO, trend: tr, seedKey })));
  assert.equal(new Set(texts).size, 3);
});

test('C-4 graceful — 팩·추세 부재면 블록을 만들지 않는다(빈 자리 0)', () => {
  const seedKey = 'x:y:z';
  assert.equal(recentNoteFor({ pack: null, trend: 'rising', seedKey }), null);
  assert.equal(recentNoteFor({ pack: KO, trend: null, seedKey }), null);
  assert.equal(recentNoteFor({ pack: KO, trend: 'nope', seedKey }), null);
  assert.equal(recentNoteFor({ pack: { recent: { rising: [] } }, trend: 'rising', seedKey }), null);
});

/* ── ★ 근거 일치 — 리졸버가 낼 수 있는 값이 전부 팩을 연다 ─────────────── */

test('★C-2 근거 일치 — reasonSource 10종 전부에 why.saw/read 풀이 비어 있지 않다', () => {
  for (const source of REASON_SOURCES) {
    const block = KO.why[source];
    assert.ok(block, `why.${source} 블록 부재 — 이 근거일 때 접기가 사라진다`);
    assert.ok(Array.isArray(block.saw) && block.saw.length > 0, `why.${source}.saw 비어 있음`);
    assert.ok(Array.isArray(block.read) && block.read.length > 0, `why.${source}.read 비어 있음`);
  }
});

test('★C-2 근거 일치 — 10종 전부로 실제 접기가 렌더된다(빈 폴백 0)', () => {
  for (const source of REASON_SOURCES) {
    const node = whyFoldFor({
      pack: KO,
      source,
      seedKey: 'fixed:2026-07-20',
      slots: { ELEMENT: '토', PERSONAL_DAY: 5 },
    });
    assert.ok(node, `접기 미생성: ${source}`);
    assert.equal(node.dataset.source, source, 'data-source 로 근거 추적 가능해야 한다');
    const rendered = textOf(node);
    assert.ok(rendered.length > 20, `본문이 비었다: ${source}`);
    assert.ok(!UNRESOLVED_SLOT_RE.test(rendered), `미해소 슬롯 노출: ${source} → ${rendered}`);
  }
});

/* ── ★C4 변형 풀(why.<source>.<variant>) — DW-2R R1 W3 ────────────────────
 *
 * 잠그는 것 셋:
 *   (a) freeze   `variant` 미전달 = base 픽 **바이트 동일**(2인 3a/3c · 6f · 보드 3d 회귀 0)
 *   (b) 죽은 컨트롤 반증  `variant:'solo'` 가 실제로 **다른 셀**을 낸다(있으나 마나 아님)
 *   (c) 뮤테이션 대조     solo 풀에 2인 서술을 되돌려 넣으면 잡는 검사가 있다(아래 2인 지시어 린트)
 *
 * ⚠️ **2인 지시어 린트가 못 보는 것(형태 기반)**: 지시어 없이 2인을 전제하는 문장은 못 잡는다.
 *    실물이 base 에 있다 — `d-read-zo-1` "설명보다 같이 있는 시간이 먼저 통해서" 는 "두 사람"도
 *    "서로"도 없지만 혼자 보는 화면에서는 성립하지 않는다. 반대로 오탐도 난다 — `d-saw-el-2`
 *    "오행과 … 오행이 서로 맞물리는" 의 "서로"는 두 **오행**이지 두 사람이 아니다.
 *    그래서 이 린트는 **변형 풀에만** 걸고(base 는 표면이 다르므로 대상 아님), 의미 판정은
 *    전수 감사(_workspace/55_w3_c4.md 판정표)가 한다. 린트는 그 감사의 **회귀 방지**용이다.
 */

/** base 풀에서 직접 다시 계산한 픽 — whyFoldFor 와 **독립 경로**여야 freeze 가 성립한다. */
function basePick(source, role, seedKey, slots = {}) {
  const pool = KO.why[source][role];
  const seed = hashSeed(`why:${role}:${source}:${seedKey}`);
  const start = ((seed % pool.length) + pool.length) % pool.length;
  for (let i = 0; i < pool.length; i += 1) {
    const filled = fillSlots(pool[(start + i) % pool.length].text, slots);
    if (filled) return filled;
  }
  return '';
}

test('★C4 freeze — variant 미전달이면 base 풀 픽 그대로(2인·6f·보드 경로 바이트 동일)', () => {
  const slots = { ELEMENT: '토', PERSONAL_DAY: 5, HOUR: '오전', ZODIAC: '토끼', DIRECTION: '동' };
  for (const source of REASON_SOURCES) {
    for (const seedKey of ['fixed:2026-07-20', 'a:b:c', '1994-03-11:2026-08-10:date']) {
      const node = whyFoldFor({ pack: KO, source, seedKey, slots });
      const rendered = textOf(node);
      for (const role of ['saw', 'read'])
        assert.ok(
          rendered.includes(basePick(source, role, seedKey, slots)),
          `base 픽이 밀렸다: ${source}.${role} @ ${seedKey}`,
        );
      // variant:null / undefined / '' 는 전부 "미전달"과 같아야 한다(호출부 방어).
      for (const v of [null, undefined, ''])
        assert.equal(textOf(whyFoldFor({ pack: KO, source, seedKey, slots, variant: v })), rendered);
    }
  }
});

test('★C4 freeze — base 풀 자체가 안 밀렸다(변형 추가가 기존 배열을 건드리지 않았다)', () => {
  // 픽은 `seed % pool.length` 라 **길이만 바뀌어도** 그날 문장이 통째로 이동한다(A1 표준 각주).
  // 그래서 변형을 얹은 두 소스의 base 배열 길이·선두 id 를 못 박는다.
  for (const [source, ids] of [
    ['zodiac', ['d-saw-zo-1', 'd-read-zo-1']],
    ['hour', ['d-saw-hr-1', 'd-read-hr-1']],
  ]) {
    assert.equal(KO.why[source].saw.length, 4, `${source}.saw 길이 변동 = 기존 픽 이동`);
    assert.equal(KO.why[source].read.length, 4, `${source}.read 길이 변동 = 기존 픽 이동`);
    assert.equal(KO.why[source].saw[0].id, ids[0]);
    assert.equal(KO.why[source].read[0].id, ids[1]);
  }
});

test('★C4 죽은 컨트롤 반증 — variant:"solo" 는 실제로 다른 셀을 낸다', () => {
  const seedKeys = ['fixed:2026-07-20', 'k1', 'k2', 'k3'];
  for (const source of ['zodiac', 'hour']) {
    const soloTexts = new Set();
    for (const seedKey of seedKeys) {
      const base = textOf(whyFoldFor({ pack: KO, source, seedKey }));
      const solo = textOf(whyFoldFor({ pack: KO, source, seedKey, variant: 'solo' }));
      assert.notEqual(solo, base, `${source} @ ${seedKey}: solo 가 base 와 같다(변형이 죽었다)`);
      const inSolo = (role) => KO.why[source].solo[role].some((c) => solo.includes(c.text));
      assert.ok(inSolo('saw') && inSolo('read'), `${source} @ ${seedKey}: solo 풀 밖 문장`);
      // 결정론: 같은 (source, variant, seedKey) 반복 = 같은 문장
      assert.equal(textOf(whyFoldFor({ pack: KO, source, seedKey, variant: 'solo' })), solo);
      soloTexts.add(solo);
    }
    assert.ok(soloTexts.size > 1, `${source}: 모든 seedKey 가 같은 문장 → 죽은 픽`);
  }
});

test('★C4 의도된 폴백 — 변형이 없거나 빈 풀이면 base(조용한 실패 아님 · vi 빈 미러 계약)', () => {
  const seedKey = 'fallback:2026-08-10';
  // (1) 변형 풀이 아예 없는 소스 → base 와 동일
  for (const source of ['date', 'numerology', 'recent'])
    assert.equal(
      textOf(whyFoldFor({ pack: KO, source, seedKey, variant: 'solo' })),
      textOf(whyFoldFor({ pack: KO, source, seedKey })),
      `${source}: 변형 부재인데 산출이 달라졌다`,
    );
  // (2) 변형 풀이 **빈 배열**(vi 미러 shape) → base 로 폴백. 접기가 사라지면 vi 회귀다.
  //   ★ whyOnly(3층)는 그대로 넘긴다 — 이 검사가 재는 건 **1·2층 변형 폴백**이고,
  //     3층까지 빼 버리면 폴백 검사가 아니라 "3층 유무 비교"가 된다(관측 대상 어긋남).
  const emptySolo = { zodiac: { base: KO.whyOnly.zodiac.base, solo: [] } }; // 3층도 같은 빈 미러
  const viLike = { why: { zodiac: { ...KO.why.zodiac, solo: { saw: [], read: [] } } }, whyOnly: emptySolo };
  assert.equal(
    textOf(whyFoldFor({ pack: viLike, source: 'zodiac', seedKey, variant: 'solo' })),
    textOf(whyFoldFor({ pack: KO, source: 'zodiac', seedKey })),
  );
  // (3) 한쪽 역할만 집필된 변형 → 그 역할만 변형, 나머지는 base(반쪽 집필이 한 줄을 지우지 않는다)
  const halfPack = { why: { zodiac: { ...KO.why.zodiac, solo: { saw: KO.why.zodiac.solo.saw, read: [] } } }, whyOnly: emptySolo };
  const half = textOf(whyFoldFor({ pack: halfPack, source: 'zodiac', seedKey, variant: 'solo' }));
  assert.ok(KO.why.zodiac.solo.saw.some((c) => half.includes(c.text)), 'saw 는 변형이어야 한다');
  assert.ok(half.includes(basePick('zodiac', 'read', seedKey)), 'read 는 base 로 폴백해야 한다');
  // (4) 존재하지 않는 변형 이름도 크래시 0 · base 폴백
  assert.equal(
    textOf(whyFoldFor({ pack: KO, source: 'zodiac', seedKey, variant: 'nope' })),
    textOf(whyFoldFor({ pack: KO, source: 'zodiac', seedKey })),
  );
});

test('★C4 뮤테이션 대조 — solo 풀에 2인 지시어가 있으면 FAIL(형태 기반 · 못 보는 것은 위 주석)', () => {
  /** 2인/집단 지시어. 되돌려 넣기(base 문장 복사)가 이 목록에 전부 걸리도록 고른다. */
  const PAIR_DEIXIS = [
    { id: 'twoPeople', re: /두\s*사람/ },
    { id: 'eachOther', re: /서로/ },
    { id: 'counterpart', re: /상대(방)?(?![가-힣])/ },
    { id: 'between', re: /둘\s*사이|사이의\s*(거리|폭)/ },
    { id: 'group', re: /모인\s*사람|우리\s*(모임|팀)/ },
    { id: 'zodiacPair', re: /띠끼리|띠가\s*맞|조합이/ },
  ];
  // 3층(whyOnly) solo 풀도 같은 린트에 건다 — 별도 블록이라 whyCells() 로는 안 잡힌다.
  const soloCells = [...whyCells(), ...whyOnlyCells()].filter((c) => c.variant === 'solo');
  // 스캔 대상이 0이면 "위반 없음"이 아니라 **검사가 안 돈 것**이다(상위 조항).
  assert.ok(soloCells.length >= 30, `solo 셀 스캔 수가 너무 적다(${soloCells.length})`);
  for (const { source, role, cell } of soloCells)
    for (const p of PAIR_DEIXIS)
      assert.ok(
        !p.re.test(cell.text),
        `2인 지시어(${p.id}) — why.${source}.solo.${role} ${cell.id}: "${cell.text}"`,
      );
});

/* ── §4-1 3층 "왜 오늘만" — 소스별 분기 ───────────────────────────────────
 * 옛 구조는 3층이 **i18n 고정 문구 1개**였다: 10소스·6표면·4리드엔진이 전부 같은 문장
 * ("이 배치는 날마다 달라져요")을 받았고, `배치` 는 오행·사주 전속 어휘라 수비학·별자리
 * 리드에서는 거짓이었다(GUIDE §6-1 「리드 엔진 셀은 그 엔진의 근거만 선언한다」와 충돌).
 * 아래 검사는 그 회귀를 막는다 — **고정 문구로 되돌리면 즉시 FAIL 난다.** */

test('§4-1 3층 — 리드 4엔진의 "왜 오늘만" 이 서로 다르고 고정 문구가 아니다', () => {
  // 리드 엔진 → source 접기는 web/reasonSource.js LEAD_REASON 이 SSOT(여기서 복사하지 않는다).
  const seedKey = '1985-02-04:2026-08-05:';
  const texts = new Map();
  for (const [engine, source] of Object.entries(LEAD_REASON)) {
    const node = whyFoldFor({ pack: KO, source, seedKey, variant: 'solo', slots: { ELEMENT: '수', PERSONAL_DAY: 5 } });
    const rows = rowsOfFold(node);
    assert.equal(rows.length, 3, `${engine}: 3층이 아니다`);
    const only = rows[2];
    assert.ok(only, `${engine}: 3층 부재`);
    // 팩 풀에서 나왔는가(= i18n 키/고정 문구가 아니다)
    const pool = onlyPoolOf(source, 'solo');
    assert.ok(pool.some((c) => only.startsWith(c.text)), `${engine}: 3층이 whyOnly 풀 밖 — "${only}"`);
    texts.set(engine, only);
  }
  // 4엔진이 전부 같은 문장이면 갈린 게 아니다(옛 구조 회귀).
  assert.equal(new Set(texts.values()).size, 4,
    `리드 4엔진의 3층이 겹친다: ${JSON.stringify([...texts])}`);
});

test('§4-1 3층 — 결정론 · whyOnly 부재/빈 풀이면 i18n 고정 문구로 폴백(vi 미러 계약)', () => {
  const seedKey = 'only:2026-08-05';
  const once = rowsOfFold(whyFoldFor({ pack: KO, source: 'element', seedKey }))[2];
  assert.equal(rowsOfFold(whyFoldFor({ pack: KO, source: 'element', seedKey }))[2], once);
  // (1) whyOnly 자체가 없는 팩(구팩) → 폴백. t() 는 Node 에서 키를 그대로 돌려준다.
  const noOnly = { why: KO.why };
  assert.equal(rowsOfFold(whyFoldFor({ pack: noOnly, source: 'element', seedKey }))[2], 'discovery.why.onlyToday');
  // (2) 빈 배열 미러(vi) → 같은 폴백. 접기가 사라지면 vi 회귀다.
  const viLike = { why: KO.why, whyOnly: { element: { base: [] } } };
  const viRows = rowsOfFold(whyFoldFor({ pack: viLike, source: 'element', seedKey }));
  assert.equal(viRows.length, 3);
  assert.equal(viRows[2], 'discovery.why.onlyToday');
  // (3) 변형 풀이 비면 base 로 폴백(변형 계약과 동일)
  const halfPack = { why: KO.why, whyOnly: { zodiac: { base: KO.whyOnly.zodiac.base, solo: [] } } };
  const half = rowsOfFold(whyFoldFor({ pack: halfPack, source: 'zodiac', seedKey, variant: 'solo' }))[2];
  assert.ok(KO.whyOnly.zodiac.base.some((c) => half.startsWith(c.text)), `base 폴백 실패: "${half}"`);
});

test('§4-2 3층 어휘 계약 — 특정 엔진 전속 어휘·고정 종결구와 겹치는 말을 쓰지 않는다', () => {
  // `배치` = 오행·사주 계열 어휘(수비학·별자리 리드에서 거짓) · `신호` = 고정 종결구가 이미 쓴다.
  const BANNED = [
    { w: '배치', why: '오행·사주 전속 어휘 — 타 엔진 리드에서 거짓' },
    { w: '신호', why: '고정 종결구("…읽히는 신호예요")와 같은 섹션 안 중복' },
  ];
  const cells = whyOnlyCells();
  assert.ok(cells.length >= 50, `3층 스캔 셀이 너무 적다(${cells.length}) — 검사가 안 돈 것`);
  for (const { source, variant, cell } of cells)
    for (const { w, why } of BANNED)
      assert.ok(!cell.text.includes(w),
        `whyOnly.${source}.${variant || 'base'} ${cell.id}: "${w}" 금지(${why}) — "${cell.text}"`);
});

test('★C4 변형 셀도 부모 소스와 같은 reason 을 선언한다(근거 축 이동 금지)', () => {
  for (const { source, variant, role, cell } of [...whyCells(), ...whyOnlyCells()]) {
    if (!variant) continue;
    assert.equal(cell.reason, source,
      `why.${source}.${variant}.${role} ${cell.id}: reason=${cell.reason} — 변형은 서술만 바꾼다`);
  }
  // 지금 팩에 있는 변형 이름을 출력 대신 단언으로 고정(새 변형이 몰래 늘면 여기서 드러난다).
  assert.deepEqual(whyVariants().sort(), ['solo']);
});

test('셀 스키마 — 신규 셀의 reason 은 10종 안 · tags 는 1~2개', () => {
  const cells = [
    // ★ 변형 풀(why.<source>.<variant>)까지 포함한다 — base 만 훑으면 변형 셀이 스키마 검사를
    //   통째로 빠져나간다(등재를 빠뜨린 검사는 "위반 0"이 아니라 "안 본 것").
    ...whyCells().map((c) => c.cell),
    ...whyOnlyCells().map((c) => c.cell), // 3층 60셀도 스키마 검사 안으로
    ...Object.values(KO.recent).flat(),
    ...Object.values(KO.tomorrow).flat(),
  ];
  for (const c of cells) {
    assert.ok(REASON_SOURCES.includes(c.reason), `reason 10종 밖: ${c.id} = ${c.reason}`);
    assert.ok(Array.isArray(c.tags) && c.tags.length >= 1 && c.tags.length <= 2, `tags 위반: ${c.id}`);
  }
});

/* ── 슬롯 해소 ─────────────────────────────────────────────────────────── */

test('fillSlots — 값이 있으면 치환 · 없으면 null(문장 대신 셀을 버린다)', () => {
  assert.equal(fillSlots('{ELEMENT} 쪽 결', { ELEMENT: '토' }), '토 쪽 결');
  assert.equal(fillSlots('{PERSONAL_DAY}에 놓임', { PERSONAL_DAY: 7 }), '7에 놓임');
  assert.equal(fillSlots('{ELEMENT} 쪽 결', {}), null);
  assert.equal(fillSlots('{ELEMENT} 쪽 결', { ELEMENT: '' }), null);
  assert.equal(fillSlots('{ELEMENT} 쪽 결', { ELEMENT: null }), null);
  assert.equal(fillSlots('슬롯 없음', {}), '슬롯 없음'); // 슬롯 없는 문장은 그대로
  assert.equal(fillSlots('', {}), null);
});

test('whyFoldFor — 슬롯 값이 없어도 미해소 슬롯이 화면에 새지 않는다', () => {
  // element 풀은 {ELEMENT} 셀과 슬롯 없는 셀이 섞여 있다 → 슬롯 없이도 해소 가능한 셀을 고른다.
  const node = whyFoldFor({ pack: KO, source: 'element', seedKey: 'no-slots', slots: {} });
  if (node) assert.ok(!UNRESOLVED_SLOT_RE.test(textOf(node)));
});

/* ── 결정론 ─────────────────────────────────────────────────────────────── */

test('결정론 — 같은 (source, seedKey) 는 언제나 같은 문장', () => {
  const make = () => textOf(whyFoldFor({ pack: KO, source: 'date', seedKey: 'a:b:c', slots: {} }));
  const first = make();
  for (let i = 0; i < 5; i += 1) assert.equal(make(), first);
});

test('결정론 — seedKey 가 다르면 (풀이 충분하면) 문장이 갈린다', () => {
  const at = (k) => textOf(whyFoldFor({ pack: KO, source: 'date', seedKey: k, slots: {} }));
  const seen = new Set(['k1', 'k2', 'k3', 'k4', 'k5', 'k6'].map(at));
  assert.ok(seen.size > 1, '모든 seedKey 가 같은 문장 → 죽은 픽');
});

/* ── C-6 내일 예고: "내일" 이어야 한다 ──────────────────────────────────── */

test('tomorrowNoteFor — 오늘이 아니라 **내일** 날짜의 오행 풀에서 뽑는다', () => {
  // 일간 오행은 이틀에 한 번 바뀌므로(천간 10 → 오행 5) 오늘/내일이 같은 날도 있다.
  // 구분이 가능한 날짜(= 오행이 갈리는 날)만 골라 검증한다.
  let checked = 0;
  for (let i = 0; i < 14; i += 1) {
    const date = shiftDate('2026-07-20', i);
    const next = shiftDate(date, 1);
    const todayEl = dayElement(date);
    const nextEl = dayElement(next);
    if (todayEl === nextEl) continue;

    const rendered = textOf(tomorrowNoteFor({ pack: KO, date }));
    assert.ok(
      KO.tomorrow[nextEl].some((c) => rendered.includes(c.text)),
      `내일(${next}·${nextEl}) 오행 풀의 문장이어야 한다 — ${date}`
    );
    assert.ok(
      !KO.tomorrow[todayEl].some((c) => rendered.includes(c.text)),
      `오늘(${date}·${todayEl}) 풀에서 뽑혔다 — "내일 예고"가 아니다`
    );
    checked += 1;
  }
  assert.ok(checked >= 3, `구분 가능한 날짜가 부족하다(${checked})`);
});

test('tomorrowNoteFor — 팩·날짜 부재는 graceful null(결과 화면은 그대로 뜬다)', () => {
  assert.equal(tomorrowNoteFor({ pack: null, date: '2026-07-20' }), null);
  assert.equal(tomorrowNoteFor({ pack: KO, date: '' }), null);
  assert.equal(tomorrowNoteFor({}), null);
  assert.equal(whyFoldFor({ pack: null, source: 'element', seedKey: 'x' }), null);
  assert.equal(whyFoldFor({ pack: KO, source: 'nope', seedKey: 'x' }), null);
});

/* ── ★ 리포트 제외 증명(정적) ───────────────────────────────────────────── */

test('★유료 리포트 경로는 발견 블록을 import 하지 않는다(C-2/C-6 제외 · 계획 R5)', () => {
  const REPORT_FILES = [
    'web/ui/ReportView.js',
    'web/screens/report-archive.js',
    'web/screens/report-preview.js',
  ];
  for (const f of REPORT_FILES) {
    const src = read(f);
    for (const banned of ['discoveryBlocks', 'reasonSource', 'ui/discovery.js']) {
      assert.ok(
        !src.includes(banned),
        `${f} 가 ${banned} 를 참조한다 — 리포트는 C-2/C-6 스코프 제외(15섹션 freeze · 아카이브 "내일" 의미 붕괴)`
      );
    }
    // 접기/내일/앵커 클래스가 리포트 마크업에 직접 박히는 경로도 차단.
    for (const cls of ['why-fold', 'tomorrow-note', 'anchor-mark']) {
      assert.ok(!src.includes(cls), `${f} 에 ${cls} 마크업이 있다`);
    }
  }
});

test('★모임 보드(3d)는 앵커 미적용 — join.js 가 anchorIn 을 쓰지 않는다', () => {
  // 주석은 제거하고 실제 코드만 검사(주석에 "anchorIn 은 쓰지 않는다"고 적을 수 있어야 한다).
  const join = read('web/join.js').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  assert.ok(join.includes('whyFoldFor'), 'guest 보드에도 왜? 접기는 있어야 한다');
  assert.ok(join.includes('tomorrowNoteFor'), 'guest 보드에도 내일 예고는 있어야 한다');
  assert.ok(!/\banchorIn\b/.test(join), '보드 앵커 미적용(Kenny 확정)');
});

test('불변 #2 — discoveryBlocks.js 소스에 한글 리터럴 0(문자열은 전부 t()/팩)', () => {
  const src = read('web/discoveryBlocks.js').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  assert.ok(!/[가-힣]/.test(src), '주석 밖에 한글 리터럴이 있다');
});

/* ── 0148 조건 4: 표면에서 끄되 걷어내지 않는다 ─────────────────────────────────
 * ★**잠그는 것은 「꺼진다」가 아니라 「한 곳으로 꺼진다」다.** 여섯 표면이 이 함수 하나를 지나므로
 *   여기서 null 이면 전 표면이 같이 사라진다. 콘텐츠·테스트·코드는 남아 있어야 한다(되돌릴 수 있게).
 */
test('0148 ★플래그가 꺼지면 whyFoldFor 는 어떤 소스에서도 null(6표면 동시 소등)', () => {
  const pack = KO;
  _resetFlags();
  _setFlagsForTest({ discoveryWhyEnabled: false });
  for (const source of REASON_SOURCES) {
    const node = whyFoldFor({ pack, source, seedKey: '1990-01-01:2026-09-02', slots: { ELEMENT: '나무' } });
    assert.equal(node, null, `${source} 에서 접기가 살아 있다`);
  }
  // 되돌리면 그대로 돌아온다 — 걷어낸 것이 아니라 끈 것이다.
  _setFlagsForTest({ discoveryWhyEnabled: true });
  const back = whyFoldFor({ pack, source: 'element', seedKey: '1990-01-01:2026-09-02', slots: { ELEMENT: '나무' } });
  assert.ok(back, '★플래그를 되돌렸는데 안 돌아온다 — 그건 끈 게 아니라 지운 것이다');
  _resetFlags();
});

test('0148 ★같은 플래그가 내일 예고·최근 기억까지 끄지는 않는다(끈 범위가 좁다)', () => {
  const pack = KO;
  _resetFlags();
  _setFlagsForTest({ discoveryWhyEnabled: false });
  assert.ok(tomorrowNoteFor({ pack, date: '2026-09-02' }), '내일 예고는 이 스위치의 대상이 아니다');
  _resetFlags();
});
