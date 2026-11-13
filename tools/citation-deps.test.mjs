/**
 * `citation-deps` 테스트 — ★**뮤테이션 대조**(CLAUDE.md 「문자열을 구조로 해석하는 코드」 규율 1).
 * 첫 케이스는 **발주가 지목한 실물**(`14e` 가 `14b` 의 문구를 물고 있다 · 지시 0058 조건 1ⓒ).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { audit, pairs, markersOf, tokenize, copyCorpus, rootCitationSpan, arrivalSweep, R4_FOUR,
  TOKEN_MIN, SENTENCE_MIN } from './citation-deps.mjs';
import { loadLive } from './comp-artboard-slice.mjs';

const MISSING = !loadLive() && '컴프 스냅샷 부재';

test('D1 ★첫 케이스 — `14e` ↔ `14b` 인용은 **살아 있고 분류가 바뀌었다**(조건 1ⓒ)', { skip: MISSING }, () => {
  /* ★★2026-08-20 재임포트 — 문구가 **익명화**됐다: 「민수님이 제일 늦게 자요」 → 「이 중 한 명은 제일 늦게 자요」.
   *   ① **인용 자체는 그대로다** — `14e` 가 여전히 `14b` 의 문장을 물고 있다(디자인이 같이 고쳤다).
   *   ② ★**분류가 「참여자」 → 「문구」로 바뀌었다** — 문장에서 **이름이 빠졌기 때문**이다.
   *   이 한 줄이 익명화가 실제로 일어났다는 **기계 증거**다(사람 눈이 아니라 분류가 말한다). */
  /* ★★2026-08-21 재임포트 — **같은 자리가 세 번째로 바뀌었다**:
   *   「민수님이 제일 늦게 자요」 → 「이 중 한 명은 제일 늦게 자요」 → **「이 판은 늦게 자는 사람이 많아요」**.
   *   ★**세 판본 모두에서 인용은 살아남았다** — `14e` 가 `14b` 의 문장을 계속 물고 간다.
   *   이 축이 예고한 결합(`14b` 를 고치면 `14e` 도 움직인다)이 **세 번 연속 맞았다.**
   *   ⇒ 단언은 **그때그때의 문구**가 아니라 **결합의 생존**을 잰다(문구는 실물로 확인만 한다). */
  const a = audit();
  const p = pairs(a.markers).find((x) => x.pair === '14b↔14e');
  assert.ok(p, '발주가 지목한 그 쌍이 없다');
  assert.ok(p.markers.some((m) => m.marker === '이 판은 불 기운이 몰려 있어요' && m.kind === '문장'),
    `표지: ${p.markers.map((m) => m.marker).join(' / ')}`);
  assert.ok(!p.markers.some((m) => m.marker.includes('민수')), '★이름이 남아 있으면 익명화가 안 된 것이다');
  // ★1/N 지목도 사라졌다 — RC12 가 「이 중 한 명」을 **판 전체 서술**로 바꿨다.
  assert.ok(!p.markers.some((m) => m.marker.includes('이 중 한 명')), '1/N 지목이 남아 있으면 RC12 가 덜 온 것이다');
  assert.equal(p.group, '문구', '이름이 빠졌으니 참여자 표지가 아니다');
  assert.equal(p.crossWave, true, '`14b`(R4) ↔ `14e`(R6) 는 웨이브를 가로지른다');
});

test('D2 ★뮤테이션 — 줄바꿈을 넘지 않으면 그 인용을 못 본다', { skip: MISSING }, () => {
  // `14b` 는 「민수님이」/「제일 늦게 자요」 **두 줄**이고 `14e` 는 한 줄이다.
  // 노드 단위로만 맞대는 옛 잣대를 여기서 재현해 **못 잡는 것**을 보인다.
  const corpus = copyCorpus().set;
  const nodeOnly = (linesA, linesB) => {
    const A = markersOf(linesA, corpus), B = markersOf(linesB, corpus);
    return [...A.keys()].filter((k) => B.has(k));
  };
  // ★2026-08-21 재임포트 — **구조는 세 판본 내내 같다**(`14b` 두 줄 `이 판은` / `늦게 자는 사람이 많아요` ↔ `14e` 한 줄).
  //   문구만 갈렸다 — 그래서 이 뮤테이션은 **문구를 갈아 끼우면 그대로 산다.**
  const b = ['이 판은', '불 기운이 몰려 있어요'];
  const e = ['이 판은 불 기운이 몰려 있어요'];
  assert.ok(!nodeOnly(b, e).includes('이 판은 불 기운이 몰려 있어요'), '노드 단위로는 안 잡힌다 — 그게 이 판을 다시 짠 이유다');
  // 전수 감사(이어붙인 본문으로 잇는 판)에서는 잡힌다.
  const a = audit();
  const m = a.markers.find((r) => r.marker === '이 판은 불 기운이 몰려 있어요');
  assert.ok(m && m.arts.includes('14b') && m.arts.includes('14e'), '이어붙인 본문으로는 잡혀야 한다');
  assert.ok(a.bridged > 0, '줄바꿈을 넘어 이은 건수가 0 이면 그 기제가 죽은 것이다');
});

test('D3 잣대 — 흔한 낱말은 **바깥 코퍼스**로 거르고, 부분 문자열이 아니라 토큰으로 본다', () => {
  const corpus = copyCorpus().set;
  assert.ok(corpus.has('카드') && corpus.has('모임'), '제품 카피에 있는 낱말은 흔한 낱말이다');
  assert.ok(!corpus.has('민수') && !corpus.has('예나'), '데모 이름은 제품 카피에 없다');
  // ★`소라` 는 **부분 문자열**로 세면 코퍼스에 57회 잡히지만 **토큰으로는 0**이다(형태소 경계).
  assert.ok(!corpus.has('소라'), '토큰으로는 코퍼스에 없다 — 부분 문자열로 세면 이름이 지워진다');
  // 토큰 쪼개기가 한글·영숫자 덩어리만 남긴다.
  assert.deepEqual(tokenize('민수님이 제일 늦게 자요 · 5명 rotateY 0→180'),
    ['민수님이', '제일', '늦게', '자요', '5명', 'rotateY', '0', '180']);
});

test('D4 ★2자 예외 — `민수`·`5명` 은 3자 바닥에 걸린다(발주의 가드를 의심한 자리)', { skip: MISSING }, () => {
  assert.equal(TOKEN_MIN, 3);
  const full = audit();
  const strict = audit({ strict3: true });
  const cw = (a) => pairs(a.markers).filter((p) => p.crossWave).length;
  assert.ok(cw(full) > cw(strict), `바닥을 전면 적용하면 가로지름이 줄어야 한다 — ${cw(full)} vs ${cw(strict)}`);
  // 발주 §1 이 근거로 든 쌍이 **정확히 그 손실분**이다.
  // ★2026-08-20 재임포트 — `14g` 에서 이름이 빠져 `14g↔14h`(민수) 쌍은 **사라졌다**(익명화의 결과).
  //   같은 성질의 고유명 쌍 `13f↔14h`(예나·지훈)로 바꿔 든다.
  const has = (a, key) => pairs(a.markers).some((p) => p.pair === key);
  assert.ok(has(full, '14a↔14h'), '「5명」으로 묶인 쌍');
  assert.ok(has(full, '13f↔14h'), '「예나」·「지훈」으로 묶인 쌍');
  assert.ok(!has(strict, '14a↔14h'), '★3자 바닥을 걸면 사라진다');
  assert.ok(!has(strict, '13f↔14h'), '★3자 바닥을 걸면 사라진다');
  assert.ok(!has(full, '14g↔14h'), '★익명화로 사라진 쌍 — 없어진 것도 관측이다');
  // 문장으로 묶인 첫 케이스는 **바닥과 무관하게 살아남는다**(둘을 갈라 적는 이유).
  assert.ok(has(strict, '14b↔14e'), '문장 표지는 2자 예외에 기대지 않는다');
});

test('D5 고유명은 **한 줄로 선 낱말**만 — 평범한 2자 낱말이 이름이 되지 않는다', { skip: MISSING }, () => {
  const a = audit();
  const names = a.markers.filter((r) => r.kind === '고유명').map((r) => r.marker);
  for (const bad of ['낭독', '가독', '제거', '유지', '캡션', '보더']) {
    assert.ok(!names.includes(bad), `${bad} 는 이름이 아니다 — 1판이 이걸 다 이름으로 셌다`);
  }
  assert.ok(names.includes('민수') && names.includes('예나'), `이름은 남아야 한다: ${names.join(',')}`);
  assert.ok(a.names.length >= 5 && a.names.length <= 40, `이름 후보 ${a.names.length} — 폭주하면 잣대가 풀린 것이다`);
});

test('D6 분류 — 스펙 상용구는 「문구」, 이름·인원수는 「참여자」(토큰 경계)', { skip: MISSING }, () => {
  const ps = pairs(audit().markers);
  const spec = ps.find((p) => p.pair === '13b↔13g');
  assert.equal(spec.group, '문구', '`prefers-reduced-motion` 쌍이 참여자로 새면 분류가 부분 문자열로 도는 것이다');
  // ★2026-08-20 — 익명화로 이 쌍은 **문구**가 됐다(D1). 참여자 예는 `13f↔14h`(고유명)로 든다.
  assert.equal(ps.find((p) => p.pair === '14b↔14e').group, '문구');
  assert.equal(ps.find((p) => p.pair === '13f↔14h').group, '참여자');
  assert.equal(ps.find((p) => p.pair === '14a↔14i').group, '참여자', '「케미 보드 · 5명」 문장 안의 인원수도 참여자다');
});

test('D7 ★`0051` 재측정 — 인용 자리를 세면 가로지름이 늘어난다(조건 1ⓓ)', { skip: MISSING }, async () => {
  const rc = await rootCitationSpan();
  /* ★★2026-08-21(지시 0068 조건 1ⓑ) — **선언 가로지름이 1 → 2 가 됐다.**
   *   `소집단-잔여재식별` 에 **`14e`(R6)** 를 넣었기 때문이다(`14b`·`14c`·`14g` 는 R4).
   *   ★**이 축이 예고하던 것이 선언으로 들어왔다** — 「인용 자리를 세면 R6 가 들어온다」고 말해 온 그 R6 다.
   *   ⇒ **인용 축이 먼저 보고, 등재부가 나중에 따라왔다**(축의 값이 여기서 증명된다). */
  /* ★2026-11-13(웨이브 G 고침) — **선언 2 → 3 · 엄격 3 → 4 · 격차 1 불변.** 새로 가로지른 뿌리는 **`관측-밖-단정`**(선언 R6,R5):
   *   `c8ab293`(RV3 · 0415)가 `13i`(R5)의 뿌리를 `회고-단정-기간`(R5 한 장)에서 **`14f⑨` 와 같은 `관측-밖-단정`** 으로 개명해
   *   한 뿌리가 `14f`(R6)·`13i`(R5) 둘에 걸쳤다. 독립 재계산(커밋마다 워크트리): `7d94019` 선언 2·엄격 3 → `c350ce6` 2·3
   *   (`회고-단정-기간` 이 R5 하나라 가로지름 아님) → `c8ab293` **3·4** → `9aea98e`·HEAD 3·4(RV4·R5 는 안 움직였다).
   *   ⇒ **이번 웨이브(BR·RV4·R5)가 깬 수가 아니라 RV3 가 깬 수**이고, 이 시험은 그때부터 빨강이었다.
   *   ★「선언이 인용을 따라잡는다」의 격차(엄격 − 선언 = 1 · `사실낭독-민감속성`)는 **그대로**다 — 새 뿌리는 선언·인용 둘 다에서 가로지른다. */
  assert.equal(rc.declaredCross, 3, '★`14e`(R6) 편입으로 1 → 2, `13i`↔`14f` 뿌리 합침(RV3)으로 2 → 3');
  const oop = rc.roots.find((r) => r.root === '관측-밖-단정');
  assert.ok(oop && [...oop.waves].sort().join() === 'R5,R6' && [...oop.strictWaves].sort().join() === 'R5,R6',
    `★세 번째 가로지름은 \`관측-밖-단정\`(R5,R6 · 14f⑨ + 13i)이어야 한다 — 실측 ${oop ? oop.waves.join(',') : '뿌리 없음'}`);
  /* ★2026-08-20 재임포트 — **3 → 2**. `모션-값-불일치`(14b)가 250ms 문구와 함께 인용이 끊겨
   *   자기 장 하나로 줄었다. ★**여전히 「1」보다 크다** — 그게 `0051` 정정의 요지다.
   * ★2026-08-21 — **2 → 3**. `소집단-잔여재식별` 이 `14e` 편입으로 **선언에서도** 가로지르게 됐다.
   *   ⇒ 이제 **선언 2 · 엄격 3** 이고, 남은 차이 하나가 `사실낭독-민감속성`(선언 R4 · 인용 R4,R6)이다.
   *   ★**「선언이 인용을 따라잡았다」가 이 회차의 관측**이다 — 한 뿌리는 따라잡았고 하나는 아직이다. */
  assert.equal(rc.strictCross, 4, '★인용 자리를 세면 4 — 선언(3)보다 여전히 크다(위 2026-11-13 각주)');
  assert.equal(rc.strictCross - rc.declaredCross, 1, '★남은 격차 1 — `사실낭독-민감속성` 이 아직 R6 를 선언 안 했다');
  // ★새로 가로지르게 된 뿌리가 **그 뿌리인지** 확인한다(수만 맞고 자리가 다르면 다른 사건이다).
  const nm = rc.roots.find((r) => r.root === '소집단-잔여재식별');
  assert.ok(nm && nm.waves.includes('R4') && nm.waves.includes('R6'),
    `★\`14e\`(R6) 편입이 선언 가로지름을 만든 자리다 — 실측 ${nm ? nm.waves.join(',') : '뿌리 없음'}`);
  const sa = rc.roots.find((r) => r.root === '사실낭독-민감속성');
  assert.deepEqual(sa.waves, ['R4'], '선언 자리는 R4 뿐이었다');
  assert.ok(sa.strictWaves.includes('R6'), '인용 자리를 세면 R6 가 들어온다');
  assert.ok(sa.strictArts.includes('14i'), '「케미 보드 · 5명」 문장이 14i 를 끌어온다');
  const mo = rc.roots.find((r) => r.root === '모션-값-불일치');
  assert.deepEqual(mo.strictWaves, ['R4'], '★250ms 가 사라져 이 뿌리는 가로지름을 잃었다(줄어든 것도 관측이다)');
});

test('D8 상한 없음 · 잘린 것은 수로 남긴다', { skip: MISSING }, () => {
  const a = audit();
  const ps = pairs(a.markers);
  assert.ok(a.markers.length > 100, `표지 ${a.markers.length} — 전수다`);
  assert.ok(ps.length > a.markers.length, '쌍은 표지보다 많다(한 표지가 여러 쌍을 만든다)');
  assert.equal(SENTENCE_MIN, 8);
  // 예외 개수를 **찍는다** — 세지 않으면 예외가 눈감기가 된다.
  assert.ok(a.exceptions.수치 > 0 && a.exceptions.고유명 > 0);
});

/* ══ 합류 산출물의 도착 (2026-08-20 · 지시 0060 조건 1) ═════════════════════ */

test('D9 ★도착 관측 — R4 4장에 합류 산출물이 있나(조건 1ⓐⓑ)', { skip: MISSING }, () => {
  const a = arrivalSweep();
  const by = Object.fromEntries(a.markers.map((m) => [m.s, m.arts]));
  // 캐릭터명은 **만드는 장과 받는 장** 둘뿐이다 — 감독 예상 「가」의 지목 그대로.
  assert.deepEqual([...by['한여름 불꽃']].sort(), ['13k', '14h']);
  // 방 코드·소스 배지 4종은 `14h` 한 장뿐.
  /* ★★2026-08-26(RC16 ②) — 방 코드 `4B2K` → `482619`(6자리 통일). 니들은 컴프 값의 사본이라 같이 옮긴다.
   *
   * ★★그리고 **그 자리에서 이 검사의 관측 범위가 넓어졌다** — 방 코드가 `14h` **한 장**에서
   *   `14h`·`6b` **두 장**이 됐다. ⚠️**`6b` 는 원래부터 `482619` 를 그리고 있었다**(백업 대조 실측).
   *   즉 「방 코드는 `14h` 한 장뿐」은 **참이 아니었고**, `4B2K` 라는 **어긋난 값**을 니들로 쓴 덕에
   *   그렇게 보였을 뿐이다.
   *   ⇒ ★**니들이 값이면, 그 값이 이상할수록 검사 범위가 좁아진다** — 좁아진 줄도 모르고 초록이 뜬다.
   *   ★결론(`arrivedInR4` = [])은 **안 흔들린다** — `6b` 는 R4 4장이 아니다. 흔들린 것은 **자리 수**다. */
  assert.deepEqual([...by['482619']].sort(), ['14h', '6b'].sort(),
    `방 코드가 선 장: ${by['482619']} — `
    + '`6b`(대기실)는 RC16 이전부터 6자리였다. 어긋나 있던 것은 `14h` 하나였다');
  for (const s of ['🔥 생일', '🐯 띠', '🌸 취향', '🎭 캐릭터']) {
    assert.deepEqual(by[s], ['14h'], `${s}: ${by[s]}`);
  }
  // ★결론에 쓰는 수 — R4 네 장에 도착한 것 **0**.
  assert.deepEqual(a.arrivedInR4, []);
  assert.equal(a.r4Arrival, false);
  // 역할어는 **대조군**이다 — 합류 산출물이 아니고, 그래서 R4 판정에 안 쓴다.
  assert.ok(by['호스트'].length > 1, '역할어는 여러 장에 퍼져 있어야 대조군 구실을 한다');
  assert.ok(!by['호스트'].some((x) => R4_FOUR.includes(x)), '역할어조차 R4 4장엔 없다');
});

test('D10 ★「도착」은 동작이다 — 산출처 ↔ 도착 ↔ 이름만(조건 1ⓒ)', { skip: MISSING }, () => {
  const a = arrivalSweep();
  const v = Object.fromEntries(a.perArt.map((p) => [p.art, p.verdict]));
  assert.equal(v['14h'], '도착', '소스 배지·방 코드가 선 유일한 장');
  assert.equal(v['13k'], '산출처', '캐릭터명을 만드는 장 — 받는 장과 같은 칸에 넣지 않는다');
  assert.equal(v['13j'], '산출처', '소스를 고르게 하는 장');
  // `14d` 의 이름 칩은 **소스 없는 이름** — 도착이 아니다(발주 ⓒ 가 든 그 예).
  assert.equal(v['14d'], '이름만');
  assert.ok(a.perArt.find((p) => p.art === '14d').names.includes('민수'));
  for (const x of R4_FOUR) assert.notEqual(v[x], '도착', `${x} 가 도착으로 잡히면 결론이 뒤집힌다`);
  // ★잣대가 느슨하면 수가 부푼다 — 두 판을 같이 든다(취향 칩까지 이름으로 세면 더 많다).
  assert.ok(a.nameOnly.length < a.nameOnlyLoose.length, '좁힌 판이 느슨한 판보다 작아야 한다');
  assert.ok(a.names.length < a.looseNames.length);
});
