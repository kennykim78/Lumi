/**
 * ★★**집계 카드 규칙 + 생성** — 「이 판은 늦게 자는 사람이 많아요 / 다섯 중 셋이 자정을 넘겨요」
 * (2026-08-24 · 지시 `0082` 조건 2 · 정본 `14c`·`14g`).
 *
 * ★**왜 여기인가** — 컴프의 그 문장은 **고정 문안이 아니라 `N`·`전체` 로 만들어지는 자리**다
 *   (RC12 회신 원문: 「생성 규칙은 N/전체가 2~3일 때만 이 카드를 내는 것으로」).
 *   우리는 그것을 **리터럴로 읽고 못 박았다** — `0082 §1` 이 그 오독을 연 자리다.
 *
 * ★★**규칙이 여기 사는 이유**(`0080` 사본 축) — 앞 판은 `tools/aggregate-card-rule.mjs` 에만 있었고
 *   `engine/` 은 **불변 #1 때문에 `tools/` 를 수입할 수 없다.** 그대로 배선하면 **규칙을 베껴야** 했다.
 *   ⇒ **수(數) 판정은 여기로 옮기고**, `tools/` 쪽은 여기서 **파생**한다(산문·CLI 는 거기 남는다).
 *   ★**정본은 그것을 쓰는 쪽이 닿을 수 있는 곳에 둔다.**
 *
 * ⚠️ **불변 #1** — 국가·로케일 무관. **한글 문자열을 담지 않는다**(주석은 설명이다).
 *   구조만 낸다 — 문장은 `web/` 이 `t()` 로 만든다.
 * ⚠️ **불변 #2** — 화면 문구가 **임계값을 말하면 안 된다**(조건 2ⓔ). 규칙은 **낼지 말지**만 정하고,
 *   못 내면 **빈 자리 카드**(`14c-2`)가 그 자리를 지킨다. 「둘 이상이어야 해요」 같은 문장은 만들지 않는다.
 * ⚠️ **순수 · rng 미소비** — 보드의 카드 흐름 밖에서 계산한다(기존 시드·소비 순서 무접촉).
 */

/** 어느 쪽으로 읽어도 남아야 하는 최소 인원. */
export const MIN_EITHER_SIDE = 2;

/**
 * ★★**틀은 두 줄이다**(2026-08-25 · 지시 `0088` 조건 1ⓒ · RC15 확정).
 *
 *   ① 「이 판은 **(성향)**」          ← 본문
 *   ② 「**(작은 쪽 N)**이 **(근거)**」 ← 부연
 *
 * ⚠️ **작은 쪽**이다 — 「다섯 중 **셋**」의 셋은 `min(N, 전체−N)` 이 아니라 **해당 인원**이지만,
 *   여집합 규칙이 **양쪽 다 2 이상**을 보장하므로 어느 쪽을 적어도 지목이 안 된다.
 *   ★그 보장이 없으면 이 틀 자체가 위험해진다 — 그래서 규칙과 틀이 **같은 파일**에 있다.
 * ⚠️ 여기 담는 것은 **슬롯 이름뿐**이다. 문장은 `web/` 이 `t()` 로 만든다(불변 #1·#2).
 */
export const TRAIT_TEMPLATE = Object.freeze({
  line1: ['trait'],          // 이 판은 {trait}
  line2: ['n', 'evidence'],  // {n}이 {evidence}
});

/**
 * ★★**성향 목록 — 근거와 함께**(조건 1ⓑ · RC15 수용).
 *
 * ★**각 성향이 「무엇에서 나오나」를 같이 적는다.** 근거를 안 적으면 `0083` 처럼
 *   **만들 수 없는 성향**(「늦게 자는」 = 수면 시각)이 목록에 슬쩍 들어온다.
 *   ⇒ `source` 는 **우리 입력 스키마의 이름**이어야 하고, 아니면 `traitsAreBuildable()` 이 터진다(ⓔ).
 *
 * `pending` 이 있으면 **아직 채택 안 된 것**이다 — 목록에는 두되 **내지 않는다**.
 */
/* ⚠️ **사유(한글)는 여기 못 둔다**(불변 #1) — `tools/aggregate-card-rule.mjs TRAIT_WHY` 가 든다.
 *   ★`0083` 에서 판정 코드를 그렇게 가른 것과 **같은 분할**이다: **수·구조는 엔진 · 산문은 tools**.
 * ⚠️★**`pending` 은 「아직 안 낸다」는 뜻**이고 이유는 둘이다 —
 *   `input:*`(입력이 없다) · `kenny:*`(제품 결정 대기). 섞지 않는다. */
export const TRAITS = Object.freeze([
  { key: 'element', source: 'element', evidence: 'element', n: 3 },
  { key: 'elementPair', source: 'element', evidence: 'element', n: 3 },
  { key: 'elementLack', source: 'element', evidence: 'element', n: 3 },
  { key: 'likeShared', source: 'likes', evidence: 'likes', n: 2, pending: 'input:likes' },
  { key: 'likeSplit', source: 'likes', evidence: 'likes', n: 2, pending: 'input:likes' },
  { key: 'zodiacEra', source: 'birth', evidence: 'birth', n: 1, pending: 'kenny:ageTrait' },
]);

/**
 * ★★**만들 수 없는 성향이 들어오면 터진다**(조건 1ⓔ).
 *
 * ★`0083` 의 실물: 컴프가 「늦게 자는」을 그렸고 우리는 **수면 시각을 안 받는다.**
 *   근거 필드가 **입력 스키마에 없으면** 그 성향은 **만들 수 없다** — 조용히 목록에 두면
 *   다음 사람이 **근거를 찾으러 다닌다**(RC15 가 그 낭비를 지적한 그 자리).
 *
 * ⚠️ **입력 이름은 주입받는다** — `engine/` 은 스키마 파일을 못 읽는다(불변 #1).
 * @param {string[]} known 우리가 실제로 받는 입력 이름
 * @param {readonly object[]} traits
 * @returns {{key:string, source:string}[]} 만들 수 없는 성향(빈 배열이면 전부 만들 수 있다)
 */
export function unbuildableTraits(known, traits = TRAITS) {
  const have = new Set(known || []);
  return traits
    .filter((t) => !t.pending)              // 대기 중인 것은 아직 안 내므로 검사 대상이 아니다
    .filter((t) => !have.has(t.source))
    .map((t) => ({ key: t.key, source: t.source }));
}

/** 지금 낼 수 있는 성향 — `pending` 을 뺀다. ★대기와 채택을 섞지 않는다. */
export const activeTraits = (traits = TRAITS) => traits.filter((t) => !t.pending);

/**
 * ★**일반해** — `min(N, 전체−N) >= 2`. 어느 쪽으로 읽어도 **둘 이상**이 남아야 한다.
 *
 * ★★**여집합을 같이 본다**(감독 정정 · `0066 §1`). 디자인 회신의 「2~3」은 **전체=5의 특수해**라
 *   **4명 판의 3/4** 를 통과시키는데 그러면 **나머지 1명이 지목**된다 — 역지목이다.
 *   ⇒ **지목은 N 쪽에서만 오지 않는다. 여집합 쪽에서도 온다.**
 *
 * @param {number} n 해당하는 사람 수
 * @param {number} total 판 전체 인원
 * @returns {{ok: boolean, code: string, n: number, total: number, complement: number, side: number}}
 *   `code`: `'ok'` · `'not_integer'` · `'out_of_range'` · `'pointing'` · `'reverse_pointing'`
 *   ★사유는 **코드**로 낸다 — 문장은 로케일마다 다르고 이 파일은 로케일을 모른다.
 */
export function aggregateVerdict(n, total) {
  const complement = total - n;
  if (!Number.isInteger(n) || !Number.isInteger(total)) {
    return { ok: false, code: 'not_integer', n, total, complement: NaN, side: NaN };
  }
  if (total < 0 || n < 0 || n > total) {
    return { ok: false, code: 'out_of_range', n, total, complement, side: NaN };
  }
  const side = Math.min(n, complement);
  if (side >= MIN_EITHER_SIDE) return { ok: true, code: 'ok', n, total, complement, side };
  // ★어느 쪽이 지목되는지 갈라 낸다 — 「해당이 적다」와 「나머지가 적다」는 다른 사실이다.
  return {
    ok: false,
    code: complement < n ? 'reverse_pointing' : 'pointing',
    n, total, complement, side,
  };
}

/**
 * 집계 카드를 낼 수 있나 · 낼 값은 무엇인가.
 *
 * @param {{traitKey: string, n: number}} tally 성향 키와 해당 인원
 * @param {number} total 방 전체 인원
 * @returns {{shown: boolean, traitKey: string, n: number, total: number, code: string}}
 *   `shown:false` 면 **빈 자리 카드**가 그 자리를 대신한다 —
 *   ★**규칙과 화면은 같은 사건의 두 얼굴이다**(`0078 §1ⓐ③`).
 */
/**
 * ★**성향 집계** — 판에서 **가장 많은 오행**과 그 인원.
 *
 * ⚠️★**정본 `14c` 의 성향은 「늦게 자는」이고 우리에겐 그 데이터가 없다**(수면 시각을 안 받는다).
 *   ★**없는 것을 지어내지 않는다** — 대신 **실제로 가진 축**(오행)으로 집계한다.
 *   컴프도 같은 형태를 이미 그렸다: `14d` 「나무 기운이 **4명** — 숲 같은 판이에요」.
 *   ⇒ **틀(`{T} 중 {N}`)은 정본 그대로**이고 **성향 축만 우리가 가진 것**이다.
 *   「늦게 자는」을 내려면 **수면 데이터가 먼저** 있어야 한다(RC 대상 · `0083 §6` 잔여).
 *
 * ⚠️ 동률이면 **키 오름차순**으로 고른다(멤버 순서 무관 결정론 · rng 미소비).
 * @param {{element?: string}[]} members
 * ★AGG-W(2026-11-15 · 감독 `0434` §6-2) `sole` = 가장 큰 무리가 **하나뿐**(같은 수의 다른 원소 무리 0). 동률로 고른 판은 false.
 *   「많이」 제목 갈래(`majority`)의 재료 — 구조만 · 한글 0 · rng 0.
 * @returns {{traitKey: string, n: number, sole: boolean}} 없으면 `traitKey:''`
 */
export function topElementTally(members) {
  const counts = new Map();
  for (const m of members || []) {
    const e = m && m.element;
    if (typeof e !== 'string' || !e) continue;
    counts.set(e, (counts.get(e) || 0) + 1);
  }
  let traitKey = '', n = 0, atMax = 0;
  for (const key of [...counts.keys()].sort()) {
    const c = counts.get(key);
    if (c > n) { traitKey = key; n = c; atMax = 1; } else if (c === n) atMax += 1;
  }
  return { traitKey, n, sole: atMax === 1 };
}

/**
 * ★AGG-W `majority`(감독 `0434` §6-2) — 제목 갈래의 구조 값. **참 ⇔ 카드가 서고 · 가장 큰 무리가 하나뿐(`tally.sole === true`)이고 · 그 수 × 2 ≥ 인원.**
 *   모르면(`sole` 없음) 거짓 — 「많이」 를 근거 없이 말하지 않는다. 낼지 말지(`shown`) 규칙은 **불변**.
 */
export function aggregateCard(tally, total) {
  const traitKey = tally && typeof tally.traitKey === 'string' ? tally.traitKey : '';
  const n = tally && Number.isInteger(tally.n) ? tally.n : -1;
  // ★모르면 지어내지 않는다 — 안 내고 **이유를 말한다**.
  if (!traitKey) return { shown: false, traitKey, n, total, code: 'no_trait', majority: false };
  const v = aggregateVerdict(n, total);
  const majority = v.ok && tally.sole === true && n * 2 >= total;
  return { shown: v.ok, traitKey, n, total, code: v.code, majority };
}
